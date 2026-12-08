import {lazy,Suspense,useState} from 'react';
import {Link} from 'react-router-dom';
import {Field,ActionError,Form} from '../../connected/ui';
import {useAction} from '../../connected/hooks.js';
import {money} from '../../connected/format.js';
import {useLocale,trText} from '../../i18n/locale.js';
import * as service from '../../services/workspaceService';

const PreviewMap=lazy(()=>import('../../components/MapView/MapView'));
const modes=[['driving','Driving','قيادة'],['walking','Walking','مشي'],['cycling','Cycling','دراجة']];
function Mode({value,onChange,ar}){
 return <Field label={ar?'وسيلة التنقل':'Travel mode'}><select value={value} onChange={e=>onChange(e.target.value)}>
  {modes.map(([id,en,arabic])=><option key={id} value={id}>{ar?arabic:en}</option>)}
 </select></Field>;
}
function Comparison({data,ar}){
 const unit=ar?'دقيقة':'min',km=ar?'كم':'km';
 const format=(seconds,meters)=>`${Math.round(seconds/60)} ${unit} · ${(meters/1000).toFixed(1)} ${km}`;
 return <dl className="tw-compare">
  <div><dt>{ar?'الحالي':'Current'}</dt><dd>{format(data.beforeSeconds,data.beforeMeters)}</dd></div>
  <div><dt>{ar?'المقترح':'Proposed'}</dt><dd>{format(data.afterSeconds,data.afterMeters)}</dd></div>
 </dl>;
}

export function Routes({d,reload}){
 const ar=useLocale()==='ar',t=d.trip,word=(en,arabic)=>ar?arabic:en;
 const [date,setDate]=useState(t.startDate),[mode,setMode]=useState('driving'),[fixed,setFixed]=useState([]),[unknown,setUnknown]=useState(false),[plan,setPlan]=useState(null),[applied,setApplied]=useState(false);
 const action=useAction();
 const rows=d.activities.filter(a=>a.localDate===date);
 const change=(setter,value)=>{setter(value);setPlan(null);setApplied(false);};
 const input={date,mode,fixedIds:fixed,acceptUnknown:unknown};
 return <section className="tc-panel tw-panel">
  <h2>{word('Compare and optimize a day','قارن وحسّن ترتيب اليوم')}</h2>
  <p className="tc-muted">{word('Keep bookings fixed. The first stop and completed or skipped activities always stay in place.','ثبّت الحجوزات. أول محطة والأنشطة المكتملة أو المتخطاة هتفضل في مكانها.')}</p>
  <div className="gj-two"><Field label={word('Day','اليوم')}><input type="date" min={t.startDate} max={t.endDate} value={date} onChange={e=>{change(setDate,e.target.value);setFixed([]);}}/></Field>
   <Mode value={mode} onChange={v=>change(setMode,v)} ar={ar}/>
  </div>
  <fieldset><legend>{word('Fixed activities','الأنشطة الثابتة')}</legend>{rows.map((row,index)=>{
   const locked=index===0||Boolean(d.content.progress[row.id]);
   return <label className="tc-check" key={row.id}><input type="checkbox" checked={locked||fixed.includes(row.id)} disabled={locked||action.busy} onChange={e=>change(setFixed,e.target.checked?[...fixed,row.id]:fixed.filter(id=>id!==row.id))}/>
    <span>{row.localStart} · {row.title}</span></label>;
  })}</fieldset>
  <label className="tc-check"><input type="checkbox" checked={unknown} onChange={e=>change(setUnknown,e.target.checked)}/>{word('Allow moves when opening hours cannot be verified','اسمح بالنقل لو ساعات العمل مش متحققة')}</label>
  <button className="tc-primary" disabled={action.busy||rows.length<3||rows.length>10} onClick={()=>action.run(async()=>{setApplied(false);setPlan(await service.getOptimization(t.id,input));})}>{word('Compare routes','قارن المسارات')}</button>
  {(rows.length<3||rows.length>10)&&<p>{word('Choose a day with 3–10 mapped activities.','اختار يوم فيه من 3 إلى 10 أنشطة على الخريطة.')}</p>}
  <ActionError action={action}/>
  {applied&&<p role="status">{word('Schedule updated.','الجدول اتحدّث.')}</p>}
  {plan&&<section aria-label={word('Route comparison','مقارنة المسارات')}>
   <Comparison data={plan} ar={ar}/>
   <p className="tc-muted">{plan.source} · {word('Estimates without live traffic','تقديرات من غير حالة المرور اللحظية')}</p>
   {plan.beforeGaps>0&&<p role="status">{word('The current schedule has transfers that do not fit.','وقت التنقل الحالي مش كفاية بين بعض الأنشطة.')}</p>}
   <ol className="tw-order">{plan.visits.map(v=><li key={v.id}>{v.startLocal}–{v.endLocal} · {v.title}{v.hours==='unknown'&&<small> · {word('Hours unverified','ساعات العمل مش متحققة')}</small>}</li>)}</ol>
   {!plan.improved&&<p>{word('No faster order fits the selected constraints.','مفيش ترتيب أسرع يناسب القيود دي.')}</p>}
   {plan.improved&&<button className="tc-primary" disabled={action.busy} onClick={()=>action.run(async()=>{await service.applyOptimization(t.id,input,plan);setPlan(null);setApplied(true);reload();})}>{word('Approve and save schedule','وافق واحفظ الجدول')}</button>}
   <Link className="tc-secondary" to={'/map?'+new URLSearchParams({tripId:t.id,date,mode})}>{word('Open trip map','افتح خريطة الرحلة')}</Link>
  </section>}
 </section>;
}

