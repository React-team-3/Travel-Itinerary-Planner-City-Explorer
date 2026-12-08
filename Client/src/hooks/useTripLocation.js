import {useRef,useEffect,useState} from 'react';
const initial={point:null,accuracy:null,timestamp:null,busy:false,error:'',tracking:false};
export function useTripLocation(){
 const [state,setState]=useState(initial),version=useRef(0),watch=useRef(null),last=useRef(null);
 const stopWatch=()=>{if(watch.current!==null){navigator.geolocation?.clearWatch(watch.current);watch.current=null;}last.current=null;};
 useEffect(()=>()=>{version.current++;stopWatch();},[]);
 function stop(){version.current++;stopWatch();setState(s=>({...s,busy:false,tracking:false}));}
 function start(tracking){stopWatch();const id=++version.current;if(!window.isSecureContext||!navigator.geolocation){setState(s=>({...s,busy:false,tracking:false,error:'Location needs HTTPS or localhost and a supported browser.'}));return;}
  setState(s=>({...s,busy:true,tracking,error:''}));const success=p=>{if(id!==version.current)return;const point=[p.coords.latitude,p.coords.longitude];const prev=last.current;const moved=prev?Math.hypot((point[0]-prev.point[0])*111000,(point[1]-prev.point[1])*111000*Math.cos(point[0]*Math.PI/180)):Infinity;if(tracking&&prev&&(p.timestamp-prev.time<15000||moved<50))return;last.current={point,time:p.timestamp};setState({point,accuracy:p.coords.accuracy,timestamp:p.timestamp,busy:false,tracking,error:''});};const fail=e=>{if(id!==version.current)return;stopWatch();setState(s=>({...s,busy:false,tracking:false,error:e.code===1?'Location permission denied. Choose a start point instead.':e.code===2?'Location unavailable. Try again.':'Location request timed out.'}));};const options={enableHighAccuracy:true,timeout:15000,maximumAge:0};if(tracking)watch.current=navigator.geolocation.watchPosition(success,fail,options);else navigator.geolocation.getCurrentPosition(success,fail,options);
 }
 function clear(){version.current++;stopWatch();setState(initial);}
 return {...state,locate:()=>start(false),track:()=>start(true),stop,clear};
}
