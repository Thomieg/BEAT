// Chunk builder: collects triangles per material, plus the solids, pads and fish the player touches.
// Course coordinates: x = right, y = up, s = metres forward (three.js z = -s).
import * as THREE from './three.module.min.js';
import { SCALE, R, rr, pick } from './tex.js';

export const U = { bend: { value: new THREE.Vector2() }, p00: { value: 1 }, wave: { value: new THREE.Vector4(-999, 0, 5, 0) }, pl: { value: new THREE.Vector3() }, refl: { value: null }, reflM: { value: new THREE.Matrix4() }, reflOn: { value: 1 }, time: { value: 0 } };
export const M = {};
// Everything bends sideways with distance, so a straight course looks like it curves.
THREE.ShaderChunk.common += '\nuniform vec2 uBend;\n';
THREE.ShaderChunk.project_vertex += '\nif(projectionMatrix[2][3]==-1.){mvPosition.xy+=uBend*min(mvPosition.z*mvPosition.z,6e4);gl_Position=projectionMatrix*mvPosition;}\n';
const bend = sh => { sh.uniforms.uBend = U.bend; };
THREE.Material.prototype.onBeforeCompile = bend;
const LIFT = 'float wz=-(modelMatrix*vec4(transformed,1.)).z;transformed+=objectNormal*uWave.y*exp(-pow((wz-uWave.x)/uWave.z,2.));';
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const col = C;

