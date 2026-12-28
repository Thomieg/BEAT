// The gecko: one rubbery mesh grown from a distance field, bent by 11 bones on springs, with each leg laid along a curve so it stretches like taffy.
import * as T from './three.module.min.js';
const V = (x, y, z = 0) => new T.Vector3(x, y, z);
const QX = new T.Quaternion(), XA = V(1, 0, 0), M4 = new T.Matrix4();
const lerp = (a, b, t) => a + (b - a) * t;

// Rest pose: lying on the wall (z = 0), head up, back to the camera.
const FEET = [V(-1.2, .98, .1), V(1.2, .98, .1), V(-1.12, -1.22, .1), V(1.12, -1.22, .1)];
const JOINT = [V(-.42, .42, .28), V(.42, .42, .28), V(-.38, -.62, .26), V(.38, -.62, .26)];
const KNEE = [V(-1.16, .16, .32), V(1.16, .16, .32), V(-1.16, -.26, .3), V(1.16, -.26, .3)]; // curve handles, outside the bend
const AIM = [128, 52, 218, -38];
const TAIL = [V(.02, -1.2, .24), V(.12, -1.75, .2), V(.36, -2.22, .17), V(.78, -2.42, .15)];
const CORE = [V(0, .32, .32), V(0, -.55, .3), V(0, 1.22, .36)]; // chest, hip, head

const bez = (a, b, c, t, o) => o.set(0, 0, 0).addScaledVector(a, (1 - t) ** 2).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(c, t * t);
function parts() {
  const c = [];
  const cap = (a, b, ra, rb, k) => c.push([a.x, a.y, a.z, b.x - a.x, b.y - a.y, b.z - a.z, ra, rb, k]);
  cap(V(0, .5, .32), V(0, -.62, .3), .44, .4, .16);
  cap(V(0, .05, .34), V(0, -.35, .34), .5, .47, .16);
  cap(V(0, 1.05, .36), V(0, 1.3, .36), .5, .47, .2);
  cap(V(0, 1.3, .32), V(0, 1.62, .3), .42, .3, .16);
  cap(V(-.36, 1.24, .5), V(-.36, 1.25, .56), .23, .22, .08);
  cap(V(.36, 1.24, .5), V(.36, 1.25, .56), .23, .22, .08);
  cap(V(0, -.7, .28), TAIL[0], .36, .27, .16);
  cap(TAIL[0], TAIL[1], .27, .2, .1); cap(TAIL[1], TAIL[2], .2, .15, .1); cap(TAIL[2], TAIL[3], .15, .1, .1);
  parts.body = c.slice();
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 7; j++) cap(bez(JOINT[i], KNEE[i], FEET[i], j / 7, V(0, 0)), bez(JOINT[i], KNEE[i], FEET[i], (j + 1) / 7, V(0, 0)), .23 - j * .013, .217 - j * .013, j ? .05 : .14);
    for (let j = 0; j < 4; j++) {
      const a = (AIM[i] + (j - 1.5) * 38) * Math.PI / 180, f = FEET[i];
      const e = V(f.x + Math.cos(a) * .36, f.y + Math.sin(a) * .36, .09);
      cap(f, e, .1, .07, .07); cap(e, e, .125, .125, .05);
    }
  }
  return c;
}
function field(P, x, y, z) {
  let d = 9, th = .1;
  for (const p of P) {
    const ax = x - p[0], ay = y - p[1], az = z - p[2], l = p[3] * p[3] + p[4] * p[4] + p[5] * p[5];
    const h = l ? Math.max(0, Math.min(1, (ax * p[3] + ay * p[4] + az * p[5]) / l)) : 0;
    const dx = ax - p[3] * h, dy = ay - p[4] * h, dz = (az - p[5] * h) * 1.12, r = p[6] + (p[7] - p[6]) * h;
    const e = Math.sqrt(dx * dx + dy * dy + dz * dz) - r, k = p[8];
    if (e < d) th = r;
    const q = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - q * q * k * .25;
  }
  field.th = th;
  return Math.max(d, -(z + .02)); // flat belly
}
function grow(cell = .058) { // naive surface nets
  const P = parts(), lo = [-1.85, -2.75, -.15], n = [Math.ceil(3.7 / cell), Math.ceil(4.9 / cell), Math.ceil(1.35 / cell)];
  const [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[id(i, j, k)] = field(P, lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const at = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, sx = 0, sy = 0, sz = 0;
    for (let ax = 0; ax < 3; ax++) for (let u = 0; u < 2; u++) for (let v = 0; v < 2; v++) {
      const a = [0, 0, 0]; a[(ax + 1) % 3] = u; a[(ax + 2) % 3] = v; const b = a.slice(); b[ax] = 1;
      const fa = F[id(i + a[0], j + a[1], k + a[2])], fb = F[id(i + b[0], j + b[1], k + b[2])];
      if (fa < 0 === fb < 0) continue;
      a[ax] = fa / (fa - fb); c++; sx += a[0]; sy += a[1]; sz += a[2];
    }
    if (c) { at[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + sx / c) * cell, lo[1] + (j + sy / c) * cell, lo[2] + (k + sz / c) * cell); }
  }
  const st = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = id(i, j, k), f = F[o] < 0;
    for (let ax = 0; ax < 3; ax++) {
      if (F[o + st[ax]] < 0 === f) continue;
      const u = st[(ax + 1) % 3], v = st[(ax + 2) % 3], a = at[o - u - v], b = at[o - v], c = at[o], d = at[o - u];
      f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c);
    }
  }
  const N = pos.length / 3, nor = new Float32Array(N * 3), thin = new Float32Array(N), e = .02;
  for (let i = 0; i < N; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const v = V(field(P, x + e, y, z) - field(P, x - e, y, z), field(P, x, y + e, z) - field(P, x, y - e, z), field(P, x, y, z + e) - field(P, x, y, z - e)).normalize();
    nor.set([v.x, v.y, v.z], i * 3); field(P, x, y, z); thin[i] = 1 - Math.min(1, field.th / .45);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  g.setAttribute('thin', new T.BufferAttribute(thin, 1)); g.setIndex(idx);
  return g;
}

