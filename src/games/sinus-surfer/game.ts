// Sinus Surfer. The ECG strip is a wave rolling in, and you throw the right drug before the sun sets.
// Medical content lives in src/data/sinus-surfer/, not here.
import '../../shared';
import '@fontsource/shrikhand';
import './style.css';
import { DRUGS, DRUG_GROUPS, type DrugId, type GroupId } from '../../data/sinus-surfer/drugs';
import { PATIENTS, type Patient, type RhythmId } from '../../data/sinus-surfer/patients';
import { FLIPS, type Flip } from '../../data/sinus-surfer/flips';
import { RHYTHM_CARDS } from '../../data/sinus-surfer/rhythms';
import { DX } from '../../data/strip-shredder/diagnoses';
import { RHYTHMS, TAU, rnd, beatY, drawStripThumb, type Beat, type Rhythm } from '../../shared/ecg';
import { clonePose, blendPose, drawRider, type Pose, type PoseName } from '../../shared/rider';
import { drawDrug, drawHeart, drugColor, drugImg, drugKind, INK } from '../../shared/art';
import { cardOf, dn, rn, setupSheet } from '../../shared/sheet';
import { createSound } from '../../shared/sound';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const cv = $<HTMLCanvasElement>('cv'), ctx = cv.getContext('2d')!, screenEl = $('screen');
const store = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem('rr-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k: string, v: unknown) { try { localStorage.setItem('rr-' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const ALL = Object.keys(DRUGS) as DrugId[];
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const label = (r: RhythmId) => DX[cardOf(r)].short;

/* ---------- State ---------- */
type State = 'menu' | 'pick' | 'play' | 'paused' | 'over';
type Phase = 'gap' | 'case' | 'saved' | 'after';
/** One question. Usually a patient; a flip round hands you the drug and the options are strips. */
interface Round { kind: 'patient' | 'twin' | 'flip'; p?: Patient; flip?: Flip; options: string[]; answer: string; unstable: boolean }
interface Miss { key: string; title: string; answer: DrugId; why: string; picked: string }

let cart = new Set(store.get<DrugId[]>('cart', ALL).filter((k) => DRUGS[k])); if (cart.size < 7) cart = new Set(ALL);
let best = store.get('best', 0), seen = new Set(store.get<string[]>('seen', []));
const names = $<HTMLInputElement>('optNames'); names.checked = store.get('names', true);
let music = store.get('music', true);

let state: State = 'menu', phase: Phase = 'gap', cur: Round | null = null, locked = false;
let score = 0, lives = 3, combo = 0, style = 0, hearts = 0, sinceSpecial = 0, nextUp: Round | null = null;
let gapLeft = 1.5, afterLeft = 0, convertIn = 0, zap = false, timeLeft = 0, timeMax = 1, tickAcc = 0;
let celeb = 0, celebMax = 1.9, mega = false, misses: Miss[] = [], recent: string[] = [];

/* ---------- Sound ---------- */
const S = createSound({ muted: store.get('mute', false), music, groove: {
  bpm: 104, swing: .28, lead: 'sawtooth',
  chords: [[45, 60, 64, 67, 72], [41, 60, 65, 69, 72], [48, 60, 64, 67, 76], [43, 59, 62, 67, 74]],
  pattern: [0, -1, 2, 1, 3, -1, 2, -1, 0, 1, 2, -1, 3, 2, 1, -1, 4, -1, 3, -1, 2, 3, 1, -1, 0, -1, 1, 2, -1, 3, -1, 2],
} });
const { tone, noise } = S;
// bedside pulse-ox beep: pitch drops as saturation drops
const beep = (sat: number) => { const f = sat >= 95 ? 988 : sat >= 90 ? 880 : 784; tone(f, 0, .085, { vol: .06 }); tone(f * 2, 0, .05, { vol: .01 }); };
const alarm = (high: boolean) => { for (const t of high ? [0, .11, .22, .5, .61] : [0, .2, .4]) { tone(high ? 880 : 660, t, .09, { type: 'triangle', vol: .05 }); tone(high ? 1320 : 990, t, .09, { vol: .016 }); } };
const whoosh = () => noise(0, .24, { f: 500, to: 2600, q: .8, vol: .2 });
const splash = () => { noise(0, .3, { type: 'lowpass', f: 2600, to: 300, vol: .32, wet: true }); tone(170, 0, .16, { to: 60, vol: .22 }); };
const defib = () => { tone(500, 0, .5, { to: 3400, vol: .03, at: .3, rel: .02 }); noise(.55, .12, { type: 'lowpass', f: 1600, vol: .6 }); tone(90, .55, .35, { to: 38, vol: .5 }); noise(.55, .5, { type: 'lowpass', f: 300, vol: .15, wet: true }); };
const success = (streak: number) => { const up = 2 ** (Math.min(streak - 1, 7) / 12); [1047, 1319, 1568].concat(streak % 3 ? [] : [2093]).forEach((f, i) => { tone(f * up, .03 + i * .07, .32, { vol: .065, wet: true, rel: .25 }); tone(f * up / 2, .03 + i * .07, .2, { type: 'triangle', vol: .025 }); }); };
const thunk = () => { tone(140, 0, .3, { to: 50, vol: .3, type: 'triangle' }); noise(0, .12, { type: 'lowpass', f: 500, vol: .3 }); };
const flatline = () => tone(988, 0, 1.2, { vol: .055, rel: .3 });
const tick = () => noise(0, .04, { type: 'highpass', f: 2500, vol: .08 });
const whee = () => { tone(330, 0, .6, { to: 1320, vol: .035, wet: true, at: .05, rel: .25 }); tone(495, .08, .6, { to: 1980, vol: .025, wet: true, at: .05, rel: .25 }); [1568, 1760, 2093, 2349, 2637, 3136].forEach((f, i) => tone(f, .35 + i * .06, .25, { vol: .045, wet: true, type: 'triangle' })); };
const boing = (m: number) => tone(300, 0, .16, { to: 700 + m * 120, vol: .05, type: 'triangle' });
const landSound = (big: boolean, c = 1) => { noise(0, .14, { type: 'lowpass', f: 1200, vol: .22 }); tone(70, 0, .15, { to: 40, vol: .2 }); if (big) { const m = 1.06 ** Math.min(12, c - 1); [1319, 1568, 2093].forEach((f, i) => tone(f * m, i * .05, .18, { vol: .04, wet: true })); } };
const ping = (n: number) => tone(1175 * 2 ** ([0, 2, 4, 7, 9, 12, 14][n % 7] / 12), 0, .14, { type: 'triangle', vol: .06, wet: true, rel: .1 });
const oneUp = () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .08, .22, { type: 'triangle', vol: .07, wet: true }));
const ui = () => tone(1400, 0, .03, { vol: .025 });
const jingle = () => { tone(660, 0, .12, { type: 'triangle', vol: .06 }); tone(990, .13, .2, { type: 'triangle', vol: .06, wet: true }); };

