// Strip Shredder. The ECG strip is a mountain ridge and you snowboard down it.
// Diagnosis signs come at you: hit the right rhythm, dodge the wrong ones. Then the patient's story
// and the drugs: hit the right one and the strip converts to the next patient.
// Medical content: signs in src/data/strip-shredder/, patients and drugs in src/data/sinus-surfer/.
import '../../shared';
import '@fontsource/bowlby-one';
import './style.css';
import { RHYTHMS, TAU, rnd, beatY, type Beat, type Rhythm, type StripRhythm } from '../../shared/ecg';
import { clonePose, blendPose, drawRider, type Pose, type PoseName } from '../../shared/rider';
import { PATIENTS, type Patient } from '../../data/sinus-surfer/patients';
import { DRUGS, type DrugId } from '../../data/sinus-surfer/drugs';
import { RHYTHM_CARDS } from '../../data/sinus-surfer/rhythms';
import { DX } from '../../data/strip-shredder/diagnoses';
import { CONSEQUENCES } from '../../data/strip-shredder/consequences';
import { drawDrug, drawHeart, drugColor, drugKind } from '../../shared/art';
import { cardOf, dn, rn, setupSheet } from '../../shared/sheet';
import { createSound } from '../../shared/sound';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const cv = $<HTMLCanvasElement>('cv'), ctx = cv.getContext('2d')!;
const screen = $('screen');
const store = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem('ss-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k: string, v: unknown) { try { localStorage.setItem('ss-' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const INK = '#141b3c';
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- Tuning ---------- */
const FS = 250, PXS = 140;          // samples per second; 140 px/s = 25 mm/s at 5.6 px per mm
const ZOOM = 1.9;                   // the surf strip is zoomed in (longer beats, bigger waves); the mini monitor stays true scale
const GRAV = 1900, RISE_G = 950, JUMP = 560, FLAP = 440, FLOAT_G = 380, HANG_MAX = 1.5;
const TAG_H = 36, BODY_R = 15, BODY_Y = 19;   // hit circle: radius, and height of its centre above the board
/** The slope gets a little faster as you score (never more than 20%) */
const speed = () => 1 + Math.min(.2, score * .006);
const UNLOCK = [0, 8, 20];          // score needed for tier 1, 2, 3

/* ---------- State ---------- */
type State = 'menu' | 'play' | 'paused' | 'over';
type Phase = 'read' | 'dx' | 'story' | 'rx' | 'gap';
interface Tag { label: string; key: string; right: boolean; x: number; h: number; w: number; hit?: 0 | 1 | -1; hitT?: number; past?: boolean }
interface Gate { kind: 'dx' | 'rx'; tags: Tag[]; born: number; done?: boolean }
interface Note { good: boolean; html: string }

let state: State = 'menu', phase: Phase = 'gap', phaseT = 0;
let score = 0, lives = 3, streak = 0, best = store.get('best', 0), music = store.get('music', true), style = 0, hearts = 0;
let cur: Patient | null = null, lastId = '', gate: Gate | null = null, notes: Note[] = [];
let celeb = 0, celebMax = 1, mega = false;
let worsening = false;              // the last pick was wrong: bad weather until the next patient

/* ---------- ECG engine ---------- */
let simT = 0, rhythm: Rhythm = RHYTHMS.nsr, gens: { f: NonNullable<Rhythm['g']>[number]; i: number; next: number }[] = [], beats: Beat[] = [], buf: number[] = [], total = 0;
function setRhythm(key: StripRhythm) {
  rhythm = RHYTHMS[key];
  beats = beats.filter((b) => b.t < simT + .2);
  const last = beats.length ? beats[beats.length - 1].t : simT;
  const start = Math.max(last + .3, simT + .25);
  gens = (rhythm.g || []).map((f, k) => ({ f, i: 0, next: start + (k ? .15 : 0) }));
  $('hr').textContent = rhythm.hr;
}
function schedule() {
  for (const s of gens) while (s.next < simT + .9) { const o = s.f(s.i++); beats.push({ t: s.next, m: o.m, beep: Math.abs(o.m.rA ?? 0) > .3 }); s.next += o.rr; }
  beats = beats.filter((b) => b.t > simT - 1);
}
function sample(t: number) {
  let y = 0; for (const b of beats) y += beatY(b, t);
  if (rhythm.base) y += rhythm.base(t); if (rhythm.cont) y += rhythm.cont(t);
  return y;
}
let hbT = 0;
function advance(dt: number) {
  schedule();
  const n = Math.round(dt * FS);
  for (let k = 0; k < n; k++) {
    simT += 1 / FS; buf.push(sample(simT)); total++;
    for (const b of beats) {
      if (b.done || b.t > simT) continue; b.done = 1;
      if (b.beep) { const h = $('heart'); h.classList.add('beat'); clearTimeout(hbT); hbT = window.setTimeout(() => h.classList.remove('beat'), 110); if (state === 'play') beep(); }
    }
  }
  const max = Math.ceil(Math.max(W / (PXS * ZOOM), MINI_S) * FS) + 80;
  if (buf.length > max) buf.splice(0, buf.length - max);
}

/* ---------- Layout ---------- */
// The surf strip fills the screen, zoomed in. A small true-scale monitor (25 mm/s) sits up top for reading the rhythm.
let W = 360, H = 500, MID = 330, SC = 100, RX = 90, TOP = 150, MINI_S = 4;
const mini = { x: 10, y: 62, w: 300, h: 64 };
function resize() {
  const r = Math.min(2, devicePixelRatio || 1);
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = Math.round(W * r); cv.height = Math.round(H * r); ctx.setTransform(r, 0, 0, r, 0, 0);
  const phone = W < 640;
  mini.x = phone ? 10 : 16; mini.y = phone ? 58 : 64; mini.w = Math.min(W - mini.x * 2, 600); mini.h = phone ? 62 : 78;
  MINI_S = mini.w / (PXS * .75);                 // seconds shown on the mini monitor
  TOP = mini.y + mini.h + (phone ? 78 : 70);     // room for the prompt under the monitor
  midPlay = Math.round(TOP + (H - TOP) * .68);
  SC = clamp(Math.min((midPlay - TOP) * .45, (H - midPlay) * .85), 70, 200);
  MID = midGoal(); RX = Math.round(clamp(W * .22, 76, 260));
  $('prompt').style.left = mini.x + mini.w / 2 + 'px'; $('prompt').style.width = mini.w + 'px';
  $('prompt').style.top = (mini.y + mini.h + 8) + 'px';
}
let midPlay = 330;
const midGoal = () => (state === 'menu' ? Math.round(H * (W < 640 ? .6 : .66)) : midPlay);
new ResizeObserver(resize).observe(cv);
const STEP = () => PXS * ZOOM / FS;              // screen px per sample on the surf strip

/* ---------- Ripples: the line reacts to the board ---------- */
// Each ripple is pinned to a spot on the paper (an absolute sample index) and spreads out as a damped wave.
let ripples: { s: number; amp: number; age: number }[] = [];
function ripple(atX: number, amp: number) {
  const n = buf.length, q = Math.round((atX - (W - n * STEP())) / STEP());
  ripples.push({ s: total - n + q, amp, age: 0 }); if (ripples.length > 12) ripples.shift();
}
function rippleAt(absQ: number): number {
  let d = 0; const st = STEP();
  for (const r of ripples) {
    const dx = (absQ - r.s) * st, fall = Math.exp(-r.age * 2.2);
    if (Math.abs(dx) > 420 + r.age * 260) continue;
    d += r.amp * fall * Math.exp(-Math.abs(dx) / (90 + r.age * 160)) * Math.cos(Math.abs(dx) * .045 - r.age * 13);
  }
  return d;
}

/* ---------- Rider ---------- */
interface Rider { dx: number; y: number; vy: number; air: boolean; grind: boolean; gT: number; flips: number; hang: number; airT: number; landT: number; spin: number; spinT: number; ang: number; ramp: number; prevSy: number | null; press: number; pose: Pose; trail: [number, number][] }
const newRider = (): Rider => ({ dx: 0, y: MID, vy: 0, air: false, grind: false, gT: 0, flips: 0, hang: 0, airT: 0, landT: 0, spin: 0, spinT: 0, ang: 0, ramp: 0, prevSy: null, press: 0, pose: clonePose('ride'), trail: [] });
let rider: Rider = newRider();
let holding = false;
function tap() {
  if (state !== 'play') return;
  const r = rider;
  if (r.air) { r.vy = Math.min(r.vy * .3, 0) - FLAP; r.spinT -= TAU; r.flips++; boing(2); }
  else { if (!r.grind) ripple(PX(), -16); r.air = true; r.grind = false; r.vy = -JUMP; r.hang = 0; r.airT = 0; r.ramp = 0; r.flips = 0; boing(1); }
}
/** Height of the line under screen x: a lightly smoothed trace (so a QRS is a ramp, not a wall) plus ripples */
function rideLine(): (x: number) => number {
  const n = buf.length, st = STEP(), x0 = W - n * st, win = 7;
  const ps = new Float64Array(n + 1); for (let k = 0; k < n; k++) ps[k + 1] = ps[k] + buf[k];
  return (x: number) => {
    const q = Math.round((x - x0) / st); if (q < 0 || q >= n) return MID;
    const lo = Math.max(0, q - win), hi = Math.min(n, q + win + 1);
    return MID - (ps[hi] - ps[lo]) / (hi - lo) * SC * .8 + rippleAt(total - n + q);
  };
}
/** The rider's screen x: fixed at RX, except during and just after a loop */
const PX = () => RX + rider.dx;

/* ---------- Loop-de-loop: 3 in a row curls the strip into a rainbow loop and he rides it ---------- */
const LOOP_T = 1.05;
let lp: { cx: number; cy: number; R: number; phase: 'wait' | 'ride' | 'done'; th: number; age: number; out: number } | null = null;
function spawnLoop() {
  const R = Math.max(60, Math.min(110, (MID - TOP) * .38));
  lp = { cx: PX() + 230, cy: MID - R - 4, R, phase: 'wait', th: 0, age: 0, out: 0 };
}
function stepLoop(dt: number) {
  if (!lp) return;
  // The loop scrolls in with the paper, holds still while he rides it, then drifts off and fades.
  if (lp.phase !== 'ride') lp.cx -= PXS * ZOOM * speed() * dt;
  lp.age += dt;
  if (lp.phase === 'wait' && lp.cx <= PX()) { lp.phase = 'ride'; lp.th = 0; lp.cx = Math.max(PX(), lp.R + 18); rider.air = rider.grind = false; whee(); }
  if (lp.phase === 'done') { lp.out += dt; if (lp.out > .7) lp = null; }
}
function rideLoop(dt: number): boolean {
  const r = rider, L = lp;
  if (!L || L.phase !== 'ride') return false;
  L.th += dt * TAU / LOOP_T;
  if (L.th >= TAU) {
    L.phase = 'done'; r.air = true; r.vy = -260; r.hang = 0; r.airT = 0; r.spin = r.spinT = 0; r.prevSy = null;
    burst(true); thud(); return false;
  }
  r.dx = L.cx + L.R * Math.sin(L.th) - RX;
  r.y = L.cy + L.R * Math.cos(L.th);
  r.ang = -L.th; r.vy = 0;
  blendPose(r.pose, 'crouch', Math.min(1, dt * 16));
  r.trail.push([PX(), r.y - 12 * Math.cos(L.th)]); if (r.trail.length > 28) r.trail.shift();
  return true;
}
function drawLoop(now: number, surf: (x: number) => number) {
  const L = lp; if (!L) return;
  if (L.phase === 'wait') L.cy += (surf(L.cx) - 3 - L.R - L.cy) * .2;   // sit on the line as it comes in
  const a = Math.min(1, L.age / .3) * (L.phase === 'done' ? Math.max(0, 1 - L.out / .7) : 1);
  ctx.save(); ctx.lineCap = 'round';
  ctx.globalAlpha = a * .25; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 26;
  ctx.beginPath(); ctx.arc(L.cx, L.cy, L.R, 0, TAU); ctx.stroke();
  const segs = 36;
  for (const [off, lw, al] of [[-8, 3, .7], [0, 4.6, 1], [8, 3, .7]] as const) {
    ctx.lineWidth = lw; ctx.globalAlpha = a * al;
    for (let i = 0; i < segs; i++) {
      const a0 = i / segs * TAU, a1 = (i + 1.15) / segs * TAU;
      ctx.strokeStyle = `hsl(${(i * 10 + now * .4 + off * 8) % 360},90%,${off ? 55 : 48}%)`;
      ctx.beginPath(); ctx.arc(L.cx, L.cy, L.R + off, a0, a1); ctx.stroke();
    }
  }
  ctx.restore();
}

/* ---------- Rails and hearts: something to do while you read ---------- */
let rail: { x0: number; x1: number; y: number } | null = null;
let pickups: { x: number; h: number; got?: boolean }[] = [];
function spawnRail(): number {
  const len = rnd(400, 560), x0 = W + 50, y = MID - clamp(SC * 1.05, 80, (MID - TOP) * .62);
  rail = { x0, x1: x0 + len, y };
  for (let k = 0; k < 5; k++) pickups.push({ x: x0 + 70 + k * (len - 110) / 4, h: MID - y + 26 });
  return rail.x1;
}
function spawnArc() {
  const hi = rnd(110, Math.min(190, (MID - TOP) * .7));
  for (let k = 0; k < 5; k++) pickups.push({ x: W + 40 + k * 52, h: 34 + (hi - 34) * Math.sin((k + .5) / 5 * Math.PI) });
}
function stepProps(dt: number) {
  const dx = PXS * ZOOM * speed() * dt, r = rider;
  if (rail) { rail.x0 -= dx; rail.x1 -= dx; if (rail.x1 < -40) rail = null; }
  for (const p of pickups) {
    p.x -= dx;
    if (!p.got && Math.hypot(PX() - p.x, r.y - BODY_Y - (MID - p.h)) < 34) { p.got = true; heartGot(p.x, MID - p.h); }
  }
  pickups = pickups.filter((p) => !p.got && p.x > -30);
}
function heartGot(x: number, y: number) {
  hearts++; addStyle(5); ping(hearts); puff(x, y, 7, '#ff6d5e');
  if (hearts >= 10) { hearts -= 10; oneUp(); if (lives < 3) { lives++; float('Life back!'); drawLives(lives - 1); } else { addStyle(50); float('Full hearts +50'); } }
  $('pips').style.setProperty('--f', hearts * 10 + '%');
}
function addStyle(n: number) { style += n; $('style').textContent = String(style); }
function landed(r: Rider) {
  const words: string[] = []; let pts = 0;
  if (r.flips > 1) { words.push(`Backflip ×${Math.min(9, r.flips)}`); pts += 5 * Math.min(9, r.flips); }
  if (r.hang > .6) { words.push('Hang time'); pts += Math.round(r.hang * 20); }
  if (pts) { addStyle(pts); float(`${words.join(' + ')} +${pts}`); }
  r.flips = 0;
}

function updateRider(dt: number, surf: (x: number) => number) {
  const r = rider;
  if (rideLoop(dt)) return;
  if (r.grind && dt) {
    if (!rail || PX() > rail.x1) { r.grind = false; r.air = true; r.vy = -330; r.hang = r.airT = 0; const n = Math.round(r.gT * 25); addStyle(n); float(`Grind +${n}`); boing(1); }
    else {
      r.gT += dt; r.y = rail.y - 5; r.vy = 0; r.landT -= dt; r.ang += (-.1 - r.ang) * Math.min(1, dt * 12); blendPose(r.pose, r.landT > 0 ? 'crouch' : 'float', Math.min(1, dt * 12));
      if (!calmMotion) parts.push({ x: PX() - 16, y: r.y + 2, vx: rnd(-320, -80), vy: rnd(-190, 30), life: rnd(.2, .45), c: Math.random() < .5 ? '#ffc93c' : '#fffdf8', s: rnd(3, 6) });
      if (Math.random() < dt * 22) scrape();
      r.prevSy = null; return;
    }
  }
  if (r.dx) { r.dx *= Math.pow(.02, dt); if (Math.abs(r.dx) < .5) r.dx = 0; }
  const sy = surf(PX()) - 3;
  if (r.prevSy == null) r.prevSy = sy;
  let target: PoseName = 'ride', angT = 0;
  if (r.air) {
    const rising = r.vy < 0, fl = holding && !rising && r.hang < HANG_MAX;
    r.airT += dt; if (fl) r.hang += dt;
    r.vy += (holding && rising ? RISE_G : fl ? FLOAT_G : GRAV) * dt;
    if (fl && r.vy > 70) r.vy = 70;
    const wasY = r.y; r.y += r.vy * dt;
    if (rail && r.vy > 0 && wasY <= rail.y - 4 && r.y >= rail.y - 5 && PX() > rail.x0 && PX() < rail.x1 - 20) {
      r.grind = true; r.gT = 0; r.air = false; r.landT = .18; r.y = rail.y - 5; r.spin = r.spinT = 0; landed(r); clank(); return;
    }
    if (r.y < TOP - 10) { r.y = TOP - 10; r.vy = Math.max(r.vy, 0); }
    r.spin += (r.spinT - r.spin) * Math.min(1, dt * 9);
    target = fl ? 'float' : r.airT > .06 ? 'grab' : 'crouch';
    angT = fl ? -.15 : Math.max(-.35, Math.min(.3, r.vy / 1500));
    if (r.y >= sy && r.vy > 0) {
      const hard = Math.min(1, r.vy / 1100);
      r.air = false; r.y = sy; r.landT = .2; r.spin = r.spinT = 0; landed(r);
      ripple(PX(), 10 + 34 * hard); puff(PX(), sy, 6 + Math.round(16 * hard), '#fffdf8'); if (state === 'play') thud();
    }
  } else {
    // Surf the line. A steep climb (a QRS upstroke) followed by the drop flings you into the air.
    const vs = (sy - r.prevSy) / Math.max(dt, 1e-3);
    r.y += (sy - r.y) * Math.min(1, dt * 30);
    if (vs < -260) r.ramp = Math.min(r.ramp, Math.max(-760, vs));
    else if (vs > 60 && r.ramp < -260) { r.air = true; r.vy = r.ramp * .75; r.hang = 0; r.airT = 0; r.ramp = 0; ripple(PX(), -10); }
    else r.ramp *= .9;
    if (dt && !calmMotion && Math.random() < .7) parts.push({ x: PX() - 20, y: r.y, vx: rnd(-300, -90), vy: rnd(-170, -30), life: rnd(.25, .5), c: '#fffdf8', s: rnd(3, 8) });
    r.landT -= dt; target = r.landT > 0 || r.ramp < -260 ? 'crouch' : 'ride';
    angT = Math.max(-.6, Math.min(.6, Math.atan2(surf(PX() + 9) - surf(PX() - 9), 18)));
  }
  r.prevSy = sy;
  r.ang += (angT - r.ang) * Math.min(1, dt * 12);
  blendPose(r.pose, target, Math.min(1, dt * 16));
  if (r.air) { r.trail.push([PX(), r.y - 12]); if (r.trail.length > 16) r.trail.shift(); } else if (r.trail.length) r.trail.shift();
}

/* ---------- Game flow ---------- */
const tier = () => (score >= UNLOCK[2] ? 3 : score >= UNLOCK[1] ? 2 : 1);
const readTime = () => Math.max(.6, 1.6 - score * .03);
/* Missed patients come back a few patients later until you get them right (spaced repetition).
   The list is saved, so misses from your last game come back early in the next one. */
let review: { id: string; due: number }[] = [], seenCount = 0, isReview = false;
const saveReview = () => store.set('review', review.map((r) => r.id));
function queueReview(id: string) {
  review = review.filter((r) => r.id !== id);
  review.push({ id, due: seenCount + 2 + Math.floor(Math.random() * 2) });
  saveReview();
}
function nextPatient() {
  seenCount++;
  const due = review.find((r) => r.due <= seenCount && r.id !== lastId && (!cur || cardOf(PATIENTS.find((p) => p.id === r.id)!.rhythm) !== cardOf(cur.rhythm)));
  const back = due && PATIENTS.find((p) => p.id === due.id);
  if (back) { cur = back; isReview = true; }
  else {
    const pool = PATIENTS.filter((p) => p.tier <= tier() && p.id !== lastId && (!cur || cardOf(p.rhythm) !== cardOf(cur.rhythm)));
    cur = pool[Math.floor(Math.random() * pool.length)]; isReview = false;
  }
  lastId = cur.id; ovr = null;
  setRhythm(cur.rhythm); worsening = false;
  phase = 'read'; phaseT = readTime(); gate = null;
  prompt(isReview ? `<span class="q back">Back again: you missed this one</span>` : `<span class="q">What's the rhythm?</span>`);
}
function spawnGate(kind: 'dx' | 'rx', from = W + 30) {
  if (!cur) return;
  let items: { label: string; key: string; right: boolean }[];
  if (kind === 'dx') {
    const ck = cardOf(cur.rhythm), wrong = shuffle(DX[ck].confuse.slice()).slice(0, 2);
    items = [{ label: DX[ck].short, key: ck, right: true }, ...wrong.map((k) => ({ label: DX[k].short, key: k, right: false }))];
  } else {
    const wrong = shuffle(cur.distractors.slice()).slice(0, 2);
    items = [{ label: DRUGS[cur.answer].name, key: cur.answer, right: true }, ...wrong.map((k) => ({ label: DRUGS[k].name, key: k, right: false }))];
  }
  // Scatter the three tags: random order, random heights, uneven gaps (wide enough to steer between them).
  ctx.font = tagFont();
  shuffle(items);
  const room = MID - TOP - TAG_H;                  // highest a tag may sit above the baseline
  let x = Math.max(from, W + 30), lastH = -1;
  const tags: Tag[] = items.map((it) => {
    const w = Math.ceil(ctx.measureText(it.label).width) + (kind === 'dx' ? 32 : 58);
    let h = rnd(38, Math.min(room, 300));
    if (lastH >= 0 && Math.abs(h - lastH) < 70) h = clamp(h + (h > lastH ? 80 : -80), 38, room);
    lastH = h; x += w / 2;
    const t = { ...it, x, h, w };
    x += w / 2 + rnd(110, 230);
    return t;
  });
  gate = { kind, tags, born: performance.now() };
}
function prompt(html: string) { $('prompt').innerHTML = html; }
function storyHtml(p: Patient) { return `<span class="story${p.unstable ? ' unst' : ''}"><span class="dx">✓ ${DX[cardOf(p.rhythm)].short}</span>${p.story} <b>BP ${p.bp}</b></span>`; }

let toastT = 0;
const toastHtml = (html: string) => toast(html.replace(/<button[^>]*>/g, '<b>').replace(/<\/button>/g, '</b>'));
function toast(html: string, good = false) { const t = $('toast'); t.innerHTML = html; t.className = 'on' + (good ? ' good' : ''); toastT = good ? 1.6 : 4.2; }

function hitTag(t: Tag) {
  if (!gate || gate.done || !cur) return;
  gate.done = true; t.hit = t.right ? 1 : -1; t.hitT = 0;
  ripple(PX(), t.right ? -26 : 18);
  if (t.right) good(gate.kind); else bad(gate.kind, t);
}
function good(kind: 'dx' | 'rx') {
  if (!cur) return;
  score++; streak++; chime(streak);
  mega = streak % 3 === 0; celeb = celebMax = mega ? 2.8 : 1.5;
  burst(mega);
  if (mega) { spawnLoop(); rail = null; if (gate) gate.tags = gate.tags.filter((t) => t.hit); pickups = []; const c = $('combo'); c.textContent = streak + ' in a row!'; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
  if (kind === 'dx') {
    phase = 'story'; phaseT = mega ? 2.3 : 1.1; prompt(storyHtml(cur)); if (!mega && !rail && Math.random() < .7) spawnRail();
  } else {
    notes.push({ good: true, html: `${rn(cardOf(cur.rhythm), DX[cardOf(cur.rhythm)].short)} → ${dn(cur.answer)}${isReview ? ' <small>(got it this time)</small>' : ''}` });
    if (review.some((r) => r.id === cur!.id)) { review = review.filter((r) => r.id !== cur!.id); saveReview(); }
    toast(`Converted with <b>${DRUGS[cur.answer].name}</b>.`, true);
    setRhythm('nsr'); phase = 'gap'; phaseT = 1.6; if (!mega) spawnArc(); prompt(`<span class="q">Converted! Next patient…</span>`);
  }
  hud();
}
function bad(kind: 'dx' | 'rx', t: Tag | null) {
  if (!cur) return;
  lives--; streak = 0; buzz(); drawLives(); worsening = true;
  screen.classList.remove('hurt'); void screen.offsetWidth; screen.classList.add('hurt');
  const ck = cardOf(cur.rhythm), right = DX[ck].short, clue = RHYTHM_CARDS[ck].ecg[0];
  let html: string;
  if (kind === 'dx') {
    html = t ? `<b>${t.label}</b> isn't it. This strip is ${rn(ck, right)}: ${clue}.`
      : `Missed it. This strip is ${rn(ck, right)}: ${clue}.`;
  } else {
    const why = t ? cur.traps[t.key as DrugId] : '';
    const c = t ? CONSEQUENCES[cur.id]?.[t.key as DrugId] : undefined;
    if (c) {
      // Show what that drug would really do: the strip worsens and the pressure falls.
      if (c.rhythm) showOnMini(c.rhythm);
      prompt(`<span class="story unst"><b>${DRUGS[t!.key as DrugId].name}:</b> ${c.bp ? `<b class="bpd">BP ${c.bp}</b> ` : ''}${c.note}</span>`);
    }
    html = t ? `${dn(t.key)} is wrong here.${c ? ' ' + c.note : why ? ' ' + why : ''} Use ${dn(cur.answer)}.${c?.flag ? ` <small>Check: ${c.flag}</small>` : ''}`
      : `Missed it. ${right} in this patient needs ${dn(cur.answer)}.`;
    if (c) { notes.push({ good: false, html }); queueReview(cur.id); toastHtml(`${dn(t!.key)} is wrong here. Use ${dn(cur.answer)}.`); phase = 'gap'; phaseT = 2.2; hud(); return; }
  }
  notes.push({ good: false, html }); queueReview(cur.id);
  toastHtml(html);
  phase = 'gap'; phaseT = 2.2;
  prompt(lives > 0 ? `<span class="q">The team takes over. Next patient…</span>` : '');
  hud();
  if (lives <= 0) { phaseT = 1.4; }
}
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg>';
function drawLives(fresh = -1) {
  $('lives').innerHTML = [0, 1, 2].map((i) => HEART.replace('<svg', `<svg class="${i >= lives ? 'off' : ''}${i === fresh ? ' new' : ''}"`)).join('');
  $('lives').setAttribute('aria-label', `${lives} ${lives === 1 ? 'life' : 'lives'}`);
}
function hud() {
  const s = $('score'); if (s.textContent !== String(score)) { s.textContent = String(score); s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); }
  S.groove({ level: streak ? Math.min(3, 1 + Math.floor(streak / 3)) : 0 });
}

function start() {
  S.init(); state = 'play'; MID = midPlay;
  style = hearts = 0; $('style').textContent = '0'; $('pips').style.setProperty('--f', '0%'); rail = null; pickups = []; floats = []; parts = []; worsening = false;
  score = 0; lives = 3; streak = 0; notes = []; cur = null; lastId = ''; gate = null; celeb = 0; seenCount = 0; isReview = false;
  review = store.get<string[]>('review', []).filter((id) => PATIENTS.some((p) => p.id === id)).map((id, i) => ({ id, due: 2 + i * 2 }));
  rider = newRider(); ripples = []; lp = null;
  ['ovMenu', 'ovOver', 'ovPause'].forEach((o) => $(o).classList.remove('on')); document.body.classList.remove('menu');
  $('toast').className = ''; $('combo').classList.remove('on'); drawLives(); hud();
  setRhythm('nsr'); phase = 'gap'; phaseT = 1.2; prompt(`<span class="q">First patient incoming…</span>`);
  startJingle(); S.groove({ playing: true, level: 0, calm: true });
}
function gameOver() {
  state = 'over'; flatline(); setRhythm('asys'); prompt(''); gate = null; S.groove({ playing: false });
  const isBest = score > best; if (isBest) { best = score; store.set('best', best); }
  const misses = notes.filter((n) => !n.good), saves = notes.filter((n) => n.good);
  $('ovOver').innerHTML = `<div class="page"><h2>${isBest ? 'New best!' : 'Flatline'}</h2>
    <div class="big">${score}<small>right</small></div><p>Best: ${best}. ${saves.length} patient${saves.length === 1 ? '' : 's'} converted. Style points: ${style}.</p>
    <div class="row"><button class="btn go" id="bAgain">Ride again</button><button class="btn" id="bTitle">Title</button></div>
    ${misses.length ? `<h3>What got away</h3><ul class="notes">${misses.map((n) => `<li>${n.html}</li>`).join('')}</ul>` : ''}
    ${review.length ? `<p>${review.length} missed patient${review.length === 1 ? '' : 's'} will come back early next run.</p>` : ''}
    ${saves.length ? `<h3>Saves</h3><ul class="notes">${saves.map((n) => `<li class="good">${n.html}</li>`).join('')}</ul>` : ''}</div>`;
  $('ovOver').classList.add('on'); $('ovOver').scrollTop = 0;
}
function showMenu() {
  state = 'menu'; $('ovOver').classList.remove('on'); $('ovMenu').classList.add('on'); document.body.classList.add('menu');
  $('best').textContent = best ? 'Best: ' + best : ''; setRhythm('nsr'); lp = null; rail = null; pickups = []; parts = []; floats = []; celeb = 0; poster = newRider(); resize();
}
function pause() {
  if (state === 'play') { state = 'paused'; $('ovPause').classList.add('on'); holding = false; S.groove({ playing: false }); }
  else if (state === 'paused' && !sheet.isOpen()) { state = 'play'; $('ovPause').classList.remove('on'); S.groove({ playing: true }); }
}

/* ---------- Drawing ---------- */
const tagFont = () => `700 ${W < 640 ? 18 : 21}px "Barlow Condensed", sans-serif`;
let parts: { x: number; y: number; vx: number; vy: number; life: number; c: string; s: number }[] = [];
let floats: { txt: string; x: number; y: number; life: number }[] = [];
function float(txt: string) { floats.push({ txt, x: PX() + 30, y: rider.y - 66 - 26 * floats.length, life: 1.1 }); }
function puff(x: number, y: number, n: number, c: string) { for (let k = 0; k < (calmMotion ? 2 : n); k++) parts.push({ x: x + rnd(-14, 14), y, vx: rnd(-240, 120), vy: rnd(-240, -30), life: rnd(.3, .65), c, s: rnd(4, 10) }); }
function burst(big: boolean) {
  const y = rider.y - 14;
  for (let k = 0; k < (calmMotion ? 8 : big ? 90 : 30); k++) {
    const a = Math.random() * TAU, v = rnd(60, big ? 420 : 280);
    parts.push({ x: PX() + 10, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: rnd(.5, 1), c: big ? `hsl(${Math.random() * 360 | 0},92%,58%)` : ['#fffdf8', '#ffc93c', '#5fd08a'][k % 3], s: rnd(4, big ? 11 : 9) });
  }
}
function roundRect(x: number, y: number, w: number, h: number, r: number) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

/** Diagnosis = a trail sign on a pole. Drug = a floating capsule with its icon. */
function drawGate(g: Gate, now: number, surf: (x: number) => number, layer: 'poles' | 'signs') {
  ctx.font = tagFont(); ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  for (const t of g.tags) {
    if (t.x < -t.w || t.x > W + t.w) continue;
    const cy = MID - t.h, k = t.hitT ?? 0, dx = g.kind === 'dx', bob = t.hit ? 0 : Math.sin(now * .004 + t.h) * (dx ? 1.5 : 4);
    ctx.globalAlpha = t.hit ? clamp(1.6 - k * 1.6, 0, 1) : g.done ? .3 : 1;
    if (layer === 'poles') {
      if (!dx || t.hit) continue;
      const gy = Math.max(cy + TAG_H / 2, surf(t.x) + 4);
      for (const [w, c] of [[9, INK], [4, '#d98f4e']] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(t.x, cy); ctx.lineTo(t.x, gy); ctx.stroke(); }
      continue;
    }
    ctx.save(); ctx.translate(t.x, cy + bob);
    if (t.hit === 1) { ctx.translate(k * 60, -k * 340 + k * k * 260); ctx.rotate(k * 5); ctx.scale(1 + k * .3, 1 + k * .3); } else if (t.hit === -1) ctx.rotate(Math.sin(k * 40) * .12 * Math.max(0, 1 - k * 2));
    const w = t.w, h = TAG_H, fg = t.hit ? '#fffdf8' : INK;
    const shape = (o = 0) => roundRect(-w / 2 + o, -h / 2 + o, w - 2 * o, h - 2 * o, dx ? 8 : h / 2);
    ctx.fillStyle = 'rgba(20,27,60,.22)'; ctx.save(); ctx.translate(0, 6); shape(); ctx.fill(); ctx.restore();
    shape(); ctx.fillStyle = t.hit === 1 ? '#17724a' : t.hit === -1 ? '#dc3423' : '#fffdf8'; ctx.fill();
    ctx.lineWidth = 3.4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = fg; ctx.textAlign = 'left';
    if (dx) {
      ctx.textAlign = 'center'; ctx.fillText(t.label, 0, 1.5);
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * (w / 2 - 8), 0, 2, 0, TAU); ctx.fill(); }
    } else {
      const id = t.key as DrugId;
      if (!t.hit) { ctx.save(); shape(1.7); ctx.clip(); ctx.fillStyle = drugColor(id); ctx.globalAlpha *= .28; ctx.fillRect(-w / 2, -h / 2, 39, h); ctx.restore(); }
      ctx.save(); ctx.translate(-w / 2 + 21, 0); drawDrug(ctx, drugKind(id), drugColor(id), 14); ctx.restore();
      ctx.fillStyle = fg; ctx.fillText(t.label, -w / 2 + 43, 1.5);
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
}

/** The small true-scale monitor: last few seconds at 25 mm/s, for reading the rhythm */
/* A wrong drug's effect plays on the small monitor only, so the surf strip stays smooth to ride. */
let ovr: { r: Rhythm; t0: number; beats: Beat[] } | null = null;
function showOnMini(key: StripRhythm) {
  const r = RHYTHMS[key] as Rhythm, t0 = simT, bs: Beat[] = [];
  (r.g || []).forEach((f, j) => { let t = t0 + .15 + (j ? .15 : 0), i = 0; while (t < t0 + 9) { const o = f(i++); bs.push({ t, m: o.m }); t += o.rr; } });
  ovr = { r, t0, beats: bs };
}
function ovrSample(t: number) {
  const o = ovr!; let y = 0; for (const b of o.beats) y += beatY(b, t);
  if (o.r.base) y += o.r.base(t); if (o.r.cont) y += o.r.cont(t);
  return y;
}
function drawMini() {
  const { x, y, w, h } = mini, bx = PXS * .75 / 25, mid = y + h * .62, sc = h * .34;
  ctx.save();
  roundRect(x, y, w, h, 10); ctx.fillStyle = '#fffdf8'; ctx.fill(); ctx.clip();
  ctx.strokeStyle = '#f2d2cb'; ctx.lineWidth = 1; ctx.beginPath();
  const off = (simT * PXS * .75) % (bx * 5);
  for (let gx = x - off; gx < x + w; gx += bx) { ctx.moveTo(Math.round(gx) + .5, y); ctx.lineTo(Math.round(gx) + .5, y + h); }
  for (let gy = mid % bx; gy < y + h; gy += bx) if (gy > y) { ctx.moveTo(x, Math.round(gy) + .5); ctx.lineTo(x + w, Math.round(gy) + .5); }
  ctx.stroke();
  ctx.strokeStyle = '#e29a92'; ctx.beginPath();
  for (let gx = x - off; gx < x + w; gx += bx * 5) { ctx.moveTo(Math.round(gx) + .5, y); ctx.lineTo(Math.round(gx) + .5, y + h); }
  ctx.stroke();
  const n = buf.length, st = PXS * .75 / FS, k0 = Math.max(0, n - Math.floor(w / st));
  ctx.beginPath();
  if (ovr && simT - ovr.t0 > 8) ovr = null;
  for (let k = k0; k < n; k++) { const tk = simT - (n - 1 - k) / FS, v = ovr && tk >= ovr.t0 ? ovrSample(tk) : buf[k], px = x + w - (n - k) * st, py = Math.max(y + 2, Math.min(y + h - 2, mid - v * sc)); k === k0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }
  ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.fillStyle = '#c41e2c'; ctx.font = '600 12px Barlow, sans-serif'; ctx.fillText('Lead ' + (rhythm.lead || 'II') + ', 25 mm/s', x + 8, y + 15);
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; roundRect(x, y, w, h, 10); ctx.stroke();
}
/* ---------- The mountain ---------- */
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
let gloom = 0, scroll = 0;            // gloom 0 = blue sky, 1 = storm (an unstable patient, or a wrong drug)
const PEAKS = [[0, 330, 210], [250, 270, 150], [470, 400, 270], [800, 300, 175], [1040, 360, 235], [1330, 300, 160], [1560, 380, 250]], RANGE = 1800;
const PINES = Array.from({ length: 9 }, (_, i) => ({ x: i * 260 + rnd(0, 150), d: rnd(.25, .95), s: rnd(.8, 1.2) }));
const FLAKES = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(1.4, 3.6) }));
function drawPeaks(par: number, k: number, base: number, col: string, shade: string, cap: string) {
  for (const [px, w0, h0] of PEAKS) {
    const w = w0 * k, h = h0 * k, span = RANGE * k; let x = ((px * k - scroll * par) % span + span) % span - w;
    for (; x < W + w; x += span) {
      const tx = x + w * .46, ty = base - h;
      ctx.beginPath(); ctx.moveTo(x - w * .25, base); ctx.lineTo(tx, ty); ctx.lineTo(x + w * 1.2, base); ctx.fillStyle = col; ctx.fill();
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x + w * 1.2, base); ctx.lineTo(x + w * .5, base); ctx.lineTo(x + w * .58, base - h * .45); ctx.fillStyle = shade; ctx.fill();
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx - w * .22, ty + h * .31); ctx.lineTo(tx - w * .1, ty + h * .26); ctx.lineTo(tx - w * .02, ty + h * .4); ctx.lineTo(tx + w * .1, ty + h * .24); ctx.lineTo(tx + w * .2, ty + h * .33); ctx.lineTo(tx + w * .23, ty + h * .311); ctx.closePath(); ctx.fillStyle = cap; ctx.fill();
    }
  }
}
function drawPine(x: number, y: number, s: number) {
  ctx.fillStyle = 'rgba(84,140,190,.35)'; ctx.beginPath(); ctx.ellipse(x + 26 * s, y + 2 * s, 38 * s, 7 * s, -.06, 0, TAU); ctx.fill();
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 3 * Math.min(1, s);
  ctx.fillStyle = '#8a4f2b'; ctx.beginPath(); ctx.rect(x - 4 * s, y - 12 * s, 8 * s, 13 * s); ctx.fill(); ctx.stroke();
  for (const [w, yy, h] of [[27, -9, 34], [21, -30, 30], [14, -50, 27]]) {
    ctx.beginPath(); ctx.moveTo(x - w * s, y + yy * s); ctx.lineTo(x, y + (yy - h) * s); ctx.lineTo(x + w * s, y + yy * s); ctx.closePath(); ctx.fillStyle = '#1f7f6d'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - w * .5 * s, y + (yy - h * .48) * s); ctx.lineTo(x, y + (yy - h) * s); ctx.lineTo(x + w * .5 * s, y + (yy - h * .48) * s); ctx.lineTo(x, y + (yy - h * .32) * s); ctx.closePath(); ctx.fillStyle = '#fffdf8'; ctx.fill();
  }
}
function draw(dt: number, now: number) {
  const st = STEP(), bx = PXS * ZOOM / 25, menu = state === 'menu', move = PXS * ZOOM * speed() * dt;
  scroll += move; MID += (midGoal() - MID) * Math.min(1, dt * 7);
  const bad = state !== 'menu' && ((!!cur?.unstable && (phase === 'story' || phase === 'rx')) || (phase === 'gap' && worsening));
  gloom += ((bad ? 1 : 0) - gloom) * Math.min(1, dt * 1.8);

  // Sky, sun, far range
  const sky = ctx.createLinearGradient(0, 0, 0, MID);
  sky.addColorStop(0, mix([76, 174, 222], [66, 70, 122], gloom)); sky.addColorStop(1, mix([214, 240, 244], [226, 160, 160], gloom));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const sx = W * .8, sy = Math.max(MID * .36, 150) + gloom * 120, sr = clamp(W * .07, 34, 74);
  if (!calmMotion || menu) { ctx.fillStyle = `rgba(255,236,170,${.3 * (1 - gloom)})`; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + now * .00006; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, sr * 7, a, a + .22); ctx.fill(); } }
  ctx.fillStyle = mix([255, 201, 60], [240, 130, 110], gloom); ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
  const k1 = clamp(H / 700, .75, 1.3), foot = MID + SC * .5;
  drawPeaks(.06, k1 * 1.25, foot, mix([164, 211, 233], [150, 124, 164], gloom), mix([140, 196, 224], [132, 108, 154], gloom), mix([226, 244, 248], [206, 178, 200], gloom));
  drawPeaks(.16, k1 * .72, foot, mix([98, 164, 208], [104, 88, 146], gloom), mix([74, 140, 190], [86, 74, 132], gloom), mix([250, 252, 250], [226, 200, 214], gloom));

  ctx.fillStyle = mix([98, 164, 208], [104, 88, 146], gloom); ctx.fillRect(0, foot - 1, W, SC * 1.5);

  // Snow under the trace, printed with the red grid
  const n = buf.length, x0 = W - n * st;
  for (const r of ripples) r.age += dt;
  ripples = ripples.filter((r) => r.age < 2.2);
  const surf = rideLine(), a = celeb > 0 ? Math.min(1, celeb / .6, (celebMax - celeb) / .3) : 0, amp = mega ? 18 : 8;
  const yAt = (q: number) => MID - buf[q] * SC + rippleAt(total - n + q) + (a ? Math.sin((x0 + q * st) * .03 + now * .012) * amp * a : 0);
  const k0 = Math.max(0, Math.floor(-x0 / st) - 2), ys = new Float32Array(n); for (let k = k0; k < n; k++) ys[k] = yAt(k);
  const trace = (dy = 0) => { for (let k = k0; k < n; k++) { const x = x0 + k * st; k === k0 ? ctx.moveTo(x, ys[k] + dy) : ctx.lineTo(x, ys[k] + dy); } };
  ctx.save(); ctx.beginPath(); trace(); ctx.lineTo(W, H); ctx.lineTo(Math.min(0, x0 + k0 * st), H); ctx.closePath();
  const snow = ctx.createLinearGradient(0, MID - SC, 0, H); snow.addColorStop(0, '#fffdf8'); snow.addColorStop(.6, mix([255, 253, 248], [240, 224, 232], gloom)); snow.addColorStop(1, mix([214, 236, 244], [196, 180, 214], gloom));
  ctx.fillStyle = snow; ctx.fill(); ctx.clip();
  ctx.lineJoin = 'round'; ctx.beginPath(); trace(13); ctx.strokeStyle = mix([168, 212, 234], [168, 150, 196], gloom); ctx.lineWidth = 15; ctx.stroke();
  const off = (simT * PXS * ZOOM) % (bx * 5), gTop = MID - SC * 1.7;
  const grid = (step: number, col: string, lw: number) => {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
    for (let x = -(off % step); x < W; x += step) { const X = Math.round(x) + .5; ctx.moveTo(X, gTop); ctx.lineTo(X, H); }
    for (let y = MID - Math.floor((MID - gTop) / step) * step; y < H; y += step) { ctx.moveTo(0, Math.round(y) + .5); ctx.lineTo(W, Math.round(y) + .5); }
    ctx.stroke();
  };
  if (!menu) grid(bx, 'rgba(220,52,35,.1)', 1); grid(bx * 5, `rgba(220,52,35,${menu ? .16 : .3})`, 1.3);
  // Pines on the near slope (clipped to the snow, so a deep trough never leaves one hanging)
  const low = MID + SC * .55, field = H - low;
  if (field > 40 && !menu) for (const p of [...PINES].sort((u, v) => u.d - v.d)) { const span = Math.max(W + 300, 2340), x = ((p.x - scroll * (1 + p.d * .25)) % span + span) % span - 120; if (x < W + 80) drawPine(x, low + 46 + (field - 40) * p.d, p.s * (.6 + p.d * .5)); }

  ctx.restore();
  // Poles stand behind the ridge line; the signs themselves stay in front so they are always readable
  if (gate) drawGate(gate, now, surf, 'poles');
  if (rail) drawRail();
  // The ridge = the trace
  ctx.lineCap = 'round'; ctx.beginPath(); trace(); ctx.strokeStyle = INK; ctx.lineWidth = celeb > 0 ? 10 : 4.4; ctx.stroke();
  if (celeb > 0) { ctx.lineWidth = 5.6; const seg = 5; for (let k = k0; k < n - 1; k += seg) { ctx.beginPath(); for (let q = k; q <= Math.min(n - 1, k + seg); q++) { const x = x0 + q * st; q === k ? ctx.moveTo(x, ys[q]) : ctx.lineTo(x, ys[q]); } ctx.strokeStyle = `hsl(${((x0 + k * st) * .6 - now * .45) % 360 + 360},92%,56%)`; ctx.stroke(); } }

  if (gate) drawGate(gate, now, surf, 'signs');
  for (const p of pickups) drawHeart(ctx, p.x, MID - p.h + Math.sin(now * .006 + p.h) * 3, 11);
  if (menu) posterRider(dt, now, surf);
  else {
    updateRider(state === 'play' ? dt : 0, surf);
    const r = rider;
    r.trail.forEach(([tx, ty], i) => { ctx.globalAlpha = i / r.trail.length * .8; ctx.fillStyle = `hsl(${(i * 22 + now * .5) % 360},92%,60%)`; ctx.beginPath(); ctx.arc(tx - (r.trail.length - i) * 5, ty, 3 + i / 3, 0, TAU); ctx.fill(); });
    ctx.globalAlpha = 1;
    drawLoop(now, surf);
    drawRider(ctx, PX(), r.y, r.ang + r.spin, r.pose, { outfit: 'snow', scale: W < 640 ? 1.3 : 1.55, glow: r.air && holding && r.vy >= 0 && r.hang < HANG_MAX, now });
  }
  for (const q of parts) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 460 * dt; ctx.globalAlpha = clamp(q.life * 2.5, 0, 1); ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(q.x, q.y, q.s / 2, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1; parts = parts.filter((q) => q.life > 0);
  // Falling snow: a few flakes on a clear day, a blizzard in a storm
  if (!calmMotion) {
    const show = Math.round(FLAKES.length * (.25 + .75 * gloom)); ctx.fillStyle = '#fffdf8'; ctx.beginPath();
    for (let k = 0; k < show; k++) { const f = FLAKES[k]; f.y += dt * (.05 + f.s * .035) * (1 + gloom * 2); f.x -= dt * (.06 + gloom * .45) + move / W * .3; if (f.y > 1) f.y = 0; if (f.x < 0) f.x += 1; const x = f.x * W, y = f.y * H; ctx.moveTo(x + f.s, y); ctx.arc(x, y, f.s, 0, TAU); }
    ctx.fill();
  }
  ctx.textAlign = 'left'; ctx.lineJoin = 'round'; ctx.font = `400 ${W < 640 ? 17 : 23}px "Bowlby One", sans-serif`;
  for (const f of floats) { f.life -= dt; f.y -= 34 * dt; ctx.globalAlpha = clamp(f.life * 3, 0, 1); const x = Math.min(f.x, W - ctx.measureText(f.txt).width - 12); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.strokeText(f.txt, x, f.y); ctx.fillStyle = '#ffc93c'; ctx.fillText(f.txt, x, f.y); }
  ctx.globalAlpha = 1; floats = floats.filter((f) => f.life > 0);
  if (!menu) drawMini();
}
function drawRail() {
  const { x0, x1, y } = rail!; ctx.lineCap = 'round';
  for (let x = x0 + 24; x < x1; x += 120) for (const [w, c] of [[10, INK], [4, '#fffdf8']] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, MID + 12); ctx.stroke(); }
  for (const [w, c, d] of [[17, INK, []], [10, '#fffdf8', []], [10, '#dc3423', [22, 22]]] as [number, string, number[]][]) { ctx.lineCap = d.length ? 'butt' : 'round'; ctx.setLineDash(d); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }
  ctx.setLineDash([]);
}
/* The title screen: the rider takes the live strip and throws a backflip now and then */
let poster: Rider = newRider(), posterT = 2;
function posterRider(dt: number, now: number, surf: (x: number) => number) {
  const r = poster, x = W * (W < 640 ? .6 : .73), sy = surf(x) - 4;
  posterT -= dt;
  if (r.air) { r.vy += 1500 * dt; r.y += r.vy * dt; r.spin += (r.spinT - r.spin) * Math.min(1, dt * 5); if (r.y > sy && r.vy > 0) { r.air = false; r.spin = 0; r.landT = .25; puff(x, sy, 16, '#fffdf8'); } }
  else {
    r.y += (sy - r.y) * Math.min(1, dt * 14); r.landT -= dt; r.ang += (clamp(Math.atan2(surf(x + 24) - surf(x - 24), 48), -.6, .6) - .06 - r.ang) * Math.min(1, dt * 9);
    if (posterT < 0 && !calmMotion) { r.air = true; r.vy = -760; r.spin = 0; r.spinT = -TAU; posterT = rnd(2.6, 4); }
    if (dt && !calmMotion && Math.random() < .6) parts.push({ x: x - 50, y: r.y, vx: rnd(-320, -90), vy: rnd(-200, -40), life: rnd(.3, .6), c: '#fffdf8', s: rnd(5, 11) });
  }
  blendPose(r.pose, r.air ? 'grab' : r.landT > 0 ? 'crouch' : 'ride', Math.min(1, dt * 12));
  drawRider(ctx, x, r.y, r.ang + r.spin, r.pose, { outfit: 'snow', scale: clamp(Math.min(W / 270, H / 240), 2, 3.4), now });
}

