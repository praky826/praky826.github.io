/* Outcry: no libraries, no network calls. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const C = { pink:'#F4B3BE', blush:'#FCEBEC', ink:'#0F2E28', board:'#0B2A24', citron:'#E6F03C', rose:'#C42C55' };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const P = [
  { s:'ALTR', id:'altr', n:'ALTER-EGO', t:'AI-Powered Digital Personality Analyzer', u:'Alter-ego', k:['FastAPI','PostgreSQL','Pinecone','OpenAI GPT-4','React','Three.js','Tailwind CSS'] },
  { s:'FINV', id:'finv', n:'FINVISTA', t:'Financial Analytics & Management Platform', u:'Finvista', k:['FastAPI','PostgreSQL','SQLAlchemy','React','TypeScript','Tailwind CSS'] },
  { s:'DDOC', id:'ddoc', n:'Dose Doctor', t:'Doctor Prescription Management System', u:'DoseDoctor', k:['Flutter','Firebase Firestore','QR Technology'] },
  { s:'DDST', id:'ddst', n:'DoseDost', t:'Patient Medication Tracking Application', u:'DoseDost', k:['Flutter','Firebase Firestore','Dart'] }
];
const SKILLS = ['Machine Learning','NLP','Sentiment Analysis','LLM Applications','RAG Systems','REST APIs','SQLAlchemy','Python','C','C++','R','React','TypeScript','Tailwind CSS','Vite','Flutter','Dart','Supabase','PostgreSQL'];
const usedIn = t => P.filter(p => p.k.includes(t));

/* ---- motion switch ---- */
const mq = matchMedia('(prefers-reduced-motion: reduce)');
let still = mq.matches;
const mBtn = $('#motion');
function setStill(v) {
  still = v;
  document.documentElement.classList.toggle('still', v);
  mBtn.textContent = v ? 'Play motion' : 'Pause motion';
  mBtn.setAttribute('aria-pressed', v);
}
setStill(still);
mBtn.onclick = () => setStill(!still);
mq.addEventListener('change', e => setStill(e.matches));

/* one rAF loop; each task only runs while its element is on screen */
const tasks = [];
function onScreen(el, fn) {
  const t = { on:false, fn }; tasks.push(t);
  new IntersectionObserver(e => { t.on = e[e.length - 1].isIntersecting; }, { rootMargin:'40px' }).observe(el);
}
let last = performance.now();
requestAnimationFrame(function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  for (const t of tasks) if (t.on) t.fn(now / 1000, dt);
  requestAnimationFrame(loop);
});
function fit(c) {
  const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return [x, w, h];
}
const FONT = '"Archivo", Arial, sans-serif';

