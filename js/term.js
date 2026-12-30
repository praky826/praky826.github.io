// Character-cell terminal drawn on a 2D canvas: markup, wrapping, scrollback, hit-testing.
//   {b|bright} {d|dim} {i|inverse} {@command|runs command} {>url|opens url}
const RE = /\{([bdi]|@[^|]*|>[^|]*)\|([^}]*)\}/g;
export function parse(s) {
  const out = []; let last = 0;
  for (const m of s.matchAll(RE)) {
    if (m.index > last) out.push({ t: s.slice(last, m.index), s: '' });
    const k = m[1];
    out.push(k[0] === '@' ? { t: m[2], s: 'a', cmd: k.slice(1) } : k[0] === '>' ? { t: m[2], s: 'a', url: k.slice(1) } : { t: m[2], s: k });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ t: s.slice(last), s: '' });
  return out;
}
export const plain = s => s.replace(RE, '$2');
const LEVEL = { '': .78, b: 1, d: .6, i: .95, a: .95, g: .36 };

function wrap(spans, cols, hang) {
  // Flatten to cells, then break on spaces.
  const cells = [];
  spans.forEach(sp => { for (const ch of sp.t) cells.push({ ch, sp }); });
  const rows = []; let i = 0, first = true;
  do {
    const ind = first ? 0 : Math.min(hang, cols - 8), w = Math.max(4, cols - ind);
    let end = Math.min(cells.length, i + w);
    if (end < cells.length && cells[end].ch !== ' ') {
      let j = end; while (j > i && cells[j - 1].ch !== ' ') j--;
      if (j > i + w * .35) end = j;
    }
    rows.push(runs(cells.slice(i, end), ind));
    i = end; if (i < cells.length) while (cells[i] && cells[i].ch === ' ') i++;
    first = false;
  } while (i < cells.length);
  return rows;
}
function runs(cells, x) {
  const spans = []; let cur = null;
  cells.forEach((c, n) => {
    if (!cur || cur.sp !== c.sp) spans.push(cur = { x: x + n, t: '', sp: c.sp });
    cur.t += c.ch;
  });
  return { spans, imgs: [] };
}
export function layout(items, cols) {
  const rows = [];
  for (const it of items) {
    if (it.k === 'img') {
      const w = Math.min(cols, it.cols ? it.cols(cols) : cols), n = it.rows(w), inst = { it, n, w, x: 0 };
      for (let r = 0; r < n; r++) rows.push({ spans: [], imgs: [{ inst, r }] });
    } else if (it.k === 'side') {
      const L = layout([it.left], it.lc), R = layout(it.right, cols - it.lc - it.gap);
      const n = Math.max(L.length, R.length), off = it.lc + it.gap;
      R.forEach(r => { r.spans.forEach(s => s.x += off); r.imgs.forEach(g => { if (!g.inst.moved) { g.inst.x += off; g.inst.moved = true; } }); });
      for (let i = 0; i < n; i++) rows.push({ spans: R[i]?.spans || [], imgs: [...(L[i]?.imgs || []), ...(R[i]?.imgs || [])] });
    } else {
      rows.push(...wrap(it.spans ? it.spans : it.raw ? [{ t: it.t, s: it.s || '' }] : parse(it.t), cols, it.hang || 0));
    }
  }
  return rows;
}

