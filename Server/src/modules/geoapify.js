import {AppError} from '../utils/AppError.js';
import {point,placeRecord} from './global-domain.js';
import {searchPlan} from './geographic-search.js';
import {providerEngine,providerJson} from './provider-engine.js';
const categories={attractions:'tourism.attraction,tourism.sights,entertainment.museum,entertainment.zoo',restaurants:'catering.restaurant,catering.cafe,catering.fast_food',hotels:'accommodation.hotel,accommodation.hostel,accommodation.guest_house'};
export const geoIdPattern=/^geo:[a-f0-9]{20,256}$/i;
export const geoEnabled=()=>Boolean(process.env.GEOAPIFY_API_KEY?.trim());
// Conservative local request budget, NOT a representation of billed credits.
// Charge an estimated weight before dispatch; dashboard remains authoritative.
let day='',spent=0,nextAt=0;const interval=300;
async function reserve(weight){const current=new Date().toISOString().slice(0,10);if(day!==current){day=current;spent=0;}const limit=Number(process.env.GEOAPIFY_DAILY_BUDGET||1500);if(spent+weight>limit)throw AppError.unavailable('Local Geoapify request budget reached.');const slot=Math.max(Date.now(),nextAt);if(slot-Date.now()>3000)throw AppError.unavailable('Location service busy.');spent+=weight;nextAt=slot+interval;if(slot>Date.now())await new Promise(r=>setTimeout(r,slot-Date.now()));}
export async function geoRequest(path,params,{fetcher=fetch,key=process.env.GEOAPIFY_API_KEY,weight=1,options={}}={}){
 if(!key?.trim())throw AppError.unavailable('Geoapify not configured','GEOAPIFY_NOT_CONFIGURED');
 const load=async()=>{if(fetcher===fetch)await reserve(weight);const url='https://api.geoapify.com/'+path+'?'+new URLSearchParams({...params,apiKey:key.trim()});return providerJson(url,{fetcher,options});};
 return fetcher===fetch?providerEngine.run('geoapify',load):load();
}
const types={country:'PCLI',state:'ADM1',county:'ADM2',city:'PPL',district:'PPLX',suburb:'PPLX',street:'ST'};
export function geoCity(p){if(!p||!point(p.lat,p.lon)||!geoIdPattern.test('geo:'+p.place_id))return null;const type=p.result_type||'unknown',name=p.name||({country:p.country,state:p.state,county:p.county,city:p.city,district:p.district,suburb:p.suburb,street:p.street}[type])||p.address_line1;const timezone=p.timezone?.name;if(!name||!timezone)return null;try{new Intl.DateTimeFormat('en',{timeZone:timezone});}catch{return null;}return {id:'geo:'+p.place_id,name,country:p.country||'',countryCode:String(p.country_code||'').toUpperCase(),region:p.state===name?p.county||'':p.state||'',lat:p.lat,lng:p.lon,timezone,featureCode:types[type]||'',source:'Geoapify / OpenStreetMap',resultType:type};}
export async function geoCities(q,lang,country,opts){const plan=searchPlan(q,country);
 for(const text of plan.terms){
  const d=await geoRequest('v1/geocode/search',{text,lang,limit:30,format:'json',bias:'countrycode:none',...(plan.governorate?{type:'state'}:{}),...(plan.country?{filter:'countrycode:'+plan.country.toLowerCase()}:{})},opts);
  if(!Array.isArray(d?.results))throw AppError.unavailable('Invalid geocoding response','PROVIDER_INVALID_RESPONSE');
  const cities=d.results.map(geoCity).filter(Boolean);
  if(d.results.length&&!cities.length)throw AppError.unavailable('Geocoder returned no usable records','PROVIDER_INVALID_RESPONSE');
  const matches=plan.country?cities.filter(city=>city.countryCode===plan.country.toUpperCase()):cities;
  const requestedType=plan.governorate?matches.filter(city=>city.featureCode==='ADM1'):matches;
  if(requestedType.length)return requestedType;
 }
 return [];}
export async function geoCityDetails(id,lang,opts){const d=await geoRequest('v2/place-details',{id:id.slice(4),features:'details'},opts);const p=d.features?.find(f=>f.properties?.place_id===id.slice(4))?.properties;const c=geoCity(p);if(!c||c.id!==id)throw AppError.unavailable('Destination cannot be verified');return c;}
export function geoPlace(p,lang){if(!p)return null;const raw=p.datasource?.raw||{},type={n:'node',w:'way',r:'relation',node:'node',way:'way',relation:'relation'}[raw.osm_type],id=Number(raw.osm_id);const name=p.name_international?.[lang]||raw['name:'+lang]||p.name||raw.name;const normalized=placeRecord({type,id,lat:p.lat,lon:p.lon,tags:{...raw,name,['name:'+lang]:name,opening_hours:p.opening_hours||raw.opening_hours,website:p.website||raw.website}},lang);if(!normalized||id<=0)return null;return {...normalized,address:p.formatted||normalized.address,source:'Geoapify / OpenStreetMap'};}
export async function geoNearby(lat,lng,category,lang,{radius,name},opts){if(!Object.hasOwn(categories,category))throw AppError.badRequest('Unsupported place category',[],'UNSUPPORTED_PLACE_CATEGORY');const d=await geoRequest('v2/places',{categories:categories[category],lang,filter:`circle:${lng},${lat},${radius}`,bias:`proximity:${lng},${lat}`,limit:80,...(name?{name}:{})}, {...opts,weight:4});if(!Array.isArray(d.features))throw AppError.unavailable('Invalid places response');const result=d.features.map(f=>geoPlace(f.properties,lang)).filter(Boolean);if(d.features.length&&!result.length)throw AppError.unavailable('No verifiable place IDs returned');return result;}
export async function geoResolve(id,lang,opts){const [type,num]=id.split('/');const d=await geoRequest('v2/place-details',{osm_type:{node:'n',way:'w',relation:'r'}[type],osm_id:num,features:'details'},opts);const p=d.features?.map(f=>geoPlace(f.properties,lang)).find(p=>p?.id===id);if(!p)throw AppError.unavailable('Place could not be verified');return p;}
export async function geoRoute(points,mode='driving',opts){const d=await geoRequest('v1/routing',{waypoints:points.map(p=>p.join(',')).join('|'),mode:{driving:'drive',walking:'walk',cycling:'bicycle'}[mode],format:'geojson',details:'instruction_details'}, {...opts,weight:points.length-1+10});const f=d.features?.[0],p=f?.properties,lines=f?.geometry?.coordinates;if(f?.geometry?.type!=='MultiLineString'||!Array.isArray(lines)||!lines.length||!lines.every(l=>Array.isArray(l)&&l.length>=2&&l.every(c=>Array.isArray(c)&&point(c[1],c[0])))||!Number.isFinite(p.distance)||p.distance<0||!Number.isFinite(p.time)||p.time<0)throw AppError.unavailable('No verified route');return {source:'Geoapify / OpenStreetMap',mode,distance:p.distance,duration:p.time,coordinates:lines.flat().map(([lon,lat])=>[lat,lon]),legs:(p.legs||[]).map(l=>({distance:l.distance,duration:l.time,steps:(l.steps||[]).map(s=>({name:s.instruction?.text||s.name||'',type:s.instruction?.type||'',distance:s.distance}))}))};}
