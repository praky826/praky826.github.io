// Reverse Coding: a black-box puzzle. Feed it numbers, work out the rule.
const L = (t, hang = 0) => ({ k: 't', t, hang });
const LEVELS = ['2*x+3', 'x^2-1', 'x%7', '100-3*x', 'x*(x+1)/2', 'x^2%10'];
/** Tiny arithmetic parser: + - * / % ^ ( ) x and numbers. No eval. */
export function compile(src) {
  const tk = src.toLowerCase().replace(/^\s*(y|f\(x\))\s*=/, '').replace(/\*\*/g, '^').match(/\d+\.?\d*|[-+*/%^()x]|\S/g) || []; let i = 0;
  const prim = () => { const t = tk[i++]; if (t === '(') { const e = sum(); if (tk[i++] !== ')') throw 0; return e; } if (t === 'x') return x => x; if (/^\d/.test(t || '')) return () => +t; throw 0; };
  const pow = () => { const a = prim(); if (tk[i] === '^') { i++; const b = un(); return x => a(x) ** b(x); } return a; };
  const un = () => { if (tk[i] === '-') { i++; const a = un(); return x => -a(x); } return pow(); };
  const mul = () => { let a = un(); while (i < tk.length) { const o = tk[i]; if ('*/%'.includes(o)) i++; else if (!/^[x(\d]/.test(o)) break; const l = a, r = un(); a = o === '/' ? x => l(x) / r(x) : o === '%' ? x => l(x) % r(x) : x => l(x) * r(x); } return a; };
  const sum = () => { let a = mul(); while (tk[i] === '+' || tk[i] === '-') { const o = tk[i++], l = a, r = mul(); a = o === '+' ? x => l(x) + r(x) : x => l(x) - r(x); } return a; };
  const f = sum(); if (i < tk.length) throw 0; return f;
}
export function reverseGame(sh) {
  let n = 0, tries = 0;
  const box = () => [L(`{i| BOX ${n + 1} OF ${LEVELS.length} }`), L('x {d|─▶} {b|▒▒▒▒▒▒} {d|─▶} ?')];
  const say = () => [L('{@1|1} {@2|2} {@3|3} {@5|5} {@10|10} {@20|20}   {@solve|show the rule}   {@quit|quit}')];
  sh.mode = {
    prompt: '{b|x or rule>} ', name: 'REVERSE',
    line(s) {
      s = s.trim(); if (!s) return say();
      if (/^(q|quit|exit)$/i.test(s)) { sh.mode = null; return [L('Back to the shell.')]; }
      const f = compile(LEVELS[n]);
      const next = msg => { n++; tries = 0; if (n >= LEVELS.length) { sh.mode = null; return [L(msg), L('{b|All six boxes opened.} That is reverse coding.'), L('{@achievements|How Prakyath did at the real one}'.replace('@achievements', '@cat achievements.log'))]; } return [L(msg), { k: 't', t: '' }, ...box(), ...say()]; };
      if (/^solve$/i.test(s)) return next(`The rule was {b|${LEVELS[n]}}.`);
      if (/^-?\d+$/.test(s)) { tries++; const x = Math.max(-999, Math.min(999, +s)); return [L(`${x} {d|─▶} {b|${f(x)}}` + (tries === 5 ? '   {d|Think you have it? Type a rule, like 4*x+1}' : ''))]; }
      let g; try { g = compile(s); } catch { return [L('Type a whole number to test the box, or a rule such as 4*x+1.')]; }
      for (let x = 0; x < 30; x++) if (Math.abs(f(x) - g(x)) > 1e-9) return [L(`Not quite. At x = ${x} the box gives {b|${f(x)}}, your rule gives {b|${+g(x).toFixed(3)}}.`)];
      return next(`{b|Correct.} ${LEVELS[n]}, after ${tries} ${tries === 1 ? 'test' : 'tests'}.`);
    }
  };
  return [L('Each box hides a rule. Send in numbers, watch what comes out, then type the rule as a formula in x.'), { k: 't', t: '' }, ...box(), ...say()];
}
