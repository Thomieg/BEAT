// Gut Run: the ride from mouth to toilet. Each function builds one organ segment; b.cs is the patient (cases.js),
// and b.cs.find decides what looks wrong on the way.
import * as THREE from './three.module.min.js';
import { PF, Bag, blob, bx, cy } from './build.js';
import { R, rr, pick, SCALE } from './tex.js';
import { CASES, SEG } from './cases.js';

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
  g = PF.pouch = new Bag(); g.geo('muc', new THREE.TorusGeometry(1.5, .4, 10, 22), '#ffb09a', { pos: [0, .1, 0], rot: [1.5708, 0, 0] }).geo(w, new THREE.CircleGeometry(1.45, 22), '#2a0710', { pos: [0, .14, 0], rot: [-1.5708, 0, 0] }).geo(w, blob(.5, 1, .1, .5), '#6b4020', { pos: [.2, .2, .3] });
  g = PF.cobble = new Bag(); for (let i = 0; i < 9; i++) g.geo('muc', blob(1, 1, .1, .5), i % 2 ? '#e87a78' : '#d85a62', { pos: [(i % 3 - 1) * 1.9 + rr(-.2, .2), .1, (Math.floor(i / 3) - 1) * 1.9], shade: lit });
  g = PF.peyer = new Bag(); for (let i = 0; i < 7; i++) g.geo('muc', blob(.7, 1, .05, .45), '#e9c4f2', { pos: [Math.cos(i * 2.4) * (i ? 1.2 : 0), .08, Math.sin(i * 2.4) * (i ? 1.2 : 0)], shade: lit });
  g = PF.island = new Bag(); g.geo('muc', blob(6.4, 3, .035, .34), '#ff9a86', { pos: [0, -2.1, 0], shade: (v, n) => (.55 + .45 * Math.max(0, n)) }).geo('muc', new THREE.CylinderGeometry(5.3, 6, .5, 28), '#ffae98', { pos: [0, -.25, 0] });
  g = PF.cell = new Bag(); g.geo(w, new THREE.CylinderGeometry(.8, 1.5, 1.6, 16), '#ff6f86', { pos: [0, -.1, 0], shade: lit }).geo(w, new THREE.TorusGeometry(.8, .24, 8, 18), '#ffd0c4', { pos: [0, .7, 0], rot: [1.5708, 0, 0] }).geo(w, new THREE.CircleGeometry(.72, 16), '#2f7a10', { pos: [0, .74, 0], rot: [-1.5708, 0, 0] });
  g = PF.papilla = new Bag(); g.geo('muc', blob(1.9, 2, .04, 1), '#ffc9a0', { shade: lit }).geo(w, new THREE.CircleGeometry(.7, 18), '#3f5a10', { pos: [0, 0, 1.92] }).geo(w, new THREE.TorusGeometry(.75, .25, 8, 18), '#ff9a80', { pos: [0, 0, 1.85] });
  g = PF.gas = new Bag(); for (let i = 0; i < 9; i++) g.geo(w, blob(rr(.7, 1.2), 1, .05), i % 2 ? '#b9d66a' : '#d2e88c', { pos: [rr(-1.4, 1.4), .7 + rr(0, .9), rr(-1.2, 1.2)], shade: lit });
}

