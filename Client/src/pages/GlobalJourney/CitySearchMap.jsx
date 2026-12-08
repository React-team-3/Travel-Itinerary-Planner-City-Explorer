import {useEffect, useMemo} from 'react';
import {MapContainer,TileLayer,Marker,Popup,useMap} from 'react-leaflet';
import L from 'leaflet';
import {MapPin,Plus,Check,Globe2,Search} from 'lucide-react';
import {locationKind} from "./locationKind.js";
import {cityPresentation,mappedCities} from '../../services/cityPresentation.mjs';
const labels={ar:{title:'اكتشف وجهتك على الخريطة',sub:'ابحث عن مدينة في أي دولة، وحدد نتيجتك على الخريطة قبل إضافتها إلى الرحلة.',initial:'ابدأ بالبحث عن مدينة أو منطقة.',empty:'لا توجد نتائج مطابقة. جرّب اسمًا آخر.',busy:'جارٍ البحث في البيانات الجغرافية…',count:'نتائج البحث',add:'إضافة إلى الرحلة',added:'تمت الإضافة',limit:'الحد الأقصى ٦ محطات',preview:'عرض على الخريطة',note:'تسميات الخريطة الأساسية من OpenStreetMap وقد تختلف عن التسميات المعتمدة في واجهة TripCraft.',world:'عرض كل النتائج'},en:{title:'Explore your destination on the map',sub:'Search any city worldwide, preview its location, then add it to your itinerary.',initial:'Start by searching for a city or region.',empty:'No matching results. Try a different name.',busy:'Searching geographic data…',count:'Search results',add:'Add to journey',added:'Added',limit:'Maximum 6 stays',preview:'Show on map',note:'Base-map labels are supplied by OpenStreetMap and may differ from the TripCraft display convention.',world:'Show all results'}};
const point=c=>[c.lat,c.lng];
const icons=[false,true].map(active=>L.divIcon({className:'gj-search-pin'+(active?' active':''),html:'<span></span>',iconSize:[28,36],iconAnchor:[14,34],popupAnchor:[0,-30]}));
function Viewport({rows,focus}){
  const map=useMap();
  useEffect(()=>{const c=rows.find(r=>r.id===focus);if(c){map.setView(point(c),12,{animate:false});}else if(rows.length===1){map.setView(point(rows[0]),10,{animate:false});}else if(rows.length>1){map.fitBounds(rows.map(point),{padding:[35,35],maxZoom:10});}else{map.setView([22,10],2,{animate:false});}},[map,rows,focus]);
  useEffect(()=>{const ro=new ResizeObserver(()=>map.invalidateSize({animate:false,pan:false}));ro.observe(map.getContainer());return()=>ro.disconnect();},[map]);return null;
}
export default function CitySearchMap({rows,focus,onFocus,onAdd,stops,lang,busy}){
  const w=labels[lang==='ar'?'ar':'en'];
  const cities=useMemo(()=>mappedCities(rows).map(c=>cityPresentation(c,lang)),[rows,lang]);
  const added=id=>stops.some(s=>String(s.city.id)===String(id));
  const label=c=>[c.name,c.displayCountry].filter(Boolean).join(lang==='ar'?'، ':', ');
  return <div className="gj-search-explorer">
    <header className="gj-search-head"><div><h3><Globe2 size={20}/>{w.title}</h3><p>{w.sub}</p></div>{cities.length>0&&<button type="button" onClick={()=>onFocus(null)}>{w.world}</button>}</header>
    <div className="gj-search-split">
      <div className="gj-search-mapwrap"><MapContainer zoomAnimation={false} center={[22,10]} zoom={2} minZoom={2} scrollWheelZoom={false} className="gj-search-map">
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'/>
        <Viewport rows={cities} focus={focus}/>
        {cities.map(c=><Marker key={c.id} position={point(c)} icon={icons[Number(c.id===focus)]} title={label(c)} eventHandlers={{click:()=>onFocus(c.id)}}><Popup autoPan={false}><div className="gj-city-popup" dir={lang==='ar'?'rtl':'ltr'}><strong>{label(c)}</strong><button type="button" disabled={busy||added(c.id)||stops.length>=6} onClick={()=>onAdd(c)}>{added(c.id)?w.added:stops.length>=6?w.limit:w.add}</button></div></Popup></Marker>)}
      </MapContainer></div>
      <aside className="gj-search-list" aria-busy={busy}>
        <div className="gj-search-listhead"><Search size={17}/><strong>{w.count}</strong><span>{cities.length}</span></div>
        {busy?<p role="status" className="gj-search-message">{w.busy}</p>:!cities.length?<div className="gj-search-message"><MapPin size={30}/><p>{rows===null?w.initial:w.empty}</p></div>:cities.map(c=><article key={c.id} className={'gj-search-result '+(focus===c.id?'active':'')}>
          <button type="button" className="gj-search-focus" onClick={()=>onFocus(c.id)} aria-pressed={focus===c.id} title={w.preview}><span className="gj-search-icon"><MapPin size={20}/></span><span><strong>{c.name}</strong><small>{[c.displayRegion,c.displayCountry].filter(Boolean).join(' · ')}</small><small>{locationKind(c,lang)}{c.referenceDate?` · ${lang==='ar'?'مرجع محفوظ':'Saved reference'} (${c.referenceDate})`:null}</small><small dir="ltr" className="gj-coordinates">{c.lat.toFixed(4)}, {c.lng.toFixed(4)}</small></span></button>
          <button type="button" className="gj-search-add" disabled={added(c.id)||stops.length>=6} aria-label={`${added(c.id)?w.added:stops.length>=6?w.limit:w.add}: ${label(c)}`} title={added(c.id)?w.added:stops.length>=6?w.limit:w.add} onClick={()=>{onFocus(c.id);onAdd(c);}}>{added(c.id)?<Check size={18}/>:<Plus size={18}/>}</button>
        </article>)}
      </aside>
    </div><p className="gj-note">{w.note}</p>
  </div>;
}
