// Splat Gecko: pull, let go, splat, repeat. One world unit is about a gecko's body width.
import * as T from './three.module.min.js';
import { Gecko, SKINS } from './gecko.js';
import { make, geo, mat, SMASH, allNames, G } from './props.js';
import { ROOMS } from './rooms.js';
import { snd, play } from './sound.js';

const $ = i => document.getElementById(i), R = Math.random, rnd = (a, b) => a + R() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, pick = a => a[Math.floor(R() * a.length)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEY = 'splat-gecko', save = { best: 0, bugs: 0, skin: 0, sound: true, runs: 0, tips: {} };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
snd.set(save.sound);

// ---------- tuning
const H = 27, SIDE = 5.1, PULL = 3.3, GRAV = 20, GRIP = 4.2, CATCH = 1.75;

// ---------- renderer
const ren = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 1, 90);
{ // reflections: a soft studio with bright windows
  const s = new T.Scene(), b = (c, i, x, y, z, w, h, d) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); s.add(m); };
  s.background = new T.Color('#6d6a78'); b('#fff4e0', 7, -5, 7, 7, 5, 4, .5); b('#ffffff', 5, 6, 5, 8, 2, 6, .5); b('#ffc9a0', 2, 0, -9, 4, 14, 2, 8); b('#a8d8ff', 2.4, 9, 0, 0, .5, 9, 6);
  scene.environment = new T.PMREMGenerator(ren).fromScene(s, .04).texture;
}
const sun = new T.DirectionalLight('#fff', 2.6), hemi = new T.HemisphereLight('#fff', '#a08070', .9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 5;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 14, bottom: -14, near: 1, far: 50 }); scene.add(sun, sun.target, hemi);
let quality = 2, W = 1, HT = 1, dist = 30, viewH = 20;
function size() {
  W = innerWidth; HT = innerHeight; ren.setPixelRatio(Math.min(devicePixelRatio, [1, 1.5, 2][quality])); ren.setSize(W, HT, false);
  cam.aspect = W / HT; viewH = Math.max(19, 11.4 / cam.aspect); dist = viewH / 2 / Math.tan(cam.fov * Math.PI / 360); cam.updateProjectionMatrix();
}
addEventListener('resize', size); size();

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
const goo = []; for (let i = 0; i < 22; i++) { const m = new T.Mesh(new T.PlaneGeometry(4.4, 4.4), new T.MeshStandardMaterial({ map: gooT, transparent: true, depthWrite: false, roughness: .08, polygonOffset: true, polygonOffsetFactor: -4 })); m.visible = false; m.receiveShadow = true; scene.add(m); goo.push(m); } let gi = 0;
function print(x, y, z, a, s = 1) { const m = goo[gi++ % goo.length]; m.visible = true; m.position.set(x, y, z + .02 + (gi % 9) * .002); m.rotation.z = a + R() * 6; m.material.color.set(gk.color); m.material.opacity = .5; m.scale.setScalar(s * .1); m.userData.s = s; }
const softT = canvasTex(64, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, '#fff'); g.addColorStop(.3, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); });
const halo = (c, s, o) => { const m = new T.Sprite(new T.SpriteMaterial({ map: softT, color: c, opacity: o, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); m.scale.setScalar(s); return m; };
const trail = new Bits(new T.SphereGeometry(.24, 10, 8), new T.MeshBasicMaterial({ toneMapped: false }), 90);
// aiming dots and landing ring
const dots = new T.InstancedMesh(new T.SphereGeometry(.13, 12, 8), new T.MeshBasicMaterial({ color: '#fff', toneMapped: false }), 24); dots.frustumCulled = false; dots.count = 0; scene.add(dots);
const ring = new T.Mesh(new T.RingGeometry(.82, 1.08, 40), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .95, depthTest: false, toneMapped: false })); ring.visible = false; ring.renderOrder = 9; scene.add(ring);
// tongues
const tongues = [0, 1, 2, 3].map(() => { const g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#ff4f7d', roughness: .15 }), s = new T.Mesh(new T.CylinderGeometry(.09, .13, 1, 10), m), b = new T.Mesh(new T.SphereGeometry(.2, 12, 10), m); g.add(s, b); g.visible = false; g.s = s; g.b = b; scene.add(g); return g; });

const v3 = new T.Vector3();
const toScreen = (x, y, z = 0) => { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * HT]; };
function pop(text, x, y, c = '#fff', big) { const [a, b] = toScreen(x, y, 1), e = document.createElement('div'); e.className = 'pop' + (big ? ' big' : ''); e.textContent = text; e.style.cssText = `left:${clamp(a, big ? 130 : 40, W - (big ? 130 : 40))}px;top:${clamp(b, 120, HT - 40)}px;color:${c};--r:${rnd(-9, 9)}deg`; $('pops').append(e); setTimeout(() => e.remove(), big ? 1000 : 800); }
const buzz = p => { try { navigator.vibrate?.(p); } catch {} };

// ---------- the house
const wallMats = ROOMS.map(r => { const t = r.wall(); return t; });
let rooms = [], bugs = [], props = [];
const wallG = new T.PlaneGeometry(60, H);
function addProp(room, type, x, y, r, extra = {}) { const m = make(type); m.position.set(x, y, 0); room.g.add(m); const p = { type, x, y: room.y + y, r, m, room, depth: .9, ...extra }; props.push(p); return p; }
const BUGC = { lady: '#ff4a4a', fly: '#5b6ad0', moth: '#ffbf6a', fire: '#e8ff4a', gold: '#ffc21a' };
function addBug(room, kind, x, y) {
  const g = new T.Group(), b = make(kind === 'chili' ? 'chili' : kind); g.add(b); const w = [];
  if (kind !== 'chili') for (const s of [-1, 1]) { const m = make(kind === 'moth' ? 'wingM' : 'wing'); m.castShadow = false; const h = new T.Group(); h.scale.x = s; h.add(m); g.add(h); w.push(m); }
  if (kind === 'fire' || kind === 'gold' || kind === 'chili') g.add(halo(kind === 'chili' ? '#ff5a1a' : kind === 'gold' ? '#ffb000' : '#d8ff3a', kind === 'chili' ? 3.4 : 2.3, kind === 'chili' ? .8 : .5));
  scene.add(g); const o = { kind, x, y, z: 1, g, w, t: R() * 9, room, hx: x, hy: y, s: kind === 'chili' ? .85 : 1.25 }; bugs.push(o); return o;
}
function buildRoom(i) {
  const d = ROOMS[i % ROOMS.length], y = i * H, g = new T.Group(); g.position.y = y; scene.add(g);
  const room = { i, d, y, g, own: [] };
  const t = wallMats[i % ROOMS.length], m = new T.MeshStandardMaterial({ map: t, roughness: .75 }); if (i >= 7) m.color.setHSL((i * .17) % 1, .5, .8); room.own.push(m);
  t.repeat.set(60 / d.rep, H / d.rep);
  const wall = new T.Mesh(wallG, m); wall.position.set(0, H / 2, 0); wall.receiveShadow = true; g.add(wall);
  const slab = make('slab'); slab.position.y = H; g.add(slab); if (!i) { const b = make('slab'); b.position.y = -.1; g.add(b); }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const p = make('side'); p.position.set(s * 8.1, 4.5 + k * 9, 0); g.add(p); }
  const f = make('f' + i % ROOMS.length); f.position.y = 1.3; g.add(f); room.f = f;
  // hang things without overlaps
  const used = i ? [] : [[0, 10.2, 4.6, 4.2]], put = (w, h, y0 = 9.5, y1 = H - 3.4, xs = SIDE - .4) => { for (let k = 0; k < 40; k++) { const x = rnd(-xs + w / 2, xs - w / 2), yy = rnd(y0 + h / 2, y1 - h / 2); if (used.every(u => Math.abs(u[0] - x) > (u[2] + w) / 2 + .15 || Math.abs(u[1] - yy) > (u[3] + h) / 2 + .15)) { used.push([x, yy, w, h]); return [x, yy]; } } return null; };
  const hard = Math.min(1, i / 6); let q;
  if (i > 0 && (q = put(3.8, 5.2))) addProp(room, d.glass, q[0], q[1], 1.9, { slip: true, hw: 1.7, hh: 2.2, depth: .35 });
  if (i > 1 && R() < .75 && (q = put(3.9, 3.4))) addCat(room, q[0], q[1] - 1.2);
  for (let k = 0; k < (i ? 1 + (R() < .4) : 1); k++) if (q = put(2.7, 3.2, i ? 9 : 13, H - 8)) { addProp(room, 'whoopee', q[0], q[1], 1.35, { depth: .8 }); for (let b = 0; b < 4; b++) addBug(room, pick(d.bugs), q[0] * (1 - b * .15), y + q[1] + 3.6 + b * 1.7); }
  if (i > 0 && i % 2 === 1 && (q = put(1.8, 2.2))) addProp(room, 'switch', q[0], q[1], 1.2, { depth: .4 });
  for (let k = 0; k < 11; k++) if (q = put(2.05, 2.5)) addProp(room, d.smash[(k + i * 3) % d.smash.length], q[0], q[1], 1.15, { smash: true, depth: 0 });
  // bugs hang in arcs that one good fling can sweep up
  let yy = i ? 5.5 : 14; while (yy < H - 3) { const x0 = rnd(-3.6, 3.6), dir = x0 > 0 ? -1 : 1, n = 3 + (R() < .5), dx = rnd(.4, 1.5) * dir, k = pick(d.bugs); for (let b = 0; b < n; b++) addBug(room, k, clamp(x0 + dx * b, -4.4, 4.4), y + Math.min(H - 1.6, yy + b * 1.55 - b * b * .1)); yy += rnd(4.6, 6 + hard * 1.5); }
  addBug(room, 'gold', rnd(-4.2, 4.2), y + rnd(13, H - 4));
  if (i > 0 && (i % 2 === 0 || R() < .35)) addBug(room, 'chili', rnd(-3, 3), y + rnd(9, 16));
  rooms.push(room); return room;
}
function addCat(room, x, y) {
  const p = addProp(room, 'shelf', x, y, 0, { cat: true, depth: 1.2, wait: 0, st: 'sit' });
  const g = p.cg = new T.Group(); g.position.set(0, .1, 0); p.m.add(g); const b = make('catbody'), h = p.head = new T.Group(); h.add(make('cathead')); h.position.set(0, 1.75, .95); h.scale.setScalar(1.05);
  p.eyes = [-1, 1].map(s => { const e = make('cateye'); e.position.set(s * .3, .1, .5); h.add(e); return e; });
  p.tail = make('cattail'); p.tail.position.set(.6, .2, 1.05); p.paw = make('paw'); p.paw.visible = false; scene.add(p.paw); room.own.push({ dispose: () => scene.remove(p.paw) });
  g.add(b, h, p.tail); p.hx = x; p.hy = room.y + y + 1.3;
}
function dropRoom(r) { scene.remove(r.g); r.own.forEach(o => o.dispose()); props = props.filter(p => p.room !== r); bugs = bugs.filter(b => b.room !== r || (scene.remove(b.g), false)); r.hole && scene.remove(r.hole); }

