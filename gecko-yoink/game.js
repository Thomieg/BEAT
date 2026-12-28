// Gecko Yoink: throw the gecko overhand into a maze, then drag him home. The floor is the x/y plane, z is up.
import * as T from './three.module.min.js';
import { Gecko, SKINS } from './gecko.js';
import { make, geo, mat, SMASH, allNames } from './props.js';
import { ROOMS } from './rooms.js';
import { snd, play } from './sound.js';

const $ = i => document.getElementById(i), R = Math.random, rnd = (a, b) => a + R() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, pick = a => a[Math.floor(R() * a.length)], ease = k => k * k * (3 - 2 * k);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEY = 'gecko-yoink', save = { best: 0, bugs: 0, skin: 0, sound: true, tips: {} };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
snd.set(save.sound);

// ---------- tuning
const C = 2.4, WT = .5, S = .7, RAD = .5, SPEED = 10.5, LIVES = 3;
const roboSpeed = l => Math.min(4.9, 1.9 + l * .22), roboCount = l => l < 4 ? 1 : l < 8 ? 2 : 3;

// ---------- renderer
const ren = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .5, 160);
{ const s = new T.Scene(), b = (c, i, x, y, z, w, h, d) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); s.add(m); };
  s.background = new T.Color('#6d6a78'); b('#fff4e0', 7, -5, 7, 7, 5, 4, .5); b('#ffffff', 5, 6, 5, 8, 2, 6, .5); b('#ffc9a0', 2, 0, -9, 4, 14, 2, 8); b('#a8d8ff', 2.4, 9, 0, 0, .5, 9, 6);
  scene.environment = new T.PMREMGenerator(ren).fromScene(s, .04).texture; scene.environmentIntensity = .6; }
const sun = new T.DirectionalLight('#fff', 2.5), hemi = new T.HemisphereLight('#fff', '#a08070', .9); hemi.position.set(0, 0, 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 4; scene.add(sun, sun.target, hemi);
let quality = 2, W = 1, HT = 1;
function size() { W = innerWidth; HT = innerHeight; ren.setPixelRatio(Math.min(devicePixelRatio, [1, 1.5, 2][quality])); ren.setSize(W, HT, false); cam.aspect = W / HT; cam.updateProjectionMatrix(); if (B) fit(); }
let B = null; // the current board

const gk = new Gecko(scene); if (SKINS[save.skin].need > save.bugs) save.skin = 0; gk.skin(save.skin);
// ---------- small effects
const dummy = new T.Object3D(), col = new T.Color();
class Bits { // instanced chunks
  constructor(g, m, n) { this.m = new T.InstancedMesh(g, m, n); this.m.frustumCulled = false; this.a = []; this.n = n; this.m.count = 0; this.m.setColorAt(0, col); scene.add(this.m); }
  add(x, y, z, vx, vy, vz, s, c, life = 1.2, g = 24, grow = 0) { if (this.a.length >= this.n) this.a.shift(); this.a.push({ x, y, z, vx, vy, vz, s, c: new T.Color(c), life, t: 0, g, grow, a: R() * 6, b: R() * 6, w: rnd(-9, 9) }); }
  step(dt) { this.a = this.a.filter(p => (p.t += dt) < p.life); this.a.forEach((p, i) => { p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.z < .1) { p.z = .1; p.vz *= -.3; } dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.a + p.t * p.w, p.b + p.t * p.w, 0); const k = p.t / p.life; dummy.scale.setScalar(Math.max(.001, p.s * (p.grow ? (.3 + k * p.grow) * (1 - k) * 2 : Math.min(1, (1 - k) * 3)))); dummy.updateMatrix(); this.m.setMatrixAt(i, dummy.matrix); this.m.setColorAt(i, p.c); }); this.m.count = this.a.length; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; }
}
const chunkG = new T.TetrahedronGeometry(.3); chunkG.scale(1, .8, .45);
const chunks = new Bits(chunkG, new T.MeshStandardMaterial({ roughness: .3 }), 220), drops = new Bits(new T.SphereGeometry(.2, 10, 8), new T.MeshStandardMaterial({ roughness: .1 }), 160), puffs = new Bits(new T.SphereGeometry(.5, 10, 8), new T.MeshBasicMaterial({ transparent: true, opacity: .5, depthWrite: false }), 90);
const canvasTex = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
const gooT = canvasTex(256, (x, n) => { x.fillStyle = '#fff'; x.translate(n / 2, n / 2); x.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 2, r = 62 + 20 * Math.sin(a * 7) + 12 * Math.sin(a * 11 + 1) + 8 * Math.sin(a * 3); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); for (let i = 0; i < 12; i++) { const a = i * .54, r = 98 + (i * 37 % 20); x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 4 + i * 7 % 8, 0, 7); x.fill(); } });
const goo = []; for (let i = 0; i < 40; i++) { const m = new T.Mesh(new T.PlaneGeometry(4.4, 4.4), new T.MeshStandardMaterial({ map: gooT, transparent: true, depthWrite: false, roughness: .08, polygonOffset: true, polygonOffsetFactor: -4 })); m.visible = false; m.receiveShadow = true; scene.add(m); goo.push(m); } let gi = 0;
function print(x, y, z, a, s = 1) { const m = goo[gi++ % goo.length]; m.visible = true; m.position.set(x, y, z + .02 + (gi % 9) * .002); m.rotation.z = a + R() * 6; m.material.color.set(gk.color); m.material.opacity = .5; m.scale.setScalar(s * .1); m.userData.s = s; }
const trail = new Bits(new T.SphereGeometry(.24, 10, 8), new T.MeshBasicMaterial({ toneMapped: false }), 90);

const v3 = new T.Vector3();
const toScreen = (x, y, z = 0) => { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * HT]; };
function pop(text, x, y, c = '#fff', big) { const [a, b] = toScreen(x, y, 1), e = document.createElement('div'); e.className = 'pop' + (big ? ' big' : ''); e.textContent = text; e.style.cssText = `left:${clamp(a, big ? 130 : 40, W - (big ? 130 : 40))}px;top:${clamp(b, 120, HT - 40)}px;color:${c};--r:${rnd(-9, 9)}deg`; $('pops').append(e); setTimeout(() => e.remove(), big ? 1000 : 800); }
const buzz = p => { try { navigator.vibrate?.(p); } catch {} };

const glove = make('glove'); scene.add(glove);
const wave = new T.Mesh(new T.RingGeometry(.8, 1, 48), new T.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false, toneMapped: false })); wave.visible = false; scene.add(wave);
const mark = new T.Mesh(new T.CircleGeometry(1.1, 32), new T.MeshBasicMaterial({ color: '#1a0a20', transparent: true, opacity: 0, depthWrite: false })); mark.position.z = .04; scene.add(mark);
const paw = make('bigpaw'); paw.visible = false; scene.add(paw); const bowl = make('bowl'); scene.add(bowl);

