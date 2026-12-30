/* Original 16×16 icons, each a list of "colour x y w h" rectangles. */
(function () {
  var C = { k: '#1d1147', w: '#fff', m: '#ffb70f', p: '#d81f6a', g: '#0c8f63', b: '#2450d8', l: '#d9c8ee', c: '#ff7a45', r: '#7a1460' };
  var I = {
    // an oil lamp
    welcome: 'c 7 0 2 1,m 7 1 2 5,c 6 3 1 3,c 9 3 1 3,w 7 4 2 2,k 7 6 2 1,k 1 7 14 1,k 1 8 1 1,k 14 8 1 1,m 2 8 12 1,k 2 9 1 1,k 13 9 1 1,m 3 9 10 1,k 3 10 3 1,k 10 10 3 1,m 6 10 4 1,k 6 11 1 3,k 9 11 1 3,m 7 11 2 3,k 3 14 10 2,m 4 14 8 1',
    // a cloth-bound file box with ribbon
    projects: 'k 1 2 7 1,k 0 3 1 11,k 8 3 7 1,k 15 4 1 10,k 1 14 14 1,b 1 3 7 11,b 8 4 7 10,w 2 5 12 1,l 2 6 12 1,k 1 7 14 1,m 7 7 2 7,k 6 9 4 3,m 7 10 2 1',
    // an id slip on a string
    about: 'k 7 0 2 3,k 2 3 12 1,k 1 4 1 11,k 14 4 1 11,k 2 15 12 1,g 2 4 12 3,w 2 7 12 8,k 6 4 4 1,k 4 8 4 3,p 5 9 2 2,p 4 11 4 2,k 10 8 3 1,l 10 10 3 1,l 10 12 3 1,k 4 13 9 1',
    // three spools of thread
    skills: 'k 0 2 5 1,k 6 2 4 1,k 11 2 5 1,k 0 13 5 1,k 6 13 4 1,k 11 13 5 1,k 0 3 1 10,k 4 3 1 10,p 1 3 3 10,k 6 3 1 10,k 9 3 1 10,m 7 3 2 10,k 11 3 1 10,k 15 3 1 10,g 12 3 3 10,w 1 5 3 1,w 1 8 3 1,w 1 11 3 1,c 7 4 2 1,c 7 7 2 1,c 7 10 2 1,w 12 5 3 1,w 12 8 3 1,w 12 11 3 1',
    // an inland letter with a stamp
    contact: 'k 0 3 16 1,k 0 13 16 1,k 0 4 1 9,k 15 4 1 9,w 1 4 14 9,k 1 4 1 1,k 2 5 1 1,k 3 6 1 1,k 4 7 1 1,k 5 8 2 1,k 7 9 2 1,p 10 5 4 4,m 11 6 2 2,l 2 10 5 1,l 2 11 4 1,c 1 12 2 1,b 5 12 2 1,c 9 12 2 1,b 13 12 1 1',
    kolam: 'k 0 0 16 16,p 1 1 14 14,w 5 2 2 1,w 9 2 2 1,w 7 3 2 1,w 7 12 2 1,w 5 13 2 1,w 9 13 2 1,w 2 5 1 2,w 2 9 1 2,w 13 5 1 2,w 13 9 1 2,w 3 7 1 2,w 12 7 1 2,w 4 3 1 1,w 3 4 1 1,w 11 3 1 1,w 12 4 1 1,w 3 11 1 1,w 4 12 1 1,w 12 11 1 1,w 11 12 1 1,w 6 4 1 1,w 9 4 1 1,w 10 5 1 1,w 11 6 1 1,w 5 5 1 1,w 4 6 1 1,w 4 9 1 1,w 5 10 1 1,w 6 11 1 1,w 9 11 1 1,w 10 10 1 1,w 11 9 1 1,m 7 7 2 2,m 4 4 1 1,m 11 4 1 1,m 4 11 1 1,m 11 11 1 1',
    // two rows, arrow running back up
    unrun: 'k 0 1 11 1,k 0 5 11 1,k 0 2 1 3,k 10 2 1 3,m 1 2 9 3,k 4 2 1 3,k 7 2 1 3,k 0 10 11 1,k 0 14 11 1,k 0 11 1 3,k 10 11 1 3,c 1 11 9 3,k 4 11 1 3,k 7 11 1 3,k 11 1 3 5,k 13 2 3 12,k 11 11 3 3,w 12 2 1 3,w 13 3 2 1,w 14 4 1 8,w 12 12 3 1',
    // a paint tin
    display: 'k 4 0 8 1,k 3 1 1 3,k 12 1 1 3,k 1 4 14 1,k 1 5 1 10,k 14 5 1 10,k 2 15 12 1,l 2 5 12 10,p 2 5 12 3,p 4 8 2 4,p 9 8 1 2,p 11 8 2 3,k 7 11 4 1,g 7 12 2 2,m 9 12 2 2,k 7 14 4 1',
    'alter-ego': 'k 2 1 5 1,k 1 2 1 5,k 7 1 1 14,b 2 2 5 6,k 0 7 1 2,k 1 9 1 2,b 1 7 1 2,b 2 8 5 3,k 2 11 2 1,k 4 11 1 2,b 5 11 2 3,k 1 13 3 1,k 1 14 1 2,b 2 14 5 2,w 3 5 2 1,m 9 1 2 2,m 12 2 2 2,m 13 5 2 2,m 9 5 2 2,m 14 8 1 1,m 11 8 2 2,m 9 11 2 1,m 9 14 2 2,m 12 13 2 2',
    finvista: 'k 0 0 1 16,k 0 15 16 1,g 2 10 3 5,g 6 7 3 8,p 10 3 3 12,k 2 9 3 1,k 6 6 3 1,k 10 2 3 1,m 1 5 2 1,m 4 5 2 1,m 7 5 2 1,m 13 5 2 1',
    'dose-doctor': 'k 0 0 16 16,w 1 1 14 14,k 2 2 4 4,w 3 3 2 2,k 10 2 4 4,w 11 3 2 2,k 2 10 4 4,w 3 11 2 2,k 7 2 1 2,k 8 4 1 1,k 2 7 2 1,k 13 7 1 2,k 7 13 2 1,g 7 6 3 8,g 5 8 7 3,k 12 12 2 2',
    dosedost: 'k 9 1 4 1,k 8 2 1 1,k 13 2 1 1,k 7 3 1 1,k 14 3 1 4,k 6 4 1 1,k 5 5 1 1,k 4 6 1 1,k 3 7 1 1,k 2 8 1 1,k 1 9 1 4,k 13 7 1 1,k 12 8 1 1,k 11 9 1 1,k 10 10 1 1,k 9 11 1 1,k 8 12 1 1,k 7 13 1 1,k 2 13 1 1,k 3 14 4 1,p 9 2 4 1,p 8 3 6 1,p 7 4 7 2,p 6 5 8 2,p 8 7 5 1,p 9 8 3 1,p 10 9 1 1,w 5 6 1 1,w 4 7 4 1,w 3 8 6 1,w 2 9 8 2,w 2 11 7 1,w 2 12 6 1,w 3 13 4 1,k 6 6 1 1,k 7 7 1 1,k 8 8 1 1,k 9 9 1 1,l 3 11 1 2'
  };
  window.drawIcon = function (cv, name) {
    var x = cv.getContext('2d'); cv.width = cv.height = 16;
    (I[name] || '').split(',').forEach(function (r) {
      r = r.split(' '); x.fillStyle = C[r[0]]; x.fillRect(+r[1], +r[2], +r[3], +r[4]);
    });
  };
  window.iconEl = function (name) {
    var c = document.createElement('canvas'); c.className = 'ico'; c.setAttribute('aria-hidden', 'true'); window.drawIcon(c, name); return c;
  };
})();
