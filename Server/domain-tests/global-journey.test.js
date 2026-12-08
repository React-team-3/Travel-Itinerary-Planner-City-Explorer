import test from 'node:test';import assert from 'node:assert/strict';
import {cityRecord,placeRecord,allocations,checkStops,openingStatus,localInstant} from '../src/modules/global-domain.js';
import {searchCities,nearby,weatherAt,resolvePlace} from '../src/modules/global-providers.js';
const response=d=>({ok:true,json:async()=>d});
test('city result requires real valid coordinates and timezone',()=>{assert.equal(cityRecord({id:1,name:'x',latitude:99,longitude:0,timezone:'UTC'}),null);assert.equal(cityRecord({id:1,name:'x',latitude:0,longitude:0,timezone:'UTC'}).lat,0);});
test('OSM way center, localized name, missing hours not invented',()=>{const x=placeRecord({id:7,type:'way',center:{lat:30,lon:31},tags:{name:'Museum','name:ar':'متحف',website:'javascript:bad'}},'ar');assert.equal(x.name,'متحف');assert.equal(x.openingHours,null);assert.equal(x.website,null);assert.equal(x.id,'way/7');});
test('budget allocation uses cents and rejects over-allocation',()=>{assert.deepEqual(allocations({Food:.1,Flights:.2},.3),{allocated:.3,unallocated:0});assert.throws(()=>allocations({Food:12},10));assert.throws(()=>allocations({Unknown:0},10));});
test('multi-city stays are consecutive',()=>{const a={start:'2026-12-01',end:'2026-12-03'},b={start:'2026-12-04',end:'2026-12-05'};checkStops([a,b],a.start,b.end);assert.throws(()=>checkStops([a,{...b,start:a.end}],a.start,b.end));});
test('opening hours conservative handling',()=>{assert.equal(openingStatus('Mo-Fr 09:00-17:00','2026-12-07','10:00','12:00'),'open');assert.equal(openingStatus('Mo-Fr 09:00-17:00','2026-12-06','10:00','12:00'),'closed');assert.equal(openingStatus('Mo-Fr 09:00-17:00','2026-12-07','16:00','18:00'),'closed');assert.equal(openingStatus('sunrise-sunset','2026-12-07','10:00','12:00'),'unknown');assert.equal(openingStatus(null,'2026-12-07','10:00','12:00'),'unknown');});
test('local timezone converted to UTC and DST gaps rejected',()=>{assert.equal(localInstant('2026-12-07','10:00','Africa/Cairo').toISOString(),'2026-12-07T08:00:00.000Z');assert.throws(()=>localInstant('2026-03-08','02:30','America/New_York'));assert.throws(()=>localInstant('2026-11-01','01:30','America/New_York'));});
test('search uses encoded language and source',async()=>{const rows=await searchCities('القاهرة','ar',async url=>{assert.equal(new URL(url).searchParams.get('name'),'القاهرة');return response({results:[{id:360630,name:'القاهرة',latitude:30,longitude:31,timezone:'Africa/Cairo'}]});});assert.equal(rows[0].name,'القاهرة');});
test('nearby and ID lookup preserve source and avoid fake fallback',async()=>{const element={id:1,type:'node',lat:30,lon:31,tags:{name:'Test',amenity:'restaurant'}};const rows=await nearby(30,31,'restaurants','en',async(url,opts)=>{assert.match(opts.body.get('data'),/restaurant/);return response({elements:[element]});});assert.equal(rows[0].source,'OpenStreetMap');const place=await resolvePlace('node/1','en',async()=>response({elements:[element]}));assert.equal(place.id,'node/1');await assert.rejects(nearby(31,31,'hotels','en',async()=>({ok:false})));});
test('weather provider unavailable or invalid fails explicitly',async()=>{await assert.rejects(weatherAt(1,2,async()=>response({})));});

test('Overpass falls back on failed transport and keeps a verified empty answer',async()=>{
 const hosts=[];
 const rows=await nearby(29.1,31,'restaurants','ar',async url=>{
  hosts.push(new URL(url).hostname);
  if(hosts.length===1)return {ok:false,status:503};
  return response({elements:[]});
 },{radius:1200});
 assert.deepEqual(rows,[]);
 assert.deepEqual(hosts,['overpass-api.de','overpass.private.coffee']);
});