// ---------- building a maze
const texs = ROOMS.map(r => ({ f: r.floor(), w: r.wall() }));
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
function build(l) {
  if (B) { scene.remove(B.g); B.own.forEach(o => o.dispose()); loot.forEach(o => scene.remove(o.m)); robots.forEach(o => scene.remove(o.m)); }
  const nx = l < 3 ? 5 : l < 7 ? 6 : 7, ny = Math.min(11, 6 + l), th = Math.floor((l - 1) / 2) % ROOMS.length, d = ROOMS[th], g = new T.Group(); scene.add(g);
  B = { l, nx, ny, th, d, g, own: [], home: Math.floor(nx / 2), open: [], walls: [], w: nx * C, h: ny * C, rise: 0 };
  for (let i = 0; i < nx * ny; i++) B.open.push([0, 0, 0, 0]);
  const id = (i, j) => i + j * nx, inb = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny, link = (i, j, k) => { B.open[id(i, j)][k] = 1; B.open[id(i + DIR[k][0], j + DIR[k][1])][(k + 2) % 4] = 1; };
  const seen = new Set([id(B.home, 0)]), st = [[B.home, 0]];
  while (st.length) { const [i, j] = st[st.length - 1], o = [0, 1, 2, 3].filter(k => inb(i + DIR[k][0], j + DIR[k][1]) && !seen.has(id(i + DIR[k][0], j + DIR[k][1]))); if (!o.length) { st.pop(); continue; } const k = pick(o); link(i, j, k); const n = [i + DIR[k][0], j + DIR[k][1]]; seen.add(id(...n)); st.push(n); }
  // open up most dead ends so a chase always has a way out; the rest hide something big
  B.ends = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (B.open[id(i, j)].reduce((a, b) => a + b) === 1 && !(i === B.home && !j)) { const o = [0, 1, 2, 3].filter(k => !B.open[id(i, j)][k] && inb(i + DIR[k][0], j + DIR[k][1])); if (R() < .62 && o.length) link(i, j, pick(o)); else B.ends.push(id(i, j)); }
  const wall = (x, y, v, inner, cells) => B.walls.push({ x, y, v, inner, cells, hw: v ? WT / 2 : (C + WT) / 2, hh: v ? (C + WT) / 2 : WT / 2, on: true });
  const X = i => (i - (nx - 1) / 2) * C, Y = j => (j + .5) * C; B.X = X; B.Y = Y; B.id = id; B.inb = inb;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const o = B.open[id(i, j)]; if (!o[0]) wall(X(i) + C / 2, Y(j), 1, i < nx - 1, [i, j, 0]); if (!o[1]) wall(X(i), Y(j) + C / 2, 0, j < ny - 1, [i, j, 1]); if (!i) wall(X(i) - C / 2, Y(j), 1, 0); if (!j && i !== B.home) wall(X(i), 0, 0, 0); }
  const wm = B.wm = new T.InstancedMesh(geo('w' + th), mat, B.walls.length), pm = B.pm = new T.InstancedMesh(geo('p' + th), mat, (nx + 1) * (ny + 1)); for (const m of [wm, pm]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); B.own.push(m); }
  const tx = texs[th], floor = new T.Mesh(new T.PlaneGeometry(90, 90), new T.MeshStandardMaterial({ map: tx.f, roughness: .6 })); tx.f.repeat.set(90 / 7.2, 90 / 7.2); floor.position.set(0, 12, 0); floor.receiveShadow = true; g.add(floor); B.own.push(floor.geometry, floor.material);
  B.back = B.h + 2.6; const back = new T.Group(); back.rotation.x = Math.PI / 2; back.position.set(0, B.back, 0); g.add(back);
  const wl = new T.Mesh(new T.PlaneGeometry(90, 40), new T.MeshStandardMaterial({ map: tx.w, roughness: .8 })); tx.w.repeat.set(90 / 7, 40 / 7); wl.position.y = 20; wl.receiveShadow = true; back.add(wl); B.own.push(wl.geometry, wl.material);
  const fu = make(d.f); back.add(fu); for (const s of [-1, 1]) { const m = make(s < 0 ? 'window' : 'windowN'); m.position.set(s * 12.5, 9.5, 0); back.add(m); }
  B.deco = d.deco.map((n, i) => { const m = make(n); m.scale.setScalar(1.35); m.position.set(-6 + i * 4, 9.6 + (i % 2) * 2, 0); back.add(m); return { m, n, x: -6 + i * 4, z: 9.6 + (i % 2) * 2 }; });
  bowl.position.set(X(B.home) + 3.1, -2.5, 0);
  // treats
  loot = []; const small = ['gum', 'gum2', 'gum3', 'coin'], put = (c, n, v) => { const m = make(n); m.castShadow = false; m.position.set(X(c % nx), Y(Math.floor(c / nx)), 0); scene.add(m); loot.push({ m, n, v, x: m.position.x, y: m.position.y, t: R() * 6, s: 0 }); };
  const big = pick(['cookie', 'donut', 'gem']); for (let c = 0; c < nx * ny; c++) { if (B.ends.includes(c)) put(c, pick(['cookie', 'donut', 'gem', big]), 5); else if (R() < .5) put(c, pick(small), 1); }
  B.chili = null; if (l > 1 && R() < .8) { const c = Math.floor(rnd(.35, .8) * ny) * nx + Math.floor(R() * nx), o = loot.find(o => o.x === X(c % nx) && o.y === Y(Math.floor(c / nx))); if (o) { scene.remove(o.m); loot.splice(loot.indexOf(o), 1); } put(c, 'chili', 0); B.chili = loot[loot.length - 1]; }
  robots = []; place(); fit(); const L = new T.Color(d.light); sun.color.copy(L); Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 24, bottom: -20, near: 1, far: 90 }); sun.shadow.camera.updateProjectionMatrix(); sun.position.set(-13, B.h / 2 - 9, 34); sun.target.position.set(0, B.h / 2, 0); scene.background = new T.Color(d.light);
}
const Q0 = new T.Quaternion(), QV = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI / 2), M = new T.Matrix4(), P = new T.Vector3(), SC = new T.Vector3();
function place() { // walls pop up row by row
  B.walls.forEach((w, i) => { const k = w.on ? clamp(B.rise * 2.2 - w.y / B.h * 1.2, 0, 1) : 0, z = k ? k * (1 + .5 * Math.sin(k * Math.PI)) : .0001; B.wm.setMatrixAt(i, M.compose(P.set(w.x, w.y, 0), w.v ? QV : Q0, SC.set(k ? 1 : .0001, k ? 1 : .0001, z))); });
  let n = 0; for (let j = 0; j <= B.ny; j++) for (let i = 0; i <= B.nx; i++) { const x = B.X(i) - C / 2, y = j * C, on = B.walls.some(w => w.on && Math.abs(w.x - x) + Math.abs(w.y - y) < C * .6), k = on ? clamp(B.rise * 2.2 - y / B.h * 1.2, 0, 1) : 0; B.pm.setMatrixAt(n++, M.compose(P.set(x, y, 0), Q0, SC.set(k ? 1 : .0001, k ? 1 : .0001, Math.max(.0001, k * (1 + .4 * Math.sin(k * Math.PI)))))); }
  B.wm.instanceMatrix.needsUpdate = B.pm.instanceMatrix.needsUpdate = true;
}

