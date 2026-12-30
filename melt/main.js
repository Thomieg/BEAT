// The hot pan: a toy for finding a good melting animation. Turn the knob, tap one monster to melt only that one, drag them about, pull the lid down to press them tight.
import * as Sim from './sim.js';
import { create } from './render.js';
import { KINDS } from './monsters.js';
import { Sound } from './sound.js';
const { S, mon, PAN } = Sim, $ = id => document.getElementById(id), rnd = (a, b = 0) => b + Math.random() * (a - b), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const cv = $('c'), LIDUP = 7.1;
const load = async n => { for (const e of ['webp', 'png']) { const i = new Image(); i.src = `art/${n}.${e}`; try { await i.decode(); return i; } catch { } } throw Error('picture ' + n); };
let R, t = 0, glow = 0, knob = 0, puffs = [], acc = 0, last = 0, slow = 0, dpr = 1, tipT = 0; const tips = [];
const say = (s, d = 5) => { $('tip').textContent = s; $('tip').classList.remove('off'); tipT = d; };
function setKnob(v, snd = true) { v = Math.min(1, Math.max(0, v)); if (v < .06) v = 0; if (snd && (v > 0) !== (knob > 0)) Sound.click(); knob = v; $('mark').style.transform = `rotate(${-130 + 260 * v}deg)`; $('heat').textContent = v === 0 ? 'Off' : v < .4 ? 'Low' : v < .75 ? 'Medium' : 'High'; $('knob').setAttribute('aria-valuenow', Math.round(v * 100)); $('knob').setAttribute('aria-valuetext', $('heat').textContent); }
function reset() { Sim.clear(); for (const s of Sim.START) Sim.add(...s); S.lid = LIDUP; S.lidTo = LIDUP; setKnob(0, false); adds = 0; $('add').disabled = false; }
let adds = 0; const NEXT = [[1, .62], [0, .5], [2, .74], [3, .8], [0, .5], [1, .62]];
$('add').onclick = () => { Sound.unlock(); S.lidTo = LIDUP; const [k, r] = NEXT[adds % NEXT.length], m = Sim.add(k, r, rnd(1.6, -1.6), 8.6, rnd(.6, -.6)); if (!m) return; adds++; Sound.plop(.5); if (adds >= 6) { $('add').disabled = true; say('The pan is full'); } };
$('again').onclick = () => { Sound.unlock(); Sound.plop(1); reset(); };
$('mute').onclick = () => { Sound.unlock(); $('mute').classList.toggle('off', !Sound.toggle()); };
// ---- the knob: turn it or slide across it
{ let id = null, x0, y0, v0, moved; const k = $('knob');
  k.onpointerdown = e => { Sound.unlock(); id = e.pointerId; k.setPointerCapture(id); x0 = e.clientX; y0 = e.clientY; v0 = knob; moved = 0; };
  k.onpointermove = e => { if (e.pointerId !== id) return; const d = (e.clientX - x0) - (e.clientY - y0) * .6; moved = Math.max(moved, Math.abs(d)); if (moved > 5) setKnob(v0 + d / 150); };
  k.onpointerup = e => { if (e.pointerId !== id) return; id = null; if (moved <= 5) setKnob(knob === 0 ? .7 : knob < .95 ? 1 : 0); };
  k.onpointercancel = () => { id = null; };
  k.onkeydown = e => { const d = { ArrowUp: .1, ArrowRight: .1, ArrowDown: -.1, ArrowLeft: -.1 }[e.key]; if (d) { setKnob(knob + d + (knob === 0 && d > 0 ? .05 : 0)); e.preventDefault(); } }; }
