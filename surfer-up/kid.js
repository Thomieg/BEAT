// Kidney Run: from the glomerulus to the toilet. Same rules as gut.js, which holds the shared tube, tokens and toilets.
import * as THREE from './three.module.min.js';
import { PF, Bag, blob, bx, cy } from './build.js';
import { R, rr, pick } from './tex.js';
import { scatter } from './worlds.js';
import { tube, villi, nutrients, foe, tok, onfloor, fishes, spot, toilets, rxpipe } from './gut.js';
import { CASES, SEG, ABSORB, WHERE } from './kidcases.js';

const K = { glom: ['#ffa79c', '#b8344c'], pct: ['#ffcf8a', '#c4742f'], desc: ['#c4b0ff', '#6a48b4'], asc: ['#8fe0d2', '#23787f'], dct: ['#ffb3d6', '#a8437f'], cd: ['#ffe48f', '#c08a1f'], ure: ['#ffb09c', '#bd4b4b'], bld: ['#ffcdb0', '#c0665a'] };
const TOKS = ['glu', 'nkcc', 'ca', 'h2o'], sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function kidPrefabs() {
  let g; const w = 'white', lit = (v, ny) => .72 + .28 * Math.max(0, ny);
  const eyes = (g, y, z, r = .2, dx = .28) => { for (const s of [-1, 1]) g.geo(w, blob(r, 1, 0), '#ffffff', { pos: [s * dx, y, z] }).geo(w, blob(r * .5, 1, 0), '#17181c', { pos: [s * dx * .9, y, z + r * .72] }).geo(w, bx(dx * 1.1, .09, .1), '#17181c', { pos: [s * dx * .95, y + r * 1.25, z + .1], rot: [0, 0, s * .4] }); };
  g = PF.alb = new Bag(); g.geo(w, blob(1, 2, .08), '#a874ea', { pos: [-.7, 1, 0], shade: lit }).geo(w, blob(1, 2, .08), '#b98af0', { pos: [.7, 1.1, 0], shade: lit }).geo(w, blob(.9, 2, .08), '#9560dc', { pos: [0, 2, 0], shade: lit });
  g = PF.rbc = new Bag(); g.geo(w, new THREE.TorusGeometry(1, .5, 12, 26), '#e0312f', { pos: [0, 1.5, 0], shade: lit }).geo(w, new THREE.CylinderGeometry(1, 1, .4, 24), '#b81f26', { pos: [0, 1.5, 0], rot: [1.5708, 0, 0] });
  g = PF.podo = new Bag(); g.geo('muc', blob(1.6, 2, .05, .8), '#ffd9c2', { pos: [0, 1.6, 0], shade: lit }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; g.geo('muc', new THREE.CapsuleGeometry(.24, 2.1, 5, 10), '#ffc4ac', { pos: [Math.cos(a) * 1.8, .55, Math.sin(a) * 1.8], rot: [Math.sin(a) * 1.05, 0, -Math.cos(a) * 1.05 + 3.14159], shade: lit }); }
  g = PF.podoflat = new Bag(); g.geo('muc', blob(3, 2, .06, .14), '#fff0d8', { pos: [0, .12, 0], shade: lit }).geo('muc', blob(1.2, 2, .05, .4), '#ffd9c2', { pos: [0, .4, 0], shade: lit });
  g = PF.hump = new Bag(); g.geo('muc', blob(1.5, 2, .04, 1), '#7a3df0', { pos: [0, .2, 0], shade: lit });
  g = PF.nodule = new Bag(); for (const [x, y, r] of [[0, 1.2, 1.7], [1.7, .7, 1.1], [-1.5, .8, 1.2]]) g.geo('muc', blob(r, 2, .03), '#ff5fa8', { pos: [x, y, 0], shade: lit });
  g = PF.spike = new Bag(); for (let i = 0; i < 5; i++) { g.geo(w, new THREE.ConeGeometry(.35, 1.9, 9), '#2b2f4a', { pos: [(i - 2) * 1.1, .8, 0] }); if (i < 4) g.geo('muc', blob(.5, 1, 0, .8), '#ffe9c0', { pos: [(i - 1.5) * 1.1, .25, 0], shade: lit }); }
  g = PF.glow = new Bag(); g.geo('lampg', bx(.45, .16, 6.3), '#ffffff', {});
  g = PF.igad = new Bag(); for (let i = 0; i < 9; i++) g.geo('lampg', blob(rr(.25, .55), 1, .1), '#ffffff', { pos: [rr(-1.3, 1.3), rr(.1, .9), rr(-1.3, 1.3)] });
  g = PF.cast = new Bag(); g.geo(w, new THREE.CapsuleGeometry(.95, 3, 8, 16), '#6b4425', { pos: [0, .9, 0], rot: [0, 0, 1.5708], shade: lit }); for (let i = 0; i < 22; i++) { const a = i * 2.4; g.geo(w, blob(.24, 1, .1), i % 2 ? '#8a5c33' : '#4a2d16', { pos: [rr(-2, 2), .9 + Math.cos(a) * .85, Math.sin(a) * .85] }); }
  g = PF.wcast = new Bag(); g.geo(w, new THREE.CapsuleGeometry(.8, 3, 8, 16), '#d9e4f2', { pos: [0, .9, 0], rot: [0, 0, 1.5708], shade: lit }); for (let i = 0; i < 12; i++) { const a = i * 2.4; g.geo(w, blob(.5, 1, .03), '#f7fbff', { pos: [-2 + i * .36, .9 + Math.cos(a) * .6, Math.sin(a) * .6], shade: lit }).geo(w, blob(.22, 1, .05), '#5a4fc0', { pos: [-2 + i * .36, .9 + Math.cos(a) * 1, Math.sin(a) * 1] }); }
  g = PF.eos = new Bag(); g.geo(w, blob(1.25, 2, .03), '#ffd0c8', { pos: [0, 1.1, 0], shade: lit }); for (let i = 0; i < 26; i++) { const y = 1 - i / 13, r = Math.sqrt(1 - y * y), a = i * 2.4; g.geo(w, blob(.2, 0, 0), '#ff3d2e', { pos: [Math.cos(a) * r * 1.2, 1.1 + y * 1.2, Math.sin(a) * r * 1.2] }); } for (const s of [-1, 1]) g.geo(w, blob(.45, 1, 0), '#6a3fc0', { pos: [s * .5, 1.5, 1] });
  g = PF.aqp = new Bag(); g.geo('muc', new THREE.TorusGeometry(1.1, .4, 10, 20), '#4aa8ff', { shade: lit }).geo('lampb', new THREE.CircleGeometry(1.05, 20), '#ffffff', { pos: [0, 0, .05] });
  g = PF.aqpx = new Bag(); g.geo('muc', new THREE.TorusGeometry(1.1, .4, 10, 20), '#6d7480', { shade: lit }).geo(w, new THREE.CircleGeometry(1.05, 20), '#3a3f4c', { pos: [0, 0, .05] }); for (const a of [.785, -.785]) g.geo(w, bx(2.1, .3, .2), '#ff4d4d', { pos: [0, 0, .2], rot: [0, 0, a] });
  g = PF.pump = new Bag(); g.geo('muc', blob(1.1, 2, .04, 1.2), '#8a66e0', { shade: lit }).geo(w, new THREE.TorusGeometry(.6, .2, 8, 16), '#ffe14d', { pos: [0, 0, 1.02] });
  g = PF.stone = new Bag(); for (let i = 0; i < 6; i++) g.geo(w, new THREE.OctahedronGeometry(rr(.8, 1.35)), pick(['#d9b86a', '#c49a48', '#f0d88f']), { pos: [Math.cos(i * 1.1) * .75, .9 + (i % 3) * .45, Math.sin(i * 1.1) * .75], rot: [rr(0, 3), rr(0, 3), 0] });
  g = PF.stag = new Bag(); const st = '#f3ead2'; g.geo(w, blob(2.1, 2, .1, .9), st, { pos: [0, 1.6, 0], shade: lit }); for (const [x, y, a, l] of [[2.2, 3.2, -.8, 3], [-2.2, 3.2, .8, 3], [.2, 4, 0, 3], [3, 1.4, -1.4, 2.4], [-3, 1.4, 1.4, 2.4]]) g.geo(w, new THREE.CapsuleGeometry(.65, l, 6, 12), st, { pos: [x, y, 0], rot: [0, 0, a], shade: lit }).geo(w, blob(1, 1, .1), '#fff8e6', { pos: [x - Math.sin(a) * l * .62, y + Math.cos(a) * l * .62, 0], shade: lit });
  g = PF.gold = new Bag(); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt(i) * .85; g.geo('muc', blob(rr(1.1, 1.9), 1, .14), i % 4 ? '#ffc62e' : '#b8322a', { pos: [Math.cos(a) * r, 1 + (4 - r) * .55, Math.sin(a) * r], shade: lit }); }
  g = PF.papl = new Bag(); g.geo('muc', cy(.5, .8, 1.6, 10), '#e8808c', { pos: [0, .7, 0] }); for (let i = 0; i < 20; i++) { const a = i * 2.4, r = Math.sqrt(i) * .55; g.geo('muc', new THREE.CapsuleGeometry(.36, rr(1, 1.9), 5, 9), i % 3 ? '#d8344f' : '#ff7a86', { pos: [Math.cos(a) * r, 2.3 + (2.4 - r) * .35, Math.sin(a) * r], rot: [Math.sin(a) * r * .3, 0, -Math.cos(a) * r * .3], shade: lit }); }
  g = PF.cyst = new Bag(); g.geo('muc', blob(2.3, 3, .02), '#8fc4f0', { shade: lit }).geo(w, blob(.5, 1, 0, .6), '#e8f6ff', { pos: [-.7, 1.2, 1.7] });
  g = PF.coli = new Bag(); g.geo(w, new THREE.CapsuleGeometry(.7, 1.5, 6, 14), '#4fae3a', { pos: [0, 1.2, 0], rot: [0, 0, 1.5708], shade: lit }); for (let i = 0; i < 14; i++) { const a = i * 2.4; g.geo(w, bx(.07, .55, .07), '#bff08a', { pos: [-1.2 + i * .18, 1.2 + Math.cos(a) * .9, Math.sin(a) * .9], rot: [Math.atan2(Math.sin(a), Math.cos(a)), 0, 0] }); } eyes(g, 1.4, .62, .24, .34);
}
const prot = (b, x, s) => { const a = R() < .5; b.brk(a ? PF.alb : PF.rbc, x, b.f(x, s) - .1, s, a ? 2.8 : 2.7, 1.8, 2.6, 'prot', rr(-.5, .5)); };
const nut = (b, k, s0, s1, gap) => nutrients(b, k, s0, s1, gap, TOKS);
const cysts = (b, L, W, y = 5) => { if (b.cs.find !== 'cysts') return; if (b.nm === 'glom') spot(b, 22); for (let s = 6; s < L - 4; s += 9) for (const m of [-1, 1]) b.add(PF.cyst, m * (W - 1.4), rr(y - 2, y + 4) + (b.up ? b.up(s) : 0), -s - rr(0, 4), 0, rr(.8, 1.5)); };
const flat = (b, pf, x, s, sc = 1) => b.add(pf, x, b.f(x, s) + .1, -s, 0, sc);

