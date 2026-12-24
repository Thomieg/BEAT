// Vasci-Taxi (folder and ids keep the old vasc-taxi / vt- names): drive a red blood cell taxi around a 3D map of the major arteries.
// Every vessel is a tube you can drive all the way around (the camera rolls with you). Branches leave
// through the wall where they really leave (celiac and SMA out the roof of the abdominal aorta, renals out
// the sides); steer over a mouth to take it. Each fare is an organ: drive to its capillary bed, drop the O2,
// and the taxi turns around for the next fare. No wrong answers, only longer drives against the clock.
import '../../shared';
import './style.css';
import * as THREE from 'three';
import { ARTERIES, ARTERY_ROOT, RADIUS, SCALE, type Artery } from '../../data/vasc-taxi/arteries';
import { ORGANS, TIER_AT } from '../../data/vasc-taxi/organs';
import { CHAMBERS } from '../../data/vasc-taxi/veins';
import { DRIFT_YELLS, CUT_IN_YELLS } from '../../data/vasc-taxi/yells';
import { A, V, O, type Ref, reach, endKids, sideKids, leavesOf, pathTo, supplyPath, drainPath, veinName, arteryName, arteryFact } from './route';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const smooth = (t: number) => t * t * (3 - 2 * t);
const wrapA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- settings and storage (prefix vt-) ----------
const store = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem('vt-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k: string, v: unknown) { try { localStorage.setItem('vt-' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
type Gps = 'always' | 'miss' | 'off';
let gps: Gps = store.get<Gps>('gps', 'miss');
let muted = store.get('muted', false);
let best = store.get('best', 0);

// ---------- sound (synthesized) ----------
let ac: AudioContext | null = null;
const audio = () => { if (!ac) { try { ac = new AudioContext(); } catch { ac = null; } } if (ac?.state === 'suspended') ac.resume(); return ac; };
function tone(f: number, dur = 0.12, type: OscillatorType = 'sine', vol = 0.12, to?: number, delay = 0) {
  if (muted) return;
  const c = audio(); if (!c) return;
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur = 0.25, vol = 0.12, hp = 600) {
  if (muted) return;
  const c = audio(); if (!c) return;
  const b = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol; s.buffer = b;
  s.connect(f).connect(g).connect(c.destination); s.start();
}
const sfx = {
  turn: () => { tone(660, 0.06, 'triangle', 0.07); tone(990, 0.08, 'triangle', 0.05, undefined, 0.05); noise(0.2, 0.04, 1500); },
  wrong: () => { tone(220, 0.25, 'sawtooth', 0.07, 140); },
  cash: () => { tone(1568, 0.08, 'square', 0.05); tone(2093, 0.18, 'square', 0.05, undefined, 0.08); noise(0.12, 0.05, 3000); },
  whoosh: () => noise(0.4, 0.06, 900),
  whee: () => { tone(500, 0.5, 'sine', 0.1, 1400); tone(700, 0.5, 'triangle', 0.05, 1800, 0.05); },
  skid: () => noise(0.35, 0.05, 2500),
  uturn: () => { tone(300, 0.25, 'triangle', 0.06, 600); noise(0.3, 0.05, 1800); },
  tick: () => tone(1200, 0.04, 'square', 0.04),
  refuel: () => { for (let i = 0; i < 5; i++) tone(600 + i * 120, 0.08, 'sine', 0.05, undefined, i * 0.05); },
  charge: (lvl: number) => { tone(lvl > 1 ? 1320 : 990, 0.07, 'square', 0.04); tone(lvl > 1 ? 1760 : 1320, 0.09, 'square', 0.035, undefined, 0.06); },
  dboost: (lvl: number) => { noise(0.45, 0.07, 700); tone(260, 0.4, 'sawtooth', 0.05, lvl > 1 ? 900 : 640); },
  yell: () => { const f = 700 + Math.random() * 500; tone(f, 0.07, 'square', 0.035, f * 1.4); tone(f * 1.2, 0.09, 'square', 0.03, f * 0.8, 0.08); },
};
let eng: { o: OscillatorNode; o2: OscillatorNode; g: GainNode } | null = null;
function engine(rev: number, gas: number) {
  if (muted || !running || paused) { if (eng) eng.g.gain.value = 0; return; }
  const c = ac; if (!c) return;
  if (!eng) {
    const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0;
    o.connect(f); o2.connect(f); f.connect(g).connect(c.destination); o.start(); o2.start();
    eng = { o, o2, g };
  }
  eng.o.frequency.value = 45 + rev * 70; eng.o2.frequency.value = 22 + rev * 36;
  eng.g.gain.value = 0.018 + gas * 0.014;
}

// ---------- three.js setup ----------
const stage = $('stage');
const canvas = $<HTMLCanvasElement>('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const fogColor = new THREE.Color('#2a060c');
scene.background = fogColor;
scene.fog = new THREE.Fog(fogColor, 45, 230);
const camera = new THREE.PerspectiveCamera(66, 1, 0.1, 800);
scene.add(new THREE.HemisphereLight(0xffd9d0, 0x3a0a10, 1.5));
const headlight = new THREE.PointLight(0xfff1d6, 60, 70, 1.4); scene.add(headlight);
const fill = new THREE.PointLight(0xffb0a0, 25, 50, 1.6); scene.add(fill);

function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 0.9 ? 80 : 66;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
// Endothelium: elongated cells lining the vessel, in grays so the material color tints it.
const wallTex = canvasTex(256, 256, (g) => {
  g.fillStyle = '#d8d0d0'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, rx = 9 + Math.random() * 9, ry = 20 + Math.random() * 16;
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
      g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, 0, 0, Math.PI * 2);
      g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.3})`; g.fill();
      g.lineWidth = 2.2; g.strokeStyle = 'rgba(70,30,40,.35)'; g.stroke();
      g.beginPath(); g.ellipse(x + dx, y + dy, 3, 5, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(90,40,60,.45)'; g.fill();
    }
  }
}, true);
// A light stripe along the floor line of each vessel helps you feel which way is "down" the tube.
const stripeMat = new THREE.MeshBasicMaterial({ color: '#ffe9c7', transparent: true, opacity: 0.5 });

// Wall material with holes cut where branches leave (capsules around each branch's first stretch),
// and with the part of a branch that would poke inside its parent cut away.
const MAXH = 24;
function wallMaterial(color: string) {
  const m = new THREE.MeshStandardMaterial({ map: wallTex, color, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide });
  const u = {
    uHA: { value: Array.from({ length: MAXH }, () => new THREE.Vector4()) },
    uHB: { value: Array.from({ length: MAXH }, () => new THREE.Vector3()) },
    uNH: { value: 0 },
    uCA: { value: new THREE.Vector4() }, uCB: { value: new THREE.Vector3() }, uCut: { value: 0 },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP;
uniform vec4 uHA[${MAXH}]; uniform vec3 uHB[${MAXH}]; uniform int uNH; uniform vec4 uCA; uniform vec3 uCB; uniform int uCut;
float segD(vec3 p, vec3 a, vec3 b) { vec3 ab = b - a; float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0); return length(p - a - ab * t); }`)
      .replace('void main() {', `void main() {
  for (int i = 0; i < ${MAXH}; i++) { if (i >= uNH) break; if (segD(vWP, uHA[i].xyz, uHB[i]) < uHA[i].w) discard; }
  if (uCut == 1 && segD(vWP, uCA.xyz, uCB) < uCA.w * 0.985) discard;`);
  };
  m.customProgramCacheKey = () => 'vt-wall';
  return { m, u };
}

// ---------- the map: sampled vessels ----------
const DS = 1.5;
const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), tv3 = new THREE.Vector3();
interface Mouth {
  kid: Vessel; s: number; th: number; cap: number; end: boolean;
  H: THREE.Vector3; ks: number; rim: THREE.Mesh; straight: boolean;
}
interface Vessel {
  a: Artery; id: string; R: number; parent: Vessel | null; taper: number; R0: number; fs: number;
  n: number; L: number; P: Float32Array; T: Float32Array; U: Float32Array; X: Float32Array;
  mouths: Mouth[]; ends: Mouth[]; cont: Vessel | null; leaf: boolean;
  enterS: number; attachS: number;
  exit: { s: number; th: number; dir: number | 0 } | null;
  zones: { s: number; id: string }[];
  mat: ReturnType<typeof wallMaterial>; group: THREE.Group; gate?: THREE.Mesh;
}
const VES = new Map<string, Vessel>();
const world = new THREE.Group(); scene.add(world);
const ANT = new THREE.Vector3(0, 0, 1), SUP = new THREE.Vector3(0, 1, 0);

const vget = (arr: Float32Array, i: number, out: THREE.Vector3) => out.set(arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]);
interface Frame { P: THREE.Vector3; T: THREE.Vector3; U: THREE.Vector3; X: THREE.Vector3; R: number }
const mkFrame = (): Frame => ({ P: new THREE.Vector3(), T: new THREE.Vector3(), U: new THREE.Vector3(), X: new THREE.Vector3(), R: 1 });
const fa = mkFrame(), fb = mkFrame();
function radAt(v: Vessel, s: number) { return v.taper > 0 ? v.R0 + (v.R - v.R0) * smooth(clamp((s - v.fs) / v.taper, 0, 1)) : v.R; }
/** Position and axes of a vessel at arc length s (T = downstream, U = "up", X = right). */
function frameAt(v: Vessel, s: number, out: Frame) {
  const f = clamp(s / DS, 0, v.n - 1.0001), i = Math.floor(f), t = f - i;
  vget(v.P, i, out.P).lerp(vget(v.P, i + 1, tv), t);
  vget(v.T, i, out.T).lerp(vget(v.T, i + 1, tv), t).normalize();
  vget(v.U, i, out.U).lerp(vget(v.U, i + 1, tv), t).normalize();
  out.X.crossVectors(out.T, out.U).normalize();
  out.R = radAt(v, s);
  return out;
}
/** Direction from the axis to the wall at angle th (0 = floor, +π/2 = right wall, π = ceiling). */
const wallDir = (f: Frame, th: number, out: THREE.Vector3) => out.copy(f.X).multiplyScalar(Math.sin(th)).addScaledVector(f.U, -Math.cos(th));
const thetaOf = (f: Frame, w: THREE.Vector3) => Math.atan2(w.dot(f.X), -w.dot(f.U));
function nearestS(v: Vessel, p: THREE.Vector3) {
  let bi = 0, bd = Infinity;
  for (let i = 0; i < v.n; i++) { const d = vget(v.P, i, tv).distanceToSquared(p); if (d < bd) { bd = d; bi = i; } }
  return bi * DS;
}
function pref(t: THREE.Vector3, out: THREE.Vector3) {
  out.copy(ANT).addScaledVector(t, -t.dot(ANT));
  if (out.length() > 0.45) return out.normalize();
  return out.copy(SUP).addScaledVector(t, -t.dot(SUP)).normalize();
}

