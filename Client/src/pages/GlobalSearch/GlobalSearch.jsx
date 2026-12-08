import {useState, useEffect} from 'react';
import {Link,useNavigate,useSearchParams} from 'react-router-dom';
import {Header, Load, Field, Form} from "../../connected/ui";
import {useLoad} from "../../connected/hooks.js";
import {useLocale, trText as t} from "../../i18n/locale.js";
import {citySearchTerm} from '../../services/cityPresentation.mjs';
import {findCities} from '../../services/globalJourneyService';
import CitySearchMap from '../GlobalJourney/CitySearchMap';
import {CountryFilter} from '../GlobalJourney/GeographicFilters';
import '../GlobalJourney/GlobalJourney.css';
export default function GlobalSearch(){
 const lang=useLocale(),[params]=useSearchParams(),nav=useNavigate(),q=params.get('q')||'',countryParam=params.get('country')||'',trips=useLoad('/trips');
 const [countryEdit,setCountryEdit]=useState(null),[result,setResult]=useState(null),[selection,setSelection]=useState(null),[version,setVersion]=useState(0);
 const country=countryEdit?.from===countryParam?countryEdit.value:countryParam;
 const setCountry=value=>setCountryEdit({from:countryParam,value});
 const key=JSON.stringify([q,lang,countryParam,version]);
 const current=result?.key===key?result:null;
 const rows=current?.rows??null,error=current?.error??'',busy=q.trim().length>=2&&!current;
 const focus=selection?.key===key?selection.id:null;
 const setFocus=id=>setSelection({key,id});
 useEffect(()=>{
  if(q.trim().length<2)return;
  let active=true;
  findCities(citySearchTerm(q,lang),lang,countryParam)
   .then(rows=>{if(active)setResult({key,rows});})
   .catch(e=>{if(active)setResult({key,error:e.message});});
  return()=>{active=false;};
 },[q,lang,countryParam,key]);
 return <><Header title={t('Global search')} subtitle={t('Find your trips or explore live cities on the map.')}/><Form key={q+'|'+countryParam} className="tc-panel" submit={t('Find cities')} onSubmit={async v=>{const query=v.q.trim();if(query===q&&country===countryParam)setVersion(n=>n+1);else nav('/search?'+new URLSearchParams({q:query,...(country?{country}:{})}));}}><Field label={t('Search destinations or cities…')}><input name="q" defaultValue={q} required minLength={2} maxLength={100}/></Field><Field label={lang==='ar'?'الدولة':'Country'}><CountryFilter lang={lang} value={country} onChange={setCountry}/></Field></Form><section className="tc-panel"><h2>{t('My trips')}</h2><Load state={trips}>{items=>{const matching=items.filter(x=>`${x.title} ${x.destination}`.toLocaleLowerCase().includes(q.toLocaleLowerCase()));return matching.length?matching.map(x=><div className="tc-line" key={x.id}><Link to={'/trips/'+x.id}>{x.title}</Link><small>{x.destination}</small></div>):<p>{t('No matching trips')}</p>;}}</Load></section><section className="tc-panel gj-section">{error&&<div role="alert" className="tc-error">{t(error)} <button onClick={()=>setVersion(n=>n+1)}>{t('Retry')}</button></div>}<CitySearchMap rows={rows} focus={focus} onFocus={setFocus} onAdd={c=>nav('/journey?cityId='+encodeURIComponent(c.id)+'&q='+encodeURIComponent(c.name))} stops={[]} lang={lang} busy={busy}/></section></>;
}
