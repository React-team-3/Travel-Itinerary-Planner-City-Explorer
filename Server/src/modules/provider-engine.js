import {AppError} from '../utils/AppError.js';
// Process-local, bounded cache. Never persist GPS searches or provider secrets.
export function createProviderEngine({now=Date.now,maxEntries=400}={}){
 const cache=new Map(),pending=new Map(),health=new Map();
 async function run(name,fn){const h=health.get(name);if(h?.until>now())throw AppError.unavailable('Provider cooling down');try{const value=await fn();health.set(name,{failures:0,until:0});return value;}catch(e){const failures=(health.get(name)?.failures||0)+1;health.set(name,{failures,until:now()+(e.providerStatus===429?120000:e.providerStatus===401||e.providerStatus===403?300000:Math.min(60000,2000*2**Math.min(failures,5)))});throw e;}}
 async function get(key,ttl,loader){const h=cache.get(key);if(h?.until>now())return h.value;if(pending.has(key))return pending.get(key);const p=Promise.resolve().then(loader).then(value=>{if(cache.size>=maxEntries&&!cache.has(key))cache.delete(cache.keys().next().value);cache.set(key,{value,until:now()+ttl});return value;}).finally(()=>pending.delete(key));pending.set(key,p);return p;}
 async function fallback(providers){for(const {name,load} of providers){try{return await run(name,load);}catch{/* only operational data-source attempts; no fabricated results */}}throw AppError.unavailable('Live providers unavailable. Retry later.');}
 return {run,get,fallback};
}
export const providerEngine=createProviderEngine();
export async function providerJson(url,{fetcher=fetch,timeout=10000,options={}}={}){
 const signal=AbortSignal.timeout(timeout);
 let response;
 try{
  response=await fetcher(url,{...options,redirect:'error',signal});
 }catch{
  throw transportFailure(signal);
 }
 if(!response.ok){
  const codes={400:'PROVIDER_INVALID_REQUEST',401:'PROVIDER_AUTHENTICATION',403:'PROVIDER_ACCESS_DENIED',429:'PROVIDER_QUOTA_OR_RATE_LIMIT'};
  const error=AppError.unavailable('Provider HTTP failure',codes[response.status]||'PROVIDER_HTTP_FAILURE');
  error.providerStatus=response.status;
  throw error;
 }
 try{
  return await response.json();
 }catch{
  if(signal.aborted)throw transportFailure(signal);
  throw AppError.unavailable('Provider returned invalid JSON','PROVIDER_INVALID_RESPONSE');
 }
}

function transportFailure(signal){
 return signal.aborted
  ? AppError.unavailable('Provider request timed out','PROVIDER_TIMEOUT')
  : AppError.unavailable('Provider network request failed','PROVIDER_NETWORK_FAILURE');
}
