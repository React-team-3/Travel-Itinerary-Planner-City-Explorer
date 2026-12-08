import {api} from '../connected/api';
const path=id=>`/workspace/${id}`;
export const getWorkspace=id=>api(path(id));
export const saveWorkspace=(id,revision,content)=>api(path(id),'PUT',{revision,content});
export const getWeatherAdvice=(id,lang='en')=>api(path(id)+'/weather-advice?'+new URLSearchParams({lang}));
export const getOptimization=(id,input)=>api(path(id)+'/optimize','POST',input);
export const applyOptimization=(id,input,p)=>api(path(id)+'/optimize/apply','POST',{...input,ids:p.ids,revision:p.revision,previewId:p.previewId});
export const askAssistant=(id,question,lang='en')=>api(path(id)+'/assistant','POST',{question,lang});
export const previewWeather=(id,input)=>api(path(id)+'/weather-preview','POST',input);
export const applyWeather=(id,input)=>api(path(id)+'/weather-apply','POST',input);
export const offlineExpense=(id,expense)=>api(path(id)+'/offline-expense','POST',expense);
const key='tripcraft-offline-v1';
export function readOffline(){try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}}
export function storeOffline(userId,d){const old=readOffline();if(old?.queue?.length&&(old.userId!==userId||old.trip.id!==d.trip.id))throw Error('Sync or explicitly clear the old offline snapshot first.');const snapshot={userId,trip:{id:d.trip.id,title:d.trip.title,destination:d.trip.destination,startDate:d.trip.startDate,endDate:d.trip.endDate,currency:d.trip.currency,budget:d.trip.budget},activities:d.activities.map(a=>({title:a.title,startTime:a.startTime,endTime:a.endTime,location:a.location})),advice:d.advice,savedAt:new Date().toISOString(),queue:old?.queue||[]};localStorage.setItem(key,JSON.stringify(snapshot));return snapshot;}
export function clearOffline(){localStorage.removeItem(key);}
export async function syncOffline(userId,tripId){const s=readOffline();if(!s||s.userId!==userId||s.trip.id!==tripId)throw Error('No offline snapshot for this account and trip.');for(const e of [...s.queue]){await offlineExpense(tripId,e);const latest=readOffline();if(!latest||latest.userId!==userId||latest.trip.id!==tripId)throw Error('Offline snapshot changed.');latest.queue=latest.queue.filter(x=>x.id!==e.id);localStorage.setItem(key,JSON.stringify(latest));}return readOffline();}

export const getExchangeRate=(id,quote)=>api(path(id)+'/fx?quote='+encodeURIComponent(quote));