// ---------- vacuum
const vac = { y: -30, g: new T.Group(), v: 0 };
{ vac.g.add(make('vac')); vac.eyes = [-1, 1].map(s => { const e = make('vaceye'); e.position.set(s * 3.75, -2.95, 3.5); const b = make('vacbrow'); b.position.set(s * 3.75, -1.85, 4.2); b.rotation.z = s * .32; vac.g.add(e, b); return e; });
  const dome = new T.Mesh(new T.SphereGeometry(2.45, 32, 20), new T.MeshPhysicalMaterial({ color: '#dff6ff', roughness: .03, transparent: true, opacity: .2, clearcoat: 1, depthWrite: false })); dome.position.set(0, -5, 3.6); dome.scale.z = .75; vac.g.add(dome); scene.add(vac.g); }

// ---------- game state
const s = { mode: 'menu', st: 'stuck', score: 0, bugs: 0, top: 0, combo: 0, best: 0, t: 0, grip: GRIP, g0: GRIP, slow: 1, freeze: 0, shake: 0, room: 0, dark: 0, darkK: 0, rocket: 0, ate: 0, smashed: 0, line: 0, slip: null, dead: 0 };
let camY = 12, camX = 0, zoom = 1, roll = 0;
const mult = () => Math.min(9, Math.max(1, s.combo)) * (s.dark > 0 ? 2 : 1);
function add(n, x, y, c) { s.score += n; pop('+' + n, x, y, c); const e = $('score'); e.textContent = s.score; e.classList.remove('b'); void e.offsetWidth; e.classList.add('b'); }
function tip(id, text, d = 3.2) { if (id && save.tips[id]) return; if (id) { save.tips[id] = 1; keep(); } $('tip').textContent = text; $('tip').classList.add('on'); clearTimeout(tip.t); tip.t = setTimeout(() => $('tip').classList.remove('on'), d * 1000); }
function reset(first) {
  rooms.forEach(dropRoom); rooms = []; props = []; bugs.forEach(b => scene.remove(b.g)); bugs = []; goo.forEach(m => m.visible = false); buildRoom(0); buildRoom(1);
  Object.assign(s, { mode: 'menu', st: 'stuck', score: 0, bugs: 0, top: 0, combo: 0, best: 0, t: 0, grip: 99, g0: 99, slow: 1, freeze: 0, shake: 0, room: 0, dark: 0, rocket: 0, slip: null, dead: 0, hot: -99, flings: 0 });
  gk.scale = 1; gk.fear = 0; gk.u.heat.value = gk.u.rain.value = 0; gk.vel.set(0, 0, 0); gk.lid = 0; gk.place(0, 10.2); s.x = 0; s.y = 10.2; s.z = 0; vac.y = -14; vac.v = 0; camY = 11.5; zoom = 1; drag = null; gk.drag.set(0, 0, 0);
  $('over').hidden = true; $('score').hidden = true; $('combo').textContent = ''; $('menu').classList.remove('off'); $('fx').style.boxShadow = ''; snd.mood(0); snd.vac(0); menu();
}
function menu() {
  $('best').textContent = save.best ? `Best ${save.best}  ·  ${save.bugs} bugs eaten` : '';
  $('skins').replaceChildren(...SKINS.map((k, i) => { const b = document.createElement('button'), no = k.need > save.bugs; b.style.background = `radial-gradient(circle at 60% 70%,${k.c} 0 18%,transparent 19%),linear-gradient(150deg,${k.b},${k.a} 55%)`; b.disabled = no; b.ariaLabel = no ? `${k.name}, unlocks at ${k.need} bugs` : k.name; b.setAttribute('aria-pressed', i === save.skin); if (no) b.textContent = k.need; b.onclick = () => { save.skin = i; keep(); gk.skin(i); gk.splat(.6); snd.start(); play('splat', .3); menu(); }; return b; }));
}

