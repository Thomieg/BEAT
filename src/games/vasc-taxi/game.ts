// Vasc Taxi: drive a red blood cell taxi through the vasculature.
// Arteries out to an organ (drop O2), veins home to the right atrium (carry CO2), lungs to refuel.
// Every junction is a three-lane sign; the lane you are in when you reach the fork is your answer.
import '../../shared';
import './style.css';
import * as THREE from 'three';
import { ORGANS, TIER_AT } from '../../data/vasc-taxi/organs';
import { CHAMBERS } from '../../data/vasc-taxi/veins';
import {
  A, V, O, type Blood, type NavState, type RNode, type Ref, type LaneInfo,
  nodeOf, advance, startState, bloodOf, roadOf, reach, supplyPath, drainPath, veinName,
} from './route';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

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
  lane: () => tone(520, 0.05, 'triangle', 0.05),
  right: () => { tone(880, 0.09, 'sine', 0.1); tone(1320, 0.12, 'sine', 0.08, undefined, 0.07); },
  wrong: () => { tone(180, 0.28, 'sawtooth', 0.09, 90); noise(0.18, 0.08, 300); },
  cash: () => { tone(1568, 0.08, 'square', 0.05); tone(2093, 0.18, 'square', 0.05, undefined, 0.08); noise(0.12, 0.05, 3000); },
  whoosh: () => noise(0.4, 0.06, 900),
  whee: () => { tone(500, 0.5, 'sine', 0.1, 1400); tone(700, 0.5, 'triangle', 0.05, 1800, 0.05); },
  skid: () => noise(0.35, 0.05, 2500),
  bump: () => { tone(90, 0.16, 'square', 0.08, 50); noise(0.1, 0.06, 200); },
  refuel: () => { for (let i = 0; i < 5; i++) tone(600 + i * 120, 0.08, 'sine', 0.05, undefined, i * 0.05); },
};

// Engine hum: pitch follows speed, a little louder on the gas.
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
const FOG = { oxy: new THREE.Color('#3b0a12'), deoxy: new THREE.Color('#191438') };
const fogColor = FOG.oxy.clone();
scene.background = fogColor;
scene.fog = new THREE.Fog(fogColor, 24, 112);
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 400);
scene.add(new THREE.HemisphereLight(0xffd9d0, 0x2a0508, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.1); sun.position.set(4, 12, 8); scene.add(sun); scene.add(sun.target);
const headlight = new THREE.PointLight(0xfff1d6, 30, 40, 1.6); scene.add(headlight);

function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 0.9 ? 74 : 62;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);

// ---------- textures ----------
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
// Endothelium: elongated cells lining the vessel, drawn in grays so the material color tints it.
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
wallTex.repeat.set(3, 1);
const wallMat: Record<Blood, THREE.MeshStandardMaterial> = {
  oxy: new THREE.MeshStandardMaterial({ map: wallTex, color: '#d2434b', roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide }),
  deoxy: new THREE.MeshStandardMaterial({ map: wallTex, color: '#6a5ab8', roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide }),
};
const carinaMat: Record<Blood, THREE.MeshStandardMaterial> = {
  oxy: new THREE.MeshStandardMaterial({ map: wallTex, color: '#8a1f2a', roughness: 0.6, side: THREE.DoubleSide }),
  deoxy: new THREE.MeshStandardMaterial({ map: wallTex, color: '#3e3478', roughness: 0.6, side: THREE.DoubleSide }),
};
const dashMat = new THREE.MeshBasicMaterial({ color: '#ffe9c7', transparent: true, opacity: 0.75 });
const chevMat = new THREE.MeshBasicMaterial({ color: '#59ff9c', transparent: true, opacity: 0.9, depthWrite: false });

// ---------- road geometry ----------
const LANE = [-6, 0, 6];
const DX = [-30, 0, 30];
const RA = 10, RB = 6, MOUTH = 2.8, LS = 50;
// Before a fork the vessel swells (AE x BE) so three big tube mouths fill its end.
const AE = 12.5, BE = 7.2, FLARE = 42;
const mouthY = (i: number) => (i === 1 ? 0 : floorY(LANE[i], AE, BE));
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const sstep = (a: number, b: number, x: number) => smooth(clamp((x - a) / (b - a), 0, 1));
const floorY = (dx: number, a = RA, b = RB) => b - b * Math.sqrt(Math.max(0, 1 - (dx / a) ** 2));

