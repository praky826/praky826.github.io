import { CRT } from './crt.js';
import { Term, parse } from './term.js';
import { Shell, text } from './shell.js';
import { readContent } from './content.js';
import { photoReady } from './art.js';

const $ = s => document.querySelector(s);
const THEMES = { amber: ['#ffae1f', [1, .61, .09]], green: ['#5dff8f', [.26, 1, .46]], white: ['#dfe9ff', [.8, .89, 1]] };
const rm = matchMedia('(prefers-reduced-motion: reduce)');
const qs = new URLSearchParams(location.search);
const root = document.documentElement, screen = $('#screen'), glass = $('#glass'), field = $('#cmd'), live = $('#live');
const term = new Term();
let crt = null, on = true, power = 0, gaussT = 0, lastInput = performance.now(), sound = false, audio = null, wakeTimer = 0;

try { if (qs.has('nogl')) throw 0; crt = new CRT(glass); }
catch { crt = null; root.classList.add('nogl'); }
if (!crt) { // no WebGL: show the text canvas itself
  const c = term.canvas; c.id = 'glass'; c.setAttribute('aria-hidden', 'true'); glass.replaceWith(c);
}
const surface = $('#glass');
surface.addEventListener('webglcontextlost', e => { e.preventDefault(); });
surface.addEventListener('webglcontextrestored', () => { crt.fbos = null; crt.init(); size(); });

const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

const hw = {
  theme: 'amber',
  setTheme(n) {
    hw.theme = n; const [css, rgb] = THEMES[n];
    root.style.setProperty('--ph', css); root.dataset.phosphor = n;
    if (crt) crt.target = rgb.slice(); else { term.ink = css; term.paper = '#0b0906'; }
    const r = $(`input[name=ph][value=${n}]`); if (r) r.checked = true;
    store.set('phosphor', n); term.dirty = true;
  },
  open(url) { if (url.startsWith('mailto:')) location.href = url; else window.open(url, '_blank', 'noopener'); },
  paper() { const p = $('#paper'); p.classList.remove('feeding'); void p.offsetWidth; p.classList.add('feeding'); setTimeout(() => p.scrollIntoView({ behavior: rm.matches ? 'auto' : 'smooth' }), 60); },
  power(v) { if (v === on) return; on = v; $('#power').setAttribute('aria-pressed', String(v)); root.classList.toggle('off', !v); term.overlay = null; click(90); if (v) boot(); },
  reboot() { hw.power(false); setTimeout(() => hw.power(true), 900); },
  degauss() { if (!rm.matches) gaussT = 1; click(60); },
  scope() { term.overlay = scope; lastInput = performance.now(); },
  async copy(s) { let ok = false; try { await navigator.clipboard.writeText(s); ok = true; } catch { /* blocked */ } emit([{ k: 't', t: ok ? `Copied {b|${s}}` : `Copy was blocked. The address is {b|${s}}` }]); }
};
term.status = () => [` ${term.busy ? 'STARTING' : shell.mode ? shell.mode.name : shell.path()}`, shell.mode ? 'ESC quits ' : term.cols < 60 ? `${hw.theme.toUpperCase()} ` : 'TAB completes   UP recalls   scroll for the paper copy '];
const data = readContent(), shell = new Shell(data, term, hw);

// ---- output ---------------------------------------------------------------
function adopt(items) { items.forEach(i => { i.term = term; if (i.k === 'side') { adopt([i.left]); adopt(i.right); } }); return items; }
function emit(items) {
  if (!items.length) return;
  term.print(adopt(items));
  const p = document.createElement('div'); p.textContent = text(items).join('\n'); live.append(p);
  while (live.children.length > 6) live.firstChild.remove();
}
function run(line, echo = true) {
  if (!on) return; lastInput = performance.now();
  if (term.overlay) { term.overlay = null; }
  if (term.busy) { bootDone(); }
  if (term.printing) term.finish();
  term.scroll = 0; term.mark();
  if (echo) term.print([{ k: 't', spans: [...parse(shell.prompt), { t: line, s: 'b' }] }]);
  let out;
  if (shell.mode) { if (line.trim()) shell.hist.push(line); shell.hi = shell.hist.length; out = shell.mode.line(line); } else out = shell.exec(line);
  if (out.clear) term.clear();
  if (out.length) emit([...out, { k: 't', t: '' }]);
  set('');
}
function set(v, caret = v.length) { field.value = v; field.setSelectionRange(caret, caret); sync(); }
function sync() {
  term.input = field.value; term.caret = field.selectionStart ?? field.value.length;
  term.ghost = term.caret === term.input.length ? shell.suggest(term.input) : '';
  term.prompt = shell.prompt; term.dirty = true; blinkAt = performance.now();
}

