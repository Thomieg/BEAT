// Plays every case with simple bots and prints how each heart ends. node tools/check.js
const E = require('../engine.js'), D = require('../data.js');
function run(id, skill, seed) {
  let x = seed; Math.random = () => (x = (x * 16807) % 2147483647) / 2147483647;
  const G = E.create(id), S = G.S; let next = 0, trace = [];
  for (let i = 0; i < 40000 && !S.over; i++) {
    const M = G.step(0.05);
    if (S.pick) G.perk(S.pick[0]);
    for (const e of G.ev.splice(0)) { if (e.type === 'beat') G.collect(e.n * e.v * (skill.pick)); if (e.type === 'embolus' && Math.random() < skill.pick) G.catchClot(); }
    if (S.t > next) {
      next = S.t + skill.every; if (Math.round(S.t) % 40 === 0) trace.push([S.age | 0, M.o, M.s, M.ox, M.w, M.ef, S.lv.v, S.lv.h, S.lv.fib, S.lv.c, S.lungs, S.liver, S.atp].map((n) => +n.toFixed(2)).join(' '));
      if (skill.idle) continue; const big = skill.fix && ['patch', 'valve'].find((k) => G.shown(k) && !(k === 'patch' && S.rev));
      const can = (k) => G.shown(k) && S.atp >= G.price(k) && !(S.cool[k] > 0), soft = S.scar && S.scar.soft > 0;
      if (S.occl > 0) { if (can('stent')) G.buy('stent'); }
      else if (big && can(big)) G.buy(big);
      else if (M.s > 1.2 && S.lv.h < 23 && !skill.nostack && S.atp > G.stackCost('lv')) G.stack('lv');
      else if (M.rs > 1.2 && S.rv.h < 14 && S.atp > G.stackCost('rv')) G.stack('rv');
      else if (M.o < 0.98 && !soft && S.atp > G.pullCost('lv')) G.pull(M.lim, 1, 1);
      else if (M.ox < 1.02 && can('cap')) G.buy('cap');
      else if (S.t < 120 && can('mito')) G.buy('mito');
      else if (S.lungs > 60 && can('diur')) G.buy('diur');
      else if (!big || S.atp > G.price(big) * 2) for (const k of ['mito', 'stent', 'ac', 'ace', 'bb', 'mra', 'sglt', 'bos', 'resect', 'cap']) if (can(k) && (k !== 'stent' || M.sten > 0.15)) { G.buy(k); break; }
    }
  }
  return { S, trace };
}
const skills = { idle: { idle: true, pick: 0.5, every: 1 }, casual: { pick: 0.55, every: 2.2 }, good: { pick: 0.85, every: 0.9, fix: true } };
let bad = 0;
for (const c of D.CASES) for (const k in skills) {
  const r = [11, 77, 1234].map((s) => run(c.id, skills[k], s)); console.log(c.id.padEnd(9), k.padEnd(7), r.map((q) => `${q.S.over ? q.S.over.jar : 'NONE'}@${q.S.over?.age}${q.S.over?.won ? '*' : ''} ef${(q.S.over?.ef * 100) | 0} ${q.S.t | 0}s v${q.S.lv.v | 0} h${q.S.lv.h.toFixed(0)} atp${q.S.earned | 0}`).join(' | '));
  if (!(c.physio && k === 'idle') && r.some((q) => !q.S.over || !D.JARS[q.S.over.jar] || !Number.isFinite(q.S.lungs))) bad++;
  if (process.argv[2] === c.id && process.argv[3] === k) console.log('age out stress ox wedge ef vol wall fib con lungs liver atp\n' + r[0].trace.join('\n'));
}
process.exit(bad ? 1 : 0);
