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
  { name: 'Whoops', R: .62, tint: [.8, .95, .98], hot: [1, 1, 1], res: 44, pts: 20, glitter: 4, special: 'wild', note: 'Wild card. Melts with anyone.',
    parts: [orb([0, 1.08, 0], .24, .12), orb([.06, 1.38, 0], .13, .06), ...both(s => orb([s * 1.0, .1, 0], .16, .12))],
    eyes: [[-.27, .16, .37], [.36, .2, .22]], iris: [.55, .25, .9], mouth: [.03, -.38, .32], teeth: 1, blush: .5, lid: 0 },
  // XXL jar only
  { name: 'Splosh', R: 2.3, tint: [.08, .45, .95], hot: [.5, .9, 1], glow: [.1, .6, 1], res: 66, pts: 3400, glitter: 5, note: 'Has fish. Will not discuss the fish.',
    parts: [cone([0, .8, 0], [.16, 1.22, 0], .34, .2, .16), orb([.36, 1.3, 0], .16, .1), ...both(s => cone([s * .85, -.1, 0], [s * 1.26, .16, 0], .26, .1, .14)), ...both(s => orb([s * .5, -.86, .25], .22, .12))],
    eyes: [[-.38, .3, .27], [.38, .3, .27]], iris: [.08, .5, .6], mouth: [0, -.14, .4], teeth: 1, blush: .4, lid: .1 },
  { name: 'Rumble', R: 2.6, tint: [.36, .33, .62], hot: [.85, .75, 1], glow: [.5, .4, 1], res: 66, pts: 7500, glitter: 6, note: 'Under a lot of pressure.',
    parts: [orb([0, .88, 0], .42, .08), ...both(s => orb([s * .56, .72, 0], .38, .08)), ...both(s => orb([s * .92, .24, 0], .32, .08)), ...both(s => orb([s * .88, -.42, 0], .28, .1))],
    eyes: [[-.36, .16, .25], [.36, .16, .25]], iris: [.95, .85, .2], mouth: [0, -.26, .46], teeth: 3, blush: 0, lid: .34 },
  { name: 'Goldwin', R: 2.95, tint: [1, .7, .16], hot: [1, .9, .5], glow: [1, .7, .15], res: 68, pts: 16000, glitter: 7, note: 'Solid gold. Knows it.',
    parts: [cone([0, .84, 0], [0, 1.34, 0], .19, .07, .06), ...both(s => cone([s * .36, .8, 0], [s * .46, 1.24, 0], .18, .06, .06)), ...both(s => cone([s * .68, .6, 0], [s * .92, 1.0, 0], .18, .06, .06)), orb([0, 1.42, 0], .13, .03), ...both(s => orb([s * .48, 1.31, 0], .11, .03)), ...both(s => orb([s * .96, 1.06, 0], .11, .03)), ...both(s => orb([s * 1.0, -.1, 0], .2, .1))],
    eyes: [[-.36, .16, .27], [.36, .16, .27]], iris: [.1, .5, .35], mouth: [0, -.24, .5], teeth: 1, blush: .4, lid: .3 },
  // More rule breakers, in both jars
  { name: 'Fizzbang', R: .66, tint: [.55, .05, .16], hot: [1, .6, .2], glow: [1, .25, .08], res: 46, pts: 30, glitter: 8, special: 'bomb', note: 'Lands, giggles, goes off.',
    parts: [cone([0, .84, 0], [.1, 1.24, 0], .17, .08, .1), orb([.16, 1.36, 0], .11, .06), ...both(s => orb([s * .98, 0, 0], .16, .1))],
    eyes: [[-.34, .16, .32], [.34, .16, .32]], iris: [.9, .4, .05], mouth: [0, -.32, .46], teeth: 2, blush: .5, lid: 0 },
  { name: 'Gulp', R: .82, tint: [.16, .86, .6], hot: [.7, 1, .9], res: 50, pts: 40, glitter: 9, special: 'eat', note: 'Eats the small ones, then burps.',
    parts: [...both(s => orb([s * .4, .84, .1], .32, .1)), ...both(s => orb([s * .94, -.3, .1], .24, .14))],
    eyes: [[-.41, .9, .26, .3], [.41, .9, .26, .3]], iris: [.55, .1, .5], mouth: [0, .22, .74], teeth: 2, blush: .5, lid: .1 },
  { name: 'Boogie', R: .74, tint: [.72, .72, .86], hot: [1, .8, 1], glow: [.8, .5, 1], res: 48, pts: 40, glitter: 10, special: 'disco', note: 'Everybody dances. No exceptions.',
    parts: [orb([0, 1.02, 0], .22, .08), orb([0, 1.3, 0], .1, .06), ...both(s => orb([s * 1.0, .12, 0], .2, .08))],
    eyes: [[-.32, .14, .28], [.32, .14, .28]], iris: [.9, .15, .55], mouth: [0, -.3, .42], teeth: 1, blush: .4, lid: .38 },
  { name: 'Twizz', R: .74, tint: [.2, .62, .95], hot: [.75, .95, 1], res: 50, pts: 40, glitter: 11, special: 'spin', note: 'Puts the whole jar on a spin cycle.',
    parts: [cone([0, .74, 0], [.22, 1.16, 0], .46, .24, .2), cone([.22, 1.16, 0], [-.04, 1.5, 0], .22, .09, .14), orb([-.16, 1.58, 0], .09, .1), ...both(s => cone([s * .84, .1, 0], [s * 1.2, .3, 0], .2, .08, .12))],
    eyes: [[-.32, .16, .3], [.34, .12, .24]], iris: [.1, .35, .85], mouth: [0, -.32, .4], teeth: 1, blush: .5, lid: 0 },
  { name: 'Spritz', R: .92, tint: [1, .24, .52], hot: [1, .75, .88], res: 52, pts: 40, glitter: 16, special: 'fizz', note: 'Shaken. Definitely going to pop.',
    parts: [...both(s => orb([s * .36, .82, 0], .34, .1)), orb([0, 1.04, .05], .34, .1), orb([.24, 1.42, 0], .1, .03), ...both(s => orb([s * .98, -.12, 0], .17, .12))],
    eyes: [[-.34, .12, .29], [.34, .12, .29]], iris: [.1, .55, .75], mouth: [0, -.34, .4], teeth: 2, blush: .6, lid: 0 },
  // Test levels only: not a monster yet
  { name: 'Egg', R: .84, tint: [.96, .86, .7], hot: [1, .9, .6], res: 44, pts: 0, glitter: 17, note: '', parts: [orb([0, .42, 0], .74, .22), orb([0, .78, 0], .46, .3)], eyes: [], iris: [0, 0, 0], mouth: [0, -9, .1], teeth: 0, blush: 0, lid: 0 },
];
export const LADDER = { classic: [0, 1, 2, 3, 4, 5, 6, 7, 8], xxl: [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12] }; for (const k of ['skinny', 'flask', 'round', 'lean', 'shelf', 'crates']) LADDER[k] = LADDER.classic;
export const SPECIAL = [9, 13, 14, 15, 16, 17];
// Sizes of the two jars. K is how far the camera pulls back; it must match art/scene.py.
export const MODES = {
  classic: { id: 'classic', W: 3, RC: 1, LINE: 7.35, DROP: 9, K: 1, dir: 'art/', cool: .42 },
  xxl: { id: 'xxl', W: 4.5, RC: 1.4, LINE: 11.9, DROP: 14, K: 1.5, dir: 'art/xxl/', cool: .3 },
  // menu: how the main menu looks at this jar, see lens() in gl.js
  // The odd jars of the test levels. lean: tipped this far to the left, its middle moved by dx, dy. blocks: things that never move, [left, right, bottom, top].
  skinny: { id: 'skinny', W: 2.05, RC: .9, LINE: 8.45, DROP: 10.1, K: 1.12, dir: 'art/skinny/', cool: .42, menu: [1.58, 0, .07] },
  // The Erlenmeyer flask: neck is [half its width, where the slope ends]. The slope touches the round corner of the floor.
  flask: { id: 'flask', W: 3.45, RC: .9, LINE: 8.05, DROP: 9.75, K: 1.12, dir: 'art/flask/', cool: .42, neck: [1.8, 5.9] },
  // The round jar: a ball of glass as wide as W, its middle at height ball, cut flat by the floor; neck is where the ball ends.
  round: { id: 'round', W: 3.45, RC: 3.45, LINE: 7.15, DROP: 8.85, K: 1.12, dir: 'art/round/', cool: .42, ball: 3.06, neck: [2.2, 5.717] },
  lean: { id: 'lean', W: 3, RC: 1, LINE: 7.35, DROP: 9, K: 1.25, dir: 'art/lean/', cool: .42, lean: 9 * Math.PI / 180, dx: .6, dy: .302, menu: [1.2, 0, .035] },
  shelf: { id: 'shelf', W: 3, RC: 1, LINE: 7.35, DROP: 9, K: 1, dir: 'art/shelf/', cool: .42, blocks: [[-3, .15, 3, 3.3]] },
  crates: { id: 'crates', W: 3, RC: 1, LINE: 7.35, DROP: 9, K: 1, dir: 'art/crates/', cool: .42, blocks: [[-3, -1.4, 0, 2.33], [1.4, 3, 0, 2.33]] },
};
{ const M = MODES.flask, [N, y] = M.neck, x = N - (M.W - M.RC), h = y - M.RC, a = Math.atan2(h, x) - Math.acos(M.RC / Math.hypot(x, h)); M.nx = Math.cos(a); M.ny = Math.sin(a); M.nc = N * M.nx + y * M.ny; } // the slope: nx x + ny y = nc
// How far from the middle something of size r can be at height y; and how far at the top, where monsters are dropped.
export const halfAt = (M, y, r = 0) => M.ball ? y >= M.neck[1] ? M.neck[0] - r : Math.max(y > M.ball ? M.neck[0] - r : 0, Math.sqrt(Math.max(0, (M.W - r) ** 2 - (y - M.ball) ** 2))) : M.neck ? Math.max(M.neck[0] - r, y < M.neck[1] ? Math.min(M.W - r, (M.nc - r - M.ny * y) / M.nx) : 0) : M.W - r, topW = M => M.neck ? M.neck[0] : M.W;
// The floor (or the curve it ends in) at x.
export const floorAt = (M, x) => { const c = Math.max(0, Math.abs(x) - M.W + M.RC); return M.ball ? Math.max(0, M.ball - Math.sqrt(Math.max(0, M.W ** 2 - x * x))) : M.RC - Math.sqrt(Math.max(0, M.RC ** 2 - c * c)); };
export const WILD = 9; // Whoops
// What a glowing monster does when tapped.
export const POWERS = {
  3: ['Big hop', 'and it bounces like a rubber ball'], 4: ['Headbutt', 'and the jar rocks side to side'], 5: ['Huge yawn', 'and everyone gets sucked in'],
  6: ['Starlight', 'and the small ones grow'], 7: ['Lava lamp', 'and everything floats'], 8: ['Matchmaker', 'and twins fly together'],
  10: ['Tidal wave', 'and the water sorts everyone by size'], 11: ['Lightning', 'and the small ones become one big one'], 12: ['Golden touch', 'and he bursts into wild cards'],
};
export const ZS = .86; // bodies are a little flatter than balls, front to back

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export function field(parts, bare) { // bare: only these parts, without the round body
  const pre = parts.map(p => {
    if (p.t !== 'cone') return p;
    const d = p.b.map((v, i) => v - p.a[i]); return { ...p, d, l2: d[0] ** 2 + d[1] ** 2 + d[2] ** 2 };
  });
  return (x, y, z) => {
    let v = bare ? 9 : (Math.hypot(x, y, z / ZS) - 1) * .93;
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
