import {geoCities,geoNearby,geoResolve,geoRoute,geoEnabled} from '../src/modules/geoapify.js';
if(!geoEnabled()) { console.error('GEOAPIFY_NOT_CONFIGURED'); process.exit(1); }
// This explicit live test makes more than 54 requests. Run once per verification.
const names=[
 ['القاهرة','Cairo'],['الإسكندرية','Alexandria'],['بورسعيد','Port Said'],['السويس','Suez'],['دمياط','Damietta'],['الدقهلية','Dakahlia'],['الشرقية','Sharqia'],['القليوبية','Qalyubia'],['كفر الشيخ','Kafr El Sheikh'],['الغربية','Gharbia'],['المنوفية','Monufia'],['البحيرة','Beheira'],['الإسماعيلية','Ismailia'],['الجيزة','Giza'],['بني سويف','Beni Suef'],['الفيوم','Fayoum'],['المنيا','Minya'],['أسيوط','Asyut'],['سوهاج','Sohag'],['قنا','Qena'],['أسوان','Aswan'],['الأقصر','Luxor'],['البحر الأحمر','Red Sea'],['الوادي الجديد','New Valley'],['مطروح','Matrouh'],['شمال سيناء','North Sinai'],['جنوب سيناء','South Sinai']
];
const extra=[['المنصورة','Mansoura','EG'],['الزقازيق','Zagazig','EG'],['المعادي','Maadi','EG'],['ميت غمر','Mit Ghamr','EG'],['لشبونة','Lisbon','PT'],['كيوتو','Kyoto','JP']];
for(const [ar,en] of names){
 const results=[];
 for(const [term,lang] of [[ar+' محافظة','ar'],[en+' Governorate','en']])try{
  const rows=await geoCities(term,lang,'EG');results.push(rows.some(r=>r.featureCode==='ADM1')?'ADM1':rows.length?'OTHER':'EMPTY');
 }catch(e){results.push(e.code||'FAILED');}
 if(results.some(result=>result!=='ADM1'))process.exitCode=1;
 console.log(en,...results);
}
for(const [ar,en,country] of extra){
 const results=[];
 for(const [term,lang] of [[ar,'ar'],[en,'en']])try{results.push((await geoCities(term,lang,country)).length?'OK':'EMPTY');}catch(e){results.push(e.code||'FAILED');}
 console.log(en,...results);
}
for(const category of ['restaurants','hotels','attractions'])try{
 const rows=await geoNearby(30.0444,31.2357,category,'en',{radius:3500,name:''});
 const detail=rows.length?await geoResolve(rows[0].id,'en'):null;
 console.log(category,rows.length,detail?.id===rows[0]?.id&&detail?'DETAIL_OK':'DETAIL_MISSING');
}catch(e){console.log(category,e.code||'FAILED');}
for(const mode of ['driving','walking','cycling'])try{
 const r=await geoRoute([[30.0444,31.2357],[30.0478,31.2336]],mode);
 console.log(mode,Math.round(r.distance),Math.round(r.duration),r.coordinates.length);
}catch(e){console.log(mode,e.code||'FAILED');}
for(const endpoint of ['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter'])try{
 const response=await fetch(endpoint,{method:'POST',body:new URLSearchParams({data:'[out:json][timeout:8];nwr(around:500,30.0444,31.2357)["tourism"="museum"];out center 3;'}),headers:{'User-Agent':'TripCraft/1.0'},signal:AbortSignal.timeout(12000)});
 const data=response.ok?await response.json():null;
 console.log(new URL(endpoint).hostname,response.status,Array.isArray(data?.elements)?data.elements.length:'NO_RESULT');
}catch(e){console.log(new URL(endpoint).hostname,e.name,e.cause?.code||'');}
