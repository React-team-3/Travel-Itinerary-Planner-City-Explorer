import {trText, useLocale} from "../../i18n/locale.js";
import {Link} from 'react-router-dom';
export default function PlacesList({destination,places,selected,onSelect,onRoute,omitted,tripId}) {useLocale();
  return <section className="tc-live-stops" aria-label={trText("Places to visit")}><header><div><h2>{""+trText("Places to visit")+""}</h2><small>{trText(places.length)} {""+trText("mapped activities")+""}</small></div><Link to={`/itinerary?tripId=${tripId}`}>{""+trText("Edit itinerary →")+""}</Link></header>
    {[...(destination?[destination]:[]),...places].map((p,i)=><div key={p.id} className={'tc-live-stop'+(selected===p.id?' is-active':'')}>
      <button className="tc-live-stop-main" onClick={()=>onSelect(p.id)} type="button">
        {p.image?<img src={p.image} alt="" loading="lazy" onError={e=>{e.currentTarget.hidden=true;}}/>:<span className="tc-live-stop-num">{trText(p.kind==='destination'?'★':i+(destination?0:1))}</span>}
        <span><strong>{trText(p.name)}</strong><small>{trText(p.kind==='destination'?'Destination center':`${p.time||'Unscheduled'}${p.time&&p.timezone?' '+p.timezone:''}${p.place?' · '+p.place:''}`)}</small></span>
      </button><button type="button" className="tc-live-route-icon" onClick={()=>onRoute(p.id)} aria-label={trText(`Route to ${p.name}`)} title={trText("Route to here")}>↗</button>
    </div>)}
    {!places.length&&<p>{""+trText("No mapped activities on this day. Add coordinates in the itinerary.")+""}</p>}
    {omitted>0&&<p className="tc-muted">{trText(omitted)} {""+trText("scheduled")+" "}{trText(omitted===1?'activity has':'activities have')} {""+trText("no valid coordinates.")+""}</p>}
  </section>;
}
