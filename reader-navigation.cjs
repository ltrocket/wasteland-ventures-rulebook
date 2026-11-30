'use strict';
// Keep reader links useful as ordinary browser links, including in offline HTML.
module.exports = function navigation(edition) {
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