function buildVessel(a: Artery, parent: Vessel | null): Vessel {
  const pts = a.pts.map(([x, y, z]) => new THREE.Vector3(x * SCALE, y * SCALE, z * SCALE));
  let origin: THREE.Vector3, attachS = 0, cont = false;
  if (!parent) origin = pts.shift()!;
  else if (a.o) { attachS = nearestS(parent, tv2.set(a.o[0] * SCALE, a.o[1] * SCALE, a.o[2] * SCALE)); origin = frameAt(parent, attachS, fa).P.clone(); }
  else { attachS = parent.L; origin = frameAt(parent, parent.L, fa).P.clone(); cont = endKids(parent.id).length === 1 && !parent.a.organs; }
  const curve = new THREE.CatmullRomCurve3([origin, ...pts], false, 'centripetal');
  const L = curve.getLength(), n = Math.max(3, Math.ceil(L / DS) + 1);
  const sp = curve.getSpacedPoints(n - 1);
  const P = new Float32Array(n * 3), T = new Float32Array(n * 3), U = new Float32Array(n * 3), X = new Float32Array(n * 3);
  const u = new THREE.Vector3(), t = new THREE.Vector3(), tg = new THREE.Vector3(), cr = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    sp[i].toArray(P, i * 3);
    t.subVectors(sp[Math.min(n - 1, i + 1)], sp[Math.max(0, i - 1)]).normalize();
    t.toArray(T, i * 3);
    if (i === 0) {
      if (cont && parent) u.copy(frameAt(parent, parent.L, fa).U); else pref(t, u);
      u.addScaledVector(t, -t.dot(u)).normalize();
    } else {
      u.addScaledVector(t, -t.dot(u)).normalize(); // carry the frame along the bend
      pref(t, tg);
      const ang = Math.atan2(cr.crossVectors(u, tg).dot(t), u.dot(tg));
      u.applyAxisAngle(t, clamp(ang, -0.05, 0.05)); // then roll slowly toward "anterior is up"
    }
    u.toArray(U, i * 3);
    cr.crossVectors(t, u).toArray(X, i * 3);
  }
  const R = RADIUS[a.size];
  const v: Vessel = {
    a, id: a.id, R, R0: cont && parent ? parent.R : R, taper: cont && parent && parent.R !== R ? 4 * R : 0, fs: 0, parent,
    n, L: (n - 1) * DS, P, T, U, X, mouths: [], ends: [], cont: null, leaf: !!a.organs?.length,
    enterS: 0, attachS, exit: null, zones: [], mat: wallMaterial(a.id === ARTERY_ROOT ? '#cf3d47' : '#d2434b'), group: new THREE.Group(),
  };
  VES.set(a.id, v);
  return v;
}
// Build parents before children (the basilar hangs off the left vertebral, which comes later in the list).
(function buildAll() {
  const root = A.get(ARTERY_ROOT)!;
  const queue: [Artery, Vessel | null][] = [[root, null]];
  while (queue.length) {
    const [a, p] = queue.shift()!;
    const v = buildVessel(a, p);
    for (const k of ARTERIES) if (k.from === a.id) queue.push([k, v]);
  }
})();

// Second pass: mouths, holes, exits, meshes.
const rimGeo = new THREE.TorusGeometry(1, 0.09, 8, 40);
function linkAll() {
  for (const v of VES.values()) {
    // zones of the aorta
    if (v.a.zones) {
      const pts = v.a.pts;
      v.zones = v.a.zones.map((z, k) => ({ s: nearestS(v, tv2.set(pts[z.at][0] * SCALE, pts[z.at][1] * SCALE, pts[z.at][2] * SCALE)), id: `${v.id}@${k}` }));
    }
    const kids = [...sideKids(v.id), ...endKids(v.id)].map((k) => VES.get(k.id)!);
    const holes: [THREE.Vector3, THREE.Vector3, number][] = [];
    const ek = endKids(v.id);
    if (ek.length === 1 && !v.leaf) v.cont = VES.get(ek[0].id)!;
    for (const k of kids) {
      const isEnd = !k.a.o;
      if (isEnd && v.cont === k) continue; // a straight continuation: no mouth, no hole
      const joinsHere = k.parent === v; // `next` joins (right vertebral → basilar) are continuations, handled above
      if (!joinsHere) continue;
      const O = frameAt(v, k.attachS, mkFrame());
      // walk out along the kid until it clears the parent's wall
      let j = 0;
      for (; j < k.n; j++) {
        vget(k.P, j, tv).sub(O.P);
        const d = isEnd ? tv.length() : tv.addScaledVector(O.T, -tv.dot(O.T)).length();
        if (d >= O.R) break;
      }
      j = Math.min(j, k.n - 1);
      const H = vget(k.P, j, new THREE.Vector3());
      const sH = isEnd ? v.L : clamp(k.attachS + tv.subVectors(H, O.P).dot(O.T), 0, v.L);
      const fH = frameAt(v, sH, mkFrame());
      const w = tv.subVectors(H, fH.P); if (!isEnd) w.addScaledVector(fH.T, -w.dot(fH.T));
      const lat = tv2.subVectors(H, fH.P).addScaledVector(fH.T, -tv2.subVectors(H, fH.P).dot(fH.T)).length();
      const th = thetaOf(fH, w);
      // a funnel: the branch opens wide where it leaves the wall and narrows to its own size over a few lengths
      k.R0 = Math.max(k.R, Math.min(v.R * 0.82, k.R * 1.45)); k.fs = j * DS; k.taper = k.R * 3.5;
      const cap = Math.asin(Math.min(0.95, k.R0 / v.R)) + 0.22;
      // glowing rim around the mouth
      const rim = new THREE.Mesh(rimGeo, new THREE.MeshBasicMaterial({ color: '#f8f2e7', transparent: true, opacity: 0.85 }));
      const kt = vget(k.T, j, tv3);
      rim.position.copy(H); rim.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), kt); rim.scale.setScalar(k.R0 * 1.02);
      v.group.add(rim);
      const m: Mouth = { kid: k, s: sH, th, cap, end: isEnd, H, ks: j * DS, rim, straight: isEnd && lat < 0.35 * O.R };
      (isEnd ? v.ends : v.mouths).push(m);
      k.enterS = j * DS;
      // where you come back out driving upstream
      const back = tv.copy(kt).negate().dot(fH.T);
      k.exit = { s: isEnd ? v.L - 0.5 : sH, th, dir: isEnd ? -1 : back > 0.45 ? 1 : back < -0.45 ? -1 : 0 };
      // hole in this vessel, and the cut that hides the kid's stub inside this vessel
      holes.push([O.P.clone(), vget(k.P, Math.min(k.n - 1, j + Math.ceil(v.R * 0.6 / DS)), new THREE.Vector3()), k.R0 * 1.02]);
      if (isEnd) { k.mat.u.uCA.value.set(O.P.x, O.P.y, O.P.z, v.R); k.mat.u.uCB.value.copy(O.P); }
      else {
        const a0 = frameAt(v, Math.max(0, k.attachS - k.R * 2 - v.R), mkFrame()).P, b0 = frameAt(v, Math.min(v.L, k.attachS + k.R * 2 + v.R), mkFrame()).P;
        k.mat.u.uCA.value.set(a0.x, a0.y, a0.z, v.R); k.mat.u.uCB.value.copy(b0);
      }
      k.mat.u.uCut.value = 1;
    }
    v.mouths.sort((p, q) => p.s - q.s);
    holes.slice(0, MAXH).forEach(([a, b, r], i) => { v.mat.u.uHA.value[i].set(a.x, a.y, a.z, r); v.mat.u.uHB.value[i].copy(b); });
    v.mat.u.uNH.value = Math.min(MAXH, holes.length);
    if (v.cont) v.cont.exit = { s: v.L - 0.5, th: 0, dir: -1 };
    buildMesh(v);
  }
  for (const v of VES.values()) if (v.a.next) { const k = VES.get(v.a.next)!; if (k.parent !== v) v.cont = k; }
}

