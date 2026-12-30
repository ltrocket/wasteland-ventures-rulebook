'use strict';
// Build online and downloadable offline readers from the base bilingual bundle.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {gunzipSync,gzipSync} = require('node:zlib');
const proofread = require('./proofread-1.cjs');
const updateChangelog = require('./changelog.cjs');
const distractionGuide = require('./distraction-guide.cjs');

const source = path.resolve(process.argv[2] || '.');
const out = path.resolve(process.argv[3] || '_site');
if (source === out) throw new Error('Use a separate output directory');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8').replace(/\r\n/g,'\n');
const runtime = read('online-runtime.js');
// Sites canonicalizes HTML paths, while Pages serves the filename directly.
const hostPaths = text => process.argv.includes('--sites') ? text.replaceAll("'offline.html'", "'offline'") : text;
const loader = hostPaths(read('web-loader.js'));
const worker = hostPaths(read('sw-template.js'));
const readerView = read('reader-view.js');
const readerStyle = read('reader-view.css');
const html = fs.readFileSync(path.join(source,'index.html'),'utf8').replace(/\r\n/g,'\n');
const digest = createHash('sha256');
for (const input of [html,runtime,loader,worker,readerView,readerStyle,read('proofread-1.cjs'),read('zh-readings.json'),read('review-107.json'),read('quick-reference-107.json'),read('changelog.cjs'),read('distraction-guide.cjs'),read(path.basename(__filename))]) digest.update(input);
const release = digest.digest('hex').slice(0,16);
const sourceBuild = html.match(/name="rulebook-offline-build" content="([\w.-]+)"/)?.[1];
if (!sourceBuild) throw new Error('Missing offline reader build');
const readerVersion = '1.0.7';
const build = 'bilingual-inline-v1-0-7-translation-r2';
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


function replaceOnce(text,from,to) {
  const at = text.indexOf(from);
  if (at < 0 || text.indexOf(from,at+from.length) >= 0) throw new Error('Unexpected reader format: '+from.slice(0,90));
  return text.slice(0,at)+to+text.slice(at+from.length);
}

const upstream = 'https://github.com/Wasteland-Ventures-Group/wasteland-ventures';
const creditLines = [
  'Compiled by Waak, Kireanikin, LaPa, Miksu &amp; SourCherry',
  '10 AP rule basis by Yondalor',
  'Token HP, Quick Slots &amp; Status rules bases by LZ',
  'Playtesting and Advice: LZ, Moonlight Grimoire, Mittens, Kittyfluff, Ray_Lionheart, f1r3w4rr10r, Tierney Kelly, Eden, Kendallkun, Pesian, Raven, dumbhat, GODOG, Borealis, Etymologically Correct Filly',
  'Cover and Graphics: SourCherry, Mir (Character Concept)',
  'Layout: Waak',
  'Special thanks to:',
  'Kkat - for the fanfiction that sprouted a community',
  'Sunrise - for the original ruleset where all started'
];
const creditSource = lang => '<p><a href="'+upstream+'" target="_blank" rel="noopener noreferrer">'+
  (lang === 'en' ? 'Original English project on GitHub' : '原版英文项目（GitHub）')+'</a></p>';
const dataTag = /(<script id="rulebook-data"[^>]*>)([\s\S]*?)<\/script>/;

