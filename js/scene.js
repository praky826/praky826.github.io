// Scene, camera travel, spinning, planting. UI wiring lives in main.js.
import * as T from '../vendor/three.min.js';
import { Kit, toon, dirOf } from './kit.js';
import { home, alter, fin, doctor, dost, skills, post, sun, rocket } from './worlds.js';

const TAU = Math.PI * 2, D = Math.PI / 180;
const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const pop = (t) => (t >= 1 ? 1 : 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2));
const turn = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
const lerp = (a, b, t) => a + (b - a) * t;

// id, builder, bearing (degrees), orbit radius, height
const MAP = [
  ['about', home, 10, 10.5, -.6], ['alter-ego', alter, 67, 12.7, -.6], ['finvista', fin, 124, 16.6, .6], ['dose-doctor', doctor, 165, 15.6, 1.2],
  ['dosedost', dost, 210, 16.2, 1.2], ['skills', skills, 268, 10.9, .6], ['contact', post, 318, 13.4, -.6],
];

export function createScene(canvas, { reduced, onPin }) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .5, 220);
  scene.fog = new T.Fog('#ffe2a0', 60, 120);
  const hemi = new T.HemisphereLight('#fffaf0', '#f3bfa6', 2.2); scene.add(hemi);
  const key = new T.DirectionalLight('#fff0d2', 2.5); key.castShadow = true; key.shadow.mapSize.set(1536, 1536); key.shadow.bias = -.0012; key.shadow.normalBias = .03; scene.add(key, key.target);

  const star = sun(); scene.add(star);
  const worlds = MAP.map(([id, make, az, R, y], i) => {
    const w = make(); Object.assign(w, { id, az: az * D, R, y, yaw: 0, tilt: 0, vy: 0, pitch: 0, i, plants: [], born: 0 });
    w.group.traverse((o) => { o.userData.world = w; }); scene.add(w.group); return w;
  });
  const byId = Object.fromEntries(worlds.map((w) => [w.id, w]));

  // dotted orbit
  const dots = new Kit(); for (let i = 0; i < 96; i++) dots.ball(.075, '#fff6dc', [0, 0, 0], 0);
  const dotMat = new T.MeshBasicMaterial({ color: '#fff3cf' }), dotG = new T.IcosahedronGeometry(.085, 0), orbit = new T.InstancedMesh(dotG, dotMat, 190); orbit.frustumCulled = false; scene.add(orbit);
  // little plus-stars far away
  const bits = new Kit().box(.5, .1, .1, '#fff', [0, 0, 0]).box(.1, .5, .1, '#fff', [0, 0, 0]).geo(), bit = new T.InstancedMesh(bits, new T.MeshBasicMaterial({ color: '#fff7dd', fog: false }), 90); bit.frustumCulled = false; scene.add(bit);
  const O = new T.Object3D(), V = new T.Vector3(), V2 = new T.Vector3(), V3 = new T.Vector3();
  for (let i = 0; i < 90; i++) { const a = i * 2.39996, y = Math.sin(i * 12.9) * 26; O.position.set(Math.sin(a) * (44 + i % 17), y, Math.cos(a) * (44 + i % 17)); O.rotation.set(0, a, 0); O.scale.setScalar(.5 + (i * 7 % 10) / 9); O.updateMatrix(); bit.setMatrixAt(i, O.matrix); }

  // data shuttles between Dose Doctor and DoseDost
  const shuttle = [0, 1, 2, 3, 4, 5].map((i) => { const m = new Kit().pill(.13, .24, i % 2 ? '#ff86ac' : '#1fa294', '#fffdf6').mesh(); scene.add(m); return m; });
  const ship = rocket(); scene.add(ship); ship.scale.setScalar(1.25);
  const puffM = new T.MeshLambertMaterial({ color: '#fffaf0', flatShading: true, emissive: '#7a5a48' }), puffs = Array.from({ length: 26 }, () => { const m = new T.Mesh(new T.IcosahedronGeometry(.17, 0), puffM); m.visible = false; m.userData.t = 1; scene.add(m); return m; });

  let W = 1, H = 1, phone = false, sx = 1, sz = 1, cur = 'system', running = false, raf = 0, last = 0, time = 0, sway = 0, swayV = 0, pinch = 1;
  const now = { t: new T.Vector3(), az: 0, el: .4, d: 60, ox: 0, oy: 0 }, from = { t: new T.Vector3() }, goal = { t: new T.Vector3() };
  const fly = { p: 1, dur: 2.5, from: new T.Vector3(), bump: 0, cb: null, half: null };
  const fogTo = new T.Color('#ffe2a0');

  function layout() {
    phone = W <= 820; sx = phone ? .72 : .84; sz = phone ? 1 : 1;
    if (phone && W / H > .8) { sx = .9; sz = 1; }
    for (const w of worlds) { w.group.position.set(Math.sin(w.az) * w.R * sx, w.y, Math.cos(w.az) * w.R * sz); w.face = Math.atan2(w.group.position.x, w.group.position.z); }
    for (let i = 0; i < 190; i++) { const a = i / 190 * TAU; O.position.set(Math.sin(a) * 14.6 * sx, -.2, Math.cos(a) * 14.6 * sz); O.rotation.set(0, 0, 0); O.scale.setScalar(worlds.some((w) => w.group.position.distanceTo(O.position) < (w.view || w.r) * 1.75) ? 0 : 1); O.updateMatrix(); orbit.setMatrixAt(i, O.matrix); }
    orbit.instanceMatrix.needsUpdate = true;
  }
  const tan = Math.tan(15 * D);
  function aim(id, out) {
    if (id === 'system') {
      out.t.set(0, 0, 0); out.az = 0;
      if (phone) { out.el = .86; out.d = Math.max(H * 11.6 / (tan * W), H * 21 / (tan * (H - (H < 700 ? 325 : 400))) * .82); out.ox = 0; out.oy = -.195; }
      else { out.el = .5; out.d = Math.max(13.6 / (tan * (W / H) * .56), 51); out.ox = -.185; out.oy = H < 760 ? .012 : -.012; if (H < 760) out.d *= 1.05; }
      return out;
    }
    const w = byId[id]; out.t.copy(w.group.position); out.az = w.face; out.el = .22;
    const R = w.view || w.r, px = phone ? Math.min(W * .3, H * .148) : Math.min(H * .285, W * .19);
    out.d = R * H / (2 * tan * px); out.ox = phone ? 0 : -.235; out.oy = phone ? .235 : -.035; if (!phone) out.t.y += .1;
    return out;
  }
  function size() {
    W = innerWidth; H = innerHeight; gl.setPixelRatio(Math.min(devicePixelRatio || 1, W < 821 ? 1.75 : 2)); gl.setSize(W, H, false); cam.aspect = W / H; layout(); aim(cur, goal);
    if (fly.p >= 1) copy(goal, now);
  }
  const copy = (a, b) => { b.t.copy(a.t); b.az = a.az; b.el = a.el; b.d = a.d; b.ox = a.ox; b.oy = a.oy; };

  function go(id, { half, done, instant } = {}) {
    const prev = byId[cur]; if (prev) prev.vy = 0;
    cur = id; copy(now, from); aim(id, goal); fly.from.copy(ship.position); fly.half = half; fly.cb = done; pinch = 1; sway = swayV = 0;
    const w = byId[id]; if (w) { w.yaw = turn(w.yaw); w.home = instant ? 0 : -1.5; w.yaw = w.home; w.tilt = 0; w.vy = 0; w.to = 0; }
    const dist = from.t.distanceTo(goal.t); fly.dur = 1.9 + Math.min(dist, 30) * .035; fly.bump = Math.min(14, 4 + dist * .4);
    fly.p = instant ? 1 : 0; if (instant) { copy(goal, now); half?.(); done?.(); fly.half = fly.cb = null; frame(0, true); }
  }
  const fog = (c) => { fogTo.set(c); if (reduced()) scene.fog.color.copy(fogTo); };

  function face(pin) {
    const w = byId[cur]; if (!w) return; w.to = turn(-pin.lon * D - w.yaw) + w.yaw; w.vy = 0; pin.t = time; w.idle = 0;
    if (reduced()) { w.yaw = w.to; frame(0, true); }
  }

  /* pointer: drag to spin, tap to select, tap the ground to grow something */
  const ray = new T.Raycaster(), ptr = new T.Vector2(), touches = new Map(); let down = null, gap = 0;
  const pick = (x, y) => {
    ptr.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(ptr, cam);
    const w = byId[cur], hit = ray.intersectObjects(w ? [w.group] : worlds.map((q) => q.group), true).find((h) => h.object.visible); return hit && { ...hit, world: hit.object.userData.world, pin: hit.object.userData.pin };
  };
  canvas.addEventListener('pointerdown', (e) => {
    touches.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch {}
    if (touches.size === 2) { const [a, b] = [...touches.values()]; gap = Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch; down = null; return; }
    down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, move: 0 }; canvas.classList.add('grab');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch = Math.min(1.7, Math.max(.75, Math.hypot(a[0] - b[0], a[1] - b[1]) / gap)); return; }
    if (!down) { if (e.pointerType === 'mouse' && fly.p >= 1) { const h = pick(e.clientX, e.clientY); canvas.classList.toggle('point', !!h && (cur === 'system' || !!h.pin)); api.hover = cur === 'system' ? h?.world : null; } return; }
    const dx = e.clientX - down.lx, dy = e.clientY - down.ly; down.lx = e.clientX; down.ly = e.clientY; down.move += Math.abs(dx) + Math.abs(dy);
    if (down.move < 6) return;
    const w = byId[cur];
    if (w) { w.to = null; w.yaw += dx * .0062; w.vy = Math.max(-2.2, Math.min(2.2, dx * .37)); w.tilt = Math.min(.75, Math.max(-.5, w.tilt + dy * .004)); w.idle = 0; } else { sway = Math.min(.7, Math.max(-.7, sway - dx * .0022)); swayV = 1; }
    if (reduced()) frame(0, true);
  });
  const up = (e) => {
    touches.delete(e.pointerId); canvas.classList.remove('grab'); if (!down) return; const d = down; down = null; if (d.move > 8 || e.type === 'pointercancel' || fly.p < 1) return;
    const h = pick(e.clientX, e.clientY); if (!h) return onPin({ type: 'sky' });
    if (cur === 'system') return onPin({ type: 'world', world: h.world });
    if (h.pin) return onPin({ type: 'pin', pin: h.pin });
    if (h.object === h.world.planet.mesh) { plant(h.world, h.point); onPin({ type: 'plant', count: h.world.plants.length }); }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  function plant(w, point) {
    const p = w.spin.worldToLocal(point.clone()), n = p.clone().normalize(), lat = Math.asin(n.y) / D, lon = Math.atan2(n.x, n.z) / D;
    const m = w.grow[(Math.random() * w.grow.length) | 0]().mesh(); w.planet.put(m, lat, lon, Math.random() * 360); m.userData = { world: w, s: 1.15 + Math.random() * .5, t: time }; m.scale.setScalar(reduced() ? m.userData.s : .001);
    w.spin.add(m); w.plants.push(m); if (w.plants.length > 60) { const o = w.plants.shift(); w.spin.remove(o); o.geometry.dispose(); } if (reduced()) frame(0, true);
  }

  const project = (v) => { v.project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z]; };
  function pinAt(pin, w) {
    pin.holder.updateWorldMatrix(true, false); V.set(0, pin.top, 0).applyMatrix4(pin.holder.matrixWorld);
    w.group.getWorldPosition(V2); V3.copy(V).sub(V2).setY(0).normalize(); const front = V3.dot(V2.set(Math.sin(now.az), 0, Math.cos(now.az))); const [x, y] = project(V); return { x, y, front };
  }
  function nameAt(w) { const dirUp = V2.set(0, 1, 0).applyQuaternion(cam.quaternion); V.copy(w.group.position).addScaledVector(dirUp, -(w.view ? 3.4 : w.r * 1.12)); const [x, y] = project(V); return { x, y }; }

  function shipSpot(id, t, out) {
    const w = byId[id], a = t * .55, c = w ? w.group.position : V3.set(0, 0, 0), R = w ? (w.view ? 5 : w.r * 1.52) : 5.2;
    return out.set(Math.sin(a) * R, Math.sin(a) * R * .3 + (w ? w.r * .35 : 1), Math.cos(a) * R).add(c);
  }
  let puffI = 0, puffT = 0; const ctrl = new T.Vector3(), prevShip = new T.Vector3(), right = new T.Vector3();

  function frame(dt, still) {
    const calm = reduced(); if (!calm) time += dt;
    if (fly.p < 1) {
      fly.p = Math.min(1, fly.p + dt / fly.dur); const e = ease(fly.p), b = Math.sin(e * Math.PI);
      now.t.lerpVectors(from.t, goal.t, e); now.az = from.az + turn(goal.az - from.az) * e; now.el = lerp(from.el, goal.el, e) + b * .1; now.d = lerp(from.d, goal.d, e) + b * fly.bump; now.ox = lerp(from.ox, goal.ox, e); now.oy = lerp(from.oy, goal.oy, e);
      const w = byId[cur]; if (w && w.to != null) w.yaw = lerp(w.home || 0, 0, e);
      if (fly.p > .52 && fly.half) { fly.half(); fly.half = null; } if (fly.p >= 1) { now.az = goal.az; fly.cb?.(); fly.cb = null; }
    }
    scene.fog.color.lerp(fogTo, calm ? 1 : Math.min(1, dt * 2.6));
    const aw = byId[cur];
    for (const w of worlds) {
      if (!calm || still) w.tick(time, dt);
      const k = calm ? 1 : pop(Math.min(1, Math.max(0, (time - .25 - w.i * .11) / .8))), hov = cur === 'system' ? (api.hover === w ? .98 : .88) : w === aw ? 1 : .55; w.hs = lerp(w.hs || 1, hov, calm || still ? 1 : Math.min(1, dt * (cur === 'system' && fly.p >= 1 ? 10 : 2.6))); w.group.scale.setScalar(Math.max(.001, k * w.hs));
      if (w === aw && fly.p >= 1) {
        if (w.to != null) w.yaw = lerp(w.yaw, w.to, 1 - Math.exp(-dt * 6));
        else if (!down) { w.yaw += w.vy * dt; w.vy *= Math.exp(-dt * 2.4); }
      } else if (w !== aw && !calm) w.yaw += dt * .09;
      w.spin.rotation.set(0, 0, 0); w.group.rotation.set(0, 0, 0); w.spin.rotation.y = w.face + w.yaw + (w === aw ? Math.sin(time * .35) * .09 : 0);
      for (const p of w.pins) { const q = (time - p.t) / .7; if (q >= 0 && q < 1.05) { const s = q >= 1 ? 0 : Math.sin(q * Math.PI * 3) * (1 - q) * .2; p.base ??= p.holder.scale.x; p.holder.scale.set(p.base * (1 - s), p.base * (1 + s), p.base * (1 - s)); } }
      for (const m of w.plants) { const q = (time - m.userData.t) / .6; if (q < 1.1 && !calm) m.scale.setScalar(Math.max(.001, m.userData.s * pop(Math.min(1, q)))); }
    }
    if (!down && swayV && cur === 'system') { sway *= Math.exp(-dt * .25); }
    const az = now.az + (cur === 'system' ? sway + (calm ? 0 : Math.sin(time * .12) * .07) : 0), el = Math.min(1.35, Math.max(-.2, now.el + (aw ? aw.tilt : 0))), d = now.d / pinch;
    cam.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d).add(now.t); cam.lookAt(now.t);
    cam.setViewOffset(W, H, now.ox * W, now.oy * H, W, H); cam.updateMatrixWorld();
    scene.fog.near = d + 9; scene.fog.far = d + 46;
    // the light rides with the camera so every world is lit like a tabletop toy
    right.set(Math.cos(az), 0, -Math.sin(az)); key.target.position.copy(now.t); key.position.copy(now.t).addScaledVector(right, -16).add(V.set(Math.sin(az) * 24, 15, Math.cos(az) * 23));
    const ext = aw && fly.p > .6 ? aw.r * 2 + 1.5 : 22; if (key.shadow.camera.right !== ext) { Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 80 }); key.shadow.camera.updateProjectionMatrix(); }
    star.quaternion.copy(cam.quaternion); const ss = (phone ? .82 : 1) * (cur === 'system' ? 1 : .62); star.scale.setScalar(calm || still ? ss : lerp(star.scale.x, ss, Math.min(1, dt * 2.6))); if (!calm) star.userData.rays.rotation.z = time * .12;

    const A = byId['dose-doctor'].group.position, B = byId.dosedost.group.position; shuttle.forEach((m, i) => { const u = ((calm ? .1 : time * .07) + i / 6) % 1, back = i % 2, q = back ? 1 - u : u; m.position.lerpVectors(A, B, q); m.position.y += Math.sin(q * Math.PI) * 5.2 + (back ? .7 : 0); m.rotation.set(time + i, 0, 1.2); m.scale.setScalar(1.3 * Math.min(1, Math.sin(q * Math.PI) * 3)); });

    prevShip.copy(ship.position); shipSpot(cur, calm ? 1 : time, V);
    if (fly.p < 1) { const e = ease(Math.min(1, fly.p * 1.06)); ctrl.lerpVectors(fly.from, V, .5); ctrl.y += 7; ship.position.copy(fly.from).multiplyScalar((1 - e) * (1 - e)).addScaledVector(ctrl, 2 * e * (1 - e)).addScaledVector(V, e * e); } else ship.position.copy(V);
    if (dt && ship.position.distanceToSquared(prevShip) > 1e-7) { V2.copy(ship.position).multiplyScalar(2).sub(prevShip); ship.lookAt(V2); }
    puffT += dt; if (!calm && puffT > (fly.p < 1 ? .035 : .16)) { puffT = 0; const m = puffs[puffI++ % puffs.length]; m.position.copy(ship.position).addScaledVector(V2.set(0, 0, -1).applyQuaternion(ship.quaternion), .8); m.userData.t = 0; m.visible = true; }
    for (const m of puffs) if (m.visible) { m.userData.t += dt / 1.1; const q = m.userData.t; if (q >= 1) m.visible = false; else m.scale.setScalar((1 - q) * (.6 + q * 1.8)); }
    gl.render(scene, cam); api.after?.();
  }
  function loop(ms) { if (!running) return; raf = requestAnimationFrame(loop); const dt = Math.min(.1, (ms - last) / 1000 || 0); last = ms; frame(dt); }
  const api = {
    worlds, byId, go, fog, face, size, pinAt, nameAt, hover: null, flying: () => fly.p < 1, dragging: () => !!down, phone: () => phone, camera: cam, renderer: gl, scene, star, bit, orbit, ship, shuttle, puffs,
    start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); }, stop() { running = false; cancelAnimationFrame(raf); },
    /** used by tools/stills to render the page-mode pictures */
    still(id, w, h) {
      this.stop(); const solo = byId[id]; scene.traverse((o) => { if (o.isInstancedMesh && (o === bit)) o.visible = false; }); for (const q of worlds) q.group.visible = !solo || q === solo; star.visible = orbit.visible = !solo; ship.visible = !solo; [...shuttle, ...puffs].forEach((m) => { m.visible = !solo && m.visible; });
      cur = id; W = w; H = h; gl.setPixelRatio(1); gl.setSize(w, h, false); cam.aspect = w / h; layout(); aim(id, goal); goal.ox = goal.oy = 0; if (solo) goal.d = (solo.view ? 5.4 : Math.max(solo.r * 1.5, id === 'alter-ego' || id === 'finvista' ? 5.4 : 0)) / tan * 1.02; else { goal.d = 74; } fly.p = 1; copy(goal, now); time = 30; for (const q of worlds) { q.yaw = 0; q.to = 0; } scene.fog.far = 999; frame(0, true); gl.render(scene, cam); return canvas.toDataURL('image/png');
    },
  };
  gl.compile(scene, cam); size(); copy(goal, now); shipSpot('system', 0, ship.position);
  return api;
}
