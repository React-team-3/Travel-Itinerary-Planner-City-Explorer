const limit=20;
const day=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||'')&&Number.isFinite(Date.parse(value));
const time=value=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value||'');
export function stayIssue(stops){
 if(!stops.length)return 'stays';
 for(const [i,stay] of stops.entries()){
  if(!day(stay.start)||!day(stay.end)||stay.start>stay.end)return 'dates';
  if(i&&Date.parse(stay.start)-Date.parse(stops[i-1].end)!==86400000)return 'dates';
 }
 return Date.parse(stops.at(-1).end)-Date.parse(stops[0].start)>=90*86400000?'length':null;
}
export function visitIssue(stops,visits,requireReview=true){
 if(visits.length>limit)return 'limit';
 for(const [i,v] of visits.entries()){
  const stay=stops.find(s=>s.city.id===v.cityId);
  if(!stay||v.date<stay.start||v.date>stay.end||!day(v.date)||!time(v.time)||!time(v.endTime)||v.time>=v.endTime)return 'visitDate';
  const existing=visits.slice(0,i).filter(a=>a.date===v.date&&a.cityId===v.cityId);
  if(existing.some(a=>a.placeId===v.placeId))return 'duplicate';
  if(existing.some(a=>v.time<a.endTime&&a.time<v.endTime))return 'overlap';
  if(requireReview&&v.hours==='unknown'&&!v.acceptUnknown)return 'hours';
 }
 return null;
}
export function mergeSuggestions(stops,existing,suggested){
 const visits=[...existing], added=[];
 for(const visit of suggested){
  if(visitIssue(stops,[...visits,visit],false))continue;
  visits.push(visit);
  added.push(visit);
 }
 visits.sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
 return {visits,added:added.length,skipped:suggested.length-added.length};
}
export const toCents=value=>Math.round(Number(value)*100);
export function budgetIssue(budget,alloc){
 const values=[budget,...Object.values(alloc)];
 if(values.some(v=>!Number.isFinite(Number(v))||Number(v)<0||Number(v)>99999999.99||Math.abs(Number(v)*100-toCents(v))>1e-5))return 'money';
 return Object.values(alloc).reduce((sum,value)=>sum+toCents(value),0)>toCents(budget)?'allocation':null;
}
