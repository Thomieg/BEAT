// Gut Run: the ride from mouth to toilet. Each function builds one organ segment; b.cs is the patient (cases.js),
// and b.cs.find decides what looks wrong on the way.
import * as THREE from './three.module.min.js';
import { PF, Bag, blob, bx, cy } from './build.js';
import { R, rr, pick, SCALE } from './tex.js';
import { scatter, room, pipe } from './worlds.js';

const col = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const COL = { mouth: ['#ff8f8f', '#c2405a'], eso: ['#ffb3a4', '#d8607a'], stomach: ['#ff9a80', '#b63a48'], duo: ['#ffc08f', '#d0644a'], jej: ['#ffa9b0', '#cc4f72'], ile: ['#f7a3c4', '#a94a8c'], colon: ['#f2b08a', '#a8584a'] };

// ---- models ----
export function gutPrefabs() {
  let g; const w = 'white', lit = (v, ny) => .72 + .28 * Math.max(0, ny);
  g = PF.tooth = new Bag(); g.geo(w, blob(1.5, 2, .03, 1.25), '#fffdf2', { scl: [1, 1, .85], shade: lit });
  g = PF.uvula = new Bag(); g.geo(w, cy(.9, .7, 5, 12), '#e0586e', { pos: [0, 2.6, 0], shade: lit }).geo(w, blob(1.25, 2, .03, 1.2), '#f0708a', { shade: lit });
  g = PF.meatball = new Bag(); g.geo(w, blob(1.35, 2, .1), '#8a4a2c', { pos: [0, 1.2, 0], shade: lit }); for (let i = 0; i < 8; i++) { const a = i * 2.4; g.geo(w, blob(.24, 0, .1), i % 2 ? '#d9b36a' : '#4f8f3a', { pos: [Math.cos(a) * 1.1, 1.2 + Math.sin(i * 1.7) * .7, Math.sin(a) * 1.1] }); }
  g = PF.pretzel = new Bag(); for (const s of [-1, 1]) g.geo(w, new THREE.TorusGeometry(.75, .28, 10, 18), '#b8702e', { pos: [s * .62, 1.7, 0], rot: [0, 0, s * .4], shade: lit }); g.geo(w, new THREE.TorusGeometry(.8, .28, 10, 18, 3.3), '#a86226', { pos: [0, .95, .1], rot: [0, 0, 3.1], shade: lit }); for (let i = 0; i < 12; i++) g.geo(w, bx(.12, .12, .12), '#ffffff', { pos: [rr(-1.2, 1.2), rr(.6, 2.3), .34] });
  g = PF.broc = new Bag(); g.geo(w, cy(.35, .5, 1.5, 9), '#a8d06a', { pos: [0, .7, 0], shade: lit }); for (let i = 0; i < 8; i++) { const a = i * 2.4, r = i ? .75 : 0; g.geo(w, blob(.68, 1, .2), i % 2 ? '#2f8a3a' : '#3fa044', { pos: [Math.cos(a) * r, 1.75 + (i % 3) * .28, Math.sin(a) * r], shade: lit }); }
  g = PF.corn = new Bag(); g.geo(w, blob(.9, 2, .05, 1.1), '#ffd23a', { pos: [0, .85, 0], scl: [1, 1, .7], shade: lit }).geo(w, blob(.4, 1, .05), '#fff3c0', { pos: [0, .3, .2] });
  g = PF.fat = new Bag(); g.geo(w, blob(1.55, 2, .05), '#ffd95a', { pos: [0, 1.4, 0], shade: lit }).geo(w, blob(.7, 2, .05), '#ffe88c', { pos: [1.2, .6, .5], shade: lit }).geo(w, blob(.3, 1, 0), '#fffbe0', { pos: [-.6, 2.2, .9] });
  const eyes = (g, y, z, r = .2, dx = .3) => { for (const s of [-1, 1]) g.geo(w, blob(r, 1, 0), '#ffffff', { pos: [s * dx, y, z] }).geo(w, blob(r * .5, 1, 0), '#17181c', { pos: [s * dx * .9, y, z + r * .72] }); g.geo(w, bx(dx * 1.1, .09, .1), '#17181c', { pos: [-dx * .95, y + r * 1.25, z + .1], rot: [0, 0, -.4] }).geo(w, bx(dx * 1.1, .09, .1), '#17181c', { pos: [dx * .95, y + r * 1.25, z + .1], rot: [0, 0, .4] }); };
  g = PF.pylori = new Bag(); for (let i = 0; i < 13; i++) { const t = i / 12; g.geo(w, blob(.46 - Math.abs(t - .5) * .25, 1, 0), i % 2 ? '#c85aa8' : '#e07ac0', { pos: [(t - .5) * 3.2, 1 + Math.sin(t * 9) * .42, Math.cos(t * 9) * .42], shade: lit }); } for (let i = -1; i < 2; i++) for (let k = 0; k < 5; k++) g.geo(w, bx(.42, .07, .07), '#f7b6de', { pos: [1.7 + k * .34, 1 + Math.sin(k * 1.5 + i) * .22 + i * .2, i * .2] }); eyes(g, 1.25, .75, .24, .34);
  g = PF.diff = new Bag(); g.geo(w, new THREE.CapsuleGeometry(.55, 1.7, 6, 14), '#7a56c8', { pos: [0, 1.4, 0], rot: [0, 0, .25], shade: lit }).geo(w, blob(.5, 1, 0, 1), '#c9b6ff', { pos: [-.3, 2.45, 0] }); eyes(g, 1.7, .5, .2, .24);
  g = PF.polyp = new Bag(); g.geo(w, cy(.3, .5, 1.3, 10), '#e8808c', { pos: [0, .6, 0], shade: lit }); for (let i = 0; i < 6; i++) g.geo(w, blob(.6, 1, .1), '#c23a52', { pos: [Math.cos(i * 1.05) * .4, 1.55 + (i % 2) * .25, Math.sin(i * 1.05) * .4], shade: lit });
  g = PF.poop = new Bag(); [[1.15, .45], [.85, 1.1], [.55, 1.65], [.24, 2.1]].forEach(([r, y]) => g.geo(w, new THREE.TorusGeometry(r * .62, r * .48, 10, 18), '#7a4a26', { pos: [0, y, 0], rot: [1.5708, 0, 0], shade: lit })); eyes(g, 1.25, .8, .24, .32);
  g = PF.mass = new Bag(); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt(i) * .85; g.geo('muc', blob(rr(1.1, 1.9), 1, .18), i % 4 ? '#a02f3f' : '#6d1c30', { pos: [Math.cos(a) * r, 1 + (4 - r) * .55, Math.sin(a) * r], shade: lit }); }
  g = PF.crater = new Bag(); g.geo('muc', new THREE.TorusGeometry(1.7, .42, 10, 24), '#ffe9dc', { pos: [0, .12, 0], rot: [1.5708, 0, 0], scl: [1, 1, .7] }).geo(w, new THREE.CircleGeometry(1.7, 24), '#7d0f1c', { pos: [0, .16, 0], rot: [-1.5708, 0, 0] }).geo(w, blob(.5, 1, .1, .4), '#e0182c', { pos: [.3, .2, .2] }).geo(w, new THREE.RingGeometry(2, 3.1, 24), '#e2505a', { pos: [0, .07, 0], rot: [-1.5708, 0, 0] });
  g = PF.plaque = new Bag(); for (let i = 0; i < 5; i++) g.geo(w, blob(rr(.6, 1.1), 1, .16, .22), '#fbf7e2', { pos: [rr(-1.2, 1.2), .06, rr(-1.2, 1.2)] });
  g = PF.pseudo = new Bag(); for (let i = 0; i < 5; i++) g.geo(w, blob(rr(.6, 1.2), 1, .16, .3), i % 2 ? '#e8d27a' : '#f4e7a8', { pos: [rr(-1.4, 1.4), .06, rr(-1.4, 1.4)] });
  g = PF.salmon = new Bag(); for (let i = 0; i < 7; i++) g.geo('muc', blob(rr(1, 2), 1, .14, .1), '#ff5a3c', { pos: [rr(-2, 2), .05, rr(-2, 2)] });
  g = PF.foam = new Bag(); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? .7 : 0; g.geo(w, blob(.62, 1, .04), i % 2 ? '#e24fa0' : '#c22e86', { pos: [Math.cos(a) * r, .7 + (i % 3) * .3, Math.sin(a) * r], shade: lit }); }
  g = PF.pouch = new Bag(); g.geo('muc', new THREE.TorusGeometry(1.5, .5, 10, 22), '#ffb09a', {}).geo(w, new THREE.CircleGeometry(1.45, 22), '#2a0710', { pos: [0, 0, .06] }).geo(w, blob(.5, 1, .1), '#6b4020', { pos: [.2, -.5, .3] });
  g = PF.cobble = new Bag(); for (let i = 0; i < 9; i++) g.geo('muc', blob(1, 1, .1, .5), i % 2 ? '#e87a78' : '#d85a62', { pos: [(i % 3 - 1) * 1.9 + rr(-.2, .2), .1, (Math.floor(i / 3) - 1) * 1.9], shade: lit });
  g = PF.peyer = new Bag(); for (let i = 0; i < 7; i++) g.geo('muc', blob(.7, 1, .05, .45), '#e9c4f2', { pos: [Math.cos(i * 2.4) * (i ? 1.2 : 0), .08, Math.sin(i * 2.4) * (i ? 1.2 : 0)], shade: lit });
  g = PF.island = new Bag(); g.geo('muc', blob(6.4, 3, .035, .34), '#ff9a86', { pos: [0, -2.1, 0], shade: (v, n) => (.55 + .45 * Math.max(0, n)) }).geo('muc', new THREE.CylinderGeometry(5.3, 6, .5, 28), '#ffae98', { pos: [0, -.25, 0] });
  g = PF.cell = new Bag(); g.geo(w, new THREE.CylinderGeometry(.8, 1.5, 1.6, 16), '#ff6f86', { pos: [0, -.1, 0], shade: lit }).geo(w, new THREE.TorusGeometry(.8, .24, 8, 18), '#ffd0c4', { pos: [0, .7, 0], rot: [1.5708, 0, 0] }).geo(w, new THREE.CircleGeometry(.72, 16), '#2f7a10', { pos: [0, .74, 0], rot: [-1.5708, 0, 0] });
  g = PF.papilla = new Bag(); g.geo('muc', blob(1.9, 2, .04, 1), '#ffc9a0', { shade: lit }).geo(w, new THREE.CircleGeometry(.7, 18), '#3f5a10', { pos: [0, 0, 1.92] }).geo(w, new THREE.TorusGeometry(.75, .25, 8, 18), '#ff9a80', { pos: [0, 0, 1.85] });
  g = PF.gas = new Bag(); for (let i = 0; i < 9; i++) g.geo(w, blob(rr(.7, 1.2), 1, .05), i % 2 ? '#b9d66a' : '#d2e88c', { pos: [rr(-1.4, 1.4), .7 + rr(0, .9), rr(-1.2, 1.2)], shade: lit });
}