/* ---------- ECG engine ---------- */
const FS = 250, PXS = 140;           // samples per second; 140 px/s = 25 mm/s at 5.6 px per mm
let simT = 0, rhythm: Rhythm = RHYTHMS.nsr, gens: { f: NonNullable<Rhythm['g']>[number]; i: number; next: number }[] = [], beats: Beat[] = [], buf: number[] = [], shocks: number[] = [], lastBeep = 0, hbT = 0;
function setRhythm(key: RhythmId) {
  rhythm = RHYTHMS[key];
  beats = beats.filter((b) => b.t < simT + .2);
  const last = beats.length ? beats[beats.length - 1].t : simT, start = Math.max(last + .3, simT + .25);
  gens = (rhythm.g || []).map((f, k) => ({ f, i: 0, next: start + (k ? .15 : 0) }));
}
function sample(t: number) {
  let y = 0; for (const b of beats) y += beatY(b, t);
  if (rhythm.base) y += rhythm.base(t); if (rhythm.cont) y += rhythm.cont(t);
  for (const s of shocks) { const d = t - s; if (d >= 0 && d < .25) y += 2.4 * Math.exp(-d * 30) * (d < .012 ? 1 : -.6); }
  return y;
}
function advance(dt: number) {
  for (const s of gens) while (s.next < simT + .9) { const o = s.f(s.i++); beats.push({ t: s.next, m: o.m, beep: Math.abs(o.m.rA ?? 0) > .3 }); s.next += o.rr; }
  beats = beats.filter((b) => b.t > simT - 1);
  for (let k = Math.round(dt * FS); k > 0; k--) {
    simT += 1 / FS; buf.push(sample(simT));
    for (const b of beats) {
      if (b.done || b.t > simT) continue; b.done = 1; if (!b.beep) continue;
      const h = $('heart'); h.classList.add('beat'); clearTimeout(hbT); hbT = window.setTimeout(() => h.classList.remove('beat'), 110);
      if (state === 'play' && simT - lastBeep > .15) { beep(phase !== 'case' ? 98 : cur?.unstable ? 88 : 94); lastBeep = simT; }
    }
  }
  const max = Math.ceil(W / PXS * FS) + 10; if (buf.length > max + 400) buf.splice(0, buf.length - max);
}

/* ---------- Layout ---------- */
let W = 800, H = 600, top = 60, zone = 260, mid = 220, midTo = 220, sc = 80;
function resize() {
  const r = Math.min(2, devicePixelRatio || 1);
  W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * r); cv.height = Math.round(H * r); ctx.setTransform(r, 0, 0, r, 0, 0);
  layout(true);
}
function layout(snap = false) {
  const b = screenEl.getBoundingClientRect(), poster = state === 'menu';
  top = b.top; zone = b.height;
  midTo = poster ? Math.round(H * (W < 640 ? .53 : .6)) : Math.round(top + zone * .64);
  sc = Math.min(PXS / 25 * 20, zone * .4); if (snap) mid = midTo;
}
new ResizeObserver(resize).observe(cv);

/* ---------- Scene ---------- */
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
let sun = 1, gloom = 0, flash = 0;     // sun: 1 = high, 0 = set. gloom: an unstable patient brings rain.
const drops = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(.7, 1.3) }));

