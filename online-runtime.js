const onlineGroups = new Map();
let onlineSearchIndex;

// If an earlier edition is all the reader has saved, recover its chapter data
// inside the current view. Never navigate to or execute the older app shell.
let archiveData;
async function readArchive() {
  if (archiveData) return archiveData;
  const root = new URL('./',location.href);
  const cacheName = 'wasteland-reader-'+root.pathname+':'+book.online.release;
  const saved = await caches.match(new URL('previous-offline.html',root).href,{cacheName});
  if (!saved) throw new Error('No saved archive');
  const text = await saved.text();
  const lang = document.documentElement.lang.startsWith('en')?'en':'zh';
  const packed = JSON.parse(text.match(/<script[^>]*id="packed-editions"[^>]*>([\s\S]*?)<\/script>/)[1]);
  const bytes = Uint8Array.from(atob(packed[lang]),ch=>ch.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const edition = await new Response(stream).text();
  const {pages,searchData} = JSON.parse(edition.match(/<script id="rulebook-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
  const images = JSON.parse(text.match(/<script[^>]*id="packed-images"[^>]*>([\s\S]*?)<\/script>/)[1]);
  archiveData = {pages,searchData,images};
  return archiveData;
}

async function archivedPage(file) {
  const {pages,images} = await readArchive();
  const page = pages[file];
  if (typeof page?.body !== 'string' || typeof page.title !== 'string') throw new Error('Missing saved section');
  const body = page.body.replace(/images\/[\w-]+\.(png|jpe?g|webp|gif)/gi,(name,ext)=>
    images[name]?'data:image/'+ext.replace('jpg','jpeg')+';base64,'+images[name]:name);
  const note = document.documentElement.lang.startsWith('en')
    ? 'Showing a previously saved copy of this section.' : '本节暂时显示上次保存的离线内容。';
  return {...page,body:'<p class="caption" role="status">'+note+'</p>'+body};
}

function loadOnlineGroup(group) {
  if (!onlineGroups.has(group)) {
    const filename = book.online.groups[group];
    if (!filename) throw new Error('Unknown rulebook section: ' + group);
    const promise = window.readRulebookJson(filename).then(pages => {
      const entries = Object.entries(pages);
      if (!entries.length || !entries.every(([key, page]) => book.pages[key] === group &&
          typeof page?.title === 'string' && typeof page.body === 'string')) {
        throw new Error('Invalid rulebook section: ' + filename);
      }
      Object.assign(book.pages, pages);
    }).finally(() => onlineGroups.delete(group));
    onlineGroups.set(group, promise);
  }
  return onlineGroups.get(group);
}

function loadOnlineSearch() {
  if (!onlineSearchIndex) {
    const parts = [].concat(book.online.search);
    onlineSearchIndex = Promise.all(parts.map(window.readRulebookJson)).then(records => {
      if (!records.every(Array.isArray)) throw new Error('Invalid rulebook search index');
      book.searchData = records.flat();
    }).catch(async error => {
      onlineSearchIndex = undefined;
      const archive = await readArchive().catch(()=>null);
      if (!Array.isArray(archive?.searchData)) throw error;
      book.searchData = archive.searchData;
    });
  }
  return onlineSearchIndex;
}

async function loadOnlinePage(file) {
  const group = book.pages[file];
  const tasks = [];
  if (typeof group === 'string') tasks.push(loadOnlineGroup(group));
  // A directly bookmarked blank search page also has its own working search form.
  if (file === 'search.htm') tasks.push(loadOnlineSearch());
  try { await Promise.all(tasks); }
  catch { return archivedPage(file); }
  const page = book.pages[file];
  if (!page || typeof page !== 'object') throw new Error('Missing rulebook page: ' + file);
  return page;
}

function setupOnlineOffline() {
  const label = $('offline-state');
  const release = book.online.release;
  if (!label || label.dataset.onlineRelease === release) return;
  label.dataset.onlineRelease = release;
  label.hidden = false;
  const english = document.documentElement.lang.toLowerCase().startsWith('en');
  const localize = (zh, en) => english ? en : zh;
  const service = navigator.serviceWorker;
  if (!service || !window.isSecureContext) {
    label.textContent = localize('此浏览器可下载离线 HTML', 'Use the offline HTML download in this browser');
    return;
  }
  const scriptUrl = new URL('./sw.js', document.baseURI);
  let registration;
  let revision = 0;

  function text(message, ready = false) {
    label.dataset.ready = String(ready);
    label.textContent = message;
  }
  function action(caption, run) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = caption;
    button.addEventListener('click', run);
    label.dataset.ready = 'false';
    label.replaceChildren(button);
  }
  function ready() {
    text(localize('离线已就绪', 'Offline ready') + ' · v' + book.metadata.version, true);
  }
  function validStatus(value) {
    return value?.type === 'RULEBOOK_OFFLINE_STATUS' &&
      typeof value.release === 'string' && value.release.length > 0 &&
      typeof value.ready === 'boolean';
  }
  function updateReady() {
    action(localize('新版已就绪，重新加载', 'New version ready. Reload'), () => location.reload());
  }
  function ask(worker, type, timeout) {
    return new Promise((resolve, reject) => {
      const channel = new MessageChannel();
      const timer = setTimeout(() => {
        channel.port1.close();
        reject(new Error('Offline worker timed out'));
      }, timeout);
      function close() { clearTimeout(timer); channel.port1.close(); }
      channel.port1.onmessage = event => { close(); resolve(event.data); };
      channel.port1.onmessageerror = () => { close(); reject(new Error('Invalid worker reply')); };
      try { worker.postMessage({type, release}, [channel.port2]); }
      catch (error) { close(); reject(error); }
    });
  }
  function currentWorker() { return service.controller || registration?.active; }
  const checking = localize('正在检查离线状态…', 'Checking offline status…');
  async function check(cacheFull = false) {
    if (!label.isConnected) return;
    const worker = currentWorker();
    if (!worker) return;
    const turn = ++revision;
    text(cacheFull ? localize('正在缓存全书…', 'Saving the full rulebook…') : checking);
    try {
      const result = await ask(worker, cacheFull ? 'RULEBOOK_CACHE_FULL' : 'RULEBOOK_OFFLINE_STATUS',
        cacheFull ? 600000 : 12000);
      if (turn !== revision || !label.isConnected) return;
      if (worker !== currentWorker()) { check(); return; }
      if (!validStatus(result)) {
        action(localize('重试离线组件更新', 'Retry offline update'), connect);
      } else if (result.release !== release) {
        updateReady();
      } else if (result.ready) {
        ready();
      } else {
        const caption = result.error || cacheFull
          ? localize('重试缓存全书', 'Retry offline download')
          : localize('缓存全书', 'Save for offline');
        action(caption, () => {
          if (worker === currentWorker()) check(true);
          else check();
        });
      }
    } catch {
      if (turn === revision && label.isConnected) {
        action(localize('重试离线连接', 'Retry offline connection'), connect);
      }
    }
  }
  async function connect() {
    text(checking);
    try {
      registration = await service.register(scriptUrl, {scope:'./', updateViaCache:'none'});
      if (!label.isConnected) return;
      const installing = registration.installing;
      installing?.addEventListener('statechange', () => {
        if (installing.state === 'redundant' && !currentWorker() && label.isConnected) {
          action(localize('重试离线连接', 'Retry offline connection'), connect);
        }
      });
      if (currentWorker()) check();
      else service.ready.then(() => check()).catch(() => action(localize('重试', 'Retry'), connect));
      registration.update().catch(() => {});
    } catch {
      if (label.isConnected) action(localize('重试离线连接', 'Retry offline connection'), connect);
    }
  }
  service.addEventListener('controllerchange', () => check());
  service.addEventListener('message', event => {
    if (label.isConnected && event.source === currentWorker() && validStatus(event.data) &&
        (event.data.release !== release || event.data.ready)) {
      ++revision;
      if (event.data.release !== release) updateReady();
      else ready();
    }
  });
  connect();
}
