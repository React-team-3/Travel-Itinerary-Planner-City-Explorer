// Search aliases are query hints only; coordinates, IDs and timezones come from GeoNames.
// Egyptian subdivision names: https://www.geonames.org/EG/administrative-division-egypt.html
export const normalizeName = value => String(value ?? '').normalize('NFKD').replace(/\p{M}/gu,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ـ/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().toLowerCase();
const aliases = [
 ['المنصورة','Mansoura','Al Mansurah',360761], ['الشرقية','Sharqia','Ash Sharqiyah',360016],
 ['الزقازيق','Zagazig','Az Zaqaziq'], ['القاهرة','Cairo','Al Qahirah'], ['الإسكندرية','Alexandria','Al Iskandariyah'],
 ['الدقهلية','Dakahlia','Ad Daqahliyah'], ['الجيزة','Giza','Al Jizah'], ['القليوبية','Qalyubia','Al Qalyubiyah'],
 ['البحيرة','Beheira','Al Buhayrah'], ['الغربية','Gharbia','Al Gharbiyah'], ['المنوفية','Monufia','Al Minufiyah'],
 ['كفر الشيخ','Kafr El Sheikh','Kafr ash Shaykh'], ['دمياط','Damietta','Dumyat'], ['بورسعيد','Port Said','Bur Said'],
 ['الإسماعيلية','Ismailia','Al Ismailiyah'], ['السويس','Suez','As Suways'], ['شمال سيناء','North Sinai','Shamal Sina'],
 ['جنوب سيناء','South Sinai','Janub Sina'], ['مطروح','Matrouh','Matruh'], ['البحر الأحمر','Red Sea','Al Bahr al Ahmar'],
 ['الفيوم','Fayoum','Al Fayyum'], ['بني سويف','Beni Suef','Bani Suwayf'], ['المنيا','Minya','Al Minya'],
 ['أسيوط','Asyut','Assiut'], ['سوهاج','Sohag','Suhaj'], ['قنا','Qena','Qina'], ['الأقصر','Luxor','Al Uqsur'],
 ['أسوان','Aswan','Aswan'], ['الوادي الجديد','New Valley','Al Wadi al Jadid'], ['شرم الشيخ','Sharm El Sheikh','Sharm ash Shaykh'],
 ['الغردقة','Hurghada','Al Ghardaqah'], ['طنطا','Tanta','Tanta'], ['بنها','Banha','Banha'], ['المعادي','Maadi','Al Maadi'],
 ['القدس','Jerusalem','Al Quds',281184],
];
export function searchPlan(query,country='') {
 const q=String(query).trim(), key=normalizeName(q), bare=key.replace(/^(?:محافظه|مدينه|مركز|governorate(?: of)?)\s+/, '').replace(/\s+(?:مصر|egypt|governorate|محافظه)$/,'');
 const hit=aliases.find(a=>a.slice(0,3).some(n=>normalizeName(n)===bare));
 const egypt=hit&&hit[3]!==281184;
 const region=country==='world'?'':country||(egypt?'EG':'');
 const terms=[q];
 if(hit){terms.push(hit[1],hit[2]);}else if(bare!==key){terms.push(bare);}else if(key!==q.toLowerCase()){terms.push(key);}
 return {terms:[...new Set(terms)].slice(0,3),country:region,id:hit?.[3]&&(!country||country==='world'||country==='EG'&&egypt)?hit[3]:null,preferred:hit?.slice(0,3)||[],governorate:/محافظه|governorate/.test(key)};
}
export function rankCities(rows,plan,query){
 const targets=[query,...plan.preferred].map(normalizeName);
 const score=r=> (r.id===plan.id?1000:0)+(targets.includes(normalizeName(r.name))?100:0)+(plan.country&&r.countryCode===plan.country?50:0)+(plan.governorate&&r.featureCode==='ADM1'?200:0)+(r.featureCode==='PPLA'||r.featureCode==='PPLC'?5:0);
 const unique=new Map();for(const r of rows){const old=unique.get(r.id);if(!old||old.referenceDate&&!r.referenceDate)unique.set(r.id,r);}return [...unique.values()].sort((a,b)=>score(b)-score(a)).slice(0,100);
}
export function distanceKm(a,b){const rad=Math.PI/180, x=Math.sin((b.lat-a.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((b.lng-a.lng)*rad/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,x))));}