/* ---- the name: letters trade width with each other, the line's total never changes ---- */
const h1 = $('#name'), words = $$('.w', h1);
words.forEach(w => { w.innerHTML = [...w.textContent].map(c => `<i>${c}</i>`).join(''); });
let groups = [], ptr = null;
const STOPS = [62, 80, 100, 125];
function measure() {
  const mobile = innerWidth <= 780;
  const pad = parseFloat(getComputedStyle($('.top')).paddingLeft);
  const full = document.documentElement.clientWidth - pad * 2;
  const gap = mobile ? 0 : parseFloat(getComputedStyle(words[1]).marginLeft);
  const mk = els => ({ els, w: els.map(() => []), cur: els.map(() => 90) });
  groups = mobile ? words.map(w => mk($$('i', w))) : [mk($$('i', h1))];
  for (const s of STOPS) {
    groups.forEach(g => g.els.forEach(e => { e.style.width = 'auto'; e.style.fontStretch = s + '%'; }));
    groups.forEach(g => g.els.forEach((e, i) => { g.w[i].push(e.getBoundingClientRect().width); }));
  }
  groups.forEach(g => { g.W = full - gap; g.els.forEach(e => { e.style.width = ''; }); });
  drawName(0, 1, true);
}
const wAt = (a, v) => { let k = 0; while (k < STOPS.length - 2 && v > STOPS[k + 1]) k++; return a[k] + (a[k + 1] - a[k]) * (v - STOPS[k]) / (STOPS[k + 1] - STOPS[k]); };
function drawName(t, dt, force) {
  if (still && !force && !ptr) return;
  for (const g of groups) {
    const n = g.els.length, raw = [];
    const box = h1.getBoundingClientRect();
    let acc = 0; const cx = [];
    g.cur.forEach((v, i) => { const w = wAt(g.w[i], v); cx.push(acc + w / 2); acc += w; });
    const row = g.els[0].getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      let r = 90 + 17 * Math.sin(i * .85 - t * .8) + 11 * Math.sin(i * 1.9 + t * .53);
      if (ptr && ptr.y > row.top - 30 && ptr.y < row.bottom + 30) { const d = (ptr.x - box.left - cx[i]) / (box.width / n); r = 70 + 70 * Math.exp(-d * d / 2.6); }
      raw.push(r);
    }
    let lo = -90, hi = 90;
    for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; let s = 0; raw.forEach((r, i) => { s += wAt(g.w[i], clamp(r + m, 62, 125)); }); if (s < g.W) lo = m; else hi = m; }
    const e = force ? 1 : 1 - Math.exp(-dt * 8);
    raw.forEach((r, i) => { g.cur[i] += (clamp(r + lo, 62, 125) - g.cur[i]) * e; g.els[i].style.fontStretch = g.cur[i].toFixed(2) + '%'; });
  }
}
h1.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') ptr = { x:e.clientX, y:e.clientY }; });
h1.addEventListener('pointerleave', () => { ptr = null; });
document.fonts.ready.then(() => { measure(); onScreen(h1, drawName); });
document.fonts.load('800 40px Archivo').then(measure).catch(() => {});
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(measure, 80); });

/* ---- desk: attention per project, measured from this visit ---- */
const rows = $$('.row'), chart = $('#chart'), plot = $('#plot'), tip = $('#tip');
const val = [0, 0, 0, 0], hist = [{ t:0, v:[0, 0, 0, 0] }];
let open = 1, clock = 0, acc = 0, tourT = 0, touring = true, act = 0, hoverRow = -1, hx = null;
const SPAN = 60;
function select(i, byUser) {
  open = i; if (byUser) touring = false; tourT = 0;
  const p = P[i];
  rows.forEach((r, k) => { r.classList.toggle('on', k === i); k === i ? r.setAttribute('aria-current', 'true') : r.removeAttribute('aria-current'); });
  $('#bTitle').textContent = p.n; $('#bTag').textContent = p.t;
  $('#bMore').href = '#' + p.id; $('#bRepo').href = 'https://github.com/praky826/' + p.u;
  $('#bMore').setAttribute('aria-label', 'Read about ' + p.n); $('#bRepo').setAttribute('aria-label', p.n + ' repository on GitHub');
}
rows.forEach((r, i) => {
  r.setAttribute('role', 'button');
  r.addEventListener('click', e => { e.preventDefault(); select(i, true); if (innerWidth <= 780) $('#board').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block:'nearest' }); });
  r.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); select(i, true); } });
  r.addEventListener('pointerenter', () => { hoverRow = i; }); r.addEventListener('pointerleave', () => { hoverRow = -1; });
});
select(1);
addEventListener('pointermove', e => { act = Math.min(1, act + Math.hypot(e.movementX || 0, e.movementY || 0) / 500); }, { passive:true });
addEventListener('scroll', () => { act = Math.min(1, act + .05); }, { passive:true });
$('#board').addEventListener('pointerenter', () => { tourT = -6; });