interface Seg {
  x0: number; x1: number; y0: number; z0: number; z1: number; branch: boolean;
  blood: Blood; state: NavState; node: RNode; group: THREE.Group;
  kids: (Seg | null)[] | null; chevrons: THREE.Object3D[][];
}
function segAt(s: Seg, z: number) {
  const t = clamp((s.z0 - z) / LS, 0, 1), sm = smooth(t);
  const x = s.x0 + (s.x1 - s.x0) * sm, y = s.y0 * (1 - sm);
  let a = RA, b = RB;
  if (s.branch) { const f = sstep(0.25, 1, t); a = MOUTH + (RA - MOUTH) * f; b = MOUTH + (RB - MOUTH) * f; }
  if (s.node.kind === 'junction') { const e = sstep(s.z1 + FLARE, s.z1, z); a += (AE - RA) * e; b += (BE - RB) * e; }
  return { x, y, a, b, t };
}
function tubeGeometry(s: Seg, zEnd: number) {
  const N = 22, step = 2.5;
  const rings = Math.max(2, Math.ceil((s.z0 - zEnd) / step) + 1);
  const pos = new Float32Array(rings * (N + 1) * 3), uv = new Float32Array(rings * (N + 1) * 2);
  const idx: number[] = [];
  for (let r = 0; r < rings; r++) {
    const z = s.z0 - Math.min((s.z0 - zEnd), r * step), c = segAt(s, z);
    for (let k = 0; k <= N; k++) {
      const ph = (k / N) * Math.PI * 2, p = (r * (N + 1) + k);
      pos[p * 3] = c.x + c.a * Math.sin(ph); pos[p * 3 + 1] = c.y + c.b - c.b * Math.cos(ph); pos[p * 3 + 2] = z;
      uv[p * 2] = k / N; uv[p * 2 + 1] = -z / 26;
      if (r && k < N) { const a = (r - 1) * (N + 1) + k, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// Sign textures: highway-style panels. Green for arteries, blue for veins.
function wrap(g: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(' '), lines: string[] = [];
  let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  return lines;
}
const ARROWS = ['↖', '↑', '↗'];
function labelTexture(top: string, main: string, bg: string) {
  return canvasTex(768, 192, (g) => {
    g.fillStyle = bg; g.beginPath(); g.roundRect(4, 4, 760, 184, 22); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.roundRect(14, 14, 740, 164, 14); g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center';
    g.font = '600 34px "Barlow Condensed", sans-serif'; g.fillText(top.toUpperCase(), 384, 62);
    g.font = '700 58px "Barlow Condensed", sans-serif';
    const lines = wrap(g, main, 700).slice(0, 2);
    lines.forEach((t, k) => g.fillText(t, 384, 126 + k * 50 - (lines.length - 1) * 22));
  });
}
function disposeGroup(g: THREE.Object3D) {
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry && m.geometry !== chevGeo) m.geometry.dispose();
    const mat = m.material as THREE.Material & { map?: THREE.Texture } | undefined;
    if (mat && !Object.values(wallMat).includes(mat as THREE.MeshStandardMaterial) && !Object.values(carinaMat).includes(mat as THREE.MeshStandardMaterial) && mat !== dashMat && mat !== chevMat) {
      if (mat.map && mat.map !== wallTex) mat.map.dispose();
      mat.dispose();
    }
  });
  g.removeFromParent();
}

// The aorta is driven every lap, so its signs come a little quicker.
const TRUNK = new Set(['Ascending aorta', 'Aortic arch', 'Descending thoracic aorta', 'Abdominal aorta']);
const nodeLen = (n: RNode) => (n.kind === 'junction' ? speedNow() * junctionTime() * (TRUNK.has(n.header) ? 0.78 : 1) : speedNow() * (n.kind === 'gate' ? 1.6 : 1.1));

function buildSeg(parent: { x: number; z: number } | null, lane: number, state: NavState, decoy = false): Seg {
  const node = nodeOf(state), blood = bloodOf(state);
  const xc = parent?.x ?? 0, zc = parent?.z ?? 0;
  const branch = lane >= 0;
  const len = decoy ? LS + 40 : Math.max(nodeLen(node), branch ? LS + 70 : 60);
  const s: Seg = {
    x0: branch ? xc + LANE[lane] : xc, x1: branch ? xc + DX[lane] : xc, y0: branch ? mouthY(lane) : 0,
    z0: zc, z1: zc - len, branch, blood, state, node, group: new THREE.Group(), kids: null, chevrons: [[], [], []],
  };
  s.group.add(new THREE.Mesh(tubeGeometry(s, s.z1), wallMat[blood]));
  if (decoy) { world.add(s.group); return s; }
  // lane dashes on the full-width part
  const zStart = branch ? s.z0 - LS - 4 : s.z0 - 2, dashes: number[] = [];
  for (let z = zStart; z > s.z1 + (node.kind === 'junction' ? FLARE + 4 : 8); z -= 7) dashes.push(z);
  if (dashes.length) {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.04, 2.6), dashMat, dashes.length * 2);
    const m = new THREE.Matrix4();
    dashes.forEach((z, i) => [-2.25, 2.25].forEach((dx, k) => { m.makeTranslation(s.x1 + dx, floorY(dx) + 0.03, z); im.setMatrixAt(i * 2 + k, m); }));
    s.group.add(im);
  }
  const end = new THREE.Group(); end.position.set(s.x1, 0, s.z1); s.group.add(end);
  if (node.kind === 'junction') {
    // The swollen vessel ends in big tube mouths (thin tissue between them), each with a glowing rim.
    const shape = new THREE.Shape(); shape.absellipse(0, BE, AE, BE, 0, Math.PI * 2, false, 0);
    node.lanes.forEach((l, i) => { if (!l) return; const h = new THREE.Path(); h.absarc(LANE[i], mouthY(i) + MOUTH, MOUTH, 0, Math.PI * 2, true); shape.holes.push(h); });
    const wall = new THREE.Mesh(new THREE.ShapeGeometry(shape, 32), carinaMat[blood]); end.add(wall);
    node.lanes.forEach((l, i) => {
      if (!l) { // closed lane: a plug of tissue with a red X
        const x = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: closedTex, transparent: true }));
        x.position.set(LANE[i], mouthY(i) + MOUTH, 0.06); end.add(x); return;
      }
      const rim = new THREE.Mesh(new THREE.TorusGeometry(MOUTH + 0.05, 0.2, 10, 40), new THREE.MeshBasicMaterial({ color: blood === 'oxy' ? '#7dffb0' : '#9fc0ff' }));
      rim.position.set(LANE[i], mouthY(i) + MOUTH, 0.05); end.add(rim);
    });
    // GPS chevrons on the right lanes for the last stretch
    node.lanes.forEach((l, i) => {
      if (!l?.valid) return;
      for (let d = 14; d < 60; d += 8) {
        const c = new THREE.Mesh(chevGeo, chevMat); c.position.set(LANE[i], floorY(LANE[i], AE, BE) + 0.06, d); c.rotation.x = -Math.PI / 2; c.scale.setScalar(0.75);
        c.visible = false; end.add(c); s.chevrons[i].push(c);
      }
    });
  } else {
    const gate = node.kind === 'gate' ? node.gate : 'pass';
    const ringColor = gate === 'organ' ? '#ffcf3a' : gate === 'lungs' ? '#ffb3c7' : gate === 'ra' ? '#8fb6ff' : '#f8f2e7';
    const ring = new THREE.Mesh(new THREE.TorusGeometry(gate === 'pass' ? 8.2 : 8.6, gate === 'pass' ? 0.18 : 0.42, 8, 48), new THREE.MeshBasicMaterial({ color: ringColor }));
    ring.scale.set(1, 0.68, 1); ring.position.set(0, RB, 0); end.add(ring);
    const top = gate === 'organ' ? 'Drop O₂ · pick up CO₂' : gate === 'ra' ? 'Back to the heart' : gate === 'lungs' ? 'Refuel · drop CO₂, load O₂' : 'Now on';
    const bg = gate === 'organ' ? '#a2700a' : gate === 'lungs' ? '#b5466b' : gate === 'ra' ? '#2c4f9a' : blood === 'oxy' ? '#0f6b3a' : '#1f4f9e';
    const main = node.label.replace(/^Now entering /, '');
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(gate === 'pass' ? 7.6 : 9.6, gate === 'pass' ? 1.9 : 2.4), new THREE.MeshBasicMaterial({ map: labelTexture(top, main, bg), transparent: true, fog: false }));
    lab.position.set(0, 8.4, 0); end.add(lab);
    if (gate !== 'pass') { // glowing bed at the drop-off
      const glow = new THREE.Mesh(new THREE.CircleGeometry(7, 32), new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.25, depthWrite: false }));
      glow.rotation.x = -Math.PI / 2; glow.position.set(0, 0.08, 0); end.add(glow);
    }
  }
  world.add(s.group);
  return s;
}
const closedTex = canvasTex(128, 128, (g) => { g.strokeStyle = '#ff5a5a'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(28, 28); g.lineTo(100, 100); g.moveTo(100, 28); g.lineTo(28, 100); g.stroke(); });
const chevGeo = (() => { const sh = new THREE.Shape(); sh.moveTo(-1.3, -0.6); sh.lineTo(0, 0.7); sh.lineTo(1.3, -0.6); sh.lineTo(0.8, -0.6); sh.lineTo(0, 0.2); sh.lineTo(-0.8, -0.6); return new THREE.ShapeGeometry(sh); })();

