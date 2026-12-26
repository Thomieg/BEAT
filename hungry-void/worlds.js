// World list, ground shader, prop material and the "swallow the whole world" warp.
import * as THREE from './three.module.min.js';

export const S = 7;          // each world is 7x bigger than the last
export const DISC = 70;      // world disc radius, in units where you start at radius 1

export const WORLDS = [
  { name: 'Picnic',       eat: 'the picnic',       meters: .03,   bg: '#58b947', sun: '#fff2dd', sunI: 2.6, sky: '#ffffff', gnd: '#ffb9a8', hemi: 1.5, root: 0 },
  { name: 'Garden',       eat: 'the garden',       meters: .8,    bg: '#f2dcb8', sun: '#fff0cc', sunI: 2.7, sky: '#e8fbff', gnd: '#9fd98a', hemi: 1.4, root: 5 },
  { name: 'Town',         eat: 'the town',         meters: 12,    bg: '#6b4a86', sun: '#ffeccf', sunI: 2.7, sky: '#fff', gnd: '#f5d3b0', hemi: 1.4, root: 7 },
  { name: 'City',         eat: 'the city',         meters: 260,   bg: '#1f7fd1', sun: '#ffb98a', sunI: 2.9, sky: '#c9b8ff', gnd: '#8a5ca8', hemi: 1.5, root: 2 },
  { name: 'Planet',       eat: 'the planet',       meters: 6e4,   bg: '#241a5c', sun: '#fff6e0', sunI: 2.8, sky: '#d6f5ff', gnd: '#5cb8f0', hemi: 1.4, root: 9 },
  { name: 'Solar system', eat: 'the solar system', meters: 1.3e7, bg: '#5a1766', sun: '#fff1d0', sunI: 3.1, sky: '#a9b4ff', gnd: '#6a4fd0', hemi: 1.5, root: 4 },
  { name: 'Deep space',   eat: 'the universe',     meters: 1e17,  bg: '#f0655a', sun: '#ffe0f4', sunI: 2.6, sky: '#ffc4ec', gnd: '#a04fd0', hemi: 1.7, root: 11 },
];
const END_M = 8.8e26;
export function metersAt(w, r) {
  const a = WORLDS[w].meters, z = w < 6 ? WORLDS[w + 1].meters : END_M;
  return a * Math.pow(z / a, Math.log(Math.max(r, .5)) / Math.log(S));
}
const n3 = x => x >= 100 ? Math.round(x).toLocaleString('en-US') : x >= 10 ? x.toFixed(1) : x.toFixed(2);
const big = x => x >= 1e9 ? n3(x / 1e9) + ' billion' : x >= 1e6 ? n3(x / 1e6) + ' million' : n3(x);
export function sizeText(m) {
  if (m < 1) return n3(m * 100) + ' cm';
  if (m < 1000) return n3(m) + ' m';
  if (m < 1e14) return big(m / 1000) + ' km';
  return big(m / 9.461e15) + ' light-years';
}

export const MAXH = 7; // you, four twins, a rival, spare
export const shared = {
  uHoles: { value: Array.from({ length: MAXH }, () => new THREE.Vector4(0, 0, 0, 0)) },
  uR: { value: 1 }, uTime: { value: 0 }, uHue: { value: 0 }, uVoid: { value: new THREE.Color('#0d0618') }, uFrenzy: { value: 0 },
};

const SUCK = `
uniform float uSuck; uniform vec4 uHoles[${MAXH}]; uniform float uR;
vec3 suck(vec3 p){
  if(uSuck<=0.) return p;
  vec2 d=p.xz-uHoles[0].xy; float L=length(d);
  float t=clamp(uSuck*2.1-L/(uR*${(2 * DISC / S).toFixed(1)}),0.,1.);
  t=t*t*(3.-2.*t); float a=t*3.4, k=1.-t;
  d=mat2(cos(a),-sin(a),sin(a),cos(a))*d*k;
  p.xz=uHoles[0].xy+d;
  p.y=p.y*k+sin(t*3.1416)*1.1*uR-t*t*t*2.6*uR;
  return p;
}`;
const PROJECT = `
vec4 wp=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;
#endif
wp=modelMatrix*wp; wp.xyz=suck(wp.xyz); vW=wp.xyz;
vec4 mvPosition=viewMatrix*wp; gl_Position=projectionMatrix*mvPosition;`;
const HUE = `
uniform float uHue;
vec3 hueRot(vec3 c){ if(uHue==0.) return c; const vec3 k=vec3(.57735); float a=uHue; return max(vec3(0.),c*cos(a)+cross(k,c)*sin(a)+k*dot(k,c)*(1.-cos(a))); }`;

