/* One small low-resolution scene per project. Pictures only: no real data is implied. */
(function () {
  var K = '#1d1147', P = '#e03e7c', M = '#ffb70f', W = '#fff0fa', B = '#4f7bff', G = '#1fbf86', V = '#4a2f8f';
  function rnd(n) { var x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function box(x, c, a, b, w, h) { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); }

  // ALTER-EGO: tiles of watch history on the left become a turning head made of points
  var head = [];
  for (var i = 0; i < 520; i++) {
    var y = 1 - 2 * (i + .5) / 520, r = Math.sqrt(1 - y * y), t = i * 2.39996;
    var jaw = y < 0 ? 1 - .32 * y * y : 1, hx = Math.cos(t) * r * .74 * jaw, hz = Math.sin(t) * r * .84 * jaw, c = Math.floor(rnd(i >> 3) * 4);
    if (hz > .2 && Math.abs(y - .08) < .07 && Math.abs(Math.abs(hx) - .29) < .13) continue; // eye sockets, filled below
    head.push([hx, y, hz, c]);
  }
  for (i = 0; i < 16; i++) { head.push([(i % 2 ? .29 : -.29) + (i % 4 < 2 ? .035 : -.035), .06 + (i >> 2) % 2 * .06, .8, 5]); head.push([-.17 + i * .023, -.5 - Math.sin(i / 15 * 3.14) * .05, .76, 5]); head.push([(i % 3 - 1) * .035, .02 - (i % 5) * .06, .86 + (i % 5) * .035, 1]); }
  for (i = 0; i < 240; i++) { t = rnd(i) * 6.283; y = rnd(i + 900); var s = y < .3 ? .34 : .34 + (y - .3) * 1.5; head.push([Math.cos(t) * s, -1 - y * .75, Math.sin(t) * s * .55, 4]); }
  function alter(x, w, h, t) {
    box(x, K, 0, 0, w, h);
    var cx = w * .72, cy = h * .44, R = h * .36, a = Math.sin(t * .55) * .95, ca = Math.cos(a), sa = Math.sin(a), col = [P, M, B, G, V, W];
    for (var k = 0; k < 28; k++) {
      var u = ((t * .07 + k / 28) % 1), sx = 6 + (k * 37 % 5) * 9, sy = 5 + (k * 53 % 6) * (h - 10) / 6;
      var e = Math.max(0, (u - .45) / .55); e = e * e;
      var px = sx + (cx - sx) * e, py = sy + (cy - sy) * e, z = 1 - e;
      box(x, col[k % 4], px, py, Math.max(1, 7 * z), Math.max(1, 5 * z));
      if (z > .8) box(x, K, px + 3, py + 1, 1, 3), box(x, K, px + 4, py + 2, 1, 1);
    }
    head.forEach(function (p) {
      var X = p[0] * ca + p[2] * sa, Z = -p[0] * sa + p[2] * ca;
      if (Z < -.25) return;
      box(x, Z > .15 ? col[p[3]] : V, cx + X * R, cy - p[1] * R, 1, 1);
    });
  }
  // FINVISTA: bars move; anything over the dashed limit raises an alert
  function fin(x, w, h, t) {
    box(x, '#0a5f47', 0, 0, w, h);
    var lim = Math.round(h * .36), n = Math.floor((w - 8) / 9);
    for (var y = 8; y < h; y += 8) box(x, '#0c6f53', 0, y, w, 1);
    for (var i = 0; i < n; i++) {
      var v = .42 + .24 * Math.sin(i * .7 + t * .6) + .16 * Math.sin(i * 1.9 - t * .35), bh = v * (h - 8), top = h - 4 - bh;
      box(x, '#063f30', 5 + i * 9 + 1, top + 1, 6, bh); box(x, G, 5 + i * 9, top, 6, bh);
      if (top < lim) { box(x, P, 5 + i * 9, top, 6, lim - top); if (Math.floor(t * 3) % 2 || !t) { box(x, M, 7 + i * 9, top - 7, 2, 3); box(x, M, 7 + i * 9, top - 3, 2, 1); } }
    }
    for (i = 0; i < w; i += 6) box(x, M, i, lim, 3, 1);
  }
  // Dose Doctor: a code-like tile pattern is scanned and a patient slip fills in
  function doc(x, w, h, t) {
    box(x, '#2450d8', 0, 0, w, h);
    var n = 17, c = Math.max(2, Math.floor((h - 10) / n)), S = n * c, ox = Math.round(w * .26 - S / 2), oy = Math.round((h - S) / 2), ph = t ? (t * .28) % 1 : .8, sc = Math.min(1, ph * 1.7);
    box(x, W, ox - 3, oy - 3, S + 6, S + 6);
    for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) {
      var fx = i < 6 ? i : i > 10 ? n - 1 - i : -1, fy = j < 6 ? j : j > 10 ? n - 1 - j : -1, on;
      if (fx >= 0 && fy >= 0 && !(i > 10 && j > 10)) on = fx < 5 && fy < 5 && (fx === 0 || fy === 0 || fx === 4 || fy === 4 || fx === 2 && fy === 2); else on = rnd(i * 31 + j * 7) > .5;
      if (on) box(x, j / n < sc ? K : '#b9a7dd', ox + i * c, oy + j * c, c, c);
    }
    if (sc < 1) box(x, P, ox - 6, oy + sc * S, S + 12, 1);
    var px = Math.round(w * .5), pw = Math.round(w * .42);
    box(x, K, px + 2, oy, pw, S + 3); box(x, W, px, oy - 3, pw, S + 4); box(x, G, px, oy - 3, pw, 7);
    box(x, P, px + 5, oy + 9, 3, 9); box(x, P, px + 2, oy + 12, 9, 3);
    for (i = 0; i < 5; i++) { var q = Math.max(0, Math.min(1, sc * 7 - i)); box(x, i % 2 ? '#b9a7dd' : K, px + (i < 2 ? 15 : 4), oy + 9 + i * 6 + (i > 1 ? 2 : 0), q * (pw - (i < 2 ? 21 : 10) - (i * 13 % 17)), 2); }
  }
  // DoseDost: a week of pill boxes, ticked off morning, noon and night
  function dost(x, w, h, t) {
    box(x, '#8f1450', 0, 0, w, h);
    var cw = Math.floor((w - 24) / 7), ch = Math.floor((h - 8) / 3), done = t ? Math.floor(t * 2.2) % 27 : 12, c = [M, W, B];
    box(x, M, 7, ch * .5 + 1, 6, 6); box(x, M, 9, ch * .5 - 1, 2, 10); box(x, M, 5, ch * .5 + 3, 10, 2);
    box(x, '#ff7a45', 5, ch * 1.5 + 4, 10, 2); box(x, '#ff7a45', 7, ch * 1.5 + 1, 6, 3);
    box(x, W, 7, ch * 2.5, 4, 1); box(x, W, 6, ch * 2.5 + 1, 3, 1); box(x, W, 5, ch * 2.5 + 2, 3, 4); box(x, W, 6, ch * 2.5 + 6, 3, 1); box(x, W, 7, ch * 2.5 + 7, 5, 1); box(x, W, 11, ch * 2.5 + 5, 2, 2);
    for (var i = 0; i < 21; i++) {
      var d = Math.floor(i / 3), s = i % 3, X = 20 + d * cw, Y = 4 + s * ch;
      box(x, i < done ? '#6b0d3b' : '#b8276c', X, Y, cw - 2, ch - 2);
      var mx = X + (cw - 2) / 2, my = Y + (ch - 2) / 2;
      if (i < done) { x.fillStyle = G; for (var k = 0; k < 7; k++) x.fillRect(Math.round(mx - 4 + k), Math.round(my + (k < 3 ? k - 1 : 3 - k)), 1, 2); }
      else { box(x, K, mx - 4, my - 2, 9, 6); box(x, c[s], mx - 5, my - 3, 5, 6); box(x, P, mx, my - 3, 4, 6); }
    }
  }
  var S = { 'alter-ego': alter, finvista: fin, 'dose-doctor': doc, dosedost: dost }, still = matchMedia('(prefers-reduced-motion: reduce)');
  var all = [].slice.call(document.querySelectorAll('.art')), last = 0;
  function draw(c, t) {
    var w = Math.max(80, Math.ceil(c.clientWidth / 3)), h = Math.max(30, Math.round(c.clientHeight / 3));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    S[c.dataset.art](c.getContext('2d'), w, h, t);
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (now - last < 50) return; last = now;
    all.forEach(function (c) {
      if (!c.offsetParent) return;
      if (still.matches) { if (c._w !== c.clientWidth) { c._w = c.clientWidth; draw(c, 0); } }
      else draw(c, now / 1000);
    });
  }
  requestAnimationFrame(loop);
})();
