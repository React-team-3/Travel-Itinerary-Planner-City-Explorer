import {useCallback,useEffect,useState} from 'react';
import {api} from './api';

export function useLoad(path){
 const [state,setState]=useState(null);
 const [version,setVersion]=useState(0);
 const reload=useCallback(()=>setVersion(n=>n+1),[]);
 useEffect(()=>{
  if(!path)return;
  let active=true;
  api(path).then(data=>{
   if(active)setState({path,data,error:''});
  }).catch(error=>{
   if(active)setState({path,data:null,error:error.message});
  });
  return()=>{active=false;};
 },[path,version]);
 useEffect(()=>{
  window.addEventListener('tc-trip-data-changed',reload);
  return()=>window.removeEventListener('tc-trip-data-changed',reload);
 },[reload]);
 return {...(state?.path===path?{loading:false,...state}:{loading:Boolean(path),data:null,error:''}),reload};
}
export function useAction(reload){const [error,setError]=useState(''),[busy,setBusy]=useState(false);return {error,busy,run:async fn=>{if(busy)return;setBusy(true);setError('');try{await fn();reload?.();}catch(e){setError(e.message);}finally{setBusy(false);}}};}