function draw(dt: number, now: number) {
  const bx = PXS / 25, n = buf.length, step = PXS / FS, x0 = W - n * step;
  mid += (midTo - mid) * Math.min(1, dt * 7);
  const inCase = state === 'play' && phase === 'case', f = inCase || phase === 'after' ? timeLeft / timeMax : 1;
  sun += ((state === 'play' || state === 'paused' ? f : 1) - sun) * Math.min(1, dt * (inCase ? 5 : 3));
  gloom += ((inCase && cur?.unstable ? 1 : 0) - gloom) * Math.min(1, dt * 3);
  flash = Math.max(0, flash - dt * 2.2);

  // Sky: ECG paper
  ctx.fillStyle = mix([251, 243, 228], [243, 201, 186], Math.max(gloom * .8, (1 - sun) * .6)); ctx.fillRect(0, 0, W, H);
  // Sun, sinking with the patient's stability
  const sr = Math.min(zone * .3, W * .14, 96), sx = W * (W < 640 ? .74 : .78), sy = mid - zone * .4 + (1 - sun) * (zone * .4 + sr);
  ctx.fillStyle = '#ffc7ad'; ctx.beginPath(); ctx.arc(sx, sy, sr * 1.28, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ff9d7e'; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
  // A far island and swell, pale so the trace stays readable
  ctx.fillStyle = '#f3cdbd'; ctx.beginPath(); const ix = W * .24, iw = Math.min(W * .3, 300);
  ctx.moveTo(ix - iw, mid + 30); ctx.quadraticCurveTo(ix - iw * .25, mid - 10, ix - iw * .1, mid - zone * .27); ctx.lineTo(ix + iw * .1, mid - zone * .27); ctx.quadraticCurveTo(ix + iw * .25, mid - 10, ix + iw, mid + 30); ctx.fill();
  const off = (simT * PXS) % (bx * 5);
  const grid = (st: number, col: string, lw: number, y0: number, y1: number) => {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
    for (let x = -(off % st); x < W; x += st) { const X = Math.round(x) + .5; ctx.moveTo(X, y0); ctx.lineTo(X, y1); }
    for (let y = mid - Math.floor((mid - y0) / st) * st; y < y1; y += st) { ctx.moveTo(0, Math.round(y) + .5); ctx.lineTo(W, Math.round(y) + .5); }
    ctx.stroke();
  };
  grid(bx, 'rgba(196,30,44,.1)', 1, 0, mid + sc); grid(bx * 5, 'rgba(196,30,44,.3)', 1.2, 0, mid + sc);
  if (gloom > .03 && !calmMotion) {
    ctx.strokeStyle = `rgba(29,18,22,${.2 * gloom})`; ctx.lineWidth = 1.6; ctx.beginPath();
    for (const d of drops) { d.y += dt * 1.9 * d.s; if (d.y > 1) { d.y = -.1; d.x = Math.random(); } const x = d.x * (W + 80), y = d.y * mid; ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 26 * d.s); }
    ctx.stroke();
  }

  // The wave. yAt = the trace; ride = the smoothed line the surfer rides during a streak.
  let a = 0, yAt = (q: number, _x: number, _ph = 0) => mid - buf[q] * sc, ride: ((x: number) => number) | null = null;
  if (celeb > 0) {
    if (mega) {
      a = clamp(Math.min(1, (celebMax - celeb) / .45, celeb / .55), 0, 1);
      const swell = (x: number, ph: number) => (Math.sin(x * .028 - now * .009 + ph) * 30 + Math.sin(x * .071 + now * .006 + ph * 2) * 9) * a;
      yAt = (q, x, ph = 0) => mid - buf[q] * sc * (1 + .3 * a) + swell(x, ph);
      ride = smoothLine(30, (v, x) => mid - v * sc * (1 + .3 * a) + swell(x, 0));
    } else { a = Math.min(1, celeb / .6); yAt = (q, x) => mid - buf[q] * sc + Math.sin(x * .035 + now * .012) * 7 * a; }
  }
  // While he rides, the water follows his line; otherwise it follows the trace exactly.
  const water = (q: number, x: number) => (ride ? ride(x) * a + yAt(q, x) * (1 - a) : yAt(q, x));
  const g = ctx.createLinearGradient(0, mid - sc, 0, H);
  g.addColorStop(0, '#e2413a'); g.addColorStop(.25, '#c41e2c'); g.addColorStop(1, '#7a0f24');
  ctx.beginPath(); ctx.moveTo(0, H); if (x0 > 0) ctx.lineTo(0, mid);
  for (let q = 0; q < n; q += 1) ctx.lineTo(x0 + q * step, water(q, x0 + q * step));
  ctx.lineTo(W, H); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
  ctx.save(); ctx.clip();
  grid(bx * 5, 'rgba(255,214,196,.2)', 1.2, mid - sc * 1.6, mid + sc * 1.2);
  // Printed wave lines under the surface
  const swell = smoothLine(46, (v, x) => mid - v * sc * .5 + Math.sin(x * .012 + now * .0007) * 7);
  ctx.lineCap = 'round';
  for (const [d, w, al] of [[sc * .62, 5, .85], [sc * .95, 3.4, .5], [sc * 1.5, 7, .22], [sc * 2.3, 9, .14], [sc * 3.4, 12, .1]]) {
    if (state === 'menu' && (W < 640 || d > sc * .7)) break;     // keep the title screen's text clear
    ctx.strokeStyle = `rgba(255,205,184,${al})`; ctx.lineWidth = w; ctx.setLineDash([w * 22, w * 7, w * 5, w * 9]); ctx.lineDashOffset = simT * PXS * (.8 - d / (sc * 9));
    ctx.beginPath(); for (let x = -10; x <= W + 10; x += 9) { const y = swell(x) * 1 + d + Math.sin(x * .017 + d + now * .0011) * 5; x < 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke();
  }
  ctx.setLineDash([]); ctx.restore();

  // The trace itself
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const path = (dy = 0) => { ctx.beginPath(); for (let k = 0; k < n; k++) { const x = x0 + k * step, y = yAt(k, x) + dy; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } };
  if (celeb > 0) {
    for (const [dy, ph] of mega ? [[-14, 1.6], [14, 3.2]] : [[0, 0]]) {
      const seg = 5; ctx.globalAlpha = 1;
      for (const under of [true, false]) {
        ctx.lineWidth = under ? 8 : 4.6; if (under) { ctx.strokeStyle = '#fffaf0'; ctx.beginPath(); }
        for (let k = 0; k < n - 1; k += seg) {
          if (!under) ctx.beginPath();
          for (let q = k; q <= Math.min(n - 1, k + seg); q++) { const x = x0 + q * step, y = yAt(q, x, ph) + dy * a; q === k && !(under && k) ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
          if (!under) { ctx.strokeStyle = `hsl(${((x0 + k * step) * .8 - now * (mega ? .9 : .45) + ph * 60) % 360 + 360},92%,54%)`; ctx.stroke(); }
        }
        if (under) ctx.stroke();
      }
    }
    if (ride) for (const [w, c] of [[8, '#fffaf0'], [5, '#1e5bd8']] as const) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); for (let x = Math.max(0, x0); x <= W; x += 3) x === Math.max(0, x0) ? ctx.moveTo(x, ride(x)) : ctx.lineTo(x, ride(x)); ctx.stroke(); }
  } else {
    path(3.6); ctx.strokeStyle = 'rgba(255,240,224,.95)'; ctx.lineWidth = 3.6; ctx.stroke();
    path(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  }
  // Lead label and the 1 mV mark
  if (state !== 'menu') {
    ctx.beginPath(); ctx.moveTo(12, mid - 8); ctx.lineTo(12, mid - 8 - sc); ctx.moveTo(7, mid - 8); ctx.lineTo(17, mid - 8); ctx.moveTo(7, mid - 8 - sc); ctx.lineTo(17, mid - 8 - sc); ctx.strokeStyle = '#c41e2c'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fffaf0'; ctx.font = '700 17px "Barlow Condensed", sans-serif'; ctx.fillText('Lead ' + (rhythm.lead || 'II'), 10, mid + sc * .52);
  }

  if (state === 'menu' && n) posterRider(dt, now);
  if (rider) { if (ride) updateRide(ride, dt, now); else rider = null; }
  drawThrown(dt); drawParts(dt); drawFloats(dt);
  if (flash > 0) { ctx.fillStyle = `rgba(122,15,36,${flash * .45})`; ctx.fillRect(0, 0, W, H); }
}
/** A moving average of the trace, mapped to screen y by fn */
function smoothLine(win: number, fn: (v: number, x: number) => number): (x: number) => number {
  const n = buf.length, step = PXS / FS, x0 = W - n * step, ps = new Float64Array(n + 1);
  for (let k = 0; k < n; k++) ps[k + 1] = ps[k] + buf[k];
  return (x) => { const q = clamp(Math.round((x - x0) / step), 0, Math.max(0, n - 1)), lo = Math.max(0, q - win), hi = Math.min(n, q + win + 1); return fn(hi > lo ? (ps[hi] - ps[lo]) / (hi - lo) : 0, x); };
}

/* The title screen: the rider surfs the live strip */
let pr = { y: 0, ang: 0, pose: clonePose('ride') as Pose };
function posterRider(dt: number, now: number) {
  const s = smoothLine(16, (v) => mid - v * sc), x = W * (W < 640 ? .6 : .72), y = s(x) - 5, ang = Math.atan2(s(x + 26) - s(x - 26), 52);
  if (Math.abs(pr.y - y) > 200) pr.y = y;
  pr.y += (y - pr.y) * Math.min(1, dt * 14); pr.ang += (clamp(ang, -.6, .6) - .08 - pr.ang) * Math.min(1, dt * 9);
  blendPose(pr.pose, pr.y - y > 6 ? 'crouch' : 'ride', Math.min(1, dt * 9));
  if (dt && !calmMotion && Math.random() < .5) parts.push({ x: x - 50, y: pr.y - 2, vx: rnd(-220, -80), vy: rnd(-150, -30), life: rnd(.3, .6), c: '#fffaf0', s: rnd(3, 7), g: 500 });
  drawRider(ctx, x, pr.y, pr.ang, pr.pose, { outfit: 'surf', scale: clamp(Math.min(W / 260, H / 230), 2.1, 3.6), now });
}

/* ---------- Particles, thrown drugs, floating text ---------- */
interface Part { x: number; y: number; vx: number; vy: number; life: number; c: string; s: number; g: number }
let parts: Part[] = [], floats: { x: number; y: number; txt: string; life: number }[] = [];
interface Thrown { id: DrugId; x0: number; y0: number; t: number; dur: number; good: boolean; vy: number; x: number; y: number }
let thrown: Thrown[] = [], bolt = 0;
const edge = () => ({ x: W - Math.min(54, W * .08), y: buf.length ? mid - buf[buf.length - 1] * sc * .4 : mid });
function burst(x: number, y: number, big: boolean) {
  for (let k = 0; k < (calmMotion ? 10 : big ? 90 : 34); k++) {
    const an = rnd(-Math.PI, 0), v = rnd(80, big ? 520 : 330);
    parts.push({ x, y, vx: Math.cos(an) * v - 60, vy: Math.sin(an) * v, life: rnd(.5, 1.1), c: big ? `hsl(${Math.random() * 360 | 0},92%,58%)` : ['#fffaf0', '#fffaf0', '#ff8f7a', '#c41e2c'][k % 4], s: rnd(4, big ? 11 : 9), g: 720 });
  }
}
function throwDrug(id: DrugId, from: Element, good: boolean) {
  const b = from.getBoundingClientRect(); from.classList.add('thrown');
  thrown.push({ id, x0: b.left + b.width * .7, y0: b.top + 20, t: 0, dur: .26, good, vy: 0, x: 0, y: 0 });
}
function drawThrown(dt: number) {
  const e = edge();
  for (const t of thrown) {
    t.t += dt; const p = t.t / t.dur;
    if (p < 1) { t.x = t.x0 + (e.x - t.x0) * p; t.y = t.y0 + (e.y - t.y0) * p - Math.sin(p * Math.PI) * 90; if (!t.good) t.vy = -260; }
    else if (!t.good) { t.vy += 1500 * dt; t.x -= 130 * dt; t.y += t.vy * dt; if (t.y > mid + sc && t.vy > 0) { burst(t.x, mid + sc * .3, false); t.t = 99; } }
    else t.t = 99;
    if (t.t < 99) { ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.t * 17); drawDrug(ctx, drugKind(t.id), drugColor(t.id), 27); ctx.restore(); }
  }
  thrown = thrown.filter((t) => t.t < 99);
  if (bolt > 0) {
    bolt -= dt; const x = e.x; ctx.beginPath(); ctx.moveTo(x + 24, 0); let y = 0, s = 1; while (y < mid - 20) { y += rnd(26, 52); ctx.lineTo(x + s * rnd(6, 22), Math.min(y, mid)); s = -s; }
    ctx.strokeStyle = INK; ctx.lineWidth = 15; ctx.stroke(); ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = 8; ctx.stroke();
  }
}
function drawParts(dt: number) {
  for (const q of parts) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; ctx.globalAlpha = clamp(q.life * 2.5, 0, 1); ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(q.x, q.y, q.s / 2, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1; parts = parts.filter((q) => q.life > 0 && q.y < H + 20);
}
/** Points pop up in the water under the wave, so they never cover the strip */
function float(txt: string, x: number) { const y = mid + zone * .33 - 28 * floats.length; floats.push({ x, y, txt, life: 1.3 }); }
function drawFloats(dt: number) {
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (const f of floats) {
    f.life -= dt; f.y -= 14 * dt; ctx.globalAlpha = clamp(f.life * 2.5, 0, 1); ctx.font = `400 ${W < 640 ? 21 : 28}px Shrikhand, sans-serif`;
    const w = ctx.measureText(f.txt).width / 2 + 10, x = clamp(f.x, w, W - w);
    ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.strokeText(f.txt, x, f.y); ctx.fillStyle = '#ffc93c'; ctx.fillText(f.txt, x, f.y);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'start'; floats = floats.filter((f) => f.life > 0);
}

/* ---------- The ride: every third save in a row ---------- */
interface Ride { x: number; y: number; vy: number; air: boolean; peak: number; spin: number; spinT: number; ang: number; mult: number; ramp: number; prevSy: number | null; hang: number; airT: number; landT: number; chain: number; pose: Pose; trail: [number, number][] }
let rider: Ride | null = null, holding = false, pickups: { fx: number; h: number; y: number | null; got: boolean }[] = [];
function startRide() {
  rider = { x: -24, y: 0, vy: 0, air: false, peak: 0, spin: 0, spinT: 0, ang: 0, mult: 1, ramp: 0, prevSy: null, hang: 0, airT: 0, landT: 0, chain: 0, pose: clonePose('ride'), trail: [] };
  // Hearts sit in two arcs: the ends are on the wave, the middle of each arc needs a jump.
  const hi = Math.min(130, (mid - top) * .62);
  pickups = [[.2, 22], [.29, .72 * hi], [.38, hi], [.47, .72 * hi], [.62, 22], [.71, .8 * hi], [.8, hi], [.89, .7 * hi]].map(([fx, h]) => ({ fx, h, y: null, got: false }));
}
function rideTap() {
  const r = rider; if (!r) return;
  if (r.air) { r.vy = Math.min(r.vy, 0) - 340; r.mult = Math.min(9, r.mult + 1); r.spinT -= TAU; boing(r.mult); }
  else { r.air = true; r.vy = -480; r.peak = 0; r.hang = 0; r.airT = 0; boing(1); }
}
function updateRide(surf: (x: number) => number, dt: number, now: number) {
  const r = rider!; 
  for (const p of pickups) {
    if (p.got) continue; const x = p.fx * W, ty = surf(x) - p.h; p.y = p.y == null ? ty : p.y + (ty - p.y) * Math.min(1, dt * 7);
    drawHeart(ctx, x, p.y + Math.sin(now * .006 + p.fx * 20) * 3, 11);
    if (dt && Math.hypot(r.x - x, r.y - 20 - p.y) < 36) { p.got = true; heartGot(x, p.y); }
  }
  if (dt) {
    r.x += (W + 50) / (celebMax * .95) * dt; if (r.x > W + 40) { rider = null; return; }
    const sx = Math.max(0, r.x), sy = surf(sx) - 4; if (r.prevSy == null) { r.prevSy = sy; r.y = sy; }
    let target: PoseName = 'ride', angT: number;
    if (r.air) {
      const fl = holding && r.hang < 1.5; r.airT += dt; if (fl) r.hang += dt;
      r.vy += (fl ? 380 : 1900) * dt; if (fl && r.vy > 70) r.vy = 70; if (fl && r.vy < 0) r.vy *= .04 ** dt; r.y += r.vy * dt;
      if (r.y < 60) { r.y = 60; r.vy = Math.max(r.vy, 0); } r.peak = Math.max(r.peak, sy - r.y);
      r.spin += (r.spinT - r.spin) * Math.min(1, dt * 9);
      target = fl ? 'float' : r.airT > .06 ? 'grab' : 'crouch'; angT = fl ? -.15 : clamp(r.vy / 1500, -.35, .3);
      if (r.y >= sy && r.vy > 0) {
        r.air = false; r.y = sy; r.landT = .2; burst(r.x, sy, false);
        if (r.peak > 38 || r.hang > .4) {
          r.chain++; const pts = (Math.round(r.peak / 5) * r.mult + Math.round(r.hang * 15)) * r.chain; style += pts;
          float((r.hang > .4 ? 'Hang time' : r.mult > 1 ? `Big air ×${r.mult}` : 'Big air') + (r.chain > 1 ? `, chain ×${r.chain}` : '') + ` +${pts}`, r.x); landSound(true, r.chain);
        } else { r.mult = 1; r.chain = 0; landSound(false); }
        r.spin = r.spinT = 0;
      }
    } else {
      const vs = (sy - r.prevSy) / dt; r.y += (sy - r.y) * Math.min(1, dt * 30);
      if (vs < -300) r.ramp = Math.min(r.ramp, Math.max(-540, vs)); else if (vs > 80 && r.ramp < -250) { r.air = true; r.vy = r.ramp * .85; r.peak = r.hang = r.airT = r.ramp = 0; } else r.ramp *= .9;
      r.landT -= dt; target = r.landT > 0 || r.ramp < -250 ? 'crouch' : 'ride'; angT = clamp(Math.atan2(surf(sx + 9) - surf(sx - 9), 18), -.5, .5);
      if (!calmMotion) parts.push({ x: r.x - 24, y: r.y, vx: rnd(-260, -60), vy: rnd(-210, -50), life: rnd(.25, .5), c: '#fffaf0', s: rnd(3, 7), g: 700 });
    }
    r.prevSy = sy; r.ang += (angT - r.ang) * Math.min(1, dt * 12); blendPose(r.pose, target, Math.min(1, dt * 16));
    if (r.air) { r.trail.push([r.x, r.y - 14]); if (r.trail.length > 18) r.trail.shift(); } else if (r.trail.length) r.trail.shift();
  }
  r.trail.forEach(([tx, ty], i) => { ctx.globalAlpha = i / r.trail.length * .8; ctx.fillStyle = `hsl(${(i * 22 + now * .5) % 360},92%,58%)`; ctx.beginPath(); ctx.arc(tx, ty, 3 + i / 3, 0, TAU); ctx.fill(); }); ctx.globalAlpha = 1;
  drawRider(ctx, r.x, r.y, r.ang + r.spin, r.pose, { outfit: 'surf', scale: W < 640 ? 1.35 : 1.7, glow: r.air && holding, now });
}
function heartGot(x: number, y: number) {
  hearts++; style += 5; ping(hearts); for (let k = 0; k < 7; k++) parts.push({ x, y, vx: rnd(-150, 150), vy: rnd(-190, 40), life: .45, c: '#ff8f7a', s: 6, g: 400 });
  if (hearts >= 10) { hearts -= 10; if (lives < 3) { lives++; oneUp(); float('Life back!', x); drawLives(lives - 1); } else { style += 50; oneUp(); float('Full hearts +50', x); } }
  $('pips').style.setProperty('--f', hearts * 10 + '%');
}

/* ---------- Rounds ---------- */
const unlocked = () => (score >= 14 ? 3 : score >= 5 ? 2 : 1);
const playable = () => PATIENTS.filter((s) => cart.has(s.answer));
const patientRound = (p: Patient, kind: 'patient' | 'twin'): Round => ({ kind, p, options: shuffle([p.answer, ...shuffle(p.distractors.slice()).slice(0, 2)]), answer: p.answer, unstable: p.unstable });
function pickRound(prev: Round | null, saved: boolean): Round {
  const tier = unlocked(), all = playable(); sinceSpecial++;
  // Every few saves the question changes shape: the same strip in a different patient, or a drug looking for its strip.
  if (saved && sinceSpecial >= 3) {
    const twins = prev?.p ? all.filter((s) => s.tier <= tier && s.rhythm === prev.p!.rhythm && s.name !== prev.p!.name && s.answer !== prev.p!.answer) : [];
    const flips = FLIPS.filter((f) => f.tier <= tier && cart.has(f.drug) && !recent.includes('flip-' + f.drug));
    if (twins.length && Math.random() < .6) { sinceSpecial = 0; const p = twins[Math.floor(Math.random() * twins.length)]; recent.push(p.id); return patientRound(p, 'twin'); }
    if (flips.length && sinceSpecial >= 4) {
      sinceSpecial = 0; const f = flips[Math.floor(Math.random() * flips.length)]; recent.push('flip-' + f.drug);
      return { kind: 'flip', flip: f, options: shuffle([f.right, ...shuffle(f.wrong.slice()).slice(0, 2)]), answer: f.right, unstable: false };
    }
  }
  let pool = all.filter((s) => s.tier <= tier); if (pool.length < 3) pool = all;
  const last = recent.slice(-Math.min(4, all.length - 1)), fresh = pool.filter((s) => !last.includes(s.id)); if (fresh.length) pool = fresh;
  const w = pool.map((s) => (s.tier === tier && tier > 1 ? 2.2 : 1)); let r = Math.random() * w.reduce((x, y) => x + y, 0), k = 0; while ((r -= w[k]) > 0) k++;
  recent.push(pool[k].id); if (recent.length > 8) recent.shift();
  return patientRound(pool[k], 'patient');
}
function tag(txt: string, special = false) { $('tag').textContent = txt; $('tag').classList.toggle('special', special); }
function startCase() {
  cur = nextUp!; nextUp = null; phase = 'case'; locked = false; rider = null; celeb = 0; $('combo').classList.remove('on');
  timeMax = timeLeft = Math.max(3.2, 8.5 - score * .17) * (cur.unstable ? .85 : 1) * (cur.kind === 'flip' ? 1.15 : 1); tickAcc = 0;
  const c = $('ctx'); c.classList.toggle('unst', cur.unstable);
  if (cur.flip) { c.textContent = `${DRUGS[cur.flip.drug].name} is drawn up. Which strip is it for?`; tag('Pick the strip', true); }
  else {
    const p = cur.p!; setRhythm(p.rhythm); c.textContent = p.story;
    if (cur.kind === 'twin') tag('Same strip, new patient', true); else tag(names.checked ? p.name : 'What rhythm is this?');
  }
  renderCards(); hud(); alarm(cur.unstable);
}
function toGap(saved: boolean) {
  phase = 'gap'; nextUp = pickRound(cur, saved); cur = null; gapLeft = saved ? .75 : rnd(1.3, 1.9); setRhythm('nsr');
  const c = $('ctx'); c.classList.remove('unst');
  c.textContent = nextUp.kind === 'twin' ? 'Look again. Same strip, different patient.' : nextUp.kind === 'flip' ? 'Switch it up: match the drug to its strip.' : saved ? 'Converted. Next patient rolling in.' : score || misses.length ? 'The team takes over. Next patient rolling in.' : 'Sinus rhythm. First patient rolling in.';
  tag(''); renderCards(); hud();
}
const card = (i: number) => $('drugs').children[i] as HTMLButtonElement;
function renderCards() {
  $('drugs').innerHTML = [0, 1, 2].map((i) => {
    if (!cur) return '<div class="drug empty"></div>';
    const id = cur.options[i];
    if (cur.flip) return `<button class="drug deal flip" style="--i:${i};--c:var(--ink)" data-i="${i}" aria-label="Strip ${i + 1}${names.checked ? ', ' + label(id as RhythmId) : ''}"><kbd>${i + 1}</kbd><canvas></canvas><em>${names.checked ? label(id as RhythmId) : ''}</em></button>`;
    const d = DRUGS[id as DrugId], gp = DRUG_GROUPS[d.group];
    return `<button class="drug deal" lang="en" style="--i:${i};--c:${gp.color}" data-i="${i}"><kbd>${i + 1}</kbd><img src="${drugImg(id as DrugId)}" alt=""><strong>${d.name}</strong><em>${gp.short}</em></button>`;
  }).join('');
  if (cur?.flip) document.querySelectorAll<HTMLCanvasElement>('.flip canvas').forEach((c, i) => drawStripThumb(c, cur!.options[i] as RhythmId));
}
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg>';
function drawLives(fresh = -1) {
  $('lives').innerHTML = [0, 1, 2].map((i) => HEART.replace('<svg', `<svg class="${i >= lives ? 'off' : ''}${i === fresh ? ' new' : ''}"`)).join('');
  $('lives').setAttribute('aria-label', `${lives} ${lives === 1 ? 'life' : 'lives'}`);
}
function hud() {
  const s = $('score'); if (s.textContent !== String(score)) { s.textContent = String(score); s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); }
  const p = (phase === 'case' || phase === 'after') && cur?.p, sick = phase === 'case' && !!cur?.unstable;
  $('hr').textContent = p ? RHYTHMS[p.rhythm].hr : '75'; $('bp').textContent = p ? p.bp : '122/78'; $('sp').textContent = sick ? '88' : '98';
  $('vbp').classList.toggle('bad', sick); $('vsp').classList.toggle('bad', sick); $('vhr').classList.toggle('bad', phase === 'case' && !!p);
  S.groove({ level: combo ? Math.min(3, 1 + Math.floor(combo / 3)) : 0 });
}
function addLog(cls: string, html: string) {
  const l = $('log'), li = document.createElement('li'); li.className = cls; li.innerHTML = html; l.prepend(li);
  while (l.children.length > 60) l.lastElementChild!.remove(); l.parentElement!.scrollTop = 0;
}
const drugOf = (r: Round): DrugId => r.flip ? r.flip.drug : r.p!.answer;
function lockCards(mark: (id: string) => string) { cur!.options.forEach((id, i) => { const b = card(i), m = mark(id); b.classList.remove('deal'); b.disabled = true; b.classList.add(m || 'fade'); if (cur!.flip) b.querySelector('em')!.textContent = label(id as RhythmId); }); }
function answer(i: number) {
  if (state !== 'play' || phase !== 'case' || locked || !cur) return;
  const id = cur.options[i], drug = drugOf(cur); if (!id) return; locked = true;
  if (id !== cur.answer) { lockCards((o) => (o === id ? 'wrong' : o === cur!.answer ? 'right' : '')); if (!cur.flip) throwDrug(id as DrugId, card(i), false); whoosh(); fail(id); hud(); return; }
  lockCards((o) => (o === id ? 'right' : ''));
  score++; combo++; seen.add(drug); store.set('seen', [...seen]);
  zap = drugKind(drug) === 'bolt'; if (zap) defib(); else { whoosh(); throwDrug(drug, card(i), true); }
  if (timeLeft / timeMax > .62) { style += 10; float('Fast +10', W * .5); }
  phase = 'saved'; convertIn = zap ? .57 : .26; afterLeft = (zap ? 1.25 : .9) + (combo % 3 === 0 ? 1.3 : 0);
  addLog('save', cur.flip ? `✓ ${dn(drug)} is for ${rn(cur.flip.right, label(cur.flip.right))}. ${cur.flip.why}` : `✓ ${dn(drug)} fixed ${rn(cur.p!.rhythm, cur.p!.name)}.${combo >= 3 ? ` ${combo} in a row!` : ''}`);
  hud();
}
function convert() {
  const e = edge(); if (zap) { shocks = [simT + .01]; bolt = .2; } else splash();
  setRhythm('nsr'); success(combo); burst(e.x, e.y, false); mega = combo % 3 === 0; celeb = celebMax = mega ? 2.8 : 1.9;
  if (mega) { whee(); startRide(); burst(e.x, e.y, true); const c = $('combo'); c.textContent = combo + ' in a row!'; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); tag(''); }
  else if (cur?.p) tag(cur.p.name + ': converted'); else tag('');
}
function fail(chosen: string | null) {
  const c = cur!; lives--; combo = 0; if (!calmMotion) flash = 1; thunk(); flatline(); drawLives();
  if (c.flip) {
    const f = c.flip;
    misses.push({ key: 'flip-' + f.drug, title: rn(f.right, label(f.right)), answer: f.drug, why: f.why, picked: chosen ? `You picked ${label(chosen as RhythmId)}.` : 'Ran out of time.' });
    addLog('miss', `✗ ${dn(f.drug)} ${chosen ? `isn't for ${rn(chosen, label(chosen as RhythmId))}. It's` : 'is'} for ${rn(f.right, label(f.right))}. ${f.why}`);
  } else {
    const p = c.p!, why = chosen ? p.traps[chosen as DrugId] || 'Not the right tool here.' : '';
    misses.push({ key: p.id, title: rn(p.rhythm, p.name), answer: p.answer, why: p.why, picked: chosen ? `You picked ${DRUGS[chosen as DrugId].name}: ${why}` : 'Ran out of time.' });
    addLog('miss', chosen ? `✗ ${dn(chosen)} doesn't work for ${rn(p.rhythm, p.name)}. ${why} Use ${dn(p.answer)}.` : `✗ Too slow on ${rn(p.rhythm, p.name)}. It needed ${dn(p.answer)}.`);
    tag(p.name);
  }
  phase = 'after'; afterLeft = lives > 0 ? 1.3 : 1.6;
}

