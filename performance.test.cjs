const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname,'site');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
const size = name => fs.statSync(path.join(root,name)).size;
const html = read('index.html');
const shell = ['index.html',...Array.from(html.matchAll(/(?:src|href)="([^"]+\.(?:css|js))(?:\?[^"]*)?"/g), m=>m[1])];
assert.ok(shell.includes('intro.js') && shell.includes('style.css'));
assert.ok(!shell.some(f=>/chess|lab|terminal|arcade|music|socials|moon|digit-/.test(f)), 'Keep extra apps off the initial path');
assert.ok(size('digit-model.js')+size('digit-reader.js')<25000);
assert.ok(!read('style.css').includes('.png'));
for (const [suffix, budget, total] of [['-small',75000,135000],['',140000,270000]]) {
  const first = shell.reduce((sum,f)=>sum+size(f),0)+size('assets/office'+suffix+'.webp')+size('assets/tfkx22.svg');
  const desktop = first+size('desktop.js')+size('landscape.js')+size('companion.js')+size('assets/tokyo'+suffix+'.webp');
  console.log(suffix || 'large', {first, desktop});
  assert.ok(first <= budget && desktop <= total);
}