function ringPositions(v: Vessel, s0: number, s1: number, N: number) {
  const rings = Math.max(2, Math.round((s1 - s0) / DS) + 1);
  const pos = new Float32Array(rings * (N + 1) * 3), uv = new Float32Array(rings * (N + 1) * 2), idx: number[] = [];
  const f = mkFrame(), w = new THREE.Vector3();
  for (let r = 0; r < rings; r++) {
    const s = s0 + ((s1 - s0) * r) / (rings - 1); frameAt(v, s, f);
    for (let k = 0; k <= N; k++) {
      const th = (k / N) * Math.PI * 2, p = r * (N + 1) + k;
      wallDir(f, th, w); tv.copy(f.P).addScaledVector(w, f.R).toArray(pos, p * 3);
      uv[p * 2] = (k / N) * 3; uv[p * 2 + 1] = s / 26;
      if (r && k < N) { const a = (r - 1) * (N + 1) + k, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** Hemisphere closing a vessel's end (sign +1) or its start (sign -1). */
function capGeo(v: Vessel, s: number, sign: number, N = 28, M = 8) {
  const f = frameAt(v, s, mkFrame()), w = new THREE.Vector3();
  const pos = new Float32Array((M + 1) * (N + 1) * 3), idx: number[] = [];
  for (let r = 0; r <= M; r++) {
    const al = (r / M) * Math.PI * 0.5, rr = f.R * Math.cos(al), ax = f.R * Math.sin(al) * sign;
    for (let k = 0; k <= N; k++) {
      wallDir(f, (k / N) * Math.PI * 2, w);
      tv.copy(f.P).addScaledVector(w, rr).addScaledVector(f.T, ax).toArray(pos, (r * (N + 1) + k) * 3);
      if (r && k < N) { const a = (r - 1) * (N + 1) + k, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const uv = new Float32Array((M + 1) * (N + 1) * 2); for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] = (i % (N + 1)) / N * 3; uv[i * 2 + 1] = Math.floor(i / (N + 1)) / M; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const gateMat = new THREE.MeshBasicMaterial({ color: '#ffcf3a', transparent: true, opacity: 0.9, side: THREE.DoubleSide });
const valveMat = new THREE.MeshStandardMaterial({ color: '#f2d7cf', roughness: 0.6, side: THREE.DoubleSide });
function buildMesh(v: Vessel) {
  const N = v.R > 7 ? 36 : 28;
  v.group.add(new THREE.Mesh(ringPositions(v, 0, v.L, N), v.mat.m));
  // floor stripe (θ = 0) so you can feel which way is down the tube
  {
    const f = mkFrame(), w = new THREE.Vector3(), q: number[] = [];
    for (let s = v.enterS + 2; s < v.L - 2; s += 7) {
      frameAt(v, s, f); wallDir(f, 0, w);
      const c = tv.copy(f.P).addScaledVector(w, f.R * 0.985);
      q.push(c.x, c.y, c.z, f.T.x, f.T.y, f.T.z, w.x, w.y, w.z);
    }
    if (q.length) {
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.05, 2.6), stripeMat, q.length / 9);
      const m4 = new THREE.Matrix4(), xb = new THREE.Vector3();
      for (let i = 0; i < q.length / 9; i++) {
        const c = new THREE.Vector3(q[i * 9], q[i * 9 + 1], q[i * 9 + 2]), t = new THREE.Vector3(q[i * 9 + 3], q[i * 9 + 4], q[i * 9 + 5]), up = new THREE.Vector3(-q[i * 9 + 6], -q[i * 9 + 7], -q[i * 9 + 8]);
        xb.crossVectors(up, t).normalize();
        m4.makeBasis(xb, up, t).setPosition(c); im.setMatrixAt(i, m4);
      }
      v.group.add(im);
    }
  }
  if (!v.parent) v.group.add(new THREE.Mesh(capGeo(v, 0, -1), valveMat));
  if (v.leaf) { v.gate = new THREE.Mesh(capGeo(v, v.L, 1), gateMat.clone()); v.group.add(v.gate); }
  else if (!v.cont) v.group.add(new THREE.Mesh(capGeo(v, v.L, 1), v.mat.m));
  world.add(v.group);
}
linkAll();
const ROOT = VES.get(ARTERY_ROOT)!;

// ---------- the taxi ----------
const taxi = new THREE.Group(); scene.add(taxi);
const bodyMat = new THREE.MeshStandardMaterial({ color: '#e0283a', roughness: 0.35, metalness: 0.05, emissive: '#3a0008' });
{
  const pts = [[0, -0.2], [0.45, -0.24], [0.85, -0.36], [1.08, -0.42], [1.2, -0.3], [1.24, 0], [1.2, 0.3], [1.08, 0.42], [0.85, 0.36], [0.45, 0.24], [0, 0.2]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), bodyMat); body.position.y = 0.7; taxi.add(body);
  const check = canvasTex(256, 16, (g) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#1d1a18' : '#ffd23f'; g.fillRect(i * 8, j * 8, 8, 8); } });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.255, 1.255, 0.2, 48, 1, true), new THREE.MeshStandardMaterial({ map: check, roughness: 0.5 }));
  band.position.y = 0.7; taxi.add(band);
  const sign = canvasTex(128, 48, (g) => { g.fillStyle = '#ffd23f'; g.fillRect(0, 0, 128, 48); g.fillStyle = '#1d1a18'; g.font = '700 34px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.fillText('TAXI', 64, 36); });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.26, 0.34), [0, 0, 0, 0, 1, 1].map((k) => new THREE.MeshStandardMaterial({ color: '#ffd23f', map: k ? sign : null, emissive: '#5a4300' })));
  roof.position.set(0, 1.05, 0.05); taxi.add(roof);
  for (const x of [-0.45, 0.45]) {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff6d8' }));
    hl.position.set(x, 0.72, -1.17); taxi.add(hl);
  }
  const wheelGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.2, 16); wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#1d1a18', roughness: 0.8 });
  for (const x of [-0.82, 0.82]) for (const z of [-0.6, 0.6]) { const w = new THREE.Mesh(wheelGeo, wheelMat); w.position.set(x, 0.26, z); w.name = 'wheel'; taxi.add(w); }
}
const passengers = new THREE.Group(); taxi.add(passengers);
const paxMat = new THREE.MeshStandardMaterial({ color: '#e8f4ff', emissive: '#203040', roughness: 0.3 });
const atom = new THREE.SphereGeometry(0.17, 14, 10);
function seatPassengers() {
  passengers.clear();
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Group(), ang = -Math.PI / 2 + (i - 1) * 1.25 + Math.PI;
    m.position.set(Math.cos(ang) * 0.62, 1.12, Math.sin(ang) * 0.62);
    for (const dx of [-0.13, 0.13]) { const a = new THREE.Mesh(atom, paxMat); a.position.x = dx; m.add(a); }
    m.userData.phase = i * 2.1; passengers.add(m);
  }
}
seatPassengers();
const flyers: { o: THREE.Object3D; v: THREE.Vector3; life: number }[] = [];
function releasePassengers(up: THREE.Vector3, fwd: THREE.Vector3) {
  for (const p of [...passengers.children]) {
    const o = p.clone(); const wp = new THREE.Vector3(); p.getWorldPosition(wp);
    o.position.copy(wp); scene.add(o);
    flyers.push({ o, v: up.clone().multiplyScalar(5 + Math.random() * 3).addScaledVector(fwd, 8 + Math.random() * 5).add(new THREE.Vector3().randomDirection().multiplyScalar(3)), life: 1.1 });
  }
  passengers.clear();
  setTimeout(() => { seatPassengers(); sfx.refuel(); }, 900);
}
// Rainbow trail for streaks
const TRAIL_N = 40;
const trailGeo = new THREE.BufferGeometry();
const trailPos = new Float32Array(TRAIL_N * 2 * 3), trailCol = new Float32Array(TRAIL_N * 2 * 3);
{
  const idx: number[] = [];
  for (let i = 0; i < TRAIL_N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  trailGeo.setIndex(idx);
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
  const c = new THREE.Color();
  for (let i = 0; i < TRAIL_N; i++) { c.setHSL((i / TRAIL_N) * 0.85, 1, 0.6); for (const k of [0, 1]) trailCol.set([c.r, c.g, c.b], (i * 2 + k) * 3); }
}
const trailMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
const trail = new THREE.Mesh(trailGeo, trailMat); trail.frustumCulled = false; scene.add(trail);
const trailHist: { p: THREE.Vector3; x: THREE.Vector3 }[] = [];

// Drifting cells and plasma specks in the vessel you're in.
const DRIFT = 40;
const driftGeo = new THREE.LatheGeometry([[0, -0.14], [0.5, -0.2], [0.75, -0.12], [0.8, 0], [0.75, 0.12], [0.5, 0.2], [0, 0.14]].map(([r, y]) => new THREE.Vector2(r, y)), 18);
const drift = new THREE.InstancedMesh(driftGeo, new THREE.MeshStandardMaterial({ color: '#e04a55', roughness: 0.5 }), DRIFT);
drift.frustumCulled = false; scene.add(drift);
const driftState = Array.from({ length: DRIFT }, () => ({ v: null as Vessel | null, s: 0, th: 0, rf: 0, spin: 0, sc: 1 }));
const SPECKS = 220;
const speckGeo = new THREE.BufferGeometry(); const speckPos = new Float32Array(SPECKS * 3);
speckGeo.setAttribute('position', new THREE.BufferAttribute(speckPos, 3));
const specks = new THREE.Points(speckGeo, new THREE.PointsMaterial({ color: '#ffd0c8', size: 0.14, transparent: true, opacity: 0.6 }));
specks.frustumCulled = false; scene.add(specks);
const speckState = Array.from({ length: SPECKS }, () => ({ v: null as Vessel | null, s: 0, th: 0, rf: 0 }));
// drift sparks from the rear wheels (smoke white, then blue, then orange as the drift charges)
const SPARKS = 90;
const sparkGeo = new THREE.BufferGeometry(); const sparkPos = new Float32Array(SPARKS * 3), sparkCol = new Float32Array(SPARKS * 3);
sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3)); sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
const sparkTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d')!; const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ size: 0.42, map: sparkTex, vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
sparks.frustumCulled = false; scene.add(sparks);
const sparkState = Array.from({ length: SPARKS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, c: new THREE.Color() }));
let sparkNext = 0;
const SPARK_COL = [new THREE.Color('#ffe9e4'), new THREE.Color('#4fc3ff'), new THREE.Color('#ff9a2e')];

// ---------- game state ----------
const car = { v: ROOT, s: 3, th: 0, dir: 1, speed: 0, thv: 0, drifting: false, lock: 0, slowT: 0, uturnT: 0, driftT: 0, driftLvl: 0, driftSide: 0, slip: 0 };
const input = { steer: 0, gas: 0, brake: 0, drift: false, keys: new Set<string>() };
let running = false, paused = false, over = false;
let timeLeft = 0, cash = 0, deliveries = 0, wrongStops = 0, streak = 0, fareT = 0, fareBonus = 0;
let boost = 1, boostT = 0, shake = 0, lastTick = 0, dBoostT = 0, yellCool = 0;
// drift charge: hold a drift this long for a blue, then an orange boost on release
const DRIFT_LV = [0.7, 1.7];
let target = '', firstFare = true, missedThisFare = false;
let recent: string[] = [];
const misses: { target: string; got: string }[] = [];

const tierNow = () => (deliveries >= TIER_AT[3] ? 3 : deliveries >= TIER_AT[2] ? 2 : 1);
const speedNow = () => Math.min(40 + deliveries * 0.8, 54);

/** Path length between two places on the map (up to the shared vessel, then down). */
function chain(v: Vessel, s: number) {
  const out: [Vessel, number][] = [];
  for (let x: Vessel | null = v, y = s; x; y = x.attachS, x = x.parent) out.push([x, y]);
  return out;
}
function dist(a: Vessel, sa: number, b: Vessel, sb: number) {
  const ca = chain(a, sa), cb = chain(b, sb);
  for (let i = 0; i < ca.length; i++) {
    const j = cb.findIndex(([x]) => x === ca[i][0]);
    if (j < 0) continue;
    let d = Math.abs(ca[i][1] - cb[j][1]);
    for (let k = 0; k < i; k++) d += ca[k][1];
    for (let k = 0; k < j; k++) d += cb[k][1];
    return d;
  }
  return 1e9;
}
const organDist = (organ: string) => Math.min(...leavesOf(organ).map((l) => { const v = VES.get(l.id)!; return dist(car.v, car.s, v, v.L); }));
/** Next fare: any unlocked organ, but closer ones come up more often (less back-and-forth on the aorta). */
function pickTarget() {
  const pool = ORGANS.filter((o) => o.tier <= tierNow() && !recent.includes(o.id) && !(car.v.leaf && car.v.a.organs!.includes(o.id)));
  const t = tierNow();
  const ws = pool.map((o) => { const d = organDist(o.id); return { o, d, w: (1 / (1 + (d / 260) ** 2)) * (t > 1 && o.tier === t ? 2 : 1) }; });
  let r = Math.random() * ws.reduce((x, y) => x + y.w, 0);
  const pick = ws.find((x) => (r -= x.w) <= 0) ?? ws[ws.length - 1];
  recent = [pick.o.id, ...recent].slice(0, 5);
  fareBonus = clamp(Math.round(7 + pick.d / speedNow() * 1.15), 9, 30);
  return pick.o.id;
}

// ---------- guidance: which mouth leads to the fare ----------
const containsT = (v: Vessel) => reach(v.id).has(target);
type Guide = { m?: Mouth; turn?: boolean; gate?: boolean };
function guide(): Guide {
  const v = car.v, s = car.s, d = car.dir;
  if (v.leaf && v.a.organs!.includes(target)) return d > 0 ? { gate: true } : { turn: true };
  let bestM: Mouth | undefined, bd = Infinity;
  for (const m of v.mouths) { const ahead = (m.s - s) * d; if (ahead > 0.5 && ahead < bd && containsT(m.kid)) { bd = ahead; bestM = m; } }
  if (bestM) return { m: bestM };
  if (d > 0) {
    const e = v.ends.find((m) => containsT(m.kid));
    if (e) return { m: e };
    if (v.cont && containsT(v.cont)) return {};
    return { turn: true };
  }
  if (!v.parent) return { turn: true };
  if (containsT(v)) return { turn: true };
  return {};
}
const hintOn = () => gps === 'always' || firstFare || (gps === 'miss' && (missedThisFare || fareT > 30));

// ---------- HUD ----------
const ui = {
  dest: $('dest'), destK: $('destK'), where: $('where'), time: $('time'), cash: $('cash'),
  signs: $('signs'), dmeter: $('dmeter'), banner: $('banner'), log: $('log'), flash: $('flash'), stick: $('stick'), front: $('front'), turn: $('turn'),
};
const LABELS = Array.from({ length: 10 }, () => { const d = document.createElement('div'); d.className = 'lab'; ui.signs.appendChild(d); return d; });
function md(s: string) { // [[a:id|text]] → tappable bold term
  return s.replace(/\[\[([avo]:[^|\]]+)\|([^\]]+)\]\]/g, (_, r, t) => `<button class="t" data-r="${r}">${t}</button>`);
}
function refName(r: Ref) {
  const [t, id] = r.split(':') as ['a' | 'v' | 'o', string];
  return t === 'a' ? arteryName(id) : t === 'v' ? veinName(id) : O.get(id)!.name;
}
const link = (r: Ref, text?: string) => `[[${r}|${text ?? refName(r)}]]`;
const route = (ids: string[]) => ids.map((x) => link(`a:${x}`)).join(' → ');
function log(html: string, cls = '') {
  ui.log.querySelector('.empty')?.remove();
  const li = document.createElement('li'); li.className = cls; li.innerHTML = md(html);
  ui.log.prepend(li);
  while (ui.log.children.length > 40) ui.log.lastChild!.remove();
}
let bannerTimer = 0;
function banner(text: string, cls = '', ms = 1500) {
  ui.banner.innerHTML = text; ui.banner.className = 'on ' + cls;
  clearTimeout(bannerTimer); bannerTimer = window.setTimeout(() => (ui.banner.className = ''), ms);
}
function flash(cls: 'g' | 'r') { ui.flash.className = ''; void ui.flash.offsetWidth; ui.flash.className = cls; }
function whereId(v = car.v, s = car.s) {
  if (!v.zones.length) return v.id;
  let id = v.zones[0].id; for (const z of v.zones) if (s >= z.s) id = z.id;
  return id;
}
let whereShown = '';
function hud() {
  ui.cash.textContent = '$' + cash;
  const t = Math.max(0, Math.ceil(timeLeft));
  ui.time.textContent = String(t);
  ui.time.classList.toggle('low', t <= 10 && running);
  const w = whereId();
  if (w !== whereShown) { whereShown = w; ui.where.textContent = arteryName(w); }
}
function showFare() {
  const o = O.get(target)!;
  ui.destK.textContent = 'Drop O₂ at'; ui.dest.textContent = o.name;
}

/** Name every mouth coming up, floating over the tube it leads into. */
const projV = new THREE.Vector3(), lf = mkFrame();
function placeLabels(g: Guide) {
  const W = stage.clientWidth, H = stage.clientHeight, v = car.v, items: { p: THREE.Vector3; text: string; cls: string; d: number }[] = [];
  const hint = hintOn();
  if (running) {
    for (const m of v.mouths) {
      const ahead = (m.s - car.s) * car.dir;
      if (ahead > 1 && ahead < 260) items.push({ p: m.H, text: m.kid.a.name, cls: hint && g.m === m ? 'hint' : '', d: ahead });
    }
    const toEnd = car.dir > 0 ? v.L - car.s : -1;
    if (toEnd > 0 && toEnd < 280) {
      for (const m of v.ends) items.push({ p: m.H, text: m.kid.a.name, cls: hint && g.m === m ? 'hint' : '', d: toEnd });
      if (v.leaf) {
        frameAt(v, v.L, lf);
        items.push({ p: lf.P.clone(), text: '◎ ' + v.a.organs!.map((o) => O.get(o)!.name).join(' · '), cls: 'gate' + (v.a.organs!.includes(target) ? ' hint' : ''), d: toEnd });
      }
    }
  }
  items.sort((a, b) => a.d - b.d);
  items.length = Math.min(items.length, 5);
  const top = topEl.offsetHeight, placed: [number, number, number, number][] = [];
  LABELS.forEach((el, i) => {
    const it = items[i];
    if (!it) { el.style.opacity = '0'; return; }
    projV.copy(it.p).project(camera);
    if (projV.z > 1 || projV.z < -1) { el.style.opacity = '0'; return; }
    const x = ((projV.x + 1) / 2) * W, y = ((1 - projV.y) / 2) * H;
    if (el.textContent !== it.text) el.textContent = it.text;
    el.className = 'lab ' + it.cls;
    const w = el.offsetWidth, h = el.offsetHeight, lx = clamp(x - w / 2, 4, W - w - 4);
    let ly = clamp(y - h - 6, top, H - h - 60);
    // nearer labels win; farther ones step down out of the way
    for (let tries = 0; tries < 6; tries++) {
      const hit = placed.find(([px, py, pw, ph]) => lx < px + pw && lx + w > px && ly < py + ph && ly + h > py);
      if (!hit) break;
      ly = hit[1] + hit[3] + 3;
    }
    placed.push([lx, ly, w, h]);
    el.style.transform = `translate(${lx}px, ${ly}px)`;
    el.style.opacity = String(clamp((270 - it.d) / 70, 0, 1) * clamp((it.d - 1) / 6, 0, 1));
  });
}
const topEl = document.querySelector<HTMLElement>('.top')!;

// ---------- driving ----------
const cf = mkFrame(), cw = new THREE.Vector3();
function carWorld(out: THREE.Vector3) {
  frameAt(car.v, car.s, cf); wallDir(cf, car.th, cw);
  return out.copy(cf.P).addScaledVector(cw, cf.R - 0.02);
}
function setVessel(v: Vessel, s: number, dir: number, from: THREE.Vector3) {
  car.v = v; car.s = clamp(s, v.enterS, v.L); car.dir = dir;
  const f = frameAt(v, car.s, mkFrame());
  car.th = thetaOf(f, tv.subVectors(from, f.P));
  car.lock = 0.35;
  for (const d of driftState) d.v = null;
  for (const d of speckState) d.v = null;
}
function enter(m: Mouth) {
  const W = carWorld(new THREE.Vector3());
  setVessel(m.kid, m.ks + 0.5, 1, W);
  sfx.turn();
  banner(m.kid.a.name, 'pass', 1100);
  if (car.drifting && car.speed > 18) { cash += 1; yell(CUT_IN_YELLS, true); }
}
function exitUp() {
  const v = car.v, p = v.parent!, ex = v.exit!;
  const W = carWorld(new THREE.Vector3());
  let dir = ex.dir;
  if (dir === 0) { // a T-junction: head whichever way the fare is (toward the heart if none)
    const up = dist(p, ex.s - 5, ...targetPos()), down = dist(p, ex.s + 5, ...targetPos());
    dir = down < up - 2 ? 1 : -1;
  }
  setVessel(p, ex.s + dir * 0.6, dir, W);
  banner(arteryName(whereId(p, car.s)), 'pass', 900);
}
function targetPos(): [Vessel, number] {
  let bestV = ROOT, bd = Infinity;
  for (const l of leavesOf(target)) { const v = VES.get(l.id)!; const d = dist(car.v, car.s, v, v.L); if (d < bd) { bd = d; bestV = v; } }
  return [bestV, bestV.L];
}
function uturn(msg?: string) {
  car.dir *= -1; car.speed = Math.min(car.speed, 14); car.lock = 0.35; car.uturnT = 0.6;
  sfx.uturn();
  if (msg) banner(msg, 'pass', 1200);
}
function arrive(v: Vessel) {
  const organs = v.a.organs!;
  const up = cf.U.clone(), fw = cf.T.clone().multiplyScalar(car.dir);
  if (organs.includes(target)) {
    const o = O.get(target)!;
    deliveries++; streak++;
    const tip = 8 + Math.min(streak, 10) + Math.round(fareBonus / 3);
    cash += tip; timeLeft += fareBonus;
    sfx.cash(); flash('g'); releasePassengers(up, fw);
    banner(`O₂ delivered to the ${o.name.toLowerCase()} <b>+$${tip} · +${fareBonus}s</b>`, 'gold', 1800);
    log(`✓ ${link(`o:${o.id}`)}: ${o.hook}<br><small>Supply</small> ${route(pathTo(v.id))}<br><small>Drains</small> ${drainPath(o.id).map((x) => link(`v:${x}`)).join(' → ')}`, 'ok');
    if (deliveries === TIER_AT[2]) log('<b>Tier 2 unlocked:</b> coronary nodes and RV, colon and rectum, stomach, adrenals, retina, thyroid, posterior circulation and more.', 'tier');
    if (deliveries === TIER_AT[3]) log('<b>Tier 3 unlocked:</b> pancreas, arm and leg branches, pelvic floor, brainstem extras.', 'tier');
    if (streak > 0 && streak % 3 === 0) startBoost();
    firstFare = false; missedThisFare = false; fareT = 0;
    target = pickTarget(); showFare();
    log(`<b>Next fare:</b> O₂ to the ${O.get(target)!.name.toLowerCase()} (+${fareBonus}s if you make it).`, 'tier');
  } else {
    const t = O.get(target)!;
    wrongStops++; streak = 0; missedThisFare = true;
    sfx.wrong(); flash('r'); stage.classList.remove('mega');
    banner(`This is the ${organs.map((x) => O.get(x)!.name.toLowerCase()).join(' and ')}`, 'bad', 1500);
    log(`✗ ${organs.map((x) => link(`o:${x}`)).join(' and ')} (${link(`a:${v.id}`)}). ${link(`o:${t.id}`)} is fed by ${route(supplyPath(t.id))}.`, 'miss');
    misses.push({ target: t.id, got: v.id });
  }
  uturn();
}
function drive(dt: number) {
  const kL = input.keys.has('l'), kR = input.keys.has('r');
  if (kL || kR || !stickOn) input.steer += (((kR ? 1 : 0) - (kL ? 1 : 0)) - input.steer) * Math.min(1, dt * (kL || kR ? 7 : 10));
  if (!stickOn) { input.gas = input.keys.has('u') ? 1 : 0; input.brake = input.keys.has('d') ? 1 : 0; }
  const drift = input.drift || (input.brake > 0.5 && Math.abs(input.steer) > 0.5);
  if (drift && !car.drifting && car.speed > 20) sfx.skid();
  // charge while you hold a drift into a turn; let go for a boost (bigger the longer you held it)
  if (drift && car.speed > 18 && Math.abs(input.steer) > 0.3) {
    car.driftT += dt; car.driftSide = Math.sign(input.steer);
    const lvl = car.driftT > DRIFT_LV[1] ? 2 : car.driftT > DRIFT_LV[0] ? 1 : 0;
    if (lvl > car.driftLvl) { sfx.charge(lvl); car.driftLvl = lvl; }
    if (car.driftT > 0.5 && yellCool <= 0 && Math.random() < dt * 1.2) yell(DRIFT_YELLS);
  } else if (!drift) {
    if (car.drifting && car.driftLvl > 0) driftBoost(car.driftLvl);
    car.driftT = 0; car.driftLvl = 0;
  }
  car.drifting = drift;
  car.slip += ((drift ? car.driftSide * 0.5 : 0) - car.slip) * Math.min(1, dt * (drift ? 4 : 6));
  // speed: gas up, brake down to a crawl; hold the brake at a crawl to swing round (U-turn)
  const cruise = speedNow() * boost;
  const want = input.brake > 0.3 ? cruise * (1 - 0.92 * input.brake) : cruise * (1 + 0.45 * input.gas) * (drift ? 0.92 : 1);
  car.speed += (want - car.speed) * Math.min(1, dt * (want > car.speed ? 1.6 : 3.2));
  if (input.brake > 0.6 && car.speed < 12 && !drift) { car.slowT += dt; if (car.slowT > 0.3) { car.slowT = -0.6; uturn('U-turn'); } }
  else if (car.slowT > 0) car.slowT = 0; else car.slowT = Math.min(0, car.slowT + dt);
  // steering swings you around the wall; drifting swings faster and slides
  // an angular rate, so swinging from floor to roof takes about the same time in the aorta as in a small branch
  const R = radAt(car.v, car.s), rate = (drift ? 3.6 : 2.6) * (0.6 + 0.4 * Math.min(1, car.speed / 30));
  const want2 = input.steer * rate * car.dir;
  car.thv += (want2 - car.thv) * Math.min(1, dt * (drift ? 3 : 9));
  car.th = wrapA(car.th + car.thv * dt);
  // opening assist: steering toward a mouth just ahead pulls you onto it
  if (Math.abs(input.steer) > 0.15) {
    const cands = [...car.v.mouths.filter((m) => { const a = (m.s - car.s) * car.dir; return a > 0 && a < 45; }), ...(car.dir > 0 && car.v.L - car.s < 45 ? car.v.ends : [])];
    let pull = 0, bd = Infinity;
    for (const m of cands) {
      const d = wrapA(m.th - car.th);
      if (Math.abs(d) < m.cap * 2.2 && Math.sign(d) === Math.sign(input.steer * car.dir) && Math.abs(d) < bd) { bd = Math.abs(d); pull = d; }
    }
    if (pull) car.th = wrapA(car.th + pull * Math.min(1, dt * 3.2));
  }
  // move
  const v = car.v, prev = car.s;
  car.s += car.dir * car.speed * dt;
  car.lock = Math.max(0, car.lock - dt); car.uturnT = Math.max(0, car.uturnT - dt);
  if (car.lock <= 0) {
    for (const m of v.mouths) {
      if ((prev - m.s) * (car.s - m.s) <= 0 && Math.abs(wrapA(car.th - m.th)) < m.cap) { enter(m); return; }
    }
  }
  if (car.dir > 0 && car.s >= v.L - (v.leaf ? R * 0.55 : v.cont ? 0 : R * 0.45)) {
    if (v.leaf) { car.s = v.L - R * 0.6; arrive(v); return; }
    if (v.cont) { const W = carWorld(new THREE.Vector3()); setVessel(v.cont, car.s - v.L + 0.3, 1, W); car.lock = 0; return; }
    // a fork: you go into the opening you're lined up with
    let pick = v.ends[0], bd = Infinity;
    for (const m of v.ends) { const d = m.straight ? 0.9 : Math.abs(wrapA(car.th - m.th)); if (d < bd) { bd = d; pick = m; } }
    enter(pick); return;
  }
  if (car.dir < 0 && car.s <= v.enterS) {
    if (!v.parent) { car.s = v.enterS + 0.5; uturn('Aortic valve · turning around'); return; }
    exitUp(); return;
  }
}

function driftBoost(lvl: number) {
  dBoostT = lvl === 2 ? 1.6 : 0.9; shake = 0.25;
  sfx.dboost(lvl);
  if (boostT <= 0) banner(lvl === 2 ? 'Super drift boost!' : 'Drift boost!', lvl === 2 ? 'gold' : 'pass', 900);
  for (let i = 0; i < 24; i++) emitSpark(lvl, 2.2);
}
function startBoost() {
  boostT = 2.8; sfx.whee();
  stage.classList.remove('mega'); void stage.offsetWidth; stage.classList.add('mega');
  banner(`${streak} in a row!`, 'rainbow', 1600);
}

// ---------- main loop ----------
let last = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!running || paused) dt = 0;
  if (mode === 'scope') { scopeFrame(now / 1000, dt); return; }
  if (dt > 0) step(dt);
  draw(now / 1000, dt);
}
function step(dt: number) {
  boostT = Math.max(0, boostT - dt);
  if (boostT === 0) stage.classList.remove('mega');
  dBoostT = Math.max(0, dBoostT - dt); yellCool = Math.max(0, yellCool - dt);
  boost += (Math.max(boostT > 0 ? 1.3 : 1, dBoostT > 0 ? 1.4 : 1) - boost) * Math.min(1, dt * (dBoostT > 0 ? 6 : 3));
  drive(dt);
  fareT += dt; timeLeft -= dt;
  if (timeLeft <= 10 && Math.ceil(timeLeft) !== lastTick) { lastTick = Math.ceil(timeLeft); sfx.tick(); }
  for (let i = flyers.length - 1; i >= 0; i--) {
    const f = flyers[i]; f.life -= dt; f.o.position.addScaledVector(f.v, dt); f.o.scale.setScalar(Math.max(0.01, f.life));
    if (f.life <= 0) { f.o.removeFromParent(); flyers.splice(i, 1); }
  }
  shake = Math.max(0, shake - dt);
  engine(car.speed / 45, input.gas);
  hud();
  if (timeLeft <= 0) gameOver();
}
const camT = new THREE.Vector3(), camL = new THREE.Vector3();
const camPos = new THREE.Vector3(), camUp = new THREE.Vector3(0, 1, 0), camLook = new THREE.Vector3();
let camInit = false;
const W0 = new THREE.Vector3(), Fw = new THREE.Vector3(), Up = new THREE.Vector3(), Rt = new THREE.Vector3(), Hd = new THREE.Vector3();
const m4 = new THREE.Matrix4(), tmpQ = new THREE.Quaternion();
function draw(t: number, dt: number) {
  carWorld(W0);
  Fw.copy(cf.T).multiplyScalar(car.dir);
  Up.copy(cw).negate();
  Rt.crossVectors(Fw, Up).normalize();
  // car body: on the wall, nose turned a little toward where it's sliding
  const latV = car.thv * cf.R * car.dir;
  const yaw = clamp(Math.atan2(latV, Math.max(8, car.speed)) * (car.drifting ? 1.4 : 1) + car.slip * car.dir * 0.9, -0.95, 0.95);
  Hd.copy(Fw).multiplyScalar(Math.cos(yaw)).addScaledVector(Rt, Math.sin(yaw)).normalize();
  const right = tv.crossVectors(Hd, Up).normalize();
  m4.makeBasis(right, Up, tv2.copy(Hd).negate());
  tmpQ.setFromRotationMatrix(m4);
  taxi.quaternion.slerp(tmpQ, camInit ? Math.min(1, dt * 14 || 1) : 1);
  taxi.position.copy(W0).addScaledVector(Up, Math.sin(t * 7) * 0.04);
  for (const w of taxi.children) if (w.name === 'wheel') w.rotation.x -= dt * car.speed * 2;
  if (dt > 0 && car.drifting && car.speed > 15) { const n = car.driftLvl ? 3 : 1; for (let i = 0; i < n; i++) emitSpark(car.driftLvl, 1); }
  for (let i = 0; i < SPARKS; i++) {
    const p = sparkState[i];
    if (p.life > 0) { p.life -= dt; p.p.addScaledVector(p.v, dt); p.v.multiplyScalar(1 - Math.min(1, dt * 1.2)); }
    const k = Math.max(0, Math.min(1, p.life * 2.5));
    (k > 0 ? p.p : tv.set(0, -1e5, 0)).toArray(sparkPos, i * 3);
    sparkCol[i * 3] = p.c.r * k; sparkCol[i * 3 + 1] = p.c.g * k; sparkCol[i * 3 + 2] = p.c.b * k;
  }
  sparkGeo.attributes.position.needsUpdate = true; sparkGeo.attributes.color.needsUpdate = true;
  passengers.children.forEach((p) => { p.position.y = 1.12 + Math.sin(t * 5 + p.userData.phase) * 0.06; p.rotation.y += dt * 1.5; });
  // chase camera rolls with you around the tube
  const R = cf.R, hgt = clamp(R * 0.3, 1.8, 4), back = clamp(R * 0.7, 6, 9);
  // camera and aim point follow the vessel's own curve, so tight bends (the arch) never put it outside
  const cw2 = new THREE.Vector3();
  frameAt(car.v, clamp(car.s - car.dir * back, 0, car.v.L), lf); wallDir(lf, car.th, cw2);
  const tgt = camT.copy(lf.P).addScaledVector(cw2, Math.max(0.6, lf.R - hgt));
  frameAt(car.v, clamp(car.s + car.dir * 14, 0, car.v.L), lf); wallDir(lf, car.th, cw2);
  const look = camL.copy(lf.P).addScaledVector(cw2, Math.max(0, lf.R - hgt * 0.7 - 0.6));
  if (!camInit || dt === 0 && !running) { camPos.copy(tgt); camUp.copy(Up); camLook.copy(look); camInit = true; }
  const k = 1 - Math.exp(-(dt || 0.016) * (car.uturnT > 0 ? 5 : 10));
  camPos.lerp(tgt, k); camUp.lerp(Up, 1 - Math.exp(-(dt || 0.016) * 7)).normalize(); camLook.lerp(look, 1 - Math.exp(-(dt || 0.016) * 14));
  const sh = shake > 0 ? shake * 0.5 : 0;
  camera.position.copy(camPos).add(tv3.set((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh, 0));
  camera.up.copy(camUp); camera.lookAt(camLook);
  const fovT = (camera.aspect < 0.9 ? 80 : 66) + clamp((car.speed / Math.max(1, speedNow()) - 1) * 24, -6, 12);
  if (Math.abs(camera.fov - fovT) > 0.2) { camera.fov += (fovT - camera.fov) * Math.min(1, (dt || 0.016) * 3); camera.updateProjectionMatrix(); }
  headlight.position.copy(W0).addScaledVector(Up, 2.2).addScaledVector(Fw, 3);
  frameAt(car.v, clamp(car.s + car.dir * 30, 0, car.v.L), lf); fill.position.copy(lf.P);
  // GPS: mouth rims light up green; a turn-around chip when the fare is behind you
  const g = guide(), hint = hintOn() && running;
  for (const m of [...car.v.mouths, ...car.v.ends]) {
    const on = hint && g.m === m;
    (m.rim.material as THREE.MeshBasicMaterial).color.set(on ? '#3dff8a' : '#f8f2e7');
    m.rim.scale.setScalar(m.kid.R0 * (on ? 1.04 + Math.sin(t * 8) * 0.03 : 1.02));
  }
  if (car.v.gate) (car.v.gate.material as THREE.MeshBasicMaterial).color.set(car.v.a.organs!.includes(target) ? '#3dff8a' : '#ffcf3a');
  ui.turn.classList.toggle('on', hint && !!g.turn && car.uturnT <= 0);
  // which way is the patient's front, on screen
  const camR = tv.crossVectors(camLook.clone().sub(camPos).normalize(), camUp).normalize();
  const ang = Math.atan2(ANT.dot(camR), ANT.dot(camUp));
  ui.front.style.transform = `rotate(${ang}rad)`;
  // trail
  trailHist.unshift({ p: W0.clone().addScaledVector(Up, 0.7).addScaledVector(Fw, -1.1), x: Rt.clone() });
  if (trailHist.length > TRAIL_N) trailHist.length = TRAIL_N;
  trailMat.opacity += ((boostT > 0 ? 0.85 : 0) - trailMat.opacity) * Math.min(1, dt * 4 || 0);
  for (let i = 0; i < TRAIL_N; i++) {
    const h = trailHist[Math.min(i, trailHist.length - 1)], w = 0.55 * (1 - i / TRAIL_N);
    tv.copy(h.p).addScaledVector(h.x, -w).toArray(trailPos, i * 6);
    tv.copy(h.p).addScaledVector(h.x, w).toArray(trailPos, i * 6 + 3);
  }
  trailGeo.attributes.position.needsUpdate = true;
  // cells and specks drift downstream in the vessel you're in
  const v = car.v, f = lf, wv = new THREE.Vector3(), mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
  driftState.forEach((d, i) => {
    const rel = (d.s - car.s) * car.dir;
    if (d.v !== v || rel < -6 || rel > 200) {
      d.v = v; d.s = clamp(car.s + car.dir * (15 + Math.random() * 180), v.enterS, v.L); d.th = Math.random() * Math.PI * 2; d.rf = 0.25 + Math.random() * 0.55; d.spin = Math.random() * 6; d.sc = 0.55 + Math.random() * 0.5;
    }
    d.s = Math.min(v.L, d.s + 10 * dt); d.spin += dt * 0.8;
    frameAt(v, d.s, f); wallDir(f, d.th, wv);
    e.set(d.spin, d.th, d.spin * 0.5); q.setFromEuler(e); sc.setScalar(d.sc);
    mm.compose(tv.copy(f.P).addScaledVector(wv, f.R * d.rf), q, sc); drift.setMatrixAt(i, mm);
  });
  drift.instanceMatrix.needsUpdate = true;
  speckState.forEach((d, i) => {
    const rel = (d.s - car.s) * car.dir;
    if (d.v !== v || rel < -4 || rel > 110) { d.v = v; d.s = clamp(car.s + car.dir * (4 + Math.random() * 100), v.enterS, v.L); d.th = Math.random() * Math.PI * 2; d.rf = Math.sqrt(Math.random()) * 0.92; }
    d.s = Math.min(v.L, d.s + 6 * dt);
    frameAt(v, d.s, f); wallDir(f, d.th, wv);
    tv.copy(f.P).addScaledVector(wv, f.R * d.rf).toArray(speckPos, i * 3);
  });
  speckGeo.attributes.position.needsUpdate = true;
  renderer.render(scene, camera);
  placeLabels(g);
  placeYells(dt);
  hudDrift();
}
// a spark (or puff of smoke) from one rear wheel; on release a burst flies out faster
function emitSpark(lvl: number, burst: number) {
  const p = sparkState[sparkNext]; sparkNext = (sparkNext + 1) % SPARKS;
  const side = Math.random() < 0.5 ? -0.82 : 0.82;
  p.p.set(side, 0.08, 0.7); taxi.localToWorld(p.p);
  p.v.copy(Fw).multiplyScalar(car.speed * 0.8 - (2 + Math.random() * 4) * burst).addScaledVector(Up, (0.8 + Math.random() * 2) * burst).addScaledVector(Rt, (Math.random() - 0.5) * 4 * burst);
  p.life = lvl ? 0.22 + Math.random() * 0.2 : 0.3 + Math.random() * 0.25;
  p.c.copy(SPARK_COL[lvl]).multiplyScalar(lvl ? 1 : 0.45);
}

// ---------- other red blood cells yell at you ----------
const YELLS = Array.from({ length: 3 }, () => { const d = document.createElement('div'); d.className = 'yell'; ui.signs.appendChild(d); return { el: d, i: -1, t: 0, side: 1 }; });
let lastLine = '';
function yell(lines: string[], force = false) {
  if (yellCool > 0 && !force) return;
  const slot = YELLS.find((y) => y.t <= 0) ?? YELLS.reduce((a, b) => (a.t < b.t ? a : b));
  // pick a cell just ahead of the cab; if none is close, put one there
  let best = -1, bd = Infinity;
  driftState.forEach((d, i) => {
    if (d.v !== car.v || YELLS.some((y) => y.t > 0 && y.i === i)) return;
    const rel = (d.s - car.s) * car.dir;
    if (rel > 5 && rel < 28 && rel < bd) { bd = rel; best = i; }
  });
  if (best < 0) {
    best = YELLS.reduce((a, y) => (y.i === a ? (a + 1) % DRIFT : a), Math.floor(Math.random() * DRIFT));
    const d = driftState[best];
    d.v = car.v; d.s = clamp(car.s + car.dir * (10 + Math.random() * 8), car.v.enterS, car.v.L);
    d.th = wrapA(car.th + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6)); d.rf = 0.55;
  }
  let line = lines[Math.floor(Math.random() * lines.length)];
  if (line === lastLine) line = lines[(lines.indexOf(line) + 1) % lines.length];
  lastLine = line;
  slot.i = best; slot.t = 1.9; slot.el.textContent = line; slot.el.className = 'yell on';
  yellCool = 2.4;
  sfx.yell();
}
const yv = new THREE.Vector3(), yw = new THREE.Vector3();
function placeYells(dt: number) {
  const W = stage.clientWidth, H = stage.clientHeight;
  for (const y of YELLS) {
    if (y.t <= 0) continue;
    y.t -= dt;
    const d = driftState[y.i];
    if (y.t <= 0 || d.v !== car.v) { y.t = 0; y.el.className = 'yell'; continue; }
    frameAt(d.v, d.s, lf); wallDir(lf, d.th, yw);
    yv.copy(lf.P).addScaledVector(yw, lf.R * d.rf).project(camera);
    if (yv.z > 1 || Math.abs(yv.x) > 1.2) { y.el.style.opacity = '0'; continue; }
    const hw = y.el.offsetWidth / 2 + 8, x = clamp((yv.x * 0.5 + 0.5) * W, hw, W - hw), yy = clamp((-yv.y * 0.5 + 0.5) * H - 26, 90, H - 120);
    y.el.style.opacity = String(Math.min(1, y.t * 3));
    y.el.style.transform = `translate(${x}px, ${yy}px) translate(-50%, -100%)`;
  }
}
function hudDrift() {
  const on = car.drifting && running && car.speed > 15;
  ui.dmeter.className = on ? `on l${car.driftLvl}` : dBoostT > 0 ? 'on boost' : '';
  const f = car.driftLvl === 2 ? 1 : car.driftLvl === 1 ? (car.driftT - DRIFT_LV[0]) / (DRIFT_LV[1] - DRIFT_LV[0]) : car.driftT / DRIFT_LV[0];
  (ui.dmeter.firstElementChild as HTMLElement).style.transform = `scaleX(${clamp(f, 0, 1)})`;
}

