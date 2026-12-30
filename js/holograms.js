// One projection per project. Each is a diagram of what the project does.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { holoMat, pointMat, beamMat, U } from './shaders.js';
import { SITES } from './city.js';

const g1 = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s));
const withR = (arr) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(Array.from({ length: arr.length / 3 }, Math.random), 1)); return g; };

// A generic bust as a point scan (a mannequin, nobody in particular). y: 0 (shoulders) .. 13 (crown), face towards +x
const curveAt = (K, y) => { for (let i = 1; i < K.length; i++) if (y <= K[i][0]) { const [a, b] = [K[i - 1], K[i]], t = (y - a[0]) / (b[0] - a[0]), e = t * t * (3 - 2 * t); return a[1] + (b[1] - a[1]) * (t * .5 + e * .5); } return K[K.length - 1][1]; };
const FRONT = [[0, 2.6], [1.6, 2.2], [3, 1.3], [4.7, 1.15], [5.2, 1.9], [5.7, 2.55], [6.6, 2.5], [7.4, 2.55], [8.8, 2.6], [9.3, 2.5], [9.9, 2.85], [10.9, 2.75], [11.9, 2.1], [12.6, 1.1], [13, .1]];
const BACK = [[0, 2.7], [1.6, 2.5], [3, 1.7], [4.7, 1.45], [6.4, 1.6], [7.4, 2.3], [8.5, 3.2], [9.6, 3.75], [10.6, 3.65], [11.6, 2.95], [12.5, 1.6], [13, .1]];
const SIDE = [[0, 6.3], [1, 5.6], [2, 3.4], [3, 1.8], [4.6, 1.5], [5.7, 1.45], [6.6, 2.05], [8, 2.45], [9.6, 2.75], [10.8, 2.6], [11.9, 1.95], [12.6, 1.1], [13, .1]];
function bust(n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const y = i / n * 13, a = i * 2.399963, c = Math.cos(a), s = Math.sin(a), z = s * curveAt(SIDE, y);
    let x = c * curveAt(c > 0 ? FRONT : BACK, y);
    if (c > 0 && y > 5) { const w = Math.abs(z);
      x += g1(w, 0, .42) * (g1(y, 7.95, .3) * 1.25 + g1(y, 8.5, .42) * .7) + g1(w, 0, .62) * (g1(y, 7.05, .17) * .42 + g1(y, 6.62, .17) * .36 + g1(y, 5.85, .3) * .4) - g1(w, 1.05, .42) * g1(y, 9.2, .35) * .6 + g1(w, .9, .7) * g1(y, 9.75, .2) * .22; }
    out.push(x, y, z);
  }
  return out;
}

