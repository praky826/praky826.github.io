// The worlds themselves. Each returns { group, r, pins, tick, grow }.
import * as T from '../vendor/three.min.js';
import { Kit, Planet, toon, glass, rng, dirOf } from './kit.js';

const TAU = Math.PI * 2;
const C = {
  cream: '#fff4dc', white: '#fffdf6', plum: '#4a1d3a', coral: '#f0563d', red: '#e0403f', gold: '#ffc533', amber: '#f59a23',
  leaf: '#5fb04c', leafD: '#3d8a4a', leafL: '#9ccf55', bark: '#9a5a3c', teal: '#1fa294', tealD: '#12766f', sky: '#7cc9e8',
  blue: '#3e7fd6', pink: '#ff8fae', lilac: '#b98be0', violet: '#7d4fc4', stone: '#d9c7b8', slate: '#5a6478', ink: '#2b2140',
};

/* ---------- small growable things ---------- */
const tree = (a = C.leaf, b = C.leafL) => new Kit().cyl(.05, .07, .3, C.bark, [0, .13, 0], undefined, 6).ball(.24, a, [0, .43, 0]).ball(.15, b, [.13, .56, .06]);
const pine = (a = C.leafD) => new Kit().cyl(.05, .06, .2, C.bark, [0, .1, 0], undefined, 6).cone(.25, .34, a, [0, .32, 0]).cone(.19, .3, a, [0, .5, 0]).cone(.12, .24, C.leaf, [0, .67, 0]);
const flower = (c = C.pink) => { const k = new Kit().cyl(.018, .018, .24, C.leafD, [0, .12, 0], undefined, 5); for (let i = 0; i < 5; i++) k.ball(.055, c, [Math.cos(i / 5 * TAU) * .075, .26, Math.sin(i / 5 * TAU) * .075], 0); return k.ball(.05, C.gold, [0, .28, 0], 0); };
const crystal = (c) => new Kit().add(new T.OctahedronGeometry(.17), c, [0, .2, 0], [0, 0, .12], [.7, 1.5, .7]).add(new T.OctahedronGeometry(.11), c, [.13, .1, .05], [0, .4, -.4], [.7, 1.5, .7]);
const coins = (n = 4) => { const k = new Kit(); for (let i = 0; i < n; i++) k.cyl(.16, .16, .065, i % 2 ? C.gold : C.amber, [Math.sin(i * 2) * .018, .04 + i * .072, 0], undefined, 12); return k; };
const pillShroom = (a = C.coral, b = C.white) => new Kit().cyl(.045, .06, .26, C.cream, [0, .13, 0], undefined, 6).pill(.12, .2, a, b, [0, .34, 0], [0, 0, 1.25]);
const plusBush = () => new Kit().cyl(.03, .04, .2, C.bark, [0, .1, 0], undefined, 5).box(.13, .36, .13, C.teal, [0, .36, 0]).box(.36, .13, .13, C.teal, [0, .36, 0]);
const bolt = (c) => new Kit().cyl(.05, .05, .24, C.stone, [0, .12, 0], undefined, 8).cyl(.13, .13, .1, c, [0, .26, 0], undefined, 6);
const letter = (c = C.white) => new Kit().cyl(.02, .02, .2, C.bark, [0, .1, 0], undefined, 5).box(.34, .23, .04, c, [0, .32, 0]).add(new T.ConeGeometry(.17, .12, 3), C.coral, [0, .375, .022], [Math.PI, 0, 0], [1, 1, .12]);

const cloud = (c = C.white) => new Kit().ball(.32, c, [0, 0, 0]).ball(.24, c, [.32, -.05, .04]).ball(.22, c, [-.31, -.06, 0]).ball(.18, c, [.08, .1, .2]).mesh();

/* ---------- world assembly ---------- */
function world(opt, build) {
  const planet = new Planet(opt), group = new T.Group(), spin = new T.Group();
  spin.add(planet.mesh); group.add(spin);
  const w = { group, spin, planet, r: opt.r, pins: [], ticks: [], grow: [() => tree(), () => pine()], bounce: [] };
  const rand = rng(opt.seed * 7 + 3), scatter = new Kit();
  w.sow = (makers, n, { min = .012, max = 1, lat = [-70, 80], s = [.8, 1.25], clear = 1 } = {}) => {
    const protos = makers.map((m) => m()); let tries = 0;
    while (n > 0 && tries++ < 900) {
      const a = lat[0] + rand() * (lat[1] - lat[0]), o = rand() * 360, d = dirOf(a, o), h = planet.height(d);
      if (h < min || h > max || planet.pads.some(([p, c]) => d.dot(p) > 1 - (1 - c) * clear)) continue;
      scatter.kit(protos[(rand() * protos.length) | 0], planet.matrix(a, o, rand() * 360, s[0] + rand() * (s[1] - s[0]), .04)); n--;
    }
  };
  // a landmark is a clickable building with a pin above it
  w.landmark = (kitOrObj, lat, lon, { turn = Math.abs(lon) > 60 && Math.abs(lon) < 120 ? -45 * Math.sign(lon) : 0, s = 1, label, note, top = 1.2, href } = {}) => {
    const o = kitOrObj instanceof Kit ? kitOrObj.mesh() : kitOrObj, holder = new T.Group();
    holder.add(o); planet.put(holder, lat, lon, turn, s); spin.add(holder);
    if (label) {
      const pin = { label, note, href, lat, lon, holder, top, t: -9 };
      holder.traverse((x) => { x.userData.pin = pin; }); w.pins.push(pin);
    }
    return holder;
  };
  w.float = (obj, radius, lat, lon) => { obj.position.copy(dirOf(lat, lon).multiplyScalar(radius)); obj.lookAt(0, 0, 0); obj.rotateX(-Math.PI / 2); spin.add(obj); return obj; };
  w.clouds = (n, c) => {
    const g = new T.Group();
    for (let i = 0; i < n; i++) { const m = cloud(c); m.position.copy(dirOf(-15 + rand() * 65, i / n * 360 + rand() * 40).multiplyScalar(opt.r * 1.42)); m.lookAt(0, 0, 0); m.rotateX(-Math.PI / 2); m.scale.setScalar(.7 + rand() * .7); g.add(m); }
    spin.add(g); w.ticks.push((t) => { g.rotation.y = t * .05; });
  };
  build(w, planet);
  if (scatter.pos.length) spin.add(scatter.mesh());
  w.tick = (t, dt) => w.ticks.forEach((f) => f(t, dt));
  return w;
}

