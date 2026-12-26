// The three worlds from the video, plus the shared kitchen / toilet / pipe rooms.
// Each chunk function fills a B (see build.js) and returns nothing; b.len and b.exitY tell the next chunk where to start.
import { PF, blob } from './build.js';
import { R, rr, pick } from './tex.js';

const flat = () => 0;
const clear = (b, x, s, half) => Math.abs(x - b.path(s)) > half;
// scatter things while keeping the clear path open
export function scatter(b, s0, s1, gap, put, half = 1.2, tries = 2, w = 11) {
  for (let s = s0; s < s1; s += gap * rr(.8, 1.2)) for (let i = 0; i < tries; i++) { const x = rr(-w, w); if (clear(b, x, s, half + 2.3)) { put(x, s); break; } }
}
// something close to the path so you have to look
export function pinch(b, s, put, half = 1.2) { const p = b.path(s), side = p > 0 ? -1 : 1; put(p + side * (half + 2.2), s); }

// ================= rooms shared by every world =================
export function room(b, s0, s1, hw, h, wall, floor, lampS = 9, tint = '#e8e2d0') {
  b.ground(-hw, hw, s0, s1, flat, floor, floor === 'wood' ? 'wood' : 'tile', { ns: 4, tint });
  const c = (s0 + s1) / 2, L = s1 - s0;
  for (const s of [-1, 1]) b.box(wall, s * (hw + .5), 0, c, 1, h, L, { tint });
  b.box(wall, 0, h, c, hw * 2 + 2, .6, L, { hit: 0, tint: '#8f8d80' }); b.quad(wall, [-hw, h, -s0], [-hw, h, -s1], [hw, h, -s1], [hw, h, -s0], [0, 0], [0, L / 7], [2, L / 7], [2, 0], [1, .92, .84]);
  for (let s = s0 + 5; s < s1; s += lampS) b.box('lampy', 0, h - .35, s, 3, .25, .8, { hit: 0 });
}
function wallWithHole(b, m, s, span, H, x, hw, y0, y1, o = {}) { // full-width wall, hole centred on x
  const D = 1.2, l = x - hw + span, r = span - x - hw; b.box(m, -span + l / 2, -6, s, l, H + 6, D, o); b.box(m, span - r / 2, -6, s, r, H + 6, D, o);
  if (y0 > 0) b.box(m, x, -6, s, hw * 2, y0 + 6, D, o); if (H > y1) b.box(m, x, y1, s, hw * 2, H - y1, D, o);
  const f = '#4a3c36'; b.box('white', x - hw, y0, s, .3, y1 - y0, D + .3, { tint: f, hit: 0 }); b.box('white', x + hw, y0, s, .3, y1 - y0, D + .3, { tint: f, hit: 0 }); b.box('white', x, y1 - .15, s, hw * 2, .3, D + .3, { tint: f, hit: 0 }); if (y0 > 0) b.box('white', x, y0 - .15, s, hw * 2, .3, D + .3, { tint: f, hit: 0 });
}
export function kitchen(b) {
  b.begin(96, b.px, 3, 24); const T = b.theme, px = Math.max(-5, Math.min(5, b.px));
  T.floor(b, 0, 34); T.sides(b, 0, 34);
  b.pad(px, 0, 15, { s: 45, y: 0, H: 3 }, 5.4);
  wallWithHole(b, T.wall, 34, 26, 13, px, 4.6, 1.8, 7.2); b.glass(px, 1.8, 34, 9.2, 5.4);
  room(b, 34, 86, 10.5, 8, 'plaster', 'wood');
  // the long counter with a cutting-board ramp
  const cx = px > 0 ? -2.5 : 2.5; b.slant('wood', cx, 52, 3.6, 5, 0, [.02, .02, 1.15, 1.15], { tint: '#ffd9a8', ramp: 1, surf: 'wood' }); b.box('wood', cx, 0, 64, 3.6, 1.15, 19, { tint: '#ffcf98', surf: 'wood', dark: .35 });
  for (let i = 0; i < 6; i++) b.fish.push([cx, 2, 57 + i * 3]); b.brk(PF.bowl, cx - .9, 1.15, 60, 1.6, 1.6, .8, 'bowl'); b.brk(PF.bowl, cx + .9, 1.15, 66, 1.6, 1.6, .8, 'bowl'); b.brk(PF.pot, cx, 1.15, 71, 1.5, 1.5, 1.2, 'bowl');
  b.put(PF.table, cx > 0 ? -7.4 : 7.4, 0, 53, 1.57, 1, [1.8, 3.4, 2]); b.put(PF.table, cx > 0 ? -4.4 : 4.4, 0, 67, 0, 1, [3.4, 1.8, 2]); b.brk(PF.crate, cx > 0 ? -7.8 : 7.8, 0, 73, 1.4, 1.4, 1.3, 'wood'); b.brk(PF.crate, cx > 0 ? 8.2 : -8.2, 0, 58, 1.4, 1.4, 1.3, 'wood');
  b.box('white', cx > 0 ? 9.6 : -9.6, 0, 64, 1.6, 2, 14, { tint: '#8b9693' }); for (const s of [59, 64, 69]) b.put(PF.pot, cx > 0 ? 9.6 : -9.6, 2, s);
  wallWithHole(b, T.wall, 86, 26, 13, 0, 9, 0, 6.4); b.glass(-4.5, 0, 86, 9, 6.4); b.glass(4.5, 0, 86, 9, 6.4);
  T.floor(b, 86, 96); T.sides(b, 40, 96); b.exitY = -3.2; T.ledge(b); b.px = 0; b.inside = 1; b.path = s => s < 42 ? px : s < 74 ? cx : 0;
}
export function toilet(b) {
  b.begin(90, b.px, 5, 24); const T = b.theme; T.floor(b, 0, 36); T.sides(b, 0, 80);
  for (let i = 0; i < 6; i++) b.fish.push([b.px * (1 - i / 6), .9, 14 + i * 3]);
  wallWithHole(b, T.wall, 36, 26, 15, 0, 5, 0, 8.6); b.funnel = [12, 70, 0];
  room(b, 36, 80, 6, 12, 'plaster', 'tile', 11); b.box('tile', 0, 0, 80, 14, 12, 1, { hit: 0 });
  b.box('tile', -5.9, 0, 58, .4, 3.4, 43, { hit: 0 }); b.box('tile', 5.9, 0, 58, .4, 3.4, 43, { hit: 0 });
  b.pad(0, 0, 53, { s: 69.5, y: 3, H: 4.4, n: 5, spin: 1 }, 6); b.put(PF.toilet, 0, 0, 70); b.warp = 66; b.boss = 1;
}
export function pipe(b) { // half-pipe: ride up the walls
  const RAD = 6.6, L = b.long ? 150 : 112, O = b.long ? 110 : 72; b.begin(L, 0, 5.4, 15); b.xmax = 5.9; b.pipe = 1;
  const f = x => { const q = Math.min(Math.abs(x), 6.3); return RAD - Math.sqrt(RAD * RAD - q * q); };
  const lean = s => Math.sin(s / 17) * 0; b.ground(-6.3, 6.3, 0, L, f, 'concrete', 'stone', { nx: 18, ns: 14, tint: '#d6c6b2', shade: (x, s) => s < O ? .85 + .5 * (s / O) : 1.35 });
  const seg = 20, N = 16; for (let j = 0; j < O / 6; j++) for (let i = 0; i < N; i++) { // closed roof, with skylights
    if (j % 4 === 2 && i > 5 && i < 10) continue; const A = k => { const a = -.3 + (Math.PI + .6) * k / N; return [Math.cos(a) * RAD, RAD + Math.sin(a) * RAD]; }, [x0, y0] = A(i), [x1, y1] = A(i + 1), z0 = -j * 6, z1 = z0 - 6, sh = .75 + .5 * j / 12, c = [sh, sh * .92, sh * .84], n = [-(x0 + x1) / 2 / RAD, -((y0 + y1) / 2 - RAD) / RAD, 0];
    b.quad('concrete', [x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0], [i / 3, z0 / 6], [i / 3, z1 / 6], [(i + 1) / 3, z1 / 6], [(i + 1) / 3, z0 / 6], c, c, c, c, n);
  }
  b.box('stone', -11, -12, O + 1, 9, 26, 2, { hit: 0 }); b.box('stone', 11, -12, O + 1, 9, 26, 2, { hit: 0 }); b.box('stone', 0, 13.1, O + 1, 14, 6, 2, { hit: 0 });
  for (let s = O + 8; s < L; s += 14) for (const x of [-6.4, 6.4]) b.box('darkwood', x, -14, s, .7, 20.5, .7, { hit: 0 });
  // a fish line that swings up both walls
  for (let i = 0; i < (b.long ? 14 : 26); i++) { const s = 12 + i * 3.5, x = Math.sin(s / 11) * 4.6; b.fish.push([x, f(x) + .8, s]); }
  b.exitY = -7; b.px = 0; b.box('concrete', 0, -9, L - .4, 12.4, 9, .8, { hit: 0, dark: .3 });
}