// ---------- cards (bottom sheet) ----------
function openCard(r: Ref) {
  const [t, id] = r.split(':') as ['a' | 'v' | 'o', string];
  let html = '';
  if (t === 'a') {
    const base = id.split('@')[0], a = A.get(base)!;
    const feeds = base === ARTERY_ROOT ? [] : [...new Set([...reach(base)].map((o) => O.get(o)!.name))];
    html = `<p class="k art">Artery</p><h3 id="shT">${arteryName(id)}</h3><p>${arteryFact(id)}</p>`
      + (feeds.length ? `<p><small>Feeds</small> ${feeds.join(' · ')}</p>` : '')
      + (base !== ARTERY_ROOT ? `<p><small>Route from the heart</small> ${route(pathTo(base))}</p>` : '')
      + (a.flag ? `<p class="flag">Check: ${a.flag}</p>` : '');
  } else if (t === 'v') {
    const v = V.get(id), ch = CHAMBERS[id];
    if (v) html = `<p class="k vein">Vein</p><h3 id="shT">${v.name}</h3><p>${v.fact}</p><p><small>Empties into</small> ${v.via ? v.via + ' → ' : ''}${link(`v:${v.into}`)}</p>` + (v.flag ? `<p class="flag">Check: ${v.flag}</p>` : '');
    else html = `<p class="k vein">Chamber</p><h3 id="shT">${ch.name}</h3><p>${ch.fact}</p>`;
  } else {
    const o = O.get(id)!;
    html = `<p class="k org">${o.region}</p><h3 id="shT">${o.name}</h3><p>${o.hook}</p>`
      + `<p><small>Supply</small> ${route(supplyPath(id))}</p>`
      + `<p><small>Drainage</small> ${drainPath(id).map((x) => link(`v:${x}`)).join(' → ')}</p>`
      + (o.flag ? `<p class="flag">Check: ${o.flag}</p>` : '');
  }
  $('shBody').innerHTML = md(html);
  $('sheet').hidden = false;
  if (running && !over && mode === 'drive') setPaused(true);
}
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('button.t');
  if (b?.dataset.r) openCard(b.dataset.r as Ref);
});
const closeSheet = () => { $('sheet').hidden = true; };
$('shClose').onclick = closeSheet; $('sheetBg').onclick = closeSheet;

