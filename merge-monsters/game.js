import { KINDS, POWERS, LADDER, SPECIAL, MODES } from './monsters.js';
import { Jar, makeBody, place } from './jelly.js';
import { createRenderer } from './gl.js';
import { Sound } from './sound.js';
const $ = i => document.getElementById(i), cv = $('c'), rnd = (a = 1, b = 0) => b + Math.random() * (a - b), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const store = (() => { try { return JSON.parse(localStorage.getItem('merge-monsters') || '{}'); } catch { return {}; } })(), save = () => { try { localStorage.setItem('merge-monsters', JSON.stringify(store)); } catch { } };
store.best ??= 0; store.seen ??= []; store.used ??= []; store.bestX ??= 0; store.run ??= {};
const best = m => m === 'xxl' ? store.bestX : store.best, after = k => { const L = LADDER[M.id]; return L[L.indexOf(k) + 1]; }, rank = k => k < 9 ? k : k < 13 && k > 9 ? k - 1 : 2; // where a monster sits on the ladder Sound.set(!store.mute);
let M = MODES.classic, free = false, drag = null, R, jar, held, next, score = 0, shown = 0, combo = 0, comboT = 0, cool = 0, state = 'title', t = 0, aim = 0, down = false, danger = 0, over = 0, slow = 0, shake = 0, drops = [], fx = [], reveals = [], shelf = [], nextB, popT = 0, popN = 0, lastDrop = null, dpr = Math.min(2, devicePixelRatio || 1), slowFrames = 0, sinceWild = 0, press = null, vw = 1, vh = 1;

const newFace = () => ({ lx: 0, ly: 0, tx: 0, ty: 0, lid: 0, low: 0, eye: 1, ev: 0, pupil: .36, open: 0, smile: .5, wide: 1, wob: 0, awake: 1, blink: rnd(4, .5), mind: rnd(1.5), at: 'held', joy: 0, ouch: 0, whim: 0 });
const spawn = (k, x, y) => { const b = makeBody(k, KINDS[k].R, x, y); b.special = KINDS[k].special; b.wild = b.special === 'wild'; b.face = newFace(); return b; };
const juice = k => KINDS[k].glow || KINDS[k].tint;
let SR = .2;
const roll = () => {
  if (++sinceWild > 7 && Math.random() < .2) { sinceWild = 0; const r = Math.random(); return r < .34 ? 9 : r < .6 ? 13 : r < .82 ? 14 : 15; }
  const r = Math.random(), m = jar.b.reduce((a, b) => b.special ? a : Math.max(a, rank(b.kind)), 0); if (M.id === 'xxl' && m > 5 && r > .86) return 4;
  return r < .36 ? 0 : r < .66 ? 1 : r < .88 || m < 3 ? 2 : 3; };

