// The difficult puzzles, played without pictures: the same physics and rules as the game, in the same fixed steps, thousands of times faster.
// node art/puzzle.mjs show ID MOVES OUT.json   plays one line of moves, like 0:-1.5,t3,1:0.4,w2 (drop kind 0 at -1.5, tap a glowing kind 3, drop kind 1 at .4, wait 2 seconds)
// node art/puzzle.mjs scan ID [SECONDS] [GRID]  how often random drops win, and which drops do    node art/puzzle.mjs wide ID MOVES   how far each drop of a solution may be off
import { Jar, makeBody } from '../jelly.js'; import { KINDS, MODES, topW, POWERS, SPECIAL } from '../monsters.js';
import { PUZZLES } from '../puzzles.js';
const DT = 1 / 120, EGG = 18, COZY = process.env.COZY ? +process.env.COZY : .35; // as in game.js
export class Play {
  constructor(l) {
    this.l = l; this.M = MODES[l.mode || 'classic']; this.dead = ''; this.win = false; this.drops = 0; this.made = 0; this.cool = 0; this.clear = 0; this.played = 0; this.log = []; this.last = null; this.stage = 0; this.t = 0;
    const me = this, j = this.j = new Jar({
      fuse(k, x, y) { const n = k + 1; if (k >= 8) return null; const b = me.mk(n, x, y); b.born = true; b.wait = .15; b.charge = POWERS[n] && !l.calm ? 1 : 0; me.fused(b); return b; },
      hit(b, v, o) { if (me.egg) me.feel(b, v, o); b.landed = true; if (o) o.landed = true; }, shove(o, v) { if (o.stone === 'egg' && v > 3.5) me.crack(o); },
      pad(p) { me.log.push([+me.t.toFixed(2), 'pad', p.pad, p.on]); }, hole(b, h, o) { if (!o) me.log.push([+me.t.toFixed(2), 'hole', b.kind, +Math.hypot(b.vx, b.vy).toFixed(1)]); }, boing(b, p, v) { me.log.push([+me.t.toFixed(2), 'boing', b.kind, +v.toFixed(1)]); },
      grow(o) { const i = j.b.indexOf(o), n = me.mk(o.kind + 1, o.x, o.y); n.vx = o.vx; n.vy = o.vy + 1.5; n.landed = true; n.grow = .72; n.R = n.R0 * .72; n.charge = POWERS[n.kind] ? 1 : 0; j.b[i] = n; },
    }, this.M); j.shape = j.wallsNear = j.poke = () => { }; let s = 7; j.rnd = () => (s = s * 48271 % 2147483647) / 2147483647; j.ids = 1; j.need = l.need || 2; j.planks = (l.planks || []).map(p => ({ T: .17, a: 0, ...p })); j.holes = (l.holes || []).map(h => ({ ...h }));
    for (const [k, x, y, st, tilt] of l.jar || []) { const b = this.mk(k, x, y); b.landed = true; b.a = tilt || 0; if (st === 'glow') b.charge = 1; else if (st) { b.stone = st; b.hp = st === 'egg' ? l.hp || 3 : l.thick0 || 2; if (st === 'nap') b.im *= .1; if (st === 'egg') this.egg = b; } j.add(b); } j.calm = 1.5; this.cool = .2;
  }
  mk(k, x, y) { const b = makeBody(k, KINDS[k].R, x, y); b.special = KINDS[k].special; b.wild = b.special === 'wild'; return b; }
  fused(b) { const l = this.l, j = this.j; this.made++; this.log.push([+this.t.toFixed(2), 'made', b.kind, +b.x.toFixed(2), +b.y.toFixed(2)]);
    for (const o of j.b) if (o.stone === 'ice' && Math.hypot(o.x - b.x, o.y - b.y) < o.R + b.R0 * 1.15 + .3) { o.hp--; if (!o.hp) { o.stone = undefined; o.age = 0; o.wait = .5; } } if (l.win === 'ice' && !j.b.some(o => o.stone === 'ice')) this.win = true;
    for (const p of [...j.planks]) if (p.hp && j.boardAt(b, p)[2] < b.R0 + .25 && !--p.hp) j.planks = j.planks.filter(o => o !== p); if (b.kind === l.goal) this.win = true; }
  feel(b, v, o) { const e = this.egg, S = this.l.soft, x = b === e ? o : o === e ? b : null; if (x) v *= Math.sqrt(x.R0 / .7); if (b === e && !o) { if (v > S) this.crack(e); return; } if (x) { const th = this.j.pow || this.played - (x.thrown ?? -9) < 1.6; if (v > (th ? 4 : (x.eggT || 0) < .15 ? S : S + 3)) this.crack(e); return; }
    if (!o || v < S + 2) return; let q = b.y > o.y ? o : b, f = v * Math.sqrt(q.R0 / .7); for (let n = 0; n < 4; n++) { f *= .88; if (f < S) return; const under = this.j.b.filter(k => k !== q && k.y < q.y && Math.hypot(k.x - q.x, k.y - q.y) < (k.R + q.R) * 1.06 && Math.abs(k.x - q.x) < (k.R + q.R) * .5); if (under.includes(e)) { this.crack(e); return; } if (!(q = under[0])) return; } }
  crack(e) { if (this.played < 1.2 || this.played - (e.last ?? -1) < .5) return; e.last = this.played; this.log.push([+this.t.toFixed(2), 'crack', e.hp - 1]); if (--e.hp > 0) return; if (this.l.win === 'crack') this.win = true; else this.dead = 'egg'; }
  step() {
    const j = this.j, l = this.l, g = DT; this.t += g; this.played += g; this.cool -= g; j.step(g); if (this.win || this.dead) return;
    for (const b of [...j.b]) if (b.special === 'bomb' && (b.landed || b.age > 3)) { b.st = (b.st || 0) + g; if (b.st > 1.7) { const hit = j.b.filter(o => o !== b && !o.merging && Math.hypot(o.x - b.x, o.y - b.y) < (o.R + b.R) * 1.04 + .06 && (o.special ? !o.wild : o.kind < 5)); j.b = j.b.filter(o => o !== b && !hit.includes(o)); this.log.push([+this.t.toFixed(2), 'bomb', hit.map(o => o.kind).join('')]); j.blast(b.x, b.y, 3.2, 10); j.calm = Math.max(j.calm, 1.4); } }
    if (this.egg) for (const b of j.b) { if (b === this.egg) continue; if (j.pow && Math.hypot(b.vx, b.vy) > 3) b.thrown = this.played; b.eggT = Math.hypot(b.x - this.egg.x, b.y - this.egg.y) < (b.R + this.egg.R) * 1.04 ? (b.eggT || 0) + g : b.eggT || 0; }
    if (l.calm) for (const b of j.b) b.charge = 0;
    if (l.win === 'one' && this.drops && j.b.length === 1 && !j.merges.length) { if ((this.clear += g) > .2) this.win = true; }
    if (l.want) { this.clear = l.want.every(([k, n]) => j.b.filter(b => b.kind === k && b.landed && !b.stone && !b.merging && !b.bub).length >= n) ? this.clear + g : 0; if (this.clear > (l.hold || .25)) this.win = true; }
  }
  quiet() { const j = this.j; return !j.merges.length && !j.pow && !j.b.some(b => b.tube || b.age < .6 || Math.hypot(b.vx, b.vy) > .9 || (b.special && !b.wild)); }
  run(s) { for (let t = 0; t < s && !this.win && !this.dead; t += DT) this.step(); }
  rest(max = 7) { let q = 0; for (let t = 0; t < max && !this.win && !this.dead; t += DT) { this.step(); q = this.quiet() ? q + DT : 0; if (q > .4 && t > .5) break; } }
  drop(k, x) { while (this.cool > 0) this.step(); const M = this.M, b = this.mk(k, Math.max(-topW(M) + KINDS[k].R, Math.min(topW(M) - KINDS[k].R, x)), M.DROP); b.vy = -3; b.vx = -3 * Math.sin(M.lean || 0); b.charge = POWERS[k] && !this.l.calm ? 1 : 0; this.j.add(b); this.last = b; this.drops++; if (this.l.win === 'one' && !this.l.hard) this.j.cozy = COZY; this.cool = M.cool; }
  tap(k) { const b = this.j.b.find(b => b.charge && b.kind === k); if (b && this.j.power(b)) { b.charge = 0; return true; } return false; }
  go(m) { if (m.w) this.run(m.w); else if (m.tap !== undefined) { this.tap(m.tap); this.rest(); } else { this.drop(m.k, m.x); if (m.q) this.run(m.q); else this.rest(); } return this; }
}
export const play = (l, moves, t0 = .8) => { const p = new Play(l); p.run(t0); for (const m of moves) { if (p.win || p.dead) break; p.go(m); } if (!p.win && !p.dead) l.want ? p.run(4.5) : p.rest(3); return p; };
const parse = s => s ? s.split(',').map(q => q[0] === 't' ? { tap: +q.slice(1) } : q[0] === 'w' ? { w: +q.slice(1) } : (([k, x, w]) => ({ k: +k, x: +x, ...(w ? { q: +w } : {}) }))(q.split(':'))) : [], fmt = ms => ms.map(m => m.tap !== undefined ? 't' + m.tap : m.w ? 'w' + m.w : `${m.k}:${m.x.toFixed(2)}${m.q ? ':' + m.q : ''}`).join(',');
// Every order somebody could choose
export const orders = l => { const bag = l.bag ? l.bag.flatMap(([k, n]) => Array(n).fill(k)) : l.row.slice(0, l.drops), out = new Set(); if (!l.bag) return [bag]; const go = (a, b) => { if (!b.length) { out.add(a.join()); return; } for (let i = 0; i < b.length; i++) go([...a, b[i]], b.filter((_, q) => q !== i)); }; if (bag.length > 6) return [bag]; go([], bag); return [...out].map(s => s.split(',').map(Number)); };
if (process.argv[1]?.endsWith('puzzle.mjs')) {
  const [, , cmd, id, a, b] = process.argv, all = PUZZLES.filter(l => id === 'all' || l.id === id), fs = await import('node:fs');
  if (cmd === 'show') { const l = all[0], p = new Play(l), T = new Map(), rec = () => { for (const b of p.j.b) { const q = T.get(b.id) || T.set(b.id, { k: b.kind, p: [] }).get(b.id); q.p.push([+b.x.toFixed(2), +b.y.toFixed(2)]); } }; const st = p.step.bind(p); let n = 0; p.step = () => { st(); if (n++ % 4 === 0) rec(); }; rec(); p.run(.8); const start = p.j.b.map(b => [b.kind, b.x, b.y, b.stone]); for (const m of parse(a)) { if (p.win || p.dead) break; p.go(m); } if (!p.win && !p.dead) p.run(4); console.log(id, p.win ? 'WIN' : p.dead || 'no', p.t.toFixed(1) + 's', JSON.stringify(p.log)); console.log('left', JSON.stringify(p.j.b.map(b => [b.kind, +b.x.toFixed(2), +b.y.toFixed(2)])));
    if (b) fs.writeFileSync(b, JSON.stringify({ id, W: p.M.W, LINE: p.M.LINE, DROP: p.M.DROP, blocks: p.M.blocks, planks: l.planks || [], holes: l.holes || [], start, end: p.j.b.map(b => [b.kind, b.x, b.y, b.stone]), paths: [...T.values()], R: KINDS.map(k => k.R), win: p.win })); }
  if (cmd === 'scan') for (const l of all) { // random moves: an honest picture of how far luck gets you. Somebody glowing is tapped now and then
    const O = orders(l), T = Date.now(), secs = +(a || 20), hit = []; let n = 0; const glow = (l.jar || []).filter(q => q[3] === 'glow').map(q => q[0]), one = O[0].length === 1 && O.length === 1 && !glow.length && !l.planks?.some(p => p.go || p.spin), G = +(b || 100);
    for (; Date.now() - T < secs * 1e3 && (!one || n < G); n++) { const o = O[Math.floor(Math.random() * O.length)], ms = []; const g = [...glow, ...(l.calm ? [] : o.filter(k => POWERS[k]))]; for (const k of o) { if (g.length && Math.random() < .4) ms.push({ tap: g.shift() }); const m = topW(MODES[l.mode || 'classic']) - KINDS[k].R; if (l.planks?.some(p => p.go || p.spin)) ms.push({ w: Math.random() * 4 + .01 }); ms.push({ k, x: one ? -m + 2 * m * n / (G - 1) : (Math.random() * 2 - 1) * m }); } for (const k of g) ms.push({ tap: k }); const p = play(l, ms); if (p.win) hit.push(fmt(ms)); }
    console.log(l.id, `${hit.length}/${n} = ${(hit.length / n * 100).toFixed(2)}%`, l.sol ? 'ours ' + (play(l, parse(l.sol)).win ? 'WIN' : 'FAILS') : '', '\n   ' + hit.slice(0, one ? 99 : 14).join('\n   ')); }
  if (cmd === 'wide') for (const l of all) { const ms = parse(a || l.sol), out = []; if (!play(l, ms).win) { console.log(l.id, 'does not win'); continue; } for (const [i, m] of ms.entries()) if (m.x !== undefined) { const ok = d => play(l, ms.map((q, n) => n === i ? { ...q, x: q.x + d } : q)).win; let lo = 0, hi = 0; while (lo > -1.5 && ok(lo - .03)) lo -= .03; while (hi < 1.5 && ok(hi + .03)) hi += .03; out.push(`${m.k}: ${(m.x + lo).toFixed(2)} to ${(m.x + hi).toFixed(2)} (${(hi - lo).toFixed(2)})`); } console.log(l.id, out.join('   ')); }
}
