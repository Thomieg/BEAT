import * as THREE from './three.module.min.js';
import { makeTextures, makeSky, saucerTex, SAUCERS, srand, R, rr } from './tex.js';
import { U, M, PF, B, Bag, STEP, makeMaterials, makePrefabs, blob, bx, cy } from './build.js';
import { WORLDS, kitchen, toilet, pipe, setThree } from './worlds.js';
import { GUT, TOK, gutPrefabs } from './gut.js';
import { KID, kidPrefabs } from './kid.js';
import { initSound, play as sfx, surface, toggle, quiet, S as SND } from './sound.js';

WORLDS.push(GUT, KID);
const $ = i => document.getElementById(i), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (r, dt) => 1 - Math.exp(-r * dt);
const mem = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('su-' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('su-' + k, JSON.stringify(v)); } catch {} } };
const touch = matchMedia('(pointer:coarse)').matches; if (touch) document.body.classList.add('touch');

// ---- renderer ----
const ren = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
ren.toneMapping = THREE.NeutralToneMapping; ren.toneMappingExposure = 1.05; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .3, 900), rcam = new THREE.PerspectiveCamera();
scene.fog = new THREE.Fog(0xffffff, 60, 330);
const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); scene.add(hemi, sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 46, bottom: -20, near: 1, far: 140 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06;
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); U.refl.value = rt.texture;
let pr = Math.min(devicePixelRatio || 1, 2), refl = true;
function size() { const w = innerWidth, h = innerHeight; ren.setPixelRatio(pr); ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 62 : 50; cam.updateProjectionMatrix(); rt.setSize(Math.round(w * pr * .4), Math.round(h * pr * .4)); }
addEventListener('resize', size);

const T = makeTextures(Math.min(8, ren.capabilities.getMaxAnisotropy())); makeMaterials(T); M.lampy = new THREE.MeshBasicMaterial({ color: 0xffe9a8 }); setThree(THREE); makePrefabs(); gutPrefabs(); kidPrefabs(); size();
M.gacid = M.acid.clone(); M.gacid.uniforms.uTime = U.time; M.gacid.uniforms.uBend = U.bend; M.gacid.uniforms.tint = { value: new THREE.Vector3(1.02, 1, 1) };
const skies = WORLDS.map(w => makeSky(w.id));
const dome = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 20, 0, Math.PI * 2, Math.PI * .195, Math.PI * .405), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false })); dome.renderOrder = -1; scene.add(dome);

// ---- the penguin ----
const rig = new THREE.Group(), tilt = new THREE.Group(), peng = new THREE.Group(); scene.add(rig); rig.add(tilt);
const saucerM = new THREE.MeshLambertMaterial({ map: saucerTex('blue') }), edgeM = new THREE.MeshLambertMaterial({ color: '#1f7fe0' });
const saucer = new THREE.Group(); { const top = new THREE.Mesh(new THREE.CircleGeometry(1.02, 32), saucerM); top.rotation.x = -Math.PI / 2; top.position.y = .1; const bot = new THREE.Mesh(new THREE.CircleGeometry(.9, 32), saucerM); bot.rotation.x = Math.PI / 2; bot.position.y = -.09; const lip = new THREE.Mesh(new THREE.TorusGeometry(1, .13, 10, 36), edgeM); lip.rotation.x = Math.PI / 2; lip.position.y = .06; saucer.add(top, bot, lip); }
const flip = []; { // penguin faces -z, away from the camera
  const L = c => new THREE.MeshLambertMaterial({ color: c }), sp = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), m); e.position.set(x, y, z); e.scale.set(sx, sy, sz); peng.add(e); return e; };
  const bk = L('#1d2029'), wh = L('#f7f7f4'), or = L('#ff7d1a'), ey = L('#101216');
  sp(.52, bk, 0, .62, 0, 1, 1.08, .95); sp(.45, wh, 0, .57, -.21, .88, .95, .84); sp(.43, bk, 0, 1.24, -.04, 1, .95, 1);
  sp(.2, wh, -.17, 1.27, -.27, 1, 1.15, .75); sp(.2, wh, .17, 1.27, -.27, 1, 1.15, .75); sp(.085, ey, -.15, 1.29, -.42); sp(.085, ey, .15, 1.29, -.42); sp(.03, wh, -.12, 1.33, -.49); sp(.03, wh, .18, 1.33, -.49);
  const bek = new THREE.Mesh(new THREE.ConeGeometry(.12, .3, 10), or); bek.rotation.x = -Math.PI / 2; bek.position.set(0, 1.13, -.52); bek.scale.set(1.2, 1, .75); peng.add(bek);
  for (const s of [-1, 1]) { const w = new THREE.Group(), e = new THREE.Mesh(new THREE.SphereGeometry(.4, 12, 8), bk); e.scale.set(.24, 1, .55); e.position.y = -.3; w.add(e); w.position.set(s * .44, .92, 0); w.rotation.z = s * .8; peng.add(w); flip.push(w); sp(.2, or, s * .24, .1, -.42, .9, .4, 1.4); }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(.16, .34, 6), bk); tail.rotation.x = 2; tail.position.set(0, .3, .52); peng.add(tail);
  // a tuft, so it is its own penguin
  for (const a of [-.4, 0, .4]) { const t = new THREE.Mesh(new THREE.ConeGeometry(.05, .3, 6), or); t.position.set(a * .22, 1.7, .02); t.rotation.set(.35, 0, -a); peng.add(t); }
}
peng.position.y = .08; peng.scale.setScalar(.86); tilt.add(saucer, peng); rig.traverse(o => { if (o.isMesh) o.castShadow = true; });
const stars = new THREE.Group(); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.14), new THREE.MeshBasicMaterial({ color: '#ffd84a' })); m.position.set(Math.cos(i * 1.57) * .7, 0, Math.sin(i * 1.57) * .7); stars.add(m); } scene.add(stars); stars.visible = false;

// ---- fish, particles, shards, trail ----
const FMAX = 260, fishI = (() => { const g = new Bag(); g.geo('white', new THREE.SphereGeometry(.36, 14, 10), '#ff9d1f', { scl: [.42, .75, 1.25] }); g.geo('white', new THREE.ConeGeometry(.3, .4, 4), '#ff7a10', { pos: [0, 0, .58], rot: [-1.5708, 0, 0], scl: [.35, 1, 1] }); g.geo('white', new THREE.SphereGeometry(.07, 8, 6), '#17181c', { pos: [.13, .08, -.25] }); g.geo('white', new THREE.SphereGeometry(.07, 8, 6), '#17181c', { pos: [-.13, .08, -.25] }); g.geo('white', new THREE.ConeGeometry(.16, .3, 4), '#ffd257', { pos: [0, .28, 0], scl: [.3, 1, 1] }); const m = g.meshes()[0]; const I = new THREE.InstancedMesh(m.geometry, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#6b3000' }), FMAX); I.frustumCulled = false; I.count = 0; scene.add(I); return I; })();
const PN = 700, pp = { p: new Float32Array(PN * 3), v: new Float32Array(PN * 3), c: new Float32Array(PN * 4), z: new Float32Array(PN), life: new Float32Array(PN), max: new Float32Array(PN), g: new Float32Array(PN), a: new Float32Array(PN), i: 0 };
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp.p, 3)); pg.setAttribute('c4', new THREE.BufferAttribute(pp.c, 4)); pg.setAttribute('sz', new THREE.BufferAttribute(pp.z, 1));
const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 600 } }, vertexShader: 'attribute vec4 c4;attribute float sz;varying vec4 vc;uniform float k;uniform float uBend;void main(){vc=c4;vec4 m=modelViewMatrix*vec4(position,1.);m.x+=uBend*min(m.z*m.z,6e4);gl_Position=projectionMatrix*m;gl_PointSize=min(140.,sz*k/max(.5,-m.z));}', fragmentShader: 'varying vec4 vc;void main(){float d=length(gl_PointCoord-.5)*2.;float a=vc.a*smoothstep(1.,.35,d);if(a<.01)discard;gl_FragColor=vec4(vc.rgb,a);\n#include <colorspace_fragment>\n}' })); pts.frustumCulled = false; scene.add(pts);
const tc = new THREE.Color();
function puff(x, y, s, vx, vy, vs, size, life, color, alpha = .8, g = 12) { const i = pp.i = (pp.i + 1) % PN; pp.p.set([x, y, -s], i * 3); pp.v.set([vx, vy, -vs], i * 3); tc.set(color); pp.c.set([tc.r, tc.g, tc.b, alpha], i * 4); pp.a[i] = alpha; pp.z[i] = size; pp.life[i] = pp.max[i] = life; pp.g[i] = g; }
const SN = 150, shard = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), SN), sh = []; shard.frustumCulled = false; shard.castShadow = true; scene.add(shard); { const o = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < SN; i++) { sh.push({ l: 0 }); shard.setMatrixAt(i, o); shard.setColorAt(i, tc); } } let shi = 0;
function burst(x, y, s, w, h, n, cols, size, vs) { for (let i = 0; i < n; i++) { const o = sh[shi = (shi + 1) % SN], px = x + (Math.random() - .5) * w, py = y + Math.random() * h; o.p = new THREE.Vector3(px, py, -s); o.v = new THREE.Vector3((px - P.x) * 1.6 + (Math.random() - .5) * 7, 3 + Math.random() * 9, -(vs * (.5 + Math.random() * .7))); o.r = new THREE.Euler(Math.random() * 6, Math.random() * 6, 0); o.w = [Math.random() * 12 - 6, Math.random() * 12 - 6]; const z = size * (.3 + Math.random() * .8); o.z = [z, z * (size < .3 ? .15 : .35), z * .7]; o.l = 1.5; o.f = groundAt(px, s + 4, py + 2).y; shard.setColorAt(shi, tc.set(cols[Math.floor(Math.random() * cols.length)])); } shard.instanceColor.needsUpdate = true; }

