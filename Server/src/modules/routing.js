import {geoEnabled,geoRoute,geoRequest} from './geoapify.js';
import {providerEngine,providerJson} from './provider-engine.js';
import { AppError } from '../utils/AppError.js';
export async function roadRoute(points,fetcher=fetch,mode='driving'){
 if(points.length<2||points.length>25||points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||Math.abs(p[0])>90||Math.abs(p[1])>180))throw AppError.badRequest('Select 2–25 valid stops.');
 if(!['driving','walking','cycling'].includes(mode))throw AppError.badRequest('Invalid route mode');
 if(geoEnabled()&&fetcher===fetch){try{return await providerEngine.get('route:'+JSON.stringify([mode,points]),120000,()=>geoRoute(points,mode));}catch{/* OSRM is a driving-only fallback. */}}
 if(mode!=='driving')throw AppError.unavailable('Selected travel mode unavailable. No driving substitute.');
 const coords=points.map(([lat,lng])=>`${lng},${lat}`).join(';');
 const url=`https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=true&generate_hints=false`;
 const load=async()=>{const payload=await providerJson(url,{fetcher,timeout:12000}),r=payload.routes?.[0];if(payload.code!=='Ok'||!r||!Number.isFinite(r.distance)||!Number.isFinite(r.duration)||r.geometry?.type!=='LineString'||r.geometry.coordinates.length<2||!r.geometry.coordinates.every(p=>Array.isArray(p)&&p.length>=2&&p.every(Number.isFinite)))throw Error('No route');return {source:'OSRM / OpenStreetMap',mode:'driving',distance:r.distance,duration:r.duration,coordinates:r.geometry.coordinates.map(([lng,lat])=>[lat,lng]),legs:(r.legs||[]).map(l=>({distance:l.distance,duration:l.duration,steps:(l.steps||[]).map(s=>({name:s.name||'',type:s.maneuver?.type,modifier:s.maneuver?.modifier,distance:s.distance}))}))};};try{return fetcher===fetch?await providerEngine.get('osrm-route:'+JSON.stringify(points),120000,()=>providerEngine.run('osrm',load)):await load();}catch{throw AppError.unavailable('Road routing unavailable or no drivable route found. Please retry. No straight-line substitute is shown.');}
}

export function drivingMatrix(points){return travelMatrix(points,'driving');}

export async function travelMatrix(points,mode='driving'){
 const providerMode={driving:'drive',walking:'walk',cycling:'bicycle'}[mode];
 if(!providerMode)throw AppError.badRequest('Invalid route mode');
 if(points.length<2||points.length>10||points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||Math.abs(p[0])>90||Math.abs(p[1])>180))throw AppError.badRequest('Invalid matrix points');
 const valid=m=>Array.isArray(m)&&m.length===points.length&&m.every(r=>Array.isArray(r)&&r.length===points.length&&r.every(n=>Number.isFinite(n)&&n>=0));
 return providerEngine.get('matrix:'+JSON.stringify([mode,points]),120000,async()=>{
  if(geoEnabled())try{const places=points.map(([lat,lon])=>({location:[lon,lat]}));const d=await geoRequest('v1/routematrix',{}, {weight:points.length**2,options:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:providerMode,sources:places,targets:places})}});const durations=d.sources_to_targets?.map(row=>row.map(cell=>cell.time));const distances=d.sources_to_targets?.map(row=>row.map(cell=>cell.distance));if(valid(durations)&&valid(distances))return {durations,distances,source:'Geoapify'};}catch{/* fall back */}
  if(mode!=='driving')throw AppError.unavailable('This travel mode is unavailable.');
  return providerEngine.run('osrm',async()=>{const path=points.map(([lat,lon])=>`${lon},${lat}`).join(';');const d=await providerJson(`https://router.project-osrm.org/table/v1/driving/${path}?annotations=duration,distance`);if(d.code!=='Ok'||!valid(d.durations)||!valid(d.distances))throw AppError.unavailable('No complete driving matrix');return {durations:d.durations,distances:d.distances,source:'OSRM'};});
 });
}