// ---------- cameras: one behind the thrower, one above the maze
const camA = { p: new T.Vector3(0, -15, 15), l: new T.Vector3(0, 9, 0), f: 50 }, camB = { p: new T.Vector3(), l: new T.Vector3(), f: 32 }; let camK = 0, camT = 0, shake = 0;
function aimCam(k, j = 0) { const e = ease(k); cam.fov = lerp(camA.f, camB.f, e); cam.updateProjectionMatrix(); cam.position.lerpVectors(camA.p, camB.p, e).add(v3.set(rnd(-j, j), rnd(-j, j), 0)); cam.up.set(0, 1, 0); cam.lookAt(v4.lerpVectors(camA.l, camB.l, e)); cam.updateMatrixWorld(); }
const v4 = new T.Vector3();
function fit() { // back the camera off until the whole maze and the bowl are on screen
  const cy = B.h / 2 - .9, a = .3; for (let d = 14; d < 120; d += .5) { camB.p.set(0, cy - Math.sin(a) * d, Math.cos(a) * d); camB.l.set(0, cy, 0); aimCam(1); const n = (x, y, z) => v3.set(x, y, z).project(cam), top = n(0, B.h + .3, 1).y, bot = n(0, -4.2, 0).y, sd = Math.max(n(B.w / 2 + .5, B.h, 1).x, n(B.w / 2 + .5, 0, 1).x, .1); if (top < 1 - 2 * Math.min(.14, 104 / HT) && bot > -.985 && sd < .97) { camB.d = d; break; } }
  aimCam(1); const a0 = v3.set(0, B.h / 2, 0).project(cam).x, a1 = v3.set(1, B.h / 2, 0).project(cam).x; B.upp = 1 / ((a1 - a0) / 2 * W); aimCam(ease(camK));
}

// ---------- state
let loot = [], robots = [], chain = [], hist = [], drag = null;
const s = { mode: 'menu', st: 'hold', score: 0, level: 1, lives: LIVES, t: 0, freeze: 0, mult: 1, got: 0, x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, hot: 0, stun: 0 };
const TILT = Math.atan2(24, 15), hand = { x: 0, y: 0, vx: 0, vy: 0, th: 0, om: 0, px: 0, py: 0 };
build(1); size();
function add(n, x, y, c) { s.score += n; pop('+' + n, x, y, c); const e = $('score'); e.textContent = s.score; e.classList.remove('b'); void e.offsetWidth; e.classList.add('b'); }
function tip(id, text, d = 3) { if (id && save.tips[id]) return; if (id) { save.tips[id] = 1; keep(); } $('tip').textContent = text; $('tip').classList.add('on'); clearTimeout(tip.t); tip.t = setTimeout(() => $('tip').classList.remove('on'), d * 1000); }
const GEK = c => `<svg viewBox="0 0 27 34" class="${c}"><path d="M13.5 3c4 0 5 3 5 6l4-2 2 3-5 4v5l5 3-1 4-6-2c-1 4-2 7-5 8-2-1-3-4-4-8l-6 2-1-4 5-3v-5l-5-4 2-3 4 2c0-3 1-6 6-6Z" fill="${gk.color}" stroke="#2b1230" stroke-width="2.5" stroke-linejoin="round"/><circle cx="10.5" cy="9" r="2.2" fill="#fff"/><circle cx="16.5" cy="9" r="2.2" fill="#fff"/></svg>`;
const lives = () => $('lives').innerHTML = [0, 1, 2].map(i => GEK(i < s.lives ? '' : 'off')).join('');
function menu() {
  $('best').textContent = save.best ? `Best ${save.best}  ·  ${save.bugs} treats brought home` : '';
  $('skins').replaceChildren(...SKINS.map((k, i) => { const b = document.createElement('button'), no = k.need > save.bugs; b.style.background = `radial-gradient(circle at 60% 70%,${k.c} 0 18%,transparent 19%),linear-gradient(150deg,${k.b},${k.a} 55%)`; b.disabled = no; b.ariaLabel = no ? `${k.name}, unlocks at ${k.need} treats` : k.name; b.setAttribute('aria-pressed', i === save.skin); if (no) b.textContent = k.need; b.onclick = () => { save.skin = i; keep(); gk.skin(i); hand.om += 6; snd.start(); play('splat', .3); menu(); }; return b; }));
}
function reset() { Object.assign(s, { mode: 'menu', score: 0, level: 1, lives: LIVES, got: 0, total: 0, snap: 1 }); $('over').hidden = true; $('score').hidden = $('lives').hidden = true; $('menu').classList.remove('off'); snd.mood(0); round(); menu(); }
function round() { // back in the hand, fresh maze ahead
  clearChain(); build(s.level); s.st = 'hold'; s.hot = 0; s.stun = 0; s.mult = 1; camT = 0; gk.fear = 0; gk.u.heat.value = 0; gk.letGo(); gk.drag.set(0, 0, 0); gk.scale = S; gk.lid = 0; s.pawT = 5; s.paw = null; paw.visible = false; mark.material.opacity = 0; drag = null; hand.th = .25; hand.om = 0; s.fresh = 1; s.robo = 0; snd.stretch(0); $('combo').textContent = '';
  if (s.mode === 'play') banner(s.level % 2 ? B.d.name : `Maze ${s.level}`);
}
function banner(t) { const b = document.createElement('b'); b.className = 'o'; b.textContent = t; $('room').replaceChildren(b); }
function clearChain() { chain.forEach(o => scene.remove(o.m)); chain = []; hist = []; }