// ---------- flow: menu, play, pause, game over ----------
function setPaused(p: boolean) {
  if (!running || over) return;
  paused = p; $('ovPause').classList.toggle('on', p);
  $('bPause').textContent = p ? 'Resume' : 'Pause';
}
function reset() {
  timeLeft = 90; cash = 0; deliveries = 0; wrongStops = 0; streak = 0; fareT = 0; lastTick = 0;
  boost = 1; boostT = 0; dBoostT = 0; yellCool = 0; car.driftT = 0; car.driftLvl = 0; car.slip = 0; for (const y of YELLS) { y.t = 0; y.el.className = 'yell'; } missedThisFare = false; firstFare = store.get('played', 0) === 0; recent = []; misses.length = 0;
  car.v = ROOT; car.s = 3; car.th = 0; car.dir = 1; car.speed = 18; car.thv = 0; car.lock = 0; car.slowT = 0;
  seatPassengers(); camInit = false; whereShown = '';
  driftState.forEach((d) => (d.v = null)); speckState.forEach((d) => (d.v = null)); trailHist.length = 0;
  ui.log.innerHTML = '<li class="empty">Drop-offs and wrong stops land here. Tap a bold name for its card.</li>';
}
function start() {
  audio();
  reset();
  target = pickTarget();
  running = true; paused = false; over = false;
  ['ovMenu', 'ovOver'].forEach((id) => $(id).classList.remove('on'));
  showFare(); hud();
  const touch = matchMedia('(pointer: coarse)').matches;
  log(`<b>Fare:</b> O₂ to the ${O.get(target)!.name.toLowerCase()}. Branches leave through the wall where they really do: steer onto a glowing mouth to take it. ${touch ? 'Drag anywhere: left/right steers around the tube, up is gas, down brakes (hold down to U-turn).' : '← → steer around the tube, ↑ gas, ↓ brake (hold to U-turn), Space drifts.'}`, 'tier');
  if (firstFare) log('First fare: the right mouth glows green. After this the GPS only helps once you hit a wrong organ or take a while (change it in the menu).');
  store.set('played', store.get('played', 0) + 1);
}
function gameOver() {
  over = true; running = false;
  stage.classList.remove('mega'); ui.turn.classList.remove('on');
  if (cash > best) { best = cash; store.set('best', best); }
  const uniq = [...new Map(misses.map((m) => [m.target + m.got, m])).values()];
  $('ovOver').innerHTML = md(`<div class="box"><h2>Shift over</h2>
    <div class="stats"><div><small>Fares</small><b>$${cash}</b></div><div><small>Drop-offs</small><b>${deliveries}</b></div><div><small>Wrong stops</small><b>${wrongStops}</b></div><div><small>Best</small><b>$${best}</b></div></div>
    ${uniq.length ? `<h4>Roads to review</h4><ul class="rev">${uniq.map((m) => `<li>For ${link(`o:${m.target}`)} you reached ${link(`a:${m.got}`)}; the road is ${route(supplyPath(m.target))}</li>`).join('')}</ul>` : '<p>No wrong stops. Clean shift!</p>'}
    <div class="row"><button class="btn go" id="bAgain">Drive again (Space)</button><button class="btn" id="bMenu">Menu</button></div></div>`);
  $('ovOver').classList.add('on');
  $('bAgain').onclick = start;
  $('bMenu').onclick = () => { $('ovOver').classList.remove('on'); $('ovMenu').classList.add('on'); };
  $('best').textContent = `Best: $${best}`;
}

