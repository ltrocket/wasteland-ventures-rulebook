'use strict';
// Keep reader links useful as ordinary browser links, including in offline HTML.
module.exports = function navigation(edition) {
  // Measure only after the initially hidden workspace has become visible.
  if (!edition.includes('// Fit tables after the reader is visible.')) {
    const match = edition.match(/[ \t]*for\(const table of doc\.querySelectorAll\('table'\)\)\{[^\r\n]+\}\r?\n/);
    if (!match) throw new Error('Missing reader table layout pass');
    const oldMeasure = "const bodyStyle=win.getComputedStyle(doc.body),available=doc.body.clientWidth-(parseFloat(bodyStyle.paddingLeft)||0)-(parseFloat(bodyStyle.paddingRight)||0);";
    let loop = match[0].trim().replace(oldMeasure, '');
    loop = loop.replace("if(table.matches('.special,.abbreviations,.booklist'))continue;",
      "if(table.parentElement.classList.contains('table-scroll')||table.matches('.special,.abbreviations,.booklist'))continue;");
    loop = loop.replace("if(columns>=5||table.classList.contains('matrix'))",
      "if(columns>=5||table.classList.contains('matrix')||table.scrollWidth>available+1)");
    edition = edition.replace(match[0], () => `  // Fit tables after the reader is visible.
  function fitReaderTables(){
   if(serial!==loadSerial)return;
   ${oldMeasure}
   if(available<=0)return;
   ${loop}
  }
  win.addEventListener('resize',fitReaderTables);
`);
    const ready = 'if(functional&&treeLinks.size){readerReady();setupOffline();}';
    if (!edition.includes(ready)) throw new Error('Missing reader-ready checkpoint');
    edition = edition.replace(ready, '');
    edition = edition.replace('if(entry.scroll>0)win.scrollTo',
      'if(functional&&treeLinks.size){readerReady();fitReaderTables();setupOffline();}\n  if(entry.scroll>0)win.scrollTo');
  }
  if (edition.includes('// Reader links and shortcuts.')) return edition;
  const oldClick = "doc.addEventListener('click',event=>{const a=event.target.closest&&event.target.closest('a[href]');if(!a)return;if(a.hasAttribute('data-rulebook-download')){window.prepareRulebookDownload(a);return;}if(a.protocol==='mailto:')return;const href=a.getAttribute('href');event.preventDefault();if(event.ctrlKey||event.metaKey){navigate(href.startsWith('#')?file+href:href);return;}const target=href.startsWith('#')?file+href:href;navigate(target);});";
  const links = `// Reader links and shortcuts.
  for(const link of doc.querySelectorAll('a[href]')){
   if(link.hasAttribute('data-rulebook-download')){window.prepareRulebookDownload(link);continue;}
   const raw=link.getAttribute('href');
   const target=normalizeUrl(raw.startsWith('#')?file+raw:raw);
   if(!target)continue;
   link.dataset.readerUrl=target;
   const address=new URL(location.href);address.hash=route({url:target});
   link.href=address.href;
  }
  doc.addEventListener('click',event=>{
   const link=event.target.closest&&event.target.closest('a[data-reader-url]');
   if(!link||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||link.target==='_blank')return;
   event.preventDefault();navigate(link.dataset.readerUrl);
  });
  doc.addEventListener('keydown',readerShortcut);`;
  if (!edition.includes(oldClick)) throw new Error('Missing original reader link handler');
  edition = edition.replace(oldClick, () => links);
  const oldShortcut = "document.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();$('top-query').focus();}if(event.key==='Escape'&&!settings.open)sidebar(false);});";
  const shortcuts = `function readerShortcut(event){
 if(settings.open)return;
 if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){
  event.preventDefault();$('top-query').focus();$('top-query').select();
 }
 if(event.key==='Escape')sidebar(false);
}
document.addEventListener('keydown',readerShortcut);`;
  if (!edition.includes(oldShortcut)) throw new Error('Missing original reader shortcut handler');
  return edition.replace(oldShortcut, () => shortcuts);
};
