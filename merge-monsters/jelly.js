import { halfAt } from './monsters.js';
// Soft-disc physics. Each monster is a springy disc for stacking, plus a ring of 40 radii that squashes and wobbles for looks.
export const N = 40, TAU = Math.PI * 2;
const G = 24, SUB = 6, SOFT = .0011, MELT = 1.7; // MELT: how briskly two monsters melt into one (about a quarter of a second; any slower feels like the game hangs)
const C = new Float32Array(N), S = new Float32Array(N); for (let i = 0; i < N; i++) { C[i] = Math.cos(i / N * TAU); S[i] = Math.sin(i / N * TAU); }
export const feel = { k: 760, d: 8.5 }; // how the skin springs back; New Graphics uses a softer, longer wobble. Looks only: stacking never sees it
let uid = 1;
export function makeBody(kind, R, x, y) {
  return { id: uid++, kind, R0: R, R, x, y, px: x, py: y, vx: 0, vy: 0, a: 0, w: 0, im: 1 / (R ** 1.7), s: new Float32Array(N).fill(1), v: new Float32Array(N), gap: new Float32Array(N).fill(1), con: new Float32Array(N), near: [], press: 0, age: 0, grow: 1, gv: 0, merging: null, landed: false, over: 0, zs: 1, bub: 0 };
}
export class Jar {
  constructor(on, M) { this.M = M; this.b = []; this.merges = []; this.on = on; this.t = 0; this.gx = 0; this.gy = 1; this.pow = null; this.calm = 0; this.need = 2; this.g0 = 1; this.sg = 1; this.planks = []; this.holes = []; this.crowd = 1; this.rnd = Math.random; this.ids = 0; this.cozy = 0; } // crowd: how much room different monsters take from each other (less while the tide carries them past one another)
  add(b) { if (this.ids) b.id = ++this.ids; this.b.push(b); return b; } // ids: counted from 1 in a puzzle, where the same drop has to go the same way every time (rnd too)
  poke(b, dx, dy, j) { const a = Math.atan2(dy, dx); for (let i = 0; i < N; i++) b.v[i] -= j * Math.cos(2 * (i / N * TAU - a)); }
  step(dt) {
    this.t += dt; this.calm = Math.max(0, this.calm - dt); if (this.pow) this.runPower(dt); const B = this.b, h = dt / SUB;
    for (const b of B) {
      b.age += dt; b.near.length = 0; b.press *= .8;
      b.gv += ((1 - b.grow) * 420 - b.gv * 17) * dt; b.grow = Math.max(.4, b.grow + b.gv * dt); b.R = b.R0 * b.grow;
    }
    const ls = Math.sin(this.M.lean || 0), lc = Math.cos(this.M.lean || 0), L = this.M.LINE, pairs = [], up = this.pow || this.calm > 0;
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j], r = (a.R + b.R) * 1.36, dx = b.x - a.x, dy = b.y - a.y; if (dx * dx + dy * dy < r * r) pairs.push([a, b]); }
    for (const m of this.merges) m.t += dt * MELT;
    for (const p of this.planks) { if (p.gate && !this.frozen) this.shutter(p, dt); this.swing(p, dt); } if (this.holes.length && !this.frozen) this.warp(dt); // frozen: the Level Builder's workbench, where the pieces do nothing
    if (this.need < 3) for (const b of B) if (b.wild && b.landed) this.drift(b, dt);
    if (this.cozy) for (const [a, b] of pairs) if (!a.wild && !b.wild && a.landed && b.landed && this.pair(a, b)) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, g = d - a.R - b.R; if (g < this.cozy && Math.abs((b.vx - a.vx) * dx + (b.vy - a.vy) * dy) / d < 2) { const f = 9 * dt / d; a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f; } } // cozy: twins who come to rest this close to each other lean in, so a puzzle is not lost by a hair
    for (let s = 0; s < SUB; s++) {
      for (const b of B) { if (b.tube) continue; b.ux = b.vx; b.uy = b.vy; if (!b.bub) { const g = G * this.gy * this.g0 * this.sg * h; b.vy -= g * lc; b.vx += G * this.gx * h - g * ls; } b.px = b.x; b.py = b.y; b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h; }
      for (const m of this.merges) { // drawn together, faster and faster
        const { a, b } = m, k = 1 - Math.exp(-h * MELT * (5 + m.t * 75)), dx = b.x - a.x, dy = b.y - a.y, wa = m.home ? +(m.home === b) : a.im / (a.im + b.im); if (m.home) { const e = Math.exp(-h * 16), g = m.home; m.me.vx = g.vx + (m.me.vx - g.vx) * e; m.me.vy = g.vy + (m.me.vy - g.vy) * e; } a.x += dx * k * wa; a.y += dy * k * wa; b.x -= dx * k * (1 - wa); b.y -= dy * k * (1 - wa); if (m.c) { const c = m.c, q = 1 - Math.exp(-h * MELT * (8 + m.t * 75)); c.x += ((a.x + b.x) / 2 - c.x) * q; c.y += ((a.y + b.y) / 2 - c.y) * q; }
      }
      const hits = [];
      for (const [a, b] of pairs) {
        if ((a.merging && a.merging === b.merging) || (this.pow?.k === 8 && a.mate !== b && b.mate !== a && (a.mate || b.mate))) continue; // twins slip past the crowd
        if (a.tube || b.tube || !a.bub !== !b.bub || a.bub === 2 || b.bub === 2) continue; // bubbles float past everyone else, and nothing touches who is flying to the storm
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-4, r = a.bub ? (a.R + b.R) * 1.16 : (a.R + b.R) * (a.kind === b.kind ? 1 : this.crowd), o = r - d; if (o <= 0) continue;
        const hop = this.need < 3 && this.pow?.k === 3 && this.pow.b; if (hop && (a === hop || b === hop) && this.pair(a, b)) { this.soak(hop, a === hop ? b : a); continue; }
        this.push(a, b, dx / d, dy / d, o, Math.min(a.R, b.R), h, hits);
      }
      for (const b of B) { if (b.tube) continue; this.walls(b, h, hits); if (this.M.blocks) for (const q of this.M.blocks) this.block(b, q, h, hits); for (const p of this.planks) this.board(b, p, h, hits); if (b.stone === 'nap') { b.a = b.w = 0; } }
      for (const b of B) { if (b.tube) continue; if (b.y > L + (up ? 3.25 : 1.65) && b.y > b.py) b.y = b.py; const q = b.R * .7, m = Math.max(0, halfAt(this.M, b.y, q)); b.x = Math.max(-m, Math.min(m, b.x)); b.y = Math.max(q, b.y); b.vx = (b.x - b.px) / h; b.vy = (b.y - b.py) / h; }
      for (const c of hits) this.rub(c, h);
      const f = Math.exp(-h * 1.6), fv = Math.exp(-h * .25);
      for (const b of B) { if (b.tube) continue; b.w = (b.w - Math.sin(b.a + (this.M.lean || 0)) * 9 * h) * f; b.vx *= fv; b.vy *= fv; if (b.vy > 0 && b.y + b.R > L + (up ? 2.85 : .35)) b.vy = b.y > L + (up ? 2.85 : .85) ? 0 : b.vy * Math.exp(-h * 30); /* the lid: lifted while a power runs */ const v = Math.hypot(b.vx, b.vy); if (v > 26) { b.vx *= 26 / v; b.vy *= 26 / v; } }
    }
    if (this.need > 2) for (const b of B) (b.pals ??= []).length = 0;
    for (const [a, b] of pairs) {
      if (a.tube || b.tube || (a.merging && a.merging === b.merging) || !a.bub !== !b.bub || a.bub === 2 || b.bub === 2) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-4, p = (d * d + a.R * a.R - b.R * b.R) / (2 * d);
      if (this.crowd > .8 || a.kind === b.kind) { a.near.push(dx / d, dy / d, p / a.R); b.near.push(-dx / d, -dy / d, (d - p) / b.R); }
      if (d < (a.R + b.R) * (a.wild || b.wild ? 1.04 : 1.015) && this.pair(a, b)) { if (this.need > 2) { a.pals.push(b); b.pals.push(a); continue; } const hop = this.pow?.k === 3 && this.pow.b; if (hop === a) this.soak(a, b); else if (hop === b) this.soak(b, a); else this.melt(a, b); }
    }
    if (this.need > 2) for (const b of B) { const p = b.pals.filter(o => !o.merging); if (!b.merging && p.length > 1) { const m = this.melt(p[0], b); m.c = p[1]; m.c.merging = m; } } // three in a row: the one in the middle pulls the other two in
    for (const p of this.planks) if (p.pad && !this.frozen) this.weigh(p, dt);
    for (const b of B) { if (!b.tube) this.wallsNear(b); this.shape(b, dt); }
    for (const m of [...this.merges]) { const d = Math.hypot(m.a.x - m.b.x, m.a.y - m.b.y); if ((m.t > .19 && d < m.a.R * .5) || m.t > .4) { this.merges.splice(this.merges.indexOf(m), 1); this.fuse(m); } }
  }
  pair(a, b) { return ((a.kind === b.kind && !a.special) || (a.wild && (!b.special || b.wild)) || (b.wild && !a.special)) && !(a.gilt && b.gilt && Math.min(a.age, b.age) < 3) && !a.bub && !b.bub && !a.stone && !b.stone && !a.merging && !b.merging && !a.held && !b.held && !a.tube && !b.tube && a.age > (a.wait || .06) && b.age > (b.wait || .06); }
  melt(a, b) { const m = { a, b, t: 0, kind: a.wild ? (b.wild ? 3 : b.kind) : a.kind }; a.merging = b.merging = m; this.merges.push(m); this.on.start?.(m); return m; }
  // A Whoops rolls towards whoever is close enough and would melt with it: a nudge, never a jump.
  drift(b, dt) {
    let m = null, near = 1.1; for (const o of this.b) if (o !== b && o.landed && this.pair(b, o)) { const g = Math.hypot(o.x - b.x, o.y - b.y) - o.R - b.R; if (g < near) { near = g; m = o; } }
    if (!m) return; const dx = m.x - b.x, dy = m.y - b.y, d = Math.hypot(dx, dy) || 1, v = (b.vx * dx + b.vy * dy) / d; if (v < 3) { b.vx += dx / d * 17 * dt; b.w -= dx / d * 12 * dt; }
  }
  // Snork hops into a match: the one sitting there swallows him whole, and the hop is over.
  soak(me, o) { const m = this.melt(me, o), dx = o.x - me.x, dy = o.y - me.y, d = Math.hypot(dx, dy) || 1; m.home = o; m.me = me; m.nx = dx / d; m.ny = dy / d; me.w *= .2; this.poke(o, m.nx, m.ny, 3.2); this.poke(me, m.nx, m.ny, 3); this.pow = null; this.gx = 0; this.gy = 1; this.calm = 1.6; }
  push(a, b, nx, ny, o, r, h, hits) { // XPBD: springy up to a point, then firm
    const wa = a.im, wb = b ? b.im : 0, soft = SOFT * Math.max(.35, r) / (h * h), hard = r * .3;
    let l = o / (wa + wb + soft * (o > hard ? .12 : 1));
    a.x -= nx * l * wa; a.y -= ny * l * wa; if (b) { b.x += nx * l * wb; b.y += ny * l * wb; b.press += o / b.R / SUB; }
    a.press += o / a.R / SUB; hits.push([a, b, nx, ny, l / h]);
  }
  walls(b, h, hits) {
    const r = b.R; if (this.M.neck) { for (const [nx, ny, d] of this.flask(b)) if (d < r) this.push(b, null, nx, ny, r - d, r, h, hits); return; }
    if (r < this.M.RC && b.y < this.M.RC && Math.abs(b.x) > this.M.W - this.M.RC) {
      const cx = Math.sign(b.x) * (this.M.W - this.M.RC), dx = b.x - cx, dy = b.y - this.M.RC, d = Math.hypot(dx, dy) || 1e-4, o = d + r - this.M.RC; if (o > 0) this.push(b, null, dx / d, dy / d, o, r, h, hits); return;
    }
    if (b.x - r < -this.M.W) this.push(b, null, -1, 0, -this.M.W - b.x + r, r, h, hits);
    if (b.x + r > this.M.W) this.push(b, null, 1, 0, b.x + r - this.M.W, r, h, hits);
    if (b.y - r < 0) this.push(b, null, 0, -1, r - b.y, r, h, hits);
  }
  // The flask's glass around b: [towards it, how far]. The slope or the neck on b's side (whichever is nearer), the floor, and for somebody big the other side too.
  flask(b) {
    if (this.M.ball) return this.globe(b);
    const M = this.M, [N, Y] = M.neck, s = b.x < 0 ? -1 : 1, x = Math.abs(b.x), y = b.y, r = b.R, o = [], cx = x - (M.W - M.RC), cy = y - M.RC;
    if (r < M.RC && cx > 0 && M.nx * cy < M.ny * cx) { const d = Math.hypot(cx, cy) || 1e-4; o.push([s * cx / d, cy / d, M.RC - d]); return o; }
    for (const q of [1, -1]) { // u: how far along the slope, 0 where it meets the neck
      const X = x * q, u = (X - N) * M.ny - (y - Y) * M.nx; if (u >= 0) o.push([s * q * M.nx, M.ny, M.nc - M.nx * X - M.ny * y]); else if (y >= Y) o.push([s * q, 0, N - X]); else { const dx = N - X, dy = Y - y, d = Math.hypot(dx, dy) || 1e-4; o.push([s * q * dx / d, dy / d, d]); }
    }
    o.push([0, -1, y]); return o;
  }
  // The same for the round jar: the ball (when the way out from its middle through b meets glass), the edge where the neck begins, or the neck; and the floor.
  globe(b) {
    const M = this.M, [N, Y] = M.neck, o = [], dx = b.x, dy = b.y - M.ball, d = Math.hypot(dx, dy) || 1e-4, py = M.ball + dy / d * M.W, hit = py > 0 && py < Y && b.y < Y;
    if (hit) o.push([dx / d, dy / d, M.W - d]);
    for (const s of [1, -1]) if (b.y >= Y) o.push([s, 0, N - s * b.x]); else if (!hit || s * b.x < 0) { const ex = s * N - b.x, ey = Y - b.y, e = Math.hypot(ex, ey) || 1e-4; o.push([ex / e, ey / e, e]); }
    o.push([0, -1, b.y]); return o;
  }
  blockAt(b, [x0, x1, y0, y1]) { // direction and distance from b's middle to the nearest side of a block; from inside, the shortest way out
    const x = Math.max(x0, Math.min(x1, b.x)), y = Math.max(y0, Math.min(y1, b.y)), dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy); if (d > 1e-4) return [dx / d, dy / d, d];
    const W = this.M.W, o = [[0, -1, y1 - b.y], [0, 1, y0 > .3 ? b.y - y0 : 99], [1, 0, x0 > -W ? b.x - x0 : 99], [-1, 0, x1 < W ? x1 - b.x : 99]].sort((p, q) => p[2] - q[2])[0]; return [o[0], o[1], -o[2]];
  }
  block(b, q, h, hits) { const [nx, ny, d] = this.blockAt(b, q); if (d < b.R) this.push(b, null, nx, ny, b.R - d, b.R, h, hits); }
  // Planks: rounded boards that can lean, slide or turn. x, y middle, a angle, L half as long, T half as thick, go: [how far it slides, seconds there and back], spin: turning speed.
  swing(p, dt) { if (!p.go && !p.spin) return; p.stuck = p.jam > .34 ? (p.stuck || 0) + dt : 0; p.jam = 0; if (p.stuck > .12) { p.stuck = -.5; if (p.go) p.t = p.go[1] / 2 - p.t; if (p.spin) p.spin *= -1; } /* somebody is wedged in: back up */ p.t = (p.t || 0) + dt; p.x0 ??= p.x; if (p.go) { const q = TAU / p.go[1]; p.vx = p.go[0] * q * Math.cos(p.t * q); p.x = p.x0 + p.go[0] * Math.sin(p.t * q); } if (p.spin) { p.w = p.spin; p.a += p.spin * dt; } }
  // Puzzle pieces. A pad (pad: its name, need: the smallest kind that is heavy enough) is a board that notices who stands on it; every gate with that name slides shut or open into one of its ends (side), and stays so only while the pad is down. shut: closed while the pad is down instead of open.
  held(p) { let any = 0; for (const q of this.planks) if (q.pad === p.gate) { any = 1; if (!q.on) return !!p.shut; } return any ? !p.shut : !!p.shut; } // is it open right now
  shutter(p, dt) { p.L0 ??= p.L; p.gx0 ??= p.x; p.gy0 ??= p.y; const to = this.held(p) ? 1 : 0; p.q ??= to; if (p.q === to && p.set) return; p.set = 1; p.q = to > p.q ? Math.min(1, p.q + dt * 5) : Math.max(0, p.q - dt * 5); p.L = Math.max(p.T, p.L0 * (1 - p.q)); const d = (p.side || 1) * (p.L0 - p.L); p.x = p.gx0 + Math.cos(p.a) * d; p.y = p.gy0 + Math.sin(p.a) * d; }
  weigh(p, dt) { let on = false; for (const b of this.b) if (!b.tube && !b.bub && b.kind < 9 && b.kind >= p.need && this.boardAt(b, p)[2] < b.R + .07) { on = true; break; } p.up = on ? 0 : (p.up ?? 9) + dt; on = p.up < .12; if (on !== !!p.on) { p.on = on; this.on.pad?.(p); } p.dn = (p.dn || 0) + ((on ? 1 : 0) - (p.dn || 0)) * (1 - Math.exp(-dt * 16)); }
  // Holes come in pairs (with a gate name they open and close like one) (to: the other one). Whoever fits goes in and comes out of the other one just as fast, in the direction it points (a). Too big: right past it.
  warp(dt) {
    for (const h of this.holes) if (h.gate) { const to = this.held(h) ? 1 : 0; h.q = (h.q ?? to) + Math.max(-dt * 6, Math.min(dt * 6, to - (h.q ?? to))); }
    for (const b of this.b) {
      if (b.tube) { const q = b.tube, h = q.h, e = (q.t += dt) / .13; if (e < 1) { b.x += (h.x - b.x) * Math.min(1, dt * 26); b.y += (h.y - b.y) * Math.min(1, dt * 26); b.R = b.R0 * b.grow * (1 - .8 * e); b.a += dt * 20; b.near.length = 0; continue; }
        const o = this.holes[h.to], v = Math.max(q.v, 4); b.tube = null; b.from = o; b.x = b.px = o.x; b.y = b.py = o.y; b.vx = b.ux = Math.cos(o.a) * v; b.vy = b.uy = Math.sin(o.a) * v; b.a = 0; b.w = 0; b.grow = .5; b.gv = 5; b.R = b.R0 * .5; b.landed = true; this.on.hole?.(b, h, o); continue; }
      if (b.merging || b.stone || b.bub || b.held) continue; if (b.from) { if (Math.hypot(b.x - b.from.x, b.y - b.from.y) > b.from.r + .15) b.from = null; }
      for (const h of this.holes) if (h !== b.from && b.R0 <= h.r && !(h.q < .5) && Math.hypot(b.x - h.x, b.y - h.y) < h.r * .62) { b.tube = { h, t: 0, v: Math.hypot(b.vx, b.vy) }; this.on.hole?.(b, h); break; }
    }
  }
  // A bouncy board: what comes in goes out again, at the mirrored angle, a little slower (boing: how much is left).
  spring(a, b, nx, ny) {
    const p = b.plank, bn = b.vx * nx + b.vy * ny, v0 = a.ux * nx + a.uy * ny - bn, vn = a.vx * nx + a.vy * ny - bn; if (v0 >= 0 && v0 < 2.4) return false;
    const dv = (v0 < 0 ? v0 : -p.boing * v0) - vn; a.vx += nx * dv; a.vy += ny * dv; if (v0 < 0) return true; a.ux = a.vx; a.uy = a.vy;
    if (this.t - (p.hitT ?? -1) > .06) { p.hitT = this.t; p.hit = Math.min(1, v0 / 14); this.poke(a, nx, ny, Math.min(9, v0 * .7)); this.on.boing?.(a, p, v0, nx, ny); } return true;
  }
  boardAt(b, p) { const c = Math.cos(p.a), s = Math.sin(p.a), m = p.L - p.T, u = Math.max(-m, Math.min(m, (b.x - p.x) * c + (b.y - p.y) * s)), px = p.x + c * u, py = p.y + s * u, dx = px - b.x, dy = py - b.y, d = Math.hypot(dx, dy) || 1e-4; return [dx / d, dy / d, d - p.T, px, py]; }
  board(b, p, h, hits) { if (p.q > .97) return; const [nx, ny, d, px, py] = this.boardAt(b, p); if (d < b.R) p.jam = Math.max(p.jam || 0, 1 - d / b.R); if (d < b.R) this.push(b, { plank: p, im: 0, R: 1, w: 0, press: 0, x: 0, y: 0, vx: (p.vx || 0) - (p.w || 0) * (py - p.y), vy: (p.w || 0) * (px - p.x) }, nx, ny, b.R - d, b.R, h, hits); }
  wallsNear(b) {
    const r = b.R, n = b.near; for (const p of this.planks) { const [nx, ny, d] = this.boardAt(b, p); if (d < r * 1.4) n.push(nx, ny, d / r); } if (this.M.blocks) for (const q of this.M.blocks) { const [nx, ny, d] = this.blockAt(b, q); if (d < r * 1.4 && d > 0) n.push(nx, ny, d / r); }
    if (this.M.neck) { for (const [nx, ny, d] of this.flask(b)) if (d < r * 1.6) n.push(nx, ny, d / r); return; }
    if (r < this.M.RC && b.y < this.M.RC && Math.abs(b.x) > this.M.W - this.M.RC) { const cx = Math.sign(b.x) * (this.M.W - this.M.RC), dx = b.x - cx, dy = b.y - this.M.RC, d = Math.hypot(dx, dy) || 1e-4; n.push(dx / d, dy / d, (this.M.RC - d) / r); return; }
    if (b.x < 0) { n.push(-1, 0, (b.x + this.M.W) / r); } else n.push(1, 0, (this.M.W - b.x) / r);
    if (r > 1.4) n.push(b.x < 0 ? 1 : -1, 0, (this.M.W - Math.abs(b.x) + 2 * Math.abs(b.x)) / r);
    n.push(0, -1, b.y / r);
  }
  // Snork mid-hop is a rubber ball: what comes in goes back out, a little less each time.
  bounce(a, b, nx, ny) {
    const p = this.pow, me = p.b, s = a === me ? 1 : -1, o = s > 0 ? b?.plank ? null : b : a, mx = nx * s, my = ny * s, vo = o ? o.ux * mx + o.uy * my : 0, v0 = me.ux * mx + me.uy * my - vo; if (o && p.t < .3) { const k = me.vx * mx + me.vy * my - (o.vx * mx + o.vy * my); if (k > 0) { this.on.shove?.(o, k); o.vx += mx * k * 1.1; o.vy += my * k * 1.1; me.vx -= mx * k * .12; me.vy -= my * k * .12; } return true; } /* taking off: shoulder through */ if (v0 < 2.2) return v0 < 0; p.hits ??= 0;
    const e = Math.max(.66, .94 - p.hits * .035), vn = me.vx * mx + me.vy * my, dv = vo - e * v0 - vn; me.vx += mx * dv; me.vy += my * dv; me.w += (me.vx * -my + me.vy * mx) * .25; if (o) { const k = v0 * .45 * Math.min(1.6, o.im / me.im); o.vx += mx * k; o.vy += my * k; }
    if (this.t - (p.hitT ?? -1) > .07) { if (o) this.on.shove?.(o, v0); p.hitT = this.t; p.hits++; this.poke(me, mx, my, Math.min(11, v0 * .85)); if (o) this.poke(o, mx, my, Math.min(6, v0 * .45)); p.v0 = v0; p.nx = mx; p.ny = my; this.on.power?.('boing', p); } return true;
  }
  rub([a, b, nx, ny, jn], h) {
    if (b?.plank?.boing && !this.frozen && this.spring(a, b, nx, ny)) return;
    if (this.pow?.k === 3 && (a === this.pow.b || b === this.pow.b) && this.bounce(a, b, nx, ny)) return;
    const bx = b ? b.vx : 0, by = b ? b.vy : 0, wa = a.im, wb = b ? b.im : 0, vn = (bx - a.vx) * nx + (by - a.vy) * ny;
    if (-vn > 2.2) { const j = Math.min(7, -vn * .55); if (!a.hit || this.t - a.hit > .09) { a.hit = this.t; this.poke(a, nx, ny, j * (b ? wa / (wa + wb) : 1)); this.on.hit?.(a, -vn, b?.plank ? null : b); } if (b && !b.plank && (!b.hit || this.t - b.hit > .09)) { b.hit = this.t; this.poke(b, nx, ny, j * wb / (wa + wb)); } }
    const k = -vn * (1 - Math.exp(-h * 34)) / (wa + wb); a.vx -= nx * k * wa; a.vy -= ny * k * wa; if (b) { b.vx += nx * k * wb; b.vy += ny * k * wb; }
    const tx = -ny, ty = nx, vt = ((b ? b.vx : 0) - a.vx) * tx + ((b ? b.vy : 0) - a.vy) * ty - a.w * a.R - (b ? b.w * b.R : 0);
    let jt = -vt / ((wa + wb) * 3); const m = .32 * Math.abs(jn); jt = Math.max(-m, Math.min(m, jt));
    a.vx -= tx * jt * wa; a.vy -= ty * jt * wa; a.w -= jt * 2 * wa / a.R; if (b) { b.vx += tx * jt * wb; b.vy += ty * jt * wb; b.w -= jt * 2 * wb / b.R; }
  }
  shape(b, dt) {
    if (b.stone === 'ice' || b.stone === 'egg') { for (let i = 0; i < N; i++) { b.s[i] += (1 - b.s[i]) * .4; b.v[i] = 0; b.gap[i] = 1; b.con[i] *= .8; } b.zs = 1; return; } // too stiff to wobble
    const lim = b._l || (b._l = new Float32Array(N)), n = b.near, sp = Math.hypot(b.vx, b.vy), rub = this.pow?.k === 3 && this.pow.b === b, st = Math.min(rub ? .3 : .15, sp * (rub ? .019 : .009)), va = Math.atan2(b.vy, b.vx), ca = Math.cos(2 * va), sa = Math.sin(2 * va);
    let A = 0;
    for (let i = 0; i < N; i++) {
      let l = 3; for (let j = 0; j < n.length; j += 3) { const c = C[i] * n[j] + S[i] * n[j + 1]; if (c > .12) { const q = Math.max(.3, n[j + 2]) / c; if (q < l) l = q; } }
      lim[i] = l; const t = Math.min(1, l); A += t * t;
    }
    const bulge = Math.min(1.16, Math.sqrt(N / A)), h = dt / 2;
    for (let k = 0; k < 2; k++) {
      let M = 0; const s = b.s, v = b.v;
      for (let i = 0; i < N; i++) {
        const c2 = (2 * C[i] * C[i] - 1) * ca + 2 * S[i] * C[i] * sa, o = bulge * (1 + st * c2), l = lim[i], e = Math.max(.09 - Math.abs(o - l), 0), t = Math.min(o, l) - e * e / .36;
        const lap = s[(i + 1) % N] + s[(i + N - 1) % N] - 2 * s[i]; v[i] += ((t - s[i]) * feel.k - v[i] * feel.d + lap * 900) * h;
      }
      for (let i = 0; i < N; i++) { s[i] += v[i] * h; if (s[i] > lim[i] + .012) { s[i] = lim[i] + .012; if (v[i] > 0) v[i] = 0; } s[i] = Math.max(.45, Math.min(1.45, s[i])); M += s[i] * s[i]; }
      b.zs += (Math.min(1.25, Math.max(.85, N / M)) - b.zs) * .3;
    }
    for (let i = 0; i < N; i++) { const g = Math.max(.04, Math.min(1, (lim[i] - .98) / .42)); b.gap[i] += (g - b.gap[i]) * .3; const c = Math.max(0, 1 - Math.abs(lim[i] - b.s[i]) / .05); b.con[i] += (c - b.con[i]) * .4; }
  }
  fuse(m) {
    const { a, b } = m, wa = b.im / (a.im + b.im), x = m.home ? m.home.x : a.x * wa + b.x * (1 - wa), y = m.home ? m.home.y : a.y * wa + b.y * (1 - wa); this.b = this.b.filter(q => q !== a && q !== b && q !== m.c);
    const nb = this.on.fuse(m.kind, x, y, m);
    if (nb) { nb.grow = .7; nb.R = nb.R0 * .7; nb.vx = (a.vx + b.vx) * .25; nb.vy = (a.vy + b.vy) * .25 + 1.5; nb.a = (a.a + b.a) / 2; nb.landed = true; this.add(nb); if (m.home) { nb.grow = .84; nb.R = nb.R0 * .84; nb.vx = m.home.vx * .5; nb.vy = m.home.vy * .5; nb.a = m.home.a; nb.w = 0; this.poke(nb, m.nx, m.ny, 6); this.blast(x, y, nb.R0 * 1.6, 1.1, nb); return; } const an = Math.atan2(b.y - a.y, b.x - a.x); this.poke(nb, Math.cos(an), Math.sin(an), -4); }
    this.blast(x, y, (nb ? nb.R0 : 3) * 2.1, nb ? 3.4 : 9, nb);
  }
  // Powers: each one is a short push on gravity or on the monsters, never a teleport, so the jelly stays believable.
  power(b) { if (this.pow || b.merging) return false; this.pow = { b, k: b.kind, t: 0, x: b.x, y: b.y, n: 0 }; this.calm = 3.2; if (b.kind === 3) { this.pow.y0 = b.y; // off it goes, head first; lying down or upside down it still gets some lift
      let dx = -Math.sin(b.a), dy = Math.max(.42, Math.cos(b.a)); const l = Math.hypot(dx, dy); dx /= l; dy /= l; b.vx = dx * 16; b.vy = dy * 16; b.w *= .3; this.poke(b, dx, dy, -9);
      for (const o of this.b) { const ox = o.x - b.x, oy = o.y - b.y, along = ox * dx + oy * dy, off = ox * -dy + oy * dx; if (o !== b && !this.pair(o, b) && along > 0 && Math.abs(off) < (o.R + b.R) * .9) { o.vx += dx * 12 - dy * Math.sign(off || 1) * 1.5; o.vy = Math.max(o.vy, dy * 13); this.poke(o, dx, dy, -4); } } } return true; }
  runPower(dt) {
    const p = this.pow, k = p.k, B = this.b, t = p.t += dt; if (B.includes(p.b)) { p.x = p.b.x; p.y = p.b.y; } this.gx = 0; this.gy = 1; let end = 1;
    if (k === 3) { end = p.n ? Math.max(p.n + .75, 2.9) : 9; if (p.b.vy < -3) p.f = 1; if (!p.n && ((p.f && p.b.vy > -1.5) || t > 1.5 || (t > .3 && !p.f && p.b.y - p.y0 < .3))) { p.n = t; for (const o of B) if (o !== p.b) { const j = 6.5 + this.rnd() * 3; o.vy += j; o.vx += (this.rnd() - .5) * 5; this.poke(o, 0, 1, 4); } this.on.power?.('slam', p); } }
    if (k === 4) { end = 1.7; const e = Math.sin(Math.min(1, t / end) * Math.PI); this.gx = Math.sin(t * 7.4) * 1.5 * e; this.gy = 1 - .35 * e; }
    if (k === 5) { end = 1.35; if (t < 1.05) { p.b.vx *= Math.exp(-dt * 14); p.b.vy *= Math.exp(-dt * 14); p.y = Math.min(p.y, this.M.LINE - 2.35); for (const o of B) if (o !== p.b) { const dx = p.x - o.x, dy = p.y + .4 - o.y, d = Math.hypot(dx, dy) || 1, a = 46 * dt; o.vx += dx / d * a + -dy / d * a * .45; o.vy += dy / d * a + dx / d * a * .45; } this.gy = .25; } else if (!p.n) { p.n = 1; this.blast(p.x, p.y, 4.5, 8, p.b); this.on.power?.('sneeze', p); } }
    if (k === 6) { end = 1.5; const q = p.q || (p.q = B.filter(o => !o.merging && !o.special && !o.stone && o !== p.b && o.kind < 3).sort((a, b) => a.kind - b.kind || a.y - b.y).slice(0, 7)); if (t > .3 + p.n * .13 && p.n < q.length) { const o = q[p.n++]; if (B.includes(o) && !o.merging) this.on.grow?.(o, p); } }
    if (k === 7) { end = 2.7; const e = Math.min(1, t * 4, (end - t) * 2.5); this.gy = 1 - e; for (const o of B) { const c = Math.cos(o.x / this.M.W * Math.PI * .95), up = o.y > this.M.LINE + 1.05 ? -1 : c, a = dt * 15 * e; o.vy += (up * 3.6 - o.vy) * dt * 3.4 * e; o.vx += (Math.sin(t * 2.6 + o.id * 1.7) * 2.6 * (o.y > this.M.LINE - 3.35 ? 1 : .7) - o.vx) * dt * 3 * e; o.w += Math.sin(t * 3 + o.id) * a * .3; } }
    if (k === 8) { end = 2.4; this.gy = .12; for (const o of B) { let m = null, bd = 1e9; for (const r of B) if (r !== o && r.kind === o.kind && !o.merging && !o.special && !o.stone && !r.stone) { const d = Math.hypot(r.x - o.x, r.y - o.y); if (d < bd) { bd = d; m = r; } } o.mate = m; if (m) { const a = 58 * dt; o.vx += (m.x - o.x) / bd * a; o.vy += (m.y - o.y) / bd * a; } else { o.vx *= Math.exp(-dt * 3); o.vy *= Math.exp(-dt * 3); } o.vx += Math.sin(t * 9 + o.id * 2) * dt * 16; } }
    if (k === 10) this.tide(p, dt), end = 3.9;
    if (k === 11) end = this.storm(p, dt);
    if (k === 12) { // Goldwin: a ring of gold spreads, and the three smallest become wild cards where they sit (the ones without a twin first). Then he shivers and bursts into two more, which costs you the Goldwin
      if (!p.q) { const S = B.filter(o => !o.special && !o.merging && !o.stone && !o.bub && o !== p.b && o.kind < 6).sort((a, b) => a.kind - b.kind), one = S.filter(o => !S.some(r => r !== o && r.kind === o.kind)).slice(0, 3); for (const o of S) if (one.length < 3 && !one.includes(o)) one.push(o); p.q = one.map(o => [Math.hypot(o.x - p.x, o.y - p.y), o]).sort((a, b) => a[0] - b[0]); }
      p.r = Math.max(0, t - .25) * this.M.LINE * 1.1; end = 2.1; const me = p.b; if (t > .9 && !p.out && B.includes(me) && !me.merging) { const e = (t - .9) / .65; me.w += Math.sin(t * 52) * 34 * e * dt; this.poke(me, Math.cos(t * 23), Math.sin(t * 31), 2.2 * e); if (e > 1) { p.out = 1; this.on.burst?.(me); } } while (p.n < p.q.length && p.r > p.q[p.n][0]) { const o = p.q[p.n++][1]; if (this.b.includes(o) && !o.merging) this.on.gild?.(o, p); }
    }
    if (t >= end) { this.pow = null; this.crowd = 1; this.gx = 0; this.gy = 1; this.calm = 1.6; }
  }
  // Splosh: the jar floods, everybody floats past each other in the current to where they belong, biggest on one side and smallest on the other, and the water sets them down.
  tide(p, dt) {
    const t = p.t, L = this.M.LINE, W = this.M.W, ez = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, wet = ez(t / .85) * (1 - ez((t - 3) / .85)), loose = ez((t - .35) / .6) * (1 - ez((t - 2.1) / .9));
    p.lv = wet * (L + .5); this.crowd = 1 - .7 * loose; this.gy = 1 - .93 * wet;
    const S = this.b.filter(o => !o.merging && !o.special && !o.stone && !o.bub).sort((a, b) => b.kind - a.kind); p.side ??= (S[0]?.x ?? 0) > 0 ? -1 : 1;
    let all = 0, at = 0; for (const o of S) all += o.R0 ** 2; for (let i = 0; i < S.length;) { let n = i, sum = 0; while (n < S.length && S[n].kind === S[i].kind) sum += S[n++].R0 ** 2; for (; i < n; i++) S[i].to = p.side * W * (2 * (at + sum / 2) / all - 1); at += sum; }
    for (const [i, o] of S.entries()) {
      const q = Math.max(0, Math.min(1, p.lv - o.y + .8)) * Math.min(1, wet * 1.3); if (!q) continue; let m = null, bd = 1e9; for (const r of S) if (r !== o && r.kind === o.kind) { const d = Math.hypot(r.x - o.x, r.y - o.y); if (d < bd) { bd = d; m = r; } }
      const e = (1 - Math.exp(-dt * 7)) * q, go = (d, v) => Math.max(-v, Math.min(v, d * 4.5)), near = m && bd < 3.2; o.vx += (go((near ? m.x : o.to) - o.x, 10) + Math.sin(t * 3 + o.id * 1.7) * .8 - o.vx) * e; o.vy += (go((m ? m.y : L * .42 + Math.sin(o.id * 2.4) * L * .16) - o.y, m ? 9 : 3) + Math.sin(t * 2.3 + o.id) * .7 - o.vy) * e; o.w += Math.sin(t * 2.6 + o.id) * dt * 5 * q;
      if (loose > .02) o.z = Math.max(o.z || 0, loose * 2.3 * i / Math.max(1, S.length - 1));
    }
  }
  // Rumble: the lightning plucks the small ones off the pile and feeds them all to one, which grows with every bite and then drops back in.
  storm(p, dt) {
    const t = p.t, L = this.M.LINE, STEP = .17, B = this.b, all = !p.q; p.q ??= B.filter(o => !o.special && !o.merging && !o.stone && !o.bub && o.kind < 6).sort((a, b) => a.kind - b.kind || b.y - a.y).slice(0, 12); p.T ??= p.q.length ? 1.9 + p.q.length * STEP : 1.6;
    if (all) { p.fly = []; for (const o of p.q) o.wait = 99; } // picked: they don't melt with anybody else on the way
    for (const o of B) if (Math.random() < dt * 5) this.poke(o, Math.random() - .5, Math.random() - .5, 2.4);
    if (t > .7 + p.n * STEP && p.n < p.q.length) { const o = p.q[p.n++]; o.wait = .06; if (B.includes(o) && !o.merging && !o.bub) { o.bub = 2; o.bt = 0; o.ft = 0; o.fx = o.x; o.fy = o.y; if (p.o) p.fly.push(o); else { p.o = o; p.mass = 2 ** o.kind; p.ate = 1; } this.on.zap?.(o, p); } }
    const c = p.o; if (c && !p.done && this.b.includes(c)) { let roof = 0; for (const o of this.b) if (!o.bub && Math.abs(o.x - c.x) < (o.R + c.R) * .9) roof = Math.max(roof, o.y + o.R); const hx = 0, hy = Math.max(L * .7, Math.min(L + 1.9, roof + c.R + .15)), e = 1 - Math.exp(-dt * 9); c.bub = 2; c.vx += ((hx - c.x) * 7 - c.vx) * e; c.vy += ((hy - c.y) * 7 + Math.sin(t * 9) * .8 - c.vy) * e; c.w *= Math.exp(-dt * 6); c.z = (c.z || 0) + (2.5 - (c.z || 0)) * e; }
    for (const o of [...p.fly]) { if (!this.b.includes(o) || !this.b.includes(p.o)) { o.bub = 0; p.fly.splice(p.fly.indexOf(o), 1); continue; } o.ft += dt; const q = Math.min(1, o.ft / .3), e = q * q, c = p.o, x = o.fx + (c.x - o.fx) * e, y = o.fy + (c.y - o.fy) * e + Math.sin(q * Math.PI) * .7; o.vx = (x - o.x) / dt; o.vy = (y - o.y) / dt; o.z = 2.6 * Math.min(1, q * 1.6); o.bub = 2; if (q === 1) { p.fly.splice(p.fly.indexOf(o), 1); this.b = this.b.filter(b => b !== o); p.mass += 2 ** o.kind; p.ate++; this.on.feed?.(o, p); } }
    if (t >= p.T - .3 && !p.done && p.o) { p.done = 1; const c = p.o; if (this.b.includes(c)) { this.on.thunder?.(p); const b = p.o; b.bub = 0; b.age = 0; b.wait = .1; b.landed = true; b.vx = 0; b.vy = -9; } }
    return p.T;
  }
  blast(x, y, r, f, skip) { for (const o of this.b) if (o !== skip) { const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || .01; if (d < r + o.R) { const k = f * Math.max(.15, 1 - d / (r + o.R)); o.vx += dx / d * k * .8; o.vy += dy / d * k * .8; this.poke(o, dx / d, dy / d, k * 1.4); } } }
}
// Where a point of the undeformed body ends up on screen; mirrors the vertex shader.
export function place(b, x, y, z) {
  const c = Math.cos(b.a), s = Math.sin(b.a), qx = x * c - y * s, qy = x * s + y * c, r = Math.hypot(qx, qy), u = ((Math.atan2(qy, qx) / TAU + 1) % 1) * N, i = Math.floor(u) % N, f = u - Math.floor(u), j = (i + 1) % N;
  const w = Math.min(1, r / .7), ww = w * w * (3 - 2 * w), sc = 1 + ((b.s[i] * (1 - f) + b.s[j] * f) - 1) * ww, g = b.gap[i] * (1 - f) + b.gap[j] * f, k = r > 1 ? (sc + (r - 1) * g) / r : sc;
  return [b.x + qx * k * b.R, b.y + qy * k * b.R, z * b.zs * b.R];
}