// ---------- scope tour: a virtual angioscope (no clock) ----------
// Like a virtual bronchoscope, but in the arteries: the camera rides the vessel's center line and stops at every
// branch point. ▲ advances into the opening you have picked (← → picks, and torques the view so it sits at 12
// o'clock), ▼ withdraws to the last stop. Letters on the bezel show the patient's directions, and a small map of
// the whole arterial tree (drag to turn it) shows where the scope tip is.
type ScopeOpt = { kind: 'next' | 'side' | 'end' | 'cont' | 'organ'; label: string; m?: Mouth; to?: Vessel };
type Seg = { v: Vessel; s0: number; s1: number };
const SPEEDS = { slower: 45, normal: 85, faster: 160 } as const;
type Speed = keyof typeof SPEEDS;
let mode: 'drive' | 'scope' = 'drive';
const sc = {
  v: ROOT, s: 3, roll: 0, rollT: 0, sel: 0, opts: [] as ScopeOpt[], names: store.get('scopeNames', true), speed: store.get<Speed>('scopeSpeed', 'normal'),
  path: [] as Seg[], pathL: 0, t: 0, dur: 0, after: null as null | (() => void), seen: new Set<string>(), stops: 0,
};
const scopeQ = new THREE.Quaternion(), scopeLook = new THREE.Vector3();
let scopeInit = false;

function scopeStops(v: Vessel): number[] {
  const out: number[] = [];
  const push = (s: number) => { if (!out.some((x) => Math.abs(x - s) < 8)) out.push(s); };
  for (const m of v.mouths) push(clamp(m.s, 1, v.L - 1));
  out.sort((a, b) => a - b);
  const end = v.L - (v.leaf ? v.R * 3 : v.cont ? 0.5 : v.R * 0.9);
  if (!out.length || end - out[out.length - 1] > 4) out.push(Math.max(1, end)); else out[out.length - 1] = Math.max(out[out.length - 1], end);
  return out;
}
function scopeOpts(): ScopeOpt[] {
  const v = sc.v, s = sc.s, stops = scopeStops(v), i = stops.findIndex((x) => Math.abs(x - s) < 1);
  const last = i === stops.length - 1, out: ScopeOpt[] = [];
  for (const m of v.mouths) if (scopeStops(v).reduce((a, b) => (Math.abs(b - m.s) < Math.abs(a - m.s) ? b : a)) === stops[i]) out.push({ kind: 'side', label: m.kid.a.name, m, to: m.kid });
  if (!last) out.push({ kind: 'next', label: `Continue · ${arteryName(whereId(v, stops[i + 1]))}`, to: v });
  else if (v.leaf) out.push({ kind: 'organ', label: '◎ ' + v.a.organs!.map((o) => O.get(o)!.name).join(' · ') });
  else if (v.cont) out.push({ kind: 'cont', label: v.cont.a.name, to: v.cont });
  else for (const m of v.ends) out.push({ kind: 'end', label: m.kid.a.name, m, to: m.kid });
  return out;
}
function scopeSettle(selKid?: Vessel) {
  sc.opts = scopeOpts();
  const k = selKid ? sc.opts.findIndex((o) => o.to === selKid && o.kind !== 'next') : -1;
  sc.sel = k >= 0 ? k : Math.max(0, sc.opts.findIndex((o) => o.kind === 'next'));
  aimAt(sc.sel);
  sc.stops++;
  scopeHud();
}
function aimAt(i: number) {
  const o = sc.opts[i]; if (!o) return;
  if (o.m) sc.rollT = sc.roll + wrapA(o.m.th - Math.PI - sc.roll); // torque so the opening sits at 12 o'clock
}
function scopeVisit(v: Vessel) {
  if (sc.seen.has(v.id)) return;
  sc.seen.add(v.id);
  log(`${link(`a:${v.id}`)}: ${arteryFact(v.id)}`);
  if (v.leaf) for (const id of v.a.organs!) log(`◎ ${link(`o:${id}`)}: ${O.get(id)!.hook}`, 'ok');
}
function scopeGo(path: Seg[], after: () => void) {
  sc.path = path.filter((p) => Math.abs(p.s1 - p.s0) > 0.01);
  sc.pathL = sc.path.reduce((x, p) => x + Math.abs(p.s1 - p.s0), 0);
  sc.t = 0; sc.dur = clamp(sc.pathL / SPEEDS[sc.speed], 0.45, 6); sc.after = after;
  if (!sc.path.length) { sc.after = null; after(); }
  scopeHud();
}
function scopeAdvance() {
  if (sc.path.length || paused) return;
  const o = sc.opts[sc.sel]; if (!o) return;
  const v = sc.v, stops = scopeStops(v), i = stops.findIndex((x) => Math.abs(x - sc.s) < 1);
  if (o.kind === 'organ') { openCard(`o:${v.a.organs![0]}`); return; }
  sfx.turn();
  if (o.kind === 'next') { scopeGo([{ v, s0: sc.s, s1: stops[i + 1] }], () => scopeSettle()); return; }
  const kid = o.to!, kStops = scopeStops(kid);
  const s1 = o.kind === 'side' ? kid.attachS : v.L;
  scopeGo([{ v, s0: sc.s, s1 }, { v: kid, s0: 0, s1: kStops[0] }], () => { scopeVisit(kid); scopeSettle(); });
}
function scopeWithdraw() {
  if (sc.path.length || paused) return;
  const v = sc.v, stops = scopeStops(v), i = stops.findIndex((x) => Math.abs(x - sc.s) < 1);
  if (i > 0) { sfx.uturn(); scopeGo([{ v, s0: sc.s, s1: stops[i - 1] }], () => scopeSettle()); return; }
  const p = v.parent;
  if (!p) { banner('Aortic valve · the scope can’t go further back', 'pass', 1200); return; }
  const back = p;
  const isEnd = !v.a.o;
  const pStops = scopeStops(back);
  const target = isEnd ? pStops[pStops.length - 1] : pStops.reduce((a, b) => (Math.abs(b - v.attachS) < Math.abs(a - v.attachS) ? b : a));
  sfx.uturn();
  scopeGo([{ v, s0: sc.s, s1: 0 }, { v: back, s0: isEnd ? back.L : v.attachS, s1: target }], () => scopeSettle(v));
}
function scopeSelect(d: number) {
  if (sc.path.length || !sc.opts.length) return;
  sc.sel = (sc.sel + d + sc.opts.length) % sc.opts.length; aimAt(sc.sel); sfx.tick(); scopeHud();
}
function scopeTorque(d: number) { sc.rollT += d; }

