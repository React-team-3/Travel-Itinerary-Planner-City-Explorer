// Small verified reference snapshot, not synthetic demo data. Only used when a
// canonical lookup fails; the UI identifies it as a reference record.
// Attribution: GeoNames (CC BY 4.0), checked 2026-12-07.
// https://www.geonames.org/360761/al-mansurah.html
// https://www.geonames.org/360016/muhafazat-ash-sharqiyah.html
const rows={
 360761:{ar:'المنصورة',en:'Mansoura',regionAr:'الدقهلية',regionEn:'Dakahlia',lat:31.03637,lng:31.38069,featureCode:'PPLA'},
 360016:{ar:'الشرقية',en:'Sharqia',regionAr:'',regionEn:'',lat:30.7,lng:31.8,featureCode:'ADM1'},
};
export function referenceCity(id,lang){const r=rows[id];if(!r)return null;return {id:Number(id),name:lang==='ar'?r.ar:r.en,country:lang==='ar'?'مصر':'Egypt',region:lang==='ar'?r.regionAr:r.regionEn,lat:r.lat,lng:r.lng,timezone:'Africa/Cairo',countryCode:'EG',featureCode:r.featureCode,source:'GeoNames reference',referenceDate:'2026-12-07'};}