// ---- boot -----------------------------------------------------------------
function boot() {
  clearTimeout(wakeTimer); term.clear(); term.busy = true; shell.mode = null; shell.cwd = [];
  const quick = rm.matches;
  if (!quick) term.print([{ k: 't', t: '{b|PRAKYATH-OS}' }, { k: 't', t: '' },
    { k: 't', t: 'memory ......... {b|ok}' }, { k: 't', t: `projects ....... {b|${data.projects.length} found}` },
    { k: 't', t: 'phosphor ....... {b|warm}' }]);
  wakeTimer = setTimeout(bootDone, quick ? 0 : 1150);
}
function bootDone() { if (!term.busy) return; clearTimeout(wakeTimer); term.clear(); term.busy = false; emit([...shell.home(), { k: 't', t: '' }]); sync(); }

// ---- typing ---------------------------------------------------------------
let tabbed = '';
field.addEventListener('input', () => { lastInput = performance.now(); if (term.printing) term.finish(); term.scroll = 0; sync(); click(24); });
document.addEventListener('selectionchange', () => { if (document.activeElement === field) sync(); });
field.addEventListener('keydown', e => {
  lastInput = performance.now();
  if (!on) return;
  if (term.overlay) { term.overlay = null; term.dirty = true; e.preventDefault(); return; }
  const k = e.key, stop = () => e.preventDefault();
  if (k !== 'Tab') tabbed = '';
  if (k === 'Enter') { stop(); click(40); run(field.value); }
  else if (k === 'Tab' && !e.shiftKey && field.value && !shell.mode) {
    const { cur, list } = shell.complete(field.value);
    if (!list.length) return;                      // nothing to complete: let Tab move focus as usual
    stop(); const base = field.value.slice(0, field.value.length - cur.length);
    let pre = list[0]; list.forEach(x => { while (!x.startsWith(pre)) pre = pre.slice(0, -1); });
    if (pre.length > cur.length) set(base + pre);
    else if (list.length > 1 && tabbed === field.value) { const keep = field.value; term.print([{ k: 't', spans: [...parse(shell.prompt), { t: keep, s: 'b' }] }]); emit([{ k: 't', t: list.map(x => x.trim()).join('  ') }]); set(keep); }
    tabbed = field.value;
  }
  else if (k === 'ArrowUp' || k === 'ArrowDown') { stop(); const h = shell.hist; shell.hi = Math.max(0, Math.min(h.length, shell.hi + (k === 'ArrowUp' ? -1 : 1))); set(h[shell.hi] || ''); }
  else if (k === 'ArrowRight' && term.ghost) { stop(); set(field.value + term.ghost); }
  else if (k === 'PageUp' || k === 'PageDown') { stop(); term.scrollBy((k === 'PageUp' ? 1 : -1) * (term.rowsVis - 2)); }
  else if (k === 'Escape') { set(''); if (shell.mode) run('quit'); }
  else if (e.ctrlKey && k === 'l') { stop(); term.clear(); sync(); }
  else if (e.ctrlKey && k === 'u') { stop(); set(''); }
  else if (e.ctrlKey && k === 'c' && field.selectionStart === field.selectionEnd) { stop(); term.print([{ k: 't', spans: [...parse(shell.prompt), { t: field.value + '^C', s: 'b' }] }]); shell.mode = null; set(''); }
});
field.addEventListener('focus', () => { $('.tube').classList.add('live'); term.focused = true; term.dirty = true; });
field.addEventListener('blur', () => { $('.tube').classList.remove('live'); term.focused = false; term.dirty = true; });
document.addEventListener('keydown', e => { // type from anywhere while the machine is in view
  if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || e.key === ' ') return;
  const a = document.activeElement; if (a && a !== document.body && !a.matches('#keys button')) return;
  if (scrollY > innerHeight * .4 || !on) return;
  field.focus({ preventScroll: true });
});

