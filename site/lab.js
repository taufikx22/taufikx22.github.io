// Each experiment runs only in response to input, with all processing kept on the device.
function mountLab(view,resource) {
  view.className = 'lab';
  view.innerHTML = `<nav aria-label="Experiments"></nav>
    <div class="experiment"><h1></h1><p></p>
    <div class="instrument"></div><div class="tools"></div><output aria-live="polite"></output><div class="reason"></div></div>`;
  const $ = selector => view.querySelector(selector);
  const screen = $('.instrument'), tools = $('.tools');
  const report = text => $('output').textContent = text;
  const sky = '#78f7df', sun = '#ffae75', ink = '#101634';
  function button(parent,label,fn) {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = fn;
    parent.append(b);
    return b;
  }
  const action = (label,fn) => button(tools,label,fn);
  function canvas(w,h) {
    const c = document.createElement('canvas');
    c.width=w; c.height=h;
    c.setAttribute('aria-label',$('h1').textContent);
    screen.append(c);
    const ctx=c.getContext('2d',{willReadFrequently:w===240});
    ctx.font='bold 18px monospace';
    return ctx;
  }
  function point(e,c) {
    const box=c.getBoundingClientRect();
    return [(e.clientX-box.left)*c.width/box.width,(e.clientY-box.top)*c.height/box.height];
  }
  function dot(ctx,x,y,color,r=6) {
    ctx.fillStyle=color;
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
  }
  function slider(label,min,max,value,step,fn,suffix='') {
    const wrap=document.createElement('label');
    const input=document.createElement('input');
    Object.assign(input,{type:'range',min,max,step,value});
    const number=document.createElement('b');
    number.textContent=value+suffix;
    input.oninput=()=>{number.textContent=input.value+suffix;fn(+input.value);};
    wrap.append(label,input,number);
    tools.append(wrap);
  }

  function digits() {
    const ctx=canvas(240,240), pad=ctx.canvas;
    pad.className='pad';
    ctx.lineWidth=17;ctx.strokeStyle=sky;ctx.lineCap='round';ctx.lineJoin='round';
    const strokes=[];
    let active=null,ready=false;
    function draw(){
      ctx.clearRect(0,0,240,240);
      for(const stroke of strokes){
        ctx.beginPath();ctx.moveTo(...stroke[0]);
        for(const p of stroke)ctx.lineTo(...p);
        ctx.stroke();
      }
      undo.disabled=clear.disabled=!strokes.length;
    }
    function guess(){
      if(!ready)return;
      if(!strokes.length)return report('The pad is ready. Try drawing a big 2.');
      const result=readDigit(ctx.getImageData(0,0,240,240).data,240);
      if(!result)return report('I need a taller shape. Finish the digit or clear the pad and draw it larger.');
      const {first,second,uncertain}=result;
      os.unlock('lab');
      report(uncertain?'I’m torn between '+first+' and '+second+'. Finish the shape or try a larger digit.':
        'My guess is '+first+'. The next closest digit is '+second+'.');
    }
    pad.onpointerdown=e=>{
      if(active!==null||e.button!==0)return;
      active=e.pointerId;pad.setPointerCapture(active);
      strokes.push([point(e,pad)]);draw();
    };
    pad.onpointermove=e=>{
      if(e.pointerId!==active)return;
      strokes.at(-1).push(point(e,pad));draw();
    };
    pad.onpointerup=pad.onlostpointercapture=pad.onpointercancel=e=>{
      if(e.pointerId!==active)return;
      if(e.type==='pointerup')strokes.at(-1).push(point(e,pad));
      active=null;draw();guess();
    };
    const undo=action('Undo stroke',()=>{active=null;strokes.pop();draw();guess();});
    const clear=action('Clear pad',()=>{active=null;strokes.length=0;draw();guess();});
    action('Try a sample',()=>{
      active=null;
      strokes.splice(0,strokes.length,[[158,35],[65,142],[184,142]],[[158,35],[158,207]]);
      draw();guess();
    });
    draw();
    async function load(){
      report('Loading the reader. You can already draw.');
      try {
        await resource('digit-model.js');
        await resource('digit-reader.js');
      } catch {
        if(!pad.isConnected)return;
        report('The reader didn’t load. Your drawing is still here.');
        const retry=action('Retry',()=>{retry.remove();load();});
        return;
      }
      if(!pad.isConnected)return;
      ready=true;guess();
    }
    load();
  }

  function classify(){
    const ctx=canvas(480,240);
    const initial=[[80,70,0],[120,115,0],[105,158,0],[365,72,1],[327,177,1],[259,104,1]];
    let samples=initial.slice(),k=3,mode=0,probe=[204,130];
    function neighbors(x,y){
      return samples.map(([u,v,g])=>({u,v,g,d:(x-u)**2+(y-v)**2}))
        .sort((a,b)=>a.d-b.d).slice(0,k);
    }
    function vote(near){return near.reduce((n,p)=>n+p.g,0);}
    function paint(){
      ctx.clearRect(0,0,480,240);
      const count=Math.min(k,samples.length);
      if(count)for(let x=0;x<480;x+=10)for(let y=0;y<240;y+=10){
        const votes=vote(neighbors(x+5,y+5));
        ctx.fillStyle=votes*2===count?'#564573':votes*2>count?'#783f43':'#175058';
        ctx.fillRect(x,y,10,10);
      }
      const near=neighbors(...probe),orange=vote(near),mint=count-orange;
      ctx.lineWidth=2;ctx.strokeStyle='#fff';
      for(const {u,v} of near){
        ctx.beginPath();ctx.moveTo(...probe);ctx.lineTo(u,v);ctx.stroke();
      }
      for(const [x,y,g] of samples){
        dot(ctx,x,y,ink,9);
        if(g){ctx.fillStyle=sun;ctx.fillRect(x-6,y-6,12,12);}
        else dot(ctx,x,y,sky);
      }
      dot(ctx,...probe,ink,10);dot(ctx,...probe,'white',7);
      modes.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));
      undo.disabled=!samples.length;
      report(!count?'Add a mint circle and an orange square to start a vote.':
        'White dot → '+(mint===orange?'tie':mint>orange?'mint':'orange')+'. The nearest shapes voted '+mint+' mint and '+orange+' orange.');
    }
    ctx.canvas.onpointerdown=e=>{
      if(mode===0)probe=point(e,ctx.canvas);
      else if(samples.length<80)samples.push([...point(e,ctx.canvas),mode-1]);
      else return report('The map is full. Undo a shape or reset the map.');
      os.unlock('lab');paint();
    };
    const modes=['Test a spot','Add ● mint','Add ■ orange'].map((name,i)=>action(name,()=>{mode=i;paint();}));
    const undo=action('Undo',()=>{samples.pop();paint();});
    action('Clear',()=>{samples=[];mode=1;paint();});
    action('Reset',()=>{samples=initial.slice();probe=[204,130];mode=0;paint();});
    slider('Nearby voters',1,9,k,2,n=>{k=n;paint();});paint();
  }

  function words(){
    const docs=[
      'I drew a manga character on my sketch pad.',
      'The manga and the novel tell the same story.',
      'I wrote a poem and a short story.',
      'A novel can tell a story in pictures.',
      'I turned my sketch into a pixel image.',
      'I painted a sketch on a canvas.',
      'Each pixel adds color to the image on the canvas.',
      'The camera saves an image.',
      'A vision model can identify an image from a camera.',
      'The code trains a vision model.',
      'The code uses a loop to process each image.',
      'A loop repeats a block of code.'
    ];
    const terms=['manga','novel','story','poem','sketch','canvas','pixel','image','camera','vision','model','code','loop'];
    const rows=terms.map(word=>docs.filter(d=>d.toLowerCase().split(/[^a-z]+/).includes(word)));
    screen.classList.add('galaxy');
    const choices=document.createElement('div'),matches=document.createElement('div');
    screen.append(choices,matches);
    const evidence=document.createElement('div');
    screen.append(evidence);
    const nodes=terms.map((word,i)=>button(choices,word,()=>{show(i);os.unlock('lab');}));
    function show(i){
      nodes.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      matches.replaceChildren();
      const pairs=terms.map((word,j)=>{
        const shared=rows[j].filter(d=>rows[i].includes(d));
        return {word,shared,score:shared.length/Math.sqrt(rows[i].length*rows[j].length)};
      }).filter(p=>p.word!==terms[i]&&p.score).sort((a,b)=>b.score-a.score);
      for(const {word,shared} of pairs){
        const b=button(matches,word+' ×'+shared.length,()=>{
          for(const item of matches.children)item.setAttribute('aria-pressed',String(item===b));
          evidence.replaceChildren();
          for(const d of shared){
            const p=document.createElement('p');
            for(const part of d.split(/(\w+)/)){
              if([word,terms[i]].includes(part.toLowerCase())){
                const mark=document.createElement('mark');mark.textContent=part;p.append(mark);
              }else p.append(part);
            }
            evidence.append(p);
          }
          report('“'+terms[i]+'” and “'+word+'” appear together in '+shared.length+' of 12 sentences. A word can be related here without meaning the same thing.');
        });
      }
      matches.firstChild.click();
    }
    show(7);
  }

  function network(){
    const ctx=canvas(480,240),bits=[0,0],seen=new Set();
    function draw(){
      ctx.clearRect(0,0,480,240);
      const sum=bits[0]+bits[1],any=Number(sum>=1),both=Number(sum>=2);
      const lit=Number(any-2*both>0);
      const points=[[54,54],[54,169],[222,54],[222,169],[410,110]];
      const values=[...bits,any,both,lit];
      for(const [a,b] of [[0,2],[0,3],[1,2],[1,3],[2,4],[3,4]]){
        ctx.beginPath();ctx.moveTo(...points[a]);ctx.lineTo(...points[b]);
        ctx.lineWidth=values[a]?5:2;ctx.strokeStyle=values[a]?(a===3?sun:sky):'#454d77';ctx.stroke();
      }
      ctx.textAlign='center';ctx.font='bold 17px monospace';
      points.forEach(([x,y],i)=>{
        dot(ctx,x,y,values[i]?(i===3?sun:sky):'#414573',26);
        ctx.fillStyle=values[i]?ink:'white';ctx.fillText(values[i]?'ON':'OFF',x,y+6);
        ctx.fillStyle='white';ctx.fillText(['Left','Right','Any on?','Both on?','Lamp'][i],x,y+48);
      });
      switches.forEach((b,i)=>{
        b.textContent=(i?'Right':'Left')+' switch · '+(bits[i]?'on':'off');
        b.setAttribute('aria-pressed',String(!!bits[i]));
      });
      seen.add(bits.join(''));
      const why=['Both switches are off, so the lamp stays dark.','Exactly one switch is on. The lamp lights up!','Both are on. The orange signal blocks the light.'][sum];
      report(why+' '+seen.size+' of 4 combinations tried.');
      if(seen.size===4)os.unlock('lab');
    }
    const switches=bits.map((_,i)=>action('',()=>{bits[i]^=1;draw();}));
    ctx.canvas.onpointerdown=e=>{
      const [x,y]=point(e,ctx.canvas);
      if(x<110)switches[Number(y>118)].click();
    };
    draw();
  }

  function maze(genetic) {
    const ctx=canvas(440,240);
    // Six rows of eleven tiles. S = start, G = goal, # = wall.
    const maps = {
      'Classic': [
        'S..#.....#.',
        '...#...#.#.',
        '...#...#...',
        '...#...#.#.',
        '....###..#.',
        '..........G'
      ],
      'Island hop': [
        '...##...#.G',
        '.#.....##..',
        '.##..#.....',
        '....###..#.',
        '.##.....##.',
        'S...##.....'
      ],
      'Switchbacks': [
        'S.#...#...#',
        '..#.#.#.#.#',
        '..#.#.#.#..',
        '..#.#.#.#..',
        '....#...#..',
        '....#...#.G'
      ],
      'Spiral': [
        'S..........',
        '##########.',
        '.........#.',
        '.####G##.#.',
        '.#######.#.',
        '...........'
      ],
      'Crossroads': [
        '...#...#..S',
        '.#.#.#.#.#.',
        '.#...#...#.',
        '...##.##...',
        '.#...#...#.',
        'G..#...#...'
      ],
      'The vault': [
        '...........',
        '.####.####.',
        '.#.......#.',
        '.#.##G##.#.',
        '.#.#####.#.',
        '.....S.....'
      ]
    };
    const actions=[1,11,-1,-11];
    let tiles,start,goal,distance;
    const chooser=document.createElement('select');
    const mapLabel=document.createElement('label');
    mapLabel.append('Map ',chooser);
    tools.append(mapLabel);
    for (const name of Object.keys(maps)) chooser.add(new Option(name,name));
    const shuffle=action('Shuffle',()=>{
      // A shuffled map always retains a clear path within the DNA length.
      const cells=Array(66).fill('.');
      cells[0]='S'; cells[65]='G';
      const directions=Array(10).fill(1).concat(Array(5).fill(11));
      const route=new Set([0]);
      let tile=0;
      while (directions.length) {
        tile+=directions.splice(Math.floor(Math.random()*directions.length),1)[0];
        route.add(tile);
      }
      for(let i=1;i<65;i++) if(!route.has(i) && Math.random()<.42) cells[i]='#';
      if (!maps.Shuffled) chooser.add(new Option('Shuffled','Shuffled'));
      maps.Shuffled=[cells.join('')];
      chooser.value='Shuffled';
      loadMap();
    });
    shuffle.title='Generate a new solvable map';
    chooser.onchange=loadMap;

    function loadMap() {
      tiles=maps[chooser.value].join('');
      start=tiles.indexOf('S');
      goal=tiles.indexOf('G');
      ctx.canvas.setAttribute('aria-label',chooser.value+' maze, orange goal');
      // Use distance through corridors for fitness so detours are rewarded.
      // The Q-learning agent only sees rewards, never this distance table.
      distance=Array(66).fill(66);
      distance[goal]=0;
      const queue=[goal];
      for (const tile of queue) {
        for (let a=0;a<4;a++) {
          const neighbor=next(tile,a);
          if(distance[neighbor]!==66) continue;
          distance[neighbor]=distance[tile]+1;
          queue.push(neighbor);
        }
      }
      reset();
    }
    const random=()=>Math.floor(Math.random()*4);
    function next(i,a) {
      const j=i+actions[a];
      return j<0 || j>65 || tiles[j]==='#' || Math.abs(i%11-j%11)>1 ? i : j;
    }
    function simulate(dna) {
      let i=start, cost=0, progress=0, fitness=Infinity;
      const path=[start];
      for(const a of dna) {
        const j=next(i,a);
        cost+=j===i?2:1;
        i=j;path.push(i);
        // Reward the closest point reached, even if later genes wander away.
        const score=i===goal ? cost : 80+cost+12*distance[i];
        if(score<fitness) {
          fitness=score;
          progress=path.length-1;
        }
        if(i===goal)break;
      }
      return {dna,path:path.slice(0,progress+1),fitness};
    }
    const pick=row=>row.indexOf(Math.max(...row));
    let population,q,steps,timer,visits,rate=.15;
    function reset() {
      visits=new Uint32Array(66);
      q=Array.from({length:66},()=>[0,0,0,0]);
      population=Array.from({length:40},()=>simulate(Array.from({length:36},random)));
      steps=0;pause();paint();
    }
    function train(n) {
      for(let r=0;r<n;r++) {
        if(genetic) {
          population.sort((a,b)=>a.fitness-b.fitness);
          const best=population.slice(0,6);
          population=best.concat(Array.from({length:34},(_,child)=>{
            // Retain successful prefixes in some offspring on long corridors.
            if(child<12) {
              const parent=best[child%3];
              // Erase loops and blocked steps so a detour cannot exhaust the genome.
              const route=[];
              for (const tile of parent.path) {
                const visited=route.indexOf(tile);
                if (visited<0) route.push(tile);
                else route.length=visited+1;
              }
              const prefix=route.slice(1).map((tile,i)=>actions.indexOf(tile-route[i]));
              return simulate(prefix.concat(Array.from({length:36-prefix.length},random)));
            }
            const a=best[random()],b=best[random()],cut=Math.random()*36;
            return simulate(a.dna.map((v,i)=>Math.random()<rate?random():i<cut?v:b.dna[i]));
          }));
        } else {
          let i=start;
          for(let t=0;t<150 && i!==goal;t++) {
            const a=Math.random()<rate?random():pick(q[i]),j=next(i,a);
            visits[j]++;
            const reward=j===goal?100:j===i?-4:-1;
            q[i][a]+=.45*(reward+.95*Math.max(...q[j])-q[i][a]);
            i=j;
          }
        }
      }
      steps+=n;paint();
    }
    function paint() {
      ctx.clearRect(0,0,440,240);
      for(let i=0;i<66;i++) {
        const intensity=Math.min(1,Math.log2(1+visits[i])/7);
        ctx.fillStyle=tiles[i]==='#'?'#585482':visits[i]?
          'rgb(26,'+Math.round(37+61*intensity)+','+Math.round(80+74*intensity)+')':'#1a2550';
        ctx.fillRect(i%11*40,Math.floor(i/11)*40,38,38);
      }
      let path;
      if(genetic) path=population.sort((a,b)=>a.fitness-b.fitness)[0].path;
      else {
        path=[start];
        for(let i=start;i!==goal;) {
          i=next(i,pick(q[i]));
          if(path.includes(i))break;
          path.push(i);
        }
      }
      const xy=i=>[i%11*40+19,Math.floor(i/11)*40+19];
      if(!steps)path=[start];
      ctx.beginPath();ctx.strokeStyle=sky;ctx.lineWidth=4;
      path.forEach(i=>ctx.lineTo(...xy(i)));ctx.stroke();
      const solved=path.includes(goal);
      dot(ctx,...xy(path.at(-1)),sky,9);
      ctx.textAlign='center';
      for(const tile of [start,goal]){
        const [x,y]=xy(tile);
        dot(ctx,x,y,tile===start?sky:sun,15);
        ctx.fillStyle=ink;ctx.fillText(tile===start?'S':'★',x,y+5);
      }
      if(steps && solved){
        os.unlock('lab');
        if(genetic)os.unlock('evolve');
        if(path.length-1===distance[start]){
          pause();play.textContent='Play again';
        }
      }
      const label=genetic?'Round ':'Try ';
      const progress=path.length-1===distance[start]?'Shortest route found!':
        solved?'Star reached! Keep going to look for a shortcut.':'Still looking. The mint line shows the current route.';
      report(!steps?'Start at S. Reach the orange star in '+distance[start]+' moves for a perfect route.':
        label+steps+' · '+progress+' '+(path.length-1)+' moves. Shortest possible is '+distance[start]+'.');
    }
    function pause(){
      clearInterval(timer);timer=null;
      play.textContent=steps?'Continue':'Start';
    }
    const play=action('Start',()=>{
      if(timer){pause();return;}
      if(play.textContent==='Play again')reset();
      play.textContent='Pause';
      let left=100;
      timer=setInterval(()=>{
        if(!view.isConnected||view.closest('.panel').hidden||document.hidden)return pause();
        train(genetic?1:4);
        if(!--left)pause();
      },100);
    });
    tools.prepend(play);
    stop=pause;
    action(genetic?'One round':'One try',()=>{pause();train(1);});
    action(genetic?'Skip 20 rounds':'Skip 50 tries',()=>{pause();train(genetic?20:50);});
    action('Reset',reset);
    slider(genetic?'Random changes':'Random moves',0,80,15,5,n=>{rate=n/100;paint();},'%');
    loadMap();
  }

  const experiments=[
    ['Digit reader','Draw one digit from 0 to 9 in the square. Lift your finger or mouse to see the guess. Add another stroke to update it.',
      'The reader learned from handwritten digits and simulated pen strokes. It sees the whole shape, so leave a little space around the edges.',digits],
    ['Teach the machine','Tap the map to test a spot. Then choose Add orange and place a few squares near the white dot. Can you change its color prediction?',
      'The white lines connect the dot to its nearest voters. Each shape gets one vote. Increase Nearby voters to see if the prediction changes.',classify],
    ['Evolution','Press Start to race a group of routes from S to the star. Try a new map once you find the shortest route.',
      'Each round keeps the best routes and mixes their moves. Random changes help the next group try new turns.',()=>maze(true)],
    ['Word galaxy','Pick a word from the top group. Choose a partner below it to see sentences where they appear together.',
      'The number beside each partner counts shared sentences. The list favors words that often appear together relative to how often each appears on its own.',words],
    ['Treasure hunt','Press Start to help one explorer find the star. Blue tiles show where it has been. The mint line shows the route it would take now.',
      'The explorer earns points for finding treasure and loses points for hitting walls or taking extra steps. Random moves help it discover new paths.',()=>maze(false)],
    ['Neural circuit','Turn on one switch to light the lamp. Now turn on the other. Can you try all four combinations?',
      'The two middle circles answer simple questions. The lamp lights up only when the first answer is yes and the second is no. This tiny network has fixed rules.',network]
  ];
  let stop=()=>{};
  view.closest('.panel').addEventListener('dispose',()=>stop());
  for(const [name,description,reason,run] of experiments){
    const tab=button($('nav'),name,()=>{
      stop();stop=()=>{};
      for(const b of $('nav').children)b.setAttribute('aria-pressed',String(b===tab));
      $('h1').textContent=name;
      $('p').textContent=description;
      $('.reason').textContent=reason;
      screen.className='instrument';
      screen.replaceChildren();tools.replaceChildren();run();
    });
  }
  $('nav').firstChild.click();
}