function alterEgo(color, n) {
  const g = new THREE.Group(), geo = withR(bust(n));
  const a = new THREE.Points(geo, pointMat(color, 1.25)), b = new THREE.Points(geo, pointMat('#ff4a2e', 1.25));
  a.position.set(-5.4, 0, 0); b.position.set(5.4, 0, 0); b.rotation.y = Math.PI;
  // threads of shared topics between the person and the twin
  const nodes = [], seg = []; for (let i = 0; i < 26; i++) nodes.push([(Math.random() - .5) * 3, 8.4 + Math.random() * 5.4, (Math.random() - .5) * 3]);
  nodes.forEach((p, i) => nodes.forEach((q, j) => { if (j > i && Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1.9) seg.push(...p, ...q); }));
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
  g.add(a, b, new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#7d6a55', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), new THREE.Points(withR(nodes.flat()), pointMat('#fff1dc', 3)));
  g.userData = { r: 8.8, cy: 6.8, tick: t => { b.position.y = Math.sin(t * .9) * .12; a.material.uniforms.uK.value = .8; b.material.uniforms.uK.value = .7 + .25 * Math.sin(t * .8); } };
  return g;
}

// A family around one phone: news travels in from each person, and out as a call to the grandparent at the top
function koodu(color) {
  const g = new THREE.Group(), C = new THREE.Vector3(0, 7, 0), warm = '#ff4a2e', add = (m, p) => { m.position.copy(p); g.add(m); return m; };
  // handset: a curved grip with an earpiece and a mouthpiece
  const grip = new THREE.TorusGeometry(3.6, .46, 12, 36, 1.3); grip.rotateZ(Math.PI / 2 - .65); grip.scale(1, 1, 1.25); grip.translate(0, -2.75, 0);
  const cup = sd => { const c = new THREE.CapsuleGeometry(.78, .55, 6, 20); c.rotateZ(sd * .12); c.translate(sd * 2.2, -.45, 0); return c; };
  const phone = add(new THREE.Mesh(mergeGeometries([grip, cup(-1), cup(1)]), holoMat(warm, { fill: .6, side: THREE.FrontSide })), C);
  const person = new THREE.LatheGeometry([[.001, -1.5], [1.35, -1.5], [1.32, -1], [1.1, -.45], [.7, -.1], [.3, .02], [.001, .04]].map(p => new THREE.Vector2(...p)), 28), head = new THREE.SphereGeometry(.74, 24, 16); head.translate(0, .92, 0);
  const figure = mergeGeometries([person, head]);
  const links = Array.from({ length: 5 }, (_, i) => {
    const a = Math.PI / 2 + i / 5 * Math.PI * 2, elder = i === 0, d = new THREE.Vector3(Math.cos(a), Math.sin(a), elder ? 0 : i % 2 ? .22 : -.22);
    const at = d.clone().multiplyScalar(6.5).add(C), from = d.clone().multiplyScalar(2.7).add(C), to = d.clone().multiplyScalar(4.7).add(C);
    add(new THREE.Mesh(figure, holoMat(elder ? '#fff1dc' : color, { fill: .34, side: THREE.FrontSide })), at).scale.setScalar([1.15, .8, 1.05, 1.05, .8][i]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(from, to), 1, .05, 5), holoMat(color, { fill: .8 })));
    const dots = [0, .5].map(o => { const m = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), holoMat(elder ? warm : '#fff1dc', { fill: 1.2 })); m.userData.o = o; g.add(m); return m; });
    return { a: elder ? from : to, b: elder ? to : from, dots };
  });
  // voice rings
  const rings = Array.from({ length: 3 }, (_, i) => { const m = add(new THREE.Mesh(new THREE.TorusGeometry(1, .014, 5, 90), holoMat(warm, { fill: .9 })), C); m.userData.o = i / 3; return m; });
  g.userData = { r: 8.4, cy: 7.2, tick: t => {
    phone.rotation.z = .62 + Math.sin(t * 9) * .035 * Math.max(0, Math.sin(t * 1.1));
    for (const { a, b, dots } of links) for (const m of dots) m.position.lerpVectors(a, b, (m.userData.o + t * .32) % 1);
    for (const m of rings) { const q = (m.userData.o + t * .2) % 1; m.scale.setScalar(2.7 + q * 5); m.material.uniforms.uK.value = Math.sin(q * Math.PI) * .8; }
  } };
  return g;
}

