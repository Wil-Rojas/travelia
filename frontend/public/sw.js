// Caché limitado: solo interfaz compilada, fuentes locales e iconos propios.
// JAMÁS interceptar /api, navegación personal ni recursos de terceros.
const CACHE='travelia-public-shell-v1';
const SHELL=['/offline.html','/favicon.svg','/icons/travelia-192.png','/icons/travelia-512.png'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key.startsWith('travelia-public-shell-')&&key!==CACHE)await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
  if(request.mode==='navigate'){
    event.respondWith(fetch(request).catch(()=>caches.match('/offline.html')));
    return;
  }
  if(!(/^\/assets\/[\w.-]+\.(?:js|css)$/.test(url.pathname)||
       /^\/fonts\/[\w.-]+\.woff2$/.test(url.pathname)||
       /^\/icons\/travelia-(?:192|512)\.png$/.test(url.pathname)||url.pathname==='/favicon.svg'||url.pathname==='/offline.html'))return;
  event.respondWith((async()=>{
    const cached=await caches.match(request);
    if(cached)return cached;
    const response=await fetch(request);
    if(response.ok&&response.type==='basic'&&response.headers.get('cache-control')!=='no-store'){
      const cache=await caches.open(CACHE);await cache.put(request,response.clone());
    }
    return response;
  })());
});