/* ---------- Loop ---------- */
let last = performance.now();
function collide() {
  if (!gate || gate.done || lp?.phase === 'ride') return;
  const by = rider.y - BODY_Y, rx = PX();
  for (const t of gate.tags) {
    const cy = MID - t.h;
    const dx = Math.max(Math.abs(rx - t.x) - t.w / 2, 0), dy = Math.max(Math.abs(by - cy) - TAG_H / 2, 0);
    const reach = BODY_R + (t.right ? 6 : -5);      // generous on the right one, forgiving on the wrong ones
    if (dx * dx + dy * dy < reach * reach) { hitTag(t); return; }
    if (!t.right && !t.past && t.x + t.w / 2 < rx - BODY_R) t.past = true;
    if (!t.right && !t.past && dx === 0 && dy < BODY_R + 14) { t.past = true; addStyle(5); float('Close one +5'); }
  }
  const right = gate.tags.find((t) => t.right)!;
  if (right.x + right.w / 2 < RX - BODY_R - 4) { gate.done = true; bad(gate.kind, null); }
}
function loop(now: number) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  const run = state !== 'paused';
  if (run) advance(dt * speed());
  if (state === 'play') {
    stepLoop(dt); stepProps(dt);
    S.groove({ calm: !(cur?.unstable && (phase === 'story' || phase === 'rx')) && !(phase === 'gap' && worsening) });
    if (gate) { for (const t of gate.tags) { t.x -= PXS * ZOOM * speed() * dt; if (t.hitT != null) t.hitT += dt; } collide(); if (gate.tags.every((t) => t.x < -t.w)) gate = null; }
    phaseT -= dt;
    if (phaseT <= 0) {
      if (phase === 'read') { phase = 'dx'; spawnGate('dx'); }
      else if (phase === 'story') { phase = 'rx'; spawnGate('rx', rail ? rail.x1 + 120 : 0); }
      else if (phase === 'gap') { if (lives <= 0) gameOver(); else nextPatient(); }
    }
    if (celeb > 0) { celeb -= dt; }
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
  }
  draw(run ? dt : 0, now);
  requestAnimationFrame(loop);
}