// QR-like voxel sheet (ornamental: it is not a scannable code) opening around a clinic cross
function doseDoctor(color) {
  const g = new THREE.Group(), n = 23, cells = []; const fin = (x, y) => { const m = Math.max(Math.abs(x - 3), Math.abs(y - 3)); return m === 3 || m <= 1; };
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) { const cx = Math.abs(x - 11), cy = Math.abs(y - 11); if (cx < 5 && cy < 5) continue; const a = x < 8 && y < 8, b = x > 14 && y < 8, c = x < 8 && y > 14; const on = a ? (x < 7 && y < 7 && fin(x, y)) : b ? (x > 15 && y < 7 && fin(x - 16, y)) : c ? (x < 7 && y > 15 && fin(x, y - 16)) : rnd() > .5; if (on) cells.push([x, y]); }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.52, .52, .52), holoMat(color, { fill: .5, side: THREE.FrontSide }), cells.length), o = new THREE.Object3D(); im.frustumCulled = false;
  const cross = new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(1.7, 5, 1.7), new THREE.BoxGeometry(5, 1.7, 1.7)]), holoMat('#ff4a2e', { fill: .42, side: THREE.FrontSide })); cross.position.y = 7.4;
  g.add(im, cross);
  g.userData = { r: 8.4, cy: 7.4, tick: t => { cross.rotation.y = t * .7; cells.forEach(([x, y], i) => { o.position.set((x - 11) * .6, 7.4 + (11 - y) * .6, Math.sin(Math.hypot(x - 11, y - 11) * .6 - t * 1.4) * .75); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; } };
  return g;
}

// Capsule inside a ring of doses: a day of medication as an orbit
function doseDost(color) {
  const g = new THREE.Group(), cap = new THREE.Group(), r = 1.9, H = 3.2;
  const half = (c, fill) => { const p = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; p.push(new THREE.Vector2(Math.max(.001, Math.sin(a) * r), H + r - (r - Math.cos(a) * r))); } p.push(new THREE.Vector2(r, .12)); return new THREE.Mesh(new THREE.LatheGeometry(p, 40), holoMat(c, { fill })); };
  const top = half(color, .3), bot = half('#fff1dc', .1); bot.rotation.x = Math.PI; cap.add(top, bot);
  const grains = []; for (let i = 0; i < 240; i++) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * 1.4; grains.push(Math.cos(a) * q, -Math.random() * 4.2 - .2, Math.sin(a) * q); }
  cap.add(new THREE.Points(withR(grains), pointMat('#ffb041', 2.4))); cap.position.y = 7.2; cap.rotation.z = -.5;
  const orbit = new THREE.Group(); orbit.position.y = 7.2; orbit.rotation.set(.32, 0, .16);
  for (const [R0, k] of [[7.4, .5], [7.9, .25]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(R0, .045, 6, 120), holoMat(color, { fill: .9, k })); t.rotation.x = Math.PI / 2; orbit.add(t); }
  const pg = new THREE.CapsuleGeometry(.34, .8, 6, 14), pills = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(pg, holoMat(i % 3 ? color : '#ffb041', { fill: i % 3 ? .25 : .8, side: THREE.FrontSide })); const a = i / 12 * 6.283; m.position.set(Math.cos(a) * 7.65, 0, Math.sin(a) * 7.65); pills.push(m); orbit.add(m); }
  g.add(cap, orbit);
  g.userData = { r: 8.4, cy: 7.2, tick: t => { cap.rotation.y = t * .4; orbit.rotation.y = t * .22; pills.forEach((p, i) => p.rotation.z = t * .8 + i); } };
  return g;
}

export function buildHolograms(scene, { mobile }) {
  const H = {}; const make = { koodu, alterego: c => alterEgo(c, mobile ? 4200 : 8000), dosedoctor: doseDoctor, dosedost: doseDost };
  const face = { koodu: -.6, alterego: .68, dosedoctor: -.62, dosedost: .7 };
  for (const [k, f] of Object.entries(make)) { const s = SITES[k], g = f(s.hue); g.position.set(s.p[0], s.roof + 2.2, s.p[2]); g.rotation.y = face[k]; g.userData.base = face[k]; g.userData.spin = 0; scene.add(g); H[k] = g; }
  // the two halves of one system: a live link between the clinic and the companion app
  const a = SITES.dosedoctor, b = SITES.dosedost, A = new THREE.Vector3(a.p[0], a.roof + 9.6, a.p[2]), Bv = new THREE.Vector3(b.p[0], b.roof + 9.4, b.p[2]);
  const mid = A.clone().lerp(Bv, .5); mid.y += 13; const curve = new THREE.QuadraticBezierCurve3(A, mid, Bv);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, .07, 5), holoMat('#ffe9cf', { fill: .7, k: .7 })));
  const packs = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.55, .55, .55), holoMat(i % 2 ? a.hue : b.hue, { fill: 1.2 })); m.userData.o = i / 7; scene.add(m); return m; });
  // uplink pulses
  const u = SITES.uplink, rings = Array.from({ length: 4 }, (_, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .02, 4, 90), new THREE.MeshBasicMaterial({ color: u.hue, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = Math.PI / 2; m.position.set(u.p[0], u.roof + 56, u.p[2]); m.userData.o = i / 4; scene.add(m); return m; });
  return { H, link: curve, update(t, active) {
    for (const [k, g] of Object.entries(H)) { g.visible = !active || active.has(k); if (!g.visible) continue; g.userData.tick(t); g.rotation.y = g.userData.base + g.userData.spin + Math.sin(t * .35) * .16; }
    packs.forEach((m, i) => { const q = (m.userData.o + t * .07) % 1; curve.getPoint(i % 2 ? q : 1 - q, m.position); m.rotation.set(t, t * 1.3, 0); });
    rings.forEach(m => { const q = (m.userData.o + t * .16) % 1; m.scale.setScalar(1 + q * 30); m.material.opacity = (1 - q) * .7; });
  } };
}
