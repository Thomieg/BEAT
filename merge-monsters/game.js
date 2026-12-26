import { KINDS, TOP, WILD, POWERS } from './monsters.js';
import { Jar, makeBody, W, LINE, N } from './jelly.js';
import { createRenderer } from './gl.js';
import { Sound } from './sound.js';
const $ = i => document.getElementById(i), cv = $('c'), rnd = (a = 1, b = 0) => b + Math.random() * (a - b), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DROP_Y = 9.0;
const store = (() => { try { return JSON.parse(localStorage.getItem('merge-monsters') || '{}'); } catch { return {}; } })(), save = () => { try { localStorage.setItem('merge-monsters', JSON.stringify(store)); } catch { } };
store.best ??= 0; store.seen ??= []; store.used ??= []; Sound.set(!store.mute);
let R, jar, held, next, score = 0, shown = 0, combo = 0, comboT = 0, cool = 0, state = 'title', t = 0, aim = 0, down = false, danger = 0, over = 0, slow = 0, shake = 0, drops = [], fx = [], reveals = [], shelf = [], nextB, popT = 0, popN = 0, lastDrop = null, dpr = Math.min(2, devicePixelRatio || 1), slowFrames = 0, sinceWild = 0, press = null, vw = 1, vh = 1;

const newFace = () => ({ lx: 0, ly: 0, tx: 0, ty: 0, lid: 0, low: 0, eye: 1, ev: 0, pupil: .36, open: 0, smile: .5, wide: 1, wob: 0, awake: 1, blink: rnd(4, .5), mind: rnd(1.5), at: 'held', joy: 0, ouch: 0, whim: 0 });
const spawn = (k, x, y) => { const b = makeBody(k, KINDS[k].R, x, y); b.wild = KINDS[k].wild; b.face = newFace(); return b; };
const juice = k => KINDS[k].glow || KINDS[k].tint, SR = .215;
const roll = () => { if (++sinceWild > 9 && Math.random() < .16) { sinceWild = 0; return WILD; } const r = Math.random(), m = jar.b.reduce((a, b) => b.wild ? a : Math.max(a, b.kind), 0); return r < .36 ? 0 : r < .66 ? 1 : r < .88 || m < 3 ? 2 : 3; };

