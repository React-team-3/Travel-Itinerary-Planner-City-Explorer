import {api} from '../connected/api';
const root=id=>`/intelligence/${id}`;
export const auditTrip=(id,date,lang)=>api(root(id)+'/audit?'+new URLSearchParams({date,lang}));
export const previewMove=(id,change,lang)=>api(root(id)+'/preview','POST',{change,lang});
export const applyMove=(id,change,lang,revision,acceptUnknown)=>api(root(id)+'/apply','POST',{change,lang,revision,acceptUnknown});
export const saveAllocations=(id,allocations,revision)=>api(root(id)+'/allocations','PATCH',{allocations,revision});
export const schedulePlace=(id,visit)=>api(root(id)+'/visits','POST',visit);
export const saveStays=(id,stops,lang,revision)=>api(root(id)+'/stays','PATCH',{stops,lang,revision});
