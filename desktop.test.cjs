const {JSDOM,VirtualConsole}=require('jsdom');
const assert=require('node:assert/strict');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];
let audioStarts=0,audioStops=0,audio;
const offsets=[];
class MockAudio {
 constructor(){this.sampleRate=44100;this.currentTime=0;this.destination={};audioStarts++;audio=this;}
 resume(){} suspend(){} close(){audioStops++;}
 createBuffer(channels,length,rate){
   const samples=new Float32Array(length);
   return {duration:length/rate,getChannelData:()=>samples};
 }
 node(){
   const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}};
   return {frequency:{},gain:param,connect(){},start(){},stop(){},getByteFrequencyData(){}};
 }
 createGain(){return this.node();}
 createOscillator(){return this.node();}
 createBufferSource(){
   return {...this.node(),start(when,offset=0){
     assert.ok(Number.isFinite(offset));
     assert.ok(this.buffer.getChannelData(0).some(v=>Math.abs(v)>.01));
     offsets.push(offset);
   }};
 }
 createAnalyser(){return this.node();}
 createBiquadFilter(){return this.node();}
}
const vc=new VirtualConsole();
vc.on('jsdomError',e=>{errors.push(e);console.error(e.message)});
vc.on('error',e=>{errors.push(e);console.error(e)});
async function test(){
 const {window:w}=await JSDOM.fromURL(process.env.PREVIEW||'http://127.0.0.1:4173/',{
  resources:'usable',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
  beforeParse(w){
   w.localStorage.setItem('tfkx.layout',JSON.stringify({arcade:{x:31,y:9,w:690,h:620},music:{x:17,y:40,w:490,h:410}}));
   w.Image=class {naturalWidth=12;naturalHeight=8;async decode(){}};
   w.matchMedia=()=>({matches:false});w.AudioContext=MockAudio;
   w.fetch=path=>fetch(new URL(path,w.location));
   w.HTMLElement.prototype.scrollIntoView=()=>{};
   w.HTMLCanvasElement.prototype.getContext=function(){
    return new Proxy({canvas:this, createLinearGradient:()=>({addColorStop(){}}), createImageData:(x,y)=>({data:new Uint8ClampedArray(x*y*4)}),getImageData:(a,b,x,y)=>({data:new Uint8ClampedArray(x*y*4)})},{get:(o,k)=>o[k]??(()=>{})});
   };
  }
 });
 const q=s=>w.document.querySelector(s);
 const wait=async f=>{for(let i=0;i<150&&!f();i++)await delay(20);assert.ok(f(),String(f))};
 const open=id=>w.os.openApp(id);
 await wait(()=>w.document.readyState==='complete');
 if(w.location.search.includes('app=terminal')){
   await wait(()=>q('.front input'));
   const form=q('.front form'),input=q('.front input'),log=q('.front [role=log]');
   function run(cmd){
     input.value=cmd;
     form.dispatchEvent(new w.Event('submit',{cancelable:true}));
     return log.lastChild?.textContent;
   }
   assert.equal(run('pwd'),'C:/');
   assert.match(run('dir'),/System32\//);
   assert.match(run('cat'),/cat <file>/);
   assert.match(run('cat readme.txt'),/portfolio/);
   assert.match(run('pwd Users'),/current virtual folder/);
   assert.match(run('cat Users'),/is a folder/);
   assert.match(run('cd readme.txt'),/is a file/);
   assert.equal(run('Get-Location'),'C:/');
   assert.equal(run('cd ~/Documents'),'C:/Users/Taufik/Documents');
   assert.equal(form.querySelector('span').textContent,'PS C:/Users/Taufik/Documents> ');
   assert.match(run('GET-Content .\\README.TXT'),/portfolio/);
   assert.equal(run('skills'),run('cat skills.txt'));
   assert.equal(run('cd ..'),'C:/Users/Taufik');
   assert.equal(run('tree Books'),'C:/Users/Taufik/Books\nEmpty folder');
   assert.equal(run('ls Manga'),'Empty folder');
   assert.match(run('cat Works/index.url'),/Run works/);
   assert.match(run('cat missing.txt'),/Path not found/);
   assert.equal(run('pwd'),'C:/Users/Taufik');
   assert.match(run('cat "/Recycle Bin/abandoned_ideas.txt"'),/alarm clock/);
   assert.match(run("type 'C:\\Recycle Bin\\final_final_v7.py'"),/TODO/);
   assert.equal(run('Set-Location C:\\system32'),'C:/System32');
   assert.match(run('get-childitem'),/personality.json/);
   assert.match(run('cat personality.json'),/curiosity/);
   assert.equal(run('cat .model.pkl'),run('model --info'));
   assert.equal(run('cd ../../..'),'C:/');
   assert.match(run('help cat'),/cat <file>/);
   input.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowUp'}));
   assert.equal(input.value,'help cat');
   run('clear');assert.equal(log.children.length,0);
   assert.equal(errors.length,0);
   console.log('Terminal paths, commands, aliases, skills and history passed');
   w.close();return;
 }
 if(w.location.search.includes('app=works')){
   await wait(()=>q('.work-grid button')&&!q('.explorer [title=Reload]').disabled);
   const projects=require('./portfolio-projects.json').projects.filter(p=>p.display).sort((a,b)=>a.sort_order-b.sort_order);
   const titles=()=>Array.from(q('.work-grid').children,b=>b.querySelector('b').textContent);
   const featured=projects.filter(p=>p.featured).map(p=>p.name);
   assert.deepEqual(titles(),featured);
   assert.ok(featured.includes('Campaign Budget Agent')&&!featured.includes('PULSE60'));
   assert.equal(q('.work-grid img'),null);
   assert.equal(q('.toolbar').parentElement,q('.page').parentElement);
   q('.front .max').click();assert.ok(q('.front.full'));
   q('.work-filters button:last-child').click();
   assert.deepEqual(titles(),projects.map(p=>p.name));
   for(const [i,project] of projects.entries()){
     const card=q('.work-grid').children[i];
     assert.equal(card.querySelector('span').textContent,project.short_description);
     q('.explorer .page').scrollTop=180;
     card.click();
     assert.equal(q('.explorer .page').scrollTop,0);
     assert.equal(q('.work-more div').children.length,3);
     if(i===0){
       q('.work-more button').click();
       assert.notEqual(q('.work-heading h1').textContent,project.name);
       q('.explorer [title=Back]').click();
     }
     const actions=Array.from(q('.work-actions').children,a=>a.href);
     const expected=[project.repository_url];
     if(project.deployment.status==='page_reachable')expected.push(project.deployment.url);
     assert.deepEqual(actions,expected);
     assert.equal(q('.work-detail p').textContent,project.description);
     assert.deepEqual(Array.from(q('.work-tech').children,el=>el.textContent),project.technologies);
     const award=require('./site/about.json').achievements.find(a=>a.project===project.repository_name);
     if(award?.result){
       q('.work-detail nav button:last-child').click();
       assert.ok(q('.work-detail p').textContent.includes(award.result));
     }
     q('.work-detail nav').children[1].click();
     assert.deepEqual(Array.from(q('.work-detail ul').children,el=>el.textContent),project.highlights);
     if(project.asset_candidates.length){
       const img=q('.explorer .page img');
       assert.ok(img.alt);
       const response=await w.fetch(img.src);
       assert.ok(response.ok);
       const bytes=Buffer.from(await response.arrayBuffer());
       if(img.src.endsWith('.webp')){
         assert.equal(bytes.toString('ascii',8,12),'WEBP');
         q('.screenshot').click();
         assert.equal(q('.work-media dialog img').src,img.src);
         q('.work-media dialog button').click();
       }else assert.match(bytes.toString(),/<svg/);
     }else assert.ok(q('.work-media canvas'));
     q('.explorer [title=Back]').click();
     assert.equal(q('.work-grid').children.length,projects.length);
     assert.equal(q('.explorer .page').scrollTop,180);
   }
   q('.explorer [title=Home]').click();
   assert.deepEqual(titles(),featured);
   assert.equal(errors.length,0);
   console.log('Works deep link, cards, project details and links passed');
   w.close();return;
 }
 if(w.location.search.includes('app=about')){
   await wait(()=>q('.front #profile img'));
   assert.ok(q('link[href^="about.css?v="]'));
   const avatar=await w.fetch(q('#profile img').src);
   assert.ok(avatar.ok);
   assert.match(avatar.headers.get('content-type'),/svg/);
   assert.ok(q('.identity + .bio + #technical + #achievements:not([hidden]) .timeline button'));
   assert.equal(q('.skill-grid').children.length,6);
   assert.match(q('#technical').textContent,/PyTorch/);
   for(const section of ['technical','achievements']){
     q('[data-jump="'+section+'"]').click();
     assert.equal(w.document.activeElement.id,section);
   }
   assert.equal(q('.timeline').children.length,2);
   assert.match(q('.timeline').textContent,/333/);
   assert.match(q('.timeline').textContent,/1,893/);
   for(const [i,title] of ['Campaign Budget Agent','PRAGATI'].entries()){
     q('.timeline').children[i].querySelector('button').click();
     await wait(()=>q('.front .work-heading h1')?.textContent===title);
     open('about');
   }
   w.os.close('works');w.os.close('about');
   const nativeFetch=w.fetch;
   w.fetch=async path=>path==='about.json'?{ok:true,json:async()=>({
     achievements:[],
     posts:[{title:'Test post',body:'First paragraph.'}],
     books:[{title:'Sample book',author:'Writer'}],manga:[{title:'Sample manga'}],
     lightNovels:[{title:'Sample novel'}]
   })}:nativeFetch(path);
   open('about');await wait(()=>q('.timeline button'));
   q('#picks-tab').click();await wait(()=>q('.library summary'));
   assert.equal(q('.timeline').children.length,2);
   q('.library summary').click();assert.ok(q('.library details').open);
   assert.match(q('.post-text').textContent,/First paragraph/);
   for(const [format,title] of [['books','Sample book'],['manga','Sample manga'],['lightNovels','Sample novel']]){
     q('[data-format="'+format+'"]').click();
     assert.equal(q('.library [aria-live] h3').textContent,title);
   }
   w.fetch=nativeFetch;q('#profile-tab').click();
   for(const id of ['lab','works','socials']){
     q('#profile .bio [data-open="'+id+'"]').click();
     assert.equal(q('.front').dataset.app,id);
     w.os.close(id);
   }
   assert.equal(errors.length,0);
   console.log('About direct link, portrait, stylesheet and app shortcuts passed');
   w.close();return;
 }
 if(w.location.search.includes('app=music')){
   await wait(()=>q('.front .player .play'));
   assert.ok(!q('#desk').hidden);
   assert.equal(w.getComputedStyle(q('.cassette svg')).height,'auto');
   assert.equal(q('.prev').textContent,'Previous');
   assert.equal(q('.next').textContent,'Next');
   assert.ok(q('link[href^="music.css?v="]'));
   assert.ok(q('script[src^="music.js?v="]'));
   assert.equal(errors.length,0);
   console.log('Music direct link, controls, cassette CSS and versioned assets passed');
   w.close();return;
 }
 assert.equal(w.document.scripts.length,1);
 q('#skip').click();
 await wait(()=>w.byte?.prefs);
 assert.deepEqual(JSON.parse(w.localStorage.getItem('tfkx.layout')).arcade,{x:31,y:9});
 assert.equal(q('#icons').children.length,8);
 assert.ok(!q('[data-id="resume"]'));
 assert.doesNotMatch(q('#menu').textContent,/Résumé/);
 open('resume');assert.ok(!w.os.windows.has('resume'));
 q('#byte').click();assert.ok(!q('#speech').hidden);
 function drag(el,x,y){
   el.setPointerCapture=()=>{};
   for(const [type,clientX,clientY] of [['pointerdown',0,0],['pointermove',x,y],['lostpointercapture',x,y]]) {
     const event=new w.MouseEvent(type,{bubbles:true,clientX,clientY});
     Object.assign(event,{isPrimary:true,pointerId:3});
     el.dispatchEvent(event);
   }
 }
 const lines=new Set();
 for(let i=0;i<13;i++){q('#byte').click();lines.add(q('#speech').textContent);}
 assert.ok(lines.size>=12);
 open('socials');await wait(()=>q('.contacts a'));
 assert.equal(q('.contacts').querySelectorAll('a svg').length,5);
 assert.equal(q('.contacts a[href="https://www.instagram.com/taufikx22/"] small').textContent,'@taufikx22');
 assert.ok(!q('.front .max')&&!q('.front .grip'));
 q('.front header').dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true}));
 assert.ok(!q('.front.full'));
 w.os.close('socials');
 drag(q('#byte'),150,200);
 assert.equal(w.byte.state.drops,1);
 assert.ok(w.os.badges.has('drag'));
 assert.ok(!q('link[href^="about.css"]'));
 open('about');await wait(()=>q('#profile img'));
 assert.equal(q('.identity .handle').textContent,'@taufikx22');
 assert.equal(q('.identity dl').querySelectorAll('dd').length,3);
 assert.ok(!q('#achievements-tab'));
 q('#profile-tab').dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight'}));
 assert.ok(!q('#picks').hidden);
 await wait(()=>q('.formats'));
 assert.equal(q('.formats').children.length,3);
 assert.equal(q('.library').querySelectorAll('.shelf-empty').length,2);
 assert.equal(q('.timeline').children.length,2);
 q('#profile-tab').click();assert.ok(!q('#profile').hidden);
 drag(q('.front header'),100,100);
 assert.equal(q('.front').style.left,'100px');
 drag(q('.front .grip'),500,390);
 assert.equal(q('.front').style.width,'500px');
 w.os.close('about');open('about');
 assert.equal(q('.front').style.height,'390px');
 w.os.resetLayout();assert.equal(q('.front').style.width,'');
 open('terminal');
 await wait(()=>q('.front input'));
 const shell=cmd=>{q('.front input').value=cmd;q('.front form').dispatchEvent(new w.Event('submit',{cancelable:true}));};
 shell('help');assert.doesNotMatch(q('.front [role=log]').textContent,/resume/i);
 shell('cd /system32');shell('cat personality.json');
 assert.match(q('.front main').textContent,/curiosity/);
 assert.equal(q('#tasks').children.length,2);
 q('.front .max').click();assert.ok(q('.front.full'));
 q('.front .min').click();assert.equal(q('.front').dataset.app,'about');
 open('terminal');shell('exit');assert.equal(w.os.windows.size,1);
 open('terminal');await wait(()=>q('.front input'));shell('lab');
 assert.equal(q('.front').dataset.app,'lab');
 open('settings');await wait(()=>q('.utility select'));
 const weather=q('.front select');
 for(const name of ['rain','snow','christmas','sunny','clear']){
   weather.value=name;weather.onchange();assert.equal(q('#desk').dataset.weather,name);
 }
 const light=q('.front [aria-label="Light"]');
 for(const mode of ['dawn','day','sunset','night']){
   light.value=mode;light.onchange();await delay(0);
   assert.equal(q('#moon').hidden,['dawn','day'].includes(mode));
   assert.equal(q('#landscape').hidden,['sunset','night'].includes(mode));
 }
 weather.value='snow';weather.onchange();await delay(0);
 assert.equal(q('#landscape').hidden,false);
 assert.equal(q('#landscape').width,12);
 const moon=q('#moon');
 let clock=0;
 function taps(n,pause=200,detail=1){
   for(let i=0;i<n;i++){
     const e=new w.MouseEvent('click',{detail,bubbles:true});
     clock+=i?200:pause;
     Object.defineProperty(e,'timeStamp',{value:clock});
     moon.dispatchEvent(e);
   }
 }
 taps(2);
 moon.dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true}));
 taps(8);
 taps(3,4000);taps(4,4000);
 taps(3,4000);taps(4,800);
 taps(3,4000);taps(3,1600);
 assert.ok(!q('script[src*="moon.js"]'));
 taps(1);
 await wait(()=>q('#moonlight[open]'));
 assert.match(q('#dedication').textContent,/moon mean more/);
 q('#moonlight button').click();assert.ok(!q('#moonlight'));
 taps(3,4000,0);taps(4,1700,0);
 await wait(()=>q('#moonlight[open]'));
 q('#moonlight').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
 assert.ok(!q('#moonlight'));assert.ok(q('.front'));
 
 console.log('Desktop and weather passed');
 open('files');await wait(()=>q('.front .utility button'));
 open('diagnostics');await wait(()=>q('.front meter'));
 open('processes');await wait(()=>q('.front .utility button'));
 open('badges');await wait(()=>q('.front .utility h1'));
 open('works');await wait(()=>q('.front .work-grid') && !q('.explorer [title=Reload]').disabled);
 assert.equal(q('.front .work-grid').children.length,require('./site/projects.json').filter(p=>p.featured).length);
 const originalFetch=w.fetch;
 w.fetch=async()=>({ok:true,json:async()=>[{title:'Example',url:'https://example.com',description:'Demo',architecture:'Layers',results:'Testing',demo:'https://example.com/demo'}]});
 q('.explorer [title=Reload]').click();await wait(()=>q('.work-grid b')?.textContent==='Example');
 q('.work-grid button').click();q('.explorer .page nav').children[1].click();
 assert.equal(q('.explorer .page p').textContent,'Layers');
 q('.explorer [title=Bookmark]').click();q('.explorer [title=Back]').click();
 assert.ok(q('.work-grid button'));q('.explorer [title=Forward]').click();
 assert.equal(q('.explorer h1').textContent,'Example');w.fetch=originalFetch;
 open('music');await wait(()=>q('.player .play'));
 const music=s=>q('.player '+s);
 assert.equal(music('.play').textContent,'Play');
 assert.equal(q('.front').style.height,'');
 assert.equal(music('.song').textContent,'Cache Miss');
 assert.equal(q('.player').querySelectorAll('.reel').length,2);
 music('.prev').click();assert.equal(music('.song').textContent,'Night Bus');
 music('.next').click();assert.equal(music('select').selectedIndex,0);
 assert.equal(audioStarts,0);
 music('.play').click();assert.equal(audioStarts,1);assert.ok(q('.player.rolling'));
 assert.ok(q('#pal.dancing'));
 assert.equal(q('#pal').style.getPropertyValue('--bar'),'744ms');
 w.byte.update({motion:false});assert.ok(q('#pal.still'));
 w.byte.update({motion:true});assert.ok(!q('#pal.still'));
 audio.currentTime=1.25;
 await wait(()=>music('.reel').getAttribute('transform')==='rotate(180)');
 for(const reel of q('.player').querySelectorAll('.reel'))assert.equal(reel.getAttribute('transform'),'rotate(180)');
 music('.rain').click();music('.fx').click();
 assert.equal(offsets.length,2);
 music('.play').click();assert.equal(music('output').textContent,'Rain only');
 assert.equal(music('.counter').textContent,'00:01');
 assert.ok(!q('.player.rolling'));assert.ok(!q('#pal.dancing'));
 audio.currentTime=3;
 await delay(150);
 assert.equal(music('.reel').getAttribute('transform'),'rotate(180)');
 music('.play').click();assert.equal(offsets.at(-1),1.25);
 music('.next').click();assert.equal(offsets.at(-1),0);
 assert.equal(music('.song').textContent,'Tokyo Snow');
 assert.equal(q('#pal').style.getPropertyValue('--bar'),'980ms');
 music('.mute').click();assert.equal(music('output').textContent,'Muted');assert.ok(!q('#pal.dancing'));
 music('.mute').click();assert.equal(music('output').textContent,'Playing + rain');
 for(const selector of ['#master-level','.rain-level']){
   const input=music(selector);input.value=42;input.oninput();input.onchange();
 }
 q('.front .min').click();assert.equal(audioStops,0);open('music');
 w.os.close('music');assert.equal(audioStops,1);assert.ok(!q('#pal.dancing'));
 open('music');await wait(()=>music('.play'));
 assert.equal(music('select').selectedIndex,1);
 assert.equal(music('.level').textContent,'42%');assert.equal(music('.wet').textContent,'42%');
 assert.equal(audioStarts,1);assert.equal(music('output').textContent,'Ready');
 w.os.close('music');
 open('arcade');await wait(()=>q('.crosses'));
 q('.crosses button').click();assert.equal(q('.crosses').textContent.length,2);
 const tabs=q('.arcade nav').children;
 const primary=()=>q('.arcade .controls button').click();
 primary();assert.ok(q('.crosses .hint'));
 tabs[1].click();
 const maps=q('.arcade .controls select');
 for(let i=0;i<maps.options.length;i++){
   maps.selectedIndex=i;maps.onchange();primary();
   if(q('.arcade .controls button').textContent==='Finish now')primary();
   assert.ok(q('.pathfinder .route'),maps.value);
   const costs=Array.from(q('.arcade .stats').querySelectorAll('b'),el=>parseInt(el.textContent));
   assert.ok(costs[0]>=costs[1]);assert.equal(costs[1],costs[2]);
 }
 q('.arcade .controls').querySelectorAll('button')[1].click();
 q('.pathfinder').children[1].click();q('.pathfinder').children[14].click();
 primary();if(q('.arcade .controls button').textContent==='Finish now')primary();
 assert.match(q('.arcade output').textContent,/No path/);
 tabs[2].click();primary();assert.match(q('.arcade output').textContent,/Step 2/);
 q('.arcade .controls').children[1].click();assert.match(q('.arcade output').textContent,/Step 1/);
 const rate=q('.arcade input');rate.value=50;rate.oninput();primary();
 assert.match(q('.arcade output').textContent,/Goal reached in 1 step!/);
 tabs[3].click();for(let i=0;i<10;i++)q('.arcade .controls button').click();
 assert.ok(w.os.saved('trick'));
 q('#byte').click();assert.match(q('#speech').textContent,/Hello again|Beep|Zzz/);
 console.log('Arcade, utilities and Works passed');
 open('lab');await wait(()=>q('.lab canvas'));
 const labTabs=q('.lab nav').children;
 const result=()=>q('.lab output').textContent;
 await wait(()=>result().includes('pad is ready'));
 const pad=q('.lab .pad');
 pad.setPointerCapture=()=>{};
 pad.getBoundingClientRect=()=>({left:0,top:0,width:240,height:240});
 const pen={pointerId:1,button:0,clientX:90,clientY:30};
 pad.onpointerdown(pen);pad.onpointerup({...pen,clientY:204});
 assert.match(result(),/taller/); // The mock canvas has no ink.
 q('.lab .tools button').click();assert.match(result(),/ready/);
 labTabs[1].click();assert.match(result(),/voted/);
 q('.lab input').value=5;q('.lab input').oninput();
 assert.equal(q('.lab .tools b').textContent,'5');
 labTabs[3].click();q('.galaxy button').click();
 assert.match(result(),/manga/);assert.ok(q('.galaxy mark'));
 labTabs[5].click();
 const switches=q('.lab .tools').children;
 for(const i of [0,1,0])switches[i].click();
 assert.match(result(),/4 of 4/);
 // Keep randomized maze runs reproducible across desktop regressions.
 const random=w.Math.random;
 let seed=42;
 w.Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(const n of [2,4]){
   labTabs[n].click();
   const maps=q('.lab select');
   const control=name=>Array.from(q('.lab .tools').querySelectorAll('button')).find(b=>b.textContent.startsWith(name));
   control('Shuffle').click();
   for(let i=0;i<maps.options.length;i++){
     maps.selectedIndex=i;maps.onchange();
     for(let k=0;k<20&&!result().includes('Shortest route found');k++)control('Skip').click();
     assert.match(result(),/Shortest route found|Star reached/,maps.value+' '+result());
   }
   control('Reset').click();control('Start').click();
   await wait(()=>result().includes('moves.')&&!result().includes('Start at'));
   control('Reset').click();assert.match(result(),/Start at/);
 }
 w.Math.random=random;
 open('chess');await wait(()=>q('.chess-board'));
 q('.engine').open=true;
 const cells=q('.chess-board').children;cells[52].click();cells[36].click();
 await wait(()=>q('.engine button'));
 q('#menu').lastElementChild.click();
 assert.equal(w.os.windows.size,0);assert.ok(!q('#off').hidden);
 await delay(2950);assert.ok(!q('#intro').hidden);
 q('#skip').click();await wait(()=>!q('#desk').hidden);
 assert.equal(errors.length,0);
 console.log('Chess, lab, shutdown and return passed');
 w.close();
}
test().catch(e=>{console.error(e);process.exit(1)});

