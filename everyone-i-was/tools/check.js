// node tools/check.js          proves every room: solvable with n selves, impossible with n-1, no idle door.
// node tools/check.js write    also saves the shortest answers to solutions.js (used by "show me")
import { writeFileSync } from 'fs'; import { LEVELS } from '../levels.js'; import { solveLoop, solveAll } from './solve.js'; import { parse, runLoop, tickAll } from '../engine.js';
const out = []; let bad = 0;
LEVELS.forEach((L, i) => {
  if (L.stay) { out.push(null); return; }
  const bads = []; let r;
  if (L.n) {
    for (let k = 1; k < L.n; k++) if (solveLoop(L, k)) bads.push('works with ' + k);
    r = solveLoop(L, L.n); if (!r) bads.push('UNSOLVABLE'); else { const st = runLoop(parse(L), r.recs, L.n - 1); if (!st.at(-1).won) bads.push('replay fails'); out.push(r.recs); }
    L.map.forEach((q, y) => [...q].forEach((c, x) => { if (!'ABC~'.includes(c)) return; const m = L.map.map((s, j) => j === y ? s.slice(0, x) + '.' + s.slice(x + 1) : s), a = solveLoop({ map: m }, L.n), w = L.map.map((s, j) => j === y ? s.slice(0, x) + '#' + s.slice(x + 1) : s), b = solveLoop({ map: w }, L.n); if (a && a.T === r.T && b && b.T === r.T) bads.push(`idle ${c} at ${x},${y}`); }));
  } else {
    const goal = L.call ? (g, s) => s.pos.includes(g.phone) : L.out ? (g, s) => g.cell[s.pos[0]].k === 'plate' : null;
    r = solveAll(L, goal); if (!r) { bads.push('UNSOLVABLE'); out.push(null); } else out.push(r.rec);
  }
  if (bads.length) bad++;
  console.log(String(i).padStart(2), L.name.padEnd(26), r ? `T ${r.T} states ${r.states}` : '', bads.join('; '), r?.recs ? r.recs.join(' ') : r?.rec);
});
if (process.argv[2]) writeFileSync('solutions.js', '// Written by tools/check.js\nexport const SOLUTIONS = ' + JSON.stringify(out).replace(/\],/g, '],\n') + ';\n');
process.exit(bad ? 1 : 0);
