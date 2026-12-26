// The monsters: colours, faces and body shapes. Each body is a blob of smooth-joined shapes turned into a mesh at load.
// All sizes are in body units: the round part has radius 1.
const cone = (a, b, ra, rb, k = .12) => ({ t: 'cone', a, b, ra, rb, k });
const orb = (c, r, k = .12) => ({ t: 'orb', c, r, k });
const both = f => [f(-1), f(1)];
export const KINDS = [
  { name: 'Pip', R: .39, tint: [.98, .17, .3], hot: [1, .45, .42], res: 34, pts: 2, note: 'All eye, no plan.',
    parts: [cone([0, .72, 0], [.05, 1.12, 0], .36, .16, .2), orb([.17, 1.27, 0], .1, .16)],
    eyes: [[0, .16, .5]], iris: [.16, .42, .75], mouth: [0, -.5, .24], teeth: 0, blush: .55, lid: 0 },
  { name: 'Bobo', R: .53, tint: [1, .42, .06], hot: [1, .68, .25], res: 42, pts: 5, note: 'Hears everything, understands none of it.',
    parts: [...both(s => cone([s * .3, .8, 0], [s * .5, 1.24, .02], .12, .07)), ...both(s => orb([s * .52, 1.34, .02], .17, .05))],
    eyes: [[-.33, .16, .3], [.33, .16, .3]], iris: [.35, .18, .08], mouth: [0, -.28, .3], teeth: 1, blush: .75, lid: 0 },
  { name: 'Zizi', R: .7, tint: [1, .78, .06], hot: [1, .92, .45], res: 46, pts: 12, note: 'Three eyes, all of them on you.',
    parts: [cone([0, .8, 0], [0, 1.42, 0], .24, .09, .16), ...both(s => cone([s * .38, .72, 0], [s * .6, 1.22, 0], .2, .08, .16)), ...both(s => orb([s * 1.04, -.02, 0], .17, .14))],
    eyes: [[-.5, .1, .24], [0, .34, .3], [.5, .1, .24]], iris: [.62, .16, .42], mouth: [0, -.3, .42], teeth: 2, blush: .4, lid: 0 },
  { name: 'Snork', R: .89, tint: [.32, .86, .14], hot: [.72, 1, .4], res: 52, pts: 28, note: 'Sees over the crowd.',
    parts: [...both(s => cone([s * .36, .7, .08], [s * .46, 1.18, .2], .2, .17, .16)), ...both(s => orb([s * .47, 1.24, .16], .27, .06))],
    eyes: [[-.47, 1.26, .27, .36], [.47, 1.26, .27, .36]], iris: [.5, .28, .06], mouth: [0, .1, .56], teeth: 1, blush: .5, lid: .12 },
  { name: 'Tugg', R: 1.09, tint: [.04, .74, .8], hot: [.35, 1, .95], res: 56, pts: 60, note: 'Tough. Cries at adverts.',
    parts: [...both(s => cone([s * .62, .62, 0], [s * .98, .98, 0], .25, .17, .12)), ...both(s => cone([s * .98, .98, 0], [s * .86, 1.36, 0], .17, .05, .05))],
    eyes: [[-.33, .22, .25], [.33, .22, .25]], iris: [.8, .42, .05], mouth: [0, -.26, .5], teeth: 3, blush: .3, lid: .34 },
  { name: 'Mumble', R: 1.31, tint: [.3, .3, .98], hot: [.6, .62, 1], res: 60, pts: 130, sugar: 1, note: 'Rolled in sugar. Always sleepy.',
    parts: [...both(s => orb([s * .74, .78, 0], .37, .1)), ...both(s => orb([s * .5, -.9, .3], .26, .12))],
    eyes: [[-.4, .1, .21], [.4, .1, .21]], iris: [.12, .1, .3], mouth: [0, -.16, .24], teeth: 1, blush: .9, lid: .5 },
  { name: 'Gala', R: 1.54, tint: [.74, .12, .86], hot: [1, .5, .95], res: 66, pts: 300, glitter: 1, note: 'Made of actual stars. Will mention it.',
    parts: [cone([0, .86, 0], [0, 1.36, 0], .2, .05, .1), ...both(s => cone([s * .36, .78, 0], [s * .5, 1.26, 0], .19, .05, .1)), ...both(s => cone([s * .68, .58, 0], [s * .98, .98, 0], .19, .05, .1)), orb([0, 1.42, 0], .1, .03)],
    eyes: [[-.4, .18, .27], [.4, .18, .27], [0, .6, .15]], iris: [.98, .7, .15], mouth: [0, -.22, .46], teeth: 2, blush: .6, lid: .2 },
  { name: 'Molto', R: 1.78, tint: [.42, .1, .07], hot: [1, .5, .12], glow: [1, .42, .06], res: 66, pts: 650, glitter: 2, note: 'Warm heart. Warm everything.',
    parts: [cone([0, .7, 0], [0, 1.12, 0], .46, .3, .2), orb([0, 1.4, 0], -.02, .3), ...both(s => orb([s * .27, 1.2, .05], .15, .08)), ...both(s => orb([s * .86, .5, .1], .3, .14)), ...both(s => orb([s * .72, -.7, .2], .28, .14))],
    eyes: [[-.36, .14, .24], [.36, .14, .24]], iris: [1, .5, .03], mouth: [0, -.27, .52], teeth: 3, blush: 0, lid: .26 },
  { name: 'Opal', R: 2.02, tint: [.9, .84, .95], hot: [1, .9, 1], glow: [.85, .75, 1], res: 68, pts: 1500, glitter: 3, note: 'The jar was always theirs.',
    parts: [cone([0, .86, 0], [.06, 1.5, 0], .22, .05, .12), ...both(s => cone([s * .7, .6, 0], [s * 1.12, .98, 0], .3, .12, .12)), ...both(s => cone([s * .92, .2, 0], [s * 1.36, .34, 0], .24, .1, .12)), ...both(s => orb([s * .3, .98, 0], .16, .08))],
    eyes: [[-.42, .08, .28], [.42, .08, .28], [-.2, .56, .13], [.2, .56, .13]], iris: [.2, .62, .72], mouth: [0, -.32, .4], teeth: 1, blush: .8, lid: .12 },
  { name: 'Whoops', R: .62, tint: [.8, .95, .98], hot: [1, 1, 1], res: 44, pts: 20, glitter: 4, wild: 1, note: 'Wild card. Melts with anyone.',
    parts: [orb([0, 1.08, 0], .24, .12), orb([.06, 1.38, 0], .13, .06), ...both(s => orb([s * 1.0, .1, 0], .16, .12))],
    eyes: [[-.27, .16, .37], [.36, .2, .22]], iris: [.55, .25, .9], mouth: [.03, -.38, .32], teeth: 1, blush: .5, lid: 0 },
];
export const TOP = 8, WILD = 9; // Opal is the biggest; Whoops sits outside the ladder
// What a glowing monster does when tapped.
export const POWERS = {
  3: ['Big hop', 'and the whole jar jumps'], 4: ['Headbutt', 'and the jar rocks side to side'], 5: ['Huge yawn', 'and everyone gets sucked in'],
  6: ['Starlight', 'and the small ones grow'], 7: ['Lava lamp', 'and everything floats'], 8: ['Matchmaker', 'and twins fly together'],
};
export const ZS = .86; // bodies are a little flatter than balls, front to back

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
function field(parts) {
  const pre = parts.map(p => {
    if (p.t !== 'cone') return p;
    const d = p.b.map((v, i) => v - p.a[i]); return { ...p, d, l2: d[0] ** 2 + d[1] ** 2 + d[2] ** 2 };
  });
  return (x, y, z) => {
    let v = (Math.hypot(x, y, z / ZS) - 1) * .93;
    for (const p of pre) {
      let q;
      if (p.t === 'orb') q = Math.hypot(x - p.c[0], y - p.c[1], z - p.c[2]) - p.r;
      else {
        const ax = x - p.a[0], ay = y - p.a[1], az = z - p.a[2], h = Math.min(1, Math.max(0, (ax * p.d[0] + ay * p.d[1] + az * p.d[2]) / p.l2));
        q = Math.hypot(ax - p.d[0] * h, ay - p.d[1] * h, az - p.d[2] * h) - (p.ra + (p.rb - p.ra) * h);
      }
      v = smin(v, q, p.k * 2);
    }
    return v;
  };
}
// Naive surface nets, then every vertex is slid onto the exact surface so highlights stay smooth.
export function buildMesh(kind) {
  const f = field(kind.parts), n = kind.res, B = 1.62, nx = n, ny = n, nz = Math.ceil(n * .66), h = 2 * B / (n - 1), oz = -(nz - 1) * h / 2, oy = -1.25;
  const val = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[at(i, j, k)] = f(-B + i * h, oy + j * h, oz + k * h);
  const pos = [], idx = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, c = 0;
    const g = (a, b, d) => val[at(i + a, j + b, k + d)];
    const e = (a, b, d, a2, b2, d2) => { const u = g(a, b, d), v = g(a2, b2, d2); if (u < 0 === v < 0) return; const t = u / (u - v); sx += a + (a2 - a) * t; sy += b + (b2 - b) * t; sz += d + (d2 - d) * t; c++; };
    for (let p = 0; p < 2; p++) for (let q = 0; q < 2; q++) { e(0, p, q, 1, p, q); e(p, 0, q, p, 1, q); e(p, q, 0, p, q, 1); }
    if (c) { id[at(i, j, k)] = pos.length / 3; pos.push(-B + (i + sx / c) * h, oy + (j + sy / c) * h, oz + (k + sz / c) * h); }
  }
  const quad = (a, b, c, d, flip) => { if (Math.min(a, b, c, d) < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v = val[at(i, j, k)] < 0;
    if (v !== val[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !v);
    if (v !== val[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !v);
    if (v !== val[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !v);
  }
  const P = new Float32Array(pos), N = new Float32Array(pos.length), E = .012;
  for (let i = 0; i < P.length; i += 3) {
    let gx, gy, gz;
    for (let s = 0; s < 3; s++) {
      const x = P[i], y = P[i + 1], z = P[i + 2];
      gx = (f(x + E, y, z) - f(x - E, y, z)) / (2 * E); gy = (f(x, y + E, z) - f(x, y - E, z)) / (2 * E); gz = (f(x, y, z + E) - f(x, y, z - E)) / (2 * E);
      const g2 = gx * gx + gy * gy + gz * gz || 1;
      if (s < 2) { const d = f(x, y, z) / g2; P[i] -= gx * d; P[i + 1] -= gy * d; P[i + 2] -= gz * d; }
    }
    const l = Math.hypot(gx, gy, gz) || 1; N[i] = gx / l; N[i + 1] = gy / l; N[i + 2] = gz / l;
  }
  // front surface height, used to seat the eyes
  const front = (x, y) => { let z = 1.2; for (let i = 0; i < 40; i++) { const d = f(x, y, z); if (d < .002) break; z -= Math.max(d, .004); } return Math.max(z, 0); };
  return { P, N, I: new Uint16Array(idx), eyes: kind.eyes.map(([x, y, r, z]) => ({ x, y, r, z: z ?? front(x, y) - r * .42 })) };
}