function think(b, dt, mood) { // every monster watches, blinks, squints and worries on its own clock
  const f = b.face, k = KINDS[b.kind]; f.blink -= dt; f.mind -= dt; f.joy = Math.max(0, f.joy - dt); f.ouch = Math.max(0, f.ouch - dt);
  if (f.mind < 0) { f.mind = rnd(2.8, .7); const r = Math.random(); f.at = r < .55 ? 'held' : r < .75 ? 'you' : r < .9 ? 'pal' : 'away'; f.whim = rnd(6.28); f.pal = jar.b[Math.floor(rnd(jar.b.length))]; }
  let T = null; const fall = lastDrop && !lastDrop.landed ? lastDrop : null, match = held && (held.kind === b.kind || held.wild) && !mood.top;
  if (b.merging) { const o = b.merging.a === b ? b.merging.b : b.merging.a; T = o; } else if (fall && fall !== b) T = fall; else if ((f.at === 'held' || match || danger > .3) && held && b !== held) T = held; else if (f.at === 'pal' && f.pal && f.pal !== b) T = f.pal;
  if (b === held) { f.tx = clamp(b.vx * .06, -.5, .5); f.ty = -.45; } else if (T) { const dx = T.x - b.x, dy = T.y - b.y, d = Math.hypot(dx, dy) || 1, m = .52 * Math.min(1, d / 1.5); f.tx = dx / d * m; f.ty = dy / d * m; } else if (f.at === 'away') { f.tx = Math.cos(f.whim) * .4; f.ty = Math.sin(f.whim) * .25; } else { f.tx = 0; f.ty = 0; }
  const e = 1 - Math.exp(-dt * 13), sm = (a, v, r = e) => f[a] += (v - f[a]) * r; sm('lx', f.tx); sm('ly', f.ty);
  const sq = clamp((b.press - .75) * 1.3, 0, 1), dn = b.merging ? 0 : danger * clamp(1.15 - (LINE - b.y) * .13, .35, 1), falling = b.vy < -5 && !b.landed;
  let lid = 0, low = 0, eye = 1, pu = .36, open = .0, smile = .55, wide = 1, wob = 0, awake = k.lid > .3 ? .35 : 1;
  if (match) { open = .5; smile = .9; eye = 1.09; pu = .46; awake = 1; }
  if (sq > .1) { lid = sq * .42; low = sq * .5; smile = .5 - sq * 1.1; wob = sq * .8; open = Math.max(0, open - sq); wide = 1 - sq * .15; }
  if (falling) { open = 1; eye = 1.14; pu = .27; smile = .1; wide = .82; awake = 1; }
  if (b === held) { open = .32 + .2 * Math.sin(t * 2 + b.id); smile = .7; awake = 1; }
  if (dn > .15) { const q = dn; eye = 1 + .16 * q; pu = .36 - .15 * q; open = .35 + .5 * q; smile = -.8 * q; wob = .5 * q; lid = low = 0; awake = 1; wide = .9; f.tx += Math.sin(t * 31 + b.id) * .04 * q; }
  if (f.joy > 0) { open = .85; smile = 1; low = .62; eye = 1.05; wob = 0; awake = 1; lid = 0; }
  if (b.merging) { eye = 1.2; pu = .5; open = .7; smile = 1; lid = low = 0; awake = 1; }
  const pw = jar.pow; if (pw && !mood.top) { const me = pw.b === b; if (me) { open = pw.k === 5 ? 1.25 : .8; wide = pw.k === 5 ? .8 : 1; smile = pw.k === 5 ? -.2 : 1; lid = pw.k === 5 ? .7 : 0; low = .3; eye = 1.1; wob = 0; awake = 1; } else if (pw.k === 7) { open = .6; smile = .9; eye = 1.08; lid = low = wob = 0; } else if (pw.k !== 6) { open = .9; smile = .2; eye = 1.14; pu = .26; lid = low = 0; } else { open = .5; smile = .9; } }
  if (f.ouch > 0) { lid = .62; low = .68; wob = .6; open = .1; }
  if (mood.show) { open = .75; smile = 1; eye = 1.08; low = .2; lid = 0; awake = 1; }
  if (f.blink < 0) { lid = 1; low = 1; if (f.blink < -.11) f.blink = Math.random() < .18 ? .12 : rnd(5.5, 1.4); }
  const q = f.blink < 0 ? 1 - Math.exp(-dt * 45) : 1 - Math.exp(-dt * 20); sm('lid', lid, q); sm('low', low, q); sm('pupil', pu); sm('open', open); sm('smile', smile); sm('wide', wide); sm('wob', wob); sm('awake', awake, 1 - Math.exp(-dt * 5));
  f.ev += ((eye - f.eye) * 420 - f.ev * 20) * dt; f.eye += f.ev * dt;
}
const splash = (x, y, k, n, v) => { const c = juice(k); for (let i = 0; i < n && drops.length < 240; i++) { const a = rnd(6.28), s = rnd(v, v * .25); drops.push({ x: x + Math.cos(a) * KINDS[k].R * .6, y: y + Math.sin(a) * KINDS[k].R * .6, vx: Math.cos(a) * s, vy: Math.sin(a) * s + v * .35, r: rnd(.13, .035) * (1 + k * .12), c, l: rnd(1.1, .5), z: rnd(1.6, .8) }); } };
const spark = (type, x, y, r, c, l, o = {}) => fx.push({ type, x, y, z: 1.6, r0: r * .3, r1: r, c, l, t: 0, a: 1, rot: 0, vx: 0, vy: 0, ...o });
function float(txt, x, y, cls = '') { const [sx, sy] = R.project(x, y, 1), e = document.createElement('b'); e.textContent = txt; e.className = cls; e.style.left = clamp(sx * vw, 50, vw - 50) + 'px'; e.style.top = sy * vh + 'px'; $('floats').append(e); setTimeout(() => e.remove(), 1000); }
const gain = n => { score += n; };
const events = {
  start(m) { Sound.stretch(m.a.kind); },
  hit(b, v) { if (!b.landed) { b.landed = true; } if (v > 3) Sound.hit(b.R0, v); if (v > 8 && b.face) b.face.ouch = .16; if (v > 9) splash(b.x, b.y - b.R * .8, b.kind, 2, 2); },
  fuse(k, x, y) {
    combo = comboT > 0 ? combo + 1 : 1; comboT = 1.15; const pts = KINDS[k].pts * 2 * combo; if (state === 'play') { gain(pts); float('+' + pts, x, y + KINDS[k].R, combo > 1 ? 'hot' : ''); if (combo > 1) { shout(combo + ' in a row!'); } }
    const h = KINDS[Math.min(k + 1, TOP)].hot, big = k >= 4; splash(x, y, k, 12 + k * 5, 5 + k * .8); spark(0, x, y, KINDS[k].R * 3.4, [1, .95, .85], .24, { a: .6 }); spark(1, x, y, KINDS[k].R * 3, h, .42, { a: .42 });
    for (let i = 0; i < 6 + k * 2; i++) { const a = rnd(6.28), v = rnd(5, 2); spark(2, x, y, rnd(.34, .14), h, rnd(.8, .4), { vx: Math.cos(a) * v, vy: Math.sin(a) * v, r0: .1, rot: rnd(3) }); }
    fx.push({ type: 9, x, y, z: 0, r0: KINDS[k].R * 2.4, r1: KINDS[k].R * 3, c: h, l: .5, t: 0, a: .9, rot: 0, vx: 0, vy: 0 });
    if (big) { slow = .1; shake = .3 + k * .1; }
    if (k === TOP) { Sound.big(); for (let i = 0; i < 3; i++) splash(x, y, i * 2, 26, 11); spark(3, x, y, 9, [1, .8, 1], 1.4); for (const o of jar.b) o.face.joy = 1.4; float('Supernova!', x, y, 'hot'); if (state === 'play') gain(5000); return null; }
    Sound.merge(k, combo); const b = spawn(k + 1, x, y); b.flash = 1; b.face.joy = 1.1; b.charge = POWERS[k + 1] ? 1 : 0; meet(k + 1); for (const o of jar.b) if (Math.hypot(o.x - x, o.y - y) < o.R + KINDS[k].R * 2.4 && Math.random() < .5) o.face.joy = .5; return b;
  },
  power(what, p) {
    if (what === 'slam') { shake = 1.1; Sound.big(1); spark(1, p.x, p.y - .5, 5, KINDS[3].hot, .5, { a: .5 }); splash(p.x, Math.max(.4, p.y - .7), 3, 16, 7); }
    if (what === 'sneeze') { shake = .8; Sound.sneeze(); spark(0, p.x, p.y, 4, KINDS[5].hot, .3, { a: .6 }); splash(p.x, p.y, 5, 22, 9); }
  },
  grow(o, p) {
    const i = jar.b.indexOf(o), n = spawn(o.kind + 1, o.x, o.y); n.vx = o.vx; n.vy = o.vy + 1.5; n.a = o.a; n.landed = true; n.grow = .72; n.R = n.R0 * .72; n.flash = 1; n.face.joy = 1; n.charge = POWERS[n.kind] ? 1 : 0; jar.b[i] = n; meet(n.kind); if (state === 'play') gain(KINDS[o.kind].pts);
    Sound.pop(p.n * 2); spark(1, o.x, o.y, n.R0 * 2, KINDS[6].hot, .35, { a: .4 }); for (let j = 0; j < 8; j++) { const q = j / 8, x = p.x + (o.x - p.x) * q, y = p.y + (o.y - p.y) * q + Math.sin(q * Math.PI) * .8; spark(2, x, y, .22 + q * .2, KINDS[6].hot, .35 + q * .35, { r0: .1, rot: rnd(3) }); }
  },
};
function shout(s) { const c = $('chain'); c.textContent = s; c.className = ''; void c.offsetWidth; c.className = 'go'; }
function fire(b) { if (!b.charge || !jar.power(b)) return false; b.charge = 0; b.flash = 1; if (!store.used.includes(b.kind)) { store.used.push(b.kind); save(); } shout(POWERS[b.kind][0] + '!'); Sound.power(b.kind); spark(1, b.x, b.y, b.R * 2.6, KINDS[b.kind].hot, .45, { a: .5 }); return true; }
const charged = (x, y) => jar.b.find(b => b.charge && !b.merging && Math.hypot(b.x - x, b.y - y) < b.R * 1.08);
function meet(k) { if (store.seen.includes(k)) return; store.seen.push(k); save(); if (state !== 'play') return; reveals.push(k); }
const slot = i => [(i - 4.5) * .6, -.12, 4.5];
function build() { shelf = KINDS.map((k, i) => { const [x, y, z] = slot(i), b = makeBody(i, SR, x, y); b.z = z; b.face = newFace(); b.at = 0; return b; }); }

