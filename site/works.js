/* exported mountWorks */
/** @typedef {import('../build-works.cjs').Work} Work */
/** @param {HTMLElement} view
 * @param {{saved:(key:string, fallback:string[])=>string[],save:(key:string,value:string[])=>void}} os */
async function mountWorks(view,os) {
  view.className='explorer';
  view.innerHTML=`<div class="toolbar"><button title="Back" aria-label="Back">←</button><button title="Forward" aria-label="Forward">→</button><button title="Home" aria-label="Home">⌂</button><button title="Reload" aria-label="Reload">↻</button><output></output><button title="Bookmark" aria-label="Bookmark">☆</button></div><nav aria-label="Bookmarks"></nav><div class="page"></div>`;
  const [back,next,home,reload,star]=view.querySelectorAll('button');
  const address=view.querySelector('output'), bookmarks=view.querySelector('nav');
  const page=/** @type {HTMLElement} */(view.querySelector('.page'));
  /** @type {Work[]} */
  let entries=[];
  /** @type {(Work|null)[]} */
  const stack=[null];
  let cursor=0;
  const positions=[0];
  const scopes=[false];
  const pinned=new Set(os.saved('bookmarks',[]));
  /** @template {keyof HTMLElementTagNameMap} T
   * @param {Element} parent @param {T} tag @param {string} text */
  function add(parent,tag,text) {
    const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
  }
  function link(parent,text,href) {
    if(!/^https?:\/\//i.test(href))return;
    const a=add(parent,'a',text+' ↗');a.href=href;a.target='_blank';a.rel='noopener noreferrer';
  }
  function visit(entry) {
    positions[cursor]=page.scrollTop;
    stack.splice(++cursor,Infinity,entry);
    positions.splice(cursor,Infinity,0);
    scopes.splice(cursor,Infinity,all);
    paint();
  }
  function art(parent,entry) {
    const c=add(parent,'canvas','');
    c.width=144;c.height=50;c.setAttribute('aria-hidden','true');
    const ctx=c.getContext('2d');
    const id=entry.url.split('/').filter(Boolean).pop();
    const ink='#121333',paper='#fff3ce';
    const colors={
      AtlasGraph:['#323076','#9880fb','#78f4e0'],
      DocuFoundry:['#59324e','#e99779','#ffbb76'],
      'flam-project':['#184762','#44a69d','#70f7cc'],
      MarketPulse:['#61367e','#cf6996','#ffe490'],
      'Winsock-ThreadPool-Server':['#26315f','#5284b8','#8affed'],
      PRAGATI:['#922961','#ff966e','#ffda76'],
      'multimodal-campaign-budget-agent':['#164569','#48c3ba','#ffd563'],
      LumenDocs:['#273273','#699fff','#9afaff'],
      DriftGuard:['#592351','#fa6992','#95ffda'],
      TraceSleuth:['#382772','#af6eda','#ffbd69']
    };
    const [dark,light,accent]=colors[id]||['#26315f','#6687df','#ffdd91'];
    function rect(x,y,w,h,color){
      ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
    }
    function box(x,y,w,h,color){
      rect(x,y,w,h,ink);rect(x+2,y+2,w-4,h-4,color);
    }
    function line(x,y,u,v,color){
      const n=Math.max(Math.abs(u-x),Math.abs(v-y));
      for(let i=0;i<=n;i++)rect(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),2,2,color);
    }
    const gradient=ctx.createLinearGradient(0,0,0,48);
    gradient.addColorStop(0,dark);gradient.addColorStop(1,light);
    rect(0,0,144,50,gradient);
    for(let i=1;i<23;i++)rect(i*53%144,i*i*7%32,1,1,paper);
    // Keep the Tokyo skyline on the edges of each cover.
    let seed=Array.from(entry.title).reduce((n,ch)=>(31*n+ch.charCodeAt(0))>>>0,17);
    function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    for(let x=0;x<144;x+=8){
      const y=Math.floor(44-Math.abs(x-68)*(.14+.28*rand()));
      rect(x,y,8,50-y,ink);
      for(let j=y+2;j<50;j+=4)if(rand()>.5)rect(x+2,j,3,1,accent);
    }
    switch(id){
      case 'AtlasGraph':{
        const nodes=[[49,16],[56,34],[74,23],[85,9],[96,29],[79,38]];
        for(const [a,b] of [[0,1],[0,2],[1,2],[1,5],[2,3],[2,4],[3,4],[4,5]])
          line(...nodes[a],...nodes[b],paper);
        nodes.forEach(([x,y],i)=>box(x-4,y-4,10,10,i===2?paper:accent));
        break;
      }
      case 'DocuFoundry':
        box(52,11,29,30,accent);box(58,6,29,30,paper);
        for(let i=0;i<3;i++)rect(63,11+i*5,17,2,dark);
        box(74,22,19,17,accent);
        line(78,29,81,32,ink);line(81,32,88,25,ink);break;
      case 'flam-project':
        box(41,7,62,33,ink);
        for(let i=45;i<99;i+=6)rect(i,11,1,25,dark);
        for(const [x,y,u,v] of [[45,24,57,24],[57,24,63,15],[63,15,69,31],[69,31,77,12],[77,12,82,24],[82,24,97,24]])
          line(x,y,u,v,accent);
        break;
      case 'MarketPulse':
        for(let i=0;i<5;i++)box(47+i*10,32-i*5,9,9+i*5,i%2?paper:accent);
        line(44,24,60,10,ink);line(60,10,69,14,ink);line(69,14,85,4,ink);
        break;
      case 'Winsock-ThreadPool-Server':
        for(let i=0;i<3;i++){
          box(52,6+i*12,40,12,paper);
          rect(56,10+i*12,18,4,dark);rect(82,10+i*12,5,4,light);
        }
        break;
      case 'PRAGATI':
        rect(42,13,60,27,ink);rect(69,39,6,3,ink);
        for(const x of [46,74]){
          box(x,10,25,27,paper);
          for(let j=0;j<4;j++)rect(x+5,16+j*4,15-j,2,j?dark:light);
        }
        rect(69,13,6,22,accent);rect(71,13,2,25,ink);
        break;
      case 'multimodal-campaign-budget-agent':
        box(41,9,37,30,paper);rect(45,13,29,22,ink);
        for(let i=0;i<7;i++)rect(55+i,17+i,2,14-i*2,accent);
        for(let i=0;i<3;i++)box(79+9*i,26-i*8,9,13+i*8,i===2?accent:paper);
        break;
      case 'LumenDocs':
        box(50,7,30,34,paper);
        for(let i=0;i<5;i++)rect(55,13+5*i,16-i,2,dark);
        box(66,17,31,18,accent);rect(71,34,6,6,ink);rect(73,33,2,4,accent);
        for(let i=0;i<3;i++)rect(73+7*i,24,3,3,ink);
        break;
      case 'DriftGuard':
        rect(54,9,36,15,ink);rect(58,12,28,12,paper);
        for(let i=0;i<9;i++)rect(54+i*2,24+i*2,36-i*4,2,i<7?paper:ink);
        line(62,21,69,28,ink);line(69,28,81,16,ink);
        rect(66,6,12,4,ink);rect(85,14,3,11,accent);
        break;
      case 'TraceSleuth':
        for(let i=0;i<4;i++)box(36+i*7,9+i*7,35-i*3,7,i===2?accent:paper);
        line(89,28,101,40,ink);line(92,26,104,38,ink);line(91,27,103,39,accent);
        for(let i=-13;i<=13;i++){
          const r=Math.round(Math.sqrt(169-i*i));
          rect(83-r,20+i,r*2+1,1,ink);
          if(r>5&&Math.abs(i)<10)rect(86-r,20+i,r*2-5,1,accent);
        }
        rect(79,15,4,4,paper);break;
      default:rect(100,9,16,16,accent);
    }
  }
  let all=false;
  const maturity={prototype:'Prototype',competition:'Competition prototype',work_in_progress:'Work in progress'};
  function metadata(parent,entry){
    const tags=add(parent,'div','');tags.className='work-meta';
    if(entry.category)add(tags,'small',entry.category);
    if(maturity[entry.maturity])add(tags,'strong',maturity[entry.maturity]);
  }
  function list(){
    const featured=entries.filter(item=>item.featured);
    if(!featured.length)all=true;
    const filters=add(page,'div','');
    filters.className='work-filters';filters.setAttribute('role','group');
    filters.setAttribute('aria-label','Project list');
    if(featured.length && featured.length!==entries.length){
      for(const [index,label] of ['Featured ('+featured.length+')','All projects ('+entries.length+')'].entries()){
        const toggle=add(filters,'button',label);
        toggle.setAttribute('aria-pressed',String(all===!!index));
        toggle.onclick=()=>{
          if(all===!!index)return;
          scopes[cursor]=all=!!index;paint();
          page.querySelector('.work-filters').querySelectorAll('button')[index].focus();
        };
      }
    }
    const grid=add(page,'div','');grid.className='work-grid';
    for(const item of all?entries:featured){
      const card=add(grid,'button','');
      art(card,item);
      metadata(card,item);
      add(card,'b',item.title);
      add(card,'span',item.summary||item.description);
      card.onclick=()=>visit(item);
    }
  }
  /** @param {Work} entry */
  function moreProjects(entry){
    const technologies=new Set(entry.technologies);
    const score=item=>(item.category===entry.category?4:0)+
      (item.technologies||[]).filter(t=>technologies.has(t)).length;
    const others=entries.filter(item=>item.url!==entry.url)
      .sort((a,b)=>score(b)-score(a)).slice(0,3);
    if(!others.length)return;
    const section=add(page,'section','');section.className='work-more';
    add(section,'h2','Explore more');
    const cards=add(section,'div','');
    for(const item of others){
      const card=add(cards,'button','');
      art(card,item);
      add(card,'b',item.title+' →');
      add(card,'small',item.category);
      card.onclick=()=>visit(item);
    }
  }
  /** @param {Work} entry */
  function detail(entry){
    const head=add(page,'div','');head.className='work-heading';
    if(entry.image?.kind==='logo'){
      const logo=add(head,'img','');
      logo.alt=entry.image.alt;logo.onerror=()=>logo.remove();logo.src=entry.image.src;
    }
    const heading=add(head,'h1',entry.title);heading.tabIndex=-1;
    const actions=add(head,'div','');actions.className='work-actions';
    link(actions,entry.url.startsWith('https://github.com/')?'View on GitHub':'Open project',entry.url);
    link(actions,entry.demoLabel||'Live demo',entry.demo);
    const body=add(page,'div','');body.className='work-detail';
    const copy=add(body,'div','');
    metadata(copy,entry);
    const tabs=add(copy,'nav',''),text=add(copy,'p','');
    tabs.setAttribute('aria-label','Project details');
    const points=add(copy,'ul','');
    for(const point of entry.highlights||[])add(points,'li',point);
    for(const [key,title] of [['description','Overview'],['highlights','Features'],['architecture','Architecture'],['results','Results']]){
      if(!entry[key]?.length && key!=='description')continue;
      const tab=add(tabs,'button',title);
      tab.onclick=()=>{
        for(const b of tabs.children)b.setAttribute('aria-pressed',String(b===tab));
        points.hidden=key!=='highlights';
        text.hidden=!points.hidden;
        text.textContent=points.hidden?entry[key]||'':'';
      };
    }
    tabs.querySelector('button').click();
    if(entry.context)add(copy,'small',entry.context).className='work-note';
    if(entry.technologies?.length){
      add(copy,'h2','Technology');
      const tech=add(copy,'div','');tech.className='work-tech';
      for(const tool of entry.technologies)add(tech,'span',tool);
    }
    const media=add(body,'div','');media.className='work-media';
    if(entry.image?.kind==='screenshot'){
      const zoom=add(media,'button','');
      zoom.className='screenshot';
      zoom.setAttribute('aria-haspopup','dialog');
      zoom.onclick=()=>{
        const dialog=add(media,'dialog','');
        dialog.setAttribute('aria-label',entry.title+' screenshot');
        const close=add(dialog,'button','Close ×');
        close.onclick=()=>dialog.close?dialog.close():dialog.remove();
        dialog.append(image.cloneNode());
        dialog.onkeydown=e=>{if(e.key==='Escape')e.stopPropagation();};
        dialog.onclose=()=>dialog.remove();
        if(dialog.showModal)dialog.showModal();
        else dialog.setAttribute('open','');
      };
      const image=add(zoom,'img','');
      image.alt=entry.image.alt;
      image.onerror=()=>{zoom.remove();art(media,entry);};
      image.src=entry.image.src;
      add(zoom,'span','Enlarge screenshot');
    }else art(media,entry);
    if(entry.demo && entry.checked)add(media,'small','Demo page responded on '+entry.checked+'. Availability may change.');
    moreProjects(entry);
    heading.focus({preventScroll:true});
  }
  function paint() {
    const entry=stack[cursor];
    page.replaceChildren();bookmarks.replaceChildren();
    page.classList.toggle('project-open',!!entry);
    page.scrollTop=0;
    back.disabled=!cursor;next.disabled=cursor===stack.length-1;
    star.disabled=!entry;star.textContent=pinned.has(entry?.url)?'★':'☆';
    star.setAttribute('aria-pressed',String(!!entry&&pinned.has(entry.url)));
    address.textContent='tfkx://works/'+(entry?encodeURIComponent(entry.title):all?'all':'');
    for(const item of entries)if(pinned.has(item.url))add(bookmarks,'button',item.title).onclick=()=>visit(item);
    if(entry)detail(entry);else list();
  }
  function traverse(delta){
    positions[cursor]=page.scrollTop;
    cursor+=delta;
    all=scopes[cursor];
    paint();
    page.scrollTop=positions[cursor];
  }
  back.onclick=()=>traverse(-1);
  next.onclick=()=>traverse(1);
  home.onclick=()=>{all=false;visit(null);};
  star.onclick=()=>{
    const url=stack[cursor].url;
    if(pinned.has(url))pinned.delete(url);else pinned.add(url);
    const y=page.scrollTop;
    os.save('bookmarks',[...pinned]);paint();page.scrollTop=y;star.focus();
  };
  const panel=/** @type {HTMLElement} */(view.closest('.panel'));
  function showRequestedProject(){
    if(!panel.dataset.project || !entries.length)return;
    const entry=entries.find(item=>item.url.split('/').pop()===panel.dataset.project);
    delete panel.dataset.project;
    if(entry && stack[cursor]!==entry)visit(entry);
  }
  panel.addEventListener('open-project',showRequestedProject);
  async function load(){
    reload.disabled=true;
    try{
      const r=await fetch('projects.json',{cache:'no-cache'});
      if(!r.ok)throw Error();
      entries=(await r.json()).filter(p=>/^https?:\/\//i.test(p.url));
      stack.forEach((old,i)=>stack[i]=entries.find(item=>item.url===old?.url)||null);
      paint();
      showRequestedProject();
    }catch{page.textContent='Could not load Works. Open over HTTP and try Reload.';}
    finally{reload.disabled=false;}
  };
  star.disabled=back.disabled=next.disabled=true;
  page.textContent='Loading projects…';
  reload.onclick=load;
  await load();
}
