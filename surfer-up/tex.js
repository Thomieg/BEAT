// Every picture in the game is painted here at load time. No image files.
import * as THREE from './three.module.min.js';

let seed = 7;
export const srand = s => { seed = s; };
export const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const rr = (a, b) => a + R() * (b - a);
export const pick = a => a[Math.floor(R() * a.length)];

function cv(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const rgb = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

// Soft tiling blotches: the hand-painted look
function blotch(x, W, H, n, r0, r1, cols, a) {
  for (let i = 0; i < n; i++) {
    const cx = R() * W, cy = R() * H, r = rr(r0, r1), c = pick(cols);
    for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) {
      if (cx + dx + r < 0 || cx + dx - r > W || cy + dy + r < 0 || cy + dy - r > H) continue;
      const g = x.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, r);
      g.addColorStop(0, rgb(...c, a)); g.addColorStop(1, rgb(...c, 0));
      x.fillStyle = g; x.fillRect(cx + dx - r, cy + dy - r, r * 2, r * 2);
    }
  }
}
function grain(x, W, H, amt) {
  const d = x.getImageData(0, 0, W, H), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (R() - .5) * amt; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
  x.putImageData(d, 0, 0);
}

const P = {
  metal(x, S) { // wet standing-seam roof
    x.fillStyle = '#4b5058'; x.fillRect(0, 0, S, S);
    blotch(x, S, S, 90, 20, 110, [[98, 92, 92], [40, 48, 60], [120, 112, 110], [52, 60, 74]], .35);
    for (let i = 0; i < 4; i++) { const u = i * S / 4 + S / 8; x.fillStyle = 'rgba(16,18,24,.75)'; x.fillRect(u, 0, 3, S); x.fillStyle = 'rgba(190,196,205,.28)'; x.fillRect(u + 3, 0, 2, S); }
    for (let i = 0; i < 4; i++) { const v = rr(0, S), u = i * S / 4 + S / 8; x.fillStyle = 'rgba(16,18,24,.55)'; x.fillRect(u, v, S / 4, 2); }
    grain(x, S, S, 16);
  },
  stone(x, S) {
    x.fillStyle = '#b3a28d'; x.fillRect(0, 0, S, S);
    const h = S / 6;
    for (let r = 0; r < 6; r++) for (let c = -1; c < 4; c++) {
      const w = S / 3, X = c * w + (r % 2 ? w / 2 : 0), t = rr(-22, 22);
      x.fillStyle = rgb(176 + t, 160 + t, 138 + t * .9); x.fillRect(X + 1, r * h + 1, w - 2, h - 2);
      x.fillStyle = 'rgba(255,240,215,.22)'; x.fillRect(X + 1, r * h + 1, w - 2, 3);
      x.fillStyle = 'rgba(50,38,30,.45)'; x.fillRect(X, r * h + h - 2, w, 2); x.fillRect(X, r * h, 2, h);
    }
    blotch(x, S, S, 70, 14, 80, [[90, 78, 70], [214, 196, 168], [120, 104, 92]], .22); grain(x, S, S, 22);
  },
  brick(x, S) {
    x.fillStyle = '#a99a88'; x.fillRect(0, 0, S, S);
    const h = S / 14;
    for (let r = 0; r < 14; r++) for (let c = -1; c < 8; c++) {
      const w = S / 7, X = c * w + (r % 2 ? w / 2 : 0);
      if (R() < .2) continue;
      const t = rr(-25, 25); x.fillStyle = rgb(150 + t, 74 + t * .6, 60 + t * .5); x.fillRect(X + 2, r * h + 2, w - 4, h - 4);
      x.fillStyle = 'rgba(255,205,180,.18)'; x.fillRect(X + 2, r * h + 2, w - 4, 2);
    }
    blotch(x, S, S, 26, 14, 60, [[190, 174, 152], [70, 50, 46]], .4); grain(x, S, S, 26);
  },
  roof(x, S) {
    x.fillStyle = '#a89c8f'; x.fillRect(0, 0, S, S);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { const t = rr(-14, 14), w = S / 4, h = S / 5; x.fillStyle = rgb(166 + t, 152 + t, 140 + t); x.fillRect(c * w + (r % 2) * 10, r * h, w - 2, h - 2); }
    blotch(x, S, S, 60, 20, 90, [[110, 100, 98], [205, 190, 172], [90, 88, 96]], .3); grain(x, S, S, 18);
  },
  facade(x, S) { // one storey, two windows
    x.fillStyle = '#c9b79a'; x.fillRect(0, 0, S, S);
    blotch(x, S, S, 40, 20, 110, [[150, 132, 112], [226, 210, 180], [120, 108, 98]], .25);
    x.fillStyle = '#a08e78'; x.fillRect(0, S - 26, S, 12); x.fillStyle = '#e2d3b6'; x.fillRect(0, S - 32, S, 7); x.fillStyle = 'rgba(40,30,24,.5)'; x.fillRect(0, S - 14, S, 4);
    for (const u of [.25, .75]) {
      const w = S * .2, h = S * .5, X = u * S - w / 2, Y = S * .24;
      x.fillStyle = '#e3d5ba'; x.fillRect(X - 14, Y - 14, w + 28, h + 24); x.fillStyle = 'rgba(60,46,36,.5)'; x.fillRect(X - 14, Y + h + 10, w + 28, 4);
      x.beginPath(); x.moveTo(X - 22, Y - 16); x.lineTo(X + w / 2, Y - 42); x.lineTo(X + w + 22, Y - 16); x.fillStyle = '#d9c9ab'; x.fill(); x.strokeStyle = 'rgba(60,46,36,.55)'; x.lineWidth = 3; x.stroke();
      const g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, '#7f97ad'); g.addColorStop(.5, '#3d4c5c'); g.addColorStop(1, '#2a323d'); x.fillStyle = g; x.fillRect(X, Y, w, h);
      x.fillStyle = '#efe6d2'; x.fillRect(X + w / 2 - 3, Y, 6, h); x.fillRect(X, Y + h * .34, w, 5); x.strokeStyle = '#efe6d2'; x.lineWidth = 5; x.strokeRect(X, Y, w, h);
    }
    grain(x, S, S, 14);
  },
  glassb(x, S) {
    x.fillStyle = '#2f4354'; x.fillRect(0, 0, S, S);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const t = rr(-18, 30); x.fillStyle = R() < .12 ? '#e6d79c' : rgb(66 + t, 92 + t, 112 + t); x.fillRect(c * S / 8 + 3, r * S / 8 + 3, S / 8 - 5, S / 8 - 6); }
  },
  wood(x, S) {
    x.fillStyle = '#a96f3f'; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 8; i++) {
      const t = rr(-20, 20), w = S / 8; x.fillStyle = rgb(172 + t, 112 + t * .8, 62 + t * .6); x.fillRect(i * w, 0, w - 2, S);
      for (let k = 0; k < 12; k++) { x.fillStyle = rgb(90, 50, 24, rr(.05, .2)); x.fillRect(i * w + rr(2, w - 5), 0, rr(1, 3), S); }
      x.fillStyle = 'rgba(50,26,12,.6)'; x.fillRect(i * w + w - 3, 0, 3, S); x.fillRect(i * w, rr(0, S), w, 3);
    }
    blotch(x, S, S, 18, 30, 90, [[255, 205, 140], [90, 50, 30]], .16); grain(x, S, S, 14);
  },
  barnin(x, S) {
    x.fillStyle = '#46352c'; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 8; i++) { const t = rr(-9, 9), w = S / 8; x.fillStyle = rgb(74 + t, 56 + t, 47 + t); x.fillRect(i * w, 0, w - 3, S); for (let k = 0; k < 8; k++) { x.fillStyle = rgb(24, 16, 12, .25); x.fillRect(i * w + rr(2, w - 4), 0, 1.5, S); } }
    grain(x, S, S, 12);
  },
  barn(x, S) {
    x.fillStyle = '#2458a6'; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 8; i++) { const t = rr(-12, 12), w = S / 8; x.fillStyle = rgb(38 + t, 92 + t, 172 + t); x.fillRect(i * w, 0, w - 4, S); x.fillStyle = 'rgba(8,24,60,.65)'; x.fillRect(i * w + w - 4, 0, 4, S); x.fillStyle = 'rgba(150,200,255,.25)'; x.fillRect(i * w, 0, 2, S); }
    blotch(x, S, S, 16, 30, 90, [[16, 44, 96], [90, 150, 220]], .2);
  },
  barnred(x, S) {
    x.fillStyle = '#a5352d'; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 8; i++) { const t = rr(-12, 12), w = S / 8; x.fillStyle = rgb(176 + t, 58 + t, 48 + t); x.fillRect(i * w, 0, w - 4, S); x.fillStyle = 'rgba(50,8,8,.6)'; x.fillRect(i * w + w - 4, 0, 4, S); }
  },
  snow(x, S) {
    x.fillStyle = '#eef4ff'; x.fillRect(0, 0, S, S);
    blotch(x, S, S, 150, 8, 60, [[205, 220, 248], [255, 255, 255], [222, 232, 252]], .4);
    for (let i = 0; i < 260; i++) { x.fillStyle = 'rgba(176,198,240,.28)'; const a = R() * S, b = R() * S; x.beginPath(); x.ellipse(a, b, rr(3, 9), rr(1.5, 4), rr(-.4, .4), 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(a, b - 3, rr(3, 9), rr(1, 3), 0, 0, 7); x.fill(); }
  },
  ice(x, S) {
    x.fillStyle = '#8fb6dc'; x.fillRect(0, 0, S, S);
    blotch(x, S, S, 90, 20, 120, [[96, 142, 190], [176, 208, 236], [120, 168, 214], [214, 232, 246]], .4);
    for (let i = 0; i < 11; i++) {
      let a = R() * S, b = R() * S, t = R() * 6.28; x.strokeStyle = `rgba(240,250,255,${rr(.3, .8)})`; x.lineWidth = rr(1, 3.5); x.beginPath(); x.moveTo(a, b);
      for (let k = 0; k < 9; k++) { t += rr(-.5, .5); a += Math.cos(t) * 32; b += Math.sin(t) * 32; x.lineTo(a, b); } x.stroke();
    }
  },
  rock(x, S) {
    x.fillStyle = '#6d727b'; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 90; i++) { const a = R() * S, b = R() * S, r = rr(16, 54), t = rr(-32, 34); x.fillStyle = rgb(110 + t, 116 + t, 126 + t, .75); x.beginPath(); for (let k = 0; k < 6; k++) { const q = k / 6 * 6.28 + rr(-.3, .3); x.lineTo(a + Math.cos(q) * r * rr(.6, 1), b + Math.sin(q) * r * rr(.6, 1)); } x.closePath(); x.fill(); x.strokeStyle = 'rgba(28,30,40,.45)'; x.lineWidth = 2; x.stroke(); }
    grain(x, S, S, 20);
  },
  castle(x, S) {
    x.fillStyle = '#59626f'; x.fillRect(0, 0, S, S);
    const h = S / 8;
    for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) { const w = S / 4, X = c * w + (r % 2 ? w / 2 : 0), t = rr(-16, 16); x.fillStyle = rgb(92 + t, 103 + t, 120 + t); x.fillRect(X + 2, r * h + 2, w - 4, h - 4); x.fillStyle = 'rgba(236,244,255,.55)'; if (r % 2 === 0) x.fillRect(X + 2, r * h, w - 4, rr(2, 7)); }
    blotch(x, S, S, 30, 20, 80, [[40, 48, 62], [150, 164, 184]], .25); grain(x, S, S, 14);
  },
  tile(x, S) {
    x.fillStyle = '#8d9084'; x.fillRect(0, 0, S, S);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { const t = rr(-9, 9); x.fillStyle = rgb(208 + t, 208 + t, 196 + t); x.fillRect(c * S / 6 + 2, r * S / 6 + 2, S / 6 - 4, S / 6 - 4); x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(c * S / 6 + 2, r * S / 6 + 2, S / 6 - 4, 3); }
    blotch(x, S, S, 16, 20, 90, [[120, 118, 100], [240, 240, 230]], .22); grain(x, S, S, 8);
  },
  plaster(x, S) { x.fillStyle = '#b9bda4'; x.fillRect(0, 0, S, S); blotch(x, S, S, 80, 14, 90, [[150, 156, 134], [206, 210, 188], [126, 126, 108]], .25); grain(x, S, S, 14); },
  concrete(x, S) {
    x.fillStyle = '#8f8478'; x.fillRect(0, 0, S, S);
    blotch(x, S, S, 90, 18, 110, [[70, 62, 56], [180, 166, 146], [104, 96, 92], [200, 176, 140]], .3);
    x.fillStyle = 'rgba(30,24,20,.6)'; x.fillRect(0, 0, S, 4); x.fillStyle = 'rgba(255,236,206,.25)'; x.fillRect(0, 4, S, 3); x.fillStyle = 'rgba(30,24,20,.35)'; x.fillRect(0, S / 2, S, 2); grain(x, S, S, 20);
  },
  hay(x, S) { x.fillStyle = '#c79a4a'; x.fillRect(0, 0, S, S); for (let i = 0; i < 2200; i++) { x.strokeStyle = pick(['#e7c26e', '#a87a30', '#f4dc94', '#8a6226']); x.lineWidth = 1.5; const a = R() * S, b = R() * S; x.beginPath(); x.moveTo(a, b); x.lineTo(a + rr(-14, 14), b + rr(4, 20)); x.stroke(); } },
  darkwood(x, S) { x.fillStyle = '#5a3a28'; x.fillRect(0, 0, S, S); for (let i = 0; i < 60; i++) { x.fillStyle = rgb(rr(40, 130), rr(26, 80), rr(18, 50), .25); x.fillRect(R() * S, 0, rr(2, 12), S); } grain(x, S, S, 18); },
  muc(x, S) { // wet lining, tinted per organ
    x.fillStyle = '#efe3e0'; x.fillRect(0, 0, S, S);
    blotch(x, S, S, 110, 14, 80, [[255, 250, 246], [214, 186, 184], [236, 206, 202], [255, 236, 230]], .4);
    for (let i = 0; i < 16; i++) { let a = R() * S, b = R() * S, q = R() * 6.28, w = rr(1.5, 4); for (let k = 0; k < 16; k++) { q += rr(-.6, .6); const c = a + Math.cos(q) * 17, d = b + Math.sin(q) * 17; x.strokeStyle = `rgba(176,60,80,${.34 - k * .018})`; x.lineWidth = w * (1 - k / 18); for (const o of [-S, 0, S]) for (const e of [-S, 0, S]) { x.beginPath(); x.moveTo(a + o, b + e); x.lineTo(c + o, d + e); x.stroke(); } a = c; b = d; } }
    for (let i = 0; i < 240; i++) { x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.ellipse(R() * S, R() * S, rr(1, 5), rr(1, 2.5), R() * 3, 0, 7); x.fill(); }
  },
  water(x, S) {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, S, S);
    blotch(x, S, S, 60, 20, 90, [[200, 220, 240]], .35);
  },
  pad(x, S) {
    x.fillStyle = '#ffbd1f'; x.fillRect(0, 0, S, S); blotch(x, S, S, 14, 20, 70, [[255, 220, 90], [230, 140, 10]], .3);
    x.strokeStyle = '#c97f08'; x.lineWidth = 12; x.strokeRect(6, 6, S - 12, S - 12);
  },
  white(x, S) { x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); },
};