// floors that mirror the world: [amount, ripple]
const WET = { metal: [.6, .008], ice: [.42, .006], water: [.5, .03], wood: [.16, .004], tile: [.2, .004] };
export function makeMaterials(T) {
  for (const k in T) {
    const m = new THREE.MeshLambertMaterial({ map: T[k], vertexColors: true, side: k === 'concrete' || k === 'barnin' || k === 'white' || k === 'muc' ? THREE.DoubleSide : THREE.FrontSide });
    m.color.setScalar({ rock: 2.1, darkwood: 2.3, castle: 1.8, stone: 1.4, brick: 1.4, barnin: 2.4, facade: 1.25, roof: 1.2, hay: 1.4, barn: 1.25 }[k] || 1);
    if (WET[k]) {
      const [amt, rip] = WET[k];
      m.customProgramCacheKey = () => 'wet' + k;
      m.onBeforeCompile = sh => {
        bend(sh); sh.uniforms.uP00 = U.p00; sh.uniforms.uRefl = U.refl; sh.uniforms.uReflM = U.reflM; sh.uniforms.uReflOn = U.reflOn; sh.uniforms.uTime = U.time;
        sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
        sh.fragmentShader = 'varying vec3 vWP;uniform float uP00;uniform sampler2D uRefl;uniform mat4 uReflM;uniform float uReflOn,uTime;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
          vec3 vd=normalize(cameraPosition-vWP);
          float pud=${k === 'metal' ? 'smoothstep(-.5,.7,sin(vWP.x*.31+sin(vWP.z*.17)*2.)*.6+sin(vWP.z*.23+vWP.x*.11)*.5)' : '1.'};
          float fr=pow(1.-clamp(vd.y,0.,1.),${k === 'metal' ? '1.6' : '2.2'});
          vec2 wob=vec2(sin(vWP.x*2.7+vWP.z*1.3${k === 'water' ? '+uTime*2.2' : ''})+sin(vWP.z*4.1${k === 'water' ? '-uTime*3.' : ''}),cos(vWP.z*3.3+vWP.x*1.9${k === 'water' ? '+uTime*1.7' : ''}))*${rip.toFixed(3)}*min(1.,7./distance(cameraPosition,vWP));
          vec4 rp=uReflM*vec4(vWP,1.);
          rp.x+=uBend.x*min(rp.w*rp.w,6e4)*uP00*.5;
          vec3 rc=texture2D(uRefl,rp.xy/rp.w+wob).rgb;
          float ra=clamp(${amt.toFixed(2)}*(.35+.9*fr)*(.45+.75*pud),0.,.85)*uReflOn;
          outgoingLight=mix(outgoingLight,rc,ra);
          ${k === 'water' ? `float f1=abs(sin(vWP.x*.9+sin(vWP.z*.7+uTime)*1.4)+sin(vWP.z*1.1-uTime*.8+sin(vWP.x*.6)*1.7));outgoingLight+=smoothstep(.07,.0,f1)*.22;` : ''}
          #include <opaque_fragment>`);
      };
    }
    M[k] = m;
  }
  M.pad = new THREE.MeshLambertMaterial({ map: T.pad, vertexColors: true });
  M.pad.onBeforeCompile = sh => {
    bend(sh);
    sh.uniforms.uTime = U.time;
    sh.fragmentShader = 'uniform float uTime;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      vec2 q=vMapUv; float e=q.y*3.+abs(q.x-.5)*1.3-.15; float id=floor(e); float band=step(.42,fract(e))*step(.1,q.x)*step(q.x,.9)*step(0.,e)*step(e,3.);
      float hot=step(.5,1.-abs(mod(uTime*5.,3.)-id-.5));
      outgoingLight=mix(outgoingLight*1.1+vec3(.16,.09,0.),mix(vec3(.05,.04,.045),vec3(1.6,1.25,.35),hot),band);
      #include <opaque_fragment>`);
  };
  M.acid = new THREE.ShaderMaterial({
    uniforms: { uTime: U.time, uBend: U.bend, tint: { value: new THREE.Vector3(1, 1, 1) } }, vertexShader: 'uniform vec2 uBend;varying vec3 w;varying float z;void main(){w=(modelMatrix*vec4(position,1.)).xyz;vec4 m=viewMatrix*vec4(w,1.);z=m.z;m.xy+=uBend*min(m.z*m.z,6e4);gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform float uTime;uniform vec3 tint;varying vec3 w;varying float z;void main(){vec2 p=w.xz*.35;float t=uTime*.7;p+=vec2(sin(p.y*1.3+t),cos(p.x*1.1-t))*.7;float n=sin(p.x*1.7+t)+sin(p.y*2.1-t*1.2)+sin((p.x+p.y)*1.3+t*.6);float b=smoothstep(1.4,2.2,n);vec3 c=mix(vec3(.02,.55,.03),vec3(.12,1.,.05),smoothstep(-2.,1.6,n));gl_FragColor=vec4(mix((c+b*vec3(.5,.35,.2))*tint,vec3(.30,.09,.12),tint.x>1.01||tint.z>1.01?smoothstep(60.,190.,-z):0.),1.);}` });
  M.lampg = new THREE.MeshBasicMaterial({ color: '#4dff8a' }); M.lampb = new THREE.MeshBasicMaterial({ color: '#58c8ff' });
  // the wet lining: glossy, rises with each wave
  M.muc.onBeforeCompile = sh => {
    bend(sh); sh.uniforms.uWave = U.wave; sh.vertexShader = 'uniform vec4 uWave;varying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + LIFT + 'vWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = 'varying vec3 vWP;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `vec3 vd=normalize(cameraPosition-vWP);vec3 gn=normalize(cross(dFdx(vWP),dFdy(vWP)));if(dot(gn,vd)<0.)gn=-gn;
      gn=normalize(gn+.13*vec3(sin(vWP.x*3.1+vWP.z*1.7),0.,cos(vWP.z*2.9+vWP.x*2.3)));float sp=pow(max(dot(gn,normalize(vd+vec3(.15,.95,.35))),0.),46.);float rm=pow(1.-max(dot(gn,vd),0.),3.);
      outgoingLight+=sp*.5*vec3(1.,.93,.9)+rm*.16*vec3(1.,.45,.5);
      #include <opaque_fragment>`);
  };
  // villi: sway, and part around the saucer
  M.villi = new THREE.MeshLambertMaterial({ vertexColors: true });
  M.villi.onBeforeCompile = sh => {
    bend(sh); sh.uniforms.uWave = U.wave; sh.uniforms.uTime = U.time; sh.uniforms.uPl = U.pl; sh.vertexShader = 'uniform vec4 uWave;uniform float uTime;uniform vec3 uPl;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 vw=(modelMatrix*vec4(transformed,1.)).xyz;float sw=uv.y*uv.y;vec3 dp=vw-uPl;float dl=length(dp);transformed+=sw*(vec3(sin(uTime*2.+vw.z*.5+vw.x),cos(uTime*1.8+vw.z*.6),cos(uTime*1.6+vw.y*.7))*.2+dp/max(dl,.3)*smoothstep(3.4,.4,dl)*1.2);transformed+=objectNormal*uWave.y*exp(-pow((-vw.z-uWave.x)/uWave.z,2.));`);
  };
  M.glass = new THREE.MeshBasicMaterial({ color: 0xcfeaf5, transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide });
  M.lamp = new THREE.MeshBasicMaterial({ color: 0xfff6dc });
}

// ---- prefabs: small models merged into the chunk ----
class Bag { // triangles per material
  constructor() { this.b = {}; }
  get(m) { return this.b[m] || (this.b[m] = { p: [], n: [], u: [], c: [] }); }
  tri(m, a, b, c, ua, ub, uc, ca, cb, cc, n) {
    const o = this.get(m);
    if (!n) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l); }
    o.p.push(...a, ...b, ...c); o.n.push(...n, ...n, ...n); o.u.push(...ua, ...ub, ...uc); o.c.push(...ca, ...cb, ...cc);
  }
  quad(m, a, b, c, d, ua, ub, uc, ud, ca, cb = ca, cc = ca, cd = ca, n) { this.tri(m, a, b, c, ua, ub, uc, ca, cb, cc, n); this.tri(m, a, c, d, ua, uc, ud, ca, cc, cd, n); }
  geo(m, g, tint = '#fff', { pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1], uv = 1, shade } = {}) {
    g = g.index ? g.toNonIndexed() : g; const mt = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scl));
    const nm = new THREE.Matrix3().getNormalMatrix(mt), P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, o = this.get(m), v = new THREE.Vector3(), t = C(tint);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); const ny = v.y; o.n.push(v.x, v.y, v.z);
      v.fromBufferAttribute(P, i).applyMatrix4(mt); o.p.push(v.x, v.y, v.z); o.u.push(T ? T.getX(i) * uv : 0, T ? T.getY(i) * uv : 0);
      const k = shade ? shade(v, ny) : 1; o.c.push(t[0] * k, t[1] * k, t[2] * k);
    }
    return this;
  }
  add(src, x, y, z, ry = 0, s = 1, tint) {
    const co = Math.cos(ry), si = Math.sin(ry), t = tint ? C(tint) : [1, 1, 1];
    for (const m in src.b) {
      const q = src.b[m], o = this.get(m);
      for (let i = 0; i < q.p.length; i += 3) { const a = q.p[i] * s, c = q.p[i + 2] * s, e = q.n[i], f = q.n[i + 2]; o.p.push(a * co + c * si + x, q.p[i + 1] * s + y, -a * si + c * co + z); o.n.push(e * co + f * si, q.n[i + 1], -e * si + f * co); o.c.push(q.c[i] * t[0], q.c[i + 1] * t[1], q.c[i + 2] * t[2]); }
      for (let i = 0; i < q.u.length; i++) o.u.push(q.u[i]);
    }
  }
  meshes(shadow = true) {
    return Object.entries(this.b).map(([m, o]) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
      const e = new THREE.Mesh(g, M[m]); e.castShadow = shadow && !WET[m] && m !== 'acid' && m !== 'snow0'; e.receiveShadow = true; e.userData.wet = !!WET[m] || m === 'acid'; return e;
    });
  }
}
const hash = (x, y, z) => { const s = Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 43758.5; return s - Math.floor(s); };
function blob(r, det = 1, amt = .16, sy = 1, seed = 0) { // lumpy ball with soft normals
  const g = new THREE.IcosahedronGeometry(r, det), P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = 1 + (hash(Math.round(v.x * 50 / r) / 50 + seed, Math.round(v.y * 50 / r) / 50, Math.round(v.z * 50 / r) / 50) - .5) * 2 * amt; const n = v.clone().normalize(); P.setXYZ(i, v.x * k, v.y * k * sy, v.z * k); N.setXYZ(i, n.x, n.y, n.z); }
  return g;
}
function rockGeo(r, seed, sy = 1) { const g = blob(r, 1, .24, sy, seed); g.computeVertexNormals(); return g; }
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d), cy = (a, b, h, n = 10, open) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
const ao = (lo, h, k = .55) => (v, ny) => Math.min(1, k + (1 - k) * (v.y - lo) / h) ;
const snowy = (v, ny) => .8 + .2 * ny;

