'use strict';

// Newest first. Each release supplies both languages for the reader,
// full-text index and static edition. Keep the earlier Chinese log intact.
// Each reference links to the affected reader entry. PDF covers count as page 1.
const review = require('./review-107.json');
const books = {
  core: ['核心规则','Fallout Equestria Wasteland Ventures'],
  magic: ['魔法法典','Magic Codex'],
  mutant: ['变异生物手册','Mutant Manual'],
  races: ['漫游者档案','Wanderers’ Files']
};
function references(zh) {
  const groups=new Map();
  for (const [url,[title,key,pages]] of Object.entries(review)) {
    const pdf=books[key];
    const label=pdf ? pdf[zh?0:1] : key;
    if(!groups.has(label)) groups.set(label,new Map());
    const rows=groups.get(label);
    const numbers=offset=>pages.replace(/\d+/g,n=>String(Number(n)-offset)).replaceAll('-', '–').replaceAll(',',zh?'、':', ');
    const ref=pdf ? (zh?'原书第 '+numbers(1)+' 页 · PDF 第 '+numbers(0)+' 页':'Print '+numbers(1)+' · PDF '+numbers(0)) :
      (zh?'第 '+numbers(0)+' 行':'Rows '+numbers(0));
    if(!rows.has(ref)) rows.set(ref,[]);
    const name=title.replaceAll('&','&amp;').replaceAll('<','&lt;');
    rows.get(ref).push('<a href="'+url+'">'+name+'</a>');
  }
  return Array.from(groups,([label,rows])=>'<details><summary>'+label+(zh?' · 核对依据':' · Sources')+'</summary>'+
    Array.from(rows,([ref,links])=>'<p>'+links.join(zh?'、':', ')+' · '+ref+'</p>').join('')+'</details>').join('');
}
const updates = [
  {
    date:'2026-12-30', version:'1.0.7',
    zh:['分心机制说明与检索优化（热修复）',
      '<p>在战斗数据中新增独立的<a href="core-distraction.htm">分心机制</a>规则说明，列出轻微 −10、中度 −20、严重 −30 的检定目标值扣减方式，同类取最高、不同类修正累加、默认持续时间、主动分心及施法专注规则，并附计算示例。新增关键词检索及相关规则、法术、专长、装备的规则跳转；离线版同步。仅归纳原书规则，不调整机制、数值或回合限定。</p>',
      '<p>依据：《核心规则》原书第 65–66 页（PDF 第 66–67 页，检定）；第 93–94 页（PDF 第 94–95 页，战斗变量与分心）；第 107 页（PDF 第 108 页，主动分心）；第 114–115 页（PDF 第 115–116 页，专注与施法）；《魔法法典》原书第 15 页（PDF 第 16 页，向阳礼赞示例）。</p>'],
    en:['Distraction guide and search improvements (hotfix)',
      '<p>A new <a href="core-distraction.htm">Distraction</a> guide explains the −10/−20/−30 target-number modifiers, stacking, duration, the Distract action and spell concentration. It includes worked examples, search aliases, cross-links and offline support. The underlying rules and timing limits are unchanged.</p>',
      '<p>Sources: Core Rules print pp. 65–66, 93–94, 107, 114–115 (PDF pp. 66–67, 94–95, 108, 115–116); Magic Codex print p. 15 (PDF p. 16).</p>']
  },
  {
    date:'2026-12-30', version:'1.0.7',
    zh:['空中机动译名统一（热修复）',
      '<p>将 Sun Celebration 的旧译「颂日庆典」统一为「<a href="spells-015.htm">向阳礼赞</a>」，同步<a href="core-073.htm">空中机动清单</a>、目录、前后条目链接、范围示意图标题、搜索索引和离线版。仅调整译名，不改变机动效果或判定。</p>',
      '<p>依据：《核心规则》原书第 118 页（PDF 第 119 页）；《魔法法典》原书第 15 页（PDF 第 16 页），英文标题和正文均为 Sun Celebration。</p>'],
    en:['Chinese aerial maneuver name consistency (hotfix)',
      '<p>Unified the Chinese name of <a href="spells-015.htm">Sun Celebration</a> throughout the reader, including the <a href="core-073.htm">aerial maneuver list</a>, contents, links, diagram heading, search index and offline edition. No mechanics changed.</p>',
      '<p>Sources: Core Rules print p. 118 (PDF p. 119); Magic Codex print p. 15 (PDF p. 16).</p>']
  },
  {
    date:'2026-12-30', version:'1.0.7',
    zh:['战斗速查表按正文同步（热修复）',
      '<p>采用英文核心规则正文作为裁定依据。<a href="core-078.htm">战斗速查表</a>是旧版摘要，冲突时以正文为准。</p>',
      '<p><a href="core-057.htm#section20">冲锋</a>恢复至少直线接近目标 12 米（6 格）的要求，并列出精准 +15、力量伤害骰 3–6 生效、猛击击退及痛击眩晕四选一。移除旧表的 +10、伤害骰 4–6、对手命中 +5。依据原书第 100–101 页（PDF 第 101–102 页），旧表原书第 129 页（PDF 第 130 页）。</p>',
      '<p>同步飞行、冲刺、起身、助跑跳远、撤退。助跑跳远的正文公式与示例本身存在 1 AP 差异，已单独提示 GM 裁定。依据原书第 100–101 页（PDF 第 101–102 页）。</p>',
      '<p>补充施法检定与失败消耗规则，依据原书第 103、114–115 页（PDF 第 104、115–116 页）。同步力量需求、架枪、俯卧、围攻、擒抱，依据原书第 95–96 页（PDF 第 96–97 页）。同步使用物品、装备或更换武器、物品功能、丢弃武器与交谈，依据原书第 108–109 页（PDF 第 109–110 页）。</p>',
      '<p>中英文速查表同步修改；原书中的会话、回合和使用次数限制保持不变。</p>'],
    en:['Combat quick reference aligned with the body rules (hotfix)',
      '<p>The English body text takes precedence over the older <a href="core-078.htm">combat quick reference</a>.</p>',
      '<p><a href="core-057.htm#section20">Charging</a>: restored the 12 m approach and four alternative benefits; removed the outdated +10, 4–6 damage dice, and opponent +5. Core Rules print pp. 100–101 (PDF pp. 101–102); old reference print p. 129 (PDF p. 130).</p>',
      '<p>Also aligned flight, sprinting, standing, running-start jumping, withdrawing, spellcasting, STR requirements, bracing, prone, gang-up, grapple, item and weapon actions, and talking. Sources: print pp. 95–96, 100–101, 103, 108–109, 114–115 (PDF pp. 96–97, 101–102, 104, 109–110, 115–116). The jumping formula differs from its own example by 1 AP; GM adjudication is noted. Session, round and use limits remain unchanged.</p>']
  },
  {
    date:'2026-12-30', version:'1.0.7',
    zh:['中文规则勘误与原文索引',
      '<p><a href="core-010.htm">角色过往</a>中，牧师和学者的 MEWs 更正为魔法能量武器。幸运的永久变化会小幅影响所有技能，原文没有限定为降低。</p>',
      '<p><a href="core-058.htm">战斗施法</a>和<a href="core-071.htm">法术特性</a>统一使用奇术和疲劳值。战斗或类似情境下施法须作奇术检定。战斗外能从容施法且法术无需对抗检定时，可略过奇术检定。</p>',
      '<p>补全十项高阶空中机动的魅力选项。炽焰的伊卡洛斯向日礼使用奇术 −10，战斗中取用气囊物品使用奇术 +10。修正医疗、耐力、射程等字段。</p>',
      '<p><a href="core-078.htm">战斗速查表</a>区分先攻、蹲伏与匍匐、反制与压制，修正偷袭加成的含义。统一震慑、眩晕和对应药物名称。修正生物技能及英勇爵士等掉落物的数量翻倍条件。</p>',
      '<p>专长和装备表统一枪械、爆破、大成功和大失败等用语。此次不调整会话、回合、使用次数或原书不同章节之间的数值分歧。</p>',
      '<p>展开下列书名或工作表可查每项出处。PDF 从封面起计第 1 页。Core Perks 来自 Wasteland Ventures Perk List，其余工作表来自 Wasteland Wares 2.4.0。</p>',references(true)],
    en:['Chinese translation corrections and source index',
      '<p>Corrected Chinese skill names, including MEWs for two backgrounds and Thaumaturgy for spellcasting. Restored the Charisma option for ten advanced maneuvers and clarified combat actions, conditions, creature drops, perks and equipment. Session and round rules remain unchanged.</p>',
      '<p>Expand a source to see corrected Chinese entries. PDF pages include the cover. Core Perks refers to Wasteland Ventures Perk List. Other worksheets refer to Wasteland Wares 2.4.0.</p>',references(false)]
  },
  {
    date: '2026-12-16', version: '1.0.6',
    zh: ['目录操作与角色译名勘误',
      '<p>单击目录中的标题、图标或箭头即可切换页面。双击同一行展开下级目录，再双击收起，正文保持不动。</p>',
      '<p>手机上，单击有下级的分类时，目录保持打开。点到侧栏最后一级的条目或清单时，目录才会自动收起。</p>',
      '<p>以 iPhone 15 Pro Max 的竖屏宽度调整手机布局。目录随屏幕宽度伸缩，搜索按钮和章节链接更容易点按。</p>',
      '<p>核对英文原版，修正<a href="races-013.htm">天星女王</a>、<a href="spells-063.htm">星璇</a>、<a href="perks-432bf4062f-467a1e2558.htm">黑晶王与邪茧女王</a>等译名。区分角色名与族群称谓，统一《变异生物手册》六位角色的引语署名。</p>',
      '<p>中文正文中，具有与小马相当智慧的角色使用“他”“她”“他们”“她们”或具体称呼。兼指智慧角色和普通动物时，按上下文写明“目标”“双方”等。规则判定和数值保持不变。</p>'],
    en: ['Contents controls and Chinese character names',
      '<p>Tap anywhere on a row to open the page. Double-tap a section to expand it, then double-tap again to collapse it without leaving the current page.</p>',
      '<p>On mobile, the contents panel stays open when you tap a section with subtopics. It closes automatically when you select a page or list at the last level of the sidebar.</p>',
      '<p>Adjusted the mobile layout using the iPhone 15 Pro Max as a reference. Contents adapt to the screen width, with larger tap targets for search and chapter links.</p>',
      '<p>The Chinese edition now uses consistent names for Queen Skystar, Star Swirl, King Sombra and Queen Chrysalis, as well as six speakers quoted in the Mutant Manual. Revised pronouns distinguish sentient characters from animals and objects. Rules and values are unchanged.</p>']
  },
  {
    date: '2026-12-16', version: '1.0.6',
    zh: ['第一批英文原版对照校订',
      '<p>对照 7 份英文原版 PDF，完成 <strong>69 项</strong>校对。其中中文正文修订 57 项，英文正文修订 7 项，另加编校注 5 项。目录、全书查找和离线版已同步更新。</p>',
      '<h3>中文正文 · 57 项</h3>',
      '<ul>',
      '<li><strong>特质与检定 · 17 项</strong>　统一<a href="core-029.htm#block16">疲劳值</a>、<a href="core-031.htm#block2">成功度</a>和<a href="core-042.htm#block3">NPC 态度</a>等用语，说明角色等级与专长阶数的区别。</li>',
      '<li><strong>种族补充 · 12 项</strong>　<a href="races-018.htm#block61">咸血</a>的适用种族改为骏鹰，明确<a href="races-008.htm#block5">与辉光同在</a>列出的是提升后的抗性数值。</li>',
      '<li><strong>魔法与学习 · 15 项</strong>　写明<a href="core-073.htm#block10">特定机动</a>、<a href="core-074.htm#block9">升华法术</a>和<a href="core-076.htm#block9">附魔配方</a>的自学检定频率。为两个同名法术补上英文名，方便区分<a href="spells-117.htm">复原术（Restoration）</a>和<a href="spells-141.htm">复原术（Remake）</a>。</li>',
      '<li><strong>专长 · 10 项</strong>　明确<a href="perks-3983c87990-c2d3a869ee.htm">饱经风霜</a>的抗性按专长阶数提高，并说明<a href="perks-c68932a1f9-865ce75239.htm">轻松施法</a>第二阶的减免量和最低消耗。</li>',
      '<li><strong>变异生物手册 · 3 项</strong>　说明<a href="bestiary-002.htm#block1">收集情报</a>时掷出 100 可能得到错误信息，补全专长辨认对象和搜刮需要检定的两种情况。</li>',
      '</ul>',
      '<h3>英文正文 · 7 项</h3>',
      '<p>英文版「过往」修正了怪癖的会话限制、Deep Pockets 与 Love and Bed-rest 的效果、Dashite 和 Mage 的名称、Crippled 状态例外，以及 Read the Room 的重掷条件。英文依据见《核心规则》PDF 第 32、34–36 页。</p>',
      '<h3>编校注 · 5 项</h3>',
      '<p>下列条目保留英文原书的判定和数值，仅标出正文、表格或示例之间的差异。</p>',
      '<ul>',
      '<li><a href="core-008.htm#block56">毒素与辐射</a>对应的抗性顺序（《核心规则》PDF 第 27 页）。</li>',
      '<li><a href="core-045.htm#block8">清醒恰好 32 小时的分档</a>和<a href="core-045.htm#block3">睡眠恢复示例中的 8 小时与 10 小时</a>（《核心规则》PDF 第 90–91 页）。</li>',
      '<li><a href="core-046.htm#block5">饥饿与口渴</a>造成的共同耐力损失是否需要同时补充食物和水（《核心规则》PDF 第 91 页）。</li>',
      '<li><a href="perks-ecf73cd211-218c4d4db9.htm">通灵大师</a>的 +10 加值是否也适用于交易检定（Core Perks PDF 第 43 页）。</li>',
      '</ul>'],
    en: ['First review against the original English PDFs',
      '<p>We checked seven original English PDFs and made <strong>69 updates</strong> across the two editions. The search index, contents and offline reader include these changes.</p>',
      '<h3>English text · 7 corrections</h3>',
      '<ul>',
      '<li>Clarified the <a href="core-010.htm#block6">once-per-session limit on quirks</a> and restored the effects of <a href="core-010.htm#block12">Deep Pockets</a> and <a href="core-010.htm#block42">Love and Bed-rest</a>.</li>',
      '<li>Corrected the names <a href="core-010.htm#section13">Dashite</a> and <a href="core-010.htm#section31">Mage</a> in the P.A.S.T. list.</li>',
      '<li>Restored the <a href="core-010.htm#block60">Crippled exception</a> and corrected the <a href="core-010.htm#block69">reroll condition</a> for Read the Room.</li>',
      '</ul>',
      '<p>See the original Core Rules PDF, pages 32 and 34–36, counting the cover as page 1.</p>',
      '<h3>Chinese text · 57 corrections and 5 editorial notes</h3>',
      '<p>The corrections cover traits and checks (17), additional races (12), magic and learning (15), perks (10), and the Mutant Manual (3).</p>',
      '<p>Five notes flag differences in the original text concerning resistance order, two sleep deprivation examples, hunger and thirst, and the Master Medium bonus. All five retain the original rulings and values.</p>']
  },
  {
    date: '2026-12-15', version: '1.0.6',
    zh: ['首页与离线导航修复','<p>修复从章节返回首页时出现旧版界面的问题。通过旧版离线链接打开规则书或在后台更新时，保留当前章节和语言选择。</p>'],
    en: ['Home and offline navigation','<p>Returning from a chapter now keeps the current home layout. Older offline links and background updates preserve the selected chapter and language.</p>']
  },
  {
    date: '2026-12-15', version: '1.0.5',
    zh: ['字号设置','<p>新增 Aa 字号按钮。调整一次即可应用到全书，下次打开时保留设置。</p>'],
    en: ['Text size','<p>The Aa control changes text size throughout the rulebook and remembers the setting between visits.</p>']
  },
  {
    date: '2026-12-13', version: '1.0.4',
    zh: ['阅读与查找','<p>改进中英文目录导航、页内搜索和窄屏阅读布局。</p>'],
    en: ['Reading and search','<p>Improved navigation, inline search and narrow-screen layouts in both languages.</p>']
  },
  {
    date: '2026-12-06',
    zh: ['原版署名','<p>在中英文首页和离线版补充原版团队署名、分工及英文项目链接。</p>'],
    en: ['Original project credits','<p>Added contributor roles and a link to the original project to both home pages and the offline edition.</p>']
  },
  {
    date: '2026-11-30', version: '1.0.3 Hotfix',
    zh: ['移动端阅读与离线恢复','<p>调整高亮底色、手机阅读控件和宽表格显示，改进顶部搜索、移动端底部导航和离线恢复。</p>'],
    en: ['Mobile reading and offline recovery','<p>Adjusted highlighting, mobile controls and wide tables. Improved top-bar search, bottom navigation and offline recovery.</p>']
  },
  {
    date: '2026-11-29',
    zh: ['在线阅读','<p>上线按章节加载的轻量阅读版，并保留完整离线版下载。</p>'],
    en: ['Online reader','<p>Launched a lightweight reader that loads sections on demand and kept the complete offline edition available for download.</p>']
  }
];

