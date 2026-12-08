import {setLocale,useLocale} from './locale.js';
export function LanguageSwitch(){const lang=useLocale();return <button type="button" className="tc-language-switch" onClick={()=>setLocale(lang==='ar'?'en':'ar')} aria-label={lang==='ar'?'Switch to English':'التبديل إلى العربية'} lang={lang==='ar'?'en':'ar'} dir={lang==='ar'?'ltr':'rtl'}>{lang==='ar'?'English':'العربية'}</button>;}