export const PF = {};
export function makePrefabs() {
  let g;
  const soft = (lo, h) => (v, ny) => (.74 + .26 * Math.max(0, ny)) * Math.min(1, .8 + .2 * (v.y - lo) / h);
  PF.trees = [0, 1, 2].map(k => {
    g = new Bag(); g.geo('darkwood', cy(.16, .34, 2.4, 7), '#8a6a58', { pos: [0, 1.2, 0] });
    for (const a of [0, 2.1, 4.2]) g.geo('darkwood', cy(.07, .14, 1.7, 5), '#8a6a58', { pos: [Math.cos(a) * .55, 2.5, Math.sin(a) * .55], rot: [Math.sin(a) * .75, 0, -Math.cos(a) * .75] });
    const n = 9; for (let i = 0; i < n; i++) { const a = i * 2.4 + k, r = i < 6 ? 1.15 : .5, y = 3 + (i < 6 ? (i % 3) * .5 : 1.4 + (i - 6) * .35); g.geo('white', blob(.95 + hash(i, k, 1) * .35, 2, .1, .85, i + k * 9), '#f0f6ff', { pos: [Math.cos(a) * r, y, Math.sin(a) * r], shade: soft(2, 3) }); }
    return g;
  });
  const leaf = (len, wid, droop) => { // a drooping palm leaf along +x
    const p = [], n = [], u = [], S = 5; const at = i => { const t = i / S; return [t * len, Math.sin(t * 2.2) * .5 - t * t * droop, wid * Math.sin(Math.PI * Math.min(1, .16 + t * .86))]; };
    for (let i = 0; i < S; i++) { const a = at(i), b = at(i + 1); for (const s of [1, -1]) { const q = [[a[0], a[1], 0], [b[0], b[1], 0], [b[0] - .12, b[1] - .3 * b[2], s * b[2]], [a[0] - .12, a[1] - .3 * a[2], s * a[2]]]; const o = s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; for (const j of o) { p.push(...q[j]); n.push(-.2, .9, s * .4); u.push(0, 0); } } }
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return e;
  };
  PF.palms = [0, 1].map(k => {
    g = new Bag(); let x = 0; for (let i = 0; i < 6; i++) { g.geo('darkwood', cy(.2 - i * .01, .27 - i * .012, 1.05, 7), i % 2 ? '#d9a884' : '#b98768', { pos: [x, .5 + i, 0], rot: [0, 0, -.06 * i] }); x += .07 * i; }
    for (let i = 0; i < 10; i++) { const a = i * .628 + k, up = i % 2; g.geo('white', leaf(2.7 - up * .5, .42, up ? .9 : 1.9), up ? '#5fae48' : '#3d8a3c', { pos: [x, 6 + up * .15, 0], rot: [0, a, 0] }); g.geo('white', leaf(1.9 - up * .3, .24, up ? .75 : 1.2), '#eef6ff', { pos: [x, 6.09 + up * .15, 0], rot: [0, a, 0] }); }
    return g;
  });
  g = PF.fern = new Bag(); for (let i = 0; i < 9; i++) g.geo('white', leaf(1.3, .2, 1), i % 3 ? '#4f9e3f' : '#a6d86a', { pos: [0, .1, 0], rot: [0, i * .7, .4] });
  g = PF.tractor = new Bag(); // faces -z
  g.geo('white', bx(1.3, 1, 2.6), '#1d5fd0', { pos: [0, 1.5, -1], shade: ao(1, 1, .7) }).geo('white', bx(1.36, .12, 2.66), '#f4f9ff', { pos: [0, 2.06, -1] }).geo('white', bx(1.7, 1.2, 1.7), '#1d5fd0', { pos: [0, 1.5, .9] }).geo('white', bx(1.6, 1.25, 1.55), '#25323f', { pos: [0, 2.7, .9] }).geo('white', bx(1.95, .3, 1.95), '#f4f9ff', { pos: [0, 3.45, .9] });
  for (const [x, z] of [[-.78, .15], [.78, .15], [-.78, 1.65], [.78, 1.65]]) g.geo('white', bx(.12, 1.4, .12), '#1d5fd0', { pos: [x, 2.7, z] });
  g.geo('white', cy(.09, .09, 1, 7), '#30343a', { pos: [.4, 2.6, -1.6] }).geo('white', bx(1, .6, .1), '#25282e', { pos: [0, 1.5, -2.32] });
  for (const s of [-1, 1]) for (const [z, r] of [[1.1, 1.05], [-1.6, .7]]) { g.geo('white', cy(r, r, .5, 16), '#22242a', { pos: [s * 1.1, r, z], rot: [0, 0, 1.5708] }); g.geo('white', cy(r * .58, r * .58, .54, 12), '#2f86f5', { pos: [s * 1.1, r, z], rot: [0, 0, 1.5708] }); g.geo('white', cy(r * .2, r * .2, .6, 8), '#ffd34a', { pos: [s * 1.1, r, z], rot: [0, 0, 1.5708] }); }
  g = PF.chimney = new Bag(); g.geo('brick', bx(1.7, 2.4, 1.3), '#fff', { pos: [0, 1.2, 0], shade: ao(0, 2.4) }).geo('stone', bx(2, .25, 1.6), '#e8dccc', { pos: [0, 2.45, 0] }); for (const x of [-.45, .45]) g.geo('white', cy(.2, .27, .9, 9), '#b5472f', { pos: [x, 3, 0] }).geo('white', cy(.27, .24, .14, 9), '#d0603f', { pos: [x, 3.42, 0] });
  const pm = '#8d828c';
  g = PF.pipe = new Bag(); // elbow: up from the roof, then along +x
  g.geo('white', cy(.55, .55, 1.3, 14), pm, { pos: [0, .65, 0], shade: ao(0, 1.8, .5) }).geo('white', new THREE.TorusGeometry(.9, .55, 12, 8, Math.PI / 2), '#a09499', { pos: [.9, 1.3, 0], rot: [0, 0, Math.PI / 2] }).geo('white', cy(.55, .55, 3.4, 14), pm, { pos: [2.6, 2.2, 0], rot: [0, 0, 1.5708] });
  for (const [p, r] of [[[0, 1.3, 0], [0, 0, 0]], [[.9, 2.2, 0], [0, 0, 1.5708]], [[2.6, 2.2, 0], [0, 0, 1.5708]], [[4.2, 2.2, 0], [0, 0, 1.5708]]]) g.geo('white', cy(.64, .64, .18, 14), '#5e5660', { pos: p, rot: r });
  g = PF.pipelow = new Bag(); g.geo('white', cy(.5, .5, 5, 14), pm, { pos: [0, .5, 0], rot: [0, 0, 1.5708], shade: ao(0, 1, .45) }); for (const x of [-2.4, 0, 2.4]) g.geo('white', cy(.6, .6, .2, 14), '#5e5660', { pos: [x, .5, 0], rot: [0, 0, 1.5708] }); for (const x of [-2.5, 2.5]) g.geo('white', blob(.52, 1, 0), '#a09499', { pos: [x, .5, 0] });
  g = PF.pumpkin = new Bag(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; g.geo('white', blob(.42, 1, 0, .95), '#f07a1c', { pos: [Math.cos(a) * .24, .4, Math.sin(a) * .24], shade: ao(0, .8, .5) }); } g.geo('white', cy(.06, .09, .3, 6), '#55702e', { pos: [0, .9, 0] });
  for (const x of [-.2, .2]) g.geo('lampy', cy(.12, .12, .1, 3), '#fff', { pos: [x, .52, .6], rot: [1.5708, 0, 0] }); g.geo('lampy', bx(.46, .1, .1), '#fff', { pos: [0, .26, .58] });
  g = PF.hay = new Bag(); g.geo('hay', new THREE.SphereGeometry(2.6, 18, 9, 0, 6.29, 0, 1.6), '#fff', { scl: [1, 1.05, 1], uv: 4, shade: ao(0, 2, .6) }).geo('white', blob(2.5, 2, .05, .95), '#f3f8ff', { pos: [0, .5, 0], shade: snowy });
  g = PF.bale = new Bag(); g.geo('hay', bx(2, 1.3, 1.4), '#fff', { pos: [0, .65, 0], shade: ao(0, 1.3, .6) }).geo('darkwood', bx(.08, 1.34, 1.44), '#6b4a30', { pos: [-.5, .65, 0] }).geo('darkwood', bx(.08, 1.34, 1.44), '#6b4a30', { pos: [.5, .65, 0] });
  g = PF.balesnow = new Bag(); g.add(PF.bale, 0, 0, 0); g.geo('white', blob(1, 1, .08, .3), '#f3f8ff', { pos: [0, 1.3, 0], scl: [1.12, 1, .85], shade: snowy });
  g = PF.silo = new Bag(); g.geo('barn', cy(2.2, 2.2, 11, 18), '#bcd4ff', { pos: [0, 5.5, 0], uv: 3, shade: ao(0, 11, .7) }).geo('white', new THREE.SphereGeometry(2.4, 16, 8, 0, 6.29, 0, 1.58), '#f3f8ff', { pos: [0, 11, 0], shade: snowy }); for (let y = 2; y < 11; y += 2.2) g.geo('white', cy(2.26, 2.26, .14, 18), '#ffc63a', { pos: [0, y, 0] });
  g = PF.windmill = new Bag(); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.geo('white', bx(.18, 9.2, .18), '#39404c', { pos: [x * .62, 4.5, z * .62], rot: [z * .09, 0, -x * .09] }); for (const y of [2, 4.5, 7]) g.geo('white', bx(1.5 - y * .11, .12, 1.5 - y * .11), '#39404c', { pos: [0, y, 0] });
  for (let i = 0; i < 12; i++) { const a = i * .5236; g.geo('white', bx(.34, 1.7, .06), i % 2 ? '#f4f7fb' : '#e0483c', { pos: [Math.sin(a) * 1.25, 9.3 + Math.cos(a) * 1.25, .5], rot: [0, .3, -a] }); }
  g = PF.arch = new Bag(); // farm gateway
  const dw = '#8a5a44'; for (const s of [-1, 1]) { g.geo('darkwood', bx(1.1, 5.2, 1.1), dw, { pos: [s * 5, 2.6, 0] }).geo('darkwood', bx(1.5, .35, 1.5), dw, { pos: [s * 5, 5.2, 0] }).geo('darkwood', bx(1.4, .8, 1.4), dw, { pos: [s * 5, .4, 0] }).geo('darkwood', bx(.4, 2.9, .5), dw, { pos: [s * 4, 6, 0], rot: [0, 0, s * .75] }); g.geo('darkwood', bx(.9, 1.8, .9), dw, { pos: [s * 5, 6.2, 0] }); g.add(PF.pumpkin, s * 5, 5.4, .95, 0, 1); }
  for (let i = -4; i <= 4; i++) { const a = i * .19; g.geo('darkwood', bx(1.5, .8, .9), dw, { pos: [Math.sin(a) * 7.4, 1.4 + Math.cos(a) * 6.7, 0], rot: [0, 0, -a] }).geo('white', blob(.8, 1, .1, .45), '#f5faff', { pos: [Math.sin(a) * 7.6, 1.9 + Math.cos(a) * 6.75, 0], rot: [0, 0, -a], scl: [1.15, 1, .8], shade: snowy }); }
  g = PF.sarch = new Bag(); for (let i = 0; i < 15; i++) { const a = Math.PI * i / 14, r = 7; g.geo('rock', rockGeo(1.5, i), i % 3 ? '#8b909a' : '#a4a9b2', { pos: [Math.cos(a) * r, Math.sin(a) * 6.6 + .4, 0], uv: 1 }); if (a > .5 && a < 2.7) g.geo('white', blob(1, 1, .1, .4, i), '#eef6ff', { pos: [Math.cos(a) * r, Math.sin(a) * 6.6 + 1.65, 0], shade: snowy }); }
  g = PF.totem = new Bag(); ['#b5643e', '#8e4a34', '#c47a48'].forEach((c, i) => { const y = i * 1.9; g.geo('darkwood', cy(.75, .85, 1.85, 10), c, { pos: [0, y + .95, 0], shade: ao(0, 2, .75) }).geo('white', bx(1.5, .22, .5), '#4a2a20', { pos: [0, y + 1.45, .55] }).geo('white', bx(.34, .3, .2), '#f6e6bf', { pos: [-.34, y + 1.18, .72] }).geo('white', bx(.34, .3, .2), '#f6e6bf', { pos: [.34, y + 1.18, .72] }).geo('white', bx(.13, .15, .24), '#20140f', { pos: [-.34, y + 1.16, .74] }).geo('white', bx(.13, .15, .24), '#20140f', { pos: [.34, y + 1.16, .74] }).geo('darkwood', bx(.3, .6, .35), '#e08a4a', { pos: [0, y + .95, .85] }).geo('white', bx(1, .34, .2), '#20140f', { pos: [0, y + .42, .76] }); for (let k = -1; k < 2; k++) g.geo('white', bx(.2, .15, .22), '#f6e6bf', { pos: [k * .3, y + .5, .78] }); }); g.geo('white', blob(.8, 1, .1, .45), '#eef6ff', { pos: [0, 5.75, 0], shade: snowy });
  PF.rocks = [0, 1, 2].map(k => { g = new Bag(); g.geo('rock', rockGeo(1.3, k * 3, .95), '#a9aeb8', { pos: [0, .8, 0] }).geo('rock', rockGeo(.8, k * 3 + 1), '#8d929c', { pos: [1.1, .4, .4] }).geo('white', blob(.95, 1, .12, .35, k), '#f0f6ff', { pos: [0, 1.85, 0], shade: snowy }); return g; });
  g = PF.tower = new Bag(); g.geo('castle', bx(6, 16, 6), '#fff', { pos: [0, 8, 0], uv: 1.4, shade: ao(0, 14, .5) }).geo('castle', bx(7, 1.6, 7), '#dfe8f5', { pos: [0, 16.4, 0] }); for (let i = -1; i < 2; i++) for (const [x, z] of [[i * 2.6, 2.9], [i * 2.6, -2.9], [2.9, i * 2.6], [-2.9, i * 2.6]]) g.geo('castle', bx(1.3, 1.6, 1.3), '#dfe8f5', { pos: [x, 18, z] }).geo('white', bx(1.4, .3, 1.4), '#f3f8ff', { pos: [x, 18.9, z] }); for (const y of [5, 10]) g.geo('white', bx(1, 2.2, .2), '#1b2230', { pos: [0, y, 3.02] });
  g = PF.pot = new Bag(); g.geo('white', cy(.75, .7, 1, 16), '#a9adb0', { pos: [0, .5, 0], shade: ao(0, 1, .6) }).geo('white', cy(.82, .82, .1, 16), '#d8dcde', { pos: [0, 1, 0] }).geo('white', cy(.1, .1, .3, 8), '#33363a', { pos: [0, 1.15, 0] });
  g = PF.bowl = new Bag(); g.geo('white', new THREE.LatheGeometry([[.3, 0], [.7, .25], [.9, .75], [.82, .75], [.62, .3], [0, .18]].map(p => new THREE.Vector2(...p)), 18), '#f7f4ea').geo('white', cy(.72, .5, .1, 16), '#f2b63a', { pos: [0, .5, 0] });
  g = PF.table = new Bag(); g.geo('wood', bx(3.4, .2, 1.8), '#e8cfae', { pos: [0, 1.5, 0] }); for (const x of [-1.5, 1.5]) for (const z of [-.7, .7]) g.geo('darkwood', bx(.18, 1.5, .18), '#a57a58', { pos: [x, .75, z] }); g.add(PF.pot, -.8, 1.6, 0, 0, .8); g.add(PF.bowl, .7, 1.6, 0, 0, .7);
  g = PF.panel = new Bag(); for (const y of [.45, 1]) g.geo('darkwood', bx(3, .2, .12), '#d98a4e', { pos: [0, y, 0] }); for (const x of [-1.4, 0, 1.4]) g.geo('darkwood', bx(.24, 1.4, .24), '#c97b42', { pos: [x, .7, 0] }).geo('white', bx(.3, .1, .3), '#f5faff', { pos: [x, 1.44, 0] });
  g = PF.snowman = new Bag(); g.geo('white', blob(.8, 2, .03), '#f4f9ff', { pos: [0, .7, 0], shade: snowy }).geo('white', blob(.58, 2, .03), '#f4f9ff', { pos: [0, 1.75, 0], shade: snowy }).geo('white', blob(.42, 2, .03), '#f4f9ff', { pos: [0, 2.5, 0], shade: snowy }).geo('white', new THREE.ConeGeometry(.09, .5, 7), '#f07a1c', { pos: [0, 2.5, .6], rot: [1.5708, 0, 0] }).geo('white', cy(.5, .5, .06, 14), '#23262e', { pos: [0, 2.82, 0] }).geo('white', cy(.32, .34, .5, 14), '#23262e', { pos: [0, 3.1, 0] }).geo('white', cy(.35, .35, .12, 14), '#e0483c', { pos: [0, 2.92, 0] }); for (const x of [-.15, .15]) g.geo('white', blob(.05, 0, 0), '#23262e', { pos: [x, 2.62, .38] }); for (const s of [-1, 1]) g.geo('darkwood', cy(.03, .05, 1.1, 5), '#8a5a44', { pos: [s * .95, 2, 0], rot: [0, 0, -s * 1.1] });
  g = PF.crate = new Bag(); g.geo('darkwood', bx(1.3, 1.3, 1.3), '#e0a870', { pos: [0, .65, 0] }); for (const y of [.08, 1.22]) for (const z of [-.62, .62]) g.geo('darkwood', bx(1.42, .18, .18), '#ffc890', { pos: [0, y, z] });
  g = PF.toilet = new Bag(); // a giant one; front faces +z (toward the player)
  { const s = new THREE.Shape(); s.moveTo(-4, -3.6); s.lineTo(4, -3.6); s.lineTo(4, 3.6); s.lineTo(-4, 3.6); const h = new THREE.Path(); h.absellipse(0, -.2, 2.9, 2.6, 0, 6.2832, true); s.holes.push(h);
    g.geo('white', new THREE.ExtrudeGeometry(s, { depth: .6, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 2, curveSegments: 28 }), '#f3f1ea', { pos: [0, 3, 0], rot: [-1.5708, 0, 0] });
    g.geo('white', new THREE.LatheGeometry([[2.9, 0], [2.5, -1], [1.7, -2], [.9, -2.6]].map(p => new THREE.Vector2(...p)).reverse(), 28), '#c9d3d6', { pos: [0, 3.4, .2], scl: [1, 1, .9] }).geo('white', new THREE.CircleGeometry(1.75, 24), '#3f9ccf', { pos: [0, 1.5, .2], rot: [-1.5708, 0, 0] });
    g.geo('white', bx(7.4, 2.9, .3), '#e4e2d8', { pos: [0, 1.5, 3.4], shade: ao(0, 3, .6) }).geo('white', bx(.3, 2.9, 6.8), '#e4e2d8', { pos: [-3.6, 1.5, 0], shade: ao(0, 3, .6) }).geo('white', bx(.3, 2.9, 6.8), '#e4e2d8', { pos: [3.6, 1.5, 0], shade: ao(0, 3, .6) });
    g.geo('white', bx(5, 3.2, .8), '#eae8df', { pos: [0, 5, -3.4] }).geo('white', bx(9, 3.4, 1.5), '#f3f1ea', { pos: [0, 8.2, -3.2] }).geo('white', bx(9.3, .3, 1.8), '#fbfaf5', { pos: [0, 9.95, -3.2] });
    g.geo('white', cy(.7, .7, .5, 18), '#9aa3a8', { pos: [0, 8.3, -2.3], rot: [1.5708, 0, 0] }).geo('white', bx(.4, 1.5, .3), '#c4ccd0', { pos: [0, 7.6, -2] }).geo('white', cy(.45, .45, 1.6, 14), '#9aa3a8', { pos: [0, 5.4, -2.6], rot: [1.1, 0, 0] }).geo('white', cy(.6, .6, .3, 14), '#c4ccd0', { pos: [0, 5, -1.95], rot: [1.1, 0, 0] }); }
}