/** Build what comes after a segment's end node: three branches at a junction, one straight road otherwise. */
function buildKids(s: Seg) {
  if (s.kids) return;
  const at = { x: s.x1, z: s.z1 };
  if (s.node.kind === 'junction') {
    s.kids = s.node.lanes.map((l, i) => {
      if (!l) return null;
      if (!l.valid) return buildSeg(at, i, s.state, true);
      return buildSeg(at, i, advance(s.state, i, pickTarget));
    });
  } else {
    s.kids = [buildSeg(at, -1, advance(s.state, 0, pickTarget))];
  }
}

// ---------- the taxi ----------
const BODY = { oxy: new THREE.Color('#e0283a'), deoxy: new THREE.Color('#7b1d3c') };
const taxi = new THREE.Group(); scene.add(taxi);
const bodyMat = new THREE.MeshStandardMaterial({ color: BODY.oxy.clone(), roughness: 0.35, metalness: 0.05, emissive: '#3a0008' });
{
  // Biconcave disc: thick rim, dimpled middle.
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
// Passengers ride in the dimple: O2 (two pale spheres) or CO2 (gray center, two pale ends).
const passengers = new THREE.Group(); taxi.add(passengers);
const paxMat = { o: new THREE.MeshStandardMaterial({ color: '#e8f4ff', emissive: '#203040', roughness: 0.3 }), c: new THREE.MeshStandardMaterial({ color: '#3b3634', roughness: 0.4 }) };
const atom = new THREE.SphereGeometry(0.17, 14, 10);
function seatPassengers(kind: 'O2' | 'CO2') {
  passengers.clear();
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Group(), ang = -Math.PI / 2 + (i - 1) * 1.25 + Math.PI;
    m.position.set(Math.cos(ang) * 0.62, 1.12, Math.sin(ang) * 0.62);
    if (kind === 'O2') { for (const dx of [-0.13, 0.13]) { const a = new THREE.Mesh(atom, paxMat.o); a.position.x = dx; m.add(a); } }
    else { const c = new THREE.Mesh(atom, paxMat.c); c.scale.setScalar(1.1); m.add(c); for (const dx of [-0.27, 0.27]) { const a = new THREE.Mesh(atom, paxMat.o); a.position.x = dx; a.scale.setScalar(0.85); m.add(a); } }
    m.userData.phase = i * 2.1; passengers.add(m);
  }
}
seatPassengers('O2');
// Flying-off passengers at drop-offs
const flyers: { o: THREE.Object3D; v: THREE.Vector3; life: number }[] = [];
function releasePassengers() {
  for (const p of [...passengers.children]) {
    const o = p.clone(); const wp = new THREE.Vector3(); p.getWorldPosition(wp);
    o.position.copy(wp); scene.add(o);
    flyers.push({ o, v: new THREE.Vector3((Math.random() - 0.5) * 8, 6 + Math.random() * 3, 6 + Math.random() * 4), life: 1.1 });
  }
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
const trailHist: THREE.Vector3[] = [];

// Drifting cells and plasma specks for a sense of speed
const world = new THREE.Group(); scene.add(world);
const DRIFT = 46;
const driftGeo = new THREE.LatheGeometry([[0, -0.14], [0.5, -0.2], [0.75, -0.12], [0.8, 0], [0.75, 0.12], [0.5, 0.2], [0, 0.14]].map(([r, y]) => new THREE.Vector2(r, y)), 18);
const drift = new THREE.InstancedMesh(driftGeo, new THREE.MeshStandardMaterial({ color: '#e04a55', roughness: 0.5, transparent: true, opacity: 0.85 }), DRIFT);
drift.frustumCulled = false; scene.add(drift);
const driftState = Array.from({ length: DRIFT }, () => ({ z: 0, x: 0, y: 0, ph: 0, spin: 0, speed: 0, s: 1 }));
const SPECKS = 260;
const speckGeo = new THREE.BufferGeometry(); const speckPos = new Float32Array(SPECKS * 3);
speckGeo.setAttribute('position', new THREE.BufferAttribute(speckPos, 3));
const specks = new THREE.Points(speckGeo, new THREE.PointsMaterial({ color: '#ffd0c8', size: 0.12, transparent: true, opacity: 0.6 }));
specks.frustumCulled = false; scene.add(specks);

// ---------- game state ----------
let cur!: Seg;
// Arcade handling: heading (yaw) can swing past the direction you're actually moving (vel) when you drift.
const car = { z: 0, x: 0, lane: 1, roll: 0, yaw: 0, vel: 0, v: 0, camYaw: 0, steer: 0, hitT: 0, skidT: 0, drifting: false };
const input = { steer: 0, gas: 0, brake: 0, drift: false, keys: new Set<string>() };
let running = false, paused = false, over = false;
let lives = 3, cash = 0, deliveries = 0, trips = 0, streak = 0, turnsRight = 0, turnsTotal = 0;
let boost = 0, boostT = 0, shake = 0, flashT = 0;
let firstTrip = true, missedThisFare = false;
let recent: string[] = [];
const misses: { header: string; took: Ref; took_label: string; right: Ref; right_label: string; target: string }[] = [];
let tripLog: Ref[] = [];

const tierNow = () => (deliveries >= TIER_AT[3] ? 3 : deliveries >= TIER_AT[2] ? 2 : 1);
const speedNow = () => Math.min(30 + deliveries * 1.2, 46);
const junctionTime = () => clamp(3.4 - deliveries * 0.07, 2.4, 3.4);
function pickTarget() {
  const pool = ORGANS.filter((o) => o.tier <= tierNow() && !recent.includes(o.id));
  // New tiers' organs come up more often right after they unlock.
  const t = tierNow(), fresh = pool.filter((o) => o.tier === t);
  const from = t > 1 && fresh.length && Math.random() < 0.6 ? fresh : pool;
  const o = from[Math.floor(Math.random() * from.length)];
  recent = [o.id, ...recent].slice(0, 6);
  return o.id;
}

// ---------- HUD ----------
const ui = {
  dest: $('dest'), destK: $('destK'), where: $('where'), lives: $('lives'), cash: $('cash'),
  signs: $('signs'), sg: [...document.querySelectorAll<HTMLElement>('#signs .sg')],
  banner: $('banner'), log: $('log'), flash: $('flash'), stick: $('stick'),
};
function md(s: string) { // [[a:id|text]] → tappable bold term
  return s.replace(/\[\[([avo]:[^|\]]+)\|([^\]]+)\]\]/g, (_, r, t) => `<button class="t" data-r="${r}">${t}</button>`);
}
const link = (r: Ref, text?: string) => `[[${r}|${text ?? refName(r)}]]`;
function refName(r: Ref) {
  const [t, id] = r.split(':') as ['a' | 'v' | 'o', string];
  return t === 'a' ? A.get(id)!.name : t === 'v' ? veinName(id) : O.get(id)!.name;
}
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
function hud() {
  ui.lives.innerHTML = [0, 1, 2].map((i) => `<i class="${i < lives ? 'on' : ''}"></i>`).join('');
  ui.cash.textContent = '$' + cash;
}
/** Top of the screen: where you're going (big, green), where you are (white). */
function showSign() {
  const s = cur.state, n = cur.node, o = O.get(s.target)!;
  const [k, dest] = s.phase === 'art' || s.phase === 'organ' ? ['Drop O₂ at', o.name]
    : s.phase === 'loop' ? (s.k <= 1 ? ['Drop CO₂ at', 'Lungs'] : ['Next fare', o.name])
    : ['Take CO₂ home to', 'Right atrium'];
  ui.destK.textContent = k; ui.dest.textContent = dest;
  ui.where.textContent = roadOf(s);
  ui.where.className = cur.blood;
  if (n.kind === 'junction') {
    ui.signs.className = 'on ' + cur.blood;
    n.lanes.forEach((l, i) => {
      const g = ui.sg[i];
      g.classList.toggle('closed', !l);
      g.querySelector('.ar')!.textContent = !l ? '✕' : l.kind === 'merge' ? '⤴' : ARROWS[i];
      g.querySelector('.nm')!.textContent = l ? l.label : 'Closed';
    });
  } else ui.signs.className = '';
  hintHud();
}
const hintOn = () => gps === 'always' || firstTrip || (gps === 'miss' && missedThisFare);
function hintHud() {
  const n = cur.node, on = hintOn() && n.kind === 'junction';
  ui.sg.forEach((g, i) => g.classList.toggle('hint', on && n.kind === 'junction' && !!n.lanes[i]?.valid));
  cur.chevrons.forEach((cs) => cs.forEach((c) => (c.visible = on)));
}
/** Float each branch's name above its tube: spread out while far, sliding over its mouth as you close in. */
const projV = new THREE.Vector3();
function placeSigns() {
  const n = cur.node;
  if (n.kind !== 'junction' || !running) return;
  const W = stage.clientWidth, H = stage.clientHeight, dist = car.z - cur.z1;
  const w = Math.min(W / 3 - 8, 240), gap = w + 6;
  const topMin = topEl.offsetHeight - 6;
  const pts = n.lanes.map((_, i) => {
    projV.set(cur.x1 + LANE[i], mouthY(i) + MOUTH * 2 + 0.6, cur.z1).project(camera);
    return { x: ((projV.x + 1) / 2) * W, y: ((1 - projV.y) / 2) * H, ok: projV.z < 1 };
  });
  const xs = pts.map((p) => p.x);
  xs[1] = clamp(xs[1], 4 + w / 2 + gap, W - 4 - w / 2 - gap);
  xs[0] = Math.max(4 + w / 2, Math.min(xs[0], xs[1] - gap));
  xs[2] = Math.min(W - 4 - w / 2, Math.max(xs[2], xs[1] + gap));
  const fade = clamp((175 - dist) / 40, 0, 1) * clamp((dist - 3) / 8, 0, 1);
  ui.sg.forEach((g, i) => {
    const h = g.offsetHeight || 44;
    const y = clamp((pts[i].ok ? pts[i].y : H * 0.4) - h - 4, topMin, H * 0.62);
    g.style.width = `${w}px`;
    g.style.transform = `translate(${xs[i] - w / 2}px, ${y}px)`;
    g.style.opacity = String(fade);
  });
}
const topEl = document.querySelector<HTMLElement>('.top')!;
/** Which mouth the car is lined up with: the nearest open lane. */
function laneAt(n: Extract<RNode, { kind: 'junction' }>) {
  const dx = car.x - cur.x1;
  let best = -1, bd = Infinity;
  n.lanes.forEach((l, i) => { if (l && Math.abs(dx - LANE[i]) < bd) { bd = Math.abs(dx - LANE[i]); best = i; } });
  return best;
}

