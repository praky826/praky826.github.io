/* Handscroll. No libraries: one shader that lets ink arrive, one that lets water dry. */
(() => {
  const root = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width:900px) and (min-height:540px) and (min-aspect-ratio:1/1)');
  const main = $('#scroll'), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const still = () => root.classList.add('still');          // show every finished painting, no effects

  /* ── moving along the scroll ─────────────────────────────── */
  let goal = 0, at = 0, last = -1, gliding = false;
  const max = () => main.scrollWidth - main.clientWidth;
  const glide = x => { goal = clamp(x, 0, max()); if (calm) { main.scrollLeft = at = goal; } else if (!gliding) { at = main.scrollLeft; gliding = true; wake(); } };
  main.addEventListener('wheel', e => {
    if (!wide.matches || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    const k = e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerWidth : 1;
    glide((gliding ? goal : main.scrollLeft) + e.deltaY * k * 1.25);
  }, { passive: false });
  let tx = 0, ty = 0;                                        // tablets held sideways: an upward swipe unrolls too
  main.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  main.addEventListener('touchmove', e => {
    if (!wide.matches || e.touches.length > 1) return;
    const { clientX: x, clientY: y } = e.touches[0], dx = x - tx, dy = y - ty; tx = x; ty = y;
    if (Math.abs(dy) > Math.abs(dx)) glide((gliding ? goal : main.scrollLeft) - dy * 1.8);
  }, { passive: true });
  main.addEventListener('scroll', () => { if (gliding && Math.abs(main.scrollLeft - last) > 3) gliding = false; wake(); }, { passive: true });
  addEventListener('scroll', () => wake(), { passive: true });
  addEventListener('keydown', e => {
    if (!wide.matches || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === ' ' && e.target.closest('a')) return;
    const w = innerWidth, from = gliding ? goal : main.scrollLeft;
    const to = { ArrowRight: from + 160, ArrowDown: from + 160, ArrowLeft: from - 160, ArrowUp: from - 160, PageDown: from + w * .8, PageUp: from - w * .8, ' ': from + (e.shiftKey ? -.8 : .8) * w, Home: 0, End: max() }[e.key];
    if (to === undefined) return;
    e.preventDefault(); glide(to);
  });
  const xOf = id => { const s = document.getElementById(id), u = main.clientHeight / 100; return s.offsetLeft + ({ contact: 48 * u, home: 0 }[id] || 0); };
  addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const id = a.hash.slice(1); if (!document.getElementById(id)) return;
    if (wide.matches) {
      e.preventDefault(); glide(xOf(id)); history.replaceState(null, '', a.hash);
      if (a.classList.contains('skip')) main.focus({ preventScroll: true });
    }
  });

  /* ── rail: names sit where their passages sit, a skiff keeps your place ── */
  const links = $$('.rail a'), rail = $('.rail'), line = $('.rail-line');
  function layout() {
    root.classList.add('ready');
    const L = line.offsetLeft, W = line.offsetWidth, m = max() || 1;
    links.forEach(a => a.style.setProperty('--x', L + W * clamp(xOf(a.hash.slice(1)) / m, 0, 1) + 'px'));
    if (wide.matches) links.at(-1).style.setProperty('--x', L + W * Math.min(1, xOf('contact') / m) + 'px');
    wake();
  }
  function place() {
    let cur = 'home';
    if (wide.matches) {
      line.style.setProperty('--sail', line.offsetWidth * clamp(main.scrollLeft / (max() || 1), 0, 1) + 'px');
      for (const a of links) if (main.scrollLeft >= xOf(a.hash.slice(1)) - innerWidth * .35) cur = a.hash.slice(1);
    } else for (const a of links) if (document.getElementById(a.hash.slice(1)).getBoundingClientRect().top < innerHeight * .5) cur = a.hash.slice(1);
    links.forEach(a => a.hash === '#' + cur ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
  }

  /* ── ink bloom ───────────────────────────────────────────── */
  const NOISE = `float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s/.9375;}`;
  const VERT = `#version 300 es
  in vec2 a;out vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0,1);}`;
  const BLOOM = `#version 300 es
  precision highp float;in vec2 uv;out vec4 o;uniform sampler2D img,when;uniform float p,ar;${NOISE}
  void main(){
    vec2 q=vec2(uv.x*ar,uv.y);
    float f=fbm(q*7.),g=fbm(q*26.+f*2.);
    float T=texture(when,uv+(vec2(f,g)-.5)*.03).r;
    float w=(p*1.45-T*.95-(f-.5)*.34-(g-.5)*.12)/.34;          // how long this spot has been wet
    float s=clamp(w,0.,1.);
    vec2 creep=(vec2(g,f)-.5)*.022*(1.-s)*vec2(1./ar,1.);
    vec4 c=textureLod(img,uv+creep,mix(5.5,0.,smoothstep(.1,.95,s)));
    float front=smoothstep(.0,.35,w)*(1.-smoothstep(.45,1.15,w));
    float halo=textureLod(img,uv+creep*3.,6.5).a*smoothstep(-.35,.1,w)*(1.-smoothstep(.1,.9,w));
    c*=smoothstep(0.,.4,w)*(1.+front*.35);
    c=min(c+vec4(.30,.35,.38,1.)*halo*.16*(1.-c.a),1.);
    o=c*(1.-0.)*smoothstep(0.,.03,p);
  }`;
  function program(gl, fs) {
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(pr, sh);
    }
    gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
    const u = {}; for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const k = gl.getActiveUniform(pr, i).name; u[k] = gl.getUniformLocation(pr, k); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    return { pr, u };
  }
  const paintings = $$('.ink').map(el => ({ el, img: $('img', el), name: el.dataset.ink, p: 0, state: 'idle' }));
  paintings.forEach(a => a.img.addEventListener('error', () => a.el.parentElement.classList.add('unpainted')));
  let gl, pen, press;
  if (calm) still(); else try {
    press = document.createElement('canvas');
    gl = press.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('no webgl2');
    pen = program(gl, BLOOM);
    press.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; still(); });
  } catch (e) { gl = null; still(); }

  const texture = (src, mips) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    return t;
  };
  const dry = a => { a.state = 'dry'; a.el.classList.add('dry'); if (a.c) { a.c.remove(); a.c = null; } if (gl && a.t) { gl.deleteTexture(a.t[0]); gl.deleteTexture(a.t[1]); a.t = null; } };
  async function wet(a) {
    a.state = 'loading';
    try {
      const when = new Image(); when.src = `art/${a.name}-t.webp`;
      a.img.loading = 'eager';
      await Promise.all([a.img.decode(), when.decode()]);
      if (!gl) return dry(a);
      a.t = [texture(a.img, true), texture(when, false)];
      a.c = document.createElement('canvas'); a.el.append(a.c); a.g = a.c.getContext('2d'); a.state = 'wet'; wake();
    } catch (e) { dry(a); }
  }
  function bloom(a, dt) {
    const r = a.el.getBoundingClientRect(), H = wide.matches, view = H ? innerWidth : innerHeight;
    const s = H ? r.left : r.top, len = H ? r.width : r.height;
    const near = s < view * 1.6 && s + len > -view * .4;
    if (a.state === 'idle') { if (near && gl) wet(a); return false; }
    if (a.state !== 'wet') return false;
    const seen = clamp((view * .98 - s) / Math.min(len, view * .8), 0, 1);
    if (seen <= 0 || s + len < 0) return false;
    const to = a.name === 'hero' ? 1 : seen;
    if (a.p >= to && a.drawn === a.p) return false;
    a.p = Math.min(to, a.p + dt / (len > 700 ? 4.2 : 2.8));
    const k = Math.min(devicePixelRatio || 1, 1.5, 2000 / r.width), w = Math.max(2, Math.round(r.width * k)), h = Math.max(2, Math.round(r.height * k));
    if (press.width < w || press.height < h) { press.width = Math.max(press.width, w); press.height = Math.max(press.height, h); }
    if (a.c.width !== w || a.c.height !== h) { a.c.width = w; a.c.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(pen.pr);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, a.t[1]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.t[0]);
    gl.uniform1i(pen.u.img, 0); gl.uniform1i(pen.u.when, 1); gl.uniform1f(pen.u.p, a.p); gl.uniform1f(pen.u.ar, r.width / r.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    a.g.clearRect(0, 0, w, h); a.g.drawImage(press, 0, press.height - h, w, h, 0, 0, w, h);
    a.drawn = a.p;
    if (a.p >= 1) dry(a);
    return true;
  }

  /* ── text settles once its passage is in view; pale text waits for the night ── */
  const words = $$('.brush, .hero-text');
  function settle() {
    for (let i = words.length; i--;) {
      const el = words[i], r = el.getBoundingClientRect(), H = wide.matches;
      const inView = H ? r.left < innerWidth * .9 && r.right > 0 : r.top < innerHeight * .92 && r.bottom > 0;
      const past = H ? r.right <= 0 : r.bottom <= 0;
      const night = paintings.at(-1), waits = H && el.closest('.night') && !root.classList.contains('still') && night.state !== 'dry' && night.p < .5;
      if (past || (inView && !waits)) { el.classList.add('seen'); words.splice(i, 1); }
    }
  }
  document.addEventListener('focusin', e => { const b = e.target.closest('.brush'); if (b) b.classList.add('seen'); });

  /* ── one loop, asleep whenever nothing is wet ────────────── */
  let on = false, t0 = 0;
  function wake() { if (!on) { on = true; t0 = performance.now(); requestAnimationFrame(tick); } }
  function tick(t) {
    const dt = clamp((t - t0) / 1000, 0, .06); t0 = t; let busy = false;
    if (gliding) {
      at += (goal - at) * (1 - Math.exp(-dt * 6.5));
      if (Math.abs(goal - at) < .6) { at = goal; gliding = false; }
      main.scrollLeft = at; last = main.scrollLeft; busy = true;
    }
    if (gl) for (const a of paintings) if (a.state !== 'dry' && bloom(a, dt)) busy = true;
    settle(); place();
    if (busy) requestAnimationFrame(tick); else on = false;
  }

  /* ── the pointer is a brush dipped in water. click to let a drop fall ── */
  function water() {
    const cv = $('#water'), g = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false }); if (!g) return;
    let step, show;
    try {
      step = program(g, `#version 300 es
      precision highp float;in vec2 uv;out vec4 o;uniform sampler2D s;uniform vec2 px,shift,a,b;uniform float r,add,ar,seed,fade;${NOISE}
      void main(){vec2 u=uv+shift;vec2 k=vec2((uv.x)*ar,uv.y);float g=fbm(k*24.+seed);
        float d=.7+1.7*g;vec2 e=px*d;
        float c=texture(s,u).r,m=(texture(s,u+vec2(e.x,0)).r+texture(s,u-vec2(e.x,0)).r+texture(s,u+vec2(0,e.y)).r+texture(s,u-vec2(0,e.y)).r)*.25;
        c=mix(c,m,.5*g);
        vec2 A=a*vec2(ar,1),B=b*vec2(ar,1),l=B-A;float t=clamp(dot(k-A,l)/max(dot(l,l),1e-6),0.,1.);
        float q=length(k-A-l*t)/(r*(.35+.75*g+.9*fbm(k*9.+seed*.375)));
        c+=add*smoothstep(1.,.2,q);
        if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1))))c=0.;
        o=vec4(clamp(c-fade,0.,1.));}`);
      show = program(g, `#version 300 es
      precision highp float;in vec2 uv;out vec4 o;uniform sampler2D s;uniform vec2 px;
      void main(){float c=texture(s,uv).r;vec2 d=vec2(texture(s,uv+vec2(px.x,0)).r-texture(s,uv-vec2(px.x,0)).r,texture(s,uv+vec2(0,px.y)).r-texture(s,uv-vec2(0,px.y)).r);
        float a=smoothstep(.0,.8,c)*.36+smoothstep(.02,.25,length(d))*.12*smoothstep(0.,.15,c);
        o=vec4(vec3(.20,.24,.27)*a,a);}`);
    } catch (e) { return; }
    let W, H, T = [], F = [], ping = 0, live = 0, odd = 0, run = false, prev = null, cur = null, drops = [], sx = 0;
    function size() {
      cv.width = W = Math.round(innerWidth / 3); cv.height = H = Math.round(innerHeight / 3);
      T.forEach(t => g.deleteTexture(t)); F.forEach(f => g.deleteFramebuffer(f)); T = []; F = [];
      for (let i = 0; i < 2; i++) {
        T[i] = g.createTexture(); g.bindTexture(g.TEXTURE_2D, T[i]); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, W, H, 0, g.RGBA, g.UNSIGNED_BYTE, null);
        for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.LINEAR);
        for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE);
        F[i] = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, F[i]); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, T[i], 0);
      }
    }
    const pos = e => [e.clientX / innerWidth, 1 - e.clientY / innerHeight];
    const pass = (a, b, r, add, shift) => {
      g.useProgram(step.pr); g.bindFramebuffer(g.FRAMEBUFFER, F[1 - ping]); g.viewport(0, 0, W, H); g.bindTexture(g.TEXTURE_2D, T[ping]);
      g.uniform2f(step.u.px, 1 / W, 1 / H); g.uniform2f(step.u.shift, shift, 0); g.uniform2f(step.u.a, ...a); g.uniform2f(step.u.b, ...b);
      g.uniform1f(step.u.r, r); g.uniform1f(step.u.add, add); g.uniform1f(step.u.fade, (odd = 1 - odd) ? .004 : 0); g.uniform1f(step.u.ar, innerWidth / innerHeight); g.uniform1f(step.u.seed, main.scrollLeft / innerHeight * 24);
      g.drawArrays(g.TRIANGLES, 0, 3); ping = 1 - ping;
    };
    function frame() {
      const x = main.scrollLeft, d = (x - sx) / innerWidth; sx = x;                 // ink stays on the paper, not on the glass
      const a = prev || cur || [0, 0], b = cur || a, sp = Math.hypot(b[0] - a[0], b[1] - a[1]);
      pass(a, b, .011 + Math.min(.012, sp * .15), sp > .0005 ? .5 : 0, d); prev = cur;
      for (const q of drops) { if (q.n > 0) { q.x -= d; pass([q.x, q.y], [q.x, q.y], .012 + (26 - q.n) * .0019, .11, 0); q.n--; live = 520; } }
      drops = drops.filter(q => q.n > 0);
      g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.useProgram(show.pr);
      g.bindTexture(g.TEXTURE_2D, T[ping]); g.uniform2f(show.u.px, 1 / W, 1 / H); g.drawArrays(g.TRIANGLES, 0, 3);
      if (--live > 0) requestAnimationFrame(frame); else run = false;
    }
    const go = () => { live = 520; if (!run) { run = true; sx = main.scrollLeft; prev = cur; requestAnimationFrame(frame); } };
    cv.style.display = 'block'; size(); addEventListener('resize', size);
    main.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; cur = pos(e); if (!prev) prev = cur; go(); }, { passive: true });
    main.addEventListener('pointerdown', e => { if (e.target.closest('a')) return; const [x, y] = pos(e); drops.push({ x, y, n: 26 }); go(); });
    main.addEventListener('pointerleave', () => { cur = prev = null; });
  }

  addEventListener('resize', () => { gliding = false; layout(); });
  layout(); if (document.fonts) document.fonts.ready.then(layout); addEventListener('load', layout);
  if (wide.matches && location.hash.length > 1 && document.getElementById(location.hash.slice(1))) { main.scrollLeft = xOf(location.hash.slice(1)); }
  if (!calm && wide.matches && matchMedia('(pointer:fine)').matches) water();
})();