function reset(withPals) {
  jar = new Jar(events); drops = []; fx = []; score = shown = 0; combo = comboT = danger = over = 0; lastDrop = null; aim = 0; $('score').textContent = '0';
  if (withPals) for (const [k, x, y] of [[4, -1.3, 1.5], [3, 1.6, 1.2], [2, .35, 3], [1, 2.2, 3.2], [0, -.1, .5], [1, -1.4, 4], [0, .2, 5]]) { const b = spawn(k, x, y); b.landed = true; jar.add(b); }
  next = roll(); refill();
}
function refill() { held = spawn(next, aim, DROP_Y); held.held = true; held.grow = .2; held.R = held.R0 * .2; next = roll(); nextB = makeBody(next, .3, 0, 0); nextB.face = newFace(); nextB.z = 3; nextB.grow = .3; }
function drop() { if (!held || cool > 0 || state !== 'play') return; const b = held; held = null; b.held = false; b.grow = 1; b.gv = 0; b.R = b.R0; b.x = clamp(b.x, -W + b.R, W - b.R); b.y = DROP_Y + (b.up || 0); b.vx = 0; b.vy = -3; b.w = -b.a * 2; b.age = 0; jar.add(b); lastDrop = b; cool = .42; jar.poke(b, 0, 1, -3); Sound.drop(); for (let i = 0; i < 3; i++) drops.push({ x: b.x + rnd(.2, -.2), y: b.y + b.R, vx: rnd(1, -1), vy: rnd(2), r: .05, c: juice(b.kind), l: .5, z: .5 }); }
function play() { state = 'play'; document.body.className = 'play'; $('title').hidden = true; $('over').hidden = true; $('hud').hidden = false; $('best').textContent = 'Best ' + store.best; }
function begin() { const old = jar.b; reset(false); for (const b of old) { splash(b.x, b.y, b.kind, 8 + b.kind * 3, 6); spark(1, b.x, b.y, b.R * 2, KINDS[b.kind].hot, .35, { a: .5 }); } Sound.pop(4); cool = .2; play(); }
function end() { state = 'popping'; popT = .7; popN = 0; held = null; Sound.over(); document.body.className = ''; }
function finish() { state = 'over'; const nb = score > store.best; if (nb) store.best = score; save(); $('oScore').textContent = score.toLocaleString(); $('oBest').textContent = nb ? 'New best!' : 'Best ' + store.best.toLocaleString(); $('over').hidden = false; $('again').disabled = true; setTimeout(() => $('again').disabled = false, 350); }