export function propMaterial() {
  const u = { uSuck: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: 0, envMapIntensity: .55 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, shared, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; attribute float gold; varying float vGlow; varying float vGold; varying vec3 vW;' + SUCK)
      .replace('#include <project_vertex>', PROJECT + '\nvGlow=glow; vGold=gold;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; varying float vGold; varying vec3 vW; uniform float uR; uniform float uTime; uniform vec3 uVoid;' + HUE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb=hueRot(diffuseColor.rgb);
        float lum_=dot(diffuseColor.rgb,vec3(.4,.5,.1)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.55,.03)*(.4+.8*lum_),vGold*.92);`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*(vGlow*.9+vGold*(.16+.16*sin(uTime*7.+vW.x*3./uR)));`)
      .replace('#include <opaque_fragment>', `if(vW.y<0.) outgoingLight=mix(outgoingLight,uVoid,smoothstep(0.,2.1,-vW.y/uR));
        #include <opaque_fragment>`);
  };
  m.userData.u = u;
  return m;
}

const GROUND = `
uniform float uSuck; uniform int uKind; uniform float uPat; uniform float uTime; uniform vec4 uHoles[${MAXH}]; uniform float uR; uniform float uFrenzy;
varying vec3 vP; varying vec3 vW;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.14+vn(p*8.7)*.08;}
float ln(float d,float w){float a=fwidth(d)+1e-5;return 1.-smoothstep(w-a,w+a,abs(d));}
float sq(float x,float per){float f=fract(x/per),a=fwidth(x/per)+1e-5;return smoothstep(0.,a,f)-smoothstep(.5,.5+a,f)+smoothstep(1.-a,1.,f)*0.;}
vec3 hx(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
float road(vec2 p,float per,float w){vec2 q=abs(fract(p/per+.5)-.5)*per;float a=fwidth(p.x)+fwidth(p.y)+1e-5;return 1.-smoothstep(w-a,w+a,min(q.x,q.y));}
float dash(vec2 p,float per){vec2 q=(fract(p/per+.5)-.5)*per;float a=fwidth(p.x)+fwidth(p.y)+1e-5;
  float l1=(1.-smoothstep(.05-a*.5,.05+a,abs(q.x)))*step(.5,fract(p.y/1.4))*step(1.4,abs(q.y));
  float l2=(1.-smoothstep(.05-a*.5,.05+a,abs(q.y)))*step(.5,fract(p.x/1.4))*step(1.4,abs(q.x));return max(l1,l2);}
vec3 ground(vec2 p,out float em){
  em=0.;
  if(uKind==0){ float s=sq(p.x,2.4)+sq(p.y,2.4);
    vec3 c=mix(hx(255.,226.,214.),hx(246.,92.,80.),s*.5); return c*(.97+.05*sin(p.x*60.)*sin(p.y*60.)*(1.-smoothstep(.02,.08,fwidth(p.x)))); }
  if(uKind==1){ float s=sq(p.x+p.y*.35,9.); float n=vn(p*5.); float m=fbm(p*.12);
    vec3 c=mix(hx(108.,196.,72.),hx(134.,214.,88.),s); c=mix(c,hx(84.,176.,74.),smoothstep(.55,.62,m)*.6); return c*(.95+.09*n); }
  if(uKind==2){ float r=road(p+vec2(7.),14.,1.35), k=road(p+vec2(7.),14.,1.8); vec2 id=floor(p/14.); float h=h2(id);
    vec3 c=h<.35?hx(168.,214.,140.):h<.7?hx(250.,222.,176.):hx(244.,196.,166.); c*=.97+.05*vn(p*2.);
    c=mix(c,hx(255.,244.,228.),k); c=mix(c,hx(122.,116.,142.),r); return mix(c,vec3(1.),dash(p+vec2(7.),14.)*r); }
  if(uKind==3){ float r=road(p+vec2(5.),10.,1.2), k=road(p+vec2(5.),10.,1.55); vec2 id=floor(p/10.); float h=h2(id+3.);
    vec3 c=mix(hx(126.,88.,150.),hx(158.,104.,160.),h); if(h>.8)c=hx(84.,150.,128.);
    c=mix(c,hx(206.,164.,196.),k); c=mix(c,hx(70.,50.,96.),r); float d=dash(p+vec2(5.),10.)*r; em=d*.25; return mix(c,hx(255.,206.,84.),d); }
  if(uKind==4){ float n=fbm(p*.085+4.); float sh=fbm(p*.4);
    float w=sin(p.x*2.2+sin(p.y*1.3+uTime)*1.4+uTime*1.2)*sin(p.y*1.7-uTime*.7);
    vec3 c=mix(hx(24.,116.,208.),hx(44.,152.,232.),smoothstep(.3,.6,n)); c=mix(c,hx(120.,206.,250.),smoothstep(.86,.95,w)*.55*(1.-smoothstep(.05,.3,fwidth(p.x))));
    float L=n+sh*.12; c=mix(c,hx(70.,186.,224.),smoothstep(.575,.6,L)); c=mix(c,hx(255.,228.,160.),smoothstep(.605,.615,L)); c=mix(c,hx(112.,186.,96.),smoothstep(.64,.65,L)); return mix(c,hx(82.,158.,84.),smoothstep(.71,.72,L)); }
  // space: a sheet that bends toward you
  vec2 d=p*1.; float pull=uHoles[0].z; vec2 hp=(vW.xz-uHoles[0].xy); float L=length(hp); vec2 g=p+normalize(hp+1e-4)*exp(-L/(pull*2.2))*pull*uPat*1.1;
  if(uKind==5){ float R=length(p); float o=ln(mod(R,9.)-4.5,.045); vec3 c=mix(hx(38.,28.,104.),hx(62.,40.,150.),fbm(p*.06));
    vec2 gg=abs(fract(g/3.+.5)-.5)*3.; float a=fwidth(g.x)+fwidth(g.y); float gl=1.-smoothstep(.02,.02+a*1.2,min(gg.x,gg.y));
    c+=hx(120.,110.,230.)*gl*.35; c=mix(c,hx(170.,190.,255.),o*.8);
    vec2 sid=floor(p*1.6); float s=h2(sid); vec2 sp=fract(p*1.6)-.5; float st=step(.93,s)*(1.-smoothstep(.05,.16,length(sp)))*(.6+.4*sin(uTime*2.+s*90.)); em=st+o*.3+gl*.12; return mix(c,vec3(1.),st); }
  float n=fbm(g*.07+uTime*.01), m=fbm(g*.11+vec2(9.,2.)-uTime*.012);
  vec3 c=mix(hx(64.,18.,96.),hx(196.,44.,140.),smoothstep(.3,.7,n)); c=mix(c,hx(255.,126.,96.),smoothstep(.55,.85,m)*.65); c=mix(c,hx(48.,54.,170.),smoothstep(.5,.2,m)*.6);
  vec2 sid=floor(g*1.3); float s=h2(sid); vec2 sp=fract(g*1.3)-.5; float st=step(.88,s)*(1.-smoothstep(.04,.17,length(sp)))*(.55+.45*sin(uTime*2.5+s*80.)); em=.22+st; return mix(c,vec3(1.),st);
}`;

