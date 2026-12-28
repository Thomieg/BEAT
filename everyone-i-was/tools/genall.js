// node tools/genall.js n seconds seed opts   together rooms. opts: d doors, c crumble, m mirror
import { parse, tickAll, isOpen } from '../engine.js'; import { solveAll } from './solve.js';
const [n, secs, seed, opt = ''] = process.argv.slice(2); let s = +seed * 7919 + 1;
const R = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, ri = k => Math.floor(R() * k);
const best = [], end = Date.now() + secs * 1e3; let tried = 0;
while (Date.now() < end) {
  const W = 5 + ri(3), H = 5 + ri(3), m = Array.from({ length: H }, () => Array(W).fill('.'));
  const free = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) free.push([x, y]);
  const put = (c, k = 1) => { while (k--) { const [x, y] = free.splice(ri(free.length), 1)[0]; m[y][x] = c; } };
  put('#', 4 + ri(6)); opt.includes('e') || put(' ', ri(5)); for (let i = 1; i <= +n; i++) put(String(i)); 
  if (R() < .5) { const x = 1 + ri(W - 2), y = 1 + ri(H - 2); for (let i = 0; i < +n; i++) { const X = x + (i % 2), Y = y + (i >> 1); if (m[Y]?.[X] === '.') { m[Y][X] = 'o'; const k = free.findIndex(f => f[0] === X && f[1] === Y); if (k >= 0) free.splice(k, 1); } else put('o'); } } else put('o', +n);
  if (opt.includes('d')) { put('a'); put('A', 1 + ri(2)); if (R() < .4) { put('b'); put('B', 1 + ri(2)); } }
  if (opt.includes('c')) put('~', 1 + ri(3));
  const mirror = opt.includes('m') ? Array(+n).fill(0).map((_, i) => +(i === n - 1)) : [];
  const L = { map: m.map(r => r.join('')), mirror }; tried++;
  const r = solveAll(L); if (!r || r.big || r.T < 8 || (opt.includes('e') && r.T > +(process.argv[6] || 13))) continue;
  let idle = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ('AB~'.includes(m[y][x])) { const sub = c => ({ mirror, map: L.map.map((q, j) => j === y ? q.slice(0, x) + c + q.slice(x + 1) : q) }); const a = solveAll(sub('#')), b = solveAll(sub('.')); if (a && a.T === r.T || b && b.T <= r.T && b.T === r.T) idle++; }
  if (idle) continue;
  let bumps = 0, st = { pos: parse(L).starts, broken: new Set() }; const g = parse(L); for (const d of r.rec) { st = tickAll(g, st, d); bumps += st.bump.filter(Boolean).length; }
  best.push({ sc: r.T + bumps, T: r.T, bumps, L, rec: r.rec }); best.sort((a, b) => b.sc - a.sc); best.length = Math.min(best.length, 9);
}
console.log('tried', tried); for (const b of best) console.log(`\nT ${b.T} bumps ${b.bumps}\n` + b.L.map.join('\n') + '\n' + b.rec);
