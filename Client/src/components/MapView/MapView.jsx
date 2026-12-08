import {trText, useLocale} from "../../i18n/locale.js";
import {useEffect, useMemo} from 'react';
import {MapContainer,TileLayer,Marker,Popup,Circle,Polyline,useMap,useMapEvents} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import MapMarker from '../MapMarker/MapMarker';
const deviceIcon=L.divIcon({className:'tc-device-pin',html:'<span></span>',iconSize:[22,22],iconAnchor:[11,11]});
const originIcon=L.divIcon({className:'tc-origin-pin',html:'<span>A</span>',iconSize:[32,32],iconAnchor:[16,16]});
function Camera({bounds,focus,fitVersion}) {
  const map=useMap();
  const boundsKey=JSON.stringify(bounds);
  useEffect(()=>{const p=JSON.parse(boundsKey); if(p.length>1)map.fitBounds(p,{padding:[35,35],maxZoom:15,animate:false});else if(p.length===1)map.setView(p[0],14,{animate:false});},[map,boundsKey,fitVersion]);
  const focusKey=JSON.stringify(focus ?? null);
  useEffect(()=>{const p=JSON.parse(focusKey);if(p)map.setView(p,15,{animate:false});},[map,focusKey]);
  useEffect(()=>{const observer=new ResizeObserver(()=>map.invalidateSize({animate:false,pan:false}));observer.observe(map.getContainer());return()=>observer.disconnect();},[map]);
  return null;
}
function PickOrigin({active,onPick}){useMapEvents({click:e=>{if(active)onPick([e.latlng.lat,e.latlng.lng]);}});return null;}
export default function MapView({destination,places,selected,focus,device,accuracy,origin,mode,route,picking,onPick,onSelect,onRoute,fitVersion}) {useLocale();
  const center=destination?.position||places[0]?.position||device||[20,0];
  const bounds=useMemo(()=>route?[...route.coordinates,...(origin?[origin]:[]),...(route.end?[route.end]:[])]:[...(destination?[destination.position]:[]),...places.map(p=>p.position),...(origin&&mode!=='itinerary'?[origin]:[])],[route,destination,places,origin,mode]);
  return <MapContainer zoomAnimation={false} center={center} zoom={destination||places.length?12:2} className={'tc-live-map'+(picking?' tc-picking':'')} scrollWheelZoom={false}>
    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"/>
    <Camera bounds={bounds} focus={focus} fitVersion={fitVersion}/><PickOrigin active={picking} onPick={onPick}/>
    {route && <><Polyline positions={route.coordinates} pathOptions={{color:'#fff',weight:9,opacity:.9}}/><Polyline positions={route.coordinates} pathOptions={{color:'#1e674e',weight:5,opacity:1}}/></>}
    {destination && <MapMarker place={destination} selected={selected==='destination'} onSelect={onSelect} onRoute={onRoute}/>}
    {places.map((p,i)=><MapMarker key={p.id} place={p} number={i+1} selected={selected===p.id} onSelect={onSelect} onRoute={onRoute}/>)}
    {device && <><Circle center={device} radius={Math.max(0,accuracy||0)} pathOptions={{color:'#2563eb',weight:1,fillOpacity:.09}}/><Marker position={device} icon={deviceIcon} title={trText("Your location")}><Popup autoPan={false}>{""+trText("Your reported location")+""}{trText(accuracy!=null?` (±${Math.round(accuracy)} m)`:'')}</Popup></Marker></>}
    {origin && mode==='pin' && <Marker position={origin} icon={originIcon} title={trText("Chosen start")}><Popup autoPan={false}>{""+trText("Manually selected starting point")+""}</Popup></Marker>}
  </MapContainer>;
}