export function Weather({d,reload}){
 const lang=useLocale(),ar=lang==='ar',word=(en,arabic)=>ar?arabic:en,action=useAction();
 const [result,setResult]=useState(null),[plan,setPlan]=useState(null),[mode,setMode]=useState('driving'),[hours,setHours]=useState(false),[cost,setCost]=useState(false),[applied,setApplied]=useState(false);
 const preview=(activityId,placeId)=>action.run(async()=>{
  setHours(false);setCost(false);setApplied(false);
  setPlan(await service.previewWeather(d.trip.id,{activityId,placeId,lang,mode}));
 });
 const pins=plan?[plan.original,plan.alternative].map(p=>({id:p.id,name:p.name,position:[p.lat,p.lng]})):[];
 return <section className="tc-panel tw-panel">
  <h2>{word('Weather alternatives','بدائل الطقس')}</h2>
  <p>{word('Check the available forecast for pending outdoor activities.','راجع التوقعات المتاحة للأنشطة الخارجية اللي لسه متعملتش.')}</p>
  <Mode value={mode} onChange={v=>{setMode(v);setPlan(null);}} ar={ar}/>
  <button className="tc-primary" disabled={action.busy} onClick={()=>action.run(async()=>{setPlan(null);setApplied(false);setResult(await service.getWeatherAdvice(d.trip.id,lang));})}>{word('Check my itinerary','راجع جدول رحلتي')}</button>
  <ActionError action={action}/>
  {applied&&<p role="status">{word('Replacement saved.','البديل اتحفظ في الجدول.')}</p>}
  {result&&<div className="tw-weather">
   <p>{result.source} · {result.forecastDates[0]} – {result.forecastDates.at(-1)}</p>
   {result.unavailable.length>0&&<p>{word('Unavailable data:','بيانات غير متاحة:')} {result.unavailable.join(' · ')}</p>}
   {!result.affected.length&&<p>{word('No pending outdoor activity was flagged in the available forecast.','التوقعات المتاحة ما أشارتش لخطر على أي نشاط خارجي لسه متعملش.')}</p>}
   {result.affected.map(a=>{
    const alternatives=result.alternatives.filter(p=>p.activityId===a.id);
    return <div key={a.id}>
     <strong>{a.title}</strong> <small>{a.date}{a.probability!=null?' · '+a.probability+'%':''}</small>
     {alternatives.length?<Form submit={word('Preview replacement','عاين البديل')} onSubmit={({place})=>preview(a.id,place)}>
      <Field label={word('Indoor alternative','بديل داخلي')}><select name="place">{alternatives.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
     </Form>:<p>{word('No suitable mapped alternatives were found.','ملقيناش بدائل مناسبة على الخريطة.')}</p>}
    </div>;
   })}
  </div>}
  {plan&&<section aria-label={word('Replacement preview','معاينة البديل')}>
   <h3>{plan.original.name} → {plan.alternative.name}</h3>
   <p>{plan.date} · {plan.start}–{plan.end} · {plan.timezone}</p>
   <p>{plan.alternative.address} {plan.alternative.openingHours&&' · '+plan.alternative.openingHours}</p>
   <div className="tw-preview-map"><Suspense fallback={<p role="status">{trText('Loading…')}</p>}><PreviewMap key={plan.alternative.id} places={pins} onSelect={()=>{}}/></Suspense></div>
   <p className="tw-map-legend"><span>1 · {word('Current visit','المكان الحالي')}: {plan.original.name}</span><span>2 · {word('Proposed visit','المكان المقترح')}: {plan.alternative.name}</span></p>
   {plan.travel.legs>0&&<><Comparison data={plan.travel} ar={ar}/><p>{plan.travel.source}</p></>}
   <p>{word('Remaining actual budget:','الميزانية الفعلية المتبقية:')} {money(plan.budget.remaining,plan.budget.currency)} · {word('Replacement price is unverified. No expense will be recorded.','سعر البديل غير متحقق، ومش هيتسجل أي مصروف.')}</p>
   {plan.budget.previousEstimate!=null&&<p>{word('Previous activity estimate:','تقدير تكلفة النشاط الأصلي:')} {money(plan.budget.previousEstimate,plan.budget.currency)}</p>}
   {plan.hours==='unknown'&&<label className="tc-check"><input type="checkbox" checked={hours} onChange={e=>setHours(e.target.checked)}/>{word('I will verify the opening hours','هراجع ساعات العمل')}</label>}
   <label className="tc-check"><input type="checkbox" checked={cost} onChange={e=>setCost(e.target.checked)}/>{word('I will verify the price','هراجع السعر')}</label>
   <button className="tc-primary" disabled={action.busy||!cost||plan.hours==='unknown'&&!hours} onClick={()=>action.run(async()=>{
    await service.applyWeather(d.trip.id,{activityId:plan.original.id,placeId:plan.alternative.id,lang,mode,revision:plan.revision,previewId:plan.previewId,acceptUnknownHours:hours,acceptUnknownCost:cost});
    setPlan(null);setResult(null);setApplied(true);reload();
   })}>{word('Approve and save replacement','وافق واحفظ البديل')}</button>
  </section>}
 </section>;
}
