// Scroll drives the drone; the HUD reads the real camera.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { U, gradeShader } from './shaders.js';
import { buildCity, SITES } from './city.js';
import { buildHolograms } from './holograms.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, q = new URLSearchParams(location.search);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const { clamp, smoothstep, lerp, degToRad } = THREE.MathUtils;

// ---------- flight plan. p: position, l: look-at, s: how far the subject sits right of centre (landscape)
const STOPS = [
  { id: 'arrival',    p: [0, 40, 128],      l: [0, 38.5, 0],      s: 0,   pp: [0, 40, 158], pl: [0, 34, 0] },
  { id: 'ident',      p: [-1.5, 9, 14],     l: [1.5, 12.5, -40],  s: .2,  pp: [0, 9, 14] },
  { id: 'skills',     p: [-2.5, 10, -42],   l: [0, 17.6, -108],   s: .2,  pp: [-1, 10, -36], pl: [0, 18, -108] },
  { id: 'alterego',   p: [-3, 25, -160],    l: [25, 28.6, -194],  s: .2,  pp: [-8, 25, -146], pl: [25, 28.8, -194] },
  { id: 'finvista',   p: [3, 35, -236],     l: [-25, 35, -272],   s: .2,  pp: [9, 35, -222], pl: [-25, 35, -272] },
  { id: 'dosedoctor', p: [-3, 17, -318],    l: [24, 21.6, -352],  s: .2,  pp: [-8, 17, -304], pl: [24, 22, -352] },
  { id: 'dosedost',   p: [3, 17, -354],     l: [-24, 21.4, -388], s: .2,  pp: [8, 17, -340], pl: [-24, 21.8, -388] },
  { id: 'uplink',     p: [10, 84, -524],    l: [-6, 62, -400],    s: .15, pp: [8, 92, -560], pl: [-12, 74, -430] },
];
const panels = STOPS.map(s => document.getElementById(s.id));

// ---------- things that work without the city
const sound = (() => { let ctx, gain; return async on => {
  if (on && !ctx) { ctx = new AudioContext(); gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination);
    const len = ctx.sampleRate * 4, b = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; l = l * .94 + w * .06; d[i] = l * 1.6 + (Math.random() > .9994 ? w * .5 : 0); } }
    const n = ctx.createBufferSource(); n.buffer = b; n.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .3; n.connect(f).connect(gain); n.start();
    for (const [hz, v] of [[55, .035], [82.6, .018]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz; g.gain.value = v; o.connect(g).connect(gain); o.start(); } }
  if (!ctx) return; await ctx.resume(); gain.gain.linearRampToValueAtTime(on ? .5 : 0, ctx.currentTime + .8); }; })();
$('#btn-sound').addEventListener('click', e => { const b = e.currentTarget, on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); sound(on); });