/* ---------- 1. Home ---------- */
export const home = () => world({
  r: 3.7, seed: 12, sea: .45, amp: .17, pads: [[42, 0, .85], [47, 72, 1.05], [44, -66, .75], [38, 150, .7]],
  bands: [[.0005, '#3fa9cf'], [.022, '#f7dc9b'], [.075, '#8fca58'], [.13, '#5fae4b'], [1, '#f3efe0']],
}, (w) => {
  const house = new Kit().box(.9, .62, .72, C.cream, [0, .31, 0]).add(new T.ConeGeometry(.78, .5, 4), C.coral, [0, .87, 0], [0, Math.PI / 4, 0], [1, 1, .84])
    .box(.2, .36, .04, C.tealD, [-.18, .2, .365]).box(.22, .2, .04, C.sky, [.2, .34, .365]).box(.26, .04, .06, C.white, [.2, .225, .37])
    .box(.14, .4, .14, C.bark, [.24, .98, -.1]).box(.3, .05, .3, C.stone, [-.18, .025, .5]);
  for (let i = 0; i < 6; i++) house.box(.05, .2, .03, C.white, [-.75 + i * .1 + (i > 2 ? 1 : 0), .1, .62]);
  w.landmark(house, 42, 0, { s: 1.15, label: 'Hello, I’m Prakyath', top: 1.5, note: 'A builder at heart, driven by curiosity.' });

  const campus = new Kit().box(1.9, .5, .6, '#e8825a', [0, .25, 0]).box(2.0, .08, .7, C.cream, [0, .53, 0]).box(.5, 1.3, .5, '#e8825a', [0, .65, .06])
    .box(.6, .08, .6, C.cream, [0, 1.32, .06]).add(new T.ConeGeometry(.4, .5, 4), C.tealD, [0, 1.6, .06], [0, Math.PI / 4, 0])
    .cyl(.17, .17, .04, C.white, [0, 1.06, .32], [Math.PI / 2, 0, 0], 16).box(.02, .12, .02, C.ink, [0, 1.1, .345]).box(.09, .02, .02, C.ink, [.04, 1.06, .345]).box(.22, .34, .04, C.plum, [0, .17, .32]);
  for (const x of [-.78, -.56, -.34, .34, .56, .78]) campus.box(.12, .22, .03, C.cream, [x, .28, .305]);
  w.landmark(campus, 47, 72, { s: 1.0, label: 'VIT Vellore', top: 2.1, note: 'B.Tech in Computer Science & Engineering and Business Systems, 2024 to 2028. CGPA 8.62.' });

  const cup = new Kit().cyl(.42, .5, .2, C.plum, [0, .1, 0], undefined, 8).cyl(.3, .36, .16, C.cream, [0, .28, 0], undefined, 8).cyl(.06, .16, .3, '#dfe6ee', [0, .5, 0], undefined, 8)
    .cyl(.36, .13, .5, '#eef3f7', [0, .88, 0], undefined, 10).cyl(.4, .36, .06, '#cfd8e2', [0, 1.15, 0], undefined, 10)
    .ring(.17, .04, '#cfd8e2', [.4, .92, 0], undefined, 12).ring(.17, .04, '#cfd8e2', [-.4, .92, 0], undefined, 12).add(new T.OctahedronGeometry(.12), C.gold, [0, .92, .3]);
  w.landmark(cup, 44, -66, { s: 1.05, label: 'Runner-Up, Reverse Coding', top: 1.55, note: 'Yantra’26, VIT Vellore’s annual flagship technical fest.' });

  // windmill: workflow automation keeps turning
  const mill = new T.Group(); mill.add(new Kit().cyl(.2, .34, 1.1, C.cream, [0, .55, 0], undefined, 8).cone(.28, .3, C.coral, [0, 1.25, 0], undefined, 8).box(.16, .28, .04, C.tealD, [0, .15, .32]).mesh());
  const sail = new Kit(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; sail.box(.16, .7, .03, C.white, [Math.sin(a) * .42, Math.cos(a) * .42, 0], [0, 0, -a]); } sail.ball(.08, C.coral, [0, 0, .02]);
  const blades = sail.mesh(); blades.position.set(0, 1.08, .32); mill.add(blades); w.ticks.push((t) => { blades.rotation.z = t * .9; });
  w.landmark(mill, 38, 150, { label: 'Interests', top: 1.7, note: 'FinTech, Healthcare Tech, Workflow Automation, Data Science, Semantic Search.' });
  w.sow([tree, tree, pine], 40, { min: .028 }); w.sow([flower, () => flower(C.gold), () => flower(C.white)], 34, { min: .024 });
  w.clouds(6); w.grow = [tree, pine, flower, () => flower(C.gold)];
});