function step(dt) {
  clock += dt; acc += dt; act *= Math.exp(-dt * 1.6);
  if (touring && !still) { tourT += dt; if (tourT > 5.5) select((open + 1) % 4); }
  for (let i = 0; i < 4; i++) {
    const g = (i === open ? 1 : 0) + (i === hoverRow ? .6 : 0);
    const rate = g ? (100 - val[i]) * .26 * g * (.55 + act * 1.6) : -val[i] * .07;
    val[i] = clamp(val[i] + rate * dt, 0, 100);
  }
  if (acc > .12) { acc = 0; hist.push({ t:clock, v:val.slice() }); while (hist.length > 2 && hist[1].t < clock - SPAN - 1) hist.shift(); }
}
let outT = 0, slow = 0, seen = '';
function drawDesk(t, dt) {
  if (still) { /* motion paused: redraw once a second, or at once when something is chosen */
    slow += dt; const k = open + '|' + hx + '|' + plot.clientWidth; if (slow < 1 && k === seen) return; seen = k; dt = slow; slow = 0; outT = 1;
  }
  step(dt); outT += dt;
  const [x, w, h] = fit(chart); if (w < 10) return;
  const L = 20, R = w - 62, T = 14, B = h - 28, span = clamp(clock, 6, SPAN), t0 = Math.max(0, clock - SPAN);
  const X = v => L + (v - t0) / span * (R - L), Y = v => B - v / 100 * (B - T);
  x.clearRect(0, 0, w, h); x.lineJoin = x.lineCap = 'round';
  x.font = `500 13px ${FONT}`; x.fillStyle = C.blush; x.strokeStyle = 'rgba(252,235,236,.17)'; x.lineWidth = 1;
  for (const g of [0, 25, 50, 75, 100]) { const y = Math.round(Y(g)) + .5; x.beginPath(); x.moveTo(L, y); x.lineTo(R, y); x.stroke(); if (g === 50 || g === 100) { x.textAlign = 'left'; x.fillText(g, L, y + 15); } }
  const st = span > 30 ? 15 : 5;
  for (let s = Math.ceil(t0 / st) * st; s <= t0 + span + .01; s += st) { const px = X(s); if (px > R - 12) continue; x.textAlign = px < L + 10 ? 'left' : 'center'; x.fillText(s + 's', px, h - 8); }
  const pts = hist.concat({ t:clock, v:val });
  const order = [0, 1, 2, 3].filter(i => i !== open).concat(open);
  for (const i of order) {
    const on = i === open;
    x.beginPath(); pts.forEach((p, k) => { const px = Math.max(L, X(p.t)), py = Y(p.v[i]); k ? x.lineTo(px, py) : x.moveTo(px, py); });
    x.strokeStyle = on ? C.citron : C.pink; x.lineWidth = on ? 4 : 1.75; x.stroke();
    if (on) { x.lineTo(X(clock), B); x.lineTo(Math.max(L, X(pts[0].t)), B); x.closePath(); x.fillStyle = 'rgba(230,240,60,.13)'; x.fill(); }
  }
  /* end labels, nudged apart so they never collide */
  const lab = [0, 1, 2, 3].map(i => ({ i, y:Y(val[i]) })).sort((a, b) => b.y - a.y);
  let prev = B + 17; lab.forEach(l => { l.y = Math.min(l.y, prev - 17); prev = l.y; });
  const ex = X(clock); x.textAlign = 'left'; x.textBaseline = 'middle';
  lab.forEach(l => { const on = l.i === open; x.fillStyle = on ? C.citron : C.pink; if (on) { x.fillRect(ex - 5, Y(val[l.i]) - 5, 10, 10); } x.font = `${on ? 750 : 500} 14px ${FONT}`; x.fillText(P[l.i].s, ex + 11, l.y); });
  x.textBaseline = 'alphabetic';
  if (hx !== null) {
    const px = clamp(hx, L, Math.max(L, ex)), at = t0 + (px - L) / (R - L) * span;
    const p = pts.reduce((a, b) => Math.abs(b.t - at) < Math.abs(a.t - at) ? b : a);
    x.strokeStyle = C.blush; x.lineWidth = 1; x.beginPath(); x.moveTo(px, T); x.lineTo(px, B); x.stroke();
    tip.hidden = false;
    tip.innerHTML = `${Math.round(p.t)}s in` + P.map((q, i) => `<div class="${i === open ? 'on' : ''}"><span>${q.s}</span><span>${Math.round(p.v[i])}</span></div>`).join('');
    tip.style.transform = `translateX(${px + 14 + 125 > w ? px - 128 : px + 14}px)`;
  } else tip.hidden = true;
  if (outT > .2) {
    outT = 0;
    rows.forEach((r, i) => {
      $('output', r).textContent = Math.round(val[i]);
      const [c, cw, ch] = fit($('canvas', r)); c.clearRect(0, 0, cw, ch); c.beginPath();
      pts.forEach((p, k) => { const px = 2 + Math.max(0, p.t - t0) / span * (cw - 4), py = ch - 3 - p.v[i] / 100 * (ch - 6); k ? c.lineTo(px, py) : c.moveTo(px, py); });
      c.strokeStyle = C.ink; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
    });
  }
}
onScreen($('.desk'), drawDesk);
plot.addEventListener('pointermove', e => { hx = e.clientX - plot.getBoundingClientRect().left; });
plot.addEventListener('pointerleave', () => { hx = null; });