module.exports = function updateChangelog(edition, book, lang, replaceOnce) {
  const url = 'changelog.htm';
  const page = book.pages[url];
  const search = book.searchData.find(row => row.url===url);
  const zh = lang==='zh';
  if (zh) {
    const from='页码均为 PDF 物理页码，从第 1 页开始。';
    const to='原书页码以印刷页码为准，PDF 页码从封面起计。旧版记录未标明类型的页码均指 PDF 页码。';
    page.body=replaceOnce(page.body,from,to);
    search.text=search.text.replaceAll(from,to);
    const boundary=edition.indexOf('<script id="rulebook-data"');
    edition=replaceOnce(edition.slice(0,boundary),from,to)+edition.slice(boundary);
  }
  const old = zh ? '<h2>2026-10-31' :
    '<p>You can skip this page if you’re here to play. The detailed update notes are in the Chinese edition.</p>';
  const html = updates.map(entry => {
    const [title,...body] = entry[lang];
    const label = [entry.date, entry.version && 'v'+entry.version, title].filter(Boolean).join(' · ');
    return '<h2>'+label+'</h2>'+body.join('');
  }).join('').replaceAll('<a href=', '<a class="rule-ref" href=');
  if (updates[0].version!==book.metadata.version) throw Error('Update the changelog for this reader version');
  const ids = new Map(Array.from(edition.matchAll(/<article id="(sf-p-\d+)" [^>]*data-static-page="([^"]+)">/g),
    ([,id,source]) => [source,id]));
  const fallback = html.replace(/href="([^"]+)"/g, (_,href) => {
    const [name, fragment] = href.split('#');
    const id = ids.get(name);
    const target = id + (fragment ? '-a-'+Buffer.from(fragment).toString('hex') : '');
    if (!book.pages[name] || !id || (fragment && !book.pages[name].body.includes('id="'+fragment+'"')) ||
        !edition.includes('id="'+target+'"')) throw Error('Missing changelog destination '+lang+' '+href);
    return 'href="#'+target+'"';
  });
  page.body = replaceOnce(page.body,old,html+(zh ? old : ''));
  const text = html.replace(/<\/(h2|h3|p|li)>/g,'\n').replace(/<[^>]+>/g,'');
  search.text = text+(zh ? search.text : '');
  if (!zh) {
    const home = book.pages['home.htm'];
    home.body = replaceOnce(home.body,'Update notes for the Chinese edition','Recent updates and editorial notes');
  }
  // The English static reader uses a separate summary before its contents.
  const marker = zh ? old : '<section id="sf-en-changelog"><h2>Changelog</h2>'+old;
  const replacement = zh ? fallback+old : '<section id="sf-en-changelog"><h2>Changelog</h2>'+fallback;
  const boundary = edition.indexOf('<script id="rulebook-data"');
  return replaceOnce(edition.slice(0,boundary),marker,replacement)+edition.slice(boundary);
};
