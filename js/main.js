// Wires the document to the scene. The document works fine without this file.
const root = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const stops = $$('.stop'), ids = stops.map((s) => s.id), canvas = $('#space'), pinsEl = $('#pins'), hint = $('#hint'), mode = $('#mode'), live = $('#live');
const mq = matchMedia('(prefers-reduced-motion: reduce)'), reduced = () => mq.matches;
const ALIAS = { home: 'system', projects: 'alter-ego', '': 'system' };
let sc = null, cur = null, open = null, planted = false;

const target = () => { const h = decodeURIComponent(location.hash.slice(1)); const id = ALIAS[h] ?? h; return ids.includes(id) ? id : 'system'; };
const save = (v) => { try { localStorage.setItem('view', v); } catch {} };
const is3d = () => root.classList.contains('is3d');

function mark(id) {
  root.dataset.stop = id;
  $$('.dock a').forEach((a) => (a.dataset.go === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  $('meta[name=theme-color]').content = getComputedStyle($('#' + id)).getPropertyValue('--sky1').trim();
}

/* ---------- pins ---------- */
function buildPins() {
  for (const w of sc.worlds) {
    const n = document.createElement('a'); n.className = 'pin name'; n.href = '#' + w.id; n.tabIndex = -1; n.setAttribute('aria-hidden', 'true');
    n.innerHTML = '<span></span>'; n.firstChild.textContent = $('#' + w.id).dataset.name; pinsEl.append(n); w.nameEl = n;
    n.onpointerenter = () => { sc.hover = w; }; n.onpointerleave = () => { sc.hover = null; };
    for (const p of w.pins) {
      const b = document.createElement(p.href ? 'a' : 'button'); b.className = 'pin'; if (p.href) { b.href = p.href; if (/^http/.test(p.href)) { b.target = '_blank'; b.rel = 'noopener'; } } else { b.type = 'button'; if (p.note) b.setAttribute('aria-expanded', 'false'); }
      const s = document.createElement('span'); s.textContent = p.label; if (p.note) { const t = document.createElement('small'); t.textContent = p.note; s.append(t); } b.append(s); pinsEl.append(b); p.el = b; p.world = w;
      if (!p.href) b.onclick = () => choose(p, open !== p);
      b.onfocus = () => { if (b.matches(':focus-visible')) sc.face(p); };
    }
  }
}
function choose(p, on = true) {
  if (open) { open.el.classList.remove('open'); if (open.note) open.el.setAttribute('aria-expanded', 'false'); open = null; }
  $$('.isle').forEach((d) => d.classList.toggle('on', !!(on && p && p.group === +d.dataset.isle)));
  if (!p || !on) return;
  sc.face(p); open = p; p.el.classList.add('open'); if (p.note) p.el.setAttribute('aria-expanded', 'true');
}
function placePins() {
  const busy = sc.flying(), sys = cur === 'system', phone = sc.phone(), taken = [];
  for (const w of sc.worlds) {
    const showN = sys && !busy; w.nameEl.classList.toggle('show', showN);
    if (showN) { const q = sc.nameAt(w); w.nameEl.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; }
    const on = w.id === cur && !busy;
    if (!on) { if (w.pinsOn) { w.pins.forEach((p) => p.el.classList.remove('show')); w.pinsOn = false; } continue; }
    w.pinsOn = true;
    const at = w.pins.map((p) => [p, sc.pinAt(p, w)]).sort((a, b) => (b[0] === open) - (a[0] === open) || b[1].front - a[1].front);
    for (const [p, q] of at) {
      const wide = p.el.firstChild.offsetWidth, m = wide / 2 + 8, x = Math.min(innerWidth - m, Math.max(m, q.x)), h = p.el.firstChild.offsetHeight;
      const y = Math.max(q.y, (phone ? 62 : 76) + h);
      const box = [x - m, y - h - 14, x + m, y]; const hit = taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1]);
      const ok = q.front > (p === open ? -.4 : .02) && !hit; p.el.classList.toggle('show', ok || p.el === document.activeElement); if (ok) taken.push(box);
      p.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
  }
}

/* ---------- travel ---------- */
function show(id) { stops.forEach((s) => { const on = s.id === id; s.classList.toggle('on', on); if (on) s.scrollTop = 0; }); }
function say() { hint.classList.toggle('on', !planted && cur !== 'system'); hint.textContent = 'Drag to spin. Tap the ground and something grows.'; }
let focusNext = false;
function travel(id, first) {
  if (id === cur && !first) return; const calm = reduced(); cur = id; choose(null); mark(id); show(null); hint.classList.remove('on');
  sc.fog(getComputedStyle($('#' + id)).getPropertyValue('--sky2').trim());
  const arrive = () => { show(id); live.textContent = first ? '' : 'Arrived at ' + $('#' + id).dataset.name; if (focusNext) { focusNext = false; $('#h-' + id).focus({ preventScroll: true }); } };
  if (first || calm) { if (calm && !first) { root.classList.add('blink'); setTimeout(() => { sc.go(id, { instant: true, half: arrive, done: say }); root.classList.remove('blink'); }, 190); } else sc.go(id, { instant: true, half: arrive, done: say }); } else sc.go(id, { half: arrive, done: say });
}
const step = (d) => { const i = ids.indexOf(cur) + d; const id = ids[(i + ids.length) % ids.length]; location.hash = id; };

function wire() {
  addEventListener('hashchange', () => { if (is3d()) travel(target()); });
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || !is3d()) return; if (e.detail === 0 || a.closest('.copy') || a.matches('.skip')) focusNext = true; if (a.matches('.skip') && cur === 'about') { focusNext = false; e.preventDefault(); $('#h-about').focus(); } });
  $('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
  addEventListener('keydown', (e) => {
    if (!is3d() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); step(-1); } else if (e.key === 'Escape') { if (open) choose(null); else location.hash = 'system'; }
  });
  // wheel: scroll the text while there is text to scroll, otherwise travel. One gesture moves one stop.
  let sum = 0, quiet = 0, lock = false;
  addEventListener('wheel', (e) => {
    if (!is3d()) return; if (e.ctrlKey) { e.preventDefault(); return; }
    const t = e.timeStamp, fresh = t - quiet > 180; quiet = t; const s = e.target.closest?.('.stop');
    if (s && s.scrollHeight > s.clientHeight + 4) { const end = e.deltaY > 0 ? s.scrollTop + s.clientHeight >= s.scrollHeight - 2 : s.scrollTop <= 1; if (!end) { sum = 0; lock = true; return; } }
    if (fresh) { sum = 0; lock = false; } if (lock || sc.flying()) { lock = true; return; }
    sum += e.deltaY; if (Math.abs(sum) > 50) { const i = ids.indexOf(cur) + Math.sign(sum); lock = true; sum = 0; if (i >= 0 && i < ids.length) step(i - ids.indexOf(cur)); }
  }, { passive: false });
  addEventListener('resize', () => { if (is3d()) { sc.size(); if (reduced()) refresh(); } });
  document.addEventListener('visibilitychange', () => { if (!is3d()) return; document.hidden ? sc.stop() : sc.start(); });
  $$('.isle').forEach((d) => { d.onclick = () => { if (is3d()) choose(sc.byId.skills.pins[+d.dataset.isle]); }; });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); toPage(); mode.hidden = true; });
}
const refresh = () => sc.go(cur, { instant: true });

