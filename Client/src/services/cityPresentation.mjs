// Product display convention only. Never change provider IDs, coordinates,
// country codes, or timezone data used for geographic calculations.
export function cityPresentation(city, lang='en') {
  if (!city) return city;
  if (String(city.id)==='281184'||(String(city.id).startsWith('geo:')&&/^(?:jerusalem|al[ -]?quds|القدس|بيت المقدس)$/i.test(city.name||'')&&Math.abs(city.lat-31.78)<.2&&Math.abs(city.lng-35.22)<.2)) return {...city,
    name:lang==='ar'?'القدس':'Jerusalem',
    displayCountry:lang==='ar'?'فلسطين':'Palestine',
    displayRegion:'',
  };
  return {...city,displayCountry:city.country||'',displayRegion:city.region||''};
}
export function citySearchTerm(query,lang='en') {
  const q=String(query??'').trim();
  const plain=q.replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[,،]/g,' ').replace(/\s+/g,' ').toLowerCase();
  if (/^(?:القدس|مدينة القدس|بيت المقدس)(?: فلسطين)?$/.test(plain)||/^(?:jerusalem|al[ -]?quds)(?: palestine)?$/.test(plain)) return lang==='ar'?'القدس':'Jerusalem';
  return q;
}
export function mappedCities(rows) {
  const seen=new Set();
  return (Array.isArray(rows)?rows:[]).filter(c=>{
    if(!c||c.id==null||seen.has(String(c.id))||!Number.isFinite(c.lat)||!Number.isFinite(c.lng)||Math.abs(c.lat)>90||Math.abs(c.lng)>180)return false;
    seen.add(String(c.id));return true;
  });
}
