function mountSocials(view){
  view.className='contacts';
  view.innerHTML='<h1>Get in touch</h1>';
  const links=[
    ['GitHub','@taufikx22','https://github.com/taufikx22','#c2afff',
      'M2 2h2v1h2v1h4V3h2V2h2v5h1v4h-2v1h-3v3H6v-2H3v-1H2v-2h1v1h1v1h2v-1H3v-1H1V7h1zM4 6v3h2V6zM10 6v3h2V6z'],
    ['LinkedIn','/in/taufikhussainx22','https://linkedin.com/in/taufikhussainx22','#84cdff',
      'M1 1h3v3H1zM1 6h3v9H1zM6 6h3v1h1V6h3v1h1v1h1v7h-3V9H9v6H6z'],
    ['Instagram','@taufikx22','https://www.instagram.com/taufikx22/','#ff9dc7',
      'M3 0h10v1h2v2h1v10h-1v2h-2v1H3v-1H1v-2H0V3h1V1h2zM3 2v1H2v10h1v1h10v-1h1V3h-1V2zM6 4h4v1h1v1h1v4h-1v1h-1v1H6v-1H5v-1H4V6h1V5h1zM6 6v4h4V6zM11 3h2v2h-2z'],
    ['X','@tfkx22','https://x.com/tfkx22','#9ff1d8',
      'M0 1h5v1H0zM13 1h2v1H13zM1 2h2v1H1zM4 2h2v1H4zM12 2h2v1H12zM2 3h2v1H2zM5 3h2v1H5zM11 3h2v1H11zM3 4h2v1H3zM6 4h2v1H6zM10 4h2v1H10zM4 5h2v1H4zM7 5h4v1H7zM5 6h2v1H5zM8 6h2v1H8zM6 7h5v1H6zM5 8h2v1H5zM8 8h1v1H8zM10 8h2v1H10zM4 9h2v1H4zM8 9h2v1H8zM11 9h2v1H11zM3 10h2v1H3zM9 10h2v1H9zM12 10h2v1H12zM2 11h2v1H2zM10 11h2v1H10zM13 11h2v1H13zM1 12h2v1H1zM11 12h4v1H11zM0 13h2v1H0zM12 13h3v1H12z'],
    ['Email','hussaintaufik@gmail.com','mailto:hussaintaufik@gmail.com','#ffba91',
      'M0 2h16v12H0zM2 4v1h2v1h2v1h4V6h2V5h2V4zM2 7v5h12V7h-2v1h-2v1H6V8H4V7z']
  ];
  for(const [name,handle,href,color,path] of links){
    const a=document.createElement('a');
    a.href=href;
    if(href.startsWith('https')){a.target='_blank';a.rel='noopener';}
    a.innerHTML=`<svg viewBox="-4 -4 24 24" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="-4" y="-4" width="24" height="24" fill="${color}"/>
      <path fill="#151738" fill-rule="evenodd" d="${path}"/></svg>
      <span><strong>${name}</strong><small>${handle}</small></span><b aria-hidden="true">↗</b>`;
    view.append(a);
  }
}