// ---------- flinging
let drag = null; // {x,y,cx,cy}
const unit = () => viewH / HT; // world units per pixel at the wall
function pullVec() { if (!drag) return [0, 0, 0]; const k = unit() * 1.15; let dx = (drag.cx - drag.x) * k, dy = -(drag.cy - drag.y) * k; const l = Math.hypot(dx, dy); if (l < .05) return [0, 0, 0]; const m = Math.min(PULL, PULL * (1 - Math.exp(-l / PULL * 1.35)) * 1.12); return [dx / l * m, dy / l * m, m / PULL]; }
function flight(px, py, u) { const sp = 7.5 + 11.5 * u, l = Math.hypot(px, py) || 1; return { vx: -px / l * sp, vy: -py / l * sp, T: .42 + .58 * u, h: 1.4 + 2.8 * u }; }
const fold = x => { const w = SIDE * 2, m = ((x + SIDE) % (2 * w) + 2 * w) % (2 * w); return (m > w ? 2 * w - m : m) - SIDE; };
const at = (f, t) => [fold(f.x0 + f.vx * t), f.y0 + f.vy * t - GRAV * t * t / 2];
function launch(f, kind = 'fly') {
  Object.assign(f, { x0: s.x, y0: s.y, z0: gk.c.z, t: 0, ate: 0 }); s.f = f; s.st = kind; s.slip = null; gk.letGo(); s.ang0 = gk.angle; gk.drag.set(0, 0, 0); s.slow = 1; s.flings++;
  f.spin = f.vy > 7 && R() < .8 ? -1 : 0; s.x = f.x0; for (let i = 0; i < 7; i++) drops.add(s.x + rnd(-.8, .8), s.y + rnd(-.8, .8), .5, rnd(-4, 4) - f.vx * .1, rnd(-2, 4) - f.vy * .1, rnd(2, 6), rnd(.3, .7), gk.color, .7);
}
function release() {
  const [px, py, u] = pullVec(); drag = null; snd.stretch(0); dots.count = 0; ring.visible = false; gk.drag.set(0, 0, 0); s.slow = 1;
  if (u < .16) return; if (s.st !== 'stuck') return;
  if (s.mode === 'menu') { s.mode = 'play'; save.runs++; $('menu').classList.add('off'); $('score').hidden = false; $('score').textContent = '0'; if (save.runs < 3) setTimeout(() => s.mode === 'play' && tip('', 'Fling again before his toes let go'), 900); }
  play('twang', u); buzz(8); launch(flight(px, py, u));
}
function land() {
  const f = s.f, a = clamp(Math.atan2(-f.vx * (Math.floor((f.x0 + f.vx * f.t + SIDE) / (SIDE * 2)) % 2 ? -1 : 1), Math.max(2, Math.abs(f.vy) + 3)), -1.1, 1.1);
  let z = 0, hit = null; for (const p of props) { if (p.dead || p.smash) continue; const hw = p.hw || p.r || 1.7, hh = p.hh || p.r || 1.2; if (Math.abs(p.x - s.x) < hw + .3 && Math.abs(p.y - s.y) < hh + .3) { hit = p; } if (Math.abs(p.x - s.x) < hw + 1.2 && Math.abs(p.y - s.y) < hh + 1.2) z = Math.max(z, p.depth); }
  z = Math.max(z, solid(s.x, s.y)); s.z = z; gk.c.set(s.x, s.y, z); gk.vel.set(0, 0, 0); gk.angle = a; gk.stick(); gk.splat(Math.min(1, Math.hypot(f.vx, f.vy) / 23)); s.st = 'stuck'; gk.fear = 0;
  play('splat', .5); buzz(18); s.shake = Math.max(s.shake, .22); print(s.x, s.y, z, a, rnd(.8, 1.05));
  for (let i = 0; i < 16; i++) { const q = R() * 6.28, v = rnd(4, 11); drops.add(s.x + Math.cos(q), s.y + Math.sin(q), z + .3, Math.cos(q) * v, Math.sin(q) * v, rnd(1, 6), rnd(.3, .9), gk.color, rnd(.4, .8)); }
  for (const p of props) if (p.smash && !p.dead && Math.hypot(p.x - s.x, p.y - s.y) < p.r + 1.15) smash(p);
  const fl = Math.floor(s.y / H); s.g0 = s.grip = Math.max(2, GRIP - fl * .22); s.popped = 0;
  if (f.ate) { s.combo++; if (s.combo > s.best) s.best = s.combo; combo(); } else if (s.combo && s.st !== 'rocket' && !(hit && hit.type === 'whoopee')) { s.combo = 0; combo(); }
  if (!hit) return;
  if (hit.type === 'whoopee') { play('fart'); buzz([20, 20, 30]); hit.m.scale.set(1.5, 1.4, .35); hit.k = 1; pop('PFFFT!', s.x, s.y + 1, '#ff8fc0', 1); add(5 * mult(), s.x, s.y - 1, '#ff8fc0'); s.shake = .4; for (let i = 0; i < 16; i++) puffs.add(s.x + rnd(-1, 1), s.y - 1, 1, rnd(-4, 4), rnd(-7, -1), rnd(0, 3), rnd(.8, 1.8), pick(['#d7f59a', '#fff3b8', '#c4e87a']), .9, -2, 1.4); setTimeout(() => { if (s.st === 'stuck' && s.mode === 'play' && !drag?.live) launch({ vx: -s.x * .5, vy: 24.5, T: 1.18, h: 4 }); }, 130); }
  if (hit.type === 'switch' && !hit.used) { hit.used = 1; play('click'); hit.m.rotation.z = Math.PI; s.dark = 10; pop('LIGHTS OUT!', s.x, s.y + 1.5, '#d8ff3a', 1); tip('dark', 'Everything counts double in the dark', 3); const base = s.y; for (let i = 0; i < 12; i++) { const r = rooms.find(r => base >= r.y && base < r.y + H) || rooms[0]; const b = addBug(r, 'fire', rnd(-4.4, 4.4), base + 2.5 + i * 1.3); b.s = .01; } }
  if (hit.slip) { s.slip = hit; play('slip'); tip('slip', 'Glass is slippery!', 2); }
  if (hit.cat && hit.st !== 'gone') { hit.st = 'gone'; play('meow'); pop('MROWR!', s.x, s.y + 1.4, '#ffe54a', 1); add(10 * mult(), s.x, s.y, '#ffe54a'); hit.vy = 12; hit.vx = s.x > 0 ? -7 : 7; }
}
const solid = (x, y) => { for (const r of rooms) { const b = r.f.geometry.boundingBox || (r.f.geometry.computeBoundingBox(), r.f.geometry.boundingBox), ly = y - r.y - 1.3; if (ly > -.2 && ly < [4.1, 7, 3.4, 2.5, 3, 3.6, 3.6][r.i % 7]) return 2.2; if (Math.abs(y - (r.y + H)) < 1.7) return 2.75; } return 0; };
function combo() { const e = $('combo'); e.textContent = s.combo > 1 ? `x${Math.min(9, s.combo)}` : ''; e.classList.remove('b'); void e.offsetWidth; e.classList.add('b'); if (s.combo === 3) pop('YUM!', s.x, s.y + 2, '#8cf01e', 1); if (s.combo === 6) { pop('GECK-YEAH!', s.x, s.y + 2, '#ffd62e', 1); play('up'); } if (s.combo === 9) { pop('SPLATASTIC!', s.x, s.y + 2, '#ff5aa0', 1); play('up'); } }
function smash(p) {
  p.dead = true; p.m.visible = false; const k = SMASH[p.type], c = geo(p.type).colors; play(k); if (k === 'glass' || k === 'pot') s.freeze = Math.max(s.freeze, .035); s.shake = Math.max(s.shake, .28); buzz(12);
  for (let i = 0; i < 18; i++) { const q = R() * 6.28, v = rnd(2, 9), dr = (k === 'goo' || k === 'pop') && i % 2; (dr ? drops : chunks).add(p.x + Math.cos(q) * .6, p.y + Math.sin(q) * .6, .6, Math.cos(q) * v + (s.f?.vx || 0) * .25, Math.sin(q) * v + 4, rnd(3, 11), rnd(.5, 1.5), pick(c), rnd(.8, 1.5)); }
  s.smashed++; add(2 * mult(), p.x, p.y, '#ffb35a'); if (k === 'goo') print(p.x, p.y, 0, 0, .8);
}
function eat(b) {
  b.eaten = .0001; b.fx = b.g.position.clone(); const t = tongues.find(t => !t.bug); if (t) { t.bug = b; t.visible = true; } play('lick');
}
function gulp(b) {
  scene.remove(b.g); b.gone = true; s.ate = s.st === 'stuck' && s.t - s.ateT > .6 ? 0 : s.ate; s.ateT = s.t; if (s.f) s.f.ate++; const m = gk.mouth(new T.Vector3());
  if (b.kind === 'chili') { ignite(); return; }
  s.bugs++; save.bugs++; const n = (b.kind === 'gold' ? 10 : 1) * mult(); add(n, m.x + rnd(-.6, .6), m.y + .8, b.kind === 'gold' ? '#ffd62e' : '#fff'); play('crunch', s.ate++); if (b.kind === 'gold') { play('gold'); s.freeze = .05; } buzz(6);
  for (let i = 0; i < 6; i++) chunks.add(m.x, m.y, m.z + .3, rnd(-5, 5), rnd(0, 7), rnd(2, 6), rnd(.25, .5), BUGC[b.kind], .6);
}
function ignite() { s.rocket = 1.9; s.hot = s.t; s.st = 'rocket'; gk.letGo(); s.slip = null; drag = null; dots.count = 0; ring.visible = false; snd.stretch(0); gk.drag.set(0, 0, 0); s.f = { vx: 0, vy: 24, ate: 1, t: 0, x0: s.x, y0: s.y, T: 9 }; s.rv = 12; s.tx = s.x; play('rocket'); buzz([30, 30, 60]); pop('SPICY!', s.x, s.y + 5, '#ff7a1a', 1); s.shake = .6; tip('hot', 'Slide your finger to steer!', 2.5); }
function through(r) { // smash up through the ceiling
  if (r.hole) return; const h = r.hole = make('hole'); h.castShadow = false; h.position.set(s.x, r.y + H, 2.86); h.rotation.z = R() * 6; scene.add(h); play('boom'); buzz([40, 20, 40]); s.shake = 1; s.freeze = .07;
  for (let i = 0; i < 46; i++) { const q = R() * 6.28, v = rnd(3, 13); chunks.add(s.x + Math.cos(q) * 1.2, r.y + H + Math.sin(q) * 1.2, 2.9, Math.cos(q) * v, Math.sin(q) * v + 5, rnd(2, 10), rnd(.7, 2.2), pick(['#f3e2bd', '#b7743a', '#c98d52', '#4a2f26', '#fff']), rnd(.9, 1.8)); }
  for (let i = 0; i < 14; i++) puffs.add(s.x + rnd(-1.5, 1.5), r.y + H + rnd(-1, 1), 3, rnd(-5, 5), rnd(-2, 5), rnd(0, 3), rnd(1, 2.2), '#f6e6cc', 1.1, 0, 1.5);
  if (r.i + 1 > s.room) enter(r.i + 1);
}
function enter(i) { s.room = i; while (rooms[rooms.length - 1].i < i + 1) buildRoom(rooms[rooms.length - 1].i + 1); while (rooms[0].i < i - 1) dropRoom(rooms.shift()); add(20 * mult(), s.x, s.y + 1, '#8cf01e'); const b = document.createElement('b'); b.className = 'o'; b.textContent = ROOMS[i % 7].name; $('room').replaceChildren(b); if (vac.y > s.y - 11) vac.y = s.y - 11; }
function drop() { s.st = 'fall'; s.fv = 1; s.ft = 0; gk.letGo(); gk.fear = 1; play('fall'); s.combo = 0; combo(); if (drag) { gk.drag.set(0, 0, 0); dots.count = 0; ring.visible = false; snd.stretch(0); } }
function caught() { if (s.mode !== 'play') return; s.mode = 'sucked'; s.st = 'gone'; s.slip = null; s.dead = 0; gk.letGo(); drag = null; dots.count = 0; ring.visible = false; snd.stretch(0); gk.drag.set(0, 0, 0); s.sx = s.x; s.sy = s.y; s.slow = 1; play('suck'); buzz([60, 40, 120]); gk.fear = 1; $('tip').classList.remove('on'); snd.mood(1); }
function over() {
  $('tip').classList.remove('on'); $('room').textContent = '';
  s.mode = 'over'; s.wait = .5; const nb = s.score > save.best, was = save.bugs - s.bugs; if (nb) save.best = s.score; keep(); const u = SKINS.find(k => k.need > was && k.need <= save.bugs), nx = SKINS.find(k => k.need > save.bugs);
  $('ot').textContent = pick(['Slurped!', 'Vacuumed!', 'Thwoop!']); $('os').textContent = s.score; $('ob').textContent = nb ? `New best! ${s.bugs} bugs eaten` : `Best ${save.best}  ·  ${s.bugs} bugs eaten`; $('un').textContent = u ? `New gecko: ${u.name}!` : nx ? `${nx.need - save.bugs} more bugs for ${nx.name}` : ''; if (u) { save.skin = SKINS.indexOf(u); keep(); play('up'); gk.skin(save.skin); }
  $('over').hidden = false; $('score').hidden = true; $('combo').textContent = '';
}