// ---------- throwing
const ray = new T.Raycaster(), HD = 11; const fwd = () => v4.copy(camA.l).sub(camA.p).normalize();
function handWorld(px, py, out) { const h = Math.tan(camA.f * Math.PI / 360) * HD, u = v3.set(0, Math.sin(TILT) ? 15 : 0, 24).normalize(); out.copy(camA.p).addScaledVector(fwd(), HD); out.x += px * h * cam.aspect; out.addScaledVector(u, py * h); return out; }
const TAIL = new T.Vector3(.55, -2.3, .1), HP = new T.Vector3();
function hold(dt) {
  const h = Math.tan(camA.f * Math.PI / 360) * HD, rx = 0, ry = s.mode === 'menu' ? .13 : .2, tx = drag ? clamp((drag.cx / W * 2 - 1), -.9, .9) : rx, ty = drag ? clamp(1 - drag.cy / HT * 2 + .06, -.85, .9) : ry + Math.sin(s.t * 1.6) * .012;
  const ox = hand.x, oy = hand.y, k = 1 - Math.exp(-dt * (drag ? 30 : 9)); hand.x = lerp(hand.x, tx, k); hand.y = lerp(hand.y, ty, k); if (s.fresh) { hand.x = tx; hand.y = ty - .9; hand.vx = hand.vy = 0; s.fresh = 0; }
  const vx = (hand.x - ox) * h * cam.aspect / dt, vy = (hand.y - oy) * h / dt, ax = clamp((vx - hand.vx) / dt, -260, 260), ay = clamp((vy - hand.vy) / dt, -260, 260); hand.vx = vx; hand.vy = vy;
  const L = 1.5; hand.om += (-(30 + ay) / L * Math.sin(hand.th) - ax / L * Math.cos(hand.th) - hand.om * 2.2) * dt; hand.om = clamp(hand.om, -16, 16); hand.th += hand.om * dt; if (!drag) hand.om += Math.sin(s.t * 2.1) * .06;
  handWorld(hand.x, hand.y, HP); gk.tilt = TILT; gk.flip = 0; gk.angle = Math.PI + hand.th; const q = gk.frame(); gk.c.copy(TAIL).multiplyScalar(-S).applyQuaternion(q).add(HP); gk.vel.set(vx * .5, 0, vy * .5); if (s.snap) { s.snap = 0; gk.n.forEach(n => { n.p.copy(n.r).multiplyScalar(S).applyQuaternion(q).add(gk.c); n.v.set(0, 0, 0); }); gk.f.forEach(f => { f.p.copy(f.r).multiplyScalar(S).applyQuaternion(q).add(gk.c); f.v.set(0, 0, 0); }); }
  glove.visible = true; glove.position.copy(HP).addScaledVector(v3.set(0, -.848, .53), .25); glove.rotation.set(TILT, 0, 0, 'XYZ'); glove.rotateZ(clamp(-hand.vx * .02, -.4, .4)); glove.scale.setScalar(.78);
  gk.fear = drag ? .3 : 0; gk.look.set(Math.sin(s.t * .8) * .5, -.5, 0);
}
function throwHim(vx, vy) { // screen heights per second
  const pw = (vy - .55) / 2.3, p = clamp(pw, .12, 1), wall = pw > 1.25, dirx = clamp(vx / Math.max(.5, vy), -.9, .9);
  if (s.mode === 'menu') { s.mode = 'play'; $('menu').classList.add('off'); $('score').hidden = $('lives').hidden = false; $('score').textContent = ''; lives(); }
  let y = lerp(C * 1.5, B.h - C / 2, p), j = clamp(Math.floor(y / C), 1, B.ny - 1), i = clamp(Math.round(dirx * (y + 9) * .62 / C + (B.nx - 1) / 2), 0, B.nx - 1);
  s.f = { t: 0, T: .62 + .4 * p, p0: gk.c.clone(), a0: gk.angle, x: B.X(i), y: B.Y(j), i, j, wall, h: 3 + 5 * p, p }; if (wall) { s.f.T = .8; s.f.wx = clamp(B.X(i), -7, 7); s.f.wz = rnd(8.5, 11); s.f.j = B.ny - 1; s.f.y = B.Y(B.ny - 1); s.f.h = 1; }
  s.st = 'fly'; play('whoosh', p); buzz(15); glove.visible = false; drag = null; $('tip').classList.remove('on'); $('room').textContent = ''; for (let k = 0; k < 8; k++) drops.add(gk.c.x, gk.c.y, gk.c.z, rnd(-3, 3), rnd(-2, 6), rnd(0, 5), rnd(.2, .5), gk.color, .7);
}
function fly(dt) {
  const f = s.f, q0 = gk.frame().clone(); f.t += dt; const k = Math.min(1, f.t / f.T), ox = gk.c.x, oy = gk.c.y, oz = gk.c.z, ex = f.wall ? f.wx : f.x, ey = f.wall ? B.back - .3 : f.y, ez = f.wall ? f.wz : 0;
  gk.c.set(lerp(f.p0.x, ex, k), lerp(f.p0.y, ey, k), lerp(f.p0.z, ez, k) + 4 * f.h * k * (1 - k) * (f.wall ? .5 : 1)); gk.vel.set((gk.c.x - ox) / dt * .85, (gk.c.y - oy) / dt * .85, (gk.c.z - oz) / dt * .85);
  gk.angle = lerp(f.a0, Math.PI * 2 * Math.round(f.a0 / Math.PI / 2 - .01), ease(Math.min(1, k * 1.6))); gk.tilt = f.wall ? lerp(TILT, Math.PI / 2 - Math.PI * 4, k) : lerp(TILT, -Math.PI * 4, k); gk.spin(q0); gk.fear = .8; camT = f.wall ? .25 : k > .25 ? 1 : 0; trail.add(gk.c.x + rnd(-.2, .2), gk.c.y, gk.c.z, 0, 0, 0, rnd(.6, 1.1), gk.color, .35, 0);
  if (k < 1) return; if (f.wall) { wallSplat(); return; } splatDown();
}
function wallSplat() { const f = s.f; s.st = 'slide'; s.f.t = 0; gk.tilt = Math.PI / 2; gk.angle = 0; gk.air = false; gk.vel.set(0, 0, 0); const q = gk.frame(); for (const g of gk.f) { g.a.copy(g.r).multiplyScalar(S * 1.15).applyQuaternion(q).add(gk.c); g.p.copy(g.a); g.on = true; g.tr = 0; g.hop = 0; } play('splat', 1); play('bonk'); shake = .7; buzz(40); pop('TOO HARD!', f.wx, B.h, '#ffd62e', 1); for (const d of B.deco) if (d.m.visible && Math.hypot(d.x - f.wx, d.z - f.wz) < 2.6) { d.m.visible = false; play(SMASH[d.n]); add(5, f.wx, B.h + 1, '#ffb35a'); for (let i = 0; i < 20; i++) chunks.add(d.x + rnd(-.8, .8), B.back - .8, d.z + rnd(-.8, .8), rnd(-6, 6), rnd(-12, -3), rnd(-2, 7), rnd(.7, 1.6), pick(geo(d.n).colors), 1.5); } }
function slide(dt) { const f = s.f; f.t += dt; gk.fear = .6; if (f.t < .35) return; if (f.t < 1) { const v = 9 * dt; if (gk.c.z > 3.2) { gk.c.z -= v; gk.f.forEach(g => g.a.z -= v); if (R() < .15) play('slip'); } return; } f.wall = false; f.t = 0; f.T = .42; f.h = 2; f.p0 = gk.c.clone(); f.a0 = 0; s.st = 'fly'; gk.letGo(); f.p = 1; }
function splatDown() {
  const f = s.f; s.st = 'maze'; s.x = s.tx = f.x; s.y = s.ty = f.y; s.vx = s.vy = 0; gk.tilt = 0; gk.flip = 0; gk.angle = 0; gk.c.set(s.x, s.y, 0); gk.vel.set(0, 0, 0); gk.stick(); gk.splat(1); gk.fear = 0; camT = 1; hist = [[s.x, s.y]]; s.since = 0; s.robo = 0;
  play('splat', 1); buzz(35); shake = .5; s.freeze = .06; print(s.x, s.y, 0, 0, .85); wave.visible = true; wave.position.set(s.x, s.y, .08); wave.t = 0; for (let i = 0; i < 26; i++) { const q = R() * 6.28, v = rnd(3, 11); drops.add(s.x, s.y, .4, Math.cos(q) * v, Math.sin(q) * v, rnd(2, 8), rnd(.2, .7), gk.color, rnd(.5, .9), 24); }
  s.mult = f.j >= B.ny * .72 ? 3 : f.j >= B.ny * .42 ? 2 : 1; pop(s.mult === 3 ? 'FAR! x3' : s.mult === 2 ? 'SPLAT! x2' : 'SPLAT!', s.x, s.y + 1.6, ['#fff', '#fff', '#8cf01e', '#ffd62e'][s.mult], 1); $('combo').textContent = s.mult > 1 ? 'treats x' + s.mult : ''; tip('drag', 'Drag him home to the bowl!', 4);
}