// ================= 1. rainy rooftops =================
const roofs = {
  id: 'roofs', name: 'Rainy Rooftops', short: 'Rooftops', wall: 'stone', surf: 'wet', fog: '#b4bcc4', near: 60, far: 330, sunC: '#ffe2b8', sunI: 2.3, hemi: ['#c3d3e6', '#5d5450', 1.55], sunD: [-.55, .8, .35], top: '#7f97b4',
  floor(b, a, z) { b.ground(-26, 26, a, z, flat, 'metal', 'wet', { nx: 6, ns: Math.ceil((z - a) / 12) }); },
  ledge(b) { b.box('stone', 0, b.exitY - 3, b.len - .4, 52, -b.exitY + 3.02, .8, { hit: 0 }); },
  sides(b, a, z) {
    for (const sd of [-1, 1]) for (let s = a; s < z;) {
      const w = rr(13, 20), k = R(), h = k < .3 ? rr(3, 6) : k < .85 ? 7 * (R() < .5 ? 2 : 3) : rr(26, 40), x = sd * (26 + rr(-3.5, 4)); if (s + w / 2 > z + 6) break;
      if (k < .85 && k >= .3) { b.box('facade', x + sd * 5, -1, s + w / 2, 12, h + 1, w - 1, { hit: 0, top: 'roof', dark: .75 }); b.box('white', x + sd * 5, h, s + w / 2, 12.8, .5, w - .2, { hit: 0, tint: '#d8c8ac' }); b.hexa('brick', x + sd * 5, s + w / 2, 11.6, w - 1.2, h + .5, sd > 0 ? [h + .6, h + 5, h + .6, h + 5] : [h + 5, h + .6, h + 5, h + .6], { top: 'barnred', ttint: '#b89a94' }); }
      else if (k >= .85) b.box('glassb', x + sd * 8, -1, s + w / 2, 12, h, w - 2, { hit: 0 }); else { b.box(R() < .5 ? 'stone' : 'brick', x, 0, s + w / 2, 9, h, w * .7, { hit: 0, top: 'roof' }); b.put(PF.chimney, x, h, s + w / 2, 0, 1); }
      s += w;
    }
  },
  clutter(b, x, s) {
    const k = R(); if (k < .35) b.put(PF.chimney, x, 0, s, 0, 1, [1.9, 1.5, 3.2]); else if (k < .65) { const m = x > b.path(s) ? 1 : -1, f = m > 0 ? 0 : Math.PI; b.put(PF.pipe, x, 0, s, f, 1, [5, 1.2, 2.8, m * 1.9]); } else if (k < .85) b.put(PF.pipelow, x + (x > b.path(s) ? 1.3 : -1.3), 0, s, rr(-.15, .15), .9, [4.8, 1, .95]); else b.brk(PF.crate, x, 0, s, 1.4, 1.4, 1.3, 'wood', rr(0, 1));
  },
  chunks: {
    open(b) { b.begin(80, b.px); roofs.floor(b, 0, 80); roofs.sides(b, 0, 80); scatter(b, 12, 74, 11 - b.d * 4, (x, s) => roofs.clutter(b, x, s), 1.6, 2); pinch(b, 34, (x, s) => b.put(PF.chimney, x, 0, s, 0, 1, [1.9, 1.5, 3.2])); pinch(b, 60, (x, s) => b.put(PF.chimney, x, 0, s, 0, 1, [1.9, 1.5, 3.2])); b.fishline(16, 7); b.fishline(48, 7); b.exitY = R() < .6 ? -2.6 : 0; if (b.exitY) roofs.ledge(b); b.px = b.path(80); },
    hut(b) { // the brick wall you fly over
      b.begin(92, b.px); roofs.floor(b, 0, 92); roofs.sides(b, 0, 92); const p = Math.max(-7, Math.min(7, b.px)); b.pad(p, 0, 20, { s: 45, y: 3.6, H: 4.6 }, 5); b.fishline(5, 4, 2.6, 0, () => p);
      b.box('brick', 0, 0, 47, 52, 3.6, 22, { top: 'roof' }); b.box('stone', 0, 3.4, 36, 52.6, .5, .8, { hit: 0 }); for (const x of [-15, -7.5, 0, 7.5, 15]) b.box('white', x, 0, 35.9, 1.8, 2.8, .3, { tint: '#4b525c', hit: 0 });
      b.put(PF.chimney, p + (p > 0 ? -6 : 6), 3.6, 48, 0, 1, [1.9, 1.5, 3.2]); b.put(PF.pipelow, p + (p > 0 ? -9 : 9), 3.6, 54, 0, .8, [4.2, 1, .85]);
      const q = Math.max(-7, Math.min(7, p + pick([-4, 4]))); b.fishline(50, 3, 2, 3.6, s => p + (q - p) * (s - 48) / 6); b.pads.length < 2 && b.pad(q, 3.6, 55.2, { s: 78, y: 0, H: 2.4, n: 5 }, 5); b.box('metal', 0, 0, 58.4, 52, .02, .2, { hit: 0 }); b.px = q; b.path = () => q;
    },
    slants(b) { // two tilted shed roofs, like the video
      b.begin(96, b.px, 5); roofs.floor(b, 0, 96); roofs.sides(b, 0, 96); const p = Math.max(-5, Math.min(5, b.px)); b.pad(p, 0, 18, { s: 42, y: 4, H: 5, dx: 0 }, 5); 
      b.slant('stone', p, 49, 13, 18, 0, [2.6, 5, 2.2, 4.6], { top: 'roof' }); b.box('white', p + 2.6, 0, 39.9, 1.9, 2.5, .2, { tint: '#4a2f26', hit: 0 }); b.slant('brick', p - 13.4, 52, 13, 16, 0, [4.6, 2.2, 4.4, 2], { top: 'roof' }); b.slant('brick', p + 14, 51, 14, 12, 0, [2.4, 3.8, 2.4, 3.8], { top: 'roof' });
      for (let i = 0; i < 5; i++) b.fish.push([p - i * .8, 4.7 - i * .2, 45 + i * 2.6]); b.path = () => p - 2; scatter(b, 74, 92, 8, (x, s) => roofs.clutter(b, x, s), 1.6, 2); b.px = p - 2; b.exitY = -2.6; roofs.ledge(b);
    },
    slalom(b) { // tall stone blocks
      b.begin(96, b.px, 7, 24); roofs.floor(b, 0, 96); roofs.sides(b, 0, 96); for (let s = 16; s < 92; s += 24 - b.d * 5) { const p = b.path(s), gap = 3.9 - b.d * .7, h = rr(3, 10), h2 = rr(3, 10), w1 = Math.max(3, p - gap + 12), w2 = Math.max(3, 12 - p - gap); b.box('stone', p - gap - w1 / 2, 0, s, w1, h, rr(4, 9), { top: 'roof' }); b.box(R() < .4 ? 'brick' : 'stone', p + gap + w2 / 2, 0, s + rr(-2, 2), w2, h2, rr(4, 9), { top: 'roof' }); }
      b.fishline(8, 32, 2.6); b.px = b.path(96); b.exitY = -2.6; roofs.ledge(b);
    },
    kitchen,
  },
  order: ['open', 'hut', 'slalom', 'kitchen', 'slants', 'open', 'hut', 'slalom', 'slants'],
};

