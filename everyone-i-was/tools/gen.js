// node tools/gen.js n seconds seed  -> random rooms, scored
import { parse, runLoop, isOpen } from '../engine.js'; import { solveLoop } from './solve.js';
const [n, secs, seed, opt = ''] = process.argv.slice(2); let s = +seed * 7919 + 1;
const R = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, ri = k => Math.floor(R() * k), pick = a => a[ri(a.length)];
function make() {
  const W = 5 + ri(3), H = 5 + ri(3), m = Array.from({ length: H }, () => Array(W).fill('.'));
  const nd = 1 + ri(3), cols = 'ABC'.slice(0, nd); let used = [];
  const split = (x0, y0, x1, y1, dep) => {
    const w = x1 - x0 + 1, h = y1 - y0 + 1; if (dep > 3 || (w < 3 && h < 3) || (dep > 1 && R() < .25)) return;
    const v = w > h ? true : h > w ? false : R() < .5;
    if (v ? w < 3 : h < 3) return;
    const at = v ? x0 + 1 + ri(w - 2) : y0 + 1 + ri(h - 2), len = v ? h : w, op = [ri(len)]; if (len > 2 && R() < .45) op.push(ri(len));
    for (let i = 0; i < len; i++) { let c = '#'; if (op.includes(i)) { const r = R(); c = r < (opt.includes('F') ? .5 : .72) ? pick(cols) : opt.includes('c') && r < .9 ? '~' : opt.includes('w') && r < .9 ? pick(v ? '<>' : '^v') : '.'; } v ? m[y0 + i][at] = c : m[at][x0 + i] = c; }
    if (v) { split(x0, y0, at - 1, y1, dep + 1); split(at + 1, y0, x1, y1, dep + 1); } else { split(x0, y0, x1, at - 1, dep + 1); split(x0, at + 1, x1, y1, dep + 1); }
  };
  split(0, 0, W - 1, H - 1, 0);
  const free = []; m.forEach((r, y) => r.forEach((c, x) => c === '.' && free.push([x, y])));
  const put = c => { if (!free.length) return false; const [x, y] = free.splice(ri(free.length), 1)[0]; m[y][x] = c; return true; };
  const flat = m.flat(); for (const c of cols) if (flat.includes(c)) { put(c.toLowerCase()); if (opt.includes('t') && R() < .3) put(c.toLowerCase()); }
  put('e'); if (opt.includes('t') && R() < .25) put('e'); if (!put('S')) return null;
  const ex = m[0].map((c, x) => '#ABC'.includes(c) ? -1 : x).filter(x => x >= 0); if (!ex.length) return null;
  const e = pick(ex); return { map: [' '.repeat(e) + 'E' + ' '.repeat(W - e - 1), ...m.map(r => r.join(''))] };
}
const best = [], end = Date.now() + secs * 1e3; let tried = 0;
while (Date.now() < end) {
  const L = make(); if (!L) continue; tried++;
  if (opt.includes('F') && !L.map.join('').includes('~')) continue;
  let bad = false; for (let k = 1; k < n && !bad; k++) if (solveLoop(L, k)) bad = true; if (bad) continue;
  const r = solveLoop(L, +n, 2e5); if (!r || r.big || r.T < 9) continue;
  // every door must matter
  const g = parse(L); let idle = 0; const seen = new Set(L.map.join('').match(/[ABC~<>^v]/g) || []);
  for (let y = 0; y < L.map.length; y++) for (let x = 0; x < L.map[y].length; x++) if ('ABC~<>^v'.includes(L.map[y][x]) && L.map[y][x] !== ' ') {
    const w = L.map.map((q, j) => j === y ? q.slice(0, x) + '#' + q.slice(x + 1) : q), a = solveLoop({ map: w }, +n, 2e5); const o = L.map.map((q, j) => j === y ? q.slice(0, x) + '.' + q.slice(x + 1) : q), b = solveLoop({ map: o }, +n, 2e5);
    if ((a && a.T === r.T) || (b && b.T === r.T)) idle++;
  }
  if (idle) continue;
  const st = runLoop(g, r.recs, n - 1); let sw = 0, prev = ''; for (const q of st) { const v = 'abce'.split('').map(c => +isOpen(g, c, q.pos)).join(''); if (prev && v !== prev) sw++; prev = v; }
  best.push({ sc: r.T + sw * 3 - idle * 6, T: r.T, sw, idle, map: L.map, recs: r.recs });
  best.sort((a, b) => b.sc - a.sc); best.length = Math.min(best.length, 14);
}
console.log('tried', tried); for (const b of best) console.log(`\nscore ${b.sc} T ${b.T} switches ${b.sw} idle ${b.idle}\n` + b.map.join('\n') + '\n' + b.recs.join(' | '));