// ---------- passing a node ----------
function resolve() {
  const s = cur, n = s.node;
  buildKids(s);
  let next: Seg;
  if (n.kind === 'junction') {
    car.lane = laneAt(n);
    const took = n.lanes[car.lane];
    turnsTotal++;
    if (took?.valid) {
      next = s.kids![car.lane]!;
      turnsRight++; streak++; cash += 2;
      sfx.right(); flash('g');
      tripLog.push(took.ref);
      if (streak > 0 && streak % 3 === 0) startBoost();
    } else {
      // Wrong exit: lose a life, reroute onto the right road, keep driving.
      const options = n.lanes.map((l, i) => (l?.valid ? i : -1)).filter((i) => i >= 0);
      const pick = options.sort((a, b) => Math.abs(a - car.lane) - Math.abs(b - car.lane))[0];
      next = s.kids![pick]!;
      const right = n.lanes[pick]!;
      lives--; streak = 0; missedThisFare = true;
      sfx.wrong(); flash('r'); shake = 0.5;
      stage.classList.remove('mega');
      banner('Wrong exit · rerouting', 'bad', 1300);
      tripLog.push(right.ref);
      missNote(s.state, n, took, right);
      car.x = next.x0; car.yaw = car.vel = 0; // GPS reroute: jump into the right mouth (masked by the flash)
    }
  } else {
    next = s.kids![0]!;
    if (n.kind === 'gate') gate(n, s.state);
    else if (n.ref) banner(n.label.replace('Now entering', 'Now on'), 'pass', 1100);
    else banner(n.label, 'pass', 1100);
  }
  cur = next;
  buildKids(cur);
  // The road just driven and the branches not taken stay until they are well out of sight.
  behind.push({ seg: s, at: s.z1 - 30 });
  for (const k of s.kids!) if (k && k !== next) behind.push({ seg: k, at: s.z1 - LS - 40 });
  showSign(); hud();
  if (lives <= 0) gameOver();
}
const behind: { seg: Seg; at: number }[] = [];

