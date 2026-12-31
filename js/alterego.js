// ALTER-EGO: you and your AI twin as two profiles drawn in lines of light, in one conversation.
import * as THREE from 'three';
import { U } from './shaders.js';

const { max, sin, cos, PI } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = (t, a, b) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const raw = hex => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace); // the grade works on display values
const ink = { cream: '#ffe3c4', bone: '#edf1e8', teal: '#9df2e6', amber: '#ffb041', vermilion: '#ff4a2e' };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Flat pictures that always face the viewer: watched videos drifting in
function films(from, to, size = 1.2) {
  const n = 6, geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1.9, 1.2)), a = [], b = []; geo.instanceCount = n;
  for (let i = 0; i < n; i++) { a.push(from[0] + (i % 2) * .9, from[1] + [0, .8, .38, 1, .16, .62][i] * from[3], from[2] + (i % 3) * .4, size); b.push((i * .37 + .1) % 1, i / n); }
  geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(b), 2));
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uTo: { value: new THREE.Vector3(...to) } }, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`attribute vec4 aAt; attribute vec2 aSeed; uniform float uTime; uniform vec3 uTo; varying vec2 vUv; varying float vS; varying float vA;
      void main(){ vUv = uv; vS = aSeed.x; float q = fract(aSeed.y+uTime*.045); vA = smoothstep(0.,.14,q)*smoothstep(1.,.82,q); float e = q*q;
        vec3 p = mix(aAt.xyz,uTo+vec3(0.,(aAt.y-uTo.y)*.25,0.),e); p.y += sin(uTime*.8+aSeed.x*9.)*.12;
        vec4 mv = modelViewMatrix*vec4(p,1.); mv.xy += position.xy*aAt.w*mix(1.,.45,e); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`varying vec2 vUv; varying float vS; varying float vA; uniform float uTime;
      float box(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
      void main(){ vec2 p = (vUv-.5)*vec2(1.9,1.2); float a = fwidth(p.y), d = box(p,vec2(.82,.47),.17);
        vec3 hue = vS<.34?vec3(.62,.40,.14):vS<.67?vec3(.30,.55,.50):vec3(.62,.26,.18);
        vec3 c = hue*(.62+.45*p.y+.2*sin(p.x*3.+vS*40.)); c = mix(c, hue*1.1, smoothstep(.02,-.02,p.y+.24+.12*sin(p.x*5.+vS*70.))*.7);
        float tri = max(-(p.x+.13), max(p.x*.55+p.y, p.x*.55-p.y)-.115); c = mix(c, vec3(.62,.58,.52), smoothstep(a,-a,tri));
        c = mix(c, vec3(.56,.50,.43), smoothstep(.03+a,.012,abs(d))); gl_FragColor = vec4(c, smoothstep(a,-a,d-.02)*vA); }` }));
  m.frustumCulled = false; m.renderOrder = 5; return m;
}

// What the twin learned: little topic badges, each with its own swarm, fed from the twin
function topicCloud(list, from, spread, count, tone = ink.teal) {
  const g = new THREE.Group(), P = [], Q = [], C = [], R = [], t0 = raw(tone);
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const x = cv.getContext('2d'); x.lineCap = x.lineJoin = 'round';
  list.forEach(([hue, , , , , icon], i) => { x.save(); x.translate(i * 256 + 128, 128); x.fillStyle = hue; x.beginPath(); x.arc(0, 0, 118, 0, 7); x.fill(); x.fillStyle = x.strokeStyle = '#10201f'; x.lineWidth = 15;
    const L = (...p) => { x.beginPath(); p.forEach(([a, b], k) => k ? x.lineTo(a, b) : x.moveTo(a, b)); };
    if (icon === 'music') { L([-26, 40], [-26, -46], [42, -60], [42, 26]); x.stroke(); for (const [a, b] of [[-44, 42], [24, 28]]) { x.beginPath(); x.ellipse(a, b, 23, 17, -.3, 0, 7); x.fill(); } }
    if (icon === 'travel') { L([-74, 48], [-20, -42], [10, 4], [30, -20], [74, 48]); x.closePath(); x.fill(); x.beginPath(); x.arc(40, -50, 15, 0, 7); x.fill(); }
    if (icon === 'food') { x.beginPath(); x.arc(0, 4, 62, 0, PI); x.closePath(); x.fill(); for (const a of [-26, 0, 26]) { x.beginPath(); x.moveTo(a, -18); x.bezierCurveTo(a - 16, -34, a + 16, -46, a, -64); x.stroke(); } }
    if (icon === 'games') { x.beginPath(); x.roundRect(-72, -38, 144, 82, 38); x.fill(); x.strokeStyle = x.fillStyle = hue; x.lineWidth = 12; L([-50, 2], [-18, 2]); x.stroke(); L([-34, -14], [-34, 18]); x.stroke(); for (const [a, b] of [[26, 12], [46, -8]]) { x.beginPath(); x.arc(a, b, 9, 0, 7); x.fill(); } }
    x.restore(); });
  const map = new THREE.CanvasTexture(cv); map.anisotropy = 4;
  list.forEach(([hue, a, b, c, r], i) => { const k = raw(hue);
    const geo = new THREE.PlaneGeometry(2, 2), uv = geo.attributes.uv; for (let j = 0; j < 4; j++) uv.setX(j, (uv.getX(j) + i) / 4);
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uMap: { value: map } }, transparent: true, depthWrite: false,
      vertexShader: `uniform float uTime; varying vec2 vUv; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(0.,sin(uTime*.7+${(i * 1.9).toFixed(1)})*.12,0.,1.); mv.xy+=position.xy*${(r * .74).toFixed(3)}; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; void main(){ vec4 c=texture2D(uMap,vUv); if(c.a<.02) discard; gl_FragColor=vec4(c.rgb*.60,c.a); }` }));
    m.position.set(a, b, c); m.renderOrder = 6; g.add(m);
    for (let j = 0; j < count / list.length; j++) { const u = rnd() * 6.283, w = rnd() * 2 - 1, s = Math.sqrt(1 - w * w), q = r * (.95 + .55 * rnd()); P.push(...from(rnd)); Q.push(a + s * cos(u) * q, b + w * q, c + s * sin(u) * q); C.push(k.r, k.g, k.b); R.push(rnd(), rnd()); } });
  const pg = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', Q, 3], ['aFrom', P, 3], ['aC', C, 3], ['aR', R, 2]]) pg.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
  const pm = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uH: { value: 900 }, uT: { value: t0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`attribute vec3 aFrom,aC; attribute vec2 aR; uniform float uTime,uH; uniform vec3 uT; varying vec3 vC;
      void main(){ float q = fract(aR.x+uTime*.045), e = smoothstep(0.,.5,q); vec3 p = mix(aFrom,position,e);
        p += vec3(sin(aR.x*90.+q*4.),cos(aR.x*70.+q*3.),sin(aR.x*50.))*${spread.toFixed(2)}*sin(e*3.1416); p += .05*sin(uTime+aR.x*60.);
        vC = mix(uT,aC,e)*smoothstep(0.,.08,q)*smoothstep(1.,.9,q)*(.35+.4*aR.y);
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_PointSize = clamp((.10+.14*aR.y*aR.y)*uH*projectionMatrix[1][1]*.5/-mv.z,1.5,20.); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(vC*smoothstep(.5,.36,d),1.); }` });
  const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; g.add(pts); return g;
}

// The conversation
const CHAT = [
  ['What am I into lately?', 'Synths! Eleven videos this week.'],
  ['Anything for tonight?', 'A film about jazz. You will love it.'],
  ['What do we both like?', 'City walks, music and good ramen.'],
];
// tip: where the tail points, in card pixels (768 x 384)
function bubble(fill, tip, W = 4.9) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 384; const x = c.getContext('2d'), map = new THREE.CanvasTexture(c); map.anisotropy = 4;
  const ox = (tip[0] / 768 - .5) * W, oy = (.5 - tip[1] / 384) * W / 2;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, W / 2), new THREE.ShaderMaterial({ uniforms: { uMap: { value: map }, uK: { value: 0 }, uAt: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false,
    vertexShader: `uniform vec3 uAt; uniform float uK; varying vec2 vUv; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(0.,uAt.y,0.,1.); mv.xyz+=vec3(uAt.x,0.,uAt.z); vec2 o=vec2(${ox.toFixed(3)},${oy.toFixed(3)}); mv.xy+=o+(position.xy-o)*(.6+.4*uK); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uK; varying vec2 vUv; void main(){ vec4 c=texture2D(uMap,vUv); gl_FragColor=vec4(c.rgb*.60,c.a*uK); }` }));
  m.frustumCulled = false; m.renderOrder = 9; let was = '';
  const draw = (text, n) => { const key = text + n; if (key === was) return; was = key;
    const L = 40, R = 728, T = 62, B = 322, mx = (L + R) / 2, my = (T + B) / 2; x.clearRect(0, 0, 768, 384); x.fillStyle = x.strokeStyle = fill; x.lineJoin = 'round'; x.lineWidth = 14;
    x.beginPath(); x.roundRect(L, T, R - L, B - T, 76); x.fill();
    const bx = clamp(tip[0], L + 130, R - 130), by = tip[1] < my ? T + 6 : B - 6, dir = tip[0] < mx ? 1 : -1; x.beginPath(); x.moveTo(tip[0], tip[1]); x.lineTo(bx - 34 * dir, by); x.lineTo(bx + 46 * dir, by); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#10201f';
    if (n < 0) { for (let i = 0; i < 3; i++) { x.globalAlpha = -n % 3 === i ? 1 : .4; x.beginPath(); x.arc(mx + (i - 1) * 74, my, 20, 0, 7); x.fill(); } x.globalAlpha = 1; }
    else { x.font = '650 70px Saira, sans-serif'; x.textBaseline = 'middle'; const lines = ['']; for (const w of text.split(' ')) { const t = (lines.at(-1) + ' ' + w).trim(); if (x.measureText(t).width > R - L - 104) lines.push(w); else lines[lines.length - 1] = t; }
      let left = n; lines.forEach((s, i) => { x.fillText(s.slice(0, max(0, left)), L + 54, my + 4 + (i - (lines.length - 1) / 2) * 80); left -= s.length + 1; }); }
    map.needsUpdate = true; };
  return { m, draw, k: m.material.uniforms.uK, at: m.material.uniforms.uAt.value };
}
// You ask, the twin thinks, the twin answers. Returns who is speaking.
function talk(g, ask, say) {
  const LEN = 11, m4 = new THREE.Matrix4();
  return (t, cam) => { const u = t % LEN, [q, a] = CHAT[Math.floor(t / LEN) % CHAT.length];
    let f = 1; if (cam) { m4.multiplyMatrices(cam.matrixWorldInverse, g.matrixWorld); f = ease(m4.elements[0], .1, .4); } // hidden from behind, where left and right would swap
    ask.k.value = f * ease(u, .2, .6) * (1 - ease(u, LEN - .7, LEN - .2)); say.k.value = f * ease(u, 2.2, 2.6) * (1 - ease(u, LEN - .5, LEN));
    ask.draw(q, Math.floor(clamp((u - .5) * 18, 0, q.length))); say.draw(a, u < 3.6 ? -1 - Math.floor(u * 4) % 3 : Math.floor(clamp((u - 3.6) * 18, 0, a.length)));
    return { you: u > .5 && u < .5 + q.length / 18, twin: u > 3.6 && u < 3.6 + a.length / 18 }; };
}

// ---------- a portrait drawn with a few lines of light
const V3 = (x, y, z = 0) => new THREE.Vector3(x, y, z), spline = p => new THREE.CatmullRomCurve3(p.map(q => V3(...q)), false, 'centripetal');
const PROFILE = [[1.75, 10.75], [2.45, 10.0], [2.72, 9.2], [2.72, 8.6], [2.6, 8.2], [2.8, 7.75], [3.2, 7.25], [3.36, 6.98], [3.22, 6.78], [2.86, 6.68], [2.83, 6.5], [3.02, 6.26], [2.98, 6.08], [2.8, 5.98], [2.95, 5.84], [2.93, 5.64], [2.7, 5.46], [2.74, 5.16], [2.6, 4.84], [2.2, 4.66], [1.6, 4.72], [1.05, 4.5], [.78, 3.9], [.72, 3.1], [1.0, 2.3], [2.0, 1.6], [3.1, 1.0], [3.7, .1]];
const BACK = [[-4.6, .1], [-4.1, 1.1], [-2.9, 1.85], [-2.0, 2.5], [-1.65, 3.4], [-1.6, 4.6]];
// hair runs between an outer and an inner guide line, from the hairline over the crown into a low knot
const OUT = [[1.8, 10.7], [1.15, 11.5], [-.2, 11.85], [-1.75, 11.35], [-2.8, 10.1], [-3.1, 8.6], [-2.95, 7.2], [-3.2, 6.2]], IN = [[.95, 8.15], [.75, 8.4], [.35, 8.35], [-.2, 7.85], [-.85, 7.1], [-1.5, 6.45], [-2.15, 6.0], [-2.95, 5.75]];
const lines = twin => {
  const L = [], z = () => (rnd() - .5) * .9; L.push([PROFILE, .085, 1], [BACK, .085, 1]);
  const n = 11; for (let i = 0; i < n; i++) { const k = i / (n - 1), zz = i % n ? Math.sin(k * PI) * 1.5 : 0; L.push([OUT.map((o, j) => { const q = IN[j]; return [o[0] + (q[0] - o[0]) * k, o[1] + (q[1] - o[1]) * k, zz * Math.sin(j / 7 * PI)]; }), i ? .042 : .08, i ? .62 : 1]); }
  for (let i = 0; i < 4; i++) { const r = 1.05 - i * .27, p = []; for (let j = 0; j <= 14; j++) { const a = j / 14 * 6.1 + i * .9; p.push([-3.55 + cos(a) * r, 5.65 + sin(a) * r * .86, .25]); } L.push([p, i ? .042 : .07, i ? .62 : .9]); }
  L.push([[[1.42, 8.02, .5], [1.62, 7.82, .5], [1.95, 7.74, .5], [2.28, 7.86, .4]], .075, 1]); for (const [a, b, c, d] of [[2.22, 7.82, 2.44, 7.66], [2.02, 7.75, 2.16, 7.52], [1.8, 7.75, 1.84, 7.5]]) L.push([[[a, b, .45], [(a + c) / 2 + .03, (b + d) / 2 - .02, .47], [c, d, .5]], .045, 1]); // closed eye
  L.push([[[1.3, 8.78, .45], [1.75, 9.05, .45], [2.3, 8.92, .4]], .055, .85]); // brow
  L.push([[[2.82, 5.98, .1], [2.5, 5.95, .3], [2.2, 6.08, .4], [2.08, 6.22, .4]], .055, .9]); // smile
  L.push([[[1.3, 9.4, .5], [1.12, 8.8, .7], [.84, 7.95, .9], [.88, 7.1, .8], [1.12, 6.5, .7], [.98, 6.1, .6]], .05, .8]); // a loose strand
  L.push([[[.42, 7.5, .8], [.2, 7.72, .8], [-.12, 7.55, .8], [-.1, 7.1, .8], [.12, 6.75, .8], [.32, 6.8, .8]], .05, .8]); // ear
  { const p = []; for (let j = 0; j <= 10; j++) { const a = j / 10 * 6.283; p.push([.2 + sin(a) * .2, 6.32 + cos(a) * .24, .8]); } L.push([p, .045, 1]); } // earring
  L.push([[[-2.3, 5.4], [-1.95, 4.9], [-1.9, 4.3], [-2.15, 3.8]], .04, .7]);
  L.push([[[1.55, 4.75, .4], [.7, 5.15, .7], [.1, 5.9, .8]], .04, .5]); // jaw
  return L; };
const shape = () => { const s = new THREE.Shape(), a = spline(PROFILE).getPoints(120), b = spline(BACK).getPoints(30), o = spline(OUT).getPoints(50).reverse(); a.forEach((p, i) => i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y)); b.forEach(p => s.lineTo(p.x, p.y)); s.lineTo(-2.6, 5.5); o.forEach(p => s.lineTo(p.x, p.y)); return new THREE.ShapeGeometry(s); };

function portrait(hex, tint, phase, mobile) {
  const g = new THREE.Group(), pos = [], nor = [], aS = [], idx = [];
  for (const [p, r, k] of lines()) { const c = spline(p), n = Math.max(8, Math.round(c.getLength() * (mobile ? 5 : 8))), t = new THREE.TubeGeometry(c, n, r, 6), b = pos.length / 3, u = t.attributes.uv, id = rnd(); pos.push(...t.attributes.position.array); nor.push(...t.attributes.normal.array); for (let i = 0; i < u.count; i++) aS.push(u.getX(i), k, id); for (const i of t.index.array) idx.push(i + b);
    for (const e of [p[0], p.at(-1)]) { const s = new THREE.SphereGeometry(r, 6, 5), bb = pos.length / 3, q = s.attributes.position; for (let i = 0; i < q.count; i++) { pos.push(q.getX(i) + e[0], q.getY(i) + e[1], q.getZ(i) + (e[2] || 0)); nor.push(0, 0, 1); aS.push(e === p[0] ? 0 : 1, k, id); } for (const i of s.index.array) idx.push(i + bb); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 3)); geo.setIndex(idx);
  const m = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uC: { value: raw(hex) }, uK: { value: 1 } },
    vertexShader: `attribute vec3 aS; varying vec3 vS; void main(){ vS=aS; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uC; uniform float uTime,uK; varying vec3 vS; void main(){ float q=fract(vS.x*.5-uTime*.11+vS.z+${phase.toFixed(2)}); float p=exp(-pow((q-.5)*11.,2.)); gl_FragColor=vec4(uC*(vS.y*.60*uK+p*.34),1.); }` });
  const fill = new THREE.Mesh(shape(), new THREE.ShaderMaterial({ uniforms: { uC: { value: raw(tint) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,-.3,1.); }`,
    fragmentShader: `uniform vec3 uC; varying vec3 vP; void main(){ float f=.10+.26*smoothstep(-3.5,3.4,vP.x)*smoothstep(1.,9.,vP.y); gl_FragColor=vec4(uC*f+vec3(.008,.014,.017),.92*smoothstep(0.,1.6,vP.y)); }` })); fill.renderOrder = 1;
  g.add(fill, new THREE.Mesh(geo, m)); return { g, k: m.uniforms.uK };
}

