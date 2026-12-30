// Writes the static fallbacks: node tools/export-figures.js
var fs = require('fs'), path = require('path'), F = require('../figures.js');
var n = function (v) { return Math.round(v * 10) / 10; };
F.list.forEach(function (fig) {
  if (fig.modules.length !== 144) throw new Error(fig.id + ' has ' + fig.modules.length + ' modules');
  var body = fig.modules.filter(function (m) { return m.w > 0; }).map(function (m) {
    return '<rect x="' + n(m.x) + '" y="' + n(m.y) + '" width="' + n(m.w) + '" height="' + n(m.h) + '" rx="' + n(m.r) + '" fill="' + m.f + '"/>';
  }).join('');
  fs.writeFileSync(path.join(__dirname, '../assets/fig-' + fig.id + '.svg'),
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200">' + body + '</svg>\n');
});
