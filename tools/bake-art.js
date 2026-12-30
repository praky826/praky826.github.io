/* Exports the still pictures in ./art from the game's own renderer.
   Usage: serve the folder, then `node tools/bake-art.js http://localhost:8110/` (needs Playwright). */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ reducedMotion: 'reduce' });
  await p.goto((process.argv[2] || 'http://localhost:8110/') + '#play');
  // name: [left edge in the world, width, rows above ground, rows below, enlargement]
  const cuts = { about: [30, 480, 146, 14, 4], skills: [724, 480, 146, 14, 4], achievement: [1555, 480, 146, 14, 4], contact: [3392, 480, 146, 14, 4],
    'alter-ego': [2115, 240, 142, 8, 4], finvista: [2379, 240, 142, 8, 4], 'dose-doctor': [2642, 240, 142, 8, 4], dosedost: [2907, 240, 142, 8, 4] };
  for (const [n, a] of Object.entries(cuts)) {
    const d = await p.evaluate(([x, w, u, dn, k]) => { const s = PQ.debug.still(x, w, u, dn); const cv = document.querySelector('#stage'), o = document.createElement('canvas'); o.width = w * k; o.height = (u + dn) * k; const c = o.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(cv, 0, 0, o.width, o.height); return o.toDataURL(); }, a);
    fs.writeFileSync(path.join(__dirname, '../art', n + '.png'), Buffer.from(d.split(',')[1], 'base64'));
  }
  const icon = await p.evaluate(() => { const o = document.createElement('canvas'); o.width = o.height = 128; const s = document.createElement('canvas'); s.width = s.height = 32; const c = s.getContext('2d'); c.fillStyle = '#ffc928'; c.fillRect(0, 0, 32, 32); PQ.art.tiffo(c, { x: 17, y: 32, dir: 1, ground: true, t: 0 }); const k = o.getContext('2d'); k.imageSmoothingEnabled = false; k.drawImage(s, 0, 0, 128, 128); return o.toDataURL(); });
  fs.writeFileSync(path.join(__dirname, '../art/icon.png'), Buffer.from(icon.split(',')[1], 'base64'));
  await b.close();
})();
