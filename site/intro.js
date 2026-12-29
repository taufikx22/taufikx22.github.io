/* exported computer */
const computer = (() => {
  const version = new URL(/** @type {HTMLScriptElement} */ (document.currentScript).src).search;
  const find = selector => document.querySelector(selector);
  const intro = find('#intro');
  const desk = find('#desk');
  const scene = find('#scene');
  const power = find('#power');
  const hint = find('#hint');
  const instruction = hint.innerHTML;
  const glass = find('#glass');
  const logo = find('#glass img');
  const canvas = find('#glass canvas');
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(canvas.width, canvas.height);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let phase, events, frame, idleTimer, start, lastNoise, ready;

  function noise(strength) {
    const data = pixels.data;
    for (let i=0; i<data.length; i+=4) {
      const v = Math.random() ** 2 * strength;
      data[i] = v * .46;
      data[i+1] = v;
      data[i+2] = v * .72;
      data[i+3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
  }

  function idle() {
    noise(36);
    if (!motion.matches) idleTimer = setTimeout(idle, 90);
  }

  function animate(now) {
    const t = now - start;
    if (t < 650) {
      if (now - lastNoise >= 43) {
        noise(160);
        lastNoise = now;
      }
    } else {
      canvas.hidden = true;
      logo.hidden = false;
      logo.style.opacity = t < 740 || (t > 910 && t < 1000) ? '.22' : '1';
      logo.style.transform = t < 920 ? 'translateX(' + (Math.random()*6-3) + 'px)' : '';
    }
    // Hold the stable wordmark if the desktop script is still in transit.
    if (t >= 1850 && ready) {
      const p = Math.min(1, (t - 1850) / 1000);
      const ease = p*p*(3-2*p);
      const zoom = 1.2 * Math.max(innerWidth/glass.offsetWidth, innerHeight/glass.offsetHeight);
      // Portrait layout already centers the glass horizontally.
      const x = innerWidth <= innerHeight ? 0 : (836-817)/1672;
      const y = (470.5-389)/941;
      scene.style.transform = 'translate(' + 100*x*ease + '%,' + 100*y*ease + '%) scale(' + zoom**ease + ')';
      intro.style.opacity = String(Math.min(1, 4*(1-p)));
      if (p === 1) return enter();
    }
    frame = requestAnimationFrame(animate);
  }

  let loading;
  function loadDesktop() {
    if (!loading) {
      loading = new Promise((resolve,reject) => {
        const script = document.createElement('script');
        script.src = 'desktop.js'+version;
        script.onload = resolve;
        script.onerror = () => { loading=null; reject(Error('desktop.js')); };
        document.head.append(script);
      });
    }
    return loading;
  }

  function stop() {
    clearTimeout(idleTimer);
    cancelAnimationFrame(frame);
    events?.abort();
  }

  function retry() {
    replay();
    hint.textContent = 'Connection interrupted. Retry';
    hint.focus();
  }

  async function enter() {
    if (phase === 'loading' || phase === 'desktop') return;
    phase = 'loading';
    stop();
    try { await loadDesktop(); }
    catch { return retry(); }
    phase = 'desktop';
    intro.hidden = true;
    desk.hidden = desk.inert = false;
    document.dispatchEvent(new Event('desk-ready'));
    find('#start').focus({preventScroll:true});
  }

  function boot() {
    if (phase !== 'idle') return;
    if (motion.matches) return enter();
    phase = 'boot';
    clearTimeout(idleTimer);
    hint.hidden = true;
    power.hidden = true;
    desk.inert = true;
    desk.hidden = false;
    ready = false;
    start = performance.now();
    lastNoise = -Infinity;
    animate(start);
    loadDesktop().then(() => {
      if (phase !== 'boot') return;
      start = Math.max(start, performance.now()-1850);
      ready = true;
    }, () => { if (phase === 'boot') retry(); });
  }

  function replay() {
    stop();
    phase = 'idle';
    desk.hidden = true;
    intro.hidden = hint.hidden = power.hidden = canvas.hidden = false;
    logo.hidden = true;
    hint.innerHTML = instruction;
    intro.style.opacity = scene.style.transform = '';
    events = new AbortController();
    const options = {signal:events.signal};
    power.addEventListener('click', boot, options);
    power.addEventListener('wheel', boot, options);
    power.addEventListener('pointermove', event => {
      if (event.buttons) boot();
    }, options);
    hint.addEventListener('click', boot, options);
    find('#skip').addEventListener('click', enter, options);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') enter();
      if (['Enter', ' '].includes(event.key) && !(event.target instanceof Element && event.target.closest('button'))) {
        event.preventDefault();
        if (!event.repeat) boot();
      }
    }, options);
    motion.addEventListener?.('change', () => {
      if (phase === 'boot') enter();
      else replay();
    }, options);
    idle();
  }

  const app = new URLSearchParams(location.search).get('app');
  if (['music','about','works','terminal'].includes(app)) {
    enter().then(() => {
      /** @type {Window & {os?:{openApp(id:string):void}}} */
      const desktop = window;
      if (phase === 'desktop') desktop.os.openApp(app);
    });
  } else replay();
  return { replay };
})();
