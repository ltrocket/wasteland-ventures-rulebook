'use strict';

// Editorial cross-reference; the original chapters remain authoritative.
// Build the same page and links in both the interactive and static editions.
module.exports = function distractionGuide(edition, book, lang, replaceOnce) {
  const zh = lang === 'zh';
  const url = 'core-distraction.htm', staticId = 'sf-p-9000';
  const title = zh ? '分心机制' : 'Distraction';
  const core = zh ? '核心规则' : 'Core Rules';
  const link = (href, label) => '<a class="rule-ref" href="'+href+'">'+label+'</a>';
  const guide = link(url,title);
  const val = n => '<strong class="rule-risk">'+n+'</strong>';
  const section = (i,text) => '<h3 id="section'+i+'">'+text+'</h3>';
  const labels = zh ? ['分心等级','惩罚怎样执行','持续时间与特殊效果','主动分心行动','对施法的影响','原文依据'] :
    ['Severity','Applying the penalty','Duration and exceptions','Distract action','Spellcasting','Sources'];
  const table = (headers,rows) => '<table><thead><tr>'+headers.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map((row,i)=>'<tr'+(i%2?' class="alt"':'')+'>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const toc = '<div class="toc"><strong>'+(zh?'本页内容':'Contents on this page')+'</strong><ul>'+
    labels.map((x,i)=>'<li>'+link('#section'+i,x)+'</li>').join('')+'</ul></div>';
  const heading = i => section(i,labels[i]);
  const summary = zh ?
    '<p>分心（Distraction）是角色受到干扰时的临时检定惩罚；它与能见度、掩体等属于不同类型。下面归纳原书正文，并非新增规则。</p>'+
    heading(0)+table(['等级','检定目标值','原书举例'],[
      ['轻微分心（Minor）',val('−10'),'移动中的载具、主动分心成功、被连发射击命中'],
      ['中度分心（Medium）',val('−20'),'骑乘狮鹫'],
      ['严重分心（Major）',val('−30'),'附近爆炸、自由落体']
    ])+
    '<p>其他条目中的“轻度/次要分心”“中等分心”“重度分心”等译名对应上面三个等级；部分法术将有明确等级的 Distraction 译作“分神”或“干扰”，也按对应等级处理；普通叙述中的干扰并不自动等于规则上的分心。具体效果仍以该条目的描述为准。</p>'+
    heading(1)+
    '<ol><li>确认这次检定是否受分心影响及其等级。一般战斗变量适用于远程、投掷、近战和徒手攻击；战斗施法的奇术检定也受影响。其他技能检定按其规则与实际干扰由 GM 判断，不是自动对所有属性永久扣值。</li>'+
    '<li>多个分心同时存在时，只取最高的分心惩罚：轻微与中度同时存在，使用 −20 而非 −30。其他类型的修正（如射程、能见度、掩体）另行计算，每种类型也只取最强的惩罚。</li>'+
    '<li>将惩罚从本次检定目标值中扣除，再计算适用的其他加值或惩罚，掷 1d100；一般技能检定掷出不高于修正后目标值即成功，正常大成功、大失败及其他特殊规则仍适用。</li></ol>'+
    '<p><strong>例：枪械技能 60，无其他修正。</strong></p>'+
    table(['分心','目标值','掷出 45'],[
      ['无','60','成功'],['轻微','60 − 10 = 50','成功'],
      ['中度','60 − 20 = 40','失败'],['严重','60 − 30 = 30','失败']
    ])+
    '<p>如果角色同时有轻微、中度分心，并受到独立的射程惩罚 −10，则枪械检定目标值为 60 − 20 − 10 = 30。分心本身不扣除 HP、AP 或疲劳值，不增加武器伤害，也不是把掷骰结果直接减去 10、20 或 30；其他效果明文规定的消耗或伤害另算。</p>'+
    heading(2)+
    '<p>默认持续 2 回合；法术、专长、装备或状态规定不同持续时间、免疫或减免时，以其具体规则为准。持续中的环境干扰还应根据当时的情况判断。分心解除后，不再施加该项修正。原条目中关于回合及次数的限制不变。</p>'+
    '<p>例如：'+link('spells-015.htm','向阳礼赞')+'在第二行动使看到飞行者且感知检定失败的目标分心，法术效能低于 10 为轻微、10–19 为中度、20 及以上为严重，持续 2 回合。若效能为 15，则受影响目标承受 −20，而不是效能值 −15。</p>'+
    heading(3)+
    '<ol><li>消耗 <strong class="stat-ap">4 AP</strong>，描述分散注意力的行动；目标必须能够看到、听到或感受到它。</li>'+
    '<li>GM 根据方法决定检定：例如嘲讽用威吓，舞蹈用魅力；若没有合适的技能或 SPECIAL，则用幸运。</li>'+
    '<li>普通成功：对 GM 确定数量的敌人造成轻微分心（−10）。大成功或良好的分心扮演描述：中度分心（−20）。失败本身不保证施加惩罚；无论是否成功，行动都会引起目标注意。主动分心不直接造成伤害，默认持续 2 回合。</li></ol>'+
    heading(4)+
    '<p>战斗或类似情境中的施法须进行奇术检定，分心修正影响该检定。例如奇术 55，受严重分心时，在没有其他修正的情况下，目标值为 55 − 30 = 25。</p>'+
    '<p>需要多回合施放或维持的法术要求保持专注；若施法过程中受到伤害或分心而被打断，须进行奇术检定维持专注，该反应检定不消耗 AP 或疲劳值。允许在战斗外略过奇术检定的条件仍按'+link('core-071.htm#section11','原法术规则')+'执行。</p>'+
    heading(5)+
    '<ul><li>'+link('core-029.htm','技能检定')+'：《核心规则》原书第 65–66 页，PDF 第 66–67 页。</li>'+
    '<li>'+link('core-052.htm#section15','战斗变量 · 分心')+'：《核心规则》原书第 93–94 页，PDF 第 94–95 页。</li>'+
    '<li>'+link('core-059.htm#section44','战斗技巧 · 主动分心')+'：《核心规则》原书第 107 页，PDF 第 108 页。</li>'+
    '<li>'+link('core-071.htm#section11','法术特性 · 持续时间与专注')+'：《核心规则》原书第 114–115 页，PDF 第 115–116 页。</li>'+
    '<li>'+link('spells-015.htm','向阳礼赞')+'：《魔法法典》原书第 15 页，PDF 第 16 页。</li></ul>' :
    '<p>Distraction is a temporary roll modifier from interfering conditions, distinct from visibility or cover. This guide summarizes the original body rules; it introduces no new mechanics.</p>'+
    heading(0)+table(['Severity','Target-number modifier','Examples from the original'],[
      ['Minor',val('−10'),'A moving vehicle, a successful Distract action, being hit by burst fire'],
      ['Medium (Moderate)',val('−20'),'Riding a griffon'],
      ['Major (Severe)',val('−30'),'A nearby explosion, freefall']
    ])+
    '<p>Minor, Medium and Major are the original three grades. Slight, moderate and severe in other entries refer to the corresponding grades when used as these rule effects.</p>'+
    heading(1)+
    '<ol><li>Determine whether the check is affected and the applicable severity. The combat variables normally modify ranged, thrown, melee and unarmed attacks; Distraction also modifies combat spellcasting Thaumaturgy rolls. Apply it to other skill checks when the rule or GM-determined interference calls for it, not as a permanent reduction to every attribute.</li>'+
    '<li>Use only the strongest simultaneous Distraction penalty: Minor plus Medium is −20, not −30. Other modifier types (range, visibility, cover, etc.) combine separately, using the strongest penalty within each type.</li>'+
    '<li>Subtract the penalty from the target number of this check, apply other relevant modifiers, then roll 1d100. A normal skill roll succeeds at or below the modified target; ordinary critical and other special rules still apply.</li></ol>'+
    '<p><strong>Example: a combat skill of 60 and no other modifiers.</strong></p>'+
    table(['Distraction','Target','Roll of 45'],[
      ['None','60','Success'],['Minor','60 − 10 = 50','Success'],
      ['Medium','60 − 20 = 40','Failure'],['Major','60 − 30 = 30','Failure']
    ])+
    '<p>With simultaneous Minor and Medium Distraction plus a separate −10 range penalty, the target is 60 − 20 − 10 = 30. Distraction itself does not subtract HP, AP or Strain, change weapon damage, or subtract from the dice result. Apply any explicitly specified extra costs or damage separately.</p>'+
    heading(2)+
    '<p>The default duration is 2 turns/rounds in the original text. Follow specific durations, immunity or reductions stated by spells, perks, equipment or conditions. Consider whether an environmental source of interference is still present. When the effect ends, stop applying its modifier. Existing timing and use limits are unchanged.</p>'+
    '<p>For example, '+link('spells-015.htm','Sun Celebration')+' distracts creatures that look at the flier and fail their Perception roll during the second action: below 10 Potency is Minor, 10–19 Medium, 20+ Major, lasting 2 turns. Potency 15 therefore gives −20, not −15.</p>'+
    heading(3)+
    '<ol><li>Spend <strong class="stat-ap">4 AP</strong> and describe the action. Targets must be able to see, hear or feel it.</li>'+
    '<li>The GM selects the skill or SPECIAL appropriate to the method: for example, Intimidation for taunting, Charisma for dancing, or Luck if neither a skill nor another SPECIAL applies.</li>'+
    '<li>Ordinary success gives Minor Distraction (−10) to the number of enemies determined by the GM. A critical success or well-roleplayed description gives Medium Distraction (−20). Failure does not itself guarantee a penalty; regardless of success the action attracts attention. It deals no direct damage and the default duration is 2 rounds.</li></ol>'+
    heading(4)+
    '<p>Combat and similar situations require a Thaumaturgy roll to cast a spell, affected by Distraction. Thaumaturgy 55 with Major Distraction gives target 25 before other modifiers.</p>'+
    '<p>Spells that take multiple turns to cast or maintain require concentration. Damage or Distraction interrupting the caster requires a Thaumaturgy roll to maintain focus; this reaction costs no AP or Strain. Follow the '+link('core-071.htm#section11','original spell rules')+' for situations outside combat where the casting check can be skipped.</p>'+
    heading(5)+
    '<ul><li>'+link('core-029.htm','Skill rolls')+': Core Rules print pp. 65–66, PDF pp. 66–67.</li>'+
    '<li>'+link('core-052.htm#section15','Combat variables · Distraction')+': Core Rules print pp. 93–94, PDF pp. 94–95.</li>'+
    '<li>'+link('core-059.htm#section44','Combat actions · Distract')+': Core Rules print p. 107, PDF p. 108.</li>'+
    '<li>'+link('core-071.htm#section11','Spell characteristics · Concentration')+': Core Rules print pp. 114–115, PDF pp. 115–116.</li>'+
    '<li>'+link('spells-015.htm','Sun Celebration')+': Magic Codex print p. 15, PDF p. 16.</li></ul>';

  const article = /<article id="(sf-p-\d+)" class="sf-page rule-page" data-static-page="([^"]+)">[\s\S]*?<\/article>/g;
  const records = Array.from(edition.matchAll(article));
  const ids = new Map(records.map(r=>[r[2],r[1]]));
  const staticPages = new Map(records.map(r=>[r[2],r[0]]));
  if(book.pages[url] || edition.includes('id="'+staticId+'"')) throw Error('Duplicate distraction guide');
  ids.set(url,staticId);
  const staticHref = (href, owner) => {
    const [file,anchor] = href.split('#');
    const id = ids.get(file||owner);
    if(!id) throw Error('Unknown distraction guide destination '+href);
    return '#'+id+(anchor?'-a-'+Buffer.from(anchor).toString('hex'):'');
  };
  const staticText = (html,owner) => html.replace(/href="([^"]+)"/g,(_,href)=>'href="'+staticHref(href,owner)+'"')
    .replace(/ id="(section\d+)"/g,(_,id)=>' id="'+staticHref('#'+id,owner).slice(1)+'"');
  const utility = book.pages['core-052.htm'].body.match(/^<div class="utility">[\s\S]*?<\/div>/)[0];
  const crumb = book.pages['core-052.htm'].body.match(/<div class="crumb">[\s\S]*?<\/div>/)[0];
  const content = crumb+'<h1>'+title+'</h1>'+toc+summary;
  // Keep the new page adjacent to its parent and original chapter.
  const entries = Object.entries(book.pages);
  const at = entries.findIndex(([key])=>key==='core-052.htm');
  if(at<0) throw Error('Missing combat variables');
  entries.splice(at+1,0,[url,{title,body:utility+content,bodyClass:'rule-page'}]);
  book.pages = Object.fromEntries(entries);
  const pageNav = staticPages.get('core-052.htm').match(/<p class="sf-page-nav">[\s\S]*?<\/p>/)[0];
  const newArticle = '<article id="'+staticId+'" class="sf-page rule-page" data-static-page="'+url+'">'+pageNav+staticText(content,url)+'</article>';
  const findNode = (nodes,wanted) => {
    for(const node of nodes){if(node.url===wanted)return node;const found=findNode(node.children||[],wanted);if(found)return found;}
  };
  const parent = findNode(book.navigation,'core-051.htm');
  if(!parent || parent.children[0]?.url!=='core-052.htm')throw Error('Unexpected combat data tree');
  parent.children.splice(1,0,{title,url,children:[]});
  const parentPage = book.pages['core-051.htm'];
  const navItem = '<li>'+guide+'</li>';
  const childMarker = /<li><a class="rule-ref" href="core-052.htm">[^<]+<\/a><\/li>/;
  const marker = parentPage.body.match(childMarker)?.[0];
  if(!marker)throw Error('Missing combat data list');
  parentPage.body = replaceOnce(parentPage.body,marker,marker+navItem);
  staticPages.set('core-051.htm',replaceOnce(staticPages.get('core-051.htm'),staticText(marker,'core-051.htm'),staticText(marker+navItem,'core-051.htm')));

  const plain = html => html.replace(/<\/(?:p|h\d|li|tr|td|th)>/g,'\n').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&');
  // Place the reference first among equally ranked full-text hits; a title
  // search for 分心 or Distraction also uses the existing title ranking.
  book.searchData.unshift({title,book:core,url,text:plain(summary)+(zh?
    '\n检索别名：分散注意力、分神、分星、Distract、Distraction、轻度分心、次要分心、中等分心、重度分心。':
    '\nSearch aliases: Distract, distraction penalty.')});

  // Add direct guidance at the original definition and action headings.
  for(const [file,sectionId] of [['core-052.htm','section15'],['core-059.htm','section44']]){
    const page = book.pages[file];
    const h = page.body.match(new RegExp('<h3 id="'+sectionId+'">[^<]+<\\/h3>'))?.[0];
    if(!h)throw Error('Missing distraction heading '+file);
    const more = '<p>'+link(url,zh?'查看分心等级、惩罚与执行示例':'See Distraction grades, penalties and examples')+'</p>';
    page.body=replaceOnce(page.body,h,h+more);
    const sh=staticText(h,file);
    staticPages.set(file,replaceOnce(staticPages.get(file),sh,sh+staticText(more,file)));
  }
  // Link the first relevant occurrence in every applicable rule/spell/perk
  // page. Preserve the exact wording and do not nest links or index new
  // cross-reference text as another search hit. Include specific alternate
  // Chinese terms found in the existing spell text.
  const primary = zh ? /(?:轻微|轻度|次要|中度|中等|严重|重度)(?:的)?(?:分心|分神)|轻微干扰/ : /\b(?:minor|slight|medium|moderate|major|severe) distraction\b/i;
  const general = zh ? /分心|分散注意力|分神/ : /\bdistract(?:s|ed|ing|ion|ions)?\b/i;
  function inline(html,href,pattern){
    const h1 = html.indexOf('</h1>');
    if(h1<0)return [html,false];
    const start = h1+5, head=html.slice(0,start), parts=html.slice(start).split(/(<[^>]+>)/);
    let anchorDepth=0,headingDepth=0;
    for(let i=0;i<parts.length;i++){
      const token=parts[i];
      if(token.startsWith('<')){
        if(/^<a\b/i.test(token))anchorDepth++;
        else if(/^<\/a\b/i.test(token))anchorDepth--;
        if(/^<h[1-6]\b/i.test(token))headingDepth++;
        else if(/^<\/h[1-6]\b/i.test(token))headingDepth--;
      }else if(!anchorDepth&&!headingDepth&&pattern.test(token)){
        parts[i]=token.replace(pattern,word=>link(href,word));
        return [head+parts.join(''),true];
      }
    }
    return [html,false];
  }
  const skip=new Set([url,'changelog.htm','core-051.htm','core-052.htm','core-059.htm']);
  let count=0;
  for(const row of book.searchData){
    const file=row.url;
    if(skip.has(file)||! /^(core|spells|perks|equipment|bestiary|races)-/.test(file))continue;
    if(!general.test(row.text)&&!primary.test(row.text))continue;
    const page=book.pages[file], old=staticPages.get(file);
    if(!page||!old)continue;
    // Prefer a named grade over a generic mention; fall back to the first
    // visible term. Only link once per page to keep the reading unobtrusive.
    for(const pattern of [primary,general]){
      const [body,ok]=inline(page.body,url,pattern);
      if(!ok)continue;
      const [staticBody,staticOk]=inline(old,'#'+staticId,pattern);
      if(!staticOk)throw Error('Missing static distraction link '+file);
      page.body=body;staticPages.set(file,staticBody);count++;break;
    }
  }
  // Category tree and flat index contain the same entry twice.
  const boundary=edition.indexOf('<article id="sf-p-');
  const oldLink='<li><a href="#'+ids.get('core-052.htm')+'">'+book.pages['core-052.htm'].title+'</a></li>';
  const newLink='<li><a href="#'+staticId+'">'+title+'</a></li>';
  const before=edition.slice(0,boundary);
  if(before.split(oldLink).length!==3)throw Error('Unexpected static combat navigation');
  edition=before.replaceAll(oldLink,oldLink+newLink)+edition.slice(boundary);
  edition=edition.replace(article,(_,id,file)=>staticPages.get(file)+(file==='core-052.htm'?newArticle:''));
  console.log(lang+' distraction guide: '+count+' cross-linked entries');
  return edition;
};