// ================= 2. snow farm =================
const hills = (b, L, amp) => { const p = rr(0, 6), q = rr(0, 6); return (x, s) => { const e = Math.sin(Math.PI * Math.min(1, Math.max(0, s / L))) ** 2, t = Math.max(0, Math.abs(x) - 13); return amp * e * (Math.sin(s * .13 + p) + .5 * Math.sin(s * .07 + x * .12 + q)) + t * t * .012; }; };
const snowtint = (x, s) => .93 + .07 * Math.sin(x * .4 + s * .15);
const farm = {
  id: 'farm', name: 'Snow Farm', short: 'Farm', wall: 'barn', surf: 'snow', fog: '#cfe5fa', near: 70, far: 340, sunC: '#fff2dc', sunI: 2.5, hemi: ['#a9cdff', '#c3d2f2', 1.5], sunD: [.6, .75, .3], top: '#2f86dc',
  floor(b, a, z, f = flat) { b.f = f; b.ground(-42, 42, a, z, f, 'snow', 'snow', { nx: 28, ns: Math.ceil((z - a) / 3), shade: snowtint }); },
  ledge(b) { b.box('snow', 0, b.exitY - 3, b.len - .4, 84, -b.exitY + 2.98, .8, { hit: 0, tint: '#c4d6f4', dark: .9 }); },
  sides(b, a, z) {
    const f = b.f || flat; for (const sd of [-1, 1]) for (let s = a + 4; s < z; s += rr(7, 12)) { const x = sd * rr(16, 34), k = R(), y = f(x, s) - .1; if (k < .55) b.put(pick(PF.trees), x, y, s, rr(0, 6), rr(.9, 1.6)); else if (k < .65) b.put(PF.silo, x + sd * 6, y, s); else if (k < .75) b.put(PF.windmill, x + sd * 3, y, s, 0, 1.2); else if (k < .88) farm.barn(b, x + sd * 9, y, s + 2, 9, 5.5, 13); else b.put(PF.hay, x, y, s, 0, rr(.8, 1.3)); }
    for (const sd of [-1, 1]) for (let s = a + 3; s < z; s += 6.4) if (R() < .6) b.put(PF.panel, sd * 14, f(sd * 14, s), s, 1.57, 1);
  },
  barn(b, x, y, s, w, h, d, solid) { // closed barn, snowy gable
    b.box('barn', x, y, s, w, h, d, { hit: solid ? 1 : 0, dark: .7 }); const t = h + w * .5, a = [x - w / 2 - .5, y + h - .3], c = [x, y + t], e = [x + w / 2 + .5, y + h - .3], z0 = -(s - d / 2 - .5), z1 = -(s + d / 2 + .5), W = [.92, .95, 1], q = [.7, .8, .98];
    b.quad('white', [a[0], a[1], z0], [c[0], c[1], z0], [c[0], c[1], z1], [a[0], a[1], z1], [0, 0], [0, 0], [0, 0], [0, 0], W); b.quad('white', [c[0], c[1], z0], [e[0], e[1], z0], [e[0], e[1], z1], [c[0], c[1], z1], [0, 0], [0, 0], [0, 0], [0, 0], W);
    for (const z of [z0 - .5, z1 + .5]) b.tri('barn', [x - w / 2, y + h, z], [x + w / 2, y + h, z], [x, y + t - .4, z], [0, 0], [w / 5, 0], [w / 10, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [0, 0, z === z0 - .5 ? 1 : -1]);
    const f = z0 - .5 + .08, tr = (px, py, ww, hh, r = 0) => b.geo('white', new THREE_.BoxGeometry(ww, hh, .16), '#f6f9ff', { pos: [px, py, f], rot: [0, 0, r] }); tr(x, y + h, w, .3); tr(x - w / 2 + .15, y + h / 2, .3, h); tr(x + w / 2 - .15, y + h / 2, .3, h); const dw = w * .34; b.geo('white', new THREE_.BoxGeometry(dw, h * .66, .1), '#16305c', { pos: [x, y + h * .33, f] }); for (const r of [.86, -.86]) tr(x, y + h * .33, Math.hypot(dw, h * .6), .2, r * Math.atan2(h * .6, dw) / .8); b.geo('white', new THREE_.BoxGeometry(1.3, 1.3, .14), '#f6f9ff', { pos: [x, y + h + w * .15, f] }); b.geo('white', new THREE_.BoxGeometry(.9, .9, .2), '#25405f', { pos: [x, y + h + w * .15, f] });
    for (const m of [1, -1]) b.quad('white', [m > 0 ? a[0] : c[0], (m > 0 ? a[1] : c[1]) - .5, z0], [m > 0 ? c[0] : e[0], (m > 0 ? c[1] : e[1]) - .5, z0], [m > 0 ? c[0] : e[0], (m > 0 ? c[1] : e[1]), z0], [m > 0 ? a[0] : c[0], (m > 0 ? a[1] : c[1]), z0], [0, 0], [0, 0], [0, 0], [0, 0], q);
  },
  clutter(b, x, s) { const y = b.f(x, s) - .1, k = R(); if (k < .3) b.put(pick(PF.trees), x, y, s, rr(0, 6), 1, [1.3, 1.3, 5]); else if (k < .5) b.put(PF.tractor, x, y, s, pick([0, Math.PI, .4]), 1, [2.7, 4.2, 3.4]); else if (k < .68) b.put(PF.hay, x, y, s, 0, .9, [3.9, 3.9, 2.3]); else if (k < .84) b.brk(PF.snowman, x, y, s, 1.5, 1.4, 2.8, 'snow', 0); else b.brk(PF.pumpkin, x, y, s, 1.2, 1.2, 1, 'pumpkin', rr(-.5, .5), 1.4); },
  chunks: {
    field(b) { b.begin(96, b.px); farm.floor(b, 0, 96, hills(b, 96, .9)); farm.sides(b, 0, 96); scatter(b, 12, 90, 10 - b.d * 3, (x, s) => farm.clutter(b, x, s), 2, 2); pinch(b, 45, (x, s) => b.brk(PF.snowman, x, b.f(x, s) - .1, s, 1.5, 1.4, 2.8, 'snow')); b.fishline(14, 9, 2.6, s => b.f(b.path(s), s)); b.fishline(60, 9, 2.6, s => b.f(b.path(s), s)); b.px = b.path(96); },
    gate(b) { // archway, pad, drop
      b.begin(100, b.px, 6); farm.floor(b, 0, 52); farm.sides(b, 0, 48); b.funnel = [4, 26, 0]; b.put(PF.arch, 0, 0, 28); b.solid(-5, 28, 1.4, 1.4, 0, 7); b.solid(5, 28, 1.4, 1.4, 0, 7); for (let x = 8; x < 30; x += 3) for (const s of [-1, 1]) b.put(PF.panel, s * x, 0, 28);
      b.pad(0, 0, 36, { s: 74, y: -4.5, H: 5, n: 8 }, 5.4); b.box('snow', 0, -8, 51.6, 84, 7.98, .8, { hit: 0, tint: '#c4d6f4', dark: .9 }); const f = hills(b, 100, 0); b.f = () => -4.5; b.ground(-42, 42, 52, 100, () => -4.5, 'snow', 'snow', { nx: 20, ns: 12, shade: snowtint }); farm.sides(b, 54, 100); b.path = () => 0; scatter(b, 60, 96, 9, (x, s) => farm.clutter(b, x, s), 2, 2); b.exitY = -4.5; b.px = 0; },
    sheds(b) { // pad on a shed roof, over a tractor
      b.begin(110, b.px, 5); farm.floor(b, 0, 110); farm.sides(b, 0, 110); const p = Math.max(-5, Math.min(5, b.px)), q = p > 0 ? p - 6 : p + 6; b.pad(p, 0, 16, { s: 38, y: 3.6, H: 4.4 }, 5);
      for (const [x, s, h] of [[p, 42, 3.6], [q, 74, 3]]) { b.box('white', x, h - .35, s, 9, .35, 14, { tint: '#f3f8ff', dark: .8 }); b.box('darkwood', x, h - .6, s, 8.6, .25, 13.6, { hit: 0 }); for (const a of [-3.9, 3.9]) for (const c of [-6, 0, 6]) b.box('darkwood', x + a, 0, s + c, .45, h - .5, .45); }
      b.pad(p, 3.6, 46, { s: 71, y: 3, H: 4, dx: q - p }, 5); b.put(PF.tractor, p, 0, 58, 1.2, 1, [4, 3, 3.4]); b.put(PF.hay, q, 0, 57, 0, .9, [3.9, 3.9, 2.3]); b.fishline(74, 3, 2.4, 3, () => q); b.path = () => q; scatter(b, 88, 106, 8, (x, s) => farm.clutter(b, x, s), 2, 2); b.fishline(88, 6, 2.4, 0, () => q); b.px = q; },
    pond(b) { // skim the water, hop the ice island
      b.begin(120, b.px, 8); farm.floor(b, 0, 26); farm.sides(b, 0, 24); b.ground(-60, 60, 26, 100, () => -.5, 'water', 'water', { nx: 4, ns: 5, tint: '#1f74bb' }); farm.floor(b, 100, 120); farm.sides(b, 104, 120);
      for (const sd of [-1, 1]) for (let s = 28; s < 100; s += rr(6, 10)) { const x = sd * rr(17, 27); if (R() < .6) b.put(pick(PF.rocks), x, -.9, s, rr(0, 6), rr(1.6, 2.8)); else { b.geo('white', blob(3, 1, .1, .16), '#f3f8ff', { pos: [x, -.5, -s] }); b.put(pick(PF.trees), x, -.3, s, 0, 1.1); } }
      b.slant('snow', 0, 100, 84, 3, -1, [-.5, -.5, 0, 0], { surf: 'snow', ramp: 1 });
      const p = b.path(56); b.geo('white', blob(5.4, 2, .07, .12), '#f3f8ff', { pos: [p, -.55, -56] }); b.solid(p, 56, 8, 8, -1, -.08, 'snow'); b.pad(p, -.1, 57, { s: 86, y: -.5, H: 5 }, 5);
      scatter(b, 32, 48, 8, (x, s) => b.put(pick(PF.rocks), x, -.9, s, rr(0, 6), 1.3, [3, 2.6, 2]), 2, 2); scatter(b, 64, 96, 9 - b.d * 3, (x, s) => R() < .5 ? b.brk(PF.crate, x, -.8, s, 1.4, 1.4, 1.3, 'wood', .4) : b.put(pick(PF.rocks), x, -.9, s, rr(0, 6), 1.3, [3, 2.6, 2]), 2, 2); b.fishline(30, 8, 2.6, -.5); b.fishline(88, 4, 2.6, -.5); b.px = b.path(120); },
    barnrun(b) { // smash the fence, through the barn
      b.begin(118, b.px, 6, 24); farm.floor(b, 0, 118); farm.sides(b, 0, 34); farm.sides(b, 82, 118); for (let x = -12; x <= 12; x += 3) b.brk(PF.panel, x, 0, 20, 3, .4, 1.4, 'wood'); b.fishline(8, 4, 2.6, 0, () => 0); b.funnel = [22, 38, 0];
      const w = 17, h = 7.5, s0 = 42, s1 = 80, c = 61, L = 38; b.ground(-8.3, 8.3, s0, s1, () => .01, 'snow', 'snow', { tint: '#b7c3e6', hit: 0 }); for (const s of [-1, 1]) { b.box('barn', s * (w / 2), 0, c, .5, h, L, { dark: .7 }); b.box('barnin', s * (w / 2 - .3), 0, c, .1, h, L - .4, { hit: 0, dark: .5 }); }
      for (const s of [s0, s1]) { for (const m of [-1, 1]) { b.box('barn', m * 6.75, 0, s, 3.5, h, .5); b.box('white', m * 5, 0, s - .3, .35, 5.8, .3, { hit: 0, tint: '#f6f9ff' }); b.hexa('barn', m * 6.7, s - 2.2, .3, 4.4, 0, [5.4, 5.4, 5.4, 5.4]); } b.box('barn', 0, 5.6, s, 10, h - 5.6, .5); b.box('white', 0, 5.5, s - .3, 10, .35, .3, { hit: 0, tint: '#f6f9ff' }); b.tri('barn', [-w / 2, h, -s], [w / 2, h, -s], [0, h + 7, -s], [0, 0], [3.4, 0], [1.7, 1.4], [1, 1, 1], [1, 1, 1], [1, 1, 1]); b.box('white', 0, h + 1.6, s - .1, 2, 2, .3, { hit: 0, tint: '#dfeaf9' }); }
      for (const m of [-1, 1]) { const A = [m * (w / 2 + .8), h - .6], C = [0, h + 7.3]; const o = m > 0; b.quad('white', ...(o ? [[C[0], C[1], -s0 + 1], [A[0], A[1], -s0 + 1], [A[0], A[1], -s1 - 1], [C[0], C[1], -s1 - 1]] : [[A[0], A[1], -s0 + 1], [C[0], C[1], -s0 + 1], [C[0], C[1], -s1 - 1], [A[0], A[1], -s1 - 1]]), [0, 0], [0, 0], [0, 0], [0, 0], [.92, .95, 1]); b.quad('barnin', [A[0], A[1] - .3, -s0], [C[0], C[1] - .3, -s0], [C[0], C[1] - .3, -s1], [A[0], A[1] - .3, -s1], [0, 0], [2, 0], [2, 8], [0, 8], [.5, .45, .42], undefined, undefined, undefined, [-m * .6, -.8, 0]); }
      for (let s = s0 + 4; s < s1; s += 8) b.box('darkwood', 0, h, s, w - .5, .4, .4, { hit: 0, tint: '#7a5a48' }); b.path = s => s < 42 || s > 76 ? 0 : Math.sin((s - 42) / 9) * 3; for (let s = 48; s < 78; s += 9 - b.d * 2) { const p = b.path(s), m = p > 0 ? -1 : 1; b.put(PF.balesnow, p + m * 4.2, 0, s, 0, 1, [2, 1.4, 1.6]); b.put(PF.bale, m * 7, 0, s, 0, 1, [2, 1.4, 1.4]); b.put(PF.bale, m * 6.6, 1.3, s, .2, 1); } b.fishline(44, 13, 2.7); const y = 0;
      for (const x of [-5.4, 0, 5.4]) b.pad(x, y, 97, { s: 125, y: 0, H: 4.4, n: 5 }, 4); b.px = 0; },
  },
  order: ['gate', 'field', 'sheds', 'pond', 'field', 'barnrun', 'gate', 'sheds', 'field', 'pond'],
};
let THREE_; export const setThree = t => { THREE_ = t; };

// ================= 3. acid castle =================
const tiki = {
  id: 'tiki', name: 'Acid Castle', short: 'Castle', wall: 'castle', surf: 'ice', fog: '#8d93ab', near: 55, far: 300, sunC: '#ffd9c4', sunI: 2, hemi: ['#c9c0e6', '#4f7a72', 1.6], sunD: [-.5, .7, .5], top: '#4b4a6b',
  floor(b, a, z, f = flat) { b.f = f; b.ground(-15, 15, a, z, f, 'ice', 'ice', { nx: 10, ns: Math.ceil((z - a) / 4), tint: '#dbe9f8' }); for (const s of [-1, 1]) { const g = (x, q) => f(x, q) + (Math.abs(x) - 13) * .16; s < 0 ? b.ground(-44, -13, a, z, g, 'snow', 'snow', { nx: 6, ns: 6, tint: '#dfe6f6' }) : b.ground(13, 44, a, z, g, 'snow', 'snow', { nx: 6, ns: 6, tint: '#dfe6f6' }); } },
  ledge(b) { b.box('rock', 0, b.exitY - 3, b.len - .4, 88, -b.exitY + 2.98, .8, { hit: 0 }); },
  sides(b, a, z, y0 = 0) { for (const sd of [-1, 1]) for (let s = a + 3; s < z; s += rr(5, 9)) { const x = sd * rr(15, 21), k = R(), y = y0 + (Math.abs(x) - 13) * .16 - .1; if (k < .5) b.put(pick(PF.palms), x, y, s, rr(0, 6), rr(.85, 1.25)); else if (k < .75) b.put(pick(PF.rocks), x, y - .4, s, rr(0, 6), rr(1.8, 3.4)); else b.put(PF.fern, x, y, s, rr(0, 6), 1.4); if (R() < .35) b.put(PF.tower, sd * rr(31, 40), y0 - 1, s, 0, rr(.9, 1.5)); if (R() < .4) b.put(pick(PF.rocks), sd * rr(25, 32), y0, s, rr(0, 6), rr(5, 8)); } },
  clutter(b, x, s) { const y = b.f(x, s), k = R(); if (k < .32) b.put(pick(PF.rocks), x, y - .3, s, rr(0, 6), 1.25, [3, 2.6, 2.3]); else if (k < .55) b.put(PF.totem, x, y, s, 0, 1, [1.8, 1.8, 5.8]); else if (k < .8) b.put(pick(PF.palms), x, y, s, rr(0, 6), 1, [1, 1, 6]); else b.brk(PF.crate, x, y, s, 1.4, 1.4, 1.3, 'wood', rr(0, 1)); },
  acid(b, a, z, y) { b.quad('acid', [-70, y, -a], [70, y, -a], [70, y, -z], [-70, y, -z], [0, 0], [0, 0], [0, 0], [0, 0], [1, 1, 1]); for (const sd of [-1, 1]) for (let s = a; s < z; s += 9) { b.put(pick(PF.rocks), sd * rr(24, 27), y + 1, s + 4, rr(0, 6), rr(5.5, 7.5)); b.put(pick(PF.palms), sd * rr(23, 28), y + 12, s + rr(0, 8), rr(0, 6), 1.1); if (R() < .5) b.put(PF.tower, sd * rr(36, 42), y, s, 0, 1.5); b.put(PF.fern, sd * rr(19, 22), y + 8, s, 0, 2); } b.acidY = y; },
  chunks: {
    ice(b) { b.begin(92, b.px); tiki.floor(b, 0, 92); tiki.sides(b, 0, 92); scatter(b, 12, 88, 10 - b.d * 3, (x, s) => tiki.clutter(b, x, s), 1.8, 2, 11); pinch(b, 40, (x, s) => b.put(PF.totem, x, 0, s, 0, 1, [1.8, 1.8, 5.8])); pinch(b, 70, (x, s) => b.put(PF.totem, x, 0, s, 0, 1, [1.8, 1.8, 5.8])); b.fishline(14, 9); b.fishline(58, 9); b.px = b.path(92); if (R() < .5) { b.exitY = -3; tiki.ledge(b); } },
    arch(b) { // stone arch, pad, cliff
      b.begin(96, b.px, 6); b.funnel = [4, 26, 0]; tiki.floor(b, 0, 46); tiki.sides(b, 0, 44); b.put(PF.sarch, 0, 0, 27); b.solid(-7, 27, 2.6, 2.4, 0, 7); b.solid(7, 27, 2.6, 2.4, 0, 7); for (const s of [-1, 1]) for (const x of [10, 13, 16, 20]) b.put(pick(PF.rocks), s * x, -.4, 27, x, 1.9, [3.6, 3, 4]);
      b.pad(0, 0, 36, { s: 68, y: -6, H: 4.4, n: 8 }, 5.4); b.box('rock', 0, -9, 45.6, 88, 8.98, .8, { hit: 0 }); const g = () => -6; b.f = g; b.ground(-15, 15, 46, 96, g, 'ice', 'ice', { nx: 6, ns: 8, tint: '#dbe9f8' }); b.ground(-44, -14.9, 46, 96, g, 'snow', 'snow', { nx: 4, ns: 4 }); b.ground(14.9, 44, 46, 96, g, 'snow', 'snow', { nx: 4, ns: 4 }); tiki.sides(b, 50, 96, -6); b.path = () => 0; scatter(b, 60, 92, 9, (x, s) => tiki.clutter(b, x, s), 1.8, 2); b.px = 0; b.exitY = -6; },
    acid(b) { // hop the columns
      const n = 3 + (b.d > .5 ? 1 : 0), gap = 27; b.begin(40 + n * gap, b.px, 5); const y = -9; tiki.floor(b, 0, 22); tiki.sides(b, 0, 18); b.box('rock', 0, y, 21.6, 88, -y - .02, .8, { hit: 0 }); tiki.acid(b, 22, 24 + n * gap, y);
      let x = Math.max(-5, Math.min(5, b.px)), s = 14; b.pad(x, 0, s, { s: 22 + gap * .5 - 1.6, y: 0, H: 4.2, n: 5 }, 5.4);
      for (let i = 0; i < n; i++) { const c = 22 + gap * (i + .5) + 1.5; const last = i === n - 1; let nx = Math.max(-7, Math.min(7, x + (R() < .5 ? -1 : 1) * rr(2, 3.5 + b.d * 3))); b.geo('rock', new THREE_.CylinderGeometry(6, 5.4, 1.3, 16), '#8f7f7c', { pos: [x, -.66, -c], uv: 2 }); b.geo('rock', new THREE_.CylinderGeometry(3.4, 1.9, 9, 10), '#6d605f', { pos: [x, -5.6, -c], uv: 2 }); b.solid(x, c, 10.4, 10.4, -1.3, 0, 'stone'); b.put(PF.totem, x + (nx > x ? -4.6 : 4.6), 0, c + 1.5, 0, 1, [1.6, 1.6, 5.8]);
        if (i > 0) for (let k = 0; k < 2; k++) b.fish.push([x, .9, c - 4 + k * 2]); b.pad(x, 0, c + 2, { s: last ? 32 + n * gap : c + gap - 4, y: 0, H: 4.2, dx: last ? 0 : nx - x, n: 5 }, 5.6); if (!last) x = nx; }
      const e = 24 + n * gap; b.ground(-44, 44, e, b.len, flat, 'ice', 'ice', { nx: 6, ns: 3, tint: '#dbe9f8' }); b.box('rock', 0, y, e + .4, 88, -y - .02, .8, { hit: 0 }); b.px = x; },
    wall(b) { // ride the top of the ruined wall, or drop off it
      b.begin(110, b.px, 5); tiki.floor(b, 0, 110); tiki.sides(b, 0, 110); const p = Math.max(-5, Math.min(5, b.px)); b.pad(p, 0, 14, { s: 36, y: 4, H: 4.6 }, 5); b.box('castle', p, 0, 58, 6.4, 4, 52, { surf: 'stone' }); b.box('white', p, 4, 58, 5.4, .05, 51.6, { tint: '#e9f1fc', hit: 0 }); for (let s = 34; s < 84; s += 4) for (const m of [-1, 1]) b.box('castle', p + m * 3.5, 2.6, s, .8, 1.9, 1.8, { hit: 0 });
      b.fishline(38, 6, 2.6, 4, () => p); b.brk(PF.crate, p - 1.6, 4, 56, 1.4, 1.4, 1.3, 'wood'); b.brk(PF.crate, p + 1.6, 4, 66, 1.4, 1.4, 1.3, 'wood'); b.pad(p, 4, 78, { s: 104, y: 0, H: 3.4 }, 5); b.path = () => p; scatter(b, 24, 80, 11, (x, s) => tiki.clutter(b, x, s), 3.4, 2); b.px = p; },
    snake(b) { // rock slalom under arches
      b.begin(100, b.px, 7, 25); tiki.floor(b, 0, 100); tiki.sides(b, 0, 100); for (let s = 18; s < 96; s += 22 - b.d * 5) { const p = b.path(s), g = 5; b.put(PF.totem, p - g, 0, s, 0, 1.1, [1.9, 1.9, 6]); b.put(PF.totem, p + g, 0, s, 0, 1.1, [1.9, 1.9, 6]); for (const m of [-1, 1]) for (let x = g + 3.4; Math.abs(p + m * x) < 14; x += 3.6) b.put(pick(PF.rocks), p + m * x, -.4, s, x, 1.5, [3.4, 3, 2.7]); b.geo('darkwood', new THREE_.BoxGeometry(g * 2 + 2, .6, .8), '#b5643e', { pos: [p, 6.6, -s] }); } b.fishline(8, 34, 2.6); b.px = b.path(100); },
  },
  order: ['arch', 'ice', 'acid', 'wall', 'snake', 'acid', 'ice', 'wall', 'arch', 'acid'],
};

export const WORLDS = [roofs, farm, tiki];