/* ---------- 2. ALTER-EGO ---------- */
const bean = (body, face, m = 1) => new Kit().pill(.27, .42, body, body, [0, .52, 0]).ball(.05, face, [-.11, .74, .25], 1).ball(.05, face, [.11, .74, .25], 1)
  .ring(.075, .018, face, [0, .64, .265], [0, 0, Math.PI], 8, Math.PI).cyl(.05, .05, .2, body, [-.12, .06, 0], undefined, 6).cyl(.05, .05, .2, body, [.12, .06, 0], undefined, 6)
  .cyl(.04, .05, .36, body, [m * .3, .66, .06], [0, 0, m * -.75], 6).cyl(.04, .05, .3, body, [m * -.29, .42, .06], [0, 0, m * -.5], 6);
export const alter = () => world({
  r: 3.3, seed: 31, sea: .4, amp: .2, freq: 1.9, pads: [[46, 0, 1.2], [40, 85, .9], [42, -80, .8]],
  bands: [[.0005, '#8a5bd0'], [.03, '#b98be0'], [.1, '#e08bc0'], [.16, '#ff9fae'], [1, '#ffe2c9']],
}, (w) => {
  const scene = new T.Group();
  scene.add(new Kit().box(.12, 1.7, .95, C.gold, [0, .88, 0]).box(.16, .14, 1.1, C.amber, [0, .07, 0]).ball(.12, C.coral, [0, 1.8, 0]).mesh());
  scene.add(new Kit().box(.14, 1.48, .75, '#dff6ff', [0, .9, 0]).mesh());
  const me = bean(C.coral, C.ink, 1).mesh(), twin = bean('#7fe3e0', C.ink, -1).mesh(glass);
  me.position.x = -.72; twin.position.x = .72; me.rotation.y = .75; twin.rotation.y = .3; scene.add(me, twin);
  w.ticks.push((t) => { const b = Math.abs(Math.sin(t * 2.2)) * .09; me.position.y = twin.position.y = b; me.rotation.z = Math.sin(t * 2.2) * .06; twin.rotation.z = -me.rotation.z; });
  w.landmark(scene, 46, 0, { s: 1.12, turn: -34, label: 'Your AI twin', top: 2.15, note: 'A conversational twin and an interactive 3D avatar of your interests.' });

  const cl = new Kit(); [[C.gold, -.5, 0], [C.teal, .15, -.4], [C.coral, .5, .25], [C.blue, -.1, .45]].forEach(([c, x, z], j) => { const R = rng(j + 4); for (let i = 0; i < 5; i++) cl.kit(crystal(c), new T.Matrix4().compose(new T.Vector3(x + (R() - .5) * .42, 0, z + (R() - .5) * .42), new T.Quaternion(), new T.Vector3().setScalar(.8 + R() * 1.1))); });
  w.landmark(cl, 40, 85, { s: 1.1, label: 'Topic clusters', top: 1.2, note: 'Sentiment analysis and topic-clustering pipelines.' });

  const lens = new T.Group(); lens.add(new Kit().ring(.48, .08, C.cream, [0, 1.25, 0], undefined, 20).cyl(.07, .09, .85, C.plum, [0, .38, 0], undefined, 8).mesh()); lens.add(new Kit().cyl(.45, .45, .03, '#ffe58a', [0, 1.25, 0], [Math.PI / 2, 0, 0], 20).mesh(glass));
  w.landmark(lens, 42, -80, { s: 1.0, label: 'Semantic retrieval', top: 2, note: 'Pinecone vector search finds meaning, not just keywords.' });

  // a drifting ring of little video tiles: the watch history
  const ring = new T.Group(), cols = [C.coral, C.gold, C.teal, C.white, C.blue, C.pink];
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, m = new Kit().box(.62, .4, .06, cols[i % 6]).add(new T.ConeGeometry(.1, .15, 3), i % 6 === 3 ? C.coral : C.white, [.01, 0, .045], [0, 0, -Math.PI / 2], [1, 1, .3]).mesh(); m.position.set(Math.sin(a) * 5.1, Math.sin(i * 2.4) * .16, Math.cos(a) * 5.1); m.rotation.y = a; ring.add(m); }
  ring.rotation.set(.22, 0, -.2); w.group.add(ring); w.ticks.push((t) => { ring.children.forEach((m, i) => { const a = i / 20 * TAU + t * .07; m.position.x = Math.sin(a) * 5.1; m.position.z = Math.cos(a) * 5.1; m.rotation.y = a; }); });
  const g = [C.gold, C.teal, C.coral, C.blue].map((c) => () => crystal(c)); w.sow(g, 26, { min: .02, s: [.6, 1.2] }); w.sow([() => tree(C.pink, '#ffc4d0'), () => tree(C.violet, C.lilac)], 24, { min: .02 }); w.grow = [...g, () => tree(C.pink, '#ffc4d0')];
});

