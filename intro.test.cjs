const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');

async function test() {
  const read = file => fs.readFileSync('site/'+file, 'utf8');
  const {window:w} = new JSDOM(read('index.html'), {
    url:'http://localhost/', runScripts:'outside-only'
  });
  const doc = w.document;
  const q = selector => doc.querySelector(selector);
  let now = 0, frame, count = 0, peak;
  const motion = new w.EventTarget();
  w.matchMedia = () => motion;
  w.performance.now = () => now;
  w.requestAnimationFrame = fn => { frame = fn; return 1; };
  w.cancelAnimationFrame = () => { frame = null; };
  w.HTMLCanvasElement.prototype.getContext = () => ({
    createImageData:(x,y) => ({data:new Uint8ClampedArray(x*y*4)}),
    putImageData:({data}) => { peak = Math.max(...data.filter((_,i)=>i%4===1)); }
  });
  Object.defineProperty(doc,'currentScript',{value:q('script')});
  doc.addEventListener('desk-ready', () => count++);
  const replay = w.eval(read('intro.js')+'\ncomputer.replay');
  const key = key => doc.body.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true}));
  const tick = time => { now = time; frame(time); };
  const scene = q('#scene'), logo = q('#glass img');
  function resize(width,height) {
    w.innerWidth = width;
    w.innerHeight = height;
    const scale = Math.min(Math.max(width/1672,height/941),3*width/1672,2*height/1672);
    Object.defineProperties(q('#glass'),{
      offsetWidth:{configurable:true,value:368*scale},
      offsetHeight:{configurable:true,value:270*scale}
    });
  }
  async function finished(n) {
    await Promise.resolve();
    assert.equal(count,n);
    assert.ok(q('#intro').hidden && !q('#desk').hidden && !q('#desk').inert);
    assert.equal(doc.activeElement,q('#start'));
    assert.ok(!frame);
    key('Enter');
    assert.ok(!frame);
    replay();
    assert.equal(scene.style.transform,'');
    assert.ok(!q('#power').hidden && logo.hidden && !q('#glass canvas').hidden);
  }

  resize(1440,900);
  assert.equal(peak,36);
  q('#power').click();
  assert.ok(q('#desk').inert);
  q('script[src*="desktop.js"]').onload();
  await Promise.resolve();
  tick(649);
  assert.ok(logo.hidden && peak === 160);
  tick(650);
  assert.equal(logo.style.opacity,'0.22');
  assert.ok(!logo.hidden && q('#glass canvas').hidden);
  tick(740);
  assert.equal(logo.style.opacity,'1');
  tick(930);
  assert.equal(logo.style.opacity,'0.22');
  tick(1000);
  assert.equal(logo.style.opacity,'1');
  assert.equal(logo.style.transform,'');
  tick(1849);
  assert.equal(scene.style.transform,'');
  tick(2350);
  assert.match(scene.style.transform,/translate\(0\.56/);
  resize(390,844);
  tick(2600);
  assert.match(scene.style.transform,/translate\(0%,/);
  assert.equal(q('#intro').style.opacity,'1');
  tick(2725);
  assert.equal(q('#intro').style.opacity,'0.5');
  tick(2850);
  await finished(1);
  q('#power').dispatchEvent(new w.WheelEvent('wheel',{deltaY:3}));
  await Promise.resolve();
  tick(now+2200);
  assert.ok(scene.style.transform);
  q('#skip').click();
  key('Escape');
  await finished(2);
  let n = 2;
  for (const activate of [
    () => q('#power').dispatchEvent(new w.MouseEvent('pointermove',{buttons:1})),
    () => key('Enter'), () => key(' ')
  ]) {
    activate();
    assert.ok(frame);
    key('Escape');
    await finished(++n);
  }
  motion.matches = true;
  motion.dispatchEvent(new w.Event('change'));
  q('#power').click();
  assert.ok(!frame);
  await finished(++n);
  assert.equal(doc.querySelectorAll('script[src*="desktop.js"]').length,1);
  w.close();
  console.log('CRT timing, resize, input, skip, replay and reduced motion passed');
}
test().catch(error => { console.error(error); process.exit(1); });