// ---- the stomach cave (flat floor, so not a round tube) ----
function cave(b, s0, s1, { W = 13, H = 6, T = 9, amp = .9, per = 5, c, lump = .25, y0 = 0, hit = 1, floor, flare, rise } = {}) {
  const [c0, c1] = c.map(col), NA = 44, NS = Math.ceil((s1 - s0) / 1.25), k = SCALE.muc, S0 = b.S0;
  const base = x => H * (1 - Math.sqrt(Math.max(0, 1 - (x / W) ** 2))), up = s => rise ? rise(Math.max(0, Math.min(s1, s))) : 0, fl = (x, s) => up(s) + y0 + base(x) + (floor ? floor(x, s) : 0);
  const ridge = s => Math.pow(Math.abs(Math.sin(Math.PI * (s + S0) / per)), 8);
  const pt = (i, s) => { const a = -Math.PI / 2 + i / NA * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), w = sm(.12, .6, sn + 1), f = flare ? flare(s) : 1, r = (amp * ridge(s) + lump * (Math.sin(a * 5 + (s + S0) * .31) + Math.sin(a * 3 - (s + S0) * .47))) * w; const x = cs * (W * f - r), y = sn < 0 ? H * (1 + sn) + (floor ? floor(cs * W, s) * (1 - w) : 0) : H + sn * (T * f - r); return [x, y + y0 + up(s), ridge(s) * w]; };
  const G = []; for (let j = 0; j <= NS; j++) { const s = s0 + (s1 - s0) * j / NS, row = []; for (let i = 0; i <= NA; i++) { const p = pt(i, s), a = pt(i + .5, s), d = pt(i - .5, s), u = pt(i, s + .3), v = pt(i, s - .3); const tx = a[0] - d[0], ty = a[1] - d[1], sx = u[0] - v[0], sy = u[1] - v[1], sz = -.6; let nx = ty * sz, ny = -tx * sz, nz = tx * sy - ty * sx; if (nx * -p[0] + ny * (y0 + up(s) + H * .8 - p[1]) < 0) { nx = -nx; ny = -ny; nz = -nz; } const l = Math.hypot(nx, ny, nz) || 1, tn = Math.sin(i * 1.7 + (s + S0) * .2) * .5 + .5, q = mix(c0, c1, Math.min(1, (1 - p[2]) * .28 + tn * .22 + sm(.5, 1, i / NA > .5 ? 2 - 2 * i / NA : 2 * i / NA) * .3)); row.push([p[0], p[1], -s, nx / l, ny / l, nz / l, i / NA * 6, (s + S0 % (k * 64)) / k, ...q]); } G.push(row); }
  const o = b.get('muc'); for (let j = 0; j < NS; j++) for (let i = 0; i < NA; i++) for (const q of [G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j][i], G[j + 1][i + 1], G[j + 1][i]]) { o.p.push(q[0], q[1], q[2]); o.n.push(q[3], q[4], q[5]); o.u.push(q[6], q[7]); o.c.push(q[8], q[9], q[10]); }
  b.f = fl; b.xmax = Math.min(9.5, W - 3.2); if (hit) b.grounds.push({ x0: -W, x1: W, s0: s0 + S0, s1: s1 + S0, f: (x, s) => fl(x, s - S0) + b.Y0, surf: 'muc' });
}

