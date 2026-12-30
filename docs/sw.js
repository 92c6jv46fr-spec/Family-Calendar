// keeps the calendar's files on the device and shows notifications
const V='fk-2ca82ea2bdb7',FILES=["./","config.js","app.js","shell.css","supabase.js","app.webmanifest","nunito.woff2","nunito-ext.woff2","icon-180.png","icon-192.png","icon-512.png","badge.png"];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=V&&x.startsWith('fk-')).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||!u.href.startsWith(registration.scope))return;
  e.respondWith(caches.open(V).then(c=>c.match(e.request.mode=='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
// the number on the app icon: today's entries (sent along) plus unread messages (kept by the calendar, one more for each new one)
const box=f=>new Promise(ok=>{const r=indexedDB.open('fc',1);r.onupgradeneeded=()=>r.result.createObjectStore('c');r.onerror=()=>ok(null);r.onsuccess=()=>{const d=r.result,q=f(d.transaction('c','readwrite').objectStore('c'));q.onsuccess=()=>{ok(q.result);d.close()};q.onerror=()=>{ok(null);d.close()}}});
const badge=async d=>{if(d.n==null)return;let u=+await box(s=>s.get('unread'))||0;if(d.kind=='msg'||d.kind=='note'){u++;await box(s=>s.put(u,'unread'))}const n=d.n+u;if(navigator.setAppBadge)await(n?navigator.setAppBadge(n):navigator.clearAppBadge())};
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}e.waitUntil(Promise.all([registration.showNotification(d.title||'Familienkalender',{body:d.body||'',tag:d.tag,silent:!!d.silent,icon:'icon-192.png',badge:'badge.png'}),badge(d).catch(()=>{})]))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const c=l.find(x=>x.url.startsWith(registration.scope));return c?c.focus():clients.openWindow(registration.scope)}))});