// trail: a ribbon with a cross-section per surface, plus puffy snow lumps on the berms
const TN = 90, TX = 8, trail = [], tg = new THREE.BufferGeometry(), tp = new Float32Array(TN * TX * 3), tco = new Float32Array(TN * TX * 4); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('color', new THREE.BufferAttribute(tco, 4)); { const ix = []; for (let j = 0; j < TN - 1; j++) for (let i = 0; i < TX - 1; i++) { const a = j * TX + i; ix.push(a, a + 1, a + TX, a + 1, a + TX + 1, a + TX); } tg.setIndex(ix); }
const ribbon = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); ribbon.frustumCulled = false; ribbon.renderOrder = 1; scene.add(ribbon);
const LN = 640, lump = new THREE.InstancedMesh(blob(1, 2, .12, .8), new THREE.MeshLambertMaterial({ color: '#f1f6ff' }), LN); lump.frustumCulled = false; lump.receiveShadow = true; scene.add(lump); let li = 0; const mx = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), eu = new THREE.Euler();
const TS = { // offsets, lifts, colour, alpha
  snow: [[-1.5, -1.05, -.85, -.7, .7, .85, 1.05, 1.5], [.05, .4, .3, .05, .05, .3, .4, .05], [[.9, .94, 1], [.93, .96, 1], [.36, .52, .95], [.4, .56, .96], [.5, .66, .98], [.6, .76, 1], [.97, .99, 1], [.93, .96, 1]], [0, 1, 1, .8, .8, 1, 1, 0], 0],
  wet: [[-1.15, -.95, -.8, -.5, .5, .8, .95, 1.15], [.05, .08, .06, .04, .04, .06, .08, .05], null, [0, .85, .5, .05, .05, .5, .85, 0], .5],
  water: [[-1.5, -1.1, -.8, -.4, .4, .8, 1.1, 1.5], [.06, .12, .06, .05, .05, .06, .12, .06], null, [0, .9, .35, .25, .25, .35, .9, 0], 1.6],
  ice: [[-.72, -.62, -.52, -.4, .4, .52, .62, .72], [.04, .04, .04, .04, .04, .04, .04, .04], null, [0, .8, 0, 0, 0, 0, .8, 0], .05], wood: null, tile: null,
};
TS.wood = TS.tile = TS.stone = [TS.wet[0], TS.wet[1], null, [0, .3, .12, .04, .04, .12, .3, 0], .2]; TS.pad = TS.stone; TS.muc = [TS.wet[0], TS.wet[1], null, [0, .6, .3, .12, .12, .3, .6, 0], .35]; TS.acid = TS.water;
TS.rain = [[-1.2, -.86, -.52, -.17, .17, .52, .86, 1.2], [.12, .12, .12, .12, .12, .12, .12, .12], [[1, .1, .2], [1, .35, .05], [1, .85, .05], [.15, .9, .2], [.05, .8, .9], [.15, .35, 1], [.6, .15, .95], [.95, .2, .7]], [.9, .95, .95, .95, .95, .95, .95, .9], .25];

// ---- game state ----
const P = { x: 0, y: 0, s: 0, vx: 0, vy: 0, v: 25, tx: 0 }; let chunks = [], queue = [], wi = 0, lap = 0, stage = 0, mode = 'menu', G = {}, time = 0, wt = 0, shake = 0, gy = 0, planeY = 0, startW = mem.get('w', 3), boost = 0, firstRun = !mem.get('seen', 0);
const org = () => WORLDS[wi].organ, wave = { s: -999, v: 0, end: 0, a: 0 };
let bank = mem.get('fish', 0), best = mem.get('best', 0), skin = mem.get('skin', 'blue');

function theme(i) {
  wi = i; const w = WORLDS[i]; dome.material.map = skies[i]; dome.material.needsUpdate = true; scene.fog.color.set(w.fog); scene.fog.near = w.near; scene.fog.far = w.far; ren.setClearColor(w.top);
  hemi.color.set(w.hemi[0]); hemi.groundColor.set(w.hemi[1]); hemi.intensity = w.hemi[2] * 1.75; sun.color.set(w.sunC); sun.intensity = w.sunI * 1.3;
}
function drop(c) { scene.remove(c.g); c.g.traverse(o => { if (o.isMesh && !o.userData.shared) { o.geometry.dispose(); if (o.material.toneMapped === false && o.material !== M.lamp) o.material.dispose(); } }); }
function begin(i, how) { // how: 'intro' | 'pipe' | 'crash'
  chunks.forEach(drop); chunks = []; theme(i); const w = WORLDS[i], n = 6 + Math.min(3, lap), o = Math.floor(R() * w.order.length); queue = [];
  if (how === 'pipe') queue.push(pipe);
  if (how === 'intro' && i === 0) queue.push(kitchen, toilet); else { for (let k = 0; k < n; k++) queue.push(w.chunks[w.order[(k + (lap || how === 'crash' ? o : 0)) % w.order.length]]); queue.push(toilet); }
  if (w.organ) { nextCase(w.organ, how === 'pipe'); queue = (how === 'pipe' ? [w.organ.rx] : []).concat(w.order.map(k => w.chunks[k])); } wave.a = 0; P.ghost = 0; P.auto = null;
  Object.assign(P, { x: 0, tx: 0, s: 0, vx: 0, vy: 0, y: how === 'pipe' ? 3 : 0, air: how === 'pipe' ? .1 : 0, fl: null, spin: 0, spinT: 0, spinA: 'x', gone: 0 }); trail.length = 0; for (let k = 0; k < LN; k++) lump.setMatrixAt(k, mx.makeScale(0, 0, 0)); lump.instanceMatrix.needsUpdate = true;
  addFlat(w); while (grow()); camInit = true; wt = 0; if (mode === 'play' && !w.organ) { const e = $('world'); e.textContent = how === 'intro' && i === 0 ? '' : w.name; e.classList.remove('go'); void e.offsetWidth; if (how !== 'pipe') e.classList.add('go'); else setTimeout(() => e.classList.add('go'), 2600); }
}
function addFlat(w) { const b = new B(-40, 0, 0); b.theme = w; b.begin(how40, 0); w.floor(b, 0, how40); w.sides(b, 0, how40); mount(b); } const how40 = 40;
const last = () => chunks[chunks.length - 1];
function grow() {
  const l = last(), e = l.S0 + l.len; if (!queue.length || e > P.s + 300) return false; const b = new B(e, l.Y0 + l.exitY, clamp(stage * .13, 0, 1)); b.theme = WORLDS[wi]; b.px = l.px; b.cs = G.cs; const f = queue.shift(); b.nm = f.name; if (org()) b.opts = f === org().rx ? G.rxo : G.dxo; f(b); mount(b); return true;
}
const padG = (() => { const g = new Bag(), w = 1, c = [1, 1, 1]; const A = [-.5, .05, 2.5], Bq = [.5, .05, 2.5], Cc = [.5, 1.35, -2.5], D = [-.5, 1.35, -2.5]; g.quad('pad', A, Bq, Cc, D, [0, 0], [1, 0], [1, 1], [0, 1], c); const s = [.8, .5, .1]; g.quad('white', [.5, 0, 2.5], [.5, 0, -2.5], Cc, Bq, [0, 0], [0, 0], [0, 0], [0, 0], s); g.quad('white', [-.5, 0, -2.5], [-.5, 0, 2.5], A, D, [0, 0], [0, 0], [0, 0], [0, 0], s); g.quad('white', [.5, 0, -2.5], [-.5, 0, -2.5], D, Cc, [0, 0], [0, 0], [0, 0], [0, 0], s); return g; })();
const pfGeo = new Map();
function inst(pf) { if (!pfGeo.has(pf)) pfGeo.set(pf, pf.meshes()); const g = new THREE.Group(); for (const m of pfGeo.get(pf)) { const c = m.clone(); c.userData = { ...m.userData, shared: 1 }; c.castShadow = true; g.add(c); } return g; }
const glassG = new THREE.PlaneGeometry(1, 1);
function mount(b) {
  const g = new THREE.Group(); g.position.set(0, b.Y0, -b.S0); b.g = g; for (const m of b.meshes()) g.add(m);
  for (const p of b.pads) { const e = inst(padG); e.scale.x = p.w; e.position.set(p.x, p.y - b.Y0, -(p.s - b.S0)); g.add(e); }
  b.fish = b.fish.map(f => ({ x: f[0], y: f[1] + b.Y0, s: f[2] + b.S0, on: 1 }));
  for (const k of b.breaks) { let e; if (k.glass) { e = new THREE.Mesh(glassG, M.glass); e.userData.shared = 1; e.scale.set(k.w, k.h, 1); e.position.set(k.x, k.y + k.h / 2, -k.s); } else { e = inst(k.pf); e.position.set(k.x, k.y, -k.s); e.rotation.y = k.ry; e.scale.setScalar(k.sc); } k.e = e; k.on = 1; k.s += b.S0; k.y += b.Y0; g.add(e); }
  for (const l of b.labels) g.add(l.pill !== undefined ? pillMesh(l) : labelMesh(l));
  for (const t of b.tok) { t.on = 1; t.e = tokMesh(t.k); t.e.position.set(t.x, t.y, -t.s); g.add(t.e); t.s += b.S0; t.y += b.Y0; }
  for (const d of b.doors) { d.e = doorMesh(d, WORLDS[wi]); d.e.position.set(0, b.f ? 0 : 0, -d.s); d.ph = Math.random() * 6; g.add(d.e); d.s += b.S0; }
  for (const k of b.gey) { const e = inst(PF.cell); e.position.set(k.x, b.acidY || 0, -k.s); const j = new THREE.Mesh(jetG, jetM); j.userData.shared = 1; e.add(j); k.j = j; g.add(e); k.s += b.S0; }
  scene.add(g); chunks.push(b);
}
const LANE = ['#2f93f2', '#ffbd1f', '#ff5fa2'], jetG = new THREE.CylinderGeometry(.75, 1.1, 1, 14).translate(0, .5, 0), jetM = new THREE.MeshBasicMaterial({ color: '#8dff3a', transparent: true, opacity: .82 });
const texs = new Map();
function textTex(t, W, H, style) { // cached text plates
  const key = [t, W, H, style.bg, style.edge].join('|'); if (texs.has(key)) return texs.get(key); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = style.bg; x.strokeStyle = style.edge || '#fff'; x.lineWidth = H * .06; x.beginPath(); x.roundRect(H * .05, H * .05, W - H * .1, H - H * .1, H * (style.round || .2)); x.fill(); x.stroke();
  let fs = H * .62, lines; const words = t.split(' '); for (;; fs *= .93) { x.font = `${fs}px "Lilita One", Nunito, sans-serif`; lines = ['']; for (const w of words) { const n = (lines[lines.length - 1] + ' ' + w).trim(); if (x.measureText(n).width > W - H * .3 && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = n; } if (lines.length * fs * 1.02 < H * .84 && Math.max(...lines.map(l => x.measureText(l).width)) < W - H * .24 || fs < 10) break; }
  x.fillStyle = style.ink || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach((l, i) => x.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.02 + fs * .04)); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; texs.set(key, tx); return tx;
}
const plate = (tex, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false, toneMapped: false })); m.renderOrder = 2; return m; };
function labelMesh(l) { const m = plate(textTex(l.t, l.big ? 640 : 512, Math.round((l.big ? 640 : 512) * l.h / l.w), l.big ? { bg: '#1c2230', edge: LANE[l.i] } : { bg: '#1c2230cc', edge: '#ffffff', round: .45 }), l.w, l.h); m.position.set(l.x, l.y, -l.s); if (l.flat) { m.rotation.x = -1.5708; m.scale.y = 1.7; } return m; }
const pillG = [new THREE.CapsuleGeometry(1.05, 1.5, 8, 18)], pillM = LANE.map(c => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .25 }));
function pillMesh(l) { const m = new THREE.Mesh(pillG[0], pillM[l.pill]); m.userData.shared = 1; m.rotation.z = 1.1; m.position.set(l.x, l.y, -l.s); return m; }
const tokG = new THREE.CircleGeometry(1.15, 32), tokM = {}; function tokMesh(k) { if (!tokM[k]) { const [t, c] = TOK[k], cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(128, 128, 110, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.ellipse(128, 72, 78, 40, 0, 0, 7); x.fill(); let fs = 110; do { fs -= 4; x.font = `${fs}px "Lilita One", Nunito, sans-serif`; } while (x.measureText(t).width > 196); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 128, 134); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tokM[k] = new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false, fog: false }); } const m = new THREE.Mesh(tokG, tokM[k]); m.userData.shared = 1; m.renderOrder = 2; return m; }
function doorMesh(d, w) { const g = new THREE.Group(), b = new Bag(), r = d.r, c = w.door || ['#f0607a', '#a82848']; const s = new THREE.Shape(); s.absarc(0, 0, 21, 0, 6.2832); const h = new THREE.Path(); h.absarc(0, 0, r + .3, 0, 6.2832, true); s.holes.push(h); b.geo('muc', new THREE.ShapeGeometry(s, 40), c[1], { uv: .1, shade: v => clamp(1.15 - Math.hypot(v.x, v.y) * .035, .4, 1.1) }); for (let i = 0; i < 3; i++) b.geo('muc', new THREE.TorusGeometry(r + .5 + i * 1.5, .95 - i * .12, 12, 40), i % 2 ? c[1] : c[0], { pos: [0, 0, .5 - i * .25] }); const in_ = new THREE.Group(); for (const m of b.meshes()) { m.castShadow = false; in_.add(m); } in_.position.y = r - .5; if (d.name) { const l = plate(textTex(d.name, 512, 132, { bg: '#1c2230d9', edge: '#fff', round: .45 }), 5.4, 1.4); l.position.set(0, r + 2.2, 1.7); in_.add(l); } g.add(in_); return g; }
const at = s => chunks.find(c => s >= c.S0 && s < c.S0 + c.len) || last();
const top = (o, x, s) => { const u = clamp((x - o.x0) / (o.x1 - o.x0), 0, 1), v = clamp((s - o.s0) / (o.s1 - o.s0), 0, 1), h = o.h; return lerp(lerp(h[0], h[1], u), lerp(h[2], h[3], u), v); };
const gr = { y: 0, surf: '' };
function groundAt(x, s, y) { // highest thing under you that you can stand on
  gr.y = -1e9; gr.surf = '';
  for (const c of chunks) { if (s < c.S0 - 5 || s > c.S0 + c.len + 5) continue;
    for (const g of c.grounds) if (x >= g.x0 && x <= g.x1 && s >= g.s0 && s < g.s1) { const h = g.f(x, s); if (h <= y + 1.8 && h > gr.y) { gr.y = h; gr.surf = g.surf; } }
    if (c.acidY !== undefined && c.soft && G.ppi > 0 && c.Y0 + c.acidY > gr.y) { gr.y = c.Y0 + c.acidY; gr.surf = 'acid'; }
    for (const o of c.solids) if (x > o.x0 - .3 && x < o.x1 + .3 && s >= o.s0 && s <= o.s1) { const h = top(o, x, s); if (h <= y + (o.ramp ? 1.5 : STEP) && h > gr.y) { gr.y = h; gr.surf = o.surf; } } }
  if (wave.a && gr.surf === 'muc') gr.y += wave.a * Math.exp(-(((s - wave.s) / 5) ** 2));
  return gr;
}

