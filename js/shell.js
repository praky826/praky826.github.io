// A small but real shell: a file system, a parser with pipes and ;/&&, completion, history.
import { plain, layout } from './term.js';
import { portrait, lettering } from './art.js';
import { reverseGame } from './reverse.js';

const FLOW = { // taken from each project's own description
  'alter-ego': ['YouTube watch history', 'sentiment + topic clusters', 'Pinecone vector search', '3D avatar + AI twin'],
  finvista: ['assets, liabilities, investments', 'evaluation engine', 'credit + EMI alerts', 'dashboards'],
  'dose-doctor': ['patient QR code', 'patient lookup', 'write prescription', 'Firestore sync'],
  dosedost: ['patient QR profile', 'Firestore stream', 'medication schedule', 'doctor sync']
};
const pad = (s, n) => s + ' '.repeat(Math.max(0, n - plain(s).length));
const L = (t, hang = 0) => ({ k: 't', t, hang });
const RAW = (t, s = '') => ({ k: 't', t, s, raw: true });
const NIL = L('');
const wide = c => c >= 60;

export class Shell {
  constructor(data, term, hw) {
    Object.assign(this, { d: data, term, hw });
    this.cwd = []; this.prev = []; this.hist = []; this.hi = 0; this.mode = null;
    this.fs = this.build(); this.cmds = this.commands();
  }
  // ---- file system -------------------------------------------------------
  build() {
    const d = this.d, f = (fn, o = {}) => ({ file: true, fn, ...o }), dir = kids => ({ dir: true, kids });
    const projects = {}; d.projects.forEach(p => projects[p.id + '.md'] = f(c => this.project(p, c), { url: p.url }));
    const skills = {}; d.skills.forEach(s => skills[s.id + '.txt'] = f(() => [L(`{b|${s.name}}`), ...s.items.map(i => L('  - ' + i, 4))]));
    return dir({
      'about.txt': f(c => this.about(c)),
      'education.txt': f(() => [L(`{b|${d.school}}`), L(d.degree), L(`${d.years}  {d|·}  CGPA ${d.cgpa}  {d|·}  ${d.place}`)]),
      'achievements.log': f(() => [L(`{b|${d.awardTitle}}`), L(d.award)]),
      'interests.txt': f(() => d.interests.map(i => L('- ' + i, 2))),
      'opportunities.txt': f(() => [L(d.open), NIL, L(`{@contact|contact}`)]),
      'contact.txt': f(() => this.contact()),
      'photo.jpeg': f(() => [portrait('dither', this.photoFrac())], { url: 'photo.jpeg' }),
      projects: dir(projects), skills: dir(skills),
      '.hints': f(() => [L('Not listed in help:'), ...['reverse', 'scope', 'degauss', 'banner hello', 'theme white', 'sudo hire prakyath'].map(c => L(`  {@${c}|${c}}`))])
    });
  }
  resolve(path = '') {
    let parts = path.startsWith('/') || path.startsWith('~') ? [] : [...this.cwd];
    for (const p of path.replace(/^~/, '').split('/')) { if (!p || p === '.') continue; if (p === '..') parts.pop(); else parts.push(p); }
    let n = this.fs;
    for (const p of parts) { n = n.dir && Object.hasOwn(n.kids, p) ? n.kids[p] : null; if (!n) return null; }
    return { node: n, parts };
  }
  /** Loose lookup so `cat finvista` and `open dose-doctor` work from anywhere. */
  find(name) {
    const r = this.resolve(name); if (r) return r;
    const q = name.toLowerCase().replace(/[^a-z0-9]/g, ''); if (!q) return null;
    const walk = (n, parts) => { for (const [k, v] of Object.entries(n.kids)) { if (k.toLowerCase().replace(/\.[a-z]+$/, '').replace(/[^a-z0-9]/g, '') === q || k.toLowerCase().replace(/[^a-z0-9]/g, '') === q) return { node: v, parts: [...parts, k] }; if (v.dir) { const x = walk(v, [...parts, k]); if (x) return x; } } return null; };
    return walk(this.fs, []);
  }
  path(parts = this.cwd) { return '~' + parts.map(p => '/' + p).join(''); }
  get prompt() {
    if (this.mode) return this.mode.prompt;
    return this.term.cols < 60 ? `{b|${this.path()}}$ ` : `guest@prakyath:{b|${this.path()}}$ `;
  }
  photoFrac() { const t = this.term; return Math.min(1, (t.rowsVis - 5.2) * t.ch / (t.cols * t.cw)); }
  // ---- pages -------------------------------------------------------------
  home() {
    const d = this.d, t = this.term, c = t.cols;
    const facts = [L(d.intro), NIL,
      L(`{d|STUDY}  B.Tech CSE & Business Systems, ${d.years.replace(/\s*–\s*/, '-')}`, 7), L(`{d|FOCUS}  AI, full-stack, FinTech`, 7), L(`{d|OPEN}   {@cat opportunities.txt|internships, collaborations, freelance}`, 7)];
    if (wide(c)) { // largest version that fits the tube
      const hint = L('Click anything underlined, or type a command. Try {@projects|projects} or {@help|help}.');
      const make = (lc, fill, right) => { const p = portrait('dither'), n = lettering(['PRAKYATH', 'TEJSUNDAR'], fill); p.term = n.term = t; return [{ k: 'side', lc, gap: 2, left: p, right: [n, NIL, ...right] }, NIL, hint]; };
      const tries = [[30, 1, facts], [26, .85, facts], [22, .8, facts.slice(2)], [18, .8, [facts[0]]]];
      for (const a of tries) { const v = make(...a); if (layout(v, c).length + 2 <= t.rowsVis || a === tries.at(-1)) return make(...a); }
    }
    // Phone: the portrait takes whatever height is left, so the whole screen fits without scrolling.
    const name = lettering(['PRAKYATH', 'TEJSUNDAR']), rest = [NIL, L(d.intro), NIL, NIL, L('Tap {@projects|projects}, {@about|about} or any key below.')];
    name.term = t; const left = t.rowsVis - name.rows(c) - layout(rest, c).length - 2;
    return [name, NIL, L(d.intro), NIL, ...(left > 6 ? [portrait('dither', Math.min(1, (left - .3) * t.ch / (c * t.cw))), NIL] : []), rest.at(-1)];
  }
  about() {
    const d = this.d;
    return [...d.about.flatMap(p => [L(p), NIL]),
      L(`{d|SCHOOL}   {b|${d.school}}`, 9), L(`{d|DEGREE}   ${d.degree}`, 9), L(`{d|YEARS}    ${d.years}`, 9), L(`{d|CGPA}     {b|${d.cgpa}}`, 9), NIL,
      L(`{d|AWARD}    {b|${d.awardTitle}}`, 9), L(' '.repeat(9) + d.award, 9), NIL,
      L(`{d|LIKES}    ${d.interests.join(', ')}`, 9)];
  }
  flow(steps, c) {
    if (!wide(c)) return steps.flatMap((s, i) => [...(i ? [L('  {d|│}')] : []), L(`  {d|${i === steps.length - 1 ? '└' : i ? '├' : '┌'}─}{d|▶} {b|${s}}`, 5)]);
    const inner = Math.floor((c - (steps.length - 1) * 3) / steps.length) - 4;
    const cells = steps.map(s => { const w = s.split(' '), rows = ['']; w.forEach(x => { const l = rows.length - 1; if ((rows[l] + ' ' + x).trim().length <= inner) rows[l] = (rows[l] + ' ' + x).trim(); else rows.push(x); }); return rows; });
    const h = Math.max(...cells.map(x => x.length)), out = [];
    out.push('{d|' + cells.map(() => '┌' + '─'.repeat(inner + 2) + '┐').join('   ') + '}');
    for (let r = 0; r < h; r++) out.push(cells.map(x => `{d|│} {b|${(x[r] || '').padEnd(inner)}} {d|│}`).join(r === Math.floor((h - 1) / 2) ? '{d|─▶ }' : '   '));
    out.push('{d|' + cells.map(() => '└' + '─'.repeat(inner + 2) + '┘').join('   ') + '}');
    return out.map(x => L(x));
  }
  project(p, c) {
    return [L(`{i| ${p.name} }`), L(`{b|${p.tag}}`), NIL, L(p.desc), NIL, ...this.flow(FLOW[p.id], c), NIL,
      L(`{d|STACK}  ${p.tech.join(', ')}`, 7), L(`{d|REPO}   {>${p.url}|${p.url.replace('https://', '')}}`, 7)];
  }
  projects(c) {
    const out = [];
    this.d.projects.forEach((p, i) => {
      if (wide(c)) out.push(L(`{@cat ${p.id}|${p.name}}${' '.repeat(14 - p.name.length)}{b|${p.tag}}`, 14), L(`${' '.repeat(14)}{d|${p.tech.join(', ')}}`, 14), L(`${' '.repeat(14)}{@open ${p.id}|open repo}`), ...(i < 3 ? [NIL] : []));
      else out.push(L(`{@cat ${p.id}|${p.name}}`), L(p.tag), L(`{@open ${p.id}|open repo}`), ...(i < 3 ? [NIL] : []));
    });
    return [...out, NIL, L('Pick a name to read more.')];
  }
  skills(c) {
    const w = Math.max(...this.d.skills.map(s => s.name.length)) + 3;
    return this.d.skills.flatMap((s, i) => wide(c)
      ? [...(i ? [L('{d|' + '─'.repeat(c) + '}')] : []), L(`{b|${pad(s.name, w)}}${s.items.map(x => x.replace(/ /g, '\u00a0')).join('  ')}`, w)]
      : [...(i ? [NIL] : []), L(`{b|${s.name}}`), L('  ' + s.items.join(', '), 2)]);
  }
  contact() {
    const d = this.d, row = (k, u, v, cmd) => L(`{d|${pad(k, 9)}}{>${u}|${v}}`, 9);
    return [L(d.hello), NIL, row('EMAIL', 'mailto:' + d.email, d.email), row('GITHUB', d.github, 'github.com/praky826'), row('LINKEDIN', d.linkedin, this.term.cols < 60 ? 'in/prakyath-tejsundar' : d.linkedin.replace('https://', '')), NIL,
      L(d.open), NIL, L('{@copy email|copy email address}')];
  }
  // ---- commands ----------------------------------------------------------
  commands() {
    const d = this.d, err = m => [L(m)], hw = this.hw;
    const go = (url, what) => { hw.open(url); return [L(`Opening {>${url}|${what || url.replace(/^(https:\/\/|mailto:)/, '')}}`)]; };
    const C = {
      help: { d: 'this list', run: (a, c) => {
        if (a[0]) return C.man.run(a, c);
        const g = (h, names) => [L(`{b|${h}}`), ...names.map(n => L(`  {@${n}|${n}}${' '.repeat(Math.max(1, 11 - n.length))}{d|${C[n].d}}`, 13))];
        const A = g('READ', ['about', 'projects', 'skills', 'photo', 'contact', 'home']), B = g('FILES', ['ls', 'cd', 'cat', 'open', 'tree', 'grep']), D = g('MACHINE', ['theme', 'print', 'history', 'clear', 'off']);
        const tail = [L('{b|GOOD TO KNOW}'), L('  {b|Tab} completes a word'), L('  {b|Up} recalls the last command'), L('  {@cat about.txt ¦ grep VIT|cat about.txt ¦ grep VIT} works'), L('  {@ls -a|ls -a} shows hidden files')];
        return wide(c) ? [...this.cols2(A, B, c), NIL, ...this.cols2(D, tail, c)] : [...A, NIL, ...B, NIL, ...D, NIL, ...tail];
      } },
      home: { d: 'opening screen', run: () => this.home() },
      about: { d: 'who I am', run: (a, c) => this.about(c) },
      projects: { d: 'what I have built', run: (a, c) => this.projects(c) },
      skills: { d: 'what I work with', run: (a, c) => this.skills(c) },
      contact: { d: 'how to reach me', run: () => this.contact() },
      photo: { d: 'my portrait', args: ['ascii', 'tone', 'dither'], run: a => { const m = (a[0] || 'dither').replace(/^-+/, ''); if (!C.photo.args.includes(m)) return err('usage: photo [ascii|tone|dither]'); return [portrait(m, this.photoFrac()), L(C.photo.args.map(x => x === m ? `{i| ${x} }` : ` {@photo ${x}|${x}} `).join(' '))]; } },
      ls: { d: 'list files', path: true, run: (a, c, tty) => {
        const fl = a.filter(x => x[0] === '-').join(''), r = this.resolve(a.find(x => x[0] !== '-') || '');
        if (!r) return err(`ls: ${a.find(x => x[0] !== '-')}: no such file or directory`);
        const base = this.path(r.parts), kids = r.node.dir ? Object.entries(r.node.kids).filter(([k]) => fl.includes('a') || k[0] !== '.') : [[r.parts.at(-1), r.node]];
        const cell = ([k, v]) => { const n = k + (v.dir ? '/' : ''), p = r.node.dir ? `${base}/${k}` : base; return { n, m: v.dir ? `{@cd ${p}; ls|${n}}` : `{@cat ${p}|${n}}` }; };
        const cs = kids.map(cell);
        if (!tty) return cs.map(x => L(x.n));
        if (fl.includes('l')) return cs.map((x, i) => L(`{d|${kids[i][1].dir ? 'drwxr-xr-x' : '-rw-r--r--'} prakyath}  ${x.m}`));
        const w = Math.max(...cs.map(x => x.n.length)) + 3, per = Math.max(1, Math.floor((c + 3) / w)), out = [];
        for (let i = 0; i < cs.length; i += per) out.push(L(cs.slice(i, i + per).map(x => x.m + ' '.repeat(w - x.n.length)).join('').trimEnd()));
        return out;
      } },
      cd: { d: 'change directory', path: true, run: a => {
        if (a[0] === '-') { [this.cwd, this.prev] = [this.prev, this.cwd]; return [L(this.path())]; }
        const r = this.resolve(a[0] || '~'); if (!r) return err(`cd: ${a[0]}: no such directory`);
        if (!r.node.dir) return [L(`cd: ${a[0]}: not a directory. Try {@cat ${a[0]}|cat ${a[0]}}`)];
        this.prev = this.cwd; this.cwd = r.parts; return [];
      } },
      cat: { d: 'read a file', path: true, run: (a, c) => {
        if (!a.length) return [L('usage: cat <file>. Files are listed by {@ls|ls}.')];
        return a.flatMap(n => { const r = this.find(n); return !r ? err(`cat: ${n}: no such file`) : r.node.dir ? [L(`cat: ${n}: is a directory. Try {@ls ${this.path(r.parts)}|ls ${n}}`)] : r.node.fn(c); });
      } },
      open: { d: 'open a repo or link', path: true, args: ['github', 'linkedin', 'email', ...d.projects.map(p => p.id)], run: (a, c) => {
        const n = (a[0] || '').toLowerCase(); if (!n) return [L('usage: open ' + C.open.args.map(x => `{@open ${x}|${x}}`).join(' {d|or} '), 5)];
        if (n === 'github') return go(d.github); if (n === 'linkedin') return go(d.linkedin); if (n === 'email') return go('mailto:' + d.email);
        const r = this.find(a[0]); if (!r) return err(`open: ${a[0]}: nothing by that name`);
        return r.node.dir ? C.cd.run([this.path(r.parts)]).concat(C.ls.run([], c, true)) : r.node.url ? go(r.node.url) : r.node.fn(c);
      } },
      tree: { d: 'everything at once', run: () => {
        const out = [L('{b|~}')], walk = (n, pre, parts) => { const e = Object.entries(n.kids).filter(([k]) => k[0] !== '.'); e.forEach(([k, v], i) => { const last = i === e.length - 1, p = [...parts, k]; out.push(L(`{d|${pre}${last ? '└' : '├'}──} ` + (v.dir ? `{b|${k}/}` : `{@cat ${this.path(p)}|${k}}`))); if (v.dir) walk(v, pre + (last ? '    ' : '│   '), p); }); };
        walk(this.fs, '', []); return out;
      } },
      grep: { d: 'search the files', path: true, run: (a, c, tty, stdin) => {
        a = a.filter(x => x[0] !== '-'); if (!a[0]) return err('usage: grep <word> [file]');
        const q = a[0].toLowerCase(); const mark = s => { const i = s.toLowerCase().indexOf(q); return i < 0 ? null : s.slice(0, i) + `{i|${s.slice(i, i + q.length)}}` + s.slice(i + q.length); };
        if (stdin) return stdin.map(mark).filter(Boolean).map(s => L(s));
        const out = [], scan = (n, parts) => { if (n.dir) return Object.entries(n.kids).forEach(([k, v]) => k[0] !== '.' && scan(v, [...parts, k])); const p = this.path(parts); text(n.fn(80)).forEach(l => { const m = mark(l); if (m) out.push(L(`{@cat ${p}|${p.slice(2)}}: ${m}`, 2)); }); };
        if (a[1]) { const r = this.find(a[1]); if (!r) return err(`grep: ${a[1]}: no such file`); scan(r.node, r.parts); } else scan(this.fs, []);
        return out.length ? out : err(`grep: nothing matches "${a[0]}"`);
      } },
      theme: { d: 'phosphor colour', args: ['amber', 'green', 'white'], run: a => { if (!a[0]) return [L('Phosphor: ' + C.theme.args.map(x => x === hw.theme ? `{i| ${x} }` : ` {@theme ${x}|${x}} `).join(' '))]; if (!C.theme.args.includes(a[0])) return err('usage: theme [amber|green|white]'); hw.setTheme(a[0]); return [L(`Phosphor set to ${a[0]}.`)]; } },
      print: { d: 'plain copy on paper', run: () => { hw.paper(); return [L('Printing below. Scroll down for the plain copy.')]; } },
      history: { d: 'past commands', run: () => this.hist.map((h, i) => RAW(`${String(i + 1).padStart(4)}  ${h}`)) },
      clear: { d: 'wipe the screen', run: () => 'clear' },
      off: { d: 'power down', run: () => { setTimeout(() => hw.power(false), 350); return [L('Goodbye.')]; } },
      // Unlisted
      man: { hide: 1, run: a => { const n = a[0]; if (!n) return err('What manual page do you want?'); return C[n]?.d ? [L(`{b|${n}} - ${C[n].d}`)] : err(`No manual entry for ${n}`); } },
      pwd: { hide: 1, run: () => [L('/home/prakyath' + this.path().slice(1))] },
      whoami: { hide: 1, run: () => [L(`guest. The machine belongs to {@about|${d.name}}.`)] },
      echo: { hide: 1, run: a => [RAW(a.join(' '))] },
      date: { hide: 1, run: () => [L(new Date().toString())] },
      uname: { hide: 1, run: () => [L('prakyath-os, running in your browser')] },
      email: { hide: 1, run: () => go('mailto:' + d.email) }, github: { hide: 1, run: () => go(d.github) }, linkedin: { hide: 1, run: () => go(d.linkedin) },
      copy: { hide: 1, args: ['email'], run: () => { hw.copy(d.email); return []; } },
      banner: { hide: 1, run: a => { const w = (a.join(' ') || 'hello').slice(0, 40).split(/\s+/).map(x => x.slice(0, 12)).slice(0, 3); return [lettering(w, Math.min(1, Math.max(...w.map(x => x.length)) / 10))]; } },
      scope: { hide: 1, run: () => { hw.scope(); return []; } },
      degauss: { hide: 1, run: () => { hw.degauss(); return [L('*thunk*')]; } },
      reverse: { hide: 1, run: () => reverseGame(this) },
      exit: { hide: 1, run: () => C.off.run() }, reboot: { hide: 1, run: () => { hw.reboot(); return []; } },
      vim: { hide: 1, run: () => err('You are not trapped here. Lucky.') },
      rm: { hide: 1, run: () => err('rm: read-only file system. Nice try.') },
      sudo: { hide: 1, run: a => /^hire/.test(a.join(' ')) ? [L('Permission granted.'), ...go('mailto:' + d.email)] : err('guest is not in the sudoers file. {@sudo hire prakyath|sudo hire prakyath} would work, though.') },
    };
    C.dir = C.ls; C.gui = C.print; C.lpr = C.print; C.cls = C.clear; C.game = C.reverse; C.type = C.cat;
    return C;
  }
  cols2(A, B, c) { // two help columns
    const w = Math.floor(c / 2), n = Math.max(A.length, B.length);
    return Array.from({ length: n }, (_, i) => L(pad(A[i]?.t || '', w) + (B[i]?.t || '')));
  }
  // ---- running -----------------------------------------------------------
  exec(line) {
    const t = this.term; let out = [];
    line = line.trim().replace(/¦/g, '|'); if (!line) return out;
    if (line === '!!') line = this.hist.at(-1) || ''; 
    if (line && this.hist.at(-1) !== line) this.hist.push(line); this.hi = this.hist.length;
    for (const part of line.split(/;|&&/)) {
      let stdin = null, res = []; const stages = part.split('|');
      stages.forEach((st, i) => {
        const [name, ...args] = (st.match(/"[^"]*"|'[^']*'|\S+/g) || []).map(x => x.replace(/^(["'])(.*)\1$/, '$2'));
        if (!name) return;
        const last = i === stages.length - 1, key = name.toLowerCase(), c = Object.hasOwn(this.cmds, key) ? this.cmds[key] : null;
        if (!c && stdin && /^(wc|head|tail|sort)$/.test(key)) { const n = Math.abs(parseInt(args.join('').replace(/\D/g, ''))) || 10; res = key === 'wc' ? [L(String(stdin.length))] : (key === 'head' ? stdin.slice(0, n) : key === 'tail' ? stdin.slice(-n) : [...stdin].sort()).map(x => RAW(x)); }
        else res = c ? c.run(args, t.cols, last && !i, stdin) : this.unknown(name);
        if (res === 'clear') { out = 'clear'; res = []; }
        stdin = text(res);
      });
      if (out === 'clear') { out = []; out.clear = true; }
      out.push(...res);
    }
    return out;
  }
  unknown(name) {
    const near = Object.keys(this.cmds).filter(k => dist(k, name.toLowerCase()) <= Math.min(2, name.length - 2)).sort((a, b) => dist(a, name) - dist(b, name))[0];
    const shown = name.replace(/[{}|]/g, '').slice(0, 30);
    return [L(`${shown}: command not found. ` + (near ? `Did you mean {@${near}|${near}}?` : 'Try {@help|help}.'))];
  }
  /** Candidates for the word under the caret. */
  complete(input) {
    const seg = input.split(/;|&&|\|/).at(-1).trimStart(), words = seg.split(/\s+/), cur = words.at(-1);
    if (words.length === 1) return { cur, list: Object.keys(this.cmds).filter(k => k.startsWith(cur) && (cur || !this.cmds[k].hide)).sort().map(k => k + ' ') };
    const c = this.cmds[words[0]]; if (!c) return { cur, list: [] };
    let list = (c.args || []).filter(a => a.startsWith(cur)).map(a => a + ' ');
    if (c.path) {
      const cut = cur.lastIndexOf('/') + 1, base = cur.slice(0, cut), leaf = cur.slice(cut), r = this.resolve(base || '.');
      if (r?.node.dir) list.push(...Object.entries(r.node.kids).filter(([k, v]) => k.startsWith(leaf) && (leaf[0] === '.' || k[0] !== '.') && (words[0] !== 'cd' || v.dir)).map(([k, v]) => base + k + (v.dir ? '/' : ' ')));
    }
    return { cur, list: [...new Set(list)] };
  }
  suggest(input) {
    if (!input || this.mode) return '';
    const h = [...this.hist].reverse().find(x => x.startsWith(input) && x !== input); if (h) return h.slice(input.length);
    const { cur, list } = this.complete(input); return cur && list.length ? list[0].slice(cur.length).trimEnd() : '';
  }
}
export function text(items) {
  return items.flatMap(it => it.k === 'side' ? [...text([it.left]), ...text(it.right)] : it.k === 'img' ? (it.alt ? [it.alt] : []) : [it.spans ? it.spans.map(s => s.t).join('') : it.raw ? it.t : plain(it.t)]).map(s => s.replace(/\u00a0/g, ' ').replace(/\s+$/, '')).filter(Boolean);
}
function dist(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
  return d[a.length][b.length];
}
