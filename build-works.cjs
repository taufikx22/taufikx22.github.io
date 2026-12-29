// @ts-check
// Build the public subset from the owner's handover. Do not ship audit notes.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const source = require('./portfolio-projects.json');
const {achievements} = require('./site/about.json');

/** @typedef {typeof source.projects[number]} RecordFromHandover */
/** @typedef {{title:string,url:string,description:string,summary?:string,featured?:boolean,
 * category?:string,maturity?:string,technologies?:string[],highlights?:string[],context?:string,
 * architecture?:string,results?:string,demo?:string,demoLabel?:string,checked?:string,
 * image?:{src:string,alt:string,kind:string}}} Work */

// Only these reviewed README assets have corresponding local copies.
const artwork = new Map([
  ['atlasgraph',['docs/design/atlasgraph-logo.svg','AtlasGraph logo']],
  ['flam-project',['public/dashboard_preview.png','PULSE60 dashboard with simulated telemetry, frame rate and latency panels']],
  ['driftguard',['docs/screenshots/release-gate-ui.png','DriftGuard release gate comparing two model runs and listing regression evidence']],
  ['tracesleuth',['docs/assets/screenshot-workbench.png','TraceSleuth workbench with an incident list and nested trace spans']],
  ['lumendocs',['docs/workspace.png','LumenDocs chat workspace with file attachments, model selection and document prompts']],
  ['todo',['documentation/screenshots/landing_page.jpg','Books arranged on shelves for current, planned and finished reading']]
]);
const context = new Map([
  ['atlasgraph','The included benchmark uses synthetic documents and deterministic generation.'],
  ['docufoundry','OCR is optional. The included benchmark uses synthetic data.'],
  ['flam-project','The dashboard uses simulated telemetry and demo sign-in profiles.'],
  ['pragati','Translation is experimental and disabled in this prototype.'],
  ['tracesleuth','The investigation workflow runs against a controlled demonstration pipeline.'],
  ['multimodal-campaign-budget-agent','Competition prototype for HackerRank Orchestrate, December 2026.'],
  ['verdictlab','The default experiment uses synthetic examples and simulated judges.'],
  ['verihealth-ai','The map verification step is a placeholder.']
]);

/** @param {RecordFromHandover} p @returns {Work} */
function project(p) {
  const repo = source.repository_inventory.find(r=>r.repository_url===p.repository_url);
  assert.ok(repo && !repo.fork && repo.display, 'Check ownership and visibility for '+p.id);
  assert.equal(p.repository_url,source.owner.github_url+'/'+p.repository_name);
  assert.ok(p.name && p.short_description && p.description && p.technologies.length);
  /** @type {Work} */
  const item = {
    title:p.name, url:p.repository_url, featured:p.featured, category:p.category,
    maturity:p.maturity, summary:p.short_description, description:p.description,
    technologies:p.technologies, highlights:p.highlights, context:context.get(p.id)
  };
  const award=achievements.find(a=>a.project===p.repository_name);
  if(award?.result)item.results=[award.title+' ('+award.date+')',award.result,award.note].join('\n');
  const d=p.deployment;
  if(d.status==='page_reachable' && d.url){
    assert.equal(new URL(d.url).protocol,'https:');
    item.demo=d.url;
    item.checked=d.checked_on;
  }
  const art=artwork.get(p.id);
  if(art){
    const [file,alt]=art;
    const asset=p.asset_candidates.find(a=>a.path===file);
    assert.ok(asset,'Missing README source for '+p.id);
    const logo=asset.type==='logo';
    const src='assets/works/'+p.id+(logo?'.svg':'.webp');
    assert.ok(fs.existsSync(path.join(__dirname,'site',src)),src);
    item.image={src,alt,kind:logo?'logo':'screenshot'};
  }
  return item;
}

const visible=source.projects.filter(p=>p.display).sort((a,b)=>a.sort_order-b.sort_order);
assert.equal(new Set(visible.map(p=>p.repository_url.toLowerCase())).size,visible.length,'Duplicate repository');
assert.equal(new Set(visible.map(p=>p.id)).size,visible.length,'Duplicate id');
const works=visible.map(project);
const file=path.join(__dirname,'site','projects.json');
const output=JSON.stringify(works,null,2)+'\n';
// Keep the initial profile independent of the Library request.
const index=path.join(__dirname,'site','index.html');
const html=fs.readFileSync(index,'utf8');
const marker=/(<script type="application\/json" id="profile-awards">)[\s\S]*?(<\/script>)/;
assert.match(html,marker);
const snapshot=JSON.stringify(achievements).replace(/</g,'\\u003c');
const updated=html.replace(marker,(_,start,end)=>start+snapshot+end);
if(process.argv.includes('--check')){
  assert.equal(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n'),output,'Works differs from the source. Review edits before rebuilding.');
  assert.ok(updated===html,'Rebuild the profile highlights with node build-works.cjs');
}else{
  fs.writeFileSync(file,output);
  if(updated!==html)fs.writeFileSync(index,updated);
}
console.log(works.length,'projects,',works.filter(p=>p.featured).length,'featured,',works.filter(p=>p.demo).length,'demo links');