// ---------- the maze
function collide(x, y, r = RAD) { for (let n = 0; n < 2; n++) for (const w of B.walls) { if (!w.on) continue; const dx = x - w.x, dy = y - w.y; if (Math.abs(dx) > w.hw + r || Math.abs(dy) > w.hh + r) continue; const cx = clamp(dx, -w.hw, w.hw), cy = clamp(dy, -w.hh, w.hh), ex = dx - cx, ey = dy - cy, d = Math.hypot(ex, ey); if (d >= r) continue; if (s.hot > 0 && w.inner) { bust(w); continue; } if (d > 1e-4) { x += ex / d * (r - d); y += ey / d * (r - d); } else if (w.hw < w.hh) x = w.x + Math.sign(dx || 1) * (w.hw + r); else y = w.y + Math.sign(dy || 1) * (w.hh + r); } return [x, y]; }
function bust(w) { w.on = false; const [i, j, k] = w.cells; B.open[B.id(i, j)][k] = 1; B.open[B.id(i + DIR[k][0], j + DIR[k][1])][k + 2] = 1; play(['wood', 'wood', 'pop', 'wood', 'glass'][B.th]); shake = Math.max(shake, .45); s.freeze = .03; buzz(15); add(2, w.x, w.y, '#ffb35a'); const c = geo('w' + B.th).colors; for (let n = 0; n < 16; n++) chunks.add(w.x + rnd(-.5, .5), w.y + rnd(-.5, .5), .5, rnd(-6, 6) + s.vx * .5, rnd(-6, 6) + s.vy * .5, rnd(4, 11), rnd(.6, 1.6), pick(c), rnd(.8, 1.4)); place(); }
function maze(dt) {
  s.since += dt; const max = s.hot > 0 ? SPEED * 1.35 : SPEED;
  if (s.stun > 0) { s.stun -= dt; s.tx = s.x; s.ty = s.y; }
  for (const [k, x, y] of [['ArrowLeft', -1, 0], ['ArrowRight', 1, 0], ['ArrowUp', 0, 1], ['ArrowDown', 0, -1]]) if (keys[k]) { s.tx = s.x + x * 1.4 + (y ? 0 : 0); s.ty = s.y + y * 1.4; }
  let dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy); if (d > 1.9) { s.tx = s.x + dx / d * 1.9; s.ty = s.y + dy / d * 1.9; }
  const v = Math.min(max, d * 13), ux = d > .01 ? dx / d : 0, uy = d > .01 ? dy / d : 0, ox = s.x, oy = s.y, n = 3; for (let i = 0; i < n; i++) [s.x, s.y] = collide(s.x + ux * v * dt / n, s.y + uy * v * dt / n);
  s.vx = lerp(s.vx, (s.x - ox) / dt, .4); s.vy = lerp(s.vy, (s.y - oy) / dt, .4); const sp = Math.hypot(s.vx, s.vy);
  gk.c.set(s.x, s.y, 0); gk.vel.set(s.vx * .72, s.vy * .72, 0); const px = s.tx - s.x, py = s.ty - s.y; gk.drag.x = lerp(gk.drag.x, px * .42, .3); gk.drag.y = lerp(gk.drag.y, py * .42, .3);
  if (sp > .8) { let a = Math.atan2(-s.vx, s.vy) - gk.angle; a = Math.atan2(Math.sin(a), Math.cos(a)); gk.angle += a * (1 - Math.exp(-dt * 11)); }
  const st = s.stun > 0 ? 0 : gk.walk(s.vx, s.vy); if (st) { play('step', s.stepN = (s.stepN + 1 || 0) % 4); if (R() < .5) { const f = gk.f[Math.floor(R() * 4)]; print(f.a.x, f.a.y, 0, 0, .13); } }
  snd.stretch(drag ? clamp(Math.hypot(px, py) / 2.6 - .12, 0, 1) * .5 : 0); gk.fear = lerp(gk.fear, s.stun > 0 ? 1 : robots.some(r => !r.ko && Math.hypot(r.x - s.x, r.y - s.y) < 4) ? .9 : drag ? .15 : 0, .1); gk.look.set(clamp(px, -1, 1), clamp(py, -1, 1), 0);
  if (!hist.length || Math.hypot(s.x - hist[0][0], s.y - hist[0][1]) > .1) { hist.unshift([s.x, s.y]); if (hist.length > 900) hist.pop(); }
  if (s.hot > 0) { s.hot -= dt; gk.u.heat.value = Math.min(1, gk.u.heat.value + dt * 6); trail.add(s.x + rnd(-.4, .4), s.y + rnd(-.4, .4), .5, rnd(-1, 1) - s.vx * .2, rnd(-1, 1) - s.vy * .2, rnd(2, 5), rnd(1, 2.2), pick(['#ff3a10', '#ff9a1a', '#ffe14a']), .4, 0); } else gk.u.heat.value = Math.max(0, gk.u.heat.value - dt * 3);
  for (const o of loot) if (Math.hypot(o.x - s.x, o.y - s.y) < 1.02) grab(o); loot = loot.filter(o => !o.got);
  stepRobots(dt); if (s.st === 'maze') stepPaw(dt); if (s.st === 'maze' && s.y < -.75) home();
}
function grab(o) { o.got = 1; if (o.n === 'chili') { scene.remove(o.m); s.hot = 3.6; play('rocket'); buzz([30, 30, 60]); pop('SPICY!', s.x, s.y + 1.8, '#ff7a1a', 1); tip('hot', 'Smash through the walls!', 2.5); shake = .4; return; } chain.push(o); o.k = 0; o.fx = o.x; o.fy = o.y; play('crunch', chain.length - 1); buzz(6); pop('+' + o.v * s.mult, o.x, o.y + .8); for (let i = 0; i < 5; i++) drops.add(o.x, o.y, .4, rnd(-3, 3), rnd(-3, 3), rnd(2, 5), .22, gk.color, .5); }
function along(d) { let a = [s.x, s.y], l = 0; for (const b of hist) { const e = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l + e >= d) { const k = (d - l) / (e || 1); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; } l += e; a = b; } return a; }
function stepChain(dt) { chain.forEach((o, i) => { o.k = Math.min(1, o.k + dt * 6); const [x, y] = along(1.0 + i * .5), k = ease(o.k); o.x = lerp(o.fx, x, k); o.y = lerp(o.fy, y, k); const b = 1 + .25 * Math.sin(Math.min(1, o.k) * Math.PI); o.m.position.set(o.x, o.y, Math.sin(k * Math.PI) * .9 + Math.abs(Math.sin(s.t * 9 - i * .7)) * .07); o.m.rotation.z = Math.sin(s.t * 5 + i) * .2; o.m.scale.setScalar(b * (o.v > 1 ? .8 : .9)); }); loot.forEach(o => { o.t += dt; o.s = Math.min(1, o.s + (B.rise > .6 ? dt * 4 : 0)); o.m.scale.setScalar(Math.max(.001, o.s * (1 + .1 * Math.sin(o.t * 4)) * (o.n === 'chili' ? 1 : 1.12))); o.m.rotation.z = Math.sin(o.t * 1.5) * .3; o.m.position.z = o.n === 'chili' ? .45 + .15 * Math.sin(o.t * 3) : .04; }); }
function dropTail(i, x, y) { const lost = chain.splice(i); for (const o of lost) { scene.remove(o.m); chunks.add(o.x, o.y, .5, rnd(-4, 4), rnd(-4, 4), rnd(4, 8), .7, pick(geo(o.n).colors), .8); } return lost.length; }