/** Two profiles in lines of light, one conversation. */
export function alterEgo(color = ink.cream, { mobile = false } = {}) {
  const g = new THREE.Group(), face = new THREE.Group(); g.add(face); const S = .84, you = portrait(color, '#d8894f', 0, mobile), twin = portrait(ink.teal, '#2f9c94', .5, mobile);
  you.g.scale.setScalar(S); you.g.position.set(-3.75, 0, .4); twin.g.scale.set(-S, S, S); twin.g.position.set(3.75, 0, -.4); face.add(you.g, twin.g);
  // words cross between them as a soft waveform
  const N = 25, wg = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(.075, 1)); wg.instanceCount = N; wg.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: N }, (_, i) => i / (N - 1) * 2 - 1)), 1));
  const wm = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uDir: { value: 0 }, uAmp: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aI; uniform float uTime,uDir,uAmp; varying vec3 vC; void main(){ float e=1.-aI*aI; float w=abs(sin(aI*9.-uTime*7.*uDir))*(.5+.5*sin(aI*23.+uTime*3.*uDir)); float h=.07+e*uAmp*w*1.5; vec3 p=vec3(aI*${(.92).toFixed(2)}+position.x*.7,5.15+position.y*h,.1); vC=mix(vec3(1.,.80,.58),vec3(.55,.95,.88),aI*.5+.5)*(.25+.45*uAmp); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); }` }); const wave = new THREE.Mesh(wg, wm); wave.frustumCulled = false; face.add(wave);
  const cloud = topicCloud([[ink.amber, 5.4, 12.6, -.4, .8, 'music'], [ink.teal, 7.6, 11.9, -.2, .85, 'travel'], ['#ff9b7d', 8.2, 9.6, .2, .75, 'food']], r => { const a = r() * 1.6; return [3.9 + sin(a) * 2.2, 8.2 + cos(a) * 1.9, r() * .8 - .4]; }, .5, mobile ? 170 : 270); face.add(cloud, films([-8.0, 8.6, -.4, 4.6], [-4.6, 9.4, .2], 1.1));
  const ask = bubble(color, [330, 372], 4.5), say = bubble(ink.teal, [450, 372], 4.5); ask.at.set(-2.0, 12.9, 1.5); say.at.set(1.5, 11.1, 1.6); g.add(ask.m, say.m); const chat = talk(g, ask, say), v = V3(0, 0, 0); let amp = 0;
  g.userData = { r: 8.8, cy: 7, tick: (t, cam) => { const s = chat(t + 4, cam); // offset: a still frame shows question and answer
    // a drawing has no side view: it follows the viewer most of the way and keeps some parallax
    if (cam) { v.copy(cam.position); g.worldToLocal(v); const a = Math.atan2(v.x, v.z); face.rotation.y = a - .5 * sin(a); }
    const on = s.you || s.twin ? 1 : 0; amp += (on - amp) * .12; wm.uniforms.uAmp.value = amp; if (on) wm.uniforms.uDir.value = s.you ? 1 : -1;
    you.k.value += ((s.you ? 1.18 : .95) - you.k.value) * .1; twin.k.value += ((s.twin ? 1.18 : .95) - twin.k.value) * .1; you.g.rotation.z = -.012 + .012 * sin(t * .8); twin.g.rotation.z = .012 - .012 * sin(t * .8 + 1.); } };
  return g;
}
