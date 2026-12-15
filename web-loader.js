(() => {
  const release = document.querySelector('meta[name="rulebook-online-release"]').content;
  const root = new URL('./',location.href);
  if (/\/(?:previous-offline|reader)(?:\.html)?$/.test(location.pathname)) {
    history.replaceState(history.state,'',root.pathname+location.search+location.hash);
  }
  const defaultShell = JSON.parse(document.getElementById('chinese-shell').textContent);
  const englishFile = document.getElementById('chinese-shell').dataset.english;
  let englishShell;
  let active;
  let revision = 0;

  function language() {
    const requested = new URL(location.href).searchParams.get('lang');
    if (requested === 'en' || requested === 'zh') return requested;
    try { return localStorage.getItem('wasteland.html.v1.default-language') === 'en' ? 'en' : 'zh'; }
    catch { return 'zh'; }
  }

  // An older shell can outlive its JSON files. Ask the controlling worker
  // which version it can actually open, never search all caches on this origin.
  window.openSavedRulebook = async (lang, stillCurrent = () => true) => {
    const service = navigator.serviceWorker;
    const worker = service?.controller;
    if (!worker || new URL(worker.scriptURL).href !== new URL('sw.js',root).href) return false;
    const channel = new MessageChannel();
    let timer;
    try {
      const info = await new Promise(resolve => {
        timer = setTimeout(()=>resolve(null),1800);
        channel.port1.onmessage = event => resolve(event.data);
        worker.postMessage({type:'RULEBOOK_OFFLINE_STATUS',release},[channel.port2]);
      });
      if (!stillCurrent() || worker !== service.controller ||
          info?.type !== 'RULEBOOK_OFFLINE_STATUS' || !info.release) return false;
      const changed = info.release !== release;
      // A fresh reader.html may still be controlled by a pre-fix worker.
      if (changed ? !info.currentReader : !info.ready) return false;
      const target = new URL(changed ? './' : 'offline.html',root);
      target.search = location.search;
      target.searchParams.set('lang',lang);
      target.hash = location.hash;
      if (changed && target.href === location.href) location.reload();
      else location.replace(target.href);
      return true;
    } catch { return false; }
    finally { clearTimeout(timer);channel.port1.close(); }
  };

  window.readRulebookJson = async filename => {
    const url = new URL(filename,root);
    for (const cache of ['default','reload']) {
      try {
        const response = await fetch(url,{cache});
        if (!response.ok || /text\/html/i.test(response.headers.get('Content-Type') || '')) {
          throw new Error('Rulebook data unavailable: '+filename);
        }
        return await response.json();
      } catch (error) {
        if (cache==='reload' || !navigator.onLine) throw error;
      }
    }
  };

  window.prepareRulebookDownload = link => {
    link.href = new URL('offline.html', location.href).href;
  };

  async function render(lang) {
    const id = ++revision;
    try {
      let shell = defaultShell;
      if (lang === 'en') {
        if (!englishShell) englishShell = window.readRulebookJson(englishFile)
          .catch(error => { englishShell = undefined; throw error; });
        shell = await englishShell;
      }
      if (id !== revision) return;
      active = lang;
      document.open();
      window.addEventListener('popstate', event => {
        const next = language();
        if (next !== active) { event.stopImmediatePropagation(); render(next); }
      }, true);
      document.write(shell);
      document.close();
    } catch {
      if (id !== revision || await window.openSavedRulebook(lang,()=>id===revision) || id !== revision) return;
      const message = document.getElementById('load-status') || document.getElementById('status');
      if (message) {
        const retry = document.createElement('button');
        retry.textContent = '重试 / Retry';
        // The normal status overlay is passive; this recovery action is not.
        retry.style.pointerEvents = 'auto';
        retry.style.minWidth = '44px';
        retry.style.minHeight = '44px';
        retry.onclick = () => location.reload();
        message.replaceChildren('读取失败 / Could not load the reader. ', retry);
      }
    }
  }
  window.selectRulebookEdition = target => {
    const next = target.searchParams.get('lang');
    if ((next !== 'en' && next !== 'zh') || next === active) return;
    history.pushState(history.state, '', target);
    render(next);
  };
  // Finish parsing before document.open(): a synchronous Chinese-shell render
  // otherwise appends below the loading message and clips the reader's footer.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => render(language()), {once:true});
  } else {
    render(language());
  }
})();