function startScope() {
  audio();
  reset();
  mode = 'scope'; running = true; paused = false; over = false;
  document.body.classList.add('scoping'); stage.classList.add('scope'); $('bQuit').textContent = 'Back to menu';
  ['ovMenu', 'ovOver'].forEach((id) => $(id).classList.remove('on'));
  taxi.visible = false; trail.visible = false; drift.visible = false; specks.visible = false; sparks.visible = false;
  mapBig = false; sc.v = ROOT; sc.s = scopeStops(ROOT)[0]; sc.roll = sc.rollT = 0; sc.path = []; sc.seen.clear(); sc.stops = 0; scopeInit = false;
  ui.log.innerHTML = '';
  log(`<b>Scope tour:</b> the scope stops at every branch point. ${matchMedia('(pointer: coarse)').matches ? 'Tap an opening (or ‹ ›) to pick it and ▲ to go in; ▼ withdraws; ⟲ ⟳ torque the scope.' : '← → pick an opening (the scope torques it to 12 o’clock), ↑ advance into it, ↓ withdraw, Q / E torque, N names on/off.'} Bezel letters show the patient’s directions. No clock.`, 'tier');
  scopeVisit(ROOT);
  scopeSettle();
  layoutScope();
}
function endScope() {
  mode = 'drive'; running = false; paused = false;
  document.body.classList.remove('scoping'); stage.classList.remove('scope'); $('bQuit').textContent = 'End shift';
  taxi.visible = true; trail.visible = true; drift.visible = true; specks.visible = true; sparks.visible = true;
  $('ovPause').classList.remove('on');
  renderer.setScissorTest(false); resize();
  $('ovMenu').classList.add('on');
}

// layout: the scope's round view, and the map beside it (landscape) or tucked in a corner (portrait)
const lay = { cx: 0, cy: 0, d: 0, mx: 0, my: 0, ms: 0 };
let mapBig = false;
const bezel = $('bezel'), ovMap = $('ovmap');
function layoutScope() {
  const W = stage.clientWidth, H = stage.clientHeight, top = topEl.offsetHeight * 0.85, bottom = $('sctl').offsetHeight + 14;
  if (W / H > 1.15) {
    lay.d = Math.min(H - top - bottom, W * 0.6); lay.cx = W * 0.42; lay.cy = top + (H - top - bottom) / 2;
    lay.ms = Math.min(W - (lay.cx + lay.d / 2) - 24, H * 0.62, 320); lay.mx = W - lay.ms - 14; lay.my = Math.max(top, lay.cy - lay.ms / 2);
  } else {
    lay.d = Math.min(W - 20, H - top - bottom - 10); lay.cx = W / 2; lay.cy = top + 10 + lay.d / 2;
    if (mapBig) { lay.ms = Math.min(W - 24, H - top - bottom); lay.mx = (W - lay.ms) / 2; lay.my = top + 4; }
    else { lay.ms = Math.min(W * 0.26, 104); lay.mx = W - lay.ms - 8; lay.my = H - bottom - lay.ms - 6; }
  }
  ovMap.classList.toggle('mini', lay.ms < 170); stage.classList.toggle('mapbig', mapBig);
  Object.assign(bezel.style, { left: `${lay.cx - lay.d / 2}px`, top: `${lay.cy - lay.d / 2}px`, width: `${lay.d}px`, height: `${lay.d}px` });
  Object.assign(ovMap.style, { left: `${lay.mx}px`, top: `${lay.my}px`, width: `${lay.ms}px`, height: `${lay.ms}px` });
}
new ResizeObserver(() => { if (mode === 'scope') layoutScope(); }).observe(stage);

// the overview map: every artery as a line, the route from the heart lit up, a dot at the scope tip
const ovScene = new THREE.Scene();
const ovCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 6000);
const ovLines = new Map<string, THREE.Line>();
const ovBox = new THREE.Box3();
for (const v of VES.values()) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(v.P, 3));
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#d98a8f' }));
  ovScene.add(l); ovLines.set(v.id, l); g.computeBoundingBox(); ovBox.union(g.boundingBox!);
}
const ovCenter = ovBox.getCenter(new THREE.Vector3()), ovSize = ovBox.getSize(new THREE.Vector3());
const ovTip = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: '#3dff8a' }));
const ovHalo = new THREE.Mesh(new THREE.RingGeometry(1.4, 2, 32), new THREE.MeshBasicMaterial({ color: '#3dff8a', transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
ovScene.add(ovTip, ovHalo);
let ovYaw = 0, ovLit = '';
{
  let drag = -1, x0 = 0, y0 = 0;
  ovMap.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('button')) return; e.stopPropagation(); drag = e.pointerId; x0 = e.clientX; y0 = ovYaw; ovMap.setPointerCapture(e.pointerId); });
  let moved = false;
  ovMap.addEventListener('pointermove', (e) => { if (e.pointerId === drag) { ovYaw = y0 + (e.clientX - x0) * 0.012; if (Math.abs(e.clientX - x0) > 6) moved = true; } });
  const up = () => { // on a phone the map is a thumbnail: a tap opens it big, another tap shrinks it
    if (drag >= 0 && !moved && stage.clientWidth / stage.clientHeight <= 1.15) { mapBig = !mapBig; layoutScope(); }
    drag = -1; moved = false;
  };
  ovMap.addEventListener('pointerup', up); ovMap.addEventListener('pointercancel', up);
  ovMap.addEventListener('dblclick', () => (ovYaw = 0));
  for (const b of ovMap.querySelectorAll<HTMLButtonElement>('button[data-yaw]')) b.onclick = (e) => { e.stopPropagation(); ovYaw = +b.dataset.yaw! * Math.PI / 2; };
}
function litRoute() {
  if (ovLit === sc.v.id) return;
  ovLit = sc.v.id;
  const on = new Set<string>(); for (let x: Vessel | null = sc.v; x; x = x.parent) on.add(x.id);
  for (const [id, l] of ovLines) (l.material as THREE.LineBasicMaterial).color.set(id === sc.v.id ? '#3dff8a' : on.has(id) ? '#fff2c4' : '#d98a8f');
}

// bezel letters: which of the patient's directions each edge of the view faces
const LETTERS: [string, THREE.Vector3][] = [['A', new THREE.Vector3(0, 0, 1)], ['P', new THREE.Vector3(0, 0, -1)], ['L', new THREE.Vector3(1, 0, 0)], ['R', new THREE.Vector3(-1, 0, 0)], ['S', new THREE.Vector3(0, 1, 0)], ['I', new THREE.Vector3(0, -1, 0)]];
const letterEls = LETTERS.map(([t]) => { const d = document.createElement('b'); d.textContent = t; bezel.appendChild(d); return d; });
const SLABELS = Array.from({ length: 6 }, () => { const d = document.createElement('button'); d.className = 'lab slab'; ui.signs.appendChild(d); return d; });
SLABELS.forEach((el, i) => (el.onclick = (e) => { e.stopPropagation(); if (sc.sel === i) scopeAdvance(); else { sc.sel = i; aimAt(i); sfx.tick(); scopeHud(); } }));

function scopeHud() {
  ui.destK.textContent = sc.names ? 'Scope tour · you are in' : 'Scope tour · names hidden';
  ui.dest.textContent = sc.names || sc.seen.has(sc.v.id) ? arteryName(whereId(sc.v, sc.s)) : '?';
  const o = sc.opts[sc.sel];
  ui.where.textContent = sc.path.length ? (sc.speed === 'slower' ? 'Advancing slowly…' : 'Moving…') : o ? `▲ ${optText(sc.sel)}` : '';
  const box = $('sopts');
  box.innerHTML = '';
  sc.opts.forEach((_, i) => {
    const b = document.createElement('button'); b.textContent = optText(i); b.className = i === sc.sel ? 'on' : '';
    b.onclick = (e) => { e.stopPropagation(); if (sc.sel === i) scopeAdvance(); else { sc.sel = i; aimAt(i); scopeHud(); } };
    box.appendChild(b);
  });
  $('bNames').textContent = `Names: ${sc.names ? 'on' : 'off'}`;
  $('bSpeed').textContent = `Speed: ${sc.speed}`;
  layoutScope();
}
function optText(i: number) {
  const o = sc.opts[i]; if (!o) return '';
  if (sc.names || o.kind === 'next') return o.kind === 'next' && !sc.names ? 'Continue down this vessel' : o.label;
  return o.kind === 'organ' ? '◎ Capillary bed' : `Opening ${i + 1}`;
}

