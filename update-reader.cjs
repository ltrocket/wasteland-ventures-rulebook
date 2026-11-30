'use strict';
// The offline source contains both gzip-packed editions. Keep this small,
// repeatable editor alongside the readable styles instead of hand-editing blobs.
// Run `node update-reader.cjs` after changing either hotfix stylesheet.
const fs = require('node:fs');
const path = require('node:path');
const {gunzipSync, gzipSync} = require('node:zlib');
const root = __dirname;
const filename = path.join(root, 'index.html');
let source = fs.readFileSync(filename, 'utf8');
const ui = fs.readFileSync(path.join(root, 'reader-ui-hotfix.css'), 'utf8');
const highlights = fs.readFileSync(path.join(root, 'reader-highlights.css'), 'utf8');
const themeCss = fs.readFileSync(path.join(root, 'reader-theme.css'), 'utf8');
const layoutCss = fs.readFileSync(path.join(root, 'reader-layout.css'), 'utf8');
const layout = require('./reader-layout.cjs');
const navigation = require('./reader-navigation.cjs');
const search = require('./reader-search.cjs');
const packedTag = /(<script[^>]*id="packed-editions"[^>]*>)([\s\S]*?)<\/script>/;
const dataTag = /(<script id="rulebook-data"[^>]*>)([\s\S]*?)<\/script>/;
function embedStyle(html, id, css) {
  const tag = '<style id="'+id+'">\n'+css+'</style>\n';
  const pattern = new RegExp('<style id="'+id+'">[\\s\\S]*?</style>\\n?');
  return pattern.test(html) ? html.replace(pattern, () => tag)
    : html.replace('</head>', () => tag+'</head>');
}
const packed = source.match(packedTag);
if (!packed) throw new Error('Missing bilingual editions');
const editions = JSON.parse(packed[2]);
for (const lang of ['en', 'zh']) {
  let edition = gunzipSync(Buffer.from(editions[lang], 'base64')).toString('utf8');
  // This is a missile terminology correction. Keep bombs, warheads and eggs
  // distinct; replace the same phrase in body, search index and static fallback.
  if (lang === 'zh') edition = edition.replaceAll('巴利火导弹', '野火导弹');
  const data = edition.match(dataTag);
  if (!data) throw new Error('Missing '+lang+' reader data');
  const book = JSON.parse(data[2]);
  book.searchScript = search(book.searchScript, lang);
  book.metadata.version = '1.0.3';
  book.metadata.releaseLabel = 'Hotfix';
  for (const page of Object.values(book.pages)) {
    page.body = page.body.replaceAll('V1.0.2.html', 'V1.0.3 Hotfix.html');
  }
  edition = edition.replace(dataTag, () => data[1]+JSON.stringify(book).replace(/</g, '\\u003c')+'</script>');
  edition = edition.replaceAll('V1.0.2 · 正式版', 'V1.0.3 · Hotfix')
    .replaceAll('V1.0.2 · Official Release', 'V1.0.3 · Hotfix')
    .replaceAll('V1.0.2.html', 'V1.0.3 Hotfix.html');
  edition = embedStyle(edition, 'reader-ui-hotfix', ui);
  edition = embedStyle(edition, 'reader-highlight-style', highlights);
  edition = embedStyle(edition, 'reader-theme-style', themeCss);
  edition = layout(edition, lang);
  edition = navigation(edition);
  edition = embedStyle(edition, 'reader-layout-style', layoutCss);
  // Both the outer fallback and iframe reader use exactly the same palette.
  edition = edition.replace("const crtStyles=$('crt-style').outerHTML;",
    "const crtStyles=$('crt-style').outerHTML+$('reader-highlight-style').outerHTML;");
  edition = edition.replace("const crtStyles=$('crt-style').outerHTML+$('reader-highlight-style').outerHTML;",
    "const crtStyles=$('crt-style').outerHTML+$('reader-highlight-style').outerHTML+$('reader-layout-style').outerHTML;");
  edition = edition.replace("const crtStyles=$('crt-style').outerHTML+$('reader-highlight-style').outerHTML+$('reader-layout-style').outerHTML;",
    "const crtStyles=$('crt-style').outerHTML+$('reader-theme-style').outerHTML+$('reader-highlight-style').outerHTML+$('reader-layout-style').outerHTML;");
  edition = edition.replaceAll('bilingual-inline-v1-0-r9', 'bilingual-inline-v1-0-3-hotfix');
  edition = edition.replaceAll('bilingual-inline-v1-0-3-hotfix', 'bilingual-inline-v1-0-3-layout-r1');
  edition = edition.replaceAll('bilingual-inline-v1-0-3-layout-r1', 'bilingual-inline-v1-0-3-layout-r2');
  edition = edition.replaceAll('bilingual-inline-v1-0-3-layout-r2', 'bilingual-inline-v1-0-3-terms-r1');
  edition = edition.replaceAll('bilingual-inline-v1-0-3-terms-r1', 'bilingual-inline-v1-0-3-usability-r1');
  edition = edition.replaceAll('bilingual-inline-v1-0-3-usability-r1', 'bilingual-inline-v1-0-3-palette-r1');
  editions[lang] = gzipSync(Buffer.from(edition), {level:9}).toString('base64');
}
source = source.replace(packedTag, () => packed[1]+JSON.stringify(editions)+'</script>')
  .replaceAll('bilingual-inline-v1-0-r9', 'bilingual-inline-v1-0-3-hotfix')
  .replaceAll('bilingual-inline-v1-0-3-hotfix', 'bilingual-inline-v1-0-3-layout-r1')
  .replaceAll('bilingual-inline-v1-0-3-layout-r1', 'bilingual-inline-v1-0-3-layout-r2')
  .replaceAll('bilingual-inline-v1-0-3-layout-r2', 'bilingual-inline-v1-0-3-terms-r1')
  .replaceAll('bilingual-inline-v1-0-3-terms-r1', 'bilingual-inline-v1-0-3-usability-r1')
  .replaceAll('bilingual-inline-v1-0-3-usability-r1', 'bilingual-inline-v1-0-3-palette-r1')
  .replace('V1.0.2</title>', 'V1.0.3 Hotfix</title>');
fs.writeFileSync(filename, source);
// Keep the legacy offline-only host worker in sync as well. The production
// lightweight build derives its worker version and release hash from index.html.
const workerFile = path.join(root, 'sw.js');
const worker = fs.readFileSync(workerFile, 'utf8')
  .replaceAll('\r\n', '\n')
  .replaceAll('bilingual-inline-v1-0-r9', 'bilingual-inline-v1-0-3-hotfix')
  .replaceAll('bilingual-inline-v1-0-3-hotfix', 'bilingual-inline-v1-0-3-layout-r1')
  .replaceAll('bilingual-inline-v1-0-3-layout-r1', 'bilingual-inline-v1-0-3-layout-r2')
  .replaceAll('bilingual-inline-v1-0-3-layout-r2', 'bilingual-inline-v1-0-3-terms-r1')
  .replaceAll('bilingual-inline-v1-0-3-terms-r1', 'bilingual-inline-v1-0-3-usability-r1')
  .replaceAll('bilingual-inline-v1-0-3-usability-r1', 'bilingual-inline-v1-0-3-palette-r1')
  .replace("version:'1.0.2'", "version:'1.0.3'");
fs.writeFileSync(workerFile, worker);
console.log('Updated both packed readers to V1.0.3 Hotfix.');
