// The rooms, the little people and the light. Knows nothing about rules; main.js tells it who is where.
import * as T from './three.module.min.js';
export const PALS = {
  rose: { bg: ['#ffc9a3', '#e98f86', '#8d4a6e'], fl: ['#fbe6cf', '#f1d2b6'], wall: '#c4566a', cap: '#ec9a8b', under: '#7a3659', sun: '#ffe2c0', amb: '#d99aa8', i: 1 },
  sea: { bg: ['#d3efdc', '#74bfb6', '#22636f'], fl: ['#f1f6e4', '#dceadb'], wall: '#23807f', cap: '#6cc3b2', under: '#1b5160', sun: '#fff6d8', amb: '#8fc7c4', i: 1 },
  lilac: { bg: ['#fff0cf', '#d9bfe0', '#7d72bd'], fl: ['#fff6e6', '#f2e0dc'], wall: '#7f6cbd', cap: '#b9a8e6', under: '#51438c', sun: '#fff0cf', amb: '#b7a6da', i: 1 },
  under: { bg: ['#2f4c62', '#1a2d40', '#0a101b'], fl: ['#93a7b3', '#8195a3'], wall: '#2f4a60', cap: '#4d6d86', under: '#121e2a', sun: '#a9cbe6', amb: '#5a7690', i: .95 },
  ember: { bg: ['#5a2c4f', '#321a37', '#120b1a'], fl: ['#a78a9f', '#957a90'], wall: '#5a3158', cap: '#8a4f7c', under: '#23122a', sun: '#ffc9b0', amb: '#7d5680', i: .92 },
  dawn: { bg: ['#fff3cf', '#ffc79a', '#ef8d86'], fl: ['#9fc77e', '#8fbb73'], wall: '#d98a6a', cap: '#f3b48c', under: '#7d5a44', sun: '#fff0c8', amb: '#ffc7a8', i: 1.15 },
};
export const SIGN = { a: '#f0a51f', b: '#2f8fd6', c: '#3f9e5b', e: '#e8485c' };
export const COATS = ['#f2b437', '#1c9d93', '#ea5a41', '#6b3fc0'];
const C = s => new T.Color(s), V3 = (x, y, z) => new T.Vector3(x, y, z);
let R, scene, cam, root, sun, hemi, glow, W = 1, H = 1, room = null, actors = [], time = 0, dust, far, pads = { t: 120, b: 190 }, shake = 0, still = false, rew = null, dropY = 0, dropV = 0;
const mats = {}, geo = {};
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); return mats[k] ||= new T.MeshStandardMaterial({ color: c, roughness: .85, ...o }); };

function glyph(kind, bg, fg) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, 128, 128); } x.fillStyle = fg; x.beginPath();
  if (kind === 'a') x.arc(64, 64, 34, 0, 7); else if (kind === 'b') { x.moveTo(64, 26); x.lineTo(103, 94); x.lineTo(25, 94); } else if (kind === 'c') x.rect(34, 34, 60, 60);
  else for (let i = 0; i < 10; i++) { const r = i % 2 ? 19 : 46, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(64 + r * Math.cos(a), 66 + r * Math.sin(a)); }
  x.fill(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const tex = {}; const sign = (k, bg, fg) => tex[k + bg + fg] ||= glyph(k, bg, fg);
function fade() { if (tex.f) return tex.f; const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 4, 128); return tex.f = new T.CanvasTexture(c); }