// ---- scoring ----
function pop(t, n) { if (!n) for (const c of [...$('pops').children]) if (!c.querySelector('small')) c.remove(); const e = document.createElement('span'); if (t.length > 20) e.className = 'long'; e.textContent = t + ' '; if (n) { const s = document.createElement('small'); s.textContent = '+' + n; e.append(s); } const tk = [...$('pops').children].map(c => +c.dataset.k); let k = 0; while (tk.includes(k)) k++; e.dataset.k = k; e.style.top = e.className ? '5.4em' : k * 1.15 + 'em'; $('pops').append(e); while ($('pops').children.length > 3) $('pops').firstChild.remove(); setTimeout(() => e.remove(), 1000); }
function award(t, n, c = 1) { if (mode !== 'play') return; G.combo = Math.min(9, G.combo + c); G.ct = 4.5; const v = n * Math.max(1, G.combo); G.score += v; pop(t, v); }
function hint(t) { const e = $('hint'); if (t) e.textContent = t; e.classList.toggle('on', !!t); }

// ---- actions ----
function hop() { // tap: hop on the ground, flip in the air
  if (mode !== 'play' || P.dead) return; if (wave.a > .5 && Math.abs(P.s - wave.s) < 6 && P.air < .3) { P.vy = 17; P.air = .2; P.y += .1; boost = 1.4; P.v += 5; wave.a = 0; trick('x'); sfx('pad'); G.waves++; award('Caught the wave!', 120, 2); fill(.2); return; }
  if (P.air < .12 && !P.fl) { P.vy = 10.5; P.air = .13; P.y += .05; P.hopped = 1; sfx('hop'); G.hops++; } else trick(Math.abs(P.vx) > 7 ? (P.vx > 0 ? 'R' : 'L') : ['x', 'y', 'b'][G.tricks % 3]);
}
const TR = { x: 'Front flip', y: 'Helicopter', b: 'Backflip', L: 'Barrel roll', R: 'Barrel roll' };
function trick(k) { if (P.spinT > .1) { P.next = k; return; } P.spinA = k; P.spinT = P.spinD = .5; P.trk = k; sfx('trick'); }
function launch(p) {
  P.v = clamp(P.v + 3, 0, 44); boost = 1; const D = Math.max(6, p.ts - P.s), Tm = D / P.v, y0 = P.y, H = Math.max(p.H, p.ty - y0 + 1), t1 = Math.sqrt(2 * H) + Math.sqrt(2 * (H + y0 - p.ty)), g = (t1 / Tm) ** 2; P.fl = { g, v: P.v }; P.vy = Math.sqrt(2 * g * H); P.air = .2; P.spinA = 'pad'; P.spinT = P.spinD = Tm * .82; P.trk = null; P.next = null; sfx('pad'); shake = .25;
  for (let i = 0; i < 16; i++) puff(P.x + rr2(1.6), P.y + .2, P.s, rr2(6), Math.random() * 5, P.v * .5, .5, .5, '#ffd84a', .9); if (mode === 'play') { G.air++; G.score += 25; }
}
const rr2 = a => (Math.random() * 2 - 1) * a;
function crash(kind, face) {
  if (P.dead || mode === 'warp') return; if (mode === 'play' && (P.ghost > 0 || G.rush > 0) && kind !== 'acid' && kind !== 'fall') { P.vy = Math.max(P.vy, 13); P.air = Math.max(P.air, .05); shake = .2; return; } if (mode === 'play' && G.shield && kind !== 'fall') { G.shield = 0; P.ghost = 1.6; P.vy = 13; P.air = .1; sfx('bowl'); pop('Mucus saved you!'); return; } if (mode === 'menu') { P.dead = 0; return begin(wi, 'crash'); }
  P.dead = .001; P.kind = kind; G.lives--; G.combo = 0; G.intro = 0; lives(); sfx(kind === 'acid' ? 'acid' : 'crash'); shake = .7; hint(); pop(kind === 'acid' ? 'Melted!' : 'Wipeout!');
  P.pv = new THREE.Vector3(rr2(3), kind === 'acid' ? 0 : 7, face ? -3 : 5); P.sv = new THREE.Vector3(-P.pv.x * 1.6, 2.5, face ? -1.5 : 9); P.po = new THREE.Vector3(0, .1, 0); P.so = new THREE.Vector3(); P.pr = 0; P.fy = kind === 'acid' ? P.y - 3 : groundAt(P.x, P.s - .4, P.y + .5).y - P.y; if (P.fy < -40) P.fy = -3;
  if (kind === 'acid') for (let i = 0; i < 40; i++) puff(P.x + rr2(1.5), P.y, P.s, rr2(5), 4 + Math.random() * 8, 4 + rr2(5), .7, 1, '#59ff2e', .9); else for (let i = 0; i < 22; i++) puff(P.x + rr2(1), P.y + .8, P.s, rr2(6), Math.random() * 6, rr2(4), .7, .6, '#ffffff', .8);
}
function warp() { if (org()) judge(); mode = 'warp'; wt = 0; sfx('flush'); $('swirl').className = 'in'; if (G.live) { G.warps++; if (!org()) pop('Down the drain!', 200); G.score += 200; hint(); } }
function smash(k) {
  k.on = 0; k.e.visible = false; const v = P.v, y = k.y; const D = { glass: [['#e8fbff', '#a9dcec', '#ffffff', '#7fc3d8'], 60, .75, 'Smash!', 100], wood: [['#c97b42', '#e0a870', '#8a5a44'], 14, .55, 'Crunch!', 40], snow: [['#ffffff', '#e6efff', '#f07a1c'], 22, .6, 'Snowman!', 60], pumpkin: [['#f07a1c', '#ffa040', '#ffd34a'], 16, .45, 'Splat!', 50], bowl: [['#f7f4ea', '#f2b63a', '#d8dcde'], 12, .35, 'Clatter!', 40], food: [['#8a4a2c', '#b8702e', '#3fa044', '#d9b36a'], 22, .5, 'Chomp!', 60], prot: [['#b98af0', '#e0312f', '#8a5ad0'], 22, .5, 'Filtered!', 60], foe: [['#e07ac0', '#7a56c8', '#f7b6de'], 24, .4, 'Stomped!', 100], fat: [['#ffd95a', '#ffe88c'], 26, .45, 'Emulsified!', 80], corn: [['#ffd23a', '#fff3c0'], 14, .45, 'Corn again?', 40], polyp: [['#c23a52', '#e8808c'], 14, .4, 'Polypectomy!', 60], gas: [['#b9d66a', '#d2e88c'], 14, .5, 'Gas!', 40], stone: [['#d9c27a', '#a8935a', '#fff0b8'], 24, .5, 'Stone crushed!', 80] }[k.kind];
  burst(k.x, y, k.s, k.w, k.h, D[1], D[0], D[2], v); if (k.kind === 'snow') for (let i = 0; i < 24; i++) puff(k.x + rr2(1), y + Math.random() * 2.4, k.s, rr2(5), Math.random() * 6, v * .6, 1.1, .7, '#ffffff', .9); sfx({ food: 'pumpkin', prot: 'pumpkin', foe: 'pumpkin', fat: 'splash', corn: 'bowl', polyp: 'pumpkin', gas: 'snow', stone: 'wood' }[k.kind] || k.kind); fill(.04); shake = Math.max(shake, .22); award(D[3], D[4]); if (mode === 'play') G.smash++;
}

