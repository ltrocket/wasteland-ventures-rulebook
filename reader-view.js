// Runs inside the edition closure. All node creation uses the owning document.
const readerView = (() => {
  const en = document.documentElement.lang.startsWith('en');
  const tr = (zh,english) => en ? english : zh;
  const head=$('reader-masthead'), toolbar=$('toolbar'), slot=$('desktop-search-slot');
  const input=$('top-query'), form=$('top-search'), nav=$('sidebar-toggle');
  const names = new Map(book.navigation.map(node=>[node.url,node]));
  const art = {
    book:'M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1ZM12 6v14',
    spell:'M11 3q.5 8 8 9-7.5 1-8 9-.5-8-8-9 7.5-1 8-9ZM19 2v6M16 5h6',
    beast:'M6 13q-5 7 2 7 4-2 8 0 7 0 2-7-6-7-12 0ZM3.5 7a1.6 2 0 1 0 .1 0M9 3a1.6 2.3 0 1 0 .1 0M15 3a1.6 2.3 0 1 0 .1 0M20.5 7a1.6 2 0 1 0 .1 0',
    races:'M2 20v-2q0-5 7-5t7 5v2M17 13q5 .8 5 6M9 4a3.3 3.3 0 1 0 .1 0M16 4q6 3 0 6',
    star:'M12 2 15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z',
    box:'M12 2 22 7v10l-10 5-10-5V7ZM2 7l10 5 10-5M12 12v10M7 4.5l10 5v4',
    edit:'M14 4H5v16h14v-9M20 2l2 2-10 10-3 1 1-3Z',
    clock:'M3 10a9 9 0 1 1 1 7M3 5v5h5M12 7v5l3 2',
    color:'M21 12a9 9 0 1 0-9 9q3 0 2-3t3-3q4 0 4-3ZM7 10h.5M10 7h.5M15 7h.5M17 10h.5',
    menu:'M3 4h18v16H3ZM9 4v16M5.5 8H6M5.5 12H6',
    back:'M8 6 3 11l5 5M3 11h11q7 0 7 7',
    forward:'M16 6l5 5-5 5M21 11H10q-7 0-7 7',
    home:'M2 11 12 3l10 8M5 9v12h5v-7h4v7h5V9',
    close:'M6 6l12 12M18 6 6 18',
    fold:'M6 4l6 5 6-5M6 20l6-5 6 5',
    download:'M12 3v12M7 10l5 5 5-5M4 15v5h16v-5',
    copy:'M8 8h12v13H8ZM15 5V3H4v13h1',
    person:'M4 21v-2a7 6 0 0 1 14 0v2M11 3a4 4 0 1 0 .1 0M20 5v6M17 8h6',
    dice:'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3ZM8 8h.1M8 16h.1M16 8h.1M16 16h.1M12 12h.1',
    trait:'M12 2 20 5v6q0 6-8 11-8-5-8-11V5ZM8 11l3 3 5-6',
    top:'M4 5h16M5 15l7-6 7 6M12 9v12',
    grid:'M12 2 21 7v10l-9 5-9-5V7ZM12 8l4 2v4l-4 2-4-2v-4Z',
    more:'M6 9l6 6 6-6'
  };
  function node(doc,tag,cls,text){
    const el=doc.createElement(tag);
    if(cls)el.className=cls;
    if(text)el.textContent=text;
    return el;
  }
  function icon(doc,name){
    const ns='http://www.w3.org/2000/svg', svg=doc.createElementNS(ns,'svg'), path=doc.createElementNS(ns,'path');
    svg.setAttribute('class','rv-icon');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    path.setAttribute('d',art[name]);svg.append(path);
    return svg;
  }
  function button(doc,cls,title,name){
    const el=node(doc,'button',cls);
    el.type='button';el.title=title;el.setAttribute('aria-label',title);
    if(name)el.append(icon(doc,name));
    return el;
  }
  function link(doc,url,text){
    const el=node(doc,'a','',text);el.setAttribute('href',url);return el;
  }
  const navIcons={'sidebar-toggle':'menu',back:'back',forward:'forward',home:'home'};
  for(const [id,name] of Object.entries(navIcons)){
    const el=$(id), label=node(document,'span','',el.textContent);
    if(!el.title)el.title=el.getAttribute('aria-label');
    el.setAttribute('aria-label',el.title);
    el.replaceChildren(icon(document,name),label);
  }
  // Desktop history shares the search bar's row. Compact layouts keep it in thumb reach.
  const treeHeading=document.querySelector('.sidebar-heading');
  if(en)treeHeading.querySelector('strong').textContent='Contents';
  const collapse=button(document,'rv-collapse',tr('收起全部目录','Collapse all sections'),'fold');
  collapse.append(node(document,'span','',tr('收起全部','Collapse all')));
  treeHeading.querySelector('span').replaceWith(collapse);
  treeHeading.append(node(document,'small','rv-tree-hint',tr('单击切换页面，双击展开或收起目录','Tap to open. Double-tap to expand or collapse.')));
  collapse.onclick=()=>{
    cancelBranchTap();
    for(const item of $('tree').querySelectorAll('li[aria-expanded="true"]'))toggleItem(item,false);
    $('sidebar').scrollTop=0;
    const links=visibleTreeLinks();
    for(const a of treeLinks.values())a.tabIndex=a===links[0]?0:-1;
  };
  const sectionIcons=['book','spell','beast','races','star','box','edit','clock','color'];
  const rootItems=Array.from($('tree').children);
  rootItems.forEach((item,i)=>{
    const row=item.firstElementChild;
    row.querySelector('.tree-link').prepend(icon(document,sectionIcons[i]||'book'));
    if(i===6)item.classList.add('rv-separator');
  });
  let folded=stored('contents-hidden','0')==='1';
  function adapt(compact){
    if(compact && toolbar.parentNode===head)head.after(toolbar);
    if(!compact && toolbar.parentNode!==head)head.insertBefore(toolbar,slot);
    document.body.classList.toggle('rv-folded',!compact&&folded);
    input.placeholder=innerWidth<636?tr('搜索全书…','Search rules…'):tr('搜索规则、专长、法术…','Search rules, perks, spells…');
    if(!compact)nav.setAttribute('aria-expanded',String(!folded));
  }
  function toggleTree(){
    if(small()){sidebar(!document.body.classList.contains('sidebar-open'));return;}
    folded=!folded;remember('contents-hidden',folded?'1':'0');adapt(false);
    if(!folded)selectTree(current.url);
  }
  function closeTreeOnLeaf(url){
    // Both collapsed and expanded sections have aria-expanded. Leave the
    // drawer untouched on a section tap to preserve its focus and scroll.
    const item=treeItems.get(url)||treeItems.get(url.split('#')[0]);
    if(small() && item?.hasAttribute('aria-expanded'))return;
    sidebar(false);
  }
  // Read the previous presets once. Other rulebook sites share this origin.
  const sizeKey='rulebook-site-scale', minSize=80, maxSize=150;
  const previous=Number(stored('reading-scale','100'));
  const saved=Number(stored(sizeKey,[112,125].includes(previous)?previous:100));
  let scale=Number.isInteger(saved)&&saved>=minSize&&saved<=maxSize?saved:100;
  const sizeTitle=tr('全站字号','Text size');
  const sizes=[];
  function setType(doc){
    doc?.documentElement?.style.setProperty('--rv-font-size',scale+'%');
  }
  function syncSize(){
    setType(document);
    for(const {range,out,minus,plus} of sizes){
      range.value=scale;
      range.setAttribute('aria-valuetext',scale+'%');
      out.value=scale+'%';
      minus.disabled=scale===minSize;
      plus.disabled=scale===maxSize;
    }
  }
  function changeSize(value){
    const next=Math.min(maxSize,Math.max(minSize,value));
    if(next===scale)return;
    const doc=frame.contentDocument,win=frame.contentWindow;
    const reference=win?.scrollY && doc?.elementFromPoint(win.innerWidth*.42,Math.min(100,win.innerHeight/3))?.closest('p,h1,h2,h3,li,tr,.rv-term');
    const top=reference && reference.getBoundingClientRect().top;
    scale=next;
    remember(sizeKey,String(scale));
    syncSize();setType(doc);fitTables?.();
    if(reference)win.scrollBy(0,reference.getBoundingClientRect().top-top);
  }
  function sizeControls(){
    const box=node(document,'div','rv-type');
    box.setAttribute('role','group');box.setAttribute('aria-label',sizeTitle);
    const caption=node(document,'div','rv-size-caption');
    const out=node(document,'output');
    const reset=button(document,'rv-reset',tr('恢复默认字号','Reset text size'));
    reset.textContent=tr('重置','Reset');
    reset.onclick=()=>changeSize(100);
    caption.append(node(document,'strong','',sizeTitle),out,reset);
    const controls=node(document,'div','rv-size-controls');
    const minus=button(document,'',tr('减小字号','Decrease text size'));
    const plus=button(document,'',tr('增大字号','Increase text size'));
    minus.textContent='−';plus.textContent='+';
    minus.onclick=()=>changeSize(scale-5);plus.onclick=()=>changeSize(scale+5);
    const range=node(document,'input');
    range.type='range';range.min=minSize;range.max=maxSize;range.step=1;
    range.setAttribute('aria-label',sizeTitle);
    range.oninput=()=>changeSize(range.valueAsNumber);
    sizes.push({range,out,minus,plus});
    controls.append(minus,range,plus);
    box.append(caption,controls);
    return box;
  }
  const quickSize=node(document,'details','rv-size-menu');
  const sizeToggle=node(document,'summary','','Aa');
  sizeToggle.title=sizeTitle;sizeToggle.setAttribute('aria-label',sizeTitle);
  quickSize.append(sizeToggle,sizeControls());
  $('settings-toggle').before(quickSize);
  $('theme-choices').after(sizeControls());
  syncSize();
  function dismissSize(event){
    if(quickSize.open&&!quickSize.contains(event.target))quickSize.open=false;
  }
  document.addEventListener('pointerdown',dismissSize,true);
  document.addEventListener('focusin',dismissSize);
  quickSize.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&quickSize.open){
      event.stopPropagation();quickSize.open=false;sizeToggle.focus();
    }
  });
  const shortcut=node(document,'kbd','rv-key',/Mac/.test(navigator.platform)?'⌘ K':'Ctrl K');
  shortcut.setAttribute('aria-hidden','true');form.append(shortcut);
  const panel=node(document,'section','rv-results');
  panel.id='rule-matches';panel.hidden=true;panel.setAttribute('aria-label',tr('搜索结果','Search results'));
  const filters=node(document,'div','rv-filters');
  const total=node(document,'span','rv-count');total.setAttribute('role','status');
  const scope=node(document,'select','rv-scope');scope.setAttribute('aria-label',tr('限定搜索范围','Filter by book'));
  const close=button(document,'rv-close',tr('关闭搜索结果','Close results'),'close');
  const list=node(document,'div','rv-hits');
  filters.append(total,scope,close);panel.append(filters,list);slot.append(panel);
  input.setAttribute('aria-controls',panel.id);
  input.setAttribute('aria-expanded','false');
  let timer, revision=0, indexed, matches=[], keys=[], lastQuery='', lastScroll=0, visible=0, picked, fitTables;
  function hide(){
    clearTimeout(timer);revision++;
    if(!panel.hidden)lastScroll=list.scrollTop;
    panel.hidden=true;input.setAttribute('aria-expanded','false');
  }
  function show(){
    sidebar(false);panel.hidden=false;input.setAttribute('aria-expanded','true');
    sizeResults();
  }
  function sizeResults(){
    if(panel.hidden||!panel.isConnected)return;
    const viewport=window.visualViewport;
    const bottom=viewport?viewport.height+viewport.offsetTop:innerHeight;
    panel.style.setProperty('--rv-available',Math.max(118,bottom-panel.getBoundingClientRect().top-14)+'px');
  }
  window.visualViewport?.addEventListener('resize',sizeResults);
  function begin(entry){
    hide();fitTables=null;
    if(entry.query)input.value=entry.query;
    if(picked && picked.file!==entry.url.split('#')[0])picked=null;
  }
  function snippet(el,source){
    const flat=source.replace(/^([^\n]{2,36})\n+\1(?=\s|[（(])/gm,'$1').replace(/\s+/g,' ').trim(), low=flat.toLowerCase();
    const hits=keys.map(k=>low.indexOf(k)).filter(at=>at>=0);
    const start=Math.max(0,(hits.length?Math.min(...hits):0)-(en?38:16));
    const end=Math.min(flat.length,start+(en?155:72));
    if(start>0)el.append('…');
    let pos=start;
    while(pos<end){
      let at=end, len=0;
      for(const k of keys){
        const i=low.indexOf(k,pos);
        if(i>=pos&&i<at){at=i;len=k.length;}
      }
      el.append(flat.slice(pos,at));
      if(len)el.append(node(document,'mark','',flat.slice(at,at+len)));
      pos=at+len;
    }
    if(end<flat.length)el.append('…');
  }
  let filtered=[];
  function addBatch(){
    list.querySelector('.rv-more')?.remove();
    for(const {entry} of filtered.slice(visible,visible+30)){
      const a=link(document,route({url:entry.url}));a.className='rv-result';
      const title=node(document,'strong','',entry.title);
      const where=node(document,'span','',entry.book);
      const detail=node(document,'p');snippet(detail,entry.text);
      a.append(title,where,detail);
      a.onclick=event=>{
        if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
        event.preventDefault();
        picked={file:entry.url.split('#')[0],keys:keys.slice()};
        hide();input.blur();
        navigate(entry.url);
      };
      list.append(a);visible++;
    }
    if(visible<filtered.length){
      const more=button(document,'rv-more',tr('更多结果','More results'));
      more.textContent=more.title;
      more.onclick=()=>{const last=visible;addBatch();list.children[last]?.focus();};
      list.append(more);
    }
  }
  function display(){
    filtered=scope.value?matches.filter(m=>m.entry.book===scope.value):matches;
    total.textContent=tr(filtered.length+' 条结果',filtered.length+(filtered.length===1?' result':' results'));
    list.replaceChildren();visible=0;addBatch();
    if(!visible)list.append(node(document,'p','rv-empty',tr('没有找到匹配项，试试更短的关键词。','No matches. Try a shorter search.')));
    list.scrollTop=lastScroll=0;
  }
  async function search(value){
    clearTimeout(timer);
    const query=value.trim(), token=++revision;
    if(!query){hide();return;}
    if(input.value.trim()!==query)input.value=query;
    if(query===lastQuery && list.childElementCount){
      show();list.scrollTop=lastScroll;return;
    }
    show();scope.hidden=true;total.textContent=tr('正在查找…','Searching…');list.replaceChildren();
    try{
      if(book.online)await loadOnlineSearch();
      if(token!==revision||!input.isConnected)return;
      if(!indexed)indexed=book.searchData.map(entry=>({entry,title:entry.title.toLowerCase(),text:(entry.title+' '+entry.text).toLowerCase()}));
      const term=lookupTerms(query);
      keys=Array.from(new Set(term.split(/\s+/).filter(Boolean)));
      const rank=title=>title===term?0:title.startsWith(term)?1:title.includes(term)?2:keys.every(k=>title.includes(k))?3:4;
      const seen=new Set();
      matches=indexed.filter(({entry,text})=>{
        if(seen.has(entry.url)||!keys.every(k=>text.includes(k)))return false;
        seen.add(entry.url);return true;
      }).sort((a,b)=>rank(a.title)-rank(b.title));
      const groups=new Set(matches.map(m=>m.entry.book));
      scope.replaceChildren(new Option(tr('全部分类','All books'),''));
      for(const name of groups)scope.add(new Option(name,name));
      scope.hidden=groups.size<=1;
      lastQuery=query;display();
    }catch(err){
      if(token!==revision)return;
      lastQuery='';total.textContent=tr('索引读取失败','Index unavailable');
      const retry=button(document,'rv-more',tr('重试','Retry'));
      retry.textContent=retry.title;retry.onclick=()=>search(query);list.replaceChildren(retry);
      if(book.online&&navigator.onLine===false)await window.openSavedRulebook?.(en?'en':'zh');
    }
  }
  scope.onchange=display;
  close.onclick=()=>{hide();input.blur();frame.focus();};
  input.addEventListener('input',event=>{
    hide();
    if(!event.isComposing&&input.value.trim())timer=setTimeout(()=>search(input.value),190);
  });
  input.addEventListener('compositionend',()=>{clearTimeout(timer);timer=setTimeout(()=>search(input.value),190);});
  function reopen(){if(panel.hidden&&input.value.trim())search(input.value);}
  input.addEventListener('focus',reopen);
  input.addEventListener('click',reopen);
  form.addEventListener('click',e=>{if(e.target===shortcut)input.focus();});
  document.addEventListener('pointerdown',e=>{if(!slot.contains(e.target))hide();},true);
  document.addEventListener('focusin',e=>{if(!slot.contains(e.target))hide();});
  slot.addEventListener('keydown',e=>{
    if(e.isComposing||panel.hidden||e.target===scope&&e.key!=='Escape')return;
    if(e.key==='Escape'){e.preventDefault();input.focus();hide();return;}
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    const results=Array.from(list.children), i=results.indexOf(document.activeElement);
    if(e.key==='ArrowDown')results[Math.min(i+1,results.length-1)]?.focus();
    else if(i>0)results[i-1].focus();else input.focus();
  });

  function home(doc){
    const root=doc.body, title=root.querySelector('h1'), intro=title.nextElementSibling;
    const actions=node(doc,'div','rv-actions'), banner=node(doc,'div','rv-banner');
    title.before(banner);banner.append(title,actions);
    const group=intro.querySelector('strong').textContent;
    const groupLabel=tr('玩家交流群（QQ）：','Player group (QQ):');
    const copy=button(doc,'rv-copy',tr('复制玩家交流群（QQ）群号','Copy player QQ group number'));
    copy.append(node(doc,'span','',groupLabel),node(doc,'b','',group),icon(doc,'copy'));
    copy.onclick=async()=>{
      try{
        await navigator.clipboard.writeText(group);
        copy.firstChild.textContent=tr('已复制','Copied');
        setTimeout(()=>copy.firstChild.textContent=groupLabel,1600);
      }catch{
        const r=doc.createRange();r.selectNodeContents(copy.querySelector('b'));
        const s=doc.getSelection();s.removeAllRanges();s.addRange(r);
        copy.firstChild.textContent=tr('请复制','Copy');
      }
    };
    const save=intro.querySelector('[data-rulebook-download]');
    save.className='rv-download';save.textContent=tr('下载离线版','Offline HTML');save.prepend(icon(doc,'download'));
    actions.append(copy,save);intro.remove();
    const quick=node(doc,'nav','rv-quick');
    quick.setAttribute('aria-label',tr('常用条目','Quick links'));
    const links=[
      ['core-005','person','创建角色','Creation'],['core-011','trait','特质','Traits'],
      ['core-078','dice','战斗速查','Combat'],['core-071','spell','法术特性','Spells'],
      ['bestiary-096','beast','生物分类','Creatures'],['core-003','book','术语表','Glossary']
    ];
    for(const [id,glyph,zh,english] of links){
      const el=link(doc,id+'.htm',tr(zh,english));el.prepend(icon(doc,glyph));quick.append(el);
    }
    const panels=root.querySelector('.home-panels');
    for(const row of panels.querySelectorAll('.booklist tr')){
      const id=row.querySelector('a')?.getAttribute('href'), tree=treeLinks.get(id);
      if(tree)tree.title=row.lastElementChild.textContent;
    }
    const reference=node(doc,'section','rv-reference'), heading=panels.querySelector('h2');
    heading.textContent=tr('常见缩写','Abbreviations');
    const grid=node(doc,'div','rv-terms');
    for(const th of panels.querySelectorAll('th')){
      const a=th.querySelector('a'),cell=th.nextElementSibling;
      if(!a||!cell)continue;
      a.className='rv-term';
      if(en&&a.textContent==='Strain'&&cell.textContent==='Strain')cell.firstElementChild.textContent='Casting & maneuvers';
      a.append(...cell.childNodes);grid.append(a);
    }
    reference.append(heading,grid);panels.replaceWith(quick,reference);
    // The original diagram remains available at full resolution. Render its
    // four hex rings as a responsive chart to avoid a bright image in dark themes.
    const guide=root.querySelector('.area-guide'), diagram=guide.querySelector('img');
    const heading2=guide.previousElementSibling;
    heading2.textContent=tr('作用范围','Splash templates');
    const chart=node(doc,'div','rv-chart'), preview=node(doc,'dialog','rv-original');
    const show=button(doc,'rv-view',tr('查看原图','Original image'));
    show.textContent=show.title;
    const exit=button(doc,'rv-close',tr('关闭原图','Close image'),'close');
    heading2.append(show);preview.setAttribute('aria-label',diagram.alt);
    preview.append(exit,diagram);show.onclick=()=>{
      if(!diagram.hasAttribute('src'))diagram.src=diagram.dataset.original;
      preview.showModal();
    };
    exit.onclick=()=>preview.close();
    preview.onclick=e=>{if(e.target===preview)preview.close();};
    const labels=tr(['微型溅射','小型溅射','大型溅射','巨型溅射'],['Tiny','Small','Large','Huge']);
    const ns='http://www.w3.org/2000/svg';
    labels.forEach((name,i)=>{
      const figure=node(doc,'figure'),svg=doc.createElementNS(ns,'svg');
      const radius=i+1;
      svg.setAttribute('viewBox','-73 -80 146 160');svg.setAttribute('aria-hidden','true');
      for(let q=-radius;q<=radius;q++)for(let r=-radius;r<=radius;r++){
        if(Math.abs(q+r)>radius)continue;
        const hex=doc.createElementNS(ns,'path');
        hex.setAttribute('d','M9.65 0 4.825 8.357 -4.825 8.357 -9.65 0 -4.825 -8.357 4.825 -8.357Z');
        hex.setAttribute('transform','translate('+(15*q)+' '+(Math.sqrt(3)*10*(r+q/2))+')');
        if(!q&&!r)hex.setAttribute('class','rv-origin');
        svg.append(hex);
      }
      figure.append(svg,node(doc,'figcaption','',name));chart.append(figure);
    });
    guide.replaceWith(chart,preview);
    // Credits and upstream links remain in their original order.
  }

  function chapter(doc,file){
    const group=names.get(file),ul=doc.querySelector('h1 + ul');
    if(!group||!ul||!group.children?.length)return;
    ul.className='rv-chapters';
    const sub=new Map(group.children.map(item=>[item.url,item]));
    for(const li of ul.children){
      const a=li.querySelector('a'), children=sub.get(a?.getAttribute('href'))?.children;
      if(!children?.length)continue;
      const section=node(doc,'div','rv-subtopics');
      for(const item of children) section.append(link(doc,item.url,item.title));
      if(children.length>12){
        const detail=node(doc,'details','rv-long');
        detail.append(node(doc,'summary','',tr('展开 '+children.length+' 个条目','Browse '+children.length+' entries')),section);
        li.append(detail);
      }else li.append(section);
    }
  }

  function trimRelated(doc,file){
    const pager=doc.querySelector('p.pager');
    if(!pager)return;
    const seen=new Set([file,...Array.from(doc.querySelectorAll('div.pager a,.children a'),a=>a.getAttribute('href'))]);
    const label=pager.firstChild?.nodeType===3?pager.firstChild.textContent:'';
    const items=[];
    for(const a of pager.querySelectorAll('a')){
      const url=a.getAttribute('href');
      if(!url||seen.has(url))continue;
      items.push(a);seen.add(url);
    }
    if(!items.length){pager.remove();return;}
    pager.replaceChildren(node(doc,'span','',label),...items);
  }

  function outline(doc){
    const toc=doc.querySelector('body > .toc');
    if(!toc)return;
    const anchors=Array.from(toc.querySelectorAll('a[href^="#"]'));
    if(!anchors.length)return;
    const holder=node(doc,'details','rv-outline'), summary=node(doc,'summary');
    const label=node(doc,'span','',tr('本页目录','On this page'));
    const position=node(doc,'span','rv-position');
    const sections=anchors.map(a=>({a,target:doc.getElementById(a.getAttribute('href').slice(1))})).filter(x=>x.target);
    const count=new Set(sections.map(s=>s.target)).size;
    toc.querySelector(':scope > strong')?.remove();
    summary.append(label,position,icon(doc,'more'));
    toc.before(holder);holder.append(summary,toc);
    const win=doc.defaultView, wide=win.matchMedia('(min-width:1080px) and (min-height:540px)');
    function arrange(){
      const rail=wide.matches;
      doc.body.classList.toggle('rv-has-rail',rail);holder.open=rail;
      summary.inert=rail;summary.tabIndex=rail?-1:0;
    }
    arrange();wide.addEventListener('change',arrange);
    function closeOutline(){
      if(!wide.matches)holder.open=false;
    }
    toc.addEventListener('click',e=>{if(e.target.closest('a'))closeOutline();});
    doc.addEventListener('pointerdown',e=>{if(!holder.contains(e.target))closeOutline();});
    doc.addEventListener('keydown',e=>{if(e.key==='Escape')closeOutline();});
    let last,queued=false;
    function track(){
      queued=false;
      // Race groups intentionally share entries and do not follow body order.
      let current, nearest=-Infinity;
      for(const item of sections){
        const top=item.target.getBoundingClientRect().top;
        if(top<= (wide.matches?40:86)&&top>nearest){current=item;nearest=top;}
      }
      if(last===current&&position.textContent)return;
      if(last)last.a.removeAttribute('aria-current');
      position.textContent=current&&!wide.matches?current.a.textContent:tr(count+' 节',count+' sections');
      if(current){
        current.a.setAttribute('aria-current','location');
        if(wide.matches){
          const rect=current.a.getBoundingClientRect(),box=toc.getBoundingClientRect();
          if(rect.top<box.top||rect.bottom>box.bottom)toc.scrollTop+=rect.top-box.top-20;
        }
      }
      last=current;
    }
    win.addEventListener('scroll',()=>{if(!queued){queued=true;win.requestAnimationFrame(track);}},{passive:true});
    win.addEventListener('resize',()=>{position.textContent='';track();});
    win.requestAnimationFrame(track);
  }

  function prepare(doc,file,entry){
    setType(doc);
    doc.body.dataset.file=file;
    doc.addEventListener('pointerdown',hide,true);
    doc.addEventListener('pointerdown',dismissSize,true);
    doc.addEventListener('focusin',dismissSize);
    if(file==='home.htm')home(doc);
    else if(file.startsWith('book-'))chapter(doc,file);
    else{
      trimRelated(doc,file);outline(doc);
      const children=doc.querySelector('.children');
      if(children&&children.querySelectorAll('li').length>12){
        const more=node(doc,'details','rv-long rv-index');
        const name=children.querySelector(':scope > strong');
        children.before(more);
        more.append(node(doc,'summary','',name?.textContent||tr('下级条目','Subtopics')),children);
        name?.remove();
      }
      for(const table of doc.querySelectorAll('table:not(.special,.matrix)')){
        if(table.rows.length && Array.from(table.rows).every(row=>row.cells.length===2)){
          table.classList.add('rv-pairs');
          if(table.classList.contains('index'))table.classList.add('rv-catalog');
        }
        if((file==='core-078.htm'||file==='core-055.htm')&&table.rows[0]?.cells.length===4){
          const headers=Array.from(table.rows[0].cells,cell=>cell.textContent.trim());
          table.classList.add('rv-stack');
          if(table===doc.querySelector('table')&&file==='core-078.htm')table.classList.add('rv-actions-list');
          for(const row of Array.from(table.rows).slice(1)){
            Array.from(row.cells).forEach((cell,i)=>{
              const title=headers[i]||'';
              if(!cell.textContent.trim().toLowerCase().startsWith(title.toLowerCase()))cell.dataset.field=title;
            });
          }
        }
      }
    }
    if(!treeLinks.has(file)){
      const parent=Array.from(doc.querySelectorAll('.crumb a')).reverse().find(a=>treeLinks.has(a.getAttribute('href')));
      if(parent)selectTree(parent.getAttribute('href'));
    }
    const top=button(doc,'rv-top',tr('回到页首','Back to top'),'top');
    top.hidden=true;doc.body.append(top);
    const win=doc.defaultView;
    let lastY=0,timeout;
    win.addEventListener('scroll',()=>{
      const y=win.scrollY;
      top.hidden=y<win.innerHeight*1.1||(win.innerWidth<900&&y>=lastY);
      lastY=y;
      if(!top.hidden&&win.innerWidth<900){
        win.clearTimeout(timeout);timeout=win.setTimeout(()=>{if(doc.activeElement!==top)top.hidden=true;},2200);
      }
    },{passive:true});
    top.onclick=()=>jump(file);
  }

  function locate(doc){
    const words=picked?.keys;
    if(!words)return null;
    picked=null;
    const nodes=Array.from(doc.querySelectorAll('h1,h2,h3,h4,p,li,th,td')).filter(el=>
      !el.closest('.toc,.children,.source,.pager,.crumb,.utility,.rv-outline')&&!el.querySelector('p,table,ul'));
    const matching=(el,all)=>{
      const text=el.textContent.toLowerCase();
      return all?words.every(k=>text.includes(k)):words.some(k=>text.includes(k));
    };
    return nodes.find(el=>matching(el,true))||nodes.find(el=>matching(el,false));
  }
  function focusEntry(doc,target){
    if(!target)return;
    if(target.tagName==='A'&&!target.textContent)target=target.nextElementSibling||target;
    for(let details=target.closest('details');details;details=details.parentElement?.closest('details'))details.open=true;
    target.scrollIntoView({block:'start'});
    doc.querySelector('.rv-target')?.classList.remove('rv-target');
    target.classList.add('rv-target');
    setTimeout(()=>target.classList.remove('rv-target'),2600);
  }
  function replacePosition(doc,file,anchor,target){
    clearTimeout(scrollTimer);
    current.url=file+(anchor?'#'+anchor:'');
    if(target)focusEntry(doc,target);else doc.defaultView.scrollTo(0,0);
    saveScroll();
  }
  function jump(url){
    const doc=frame.contentDocument, [file,anchor]=url.split('#');
    if(!current||!doc?.body||doc.body.dataset.file!==file||current.url.split('#')[0]!==file||file==='search.htm')return false;
    closeTreeOnLeaf(url);
    const outline=doc.querySelector('.rv-outline');
    if(outline&&!doc.body.classList.contains('rv-has-rail'))outline.open=false;
    const hit=locate(doc), target=hit||(anchor&&doc.getElementById(anchor));
    replacePosition(doc,file,hit?hit.id:anchor,target);
    selectTree(current.url);
    return true;
  }
  function ready(doc,file,entry,fit){
    const syncTables=()=>{
      for(const region of doc.querySelectorAll('.table-scroll')){
        region.tabIndex=region.scrollWidth>region.clientWidth+1?0:-1;
      }
    };
    fitTables=()=>{fit();syncTables();};
    const hit=locate(doc);
    if(hit)replacePosition(doc,file,hit.id,hit);
    const win=doc.defaultView;
    syncTables();
    win.addEventListener('resize',syncTables);
    if(doc.body.classList.contains('rv-has-rail'))win.dispatchEvent(new win.Event('resize'));
  }
  return {begin,prepare,ready,search,jump,adapt,toggleTree,closeTreeOnLeaf};
})();

