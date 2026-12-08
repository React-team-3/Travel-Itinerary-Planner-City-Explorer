import {weatherAlternatives,previewWeatherReplacement} from './weather-planner.js';
import {previewFingerprint,previewRoute,routeRevision} from './route-planner.js';
import {roadRoute} from './routing.js';
import {weatherAt,nearby} from './global-providers.js';
import {geminiJson} from '../providers/gemini.js';
import {scheduleRows,proposedMove} from "./intelligence-domain.js";
import {createLimiter} from '../middleware/rateLimit.js';
import {assistantContext,assistantFallback,assistantInstruction,explicitActivityMove} from './assistant-language.js';
import {Router} from 'express';
import {z} from 'zod';
import {requireAuth} from './auth.js';
import {AppError} from '../utils/AppError.js';
import {sendSuccess as ok} from '../utils/response.js';
import {destinations} from '../data/destinations.js';
import {knownCoordinates,indoorSuggestions} from '../data/places.js';
import {addDays,checkActivity,day} from './domain.js';
import {emptyWorkspace,dailyAdvice} from './workspace-domain.js';
const uuid=z.uuid();const title=z.string().trim().min(1).max(200);
const workspaceSchema=z.object({tasks:z.array(z.object({id:z.string().min(1).max(60),title,done:z.boolean()})).max(60),progress:z.record(uuid,z.enum(['done','skipped'])),journal:z.array(z.object({id:uuid,date:z.iso.date(),text:z.string().trim().min(1).max(2000)})).max(30)}).strict().refine(v=>Object.keys(v.progress).length<=1000&&new Set(v.tasks.map(x=>x.id)).size===v.tasks.length&&new Set(v.journal.map(x=>x.id)).size===v.journal.length,'Duplicate IDs');
async function external(url,options={}){try{const r=await fetch(url,{...options,signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error();return await r.json();}catch{throw AppError.unavailable('External provider unavailable. Try again later.');}}
export function workspaceRoutes(ctx){const r=Router(),db=ctx.prisma; r.use(requireAuth(ctx));
 const owned=async(req,client=db)=>{const t=await client.trip.findFirst({where:{id:uuid.parse(req.params.id),userId:req.user.id}});if(!t)throw AppError.notFound('Trip not found');return t;};
 const full=async(req,client=db)=>{const t=await owned(req,client);const [activities,expenses,w]=await Promise.all([client.tripActivity.findMany({where:{tripId:t.id},orderBy:{startTime:'asc'}}),client.expense.findMany({where:{tripId:t.id},orderBy:{date:'desc'}}),client.tripWorkspace.findUnique({where:{tripId:t.id}})]);const content={...emptyWorkspace(),...w?.content};const ids=new Set(activities.map(a=>a.id));content.progress=Object.fromEntries(Object.entries(content.progress).filter(([id])=>ids.has(id)));return {trip:{...t,startDate:day(t.startDate),endDate:day(t.endDate),budget:Number(t.budget||0)},activities:scheduleRows(t,activities),expenses,revision:w?.revision??0,content,advice:dailyAdvice(t,expenses),destination:t.globalJourney?.stops?.[0]?.city||destinations.find(d=>d.id===t.destinationId)||null};};
 r.get('/:id',async(req,res)=>ok(res,await full(req)));
 r.get('/:id/fx',async(req,res)=>{const t=await owned(req),quote=z.string().regex(/^[A-Z]{3}$/).parse(req.query.quote),base=t.currency;if(base===quote){ok(res,{base,quote,rate:1,date:day(new Date()),source:'Same currency'});return;}const fx=await external(`https://api.frankfurter.dev/v2/rate/${encodeURIComponent(base)}/${quote}`);if(fx.base!==base||fx.quote!==quote||!Number.isFinite(fx.rate)||fx.rate<=0||!z.iso.date().safeParse(fx.date).success)throw AppError.unavailable('Exchange rate unavailable');ok(res,{base,quote,rate:fx.rate,date:fx.date,source:'Frankfurter reference rate'});});

 r.put('/:id',async(req,res)=>{const p=z.object({revision:z.number().int().min(0),content:workspaceSchema}).parse(req.body);const t=await owned(req);const acts=await db.tripActivity.findMany({where:{tripId:t.id},select:{id:true}});if(Object.keys(p.content.progress).some(id=>!acts.some(a=>a.id===id)))throw AppError.badRequest('Unknown activity');let result;try{result=await db.$transaction(async tx=>{await tx.tripWorkspace.upsert({where:{tripId:t.id},create:{tripId:t.id},update:{}});const changed=await tx.tripWorkspace.updateMany({where:{tripId:t.id,revision:p.revision},data:{content:p.content,revision:{increment:1}}});if(!changed.count)throw AppError.conflict('Trip changed in another tab. Reload and retry.');return tx.tripWorkspace.findUnique({where:{tripId:t.id}});},{isolationLevel:'Serializable'});}catch(e){if(['P2034','P2002'].includes(e.code))throw AppError.conflict('Concurrent change. Reload and retry.');throw e;}ok(res,{revision:result.revision,content:result.content});});
 r.post('/:id/offline-expense',async(req,res)=>{const p=z.object({id:uuid,title,amount:z.number().positive().max(99999999.99).refine(v=>Math.abs(v*100-Math.round(v*100))<1e-5),category:z.enum(['Flights','Transportation','Accommodation','Food','Activities','Shopping','Other']),date:z.iso.date(),notes:z.string().max(2000).optional()}).strict().parse(req.body);const t=await owned(req);const data={...p,date:new Date(p.date+'T00:00:00Z'),tripId:t.id};const row=await db.expense.upsert({where:{id:p.id},create:data,update:{}});if(row.tripId!==t.id||row.title!==p.title||Number(row.amount)!==p.amount||day(row.date)!==p.date||row.category!==p.category||(row.notes||'')!==(p.notes||''))throw AppError.conflict('Expense ID already exists with different data');ok(res,{id:row.id});});
 const routeInput=z.object({date:z.iso.date(),mode:z.enum(['driving','walking','cycling']).default('driving'),fixedIds:z.array(uuid).max(10).default([]),acceptUnknown:z.boolean().default(false)});
 const previewId=z.string().regex(/^[a-f0-9]{64}$/);
 const revision=z.string().regex(/^[a-f0-9]{64}:\d+$/);
 r.post('/:id/optimize',async(req,res)=>ok(res,await previewRoute(await full(req),routeInput.strict().parse(req.body))));
 r.post('/:id/optimize/apply',async(req,res)=>{
  const input=routeInput.extend({revision,previewId,ids:z.array(uuid).min(3).max(10)}).strict().parse(req.body);
  const initial=await full(req);
  if(routeRevision(initial)!==input.revision)throw AppError.conflict('Schedule changed. Recalculate.');
  const plan=await previewRoute(initial,input);
  if(!plan.improved||plan.previewId!==input.previewId||plan.ids.join(',')!==input.ids.join(','))throw AppError.conflict('The route proposal changed. Review it again.');
  try{
   await db.$transaction(async tx=>{
    const latest=await full(req,tx);
    if(routeRevision(latest)!==input.revision)throw AppError.conflict('Schedule changed. Recalculate.');
    const updates=new Map(plan.visits.map(visit=>[visit.id,visit]));
    const days=latest.activities.map(a=>updates.has(a.id)?{...a,...updates.get(a.id)}:a).sort((a,b)=>+a.startTime-+b.startTime);
    for(const [position,a] of days.entries()){
     if(!updates.has(a.id)&&a.position===position)continue;
     await tx.tripActivity.update({where:{id:a.id},data:{position,startTime:a.startTime,endTime:a.endTime}});
    }
   },{isolationLevel:'Serializable'});
  }catch(error){
   if(error.code==='P2034')throw AppError.conflict('Concurrent change. Review the schedule.');
   throw error;
  }
  ok(res,{applied:true});
 });
 const weatherInput=z.object({
  activityId:uuid,placeId:z.string().regex(/^(node|way|relation)\/\d+$/),
  mode:z.enum(['driving','walking','cycling']).default('driving'),lang:z.enum(['en','ar']).default('en'),
 });
 r.get('/:id/weather-advice',async(req,res)=>ok(res,await weatherAlternatives(await full(req),z.enum(['en','ar']).default('en').parse(req.query.lang),ctx.workspaceProviders)));
 r.post('/:id/weather-preview',async(req,res)=>{
  const preview=await previewWeatherReplacement(await full(req),weatherInput.strict().parse(req.body),ctx.workspaceProviders);
  ok(res,{...preview,previewId:previewFingerprint(preview)});
 });
 r.post('/:id/weather-apply',async(req,res)=>{
  const input=weatherInput.extend({revision,previewId,acceptUnknownHours:z.boolean(),acceptUnknownCost:z.literal(true)}).strict().parse(req.body);
  const initial=await full(req);
  if(routeRevision(initial)!==input.revision)throw AppError.conflict('Schedule or budget changed. Preview it again.');
  const preview=await previewWeatherReplacement(initial,input,ctx.workspaceProviders);
  if(previewFingerprint(preview)!==input.previewId)throw AppError.conflict('The replacement details changed. Preview it again.');
  if(preview.hours==='unknown'&&!input.acceptUnknownHours)throw AppError.badRequest('Confirm that the opening hours are still unverified.');
  try{
   await db.$transaction(async tx=>{
    const latest=await full(req,tx);
    if(routeRevision(latest)!==input.revision)throw AppError.conflict('Schedule or budget changed. Preview it again.');
    const p=preview.alternative;
    await tx.tripActivity.update({where:{id:input.activityId},data:{
     title:p.name,description:p.openingHours||'Opening hours unknown',latitude:p.lat,longitude:p.lng,
     category:p.category,externalPlaceId:p.id,indoor:true,estimatedCost:null,
    }});
   },{isolationLevel:'Serializable'});
  }catch(error){
   if(error.code==='P2034')throw AppError.conflict('Concurrent change. Review the replacement.');
   throw error;
  }
  ok(res,{applied:true});
 });
  r.post('/:id/assistant',createLimiter({
  windowMs:60000,limit:8,keyGenerator:req=>req.user.id,
 }),async(req,res)=>{
  const {question,lang}=z.object({
   question:z.string().trim().min(2).max(600),lang:z.enum(['en','ar']).default('en'),
  }).strict().parse(req.body);
  const d=await full(req);
  const requestedMove=explicitActivityMove(question,d.activities,d.content.progress);
  if(requestedMove){
   try{
    proposedMove(d.trip,d.activities,requestedMove);
    return ok(res,{source:'TripCraft rules (not AI)',move:requestedMove,
     answer:lang==='ar'?'جهّزت اقتراح نقل النشاط. راجع الموعد ومواعيد العمل قبل التأكيد.':'Review the proposed new time and opening hours before you confirm.'});
   }catch(error){
    if(!(error instanceof AppError))throw error;
    return ok(res,{source:'TripCraft rules (not AI)',move:null,
     answer:lang==='ar'?'الموعد المطلوب لا يناسب مدة النشاط أو جدول الرحلة. اختار موعد تاني.':'The requested time does not fit the activity or itinerary. Choose another time.'});
   }
  }
  const context=assistantContext(d,req.user);
  const fallback=reason=>ok(res,{source:'TripCraft rules (not AI)',answer:assistantFallback(context,lang),move:null,reason});
  if(!ctx.env.GEMINI_API_KEY)return fallback('AI_NOT_CONFIGURED');

  const weatherQuestion=/\b(weather|rain|storm|forecast)\b|طقس|مطر|أمطار|جو/i.test(question);
  const routeQuestion=/\b(route|routing|walking|cycling|driving)\b|مسار|مسارات|مشي|دراجة/i.test(question);
  const placesQuestion=/\b(nearby|restaurant|museum|hotel|attraction)\b|قريب|بالقرب|مطعم|مطاعم|فندق|فنادق|متحف/i.test(question);
  if(weatherQuestion||routeQuestion||placesQuestion){
   const tomorrow=/\btomorrow\b|بكرة|غدا|غدًا/i.test(question);
   const today=day(new Date());
   const requested=tomorrow?addDays(today,1):today;
   const date=requested<d.trip.startDate?d.trip.startDate:requested;
   const city=d.trip.globalJourney?.stops.find(stop=>stop.start<=date&&stop.end>=date)?.city
    ||(!d.trip.globalJourney?d.destination:null);
   const validCity=Number.isFinite(city?.lat)&&Number.isFinite(city?.lng);
   const safely=async fn=>{try{return await fn();}catch(error){if(!(error instanceof AppError))throw error;return null;}};
   context.requestedDate=date;
   await Promise.all([
    weatherQuestion&&validCity&&safely(async()=>{
     const forecast=await weatherAt(city.lat,city.lng);
     const i=forecast.daily.time.indexOf(date);
     if(i>=0)context.weather={city:city.name,date,source:'Open-Meteo',rainProbability:forecast.daily.precipitation_probability_max?.[i]??null,weatherCode:forecast.daily.weather_code?.[i]??null};
    }),
    routeQuestion&&safely(async()=>{
     const visits=d.activities.filter(row=>row.localDate===date&&Number.isFinite(row.latitude)&&Number.isFinite(row.longitude)).slice(0,6);
     if(visits.length<2)return;
     const mode=/\b(cycle|cycling|bicycle)\b|دراجة/i.test(question)?'cycling':/\b(walk|walking)\b|مشي/i.test(question)?'walking':'driving';
     const points=visits.map(row=>[row.latitude,row.longitude]);
     if(points.length>=3&&/optimi[sz]|reorder|تحسين|ترتيب/i.test(question)){
      const plan=await previewRoute(d,{date,mode,fixedIds:[],acceptUnknown:false});
      const {improved,beforeSeconds,afterSeconds,beforeMeters,afterMeters,source}=plan;
      context.routeOptions={mode,improved,beforeSeconds,afterSeconds,beforeMeters,afterMeters,order:plan.visits.map(v=>v.title),source};
      return;
     }
     const route=await roadRoute(points,fetch,mode);
     context.route={mode:route.mode,distanceMeters:route.distance,durationSeconds:route.duration,source:route.source};
    }),
    placesQuestion&&validCity&&safely(async()=>{
     const category=/\b(restaurant|restaurants|food)\b|مطعم|مطاعم/i.test(question)?'restaurants':/\b(hotel|hotels)\b|فندق|فنادق/i.test(question)?'hotels':'attractions';
     const rows=await nearby(city.lat,city.lng,category,lang);
     context.nearby=rows.slice(0,6).map(({name,address,source,openingHours})=>({name,address,source,openingHours}));
    }),
   ]);
  }

  let proposal;
  try{
   proposal=await geminiJson(ctx.env,{
    instruction:assistantInstruction(lang)+' Return a JSON object with answer (up to 180 words) and move. Only propose an existing pending activity move when requested, using its exact ID and local date and time. The user will preview and confirm.',
    input:{question,context},maxOutputTokens:3200,
    responseSchema:{type:'object',properties:{answer:{type:'string'},move:{anyOf:[
     {type:'null'},
     {type:'object',properties:{activityId:{type:'string'},date:{type:'string'},time:{type:'string'}},required:['activityId','date','time']},
    ]}},required:['answer','move']},
   });
  }catch(error){
   if(error instanceof AppError)return fallback(error.code);
   throw error;
  }

  const parsed=z.object({
   answer:z.string().trim().min(1).max(5000),
   move:z.object({activityId:uuid,date:z.iso.date(),time:z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)}).strict().nullable(),
  }).strict().safeParse(proposal);
  if(!parsed.success)return fallback('AI_INVALID_RESPONSE');

  let move=null;
  if(parsed.data.move&&!d.content.progress[parsed.data.move.activityId]){
   try{
    proposedMove(d.trip,d.activities,parsed.data.move);
    move=parsed.data.move;
   }catch(error){
    if(!(error instanceof AppError))throw error;
   }
  }
  ok(res,{source:'Gemini · suggestions only',answer:parsed.data.answer,move});
 });
 return r;}
