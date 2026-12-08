import {createHash} from 'node:crypto';
import {day,budget,checkActivity} from './domain.js';
import {openingStatus,localInstant,point} from './global-domain.js';
import {dailyAdvice,emptyWorkspace} from './workspace-domain.js';
import {AppError} from '../utils/AppError.js';
export function localParts(value,zone='UTC'){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value)).map(p=>[p.type,p.value]));
 return {date:`${parts.year}-${parts.month}-${parts.day}`,time:`${parts.hour}:${parts.minute}`};
}
export function activityZone(trip,a){
 const stops=trip.globalJourney?.stops||[];
 const candidates=stops.filter(s=>{const date=localParts(a.startTime,s.city.timezone).date;return date>=s.start&&date<=s.end;});
 const named=stops.find(s=>s.city.name===a.location);if(named)return named.city.timezone;
 if(candidates.length===1)return candidates[0].city.timezone;return 'UTC';
}
export function activityDay(trip,a){return localParts(a.startTime,activityZone(trip,a)).date;}
export function scheduleRows(trip,activities){return [...activities].sort((a,b)=>+new Date(a.startTime)-+new Date(b.startTime)).map(a=>{const zone=activityZone(trip,a),s=localParts(a.startTime,zone),e=a.endTime?localParts(a.endTime,zone):null;return {...a,localDate:s.date,localStart:s.time,localEnd:e?.time??null,zone};});}
export function snapshot(trip,activities,expenses){const order=rows=>rows.map(r=>[r.id,new Date(r.updatedAt??r.createdAt??0).toISOString()]).sort((a,b)=>a[0].localeCompare(b[0]));return createHash('sha256').update(JSON.stringify([trip.id,new Date(trip.updatedAt??0).toISOString(),order(activities),order(expenses)])).digest('hex');}
export function assess(trip,activities,expenses,content,checks={},now=new Date()){
 const rows=scheduleRows(trip,activities),b=budget(trip,expenses),advice=dailyAdvice(trip,expenses,now),tasks=content?.tasks??emptyWorkspace().tasks;
 const progress=content?.progress||{},estimated=rows.filter(a=>a.estimatedCost!=null),estimatedCost=estimated.reduce((s,a)=>s+Math.round(Number(a.estimatedCost)*100),0)/100;
 const overlaps=new Set();for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){if(!rows[i].endTime||+new Date(rows[j].startTime)>=+new Date(rows[i].endTime))break;overlaps.add(rows[i].id);overlaps.add(rows[j].id);}
 const ratio=(n,d)=>d?Math.round(n/d*100):null;
 const hours=Object.values(checks.hours||{}).filter(x=>x==='open'||x==='closed'),weather=Object.values(checks.weather||{}).filter(x=>x==='ok'||x==='risk'),legs=checks.legs||[],knownLegs=legs.filter(x=>x.status==='ok'||x.status==='tight');
 const metrics=[{key:'budget',score:b.totalBudget>0?b.totalExpenses<=b.totalBudget?100:Math.round(b.totalBudget/b.totalExpenses*100):null},{key:'schedule',score:ratio(rows.filter(a=>a.endTime&&+new Date(a.endTime)>+new Date(a.startTime)&&!overlaps.has(a.id)).length,rows.length)},{key:'route',score:ratio(knownLegs.filter(x=>x.status==='ok').length,knownLegs.length)},{key:'hours',score:ratio(hours.filter(x=>x==='open').length,hours.length)},{key:'weather',score:ratio(weather.filter(x=>x==='ok').length,weather.length)},{key:'readiness',score:ratio(tasks.filter(t=>t.done).length,tasks.length)}];
 const measured=metrics.filter(m=>m.score!=null);return {rows,metrics,score:measured.length?Math.round(measured.reduce((s,m)=>s+m.score,0)/measured.length):null,coverage:measured.length,checks,budget:b,advice,estimatedCost,estimatedCount:estimated.length,allocations:Object.entries(trip.globalJourney?.allocations||{}).map(([category,planned])=>({category,planned,spent:b.categories[category]||0})),progress:{total:rows.length,done:rows.filter(a=>progress[a.id]==='done').length,skipped:rows.filter(a=>progress[a.id]==='skipped').length},revision:snapshot(trip,activities,expenses)};
}
export function consecutiveLegs(rows,date){const list=rows.filter(a=>a.localDate===date);return list.slice(1).map((to,i)=>{const from=list[i];return {from,to,gap:from.endTime?Math.floor((+new Date(to.startTime)-+new Date(from.endTime))/1000):null};});}
export function legResult(leg,route){const valid=Number.isFinite(route?.duration)&&route.duration>=0&&leg.gap!=null;return {from:leg.from.id,to:leg.to.id,gap:leg.gap,duration:valid?route.duration:null,distance:valid?route.distance:null,status:valid?(route.duration<=leg.gap?'ok':'tight'):'unknown'};}
export function checkOpening(place,row){return row.localEnd?openingStatus(place?.openingHours,row.localDate,row.localStart,row.localEnd):'unknown';}
export function proposedMove(trip,activities,change){const a=activities.find(x=>x.id===change.activityId);if(!a)throw AppError.notFound('Activity not found');const zone=activityZone(trip,a),startTime=localInstant(change.date,change.time,zone),endTime=new Date(+startTime+(+new Date(a.endTime)-+new Date(a.startTime)));if(!a.endTime||!Number.isFinite(+endTime)||+endTime<=+startTime)throw AppError.badRequest('Activity has no valid duration');const candidate={...a,startTime,endTime};const s=localParts(startTime,zone),e=localParts(endTime,zone);if(s.date!==e.date||s.date<day(trip.startDate)||s.date>day(trip.endDate))throw AppError.badRequest('Move must stay within a single local trip day');if(trip.globalJourney){const stay=trip.globalJourney.stops.find(x=>x.city.timezone===zone&&x.start<=s.date&&x.end>=s.date&&(!a.location||x.city.name===a.location));if(!stay)throw AppError.badRequest('Move must stay within the original city dates');}else checkActivity(candidate,trip,[]);
 if(activities.some(x=>x.id!==a.id&&+new Date(x.startTime)<+endTime&&+new Date(x.endTime??x.startTime)>+startTime))throw AppError.conflict('Activity overlaps an existing activity','TIME_CONFLICT');return candidate;}
export const mapped=a=>point(a.latitude,a.longitude);