/* ---- tape ---- */
{
  const items = [...new Set([...P.flatMap(p => p.k), ...SKILLS])];
  const h = items.map(t => { const u = usedIn(t).map(p => p.s).join(', '); return `<span><b>${t}</b>${u ? 'in ' + u : 'skill'}</span>`; }).join('');
  $('#tape').innerHTML = h + h;
}

/* ---- ALTER-EGO: cloud, clusters, abstract bust ---- */
{
  const c = $('#ego'), N = 1100, pts = []; let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, g = () => (rnd() + rnd() + rnd() + rnd() - 2);
  const sph = () => { const u = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - u * u); return [r * Math.cos(a), u, r * Math.sin(a)]; };
  const cen = [[-1, -.62, .2], [.85, -.72, -.3], [1.15, .55, .35], [-.85, .72, -.35], [.05, .02, .7]];
  for (let i = 0; i < N; i++) {
    const a = sph(), rr = Math.cbrt(rnd()), k = i % 5, b = sph(); let f;
    if (i < N * .56) f = [b[0] * .53, b[1] * .69 - .42, b[2] * .58];
    else if (i < N * .64) { const an = rnd() * 6.283; f = [Math.cos(an) * .24, .2 + rnd() * .36, Math.sin(an) * .24]; }
    else { const v = Math.abs(b[1]); f = [b[0] * 1.12, 1.12 - v * .66, b[2] * .46]; } f = [f[0] * .88, f[1] * .88 + .02, f[2] * .88];
    pts.push({ k, z:rnd(), a:[a[0] * rr * 1.75, a[1] * rr * 1.1, a[2] * rr * 1.2], b:[cen[k][0] + g() * .4, cen[k][1] + g() * .32, cen[k][2] + g() * .4], f, p:null });
    pts[i].p = pts[i].a.slice();
  }
  let stage = 0, rot = .3, drag = null, auto = 0, touched = false;
  const btn = $$('.steps button');
  const go = i => { stage = i; auto = 0; btn.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); };
  btn.forEach((b, i) => { b.onclick = () => { touched = true; go(i); if (still) pts.forEach(p => { p.p = p[['a', 'b', 'f'][i]].slice(); }); }; });
  c.addEventListener('pointerdown', e => { drag = e.clientX; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (drag !== null) { rot += (e.clientX - drag) * .008; drag = e.clientX; } });
  ['pointerup', 'pointercancel'].forEach(n => c.addEventListener(n, () => { drag = null; }));
  onScreen(c, (t, dt) => {
    if (!still) { if (drag === null) rot += dt * .28; if (!touched) { auto += dt; if (auto > 4.2) go((stage + 1) % 3); } }
    const [x, w, h] = fit(c); x.clearRect(0, 0, w, h);
    const S = Math.min(w / 4, h / 2.75), co = Math.cos(rot), si = Math.sin(rot), key = ['a', 'b', 'f'][stage];
    pts.forEach(p => {
      const q = p[key], e = still ? 1 : 1 - Math.exp(-dt * (1.6 + p.z * 3.4));
      for (let k = 0; k < 3; k++) p.p[k] += (q[k] - p.p[k]) * e;
      const X = p.p[0] * co + p.p[2] * si, Z = p.p[2] * co - p.p[0] * si, d = 1 / (1 - Z * .2);
      x.globalAlpha = clamp(.62 + Z * .42, .22, 1);
      x.fillStyle = p.k === 0 ? C.citron : p.k === 1 ? C.pink : p.k === 2 ? '#E8587E' : p.k === 3 ? '#6FBFA8' : C.blush;
      const r = 3.5 * d * (S / 200 + .35); x.fillRect(w / 2 + X * S * d - r / 2, h / 2 + p.p[1] * S * d - r / 2 - S * .02, r, r);
    });
    x.globalAlpha = 1;
  });
}

