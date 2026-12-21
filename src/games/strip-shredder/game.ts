// Strip Shredder. The screen is one ECG strip and you surf it on a snowboard.
// Diagnosis tags float in: hit the right rhythm, dodge the wrong ones. Then the patient's story
// and drug tags: hit the right drug and the strip converts to the next patient.
// Medical content: tags in src/data/strip-shredder/, patients and drugs in src/data/sinus-surfer/.
import '../../shared';
import './style.css';
import { RHYTHMS, TAU, rnd, beatY, drawRhythmStrip, type Beat, type Rhythm, type StripRhythm } from '../../shared/ecg';
import { clonePose, blendPose, drawRider, type Pose, type PoseName } from '../../shared/rider';
import { PATIENTS, type Patient } from '../../data/sinus-surfer/patients';
import { DRUGS, DRUG_GROUPS, type DrugId } from '../../data/sinus-surfer/drugs';
import { RHYTHM_CARDS, RHYTHM_ALIAS, type CardRhythm } from '../../data/sinus-surfer/rhythms';
import { DX } from '../../data/strip-shredder/diagnoses';
import { CONSEQUENCES } from '../../data/strip-shredder/consequences';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const cv = $<HTMLCanvasElement>('cv'), ctx = cv.getContext('2d')!;
const screen = $('screen');
const store = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem('ss-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k: string, v: unknown) { try { localStorage.setItem('ss-' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const cardOf = (r: string): CardRhythm => ((RHYTHM_ALIAS as Record<string, string>)[r] || r) as CardRhythm;
const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- Tuning ---------- */
const FS = 250, PXS = 140;          // samples per second; 140 px/s = 25 mm/s at 5.6 px per mm
const ZOOM = 1.9;                   // the surf strip is zoomed in (longer beats, bigger waves); the mini monitor stays true scale
const GRAV = 1900, RISE_G = 950, JUMP = 560, FLAP = 440, FLOAT_G = 380, HANG_MAX = 1.5;
const TAG_H = 30, BODY_R = 14;
const UNLOCK = [0, 8, 20];          // score needed for tier 1, 2, 3

/* ---------- State ---------- */
type State = 'menu' | 'play' | 'paused' | 'over';
type Phase = 'read' | 'dx' | 'story' | 'rx' | 'gap';
interface Tag { label: string; key: string; right: boolean; x: number; h: number; w: number; hit?: 0 | 1 | -1 }
interface Gate { kind: 'dx' | 'rx'; tags: Tag[]; born: number; done?: boolean }
interface Note { good: boolean; html: string }

let state: State = 'menu', phase: Phase = 'gap', phaseT = 0;
let score = 0, lives = 3, streak = 0, best = store.get('best', 0), mute = store.get('mute', false);
let cur: Patient | null = null, lastId = '', gate: Gate | null = null, notes: Note[] = [];
let celeb = 0, celebMax = 1, mega = false;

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
  mini.x = 10; mini.y = phone ? 56 : 62; mini.w = Math.min(W - 20, 560); mini.h = phone ? 58 : 70;
  MINI_S = mini.w / (PXS * .75);                 // seconds shown on the mini monitor
  TOP = mini.y + mini.h + 70;                    // room for the prompt under the monitor
  MID = Math.round(TOP + (H - TOP) * .7);
  SC = Math.max(70, Math.min(220, (MID - TOP) * .45, (H - MID) * .85));
  RX = Math.round(Math.max(70, Math.min(W * .22, 220)));
  $('prompt').style.top = (mini.y + mini.h + 8) + 'px';
}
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
interface Rider { dx: number; y: number; vy: number; air: boolean; hang: number; airT: number; landT: number; spin: number; spinT: number; ang: number; ramp: number; prevSy: number | null; press: number; pose: Pose; trail: [number, number][] }
const newRider = (): Rider => ({ dx: 0, y: MID, vy: 0, air: false, hang: 0, airT: 0, landT: 0, spin: 0, spinT: 0, ang: 0, ramp: 0, prevSy: null, press: 0, pose: clonePose('ride'), trail: [] });
let rider: Rider = newRider();
let holding = false;
function tap() {
  if (state !== 'play') return;
  const r = rider;
  if (r.air) { r.vy = Math.min(r.vy * .3, 0) - FLAP; r.spinT -= TAU; boing(2); }
  else { r.air = true; r.vy = -JUMP; r.hang = 0; r.airT = 0; r.ramp = 0; boing(1); ripple(PX(), -16); }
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
  if (lp.phase !== 'ride') lp.cx -= PXS * ZOOM * dt;
  lp.age += dt;
  if (lp.phase === 'wait' && lp.cx <= PX()) { lp.phase = 'ride'; lp.th = 0; lp.cx = Math.max(PX(), lp.R + 18); rider.air = false; whee(); }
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

function updateRider(dt: number, surf: (x: number) => number) {
  const r = rider;
  if (rideLoop(dt)) return;
  if (r.dx) { r.dx *= Math.pow(.02, dt); if (Math.abs(r.dx) < .5) r.dx = 0; }
  const sy = surf(PX()) - 3;
  if (r.prevSy == null) r.prevSy = sy;
  let target: PoseName = 'ride', angT = 0;
  if (r.air) {
    const rising = r.vy < 0, fl = holding && !rising && r.hang < HANG_MAX;
    r.airT += dt; if (fl) r.hang += dt;
    r.vy += (holding && rising ? RISE_G : fl ? FLOAT_G : GRAV) * dt;
    if (fl && r.vy > 70) r.vy = 70;
    r.y += r.vy * dt;
    if (r.y < TOP - 10) { r.y = TOP - 10; r.vy = Math.max(r.vy, 0); }
    r.spin += (r.spinT - r.spin) * Math.min(1, dt * 9);
    target = fl ? 'float' : r.airT > .06 ? 'grab' : 'crouch';
    angT = fl ? -.15 : Math.max(-.35, Math.min(.3, r.vy / 1500));
    if (r.y >= sy && r.vy > 0) {
      const hard = Math.min(1, r.vy / 1100);
      r.air = false; r.y = sy; r.landT = .2; r.spin = r.spinT = 0;
      ripple(PX(), 10 + 34 * hard); if (state === 'play') thud();
    }
  } else {
    // Surf the line. A steep climb (a QRS upstroke) followed by the drop flings you into the air.
    const vs = (sy - r.prevSy) / Math.max(dt, 1e-3);
    r.y += (sy - r.y) * Math.min(1, dt * 30);
    if (vs < -260) r.ramp = Math.min(r.ramp, Math.max(-760, vs));
    else if (vs > 60 && r.ramp < -260) { r.air = true; r.vy = r.ramp * .75; r.hang = 0; r.airT = 0; r.ramp = 0; ripple(PX(), -10); }
    else r.ramp *= .9;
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
  setRhythm(cur.rhythm);
  phase = 'read'; phaseT = readTime(); gate = null;
  prompt(isReview ? `<span class="q back">Back again: you missed this one</span>` : `<span class="q">What's the rhythm?</span>`);
}
function spawnGate(kind: 'dx' | 'rx') {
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
  ctx.font = TAG_FONT;
  shuffle(items);
  const room = MID - TOP - TAG_H;                  // highest a tag may sit above the baseline
  let x = W + 30, lastH = -1;
  const tags: Tag[] = items.map((it) => {
    const w = Math.ceil(ctx.measureText(it.label).width) + 26;
    let h = rnd(36, Math.min(room, 300));
    if (lastH >= 0 && Math.abs(h - lastH) < 60) h = Math.min(room, Math.max(36, h + (h > lastH ? 70 : -70)));
    lastH = h; x += w / 2;
    const t = { ...it, x, h, w };
    x += w / 2 + rnd(110, 230);
    return t;
  });
  gate = { kind, tags, born: performance.now() };
}
function prompt(html: string) { $('prompt').innerHTML = html; }
function storyHtml(p: Patient) { return `<span class="dx">✓ ${DX[cardOf(p.rhythm)].short}</span><span class="story${p.unstable ? ' unst' : ''}">${p.story} <b>BP ${p.bp}</b></span>`; }

const rn = (key: string, txt: string) => `<button class="rn" data-rh="${key}">${txt}</button>`;
const dn = (id: string) => `<button class="dn" data-drug="${id}">${DRUGS[id as DrugId].name}</button>`;
let toastT = 0;
const toastHtml = (html: string) => toast(html.replace(/<button[^>]*>/g, '<b>').replace(/<\/button>/g, '</b>'));
function toast(html: string, good = false) { const t = $('toast'); t.innerHTML = html; t.className = 'on' + (good ? ' good' : ''); toastT = good ? 1.6 : 4.2; }

function hitTag(t: Tag) {
  if (!gate || gate.done || !cur) return;
  gate.done = true; t.hit = t.right ? 1 : -1;
  ripple(PX(), t.right ? -26 : 18);
  if (t.right) good(gate.kind); else bad(gate.kind, t);
}
function good(kind: 'dx' | 'rx') {
  if (!cur) return;
  score++; streak++; chime(streak);
  mega = streak % 3 === 0; celeb = celebMax = mega ? 2.8 : 1.5;
  burst(mega);
  if (mega) { spawnLoop(); screen.classList.remove('mega'); void screen.offsetWidth; screen.classList.add('mega'); const c = $('combo'); c.textContent = streak + ' in a row!'; c.classList.add('on'); }
  if (kind === 'dx') {
    phase = 'story'; phaseT = mega ? 2.3 : 1.1; prompt(storyHtml(cur));
  } else {
    notes.push({ good: true, html: `${rn(cardOf(cur.rhythm), DX[cardOf(cur.rhythm)].short)} → ${dn(cur.answer)}${isReview ? ' <small>(got it this time)</small>' : ''}` });
    if (review.some((r) => r.id === cur!.id)) { review = review.filter((r) => r.id !== cur!.id); saveReview(); }
    toast(`Converted with <b>${DRUGS[cur.answer].name}</b>.`, true);
    setRhythm('nsr'); phase = 'gap'; phaseT = 1.6; prompt(`<span class="q">Converted! Next patient…</span>`);
  }
  hud();
}
function bad(kind: 'dx' | 'rx', t: Tag | null) {
  if (!cur) return;
  lives--; streak = 0; buzz();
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
function hud() {
  $('score').textContent = String(score);
  $('lives').textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives));
}

function start() {
  ensureAudio();
  score = 0; lives = 3; streak = 0; notes = []; cur = null; lastId = ''; gate = null; celeb = 0; seenCount = 0; isReview = false;
  review = store.get<string[]>('review', []).filter((id) => PATIENTS.some((p) => p.id === id)).map((id, i) => ({ id, due: 2 + i * 2 }));
  rider = newRider(); ripples = []; lp = null;
  ['ovMenu', 'ovOver', 'ovPause'].forEach((o) => $(o).classList.remove('on'));
  $('toast').className = ''; screen.classList.remove('mega');
  state = 'play'; hud();
  setRhythm('nsr'); phase = 'gap'; phaseT = 1.2; prompt(`<span class="q">First patient incoming…</span>`);
  startJingle();
}
function gameOver() {
  state = 'over'; flatline(); setRhythm('asys'); prompt(''); gate = null;
  const isBest = score > best; if (isBest) { best = score; store.set('best', best); }
  $('best').textContent = 'Best: ' + best;
  const misses = notes.filter((n) => !n.good), saves = notes.filter((n) => n.good);
  $('ovOver').innerHTML = `<div class="box"><h2>Flatline</h2>
    <div class="big">${score}</div><p>${isBest ? 'New best!' : 'Best: ' + best} · ${saves.length} patient${saves.length === 1 ? '' : 's'} converted</p>
    ${misses.length ? `<h3>Review your misses</h3><ul class="notes">${misses.map((n) => `<li>${n.html}</li>`).join('')}</ul>` : ''}
    ${saves.length ? `<h3>Saves</h3><ul class="notes">${saves.map((n) => `<li class="good">${n.html}</li>`).join('')}</ul>` : ''}
    ${review.length ? `<p style="margin-top:10px"><b>${review.length}</b> missed patient${review.length === 1 ? '' : 's'} will come back early next game.</p>` : ''}
    <p style="color:var(--dim);font-size:14px;margin-top:10px">Tap a bold rhythm or drug for its card.</p>
    <div class="row"><button class="btn go" id="bAgain">Play again (Space)</button></div></div>`;
  $('ovOver').classList.add('on'); $('ovOver').scrollTop = 0;
}
function pause() {
  if (state === 'play') { state = 'paused'; $('ovPause').classList.add('on'); holding = false; }
  else if (state === 'paused') { state = 'play'; $('ovPause').classList.remove('on'); }
}

/* ---------- Drawing ---------- */
const TAG_FONT = '700 17px "Barlow Condensed", sans-serif';
let parts: { x: number; y: number; vx: number; vy: number; life: number; c: string; s: number }[] = [];
function burst(big: boolean) {
  const y = rider.y - 14;
  for (let k = 0; k < (big ? 90 : 30); k++) {
    const a = Math.random() * TAU, v = rnd(60, big ? 380 : 240);
    parts.push({ x: PX() + 10, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: rnd(.5, 1), c: big ? `hsl(${Math.random() * 360 | 0},90%,50%)` : Math.random() < .6 ? '#1f7a4a' : '#1d1a18', s: rnd(3, big ? 8 : 6) });
  }
}
function roundRect(x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawGate(g: Gate, now: number) {
  ctx.font = TAG_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const t of g.tags) {
    if (t.x < -t.w || t.x > W + t.w) continue;
    const cy = MID - t.h, x = t.x - t.w / 2, bob = t.hit ? 0 : Math.sin(now * .004 + t.x * .02) * 3;
    ctx.globalAlpha = g.done && !t.hit ? .25 : 1;
    ctx.save(); ctx.translate(t.x, cy + bob); const s = t.hit ? 1.12 : 1; ctx.scale(s, s); ctx.translate(-t.x, -cy);
    roundRect(x, cy - TAG_H / 2, t.w, TAG_H, 8);
    ctx.fillStyle = t.hit === 1 ? '#1f7a4a' : t.hit === -1 ? '#c41e2c' : 'rgba(255,253,248,.94)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = t.hit ? '#fffdf8' : g.kind === 'dx' ? '#1d1a18' : '#c41e2c'; ctx.stroke();
    if (!t.hit) { ctx.fillStyle = g.kind === 'dx' ? '#1d1a18' : '#c41e2c'; ctx.fillRect(x + 6, cy - 5, 4, 10); }
    ctx.fillStyle = t.hit ? '#fffdf8' : '#1d1a18'; ctx.fillText(t.label, t.x + (t.hit ? 0 : 4), cy + 1);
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
  roundRect(x, y, w, h, 8); ctx.fillStyle = 'rgba(255,253,248,.95)'; ctx.fill(); ctx.clip();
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
  ctx.strokeStyle = '#1d1a18'; ctx.lineWidth = 1.4; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.fillStyle = '#c41e2c'; ctx.font = '600 11px Barlow, sans-serif'; ctx.fillText((rhythm.lead || 'II') + ' · 25 mm/s', x + 6, y + 13);
  ctx.restore();
  ctx.strokeStyle = '#e6d2c8'; ctx.lineWidth = 1; roundRect(x + .5, y + .5, w - 1, h - 1, 8); ctx.stroke();
}
function draw(dt: number, now: number) {
  const st = STEP(), bx = PXS * ZOOM / 25;
  ctx.fillStyle = '#fbf6ec'; ctx.fillRect(0, 0, W, H);
  const off = (simT * PXS * ZOOM) % (bx * 5);
  const grid = (step: number, col: string, lw: number) => {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
    for (let x = -(off % step); x < W; x += step) { const X = Math.round(x) + .5; ctx.moveTo(X, 0); ctx.lineTo(X, H); }
    for (let y = MID % step; y < H; y += step) { ctx.moveTo(0, Math.round(y) + .5); ctx.lineTo(W, Math.round(y) + .5); }
    ctx.stroke();
  };
  grid(bx, '#f4dbd5', 1); grid(bx * 5, '#e8aba4', 1.2);

  const n = buf.length, x0 = W - n * st;
  for (const r of ripples) r.age += dt;
  ripples = ripples.filter((r) => r.age < 2.2);
  const surf = rideLine();
  // the trace (with the ripples the board makes)
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const yAt = (q: number) => MID - buf[q] * SC + rippleAt(total - n + q);
  const k0 = Math.max(0, Math.floor(-x0 / st) - 2);
  ctx.beginPath(); for (let k = k0; k < n; k++) { const x = x0 + k * st; k === k0 ? ctx.moveTo(x, yAt(k)) : ctx.lineTo(x, yAt(k)); }
  ctx.strokeStyle = 'rgba(29,26,24,.14)'; ctx.lineWidth = 7; ctx.stroke();
  if (celeb > 0) {
    const a = Math.min(1, celeb / .6, (celebMax - celeb) / .3), amp = mega ? 18 : 8, seg = 5;
    ctx.lineWidth = mega ? 4.2 : 3.2;
    for (let k = k0; k < n - 1; k += seg) {
      ctx.beginPath();
      for (let q = k; q <= Math.min(n - 1, k + seg); q++) { const x = x0 + q * st, y = yAt(q) + Math.sin(x * .03 + now * .012) * amp * a; q === k ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.strokeStyle = `hsl(${((x0 + k * st) * .6 - now * .45) % 360 + 360},88%,46%)`; ctx.stroke();
    }
  } else {
    ctx.beginPath(); for (let k = k0; k < n; k++) { const x = x0 + k * st; k === k0 ? ctx.moveTo(x, yAt(k)) : ctx.lineTo(x, yAt(k)); }
    ctx.strokeStyle = '#1d1a18'; ctx.lineWidth = 2.6; ctx.stroke();
  }
  if (n) { const y = yAt(n - 1); ctx.fillStyle = 'rgba(196,30,44,.18)'; ctx.beginPath(); ctx.arc(W - 3, y, 9, 0, TAU); ctx.fill(); ctx.fillStyle = '#c41e2c'; ctx.beginPath(); ctx.arc(W - 3, y, 3.6, 0, TAU); ctx.fill(); }

  if (gate) drawGate(gate, now);

  if (state !== 'menu') {
    updateRider(state === 'play' ? dt : 0, surf);
    const r = rider;
    r.trail.forEach(([tx, ty], i) => { ctx.globalAlpha = i / r.trail.length * .7; ctx.fillStyle = `hsl(${(i * 22 + now * .5) % 360},90%,55%)`; ctx.beginPath(); ctx.arc(tx - (r.trail.length - i) * 5, ty, 2 + i / 4, 0, TAU); ctx.fill(); });
    ctx.globalAlpha = 1;
    drawLoop(now, surf);
    drawRider(ctx, PX(), r.y, r.ang + r.spin, r.pose, r.air && holding && r.vy >= 0 && r.hang < HANG_MAX);
  }
  for (const q of parts) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 380 * dt; ctx.globalAlpha = Math.max(0, Math.min(1, q.life * 1.5)); ctx.fillStyle = q.c; ctx.fillRect(q.x - q.s / 2, q.y - q.s / 6, q.s, q.s / 3); ctx.fillRect(q.x - q.s / 6, q.y - q.s / 2, q.s / 3, q.s); }
  ctx.globalAlpha = 1; parts = parts.filter((q) => q.life > 0);
  drawMini();
}

/* ---------- Loop ---------- */
let last = performance.now();
function collide() {
  if (!gate || gate.done || lp?.phase === 'ride') return;
  const by = rider.y - BODY_R, rx = PX();
  for (const t of gate.tags) {
    const cy = MID - t.h;
    const dx = Math.max(Math.abs(rx - t.x) - t.w / 2, 0), dy = Math.max(Math.abs(by - cy) - TAG_H / 2, 0);
    if (dx * dx + dy * dy < BODY_R * BODY_R) { hitTag(t); return; }
  }
  const right = gate.tags.find((t) => t.right)!;
  if (right.x + right.w / 2 < RX - BODY_R - 4) { gate.done = true; bad(gate.kind, null); }
}
function loop(now: number) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  const run = state !== 'paused';
  if (run) advance(dt);
  if (state === 'play') {
    stepLoop(dt);
    if (gate) { for (const t of gate.tags) t.x -= PXS * ZOOM * dt; collide(); if (gate.tags.every((t) => t.x < -t.w)) gate = null; }
    phaseT -= dt;
    if (phaseT <= 0) {
      if (phase === 'read') { phase = 'dx'; spawnGate('dx'); }
      else if (phase === 'story') { phase = 'rx'; spawnGate('rx'); }
      else if (phase === 'gap') { if (lives <= 0) gameOver(); else nextPatient(); }
    }
    if (celeb > 0) { celeb -= dt; if (celeb <= 0) { screen.classList.remove('mega'); $('combo').classList.remove('on'); } }
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
  }
  draw(run ? dt : 0, now);
  requestAnimationFrame(loop);
}

/* ---------- Cards (bottom sheet) ---------- */
let sheetPaused = false;
function openSheet(color: string) {
  (document.querySelector('#sheet .sc') as HTMLElement).style.setProperty('--c', color);
  if (state === 'play') { state = 'paused'; sheetPaused = true; }
  $('sheet').hidden = false; (document.querySelector('#sheet .sc') as HTMLElement).scrollTop = 0;
  $('shClose').focus({ preventScroll: true });
}
function closeSheet() { $('sheet').hidden = true; if (sheetPaused && state === 'paused') state = 'play'; sheetPaused = false; }
function openRhythm(key: string) {
  const ck = cardOf(key), c = RHYTHM_CARDS[ck]; if (!c) return;
  const list = (h: string, a?: string[]) => (a?.length ? `<h4>${h}</h4><ul>${a.map((t) => `<li>${t}</li>`).join('')}</ul>` : '');
  const pts = PATIENTS.filter((p) => cardOf(p.rhythm) === ck);
  $('shBody').innerHTML = `<h2 id="shT">${c.title}</h2><div class="cls">${c.tagline}</div>
    <canvas class="rstrip" role="img" aria-label="${c.title} strip"></canvas>
    ${list('On the strip', c.ecg)}${list('Causes and links', c.causes)}${list('Step 1', c.step1)}${list('Step 2 CK', c.step2)}
    ${pts.length ? `<h4>Patients in the game</h4><ul>${pts.map((p) => `<li>${p.name}: ${dn(p.answer)}</li>`).join('')}</ul>` : ''}
    ${c.flag ? `<p class="flagp">Check: ${c.flag}</p>` : ''}`;
  openSheet('#1d1a18');
  drawRhythmStrip($('shBody').querySelector('.rstrip') as HTMLCanvasElement, key in RHYTHMS ? key : ck);
}
function openDrug(id: string) {
  const d = DRUGS[id as DrugId]; if (!d) return;
  const gp = DRUG_GROUPS[d.group];
  const uses = [...new Set(PATIENTS.filter((p) => p.answer === id).map((p) => p.name))];
  const avoid = [...new Map(PATIENTS.filter((p) => p.traps[id as DrugId]).map((p) => [p.name, p.traps[id as DrugId]!])).entries()];
  $('shBody').innerHTML = `<h2 id="shT">${d.name}</h2><div class="cls">${gp.title}</div>
    <h4>How it works</h4><p>${d.moa}</p><h4>Watch for</h4><p>${d.notes}</p>
    ${uses.length ? `<h4>Use it for</h4><ul>${uses.map((u) => `<li>${u}</li>`).join('')}</ul>` : ''}
    ${avoid.length ? `<h4>Wrong choice for</h4><ul>${avoid.map(([n, t]) => `<li><b>${n}:</b> ${t}</li>`).join('')}</ul>` : ''}`;
  openSheet(gp.color);
}
document.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest('.rn,.dn') as HTMLElement | null;
  if (!el) return;
  e.stopPropagation();
  if (el.dataset.rh) openRhythm(el.dataset.rh); else if (el.dataset.drug) openDrug(el.dataset.drug);
}, true);
$('shClose').addEventListener('click', closeSheet);
$('sheetBg').addEventListener('click', closeSheet);

