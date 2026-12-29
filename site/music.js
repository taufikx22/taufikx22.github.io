function mountMusic(view) {
  const songs=[
    ['Cache Miss',186,'#ff825e',[0,7,12,15,14,12,7,3,5,8,12,17,15,10,7,3]],
    ['Tokyo Snow',245,'#8adcff',[12,16,19,23,21,19,16,14,9,12,16,19,17,16,14,7]],
    ['Night Bus',210,'#e69cec',[0,3,7,10,12,7,10,3,-2,2,5,9,10,9,5,2]]
  ];
  const screws=[[15,15],[425,15],[15,229],[425,229],[220,190]].map(([x,y])=>
    `<g transform="translate(${x} ${y})"><circle r="6" fill="#9c9db5"/><path d="M-4 0h8M0-4v8" stroke="#23233c" stroke-width="2"/></g>`).join('');
  function reel(x){
    return `<g transform="translate(${x} 118)">
      <circle r="34" fill="#060a1b" stroke="#656985" stroke-width="2"/>
      <g class="reel">
        <circle r="25" fill="#f6ecd4"/><circle r="17" fill="#15182d"/>
        ${Array.from({length:6},(_,i)=>`<path transform="rotate(${i*60})" fill="#f6ecd4" d="M-3 11h6v8h-6z"/>`).join('')}
        <circle cy="-21" r="3.7" fill="#282949"/>
      </g></g>`;
  }
  view.className='player';
  view.innerHTML=`<div class="deck-status"><b>TFKX • FM</b><output aria-live="polite">Ready</output><span class="counter">00:00</span></div>
    <div class="cassette" aria-hidden="true">
      <svg viewBox="0 0 440 244" font-family="inherit" font-weight="bold">
        <rect x="2" y="2" width="436" height="240" rx="12" fill="#262943" stroke="#0d1025" stroke-width="4"/>
        <path d="M12 6h416M6 13v209" stroke="#606582" stroke-width="3"/>
        <rect x="28" y="17" width="384" height="159" rx="9" fill="#fff0c7"/>
        <path d="M28 69h384v20H28z" fill="var(--tape)"/>
        <path fill="#202440" d="M28 89h384v9H28zM28 102h384v7H28zM28 113h384v4H28z"/>
        <path fill="var(--tape)" d="M298 17h16l-28 48h-16zM321 17h16l-28 48h-16zM344 17h16l-28 48h-16z"/>
        <rect x="41" y="27" width="36" height="32" fill="#191c38"/>
        <text class="number" x="59" y="50" font-size="20" text-anchor="middle" fill="#fff4d6"></text>
        <text class="song" x="90" y="50" font-size="24" fill="#191c38"></text>
        <text x="354" y="50" fill="#191c38" font-size="19">C60</text>
        <rect x="90" y="76" width="260" height="84" rx="39" fill="#393c56" stroke="#101326" stroke-width="4"/>
        <rect x="177" y="94" width="86" height="48" rx="4" fill="#0a1221" stroke="#656985" stroke-width="2"/>
        ${reel(134)}${reel(306)}
        <text x="42" y="158" font-size="15" fill="#202440">A ↗</text>
        <text x="361" y="158" font-size="14" fill="#202440">TYPE I</text>
        <path d="M64 240l18-40h276l18 40" fill="#393d59" stroke="#101326" stroke-width="3"/>
        <path d="M84 203h272" stroke="#666b87" stroke-width="3"/>
        <g fill="#0a0d20"><circle cx="111" cy="224" r="9"/><circle cx="329" cy="224" r="9"/>
          <rect x="151" y="216" width="18" height="15" rx="4"/><rect x="271" y="216" width="18" height="15" rx="4"/></g>
        ${screws}
      </svg>
      <canvas width="80" height="40"></canvas>
    </div>
    <select aria-label="Track">${songs.map(([name],i)=>`<option>0${i+1} · ${name}</option>`).join('')}</select>
    <div class="transport">
      <button class="prev" aria-label="Previous track" title="Previous track">Previous</button>
      <button class="play">Play</button>
      <button class="next" aria-label="Next track" title="Next track">Next</button>
    </div>
    <div class="mix">
      <label for="master-level">Volume</label>
      <input id="master-level" type="range" min="0" max="100" value="30">
      <b class="level"></b><button class="mute" aria-pressed="false">Mute</button>
      <label><input class="rain" type="checkbox"> Rain</label>
      <input aria-label="Rain level" class="rain-level" type="range" min="0" max="100" value="50">
      <b class="wet"></b>
    </div>
    <div class="options"><label><input class="fx" type="checkbox"> Desktop sounds</label><span>↻ Loop</span></div>`;
  const $=s=>view.querySelector(s);
  const track=$('select'),volume=$('#master-level'),rain=$('.rain'),wet=$('.rain-level'),fx=$('.fx');
  const play=$('.play'),mute=$('.mute'),display=$('output'),pen=$('canvas').getContext('2d');
  const panel=view.closest('.panel'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const prefs=os.saved('music',{})||{};
  track.selectedIndex=Number.isInteger(prefs.track)&&songs[prefs.track]?prefs.track:0;
  volume.value=prefs.volume??30;
  wet.value=prefs.rain??50;
  function save(){
    os.save('music',{track:track.selectedIndex,volume:+volume.value,rain:+wet.value});
  }
  let context,gain,analyser,ambience,rainGain,source,visual,started,elapsed=0,muted=false;
  const buffers=new Map();
  function init(){
    if(!context){
      if(!window.AudioContext){display.textContent='Audio unavailable';return false;}
      context=new AudioContext();
      gain=context.createGain();gain.gain.value=muted?0:volume.value/100;
      analyser=context.createAnalyser();analyser.fftSize=128;
      gain.connect(analyser);analyser.connect(context.destination);
      rainGain=context.createGain();rainGain.gain.value=wet.value/50;rainGain.connect(gain);
    }
    context.resume();
    return true;
  }
  // Render one seamless phrase on demand. Web Audio keeps time even in a hidden tab.
  function phrase(index){
    if(buffers.has(index))return buffers.get(index);
    const [,interval,,notes]=songs[index],rate=context.sampleRate;
    const buffer=context.createBuffer(1,Math.round(rate*interval*notes.length/1000),rate);
    const data=buffer.getChannelData(0);
    function add(start,n,duration,amp,bass){
      const frequency=220*2**(n/12)/rate,attack=.01*rate;
      const decay=Math.pow(.0001/amp,1/((duration-.01)*rate));
      let env=amp;
      for(let j=0;j<duration*rate;j++){
        const phase=(j*frequency)%1;
        const sample=bass?1-4*Math.abs(phase-.5):phase<.5?1:-1;
        if(j>=attack)env*=decay;
        data[(start+j)%data.length]+=sample*(j<attack?amp*j/attack:env);
      }
    }
    notes.forEach((n,i)=>{
      const start=Math.round(i*interval*rate/1000);
      add(start,n,.32,.13,false);
      if(i%4===0)add(start,n-12,.75,.32,true);
    });
    buffers.set(index,buffer);
    return buffer;
  }
  function time(){return elapsed+(source?context.currentTime-started:0);}
  function start(){
    source=context.createBufferSource();
    source.buffer=phrase(track.selectedIndex);source.loop=true;source.connect(gain);
    started=context.currentTime;
    source.start(0,elapsed%source.buffer.duration);
  }
  function pause(){
    elapsed=time();source.stop();source=null;
  }
  const reels=view.querySelectorAll('.reel');
  const spectrum=new Uint8Array(64);
  function draw(){
    if(document.hidden||panel.hidden)return;
    const position=time();
    if(!reduced.matches){
      for(const reel of reels)reel.setAttribute('transform','rotate('+((position*144)%360)+')');
    }
    const seconds=Math.floor(position);
    $('.counter').textContent=[Math.floor(seconds/60),seconds%60].map(v=>String(v).padStart(2,'0')).join(':');
    pen.clearRect(0,0,80,40);
    if(analyser && !reduced.matches && !muted)analyser.getByteFrequencyData(spectrum);
    for(let i=0;i<10;i++){
      const value=Math.max(spectrum[i*2],spectrum[i*2+1]);
      const h=!muted&&(source||ambience)&&!reduced.matches?Math.max(2,Math.round(value/14)*2):2;
      pen.fillStyle=i<7?'#79ffc5':'#ffcf75';pen.fillRect(i*8,40-h,6,h);
    }
  }
  const pal=document.querySelector('#pal');
  function dance(on){
    const interval=songs[track.selectedIndex][1];
    pal.style.setProperty('--bar',interval*4+'ms');
    pal.style.setProperty('--offset',-(time()*1000%(interval*4))+'ms');
    if(pal.classList.contains('dancing')===on)return;
    pal.classList.toggle('dancing',on);
    document.dispatchEvent(new Event('music-change'));
  }
  function update(){
    const [name,,color]=songs[track.selectedIndex];
    $('.number').textContent='0'+(track.selectedIndex+1);
    $('.song').textContent=name;
    view.style.setProperty('--tape',color);
    view.classList.toggle('rolling',!!source);
    play.textContent=source?'Pause':'Play';
    display.textContent=muted||+volume.value===0?'Muted':source?ambience?'Playing + rain':'Playing':
      ambience?'Rain only':elapsed?'Paused':'Ready';
    const silent=muted||+volume.value===0;
    dance(!!source&&!silent);
    mute.textContent=silent?'Unmute':'Mute';
    mute.setAttribute('aria-pressed',String(silent));
    $('.level').textContent=volume.value+'%';
    $('.wet').textContent=wet.value+'%';
    clearInterval(visual);
    if(source||ambience)visual=setInterval(draw,reduced.matches?1000:120);
    else if(!fx.checked)context?.suspend();
    draw();
  }
  play.onclick=()=>{
    if(source)pause();
    else if(init())start();
    else return;
    update();
  };
  track.onchange=()=>{
    const resume=!!source;
    if(resume)pause();
    elapsed=0;
    if(resume)start();
    save();update();
  };
  for(const [name,delta] of [['prev',-1],['next',1]]){
    $('.'+name).onclick=()=>{
      track.selectedIndex=(track.selectedIndex+delta+songs.length)%songs.length;
      track.onchange();
    };
  }
  function levels(){
    if(context){
      gain.gain.setTargetAtTime(muted?0:volume.value/100,context.currentTime,.025);
      rainGain.gain.setTargetAtTime(wet.value/50,context.currentTime,.025);
    }
    update();
  }
  volume.oninput=()=>{muted=false;levels();};
  wet.oninput=levels;
  volume.onchange=wet.onchange=save;
  mute.onclick=()=>{
    if(+volume.value===0){volume.value=30;muted=false;save();}
    else muted=!muted;
    levels();
  };
  rain.onchange=()=>{
    if(!init()){rain.checked=false;return;}
    if(rain.checked){
      const samples=context.createBuffer(1,context.sampleRate*3,context.sampleRate);
      const data=samples.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=(Math.random()-.5)*.22;
      ambience=context.createBufferSource();ambience.buffer=samples;ambience.loop=true;
      const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=2200;
      ambience.connect(filter);filter.connect(rainGain);ambience.start();
    }else{ambience.stop();ambience=null;}
    update();
  };
  fx.onchange=()=>{if(init())update();else fx.checked=false;};
  function click(e){
    if(!fx.checked||!e.target.closest?.('button,[data-app="terminal"] input'))return;
    const now=context.currentTime,osc=context.createOscillator(),env=context.createGain();
    osc.frequency.value=880;osc.type='triangle';
    env.gain.setValueAtTime(0,now);
    env.gain.linearRampToValueAtTime(.06,now+.01);
    env.gain.exponentialRampToValueAtTime(.0001,now+.055);
    osc.connect(env);env.connect(gain);
    osc.start();osc.stop(now+.055);
  }
  document.addEventListener('click',click);
  document.addEventListener('keydown',click);
  panel.addEventListener('dispose',()=>{
    clearInterval(visual);
    document.removeEventListener('click',click);document.removeEventListener('keydown',click);
    dance(false);source?.stop();ambience?.stop();context?.close();
  },{once:true});
  update();
}
