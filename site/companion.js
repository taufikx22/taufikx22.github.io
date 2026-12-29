window.byte = (() => {
  const pal = document.querySelector('#pal');
  const bot = document.querySelector('#byte');
  const bubble = document.querySelector('#speech');
  const eyes = document.querySelector('#eyes');
  const desk = document.querySelector('#desk');
  const saver = document.querySelector('#saver');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const tips = [
    'I’m Byte. Try AI Lab and teach me to separate two colors.',
    'I count sheep in binary. It takes a while.',
    'Try “model --info” in Terminal.',
    'Click the clock three times. I didn’t tell you that.',
    'I have detected a pattern. You keep clicking me.',
    'My dance floor is exactly 66 pixels wide.',
    'Rain sounds better with Tokyo Snow. Try mixing them.',
    'When you draw an 8, do you start in the middle?',
    'I took the Night Bus once. Missed my stop by one bit.',
    'My favorite chess piece is the knight. It takes shortcuts.',
    'Drag me to the top of a window. I like the view.',
    'I wrote you a poem. It only rhymes in binary.',
    'I wonder who else is looking up tonight.'
  ];
  const replies = {
    music:'Pick a tape. I’ll take care of the dancing.',
    socials:'I checked the mail. Your move.',
    arcade:'I’ve been practicing my opening move.',
    works:'I keep this folder warm between releases.',
    lab:'Change one input. See what breaks.',
    terminal:'Type help. Or ask for a sandwich.',
    chess:'Open Engine to see my search.',
    about:'Meet the human who trained me.'
  };
  let tip = 0, expire, ticker, idle, taps = 0, lastTap = 0, lastMove = 0;
  function say(text) {
    clearTimeout(expire);
    bubble.textContent = text;
    bubble.hidden = false;
    expire = setTimeout(() => bubble.hidden = true, 4800);
  }
  function stopSaver() {
    clearInterval(ticker);
    saver.hidden = true;
  }
  function screensaver() {
    if (soft() || document.hidden || desk.hidden || document.querySelector('.front')) return;
    saver.width = 480;
    saver.height = Math.min(1100,Math.round(480*innerHeight/innerWidth));
    const ctx = saver.getContext('2d');
    const nodes = Array.from({length:34}, () => [Math.random()*480,Math.random()*saver.height]);
    let t = 0;
    function paint() {
      ctx.fillStyle = '#080d27';
      ctx.fillRect(0,0,480,saver.height);
      ctx.strokeStyle = '#425397';
      nodes.forEach(([x,y],i) => {
        for (let j=0;j<i;j++) {
          const [u,v] = nodes[j];
          if ((u-x)**2+(v-y)**2 > 13000) continue;
          ctx.beginPath(); ctx.moveTo(u,v); ctx.lineTo(x,y); ctx.stroke();
          const p = (t+j*.17)%1;
          ctx.fillStyle = '#99ffe0';
          ctx.fillRect(x+(u-x)*p,y+(v-y)*p,2,2);
        }
        ctx.fillStyle = i%3 ? '#baadff' : '#ffbf74';
        ctx.fillRect(x-2,y-2,5,5);
      });
      t += .022;
    }
    stopSaver();
    saver.hidden = false;
    paint();
    ticker = setInterval(paint,100);
  }
  function pause() {
    clearTimeout(idle);
    stopSaver();
    pal.classList.remove('sleep');
  }
  function awake() {
    pause();
    if (document.hidden || desk.hidden) return;
    if(pal.classList.contains('dancing'))return;
    idle = setTimeout(() => {
      if(!state.pos && !soft() && !held) move(innerWidth-86,innerHeight-bot.offsetHeight-50);
      pal.classList.add('sleep');
      idle = setTimeout(screensaver,65000);
    },25000);
  }
  document.addEventListener('music-change',awake);
  document.addEventListener('desk-ready',awake);
  document.addEventListener('visibilitychange',awake);
  document.addEventListener('keydown',awake);
  document.addEventListener('pointerdown',awake);
  document.addEventListener('pointermove', e => {
    if (desk.hidden || e.timeStamp-lastMove < 100) return;
    lastMove = e.timeStamp;
    awake();
    if (!soft() && e.pointerType === 'mouse') {
      eyes.setAttribute('transform','translate(' + Math.round(4*e.clientX/innerWidth-2) + ' ' + Math.round(2*e.clientY/innerHeight-1) + ')');
    }
  },{passive:true});
  let lastTrick='';
  bot.onclick = () => {
    state.trust=Math.min(100,state.trust+2);
    state.mood=pal.classList.contains('dancing')?'Happy':'Curious';
    saveState();
    const trick=os.saved('trick','');
    const frames={
      Wave:['none','rotate(-18deg)','rotate(16deg)','rotate(-18deg)','none'],
      Dance:['none','translate(-9px,-14px) rotate(-15deg)','none','translate(9px,-14px) rotate(15deg)','none'],
      Nap:['none','rotate(80deg)','rotate(80deg)','none']
    };
    if(pal.classList.contains('dancing')){
      say(['One, two, beep, four!','That bass tickles my antenna.','I know this one!','Save me the next dance?'][tip++%4]);
    }else if(Object.hasOwn(frames,trick)&&trick!==lastTrick){
      lastTrick=trick;
      if(!soft())bot.animate?.(frames[trick].map(transform=>({transform})),{duration:950});
      say({Wave:'Hello again!',Dance:'Beep. Boop. Repeat.',Nap:'Zzz… five more minutes.'}[trick]);
    } else {lastTrick='';say(tips[tip++%tips.length]);}
  };
  desk.addEventListener('click', e => {
    if (!['icons','clock'].includes(e.target.id)) return;
    taps = e.timeStamp-lastTap < 700 ? taps+1 : 1;
    lastTap = e.timeStamp;
    if (taps === 3) {
      if (e.target.id === 'clock') theme();
      else say('Training sample rejected. That’s a perfectly good bit of sky.');
      taps = 0;
    }
  });
  const state=os.saved('byte',{trust:20,mood:'Curious',drops:0});
  const soft=()=>quiet.matches || navigator.connection?.saveData || !prefs.motion;
  let held=false, suspended=false;
  function saveState() {
    os.save('byte',state);
    eyes.style.fill=state.mood==='Annoyed'?'#ff9781':state.mood==='Happy'?'#ffdc71':'#71ffde';
    document.dispatchEvent(new Event('system-change'));
  }
  function move(x,y) {
    const w=bot.offsetWidth||66,h=bot.offsetHeight||66;
    x=Math.min(innerWidth-w,Math.max(0,x));
    y=Math.min(innerHeight-h-50,Math.max(0,y));
    pal.style.left=x+'px';pal.style.top=y+'px';
    pal.style.bottom=pal.style.right='auto';
    pal.classList.toggle('left',x<innerWidth/2);
    pal.classList.toggle('low',y<130);
  }
  bot.onkeydown=e=>{
    const delta={ArrowUp:[0,-16],ArrowDown:[0,16],ArrowLeft:[-16,0],ArrowRight:[16,0]}[e.key];
    if(!delta)return;
    e.preventDefault();
    pal.style.transition='none';
    const r=bot.getBoundingClientRect();
    move(r.left+delta[0],r.top+delta[1]);
    state.pos=[pal.offsetLeft/innerWidth,pal.offsetTop/innerHeight];
    saveState();os.unlock('drag');
  };
  function home() {
    delete state.pos;saveState();move(innerWidth-85,innerHeight-135);
  }
  function restore() {
    if(state.pos) move(state.pos[0]*innerWidth,state.pos[1]*innerHeight);
    else move(innerWidth-85,innerHeight-135);
  }
  os.drag(bot,(r,x,y)=>{
    held=true;pal.style.zIndex=99999;
    pal.style.transition='none';
    move(r.x+x,r.y+y);
  },()=>{
    held=false;
    const rect=bot.getBoundingClientRect();
    let landing=rect.y;
    for(const el of document.querySelectorAll('.panel:not([hidden])')) {
      const b=el.getBoundingClientRect();
      if (rect.x>b.left && rect.right<b.right-110 && Math.abs(rect.bottom-b.top)<48) landing=b.top-rect.height;
    }
    move(rect.x,landing);
    if(!soft()) bot.animate?.([
      {transform:'translateY(-16px)',easing:'ease-in'},
      {transform:'none',easing:'ease-out',offset:.55},
      {transform:'translateY(-5px)',offset:.78},{transform:'none'}
    ],{duration:360});
    state.pos=[rect.x/innerWidth,Math.max(0,landing)/innerHeight];
    state.drops++;
    state.mood=state.drops%4?'Happy':'Annoyed';
    pal.style.zIndex='';
    saveState();os.unlock('drag');
    say(state.mood==='Happy'?'Landing successful.':'I am a neural net, not a basketball.');
  });
  addEventListener('resize',restore);
  function wander(){
    if(held || pal.classList.contains('dancing') || document.hidden || desk.hidden || soft() || suspended || state.pos || pal.classList.contains('sleep'))return;
    const win=document.querySelector('.front');
    const r=win?.getBoundingClientRect();
    pal.style.transition='left 1.6s steps(20), top 1.2s steps(12)';
    if(r && r.top>80)move(r.left+35,r.top-bot.offsetHeight);
    else move(innerWidth*(.35+Math.random()*.58),innerHeight-125);
  }
  setInterval(wander,15000);
  function suspend() {
    suspended=true;pal.hidden=true;
    setTimeout(()=>{pal.hidden=false;suspended=false;say('Reboot complete. I remember everything.');},5000);
  }
  const sky=document.querySelector('#sky');
  const ctx=sky.getContext('2d');
  const prefs=os.saved('weather',{season:'auto',light:'auto',motion:true});
  const modes=['auto','sunny','rain','snow','christmas','clear'];
  let weatherTimer, current;
  function weather() {
    clearInterval(weatherTimer);
    if (desk.hidden || document.hidden) return;
    const now=new Date(), h=now.getHours(), month=now.getMonth();
    current=prefs.season==='auto' ? (month===11?'christmas':month<2?'snow':'clear') : prefs.season;
    const light=prefs.light==='auto' ? (h<5?'midnight':h<8?'dawn':h<16?'day':h<19?'sunset':'night') : prefs.light;
    pal.classList.toggle('still',!!soft());
    if(typeof landscape==='function') landscape(light,current);
    desk.dataset.light=light;
    desk.dataset.weather=current;
    document.querySelector('#weather').textContent=({sunny:'☀',rain:'☂',snow:'❄',christmas:'🎄',clear:'◐'})[current];
    const scale=Math.min(.5,780/innerWidth,720/innerHeight);
    const w=sky.width=Math.round(innerWidth*scale),height=sky.height=Math.round(innerHeight*scale);
    const particles=Array.from({length:Math.min(115,Math.ceil(w/4))},()=>[Math.random()*w,Math.random()*height,Math.random()]);
    let t=0;
    function render() {
      ctx.clearRect(0,0,w,height);
      if (current==='sunny' || current==='clear') {
        const night=light!=='day'&&light!=='dawn';

        if(night) {
          particles.slice(0,28).forEach(([x,y],i)=>{
            ctx.fillStyle=(i+t)%22<4?'#fff':'#d5d5ff88';ctx.fillRect(x,y*.26,2,2);
          });
          if(t%200<30)ctx.fillRect((t%200)*7,height*.04+(t%200),11,1);
        } else {
          ctx.fillStyle='#ffdf87';
          ctx.beginPath();ctx.arc(w*.67,height*(light==='dawn'?.42:.14),16,0,7);ctx.fill();
          ctx.fillStyle='#192441';
          for(let i=0;i<3;i++) {
            const x=(t+i*12)%(w+12),y=height*.19+Math.abs(i-1)*6;
            ctx.fillRect(x,y,3,1);ctx.fillRect(x+3,y+1,2,1);ctx.fillRect(x+5,y,3,1);
          }
        }
      } else {
        const rain=current==='rain';
        ctx.fillStyle=rain?'#caedff99':'#f4ffffdc';
        for(const [x,y,v] of particles) {
          const xx=(x+(rain?-t*2:Math.sin(t*.08+v*10)*8)+w*999)%w;
          const yy=(y+t*(rain?8+v*5:1+v))%height;
          ctx.fillRect(xx,yy,v>.8?2:1,rain?9:2);
        }
      }
      if(current==='christmas' && height>180) {
        const x=w-68, y=height-31;
        ctx.fillStyle='#b17250';
        ctx.fillRect(x-3,y-11,6,11);
        for(let i=0;i<3;i++){
          const top=y-56+i*13;
          for(let j=0;j<11;j++){
            const r=2+j+i*4;
            ctx.fillStyle=j===10?'#d6ffff':j<7?'#18896b':'#096654';
            ctx.fillRect(x-r,top+j*2,2*r,2);
          }
          for(let n=-1;n<2;n++){
            ctx.fillStyle=['#ffe883','#ff7982','#83f6ff'][(i+n+1+Math.floor(t/10))%3];
            ctx.fillRect(x+n*(7+i*2)-1,top+14-3*Math.abs(n),3,3);
          }
        }
        ctx.fillStyle='#ffdf74';
        ctx.fillRect(x-1,y-63,3,10);
        ctx.fillRect(x-4,y-60,9,3);
      }
      if (current==='christmas') {
        for(let x=0;x<w;x++) {
          const y=3+Math.round(Math.abs(Math.sin(x*Math.PI/112))*11);
          ctx.fillStyle='#191732';ctx.fillRect(x,y,1,1);
          if(x%14===7) {
            ctx.fillRect(x,y,1,4);
            ctx.fillStyle=['#ff606c','#ffea71','#62ffdb','#dbabff'][(Math.floor(x/14)+Math.floor(t/14))%4];
            ctx.fillRect(x-1,y+3,3,5);
          }
        }
      }
      t++;
    }
    render();
    if (!soft()) weatherTimer=setInterval(render,125);
  }
  function update(values) { Object.assign(prefs,values);os.save('weather',prefs);weather(); }
  function theme() {
    update({season:modes[(modes.indexOf(prefs.season)+1)%modes.length]});
    say('Tokyo / '+current);
    return current;
  }
  document.addEventListener('visibilitychange',weather);
  document.addEventListener('desk-ready',()=>{weather();restore();});
  quiet.addEventListener?.('change',weather);
  addEventListener('resize',weather);
  setInterval(weather,300000);
  restore();weather();awake();saveState();
  document.dispatchEvent(new Event('byte-ready'));
  return {say,theme,update,prefs,state,home,suspend,pause(){pause();clearInterval(weatherTimer);},
    react(id) { if (replies[id]) say(replies[id]); else bubble.hidden = true; }};

})();
