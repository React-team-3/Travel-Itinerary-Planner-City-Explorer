import {geoEnabled,geoIdPattern,geoCities,geoCityDetails,geoNearby,geoResolve} from './geoapify.js';
import {AppError} from '../utils/AppError.js';
import {cityRecord,placeRecord} from './global-domain.js';
import {searchPlan,rankCities,distanceKm} from './geographic-search.js';
import {referenceCity} from './geographic-reference.js';
const cache=new Map(),inflight=new Map(),cooldown=new Map();
function store(key,ttl,data){if(cache.size>=250&&!cache.has(key))cache.delete(cache.keys().next().value);cache.set(key,{at:Date.now(),until:Date.now()+ttl,data});}
async function cached(key,ttl,load,{stale=false}={}){
 const hit=cache.get(key);if(hit&&hit.until>Date.now())return hit.data;
 let promise=inflight.get(key);if(!promise){promise=Promise.resolve().then(load).then(data=>{store(key,ttl,data);return data;}).finally(()=>inflight.delete(key));inflight.set(key,promise);}
 try{return await promise;}catch(e){if(stale&&hit&&Date.now()-hit.at<86400000&&Array.isArray(hit.data)&&hit.data.length)return hit.data.map(p=>({...p,stale:true,cachedAt:new Date(hit.at).toISOString()}));throw e;}
}
async function json(url,options={},fetcher=fetch,ms=12000){try{const r=await fetcher(url,{...options,signal:AbortSignal.timeout(ms)});if(!r.ok){const e=Error('Provider HTTP error');e.status=r.status;const retry=r.headers?.get('retry-after');if(retry)e.retryAfterMs=/^\d+$/.test(retry)?Number(retry)*1000:Math.max(0,Date.parse(retry)-Date.now());throw e;}return await r.json();}catch(e){const failure=AppError.unavailable('Live provider unavailable. Retry later; no sample data substituted.');failure.providerStatus=e.status;failure.retryAfterMs=e.retryAfterMs;throw failure;}}
const geo='https://geocoding-api.open-meteo.com/v1/';
const cityKey=(id,lang)=>'city:'+new URLSearchParams({id:String(id),language:lang});
// Optional second geocoding endpoint uses the same stable GeoNames IDs.
// Only activated with a registered GeoNames username; no shared demo account.
function geonamesRecord(r){return cityRecord({id:r.geonameId,name:r.name,country:r.countryName,country_code:r.countryCode,admin1:r.adminName1,latitude:r.lat==null||r.lat===''?NaN:Number(r.lat),longitude:r.lng==null||r.lng===''?NaN:Number(r.lng),timezone:r.timezone?.timeZoneId||r.timezone?.timezoneId,feature_code:r.fcode});}
async function geonames(path,params,fetcher){const username=process.env.GEONAMES_USERNAME?.trim();if(!username)throw AppError.unavailable('GeoNames backup not configured');const d=await json('https://secure.geonames.org/'+path+'?'+new URLSearchParams({...params,username,style:'FULL'}),{},fetcher);if(d.status)throw AppError.unavailable('GeoNames backup unavailable');return d;}
function cityRows(d){if(d.error||d.results!=null&&!Array.isArray(d.results))throw AppError.unavailable('Invalid city response');return (d.results||[]).map(cityRecord).filter(Boolean);}
export function searchCities(q,lang,fetcher=fetch,country=''){
 const plan=searchPlan(q,country),key='search:v3:'+JSON.stringify([q,lang,country]);
 return cached(key,3600000,async()=>{
  const jobs=plan.terms.map(name=>async()=>{const p=new URLSearchParams({name,count:'100',language:lang,format:'json',...(plan.country?{countryCode:plan.country}:{})});return cityRows(await json(geo+'search?'+p,{},fetcher));});
  if(plan.id)jobs.unshift(async()=>[await getCity(plan.id,lang,fetcher)]);
  // Bounded fan-out: primary original name plus known ID/alias, never a loop of retries.
  const first=await Promise.allSettled(jobs.slice(0,2).map(f=>f()));let responses=first,rows=first.flatMap(r=>r.status==='fulfilled'?r.value:[]);
  if((!rows.length||plan.preferred.length&&!rows.some(r=>r.id===plan.id||plan.preferred.some(n=>n.toLowerCase()===r.name.toLowerCase())))&&jobs.length>2){const extra=await Promise.allSettled(jobs.slice(2).map(f=>f()));responses=[...responses,...extra];rows.push(...extra.flatMap(r=>r.status==='fulfilled'?r.value:[]));}
  if(!rows.length&&process.env.GEONAMES_USERNAME?.trim())try{const data=await geonames('searchJSON',{q:plan.preferred[1]||q,maxRows:'100',lang,...(plan.country?{country:plan.country}:{})},fetcher);if(!Array.isArray(data.geonames))throw Error();rows=data.geonames.map(geonamesRecord).filter(Boolean);responses.push({status:'fulfilled',value:rows});}catch{/* Do not fabricate records or retry indefinitely. */}
  if(geoEnabled()&&fetcher===fetch){try{const extra=await geoCities(q,lang,country);rows.push(...extra);responses.push({status:'fulfilled',value:extra});}catch{/* Other verified providers remain available. */}}
  if(responses.every(r=>r.status==='rejected'))throw AppError.unavailable('Geographic search temporarily unavailable. Retry later.');
  const ranked=rankCities(rows.filter(r=>!plan.country||r.countryCode===plan.country||!r.countryCode),plan,q);
  for(const c of ranked)store(cityKey(c.id,lang),c.referenceDate?300000:86400000,c);
  return ranked;
 });
}
export function getCity(id,lang='en',fetcher=fetch){const p=new URLSearchParams({id:String(id),language:lang});return cached(cityKey(id,lang),300000,async()=>{
 if(geoIdPattern.test(String(id)))return geoCityDetails(id,lang);
 let d;try{d=cityRecord(await json(geo+'get?'+p,{},fetcher));}catch{/* Try configured backup, then a verified reference if one exists. */}
 if((!d||d.id!==Number(id))&&process.env.GEONAMES_USERNAME?.trim())try{d=geonamesRecord(await geonames('getJSON',{geonameId:String(id),lang},fetcher));}catch{/* No invented coordinates. */}
 if(d?.id===Number(id))return d;
 const reference=referenceCity(id,lang);if(reference)return reference;
 throw AppError.unavailable('City details unavailable');
 });}
