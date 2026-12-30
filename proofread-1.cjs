'use strict';

// The base bundle holds separate HTML, search and no-script editions.
// Apply the approved readings before building either online or offline output.
// Fail on a changed source instead of guessing which occurrence to edit.
module.exports = function proofread(edition, book, lang) {
  const pages = book.pages;
  const search = new Map(book.searchData.map(s => [s.url, s]));
  const article = /<article id="(sf-p-\d+)" class="sf-page rule-page" data-static-page="([^"]+)">[\s\S]*?<\/article>/g;
  const ids = new Map();
  const fallback = new Map();
  for (const [raw, id, url] of edition.matchAll(article)) {
    ids.set(url, id);
    fallback.set(url, raw);
  }
  const plain = s => s.replace(/<[^>]*>/g, '').replaceAll('&gt;', '>');
  const anchor = (page, id) => '#'+ids.get(page)+(id ? '-a-'+Buffer.from(id).toString('hex') : '');
  const staticText = (s, page) => s.replace(/href="([^"]+)"/g, (_,href) => {
    const [url,id] = href.split('#');
    if (!ids.has(url || page)) throw Error('Unknown link '+href);
    return 'href="'+anchor(url || page,id)+'"';
  }).replace(/ id="(block\d+)"/g, (_,id) => ' id="'+anchor(page,id).slice(1)+'"');
  function sub(text, from, to, n, label) {
    const parts = text.split(from);
    if (!from || parts.length !== n+1) throw Error(label+' expected '+n+', got '+(parts.length-1)+' for '+from);
    return parts.join(to);
  }
  function markup(code, page, from, to, count = 1) {
    const name = code+' '+page;
    pages[page].body = sub(pages[page].body, from, to, count, name);
    fallback.set(page, sub(fallback.get(page), staticText(from,page), staticText(to,page), count, name+' static'));
  }
  function edit(code, page, from, to, count = 1) {
    markup(code, page, from, to, count);
    const row = search.get(page);
    row.text = sub(row.text, plain(from), plain(to), count, code+' '+page+' search');
  }
  function title(code, page, before, after, expectedLinks) {
    const was = plain(before), now = plain(after);
    markup(code,page,'<h1>'+before+'</h1>','<h1>'+after+'</h1>');
    for (const row of [pages[page],search.get(page)]) row.title=sub(row.title,was,now,1,code);
    function visit(nodes) {
      for (const node of nodes) {
        if (node.url===page) node.title=sub(node.title,was,now,1,code);
        if (node.children) visit(node.children);
      }
    }
    visit(book.navigation);
    // Update only links pointing at this spell or chapter, never a homonym.
    const link = label => 'href="'+page+'">'+label+'</a>';
    let count = 0;
    for (const [url, data] of Object.entries(pages)) {
      if (!data.body.includes(link(before))) continue;
      markup(code,url,link(before),link(after));
      count++;
    }
    if (count!==expectedLinks) throw Error(code+' '+page+' unexpected links: '+count);
    // The category tree and flat index precede the static articles.
    const nav = label => 'href="'+anchor(page)+'">'+label+'</a>';
    const start = edition.indexOf('<article id="sf-p-');
    edition = sub(edition.slice(0,start),nav(was),nav(now),2,code+' static navigation')+edition.slice(start);
  }
  function note(code, page, next, findLine, text, source) {
    const marker = next ? '<a id="'+next+'"></a>' : '<div class="source">';
    const html = '<p class="note" data-review="'+code+'"><strong>编校注</strong>　'+text+'（'+source+'）</p>';
    markup(code, page, marker, html+marker);
    const row = search.get(page);
    const lines = row.text.split('\n');
    const match = lines.filter(line=>line.includes(findLine));
    if (match.length!==1) throw Error(code+' missing or ambiguous search context');
    lines.splice(lines.indexOf(match[0])+1,0,plain(html));
    row.text=lines.join('\n');
  }
  const strong = (css, s) => '<strong class="'+css+'">'+s+'</strong>';
  const val = s => strong('rule-value',s);
  const risk = s => strong('rule-risk',s);
  const when = s => strong('rule-condition',s);
  const fatigue = strong('stat-fatigue','疲劳值');
  const hp = s => strong('stat-hp',s);
  const gm = '游戏主持人（'+strong('stat-role','GM')+'）';
  const ref = (page,s) => '<a class="rule-ref" href="'+page+'">'+s+'</a>';
  if (lang==='zh') {
    edit('C03','core-011.htm','广而不精和一招鲜特质','「广泛涉猎」和「一招鲜」两项特质');
    title('C04','core-025.htm','提升韧性与空中机动','提升疲劳值与空中机动',4);
    edit('C05','core-029.htm','劳损点数',fatigue);
    edit('C05','core-029.htm','劳损',fatigue,3);
    edit('C06','core-030.htm','劳损消耗由施法者共同分担。','两名施法者共同分担'+fatigue+'消耗。');
    edit('C07','core-026.htm','废土创业中有大量的专长可供选择。','《废土冒险》中有许多专长可供选择。');
    edit('C08','core-026.htm','有些专长拥有等级。这意味着该专长可以多次获取。通常，这些额外的等级可以'+when('在获得该专长后的任意等级时')+'获取。',
      '部分专长分为多阶，可以重复选取。通常，你'+when('在获得该专长后的任意等级')+'都可以继续选取它。');
    edit('C09','core-011.htm','通用守秘人','游戏主持人');
    edit('C10','core-029.htm','通用主持者',gm);
    edit('C11','core-030.htm','游戏管理员','游戏主持人');
    edit('C12','core-031.htm','成功判定值','成功度',5);
    edit('C14','core-033.htm','首先应用任何数值惩罚，其次应用任何除法品质。','先应用固定数值的惩罚，再应用需要做除法的修正。');
    edit('C15','core-032.htm','暴击成功','大成功',4);
    edit('C15','core-032.htm','暴击失败','大失败');
    edit('C16','core-029.htm','严重失败率','大失败率');
    edit('C16','core-029.htm','严重成功率','大成功率');
    edit('C17','core-042.htm','「性魅力」特质','「性感魅力」特质');
    edit('C19','core-042.htm','一段时间后，'+strong('stat-role','NPC')+' 倾向会稳定在一个等级的提升或降低，具体取决于暴击结果。',
      '过一段时间，最初两级的变化会回落到一级。与检定前相比，大成功最终提高一级，大失败最终降低一级。');
    // Keep the ordinary phrase 更积极的倾向. Only the disposition metric is renamed.
    const npc = strong('stat-role','NPC');
    edit('C18','core-042.htm',npc+'倾向',npc+' 态度');
    edit('C18','core-042.htm',npc+' 倾向',npc+' 态度',4);
    for (const phrase of ['的倾向。如果队伍','倾向可以通过','交涉来改变倾向','将倾向降低','倾向便会改变','倾向等级']) {
      edit('C18','core-042.htm',phrase,phrase.replace('倾向','态度'));
    }
    edit('C18','core-042.htm','好感度','态度',7);
    edit('C20','core-046.htm','岩基食性','岩石饮食');

    const traits='races-018.htm';
    edit('D01',traits,when('当处于海马形态时')+'，狮鹫免疫溺水',when('处于海马形态时')+'，骏鹰免疫溺水');
    edit('D02',traits,'不再需要投掷理智检定。在你恢复或重新找到重心时，你当前的理智计数器也会降低两点。',
      '不再需要为此进行疯狂检定。此时，你当前的疯狂值也降低 '+val('2 点')+'。');
    edit('D03','races-008.htm','它们的毒素抗性提升'+val('15 点')+'，辐射抗性提升'+val('10 点')+'。',
      '它们的毒素抗性提高至 '+val('15')+'，辐射抗性提高至 '+val('10')+'。');
    edit('D04',traits,'自你记事起，你便不像你的同类那样拥有分蹄','自你记事起，你就长着分蹄，这一点与同伴不同');
    edit('D05',traits,'骏鹰的种族能力「鸟脑」','骏鹰的种族能力「笨鸟先飞」');
    edit('D06','races-012.htm','与空马、狮鹫、海马狮鹫和蝠马不同','与飞马、狮鹫、骏鹰和蝠马不同');
    edit('D07','races-006.htm','野牛可以重复使用同一医疗物品两次，但医生包和急救包除外。','野牛可将同一件医疗物品使用两次，医生包和急救包除外。');
    edit('D08','races-024.htm','妖术检定','奇术检定');
    edit('D08','races-024.htm','如果没有合适的，则使用妖术','如果没有合适的，则使用奇术');
    edit('D09',traits,'交易、交涉或胁迫','交易、交涉或威吓');
    edit('D10',traits,'胁迫技能、巧手和潜行','威吓技能、巧手和潜行');
    edit('D11',traits,'胁迫技能下降'+val('10 点'),'威吓技能下降 '+val('10 点'));
    edit('D12',traits,'胁迫技能受到'+risk('-10')+' 惩罚','威吓技能受到 '+risk('−10')+' 惩罚');

    const unicorn = 'core-074.htm', alchemy = 'core-076.htm';
    const learning = '每自学 '+val('8 小时')+'进行一次检定，'+when('至少成功两次')+'才能';
    edit('E03','core-077.htm','若遭遇重度失败，此几率将翻倍。','若检定大失败，此几率翻倍。');
    edit('E04','core-073.htm','角色每'+val('8 小时')+'自学'+when('需要至少两次成功的检定'),'角色'+learning+'学会');
    edit('E05',unicorn,when('当通过自行实验学习已掌握的升华法术时')+'，角色每次自学'+val('8 小时')+when('需要至少两次成功检定')+'。',
      when('通过自行实验来升华已掌握的法术时')+'，'+learning+'掌握升华版本。');
    edit('E06',alchemy,'角色每自学'+val('8 小时')+when('需要至少两次成功的检定'),'角色'+learning+'学会');
    edit('E07',alchemy,'大失败则会使酿造时间增加三倍','大失败时，酿造总耗时为原定时间的 3 倍');
    edit('E08',alchemy,'大失败则会使配方中列出的制作时间增加三倍','大失败时，制作总耗时为配方所列时间的 3 倍');
    edit('E09',alchemy,'奇术或求生检定','奇术或生存检定');
    edit('E10',alchemy,'巫术或生存检定','奇术或生存检定');
    edit('E11','spells-198.htm','在战斗之外，该法术可以用来降低'+val('1 点')+'你的疯狂值，最低降至0。',
      '在战斗之外，此法术可使一名目标的疯狂值降低 '+val('1 点')+'，最低降至 0。');
    edit('E15','spells-011.htm','妖术','奇术');
    edit('E16','spells-079.htm','魔术学','奇术');
    edit('E17','spells-103.htm','此法术可用反制法术破解。','可用「应急措施」（Failsafe）破解「海市蜃楼」。');
    edit('E18',unicorn,'故障安全','应急措施（Failsafe）');
    const nature = s => '自然之魂 ['+strong('stat-end',s)+']';
    title('E19','spells-168.htm',nature('体质'),nature('耐力'),9);
    for (const [page, name, previous, links] of [['spells-117.htm','Restoration','再生术',3],['spells-141.htm','Remake','相位',4]]) {
      const label = '复原术（'+name+'）';
      title('E20',page,'复原术',label,links);
      const row=search.get(unicorn);
      row.text=sub(row.text,previous+'\n复原术',previous+'\n'+label,1,'E20 '+name);
    }

    edit('F01','perks-3983c87990-c2d3a869ee.htm','每升一级，你的毒素和辐射抗性获得'+val('+5')+'加值。','此专长每获得一阶，毒素抗性和辐射抗性各提高 '+val('5 点')+'。');
    edit('F02','perks-3983c87990-75f6c0e648.htm','每级'+hp('+2 HP')+'标记。','此专长每获得一阶，增加 '+hp('2 枚 HP')+' 标记。');
    const food = ref('equipment-0129e9b2dd.htm','新鲜食物');
    for (const [id, page] of [['F03','perks-b919820ffa-8dcf3d88e1.htm'],['F04','perks-9aaf4886f3-38a783f3aa.htm']]) {
      edit(id,page,'每升一级，'+food+'和新鲜餐食额外恢复'+hp('+1 HP')+'。','此专长每获得一阶，食用'+food+'或新鲜餐食时额外恢复 '+hp('1 HP')+'。');
    }
    edit('F05','perks-c68932a1f9-865ce75239.htm','此专长的额外等级将消耗降低为'+risk('-2')+'。',
      '取得本专长的第二阶后，法术的'+fatigue+'消耗改为减少 '+val('2 点')+'，最低为 '+val('1 点')+'。');
    const leader='perks-dc337eb68d-3d5e9fe56f.htm';
    const stat = gap => ref('core-007.htm',strong('stat-special','SPECIAL')+gap+'属性');
    edit('F06',leader,'为你'+val('20米')+'内的盟友选择的一项'+stat('')+'提供额外的'+val('+1')+'加成',
      '由你选择一项 '+stat(' ')+'。你周围 '+val('20 米')+'内的盟友在该属性上额外获得 '+val('+1')+'。');
    edit('F06',leader,'除了给予盟友领袖的效果外，你还可以为他们选择的一项'+stat('')+'提供'+val('+1')+'的加成。',
      '除了领袖的效果外，你还可以选择一项 '+stat(' ')+'，让这些盟友在该属性上获得 '+val('+1')+'。');
    edit('F07','perks-ecf73cd211-ea04be6609.htm','该技能获得'+val('+10')+'加值。','附身灵体为这项技能提供的加值改为 '+val('+10')+'。',2);
    edit('F08','perks-4f0ae3c4c4-3d3969b4f3.htm','你获得了斑马的炼金术列表，并且可以用医疗代替生存在制作配方。',
      '你可以使用斑马的炼金术配方。按这些配方制作物品时，可以用医疗技能代替生存技能。');
    const minds='perks-9aaf4886f3-0db6c54e00.htm';
    const test = or => strong('stat-int','智力')+or+strong('stat-per','感知')+when('检定失败时');
    const reroll = test('或')+'，可以重掷，重掷时承受 '+risk('−2')+' 惩罚。';
    edit('F09',minds,test('或')+'，可以'+risk('-2')+'惩罚重掷',reroll);
    edit('F09',minds,when('在')+test(when('或'))+'，你可以'+risk('-2')+'惩罚再次检定。',reroll);
    edit('F10','perks-432bf4062f-260085a3a7.htm','恭喜，你在大多数马都活不下来的 ordeal 中幸存了下来！','恭喜，你挺过了这场大多数小马都没能熬过的劫难！');

    const loot='bestiary-002.htm';
    edit('G01',loot,'一次'+val('100 点')+'检定甚至可能是事实不符的。','如果掷出 '+val('100')+'，角色回忆起的信息甚至可能与事实不符。');
    edit('G02',loot,'拥有我的死敌专长的角色，在面对他们偏好的生物时将永远知晓。','拥有「我的这个敌人…」专长的角色，总能认出眼前的生物是否属于该专长选定的类型。');
    edit('G03',loot,'这些例外是指角色可获得的特定物品数量翻倍，以及有几率在可搜刮角色身上的物品。',
      '这两种例外分别是尝试让特定物品的获取数量翻倍，以及确定目标身上是否有某件按概率出现的物品。');

    // Append notes outside the rule blocks and tables. Leave every ruling intact.
    note('Q01','core-008.htm','block57','防御毒素或辐射分别需要','原书首句的对应顺序与下文例子不一致。下文示例用辐射抗性抵抗辐射。','英文原版《核心规则》第 26 页，PDF 第 27 页');
    note('Q02','core-045.htm','block6','危急 >48','表 6.2 的严重档写作 &gt;32，但原书示例把正好 32 小时算入该档。','英文原版《核心规则》第 89 页，PDF 第 90 页');
    note('Q03','core-045.htm','block4','必须睡满十小时','原书概述提到清醒 32 小时以上的角色需要睡 10 小时。按每睡 1 小时抵消 4 小时清醒时间计算，后面恰好清醒 32 小时的例子算出 8 小时。','英文原版《核心规则》第 89–90 页，PDF 第 90–91 页');
    note('Q04','core-046.htm','block8','同时额外进食食物和饮水','原书正文写的是额外补充两者，示例末句又说食物和饮水都可以。是否必须同时补充，原文未说清楚。','英文原版《核心规则》第 90 页，PDF 第 91 页');
    note('Q05','perks-ecf73cd211-218c4d4db9.htm',null,'第二级时，你将区域扩大为小型溅射区域','原版专长表的加成栏列出奇术或交易，描述栏只提奇术。两栏关于 +10 加值适用于哪些检定的表述不一致。','英文原版 Core Perks，Master Medium，PDF 第 43 页');
  } else if (lang==='en') {
    const past='core-010.htm';
    edit('H01',past,'Players can choose when to activate their traits, but only one trait can be activated'+risk('per game session')+'。',
      'Players choose when they want to activate one of their quirks, but '+risk('only one Quirk can be activated per session')+'.');
    edit('H02',past,'Deep pocket:'+val('once per turn')+', you can'+val('None')+strong('stat-ap','AP')+val('consumption')+'use "'+ref('core-061.htm#section0','Items used')+'" action.',
      'Deep pocket: '+val('Once per session')+', you can utilize '+ref('core-061.htm#section0','Use Item')+' -action without '+strong('stat-ap','AP')+' cost.');
    edit('H13',past,'Daisy Pie','Dashite',2);
    edit('H14',past,'Master','Mage');
    edit('H15',past,'Restores 1d4 points of'+hp('hit points')+'。',val('Once per session')+', heal '+hp('1d4 HP')+' for one character without a check.');
    edit('H16',past,'except paralysis','except Crippled');
    edit('H17',past,'may'+val('attempt to re-roll a failed diplomacy, trade, or')+strong('stat-cha','Charisma')+val('check')+'for',
      'may '+val('attempt to re-roll a Diplomacy, Barter or')+' '+strong('stat-cha','CHA')+' '+val('check')+' for');
  }
  // Each entry identifies the original English PDF page (cover = 1), the
  // reviewed wording and its replacement. Never blanket-replace a pronoun.
  if (lang==='zh') {
    for (const [url, rows] of Object.entries(require('./zh-readings.json'))) {
      for (const [pdf,from,to,count] of rows) edit('PDF '+pdf,url,from,to,count);
    }
  }
  // Markup and search text have different boundaries in tables and styled runs.
  if (lang==='zh') {
    for (const [url,[,source,location,changes]] of Object.entries(require('./review-107.json'))) {
      const label = source+' '+location+' '+url;
      for (const [from,to,count,searchOnly] of changes) {
        if (searchOnly===undefined) edit(label,url,from,to,count);
        else if (!searchOnly) markup(label,url,from,to,count);
        else {
          const row=search.get(url);
          row.text=sub(row.text,from,to,count,label+' search');
        }
      }
    }
  }
  // Sun Celebration: Core Rules print p. 118 / PDF p. 119,
  // Magic Codex print p. 15 / PDF p. 16. Keep the existing page URL.
  if (lang==='zh') {
    title('Sun Celebration','spells-015.htm','颂日庆典','向阳礼赞',4);
    const row=search.get('core-073.htm');
    row.text=sub(row.text,'颂日庆典','向阳礼赞',1,'Sun Celebration core search');
    markup('Sun Celebration','spells-015.htm','颂日庆典 · 第一行动：清云区域','向阳礼赞 · 第一行动：清云区域');
  }
  // The English body rules take precedence over the old quick-reference sheet.
  for (const [url,from,to,searchFrom,searchTo] of require('./quick-reference-107.json')[lang]) {
    markup('Quick reference',url,from,to);
    const row=search.get(url);
    row.text=sub(row.text,searchFrom,searchTo,1,'Quick reference '+url+' search');
  }
  return edition.replace(article, (_,id,url) => fallback.get(url));
};