function think(b, dt, mood) { // every monster watches, blinks, squints and worries on its own clock
  const f = b.face, k = KINDS[b.kind]; f.blink -= dt; f.mind -= dt; f.joy = Math.max(0, f.joy - dt); f.ouch = Math.max(0, f.ouch - dt);
  if (f.mind < 0) { f.mind = rnd(2.8, .7); const r = Math.random(); f.at = r < .55 ? 'held' : r < .75 ? 'you' : r < .9 ? 'pal' : 'away'; f.whim = rnd(6.28); f.pal = jar.b[Math.floor(rnd(jar.b.length))]; }
  let T = null; const fall = lastDrop && !lastDrop.landed ? lastDrop : null, match = held && (held.kind === b.kind || held.wild) && !mood.top;
  if (b.merging) { const o = b.merging.a === b ? b.merging.b : b.merging.a; T = o; } else if (fall && fall !== b) T = fall; else if ((f.at === 'held' || match || danger > .3) && held && b !== held) T = held; else if (f.at === 'pal' && f.pal && f.pal !== b) T = f.pal;
  if (b === held) { f.tx = clamp(b.vx * .06, -.5, .5); f.ty = -.45; } else if (T) { const dx = T.x - b.x, dy = T.y - b.y, d = Math.hypot(dx, dy) || 1, m = .52 * Math.min(1, d / 1.5); f.tx = dx / d * m; f.ty = dy / d * m; } else if (f.at === 'away') { f.tx = Math.cos(f.whim) * .4; f.ty = Math.sin(f.whim) * .25; } else { f.tx = 0; f.ty = 0; }
  const e = 1 - Math.exp(-dt * 13), sm = (a, v, r = e) => f[a] += (v - f[a]) * r; sm('lx', f.tx); sm('ly', f.ty);
  const sq = clamp((b.press - .75) * 1.3, 0, 1), dn = b.merging ? 0 : danger * clamp(1.15 - (M.LINE - b.y) * .13, .35, 1), falling = b.vy < -5 && !b.landed;
  let lid = 0, low = 0, eye = 1, pu = .36, open = .0, smile = .55, wide = 1, wob = 0, awake = k.lid > .3 ? .35 : 1;
  if (match) { open = .5; smile = .9; eye = 1.09; pu = .46; awake = 1; }
  if (sq > .1) { lid = sq * .42; low = sq * .5; smile = .5 - sq * 1.1; wob = sq * .8; open = Math.max(0, open - sq); wide = 1 - sq * .15; }
  if (falling) { open = 1; eye = 1.14; pu = .27; smile = .1; wide = .82; awake = 1; }
  if (b === held) { open = .32 + .2 * Math.sin(t * 2 + b.id); smile = .7; awake = 1; }
  if (dn > .15) { const q = dn; eye = 1 + .16 * q; pu = .36 - .15 * q; open = .35 + .5 * q; smile = -.8 * q; wob = .5 * q; lid = low = 0; awake = 1; wide = .9; f.tx += Math.sin(t * 31 + b.id) * .04 * q; }
  if (f.joy > 0) { open = .85; smile = 1; low = .62; eye = 1.05; wob = 0; awake = 1; lid = 0; }
  if (b.merging) { eye = 1.2; pu = .5; open = .7; smile = 1; lid = low = 0; awake = 1; }
  const pw = jar.pow; if (pw && !mood.top) { const me = pw.b === b; if (me) { open = pw.k === 5 ? 1.25 : .8; wide = pw.k === 5 ? .8 : 1; smile = pw.k === 5 ? -.2 : 1; lid = pw.k === 5 ? .7 : 0; low = .3; eye = 1.1; wob = 0; awake = 1; } else if (pw.k === 7) { open = .6; smile = .9; eye = 1.08; lid = low = wob = 0; } else if (pw.k !== 6) { open = .9; smile = .2; eye = 1.14; pu = .26; lid = low = 0; } else { open = .5; smile = .9; } }
  if (b.special === 'eat' && b !== held) { const c = b.chomp || 0; open = c > 0 ? .15 + 1.0 * Math.abs(Math.sin(c * 16)) : b.landed ? .85 : open; smile = .9; if (c > 0) { low = .5; } }
  if (b.special === 'bomb' && b.fuse) { open = .6 + .4 * Math.sin(t * 24); smile = 1; eye = 1.05 + .12 * Math.sin(t * 30); pu = .22; lid = low = 0; }
  if (dance > 0 && !mood.top) { open = .7; smile = 1; low = .45; lid = 0; awake = 1; f.tx = Math.sin(t * 8.5) * .4; }
  if (f.ouch > 0) { lid = .62; low = .68; wob = .6; open = .1; }
  if (mood.show) { open = .75; smile = 1; eye = 1.08; low = .2; lid = 0; awake = 1; }
  if (f.blink < 0) { lid = 1; low = 1; if (f.blink < -.11) f.blink = Math.random() < .18 ? .12 : rnd(5.5, 1.4); }
  const q = f.blink < 0 ? 1 - Math.exp(-dt * 45) : 1 - Math.exp(-dt * 20); sm('lid', lid, q); sm('low', low, q); sm('pupil', pu); sm('open', open); sm('smile', smile); sm('wide', wide); sm('wob', wob); sm('awake', awake, 1 - Math.exp(-dt * 5));
  f.ev += ((eye - f.eye) * 420 - f.ev * 20) * dt; f.eye += f.ev * dt;
}
const splash = (x, y, k, n, v) => { const c = juice(k); for (let i = 0; i < n && drops.length < 240; i++) { const a = rnd(6.28), s = rnd(v, v * .25); drops.push({ x: x + Math.cos(a) * KINDS[k].R * .6, y: y + Math.sin(a) * KINDS[k].R * .6, vx: Math.cos(a) * s, vy: Math.sin(a) * s + v * .35, r: rnd(.13, .035) * (1 + rank(k) * .12), c, l: rnd(1.1, .5), z: rnd(1.6, .8) }); } };
const spark = (type, x, y, r, c, l, o = {}) => fx.push({ type, x, y, z: 1.6, r0: r * .3, r1: r, c, l, t: 0, a: 1, rot: 0, vx: 0, vy: 0, ...o });
function float(txt, x, y, cls = '') { if (free && txt[0] === '+') return; const [sx, sy] = R.project(x, y, 1), e = document.createElement('b'); e.textContent = txt; e.className = cls; e.style.left = clamp(sx * vw, 50, vw - 50) + 'px'; e.style.top = sy * vh + 'px'; $('floats').append(e); setTimeout(() => e.remove(), 1000); }
const gain = n => { if (!free) score += n; };
const events = {
  start(m) { Sound.stretch(m.a.kind); },
  hit(b, v) { if (!b.landed) { b.landed = true; } if (v > 3) Sound.hit(b.R0, v); if (v > 8 && b.face) b.face.ouch = .16; if (v > 9) splash(b.x, b.y - b.R * .8, b.kind, 2, 2); },
  fuse(k, x, y) {
    combo = comboT > 0 ? combo + 1 : 1; comboT = 1.15; const pts = KINDS[k].pts * 2 * combo; if (state === 'play') { gain(pts); float('+' + pts, x, y + KINDS[k].R, combo > 1 ? 'hot' : ''); if (combo > 1) { shout(combo + ' in a row!'); } }
    const nk = after(k), h = KINDS[nk ?? k].hot, big = k >= 4; const K0 = k; k = rank(k); const RR = KINDS[K0].R; splash(x, y, K0, 12 + k * 5, 5 + k * .8); spark(0, x, y, RR * 3.4, [1, .95, .85], .24, { a: .6 }); spark(1, x, y, RR * 3, h, .42, { a: .42 });
    for (let i = 0; i < 6 + k * 2; i++) { const a = rnd(6.28), v = rnd(5, 2); spark(2, x, y, rnd(.34, .14), h, rnd(.8, .4), { vx: Math.cos(a) * v, vy: Math.sin(a) * v, r0: .1, rot: rnd(3) }); }
    fx.push({ type: 9, x, y, z: 0, r0: RR * 2.4, r1: RR * 3, c: h, l: .5, t: 0, a: .9, rot: 0, vx: 0, vy: 0 });
    if (big) { slow = .1; shake = .3 + k * .1; }
    if (nk === undefined) { Sound.big(); for (let i = 0; i < 3; i++) splash(x, y, i * 2, 26, 11); spark(3, x, y, 9, [1, .8, 1], 1.4); for (const o of jar.b) o.face.joy = 1.4; float('Supernova!', x, y, 'hot'); if (state === 'play') gain(5000); return null; }
    Sound.merge(k, combo); const b = spawn(nk, x, y); b.flash = 1; b.face.joy = 1.1; b.charge = POWERS[nk] ? 1 : 0; meet(nk); for (const o of jar.b) if (Math.hypot(o.x - x, o.y - y) < o.R + RR * 2.4 && Math.random() < .5) o.face.joy = .5; return b;
  },
  power(what, p) {
    if (what === 'slam') { shake = 1.1; Sound.big(1); spark(1, p.x, p.y - .5, 5, KINDS[3].hot, .5, { a: .5 }); splash(p.x, Math.max(.4, p.y - .7), 3, 16, 7); }
    if (what === 'sneeze') { shake = .8; Sound.sneeze(); spark(0, p.x, p.y, 4, KINDS[5].hot, .3, { a: .6 }); splash(p.x, p.y, 5, 22, 9); }
  },
  zap(o, p) {
    const y1 = M.LINE + 2.5, h = (y1 - o.y) / 2; spark(5, o.x, o.y + h, .95, [.8, .75, 1], .3, { r0: .95, asp: h / .95, ph: rnd(9), a: 1.5 }); spark(0, o.x, o.y, o.R * 3, [.8, .75, 1], .25); shake = .5; Sound.zap(p.n); pop(o, 2);
  },
  gild(o, p) {
    const i = jar.b.indexOf(o), n = spawn(9, o.x, o.y); n.vx = o.vx; n.vy = o.vy + 2; n.landed = true; n.gilt = true; n.grow = 1.25; n.R = n.R0 * 1.25; n.flash = 1; n.age = -.35; jar.b[i] = n; meet(9); splash(o.x, o.y, 12, 14, 6); spark(1, o.x, o.y, o.R * 2.4, KINDS[12].hot, .4, { a: .6 }); Sound.pop(4 + p.n * 3);
  },
  grow(o, p) {
    const i = jar.b.indexOf(o), n = spawn(o.kind + 1, o.x, o.y); n.vx = o.vx; n.vy = o.vy + 1.5; n.a = o.a; n.landed = true; n.grow = .72; n.R = n.R0 * .72; n.flash = 1; n.face.joy = 1; n.charge = POWERS[n.kind] ? 1 : 0; jar.b[i] = n; meet(n.kind); if (state === 'play') gain(KINDS[o.kind].pts);
    Sound.pop(p.n * 2); spark(1, o.x, o.y, n.R0 * 2, KINDS[6].hot, .35, { a: .4 }); for (let j = 0; j < 8; j++) { const q = j / 8, x = p.x + (o.x - p.x) * q, y = p.y + (o.y - p.y) * q + Math.sin(q * Math.PI) * .8; spark(2, x, y, .22 + q * .2, KINDS[6].hot, .35 + q * .35, { r0: .1, rot: rnd(3) }); }
  },
};
// Take one monster out of the jar for points.
function pop(o, x = 1) { jar.b = jar.b.filter(q => q !== o); const p = KINDS[o.kind].pts * x; if (state === 'play') { gain(p); float('+' + p, o.x, o.y); } splash(o.x, o.y, o.kind, 7 + rank(o.kind) * 3, 5); }
let dance = 0;
function specials(g) { // the rule breakers live in the jar for a few seconds, do their thing and go
  dance = 0; if (state !== 'play') return;
  for (const b of [...jar.b]) {
    if (!b.special || b.wild || !b.landed || !jar.b.includes(b)) continue; b.st = (b.st || 0) + g; const touch = o => o !== b && !o.merging && Math.hypot(o.x - b.x, o.y - b.y) < (o.R + b.R) * 1.04 + .06;
    if (b.special === 'bomb') {
      b.fuse = 1; const q = b.st / 1.7; b.flash = Math.max(b.flash || 0, .3 * q * (.5 + .5 * Math.sin(b.st * b.st * 22))); if (Math.floor(b.st * 7) !== Math.floor((b.st - g) * 7)) Sound.fuse(q); jar.poke(b, 0, 1, Math.sin(b.st * 40) * .25 * q);
      if (b.st > 1.7) { const hit = jar.b.filter(o => touch(o) && (o.special ? !o.wild : rank(o.kind) < 5)); pop(b); hit.forEach(o => pop(o, 2)); jar.blast(b.x, b.y, 3.2, 10); jar.calm = Math.max(jar.calm, 1.4); shake = 1.2; Sound.big(1); splash(b.x, b.y, 13, 34, 11); spark(0, b.x, b.y, 4.2, [1, .8, .45], .34, { a: 1 }); spark(1, b.x, b.y, 4, [1, .55, .2], .5, { a: .7 }); shout(hit.length > 2 ? 'Kaboom! ' + hit.length : 'Kaboom!'); }
    } else if (b.special === 'eat') {
      b.chomp = Math.max(0, (b.chomp || 0) - g); b.wait = (b.wait ?? .35) - g; b.meals ??= 0;
      if (b.wait < 0 && b.meals < 6) { const o = jar.b.filter(o => touch(o) && !o.special && o.kind < 4 && o.R0 < b.R0 * 1.12).sort((a, c) => c.kind - a.kind)[0]; if (o) { pop(o, 2); b.meals++; b.st = Math.min(b.st, 2.5); b.wait = .42; b.chomp = .36; b.R0 += .085; b.im = 1 / b.R0 ** 1.7; b.vy += 2.5; jar.poke(b, Math.sign(o.x - b.x) || 1, .3, 4); Sound.chomp(b.meals); } }
      if (b.meals >= 6 || b.st > 5) { pop(b, 1 + b.meals); jar.blast(b.x, b.y, 2.6, 5); spark(1, b.x, b.y, 3, KINDS[14].hot, .5, { a: .5 }); Sound.burp(); shout(b.meals ? 'Burp!' : 'Still hungry!'); }
    } else {
      dance = 1; jar.calm = Math.max(jar.calm, .6); const beat = .366, n = Math.floor(b.st / beat); if (n !== b.beat) { b.beat = n; Sound.beat(n); if (n < 9) for (const o of jar.b) { const d = (n + o.id) % 2 ? 1 : -1; if (o.vy < 2.5) o.vy += 4.6; o.vx += d * 2.1; o.w += d * 2.5; jar.poke(o, 0, 1, 2.6); } }
      if (n >= 9) { pop(b, 5); for (let i = 0; i < 40; i++) drops.push({ x: b.x, y: b.y, vx: rnd(8, -8), vy: rnd(12, 1), r: rnd(.11, .05), c: KINDS[[0, 1, 2, 3, 4, 6][i % 6]].tint, l: rnd(1.5, .8), z: 1.5 }); spark(3, b.x, b.y, 5, [1, .8, 1], .7); Sound.reveal(4); }
    }
  }
}
function shout(s) { const c = $('chain'); c.textContent = s; c.className = ''; void c.offsetWidth; c.className = 'go'; }
function fire(b) { if (!b.charge || !jar.power(b)) return false; b.charge = 0; b.flash = 1; if (!store.used.includes(b.kind)) { store.used.push(b.kind); save(); } shout(POWERS[b.kind][0] + '!'); Sound.power(b.kind); spark(1, b.x, b.y, b.R * 2.6, KINDS[b.kind].hot, .45, { a: .5 }); return true; }
const charged = (x, y) => jar.b.find(b => b.charge && !b.merging && Math.hypot(b.x - x, b.y - y) < b.R * 1.08);
function meet(k) { if (free || state !== 'play' || store.seen.includes(k)) return; store.seen.push(k); save(); reveals.push(k); }
const slot = k => { const L = LADDER[M.id], i = L.indexOf(k), q = M.K, w = L.length > 10 ? .5 : .64; return i >= 0 ? [(i - (L.length - 1) / 2) * w * q, -.05 * q, 4.5 * q] : [((L.length - 1) / 2 * w - (3 - SPECIAL.indexOf(k)) * .6) * .97 * q, -.7 * q, 5 * q]; };
function build() { SR = (M.id === 'xxl' ? .18 : .215) * M.K; shelf = [...LADDER[M.id], ...SPECIAL].map(k => { const [x, y, z] = slot(k), b = makeBody(k, SR, x, y); b.z = z; b.face = newFace(); b.at = 0; return b; }); }
const PALS = { classic: [[4, -1.3, 1.5], [3, 1.6, 1.2], [2, .35, 3], [1, 2.2, 3.2], [0, -.1, .5], [1, -1.4, 4], [0, .2, 5]], xxl: [[10, -2, 2.4], [7, 2.4, 1.9], [6, 1.8, 5.2], [5, -2.9, 6], [15, -.5, 5.6], [2, 3.7, 4], [13, .3, .7], [1, -1.2, 7.4], [14, 3.4, 7.2], [0, 1, 7.4]] };
const pack = () => ({ score, b: jar.b.filter(b => !b.special || b.wild).map(b => [b.kind, +b.x.toFixed(2), +b.y.toFixed(2), b.charge || 0]) });
function keep() { if (!free && state === 'play' && score > 0) { store.run[M.id] = pack(); save(); } }
function unpack(d) { reset(false); score = shown = d.score; for (const [k, x, y, c] of d.b) { const b = spawn(k, x, y); b.landed = true; b.charge = c; jar.add(b); } jar.calm = 2; }

