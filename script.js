/* Physics name + pile, peelable skills, slap-a-sticker. Everything is readable without this file. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, say = $('#say');
  const calmMQ = matchMedia('(prefers-reduced-motion: reduce)');
  let calm = calmMQ.matches;
  const NS = 'http://www.w3.org/2000/svg';
  const KINDS = ['coin','pill','hello','bot','bolt','lens','lock','flower','heart','term','mega','db','bug','gear','peel'];
  const sticker = kind => {
    const s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use');
    s.setAttribute('viewBox', '0 0 200 200'); s.setAttribute('class', 'stk'); s.setAttribute('aria-hidden', 'true');
    u.setAttribute('href', '#s-' + kind); s.append(u); return s;
  };

  /* motion switch */
  const mb = $('.motion');
  const setMotion = off => {
    calm = off; root.dataset.motion = off ? 'off' : 'on'; mb.setAttribute('aria-pressed', off);
    if (off) { root.style.removeProperty('--ex'); root.style.removeProperty('--ey'); }
  };
  setMotion(calm);
  mb.addEventListener('click', () => setMotion(!calm));
  calmMQ.addEventListener('change', e => setMotion(e.matches));

  /* every doodle watches the pointer */
  let ep = 0;
  addEventListener('pointermove', e => {
    if (calm || ep) return;
    ep = requestAnimationFrame(() => {
      ep = 0;
      if (calm) return;
      root.style.setProperty('--ex', ((e.clientX / innerWidth - .5) * 10).toFixed(1));
      root.style.setProperty('--ey', ((e.clientY / innerHeight - .5) * 10).toFixed(1));
    });
  }, { passive: true });

  /* current nav item + pop-in */
  const links = $$('.nav nav a');
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('section[id]').forEach(s => spy.observe(s));
  const pop = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { pop.unobserve(e.target); if (!calm) e.target.classList.add('popin'); }
  }), { threshold: .15 });
  $$('.pop,.seam').forEach(s => pop.observe(s));

  /* plain dragging (skills and slapped stickers) */
  function drag(el, { start, end } = {}) {
    let x = 0, y = 0, sx, sy, id = null;
    el.addEventListener('pointerdown', e => {
      if (e.button) return;
      id = e.pointerId; sx = e.clientX + scrollX - x; sy = e.clientY + scrollY - y;
      el.setPointerCapture(id); el.classList.add('held'); start && start();
    });
    el.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      x = e.clientX + scrollX - sx; y = e.clientY + scrollY - sy;
      el.style.translate = `${x}px ${y}px`;
    });
    const up = e => { if (e.pointerId !== id) return; id = null; el.classList.remove('held'); end && end(Math.hypot(x, y)); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    return () => { x = y = 0; el.style.translate = ''; };
  }

  /* skills peel off their backing sheet */
  const restick = $('#restick'), resets = [];
  $$('.slot').forEach(slot => {
    const chip = $('.chip', slot), r = parseFloat(slot.style.getPropertyValue('--r')) * Math.PI / 180;
    let x = 0, y = 0, px, py, id = null;               // slot is rotated, so un-rotate the pointer delta
    chip.addEventListener('pointerdown', e => { if (e.button) return; id = e.pointerId; px = e.pageX; py = e.pageY; chip.setPointerCapture(id); chip.classList.add('held'); });
    chip.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const dx = e.pageX - px, dy = e.pageY - py; px = e.pageX; py = e.pageY;
      x += dx * Math.cos(r) + dy * Math.sin(r); y += dy * Math.cos(r) - dx * Math.sin(r);
      chip.style.translate = `${x}px ${y}px`; chip.classList.add('off'); 
    });
    const up = e => {
      if (e.pointerId !== id) return; id = null; chip.classList.remove('held');
      if (Math.hypot(x, y) < 14) { x = y = 0; chip.style.translate = ''; chip.classList.remove('off'); }
      restick.hidden = !$('.chip.off');
    };
    chip.addEventListener('pointerup', up); chip.addEventListener('pointercancel', up);
    resets.push(() => { x = y = 0; chip.style.translate = ''; chip.classList.remove('off'); });
  });
  restick.addEventListener('click', () => { resets.forEach(f => f()); $('#skills h2').scrollIntoView({ block: 'nearest' }); restick.hidden = true; say.textContent = 'Skill stickers are back on their sheets.'; });

  /* slap a sticker anywhere */
  const slap = $('#slap'), peelAll = $('#peelall'), roll = $('use', slap);
  let next = 7, slapped = [], pull = null, pulled = false;
  const advance = () => { next = (next + 4) % KINDS.length; roll.setAttribute('href', '#s-' + KINDS[next]); };
  function place(px, py) {
    const s = sticker(KINDS[next]), w = innerWidth < 700 ? 92 : 140 + Math.random() * 40;
    s.classList.add('slapped'); s.style.setProperty('--w', w + 'px'); s.style.setProperty('--r', (Math.random() * 40 - 20) + 'deg');
    const move = (X, Y) => {
      s.style.left = Math.max(4, Math.min(root.clientWidth - w - 4, X - w / 2)) + 'px';
      s.style.top = Math.max(72, Math.min(document.body.offsetHeight - w - 4, Y - w / 2)) + 'px';
    };
    move(px, py); document.body.append(s); drag(s);
    s.addEventListener('dblclick', () => { s.remove(); slapped = slapped.filter(o => o !== s); peelAll.hidden = !slapped.length; });
    slapped.push(s); if (slapped.length > 40) slapped.shift().remove();
    peelAll.hidden = false; advance();
    return { s, move };
  }
  const land = s => { if (!calm) s.classList.add('land'); };
  slap.addEventListener('pointerdown', e => { if (!e.button) { pull = { id: e.pointerId, x: e.clientX, y: e.clientY }; pulled = false; slap.setPointerCapture(e.pointerId); } });
  slap.addEventListener('pointermove', e => {
    if (!pull || e.pointerId !== pull.id) return;
    if (!pull.st && Math.hypot(e.clientX - pull.x, e.clientY - pull.y) > 8) { pull.st = place(e.pageX, e.pageY); pulled = true; }
    if (pull.st) pull.st.move(e.pageX, e.pageY);
  });
  const drop = () => { if (pull && pull.st) land(pull.st.s); pull = null; };
  slap.addEventListener('pointerup', drop); slap.addEventListener('pointercancel', drop);
  slap.addEventListener('click', () => {
    if (pulled) { pulled = false; return; }
    const { s } = place(innerWidth * (Math.random() < .5 ? Math.random() * .07 : .86 + Math.random() * .07), scrollY + innerHeight * (.2 + Math.random() * .6)); land(s);
    say.textContent = 'Sticker added to the page.';
  });
  peelAll.addEventListener('click', () => { slapped.forEach(s => s.remove()); slapped = []; slap.focus({ preventScroll: true }); peelAll.hidden = true; say.textContent = 'All stickers peeled off.'; });

  /* phones: tuck the roll away while reading down the page */
  let py = scrollY;
  addEventListener('scroll', () => { const d = scrollY - py; if (Math.abs(d) < 8) return; $('.roll').classList.toggle('tuck', d > 0 && scrollY > 120 && scrollY + innerHeight < document.body.offsetHeight - 40); py = scrollY; }, { passive: true });

  /* copy email */
  const copy = $('#copy');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('prakyath238@gmail.com'); copy.textContent = 'Copied'; say.textContent = 'Email address copied.'; }
    catch { copy.textContent = 'Select it'; getSelection().selectAllChildren($('.mail a')); }
    setTimeout(() => copy.textContent = 'Copy', 1800);
  });

  /* ---------- hero physics ---------- */
  const hero = $('.hero'), pile = $('.pile'), ctrl = $('.ctrl');
  if (!window.Matter) { ctrl.hidden = true; return; }
  const { Engine, Bodies, Body, Composite, Constraint, Sleeping } = Matter;
  const SOLID = 1, LOOSE = 2, HOME = 4;
  let engine, items = [], letters = [], grab = null, raf = 0, last = 0, acc = 0, seen = true, W = 0, H = 0;

  const draw = o => { const { x, y } = o.body.position; o.el.style.transform = `translate(${x - o.ox}px,${y - o.oy}px) rotate(${o.body.angle}rad)`; };
  const all = () => items.concat(letters);
  const wake = () => { all().forEach(o => Sleeping.set(o.body, false)); start(); };

  function build() {
    cancelAnimationFrame(raf); raf = 0; grab = null; pile.textContent = '';
    letters.forEach(l => l.el.style.transform = '');
    $('#tidy').hidden = true; W = hero.clientWidth; H = hero.clientHeight; const small = innerWidth <= 900;
    engine = Engine.create({ enableSleeping: true }); engine.gravity.y = 1.15;
    const st = (b) => { b.collisionFilter = { category: SOLID, mask: LOOSE, group: 0 }; Composite.add(engine.world, b); };
    const fixed = { isStatic: true, friction: .5 };
    st(Bodies.rectangle(W / 2, H + 97, W * 3, 200, fixed));
    st(Bodies.rectangle(-100, H / 2, 200, H * 8, fixed)); st(Bodies.rectangle(W + 100, H / 2, 200, H * 8, fixed));
    if (!small) {
      const c = $('.card'), m = $('.me');
      st(Bodies.rectangle(c.offsetLeft + c.offsetWidth / 2, c.offsetTop + c.offsetHeight / 2, c.offsetWidth, c.offsetHeight, fixed));
      const mx = m.offsetLeft, my = m.offsetTop, mw = m.offsetWidth, mh = m.offsetHeight;
      st(Bodies.circle(mx + mw * .5, my + mh * .27, mw * .28, fixed));
      st(Bodies.rectangle(mx + mw * .5, my + mh * .82, mw * .96, mh * .42, { ...fixed, chamfer: { radius: mh * .12 } }));
    }
    const S = small ? 74 : Math.min(132, Math.max(104, W * .083)), n = small ? 11 : 15;
    items = KINDS.slice(0, n).map((k, i) => {
      const el = sticker(k), size = S * (.94 + (i * 37 % 10) / 60); el.style.width = size + 'px'; pile.append(el);
      const x = small ? W * (.12 + .76 * ((i * .37) % 1)) : W * (.06 + .62 * ((i * .381) % 1)), y = -90 - i * S * .8;
      const o = { restitution: .35, friction: .5, density: .0012, angle: (i % 7 - 3) * .18 };
      const b = k === 'hello' || k === 'term' ? Bodies.rectangle(x, y, size * .9, size * .74, { ...o, chamfer: { radius: 12 } })
        : k === 'pill' || k === 'peel' ? Bodies.rectangle(x, y, size * .84, size * .66, { ...o, chamfer: { radius: size * .28 } })
        : Bodies.circle(x, y, size * .44, o);
      b.collisionFilter = { category: LOOSE, mask: SOLID | LOOSE, group: 0 };
      Composite.add(engine.world, b); return { el, body: b, ox: size / 2, oy: size / 2 };
    });
    letters = $$('.L').map(el => {
      const w = el.offsetWidth, h = el.offsetHeight, hx = el.offsetLeft + w / 2, hy = el.offsetTop + h / 2, ha = parseFloat(el.style.getPropertyValue('--r')) * Math.PI / 180;
      const b = Bodies.rectangle(hx, hy, w * .96, h * .74, { angle: ha, restitution: .3, friction: .5, density: .0012, chamfer: { radius: w * .16 } });
      Body.setStatic(b, true); b.collisionFilter = { category: HOME, mask: 0, group: 0 };
      Composite.add(engine.world, b); return { el, body: b, ox: hx, oy: hy, hx, hy, ha, letter: true, home: true };
    });
    if (calm) for (let i = 0; i < 1100; i++) Engine.update(engine, 1000 / 60);
    all().forEach(draw); start();
  }

  function tick(t) {
    raf = 0; if (!seen) return;
    acc += Math.min(50, t - (last || t)); last = t;
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      for (const o of all()) {
        if (o.back) {
          const p = o.body.position, k = calm ? 1 : .16, a = Math.atan2(Math.sin(o.ha - o.body.angle), Math.cos(o.ha - o.body.angle));
          Body.setPosition(o.body, { x: p.x + (o.hx - p.x) * k, y: p.y + (o.hy - p.y) * k }); Body.setAngle(o.body, o.body.angle + a * k);
          if (Math.hypot(o.hx - p.x, o.hy - p.y) < .6) { Body.setPosition(o.body, { x: o.hx, y: o.hy }); Body.setAngle(o.body, o.ha); o.back = false; o.home = true; }
        } else if (o.body.speed > 42) Body.setVelocity(o.body, { x: o.body.velocity.x * 42 / o.body.speed, y: o.body.velocity.y * 42 / o.body.speed });
      }
      Engine.update(engine, 1000 / 60);
    }
    all().forEach(draw);
    if (grab || all().some(o => o.back || (!o.body.isStatic && !o.body.isSleeping))) raf = requestAnimationFrame(tick);
  }
  function start() { if (!raf && seen) { last = 0; raf = requestAnimationFrame(tick); } }

  const at = e => { const r = hero.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const loosen = o => { if (!o.letter || !o.home && !o.back) return; o.home = o.back = false; $('#tidy').hidden = false; Body.setStatic(o.body, false); o.body.collisionFilter = { category: LOOSE, mask: SOLID | LOOSE, group: 0 }; };
  hero.addEventListener('pointerdown', e => {
    if (e.button || grab) return;
    const el = e.target.closest('.L,.pile .stk'), o = el && all().find(i => i.el === el); if (!o) return;
    e.preventDefault(); loosen(o); wake();
    const p = at(e), b = o.body;
    const c = Constraint.create({ pointA: p, bodyB: b, pointB: { x: p.x - b.position.x, y: p.y - b.position.y }, length: 0, stiffness: .18, damping: .12 });
    Composite.add(engine.world, c); grab = { o, c, id: e.pointerId }; el.classList.add('held'); hero.setPointerCapture(e.pointerId); start();
  });
  hero.addEventListener('pointermove', e => { if (grab && e.pointerId === grab.id) { const p = at(e); grab.c.pointA = { x: Math.max(8, Math.min(W - 8, p.x)), y: Math.min(H - 12, p.y) }; } });
  const release = e => { if (!grab || e.pointerId !== grab.id) return; Composite.remove(engine.world, grab.c); grab.o.el.classList.remove('held'); grab = null; wake(); };
  hero.addEventListener('pointerup', release); hero.addEventListener('pointercancel', release);

  $('#shake').addEventListener('click', () => {
    all().forEach(o => { if (o.home || o.back) return; Sleeping.set(o.body, false); const f = calm ? .35 : 1; Body.setVelocity(o.body, { x: (Math.random() * 22 - 11) * f, y: -(11 + Math.random() * 13) * f }); Body.setAngularVelocity(o.body, (Math.random() - .5) * .3 * f); });
    start();
  });
  $('#tidy').addEventListener('click', () => {
    letters.forEach(l => { if (l.home) return; l.back = true; l.body.collisionFilter = { category: HOME, mask: 0, group: 0 }; Sleeping.set(l.body, false); Body.setStatic(l.body, true); });
    if (document.activeElement === $('#tidy')) $('#shake').focus(); $('#tidy').hidden = true; wake(); say.textContent = 'Name put back together.';
  });

  new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen) start(); }).observe(hero);
  let rt, lw = innerWidth;
  addEventListener('resize', () => { if (innerWidth === lw && Math.abs(hero.clientHeight - H) < 4) return; lw = innerWidth; clearTimeout(rt); rt = setTimeout(build, 200); });
  const img = $('.me');
  Promise.all([document.fonts ? document.fonts.ready : 0, img.complete ? 0 : new Promise(r => img.onload = img.onerror = r)]).then(build);
})();