$('#copy').addEventListener('click', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText('prakyath238@gmail.com'); b.textContent = 'Address copied'; } catch { const r = document.createRange(); r.selectNodeContents($('#mail')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Address selected'; } setTimeout(() => b.textContent = 'Copy address', 2200); });

// ---------- scroll model: hold at each panel, fly in the gaps
let marks = [], flight = 0, W = innerWidth, H = innerHeight;
function measure() {
  W = innerWidth; H = innerHeight;
  panels.forEach(p => { const h = p.offsetHeight, m = Math.max(portrait() ? H * .30 : 76, (H - h) / 2 - 14); p.style.scrollMarginTop = (portrait() && h > H * .6 ? H * .34 : m) + 'px'; });
  marks = panels.map((p, i) => { const r = p.getBoundingClientRect(), top = r.top + scrollY; return i === 0 ? [0, H * .12] : [top - H * (portrait() ? .72 : .62), top + r.height - H * (portrait() ? .42 : .55)]; });
  for (const m of marks) if (m[1] < m[0]) m[0] = m[1] = (m[0] + m[1]) / 2;
  const max = document.documentElement.scrollHeight - H; marks[7][0] = Math.min(marks[7][0], max - 8); marks[7][1] = max;
}
const portrait = () => W / H < .85;
function where(y) { for (let i = 0; i < marks.length; i++) { if (y <= marks[i][1]) { if (y >= marks[i][0] || i === 0) return i; const a = marks[i - 1][1], b = marks[i][0]; return i - 1 + smoothstep(y, a, b); } } return marks.length - 1; }

// ---------- route line
const stopsEl = $$('#route a'), prev = $('#prev'), next = $('#next'), nowEl = $('#now'), cart = $('#cart'); let cur = -1;
function setStop(i) { if (i === cur) return; cur = i; stopsEl.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')); nowEl.textContent = stopsEl[i].textContent.trim();
  prev.href = '#' + STOPS[Math.max(0, i - 1)].id; next.href = '#' + STOPS[Math.min(7, i + 1)].id; prev.classList.toggle('off', i === 0); next.classList.toggle('off', i === 7); }
const menu = $('#route-toggle'); menu.addEventListener('click', () => { const o = menu.getAttribute('aria-expanded') !== 'true'; menu.setAttribute('aria-expanded', o); root.classList.toggle('route-open', o); });
$('#route').addEventListener('click', e => { if (e.target.closest('a')) { menu.setAttribute('aria-expanded', false); root.classList.remove('route-open'); } });

function routeUI() { const f = where(scrollY); setStop(Math.round(f)); cart.style.setProperty('--f', f / 7); return f; }

// ---------- the city
let city, holo, renderer, composer, bloom, grade, cam, tier = 2, plain = false, still = false, raf = 0;
const locked = q.get('q'), touch = matchMedia('(pointer: coarse)').matches;
const mobile = Math.min(innerWidth, innerHeight) < 700 || touch;

const vA = new THREE.Vector3(), vB = new THREE.Vector3(), M = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
let curveL, curveP, quatL, quatP;
function plan() {
  const pts = k => STOPS.map(s => new THREE.Vector3(...((k && s.pp) || s.p)));
  const quats = k => STOPS.map(s => new THREE.Quaternion().setFromRotationMatrix(M.lookAt(vA.set(...((k && s.pp) || s.p)), vB.set(...((k && s.pl) || s.l)), UP)));
  curveL = pts(0); curveP = pts(1); quatL = quats(0); quatP = quats(1);
}
function cr(P, f, out) { const i = Math.min(P.length - 2, Math.floor(f)), t = f - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], k = .35;
  for (const x of ['x', 'y', 'z']) { const m0 = (c[x] - a[x]) * k, m1 = (d[x] - b[x]) * k, t2 = t * t, t3 = t2 * t; out[x] = (2 * t3 - 3 * t2 + 1) * b[x] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[x] + (t3 - t2) * m1; } return out; }

const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
if (!touch) addEventListener('pointermove', e => { ptr.x = e.clientX / W * 2 - 1; ptr.y = e.clientY / H * 2 - 1; }, { passive: true });

// ---- lock-on (skills) and inspect (projects)
let lock = null, lockK = 0, inspect = null, insK = 0;
const reticle = $('#reticle'), retLabel = $('#reticle b'), leader = $('#leader path');
const skillBtns = $$('[data-skill]');
let peekT; function peek(name) { if (!city || plain || panels[2].offsetWidth < W * .7) return; clearTimeout(peekT); root.classList.toggle('peek', !!name); if (name) peekT = setTimeout(() => root.classList.remove('peek'), 2400); }
function setLock(name) { lock = name; skillBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.skill === name)); if (city) for (const [k, m] of Object.entries(city.signs)) m.userData.want = !name ? 1 : k === name ? 2.1 : .28; kick(); }
skillBtns.forEach(b => { b.addEventListener('click', () => { setLock(lock === b.dataset.skill && b.dataset.pin ? null : (skillBtns.forEach(x => delete x.dataset.pin), b.dataset.pin = 1, b.dataset.skill)); peek(lock); });
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !skillBtns.some(x => x.dataset.pin)) setLock(b.dataset.skill); });
  b.addEventListener('pointerleave', () => { if (!skillBtns.some(x => x.dataset.pin)) setLock(null); }); });

