import {useSyncExternalStore} from 'react';
import ar from './ar.json';
import {translate} from './translate.mjs';
let volatileLocale='en';
export function getLocale(){try{const saved=localStorage.getItem('tc-language');return saved==='ar'||saved==='en'?saved:volatileLocale;}catch{return volatileLocale;}}
function applyDocument(){if(typeof document==='undefined')return;const lang=getLocale();document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';}
export function setLocale(lang){volatileLocale=lang==='ar'?'ar':'en';try{localStorage.setItem('tc-language',volatileLocale);}catch{/* Keep the in-memory locale when storage is unavailable. */}applyDocument();window.dispatchEvent(new Event('tc-language-change'));}
function subscribe(fn){const change=()=>{applyDocument();fn();};window.addEventListener('tc-language-change',change);window.addEventListener('storage',change);return()=>{window.removeEventListener('tc-language-change',change);window.removeEventListener('storage',change);};}
export function useLocale(){return useSyncExternalStore(subscribe,getLocale,()=> 'en');}
export function trText(value){return translate(value,getLocale(),ar);}
if(typeof window!=='undefined'){applyDocument();window.addEventListener('tc-language-change',applyDocument);window.addEventListener('storage',applyDocument);}
