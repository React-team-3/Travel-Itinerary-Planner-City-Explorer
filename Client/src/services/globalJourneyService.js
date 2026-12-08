import {api} from '../connected/api';
const qs=o=>new URLSearchParams(o).toString();
export const findCities=(q,lang,country='')=>api('/global/cities?'+qs({q,lang,...(country?{country}:{})}))
export const getCity=(id,lang)=>api('/global/cities/'+encodeURIComponent(id)+'?'+qs({lang}));
export const findPlaces=(point,category,lang,{radius=3500,name=''}={})=>api('/global/places?'+qs({lat:point[0],lng:point[1],category,lang,radius,...(name.trim()?{name:name.trim()}:{})}));
export const liveWeather=point=>api('/global/weather?'+qs({lat:point[0],lng:point[1]}));
export const drivingRoute=(points,mode='driving')=>api('/global/route','POST',{points,mode});
export const saveJourney=payload=>api('/global/trips','POST',payload);

export const draftJourney=payload=>api('/global/draft','POST',payload);
