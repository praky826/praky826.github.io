// Procedural district: one avenue, cross streets, a market, four project sites and an uplink mast.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as S from './shaders.js';
import { makeSign, makeName, HUES } from './signs.js';

const col = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export const SITES = {
  alterego: { p: [25, 0, -194], roof: 20, hue: '#ffe3c4' },
  finvista: { p: [-25, 0, -272], roof: 27, hue: '#dcff8f' },
  dosedoctor: { p: [24, 0, -352], roof: 13, hue: '#9df2e6' },
  dosedost: { p: [-24, 0, -388], roof: 13, hue: '#ff6f9f' },
  uplink: { p: [-25, 0, -452], roof: 44, hue: '#ff4a2e' },
};

const SKILLS = [
  // [label, category, kind, height, x, y, z] - positions were solved so that no sign hides another from the market stop
  ['NLP', 'ai', 'blade', 6.4, -11.2, 20.2, -88.0],
  ['Python', 'backend', 'blade', 10.5, -11.2, 9.3, -80.9],
  ['React', 'frontend', 'blade', 9, 11.2, 21.3, -82.9],
  ['Vite', 'frontend', 'blade', 7.4, 11.2, 7.6, -84.2],
  ['RAG Systems', 'ai', 'box', 2.3, -7.2, 12.7, -120.3],
  ['LLM Applications', 'ai', 'tube', 2.4, 1.2, 36.4, -125.9],
  ['Machine Learning', 'ai', 'box', 2.5, -3.0, 30.4, -133.0],
  ['Sentiment Analysis', 'ai', 'tube', 2.8, -2.3, 38.7, -121.9],
  ['REST APIs', 'backend', 'box', 2.5, 7.7, 12.7, -116.7],
  ['SQLAlchemy', 'backend', 'tube', 2.8, -7.4, 16.1, -101.3],
  ['C', 'backend', 'box', 2.4, -9.7, 10.7, -86.9],
  ['C++', 'backend', 'box', 2.4, 9.1, 23.9, -103.2],
  ['R', 'backend', 'box', 2.6, 9.5, 24.0, -89.8],
  ['TypeScript', 'frontend', 'box', 2.6, 4.6, 30.7, -118.2],
  ['Tailwind CSS', 'frontend', 'tube', 2.6, 4.4, 18.1, -109.6],
  ['Flutter', 'mobile', 'tube', 2.5, -9.1, 9.2, -131.1],
  ['Dart', 'mobile', 'box', 2.4, -7.2, 24.7, -93.1],
  ['Supabase', 'mobile', 'box', 2.5, -5.8, 26.0, -134],
  ['PostgreSQL', 'data', 'box', 3.2, 5.1, 8.5, -98.0],
];

// Tamil shop words: tea, bank, pharmacy, Vellore, night, rain, restaurant, mirror
const LOCAL = [
  ['தேநீர்', 'tube', 2.2, 10.4, 7.2, 4, HUES.local], ['வேலூர்', 'box', 2.6, 9.4, 21, -8, '#ffb041'], ['இரவு', 'tube', 2.6, 9.6, 13.5, -40, '#ff6f9f'],
  ['உணவகம்', 'box', 2, -9.4, 15.5, -36, '#ff4a2e'], ['மழை', 'tube', 2.6, 10.6, 9, -150, '#9df2e6'], ['வங்கி', 'box', 3.4, -9.4, 17, -240, '#dcff8f'],
  ['மருந்தகம்', 'box', 3.2, -8.6, 9.5, -362, '#ff6f9f'], ['கண்ணாடி', 'tube', 3, 9.2, 14, -172, '#ffe3c4'], ['தேநீர்', 'box', 2, -10.6, 6.8, -296, '#ffb041'],
  ['வேலூர்', 'tube', 3, 9.6, 10, -322, '#9df2e6'], ['இரவு', 'box', 2.4, -10.4, 12, 40, '#ff4a2e'], ['உணவகம்', 'tube', 2.3, 9.6, 9, 30, '#dcff8f'], ['மழை', 'box', 2.6, 10.2, 20, 58, '#9df2e6'],
];

