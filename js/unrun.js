/* Unrun: a small reverse-coding puzzle. Find the steps that turn the first row into the last. */
(function () {
  var OPS = [
    ['Reverse', function (a) { return a.slice().reverse(); }],
    ['Sort up', function (a) { return a.slice().sort(function (x, y) { return x - y; }); }],
    ['Double all', function (a) { return a.map(function (v) { return v * 2; }); }],
    ['Add 1 to all', function (a) { return a.map(function (v) { return v + 1; }); }],
    ['Drop first', function (a) { return a.slice(1); }],
    ['Swap ends', function (a) { var b = a.slice(), n = b.length - 1, t = b[0]; b[0] = b[n]; b[n] = t; return b; }]
  ];
  var root = document.getElementById('ugame'); if (!root) return;
  var level = 1, start, goal, len, prog = [], solved = false;
  function run(a, p) { return p.reduce(function (v, o) { return OPS[o][1](v); }, a); }
  function shortest(a, g, max) {
    var seen = {}, q = [a]; seen[a] = 1;
    for (var d = 1; d <= max; d++) {
      var nx = [];
      for (var i = 0; i < q.length; i++) for (var o = 0; o < OPS.length; o++) {
        var r = OPS[o][1](q[i]), k = '' + r;
        if (r.length < 2 || seen[k]) continue; seen[k] = 1; if (k === g) return d; nx.push(r);
      }
      q = nx;
    }
    return 99;
  }
  function make() {
    len = Math.min(4, 1 + Math.ceil(level / 2)); prog = []; solved = false;
    for (var tries = 0; tries < 400; tries++) {
      var pool = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(function () { return Math.random() - .5; });
      start = pool.slice(0, 5);
      var p = []; for (var i = 0; i < len; i++) p.push(Math.floor(Math.random() * OPS.length));
      if (p.filter(function (o) { return o === 4; }).length > 1) continue;
      goal = run(start, p);
      if ('' + goal !== '' + start && shortest(start, '' + goal, len) === len) break;
    }
  }
  function el(t, c, txt) { var e = document.createElement(t); if (c) e.className = c; if (txt !== undefined) e.textContent = txt; return e; }
  function row(label, a, cls) {
    var r = el('div', 'urow ' + (cls || '')); r.appendChild(el('span', 'ulab', label));
    var c = el('span', 'cells'); a.forEach(function (v) { c.appendChild(el('b', '', v)); }); r.appendChild(c); return r;
  }
  function render(focus) {
    root.textContent = '';
    root.appendChild(el('p', 'ulevel', 'Puzzle ' + level + ': ' + len + ' steps'));
    var t = el('div', 'tape'); t.appendChild(row('Start', start));
    var v = start;
    for (var i = 0; i < len; i++) {
      if (i < prog.length) { v = OPS[prog[i]][1](v); t.appendChild(row(OPS[prog[i]][0], v, 'step')); }
      else t.appendChild(row('Step ' + (i + 1), [], 'step empty'));
    }
    t.appendChild(row('Goal', goal, 'goal')); root.appendChild(t);
    solved = prog.length > 0 && '' + v === '' + goal;
    var full = prog.length >= len;
    var say = el('p', 'usay', solved ? 'Solved. That is exactly what it did.' : full ? 'Not quite. Undo a step and try another.' : ''); say.setAttribute('role', 'status'); root.appendChild(say);
    if (!solved) {
      var o = el('div', 'uops');
      OPS.forEach(function (op, k) { var b = el('button', 'btn alt', op[0]); b.type = 'button'; b.disabled = full; b.onclick = function () { prog.push(k); render('op' + k); }; b.dataset.f = 'op' + k; o.appendChild(b); });
      root.appendChild(o);
    }
    var a = el('p', 'acts');
    function act(txt, f, key, alt, dis) { var b = el('button', 'btn' + (alt ? ' alt' : ''), txt); b.type = 'button'; b.dataset.f = key; b.disabled = !!dis; b.onclick = f; a.appendChild(b); }
    if (solved) act('Next puzzle', function () { level++; make(); render('op0'); }, 'next');
    else { act('Undo', function () { prog.pop(); render('undo'); }, 'undo', 0, !prog.length); act('Different puzzle', function () { make(); render('skip'); }, 'skip', 1); }
    root.appendChild(a);
    if (focus) { var f = root.querySelector('[data-f="' + (solved ? 'next' : focus) + '"]'); if (!f || f.disabled) f = root.querySelector('[data-f=undo]:not(:disabled),[data-f=op0]'); if (f) f.focus({ preventScroll: true }); }
  }
  make(); render();
})();