/* ---------- Screens ---------- */
const OV = ['ovMenu', 'ovPick', 'ovOver', 'ovDeck', 'ovPause'];
function show(id: string | null) { for (const o of OV) $(o).classList.toggle('on', o === id); document.body.classList.toggle('menu', state === 'menu' || state === 'pick' || state === 'over'); if (id) $(id).scrollTop = 0; layout(); }
function start() {
  if (cart.size < 7) return showPick();
  S.init(); score = combo = style = hearts = sinceSpecial = 0; lives = 3; misses = []; recent = []; celeb = 0; convertIn = 0; rider = null; floats = []; thrown = []; cur = null; state = 'play';
  $('log').innerHTML = ''; $('pips').style.setProperty('--f', '0%'); $('combo').classList.remove('on'); drawLives(); show(null);
  toGap(false); gapLeft = 1.4; jingle(); S.groove({ playing: true, level: 0, calm: true });
}
function gameOver() {
  state = 'over'; S.groove({ playing: false }); const nb = score > best; if (nb) { best = score; store.set('best', best); }
  const uniq = [...new Map(misses.map((m) => [m.key, m])).values()];
  $('ovOver').innerHTML = `<div class="page"><h2>${nb ? 'New best!' : 'Wipeout'}</h2><div class="big">${score}<small>save${score === 1 ? '' : 's'}</small></div>
    <p style="font-size:19px;margin-top:12px">Best: ${best}.${style ? ` Style points: ${style}.` : ''}</p>
    <div class="row"><button class="btn go" id="bAgain">Go again</button><button class="btn" id="bPick2">Change drugs</button><button class="btn" id="bDeck3">Drug deck</button><button class="btn" id="bMenu">Title</button></div>
    ${uniq.length ? '<h3 style="font:700 24px var(--cond);margin:24px 0 0">What got away</h3>' : ''}
    ${uniq.map((m) => `<div class="card" style="--c:${DRUG_GROUPS[DRUGS[m.answer].group].color}"><b>${m.title}: ${dn(m.answer)}</b><p>${m.why}</p><p class="miss">${m.picked}</p></div>`).join('')}</div>`;
  show('ovOver');
}
const groupIds = Object.keys(DRUG_GROUPS) as GroupId[], inGroup = (g: string) => ALL.filter((i) => DRUGS[i].group === g);
function renderPick() {
  const count = (id: string) => PATIENTS.filter((s) => s.answer === id).length;
  $('pGrid').innerHTML = groupIds.map((k) => { const ids = inGroup(k); return `<div class="grp" style="--c:${DRUG_GROUPS[k].color}"><h3>${DRUG_GROUPS[k].title}<button data-g="${k}">${ids.every((i) => cart.has(i)) ? 'Clear group' : 'Add group'}</button></h3><div class="chipset">${ids.map((id) => `<button class="chip" data-d="${id}" aria-pressed="${cart.has(id)}"><img src="${drugImg(id)}" alt="">${DRUGS[id].name}<small>${count(id)}</small></button>`).join('')}</div></div>`; }).join('');
  const n = cart.size; $('pCount').textContent = n < 7 ? `${n} picked. Pick at least 7.` : `${n} drugs, ${playable().length} patients`; $('pCount').classList.toggle('low', n < 7);
  $('pAll').setAttribute('aria-pressed', String(n === ALL.length)); $<HTMLButtonElement>('bGo').disabled = n < 7;
}
function showPick() { state = 'pick'; renderPick(); show('ovPick'); }
function setCart(ids: Iterable<DrugId>) { cart = new Set(ids); store.set('cart', [...cart]); renderPick(); }
function showMenu() { state = 'menu'; $('best').textContent = best ? `Best: ${best}` : ''; show('ovMenu'); }
let deckFrom = '';
function showDeck() {
  deckFrom = OV.find((o) => $(o).classList.contains('on')) ?? '';
  $('ovDeck').innerHTML = `<div class="page"><h2>Drug deck</h2><p>Every antiarrhythmic and rescue drug in the game, by Vaughan Williams class. Tap a name for the full card.</p><div class="row"><button class="btn go" id="bDeckClose">Back</button></div>
    <div class="deck">${groupIds.map((k) => `<h3 style="color:${DRUG_GROUPS[k].color}">${DRUG_GROUPS[k].title}</h3>` + inGroup(k).map((id) => `<div class="card" style="--c:${DRUG_GROUPS[k].color}"><b>${dn(id)}</b>${cart.has(id) ? '' : '<span class="seen off">not on cart</span>'}${seen.has(id) ? '<span class="seen">✓ used</span>' : ''}<p>${DRUGS[id].moa}</p><p>${DRUGS[id].notes}</p></div>`).join('')).join('')}
    <h3>ECG rhythms</h3>${Object.entries(RHYTHM_CARDS).map(([k, c]) => `<div class="card" style="--c:var(--ink)"><b>${rn(k, c.title)}</b><p>${c.tagline}</p></div>`).join('')}</div></div>`;
  $('ovDeck').classList.add('on'); $('ovDeck').scrollTop = 0; $('bDeckClose').focus();
}
function closeDeck() { $('ovDeck').classList.remove('on'); if (deckFrom) $(deckFrom).classList.add('on'); }
function pause() {
  if (sheet.isOpen()) return;
  if (state === 'play') { state = 'paused'; holding = false; $('ovPause').classList.add('on'); S.groove({ playing: false }); }
  else if (state === 'paused' && !$('ovDeck').classList.contains('on')) { state = 'play'; $('ovPause').classList.remove('on'); S.groove({ playing: true }); }
}
let sheetPaused = false;
const sheet = setupSheet({
  closeLabel: 'Close card',
  onOpen: () => { ui(); if (state === 'play') { state = 'paused'; sheetPaused = true; S.groove({ playing: false }); } },
  onClose: () => { if (sheetPaused) { state = 'play'; S.groove({ playing: true }); } sheetPaused = false; },
  drugNote: (id) => (seen.has(id) ? '<p class="note">✓ You have used this one correctly.</p>' : ''),
});