// metres covered by one repeat of each texture
export const SCALE = { metal: 7, stone: 5, brick: 4, roof: 5, facade: 7, glassb: 12, wood: 5, barnin: 5, barn: 5, barnred: 5, snow: 9, ice: 13, rock: 7, castle: 7, tile: 3.4, plaster: 7, concrete: 6, hay: 3, darkwood: 4, water: 16, muc: 11, pad: 1, white: 1 };

export function makeTextures(aniso) {
  srand(4242); const out = {};
  for (const k in P) {
    const S = k === 'white' ? 8 : 512, [c, x] = cv(S); P[k](x, S);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; out[k] = t;
  }
  return out;
}

// ---- skies: a 180 degree panorama, horizon at 25% from the bottom ----
function clouds(x, W, H, n, cols, y0, y1) {
  for (let i = 0; i < n; i++) {
    const cx = R() * W, cy = rr(y0, y1) * H, w = rr(80, 330), c = pick(cols);
    for (let k = 0; k < 14; k++) for (const o of [-W, 0, W]) { const r = rr(20, 70) * (.5 + cy / H), a = cx + o + rr(-w, w) * .7, b = cy + rr(-22, 14); const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, rgb(...c, .28)); g.addColorStop(1, rgb(...c, 0)); x.fillStyle = g; x.fillRect(a - r, b - r, 2 * r, 2 * r); }
  }
}
function grad(x, W, H, stops) { const g = x.createLinearGradient(0, 0, 0, H); stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, W, H); }
function peaks(x, W, base, h, step, col, snow) {
  let a = 0; const pts = []; while (a < W) { pts.push([a, base - rr(.2, 1) * h]); a += rr(.5, 1.3) * step; }
  x.fillStyle = col; x.beginPath(); x.moveTo(0, base + 300); x.lineTo(0, pts[0][1]); pts.forEach((p, i) => { x.lineTo(p[0], p[1]); const n = pts[i + 1]; if (n) x.lineTo((p[0] + n[0]) / 2, Math.max(p[1], n[1]) + h * .22); }); x.lineTo(W, pts[0][1]); x.lineTo(W, base + 300); x.fill();
  if (snow) for (const p of pts) { x.fillStyle = snow; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0] - step * .12, p[1] + h * .16); x.lineTo(p[0] - 2, p[1] + h * .1); x.lineTo(p[0] + step * .1, p[1] + h * .17); x.fill(); }
}
export const SKY = {
  roofs(x, W, H) {
    const hz = H * .75;
    grad(x, W, H, [[0, '#7f97b4'], [.45, '#aebdcd'], [.75, '#dfe0dd'], [1, '#aeb3b8']]);
    clouds(x, W, H, 34, [[92, 108, 130], [246, 246, 244], [130, 142, 160], [250, 240, 224]], .1, .66);
    for (let i = 0; i < 90; i++) { const w = rr(14, 40), h = rr(12, 70), a = R() * W; x.fillStyle = `rgba(${150 + R() * 24 | 0},${164 + R() * 20 | 0},${180 + R() * 16 | 0},.9)`; x.fillRect(a, hz - h, w, h + 90); }
    for (let i = 0; i < 26; i++) { const w = rr(26, 54), h = rr(70, 190), a = R() * W, t = rr(0, 26); x.fillStyle = rgb(84 + t, 108 + t, 134 + t); x.fillRect(a, hz - h, w, h + 90); for (let r = 0; r < h / 9; r++) for (let c = 0; c < w / 8 - 1; c++) if (R() < .6) { x.fillStyle = rgb(150 + t, 178 + t, 200 + t, .5); x.fillRect(a + 3 + c * 8, hz - h + 4 + r * 9, 5, 5); } }
    // an invented clock tower, dead ahead
    const X = W / 2 + 36, st = (w, y, h, c) => { x.fillStyle = c; x.fillRect(X - w / 2, hz - y - h, w, h); x.fillStyle = 'rgba(40,36,44,.28)'; x.fillRect(X, hz - y - h, w / 2, h); x.fillStyle = 'rgba(60,52,54,.4)'; for (let k = 6; k < w; k += 9) x.fillRect(X - w / 2 + k, hz - y - h + 8, 3, h - 14); };
    x.save(); x.translate(X, hz); x.scale(.62, .62); x.translate(-X, -hz);
    st(150, -60, 130, '#a4998e'); st(98, 60, 90, '#ab9f92'); st(66, 140, 80, '#b1a596'); st(42, 214, 42, '#a89b8d');
    x.fillStyle = '#8c8078'; x.beginPath(); x.moveTo(X - 20, hz - 256); x.lineTo(X, hz - 350); x.lineTo(X + 20, hz - 256); x.fill();
    x.fillStyle = '#efe6cf'; x.beginPath(); x.arc(X, hz - 196, 15, 0, 7); x.fill(); x.strokeStyle = '#463c38'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(X, hz - 206); x.lineTo(X, hz - 196); x.lineTo(X + 7, hz - 192); x.stroke();
    x.restore();
    for (let i = 0; i < 70; i++) { const w = rr(40, 90), h = rr(4, 44), a = R() * W, t = rr(-16, 16); x.fillStyle = rgb(178 + t, 162 + t, 142 + t); x.fillRect(a, hz - h, w, h + 120); x.fillStyle = pick(['#8d4438', '#59606c', '#6f4a42']); x.beginPath(); x.moveTo(a - 3, hz - h); x.lineTo(a + 9, hz - h - 16); x.lineTo(a + w - 9, hz - h - 16); x.lineTo(a + w + 3, hz - h); x.fill(); x.fillStyle = 'rgba(50,50,60,.5)'; for (let k = 8; k < w - 6; k += 13) x.fillRect(a + k, hz - h + 8, 5, 9); }
  },
  farm(x, W, H) {
    const hz = H * .75;
    grad(x, W, H, [[0, '#2f86dc'], [.45, '#6db7f2'], [.75, '#d2ecfd'], [1, '#e8f2ff']]);
    clouds(x, W, H, 9, [[255, 255, 255]], .2, .6);
    peaks(x, W, hz, 210, 190, '#a8c1de', '#f4f9ff'); peaks(x, W, hz + 20, 130, 130, '#c3d6ee', '#ffffff');
    for (let i = 0; i < 160; i++) { const a = R() * W, r = rr(12, 30); x.fillStyle = pick(['#dfeaf9', '#eef5ff', '#cddcf1']); x.beginPath(); x.arc(a, hz + 6, r, 0, 7); x.fill(); }
    x.fillStyle = '#eaf2ff'; x.fillRect(0, hz + 8, W, H);
  },
  tiki(x, W, H) {
    const hz = H * .75;
    grad(x, W, H, [[0, '#4b4a6b'], [.3, '#7d7596'], [.55, '#c3a6b9'], [.75, '#ecd2cf'], [1, '#48667c']]);
    clouds(x, W, H, 26, [[92, 84, 118], [230, 200, 206], [150, 128, 158]], .12, .6);
    peaks(x, W, hz, 180, 260, '#8d86a8'); peaks(x, W, hz + 10, 230, 420, '#4a4763', '#d9d6ea'); 
    const g = x.createLinearGradient(0, hz - 70, 0, hz + 60); g.addColorStop(0, 'rgba(236,214,222,0)'); g.addColorStop(1, 'rgba(120,150,170,1)'); x.fillStyle = g; x.fillRect(0, hz - 70, W, 400);
  },
};
SKY.gut = (x, W, H) => { grad(x, W, H, [[0, '#3a0f1b'], [.6, '#6d2434'], [.76, '#8a3344'], [1, '#4a1522']]); };
SKY.kidney = (x, W, H) => { grad(x, W, H, [[0, '#2e1230'], [.6, '#5a2844'], [.76, '#7a3a58'], [1, '#3a1830']]); };
export function makeSky(kind) {
  srand(99 + kind.length); const [c, x] = cv(2048, 1024); SKY[kind](x, 2048, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(2, 1); return t;
}

// saucer faces
export const SAUCERS = [
  { id: 'blue', name: 'Blue disc', cost: 0, edge: '#1f7fe0' }, { id: 'donut', name: 'Donut', cost: 60, edge: '#d99a55' }, { id: 'melon', name: 'Watermelon', cost: 150, edge: '#2f8f3f' },
  { id: 'pizza', name: 'Pizza', cost: 300, edge: '#c98a3c' }, { id: 'disco', name: 'Disco', cost: 600, edge: '#d8d8f0' }];
export function saucerTex(id) {
  const [c, x] = cv(256); srand(31); const m = 128, disc = (r, f) => { x.fillStyle = f; x.beginPath(); x.arc(m, m, r, 0, 7); x.fill(); };
  if (id === 'blue') { disc(128, '#1b74d6'); disc(112, '#2f93f2'); disc(92, '#2585e6'); x.strokeStyle = '#7cc4ff'; x.lineWidth = 5; x.beginPath(); x.arc(m, m, 104, 3.5, 5.4); x.stroke(); }
  if (id === 'donut') { disc(128, '#d99a55'); disc(112, '#ff7fb4'); for (let i = 0; i < 70; i++) { x.save(); x.translate(m, m); x.rotate(R() * 7); x.translate(rr(56, 104), 0); x.rotate(R() * 7); x.fillStyle = pick(['#fff', '#ffe14d', '#57d3ff', '#7a4bff']); x.fillRect(-7, -2.5, 14, 5); x.restore(); } disc(42, '#b8763a'); disc(32, '#5a3416'); }
  if (id === 'melon') { disc(128, '#2f8f3f'); disc(116, '#d8f0b0'); disc(106, '#ff5566'); for (let i = 0; i < 26; i++) { const a = R() * 7, r = rr(30, 90); x.fillStyle = '#2a1414'; x.beginPath(); x.ellipse(m + Math.cos(a) * r, m + Math.sin(a) * r, 6, 3.5, a, 0, 7); x.fill(); } }
  if (id === 'pizza') { disc(128, '#c98a3c'); disc(110, '#ffcf4a'); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 22 + i * 7; x.fillStyle = '#c93a2a'; x.beginPath(); x.arc(m + Math.cos(a) * r, m + Math.sin(a) * r, 15, 0, 7); x.fill(); } for (let i = 0; i < 16; i++) { x.fillStyle = '#3f8a3a'; x.fillRect(rr(50, 200), rr(50, 200), 12, 5); } }
  if (id === 'disco') { for (let r = 128; r > 0; r -= 16) for (let a = 0; a < 24; a++) { x.fillStyle = `hsl(${(a * 15 + r * 3) % 360},75%,${70 + (a + r / 16) % 2 * 16}%)`; x.beginPath(); x.moveTo(m, m); x.arc(m, m, r, a * .2618, (a + 1) * .2618); x.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
