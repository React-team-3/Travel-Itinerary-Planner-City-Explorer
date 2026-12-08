import test from 'node:test';import assert from 'node:assert/strict';
import {geoCities,geoPlace,geoNearby,geoResolve,geoRoute,geoCityDetails,geoRequest} from '../src/modules/geoapify.js';
import {createProviderEngine} from '../src/modules/provider-engine.js';
const id='51'+'a'.repeat(60),key='fixture-not-real-key';const feature={place_id:id,name:'Museum',lat:30.04,lon:31.23,timezone:{name:'Africa/Cairo'},result_type:'city',country_code:'eg',country:'Egypt',datasource:{raw:{osm_type:'n',osm_id:123,tourism:'museum','name:ar':'متحف',opening_hours:'Mo-Fr 09:00-17:00'}}};
const response=d=>({ok:true,json:async()=>d});const opts=fn=>({key,fetcher:async(url,init)=>fn(new URL(url),init)});
test('Geoapify geocoder uses language country and stable namespaced identity',async()=>{const rows=await geoCities('المنصورة','ar','EG',opts(u=>{assert.equal(u.searchParams.get('text'),'المنصورة');assert.equal(u.searchParams.get('filter'),'countrycode:eg');assert.equal(u.searchParams.get('lang'),'ar');return response({results:[feature,{...feature,lat:91},{...feature,timezone:null}]});}));assert.equal(rows.length,1);assert.equal(rows[0].id,'geo:'+id);assert.equal(rows[0].timezone,'Africa/Cairo');});
test('Geoapify city details validates identity',async()=>{const c=await geoCityDetails('geo:'+id,'en',opts(u=>{assert.equal(u.searchParams.get('id'),id);return response({features:[{properties:feature}]});}));assert.equal(c.id,'geo:'+id);});
test('places retain OSM identity and published opening hours',()=>{const p=geoPlace(feature,'ar');assert.equal(p.id,'node/123');assert.equal(p.name,'متحف');assert.equal(p.category,'museum');assert.equal(p.openingHours,'Mo-Fr 09:00-17:00');assert.equal(geoPlace({...feature,datasource:{}},'en'),null);});
test('nearby uses longitude latitude radius and exact category',async()=>{const places=await geoNearby(30,31,'restaurants','en',{radius:5000,name:'Cafe'},opts(u=>{assert.equal(u.searchParams.get('filter'),'circle:31,30,5000');assert.equal(u.searchParams.get('name'),'Cafe');assert.match(u.searchParams.get('categories'),/catering.restaurant/);return response({features:[{properties:feature}]});}));assert.equal(places[0].id,'node/123');});
test('detail lookup uses actual OSM type and id',async()=>{const p=await geoResolve('node/123','en',opts(u=>{assert.equal(u.searchParams.get('osm_type'),'n');assert.equal(u.searchParams.get('osm_id'),'123');return response({features:[{properties:feature}]});}));assert.equal(p.id,'node/123');});
test('walking uses mode walk and route geometry preserves coordinate order',async()=>{const r=await geoRoute([[30,31],[30.01,31.01]],'walking',opts(u=>{assert.equal(u.searchParams.get('mode'),'walk');assert.equal(u.searchParams.get('waypoints'),'30,31|30.01,31.01');return response({features:[{properties:{distance:1200,time:900,legs:[]},geometry:{type:'MultiLineString',coordinates:[[[31,30],[31.01,30.01]]]}}]});}));assert.deepEqual(r.coordinates,[[30,31],[30.01,31.01]]);assert.equal(r.mode,'walking');});
test('invalid geometry not turned into a straight-line route',async()=>{await assert.rejects(geoRoute([[30,31],[30.01,31.01]],'cycling',opts(()=>response({features:[]}))),{status:503});});
test('provider HTTP error keeps status but never exposes secret',async()=>{await assert.rejects(geoRequest('v2/places',{},opts(()=>({ok:false,status:429}))),e=>e.providerStatus===429&&!e.message.includes(key));});
test('empty geocoding retries alternate spelling while preserving country',async()=>{
 const terms=[];
 const rows=await geoCities('Mansoura','en','EG',opts(url=>{
  assert.equal(url.searchParams.get('filter'),'countrycode:eg');
  const term=url.searchParams.get('text');
  terms.push(term);
  return response({results:term==='Al Mansurah'?[feature]:[]});
 }));
 assert.deepEqual(terms,['Mansoura','Al Mansurah']);
 assert.equal(rows.length,1);
});
test('valid empty responses stay empty and malformed records fail distinctly',async()=>{
 assert.deepEqual(await geoCities('unknown location','en','EG',opts(()=>response({results:[]}))),[]);
 await assert.rejects(geoCities('Cairo','en','EG',opts(()=>response({results:[{lat:91}]}))),{code:'PROVIDER_INVALID_RESPONSE'});
});
test('authentication, restrictions and quota have distinct safe codes',async()=>{
 for(const [status,code] of [[401,'PROVIDER_AUTHENTICATION'],[403,'PROVIDER_ACCESS_DENIED'],[429,'PROVIDER_QUOTA_OR_RATE_LIMIT']]){
  await assert.rejects(geoRequest('v1/geocode/search',{},opts(()=>({ok:false,status}))),{code,providerStatus:status});
 }
 await assert.rejects(geoRequest('v1/geocode/search',{},opts(()=>{throw Error(key);})),{code:'PROVIDER_NETWORK_FAILURE'});
});
test('cache coalesces concurrent requests and expires',async()=>{let clock=0,n=0;const engine=createProviderEngine({now:()=>clock});const load=async()=>++n;assert.deepEqual(await Promise.all([engine.get('a',100,load),engine.get('a',100,load)]),[1,1]);clock=101;assert.equal(await engine.get('a',100,load),2);});
test('fallback circuit prevents repeated calls to a failing provider',async()=>{let clock=0,n=0;const engine=createProviderEngine({now:()=>clock});const providers=[{name:'a',load:async()=>{n++;throw Object.assign(Error(),{providerStatus:429});}},{name:'b',load:async()=>['real-result']}];assert.deepEqual(await engine.fallback(providers),['real-result']);await engine.fallback(providers);assert.equal(n,1);clock=120001;await engine.fallback(providers);assert.equal(n,2);});

test('explicit governorate searches constrain Geoapify to the state and reject city records',async()=>{
 const rows=await geoCities('الفيوم محافظة','ar','EG',opts(url=>{
  assert.equal(url.searchParams.get('type'),'state');
  assert.equal(url.searchParams.get('filter'),'countrycode:eg');
  return response({results:url.searchParams.get('text')==='Fayoum'?[{...feature,result_type:'state'}]:[feature]});
 }));
 assert.equal(rows.length,1);
 assert.equal(rows[0].featureCode,'ADM1');
});
