/* Keeps the app on the phone, so it opens fast and still opens without a connection. */
const C='home-app-0d611675df',FILES=['./','app.0d611675df.js','app.0d611675df.css','atkinson.woff2','gabarito.woff2','icon-192.png','manifest.webmanifest'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('home-app-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('version.json'))return;
 /* the kitchen board's own files are only kept on a screen that uses them */
 if(/\/board\.[^/]*$/.test(u.pathname)){e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request.url,k))}return r}).catch(()=>caches.match(e.request.url)));return}
 if(e.request.mode==='navigate'){e.respondWith(Promise.race([fetch(e.request),new Promise((_,no)=>setTimeout(no,3500))]).then(r=>{if(r.ok&&!u.search){const k=r.clone();caches.open(C).then(c=>c.put('./',k))}return r}).catch(()=>caches.match('./',{ignoreSearch:true}).then(r=>r||fetch(e.request))));return}
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
/* A push says nothing by itself. This asks the family's own script what it was about, then shows it. */
const db=(m,f)=>new Promise((ok,no)=>{const q=indexedDB.open('home-app',1);q.onupgradeneeded=()=>q.result.createObjectStore('c');q.onerror=()=>no(q.error);q.onsuccess=()=>{const d=q.result,x=f(d.transaction('c',m).objectStore('c'));x.onsuccess=()=>{ok(x.result);d.close()};x.onerror=()=>{no(x.error);d.close()}}});
const show=n=>self.registration.showNotification(n.t,{body:n.b,tag:n.id,icon:'icon-192.png',badge:'badge.png',data:{go:n.go||''}});
self.addEventListener('push',e=>e.waitUntil((async()=>{let l=null,seen=[];const w=await clients.matchAll({type:'window',includeUncontrolled:true}),open=w.some(c=>c.visibilityState==='visible');
 try{const c=await db('readonly',o=>o.get('conf'));seen=await db('readonly',o=>o.get('seen'))||[];const r=await fetch('https://script.google.com/macros/s/'+c.s+'/exec',{method:'POST',credentials:'omit',body:JSON.stringify({k:c.k,do:'notes'})});l=(await r.json()).notes.filter(n=>!seen.includes(n.id+n.at));await db('readwrite',o=>o.put([...seen,...l.map(n=>n.id+n.at)].slice(-40),'seen'))}catch{}
 for(const c of w)c.postMessage({notes:1});if(!l)return open?0:show({id:'news',t:'Something’s ready at the inn',b:'Tap to see what.'});for(const n of l)if(!open||!n.id.startsWith('job'))await show(n)})()));
self.addEventListener('notificationclick',e=>{e.notification.close();const go=e.notification.data?.go||'';e.waitUntil(clients.matchAll({type:'window'}).then(async l=>{const c=l.find(c=>'focus'in c);if(c){await c.focus();if(go)c.postMessage({go})}else await clients.openWindow('./'+(go?'?go='+go:''))}))});