// ---- round tubes ----
// Everything in a tube is laid out flat: x = metres around the wall, y = height off the wall. game.js rolls it up.
export const RAD = 9, CIRC = 2 * Math.PI * RAD;
export const off = (a, b) => { const d = a - b; return d - CIRC * Math.round(d / CIRC); }; // shortest way round
export function tube(b, L, { c, amp = .4, per = 5, lump = .22, up = null, bump = null, rings = [], mat = 'muc', surf = 'muc', shade } = {}) {
  const [c0, c1] = c.map(col), S0 = b.S0, NX = 60, NS = Math.ceil(L / 1.15), ku = Math.round(CIRC / SCALE[mat]), kv = SCALE[mat]; b.round = 1; b.up = up || (() => 0); b.xmax = 1e9;
  const ridge = s => Math.pow(Math.abs(Math.sin(Math.PI * (s + S0) / per)), 8), ringAt = s => rings.reduce((m, r) => Math.max(m, Math.exp(-(((s - r.s) / (r.w || 1.7)) ** 2)) * r.h), 0);
  const deck = (x, s) => win(s) * (bump ? bump(x, s) : 0) + ringAt(s), win = s => Math.max(0, Math.min(1, s / 6, (L - s) / 6)), h = (x, s) => win(s) * (lump * (Math.sin(x / RAD * 5 + (s + S0) * .31) + Math.sin(x / RAD * 3 - (s + S0) * .23)) * .5 * .5 + (amp ? .09 + .12 * Math.min(1, amp) : 0) * ridge(s)) + deck(x, s);
  b.f = (x, s) => b.up(s) + deck(x, s) + (amp ? .16 : 0); const skin = (x, s) => b.up(s) + h(x, s); const o = b.get(mat), G = [];
  for (let j = 0; j <= NS; j++) { const s = L * j / NS, row = [], rg = Math.min(1, ringAt(s) * 1.2), rd = ridge(s) * win(s); for (let i = 0; i <= NX; i++) { const x = CIRC * (i / NX - .5), y = skin(x, s), e = .2, a = (h(x + e, s) - h(x - e, s)) / (2 * e), d = (skin(x, s + e) - skin(x, s - e)) / (2 * e), l = Math.hypot(a, 1, d), t = Math.sin(x / RAD * 4 + (s + S0) * .2) * .5 + .5; let q = mix(c0, c1, Math.min(1, (1 - rd) * .3 + t * .28 + rg * .7)); if (shade) q = q.map(v => v * shade(x, s)); row.push([x, y, -s, -a / l, 1 / l, d / l, (i / NX) * ku, (s + S0 % (kv * 64)) / kv, ...q]); } G.push(row); }
  for (let j = 0; j < NS; j++) for (let i = 0; i < NX; i++) for (const q of [G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j][i], G[j + 1][i + 1], G[j + 1][i]]) { o.p.push(q[0], q[1], q[2]); o.n.push(q[3], q[4], q[5]); o.u.push(q[6], q[7]); o.c.push(q[8], q[9], q[10]); }
  b.grounds.push({ x0: -1e9, x1: 1e9, s0: S0, s1: S0 + L, f: (x, s) => b.f(x, s - S0) + b.Y0, surf }); b.exitY = b.up(L);
}
export function route(b, L, wild = 1, home = 0) { // the easy way through: drifts, half rolls and full spirals
  b.len = L; const pts = [[0, b.px]]; let s = 0, x = b.px; while (s < L - 34) { const k = R(), d = k < .3 ? rr(3, 7) : k < .72 ? CIRC * rr(.28, .45) : CIRC * rr(.7, 1), st = Math.max(16, d * 1.05); x += (R() < .5 ? -1 : 1) * d * wild; s += st + rr(2, 8); if (s < L - 20) pts.push([s, x]); } const last = pts[pts.length - 1][1]; pts.push([L, home ? CIRC * Math.round(last / CIRC) : last]); pts.push([L + 1, pts[pts.length - 1][1]]);
  b.path = s => { let i = 0; while (i < pts.length - 2 && s > pts[i + 1][0]) i++; const [a, u] = pts[i], [d, v] = pts[i + 1], t = Math.max(0, Math.min(1, (s - a) / (d - a || 1))); return u + (v - u) * t * t * (3 - 2 * t); }; b.px = home ? 0 : b.path(L);
}
export const T = (b, L, o = {}) => { b.begin(L, b.px, 0, 40); route(b, L, o.wild ?? 1, o.home); tube(b, L, o); };
const free = (b, x, s, w = 3.9) => Math.abs(off(x, b.path(s))) > w;
export function around(b, s0, s1, gap, n, put, w = 3.9) { // things all the way round the wall, never on the easy path
  for (let s = s0; s < s1; s += gap) { const a = R() * CIRC; for (let i = 0; i < n; i++) { const x = a + CIRC * (i + rr(-.2, .2)) / n, q = s + rr(-gap, gap) * .3; if (free(b, x, q, w)) put(x, q); } }
}
export function hurdles(b, s0, s1, gap, put) { // sometimes loose, sometimes a wall that makes you roll
  gap *= 1 - b.d * .3; for (let s = s0; s < s1; s += gap * rr(.85, 1.2)) { const p = b.path(s); if (R() < .4) { const m = R() < .5 ? -1 : 1; for (let i = 0; i < 4; i++) put(p + m * (4.8 + i * 3.4), s); } else { const n = 3 + Math.round(b.d * 2), a = R() * CIRC; for (let i = 0; i < n; i++) { const x = a + CIRC * i / n; if (free(b, x, s, 4.3)) put(x, s); } } }
}
export const fishes = (b, s0, n) => b.fishline(s0, n, 2.4, s => b.f(b.path(s), s));
export const flat = (b, pf, x, s, sc = 1, y = .02) => b.add(pf, off(x, 0), b.f(x, s) + y, -s, rr(0, 6), sc); // painted on the wall
export const thing = (b, pf, x, s, w, h, kind, sc = 1, ry = rr(0, 6)) => b.brk(pf, off(x, 0), b.f(x, s) - .1, s, w * sc, 1.6 * sc, h * sc, kind, ry, sc);
export const soft = (b, pf, x, s, w, h, sc = 1) => thing(b, pf, x, s, w, h, 'les', sc);
export const foe = (b, p, x, s, mv, w = 2.4, h = 2.2) => { thing(b, p, x, s, w, h, 'foe', 1, 0); Object.assign(b.breaks[b.breaks.length - 1], { mv, x0: off(x, 0), ph: R() * 6 }); };
export const found = (b, s) => { b.find = s; if (b.cs) b.labels.push({ t: b.cs.seen, x: 0, y: RAD + 1.6, s: s + 28, w: 9, h: 2, call: 1 }); };
const FOOD = [['meatball', 2.6, 2.4], ['pretzel', 2.8, 2.3], ['broc', 2.4, 2.5]], food = (b, x, s) => { const [p, w, h] = pick(FOOD); thing(b, PF[p], x, s, w, h, 'food', 1, rr(-.4, .4)); };
export function villi(b, s0, s1, n, c, { len = 1.5, bare = 2.6 } = {}) { // fingers in the lining, all the way round
  const o = b.get('villi'), c0 = col(c[1]), c1 = col(c[0]), SD = 4, ring = [[0, 1], [.6, .92], [1, 0]]; for (let i = 0; i < n; i++) {
    const s = rr(s0, s1), x = rr(-CIRC / 2, CIRC / 2), L = len * rr(.6, 1.15) * (free(b, x, s, bare) ? 1 : .4), r = .27 * rr(.8, 1.3), y = b.f(x, s) - .15, z = -s, a0 = R() * 6;
    for (let j = 0; j < 2; j++) for (let q = 0; q < SD; q++) { const A = a0 + q / SD * 6.2832, B = a0 + (q + 1) / SD * 6.2832, [t0, k0] = ring[j], [t1, k1] = ring[j + 1], vs = [[t0, k0, A], [t1, k1, A], [t1, k1, B], [t0, k0, A], [t1, k1, B], [t0, k0, B]]; for (const [t, k, an] of k1 ? vs : [vs[0], vs[1], vs[5]]) { o.p.push(x + Math.cos(an) * r * k, y + t * L, z + Math.sin(an) * r * k); o.n.push(Math.cos(an) * .35, .9, Math.sin(an) * .35); o.u.push(0, t); o.c.push(...mix(c0, c1, t)); } }
  }
}
export function portal(b, s, c = ['#f0607a', '#a82848']) { // a wall with a round hole, where an open room meets a tube
  const g = b.get && new Bag(), q = new THREE.Shape(); q.absarc(0, 0, 34, 0, 6.2832); const h = new THREE.Path(); h.absarc(0, 0, RAD + .1, 0, 6.2832, true); q.holes.push(h); g.geo('muc', new THREE.ShapeGeometry(q, 48), c[1], { uv: .1, shade: v => Math.max(.4, 1.15 - Math.hypot(v.x, v.y) * .025) }); for (let i = 0; i < 2; i++) g.geo('muc', new THREE.TorusGeometry(RAD + 1 + i * 1.8, 1.05, 12, 48), i ? c[1] : c[0], { pos: [0, 0, .4] }); b.add(g, 0, RAD, -s);
}