/* ---------- 3. FINVISTA ---------- */
export const fin = () => world({
  r: 3.5, seed: 52, sea: .4, amp: .13, pads: [[47, 0, 1.3], [40, 78, .85], [42, -76, .9]],
  bands: [[.0005, '#2f9c86'], [.02, '#e9e08a'], [.07, '#79bb4c'], [.12, '#4d9a4a'], [1, '#2f7a45']],
}, (w) => {
  const city = new Kit().box(2.5, .1, 1.2, C.cream, [0, .05, 0]), hs = [.5, .85, .7, 1.2, 1.05, 1.75], cs = [C.teal, C.gold, C.coral, C.teal, C.gold, C.coral];
  hs.forEach((h, i) => { const x = -1 + i * .4; city.box(.32, h, .5, cs[i], [x, h / 2 + .1, 0]).box(.36, .05, .54, C.cream, [x, h + .12, 0]); for (let y = .28; y < h - .02; y += .22) city.box(.07, .1, .02, C.cream, [x - .075, y, .255]).box(.07, .1, .02, C.cream, [x + .075, y, .255]); });
  for (let i = 0; i < 5; i++) { const a = [-1 + i * .4, hs[i] + .42], b = [-.6 + i * .4, hs[i + 1] + .42], d = Math.hypot(b[0] - a[0], b[1] - a[1]); city.box(d, .035, .035, C.plum, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]).ball(.07, C.plum, [b[0], b[1], 0], 1); }
  city.ball(.07, C.plum, [-1, .92, 0], 1);
  w.landmark(city, 47, 0, { s: 1.05, label: 'Dashboard Heights', top: 2.5, note: 'Interactive dashboards for assets, liabilities and investments.' });

  const bell = new T.Group(); bell.add(new Kit().box(.1, 1.4, .1, C.bark, [-.5, .7, 0]).box(.1, 1.4, .1, C.bark, [.5, .7, 0]).box(1.3, .12, .16, C.coral, [0, 1.42, 0]).mesh());
  const b = new Kit().cyl(.13, .36, .55, C.gold, [0, -.4, 0], undefined, 12).cyl(.4, .4, .07, C.amber, [0, -.7, 0], undefined, 12).ball(.09, C.plum, [0, -.78, 0]).mesh(); b.position.y = 1.36; bell.add(b);
  w.ticks.push((t) => { const k = Math.max(0, Math.sin(t * .9)); b.rotation.z = Math.sin(t * 9) * .22 * k; });
  w.landmark(bell, 40, 78, { label: 'Alert bell', top: 1.8, note: 'Intelligent alerts for credit utilization and EMI tracking.' });

  const tax = new Kit().box(1.5, .1, 1, C.stone, [0, .05, 0]).box(1.3, .1, .86, C.cream, [0, .15, 0]).box(1.0, .6, .5, '#f7c873', [0, .5, -.1]).box(1.35, .1, .9, C.cream, [0, .85, 0]).add(new T.CylinderGeometry(.78, .78, .8, 3), C.tealD, [0, .98, 0], [Math.PI / 2, 0, 0], [1, 1, .42]);
  for (const x of [-.52, -.18, .18, .52]) tax.cyl(.065, .075, .62, C.white, [x, .5, .32], undefined, 8);
  w.landmark(tax, 42, -76, { label: 'Tax hall', top: 1.75, note: 'Taxation analysis for Indian tax regimes.' });

  const pig = new Kit().ball(.36, C.pink, [0, .46, 0], 2, [1, .88, 1.25]).cyl(.13, .14, .12, '#ff6f95', [0, .46, .47], [Math.PI / 2, 0, 0]).box(.2, .03, .05, C.plum, [0, .79, -.05]).cone(.09, .14, '#ff6f95', [-.17, .8, .2], [.2, 0, .2], 4).cone(.09, .14, '#ff6f95', [.17, .8, .2], [.2, 0, -.2], 4).ball(.03, C.ink, [-.13, .58, .4], 0).ball(.03, C.ink, [.13, .58, .4], 0);
  for (const [x, z] of [[-.18, .22], [.18, .22], [-.18, -.22], [.18, -.22]]) pig.cyl(.07, .07, .24, '#ff6f95', [x, .1, z], undefined, 6);
  w.landmark(pig, 14, 24, { s: .95, turn: 180 });
  const ring = new T.Group(); const cg = new Kit().cyl(.24, .24, .07, C.gold, [0, 0, 0], [Math.PI / 2, 0, 0], 14).cyl(.17, .17, .085, C.amber, [0, 0, 0], [Math.PI / 2, 0, 0], 14).geo(), inst = new T.InstancedMesh(cg, toon, 34), o = new T.Object3D(); ring.add(inst); inst.frustumCulled = false;
  w.ticks.push((t) => { for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + t * .09; o.position.set(Math.sin(a) * 5, Math.sin(i * 1.9) * .12, Math.cos(a) * 5); o.rotation.set(0, t * 1.3 + i, 0); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); } inst.instanceMatrix.needsUpdate = true; });
  ring.rotation.set(.16, 0, .22); w.group.add(ring);
  w.sow([() => coins(3), () => coins(6)], 18, { min: .01 }); w.sow([tree, pine], 32, { min: .02 }); w.clouds(4); w.grow = [() => coins(3), () => coins(5), () => coins(8), tree];
});

