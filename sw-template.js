'use strict';

const RELEASE = '__RELEASE_ID__';
const BUILD = '__SOURCE_BUILD__';
const VERSION = '__BOOK_VERSION__';
const scope = new URL(self.registration.scope);
const scoped = name => new URL(name, scope).href;
const cachePrefix = 'wasteland-reader-' + scope.pathname + ':';
const cacheName = cachePrefix + RELEASE;
const indexUrl = scoped('./');
const offlineUrl = scoped('offline.html');
const previousOfflineUrl = scoped('previous-offline.html');
const englishShell = scoped('wv-'+RELEASE+'-en-shell.json');
const shellAssets = [
  'manifest.webmanifest', 'manifest-dark.webmanifest', 'manifest-fallout.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
];
const offlineMarker = 'name="rulebook-offline-build" content="' + BUILD + '"';
const onlineMarker = 'name="rulebook-online-release" content="' + RELEASE + '"';
let fullDownload;

function checked(response) {
  if (!response.ok || response.redirected) throw new Error('Unavailable rulebook resource');
  return response;
}

async function verifyDocument(response, marker, secondMarker) {
  checked(response);
  const html = await response.clone().text();
  if (!html.includes(marker) || (secondMarker && !html.includes(secondMarker))) {
    throw new Error('Unexpected rulebook version');
  }
  return response;
}

function fetchFresh(url) {
  return fetch(url, {cache:'no-cache', redirect:'error'});
}

async function fetchAsset(request) {
  const response = checked(await fetch(request));
  const type = response.headers.get('content-type') || '';
  if (/text\/html/i.test(type)) throw new Error('Received a page instead of a rulebook resource');
  return response;
}

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  const page = await verifyDocument(await fetchFresh(indexUrl), onlineMarker);
  await Promise.all(shellAssets.map(async path => {
    const url = scoped(path);
    const response = await fetchAsset(new Request(url, {cache:'reload', redirect:'error'}));
    await cache.put(url, response);
  }));
  await cache.put(indexUrl, page);
  await self.skipWaiting();
})()));

async function isPriorRulebook(response) {
  if (!response?.ok || response.redirected || (response.url && !response.url.startsWith(scope.href))) return false;
  const html = await response.clone().text();
  return /<meta name="rulebook-offline-build" content="bilingual-inline-[\w.-]+">/.test(html) &&
         /<title>[^<]*Wasteland Ventures[^<]*<\/title>/i.test(html) &&
         html.includes('id="packed-editions"') && html.includes('id="packed-images"');
}

async function upgradeCaches() {
  const current = await caches.open(cacheName);
  let hasFullBook = Boolean(await current.match(offlineUrl)) || Boolean(await current.match(previousOfflineUrl));
  // CacheStorage returns names in creation order. Retain the newest available book.
  for (const name of (await caches.keys()).reverse()) {
    const scopedOld = name !== cacheName && name.startsWith(cachePrefix);
    const legacy = name.startsWith('wasteland-rules-bilingual-inline-');
    if (!scopedOld && !legacy) continue;
    const previous = await caches.open(name);
    if (!hasFullBook) {
      // The original self-contained reader used the root URL. Later releases may
      // carry a full current copy, or just the retained copy from an older release.
      const candidate = legacy ? await previous.match(indexUrl) :
        (await previous.match(offlineUrl) || await previous.match(previousOfflineUrl));
      if (await isPriorRulebook(candidate)) {
        try { await current.put(previousOfflineUrl, candidate); }
        catch { continue; } // Keep the only surviving copy if storage is full.
        hasFullBook = true;
      }
    }
    if (scopedOld) {
      await caches.delete(name);
    } else {
      // Legacy cache names were shared by every Pages project on this origin.
      const requests = await previous.keys();
      const owned = requests.filter(request => request.url.startsWith(scope.href));
      for (const request of owned) await previous.delete(request);
      if (owned.length && !(await previous.keys()).length) await caches.delete(name);
    }
  }
  // The retained book supplies data only. Keep both current interfaces
  // available for readers who saved a complete bilingual copy previously.
  if (hasFullBook && !await current.match(englishShell)) {
    try { await current.put(englishShell,await fetchAsset(new Request(englishShell))); }
    catch { /* A later language switch can fetch it on demand. */ }
  }
}

