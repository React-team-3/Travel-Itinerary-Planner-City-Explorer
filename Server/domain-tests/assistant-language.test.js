import test from 'node:test';import assert from 'node:assert/strict';import {assistantContext,assistantFallback,assistantInstruction,explicitActivityMove} from '../src/modules/assistant-language.js';
const context={destination:'Cairo',advice:{remaining:400,currency:'EGP',remainingDays:2,dailyAllowance:200,overBudget:false},places:[]};
test('assistant fallback respects language and preserves financial facts',()=>{for(const lang of ['en','ar']){const x=assistantFallback(context,lang);assert.match(x,/400 EGP/);assert.match(x,/200 EGP/);assert.match(x,lang==='ar'?/ملخص مبني على قواعد/:/rule-based summary/);}});
test('assistant instruction explicitly chooses output language',()=>{assert.match(assistantInstruction('ar'),/Modern Standard Arabic/);assert.match(assistantInstruction('en'),/clear English/);});

test('assistant context uses owned trip facts without forwarding private profile or expense notes',()=>{
 const input={
  trip:{destination:'Cairo',startDate:'2026-12-07',endDate:'2026-12-08',currency:'EGP',travelers:2,budget:100,globalJourney:{stops:[{city:{name:'Cairo'},start:'2026-12-07',end:'2026-12-08'}],allocations:{food:40}}},
  activities:[{id:'a',title:'Museum',localDate:'2026-12-07',description:'PRIVATE_NOTE'}],
  expenses:[{amount:12.34,category:'food',notes:'PRIVATE_NOTE'}],content:{progress:{a:'done'}},advice:{remaining:87.66},
 };
 const output=assistantContext(input,{interests:['History'],email:'PRIVATE_EMAIL'});
 assert.equal(output.activities[0].status,'done');
 assert.equal(output.spentByCategory.food,12.34);
 assert.equal(output.categoryAllocations.food,40);
 assert.equal(output.stops[0].name,'Cairo');
 assert.doesNotMatch(JSON.stringify(output),/PRIVATE_/);
});

test('deterministic move requires a unique pending activity and an explicit time',()=>{
 const rows=[{id:'a',title:'دار بن لقمان'}];
 const request='انقل دار بن لقمان يوم 2026-12-07 إلى 11:00';
 assert.deepEqual(explicitActivityMove(request,rows,{}),{activityId:'a',date:'2026-12-07',time:'11:00'});
 assert.equal(explicitActivityMove(request,rows,{a:'done'}),null);
 assert.equal(explicitActivityMove(request+' أو 12:00',rows,{}),null);
 assert.equal(explicitActivityMove('What if I move دار بن لقمان on 2026-12-07 to 11:00?',rows,{}),null);
});