/* ---------- Study cards ---------- */
let sheetPaused = false;
const sheet = setupSheet({
  closeLabel: 'Close card',
  onOpen: () => { if (state === 'play') { state = 'paused'; sheetPaused = true; } },
  onClose: () => { if (sheetPaused) state = 'play'; sheetPaused = false; },
});

/* ---------- Sound ---------- */
const S = createSound({ muted: store.get('mute', false), music, groove: {
  bpm: 122, lead: 'square',
  chords: [[40, 59, 64, 67, 71], [36, 60, 64, 67, 72], [43, 59, 62, 67, 74], [38, 57, 62, 66, 69]],
  pattern: [0, -1, 1, 2, -1, 3, -1, 2, 4, -1, 3, 2, -1, 1, 2, -1, 0, -1, 1, 2, -1, 3, 5, -1, 4, 3, -1, 2, 1, -1, 2, 3],
} });
const { tone, noise } = S;
const beep = () => tone(880, 0, .07, { vol: .03 });
const boing = (m: number) => { tone(300, 0, .16, { to: 600 + m * 160, vol: .05, type: 'triangle' }); noise(0, .1, { f: 1800, to: 3600, vol: .06 }); };
const thud = () => { tone(80, 0, .12, { to: 45, vol: .14 }); noise(0, .16, { type: 'lowpass', f: 1500, to: 300, vol: .16 }); };
const clank = () => { tone(1240, 0, .09, { type: 'square', vol: .025, wet: true }); tone(1870, 0, .14, { vol: .04, wet: true }); };
const scrape = () => noise(0, .09, { f: rnd(2400, 4200), q: 5, vol: .07 });
const ping = (n: number) => tone(1175 * 2 ** ([0, 2, 4, 7, 9, 12, 14][n % 7] / 12), 0, .14, { type: 'triangle', vol: .06, wet: true, rel: .1 });
const oneUp = () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .08, .22, { type: 'triangle', vol: .07, wet: true }));
const chime = (s: number) => [1047, 1319, 1568].concat(s % 3 === 0 ? [2093] : []).forEach((f, i) => tone(f * 2 ** (Math.min(s - 1, 7) / 12), i * .07, .3, { vol: .06, wet: true, rel: .22 }));
const buzz = () => { tone(150, 0, .3, { type: 'triangle', vol: .16, to: 80, rel: .15 }); noise(0, .2, { type: 'lowpass', f: 700, vol: .2 }); };
const whee = () => { tone(330, .1, .6, { to: 1320, vol: .04, wet: true, at: .05, rel: .25 }); [1568, 1760, 2093, 2349, 2637, 3136].forEach((f, i) => tone(f, .35 + i * .07, .22, { vol: .035, wet: true, type: 'triangle' })); };
const flatline = () => tone(988, 0, 1.2, { vol: .05, rel: .3 });
const startJingle = () => { tone(660, 0, .12, { type: 'triangle', vol: .06 }); tone(990, .13, .2, { type: 'triangle', vol: .06, wet: true }); };
const labels = () => { $('bMute').textContent = 'Sound: ' + (S.muted ? 'off' : 'on'); $('bMusic').textContent = 'Music: ' + (music ? 'on' : 'off'); };
function toggleMute() { S.setMuted(!S.muted); store.set('mute', S.muted); labels(); }