/* ---------- Loop ---------- */
let last = performance.now();
function loop(now: number) {
  const dt = Math.min(.05, (now - last) / 1000), run = state !== 'paused'; last = now;
  if (run) { advance(dt * (celeb > 0 ? 2.6 : 1)); if (celeb > 0) { celeb -= dt; if (celeb <= 0) $('combo').classList.remove('on'); } }
  if (state === 'play') {
    if (convertIn > 0) { convertIn -= dt; if (convertIn <= 0) convert(); }
    if (phase === 'saved' || phase === 'after') { afterLeft -= dt; if (afterLeft <= 0) { if (lives <= 0) gameOver(); else toGap(phase === 'saved'); } }
    else if (phase === 'gap') { gapLeft -= dt; if (gapLeft <= 0) startCase(); }
    else if (!locked) {
      timeLeft = Math.max(0, timeLeft - dt);
      if (timeLeft / timeMax < .3) { tickAcc -= dt; if (tickAcc <= 0) { tick(); tickAcc = .4; } }
      if (timeLeft <= 0) { locked = true; lockCards((o) => (o === cur!.answer ? 'right' : '')); fail(null); hud(); }
    }
    const f = phase === 'case' ? timeLeft / timeMax : phase === 'after' ? 0 : 1, t = $('timer');
    t.style.transform = `scaleX(${f})`; t.style.background = f < .3 ? 'var(--red)' : f < .55 ? '#f2a01e' : 'var(--ok)'; S.groove({ calm: !(phase === 'case' && f < .3) && phase !== 'after' });
  }
  draw(run ? dt : 0, now); requestAnimationFrame(loop);
}