const selectors={attractions:'["tourism"~"^(attraction|museum|gallery|viewpoint|zoo|theme_park|aquarium)$"]',restaurants:'["amenity"~"^(restaurant|cafe|fast_food)$"]',hotels:'["tourism"~"^(hotel|hostel|guest_house|apartment)$"]'};
const endpoints=['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter'];
const overpassBusy=new Set();
async function overpass(query,fetcher){
 for(const endpoint of endpoints){
  const live=fetcher===fetch;
  if(live&&(overpassBusy.has(endpoint)||(cooldown.get(endpoint)||0)>Date.now()))continue;
  if(live)overpassBusy.add(endpoint);
  try{const data=await json(endpoint,{method:'POST',headers:{'User-Agent':'TripCraft/1.0 (development travel planner)'},body:new URLSearchParams({data:query})},fetcher,13000);if(!Array.isArray(data.elements)||data.remark)throw AppError.unavailable('Incomplete place results');return data;}
  catch(e){if(live)cooldown.set(endpoint,Date.now()+Math.max(e.retryAfterMs||0,e.providerStatus===429?120000:20000));}
  finally{if(live)overpassBusy.delete(endpoint);}
 }
 throw AppError.unavailable('Place providers are temporarily unavailable. Retry later or narrow the search radius.');
}
export function nearby(lat,lng,category,lang,fetcher=fetch,{radius=3500,allowStale=false,name=''}={}){
 if(!Object.hasOwn(selectors,category)||!Number.isInteger(radius)||radius<1000||radius>50000)throw AppError.badRequest('Invalid place category or radius');
 const a=lat.toFixed(4),b=lng.toFixed(4),safeName=String(name).trim().slice(0,100);
 const escaped=JSON.stringify(safeName.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
 const base=`nwr(around:${radius},${a},${b})${selectors[category]}`;
 const query=`[out:json][timeout:10];${safeName?'('+['name','name:ar','name:en'].map(k=>`${base}["${k}"~${escaped},i];`).join('')+');':base+'["name"];'}out center 120;`;
 return cached(`near:v2:${a}:${b}:${category}:${lang}:${radius}:${safeName}`,1800000,async()=>{
  let records; if(geoEnabled()&&fetcher===fetch)try{records=await geoNearby(lat,lng,category,lang,{radius,name:safeName});}catch{/* fall back to Overpass */}
  if(!records){const data=await overpass(query,fetcher);records=data.elements.map(x=>placeRecord(x,lang)).filter(Boolean);}
  const now=new Date().toISOString();
  const rows=records.filter(p=>distanceKm({lat,lng},p)<=radius/1000+.05).map(p=>({...p,stale:false,cachedAt:now}));
  // Search results do not extend the lifetime of separately verified place records.
  return rows.sort((x,y)=>distanceKm({lat,lng},x)-distanceKm({lat,lng},y)).slice(0,80);
 },{stale:allowStale});
}
export function resolvePlace(id,lang='en',fetcher=fetch){const [type,num]=id.split('/');if(!/^(node|way|relation)$/.test(type)||!/^[0-9]+$/.test(num))throw AppError.badRequest('Invalid place ID');return cached(`place:v2:${id}:${lang}`,1800000,async()=>{if(geoEnabled()&&fetcher===fetch)try{return await geoResolve(id,lang);}catch{/* verify via OSM fallback */}const data=await overpass(`[out:json][timeout:10];${type}(${num});out center;`,fetcher);const p=placeRecord(data.elements?.[0],lang);if(!p||p.id!==id)throw AppError.unavailable('Place could not be verified');return p;});}
export function weatherAt(lat,lng,fetcher=fetch){const p=new URLSearchParams({latitude:String(lat),longitude:String(lng),current:'temperature_2m,weather_code',daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',timezone:'auto',forecast_days:'7'});return cached('weather:'+p,600000,async()=>{const d=await json('https://api.open-meteo.com/v1/forecast?'+p,{},fetcher);if(!Number.isFinite(d.current?.temperature_2m)||!Array.isArray(d.daily?.time))throw AppError.unavailable('Incomplete forecast');return d;});}