function reset(withPals) {
  jar = new Jar(events, M); sinceWild = 0; dance = 0; reveals.length = 0; drops = []; fx = []; score = shown = 0; combo = comboT = danger = over = 0; lastDrop = null; aim = 0; $('score').textContent = '0';
  if (withPals) for (const [k, x, y] of PALS[M.id]) { const b = spawn(k, x, y); b.landed = true; jar.add(b); }
  drag = held = null; if (free) { nextB = null; return; } next = roll(); refill();
}
function refill() { held = spawn(next, aim, M.DROP); held.held = true; held.grow = .2; held.R = held.R0 * .2; if (held.special) meet(next); next = roll(); nextB = makeBody(next, .3, 0, 0); nextB.face = newFace(); nextB.z = 3; nextB.grow = .3; }
function drop() { if (!held || cool > 0 || state !== 'play') return; const b = held; held = null; b.held = false; b.grow = 1; b.gv = 0; b.R = b.R0; b.x = clamp(b.x, -M.W + b.R, M.W - b.R); b.y = M.DROP + (b.up || 0); b.vx = 0; b.vy = -3; b.w = -b.a * 2; b.age = 0; jar.add(b); lastDrop = b; cool = M.cool; jar.poke(b, 0, 1, -3); Sound.drop(); for (let i = 0; i < 3; i++) drops.push({ x: b.x + rnd(.2, -.2), y: b.y + b.R, vx: rnd(1, -1), vy: rnd(2), r: .05, c: juice(b.kind), l: .5, z: .5 }); }
function play() { state = 'play'; $('sign').style.visibility = ''; document.body.className = free ? 'play free' : 'play'; $('hint').hidden = !free; $('title').hidden = true; $('over').hidden = true; $('hud').hidden = false; $('best').textContent = 'Best ' + best(M.id).toLocaleString(); }
async function begin(mode = M.id, playground = false) {
  if (state !== 'title') return; state = 'loading'; const old = jar.b, run = !playground && store.run[mode];
  if (mode !== M.id) { $('wipe').className = 'on'; try { await Promise.all([R.setScene(MODES[mode]), new Promise(r => setTimeout(r, 260))]); } catch (e) { state = 'title'; $('wipe').className = ''; $('err').hidden = false; $('err').textContent = 'That jar did not load. Check your connection and tap it again.'; setTimeout(() => $('err').hidden = true, 3500); return; } M = MODES[mode]; old.length = 0; build(); size(); setTimeout(() => $('wipe').className = '', 60); }
  free = playground; if (run) unpack(run); else reset(false); for (const b of old) { splash(b.x, b.y, b.kind, 8 + b.kind * 3, 6); spark(1, b.x, b.y, b.R * 2, KINDS[b.kind].hot, .35, { a: .5 }); } Sound.pop(4); cool = .2; play(); }