// ---- builder ----
export const STEP = .75;
export class B extends Bag {
  constructor(S0, Y0, d) { super(); this.S0 = S0; this.Y0 = Y0; this.d = d; this.solids = []; this.grounds = []; this.pads = []; this.fish = []; this.breaks = []; this.tok = []; this.doors = []; this.gey = []; this.labels = []; this.exitY = 0; this.xmax = 12; this.px = 0; }
  begin(len, px, amp = 8, step = 20) { // wandering clear path
    this.len = len; const pts = [px]; for (let s = 0; s < len; s += step) { const l = pts[pts.length - 1]; let n = l + rr(-1, 1) * (6 + this.d * 5); pts.push(Math.max(-amp, Math.min(amp, n))); } pts.push(pts[pts.length - 1]);
    this.path = s => { const i = Math.max(0, Math.min(pts.length - 2, Math.floor(s / step))), t = Math.min(1, Math.max(0, s / step - i)), e = t * t * (3 - 2 * t); return pts[i] + (pts[i + 1] - pts[i]) * e; }; return this;
  }
  hexa(m, x, s, w, d, y, h, { tint = '#fff', top = m, ttint = tint, dark = .5, side = 1, topuv = 1 } = {}) { // box with four top heights h=[near-left,near-right,far-left,far-right]
    const x0 = x - w / 2, x1 = x + w / 2, z0 = -(s - d / 2), z1 = -(s + d / 2), k = SCALE[m], kt = SCALE[top] / topuv, c = C(tint), t = C(ttint), lo = c.map(v => v * dark), so = this.S0;
    const NL = [x0, h[0], z0], NR = [x1, h[1], z0], FL = [x0, h[2], z1], FR = [x1, h[3], z1], nl = [x0, y, z0], nr = [x1, y, z0], fl = [x0, y, z1], fr = [x1, y, z1];
    this.quad(m, nl, nr, NR, NL, [x0 / k, y / k], [x1 / k, y / k], [x1 / k, h[1] / k], [x0 / k, h[0] / k], lo, lo, c, c);
    this.quad(m, fr, fl, FL, FR, [x1 / k, y / k], [x0 / k, y / k], [x0 / k, h[2] / k], [x1 / k, h[3] / k], lo, lo, c, c);
    if (side) { this.quad(m, fl, nl, NL, FL, [z1 / k, y / k], [z0 / k, y / k], [z0 / k, h[0] / k], [z1 / k, h[2] / k], lo, lo, c, c); this.quad(m, nr, fr, FR, NR, [z0 / k, y / k], [z1 / k, y / k], [z1 / k, h[3] / k], [z0 / k, h[1] / k], lo, lo, c, c); }
    this.quad(top, NL, NR, FR, FL, [x0 / kt, z0 / kt], [x1 / kt, z0 / kt], [x1 / kt, z1 / kt], [x0 / kt, z1 / kt], t);
  }
  solid(x, s, w, d, y, h, surf = 'stone', o = {}) { this.solids.push({ x0: x - w / 2, x1: x + w / 2, s0: s - d / 2 + this.S0, s1: s + d / 2 + this.S0, y: y + this.Y0, h: (h.length ? h : [h, h, h, h]).map(v => v + this.Y0), surf, ...o }); }
  box(m, x, y, s, w, h, d, o = {}) { this.hexa(m, x, s, w, d, y, [y + h, y + h, y + h, y + h], o); if (o.hit !== 0) this.solid(x, s, w, d, y, y + h, o.surf || 'stone'); }
  slant(m, x, s, w, d, y, h, o = {}) { this.hexa(m, x, s, w, d, y, h, o); this.solid(x, s, w, d, y, h, o.surf || 'stone', o.ramp ? { ramp: 1 } : {}); }
  put(pf, x, y, s, ry = 0, sc = 1, hit) { this.add(pf, x, y, -s, ry, sc); if (hit) this.solid(x + (hit[3] || 0), s + (hit[4] || 0), hit[0], hit[1], y, y + hit[2], 'stone'); }
  ground(x0, x1, s0, s1, fn, m, surf, { nx = 1, ns = 1, tint = '#fff', shade, hit = 1 } = {}) {
    const k = SCALE[m], o = this.get(m), t = C(tint), v = (x, s) => { const y = fn(x, s), e = .2, a = (fn(x + e, s) - fn(x - e, s)) / (2 * e), b = (fn(x, s + e) - fn(x, s - e)) / (2 * e), l = Math.hypot(a, 1, b), q = shade ? shade(x, s) : 1; return [x, y, -s, -a / l, 1 / l, b / l, x / k, (s + this.S0 % (k * 64)) / k, t[0] * q, t[1] * q, t[2] * q]; };
    const G = []; for (let j = 0; j <= ns; j++) { G.push([]); for (let i = 0; i <= nx; i++) G[j].push(v(x0 + (x1 - x0) * i / nx, s0 + (s1 - s0) * j / ns)); }
    for (let j = 0; j < ns; j++) for (let i = 0; i < nx; i++) for (const q of [G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j][i], G[j + 1][i + 1], G[j + 1][i]]) { o.p.push(q[0], q[1], q[2]); o.n.push(q[3], q[4], q[5]); o.u.push(q[6], q[7]); o.c.push(q[8], q[9], q[10]); }
    if (hit) this.grounds.push({ x0, x1, s0: s0 + this.S0, s1: s1 + this.S0, f: (x, s) => fn(x, s - this.S0) + this.Y0, surf });
  }
  pad(x, y, s, tgt, w = 4.6) { // tgt {s,y,H}: where it throws you, H = height of the arc
    this.pads.push({ x, s: s + this.S0, y: y + this.Y0, w, d: 5, ts: tgt.s + this.S0, ty: tgt.y + this.Y0, H: tgt.H, spin: tgt.spin || 1 });
    this.solid(x, s, w, 5, y, [y + .05, y + .05, y + 1.35, y + 1.35], 'pad', { ramp: 1 });
    if (tgt.fish !== 0) { const y0 = y + 1.3, s0 = s + 2.5, D = tgt.s - s0, t1 = Math.sqrt(2 * tgt.H) + Math.sqrt(2 * (tgt.H + y0 - tgt.y)), n = tgt.n || 6; for (let i = 1; i <= n; i++) { const u = i / (n + 1), t = u * t1; this.fish.push([x + (tgt.dx || 0) * u, y0 + Math.sqrt(2 * tgt.H) * t - t * t / 2 + .5, s0 + D * u]); } }
  }
  fishline(s0, n, gap = 2.4, y = 0, fx) { for (let i = 0; i < n; i++) { const s = s0 + i * gap; this.fish.push([fx ? fx(s) : this.path(s), (typeof y === 'function' ? y(s) : y) + .9, s]); } }
  brk(pf, x, y, s, w, d, h, kind, ry = 0, sc = 1) { this.breaks.push({ pf, x, y, s, w, d, h, kind, ry, sc }); }
  glass(x, y, s, w, h) { this.breaks.push({ glass: 1, x, y, s, w, d: .6, h, kind: 'glass' }); }
}
export { Bag, bx, cy, blob };