// ---- organ runs: patients, pick-ups, choices ----
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function nextCase(o, treat) {
  const k = WORLDS[wi].id; G.rxcs = treat ? G.cs : null; if (treat && G.cs) G.rxo = shuf(G.cs.rx); let rev = mem.get('rev-' + k, []), bag = mem.get('bag-' + k, []), id; if (mode !== 'menu' && G.live) { rev.forEach(v => v.n--); const due = rev.find(v => v.n <= 0); if (due) { id = due.id; rev = rev.filter(v => v !== due); } else { bag = bag.filter(i => o.cases.some(c => c.id === i) && i !== G.cs?.id); if (!bag.length) bag = shuf(o.cases.map(c => c.id)); id = bag.pop(); } mem.set('rev-' + k, rev); mem.set('bag-' + k, bag); } else id = o.cases[Math.floor(Math.random() * o.cases.length)].id;
  G.cs = o.cases.find(c => c.id === (G.force || id)) || o.cases[0]; G.dxo = shuf(G.cs.dx); G.clue = 0; G.bile = 0; G.has = {}; G.ppi = 0; chart();
}
function chart() { const e = $('chart'); if (!org() || !G.live || !G.clue) { e.hidden = true; return; } e.hidden = false; const c = G.cs, n = Math.min(G.clue, c.clues.length); e.replaceChildren(...[c.who, ...c.clues.slice(0, n), ...(G.found ? ['Seen: ' + c.seen] : [])].map((t, i, a) => { const d = document.createElement(i ? 'span' : 'b'); d.textContent = t; if (i === a.length - 1 && i) d.className = 'new'; if (i && G.found && i === a.length - 1) d.classList.add('seen'); return d; })); }
function banner(t, s) { const e = $('world'); e.textContent = t; if (s) { const m = document.createElement('small'); m.textContent = s; e.append(m); } e.classList.toggle('org', !!s); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
function verdict(ok, t, s) { const e = $('verdict'); e.className = ok ? 'ok go' : 'no go'; e.replaceChildren(Object.assign(document.createElement('b'), { textContent: t }), Object.assign(document.createElement('span'), { textContent: s || '' })); clearTimeout(verdict.t); verdict.t = setTimeout(() => e.classList.remove('go'), 3600); }
const nearest = c => c.xs.reduce((b, x, i) => Math.abs(x - P.x) < Math.abs(c.xs[b] - P.x) ? i : b, 0), first = t => t.split(/(?<=[a-z0-9)]{2})\. /)[0].replace(/\.$/, '') + '.';
function judge() { // dived into a toilet
  const c = at(P.s).choice || {}; if (c.done || !G.live) return; c.done = 1; const pickd = c.opts[nearest(c)], cs = G.cs, ok = pickd === cs.dx[0], k = 'rev-' + WORLDS[wi].id; G.log.push({ cs, dx: ok, picked: pickd }); if (ok) { G.right++; G.row++; G.combo = Math.min(9, G.combo + 2); G.ct = 9; G.score += 500 * Math.max(1, G.combo); if (G.lives < 3) { G.lives++; lives(); } sfx('life'); fill(G.row % 3 === 0 ? 1 : .35); } else { G.row = 0; G.combo = 0; G.lives--; lives(); sfx('crash'); mem.set(k, mem.get(k, []).concat({ id: cs.id, n: 3 })); }
  verdict(ok, ok ? (G.row > 1 ? `${cs.dx[0]}! ${G.row} in a row` : cs.dx[0] + '!') : `It was ${cs.dx[0]}`, first(cs.why)); P.auto = null;
}
function treat(c) { c.done = 1; const cs = G.rxcs, p = c.opts[nearest(c)], ok = cs && p === cs.rx[0]; if (!cs || !G.live) return; const l = G.log[G.log.length - 1]; if (l) { l.rx = ok; l.rxp = p; } if (ok) { G.cured++; award('Right treatment!', 250, 2); fill(.35); sfx('life'); boost = 1; } else { G.combo = 0; sfx('close'); } verdict(ok, ok ? p + '!' : 'Better: ' + cs.rx[0], first(cs.rxWhy)); P.auto = null; for (let i = 0; i < 30; i++) puff(P.x + rr2(1.4), P.y + Math.random() * 2, P.s, rr2(6), Math.random() * 7, P.v * .8, .4, .7, LANE[nearest(c)], 1); }
function fill(v) { if (mode !== 'play' || G.rush > 0) return; G.meter = Math.min(1, G.meter + v); if (G.meter >= 1) { G.rush = 5.5; G.meter = 0; G.rushes++; boost = 1.5; banner('Rainbow rush!'); sfx('life'); sfx('pad'); } }
function grab(t) {
  const o = org(), sg = at(P.s).seg, k = t.k, [name, c] = TOK[k]; for (let i = 0; i < 9; i++) puff(t.x, t.y, t.s, rr2(4), rr2(4) + 2, P.v * .8, .35, .5, c, 1, 4); if (mode !== 'play') return;
  if (Object.values(o.absorb).includes(k)) { if (o.absorb[sg] !== k) { G.combo = 0; pop(o.where[k]); sfx('close'); return; } const nd = o.need[sg]; if (nd && !G.has[nd[0]]) { pop(nd[1]); sfx('close'); return; } G.abs++; award(name + ' absorbed!', 60); fill(.16); sfx('fish'); return; }
  sfx('life'); if (k === 'ppi') { G.ppi = 11; pop('PPI: acid pumps off!'); } else if (k === 'pge' || k === 'hyd') { G.shield = k === 'pge' ? 1 : G.shield; if (k === 'hyd') G.bile = 1; pop(k === 'pge' ? 'PGE2: mucus shield!' : 'Fluids: smash the stones!'); } else if (k === 'nsaid') { G.shield = 0; G.combo = 0; G.nsaid = 1; P.v *= .7; sfx('close'); pop('NSAID: less PGE2, no shield!'); } else if (k === 'adh' && G.cs.deaf) { pop('ADH is here, but the duct ignores it'); sfx('close'); } else if (k === 'bile') { G.bile = 1; pop('Bile: smash the fat!'); } else { G.has[k] = 1; pop(k === 'if' ? 'Intrinsic factor! Save it for the ileum' : k === 'adh' ? 'ADH: aquaporins open!' : name); }
}
function organs(dt, os) { // per-step rules that only exist in organ runs
  const ch = at(P.s), loc = P.s - ch.S0; if (G.ppi > 0) G.ppi -= dt; if (ch.seg && G.seg !== ch.seg) { G.seg = ch.seg; const v = org().seg[ch.seg]; if (mode === 'play') { banner(...v); G.clue++; if (G.clue === 1) G.found = 0; chart(); } } if (!ch.seg && ch.choice) G.seg = null;
  if (ch.find && !ch.fd && loc > ch.find) { ch.fd = 1; if (mode === 'play') { G.found = 1; G.clue = Math.max(G.clue, 1); chart(); pop(ch.cs.seen + '!'); sfx('close'); } }
  for (const w of ch.wave || []) if (loc > w && !ch['w' + w]) { ch['w' + w] = 1; wave.s = P.s - 34; wave.end = P.s + 90; wave.a = 2.3; if (G.live && G.waves < 1) hint(touch ? 'A wave is coming from behind. Tap as it lifts you!' : 'A wave is coming from behind. Press Space as it lifts you!'); }
  if (wave.a) { wave.s += (P.v + 11) * dt; if (wave.s > P.s + 60) wave.a = Math.max(0, wave.a - dt * 3); if (wave.s > P.s + 9 && G.live) hint(); }
  for (const c of chunks) { if (P.s < c.S0 - 4 || P.s > c.S0 + c.len + 4) continue; for (const t of c.tok) if (t.on && Math.abs(t.s - P.s) < 1.4 && Math.abs(t.x - P.x) < 1.9 && Math.abs(t.y - P.y - 1) < 2.6) { t.on = 0; t.e.visible = false; grab(t); }
    for (const d of c.doors) if (os < d.s && P.s >= d.s) { if (Math.abs(P.x - d.x) < d.r - 1.1) { if (mode === 'play') { award(d.name + ' cleared!', 40); fill(.06); boost = Math.max(boost, .7); sfx('trick'); } } else { P.tx = P.x = clamp(P.x, d.x - d.r + 1.4, d.x + d.r - 1.4); sfx('splash'); shake = Math.max(shake, .3); if (!(G.rush > 0)) P.v *= .55; if (mode === 'play') { G.combo = 0; pop('Squeezed!'); } } }
    for (const k of c.gey) if (k.h > 1.5 && Math.abs(P.s - k.s) < 1.3 && Math.abs(P.x - k.x) < 1.4 && P.y < c.Y0 + (c.acidY || 0) + k.h) { crash('acid'); return; }
    const q = c.choice; if (q && !q.done && q.type === 'rx' && P.s > c.S0 + q.s) treat(q); if (q && !q.done && q.type === 'dx' && P.s > c.S0 + q.s - 42 && !P.auto) { const x = q.xs[nearest(q)]; P.tx += (x - P.tx) * ease(1.6, dt); } }
  if (P.auto) { if (P.s > P.auto.s + 2) P.auto = null; else P.tx += (P.auto.x - P.tx) * ease(5, dt); }
}