function missNote(st: NavState, n: Extract<RNode, { kind: 'junction' }>, took: LaneInfo | null, right: LaneInfo) {
  const o = O.get(st.target)!;
  if (st.phase === 'vein') {
    const v = V.get(st.vein)!;
    log(`✗ ${link(`v:${v.id}`)} doesn't empty into ${took ? `the ${took.label}` : 'a closed lane'}. It drains into the ${link(right.ref, right.label)}.`, 'miss');
  } else if (!took) {
    log(`✗ That lane was closed. For ${link(`o:${o.id}`)} the road was ${link(right.ref, right.label)}.`, 'miss');
  } else {
    const leads = took.ref.startsWith('o:') ? '' : ` It leads to ${leadsTo(took.ref)}.`;
    log(`✗ ${link(took.ref, took.label)} doesn't reach the ${o.name.toLowerCase()}.${leads} Take ${link(right.ref, right.label)}${right.kind === 'continue' ? ' (keep going)' : ''}.`, 'miss');
  }
  misses.push({ header: n.header, took: took?.ref ?? right.ref, took_label: took?.label ?? 'closed lane', right: right.ref, right_label: right.label, target: st.target });
}
function leadsTo(r: Ref) {
  const [, id] = r.split(':');
  const set = [...reach(id)].map((x) => O.get(x)!.name.toLowerCase());
  const uniq = [...new Set(set)];
  return uniq.length > 3 ? uniq.slice(0, 3).join(', ') + ', …' : uniq.join(', ');
}

function gate(n: Extract<RNode, { kind: 'gate' }>, st: NavState) {
  const o = O.get(st.target)!;
  if (n.gate === 'organ') {
    deliveries++;
    const tip = 8 + Math.min(streak, 10);
    cash += tip;
    sfx.cash(); releasePassengers(); seatPassengers('CO2');
    banner(`Delivered to the ${o.name.toLowerCase()} <b>+$${tip}</b>`, 'gold', 1700);
    log(`✓ O₂ dropped at ${link(`o:${o.id}`)}. ${o.hook} Now take its CO₂ home.`, 'ok');
    if (deliveries === TIER_AT[2]) log('<b>Tier 2 unlocked:</b> coronary territories, nodes, colon, adrenals, retina, thyroid, posterior circulation and more.', 'tier');
    if (deliveries === TIER_AT[3]) log('<b>Tier 3 unlocked:</b> pancreas, arm and leg branches, pelvic floor, brainstem extras.', 'tier');
    missedThisFare = false;
  } else if (n.gate === 'ra') {
    trips++; sfx.whoosh();
    banner('Right atrium · on to the lungs', 'pass', 1300);
    log(`<b>Trip ${trips}: ${o.name}</b><br><small>Supply</small> ${supplyPath(o.id).map((id) => link(`a:${id}`)).join(' → ')}<br><small>Drainage</small> ${drainPath(o.id).map((id) => link(`v:${id}`)).join(' → ')}`, 'receipt');
    tripLog = []; firstTrip = false;
  } else {
    sfx.refuel(); releasePassengers(); seatPassengers('O2');
    banner(`Refueled with O₂ · next fare: <b>${o.name}</b>`, 'gold', 2200);
    log(`<b>Next fare:</b> O₂ to the ${o.name.toLowerCase()}.`, 'tier');
  }
}

