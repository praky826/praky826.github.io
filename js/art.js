/* art.js: every pixel of the world is painted here, in code. No image assets, no borrowed sprites. */
(function () {
  'use strict';
  const PQ = window.PQ = window.PQ || {};
  const G = 170;            // ground row inside the world canvas
  const DEEP = 170;         // rows of soil under the ground
  const W = 3900;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);

  // seeded random, so the world is the same on every visit
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));

  /* ---------- zones: one day, five stops ---------- */
  const ZONES = [
    { id: 'about', name: 'ABOUT', time: '06:00', x0: 0, x1: 640, spawn: 40,
      sky: ['#2c2a63', '#5b4596', '#a7599f', '#ea7f8c', '#ffb98a', '#ffe0a3'],
      hills: ['#8a5a9c', '#6a4488', '#4b3273'], lit: '#c77f9f', cloud: ['#ffd0b0', '#e58fa0', '#a7609f'] },
    { id: 'skills', name: 'SKILLS', time: '10:00', x0: 640, x1: 1440, spawn: 662,
      sky: ['#1f86b8', '#3aa6c8', '#66c3d2', '#97dcd6', '#c5eed9', '#eefadb'],
      hills: ['#7cc6c0', '#4fa79b', '#2c7f78'], lit: '#b4e4c8', cloud: ['#ffffff', '#d4f1ea', '#9bd6d6'] },
    { id: 'achievement', name: 'ACHIEVEMENT', time: '14:00', x0: 1440, x1: 2010, spawn: 1452,
      sky: ['#13262f', '#1c3a44', '#2b535b', '#41706f', '#648f82', '#93b196'],
      hills: ['#3f6b69', '#2b5054', '#1b373f'], lit: '#5d8a7c', cloud: ['#8aa9a0', '#54787a', '#2f4f57'] },
    { id: 'projects', name: 'PROJECTS', time: '18:00', x0: 2010, x1: 3240, spawn: 2030,
      sky: ['#40245f', '#87306a', '#cd4257', '#f26a3d', '#ff9f3d', '#ffd766'],
      hills: ['#b2475a', '#7f3260', '#532455'], lit: '#f0785a', cloud: ['#ffd98a', '#f58a4a', '#b03e62'] },
    { id: 'contact', name: 'CONTACT', time: '21:00', x0: 3240, x1: 3900, spawn: 3256,
      sky: ['#080c26', '#0d1438', '#15204f', '#1f3268', '#2d4b80', '#417296'],
      hills: ['#22386c', '#182850', '#0f1a3a'], lit: '#37588c', cloud: ['#3f5f94', '#28407a', '#182a5a'] }
  ];
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  ZONES.forEach(z => { z.S = z.sky.map(hex); z.H = z.hills.map(hex); z.L = hex(z.lit); z.C = z.cloud.map(hex); });

  /* ---------- drawing helpers ---------- */
  let c;                                       // current context
  const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x | 0, y | 0, w | 0, h | 0); };
  const up = (x, h, w, hh, col) => r(x, G - h, w, hh, col);      // y measured up from the ground
  const dith = (x, y, w, h, col, lvl) => {
    c.fillStyle = col;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const l = typeof lvl === 'function' ? lvl(i / w, j / h) : lvl;
      if (l > BAYER[((y + j) & 3) * 4 + ((x + i) & 3)]) c.fillRect(x + i, y + j, 1, 1);
    }
  };
  const disc = (cx, cy, rad, col) => {
    c.fillStyle = col;
    for (let y = -rad; y <= rad; y++) { const w = Math.round(Math.sqrt(rad * rad - y * y + rad * .6)); c.fillRect(cx - w, cy + y, w * 2 + 1, 1); }
  };
  const line = (x0, y0, x1, y1, col) => {
    c.fillStyle = col; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) c.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1);
  };
  const textW = (s, k = 1) => { let w = 0; for (const ch of s) w += ((PQ.glyphs[ch] || [2])[0] + 1) * k; return w - k; };
  const text = (ctx, s, x, y, col, k = 1) => {
    ctx.fillStyle = col;
    for (const ch of s) {
      const g = PQ.glyphs[ch];
      if (g) for (let j = 0; j < 7; j++) for (let i = 0; i < g[0]; i++) if (g[j + 1] >> i & 1) ctx.fillRect(x + i * k, y + j * k, k, k);
      x += ((g ? g[0] : 2) + 1) * k;
    }
  };
  const textC = (s, cx, y, col, k = 1) => text(c, s, Math.round(cx - textW(s, k) / 2), y, col, k);
  const bricks = (x, y, w, h, a, b, bw = 8, bh = 4) => {
    r(x, y, w, h, a);
    for (let j = 0; j * bh < h; j++) {
      r(x, y + j * bh + bh - 1, w, 1, b);
      for (let i = (j & 1) * (bw / 2); i < w; i += bw) r(x + i, y + j * bh, 1, Math.min(bh, h - j * bh), b);
    }
  };
  const arch = (x, y, w, h, col) => {            // round-topped opening
    const R = w / 2; r(x, y + Math.ceil(R), w, h - Math.ceil(R), col);
    for (let j = 0; j < R; j++) { const k = Math.round(R - Math.sqrt(R * R - (R - j) * (R - j))); r(x + k, y + j, w - 2 * k, 1, col); }
  };

  /* ---------- the station name-board, used at every stop ---------- */
  function board(x, w, big, small, h = 54) {
    [x + 6, x + w - 9].forEach(p => { up(p, h, 3, h, '#23203c'); up(p, h, 1, h, '#4b4670'); up(p - 2, 3, 7, 3, '#23203c'); });
    up(x - 1, h + 1, w + 2, 31, '#1a1730');
    up(x, h, w, 29, '#ffc928'); up(x, h, w, 1, '#ffe78a'); up(x, h - 28, w, 1, '#d1901a');
    up(x + 2, h - 2, w - 4, 1, '#1a1730'); up(x + 2, h - 26, w - 4, 1, '#1a1730');
    up(x + 2, h - 2, 1, 25, '#1a1730'); up(x + w - 3, h - 2, 1, 25, '#1a1730');
    const k = textW(big, 2) < w - 12 ? 2 : 1;
    textC(big, x + w / 2, G - h + (k === 2 ? 5 : 8), '#1a1730', k);
    textC(small, x + w / 2, G - h + 18, '#8c4a12');
  }

  function lampPost(x, h, glow) {
    up(x, h, 2, h, '#241d3a'); up(x - 2, 4, 6, 4, '#241d3a'); up(x - 1, h * .6, 4, 2, '#241d3a');
    up(x - 3, h + 2, 8, 2, '#241d3a'); up(x - 2, h + 8, 6, 6, glow || '#ffe9a8'); up(x - 1, h + 7, 2, 4, '#ffffff'); up(x - 3, h + 10, 8, 2, '#241d3a'); up(x, h + 12, 2, 2, '#241d3a');
  }
  function palm(x, h, cols) {
    for (let i = 0; i < h; i++) { const o = Math.round(Math.sin(i / h * 1.5) * 7); up(x + o, i + 1, 4, 1, i % 5 === 0 ? cols[0] : cols[1]); up(x + o, i + 1, 1, 1, cols[2]); }
    const tx = x + 9, ty = G - h;
    [[-24, 8], [-20, -5], [-9, -13], [7, -14], [20, -6], [25, 7], [-14, 14], [15, 14]].forEach(([dx, dy], n) => {
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, px = tx + dx * t, py = ty + dy * t - Math.sin(t * Math.PI) * 6, l = Math.round((1 - Math.abs(t - .4)) * 6);
        r(px, py, 1, 1, cols[5]); r(px, py + 1, 1, l, n & 1 ? cols[3] : cols[4]);
        if (i % 3 === 0) r(px, py + l, 1, 2, cols[3]);
      }
    });
    disc(tx - 2, ty + 3, 2, cols[0]); disc(tx + 3, ty + 4, 2, cols[0]);
  }
  const PALM_DAY = ['#5b3a35', '#8c5a44', '#b98257', '#1e6b56', '#2f8f63', '#8fd07a'];
  const PALM_NIGHT = ['#141433', '#1c2147', '#3a4a7c', '#0f2b3f', '#184152', '#3f7f86'];
  const PALM_DUSK = ['#3a1d42', '#5c2c4c', '#d06a4a', '#3a2450', '#5a2f58', '#ff9a56'];
  function plant(x, col, col2, pot) {
    up(x, 7, 8, 7, pot); up(x - 1, 8, 10, 2, pot); up(x, 5, 2, 5, 'rgba(255,255,255,.18)');
    [[-3, 6], [0, 10], [4, 11], [8, 8], [10, 5]].forEach(([dx, h], i) => { line(x + 4, G - 8, x + dx, G - 8 - h, i & 1 ? col : col2); r(x + dx - 1, G - 9 - h, 3, 2, i & 1 ? col : col2); });
  }

  /* ---------- ground ---------- */
  const GROUND = [
    { top: ['#e9b06a', '#c98456', '#9c5b56'], line: '#ffd84d', soil: ['#6d3f5c', '#54315a', '#3c264e', '#2a1c40', '#1d1431'], fleck: '#a8627a' },
    { top: ['#f1d79a', '#d9b06e', '#a97d55'], line: '#fff0bd', soil: ['#a2694b', '#81503f', '#5f3b38', '#432b30', '#2c1f28'], fleck: '#d79a66' },
    { top: ['#7fae72', '#4f8263', '#355f56'], line: '#a9cf86', soil: ['#2f4c4d', '#253d43', '#1c3038', '#14242c', '#0d1920'], fleck: '#5a8178' },
    { top: ['#d96b4a', '#a9434f', '#7a2f50'], line: '#ffb45c', soil: ['#5d264c', '#4a1f45', '#37193c', '#271331', '#1a0d24'], fleck: '#a0465a' },
    { top: ['#3e6a80', '#27486a', '#1a3154'], line: '#6fa3a8', soil: ['#152648', '#101e3c', '#0c1730', '#091125', '#060b1a'], fleck: '#2f4a78' }
  ];
  const zoneAt = x => { for (let i = 0; i < 5; i++) if (x < ZONES[i].x1) return i; return 4; };
  function ground() {
    for (let x = 0; x < W; x++) {
      const base = zoneAt(x);
      for (let y = 0; y < DEEP; y++) {
        // dissolve from one zone's soil to the next with an ordered dither
        let z = base; const b = BAYER[(y & 3) * 4 + (x & 3)];
        if (base < 4) { const d = (x - (ZONES[base].x1 - 40)) / 40; if (d > b) z = base + 1; }
        const g = GROUND[z];
        let col;
        if (y === 0) col = g.line;
        else if (y < 7) {
          col = y < 4 ? g.top[0] : g.top[1];
          if (z === 0 && y < 3 && (x >> 3) % 3 === 0) col = '#2a1f45';
          if (z === 0 && y > 2 && x % 16 === 0) col = g.top[2];
          if (z === 1 && (x + (y > 3 ? 6 : 0)) % 12 === 0) col = g.top[2];
          if (z === 2) col = y < 3 + Math.sin(x * .7) + Math.sin(x * .23) * 1.5 ? g.top[0] : g.top[1];
          if (z === 3 && ((x % 14 === 0 && y < 4) || (x + 7) % 14 === 0 && y > 3 || y === 4)) col = g.top[2];
          if (z === 4) col = y < 2 + Math.sin(x * .9) + Math.sin(x * .31) ? g.top[0] : g.top[1];
        } else if (y < 9) col = g.top[2];
        else {
          const wob = Math.sin(x * .045) * 3 + Math.sin(x * .017 + 2) * 5 + Math.sin(x * .19) * 1.2;
          const d = (y - 9 + wob) / 26; const k = Math.max(0, Math.min(3.999, d)); const i = k | 0;
          col = (k - i) > .62 && ((k - i) - .62) / .38 > b ? g.soil[i + 1] : g.soil[i];
        }
        c.fillStyle = col; c.fillRect(x, G + y, 1, 1);
      }
    }
    seed = 99;
    for (let n = 0; n < 1500; n++) {             // pebbles
      const x = ri(0, W - 6), y = G + 12 + Math.floor(rnd() * rnd() * 130), g = GROUND[zoneAt(x)];
      const w = ri(1, 4); r(x, y, w, 1, g.fleck); if (w > 2) { r(x, y + 1, w, 1, g.soil[0]); }
    }
    // things forgotten underground, one kind per zone
    for (let x = 20; x < 640; x += 92) { r(x, G + 16, 26, 5, '#8c5a63'); r(x, G + 16, 26, 1, '#c98a80'); r(x + 4, G + 21, 3, 4, '#3c264e'); r(x + 19, G + 21, 3, 4, '#3c264e'); }
    [700, 860, 1015, 1180, 1330].forEach((x, i) => {   // clay jars
      const y = G + 24 + (i % 3) * 9; disc(x, y, 6, '#c26a44'); r(x - 3, y - 9, 7, 3, '#e08c58'); r(x - 6, y - 1, 13, 1, '#7d3b36'); r(x - 4, y - 4, 2, 4, '#f0ae78');
    });
    [1500, 1590, 1690, 1800, 1910].forEach((x, i) => gear(x, G + 34 + (i % 2) * 16, 11 - (i % 3) * 2, 10, i * .3, '#4d7470', '#6f9a8c', '#1c3038'));
    for (let x = 2030; x < 3230; x += 6) {          // conduit linking all four projects
      r(x, G + 20, 6, 4, '#7f3a5c'); r(x, G + 20, 6, 1, '#d0605c'); if (x % 60 < 6) r(x, G + 18, 4, 8, '#a14a5e');
    }
    [2210, 2480, 2735, 3015].forEach(x => { r(x, G + 9, 4, 11, '#7f3a5c'); r(x, G + 9, 1, 11, '#d0605c'); });
    [3300, 3420, 3560, 3700, 3830].forEach((x, i) => {   // glowing roots
      let px = x, py = G + 8; for (let k = 0; k < 44; k++) { r(px, py, 1, 1, k % 7 === 0 ? '#7fe0d0' : '#2f5f80'); py++; px += ri(-1, 1); }
    });
    // far down: a fish skeleton of the old lake, a spoon, a floppy disk
    const bone = '#d8c8b8';
    r(180, G + 92, 26, 1, bone); for (let i = 0; i < 6; i++) { r(184 + i * 4, G + 89 + (i > 3), 1, 7 - (i > 3) * 2, bone); } disc(176, G + 92, 4, bone); r(174, G + 91, 2, 2, '#2a1c40'); r(206, G + 89, 3, 2, bone); r(206, G + 94, 3, 2, bone);
    r(1050, G + 84, 30, 2, '#c8d0dc'); disc(1046, G + 85, 4, '#c8d0dc'); disc(1046, G + 85, 2, '#8794ac');
    r(2560, G + 78, 20, 20, '#2b2f55'); r(2564, G + 78, 11, 7, '#c8d0dc'); r(2571, G + 79, 2, 5, '#2b2f55'); r(2563, G + 88, 14, 10, '#ffc928');
  }

  function gear(cx, cy, rad, teeth, a, mid, light, hole, ctx) {
    const old = c; if (ctx) c = ctx;
    for (let y = -rad - 4; y <= rad + 4; y++) for (let x = -rad - 4; x <= rad + 4; x++) {
      const d = Math.hypot(x, y), t = ((Math.atan2(y, x) - a) / (2 * Math.PI) * teeth % 1 + 1) % 1;
      const edge = rad + (t < .5 ? Math.max(2, rad * .16) : 0);
      if (d > edge) continue;
      if (d < rad * .2) { r(cx + x, cy + y, 1, 1, hole); continue; }
      const spoke = ((Math.atan2(y, x) - a) / (2 * Math.PI) * 5 % 1 + 1) % 1;
      if (rad > 12 && d > rad * .38 && d < rad * .72 && spoke > .22 && spoke < .78) continue;
      r(cx + x, cy + y, 1, 1, (x + y < -d * .5 && d > rad * .76) || (d < rad * .38 && x + y < 0) ? light : mid);
    }
    c = old;
  }

  /* ---------- 06:00 the platform ---------- */
  function station() {
    // sleeping train behind the platform
    const tx = -20;
    up(tx, 58, 380, 46, '#1f5a6b'); up(tx, 58, 380, 3, '#2f7f8c'); up(tx, 61, 380, 3, '#173f52'); up(tx, 30, 380, 5, '#ffc97a'); up(tx, 25, 380, 1, '#e5895f'); up(tx, 12, 380, 9, '#241d3a');
    for (let i = 0; i < 12; i++) { const x = tx + 10 + i * 30; if (i % 5 === 4) { up(x, 52, 14, 38, '#17465a'); up(x + 1, 51, 12, 36, '#266e7c'); up(x + 3, 48, 8, 12, '#ffd99a'); } else { up(x, 52, 20, 17, '#143a4c'); up(x + 1, 51, 18, 15, i % 3 ? '#ffd99a' : '#f0a07c'); up(x + 7, 51, 1, 15, '#143a4c'); up(x + 13, 51, 1, 15, '#143a4c'); up(x + 1, 51, 18, 3, '#fff0c4'); } }
    for (let i = 0; i < 11; i++) { disc(tx + 20 + i * 36, G - 5, 5, '#171330'); disc(tx + 20 + i * 36, G - 5, 2, '#5d4f7a'); }

    c.save(); c.translate(372, 0);
    // ticket office
    up(18, 66, 118, 66, '#d9737f'); dith(18, G - 66, 118, 66, '#b9567a', (u, v) => v * .55 + (u > .8 ? .35 : 0));
    up(18, 12, 118, 12, '#7c3f72'); up(18, 12, 118, 1, '#f3a08f'); up(18, 48, 118, 2, '#f7b89a');
    for (let j = 0; j < 14; j++) { const o = Math.floor(j * .9); up(10 + o, 66 + j, 134 - o * 2, 1, j % 4 === 3 ? '#2d2560' : '#4a3a8c'); for (let i = 0; i < 134 - o * 2; i += 6) up(10 + o + i + (j >> 2 & 1) * 3, 66 + j, 1, 1, '#2d2560'); }
    up(8, 66, 138, 3, '#241d4c'); up(23, 81, 108, 2, '#6d5ab0');
    up(62, 104, 30, 24, '#d9737f'); up(62, 104, 30, 24, '#c9627c'); up(62, 104, 4, 24, '#eb8f8d'); for (let j = 0; j < 9; j++) up(59 + j * 2, 104 + j, 36 - j * 4, 1, j % 3 === 2 ? '#2d2560' : '#4a3a8c'); up(76, 118, 2, 6, '#ffc928');
    disc(77, G - 92, 8, '#241d4c'); disc(77, G - 92, 7, '#fff1d0'); line(77, G - 92, 77, G - 97, '#241d4c'); line(77, G - 92, 77, G - 87, '#c23a4c');   // six o'clock
    arch(28, G - 42, 22, 42, '#4a2660'); arch(30, G - 40, 18, 40, '#2b1b48'); up(38, 36, 1, 36, '#4a2660'); up(41, 20, 2, 2, '#ffc928');
    arch(104, G - 40, 20, 26, '#4a2660'); arch(106, G - 38, 16, 23, '#ffd99a'); up(113, 38, 1, 23, '#4a2660'); up(106, 27, 16, 1, '#4a2660'); up(102, 15, 24, 3, '#f7b89a');
    up(56, 44, 42, 27, '#4a2660'); up(58, 42, 38, 20, '#ffdf9a'); up(58, 42, 38, 3, '#fff4cf'); for (let i = 0; i < 6; i++) up(63 + i * 6, 42, 1, 20, '#7c3f72'); up(54, 19, 46, 3, '#f7b89a'); up(70, 26, 14, 4, '#4a2660');
    up(56, 57, 42, 9, '#241d4c'); textC('TICKETS', 77.5, G - 55, '#ffc928');
    c.restore();
    // name-board
    board(240, 132, 'PRAKYATH TEJSUNDAR', 'AI  FULL-STACK  FINTECH', 58);
    c.save(); c.translate(-300, 0);
    // canopy and notice board
    for (const p of [336, 420, 504]) { up(p, 70, 3, 70, '#3a2a62'); up(p, 70, 1, 70, '#7a62b0'); up(p - 2, 4, 7, 4, '#3a2a62'); for (let i = 0; i < 9; i++) { up(p - 1 - i, 60 + i, 2, 1, '#3a2a62'); up(p + 2 + i, 60 + i, 2, 1, '#3a2a62'); } }
    up(322, 76, 200, 7, '#4a3a8c'); up(322, 76, 200, 1, '#8a76d0'); up(322, 69, 200, 1, '#241d4c');
    for (let i = 0; i < 200; i += 8) { up(322 + i, 69, 8, 4, i % 16 ? '#ffe3b0' : '#e25f63'); up(323 + i, 65, 6, 2, i % 16 ? '#ffe3b0' : '#e25f63'); up(325 + i, 63, 2, 1, i % 16 ? '#ffe3b0' : '#e25f63'); }
    up(348, 50, 62, 36, '#3a1f4c'); up(350, 48, 58, 32, '#6b3f5c'); up(354, 14, 3, 14, '#3a1f4c'); up(401, 14, 3, 14, '#3a1f4c');
    up(353, 46, 17, 22, '#fff1d0'); for (let i = 0; i < 7; i++) up(355, 43 - i * 2, 8 + (i * 5) % 6, 1, '#a5748c'); up(361, 47, 2, 2, '#e25f63');
    up(373, 44, 15, 13, '#7fd6cf'); up(375, 41, 11, 1, '#1f5a6b'); up(375, 38, 8, 1, '#1f5a6b'); up(380, 45, 2, 2, '#e25f63');
    up(373, 29, 15, 10, '#ffc928'); up(375, 26, 11, 1, '#8c4a12'); up(391, 46, 14, 26, '#ffb3a0'); disc(398, G - 38, 4, '#e25f63'); up(393, 30, 10, 1, '#8c3a5c'); up(393, 27, 7, 1, '#8c3a5c'); up(397, 47, 2, 2, '#1f5a6b');
    // bench, luggage
    up(436, 14, 52, 3, '#e08c58'); up(436, 24, 52, 3, '#e08c58'); up(436, 20, 52, 3, '#b9604c'); up(436, 11, 52, 1, '#8c3a4c'); up(440, 24, 2, 24, '#3a2a62'); up(482, 24, 2, 24, '#3a2a62');
    c.restore();
    up(532, 15, 24, 15, '#c9484f'); up(532, 15, 24, 2, '#f07a66'); up(536, 15, 2, 15, '#ffc97a'); up(550, 15, 2, 15, '#ffc97a'); up(541, 18, 6, 3, '#6b2440'); up(536, 27, 17, 12, '#3f8f8c'); up(536, 27, 17, 2, '#7fd6cf'); up(542, 30, 5, 3, '#1f5a6b');
    plant(222, '#2f8f63', '#5fb86f', '#b9504c'); plant(568, '#2f8f63', '#5fb86f', '#b9504c');
    // signal
    up(604, 92, 3, 92, '#2b2450'); up(604, 92, 1, 92, '#7a62b0'); up(599, 92, 13, 22, '#1a1636'); disc(605, G - 87, 3, '#5c2438'); disc(605, G - 76, 3, '#5ff0a0');
  }

  /* ---------- 10:00 the spice bazaar ---------- */
  const STALLS = [
    { x: 742, a: '#e8443f', b: '#fff3d6', name: 'AI + ML', heaps: ['#f2a81d', '#d8432e', '#8c4a2a'] },
    { x: 890, a: '#2456a6', b: '#ffe08a', name: 'BACKEND', heaps: ['#5c7f3a', '#e0b04a', '#a03028'] },
    { x: 1038, a: '#0f8a78', b: '#fff3d6', name: 'FRONTEND', heaps: ['#e86f2c', '#f7d154', '#4f8f5a'] },
    { x: 1174, a: '#c23a86', b: '#ffe9c2', name: 'MOBILE', heaps: ['#b5282e', '#f2c23d', '#7a4a90'] },
    { x: 1302, a: '#ee9a1a', b: '#16505e', name: 'DATA', heaps: ['#f2a81d', '#3f7f5a', '#b04a2e'] }
  ];
  const STALL_W = 100;
  function bazaar() {
    // a row of low houses behind the stalls
    seed = 41; let x = 700; const walls = ['#8fd0c4', '#f3c9a4', '#a9d9b8', '#f0b8a8', '#b8dfe0'];
    while (x < 1420) {
      const w = ri(46, 74), h = ri(58, 84), wc = walls[ri(0, 4)];
      up(x, h, w, h, wc); dith(x, G - h, w, h, 'rgba(40,120,130,.28)', (u, v) => u * .5 + v * .5); up(x - 1, h + 2, w + 2, 3, '#3f8f8c'); up(x - 1, h + 3, w + 2, 1, '#d9f3e0');
      for (let i = 7; i < w - 12; i += 17) { up(x + i, h - 9, 9, 13, '#2f7a80'); up(x + i + 1, h - 10, 7, 11, '#184f60'); up(x + i - 1, h - 22, 11, 2, '#e8fbe8'); if (rnd() > .5) { up(x + i - 2, h - 23, 13, 4, '#d8573f'); up(x + i, h - 19, 2, 3, '#4f9a5a'); up(x + i + 6, h - 19, 3, 3, '#4f9a5a'); } }
      if (rnd() > .4) { up(x + 8, h + 14, 14, 11, '#24303c'); up(x + 8, h + 14, 4, 11, '#48606a'); up(x + 7, h + 15, 16, 2, '#24303c'); }
      x += w + ri(0, 6);
    }
    board(654, 66, 'SKILLS', '10:00  BAZAAR', 56);
    // bunting
    for (let k = 730; k < 1410; k += 74) for (let i = 0; i < 74; i++) {
      const y = 104 - Math.round(Math.sin(i / 74 * Math.PI) * 9); up(k + i, y, 1, 1, '#1f5a6b');
      if (i % 9 === 4) { const col = ['#e8443f', '#ffc928', '#fff3d6', '#c23a86', '#0f8a78'][(i / 9 + k) % 5 | 0]; up(k + i - 2, y - 1, 5, 2, col); up(k + i - 1, y - 3, 3, 2, col); up(k + i, y - 5, 1, 2, col); }
    }
    for (let k = 730; k < 1420; k += 148) { up(k, 106, 2, 106, '#2f7a80'); up(k, 106, 1, 106, '#8fd0c4'); }
    STALLS.forEach((s, n) => {
      const X = s.x, w = STALL_W;
      up(X + 4, 58, w - 8, 58, '#5a3140'); dith(X + 4, G - 58, w - 8, 40, '#3a2036', (u, v) => 1 - v);
      for (let k = 0; k < 2; k++) {               // shelves with jars
        const y = 44 - k * 11; up(X + 8, y - 8, w - 16, 2, '#b06a48');
        for (let i = 0; i < 10; i++) { const jx = X + 10 + i * 8; const col = s.heaps[(i + k + n) % 3]; up(jx, y, 6, 8, '#cfe8e4'); up(jx, y - 2, 6, 6, col); up(jx, y + 1, 6, 1, '#4a2a30'); up(jx + 1, y - 1, 1, 5, 'rgba(255,255,255,.6)'); }
      }
      up(X, 24, w, 24, '#a85a3c'); up(X, 24, w, 3, '#e29a5c'); up(X, 21, w, 1, '#7a3c34'); for (let i = 0; i < w; i += 10) up(X + i, 20, 1, 20, '#7a3c34'); up(X, 3, w, 3, '#5a2c30');
      up(X + 24, 17, 52, 11, '#5a2c30'); up(X + 25, 16, 50, 9, s.a); textC(s.name, X + w / 2 + .5, G - 14, s.a === '#ee9a1a' ? '#1a1730' : '#ffffff');
      s.heaps.forEach((h, i) => {                    // spice cones in brass bowls
        const cx = X + 20 + i * 30; for (let j = 0; j < 12; j++) { const hw = Math.round((12 - j) * .85); up(cx - hw, 28 + j, hw * 2 + 1, 1, h); up(cx - hw, 28 + j, Math.max(1, hw >> 1), 1, 'rgba(255,255,255,.28)'); } up(cx - 12, 29, 25, 2, '#ffd66a'); up(cx - 11, 27, 23, 3, '#c98a2c');
      });
      up(X + 1, 60, 3, 60, '#7a3c34'); up(X + w - 4, 60, 3, 60, '#7a3c34'); up(X + 1, 60, 1, 60, '#d98a5c');
      for (let j = 0; j < 14; j++) for (let i = -5; i < w + 5; i++) {      // awning
        const o = Math.round((j) * .4); if (i < -5 + 5 - o || i > w + o) continue;
        const st = Math.floor((i + 5) / 10) & 1; up(X + i, 68 - j, 1, 1, j === 0 ? '#ffffff' : st ? s.a : s.b);
      }
      dith(X - 5, G - 58, w + 10, 4, 'rgba(40,20,50,.4)', .5);
      for (let i = 0; i < w + 10; i += 10) { const col = (i / 10) & 1 ? s.a : s.b; up(X - 5 + i, 54, 10, 3, col); up(X - 4 + i, 51, 8, 1, col); up(X - 2 + i, 50, 4, 1, col); }
      // step crate
      crate(X - 26, 26, 20);
    });
    plant(1420, '#2f8f63', '#7fc86f', '#c9604c');
  }
  function crate(x, h, w) {
    up(x, h, w, h, '#b06a3c'); up(x, h, w, 2, '#efb068'); for (let j = 6; j < h; j += 6) up(x, h - j, w, 1, '#6d3a30');
    up(x, h, 2, h, '#8c4c34'); up(x + w - 2, h, 2, h, '#7a3c34'); up(x + 5, h - 9, w - 10, 7, '#efd29a'); disc(x + (w >> 1), G - h + 12, 1, '#c9484f');
  }

  /* ---------- 14:00 the clockwork hill, where rain falls up ---------- */
  function hill() {
    board(1448, 104, 'ACHIEVEMENT', '14:00  RAIN FALLS UP', 56);
    const stone = (x, h, w, hh) => { bricks(x, G - h, w, hh, '#557c74', '#355a58', 12, 6); up(x, h, w, 2, '#a9cf86'); for (let i = 0; i < w; i += 3) if (rnd() > .35) up(x + i, h - 2, 2, ri(1, 4), '#6fa56c'); up(x, h, 1, hh, '#7fa595'); up(x + w - 1, h, 1, hh, '#294a4c'); };
    seed = 5;
    // the arch: YANTRA'26
    bricks(1660, G - 108, 24, 108, '#4b7370', '#305355', 12, 6); bricks(1816, G - 108, 24, 108, '#4b7370', '#305355', 12, 6);
    up(1660, 108, 2, 108, '#7fa595'); up(1816, 108, 2, 108, '#7fa595'); dith(1674, G - 108, 10, 108, '#1f3b42', .5); dith(1830, G - 108, 10, 108, '#1f3b42', .5);
    bricks(1650, G - 126, 200, 18, '#5d877d', '#355a58', 14, 6); up(1650, 127, 200, 2, '#a9cf86'); up(1650, 109, 200, 1, '#1f3b42'); up(1656, 134, 188, 7, '#4b7370'); up(1656, 135, 188, 1, '#a9cf86');
    up(1688, 123, 124, 13, '#142c34'); textC("YANTRA'26", 1750, G - 122, '#ffc928', 2);
    for (let i = 0; i < 60; i++) { const vx = ri(1652, 1846); up(vx, 108, 1, ri(2, 14), '#6fa56c'); }
    // dais
    stone(1700, 14, 100, 14); stone(1716, 28, 68, 14); stone(1732, 40, 36, 12);
    up(1722, 24, 56, 9, '#142c34'); textC('RUNNER-UP', 1750.5, G - 22, '#dfe8ea');
    trophy(1750, 40);
    // ruined steps to the arch top
    stone(1594, 30, 34, 30); stone(1628, 66, 24, 10); up(1636, 56, 6, 56, '#355a58'); up(1636, 56, 1, 56, '#7fa595');
    stone(1880, 34, 36, 34); stone(1850, 72, 22, 9); up(1858, 63, 6, 63, '#355a58');
    lampPost(1646, 38, '#b8ffd0'); lampPost(1934, 38, '#b8ffd0');
    for (let i = 0; i < 26; i++) { const x = ri(1570, 1990); const h = ri(3, 8); up(x, h, 1, h, '#a9cf86'); up(x + 2, h - 2, 1, h - 2, '#4f8263'); }
    // a stone tablet that reads backwards
    up(1950, 34, 44, 34, '#355a58'); up(1952, 36, 40, 34, '#6d968a'); up(1952, 36, 40, 1, '#a9cf86'); textC('DLROW', 1972, G - 30, '#1f3b42'); textC('OLLEH', 1972, G - 21, '#1f3b42');
  }
  function trophy(x, h) {               // silver, for second place
    const a = '#f4fbfc', b = '#b9cdd6', d = '#7890a4', o = '#2a3c50';
    up(x - 7, h + 4, 15, 4, o); up(x - 6, h + 4, 13, 3, '#50687c'); up(x - 2, h + 9, 5, 5, d); up(x - 1, h + 9, 1, 5, a);
    for (let j = 0; j < 14; j++) { const w = j < 4 ? 3 + j : j < 12 ? 8 : 9; up(x - w, h + 10 + j, w * 2 + 1, 1, b); up(x - w, h + 10 + j, 3, 1, a); up(x + w - 3, h + 10 + j, 4, 1, d); }
    [[-1], [1]].forEach(([s]) => { up(x + s * 11 - (s < 0 ? 2 : 0), h + 22, 3, 2, b); up(x + s * 13 - (s < 0 ? 0 : 0), h + 21, 1, 6, b); up(x + s * 11 - (s < 0 ? 1 : 0), h + 15, 3, 1, d); });
    text(c, '2', x - 1, G - h - 21, o); 
  }

  /* ---------- 18:00 project street ---------- */
  function street() {
    board(2036, 78, 'PROJECTS', '18:00  THE STREET', 56);
    cinema(2130); bank(2394); clinic(2664); pharmacy(2934);
    lampPost(2374, 46); lampPost(2640, 46); lampPost(2904, 46); lampPost(3150, 46);
    plant(2352, '#5c8f4a', '#a9b04a', '#5c2348'); plant(2880, '#5c8f4a', '#a9b04a', '#5c2348'); plant(3128, '#5c8f4a', '#a9b04a', '#5c2348');
    palm(3182, 74, PALM_DUSK);
    // milk crates by the bank
    crate(2612, 20, 18);
  }
  function cinema(x) {                       // ALTER-EGO: a picture house with a hall of mirrors
    const w = 210;
    up(x, 98, w, 98, '#3b2a78'); dith(x, G - 98, w, 98, '#2a1c5c', (u, v) => u * .8); up(x, 98, w, 2, '#8a6ae0');
    up(x + 60, 128, 90, 30, '#4a3594'); up(x + 60, 128, 90, 2, '#a98cf5'); up(x + 72, 138, 66, 10, '#4a3594'); up(x + 72, 138, 66, 2, '#a98cf5');
    for (let i = 0; i < 9; i++) { up(x + 64 + i * 10, 124, 3, 24, i & 1 ? '#5f46b8' : '#34246c'); }
    // the profile window: two faces, one mirrored
    disc(x + 105, G - 112, 15, '#1d1245'); disc(x + 105, G - 112, 13, '#5fe3e0');
    [-1, 1].forEach(s => { const f = s < 0 ? '#1d1245' : '#f25c8e'; for (let j = 0; j < 17; j++) { const prof = [3, 4, 5, 5, 5, 6, 7, 8, 7, 5, 6, 5, 6, 5, 3, 3, 4][j]; const px = s < 0 ? x + 105 - prof - 2 : x + 106 + 2; up(px, 121 - j, prof, 1, f); } });
    // marquee
    up(x + 12, 88, w - 24, 26, '#1d1245'); up(x + 14, 86, w - 28, 22, '#fff0c4'); up(x + 14, 65, w - 28, 1, '#e0a060');
    textC('ALTER-EGO', x + w / 2, G - 85, '#c22a5c', 2); textC('NOW SHOWING: YOU, REFLECTED', x + w / 2 + .5, G - 72, '#3b2a78');
    up(x + 8, 62, w - 16, 3, '#f25c8e');
    // mirror hall opening (reflection drawn live)
    up(x + 60, 56, 90, 56, '#a98cf5'); up(x + 62, 54, 86, 54, '#132c4e');
    dith(x + 62, G - 54, 86, 54, '#1f5a80', (u, v) => .9 - v); for (let i = 0; i < 6; i++) line(x + 70 + i * 14, G - 2, x + 84 + i * 14, G - 52, '#2f86a0');
    up(x + 104, 54, 2, 54, '#a98cf5');
    // posters
    [[x + 14, '#f25c8e', '#ffc928'], [x + 164, '#5fe3e0', '#f25c8e']].forEach(([px, a, b], i) => {
      up(px, 52, 32, 40, '#1d1245'); up(px + 2, 50, 28, 36, a); disc(px + 16, G - 34, 9, b); if (i) { up(px + 8, 26, 16, 2, '#1d1245'); up(px + 6, 22, 20, 2, '#1d1245'); } else { for (let j = 0; j < 9; j++) up(px + 13, 38 - j, j < 5 ? j * 2 + 1 : 17 - j * 2, 1, '#1d1245'); } up(px + 4, 18, 24, 1, '#1d1245');
    });
    up(x, 8, w, 8, '#1d1245'); up(x, 8, 60, 1, '#8a6ae0'); up(x + 150, 8, 60, 1, '#8a6ae0'); r(x + 62, G - 8, 86, 8, '#132c4e');
  }
  function bank(x) {                        // FINVISTA: a counting-house whose windows are a chart
    const w = 210;
    up(x, 84, w, 84, '#1c6b5c'); dith(x, G - 84, w, 84, '#12504c', (u, v) => u * .7);
    up(x - 3, 90, w + 6, 8, '#f0c26a'); up(x - 3, 90, w + 6, 2, '#ffe9ae'); up(x - 3, 83, w + 6, 1, '#a0683c');
    for (let j = 0; j < 34; j++) { const o = j * 3; if (o * 2 > w - 6) break; up(x + o, 90 + j, w - o * 2, 1, j % 6 === 5 ? '#c98f48' : '#e8b45c'); up(x + o, 90 + j, 3, 1, '#ffe9ae'); }
    // coin in the gable
    disc(x + 105, G - 106, 11, '#8c4f2c'); disc(x + 105, G - 106, 9, '#ffd84d'); up(x + 101, 112, 9, 1, '#8c4f2c'); up(x + 101, 109, 9, 1, '#8c4f2c'); up(x + 106, 112, 2, 6, '#8c4f2c'); up(x + 101, 106, 6, 1, '#8c4f2c'); line(x + 102, G - 105, x + 107, G - 100, '#8c4f2c');
    // window chart behind glass (each pane lit or dark)
    up(x + 40, 60, 130, 44, '#0c3038'); const bars = [2, 3, 3, 5, 4, 6, 5, 7, 8]; bars.forEach((b, i) => { for (let j = 0; j < 8; j++) up(x + 44 + i * 14, 20 + j * 5, 11, 4, j < b ? (i === 8 ? '#ffd84d' : '#7ff0b8') : '#164a50'); });
    up(x + 34, 80, 142, 17, '#0c3038'); textC('FINVISTA', x + w / 2, G - 78, '#ffd84d', 2);
    // columns
    [x + 6, x + 22, x + 178, x + 194].forEach(p => { up(p, 82, 10, 78, '#e8c48a'); up(p, 82, 2, 78, '#fff0c4'); up(p + 4, 82, 1, 78, '#c08a58'); up(p + 7, 82, 3, 78, '#c08a58'); up(p - 2, 83, 14, 4, '#f7d99a'); up(p - 2, 7, 14, 4, '#f7d99a'); });
    up(x + 90, 40, 30, 40, '#e8b45c'); up(x + 92, 38, 26, 38, '#0c3038'); up(x + 94, 36, 10, 34, '#2a8f78'); up(x + 106, 36, 10, 34, '#2a8f78'); up(x + 101, 20, 2, 4, '#ffd84d'); up(x + 107, 20, 2, 4, '#ffd84d');
    up(x - 4, 4, w + 8, 4, '#c98f48'); up(x - 4, 4, w + 8, 1, '#ffe9ae');
  }
  function clinic(x) {                      // Dose Doctor: a clinic with a checkered code-door
    const w = 196;
    up(x, 92, w, 92, '#f4e2cf'); dith(x, G - 92, w, 92, '#e0a68c', (u, v) => u * .75 + v * .1); up(x, 24, w, 24, '#2f7fae'); up(x, 24, w, 2, '#8fd0ea'); dith(x, G - 22, w, 22, '#205c8c', (u) => u);
    up(x - 3, 96, w + 6, 5, '#2f7fae'); up(x - 3, 96, w + 6, 1, '#8fd0ea');
    up(x + 20, 116, 60, 20, '#f4e2cf'); up(x + 18, 119, 64, 4, '#2f7fae'); up(x + 26, 111, 48, 12, '#3a2450'); textC('CLINIC', x + 50.5, G - 108, '#ffc928');
    up(x + 60, 86, 128, 18, '#205c8c'); up(x + 62, 84, 124, 14, '#ffffff'); textC('DOSE DOCTOR', x + 124, G - 83, '#205c8c', 2);
    // code door
    up(x + 82, 58, 42, 58, '#205c8c'); up(x + 85, 55, 36, 55, '#ffffff');
    seed = 1234; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const corner = (i < 3 && j < 3) || (i > 5 && j < 3) || (i < 3 && j > 5); const on = corner ? !(i % 6 === 1 && j % 6 === 1) : rnd() > .5; if (on) up(x + 85 + i * 4, 52 - j * 4, 4, 4, '#3a2450'); }
    up(x + 85, 14, 36, 14, '#8fd0ea'); up(x + 103, 14, 1, 14, '#205c8c');
    // windows
    [x + 14, x + 140].forEach((p, i) => { up(p, 64, 44, 32, '#205c8c'); up(p + 2, 62, 40, 28, '#ffd98a'); up(p + 2, 62, 40, 6, '#fff3c8'); up(p + 21, 62, 2, 28, '#205c8c'); up(p - 2, 32, 48, 3, '#ffffff');
      if (!i) { up(p + 7, 56, 9, 14, '#ffffff'); up(p + 9, 53, 5, 1, '#205c8c'); up(p + 9, 50, 5, 1, '#205c8c'); up(p + 9, 47, 3, 1, '#205c8c'); up(p + 28, 46, 8, 12, '#4f9a5a'); }
      else { line(p + 6, G - 58, p + 6, G - 48, '#3a2450'); line(p + 14, G - 58, p + 14, G - 48, '#3a2450'); line(p + 6, G - 48, p + 10, G - 44, '#3a2450'); line(p + 14, G - 48, p + 10, G - 44, '#3a2450'); line(p + 10, G - 44, p + 10, G - 39, '#3a2450'); disc(p + 30, G - 44, 3, '#c9484f'); } });
    // heartbeat frieze
    let y0 = 0; for (let i = 0; i < w; i++) { const m = i % 49; const y = m === 20 ? 3 : m === 21 ? 7 : m === 22 ? 2 : m === 23 ? -4 : m === 24 ? -1 : 0; up(x + i, 14 + Math.max(y, y0), 1, Math.abs(y - y0) + 1, '#ffffff'); y0 = y; }
    antenna(x + 150, 96);
  }
  function antenna(x, h) { up(x, h + 34, 2, 34, '#3a2450'); up(x - 6, h + 30, 14, 1, '#3a2450'); up(x - 4, h + 26, 10, 1, '#3a2450'); up(x - 1, h + 37, 4, 4, '#ff6a5c'); }
  function pharmacy(x) {                    // DoseDost: the shop round the corner, under a capsule roof
    const w = 186;
    up(x, 78, w, 78, '#f2a24a'); dith(x, G - 78, w, 78, '#c9583f', (u, v) => u * .7 + v * .15);
    for (let j = 0; j < 34; j++) { const o = Math.round(17 - Math.sqrt(Math.max(0, 289 - (j - 17) * (j - 17)))); up(x + 6 + o, 80 + j, 87 - o, 1, j > 26 ? '#ff8f8a' : j < 6 ? '#a82a4c' : '#e0405a'); up(x + 93, 80 + j, 87 - o, 1, j > 26 ? '#ffffff' : j < 6 ? '#d0a0a8' : '#fbe6d8'); }
    up(x + 20, 108, 40, 2, '#ffc0b8');
    textC('DOSEDOST', x + 93, G - 102, '#3a1838', 2);
    up(x - 3, 81, w + 6, 3, '#5c2348'); 
    // cabinet window: seven little doors, one per day
    up(x + 14, 66, 104, 50, '#5c2348'); up(x + 16, 64, 100, 46, '#ffe3a0');
    for (let k = 0; k < 7; k++) { const px = x + 18 + (k % 4) * 25, py = 62 - (k > 3 ? 22 : 0); up(px, py, 21, 19, '#8c3a4c'); up(px + 1, py - 1, 19, 17, k < 4 ? '#fff3cf' : '#f7c98a'); text(c, 'MTWTFSS'[k], px + 3, G - py + 3, '#8c3a4c'); disc(px + 13, G - py + 11, 2, ['#e0405a', '#2f7fae', '#4f9a5a', '#ffc928'][k % 4]); if (k & 1) disc(px + 7, G - py + 12, 1, '#7a4a90'); }
    up(x + 93, 40, 21, 19, '#4f9a5a'); line(x + 98, G - 32, x + 102, G - 27, '#ffffff'); line(x + 102, G - 27, x + 109, G - 36, '#ffffff');
    up(x + 130, 50, 36, 50, '#5c2348'); up(x + 133, 47, 30, 47, '#2f7f78'); up(x + 137, 43, 22, 20, '#ffe3a0'); up(x + 137, 43, 22, 4, '#fff6d8'); up(x + 157, 18, 2, 4, '#ffc928');
    for (let i = 0; i < 124; i++) { const st = Math.floor(i / 8) & 1; up(x + 6 + i, 72, 1, 5, st ? '#e0405a' : '#ffffff'); if (i % 8 > 0 && i % 8 < 7) up(x + 6 + i, 67, 1, 1, st ? '#e0405a' : '#ffffff'); }
    up(x, 10, w, 10, '#5c2348'); up(x, 10, w, 1, '#ffb45c');
    antenna(x + 150, 108);
  }

  /* ---------- 21:00 home ---------- */
  function home() {
    board(3262, 78, 'CONTACT', '21:00  LAST STOP', 56);
    palm(3344, 86, PALM_NIGHT);
    // letterbox: email
    const L = 3404; up(L, 40, 24, 40, '#a8243c'); for (let j = 0; j < 7; j++) up(L + 7 - j - (j > 5 ? 0 : 0), 47 - j, 10 + j * 2, 1, '#e8443f'); up(L, 40, 24, 2, '#ff7a62'); up(L, 38, 4, 34, '#e8443f'); up(L + 20, 38, 4, 38, '#7a1838'); up(L + 5, 34, 14, 3, '#1a0f2c'); up(L + 4, 35, 16, 1, '#ff7a62'); up(L + 5, 27, 14, 10, '#ffe9c2'); line(L + 5, G - 27, L + 12, G - 21, '#a8243c'); line(L + 18, G - 27, L + 12, G - 21, '#a8243c'); up(L - 2, 5, 28, 5, '#2b1030'); textC('EMAIL', L + 12.5, G - 12, '#ffffff');
    // signal box: github
    const S = 3478; up(S, 62, 58, 62, '#24406e'); dith(S, G - 62, 58, 62, '#16284e', (u) => u); up(S - 4, 66, 66, 4, '#5f8fb8'); for (let j = 0; j < 10; j++) up(S - 2 + j * 2, 67 + j, 62 - j * 4, 1, j % 3 ? '#16284e' : '#24406e');
    up(S + 6, 54, 46, 20, '#0a1230'); up(S + 8, 52, 42, 16, '#ffd98a'); up(S + 8, 52, 42, 3, '#fff3c8'); [18, 28, 38].forEach(k => up(S + k, 52, 1, 16, '#0a1230'));
    [12, 20, 28, 36, 44].forEach((k, i) => { up(S + k, 42 + (i % 2) * 2, 1, 8, '#24406e'); up(S + k - 1, 44 + (i % 2) * 2, 3, 2, ['#e8443f', '#5ff0a0', '#ffc928'][i % 3]); });
    up(S + 8, 30, 42, 11, '#0a1230'); textC('GITHUB', S + 29.5, G - 27, '#7fe0d0'); up(S + 22, 17, 14, 17, '#0a1230'); up(S + 32, 9, 1, 2, '#ffc928');
    // branching signal mast
    up(S + 66, 96, 3, 96, '#5f8fb8'); up(S + 66, 78, 16, 2, '#5f8fb8'); up(S + 80, 90, 2, 14, '#5f8fb8'); 
    // call box: linkedin
    const K = 3586; up(K, 58, 40, 58, '#1f5fa0'); up(K, 58, 3, 58, '#6fb4e0'); up(K - 2, 61, 44, 4, '#123c70'); up(K + 4, 65, 32, 4, '#1f5fa0'); up(K + 5, 46, 30, 32, '#ffe3a0'); up(K + 5, 46, 30, 5, '#fff6d8'); up(K + 19, 46, 1, 32, '#1f5fa0'); up(K + 5, 32, 30, 1, '#1f5fa0'); up(K + 11, 38, 9, 13, '#24305c'); up(K + 13, 36, 5, 3, '#8fd0ea'); up(K + 22, 36, 3, 9, '#24305c'); textC('LINKEDIN', K + 20.5, G - 55, '#ffffff'); up(K, 4, 40, 4, '#0c2850');
    // home, with the lights on
    const H = 3680; up(H, 72, 150, 72, '#5c4a94'); dith(H, G - 72, 150, 72, '#2f2a6a', (u, v) => u * .9); up(H, 72, 150, 2, '#a08ad8');
    for (let j = 0; j < 26; j++) { up(H - 8 + j * 2, 72 + j, 166 - j * 4, 1, j % 5 === 4 ? '#3a1838' : '#8c3a4c'); for (let i = (j % 10 > 4) * 4; i < 166 - j * 4; i += 8) up(H - 8 + j * 2 + i, 72 + j, 1, 1, '#3a1838'); }
    up(H - 10, 73, 170, 3, '#2b1030');
    up(H + 112, 112, 14, 26, '#5c4a94'); up(H + 110, 114, 18, 3, '#2b1030');
    [H + 12, H + 106].forEach(p => { up(p, 54, 30, 28, '#1a1636'); up(p + 2, 52, 26, 24, '#ffc45c'); up(p + 2, 52, 26, 5, '#ffe9a0'); up(p + 14, 52, 2, 24, '#1a1636'); up(p + 2, 41, 26, 1, '#1a1636'); up(p - 2, 26, 34, 3, '#a08ad8'); });
    up(H + 18, 38, 8, 9, '#b0503c'); up(H + 14, 44, 4, 5, '#3f7f5a'); up(H + 24, 45, 5, 6, '#3f7f5a');
    up(H + 56, 58, 38, 58, '#1a1636'); up(H + 59, 55, 32, 55, '#e8604a'); up(H + 59, 55, 3, 55, '#ff9a72'); up(H + 64, 49, 22, 18, '#ffd98a'); up(H + 74, 49, 1, 18, '#a8243c'); up(H + 64, 25, 22, 18, '#c0443f'); up(H + 85, 28, 3, 4, '#ffc928');
    up(H + 50, 66, 50, 7, '#1a1636'); textC('OPEN', H + 75.5, G - 65, '#7fe0d0'); 
    up(H + 48, 4, 54, 4, '#a08ad8'); up(H + 55, 5, 40, 1, '#c9484f');
    lampPost(3660, 48, '#ffe9a8'); plant(3726, '#3f7f86', '#5fb0a0', '#5c2348'); 
    palm(3846, 98, PALM_NIGHT);
  }

  function buildWorld() {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = G + DEEP;
    c = cv.getContext('2d');
    ground(); station(); bazaar(); hill(); street(); home();
    return cv;
  }

  /* ---------- far background: sky, sun and hills written straight to pixels ---------- */
  const LW = 1024;
  function ridge(seedN, base, amp, rough) {
    const h = new Float32Array(LW); seed = seedN;
    const ph = [rnd() * 6, rnd() * 6, rnd() * 6, rnd() * 6];
    for (let x = 0; x < LW; x++) { const t = x / LW * Math.PI * 2; h[x] = base + amp * (Math.sin(t * 2 + ph[0]) * .5 + Math.sin(t * 5 + ph[1]) * .32 + Math.sin(t * 11 + ph[2]) * .18) + rough * Math.sin(t * 37 + ph[3]); }
    return h;
  }
  // each layer: Uint8 map (0 empty, 1 body, 2 lit, 3 shade), LH rows, bottom-aligned to the ground
  const LH = 130;
  function makeLayers() {
    const make = () => new Uint8Array(LW * LH);
    const set = (m, x, h, v) => { x = ((x | 0) % LW + LW) % LW; const y = LH - 1 - (h | 0); if (y >= 0 && y < LH) m[y * LW + x] = v; };
    const boulders = (m, h, n, R0, R1, sd) => { seed = sd; for (let k = 0; k < n; k++) { const x0 = ri(0, LW), R = ri(R0, R1), y0 = h[x0 % LW] - R * .3; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = x * x * .7 + y * y; if (d < R * R) { const l = (-x * .8 + y) / R; set(m, x0 + x, y0 + y, l > .55 ? 2 : l < -.35 ? 3 : 1); } } } };
    const a = make(), ha = ridge(11, 78, 24, 1.5);
    for (let x = 0; x < LW; x++) for (let y = 0; y < ha[x]; y++) { const s = ha[(x + 3) % LW] - ha[(x + LW - 3) % LW]; set(a, x, y, s > 1.2 && y > ha[x] - 22 && BAYER[(y & 3) * 4 + (x & 3)] < .5 - (ha[x] - y) / 50 ? 2 : s < -1.2 && BAYER[(y & 3) * 4 + (x & 3)] < .45 ? 3 : 1); }
    boulders(a, ha, 40, 4, 10, 21);
    const b = make(), hb = ridge(29, 50, 15, 1);
    for (let x = 0; x < LW; x++) for (let y = 0; y < hb[x]; y++) { const s = hb[(x + 3) % LW] - hb[(x + LW - 3) % LW]; set(b, x, y, s > .8 && BAYER[(y & 3) * 4 + (x & 3)] < .4 - (hb[x] - y) / 40 ? 2 : s < -.8 && BAYER[(y & 3) * 4 + (x & 3)] < .4 ? 3 : 1); }
    boulders(b, hb, 26, 3, 8, 77);
    // fort wall along part of the ridge
    for (let x = 300; x < 560; x++) { const t = Math.max(hb[300], hb[430], hb[559]) + 6; const cren = (x % 8) < 5 ? 3 : 0; const tower = (x - 300) % 86 < 16; for (let y = 0; y < t + cren + (tower ? 9 : 0); y++) set(b, x, y, (y > t - 1 + (tower ? 9 : 0)) || (tower && (x - 300) % 86 < 3) ? 2 : (tower && (x - 300) % 86 > 11) ? 3 : 1); }
    const d = make(), hd = ridge(53, 26, 6, 2.5); seed = 3;
    for (let x = 0; x < LW; x++) for (let y = 0; y < hd[x]; y++) set(d, x, y, 1);
    for (let k = 0; k < 90; k++) { const x0 = ri(0, LW), R = ri(4, 11), y0 = hd[x0 % LW]; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y < R * R + (rnd() - .5) * R) set(d, x0 + x, y0 + y * .8, y > R * .35 && x < 1 && BAYER[(y & 3) * 4 + (x & 3)] < .55 ? 2 : 1); }
    for (let k = 0; k < 17; k++) {              // palms
      const x0 = 20 + k * 60 + ri(-14, 14), h = ri(44, 70), lean = ri(-6, 6);
      for (let y = 18; y < h; y++) { const X = x0 + lean * (y / h) * (y / h); set(d, X, y, 1); set(d, X + 1, y, 1); }
      for (let f = 0; f < 8; f++) { const an = f / 8 * Math.PI * 2 + .3, L = ri(9, 13); for (let i = 0; i < L; i++) { const t = i / L, X = x0 + lean + Math.cos(an) * i, Y = h + Math.sin(an) * i * .6 + Math.sin(t * 3.1) * 3 - t * t * 5; set(d, X, Y, 1); set(d, X, Y - 1, 1); if (i % 2) set(d, X, Y - 2 - t * 2, 1); if (Math.sin(an) > 0 && f % 2) set(d, X, Y + 1, 2); } }
    }
    return [{ m: a, p: .1 }, { m: b, p: .22 }, { m: d, p: .42 }];
  }
  function makeClouds() {
    const CH = 170, m = new Uint8Array(LW * CH); seed = 17;
    for (let k = 0; k < 11; k++) {
      const cx = k * 93 + ri(-20, 20), cy = ri(18, CH - 40), n = ri(4, 8), w = ri(22, 46);
      for (let j = 0; j < n; j++) {
        const x0 = cx + (j / (n - 1) - .5) * w * 2, R = Math.round((1 - Math.abs(j / (n - 1) - .5) * 1.4) * ri(9, 14)) + 3;
        for (let y = -R; y <= 3; y++) for (let x = -R; x <= R; x++) if (x * x + y * y * 1.5 < R * R) {
          const X = ((x0 + x | 0) % LW + LW) % LW, i = (cy + y) * LW + X, l = (-x * .5 - y) / R, b = BAYER[((cy + y) & 3) * 4 + (X & 3)] * .3;
          if (cy + y < 0 || cy + y >= CH) continue;
          const v = l + b > .62 ? 1 : l + b > .22 ? 2 : 3; if (!m[i] || v < m[i]) m[i] = v;
        }
      }
    }
    return { m, h: CH };
  }

  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const pack = v => (255 << 24 | (v[2] & 255) << 16 | (v[1] & 255) << 8 | v[0] & 255) >>> 0;
  let LAYERS, CLOUDS, STARS;
  /* paint sky + parallax into a Uint32 view. zoneF is a float 0..4; horizon is the ground row on screen */
  function backdrop(buf, w, h, camX, zoneF, horizon, t) {
    LAYERS = LAYERS || makeLayers(); CLOUDS = CLOUDS || makeClouds();
    if (!STARS) { seed = 8; STARS = []; for (let i = 0; i < 170; i++) STARS.push([rnd(), rnd(), rnd()]); }
    const zi = Math.min(3, zoneF | 0), f = zoneF - zi, A = ZONES[zi], B = ZONES[zi + 1];
    const S = A.S.map((v, i) => mix(v, B.S[i], f)), H = A.H.map((v, i) => mix(v, B.H[i], f)), L = mix(A.L, B.L, f), C = A.C.map((v, i) => mix(v, B.C[i], f));
    const N = 20, bands = []; for (let i = 0; i <= N; i++) { const k = i / N * 5, j = Math.min(4, k | 0); bands.push(pack(mix(S[j], S[j + 1], k - j))); }
    const top = Math.max(0, horizon - 230), span = horizon - 26 - top, rows = Math.min(h, horizon + 1);
    for (let y = 0; y < rows; y++) {
      const v = Math.max(0, Math.min(.999, (y - top) / span)) * N, i = v | 0, fr = v - i;
      for (let x = 0; x < w; x++) buf[y * w + x] = fr > BAYER[(y & 3) * 4 + (x & 3)] ? bands[i + 1] : bands[i];
    }
    const dark = zoneF > 3 ? zoneF - 3 : zoneF < .6 ? (.6 - zoneF) * .5 : 0;
    if (dark > .02) STARS.forEach(([a, b, k], i) => { if (k > dark + .15) return; const x = a * w | 0, y = b * (horizon - 60) | 0; if (y < 0) return; const tw = Math.sin(t * 1.3 + i) > .8; const col = pack(tw ? [255, 255, 255] : [170, 190, 235]); buf[y * w + x] = col; if (i % 23 === 0 && x > 0 && x < w - 1 && y > 0) { buf[y * w + x - 1] = buf[y * w + x + 1] = buf[(y - 1) * w + x] = buf[(y + 1) * w + x] = pack([90, 120, 190]); } });
    // sun crosses the sky once; the moon takes over for the last stop
    const orb = (cx, cy, R, core, halo, moon) => {
      const HR = R * 2.3 | 0; for (let y = -HR; y <= HR; y++) for (let x = -HR; x <= HR; x++) {
        const X = cx + x | 0, Y = cy + y | 0; if (X < 0 || X >= w || Y < 0 || Y >= rows) continue; const d = Math.sqrt(x * x + y * y);
        if (d < R) { let col = core; if (moon) { const cr = Math.hypot(x + 4, y + 3) < 3.2 || Math.hypot(x - 5, y - 4) < 2.4 || Math.hypot(x - 3, y + 7) < 1.7; col = cr ? pack([196, 208, 226]) : core; } buf[Y * w + X] = col; }
        else if ((1 - (d - R) / (HR - R)) * .55 > BAYER[(Y & 3) * 4 + (X & 3)]) buf[Y * w + X] = halo;
      }
    };
    const day = zoneF / 3.35;
    if (day < 1.15) { const a = day * Math.PI * .92 + .16; const warm = Math.abs(day - .45) * 2; const grey = Math.max(0, 1 - Math.abs(zoneF - 2) * 1.4);
      const core = mix(mix([255, 252, 224], [255, 214, 120], Math.min(1, warm)), [186, 205, 190], grey * .8), halo = mix(mix(S[4], [255, 240, 190], .5), S[3], grey * .7);
      orb(w * (.86 - .66 * day) | 0, horizon - 62 - Math.sin(a) * Math.min(120, horizon * .42) | 0, 15, pack(core), pack(halo)); }
    if (zoneF > 3.35) orb(w * .74 | 0, horizon - 60 - (zoneF - 3.35) * 130 | 0, 14, pack([240, 244, 232]), pack(mix(S[2], [120, 160, 210], .35)), 1);
    // clouds
    const cp = [0, pack(C[0]), pack(C[1]), pack(C[2])], cx = camX * .05 + t * 2.2 | 0, cy0 = horizon - 236;
    for (let y = 0; y < CLOUDS.h; y++) { const Y = cy0 + y; if (Y < 0 || Y >= rows) continue; for (let x = 0; x < w; x++) { const v = CLOUDS.m[y * LW + (x + cx & LW - 1)]; if (v) buf[Y * w + x] = cp[v]; } }
    LAYERS.forEach((l, n) => {
      const body = H[n], cols = [0, pack(body), pack(mix(body, L, n === 2 ? .35 : .6)), pack(mix(body, H[Math.min(2, n + 1)], n === 2 ? 0 : .45))], haze = pack(mix(body, S[5], .4)), ox = camX * l.p | 0;
      for (let y = 0; y < LH; y++) { const Y = horizon - LH + y + 2; if (Y < 0 || Y >= rows) continue; const hz = n < 2 ? Math.max(0, (y - 70) / 60) * .8 : 0;
        for (let x = 0; x < w; x++) { const v = l.m[y * LW + (x + ox & LW - 1)]; if (v) buf[Y * w + x] = hz > BAYER[(Y & 3) * 4 + (x & 3)] ? haze : cols[v]; } }
    });
  }

  /* ---------- Tiffo, a walking tiffin carrier ---------- */
  const ST = { o: '#1b1a36', a: '#ffffff', b: '#dce8ee', c: '#a9bccb', d: '#7387a0', e: '#4d5c7c' };
  /* s: {x,y (feet), dir, run phase, air vy, squash, blink, t, open} */
  function tiffo(ctx, s, flat) {
    const f = (x, y, w, h, col) => { ctx.fillStyle = flat || col; ctx.fillRect(Math.round(s.dir > 0 ? s.x + x : s.x - x - w), Math.round(s.y - y), w, h); };
    const run = s.moving && s.ground, ph = s.phase || 0, st = Math.floor(ph) % 4;
    const bob = run ? (st % 2 ? 1 : 0) : (Math.sin((s.t || 0) * 2.4) > .6 ? -1 : 0);
    const legs = s.ground ? (run ? [[[-6, 0], [3, 2]], [[-3, 0], [0, 1]], [[3, 0], [-6, 2]], [[0, 0], [-3, 1]]][st] : [[-5, 0], [2, 0]]) : (s.vy < 0 ? [[-6, 1], [3, 3]] : [[-6, 2], [3, 2]]);
    legs.forEach(([lx, ly], i) => { f(lx + 1, 6 + ly * .5, 2, 5, i ? ST.o : '#2f2c55'); f(lx, 3 + ly, 5, 3, '#e8443f'); f(lx, 1 + ly, 6, 1, '#fff3d6'); f(lx + 1, 3 + ly, 2, 1, '#ff8a72'); });
    const sq = s.squash || 0, gap = s.ground ? 0 : Math.max(0, Math.min(2.5, (s.vy || 0) / 70)), base = 6 + bob - (sq > .5 ? 1 : 0);
    const tier = (y, w, o) => {
      f(-w + o, y + 7, w * 2, 8, ST.o); f(-w + 1 + o, y + 6, w * 2 - 2, 6, ST.c); f(-w + 1 + o, y + 6, w * 2 - 2, 1, ST.a); f(-w + 2 + o, y + 5, 3, 4, ST.b); f(-w + 5 + o, y + 5, 1, 4, ST.a); f(w - 2 + o, y + 5, 1, 4, ST.d); if (y !== base + 14 + gap * 2) f(w - 4 + o, y + 5, 2, 4, ST.d); f(-w + 1 + o, y + 1, w * 2 - 2, 1, ST.e);
    };
    const sway = run ? [0, 1, 0, -1][st] : 0;
    // bandana cape
    const cw = run || !s.ground ? 1 : 0, fl = Math.floor((s.t || 0) * 9) % 2;
    f(-13 - cw * 2, base + 16 - cw, 6 + cw * 2, 5, ST.o); f(-12 - cw * 2, base + 15 - cw + (cw ? fl : 0), 5 + cw, 3, '#ffc928'); f(-12 - cw * 2, base + 14 - cw + (cw ? fl : 0), 2, 1, '#e07a1f'); f(-14 - cw, base + 13 - cw * 2 + fl * cw, 4, 3, '#e8952a');
    tier(base, 8, 0); tier(base + 7 + gap, 8, sway); tier(base + 14 + gap * 2, 8, sway);
    // neckerchief
    f(-8 + sway, base + 14 + gap, 16, 2, '#ffc928'); f(4 + sway, base + 13 + gap, 3, 3, '#e07a1f');
    // clamp and handle
    const ty = base + 14 + gap * 2;
    f(-7 + sway, ty + 10 + gap, 14, 4, ST.o); f(-6 + sway, ty + 9 + gap, 12, 2, ST.b); f(-5 + sway, ty + 9 + gap, 4, 1, ST.a);
    f(-4 + sway, ty + 13 + gap, 8, 3, ST.o); f(-3 + sway, ty + 12 + gap, 6, 2, flat ? flat : '#e8443f');
    // face on the top tier
    const ey = ty + 5; const e1 = -1 + sway, e2 = 4 + sway;
    if (s.blink) { f(e1, ey - 1, 2, 1, ST.o); f(e2, ey - 1, 2, 1, ST.o); } else { f(e1, ey + 1, 2, 4, ST.o); f(e2, ey + 1, 2, 4, ST.o); f(e1 + 1, ey + 1, 1, 1, ST.a); f(e2 + 1, ey + 1, 1, 1, ST.a); }
    f(-3 + sway, ey - 2, 2, 1, '#f08a8a'); f(1 + sway, ey - 2, 2, 1, s.ground ? ST.o : '#a8243c');
  }

  /* spice jar pickup */
  function jar(ctx, x, y, col) {
    const f = (a, b, w, h, k) => { ctx.fillStyle = k; ctx.fillRect(Math.round(x + a), Math.round(y + b), w, h); };
    f(-5, -5, 10, 11, '#1b1a36'); f(-4, -4, 8, 9, '#e6f7f5'); f(-4, -1, 8, 6, col); f(-4, 4, 8, 1, 'rgba(27,26,54,.35)'); f(-3, -3, 1, 6, '#ffffff'); f(-4, -8, 8, 3, '#1b1a36'); f(-3, -7, 6, 2, '#ffc928'); f(-3, -7, 6, 1, '#fff0b0');
  }

  PQ.art = { G, W, DEEP, ZONES, STALLS, STALL_W, BAYER, buildWorld, backdrop, tiffo, jar, gear, text, textW, zoneAt, hex };
})();