// ---------- input
const cv = $('c');
cv.addEventListener('pointerdown', e => { snd.start(); if (s.mode === 'over' || s.mode === 'sucked' || drag) return; try { cv.setPointerCapture(e.pointerId); } catch {} drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, t: performance.now() }; if (s.st === 'rocket') s.tx0 = s.tx; });
cv.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) { drag.cx = e.clientX; drag.cy = e.clientY; if (s.st === 'rocket') s.tx = clamp((s.tx0 ?? s.x) + (e.clientX - drag.x) * unit() * 1.5, -4.4, 4.4); } });
const up = e => { if (!drag || e.pointerId !== drag.id) return; if (e.type === 'pointercancel') { drag = null; dots.count = 0; ring.visible = false; gk.drag.set(0, 0, 0); snd.stretch(0); s.slow = 1; return; } if (s.st === 'fly' && performance.now() - drag.t < 220 && Math.hypot(drag.cx - drag.x, drag.cy - drag.y) < 12) { drag = null; if (s.f.t > .12) { s.f.T = Math.min(s.f.T, s.f.t + .05); } return; } release(); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
$('again').onclick = () => { snd.start(); reset(); }; addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && s.mode === 'over' && s.wait <= 0 && document.activeElement !== $('again')) reset(); });
const icon = () => $('snd').classList.toggle('off', !save.sound); icon(); $('snd').onclick = () => { snd.start(); save.sound = snd.toggle(); keep(); icon(); };
document.addEventListener('visibilitychange', () => document.hidden ? snd.sleep() : snd.wake());