// ---- simulation ----
const keys = {};
function step(dt) {
  const c = at(P.s), w = WORLDS[wi];
  if (P.dead) return wreck(dt);
  if (P.ghost > 0) P.ghost -= dt; if (G.rush > 0 && (G.rush -= dt) <= 0) G.rush = 0;
  // speed
  const base = (mode === 'menu' ? 21 : org() ? (c.choice && c.choice.type === 'dx' ? 21 : Math.min(33, 24 + stage * .9)) : Math.min(39, 25 + stage * 1.7)) + (G.rush > 0 ? 8 : 0); if (!P.fl) P.v += (base + boost * 5 - P.v) * ease(1.4, dt); boost = Math.max(0, boost - dt * .7);
  // steering
  const kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0); P.tx += kx * 17 * dt; if (kx) P.auto = null; if (kx) P.tx = clamp(P.tx, P.x - 2.6, P.x + 2.6);
  const loc = P.s - c.S0; if (c.pipe) P.tx *= 1 - .7 * dt; if (c.funnel && loc > c.funnel[0] && loc < c.funnel[1]) P.tx += (c.funnel[2] - P.tx) * ease(c.boss && loc > 38 ? 4 : 1.7, dt);
  if (!P.fl) for (const p of c.pads) { const ds = p.s - P.s, dx = p.x - P.tx; if (ds > 0 && ds < 15 && Math.abs(dx) < p.w / 2 + 1.6) P.tx += dx * ease(2.2, dt); }
  const lim = c.xmax; P.tx = clamp(P.tx, -lim, lim); const ox = P.x, os = P.s; P.vx = clamp((P.tx - P.x) * 10, -24, 24); P.x += P.vx * dt; P.s += P.v * dt;
  // height
  const wasAir = P.air; P.vy -= (P.fl ? P.fl.g : P.vy > 0 ? 30 : 34) * dt; if (keys.d && P.air && !P.fl) P.vy -= 40 * dt; const oy = P.y; P.y += P.vy * dt; const g = groundAt(P.x, P.s, Math.max(oy, P.y));
  if (P.y <= g.y) {
    if (P.air > .3) { land(P.air, g.surf); } const up = (g.y - oy) / dt; P.y = g.y; P.vy = P.air ? 0 : clamp(up, -14, 9); if (P.air) P.vy = 0; P.air = 0; P.fl = null; P.surf = g.surf; gy = g.y; P.hopped = 0;
  } else if (!P.air && P.y - g.y < .35 && P.vy <= 0) { P.y = g.y; P.surf = g.surf; gy = g.y; P.vy = clamp((g.y - oy) / dt, -14, 0); } else { P.air += dt; }
  if (org()) organs(dt, os); if (P.dead) return;
  // slope tilt
  const e = .5, yl = groundAt(P.x - e, P.s, P.y).y, yr = groundAt(P.x + e, P.s, P.y).y, yf = groundAt(P.x, P.s + e, P.y).y; const okS = !P.air && Math.abs(yl - yr) < 2 && Math.abs(yf - P.y) < 1; P.rx = lerp(P.rx || 0, okS ? Math.atan2(yf - P.y, e) : 0, ease(14, dt)); P.rz = lerp(P.rz || 0, okS ? Math.atan2(yr - yl, 2 * e) : 0, ease(14, dt));
  // walls and obstacles
  const r = .55; for (const ch of chunks) { if (P.s < ch.S0 - 3 || P.s > ch.S0 + ch.len + 3) continue;
    for (const o of ch.solids) { if (o.ramp || P.s < o.s0 - r || P.s > o.s1 + r) { if (!o.ramp && !o.near && P.s > o.s1 && P.s < o.s1 + 2) { o.near = 1; const gap = Math.max(o.x0 - P.x, P.x - o.x1); if (o.x1 - o.x0 < 9 && gap > 0 && gap < 1.5 && P.y < top(o, P.x, o.s1) - .5) { award('Close!', 20); sfx('close'); } } continue; } if (P.x < o.x0 - r || P.x > o.x1 + r) continue; const h = top(o, P.x, P.s); if (P.y > h - STEP || P.y + 1.15 < o.y) continue;
      const inL = P.x - (o.x0 - r), inR = o.x1 + r - P.x, front = os <= o.s0 - r + .01;
      if (front && Math.min(inL, inR) > .75) { P.why = [c.nm, (P.s - ch.S0).toFixed(1), P.x.toFixed(1), P.y.toFixed(1), o.x0.toFixed(1), o.x1.toFixed(1), (o.s0 - ch.S0).toFixed(1), h.toFixed(1)].join(); return crash('hit', 1); } if (inL < inR) { P.x = o.x0 - r - .01; P.tx = Math.min(P.tx, P.x - (front ? .4 : 0)); } else { P.x = o.x1 + r + .01; P.tx = Math.max(P.tx, P.x + (front ? .4 : 0)); } if (!o.near) { o.near = 1; sfx('wood'); shake = Math.max(shake, .15); for (let i = 0; i < 8; i++) puff(P.x, P.y + .3, P.s, rr2(4), Math.random() * 5, P.v * .6, .2, .4, '#ffd84a', 1); }
    }
    for (const k of ch.breaks) if (k.on && Math.abs(P.s - k.s) < k.d / 2 + .8 && Math.abs(P.x - k.x) < k.w / 2 + .6 && P.y < k.y + k.h && P.y + 1.3 > k.y) { const hard = /food|foe|prot/.test(k.kind), gr8 = G.rush > 0 || P.ghost > 0; if (k.kind === 'gas') { smash(k); P.vy = 16; P.air = .2; P.y += .1; trick('b'); } else if ((k.kind === 'fat' || k.kind === 'stone') && !G.bile && !gr8) { k.on = 0; k.e.visible = false; P.v *= .5; G.combo = 0; shake = .3; sfx('splash'); if (mode === 'play') pop(k.kind === 'fat' ? 'Greasy! Bile breaks up fat' : 'Ouch! Fluids help stones pass'); for (let i = 0; i < 20; i++) puff(k.x + rr2(1), k.y + 1, k.s, rr2(5), Math.random() * 6, P.v, .6, .7, k.kind === 'fat' ? '#ffd95a' : '#d9c27a', .9); } else if (hard && !gr8) { if (P.air > .08 && P.vy < 0 && P.y > k.y + k.h * .4) { smash(k); P.vy = 10; P.air = .15; } else { if (G.shield) { k.on = 0; k.e.visible = false; } return crash('hit', 1); } } else smash(k); }
    for (const p of ch.pads) if (!p.used && !P.fl && P.s > p.s + 1.7 && P.s < p.s + 3.4 && Math.abs(P.x - p.x) < p.w / 2 + .4 && P.y < p.y + 2) { p.used = 1; launch(p); }
    for (const f of ch.fish) if (f.on && Math.abs(f.s - P.s) < 1.5 && Math.abs(f.x - P.x) < (G.rush > 0 ? 5 : 1.6) && Math.abs(f.y - P.y - .8) < 2) { f.on = 0; if (mode === 'play') { G.fish++; bank++; G.score += 10 * Math.max(1, G.combo); if (G.combo) G.ct = Math.max(G.ct, 2.5); fill(org() ? .012 : .022); sfx('fish'); if (G.fish % 60 === 0 && G.lives < 3) { G.lives++; lives(); sfx('life'); pop('Extra saucer!'); } } for (let i = 0; i < 5; i++) puff(f.x, f.y, f.s, rr2(3), rr2(3) + 2, P.v * .8, .3, .4, '#ffd257', 1, 4); }
  }
  // tricks
  if (P.spinT > 0) { P.spinT -= dt; if (P.spinT <= 0) { if (P.trk) { G.tricks++; award(TR[P.trk], 50); } P.trk = null; if (P.next && P.air) { const n = P.next; P.next = null; trick(n); } } }
  const cc = at(P.s); if (cc.warp && P.s > cc.S0 + cc.warp && mode !== 'warp') return warp(); if (cc.acidY && !(cc.soft && G.ppi > 0) && P.y < cc.Y0 + cc.acidY + (cc.soft ? .05 : .3) && P.air) { return mode === 'menu' ? begin(wi, 'crash') : crash('acid'); } if (P.y < cc.Y0 - 40) return crash('fall');
  if (mode === 'play') { const d = P.s - os; G.dist += d; G.score += d * .5; if (G.ct > 0 && (G.ct -= dt) <= 0) G.combo = 0; }
  // trail
  const L = trail[0]; if (!L || P.s - L.s > .62) { const on = !P.air, sf = G.rush > 0 ? 'rain' : TS[P.surf] ? P.surf : 'stone'; trail.unshift({ x: P.x, y: P.y, s: P.s, on: on && !!L, k: sf, t: 0, rz: Math.tan(P.rz), n: Math.random(), m: Math.random() }); if (trail.length > TN) trail.pop(); if (on) spray(sf); }
}
function spray(k) {
  const b = P.s - .6, v = P.v; if (k === 'snow') { for (const m of [-1, 1]) for (let j = 0; j < 3; j++) { li = (li + 1) % LN; const z = .17 + Math.random() * .27, o = m * (1 + Math.random() * .75), xx = P.x + o; mx.compose(v3.set(xx, P.y + .06 + z * .35 + Math.tan(P.rz) * o, -b - Math.random() * .6), q0.setFromEuler(eu.set(Math.random() * 6, Math.random() * 6, 0)), v4.set(z, z * .85, z)); lump.setMatrixAt(li, mx); } lump.instanceMatrix.needsUpdate = true; if (Math.random() < .6) for (const m of [-1, 1]) puff(P.x + m * .9, P.y + .2, b, m * (1.5 + Math.random() * 2) - P.vx * .1, 1.5 + Math.random() * 3, v * .55, .55, .5, '#ffffff', .85); }
  else if (k === 'rain') { for (let i = 0; i < 3; i++) puff(P.x + rr2(1), P.y + .2, b, rr2(3), 2 + Math.random() * 4, v * .5, .4, .6, `hsl(${Math.random() * 360 | 0},100%,60%)`, 1); }
  else if (k === 'muc') { for (const m of [-1, 1]) if (Math.random() < .6) puff(P.x + m * .85, P.y + .1, b, m * (1 + Math.random() * 2) - P.vx * .15, 1.5 + Math.random() * 3, v * .5, .24, .45, '#ffd9dc', .8); }
  else if (k === 'wet' || k === 'water' || k === 'acid') { for (const m of [-1, 1]) { puff(P.x + m * .85, P.y + .1, b, m * (1 + Math.random() * 2.2), 1.5 + Math.random() * (k === 'water' ? 5 : 2.6), v * .5, k === 'water' ? .42 : .26, .45, '#eef6ff', .7); if (Math.abs(P.vx) > 6) puff(P.x - Math.sign(P.vx) * .4, P.y + .1, b, -P.vx * .35 + rr2(1), 2 + Math.random() * 4, v * .6, .4, .5, '#ffffff', .8); } }
  else if (k === 'ice') { if (Math.abs(P.vx) > 5 || Math.random() < .3) puff(P.x, P.y + .1, b, -P.vx * .3 + rr2(1), 1 + Math.random() * 3, v * .6, .24, .5, '#e9f6ff', .9); } else if (Math.random() < .3) puff(P.x + rr2(.8), P.y + .1, b, rr2(1), 1, v * .5, .3, .4, '#cfc4b4', .5);
}
function land(air, sf) {
  sfx(sf === 'water' ? 'splash' : 'land'); shake = Math.max(shake, Math.min(.35, air * .2)); P.sq = 1; const col = sf === 'snow' || sf === 'water' ? '#ffffff' : sf === 'wet' || sf === 'ice' ? '#dfeefa' : '#d8cbb8'; for (let i = 0; i < 20; i++) { const a = Math.random() * 6.28; puff(P.x + Math.cos(a) * .8, P.y + .15, P.s + Math.sin(a) * .8, Math.cos(a) * 6, 1 + Math.random() * 4, P.v * .75 + Math.sin(a) * 5, sf === 'snow' ? .9 : .5, .5, col, .8); }
  if (P.spinT > 0 && P.trk) { if (P.spinT < P.spinD * .45) { G.tricks++; award(TR[P.trk], 50); } } P.spinT = 0; P.trk = P.next = null; if (mode === 'play' && air > 1.05) award('Big air', Math.round(air * 40), 1);
}
function wreck(dt) {
  P.dead += dt; const f = P.fy; for (const [o, v, h] of [[P.po, P.pv, .0], [P.so, P.sv, 0]]) { v.y -= 26 * dt; o.x += v.x * dt; o.y += v.y * dt; o.z -= v.z * dt; if (o.y < f + h && P.kind !== 'acid') { o.y = f + h; v.y *= -.35; if (Math.abs(v.y) < 1) v.y = 0; v.x *= 1 - 4 * dt; v.z *= 1 - (o === P.so ? 1.2 : 4) * dt; } }
  if (P.dead > 1.55 && !P.gone) { P.gone = 1; if (G.lives <= 0) { iris(() => over(), 0); } else iris(() => { if (org()) return revive(); lap += wi === 2 ? 1 : 0; P.dead = 0; stage += .5; begin((wi + 1) % 3, 'crash'); }); }
}
function revive() { const c = at(P.s); let s = P.s + 3; if (c.resp && P.s < c.S0 + c.resp) s = c.S0 + c.resp; const d = at(s); P.dead = 0; P.gone = 0; P.s = s; P.x = P.tx = clamp(d.path ? d.path(s - d.S0) : 0, -d.xmax, d.xmax); P.y = groundAt(P.x, s, P.y + 25).y; if (P.y < -1e8) P.y = d.Y0 + 2; Object.assign(P, { vy: 0, air: 0, fl: null, spinT: 0, v: 20, ghost: 2.6 }); trail.length = 0; camInit = true; grow(); }
function iris(fn, open = 1) { const e = $('iris'); e.classList.add('on'); void e.offsetWidth; e.classList.add('shut'); setTimeout(() => { fn(); e.classList.remove('shut'); setTimeout(() => e.classList.remove('on'), 400); }, 400); }