/* ---- EMI ---- */
{
  const inr = v => '₹' + Math.round(v).toLocaleString('en-IN'), f = ['iP', 'iR', 'iN'].map(i => $('#' + i)), bars = $('#bars'), out = $('#barR');
  let ys = [], cur = -1;
  const say = i => { cur = i; const y = ys[i]; out.textContent = y ? `Year ${i + 1}: ${inr(y.p)} principal, ${inr(y.i)} interest` : ''; };
  const calc = () => {
    const [L, R, Y] = f.map(e => +e.value), r = R / 1200, n = Y * 12, emi = L * r / (1 - Math.pow(1 + r, -n));
    $('#oP').textContent = inr(L); $('#oR').textContent = R + '%'; $('#oN').textContent = Y + (Y > 1 ? ' years' : ' year');
    f[0].setAttribute('aria-valuetext', inr(L)); f[1].setAttribute('aria-valuetext', R + ' percent'); f[2].setAttribute('aria-valuetext', Y + ' years');
    $('#emiV').textContent = inr(emi); $('#tP').textContent = inr(L); $('#tI').textContent = inr(emi * n - L);
    let b = L; ys = [];
    for (let y = 0; y < Y; y++) { let i = 0; for (let m = 0; m < 12; m++) { const q = b * r; i += q; b -= emi - q; } ys.push({ i, p:emi * 12 - i }); }
    if (bars.children.length !== Y) bars.innerHTML = '<div><i class="i"></i><i class="p"></i></div>'.repeat(Y);
    ys.forEach((y, k) => { const d = bars.children[k].children, T = emi * 12; d[0].style.height = y.i / T * 100 + '%'; d[1].style.height = y.p / T * 100 + '%'; });
    say(clamp(cur < 0 ? 0 : cur, 0, Y - 1));
  };
  f.forEach(e => e.addEventListener('input', calc));
  const pick = e => { const d = e.target.closest('#bars>div'); if (d) say([...bars.children].indexOf(d)); };
  bars.addEventListener('pointerover', pick); bars.addEventListener('click', pick); calc();
}

/* ---- doctor to patient ---- */
{
  const M = ['Medicine A', 'Medicine B', 'Medicine C'], T = ['Morning', 'Noon', 'Night'], on = { '0-0':1, '0-2':1, '1-1':1 };
  $('#rx').innerHTML = M.map((m, i) => `<div class="r" role="group" aria-label="${m}"><b>${m}</b>${T.map((t, j) => `<label><input type="checkbox" data-k="${i}-${j}" ${on[i + '-' + j] ? 'checked' : ''}>${t}</label>`).join('')}</div>`).join('');
  const sched = $('#sched'), wire = $('.wire');
  sched.innerHTML = T.map(t => `<li><b>${t}</b><span></span></li>`).join('');
  const put = j => { sched.children[j].lastChild.textContent = M.filter((m, i) => on[i + '-' + j]).join(', ') || 'Nothing due'; };
  T.forEach((_, j) => put(j));
  $('#rx').addEventListener('change', e => {
    const k = e.target.dataset.k, j = +k.split('-')[1]; on[k] = e.target.checked;
    wire.classList.remove('go'); void wire.getBoundingClientRect(); wire.classList.add('go');
    setTimeout(() => { put(j); const li = sched.children[j]; li.classList.remove('hit'); void li.offsetWidth; li.classList.add('hit'); wire.classList.remove('go'); }, still ? 0 : 520);
  });
}