// ---------- robot vacuums
const cell = (x, y) => [clamp(Math.floor(x / C + B.nx / 2), 0, B.nx - 1), clamp(Math.floor(y / C), 0, B.ny - 1)];
function flood(i, j) { const D = new Int16Array(B.nx * B.ny).fill(-1), q = [[i, j]]; D[B.id(i, j)] = 0; for (const [a, b] of q) for (let k = 0; k < 4; k++) if (B.open[B.id(a, b)][k]) { const c = a + DIR[k][0], d = b + DIR[k][1]; if (D[B.id(c, d)] < 0) { D[B.id(c, d)] = D[B.id(a, b)] + 1; q.push([c, d]); } } return D; }
function spawn(n) { const [i, j] = cell(s.x, s.y), D = flood(i, j), H = flood(B.home, 0), me = H[B.id(i, j)]; let best = 0, bs = -99; for (let c = 0; c < D.length; c++) { const way = D[c] + H[c] - me, sc = Math.min(D[c], 9) + Math.min(way, 6) * (n ? .3 : 1) + R() * 2 - robots.filter(r => Math.hypot(r.x - B.X(c % B.nx), r.y - B.Y(Math.floor(c / B.nx))) < 6).length * 5; if (D[c] > 2 && sc > bs) { bs = sc; best = c; } } const m = make('robo'); scene.add(m); const r = { m, x: B.X(best % B.nx), y: B.Y(Math.floor(best / B.nx)), a: Math.PI, s: 0, ko: 0, slow: n * .12, from: -1 }; r.gx = r.x; r.gy = r.y; robots.push(r); play('beep'); for (let q = 0; q < 8; q++) puffs.add(r.x, r.y, .5, rnd(-3, 3), rnd(-3, 3), 2, rnd(.8, 1.4), '#fff', .6, 0, 1.3); }
function stepRobots(dt) {
  if (robots.length < roboCount(s.level) && s.since > 1.5 + robots.length * 2.6 + (s.level < 2 ? 1.2 : 0)) { spawn(robots.length); tip('robo', 'Robot vacuum! Run!', 2.4); }
  let D = null, close = 0; for (const r of robots) {
    r.s = Math.min(1, r.s + dt * 3); if (r.ko > 0) { r.ko -= dt; r.m.rotation.z += dt * 9 * Math.min(1, r.ko); r.m.scale.set(1.08, 1.08, .6); if (r.ko <= 0) r.gx = r.x, r.gy = r.y; continue; }
    const v = roboSpeed(s.level) * (1 - r.slow) * (s.hot > 0 ? .6 : 1); let left = v * dt; if (r.s < 1) left = 0;
    while (left > 0) { const dx = r.gx - r.x, dy = r.gy - r.y, d = Math.hypot(dx, dy); if (d > left) { r.x += dx / d * left; r.y += dy / d * left; const ta = Math.atan2(-dx, dy); let e = ta - r.a; e = Math.atan2(Math.sin(e), Math.cos(e)); r.a += e * (1 - Math.exp(-dt * 12)); break; } r.x = r.gx; r.y = r.gy; left -= d; D ||= flood(...cell(s.x, s.y)); const [i, j] = cell(r.x, r.y), me = D[B.id(i, j)]; if (me === 0) { r.gx = s.x; r.gy = s.y; if (d < .01) break; continue; } const o = [0, 1, 2, 3].filter(k => B.open[B.id(i, j)][k]), k = o.find(k => D[B.id(i + DIR[k][0], j + DIR[k][1])] === me - 1); if (k === undefined) break; r.gx = B.X(i + DIR[k][0]); r.gy = B.Y(j + DIR[k][1]); }
    r.m.position.set(r.x + Math.sin(s.t * 50) * .02, r.y, .02); r.m.rotation.z = r.a; r.m.scale.setScalar(r.s * (1 + .03 * Math.sin(s.t * 18))); if (R() < .12) puffs.add(r.x + Math.sin(r.a) * -.9, r.y - Math.cos(r.a) * .9, .3, 0, 0, 1.5, .5, '#fff', .5, 0, 1.2);
    const g = Math.hypot(r.x - s.x, r.y - s.y); close = Math.max(close, clamp(1 - (g - 1) / 7, 0, 1));
    if (g < 1.18) { if (s.hot > 0) { r.ko = 4; play('bonk'); shake = .6; add(10, r.x, r.y, '#ffd62e'); pop('BONK!', r.x, r.y + 1, '#ffd62e', 1); continue; } slurp(r); return; }
    for (let i = 0; i < chain.length; i++) if (chain[i].k >= 1 && Math.hypot(chain[i].x - r.x, chain[i].y - r.y) < .85) { const n = dropTail(i); play('lick'); play('goo'); pop('-' + n, r.x, r.y + .8, '#ff5a7a'); shake = .3; tip('tail', 'It’s eating your treats!', 2.2); break; }
  } snd.vac(robots.length ? .06 + close * .5 : 0); snd.mood(close > .55 || s.hot > 0 ? 2 : 0);
}
function slurp(r) { s.st = 'lost'; s.f = { t: 0, r, x: s.x, y: s.y }; s.lives--; lives(); gk.letGo(); gk.fear = 1; gk.drag.set(0, 0, 0); snd.stretch(0); play('suck'); buzz([60, 40, 120]); shake = .7; drag = null; pop('SLURP!', s.x, s.y + 1.6, '#ff3f86', 1); dropTail(0); $('combo').textContent = ''; }
function lost(dt) { const f = s.f, r = f.r; f.t += dt; const k = Math.min(1, f.t / .4); gk.vel.set(0, 0, 0); if (r) { gk.c.set(lerp(f.x, r.x, k), lerp(f.y, r.y, k), Math.sin(k * Math.PI) * 1.2); gk.scale = S * Math.max(.05, 1 - k); gk.angle += dt * 18; const b = f.t > .4 ? 1 + .5 * Math.exp(-(f.t - .4) * 5) * Math.abs(Math.cos((f.t - .4) * 18)) : 1; r.m.scale.set(b, b, 1 / b); } if (f.t > 1.35) { if (s.lives > 0) round(), s.snap = 1; else over(); } }