/* ---------- 4. Dose Doctor ---------- */
function qrKit() { // a decorative mosaic, not a scannable code
  const k = new Kit().box(1.5, 1.5, .14, C.white, [0, .95, 0]).box(.12, .4, .12, C.slate, [-.5, .15, 0]).box(.12, .4, .12, C.slate, [.5, .15, 0]), R = rng(8), n = 11, u = 1.3 / n;
  const finder = (i, j) => (i < 4 && j < 4) || (i > 6 && j < 4) || (i < 4 && j > 6);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!finder(i, j) && R() > .52) k.box(u, u, .05, '#0e3b52', [-.65 + u * (i + .5), 1.6 - u * (j + .5), .08]);
  for (const [x, y] of [[0, 0], [8, 0], [0, 8]]) { const p = [-.65 + u * (x + 1.5), 1.6 - u * (y + 1.5)]; k.box(u * 3, u * 3, .05, '#0e3b52', [...p, .08]).box(u * 2, u * 2, .05, C.white, [...p, .09]).box(u, u, .05, C.coral, [...p, .1]); }
  return k;
}
export const doctor = () => world({
  r: 3.4, seed: 71, sea: .47, amp: .16, pads: [[45, 0, 1.15], [42, 78, .95], [42, -76, .9]],
  bands: [[.0005, '#2d9fb0'], [.02, '#ffe9bd'], [.075, '#fff6e6'], [.12, '#f7d9c4'], [1, '#ff9c86']],
}, (w) => {
  const cl = new Kit().box(1.7, .7, .8, C.white, [0, .35, 0]).box(1.8, .1, .9, C.teal, [0, .73, 0]).box(.8, 1.15, .84, C.white, [0, .57, .03]).box(.9, .1, .94, C.teal, [0, 1.17, .03]).box(.14, .42, .06, C.teal, [0, .86, .46]).box(.42, .14, .06, C.teal, [0, .86, .46]).box(.34, .42, .04, C.sky, [0, .21, .46]).box(.6, .06, .3, C.coral, [0, .5, .58]);
  for (const x of [-.63, .63]) cl.box(.24, .24, .04, C.sky, [x, .4, .4]);
  w.landmark(cl, 45, 0, { s: 1.1, label: 'The clinic', top: 1.65, note: 'Doctors connect with patient profiles here.' });
  w.landmark(qrKit(), 42, 78, { s: .95, label: 'QR lookout', top: 2.05, note: 'QR-code-based patient identification.' });
  const board = new Kit().box(1.05, 1.4, .1, C.coral, [0, .85, 0], [-.12, 0, 0]).box(.88, 1.16, .04, C.white, [0, .82, .07], [-.12, 0, 0]).box(.4, .14, .1, C.slate, [0, 1.5, .0], [-.12, 0, 0]);
  [.6, .45, .55, .3].forEach((l, i) => board.box(l, .06, .03, i ? C.stone : C.teal, [-.34 + l / 2, 1.18 - i * .2, .06 + i * .024], [-.12, 0, 0]));
  board.pill(.1, .2, C.coral, C.gold, [.2, .42, .2], [0, 0, 1]);
  w.landmark(board, 42, -76, { label: 'Prescription desk', top: 1.8, note: 'Prescription creation and management workflows.' });
  // stethoscope resting on the shoreline
  w.landmark(new Kit().ring(.42, .05, C.tealD, [0, .06, 0], [Math.PI / 2, 0, 0], 18, Math.PI * 1.35).cyl(.18, .18, .1, '#dfe6ee', [-.36, .08, .36], undefined, 14).cyl(.12, .12, .13, C.coral, [-.36, .08, .36], undefined, 14), 12, -26, { s: 1.2 });
  w.sow([plusBush], 12, { min: .012 }); w.sow([() => tree(C.teal, '#6fd0bd'), () => tree(C.coral, '#ffab8f')], 26, { min: .014 }); w.clouds(5); w.grow = [plusBush, () => tree(C.teal, '#6fd0bd'), () => flower(C.coral)];
});

