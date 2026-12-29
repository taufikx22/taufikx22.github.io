// Loaded only when someone finds the crescent.
function showMoon(){
  if(document.querySelector('#moonlight'))return;
  const sky=document.createElement('dialog');
  sky.id='moonlight';
  sky.setAttribute('aria-labelledby','dedication');
  sky.classList.toggle('still',document.querySelector('#pal').classList.contains('still'));
  const points=[[160,103],[146,89],[127,89],[113,105],[114,125],[132,144],
    [160,169],[188,144],[206,125],[207,105],[193,89],[174,89]];
  const stars=points.map(([x,y],i)=>`<path style="--i:${i}" transform="translate(${x} ${y})"
    d="M-1-5h2v3h1v1h3v2H2v1H1v3h-2V2h-1V1h-3v-2h3v-1h1z"/>`).join('');
  sky.innerHTML=`<div class="night-sky" aria-hidden="true"></div>
    <section>
      <svg viewBox="0 0 320 205" aria-hidden="true">
        <path class="crescent" d="M152 8h20v4h9v5h5v6h5v11h4v16h-4v10h-6v6h-8v5h-12v3h-14v-4h-10v-4h-6v-5h12v-3h11v-5h6v-7h4V29h-4v-9h-5v-6h-7z"/>
        <path class="thread" pathLength="1" d="M${points.join(' ')}Z"/>
        <g class="stars">${stars}</g>
      </svg>
      <p id="dedication">For the one who made<br>the moon mean more.</p>
    </section>
    <button aria-label="Return to desktop" autofocus>Return ↵</button>`;
  const field=sky.querySelector('.night-sky');
  for(let i=0;i<64;i++){
    const spark=document.createElement('i');
    spark.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;animation-delay:-'+(i%9)/3+'s';
    field.append(spark);
  }
  const dismiss=()=>{
    clearTimeout(timeout);
    sky.remove();
    document.querySelector('#moon').focus({preventScroll:true});
  };
  const timeout=setTimeout(dismiss,18000);
  sky.onclick=dismiss;
  sky.oncancel=dismiss;
  sky.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();dismiss();}};
  document.body.append(sky);
  if(sky.showModal)sky.showModal();
  else sky.setAttribute('open','');
}
