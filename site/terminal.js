/* exported mountTerminal */
/* global virtualDrive */
function mountTerminal(view,open,os,getByte) {
  const log = document.createElement('div');
  log.setAttribute('role','log');
  const form = document.createElement('form');
  form.innerHTML = '<label><span></span><input aria-label="Command" maxlength="150" spellcheck="false" autocomplete="off" autocapitalize="off"></label><button>Run</button>';
  const input = form.querySelector('input');
  const history = [];
  let index = 0, cwd=[];
  function print(text) {
    const line = document.createElement('div');
    line.textContent = text;
    log.append(line);
    if (log.children.length > 80) log.firstChild.remove();
  }
  const commands = {
    files:'files',music:'music',arcade:'arcade',tasks:'processes',badges:'badges',weather:'settings',byte:'diagnostics',about:'about',works:'works',projects:'works',contact:'socials',
    socials:'socials',lab:'lab','train model':'lab',chess:'chess','play chess':'chess'
  };
  const bio = 'Taufik Hussain / Integrated M.Tech in Artificial Intelligence / VIT Bhopal';
  const info = 'Architecture    Human\nLearning rate   Adaptive\nTraining data   Books, bugs and experiments\nStatus          Still learning';
  const locationText=()=>virtualDrive.format(cwd);
  const prompt=()=> 'PS '+locationText()+'> ';
  const promptLabel=form.querySelector('span');
  promptLabel.textContent=prompt();
  const aliases={
    dir:'ls', 'get-childitem':'ls', 'get-location':'pwd',
    'set-location':'cd', type:'cat', 'get-content':'cat'
  };
  const usage={
    pwd:'pwd  —  Show the current virtual folder. Use cd to change it.',
    ls:'ls [folder]  —  List files and folders. Try ls /System32',
    cd:'cd [folder]  —  Change folder. Try cd ~/Documents, cd .. or cd /',
    cat:'cat <file>  —  Read a file. Try cat /readme.txt or cat /System32/personality.json',
    tree:'tree [folder]  —  Show a folder and its contents. Try tree ~'
  };
  const canonical=name=>Object.hasOwn(aliases,name)?aliases[name]:name;
  const help=[
    'Explore the virtual drive',
    ...Object.values(usage),
    'Aliases: dir, type, Get-Location, Set-Location, Get-Content, Get-ChildItem',
    'Use quotes for spaces, e.g. cat "/Recycle Bin/abandoned_ideas.txt"',
    '',
    'Portfolio   whoami   skills   model --info   ask <topic>',
    'Apps        about   works   socials   contact   lab   chess   arcade   music',
    'Desktop     files   tasks   weather   theme   byte   badges',
    'Shell       help <command>   clear   exit'
  ].join('\n');
  print('TFKX22 Shell  /  Portfolio simulator • virtual files only');
  print('Start with ls, cat readme.txt or skills. Type help for commands. ↑ and ↓ recall history.');
  function drive(verb,raw){
    if(verb==='pwd')return print(raw?usage.pwd:locationText());
    if(/^["']/.test(raw)){
      if(raw.length<2||raw.at(-1)!==raw[0])return print('Close the quote around the path.');
      raw=raw.slice(1,-1);
    }
    if(verb==='cat'&&!raw)return print(usage.cat);
    if(verb==='cat'&&raw==='.model.pkl')return print(info);
    const path=verb==='cd'&&!raw?'~':raw;
    const found=virtualDrive.resolve(cwd,path);
    if(!found)return print('Path not found: '+path+'. Try ls or tree / to see available paths.');
    const {parts,node}=found;
    const full=virtualDrive.format(parts);
    if(typeof node==='string'){
      if(verb==='cd')return print(full+' is a file. Try cat "'+full+'".');
      if(verb!=='cat')return print(full);
      if(node.startsWith('app:')){
        const name=Object.keys(commands).find(key=>commands[key]===node.slice(4));
        return print('Application shortcut. Run '+(name||'files')+' to open it.');
      }
      os.unlock('secret');
      return print(node);
    }
    if(verb==='cat')return print(full+' is a folder. Try ls "'+full+'" and then cat <file>.');
    if(verb==='cd'){
      cwd=parts;
      promptLabel.textContent=prompt();
      return print(full);
    }
    if(verb==='tree')return print(full+'\n'+(virtualDrive.tree(node)||'Empty folder'));
    const entries=Object.entries(node).map(([name,value])=>typeof value==='string'?name:name+'/');
    return print(entries.join('   ')||'Empty folder');
  }
  function run(raw) {
    const cmd=raw.toLowerCase().replace(/\s+/g,' ');
    if(Object.hasOwn(commands,cmd))return open(commands[cmd]);
    const word=cmd.split(' ')[0],verb=canonical(word);
    const path=raw.slice(word.length).trim();
    if(Object.hasOwn(usage,verb))return drive(verb,path);
    if(verb==='help'){
      const name=canonical(path.toLowerCase());
      return print(Object.hasOwn(usage,name)?usage[name]:help);
    }
    switch (cmd) {
      case 'model.pkl': case 'model --info': return print(info);
      case 'whoami': return print(bio);
      case 'skills': return print(virtualDrive.skills);
      case 'theme': return print('Tokyo / '+getByte().theme());
      case 'clear': case 'cls': return log.replaceChildren();
      case 'exit': return view.closest('.panel').querySelector('.close').click();
      case 'sudo make me a sandwich':
        os.unlock('secret');
        print('     ▄████████▄\n     ▀▀▀▀▀▀▀▀▀▀\n     ░▒▓▒░▒▓▒░▒\n     ▀████████▀\nSandwich compiled.');
        return getByte().say('Root privileges taste like toast.');
      case 'rm -rf /':
        print('SIMULATION / deleting universe…\nAccess denied by a 40-pixel robot. All files safe.');
        return getByte().say('Nice try.');
      default:
        if (cmd==='ask')return print('Try ask skills, ask education, ask projects or ask contact.');
        if (cmd.startsWith('ask ')) {
          if (/skills|technology|stack/.test(cmd)) return print(virtualDrive.skills);
          if (/chess/.test(cmd)) return print('Open Chess → Engine to inspect the computer’s decisions.');
          if (/contact|email|github/.test(cmd)) return print('Run contact to open Socials.');
          if (/project|built|work/.test(cmd)) return print('Run works for the project list, or lab for interactive demos.');
          if (/study|studies|taufik|education/.test(cmd)) return print(bio);
          return print('Local keyword lookup. Try education, projects, chess or contact.');
        }
        print('Unknown command. Try help.');
    }
  }
  form.onsubmit = event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    history.push(text);
    index = history.length;
    input.value = '';
    print(prompt() + text);
    run(text);
    if (view.closest('.front')) { input.focus(); form.scrollIntoView({block:'nearest'}); }
  };
  input.onkeydown = event => {
    if (!['ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    index = Math.max(0,Math.min(history.length,index+(event.key === 'ArrowUp' ? -1 : 1)));
    input.value = history[index] || '';
  };
  view.append(log,form);
  if(view.closest('.front')) input.focus();
}