/* ---- order ticket ---- */
const MAIL = 'prakyath238@gmail.com', stat = $('#tStat');
async function copyMail() { try { await navigator.clipboard.writeText(MAIL); stat.textContent = 'Copied ' + MAIL; return true; } catch { stat.textContent = 'Copying was blocked. The address is ' + MAIL; return false; } }
$('#copy').onclick = copyMail;
$('#ticket').addEventListener('submit', e => {
  e.preventDefault(); const d = new FormData(e.target), t = d.get('t'), k = d.get('d'), m = $('#msg').value.trim();
  location.href = `mailto:${MAIL}?subject=${encodeURIComponent(t + ' in ' + k)}&body=${encodeURIComponent('Hi Prakyath,\n\n' + (m || `I’d like to talk about ${t.toLowerCase()} in ${k}.`) + '\n')}`;
  stat.textContent = 'If no draft opened, write to ' + MAIL;
});

/* ---- paper slips on the floor ---- */
{
  const c = $('#slips'), S = []; let W = 0, H = 0, m = null, drawn = false;
  const col = [C.pink, C.blush, C.citron, C.pink, C.blush];
  const words = [...SKILLS, 'Pinecone', 'FastAPI', 'Three.js', 'Firebase', 'ALTR', 'FINV', 'DDOC', 'DDST'];
  function seed(w, h) {
    W = w; H = h; S.length = 0; const n = Math.round(clamp(w * h / 7200, 34, 100));
    for (let i = 0; i < n; i++) S.push({ x:Math.random() * w, y:h * (.04 + Math.random() * .92), r:Math.random() * 6.28, z:still ? 0 : 200 + Math.random() * 700, vx:0, vy:0, vr:0, c:col[i % 5], t:words[i % words.length], w:104 + (i % 3) * 14, h:58 + (i % 2) * 12 });
  }
  c.parentElement.addEventListener('pointermove', e => { const b = c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; m = { x, y, vx:m ? x - m.x : 0, vy:m ? y - m.y : 0, f:1 }; });
  c.parentElement.addEventListener('pointerleave', () => { m = null; });
  onScreen(c, (t, dt) => {
    const [x, w, h] = fit(c); if (Math.abs(w - W) > 40 || Math.abs(h - H) > 40) { seed(w, h); drawn = false; }
    if (still && drawn && !m) return; drawn = true;
    x.clearRect(0, 0, w, h);
    for (const s of S) {
      if (s.z > 0) { s.z -= dt * 520; s.r += dt * 1.4; s.x += Math.sin(t * 3 + s.w) * 1.1; if (s.z < 0) s.z = 0; }
      else if (m && m.f) { const dx = s.x - m.x, dy = s.y - m.y, d = Math.hypot(dx, dy); if (d < 120) { const k = (1 - d / 120), v = Math.min(40, Math.hypot(m.vx, m.vy)); s.vx += (m.vx * 5 + dx / (d + 1) * v * 5) * k; s.vy += (m.vy * 5 + dy / (d + 1) * v * 5) * k; s.vr += (dx * m.vy - dy * m.vx) * .0012 * k * 5; } }
      const q = Math.exp(-dt * 3); s.vx *= q; s.vy *= q; s.vr *= q; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.vr * dt;
      if (s.x < 10 || s.x > w - 10) { s.vx *= -.4; s.x = clamp(s.x, 10, w - 10); } if (s.y < 10 || s.y > h - 10) { s.vy *= -.4; s.y = clamp(s.y, 10, h - 10); }
      x.save(); x.translate(s.x, s.y - s.z); x.rotate(s.r);
      x.fillStyle = 'rgba(3,18,15,.5)'; x.fillRect(-s.w / 2 + 2, -s.h / 2 + 3, s.w, s.h);
      x.fillStyle = s.c; x.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
      x.fillStyle = C.ink; x.font = `700 13px ${FONT}`; x.fillText(s.t, -s.w / 2 + 8, -s.h / 2 + 18, s.w - 16);
      x.globalAlpha = .55; x.fillRect(-s.w / 2 + 8, -s.h / 2 + 27, s.w - 16, 1); x.fillRect(-s.w / 2 + 8, -s.h / 2 + 38, s.w * .55, 1); x.fillRect(-s.w / 2 + 8, -s.h / 2 + 49, s.w * .7, 1);
      x.restore();
    }
    if (m) m.f = 0;
  });
}

