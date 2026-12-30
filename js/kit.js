// Tiny modelling kit: every object on the site is built from primitives and
// merged into one flat-shaded, vertex-coloured mesh. No model files.
import * as T from '../vendor/three.min.js';

export const toon = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export const glass = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.55 });

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(x, y, z, s) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const smooth = (t) => t * t * (3 - 2 * t);
export function noise(x, y, z, s = 1) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const u = smooth(x - X), v = smooth(y - Y), w = smooth(z - Z);
  const l = (a, b, t) => a + (b - a) * t;
  const h = (i, j, k) => hash(X + i, Y + j, Z + k, s);
  return l(
    l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v),
    l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
}

const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3();
const v3 = new T.Vector3();

export class Kit {
  constructor() { this.pos = []; this.col = []; }
  /** add a geometry: p = position, r = rotation, s = scale (number or [x,y,z]) */
  add(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    M.compose(P.set(...p), Q.setFromEuler(E.set(...r)), Array.isArray(s) ? S.set(...s) : S.set(s, s, s));
    const g = geo.index ? geo.toNonIndexed() : geo;
    const a = g.attributes.position, c = new T.Color(color);
    for (let i = 0; i < a.count; i++) {
      v3.fromBufferAttribute(a, i).applyMatrix4(M);
      this.pos.push(v3.x, v3.y, v3.z);
      this.col.push(c.r, c.g, c.b);
    }
    return this;
  }
  box(w, h, d, c, p, r, s) { return this.add(new T.BoxGeometry(w, h, d), c, p, r, s); }
  cyl(a, b, h, c, p, r, n = 10, s) { return this.add(new T.CylinderGeometry(a, b, h, n), c, p, r, s); }
  cone(a, h, c, p, r, n = 7, s) { return this.add(new T.ConeGeometry(a, h, n), c, p, r, s); }
  ball(a, c, p, d = 1, s, r) { return this.add(new T.IcosahedronGeometry(a, d), c, p, r, s); }
  ring(a, t, c, p, r, n = 24, arc = Math.PI * 2, s) { return this.add(new T.TorusGeometry(a, t, 6, n, arc), c, p, r, s); }
  /** two-tone capsule, c1 on top */
  pill(a, len, c1, c2, p = [0, 0, 0], r = [0, 0, 0]) {
    const cap = () => new T.SphereGeometry(a, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), k = new Kit();
    k.add(cap(), c1, [0, len / 2, 0]).cyl(a, a, len / 2, c1, [0, len / 4, 0], undefined, 10)
      .cyl(a, a, len / 2, c2, [0, -len / 4, 0], undefined, 10).add(cap(), c2, [0, -len / 2, 0], [Math.PI, 0, 0]);
    return this.kit(k, new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(1, 1, 1)));
  }
  /** merge another kit, transformed */
  kit(k, m) {
    for (let i = 0; i < k.pos.length; i += 3) {
      v3.set(k.pos[i], k.pos[i + 1], k.pos[i + 2]).applyMatrix4(m);
      this.pos.push(v3.x, v3.y, v3.z); this.col.push(k.col[i], k.col[i + 1], k.col[i + 2]);
    }
    return this;
  }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
  mesh(mat = toon) {
    const m = new T.Mesh(this.geo(), mat);
    m.castShadow = mat === toon; m.receiveShadow = true;
    return m;
  }
}

const D2R = Math.PI / 180;
export const dirOf = (lat, lon) => new T.Vector3(
  Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R), Math.cos(lat * D2R) * Math.cos(lon * D2R));
export const quatOf = (lat, lon, turn = 0) => new T.Quaternion()
  .setFromEuler(new T.Euler((90 - lat) * D2R, lon * D2R, 0, 'YXZ'))
  .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), turn * D2R));

/** A little planet with terrain. `pads` are flat building plots: [lat, lon, radius]. */
export class Planet {
  constructor({ r, seed, bands, amp = 0.16, freq = 1.7, sea = 0.44, detail = 15, pads = [] }) {
    Object.assign(this, { r, seed, amp, freq, sea });
    this.pads = pads.map(([a, o, w]) => [dirOf(a, o), Math.cos((w / r))]);
    const g = new T.IcosahedronGeometry(r, detail), a = g.attributes.position;
    const col = new Float32Array(a.count * 3), rand = rng(seed), v = new T.Vector3(), c = new T.Color();
    for (let i = 0; i < a.count; i += 3) {
      let h = 0;
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(a, i + k).normalize();
        const e = this.height(v); h += e / 3;
        v.multiplyScalar(r * (1 + e)); a.setXYZ(i + k, v.x, v.y, v.z);
      }
      let b = bands[bands.length - 1];
      for (const x of bands) if (h <= x[0]) { b = x; break; }
      c.set(b[1]).offsetHSL(0, 0, (rand() - 0.5) * 0.045);
      for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.computeVertexNormals();
    this.mesh = new T.Mesh(g, toon);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }
  height(d) {
    const f = this.freq, s = this.seed;
    let n = noise(d.x * f + 9, d.y * f + 9, d.z * f + 9, s) * 0.7 + noise(d.x * f * 2.3 + 5, d.y * f * 2.3 + 5, d.z * f * 2.3 + 5, s + 1) * 0.3;
    let h = Math.max(0, n - this.sea) * this.amp * 2.4;
    for (const [p, w] of this.pads) {
      const k = d.dot(p), e = 1 - (1 - w) * 2.2;
      const t = Math.min(1, Math.max(0, (k - e) / (w - e)));
      h += (0.03 - h) * smooth(t);
    }
    return h;
  }
  at(lat, lon) { const d = dirOf(lat, lon); return d.multiplyScalar(this.r * (1 + this.height(d.clone()))); }
  matrix(lat, lon, turn = 0, s = 1, sink = 0) {
    const p = this.at(lat, lon); p.addScaledVector(p.clone().normalize(), -sink);
    return new T.Matrix4().compose(p, quatOf(lat, lon, turn), new T.Vector3(s, s, s));
  }
  put(obj, lat, lon, turn = 0, s = 1) {
    this.matrix(lat, lon, turn, s, 0.03).decompose(obj.position, obj.quaternion, obj.scale);
    return obj;
  }
}
