import * as THREE from './three.module.min.js';
import { TYPES, BOMB, geoOf } from './props.js';
import { S, DISC, WORLDS, metersAt, sizeText, shared, propMaterial, groundMaterial, discGeometry, MAXH } from './worlds.js';
import { UP, FUSE, PERM, SKINS, newMission } from './data.js';
import { Sound } from './sound.js';

const $ = id => document.getElementById(id), rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, pick = a => a[Math.random() * a.length | 0], TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- save ---------- */
const KEY = 'hungry-void-1';
const save = { dust: 0, best: 0, maxWorld: 0, seen: {}, skin: 'void', skins: ['void'], perm: {}, missions: [], done: 0, runs: 0, sound: true, from: 0, tips: {} };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
const fillMissions = () => { while (save.missions.length < 3) save.missions.push(newMission(save, TYPES, WORLDS)); };
fillMissions(); Sound.set(save.sound);

/* ---------- renderer ---------- */
let R;
try { R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('err').hidden = false; $('err').textContent = 'This game needs WebGL, which this browser has turned off. Try another browser.'; throw e; }
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NoToneMapping;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 900);
scene.background = new THREE.Color('#58b947');
{ // small studio environment so plastic catches highlights
  const es = new THREE.Scene(); es.background = new THREE.Color('#8d90a8');
  const add = (col, I, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(I), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
  add('#ffffff', 9, -3, 6, 3, 5, 3); add('#cfe2ff', 3, 6, 3, -3, 3, 6); add('#ffd9b0', 2, 0, -5, 0, 9, 9);
  const p = new THREE.PMREMGenerator(R); scene.environment = p.fromScene(es, .03).texture; p.dispose();
}
const sun = new THREE.DirectionalLight('#fff', 2.6), hemi = new THREE.HemisphereLight('#fff', '#fff', 1.4);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; scene.add(sun, sun.target, hemi);

let vw = 1, vh = 1, camK = 20, dpr = Math.min(devicePixelRatio || 1, 2);
function resize() {
  vw = innerWidth; vh = innerHeight; R.setPixelRatio(dpr); R.setSize(vw, vh, false); cam.aspect = vw / vh; cam.updateProjectionMatrix();
  camK = Math.max(9.4 / cam.aspect, 13.5) / (2 * Math.tan(cam.fov * Math.PI / 360));
}
addEventListener('resize', resize); resize();

/* ---------- the void ---------- */
const rimGeo = new THREE.TorusGeometry(1.05, .075, 10, 72).rotateX(Math.PI / 2);
const innerGeo = new THREE.CylinderGeometry(1, .92, 2.6, 48, 6, true).translate(0, -1.3, 0), floorGeo = new THREE.CircleGeometry(.95, 32).rotateX(-Math.PI / 2).translate(0, -2.58, 0);
class HoleView {
  constructor(skin, eyes = true) {
    this.g = new THREE.Group(); scene.add(this.g);
    this.u = { rim: { value: new THREE.Color() }, a: { value: new THREE.Color() }, p: { value: 0 }, fr: { value: 0 }, uTime: shared.uTime, base: { value: 1 } };
    this.rim = new THREE.Mesh(rimGeo, new THREE.ShaderMaterial({
      uniforms: this.u, vertexShader: 'varying vec3 v;varying vec3 n;void main(){v=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 rim;uniform float p,fr,uTime;varying vec3 v;varying vec3 n;void main(){float a=fract(atan(v.x,v.z)/6.28319+.5);float on=step(a,p);
        vec3 gold=vec3(1.,.8,.16);vec3 c=mix(rim*.92,gold,on);vec3 rb=.5+.5*cos(6.28319*(a*2.-uTime*1.5+vec3(0.,.33,.67)));c=mix(c,rb*1.2,fr);c*=.78+.3*clamp(n.y,0.,1.);gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    })); this.rim.scale.y = .8;
    this.inner = new THREE.Mesh(innerGeo, new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 a;uniform float uTime,fr;varying vec3 v;void main(){float d=-v.y/2.6;float an=atan(v.x,v.z);float s=sin(an*3.+d*9.-uTime*3.)*.5+.5;
        vec3 c=mix(a*1.5,vec3(.012,.004,.03),smoothstep(0.,.62,d));c+=a*s*.35*(1.-smoothstep(0.,.8,d));c=mix(c,vec3(1.,.5,.05)*(1.-d*1.3),fr*.55);gl_FragColor=vec4(max(c,vec3(0.)),1.);
        #include <colorspace_fragment>
      }`,
    }));
    this.floor = new THREE.Mesh(floorGeo, new THREE.MeshBasicMaterial({ color: '#04010a' }));
    this.g.add(this.rim, this.inner, this.floor); this.face = new THREE.Group(); this.g.add(this.face); this.eyes = []; this.blink = 2; this.look = [0, 0];
    this.withEyes = eyes; this.setSkin(skin);
  }
  setSkin(k) {
    this.skin = k; this.u.rim.value.set(k.rim); this.u.a.value.set(k.a); this.face.clear(); this.eyes = [];
    if (!this.withEyes) return;
    const mat = col => new THREE.MeshStandardMaterial({ color: col, roughness: .3, envMapIntensity: .6 }), W = mat('#ffffff'), B = new THREE.MeshBasicMaterial({ color: '#160a22' }), H = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const n = k.eyes, sph = new THREE.SphereGeometry(1, 20, 14);
    for (let i = 0; i < n; i++) {
      const a = n === 1 ? 0 : (i - (n - 1) / 2) * (n === 2 ? .62 : n === 3 ? .56 : .42), r = n === 1 ? .4 : n === 2 ? .3 : n === 3 ? .25 : .2 - Math.abs(i - 1.5) * .02;
      const e = new THREE.Group(); e.position.set(Math.sin(a) * 1.12, r * .72, -Math.cos(a) * 1.12);
      const w = new THREE.Mesh(sph, W), p = new THREE.Mesh(sph, B), h = new THREE.Mesh(sph, H); w.scale.setScalar(r); p.scale.set(r * .5, r * .5, r * .3); h.scale.setScalar(r * .16); w.castShadow = true;
      e.add(w, p, h); e.userData = { r, p, h }; this.eyes.push(e); this.face.add(e);
    }
    const put = (geo, col, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat(col)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; this.face.add(m); return m; };
    const cone = (r, h, s = 14) => new THREE.ConeGeometry(r, h, s);
    if (k.acc === 'cat') for (const i of [-1, 1]) { put(cone(.24, .5, 4), k.rim, i * .78, .3, -.98, -.2, .78, -i * .35); put(cone(.13, .3, 4), '#ffd1e3', i * .76, .3, -.86, -.2, .78, -i * .35); }
    if (k.acc === 'bunny') for (const i of [-1, 1]) { const m = put(new THREE.SphereGeometry(1, 14, 10), '#ffffff', i * .34, .82, -1.3, -.15, 0, -i * .22); m.scale.set(.15, .6, .1); const q = put(new THREE.SphereGeometry(1, 14, 10), '#ff9ec4', i * .34, .82, -1.23, -.15, 0, -i * .22); q.scale.set(.08, .45, .06); }
    if (k.acc === 'horns') for (const i of [-1, 1]) put(cone(.13, .5), '#fff1dc', i * .8, .3, -.95, -.3, 0, -i * .5);
    if (k.acc === 'frog') for (const e of this.eyes) { const m = put(new THREE.SphereGeometry(e.userData.r * 1.22, 16, 12), k.rim, e.position.x, e.position.y - .03, e.position.z - .12); }
    if (k.acc === 'crown') { put(new THREE.CylinderGeometry(.36, .32, .2, 16), '#ffc02e', 0, .72, -1.25, -.2); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; put(cone(.1, .24, 8), '#ffc02e', Math.sin(a) * .28, .92, -1.29 + Math.cos(a) * .28, -.2); } }
    if (k.acc === 'antenna') for (const i of [-1, 1]) { put(new THREE.CylinderGeometry(.03, .03, .6, 6), k.rim, i * .5, .62, -1.2, -.2, 0, -i * .35); put(new THREE.SphereGeometry(.1, 10, 8), '#ff5cb0', i * .61, .92, -1.26); }
    if (k.acc === 'unicorn') { put(cone(.14, .85), '#ffe066', 0, .72, -1.24, -.25); for (let i = 0; i < 3; i++) put(new THREE.TorusGeometry(.11 - i * .028, .022, 6, 14), '#ff7fd0', 0, .48 + i * .2, -1.18 - i * .05, 1.32); }
  }
  set(x, z, r, lx, lz, dt, joy = 0, mad = false) {
    this.g.position.set(x, 0, z); this.g.scale.setScalar(Math.max(r, .0001)); this.look[0] = lerp(this.look[0], lx, Math.min(1, dt * 10)); this.look[1] = lerp(this.look[1], lz, Math.min(1, dt * 10));
    this.blink -= dt; if (this.blink < -.13) this.blink = rnd(1.4, 4.5);
    const sq = this.blink < 0 ? .12 : 1;
    this.eyes.forEach(e => {
      const { r: er, p, h } = e.userData, k = 1 + joy * .28; e.scale.set(k * (mad ? 1.05 : 1), k * sq * (mad ? .62 : 1), k);
      const px = this.look[0] * .55, pz = .62 + this.look[1] * .3, py = .62 - this.look[1] * .25, L = Math.hypot(px, py, pz);
      p.position.set(px / L * er * .82, py / L * er * .82, pz / L * er * .82); h.position.set(px / L * er * .98 + er * .18, py / L * er * 1.0 + er * .2, pz / L * er * 1.0);
      p.lookAt(p.getWorldPosition(V1).add(V2.set(px, py, pz)));
    });
  }
}
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), UPV = new THREE.Vector3(0, 1, 0);
const skinOf = id => SKINS.find(s => s.id === id) || SKINS[0];
const me = new HoleView(skinOf(save.skin));
const twins = [0, 1, 2, 3, 4].slice(0, 4).map(() => { const h = new HoleView(SKINS[0]); h.g.visible = false; return h; });
const rivalV = new HoleView({ rim: '#ff2e4a', a: '#8f0a2a', eyes: 2, acc: 'horns' }); rivalV.g.visible = false;

/* ---------- world ---------- */
const discG = discGeometry(DISC), CAP = 230;
class World {
  constructor(w) {
    this.w = w; this.g = new THREE.Group(); scene.add(this.g); this.mat = propMaterial(); this.objs = []; this.patches = []; this.meshes = new Map();
    this.gmat = groundMaterial(); this.gmat.userData.u.uKind.value = w; this.ground = new THREE.Mesh(discG, this.gmat); this.ground.receiveShadow = true; this.ground.frustumCulled = false; this.g.add(this.ground);
    this.bmat = groundMaterial(); this.bmat.userData.u.uKind.value = (w + 1) % 7; this.back = new THREE.Mesh(discG, this.bmat); this.back.scale.set(S, 1, S); this.back.position.y = -2.4; this.back.frustumCulled = false; this.g.add(this.back);
    this.types = TYPES.filter(t => t.w === w); this.last = null;
  }
  mesh(i) {
    let m = this.meshes.get(i); if (m) return m;
    const geo = geoOf(TYPES[i]).clone(); geo.setAttribute('gold', new THREE.InstancedBufferAttribute(new Float32Array(CAP), 1));
    m = new THREE.InstancedMesh(geo, this.mat, CAP); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; this.meshes.set(i, m); this.g.add(m); return m;
  }
  dispose() { scene.remove(this.g); this.meshes.forEach(m => { m.geometry.dispose(); m.dispose(); }); this.mat.dispose(); this.gmat.dispose(); this.bmat.dispose(); }
}
let cur, old = null, suck = 0;

const PAT = {
  line: (n, d) => { const k = rnd(-.09, .09), o = []; let a = 0, x = 0, z = 0; for (let i = 0; i < n; i++) { o.push([x, z, a]); x += Math.cos(a) * d; z += Math.sin(a) * d; a += k; } return o; },
  wave: (n, d) => Array.from({ length: n }, (_, i) => [i * d * .85, Math.sin(i * .8) * d * 1.1, 0]),
  ring: (n, d) => { const q = Math.max(.6 * d, n * d / TAU); return Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU) * q, Math.sin(i / n * TAU) * q, i / n * TAU]); },
  grid: (n, d) => { const k = Math.ceil(Math.sqrt(n)); return Array.from({ length: n }, (_, i) => [(i % k) * d, (i / k | 0) * d, 0]); },
  spiral: (n, d) => Array.from({ length: n }, (_, i) => { const q = d * .62 * Math.sqrt(i + .3), a = i * 2.4; return [Math.cos(a) * q, Math.sin(a) * q, a]; }),
  arrow: (n, d) => Array.from({ length: n }, (_, i) => { const k = Math.ceil(i / 2), s = i % 2 ? 1 : -1; return [-k * d * .75, s * k * d * .75, 0]; }),
};
function spawnPatch(W, x, z, drop, delay = 0) {
  const r = run.r, roll = Math.random(), T = W.types, near = Math.hypot(x - run.x, z - run.z) < 5 * r;
  const [lo, hi] = roll < .6 || near && roll < .75 ? [.15, .5] : roll < .85 ? [.42, .88] : [.95, 2.8];
  let c = T.filter(t => t.size / r >= lo && t.size / r <= hi && t !== W.last);
  if (!c.length) { const m = Math.sqrt(lo * hi) * r; c = [T.slice().sort((a, b) => Math.abs(Math.log(a.size / m)) - Math.abs(Math.log(b.size / m)))[0]]; }
  const t = pick(c); W.last = t; const q = t.size / r, land = q > .92, items = [], d = t.size * 2.3 + .05 * r;
  if (land) {
    items.push([t.i, 0, 0, t.size, rnd(TAU)]);
    const sm = T.filter(k => k.size / r > .14 && k.size / r < .5), k = sm.length ? pick(sm) : null;
    if (k) { const R0 = t.size + k.size * 1.7, n = Math.min(18, TAU * R0 / (k.size * 2.6) | 0); for (let i = 0; i < n; i++) items.push([k.i, Math.cos(i / n * TAU) * R0, Math.sin(i / n * TAU) * R0, k.size, -i / n * TAU]); }
  } else {
    const n = clamp(Math.round(1.5 / q * rnd(1.4, 2.6)), 3, 15), head = rnd(TAU), pat = t.move === 'march' || t.move === 'drive' ? 'line' : pick(['line', 'wave', 'ring', 'grid', 'spiral', 'arrow', 'ring', 'spiral']);
    const P = PAT[pat](n, d * (t.move === 'drive' ? 1.25 : 1)); let cx = 0, cz = 0; P.forEach(p => { cx += p[0] / n; cz += p[1] / n; });
    const cs = Math.cos(head), sn = Math.sin(head); P.forEach(([a, b, h]) => { a -= cx; b -= cz; items.push([t.i, a * cs - b * sn, a * sn + b * cs, t.size * rnd(.92, 1.08), t.move ? -head - h : rnd(TAU)]); });
  }
  let rad = 0; items.forEach(i => rad = Math.max(rad, Math.hypot(i[1], i[2]) + i[3]));
  if (Math.hypot(x, z) > DISC - rad - .4 * r) return false;
  if (old && Math.hypot(x, z) < DISC / S + rad) return false;
  if (near && Math.hypot(x - run.x, z - run.z) < rad + r * 1.4) return false;
  for (const p of W.patches) if (Math.hypot(p.x - x, p.z - z) < (p.n < p.n0 * .4 ? p.rad * .35 : p.rad) + rad + .22 * r) return false;
  if (W.objs.length + items.length > 560) return false;
  const p = { x, z, rad, n: 0 }; W.patches.push(p);
  // bombs sit beside food, never on the opening bites
  if (run.t > 25 && Math.random() < .1 + run.depth * .022 && !land) items.push([BOMB, rad + r * .5, 0, r * .4, 0]);
  const goldP = (.012 + .012 * lv('gold') + .005 * (save.perm.luck || 0));
  for (const [i, ox, oz, s, a] of items) {
    if (i !== BOMB) { p.n++; p.n0 = p.n; } W.objs.push({ t: i, x: x + ox, z: z + oz, y: drop ? r * rnd(9, 15) : 0, vy: 0, s, a, st: 0, tl: 0, ta: 0, sc: 0, dl: delay + rnd(.25), p, gold: i !== BOMB && Math.random() < goldP ? 1 : 0, vx: 0, vz: 0, drop, mv: TYPES[i].move, hx: x + ox, hz: z + oz, ph: rnd(9) });
  }
  return true;
}
function stock(W, first) {
  const r = run.r, lim = 20 * r;
  for (let i = W.patches.length - 1; i >= 0; i--) { const p = W.patches[i]; if (p.n <= 0 || Math.hypot(p.x - run.x, p.z - run.z) > lim + p.rad + 3 * r) { p.dead = true; W.patches.splice(i, 1); } }
  if (first) { for (let i = 0; i < 520; i++) { const a = rnd(TAU), d = Math.sqrt(rnd()) * lim; spawnPatch(W, run.x + Math.cos(a) * d, run.z + Math.sin(a) * d, false, d / lim * .9); } return; }
  for (let i = 0; i < 5; i++) { // off-screen first
    const a = Math.random() < .5 ? rnd(TAU) : Math.atan2(run.vz, run.vx) + rnd(-1, 1), d = rnd(14.5, 19.5) * r; spawnPatch(W, run.x + Math.cos(a) * d, run.z + Math.sin(a) * d, false);
  }
  // keep something worth eating in view: let it rain
  if ((run.rain -= 1) < 0) {
    run.rain = 20; let food = 0; for (const o of W.objs) if (!o.st && o.t !== BOMB && o.s < r * .9 && Math.hypot(o.x - run.x, o.z - run.z) < 9 * r) food += (o.s / r) ** 2;
    if (food < 5.5) for (let i = 0; i < 8; i++) { const a = rnd(TAU), d = rnd(3.5, 9) * r; if (spawnPatch(W, run.x + Math.cos(a) * d, run.z + Math.sin(a) * d, true)) break; }
  }
}

/* ---------- run ---------- */
const IN = { on: false, ox: 0, oy: 0, x: 0, y: 0, dx: 0, dy: 0, keys: {} };
let state = 'home', run, draft = null, rival = null, time = 0, bolts = [];
const lv = k => run ? run.up[k] || 0 : 0;
function freshRun(w = 0) {
  return { w, uni: 1, depth: w, x: 0, z: 0, vx: 0, vz: 0, r: 1, m: 1, pop: 0, popV: 0, energy: 1, dying: 0, chain: 0, chainT: 0, bestChain: 0, frz: 0, frzT: 0, score: 0, shown: 0, up: {}, fuse: {}, t: 0, eaten: 0, dust: 0, bites: 0, crackT: 3, drafts: 0, rain: 0, hurt: 0, joy: 0, shake: 0, rivalT: 14, unlocked: new Set(), found: [], saves: 0, picks: 0, frzN: 0, frzS: 0, from: w };
}
function setLook(w, k = 1) {
  const L = WORLDS[w], hue = (run.uni - 1) * .85; shared.uHue.value = hue % TAU;
  const f = (c, h) => { c.lerp(V_c.set(h), k); }; f(sun.color, L.sun); f(hemi.color, L.sky); f(hemi.groundColor, L.gnd); sun.intensity = lerp(sun.intensity, L.sunI * .8, k); hemi.intensity = lerp(hemi.intensity, L.hemi * .5, k); scene.background.lerp(V_c.set(L.bg), k);
}
const V_c = new THREE.Color();
function loadWorld(w) { if (cur) cur.dispose(); if (old) { old.dispose(); old = null; } suck = 0; cur = new World(w); stock(cur, true); setLook(w); Sound.world(WORLDS[w].root); hudWorld(); }
function reset(w) {
  run = freshRun(w); run.m = (1 + .07 * (save.perm.start || 0)) ** 2; run.r = Math.sqrt(run.m); draft = null; rival = null; $('bubbles').innerHTML = ''; $('ups').innerHTML = ''; loadWorld(w); camPos.set(0, 0, 0); camR = run.r;
}
function start() {
  if (state === 'play') return;
  const w = clamp(save.from | 0, 0, save.maxWorld); if (w !== run.w || run.t > 0 || Math.abs(run.m - (1 + .07 * (save.perm.start || 0)) ** 2) > .001) reset(w);
  state = 'play'; $('home').hidden = true; $('over').hidden = true; $('hud').hidden = false; save.runs++; Sound.unlock(); Sound.music(true);
  for (let i = 0; i < (save.perm.pack || 0) + w * 2; i++) gain(pick(offers(9)));
  if (!save.tips.eat) { save.tips.eat = 1; toast('Eat anything smaller than you'); }
  hudWorld();
}

/* ---------- eating ---------- */
const mult = () => Math.min(25, 1 + (run.chain / 20 | 0)) * (run.frzT > 0 ? 2 : 1);
function eat(o, h) {
  const rel = Math.min(1.2, o.s / run.r), T = TYPES[o.t];
  if (o.t === BOMB) return boom(o);
  run.eaten++; run.bites++; run.chain++; run.chainT = 1.7 - Math.min(.95, run.chain / 320); run.bestChain = Math.max(run.bestChain, run.chain);
  run.m += GROW / (1 + .07 * run.depth) * o.s * o.s * (o.gold ? 2 : 1); run.energy = Math.min(1, run.energy + .007 + rel * rel * .17 + (o.gold ? .15 : 0));
  if (run.dying > 0) { run.dying = 0; run.energy = Math.max(run.energy, .3); if (++run.saves < 4) { toast('Saved!', 1); Sound.pick(); } }
  if (run.frzT <= 0) { run.frz += (.0075 + rel * .016) * (1 + .22 * lv('party')) / (1 + .14 * run.frzN) + (o.gold ? .2 : 0); if (run.frz >= 1) frenzy(); }
  const pts = Math.round(5 * (1 + rel * 5) * Math.pow(2.2, run.depth) * (o.gold ? 5 : 1)) * mult(); run.score += pts;
  run.popV += .9 + rel * 5; run.joy = Math.max(run.joy, rel); if (rel > .72) { run.shake = Math.max(run.shake, rel * .5); try { navigator.vibrate?.(12); } catch { } }
  Sound.gulp(run.chain, rel); puff(o, rel);
  if (rel > .42 || o.gold) float(o.x, o.z, '+' + short(pts), o.gold ? '#ffd23f' : '#fff', 15 + rel * 20 + (o.gold ? 8 : 0));
  if (o.gold) { run.dust += 2; Sound.coin(); mission('gold', 1); }
  if (run.chain % 50 === 0) { run.dust += 1; float(run.x, run.z - run.r, run.chain + ' chain!', '#ffd23f', 34); }
  const n = save.seen[T.id] = (save.seen[T.id] || 0) + 1; if (n === 1) { run.found.push(T.id); run.dust += 3; toast('New: ' + T.name, 1); }
  mission('eat', 1, T.id); mission('all', 1); mission('chain', run.chain); if (rel > .8) mission('huge', 1);
  if (lv('burp') && run.bites >= 25 - 3 * lv('burp')) { run.bites = 0; burp(); }
}
function burp() { Sound.burp(); ripple(run.x, run.z, run.r * 7); const q = (5 + lv('burp')) * run.r; for (const o of cur.objs) if (!o.st && o.t !== BOMB && canEat(o) && Math.hypot(o.x - run.x, o.z - run.z) < q) { o.pull = 1.1; o.vy = 4 * run.r; } }
function frenzy() { run.frzN++; run.frz = 1; run.frzT = 5.5 + 1.2 * lv('party'); banner('Frenzy!', 1); Sound.frenzy(); run.shake = .7; mission('frenzy', 1); if (run.fuse.jackpot) for (const o of cur.objs) if (o.t !== BOMB && !o.st && Math.hypot(o.x - run.x, o.z - run.z) < 8 * run.r && Math.random() < .35) o.gold = 1; }
function boom(o) {
  if (run.frzT > 0) { float(o.x, o.z, 'Yum!', '#ffd23f', 26); run.score += 500; Sound.burp(); return; }
  Sound.bad(); run.shake = 1.4; run.energy -= .3; run.chain = 0; run.frz *= .4; run.hurt = .6; float(o.x, o.z, 'Ouch!', '#ff4d5e', 34); try { navigator.vibrate?.(60); } catch { }
  ripple(o.x, o.z, run.r * 5, '#ff4d2e'); for (const q of cur.objs) if (!q.st) { const dx = q.x - run.x, dz = q.z - run.z, d = Math.hypot(dx, dz); if (d < 5 * run.r && q.s < run.r) { q.vx = dx / d * 9 * run.r; q.vz = dz / d * 9 * run.r; q.vy = 6 * run.r; } }
}
const canEat = o => o.s <= run.r * (.9 + .12 * lv('mouth') + (run.frzT > 0 ? .2 : 0));
const GROW = .095;

/* ---------- drafts: powers float beside you, steer into one ---------- */
function offers(n = 3) {
  const f = Object.keys(FUSE).filter(k => !run.fuse[k] && FUSE[k].of.every(q => lv(q) >= 2)), o = Object.keys(UP).filter(k => lv(k) < UP[k].max && !(k === 'crack' && run.r > 5)).sort(() => Math.random() - .5);
  return [...f.slice(0, 1), ...o].slice(0, n);
}
function openDraft() {
  const o = offers(3); if (!o.length) return; run.drafts++;
  draft = { t: 0, b: o.map((k, i) => { const D = UP[k] || FUSE[k], el = document.createElement('div'); el.className = 'bub' + (FUSE[k] ? ' fuse' : ''); el.innerHTML = `<i style="background:${D.c}"><svg viewBox="0 0 24 24">${D.i}</svg></i><b>${D.n}${lv(k) ? ' ' + (lv(k) + 1) : ''}</b><small>${D.d}</small>`; $('bubbles').append(el); return { k, el, x: run.x + (i - (o.length - 1) / 2) * 3.1 * run.r, z: run.z - (i === 1 ? 5.4 : 4.1) * run.r }; }) };
  Sound.pick();
}
function gain(k) {
  if (!k) return; run.picks++;
  if (FUSE[k]) { run.fuse[k] = 1; banner(FUSE[k].n + '!'); Sound.big(); } else run.up[k] = lv(k) + 1;
  $('ups').innerHTML = [...Object.keys(run.fuse).map(q => [FUSE[q], 0]), ...Object.keys(run.up).map(q => [UP[q], run.up[q]])].map(([D, n]) => `<span style="background:${D.c}${n ? '' : ';border-color:#ffd23f'}"><svg viewBox="0 0 24 24">${D.i}</svg>${n > 1 ? `<em>${n}</em>` : ''}</span>`).join('');
}
function stepDraft(dt) {
  if (!draft) return; draft.t += dt; const r = run.r;
  for (const b of draft.b) {
    const dx = b.x - run.x, dz = b.z - run.z, d = Math.hypot(dx, dz), L = 5.2 * r; if (d > L) { b.x = run.x + dx / d * L; b.z = run.z + dz / d * L; }
    if (cam.aspect < 1) b.x = clamp(b.x, camPos.x - 3.35 * r, camPos.x + 3.35 * r);
    for (const c of draft.b) if (c !== b) { const ex = b.x - c.x, ez = b.z - c.z, e = Math.hypot(ex, ez) || .01; if (e < 2.9 * r) { const k = (2.9 * r - e) * Math.min(1, dt * 6) / e; b.x += ex * k; b.z += ez * k; } }
    { const q = Math.hypot(b.x, b.z), M = DISC - 1.4 * r; if (q > M) { b.x *= M / q; b.z *= M / q; } }
    if (draft.t > .5 && (d < 1.45 * r || draft.t > 11)) { gain(b.k); Sound.pick(); float(b.x, b.z, (UP[b.k] || FUSE[b.k]).n, '#ffd23f', 30); ripple(run.x, run.z, 6 * r); run.popV += 6; run.energy = Math.min(1, run.energy + .35); draft.b.forEach(q => q.el.remove()); draft = null; return; }
  }
}

/* ---------- rival ---------- */
function stepRival(dt) {
  const r = run.r;
  if (!rival) {
    if (run.depth > 0 && !old && (run.rivalT -= dt) < 0 && r < 4) { const a = rnd(TAU), d = 13 * r; const x = run.x + Math.cos(a) * d, z = run.z + Math.sin(a) * d; if (Math.hypot(x, z) > DISC * .9) return; rival = { x, z, r: r * 1.35, vx: 0, vz: 0, t: 0, eaten: 0 }; rivalV.g.visible = true; toast('A rival void! Outgrow it, then eat it'); }
    return;
  }
  const v = rival; v.t += dt; const dx = run.x - v.x, dz = run.z - v.z, d = Math.hypot(dx, dz) || 1, prey = v.r < r * .97; let tx, tz, sp;
  if (prey) { tx = -dx / d; tz = -dz / d; sp = 3.1 * r; if (!v.prey) { v.prey = true; toast('Now you are bigger. Eat the rival!', 1); } const e = Math.hypot(v.x, v.z); if (e > DISC * .8) { tx = lerp(tx, -v.x / e, .8); tz = lerp(tz, -v.z / e, .8); } }
  else if (d < 6 * r && v.t % 9 < 5) { tx = dx / d; tz = dz / d; sp = 2.9 * r; }
  else { if (!v.o || v.o.st || v.o.p.dead || v.t > v.ot) { v.ot = v.t + 3; v.o = null; let b = 1e9; for (const o of cur.objs) { const q = Math.hypot(o.x - v.x, o.z - v.z); if (!o.st && o.s < v.r * .8 && o.t !== BOMB && q < b) { b = q; v.o = o; } } } if (v.o) { tx = v.o.x - v.x; tz = v.o.z - v.z; const q = Math.hypot(tx, tz) || 1; tx /= q; tz /= q; } else { tx = dx / d; tz = dz / d; } sp = 2.7 * r; }
  v.vx = lerp(v.vx, tx * sp, Math.min(1, dt * 4)); v.vz = lerp(v.vz, tz * sp, Math.min(1, dt * 4)); v.x += v.vx * dt; v.z += v.vz * dt; const e = Math.hypot(v.x, v.z), lim = DISC - v.r * 1.1; if (e > lim) { v.x *= lim / e; v.z *= lim / e; }
  if (d > 24 * r) { v.x = run.x - dx / d * 12 * r * -1; v.z = run.z + dz / d * 12 * r; }
  if (prey && d < r * .85) { rival = null; rivalV.g.visible = false; run.rivalT = 60; run.score += Math.round(400 * Math.pow(2.2, run.depth)) * mult(); run.dust += 10; run.m *= 1.08; run.energy = 1; run.popV += 9; run.shake = 1; banner('Rival eaten!'); Sound.big(); ripple(run.x, run.z, 8 * r); mission('rival', 1); run.frz = Math.min(.99, run.frz + .5); return; }
  if (!prey && d < v.r * .95 && run.hurt <= 0) { if (run.frzT > 0) { v.r *= .7; run.hurt = 1; return; } Sound.bad(); run.energy -= .28; run.hurt = 1.6; run.chain = 0; run.shake = 1.2; run.vx += dx / d * 16 * r; run.vz += dz / d * 16 * r; float(run.x, run.z, 'Chomped!', '#ff4d5e', 32); v.t = 5; }
}

/* ---------- swallow the world ---------- */
function advance() {
  const next = (run.w + 1) % 7, was = run.w; if (old) old.dispose(); old = cur; suck = .0001;
  old.back.visible = false; old.g.scale.setScalar(1 / S); old.g.position.y = .03; old.meshes.forEach(m => m.castShadow = false); old.ground.receiveShadow = false;
  for (const k of ['x', 'z', 'vx', 'vz', 'r']) run[k] /= S; run.m /= S * S; camPos.multiplyScalar(1 / S); camR /= S; parts.forEach(p => { p.x /= S; p.y /= S; p.z /= S; p.vx /= S; p.vy /= S; p.vz /= S; p.s /= S; });
  bolts.forEach(b => scene.remove(b.m)); bolts = []; rips.forEach(q => { q.x /= S; q.z /= S; q.R /= S; });
  if (draft) draft.b.forEach(b => { b.x /= S; b.z /= S; }); rival = null; rivalV.g.visible = false; run.rivalT = 16;
  run.w = next; run.depth++; if (next === 0) { run.uni++; run.dust += 100; } run.energy = 1; run.unlocked.clear(); run.drafts = 0; run.saves = Math.max(0, run.saves - 1); run.dust += 8 + run.depth * 2;
  save.maxWorld = Math.max(save.maxWorld, Math.min(6, run.uni > 1 ? 6 : next)); mission('world', run.uni > 1 ? 7 : was + 1);
  banner(next === 0 ? 'You ate the universe!' : `You ate ${WORLDS[was].eat}!`); if (next === 0) setTimeout(() => state === 'play' && toast('It was a crumb on a bigger picnic. Universe ' + run.uni, 1), 1900);
  Sound.world(WORLDS[next].root); Sound.world_(); run.score += Math.round(1500 * Math.pow(2.2, run.depth)); run.frzT = 0; run.frz = Math.min(run.frz, .5); run.shake = 1; cur = new World(next); stock(cur, true); hudWorld(); store();
}

/* ---------- step ---------- */
const camPos = new THREE.Vector3(); let camR = 1;
const holes = Array.from({ length: MAXH }, () => ({ x: 0, z: 0, r: 0, vx: 0, vz: 0 }));
function step(dt) {
  time += dt; shared.uTime.value = time; const play = state === 'play', r0 = run.r;
  if (play) run.t += dt;
  // steering
  let ix = 0, iz = 0;
  if (play) { ix = IN.dx; iz = IN.dy; const K = IN.keys, kx = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0), kz = (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0); if (kx || kz) { const L = Math.hypot(kx, kz); ix = kx / L; iz = kz / L; } }
  const sp = 5.6 * (1 + .13 * lv('zoom') + .04 * (save.perm.fast || 0)) * (run.frzT > 0 ? 1.22 : 1) * r0, ac = Math.min(1, dt * 11);
  run.vx = lerp(run.vx, ix * sp, ac); run.vz = lerp(run.vz, iz * sp, ac); run.x += run.vx * dt; run.z += run.vz * dt;
  const lim = DISC - r0 * 1.12, e = Math.hypot(run.x, run.z); if (e > lim) { run.x *= lim / e; run.z *= lim / e; }
  // size
  const tr = Math.sqrt(run.m); run.r = lerp(run.r, tr, Math.min(1, dt * 6)); const r = run.r;
  run.popV += (-run.pop * 260 - run.popV * 17) * dt; run.pop += run.popV * dt; run.popV = Math.min(run.popV, 9);
  run.joy = Math.max(0, run.joy - dt * 2.2); run.shake = Math.max(0, run.shake - dt * 2.6); run.hurt -= dt;
  if (play) {
    const from0 = run.from * .6, slow = 1 / ((1 + .22 * lv('belly')) * (1 + .06 * (save.perm.slow || 0)));
    if (run.frzT > 0) { run.frzS += dt; run.energy -= dt * slow * .025 * Math.pow(1.42, run.depth - from0); run.frzT -= dt; run.frz = Math.max(0, run.frzT / (5.5 + 1.2 * lv('party'))); if (run.frzT <= 0) run.frz = 0; }
    else if (!(draft && draft.t < 4) && !old && run.t > 4) run.energy -= dt * slow * .05 * Math.pow(1.42, run.depth - from0);
    if (run.chain && (run.chainT -= dt) < 0) { if (run.chain >= 20) float(run.x, run.z, run.chain + ' chain', '#fff', 24); run.chain = 0; }
    if (run.energy <= 0) { run.energy = 0; if (!run.dying) toast('Eat something, quick!'); run.dying += dt; if (run.dying > Math.max(.12, 2 - .6 * run.saves)) return die(); } else run.dying = 0;
    const g = Math.log(Math.max(1, r)) / Math.log(S); if (!draft && !old && (run.drafts < 1 && g > .16 || run.drafts < 2 && g > .58)) openDraft();
    stepDraft(dt); stepRival(dt); if (tr >= S && !old) { advance(); }
    // smasher
    const cr = lv('crack'); if (cr && (run.crackT -= dt) < 0) { run.crackT = 4.4 - cr * .9; for (let i = 0; i < (run.fuse.quake ? 3 : 1); i++) smash(); }
    for (const T of cur.types) if (!run.unlocked.has(T.i) && T.size <= run.r * .9) { run.unlocked.add(T.i); if (T.size > 1.05) { toast(`You can eat ${T.plural} now`); for (const o of cur.objs) if (o.t === T.i && !o.st) o.vy = 5 * r; } }
  }
  if (old) { suck += dt / 2.1; old.mat.userData.u.uSuck.value = old.gmat.userData.u.uSuck.value = suck; run.popV += dt * 26; if (Math.random() < dt * 14) puff({ x: run.x + rnd(-r, r), z: run.z + rnd(-r, r), s: r }, .6); if (suck >= 1) { old.dispose(); old = null; Sound.big(); } }
  setLook(run.w, Math.min(1, dt * 2.5)); shared.uFrenzy.value = lerp(shared.uFrenzy.value, run.frzT > 0 ? 1 : 0, Math.min(1, dt * 6));
  // holes list
  const vis = run.r * (1 + run.pop * .1) * (run.frzT > 0 ? 1.18 : 1) * (run.dying > 0 ? 1 - run.dying * .28 : 1) * (state === 'dead' ? Math.max(0, 1 - deadT * 1.6) : 1);
  const H = holes; H[0].x = run.x; H[0].z = run.z; H[0].r = vis; H[0].vx = run.vx; H[0].vz = run.vz;
  const nT = lv('twin') ? lv('twin') + (run.fuse.moons ? 1 : 0) : 0, tR = r * (run.fuse.moons ? .56 : .34 + .04 * lv('twin'));
  for (let i = 0; i < 4; i++) {
    const h = H[i + 1]; if (i >= nT || state === 'dead') { h.r = 0; twins[i].g.visible = false; continue; }
    const a = time * 1.9 + i / nT * TAU, R2 = r * (2.1 + (run.fuse.moons ? .4 : 0)), x = run.x + Math.cos(a) * R2, z = run.z + Math.sin(a) * R2; h.vx = (x - h.x) / dt || 0; h.vz = (z - h.z) / dt || 0; if (Math.abs(h.vx) > 30 * r || Math.abs(h.vz) > 30 * r) h.vx = h.vz = 0; h.x = x; h.z = z; h.r = Math.hypot(x, z) > DISC - tR ? 0 : tR; twins[i].g.visible = h.r > 0; if (twins[i].skin !== me.skin) twins[i].setSkin(me.skin); twins[i].set(x, z, h.r, -Math.sin(a), Math.cos(a), dt);
  }
  H[5].r = 0; if (rival) { const v = rival; H[5].x = v.x; H[5].z = v.z; H[5].r = v.r; H[5].vx = v.vx; H[5].vz = v.vz; rivalV.set(v.x, v.z, v.r, v.vx / r / 3, v.vz / r / 3, dt, v.r < r ? .8 : 0, v.r >= r); rivalV.u.rim.value.set(v.r < r * .97 ? '#7be04f' : '#ff2e4a'); }
  H.forEach((h, i) => shared.uHoles.value[i].set(h.x, h.z, h.r, 0)); shared.uR.value = r;
  const lx = clamp(run.vx / r / 4, -1, 1), lz = clamp(run.vz / r / 4, -1, 1); me.u.p.value = run.frz; me.u.fr.value = shared.uFrenzy.value; me.set(run.x, run.z, vis, lx, lz, dt, run.joy + (run.frzT > 0 ? .5 : 0), false);
  me.g.visible = vis > .01 * r;
  stock(cur); stepObjs(dt, play); stepParts(dt); stepRips(dt);
  camPos.x = lerp(camPos.x, run.x + run.vx * .16, Math.min(1, dt * 6)); camPos.z = lerp(camPos.z, run.z + run.vz * .16, Math.min(1, dt * 6)); camR = lerp(camR, r * (run.frzT > 0 ? 1.1 : 1) * (old ? 1.16 : 1) * (state === 'home' ? .8 : 1), Math.min(1, dt * 3));
}
function smash() {
  let b = null, bd = 6.5 * run.r; for (const o of cur.objs) { if (o.st || o.t === BOMB || o.zap || canEat(o) || o.s > 3 * run.r || o.sc < .9) continue; const d = Math.hypot(o.x - run.x, o.z - run.z) - o.s; if (d < bd) { bd = d; b = o; } }
  if (!b) return; bolt(b); Sound.zap(); run.shake = Math.max(run.shake, .5); b.dead = true; b.p.n--; const n = 7;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, s = b.s * .36; b.p.n++; cur.objs.push({ ...b, dead: false, zap: 1, s, x: b.x + Math.cos(a) * b.s * .55, z: b.z + Math.sin(a) * b.s * .55, y: b.s * .5, vy: 7 * run.r, vx: Math.cos(a) * 3 * run.r, vz: Math.sin(a) * 3 * run.r, sc: 1, dl: 0, a: rnd(TAU), mv: '' }); }
}
const counts = new Map();
function stepObjs(dt, play) {
  const r = run.r, O = cur.objs, H = holes, w = cur, mag = lv('magnet') ? (1.7 + .55 * lv('magnet')) * r * (run.fuse.hurricane ? 1.7 : 1) : 0, fr = run.frzT > 0, magR = Math.max(mag, fr ? 4.6 * r : 0);
  counts.clear(); let j = 0;
  for (let i = 0; i < O.length; i++) {
    const o = O[i]; let kill = o.dead;
    if (!kill && !o.st) {
      if (o.p.dead) kill = Math.hypot(o.x - run.x, o.z - run.z) > 13 * r || o.sc <= 0;
      if (o.dl > 0) o.dl -= dt; else if (o.sc < 1) o.sc = Math.min(1, o.sc + dt * 3.2);
      // falling from the sky, hops, blasts
      if (o.y > 0 || o.vy) { const G = 34 * r; o.vy -= G * dt; o.y += o.vy * dt; if (o.y <= 0) { o.y = 0; o.vy = o.drop && o.vy < -12 * r ? -o.vy * .3 : 0; o.drop = false; } }
      if (o.vx || o.vz) { o.x += o.vx * dt; o.z += o.vz * dt; const k = Math.exp(-dt * 5); o.vx *= k; o.vz *= k; if (Math.abs(o.vx) + Math.abs(o.vz) < .05 * r) o.vx = o.vz = 0; }
      const dx = run.x - o.x, dz = run.z - o.z, d = Math.hypot(dx, dz), ok = canEat(o);
      if (o.mv && !o.zap) {
        if (o.mv === 'flee' && d < 4 * r) { const k = 2.6 * r * dt / (d || 1); o.x -= dx * k; o.z -= dz * k; o.a = Math.atan2(dz, -dx); o.y = Math.abs(Math.sin(time * 14 + o.ph)) * .25 * o.s; }
        else { const v = (o.mv === 'drive' ? 1.1 : o.mv === 'march' ? .55 : .35) * r; if (o.mv !== 'drive') o.a += Math.sin(time * .7 + o.ph * (o.mv === 'march' ? 0 : 1)) * dt * .8; o.x += Math.cos(o.a) * v * dt; o.z -= Math.sin(o.a) * v * dt; if (Math.hypot(o.x - o.p.x, o.z - o.p.z) > o.p.rad + 4 * r) { const t = Math.atan2(-(o.p.z - o.z), o.p.x - o.x); let q = ((t - o.a) % TAU + TAU * 1.5) % TAU - Math.PI; o.a += clamp(q, -dt * 2, dt * 2); } }
        const L = Math.hypot(o.x, o.z); if (L > DISC - o.s) { o.x *= (DISC - o.s) / L; o.z *= (DISC - o.s) / L; }
      }
      if (ok && o.t !== BOMB && play) { if (o.pull > 0) o.pull -= dt; if (o.pull > 0 || d < magR) { const v = (o.pull > 0 ? 9 : 3 + 3 * (1 - d / magR) + (fr ? 3 : 0)) * r * dt / (d || 1); o.x += dx * Math.min(.9, v); o.z += dz * Math.min(.9, v); } }
      { const L = Math.hypot(o.x, o.z), M = DISC - Math.max(o.s, 1.25 * r); if (L > M && o.s < r) { const k = 1 - Math.min(1, dt * 3) * (1 - M / L); o.x *= k; o.z *= k; } }
      // edge lean and fall
      o.tl = 0;
      for (let k = 0; k < 6; k++) {
        const h = H[k]; if (h.r <= 0) continue; const ex = h.x - o.x, ez = h.z - o.z, ed = Math.hypot(ex, ez); if (ed > h.r + o.s) continue;
        const fit = k === 0 ? ok : o.s <= h.r * .9 && o.t !== BOMB; if (k === 0 && !play) continue;
        if (fit && o.y < r * .6) {
          if (ed < h.r - o.s * .32 || ed < h.r * .5) { o.st = 1; o.h = k; o.tl = Math.max(o.tl, .15); o.vy = Math.max(0, 1.6 * r * (1 - o.s / r)); if (k < 5) eat(o, h); if (o.t !== BOMB) o.p.n--; break; }
          o.tl = clamp((h.r + o.s * .7 - ed) / (o.s * 1.6), 0, 1) * .55; o.ta = Math.atan2(ez, ex);
          if (o.t !== BOMB) { const g = 1.6 * r * dt / (ed || 1); o.x += ex * g; o.z += ez * g; }
        } else if (k === 0 && ed < h.r + o.s * .5 && o.t !== BOMB) { o.tl = Math.sin(time * 42) * .05; o.ta = Math.atan2(ez, ex); if (!save.tips.big && run.t > 3) { save.tips.big = 1; toast('Too big. For now.'); } }
      }
      if (o.t === BOMB && !save.tips.bomb && d < 5 * r) { save.tips.bomb = 1; toast('Bombs hurt. Steer around them'); }
    } else if (!kill) { // going down
      const h = H[o.h]; if (h.r <= 0) kill = true; else {
        const ex = h.x - o.x, ez = h.z - o.z, ed = Math.hypot(ex, ez), room = Math.max(0, h.r * .92 - o.s); o.x += h.vx * dt * .92; o.z += h.vz * dt * .92;
        if (ed > room) { const k = Math.min(1, dt * 11); o.x += ex * k; o.z += ez * k; }
        o.tl = Math.min(1.15, o.tl + dt * 4.2); if (ed > .05 * r) o.ta = Math.atan2(ez, ex); o.a += dt * 2.5; const hh = (geoOf(TYPES[o.t]).userData.h || 2) * o.s;
        o.vy -= (30 + 12 * hh / r) * r * dt; o.y += o.vy * dt; if (o.y < -2.5 * r - hh) kill = true;
      }
    }
    if (kill) { if (!o.st && !o.dead && o.t !== BOMB) o.p.n--; continue; }
    O[j++] = o;
    if (o.sc > 0) {
      const c = counts.get(o.t) || 0; if (c >= CAP) continue; counts.set(o.t, c + 1); const m = w.mesh(o.t);
      const q = o.sc, k = q < 1 ? 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2 : 1; Q1.setFromAxisAngle(UPV, o.a);
      if (o.tl) { V1.set(Math.sin(o.ta), 0, -Math.cos(o.ta)); Q2.setFromAxisAngle(V1, -o.tl); Q1.premultiply(Q2); }
      const wob = o.t === BOMB ? 1 + Math.sin(time * 9 + o.ph) * .05 : 1; M4.compose(V2.set(o.x, o.y, o.z), Q1, V3.setScalar(o.s * Math.max(.001, k) * wob)); M4.toArray(m.instanceMatrix.array, c * 16); m.geometry.attributes.gold.array[c] = o.gold;
    }
  }
  O.length = j;
  w.meshes.forEach((m, i) => { m.count = counts.get(i) || 0; m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.gold.needsUpdate = true; } });
}

/* ---------- effects ---------- */
const parts = [], pMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial(), 220); pMesh.frustumCulled = false; pMesh.count = 0; scene.add(pMesh);
const CRUMB = [['#fff', '#ffd23f', '#ff7a68'], ['#fff', '#b6f07a', '#ffd23f'], ['#fff', '#ffc02e', '#8fd8ff'], ['#ffe9a0', '#ff8ab0', '#fff'], ['#fff', '#a6ecff', '#ffe19a'], ['#fff', '#a9b4ff', '#ffd23f'], ['#fff', '#ff9ee0', '#ffe066']]; const PC = new THREE.Color();
function puff(o, rel) { const r = run.r, n = calm ? 2 : 3 + rel * 9 | 0; for (let i = 0; i < n && parts.length < 220; i++) { const a = rnd(TAU), v = rnd(1.5, 4.5) * r; parts.push({ x: o.x, y: .15 * r, z: o.z, vx: Math.cos(a) * v + run.vx * .5, vy: rnd(4, 9) * r, vz: Math.sin(a) * v + run.vz * .5, s: rnd(.035, .085) * r * (1 + rel * .6), t: rnd(.35, .7), c: pick(CRUMB[run.w]) }); } }
function stepParts(dt) {
  let j = 0; for (const p of parts) { p.t -= dt; if (p.t <= 0) continue; p.vy -= 24 * run.r * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0 && Math.hypot(p.x - run.x, p.z - run.z) > run.r) { p.y = 0; p.vy *= -.4; } parts[j++] = p; }
  parts.length = j; for (let i = 0; i < j; i++) { const p = parts[i]; M4.makeScale(p.s, p.s, p.s).setPosition(p.x, p.y, p.z); pMesh.setMatrixAt(i, M4); pMesh.setColorAt(i, PC.set(p.c)); } pMesh.count = j; pMesh.instanceMatrix.needsUpdate = true; if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
}
const rips = [], ripG = new THREE.RingGeometry(.86, 1, 56).rotateX(-Math.PI / 2);
function ripple(x, z, R0, col = '#fff') { const m = new THREE.Mesh(ripG, new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false })); scene.add(m); rips.push({ m, x, z, R: R0, t: 0 }); }
function stepRips(dt) {
  for (let i = rips.length - 1; i >= 0; i--) { const q = rips[i]; q.t += dt * 2.2; if (q.t >= 1) { scene.remove(q.m); q.m.material.dispose(); rips.splice(i, 1); continue; } const k = 1 - (1 - q.t) ** 3; q.m.position.set(q.x, .08 * run.r, q.z); q.m.scale.setScalar(q.R * k); q.m.material.opacity = (1 - q.t) * .8; }
  for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; b.t -= dt; if (b.t <= 0) { scene.remove(b.m); b.m.geometry.dispose(); bolts.splice(i, 1); } }
}
const boltMat = new THREE.MeshBasicMaterial({ color: '#fffbe0', side: 2 });
function bolt(o) {
  const n = 9, p = [], ix = [], dx = o.x - run.x, dz = o.z - run.z, L = Math.hypot(dx, dz) || 1, w = .13 * run.r; for (let i = 0; i <= n; i++) { const k = i / n, j = i && i < n ? rnd(-.5, .5) * run.r : 0, x = run.x + dx * k - dz / L * j, z = run.z + dz * k + dx / L * j, y = .4 * run.r + Math.sin(k * 3.14) * run.r * 1.2, q = w * (1.3 - k * .6); p.push(x - dz / L * q, y, z + dx / L * q, x + dz / L * q, y, z - dx / L * q); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, boltMat); m.frustumCulled = false; scene.add(m); bolts.push({ m, t: .16 }); ripple(o.x, o.z, o.s * 2.2, '#fffbe0');
}

/* ---------- HUD ---------- */
const short = n => n < 1e4 ? Math.round(n).toLocaleString('en-US') : n < 1e6 ? (n / 1e3).toFixed(n < 1e5 ? 1 : 0) + 'K' : n < 1e9 ? (n / 1e6).toFixed(2) + 'M' : n < 1e12 ? (n / 1e9).toFixed(2) + 'B' : (n / 1e12).toFixed(2) + 'T';
const fl = Array.from({ length: 16 }, () => { const el = document.createElement('b'); $('floats').append(el); return { el, t: 0 }; }); let fi = 0;
const project = (x, y, z) => { V1.set(x, y, z).project(cam); return [(V1.x + 1) / 2 * vw, (1 - V1.y) / 2 * vh]; };
function float(x, z, txt, col, size) { const q = fl[fi = (fi + 1) % 16]; q.t = .85; [q.x, q.y] = project(x, run.r * .5, z); q.x = clamp(q.x, 74, vw - 74); q.y = clamp(q.y, 150, vh - 150); q.el.textContent = txt; q.el.style.color = col; q.el.style.fontSize = size + 'px'; }
function toast(t, gold) { const p = document.createElement('p'); p.textContent = t; if (gold) p.className = 'gold'; const T = $('toasts'); while (T.children.length > 1) T.firstChild.remove(); T.append(p); setTimeout(() => p.remove(), 2300); }
function banner(t, q) { const b = $('banner'); if (q && old) return; b.textContent = t; b.className = ''; void b.offsetWidth; b.className = q ? 'go quick' : 'go'; }
function hudWorld() { $('wNow').textContent = WORLDS[run.w].name; $('wNext').textContent = WORLDS[(run.w + 1) % 7].name; }
const E = { prog: document.querySelector('#prog i'), hun: document.querySelector('#hunger div i'), score: $('score'), size: $('size'), chain: $('chain'), hw: $('hunger'), vig: $('vig') }; let last = {}, scorePop = 0;
const put = (k, v, f) => { if (last[k] !== v) { last[k] = v; f(v); } };
function hud(dt) {
  for (const q of fl) if (q.t > 0) { q.t -= dt; const k = 1 - q.t / .85, s = k < .12 ? k / .12 * 1.25 : 1.25 - Math.min(.25, (k - .12) * 2); q.el.style.opacity = q.t <= 0 ? 0 : Math.min(1, q.t * 4); q.el.style.transform = `translate(${q.x}px,${q.y - k * 62}px) translate(-50%,-50%) scale(${s})`; }
  if (draft) for (const b of draft.b) { const [x, y] = project(b.x, run.r * .3, b.z), s = Math.min(1, draft.t * 4); b.el.style.transform = `translate(${clamp(x, 58, vw - 58)}px,${y}px) scale(${s})`; }
  if (state !== 'play') return;
  if (run.shown < run.score) { run.shown = Math.min(run.score, run.shown + Math.max(1, (run.score - run.shown) * Math.min(1, dt * 9))); scorePop = Math.min(1, scorePop + dt * 3); } else scorePop = Math.max(0, scorePop - dt * 5);
  put('s', short(run.shown), v => E.score.textContent = v); put('sp', (1 + scorePop * .1).toFixed(2), v => E.score.style.transform = `scale(${v})`);
  put('m', sizeText(metersAt(run.w, run.r)), v => E.size.textContent = v + ' wide');
  put('p', clamp(Math.log(Math.max(1, run.r)) / Math.log(S), 0, 1).toFixed(3), v => E.prog.style.transform = `scaleX(${v})`); put('h', run.energy.toFixed(2), v => E.hun.style.transform = `scaleX(${v})`);
  const low = run.energy < .25; put('l', low, v => { E.hw.className = v ? 'low' : ''; E.vig.className = v ? 'on' : ''; });
  put('c', run.chain >= 10 ? `${run.chain} chain  ×${mult()}` : '', v => { if (v) E.chain.textContent = v; E.chain.style.opacity = v ? 1 : 0; });
  Sound.mood(clamp(run.depth / 6 + run.chain / 80, 0, 1), run.frzT > 0, low);
}
function mission(k, n, id) {
  for (const m of save.missions) { if (m.k !== k || m.p >= m.n || (m.id && m.id !== id)) continue; m.p = m.max ? Math.max(m.p, Math.min(m.n, n)) : Math.min(m.n, m.p + n); if (m.p >= m.n) { save.dust += m.r; save.done++; toast(`Goal done: ${m.t}. +${m.r} stardust`, 1); Sound.coin(); } }
}
const misHTML = () => save.missions.map(m => `<li class="${m.p >= m.n ? 'done' : ''}" style="--p:${m.p / m.n}"><span>${m.t}</span><span class="r">${m.p >= m.n ? 'Done' : m.max ? '+' + m.r : m.p + '/' + m.n}</span></li>`).join('');

/* ---------- screens ---------- */
let deadT = 0;
function die() {
  state = 'dead'; deadT = 0; E.vig.className = ''; last.l = null; Sound.music(false); Sound.die(); if (draft) { draft.b.forEach(b => b.el.remove()); draft = null; } $('chain').style.opacity = 0; last.c = null; IN.on = false; IN.dx = IN.dy = 0;
  ripple(run.x, run.z, run.r * 4); const isBest = run.score > save.best, prev = save.best; save.best = Math.max(save.best, run.score); run.dust += Math.round(Math.sqrt(run.eaten)); save.dust += run.dust; store();
  setTimeout(() => {
    if (state !== 'dead') return; $('hud').hidden = true; $('over').hidden = false; const pct = Math.floor(clamp(Math.log(Math.max(1, run.r)) / Math.log(S), 0, .99) * 100), W = WORLDS[run.w];
    $('oTitle').textContent = 'You got too hungry'; $('oNear').textContent = (pct < 12 && run.depth > run.from ? `You swallowed ${WORLDS[(run.w + 6) % 7].eat} and made it to the next world` : `${pct}% of the way to eating ${W.eat}`) + (run.uni > 1 ? ` in universe ${run.uni}` : ''); const bar = document.querySelector('#oBar i'); bar.style.transition = 'none'; bar.style.transform = 'scaleX(0)'; void bar.offsetWidth; bar.style.transition = 'transform .9s cubic-bezier(.2,.8,.2,1)'; bar.style.transform = `scaleX(${pct / 100})`;
    $('oScore').textContent = short(run.score); $('oBest').textContent = isBest && prev ? 'New best!' : prev ? `Best ${short(save.best)}, longest chain ${run.bestChain}` : `Longest chain ${run.bestChain}`;
    $('oMis').innerHTML = misHTML(); $('oDust').textContent = `+${run.dust} stardust, ${save.dust} saved up`; save.missions = save.missions.filter(m => m.p < m.n); fillMissions(); store();
  }, 850);
}
function home() { state = 'home'; if (draft) { draft.b.forEach(b => b.el.remove()); draft = null; } $('over').hidden = $('paused').hidden = $('hud').hidden = true; $('home').hidden = false; $('chain').style.opacity = 0; last = {}; E.vig.className = ''; Sound.music(false); reset(clamp(save.from | 0, 0, save.maxWorld)); homeUI(); }
function homeUI() {
  $('missions').innerHTML = misHTML(); $('bank').textContent = save.best ? `Best ${short(save.best)}, ${save.dust} stardust to spend` : ''; if (!save.best) $('bank').textContent = '';
  $('starts').innerHTML = save.maxWorld ? WORLDS.slice(0, save.maxWorld + 1).map((w, i) => `<button data-w="${i}" aria-pressed="${i === (save.from | 0)}">${w.name}</button>`).join('') : '';
}
$('starts').onclick = e => { const b = e.target.closest('button'); if (!b) return; save.from = +b.dataset.w; store(); reset(save.from); homeUI(); Sound.unlock(); Sound.tick(); };
$('again').onclick = () => { $('over').hidden = true; reset(clamp(save.from | 0, 0, save.maxWorld)); last = {}; start(); };
$('goHome').onclick = home;
function pause(p) { if (p && state === 'play') { state = 'paused'; $('paused').hidden = false; $('mute').textContent = Sound.on ? 'Turn sound off' : 'Turn sound on'; Sound.pause(true); store(); } else if (!p && state === 'paused') { state = 'play'; $('paused').hidden = true; Sound.pause(false); lastT = 0; } }
$('pauseB').onclick = () => pause(true); $('resume').onclick = () => pause(false); $('mute').onclick = () => { save.sound = !Sound.on; Sound.set(save.sound); store(); $('mute').textContent = Sound.on ? 'Turn sound off' : 'Turn sound on'; }; $('quit').onclick = () => { pause(false); die(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); store(); } }); addEventListener('pagehide', store);

const face = k => { // small drawing of a skin
  const n = k.eyes, ex = n === 1 ? [0] : n === 2 ? [-11, 11] : n === 3 ? [-17, 0, 17] : [-20, -7, 7, 20], er = [0, 14, 10, 8, 6.5][n], A = { cat: `<path d="M12 34 14 10 30 22zM68 34 66 10 50 22z" fill="${k.rim}"/>`, bunny: '<ellipse cx="28" cy="14" rx="6" ry="16" fill="#fff"/><ellipse cx="52" cy="14" rx="6" ry="16" fill="#fff"/>', horns: '<path d="M14 30 10 8 28 22zM66 30 70 8 52 22z" fill="#fff1dc"/>', crown: '<path d="M26 20 24 2l9 8 7-9 7 9 9-8-2 18z" fill="#ffc02e"/>', antenna: `<path d="M30 24 22 6M50 24 58 6" stroke="${k.rim}" stroke-width="4"/><circle cx="22" cy="6" r="5" fill="#ff5cb0"/><circle cx="58" cy="6" r="5" fill="#ff5cb0"/>`, unicorn: '<path d="M34 24 40 0l6 24z" fill="#ffb020"/>', frog: `<circle cx="29" cy="28" r="14" fill="${k.rim}"/><circle cx="51" cy="28" r="14" fill="${k.rim}"/>` }[k.acc] || '';
  return `<svg viewBox="0 0 80 80" aria-hidden="true"><g stroke="#2a1238" stroke-width="1.5" stroke-linejoin="round">${A}</g><ellipse cx="40" cy="52" rx="34" ry="24" fill="${k.a}" stroke="${k.rim === '#ffffff' ? '#cfc3da' : k.rim}" stroke-width="7"/><ellipse cx="40" cy="58" rx="22" ry="13" fill="#0d0618"/>${ex.map(x => `<circle cx="${40 + x}" cy="28" r="${er}" fill="#fff" stroke="#2a1238" stroke-width="1.500"/><circle cx="${40 + x}" cy="30" r="${er * .5}" fill="#160a22"/>`).join('')}</svg>`;
};
const thumbs = {};
function thumb(T) { // render one prop to a 2D canvas
  if (thumbs[T.id]) return thumbs[T.id]; const c = document.createElement('canvas'); c.width = c.height = 150; const s2 = thumb.s || (thumb.s = new THREE.Scene()), k = thumb.c || (thumb.c = new THREE.PerspectiveCamera(28, 1, .1, 50));
  if (!thumb.m) { thumb.m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45 }); s2.environment = scene.environment; const l = new THREE.DirectionalLight('#fff', 2.6); l.position.set(-3, 6, 4); s2.add(l, new THREE.HemisphereLight('#fff', '#ffd9b0', 1.6)); thumb.o = new THREE.Mesh(geoOf(T), thumb.m); s2.add(thumb.o); }
  const g = geoOf(T), h = g.userData.h; thumb.o.geometry = g; thumb.o.rotation.y = -.5; const D = Math.max(2.3, h + .8) * 2.15; k.position.set(0, h / 2 + D * .5, D * .87); k.lookAt(0, h * .45, 0); const bg = s2.background; R.setPixelRatio(1); R.setSize(150, 150, false); R.setClearColor('#fff9ef', 1); R.render(s2, k); c.getContext('2d').drawImage(R.domElement, 0, 0, 150, 150); thumbs[T.id] = c; return c;
}
let tab = '';
function sheet(k) {
  tab = k; $('sheet').hidden = false; $('home').hidden = true; $('sDust').textContent = save.dust + ' stardust'; const B = $('sBody'); $('sTitle').textContent = { shop: 'Powers', skins: 'Voids', book: 'Eaten' }[k];
  if (k === 'shop') B.innerHTML = Object.entries(PERM).map(([id, p]) => { const n = save.perm[id] || 0, c = p.cost[n]; return `<div class="pow"><b>${p.n}</b><p>${p.d}</p><div class="pips">${p.cost.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div><button data-buy="${id}" ${c === undefined || c > save.dust ? 'disabled' : ''}>${c === undefined ? 'Full' : c}</button></div>`; }).join('') + '<p>Earn stardust by finishing goals, finding new food, eating golden things and swallowing whole worlds.</p>';
  if (k === 'skins') B.innerHTML = `<div class="grid">${SKINS.map(s => { const own = save.skins.includes(s.id); return `<button class="sk" data-skin="${s.id}" aria-pressed="${save.skin === s.id}">${face(s)}${s.n}<small>${save.skin === s.id ? 'Wearing' : own ? 'Wear' : s.cost}</small></button>`; }).join('')}</div>`;
  if (k === 'book') {
    B.innerHTML = WORLDS.map((w, i) => { const L = TYPES.filter(t => t.w === i), n = L.filter(t => save.seen[t.id]).length; return `<h3><span>${w.name}</span><span>${n} of ${L.length}</span></h3><div class="grid">${L.map(t => { const n = save.seen[t.id]; return `<div class="it ${n ? '' : 'no'}" data-t="${t.i}"><canvas width="150" height="150"></canvas>${n ? `${t.name}<br>×${n.toLocaleString('en-US')}` : 'Not yet'}</div>`; }).join('')}</div>`; }).join('');
    B.querySelectorAll('.it').forEach(el => { const t = TYPES[el.dataset.t], x = el.firstChild.getContext('2d'); if (save.seen[t.id]) x.drawImage(thumb(t), 0, 0); else { x.fillStyle = '#8a5a00'; x.font = '70px Chango, Rubik, sans-serif'; x.textAlign = 'center'; x.fillText('?', 75, 100); } }); resize();
  }
}
$('sBody').onclick = e => {
  const b = e.target.closest('[data-buy]'), s = e.target.closest('[data-skin]');
  if (b && !b.disabled) { const id = b.dataset.buy, n = save.perm[id] || 0; save.dust -= PERM[id].cost[n]; save.perm[id] = n + 1; Sound.unlock(); Sound.pick(); store(); sheet('shop'); }
  if (s) { const k = skinOf(s.dataset.skin); if (!save.skins.includes(k.id)) { if (save.dust < k.cost) { toast(`${k.cost - save.dust} more stardust needed`); return; } save.dust -= k.cost; save.skins.push(k.id); } save.skin = k.id; me.setSkin(k); Sound.unlock(); Sound.pick(); store(); const y = $('sBody').scrollTop; sheet('skins'); $('sBody').scrollTop = y; }
};
document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { Sound.unlock(); Sound.tick(); sheet(b.dataset.open); });
$('sClose').onclick = () => { $('sheet').hidden = true; home(); };

/* ---------- input ---------- */
const C = document.body;
C.addEventListener('pointerdown', e => {
  Sound.unlock(); if (e.target.closest('button,#sheet,#over,#paused,#starts')) return; if (state !== 'home' && state !== 'play') return; if (IN.on) return;
  IN.on = true; IN.id = e.pointerId; IN.ox = e.clientX; IN.oy = e.clientY;
});
addEventListener('pointermove', e => {
  if (!IN.on || e.pointerId !== IN.id) return; let dx = e.clientX - IN.ox, dy = e.clientY - IN.oy, L = Math.hypot(dx, dy); if (state === 'home' && L > 8) start(); const M = 44; if (L > M) { IN.ox = e.clientX - dx / L * M; IN.oy = e.clientY - dy / L * M; dx *= M / L; dy *= M / L; L = M; }
  const k = L < 5 ? 0 : Math.min(1, L / 30) / L; IN.dx = dx * k; IN.dy = dy * k;
});
const up = e => { if (e.pointerId === IN.id) { IN.on = false; IN.dx = IN.dy = 0; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
addEventListener('touchmove', e => { if (!e.target.closest?.('#sBody,#starts')) e.preventDefault(); }, { passive: false }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('gesturestart', e => e.preventDefault());
addEventListener('keydown', e => { const k = e.key.toLowerCase(); IN.keys[k] = true; if (/^(arrow|[wasd]$)/.test(k)) { if (state === 'home' && $('sheet').hidden) { Sound.unlock(); start(); } if (state === 'play') e.preventDefault(); } if (k === 'escape' || k === 'p') pause(state === 'play'); }); addEventListener('keyup', e => IN.keys[e.key.toLowerCase()] = false);
addEventListener('blur', () => { IN.keys = {}; });

/* ---------- loop ---------- */
function draw() {
  const r = camR, D = camK * r, a = 1.0, sh = calm ? 0 : run.shake * .09 * r; cam.near = D * .2; cam.far = D * 8; cam.updateProjectionMatrix();
  const cx = camPos.x + rnd(-sh, sh), cz = camPos.z + rnd(-sh, sh) + (state === 'home' ? 0 : -.3 * r); cam.position.set(cx, Math.sin(a) * D, cz + Math.cos(a) * D); cam.lookAt(cx, 0, cz);
  sun.position.set(run.x - 9 * r, 20 * r, run.z + 8 * r); sun.target.position.set(run.x, 0, run.z); const sc = sun.shadow.camera, e = 13 * r; sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.near = r; sc.far = 48 * r; sc.updateProjectionMatrix(); sun.shadow.normalBias = .03 * r;
  R.render(scene, cam);
}
let lastT = 0, slowN = 0, avg = 16;
function frame(t) {
  requestAnimationFrame(frame); if (manual) return; if (!lastT) lastT = t; const raw = t - lastT; lastT = t; if (state === 'paused' || !$('sheet').hidden) return;
  const dt = Math.min(raw / 1000, .05) * (draft && draft.t < 1.1 ? .55 : 1); if (state === 'dead') deadT += dt;
  if (dt > 0) { step(dt); draw(); hud(dt); }
  avg = lerp(avg, Math.min(raw, 100), .05); if (avg > 21 && ++slowN > 50) { slowN = 0; avg = 16; if (dpr > 1.3) { dpr = Math.max(1.25, dpr - .35); resize(); } else if (sun.shadow.mapSize.x > 512) { sun.shadow.mapSize.set(512, 512); sun.shadow.map?.dispose(); sun.shadow.map = null; } else if (R.shadowMap.enabled && avg > 28) { sun.castShadow = false; } } else if (avg < 19) slowN = 0;
}
let manual = false;
run = freshRun(clamp(save.from | 0, 0, save.maxWorld)); reset(run.w); homeUI();
requestAnimationFrame(frame);
// Hooks for automated playtests.
window.hungryVoid = { get run() { return run; }, get state() { return state; }, get cur() { return cur; }, get draft() { return draft; }, get rival() { return rival; }, IN, save, start, home, sheet, BOMB, canEat, gain, openDraft, advance, reset, step, draw, hud, set manual(v) { manual = v; }, R };