/* ---- find anything ---- */
{
  const dlg = $('#pal'), q = $('#q'), res = $('#res'); let list = [], sel = 0, back = null;
  const jump = id => () => { const el = document.getElementById(id); el.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); history.replaceState(null, '', '#' + id); el.tabIndex = -1; el.focus({ preventScroll:true }); };
  const ext = u => () => window.open(u, '_blank', 'noopener');
  const board = i => () => { select(i, true); jump('top')(); };
  const items = () => [
    ...[['projects', 'Projects'], ['book', 'Tech stack'], ['skills', 'Skills'], ['profile', 'Profile'], ['contact', 'Contact']].map(([i, n]) => ({ n, d:'Section', go:jump(i) })),
    ...P.map(p => ({ n:p.n, d:p.t, k:p.s + ' ' + p.k.join(' '), go:jump(p.id) })),
    ...P.map((p, i) => ({ n:`Open ${p.s} on the board`, d:'Switch the chart', k:p.n, go:board(i) })),
    { n:'Email Prakyath', d:MAIL, k:'contact hire', go:() => { location.href = 'mailto:' + MAIL; } },
    { n:'Copy email address', d:MAIL, stay:1, go:copyMail },
    { n:'GitHub', d:'github.com/praky826', go:ext('https://github.com/praky826') },
    { n:'LinkedIn', d:'prakyath-tejsundar', go:ext('https://linkedin.com/in/prakyath-tejsundar-4451573ab') },
    { n:still ? 'Play motion' : 'Pause motion', d:'Animation', go:() => setStill(!still) },
    ...P.map(p => ({ n:p.n + ' repository', d:'GitHub', k:p.s, go:ext('https://github.com/praky826/' + p.u) })),
    ...[...new Set([...SKILLS, ...P.flatMap(p => p.k)])].map(t => { const u = usedIn(t); return { n:t, d:u.length ? 'Used in ' + u.map(p => p.n).join(', ') : 'Skill', only:1, go:jump(u.length ? 'book' : 'skills') }; })
  ];
  let all = [];
  function render() {
    const v = q.value.trim().toLowerCase();
    list = all.filter(i => v ? (i.n + ' ' + (i.k || '') + ' ' + i.d).toLowerCase().includes(v) : !i.only);
    if (v) list.sort((a, b) => (b.n.toLowerCase().startsWith(v) - a.n.toLowerCase().startsWith(v)));
    sel = clamp(sel, 0, Math.max(0, list.length - 1));
    res.innerHTML = list.length ? list.map((i, k) => `<li role="option" id="o${k}" aria-selected="${k === sel}">${i.n}<span>${i.d.replace('&', '&amp;')}</span></li>`).join('') : '<li class="none">No match. Try a project, a skill or “email”.</li>';
    list.length ? q.setAttribute('aria-activedescendant', 'o' + sel) : q.removeAttribute('aria-activedescendant');
    const o = $('#o' + sel); if (o) o.scrollIntoView({ block:'nearest' });
  }
  const show = () => { if (dlg.open) return; back = document.activeElement; all = items(); q.value = ''; sel = 0; dlg.showModal(); render(); q.focus(); };
  const run = async k => {
    const i = list[k]; if (!i) return;
    if (i.stay) { const ok = await i.go(); $$('#res li')[k].lastChild.textContent = ok ? 'Copied' : 'Copy blocked: ' + MAIL; return; }
    dlg.close(); i.go();
  };
  $('#find').onclick = show; $('#palX').onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  q.addEventListener('input', () => { sel = 0; render(); });
  q.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (list.length) { sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length; render(); } }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
  });
  res.addEventListener('click', e => { const o = e.target.closest('[role=option]'); if (o) run(+o.id.slice(1)); });
  addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName) && !['range', 'radio', 'checkbox'].includes(document.activeElement.type);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); show(); }
    else if (!typing && !dlg.open && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key === '/') { e.preventDefault(); show(); }
      else if (/^[1-4]$/.test(e.key)) select(+e.key - 1, true);
    }
  });
}
})();