export function init(canvas) {
  R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping;
  scene = new T.Scene(); cam = new T.OrthographicCamera(-5, 5, 5, -5, -60, 120); hemi = new T.HemisphereLight('#fff', '#888', 1.5); sun = new T.DirectionalLight('#fff', 2.1);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 9, bottom: -9, near: -20, far: 30 });
  scene.add(hemi, sun, sun.target); glow = new T.PointLight('#fff2c8', 0, 6, 1.4); scene.add(glow);
  geo.coat = new T.LatheGeometry([[0, .06], [.24, .06], [.255, .1], [.2, .32], [.12, .47], [0, .49]].map(p => new T.Vector2(...p)), 18);
  geo.ball = new T.SphereGeometry(1, 18, 14); geo.hair = new T.SphereGeometry(1, 18, 10, 0, 7, 0, 1.75); geo.scarf = new T.TorusGeometry(.115, .042, 8, 18); geo.box = new T.BoxGeometry(1, 1, 1); geo.plane = new T.PlaneGeometry(1, 1); geo.disc = new T.CylinderGeometry(.36, .39, .1, 28);
  const p = new Float32Array(150); for (let i = 0; i < 50; i++) { p[i * 3] = (Math.random() - .5) * 16; p[i * 3 + 1] = Math.random() * 7 - 2; p[i * 3 + 2] = (Math.random() - .5) * 16; }
  dust = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(p, 3)), new T.PointsMaterial({ color: '#fff', size: 3, transparent: true, opacity: .45, sizeAttenuation: false, depthWrite: false })); scene.add(dust);
  still = matchMedia('(prefers-reduced-motion:reduce)').matches; resize(); addEventListener('resize', resize); let last = performance.now();
  const loop = n => { requestAnimationFrame(loop); const d = Math.min(.05, (n - last) / 1000); last = n; if (!document.hidden) frame(d); }; requestAnimationFrame(loop);
}
export function setPads(t, b) { pads = { t, b }; fit(); }
function resize() { W = innerWidth; H = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(W, H, false); fit(); }
const YAW = -.13, PITCH = .9;
function fit() {
  if (!room) return; const { w, h } = room, zTop = room.stub ? -1.35 : -.6, b = [];
  cam.position.set(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH)); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); const inv = cam.matrixWorld.clone().invert();
  for (const x of [-.6, w - .4]) for (const z of [zTop, h - .4]) for (const y of [-.5, z < 0 && room.stub ? 1.5 : .8]) b.push(V3(x - room.ox, y, z - room.oz).applyMatrix4(inv));
  const x0 = Math.min(...b.map(v => v.x)), x1 = Math.max(...b.map(v => v.x)), y0 = Math.min(...b.map(v => v.y)), y1 = Math.max(...b.map(v => v.y));
  const aw = W - 28, ah = H - pads.t - pads.b, s = Math.min(aw / (x1 - x0), ah / (y1 - y0), 105), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, py = pads.t + ah / 2;
  cam.left = cx - W / 2 / s; cam.right = cx + W / 2 / s; cam.top = cy + py / s; cam.bottom = cy - (H - py) / s; cam.updateProjectionMatrix();
}
// ---- building a room
function mesher() {
  const P = [], N = [], K = [], c = new T.Color();
  const g = geo.box.toNonIndexed(), gp = g.attributes.position.array, gn = g.attributes.normal.array;
  return { box(x, y, z, sx, sy, sz, col, ry = 0) { c.set(col); const co = Math.cos(ry), si = Math.sin(ry); for (let i = 0; i < gp.length; i += 3) { const a = gp[i] * sx, b = gp[i + 2] * sz; P.push(x + a * co + b * si, y + gp[i + 1] * sy, z - a * si + b * co); N.push(gn[i] * co + gn[i + 2] * si, gn[i + 1], -gn[i] * si + gn[i + 2] * co); K.push(c.r, c.g, c.b); } },
    done() { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); q.setAttribute('color', new T.Float32BufferAttribute(K, 3)); const m = new T.Mesh(q, mats.vc ||= new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 })); m.castShadow = m.receiveShadow = true; return m; } };
}
const mixc = (a, b, t) => '#' + C(a).lerp(C(b), t).getHexString();
export function build(g, palName, o = {}) {
  if (root) { scene.remove(root); root.traverse(m => { if (m.geometry && !Object.values(geo).includes(m.geometry)) m.geometry.dispose(); }); }
  for (const a of actors) a.g.parent?.remove(a.g); actors = []; rew = null; dropY = 0; dropV = 0;
  const p = PALS[palName]; root = new T.Group(); scene.add(root);
  document.documentElement.style.setProperty('--sky', `linear-gradient(${p.bg[0]},${p.bg[1]} 45%,${p.bg[2]})`); document.documentElement.dataset.pal = palName;
  hemi.color.set('#fff').lerp(C(p.sun), .5); hemi.groundColor.set(p.amb); hemi.intensity = 1.75 * p.i; sun.color.set(p.sun); sun.intensity = 1.9 * p.i;
  const ex = g.exit < 0 ? null : [g.exit % g.w, g.exit / g.w | 0], stub = ex && !o.noStub;
  room = { g, w: g.w, h: g.h, ox: (g.w - 1) / 2, oz: (g.h - 1) / 2, stub: !!stub, doors: [], plates: [], crumbs: {}, marks: [], exit: null, phone: null };
  sun.position.set(-4, 9, 5); let sd = 7 + g.w * 31 + g.h * 17 + (o.seed || 0) * 101; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const M = mesher(), at = (x, y) => g.cell[y * g.w + x]?.k, solid = (x, y) => x < 0 || y < 0 || x >= g.w || y >= g.h || ['wall', 'void'].includes(at(x, y)), X = x => x - room.ox, Z = y => y - room.oz;
  const slab = (x, z, c, k) => { M.box(x, -.12, z, .97, .24, .97, c); M.box(x, -.34, z, .9, .2, .9, mixc(p.under, c, .28)); const d = .5 + rnd() * 1.1; M.box(x, -.44 - d / 2, z, .84 - rnd() * .2, d, .84 - rnd() * .2, p.under); if (rnd() < .35) M.box(x + (rnd() - .5) * .3, -.44 - d - .2, z, .34, .5, .34, mixc(p.under, '#000000', .18)); };
  g.cell.forEach((t, i) => {
    const x = i % g.w, y = i / g.w | 0, wx = X(x), wz = Z(y), fl = p.fl[(x + y) & 1]; if (t.k === 'void') return;
    if (t.k === 'crumble') {
      const q = new T.Group(); for (let k = 0; k < 4; k++) { const b = new T.Mesh(geo.box, mat(mixc(p.cap, '#8a5a35', .7 + .08 * (k % 2)))); b.scale.set(.2, .09, .92); b.position.set(-.345 + k * .23, -.05, (k % 2 - .5) * .05); b.rotation.y = (rnd() - .5) * .09; b.castShadow = b.receiveShadow = true; q.add(b); }
      for (const s of [-.3, .3]) { const b = new T.Mesh(geo.box, mat(mixc(p.under, '#5a3a22', .5))); b.scale.set(.94, .07, .08); b.position.set(0, -.12, s); q.add(b); } q.position.set(wx, 0, wz); root.add(q); room.crumbs[i] = { q, v: 0, gone: false, wx, wz }; return;
    }
    slab(wx, wz, fl);
    if (t.k === 'wall') {
      M.box(wx, .2, wz, .97, .4, .97, p.wall); M.box(wx, .43, wz, .99, .07, .99, p.cap); const r = rnd();
      if (r < .16) { for (let k = 0, h = .47; k < 3; k++) { const q = .06 + rnd() * .05; M.box(wx + (rnd() - .5) * .08, h + q / 2, wz, .42 - rnd() * .1, q, .3, ['#f4e6cf', '#e2794f', '#3f8f8a', '#f0b441', '#7a5ea8'][rnd() * 5 | 0], rnd()); h += q; } }
      else if (r < .3) { M.box(wx, .56, wz, .22, .18, .22, '#d9764f'); for (let k = 0; k < 7; k++) M.box(wx + (rnd() - .5) * .28, .73 + rnd() * .22, wz + (rnd() - .5) * .28, .15, .15, .15, ['#4f9a63', '#6fb573', '#3c8157'][k % 3], rnd() * 3); }
      else if (r < .4) { M.box(wx, .5, wz, .22, .05, .22, '#6b4a3a'); M.box(wx, .64, wz, .05, .26, .05, '#6b4a3a'); const l = new T.Mesh(geo.disc, mat('#fff1c4', { emissive: '#ffcf70', emissiveIntensity: .8 })); l.scale.set(.55, 1.9, .55); l.position.set(wx, .82, wz); root.add(l); }
      else if (r < .5) { M.box(wx, .65, wz + .1, .46, .36, .05, '#f7e9d2', .2); M.box(wx + .005, .65, wz + .13, .34, .25, .02, mixc(p.wall, p.bg[0], .6), .2); }
      if (!solid(x, y + 1) && rnd() < .45) { M.box(wx, .22, wz + .49, .34, .24, .03, '#f7e9d2'); M.box(wx, .22, wz + .506, .25, .16, .01, rnd() < .5 ? '#ffd98a' : mixc(p.bg[0], p.wall, .4)); }
    }
    if (t.k === 'gate') exitDoor(wx, wz + .3, g, p, M, [x, y], { back: 0 });
    if (t.k === 'plate') {
      const base = new T.Mesh(geo.disc, mat(mixc(SIGN[t.c], '#ffffff', .72))); base.scale.set(1.13, .5, 1.13); base.position.set(wx, .012, wz); base.receiveShadow = true;
      const top = new T.Mesh(geo.disc, new T.MeshStandardMaterial({ color: SIGN[t.c], emissive: SIGN[t.c], emissiveIntensity: 0, roughness: .6 })); top.position.set(wx, .06, wz); top.castShadow = top.receiveShadow = true;
      const s = new T.Mesh(geo.plane, new T.MeshBasicMaterial({ map: sign(t.c, '', '#ffffff'), transparent: true, depthWrite: false })); s.scale.set(.62, .62, 1); s.rotation.x = -Math.PI / 2; s.position.y = .056; top.add(s); root.add(base, top); room.plates.push({ i, c: t.c, top, on: 0, was: false });
    }
    if (t.k === 'door') {
      const across = solid(x - 1, y) || solid(x + 1, y) || at(x - 1, y) === 'door' || at(x + 1, y) === 'door', q = new T.Group(); if (!across || (!(solid(x - 1, y) && solid(x + 1, y)) && solid(x, y - 1) && solid(x, y + 1))) q.rotation.y = Math.PI / 2;
      const post = mat(mixc(p.wall, '#ffffff', .2)); for (const s of [-.44, .44]) { const b = new T.Mesh(geo.box, post); b.scale.set(.12, .68, .36); b.position.set(s, .34, 0); b.castShadow = true; q.add(b); }
      const leaf = new T.Group(), f = mat(SIGN[t.c]), b = new T.Mesh(geo.box, f); b.scale.set(.78, .56, .3); b.position.y = .28; b.castShadow = true; leaf.add(b);
      for (const s of [1, -1]) { const m = new T.Mesh(geo.plane, new T.MeshBasicMaterial({ map: sign(t.c, '', '#ffffff'), transparent: true })); m.scale.set(.52, .52, 1); m.position.set(0, .28, .155 * s); if (s < 0) m.rotation.y = Math.PI; leaf.add(m); }
      const tp = new T.Mesh(geo.plane, new T.MeshBasicMaterial({ map: sign(t.c, '', '#ffffff'), transparent: true })); tp.rotation.x = -Math.PI / 2; tp.rotation.z = -q.rotation.y; tp.scale.set(.38, .38, 1); tp.position.y = .565; leaf.add(tp);
      q.add(leaf); q.position.set(wx, 0, wz);
      const pl = new T.Mesh(geo.plane, new T.MeshBasicMaterial({ map: sign(t.c, '', SIGN[t.c]), transparent: true, opacity: .55, depthWrite: false })); pl.rotation.x = -Math.PI / 2; pl.scale.set(.5, .5, 1); pl.position.set(wx, .012, wz); root.add(pl, q); room.doors.push({ i, c: t.c, leaf, on: 0, open: false, pips: pipRow(q, t.c, g, .78) });
    }
    if (t.k === 'mark' || t.k === 'dawn') { const m = new T.Mesh(geo.plane, new T.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: .9, depthWrite: false, map: ringTex() })); m.rotation.x = -Math.PI / 2; m.scale.set(.9, .9, 1); m.position.set(wx, .015, wz); const beam = new T.Mesh(new T.CylinderGeometry(.33, .4, 1.5, 24, 1, true), new T.MeshBasicMaterial({ color: '#ffe3a0', transparent: true, opacity: .2, alphaMap: fade(), side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); beam.rotation.x = Math.PI; beam.position.set(wx, .75, wz); beam.scale.y = -1; root.add(m, beam); room.marks.push({ i, m, beam }); }
    if (t.k === 'phone') { M.box(wx, .2, wz - .12, .44, .4, .36, '#6a4636'); M.box(wx, .42, wz - .12, .52, .05, .44, '#8a5e47'); const q = new T.Group(), red = mat('#e2382f', { roughness: .35 }); const b = new T.Mesh(geo.box, red); b.scale.set(.3, .12, .24); b.position.y = .06; const d = new T.Mesh(geo.disc, mat('#fff3e0')); d.scale.set(.24, .4, .24); d.position.set(0, .13, .02); const h = new T.Mesh(geo.box, red); h.scale.set(.4, .06, .08); h.position.set(0, .2, -.06); for (const s of [-.17, .17]) { const e = new T.Mesh(geo.ball, red); e.scale.set(.06, .06, .07); e.position.set(s, .17, -.05); q.add(e); } q.add(b, d, h); q.traverse(m => m.castShadow = true); q.position.set(wx, .45, wz - .12); root.add(q); room.phone = q; }
  });
  if (ex) exitDoor(X(ex[0]), Z(ex[1]), g, p, M, ex, o);
  if (o.dawn) dawn(M, X, Z, g, rnd);
  root.add(M.done());
  if (far) scene.remove(far); far = new T.Group(); const FM = mesher(); for (let k = 0; k < 16; k++) { const a = rnd() * 7, r = 7 + rnd() * 9, x = Math.cos(a) * r, z = Math.sin(a) * r - 3, y = -7 - rnd() * 9, c = mixc(p.bg[1], p.bg[2], .3 + rnd() * .5), s = .8 + rnd() * 1.7; FM.box(x, y, z, s, .3, s, c); FM.box(x, y - .6, z, s * .7, 1, s * .7, mixc(c, p.bg[2], .5)); if (rnd() < .6) { FM.box(x, y + .5, z - s * .3, .4, .8, .1, mixc(c, '#ffffff', .25)); FM.box(x, y + .45, z - s * .3 + .06, .25, .6, .02, '#fff0b8'); } } const fm = FM.done(); fm.castShadow = fm.receiveShadow = false; far.add(fm); scene.add(far);
  dust.material.opacity = palName === 'under' || palName === 'ember' ? .3 : .5; fit();
}
function ringTex() { if (tex.r) return tex.r; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.arc(64, 64, 50, 0, 7); x.stroke(); x.globalAlpha = .35; x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 40, 0, 7); x.fill(); return tex.r = new T.CanvasTexture(c); }
function pipRow(q, c, g, y) { const n = g.plates.filter(p => p.c === c).length, r = []; if (n < 2) return r; for (let k = 0; k < n; k++) { const m = new T.Mesh(geo.ball, new T.MeshStandardMaterial({ color: '#fff', emissive: SIGN[c], emissiveIntensity: 0 })); m.scale.setScalar(.07); m.position.set((k - (n - 1) / 2) * .22, y, 0); q.add(m); r.push(m); } return r; }
function exitDoor(wx, wz, g, p, M, ex, o) {
  const q = new T.Group(); q.position.set(wx, 0, wz - .3); const cream = mat('#fff3dd'), back = o.back;
  for (const s of [-.45, .45]) { const b = new T.Mesh(geo.box, cream); b.scale.set(.13, 1.4, .2); b.position.set(s, .7, 0); b.castShadow = true; q.add(b); }
  const l = new T.Mesh(geo.box, cream); l.scale.set(1.12, .15, .26); l.position.y = 1.45; l.castShadow = true; q.add(l);
  const badge = new T.Mesh(geo.disc, mat(SIGN.e)); badge.rotation.x = Math.PI / 2; badge.scale.set(.42, 1, .42); badge.position.set(0, 1.62, .02); const st = new T.Mesh(geo.plane, new T.MeshBasicMaterial({ map: sign('e', '', '#ffffff'), transparent: true })); st.scale.set(.27, .27, 1); st.position.set(0, 1.62, .08); if (g.plates.some(k => k.c === 'e')) q.add(badge, st);
  const hinge = new T.Group(); hinge.position.set(-.385, 0, 0); const leaf = new T.Mesh(geo.box, mat(SIGN.e)); leaf.scale.set(.77, 1.36, .08); leaf.position.set(.385, .68, 0); leaf.castShadow = true; hinge.add(leaf);
  for (const y of [.36, .98]) { const k = new T.Mesh(geo.box, mat(mixc(SIGN.e, '#ffffff', .22))); k.scale.set(.52, .44, .1); k.position.set(.385, y, 0); hinge.add(k); } const kn = new T.Mesh(geo.ball, mat('#ffd76a', { roughness: .3 })); kn.scale.setScalar(.045); kn.position.set(.68, .66, .07); hinge.add(kn); q.add(hinge);
  const light = new T.Mesh(geo.plane, new T.MeshBasicMaterial({ color: '#fffbe6', transparent: true, opacity: 0, depthWrite: false })); light.scale.set(.78, 1.36, 1); light.position.set(0, .69, -.05); if (!back) q.add(light);
  const spill = new T.Mesh(geo.plane, new T.MeshBasicMaterial({ color: '#fff1b8', transparent: true, opacity: 0, alphaMap: fade(), depthWrite: false, blending: T.AdditiveBlending })); spill.rotation.x = -Math.PI / 2; spill.scale.set(.95, 2.4, 1); spill.position.set(wx, .02, wz + (back ? -1.5 : .85)); root.add(spill, q);
  if (room.stub) { // The landing outside, and the thing nobody looks at.
    const side = ex[0] >= g.w - 1 ? -1 : 1, c = mixc(p.fl[0], '#ffffff', .15); for (const s of [0, side]) { M.box(wx + s, -.12, wz - 1, .97, .24, .97, c); M.box(wx + s, -.6, wz - 1, .8, .8, .8, p.under); }
    const d = new T.Mesh(geo.disc, mat(mixc(SIGN.e, p.fl[0], .72))); d.position.set(wx + side, .04, wz - 1); const s = new T.Mesh(geo.plane, new T.MeshBasicMaterial({ map: sign('e', '', '#ffffff'), transparent: true, opacity: .5, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.scale.set(.6, .6, 1); s.position.set(wx + side, .1, wz - 1); root.add(d, s);
  }
  room.exit = { i: g.exit, hinge, light, spill, on: 0, open: false, pips: pipRow(q, 'e', g, 1.86), wx, wz };
}
function dawn(M, X, Z, g, rnd) {
  for (let k = 0; k < 90; k++) { const x = rnd() * (g.w + 5) - 3, y = rnd() * (g.h + 3) - 1.5, on = g.cell[Math.round(y) * g.w + Math.round(x)]; if (!on || on.k === 'void' || Math.round(x) < 0 || Math.round(x) >= g.w) continue; M.box(X(x), .06, Z(y), .03, .12 + rnd() * .1, .03, ['#7fae62', '#b6d58c', '#6a9c55'][k % 3]); if (rnd() < .3) M.box(X(x), .17, Z(y), .07, .05, .07, ['#ffffff', '#ffd86b', '#f58fa0'][k % 3]); }
}
// ---- people
export function addSelf(o) {
  const g = new T.Group(), body = new T.Group(), ghost = o.ghost, col = ghost ? mixc(o.color, '#ffffff', .55) : o.color, op = {}, M = (q, c, s, p, r = .8) => { const m = new T.Mesh(q, mat(ghost ? mixc(c, '#fff3ea', c === col ? 0 : .28) : c, { roughness: r })); m.scale.set(...s); m.position.set(...p); m.castShadow = true; body.add(m); return m; };
  const skin = ['#f3c9a5', '#f3c9a5', '#f3c9a5', '#f3c9a5'][0], hair = '#4a2c2a'; M(geo.coat, col, [1, 1, 1], [0, 0, 0]); M(geo.ball, skin, [.155, .15, .15], [0, .6, 0]); M(geo.hair, hair, [.175, .175, .172], [0, .625, -.022]); M(geo.ball, hair, [.07, .07, .07], [0, .8, -.05]);
  for (const s of [-1, 1]) { M(geo.ball, '#2a1a1c', [.019, .027, .014], [s * .055, .6, .143]); }
  const feet = [-1, 1].map(s => M(geo.ball, '#4a2f36', [.062, .05, .085], [s * .085, .045, .02])), sc = M(geo.scarf, o.scarf || '#fff4e2', [1, 1, 1], [0, .475, 0]); sc.rotation.x = Math.PI / 2; const tail = M(geo.box, o.scarf || '#fff4e2', [.075, .24, .035], [.06, .37, -.15]); tail.rotation.x = .35;
  g.add(body); g.scale.setScalar(0); scene.add(g);
  const a = { g, body, feet, tail, size: o.size || 1, s: 0, cell: 0, x: 0, z: 0, tx: 0, tz: 0, fx: 0, fz: 0, t: 1, dur: .13, ry: 0, tr: 0, kn: 0, kd: [0, 0], vis: true, off: [0, 0], idx: actors.length, phase: Math.random() * 6 }; actors.push(a); return a;
}
export function clearSelves() { for (const a of actors) scene.remove(a.g); actors = []; }
const xy = i => [i % room.w - room.ox, (i / room.w | 0) - room.oz];
export function place(a, i, face) { const [x, z] = xy(i); a.cell = i; a.x = a.fx = a.tx = x; a.z = a.fz = a.tz = z; a.t = 1; if (face !== undefined) a.tr = a.ry = face; }
export function move(a, i, dur = .13) { const [x, z] = xy(i); if (i !== a.cell) a.tr = Math.atan2(x - a.tx, z - a.tz); a.fx = a.x; a.fz = a.z; a.tx = x; a.tz = z; a.cell = i; a.t = 0; a.dur = dur; a.hop = 1; }
const FACE = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
export function bump(a, d) { const f = FACE[d]; if (!f) return; a.kd = f; a.kn = 1; a.tr = Math.atan2(f[0], f[1]); }
export function face(a, d) { a.tr = Math.atan2(...FACE[d]); }
export function hide(a, v = true) { a.vis = !v; }
export function leave(a) { a.fx = a.x; a.fz = a.z; a.tz -= .75; a.t = 0; a.dur = .32; a.hop = 1; a.tr = Math.PI; setTimeout(() => a.vis = false, 230); }
export function spread(all) { // selves sharing a tile stand a little apart
  const by = {}; actors.forEach(a => { (by[a.cell] ||= []).push(a); }); for (const k in by) by[k].forEach((a, j) => { const n = by[k].length; a.off = n < 2 || all ? [0, 0] : [(j - (n - 1) / 2) * .3, (j % 2 ? -.1 : .1)]; });
}
export function setWorld(openFn, held, broken) { // returns what changed, so main can make the sounds
  const ch = { open: 0, shut: 0, press: 0, crack: 0 };
  for (const d of [...room.doors, ...(room.exit ? [room.exit] : [])]) { const v = openFn(d.c || 'e'); if (v !== d.open) ch[v ? 'open' : 'shut']++; d.open = v; d.pips.forEach((m, k) => m.material.emissiveIntensity = k < room.plates.filter(p => p.c === (d.c || 'e') && held(p.i)).length ? 1.6 : 0); }
  for (const p of room.plates) { const v = held(p.i); if (v && !p.was) ch.press++; p.was = v; }
  for (const i in room.crumbs) { const c = room.crumbs[i], v = broken.has(+i); if (v && !c.gone) { ch.crack++; c.v = 0; } if (!v && c.gone) { c.q.position.set(c.wx, 0, c.wz); c.q.rotation.set(0, 0, 0); c.q.visible = true; } c.gone = v; } return ch;
}
export const pop = a => { a.s = 0; };
export function rewind(path, dur, done) { rew = { path, dur, t: 0, done }; }
export function fallAway(done) { dropV = .01; setTimeout(done, 1500); }
export function rumble(v = 1) { if (!still) shake = v; }
let ringing = false; export const setRing = v => ringing = v;
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
function frame(d) {
  if (!room) return; time += d; const k = 1 - Math.exp(-d * 14);
  if (rew) {
    rew.t += d; const n = rew.path.length - 1, f = n * (1 - ease(Math.min(1, rew.t / rew.dur))), i = Math.min(n, Math.ceil(f)), j = Math.max(0, i - 1), q = f - j;
    actors.forEach((a, m) => { const A = rew.path[j][m], B = rew.path[i][m]; if (A === undefined || B === undefined) return; const [ax, az] = xy(A), [bx, bz] = xy(B); a.x = ax + (bx - ax) * q; a.z = az + (bz - az) * q; a.tx = a.x; a.tz = a.z; a.t = 1; }); rew.on?.(i); if (rew.t >= rew.dur) { const f = rew.done; rew = null; f(); }
  }
  for (const a of actors) {
    a.s += ((a.vis ? a.size : 0) - a.s) * (a.vis ? k * .8 : k); a.t = Math.min(1, a.t + d / a.dur); const e = ease(a.t), hop = a.hop && a.t < 1 ? Math.sin(a.t * Math.PI) * .13 : 0; if (a.t < 1) { a.x = a.fx + (a.tx - a.fx) * e; a.z = a.fz + (a.tz - a.fz) * e; } else if (!rew) { a.x = a.tx; a.z = a.tz; }
    a.kn = Math.max(0, a.kn - d * 6.5); const b = Math.sin(a.kn * Math.PI) * .19; let dr = a.tr - a.ry; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); a.ry += dr * Math.min(1, d * 18); a.ox = (a.ox || 0) + (a.off[0] - (a.ox || 0)) * k; a.oz = (a.oz || 0) + (a.off[1] - (a.oz || 0)) * k;
    let y = hop; const on = room.plates.find(p => p.i === a.cell && a.t > .5); if (on) y += .1 - .05 * on.on; else if (room.crumbs[a.cell]) y += .0;
    a.g.position.set(a.x + a.ox + a.kd[0] * b, y + dropY, a.z + a.oz + a.kd[1] * b); a.g.rotation.y = a.ry; a.g.scale.setScalar(Math.max(.0001, a.s)); a.g.visible = a.s > .02;
    const br = Math.sin(time * 2.2 + a.phase) * .012; a.body.scale.set(1 - br - hop * .35, 1 + br * 1.4 + hop * .7, 1 - br - hop * .35); a.body.rotation.x = a.t < 1 ? .16 : a.kn * .2; const w = a.t < 1 ? Math.sin(a.t * Math.PI) * .1 : 0; a.feet[0].position.z = .02 + w; a.feet[1].position.z = .02 - w; a.tail.rotation.x = .3 + hop * 6 + br * 6;
  }
  for (const o of room.doors) { o.on += ((o.open || actors.some(a => a.cell === o.i && a.vis) ? 1 : 0) - o.on) * k; o.leaf.position.y = -.69 * o.on; o.leaf.visible = o.on < .97; }
  for (const p of room.plates) { p.on += ((p.was ? 1 : 0) - p.on) * k; p.top.position.y = .06 - .05 * p.on; p.top.material.emissiveIntensity = p.on * (.45 + .12 * Math.sin(time * 4)); }
  if (room.exit) { const e = room.exit; e.on += ((e.open ? 1 : 0) - e.on) * k * .7; e.hinge.rotation.y = e.on * 1.75; e.light.material.opacity = e.on * .97; e.spill.material.opacity = e.on * .55; glow.position.set(e.wx, .9, e.wz + .3); glow.intensity = e.on * 7; } else glow.intensity = 0;
  for (const i in room.crumbs) { const c = room.crumbs[i]; if (c.gone) { c.v += d * 14; c.q.position.y -= c.v * d; c.q.rotation.z += d * .8; c.q.visible = c.q.position.y > -7; } }
  for (const m of room.marks) { const on = actors.some(a => a.cell === m.i); m.beam.material.opacity += ((on ? .62 : .2 + .05 * Math.sin(time * 2)) - m.beam.material.opacity) * k; m.m.scale.setScalar(.9 + (on ? .08 : 0)); }
  if (room.phone) { const r = ringing && Math.sin(time * 2.2) > 0 ? Math.sin(time * 70) * .06 : 0; room.phone.rotation.z = r; }
  if (dropV) { dropV += d * 9; dropY -= dropV * d; root.position.y = dropY; } else root.position.y = 0;
  shake = Math.max(0, shake - d * 2.4); root.position.x = Math.sin(time * 90) * .035 * shake; const dp = dust.geometry.attributes.position; if (!still) for (let i = 0; i < dp.count; i++) { let y = dp.getY(i) + d * .16; if (y > 5) y = -2; dp.setY(i, y); } dp.needsUpdate = true; far.position.y = still ? 0 : Math.sin(time * .22) * .35; R.render(scene, cam);
}
export const info = () => ({ calls: R.info.render.calls, tris: R.info.render.triangles });
