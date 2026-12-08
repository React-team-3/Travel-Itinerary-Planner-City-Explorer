import {searchCities} from '../src/modules/global-providers.js';
import {generateJourneyDraft} from '../src/modules/journey-draft.js';
import {openingStatus,point} from '../src/modules/global-domain.js';
import {resolvePlace} from '../src/modules/global-providers.js';
import assert from 'node:assert/strict';
const start=(offset)=>new Date(Date.now()+offset*86400000).toISOString().slice(0,10);
const cases=[
 {name:'Domestic economy',language:'ar',names:[['المنصورة','EG',2]],interests:['History'],spendingTier:'economy',visitMinutes:60,budget:1800,currency:'EGP',travelers:1},
 {name:'International luxury',language:'en',names:[['Lisbon','PT',3]],interests:['Culture','Art'],spendingTier:'luxury',visitMinutes:120,budget:4000,currency:'EUR',travelers:2},
 {name:'Multi-city comfort',language:'en',names:[['Cairo','EG',1],['Alexandria','EG',2]],interests:['History','Nature'],spendingTier:'comfort',visitMinutes:90,budget:9000,currency:'EGP',travelers:3}
];
for(const input of cases){
 try{
  const stops=[];let offset=1;
  for(const [q,country,days] of input.names){
   const rows=await searchCities(q,input.language,fetch,country);
   const city=rows.find(r=>/^PPL/.test(r.featureCode)&&r.countryCode===country);
   assert.ok(city,'verified destination');
   stops.push({cityId:city.id,start:start(offset),end:start(offset+days-1)});offset+=days;
  }
  const plan=await generateJourneyDraft(process.env,{...input,stops});
  assert.ok(plan.visits.length>0,'at least one visit');
  assert.equal(plan.visits.length+plan.unfilled.length,offset-1);
  assert.equal(new Set(plan.visits.map(v=>v.placeId)).size,plan.visits.length);
  for(const v of plan.visits){
   const place=await resolvePlace(v.placeId,input.language);
   assert.ok(point(place.lat,place.lng));
   assert.notEqual(openingStatus(place.openingHours,v.date,v.time,v.endTime),'closed');
   assert.equal(v.estimatedCost,null);
   const mins=str=>Number(str.slice(0,2))*60+Number(str.slice(3,5));
   assert.equal(mins(v.endTime)-mins(v.time),input.visitMinutes);
  }
  console.log(input.name,plan.aiStatus,'visits='+plan.visits.length,'open='+plan.visits.filter(v=>v.hours==='open').length,'unknownHours='+plan.visits.filter(v=>v.hours==='unknown').length,'unfilled='+plan.unfilled.length,'transfers='+plan.transfers.filter(t=>t.seconds!=null).length);
 }catch(e){console.log(input.name,'FAILED',e.code||e.name);process.exitCode=1;}
}
