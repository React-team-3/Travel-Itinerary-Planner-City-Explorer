import {getLocale} from '../i18n/locale.js';
export const money=(v,c='USD')=>new Intl.NumberFormat(getLocale()==='ar'?'ar-EG':'en',{style:'currency',currency:c,numberingSystem:'latn'}).format(v||0);
export const today=()=>new Date().toISOString().slice(0,10);
export const plusDays=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
