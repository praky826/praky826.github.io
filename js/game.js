/* game.js: movement, camera, the living bits of the world, and the panels */
(function () {
  'use strict';
  const PQ = window.PQ, A = PQ.art, { G, W, ZONES, STALLS } = A;
  const $ = s => document.querySelector(s);
  const root = document.documentElement, game = $('#game'), cv = $('#stage'), panel = $('#panel');
  const ctx = cv.getContext('2d', { alpha: false });
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)');

  /* ---------- things you can open; each one points at its section in the readable page ---------- */
  const THINGS = [
    { x: 79, w: 66, h: 52, name: 'ABOUT PRAKYATH', el: 'about-me' },
    { x: 449, w: 120, h: 110, name: 'EDUCATION', el: 'education' },
    ...STALLS.map((s, i) => ({ x: s.x + 50, w: 100, h: 68, name: ['AI + ML SKILLS', 'BACKEND SKILLS', 'FRONTEND SKILLS', 'MOBILE SKILLS', 'DATABASES'][i], el: ['skill-ai', 'skill-backend', 'skill-frontend', 'skill-mobile', 'skill-data'][i] })),
    { x: 1750, w: 116, h: 126, name: 'THE TROPHY', el: 'trophy' },
    { x: 2235, w: 200, h: 126, name: 'ALTER-EGO', el: 'project-alter-ego' },
    { x: 2499, w: 200, h: 120, name: 'FINVISTA', el: 'project-finvista' },
    { x: 2762, w: 190, h: 116, name: 'DOSE DOCTOR', el: 'project-dose-doctor' },
    { x: 3027, w: 180, h: 112, name: 'DOSEDOST', el: 'project-dosedost' },
    { x: 3416, w: 34, h: 48, name: 'EMAIL', el: 'contact-email' },
    { x: 3507, w: 66, h: 76, name: 'GITHUB', el: 'contact-github' },
    { x: 3606, w: 48, h: 66, name: 'LINKEDIN', el: 'contact-linkedin' },
    { x: 3755, w: 90, h: 98, name: 'THE FRONT DOOR', el: 'open-to' }
  ];
  const PLATFORMS = [
    ...STALLS.flatMap(s => [{ x: s.x - 5, w: 110, h: 68 }, { x: s.x - 26, w: 20, h: 26 }]),
    { x: 1700, w: 100, h: 14 }, { x: 1716, w: 68, h: 28 }, { x: 1732, w: 36, h: 40 },
    { x: 1594, w: 34, h: 30 }, { x: 1628, w: 24, h: 66 }, { x: 1590, w: 30, h: 100 }, { x: 1650, w: 200, h: 127 }, { x: 1880, w: 36, h: 34 }, { x: 1850, w: 22, h: 72 },
    { x: 2612, w: 18, h: 20 }, { x: 436 - 300, w: 52, h: 14 }
  ];
  const JARS = [];
  STALLS.forEach((s, i) => {
    const names = [...document.querySelectorAll('#' + THINGS[2 + i].el + ' .tags li')].map(n => n.textContent.trim());
    names.forEach((n, k) => { const span = names.length > 1 ? (k / (names.length - 1) - .5) * 86 : 0; JARS.push({ x: s.x + 50 + span, h: 82 + (k % 2) * 13, n, col: s.a === '#2456a6' ? '#4f8fe0' : s.a, got: 0 }); });
  });

  /* ---------- small creatures, as character maps ---------- */
  const SPR = {
    goat: { p: { o: '#2b2036', w: '#fbf0dc', s: '#d3b49a', h: '#8c6a5a', r: '#e8443f' }, a: ['...........h.h..', '..........oh.ho.', '..........owwwo.', 'o........wwowwws', 'wo.wwwwwwwwwwwss', '.wwwwwwwwwwrrr..', '.wwwwwwwwwwwws..', '.wwwwwwwwwwws...', '.sswwwwwwwss....', '..ws.ws.ws.ws...', '..ws.ws.ws.ws...', '..oo.oo.oo.oo...'] },
    crow: { p: { o: '#1d1838', b: '#3b3563', y: '#e0a060' }, a: ['...oo..', '..owooy', '.obboo.', 'obbbo..', 'o.y.y..'] },
    crow2: { p: { o: '#1d1838', b: '#3b3563', y: '#e0a060' }, a: ['b...b..', '.bo.bo.', '..ooooy', '.ooo...', 'oo.....'] },
    crow3: { p: { o: '#1d1838', b: '#3b3563', y: '#e0a060' }, a: ['.......', '..ooooy', '.oooo..', 'oobobo.', '.b..b..'] },
    cat: { p: { o: '#0e0b22', c: '#e8954a', d: '#b8603a', w: '#ffe3c0' }, a: ['...........c.c', '...........ccc', '..ccdccdccccoc', '.cccdccdccccww', 'cccccccccccwc.', 'ccccccccccwww.'] }
  };
  const sprite = (s, x, y, flip) => s.a.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const k = s.p[row[i]]; if (k) { ctx.fillStyle = k; ctx.fillRect(Math.round(x) + (flip ? row.length - 1 - i : i), Math.round(y) + j, 1, 1); } } });

  /* ---------- state ---------- */
  const hero = { x: 128, y: 0, vx: 0, vy: 0, dir: 1, ground: true, phase: 0, squash: 0, t: 0, moving: false, blink: false };
  const keys = {}; let mode = 'title', cam = 0, vw = 360, vh = 225, scale = 4, depth = 44, world, back, backData, buf, T = 0, last = 0, zone = -1, near = null, goal = null, coyote = 0, buffer = 0, iris = null, delivered = false, chilli = false, running = false, raf = 0, dirty = true;
  const floats = [], puffs = [], crows = [{ x: 60, h: 76 }, { x: 170, h: 76 }, { x: 300, h: 59 }, { x: 1700, h: 134 }, { x: 1790, h: 134 }, { x: 2210, h: 88 }, { x: 2560, h: 90 }].map(c => ({ ...c, y: c.h, x0: c.x, fly: 0 }));
  const opened = new Set();
  let GEARS;
  function makeGears() {
    const mk = (rad, teeth, mid, light) => { const fr = []; for (let i = 0; i < 12; i++) { const k = document.createElement('canvas'), n = rad * 2 + 14; k.width = k.height = n; A.gear(n >> 1, n >> 1, rad, teeth, i / 12 * Math.PI * 2 / 5, mid, light, '#1b373f', k.getContext('2d')); fr.push(k); } return fr; };
    const brass = mk(26, 15, '#8c7a42', '#d8c06a'), iron = mk(15, 10, '#4b6f70', '#86ada0'), small = mk(11, 10, '#a08a48', '#ecd580');
    return [{ f: brass, x: 1572, h: 62, s: 5 }, { f: iron, x: 1605, h: 85, s: -9 }, { f: small, x: 1545, h: 26, s: -11 }, { f: brass, x: 1900, h: 88, s: -5 }, { f: iron, x: 1940, h: 70, s: 9 }, { f: small, x: 1880, h: 124, s: 11 }];
  }

  function resize() {
    const w = innerWidth, h = innerHeight, portrait = h > w * 1.15;
    scale = Math.max(2, Math.round(portrait ? w / 195 : Math.min(w / 340, h / 212)));
    vw = Math.ceil(w / scale); vh = Math.ceil(h / scale); depth = portrait ? Math.round(Math.min(150, vh * .31)) : Math.max(44, Math.round(vh * .19));
    if (vh > G + depth + 60) { /* tall view: the sky simply continues */ }
    cv.width = vw; cv.height = vh; cv.style.width = vw * scale + 'px'; cv.style.height = vh * scale + 'px'; ctx.imageSmoothingEnabled = false;
    back = document.createElement('canvas'); back.width = vw; back.height = vh; backData = back.getContext('2d').createImageData(vw, vh); buf = new Uint32Array(backData.data.buffer);
    root.style.setProperty('--px', scale + 'px'); root.style.setProperty('--soil', depth * scale + 'px'); cam = camTarget(); dirty = true;
  }
  const camTarget = () => Math.max(0, Math.min(W - vw, mode === 'title' ? 0 : hero.x - vw * (hero.dir > 0 ? .42 : .58)));
  function zoneF(x) {                       // 0..4, holding steady inside a stop and easing across borders
    for (let i = 0; i < 4; i++) { const b = ZONES[i].x1; if (x < b - 110) return i; if (x < b + 110) return i + (x - b + 110) / 220; } return 4;
  }

  /* ---------- update ---------- */
  function surface(x, y) { let best = 0; for (const p of PLATFORMS) if (x > p.x - 4 && x < p.x + p.w + 4 && p.h <= y + .01 && p.h > best) best = p.h; return best; }
  function update(dt) {
    T += dt; hero.t = T; hero.blink = T % 3.7 < .12;
    let ax = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (ax) goal = null;
    if (goal) { const d = goal.x - hero.x; if (Math.abs(d) < 3) { const g = goal; goal = null; if (g.thing) open(g.thing); } else ax = Math.sign(d); }
    const top = keys.run ? 175 : 122; hero.vx += (ax * top - hero.vx) * Math.min(1, dt * (ax ? 11 : 15)); if (!ax && Math.abs(hero.vx) < 4) hero.vx = 0;
    if (ax) hero.dir = ax; hero.x = Math.max(12, Math.min(W - 40, hero.x + hero.vx * dt)); hero.moving = Math.abs(hero.vx) > 12; hero.phase += Math.abs(hero.vx) * dt * .1;
    coyote = hero.ground ? .1 : coyote - dt; buffer -= dt;
    if (buffer > 0 && coyote > 0) { hero.vy = -252; hero.ground = false; buffer = coyote = 0; PQ.audio.play('jump'); puff(hero.x, hero.y, 4); }
    const floor = surface(hero.x, hero.y);
    if (hero.ground && floor < hero.y - .5) { if (hero.y - floor < 15) hero.y = floor; else hero.ground = false; }
    if (!hero.ground) {
      hero.vy += (hero.vy < 0 && !keys.jump ? 1150 : 640) * dt; hero.vy = Math.min(hero.vy, 330); const ny = hero.y - hero.vy * dt;
      if (hero.vy > 0 && ny <= floor) { hero.y = floor; if (hero.vy > 120) { hero.squash = 1; PQ.audio.play('land'); puff(hero.x, floor, 5); } hero.vy = 0; hero.ground = true; } else hero.y = ny;
    } else if (keys.down && hero.y > 0) { hero.y -= 1.5; hero.ground = false; hero.vy = 30; }
    // gentle steps up onto the dais
    if (hero.ground) for (const p of PLATFORMS) if (p.h - hero.y > 0 && p.h - hero.y <= 15 && p.w > 30 && p.x > 1690 && p.x < 1800 && hero.x > p.x && hero.x < p.x + p.w) hero.y = p.h;
    hero.squash *= Math.pow(.0005, dt);
    JARS.forEach(j => { if (!j.got && Math.abs(j.x - hero.x) < 13 && j.h > hero.y - 6 && j.h < hero.y + 34) { j.got = T; PQ.audio.play('jar'); floats.forEach(f => f.h += 13); floats.push({ x: j.x, h: j.h + 10, s: j.n.toUpperCase(), t: 0 }); say(j.n); count(); } });
    if (!chilli && Math.abs(hero.x - 1836) < 12 && hero.y > 110) { chilli = true; PQ.audio.play('done'); floats.push({ x: 1812, h: 160, s: 'SECRET CHILLI. NO USE. VERY PROUD.', t: -2 }); }
    crows.forEach(c => { if (!c.fly && Math.abs(c.x - hero.x) < 42 && Math.abs(c.h - hero.y) < 90 && hero.moving) c.fly = .01; if (c.fly) { c.fly += dt; c.x += dt * 70; c.y += dt * (28 + 22 * Math.sin(c.fly * 3)); } });
    floats.forEach(f => f.t += dt); while (floats.length && floats[0].t > 1.3) floats.shift();
    puffs.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; }); for (let i = puffs.length; i--;) if (puffs[i].t > .45) puffs.splice(i, 1);
    const ct = camTarget(); cam += (ct - cam) * (calm.matches ? 1 : Math.min(1, dt * 4.5));
    let n = null, bd = 1e9; THINGS.forEach(t => { const d = Math.abs(t.x - hero.x); if (d < t.w / 2 + 8 && d < bd) { bd = d; n = t; } });
    if (n !== near) { near = n; $('#act').classList.toggle('ready', !!n); $('#act span').textContent = n ? 'Open' : 'Walk on'; if (n) say(n.name.toLowerCase() + ', press E to open'); }
    enter(A.zoneAt(hero.x)); clock();
  }
  const puff = (x, y, n) => { if (calm.matches) return; for (let i = 0; i < n; i++) puffs.push({ x: x + (i - n / 2) * 3, y: y + 1, vx: (i - (n - 1) / 2) * 16, vy: 12 + i % 2 * 9, t: 0 }); };
  let lastClock = '';
  function clock() {
    const z = ZONES[A.zoneAt(hero.x)], i = ZONES.indexOf(z), H = [6, 10, 14, 18, 21, 23], f = (hero.x - z.x0) / (z.x1 - z.x0), m = Math.floor((H[i] + (H[i + 1] - H[i]) * f) * 6) * 10, s = String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    if (s !== lastClock) { lastClock = s; $('#clock').textContent = s; }
    $('#train').style.setProperty('--at', ((i + Math.min(1, f)) / 5).toFixed(4));
  }
  const say = s => { $('#live').textContent = s; };
  function enter(z) {
    if (z === zone) return; zone = z; $('#stop').textContent = ZONES[z].name; PQ.audio.zone(z); if (mode === 'play') say('Now at ' + ZONES[z].name.toLowerCase());
    document.querySelectorAll('#line button').forEach((b, i) => b.toggleAttribute('aria-current', i === z));
  }
  const count = () => { const n = JARS.filter(j => j.got).length; $('#jars b').textContent = n; $('#jars').classList.add('show'); if (n === JARS.length) { PQ.audio.play('done'); floats.push({ x: hero.x, h: hero.y + 56, s: 'EVERY JAR!', t: -1 }); } };

  /* ---------- draw ---------- */
  const wrap = (n, m) => ((n % m) + m) % m;
  function draw() {
    const cx = Math.round(cam), hz = vh - depth, zf = zoneF(cx + vw / 2), t = calm.matches ? 0 : T, ox = -cx, oy = hz - G;
    A.backdrop(buf, vw, vh, cx, zf, hz, t); ctx.putImageData(backData, 0, 0);
    const Y = h => hz - Math.round(h), vis = (x, m) => x > cx - m && x < cx + vw + m;
    // flying kites over project street
    [[2300, 150, '#ffd84d', '#e0405a'], [2600, 172, '#5fe3e0', '#f25c8e'], [2850, 158, '#fff0c4', '#3b2a78']].forEach(([x, h, a, b], i) => { if (!vis(x, 60)) return; const kx = x + Math.sin(t * .6 + i * 2) * 14 - cx | 0, ky = Y(h + Math.sin(t * .9 + i) * 6); for (let j = -7; j <= 7; j++) { const w = 7 - Math.abs(j); ctx.fillStyle = a; ctx.fillRect(kx - w, ky + j, w + 1, 1); ctx.fillStyle = b; ctx.fillRect(kx, ky + j, w + 1, 1); } ctx.fillStyle = b; for (let j = 0; j < 12; j++) ctx.fillRect(kx + Math.round(Math.sin(j * .7 + t * 4) * 2), ky + 8 + j, 1, 1); });
    // gears turn behind the arch
    GEARS.forEach(g => { if (vis(g.x, 50)) { const k = g.f[wrap(Math.floor(t * g.s), 12)]; ctx.drawImage(k, g.x - cx - (k.width >> 1), Y(g.h) - (k.height >> 1)); } });
    ctx.drawImage(world, cx, 0, vw, world.height, 0, oy, vw, world.height);
    if (oy + world.height < vh) { ctx.fillStyle = '#0a0a18'; ctx.fillRect(0, oy + world.height, vw, vh); }
    // hall of mirrors: the reflection faces the other way
    if (vis(2235, 80)) { ctx.save(); ctx.beginPath(); ctx.rect(2192 - cx, Y(54), 86, 54); ctx.clip(); if (hero.x > 2170 && hero.x < 2300 && hero.y < 60) { A.tiffo(ctx, { ...hero, x: 2235 - (hero.x - 2235) - cx, y: Y(hero.y) - 5, dir: -hero.dir }); ctx.globalAlpha = .38; ctx.fillStyle = '#1fa0b8'; ctx.fillRect(2192 - cx, Y(54), 86, 54); ctx.globalAlpha = 1; } ctx.fillStyle = 'rgba(200,250,255,.5)'; const s = wrap(t * 26, 190); for (let j = 0; j < 54; j++) ctx.fillRect(2192 - cx + s - j * .6 | 0, Y(54) + j, 3, 1); ctx.fillStyle = '#a98cf5'; ctx.fillRect(2234 - cx, Y(54), 2, 54); ctx.restore(); }
    // marquee bulbs
    for (let i = 0; i < 24; i++) { const x = 2144 + i * 8; if (vis(x, 4)) { ctx.fillStyle = (i + Math.floor(t * 5)) % 3 ? '#8c4a6a' : '#fff6c0'; ctx.fillRect(x - cx, Y(88) - 1, 2, 2); ctx.fillRect(x - cx, Y(64), 2, 2); } }
    // wire: doses synced from doctor to patient and back
    if (cx + vw > 2800 && cx < 3100) { const x0 = 2815, x1 = 3085, y = k => 131 + 12 * k - Math.sin(k * Math.PI) * 9; ctx.fillStyle = '#3a2450'; for (let x = x0; x < x1; x++) ctx.fillRect(x - cx, Y(y((x - x0) / 270)), 1, 1); [0, .33, .66].forEach((o, i) => { let k = (t * .16 + o) % 1; if (i === 1) k = 1 - k; const px = x0 + k * 270 - cx | 0, py = Y(y(k)) - 1; ctx.fillStyle = '#3a2450'; ctx.fillRect(px - 5, py - 2, 10, 6); ctx.fillStyle = '#e0405a'; ctx.fillRect(px - 4, py - 1, 4, 4); ctx.fillStyle = '#fff0dc'; ctx.fillRect(px, py - 1, 4, 4); }); }
    // steam
    const steam = (x, h, col, n = 5) => { if (!vis(x, 30) || calm.matches) return; ctx.fillStyle = col; for (let i = 0; i < n; i++) { const k = (t * .3 + i / n) % 1, w = 2 + k * 5 | 0; ctx.fillRect(x + Math.sin(k * 5 + i) * 4 - cx | 0, Y(h + k * 34), w, Math.max(1, w - 1)); } };
    steam(3798, 116, '#7f9cc4');
    // creatures
    if (vis(1088, 40)) { const chew = Math.floor(t * 3) % 2; sprite(SPR.goat, 1090 - cx, Y(68) - 12 + 0, hero.x < 1090); if (chew) { ctx.fillStyle = '#d3b49a'; ctx.fillRect((hero.x < 1090 ? 1090 : 1105) - cx, Y(68) - 7, 1, 1); } if (Math.abs(hero.x - 1098) < 30 && hero.y > 50) bubble('MEH.', 1098 - cx, Y(88)); }
    if (vis(3700, 40)) { sprite(SPR.cat, 3702 - cx, Y(73) - 6 - 1); }
    crows.forEach(c => { if (vis(c.x, 20) && c.fly < 5) sprite(c.fly ? (Math.floor(c.fly * 9) % 2 ? SPR.crow2 : SPR.crow3) : SPR.crow, c.x - cx, Y(c.fly ? c.y : c.h) - 5); });
    // jars
    JARS.forEach((j, i) => { if (j.got || !vis(j.x, 12)) return; A.jar(ctx, j.x - cx, Y(j.h) + Math.round(Math.sin(t * 2.5 + i) * 1.5), j.col); });
    if (!chilli && vis(1836, 20)) { const x = 1836 - cx, y = Y(134) + Math.round(Math.sin(t * 3)); ctx.fillStyle = '#e8443f'; ctx.fillRect(x - 4, y, 7, 3); ctx.fillRect(x - 6, y + 2, 4, 2); ctx.fillStyle = '#ff9a80'; ctx.fillRect(x - 2, y, 3, 1); ctx.fillStyle = '#5fb86f'; ctx.fillRect(x + 3, y - 1, 2, 2); }
    // night lights: dithered pools
    glow(3661, 57, 26, cx, Y, '#ffd98a'); glow(3755, 34, 24, cx, Y, '#ff9a72'); glow(3507, 46, 13, cx, Y, '#ffd98a'); glow(3606, 30, 17, cx, Y, '#ffe3a0'); [2374, 2640, 2904, 3150].forEach(x => glow(x + 1, 51, 14, cx, Y, '#ffe9a8')); [1646, 1934].forEach(x => glow(x + 1, 43, 14, cx, Y, '#b8ffd0'));
    // dust, hero
    puffs.forEach(p => { ctx.fillStyle = 'rgba(255,246,220,.85)'; const s = p.t < .2 ? 3 : 2; ctx.fillRect(p.x - cx | 0, Y(p.y), s, s); });
    if (hero.y > 2 || !hero.ground) { const f = surface(hero.x, hero.y); ctx.fillStyle = 'rgba(20,14,40,.35)'; ctx.fillRect(hero.x - 7 - cx | 0, Y(f), 14, 1); }
    A.tiffo(ctx, { ...hero, x: Math.round(hero.x) - cx, y: Y(hero.y) });
    // weather by stop
    if (!calm.matches) {
      const rain = Math.max(0, 1 - Math.abs(zf - 2) * 1.6); if (rain) for (let i = 0; i < 90 * rain; i++) { const x = wrap(i * 97.3 + t * 18 - cx * .9, vw + 20) - 10, y = wrap(i * 53.7 - t * (150 + i % 5 * 26), hz + 20) - 10; ctx.fillStyle = i % 3 ? '#8fc0b8' : '#d8f0e4'; ctx.fillRect(x | 0, y | 0, 1, 5 + i % 4); if (i % 4 === 0) ctx.fillRect(x - 1 | 0, hz - (T * 40 + i * 3) % 5 | 0, 2, 1); }
      const petals = Math.max(0, 1 - Math.abs(zf - 3) * 1.5); for (let i = 0; i < 16 * petals; i++) { const x = wrap(i * 71 - t * (16 + i % 4 * 5) - cx * .8, vw), y = wrap(i * 47 + t * (9 + i % 3 * 5), hz); ctx.fillStyle = i % 2 ? '#ffb347' : '#ffe08a'; ctx.fillRect(x + Math.sin(t * 2 + i) * 4 | 0, y | 0, 2, 1 + (Math.floor(t * 4 + i) & 1)); }
      const fly = Math.max(0, zf - 3); for (let i = 0; i < 22 * fly; i++) { if (Math.sin(t * 2 + i * 1.7) < -.1) continue; ctx.fillStyle = i % 3 ? '#e4ff8a' : '#ffffff'; ctx.fillRect(wrap(i * 61 + Math.sin(t * .7 + i) * 14 - cx, vw) | 0, hz - 8 - wrap(i * 37 + Math.sin(t + i) * 8, 90) | 0, 1, 1); }
    }
    // sky lanterns once lunch is delivered
    if (delivered) for (let i = 0; i < 16; i++) { const k = calm.matches ? (i * .137) % 1 : (T * .045 + i * .137) % 1, x = 3560 + (i * 83) % 330 - cx + Math.sin(T * .5 + i) * 6 | 0, y = Y(60 + k * 190); ctx.fillStyle = '#c23a2c'; ctx.fillRect(x - 3, y, 7, 7); ctx.fillStyle = '#ffb347'; ctx.fillRect(x - 2, y + 1, 5, 6); ctx.fillStyle = '#fff3c0'; ctx.fillRect(x - 1, y + 5, 3, 2); }
    floats.forEach(f => label(f.s, f.x - cx, Y(f.h + Math.max(0, f.t) * 14)));
    if (mode === 'play' && near && !panel.open && !iris) bubble((coarse.matches ? '' : 'E: ') + near.name, hero.x - cx, Y(hero.y + 48));
    if (iris) { const k = iris.t, R = Math.hypot(vw, vh) * .62 * (k < .5 ? 1 - k * 2 : k * 2 - 1), hx = hero.x - cx, hy = Y(hero.y + 14); ctx.fillStyle = '#14112b'; for (let y = 0; y < vh; y++) { const d = R * R - (y - hy) * (y - hy); if (d <= 0) ctx.fillRect(0, y, vw, 1); else { const s = Math.sqrt(d); ctx.fillRect(0, y, Math.max(0, hx - s) | 0, 1); ctx.fillRect(hx + s | 0, y, vw, 1); } } }
  }
  function glow(x, h, R, cx, Y, col) { const X = x - cx; if (X < -R || X > vw + R) return; ctx.fillStyle = col; const y0 = Y(h); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.sqrt(i * i + j * j) / R; if (d < 1 && d > .2 && (1 - d) * .34 > A.BAYER[((y0 + j) & 3) * 4 + ((x + i) & 3)]) ctx.fillRect(X + i, y0 + j, 1, 1); } }
  function bubble(s, x, y) {
    const w = A.textW(s) + 10; x = Math.round(Math.max(3, Math.min(vw - w - 3, x - w / 2))); y = Math.round(Math.max(24, y - 9));
    ctx.fillStyle = '#1a1730'; ctx.fillRect(x + 1, y - 1, w - 2, 15); ctx.fillRect(x, y, w, 13); ctx.fillStyle = '#ffc928'; ctx.fillRect(x + 1, y, w - 2, 13); ctx.fillStyle = '#ffe78a'; ctx.fillRect(x + 1, y, w - 2, 1); A.text(ctx, s, x + 5, y + 4, '#1a1730');
  }
  function label(s, x, y) { const w = A.textW(s); x = Math.round(Math.max(4, Math.min(vw - w - 4, x - w / 2))); y |= 0; ctx.fillStyle = '#1a1730'; ctx.fillRect(x - 3, y - 3, w + 6, 11); A.text(ctx, s, x, y, '#ffffff'); }

  /* ---------- loop ---------- */
  function frame(now) {
    raf = requestAnimationFrame(frame); let dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (panel.open) { if (dirty) draw(); dirty = false; return; } dirty = true;
    if (mode === 'title') { T += dt; hero.t = T; hero.blink = T % 3.7 < .12; }
    else if (iris) { const before = iris.t; iris.t += dt * 1.7; if (before < .5 && iris.t >= .5) { place(iris.x); } if (iris.t >= 1) iris = null; T += dt; }
    else { while (dt > 0) { const s = Math.min(dt, 1 / 90); update(s); dt -= s; if (panel.open) break; } }
    draw();
  }
  function run(on) { if (on === running) return; running = on; cancelAnimationFrame(raf); if (on) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  /* ---------- actions ---------- */
  function place(x) { hero.x = x; hero.y = 0; hero.vx = hero.vy = 0; hero.ground = true; hero.dir = 1; cam = camTarget(); enter(A.zoneAt(x)); clock(); }
  function travel(i) { start(); goal = null; const x = i === 0 ? 128 : ZONES[i].spawn + 20; if (calm.matches) { place(x); return; } if (iris) return; iris = { t: 0, x }; PQ.audio.play('travel'); }
  function start() { if (mode === 'play') return; mode = 'play'; game.classList.add('playing'); $('#title').inert = true; cv.focus({ preventScroll: true }); say('Playing. Arrow keys to walk, space to jump, E to open.'); }
  function open(th) {
    if (panel.open) return; const src = document.getElementById(th.el); if (!src) return;
    const n = src.cloneNode(true); n.removeAttribute('id'); n.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    const h = n.querySelector('h3'); $('#panel-title').textContent = h ? h.textContent : th.name; if (h) h.remove();
    const body = $('#panel-body'); body.replaceChildren(...n.childNodes); body.className = 'panel-body from-' + th.el; panel.dataset.zone = ZONES[A.zoneAt(th.x)].id; Object.keys(keys).forEach(k => keys[k] = false); goal = null;
    opened.add(th.el); PQ.audio.play('open'); if (th.el === 'open-to' && !delivered) { delivered = true; PQ.audio.play('done'); }
    $('#panel-note').textContent = th.el === 'open-to' ? 'Lunch delivered. Thanks for walking the whole line.' : ''; panel.showModal(); panel.scrollTop = 0; $('#panel-close').focus({ preventScroll: true }); dirty = true;
  }
  panel.addEventListener('close', () => { PQ.audio.play('close'); cv.focus({ preventScroll: true }); });
  panel.addEventListener('click', e => { if (e.target === panel) panel.close(); });
  $('#panel-close').onclick = () => panel.close();
  function act() { if (mode !== 'play') return start(); if (near && !iris) open(near); }

  const MAP = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'jump', w: 'jump', W: 'jump', ' ': 'jump', ArrowDown: 'down', s: 'down', S: 'down', Shift: 'run' };
  addEventListener('keydown', e => {
    if (!running || panel.open || e.ctrlKey || e.metaKey || e.altKey) return; const onUI = e.target.closest && e.target.closest('button,a');
    if (onUI && (e.key === ' ' || e.key === 'Enter')) return;
    const k = MAP[e.key];
    if (k) { if (k !== 'run') { e.preventDefault(); start(); } if (k === 'jump' && !keys.jump) buffer = .12; keys[k] = true; }
    else if (e.key === 'Enter' || e.key === 'e' || e.key === 'E') { e.preventDefault(); if (!e.repeat) act(); }
    else if (e.key === 'm' || e.key === 'M') sound(); else if (e.key === 'r' || e.key === 'R') show('read'); else if (e.key >= '1' && e.key <= '5') travel(+e.key - 1);
  });
  addEventListener('keyup', e => { const k = MAP[e.key]; if (k) keys[k] = false; });
  addEventListener('blur', () => Object.keys(keys).forEach(k => keys[k] = false));
  document.querySelectorAll('[data-hold]').forEach(b => {
    const k = b.dataset.hold, set = v => e => { e.preventDefault(); if (v) { start(); if (k === 'jump') buffer = .12; try { b.setPointerCapture(e.pointerId); } catch (_) {} } keys[k] = v; b.classList.toggle('down', v); };
    b.addEventListener('pointerdown', set(true)); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => b.addEventListener(n, set(false))); b.addEventListener('contextmenu', e => e.preventDefault());
  });
  $('#act').onclick = act;
  cv.addEventListener('pointerdown', e => {
    if (mode !== 'play') return start(); if (iris) return; const x = e.clientX / scale + cam, h = vh - depth - e.clientY / scale;
    const th = THINGS.find(t => Math.abs(t.x - x) < t.w / 2 && h < t.h && h > -4) || (near && Math.abs(x - hero.x) < 50 && h > hero.y && h < hero.y + 64 ? near : null);
    if (h < -20) return; goal = { x: th ? (th === near ? hero.x : th.x) : x, thing: th };
  });
  document.querySelectorAll('#line button').forEach((b, i) => b.onclick = () => { travel(i); cv.focus({ preventScroll: true }); });
  function sound() { const on = PQ.audio.toggle(); const b = $('#sound'); b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? 'Sound on' : 'Sound off'; }
  $('#sound').onclick = sound; $('#start').onclick = start;

  /* ---------- switching between the game and the readable page ---------- */
  function show(v, hash) {
    const g = v === 'game'; root.classList.toggle('game-on', g); game.hidden = !g; $('#read').inert = g; run(g && !document.hidden); PQ.audio.hush(!g);
    if (g) { scrollTo(0, 0); resize(); if (location.hash !== '#play') history.replaceState(null, '', '#play'); }
    else { if (panel.open) panel.close(); const id = hash || 'top'; if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id); const el = document.getElementById(id); if (el) { el.scrollIntoView({ behavior: 'instant' }); } const h = $('#read h1'); if (!hash) h.focus({ preventScroll: true }); }
  }
  document.querySelectorAll('[data-show]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); show(b.dataset.show, b.dataset.show === 'read' && mode === 'play' ? ZONES[Math.max(0, zone)].id : ''); }));
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h === 'play') show('game'); else if (root.classList.contains('game-on')) show('read', h); });
  document.addEventListener('visibilitychange', () => { run(!document.hidden && root.classList.contains('game-on')); PQ.audio.hush(document.hidden || !root.classList.contains('game-on')); });
  addEventListener('resize', () => { if (running || root.classList.contains('game-on')) resize(); });

  world = A.buildWorld(); GEARS = makeGears(); $('#jars i').textContent = JARS.length; enter(0); clock();
  const h = location.hash.slice(1); show(h && h !== 'play' && document.getElementById(h) ? 'read' : 'game', h);
  root.classList.add('ready');

  // used by tools/bake-art.js to export the still pictures in ./art, and by tests
  PQ.debug = { hero, JARS, THINGS, get mode() { return mode; }, get delivered() { return delivered; }, place: x => { start(); place(x); },
    still(x, w, up, down, zf, sunless) { const o = [vw, vh, depth, cam, mode, back, backData, buf, near]; run(false); vw = w; vh = up + down; depth = down; cam = x; mode = 'still'; cv.width = w; cv.height = vh; back = document.createElement('canvas'); back.width = w; back.height = vh; backData = back.getContext('2d').createImageData(w, vh); buf = new Uint32Array(backData.data.buffer); draw(); return cv.toDataURL(); } };
})();
