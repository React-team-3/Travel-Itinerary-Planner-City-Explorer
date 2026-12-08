import {useState,useEffect} from 'react';
import {useLocation} from 'react-router-dom';
import {Context} from './tripContext.js';
export function ActiveTripProvider({userId,children}){return <Scoped key={userId} userId={userId}>{children}</Scoped>;}
function Scoped({userId,children}){const key='tc-active-trip:'+userId,loc=useLocation();const [id,setId]=useState(()=>{try{return sessionStorage.getItem(key)||'';}catch{return '';}});
 const select=value=>{setId(value);try{sessionStorage.setItem(key,value);}catch{/* Keep the in-memory selection. */}};
 const path=loc.pathname.match(/^\/(?:trips|journey)\/([0-9a-f-]{36})(?:\/edit)?$/i);
 const explicit=new URLSearchParams(loc.search).get('tripId')||path?.[1];
 const [seen,setSeen]=useState(explicit);
 if(seen!==explicit){
  setSeen(explicit);
  if(explicit)setId(explicit);
 }
 useEffect(()=>{
  if(!id)return;
  try{sessionStorage.setItem(key,id);}catch{/* Keep the in-memory selection. */}
 },[id,key]);
 return <Context.Provider value={{id,select}}>{children}</Context.Provider>;}