// ---- drawing ----
let camInit = true; const cp = { x: 0, y: 5, k: 0 }; const look = new THREE.Vector3();
function pose(dt) {
  rig.position.set(P.x, P.y, -P.s); P.sq = Math.max(0, (P.sq || 0) - dt * 4.5); const q = Math.sin(P.sq * Math.PI) * .22; let ax = 0, ay = 0, az = 0;
  if (P.dead) {
    rig.visible = true; tilt.rotation.set(0, 0, 0); tilt.scale.set(1, 1, 1); saucer.position.copy(P.so); saucer.rotation.set(0, P.dead * 5, P.kind === 'acid' ? P.dead * 2 : Math.max(0, .8 - P.dead) * 3); peng.position.copy(P.po); const sat = P.po.y <= P.fy + .3 && P.dead > .55, k = clamp((P.dead - .55) * 3, 0, 1); peng.rotation.set(sat ? 0 : P.dead * -9, sat ? Math.PI * k + Math.sin(P.dead * 7) * .12 : 0, sat ? Math.sin(P.dead * 9) * .1 : 0); stars.visible = sat && P.kind !== 'acid'; stars.position.set(P.x + P.po.x, P.y + P.po.y + 1.9, -P.s + P.po.z); stars.rotation.y = time * 5; return;
  }
  rig.visible = !(P.ghost > 0 && Math.floor(time * 14) % 2); stars.visible = false; saucer.position.set(0, .06, 0); saucer.rotation.set(0, time * 1.5, 0); peng.position.set(0, .12, 0);
  if (P.spinT > 0) { const t = 1 - P.spinT / P.spinD, e = t * t * (3 - 2 * t), a = e * Math.PI * 2, k = P.spinA; if (k === 'pad' || k === 'x') ax = -a; else if (k === 'b') ax = a; else if (k === 'y') ay = a * 2; else az = k === 'L' ? a : -a; }
  tilt.rotation.set(ax + (P.rx || 0) + (P.air ? clamp(P.vy * .018, -.3, .3) : 0), ay, az + (P.rz || 0) - clamp(P.vx * .026, -.5, .5)); tilt.position.y = ax || az ? .5 * Math.sin(Math.min(1, P.spinT / P.spinD * 1.0) * Math.PI) : 0; tilt.scale.set(1 + q, 1 - q, 1 + q); peng.rotation.set(P.air ? -.1 : .12, -clamp(P.vx * .03, -.6, .6), Math.sin(time * 9) * .03);
  const fl = P.air ? 1.5 + Math.sin(time * 26) * .45 : .8 + Math.sin(time * 6) * .08 + Math.abs(P.vx) * .02; flip[0].rotation.z = -fl; flip[1].rotation.z = fl;
}
function camera(dt) {
  const c = at(P.s), t = P.air ? P.y * .55 + gy * .45 : P.y; if (P.y < gy - .5) gy += (P.y - gy) * ease(6, dt); const menu = mode === 'menu', land = innerWidth > innerHeight; const back = P.dead ? 8.5 : (land ? 11 : 13) + (P.v - 25) * .06, up = P.dead ? 4 : at(P.s).boss || at(P.s).inside ? 5.8 : land ? 5.4 : 6.6; if (camInit) { cp.x = P.x * .85; cp.y = P.y; cp.sh = 0; cp.b = back; cp.u = up; camInit = false; }
  cp.x += (P.x * .88 - cp.x) * ease(9, dt); cp.y += (t - cp.y) * ease(P.air ? 5 : 8, dt); cp.b += (back - cp.b) * ease(3, dt); cp.u += (up - cp.u) * ease(3, dt); const cs = P.s - cp.b; let y = cp.y + cp.u; const gc = groundAt(cp.x, cs, cp.y + 3.4).y; if (gc > y - 1.6 && gc < y + 3) y = gc + 1.6; cp.f = cp.f === undefined || dt === 0 ? y : Math.max(cp.f + (y - cp.f) * ease(12, dt), gc > -1e8 ? gc + .9 : -1e9);
  shake = Math.max(0, shake - dt * 1.4); const k = shake * shake * 1.2; if (menu) { const a = Math.sin(time * .25) * .5 + 2.6; cam.position.set(P.x + Math.sin(a) * 5.2, P.y + 2, -P.s + Math.cos(a) * 5.2); look.set(P.x, P.y + (land ? .9 : .4), -P.s); cam.position.y = Math.max(cam.position.y, groundAt(cam.position.x, -cam.position.z, P.y + 2).y + 1); }
  else { cam.position.set(cp.x + rr2(k), cp.f + rr2(k), -cs); look.set(lerp(cp.x, P.x, .5), cp.y + .3 + (P.dead ? 0 : 0), -P.s - (P.dead ? 0 : 7)); }
  cam.up.set(menu ? 0 : clamp(-P.vx * .0035, -.07, .07), 1, 0); cam.lookAt(look); const fv = (land ? 50 : 62) + (menu ? -8 : boost * 7 + (P.v - 25) * .25); cam.fov += (fv - cam.fov) * ease(5, dt); cam.updateProjectionMatrix(); $('lines').style.opacity = menu ? 0 : clamp(boost * .7 + (P.v - 34) * .03, 0, .7);
  dome.position.set(cam.position.x, cam.position.y - 6, cam.position.z); const d = WORLDS[wi].sunD; sun.target.position.set(P.x * .5, P.y, -P.s - 12); sun.position.set(P.x * .5 + d[0] * 60, P.y + d[1] * 60, -P.s - 12 + d[2] * 60);
}
function effects(dt) {
  let tb = 0; if (mode !== 'menu') { const q = time * .19, amp = at(P.s).boss || at(P.s + 50).boss || at(P.s).inside && org() ? 0 : at(P.s).inside ? .15 : 1; tb = (Math.sin(q) * .6 + Math.sin(q * 2.3 + 1) * .4) * (org() ? .0021 : .0011) * amp; } U.bend.value += (tb - U.bend.value) * ease(1.2, dt); U.p00.value = cam.projectionMatrix.elements[0]; U.pl.value.set(P.x, P.y, -P.s); U.wave.value.set(wave.s, wave.a, 5, 0);
  if (org()) { const on = G.ppi > 0, tv = M.gacid.uniforms.tint.value; tv.x += ((on ? 2.2 : 1.02) - tv.x) * ease(4, dt); tv.y += ((on ? .75 : 1) - tv.y) * ease(4, dt); tv.z += ((on ? 9 : 1) - tv.z) * ease(4, dt); }
  for (const c of chunks) { for (const d of c.doors) { d.x = d.amp * Math.sin(time * 1.1 + d.ph); d.e.children[0].position.x = d.x; const p = 1 + Math.sin(time * 3 + d.ph) * .02; d.e.children[0].scale.set(p, p, 1); } for (const t of c.tok) if (t.on) { t.e.position.y = t.y - c.Y0 + Math.sin(time * 3 + t.s) * .15; t.e.rotation.y = Math.sin(time * 2 + t.s) * .3; } for (const k of c.gey) { k.h = G.ppi > 0 ? Math.max(0, (k.h || 0) - dt * 20) : Math.max(0, Math.sin(time * 1.7 + k.ph) - .15) * 9; k.j.scale.set(1, Math.max(.01, k.h), 1); k.j.visible = k.h > .05; if (k.h > 1 && Math.random() < .3 && Math.abs(k.s - P.s) < 80) puff(k.x + rr2(.6), c.Y0 + k.h, k.s, rr2(3), 3, 0, .6, .6, '#a8ff5a', .9); } for (const k of c.breaks) if (k.mv && k.on) { k.x = k.x0 + Math.sin(time * 1.6 + k.ph) * k.mv; k.e.position.x = k.x; k.e.position.y = c.f(k.x, k.s - c.S0) + Math.abs(Math.sin(time * 7)) * .35; k.e.rotation.y = Math.cos(time * 1.6 + k.ph) * .5; } }
  for (let i = 0; i < PN; i++) { if (pp.life[i] <= 0) continue; pp.life[i] -= dt; const j = i * 3; pp.v[j + 1] -= pp.g[i] * dt; for (let k = 0; k < 3; k++) pp.p[j + k] += pp.v[j + k] * dt; pp.c[i * 4 + 3] = Math.max(0, pp.a[i] * Math.min(1, pp.life[i] / pp.max[i] * 1.6)); } for (const k of ['position', 'c4', 'sz']) pg.attributes[k].needsUpdate = true; pts.material.uniforms.k.value = innerHeight * pr / (2 * Math.tan(cam.fov * Math.PI / 360));
  for (let i = 0; i < SN; i++) { const o = sh[i]; if (o.l <= 0) continue; o.l -= dt; o.v.y -= 28 * dt; o.p.addScaledVector(o.v, dt); if (o.p.y < o.f + .05) { o.p.y = o.f + .05; o.v.y *= -.3; o.v.x *= .7; o.v.z *= .7; } o.r.x += o.w[0] * dt; o.r.y += o.w[1] * dt; const z = Math.min(1, o.l * 3); mx.compose(o.p, q0.setFromEuler(o.r), v4.set(o.z[0] * z, o.z[1] * z, o.z[2] * z)); shard.setMatrixAt(i, mx); } shard.instanceMatrix.needsUpdate = true;
  let n = 0; for (const c of chunks) for (const f of c.fish) if (f.on && f.s > P.s - 8 && f.s < P.s + 190 && n < FMAX) { mx.compose(v3.set(f.x, f.y + Math.sin(time * 4 + f.s) * .12, -f.s), q0.setFromEuler(eu.set(0, time * 3 + f.s * .3, .2)), v4.set(1.15, 1.15, 1.15)); fishI.setMatrixAt(n++, mx); } fishI.count = n; fishI.instanceMatrix.needsUpdate = true;
  const N = trail.length; for (let j = 0; j < TN; j++) { const q = trail[Math.min(j, N - 1)]; if (!q) { for (let i = 0; i < TX; i++) tco[(j * TX + i) * 4 + 3] = 0; continue; } if (j < N) q.t += dt; const Q = TS[q.k], fade = j >= N || !q.on || (trail[j + 1] && !trail[j + 1].on) ? 0 : clamp((N - j) / 22, 0, 1), sp = 1 + q.t * Q[4], head = j === 0 && !P.air && !P.dead;
    for (let i = 0; i < TX; i++) { const o = (j * TX + i), dx = Q[0][i] * sp * (q.k === 'snow' ? 1 : 1 + (q.n - .5) * .12), c = Q[2] ? Q[2][i] : [1, 1, 1]; tp[o * 3] = (head ? P.x : q.x) + dx; tp[o * 3 + 1] = (head ? P.y : q.y) + Q[1][i] * (q.k === 'snow' ? .8 + q.n * .5 : 1) + .02 + q.rz * dx; tp[o * 3 + 2] = -(head ? P.s : q.s); const j0 = q.k === 'snow' ? 1 : (.55 + .45 * q.m) * Math.exp(-q.t * .5); tco[o * 4] = c[0]; tco[o * 4 + 1] = c[1]; tco[o * 4 + 2] = c[2]; tco[o * 4 + 3] = Q[3][i] * fade * j0; } }
  tg.attributes.position.needsUpdate = tg.attributes.color.needsUpdate = true;
}
const refP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), wetM = [];
function reflect() {
  let y = planeY; const c = at(P.s + 6); let b = -1e9; for (const g of c.grounds) if (g.x0 <= 0 && g.x1 >= 0 && P.s + 6 >= g.s0 && P.s + 6 < g.s1) b = Math.max(b, g.f(0, P.s + 6)); if (b > -1e8) planeY = y = b;
  const on = refl && !P.dead ? 1 : refl ? 1 : 0; U.reflOn.value = on; if (!on || (WORLDS[wi].id === 'farm' || org()) && !chunks.some(q => q.S0 < P.s + 140 && q.S0 + q.len > P.s && (q.b.water || q.b.tile))) { return; }
  rcam.position.copy(cam.position); rcam.position.y = 2 * y - cam.position.y; const f = v3.set(0, 0, -1).applyQuaternion(cam.quaternion); v4.copy(cam.position).add(f); v4.y = 2 * y - v4.y; rcam.up.set(cam.up.x, -cam.up.y, cam.up.z).negate(); rcam.up.set(0, 1, 0).applyQuaternion(cam.quaternion); rcam.up.y *= -1; rcam.lookAt(v4); rcam.projectionMatrix.copy(cam.projectionMatrix); rcam.updateMatrixWorld();
  U.reflM.value.copy(bias).multiply(rcam.projectionMatrix).multiply(rcam.matrixWorldInverse);
  wetM.length = 0; for (const q of chunks) for (const m of q.g.children) if (m.userData.wet && m.visible) { m.visible = false; wetM.push(m); } ribbon.visible = pts.visible = false; refP.constant = -(y - .15); ren.clippingPlanes = [refP]; const sh0 = ren.shadowMap.autoUpdate; ren.shadowMap.autoUpdate = false; ren.setRenderTarget(rt); ren.clear(); ren.render(scene, rcam); ren.setRenderTarget(null); ren.clippingPlanes = []; ren.shadowMap.autoUpdate = sh0; wetM.forEach(m => m.visible = true); ribbon.visible = pts.visible = true;
}

