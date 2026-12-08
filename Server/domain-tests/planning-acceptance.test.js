import test from 'node:test';
import assert from 'node:assert/strict';
import {orderVisits} from '../src/modules/route-planner.js';
import {outdoorRisk,weatherAlternatives,previewWeatherReplacement} from '../src/modules/weather-planner.js';

const date='2026-12-07';
const row=(id,hour,latitude)=>{
 const startTime=new Date(date+'T'+hour+':00:00Z');
 return {id,title:id,latitude,longitude:31,zone:'UTC',localDate:date,localStart:hour+':00',localEnd:String(Number(hour)+1).padStart(2,'0')+':00',
  startTime,endTime:new Date(+startTime+3600000),indoor:id!=='b',estimatedCost:25};
};
const rows=[row('a','09',30),row('b','12',30.02),row('c','16',30.03)];
const matrix={durations:[[0,3600,600],[2400,0,2400],[600,600,0]],distances:[[0,4000,500],[3000,0,3000],[600,700,0]],source:'fixture'};
const data={trip:{id:'trip',startDate:date,endDate:date,currency:'EGP'},activities:rows,expenses:[],revision:2,content:{progress:{}},
 advice:{remaining:125},destination:{lat:30.02,lng:31,name:'Cairo'}};
const museum={id:'node/42',category:'museum',name:'Museum',lat:30.021,lng:31,openingHours:'Mo 10:00-14:00'};
const forecast={daily:{time:[date],weather_code:[82],precipitation_probability_max:[35]}};
const input={activityId:'b',placeId:museum.id,mode:'walking',lang:'en'};
const deps={weather:async()=>forecast,place:async()=>museum,matrix:async(points,mode)=>{
 assert.equal(points.length,4);assert.equal(mode,'walking');
 return {source:'fixture',durations:[[0,4,5,6],[30,0,30,30],[40,20,0,20],[40,20,40,0]],distances:[[0,4,5,60],[30,0,30,40],[40,20,0,20],[40,20,40,0]]};
}};

test('three stops can save real matrix time and distance while preserving duration',()=>{
 const result=orderVisits(rows,matrix,{acceptUnknown:true});
 assert.deepEqual(result.order,[0,2,1]);
 assert.equal(result.beforeSeconds,6000);
 assert.equal(result.afterSeconds,1200);
 assert.equal(result.afterMeters,1200);
 assert.equal(+result.visits[1].endTime-+result.visits[1].startTime,3600000);
});
test('reordering respects locked bookings, hours and the actual transfer gap',()=>{
 assert.equal(orderVisits(rows,matrix,{fixed:new Set(['b']),acceptUnknown:true}).improved,false);
 assert.equal(orderVisits(rows,matrix,{hours:new Map([['c','Mo 15:00-18:00'],['b','24/7']])}).improved,false);
 const durations=matrix.durations.map(line=>line.slice());
 durations[0][2]=3*3600;
 const slow={...matrix,durations};
 assert.equal(orderVisits(rows,slow,{acceptUnknown:true}).improved,false);
});
test('rain code flags the local date and options belong to that activity only',async()=>{
 assert.deepEqual(outdoorRisk(forecast,date),{probability:35,code:82});
 assert.equal(outdoorRisk(forecast,'2026-12-08'),null);
 const result=await weatherAlternatives(data,'ar',{weather:deps.weather,places:async()=>[
  museum,{...museum,id:'node/99',openingHours:'Mo 07:00-08:00'},{...museum,id:'node/88',category:'zoo'}
 ]});
 assert.deepEqual(result.affected.map(a=>a.id),['b']);
 assert.deepEqual(result.alternatives.map(p=>[p.activityId,p.id]),[['b','node/42']]);
});
test('weather replacement reports schedule, budget and route impact without inventing a price',async()=>{
 const plan=await previewWeatherReplacement(data,input,deps);
 assert.equal(plan.start,'12:00');
 assert.equal(plan.end,'13:00');
 assert.equal(plan.travel.afterSeconds,50);
 assert.equal(plan.travel.afterMeters,60);
 assert.deepEqual(plan.budget,{currency:'EGP',remaining:125,previousEstimate:25,alternativeEstimate:null});
 assert.equal(plan.original.name,'b');
 await assert.rejects(previewWeatherReplacement(data,input,{...deps,place:async()=>({...museum,openingHours:'Mo 15:00-17:00'})}),{status:400});
 await assert.rejects(previewWeatherReplacement(data,input,{...deps,weather:async()=>({daily:{time:[date],weather_code:[0],precipitation_probability_max:[0]}})}),{status:409});
});
