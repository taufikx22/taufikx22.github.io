/* exported setupAbout */
/* global portfolioSkills */
function setupAbout(view) {
  const template=/** @type {HTMLTemplateElement} */(document.querySelector('#about'));
  view.append(template.content.cloneNode(true));
  const tabs = [...view.querySelectorAll('[role="tab"]')];
  function select(tab) {
    if(tab.id==='picks-tab')load();
    for (const item of tabs) {
      const selected = item === tab;
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
      view.querySelector('#' + item.getAttribute('aria-controls')).hidden = !selected;
    }
    tab.focus();
  }
  tabs.forEach((tab, index) => {
    tab.onclick = () => select(tab);
    tab.onkeydown = event => {
      const keys = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      };
      if (!Object.hasOwn(keys, event.key)) return;
      event.preventDefault();
      select(tabs[keys[event.key]]);
    };
  });

  const awards=view.querySelector('#achievements'),library=view.querySelector('#picks');
  let requested=false;
  function add(parent,tag,text,style){
    const el=document.createElement(tag);
    if(style)el.className=style;
    if(text)el.textContent=text;
    parent.append(el);
    return el;
  }
  const grid=view.querySelector('.skill-grid');
  for(const [group,skills] of portfolioSkills){
    const card=add(grid,'div');
    add(card,'h3',group);
    const tags=add(card,'ul');
    for(const skill of skills)add(tags,'li',skill);
  }
  for(const jump of view.querySelectorAll('[data-jump]')){
    const target=view.querySelector('#'+jump.dataset.jump);
    jump.onclick=()=>{
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    };
  }
  const art={
    awards:'<path fill="#6950bd" d="M3 0h4l2 5h-4zM10 0h4l-2 5H8z"/><path fill="#ffb34c" d="M5 5h7v2h2v6h-2v2H5v-2H3V7h2z"/><path fill="#fff8ca" d="M8 7h1v2h2v2H9v2H8v-2H6V9h2z"/>',
    posts:'<path fill="#fffef4" d="M2 1h10v14H2z"/><path stroke="#424785" d="M4 4h6M4 7h4M4 10h2"/><path fill="#ff916a" d="M6 13v-3l7-7 2 2-7 7z"/>',
    shelf:'<path fill="#ff9085" d="M1 2h4v12H1z"/><path fill="#7c68cb" d="M6 1h4v13H6z"/><path fill="#388689" d="M10 4l3-1 3 10-3 1z"/><path stroke="#fffad6" d="M1 5h4M6 10h4M6 12h4"/>'
  };
  function heading(parent,label,kind){
    const title=add(parent,'h2',label);
    title.insertAdjacentHTML('afterbegin',`<svg viewBox="-2 -2 20 20" aria-hidden="true" shape-rendering="crispEdges">${art[kind]}</svg>`);
  }
  function list(parent,items,empty){
    parent.replaceChildren();
    if(!items.length){add(parent,'p',empty,'shelf-empty');return;}
    for(const item of items){
      const card=add(parent,'div',null,'entry');
      if(item.date)add(card,'time',item.date);
      add(card,'h3',item.title);
      if(item.result)add(card,'strong',item.result,'award-result');
      if(item.author)add(card,'small',item.author);
      if(item.note)add(card,'p',item.note);
      if(item.body){
        const post=add(card,'details');
        add(post,'summary','Read post');
        add(post,'p',item.body,'post-text');
      }
      if(item.project){
        const button=add(card,'button',item.linkLabel||'View project →');
        button.dataset.open='works';
        button.dataset.project=item.project;
      }
      if(item.url && /^https?:\/\//i.test(item.url)){
        const link=add(card,'a',item.linkLabel||'Open link ↗');
        link.href=item.url;link.target='_blank';link.rel='noopener';
      }
    }
  }
  const highlights=JSON.parse(awards.querySelector('#profile-awards').textContent);
  awards.replaceChildren();
  awards.hidden=!highlights.length;
  view.querySelector('[data-jump=achievements]').hidden=awards.hidden;
  if(highlights.length){
    heading(awards,'Hackathon achievements','awards');
    list(add(awards,'div',null,'timeline'),highlights);
  }
  function render(data){
    library.replaceChildren();
    const columns=add(library,'div',null,'library');
    const blog=add(columns,'section'),picks=add(columns,'section');
    heading(blog,'My blog','posts');
    list(add(blog,'div'),data.posts,'No posts published yet.');
    heading(picks,'Reading picks','shelf');
    const filters=add(picks,'div',null,'formats');
    filters.setAttribute('role','group');
    filters.setAttribute('aria-label','Reading format');
    const shelf=add(picks,'div');
    shelf.setAttribute('aria-live','polite');
    const formats={books:'Books',manga:'Manga',lightNovels:'Light novels'};
    for(const [key,label] of Object.entries(formats)){
      const choice=add(filters,'button',label);
      choice.dataset.format=key;
      choice.onclick=()=>{
        for(const option of filters.children)option.setAttribute('aria-pressed',String(choice===option));
        list(shelf,data[key],'No picks in this category yet.');
      };
    }
    const first=Array.from(filters.children).find(b=>data[b.dataset.format].length);
    (first||filters.firstChild).click();
  }
  async function load(){
    if(requested)return;
    requested=true;
    library.textContent='Loading…';
    try{
      const response=await fetch('about.json',{cache:'no-cache'});
      if(!response.ok)throw Error(String(response.status));
      render(await response.json());
    }catch{
      requested=false;
      library.textContent='Couldn’t load this section. ';
      add(library,'button','Retry').onclick=load;
    }
  }
}