// ---- pointer --------------------------------------------------------------
function at(e) {
  const r = surface.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  if (crt) [x, y] = crt.unwarp(x, y);
  return [x * term.canvas.width, y * term.canvas.height];
}
function find(e) {
  if (!on || term.overlay) return null;
  const [x, y] = at(e); let h = term.hit(x, y);
  if (!h && e.pointerType === 'touch') h = term.hit(x, y - term.ch * .5) || term.hit(x, y + term.ch * .5);
  return h;
}
screen.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const h = find(e); if (h !== term.hover) { term.hover = h; screen.style.cursor = h ? 'pointer' : 'text'; term.dirty = true; } });
screen.addEventListener('pointerleave', () => { if (term.hover) { term.hover = null; term.dirty = true; } });
let ptype = 'mouse';
screen.addEventListener('pointerdown', e => { ptype = e.pointerType; if (ptype === 'mouse' && on) { e.preventDefault(); field.focus({ preventScroll: true }); } });
screen.addEventListener('click', e => {
  lastInput = performance.now();
  if (!on) return hw.power(true);
  if (term.overlay) { term.overlay = null; term.dirty = true; return; }
  if (term.busy) return bootDone();
  const h = find({ clientX: e.clientX, clientY: e.clientY, pointerType: ptype });
  if (h) { if (h.url) hw.open(h.url); else { click(40); run(h.cmd); } }
  else { if (term.printing) term.finish(); field.focus({ preventScroll: true }); }
});
let wheelAcc = 0;
screen.addEventListener('wheel', e => {
  if (!on || e.ctrlKey) return;
  const up = e.deltaY < 0; if (up ? term.scroll >= term.maxScroll : term.scroll <= 0) { wheelAcc = 0; return; } // hand over to the page
  e.preventDefault(); wheelAcc += e.deltaY * (e.deltaMode ? 20 : 1); const n = Math.trunc(wheelAcc / 26); if (n) { wheelAcc -= n * 26; term.scrollBy(-n); }
}, { passive: false });
let ty = 0, own = null, acc = 0;
screen.addEventListener('touchstart', e => { ty = e.touches[0].clientY; own = null; acc = 0; }, { passive: true });
screen.addEventListener('touchmove', e => {
  const y = e.touches[0].clientY, d = y - ty; ty = y;
  if (own === null && Math.abs(d) > 1) own = on && (d > 0 ? term.scroll < term.maxScroll : term.scroll > 0);
  if (!own) return;
  e.preventDefault(); acc += d; const h = term.ch / term.dpr, n = Math.trunc(acc / h); if (n) { acc -= n * h; term.scrollBy(n); }
}, { passive: false });

// ---- front panel ----------------------------------------------------------
$('#keys').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (!on) hw.power(true);
  if (shell.mode && b.dataset.cmd !== 'reverse') shell.mode = null;
  click(46); run(b.dataset.cmd);
});
$('#power').addEventListener('click', () => hw.power(!on));
$('#degauss').addEventListener('click', () => on && hw.degauss());
$('#clicker').addEventListener('click', e => { sound = !sound; e.currentTarget.setAttribute('aria-pressed', String(sound)); click(46); });
$('#bright').addEventListener('input', e => { if (crt) crt.bright = e.target.value / 100; else surface.style.filter = `brightness(${e.target.value / 100})`; term.dirty = true; });
document.querySelectorAll('input[name=ph]').forEach(r => r.addEventListener('change', () => hw.setTheme(r.value)));
$('#back').addEventListener('click', e => { e.preventDefault(); scrollTo({ top: 0, behavior: rm.matches ? 'auto' : 'smooth' }); field.focus({ preventScroll: true }); });
function click(len) {
  if (!sound) return;
  audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
  const n = audio.sampleRate * len / 1000 | 0, b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6) * .22;
  const s = audio.createBufferSource(), f = audio.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400 + 900 * Math.random(); f.Q.value = .8;
  s.buffer = b; s.connect(f).connect(audio.destination); s.start();
}