// ---------- the step
function step(real) {
  let dt = real; if (s.freeze > 0) { s.freeze -= real; dt = real * .08; }
  const live = drag && s.st === 'stuck' && (s.mode === 'menu' || s.mode === 'play'); s.slow = lerp(s.slow, live && gk.drag.length() > .5 ? .5 : 1, 1 - Math.exp(-real * 14)); dt *= s.slow; s.t += dt;
  const V = s.mode === 'play' || s.mode === 'menu';
  if (s.st === 'stuck' && V) {
    if (live) { const [px, py, u] = pullVec(); drag.live = 1; gk.drag.x = lerp(gk.drag.x, px, .5); gk.drag.y = lerp(gk.drag.y, py, .5); gk.fear = u * .35; snd.stretch(u); gk.look.set(-px / PULL, -py / PULL, 0); aim(px, py, u); } else gk.fear = lerp(gk.fear, 0, .1);
    if (s.slip) { const v = 2.4 * dt; s.y -= v; gk.c.y -= v; gk.f.forEach(f => f.a.y -= v); if (R() < .3) drops.add(s.x + rnd(-1.2, 1.2), s.y + .8, s.z + .1, 0, 0, 0, .3, gk.color, .9, 0); if (s.y < s.slip.y - s.slip.hh - .3) { s.slip = null; } }
    if (s.mode === 'play' && !s.slip) {
      s.grip -= dt; const k = 1 - s.grip / s.g0, want = k > .97 ? 4 : k > .8 ? 3 : k > .62 ? 2 : k > .42 ? 1 : 0, ord = gk.angle > 0 ? [2, 3, 1, 0] : [3, 2, 0, 1];
      if (want < 4) gk.f[ord[want]].tr = clamp((k - [.25, .5, .7, .86][want]) * 6, 0, 1); if (k > .5) gk.fear = Math.max(gk.fear, (k - .5) * 2);
      while (s.popped < want) { const f = gk.f[ord[s.popped++]]; f.on = false; f.v.set(rnd(-3, 3), 3, 9); play('pop', s.popped); buzz(5); for (let i = 0; i < 4; i++) drops.add(f.p.x, f.p.y, f.p.z + .2, rnd(-3, 3), rnd(0, 4), rnd(1, 4), .35, gk.color, .5); if (s.popped === 4) { drop(); break; } }
    }
  } else if (s.st === 'fly') {
    const f = s.f; f.t += dt; const end = f.t >= f.T, t = Math.min(f.t, f.T), [x, y] = at(f, t), k = t / f.T; gk.vel.set((x - s.x) / Math.max(dt, .001) * .9, (y - s.y) / Math.max(dt, .001) * .9, 0); s.x = x; s.y = y; const z1 = solid(x, y);
    gk.c.set(x, y, lerp(f.z0, z1, k) + 4 * f.h * k * (1 - k) + .5); const vy = f.vy - GRAV * t, vx = f.vx * ((Math.floor((f.x0 + f.vx * t + SIDE) / (SIDE * 2)) % 2) ? -1 : 1), ta = Math.atan2(-vx, Math.max(3, vy + 4)); gk.angle = lerp(gk.angle, clamp(ta, -1.2, 1.2), 1 - Math.exp(-dt * 12)); gk.flip = f.spin * Math.PI * 2 * k * k * (3 - 2 * k); gk.fear = lerp(gk.fear, .25, .1);
    if (R() < .7) trail.add(x + rnd(-.3, .3), y + rnd(-.3, .3), gk.c.z - .4, 0, 0, 0, rnd(.6, 1.2), s.combo >= 6 ? col.setHSL(R(), 1, .6) : gk.color, .35, 0);
    sweep(); if (end && s.st === 'fly') land();
  } else if (s.st === 'rocket') {
    s.rocket -= dt; s.rv = lerp(s.rv, s.rocket > .35 ? 24 : 8, 1 - Math.exp(-dt * 5)); const ox = s.x; s.y += s.rv * dt; s.x = lerp(s.x, clamp(s.tx, -4.4, 4.4), 1 - Math.exp(-dt * 9)); gk.c.set(s.x, s.y, lerp(gk.c.z, 3.6, 1 - Math.exp(-dt * 6))); gk.vel.set((s.x - ox) / Math.max(dt, .001) * .8, s.rv * .9, 0); gk.angle = clamp(-(s.x - ox) / Math.max(dt, .001) * .05, -.7, .7); gk.flip = 0; gk.u.heat.value = Math.min(1, gk.u.heat.value + dt * 6); gk.fear = .9; s.shake = Math.max(s.shake, .2);
    for (let i = 0; i < 2; i++) trail.add(s.x + rnd(-.4, .4), s.y - 1.6, 3.2, rnd(-2, 2), rnd(-9, -3), 0, rnd(1.4, 3.2), pick(['#ff3a10', '#ff9a1a', '#ffe14a']), .4, 0); puffs.a.length < 60 && puffs.add(s.x, s.y - 2.5, 3, rnd(-2, 2), -4, 0, 1.4, '#ffe0c8', .7, 0, 1.4);
    sweep(2.7); if (s.rocket <= 0) { s.f.vx = 0; s.f.vy = 8; s.f.t = 0; s.f.x0 = s.x; land(); }
  } else if (s.st === 'fall') {
    s.ft += dt; s.fv += 26 * dt; s.y -= s.fv * dt; gk.vel.set(0, -s.fv * .9, 0); gk.c.set(s.x, s.y, lerp(gk.c.z, 1.6 + solid(s.x, s.y), .1)); gk.angle += dt * 5; if (s.ft > .62 && s.y > vac.y + 1) { s.f = { vx: 0, vy: 1, t: 0, x0: s.x, ate: 0 }; land(); s.grip = s.g0 = Math.min(s.g0, 2.6); tip('phew', 'Phew! Don’t wait so long', 2); }
  }
  if (s.st !== 'rocket') gk.u.heat.value = Math.max(0, gk.u.heat.value - dt * 2.5); gk.u.rain.value = lerp(gk.u.rain.value, s.combo >= 6 ? 1 : 0, .06);
  if (s.mode === 'play') for (const r of rooms) if (!r.hole && s.y > r.y + H - 1.1 && s.st !== 'fall') through(r);
  if (s.mode === 'play' && s.y - 10 > s.top) { const n = Math.floor(s.y - 10) - Math.floor(s.top); s.top = s.y - 10; if (n > 0) { s.score += n; $('score').textContent = s.score; } }
  if (s.st !== 'stuck' || !live) { const b = near(); if (b) gk.look.lerp(v3.set(clamp((b.x - s.x) / 4, -1, 1), clamp((b.y - s.y - 1.3) / 4, -1, 1), 0), .15); else gk.look.lerp(v3.set(0, 0, 0), .1); }
  stepBugs(dt); stepProps(dt); stepVac(dt);
  if (s.mode === 'sucked') {
    s.dead += dt; const k = Math.min(1, s.dead / .5), my = vac.y - .6; gk.vel.set(0, 0, 0);
    if (s.dead < .5) { gk.c.set(lerp(s.sx, 0, k * k), lerp(s.sy, my, k * k * k), 2 + k * 2); gk.scale = 1 - .75 * k; gk.angle += dt * 16 * k; s.shake = .5; }
    else { if (!s.in) { s.in = 1; s.shake = .7; gk.c.set(0, vac.y - 5, 4.3); gk.n.forEach(n => n.p.copy(gk.c)); gk.angle = .3; for (let i = 0; i < 16; i++) puffs.add(rnd(-3, 3), vac.y, 4, rnd(-4, 4), rnd(2, 8), 0, rnd(1, 2), '#fff3e0', .9, 0, 1.4); } gk.scale = lerp(gk.scale, .98, .15); }
    if (s.dead > 1.15) over();
  } else if (s.mode !== 'over') s.in = 0;
  if (s.mode === 'over' || (s.mode === 'sucked' && s.in)) { s.wait -= dt; gk.c.set(Math.sin(s.t * 1.7) * .22, vac.y - 5.1 + Math.sin(s.t * 2.6) * .14, 4.3); gk.angle = Math.sin(s.t * 1.1) * .5; gk.flip = 0; gk.fear = .55; gk.look.set(Math.sin(s.t * .9), Math.cos(s.t * 1.3), 0); }
  s.dark = Math.max(0, s.dark - dt); s.darkK = lerp(s.darkK, s.dark > 0 && s.mode === 'play' ? 1 : 0, 1 - Math.exp(-dt * 9)); gk.u.glow.value = s.darkK * .75;
  gk.update(Math.min(dt, .04)); for (const b of [chunks, drops, puffs, trail]) b.step(dt); goo.forEach(m => { if (m.visible) { m.scale.setScalar(lerp(m.scale.x, m.userData.s, .35)); m.material.opacity -= dt * .035; if (m.material.opacity <= 0) m.visible = false; } }); stepTongues();
  view(real);
}
function aim(px, py, u) {
  if (u < .16) { dots.count = 0; ring.visible = false; return; } const f = flight(px, py, u); f.x0 = s.x; f.y0 = s.y; const n = 15; for (let i = 0; i < n; i++) { const t = (i + 1 + s.t * 5 % 1) / (n + 1) * f.T, [x, y] = at(f, t), k = t / f.T; dummy.position.set(x, y, 1 + 4 * f.h * k * (1 - k)); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1.15 - k * .35); dummy.updateMatrix(); dots.setMatrixAt(i, dummy.matrix); } dots.count = n; dots.instanceMatrix.needsUpdate = true;
  const [x, y] = at(f, f.T); ring.visible = true; ring.position.set(x, y, solid(x, y) + .5); ring.scale.setScalar(1 + .1 * Math.sin(s.t * 14)); const p = props.find(p => !p.dead && !p.smash && Math.hypot(p.x - x, p.y - y) < (p.r || 1.5)); ring.material.color.set(p ? p.type === 'whoopee' ? '#ff6aa8' : p.slip ? '#7ad8ff' : '#ffe54a' : '#fff');
}
const near = () => { let b = null, d = 6; for (const q of bugs) { if (q.eaten || q.gone) continue; const e = Math.hypot(q.x - s.x, q.y - s.y); if (e < d) { d = e; b = q; } } return b; };
function sweep(r = CATCH) {
  for (const b of bugs) if (!b.eaten && !b.gone && !(b.kind === 'chili' && s.t - s.hot < 9) && Math.hypot(b.x - s.x, b.y - s.y - .5) < r + (b.kind === 'chili' ? .3 : 0)) eat(b);
  for (const p of props) if (p.smash && !p.dead && Math.hypot(p.x - s.x, p.y - s.y) < p.r + (r > 2 ? .9 : .15)) smash(p);
}
function stepBugs(dt) {
  for (const b of bugs) {
    b.t += dt; const lim = b.kind === 'chili' ? 0 : .35; if (b.s < 1.2 && b.kind !== 'chili') b.s = Math.min(1.25, b.s + dt * 3);
    if (!b.eaten) { b.x = b.hx + Math.sin(b.t * 1.9) * lim; b.y = b.hy + Math.sin(b.t * 2.7 + 1) * lim * .8; b.g.position.set(b.x, b.y, b.z + Math.sin(b.t * 3) * .15); b.g.rotation.z = Math.cos(b.t * 1.9) * -.35 + (b.kind === 'chili' ? .2 : 0); b.g.scale.setScalar(b.s * (b.kind === 'chili' ? 1 + .1 * Math.sin(b.t * 7) : 1)); const fl = b.kind === 'moth' ? 17 : 55; for (const w of b.w) w.rotation.y = -.35 - .75 * Math.abs(Math.sin(b.t * fl)); if (s.mode === 'play' && b.y < vac.y + 1) { scene.remove(b.g); b.gone = true; } }
    else { b.eaten += dt; const k = clamp((b.eaten - .05) / .1, 0, 1); gk.mouth(v3); b.g.position.lerpVectors(b.fx, v3, k * k); b.g.scale.setScalar(b.s * (1 - k * .5)); if (k >= 1) gulp(b); }
  }
  if (bugs.some(b => b.gone)) bugs = bugs.filter(b => !b.gone);
}
function stepTongues() { const Y = new T.Vector3(0, 1, 0); for (const t of tongues) { const b = t.bug; if (!b) continue; if (b.gone || !b.eaten) { t.bug = null; t.visible = false; continue; } const m = gk.mouth(new T.Vector3()), e = b.g.position, k = Math.min(1, b.eaten / .05), p = m.clone().lerp(e, k), d = p.clone().sub(m), l = d.length(); t.b.position.copy(p); t.s.position.copy(m).addScaledVector(d, .5); t.s.scale.set(1, Math.max(.01, l), 1); l > .01 && t.s.quaternion.setFromUnitVectors(Y, d.normalize()); } }
function stepProps(dt) {
  for (const p of props) {
    if (p.type === 'whoopee') { p.m.scale.lerp(v3.set(1 + Math.sin(s.t * 3 + p.y) * .03, 1 + Math.sin(s.t * 3 + p.y) * .03, 1 + Math.sin(s.t * 3 + p.y) * .12), .16); continue; }
    if (!p.cat) continue;
    if (p.st === 'gone') { p.vy -= 26 * dt; p.cg.position.x += p.vx * dt; p.cg.position.y += p.vy * dt; p.cg.position.z = 2; p.cg.rotation.z -= p.vx * dt * .9; p.paw.visible = false; continue; }
    const dx = s.x - p.hx, dy = s.y - p.hy, d = Math.hypot(dx, dy), see = d < 4.3 && s.st === 'stuck' && s.mode === 'play';
    p.head.rotation.set(clamp(-dy * .09, -.45, .45), clamp(dx * .14, -.7, .7), clamp(-dx * .03, -.2, .2)); p.tail.rotation.z = Math.sin(s.t * (see ? 9 : 2)) * .25; p.cg.position.x = see ? Math.sin(s.t * 30) * .05 * p.wait : 0;
    p.wait = see ? p.wait + dt / 1.5 : Math.max(0, p.wait - dt * 2); for (const e of p.eyes) e.scale.setScalar(1 + Math.min(1, p.wait) * .35);
    if (see && p.wait > .25) tip('cat', 'The cat sees you. Move!', 2);
    if (p.wait >= 1 && p.st === 'sit') { p.st = 'swat'; p.sw = 0; p.tx = s.x; p.ty = s.y; play('swipe'); }
    if (p.st === 'swat') { p.sw += dt; const k = Math.sin(Math.min(1, p.sw / .34) * Math.PI), a = Math.atan2(-(p.tx - p.hx), p.ty - p.hy) + (p.sw / .34 - .5) * .7; p.paw.visible = true; p.paw.position.set(p.hx, p.hy - .4, 1.7); p.paw.rotation.z = a; const L = Math.max(.1, k * Math.hypot(p.tx - p.hx, p.ty - p.hy)); p.paw.scale.set(1.3, L, 1.3); if (p.sw > .15 && !p.hit) { p.hit = 1; if (s.st === 'stuck' && Math.hypot(s.x - p.tx, s.y - p.ty) < 1.4) { play('splat', .2); s.shake = .5; pop('BAP!', s.x, s.y + 1, '#ffe54a', 1); s.popped = 4; drop(); } } if (p.sw > .34) { p.st = 'sit'; p.wait = 0; p.hit = 0; p.paw.visible = false; } }
  }
}
function stepVac(dt) {
  const gap = s.y - vac.y; if (s.mode === 'play' && s.t > 0) { const lvl = s.top / H, v = Math.min(5.6, 1.15 + lvl * .2) * (gap > 11 ? 1.35 : 1) * (s.st === 'rocket' ? 0 : 1); vac.v = lerp(vac.v, v, .03); vac.y += vac.v * dt; if (gap > 17) vac.y = s.y - 17; if (gap < 1.7 && s.st !== 'rocket' && !(s.st === 'fly' && s.f.vy - GRAV * s.f.t > 0)) caught(); if (gap < 9 && s.mode === 'play') tip('vac', 'The vacuum is coming!', 2.4); }
  const near = clamp(1 - (gap - 2) / 15, 0, 1), jit = near * .05; vac.g.position.set(Math.sin(s.t * 47) * jit, vac.y + Math.sin(s.t * 39) * jit, 0); vac.g.visible = vac.y > camY - viewH; snd.vac(s.mode === 'play' ? .1 + near : s.mode === 'sucked' ? 1 : s.mode === 'over' ? .12 : 0); vac.eyes.forEach(e => { e.rotation.y = clamp((s.x - e.position.x) * .07, -.6, .6); e.rotation.x = s.mode === 'over' ? .3 : -.45; });
  if (s.mode === 'play' && gap < 13 && puffs.a.length < 50 && R() < .35 * near + .05) puffs.add(rnd(-5, 5), vac.y + rnd(3, 6.5), rnd(1, 3), 0, -9, 0, rnd(.2, .45), '#fff', .5, 10, 1);
  $('fx').style.boxShadow = s.mode === 'play' && gap < 8 ? `inset 0 -${Math.round((8 - gap) * 11)}px 80px -40px rgba(255,20,40,.7)` : ''; snd.mood(s.mode === 'play' && gap < 6 || s.combo >= 6 ? 2 : s.mode === 'over' || s.mode === 'sucked' ? 1 : 0);
}
const LC = new T.Color(), BG = new T.Color(ROOMS[0].out); scene.background = BG;
function view(dt) {
  const k = 1 - Math.exp(-dt * (s.st === 'rocket' ? 9 : 5)), end = s.mode === 'sucked' || s.mode === 'over'; let ty = s.mode === 'menu' ? 11 : s.y + viewH * .16, tz = 1; if (end) { ty = vac.y - 3; tz = s.in ? .82 : .95; } else { tz = 1 - gk.drag.length() / PULL * .05 + (s.st === 'rocket' ? .1 : 0); ty += gk.drag.y * .25; }
  camY = lerp(camY, ty, k); camX = lerp(camX, end ? 0 : s.x * .13, k); zoom = lerp(zoom, tz, k); s.shake *= Math.exp(-dt * 7); const j = calm ? 0 : s.shake * .5;
  cam.position.set(camX + rnd(-j, j), camY - 2.2 + rnd(-j, j), dist * zoom + 1); cam.lookAt(camX * .9, camY, 1); cam.rotation.z += camX * .008;
  sun.target.position.set(0, camY, 0); sun.position.set(-8, camY + 13, 17); const fl = clamp(Math.floor(camY / H), 0, 1e6), d = ROOMS[fl % 7], e = 1 - Math.exp(-dt * 4), D = 1 - s.darkK * .93;
  sun.color.lerp(LC.set(d.light), e); sun.intensity = 2.5 * (.55 + d.amb * .45) * D; hemi.intensity = .95 * d.amb * (1 - s.darkK * .85); scene.environmentIntensity = .62 * d.amb * (1 - s.darkK * .85); BG.lerp(LC.set(d.out).multiplyScalar(D), e);
}