/* ---------- 5. DoseDost ---------- */
export const dost = () => world({
  r: 2.8, seed: 95, sea: .42, amp: .17, pads: [[46, 0, 1.0], [40, 84, .8], [42, -80, .8]],
  bands: [[.0005, '#ff86ac'], [.03, '#ffb0c4'], [.09, '#ffd3d3'], [.14, '#fff0dc'], [1, '#ffffff']],
}, (w) => {
  const clock = new T.Group(); const face = new Kit().cyl(.78, .78, .16, C.violet, [0, 1, 0], [Math.PI / 2, 0, 0], 24).cyl(.66, .66, .06, C.white, [0, 1, .08], [Math.PI / 2, 0, 0], 24).box(.7, .16, .4, C.violet, [0, .1, 0]);
  const pc = [C.coral, C.gold, C.teal, C.blue]; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, p = [Math.sin(a) * .52, 1 + Math.cos(a) * .52, .13]; i % 3 ? face.ball(.03, C.lilac, p, 0) : face.pill(.05, .08, pc[i / 3], C.cream, p, [0, 0, -a]); }
  clock.add(face.mesh()); const hand = new Kit().box(.05, .42, .04, C.ink, [0, .19, 0]).ball(.06, C.coral, [0, 0, .02]).mesh(), hour = new Kit().box(.06, .28, .04, C.ink, [0, .12, 0]).mesh(); hand.position.set(0, 1, .17); hour.position.set(0, 1, .15); clock.add(hand, hour);
  w.ticks.push((t) => { hand.rotation.z = -t * .8; hour.rotation.z = -t * .8 / 12 - 1; });
  w.landmark(clock, 46, 0, { label: 'Schedule clock', top: 2, note: 'User-friendly medication schedules.' });
  const jar = new Kit().cyl(.42, .42, .9, '#ffb03a', [0, .45, 0], undefined, 12).cyl(.44, .44, .42, C.white, [0, .45, 0], undefined, 12).cyl(.47, .47, .24, C.violet, [0, 1.02, 0], undefined, 12).box(.09, .26, .04, C.coral, [0, .45, .44]).box(.26, .09, .04, C.coral, [0, .45, .44]).pill(.12, .22, C.coral, C.white, [.6, .12, .3], [0, .4, 1.57]).pill(.1, .18, C.teal, C.gold, [-.55, .1, .35], [0, -.6, 1.57]);
  w.landmark(jar, 40, 84, { label: 'Live tracking', top: 1.55, note: 'Real-time medication tracking via Firebase Firestore streams.' });
  const phone = new Kit().box(.78, 1.4, .12, C.plum, [0, .78, 0]).box(.66, 1.16, .03, '#ffe9bd', [0, .8, .065]).ball(.14, C.coral, [0, 1.12, .08], 1, [1, 1, .4]).cyl(.05, .05, .04, C.white, [0, .15, .06], [Math.PI / 2, 0, 0], 10);
  [.44, .34, .4].forEach((l, i) => phone.box(l, .08, .03, [C.teal, C.violet, C.gold][i], [0, .82 - i * .17, .085]));
  w.landmark(phone, 42, -80, { label: 'Patient profile', top: 1.75, note: 'QR-based identification and profile management.' });
  const gs = [() => pillShroom(), () => pillShroom(C.teal, C.white), () => pillShroom(C.gold, C.violet), () => pillShroom(C.blue, C.cream)]; w.sow(gs, 34, { min: .008 }); w.sow([() => flower(C.white), () => flower(C.violet)], 14, { min: .008 }); w.grow = gs;
});