function menu() { keep(); free = false; $('hint').hidden = true; $('sign').style.visibility = ''; state = 'title'; document.body.className = ''; reset(true); show = null; $('reveal').className = ''; $('tip').hidden = true; $('hud').hidden = true; $('over').hidden = true; $('title').hidden = false; paintMenu(); }
function paintMenu() { for (const m of ['classic', 'xxl']) { const r = store.run[m]; $('b-' + m).querySelector('small').textContent = r ? 'Carry on: ' + r.score.toLocaleString() : best(m) ? 'Best ' + best(m).toLocaleString() : m === 'xxl' ? '3 extra monsters' : 'The original'; $('n-' + m).hidden = !r; } }
function end() { state = 'popping'; reveals.length = 0; show = null; $('reveal').className = ''; delete store.run[M.id]; save(); popT = .7; popN = 0; held = null; Sound.over(); document.body.className = ''; }
function finish() { state = 'over'; $('sign').style.visibility = 'hidden'; const nb = score > best(M.id); if (nb) { if (M.id === 'xxl') store.bestX = score; else store.best = score; } save(); $('oScore').textContent = score.toLocaleString(); $('oBest').textContent = nb ? 'New best!' : 'Best ' + best(M.id).toLocaleString(); $('over').hidden = false; $('again').disabled = true; setTimeout(() => $('again').disabled = false, 350); }

