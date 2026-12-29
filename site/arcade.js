function mountArcade(view,open) {
  view.className='arcade';
  view.innerHTML=`<nav aria-label="Arcade games"></nav>
    <div class="cabinet"><div class="stage"><div class="play"></div></div>
    <div class="deck"><small></small><h1></h1><p></p>
    <div class="stats"></div><div class="controls"></div>
    <output aria-live="polite"></output></div></div>`;
  const q=s=>view.querySelector(s),board=q('.play'),controls=q('.controls');
  const panel=view.closest('.panel');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let timer;
  function stop(){clearInterval(timer);}
  panel.addEventListener('dispose',stop);
  function button(parent,label,click){
    const b=document.createElement('button');
    b.textContent=label;b.onclick=click;parent.append(b);return b;
  }
  const action=(label,fn)=>button(controls,label,fn);
  function options(name,labels,fn){
    const field=document.createElement('label');
    field.textContent=name;
    const select=document.createElement('select');
    for(const text of labels)select.add(new Option(text,text));
    field.append(select);controls.append(field);
    select.onchange=()=>fn(select.selectedIndex);
    return select;
  }
  function stats(values){
    q('.stats').replaceChildren();
    for(const [key,value] of Object.entries(values)){
      const stat=document.createElement('span'),number=document.createElement('b');
      stat.textContent=key;number.textContent=value;stat.append(number);q('.stats').append(stat);
    }
  }
  function report(text,win=false){
    q('output').textContent=text;
    q('output').classList.toggle('success',win);
    if(win)os.unlock('arcade');
  }

  function crosses(){
    board.className='play crosses';
    const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const cells=Array(9).fill(''),buttons=[],cache=new Map();
    const record=os.saved('ttt',[0,0,0]);
    const winner=()=>lines.find(([a,b,c])=>cells[a]&&cells[a]===cells[b]&&cells[a]===cells[c]);
    function evaluate(cpu){
      const key=cells.map(c=>c||'.').join('');
      if(cache.has(key))return cache.get(key);
      const win=winner(),free=cells.filter(c=>!c).length;
      if(win)return (cells[win[0]]==='O'?1:-1)*(free+1);
      if(!free)return 0;
      const scores=rank(cpu);
      cache.set(key,scores[0][1]);return scores[0][1];
    }
    function rank(cpu){
      const list=[];
      for(const i of [4,0,2,6,8,1,3,5,7]){
        if(cells[i])continue;
        cells[i]=cpu?'O':'X';
        list.push([i,evaluate(!cpu)]);
        cells[i]='';
      }
      return list.sort((a,b)=>cpu?b[1]-a[1]:a[1]-b[1]);
    }
    function paint(last=-1){
      const line=winner(),end=line?cells[line[0]]:cells.every(Boolean)?'Draw':'';
      buttons.forEach((b,i)=>{
        b.textContent=cells[i];b.dataset.mark=cells[i];
        b.disabled=Boolean(end||cells[i]);
        b.className=line?.includes(i)?'winner':last===i?'latest':'';
        b.setAttribute('aria-label','Square '+(i+1)+' '+(cells[i]||'empty'));
      });
      if(end){
        record[{X:0,Draw:1,O:2}[end]]++;os.save('ttt',record);
        report(end==='Draw'?'Draw. Neither side broke through.':end==='X'?'You win! Three in a row.':'Byte wins. Try blocking the fork.',end!=='O');
      }else report(last<0?'Your move. Claim the center or a corner.':'Byte chose square '+(last+1)+'. Your move.');
      stats({Wins:record[0],Draws:record[1],Losses:record[2]});
      hint.disabled=!!end;
    }
    function move(i){
      if(cells[i]||winner())return;
      cells[i]='X';
      let last=-1;
      if(!winner() && cells.includes('')){
        const choices=rank(true);
        const slip=[.78,.32,0][difficulty.selectedIndex];
        last=choices[Math.random()<slip?Math.floor(Math.random()*choices.length):0][0];
        cells[last]='O';
      }
      paint(last);
    }
    for(let i=0;i<9;i++){
      const b=button(board,'',()=>move(i));b.dataset.index=i+1;buttons.push(b);
    }
    const restart=()=>{cells.fill('');paint();};
    const difficulty=options('Opponent',['Rookie','Regular','Perfect'],restart);
    difficulty.selectedIndex=1;
    const hint=action('Hint',()=>{
      const [i,score]=rank(false)[0];
      buttons[i].classList.add('hint');
      report('Try square '+(i+1)+'. '+(score<0?'You can force a win.':score===0?'This holds a draw against perfect play.':'This delays a forced loss.'));
    });
    action('New round',restart);paint();
  }

  function pathfinder(){
    board.className='play pathfinder';
    const cols=14,goal=111,tiles=[],algos=['BFS','Dijkstra','A*'];
    let terrain=[],runs=[],tick=0,selected=2,playing=false;
    const mapSets=[
      [[3,17,31,45,59,73,34,48,62,76,90,104,10,24,38,52,66,80,94],[7,8,9,43,57,71,85,86,87,88,107,108]],
      [[14,15,16,17,18,19,20,21,22,23,24,25,44,45,46,47,48,49,50,51,52,53,54,55,70,71,72,73,74,75,76,77,78,79,80,81],[3,7,8,31,32,33,60,61,62,63,98,108]],
      [[17,18,19,26,31,40,45,46,47,54,61,68,75,76,77,78,79,80,81,82],[1,2,3,4,5,6,7,8,9,10,11,12,13,27,41,55,69,83,97]],
    ];
    const h=i=>13-i%cols+7-Math.floor(i/cols);
    function search(mode){
      const queue=[0],cost=new Map([[0,0]]),prev=new Map(),seen=new Set();
      const estimate=i=>mode===2?h(i):0;
      while(queue.length){
        if(mode)queue.sort((a,b)=>cost.get(a)+estimate(a)-cost.get(b)-estimate(b)||estimate(a)-estimate(b));
        const i=queue.shift();
        if(seen.has(i))continue;
        seen.add(i);if(i===goal)break;
        for(const j of [i+1,i+cols,i-1,i-cols]){
          if(j<0||j>goal||!terrain[j]||Math.abs(i%cols-j%cols)>1)continue;
          const d=cost.get(i)+terrain[j];
          if(mode===0?cost.has(j):d>=(cost.get(j)??Infinity))continue;
          cost.set(j,d);prev.set(j,i);queue.push(j);
        }
      }
      const path=[];
      if(seen.has(goal))for(let n=goal;n!==undefined;n=prev.get(n))path.push(n);
      return {visited:[...seen],path:path.reverse(),cost:cost.get(goal)};
    }
    function paint(){
      const run=runs[selected];
      const seen=new Set(run?.visited.slice(0,tick));
      const path=new Set(run && tick>=run.visited.length ?run.path:[]);
      tiles.forEach((b,i)=>{
        b.className=[terrain[i]===0?'wall':terrain[i]===5?'mud':'',seen.has(i)?'seen':'',path.has(i)?'route':''].join(' ');
        b.textContent=i===0?'S':i===goal?'G':terrain[i]===5?'5':'';
      });
      stats(Object.fromEntries(algos.map((name,i)=>{
        const r=runs[i];
        return [name,r?(tick<r.visited.length?tick+'…':(r.cost??'—')+' / '+r.visited.length):'—'];
      })));
    }
    function clearRace(){
      stop();playing=false;runs=[];tick=0;raceButton.textContent='Race';
      paint();report('Scoreboard shows path cost / tiles visited. Make BFS spend more than A*.');
    }
    function edit(i){
      if(i===0||i===goal)return;
      const v=[0,5,1][brush.selectedIndex];
      terrain[i]=terrain[i]===v?1:v;clearRace();
    }
    for(let i=0;i<=goal;i++){
      const b=button(board,'',()=>edit(i));
      b.setAttribute('aria-label','Tile '+(i+1));tiles.push(b);
    }
    function finish(){
      stop();playing=false;tick=goal+1;paint();raceButton.textContent='Race again';
      const r=runs[selected];
      if(!r.path.length)return report('No path. Clear a wall to connect S and G.');
      const diff=runs[0].cost-runs[2].cost;
      report(algos[selected]+' · '+(r.path.length-1)+' steps · cost '+r.cost+'. '+(diff>0?'A* saved '+diff+' over BFS.':'Try adding mud to the short route.'),diff>0);
    }
    function race(){
      if(playing)return finish();
      runs=algos.map((_,i)=>search(i));tick=0;playing=true;
      raceButton.textContent='Finish now';report('BFS, Dijkstra and A* are searching. Switch the route to compare.');
      if(reduced.matches)return finish();
      timer=setInterval(()=>{
        if(panel.hidden || document.hidden)return finish();
        tick+=3;
        if(runs.every(r=>tick>=r.visited.length))finish();else paint();
      },46);
    }
    function load(i){
      terrain=Array(goal+1).fill(1);
      if(i===3){
        // Protect a guaranteed route along the left and bottom edges.
        terrain.forEach((_,j)=>{if(j%cols&&j<98)terrain[j]=Math.random()<.25?0:Math.random()<.2?5:1;});
      }else mapSets[i].forEach((set,n)=>set.forEach(j=>terrain[j]=n?5:0));
      clearRace();
    }
    const raceButton=action('Race',race);
    const maps=options('Map',['Switchyard','Long way','Mud flats','Random'],load);
    const brush=options('Paint',['Wall','Mud ×5','Erase'],()=>{});
    options('Route',algos,i=>{selected=i;if(runs.length&&!playing)finish();else paint();}).selectedIndex=selected;
    action('Clear',()=>{terrain.fill(1);clearRace();});
    action('Reset',()=>load(maps.selectedIndex));load(0);
  }

  function gradient(){
    board.className='play descent';
    const c=document.createElement('canvas');c.width=640;c.height=400;board.append(c);
    c.setAttribute('aria-label','Loss landscape and steps toward the orange goal');
    const ctx=c.getContext('2d');
    const levels=[
      {name:'Bowl',start:-3.6,goal:0,f:x=>x*x,d:x=>2*x,max:16},
      {name:'Plateau',start:3.7,goal:-1,f:x=>2*Math.log(1+(x+1)**2),d:x=>4*(x+1)/(1+(x+1)**2),max:7},
      {name:'Ripple',start:-3.4,goal:1,f:x=>.48*(x-1)**2+.5*(1-Math.cos(3*(x-1))),d:x=>.96*(x-1)+1.5*Math.sin(3*(x-1)),max:14}
    ];
    let trail,level,rate=.15;
    const records=os.saved('descent',[]);
    const point=x=>[320+72*x,355-310*level.f(x)/level.max];
    function dot(x,r,color){
      ctx.beginPath();ctx.arc(...point(x),r,0,7);ctx.fillStyle=color;ctx.fill();
    }
    function paint(){
      const x=trail.at(-1),steps=trail.length-1,win=Math.abs(x-level.goal)<.06;
      ctx.clearRect(0,0,640,400);
      ctx.fillStyle='#172347';ctx.fillRect(0,0,640,400);
      ctx.fillStyle='#263b64';
      for(let i=0;i<640;i+=32)ctx.fillRect(i,0,1,400);
      for(let i=0;i<400;i+=32)ctx.fillRect(0,i,640,1);
      ctx.beginPath();
      for(let i=-400;i<=400;i++)ctx.lineTo(...point(i/100));
      ctx.lineWidth=4;ctx.strokeStyle='#91ffdd';ctx.stroke();
      ctx.lineTo(608,400);ctx.lineTo(32,400);ctx.fillStyle='#295c7666';ctx.fill();
      ctx.beginPath();trail.forEach(v=>ctx.lineTo(...point(v)));
      ctx.strokeStyle='#ad98ff';ctx.lineWidth=2;ctx.stroke();
      trail.forEach(v=>dot(v,5,'#ad98ff'));dot(level.goal,15,'#ffb44c');dot(x,10,'#fff');
      const next=x-rate*level.d(x);
      if(!win&&Math.abs(next)<=4)dot(next,6,'#ff83b9');
      const i=levels.indexOf(level);
      if(win){records[i]=Math.min(records[i]??Infinity,steps);os.save('descent',records);}
      stats({Steps:steps,Loss:level.f(x).toFixed(3),Best:records[i]??'—'});
      step.disabled=win;
      undo.disabled=steps===0;
      label.firstChild.textContent='Rate '+rate.toFixed(2);
      report(win?'Goal reached in '+steps+(steps===1?' step':' steps')+'! Try a harder landscape.':
        'Step '+(steps+1)+' · '+(Math.abs(next)>4?'Overshoot! Lower the rate.':'Pink previews your next landing.'),win);
    }
    const step=action('Step',()=>{
      const x=trail.at(-1),next=x-rate*level.d(x);
      if(Math.abs(next)>4)return report('Off the chart! Lower the rate, then try again.');
      trail.push(next);paint();
    });
    const undo=action('Undo',()=>{trail.pop();paint();});
    const label=document.createElement('label');label.textContent='Rate';
    const slider=document.createElement('input');
    Object.assign(slider,{type:'range',min:1,max:120,step:1,value:15});
    slider.oninput=()=>{rate=slider.value/100;paint();};
    label.append(slider);controls.append(label);
    const restart=i=>{level=levels[i];trail=[level.start];paint();};
    const pick=options('Terrain',levels.map(l=>l.name),restart);
    action('Reset',()=>restart(pick.selectedIndex));restart(0);
  }

  function train(){
    board.className='play coach';
    const actions=['Wave','Dance','Nap'];
    const values=[0,0,0],counts=[0,0,0],rounds=[];
    const avatar=document.querySelector('#byte svg').cloneNode(true);
    avatar.querySelector('g').removeAttribute('id');
    const text=document.createElement('b');
    const history=document.createElement('div');history.className='trials';
    const meters=document.createElement('div');meters.className='rewards';
    board.append(text,avatar,history,meters);
    let choice,exploring;
    function paint(finished=false){
      stats({Trial:Math.min(10,rounds.length+1)+'/10',Rewards:rounds.filter(v=>v>0).length,Mode:finished?'Done':exploring?'Explore':'Exploit'});
      text.textContent=(finished?'Learned · ':'Byte chose ')+actions[choice];
      avatar.dataset.action=actions[choice];
      if(!reduced.matches){
        const poses=[['rotate(-16deg)','rotate(16deg)'],['translateY(-12px)','translateY(10px) rotate(-12deg)'],['rotate(75deg)','rotate(85deg)']];
        avatar.getAnimations?.().forEach(a=>a.cancel());
        avatar.animate?.(poses[choice].map(transform=>({transform})),{duration:370,iterations:4,direction:'alternate'});
      }
      history.replaceChildren();meters.replaceChildren();
      for(let i=0;i<10;i++){
        const mark=document.createElement('span');
        mark.textContent=rounds[i]===1?'+':rounds[i]===-1?'−':'·';
        mark.className=rounds[i]>0?'good':rounds[i]<0?'bad':'';
        history.append(mark);
      }
      actions.forEach((a,i)=>{
        const line=document.createElement('label'),bar=document.createElement('meter');
        bar.min=-1;bar.max=1;bar.value=values[i];
        line.append(a,bar,counts[i]?values[i].toFixed(2):'—');meters.append(line);
      });
    }
    function trial(){
      choice=counts.indexOf(0);
      exploring=choice>=0||Math.random()<.2;
      if(choice<0)choice=exploring?Math.floor(Math.random()*3):values.indexOf(Math.max(...values));
      paint();
      report(exploring?'Byte is sampling a trick. Reward the behavior you want.':'Byte picked the highest average reward. Is it right?');
    }
    function reward(v){
      values[choice]+=(v-values[choice])/++counts[choice];
      rounds.push(v);
      if(rounds.length===10){
        choice=values.indexOf(Math.max(...values));
        const favorite=actions[choice];
        os.save('trick',favorite);os.unlock('arcade');
        byte.say('I learned to '+favorite.toLowerCase()+'!');
        paint(true);
        report('Click Byte on the desktop to see the new trick.',true);
        controls.replaceChildren();action('Retrain',()=>q('[aria-pressed=true]').click());return;
      }
      trial();
    }
    action('Reward +1',()=>reward(1));action('Correct −1',()=>reward(-1));trial();
  }

  for(const [title,desc,fn,tag] of [
    ['Tic-tac-toe','You play X. Make three in a row before Byte. Perfect mode searches every reply.',crosses, 'Minimax'],
    ['Pathfinder','Build a maze from S to G. Blue marks visited tiles, mint the route. Mud costs five moves.',pathfinder,'Graph search'],
    ['Descent','Guide the white ball to the orange minimum. Adjust the learning rate to land in as few steps as possible.',gradient,'Gradient descent'],
    ['Train Byte','Teach Byte a favorite trick in ten trials. The bars track average reward per action.',train,'Reinforcement learning']
  ]){
    const tab=button(q('nav'),title,()=>{
      stop();
      for(const b of q('nav').children)b.setAttribute('aria-pressed',String(tab===b));
      q('small').textContent=tag;
      board.replaceChildren();controls.replaceChildren();q('h1').textContent=title;q('p').textContent=desc;fn();
    });
  }
  button(q('nav'),'Chess ↗',()=>open('chess'));
  q('nav').firstChild.click();
}