function startBoost() {
  boostT = 2.8; sfx.whee();
  stage.classList.remove('mega'); void stage.offsetWidth; stage.classList.add('mega');
  banner(`${streak} in a row!`, 'rainbow', 1600);
}

// ---------- main loop ----------
let last = performance.now();
const tmpV = new THREE.Vector3();
function frame(now: number) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!running || paused) dt = 0;
  if (dt > 0) step(dt);
  draw(now / 1000, dt);
}
// Arcade driving: gas/brake change speed, steering swings the heading, drifting lets the heading
// run ahead of the direction of travel, walls bounce you back with a speed penalty.
function drive(dt: number) {
  // keyboard → analog input (smoothed so taps feel light and holds feel strong)
  const kL = input.keys.has('l'), kR = input.keys.has('r');
  if (kL || kR || !stickOn) input.steer += (((kR ? 1 : 0) - (kL ? 1 : 0)) - input.steer) * Math.min(1, dt * (kL || kR ? 7 : 10));
  if (!stickOn) { input.gas = input.keys.has('u') ? 1 : 0; input.brake = input.keys.has('d') ? 1 : 0; }
  const drift = input.drift || (input.brake > 0.5 && Math.abs(input.steer) > 0.5);
  if (drift && !car.drifting && car.v > 20) { sfx.skid(); car.skidT = 0.5; }
  car.drifting = drift;
  // speed
  const cruise = speedNow() * boost;
  const want = cruise * (1 + 0.45 * input.gas - 0.5 * input.brake) * (drift ? 0.92 : 1);
  car.v += (want - car.v) * Math.min(1, dt * (want > car.v ? 1.6 : 3));
  // steering
  const here = segAt(cur, car.z), ahead = segAt(cur, car.z - 2);
  const roadYaw = Math.atan2(ahead.x - here.x, 2);
  car.steer += (input.steer - car.steer) * Math.min(1, dt * 12);
  const rate = (drift ? 2.6 : 1.7) * (0.6 + 0.4 * Math.min(1, car.v / 30));
  car.yaw += car.steer * rate * dt;
  if (Math.abs(car.steer) < 0.08) car.yaw += (roadYaw - car.yaw) * Math.min(1, dt * 1.6); // gentle self-centering
  car.yaw = clamp(car.yaw, roadYaw - 0.75, roadYaw + 0.75);
  const grip = drift ? 2.2 : 9;
  car.vel += (car.yaw - car.vel) * Math.min(1, dt * grip);
  const prevX = car.x;
  car.x += Math.sin(car.vel) * car.v * dt;
  car.z -= Math.max(0.35, Math.cos(car.vel)) * car.v * dt;
  let guard = 0;
  while (car.z <= cur.z1 && guard++ < 4 && !over) resolve();
  // walls
  const c = segAt(cur, car.z), lim = Math.max(0.15, c.a * 0.9 - 1.35);
  const off = car.x - c.x;
  if (Math.abs(off) > lim) {
    car.x = c.x + Math.sign(off) * lim;
    const hard = Math.abs(car.vel - roadYaw);
    car.vel = car.yaw = roadYaw - Math.sign(off) * 0.12;
    if (hard > 0.12 && car.hitT <= 0) { car.v *= 0.82; shake = Math.max(shake, 0.25); sfx.bump(); car.hitT = 0.35; }
  }
  car.hitT -= dt; car.skidT -= dt;
  const latV = (car.x - prevX) / Math.max(dt, 1e-3);
  car.roll += (clamp(-car.steer * 0.22 - latV * 0.004, -0.35, 0.35) - car.roll) * Math.min(1, dt * 8);
  engine(car.v / 40, input.gas);
}
function step(dt: number) {
  boostT = Math.max(0, boostT - dt);
  if (boostT === 0) stage.classList.remove('mega');
  const loopBoost = cur.state.phase === 'loop' ? 1.35 : 1;
  const targetBoost = (boostT > 0 ? 1.3 : 1) * loopBoost;
  boost += (targetBoost - boost) * Math.min(1, dt * 3);
  drive(dt);
  // flying passengers
  for (let i = flyers.length - 1; i >= 0; i--) {
    const f = flyers[i]; f.life -= dt; f.v.y -= 9 * dt; f.o.position.addScaledVector(f.v, dt); f.o.scale.setScalar(Math.max(0.01, f.life));
    if (f.life <= 0) { f.o.removeFromParent(); flyers.splice(i, 1); }
  }
  shake = Math.max(0, shake - dt);
  // body color follows the blood
  bodyMat.color.lerp(passengers.children[0]?.children.length === 2 ? BODY.oxy : BODY.deoxy, Math.min(1, dt * 3));
  fogColor.lerp(FOG[cur.blood], Math.min(1, dt * 2.5));
  // retire segments well behind the car
  for (let i = behind.length - 1; i >= 0; i--) if (car.z < behind[i].at) { disposeGroup(behind[i].seg.group); behind.splice(i, 1); }
}
function draw(t: number, dt: number) {
  const c = segAt(cur, car.z);
  const dx = car.x - c.x, y = c.y + floorY(dx, c.a, c.b);
  taxi.position.set(car.x, y + Math.sin(t * 7) * 0.04, car.z);
  taxi.rotation.set(0, -car.yaw - (car.drifting ? (car.yaw - car.vel) * 0.8 : 0), clamp(car.roll + Math.atan2(-(floorY(dx + 0.5, c.a, c.b) - floorY(dx - 0.5, c.a, c.b)), 1) * 0.6, -0.5, 0.5), 'YXZ');
  for (const w of taxi.children) if (w.name === 'wheel') w.rotation.x -= dt * car.v * 2;
  passengers.children.forEach((p) => { p.position.y = 1.12 + Math.sin(t * 5 + p.userData.phase) * 0.06; p.rotation.y += dt * 1.5; });
  // camera
  const sh = shake > 0 ? shake * 0.6 : 0;
  const ahead = segAt(cur, car.z - 14);
  const roadYaw = Math.atan2(segAt(cur, car.z - 3).x - c.x, 3);
  car.camYaw += ((car.vel * 0.55 + roadYaw * 0.45) - car.camYaw) * Math.min(1, dt * 4 || 1);
  const back = 8, fx = Math.sin(car.camYaw), fz = -Math.cos(car.camYaw);
  const camX = car.x - fx * back, camZ = car.z - fz * back;
  const cc = segAt(cur, camZ), climX = Math.max(0.5, cc.a * 0.8 - 1);
  camera.position.set(clamp(camX, cc.x - climX, cc.x + climX) + (Math.random() - 0.5) * sh, y + 3.4 + (Math.random() - 0.5) * sh, camZ);
  camera.lookAt(tmpV.set(car.x * 0.7 + ahead.x * 0.3 + fx * 6, y + 1.1, car.z + fz * 10));
  const fovT = (camera.aspect < 0.9 ? 74 : 62) + clamp((car.v / Math.max(1, speedNow()) - 1) * 22, -4, 12);
  if (Math.abs(camera.fov - fovT) > 0.2) { camera.fov += (fovT - camera.fov) * Math.min(1, dt * 3 || 1); camera.updateProjectionMatrix(); }
  headlight.position.set(car.x, y + 2.5, car.z - 3);
  sun.position.set(car.x + 4, 14, car.z + 8); sun.target.position.set(car.x, 0, car.z - 10);
  // trail
  trailHist.unshift(new THREE.Vector3(car.x, y + 0.7, car.z + 1.1));
  if (trailHist.length > TRAIL_N) trailHist.length = TRAIL_N;
  trailMat.opacity += ((boostT > 0 ? 0.85 : 0) - trailMat.opacity) * Math.min(1, dt * 4 || 0);
  for (let i = 0; i < TRAIL_N; i++) {
    const p = trailHist[Math.min(i, trailHist.length - 1)], w = 0.55 * (1 - i / TRAIL_N);
    trailPos.set([p.x - w, p.y + Math.sin(i * 0.5 + t * 8) * 0.15, p.z + i * 0.0], i * 6);
    trailPos.set([p.x + w, p.y + Math.sin(i * 0.5 + t * 8) * 0.15, p.z], i * 6 + 3);
  }
  trailGeo.attributes.position.needsUpdate = true;
  // drifting cells: recycle ahead of the car, slower than the taxi (they flow with us)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
  driftState.forEach((d, i) => {
    if (d.z === 0 || d.z > car.z + 3) {
      d.z = car.z - 30 - Math.random() * 90; d.ph = Math.random() * Math.PI * 2; d.speed = 0.35 + Math.random() * 0.3;
      d.spin = Math.random() * Math.PI; d.s = 0.55 + Math.random() * 0.5;
    }
    d.z -= car.v * d.speed * dt;
    const g = segAt(cur, Math.max(d.z, cur.z1));
    const ang = Math.PI * 0.55 + Math.sin(d.ph) * Math.PI * 0.42; // upper part of the vessel
    d.x = g.x + Math.sin(ang + Math.PI) * g.a * 0.78 * Math.sign(Math.cos(d.ph) || 1);
    d.y = g.y + g.b - g.b * 0.78 * Math.cos(ang);
    d.spin += dt * 0.8;
    e.set(d.spin, d.ph, d.spin * 0.5); q.setFromEuler(e); sc.setScalar(d.s);
    m.compose(tmpV.set(d.x, d.y, d.z), q, sc); drift.setMatrixAt(i, m);
  });
  drift.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < SPECKS; i++) {
    let z = speckPos[i * 3 + 2];
    if (z === 0 || z > car.z + 6) {
      z = car.z - Math.random() * 100;
      const g = segAt(cur, Math.max(z, cur.z1)), ang = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.9;
      speckPos[i * 3] = g.x + Math.sin(ang) * g.a * r; speckPos[i * 3 + 1] = g.y + g.b - Math.cos(ang) * g.b * r;
    }
    speckPos[i * 3 + 2] = z - speedNow() * 0.2 * dt;
  }
  speckGeo.attributes.position.needsUpdate = true;
  renderer.render(scene, camera);
  placeSigns();
}