export function groundMaterial() {
  const u = { uSuck: { value: 0 }, uKind: { value: 0 }, uPat: { value: 1 } };
  const m = new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0, envMapIntensity: .25 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, shared, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vW;' + SUCK)
      .replace('#include <project_vertex>', 'vP=position;\n' + PROJECT);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GROUND + HUE)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if(uSuck<=0. || vW.y>-.35*uR) for(int i=0;i<${MAXH};i++){ if(uHoles[i].z>0. && distance(vW.xz,uHoles[i].xy)<uHoles[i].z) discard; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float gem; diffuseColor.rgb=hueRot(ground(vP.xz*uPat,gem)); { float l_=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(vec3(l_),diffuseColor.rgb,.86)*.74; }
        if(vP.y<-.01) diffuseColor.rgb*=.55;
        float hd=distance(vW.xz,uHoles[0].xy)/max(uHoles[0].z,.001);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.25,1.,.5),uFrenzy*.55*(1.-smoothstep(1.,7.,hd)));`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*gem;');
  };
  m.userData.u = u;
  return m;
}

// A disc with enough rings to warp smoothly, plus a rim.
export function discGeometry(R, rings = 40, seg = 96, depth = 3) {
  const pos = [0, 0, 0], idx = [];
  for (let i = 1; i <= rings; i++) for (let j = 0; j < seg; j++) { const a = j / seg * 6.28319, r = R * i / rings; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
  for (let j = 0; j < seg; j++) { const a = j / seg * 6.28319; pos.push(Math.cos(a) * R, -depth, Math.sin(a) * R); }
  const at = (i, j) => i ? 1 + (i - 1) * seg + j % seg : 0;
  for (let j = 0; j < seg; j++) idx.push(0, at(1, j + 1), at(1, j));
  for (let i = 1; i <= rings; i++) for (let j = 0; j < seg; j++) idx.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
}