// ---- the tube ----
export function tube(b, s0, s1, { W = 13, H = 6, T = 9, amp = .9, per = 5, c, lump = .25, y0 = 0, hit = 1, floor, flare, rise } = {}) {
  const [c0, c1] = c.map(col), NA = 44, NS = Math.ceil((s1 - s0) / 1.25), k = SCALE.muc, S0 = b.S0;
  const base = x => H * (1 - Math.sqrt(Math.max(0, 1 - (x / W) ** 2))), up = s => rise ? rise(Math.max(0, Math.min(s1, s))) : 0, fl = (x, s) => up(s) + y0 + base(x) + (floor ? floor(x, s) : 0);
  const ridge = s => Math.pow(Math.abs(Math.sin(Math.PI * (s + S0) / per)), 8);
  const pt = (i, s) => { const a = -Math.PI / 2 + i / NA * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), w = sm(.12, .6, sn + 1), f = flare ? flare(s) : 1, r = (amp * ridge(s) + lump * (Math.sin(a * 5 + (s + S0) * .31) + Math.sin(a * 3 - (s + S0) * .47))) * w; const x = cs * (W * f - r), y = sn < 0 ? H * (1 + sn) + (floor ? floor(cs * W, s) * (1 - w) : 0) : H + sn * (T * f - r); return [x, y + y0 + up(s), ridge(s) * w]; };
  const G = []; for (let j = 0; j <= NS; j++) { const s = s0 + (s1 - s0) * j / NS, row = []; for (let i = 0; i <= NA; i++) { const p = pt(i, s), a = pt(i + .5, s), d = pt(i - .5, s), u = pt(i, s + .3), v = pt(i, s - .3); const tx = a[0] - d[0], ty = a[1] - d[1], sx = u[0] - v[0], sy = u[1] - v[1], sz = -.6; let nx = ty * sz, ny = -tx * sz, nz = tx * sy - ty * sx; if (nx * -p[0] + ny * (y0 + up(s) + H * .8 - p[1]) < 0) { nx = -nx; ny = -ny; nz = -nz; } const l = Math.hypot(nx, ny, nz) || 1, tn = Math.sin(i * 1.7 + (s + S0) * .2) * .5 + .5, q = mix(c0, c1, Math.min(1, (1 - p[2]) * .28 + tn * .22 + sm(.5, 1, i / NA > .5 ? 2 - 2 * i / NA : 2 * i / NA) * .3)); row.push([p[0], p[1], -s, nx / l, ny / l, nz / l, i / NA * 6, (s + S0 % (k * 64)) / k, ...q]); } G.push(row); }
  const o = b.get('muc'); for (let j = 0; j < NS; j++) for (let i = 0; i < NA; i++) for (const q of [G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j][i], G[j + 1][i + 1], G[j + 1][i]]) { o.p.push(q[0], q[1], q[2]); o.n.push(q[3], q[4], q[5]); o.u.push(q[6], q[7]); o.c.push(q[8], q[9], q[10]); }
  b.f = fl; b.xmax = Math.min(9.5, W - 3.2); if (hit) b.grounds.push({ x0: -W, x1: W, s0: s0 + S0, s1: s1 + S0, f: (x, s) => fl(x, s - S0) + b.Y0, surf: 'muc' });
}
export function villi(b, s0, s1, n, c, { len = 1.5, hw = 11, bare = 3.2 } = {}) { // fingers in the lining, thin on the path
  const o = b.get('villi'), c0 = col(c[1]), c1 = col(c[0]), SD = 5; for (let i = 0; i < n; i++) {
    const s = rr(s0, s1), x = rr(-hw, hw), near = Math.abs(x - b.path(s)); const L = len * rr(.6, 1.15) * (near < bare ? .4 : 1), r = .24 * rr(.8, 1.3), y = b.f(x, s) - .15, z = -s, a0 = R() * 6, lx = -x * .025; const ring = [[0, 1], [.5, .95], [.85, .72], [1, 0]];
    for (let j = 0; j < 3; j++) for (let q = 0; q < SD; q++) { const A = a0 + q / SD * 6.2832, B = a0 + (q + 1) / SD * 6.2832, [t0, k0] = ring[j], [t1, k1] = ring[j + 1], v = (t, k, an) => [x + Math.cos(an) * r * k + lx * t * L, y + t * L, z + Math.sin(an) * r * k], vs = [[t0, k0, A], [t1, k1, A], [t1, k1, B], [t0, k0, A], [t1, k1, B], [t0, k0, B]]; for (const [t, k, an] of k1 ? vs : vs.slice(0, 3)) { o.p.push(...v(t, k, an)); o.n.push(Math.cos(an) * .7, .5 + t * .4, Math.sin(an) * .7); o.u.push(0, t); o.c.push(...mix(c0, c1, t)); } }
  }
}
const FOOD = () => pick([[PF.meatball, 2.6, 2.4, 2.4], [PF.pretzel, 2.8, 1, 2.3], [PF.broc, 2.4, 2.2, 2.5]]);
const food = (b, x, s) => { const [p, w, d, h] = FOOD(); b.brk(p, x, b.f(x, s) - .1, s, w, d, h, 'food', rr(-.4, .4)); };
export const foe = (b, p, x, s, mv, w = 2.4, h = 2.2) => { b.brk(p, x, b.f(x, s) - .1, s, w, 1.6, h, 'foe'); Object.assign(b.breaks[b.breaks.length - 1], { mv, x0: x, ph: R() * 6 }); };
const fat = (b, x, s) => b.brk(PF.fat, x, b.f(x, s) - .1, s, 3, 2.6, 2.8, 'fat', rr(0, 6));
export const tok = (b, k, x, s, y) => b.tok.push({ k, x, y: (y ?? b.f(x, s)) + 1.5, s });
export const onfloor = (b, pf, x, s, sc = 1, y = 0) => b.put(pf, x, b.f(x, s) + y, s, rr(0, 6), sc);
export const fishes = (b, s0, n) => b.fishline(s0, n, 2.4, s => b.f(b.path(s), s));
export function nutrients(b, right, s0, s1, gap, all = ['fe', 'fol', 'b12']) { // the right one sits off the path now and then, so you have to look
  const bad = all.filter(k => k !== right); for (let s = s0; s < s1; s += gap) { const p = b.path(s), m = p > 0 ? -1 : 1, on = R() < .5; tok(b, on ? right : pick(bad), p, s); tok(b, on ? pick(bad) : right, Math.max(-b.xmax, Math.min(b.xmax, p + m * rr(4.2, 5.6))), s + rr(-1, 1)); }
}
export const spot = (b, s) => { b.find = s; };

