/* exported virtualDrive */
/* global portfolioSkills */
// A fictional filesystem shared by the shell and explorer. No device access.
const virtualDrive = (() => {
  const skills=portfolioSkills.map(([group,items])=>group+'  —  '+items.join(', ')).join('\n');
  const readme='Welcome to Taufik’s portfolio.\nRun works to browse projects, about for my profile or lab for interactive AI demos.\nTry cat /skills.txt or cd ~/Documents.';
  const format=parts=>'C:/'+parts.join('/');
  const root = {
    'readme.txt':readme,'skills.txt':skills,
    Users:{Taufik:{
      Documents:{'readme.txt':readme,'skills.txt':skills},
      Works:{'index.url':'app:works'},Books:{},Manga:{},
      Definitely_Not_Secret:{'note.txt':'If you found this, you have graduated from clicking icons.'}
    }},
    System32:{'byte.exe':'app:diagnostics','personality.json':'{"curiosity": 100, "likes": "toast"}','model.pkl':'Architecture: Human. Trained on bugs and books.'},
    'Recycle Bin':{'abandoned_ideas.txt':'A smart alarm clock that negotiates with me.','final_final_v7.py':'# TODO: rename to final_final_v8.py','sleep_schedule.exe':'File missing since the first semester.'},
    Applications:{'Lab.exe':'app:lab','Chess.exe':'app:chess','Arcade.exe':'app:arcade','Music.exe':'app:music'}
  };
  function resolve(cwd,raw='') {
    const path=raw.replaceAll('\\','/').replace(/^c:/i,'/').replace(/^~(?=\/|$)/,'/Users/Taufik');
    const parts=path.startsWith('/')?[]:[...cwd];
    let node=parts.reduce((obj,k)=>obj[k],root);
    for(const part of path.split('/')) {
      if(typeof node==='string')return null;
      if(!part||part==='.')continue;
      if(part==='..') {
        parts.pop();node=parts.reduce((obj,k)=>obj[k],root);continue;
      }
      const key=Object.keys(node).find(k=>k.toLowerCase()===part.toLowerCase());
      if(!key)return null;
      parts.push(key);node=node[key];
    }
    return {parts,node};
  }
  /** @param {object} node @returns {string} */
  function tree(node=root,indent='') {
    return Object.entries(node).map(([name,child])=>indent+name+(typeof child==='string'?'':'/\n'+tree(child,indent+'  '))).join('\n');
  }
  return {root,resolve,tree,format,skills};
})();