function step(dt) {
  t += dt; const g = slow > 0 ? dt * .3 : dt; slow -= dt; cool -= dt; comboT -= dt; shake *= Math.exp(-dt * 9);
  if (!held && !free && cool <= .12 && (state === 'play' || state === 'title')) refill();
  if (held && free) { // carried from the shelf, growing to full size as it leaves the row
    const b = held, x0 = b.x, m = M.W - b.R0 - .02, e = 1 - Math.exp(-dt * 26), g1 = b.small + (1 - b.small) * drag.up; b.age += dt; b.gv += ((g1 - b.grow) * 300 - b.gv * 20) * dt; b.grow = Math.max(b.small * .8, b.grow + b.gv * dt); b.R = b.R0 * b.grow;
    b.x += (clamp(drag.x, -m, m) * drag.up + drag.x * (1 - drag.up) - b.x) * e; b.y += (Math.min(drag.up > .9 ? Math.max(drag.y, b.R0) : drag.y, M.DROP) - b.y) * e; const v = (b.x - x0) / dt, dv = clamp(v - b.vx, -20, 20); b.vx = v; b.w += (-b.a * 90 - b.w * 7 - dv * .55) * dt; b.a = clamp(b.a + b.w * dt, -.6, .6);
    b.near.length = 0; const vs = b.vx; b.vx = clamp(vs, -14, 14); b.vy = 0; jar.shape(b, Math.min(dt, .02)); b.vx = vs; think(b, dt, { top: 1 });
  } else if (held) { // hangs from your finger and swings a little
    const b = held, x0 = b.x, m = M.W - b.R0 - .02; b.age += dt; b.gv += ((1 - b.grow) * 300 - b.gv * 17) * dt; b.grow += b.gv * dt; b.R = b.R0 * b.grow; b.x += (clamp(aim, -m, m) - b.x) * (1 - Math.exp(-dt * 24)); let lift = 0; if (jar.pow || jar.calm) for (const o of jar.b) if (Math.abs(o.x - b.x) < o.R + b.R && o !== lastDrop) lift = Math.max(lift, o.y + o.R + b.R * .9 - M.DROP); b.up = (b.up || 0) + (clamp(lift, 0, 1.7) - (b.up || 0)) * (1 - Math.exp(-dt * 14)); b.y = M.DROP + b.up + Math.sin(t * 2.2) * .06; const v = (b.x - x0) / dt; const dv = clamp(v - b.vx, -20, 20); b.vx = v; b.w += (-b.a * 90 - b.w * 7 - dv * .55) * dt; b.a = clamp(b.a + b.w * dt, -.6, .6); if (Math.abs(dv) > 3) jar.poke(b, 1, 0, clamp(-Math.abs(dv) * .05, -.8, 0)); b.near.length = 0; const vy = b.vy; b.vy = 0; const vs = b.vx; b.vx = clamp(vs, -14, 14); jar.shape(b, Math.min(dt, .02)); b.vx = vs; b.vy = vy; think(b, dt, { top: 1 });
  }
  if (nextB) { nextB.gv += ((1 - nextB.grow) * 300 - nextB.gv * 15) * dt; nextB.grow += nextB.gv * dt; nextB.R = nextB.R0 * nextB.grow; think(nextB, dt, { top: 1 }); }
  for (let n = Math.ceil(g / .0125), i = 0; i < n; i++) jar.step(g / n);
  specials(g); saveT -= dt; if (saveT < 0) { saveT = 5; keep(); }
  let hot = 0; for (const b of jar.b) { think(b, g, {}); if (free) { if (POWERS[b.kind] && !b.charge && !b.merging && b.landed && !jar.pow && !jar.calm && (b.re = (b.re || 0) + g) > 4) { b.re = 0; b.charge = 1; } b.flash = Math.max(0, (b.flash || 0) - dt * 3.6); continue; } b.flash = Math.max(0, (b.flash || 0) - dt * 3.6); const y = b.y + b.R * .7; if (!b.merging && b.landed && (!b.special || b.wild) && b.age > .9 && y > M.LINE && !jar.calm && !jar.pow) { b.over += g; hot = Math.max(hot, .45 + b.over / 2.6 * .55); if (b.over > 2.6 && state === 'play') { end(); break; } } else { b.over = Math.max(0, b.over - g * 2); if (b.landed && b.age > .9) hot = Math.max(hot, clamp((y - M.LINE + 1.1) / 1.1, 0, 1) * .4); } }
  if (state !== 'play') hot = state === 'popping' ? 1 : 0; danger += (hot - danger) * (1 - Math.exp(-dt * 5)); Sound.danger(danger);
  if (state === 'popping') { popT -= dt; if (popT < 0) { const b = jar.b.sort((a, c) => c.y - a.y)[0]; if (b) { jar.b.shift(); jar.merges = jar.merges.filter(m => m.a !== b && m.b !== b); for (const o of jar.b) if (o.merging && !jar.merges.includes(o.merging)) o.merging = null; const p = KINDS[b.kind].pts; gain(p); float('+' + p, b.x, b.y); splash(b.x, b.y, b.kind, 9 + b.kind * 4, 5); spark(1, b.x, b.y, b.R * 2, KINDS[b.kind].hot, .3); Sound.pop(popN++); popT = Math.max(.05, .16 - popN * .008); } else if (popT < -.6) finish(); } }
  for (const d of drops) { d.l -= g; d.vy -= 20 * g; d.x += d.vx * g; d.y += d.vy * g; if (Math.abs(d.x) > M.W - d.r && d.y < M.LINE + .65) { d.x = Math.sign(d.x) * (M.W - d.r); d.vx *= -.15; d.vy *= .35; } if (d.y < d.r) { d.y = d.r; d.vy *= -.25; d.vx *= .5; } } drops = drops.filter(d => d.l > 0);
  for (const f of fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= Math.exp(-dt * 3); f.vy = f.vy * Math.exp(-dt * 3) - (f.type === 2 ? 3 * dt : 0); } fx = fx.filter(f => f.t < f.l);
  for (const b of shelf) { b.at = Math.max(0, b.at - dt); if (free || store.seen.includes(b.kind)) think(b, dt, { top: 1, show: b.at > 0 }); }
  shown += (score - shown) * (1 - Math.exp(-dt * 12)); const s = Math.round(shown).toLocaleString(); if ($('score').textContent !== s) $('score').textContent = s;
}
let show = null, tilt = 0, saveT = 5;
function revealStep(dt) {
  if (!show && reveals.length) { const k = reveals.pop(); reveals.length = 0; const b = makeBody(k, 1, 0, 5); b.face = newFace(); show = { k, b, t: 0 }; $('rName').textContent = KINDS[k].name; $('rNote').textContent = POWERS[k] ? `Tap to use ${POWERS[k][0]}, ${POWERS[k][1]}.` : KINDS[k].note; $('reveal').className = 'go'; Sound.reveal(k); }
  if (!show) return [[], []]; const s = show, b = s.b, k = KINDS[s.k]; s.t += dt; const inn = Math.min(1, s.t / .4), q1 = M.K, sh = shelf.find(q => q.kind === s.k), back = 1 + 2.2 * (inn - 1) ** 3 + 1.2 * (inn - 1) ** 2, o = clamp((s.t - 1.5) / .4, 0, 1), e = o * o * (3 - 2 * o), [sx, sy, sz] = slot(s.k);
  b.x = sx * e; b.y = 6.2 * q1 + (sy - 6.2 * q1) * e; b.z = 5 * q1 + (sz - 5 * q1) * e; b.R = 1.2 * q1 * back * (1 - e) + SR * e; b.a = Math.sin(s.t * 7) * .09 * (1 - e); b.near.length = 0; b.vx = b.vy = 0; if (s.t < .05) jar.poke(b, 0, 1, 5); jar.shape(b, Math.min(dt, .02)); think(b, dt, { top: 1, show: 1 });
  if (s.t > 1.9) { if (sh) sh.at = 1.2; if (SPECIAL.includes(s.k)) { const g = $('sign'); g.classList.remove('go'); g.getBoundingClientRect(); g.classList.add('go'); } spark(0, sx, sy, 1.2 * q1, k.hot, .4, { z: sz }); show = null; $('reveal').className = ''; }
  const a = inn * (1 - e); return [[b], [[b.x, b.y, 3 * q1, 3.8 * q1, ...k.hot, .5 * a, 3, s.t * .35, 1, s.t], [b.x, b.y, 3 * q1, 2.4 * q1, ...k.tint, .75 * a, 0, 0, 1, 0]]];
}
function draw(dt) {
  const list = [...jar.b]; if (held && !free && state !== 'title') list.push(held); const goo = [];
  for (const m of jar.merges) { const { a, b } = m, q = clamp(m.t / .2, 0, 1); a.shrink = b.shrink = 1 - q * .55; a.eyeOut = b.eyeOut = 0; goo.push({ kind: m.kind, x1: a.x, y1: a.y, r1: a.R * (.93 + .05 * q), x2: b.x, y2: b.y, r2: b.R * (.93 + .05 * q), k: Math.min(a.R, b.R) * (.25 + 1.1 * q), glow: q * q }); }
  const [tops, ts] = revealStep(dt), sp = [], lights = [];
  if (held && free && drag.up > .9) { const hy = landing(held)[0]; for (let y = held.y - held.R0 - .3 - (t * 1.4 % .42); y > hy; y -= .42) sp.push([held.x, y, 0, .052, 1, .93, .8, .7, 4, 0, 1, 0]); sp.push([held.x, hy, 0, held.R0 * 1.12, ...KINDS[held.kind].hot, .16 + .04 * Math.sin(t * 5), 1, 0, 1, 0]); }
  if (held && !free && state === 'play') { const b = held; let hy = 0; for (const o of jar.b) { const d = Math.abs(o.x - b.x), r = o.R + b.R0; if (d < r && o.y < M.DROP - .5) hy = Math.max(hy, o.y + Math.sqrt(r * r - d * d)); } hy = Math.max(hy, b.R0); for (let y = M.DROP - b.R0 - .3 - (t * 1.4 % .42); y > hy; y -= .42) sp.push([b.x, y, 0, .052, 1, .93, .8, .75 * clamp((M.DROP - y) / 1.5, 0, 1), 4, 0, 1, 0]); if (state === 'play') sp.push([b.x, hy, 0, b.R0 * 1.12, ...KINDS[b.kind].hot, .13 + .04 * Math.sin(t * 5), 1, 0, 1, 0]); }
  let tip = null; for (const b of jar.b) if (b.charge && !b.merging && state === 'play') { const p = .5 + .5 * Math.sin(t * 4 + b.id), h = KINDS[b.kind].hot; b.flash = Math.max(b.flash || 0, .04 + .11 * p); sp.push([b.x, b.y, 1, b.R * (1.2 + .05 * p), ...h, .2 + .14 * p, 1, 0, 1, 0]); for (let i = 0; i < 3; i++) { const a = t * 1.7 + i * 2.094 + b.id; sp.push([b.x + Math.cos(a) * b.R * 1.12, b.y + Math.sin(a) * b.R * 1.12, 2, .24 + .06 * Math.sin(t * 7 + i), ...h, .95, 2, a, 1, 0]); } if (!store.used.includes(b.kind) && b.age > .8 && !jar.pow && !show) tip = b; }
  const te = $('tip'); te.hidden = !tip; if (tip) { const [px, py] = R.project(tip.x, tip.y + tip.R * 1.25); te.style.left = clamp(px * vw, 50, vw - 50) + 'px'; te.style.top = py * vh + 'px'; }
  for (const b of jar.b) if (b.fuse && b.st) { const [x, y] = place(b, .16, 1.42, 0); for (let i = 0; i < 4; i++) sp.push([x + rnd(.12, -.12), y + rnd(.16, -.08), 2, rnd(.42, .16), 1, rnd(.95, .6), .35, 1.1, 2, rnd(3), 1, 0]); }
  if (dance) for (let i = 0; i < 14; i++) { const a = t * (.9 + i % 3 * .3) * (i % 2 ? 1 : -1) + i * 1.9, h = i * .618 + t * .3, c = [0, .33, .67].map(o => .5 + .5 * Math.cos(6.283 * (h + o))); sp.push([Math.cos(a) * M.W * (.35 + .6 * (i % 5) / 5), M.LINE * (.5 + .42 * Math.sin(a * .8 + i)), 0, .3 + .12 * (i % 3), ...c, .34, 4, 0, .8, 0]); lights.push([Math.cos(a) * M.W, M.LINE * (.5 + .5 * Math.sin(a * .8 + i)), 0, 1.1, ...c.map(v => v * .5), 0]); }
  if (jar.pow?.k === 10 && jar.pow.xf !== undefined) for (let i = 0; i < 9; i++) sp.push([jar.pow.xf + Math.sin(t * 9 + i) * .25, i * M.LINE / 9 + .4, 1, 1.0 - i * .05, .15, .6, 1, .3 * (1 - i / 10), 0, 0, 1, 0]);
  if (danger > .12) for (let i = -9; i <= 9; i++) sp.push([i * .1033 * M.W, M.LINE + Math.sin(i * .9 + t * 6) * .025 * danger, 2, .22, 1, .16, .12, danger * (.6 + .3 * Math.sin(t * 9)), 0, 0, .5, 0]);
  for (const f of fx) { const q = f.t / f.l, e = 1 - (1 - q) ** 3, a = f.a * (1 - q) ** (f.type === 0 ? 1.6 : 1); if (f.type === 9) lights.push([f.x, f.y, 0, f.r0 + (f.r1 - f.r0) * e, ...f.c.map(v => v * a), 0]); else sp.push([f.x, f.y, f.z, f.type === 5 ? f.r1 : f.type === 2 ? f.r1 * (1 - q * q) : f.r0 + (f.r1 - f.r0) * e, ...f.c, a, f.type, f.type === 5 ? 0 : f.rot + f.t, f.asp || 1, f.ph ?? f.t * 3]); }
  const top = []; if (nextB && !$('hud').hidden) { const r = $('next').getBoundingClientRect(), [x, y] = R.unproject((r.left + r.width / 2) / vw, (r.top + r.height / 2) / vh, 3), [x1] = R.unproject((r.left + r.width) / vw, (r.top + r.height / 2) / vh, 3); nextB.x = x; nextB.y = y - .02; nextB.R0 = (x1 - x) * (nextB.kind < 5 ? .42 + .05 * nextB.kind : .52); top.push(nextB); }
  for (const b of shelf) { b.hidden = !free && !store.seen.includes(b.kind) || show?.k === b.kind || reveals.includes(b.kind); b.R = SR * (1 + .25 * Math.max(0, b.at - .8) * Math.sin(t * 22)); if (state !== 'over') top.push(b); const [px, py] = R.project(b.x, b.y - .1, b.z), [gx, gy] = R.unproject(px, py); lights.push([gx, gy, 0, .3 * M.K, ...(b.hidden ? [0, 0, 0] : KINDS[b.kind].tint.map(v => v * .5)), .8]); }
  if (held && free) top.push(held);
  const dq = drops.map(d => { const v = Math.hypot(d.vx, d.vy), st = 1 + Math.min(.9, v * .07); return [d.x, d.y, d.z, d.r * Math.min(1, d.l * 4) / Math.sqrt(st), ...d.c, 1, 4, Math.atan2(d.vy, d.vx) - Math.PI / 2, st, 0]; });
  R.frame({ t, jar: list, goo, drops: dq, sprites: sp, lights, top: [...top, ...tops], topSprites: ts }); tilt += ((jar.pow?.k === 4 ? -jar.gx * 3.2 : 0) - tilt) * (1 - Math.exp(-dt * 14)); const zoom = 1 + Math.min(.09, Math.abs(tilt) * .022) + (shake > .02 ? .02 : 0);
  cv.style.transform = shake > .02 || Math.abs(tilt) > .02 ? `translate(${Math.sin(t * 71) * shake * 7}px,${Math.cos(t * 83) * shake * 7}px) rotate(${tilt}deg) scale(${zoom})` : '';
}
let last = 0; function loop(now) { requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (document.hidden || window.mm.manual) return; const dt = clamp(raw, .001, .034); step(dt); draw(dt); if (raw < .2) { slowFrames = raw > .024 ? slowFrames + 1 : Math.max(0, slowFrames - .5); if (slowFrames > 50 && dpr > 1) { dpr = Math.max(1, dpr - .3); slowFrames = 0; size(); } } }
function size() { vw = innerWidth; vh = innerHeight; R.resize(vw, vh, dpr); const [x, y, z] = slot(0), [px, py] = R.project(x, y - SR * 1.15, z), top = py * vh + 3, d = clamp(vh - 5 - top, 38, 62), w = $('nextWrap').style; // Next sits in the bottom left corner, under the collection
  w.setProperty('--nx', d + 'px'); w.left = Math.max(16, px * vw - 14) - Math.max(0, (vw - 640) / 2) + 'px'; w.top = Math.min(top, vh - 5 - d) + 'px'; const em = $('empty').style; em.left = Math.max(12, px * vw - 18) + 'px'; const eh = clamp(vh - 8 - top, 30, 42); em.height = eh + 'px'; em.top = (vh + top - eh) / 2 + 'px'; $('hint').style.top = R.project(x, y + SR * 1.6, z)[1] * vh - 14 + 'px';
  const [sx, sy, sz] = slot(SPECIAL[0]), [qx, qy] = R.project(sx - SR * 1.35, sy, sz), g = $('sign').style, left = Math.max(16, px * vw - 14) + d + 44, sw = .76 * Math.min(100, qx * vw - 3 - left, (vh - 6 - top) * 2.2); g.width = sw + 'px'; g.height = sw * 54 / 112 + 'px'; g.left = qx * vw - 3 - sw + 'px'; g.top = Math.min(qy * vh - sw * .23, vh - 5 - sw * .49) + 'px'; } // the sign points at the specials
