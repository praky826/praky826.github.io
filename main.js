(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';

  /* ---- Things that need no library ---- */
  var overlay = document.getElementById('overlay');
  var gridBtns = document.querySelectorAll('[data-grid]');
  function toggleGrid() {
    var on = overlay.hidden;
    overlay.hidden = !on;
    gridBtns.forEach(function (b) {
      b.setAttribute('aria-pressed', on);
      b.textContent = on ? 'Hide grid' : 'Show grid';
    });
  }
  gridBtns.forEach(function (b) { b.hidden = false; b.addEventListener('click', toggleGrid); });

  var copy = document.getElementById('copy');
  if (navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', function () {
      navigator.clipboard.writeText('prakyath238@gmail.com').then(function () {
        copy.textContent = 'Copied';
        document.getElementById('copy-status').textContent = 'Email address copied';
        setTimeout(function () { copy.textContent = 'Copy address'; }, 2000);
      }, function () { copy.textContent = 'Could not copy'; });
    });
  }

  // Mark the section being read in the header
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var a = document.querySelector('.bar nav a[href="#' + e.target.id + '"]');
        if (!a) return;
        if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }, { rootMargin: '-50% 0px -50% 0px' });
    document.querySelectorAll('main > section').forEach(function (s) { io.observe(s); });
  }

  /* ---- Figures ---- */
  if (!window.gsap || !window.ScrollTrigger || !window.Figures) return; // static SVGs stay in place
  gsap.registerPlugin(ScrollTrigger);
  var F = window.Figures;

  function attrs(m) { return { x: m.x, y: m.y, width: m.w, height: m.h, rx: m.r, fill: m.f }; }

  function Plate(host, bgEl, start) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 1200 1200');
    svg.setAttribute('aria-hidden', 'true');
    this.rects = start.map(function (m) {
      var r = document.createElementNS(NS, 'rect'), a = attrs(m);
      for (var k in a) r.setAttribute(k, a[k]);
      svg.appendChild(r);
      return r;
    });
    host.appendChild(svg);
    this.bg = bgEl;
    this.current = -1;
  }
  Plate.prototype.show = function (i) {
    if (i === this.current) return;
    this.current = i;
    var fig = F.list[i];
    gsap.killTweensOf(this.rects);
    gsap.killTweensOf(this.bg);
    if (reduce) {
      this.rects.forEach(function (r, n) { gsap.set(r, { attr: attrs(fig.modules[n]) }); });
      gsap.set(this.bg, { backgroundColor: fig.bg });
      return;
    }
    gsap.to(this.bg, { backgroundColor: fig.bg, duration: 0.7, ease: 'power2.inOut' });
    this.rects.forEach(function (r, n) {
      gsap.to(r, {
        attr: attrs(fig.modules[n]),
        duration: 0.95, ease: 'power3.inOut',
        delay: ((n % 12) + Math.floor(n / 12)) * 0.018
      });
    });
  };

  // Opening tile: press to step through the four arrangements
  var tile = document.getElementById('tile');
  tile.textContent = '';
  var btn = document.createElement('button');
  btn.type = 'button';
  tile.appendChild(btn);
  var tilePlate = new Plate(btn, tile, reduce ? F.list[0].modules : F.field(F.list[0].seed));
  function step(i) {
    tilePlate.show(i);
    btn.setAttribute('aria-label', 'Figure for ' + F.list[i].name + '. Show the next figure');
  }
  step(0);
  btn.addEventListener('click', function () { step((tilePlate.current + 1) % 4); });

  var cases = gsap.utils.toArray('.case');
  var mm = gsap.matchMedia();

  // Wide: one plate is held while the text moves; the modules rearrange per project
  mm.add('(min-width: 1000px)', function () {
    document.documentElement.classList.add('live');
    var stage = document.getElementById('stage');
    var plate = new Plate(stage, stage, F.field(F.list[0].seed));
    cases.forEach(function (c, i) {
      ScrollTrigger.create({
        trigger: c, start: 'top 55%', end: 'bottom 55%',
        onToggle: function (s) { if (s.isActive) plate.show(i); }
      });
    });
    return function () {
      gsap.killTweensOf(plate.rects);
      document.documentElement.classList.remove('live');
      stage.textContent = '';
    };
  });

  // Narrow: each project keeps its own plate, which assembles as it arrives
  mm.add('(max-width: 999px) and (prefers-reduced-motion: no-preference)', function () {
    var made = cases.map(function (c, i) {
      var host = c.querySelector('.plate'), img = host.querySelector('img');
      img.hidden = true;
      var plate = new Plate(host, host, F.field(F.list[i].seed));
      ScrollTrigger.create({ trigger: host, start: 'top 60%', once: true, onEnter: function () { plate.show(i); } });
      return { host: host, img: img, plate: plate };
    });
    return function () {
      made.forEach(function (m) {
        gsap.killTweensOf(m.plate.rects);
        m.host.querySelector('svg').remove();
        m.img.hidden = false;
      });
    };
  });

  /* ---- Quiet motion ---- */
  if (reduce) return;
  gsap.from('.hero .line > span', { yPercent: 12, clipPath: 'inset(0% -5% 100% -5%)', duration: 1.1, ease: 'power4.out', stagger: 0.1, clearProps: 'all' });
  gsap.from('.portrait', { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.1, ease: 'power4.inOut', clearProps: 'clipPath' });

  gsap.utils.toArray('.facts > div, .skill-cols > div').forEach(function (d) {
    gsap.from(d, { '--rule': 0, duration: 1.1, ease: 'power3.inOut', scrollTrigger: { trigger: d, start: 'top 88%', once: true } });
  });
  gsap.from('.mark', {
    scale: 0, duration: 0.5, ease: 'power3.out', stagger: 0.025,
    scrollTrigger: { trigger: '.skills table', start: 'top 70%', once: true }
  });
})();