export function buildCity({ mobile }) {
  const scene = new THREE.Scene();
  const R = rng(826);
  const bld = [], box = [], cyl = [];
  const B = (x, y, z, sx, sy, sz, o = {}) => bld.push({ m: [x, y + sy / 2, z, sx, sy, sz], s: [R() * 100, o.d ?? .16 + R() * .3, o.st ?? R(), R()] });
  const P = (x, y, z, sx, sy, sz, c = '#8b979b', e = 0, r) => box.push({ m: [x, y, z, sx, sy, sz], c, e, r });
  const Cy = (x, y, z, r, h, c = '#8b979b', e = 0) => cyl.push({ m: [x, y, z, r, h, r], c, e });

  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), S.skyMat()); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  // ---- towers
  const cw = 23, step = 26, rowsFrom = 150, siteList = Object.values(SITES);
  for (let r = 0; r < 30; r++) for (const sd of [-1, 1]) for (let c = 0; c < 8; c++) {
    const z = rowsFrom - r * 24; if (r % 5 === 4) continue;                 // cross street
    const x = sd * (13 + cw / 2 + c * step + (c ? 3 : 0));
    if (c === 0) {
      if (siteList.some(s => Math.sign(s.p[0]) === sd && Math.abs(s.p[2] - z) < 21)) continue;
      if (siteList.some(s => s !== SITES.uplink && Math.sign(s.p[0]) === sd && z > s.p[2] && z - s.p[2] < 46)) { // keep the sightline to a site open
        const h = 8 + R() * 3; B(x, 0, z, cw, h, 21); P(x, h + .4, z, cw, .8, 21, '#59666b'); continue;
      }
    }
    let h = c === 0 ? 26 + R() * 26 : 30 + R() * 46 + c * 6 + (R() > .86 ? 50 : 0);
    if (z > 20 && c === 0) h = 17 + R() * 12;
    if (z > 40 && c > 0) h *= .62;
    if (z < -400 && c < 4) h = 22 + R() * 20;
    const w = cw - R() * 3, d = 21 - R() * 2, fx = c === 0 ? sd * (13 + w / 2) : x;
    const st = R(); B(fx, 0, z, w, h, d, { st });
    let top = h;
    if (R() > .4) { const h2 = 5 + R() * 18; const nw = w * (.55 + R() * .25); B(fx + sd * (w - nw) * .35, h, z, nw, h2, d * .72, { st }); top += h2; }
    // rooftop life
    P(fx, h + .45, z + d / 2 - .2, w, .9, .4, '#66757a'); P(fx, h + .45, z - d / 2 + .2, w, .9, .4, '#66757a');
    if (R() > .5) { Cy(fx - sd * w * .3, h + 2.4, z + d * .28, 1.7, 3, '#7a7f7c'); for (const q of [-1, 1]) P(fx - sd * w * .3 + q, h + .6, z + d * .28, .2, 1.4, .2); }
    if (R() > .62) { const m = 6 + R() * 12; P(fx, top + m / 2, z, .22, m, .22, '#9aa7aa'); P(fx, top + m, z, .5, .5, .5, '#ff3b22', 2.2); }
    for (let i = 0; i < 3; i++) if (R() > .4) P(fx + (R() - .5) * w * .7, h + .8, z + (R() - .5) * d * .7, 1.5 + R() * 2, 1.6, 1.4 + R() * 2, '#5d696d');
    // service clutter facing the avenue
    if (c === 0) {
      const f = sd * 13;
      for (let i = 0; i < 9; i++) { const y = 7 + R() * (h - 9), zz = z + (R() - .5) * (d - 3); P(f - sd * .45, y, zz, .9, .85, 1.3, '#aab4b3'); if (R() > .75) P(f - sd * .92, y, zz + .4, .05, .12, .12, '#9df2e6', 1.6); }
      for (let i = 0; i < 2; i++) P(f - sd * .16, h / 2, z + (R() - .5) * (d - 2), .25, h, .25, '#4f5b5e');
      if (R() > .45) for (let y = 8; y < h - 3; y += 3.3) { const zz = z + d * .22; P(f - sd * .8, y, zz, 1.6, .12, 4.4, '#56646a'); P(f - sd * 1.55, y + .55, zz, .07, .07, 4.4, '#7d8b8f'); }
      P(f - sd * 1.4, 4.9, z, 2.8, .14, d * .9, ['#6d2a20', '#2a4a4c', '#6b5327'][R() * 3 | 0], 0, [0, 0, sd * .16]);
      for (let i = -3; i <= 3; i++) P(f - sd * 2.5, 4.35, z + i * 2.7, .16, .2, .16, '#ffc37a', 2);
    }
  }

  // ---- project sites: low roof, projector ring, light cone
  for (const [k, s] of Object.entries(SITES)) {
    const [x, , z] = s.p, sd = Math.sign(x);
    B(sd * 25, 0, z, 24, s.roof, 26, { d: .34, st: k === 'uplink' ? .7 : .2 });
    P(sd * 25, s.roof + .3, z + 12.8, 24, .6, .4, '#7a888d'); P(sd * 13.2, s.roof + .3, z, .4, .6, 26, '#7a888d');
    P(sd * 13.05, s.roof - .5, z, .14, .16, 26, s.hue, 1.5); P(sd * 25, s.roof - .5, z + 13.05, 24, .16, .14, s.hue, 1.5);
    if (k !== 'uplink') {
      Cy(x, s.roof + .5, z, 6.2, 1, '#39464a'); Cy(x, s.roof + 1.05, z, 5.2, .12, s.hue, 1.3); Cy(x, s.roof + 1.12, z, 4.5, .12, '#0b1012');
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 4.6, 20, 40, 1, true), S.beamMat(s.hue, .15)); cone.position.set(x, s.roof + 11, z); scene.add(cone);
    }
    // towers behind each site so the hologram always has a dark backdrop
    B(sd * 52, 0, z - 8, 24, 70 + R() * 20, 30, { st: .9, d: .10 });
  }
  // blue-hour skyline ring
  for (let i = 0; i < 70; i++) { const a = i / 70 * 6.283, rr = 330 + R() * 90, w = 20 + R() * 26; B(Math.cos(a) * rr, 0, -170 + Math.sin(a) * (rr + 90), w, 50 + R() * 110, w, { d: .22 }); }

  // ---- name gantry across the avenue
  const NW = 62, NZ = 34, NY = 46;
  const name = makeName(['PRAKYATH', 'TEJSUNDAR'], NW); name.position.set(0, NY, NZ + .6); scene.add(name);
  for (const x of [-30, -15, 0, 15, 30]) { P(x, NY, NZ, .28, 27, .28, '#7c8b90'); P(x, NY, NZ - 3, .28, 27, .28, '#7c8b90'); }
  for (let y = -13; y <= 13; y += 6.5) { P(0, NY + y, NZ, 62, .22, .22, '#7c8b90'); P(0, NY + y, NZ - 3, 62, .22, .22, '#7c8b90'); }
  for (let i = 0; i < 8; i++) P(-26 + i * 7.5, NY + (i % 2 ? 6.5 : -6.5), NZ - 1.5, .16, 15, .16, '#5d6a6f', 0, [0, 0, i % 2 ? .5 : -.5]);
  for (const sd of [-1, 1]) for (const zz of [NZ, NZ - 3]) P(sd * 24, 27, zz, .8, 18, .8, '#66757b');
  P(0, NY - 14.2, NZ + 1.6, 60, .3, 1.2, '#59666b');

  // ---- elevated line crossing the avenue + a second one down-range
  const rail = (z, y) => { P(0, y, z, 420, 1.1, 3.4, '#4e5b60'); P(0, y + .8, z - 1.5, 420, .5, .2, '#87969b'); P(0, y + .8, z + 1.5, 420, .5, .2, '#87969b'); for (const x of [-11.4, 11.4, -90, 90]) P(x, y / 2, z, 1.6, y, 1.8, '#475358'); P(0, y - .65, z + 1.72, 26, .12, .06, '#ffb041', 1.4); };
  rail(-30, 23); rail(-308, 30);

  // ---- market: gantries, bulbs, stalls
  for (const [, , kind, h, x, y, z] of SKILLS) if (kind !== 'blade' && Math.abs(x) <= 7) P(0, y + h / 2 + .16, z - .3, 26, .16, .16, '#5b686d');
  for (let i = 0; i < 16; i++) { const sd = i % 2 ? 1 : -1, z = -46 - i * 6; P(sd * 10.6, 1, z, 1.8, 1.1, 3, ['#7a3a2a', '#2c5557', '#7c6430'][i % 3]); P(sd * 10.4, 3, z, 2.8, .12, 3.6, ['#ff4a2e', '#9df2e6', '#ffb041'][i % 3], .28, [0, 0, sd * -.14]); P(sd * 10.4, 2.6, z, .18, .18, 2.6, '#ffe2b0', 2.2); P(sd * 9.2, 1.5, z - 1.7, .08, 3, .08); P(sd * 9.2, 1.5, z + 1.7, .08, 3, .08); }
  // street lamps
  for (let z = 130; z > -500; z -= 26) for (const sd of [-1, 1]) { P(sd * 9.9, 4, z, .16, 8, .16, '#6c797d'); P(sd * 8.9, 8, z, 2, .12, .16, '#6c797d'); P(sd * 8.1, 7.9, z, .8, .1, .3, '#ffc07a', 2.4); }

  // ---- cables
  const cab = [];
  for (let i = 0; i < 70; i++) { const z = 60 - i * 7.6 + R() * 4, y = 11 + R() * 22, y2 = y + (R() - .5) * 8, z2 = z + (R() - .5) * 14, sag = 1.5 + R() * 3; let pr; for (let j = 0; j <= 12; j++) { const t = j / 12, v = [-13 + 26 * t, y + (y2 - y) * t - sag * 4 * t * (1 - t), z + (z2 - z) * t]; if (pr) cab.push(...pr, ...v); pr = v; } }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cab, 3));
  scene.add(new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: '#0a1013' })));

  // ---- signs
  const signs = {};
  for (const [t, cat, kind, h, x, y, z] of SKILLS) {
    const label = kind === 'blade' ? t.toUpperCase() : t; const m = makeSign({ text: label, kind, hue: HUES[cat], h, p: [x, y, z], bad: t === 'Flutter' || t === 'React' ? .5 : 0 });
    scene.add(m); signs[t] = m;
    if (Math.abs(x) > 7) { const e = Math.sign(x) * (Math.abs(x) + m.userData.w / 2), len = 13 - Math.abs(e); if (len > 0) for (const q of [-.35, .35]) P(Math.sign(x) * (13 - len / 2), y + q * h, z, len, .14, .14, '#69767a'); }
  }
  for (const [text, kind, h, x, y, z, hue] of LOCAL) scene.add(makeSign({ text, kind, hue, h, p: [x, y, z], bad: R() > .7 ? .6 : 0 }));

  // ---- uplink mast
  { const { p: [x, , z], roof } = SITES.uplink; const h = 46;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P(x + a * 1.3, roof + h / 2, z + b * 1.3, .26, h, .26, '#8fa0a5');
    for (let y = 0; y < h; y += 4) { for (const b of [-1, 1]) { P(x, roof + y, z + b * 1.3, 2.7, .16, .16, '#8fa0a5'); P(x + b * 1.3, roof + y, z, .16, .16, 2.7, '#8fa0a5'); P(x, roof + y + 2, z + b * 1.3, .12, 4.7, .12, '#6e7d82', 0, [0, 0, .58 * b]); } if (y % 12 === 0) P(x, roof + y + .4, z, 3.2, .18, 3.2, '#ff4a2e', 1.6); }
    P(x, roof + h + 5, z, .3, 10, .3, '#c8d4d4'); P(x, roof + h + 10, z, .8, .8, .8, '#ff4a2e', 3);
    for (const [dx, dy, ry] of [[-2.6, 22, .4], [2.6, 30, -.5], [-2.6, 36, .1]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(3, 24, 8, 0, 6.283, 0, .8), new THREE.MeshBasicMaterial({ color: '#161f22', side: THREE.DoubleSide })); d.position.set(x + dx, roof + dy, z); d.rotation.set(-1.9, 0, ry); scene.add(d); } }

  // ---- bake instances
  const o = new THREE.Object3D(); o.rotation.order = 'YXZ';
  const inst = (geo, mat, list, at) => { const m = new THREE.InstancedMesh(geo, mat, list.length); const a = new Float32Array(list.length * 4); list.forEach((b, i) => { o.position.set(b.m[0], b.m[1], b.m[2]); o.scale.set(b.m[3], b.m[4], b.m[5]); o.rotation.set(...(b.r || [0, 0, 0])); o.updateMatrix(); m.setMatrixAt(i, o.matrix); a.set(at(b), i * 4); }); geo.setAttribute(at.n, new THREE.InstancedBufferAttribute(a, 4)); m.frustumCulled = false; scene.add(m); return m; };
  const aS = b => b.s; aS.n = 'aSeed'; const aC = b => [...col(b.c), b.e]; aC.n = 'aCol';
  inst(new THREE.BoxGeometry(1, 1, 1), S.buildingMat(), bld, aS);
  const pm = S.propMat(); inst(new THREE.BoxGeometry(1, 1, 1), pm, box, aC); inst(new THREE.CylinderGeometry(1, 1, 1, 24), pm, cyl, aC);

  // ---- ground
  const ground = new Reflector(new THREE.PlaneGeometry(1400, 1400), { textureWidth: mobile ? 384 : 900, textureHeight: mobile ? 640 : 560, shader: S.groundShader, multisample: 0, clipBias: .003 });
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -170); scene.add(ground);
  for (const k of Object.keys(S.U)) ground.material.uniforms[k] = S.U[k];
  const mirror = ground.onBeforeRender; let mirrorOn = true;
  ground.onBeforeRender = (r, s, c) => { const on = mirrorOn && c.position.y < 62; ground.material.uniforms.uMirror.value = on ? THREE.MathUtils.smoothstep(62 - c.position.y, 0, 14) : 0; if (on) mirror(r, s, c); };

  // ---- hover autos: three-wheeler silhouette, no wheels
  const part = (sx, sy, sz, x, y, z, c, e, taper) => { const g = new THREE.BoxGeometry(sx, sy, sz); if (taper) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getZ(i) < 0) { a.setX(i, a.getX(i) * taper); if (a.getY(i) > 0) a.setY(i, a.getY(i) * .55); } } g.translate(x, y, z); const n = g.attributes.position.count, k = new Float32Array(n * 4); for (let i = 0; i < n; i++) k.set([...col(c), e], i * 4); g.setAttribute('aCol', new THREE.BufferAttribute(k, 4)); g.deleteAttribute('uv'); return g; };
  const autoG = mergeGeometries([part(1.7, .8, 3, 0, .1, 0, '#c9a227', 0, .55), part(1.6, .9, 1.7, 0, .9, .45, '#10181a', 0, .8), part(1.7, .14, 2, 0, 1.4, .4, '#2f7a4a', 0), part(1.5, .1, .06, 0, .25, 1.52, '#ff2a18', 3), part(.7, .14, .06, 0, .15, -1.52, '#fff0d0', 1.6), part(1.2, .06, 2.4, 0, -.36, 0, '#9df2e6', .8)]);
  const nA = mobile ? 26 : 46, autos = new THREE.InstancedMesh(autoG, pm, nA); autos.frustumCulled = false; scene.add(autos);
  const av = Array.from({ length: nA }, (_, i) => { const dir = i % 2 ? 1 : -1, hi = i % 4 > 1; return { dir, x: -dir * (hi ? 3 + R() * 4 : 2.2 + R() * 4.3), y: hi ? 12 + R() * 26 : 1, z: R() * 640, v: 9 + R() * 13, b: R() * 9 }; });
  // high lanes: streaks
  const nT = 130, tg = new THREE.InstancedBufferGeometry().copy(new THREE.BoxGeometry(1, 1, 1)); tg.instanceCount = nT;
  const ta = new Float32Array(nT * 4), tb = new Float32Array(nT * 4);
  for (let i = 0; i < nT; i++) { const ax = R() > .5 ? 1 : 0; ta.set([R(), (R() > .5 ? 1 : -1) * (.02 + R() * .03), 56 + (R() * 4 | 0) * 9, ax], i * 4); tb.set([(R() * 7 | 0) * 78 - 380, R(), R(), 0], i * 4); }
  tg.setAttribute('aA', new THREE.InstancedBufferAttribute(ta, 4)); tg.setAttribute('aB', new THREE.InstancedBufferAttribute(tb, 4));
  const lanes = new THREE.Mesh(tg, new THREE.ShaderMaterial({ uniforms: S.U, vertexShader: `attribute vec4 aA,aB; uniform float uTime; varying vec3 vC; varying vec3 vW; void main(){ float t=fract(aA.x+uTime*aA.y)*2.-1.; vec3 c=aA.w>.5?vec3(t*420.,aA.z,aB.x):vec3((aB.x+150.)*.5+(aB.x>-150.?22.:-22.),aA.z+4.,t*420.-170.); c.y+=sin(uTime+aB.y*40.)*.4; vec3 s=aA.w>.5?vec3(3.6,.35,.5):vec3(.5,.35,3.6); vW=c+position*s; vC=aA.y>0.?vec3(1.,.82,.56):vec3(1.,.20,.10); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`, fragmentShader: S.COMMON + `varying vec3 vC; varying vec3 vW; void main(){ gl_FragColor=vec4(applyFog(vC*1.7,vW),1.); }` }));
  lanes.frustumCulled = false; scene.add(lanes);

  // ---- train
  const train = new THREE.Group(); { const L = []; const Q = (x, y, sx, sy, sz, c, e) => L.push({ m: [x, y, 0, sx, sy, sz], c, e }); for (let k = 0; k < 5; k++) { const x = k * 17; Q(x, 2.6, 16, 3.2, 3, '#a8b4b4', 0); for (let i = 0; i < 6; i++) Q(x - 6.2 + i * 2.5, 2.95, 1.9, 1.25, 3.08, '#ffdca8', 1.15); Q(x, 1.5, 16, .22, 3.1, '#ff4a2e', 1.4); }
    const m = inst(new THREE.BoxGeometry(1, 1, 1), pm, L, aC); scene.remove(m); train.add(m); } scene.add(train);

  // ---- rain (camera layer 1: kept out of the mirror)
  const nR = mobile ? 2600 : 6500, rp = new Float32Array(nR * 6), re = new Float32Array(nR * 2);
  for (let i = 0; i < nR; i++) { const a = [Math.random(), Math.random(), Math.random()]; rp.set([...a, ...a], i * 6); re[i * 2 + 1] = 1; }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('aP', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('aE', new THREE.BufferAttribute(re, 1)); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rg, S.rainMat()); rain.frustumCulled = false; rain.layers.set(1); scene.add(rain);

  // ---- sign lights: a pool, the nearest dozen are active
  const pool = []; const lamp = (p, hue, k = 1, w = .02) => pool.push({ p: new THREE.Vector3(...p), c: new THREE.Vector3(...col(hue)).multiplyScalar(k), w });
  for (const [, cat, , h, x, y, z] of SKILLS) lamp([x, y, z + 2.5], HUES[cat], .85 + h * .05, .03);
  for (const [, , , x, y, z, hue] of LOCAL) lamp([x, y, z + 2], hue, .9, .03);
  for (const s of siteList) lamp([s.p[0], s.roof + 10, s.p[2] + 2], s.hue, 1.7, .006);
  lamp([0, 40, 42], '#ff4a2e', 2.2, .003); lamp([0, 54, 42], '#ffe0bd', 1.5, .004);
  for (let z = 104; z > -500; z -= 52) lamp([0, 8, z], '#ffb066', .8, .014);

  const tmp = [];
  function update(t, cam) {
    rain.material.uniforms.uCam.value.copy(cam.position);
    for (const l of pool) l.d = l.p.distanceTo(cam.position) - 12 / l.w * .02 + (l.p.clone().sub(cam.position).dot(fwd.set(0, 0, -1).applyQuaternion(cam.quaternion)) < -8 ? 160 : 0);
    tmp.length = 0; tmp.push(...pool); tmp.sort((a, b) => a.d - b.d);
    const edge = tmp[S.LIGHTS].d; // fade by rank so the swap is invisible
    for (let i = 0; i < S.LIGHTS; i++) { const l = tmp[i], f = Math.min(1, Math.max(0, (edge - l.d) / 14)); S.U.uLP.value[i].set(l.p.x, l.p.y, l.p.z, l.w); S.U.uLC.value[i].copy(l.c).multiplyScalar(f); }
    for (let i = 0; i < nA; i++) { const a = av[i]; let z = (a.z + t * a.v) % 640; z = a.dir > 0 ? -500 + z : 140 - z; const near = Math.hypot(a.x - cam.position.x, a.y - cam.position.y, z - cam.position.z); o.position.set(a.x, a.y + Math.sin(t * 1.6 + a.b) * .18, z); o.scale.setScalar(1.15 * Math.min(1, Math.max(0, (near - 16) / 8))); o.rotation.set(0, a.dir > 0 ? Math.PI : 0, Math.sin(t + a.b) * .03); o.updateMatrix(); autos.setMatrixAt(i, o.matrix); }
    autos.instanceMatrix.needsUpdate = true;
    const k = t % 46; if (k < 23) train.position.set(-260 + k * 24, 23, -30); else train.position.set(260 - (k - 23) * 24, 30, -308);
  }
  const fwd = new THREE.Vector3();
  return { scene, signs, name, rain, update, setMirror: v => mirrorOn = v };
}
