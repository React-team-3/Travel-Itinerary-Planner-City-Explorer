import {geoIdPattern} from './geoapify.js';
import {generateJourneyDraft} from './journey-draft.js';
import {Router} from 'express';
import {z} from 'zod';
import {requireAuth} from './auth.js';
import {createLimiter} from '../middleware/rateLimit.js';
import {AppError} from '../utils/AppError.js';
import {sendSuccess as ok,sendCreated as created} from '../utils/response.js';
import {checkTrip,checkActivity} from './domain.js';
import {allocations,checkStops,openingStatus,localInstant} from './global-domain.js';
import {searchCities,getCity,nearby,resolvePlace,weatherAt} from './global-providers.js';
import {distanceKm} from './geographic-search.js';
import {roadRoute} from './routing.js';
const lang=z.enum(['ar','en']).default('en'),lat=z.number().min(-90).max(90),lng=z.number().min(-180).max(180),id=z.union([z.string().regex(geoIdPattern),z.coerce.number().int().positive()]),date=z.iso.date(),time=z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),money=z.number().min(0).max(99999999.99).refine(v=>Math.abs(v*100-Math.round(v*100))<1e-5);
const qCoord=(limit)=>z.string().regex(/^-?\d+(?:\.\d+)?$/).transform(Number).pipe(z.number().min(-limit).max(limit));
const stay=z.object({cityId:id,start:date,end:date});
const schema=z.object({title:z.string().trim().min(1).max(160),travelers:z.number().int().min(1).max(100),currency:z.string().regex(/^[A-Z]{3}$/),budget:money,allocations:z.record(z.string(),money),stops:z.array(stay).min(1).max(6),language:lang,visits:z.array(z.object({cityId:id,placeId:z.string().regex(/^(node|way|relation)\/\d+$/),date,time,endTime:time,acceptUnknown:z.boolean().default(false)})).max(20).default([])}).strict();
export function globalJourneyRoutes(ctx){const r=Router(),db=ctx.prisma;r.use(requireAuth(ctx));r.use(createLimiter({windowMs:60000,limit:35}));
r.get('/cities',async(req,res)=>ok(res,await searchCities(z.string().trim().min(2).max(100).parse(req.query.q),lang.parse(req.query.lang),fetch,z.union([z.string().regex(/^[A-Z]{2}$/),z.literal('world')]).optional().parse(req.query.country)||'')));
r.get('/cities/:id',async(req,res)=>ok(res,await getCity(id.parse(req.params.id),lang.parse(req.query.lang))));
r.get('/places',async(req,res)=>{const q=z.object({lat:qCoord(90),lng:qCoord(180),category:z.enum(['attractions','restaurants','hotels']),lang,radius:z.coerce.number().int().min(1000).max(50000).default(3500),name:z.string().trim().max(100).optional()}).parse(req.query);ok(res,await nearby(q.lat,q.lng,q.category,q.lang,fetch,{radius:q.radius,allowStale:true,name:q.name}));});
r.get('/weather',async(req,res)=>{const q=z.object({lat:qCoord(90),lng:qCoord(180)}).parse(req.query);ok(res,await weatherAt(q.lat,q.lng));});
r.post('/route',async(req,res)=>{const p=z.object({points:z.array(z.tuple([lat,lng])).min(2).max(25),mode:z.enum(['driving','walking','cycling']).default('driving')}).parse(req.body);ok(res,await roadRoute(p.points,fetch,p.mode));});
r.post('/draft',createLimiter({windowMs:60000,limit:5,keyGenerator:req=>req.user.id}),async(req,res)=>{
 const input=z.object({
  stops:z.array(stay).min(1).max(6),language:lang,
  interests:z.array(z.string().trim().min(1).max(60)).max(10).default([]),
  spendingTier:z.enum(['economy','comfort','luxury']).default('comfort'),visitMinutes:z.union([z.literal(60),z.literal(90),z.literal(120)]).default(90),
  budget:money.optional(),currency:z.string().regex(/^[A-Z]{3}$/).optional(),travelers:z.number().int().min(1).max(100).default(1),
 }).strict().parse(req.body);
 checkTrip({startDate:input.stops[0].start,endDate:input.stops.at(-1).end});
 checkStops(input.stops,input.stops[0].start,input.stops.at(-1).end);
 ok(res,await generateJourneyDraft(ctx.env,input));
});
r.post('/trips',async(req,res)=>{const p=schema.parse(req.body);const startDate=new Date(p.stops[0].start+'T00:00:00Z'),endDate=new Date(p.stops.at(-1).end+'T00:00:00Z');checkTrip({startDate,endDate});checkStops(p.stops,p.stops[0].start,p.stops.at(-1).end);allocations(p.allocations,p.budget);const stops=[];for(const s of p.stops)stops.push({...s,city:await getCity(s.cityId,p.language)});const activities=[];for(const v of p.visits){const s=stops.find(s=>s.cityId===v.cityId&&s.start<=v.date&&s.end>=v.date);if(!s||v.time>=v.endTime)throw AppError.badRequest('Activity is outside its city stay or has invalid times');const place=await resolvePlace(v.placeId,p.language);if(distanceKm(place,s.city)>50)throw AppError.badRequest('Place is outside the selected city area');const status=openingStatus(place.openingHours,v.date,v.time,v.endTime);if(status==='closed')throw AppError.badRequest(`${place.name}: requested time is outside published opening hours`);if(status==='unknown'&&!v.acceptUnknown)throw AppError.badRequest(`${place.name}: opening hours are unverified; confirm before saving`);const a={title:place.name,location:s.city.name,description:`OSM ${place.id} · ${place.openingHours||'Opening hours unknown'} · ${s.city.timezone}`,latitude:place.lat,longitude:place.lng,externalPlaceId:place.id,category:place.category,indoor:['museum','gallery','aquarium'].includes(place.category)?true:['viewpoint','zoo'].includes(place.category)?false:null,startTime:localInstant(v.date,v.time,s.city.timezone),endTime:localInstant(v.date,v.endTime,s.city.timezone),position:activities.length};if(+a.endTime<=+a.startTime||activities.some(b=>+a.startTime<+b.endTime&&+b.startTime<+a.endTime))throw AppError.conflict('Activity overlaps an existing activity','TIME_CONFLICT');activities.push(a);}const t=await db.$transaction(async tx=>{const t=await tx.trip.create({data:{title:p.title,destination:stops.map(s=>s.city.name).join(' → '),startDate,endDate,budget:p.budget,currency:p.currency,travelers:p.travelers,userId:req.user.id,globalJourney:{stops,allocations:p.allocations,language:p.language},activities:{create:activities}}});await tx.notification.create({data:{userId:req.user.id,title:'Trip created',message:t.title,type:'trip'}});return t;});created(res,{id:t.id});});
return r;}
