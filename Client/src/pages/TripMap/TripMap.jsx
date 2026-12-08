import {useTripChoice} from "../../context/tripContext.js";
import {trText, useLocale} from "../../i18n/locale.js";
import {useCallback, useEffect, useMemo, useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {LocateFixed,MapPin,Route,Navigation,Car,Clock,Maximize2} from 'lucide-react';
import {Header,Field,Empty} from '../../connected/ui';
import {getTrips,getTripMap,requestRoute} from '../../services/mapService';
import {validPoint,routePoints} from '../../services/mapRouting.mjs';
import {useTripLocation} from '../../hooks/useTripLocation';
import MapView from '../../components/MapView/MapView';
import PlacesList from '../../components/PlacesList/PlacesList';
import './TripMap.live.css';

function useResource(key,load) {
  const [state,setState]=useState({key:null,loading:true,data:null,error:''});
  const [version,setVersion]=useState(0);
  useEffect(()=>{
    let active=true;
    load().then(data=>{if(active)setState({key,loading:false,data,error:''});}).catch(e=>{if(active)setState({key,loading:false,data:null,error:e.message||'Unable to load data.'});});
    return()=>{active=false;};
  },[key,load,version]);
  return {...(state.key===key?state:{loading:true,data:null,error:''}),reload:()=>setVersion(n=>n+1)};
}
const dayAt=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
const timeLabel=seconds=>{const mins=Math.ceil(seconds/60);return mins>=60?`${Math.floor(mins/60)} h ${mins%60} min`:`${mins} min`;};
function Status({state,children}) {useLocale();return state.loading?<div className="tc-panel" role="status">{""+trText("Loading your trip…")+""}</div>:state.error?<div className="tc-panel tc-error" role="alert">{trText(state.error)} <button type="button" onClick={state.reload}>{""+trText("Retry")+""}</button></div>:children(state.data);}
function Directions({route}) {useLocale();return <section className="tc-live-directions tc-panel"><h2>{""+trText("Directions")+""}</h2><p>{""+trText("Road estimates, not live traffic or turn-by-turn GPS navigation.")+""}</p>{route.legs.map((leg,i)=><details key={i} open={i===0}><summary>{""+trText("Leg")+" "}{trText(i+1)}{trText(Number.isFinite(leg.distance)?` · ${(leg.distance/1000).toFixed(1)} km`:'')}{trText(Number.isFinite(leg.duration)?` · ${timeLabel(leg.duration)}`:'')}</summary><ol>{leg.steps.map((step,j)=><li key={j}><span>{trText([trText(step.type?.replace(/_/g,' ')),trText(step.modifier),step.name].filter(Boolean).join(' · ')||'Continue')}</span><small>{trText(step.distance>=1000?`${(step.distance/1000).toFixed(1)} km`:`${Math.round(step.distance)} m`)}</small></li>)}</ol>{!leg.steps.length&&<p>{""+trText("No turn details returned for this leg.")+""}</p>}</details>)}{!route.legs.length&&<p>{""+trText("The provider returned a road path but no direction steps.")+""}</p>}</section>;}
function TripRoute({trip,location,mode,setMode,enabled,setEnabled}) {useLocale();
  const load=useCallback(()=>getTripMap(trip),[trip]);
  const state=useResource(trip.id,load);
  return <Status state={state}>{data=><RouteWorkspace trip={trip} data={data} location={location} mode={mode} setMode={setMode} enabled={enabled} setEnabled={setEnabled}/>}</Status>;
}
function RouteWorkspace({trip,data,location,mode,setMode,enabled,setEnabled}) {const lang=useLocale(); const local=(a,b)=>lang==='ar'?a:b; const [params]=useSearchParams();
  const [travelMode,setTravelMode]=useState(()=>['walking','cycling'].includes(params.get('mode'))?params.get('mode'):'driving');
  const requestedDay=(Date.parse(params.get('date')||'')-Date.parse(trip.startDate))/86400000;
  const [day,setDay]=useState(Number.isInteger(requestedDay)&&requestedDay>=0&&requestedDay<trip.days?requestedDay:0),[target,setTarget]=useState(params.get('target')|| (mode==='city'?'day':'destination')),[selected,setSelected]=useState(null),[pin,setPin]=useState(null),[picking,setPicking]=useState(false),[fitVersion,setFitVersion]=useState(0),[retry,setRetry]=useState(0);
  const [routeState,setRouteState]=useState({key:'',route:null,error:'',loading:false});
  const date=dayAt(trip.startDate,day);
  const dest=useMemo(()=>{const d=trip.globalJourney?.stops?.find(s=>s.start<=date&&s.end>=date)?.city||data.destination;return d&&validPoint([d.lat,d.lng])?{...d,id:'destination',kind:'destination',position:[d.lat,d.lng]}:null;},[data.destination,trip.globalJourney,date]);
  const scheduled=useMemo(()=>data.activities.filter(a=>a.date?a.date===date:Number(a.day)===day+1),[data.activities,date,day]);
  const places=useMemo(()=>scheduled.filter(a=>a.position),[scheduled]);
  const origin=mode==='device'?location.point:mode==='pin'?pin:mode==='city'?dest?.position:null;
  const points=useMemo(()=>routePoints({mode,origin,destination:dest?.position,places,target}),[mode,origin,dest,places,target]);
  const routeKey=enabled&&points.length>=2&&points.length<=25?JSON.stringify([points,travelMode]):'';
  useEffect(()=>{
    if(!routeKey)return;
    const controller=new AbortController();let active=true;
    const timer=setTimeout(async()=>{try{const [requested,method]=JSON.parse(routeKey);const r=await requestRoute(requested,controller.signal,method);if(active)setRouteState({key:routeKey,route:{...r,end:requested.at(-1)},error:'',loading:false});}catch(e){if(active)setRouteState({key:routeKey,route:null,error:e.name==='TimeoutError'?'Routing timed out. Please retry.':e.message||'Unable to calculate route.',loading:false});}},450);
    return()=>{active=false;clearTimeout(timer);controller.abort();};
  },[routeKey,retry]);
  const shown=routeKey&&routeState.key===routeKey?routeState:{route:null,error:'',loading:Boolean(routeKey)};
  const route=shown.route;
  const focused=selected==='destination'?dest?.position:places.find(p=>p.id===selected)?.position;
  function select(id){setSelected(id);}
  function routeTo(id){setSelected(id);setTarget(id);if(mode==='itinerary'){if(location.point)setMode('device');else{setMode('pin');setPicking(true);}}setEnabled(true);setRetry(n=>n+1);}
  function selectMode(next){if(next!=='device'&&location.tracking)location.stop();setMode(next);setSelected(null);setPicking(next==='pin'&&!pin);if(next==='city')setTarget('day');if(next==='device'){setTarget(t=>t==='day'||t==='destination'||places.some(p=>p.id===t)?t:'destination');location.locate();}setEnabled(true);setRetry(n=>n+1);}
  function chooseDay(n){setDay(n);setSelected(null);setTarget(mode==='city'?'day':'destination');}
  function choosePin(p){setPin(p);setPicking(false);setMode('pin');setEnabled(true);setRetry(n=>n+1);}
  const needsOrigin=mode!=='itinerary'&&!origin;
  return <>
    <div className="tc-panel tc-live-controls">
      <div className="tc-live-controls-top"><Field label={local('وسيلة التنقل','Travel mode')}><select value={travelMode} onChange={e=>setTravelMode(e.target.value)}><option value="driving">{local('سيارة','Driving')}</option><option value="walking">{local('مشي','Walking')}</option><option value="cycling">{local('دراجة','Cycling')}</option></select></Field><Field label={trText("Day of trip")}><select value={day} onChange={e=>chooseDay(Number(e.target.value))}>{Array.from({length:trip.days},(_,i)=><option key={i} value={i}>{""+trText("Day")+" "}{trText(i+1)} · {trText(dayAt(trip.startDate,i))}</option>)}</select></Field>
      {mode!=='itinerary'&&<Field label={trText("End point")}><select value={target} onChange={e=>{setTarget(e.target.value);setSelected(null);setEnabled(true);}}>{dest&&<option value="destination">{trText(dest.name)} {""+trText("· City center")+""}</option>}<option value="day">{""+trText("All mapped activities (in order)")+""}</option>{places.map(p=><option key={p.id} value={p.id}>{trText(p.name)}</option>)}</select></Field>}
      <button type="button" className="tc-primary" disabled={needsOrigin||points.length<2||points.length>25||shown.loading} onClick={()=>{setSelected(null);setEnabled(true);setRetry(n=>n+1);}}><Route size={17}/>{trText(shown.loading?'Calculating…':route?'Recalculate route':'Show road route')}</button></div>
      <div className="tc-live-modes" aria-label={trText("Starting point")}>
        <button type="button" className={mode==='device'?'active':''} aria-pressed={mode==='device'} disabled={location.busy} onClick={()=>selectMode('device')}><LocateFixed size={17}/>{trText(location.busy?'Locating…':location.point?'Refresh my location':'Use my location')}</button>
        <button type="button" className={mode==='pin'?'active':''} aria-pressed={mode==='pin'} onClick={()=>{if(location.tracking)location.stop();setMode('pin');setPicking(true);setEnabled(false);setSelected(null);}}> <MapPin size={17}/> {""+trText("Choose start on map")+""}</button>
        <button type="button" className={mode==='city'?'active':''} aria-pressed={mode==='city'} disabled={!dest} onClick={()=>selectMode('city')}>{""+trText("City preview")+""}</button>
        <button type="button" className={mode==='itinerary'?'active':''} aria-pressed={mode==='itinerary'} onClick={()=>selectMode('itinerary')}>{""+trText("Day itinerary")+""}</button>
        {mode==='device'&&<button type="button" aria-pressed={location.tracking} onClick={()=>location.tracking?location.stop():location.track()}>{trText(location.tracking?'Stop live location':'Follow my location')}</button>}{location.point&&<button type="button" onClick={()=>{location.clear();if(mode==='device'){setMode('itinerary');setEnabled(false);}}}>{""+trText("Forget location")+""}</button>}
      </div>
      <div className="tc-live-privacy"><small>{""+trText("Location is requested only when you choose it. Route coordinates are sent to the routing provider; TripCraft does not store them. Map tiles load from OpenStreetMap.")+""}</small>{location.point&&<small>{""+trText("Last device fix:")+" "}{trText(new Date(location.timestamp).toLocaleTimeString())} {""+trText("· accuracy ±")+""}{trText(Math.round(location.accuracy))} {""+trText("m. Use refresh or follow my location to update.")+""}</small>}</div>
      {location.error&&<p role="alert" className="tc-error">{trText(location.error)}</p>}
      {picking&&<div role="status" className="tc-live-note">{""+trText("Click anywhere on the map to select a starting point.")+" "}<button type="button" onClick={()=>setPicking(false)}>{""+trText("Cancel")+""}</button></div>}
      {mode==='city'&&<div className="tc-live-note">{""+trText("City preview: simulated starting point at the city center, not your actual location.")+""}</div>}
      {enabled&&!needsOrigin&&points.length<2&&<p role="status" className="tc-live-note">{""+trText("Choose two different mapped points. A city center and its own location are the same point.")+""}</p>}
      {points.length>25&&<p className="tc-live-note">{""+trText("Select fewer stops; the routing provider accepts at most 25 points.")+""}</p>}
      {shown.error&&<div role="alert" className="tc-error">{trText(shown.error)} {""+trText("No straight-line substitute is displayed.")+" "}<button type="button" onClick={()=>setRetry(n=>n+1)}>{""+trText("Retry")+""}</button></div>}
    </div>
    <div className="tc-live-layout">
      <section className="tc-panel tc-live-map-card"><div className="tc-live-map-top"><div><strong>{trText(trip.destinationName||trip.destination)}</strong><small>{""+trText("Day")+" "}{trText(day+1)} · {trText(date)}</small></div><button type="button" title={trText("Fit map to route and points")} onClick={()=>{setSelected(null);setFitVersion(n=>n+1);}}><Maximize2 size={16}/> {""+trText("Fit map")+""}</button></div>
        <MapView destination={dest} places={places} selected={selected} focus={focused||null} device={location.point} accuracy={location.accuracy} origin={origin} mode={mode} route={route} picking={picking} onPick={choosePin} onSelect={select} onRoute={routeTo} fitVersion={fitVersion}/>
        <div className="tc-live-map-legend"><span><i className="tc-live-dot blue"/> {""+trText("Device location")+""}</span><span><i className="tc-live-dot coral"/> {""+trText("Destination / stop")+""}</span><span><i className="tc-live-dot green"/> {""+trText("Verified road geometry")+""}</span></div>
      </section>
      <aside className="tc-panel tc-live-aside"><div className="tc-live-route-heading"><Navigation size={20}/><div><h2>{""+trText("Route overview")+""}</h2><small>{local('مسارات فعلية','Mapped routes')}</small></div></div>
        {shown.loading?<p role="status">{""+trText("Finding a road route…")+""}</p>:route?<><div className="tc-live-metrics"><div><Car size={18}/><strong>{trText((route.distance/1000).toFixed(1))} {""+trText("km")+""}</strong><small>{""+trText("Distance")+""}</small></div><div><Clock size={18}/><strong>{trText(timeLabel(route.duration))}</strong><small>{local('مدة تقديرية','Estimated travel time')}</small></div></div><p className="tc-muted">{trText(route.source)} {""+trText("· no live traffic data.")+""}</p></>:<p>{""+trText("Select a starting point and end point, or preview the day's itinerary. A route across seas or disconnected roads may not exist.")+""}</p>}
        <PlacesList destination={dest} places={places} selected={selected} onSelect={select} onRoute={routeTo} omitted={scheduled.length-places.length} tripId={trip.id}/>
        <Link className="tc-live-back" to={`/trips/${trip.id}`}>{""+trText("← Trip details")+""}</Link>
      </aside>
    </div>
    {route&&<Directions route={route}/>}
  </>;
}
export default function TripMap(){useLocale();
  const trips=useResource('trips',getTrips),location=useTripLocation();
  const [mode,setMode]=useState('itinerary'),[enabled,setEnabled]=useState(false),choice=useTripChoice(trips.data);
  return <><Header title={trText("Trip map")} subtitle={trText("Discover your destination, follow real roads and explore your itinerary.")}/><Status state={trips}>{rows=>{
    const trip=choice.trip;
    if(!trip)return <Empty>{""+trText("No trips yet.")+" "}<Link to="/trips/create">{""+trText("Create a trip →")+""}</Link></Empty>;
    return <><div className="tc-live-trip"><Field label={trText("Choose trip")}><select value={trip.id} onChange={e=>{if(mode==='pin')setMode('itinerary');choice.choose(e.target.value);}}>{rows.map(t=><option key={t.id} value={t.id}>{trText(t.title||t.name)} · {trText(t.destinationName||t.destination)}</option>)}</select></Field><span className="tc-tag">{trText(trip.status)}</span><Link to={`/weather?tripId=${trip.id}`}>{""+trText("Weather & alternatives →")+""}</Link></div><TripRoute key={trip.id} trip={trip} location={location} mode={mode} setMode={setMode} enabled={enabled} setEnabled={setEnabled}/></>;
  }}</Status></>;
}
