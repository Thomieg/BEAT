// Rumble's lightning: a plasma globe. Thin bright threads wander from the cloud to the glass, fork, and grab whoever gets zapped.
const h = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const n1 = x => { const i = Math.floor(x), f = x - i, w = f * f * (3 - 2 * f); return (h(i) * (1 - w) + h(i + 1) * w) * 2 - 1; };
const MAX = 26000, F = 9; export const verts = { d: new Float32Array(MAX * F), n: 0 };
const put = (x, y, z, v, e, r, g, b) => { const d = verts.d, o = verts.n++ * F; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = v; d[o + 4] = e; d[o + 5] = r; d[o + 6] = g; d[o + 7] = b; };
// A shiny Rumble throws foil lightning: the colour runs through the whole rainbow along every thread. foil is the clock, or -1 for everyone else.
let foil = -1; const hue = q => [0, .33, .67].map(o => { const v = .5 + .5 * Math.cos(6.2832 * (q + o)); return v * v * 1.15 + .04; });
// One ribbon of light along a path. e sets how sharply it fades towards its edges.
function ribbon(P, w, e, c, a, taper, sh = 0) {
  const n = P.length; if (verts.n + n * 2 + 2 > MAX) return;
  for (let i = 0; i < n; i++) {
    const p = P[i], q = P[Math.min(n - 1, i + 1)], o = P[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, u = i / (n - 1), k = w * (1 - taper * u), nx = -dy / l * k, ny = dx / l * k, s = a * Math.min(1, u * 9); if (foil >= 0) { const r = hue(p[0] * .13 + p[1] * .17 + u * .55 - foil * .7 + sh), m = w < .11 ? .5 : 0; c = r.map(v => (v * (1 - m) + m) * (w < .11 ? 1.1 : 1.05)); }
    if (!i) put(p[0] + nx, p[1] + ny, 1.7, 1, e, 0, 0, 0);
    put(p[0] + nx, p[1] + ny, 1.7, 1, e, c[0] * s, c[1] * s, c[2] * s); put(p[0] - nx, p[1] - ny, 1.7, -1, e, c[0] * s, c[1] * s, c[2] * s);
    if (i === n - 1) put(p[0] - nx, p[1] - ny, 1.7, -1, e, 0, 0, 0);
  }
}
// W: half the jar's width, or a function that gives it for each height (the flask)
const half = (W, y) => typeof W === 'function' ? W(y) : W;
function path(x0, y0, x1, y1, seed, t, wild, W, free) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, n = Math.max(8, Math.min(46, Math.round(L * 8))), P = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, s = u * L, env = Math.sin(Math.min(1, u * 1.25) * Math.PI * .5) * (free ? 1 : Math.min(1, (1 - u) * 4)), d = env * wild * (Math.min(1.1, L * .2) * n1(s * .55 - t * 1.5 + seed * 17) + .2 * n1(s * 1.7 + t * 3.1 + seed * 5) + .085 * n1(s * 5.5 - t * 9 + seed * 3));
    const y = Math.max(.03, y0 + dy * u + ny * d), w = half(W, y); P.push([Math.max(-w, Math.min(w, x0 + dx * u + nx * d)), y]);
  }
  return P;
}
const PINK = [1, .34, .74], BLUE = [.34, .36, 1], CORE = [.95, .86, 1];
function thread(P, k, a, hot) { ribbon(P, .62 * k, 3.2, hot ? [.62, .5, 1] : BLUE, .26 * a, .25, .18); ribbon(P, .17 * k, 1.7, hot ? [.8, .7, 1] : PINK, .6 * a, .45); ribbon(P, .05 * k, .8, CORE, 1.25 * a, .5); }
// src: the cloud. grow 0..1: how far the threads reach. bolts: who is being zapped right now. Returns the bright spots, for glow and sprites.
export function plasma(t, src, W, top, grow, bolts) {
  foil = src.shiny ? t : -1; verts.n = 0; const spots = [], H = typeof W === 'function' ? W(0) : W, N = H > 4 ? 15 : 12, X = src.x, Y = src.y, big = H > 4 ? 1.35 : 1, reach = (cx, sy, d) => { if (H === W) return d; for (let q = .1; q < d; q += .1) if (Math.abs(X + cx * q) > W(Y + sy * q)) return q; return d; };
  for (let i = 0; i < N; i++) {
    const s = i + 1, a = (i + .5) / N * 6.2832 + n1(t * .42 + s * 7.3) * .42 + Math.floor(t * 1.7 + h(s) * 5) * 2.4 * (h(s * 3) > .7 ? 1 : 0), cx = Math.cos(a), sy = Math.sin(a), d = reach(cx, sy, Math.min(cx ? (Math.sign(cx) * H - X) / cx : 1e9, sy ? ((sy > 0 ? top : 0) - Y) / sy : 1e9, 40)), open = Y + sy * d > top - .1, g = d * grow * (open ? .8 : 1);
    const al = (.62 + .38 * n1(t * 7 + s * 3.7)) * Math.min(1, grow * 2) * (open ? .7 : 1), P = path(X + cx * src.R * .55, Y + sy * src.R * .55, X + cx * g, Y + sy * g, s, t, 1, W, grow < .97 || open);
    thread(P, big * (.75 + .5 * h(s * 9)), al, false);
    for (let j = 0; j < 3; j++) { // forks, each off to its own bit of glass
      const u = .3 + .22 * j + .1 * n1(t * .8 + s + j * 5), p = P[Math.floor(u * (P.length - 1))], b = a + (j % 2 ? -1 : 1) * (.4 + .35 * h(s * 5 + j)) + n1(t * .9 + s * 2 + j) * .25, L = d * (.42 - .06 * j) * grow, ey = Math.max(.03, Math.min(top + .3, p[1] + Math.sin(b) * L)), ew = half(W, ey), E = [Math.max(-ew, Math.min(ew, p[0] + Math.cos(b) * L)), ey], Q = path(p[0], p[1], ...E, s * 3 + j * 11, t * 1.15, .8, W, true);
      thread(Q, big * .5, al * .62, false); if (j < 2) { const m = Q[Q.length >> 1], c = b + (j ? .7 : -.7); thread(path(m[0], m[1], m[0] + Math.cos(c) * L * .4, Math.max(.03, m[1] + Math.sin(c) * L * .4), s * 13 + j, t * 1.4, .7, W, true), big * .32, al * .45, false); }
    }
    const e = P[P.length - 1]; if (!open && grow > .9) { for (let j = -1; j < 2; j += 2) { const flat = Math.abs(Math.abs(e[0]) - half(W, e[1])) < .12, r = .55 + .2 * n1(t * 5 + s + j); thread(path(e[0], e[1], flat ? e[0] - Math.sign(e[0]) * .1 : e[0] + j * r, flat ? Math.max(.03, e[1] + j * r) : .08, s * 21 + j, t * 2, .5, W, true), big * .4, al * .6, false); } spots.push([e[0], e[1], .75 * big, ...PINK, .42 * al]); }
    const m = P[P.length >> 1]; spots.push([m[0], m[1], 1.1 * big, .3, .28, .9, .16 * al, 1]);
  }
  for (const b of bolts) { const q = Math.max(0, 1 - b.a / .34); if (!q) continue; for (let j = 0; j < 3; j++) if (j < (b.n || 3)) thread(path(b.from ? b.from.x : X, b.from ? b.from.y : Y, b.x, b.y, b.s + j * 7, t * 2.2 + j, .8 - .2 * j, W, false), big * (j ? .8 : 1.7) * (b.k || 1), q * (j ? .7 : 1.3) * (b.k || 1), true); if (!b.k) for (let j = 0; j < 6; j++) { const c = j * 1.047 + b.s, r = b.r * (1.5 + .5 * h(b.s + j)); thread(path(b.x, b.y, b.x + Math.cos(c) * r, Math.max(.05, b.y + Math.sin(c) * r), b.s + j * 3, t * 3, .7, W, true), big * .5, q, true); } spots.push([b.x, b.y, b.r * 2.4, .7, .6, 1, .6 * q * (b.k || 1)]); }
  spots.push([X, Y, src.R * 1.7, .6, .35, 1, .22 * grow]);
  if (foil >= 0) spots.forEach((s, i) => { const c = hue(s[0] * .13 + s[1] * .17 - t * .7 + i * .05); s[3] = c[0]; s[4] = c[1]; s[5] = c[2]; s[6] *= 1.25; });
  return spots;
}