function setInspect(k, btn) { inspect = k; root.classList.toggle('inspecting', !!k); $('#exit-inspect').hidden = !k; panels.forEach(p => p.inert = !!k); if (k) { inspect = k; lastBtn = btn; $('#exit-inspect').focus({ preventScroll: true }); } else lastBtn?.focus({ preventScroll: true }); kick(); }
let lastBtn = null; $$('[data-inspect]').forEach(b => b.addEventListener('click', () => { document.getElementById(b.dataset.inspect).scrollIntoView({ block: 'start', behavior: 'instant' }); setInspect(b.dataset.inspect, b); }));
$('#exit-inspect').addEventListener('click', () => setInspect(null));
addEventListener('keydown', e => { if (!inspect) { if (e.key === 'Escape' && lock) { skillBtns.forEach(x => delete x.dataset.pin); setLock(null); } return; } if (e.key === 'Escape') setInspect(null); const d = { ArrowLeft: -.25, ArrowRight: .25 }[e.key]; if (d) { spin += d; e.preventDefault(); kick(); } });
let spin = 0, spinV = 0, drag = null; const cv = $('#city');
addEventListener('pointerdown', e => { if (inspect && !e.target.closest('button,a')) drag = e.clientX; });
addEventListener('pointermove', e => { if (drag !== null) { spinV = (e.clientX - drag) * .008; spin += spinV; drag = e.clientX; kick(); } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => drag = null);

const TIERS = [{ dpr: 1, bloom: 0, mirror: 0 }, { dpr: 1.25, bloom: 1, mirror: 0 }, { dpr: 1.5, bloom: 1, mirror: 1 }, { dpr: 1.75, bloom: 1, mirror: 1 }];
function setTier(t) { tier = clamp(t, 0, 3); const T = TIERS[tier]; renderer.setPixelRatio(Math.min(devicePixelRatio, T.dpr)); composer.setPixelRatio(renderer.getPixelRatio()); bloom.enabled = !!T.bloom; city.setMirror(!!T.mirror); resize(); }
function resize() { measure(); renderer.setSize(W, H, false); composer.setSize(W, H); bloom.resolution.set(W / 2, H / 2); cam.aspect = W / H; for (const g of Object.values(holo.H)) g.traverse(o => { if (o.material?.uniforms?.uH) o.material.uniforms.uH.value = H * renderer.getPixelRatio(); }); kick(); }

// ---- instruments
const altEl = $('#alt'), hdgEl = $('#hdg'), altTape = $('#alt-tape'), hdgTape = $('#hdg-tape'), distEl = $('#reticle i');
{ let s = ''; for (let i = 0; i <= 26; i++) s += `<span style="--i:${i}">${i % 2 ? '' : i * 5}</span>`; altTape.innerHTML = s; s = ''; for (let i = -12; i <= 36; i++) { const d = ((i * 15) % 360 + 360) % 360; s += `<span style="--i:${i}">${{ 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[d] || (i % 3 ? '' : d)}</span>`; } hdgTape.innerHTML = s; }
const e3 = new THREE.Euler(0, 0, 0, 'YXZ');
function project(v) { vB.copy(v).project(cam); return [(vB.x * .5 + .5) * W, (-vB.y * .5 + .5) * H, vB.z < 1]; }

let last = 0, clock = 0, dampF = 0, shown = 0, frames = 0, acc = 0, warm = 0, rx = 0, ry = 0, rw = 0, rh = 0, ra = 0, prevF = 0;
const kick = () => { if (city && !raf && !plain && !document.hidden) raf = requestAnimationFrame(frame); };

function frame(now) {
  raf = 0; const quiet = calm.matches || still; let dt = Math.min(.1, (now - last) / 1000 || .016); const raw = now - last; last = now;
  if (!quiet) clock += dt; U.uTime.value = clock + 40;
  const target = where(scrollY);
  // reduced motion: cut between stops instead of flying
  dampF = quiet ? Math.round(target) : lerp(dampF, target, 1 - Math.exp(-dt * 4.2)); if (Math.abs(dampF - target) < .0004) dampF = target;
  const f = dampF, P = portrait(), i = Math.min(6, Math.floor(f)), t = f - i;
  cr(P ? curveP : curveL, f, cam.position); const qs = P ? quatP : quatL; cam.quaternion.slerpQuaternions(qs[i], qs[i + 1], smoothstep(t, 0, 1));
  const speed = quiet ? 0 : Math.min(1, Math.abs(f - prevF) / dt * .9); prevF = f; grade.uniforms.uSpeed.value = lerp(grade.uniforms.uSpeed.value, speed, .1);

  const near = Math.round(f);
  // lock-on: nose turns toward the sign
  const sign = lock && city.signs[lock]; lockK = quiet ? +(!!sign) : lerp(lockK, sign && near === 2 ? 1 : 0, 1 - Math.exp(-dt * 5)); if (sign) lastSign = sign;
  if (lockK > .001 && lastSign) { Q1.setFromRotationMatrix(M.lookAt(cam.position, lastSign.position, UP)); cam.quaternion.slerp(Q1, lockK * (P ? .8 : .42)); }
  for (const m of Object.values(city.signs)) { const w = m.userData.want ?? 1, g = m.material.uniforms.uGain; g.value = quiet ? w : lerp(g.value, w, 1 - Math.exp(-dt * 7)); }
  // inspect: move in on the projection
  insK = quiet ? +(!!inspect) : lerp(insK, inspect ? 1 : 0, 1 - Math.exp(-dt * 4)); if (inspect) insLast = inspect;
  if (insK > .001 && insLast) { const g = holo.H[insLast]; vA.copy(g.position); vA.y += g.userData.cy; vB.copy(cam.position).sub(vA).normalize().multiplyScalar(P ? 44 : 27).add(vA); cam.position.lerp(vB, insK); Q1.setFromRotationMatrix(M.lookAt(cam.position, vA, UP)); cam.quaternion.slerp(Q1, insK); }
  if (drag === null) { spinV *= .94; spin += spinV; if (!inspect) spin = lerp(spin, 0, .06); } if (insLast) holo.H[insLast].userData.spin = spin;

  if (!quiet) { ptr.sx = lerp(ptr.sx, ptr.x, .05); ptr.sy = lerp(ptr.sy, ptr.y, .05); cam.rotateY(-ptr.sx * .035); cam.rotateX(-ptr.sy * .022); cam.position.y += Math.sin(clock * .7) * .22; cam.position.x += Math.sin(clock * .43) * .18; const bank = (quatL[Math.min(7, i + 1)] && t > 0 && t < 1) ? Math.sin(t * Math.PI) * (i % 2 ? .05 : -.05) : 0; cam.rotateZ(bank); }
  // principal-point shift keeps the subject clear of the panel
  const s = lerp(STOPS[i].s, STOPS[i + 1].s, t) * (1 - insK), narrow = W < 1100 ? .8 : 1;
  cam.fov = P ? 62 : 46; cam.setViewOffset(W, H, P ? 0 : -s * W * narrow, P ? H * (s ? .235 : .10) * Math.min(1, f || .0001) * (1 - insK * .8) : 0, W, H); cam.updateMatrixWorld();

  city.update(clock + 12, cam);
  const act = new Set(); STOPS.forEach((st, k) => { if (holo.H[st.id] && (Math.abs(k - f) < 1.35 || f > 6.3)) act.add(st.id); }); holo.update(clock + 3, act);
  shown = Math.min(1, shown + (quiet ? 1 : dt / 1.6)); grade.uniforms.uBlack.value = 1 - smoothstep(shown, 0, 1); city.name.material.uniforms.uOn.value = quiet ? 2 : Math.max(0, clock - .5) * .62;
  composer.render(dt);

  // HUD readouts
  e3.setFromQuaternion(cam.quaternion); const hd = ((-e3.y * 180 / Math.PI) % 360 + 360) % 360;
  if (!P) { altTape.style.transform = `translateY(${cam.position.y * 9.6}px)`; altEl.textContent = cam.position.y.toFixed(0); hdgEl.textContent = String(Math.round(hd) % 360).padStart(3, '0'); hdgTape.style.transform = `translateX(${-hd * 4}px)`; }
  drawReticle(f, near, quiet, dt);

  // adaptive quality
  if (!locked && !quiet) { if (warm < 1000) warm += raw; else { acc += raw; if (++frames >= 45 || (acc > 2200 && frames > 2)) { const ms = acc / frames; frames = acc = 0; if (ms > 30 && tier > 0) { setTier(tier - 1); warm = 400; } else if (ms > 170 && tier === 0) { still = true; root.classList.add('still'); } } } }
  if (!quiet) kick();
}
let lastSign = null, insLast = null;

function drawReticle(f, near, quiet, dt) {
  let c = null, w = 0, h = 0, label = '', panel = null; const id = STOPS[near].id, settled = 1 - Math.min(1, Math.abs(f - near) * 5);
  if (near === 2 && lock) { const m = city.signs[lock]; c = m.position; w = m.userData.w; h = m.userData.h; label = lock; }
  else if (holo.H[id]) { const g = holo.H[id]; c = vA.copy(g.position); c.y += g.userData.cy; w = h = g.userData.r * 2; label = panels[near].dataset.name; panel = panels[near]; }
  const on = c && settled > .1; let x, y, ok; if (on) { [x, y, ok] = project(c); const d = cam.position.distanceTo(c), px = H / (2 * Math.tan(degToRad(cam.fov / 2)) * d); w = w * px + 22; h = h * px + 22; distEl.textContent = Math.round(d) + ' m'; if (retLabel.textContent !== label) retLabel.textContent = label; }
  const vis = on && ok ? settled : 0; const k = quiet || ra < .05 ? 1 : 1 - Math.exp(-dt * 10);
  if (vis) { rx = lerp(rx, x, k); ry = lerp(ry, y, k); rw = lerp(rw, w, k); rh = lerp(rh, h, k); } ra = quiet ? vis : lerp(ra, vis, 1 - Math.exp(-dt * 8));
  reticle.style.opacity = ra.toFixed(3); reticle.style.transform = `translate(${rx - rw / 2}px,${ry - rh / 2}px)`; reticle.style.width = rw + 'px'; reticle.style.height = rh + 'px';
  if (panel && ra > .05 && !portrait() && !inspect) { const r = panel.getBoundingClientRect(), py = clamp(ry, r.top + 40, r.bottom - 40), x0 = r.right + 6, x1 = rx - rw / 2; leader.setAttribute('d', x1 > x0 + 30 ? `M${x0} ${py}h${Math.min(28, (x1 - x0) / 2)}L${x1 - 14} ${ry}h14` : ''); leader.style.opacity = ra; } else leader.style.opacity = 0;
}

// ---------- plain view
const pb = $('#btn-plain'); function setPlain(v) { plain = v; root.classList.toggle('plain', v); pb.setAttribute('aria-pressed', v); if (v && inspect) setInspect(null); measure(); routeUI(); if (!v) { last = performance.now(); kick(); } try { sessionStorage.plain = v ? 1 : ''; } catch { } }
pb.addEventListener('click', () => setPlain(!plain));

addEventListener('scroll', () => { routeUI(); if (inspect && !drag) { const f = where(scrollY); if (STOPS[Math.round(f)].id !== inspect || Math.abs(f - Math.round(f)) > .1) setInspect(null); } kick(); }, { passive: true });
document.addEventListener('visibilitychange', () => { last = performance.now(); kick(); });

measure(); routeUI(); addEventListener('load', () => { measure(); routeUI(); }); document.fonts.ready.then(() => { measure(); routeUI(); }); let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { measure(); routeUI(); if (city) resize(); }, 120); });
new ResizeObserver(() => { measure(); }).observe($('main'));