export function glom(b) { // the filter: slip past the podocytes, leave the big proteins behind
  const f = b.cs.find, L = 118; b.begin(L, b.px, 5, 22); tube(b, 0, L, { W: 17, H: 6.5, T: 11, amp: .5, per: 8, c: K.glom, lump: 1.1 }); b.xmax = 10;
  for (let i = 0; i < 9; i++) { const s = 8 + i * 12, m = i % 2 ? 1 : -1; b.geo('muc', new THREE.TorusGeometry(rr(6.5, 8.5), 1.15, 12, 40), i % 3 ? '#d42a3f' : '#f04a50', { pos: [m * rr(3, 8), 17, -s], rot: [rr(-.5, .5), rr(.4, 1.2) * m, 0] }); }
  for (let s = 14; s < 108; s += 13) { const p = b.path(s), m = p > 0 ? -1 : 1; if (f === 'mcd') flat(b, PF.podoflat, p + m * 5.6, s, 1.2); else b.put(PF.podo, p + m * 7, b.f(p + m * 7, s), s, rr(0, 6), 1.25, [4, 4, 3]); }
  if (f === 'humps') for (let s = 8; s < 108; s += 5) onfloor(b, PF.hump, b.path(s) + pick([-1, 1]) * rr(3.6, 7), s, rr(.6, 1.1), -.5); if (f === 'nodules') for (let s = 10; s < 108; s += 9) { const x = b.path(s) + pick([-1, 1]) * rr(5.5, 7); onfloor(b, PF.nodule, x, s, 1, -.2); }
  if (f === 'spikes') for (let s = 8; s < 108; s += 4) for (const x of [-8.2, 8.2]) flat(b, PF.spike, x + b.path(s) * .3, s, 1); if (f === 'linear') for (const x of [-9, -6, -3, 0, 3, 6, 9]) for (let s = 6; s < L; s += 6.2) b.add(PF.glow, x, b.f(x, s) + .06, -s); if (f === 'iga') for (let s = 8; s < 108; s += 4) onfloor(b, PF.igad, rr(-8, 8), s, rr(.9, 1.5), -.4);
  if (/mcd|humps|nodules|spikes|linear|iga/.test(f)) spot(b, 22); cysts(b, L, 17); const p = b.path(60); b.pad(p, b.f(p, 60), 60, { s: 88, y: b.f(p, 88), H: 5.6, n: 7 }, 5.4); const o = b.path; b.path = s => s > 52 && s < 90 ? p : o(s);
  scatter(b, 20, 52, 10, (x, s) => prot(b, x, s), 1.7, 3, 8); scatter(b, 99, 109, 9, (x, s) => prot(b, x, s), 1.7, 3, 8); fishes(b, 8, 6); b.doors.push({ s: L - 5, r: 4.9, amp: 3, name: 'Urinary pole' }); b.px = 0; b.exitY = -3; b.seg = 'glom';
}
export function pct(b) {
  const f = b.cs.find, L = 110; b.begin(L, b.px, 6, 20); tube(b, 0, L, { W: 12, H: 6, T: 8.5, amp: .6, per: 6, c: K.pct }); b.xmax = 8; villi(b, 3, L - 3, f === 'muddy' ? 160 : 1050, K.pct, { len: 1.15, bare: 2.8 }); // brush border
  if (f === 'muddy') { for (let s = 14; s < 100; s += 9) flat(b, PF.cast, b.path(s) + pick([-1, 1]) * rr(4.4, 5.6), s, 1); spot(b, 18); } if (f === 'rcc') { const x = b.path(40) > 0 ? -7 : 7; b.put(PF.gold, x, b.f(x, 40) - .4, 40, 0, 1.2, [7.5, 7, 4.5]); spot(b, 34); } cysts(b, L, 12);
  nut(b, 'glu', 10, 104, 12); scatter(b, 24, 100, 17 - b.d * 6, (x, s) => prot(b, x, s), 1.7, 3, 7); fishes(b, 30, 6); fishes(b, 72, 6); b.px = b.path(L); b.seg = 'pct';
}
export function desc(b) { // the dive
  const L = 104, D = 34; b.begin(L, b.px, 4, 22); b.up = s => -D * sm(6, L - 6, s); tube(b, 0, L, { W: 11, H: 5.6, T: 8, amp: .35, per: 5, c: K.desc, rise: b.up }); b.xmax = 7; b.dive = 1;
  for (let s = 10; s < L; s += 9) for (const m of [-1, 1]) b.add(PF.aqp, m * 9.7, 6 + b.up(s), -s, -m * 1.2, 1); cysts(b, L, 11); nut(b, 'h2o', 14, 96, 13); fishes(b, 22, 7); fishes(b, 60, 8); scatter(b, 30, 92, 22 - b.d * 6, (x, s) => prot(b, x, s), 1.7, 3, 6); b.px = b.path(L); b.exitY = -D; b.seg = 'desc';
}
export function asc(b) { // the climb, with a wave to help
  const L = 112, D = 24; b.begin(L, b.px, 5, 22); b.up = s => D * sm(14, L - 14, s); tube(b, 0, L, { W: 12, H: 6, T: 8.5, amp: .8, per: 5, c: K.asc, rise: b.up }); b.xmax = 8; for (let s = 8; s < L; s += 8) for (const m of [-1, 1]) b.add(PF.pump, m * 10.4, 5.6 + b.up(s), -s, -m * 1.1, 1);
  b.wave = [14, 62]; cysts(b, L, 12); nut(b, 'nkcc', 14, 100, 13); fishes(b, 28, 6); fishes(b, 74, 7); scatter(b, 34, 100, 20 - b.d * 6, (x, s) => prot(b, x, s), 1.7, 3, 7); b.px = b.path(L); b.exitY = D; b.seg = 'asc';
}
export function dct(b) {
  const f = b.cs.find, L = 96; b.begin(L, b.px, 6.5, 18); tube(b, 0, L, { W: 12, H: 6, T: 8.5, amp: 1.1, per: 5, c: K.dct }); b.xmax = 8; villi(b, 3, L - 3, 240, K.dct, { len: .7 });
  if (f === 'eos') { for (let s = 10; s < 92; s += 6) onfloor(b, PF.eos, b.path(s) + pick([-1, 1]) * rr(4.6, 6.5), s, rr(.7, 1.05), -.2); spot(b, 16); } cysts(b, L, 12); nut(b, 'ca', 12, 74, 12); tok(b, 'adh', b.path(84) + 1, 84); scatter(b, 20, 76, 16 - b.d * 5, (x, s) => prot(b, x, s), 1.7, 3, 7); fishes(b, 56, 6); b.px = b.path(L); b.seg = 'dct';
}
export function cd(b) {
  const f = b.cs.find, L = 108; b.begin(L, b.px, 5, 20); b.up = s => -12 * sm(8, L - 8, s); tube(b, 0, L, { W: 12.5, H: 6, T: 9, amp: .5, per: 7, c: K.cd, rise: b.up }); b.xmax = 8.4; for (let s = 10; s < L; s += 9) for (const m of [-1, 1]) b.add(f === 'aqp' ? PF.aqpx : PF.aqp, m * 11, 5.6 + b.up(s), -s, -m * 1.2, 1.25);
  if (f === 'aqp') spot(b, 16); if (f === 'wbc') { for (let s = 12; s < 100; s += 9) flat(b, PF.wcast, b.path(s) + pick([-1, 1]) * rr(4.6, 5.8), s, 1); spot(b, 18); } cysts(b, L, 12.5); nut(b, 'h2o', 14, 98, 13); scatter(b, 26, 98, 18 - b.d * 6, (x, s) => prot(b, x, s), 1.7, 3, 7); fishes(b, 40, 7); b.doors.push({ s: L - 4, r: 5, amp: 3, name: 'Papilla' }); b.px = 0; b.exitY = -14; b.seg = 'cd';
}
export function ure(b) {
  const f = b.cs.find, L = 128; b.begin(L, b.px, 5, 20); tube(b, 0, L, { W: 11.5, H: 6, T: 8, amp: .9, per: 7, c: K.ure, flare: s => 1 + .7 * sm(34, 4, s) }); b.xmax = 7.6; if (f === 'staghorn') { const x = b.path(26) > 0 ? -7.5 : 7.5; b.put(PF.stag, x, b.f(Math.sign(x) * 7, 26) - .8, 26, 0, 1.15, [7, 7, 3]); spot(b, 18); }
  tok(b, 'hyd', b.path(14), 14); if (f === 'stone') spot(b, 32); for (let s = 40; s < 112; s += (f === 'stone' ? 11 : 23) - b.d * 2) b.brk(PF.stone, b.path(s) + pick([-1.4, 1.4, 5, -5]), b.f(b.path(s), s) - .1, s, 3, 2.6, 2.6, 'stone', rr(0, 6)); b.wave = [30, 84]; for (const s of [54, 98]) foe(b, PF.coli, 0, s, 5, 3, 2.3); fishes(b, 44, 7); fishes(b, 100, 7); b.doors.push({ s: L - 5, r: 4.4, amp: 3, name: 'Ureter opening' }); b.px = 0; b.exitY = -4; b.seg = 'ure';
}
export function bld(b) {
  const f = b.cs.find, L = 122; b.begin(L, b.px, 6, 24); tube(b, 0, L, { W: 21, H: 8, T: 15, amp: 1.1, per: 13, c: K.bld, lump: 1.2, flare: s => .72 + .5 * Math.sin(Math.PI * s / L) }); b.xmax = 11; if (f === 'bladder') { const x = b.path(34) > 0 ? -7.5 : 7.5; b.put(PF.papl, x, b.f(x, 34) - .3, 34, 0, 1.9, [6, 6, 5]); spot(b, 26); }
  const p = b.path(52); b.pad(p, b.f(p, 52), 52, { s: 88, y: b.f(p, 88), H: 8, n: 8 }, 5.6); const o = b.path; b.path = s => s > 44 && s < 90 ? p : o(s); for (const s of [24, 38, 108]) foe(b, PF.coli, 0, s, 7, 3, 2.3); b.brk(PF.stone, o(30), b.f(o(30), 30) - .1, 30, 3, 2.6, 2.6, 'stone', 1); fishes(b, 8, 8); fishes(b, 92, 8); b.doors.push({ s: L - 4, r: 5.4, amp: 2.6, name: 'Urethral sphincter' }); b.px = 0; b.exitY = -2; b.seg = 'bld';
}
export const KID = {
  id: 'kidney', name: 'Kidney Run', short: 'Kidney Run', wall: 'muc', door: ['#ff8fa8', '#a83a62'], fog: '#4c2338', near: 34, far: 185, sunC: '#fff0dc', sunI: 1.9, hemi: ['#ffeaf2', '#a8708a', 1.5], sunD: [.25, .9, .35], top: '#2e1230',
  floor(b, a, z) { tube(b, a, z, { W: 17, H: 6.5, T: 11, amp: .5, per: 8, c: K.glom, lump: 1.1 }); }, sides() {}, ledge() {}, chunks: { glom, pct, desc, asc, dct, cd, ure, bld, toilets }, order: ['glom', 'pct', 'desc', 'asc', 'dct', 'cd', 'ure', 'bld', 'toilets'],
  organ: { cases: CASES, seg: SEG, absorb: ABSORB, where: WHERE, need: { cd: ['adh', 'No ADH, no water back'] }, rx: rxpipe, fatName: 'Fluids', pitch: 'Surf the nephron from glomerulus to toilet. Spot what is wrong, then dive into the right diagnosis.' },
};
