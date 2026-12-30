/* audio.js: an original chiptune in a five-note scale, played by a tiny tracker. Silent until asked. */
(function () {
  'use strict';
  const PQ = window.PQ = window.PQ || {};
  let ac, master, noise, on = false, timer, step = 0, next = 0, zone = 0;
  const SC = [0, 2, 4, 7, 9];                        // Sa Ri Ga Pa Dha
  const hz = (deg, oct) => 220 * Math.pow(2, (SC[((deg % 5) + 5) % 5] + 12 * (Math.floor(deg / 5) + oct) + 3) / 12);
  const _ = null;
  // 64 sixteenth steps: scale degrees
  const LEAD = [
    5, _, 7, _, 8, _, 7, 5, _, 4, 5, _, 2, _, _, _,   4, _, 5, _, 7, _, 5, 4, _, 2, 4, _, 0, _, _, _,
    5, _, 7, 8, 9, _, 8, 7, _, 5, 7, _, 8, _, 10, _,  9, _, 8, 7, 5, _, 4, 5, _, 2, _, 4, 5, _, _, _];
  const BASS = [0, 0, -2, -2, -1, -1, 0, 0];
  const ARP = [0, 2, 4, 2, 5, 4, 2, 4];
  const FEEL = [
    { bpm: 92, lead: .5, wave: 'triangle', drums: 0, arp: 1, key: 0 },
    { bpm: 116, lead: 1, wave: 'square', drums: 2, arp: 1, key: 0 },
    { bpm: 104, lead: .8, wave: 'square', drums: 1, arp: 1, key: -3, rev: true },   // the tune runs backwards here
    { bpm: 112, lead: 1, wave: 'sawtooth', drums: 2, arp: 0, key: 2 },
    { bpm: 80, lead: .6, wave: 'triangle', drums: 0, arp: 1, key: -5 }];
  function tone(t, f, d, type, v, to) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d + .02);
  }
  function hit(t, d, v, hp) {
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = hp;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + d);
  }
  function tick() {
    if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    while (next < ac.currentTime + .18) {
      const F = FEEL[zone], s16 = 60 / F.bpm / 4, k = Math.pow(2, F.key / 12), i = step % 64, n = LEAD[F.rev ? 63 - i : i];
      if (n !== _) tone(next, hz(n, 1) * k, s16 * 2.4, F.wave, (F.wave === 'triangle' ? .16 : .06) * F.lead);
      const b = BASS[i >> 3]; if (i % 4 === 0 || i % 8 === 3) tone(next, hz(b, -1) * k, s16 * 2, 'triangle', .22);
      if (F.arp && i % 2 === 0) tone(next, hz(b + ARP[i / 2 % 8], 1) * k, s16 * 1.1, 'square', .017);
      if (F.drums) { if (i % 8 === 0) tone(next, 130, .12, 'sine', .32, 40); if (i % 8 === 4) hit(next, .09, .08, 1500); if (F.drums > 1 && i % 2 === 0) hit(next, .025, .035, 7000); if (i % 16 === 14) tone(next, 300, .07, 'sine', .13, 170); }
      next += s16; step++;
    }
  }
  const sfx = {
    jump: t => tone(t, 260, .14, 'square', .05, 620), land: t => hit(t, .05, .06, 900), jar: t => { tone(t, 990, .07, 'square', .06); tone(t + .07, 1480, .16, 'square', .06); },
    open: t => { tone(t, 440, .08, 'triangle', .16); tone(t + .06, 660, .12, 'triangle', .16); }, close: t => tone(t, 520, .1, 'triangle', .14, 300),
    travel: t => { tone(t, 620, .35, 'square', .045); tone(t, 780, .35, 'square', .045); tone(t + .42, 620, .6, 'square', .045); tone(t + .42, 780, .6, 'square', .045); },
    done: t => [0, 2, 4, 5, 7, 9, 10].forEach((d, i) => tone(t + i * .1, hz(d, 1), .3, 'square', .06))
  };
  PQ.audio = {
    get on() { return on; },
    toggle() {
      on = !on;
      if (on) {
        if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { on = false; return on; } ac = new AC(); master = ac.createGain(); master.gain.value = .7; master.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * .3, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
        ac.resume(); next = ac.currentTime + .06; clearInterval(timer); timer = setInterval(tick, 40);
      } else { clearInterval(timer); if (ac) ac.suspend(); }
      return on;
    },
    hush(h) { if (!ac || !on) return; if (h) { clearInterval(timer); ac.suspend(); } else { ac.resume(); clearInterval(timer); timer = setInterval(tick, 40); } },
    zone(z) { zone = z; },
    play(n) { if (on && ac && sfx[n]) sfx[n](ac.currentTime + .005); }
  };
})();
