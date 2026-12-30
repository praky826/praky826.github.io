/* Window manager, handheld shell, wallpaper, boot and the little settings. */
(function () {
  var root = document.documentElement, $ = function (s, e) { return (e || document).querySelector(s); }, $$ = function (s, e) { return [].slice.call((e || document).querySelectorAll(s)); };
  var OS = root.classList.contains('os'), still = matchMedia('(prefers-reduced-motion: reduce)'), handQ = matchMedia('(max-width: 899px), (max-height: 559px)');
  var hand = function () { return OS && handQ.matches; };
  function save(k, v) { try { localStorage.setItem('pos-' + k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem('pos-' + k); } catch (e) { return null; } }

  /* ---------- project files and tech filter (works in both shells) ---------- */
  var projs = $$('.proj'), files = $('.files'), filter = $('.filter'), current = 'alter-ego';
  projs.forEach(function (p) {
    var b = document.createElement('button'); b.type = 'button'; b.dataset.file = p.dataset.proj;
    b.appendChild(iconEl(p.dataset.proj));
    var s = document.createElement('span'); s.textContent = $('h3', p).textContent; b.appendChild(s);
    b.onclick = function () { if (b.classList.contains('dim')) by(null); show(p.dataset.proj); }; files.appendChild(b);
  });
  function show(id) {
    current = id;
    projs.forEach(function (p) { p.classList.toggle('on', p.dataset.proj === id); });
    $$('button', files).forEach(function (b) { b.setAttribute('aria-current', b.dataset.file === id ? 'true' : 'false'); });
    if (OS) $('#projects .viewer').scrollTop = 0, $('#projects .body').scrollTop = 0;
  }
  function by(tech) {
    var hits = tech ? projs.filter(function (p) { return p.dataset.tech.split('|').indexOf(tech) > -1; }) : [];
    $$('button', files).forEach(function (b) { b.classList.toggle('dim', !!tech && !hits.some(function (p) { return p.dataset.proj === b.dataset.file; })); });
    $$('.proj .chip').forEach(function (c) { c.classList.toggle('lit', c.dataset.tech === tech); c.setAttribute('aria-pressed', c.dataset.tech === tech); });
    filter.hidden = !tech; filter.textContent = '';
    if (!tech) return;
    filter.appendChild(document.createTextNode(tech + ' is used in ' + hits.length + ' of ' + projs.length + ' projects '));
    var x = document.createElement('button'); x.type = 'button'; x.textContent = 'Clear'; x.onclick = function () { by(null); $('button[aria-current=true]', files).focus(); }; filter.appendChild(x);
    if (hits.length && !hits.some(function (p) { return p.dataset.proj === current; })) show(hits[0].dataset.proj);
  }
  var tech = null;
  document.addEventListener('click', function (e) {
    var c = e.target.closest('button.chip'); if (!c) return;
    var inProj = !!c.closest('.proj'), t = c.dataset.tech;
    tech = inProj && !filter.hidden && tech === t ? null : t;
    if (!OS) { var p = projs.filter(function (q) { return q.dataset.tech.split('|').indexOf(t) > -1; })[0]; if (!inProj && p) p.scrollIntoView(); return; }
    by(tech); if (!inProj) open('projects', c);
  });
  show(current);

  /* ---------- portrait ---------- */
  $('#phototoggle').onclick = function () {
    var on = $('.portrait').classList.toggle('colour'); this.setAttribute('aria-pressed', on);
  };
  if (!OS) return;

  $$('canvas[data-icon]').forEach(function (c) { drawIcon(c, c.dataset.icon); });

  /* ---------- windows ---------- */
  var desk = $('#desktop'), wins = $$('.win'), apps = {}, order = ['projects', 'about', 'skills', 'contact', 'kolam', 'unrun', 'display'], z = 10, active = null;
  var SIZE = { welcome: [872, 558], projects: [820, 590], about: [600, 600], skills: [560, 600], contact: [620, 640], kolam: [500, 700], unrun: [480, 620], display: [440, 440] };
  function area() { return { w: desk.clientWidth, h: desk.clientHeight }; }

  wins.forEach(function (w) {
    var id = w.id, bar = $('.bar', w), h = $('h2', bar);
    apps[id] = { el: w, title: w.dataset.title, open: false, from: null };
    w.tabIndex = -1;
    bar.insertBefore(iconEl(id), h);
    var ctl = document.createElement('div'); ctl.className = 'ctl';
    [['min', 'Put away'], ['max', 'Fill the screen'], ['x', 'Close']].forEach(function (k) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'c-' + k[0]; b.setAttribute('aria-label', k[1] + ': ' + w.dataset.title); b.title = k[1];
      b.onclick = function (e) { e.stopPropagation(); k[0] === 'x' ? close(id) : k[0] === 'min' ? minimise(id) : maximise(id); }; ctl.appendChild(b);
    });
    bar.appendChild(ctl);
    var g = document.createElement('button'); g.type = 'button'; g.className = 'grip'; g.setAttribute('aria-label', 'Move ' + w.dataset.title + ' with arrow keys, resize with Shift and arrow keys'); w.appendChild(g);
    g.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key]; if (!d) return; e.preventDefault();
      var r = box(w); e.shiftKey ? place(w, r.x, r.y, r.w + d[0], r.h + d[1]) : place(w, r.x + d[0], r.y + d[1], r.w, r.h);
    });
    drag(bar, w, false); drag(g, w, true);
    bar.addEventListener('dblclick', function (e) { if (!e.target.closest('.ctl')) maximise(id); });
    w.addEventListener('pointerdown', function () { front(id); });
    w.addEventListener('focusin', function () { if (active !== id && !hand()) front(id); });
  });
  function box(w) { return { x: w.offsetLeft, y: w.offsetTop, w: w.offsetWidth, h: w.offsetHeight }; }
  function place(w, x, y, ww, hh) {
    var a = area();
    ww = Math.max(320, Math.min(ww, a.w)); hh = Math.max(220, Math.min(hh, a.h));
    x = Math.max(80 - ww, Math.min(x, a.w - 140)); y = Math.max(0, Math.min(y, a.h - 44));
    w.classList.remove('max'); w.style.cssText += ';left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px;width:' + Math.round(ww) + 'px;height:' + Math.round(hh) + 'px';
  }
  function drag(handle, w, size) {
    handle.addEventListener('pointerdown', function (e) {
      if (hand() || e.button || e.target.closest('.ctl')) return;
      var r = box(w), sx = e.clientX, sy = e.clientY, moved = false; front(w.id);
      handle.setPointerCapture(e.pointerId);
      function mv(ev) {
        var dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
        if (!moved && w.classList.contains('max') && !size) { var o = w._r || r, f = (sx - r.x) / r.w; r = { x: sx - o.w * f, y: 0, w: o.w, h: o.h }; }
        moved = true; w.classList.add('drag');
        size ? place(w, r.x, r.y, r.w + dx, r.h + dy) : place(w, r.x + dx, r.y + dy, r.w, r.h);
      }
      function up() { w.classList.remove('drag'); handle.removeEventListener('pointermove', mv); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); }
      handle.addEventListener('pointermove', mv); handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
    });
  }
  function front(id) {
    if (active === id && apps[id].el.classList.contains('top')) return;
    active = id; wins.forEach(function (w) { w.classList.toggle('top', w.id === id); });
    if (id) { apps[id].el.style.zIndex = ++z; if (!hand()) history.replaceState(null, '', id === 'welcome' ? location.pathname + location.search : '#' + id); }
    tasks();
  }
  function open(id, from, quiet) {
    var a = apps[id]; if (!a) return;
    var w = a.el, ar = area(), was = a.open && !a.min;
    if (hand()) {
      if (id === 'welcome') return home();
      wins.forEach(function (o) { if (o.id !== id && o.id !== 'welcome') { apps[o.id].open = false; o.classList.remove('open'); } });
      a.open = true; a.min = false; w.classList.add('open'); root.classList.add('in-app');
      if (location.hash !== '#' + id) history[quiet ? 'replaceState' : 'pushState'](null, '', '#' + id);
      $('.body', w).scrollTop = 0;
    } else if (!w.style.width) {
      var s = SIZE[id], n = Object.keys(apps).filter(function (k) { return apps[k].open; }).length, ww = Math.min(s[0], ar.w - 24), hh = Math.min(s[1], ar.h - 24);
      var left = 132, x = left + ((n * 137) % Math.max(1, ar.w - ww - left - 20)), y = 18 + (n * 46) % Math.max(1, ar.h - hh - 24);
      place(w, Math.max(8, x), Math.max(8, y), ww, hh);
    }
    if (from !== undefined) a.from = from;
    a.open = true; a.min = false; w.classList.add('open'); if (!was) { w.classList.remove('pop'); void w.offsetWidth; w.classList.add('pop'); }
    front(id); deckLabels();
    if (!quiet) w.focus({ preventScroll: true });
    if (id === 'kolam') kdraw();
  }
  function hide(id) {
    apps[id].el.classList.remove('open', 'top');
    var next = wins.filter(function (w) { return apps[w.id].open && !apps[w.id].min; }).sort(function (a, b) { return b.style.zIndex - a.style.zIndex; })[0];
    active = null; history.replaceState(null, '', location.pathname + location.search);
    next ? front(next.id) : tasks();
    var f = apps[id].from; if (f && f.isConnected && f.offsetParent) f.focus({ preventScroll: true }); else if (next) next.focus({ preventScroll: true }); else $('#icons button').focus({ preventScroll: true });
  }
  function close(id) { if (hand()) return home(); apps[id].open = false; hide(id); }
  function minimise(id) { apps[id].min = true; hide(id); }
  function maximise(id) {
    var w = apps[id].el; if (hand()) return;
    if (w.classList.contains('max')) { var r = w._r; place(w, r.x, r.y, r.w, r.h); }
    else { w._r = box(w); var a = area(); place(w, 0, 0, a.w, a.h); w.classList.add('max'); }
  }
  function home(pop) {
    var was = active;
    order.forEach(function (id) { apps[id].open = false; apps[id].el.classList.remove('open', 'top'); });
    active = null; root.classList.remove('in-app');
    if (!pop) history.pushState(null, '', location.pathname + location.search);
    deckLabels(); var b = was && $('#icons [data-app="' + was + '"]'); if (b) b.focus({ preventScroll: true });
  }
  function tasks() {
    var t = $('#tasks'), had = t.contains(document.activeElement) && document.activeElement.dataset.app; t.textContent = '';
    wins.forEach(function (w) {
      var a = apps[w.id]; if (!a.open) return;
      var b = document.createElement('button'); b.type = 'button'; b.dataset.app = w.id; b.appendChild(iconEl(w.id));
      var s = document.createElement('span'); s.textContent = a.title; b.appendChild(s);
      b.setAttribute('aria-pressed', active === w.id && !a.min);
      b.onclick = function () { active === w.id && !a.min ? minimise(w.id) : open(w.id); }; t.appendChild(b);
      if (had === w.id) b.focus();
    });
  }

  /* ---------- icons, menu, handheld keys ---------- */
  function launcher(id, cls) {
    var b = document.createElement('button'); b.type = 'button'; b.dataset.app = id; if (cls) b.className = cls; b.appendChild(iconEl(id));
    var s = document.createElement('span'); s.textContent = apps[id].title; b.appendChild(s);
    b.onclick = function () { menu(false); open(id, cls ? $('#menubtn') : b); }; return b;
  }
  ['welcome'].concat(order).forEach(function (id) { $('#icons').appendChild(launcher(id)); $('#menu').appendChild(launcher(id, 'm')); });
  var links = document.createElement('div'); links.className = 'mlinks';
  links.innerHTML = '<a href="https://github.com/praky826" target="_blank" rel="noopener">GitHub</a><a href="https://linkedin.com/in/prakyath-tejsundar-4451573ab" target="_blank" rel="noopener">LinkedIn</a><a href="mailto:prakyath238@gmail.com">Email</a><a href="?plain">Plain page</a>';
  $('#menu').appendChild(links);
  function menu(v) { var m = $('#menu'), b = $('#menubtn'); m.hidden = !v; b.setAttribute('aria-expanded', v); if (v) $('button', m).focus(); }
  $('#menubtn').onclick = function (e) { e.stopPropagation(); menu($('#menu').hidden); };
  document.addEventListener('pointerdown', function (e) { if (!e.target.closest('#menu,#menubtn')) menu(false); });
  document.addEventListener('keydown', function (e) {
    var m = $('#menu');
    if (!m.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault(); var l = $$('button,a', m), i = l.indexOf(document.activeElement); l[(i + (e.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length].focus();
    }
    if (e.key !== 'Escape' || root.classList.contains('booting')) return;
    if (!m.hidden) { menu(false); $('#menubtn').focus(); } else if (active) close(active);
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]'); if (!a) return; var id = a.getAttribute('href').slice(1);
    if (apps[id]) { e.preventDefault(); open(id, a); }
  });
  function near(d) { var i = order.indexOf(active); return i < 0 ? order[d > 0 ? 0 : order.length - 1] : order[(i + d + order.length) % order.length]; }
  function deckLabels() { $('#kprev span').textContent = apps[near(-1)].title; $('#knext span').textContent = apps[near(1)].title; }
  $('#kprev').onclick = function () { open(near(-1)); }; $('#knext').onclick = function () { open(near(1)); }; $('#khome').onclick = function () { if (active) home(); else $('#home').scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' }); };
  addEventListener('popstate', function () { var id = location.hash.slice(1); if (!hand()) { if (apps[id]) open(id); } else if (order.indexOf(id) > -1) open(id, undefined, true); else home(true); });

  /* ---------- clock: the time in Vellore ---------- */
  function tick() {
    var t; try { t = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }); } catch (e) { return; }
    $$('.clock').forEach(function (c) { c.textContent = 'Vellore ' + t; });
  }
  tick(); setInterval(tick, 10000);

  /* ---------- wallpaper ---------- */
  var THEMES = { silk: ['Silk', '#c4185c', '#e9689a', '#ffcf4a'], monsoon: ['Monsoon', '#2b2a86', '#6a74dc', '#ff8f6b'], tank: ['Temple tank', '#0b6b57', '#3fae8c', '#ffcf4a'], dusk: ['Lamp black', '#1d1147', '#5a3f9c', '#ffb70f'] };
  var wall = $('#wall'), wx = wall.getContext('2d'), base = document.createElement('canvas'), PX = 3, CELL = 34, wk, wpts = [], wo = { x: 0, y: 0 }, longest = [], prog = 1, design = null, move = load('move') !== 'off';
  function theme() { return THEMES[root.dataset.theme] || THEMES.silk; }
  function seeded(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function wallSetup(animate) {
    var w = Math.ceil(desk.clientWidth / PX), h = Math.ceil(desk.clientHeight / PX); if (!w || !h) return;
    wall.width = base.width = w; wall.height = base.height = h;
    var cols = Math.ceil(w / CELL) + 1, rows = Math.ceil(h / CELL) + 1; cols += 1 - cols % 2; rows += 1 - rows % 2;
    wk = new Kolam(cols, rows); wo = { x: Math.round((w - (cols - 1) * CELL) / 2), y: Math.round((h - (rows - 1) * CELL) / 2) };
    if (design) {
      var n = design.w;
      for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) { var a = i % n, b = j % n; wk.tie(i, j, 1, a === n - 1 ? 1 : design.H[b * n + a]); wk.tie(i, j, 2, b === n - 1 ? 1 : design.V[b * n + a]); }
    } else wk.shuffle(.66, seeded(4211));
    wallTrace(); prog = animate && !still.matches ? 0 : 1; paint();
  }
  function wallTrace() { wpts = wk.trace().map(function (l) { return Kolam.points(l, CELL, wo.x, wo.y); }); longest = wpts.reduce(function (a, b) { return b.length > a.length ? b : a; }, []); }
  function paint() {
    var c = base.getContext('2d'), t = theme(); c.fillStyle = t[1]; c.fillRect(0, 0, base.width, base.height);
    c.fillStyle = t[3]; wk.dots(c, CELL, wo.x, wo.y, 2); c.fillStyle = t[2];
    wpts.forEach(function (p) { Kolam.plot(c, p, 0, p.length * prog, 1); });
    wx.drawImage(base, 0, 0);
  }
  var lt = 0, head = 0;
  function wloop(now) {
    requestAnimationFrame(wloop);
    if (now - lt < 33 || root.classList.contains('booting') || document.hidden || !wk) return; lt = now;
    if (prog < 1) { prog = Math.min(1, prog + .028); paint(); return; }
    if (!move || still.matches || !longest.length) return;
    head = (head + 1) % longest.length; wx.drawImage(base, 0, 0);
    wx.fillStyle = theme()[3];
    for (var k = 0; k < 22; k++) { var p = longest[(head - k + longest.length * 2) % longest.length], s = k < 2 ? 3 : k < 9 ? 2 : 1; wx.fillRect(Math.round(p[0] - s / 2), Math.round(p[1] - s / 2), s, s); }
  }
  requestAnimationFrame(wloop);
  $('#home').addEventListener('click', wallClick); wall.addEventListener('click', wallClick);
  function wallClick(e) {
    if (hand() || e.target !== wall) return;
    var r = wall.getBoundingClientRect(), n = wk.nearest(((e.clientX - r.left) / PX - wo.x) / CELL, ((e.clientY - r.top) / PX - wo.y) / CELL); if (!n) return;
    wk.tie(n[0], n[1], n[2], wk.tie(n[0], n[1], n[2]) ? 0 : 1); wallTrace(); paint();
  }
  Object.keys(THEMES).forEach(function (k) {
    var l = document.createElement('label'); l.innerHTML = '<input type="radio" name="theme" value="' + k + '"><span><i style="background:' + THEMES[k][1] + ';border-color:' + THEMES[k][2] + '"></i>' + THEMES[k][0] + '</span>';
    var i = $('input', l); i.checked = root.dataset.theme === k; i.onchange = function () { root.dataset.theme = k; save('theme', k); prog = still.matches ? 1 : 0; paint(); kdraw(); }; $('#themes').appendChild(l);
  });
  var km = $('#kmove'); km.checked = move; km.onchange = function () { move = km.checked; save('move', move ? 'on' : 'off'); if (!move) paint(); };

  /* ---------- Kolam app ---------- */
  var kc = $('#kc'), kx = kc.getContext('2d'), K = new Kolam(7, 7), KC = 24, cur = null, KN = 7 * KC;
  function knew() { do { K.shuffle(.62 + Math.random() * .3); } while (K.trace().length < 2); }
  kc.width = kc.height = KN; knew();
  function kdraw(ctx, scale) {
    var c = ctx || kx, t = theme(), l = K.trace(), cols = ['#fff', t[3], t[2], '#7fe0c0', '#ffa98a', '#c9b6ff'];
    c.setTransform(scale || 1, 0, 0, scale || 1, 0, 0);
    c.fillStyle = t[1]; c.fillRect(0, 0, KN, KN); c.fillStyle = t[3]; K.dots(c, KC, KC / 2, KC / 2, 2);
    l.sort(function (a, b) { return b.length - a.length; }).forEach(function (p, i) { c.fillStyle = cols[i % 6]; var q = Kolam.points(p, KC, KC / 2, KC / 2, 1.2); Kolam.plot(c, q, 0, q.length, 2); });
    if (cur && !ctx && document.activeElement === kc && kc.matches(':focus-visible')) { c.strokeStyle = '#fff'; c.strokeRect(KC / 2 + cur[0] * KC / 2 - 5.5, KC / 2 + cur[1] * KC / 2 - 5.5, 11, 11); }
    $('#kinfo').textContent = l.length === 1 ? 'One unbroken loop. Beautiful.' : l.length + ' separate loops';
  }
  function ktoggle(i, j, s) { var v = K.tie(i, j, s) ? 0 : 1; ($('#ksym').checked ? K.mirrors(i, j, s) : [[i, j, s]]).forEach(function (m) { K.tie(m[0], m[1], m[2], v); }); kdraw(); }
  kc.onclick = function (e) { var r = kc.getBoundingClientRect(), n = K.nearest((e.clientX - r.left) / r.width * 7 - .5, (e.clientY - r.top) / r.height * 7 - .5); if (n) ktoggle(n[0], n[1], n[2]); };
  cur = [5, 6]; // half-dot units; one coordinate is always odd
  kc.onkeydown = function (e) {
    var d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) { e.preventDefault(); var x = cur[0] + d[0], y = cur[1] + d[1]; if (d[1]) x += x < 12 ? 1 : -1; if (x >= 0 && x <= 12 && y >= 0 && y <= 12) cur = [x, y]; kdraw(); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cur[0] % 2 ? ktoggle((cur[0] - 1) / 2, cur[1] / 2, 1) : ktoggle(cur[0] / 2, (cur[1] - 1) / 2, 2); }
  };
  kc.onfocus = kc.onblur = function () { kdraw(); };
  $('#knew').onclick = function () { knew(); kdraw(); };
  $('#kwall').onclick = function () { design = K; wallSetup(true); $('#kinfo').textContent = 'Set as your wallpaper.'; };
  $('#ksave').onclick = function () { var c = document.createElement('canvas'); c.width = c.height = KN * 6; kdraw(c.getContext('2d'), 6); var a = document.createElement('a'); a.download = 'kolam.png'; a.href = c.toDataURL(); a.click(); };
  kdraw();

  /* ---------- contact ---------- */
  var said = $('#said');
  $('#post').onsubmit = function (e) {
    e.preventDefault(); var t = $('input[name=topic]:checked').value;
    location.href = 'mailto:prakyath238@gmail.com?subject=' + encodeURIComponent(t === 'Hello' ? 'Hello Prakyath' : t + ': getting in touch') + '&body=' + encodeURIComponent($('#msg').value);
    said.textContent = 'Opening your mail app. If nothing happens, write to prakyath238@gmail.com.';
  };
  $('#copy').onclick = function () {
    var ok = function () { said.textContent = 'Copied prakyath238@gmail.com'; }, no = function () { said.textContent = 'Could not copy. The address is prakyath238@gmail.com'; };
    navigator.clipboard ? navigator.clipboard.writeText('prakyath238@gmail.com').then(ok, no) : no();
  };

  /* ---------- start up ---------- */
  function layout() {
    var a = area();
    if (hand()) { wallSetup(false); return; }
    wins.forEach(function (w) { if (w.style.width) { if (w.classList.contains('max')) { place(w, 0, 0, a.w, a.h); w.classList.add('max'); } else { var s = w.style; place(w, parseInt(s.left), parseInt(s.top), parseInt(s.width), parseInt(s.height)); } } });
    wallSetup(false);
  }
  function arrange() { // first desktop: Projects behind, Welcome in front
    var a = area(), W = Math.min(872, a.w - 150), H = Math.min(558, a.h - 40);
    var x = Math.max(128, Math.round((a.w - W) / 2 - 90 - Math.max(0, a.w - 1440) * .25)), y = Math.max(12, Math.round((a.h - H) * .3));
    if (a.w > 1180) { var pw = 760, ph = Math.min(560, a.h - 60); place(apps.projects.el, Math.min(a.w - pw - 28, x + W - 250), Math.min(a.h - ph - 22, y + 230), pw, ph); open('projects', null, true); }
    place(apps.welcome.el, x, y, W, H); open('welcome', null, true);
  }
  function start(animate) {
    var id = location.hash.slice(1);
    if (hand()) { if (order.indexOf(id) > -1) open(id, undefined, true); else deckLabels(); }
    else { arrange(); if (apps[id]) open(id, null, true); }
    wallSetup(animate);
  }
  var mode = hand(), rt;
  addEventListener('resize', function () {
    clearTimeout(rt); rt = setTimeout(function () {
      if (hand() !== mode) {
        mode = hand(); var keep = active; wins.forEach(function (w) { apps[w.id].open = false; w.classList.remove('open', 'top', 'max'); w.style.cssText = ''; }); active = null; root.classList.remove('in-app');
        if (mode) { if (keep && keep !== 'welcome') open(keep, undefined, true); else deckLabels(); } else { arrange(); if (keep) open(keep, null, true); }
      }
      layout();
    }, 120);
  });

  var boot = $('#boot'), booted = false;
  function finish() {
    if (booted) return; booted = true; root.classList.remove('booting');
    removeEventListener('keydown', finish); try { sessionStorage.setItem('pos-booted', 1); } catch (e) {}
    start(true);
  }
  if (root.classList.contains('booting')) {
    var bc = $('#bootc'), bx = bc.getContext('2d'), bk = new Kolam(5, 5), t0;
    [[1, 1, 1], [1, 1, 2], [2, 0, 2], [0, 2, 1], [1, 2, 1], [2, 1, 2]].forEach(function (m) { bk.mirrors(m[0], m[1], m[2]).forEach(function (e) { bk.tie(e[0], e[1], e[2], 1); }); });
    // only the diamond of thirteen dots takes part
    var inD = function (g) { return Math.abs(g[0] - 2) + Math.abs(g[1] - 2) <= 2; };
    var bl = bk.trace().filter(function (l) { return l.every(inD); }).map(function (l) { return Kolam.points(l, 24, 18, 18, 1.2); });
    requestAnimationFrame(function f(now) {
      if (booted) return; t0 = t0 || now; var t = (now - t0) / 1000;
      bx.clearRect(0, 0, 132, 132); bx.fillStyle = '#ffb70f'; var n = 0;
      for (var j = 0; j < 5; j++) for (var i = 0; i < 5; i++) if (inD([i, j]) && t * 26 > n++) bx.fillRect(17 + i * 24, 17 + j * 24, 3, 3);
      bx.fillStyle = '#fff'; var u = Math.max(0, Math.min(1, (t - .45) / 1.5)); u = u * u * (3 - 2 * u);
      bl.forEach(function (p) { Kolam.plot(bx, p, 0, p.length * u, 2); });
      boot.classList.toggle('named', t > 1.5);
      t > 2.9 ? finish() : requestAnimationFrame(f);
    });
    boot.onclick = finish; addEventListener('keydown', finish);
  } else { booted = true; start(true); }
  $('#reboot').onclick = function () { try { sessionStorage.removeItem('pos-booted'); } catch (e) {} location.href = location.pathname; };
})();
