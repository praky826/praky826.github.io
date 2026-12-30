/* Kolam engine. A grid of dots; the "tie" between two neighbouring dots is open
   (two strands cross there) or shut (each strand turns back round its own dot).
   Every drawing is therefore a set of closed loops, which trace() walks. */
(function () {
  var N = [[0, -1], [1, 0], [0, 1], [-1, 0]], TAN = [[1, 0], [0, 1], [-1, 0], [0, -1]];

  function Kolam(w, h) {
    this.w = w; this.h = h;
    this.H = new Uint8Array(w * h); // tie to the right of dot
    this.V = new Uint8Array(w * h); // tie below dot
  }
  Kolam.prototype.tie = function (i, j, s, val) {
    if (s === 3) { i--; s = 1; } else if (s === 0) { j--; s = 2; }
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return 0;
    if (s === 1 && i === this.w - 1 || s === 2 && j === this.h - 1) return 0;
    var A = s === 1 ? this.H : this.V, k = j * this.w + i;
    if (val !== undefined) A[k] = val;
    return A[k];
  };
  /* Same tie mirrored in both axes. */
  Kolam.prototype.mirrors = function (i, j, s) {
    var w = this.w, h = this.h;
    return s === 1
      ? [[i, j, 1], [w - 2 - i, j, 1], [i, h - 1 - j, 1], [w - 2 - i, h - 1 - j, 1]]
      : [[i, j, 2], [w - 1 - i, j, 2], [i, h - 2 - j, 2], [w - 1 - i, h - 2 - j, 2]];
  };
  Kolam.prototype.shuffle = function (p, rnd) {
    rnd = rnd || Math.random;
    for (var j = 0; j < this.h; j++) for (var i = 0; i < this.w; i++) for (var s = 1; s < 3; s++) {
      if (s === 1 && i === this.w - 1 || s === 2 && j === this.h - 1) continue;
      var m = this.mirrors(i, j, s), v = rnd() < p ? 1 : 0, self = this;
      m.forEach(function (e) { self.tie(e[0], e[1], e[2], v); });
    }
    return this;
  };
  Kolam.prototype.trace = function () {
    var seen = new Uint8Array(this.w * this.h * 4), loops = [];
    for (var j = 0; j < this.h; j++) for (var i = 0; i < this.w; i++) for (var q = 0; q < 4; q++) {
      if (seen[(j * this.w + i) * 4 + q]) continue;
      var x = i, y = j, s = q, d = 1, loop = [];
      for (;;) {
        var quad = d === 1 ? s : (s + 3) % 4, k = (y * this.w + x) * 4 + quad;
        if (seen[k]) break;
        seen[k] = 1;
        var t = (s + d + 4) % 4, a = this.tie(x, y, s), b = this.tie(x, y, t);
        loop.push([x, y, s, t, d, a, b]);
        if (b) { x += N[t][0]; y += N[t][1]; s = (t + 2) % 4; d = -d; } else s = t;
      }
      loops.push(loop);
    }
    return loops;
  };
  /* Flatten one loop into points; cell = pixels between dots. */
  Kolam.points = function (loop, cell, ox, oy, step) {
    var pts = [], n = Math.ceil(cell * (step || .9)), r = .33;
    loop.forEach(function (g) {
      var cx = ox + g[0] * cell, cy = oy + g[1] * cell, s = N[g[2]], t = N[g[3]], ts = TAN[g[2]], tt = TAN[g[3]], d = g[4], a = g[5], b = g[6];
      var ra = a ? .5 : r, rb = b ? .5 : r, ha = a ? .17 : .18, hb = b ? .17 : .18;
      var p0 = [s[0] * ra, s[1] * ra], p3 = [t[0] * rb, t[1] * rb];
      var p1 = [p0[0] + (ts[0] * d - (a ? s[0] : 0)) * ha, p0[1] + (ts[1] * d - (a ? s[1] : 0)) * ha];
      var p2 = [p3[0] - (tt[0] * d + (b ? t[0] : 0)) * hb, p3[1] - (tt[1] * d + (b ? t[1] : 0)) * hb];
      for (var k = 0; k < n; k++) {
        var u = k / n, v = 1 - u, A = v * v * v, B = 3 * v * v * u, C = 3 * v * u * u, D = u * u * u;
        pts.push([cx + (A * p0[0] + B * p1[0] + C * p2[0] + D * p3[0]) * cell, cy + (A * p0[1] + B * p1[1] + C * p2[1] + D * p3[1]) * cell]);
      }
    });
    return pts;
  };
  Kolam.plot = function (ctx, pts, from, to, size) {
    var o = size / 2;
    for (var k = from; k < to && k < pts.length; k++) ctx.fillRect(Math.round(pts[k][0] - o), Math.round(pts[k][1] - o), size, size);
  };
  Kolam.prototype.dots = function (ctx, cell, ox, oy, size) {
    for (var j = 0; j < this.h; j++) for (var i = 0; i < this.w; i++)
      ctx.fillRect(Math.round(ox + i * cell - size / 2), Math.round(oy + j * cell - size / 2), size, size);
  };
  /* Nearest tie to a point given in dot units. */
  Kolam.prototype.nearest = function (x, y) {
    var best = null, bd = 9;
    for (var j = Math.floor(y) - 1; j <= y + 1; j++) for (var i = Math.floor(x) - 1; i <= x + 1; i++) for (var s = 1; s < 3; s++) {
      if (i < 0 || j < 0 || i >= this.w || j >= this.h || (s === 1 ? i >= this.w - 1 : j >= this.h - 1)) continue;
      var dx = x - i - (s === 1 ? .5 : 0), dy = y - j - (s === 2 ? .5 : 0), dd = dx * dx + dy * dy;
      if (dd < bd) { bd = dd; best = [i, j, s]; }
    }
    return bd < .3 ? best : null;
  };
  window.Kolam = Kolam;
})();
