'use strict';
// Build the web reader from the same bilingual file that readers can download.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {gunzipSync} = require('node:zlib');

const source = path.resolve(process.argv[2] || '.');
const out = path.resolve(process.argv[3] || '_site');
if (source === out) throw new Error('Use a separate output directory');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const runtime = read('online-runtime.js');
const loader = read('web-loader.js');
const worker = read('sw-template.js');
const offline = fs.readFileSync(path.join(source,'index.html'));
const html = offline.toString('utf8');
const digest = createHash('sha256');
for (const input of [offline,runtime,loader,worker,fs.readFileSync(__filename)]) digest.update(input);
const release = digest.digest('hex').slice(0,16);
const build = html.match(/name="rulebook-offline-build" content="([\w.-]+)"/)?.[1];
if (!build) throw new Error('Missing offline reader build');
fs.mkdirSync(out,{recursive:true});
const write = (name,data) => fs.writeFileSync(path.join(out,name),data);
const writeData = (key,value) => {
  const name = 'wv-'+release+'-'+key+'.json';
  write(name,JSON.stringify(value));
  return name;
};
const jsonElement = value => JSON.stringify(value).replace(/</g,'\\u003c');
const contents = id => {
  const match = html.match(new RegExp('<script[^>]*id="'+id+'"[^>]*>([\\s\\S]*?)</script>'));
  if (!match) throw new Error('Missing '+id);
  return JSON.parse(match[1]);
};
const editions = contents('packed-editions');
const pictures = contents('packed-images');
fs.mkdirSync(path.join(out,'images'),{recursive:true});
for (const [name,encoded] of Object.entries(pictures)) {
  if (!/^images\/[\w-]+\.(?:png|jpe?g|webp|gif)$/i.test(name)) throw new Error('Invalid image name');
  write(name,Buffer.from(encoded,'base64'));
}
for (const name of ['icons','manifest.webmanifest','manifest-dark.webmanifest','manifest-fallout.webmanifest','zh.html']) {
  fs.cpSync(path.join(source,name),path.join(out,name),{recursive:true});
}
write('offline.html',offline);

function replaceOnce(text,from,to) {
  const at = text.indexOf(from);
  if (at < 0 || text.indexOf(from,at+from.length) >= 0) throw new Error('Unexpected reader format: '+from.slice(0,90));
  return text.slice(0,at)+to+text.slice(at+from.length);
}

// Sections are grouped by subject and bounded in bytes, keeping a first section
// read useful even when the connection is slow. Page IDs remain the deep-link keys.
function partition(book,lang) {
  const index = {};
  const groups = {};
  const targetSize = 192 * 1024;
  let pages = {}, bytes = 0, subject, group = 0;
  function flush() {
    if (!bytes) return;
    const id = String(++group);
    groups[id] = writeData(lang+'-'+id,pages);
    for (const page of Object.keys(pages)) index[page] = id;
    pages = {}; bytes = 0;
  }
  for (const [page,value] of Object.entries(book.pages)) {
    if (page === 'home.htm') { index[page] = value; continue; }
    const category = page.split('-')[0].replace(/\.htm$/,'');
    const size = Buffer.byteLength(JSON.stringify(value));
    if (subject !== category || bytes+size > targetSize) flush();
    subject = category; pages[page] = value; bytes += size;
  }
  flush();
  const searchFile = writeData(lang+'-search',book.searchData);
  book.online = {release,groups,search:[searchFile]};
  book.pages = index;
  book.searchData = [];
  delete book.assets; // Image URLs in online page bodies resolve within this project.
}

