// Exhaustive solvers. A loop room is the same problem as n selves acting at the same time,
// so a search over their joint positions finds the true shortest answer, or proves there is none.
import { parse, target, tickAll, isOpen } from '../engine.js';
const D = ['U', 'D', 'L', 'R', 'W'];
export function solveLoop(level, n, cap = 6e6) {
  const g = level.w ? level : parse(level), N = g.w * g.h;
  const cr = []; g.cell.forEach((c, i) => c.k === 'crumble' && cr.push(i));
  const P = g.plates.length, colors = 'abce', need = [...colors].map(c => g.plates.reduce((m, p, i) => p.c === c ? m | 1 << i : m, 0));
  const cells = []; const id = new Int16Array(N).fill(-1);
  g.cell.forEach((c, i) => { if (c.k !== 'void' && c.k !== 'wall') { id[i] = cells.length; cells.push(i); } });
  const M = cells.length, pb = cells.map(i => { const k = g.plates.findIndex(p => p.i === i); return k < 0 ? 0 : 1 << k; });
  // static moves; dest, needed plate mask
  const dst = new Int16Array(M * 5).fill(-1), req = new Int32Array(M * 5);
  const empty = new Set(), all = g.plates.map(p => p.i);
  cells.forEach((c, a) => D.forEach((d, k) => {
    if (d === 'W') { dst[a * 5 + k] = a; return; }
    const t = target(g, c, d, all, empty); if (t < 0) return;
    dst[a * 5 + k] = id[t]; const q = g.cell[t]; if (q.k === 'door' || q.k === 'exit') req[a * 5 + k] = need[colors.indexOf(q.c)];
  }));
  const crBit = cells.map(i => cr.indexOf(i) < 0 ? 0 : 1 << cr.indexOf(i)), ex = id[g.exit];
  const S = (M ** n) << cr.length; if (S > 4e7) return { big: true };
  const seen = new Int32Array(S).fill(-1), q = [], par = [], how = [];
  const enc = (p, b) => { const s = p.slice().sort((x, y) => x - y); let v = b; for (const x of s) v = v * M + x; return v; };
  const st0 = Array(n).fill(id[g.start]); q.push([st0, 0]); par.push(-1); how.push(''); seen[enc(st0, 0)] = 0;
  for (let h = 0; h < q.length; h++) {
    if (h > cap) return { big: true };
    const [p, b] = q[h]; let mask = 0; for (const x of p) mask |= pb[x];
    const opts = p.map(x => { const o = []; for (const k of [4, 0, 1, 2, 3]) { const t = dst[x * 5 + k]; if (t < 0) continue; if ((req[x * 5 + k] & mask) !== req[x * 5 + k]) continue; if (k < 4 && crBit[t] & b) continue; o.push(k); } return o; });
    for (let i = 0; i < n; i++) for (const k of opts[i]) if (dst[p[i] * 5 + k] === ex && k < 4) {
      const acts = Array(n).fill('W'); acts[i] = D[k]; const seq = [acts]; for (let z = h; par[z] >= 0; z = par[z]) seq.push([...how[z]].map(c => D[c])); seq.reverse();
      const recs = p.map((_, j) => seq.map(a => a[j]).join('')); const last = recs.splice(i, 1)[0]; recs.push(last);
      return { T: seq.length, recs, states: q.length };
    }
    const go = (i, np, a) => {
      if (i === n) {
        let nb = b; for (const x of p) if (crBit[x] && !np.includes(x)) nb |= crBit[x];
        const e = enc(np, nb); if (seen[e] < 0) { seen[e] = q.length; q.push([np.slice(), nb]); par.push(h); how.push(a); } return;
      }
      for (const k of opts[i]) { const t = dst[p[i] * 5 + k]; if (t === ex) continue; np[i] = t; go(i + 1, np, a + k); }
    };
    go(0, [], '');
  }
  return null;
}
export function solveAll(level, goal) {
  const g = parse(level), q = [{ pos: g.starts, broken: new Set() }], par = [-1], how = [''];
  const key = s => s.pos.join() + '|' + [...s.broken].sort().join(), seen = new Set([key(q[0])]);
  for (let h = 0; h < q.length; h++) for (const d of 'UDLR') {
    const s = tickAll(g, q[h], d), k = key(s); if (seen.has(k)) continue; seen.add(k);
    q.push(s); par.push(h); how.push(d);
    if (goal ? goal(g, s) : s.won) { let r = ''; for (let z = q.length - 1; par[z] >= 0; z = par[z]) r = how[z] + r; return { T: r.length, rec: r, states: q.length }; }
    if (q.length > 3e5) return { big: true };
  }
  return null;
}