// ---- loop ----
let prev = 0, acc = 0, slow = 0, frames = 0; const DT = 1 / 120;
function frame(t) {
  requestAnimationFrame(frame); let dt = Math.min(.05, (t - prev) / 1000 || 0); const raw = (t - prev) / 1000; prev = t; if (mode === 'pause' || mode === 'over' && !chunks.length) return; tick(dt);
  if (raw < .2 && mode === 'play') { slow = lerp(slow, raw, .02); if (++frames > 120 && slow > .024) { frames = 0; slow = .016; if (pr > 1.3) { pr = Math.max(1, pr * .8); size(); } else if (refl) refl = false; } }
}
function tick(dt) {
  time += dt; U.time.value = time; if (mode === 'warp') { wt += dt; P.y -= dt * 3; P.spinA = 'y'; P.spinD = 1; P.spinT = 1 - (wt % 1); if (wt > .85) { stage++; if (org()) { mode = G.live ? 'play' : 'menu'; $('swirl').className = 'out'; if (G.live && G.lives <= 0) return over(); return begin(wi, 'pipe'); } const n = G.live ? (G.intro ? 0 : (wi + 1) % 3) : (wi + 1) % 3; if (!G.intro && wi === 2) lap++; G.intro = 0; mode = G.live ? 'play' : 'menu'; begin(n, 'pipe'); $('swirl').className = 'out'; } }
  else if (mode !== 'over') { acc += dt; while (acc >= DT) { acc -= DT; if (mode === 'play' || mode === 'menu') step(DT); if (mode === 'warp') { acc = 0; break; } } while (chunks.length && chunks[0].S0 + chunks[0].len < P.s - 16) drop(chunks.shift()); if (!P.dead) grow(); if (mode === 'menu') pilot(); }
  pose(dt); camera(dt); effects(dt); surface(P.surf, P.air || P.dead || mode !== 'play', P.dead || mode === 'menu' ? 0 : P.v); if (mode === 'play') hud(); reflect(); ren.render(scene, cam);
}
function pilot() { // the menu's attract mode, also used for testing
  const pk = org() && chunks.find(c => c.choice && !c.choice.done && P.s < c.S0 + c.choice.s && P.s > c.S0 + c.choice.s - 90); if (pk) { const q = pk.choice, ans = q.type === 'dx' ? G.cs.dx[0] : G.rxcs?.rx[0], i = Math.max(0, q.opts.indexOf(ans)); P.tx += clamp(q.xs[window.surferUp.wrong ? (i + 1) % 3 : i] - P.tx, -.3, .3); return; } if (org()) { const d = chunks.flatMap(c => c.doors).find(d => d.s > P.s && d.s < P.s + 9); if (d) { P.tx += clamp(d.x - P.tx, -.3, .3); return; } }
  const c = at(P.s + 4), l = P.s + 4 - c.S0; let x = c.path ? c.path(l) : 0; const p = chunks.flatMap(c => c.pads).find(p => p.s > P.s + 1 && p.s < P.s + 17); if (p) x = p.x; if (c.pipe) x = Math.sin(P.s / 11) * 4.5; P.tx += clamp(x - P.tx, -.3, .3);
}
let hs = -1, hf = -1, hm = -1; const HT = touch ? ['Drag left and right to steer', 'Tap to hop. Tap in the air to flip!'] : ['Arrow keys or A and D to steer', 'Space to hop. Space in the air to flip!'];
function hud() {
  const s = Math.floor(G.score); if (s !== hs) $('sc').textContent = hs = s; if (G.fish !== hf) $('fi').textContent = hf = G.fish; if (G.combo !== hm) { hm = G.combo; $('mult').textContent = hm > 1 ? '×' + hm : ''; if (hm > 1) $('mult').animate([{ transform: 'scale(1.7)' }, { transform: 'scale(1)' }], 200); }
  organHud();
  if (firstRun && !org()) { if (G.dist > 2 && G.dist < 14) hint(HT[0]); else if (G.dist > 60 && G.dist < 100) hint(HT[1]); else if (G.dist > 100) { hint(); firstRun = false; mem.set('seen', 1); } else hint(); }
}
let hk = ''; function organHud() {
  const m = $('meter'); m.firstChild.style.width = (G.rush > 0 ? G.rush / 5.5 : G.meter) * 100 + '%'; m.classList.toggle('hot', G.rush > 0); const o = org(), pw = [G.shield && ['Mucus shield', '#17a8a0'], G.ppi > 0 && ['Pumps off ' + Math.ceil(G.ppi), '#8a45d6'], G.has?.if && ['Intrinsic factor', '#2f7fe0'], G.has?.adh && ['ADH', '#1f7fe0'], G.bile && [o?.fatName || 'Bile', o?.fatName ? '#17a8c8' : '#8a9a10']].filter(Boolean), q = o && chunks.find(c => c.choice && !c.choice.done && P.s < c.S0 + c.choice.s && P.s > c.S0 + c.choice.s - 125), key = JSON.stringify([pw, q ? q.choice.opts : 0, G.cs?.id]); if (key === hk) return; hk = key;
  $('power').replaceChildren(...pw.map(([t, c]) => { const e = document.createElement('span'); e.textContent = t; e.style.background = c; return e; })); const e = $('opts'); e.hidden = !q; if (q) { const c = q.choice; $('ask').textContent = c.type === 'dx' ? (o.ask || "What's the diagnosis?") : `${G.rxcs.dx[0]}: ${(G.rxcs.ask || 'best treatment?').toLowerCase()}`; $('lanes').replaceChildren(...c.opts.map((t, i) => { const b = document.createElement('button'); b.textContent = t; if (/\S{12}/.test(t)) b.className = /\S{15}/.test(t) ? 'xl' : 'long'; b.style.setProperty('--c', LANE[i]); b.onclick = () => steer(i); return b; })); if (c.type === 'dx') { hint(); } }
}
function steer(i) { const q = chunks.find(c => c.choice && !c.choice.done && P.s < c.S0 + c.choice.s); if (q && !$('opts').hidden) { P.auto = { x: q.choice.xs[i], s: q.S0 + q.choice.s }; [...$('lanes').children].forEach((b, j) => b.classList.toggle('on', j === i)); sfx('click'); } }
function lives() { $('lives').innerHTML = [0, 1, 2].map(i => `<i class="${i < G.lives ? '' : 'off'}"></i>`).join(''); }

