/* Keeps the app on the phone, so it opens fast and still opens without a connection. */
const C='home-app-5ee2a675e5',FILES=['./','app.5ee2a675e5.js','app.5ee2a675e5.css','atkinson.woff2','gabarito.woff2','icon-192.png','manifest.webmanifest'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('home-app-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('version.json'))return;
 if(e.request.mode==='navigate'){e.respondWith(Promise.race([fetch(e.request),new Promise((_,no)=>setTimeout(no,3500))]).then(r=>{if(r.ok&&!u.search){const k=r.clone();caches.open(C).then(c=>c.put('./',k))}return r}).catch(()=>caches.match('./',{ignoreSearch:true}).then(r=>r||fetch(e.request))));return}
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
