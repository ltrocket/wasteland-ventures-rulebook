(() => {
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

  function offlineTarget(lang) {
    const target = new URL('offline.html', location.href);
    target.searchParams.set('lang', lang);
    target.hash = location.hash;
    return target;
  }

  window.openSavedRulebook = async lang => {
    const target = offlineTarget(lang);
    try {
      if (!('caches' in window)) return false;
      if (!await caches.match(new URL('offline.html', location.href).href)) {
        const previous = new URL('previous-offline.html', location.href);
        if (!await caches.match(previous.href)) return false;
        target.pathname = previous.pathname;
      }
    } catch { return false; }
    location.replace(target.href);
    return true;
  };

  window.prepareRulebookDownload = link => {
    link.href = new URL('offline.html', location.href).href;
  };

  async function render(lang) {
    const id = ++revision;
    try {
      let shell = defaultShell;
      if (lang === 'en') {
        if (!englishShell) englishShell = fetch(englishFile).then(response => {
          if (!response.ok) throw new Error('English reader unavailable');
          return response.json();
        }).catch(error => { englishShell = undefined; throw error; });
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
      if (id !== revision || await window.openSavedRulebook(lang)) return;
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
