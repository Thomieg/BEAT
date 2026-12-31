// The jelly. Every monster is a crowd of small particles. Cold, the crowd remembers the monster's shape and springs back to it; hot, it forgets and runs like thick syrup.
// All particles push on each other, so melted jelly can run through any gap wider than a particle, and cannot get through where the others are pressed together.
import { KINDS, field } from './monsters.js';
export const D = .17, PAN = { in: 3, rc: .8, h: 6.3 };
const MAX = 1700, h = D * 2.3, SUB = 7, G = 15;
export const N = { n: 0 }, X = new Float32Array(MAX), Y = new Float32Array(MAX), VX = new Float32Array(MAX), VY = new Float32Array(MAX), QX = new Float32Array(MAX), QY = new Float32Array(MAX), T = new Float32Array(MAX), M = new Float32Array(MAX), C = new Float32Array(MAX), F = new Float32Array(MAX * 4), ID = new Int16Array(MAX), DR = new Uint8Array(MAX), Z = new Float32Array(MAX).fill(1); // Z: how big a particle is; strays shrink away and grow back where they belong
const GX = new Float32Array(MAX), GY = new Float32Array(MAX), LT = new Float32Array(MAX), CORE = new Uint8Array(MAX).fill(1), SH = new Uint8Array(MAX), PX = new Float32Array(MAX), PY = new Float32Array(MAX), HM = new Float32Array(MAX);
export const mon = [];
export const S = { heat: 0, lid: 99, lidTo: 99, lidHeld: false, press: 0, grab: null, wet: 0, bump: 0 };
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const shapes = {};
// fill the monster's outline with evenly spread points, ears and all
function sample(k, R) {
  const f = field(KINDS[k].parts), out = [], d = D / R, r = d * .5, top = 1.75; let row = 0;
  for (let y = -1.3; y < top; y += d * .866, row++) for (let x = -1.6 + (row & 1) * d * .5; x < 1.6; x += d) if (f(x, y, 0) < -r * .75) out.push([x, y]);
  for (const p of KINDS[k].parts) for (const c of p.t === 'orb' ? [p.c] : [p.a, p.b, p.a.map((v, i) => (v + p.b[i]) / 2)]) if (f(c[0], c[1], 0) < 0 && !out.some(o => Math.hypot(o[0] - c[0], o[1] - c[1]) < d * .8)) out.push([c[0], c[1]]);
  return out;
}
export function add(k, R, x, y, a = 0) {
  const key = k + '_' + R; const pts = shapes[key] ||= sample(k, R), s = N.n; if (s + pts.length > MAX) return null;
  const c = Math.cos(a), n = Math.sin(a); let i = s;
  for (const [u, v] of pts) { X[i] = x + (u * c - v * n) * R; Y[i] = y + (u * n + v * c) * R; VX[i] = VY[i] = T[i] = M[i] = C[i] = 0; QX[i] = u * R; QY[i] = v * R; Z[i] = CORE[i] = 1; LT[i] = SH[i] = 0; F.set([1, 0, 0, 1], i * 4); i++; }
  N.n = i;
  // neighbours in the monster's own shape, for the local stretch
  const nb = []; for (let p = s; p < i; p++) { const l = []; let a0 = 0, b0 = 0, d0 = 0; for (let q = s; q < i; q++) if (q !== p) { const dx = QX[q] - QX[p], dy = QY[q] - QY[p]; if (dx * dx + dy * dy < (D * 2.1) ** 2) { l.push(q - s); a0 += dx * dx; b0 += dx * dy; d0 += dy * dy; } } a0 += 1e-4; d0 += 1e-4; const D0 = a0 * d0 - b0 * b0; nb.push({ l, i: [d0 / D0, -b0 / D0, a0 / D0] }); }
  const kd = KINDS[k], f3 = field(kd.parts);
  const front = (x, y) => { let z = 1; for (let i = 0; i < 24; i++) { const d = f3(x, y, z); if (d < .002) break; z -= d * .9; } return Math.max(0, z); };
  const m = { k, R, s, n: i - s, nb, hot: false, a, x, y, melt: 0, born: 0, pull: 0, vis: 1,
    eyes: kd.eyes.map(([x, y, r, z], j) => ({ qx: x * R, qy: y * R, r: r * R, z: (z ?? front(x, y) - r * .42) * R, full: z != null, x: 0, y: 0, vx: 0, vy: 0, a: 0, roll: 0, t: Math.random() * 9, s: 1, fx: 0, fy: 0, lx: 0, ly: 0, m: 0, j })),
    mouth: { qx: kd.mouth[0] * R, qy: kd.mouth[1] * R, r: kd.mouth[2] * R, x: 0, y: 0, vx: 0, vy: 0, a: 0, m: 0, s: 1, fx: 0, fy: 0, fit: 1, fiy: 1, sx: 1, sy: 1 }, blink: 1 + Math.random() * 4, lid: 0 };
  for (let p = s; p < i; p++) ID[p] = mon.length; mon.push(m); for (const e of [...m.eyes, m.mouth]) { e.x = x + e.qx * c - e.qy * n; e.y = y + e.qx * n + e.qy * c; e.a = a; }
  return m;
}
export function clear() { N.n = 0; mon.length = 0; S.grab = null; }
export function remove(m) {
  const j = mon.indexOf(m); if (j < 0) return; const e = m.s + m.n, t = N.n;
  for (const A of [X, Y, VX, VY, QX, QY, T, M, C, ID, Z, LT, CORE, SH]) A.copyWithin(m.s, e, t); F.copyWithin(m.s * 4, e * 4, t * 4); N.n -= m.n; mon.splice(j, 1);
  for (let i = m.s; i < N.n; i++) if (ID[i] > j) ID[i]--; for (const o of mon) if (o.s > m.s) o.s -= m.n; S.grab = null;
}
// ---- pairs that are close
const pa = new Int32Array(60000), PW = new Float32Array(30000); let np = 0; const cell = h, gw = 48, gh = 90, head = new Int32Array(gw * gh), nxt = new Int32Array(MAX);
function pairs() {
  head.fill(-1); np = 0; const n = N.n, r2 = h * h;
  for (let i = 0; i < n; i++) {
    const cx = Math.min(gw - 2, Math.max(1, (X[i] + 6) / cell | 0)), cy = Math.min(gh - 2, Math.max(1, (Y[i] + 1) / cell | 0));
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let j = head[(cy + a) * gw + cx + b]; j >= 0; j = nxt[j]) { const dx = X[j] - X[i], dy = Y[j] - Y[i]; if (dx * dx + dy * dy < r2 && np < 59998) { pa[np++] = i; pa[np++] = j; } }
    const c = cy * gw + cx; nxt[i] = head[c]; head[c] = i;
  }
}
const rad = D * .5;
function walls(i) {
  const L = PAN.in - rad; let x = X[i], y = Y[i];
  if (y < PAN.h + .4) { // inside the pan, with its round corners; above the rim there is only a soft funnel
    if (x > L) x = L; else if (x < -L) x = -L; if (y < rad) y = rad;
    const rc = PAN.rc - rad, cx = PAN.in - PAN.rc, ex = Math.abs(x) - cx, ey = PAN.rc - y; if (ex > 0 && ey > 0) { const l = Math.hypot(ex, ey); if (l > rc) { x = Math.sign(x) * (cx + ex / l * rc); y = PAN.rc - ey / l * rc; } }
  } else { const w = L + .0 * (y - PAN.h); if (x > w) x += (w - x) * .2; else if (x < -w) x += (-w - x) * .2; }
  if (y > S.lid - rad) { S.press += y - S.lid + rad; y = S.lid - rad; }
  X[i] = x; Y[i] = y;
}
function shape(m, dt) {
  // the cold part of the monster says where every particle belongs
  let W = 0, cx = 0, cy = 0, qx = 0, qy = 0; const e = m.s + m.n;
  for (let i = m.s; i < e; i++) { const w = HM[i]; W += w; cx += w * X[i]; cy += w * Y[i]; qx += w * QX[i]; qy += w * QY[i]; }
  if (W < 1e-3) return; cx /= W; cy /= W; qx /= W; qy /= W;
  let a = 0, b = 0, c = 0, d = 0, s0 = 1e-4, s1 = 0, s2 = 1e-4;
  for (let i = m.s; i < e; i++) { const w = HM[i], x = X[i] - cx, y = Y[i] - cy, u = QX[i] - qx, v = QY[i] - qy; a += w * x * u; b += w * x * v; c += w * y * u; d += w * y * v; s0 += w * u * u; s1 += w * u * v; s2 += w * v * v; }
  const an = Math.atan2(c - b, a + d) * (1 - .3 * m.pull), cs = Math.cos(an), sn = Math.sin(an), dt0 = s0 * s2 - s1 * s1;
  let A = (a * s2 - b * s1) / dt0, B = (b * s0 - a * s1) / dt0, Cc = (c * s2 - d * s1) / dt0, Dd = (d * s0 - c * s1) / dt0; const de = A * Dd - B * Cc;
  if (de > .2) { const q = 1 / Math.sqrt(de); A *= q; B *= q; Cc *= q; Dd *= q; } else { A = cs; B = -sn; Cc = sn; Dd = cs; }
  const be = .62; A = A * be + cs * (1 - be); B = B * be - sn * (1 - be); Cc = Cc * be + sn * (1 - be); Dd = Dd * be + cs * (1 - be); m.a = an; m.fr = [cx - A * qx - B * qy, cy - Cc * qx - Dd * qy, A, B, Cc, Dd];
  for (let i = m.s; i < e; i++) {
    const u = QX[i] - qx, v = QY[i] - qy, gx = (GX[i] = cx + A * u + B * v) - X[i], gy = (GY[i] = cy + Cc * u + Dd * v) - Y[i], w = 1 - M[i]; let k = .16 * w * w * w; const l = Math.hypot(gx, gy);
    if (m.pull > 0 && M[i] > .05) k = Math.max(k, .017 * m.pull * Math.min(1, .2 / (l + .01)) * (SH[i] ? 0 : 1)); // cooling down: the runny bits crawl home
    X[i] += gx * k; Y[i] += gy * k; if (m.pull > 0) { PX[i] += gx * k * .92 * m.pull; PY[i] += gy * k * .92 * m.pull; } DR[i] = l < .11 ? 1 : 0;
  }
}
// how crowded it is inside a neatly packed monster
let RHO = 0, RHN = 0; for (let a = -4; a < 5; a++) for (let b = -4; b < 5; b++) if (a || b) { const w = 1 - Math.hypot(a + b * .5, b * .866) * D / h; if (w > 0) { RHO += w * w; RHN += w * w * w; } }
const HOME = new Uint8Array(MAX).fill(1), TG = new Float32Array(MAX), R1 = new Float32Array(MAX), R2 = new Float32Array(MAX); export const K = { k: .10, kn: .03, coh: .0016, mu: .13, soft: .38, gap: 1.4, push: .035, wedge: .35, pack: 1.02, shut: 1.18, churn: 6.5, tg: .35, ey: .8, hold: .12, dam: .9 };
function contacts() {
  const n = N.n; R1.fill(0, 0, n); R2.fill(0, 0, n); const r0 = RHO + K.kn / K.k * RHN * .4;
  for (let q = 0; q < np; q += 2) { const i = pa[q], j = pa[q + 1], dx = X[j] - X[i], dy = Y[j] - Y[i], w = 1 - Math.sqrt(dx * dx + dy * dy) / h; PW[q >> 1] = w; if (w <= 0) continue; const a = w * w, b = a * w; R1[i] += a * Z[j]; R1[j] += a * Z[i]; R2[i] += b * Z[j]; R2[j] += b * Z[i]; }
  let tt = 0; for (let q = 0; q < np; q += 2) {
    const w = PW[q >> 1]; if (w <= 0) continue; const i = pa[q], j = pa[q + 1]; let dx = X[j] - X[i], dy = Y[j] - Y[i], l = Math.sqrt(dx * dx + dy * dy); if (l < 1e-5) { dx = 1e-4; l = 1e-4; }
    const mi = M[i], mj = M[j], mm = mi > mj ? mi : mj, same = ID[i] === ID[j], tg = same ? 0 : Math.max(TG[i] * (1 - mi), TG[j] * (1 - mj)), zz = Z[i] * Z[j], lo = D * (.985 - K.soft * (same ? (mi + mj) * .5 : mm * (1 - tg)) + K.tg * tg * mm) * (Z[i] + Z[j]) * .5; let f = 0;
    if (!same && mm < .5 && l < D * K.shut && zz > .9) { TG[i] = Math.min(1, TG[i] + .12); TG[j] = Math.min(1, TG[j] + .12); } // pressed shut
    if (l < lo) f = (l - lo) * .43;
    else if (!same && S.sq > .05 && mm < .3 && l < D * 1.35 && (tt = Math.min(TG[i], TG[j])) > .2) f = (l - D) * K.hold * S.sq * tt; // squeezed by the press: these two hold together
    else if (!same && l < D * K.gap) f = -K.push * D * zz * (1 - mm) * (1 - (l - lo) / (D * K.gap - lo)); // two cold ones lie loosely together: a crack that hot jelly can find, until something presses it shut
    if (mm > .02) { // runny: pressure keeps its volume, a slight pull holds drops and strings together
      let P = K.k * ((R1[i] + R1[j]) * .5 - r0); const Pn = K.kn * (R2[i] + R2[j]) * .5; if (P < 0) P = same ? Math.max(P, -Pn * w - K.coh) : Math.max(P, -Pn * w);
      f -= (P * w + Pn * w * w) * D * .5 * mm * zz; }
    if (f && same && (HOME[i] === 0 || HOME[j] === 0)) f *= .3; // changing places inside
    if (f) { f /= l; const b = same ? 1 : 1 - (mi - mj) * (S.sq > .01 ? K.wedge * (1 - 2 * tg) * (1 - S.sq) - K.dam * S.sq : K.wedge * (1 - 2 * tg)); X[i] += dx * f * b; Y[i] += dy * f * b; X[j] -= dx * f * (2 - b); Y[j] -= dy * f * (2 - b); }
  }
}
// ---- setting again. The biggest piece of a monster stays where it is and becomes the monster again, standing up. Melted jelly has no "left" or "right" bits, so every particle
// takes the nearest free place in the shape. Pieces cut off by the others, or stuck behind them, shrink away while the big piece grows: nobody ever passes through anybody.
const up = new Int32Array(MAX), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, cnt = new Int32Array(MAX), ST = [X, Y, VX, VY, T, M, C, Z, LT];
function trade(m, f, rounds, some) { // swap places wherever that makes the way home shorter
  const e = m.s + m.n; for (let r = 0; r < rounds; r++) { let n = 0; for (let i = m.s; i < e; i++) { if (M[i] < .5 || SH[i] || !CORE[i]) continue; const st = some ? 1 + (Math.random() * some | 0) : 1; for (let j = i + st; j < e; j += st) { if (M[j] < .5 || SH[j] || !CORE[j]) continue;
    const du = QX[j] - QX[i], dv = QY[j] - QY[i]; if ((X[i] - X[j]) * (f[2] * du + f[3] * dv) + (Y[i] - Y[j]) * (f[4] * du + f[5] * dv) > .004) { n++; for (const A of ST) { const t = A[i]; A[i] = A[j]; A[j] = t; } } } } if (!n) break; }
}
function gather(dt) {
  let any = false; for (const m of mon) if (m.pull > .02) any = true; const n = N.n;
  if (!any) { for (let i = 0; i < n; i++) { Z[i] = Math.min(1, Z[i] + dt * 3); CORE[i] = 1; SH[i] = 0; LT[i] = 0; } for (const m of mon) m.set = false; return; }
  for (let i = 0; i < n; i++) up[i] = i; for (let q = 0; q < np; q += 2) { const i = pa[q], j = pa[q + 1]; if (i >= n || j >= n || ID[i] !== ID[j] || SH[i] || SH[j]) continue; const dx = X[i] - X[j], dy = Y[i] - Y[j]; if (dx * dx + dy * dy < 2.4 * D * D) up[find(i)] = find(j); }
  for (const m of mon) {
    const e = m.s + m.n; if (m.pull <= .02) { m.set = false; for (let i = m.s; i < e; i++) { Z[i] = Math.min(1, Z[i] + dt * 3); CORE[i] = 1; SH[i] = 0; LT[i] = 0; } continue; }
    for (let i = m.s; i < e; i++) cnt[i] = 0; let b = -1, bn = 0; for (let i = m.s; i < e; i++) if (!SH[i]) { const f = find(i); cnt[f] += Z[i] + (1 - M[i]) * 2; if (cnt[f] > bn) { bn = cnt[f]; b = f; } }
    let x = 0, y = 0, c = 0, qx = 0, qy = 0; for (let i = m.s; i < e; i++) { CORE[i] = !SH[i] && find(i) === b ? 1 : 0; if (CORE[i]) { x += X[i]; y += Y[i]; c++; } qx += QX[i] / m.n; qy += QY[i] / m.n; }
    if (!m.set) { m.set = true; if (m.melt > .6 && c) { x /= c; y /= c; const L = PAN.in - m.R * .95; x = Math.max(-L, Math.min(L, x)); y = Math.max(m.R * .95, y); trade(m, [0, 0, 1, 0, 0, 1], 14, 0); m.fr = [x - qx, y - qy, 1, 0, 0, 1]; } }
    else if (m.fr) trade(m, m.fr, 1, 7);
    for (let i = m.s; i < e; i++) {
      const far = Math.hypot(GX[i] - X[i], GY[i] - Y[i]); if (m.pull > .15 && M[i] > .05 && far > .3) LT[i] += dt; else LT[i] = Math.max(0, LT[i] - dt * 2);
      if (m.pull > .15 && !SH[i] && (!CORE[i] || LT[i] > 1.2 + (i % 7) * .12)) SH[i] = 1;
      if (SH[i]) { Z[i] -= dt * (1.5 + (i % 5) * .25); if (Z[i] <= .04) { Z[i] = .04; SH[i] = 0; LT[i] = -.6; CORE[i] = 1; X[i] = PX[i] = GX[i]; Y[i] = PY[i] = GY[i]; VX[i] = VY[i] = 0; } } else Z[i] = Math.min(1, Z[i] + dt * 1.8);
    }
  }
}
// an eye is a hard ball: it holds the other monsters' jelly and eyes away
function nudge(m, f, dx, dy) { const q = sm(.35, .8, f.m); f.fx += dx; f.fy += dy; f.x += dx * q; f.y += dy * q; if (q < 1) { const r2 = (f.r + D) ** 2; for (let i = m.s; i < m.s + m.n; i++) { const a = X[i] - f.x, b = Y[i] - f.y, l = a * a + b * b; if (l < r2) { const w = (1 - l / r2) * (1 - q); X[i] += dx * w; Y[i] += dy * w; } } } }
function balls() {
  for (let a = 0; a < mon.length; a++) { const A = mon[a];
    for (const f of A.eyes) {
      const r = f.r * f.s * 1.02 + D * .52; if (f.s < .2) continue; let sx = 0, sy = 0;
      const x0 = Math.max(0, (f.x - r + 6) / cell | 0), x1 = Math.min(gw - 1, (f.x + r + 6) / cell | 0), y0 = Math.max(0, (f.y - r + 1) / cell | 0), y1 = Math.min(gh - 1, (f.y + r + 1) / cell | 0);
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) for (let i = head[cy * gw + cx]; i >= 0; i = nxt[i]) { if (ID[i] === a) continue; const dx = X[i] - f.x, dy = Y[i] - f.y, l = Math.hypot(dx, dy) || .01, r1 = r * (1 - K.ey * M[i] * (1 - .8 * TG[i])); if (l >= r1) continue; const k = (r1 - l) / l * .3 * Z[i]; X[i] += dx * k; Y[i] += dy * k; sx -= dx * k; sy -= dy * k; }
      const l = Math.hypot(sx, sy); if (l > 1e-4) { const k = Math.min(.12, .02 / l); nudge(A, f, sx * k * 1.4, sy * k * 1.4); }
      for (let b = a + 1; b < mon.length; b++) for (const g of mon[b].eyes) { const dx = f.x - g.x, dy = f.y - g.y, l = Math.hypot(dx, dy) || .01, w = (f.r * f.s + g.r * g.s) * 1.04; if (l < w) { const k = Math.min(.03, (w - l) * .25) / l; nudge(A, f, dx * k, dy * k); nudge(mon[b], g, -dx * k, -dy * k); } }
    } }
}
export function step(dt0) {
  const n = N.n, dt = dt0 / SUB; heat(dt0); gather(dt0); S.t = (S.t || 0) + dt0; let top = 1; for (let i = 0; i < n; i++) if (M[i] > .5 && Y[i] > top) top = Y[i];
  for (const m of mon) { m.born += dt0; let s = 0; for (let i = m.s; i < m.s + m.n; i++) { const c = 1 - M[i]; HM[i] = (c * c + (m.pull > 0 ? .02 : 1e-5)) * (CORE[i] && !SH[i] ? Z[i] * Z[i] : 1e-3); s += M[i]; } m.melt = s / m.n; }
  for (const m of mon) for (let i = m.s, p = m.pull > .15; i < m.s + m.n; i++) HOME[i] = p ? DR[i] : 1;
  for (let u = 0; u < SUB; u++) {
    const L = .45 * D; S.press = 0;
    if (S.grab) { const g = S.grab, m = mon[g.m]; if (m) for (const [i, w] of g.p) { const ax = (g.x + g.o[i][0] - X[i]), ay = (g.y + g.o[i][1] - Y[i]), l = Math.hypot(ax, ay), f = Math.min(1, 1.6 / (l + .01)) * 260 * w * dt; VX[i] += ax * f - VX[i] * .10 * w; VY[i] += ay * f + G * dt * w - VY[i] * .10 * w; } }
    if (S.heat > .05) { // a slow lava-lamp churn, so hot jelly never quite stands still
      const q = S.heat * K.churn * dt; for (let i = 0; i < n; i++) if (M[i] > .5) { const w = (M[i] - .5) * 2 * q, x = X[i] * 1.047 + .6 * Math.sin(S.t * .11), y = Math.min(1, Y[i] / top); VX[i] += (-.85 * Math.sin(x) * Math.cos(y * 3.14) * 1 - VX[i] * .4) * w * 1.6; VY[i] += (.95 * Math.cos(x) * Math.sin(y * 3.14)) * w * 1.6; } }
    for (let i = 0; i < n; i++) { VY[i] -= G * dt; PX[i] = X[i]; PY[i] = Y[i]; let ax = VX[i] * dt, ay = VY[i] * dt; const l = Math.hypot(ax, ay); if (l > L) { ax *= L / l; ay *= L / l; } X[i] += ax; Y[i] += ay; C[i] *= .9; TG[i] *= .97; }
    pairs();
    for (const m of mon) shape(m, dt);
    balls(); for (let it = 0; it < 3; it++) { contacts(); for (let i = 0; i < n; i++) walls(i); }
    for (let i = 0; i < n; i++) { VX[i] = (X[i] - PX[i]) / dt; VY[i] = (Y[i] - PY[i]) / dt; const pl = mon[ID[i]].pull; if (pl > 0) { const v = Math.hypot(VX[i], VY[i]), q = v > 2.2 ? 1 - pl * .35 * (v - 2.2) / v : 1; VX[i] *= q; VY[i] *= q; } } // pulling together: brisk, never a bang
    // thickness: neighbours drag each other along. Hot jelly slides past the others, cold jelly grips a little.
    for (let q = 0; q < np; q += 2) {
      const i = pa[q], j = pa[q + 1], dx = X[j] - X[i], dy = Y[j] - Y[i], l2 = dx * dx + dy * dy, w = 1 - l2 / (h * h); if (w <= 0) continue;
      const same = ID[i] === ID[j]; let k; const m = Math.max(M[i], M[j]);
      if (same) k = w * (.16 + (K.mu - .16) * m); else { k = l2 < 1.21 * D * D ? .05 * (1 - m) + .015 : 0; if (l2 < 1.3 * D * D) { C[i] += .1 * w; C[j] += .1 * w; } }
      const ax = (VX[j] - VX[i]) * k * .5, ay = (VY[j] - VY[i]) * k * .5; VX[i] += ax; VY[i] += ay; VX[j] -= ax; VY[j] -= ay;
    }
    for (let i = 0; i < n; i++) { let k = 1 - .15 * dt; if (Y[i] < D * .8) k *= 1 - .06 * (1 - .55 * M[i]); VX[i] *= k; VY[i] *= 1 - .15 * dt; if (Math.abs(X[i]) > PAN.in - D && Y[i] < PAN.h) VY[i] *= 1 - .03 * M[i]; }
    // the glass press: heavy, but the jelly pushes back
    S.sq = (S.sq || 0) + ((S.press > .3 ? 1 : 0) - (S.sq || 0)) * .02;
    if (S.lidTo < 90) { const want = Math.max(S.lidTo, n * .0250 / (PAN.in * 2) * K.pack + .06) - S.lid, res = Math.exp(-S.press * .55); S.lid += Math.max(-5 * res * dt, Math.min(9 * dt, want)); if (S.lid > 90) S.lid = S.lidTo; }
  }
  for (const m of mon) { stretch(m); face(m, dt0); }
}
function heat(dt) {
  const n = N.n, H = S.heat;
  for (let q = 0; q < np; q += 2) { const i = pa[q], j = pa[q + 1], same = ID[i] === ID[j]; if (i >= n || j >= n) continue; const k = (same ? 1.3 : S.heat > 0 ? .5 : .04) * dt * (T[j] - T[i]) * .5; T[i] += k; T[j] -= k; }
  for (const m of mon) {
    const own = m.hot ? 1 : 0; let warm = 0;
    for (let i = m.s; i < m.s + m.n; i++) {
      const y = Y[i], hit = H * (1.25 * Math.exp(-y * 2.6) + .075) + own * .42; let t = T[i] + hit * dt; if (hit < .01) t -= .22 * dt; else if (!own && H < .3) t -= .03 * dt;
      t = Math.min(1.15, Math.max(0, t)); const want = sm(.22, .95, t);
      if (want >= M[i]) M[i] += (want - M[i]) * Math.min(1, dt * 5); else M[i] = Math.max(want, M[i] - dt * (DR[i] ? .55 : .03)); // sets again only once it is back where it belongs
      T[i] = t; warm += t;
    }
    m.warm = warm / m.n; const cool = !own && H < .02 && m.warm < .75 && (m.melt > .012 ); m.pull += ((cool ? 1 : 0) - m.pull) * Math.min(1, dt * .8); if (m.pull < .01) m.pull = 0;
  }
}
function stretch(m) {
  for (let p = 0; p < m.n; p++) {
    const i = m.s + p, { l, i: v } = m.nb[p]; let a = 1e-4, b = 0, c = 0, d = 1e-4;
    for (const q of l) { const j = m.s + q, x = X[j] - X[i], y = Y[j] - Y[i], u = QX[j] - QX[i], w = QY[j] - QY[i]; a += x * u; b += x * w; c += y * u; d += y * w; }
    const A = a * v[0] + b * v[1], B = a * v[1] + b * v[2], E = c * v[0] + d * v[1], H = c * v[1] + d * v[2], de = A * H - B * E, o = i * 4;
    if (de > .3 && de < 3 && M[i] < .97) { F[o] = H / de; F[o + 1] = -E / de; F[o + 2] = -B / de; F[o + 3] = A / de; } // inverse, by columns
    else { const an = Math.atan2(E - B, A + H), s = Math.sin(an), k = Math.cos(an); F[o] = k; F[o + 1] = -s; F[o + 2] = s; F[o + 3] = k; }
  }
}
// ---- eyes and mouth: pinned to the cold jelly, set adrift in the hot
function face(m, dt) {
  const all = [...m.eyes, m.mouth], e = m.s + m.n;
  for (const f of all) {
    let W = 0, ax = 0, ay = 0, mt = 0, V = 0, vx = 0, vy = 0, near = 1e9, nx = 0, ny = 0, ox = 0, oy = 0; const mouth = f === m.mouth, rr = Math.max(f.r * .9, D * 1.6);
    for (let i = m.s; i < e; i++) {
      const u = f.qx - QX[i], v = f.qy - QY[i], r2 = u * u + v * v; if (r2 < rr * rr * 2.2) { const w = (1 - r2 / (rr * rr * 2.2)) ** 2 * (SH[i] || !CORE[i] ? .01 : Z[i]), o = i * 4, a = F[o], b = F[o + 2], c = F[o + 1], d = F[o + 3], de = a * d - b * c || 1; W += w; ax += w * (X[i] + (d * u - b * v) / de); ay += w * (Y[i] + (-c * u + a * v) / de); mt += w * M[i]; }
      const dx = X[i] - f.x, dy = Y[i] - f.y, l2 = dx * dx + dy * dy; if (l2 < near) { near = l2; nx = dx; ny = dy; } if (l2 < rr * rr * 1.7) { const w = 1 - l2 / (rr * rr * 1.7); V += w; vx += w * VX[i]; vy += w * VY[i]; ox += w * dx; oy += w * dy; }
    }
    if (W) { ax /= W; ay /= W; mt /= W; } f.m += ((W ? mt : 1) - f.m) * Math.min(1, dt * 4); const q = sm(.35, .8, f.m), px = f.x, py = f.y;
    if (q < 1) { const k = q > 0 ? (1 - q) * Math.min(1, dt * 14) : 1; f.x += (ax - f.x) * k; f.y += (ay - f.y) * k; let da = m.a - f.a; da = Math.atan2(Math.sin(da), Math.cos(da)); f.a += da * (q > 0 ? k * .6 : 1); }
    if (q > 0) {
      if (V > .5) { vx /= V; vy /= V; ox /= V; oy /= V; f.vx = vx; f.vy = vy; const c = 1.7 * q; f.x += (vx * q * .97 + ox * c * .7) * dt; f.y += (vy * q * .97 + oy * c * .55) * dt; }
      else { f.vy = 0; const l = Math.sqrt(near) || 1; f.x += nx / l * Math.min(l, 6 * dt); f.y += ny / l * Math.min(l, 6 * dt); }
      for (const g of all) if (g !== f) { const dx = f.x - g.x, dy = f.y - g.y, l = Math.hypot(dx, dy) || .01, w = (f.r + g.r) * 1.05 + .55 * q; if (l < w) { const k = (w - l) / l * q * dt * (l < (f.r + g.r) * .95 ? 5 : .7); f.x += dx * k; f.y += dy * k * .6; } }
      f.a += ((f.x - px) * -.5 / Math.max(.2, f.r) * .35 + Math.sin(f.t * .7 + (f.j || 0) * 2.3) * .10 * dt) * q;
    }
    // too far from home when the jelly sets: sinks in and pops up again at its place
    if (m.pull > .15 && m.fr) { const g = m.fr, hx = g[0] + g[2] * f.qx + g[3] * f.qy, hy = g[1] + g[4] * f.qx + g[5] * f.qy, l = Math.hypot(hx - f.x, hy - f.y); if (q > .1 && !f.gone) { let in_ = false; for (let i = m.s; i < e && !in_; i++) in_ = CORE[i] === 1 && Math.abs(X[i] - f.x) < D && Math.abs(Y[i] - f.y) < D; if (l > 1.3 || !in_) f.gone = true; else { const k = Math.min(l, m.pull * Math.min(3.2, .5 + l * 5) * dt) / (l + 1e-4); f.x += (hx - f.x) * k; f.y += (hy - f.y) * k; const da = Math.atan2(Math.sin(m.a - f.a), Math.cos(m.a - f.a)); f.a += da * Math.min(1, dt * 4); } } if (f.gone && f.s < .06) { f.x = hx; f.y = hy; f.a = m.a; f.gone = false; f.m = .2; } } else f.gone = false;
    f.s += ((f.gone ? 0 : 1) - f.s) * Math.min(1, dt * (f.gone ? 11 : 6)); if (f.gone) f.s = Math.max(.05, f.s - dt * .8);
    const R = mouth ? f.r * .5 : f.r, L = PAN.in - R; f.x = Math.max(-L, Math.min(L, f.x)); if (f.y < R) f.y = R; if (f.y > S.lid - R) f.y = S.lid - R; f.t = (f.t || 0) + dt;
    if (mouth) { // a mouth never gets wider than the jelly it is in
      const balls_ = q > 0 ? mon.flatMap(o => o.eyes).filter(g => Math.hypot(g.x - f.x, g.y - f.y) < f.r * 2 + g.r) : []; for (const g of balls_) { const dx = f.x - g.x, dy = f.y - g.y, l = Math.hypot(dx, dy) || .01, w = g.r * 1.1 + f.r * .5; if (l < w) { const k = (w - l) / l * Math.min(1, dt * 7) * q; f.x += dx * k; f.y += dy * k; } }
      const lim = q > 0 ? 1.8 : 1.2, reach = (ux, uy, max) => { let d = 0; for (; d < max; d += D * .6) { const x = f.x + ux * d, y = f.y + uy * d; let ok = false; for (let i = m.s; i < e && !ok; i++) ok = Z[i] > .5 && Math.abs(X[i] - x) < D * .75 && Math.abs(Y[i] - y) < D * .75; for (let k = 0; k < balls_.length && ok; k++) { const g = balls_[k]; if (Math.hypot(g.x - x, g.y - y) < g.r * 1.05) ok = d === 0; } if (!ok) break; } return d; };
      const c = Math.cos(f.a), s = Math.sin(f.a), w = f.r * lim, r0 = reach(c, s, w), r1 = reach(-c, -s, w), u0 = reach(-s, c, f.r), u1 = reach(s, -c, f.r * 1.2), g = Math.min(1, dt * 7) * q;
      f.x += (c * (r0 - r1) - s * (u0 - u1 * .85)) * .5 * g; f.y += (s * (r0 - r1) + c * (u0 - u1 * .85)) * .5 * g;
      const a = Math.min(lim, Math.max(.22, (Math.min(r0, r1) - D * .85) / f.r / 1.05)), b = Math.min(1.4, Math.max(.3, (Math.min(u0 * 1.6, u1) - D * .3) / f.r * 1.15)); f.fit += ((q > 0 ? a : lim) - f.fit) * Math.min(1, dt * 7); f.fiy += ((q > 0 ? b : 1.4) - f.fiy) * Math.min(1, dt * 7);
    }
  }
}
export function pick(x, y) { let b = -1, d = .3; for (let i = 0; i < N.n; i++) { const l = Math.hypot(X[i] - x, Y[i] - y); if (l < d) { d = l; b = i; } } return b < 0 ? null : mon[ID[b]]; }
export function grab(m, x, y) { const p = [], o = {}; for (let i = m.s; i < m.s + m.n; i++) { const l = Math.hypot(X[i] - x, Y[i] - y), r = .35 + m.R * .45; if (l < r) { p.push([i, (1 - l / r) * .8 + .2]); o[i] = [X[i] - x, Y[i] - y]; } } S.grab = p.length ? { m: mon.indexOf(m), p, o, x, y } : null; }
export const START = [[5, 1.12, -1.6, 1.2], [4, .96, 1.3, 1.1], [3, .86, -.2, 3], [2, .74, 1.9, 3.2], [1, .62, -2.1, 3.4], [6, 1.1, .3, 5.2], [0, .5, 2.1, 5]];