function addUpstreamCredits(edition,lang) {
  const match = edition.match(dataTag);
  if (!match) throw new Error('Missing '+lang+' book data');
  const book = JSON.parse(match[2]);
  edition = proofread(edition,book,lang);
  edition = distractionGuide(edition,book,lang,replaceOnce);
  const home = book.pages['home.htm'];
  const footer = /(<footer class="rulebook-credits">[\s\S]*?<h3>[^<]+<\/h3>)<p lang="en">[\s\S]*?(<br>Version 2\.4\.1[\s\S]*?<\/p>)/;
  if (!footer.test(home.body)) throw new Error('Missing '+lang+' core credits');
  home.body = home.body.replace(footer,(_m,heading,version) =>
    heading + creditSource(lang) + '<p lang="en">' + creditLines.join('<br>') + version);
  book.metadata.version = readerVersion;
  edition = updateChangelog(edition,book,lang,replaceOnce);
  book.metadata.releaseLabel = lang==='en'?'Digital edition':'电子版';
  book.metadata.pageCount = Object.keys(book.pages).length;
  // The live chart has no raster dependency. Keep its source for "Original image".
  home.body = replaceOnce(home.body,'<div class="image area-guide"><img src=', '<div class="image area-guide"><img data-original=');
  edition = edition.replace(dataTag,()=>match[1]+jsonElement(book)+'</script>');
  edition = installReader(edition, book.searchScript);

  const introduction = /(<header class="sf-intro">[\s\S]*?)<\/header>/;
  if (!introduction.test(edition)) throw new Error('Missing '+lang+' static introduction');
  return edition.replaceAll(sourceBuild,build).replace(introduction,(_m,header)=>header+
    '<details><summary>'+(lang==='en'?'Original Core Rules credits':'原版核心规则署名')+'</summary>'+
    creditSource(lang)+'<p lang="en">'+creditLines.join('<br>')+'</p></details></header>');
}