// Playground: pick a monster off the shelf, carry it, let go.
function landing(b) { // where it would come to rest in that column, and whether it is overlapping anyone right now
  const col = f => { let y = b.R0; for (const o of jar.b) { const d = Math.abs(o.x - b.x), r = o.R + b.R0; if (d < r && f(o)) y = Math.max(y, o.y + Math.sqrt(r * r - d * d)); } return y; }, hit = jar.b.some(o => Math.hypot(o.x - b.x, o.y - b.y) < (o.R + b.R0) * .93); return [col(o => hit || o.y < b.y), hit];
}
const onShelf = e => { let m = null, bd = 34; for (const s of shelf) { const [x, y] = R.project(s.x, s.y, s.z), d = Math.hypot(x * vw - e.clientX, y * vh - e.clientY); if (d < bd) { bd = d; m = s; } } return m; };
function carry(e) { const up = clamp((drag.y0 - e.clientY - 12) / 70, 0, 1); drag.up = up; [drag.x, drag.y] = R.unproject(e.clientX / vw, (e.clientY - (e.pointerType === 'mouse' ? 0 : 46 * up)) / vh); drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0)); }
function pick(e, s) { const b = held = spawn(s.kind, 0, 0); b.held = true; b.small = SR * .92 / b.R0; b.grow = b.small; b.R = b.R0 * b.grow; s.at = 1.2; drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, up: 0, far: 0 }; carry(e); b.x = drag.x; b.y = drag.y; b.face.joy = .6; Sound.stretch(Math.min(5, rank(s.kind))); }
function letGo(ok) {
  const b = held, d = drag; held = drag = null; if (!b) return; const tap = d.far < 12, m = M.W - b.R0 - .02; b.held = false; if (tap) { b.y = M.DROP; b.x = rnd(m, -m); }
  if (!ok || (!tap && d.up < .6)) { spark(0, b.x, b.y, b.R * 2.5, KINDS[b.kind].hot, .3); return; }
  b.x = clamp(b.x, -m, m); const [y, hit] = landing(b); if (hit || tap) { if (y + b.R0 * .5 > M.LINE) { shout('No room!'); splash(b.x, Math.min(b.y, M.LINE), b.kind, 10, 5); Sound.pop(1); return; } if (hit) b.y = y; }
  if (jar.b.length >= 90) { shout('No room!'); Sound.pop(1); return; }
  b.grow = 1; b.gv = 0; b.R = b.R0; b.y = Math.max(b.y, b.R0); b.vx = clamp(b.vx * .35, -5, 5); b.vy = -2; b.age = 0; b.charge = POWERS[b.kind] ? 1 : 0; jar.add(b); lastDrop = b; jar.poke(b, 0, 1, -3); Sound.drop(); $('hint').hidden = true;
}
function emptyJar() { letGo(false); for (const b of jar.b) { splash(b.x, b.y, b.kind, 6 + rank(b.kind) * 2, 6); spark(1, b.x, b.y, b.R * 2, KINDS[b.kind].hot, .35, { a: .5 }); } const n = jar.b.length; jar = new Jar(events, M); dance = 0; lastDrop = null; if (n) { Sound.pop(4); shake = .5; } }
const aimAt = e => { aim = R.unproject(e.clientX / vw, R.project(0, M.DROP)[1])[0]; };
cv.addEventListener('pointerdown', e => { Sound.unlock();  if (state !== 'play' || (free && (held || down))) return; down = true; try { cv.setPointerCapture(e.pointerId); } catch { } if (free) { const s = onShelf(e); if (s) { press = null; pick(e, s); return; } } const p = R.unproject(e.clientX / vw, e.clientY / vh), b = charged(p[0], p[1]); press = b ? { b, x: e.clientX, y: e.clientY, t } : null; if (!b) aimAt(e); });
cv.addEventListener('pointermove', e => { if (drag) { if (e.pointerId === drag.id) carry(e); return; } if (press) { if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 14) return; press = null; } if (state === 'play' && (down || e.pointerType === 'mouse')) aimAt(e); });
cv.addEventListener('pointerup', e => { if (drag) { if (e.pointerId === drag.id) { down = false; carry(e); letGo(true); } return; } if (!down) return; down = false; if (press) { const b = press.b; press = null; if (jar.b.includes(b) && fire(b)) return; if (jar.pow) return; } if (free) return; aimAt(e); if (held) { const m = M.W - held.R0; held.x = clamp(aim, -m, m); } drop(); }); cv.addEventListener('pointercancel', () => { down = false; press = null; if (drag) letGo(false); });
addEventListener('keydown', e => { if (e.target.tagName === 'BUTTON') return; Sound.unlock(); if (e.key === 'ArrowLeft') aim = clamp(aim - .3, -M.W, M.W); else if (e.key === 'ArrowRight') aim = clamp(aim + .3, -M.W, M.W); else if (e.key === 'ArrowUp') { const b = jar.b.filter(b => b.charge).sort((a, c) => c.kind - a.kind)[0]; if (b && state === 'play') fire(b); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); state === 'title' ? begin() : drop(); } });
addEventListener('touchmove', e => e.preventDefault(), { passive: false }); addEventListener('resize', () => R && size()); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); Sound.pause(document.hidden); });
const paintMute = () => { $('mute').setAttribute('aria-label', Sound.on ? 'Turn sound off' : 'Turn sound on'); $('mute').className = Sound.on ? '' : 'off'; };
$('mute').onclick = () => { Sound.unlock(); Sound.set(!Sound.on); store.mute = !Sound.on; save(); paintMute(); }; $('again').onclick = () => { reset(false); play(); }; paintMute();
for (const m of ['classic', 'xxl']) { $('b-' + m).onclick = () => { Sound.unlock(); begin(m); }; $('n-' + m).onclick = () => { Sound.unlock(); delete store.run[m]; save(); begin(m); }; }
$('pg').onclick = () => { Sound.unlock(); $('pick').hidden = false; $('p-classic').focus({ preventScroll: true }); }; const unpick = () => { $('pick').hidden = true; }; $('pickX').onclick = unpick; $('pick').onclick = e => { if (e.target === $('pick')) unpick(); }; $('empty').onclick = emptyJar;
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('pick').hidden) { unpick(); $('pg').focus(); } });
for (const m of ['classic', 'xxl']) $('p-' + m).onclick = () => { Sound.unlock(); unpick(); begin(m, true); };
$('home').onclick = $('toMenu').onclick = menu;
window.mm = { shelf: () => shelf, step, draw, manual: false, get s() { return { M, jar, held, free, drag, fx, score, state, danger, next, dpr }; }, setAim: v => { aim = v; if (held) held.x = v; }, drop, play, reset, spawn, store, events, finish, fire, begin, menu, keep, project: (...a) => R.project(...a) };
(async () => {
  try {
    R = await createRenderer(cv, M, p => $('bar').style.transform = `scaleX(${p})`); build(); size(); reset(true); for (let i = 0; i < 90; i++) jar.step(1 / 60);
    if (!store.seen.length) store.seen.push(0, 1, 2);
    const hot = window.claude?.hot; hot?.snapshot(() => { keep(); return state === 'play' ? { m: M.id, p: free } : {}; }); hot?.ready?.(d => { if (d?.m && MODES[d.m] && state === 'title') begin(d.m, !!d.p); });
    $('load').hidden = true; $('title').hidden = state !== 'title'; paintMenu(); setTimeout(() => R.preload(MODES.xxl), 1500); last = performance.now(); requestAnimationFrame(loop);
  } catch (e) { $('load').hidden = true; $('err').hidden = false; $('err').textContent = 'The jar would not open. ' + e.message; console.error(e); }
})();
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); $('err').hidden = false; $('err').textContent = 'The picture was lost. Reload the page to carry on.'; });