/* ---------- Input ---------- */
$('drugs').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-i]'); if (b) answer(+b.dataset.i!); });
let rideTouch = 0;
screenEl.addEventListener('pointerdown', (e) => { holding = true; if (rider && state === 'play') { e.preventDefault(); rideTouch = Date.now(); rideTap(); } });
screenEl.addEventListener('click', () => { if (rider || Date.now() - rideTouch < 350) return; pause(); });
screenEl.addEventListener('contextmenu', (e) => e.preventDefault());
screenEl.addEventListener('pointerleave', () => { holding = false; });
for (const ev of ['pointerup', 'pointercancel', 'blur']) addEventListener(ev, () => { holding = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
document.addEventListener('keyup', (e) => { if (e.key === ' ') holding = false; });
document.addEventListener('keydown', (e) => {
  const k = e.key, el = e.target as HTMLElement;
  if (k === 'Escape') { if (sheet.isOpen()) sheet.close(); else if ($('ovDeck').classList.contains('on')) closeDeck(); else pause(); return; }
  if (sheet.isOpen()) return;
  if (k === ' ' && state === 'play') { e.preventDefault(); if (!e.repeat) { holding = true; rideTap(); } return; }
  if ('123'.includes(k) && k.length === 1) { answer(+k - 1); return; }
  if (k === ' ' || k === 'Enter') {
    if (el.closest('button,a,input') || $('ovDeck').classList.contains('on')) return;   // let the focused control act
    e.preventDefault(); if (state === 'menu') showPick(); else if (state === 'pick' || state === 'over') start(); else pause(); return;
  }
  if (k === 'p' || k === 'P') pause(); else if (k === 'm' || k === 'M') toggleMute();
});
const labels = () => { $('bMute').textContent = 'Sound: ' + (S.muted ? 'off' : 'on'); $('bMusic').textContent = 'Music: ' + (music ? 'on' : 'off'); };
function toggleMute() { S.setMuted(!S.muted); store.set('mute', S.muted); labels(); }
$('bMute').addEventListener('click', toggleMute);
$('bMusic').addEventListener('click', () => { music = !music; S.setMusic(music); store.set('music', music); labels(); });
$('pGrid').addEventListener('click', (e) => {
  const c = (e.target as HTMLElement).closest<HTMLElement>('[data-d]'), gb = (e.target as HTMLElement).closest<HTMLElement>('[data-g]');
  if (c) { ui(); const id = c.dataset.d as DrugId, s = new Set(cart); if (!s.delete(id)) s.add(id); setCart(s); document.querySelector<HTMLElement>(`[data-d="${id}"]`)?.focus(); }
  else if (gb) { const ids = inGroup(gb.dataset.g!), on = ids.every((i) => cart.has(i)), s = new Set(cart); ids.forEach((i) => (on ? s.delete(i) : s.add(i))); setCart(s); }
});
document.addEventListener('click', (e) => {
  const id = (e.target as HTMLElement).id;
  if (id === 'bStart' || id === 'bPick2') { S.init(); showPick(); } else if (id === 'bGo' || id === 'bAgain') start();
  else if (id === 'bPause' || id === 'bResume') pause(); else if (id.startsWith('bDeck')) { if (id === 'bDeckClose') closeDeck(); else showDeck(); }
  else if (id === 'pAll') setCart(ALL); else if (id === 'pNone') setCart([]); else if (id === 'pBack' || id === 'bMenu') showMenu();
});
names.addEventListener('change', () => store.set('names', names.checked));

/* ---------- Boot ---------- */
labels(); drawLives(); resize(); setRhythm('nsr');
for (let t = 0; t < W / PXS + 1; t += .05) advance(.05);                 // start with a full strip on the title screen
showMenu(); layout(true); renderCards();
requestAnimationFrame((t) => { last = t; loop(t); });

// Read-only peek for automated play tests (tests drive the game with real key presses).
(window as unknown as { __rr: unknown }).__rr = { get state() { return state; }, get phase() { return phase; }, get cur() { return cur; }, get score() { return score; }, get lives() { return lives; }, get combo() { return combo; }, get rider() { return rider; }, get hearts() { return hearts; }, get style() { return style; } };