function step(dt) {
  t += dt; const g = slow > 0 ? dt * .3 : dt; slow -= dt; cool -= dt; comboT -= dt; shake *= Math.exp(-dt * 9);
  if (!held && cool <= .12 && (state === 'play' || state === 'title')) refill();
  if (held) { // hangs from your finger and swings a little
    const b = held, x0 = b.x, m = W - b.R0 - .02; b.age += dt; b.gv += ((1 - b.grow) * 300 - b.gv * 17) * dt; b.grow += b.gv * dt; b.R = b.R0 * b.grow; b.x += (clamp(aim, -m, m) - b.x) * (1 - Math.exp(-dt * 24)); let lift = 0; if (jar.pow || jar.calm) for (const o of jar.b) if (Math.abs(o.x - b.x) < o.R + b.R && o !== lastDrop) lift = Math.max(lift, o.y + o.R + b.R * .9 - DROP_Y); b.up = (b.up || 0) + (clamp(lift, 0, 1.7) - (b.up || 0)) * (1 - Math.exp(-dt * 14)); b.y = DROP_Y + b.up + Math.sin(t * 2.2) * .06; const v = (b.x - x0) / dt; const dv = clamp(v - b.vx, -20, 20); b.vx = v; b.w += (-b.a * 90 - b.w * 7 - dv * .55) * dt; b.a = clamp(b.a + b.w * dt, -.6, .6); if (Math.abs(dv) > 3) jar.poke(b, 1, 0, clamp(-Math.abs(dv) * .05, -.8, 0)); b.near.length = 0; const vy = b.vy; b.vy = 0; const vs = b.vx; b.vx = clamp(vs, -14, 14); jar.shape(b, Math.min(dt, .02)); b.vx = vs; b.vy = vy; think(b, dt, { top: 1 });
  }
  if (nextB) { nextB.gv += ((1 - nextB.grow) * 300 - nextB.gv * 15) * dt; nextB.grow += nextB.gv * dt; nextB.R = nextB.R0 * nextB.grow; think(nextB, dt, { top: 1 }); }
  for (let n = Math.ceil(g / .0125), i = 0; i < n; i++) jar.step(g / n);
  let hot = 0; for (const b of jar.b) { think(b, g, {}); b.flash = Math.max(0, (b.flash || 0) - dt * 3.6); const y = b.y + b.R * .7; if (!b.merging && b.landed && b.age > .9 && y > LINE && !jar.calm && !jar.pow) { b.over += g; hot = Math.max(hot, .45 + b.over / 2.6 * .55); if (b.over > 2.6 && state === 'play') { end(); break; } } else { b.over = Math.max(0, b.over - g * 2); if (b.landed && b.age > .9) hot = Math.max(hot, clamp((y - LINE + 1.1) / 1.1, 0, 1) * .4); } }
  if (state !== 'play') hot = state === 'popping' ? 1 : 0; danger += (hot - danger) * (1 - Math.exp(-dt * 5)); Sound.danger(danger);
  if (state === 'popping') { popT -= dt; if (popT < 0) { const b = jar.b.sort((a, c) => c.y - a.y)[0]; if (b) { jar.b.shift(); jar.merges = jar.merges.filter(m => m.a !== b && m.b !== b); for (const o of jar.b) if (o.merging && !jar.merges.includes(o.merging)) o.merging = null; const p = KINDS[b.kind].pts; gain(p); float('+' + p, b.x, b.y); splash(b.x, b.y, b.kind, 9 + b.kind * 4, 5); spark(1, b.x, b.y, b.R * 2, KINDS[b.kind].hot, .3); Sound.pop(popN++); popT = Math.max(.05, .16 - popN * .008); } else if (popT < -.6) finish(); } }
  for (const d of drops) { d.l -= g; d.vy -= 20 * g; d.x += d.vx * g; d.y += d.vy * g; if (Math.abs(d.x) > W - d.r && d.y < 8) { d.x = Math.sign(d.x) * (W - d.r); d.vx *= -.15; d.vy *= .35; } if (d.y < d.r) { d.y = d.r; d.vy *= -.25; d.vx *= .5; } } drops = drops.filter(d => d.l > 0);
  for (const f of fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= Math.exp(-dt * 3); f.vy = f.vy * Math.exp(-dt * 3) - (f.type === 2 ? 3 * dt : 0); } fx = fx.filter(f => f.t < f.l);
  for (const b of shelf) { b.at = Math.max(0, b.at - dt); if (store.seen.includes(b.kind)) think(b, dt, { top: 1, show: b.at > 0 }); }
  shown += (score - shown) * (1 - Math.exp(-dt * 12)); const s = Math.round(shown).toLocaleString(); if ($('score').textContent !== s) $('score').textContent = s;
}
let show = null, tilt = 0;
function revealStep(dt) {
  if (!show && reveals.length) { const k = reveals.pop(); reveals.length = 0; const b = makeBody(k, 1, 0, 5); b.face = newFace(); show = { k, b, t: 0 }; $('rName').textContent = KINDS[k].name; $('rNote').textContent = POWERS[k] ? `Tap to use ${POWERS[k][0]}, ${POWERS[k][1]}.` : KINDS[k].note; $('reveal').className = 'go'; Sound.reveal(k); }
  if (!show) return [[], []]; const s = show, b = s.b, k = KINDS[s.k]; s.t += dt; const inn = Math.min(1, s.t / .4), back = 1 + 2.2 * (inn - 1) ** 3 + 1.2 * (inn - 1) ** 2, o = clamp((s.t - 1.5) / .4, 0, 1), e = o * o * (3 - 2 * o), [sx, sy, sz] = slot(s.k);
  b.x = sx * e; b.y = 6.2 + (sy - 6.2) * e; b.z = 5 + (sz - 5) * e; b.R = 1.2 * back * (1 - e) + SR * e; b.a = Math.sin(s.t * 7) * .09 * (1 - e); b.near.length = 0; b.vx = b.vy = 0; if (s.t < .05) jar.poke(b, 0, 1, 5); jar.shape(b, Math.min(dt, .02)); think(b, dt, { top: 1, show: 1 });
  if (s.t > 1.9) { shelf[s.k].at = 1.2; shelf[s.k].grow = 1; spark(0, sx, sy, 1.2, k.hot, .4, { z: sz }); show = null; $('reveal').className = ''; }
  const a = inn * (1 - e); return [[b], [[b.x, b.y, 3, 3.8, ...k.hot, .5 * a, 3, s.t * .35, 1, s.t], [b.x, b.y, 3, 2.4, ...k.tint, .75 * a, 0, 0, 1, 0]]];
}
function draw(dt) {
  const list = [...jar.b]; if (held && state !== 'title') list.push(held); const goo = [];
  for (const m of jar.merges) { const { a, b } = m, q = clamp(m.t / .2, 0, 1); a.shrink = b.shrink = 1 - q * .55; a.eyeOut = b.eyeOut = 0; goo.push({ kind: m.kind, x1: a.x, y1: a.y, r1: a.R * (.93 + .05 * q), x2: b.x, y2: b.y, r2: b.R * (.93 + .05 * q), k: Math.min(a.R, b.R) * (.25 + 1.1 * q), glow: q * q }); }
  const [tops, ts] = revealStep(dt), sp = [], lights = [];
  if (held && state === 'play') { const b = held; let hy = 0; for (const o of jar.b) { const d = Math.abs(o.x - b.x), r = o.R + b.R0; if (d < r && o.y < DROP_Y - .5) hy = Math.max(hy, o.y + Math.sqrt(r * r - d * d)); } hy = Math.max(hy, b.R0); for (let y = DROP_Y - b.R0 - .3 - (t * 1.4 % .42); y > hy; y -= .42) sp.push([b.x, y, 0, .052, 1, .93, .8, .75 * clamp((DROP_Y - y) / 1.5, 0, 1), 4, 0, 1, 0]); if (state === 'play') sp.push([b.x, hy, 0, b.R0 * 1.12, ...KINDS[b.kind].hot, .13 + .04 * Math.sin(t * 5), 1, 0, 1, 0]); }
  let tip = null; for (const b of jar.b) if (b.charge && !b.merging && state === 'play') { const p = .5 + .5 * Math.sin(t * 4 + b.id), h = KINDS[b.kind].hot; b.flash = Math.max(b.flash || 0, .04 + .11 * p); sp.push([b.x, b.y, 1, b.R * (1.2 + .05 * p), ...h, .2 + .14 * p, 1, 0, 1, 0]); for (let i = 0; i < 3; i++) { const a = t * 1.7 + i * 2.094 + b.id; sp.push([b.x + Math.cos(a) * b.R * 1.12, b.y + Math.sin(a) * b.R * 1.12, 2, .24 + .06 * Math.sin(t * 7 + i), ...h, .95, 2, a, 1, 0]); } if (!store.used.includes(b.kind) && b.age > .8 && !jar.pow && !show) tip = b; }
  const te = $('tip'); te.hidden = !tip; if (tip) { const [px, py] = R.project(tip.x, tip.y + tip.R * 1.25); te.style.left = clamp(px * vw, 50, vw - 50) + 'px'; te.style.top = py * vh + 'px'; }
  if (danger > .12) for (let i = -9; i <= 9; i++) sp.push([i * .31, LINE + Math.sin(i * .9 + t * 6) * .025 * danger, 2, .22, 1, .16, .12, danger * (.6 + .3 * Math.sin(t * 9)), 0, 0, .5, 0]);
  for (const f of fx) { const q = f.t / f.l, e = 1 - (1 - q) ** 3, a = f.a * (1 - q) ** (f.type === 0 ? 1.6 : 1); if (f.type === 9) lights.push([f.x, f.y, 0, f.r0 + (f.r1 - f.r0) * e, ...f.c.map(v => v * a), 0]); else sp.push([f.x, f.y, f.z, f.type === 2 ? f.r1 * (1 - q * q) : f.r0 + (f.r1 - f.r0) * e, ...f.c, a, f.type, f.rot + f.t, 1, f.t * 3]); }
  const top = []; if (nextB && !$('hud').hidden) { const r = $('next').getBoundingClientRect(), [x, y] = R.unproject((r.left + r.width / 2) / vw, (r.top + r.height / 2) / vh, 3), [x1] = R.unproject((r.left + r.width) / vw, (r.top + r.height / 2) / vh, 3); nextB.x = x; nextB.y = y - .02; nextB.R0 = (x1 - x) * (.42 + .05 * nextB.kind); top.push(nextB); }
  for (const b of shelf) { b.hidden = !store.seen.includes(b.kind) || show?.k === b.kind || reveals.includes(b.kind); b.R = SR * (1 + .25 * Math.max(0, b.at - .8) * Math.sin(t * 22)); if (state !== 'over') top.push(b); const [px, py] = R.project(b.x, b.y - .1, b.z), [gx, gy] = R.unproject(px, py); lights.push([gx, gy, 0, .3, ...(b.hidden ? [0, 0, 0] : KINDS[b.kind].tint.map(v => v * .5)), .8]); }
  const dq = drops.map(d => { const v = Math.hypot(d.vx, d.vy), st = 1 + Math.min(.9, v * .07); return [d.x, d.y, d.z, d.r * Math.min(1, d.l * 4) / Math.sqrt(st), ...d.c, 1, 4, Math.atan2(d.vy, d.vx) - Math.PI / 2, st, 0]; });
  R.frame({ t, jar: list, goo, drops: dq, sprites: sp, lights, top: [...top, ...tops], topSprites: ts }); tilt += ((jar.pow?.k === 4 ? -jar.gx * 3.2 : 0) - tilt) * (1 - Math.exp(-dt * 14)); const zoom = 1 + Math.min(.09, Math.abs(tilt) * .022) + (shake > .02 ? .02 : 0);
  cv.style.transform = shake > .02 || Math.abs(tilt) > .02 ? `translate(${Math.sin(t * 71) * shake * 7}px,${Math.cos(t * 83) * shake * 7}px) rotate(${tilt}deg) scale(${zoom})` : '';
}
let last = 0; function loop(now) { requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (document.hidden || window.mm.manual) return; const dt = clamp(raw, .001, .034); step(dt); draw(dt); if (raw < .2) { slowFrames = raw > .024 ? slowFrames + 1 : Math.max(0, slowFrames - .5); if (slowFrames > 50 && dpr > 1) { dpr = Math.max(1, dpr - .3); slowFrames = 0; size(); } } }
function size() { vw = innerWidth; vh = innerHeight; R.resize(vw, vh, dpr); }
const aimAt = e => { aim = R.unproject(e.clientX / vw, R.project(0, DROP_Y)[1])[0]; };
cv.addEventListener('pointerdown', e => { Sound.unlock(); if (state === 'title') { begin(); aimAt(e); return; } if (state !== 'play') return; down = true; try { cv.setPointerCapture(e.pointerId); } catch { } const p = R.unproject(e.clientX / vw, e.clientY / vh), b = charged(p[0], p[1]); press = b ? { b, x: e.clientX, y: e.clientY, t } : null; if (!b) aimAt(e); });
cv.addEventListener('pointermove', e => { if (press) { if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 14) return; press = null; } if (state === 'play' && (down || e.pointerType === 'mouse')) aimAt(e); });
cv.addEventListener('pointerup', e => { if (!down) return; down = false; if (press) { const b = press.b; press = null; if (jar.b.includes(b) && fire(b)) return; if (jar.pow) return; } aimAt(e); if (held) { const m = W - held.R0; held.x = clamp(aim, -m, m); } drop(); }); cv.addEventListener('pointercancel', () => { down = false; press = null; });
addEventListener('keydown', e => { if (e.target.tagName === 'BUTTON') return; Sound.unlock(); if (e.key === 'ArrowLeft') aim = clamp(aim - .3, -3, 3); else if (e.key === 'ArrowRight') aim = clamp(aim + .3, -3, 3); else if (e.key === 'ArrowUp') { const b = jar.b.filter(b => b.charge).sort((a, c) => c.kind - a.kind)[0]; if (b && state === 'play') fire(b); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); state === 'title' ? begin() : drop(); } });
addEventListener('touchmove', e => e.preventDefault(), { passive: false }); addEventListener('resize', () => R && size()); document.addEventListener('visibilitychange', () => Sound.pause(document.hidden));
const paintMute = () => { $('mute').setAttribute('aria-label', Sound.on ? 'Turn sound off' : 'Turn sound on'); $('mute').className = Sound.on ? '' : 'off'; };
$('mute').onclick = () => { Sound.unlock(); Sound.set(!Sound.on); store.mute = !Sound.on; save(); paintMute(); }; $('again').onclick = () => { reset(false); play(); }; paintMute();
window.mm = { step, draw, manual: false, get s() { return { jar, held, score, state, danger, next, dpr }; }, setAim: v => { aim = v; if (held) held.x = v; }, drop, play, reset, spawn, store, events, finish, fire, project: (...a) => R.project(...a) };
(async () => {
  try {
    R = await createRenderer(cv, p => $('bar').style.transform = `scaleX(${p})`); size(); build(); reset(true); for (let i = 0; i < 90; i++) jar.step(1 / 60);
    if (!store.seen.length) store.seen.push(0, 1, 2);
    const hot = window.claude?.hot; hot?.snapshot(() => state === 'play' ? { score, b: jar.b.map(b => [b.kind, b.x, b.y, b.charge || 0]) } : {}); hot?.ready?.(d => { if (d?.b) { reset(false); score = d.score; for (const [k, x, y, c] of d.b) { const b = spawn(k, x, y); b.landed = true; b.charge = c; jar.add(b); } play(); } });
    $('load').hidden = true; $('title').hidden = state === 'play'; last = performance.now(); requestAnimationFrame(loop);
  } catch (e) { $('load').hidden = true; $('err').hidden = false; $('err').textContent = 'The jar would not open. ' + e.message; console.error(e); }
})();
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); $('err').hidden = false; $('err').textContent = 'The picture was lost. Reload the page to carry on.'; });
