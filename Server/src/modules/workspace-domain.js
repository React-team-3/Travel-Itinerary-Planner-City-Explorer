export const checklist = [ ['documents','Travel documents & entry requirements'], ['insurance','Travel insurance'], ['transport','Transport arrangements'], ['stay','Accommodation confirmation'], ['packing','Packing & essentials'], ['money','Payment methods & local currency'] ].map(([id,title])=>({id,title,done:false}));
export function emptyWorkspace(){return {tasks:checklist.map(x=>({...x})),progress:{},journal:[]};}
export function dailyAdvice(trip,expenses,now=new Date()){
 const d=x=>Date.parse(new Date(x).toISOString().slice(0,10)+'T00:00:00Z');
 const start=d(trip.startDate),end=d(trip.endDate),current=d(now),days=(end-start)/86400000+1;
 const cents=x=>Math.round(Number(x||0)*100),limit=cents(trip.budget),spent=expenses.reduce((n,x)=>n+cents(x.amount),0);
 const elapsed=Math.max(0,Math.min(days,(current-start)/86400000+1)),remainingDays=Math.max(0,(end-Math.max(start,current))/86400000+1);
 const usedDays=Math.max(0,elapsed-(current<=end&&current>=start?1:0));
 const past=expenses.filter(x=>d(x.date)<current&&d(x.date)>=start&&d(x.date)<=end).reduce((n,x)=>n+cents(x.amount),0);
 return {currency:trip.currency,days,spent:spent/100,budget:limit/100,remaining:(limit-spent)/100,remainingDays,dailyAllowance:remainingDays?Math.floor(Math.max(0,limit-spent)/remainingDays)/100:null,projectedTotal:usedDays&&remainingDays?Math.round(spent+past/usedDays*remainingDays)/100:null,overBudget:spent>limit};
}
export function optimizeMatrix(matrix){
 const n=matrix.length;if(n<2||n>10||matrix.some(r=>!Array.isArray(r)||r.length!==n||r.some(x=>!Number.isFinite(x)||x<0)))throw Error('Routing matrix is incomplete');
 const score=order=>order.slice(1).reduce((s,x,i)=>s+matrix[order[i]][x],0);
 const original=Array.from({length:n},(_,i)=>i);let best=original,bestCost=score(original);
 // Keep first and last stops fixed. Exact search for up to 8 intermediate stops.
 function visit(order,left,cost){if(cost>=bestCost)return;if(!left.length){const total=cost+matrix[order.at(-1)][n-1];if(total<bestCost){best=[...order,n-1];bestCost=total;}return;}for(const x of left)visit([...order,x],left.filter(y=>y!==x),cost+matrix[order.at(-1)][x]);}
 visit([0],original.slice(1,-1),0);return {order:best,beforeSeconds:score(original),afterSeconds:bestCost};
}
export function rescheduleSlots(rows,order){
 if(order.length!==rows.length||new Set(order).size!==rows.length||order.some(id=>!rows.some(x=>x.id===id)))throw Error('Invalid activity order');
 const slots=[...rows].sort((a,b)=>+new Date(a.startTime)-+new Date(b.startTime));
 return order.map((id,i)=>{const a=rows.find(x=>x.id===id),s=slots[i],duration=+new Date(a.endTime)-+new Date(a.startTime),start=+new Date(s.startTime),end=start+duration;if(!(duration>0)||end>+new Date(s.endTime))throw Error('An activity does not fit its new time slot. Edit the schedule manually.');return {id,startTime:new Date(start),endTime:new Date(end)};});
}
