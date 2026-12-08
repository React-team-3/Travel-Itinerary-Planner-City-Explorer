import {AppError} from '../utils/AppError.js';
import {nearby,resolvePlace,weatherAt} from './global-providers.js';
import {distanceKm} from './geographic-search.js';
import {openingStatus,point} from './global-domain.js';
import {travelMatrix} from './routing.js';
import {routeRevision} from './route-planner.js';

const indoor=new Set(['museum','gallery','aquarium']);
const severeCodes=new Set([65,67,75,82,95,96,99]);
const cityFor=(data,date)=>data.trip.globalJourney?data.trip.globalJourney.stops.find(s=>s.start<=date&&s.end>=date)?.city:data.destination;
export function outdoorRisk(forecast,date){
 const i=forecast?.daily?.time?.indexOf(date)??-1;
 if(i<0)return null;
 const probability=forecast.daily.precipitation_probability_max?.[i]??null;
 const code=forecast.daily.weather_code?.[i]??null;
 return probability>=60||severeCodes.has(code)?{probability,code}:null;
}

export async function weatherAlternatives(data,lang,{weather=weatherAt,places=nearby}={}){
 const periods=data.trip.globalJourney?.stops??[{city:data.destination,start:data.trip.startDate,end:data.trip.endDate}];
 const affected=[],alternatives=[],forecastDates=new Set(),unavailable=[];
 let success=0;
 for(const period of periods){
  const c=period.city;
  if(!point(c?.lat,c?.lng)){unavailable.push(c?.name??'Destination');continue;}
  const forecast=await weather(c.lat,c.lng).catch(()=>null);
  if(!forecast){unavailable.push(c.name);continue;}
  success++;
  forecast.daily.time.forEach(date=>forecastDates.add(date));
  const rows=data.activities.filter(a=>a.indoor===false&&!data.content.progress[a.id]&&a.localDate>=period.start&&a.localDate<=period.end&&outdoorRisk(forecast,a.localDate));
  if(!rows.length)continue;
  const catalog=await places(c.lat,c.lng,'attractions',lang).catch(()=>null);
  if(!catalog)unavailable.push(c.name+' (places)');
  for(const row of rows){
   affected.push({id:row.id,title:row.title,date:row.localDate,...outdoorRisk(forecast,row.localDate)});
   const options=(catalog||[]).filter(p=>indoor.has(p.category)&&p.id!==row.externalPlaceId&&openingStatus(p.openingHours,row.localDate,row.localStart,row.localEnd)!=='closed');
   const origin=point(row.latitude,row.longitude)?{lat:row.latitude,lng:row.longitude}:c;
   options.sort((a,b)=>distanceKm(origin,a)-distanceKm(origin,b));
   alternatives.push(...options.slice(0,5).map(p=>({...p,activityId:row.id})));
  }
 }
 if(!success)throw AppError.unavailable('Forecast providers unavailable');
 return {affected,alternatives,forecastDates:[...forecastDates].sort(),unavailable,source:'Open-Meteo'};
}

export async function previewWeatherReplacement(data,input,{weather=weatherAt,place=resolvePlace,matrix=travelMatrix}={}){
 const activity=data.activities.find(row=>row.id===input.activityId);
 if(!activity)throw AppError.notFound('Activity not found');
 if(activity.indoor!==false||data.content.progress[activity.id]||!activity.endTime)throw AppError.conflict('Choose a pending outdoor activity with a valid time.');
 const city=cityFor(data,activity.localDate);
 if(!point(city?.lat,city?.lng)||!point(activity.latitude,activity.longitude))throw AppError.badRequest('This activity and its destination need mapped locations.');
 const [forecast,alternative]=await Promise.all([weather(city.lat,city.lng),place(input.placeId,input.lang)]);
 const risk=outdoorRisk(forecast,activity.localDate);
 if(!risk)throw AppError.conflict('The available forecast no longer flags this activity.');
 if(!indoor.has(alternative.category)||distanceKm(city,alternative)>10||alternative.id===activity.externalPlaceId)throw AppError.badRequest('Choose a nearby mapped indoor alternative.');
 const hours=openingStatus(alternative.openingHours,activity.localDate,activity.localStart,activity.localEnd);
 if(hours==='closed')throw AppError.badRequest('The alternative is closed during this visit.');
 const rows=data.activities.filter(a=>a.localDate===activity.localDate);
 const index=rows.findIndex(a=>a.id===activity.id),previous=rows[index-1],next=rows[index+1];
 const coordinates=[[activity.latitude,activity.longitude],[alternative.lat,alternative.lng]];
 const neighbors=[previous,next].filter(Boolean);
 if(neighbors.some(a=>!point(a.latitude,a.longitude)||!a.endTime))throw AppError.unavailable('Adjacent visits need valid times and locations to assess the change.');
 const routing=neighbors.length?await matrix([...coordinates,...neighbors.map(a=>[a.latitude,a.longitude])],input.mode):null;
 let beforeSeconds=0,afterSeconds=0,beforeMeters=0,afterMeters=0;
 const legs=[];
 if(previous)legs.push({from:2,to:1,oldFrom:2,oldTo:0,gap:(+new Date(activity.startTime)-+new Date(previous.endTime))/1000});
 if(next){const i=previous?3:2;legs.push({from:1,to:i,oldFrom:0,oldTo:i,gap:(+new Date(next.startTime)-+new Date(activity.endTime))/1000});}
 for(const {from,to,oldFrom,oldTo,gap} of legs){
  const seconds=routing.durations[from][to];
  if(seconds>gap)throw AppError.conflict('Travel to the alternative cannot fit the current schedule.');
  beforeSeconds+=routing.durations[oldFrom][oldTo];afterSeconds+=seconds;
  beforeMeters+=routing.distances[oldFrom][oldTo];afterMeters+=routing.distances[from][to];
 }
 return {
  revision:routeRevision(data),original:{id:activity.id,name:activity.title,lat:activity.latitude,lng:activity.longitude},
  alternative,hours,risk,date:activity.localDate,start:activity.localStart,end:activity.localEnd,timezone:activity.zone,
  budget:{currency:data.trip.currency,remaining:data.advice.remaining,previousEstimate:activity.estimatedCost==null?null:Number(activity.estimatedCost),alternativeEstimate:null},
  travel:{beforeSeconds,afterSeconds,beforeMeters,afterMeters,mode:input.mode,legs:legs.length,source:routing?.source??null}
 };
}