export function mouth(b) {
  b.begin(70, b.px, 4, 20); const c = COL.mouth; tube(b, 0, 70, { W: 15, H: 5, T: 9, amp: .3, per: 6, c, lump: .4, floor: (x, s) => .5 * Math.exp(-((Math.abs(x) - 5) ** 2) / 6) });
  for (let s = 4; s < 46; s += 3.1) for (const m of [-1, 1]) { b.add(PF.tooth, m * (12.2 - s * .02), 3.6, -s, m * 1.57, 1); b.add(PF.tooth, m * 12.2, 10.2, -s - 1.2, m * 1.57, .95); }
  b.add(PF.uvula, 0, 8.6, -54); scatter(b, 16, 58, 15, (x, s) => food(b, x, s), 1.6, 2, 8); fishes(b, 8, 9); b.doors.push({ s: 66, r: 5, amp: 2.4, name: 'UES' }); b.px = b.path(70); b.exitY = -2; b.seg = 'mouth';
}
export function eso(b) {
  const f = b.cs.find, L = 112; b.begin(L, b.px, 5, 20); const c = f === 'candida' ? ['#ff8d86', '#d04058'] : COL.eso; tube(b, 0, L, { W: 11.5, H: 6, T: 8, amp: .55, per: 3.6, c, flare: f === 'beak' ? s => 1 + .45 * sm(20, 60, s) : null }); b.xmax = 7.5;
  if (f === 'beak') { for (let s = 40; s < 100; s += 7.5) { const p = b.path(s); food(b, p + (p > 0 ? -4.6 : 4.6), s); } spot(b, 70); } else scatter(b, 14, 100, 13 - b.d * 5, (x, s) => food(b, x, s), 1.6, 3, 7);
  if (f === 'candida') { for (let s = 6; s < 104; s += 2.4) onfloor(b, PF.plaque, rr(-9, 9), s, rr(.8, 1.5)); spot(b, 30); }
  if (f === 'barrett') { for (let s = 58; s < 106; s += 3) onfloor(b, PF.salmon, rr(-8, 8), s, rr(.8, 1.3)); spot(b, 66); }
  b.wave = [16, 66]; fishes(b, 10, 8); fishes(b, 58, 8); b.doors.push({ s: 106, r: f === 'beak' ? 3.1 : 4.6, amp: f === 'beak' ? 0 : 3, name: 'LES' }); b.px = 0; b.exitY = -4; b.seg = 'eso';
}
export function stomach(b) {
  const f = b.cs.find, no = f === 'noif', gap = 25, n = 3, L0 = 26, L = L0 + n * gap + 72; b.begin(L, b.px, 5, 20); const c = no ? ['#f0c8bc', '#b98a86'] : COL.stomach, A = -.7; b.acidY = A; b.soft = 1; const e = L - 40;
  tube(b, 0, L, { W: 25, H: 11, T: 15, amp: no ? .2 : 2.2, per: 7, c, lump: 1.1, y0: -7, hit: 0 }); b.quad('gacid', [-26, A, 0], [26, A, 0], [26, A, -L], [-26, A, -L], [0, 0], [0, 0], [0, 0], [0, 0], [1, 1, 1]);
  const bank = (s0, s1) => { b.ground(-17, 17, s0, s1, (x, s) => .35 * Math.sin(s * .9) * Math.sin(x * .25) * 0 + .02 * x * x * .25, 'muc', 'muc', { nx: 14, ns: 8, tint: c[0] }); b.box('muc', 0, -8, s0 + .3, 34, 7.95, .6, { hit: 0, tint: c[1] }); b.box('muc', 0, -8, s1 - .3, 34, 7.95, .6, { hit: 0, tint: c[1] }); }; b.f = (x) => .005 * x * x; bank(0, 20); bank(e, L); b.xmax = 10;
  let x = Math.max(-4, Math.min(4, b.px)), s = L0 - 12; b.pad(x, 0, s, { s: L0 + 8, y: 0, H: 4.4, n: 4 }, 5.4); const isl = (x, s, k = 1) => { b.add(PF.island, x, 0, -s, R() * 6, k); b.solid(x, s, 9.8 * k, 9.8 * k, -2, 0, 'muc'); }, path = [[0, x], [L0, x]];
  tok(b, 'ppi', x + (x > 0 ? -5 : 5), 9, 0);
  for (let i = 0; i < n; i++) { const q = L0 + gap * i + 11, last = i === n - 1, nx = Math.max(-6.5, Math.min(6.5, x + (R() < .5 ? -1 : 1) * rr(2.4, 4 + b.d * 3))); isl(x, q); path.push([q, x]); if (!no && i === 1) tok(b, 'if', x, q - 2, 0); else b.fish.push([x, 1, q - 3], [x, 1, q - 1]);
    b.gey.push({ x: x + (x > 0 ? -8.5 : 8.5), s: q, ph: i * 2 }); if (i) b.gey.push({ x: (path[path.length - 2][1] + x) / 2 + pick([-3.4, 3.4]), s: q - gap / 2, ph: i * 2 + 1 });
    b.pad(x, 0, q + 2.2, { s: q + gap - 3, y: 0, H: 4.4, dx: nx - x, n: 4 }, 5.4); x = nx; }
  // stepping mounds: hop, hop, hop
  let q = L0 + n * gap + 11; isl(x, q); path.push([q, x]); tok(b, pick(['pge', 'nsaid']), x, q + 1, 0); for (; q + 14 < e - 4;) { q += 14.5; const nx = Math.max(-6.5, Math.min(6.5, x + pick([-1, 1]) * rr(0, 2.5))); isl(nx, q, .92); path.push([q, nx]); b.fish.push([(x + nx) / 2, 2.7, q - 7.2]); x = nx; }
  for (let i = 0; i < 2 + b.d * 2; i++) foe(b, PF.pylori, rr(-3, 3), e + 9 + i * 9, 5); if (f === 'ze') for (const m of [-1, 1]) for (let k = 0; k < 4; k++) b.gey.push({ x: m * rr(9, 13), s: 30 + k * 22, ph: k * 1.3 });
  if (no) spot(b, L0 + gap + 11); path.push([e, x], [L, 0]); b.path = s => { let i = 0; while (i < path.length - 2 && s > path[i + 1][0]) i++; const [a, u] = path[i], [d, v] = path[i + 1], t = Math.max(0, Math.min(1, (s - a) / (d - a || 1))); return u + (v - u) * t; };
  b.resp = e + 3; b.doors.push({ s: L - 4, r: 4.8, amp: 3, name: 'Pylorus' }); b.px = 0; b.exitY = -2; b.seg = 'stomach';
}
export function duo(b) {
  const f = b.cs.find, L = 104; b.begin(L, b.px, 5, 20); const c = COL.duo; tube(b, 0, L, { W: 11.5, H: 6, T: 8.5, amp: 1.3, per: 4.2, c }); b.xmax = 7.6; const p = b.path(34), m = p > 0 ? -1 : 1;
  if (f !== 'flat') villi(b, 3, L - 3, 620, c, {}); else spot(b, 26);
  if (f === 'ulcer' || f === 'ze') { for (const s of [16, 52, 78]) onfloor(b, PF.crater, b.path(s) + (b.path(s) > 0 ? -4 : 4), s, 1.2); if (f === 'ulcer') spot(b, 18); }
  b.add(PF.papilla, m * 9.2, 4, -38, -m * .9, 1.2); b.labels.push({ t: 'Ampulla of Vater', x: m * 7.6, y: 7.6, s: 38, w: 5, h: 1.3 }); for (let i = 0; i < 6; i++) b.geo('white', blob(.5 - i * .03, 1, .1), '#7d9a14', { pos: [m * (8 - i * .9), 3.4 - i * .55, -38 + i * .3] }); tok(b, 'bile', p + m * 1.5, 40);
  nutrients(b, 'fe', 10, 34, 11); for (let s = 52; s < 94; s += 13 - b.d * 3) { fat(b, b.path(s) + pick([-1.6, 1.6, 5, -5]), s); } nutrients(b, 'fe', 58, 98, 13); fishes(b, 20, 5); b.px = b.path(L); b.seg = 'duo';
}
export function jej(b) {
  const f = b.cs.find, L = 100; b.begin(L, b.px, 6, 20); const c = COL.jej; tube(b, 0, L, { W: 12.5, H: 6, T: 9, amp: 1.5, per: 4.2, c, floor: (x, s) => .55 * Math.max(0, Math.sin(s * Math.PI / 12.5)) ** 2 * Math.sin(Math.PI * Math.min(1, s / 6)) }); b.xmax = 8.5;
  villi(b, 3, L - 3, f === 'flat' ? 60 : 820, c, { len: 1.9 }); if (f === 'ze') { for (const s of [18, 40, 66]) onfloor(b, PF.crater, b.path(s) + (b.path(s) > 0 ? -4 : 4), s, 1.2); spot(b, 20); } if (f === 'whipple') { for (let s = 8; s < 94; s += 4) { const p = b.path(s); onfloor(b, PF.foam, p + pick([-1, 1]) * rr(3.2, 5.5), s, rr(.9, 1.5)); } spot(b, 24); }
  b.wave = [22]; nutrients(b, 'fol', 14, 92, 13); scatter(b, 20, 94, 17 - b.d * 6, (x, s) => R() < .5 ? fat(b, x, s) : food(b, x, s), 1.7, 3, 8); fishes(b, 46, 6); b.px = b.path(L); b.seg = 'jej';
}
export function ile(b) {
  const f = b.cs.find, L = 104; b.begin(L, b.px, 6, 20); const c = f === 'crohn' ? ['#f79a9c', '#a83a5c'] : COL.ile; tube(b, 0, L, { W: 12, H: 6, T: 8.5, amp: .8, per: 6.5, c }); b.xmax = 8;
  villi(b, 3, f === 'crohn' ? 44 : L - 5, 430, c, { len: 1.15 }); for (const s of [12, 34, 58, 82]) onfloor(b, PF.peyer, b.path(s) + pick([-5, 5]), s, 1.2);
  if (f === 'crohn') { for (const [a, z] of [[46, 60], [76, 94]]) for (let s = a; s < z; s += 5.4) for (const x of [-7.4, -1.8, 3.8]) { b.put(PF.cobble, x, b.f(x, s) - .35, s, 0, 1); } spot(b, 52); }
  if (f === 'meckel') { b.add(PF.pouch, 10.4, 5, -54, -1.2, 2); b.add(PF.pouch, -10.4, 5, -54, 1.2, 1.2); b.labels.push({ t: 'Side pouch', x: 8.4, y: 9.2, s: 54, w: 4, h: 1.2 }); onfloor(b, PF.crater, 5, 56, .8); spot(b, 46); }
  nutrients(b, 'b12', 14, 96, 13); scatter(b, 18, 92, 16 - b.d * 6, (x, s) => food(b, x, s), 1.7, 3, 7); for (const s of [42, 72]) foe(b, PF.diff, 0, s, 5, 1.7, 2.8); fishes(b, 60, 6); b.doors.push({ s: 100, r: 4.6, amp: 3.4, name: 'Ileocecal valve' }); b.px = 0; b.exitY = -2; b.seg = 'ile';
}
export function colon(b) {
  const f = b.cs.find, uc = f === 'uc', L = 150; b.begin(L, b.px, 7, 22); const c = uc ? ['#ff6a5a', '#a3122a'] : COL.colon, hump = (x, s) => uc ? 0 : 1.05 * Math.max(0, Math.sin(s * Math.PI / 16 - .6)) ** 3 * Math.min(1, s / 12) * Math.min(1, (L - s) / 12);
  tube(b, 0, L, { W: 16, H: 7.5, T: 11, amp: uc ? .15 : 3, per: 11, c, lump: uc ? .15 : .6, floor: hump }); b.xmax = 10; if (!uc) for (const a of [-1, 0, 1]) { const o = b.path; b.path = o; for (let s = 0; s < L; s += 2) b.box('muc', a * 9.4, a ? b.f(9.4, s) - .1 : 17.6, s + 1, .9, .22, 2.05, { hit: 0, tint: '#ffe0c4' }); }
  if (uc) { for (let s = 6; s < L - 6; s += 5) onfloor(b, PF.crater, b.path(s) + pick([-1, 1]) * rr(3, 7), s, rr(.5, .9)); spot(b, 30); }
  if (f === 'cdiff') { for (let s = 6; s < L - 6; s += 2.6) onfloor(b, PF.pseudo, rr(-11, 11), s, rr(.9, 1.6)); for (let s = 30; s < L - 14; s += 16) foe(b, PF.diff, 0, s, 6.5, 1.7, 2.8); spot(b, 28); }
  if (f === 'mass') { const x = b.path(38) > 0 ? -7 : 7; b.put(PF.mass, x, b.f(x, 38) - .4, 38, 0, 1.25, [7.5, 7, 4.5]); b.labels.push({ t: 'Ascending colon', x, y: 9, s: 38, w: 5, h: 1.3 }); spot(b, 34); }
  if (f === 'pouch') { for (let s = 88; s < L - 8; s += 6) for (const m of [-1, 1]) b.add(PF.pouch, m * 13.6, rr(5, 8), -s, -m * 1.25, rr(.9, 1.3)); b.labels.push({ t: 'Sigmoid colon', x: -8, y: 11, s: 96, w: 5, h: 1.3 }); spot(b, 98); }
  const p = b.path(56); b.pad(p, b.f(p, 56), 56, { s: 88, y: b.f(p, 88), H: 6, n: 7 }, 5.4); const o = b.path; b.path = s => s > 48 && s < 88 ? p : o(s);
  scatter(b, 14, 48, 11, (x, s) => R() < .6 ? b.brk(PF.corn, x, b.f(x, s) - .1, s, 1.9, 1.3, 2, 'corn', rr(0, 6)) : b.brk(PF.polyp, x, b.f(x, s) - .1, s, 1.6, 1.6, 2.2, 'polyp'), 1.4, 3, 9);
  scatter(b, 92, L - 10, 10 - b.d * 3, (x, s) => R() < .45 ? b.brk(PF.poop, x, b.f(x, s) - .1, s, 2.4, 2, 2.4, 'food') : R() < .5 ? b.brk(PF.corn, x, b.f(x, s) - .1, s, 1.9, 1.3, 2, 'corn', rr(0, 6)) : b.brk(PF.polyp, x, b.f(x, s) - .1, s, 1.6, 1.6, 2.2, 'polyp'), 1.6, 3, 9);
  for (const s of [30, 112]) b.brk(PF.gas, o(s), b.f(o(s), s), s, 3, 2.4, 2.4, 'gas'); fishes(b, 16, 5); fishes(b, 94, 9); b.px = 0; b.exitY = -1.5; b.seg = 'colon'; b.doors.push({ s: L - 3, r: 5.4, amp: 0, name: 'Rectum' });
}
export function toilets(b) { // three toilets, three diagnoses
  const L = 122, X = 9, s0 = 0; b.begin(L, 0, 0, 40); b.path = () => 0; b.ground(-15, 15, s0, L, () => 0, 'tile', 'tile', { ns: 6, tint: '#efeae0' }); const c = L / 2;
  for (const m of [-1, 1]) { b.box('plaster', m * 15.5, 0, c, 1, 17, L, { hit: 0, tint: '#e8e2d0' }); b.box('tile', m * 14.9, 0, c, .4, 4, L, { hit: 0 }); } b.box('plaster', 0, 0, L, 31, 17, 1, { hit: 0, tint: '#d6e6ea' }); b.quad('plaster', [-15, 17, 0], [-15, 17, -L], [15, 17, -L], [15, 17, 0], [0, 0], [0, 9], [3, 9], [3, 0], [1, .95, .88]); for (let s = 8; s < L; s += 16) b.box('lampy', 0, 16.6, s, 8, .25, 1, { hit: 0 });
  b.choice = { type: 'dx', s: L - 14, xs: [-X, 0, X], opts: b.opts }; b.opts.forEach((o, i) => { const x = (i - 1) * X; b.put(PF.toilet, x, 0, L - 10, 0, .86); b.labels.push({ t: o, x, y: 11.6, s: L - 12.2, w: 8.4, h: 3.2, big: 1, i }, { t: o, x, y: .12, s: L - 50, w: 7.6, h: 7.6, big: 1, i, flat: 1 }); b.pad(x, 0, L - 28, { s: L - 10.5, y: 2.6, H: 4.2, n: 4 }, 6.4); });
  for (const x of [-X / 2, X / 2]) for (let s = L - 52; s < L - 8; s += 4) b.box('white', x, 0, s, .3, .7, 3.6, { hit: 0, tint: '#7fc3d8' }); for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) b.fish.push([(i - 1) * X, .9, L - 48 + k * 3]); b.boss = 1; b.warp = L - 13; b.xmax = X + 1; b.seg = null;
}
export function rxpipe(b) { // three pills in the pipe: pick the treatment
  b.long = 1; pipe(b); const s = 126, f = x => 6.6 - Math.sqrt(43.56 - x * x); b.choice = { type: 'rx', s, xs: [-4.7, 0, 4.7], opts: b.opts }; b.opts.forEach((o, i) => { const x = (i - 1) * 4.7; b.labels.push({ t: o, x: (i - 1) * 5.1, y: f(x) + (i === 1 ? 4.7 : 4.4), s, w: 4.7, h: 1.9, big: 1, i }); b.labels.push({ pill: i, x, y: f(x) + 1.7, s }); });
}
export const GUT = {
  id: 'gut', name: 'Gut Run', short: 'Gut Run', wall: 'muc', fog: '#571d29', near: 34, far: 185, sunC: '#ffe6d6', sunI: 1.9, hemi: ['#ffd9d6', '#b86a72', 1.5], sunD: [.25, .9, .35], top: '#3a0f1b',
  floor(b, a, z) { tube(b, a, z, { W: 15, H: 5, T: 9, amp: .3, per: 6, c: COL.mouth, lump: .4 }); }, sides() {}, ledge() {}, chunks: { mouth, eso, stomach, duo, jej, ile, colon, toilets }, order: ['mouth', 'eso', 'stomach', 'duo', 'jej', 'ile', 'colon', 'toilets'],
};
import { CASES, SEG, ABSORB, WHERE } from './cases.js';
GUT.organ = { cases: CASES, seg: SEG, absorb: ABSORB, where: WHERE, need: { ile: ['if', 'No intrinsic factor, no B12!'] }, rx: rxpipe, title: 'Gut Run', end: 'Three toilets. Pick the diagnosis!' };
// pick-ups: label, colour. Rules for each are in game.js (grab).
export const TOK = {
  fe: ['Iron', '#c9562a'], fol: ['Folate', '#2f9a45'], b12: ['B12', '#d6264f'], if: ['IF', '#2f7fe0'], ppi: ['PPI', '#8a45d6'], pge: ['Mucus', '#17a8a0'], nsaid: ['NSAID', '#23262e'], bile: ['Bile', '#8a9a10'],
  glu: ['Glucose', '#e08a1c'], h2o: ['Water', '#2f8fe8'], nkcc: ['NaK2Cl', '#7a56c8'], ca: ['Ca²⁺', '#6d7480'], adh: ['ADH', '#1f7fe0'], hyd: ['Fluids', '#17a8c8'],
};
