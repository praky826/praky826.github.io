// One projection per project. Each is a diagram of what the project does.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { holoMat, pointMat, beamMat, U } from './shaders.js';
import { SITES } from './city.js';
import { LINES, LETTERS } from './koodu-logo.js';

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

// The Koodu logo as a flat projection that always faces the viewer
function logoPlane(color, h) {
  const c = document.createElement('canvas'); c.width = 668; c.height = 870;
  const x = c.getContext('2d'); x.translate(20, 20); x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 32; x.lineCap = x.lineJoin = 'round';
  for (const d of LINES) x.stroke(new Path2D(d));
  for (const d of LETTERS) x.fill(new Path2D(d), 'evenodd');
  const map = new THREE.CanvasTexture(c); map.anisotropy = 4;
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uMap: { value: map }, uC: { value: new THREE.Color(color) }, uOff: { value: new THREE.Vector2() }, uK: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform vec2 uOff; varying vec2 vUv; void main(){ vUv=uv; vec4 mv=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); mv.xy+=position.xy+uOff; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uC; uniform float uTime,uK; varying vec2 vUv;
      void main(){ float a=texture2D(uMap,vUv).a; float sc=.78+.22*sin(vUv.y*330.-uTime*3.); float bar=smoothstep(.95,1.,fract(vUv.y*.8-uTime*.14))*.35;
        gl_FragColor=vec4(uC*a*(sc+bar)*uK,1.); }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 668 / 870, h), mat); m.frustumCulled = false;
  return m;
}

// The logo as a nucleus, with small groups of people circling it, each in its own time
function koodu(color) {
  const g = new THREE.Group(), face = new THREE.Group(), CY = 8; face.position.y = CY; g.add(face);
  const logo = logoPlane('#edf1e8', 9), ghost = logoPlane('#ff4a2e', 9); ghost.material.uniforms.uOff.value.set(.16, 0); ghost.material.uniforms.uK.value = .3;
  face.add(ghost, logo);
  const body = new THREE.LatheGeometry([[.001, -1.5], [1.35, -1.5], [1.32, -1], [1.1, -.45], [.7, -.1], [.3, .02], [.001, .04]].map(p => new THREE.Vector2(...p)), 28), head = new THREE.SphereGeometry(.74, 24, 16); head.translate(0, .92, 0);
  const figure = mergeGeometries([body, head]);
  const PAIR = [[-.8, 0, .2, .6], [.85, -.15, -.2, .5]];
  const THREE_OF = [[-1.15, 0, -.3, .52], [1.15, 0, -.3, .52], [0, -.35, .5, .62]];
  const FOUR = [[-1.3, 0, -.2, .5], [1.3, 0, -.2, .5], [-.4, -.3, .5, .58], [.65, -.5, .7, .38]];
  // colour, across, up, tilt, speed, start, who: no two share a speed, a path or a start
  const groups = [
    ['#ffe3c4', 7.6, 6.4, 0, .31, .4, THREE_OF],
    ['#9df2e6', 8.6, 7.0, .35, -.19, 2.1, PAIR],
    ['#ffb041', 7.0, 6.6, -.3, .24, 3.6, FOUR],
    ['#ff6f9f', 8.2, 6.2, .15, -.37, 5.2, THREE_OF],
    ['#dcff8f', 7.3, 7.4, .5, .15, 1.3, PAIR],
    ['#ff5a3c', 9.0, 6.6, -.45, -.27, 4.4, THREE_OF],
  ].map(([hue, rx, ry, tilt, speed, start, who]) => {
    const cluster = new THREE.Group(), mat = holoMat(hue, { fill: .26, side: THREE.FrontSide });
    for (const [x, y, z, s] of who) { const m = new THREE.Mesh(figure, mat); m.position.set(x, y, z); m.scale.setScalar(s); cluster.add(m); }
    const pad = new THREE.Mesh(new THREE.TorusGeometry(2, .03, 5, 60), holoMat(hue, { fill: .7, k: .6 })); pad.rotation.x = Math.PI / 2; pad.position.y = -1.1; cluster.add(pad);
    face.add(cluster);
    return { cluster, rx, ry, tilt, speed, start };
  });
  g.userData = { r: 9.6, cy: CY, tick: (t, cam) => {
    // the ring of groups stays square to the viewer, so the logo is never hidden for long
    face.rotation.y = Math.atan2(cam.position.x - g.position.x, cam.position.z - g.position.z) - g.rotation.y;
    for (const { cluster, rx, ry, tilt, speed, start } of groups) {
      const a = start + t * speed, x = rx * Math.cos(a), y = ry * Math.sin(a), c = Math.cos(tilt), s = Math.sin(tilt);
      cluster.position.set(x * c - y * s, x * s + y * c + Math.sin(t * (1 + start * .2) + start) * .25, Math.sin(a) * 1.6);
    }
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
  return { H, link: curve, update(t, active, cam) {
    for (const [k, g] of Object.entries(H)) { g.visible = !active || active.has(k); if (!g.visible) continue; g.rotation.y = g.userData.base + g.userData.spin + Math.sin(t * .35) * .16; g.userData.tick(t, cam); }
    packs.forEach((m, i) => { const q = (m.userData.o + t * .07) % 1; curve.getPoint(i % 2 ? q : 1 - q, m.position); m.rotation.set(t, t * 1.3, 0); });
    rings.forEach(m => { const q = (m.userData.o + t * .16) % 1; m.scale.setScalar(1 + q * 30); m.material.opacity = (1 - q) * .7; });
  } };
}