// ---------- loop
let last = 0, slowF = 0, frames = 0;
function loop(t) { requestAnimationFrame(loop); if (window.splat.hold) return; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; step(dt); ren.render(scene, cam); if (++frames > 60 && quality) { slowF = lerp(slowF, dt > .026 ? 1 : 0, .02); if (slowF > .7) { quality--; slowF = 0; frames = 0; size(); if (!quality) ren.shadowMap.type = T.PCFShadowMap; } } }
window.splat = { s, gk, vac, step, save, ROOMS, get bugs() { return bugs; }, get props() { return props; }, get rooms() { return rooms; }, reset, enter, render: () => ren.render(scene, cam), info: ren.info, fling(px, py) { if (s.st !== 'stuck') return; if (s.mode === 'menu') { s.mode = 'play'; $('menu').classList.add('off'); $('score').hidden = false; } const u = Math.min(1, Math.hypot(px, py) / PULL); play('twang', u); launch(flight(px, py, u)); }, flight, at, buildRoom, camTo(y) { camY = y; }, pull(x, y) { drag = { id: -1, x: 0, y: 0, cx: x, cy: y }; }, drop: () => release(), hold: false };
for (const n of allNames) geo(n);
reset(); ren.compile(scene, cam);
$('hand').style.setProperty('--hy', Math.round(toScreenY(10.2)) + 'px'); function toScreenY(y) { view(0); cam.updateMatrixWorld(); return toScreen(0, y)[1]; }
$('load').style.opacity = 0; setTimeout(() => $('load').remove(), 450); requestAnimationFrame(loop);
