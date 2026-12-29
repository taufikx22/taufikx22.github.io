/* global setupAbout, mountWorks, mountSocials, mountLab, mountTerminal, mountChess, mountArcade, mountMusic, mountUtility, byte, computer */
(() => {
  const $ = selector => document.querySelector(selector);
  const desk = $('#desk');
  const menu = $('#menu');
  const start = $('#start');
  const icons = $('#icons');
  const windows = new Map();
  const folders = new Map();
  let active, topZ=2;

  const version = new URL(document.currentScript.src).search;
  const resources = new Map();
  function resource(path) {
    if (!resources.has(path)) {
      const css = path.endsWith('.css');
      const el = document.createElement(css ? 'link' : 'script');
      if (css) { el.rel = 'stylesheet'; el.href = path+version; }
      else { el.async = false; el.src = path+version; }
      resources.set(path,new Promise((resolve,reject) => {
        el.onload = resolve;
        el.onerror = () => { resources.delete(path); el.remove(); reject(Error(path)); };
        document.head.append(el);
      }));
    }
    return resources.get(path);
  }

  function lazy(files, mount) {
    return async view => {
      view.textContent = 'Loading…';
      try {
        await Promise.all(files.map(resource));
        if (!view.isConnected) return;
        view.replaceChildren();
        mount(view);
      } catch (error) {
        console.error(error);
        view.textContent = 'Unable to load. ';
        button(view,'Retry', () => lazy(files,mount)(view));
      }
    };
  }

  // Each app owns its view. Detached views prevent late requests painting another window.
  const apps = [
    { id:'about', title:'About', render:lazy(['about.css','skills.js','about.js'],v=>setupAbout(v)), color:'#94efd5', art:'M10 5h4v4h-4zM8 10h8v4H8z' },
    { id:'works', title:'Works', color:'#ffcf49', art:'M9 7h2v2H9v2h2v2H9v-1H7V8h2zM13 7h2v1h2v4h-2v1h-2v-2h2V9h-2z', render:lazy(['works.js','extras.css'],mount=>mountWorks(mount,system)) },
    { id:'socials', title:'Socials', render:lazy(['socials.js','socials.css'],v=>mountSocials(v)), color:'#93baff', art:'M6 6h12v8H6z' },
    { id:'lab', title:'AI Lab', render:lazy(['lab.css','lab.js'], v => mountLab(v,resource)) },
    { id:'terminal', title:'Terminal', render:lazy(['skills.js','files.js','terminal.js'], v => mountTerminal(v,openApp,system,()=>byte)) },
    { id:'chess', title:'Chess', render:lazy(['chess.css','chess-engine.js','chess.js'], v => mountChess(v)) },
    { id:'arcade', title:'Arcade', render:lazy(['arcade.js','arcade.css'], v=>mountArcade(v,openApp)) },
    { id:'music', title:'Music', render:lazy(['music.js','music.css'], v=>mountMusic(v)) },
    ...Object.entries({settings:'Wallpaper',badges:'Badges',processes:'Task Manager',files:'File Explorer',diagnostics:'Byte Monitor'}).map(([id,title])=>({
      id,title,menuOnly:true,render:lazy(['utilities.js','extras.css',...(id==='files'?['skills.js','files.js']:[])],v=>mountUtility(id,v,system))
    }))
  ];

  function folderIcon(app) {
    const art = {
      arcade:'<path fill="#ff809d" stroke="#171435" d="M5 4h14l4 12-4 2-4-5H9l-4 5-4-2z"/><path fill="#191437" d="M6 6h2v2h2v2H8v2H6v-2H4V8h2zM14 9h2v2h-2zM17 6h2v2h-2z"/>',
      music:'<path fill="#171437" stroke="#91ffe0" stroke-width="2" d="M7 15V4l13-2v11h-3V6L10 7v8z"/><path fill="#ffe296" d="M2 13h8v5H2zM13 11h8v5h-8z"/>',
      lab: '<path fill="#8affe0" d="M8 1h8v3h-1v4l6 8v3H3v-3l6-8V4H8z"/><path fill="#41368e" d="M11 4h2v5l2 3H9l2-3zM8 14h2v2H8zM14 15h2v2h-2z"/>',
      terminal: '<path fill="#d8d4ff" d="M1 2h22v17H1z"/><path fill="#152043" d="M2 5h20v13H2z"/><path fill="none" stroke-width="1.5" stroke="#9dffcf" d="m5 8 4 3-4 3m6 0h6"/>',
      chess: '<path fill="#201540" stroke="#ffe4ae" d="M6 16v-3l5-5-6 2-1-3 5-4V1l4 2h3l3 5v8zM5 16h15v3H5z"/><path fill="#fff4c8" d="M10 5h2v2h-2z"/>'
    };
    if (art[app.id]) return `<svg viewBox="0 0 24 20" shape-rendering="crispEdges" aria-hidden="true">${art[app.id]}</svg>`;
    return `<svg viewBox="0 0 24 20" shape-rendering="crispEdges" aria-hidden="true">
      <path stroke="#101231" fill="#ffd156" d="M1 3h8l2 2h12v13H1z"/>
      <path stroke="#101231" fill="${app.color}" d="M4 2h16v14H4z"/>
      <path fill="#20245c" d="${app.art}"/>
      ${app.id === 'socials' ? '<path fill="none" stroke="white" d="M6 6l6 5 6-5"/>' : ''}
      <path stroke="#101231" fill="#ffd156" d="M1 12h8l2 2h12v5H1z"/>
      <path fill="white" opacity=".75" d="M2 13h6v1H2z"/>
    </svg>`;
  }

  const context = $('#context');
  const compact = matchMedia('(max-width:700px)');
  const saved = (key,fallback) => {
    try {return JSON.parse(localStorage.getItem('tfkx.'+key)) ?? fallback;} catch {return fallback;}
  };
  function save(key,value) {
    try {localStorage.setItem('tfkx.'+key,JSON.stringify(value));} catch { /* Storage may be disabled. Keep session state in memory. */ }
  }
  const awards = {
    boot:'Hello World', visit:'Old Friend', night:'Night Owl', lab:'Data Scientist',
    evolve:'Natural Selection', chess:'Machine Overlord', secret:'Terminal Wizard',
    drag:'Frequent Flyer', arcade:'High Score', explore:'Curious Human', all:'Completionist'
  };
  const badges=new Set(saved('badges',[]));
  let toast;
  function unlock(key) {
    if (!awards[key] || badges.has(key)) return;
    badges.add(key);
    save('badges',[...badges]);
    $('#notice').textContent='★ '+awards[key];
    $('#notice').hidden=false;
    clearTimeout(toast);
    toast=setTimeout(()=>$('#notice').hidden=true,3200);
    if (!badges.has('all') && badges.size===Object.keys(awards).length-1) unlock('all');
    document.dispatchEvent(new Event('system-change'));
  }
  const opened=new Set(saved('opened',[]));
  const layout=saved('layout',{});
  delete layout.socials;
  // Moving a window also saved its old default dimensions. Preserve custom sizes.
  for(const [id,w,h] of [['arcade',690,620],['music',490,410]]){
    if(layout[id]?.w===w && layout[id].h===h){
      const {x,y}=layout[id];
      layout[id]={x,y};
      save('layout',layout);
    }
  }
  const system={resource,openApp, windows, close, unlock, save, saved, badges, awards, resetLayout};
  window.os=system;
  // A slow optional companion download should never block navigation.
  window.byte={say(){},react(){},pause(){},theme:()=>openApp('settings')};
  function button(parent,label,fn) {
    const b=document.createElement('button');
    b.textContent=label;
    b.onclick=fn;
    parent.append(b);
    return b;
  }
  function dismiss() {
    context.hidden=menu.hidden=true;
    start.setAttribute('aria-expanded','false');
  }
  function focus(win) {
    if (active!==win) {
      active?.el.classList.remove('front');
      active?.task.setAttribute('aria-pressed','false');
      active=win;
      if (win) win.el.style.zIndex=++topZ;
    }
    if (win) {
      const wasHidden=win.el.hidden;
      win.el.hidden=false;
      if (wasHidden && layout[win.id]) place(win.el,layout[win.id]);
      win.el.classList.add('front');
      win.task.setAttribute('aria-pressed','true');
    }
  }
  function hide(win) {
    win.el.hidden=true;
    win.el.dispatchEvent(new Event('minimize'));
    if (win===active) {
      const visible=[...windows.values()].filter(w=>!w.el.hidden);
      focus(visible.sort((a,b)=>b.el.style.zIndex-a.el.style.zIndex)[0]);
      (active?.el.querySelector('.close') || start).focus({preventScroll:true});
    }
    document.dispatchEvent(new Event('system-change'));
  }
  function close(id) {
    const win=windows.get(id);
    if (!win) return;
    hide(win);
    win.el.dispatchEvent(new Event('dispose'));
    win.el.remove();
    win.task.remove();
    windows.delete(id);
    document.dispatchEvent(new Event('system-change'));
  }

  const limit=(v,max)=>Math.max(0,Math.min(v,max));
  function place(el,box) {
    if (compact.matches || el.classList.contains('full')) return;
    const style=el.style;
    if (box.w) {
      style.width=Math.min(innerWidth-8,Math.max(335,box.w))+'px';
      style.height=Math.min(innerHeight-56,Math.max(200,box.h))+'px';
    }
    style.transform='none';
    style.left=limit(box.x,innerWidth-el.offsetWidth)+'px';
    style.top=limit(box.y,innerHeight-48-el.offsetHeight)+'px';
  }
  function drag(handle,move,end) {
    handle.addEventListener('pointerdown',e=>{
      if (e.button || !e.isPrimary || (handle.tagName==='HEADER' && e.target.closest('button'))) return;
      const rect=handle.closest('.panel')?.getBoundingClientRect() || handle.getBoundingClientRect();
      let moved=false;
      function update(ev) {
        const x=ev.clientX-e.clientX, y=ev.clientY-e.clientY;
        if (ev.pointerId!==e.pointerId || (!moved && Math.hypot(x,y)<6)) return;
        moved=true;
        move(rect,x,y,ev);
      }
      function finish(ev) {
        if (ev.pointerId!==e.pointerId) return;
        handle.removeEventListener('pointermove',update);
        handle.removeEventListener('lostpointercapture',finish);
        if (moved) {
          end(ev);
          const suppress=event=>{event.preventDefault();event.stopImmediatePropagation();};
          handle.addEventListener('click',suppress,{once:true,capture:true});
          setTimeout(()=>handle.removeEventListener('click',suppress,true),350);
        }
      }
      handle.setPointerCapture(e.pointerId);
      handle.addEventListener('pointermove',update);
      handle.addEventListener('lostpointercapture',finish);
    });
  }
  system.drag=drag;
  function arrange(win) {
    const z=win.el.style.zIndex;
    win.el.removeAttribute('style');
    win.el.style.zIndex=z;
    if (!win.el.hidden && layout[win.id]) place(win.el,layout[win.id]);
  }
  function attach(win) {
    const {id,el}=win;
    const fixed=id==='socials';
    const max=el.querySelector('.max');
    const grip=el.querySelector('.grip');
    function maximize() {
      const full=el.classList.toggle('full');
      max.title=full?'Restore':'Maximize';
      max.setAttribute('aria-label',max.title);
      if (!full) {
        if(layout[id])place(el,layout[id]);
        else arrange(win);
      }
    }
    max.onclick=maximize;
    const bar=el.querySelector('header');
    if(fixed){max.remove();grip.remove();}
    else bar.ondblclick=e=>{if (!e.target.closest('button')) maximize();};
    for(const handle of fixed?[]:[bar,grip]) {
      drag(handle,(rect,x,y)=>{
        if(compact.matches || el.classList.contains('full')) return;
        const box=handle===bar?{x:rect.x+x,y:rect.y+y,w:rect.width,h:rect.height}:
          {x:rect.x,y:rect.y,w:rect.width+x,h:rect.height+y};
        place(el,box);
        layout[id]=box;
      },()=>save('layout',layout));
    }
    el.addEventListener('pointerdown',()=>focus(win),true);
    el.addEventListener('focusin',()=>focus(win));
    el.querySelector('.min').onclick=()=>hide(win);
    el.querySelector('.close').onclick=()=>close(id);
    el.addEventListener('click',e=>{
      if (e.target.dataset.open) openApp(e.target.dataset.open,e.target.dataset.project);
    });
  }
  function openApp(id,project) {
    dismiss();
    const app=apps.find(a=>a.id===id);
    if (!app) return;
    let win=windows.get(id);
    if (!win) {
      const el=$('#window').content.firstElementChild.cloneNode(true);
      el.dataset.app=id;
      el.setAttribute('aria-label',app.title);
      el.querySelector('.caption').textContent=app.title+' — TFKX22';
      const task=button($('#tasks'),app.title,()=>active===win?hide(win):openApp(id));
      task.title=app.title;
      win={el,id,task,title:app.title};
      windows.set(id,win);
      desk.append(el);
      attach(win);
      focus(win);
      const view=document.createElement('div');
      el.querySelector('main').append(view);
      if(app.render)app.render(view);
      else {
        const template=document.getElementById(id);
        if(template?.content)view.append(template.content.cloneNode(true));
      }
      if (layout[id]) place(el,layout[id]);
      else if (id!=='socials' && windows.size>1 && !compact.matches) {
        const offset=(windows.size-1)%5*18;
        const rect=el.getBoundingClientRect();
        place(el,{x:rect.x+offset,y:rect.y+offset});
      }
      byte.react(id);
      opened.add(id);
      save('opened',[...opened]);
      if(apps.every(a=>opened.has(a.id))) unlock('explore');
    }
    focus(win);
    win.el.querySelector('.close').focus({preventScroll:true});
    if(id==='works' && project){
      win.el.dataset.project=project;
      win.el.dispatchEvent(new Event('open-project'));
    }
    win.task.scrollIntoView?.({block:'nearest',inline:'nearest'});
    document.dispatchEvent(new Event('system-change'));
  }

  function orderIcons(order) {
    for(const id of order) if(folders.has(id)) icons.append(folders.get(id));
  }
  function resetLayout() {
    for(const id of Object.keys(layout)) delete layout[id];
    save('layout',layout);
    save('order',[]);
    orderIcons(folders.keys());
    for(const win of windows.values()) {
      if(win.el.classList.contains('full')) win.el.querySelector('.max').click();
      arrange(win);
    }
    byte.home?.();
  }
  for(const app of apps) {
    const open=()=>openApp(app.id);
    if (!app.menuOnly) {
      const folder=button(icons,app.title,open);
      folder.dataset.id=app.id;
      const label = document.createElement('span');
      label.className = 'desktop-icon-label';
      label.textContent = app.title;
      folder.innerHTML = folderIcon(app);
      folder.append(label);
      folders.set(app.id,folder);
      folder.ondblclick=open;
      drag(folder,(_,x,y)=>folder.style.translate=x+'px '+y+'px',e=>{
        folder.style.translate='';
        const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('#icons button');
        if (target && target!==folder) {
          if(folder.compareDocumentPosition(target)&4) target.after(folder);
          else target.before(folder);
          save('order',[...icons.children].map(b=>b.dataset.id));
        }
      });
    }
    button(menu,app.title,open);
  }
  orderIcons(saved('order',[]));
  function shutdown(replay) {
    dismiss();
    for(const id of [...windows.keys()]) close(id);
    byte.pause();
    if(replay) {computer.replay();$('#power').focus();return;}
    const off=$('#off');
    desk.inert=true;
    off.hidden=false;
    const goodbye=$('#byte svg').cloneNode(true);
    goodbye.querySelector('g').removeAttribute('id');
    off.firstElementChild.prepend(goodbye);
    const fast=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const steps=['Saving your desktop…','Putting Byte to sleep…','Thanks for visiting. — Taufik'];
    steps.forEach((msg,i)=>setTimeout(()=>off.querySelector('p').textContent=msg,fast?0:i*650));
    setTimeout(()=>off.classList.add('collapse'),fast?900:2300);
    setTimeout(()=>{
      goodbye.remove();
      off.hidden=true;
      off.classList.remove('collapse');
      computer.replay();
      $('#power').focus();
    },fast?950:2800);
  }
  button(menu,'↶ Replay intro',()=>shutdown(true));
  button(menu,'⏻ Shut down',()=>shutdown(false));
  for(const [label,fn] of [['Wallpaper',()=>openApp('settings')],['Reset layout',resetLayout],['Task Manager',()=>openApp('processes')]]) {
    button(context,label,()=>{dismiss();fn();});
  }
  icons.oncontextmenu=e=>{
    e.preventDefault();
    dismiss();
    context.hidden=false;
    context.style.left=limit(e.clientX,innerWidth-context.offsetWidth)+'px';
    context.style.top=limit(e.clientY,innerHeight-context.offsetHeight-48)+'px';
  };
  $('#weather').onclick=()=>openApp('settings');
  start.onclick=()=>{
    const open=menu.hidden;
    dismiss();
    if(open) { menu.hidden=false; start.setAttribute('aria-expanded','true'); menu.querySelector('button').focus(); }
  };
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#start,#menu,#context')) dismiss();});
  document.addEventListener('keydown',e=>{
    if(desk.hidden || desk.inert) return;
    if(e.key==='Escape') {
      if(!menu.hidden || !context.hidden) {dismiss();start.focus();}
      else if(active) close(active.id);
    }
    if(e.altKey && e.key==='F3') {e.preventDefault();openApp('processes');}
    if(e.altKey && e.code==='Backquote' && windows.size) {
      e.preventDefault();
      const keys=[...windows.keys()];
      openApp(keys[(keys.indexOf(active?.id)+1)%keys.length]);
    }
  });
  addEventListener('resize',()=>{
    for(const win of windows.values()) {
      arrange(win);
    }
  });
  function clock() {
    $('#clock').textContent=new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
  }
  clock();setInterval(clock,30000);
  const returning=saved('visited',false);
  document.addEventListener('desk-ready',()=>{
    if(returning) unlock('visit');
    save('visited',true);
    unlock('boot');
    if(new Date().getHours()<5) unlock('night');
    const retry=()=>Promise.all([resource('landscape.js'),resource('companion.js')]).catch(()=>{ $('#byte').onclick=retry; });
    retry();
  });
})();
