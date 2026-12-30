// The jelly. Every monster is a crowd of small particles. Cold, the crowd remembers the monster's shape and springs back to it; hot, it forgets and runs like thick syrup.
// All particles push on each other, so melted jelly can run through any gap wider than a particle, and cannot get through where the others are pressed together.
import { KINDS, field } from './monsters.js';
export const D = .17, PAN = { in: 3, rc: .8, h: 6.3 };
const MAX = 1700, h = D * 2.3, SUB = 7, G = 15;
export const N = { n: 0 }, X = new Float32Array(MAX), Y = new Float32Array(MAX), VX = new Float32Array(MAX), VY = new Float32Array(MAX), QX = new Float32Array(MAX), QY = new Float32Array(MAX), T = new Float32Array(MAX), M = new Float32Array(MAX), C = new Float32Array(MAX), F = new Float32Array(MAX * 4), ID = new Int16Array(MAX), DR = new Uint8Array(MAX);
const PX = new Float32Array(MAX), PY = new Float32Array(MAX), HM = new Float32Array(MAX);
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
  for (const [u, v] of pts) { X[i] = x + (u * c - v * n) * R; Y[i] = y + (u * n + v * c) * R; VX[i] = VY[i] = T[i] = M[i] = C[i] = 0; QX[i] = u * R; QY[i] = v * R; F.set([1, 0, 0, 1], i * 4); i++; }
  N.n = i;
  // neighbours in the monster's own shape, for the local stretch
  const nb = []; for (let p = s; p < i; p++) { const l = []; let a0 = 0, b0 = 0, d0 = 0; for (let q = s; q < i; q++) if (q !== p) { const dx = QX[q] - QX[p], dy = QY[q] - QY[p]; if (dx * dx + dy * dy < (D * 2.1) ** 2) { l.push(q - s); a0 += dx * dx; b0 += dx * dy; d0 += dy * dy; } } a0 += 1e-4; d0 += 1e-4; const D0 = a0 * d0 - b0 * b0; nb.push({ l, i: [d0 / D0, -b0 / D0, a0 / D0] }); }
  const kd = KINDS[k], f3 = field(kd.parts);
  const front = (x, y) => { let z = 1; for (let i = 0; i < 24; i++) { const d = f3(x, y, z); if (d < .002) break; z -= d * .9; } return Math.max(0, z); };
  const m = { k, R, s, n: i - s, nb, hot: false, a, x, y, melt: 0, born: 0, pull: 0, vis: 1,
    eyes: kd.eyes.map(([x, y, r, z], j) => ({ qx: x * R, qy: y * R, r: r * R, z: (z ?? front(x, y) - r * .42) * R, full: z != null, x: 0, y: 0, vx: 0, vy: 0, a: 0, roll: 0, t: Math.random() * 9, lx: 0, ly: 0, m: 0, j })),
    mouth: { qx: kd.mouth[0] * R, qy: kd.mouth[1] * R, r: kd.mouth[2] * R, x: 0, y: 0, vx: 0, vy: 0, a: 0, m: 0, sx: 1, sy: 1 }, blink: 1 + Math.random() * 4, lid: 0 };
  for (let p = s; p < i; p++) ID[p] = mon.length; mon.push(m); for (const e of [...m.eyes, m.mouth]) { e.x = x + e.qx * c - e.qy * n; e.y = y + e.qx * n + e.qy * c; e.a = a; }
  return m;
}
export function clear() { N.n = 0; mon.length = 0; S.grab = null; }
export function remove(m) {
  const j = mon.indexOf(m); if (j < 0) return; const e = m.s + m.n, t = N.n;
  for (const A of [X, Y, VX, VY, QX, QY, T, M, C, ID]) A.copyWithin(m.s, e, t); F.copyWithin(m.s * 4, e * 4, t * 4); N.n -= m.n; mon.splice(j, 1);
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
  const an = Math.atan2(c - b, a + d), cs = Math.cos(an), sn = Math.sin(an), dt0 = s0 * s2 - s1 * s1;
  let A = (a * s2 - b * s1) / dt0, B = (b * s0 - a * s1) / dt0, Cc = (c * s2 - d * s1) / dt0, Dd = (d * s0 - c * s1) / dt0; const de = A * Dd - B * Cc;
  if (de > .2) { const q = 1 / Math.sqrt(de); A *= q; B *= q; Cc *= q; Dd *= q; } else { A = cs; B = -sn; Cc = sn; Dd = cs; }
  const be = .62; A = A * be + cs * (1 - be); B = B * be - sn * (1 - be); Cc = Cc * be + sn * (1 - be); Dd = Dd * be + cs * (1 - be); m.a = an;
  for (let i = m.s; i < e; i++) {
    const u = QX[i] - qx, v = QY[i] - qy, gx = cx + A * u + B * v - X[i], gy = cy + Cc * u + Dd * v - Y[i], w = 1 - M[i]; let k = .16 * w * w * w; const l = Math.hypot(gx, gy);
    if (m.pull > 0 && M[i] > .05) k = Math.max(k, .03 * m.pull * Math.min(1, .22 / (l + .01))); // cooling down: the runny bits crawl home
    X[i] += gx * k; Y[i] += gy * k; if (m.pull > 0) { PX[i] += gx * k * .92 * m.pull; PY[i] += gy * k * .92 * m.pull; } DR[i] = l < .11 ? 1 : 0;
  }
}
// how crowded it is inside a neatly packed monster
let RHO = 0, RHN = 0; for (let a = -4; a < 5; a++) for (let b = -4; b < 5; b++) if (a || b) { const w = 1 - Math.hypot(a + b * .5, b * .866) * D / h; if (w > 0) { RHO += w * w; RHN += w * w * w; } }
const GH = new Uint8Array(1024), HOME = new Uint8Array(MAX).fill(1), TG = new Float32Array(MAX), R1 = new Float32Array(MAX), R2 = new Float32Array(MAX); export const K = { k: .10, kn: .03, coh: .0016, mu: .13, soft: .38, gap: 1.4, push: .035, wedge: .35, pack: 1.02, shut: 1.18, churn: 6.5 };
function contacts() {
  const n = N.n; R1.fill(0, 0, n); R2.fill(0, 0, n); const r0 = RHO + K.kn / K.k * RHN * .4;
  for (let q = 0; q < np; q += 2) { const i = pa[q], j = pa[q + 1], dx = X[j] - X[i], dy = Y[j] - Y[i], w = 1 - Math.sqrt(dx * dx + dy * dy) / h; PW[q >> 1] = w; if (w <= 0) continue; const a = w * w, b = a * w; R1[i] += a; R1[j] += a; R2[i] += b; R2[j] += b; }
  for (let q = 0; q < np; q += 2) {
    const w = PW[q >> 1]; if (w <= 0) continue; const i = pa[q], j = pa[q + 1]; let dx = X[j] - X[i], dy = Y[j] - Y[i], l = Math.sqrt(dx * dx + dy * dy); if (l < 1e-5) { dx = 1e-4; l = 1e-4; }
    const mi = M[i], mj = M[j], mm = mi > mj ? mi : mj, same = ID[i] === ID[j], tg = same ? 0 : Math.max(TG[i] * (1 - mi), TG[j] * (1 - mj)), lo = D * (.985 - K.soft * (same ? (mi + mj) * .5 : mm * (1 - tg)) + .12 * tg * mm); let f = 0;
    if (!same && mm < .5 && l < D * K.shut) { TG[i] = Math.min(1, TG[i] + .12); TG[j] = Math.min(1, TG[j] + .12); } // pressed shut
    if (l < lo) f = (l - lo) * .43;
    else if (!same && l < D * K.gap) f = -K.push * D * (1 - mm) * (1 - (l - lo) / (D * K.gap - lo)); // two cold ones lie loosely together: a crack that hot jelly can find, until something presses it shut
    if (mm > .02) { // runny: pressure keeps its volume, a slight pull holds drops and strings together
      let P = K.k * ((R1[i] + R1[j]) * .5 - r0); const Pn = K.kn * (R2[i] + R2[j]) * .5; if (P < 0) P = same ? Math.max(P, -Pn * w - K.coh) : Math.max(P, -Pn * w);
      f -= (P * w + Pn * w * w) * D * .5 * mm; }
    if (f && same && (HOME[i] === 0 || HOME[j] === 0)) f *= .15; // changing places inside
    if (f && !same && (HOME[i] === 0 || HOME[j] === 0 || GH[ID[i] * 32 + ID[j]])) f *= .06; // on its way home: slips past the others
    if (f) { f /= l; const b = same ? 1 : 1 - (mi - mj) * K.wedge * (1 - 2 * tg); X[i] += dx * f * b; Y[i] += dy * f * b; X[j] -= dx * f * (2 - b); Y[j] -= dy * f * (2 - b); }
  }
}
// two that set again in the same place are eased apart first
function apart(dt) {
  GH.fill(0); for (const m of mon) { let x = 0, y = 0; for (let i = m.s; i < m.s + m.n; i++) { x += X[i]; y += Y[i]; } m.x = x / m.n; m.y = y / m.n; m.gh = false; }
  for (let a = 0; a < mon.length; a++) for (let b = a + 1; b < mon.length; b++) {
    const A = mon[a], B = mon[b]; if (!(A.pull > .1 && A.melt < .97) && !(B.pull > .1 && B.melt < .97)) continue; let dx = B.x - A.x, dy = B.y - A.y; const l = Math.hypot(dx, dy) || .01, w = (A.R + B.R) * .9; if (l >= w) continue;
    GH[a * 32 + b] = GH[b * 32 + a] = 1; A.gh = B.gh = true; const s = Math.min(w - l, .5) * 5 * dt * Math.max(1 - A.melt, 1 - B.melt), q = B.n / (A.n + B.n); if (Math.abs(dx) < .2) dx = dx < 0 ? -.2 : .2; if (dy < 0 && A.y < .8 || dy > 0 && B.y < .8) dy = 0;
    for (const [m, k] of [[A, -s * q], [B, s * (1 - q)]]) for (let i = m.s; i < m.s + m.n; i++) { X[i] += dx / l * k; Y[i] += dy / l * k; }
  }
}
export function step(dt0) {
  const n = N.n, dt = dt0 / SUB; heat(dt0); apart(dt0); S.t = (S.t || 0) + dt0; let top = 1; for (let i = 0; i < n; i++) if (M[i] > .5 && Y[i] > top) top = Y[i];
  for (const m of mon) { m.born += dt0; let s = 0; for (let i = m.s; i < m.s + m.n; i++) { const c = 1 - M[i]; HM[i] = c * c + (m.pull > 0 ? .004 : 1e-5); s += M[i]; } m.melt = s / m.n; }
  for (const m of mon) for (let i = m.s, p = m.pull > .15; i < m.s + m.n; i++) HOME[i] = p ? DR[i] : 1;
  for (let u = 0; u < SUB; u++) {
    const L = .45 * D; S.press = 0;
    if (S.grab) { const g = S.grab, m = mon[g.m]; if (m) for (const [i, w] of g.p) { const ax = (g.x + g.o[i][0] - X[i]), ay = (g.y + g.o[i][1] - Y[i]), l = Math.hypot(ax, ay), f = Math.min(1, 1.6 / (l + .01)) * 260 * w * dt; VX[i] += ax * f - VX[i] * .10 * w; VY[i] += ay * f + G * dt * w - VY[i] * .10 * w; } }
    if (S.heat > .05) { // a slow lava-lamp churn, so hot jelly never quite stands still
      const q = S.heat * K.churn * dt; for (let i = 0; i < n; i++) if (M[i] > .5) { const w = (M[i] - .5) * 2 * q, x = X[i] * 1.047 + .6 * Math.sin(S.t * .11), y = Math.min(1, Y[i] / top); VX[i] += (-.85 * Math.sin(x) * Math.cos(y * 3.14) * 1 - VX[i] * .4) * w * 1.6; VY[i] += (.95 * Math.cos(x) * Math.sin(y * 3.14)) * w * 1.6; } }
    for (let i = 0; i < n; i++) { VY[i] -= G * dt; PX[i] = X[i]; PY[i] = Y[i]; let ax = VX[i] * dt, ay = VY[i] * dt; const l = Math.hypot(ax, ay); if (l > L) { ax *= L / l; ay *= L / l; } X[i] += ax; Y[i] += ay; C[i] *= .9; TG[i] *= .97; }
    pairs();
    for (const m of mon) shape(m, dt);
    for (let it = 0; it < 3; it++) { contacts(); for (let i = 0; i < n; i++) walls(i); }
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
    m.warm = warm / m.n; const cool = !own && H < .02 && m.warm < .75 && (m.melt > .012 || m.gh); m.pull += ((cool ? 1 : 0) - m.pull) * Math.min(1, dt * .8); if (m.pull < .01) m.pull = 0;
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
      const u = f.qx - QX[i], v = f.qy - QY[i], r2 = u * u + v * v; if (r2 < rr * rr * 2.2) { const w = (1 - r2 / (rr * rr * 2.2)) ** 2, o = i * 4, a = F[o], b = F[o + 2], c = F[o + 1], d = F[o + 3], de = a * d - b * c || 1; W += w; ax += w * (X[i] + (d * u - b * v) / de); ay += w * (Y[i] + (-c * u + a * v) / de); mt += w * M[i]; }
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
    const R = mouth ? f.r * .5 : f.r * .85, L = PAN.in - R; f.x = Math.max(-L, Math.min(L, f.x)); if (f.y < R) f.y = R; if (f.y > S.lid - R) f.y = S.lid - R; f.t = (f.t || 0) + dt;
  }
}
export function pick(x, y) { let b = -1, d = .3; for (let i = 0; i < N.n; i++) { const l = Math.hypot(X[i] - x, Y[i] - y); if (l < d) { d = l; b = i; } } return b < 0 ? null : mon[ID[b]]; }
export function grab(m, x, y) { const p = [], o = {}; for (let i = m.s; i < m.s + m.n; i++) { const l = Math.hypot(X[i] - x, Y[i] - y), r = .35 + m.R * .45; if (l < r) { p.push([i, (1 - l / r) * .8 + .2]); o[i] = [X[i] - x, Y[i] - y]; } } S.grab = p.length ? { m: mon.indexOf(m), p, o, x, y } : null; }
export const START = [[5, 1.12, -1.6, 1.2], [4, .96, 1.3, 1.1], [3, .86, -.2, 3], [2, .74, 1.9, 3.2], [1, .62, -2.1, 3.4], [6, 1.1, .3, 5.2], [0, .5, 2.1, 5]];