// ---- oscilloscope (idle, or `scope`) --------------------------------------
function scope(ctx, T, t) {
  const W = T.canvas.width, H = T.canvas.height, still = rm.matches;
  const R = Math.min(W, H) * .38, set = [[3, 2], [5, 4], [2, 1], [5, 3], [4, 3]][Math.floor(t / 9) % 5], span = still || !crt ? 6.3 : 1.5, s0 = still ? 0 : t * 5.2;
  ctx.strokeStyle = T.ink; ctx.lineWidth = Math.max(2, 3.4 * T.dpr); ctx.lineCap = 'round';
  const pt = a => [W / 2 + Math.sin(a * set[0] + (still ? .8 : t * .35)) * R * Math.min(1.7, W / H), H / 2 + Math.sin(a * set[1]) * R];
  for (let i = 0; i < 90; i++) { ctx.globalAlpha = still || !crt ? .8 : Math.pow(i / 90, 1.5); ctx.beginPath(); ctx.moveTo(...pt(s0 + i / 90 * span)); ctx.lineTo(...pt(s0 + (i + 1.3) / 90 * span)); ctx.stroke(); }
  ctx.globalAlpha = .7; ctx.textAlign = 'center'; ctx.fillText('press any key', W / 2, H - T.padY * 1.2); ctx.textAlign = 'left';
  if (!still) T.dirty = true;
}

// ---- size and loop --------------------------------------------------------
let lastCols = 0;
function size() {
  const r = screen.getBoundingClientRect(), dpr = Math.min(2, Math.max(1, devicePixelRatio || 1)), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if (!w || !h) return;
  term.resize(w, h, dpr); if (term.shown > 0 && !term.busy) term.shown = 1e9; 
  if (crt) { crt.k = r.width < 520 ? [.02, .025] : [.032, .045]; crt.line = Math.max(3, Math.round(3 * dpr)); crt.resize(w, h); }
  if (lastCols && lastCols !== term.cols && !term.busy && term.items.length < 14) { term.busy = true; bootDone(); }
  lastCols = term.cols; sync();
}
new ResizeObserver(size).observe(screen);
let last = performance.now(), blinkAt = last, wasBlink = true, seen = true, settle = 0;
new IntersectionObserver(es => { seen = es[0].isIntersecting; }).observe(screen);
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - last) / 1000); 
  if (!seen || document.hidden) { last = now; return; }
  last = now; const t = now / 1000, calm = rm.matches;
  term.instant = calm; term.tick(dt);
  const focused = document.activeElement === field, bl = calm || (now - blinkAt) % 1060 < 620 || (now - blinkAt < 500 && focused);
  if (bl !== wasBlink) { wasBlink = term.blink = bl; term.dirty = true; }
  const goal = on ? 1 : 0, was = power;
  power = calm ? goal : on ? Math.min(1, power + dt * 1.7) : Math.max(0, power - dt * 2.6);
  if (gaussT > 0) gaussT = Math.max(0, gaussT - dt * .9);
  if (!calm && on && !term.overlay && !shell.mode && now - lastInput > 90000 && scrollY < 50) { term.overlay = scope; term.dirty = true; }
  const dirty = term.dirty;
  if (dirty) { term.draw(t); if (crt) crt.upload(term.canvas); settle = 30; }
  if (crt) {
    crt.power = power; crt.gauss = gaussT * gaussT; crt.motion = calm ? 0 : 1; crt.persist = term.overlay ? .955 : .8;
    if (!calm || dirty || settle > 0 || was !== power) { if (crt.render(t, calm ? .1 : dt)) settle = 30; settle--; }
  } else surface.style.opacity = power;
}
async function start() {
  hw.setTheme(THEMES[store.get('phosphor')] ? store.get('phosphor') : 'amber');
  if (crt) crt.ink = crt.target.slice();
  root.classList.add('ready');
  await Promise.race([Promise.all([document.fonts.load('32px VT323'), photoReady]), new Promise(r => setTimeout(r, 2500))]);
  size(); boot(); requestAnimationFrame(frame);
  photoReady.then(() => term.dirty = true); document.fonts.ready.then(() => term.dirty = true);
  if (matchMedia('(hover:hover) and (pointer:fine)').matches && !location.hash) field.focus({ preventScroll: true });
}
rm.addEventListener('change', () => term.dirty = true);
start();
