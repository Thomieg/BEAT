// Shared ECG strip engine: the rhythm shapes and the beat model that every strip game draws with.
// Used by Sinus Surfer and Strip Shredder. Medical facts about each rhythm live in src/data/, not here:
// this file only knows what the trace looks like.

export const TAU = Math.PI * 2;
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const g = (x: number, s: number) => Math.exp(-(x * x) / (2 * s * s));

/** Shape of one beat. Amplitudes in mV, times in seconds relative to the R peak. */
export interface BeatShape {
  p?: number; pA?: number; pr?: number;
  rA?: number; w?: number; sA?: number; delta?: number;
  st?: number; stD?: number; stW?: number;
  tA?: number; tD?: number; tW?: number;
}
export interface Beat { t: number; m: BeatShape; done?: number; beep?: boolean }
export interface Rhythm {
  /** Heart rate shown on the monitor */
  hr: string;
  /** Lead label on the strip (default II) */
  lead?: string;
  /** Beat generators: each returns the next beat and the gap to the one after */
  g?: ((i: number) => { rr: number; m: BeatShape })[];
  /** Continuous baseline added under the beats (fibrillation, flutter waves) */
  base?: (t: number) => number;
  /** Continuous rhythm with no discrete beats (VF, torsades, asystole) */
  cont?: (t: number) => number;
}

const N: BeatShape = { p: 1, rA: 1, tA: .3 };
const VT: BeatShape = { rA: 1.25, w: .04, sA: -.55, tA: -.45, tD: .23, tW: .07 };
const fib = (t: number) => .045 * (Math.sin(TAU * 5.7 * t) + .8 * Math.sin(TAU * 7.3 * t + 1.3) + .6 * Math.sin(TAU * 9.1 * t + 2.1));
const saw = (t: number) => .22 * (.5 - ((t / .2) % 1));

export const RHYTHMS = {
  nsr: { hr: '75', g: [() => ({ rr: rnd(.78, .82), m: N })] },
  brady: { hr: '38', g: [() => ({ rr: 1.55, m: N })] },
  svt: { hr: '188', g: [() => ({ rr: .32, m: { rA: 1, tA: .22, tD: .19 } })] },
  af: { hr: '~150 irr', base: fib, g: [() => ({ rr: rnd(.3, .68), m: { rA: 1, tA: .2 } })] },
  afc: { hr: '~85 irr', base: fib, g: [() => ({ rr: rnd(.55, .95), m: { rA: 1, tA: .25 } })] },
  flutter: { hr: '150', base: saw, g: [() => ({ rr: .4, m: { rA: 1, tA: 0 } })] },
  wpw: { hr: '~240 irr', base: fib, g: [() => ({ rr: rnd(.2, .5), m: { rA: rnd(.75, 1.15), w: rnd(.022, .042), delta: 1, sA: -.3, tA: -.3, tD: .22 } })] },
  vt: { hr: '170', g: [() => ({ rr: .353, m: VT })] },
  bivt: { hr: '145', g: [(i: number) => ({ rr: .41, m: { rA: i % 2 ? -1.1 : 1.1, w: .028, sA: -.2, tA: i % 2 ? .3 : -.3, tD: .22 } })] },
  torsades: { hr: '~230', cont: (t: number) => (.25 + .85 * Math.abs(Math.sin(Math.PI * t / 2.3))) * Math.sin(TAU * 3.8 * t) * (1 + .2 * Math.sin(TAU * 7.6 * t)) },
  vf: { hr: '---', cont: (t: number) => .33 * (Math.sin(TAU * 4.3 * t) + .7 * Math.sin(TAU * 6.1 * t + 1) + .5 * Math.sin(TAU * 5.2 * t + 2.4)) * (.6 + .4 * Math.sin(TAU * .37 * t)) + rnd(-.04, .04) },
  asys: { hr: '0', cont: (t: number) => .03 * Math.sin(TAU * .25 * t) + rnd(-.01, .01) },
  chb: { hr: '33', g: [() => ({ rr: .7, m: { p: 1, pr: 0, rA: 0 } }), () => ({ rr: 1.82, m: { rA: .95, w: .03, sA: -.3, tA: -.35, tD: .3, tW: .07 } })] },
  hyperk: { hr: '76', g: [() => ({ rr: .79, m: { p: 1, pA: .05, rA: .9, w: .016, tA: .95, tW: .03, tD: .24 } })] },
  tca: { hr: '125', g: [() => ({ rr: .48, m: { p: 1, rA: .9, w: .028, sA: -.45, tA: .25, tD: .28 } })] },
  bb: { hr: '34', g: [() => ({ rr: 1.75, m: { p: 1, pr: .29, rA: 1, tA: .3 } })] },
  lqt: { hr: '63', g: [() => ({ rr: .95, m: { p: 1, rA: 1, tA: .3, tD: .47, tW: .07 } })] },
  brugada: { hr: '70', lead: 'V1', g: [() => ({ rr: .86, m: { p: 1, pA: .08, rA: .55, sA: 0, st: .5, stD: .045, stW: .05, tA: -.32, tD: .25, tW: .06 } })] },
  stach: { hr: '84', g: [() => ({ rr: .71, m: N })] },
  mat: { hr: '~125 irr', g: [() => ({ rr: rnd(.38, .62), m: { p: 1, pA: rnd(-.1, .24), pr: rnd(.1, .22), rA: 1, tA: .25 } })] },
  lvh: { hr: '72', g: [() => ({ rr: .83, m: { p: 1, rA: 1.6, sA: -.5, tA: -.28 } })] },
} satisfies Record<string, Rhythm>;