// ---- mouth to rectum ----
export function mouth(b) {
  const L = 104; T(b, L, { c: COL.mouth, amp: .2, per: 6, lump: .5, wild: .8, rings: [{ s: 98, h: 1.5 }] }); for (let s = 5; s < 62; s += 2.4) for (const m of [-1, 1]) for (const k of [.17, .33]) b.add(PF.tooth, m * CIRC * k, .5, -s, 0, .7); // two rows of teeth each side
  hurdles(b, 62, 92, 15, (x, s) => food(b, x, s)); fishes(b, 14, 14); fishes(b, 66, 10); b.seg = 'mouth';
}
export function eso(b) {
  const f = b.cs.find, L = 124, beak = f === 'beak'; T(b, L, { c: f === 'candida' ? ['#ff8d86', '#d04058'] : COL.eso, amp: .5, per: 3.6, home: 1, bump: beak ? (x, s) => 3.7 * sm(62, 102, s) : null, rings: beak ? [] : [{ s: 118, h: 1.6 }] });
  if (beak) found(b, 44); if (f === 'candida') { around(b, 6, 116, 5, 7, (x, s) => flat(b, PF.plaque, x, s, rr(1, 1.7)), 0); found(b, 24); } if (f === 'barrett') { around(b, 54, 118, 5, 7, (x, s) => flat(b, PF.salmon, x, s, rr(1, 1.5)), 0); found(b, 44); }
  hurdles(b, 26, beak ? 60 : 92, 17, (x, s) => food(b, x, s)); fishes(b, 8, 16); fishes(b, 56, 16); b.wave = [30]; b.seg = 'eso';
}
export function stomach(b) { // the one open room: hop from island to island over the acid
  const f = b.cs.find, no = f === 'noif', gap = 25, n = 2, L0 = 30, L = L0 + n * gap + 74; b.begin(L, 0, 5, 20); const c = no ? ['#f0c8bc', '#b98a86'] : COL.stomach, A = -.7, e = L - 40; b.acidY = A; b.soft = 1; b.xmax = 10;
  cave(b, 0, L, { W: 25, H: 11, T: 15, amp: no ? .2 : 2.2, per: 7, c, lump: 1.1, y0: -7, hit: 0 }); b.quad('gacid', [-26, A, 0], [26, A, 0], [26, A, -L], [-26, A, -L], [0, 0], [0, 0], [0, 0], [0, 0], [1, 1, 1]);
  b.f = x => .005 * x * x; for (const [s0, s1] of [[0, 24], [e, L]]) { b.ground(-17, 17, s0, s1, b.f, 'muc', 'muc', { nx: 14, ns: 8, tint: c[0] }); b.box('muc', 0, -8, s0 + .3, 34, 7.95, .6, { hit: 0, tint: c[1] }); b.box('muc', 0, -8, s1 - .3, 34, 7.95, .6, { hit: 0, tint: c[1] }); }
  let x = 0, q; const isl = (x, s, k = 1) => { b.add(PF.island, x, 0, -s, R() * 6, k); b.solid(x, s, 9.8 * k, 9.8 * k, -2, 0, 'muc'); }, path = [[0, 0], [L0, 0]]; b.pad(0, 0, L0 - 9, { s: L0 + 8, y: 0, H: 4.4, n: 4 }, 5.6);
  for (let i = 0; i < n; i++) { q = L0 + gap * i + 11; const nx = Math.max(-6, Math.min(6, x + (R() < .5 ? -1 : 1) * rr(2, 3.6 + b.d * 3))); isl(x, q); path.push([q, x]); b.fish.push([x, 1, q - 3], [x, 1, q - 1]); b.pad(x, 0, q + 2.2, { s: q + gap - 3, y: 0, H: 4.4, dx: nx - x, n: 4 }, 5.6); x = nx; }
  q = L0 + n * gap + 11; isl(x, q); path.push([q, x]); for (; q + 14 < e - 4;) { q += 14.5; const nx = Math.max(-6, Math.min(6, x + pick([-1, 1]) * rr(0, 2.2))); isl(nx, q, .95); path.push([q, nx]); b.fish.push([(x + nx) / 2, 2.7, q - 7.2]); x = nx; }
  if (no) { b.find = 20; b.labels.push({ t: b.cs.seen, x: 0, y: 11, s: 62, w: 9, h: 2, call: 1 }); } else foe(b, PF.pylori, 0, e + 13, 4); path.push([e, x], [e + 14, x], [L, 0]);
  b.path = s => { let i = 0; while (i < path.length - 2 && s > path[i + 1][0]) i++; const [a, u] = path[i], [d, v] = path[i + 1], t = Math.max(0, Math.min(1, (s - a) / (d - a || 1))); return u + (v - u) * t; }; b.resp = e + 3; portal(b, L - .2); b.px = 0; b.exitY = 0; b.seg = 'stomach';
}
export function duo(b) {
  const f = b.cs.find, L = 118; T(b, L, { c: COL.duo, amp: 1.1, per: 4.2 }); if (f !== 'flat') villi(b, 3, L - 3, 900, COL.duo); else found(b, 22);
  if (f === 'ulcer' || f === 'ze') around(b, 12, 110, 16, 3, (x, s) => flat(b, PF.crater, x, s, 1.4), 2.5); if (f === 'ulcer') found(b, 16); hurdles(b, 30, 112, 17, (x, s) => food(b, x, s)); fishes(b, 10, 18); fishes(b, 70, 16); b.seg = 'duo';
}
export function jej(b) {
  const f = b.cs.find, L = 116; T(b, L, { c: COL.jej, amp: 1.3, per: 4.2}); villi(b, 3, L - 3, f === 'flat' ? 60 : 1100, COL.jej, { len: 1.8 });
  if (f === 'ze') { around(b, 12, 110, 16, 3, (x, s) => flat(b, PF.crater, x, s, 1.4), 2.5); found(b, 16); } if (f === 'whipple') { around(b, 8, 112, 9, 3, (x, s) => soft(b, PF.foam, x, s, 2.2, 1.8, rr(1, 1.5))); found(b, 16); }
  hurdles(b, 22, 110, 18, (x, s) => food(b, x, s)); fishes(b, 8, 18); fishes(b, 62, 18); b.seg = 'jej';
}
export function ile(b) {
  const f = b.cs.find, L = 116, cr = f === 'crohn', patch = s => cr ? sm(38, 44, s) * sm(64, 58, s) + sm(82, 88, s) * sm(108, 102, s) : 0; T(b, L, { c: cr ? ['#f79a9c', '#a83a5c'] : COL.ile, amp: .7, per: 6.5, bump: (x, s) => patch(s) * .8 * Math.abs(Math.sin(x / RAD * 9) * Math.sin(s * 1.15)), rings: [{ s: 110, h: 1.6 }] });
  if (cr) { villi(b, 3, 38, 260, COL.ile, { len: 1.1 }); villi(b, 64, 82, 130, COL.ile, { len: 1.1 }); around(b, 44, 104, 9, 4, (x, s) => patch(s) > .5 && flat(b, PF.crater, x, s, .8), 0); found(b, 26); } else villi(b, 3, L - 6, 620, COL.ile, { len: 1.1 }); if (f === 'meckel') { flat(b, PF.pouch, b.path(52) + 5, 52, 2.4); flat(b, PF.crater, b.path(58) + 6, 58, 1); found(b, 28); }
  around(b, 10, 108, 24, 2, (x, s) => flat(b, PF.peyer, x, s, 1.2), 0); hurdles(b, 20, 100, 19, (x, s) => food(b, x, s)); if (f !== 'cdiff') fishes(b, 34, 18); fishes(b, 84, 8); b.seg = 'ile';
}
export function colon(b) {
  const f = b.cs.find, uc = f === 'uc', L = 176, c = uc ? ['#ff6a5a', '#a3122a'] : COL.colon; T(b, L, { c, amp: uc ? 0 : .3, per: 11, lump: uc ? .1 : .3, home: 1, bump: uc ? null : (x, s) => 1 * Math.max(0, Math.sin(s * Math.PI / 11 - .6)) ** 3, rings: [{ s: L - 6, h: 1.3 }] });
  if (!uc) for (const k of [0, 1 / 3, 2 / 3]) for (let s = 1; s < L; s += 1) b.box('muc', off(CIRC * k + 4, 0), b.f(CIRC * k + 4, s) - .12, s, .9, .2, 1.05, { hit: 0, tint: '#ffe0c4' }); // the three taeniae
  if (uc) { around(b, 6, L - 8, 7, 5, (x, s) => flat(b, PF.crater, x, s, rr(.6, 1)), 0); found(b, 20); } if (f === 'cdiff') { around(b, 6, L - 6, 5, 6, (x, s) => flat(b, PF.pseudo, x, s, rr(1.1, 1.8)), 0); for (let s = 44; s < L - 40; s += 22) foe(b, PF.diff, b.path(s) + 8, s, 5, 1.7, 2.8); found(b, 20); }
  if (f === 'mass') { const s = 52; thing(b, PF.mass, b.path(s) + 8, s, 6, 5, 'food', 1.25); found(b, 24); } if (f === 'pouch') { around(b, 84, L - 14, 7, 4, (x, s) => flat(b, PF.pouch, x, s, rr(1, 1.4)), 0); found(b, 74); }
  around(b, 24, 80, 13, 2, (x, s) => R() < .6 ? thing(b, PF.corn, x, s, 1.9, 2, 'corn') : thing(b, PF.polyp, x, s, 1.6, 2.2, 'polyp'), 0); hurdles(b, 34, L - 44, 18, (x, s) => R() < .5 ? thing(b, PF.poop, x, s, 2.4, 2.4, 'food', 1, 0) : food(b, x, s)); for (const s of [38, 104]) b.brk(PF.gas, off(b.path(s), 0), b.f(b.path(s), s), s, 3, 2.4, 2.4, 'gas'); fishes(b, 8, 12); fishes(b, 58, 18); fishes(b, 118, 16); b.seg = 'colon';
}
export function toilets(b) { // three toilets, three diagnoses
  const L = 122, X = 9, s0 = 0; b.begin(L, 0, 0, 40); b.path = () => 0; b.ground(-15, 15, s0, L, () => 0, 'tile', 'tile', { ns: 6, tint: '#efeae0' }); const c = L / 2;
  for (const m of [-1, 1]) { b.box('plaster', m * 15.5, 0, c, 1, 17, L, { hit: 0, tint: '#e8e2d0' }); b.box('tile', m * 14.9, 0, c, .4, 4, L, { hit: 0 }); } b.box('plaster', 0, 0, L, 31, 17, 1, { hit: 0, tint: '#d6e6ea' }); b.quad('plaster', [-15, 17, 0], [-15, 17, -L], [15, 17, -L], [15, 17, 0], [0, 0], [0, 9], [3, 9], [3, 0], [1, .95, .88]); for (let s = 8; s < L; s += 16) b.box('lampy', 0, 16.6, s, 8, .25, 1, { hit: 0 });
  b.choice = { type: 'dx', s: L - 14, xs: [-X, 0, X], opts: b.opts }; b.opts.forEach((o, i) => { const x = (i - 1) * X; b.put(PF.toilet, x, 0, L - 10, 0, .86); b.labels.push({ t: o, x, y: 11.6, s: L - 12.2, w: 8.4, h: 3.2, big: 1, i }, { t: o, x, y: .12, s: L - 50, w: 7.6, h: 7.6, big: 1, i, flat: 1 }); b.pad(x, 0, L - 28, { s: L - 10.5, y: 2.6, H: 4.2, n: 4 }, 6.4); });
  for (const x of [-X / 2, X / 2]) for (let s = L - 52; s < L - 8; s += 4) b.box('white', x, 0, s, .3, .7, 3.6, { hit: 0, tint: '#7fc3d8' }); for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) b.fish.push([(i - 1) * X, .9, L - 48 + k * 3]); b.boss = 1; b.warp = L - 13; b.xmax = X + 1; b.seg = null;
}
const PIPE = { c: ['#d8c4ac', '#8a6f58'], amp: 0, lump: 0, mat: 'concrete', surf: 'stone', shade: (x, s) => (Math.floor(s / 6) % 2 ? 1 : .86) * (s % 6 < .7 ? .6 : 1) };
export function rpipe(b) { T(b, 104, { ...PIPE, home: 1 }); hurdles(b, 22, 76, 15, (x, s) => thing(b, PF.crate, x, s, 1.7, 1.6, 'wood', 1, rr(-.3, .3))); fishes(b, 10, 30); b.inside = 1; }
export function rxpipe(b) { // three pills around the pipe: roll into the right treatment
  const L = 142, s = 112, q = CIRC / 4; T(b, L, { ...PIPE, wild: 0 }); b.inside = 1; b.choice = { type: 'rx', s, xs: [-q, 0, q], opts: b.opts }; b.opts.forEach((t, i) => { const x = (i - 1) * q; b.labels.push({ t, x, y: 5.8, s, w: 5, h: 2.1, big: 1, i }, { pill: i, x, y: 1.7, s }); for (let k = 0; k < 6; k++) b.fish.push([x, .9, s - 22 + k * 3]); }); fishes(b, 14, 12);
}
export const GUT = {
  id: 'gut', name: 'Gut Run', short: 'Gut Run', wall: 'muc', fog: '#571d29', near: 34, far: 185, sunC: '#ffe6d6', sunI: 1.9, hemi: ['#ffd9d6', '#b86a72', 1.5], sunD: [.25, .9, .35], top: '#3a0f1b',
  floor(b, a, z) { T(b, z, { c: COL.mouth, amp: .2, per: 6, lump: .5, wild: 0 }); }, sides() {}, ledge() {}, chunks: { mouth, eso, stomach, duo, jej, ile, colon, toilets }, order: ['mouth', 'eso', 'stomach', 'duo', 'jej', 'ile', 'colon', 'toilets'],
  organ: { first: 'mouth', cases: CASES, seg: SEG, rx: rxpipe, pitch: 'Surf through a patient. Spot what looks wrong, then dive into the toilet with the right diagnosis.' },
};