// Bone order: chest, hip, head, tail x4, feet x4
const RESTS = [...CORE, ...TAIL, ...FEET];
const LEGV = `attribute vec4 aLeg;attribute vec3 aLn;attribute float aLz;uniform vec3 cv[12];uniform float lth[4];uniform mat3 lf;
void legAt(out vec3 p,out vec2 tg,out float th){int i=int(aLeg.x+.5);vec3 a=cv[i*3],b=cv[i*3+1],c=cv[i*3+2];float t=aLeg.y,u=1.-t;p=a*u*u+b*2.*u*t+c*t*t;tg=normalize(((2.*u*(b-a)+2.*t*(c-b))*lf).xy+vec2(1e-5));th=mix(1.,lth[i],smoothstep(.05,.3,t)*(1.-smoothstep(.75,1.,t)*.5));}
`;
const legPatch = (v, U, sh) => { Object.assign(sh.uniforms, U); return v + LEGV + sh.vertexShader.replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
if(aLeg.w>0.){vec3 lp;vec2 tg;float th;legAt(lp,tg,th);objectNormal=normalize(mix(objectNormal,lf*vec3(tg*aLn.x+vec2(-tg.y,tg.x)*aLn.y,aLn.z),aLeg.w));}`).replace('#include <skinning_vertex>', `#include <skinning_vertex>
if(aLeg.w>0.){vec3 lp;vec2 tg;float th;legAt(lp,tg,th);transformed=mix(transformed,lp+lf*vec3(vec2(-tg.y,tg.x)*aLeg.z*th,aLz*th),aLeg.w);}`); };

export const SKINS = [
  { name: 'Lime', need: 0, a: '#46d600', b: '#c8ff2e', c: '#1f9a2c', pat: 1, glit: .5 },
  { name: 'Bubblegum', need: 40, a: '#ff4fa0', b: '#ffd0e6', c: '#ffffff', pat: 1, glit: .6 },
  { name: 'Tiger', need: 100, a: '#ff8a00', b: '#ffe27a', c: '#5a1a00', pat: 2, glit: .1 },
  { name: 'Slushie', need: 200, a: '#00a8ff', b: '#a8fff2', c: '#ff3d7f', pat: 3, glit: .9 },
  { name: 'Cola', need: 350, a: '#7a2a10', b: '#ffb45e', c: '#fff1d0', pat: 1, glit: .8 },
  { name: 'Grape', need: 550, a: '#8a3dff', b: '#e6b8ff', c: '#3a0a9c', pat: 2, glit: .7 },
  { name: 'Gold', need: 800, a: '#ffb300', b: '#fff3a0', c: '#ffdf4a', pat: 0, glit: 2.2 },
  { name: 'Galaxy', need: 1200, a: '#2a1080', b: '#ff5ad0', c: '#39e0ff', pat: 4, glit: 2.4 },
];

// Nearest point on any leg's curve: squared distance, how far along (0 shoulder, 1 foot), which leg.
function onLeg(x, y) { let bd = 9, bt = 0, bl = 0; const o = V(0, 0); for (let l = 0; l < 4; l++) for (let k = 0; k <= 60; k++) { bez(JOINT[l], KNEE[l], FEET[l], k / 60, o); const d = (o.x - x) ** 2 + (o.y - y) ** 2; if (d < bd) { bd = d; bt = k / 60; bl = l; } } return [bd, bt, bl]; }

export class Gecko {
  constructor(scene) {
    const g = grow(), N = g.attributes.position.count, p = g.attributes.position, si = new Uint16Array(N * 4), sw = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      const [, lt, ll] = onLeg(p.getX(i), p.getY(i)), free = T.MathUtils.smoothstep(field(parts.body, p.getX(i), p.getY(i), p.getZ(i)), .01, .13) * T.MathUtils.smoothstep(lt, .5, .7);
      const w = RESTS.map((r, b) => { const dx = p.getX(i) - r.x, dy = p.getY(i) - r.y; let d = dx * dx + dy * dy + .004; if (b > 6) return [b - 7 === ll ? free * 4000 : 0, b]; if (b < 3) d *= b === 2 ? .3 : .42; return [1 / (d * d), b]; }).sort((a, b) => b[0] - a[0]).slice(0, 4);
      const s = w.reduce((a, b) => a + b[0], 0);
      w.forEach((q, j) => { si[i * 4 + j] = q[1]; sw[i * 4 + j] = q[0] / s; });
    }
    g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
    const Lg = new Float32Array(N * 4), Ln = new Float32Array(N * 3), Lz = new Float32Array(N), nn = g.attributes.normal, o = V(0, 0), o2 = V(0, 0), ss = T.MathUtils.smoothstep;
    for (let i = 0; i < N; i++) {
      const v = V(p.getX(i), p.getY(i), p.getZ(i)), [bd, bt, bl] = onLeg(v.x, v.y);
      bez(JOINT[bl], KNEE[bl], FEET[bl], bt, o); bez(JOINT[bl], KNEE[bl], FEET[bl], bt + .01, o2); const tg = o2.sub(o).setZ(0).normalize(), px = -tg.y, py = tg.x;
      Lg.set([bl, bt, (v.x - o.x) * px + (v.y - o.y) * py, bd < .36 ? ss(bt, .06, .36) * (1 - ss(bt, .74, .97)) * ss(field(parts.body, v.x, v.y, v.z), .01, .13) : 0], i * 4); Lz[i] = v.z - o.z; Ln.set([nn.getX(i) * tg.x + nn.getY(i) * tg.y, nn.getX(i) * px + nn.getY(i) * py, nn.getZ(i)], i * 3);
    }
    g.setAttribute('aLeg', new T.BufferAttribute(Lg, 4)); g.setAttribute('aLn', new T.BufferAttribute(Ln, 3)); g.setAttribute('aLz', new T.BufferAttribute(Lz, 1));
    const L = this.leg = { cv: { value: Array.from({ length: 12 }, () => V(0, 0)) }, lth: { value: [1, 1, 1, 1] }, lf: { value: new T.Matrix3() } };
    const U = this.u = { cA: { value: new T.Color() }, cB: { value: new T.Color() }, cC: { value: new T.Color() }, pat: { value: 0 }, glit: { value: 0 }, glow: { value: 0 }, heat: { value: 0 }, rain: { value: 0 }, time: { value: 0 } };
    const m = this.mat = new T.MeshPhysicalMaterial({ roughness: .3, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: 1.1 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = legPatch('attribute float thin;varying float vThin;varying vec3 vR;\n', L, s).replace('#include <begin_vertex>', '#include <begin_vertex>\nvThin=thin;vR=position;');
      s.fragmentShader = `varying float vThin;varying vec3 vR;uniform vec3 cA,cB,cC;uniform float pat,glit,glow,heat,rain,time;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 hue(float h){return .5+.5*cos(6.2832*(h+vec3(0.,.33,.67)));}
` + s.fragmentShader.replace('#include <color_fragment>', `
vec3 nv=normalize(vNormal);float ndv=clamp(dot(nv,normalize(vViewPosition)),0.,1.);
vec3 col=mix(cA,cB,clamp(smoothstep(.2,1.,vThin)*.6+(1.-smoothstep(.02,.22,vR.z))*.4,0.,1.));
float up=smoothstep(.3,.52,vR.z);
if(pat>.5&&pat<1.5){vec2 q=vec2(abs(vR.x),vR.y)*3.1;vec2 c=floor(q);float r=.24+.16*h3(vec3(c,2.));vec2 o=vec2(h3(vec3(c,1.)),h3(vec3(c,5.)))*.35+.32;col=mix(col,cC,(1.-smoothstep(r-.07,r+.05,length(fract(q)-o)))*up*.85*step(.3,h3(vec3(c,9.))));}
else if(pat>1.5&&pat<2.5){float s=sin(vR.y*10.5+abs(vR.x)*5.+ns(vR*3.)*2.2);col=mix(col,cC,smoothstep(.35,.62,s)*smoothstep(.16,.34,vR.z)*.9);}
else if(pat>2.5&&pat<3.5){col=mix(col,cC,smoothstep(-.3,1.7,vR.y+.35*sin(vR.x*4.))*.95);}
else if(pat>3.5){float n=ns(vR*2.6+time*.12);col=mix(col,cB,smoothstep(.45,.8,n)*.8);col=mix(col,cC,smoothstep(.6,.9,ns(vR*3.4+7.-time*.1))*.7);}
col=mix(col,hue(vR.y*.22+time*.9)*.95,rain);col=mix(col,mix(vec3(1.,.12,.02),vec3(1.,.8,.1),ns(vR*3.+vec3(0.,-time*6.,0.))),heat);
diffuseColor.rgb=col;`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif(dot(normal,vViewPosition)<0.)normal=-normal;').replace('#include <emissivemap_fragment>', `
float rim=pow(1.-ndv,2.2);
totalEmissiveRadiance+=col*(.10+.34*rim+.16*vThin);           // light bleeding through the rubber
vec3 gc=floor(vR*34.);float gg=h3(gc);float tw=max(0.,sin(gg*90.+time*2.+dot(nv,vec3(9.,7.,3.))*3.));
totalEmissiveRadiance+=mix(cB,vec3(1.),.6)*step(.955,gg)*pow(tw,6.)*glit*.8;
totalEmissiveRadiance+=col*(glow*(.75+.4*rim)+heat*.7+rain*.25);`);
    };
    this.mesh = new T.SkinnedMesh(g, m); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    const dm = this.mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); dm.onBeforeCompile = s => { s.vertexShader = legPatch('', L, s); };
    this.bones = RESTS.map(() => { const b = new T.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; });
    this.skel = new T.Skeleton(this.bones, RESTS.map(() => new T.Matrix4()));
    this.mesh.bind(this.skel, new T.Matrix4()); scene.add(this.mesh);
    // googly eyes ride on the head bone
    this.eyes = [-1, 1].map(s => {
      const h = new T.Group(); h.matrixAutoUpdate = false; scene.add(h);
      const e = new T.Group(); e.position.set(s * .37, 1.27, .62); h.add(e);
      const wm = new T.MeshStandardMaterial({ color: '#fffdf4', roughness: .12, emissive: '#fff8e0', emissiveIntensity: .22 }), bm = new T.MeshStandardMaterial({ color: '#0c0a12', roughness: .08 });
      const ball = new T.Mesh(new T.SphereGeometry(.255, 28, 20), wm); ball.castShadow = true;
      const pup = new T.Mesh(new T.SphereGeometry(.15, 20, 14), bm), hi = new T.Mesh(new T.SphereGeometry(.05, 10, 8), new T.MeshBasicMaterial({ color: '#fff' }));
      const lid = new T.Mesh(new T.SphereGeometry(.275, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshPhysicalMaterial({ roughness: .3, clearcoat: 1 }));
      e.add(ball, pup, hi, lid); return { h, e, pup, hi, lid };
    });
    this.n = RESTS.slice(0, 7).map(r => ({ r, p: r.clone(), v: V(0, 0) })); // simulated core + tail
    this.f = FEET.map(r => ({ r, p: r.clone(), v: V(0, 0), on: true, a: r.clone(), tr: 0 }));
    this.c = V(0, 0, 0); this.angle = 0; this.flip = 0; this.tilt = 0; this.scale = 1; this.drag = V(0, 0); this.sq = 0; this.sv = 0;
    this.look = V(0, 0); this.lid = 0; this.fear = 0; this.t = 0; this.blink = 2; this.air = false; this.Q = new T.Quaternion(); this.vel = V(0, 0);
  }
  skin(i) { const s = SKINS[i]; this.u.cA.value.set(s.a); this.u.cB.value.set(s.b); this.u.cC.value.set(s.c); this.u.pat.value = s.pat; this.u.glit.value = s.glit; this.eyes.forEach(e => e.lid.material.color.set(s.a)); this.color = s.a; }
  frame() { return this.Q.setFromEuler(new T.Euler(this.flip, 0, this.angle, 'ZYX')).premultiply(QX.setFromAxisAngle(XA, this.tilt)); }
  place(x, y, z = 0) { this.c.set(x, y, z); this.angle = 0; this.flip = 0; this.drag.set(0, 0, 0); const q = this.frame(); for (const n of this.n) { n.p.copy(n.r).applyQuaternion(q).add(this.c); n.v.set(0, 0, 0); } this.stick(1); this.sq = this.sv = 0; }
  stick(sp = 1.12) { // slap all four feet down where they are aimed
    this.air = false; this.flip = 0; const q = this.frame();
    for (const f of this.f) { f.a.copy(f.r).multiplyScalar(this.scale * sp).applyQuaternion(q).add(this.c); f.a.z = this.c.z + .1; f.p.copy(f.a); f.v.set(0, 0, 0); f.on = true; f.tr = 0; f.hop = 0; }
  }
  // Feet stay glued while he is dragged, then pop loose and slap down ahead. Returns how many popped.
  walk(vx, vy) { const q = this.frame(), S = this.scale, t = V(0, 0); let n = 0; for (const [a, b] of [[0, 3], [1, 2]]) { if ([a, b].some(i => this.f[i].hop > 0)) continue; for (const i of [a, b]) { const f = this.f[i]; t.copy(f.r).multiplyScalar(S).applyQuaternion(q).add(this.c); const other = this.f[a === 0 ? 1 : 0].hop > 0 || this.f[a === 0 ? 2 : 3].hop > 0; if (Math.hypot(t.x - f.a.x, t.y - f.a.y) > (other ? 1.5 : .85) * S) { f.o = f.p.clone(); f.a.set(t.x + vx * .085, t.y + vy * .085, this.c.z + .1); f.hop = 1; n++; } } } return n; }
  spin(q0) { const d = this.frame().clone().multiply(q0.invert()); for (const n of [...this.n, ...this.f]) { n.p.sub(this.c).applyQuaternion(d).add(this.c); n.v.applyQuaternion(d); } } // tumble in one piece
  splat(power) { this.sv = 9 + power * 9; for (const n of this.n) { n.v.multiplyScalar(.25); n.v.z = -8; } }
  letGo() { this.air = true; for (const f of this.f) f.on = false; }
  get stuck() { return this.f.filter(f => f.on).length; }
  update(dt) {
    this.t += dt; this.u.time.value = this.t;
    this.sv += (-260 * this.sq - 13 * this.sv) * dt; this.sq = Math.max(-.5, Math.min(1, this.sq + this.sv * dt));
    const q = this.frame().clone(), on = this.f.filter(f => f.on), S = this.scale, t = V(0, 0), base = this.c.clone();
    if (!this.air && on.length && on.length < 4) { // hanging by fewer toes: the body swings below what still holds
      const a = V(0, 0), r = V(0, 0); for (const f of on) { a.add(f.a); r.add(f.r); }
      a.divideScalar(on.length); r.divideScalar(on.length).applyQuaternion(q);
      const k = 4 - on.length; base.copy(a).sub(r); base.y -= .28 * k; base.z = this.c.z + .25 * k; base.x += Math.sin(this.t * 5) * .06 * k;
    }
    const dl = this.drag.length(), stiff = this.air ? 210 : 260, damp = this.air ? 15 : 13;
    const steps = Math.max(1, Math.ceil(dt / .009)), h = dt / steps;
    for (let s = 0; s < steps; s++) {
      this.n.forEach((n, i) => {
        t.copy(n.r).multiplyScalar(S).applyQuaternion(q).add(base);
        const w = i === 1 ? 1 : i === 0 ? .9 : i === 2 ? .82 : 1.02 + i * .012;
        t.addScaledVector(this.drag, w); t.z += dl * .22;
        const tail = i > 2 ? i - 2 : 0, k = stiff * (tail ? (.75 - tail * .13) : 1), c = damp * (tail ? .72 : 1);
        if (tail && !this.air) t.x += Math.sin(this.t * 2.4 - tail * .7) * .05 * tail;
        n.v.x += (k * (t.x - n.p.x) - c * (n.v.x - this.vel.x)) * h; n.v.y += (k * (t.y - n.p.y) - c * (n.v.y - this.vel.y)) * h; n.v.z += (k * (t.z - n.p.z) - c * (n.v.z - this.vel.z)) * h;
        n.p.addScaledVector(n.v, h); if (!this.air && n.p.z < this.c.z + n.r.z * .35) { n.p.z = this.c.z + n.r.z * .35; n.v.z *= -.2; }
      });
      for (const f of this.f) {
        if (f.on) { if (f.hop > 0) { f.hop = Math.max(0, f.hop - h / .085); const k = 1 - f.hop; f.p.lerpVectors(f.o, f.a, k); f.p.z += Math.sin(k * Math.PI) * .5 * S; continue; } f.p.copy(f.a); if (f.tr) { f.p.x += Math.sin(this.t * 60 + f.r.x) * .035 * f.tr; f.p.z += f.tr * .12; } continue; }
        t.copy(f.r).multiplyScalar(S * (this.air ? 1.08 : .85)).applyQuaternion(q).add(base).addScaledVector(this.drag, .9);
        if (this.air) { const w = Math.sin(this.t * 26 + f.r.x * 3 + f.r.y) * .1 * this.fear; t.x += w; t.z -= w; } else { t.y -= .5; t.x += Math.sin(this.t * 14 + f.r.y * 4) * .12; }
        const k = this.air ? 120 : 90, c = 9;
        f.v.x += (k * (t.x - f.p.x) - c * (f.v.x - this.vel.x)) * h; f.v.y += (k * (t.y - f.p.y) - c * (f.v.y - this.vel.y)) * h; f.v.z += (k * (t.z - f.p.z) - c * (f.v.z - this.vel.z)) * h; f.p.addScaledVector(f.v, h);
      }
    }
    this.pose(q); this.face(dt);
  }
  bone(i, p, q, sx, sy, sz) { const r = RESTS[i], M = this.bones[i].matrixWorld; M.compose(p, q, V(sx, sy, sz)); const e = M.elements; e[12] -= e[0] * r.x + e[4] * r.y + e[8] * r.z; e[13] -= e[1] * r.x + e[5] * r.y + e[9] * r.z; e[14] -= e[2] * r.x + e[6] * r.y + e[10] * r.z; }
  pose(q) {
    this.leg.lf.value.setFromMatrix4(M4.makeRotationFromQuaternion(q));
    const S = this.scale, s = this.sq, w = S * (1 + .3 * s), d = S * Math.max(.3, 1 - .75 * s), n = this.n, z = V(0, 0, 1);
    const turn = (a, b, ra, rb) => { const u = a.clone().sub(b).applyQuaternion(q.clone().invert()), r = ra.clone().sub(rb); let x = Math.atan2(u.y, u.x) - Math.atan2(r.y, r.x); x = Math.atan2(Math.sin(x), Math.cos(x)); return q.clone().multiply(new T.Quaternion().setFromAxisAngle(z, Math.max(-1.2, Math.min(1.2, x)))); };
    const len = n[2].p.distanceTo(n[1].p) / (1.77 * S), th = Math.max(.6, Math.min(1.15, 1 / Math.sqrt(Math.max(.3, len)))), bq = turn(n[2].p, n[1].p, CORE[2], CORE[1]);
    this.bone(0, n[0].p, bq, w * th, w * len ** .5, d * th); this.bone(1, n[1].p, bq, w * th, w * len ** .5, d * th); this.bone(2, n[2].p, bq, w, w, d);
    for (let i = 3; i < 7; i++) this.bone(i, n[i].p, turn(n[i].p, n[i === 3 ? 1 : i - 1].p, RESTS[i], RESTS[i === 3 ? 1 : i - 1]), S * (1 + .2 * s), S, d);
    this.f.forEach((f, i) => {
      const b = i < 2 ? n[0] : n[1], j = JOINT[i].clone().sub(b.r).multiplyScalar(S * (1 + .25 * s)).applyQuaternion(bq).add(b.p);
      const L = j.distanceTo(f.p), R = JOINT[i].distanceTo(FEET[i]) * S, st = L / R, thin = Math.max(.34, Math.min(1.1, 1 / Math.sqrt(st))), bow = Math.max(0, Math.min(1.3, 1 - (st - 1) * .8));
      const legq = turn(f.p, j, FEET[i], JOINT[i]), off = KNEE[i].clone().sub(JOINT[i].clone().lerp(FEET[i], .5)).applyQuaternion(legq).multiplyScalar(S * bow), cv = this.leg.cv.value;
      cv[i * 3].copy(j); cv[i * 3 + 1].copy(j).lerp(f.p, .5).add(off); cv[i * 3 + 2].copy(f.p); this.leg.lth.value[i] = S * thin * (1 - .25 * Math.max(0, s));
      const fs = S * (1 + .25 * Math.max(0, s)); this.bone(7 + i, f.p, f.on ? new T.Quaternion().setFromAxisAngle(z, this.angle) : legq, fs, fs, Math.max(.5, d));
    });
  }
  face(dt) {
    this.blink -= dt; if (this.blink < -.14) this.blink = 1.5 + Math.random() * 3;
    const shut = this.blink < 0 ? 1 : this.lid, big = 1 + .28 * this.fear + .25 * Math.max(0, this.sq), k = 1 - .38 * this.fear;
    this.eyes.forEach((e, i) => {
      e.h.matrix.copy(this.bones[2].matrixWorld); e.h.matrixWorldNeedsUpdate = true; e.e.scale.setScalar(big);
      const jx = this.fear * Math.sin(this.t * 40 + i * 2) * .012, l = this.look, x = l.x * .13 + jx + (i ? -.02 : .02), y = l.y * .13, z = Math.sqrt(Math.max(.01, .0225 - x * x - y * y));
      e.pup.position.set(x, y, z); e.pup.scale.setScalar(k); e.hi.position.set(x + .05, y + .065, z + .135 * k); e.hi.scale.setScalar(k);
      e.lid.rotation.x = lerp(-1.1, 1.45, shut); e.lid.visible = shut > .03;
    });
  }
  mouth(o) { return o.set(0, 1.6, .3).applyMatrix4(this.bones[2].matrixWorld); }
}