/* ---------- Sound (synthesized with Web Audio) ---------- */
let ac: AudioContext | null = null;
function ensureAudio() { if (!ac) { try { ac = new AudioContext(); } catch { ac = null; } } if (ac?.state === 'suspended') ac.resume(); }
function tone(f: number, t0: number, dur: number, o: { type?: OscillatorType; vol?: number; to?: number } = {}) {
  if (mute || !ac) return;
  const t = ac.currentTime + t0, os = ac.createOscillator(), gn = ac.createGain();
  os.type = o.type || 'sine'; os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(o.vol ?? .05, t + .01); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
  os.connect(gn).connect(ac.destination); os.start(t); os.stop(t + dur + .02);
}
const beep = () => tone(880, 0, .07, { vol: .035 });
const boing = (m: number) => tone(300, 0, .16, { to: 600 + m * 160, vol: .05, type: 'triangle' });
const thud = () => tone(80, 0, .12, { to: 45, vol: .12 });
const chime = (s: number) => [1047, 1319, 1568].concat(s % 3 === 0 ? [2093] : []).forEach((f, i) => tone(f, i * .07, .28, { vol: .06 }));
const buzz = () => { tone(150, 0, .32, { type: 'sawtooth', vol: .05, to: 90 }); tone(156, 0, .32, { type: 'square', vol: .02, to: 92 }); };
const whee = () => tone(330, .1, .6, { to: 1320, vol: .04 });
const flatline = () => tone(988, 0, 1.2, { vol: .06 });
const startJingle = () => { tone(660, 0, .12, { type: 'triangle', vol: .06 }); tone(990, .13, .2, { type: 'triangle', vol: .06 }); };
function toggleMute() { mute = !mute; store.set('mute', mute); $('bMute').classList.toggle('off', mute); }

/* ---------- Input ---------- */
screen.addEventListener('pointerdown', (e) => {
  if ((e.target as HTMLElement).closest('button,.ov')) return;
  if (state === 'play') { e.preventDefault(); holding = true; tap(); }
});
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { holding = false; });
addEventListener('blur', () => { holding = false; if (state === 'play') pause(); });
screen.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('keydown', (e) => {
  const k = e.key;
  if (!$('sheet').hidden) { if (k === 'Escape') closeSheet(); return; }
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
$('ovOver').addEventListener('click', (e) => { if ((e.target as HTMLElement).id === 'bAgain') start(); });

/* ---------- Boot ---------- */
$('best').textContent = 'Best: ' + best;
$('bMute').classList.toggle('off', mute);
resize(); setRhythm('nsr'); hud();
requestAnimationFrame((t) => { last = t; loop(t); });

// Read-only peek for automated play tests (tests drive the game with real key presses).
(window as unknown as { __ss: unknown }).__ss = { get gate() { return gate; }, get rider() { return rider; }, get state() { return state; }, get score() { return score; }, get lives() { return lives; }, get phase() { return phase; }, get MID() { return MID; }, get RX() { return RX; }, get lp() { return lp; } };
