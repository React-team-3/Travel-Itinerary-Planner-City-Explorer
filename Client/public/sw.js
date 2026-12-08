const CACHE='tripcraft-offline-shell-v2';
const FILES=['/offline.html','/offline.js','/offline-i18n.js','/offline.css','/manifest.webmanifest','/tripcraft-icon-192.png','/tripcraft-icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('tripcraft-offline-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||u.pathname.startsWith('/api/'))return;if(FILES.includes(u.pathname)){e.respondWith(fetch(e.request).catch(()=>caches.match(u.pathname)));return;}if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>caches.match('/offline.html')));});