export class Term {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: false });
    this.items = []; this.scroll = 0; this.shown = 0; this.speed = 70; this.instant = false;
    this.input = ''; this.caret = 0; this.ghost = ''; this.prompt = '$ '; this.busy = true;
    this.ink = '#fff'; this.paper = '#000'; this.dirty = true; this.hover = null; this.overlay = null;
    this.blink = true; this.status = () => ['', '']; this.cache = null; this.anchor = -1;
  }
  resize(w, h, dpr) {
    this.canvas.width = w; this.canvas.height = h; this.dpr = dpr;
    const cssW = w / dpr;
    this.padX = Math.round(w * (cssW < 520 ? .045 : .05)); this.padY = Math.round(h * (cssW < 520 ? .035 : .05));
    this.cols = cssW < 520 ? 40 : cssW < 800 ? 64 : 80;
    // Short, wide tubes get more columns so there are enough rows.
    while (cssW >= 520 && this.cols < 100 && (h - this.padY * 2) / ((w - this.padX * 2) / this.cols / .4 * .86) < 21.5 && (w - this.padX * 2) / dpr / (this.cols + 4) > 7.6) this.cols += 4;
    this.cw = (w - this.padX * 2) / this.cols;
    this.fs = this.cw / .4;                 // VT323 advances 0.4em
    this.ch = Math.round(this.fs * .86);
    this.rowsVis = Math.max(8, Math.floor((h - this.padY * 2) / this.ch) - 1); // last row is the status line
    this.stale();
  }
  stale() { this.cache = null; this.dirty = true; }
  print(items) { this.items.push(...items); if (this.items.length > 700) this.items.splice(0, this.items.length - 700); this.stale(); }
  clear() { this.items = []; this.shown = 0; this.scroll = 0; this.anchor = -1; this.stale(); }
  body() { return this.cache || (this.cache = layout(this.items, this.cols)); }
  /** Call before printing a command's output so long output opens at its first line. */
  mark() { this.anchor = this.body().length; }
  promptRows() {
    if (this.busy) return [];
    const cells = [];
    parse(this.prompt).forEach(sp => { for (const ch of sp.t) cells.push({ ch, sp }); });
    const norm = { s: 'b' }, gh = { s: 'g' }; const base = cells.length;
    for (const ch of this.input) cells.push({ ch, sp: norm });
    if (this.ghost) for (const ch of this.ghost) cells.push({ ch, sp: gh });
    const rows = []; const at = base + this.caret;
    for (let i = 0; i === 0 || i < cells.length || i <= at; i += this.cols) {
      const r = runs(cells.slice(i, i + this.cols), 0);
      if (at >= i && at < i + this.cols) r.caret = at - i;
      rows.push(r);
    }
    return rows;
  }
  get printing() { return this.shown < this.body().length; }
  get maxScroll() { return Math.max(0, this.all().length - this.rowsVis); }
  all() { const b = this.body(); return this.printing ? b : b.concat(this.promptRows()); }
  finish() { this.shown = this.body().length; this.settle(); this.dirty = true; }
  settle() {
    // Long output: rest on its first line and say how much is below.
    if (this.anchor >= 0) { const total = this.all().length; if (total - this.anchor > this.rowsVis) this.scroll = Math.max(0, total - this.rowsVis - this.anchor); }
    this.anchor = -1;
  }
  scrollBy(n) { const s = Math.max(0, Math.min(this.maxScroll, this.scroll + n)); const ch = s !== this.scroll; this.scroll = s; if (ch) this.dirty = true; return ch; }
  tick(dt) {
    if (!this.printing) return;
    const n = this.body().length;
    this.shown = this.instant ? n : Math.min(n, this.shown + dt * this.speed);
    this.scroll = 0; this.dirty = true;
    if (this.anchor >= 0 && Math.ceil(this.shown) - this.anchor >= this.rowsVis - 1) this.shown = n; // stop once the page is full
    if (this.shown >= n) this.settle();
  }
  view() {
    const rows = this.all(); const upto = this.printing ? Math.ceil(this.shown) : rows.length;
    const top = Math.max(0, upto - this.rowsVis - Math.round(this.scroll));
    return { rows, upto, top };
  }
  hit(x, y) {
    const c = (x - this.padX) / this.cw, r = Math.floor((y - this.padY) / this.ch);
    if (r < 0 || r >= this.rowsVis) return null;
    const { rows, top } = this.view(); 
    // Generous target: accept one row of slop for fingers via caller.
    const row = rows[top + r]; if (!row) return null;
    for (const s of row.spans) if ((s.sp.cmd || s.sp.url) && c >= s.x - .5 && c <= s.x + s.t.length + .5) return s.sp;
    return null;
  }
  draw(t) {
    const { ctx, cw, ch, padX, padY } = this;
    ctx.globalAlpha = 1; ctx.fillStyle = this.paper; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.fillStyle = this.ink;
    ctx.font = `${this.fs}px VT323, monospace`; ctx.textBaseline = 'alphabetic';
    this.dirty = false;
    if (this.overlay) { this.overlay(ctx, this, t); ctx.globalAlpha = 1; return; }
    const { rows, upto, top } = this.view();
    const end = Math.min(upto, top + this.rowsVis), frac = this.printing ? this.shown - Math.floor(this.shown) : 1;
    const seen = new Map();
    for (let i = top; i < end; i++) {
      const row = rows[i], y = padY + (i - top) * ch, partial = this.printing && i === upto - 1 ? Math.floor(frac * this.cols) : 1e9;
      for (const g of row.imgs) if (!seen.has(g.inst)) seen.set(g.inst, y - g.r * ch);
      for (const s of row.spans) this.span(s, y, partial);
      if (row.caret != null) this.drawCaret(row, y);
    }
    const clipB = padY + (end - top) * ch;
    for (const [inst, y] of seen) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, padY, this.canvas.width, clipB - padY); ctx.clip();
      ctx.translate(padX + inst.x * cw, y); ctx.fillStyle = this.ink;
      inst.it.draw(ctx, inst.w * cw, inst.n * ch, this);
      ctx.restore(); ctx.globalAlpha = 1;
    }
    this.drawStatus(rows.length, end);
  }
  drawCaret(row, y) {
    if (!this.blink) return;
    const { ctx, cw, ch, padX } = this, x = padX + row.caret * cw;
    ctx.globalAlpha = 1; ctx.fillStyle = this.ink;
    if (!this.focused) { ctx.strokeStyle = this.ink; ctx.lineWidth = Math.max(1, this.fs / 14); ctx.strokeRect(x + 1, y + ch * .1, cw - 2, ch * .8); return; }
    ctx.fillRect(x, y + ch * .08, cw, ch * .84);
    let c = ''; row.spans.forEach(s => { const n = row.caret - s.x; if (n >= 0 && n < s.t.length) c = s.t[n]; });
    if (c.trim()) { ctx.fillStyle = this.paper; ctx.fillText(c, x, y + ch * .78); ctx.fillStyle = this.ink; }
  }
  span(s, y, partial) {
    const { ctx, cw, ch, padX } = this, sp = s.sp, hot = this.hover === sp && (sp.cmd || sp.url);
    const n = Math.min(s.t.length, partial - s.x); if (n <= 0) return;
    const inv = sp.s === 'i' || hot, x = padX + s.x * cw;
    ctx.globalAlpha = LEVEL[sp.s] ?? .78; ctx.fillStyle = this.ink;
    if (inv) { ctx.fillRect(x - cw * .15, y + ch * .06, n * cw + cw * .3, ch * .88); ctx.globalAlpha = 1; ctx.fillStyle = this.paper; }
    for (let i = 0; i < n; i++) this.glyph(s.t[i], x + i * cw, y);
    ctx.fillStyle = this.ink;
    if (sp.s === 'a' && !hot) { ctx.globalAlpha = .55; const d = Math.max(1, this.fs / 16); for (let u = x; u < x + n * cw - d; u += d * 3) ctx.fillRect(u, y + ch * .92, d * 1.6, d); }
  }
  glyph(c, x, y) {
    if (c === ' ') return;
    if (c === '¦') c = '|';
    const { ctx, cw, ch } = this, l = Math.max(1, this.fs / 14), mx = x + cw / 2, my = y + ch / 2;
    const R = (a, b, w, h) => ctx.fillRect(a, b, w, h);
    // Line drawing is done with rectangles so boxes join at any size.
    const box = { '─': 'lr', '│': 'ud', '┌': 'rd', '┐': 'ld', '└': 'ru', '┘': 'lu', '├': 'udr', '┤': 'udl', '┬': 'lrd', '┴': 'lru' }[c];
    if (box) {
      if (box.includes('l')) R(x, my - l / 2, cw / 2 + l / 2, l);
      if (box.includes('r')) R(mx - l / 2, my - l / 2, cw / 2 + l / 2 + .5, l);
      if (box.includes('u')) R(mx - l / 2, y, l, ch / 2 + l / 2);
      if (box.includes('d')) R(mx - l / 2, my - l / 2, l, ch / 2 + l / 2 + .5);
      return;
    }
    if (c === '~') { ctx.save(); ctx.lineWidth = l * 1.5; ctx.strokeStyle = ctx.fillStyle; ctx.beginPath(); for (let i = 0; i <= 10; i++) ctx.lineTo(x + cw * (.08 + i * .084), my + Math.sin(i / 10 * 6.28) * -ch * .08); ctx.stroke(); ctx.restore(); return; }
    if (c === '█') return R(x, y + ch * .1, cw + .5, ch * .8);
    if (c === '▒') { const d = cw / 4; for (let a = 0; a < 4; a++) for (let b = 0; b * d < ch * .8; b++) if ((a + b) % 2) R(x + a * d, y + ch * .1 + b * d, d, d); return; }
    const tri = { '▶': [[.1, .28], [.95, .5], [.1, .72]], '▼': [[.05, .32], [.95, .32], [.5, .7]], '▲': [[.05, .68], [.95, .68], [.5, .3]] }[c];
    if (tri) { ctx.beginPath(); tri.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](x + a * cw, y + b * ch)); ctx.fill(); return; }
    ctx.fillText(c, x, y + ch * .78);
  }
  drawStatus(total, end) {
    const { ctx, cw, ch, padX, padY, cols } = this, y = this.canvas.height - padY - ch;
    let [l, r] = this.status();
    const below = total - end;
    if (!this.printing && below > 0) r = `▼ ${below} MORE`;
    ctx.globalAlpha = .62; ctx.fillStyle = this.ink; ctx.fillRect(padX - cw * .4, y + ch * .04, cols * cw + cw * .8, ch * .86);
    ctx.globalAlpha = 1; ctx.fillStyle = this.paper;
    l = l.slice(0, cols - r.length - 1);
    [...l].forEach((c, i) => this.glyph(c, padX + i * cw, y - ch * .02));
    [...r].forEach((c, i) => this.glyph(c, padX + (cols - r.length + i) * cw, y - ch * .02));
    ctx.fillStyle = this.ink;
  }
}
