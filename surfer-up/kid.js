// Kidney Run: from the glomerulus to the toilet. Same rules as gut.js, which holds the shared tube, tokens and toilets.
import * as THREE from './three.module.min.js';
import { PF, Bag, blob, bx, cy } from './build.js';
import { R, rr, pick } from './tex.js';
import { T, RAD, CIRC, off, villi, around, hurdles, fishes, flat, thing, soft, foe, found, toilets, rxpipe } from './gut.js';
import { CASES, SEG } from './kidcases.js';

const K = { glom: ['#ffa79c', '#b8344c'], pct: ['#ffcf8a', '#c4742f'], desc: ['#c4b0ff', '#6a48b4'], asc: ['#8fe0d2', '#23787f'], dct: ['#ffb3d6', '#a8437f'], cd: ['#ffe48f', '#c08a1f'], ure: ['#ffb09c', '#bd4b4b'], bld: ['#ffcdb0', '#c0665a'] };
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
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
  const lie = { rot: [-1.5708, 0, 0] }; g = PF.aqp = new Bag(); g.geo('muc', new THREE.TorusGeometry(1.1, .34, 10, 20), '#4aa8ff', { ...lie, pos: [0, .1, 0], shade: lit }).geo('lampb', new THREE.CircleGeometry(1.05, 20), '#ffffff', { ...lie, pos: [0, .14, 0] });
  g = PF.aqpx = new Bag(); g.geo('muc', new THREE.TorusGeometry(1.1, .34, 10, 20), '#6d7480', { ...lie, pos: [0, .1, 0], shade: lit }).geo(w, new THREE.CircleGeometry(1.05, 20), '#3a3f4c', { ...lie, pos: [0, .14, 0] }); for (const a of [.785, -.785]) g.geo(w, bx(2.1, .2, .3), '#ff4d4d', { pos: [0, .24, 0], rot: [0, a, 0] });
  g = PF.pump = new Bag(); g.geo('muc', blob(1.1, 2, .04, .35), '#8a66e0', { shade: lit }).geo(w, new THREE.TorusGeometry(.6, .16, 8, 16), '#ffe14d', { ...lie, pos: [0, .36, 0] });
  g = PF.stone = new Bag(); for (let i = 0; i < 6; i++) g.geo(w, new THREE.OctahedronGeometry(rr(.8, 1.35)), pick(['#d9b86a', '#c49a48', '#f0d88f']), { pos: [Math.cos(i * 1.1) * .75, .9 + (i % 3) * .45, Math.sin(i * 1.1) * .75], rot: [rr(0, 3), rr(0, 3), 0] });
  g = PF.stag = new Bag(); const st = '#f3ead2'; g.geo(w, blob(2.1, 2, .1, .9), st, { pos: [0, 1.6, 0], shade: lit }); for (const [x, y, a, l] of [[2.2, 3.2, -.8, 3], [-2.2, 3.2, .8, 3], [.2, 4, 0, 3], [3, 1.4, -1.4, 2.4], [-3, 1.4, 1.4, 2.4]]) g.geo(w, new THREE.CapsuleGeometry(.65, l, 6, 12), st, { pos: [x, y, 0], rot: [0, 0, a], shade: lit }).geo(w, blob(1, 1, .1), '#fff8e6', { pos: [x - Math.sin(a) * l * .62, y + Math.cos(a) * l * .62, 0], shade: lit });
  g = PF.gold = new Bag(); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt(i) * .85; g.geo('muc', blob(rr(1.1, 1.9), 1, .14), i % 4 ? '#ffc62e' : '#b8322a', { pos: [Math.cos(a) * r, 1 + (4 - r) * .55, Math.sin(a) * r], shade: lit }); }
  g = PF.papl = new Bag(); g.geo('muc', cy(.5, .8, 1.6, 10), '#e8808c', { pos: [0, .7, 0] }); for (let i = 0; i < 20; i++) { const a = i * 2.4, r = Math.sqrt(i) * .55; g.geo('muc', new THREE.CapsuleGeometry(.36, rr(1, 1.9), 5, 9), i % 3 ? '#d8344f' : '#ff7a86', { pos: [Math.cos(a) * r, 2.3 + (2.4 - r) * .35, Math.sin(a) * r], rot: [Math.sin(a) * r * .3, 0, -Math.cos(a) * r * .3], shade: lit }); }
  g = PF.cyst = new Bag(); g.geo('muc', blob(2.3, 3, .02), '#8fc4f0', { shade: lit }).geo(w, blob(.5, 1, 0, .6), '#e8f6ff', { pos: [-.7, 1.2, 1.7] });
  g = PF.coli = new Bag(); g.geo(w, new THREE.CapsuleGeometry(.7, 1.5, 6, 14), '#4fae3a', { pos: [0, 1.2, 0], rot: [0, 0, 1.5708], shade: lit }); for (let i = 0; i < 14; i++) { const a = i * 2.4; g.geo(w, bx(.07, .55, .07), '#bff08a', { pos: [-1.2 + i * .18, 1.2 + Math.cos(a) * .9, Math.sin(a) * .9], rot: [Math.atan2(Math.sin(a), Math.cos(a)), 0, 0] }); } eyes(g, 1.4, .62, .24, .34);
}
const prot = (b, x, s) => R() < .5 ? thing(b, PF.alb, x, s, 2.8, 2.6, 'prot', 1, rr(-.5, .5)) : thing(b, PF.rbc, x, s, 2.7, 2.6, 'prot', 1, rr(-.5, .5));
const cysts = (b, L) => { if (b.cs.find === 'cysts') around(b, 8, L - 6, 12, 3, (x, s) => soft(b, PF.cyst, x, s, 3.4, 2.2, rr(.7, 1.1))); };

