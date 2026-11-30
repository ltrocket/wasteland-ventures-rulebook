'use strict';
// Presentation only: preserve the reader's IDs, routes, data and event handlers.
module.exports = function layout(edition, lang) {
  const en = lang === 'en';
  const words = en ? {
    name:'Wasteland Ventures', archive:'RULEBOOK ARCHIVE', language:'中文',
    settings:'Settings', index:'Index', back:'Back', next:'Next', home:'Home',
    navigation:'Reading navigation', search:'Search the rulebook', placeholder:'Search rules, equipment, abilities…',
    current:'NOW READING', title:'Rulebook', offline:'Offline reading',
    offlineNote:'Save the complete rulebook to read without a connection.'
  } : {
    name:'废土冒险', archive:'WASTELAND VENTURES', language:'EN',
    settings:'设置', index:'目录', back:'返回', next:'前进', home:'首页',
    navigation:'阅读导航', search:'搜索全书', placeholder:'查找规则、装备、能力…',
    current:'当前章节', title:'规则书', offline:'离线阅读',
    offlineNote:'缓存完整规则书，断网后也能继续阅读。'
  };
  const searchIcon = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m15 15 6 6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  const settingsIcon = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m9 3-1 3-3 1-2 3 2 2-1 3 2 3 3-1 3 2 3-2 3 1 2-3-1-3 2-2-2-3-3-1-1-3Z"/><circle cx="12" cy="11" r="3"/></svg>';
  const blade = '<path d="M16.5 13.938 12 6.144a16 16 0 0 1 16 0l-4.5 7.794a7 7 0 0 0-7 0Z"/>';
  const emblem = '<svg viewBox="0 0 40 40" width="30" height="30" fill="currentColor" aria-hidden="true"><circle cx="20" cy="20" r="3.2"/>'+blade+'<g transform="rotate(120 20 20)">'+blade+'</g><g transform="rotate(240 20 20)">'+blade+'</g></svg>';
  const markup = `<!-- reader-layout-start -->
 <header id="reader-masthead" aria-label="${words.name}">
  <div class="reader-brand"><span class="reader-emblem" aria-hidden="true">${emblem}</span><div class="reader-brand-copy"><span class="reader-kicker">${words.archive}</span><strong>${words.name}</strong></div></div>
  <div id="desktop-search-slot"><form id="top-search" role="search">
   <input id="top-query" type="search" maxlength="256" aria-label="${words.search}" placeholder="${words.placeholder}" autocomplete="off" enterkeyhint="search">
   <button id="top-search-button" type="submit" title="${words.search}" aria-label="${words.search}">${searchIcon}</button>
  </form></div>
  <div class="toolbar-languages">
   <a id="language-toggle" href="?lang=${en?'zh':'en'}" aria-label="${en?'Switch to Chinese / 切换到中文':'Switch to English / 切换到英文'}" title="${en?'切换到中文':'Switch to English'}">${words.language}</a>
   <button id="settings-toggle" type="button" title="${words.settings}" aria-label="${words.settings}" aria-haspopup="dialog" aria-controls="settings-dialog" aria-expanded="false">${settingsIcon}<span class="settings-button-label">${words.settings}</span></button>
  </div>
 </header>
 <nav id="toolbar" aria-label="${words.navigation}">
  <div class="reader-context"><span class="reader-kicker">${words.current}</span><strong id="reader-current-page">${words.title}</strong></div>
  <div id="reading-navigation">
   <button id="sidebar-toggle" type="button" aria-label="${en?'Show or hide contents':'显示或隐藏目录'}" aria-controls="sidebar" aria-expanded="false">${words.index}</button>
   <button id="back" type="button" title="${en?'Back in reading history':'返回上一阅读位置'}" disabled>${words.back}</button>
   <button id="forward" type="button" title="${en?'Forward in reading history':'前进到下一阅读位置'}" disabled>${words.next}</button>
   <button id="home" type="button" title="${en?'Rulebook home':'规则书首页'}">${words.home}</button>
  </div>
 </nav>
 <!-- reader-layout-end -->`;
  const marker = /<!-- reader-layout-start -->[\s\S]*?<!-- reader-layout-end -->/;
  if (marker.test(edition)) edition = edition.replace(marker, () => markup);
  else {
    const toolbar = /<header id="toolbar"[^>]*>[\s\S]*?<\/div><\/header>/;
    if (!toolbar.test(edition)) throw new Error('Missing original toolbar');
    edition = edition.replace(toolbar, () => markup);
  }
  // The offline manager can replace offline-state with a button or status text.
  // Keep its node and version node separate, outside the main reading viewport.
  edition = edition.replace(/<footer id="mobile-search-dock"[^>]*>[\s\S]*?<\/footer>/,
    '<footer id="mobile-search-dock" hidden></footer>');
  const meta = `<section id="reader-settings-meta" aria-labelledby="offline-heading"><h3 id="offline-heading">${words.offline}</h3><p>${words.offlineNote}</p><span id="offline-state" role="status" hidden></span><span id="app-version">V1.0.3 · Hotfix</span></section>`;
  const metaPattern = /<section id="reader-settings-meta"[\s\S]*?<\/section>/;
  edition = metaPattern.test(edition) ? edition.replace(metaPattern, () => meta)
    : edition.replace('</dialog>', () => meta+'</dialog>');
  const sync = "function syncLayout(){const compact=small();document.body.classList.toggle('mobile-layout',compact);if(!compact)sidebar(false);$('sidebar-toggle').setAttribute('aria-expanded',String(!compact||document.body.classList.contains('sidebar-open')));}";
  edition = edition.replace(/function syncLayout\(\)\{[^\n]+\}/, () => sync);
  const titleLine = "document.title=data.title+' · '+book.metadata.name;";
  const current = "if($('reader-current-page'))$('reader-current-page').textContent=data.title;";
  if (!edition.includes(current)) edition = edition.replace(titleLine, titleLine+'\n '+current);
  return edition;
};