export type StripRhythm = keyof typeof RHYTHMS;

/** Voltage of one beat at time t */
export function beatY(b: Beat, t: number): number {
  const d = t - b.t; if (d < -.35 || d > .75) return 0;
  const m = b.m; let y = 0;
  if (m.p) y += (m.pA ?? .14) * g(d + (m.pr ?? .16), .022);
  if (m.rA) {
    const w = m.w ?? .011;
    // Pre-excitation: no Q wave; a slow "delta" ramp blends into the R upstroke (slurred, not a separate bump).
    if (m.delta) y += m.rA * (g(d, w) + .42 * g(d + w * 1.9, w * 1.3)) + (m.sA ?? -.22) * g(d - w * 2.6, w * 1.1);
    else y += -.1 * m.rA * g(d + w * 2.2, w * .8) + m.rA * g(d, w) + (m.sA ?? -.22) * g(d - w * 2.6, w * 1.1);
    if (m.st) y += m.st * g(d - (m.stD ?? .09), m.stW ?? .045);
  }
  if (m.tA) y += m.tA * g(d - (m.tD ?? .26), m.tW ?? .05);
  return y;
}

/** Draws a still strip of one rhythm (for rhythm cards) on paper grid. */
export function drawRhythmStrip(c: HTMLCanvasElement, key: string) {
  const r = (RHYTHMS as Record<string, Rhythm>)[key]; if (!r) return;
  const W = c.clientWidth || 600, H = c.clientHeight || 140, dpr = Math.min(2, devicePixelRatio || 1);
  c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
  const x = c.getContext('2d')!; x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const DUR = Math.max(3, Math.min(6, W / 115)), pxs = W / DUR, bx = pxs / 25, mid = H * .6, sc = H * .3;
  x.fillStyle = '#fbf6ec'; x.fillRect(0, 0, W, H);
  const grid = (st: number, col: string) => {
    x.strokeStyle = col; x.lineWidth = 1; x.beginPath();
    for (let i = 0; i < W; i += st) { x.moveTo(Math.round(i) + .5, 0); x.lineTo(Math.round(i) + .5, H); }
    for (let i = mid % st; i < H; i += st) { x.moveTo(0, Math.round(i) + .5); x.lineTo(W, Math.round(i) + .5); }
    x.stroke();
  };
  grid(bx, '#f2d2cb'); grid(bx * 5, '#e29a92');
  const bs: Beat[] = [];
  (r.g || []).forEach((f, j) => { let t = .3 + (j ? .15 : 0), i = 0; while (t < DUR + .8) { const o = f(i++); bs.push({ t, m: o.m }); t += o.rr; } });
  x.strokeStyle = '#1d1a18'; x.lineWidth = 1.8; x.lineJoin = 'round'; x.beginPath();
  for (let px = 0; px <= W; px += 1) {
    const t = px / pxs; let y = 0;
    for (const b of bs) y += beatY(b, t);
    if (r.base) y += r.base(t); if (r.cont) y += r.cont(t);
    const Y = Math.max(2, Math.min(H - 2, mid - y * sc)); px ? x.lineTo(px, Y) : x.moveTo(px, Y);
  }
  x.stroke();
  x.fillStyle = '#c41e2c'; x.font = '600 13px Barlow, sans-serif'; x.fillText(r.lead || 'II', 8, 18);
}

/** A small bold strip for answer cards: big boxes only, a few seconds squeezed in. */
export function drawStripThumb(c: HTMLCanvasElement, key: StripRhythm, dur = 2.8) {
  const r: Rhythm = RHYTHMS[key], W = c.clientWidth || 200, H = c.clientHeight || 70, dpr = Math.min(3, devicePixelRatio || 1);
  c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
  const x = c.getContext('2d')!; x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const pxs = W / dur, bx = pxs / 5, mid = H * .62, sc = Math.min(H * .42, pxs * .8);
  x.fillStyle = '#fffaf0'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#f0b7ad'; x.lineWidth = 1; x.beginPath();
  for (let i = 0; i < W; i += bx) { x.moveTo(i, 0); x.lineTo(i, H); }
  for (let i = mid % bx; i < H; i += bx) { x.moveTo(0, i); x.lineTo(W, i); }
  x.stroke();
  const bs: Beat[] = [];
  (r.g || []).forEach((f, j) => { let t = .3 + (j ? .15 : 0), i = 0; while (t < dur + .8) { const o = f(i++); bs.push({ t, m: o.m }); t += o.rr; } });
  x.strokeStyle = '#1d1216'; x.lineWidth = 2; x.lineJoin = 'round'; x.beginPath();
  for (let px = 0; px <= W; px += .5) {
    const t = px / pxs; let y = 0;
    for (const b of bs) y += beatY(b, t);
    if (r.base) y += r.base(t); if (r.cont) y += r.cont(t);
    const Y = Math.max(2, Math.min(H - 2, mid - y * sc)); px ? x.lineTo(px, Y) : x.moveTo(px, Y);
  }
  x.stroke();
}
