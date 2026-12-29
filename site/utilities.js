function mountUtility(id,view,sys) {
  const panel=view.closest('.panel');
  view.className='utility';
  function add(tag,text,parent=view) {
    const el=document.createElement(tag);
    el.textContent=text;
    parent.append(el);
    return el;
  }
  function button(text,fn,parent) {
    const el=add('button',text,parent);
    el.onclick=fn;
    return el;
  }
  function row(title) {
    const el=add('div','');
    add('b',title,el);
    return el;
  }
  if (id==='settings') {
    if(!byte.prefs) {
      add('p','Weather controls are still loading.');
      const refresh=()=>{if(view.isConnected){view.replaceChildren();mountUtility(id,view,sys);}};
      document.addEventListener('byte-ready',refresh,{once:true});
      button('Retry',()=>document.querySelector('#byte').click());
      return;
    }
    add('h1','Tokyo skyline');
    for(const [label,key,options] of [
      ['Weather','season',{auto:'Seasonal',sunny:'Sunny',rain:'Rain',snow:'Snow',christmas:'Christmas',clear:'Clear'}],
      ['Light','light',{auto:'Local time',dawn:'Sunrise',day:'Day',sunset:'Sunset',night:'Night',midnight:'Midnight'}]
    ]) {
      const line=row(label);
      const select=add('select','',line);
      select.setAttribute('aria-label',label);
      for(const [value,name] of Object.entries(options))select.add(new Option(name,value));
      select.value=byte.prefs[key];
      select.onchange=()=>byte.update({[key]:select.value});
    }
    const motion=add('label','Ambient motion ');
    const input=add('input','',motion);
    input.type='checkbox';input.checked=byte.prefs.motion;
    input.onchange=()=>byte.update({motion:input.checked});
    add('p','Seasonal brings lights in December and snow in January and February. Reduced motion and data saving take priority.');
    button('Reset layout',sys.resetLayout);
    return;
  }
  if(id==='files') {
    let path=[];
    function show() {
      view.replaceChildren();
      const dir=virtualDrive.resolve(path).node;
      const bar=row('C:/'+path.join('/'));
      button('↑ Up',()=>{path.pop();show();},bar).disabled=!path.length;
      const preview=add('pre','');
      for(const [key,item] of Object.entries(dir)) {
        const line=add('div','');
        button((typeof item==='string'?'▤ ':'▣ ')+key,()=>{
          if(typeof item!=='string') {path.push(key);show();}
          else if(item.startsWith('app:'))sys.openApp(item.slice(4));
          else {preview.textContent=item;sys.unlock('secret');}
        },line);
      }
      if(!Object.keys(dir).length)add('p','Empty folder');
    }
    show();return;
  }
  const stopped=new Set();
  function render(){
    view.replaceChildren();
    if(id==='badges'){
      add('h1',sys.badges.size+' / '+Object.keys(sys.awards).length+' unlocked');
      const hints={boot:'Start the desktop',night:'Visit after midnight',visit:'Return to the site',lab:'Try an AI Lab experiment',evolve:'Evolve a successful route',chess:'Beat the computer',secret:'Find a hidden file or command',drag:'Move Byte',arcade:'Win an arcade game',explore:'Open every app',all:'Unlock every other badge'};
      for(const [key,name] of Object.entries(sys.awards)) {
        const line=row((sys.badges.has(key)?'★ ':'☆ ')+name);
        add('small',hints[key],line);
      }
    } else if (id==='diagnostics') {
      const b=byte.state;
      add('h1','Byte / '+(b?.mood||'Starting'));
      if(!b)return;
      for(const [title,value] of [['Energy',document.querySelector('#pal').classList.contains('sleep')?25:90],['Curiosity',Math.min(100,60+sys.badges.size*4)],['Trust',b.trust],['Happiness',b.mood==='Annoyed'?30:90]]) {
        const line=row(title);
        const meter=add('meter','',line);meter.max=100;meter.value=value;meter.setAttribute('aria-label',title);
        add('span',value+'%',line);
      }
      add('p','Landings · '+b.drops);
      button('Call Byte home',byte.home);
    } else {
      add('h1','Task Manager');
      add('small','Simulated processes on this desktop only');
      for(const win of sys.windows.values()) {
        const line=row(win.title);
        add('small',win.el.hidden?'Minimized':'Running',line);
        button('End task',()=>sys.close(win.id),line);
      }
      for(const task of ['byte.exe','caffeine.exe','imposter-syndrome.exe']){
        const line=row(task);
        const down=stopped.has(task);
        add('small',down?'Stopped':task.startsWith('imposter')?'Unresponsive':'Running',line);
        button('End task',()=>{
          stopped.add(task);
          if(task==='byte.exe'){
            byte.suspend?.();
            setTimeout(()=>{stopped.delete(task);if(view.isConnected)render();},5000);
          } else byte.say(task==='caffeine.exe'?'Entering low power mode.':'Confidence restored.');
          render();
        },line).disabled=down;
      }
    }
  }
  render();
  document.addEventListener('system-change',render);
  panel.addEventListener('dispose',()=>document.removeEventListener('system-change',render),{once:true});
}
