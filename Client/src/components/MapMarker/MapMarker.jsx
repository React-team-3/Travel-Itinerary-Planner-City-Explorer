import {trText, useLocale} from "../../i18n/locale.js";
import {useEffect, useMemo, useRef} from 'react';
import {Marker} from 'react-leaflet';
import L from 'leaflet';
import LocationPopup from '../LocationPopup/LocationPopup';
export default function MapMarker({place,number,selected,onSelect,onRoute}) {useLocale();
  const ref=useRef(null);
  const icon=useMemo(()=>L.divIcon({className:'tc-live-marker',html:`<span class="${selected?'is-selected':''} ${place.kind==='destination'?'is-destination':''}">${place.kind==='destination'?'&#9873;':Number(number)}</span>`,iconSize:[34,34],iconAnchor:[17,17],popupAnchor:[0,-18]}),[number,selected,place.kind]);
  useEffect(()=>{if(selected)ref.current?.openPopup();},[selected]);
  return <Marker ref={ref} position={place.position} icon={icon} title={trText(place.name)} eventHandlers={{click:()=>onSelect(place.id)}}><LocationPopup place={place} onRoute={onRoute}/></Marker>;
}