self.addEventListener('activate', event => event.waitUntil((async () => {
  await upgradeCaches();
  await self.clients.claim();
})()));

const status = ready => ({type:'RULEBOOK_OFFLINE_STATUS', ready, version:VERSION, build:BUILD, release:RELEASE, currentReader:true});

async function storeFullBook(cache) {
  const url = new URL(offlineUrl);
  url.searchParams.set('release', RELEASE);
  const response = await verifyDocument(await fetchFresh(url), offlineMarker, 'id="packed-editions"');
  try {
    await cache.put(offlineUrl, response.clone());
  } catch {
    // A browser with a full cache can still save the downloaded HTML to disk.
    return response;
  }
  await cache.delete(previousOfflineUrl);
  const windows = await self.clients.matchAll({type:'window'});
  for (const client of windows) {
    if (client.url.startsWith(scope.href)) client.postMessage(status(true));
  }
  return response;
}

async function fullBook() {
  const cache = await caches.open(cacheName);
  const previous = await cache.match(offlineUrl);
  if (previous) return previous;
  if (!fullDownload) fullDownload = storeFullBook(cache).finally(() => { fullDownload = undefined; });
  return (await fullDownload).clone();
}

self.addEventListener('message', event => {
  const type = event.data?.type;
  if (type !== 'RULEBOOK_OFFLINE_STATUS' && type !== 'RULEBOOK_CACHE_FULL') return;
  event.waitUntil((async () => {
    let result;
    try {
      const cache = await caches.open(cacheName);
      if (type === 'RULEBOOK_CACHE_FULL') await fullBook();
      const complete = await cache.match(offlineUrl);
      result = status(Boolean(complete));
    } catch (error) {
      result = {...status(false), error:error.message};
    }
    (event.ports[0] || event.source)?.postMessage(result);
    // Only the standalone legacy app omits its release. Client.url can still
    // be the original alias after a current reader has changed its history.
    const client = event.source;
    if (type === 'RULEBOOK_OFFLINE_STATUS' && !event.data.release && client?.frameType === 'top-level' &&
        client.url.split(/[?#]/)[0] === previousOfflineUrl) {
      const old = new URL(client.url);
      await client.navigate(indexUrl + old.search + old.hash).catch(()=>{});
    }
  })());
});

async function openReader(request) {
  const cache = await caches.open(cacheName);
  if (self.navigator.onLine === false) {
    const full = await cache.match(offlineUrl);
    if (full) return full;
  }
  // Shell and worker carry the same release ID and are installed together.
  // Returning the tiny shell first also keeps a slow cross-border connection
  // from delaying a repeat visit. Missing sections can open the cached book.
  return (await cache.match(indexUrl)) || fetch(request);
}

async function visitedAsset(request) {
  const cache = await caches.open(cacheName);
  const saved = request.cache !== 'reload' && await cache.match(request);
  if (saved) return saved;
  const response = await fetchAsset(request);
  await cache.put(request, response.clone()).catch(() => {});
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope.href)) return;
  const url = new URL(request.url);
  const path = url.pathname.slice(scope.pathname.length);
  if (path === 'offline.html') {
    event.respondWith(fullBook());
  } else if (path === 'previous-offline.html' && request.mode === 'navigate') {
    const target = new URL(indexUrl);
    target.search = url.search;
    event.respondWith(Response.redirect(target.href));
  } else if (request.mode === 'navigate' && /^(?:en|zh)(?:\.html)?\/?$/.test(path)) {
    const target = new URL(indexUrl);
    target.search = url.search;
    if (!target.searchParams.has('lang')) target.searchParams.set('lang', path.startsWith('zh') ? 'zh' : 'en');
    event.respondWith(Response.redirect(target.href));
  } else if (request.mode === 'navigate' && /^(?:index(?:\.html)?)?$/.test(path)) {
    event.respondWith(openReader(request));
  } else if ((path.startsWith('wv-' + RELEASE + '-') && path.endsWith('.json')) ||
             /^images\/[^/]+\.(?:png|jpg|jpeg|gif|webp)$/i.test(path) || shellAssets.includes(path)) {
    event.respondWith(visitedAsset(request));
  }
});