// ---------- the cat's paw
function stepPaw(dt) {
  if (s.level < 3) return; s.pawT -= dt; let p = s.paw;
  if (!p && s.pawT <= 0 && s.since > 3) { const [i, j] = cell(s.x + s.vx * .35, Math.max(0, s.y + s.vy * .35)); p = s.paw = { x: B.X(i), y: B.Y(j), t: 0, side: B.X(i) >= 0 ? 1 : -1 }; tip('paw', 'Watch out for the cat’s paw!', 2.4); }
  if (!p) return; p.t += dt; mark.visible = true; mark.position.set(p.x, p.y, .05); mark.scale.setScalar(p.t < .95 ? 1.35 - p.t * .35 : 1); mark.material.opacity = p.t < .95 ? .18 + .3 * p.t : Math.max(0, .5 - (p.t - .95)); const k = p.t < .8 ? 1 : p.t < .95 ? 1 - ((p.t - .8) / .15) ** 2 : p.t < 1.35 ? 0 : Math.min(1, (p.t - 1.35) / .3); paw.visible = p.t > .35; paw.rotation.set(0, 0, p.side > 0 ? 1.15 : -1.15); paw.position.set(p.x + p.side * k * 7, p.y - k * 3, .35 + k * 4); paw.scale.setScalar(.92);
  if (p.t > .95 && !p.hit) { p.hit = 1; play('bonk'); shake = .6; buzz(30); for (let i = 0; i < 10; i++) puffs.add(p.x, p.y, .3, rnd(-6, 6), rnd(-6, 6), 1, rnd(.6, 1.2), '#fff', .5, 0, 1.3); if (Math.hypot(p.x - s.x, p.y - s.y) < 1.5 && s.hot <= 0) { s.stun = .75; gk.splat(1); pop('BAP!', s.x, s.y + 1.4, '#ffe54a', 1); dropTail(Math.max(0, chain.length - 3)); drag = null; } for (const r of robots) if (Math.hypot(p.x - r.x, p.y - r.y) < 1.6) { r.ko = 3; add(10, r.x, r.y, '#ffd62e'); pop('BONK!', r.x, r.y + 1, '#ffd62e', 1); } }
  if (p.t > 1.65) { s.paw = null; paw.visible = false; mark.material.opacity = 0; s.pawT = rnd(2.8, 4.6) - Math.min(1.4, s.level * .1); }
}

// ---------- home again
function home() { s.st = 'home'; s.f = { t: 0, n: 0, next: .3, x: s.x, y: s.y, sum: 0, all: loot.every(o => o.n === 'chili') }; drag = null; s.hot = 0; paw.visible = false; mark.material.opacity = 0; s.paw = null; snd.stretch(0); snd.vac(0); snd.mood(0); gk.drag.set(0, 0, 0); gk.fear = 0; pop('YOINK!', s.x, 1.5, '#8cf01e', 1); play('twang', .8); buzz(25); $('tip').classList.remove('on'); }
function homing(dt) {
  const f = s.f; f.t += dt; const k = Math.min(1, f.t / .25); s.x = lerp(f.x, B.X(B.home), k); s.y = lerp(f.y, -2.6, k); gk.c.set(s.x, s.y, 0); gk.vel.set(0, 0, 0); if (k < 1) gk.walk(0, -8); else { let a = 0 - gk.angle; a = Math.atan2(Math.sin(a), Math.cos(a)); gk.angle += a * .12; gk.walk(0, 0); } gk.look.set(1, 0, 0); hist.unshift([s.x, s.y]);
  f.next -= dt; if (f.next <= 0 && chain.length) { const o = chain.shift(); o.bk = 0; o.b0 = [o.x, o.y]; into.push(o); f.next = Math.max(.045, .13 - f.n * .006); f.n++; f.sum += o.v; }
  if (!chain.length && !into.length && !f.done && f.t > .6) { f.done = f.t; add(10 * s.mult, s.x, s.y + 1.6, '#8cf01e'); if (f.all && f.n) { pop('EVERY LAST ONE!', 0, B.h / 2, '#ffd62e', 1); add(50, 0, B.h / 2 - 2, '#ffd62e'); } play('up'); gk.sv = 8; for (let i = 0; i < 26; i++) chunks.add(bowl.position.x, bowl.position.y, .8, rnd(-6, 6), rnd(-3, 9), rnd(5, 13), rnd(.4, .9), pick(['#ff3f86', '#ffd62e', '#8cf01e', '#3ad0ff', '#fff']), 1.4); }
  if (f.done && f.t - f.done > .85) { save.bugs += s.got; s.total += s.got; s.got = 0; keep(); s.level++; s.x = 0; camT = 0; round(); s.snap = 1; }
}
let into = [];
function stepInto(dt) { into = into.filter(o => { o.bk += dt / .3; const k = Math.min(1, o.bk); o.m.position.set(lerp(o.b0[0], bowl.position.x + Math.sin(o.t) * .4, k), lerp(o.b0[1], bowl.position.y + Math.cos(o.t) * .4, k), Math.sin(k * Math.PI) * 3 + k * .4); if (k < 1) return true; scene.remove(o.m); s.got++; add(o.v * s.mult, bowl.position.x + rnd(-.8, .3), bowl.position.y + 1.2, o.v > 1 ? '#ffd62e' : '#fff'); play('crunch', s.f.n - into.length); if (o.v > 1) play('gold'); bowl.scale.set(1.14, 1.14, .85); buzz(6); return false; }); bowl.scale.lerp(v3.set(1, 1, 1), .15); }
function over() {
  s.mode = 'over'; s.st = 'over'; s.wait = .5; const nb = s.score > save.best; if (nb) save.best = s.score; const was = save.bugs - s.total, u = SKINS.find(k => k.need > was && k.need <= save.bugs), nx = SKINS.find(k => k.need > save.bugs); $('tip').classList.remove('on'); $('room').textContent = '';
  $('ot').textContent = 'Slurped!'; $('os').textContent = s.score; $('os').style.fontFamily = s.score ? '' : '"Baloo 2"'; $('ob').textContent = (nb ? 'New best!  ·  ' : save.best ? `Best ${save.best}  ·  ` : '') + `Maze ${s.level}`; $('un').textContent = u ? `New gecko: ${u.name}!` : nx ? `${nx.need - save.bugs} more treats for ${nx.name}` : ''; if (u) { save.skin = SKINS.indexOf(u); gk.skin(save.skin); play('up'); } keep(); snd.vac(0); snd.mood(1);
  $('over').hidden = false; $('score').hidden = $('lives').hidden = true; $('combo').textContent = '';
}