export function glom(b) { // the filter, with the capillary tuft down the middle
  const f = b.cs.find, L = 128; T(b, L, { c: K.glom, amp: .3, per: 8, lump: .5, wild: .85, rings: [{ s: L - 6, h: 1.6 }] }); b.raw = new Bag(); b.raw.geo('muc', new THREE.TorusKnotGeometry(1, .34, 220, 9, 3, 11), '#e02c40', { pos: [0, RAD, -84], scl: [1.2, 1.2, 26] });
  if (f !== 'mcd') around(b, 12, 116, 17, 3, (x, s) => soft(b, PF.podo, x, s, 3.4, 2.6, 1)); else around(b, 8, 118, 9, 4, (x, s) => flat(b, PF.podoflat, x, s, 1.2), 0);
  if (f === 'humps') around(b, 8, 118, 6, 5, (x, s) => flat(b, PF.hump, x, s, rr(.7, 1.1), -.6), 2); if (f === 'nodules') around(b, 12, 118, 13, 3, (x, s) => soft(b, PF.nodule, x, s, 3.4, 2.4)); if (f === 'spikes') for (let q = 0; q < 6; q++) for (let s = 10; s < 116; s += 5.4) { const x = CIRC * q / 6; if (Math.abs(off(x, b.path(s))) > 3) b.add(PF.spike, off(x, 0), b.f(x, s) - .5, -s, 1.5708, 1); }
  if (f === 'linear') for (let q = 0; q < 18; q++) for (let s = 6; s < L - 10; s += 3.1) b.add(PF.glow, off(CIRC * q / 18, 0), b.f(CIRC * q / 18, s) + .06, -s, 0, .5); if (f === 'iga') around(b, 8, 118, 5, 6, (x, s) => flat(b, PF.igad, x, s, rr(1, 1.6), -.6), 0);
  if (/mcd|humps|nodules|spikes|linear|iga|cysts/.test(f)) found(b, 16); cysts(b, L); hurdles(b, 34, 116, 17, (x, s) => prot(b, x, s)); fishes(b, 12, 16); fishes(b, 66, 16); b.seg = 'glom';
}
export function pct(b) {
  const f = b.cs.find, L = 118; T(b, L, { c: K.pct, amp: .5, per: 6 }); villi(b, 3, L - 3, f === 'muddy' ? 160 : 1300, K.pct, { len: 1.05 }); if (f === 'muddy') { around(b, 14, 112, 14, 3, (x, s) => thing(b, PF.cast, x, s, 4.4, 1.9, 'prot', 1, 0), 5); found(b, 12); } else hurdles(b, 24, 110, 17, (x, s) => prot(b, x, s)); if (f === 'rcc') { thing(b, PF.gold, b.path(50) + 8, 50, 6, 5, 'prot', 1.2); found(b, 22); } cysts(b, L); fishes(b, 10, 18); fishes(b, 70, 16); b.seg = 'pct';
}
export function desc(b) { // the dive
  const L = 112, D = 34; T(b, L, { c: K.desc, amp: .3, per: 5, up: s => -D * sm(6, L - 6, s) }); around(b, 8, L - 4, 10, 5, (x, s) => flat(b, PF.aqp, x, s), 0); cysts(b, L); fishes(b, 14, 32); hurdles(b, 34, 104, 22, (x, s) => prot(b, x, s)); b.seg = 'desc';
}
export function asc(b) { // the climb
  const L = 116, D = 24; T(b, L, { c: K.asc, amp: .7, per: 5, up: s => D * sm(14, L - 14, s) }); around(b, 8, L - 4, 10, 5, (x, s) => flat(b, PF.pump, x, s), 0); cysts(b, L); fishes(b, 12, 16); fishes(b, 66, 16); hurdles(b, 28, 108, 19, (x, s) => prot(b, x, s)); b.seg = 'asc';
}
export function dct(b) {
  const f = b.cs.find, L = 104; T(b, L, { c: K.dct, amp: 1, per: 5 }); villi(b, 3, L - 3, 320, K.dct, { len: .7 }); if (f === 'eos') { around(b, 12, 98, 13, 3, (x, s) => soft(b, PF.eos, x, s, 2.4, 2.4)); found(b, 14); } cysts(b, L); hurdles(b, 22, 96, 19, (x, s) => prot(b, x, s)); fishes(b, 10, 14); fishes(b, 56, 16); b.seg = 'dct';
}
export function cd(b) {
  const f = b.cs.find, L = 116; T(b, L, { c: K.cd, amp: .4, per: 7, up: s => -12 * sm(8, L - 8, s), rings: [{ s: L - 6, h: 1.4 }] }); around(b, 10, L - 10, 10, 5, (x, s) => flat(b, f === 'aqp' ? PF.aqpx : PF.aqp, x, s, 1.2), 0); if (f === 'aqp') found(b, 14); if (f === 'wbc') { around(b, 16, 106, 14, 3, (x, s) => thing(b, PF.wcast, x, s, 4.2, 1.8, 'prot', 1, 0), 5); found(b, 12); } else hurdles(b, 26, 104, 19, (x, s) => prot(b, x, s)); cysts(b, L); fishes(b, 12, 18); fishes(b, 68, 16); b.seg = 'cd';
}
export function ure(b) {
  const f = b.cs.find, L = 128, st = (x, s) => thing(b, PF.stone, x, s, 2.8, 2.5, 'stone'); T(b, L, { c: K.ure, amp: .8, per: 7, bump: (x, s) => 1.4 * sm(24, 50, s), rings: [{ s: L - 6, h: 1.4 }] }); if (f === 'staghorn') { thing(b, PF.stag, b.path(40) + 8, 40, 7, 6, 'stone', 1.1, 0); found(b, 14); } if (f === 'stone') { hurdles(b, 44, 116, 14, st); found(b, 18); } else { foe(b, PF.coli, b.path(50) + 8, 50, 4, 3, 2.3); foe(b, PF.coli, b.path(96) - 8, 96, 4, 3, 2.3); hurdles(b, 62, 112, 26, st); }
  b.wave = [26]; fishes(b, 10, 14); fishes(b, 60, 20); b.seg = 'ure';
}
export function bld(b) {
  const f = b.cs.find, L = 122; T(b, L, { c: K.bld, amp: .3, per: 13, lump: .9, home: 1, rings: [{ s: L - 6, h: 1.4 }] }); if (f === 'bladder') { thing(b, PF.papl, b.path(48) + 8, 48, 4, 3.6, 'prot', 1.9); found(b, 22); } for (const s of [30, 66, 82]) foe(b, PF.coli, b.path(s) + 9, s, 4.5, 3, 2.3); fishes(b, 10, 18); fishes(b, 64, 18); b.seg = 'bld';
}
export const KID = {
  id: 'kidney', name: 'Kidney Run', short: 'Kidney Run', wall: 'muc', fog: '#4c2338', near: 34, far: 185, sunC: '#fff0dc', sunI: 1.9, hemi: ['#ffeaf2', '#a8708a', 1.5], sunD: [.25, .9, .35], top: '#2e1230',
  floor(b, a, z) { T(b, z, { c: K.glom, amp: .3, per: 8, lump: .6, wild: 0 }); }, sides() {}, ledge() {}, chunks: { glom, pct, desc, asc, dct, cd, ure, bld, toilets }, order: ['glom', 'pct', 'desc', 'asc', 'dct', 'cd', 'ure', 'bld', 'toilets'],
  organ: { first: 'glom', cases: CASES, seg: SEG, rx: rxpipe, pitch: 'Surf through a kidney. Spot what looks wrong, then dive into the toilet with the right diagnosis.' },
};