// ---- hands in the pan
let P = null; const at = e => R.unproject(e.clientX / innerWidth, e.clientY / innerHeight);
cv.onpointerdown = e => {
  Sound.unlock(); if (P) return; const [x, y] = at(e), m = Sim.pick(x, y); cv.setPointerCapture(e.pointerId); P = { id: e.pointerId, x, y, t: performance.now(), m: null, far: 0 };
  if (y > S.lid - .15 && y < S.lid + 2.6 && Math.abs(x) < 3.5) { P.lid = S.lid - y; return; } if (m) { P.m = m; Sim.grab(m, x, y); }
};
cv.onpointermove = e => { if (!P || e.pointerId !== P.id) return; const [x, y] = at(e); P.far = Math.max(P.far, Math.hypot(x - P.x, y - P.y)); if (P.lid != null) { S.lidTo = Math.min(LIDUP, Math.max(.6, y + P.lid)); S.lidHeld = true; } else if (S.grab) { S.grab.x = Math.max(-PAN.in, Math.min(PAN.in, x)); S.grab.y = Math.max(0, y); } };
const up = e => {
  if (!P || e.pointerId !== P.id) return; if (P.lid != null && S.lidTo > PAN.h - .2) S.lidTo = LIDUP; S.lidHeld = false; S.grab = null;
  if (P.m && P.far < .2 && performance.now() - P.t < 350 && mon.includes(P.m)) { P.m.hot = !P.m.hot; if (P.m.hot) { Sound.melt(P.m.R); P.m.wow = 1; say('Melting ' + KINDS[P.m.k].name + '. Tap again to cool it down.', 3); } else { Sound.plop(P.m.R); say(KINDS[P.m.k].name + ' is setting again', 2.5); } } P = null;
};
cv.onpointerup = up; cv.onpointercancel = up;
// ---- faces
function faces(dt) {
  for (const m of mon) {
    const k = KINDS[m.k]; m.blink -= dt; if (m.blink < -.12) m.blink = rnd(5, 1.6); m.wow = Math.max(0, (m.wow || 0) - dt * .7); const bl = m.blink < 0 ? 1 : 0, melt = m.melt, warm = Math.min(1, m.warm || 0), held = S.grab && mon[S.grab.m] === m;
    if ((m.lt = (m.lt ?? 0) - dt) < 0) { m.lt = rnd(2.8, .6); const a = rnd(6.28), r = rnd(.42); m.tx = Math.cos(a) * r; m.ty = Math.sin(a) * r * .7; }
    if (P && P.lid == null && (P.m || P.far)) { const [gx, gy] = S.grab ? [S.grab.x, S.grab.y] : [P.x, P.y], dx = gx - m.mouth.x, dy = gy - m.mouth.y, l = Math.hypot(dx, dy) + .6; m.tx = dx / l * .5; m.ty = dy / l * .5; }
    for (const e of m.eyes) {
      const f = e.m, w = Math.sin(t * 1.3 + e.j * 2.4 + m.R * 9), lx = m.tx * (1 - f * .6) + f * .42 * Math.sin(t * (.5 + e.j * .23) + e.j * 2.2), ly = m.ty * (1 - f * .6) + f * .36 * Math.cos(t * (.43 + e.j * .19) + e.j * 1.4), q = 1 - Math.exp(-dt * 9); e.lx += (lx - e.lx) * q; e.ly += (ly - e.ly) * q;
      const lid = Math.max(bl * (1 - f * .5), k.lid * .55 * (1 - m.wow) * (1 - warm) + f * (.40 + .14 * w)), low = Math.max(bl, f * .10), kq = 1 - Math.exp(-dt * (bl ? 40 : 8)); e.lid = (e.lid ?? 0) + (lid - (e.lid ?? 0)) * kq; e.low = (e.low ?? 0) + (low - (e.low ?? 0)) * kq;
      const pu = .36 + .10 * m.wow * (1 - f) + f * .12 - (held ? .08 : 0); e.pu = (e.pu ?? .36) + (pu - (e.pu ?? .36)) * q; e.sc = 1 + .10 * m.wow * (1 - f) + f * .03 * w;
    }
    const b = m.mouth, f = b.m, q = 1 - Math.exp(-dt * 6), to = (n, v) => { b[n] = (b[n] ?? v) + (v - (b[n] ?? v)) * q; }, up = Math.sin(t * .9 + m.R * 7);
    to('open', held ? .75 : m.wow > .1 ? .7 : warm > .15 && f < .4 ? .25 + .25 * Math.sin(t * 6 + m.R * 5) : .12 + .5 * f * (.6 + .4 * up) + (m.k === 0 ? .12 : 0)); to('smile', held ? .1 : m.wow > .1 ? .2 : warm > .15 && f < .4 ? .1 : .6 - f * .55 + .1 * up * f); to('wob', f * .5 * (.7 + .3 * up)); to('sx', 1 + f * (.55 + .12 * up)); to('sy', 1 + f * (.35 - .15 * up)); to('dr', f * .45);
  }
}
// ---- steam: soft wisps off the hot jelly, never quick
function steam(dt) {
  if (glow > .25 && puffs.length < 26 && Math.random() < dt * 5 * glow) { let i = Math.random() * Sim.N.n | 0, b = i; for (let k = 0; k < 8; k++) { const j = Math.random() * Sim.N.n | 0; if (Sim.Y[j] > Sim.Y[b]) b = j; } if (Sim.T[b] > .3) puffs.push({ x: Sim.X[b], y: Sim.Y[b], r: rnd(.5, .3), a: 0, l: rnd(3.6, 2.4), t: 0, s: rnd(6) }); }
  puffs = puffs.filter(p => (p.t += dt) < p.l); return puffs.map(p => { const u = p.t / p.l, a = Math.sin(Math.PI * Math.min(1, u * 1.0)) * .055; p.y += dt * (.9 + .5 * u); p.x += dt * Math.sin(p.s + p.t * 1.1) * .22; return [p.x, p.y, .4, p.r * (1 + 2.4 * u), 1, .93, .85, a, 0, p.s + p.t * .3, 1.35, 0]; });
}
const stats = { n: 0, ms: 0 }; let lidWas = LIDUP;
function tick(dt) {
  t += dt; glow += (knob - glow) * (1 - Math.exp(-dt * (knob > glow ? .9 : .55))); S.heat = glow < .02 ? 0 : glow; acc += dt; let n = 0; while (acc >= 1 / 60 && n < 3) { Sim.step(1 / 60); acc -= 1 / 60; n++; } if (n === 3) acc = 0;
  faces(dt); let hot = 0; for (const m of mon) hot += m.melt * m.n; hot /= Sim.N.n || 1; Sound.heat(glow, hot, dt); if (Math.abs(S.lid - lidWas) > .3) { if (S.press > 1) Sound.squish(); lidWas = S.lid; }
  if (tipT > 0 && (tipT -= dt) <= 0) { $('tip').classList.add('off'); if (tips.length) setTimeout(() => say(tips.shift(), 4.5), 700); }
}
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) { last = now; return; } const raw = (now - last) / 1000 || 0, dt = Math.min(.05, raw); last = now; if (window.pan.manual) return;
  const a = performance.now(); tick(dt); R.frame(t, glow * (.93 + .05 * Math.sin(t * 7) + .03 * Math.sin(t * 17.3)), steam(dt)); stats.ms += (performance.now() - a - stats.ms) * .05; stats.n++;
  slow += ((raw > .024 ? 1 : 0) - slow) * .02; if (stats.n > 90 && slow > .6 && dpr > 1.1) { dpr = Math.max(1, dpr - .5); size(); slow = 0; stats.n = 0; } // a slower phone gets a little less sharpness instead of a stutter
}
const size = () => R.resize(innerWidth, innerHeight, dpr);
try {
  R = await create(cv, load); dpr = Math.min(2, devicePixelRatio || 1); size(); addEventListener('resize', size); for (const [k] of [...Sim.START, ...NEXT]) R.shapeOf(k);
  reset(); for (let i = 0; i < 150; i++) Sim.step(1 / 60); faces(.016); window.pan = { S, Sim, R, tick, steam, setKnob, stats, get t() { return t; }, set: g => { glow = g; }, draw: () => R.frame(t, glow, steam(0)), manual: false };
  document.addEventListener('visibilitychange', () => Sound.pause(document.hidden)); cv.addEventListener('webglcontextlost', () => setTimeout(() => location.reload(), 300));
  $('load').classList.add('off'); say('Turn the knob to heat the pan', 4.5); tips.push('Tap one monster to melt only that one', 'Drag the lid down to press them tight'); requestAnimationFrame(n => { last = n; frame(n); });
} catch (e) { console.error(e); $('load').textContent = 'This phone or browser can’t show the hot pan. Try an up to date Safari or Chrome.'; }