/* ---------- 6. Skills: five islands around a workshop ---------- */
export const skills = () => world({
  r: 1.7, seed: 18, sea: .4, amp: .14, detail: 9, pads: [[90, 0, .8]],
  bands: [[.0005, '#12766f'], [.05, '#1fa294'], [1, '#7ccf9f']],
}, (w) => {
  const gear = (R, n, c) => { const k = new Kit().cyl(R, R, .24, c, [0, 0, 0], undefined, n * 2).cyl(R * .4, R * .4, .3, C.cream, [0, 0, 0], undefined, 10); for (let i = 0; i < n; i++) { const a = i / n * TAU; k.box(.26, .22, .3, c, [Math.sin(a) * R, 0, Math.cos(a) * R], [0, a, 0]); } return k.mesh(); };
  const g1 = gear(.62, 9, C.gold), g2 = gear(.4, 6, C.coral); g1.position.set(-.1, 1.95, 0); g2.position.set(.82, 1.98, .2); w.spin.add(g1, g2); w.ticks.push((t) => { g1.rotation.y = t * .5; g2.rotation.y = -t * .75 + .3; });
  const island = (top) => { const k = new Kit(); k.cyl(.95, .9, .16, top, [0, -.08, 0], undefined, 9).cyl(.9, .1, .85, '#b56a45', [0, -.58, 0], undefined, 9).kit(tree(), new T.Matrix4().makeTranslation(-.68, 0, -.25)).kit(flower(), new T.Matrix4().makeTranslation(.66, 0, .35)); return k; };
  const robot = () => island('#ffd05c').box(.8, .6, .6, C.white, [0, .62, 0]).box(.64, .34, .04, C.plum, [0, .64, .3]).ball(.07, '#7fe3e0', [-.15, .66, .33]).ball(.07, '#7fe3e0', [.15, .66, .33]).box(.18, .03, .02, '#7fe3e0', [0, .53, .33]).cyl(.02, .02, .22, C.slate, [0, 1.02, 0]).ball(.08, C.coral, [0, 1.16, 0]).box(.5, .28, .4, C.coral, [0, .16, 0]).cyl(.1, .1, .1, C.gold, [-.45, .62, 0], [0, 0, 1.57]).cyl(.1, .1, .1, C.gold, [.45, .62, 0], [0, 0, 1.57]);
  const server = () => { const k = island('#8fca58'); [C.teal, C.gold, C.teal].forEach((c, i) => k.box(.95, .3, .6, c, [0, .2 + i * .36, 0]).box(.4, .06, .03, C.cream, [-.18, .2 + i * .36, .31]).ball(.045, C.coral, [.2, .2 + i * .36, .31], 0).ball(.045, C.white, [.34, .2 + i * .36, .31], 0)); return k; };
  const browser = () => island('#ff9fae').box(1.3, .95, .1, C.white, [0, .62, 0]).box(1.3, .2, .12, C.blue, [0, 1.0, 0]).ball(.04, C.coral, [-.52, 1, .07], 0).ball(.04, C.gold, [-.4, 1, .07], 0).ball(.04, C.white, [-.28, 1, .07], 0).box(.5, .5, .04, C.gold, [-.32, .55, .06]).box(.5, .08, .04, C.plum, [.32, .72, .06]).box(.4, .08, .04, C.stone, [.27, .55, .06]).box(.3, .13, .04, C.coral, [.22, .36, .06]);
  const mobile = () => island('#7cc9e8').box(.7, 1.25, .12, C.plum, [0, .68, 0], [0, -.15, 0]).box(.58, 1.02, .03, '#dff6ff', [.01, .7, .065], [0, -.15, 0]).box(.4, .34, .04, C.coral, [.01, .92, .085], [0, -.15, 0]).box(.4, .09, .04, C.teal, [.01, .62, .085], [0, -.15, 0]).box(.28, .09, .04, C.gold, [-.05, .46, .085], [0, -.15, 0]);
  const db = () => { const k = island('#b98be0'); for (let i = 0; i < 3; i++) k.cyl(.46, .46, .26, i % 2 ? C.white : C.blue, [0, .18 + i * .32, 0], undefined, 16).cyl(.42, .42, .06, C.plum, [0, .34 + i * .32, 0], undefined, 16); return k; };
  const list = [['AI & Machine Learning', robot], ['Backend & APIs', server], ['Frontend', browser], ['Mobile', mobile], ['Databases', db]];
  list.forEach(([label, f], i) => {
    const h = new T.Group(), o = f().mesh(), lon = i * 72, y = [.35, -.45, .3, -.3, .5][i]; h.add(o); const d = dirOf(0, lon); h.position.set(d.x * 3.75, y, d.z * 3.75); h.rotation.y = lon * Math.PI / 180; w.spin.add(h);
    const pin = { label, lat: 6, lon, holder: h, top: 1.55, t: -9, group: i }; h.traverse((x) => { x.userData.pin = pin; }); w.pins.push(pin); w.ticks.push((t) => { h.position.y = y + Math.sin(t * .9 + i * 1.7) * .1; });
  });
  w.sow([tree, () => bolt(C.gold)], 12, { min: .0, lat: [-60, 55] }); w.grow = [() => bolt(C.gold), () => bolt(C.coral), tree];
  w.view = 3.6;
});