const sF = mkFrame(), sF2 = mkFrame(), sUp = new THREE.Vector3(), sFw = new THREE.Vector3(), sR = new THREE.Vector3(), sM = new THREE.Matrix4(), sQ = new THREE.Quaternion();
function scopeFrame(t: number, dt: number) {
  // move along the path, eased at both ends
  if (sc.path.length && dt > 0) {
    sc.t = Math.min(1, sc.t + dt / sc.dur);
    let d = smooth(sc.t) * sc.pathL;
    for (const p of sc.path) {
      const len = Math.abs(p.s1 - p.s0);
      if (d <= len || p === sc.path[sc.path.length - 1]) {
        if (sc.v !== p.v) { // keep the view's roll steady as the scope crosses into the next vessel
          frameAt(p.v, p.s0, sF); const r = thetaOf(sF, sUp.copy(camera.up)) - Math.PI;
          sc.roll = sc.rollT = r; sc.v = p.v;
        }
        sc.s = p.s0 + Math.sign(p.s1 - p.s0) * Math.min(d, len);
        break;
      }
      d -= len;
    }
    if (sc.t >= 1) { const a = sc.after; sc.path = []; sc.after = null; a?.(); }
  }
  // torque: arrow keys Q/E held
  if (dt > 0) { if (input.keys.has('q')) sc.rollT -= dt * 1.6; if (input.keys.has('e')) sc.rollT += dt * 1.6; }
  sc.roll += (sc.rollT - sc.roll) * Math.min(1, dt * 5 || 1);
  // pose: on the center line, looking downstream, flexed toward the opening you've picked
  const v = sc.v; frameAt(v, sc.s, sF);
  wallDir(sF, Math.PI + sc.roll, sUp);
  sFw.copy(sF.T);
  const o = sc.opts[sc.sel];
  if (!sc.path.length && o?.m && !o.m.end) sFw.lerp(tv.subVectors(o.m.H, sF.P).normalize(), 0.5).normalize();
  else if (!sc.path.length && o?.m?.end) sFw.lerp(tv.subVectors(o.m.H, sF.P).normalize(), 0.3).normalize();
  sUp.addScaledVector(sFw, -sUp.dot(sFw)).normalize();
  sR.crossVectors(sFw, sUp).normalize();
  sM.makeBasis(sR, sUp, tv2.copy(sFw).negate()); sQ.setFromRotationMatrix(sM);
  if (!scopeInit) { scopeQ.copy(sQ); scopeInit = true; } else scopeQ.slerp(sQ, 1 - Math.exp(-(dt || 0.016) * 6));
  camera.position.copy(sF.P); camera.quaternion.copy(scopeQ);
  camera.up.set(0, 1, 0).applyQuaternion(scopeQ);
  headlight.position.copy(sF.P); frameAt(v, clamp(sc.s + 30, 0, v.L), sF2); fill.position.copy(sF2.P);
  // rims: the opening you've picked glows
  for (const m of [...v.mouths, ...v.ends]) {
    const on = o?.m === m;
    (m.rim.material as THREE.MeshBasicMaterial).color.set(on ? '#3dff8a' : '#f8f2e7');
    m.rim.scale.setScalar(m.kid.R0 * (on ? 1.04 + Math.sin(t * 6) * 0.03 : 1.02));
  }
  if (v.gate) (v.gate.material as THREE.MeshBasicMaterial).color.set('#ffcf3a');
  // render the scope view into its circle, then the map
  const W = stage.clientWidth, H = stage.clientHeight;
  renderer.setScissorTest(true);
  renderer.setViewport(0, 0, W, H); renderer.setScissor(0, 0, W, H); renderer.setClearColor('#14030a'); renderer.clear();
  const vx = lay.cx - lay.d / 2, vy = H - (lay.cy + lay.d / 2);
  renderer.setViewport(vx, vy, lay.d, lay.d); renderer.setScissor(vx, vy, lay.d, lay.d);
  if (camera.aspect !== 1 || camera.fov !== 78) { camera.aspect = 1; camera.fov = 78; camera.updateProjectionMatrix(); }
  renderer.render(scene, camera);
  litRoute();
  const span = Math.max(ovSize.x, ovSize.y, ovSize.z) * 0.56;
  ovCam.left = -span; ovCam.right = span; ovCam.top = span; ovCam.bottom = -span; ovCam.updateProjectionMatrix();
  ovCam.position.set(ovCenter.x + Math.sin(ovYaw) * 3000, ovCenter.y, ovCenter.z + Math.cos(ovYaw) * 3000); ovCam.up.set(0, 1, 0); ovCam.lookAt(ovCenter);
  ovTip.position.copy(sF.P); ovTip.scale.setScalar(span * 0.028);
  ovHalo.position.copy(sF.P); ovHalo.quaternion.copy(ovCam.quaternion); ovHalo.scale.setScalar(span * 0.028 * (1.2 + 0.4 * Math.sin(t * 5)));
  const my = H - (lay.my + lay.ms);
  renderer.setViewport(lay.mx, my, lay.ms, lay.ms); renderer.setScissor(lay.mx, my, lay.ms, lay.ms);
  renderer.setClearColor('#1d0b0f'); renderer.clear();
  renderer.render(ovScene, ovCam);
  renderer.setClearColor(fogColor);
  // bezel letters
  const cr = sR.set(1, 0, 0).applyQuaternion(scopeQ), cu = tv3.set(0, 1, 0).applyQuaternion(scopeQ);
  LETTERS.forEach(([, dir], i) => {
    const x = dir.dot(cr), y = dir.dot(cu), m = Math.hypot(x, y), el = letterEls[i];
    if (m < 0.5) { el.style.opacity = '0'; return; }
    const a = Math.atan2(x, y), r = lay.d / 2 - 2;
    el.style.opacity = String(clamp((m - 0.5) * 4, 0, 1));
    el.style.transform = `translate(${lay.d / 2 + Math.sin(a) * r}px, ${lay.d / 2 - Math.cos(a) * r}px) translate(-50%, -50%)`;
  });
  scopeLabels();
}
/** Float each choice over its opening inside the round view. */
function scopeLabels() {
  const moving = sc.path.length > 0, placed: [number, number, number, number][] = [];
  SLABELS.forEach((el, i) => {
    const o = sc.opts[i];
    if (!o || moving) { el.style.display = 'none'; return; }
    let p: THREE.Vector3;
    if (o.m) p = o.m.H;
    else if (o.kind === 'next') { const st = scopeStops(sc.v); p = frameAt(sc.v, st[st.findIndex((x) => Math.abs(x - sc.s) < 1) + 1] ?? sc.v.L, sF2).P.clone(); }
    else if (o.kind === 'cont') p = frameAt(o.to!, Math.min(20, o.to!.L), sF2).P.clone();
    else p = frameAt(sc.v, sc.v.L, sF2).P.clone();
    projV.copy(p).project(camera);
    if (projV.z > 1) { el.style.display = 'none'; return; }
    el.style.display = '';
    const txt = optText(i); if (el.textContent !== txt) el.textContent = txt;
    el.className = 'lab slab' + (i === sc.sel ? ' hint' : '') + (o.kind === 'organ' ? ' gate' : '');
    const w = el.offsetWidth, h = el.offsetHeight;
    const x0 = lay.cx - lay.d / 2, y0 = lay.cy - lay.d / 2;
    const lx = clamp(x0 + ((projV.x + 1) / 2) * lay.d - w / 2, x0 + 6, x0 + lay.d - w - 6);
    let ly = clamp(y0 + ((1 - projV.y) / 2) * lay.d - h - 4, y0 + 6, y0 + lay.d - h - 6);
    for (let k = 0; k < 6; k++) { const hit = placed.find(([px, py, pw, ph]) => lx < px + pw && lx + w > px && ly < py + ph && ly + h > py); if (!hit) break; ly = hit[1] + hit[3] + 3; }
    placed.push([lx, ly, w, h]);
    el.style.opacity = '1';
    el.style.transform = `translate(${lx}px, ${ly}px)`;
  });
}
$('bScope').onclick = startScope;
$('sAdv').onclick = (e) => { e.stopPropagation(); scopeAdvance(); };
$('sBack').onclick = (e) => { e.stopPropagation(); scopeWithdraw(); };
$('sPrev').onclick = (e) => { e.stopPropagation(); scopeSelect(-1); };
$('sNext').onclick = (e) => { e.stopPropagation(); scopeSelect(1); };
$('sTqL').onclick = (e) => { e.stopPropagation(); scopeTorque(-Math.PI / 6); };
$('sTqR').onclick = (e) => { e.stopPropagation(); scopeTorque(Math.PI / 6); };
$('bNames').onclick = () => { sc.names = !sc.names; store.set('scopeNames', sc.names); scopeHud(); };
$('bSpeed').onclick = () => { const k = Object.keys(SPEEDS) as Speed[]; sc.speed = k[(k.indexOf(sc.speed) + 1) % k.length]; store.set('scopeSpeed', sc.speed); scopeHud(); };

// ---------- input ----------
const KEYMAP: Record<string, string> = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r', ArrowUp: 'u', w: 'u', W: 'u', ArrowDown: 'd', s: 'd', S: 'd' };
addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return;
  const k = e.key;
  if (k === ' ' || k === 'Enter') {
    if (!running && ($('ovMenu').classList.contains('on') || $('ovOver').classList.contains('on'))) { e.preventDefault(); start(); return; }
  }
  if (k === 'p' || k === 'P' || k === 'Escape') { if (!$('sheet').hidden) closeSheet(); else setPaused(!paused); return; }
  if (k === 'm' || k === 'M') { toggleMute(); return; }
  if (mode === 'scope') {
    if (paused) return;
    const act: Record<string, () => void> = { ArrowUp: scopeAdvance, w: scopeAdvance, W: scopeAdvance, Enter: scopeAdvance, ' ': scopeAdvance, ArrowDown: scopeWithdraw, s: scopeWithdraw, S: scopeWithdraw, Backspace: scopeWithdraw,
      ArrowLeft: () => scopeSelect(-1), a: () => scopeSelect(-1), A: () => scopeSelect(-1), ArrowRight: () => scopeSelect(1), d: () => scopeSelect(1), D: () => scopeSelect(1),
      n: () => $('bNames').click(), N: () => $('bNames').click() };
    if (act[k]) { e.preventDefault(); if (!e.repeat) act[k](); }
    if (k === 'q' || k === 'Q') input.keys.add('q');
    if (k === 'e' || k === 'E') input.keys.add('e');
    return;
  }
  if (KEYMAP[k]) { e.preventDefault(); input.keys.add(KEYMAP[k]); }
  if (k === ' ' || k === 'Shift') { e.preventDefault(); input.drift = true; }
});
addEventListener('keyup', (e) => {
  if (e.key === 'q' || e.key === 'Q') input.keys.delete('q');
  if (e.key === 'e' || e.key === 'E') input.keys.delete('e');
  if (KEYMAP[e.key]) input.keys.delete(KEYMAP[e.key]);
  if (e.key === ' ' || e.key === 'Shift') input.drift = false;
});
addEventListener('blur', () => { input.keys.clear(); input.drift = false; });
let stickOn = false, stickId = -1, sx = 0, sy = 0;
const STICK_R = 56;
stage.addEventListener('pointerdown', (e) => {
  if ((e.target as HTMLElement).closest('button') || !running || paused || mode === 'scope') return;
  audio();
  stickOn = true; stickId = e.pointerId; sx = e.clientX; sy = e.clientY;
  stage.setPointerCapture(e.pointerId);
  const r = stage.getBoundingClientRect();
  ui.stick.style.left = `${sx - r.left}px`; ui.stick.style.top = `${sy - r.top}px`;
  ui.stick.className = 'on'; moveStick(e);
});
function moveStick(e: PointerEvent) {
  let dx = e.clientX - sx, dy = e.clientY - sy;
  const d = Math.hypot(dx, dy);
  if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
  (ui.stick.firstElementChild as HTMLElement).style.transform = `translate(${dx}px,${dy}px)`;
  const nx = dx / STICK_R, ny = dy / STICK_R;
  input.steer = Math.sign(nx) * Math.min(1, Math.max(0, Math.abs(nx) - 0.08) / 0.8);
  input.gas = clamp(-ny - 0.25, 0, 1) / 0.75;
  input.brake = clamp(ny - 0.3, 0, 1) / 0.7;
}
stage.addEventListener('pointermove', (e) => { if (stickOn && e.pointerId === stickId) moveStick(e); });
const endStick = (e: PointerEvent) => {
  if (!stickOn || e.pointerId !== stickId) return;
  stickOn = false; input.steer = 0; input.gas = 0; input.brake = 0; ui.stick.className = '';
};
stage.addEventListener('pointerup', endStick);
stage.addEventListener('pointercancel', endStick);
function toggleMute() { muted = !muted; store.set('muted', muted); $('bMute').textContent = `Sound: ${muted ? 'off' : 'on'}`; }
$('bMute').onclick = toggleMute;
$('bMute').textContent = `Sound: ${muted ? 'off' : 'on'}`;
$('bPause').onclick = () => setPaused(!paused);
$('bPause2').onclick = () => setPaused(!paused);
$('bTurn').onclick = () => { if (running && !paused) uturn('U-turn'); };
{ // hold-to-drift button for phones (a second thumb while the other one steers)
  const b = $('bDrift');
  const on = (e: PointerEvent) => { e.preventDefault(); e.stopPropagation(); audio(); input.drift = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch { /* synthetic event */ } };
  const off = () => { input.drift = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
}
$('bStart').onclick = start;
$('bQuit').onclick = () => { setPaused(false); if (mode === 'scope') endScope(); else gameOver(); };
$('bResume').onclick = () => setPaused(false);
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });
for (const r of document.querySelectorAll<HTMLInputElement>('input[name=gps]')) {
  r.checked = r.value === gps;
  r.onchange = () => { gps = r.value as Gps; store.set('gps', gps); };
}
$('best').textContent = `Best: $${best}`;

reset();
resize();
requestAnimationFrame(frame);

// Debug hook for automated play-tests (no effect on play).
(window as unknown as { vt: unknown }).vt = {
  get state() { const g = guide(); return { vessel: car.v.id, where: arteryName(whereId()), s: car.s, L: car.v.L, th: car.th, dir: car.dir, speed: car.speed, target, deliveries, wrongStops, time: timeLeft, running, guide: g.m ? { kid: g.m.kid.id, th: g.m.th, s: g.m.s, end: g.m.end } : g }; },
  steer: (v: number) => (input.steer = v), key: (k: string, on: boolean) => (on ? input.keys.add(k) : input.keys.delete(k)),
  uturn: () => uturn('U-turn'), setTime: (x: number) => (timeLeft = x),
  place: (id: string, s: number, th = 0, dir = 1) => { car.v = VES.get(id)!; car.s = s; car.th = th; car.dir = dir; camInit = false; },
  setTarget: (o: string) => { target = o; showFare(); },
  get scope() { return { mode, v: sc.v.id, s: sc.s, moving: sc.path.length > 0, sel: sc.sel, opts: sc.opts.map((o) => o.label) }; },
  scopePick: (i: number) => { sc.sel = i; aimAt(i); scopeHud(); },
};
