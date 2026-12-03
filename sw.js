// 自動で作るファイル（tools/build_web.py）。手で直さない
const V='cube-eca7bb52a7';const FILES=["./", "index.html", "manifest.webmanifest", "three.min.js", "core.js", "cross.js", "cfop.js", "ll1.js", "app.js", "apple-touch-icon.png", "icon-192.png", "icon-512.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
// まずネットから取りに行き、取れなければ保存分を出す（直したものがすぐ届くように）
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));});