// Install once before partitioning. Offline and online readers share the
// same navigation, typography and search normalization in both languages.
const startPage = "readerView.begin(entry);selectTree(entry.url);updateButtons();readerView.closeTreeOnLeaf(entry.url);";
function installReader(edition, searchScript) {
  const terms = searchScript.match(/function findRules\(\) \{([\s\S]+?)var results =/);
  if (!terms) throw new Error('Missing local search normalization');
  const normalize = replaceOnce(terms[1], "document.getElementById('query').value", 'input');
  const helpers = 'function lookupTerms(input){'+normalize+'return q;}\n'+readerView;
  edition = edition.replace('</head>', () => '<style id="reader-view-style">'+readerStyle+'</style></head>');
  edition = replaceOnce(edition, "$('top-query').value=entry.query||'';selectTree(entry.url);updateButtons();sidebar(false);",startPage);
  // A second selection can arrive before the chapter frame has loaded.
  edition = replaceOnce(edition, "&&!opts.force){sidebar(false);if(url.includes('#'))",
    "&&!opts.force){readerView.closeTreeOnLeaf(url);if(url.includes('#'))");
  edition = replaceOnce(edition, "$('reader-layout-style').outerHTML;", "$('reader-layout-style').outerHTML+$('reader-view-style').outerHTML;");
  edition = replaceOnce(edition, "makeTree(book.navigation,$('tree'));",
    "makeTree(book.navigation.filter(item=>item.url!=='home.htm'),$('tree'));\n"+helpers);
  edition = replaceOnce(edition, '// Reader links and shortcuts.', 'readerView.prepare(doc,file,entry);\n  // Reader links and shortcuts.');
  edition = replaceOnce(edition, 'fitReaderTables();setupOffline();', 'fitReaderTables();readerView.ready(doc,file,entry,fitReaderTables);setupOffline();');
  edition = replaceOnce(edition, "const opts=options||{},query=String(opts.query||'');",
    "const opts=options||{},query=String(opts.query||'');\n if(!query&&!opts.force&&readerView.jump(url))return true;");
  edition = replaceOnce(edition, "navigate('search.htm',{query:text,force:true});", "readerView.search(text);");
  edition = replaceOnce(edition, "function syncLayout(){const compact=small();", "function syncLayout(){const compact=small();readerView.adapt(compact);");
  edition = replaceOnce(edition, "String(open||!small())","String(open||(!small()&&!document.body.classList.contains('rv-folded')))");
  edition = replaceOnce(edition, "String(!compact||document.body.classList.contains('sidebar-open'))","String(compact?document.body.classList.contains('sidebar-open'):!document.body.classList.contains('rv-folded'))");
  edition = replaceOnce(edition, "$('sidebar-toggle').addEventListener('click',()=>sidebar(!document.body.classList.contains('sidebar-open')));",
    "$('sidebar-toggle').addEventListener('click',readerView.toggleTree);");
  // The current page may be hidden under a branch the reader collapsed.
  edition = replaceOnce(edition, `if(open&&small()){const link=$('tree').querySelector('[aria-current="page"]')`,
    `if(open&&small()){const link=$('tree').querySelector('.tree-link[tabindex="0"]')`);
  // The chevron is a state indicator. Use the existing double-tap recognizer
  // for the entire row, including the icon and gaps, in both editions.
  const toggle = edition.match(/const toggle=document\.createElement\('button'\);[^\n]*?toggle\.className='tree-toggle';[^\n]*?row\.appendChild\(toggle\);/);
  if (!toggle) throw Error('Missing contents toggle');
  edition = replaceOnce(edition, toggle[0],
    "const toggle=document.createElement('span');toggle.className='tree-toggle';toggle.setAttribute('aria-hidden','true');row.appendChild(toggle);");
  edition = replaceOnce(edition, "if (!row || event.target.closest('.tree-toggle')) return;", "if (!row) return;");
  edition = replaceOnce(edition, "const link = event.target.closest('.tree-link');", "const link = row.querySelector('.tree-link');");
  edition = replaceOnce(edition, 'if (branch) toggleItem(item,true);', '');
  // Keep a visible Tab target after a pointer closes the selected subtree.
  edition = replaceOnce(edition, 'group.hidden=!open;', `if(!open){
 const active=group.querySelector('.tree-link[tabindex="0"]');
 if(active){active.tabIndex=-1;li.querySelector(':scope > .tree-row > .tree-link').tabIndex=0;}
}
group.hidden=!open;`);
  edition = replaceOnce(edition, "if(!link)return;\n link.setAttribute('aria-current','page');",
    "if(!link){const first=visibleTreeLinks()[0]||treeLinks.values().next().value;if(first)first.tabIndex=0;return;}\n link.setAttribute('aria-current','page');");
  return edition.replaceAll('V1.0.3 Hotfix', 'V'+readerVersion).replaceAll('V1.0.3 · Hotfix','V'+readerVersion);
}

const credited = Object.fromEntries(['en','zh'].map(lang=>[lang,
  addUpstreamCredits(gunzipSync(Buffer.from(editions[lang],'base64')).toString('utf8').replace(/\r\n/g,'\n'),lang)
]));
const offlineEditions = Object.fromEntries(Object.entries(credited).map(([lang,edition])=>
  [lang,gzipSync(edition,{level:9}).toString('base64')]));
const offline = html.replaceAll(sourceBuild,build).replaceAll(/Wasteland Ventures · V1\.0\.(?:2|3 Hotfix)/g,'Wasteland Ventures · V'+readerVersion).replace(/(<script[^>]*id="packed-editions"[^>]*>)[\s\S]*?<\/script>/,
  (_m,tag)=>tag+jsonElement(offlineEditions)+'</script>');
write('offline.html',offline);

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
  " "+startPage,
  " setupOffline();",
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
  "   if(await window.openSavedRulebook(english?'en':'zh',()=>serial===loadSerial&&frame.isConnected))return;",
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
  let edition = credited[lang];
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
  edition = replaceOnce(edition,"function render(entry){\n clearTimeout(scrollTimer);\n current=entry;const serial=++loadSerial,[file]=entry.url.split('#'),data=book.pages[file];\n "+startPage,renderStart);
  return edition;
}
const zh = slim('zh');
const enFile = writeData('en-shell',slim('en'));
const entry = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="rulebook-online-release" content="'+release+'"><title>废土冒险电子规则书</title><style>body{background:#08120c;color:#bfeac8;font:1rem system-ui;margin:3rem}</style></head><body><p id="load-status">正在打开规则书…</p><noscript>请在浏览器中启用 JavaScript。Enable JavaScript to use the reader.</noscript><script type="application/json" id="chinese-shell" data-english="'+enFile+'">'+jsonElement(zh)+'</script><script>'+loader+'</script></body></html>';
write('index.html',entry);
// Old service workers intercept index and previous-offline, but not reader.html.
// All three URLs boot the same reader and keep the original language and hash.
write('reader.html',entry);
write('previous-offline.html',entry);
write('sw.js',worker.replaceAll('__RELEASE_ID__',release).replaceAll('__SOURCE_BUILD__',build).replaceAll('__BOOK_VERSION__',version));
console.log('Built',version,'for both languages:',ids.split('\n').length,'pages per language; home',Buffer.byteLength(entry),'bytes; full download',Buffer.byteLength(offline),'bytes.');
