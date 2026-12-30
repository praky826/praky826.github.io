/* One set of 144 modules, four arrangements.
   Each module is a rect on a 1200 x 1200 field: x, y, w, h, r (corner radius), f (fill).
   Runs in the browser and in Node (tools/export-figures.js writes the static SVGs). */
(function (root) {
  var INK = '#101312', PAPER = '#ffffff', GREEN = '#12a150', PALE = '#e4e8e5';
  var N = 144;

  function dot(cx, cy, d, f) { return { x: cx - d / 2, y: cy - d / 2, w: d, h: d, r: d / 2, f: f }; }
  function cell(c, r, f) {
    return { x: c * 100 - 0.6, y: r * 100 - 0.6, w: 101.2, h: 101.2, r: 0, f: f }; // slight overlap hides seams
  }

  // The resting state: an even field of points.
  function field(f) {
    var out = [];
    for (var i = 0; i < N; i++) out.push(dot((i % 12) * 100 + 50, Math.floor(i / 12) * 100 + 50, 16, f));
    return out;
  }

  // ALTER-EGO: points gather into topic clusters; the right half mirrors the left.
  function alterEgo() {
    var groups = [
      { x: 338, y: 372, n: 34, s: 45, d: 68 },
      { x: 408, y: 838, n: 23, s: 41, d: 60 },
      { x: 118, y: 726, n: 10, s: 34, d: 46 },
      { x: 520, y: 1112, n: 5, s: 29, d: 36 }
    ];
    var left = [], right = [];
    groups.forEach(function (g) {
      for (var k = 0; k < g.n; k++) {
        var a = k * 2.39996, rad = g.s * Math.sqrt(k + 0.7);
        var d = g.d * (1 - 0.72 * (k / g.n));
        var x = Math.min(g.x + Math.cos(a) * rad, 600 - d / 2 - 5), y = g.y + Math.sin(a) * rad;
        left.push(dot(x, y, d, INK));
        right.push(dot(1200 - x, y, d, PAPER));
      }
    });
    return left.concat(right);
  }

  // FINVISTA: assets stand above the line, liabilities hang below it; round modules are alerts.
  function finvista() {
    var up = [2, 3, 3, 4, 3, 5, 5, 4, 6, 6, 7, 8], down = [2, 1, 2, 3, 4, 2, 1, 2, 3, 2, 1, 1];
    var out = [];
    for (var r = 0; r < 12; r++) for (var c = 0; c < 12; c++) {
      var h = 7 - r;            // 0 = first module above the line
      if (r < 8 && h < up[c]) out.push(cell(c, r, INK));
      else if (r >= 8 && r - 8 < down[c]) {
        out.push(r - 8 >= 2 ? dot(c * 100 + 50, r * 100 + 50, 88, GREEN) : cell(c, r, GREEN));
      } else out.push(dot(c * 100 + 50, r * 100 + 50, 10, INK));
    }
    return out;
  }

  // Dose Doctor: a code field with three locators; the fourth corner is the patient.
  function doseDoctor() {
    var rest = [
      '.....#......', '.....##.....', '......#.....', '.....#......', '.....##.....',
      '#.##..#.##.#', '.##.#.##.#.#', '.....#......', '......#.....', '.....##.....', '.....#......', '.....##.....'
    ];
    var out = [], last = null;
    function finder(c, r) {
      if (c < 0 || r < 0 || c > 4 || r > 4) return null;
      if (c === 0 || r === 0 || c === 4 || r === 4) return 'ring';
      return c === 2 && r === 2 ? 'core' : 'gap';
    }
    for (var r = 0; r < 12; r++) for (var c = 0; c < 12; c++) {
      if (r === 11 && c === 11) { last = dot(950, 950, 500, GREEN); continue; }
      var k = finder(c, r) || finder(c - 7, r) || finder(c, r - 7);
      if (k === 'ring') out.push(cell(c, r, PAPER));
      else if (k === 'core') out.push({ x: c * 100 - 40, y: r * 100 - 40, w: 180, h: 180, r: 0, f: PAPER });
      else if (k === 'gap') out.push(dot(c * 100 + 50, r * 100 + 50, 0, PAPER));
      else if (c > 6 && r > 6) out.push(dot(950, 950, 60, GREEN));
      else out.push(rest[r][c] === '#' ? dot(c * 100 + 50, r * 100 + 50, 72, PAPER) : dot(c * 100 + 50, r * 100 + 50, 10, PAPER));
    }
    out.push(last);
    return out;
  }

  // DoseDost: seven days, four times a day. The counter sits high once a dose is taken.
  function doseDost() {
    var caps = [], beads = [], spare = [], w = 132, h = 258, gx = (1200 - 7 * w) / 6, gy = (1200 - 4 * h) / 3;
    for (var r = 0; r < 4; r++) for (var c = 0; c < 7; c++) {
      var x = c * (w + gx), y = r * (h + gy), taken = c < 4 || (c === 4 && r < 2);
      caps.push({ x: x, y: y, w: w, h: h, r: w / 2, f: INK });
      beads.push(dot(x + w / 2, taken ? y + w / 2 : y + h - w / 2, taken ? 100 : 44, PAPER));
    }
    for (var i = 0; i < N - 56; i++) {
      var p = caps[i % 28];
      spare.push(dot(p.x + p.w / 2, p.y + p.h / 2, 20, INK));
    }
    return spare.concat(caps, beads);
  }

  var api = {
    field: field,
    colors: { ink: INK, paper: PAPER, green: GREEN, pale: PALE },
    list: [
      { id: 'alter-ego', name: 'ALTER-EGO', bg: GREEN, seed: INK, modules: alterEgo() },
      { id: 'finvista', name: 'FINVISTA', bg: PALE, seed: INK, modules: finvista() },
      { id: 'dose-doctor', name: 'Dose Doctor', bg: INK, seed: PAPER, modules: doseDoctor() },
      { id: 'dosedost', name: 'DoseDost', bg: GREEN, seed: INK, modules: doseDost() }
    ]
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Figures = api;
})(this);