function onPin(ev) {
  if (ev.type === 'world') location.hash = ev.world.id;
  else if (ev.type === 'pin') { if (ev.pin.href) { const a = ev.pin.el; a.click(); } else choose(ev.pin, open !== ev.pin); }
  else if (ev.type === 'plant') { choose(null); planted = true; if (ev.count === 1) { hint.textContent = 'It’s growing. Keep going.'; hint.classList.add('on'); setTimeout(() => hint.classList.remove('on'), 2200); } } else choose(null);
}

/* ---------- mode switch ---------- */
function toPage() { root.classList.remove('is3d', 'booting'); sc?.stop(); mode.textContent = 'Fly there instead'; const id = cur || target(); stops.forEach((s) => s.classList.remove('on')); requestAnimationFrame(() => $('#' + id).scrollIntoView({ behavior: 'instant' })); watch(); }
let io; function watch() { root.dataset.stop = 'system'; if (io) return; io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !is3d()) $$('.dock a').forEach((a) => (a.dataset.go === e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); }), { rootMargin: '-45% 0px -45%' }); stops.forEach((s) => io.observe(s)); }
async function toSpace() {
  root.classList.add('is3d'); scrollTo(0, 0);
  if (!sc) { root.classList.add('booting'); const { createScene } = await import('./scene.js'); sc = createScene(canvas, { reduced, onPin }); window.__orbit = sc; buildPins(); wire(); sc.after = placePins; }
  mode.textContent = 'Read as a page'; sc.size(); travel(target(), true); sc.start(); clearTimeout(window.__boot); requestAnimationFrame(() => root.classList.remove('booting'));
}
mode.onclick = () => { if (is3d()) { save('page'); toPage(); } else { save('space'); const id = $('.dock a[aria-current]')?.dataset.go; if (id) history.replaceState(null, '', '#' + id); toSpace().catch(fail); } };
function fail(e) { console.warn('3D view unavailable, showing the page instead.', e); clearTimeout(window.__boot); sc = null; root.classList.remove('is3d', 'booting', 'can3d'); mode.hidden = true; }

if (root.classList.contains('can3d')) { mode.hidden = false; if (is3d()) toSpace().catch(fail); else { mode.textContent = 'Fly there instead'; watch(); } } else watch();