const renderStart = [
  'async function render(entry){',
  ' clearTimeout(scrollTimer);',
  " current=entry;const serial=++loadSerial,[file]=entry.url.split('#');",
  " let data=book.pages[file];",
  " $('top-query').value=entry.query||'';selectTree(entry.url);updateButtons();sidebar(false);",
  " const treeTitle=treeLinks.get(entry.url)||treeLinks.get(file);",
  " const sectionTitle=data&&typeof data==='object'?data.title:treeTitle?.textContent||(file==='search.htm'?(document.documentElement.lang.startsWith('en')?'Search results':'搜索结果'):(document.documentElement.lang.startsWith('en')?'Rulebook section':'规则章节'));",
  " document.title=sectionTitle+' · '+book.metadata.name;",
  " if($('reader-current-page'))$('reader-current-page').textContent=sectionTitle;",
  " if(typeof data==='string'||file==='search.htm'){",
  "  const english=document.documentElement.lang.startsWith('en');",
  "  const notice=$('status'); notice.textContent=english?'Loading…':'正在读取…';",
  "  try { data=await loadOnlinePage(file); }",
  "  catch {",
  "   if(serial!==loadSerial||!frame.isConnected)return;",
  "   if(await window.openSavedRulebook(english?'en':'zh'))return;",
  "   if(serial!==loadSerial||!frame.isConnected)return;",
  "   readerReady();notice.textContent='';frame.onload=null;",
  "   const prompt=english?'Could not load this section.':'暂时无法读取这一节。';",
  "   const colors=getComputedStyle(document.documentElement);",
  "   const errorStyle='html{min-height:100%;color-scheme:'+(theme==='light'?'light':'dark')+';background-color:'+colors.getPropertyValue('--pane-bg')+';color:'+colors.getPropertyValue('--shell-text')+';background-image:'+(theme==='fallout'?colors.getPropertyValue('--scanlines'):'none')+'}body{font:1rem/1.7 system-ui;margin:20px}button{font:inherit;min-width:44px;min-height:44px;padding:8px 14px;color:inherit;background:transparent;border:1px solid '+colors.getPropertyValue('--edge')+';border-radius:5px;cursor:pointer}button:focus-visible{outline:2px solid currentColor;outline-offset:2px}';",
  "   frame.srcdoc='<!doctype html><html lang=\"'+(english?'en':'zh-CN')+'\"><meta charset=utf-8><style>'+errorStyle+'</style><main role=alert><p>'+prompt+'</p><button type=button onclick=\"parent.location.reload()\">'+(english?'Retry':'重新加载')+'</button></main></html>';",
  "   return;",
  "  }",
  "  if(serial!==loadSerial||!frame.isConnected)return;",
  "  notice.textContent='';",
  " }"
].join('\n');

let ids,version;
function slim(lang) {
  let edition = gunzipSync(Buffer.from(editions[lang],'base64')).toString('utf8').replace(/\r\n/g,'\n');
  const dataTag = /(<script id="rulebook-data"[^>]*>)([\s\S]*?)<\/script>/;
  const match = edition.match(dataTag);
  if (!match) throw new Error('Missing '+lang+' book data');
  const book = JSON.parse(match[2]);
  const keys = Object.keys(book.pages).sort().join('\n');
  if (ids !== undefined && (ids !== keys || book.metadata.version !== version)) throw new Error('Edition mismatch');
  ids = keys; version = book.metadata.version;
  partition(book,lang);
  edition = edition.replace(dataTag,()=>match[1]+jsonElement(book)+'</script>');
  const fallback = /(<main id="static-fallback"[^>]*>)[\s\S]*?<\/main>/;
  if (!fallback.test(edition)) throw new Error('Missing static reading mode');
  edition = edition.replace(fallback,(_m,tag)=>tag+'<p>'+ (lang==='en'?'Opening the rulebook…':'正在打开规则书…') +'</p></main>');
  const start = edition.indexOf('function setupOffline(){'), end = edition.indexOf('function readStore(',start);
  if (start < 0 || end < start) throw new Error('Missing offline setup');
  edition = edition.slice(0,start)+runtime+'\nfunction setupOffline(){setupOnlineOffline();}\n'+edition.slice(end);
  edition = replaceOnce(edition,"function render(entry){\n clearTimeout(scrollTimer);\n current=entry;const serial=++loadSerial,[file]=entry.url.split('#'),data=book.pages[file];",renderStart);
  return edition;
}
const zh = slim('zh');
const enFile = writeData('en-shell',slim('en'));
const entry = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="rulebook-online-release" content="'+release+'"><title>废土冒险电子规则书</title><style>body{background:#08120c;color:#bfeac8;font:1rem system-ui;margin:3rem}</style></head><body><p id="load-status">正在打开规则书…</p><noscript>请在浏览器中启用 JavaScript。Enable JavaScript to use the reader.</noscript><script type="application/json" id="chinese-shell" data-english="'+enFile+'">'+jsonElement(zh)+'</script><script>'+loader+'</script></body></html>';
write('index.html',entry);
write('sw.js',worker.replaceAll('__RELEASE_ID__',release).replaceAll('__SOURCE_BUILD__',build).replaceAll('__BOOK_VERSION__',version));
console.log('Built',version,'for both languages:',ids.split('\n').length,'pages per language; home',Buffer.byteLength(entry),'bytes; full download',offline.length,'bytes.');
