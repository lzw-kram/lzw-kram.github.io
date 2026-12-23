/* Keeps a copy of the page on the frame so it still opens without Wi-Fi. */
const C='board-1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.add('./')));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.mode!=='navigate')return;
e.respondWith(fetch(e.request).then(r=>{const k=r.clone();if(r.ok)caches.open(C).then(c=>c.put('./',k));return r}).catch(()=>caches.match('./')))});
