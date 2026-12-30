// Pictures for the terminal: the portrait (dither / ascii / tone) and big lettering.
import { bitmap } from './font5x7.js';
const img = new Image(); let ready = false;
export const photoReady = new Promise(res => { img.onload = () => { ready = true; res(true); }; img.onerror = () => res(false); img.src = 'photo.jpeg'; });
// Head-and-shoulders crop of photo.jpeg. The crop is square and always drawn square: no stretching.
const CROP = { x: 325, y: 72, s: 800 };

function luma(gw, gh) {
  const c = document.createElement('canvas'); c.width = gw; c.height = gh;
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high';
  // Step down first so small sizes stay clean.
  const m = document.createElement('canvas'), k = Math.min(CROP.s, Math.max(gw, gh) * 2); m.width = m.height = k;
  const mx = m.getContext('2d'); mx.imageSmoothingQuality = 'high'; mx.drawImage(img, CROP.x, CROP.y, CROP.s, CROP.s, 0, 0, k, k);
  x.drawImage(m, 0, 0, gw, gh);
  const d = x.getImageData(0, 0, gw, gh).data, L = new Float32Array(gw * gh);
  for (let i = 0; i < L.length; i++) L[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255;
  // Sharpen, then a tone curve that opens the skin and hair and holds the wall back.
  const S = new Float32Array(L.length);
  for (let y = 0; y < gh; y++) for (let q = 0; q < gw; q++) {
    let a = 0, n = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const u = q + i, v = y + j; if (u >= 0 && v >= 0 && u < gw && v < gh) { a += L[v * gw + u]; n++; } }
    let v = L[y * gw + q]; v += (v - a / n) * .9;
    v = Math.max(0, Math.min(1, (v - .06) / .74));
    S[y * gw + q] = v < .6 ? v : .6 + (v - .6) * .55; // hold the bright wall back
  }
  return S;
}
const RAMP = ' .:-=+*coa#%@';
export function portrait(mode = 'dither', frac = 1) {
  let cache = null, key = '', T = null;
  const item = {
    k: 'img', alt: '[portrait of Prakyath Tejsundar]',
    cols: c => Math.round(c * frac),
    rows: c => { const t = item.term; return Math.ceil(c * t.cw / t.ch); },
    draw(ctx, w, h, term) {
      const side = Math.floor(Math.min(w, h));
      if (!ready) return;
      const k = [side, mode, term.ink].join();
      if (k !== key) { key = k; cache = paint(side, mode, term); }
      ctx.globalAlpha = 1; ctx.drawImage(cache, 0, 0);
    }
  };
  return item;
}
function paint(side, mode, term) {
  const c = document.createElement('canvas'); c.width = c.height = side;
  const x = c.getContext('2d'); x.fillStyle = term.ink;
  if (mode === 'ascii') {
    const fs = Math.max(7 * term.dpr, side / 74), cw = fs * .4 * 1.15, ch = fs * .62, gw = Math.floor(side / cw), gh = Math.floor(side / ch), L = luma(gw, gh);
    x.font = `${fs}px VT323, monospace`;
    for (let r = 0; r < gh; r++) for (let q = 0; q < gw; q++) {
      const v = L[r * gw + q]; x.globalAlpha = .45 + v * .55;
      x.fillText(RAMP[Math.min(RAMP.length - 1, Math.floor(v * RAMP.length))], q * cw, (r + .85) * ch);
    }
  } else if (mode === 'tone') {
    const g = Math.floor(side / 2), L = luma(g, g), p = side / g;
    for (let i = 0; i < L.length; i++) { x.globalAlpha = L[i] * .9; x.fillRect((i % g) * p, Math.floor(i / g) * p, p, p); }
  } else {
    // Four beam levels instead of on/off, so glasses, eyes and curls survive the dither.
    const d = term.dpr >= 1.5 ? Math.round(1.5 * term.dpr) : 2, N = 4, g = Math.floor(side / d), L = luma(g, g);
    for (let r = 0; r < g; r++) for (let q = 0; q < g; q++) {
      const i = r * g + q, on = Math.max(0, Math.min(N, Math.round(L[i] * N))) / N, e = (L[i] - on) / 8;
      if (on) { x.globalAlpha = Math.pow(on, 1.15); x.fillRect(q * d, r * d, d, d); }
      for (const [a, b] of [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]]) if (q + a >= 0 && q + a < g && r + b < g) L[(r + b) * g + q + a] += e; // Atkinson
    }
  }
  return c;
}
/** Block lettering, sized to the widest word so stacked words share one pixel grid. */
export function lettering(words, fill = 1) {
  const maps = words.map(bitmap), widest = Math.max(...maps.map(m => m[0].length));
  const item = {
    k: 'img', alt: words.join(' '),
    rows: c => { const t = item.term, p = Math.floor(c * t.cw * fill / widest); return Math.ceil((p * (words.length * 9 - 1)) / t.ch); },
    draw(ctx, w) {
      const p = Math.floor(w * fill / widest);
      maps.forEach((m, n) => m.forEach((row, r) => row.forEach((on, q) => {
        if (!on) return;
        const x = q * p, y = (n * 9 + r) * p;
        ctx.globalAlpha = .26; ctx.fillRect(x + p * .55, y + p * .55, p * .92, p * .92);
        ctx.globalAlpha = 0.98; ctx.fillRect(x, y, p * .92, p * .92);
      })));
    }
  };
  return item;
}