async function boot() {
  THREE.ColorManagement.enabled = false;
  const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) throw new Error('WebGL2 unavailable'); gl.getExtension('WEBGL_lose_context')?.loseContext();
  await Promise.all(['100px Bungee', '100px "Tilt Neon"', '800 100px "Saira"'].map(f => document.fonts.load(f, 'PRAKYATH')).concat(document.fonts.load('700 100px "Noto Sans Tamil"', 'வேலூர்')));
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor('#070d10');
  cam = new THREE.PerspectiveCamera(46, W / H, .5, 900); cam.layers.enable(1);
  city = buildCity({ mobile }); holo = buildHolograms(city.scene, { mobile }); plan();
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: mobile ? 2 : 4 }));
  composer.addPass(new RenderPass(city.scene, cam)); bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .62, .72, .62); composer.addPass(bloom); grade = new ShaderPass(gradeShader); grade.uniforms.uTime = U.uTime; composer.addPass(grade);
  dampF = where(scrollY); prevF = dampF; setTier(locked ? +locked : mobile ? 2 : 3); if (dampF > .5) clock = 4;
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.remove('live'); root.classList.add('nogl'); city = null; });
  root.classList.add('live'); last = performance.now(); let sp = ''; try { sp = sessionStorage.plain; } catch { } if (sp || q.has('plain')) setPlain(true); else kick();
  calm.addEventListener('change', kick);
  window.__city = { ready: true, get tier() { return tier; }, get f() { return dampF; }, cam };
}
boot().catch(err => { console.warn('City offline, showing the page without it:', err.message); root.classList.add('nogl'); });
