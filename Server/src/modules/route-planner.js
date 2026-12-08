import {createHash} from 'node:crypto';
import {AppError} from '../utils/AppError.js';
import {openingStatus,point} from './global-domain.js';
import {resolvePlace} from './global-providers.js';
import {localParts,snapshot} from './intelligence-domain.js';
import {travelMatrix} from './routing.js';

export function previewFingerprint(value){return createHash('sha256').update(JSON.stringify(value)).digest('hex');}

export function routeRevision(data){
 return snapshot(data.trip,data.activities,data.expenses)+':'+data.revision;
}

export function orderVisits(rows,matrix,{fixed=new Set(),hours=new Map(),acceptUnknown=false}={}){
 const n=rows.length;
 const indices=rows.map((_,i)=>i);
 const base=indices.slice(1).reduce((sum,i)=>sum+matrix.durations[i-1][i],0);
 const slots=rows.map(row=>({start:+new Date(row.startTime),end:+new Date(row.endTime)}));
 const cells=rows.map((row,i)=>slots.map((slot,j)=>{
  if(i===j)return {...slot,status:'unchanged'};
  if(fixed.has(row.id)||fixed.has(rows[j].id))return null;
  const end=slot.start+slots[i].end-slots[i].start;
  if(end>slot.end)return null;
  const startLocal=localParts(slot.start,row.zone),endLocal=localParts(end,row.zone);
  if(startLocal.date!==row.localDate||endLocal.date!==row.localDate)return null;
  const status=openingStatus(hours.get(row.id),row.localDate,startLocal.time,endLocal.time);
  if(status==='closed'||status==='unknown'&&!acceptUnknown)return null;
  return {start:slot.start,end,status};
 }));
 let best=indices,bestTime=base;
 function visit(order,left,time){
  if(time>=bestTime)return;
  if(!left.length){best=order;bestTime=time;return;}
  const j=order.length,prior=order.at(-1);
  for(const i of left){
   const cell=cells[i][j];
   if(!cell)continue;
   const seconds=matrix.durations[prior][i];
   if(cells[prior][j-1].end+seconds*1000>cell.start)continue;
   visit([...order,i],left.filter(x=>x!==i),time+seconds);
  }
 }
 visit([0],indices.slice(1),0);
 const score=order=>order.slice(1).reduce((sum,i,j)=>sum+matrix.distances[order[j]][i],0);
 const beforeGaps=indices.slice(1).filter(i=>slots[i-1].end+matrix.durations[i-1][i]*1000>slots[i].start).length;
 return {
  order:best,improved:best!==indices,
  beforeSeconds:base,afterSeconds:bestTime,beforeMeters:score(indices),afterMeters:score(best),beforeGaps,
  visits:best.map((i,j)=>({id:rows[i].id,title:rows[i].title,startTime:new Date(cells[i][j].start),endTime:new Date(cells[i][j].end),
   startLocal:localParts(cells[i][j].start,rows[i].zone).time,endLocal:localParts(cells[i][j].end,rows[i].zone).time,
   hours:cells[i][j].status})),
 };
}

export async function previewRoute(data,input,{matrix=travelMatrix,place=resolvePlace}={}){
 const rows=data.activities.filter(row=>row.localDate===input.date);
 if(rows.length<3||rows.length>10||rows.some(a=>!point(a.latitude,a.longitude)||!a.endTime||+new Date(a.endTime)<=+new Date(a.startTime)))throw AppError.badRequest('Choose a day with 3–10 mapped activities with valid durations.');
 if(new Set(rows.map(a=>a.zone)).size>1)throw AppError.badRequest('Optimize one local time zone at a time.');
 if(input.fixedIds.some(id=>!rows.some(a=>a.id===id)))throw AppError.badRequest('A fixed stop is outside this day.');
 const fixed=new Set([rows[0].id,...input.fixedIds,...rows.filter(a=>data.content.progress[a.id]).map(a=>a.id)]);
 const points=rows.map(a=>[a.latitude,a.longitude]);
 const results=await matrix(points,input.mode);
 const hours=new Map();
 for(const row of rows){
  if(!fixed.has(row.id)&&row.externalPlaceId){
   const record=await place(row.externalPlaceId).catch(()=>null);
   hours.set(row.id,record?.openingHours??null);
  }
 }
 const plan=orderVisits(rows,results,{fixed,hours,acceptUnknown:input.acceptUnknown});
 const preview={...plan,ids:plan.visits.map(v=>v.id),mode:input.mode,source:results.source,fixedIds:[...fixed],revision:routeRevision(data)};
 return {...preview,previewId:previewFingerprint(preview)};
}