// ---------- cards (bottom sheet) ----------
function openCard(r: Ref) {
  const [t, id] = r.split(':') as ['a' | 'v' | 'o', string];
  let html = '';
  if (t === 'a') {
    const a = A.get(id)!;
    const feeds = [...new Set([...reach(id)].map((o) => O.get(o)!.name))];
    html = `<p class="k art">Artery</p><h3 id="shT">${a.name}</h3><p>${a.fact}</p><p><small>Feeds</small> ${feeds.map((f) => f).join(' · ')}</p>`
      + `<p><small>Route from the heart</small> ${pathTo(id).map((x) => link(`a:${x}`)).join(' → ')}</p>`
      + (a.flag ? `<p class="flag">Check: ${a.flag}</p>` : '');
  } else if (t === 'v') {
    const v = V.get(id), ch = CHAMBERS[id];
    if (v) html = `<p class="k vein">Vein</p><h3 id="shT">${v.name}</h3><p>${v.fact}</p><p><small>Empties into</small> ${v.via ? v.via + ' → ' : ''}${link(`v:${v.into}`)}</p>` + (v.flag ? `<p class="flag">Check: ${v.flag}</p>` : '');
    else html = `<p class="k vein">Chamber</p><h3 id="shT">${ch.name}</h3><p>${ch.fact}</p>`;
  } else {
    const o = O.get(id)!;
    html = `<p class="k org">${o.region}</p><h3 id="shT">${o.name}</h3><p>${o.hook}</p>`
      + `<p><small>Supply</small> ${supplyPath(id).map((x) => link(`a:${x}`)).join(' → ')}</p>`
      + `<p><small>Drainage</small> ${drainPath(id).map((x) => link(`v:${x}`)).join(' → ')}</p>`
      + (o.flag ? `<p class="flag">Check: ${o.flag}</p>` : '');
  }
  $('shBody').innerHTML = md(html);
  $('sheet').hidden = false;
  if (running && !over) setPaused(true);
}
/** Arteries from the aortic valve down to this artery. */
function pathTo(id: string): string[] {
  const organ = [...reach(id)][0];
  const full = supplyPath(organ);
  const k = full.indexOf(id);
  return k >= 0 ? full.slice(0, k + 1) : [id];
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
  for (const g of [...world.children]) disposeGroup(g);
  behind.length = 0;
  lives = 3; cash = 0; deliveries = 0; trips = 0; streak = 0; turnsRight = 0; turnsTotal = 0;
  boost = 1; boostT = 0; missedThisFare = false; firstTrip = store.get('played', 0) === 0; recent = []; misses.length = 0; tripLog = [];
  car.z = 0; car.x = 0; car.lane = 1; car.roll = 0; car.yaw = car.vel = car.camYaw = car.steer = 0; car.v = speedNow();
  seatPassengers('O2'); bodyMat.color.copy(BODY.oxy);
  driftState.forEach((d) => (d.z = 0)); speckPos.fill(0); trailHist.length = 0;
  ui.log.innerHTML = '<li class="empty">Wrong exits and trip receipts land here. Tap a bold name for its card.</li>';
}
function start() {
  audio();
  reset();
  const target = pickTarget();
  cur = buildSeg({ x: 0, z: 30 }, -1, startState(target));
  buildKids(cur);
  running = true; paused = false; over = false;
  ['ovMenu', 'ovOver'].forEach((id) => $(id).classList.remove('on'));
  showSign(); hud();
  log(`<b>Fare:</b> O₂ to the ${O.get(target)!.name.toLowerCase()}. Steer into the tunnel mouth under the right sign. ${matchMedia('(pointer: coarse)').matches ? 'Drag anywhere on the road: left/right steers, up is gas, down brakes.' : '← → steer, ↑ gas, ↓ brake, Space drifts.'}`, 'tier');
  if (firstTrip) log('First trip: green arrows show the way. After this they only light up once you take a wrong exit (change it in the menu).');
  store.set('played', store.get('played', 0) + 1);
}
function gameOver() {
  over = true; running = false;
  stage.classList.remove('mega');
  if (cash > best) { best = cash; store.set('best', best); }
  const uniq = [...new Map(misses.map((m) => [m.header + m.right, m])).values()];
  $('ovOver').innerHTML = md(`<div class="box"><h2>Shift over</h2>
    <div class="stats"><div><small>Fares</small><b>$${cash}</b></div><div><small>Drop-offs</small><b>${deliveries}</b></div><div><small>Turns right</small><b>${turnsRight}/${turnsTotal}</b></div><div><small>Best</small><b>$${best}</b></div></div>
    ${uniq.length ? `<h4>Roads to review</h4><ul class="rev">${uniq.map((m) => `<li>At <b>${m.header.replace('empties into…', '')}</b> for ${link(`o:${m.target}`)}: took ${link(m.took, m.took_label)}, needed ${link(m.right, m.right_label)}</li>`).join('')}</ul>` : '<p>No wrong exits. Clean shift!</p>'}
    <div class="row"><button class="btn go" id="bAgain">Drive again (Space)</button><button class="btn" id="bMenu">Menu</button></div></div>`);
  $('ovOver').classList.add('on');
  $('bAgain').onclick = start;
  $('bMenu').onclick = () => { $('ovOver').classList.remove('on'); $('ovMenu').classList.add('on'); };
  $('best').textContent = `Best: $${best}`;
}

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
  if (KEYMAP[k]) { e.preventDefault(); input.keys.add(KEYMAP[k]); }
  if (k === ' ' || k === 'Shift') { e.preventDefault(); input.drift = true; }
});
addEventListener('keyup', (e) => {
  if (KEYMAP[e.key]) input.keys.delete(KEYMAP[e.key]);
  if (e.key === ' ' || e.key === 'Shift') input.drift = false;
});
addEventListener('blur', () => { input.keys.clear(); input.drift = false; });
// Floating joystick: put a thumb down anywhere on the road and drag.
let stickOn = false, stickId = -1, sx = 0, sy = 0;
const STICK_R = 56;
stage.addEventListener('pointerdown', (e) => {
  if ((e.target as HTMLElement).closest('button') || !running || paused) return;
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
$('bStart').onclick = start;
$('bQuit').onclick = () => { setPaused(false); gameOver(); };
$('bResume').onclick = () => setPaused(false);
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });
for (const r of document.querySelectorAll<HTMLInputElement>('input[name=gps]')) {
  r.checked = r.value === gps;
  r.onchange = () => { gps = r.value as Gps; store.set('gps', gps); };
}
$('best').textContent = `Best: $${best}`;

// Idle scene behind the menu: a straight road to look at.
reset();
cur = buildSeg({ x: 0, z: 30 }, -1, startState(ORGANS[0].id));
resize();
requestAnimationFrame(frame);

// Debug hook for automated play-tests (no effect on play).
(window as unknown as { vt: unknown }).vt = { get state() { return { lane: car.lane, x: car.x, node: cur.node, z: car.z, z1: cur.z1, lives, deliveries, trips, cash, running, phase: cur.state.phase, target: cur.state.target }; }, steer: (v: number) => (input.steer = v), key: (k: string, on: boolean) => (on ? input.keys.add(k) : input.keys.delete(k)), get car() { return { ...car }; }, x1: () => cur.x1 };
