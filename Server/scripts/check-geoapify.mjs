import {geoCities, geoNearby, geoResolve, geoRoute} from '../src/modules/geoapify.js';

const verifyOnly=process.argv.includes('--verify-key');
let stage='CONFIGURATION';
try {
 if (!process.env.GEOAPIFY_API_KEY?.trim()) {
  throw Object.assign(new Error(), {code:'GEOAPIFY_NOT_CONFIGURED'});
 }

 // Use a standard control query to verify usable credentials independently.
 stage='SEARCH_CONTROL';
 const control=await geoCities('Cairo','en','EG');
 if (!control.length) {
  throw Object.assign(new Error(), {code:'CONTROL_SEARCH_EMPTY'});
 }
 console.log('SEARCH_CONTROL OK');
 if (!verifyOnly) {
  const checks=[
   ['SEARCH_AR',async()=> (await geoCities('المنصورة','ar','EG')).length],
   ['SEARCH_EN',async()=> (await geoCities('Mansoura','en','EG')).length],
   ['PLACES',async()=> {
    const places=await geoNearby(30.0444,31.2357,'attractions','en',{radius:5000,name:''});
    if (!places.length) return false;
    try { await geoResolve(places[0].id,'en'); }
    catch (error) { report('DETAILS',error); }
    return true;
   }],
   ['ROUTING',async()=> Boolean(await geoRoute([[30.0444,31.2357],[30.0478,31.2336]],'walking'))]
  ];
  for (const [name,check] of checks) {
   try {
    if (await check()) console.log(name+' OK');
    else report(name,{code:'VALID_EMPTY_RESULT'});
   } catch (error) { report(name,error); }
  }
 }
} catch (error) {
 report(stage,error);
}

function report(stage,error) {
 const code=typeof error.code==='string' && /^[A-Z][A-Z0-9_]{0,60}$/.test(error.code) ? error.code : 'UNEXPECTED_FAILURE';
 const status=Number.isInteger(error.providerStatus) ? ' HTTP '+error.providerStatus : '';
 console.error(stage+' '+code+status);
 process.exitCode=1;
}
