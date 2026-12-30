(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const root = document.documentElement, cam = $('#cam'), stage = $('#stage'), spot = $('#spot');
  const leaves = $$('.leaf'), pages = $$('.page'), links = $$('.bar li a');
  const prev = $('#prev'), next = $('#next'), count = $('#count'), guideBtn = $('#guide'), modeBtn = $('#mode');
  const N = leaves.length;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // surface colour and tone for each opening (0 = front cover, N = back cover)
  const TABLE = [['#3d4bff', '#2529b8'], ['#ffb400', '#e07a00'], ['#3a2c80', '#1d1545'], ['#ff8ab5', '#d8457f'], ['#0fb08f', '#067561'], ['#7fc4ff', '#3d6bff'], ['#ffb58f', '#ff5f94'], ['#00a08f', '#04635a'], ['#ffb400', '#ee8500']];
  const alias = { home: 'cover', about: 'origin', skills: 'workshop', projects: 'alter-ego', contact: 'letters' };
  let book = false, cur = 0, guided = false, step = 0, preferScroll = false;
  try { preferScroll = localStorage.getItem('comic-view') === 'scroll'; } catch (e) {}

  const openOf = page => { const n = +page.dataset.n; return Math.floor(n / 2); };
  const livePages = () => pages.filter(p => openOf(p) === cur);
  const panels = () => livePages().flatMap(p => [...p.querySelectorAll(':scope > .p, :scope > .foot, :scope > .ltext, :scope > .ad, :scope > .coupon')]);

  function paint(i) {
    root.style.setProperty('--table', TABLE[i][0]); root.style.setProperty('--tone', TABLE[i][1]);
  }
  function chapter(i) {
    const first = pages.filter(p => p.id && openOf(p) <= i && p.id !== 'back').pop();
    links.forEach(a => {
      const on = a.hash === '#' + first.id;
      if (on && !a.hasAttribute('aria-current')) {
        a.setAttribute('aria-current', 'true');
        const ul = a.closest('ul'); ul.scrollLeft = a.offsetLeft - ul.offsetLeft - ul.clientWidth / 2 + a.offsetWidth / 2;
      } else if (!on) a.removeAttribute('aria-current');
    });
  }
  const label = i => i === 0 ? 'Cover' : i === N ? 'Back cover' : `Pages ${i * 2}–${i * 2 + 1}`;

  function camera() {
    if (!book) return;
    const vw = stage.clientWidth, vh = stage.clientHeight;
    let s, x, y;
    if (guided) {
      const list = panels(); step = Math.max(0, Math.min(step, list.length - 1));
      const el = list[step], pg = el.closest('.page');
      const r = { x: (+pg.dataset.n % 2 ? 660 : 0) + el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
      s = Math.min(vw * .92 / r.w, vh * .92 / r.h, 2.1);
      x = vw / 2 - (r.x + r.w / 2) * s; y = vh / 2 - (r.y + r.h / 2) * s;
      Object.assign(spot.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
    } else {
      s = Math.min((vh - 32) / 880, (vw - 48) / 1320);
      const cx = cur === 0 ? 990 : cur === N ? 330 : 660;
      if (cur === 0) s = Math.min(s, vw * .52 / 660);
      x = (cur === 0 ? vw * .72 : vw / 2) - cx * s; y = (vh - 880 * s) / 2;
    }
    spot.hidden = !guided;
    cam.style.transform = `translate(${x}px,${y}px) scale(${s})`;
    cam.style.setProperty('--sl', cur === 0 ? '660px' : '0px');
    cam.style.setProperty('--sw', cur === 0 || cur === N ? '660px' : '1320px');
  }

  function render(from) {
    leaves.forEach((l, i) => {
      const turned = i < cur, was = l.classList.contains('turned');
      if (turned !== was) {
        const order = from < cur ? i - from : from - 1 - i;
        l.style.transitionDelay = order * 70 + 'ms';
        if (!calm.matches) { l.classList.add('turning'); setTimeout(() => l.classList.remove('turning'), 1000 + order * 70); }

        const settle = () => { l.style.zIndex = l.classList.contains('turned') ? i : N - i; if (!l.classList.contains('turning')) far(); };
        clearTimeout(l._t); l._t = setTimeout(settle, calm.matches ? 0 : 1030 + order * 70);
        l.style.zIndex = 200 - order;                  // turning leaves ride on top, first one highest
      } else if (!l.classList.contains('turning')) { l.style.zIndex = turned ? i : N - i; l.style.transitionDelay = '0ms'; }
      l.classList.remove('far');
      l.classList.toggle('turned', turned);
    });
    pages.forEach(p => { const on = openOf(p) === cur; p.inert = !on; p.classList.toggle('live', on); });
    root.classList.toggle('opened', cur > 0);
    $('#intro').inert = cur > 0;
    paint(cur); chapter(cur);
    count.textContent = label(cur);
    prev.disabled = cur === 0 && !(guided && step > 0); next.disabled = cur === N;
    camera(); far();
  }
  function far() {
    leaves.forEach((l, i) => { if (!l.classList.contains('turning')) l.classList.toggle('far', i !== cur && i !== cur - 1 && i !== cur + 1 && i !== cur - 2); });
  }
  function go(i, atEnd) {
    i = Math.max(0, Math.min(N, i));
    const from = cur; if (i === from) { camera(); return; }
    cur = i; step = atEnd ? 99 : 0;
    render(from);
    const id = pages.find(p => openOf(p) === cur && p.id)?.id;
    history.replaceState(null, '', id ? '#' + id : location.pathname + location.search);
  }
  function move(d) {
    if (!book) return scrollMove(d);
    if (guided) {
      const n = panels().length;
      if (step + d >= 0 && step + d < n) { step += d; camera(); prev.disabled = cur === 0 && step === 0; return; }
    }
    go(cur + d, d < 0);
  }

  // ---- scroll view ----
  function scrollMove(d) {
    const ys = pages.map(p => p.getBoundingClientRect().top);
    const t = d > 0 ? pages.find((p, i) => ys[i] > 40) : pages.filter((p, i) => ys[i] < -40).pop();
    t?.scrollIntoView({ block: 'start' });
  }
  function setGuided(on) { guided = on && book; step = 0; guideBtn.setAttribute('aria-pressed', guided); render(cur); }

  function layout() {
    const can = innerWidth >= 900 && innerHeight >= 520, want = can && !preferScroll;
    root.style.setProperty('--z', Math.min((innerWidth - 80) / 1320, 1.25).toFixed(3));
    modeBtn.hidden = !can; guideBtn.hidden = !want;
    modeBtn.setAttribute('aria-pressed', preferScroll);
    if (want === book && root.classList.contains(book ? 'bookmode' : 'scroll')) { camera(); return; }
    const keep = book ? pages.find(p => openOf(p) === cur && p.id) : null;
    book = want; guided = false; guideBtn.setAttribute('aria-pressed', false);
    root.classList.toggle('bookmode', book); root.classList.toggle('scroll', !book);
    if (book) { scrollTo(0, 0); render(cur); }
    else {
      spot.hidden = true; cam.style.transform = ''; pages.forEach(p => { p.inert = false; }); $('#intro').inert = false;
      leaves.forEach(l => l.classList.remove('far', 'turning'));
      prev.disabled = next.disabled = false; count.textContent = '16 pages';
      if (keep && cur) keep.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }
  const seen = new IntersectionObserver(es => { if (!book) es.forEach(e => e.target.classList.toggle('live', e.isIntersecting)); }, { rootMargin: '-8% 0px -8% 0px' });
  const mid = new IntersectionObserver(es => { if (!book) es.forEach(e => { if (e.isIntersecting) { cur = openOf(e.target); paint(cur); chapter(cur); } }); }, { rootMargin: '-45% 0px -50% 0px' });
  pages.forEach(p => { seen.observe(p); mid.observe(p); });

  // ---- input ----
  function toHash(hash) {
    let id = decodeURIComponent(hash.replace('#', '')); id = alias[id] || id;
    const p = document.getElementById(id);
    if (!p || !p.classList.contains('page')) return false;
    if (book) go(openOf(p)); else p.scrollIntoView({ block: 'start' });
    return true;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && toHash(a.hash)) { e.preventDefault(); if (!book) history.replaceState(null, '', a.hash); return; }
    if (e.target.closest('a,button,label,input,textarea')) return;
    const p = e.target.closest('.p'); if (!p) return;
    if (book && p.closest('.cover')) return go(1);
    if (p.dataset.sfx) pop(p.dataset.sfx, e.clientX, e.clientY);
  });
  function pop(word, x, y) {
    if (calm.matches) return;
    const s = document.createElement('span'); s.className = 'sfx burst'; s.setAttribute('aria-hidden', 'true'); s.textContent = word;
    document.body.append(s); const half = s.offsetWidth / 2 + 10;
    s.style.left = Math.max(half, Math.min(innerWidth - half, x)) + 'px'; s.style.top = Math.max(50, y) + 'px';
    setTimeout(() => s.remove(), 800);
  }
  prev.onclick = () => move(-1); next.onclick = () => move(1);
  guideBtn.onclick = () => setGuided(!guided);
  modeBtn.onclick = () => { preferScroll = !preferScroll; try { localStorage.setItem('comic-view', preferScroll ? 'scroll' : 'book'); } catch (e) {} layout(); };
  addEventListener('keydown', e => {
    if (e.target.closest('input,textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight' || (book && e.key === 'PageDown')) { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowLeft' || (book && e.key === 'PageUp')) { e.preventDefault(); move(-1); }
    else if (book && e.key === 'Home') go(0); else if (book && e.key === 'End') go(N);
    else if (e.key === 'Escape' && guided) setGuided(false);
  });
  // one wheel gesture = one page turn; momentum is ignored until it goes quiet
  let quiet = true, qt;
  addEventListener('wheel', e => {
    if (!book || e.ctrlKey) return;
    clearTimeout(qt); qt = setTimeout(() => { quiet = true; }, 160);
    const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (!quiet || Math.abs(d) < 12) return;
    quiet = false; move(d > 0 ? 1 : -1);
  }, { passive: true });
  let tx = null;
  addEventListener('touchstart', e => { tx = book ? e.touches[0].clientX : null; }, { passive: true });
  addEventListener('touchend', e => { if (tx === null) return; const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 60) move(d < 0 ? 1 : -1); }, { passive: true });

  const ink = $('.inkbtn');
  ink.onclick = () => { const on = $('.photo').classList.toggle('colour'); ink.setAttribute('aria-pressed', on); ink.textContent = on ? 'Back to halftone' : 'See it in full colour'; };
  $('#coupon').addEventListener('submit', e => {
    e.preventDefault(); const f = new FormData(e.target);
    location.href = 'mailto:prakyath238@gmail.com?subject=' + encodeURIComponent(`${f.get('about')} (${f.get('field')})`) +
      '&body=' + encodeURIComponent(`${f.get('message')}\n\n${f.get('name')}`);
  });
  addEventListener('resize', layout); addEventListener('hashchange', () => toHash(location.hash));
  cam.style.transition = 'none'; layout(); if (location.hash) toHash(location.hash);
  requestAnimationFrame(() => requestAnimationFrame(() => { cam.style.transition = ''; }));
})();
