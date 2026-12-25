// node tools/check.js: checks the map, then lets the bot deliver to every organ and fly every vessel.
global.window = global; const path = require('path');
require(path.join(__dirname, '../vessels.js')); require(path.join(__dirname, '../engine.js'));
const { Game, nodes, edges, organs, WORLDS, other, exits } = ENGINE; let bad = 0; const fail = (m) => { bad++; console.log('FAIL', m); };
for (const n of organs) for (const k of ['ic', 'f', 'c']) if (!n[k]) fail(`${n.id} has no ${k}`);
for (const n of nodes.values()) if (/\{|undefined/.test(JSON.stringify([n.f, n.c, n.n, n.vessel]))) fail(`text ${n.id}`);
for (const w of WORLDS) for (const id of w.first || []) if (!nodes.get(id)?.n) fail(`first order ${id}`);
let rides = 0, bumps = 0, bosses = 0, evs = {}; let worst = [0, ''], miss = 0, shots = 0; const flown = new Set();
const where = {}; const play = (w, orders) => {
  const g = Game((k, d) => { if (k === 'land') flown.add(d.e); if (k === 'ride') rides++; if (k === 'bump') bumps++; if (k === 'boss' && !d.b.hp) bosses++; if (k === 'event') evs[d.k] = (evs[d.k] || 0) + 1; if (k === 'splat') { const f = g.fl, q = `${d.why}@${f.from.id}>${f.e ? other(f.e, f.from).id : '?'}:${d.why}${g.fuseBlew ? ' fuse' : ''}`; where[q] = (where[q] || 0) + 1; } }); g.start(w, { orders }); let t = 0, last = 0, li = 0;
  while (!g.run.over && t < 400) { const goal = nodes.get(g.run.orders[g.run.i]); g.bot(goal); g.update(1 / 60); t += 1 / 60; if (g.run.i !== li) { li = g.run.i; if (t - last > worst[0]) worst = [t - last, orders.join()]; last = t; } }
  if (!g.run.over) fail(`stuck ${w.id} ${orders} at ${g.cur.id} (${g.kind(g.cur)})`);
  miss += g.run.miss; shots += g.run.shots;
};
for (const w of WORLDS) { const pool = organs.filter((n) => !w.groups || w.groups.includes(n.group)); for (const n of pool) play(w, [n.id]); for (let i = 0; i < 40; i++) play(w, Array.from({ length: 4 }, () => pool[Math.floor(Math.random() * pool.length)].id).filter((x, k, a) => a.indexOf(x) === k)); if (w.first) play(w, w.first); }
console.log(`${nodes.size} cannons, ${edges.length} vessels, ${organs.length} organs. Bot: ${shots} shots, ${miss} misses. Longest single order ${worst[0].toFixed(0)}s (${worst[1]}). Vessels not flown: ${edges.filter((e) => !flown.has(e)).map((e) => e.a.id + '>' + e.b.id).join(' ') || 'none'}`);
// How wide is each timing window? Share of the cycle in which a tap lands.
const slim = []; for (const e of edges) for (const [n, m] of [[e.a, e.b], [e.b, e.a]]) { if (e.oneway && n === e.b) continue; const g = Game(); let ok = 0, run = 0, best = 0; for (let t = 0; t < 2.5; t += 0.02) { if (g.clear(n, e, t)) { ok++; run++; best = Math.max(best, run * 0.02); } else run = 0; } if (best < 0.3) slim.push(`${n.id}>${m.id} ${best.toFixed(2)}s`); }
console.log('Bot misses:', where); console.log({ rides, bumps, bosses, evs }); console.log('Narrow windows:', slim.join(', ') || 'none'); process.exit(bad ? 1 : 0);
