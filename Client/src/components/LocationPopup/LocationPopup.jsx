import {trText, useLocale} from "../../i18n/locale.js";
import { Popup } from 'react-leaflet';
export default function LocationPopup({place,onRoute}) {useLocale();
  return <Popup autoPan={false}><div className="tc-live-popup">
    {place.image && <img src={place.image} alt={trText(place.name)} loading="lazy" onError={e=>{e.currentTarget.hidden=true;}}/>}
    <strong>{trText(place.name)}</strong><p>{trText(place.place || (place.kind==='destination'?'Destination center':'Planned activity'))}</p>
    {place.description && <p>{trText(place.description)}</p>}
    {place.time && <small>{trText(place.time)}{place.timezone ? " "+place.timezone : ""}</small>}
    <button type="button" onClick={()=>onRoute(place.id)}>{""+trText("Route to here")+""}</button>
  </div></Popup>;
}