/* ---------- 7. Contact ---------- */
export const post = () => world({
  r: 3, seed: 44, sea: .4, amp: .16, pads: [[45, 0, .85], [42, 74, .9], [42, -74, .9], [40, 180, .7]],
  bands: [[.0005, '#e8574a'], [.025, '#ffd08a'], [.08, '#fff0cf'], [.13, '#ffc1a0'], [1, '#ffffff']],
}, (w) => {
  const box = new Kit().box(.14, .7, .14, C.bark, [0, .35, 0]).box(.72, .5, 1, C.teal, [0, .92, 0]).cyl(.36, .36, 1, C.teal, [0, 1.17, 0], [Math.PI / 2, 0, 0], 14).cyl(.3, .3, .04, C.tealD, [0, 1.17, .5], [Math.PI / 2, 0, 0], 14).box(.6, .42, .04, C.tealD, [0, .95, .5]).box(.05, .4, .05, C.gold, [.42, 1.3, .1]).box(.05, .16, .26, C.gold, [.42, 1.45, .2]).box(.42, .28, .05, C.white, [0, 1.12, .6], [.2, 0, .12]).add(new T.ConeGeometry(.2, .15, 3), C.coral, [-.01, 1.18, .635], [Math.PI + .2, 0, .12], [1, 1, .12]);
  w.landmark(box, 45, 0, { s: 1.1, turn: 18, label: 'Email', top: 1.95, href: 'mailto:prakyath238@gmail.com' });
  // a tree whose branches really are branches
  const br = new Kit().cyl(.07, .1, 1.5, C.bark, [0, .75, 0], undefined, 7).cyl(.05, .06, .62, C.bark, [.24, .75, 0], [0, 0, -.9], 6).cyl(.05, .05, .5, C.bark, [.47, 1.18, 0], undefined, 6).cyl(.045, .05, .5, C.bark, [-.2, 1.05, 0], [0, 0, .9], 6);
  [[0, .3, C.gold], [0, 1.55, C.leaf], [.47, 1.5, C.coral], [-.42, 1.24, C.blue], [0, .58, C.cream]].forEach(([x, y, c], i) => br.ball(i === 1 ? .28 : .17, c, [x, y, 0]));
  w.landmark(br, 42, 74, { label: 'GitHub', top: 2.1, href: 'https://github.com/praky826' });
  // two little towers joined by a bridge
  const link = new Kit(); for (const [x, c] of [[-.62, C.blue], [.62, C.coral]]) link.cyl(.24, .3, 1, C.cream, [x, .5, 0], undefined, 9).cone(.36, .42, c, [x, 1.2, 0], undefined, 9).box(.12, .2, .04, C.plum, [x, .6, .27]); link.ring(.42, .05, C.bark, [0, .56, 0], undefined, 14, Math.PI).box(.8, .06, .24, C.gold, [0, .58, 0]);
  w.landmark(link, 42, -74, { label: 'LinkedIn', top: 1.7, href: 'https://linkedin.com/in/prakyath-tejsundar-4451573ab' });
  const house = new T.Group(); house.add(new Kit().cyl(.26, .42, 1.5, C.white, [0, .75, 0], undefined, 10).cyl(.34, .37, .28, C.coral, [0, .6, 0], undefined, 10).cyl(.24, .24, .3, C.gold, [0, 1.65, 0], undefined, 10).cone(.36, .3, C.coral, [0, 1.95, 0], undefined, 10).mesh()); w.landmark(house, 40, 180, {});
  const plane = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, .5, -.34, .06, -.3, -.04, .02, -.3, 0, 0, .5, .04, .02, -.3, .34, .06, -.3, 0, 0, .5, -.04, .02, -.3, 0, -.16, -.3, 0, 0, .5, 0, -.16, -.3, .04, .02, -.3], 3)); return g; };
  const pm = new T.MeshLambertMaterial({ color: C.white, flatShading: true, side: T.DoubleSide, emissive: '#6b5548' });
  for (let i = 0; i < 9; i++) { const m = new T.Mesh(plane(), pm), R = 4.1 + (i % 3) * .5, tilt = -.5 + (i % 4) * .33, ph = i * 1.37; m.scale.setScalar(1.15); m.castShadow = true; w.group.add(m); const f = (a) => new T.Vector3(Math.sin(a) * R, Math.sin(a * 2 + i) * .35, Math.cos(a) * R).applyAxisAngle(new T.Vector3(0, 0, 1), tilt); w.ticks.push((t) => { const a = ph + t * (.16 + i * .008); m.position.copy(f(a)); m.lookAt(w.group.localToWorld(f(a + .1))); }); }
  w.sow([letter, () => letter('#ffe9bd')], 12, { min: .012 }); w.sow([() => tree(C.coral, '#ffab8f'), () => tree(C.gold, '#ffe58a'), () => tree(C.teal, '#6fd0bd')], 26, { min: .014 }); w.clouds(4); w.grow = [letter, () => tree(C.gold, '#ffe58a'), () => flower(C.coral)];
});

/* ---------- the sun and the rocket ---------- */
export function sun() {
  const g = new T.Group(), m = new T.MeshBasicMaterial({ vertexColors: true });
  g.add(new Kit().ball(2.3, '#ffe27a', [0, 0, 0], 4).mesh(m));
  const rays = new Kit(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; rays.cone(.3, i % 2 ? .7 : 1.05, '#fff1b8', [Math.sin(a) * 3.05, Math.cos(a) * 3.05, 0], [0, 0, -a], 5); } const rm = rays.mesh(m); g.add(rm);
  const f = new Kit(); for (const s of [-1, 1]) f.ring(.24, .055, C.plum, [s * .72, .28, 2.17], [0, s * .3, 0], 10, Math.PI).ball(.24, '#ffab5e', [s * 1.12, -.25, 1.93], 1, [1, .7, .4]); f.ring(.42, .06, C.plum, [0, -.18, 2.24], [.12, 0, Math.PI], 12, Math.PI); g.add(f.mesh(m));
  g.traverse((o) => { o.castShadow = o.receiveShadow = false; }); g.userData.rays = rm; return g;
}
export function rocket() {
  const g = new T.Group(), k = new Kit(), q = [Math.PI / 2, 0, 0];
  k.cyl(.2, .26, .5, C.white, [0, 0, 0], q, 10).cone(.2, .42, C.coral, [0, 0, .46], q, 10).cyl(.26, .17, .22, C.white, [0, 0, -.36], q, 10).cyl(.13, .17, .1, C.plum, [0, 0, -.5], q, 10).ball(.1, C.sky, [0, .21, .1]).ring(.1, .025, C.gold, [0, .23, .1], q, 12);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; k.box(.05, .26, .3, C.coral, [Math.sin(a) * .3, Math.cos(a) * .3, -.36], [0, 0, -a]); }
  g.add(k.mesh()); return g;
}
