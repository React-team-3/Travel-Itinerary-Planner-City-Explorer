import test from 'node:test';import assert from 'node:assert/strict';
import {assess,snapshot,proposedMove,localParts,scheduleRows,consecutiveLegs,legResult,checkOpening} from '../src/modules/intelligence-domain.js';
import {draftVisits} from '../src/modules/live-plan.js';
const trip={id:'t',startDate:'2026-12-06',endDate:'2026-12-08',budget:100,currency:'USD',updatedAt:'2026-12-01'};
const a=(id,start,end,extra={})=>({id,title:id,startTime:`2026-12-06T${start}:00Z`,endTime:`2026-12-06T${end}:00Z`,updatedAt:'2026-12-01',...extra});
test('health score does not invent provider scores',()=>{const r=assess(trip,[a('a','10:00','11:00')],[],{tasks:[],progress:{}},{},new Date('2026-12-06'));assert.equal(r.metrics.find(x=>x.key==='route').score,null);assert.equal(r.metrics.find(x=>x.key==='hours').score,null);assert.equal(r.coverage,2);assert.equal(r.score,100);});
test('zero budget and empty schedule are not a perfect score',()=>{const r=assess({...trip,budget:0},[],[],{tasks:[],progress:{}});assert.equal(r.score,null);});
test('overlap and budget reflect saved data',()=>{const r=assess(trip,[a('a','10:00','12:00'),a('b','11:00','13:00')],[{amount:200,category:'Food',date:'2026-12-06',id:'e'}],{tasks:[],progress:{a:'done'}},{hours:{a:'closed',b:'unknown'}});assert.equal(r.metrics.find(x=>x.key==='budget').score,50);assert.equal(r.metrics.find(x=>x.key==='schedule').score,0);assert.equal(r.metrics.find(x=>x.key==='hours').score,0);assert.equal(r.progress.done,1);});
test('chronological legs use actual gap and unknown routing stays unknown',()=>{const rows=scheduleRows(trip,[a('b','11:15','12:00'),a('a','10:00','11:00')]);const [l]=consecutiveLegs(rows,'2026-12-06');assert.equal(l.gap,900);assert.equal(legResult(l,{duration:901,distance:4000}).status,'tight');assert.equal(legResult(l,null).status,'unknown');});
test('revision changes on activity or expense modification',()=>{const x=a('a','10:00','11:00');assert.notEqual(snapshot(trip,[x],[]),snapshot(trip,[{...x,updatedAt:'2026-12-02'}],[]));assert.notEqual(snapshot(trip,[x],[]),snapshot(trip,[x],[{id:'e',updatedAt:'2026-12-02'}]));});
test('preview preserves duration, rejects overlaps and out of range',()=>{const rows=[a('a','10:00','11:00'),a('b','12:00','13:00')];assert.equal(proposedMove(trip,rows,{activityId:'a',date:'2026-12-07',time:'09:00'}).endTime.toISOString(),'2026-12-07T10:00:00.000Z');assert.throws(()=>proposedMove(trip,rows,{activityId:'a',date:'2026-12-06',time:'12:30'}));assert.throws(()=>proposedMove(trip,rows,{activityId:'a',date:'2026-12-09',time:'09:00'}));});
test('global schedule uses local date even across UTC midnight',()=>{const t={...trip,globalJourney:{stops:[{cityId:1,start:'2026-12-06',end:'2026-12-08',city:{name:'Tokyo',timezone:'Asia/Tokyo'}}]}};const row={...a('a','10:00','11:00'),location:'Tokyo',startTime:'2026-12-05T23:00:00Z',endTime:'2026-12-06T00:00:00Z'};const [r]=scheduleRows(t,[row]);assert.equal(r.localDate,'2026-12-06');assert.equal(r.localStart,'08:00');assert.equal(checkOpening({openingHours:'08:00-10:00'},r),'open');assert.equal(proposedMove(t,[row],{activityId:'a',date:'2026-12-07',time:'08:00'}).startTime.toISOString(),'2026-12-06T23:00:00.000Z');});
test('live draft uses only supplied mapped places and never marks unknown as accepted',()=>{const r=draftVisits([{cityId:1,start:'2026-12-06',end:'2026-12-08'}],{1:[{id:'node/1',name:'Museum',category:'museum',openingHours:'24/7'},{id:'node/2',name:'Unknown',category:'attraction'}]},['History']);assert.equal(r.visits.length,2);assert.equal(r.visits[0].hours,'open');assert.equal(r.visits[1].hours,'unknown');assert.equal(r.visits[1].acceptUnknown,false);assert.equal(r.unfilled.length,1);});
import {rankKnownPlaces} from '../src/modules/live-plan.js';
test('AI ranking accepts known unique IDs only',()=>{const p=[{id:'node/1'},{id:'node/2'}];assert.deepEqual(rankKnownPlaces(p,['node/2']),[p[1],p[0]]);assert.throws(()=>rankKnownPlaces(p,['node/9']));assert.throws(()=>rankKnownPlaces(p,['node/1','node/1']));});

test('live draft blocks morning time slots on a documented transfer day',()=>{
 const stops=[{cityId:1,start:'2026-12-07',end:'2026-12-07'}];
 const places={1:[{id:'node/9',name:'Museum',openingHours:'Mo 09:00-18:00'}]};
 const result=draftVisits(stops,places,[],20,undefined,(_city,date,time)=>date!=='2026-12-07'||time>='13:00');
 assert.equal(result.visits[0].time,'14:00');
});
