// The original scene is 1536 × 1024. Match its cover crop on every viewport.
const landscape = (() => {
  const layer = document.createElement('canvas');
  layer.id = 'landscape';
  layer.setAttribute('aria-hidden','true');
  document.querySelector('#sky').before(layer);
  const ctx = layer.getContext('2d',{willReadFrequently:true});
  let revision=0, previous='';
  function daylight(day) {
    const {width,height}=layer;
    const frame=ctx.getImageData(0,0,width,height), pixels=frame.data;
    for(let row=0;row<height;row++){
      const y=row*1024/height, h=Math.min(1,y/600);
      const base=18+170*h**2.7;
      for(let col=0;col<width;col++){
        const x=col*1536/width, i=(row*width+col)*4;
        const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
        // Keep the tower, aerials, mountain ridges and city separate from the sky.
        const tower=y>91 && y<760 && Math.abs(x-1270)<(y<190?9:y<248?12:y<370?22:y<500?31:Math.max(44,(y-505)*.42))
          && r>125 && (g>140||g<52||r>245&&b<50);
        const ridge=y>550 && b>r*.52 && y>548+Math.max(0,Math.abs(x-740)-22)*.32;
        const city=y>628 || (y>555 && b>r*.8) || ridge;
        if(tower || city || (y>185 && b<64 && r<90) || r<base*.38&&y>340){
          if(day && !tower){
            pixels[i]=r*.62+g*.22+12;
            pixels[i+1]=g*.78+b*.36+11;
            pixels[i+2]=b*.93+28;
          }
          continue;
        }
        const cloud=Math.min(1,Math.max(0,(r-base)/145));
        const glow=day?0:Math.max(0,1-Math.hypot((x-988)/650,(y-486)/350));
        const moon=x>1038&&x<1110&&y<152&&y>68;
        const k=moon||y<160&&g>92 ? 0 : cloud;
        if(day){
          pixels[i]=31+150*h+100*k;
          pixels[i+1]=115+103*h+75*k;
          pixels[i+2]=200+49*h+42*k;
        }else{
          pixels[i]=65+190*h+107*k+glow*60;
          pixels[i+1]=58+113*h+35*k+glow*45;
          pixels[i+2]=137+9*h+35*k-38*glow;
        }
      }
    }
    ctx.putImageData(frame,0,0);
  }

  function snow(light) {
    const night=['night','midnight'].includes(light);
    const ice=night?'#b9cbff':'#fffafa',shade=night?'#687dc7':'#a5c6ed';
    ctx.save();
    ctx.scale(layer.width/1536,layer.height/1024);
    // Broken ridges and narrow tongues follow Fuji's existing slopes.
    function shape(color,points){
      ctx.fillStyle=color;
      ctx.beginPath();
      for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
      ctx.closePath();ctx.fill();
    }
    shape(shade,[593,609,665,579,720,553,766,553,806,574,861,599,901,612,834,604,791,584,809,607,757,584,773,611,740,585,714,610,721,587,662,610,689,585,634,606,653,593]);
    shape(ice,[606,604,679,574,720,553,766,553,799,571,840,590,790,576,811,591,751,561,781,591,741,572,713,599,730,564,668,601,715,561,649,594,668,580]);
    // Roof ledges, railings, water tanks and the two observatories.
    const ledges=[
      [0,501,66],[137,444,59],[192,531,24],[0,548,225],[24,681,56],
      [276,643,63],[337,772,50],[338,855,174],[473,727,62],[480,772,201],
      [565,729,75],[799,773,71],[938,871,100],[1043,904,167],[1210,959,84],
      [1295,886,85],[1353,843,50],[1404,823,118],[1458,657,78],[1406,562,54],
      [1363,615,31],[1228,508,85],[1242,436,56],[1105,591,50],[965,655,41],
      [1046,705,92],[777,666,40],[316,884,578],[0,992,777],[1249,728,32]
    ];
    for (const [x,y,length] of ledges){
      const thick=y<720&&x>345?4:7;
      ctx.fillStyle=shade;ctx.fillRect(x-1,y-1,length+2,3);
      ctx.fillStyle=ice;
      for(let n=0;n<length;n+=4){
        const depth=Math.round(thick*(.72+.17*Math.sin(n*.19)+.2*Math.sin(x+n*.041)));
        ctx.fillRect(x+n,y-depth,Math.min(4,length-n),depth);
        if((x+n)%31===0)ctx.fillRect(x+n,y,2,depth+2);
      }
    }
    ctx.restore();
  }
  const moon=document.createElement('button');
  moon.id='moon';
  moon.setAttribute('aria-label','Moon');
  const desk=document.querySelector('#desk');
  desk.append(moon);
  let lastTap=-Infinity, taps=0;
  async function reveal(){
    if(moon.hidden)return;
    try{
      await Promise.all([os.resource('moon.js'),os.resource('moon.css')]);
      if(!moon.hidden&&!desk.hidden&&!desk.inert)showMoon();
    }catch{byte.say('The sky didn’t load. Try again.');}
  }
  const reset=()=>{taps=0;};
  moon.onblur=reset;
  document.addEventListener('visibilitychange',reset);
  document.addEventListener('pointerdown',e=>{if(e.target!==moon)reset();});
  moon.onkeydown=e=>{if(e.repeat)e.preventDefault();};
  moon.onclick=e=>{
    if(moon.hidden)return;
    const gap=e.timeStamp-lastTap;
    lastTap=e.timeStamp;
    if(taps===3 && gap>=1000 && gap<=3500)taps=4;
    else if(gap>700 || !taps)taps=1;
    else if(taps===3)taps=-1;
    else if(taps>0)taps++;
    if(taps===7){reset();reveal();}
  };
  function locate(light){
    moon.hidden=light==='day'||light==='dawn';
    if(moon.hidden)reset();
    const h=Math.max(innerHeight,innerWidth/1.5);
    const crop=(h-innerHeight)/2;
    const y=h*59/560-crop;
    const clipped=y<-.033*h;
    const shift=moon.hidden||clipped?0:Math.max(0,h*.04-y);
    desk.style.setProperty('--crop',shift?'calc(50% + '+shift+'px)':'50%');
    const size=Math.max(48,h*.08);
    moon.style.width=moon.style.height=size+'px';
    moon.style.left=(clipped?innerWidth*.67:innerWidth*.8-h*85/560)+'px';
    moon.style.top=(clipped?innerHeight*.14:y+shift)+'px';
    moon.classList.toggle('crescent',clipped);
  }
  return async (light,weather)=>{
    locate(light);
    const winter=weather==='snow'||weather==='christmas';
    const small=matchMedia('(max-width:700px)').matches;
    const key=[light,winter,small].join('/');
    if(previous===key)return;
    previous=key;
    const request=++revision;
    layer.hidden=true;
    const bright=light==='day'||light==='dawn';
    if(!bright&&!winter)return;
    const img=new Image();
    img.src=small?'assets/tokyo-small.webp':'assets/tokyo.webp';
    try { await img.decode(); } catch { previous='';return; }
    if(request!==revision)return;
    layer.width=img.naturalWidth;layer.height=img.naturalHeight;
    if(bright){
      ctx.drawImage(img,0,0);
      try { daylight(light==='day'); } catch { ctx.clearRect(0,0,layer.width,layer.height); }
    }
    if(winter)snow(light);
    layer.hidden=false;
  };
})();
