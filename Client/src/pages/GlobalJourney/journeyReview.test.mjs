import test from 'node:test';
import assert from 'node:assert/strict';
import {stayIssue,visitIssue,mergeSuggestions,budgetIssue} from './journeyReview.mjs';
const d='2026-12-08',stops=[{city:{id:1},start:d,end:d}];
const v={cityId:1,date:d,time:'10:00',endTime:'11:00',placeId:'node/10',hours:'open'};
test('suggestions preserve manual visits and omit duplicates or overlapping time',()=>{
 const clean={...v,placeId:'node/12',time:'11:00',endTime:'12:00'};
 const result=mergeSuggestions(stops,[v],[v,{...v,placeId:'node/11'},clean]);
 assert.deepEqual(result,{visits:[v,clean],added:1,skipped:2});
});
test('save review catches bookings outside stay, missing acknowledgement and invalid money',()=>{
 assert.equal(stayIssue([{...stops[0],end:'2027-06-01'}]),'length');
 assert.equal(visitIssue(stops,[{...v,date:'2026-12-10'}]),'visitDate');
 assert.equal(visitIssue(stops,[{...v,hours:'unknown'}]),'hours');
 assert.equal(budgetIssue(.3,{Food:.1,Activities:.2}),null);
 assert.equal(budgetIssue(.29,{Food:.1,Activities:.2}),'allocation');
});