/* ---------- Input ---------- */
screen.addEventListener('pointerdown', (e) => {
  if ((e.target as HTMLElement).closest('button,a,.ov')) return;
  if (state === 'play') { e.preventDefault(); holding = true; tap(); }
});
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { holding = false; });
addEventListener('blur', () => { holding = false; if (state === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
screen.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('keydown', (e) => {
  const k = e.key;
  if (sheet.isOpen()) { if (k === 'Escape') sheet.close(); return; }
  if (state !== 'play' && (k === ' ' || k === 'Enter') && (e.target as HTMLElement).closest('button,a')) return;   // let the focused control act
  if (k === ' ') {
    e.preventDefault();
    if (state === 'play') { if (!e.repeat) { holding = true; tap(); } }
    else if (state === 'menu' || state === 'over') start();
    return;
  }
  if (k === 'Enter' && (state === 'menu' || state === 'over')) { e.preventDefault(); start(); return; }
  if (k === 'p' || k === 'P' || k === 'Escape') { pause(); return; }
  if (k === 'm' || k === 'M') toggleMute();
});
document.addEventListener('keyup', (e) => { if (e.key === ' ') holding = false; });
$('bStart').addEventListener('click', start);
$('bPause').addEventListener('click', pause);
$('bResume').addEventListener('click', pause);
$('bMute').addEventListener('click', toggleMute);
$('bMusic').addEventListener('click', () => { music = !music; S.setMusic(music); store.set('music', music); labels(); });
$('ovOver').addEventListener('click', (e) => { const id = (e.target as HTMLElement).id; if (id === 'bAgain') start(); else if (id === 'bTitle') showMenu(); });

/* ---------- Boot ---------- */
labels(); drawLives(); showMenu();
for (let t = 0; t < Math.max(W / (PXS * ZOOM), MINI_S) + 1; t += .05) advance(.05);     // start with a full strip on the title screen
requestAnimationFrame((t) => { last = t; loop(t); });

// Read-only peek for automated play tests (tests drive the game with real key presses).
(window as unknown as { __ss: unknown }).__ss = { get gate() { return gate; }, get rider() { return rider; }, get state() { return state; }, get score() { return score; }, get lives() { return lives; }, get phase() { return phase; }, get MID() { return MID; }, get RX() { return RX; }, get lp() { return lp; }, get rail() { return rail; }, get cur() { return cur; }, get hearts() { return hearts; }, get style() { return style; }, get streak() { return streak; } };