// ---------- input
const cv = $('c'), keys = {};
cv.addEventListener('pointerdown', e => { snd.start(); if (drag || s.mode === 'over') return; try { cv.setPointerCapture(e.pointerId); } catch {} drag = { id: e.pointerId, cx: e.clientX, cy: e.clientY, h: [[e.timeStamp, e.clientX, e.clientY]] }; });
cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const list = e.getCoalescedEvents?.() || []; for (const q of list.length ? list : [e]) drag.h.push([q.timeStamp, q.clientX, q.clientY]); if (drag.h.length > 60) drag.h.splice(0, 30); if (s.st === 'maze' && s.stun <= 0) { const k = B.upp * 1.15; s.tx += (e.clientX - drag.cx) * k; s.ty -= (e.clientY - drag.cy) * k; } drag.cx = e.clientX; drag.cy = e.clientY; });
const up = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (s.st === 'maze') { s.tx = s.x; s.ty = s.y; return; } if (s.st !== 'hold' || e.type === 'pointercancel') return; flick(d.h, e.timeStamp, e.clientX, e.clientY); };
function flick(h, t, x, y) { // his speed over the last tenth of a second of movement; forgiving when a slow phone sends few points
  const z = h[h.length - 1]; if (t - z[0] < 25 && y !== z[2]) h.push([t, x, y]); const e = h[h.length - 1]; let k = h.length - 1; while (k > 0 && e[0] - h[k][0] < 90) k--; const a = h[k], dt = Math.max(16, e[0] - a[0], (t - e[0] > 250) * 9999) / 1000, vx = (e[1] - a[1]) / HT / dt, vy = (a[2] - e[2]) / HT / dt; y = e[2]; if (vy > .5 && a[2] - y > 12) throwHim(vx, vy); else if (s.mode === 'menu' || !save.tips.flick2) tip('', 'Flick up fast, like a throw', 2.2);
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
addEventListener('keydown', e => { keys[e.key] = true; if (s.mode === 'over' && (e.key === ' ' || e.key === 'Enter') && s.wait <= 0 && document.activeElement !== $('again')) { reset(); return; } if (s.st === 'hold' && (e.key === ' ' || e.key === 'ArrowUp') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { snd.start(); throwHim(rnd(-.6, .6), rnd(1.6, 3)); } if (e.key.startsWith('Arrow') || e.key === ' ') e.target === document.body && e.preventDefault(); }); addEventListener('keyup', e => { keys[e.key] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
$('again').onclick = () => { snd.start(); reset(); };
const icon = () => $('snd').classList.toggle('off', !save.sound); icon(); $('snd').onclick = () => { snd.start(); save.sound = snd.toggle(); keep(); icon(); };
document.addEventListener('visibilitychange', () => document.hidden ? snd.sleep() : snd.wake());

// ---------- the step
function step(real) {
  let dt = real; if (s.freeze > 0) { s.freeze -= real; dt = real * .08; } s.t += dt; s.wait -= real;
  if (B.rise < 1) { B.rise = Math.min(1, B.rise + dt * 1.1); place(); }
  if (s.st === 'hold') hold(dt); else if (s.st === 'fly') fly(dt); else if (s.st === 'slide') slide(dt); else if (s.st === 'maze') maze(dt); else if (s.st === 'home') homing(dt); else if (s.st === 'lost') lost(dt);
  if (s.st !== 'maze') gk.u.heat.value = Math.max(0, gk.u.heat.value - dt * 3); stepChain(dt); stepInto(dt);
  if (wave.visible) { wave.t += dt * 2.4; wave.scale.setScalar(.6 + wave.t * 4); wave.material.opacity = Math.max(0, 1 - wave.t); if (wave.t > 1) wave.visible = false; }
  gk.update(Math.min(dt, .04)); for (const b of [chunks, drops, puffs, trail]) b.step(dt); goo.forEach(m => { if (m.visible) { m.scale.setScalar(lerp(m.scale.x, m.userData.s, .35)); m.material.opacity -= dt * .05; if (m.material.opacity <= 0) m.visible = false; } });
  shake *= Math.exp(-dt * 7); camK += clamp(camT - camK, -real * 1.5, real * 1.9); aimCam(clamp(camK, 0, 1), calm ? 0 : shake * .5);
}
let last = 0, slowF = 0, frames = 0;
function loop(t) { requestAnimationFrame(loop); if (window.yoink.hold) return; const dt = clamp((t - last) / 1000 || .016, .001, .05); last = t; step(dt); ren.render(scene, cam); if (++frames > 60 && quality) { slowF = lerp(slowF, dt > .026 ? 1 : 0, .02); if (slowF > .7) { quality--; slowF = 0; frames = 0; size(); if (!quality) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } } } }
window.yoink = { s, gk, step, save, hand, get B() { return B; }, get loot() { return loot; }, get robots() { return robots; }, get chain() { return chain; }, cell, flood, throwHim, reset, round, render: () => ren.render(scene, cam), info: ren.info, hold: false, DIR, C, jump() { camK = camT; } };
for (const n of allNames) geo(n);
reset(); s.snap = 1; ren.compile(scene, cam);
$('hand').style.setProperty('--hy', '52%'); $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 450); requestAnimationFrame(loop);
