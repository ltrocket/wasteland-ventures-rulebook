'use strict';
const BUILD = 'bilingual-inline-v1-0-r9';
const CACHE = 'wasteland-rules-'+BUILD;
const SCOPE = self.registration.scope;
const INDEX = new URL('./', SCOPE).href;
const ASSETS = ['manifest.webmanifest','manifest-dark.webmanifest','manifest-fallout.webmanifest',
  'icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'].map(name=>new URL(name,SCOPE).href);

async function retrieveReader() {
  // The stable directory URL avoids the host's extension-removal redirects.
  const response = await fetch(INDEX, {cache:'no-cache', redirect:'error'});
  if (!response.ok || response.redirected) throw new Error('Unavailable reader');
  const html = await response.text();
  if (!html.includes('name="rulebook-offline-build" content="'+BUILD+'"') ||
      !html.includes('id="packed-editions"')) throw new Error('Unexpected reader');
  const headers = new Headers(response.headers);
  headers.set('Content-Type','text/html; charset=utf-8');
  headers.delete('Content-Encoding');
  headers.delete('Content-Length');
  return new Response(html, {status:200,headers});
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache = await caches.open(CACHE);
  try {
    await cache.put(INDEX, await retrieveReader());
    await cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  } catch (error) { await caches.delete(CACHE); throw error; }
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for (const key of await caches.keys()) if (key.startsWith('wasteland-rules-') && key!==CACHE) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const {request} = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(SCOPE)) return;
  if (request.mode === 'navigate' && /^(?:|index(?:\.html)?|zh(?:\.html)?\/?)$/.test(url.pathname.slice(new URL(SCOPE).pathname.length))) {
    event.respondWith((async()=>{
      const cache = await caches.open(CACHE);
      // Only unredirected, verified bundles are installed, for both languages.
      return (await cache.match(INDEX)) || await retrieveReader();
    })());
  } else if (ASSETS.includes(url.href)) {
    event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(url.href)) || fetch(request)));
  }
});
self.addEventListener('message',event=>{
  if (event.data?.type !== 'RULEBOOK_OFFLINE_STATUS') return;
  event.waitUntil((async()=>{
    const cache = await caches.open(CACHE);
    const files = [INDEX,...ASSETS];
    const ready = (await Promise.all(files.map(url=>cache.match(url)))).every(Boolean);
    const value = {type:'RULEBOOK_OFFLINE_STATUS',ready,version:'1.0.2',files:files.length,build:BUILD};
    if (event.ports[0]) event.ports[0].postMessage(value);
    else event.source?.postMessage(value);
  })());
});