// ---- screens ----
function start() { initSound(); sfx('click'); srand(1 + Math.floor(Math.random() * 2e9)); G = { score: 0, fish: 0, dist: 0, combo: 0, ct: 0, lives: 3, tricks: 0, smash: 0, air: 0, hops: 0, warps: 0, live: 1, meter: 0, rush: 0, rushes: 0, waves: 0, abs: 0, right: 0, cured: 0, row: 0, shield: 0, ppi: 0, bile: 0, clue: 0, found: 0, has: {}, log: [], intro: startW === 0 }; stage = 0; lap = 0; boost = 0; P.dead = 0; P.v = 22; mode = 'play'; hs = hf = hm = -1; $('menu').hidden = $('over').hidden = true; $('hud').hidden = false; lives(); hk = ''; $('pops').replaceChildren(); $('verdict').className = ''; begin(startW, 'intro'); chart(); if (org()) hint(touch ? 'Drag to steer. Tap to hop. Watch for what looks wrong.' : 'Arrows steer. Space hops. Watch for what looks wrong.'), setTimeout(() => hint(), 4200); }
function over() { mode = 'over'; P.dead = 0; const bk = org() ? 'best-' + WORLDS[wi].id : 'best', old = mem.get(bk, 0), s = Math.floor(G.score), nb = s > old; if (nb) mem.set(bk, s); if (!org()) best = Math.max(best, s); mem.set('fish', bank); $('hud').hidden = true; $('over').hidden = false; $('os').textContent = s; $('ob').textContent = nb ? 'New best!' : `Best: ${old}`; $('ol').innerHTML = [...(org() ? [['Diagnoses', `${G.right} of ${G.log.length}`], ['Treatments', G.cured]] : [['Distance', Math.floor(G.dist) + ' m']]), ['Fish', G.fish], ['Flips', G.tricks], ['Things smashed', G.smash], org() ? ['Nutrients', G.abs] : ['Toilets', G.warps]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); surface('wet', 1, 0); $('verdict').className = ''; $('charts').replaceChildren(...G.log.map(l => { const d = document.createElement('details'), s = document.createElement('summary'), p = document.createElement('p'); s.textContent = `${l.dx ? 'Right' : 'Missed'}: ${l.cs.dx[0]}`; s.className = l.dx ? 'ok' : 'no'; p.textContent = `${l.cs.who}. ${l.cs.clues.join('. ')}. Seen: ${l.cs.seen.toLowerCase()}. ${l.dx ? '' : `You picked ${l.picked}. `}${l.cs.why} ${l.cs.ask || 'Treatment:'} ${l.cs.rx[0]}. ${l.cs.rxWhy}`; d.append(s, p); if (l === G.log[G.log.length - 1]) d.open = true; return d; })); }
function menu() { mode = 'menu'; G = { combo: 0, tricks: 0, has: {}, log: [], waves: 1 }; $('chart').hidden = $('opts').hidden = true; mem.set('fish', bank); P.dead = 0; stage = 0; lap = 0; $('hud').hidden = $('over').hidden = $('paused').hidden = true; $('menu').hidden = false; shop(); begin(startW, 'crash'); }
function pause(on) { if (on && mode === 'play') { mode = 'pause'; $('paused').hidden = false; labels(); quiet(1); } else if (!on && mode === 'pause') { mode = 'play'; $('paused').hidden = true; quiet(0); } }
function labels() { $('mus').textContent = 'Music ' + (SND.music ? 'on' : 'off'); $('snd').textContent = 'Sound ' + (SND.on ? 'on' : 'off'); }
function wear() { saucerM.map = saucerTex(skin); saucerM.needsUpdate = true; edgeM.color.set(SAUCERS.find(s => s.id === skin).edge); }
function shop() {
  { const o = WORLDS[startW].organ, b = mem.get(o ? 'best-' + WORLDS[startW].id : 'best', 0); $('best').textContent = o ? (b ? `Best ${b}. Spot what's wrong, then dive into the right toilet.` : o.pitch || 'Surf a patient from mouth to toilet. Spot what is wrong, then dive into the right diagnosis.') : b ? `Best ${b}. ${bank} fish saved.` : 'Free surf: no medicine, just the ride.'; } $('worlds').innerHTML = [3, 4, 0, 1, 2].filter(i => WORLDS[i]).map(i => [WORLDS[i], i]).map(([w, i]) => `<button data-w="${i}" aria-pressed="${i === startW}">${w.short}</button>${i === 4 ? '<i></i>' : ''}`).join('');
  $('shop').replaceChildren(...SAUCERS.map(s => { const b = document.createElement('button'), ok = bank >= s.cost, c = saucerTex(s.id).image; b.append(c); b.setAttribute('aria-pressed', s.id === skin); b.setAttribute('aria-label', ok ? s.name : `${s.name}, unlocks at ${s.cost} fish`); if (!ok) { b.className = 'lock'; const e = document.createElement('em'); e.textContent = s.cost; b.append(e); } b.onclick = () => { if (!ok) { $('best').textContent = `${s.name} unlocks when you have saved ${s.cost} fish.`; return; } skin = s.id; mem.set('skin', skin); wear(); shop(); sfx('click'); }; return b; }));
}
$('worlds').onclick = e => { const b = e.target.closest('button'); if (b) { startW = +b.dataset.w; mem.set('w', startW); shop(); begin(startW, 'crash'); } };
$('play').onclick = $('again').onclick = start; $('home').onclick = $('quit').onclick = () => { quiet(0); menu(); }; $('pause').onclick = () => pause(true); $('resume').onclick = () => pause(false); $('mus').onclick = () => { toggle('music'); labels(); }; $('snd').onclick = () => { toggle('on'); labels(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });

// ---- controls ----
const KM = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r', ArrowDown: 'd', s: 'd', S: 'd' };
addEventListener('keydown', e => { if (KM[e.key]) { keys[KM[e.key]] = 1; e.preventDefault(); return; } if (e.repeat) return; if (/^[123]$/.test(e.key) && mode === 'play') return steer(e.key - 1); if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) { if (mode === 'play') { e.preventDefault(); hop(); } } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { if (mode === 'menu' || mode === 'over') start(); else if (mode === 'pause') pause(false); } else if (/^(p|escape)$/i.test(e.key)) pause(mode === 'play'); else if (/^m$/i.test(e.key)) { toggle('on'); labels(); } });
addEventListener('keyup', e => { if (KM[e.key]) keys[KM[e.key]] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
let ptr = null; const cvs = $('c');
cvs.addEventListener('pointerdown', e => { if (mode !== 'play') return; if (ptr && e.pointerId !== ptr.id) { hop(); return; } ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), h: [] }; try { cvs.setPointerCapture(e.pointerId); } catch {} });
cvs.addEventListener('pointermove', e => { if (!ptr || e.pointerId !== ptr.id) return; const k = 15 / Math.min(innerWidth, 560); P.tx = clamp(P.tx + (e.clientX - ptr.x) * k, P.x - 6, P.x + 6); ptr.x = e.clientX; const n = performance.now(); ptr.h.push([n, e.clientY]); while (ptr.h.length && n - ptr.h[0][0] > 130) ptr.h.shift(); const dy = e.clientY - ptr.h[0][1]; if (Math.abs(e.clientX - ptr.x0) > 22) P.auto = null; if (dy < -34 && !(ptr.sw > n - 260)) { ptr.sw = n; ptr.h = []; hop(); } });
const pend = e => { if (!ptr || e.pointerId !== ptr.id) return; if (e.type === 'pointerup' && performance.now() - ptr.t < 230 && Math.hypot(e.clientX - ptr.x0, e.clientY - ptr.y0) < 14) hop(); ptr = null; }; cvs.addEventListener('pointerup', pend); cvs.addEventListener('pointercancel', pend);
document.addEventListener('touchmove', e => { if (mode === 'play') e.preventDefault(); }, { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault());

if (!SAUCERS.some(s => s.id === skin && bank >= s.cost)) skin = 'blue'; wear(); menu(); try { ren.compile(scene, cam); } catch {}
requestAnimationFrame(t => { prev = t; frame(t); $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 450); });
window.surferUp = { P, get G() { return G; }, get mode() { return mode; }, set mode(m) { mode = m; }, get chunks() { return chunks; }, tick, pilot, begin, theme, start, hop, crash, WORLDS, ren, get wi() { return wi; }, set stage(v) { stage = v; }, only(i, k) { chunks.forEach(drop); chunks = []; theme(i); queue = [kitchen, toilet, pipe].find(f => f.name === k && i < 3) ? [{ kitchen, toilet, pipe }[k]] : [WORLDS[i].chunks[k], WORLDS[i].chunks[k]]; Object.assign(P, { x: 0, tx: 0, s: 0, y: 0, vy: 0, air: 0, fl: null, dead: 0, gone: 0, ghost: 0, auto: null }); if (WORLDS[i].organ) nextCase(WORLDS[i].organ); trail.length = 0; addFlat(WORLDS[i]); while (grow()); camInit = true; } };
