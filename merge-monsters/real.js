// New Graphics: the same monsters as living creatures. Finer bodies with real eyelids, wet skin with pores, scales and veins, mouths with depth, eyes with a lens,
// and shadows they throw on each other. Loaded only when the player switches it on; gl.js stays the original look.
import { KINDS, field, ZS } from './monsters.js';
import { N as RAYS, place } from './jelly.js';
const LIDU = 20, LIDV = 11, MAXN = 7;
// ---- how each creature is made. d: relief layer, how fine, how deep; d2: a second, finer one. mot: patchy colour, spot: marks [r, g, b, amount], belly: paler underside, tr: how much light gets through, wet, horn: which parts are horn and its colour, pup: pupil [wide, tall]
const DEF = { d: [0, 1.5, .5], d2: [0, 3.6, .3], mot: .35, spot: [0, 0, 0, 0], belly: .35, tr: .5, wet: 1, horn: null, hc: [.75, .62, .42], pup: [1, 1], vein: .4 };
const SKIN = {
  0: { d: [0, 2.3, .40], tr: .8, vein: .9, belly: .2, wet: 1.15 },
  1: { d: [1, 1.5, .5], d2: [0, 3, .35], spot: [.32, .07, .01, .55], belly: .55, tr: .5, vein: .5 },
  2: { d: [0, 2.4, .36], d2: [1, 2.6, .25], spot: [.10, .05, .02, .9], belly: .3, tr: .45, wet: 1.2 },
  3: { d: [1, 1.05, .95], d2: [0, 2.8, .35], spot: [.03, .13, .02, .75], belly: .8, tr: .4, wet: 1.1, pup: [1.45, .72], mot: .6 },
  4: { d: [2, 1.25, .8], d2: [0, 3.4, .25], spot: [.01, .10, .16, .6], belly: .6, tr: .25, wet: .7, horn: [0, 1, 2, 3], pup: [.62, 1.3], mot: .5 },
  5: { d: [0, 1.4, .4], tr: .8, belly: .1, mot: .2 },
  6: { d: [1, 1.7, .4], d2: [0, 3, .3], tr: .7, horn: [0, 1, 2, 3, 4], hc: [.55, .32, .75], mot: .5 },
  7: { d: [5, .9, 1], wet: .3 }, 8: { d: [0, 1.2, .16], wet: 1.1 }, 9: { d: [0, 2.2, .22], tr: .9 }, 10: { d: [0, 1, .10] }, 11: { d: [5, .7, .3], wet: .3 },
  12: { d: [5, 1.1, .22], d2: [0, 2.6, .12], pup: [.7, 1.2] }, 13: { d: [0, 2.2, .4], d2: [1, 2.6, .3] }, 14: { d: [1, 1.2, .7], d2: [0, 2.8, .35], belly: .7, pup: [1.4, .7] }, 15: { d: [0, 1, 0] }, 16: { d: [0, 2.6, .28], wet: 1.25, tr: .7, mot: .15 }, 17: { d: [0, 1.2, .18] }, 18: { d: [0, 1.8, .4] },
};
const skin = k => SKIN[k].full ??= { ...DEF, ...SKIN[k], full: undefined };

// ---- bodies: surface nets again, but only near the skin, much finer, and every point also knows how sheltered, how thin and how horny it is
export function fineMesh(kind, id, n) {
  const f = field(kind.parts), sk = skin(id), hf = sk.horn && field(sk.horn.map(i => kind.parts[i]), true), B = 1.68, nz = Math.ceil(n * .7), h = 2 * B / (n - 1), oz = -(nz - 1) * h / 2, oy = -1.27, C = 4;
  const val = new Float32Array(n * n * nz).fill(9), ids = new Int32Array(n * n * nz).fill(-1), at = (i, j, k) => i + n * (j + n * k), blocks = [];
  for (let k = 0; k < nz; k += C) for (let j = 0; j < n; j += C) for (let i = 0; i < n; i += C) {
    const v = f(-B + (i + C / 2) * h, oy + (j + C / 2) * h, oz + (k + C / 2) * h), far = Math.abs(v) > h * C * 1.35; if (!far) blocks.push(i, j, k);
    for (let c = k; c < Math.min(k + C, nz); c++) for (let b = j; b < Math.min(j + C, n); b++) for (let a = i; a < Math.min(i + C, n); a++) val[at(a, b, c)] = far ? v : f(-B + a * h, oy + b * h, oz + c * h);
  }
  const pos = [], idx = [], each = fn => { for (let q = 0; q < blocks.length; q += 3) for (let c = blocks[q + 2]; c < Math.min(blocks[q + 2] + C, nz - 1); c++) for (let b = blocks[q + 1]; b < Math.min(blocks[q + 1] + C, n - 1); b++) for (let a = blocks[q]; a < Math.min(blocks[q] + C, n - 1); a++) fn(a, b, c); };
  each((i, j, k) => {
    let sx = 0, sy = 0, sz = 0, c = 0; const g = (a, b, d) => val[at(i + a, j + b, k + d)];
    const e = (a, b, d, a2, b2, d2) => { const u = g(a, b, d), v = g(a2, b2, d2); if (u < 0 === v < 0) return; const t = u / (u - v); sx += a + (a2 - a) * t; sy += b + (b2 - b) * t; sz += d + (d2 - d) * t; c++; };
    for (let p = 0; p < 2; p++) for (let q = 0; q < 2; q++) { e(0, p, q, 1, p, q); e(p, 0, q, p, 1, q); e(p, q, 0, p, q, 1); }
    if (c) { ids[at(i, j, k)] = pos.length / 3; pos.push(-B + (i + sx / c) * h, oy + (j + sy / c) * h, oz + (k + sz / c) * h); }
  });
  const quad = (a, b, c, d, flip) => { if (Math.min(a, b, c, d) < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  each((i, j, k) => { if (!i || !j || !k) return; const v = val[at(i, j, k)] < 0;
    if (v !== val[at(i + 1, j, k)] < 0) quad(ids[at(i, j - 1, k - 1)], ids[at(i, j, k - 1)], ids[at(i, j, k)], ids[at(i, j - 1, k)], !v);
    if (v !== val[at(i, j + 1, k)] < 0) quad(ids[at(i - 1, j, k - 1)], ids[at(i - 1, j, k)], ids[at(i, j, k)], ids[at(i, j, k - 1)], !v);
    if (v !== val[at(i, j, k + 1)] < 0) quad(ids[at(i - 1, j - 1, k)], ids[at(i, j - 1, k)], ids[at(i, j, k)], ids[at(i - 1, j, k)], !v); });
  const nb = pos.length / 3, le = kind.eyes.length * 2, nv = nb + le * (LIDU + 1) * (LIDV + 1), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), D = new Uint8Array(nv * 4), E = .01; P.set(pos);
  for (let i = 0; i < nb * 3; i += 3) {
    let gx, gy, gz;
    for (let s = 0; s < 3; s++) {
      const x = P[i], y = P[i + 1], z = P[i + 2];
      gx = (f(x + E, y, z) - f(x - E, y, z)) / (2 * E); gy = (f(x, y + E, z) - f(x, y - E, z)) / (2 * E); gz = (f(x, y, z + E) - f(x, y, z - E)) / (2 * E);
      const g2 = gx * gx + gy * gy + gz * gz || 1; if (s < 2) { const d = f(x, y, z) / g2; P[i] -= gx * d; P[i + 1] -= gy * d; P[i + 2] -= gz * d; }
    }
    const l = Math.hypot(gx, gy, gz) || 1, X = P[i], Y = P[i + 1], Z = P[i + 2], a = gx / l, b = gy / l, c = gz / l; N[i] = a; N[i + 1] = b; N[i + 2] = c;
    let o = 0, w = 1; for (const s of [.05, .11, .2, .34]) { o += Math.max(0, s - f(X + a * s, Y + b * s, Z + c * s)) / s * w; w *= .72; }
    const thin = 1 - Math.min(1, Math.max(0, -f(X - a * .4, Y - b * .4, Z - c * .4) / .36)), q = i / 3 * 4, hn = hf ? Math.min(1, Math.max(0, .5 - (hf(X, Y, Z) - .02) / .06)) * Math.min(1, Math.max(0, (Math.hypot(X, Y, Z / ZS) - 1.03) / .1)) : 0;
    D[q] = 255 * Math.max(0, 1 - o * .62); D[q + 1] = 255 * thin; D[q + 2] = 255 * hn; D[q + 3] = 255 * Math.min(1, Math.max(0, Math.hypot(X, Y, Z / ZS) - 1) / .6);
  }
  let v = nb; for (let e = 0; e < le; e++) for (let j = 0; j <= LIDV; j++) for (let i = 0; i <= LIDU; i++) { // eyelids: only a grid here, the shader rolls it round the eye
    P[v * 3] = Math.sin((i / LIDU - .5) * Math.PI * .995); P[v * 3 + 1] = j / LIDV; P[v * 3 + 2] = 100 + e; D[v * 4] = 255; const q = v - (LIDU + 1); if (i && j) { const a = v, b = v - 1, c = q, d = q - 1; e & 1 ? idx.push(a, c, d, a, d, b) : idx.push(a, d, c, a, b, d); } v++; }
  const front = (x, y) => { let z = 1.2; for (let i = 0; i < 40; i++) { const d = f(x, y, z); if (d < .002) break; z -= Math.max(d, .004); } return Math.max(z, 0); };
  return { P, N, D, I: new Uint16Array(idx), mz: front(kind.mouth[0], Math.max(-1, kind.mouth[1])), eyes: kind.eyes.map(([x, y, r, z]) => ({ x, y, r, z: z ?? front(x, y) - r * .42 })) };
}

// ---- relief: tiling pictures of skin, made on the graphics card at load. rg: slope, b: height, a: something softer
const DETF = `uniform float uLayer; in vec2 vU; out vec4 o;
vec3 hh(vec2 p,float n,float s){p=mod(p,n);vec3 q=fract(vec3(p.xyx+s)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yxx)*q.zyx);}
float vn(vec2 u,float n,float s){u*=n;vec2 i=floor(u),f=fract(u);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hh(i,n,s).x,hh(i+vec2(1,0),n,s).x,f.x),mix(hh(i+vec2(0,1),n,s).x,hh(i+1.,n,s).x,f.x),f.y);}
float fb(vec2 u,float n,float s){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*vn(u,n,s+float(i));n*=2.;a*=.5;}return r;}
vec3 vo(vec2 u,float n,float s){u*=n;vec2 i=floor(u),f=fract(u);float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);vec3 r=hh(i+g,n,s);float d=length(g+.1+.8*r.xy-f);if(d<a){b=a;a=d;id=r.z;}else b=min(b,d);}return vec3(a,b-a,id);}
float vein(vec2 u,float n,float s){u+=.05*vec2(fb(u,n,s+20.),fb(u,n,s+30.));float v=1.-abs(fb(u,n,s)*2.-1.)*3.2;return max(0.,v);}
vec2 H(vec2 u){int L=int(uLayer+.5);
  if(L==0){vec2 w=u+.006*vec2(vn(u,40.,1.),vn(u,40.,2.));vec3 a=vo(w,22.,3.),b=vo(w,54.,5.);float cr=smoothstep(.0,.55,a.y)*.42+smoothstep(.0,.45,b.y)*.34,po=smoothstep(.30,.04,vo(u,26.,9.).x);return vec2(cr+.24*vn(u,90.,4.)-.55*po,fb(u,5.,11.));} // pores and the fine net between them
  if(L==1){float h=0.;for(int k=0;k<3;k++){float n=k==0?9.:k==1?17.:34.;vec3 a=vo(u,n,float(k)*7.+2.);float r=.20+.32*a.z;h=max(h,(k==0?1.:k==1?.62:.36)*sqrt(max(0.,1.-a.x*a.x/r/r))*step(.25,a.z));}return vec2(h*.8+.2*fb(u,30.,3.),fb(u,4.,12.));} // warts, big and small
  if(L==2){vec2 w=u+.012*vec2(vn(u,12.,1.),vn(u,12.,2.));vec3 a=vo(w,15.,4.);float h=smoothstep(.0,.42,a.y);return vec2(h*(.75+.2*(1.-a.x))+.06*fb(u,60.,3.),a.z);} // scales
  if(L==3){float v=max(vein(u,3.,1.),max(vein(u,5.,7.)*.7,vein(u,10.,13.)*.42));return vec2(v,max(vein(u,14.,3.),vein(u,24.,8.)*.8));} // veins, and the finest ones in a
  if(L==4){float a=u.x,r=u.y;vec2 q=vec2(a+.010*vn(vec2(a,r),20.,3.),r*.022);q.x+=.006*sin(r*9.+a*50.);float f=vn(q,48.,1.)*.34+vn(q,110.,2.)*.38+vn(vec2(q.x,r*.02),230.,3.)*.28;f=smoothstep(.22,.80,f);float cy=smoothstep(.22,.05,vo(vec2(a,r*.5),13.,5.).x)*smoothstep(.2,.4,r)*smoothstep(.85,.6,r);return vec2(f-.2*cy,cy);} // iris: threads and little pits
  float a=1.-abs(fb(u,4.,2.)*2.-1.),b=fb(u,12.,6.),c=smoothstep(.0,.12,vo(u+.02*vec2(b,fb(u,9.,8.)),6.,9.).y);return vec2(a*.5+b*.4+c*.35,fb(u,8.,31.));} // stone
void main(){vec2 u=vU*.5+.5;float e=1./512.;vec2 h=H(u);float x=H(u+vec2(e,0.)).x-H(u-vec2(e,0.)).x,y=H(u+vec2(0.,e)).x-H(u-vec2(0.,e)).x;o=vec4(clamp(vec2(x,y)/(2.*e)/60.*.5+.5,0.,1.),h);}`;

const HEAD = `
uniform sampler2D uEnvH; uniform mediump sampler2DArray uDet; uniform mediump sampler3D uN3; uniform float uPx;
vec3 envh(vec3 d,float l){vec3 c=textureLod(uEnvH,vec2(.5+atan(d.x,-d.z)/TAU,acos(clamp(d.y,-1.,1.))/3.14159),max(l,uPx)).rgb;return c*c*16.;}
vec4 nz(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(uN3,(i+f+.5)/32.,0.);}
float fbm(vec3 p){return nz(p).x*.55+nz(p*2.1+3.).y*.3+nz(p*4.3+7.).z*.15;}
float sq(float x){return x*x;} float gs(float x,float w){x/=w;return exp(-x*x);}
`;
// The face as a height map, used twice: the vertex shader pushes lips and brows out, the pixel shader lights them.
const FACE = `
uniform vec4 uM,uM2,uE[4]; uniform vec4 uAct; // uAct: tongue x, tongue out, frown, unused
float mdist(vec2 q){float x=clamp(q.x,-1.,1.),k=1.-x*x,mid=-uM2.x*k*.55+uM2.w*sin(q.x*9.)*.10,sk=sqrt(k+.0004),up=mid+uM.w*k*.24+.026*sk,lo=mid-uM.w*sk*.95-.026*sk;float a=lo-q.y,b=q.y-up,h=max(.10-abs(a-b),0.);a=max(a,b)+h*h*2.5*min(1.,uM.w*3.);return max(a,(abs(q.x)-1.)*.9)+max(0.,abs(q.x)-1.)*.2;}
float faceH(vec2 p){vec2 q=(p-uM.xy)/uM.z;float d=mdist(q),W=uM.z,fade=smoothstep(1.35,.75,abs(q.x)),lw=.075+.03*smoothstep(0.,.5,uM.w);
  float h=W*(.105*gs(d-lw*1.05,lw)*fade-.05*gs(d,.028)*fade-.035*gs(d-.30,.055)*fade*step(q.y,-uM2.x*.3)); // lips, the line between them, the crease under the lower one
  float sm=max(uM2.x,0.);vec2 c=vec2(abs(q.x)-.98,q.y-.02);float an=smoothstep(-.2,.35,c.x);h+=W*sm*(.07*gs(length(c-vec2(.32,.16)),.30)-.055*gs(length(c+vec2(.12,.0))-.24,.045)*an); // cheeks and laugh lines
  h-=W*uM2.w*.03*(gs(fract(q.x*2.2)-.5,.16))*gs(d-.24,.12);
  for(int i=0;i<4;i++)if(uE[i].z>0.){float r=uE[i].z;vec2 v=(p-uE[i].xy)/r;float l=length(v)-uE[i].w;float an=atan(v.y,v.x),br=.55+.45*sin(an*3.+uE[i].x*9.)*sin(an*5.+1.3);l+=.035*sin(an*4.+uE[i].y*20.);h+=r*(.10*gs(l-.16,.16)-.042*gs(l-.40,.055)*(.25+.75*smoothstep(-.1,.8,abs(v.y)))*br-.014*gs(l-.58,.05)*smoothstep(.2,.9,-v.y)*(1.3-br)-.012*gs(l-.26,.03)*smoothstep(.3,.9,-v.y)*br);}
  h-=uAct.z*.03*(gs(abs(p.x)-.05,.02))*gs(p.y-.42,.16);
  return h;}
`;
const RBV = `
uniform mat4 uVP; uniform sampler2D uRing; uniform float uRow,uTime; uniform vec3 uEye; uniform vec4 uPos,uA,uEP[4],uEL[4],uSw,uNb[${MAXN}]; uniform vec3 uNc[${MAXN}]; uniform mat3 uT,uMR; uniform mediump sampler3D uN3;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aD;
out vec3 vP,vO,vVo; centroid out vec3 vN,vNo; out vec4 vD,vB; out vec3 vC;
float gs(float x,float w){x/=w;return exp(-x*x);}
` + FACE + `
vec4 rf(int i){return texelFetch(uRing,ivec2((i+${RAYS})%${RAYS},int(uRow)),0);}
vec4 ring(float th,out float dv){float u=fract(th/TAU+1.)*${RAYS}.;int i=int(floor(u));float f=u-floor(u);vec4 a=rf(i-1),b=rf(i),c=rf(i+1),d=rf(i+2),m=(c-a)*.5,n=(d-b)*.5,p=2.*b-2.*c+m+n,q=-3.*b+3.*c-2.*m-n;dv=((3.*p.x*f+2.*q.x)*f+m.x)*${RAYS}./TAU;return ((p*f+q)*f+m)*f+b;}
void main(){
  const vec3 L=normalize(vec3(-.55,.5,.62)); vC=vec3(0.,1.,0.); vD=aD;
  if(aP.z>50.){ // an eyelid, rolled round the eye
    int k=int(aP.z-99.5),e=k/2;float low=float(k&1),x=aP.x,rho=sqrt(max(1.-x*x,1e-4)),lt=low<.5?uEL[e].x-(.16+.34*max(0.,uEL[e].x))*x*x:-(uEL[e].y+(.2+.34*max(0.,-uEL[e].y))*x*x),t0=asin(clamp(lt/rho,-1.,1.)),v=aP.y,rad,th;vec3 n;
    float cn=smoothstep(1.,.8,abs(x)); // thinner towards the corners
    if(v<.37){float t=v/.363;rad=1.003+(.06+.075*cn)*(.5-.5*cos(t*3.1416));th=t0+.06*cn*(1.-sin(t*3.1416));float a=-cos(t*3.1416),b=-sin(t*3.1416);n=vec3(x*a,rho*sin(th)*a+cos(th)*b,rho*cos(th)*a-sin(th)*b);}
    else{float s=(v-.363)/.637;th=mix(t0+.06*cn,2.05,s*s*.4+s*.6);float fo=th-t0,g=gs(fo-.40,.10);rad=1.063+.075*cn+.03*cn*smoothstep(.45,.9,fo)-.035*cn*g;float dr=.035*cn*g*2.*(fo-.40)/.01+.0;dr=clamp(dr,-.6,.6);n=normalize(vec3(x,rho*sin(th),rho*cos(th))-vec3(0.,cos(th),-sin(th))*dr);}
    vec3 l=vec3(x,rho*sin(th),rho*cos(th))*rad;if(low>.5){l.y=-l.y;n.y=-n.y;}
    vNo=normalize(n);vN=uMR*vNo;vP=uEP[e].xyz+uMR*l*uEP[e].w;vO=vec3(uE[e].xy,.75)+l*uE[e].z;vD=vec4(1.,.35,0.,0.);vC=vec3(0.,1.,1.+v);
  } else {
    vec3 p=aP;vNo=aN;vO=aP;
    if(aP.z>.0)p+=aN*faceH(aP.xy)*smoothstep(.0,.3,aP.z)*(1.-aD.z);
#if LOOK==6
    {vec3 q=p*2.6+vec3(uTime*.10,0.,uTime*.07);float w=texture(uN3,q/32.).x+.5*texture(uN3,q*2./32.).y;p+=aN*(w-.75)*.26*(1.-smoothstep(.5,.0,length(aP.xy-uM.xy)-.3)*step(0.,aP.z));}
#endif
    p*=1.+uSw.w*vec3(1.,.55,1.)*(.6-.4*p.y); // a breath
    p+=aN*uSw.z*sin(p.y*17.-uTime*42.)*.014; // a shiver runs up the skin after a knock
    float up=max(0.,length(aP.xy)-.92);p.xy+=uSw.xy*up*up*1.5*(1.+.4*sin(aP.x*5.)); // horns, ears and stalks trail behind
    p=uT*p;vec3 m=uT*aN;
    vec3 q=vec3(p.x*uA.x-p.y*uA.y,p.x*uA.y+p.y*uA.x,p.z),n=vec3(m.x*uA.x-m.y*uA.y,m.x*uA.y+m.y*uA.x,m.z);
    float r=length(q.xy),dv;vec4 g=ring(atan(q.y,q.x),dv);float w=smoothstep(0.,.7,r),s=1.+(g.x-1.)*w,ds=dv*w;
    vec2 er=r>1e-4?q.xy/r:vec2(1,0),et=vec2(-er.y,er.x);float k=r>1.?s+(r-1.)*g.z:s*r,nr=dot(n.xy,er),nt=dot(n.xy,et);vec2 nn=er*nr/s+et*(nt-ds/s*nr)/s;
    vN=normalize(vec3(nn,n.z/uA.z));vP=uPos.xyz+vec3(er*k,q.z*uA.z)*uPos.w;vC=vec3(clamp(g.w,0.,1.)*w,r,0.);
  }
  // the others around it: they shelter, throw shadows and lend some of their colour
  float ao=0.,sh=1.;vec3 bl=vec3(0.);
  for(int i=0;i<${MAXN};i++){float R=uNb[i].w;if(R<=0.)break;vec3 v=uNb[i].xyz-vP;float d2=dot(v,v),d=sqrt(d2),c=max(0.,dot(vN,v)/d*.75+.25),f=min(1.,R*R/d2)*c;ao+=f*.75;bl+=uNc[i]*f;float b=dot(v,L);if(b>0.){float h=sqrt(max(0.,d2-b*b));sh*=mix(1.,smoothstep(R*.55,R*1.30,h),smoothstep(0.,R*.8,b));}}
  float fl=max(0.,-vN.y)*exp(-max(0.,vP.y)*1.1)*uA.w;ao+=fl*.6;
  vB=vec4(bl*.5,0.);vD.x=vD.x*exp(-ao*1.75);vB.w=sh;
  vVo=transpose(uMR)*normalize(uEye-vP);gl_Position=uVP*vec4(vP,1.);
}`;
// Living skin. Everything the light does is worked out here; the looks below only change what the creature is made of.
const FLESH = `
uniform vec4 uSk1,uSk2,uSpot,uSk3; uniform vec3 uHorn; // uSk1: relief layer, size, depth, wet  uSk2: second relief, patches  uSk3: belly, light through, veins, seed
struct Sf{vec3 N,No,op,V,Vo,T,H;float R,ao,sh,thin,horn,wet;vec3 bl;mat3 M;};
vec3 tw(vec3 n){n=n*n;n*=n;return n/(n.x+n.y+n.z);}
vec4 rel(float L,vec3 p,vec3 w,out vec3 g){vec4 a=texture(uDet,vec3(p.zy,L)),b=texture(uDet,vec3(p.xz+.37,L)),c=texture(uDet,vec3(p.xy+.71,L));g=(vec3(0.,a.y-.5,a.x-.5)*w.x+vec3(b.x-.5,0.,b.y-.5)*w.y+vec3(c.x-.5,c.y-.5,0.)*w.z)*2.;return a*w.x+b*w.y+c*w.z;}
vec3 bend(vec3 n,vec3 g,float k){return normalize(n-k*(g-n*dot(g,n)));}
vec3 lightOn(vec3 N,vec3 w,float sh,float ao,vec3 T,vec3 bl){ // window, lamp and room on soft flesh: red travels furthest
  vec3 nl=max((dot(N,LW)+w)/(1.+w),0.);nl=nl*nl*(1.3-.3*nl);vec3 s3=pow(vec3(clamp(sh,.001,1.)),mix(vec3(1.),vec3(.45,.95,1.05),min(1.,w.x*1.6)));vec3 a3=vec3(ao)/(vec3(ao)+(1.-ao)*(1.-T*.65));
  return (vec3(1.62,1.46,1.24)*nl*s3+vec3(.62,.30,.12)*pow(max(dot(N,LAMP),0.),1.3)*(.4+.6*ao)+(envh(N,8.)*.40+vec3(.040,.037,.054))*a3)*mix(vec3(1),uMood,.45)+bl*a3*.55;}
vec3 gloss(Sf s,vec3 Nc,vec3 Nr,float wet,float rough){ // a wet film on top, and the duller shine of the skin below it
  float nv=clamp(dot(Nc,s.V),0.,1.),F=.035+.42*pow(1.-nv,5.),so=clamp(pow(nv+s.ao,1.+rough*2.)-1.+s.ao,0.,1.);vec3 r=reflect(-s.V,Nc),r2=reflect(-s.V,Nr);r.y=max(r.y,-.6);
  float up=smoothstep(-.9,.1,r.y);vec3 hv=normalize(LW+s.V);float sp=pow(max(dot(Nr,hv),0.),42.)*.30+pow(max(dot(Nr,hv),0.),260.)*.8;
  return (envh(r,rough*6.)*F*wet*up*mix(.35,1.,s.sh)*so+envh(r2,5.)*(.028+.10*pow(1.-nv,3.))*so+vec3(1.,.95,.85)*sp*wet*s.sh*.55)*mix(vec3(1),uMood,.4);}
vec3 behind(vec3 N,float R,float l){return lin(textureLod(uPlate,pl(scr())+vec2(-N.x,N.y)*R*.035/uK,l).rgb)*mix(vec3(1),uMood,.8);}
vec3 shine(vec3 c,Sf s,vec3 N,float k,float cav){ // shiny ones: a film of colour like a beetle's back, turning with the light
  float nv=clamp(dot(N,s.V),0.,1.);vec3 ir=.5+.5*cos(TAU*(nv*1.35+dot(N,vec3(.3,.45,.1))+nz(s.op*1.6).x*.6+uTime*.10+vec3(0.,.33,.67)));vec3 r=envh(reflect(-s.V,N),2.6)+envh(reflect(-s.V,N),5.)*.9;
  float fl=step(.80,nz(s.op*34.).x)*pow(.5+.5*sin(uTime*3.+nz(s.op*34.+5.).y*60.),8.);
  return mix(c,(ir*ir*1.25+s.T*.12)*(r*.55+.10+.75*sq(.5+.5*dot(N,LW)))*mix(.35,1.,s.ao)*(.55+.45*cav),k)+fl*ir*2.2*k;}
vec3 flesh(Sf s){
  vec3 w=tw(s.No),g,g2;float seed=uSk3.w;vec4 a=rel(uSk1.x,s.op*uSk1.y*.5+seed,w,g),b=rel(uSk2.x,s.op*uSk2.y*.5-seed,w,g2);
  float hz=s.horn,soft=1.-hz,dp=uSk1.z*.55;vec3 gg=g*dp+g2*uSk2.z*.5;vec3 nd=s.M*(-(gg-s.No*dot(gg,s.No)))*soft;
#ifdef SOFT
  nd*=.35;
#endif
  vec3 N=normalize(s.N+nd),Nc=normalize(s.N+nd*.38),T=s.T,H=s.H,V=s.V;float nv=clamp(dot(s.N,V),0.,1.),cav=clamp(a.z*.7+b.z*.45,0.,1.2);
  float n1=nz(s.op*2.3+seed*9.).x,n2=nz(s.op*5.5+seed*5.).y,mot=(n1*.6+n2*.4-.5)*2.;
  vec3 A=pow(T,vec3(1.18))*.86;A=mix(A,A*A*.75+A*.1,clamp(uSk2.w*(.5+mot*1.1),0.,1.)); // blotches
  float be=smoothstep(.35,-.95,s.op.y+.25*n1-.12)*smoothstep(-.35,.5,s.op.z);A=mix(A,mix(A,H*vec3(.95,.86,.70),.62),uSk3.x*be);
  float bk=smoothstep(.2,1.2,s.op.y)*.5;A*=1.-bk*.35;
  if(uSpot.a>0.){vec3 q=s.op*3.1+seed*7.+.35*vec3(n1,n2,n1);float sp=nz(q).x*.62+nz(q*2.2).z*.38;float m=smoothstep(.585,.66,sp)*(1.-.75*be),rim=smoothstep(.53,.585,sp)-smoothstep(.585,.63,sp);A=mix(A,uSpot.rgb*(.6+.8*a.w),m*uSpot.a);A+=A*rim*.35*uSpot.a*(1.-be);}
  A*=mix(1.,.50+.62*cav,soft*.8);
  vec4 vv=vec4(0.);if(uSk3.z>.02){vec3 q;vv=rel(3.,s.op*.42+seed,w,q);float v=smoothstep(.15,.9,vv.z)*uSk3.z*soft;A=mix(A,A*mix(vec3(.42,.30,.52),vec3(.72,.25,.32),T.r),v*.62);A=mix(A,A*vec3(.85,.42,.42)+vec3(.015,0.,.0),smoothstep(.35,1.,vv.w)*uSk3.z*.28);}
  float tr=uSk3.y*soft,th=s.thin*soft; vec3 wr=vec3(.62,.30,.20)*(.35+tr);wr=mix(wr,wr*(T*.8+.25)*1.4,.6);
  vec3 c=A*lightOn(N,wr,s.sh,s.ao*(.72+.28*cav),T,s.bl);
  // light that went in on one side and comes out on the other
  vec3 sig=-log(clamp(T,.03,.97)),rf=refract(-V,s.N,.74);float tt=-2.*dot(rf,s.N);vec3 ex=normalize(s.N+rf*tt);float foc=pow(max(dot(ex,-LW),0.),4.)*.8+pow(max(dot(s.N,normalize(vec3(.55,-.62,.42))),0.),3.)*.5;
  vec3 bh=behind(s.N,s.R,4.6);c+=tr*exp(-sig*(.7+tt*.9))*bh*.55*(.4+.6*cav)+tr*mix(H,T,.45)*exp(-sig*.5)*foc*.42*mix(.45,1.,s.sh)*(.55+.45*s.ao);
  c+=th*mix(T,H,.35)*exp(-sig*.35)*(.30+.55*max(0.,dot(-V,LW)*.5+.5)+1.1*bh)*(.35+.25*tr)*(1.-.45*vv.z*uSk3.z);
  if(hz>0.){float ln=sin(length(s.op)*52.+n1*5.+n2*3.)*.5+.5,tip=smoothstep(1.05,1.65,length(s.op));vec3 h=mix(uHorn,uHorn*uHorn*.22,tip*.85)*(.62+.38*ln)*(.75+.5*n2);vec3 hg=normalize(s.op)*cos(length(s.op)*52.+n1*5.)*.10;vec3 hn=normalize(s.N+s.M*(-hg));c=mix(c,h*lightOn(hn,vec3(.18,.12,.08),s.sh,s.ao,uHorn,s.bl)+gloss(s,hn,hn,.35,.45),hz);}
#ifdef FOIL
  c=shine(c,s,N,.86*soft+.4*hz,cav);
#endif
  c+=gloss(s,Nc,N,s.wet*uSk1.w*soft,.06+.10*(1.-min(1.,uSk1.w)));
  c+=mix(H,vec3(1.,.95,.9),.4)*pow(1.-nv,3.5)*.10*s.ao*(.3+.7*s.sh); // the softest down, only seen at the edge
  return c;}
`;
// What each creature is made of. LOOK is the glitter number of monsters.js (100: sugar, 200 and up: the shiny versions).
const SURF = `
vec3 jelly(Sf s,float glit,float d){ // the older gummy model, now with pores, shadows and a wetter surface
  vec3 w=tw(s.No),g;vec4 a=rel(uSk1.x,s.op*uSk1.y*.5,w,g);vec3 nd=s.M*(-(g-s.No*dot(g,s.No)))*uSk1.z*d,N=normalize(s.N+nd);vec3 rf=refract(-s.V,N,.74),ro=rf*s.M;
  vec3 c=gummy(N,s.V,s.op,ro,s.T,s.H,s.R,s.ao,0.,glit)*mix(.62,1.,s.sh)+s.bl*s.T*.3;return c+gloss(s,normalize(s.N+nd*.5),N,s.wet*uSk1.w,.03)*.8;}
float vstep(float n){return smoothstep(.40,.66,n);}
#if LOOK==100
vec3 surf(Sf s){ // caster sugar, two sizes of crystal, stuck to damp jelly
  vec3 c=flesh(s);float nv=clamp(dot(s.N,s.V),0.,1.);
  for(int L=0;L<2;L++){vec3 x=mat3(.80,.36,-.48,-.6,.48,-.64,0.,.8,.6)*(s.op+(nz(s.op*5.).xyz-.5)*.10)*(L==0?19.:36.)+float(L)*9.,b=floor(x-.5);float gr=9.;vec3 id=vec3(0.),bd=vec3(0.);for(int k=0;k<8;k++){vec3 ce=b+vec3(k&1,(k>>1)&1,(k>>2)&1),r=h3(ce+3.);vec3 d=x-ce-.2-.6*r;d=abs(d)*.55+.45*length(d);float l=max(d.x,max(d.y,d.z));if(l<gr){gr=l;id=r;bd=x-ce-.2-.6*r;}}
    float on=smoothstep(.46,.40,gr)*step(L==0?.12:.30,id.x);vec3 o=(id-.5)*2.6,ab=abs(bd+o*.2),f=step(ab.yzx,ab)*step(ab.zxy,ab)*sign(bd);vec3 n=normalize(s.N*.75+s.M*(f*.75+o*.28));
    float wr=max(0.,dot(n,LW)),wv=.5+.5*dot(n,LW);vec3 r=reflect(-s.V,n);vec3 k=mix(c*1.05,vec3(.80,.84,.95),.36)*(.20+.62*wv*wv*mix(.5,1.,s.sh))*(.55+.45*s.ao)+envh(r,2.5)*.16*s.ao+envh(refract(-s.V,n,.66),4.)*.14;k+=vec3(1.,.97,.92)*smoothstep(.90,1.,dot(r,LW))*2.6*mix(.2,1.,s.sh);
    k*=.72+.28*smoothstep(.46,.25,gr);c=mix(c,k,on*(L==0?.90:.75));}
  return c;}
#elif LOOK==1||LOOK==201
vec3 surf(Sf s){ // octopus skin with a galaxy going on inside
  vec3 ro=refract(-s.Vo,s.No,.74),acc=vec3(0.);float a=1.;
  for(int i=0;i<6;i++){float t=.10+.17*float(i);vec3 q=s.op+ro*t;float n=fbm(q*2.6+vec3(0.,uTime*.03,uTime*.02)),m=nz(q*1.7+9.).y,d=smoothstep(.42,.70,n);vec3 e=mix(vec3(.035,.05,.62),vec3(.85,.05,.52),smoothstep(.42,.60,m));e=mix(e,vec3(1.,.50,.30),smoothstep(.68,.82,n));acc+=a*e*d*.50;a*=1.-d*.38;
    vec3 g=q*(9.+2.*float(i)),ce=floor(g),r=h3(ce+float(i)*7.);float l=length(g-ce-.2-.6*r);acc+=a*step(.62,r.z)*(smoothstep(.15,.0,l)*2.6+smoothstep(.34,.0,l)*.25)*(.55+.45*sin(uTime*(1.+3.*r.x)+r.y*40.))*mix(vec3(.75,.85,1.),vec3(1.,.90,.78),r.x);}
  float nv=clamp(dot(s.N,s.V),0.,1.);vec3 c=flesh(s);float in_=(1.-s.horn)*smoothstep(.05,.8,nv);c=mix(c,c*.16+vec3(.012,.006,.05)+acc*(.70+.30*s.sh)*(.45+.55*s.ao),in_*.92)+gloss(s,s.N,s.N,1.,.05)*in_*.6;
  vec3 q=s.op*13.,b=floor(q-.5);float m=9.;vec3 id;for(int k=0;k<8;k++){vec3 ce=b+vec3(k&1,(k>>1)&1,(k>>2)&1),r=h3(ce+1.);float l=length(q-ce-.2-.6*r);if(l<m){m=l;id=r;}} // colour cells open and close
  float ro_=.14+.22*id.x*(.6+.4*sin(uTime*1.3+id.y*30.));vec3 ir=.5+.5*cos(TAU*(id.z+nv*.8+vec3(0.,.33,.67)));c+=ir*smoothstep(ro_,ro_*.6,m)*step(.4,id.y)*(1.-s.horn)*(.10+.30*sq(.5+.5*dot(s.N,LW)))*mix(.5,1.,s.sh);
#if LOOK==201
  c=shine(c,s,s.N,.62,1.);
#endif
  return c;}
#elif LOOK==2||LOOK==202
vec3 surf(Sf s){ // plates of basalt drifting on molten rock
  vec3 w=tw(s.No),g,q=s.op*vec3(1.,.85,1.);vec4 a=rel(5.,s.op*.62,w,g);vec3 g2;vec4 b=rel(1.,s.op*1.7,w,g2);
  vec3 wa=vec3(nz(q*2.1).x,nz(q*2.1+5.).y,nz(q*2.1+9.).z)*.8;vec3 x=q*2.05+wa+vec3(0.,-uTime*.035,0.),bb=floor(x-.5);float m=9.,m2=9.;for(int i=0;i<8;i++){vec3 ce=bb+vec3(i&1,(i>>1)&1,(i>>2)&1);float l=length(x-ce-.12-.76*h3(ce+2.));if(l<m){m2=m;m=l;}else m2=min(m2,l);}
  float e=(m2-m)+(a.z-.5)*.10+(b.z-.4)*.05,low=smoothstep(.6,-1.1,s.op.y),pu=.8+.2*sin(uTime*1.7+nz(q*1.3).x*12.),wd=.045+.075*low+.05*smoothstep(.45,.75,nz(q*1.4+vec3(0.,uTime*.05,3.)).x);
  float cr=smoothstep(wd,wd*.15,e),ha=smoothstep(wd*4.5,wd*.6,e);vec3 nd=s.M*(-(g-s.No*dot(g,s.No))*.85-(g2-s.No*dot(g2,s.No))*.30),N=normalize(s.N+nd);
  float cav=a.z*.7+b.z*.4;vec3 A=mix(vec3(.030,.026,.028),vec3(.115,.092,.085),smoothstep(.25,.95,cav));A=mix(A,vec3(.20,.17,.155),smoothstep(.62,.8,nz(s.op*3.7).x)*.4);
  vec3 c=A*lightOn(N,vec3(.12),s.sh,s.ao*mix(.5,1.,cav),A,s.bl)*1.25;c+=gloss(s,N,N,.42,.42)*(.4+.6*cav);
  float T1=clamp(cr*(1.05+.35*low)*pu,0.,1.4);vec3 hot=vec3(2.6,.95,.18)*T1*T1+vec3(1.5,.18,.012)*T1;hot*=.72+.5*nz(q*7.+vec3(0.,-uTime*.25,0.)).y;
#if LOOK==202
  c=shine(c,s,N,.88,cav);{vec3 gq=s.op*24.,ce=floor(gq),r=h3(ce);float tw_=pow(.5+.5*sin(uTime*(3.+4.*r.x)+r.z*60.),6.);hot+=cr*tw_*step(.3,r.y)*smoothstep(.5,.1,length(gq-ce-.2-.6*r))*vec3(3.,2.8,2.3);}
#endif
  c=mix(c,hot,smoothstep(.0,.6,cr));c+=vec3(1.,.13,.012)*ha*ha*(.30+.45*low)*pu*(.35+.65*cav);c+=vec3(.75,.12,.01)*pow(1.-clamp(dot(s.N,s.V),0.,1.),2.5)*.30;return c;}
#elif LOOK==3||LOOK==203
vec3 surf(Sf s){ // precious opal: sheets of colour deep in milky stone, each flashing at its own angle
  float nv=clamp(dot(s.N,s.V),0.,1.);vec3 ro=refract(-s.Vo,s.No,.69),fl=vec3(0.),hv=normalize(LW*s.M+s.Vo);
  for(int L=0;L<3;L++){float d=.04+.17*float(L);vec3 q=(s.op+ro*d)*(3.1+1.5*float(L))+vec3(nz(s.op*3.).x,nz(s.op*3.+4.).y,0.)*.9+float(L)*7.,b=floor(q-.5);float m=9.,m2=9.;vec3 id=vec3(0.);for(int k=0;k<8;k++){vec3 ce=b+vec3(k&1,(k>>1)&1,(k>>2)&1),r=h3(ce+1.);float l=length((q-ce-.15-.7*r)*vec3(1.,.8+.5*r.x,1.));if(l<m){m2=m;m=l;id=r;}else m2=min(m2,l);}
    vec3 dir=normalize(s.No*1.2+(id-.5)*1.9);float al=dot(dir,hv),f=pow(max(0.,1.-abs(al-.80-.16*id.x)*2.1),1.6);float hue=id.z*.75+al*.9+uTime*.02;vec3 c=.5+.5*cos(TAU*(hue+vec3(0.,.33,.67)));c*=c;float gr=.7+.3*sin(dot(q,normalize(id-.5))*30.);fl+=c*f*gr*smoothstep(.0,.14,m2-m)*(1.15-.28*float(L));}
  vec3 w=tw(s.No),g;vec4 a=rel(0.,s.op*.6,w,g);float mk=fbm(s.op*1.9);vec3 A=mix(vec3(.66,.63,.74),vec3(.93,.90,.90),mk);
  vec3 c=A*lightOn(s.N,vec3(.55,.5,.5),s.sh,s.ao,vec3(.8),s.bl)*.80+behind(s.N,s.R,4.)*.08+vec3(.05,.06,.12);vec3 sig=vec3(.15,.3,.6);vec3 rf=refract(-s.V,s.N,.74);vec3 ex=normalize(s.N-2.*dot(rf,s.N)*rf);c+=vec3(1.,.66,.50)*pow(max(dot(ex,-LW),0.),4.)*.26*mix(.4,1.,s.sh)+vec3(1.,.8,.7)*s.thin*.16;
  c=c*.80;c=mix(c,c*.40,min(1.,dot(fl,vec3(.6))))+fl*(.38+.50*s.sh)*(.35+.65*s.ao)*.85;
#if LOOK==203
  c=shine(c,s,s.N,.55,1.);
#endif
  return c+gloss(s,normalize(s.N+s.M*(-g)*.05),s.N,1.35,.0)+pow(1.-nv,3.)*vec3(.55,.6,.9)*.20;}
#elif LOOK==4
vec3 surf(Sf s){vec3 q=s.op+s.No*.0;float f=q.y*.42+q.x*.22+nz(q*1.5+vec3(0.,uTime*.06,0.)).x*.55+uTime*.05;s.T=.50+.45*cos(TAU*(f+vec3(0.,.33,.67)));s.H=mix(s.T,vec3(1.),.5);vec3 c=flesh(s);float nv=clamp(dot(s.N,s.V),0.,1.);vec3 ir=.5+.5*cos(TAU*(nv*2.2+f+vec3(0.,.33,.67)));return c+ir*pow(1.-nv,2.)*.42*s.ao+ir*envh(reflect(-s.V,s.N),2.)*.10;}
#elif LOOK==6
float vap(vec3 q){return nz(q).x*.50+nz(q*2.03+3.).y*.27+nz(q*4.1+7.).z*.15+nz(q*8.3+1.).w*.08;}
vec3 surf(Sf s){ // a real storm cloud: a short walk through thick vapour, lit from the window and by its own lightning
  vec3 ro=-s.Vo,L=LW*s.M,p=s.op,acc=vec3(0.);float a=1.,ep=floor(uTime*1.35),hs=h3(vec3(ep,3.,7.)).x,ft=fract(uTime*1.35),fl=step(.5,hs)*exp(-ft*6.)*(.6+.4*sin(ft*55.));vec3 fp=vec3((hs-.75)*2.2,h3(vec3(ep)).y*1.2-.6,.35);
  float wv=.5+.5*dot(s.N,LW),nv=clamp(dot(s.N,s.V),0.,1.);
  for(int i=0;i<9;i++){float t=.01+.060*float(i);vec3 q=(p+ro*t)*2.7+vec3(uTime*.10,uTime*.02,uTime*.07);float n=vap(q),d=smoothstep(.455-.10*t,.575,n);if(d<.02)continue;float l=max(0.,vap(q+L*.30)-.42)*5.+max(0.,vap(q+L*.75)-.42)*4.;float li=exp(-l*1.35);vec3 e=mix(vec3(.022,.024,.062),vec3(1.05,.98,1.02),li*wv*wv*mix(.35,1.,s.sh)*1.15)*(.35+.65*s.ao)+vec3(.030,.032,.070)*(.5+.5*s.N.y);e+=vec3(.75,.62,1.5)*fl*exp(-length(p+ro*t-fp)*2.1)*3.4;acc+=a*e*d*.62;a*=1.-d*.62;}
  acc+=a*(vec3(.018,.018,.050)+vec3(.35,.28,.8)*fl*exp(-length(p-fp)*1.6));float bx=fp.x+(abs(fract(p.y*2.3+hs*9.)-.5)-.25)*.55+(abs(fract(p.y*5.1+hs*5.)-.5)-.25)*.24+(abs(fract(p.y*11.+hs)-.5)-.25)*.08,bo=abs(p.x-bx);acc+=(vec3(2.2,2.,3.)*smoothstep(.026,.0,bo)+vec3(.55,.45,1.3)*exp(-bo*11.))*fl*step(p.y,.8)*(.35+.65*a);
  return acc*mix(vec3(1),uMood,.4)+s.bl*.25+vec3(.55,.55,.75)*pow(1.-nv,2.2)*.34*s.ao*(.4+wv);}
#elif LOOK==7||LOOK==207
vec3 surf(Sf s){ // old gold: hammered, rubbed bright on the bumps, dark in the creases
  vec3 w=tw(s.No),g,g2,x=s.op*4.6,b=floor(x-.5);float m=9.;vec3 mv=vec3(0.);for(int i=0;i<8;i++){vec3 ce=b+vec3(i&1,(i>>1)&1,(i>>2)&1),d=x-ce-.15-.7*h3(ce+2.);float l=dot(d,d);if(l<m){m=l;mv=d;}}
  vec4 a=rel(5.,s.op*.55,w,g),f=rel(0.,s.op*2.3,w,g2);vec3 nd=mv*.17-g*.08-g2*.04;nd=s.M*(nd-s.No*dot(nd,s.No));vec3 N=normalize(s.N+nd);float nv=clamp(dot(N,s.V),0.,1.),wear=smoothstep(.2,.75,m)*.5+(1.-s.ao)*1.1+smoothstep(.55,.8,nz(s.op*2.7).x)*.35,ro=.10+.28*clamp(wear,0.,1.)+.10*f.w;
  vec3 r=reflect(-s.V,N);float so=clamp(pow(nv+s.ao,2.)-1.+s.ao,0.,1.);vec3 e=envh(r,ro*7.)*.95+envh(r,5.5)*.75+vec3(.05);e*=mix(.30,1.,so)*mix(.55,1.,s.sh);e*=mix(vec3(1),uMood,.45);vec3 F0=mix(vec3(1.,.60,.13),vec3(1.,.70,.25),f.w),F=F0+(1.-F0)*pow(1.-nv,5.);
  vec3 c=e*F*1.45+vec3(1.,.55,.08)*sq(max(0.,.5+.5*dot(N,LW)))*.42*mix(.5,1.,s.sh)+vec3(1.,.38,.03)*.06;c=mix(c,vec3(.085,.040,.012)*(.4+lightOn(N,vec3(.2),s.sh,s.ao,vec3(.5),s.bl)),clamp(wear-.35,0.,.72));c+=s.bl*F0*.7;
#if LOOK==207
  c=shine(c,s,N,.60,1.);
#endif
  return c;}
#elif LOOK==8
vec3 surf(Sf s){vec3 c=flesh(s);float pu=.55+.45*sin(uTime*9.),nv=clamp(dot(s.N,s.V),0.,1.);vec3 w=tw(s.No),g;vec4 v=rel(3.,s.op*.42+uSk3.w,w,g);float co=exp(-dot(s.op.xy-vec2(0,-.1),s.op.xy-vec2(0,-.1))*2.4);c+=vec3(1.5,.30,.03)*co*(.12+.42*pu)*(1.-.6*pow(1.-nv,1.))*(1.-.65*v.z)*(.6+.4*fbm(s.op*3.-vec3(0.,uTime*.4,0.)))*1.6;return c+vec3(2.6,1.1,.25)*smoothstep(1.16,1.3,s.op.y)*(.6+.5*pu);}
#elif LOOK==5||LOOK==14
#if LOOK==14
vec3 surf(Sf s){return jelly(s,14.,.12);}
#else
vec3 surf(Sf s){ // a tank of water: the surface stays level however it rolls, light plays on the pebbles, and the fish are fish
  vec2 wp=gW.xy;float tq=uTime,su=.34+.040*sin(wp.x*4.+tq*2.6)+.022*sin(wp.x*9.-tq*3.7)+.008*sin(wp.x*21.+tq*6.),y=wp.y,nv=clamp(dot(s.N,s.V),0.,1.),wv=.5+.5*dot(s.N,LW),px=fwidth(y)+.003;
  vec3 air=lin(textureLod(uPlate,pl(scr())+vec2(-s.N.x,s.N.y)*s.R*.030/uK,1.8).rgb)*mix(vec3(1),uMood,.8)*vec3(.88,.96,1.)+vec3(.10,.14,.16)*pow(1.-nv,2.)+vec3(.035,.05,.055)*wv;
  float dw=clamp((su-y)/1.3,0.,1.),th=nv;vec3 q3=vec3(gW.xy*vec2(1.,.8)+s.N.xy*.25,0.);
  float ca=pow(1.-abs(nz(vec3(q3.xy*4.2,tq*.55)).x-.5)*2.,8.)+pow(1.-abs(nz(vec3(q3.xy*5.1+4.,tq*.7+9.)).y-.5)*2.,8.);
  vec3 bk=lin(textureLod(uPlate,pl(scr())+vec2(s.N.x,-s.N.y)*s.R*.055/uK,3.).rgb)*mix(vec3(1),uMood,.8);vec3 wa=bk*exp(-vec3(3.2,.75,.32)*(.35+.9*th))*.9+mix(vec3(.02,.36,.52),vec3(.0,.055,.20),dw)*(.35+.95*wv*wv*mix(.45,1.,s.sh));wa+=vec3(.30,.85,.90)*ca*.16*(1.-dw*.6)*(.3+wv);
  float ray=pow(max(0.,nz(vec3((wp.x+wp.y*.55)*3.5,tq*.15,2.)).x-.35),1.5);wa+=vec3(.35,.8,.9)*ray*.35*(1.-dw);
  float bed=-.70+.05*sin(wp.x*5.)+.03*sin(wp.x*13.);{vec2 g=wp*vec2(9.,11.),b=floor(g-.5);float m=9.,m2=9.;vec2 mv;vec3 id;for(int i=0;i<4;i++){vec2 ce=b+vec2(i&1,i>>1);vec3 r=h3(vec3(ce,4.));vec2 d=g-ce-.2-.6*r.xy;float l=length(d);if(l<m){m2=m;m=l;mv=d;id=r;}else m2=min(m2,l);}vec3 pc=mix(mix(vec3(.55,.42,.28),vec3(.62,.60,.55),id.z),vec3(.28,.22,.20),step(.7,id.x));vec3 pn=normalize(vec3(mv*1.3,.7));vec3 pe=pc*(.22+.80*max(0.,dot(pn,LW))+ca*.30)*(.35+.65*smoothstep(.0,.30,m2-m))*vec3(.60,.86,.95);wa=mix(wa,pe,smoothstep(.02,-.02,y-bed)*.92);}
  for(int i=0;i<4;i++){float f=float(i),dir=mod(f,2.)<.5?1.:-1.,a=tq*(.34+.07*f)*dir+f*2.1;vec2 p=vec2(cos(a)*(.44+.06*f),-.50+.20*f+.04*sin(tq*1.3+f*2.)),d=wp-p;d.x*=-sign(sin(a))*dir;float z=.5+.5*sin(a+1.57),sc=mix(.85,1.25,z);d/=sc;d.x/=mix(.35,1.,smoothstep(.0,.5,abs(sin(a))));if(dot(d,d)>.06)continue; // goldfish: they turn at the glass, their tails sweep
    float u=clamp((d.x+.13)/.26,0.,1.),h=.013+.060*pow(max(0.,sin(3.1416*pow(u,.8))),.75),wg=.034*sin(tq*8.+f*2.)*smoothstep(-.04,-.2,d.x),yy=d.y-wg;
    float fb=max(abs(d.y)-h,abs(d.x)-.13),tl=max(max(abs(yy)-.012-(-d.x-.1)*.85,d.x+.1),-d.x-.185-abs(yy)*.6),fn=max(length((d-vec2(-.02,.055))/vec2(.07,.045))-1.,-d.y+.03)*.045,bf=(length((d-vec2(.0,-.06))/vec2(.035,.028))-1.)*.03;
    vec3 me=f<.5?vec3(1.,.30,.03):f<1.5?vec3(1.,.55,.08):f<2.5?vec3(.95,.86,.78):vec3(1.,.22,.04);float pat=smoothstep(.5,.6,nz(vec3(d*17.,f*7.)).x);me=f>1.5&&f<2.5?mix(me,vec3(1.,.25,.03),pat):mix(me,vec3(1.,.80,.62),smoothstep(.2,-.9,d.y/h)*.7);
    float li=smoothstep(-h,h*.8,d.y),hl=(d.y-h*.45)/.014;wa=mix(wa,me*(.62+.16*sin(yy*230.))*(.5+.6*wv)+.06,smoothstep(px,-px,min(tl,min(fn,bf)))*.62);
    vec3 bd=me*(.22+.85*li)*(.55+.7*wv)+vec3(1.,.95,.85)*exp(-hl*hl)*.40*smoothstep(.0,.3,u);bd*=.80+.34*smoothstep(.1,.9,sin(d.x*125.+3.*cos(d.y*115.))*cos(d.y*115.))*step(d.x,.045);bd*=1.-.40*smoothstep(.008,.0,abs(length(d-vec2(.11,.0))-.065))*step(d.x,.08);
    float ey=length(d-vec2(.084,.016));bd=mix(bd,vec3(.85,.62,.2),smoothstep(.022,.017,ey));bd=mix(bd,vec3(.01),smoothstep(.014,.010,ey));bd+=smoothstep(.006,.003,length(d-vec2(.088,.021)));wa=mix(wa,mix(wa,bd,.70+.30*z),smoothstep(px,-px,fb));}
  for(int i=0;i<9;i++){float f=float(i),r=.010+.012*fract(f*.37);vec2 b=vec2(-.55+.045*sin(tq*2.+f*2.)+.02*f*.5,-.75+fract(tq*(.22+.03*mod(f,3.))+f*.211)*1.05);float l=length(wp-b)/r;if(l<1.&&b.y<su)wa+=vec3(.7,.95,1.)*(smoothstep(.6,.95,l)*.55+smoothstep(.45,.2,length((wp-b)/r+vec2(.35,-.4))));} // air from the pump
  float un=smoothstep(px,-px,y-su),bkS=su+.11;vec3 c=mix(air,wa,un);float to=smoothstep(.0,.015,y-su)*smoothstep(bkS+.01,bkS-.02,y);c=mix(c,mix(vec3(.10,.42,.50),vec3(.55,.85,.90),nz(vec3(wp.x*7.,y*22.,tq*.8)).x)*(.35+.6*wv),to*.62);c+=vec3(.75,1.,1.)*gs(y-su,.010)*.55+vec3(.4,.6,.6)*gs(y-bkS,.006)*.20;
  c*=(.45+.55*s.ao);c+=vec3(.35,.7,.85)*pow(1.-nv,3.)*.22+s.bl*.25;return c+gloss(s,s.N,s.N,1.5,0.);}
#endif
#elif LOOK==16
vec3 surf(Sf s){ // cherry soda behind wet skin, under a thick head of real foam
  float tq=uTime,fo=.60+.05*sin(s.op.x*7.+tq*1.4)+.04*sin(s.op.x*13.-tq*2.),k=smoothstep(-.02,.03,s.op.y-fo+(nz(s.op*14.).x-.5)*.09);vec3 c=vec3(0.);
  if(k<1.){c=flesh(s);vec3 ro=refract(-s.Vo,s.No,.74);for(int L=0;L<4;L++){float fl=float(L),sz=4.6+2.6*fl;vec2 g=(s.op.xy+ro.xy*(.06+.16*fl))*sz;g.y-=tq*(1.1+.7*fl);g.x+=.18*sin(g.y*.9+fl*2.);vec2 ce=floor(g);vec3 r=h3(vec3(ce,fl*9.+2.));vec2 e=g-ce-.3-.4*r.xy;float rd=.10+.16*r.z*r.z,q=length(e)/rd;if(r.x>.30&&q<1.){vec3 n=normalize(vec3(e/rd,sqrt(1.-q*q)));c+=(envh(reflect(vec3(0.,0.,-1.),n),2.5)*(.05+.7*pow(1.-n.z,3.))+vec3(1.,.80,.86)*smoothstep(.75,.97,q)*.30*(.4+.6*max(0.,dot(n,-LW)))+vec3(1.)*pow(max(0.,dot(n,normalize(LW+vec3(0.,0.,1.)))),60.))*(1.-.18*fl)*smoothstep(1.,.93,q);}}}
  if(k>0.){vec3 n=s.No*.0,A=vec3(.98,.93,.91);float sh=1.;for(int L=0;L<3;L++){vec3 x=s.op*(L==0?7.:L==1?15.:31.)+float(L)*5.+(nz(s.op*6.+float(L)*3.).xyz-.5)*1.1;x.y-=tq*.10*float(L+1);vec3 b=floor(x-.5);float m=9.;vec3 mv;for(int i=0;i<8;i++){vec3 ce=b+vec3(i&1,(i>>1)&1,(i>>2)&1),r=h3(ce+5.),d=x-ce-.2-.6*r;float l=length(d)/(.55+.45*r.x);if(l<m){m=l;mv=d;}}n+=mv*(L==0?.75:L==1?.55:.30);sh*=1.-(L==0?.30:.20)*smoothstep(.45,.95,m);}
    vec3 N=normalize(s.N+s.M*(n-s.No*dot(n,s.No))*.42);vec3 f=A*lightOn(N,vec3(.95,.75,.72),s.sh,s.ao*sh,A,s.bl)*mix(1.,sh,.55)*1.12+gloss(s,N,N,.7,.1);c=mix(c,f,k);}
  return c;}
#elif LOOK==10
vec3 surf(Sf s){ // cut mirror tiles in grout, scuffed and dusty
  vec3 d=normalize(s.op);float la=asin(clamp(d.y,-1.,1.)),n1=15.,li=floor(la/3.14159*n1),lc=(li+.5)*3.14159/n1,m=max(5.,floor(30.*cos(lc))),an=atan(d.x,d.z)/TAU*m,ai=floor(an),ac=(ai+.5)/m*TAU;vec3 cd=vec3(cos(lc)*sin(ac),sin(lc),cos(lc)*cos(ac)),r=h3(vec3(li,ai,5.));vec3 tn=normalize(s.N+s.M*((cd-d)*1.0+(r-.5)*.20)),re=reflect(-s.V,tn);
  vec2 e=abs(vec2(fract(an),fract(la/3.14159*n1))-.5);float ed=max(e.x,e.y),gp=smoothstep(.475,.43,ed),be=smoothstep(.36,.43,ed)*gp;float du=smoothstep(.45,.75,fbm(s.op*3.))*.35;
  vec3 hue=.5+.5*cos(TAU*(r.y+uTime*.18+vec3(0,.33,.67)));vec3 E=envh(re,.8)*1.1+envh(re,4.6)*.75+behind(tn,s.R*2.,3.)*.25+hue*(.05+.22*step(.82,r.z));vec3 c=mix(E*vec3(.93,.95,1.),vec3(.30,.28,.27)*lightOn(tn,vec3(.2),s.sh,s.ao,vec3(.5),s.bl),du*.5);c+=be*(envh(normalize(re+s.N*.4),2.)*.6+.06);c+=pow(.5+.5*sin(uTime*2.4+r.x*40.),18.)*hue*1.2;
  vec3 gr=vec3(.045,.042,.05)*lightOn(s.N,vec3(.2),s.sh,s.ao,vec3(.4),s.bl);return mix(gr,c*mix(.40,1.,s.ao)*mix(.6,1.,s.sh),gp)+s.bl*.15;}
#elif LOOK==17
vec3 surf(Sf s){vec3 w=tw(s.No),g,g2;vec4 a=rel(0.,s.op*1.6,w,g),f=rel(5.,s.op*.8,w,g2);vec3 nd=s.M*(-(g*.16+g2*.10)),N=normalize(s.N+nd);vec3 A=mix(vec3(.72,.52,.36),vec3(.93,.80,.64),fbm(s.op*2.2));
  for(int k=0;k<2;k++){float z=k==0?4.2:9.;vec3 q=s.op*z+nz(s.op*z*2.).xyz*.35,b=floor(q-.5);for(int i=0;i<8;i++){vec3 ce=b+vec3(i&1,(i>>1)&1,(i>>2)&1),r=h3(ce+float(k)*7.);float l=length(q-ce-.2-.6*r),ww=.06+.26*r.x*r.x*r.x+.05*r.y;A=mix(A,vec3(.30,.13,.06),smoothstep(ww,ww*.55,l)*(k==0?.8:.55));}}
  A*=.80+.25*a.z;return A*lightOn(N,vec3(.32,.2,.14),s.sh,s.ao,A,s.bl)*.95+gloss(s,N,N,.25,.5)+A*vec3(1.,.55,.3)*pow(1.-clamp(dot(s.N,s.V),0.,1.),2.)*.08;}
#else
vec3 surf(Sf s){return flesh(s);}
#endif
`;
// The inside of the mouth: a short walk into a wet cave with gums, teeth and a tongue. x, y in mouth widths, z going in.
const MOUTH = `
float tooth(vec3 p,vec3 c,vec3 h,float r){vec3 q=abs(p-c)-h+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
vec2 mo(vec3 p){float x=p.x,k=max(0.,1.-x*x),op=uM.w,m0=-uM2.x*.55,mid=-uM2.x*k*.55,up=mid+op*k*.24,lo=mid-op*sqrt(k)*.95,ar=.36*x*x;vec2 r=vec2(9.,0.);
  vec3 q=(p-vec3(0.,m0*.75-op*.30,.18))/vec3(1.42,.42+1.05*op,1.25);float wall=(1.-length(q))*min(1.1,.42+1.05*op);r=vec2(wall,0.);
  float gu=length(vec2(p.y-up-.035,p.z-.17-ar))-.085;if(gu<r.x)r=vec2(gu,1.);gu=length(vec2(p.y-lo+.02,p.z-.19-ar))-.075;if(gu<r.x)r=vec2(gu,1.);
  vec3 t=p-vec3(.05+uAct.x*.30,lo+.10+.10*op+uAct.y*.30*op-.10*p.z,.66-uAct.y*.35);float tg=(length(t/vec3(.60,.15+.13*op,.56))-1.)*(.15+.13*op);tg+=.035*gs(t.x,.06)*smoothstep(.4,-.2,t.z);if(tg<r.x)r=vec2(tg,2.);
  float te=9.,s=min(1.,op*1.6+.25);
  if(uM2.y>2.5){for(float i=-2.;i<3.;i++){float c=i*.20;te=min(te,tooth(p,vec3(c,up-.05*s,.13+.36*c*c),vec3(.088,.12*s,.05),.04));}}
  else if(uM2.y>1.5){float c=clamp(floor(x*3.6+.5),-3.,3.)/3.6,l=.32*s*(1.-.45*abs(c));vec3 z=p-vec3(c,up+.03,.13+.36*c*c);float h=clamp(-z.y/l,0.,1.);te=(length(vec2(z.x,z.z*1.1))-mix(.118,.012,pow(h,1.25)))*.8;te=max(te,max(z.y-.02,-z.y-l));c=clamp(floor(x*3.6)+.5,-2.5,2.5)/3.6;l=.18*s;z=p-vec3(c,lo-.02,.20+.36*c*c);h=clamp(z.y/l,0.,1.);te=min(te,max((length(z.xz)-mix(.095,.012,h))*.8,z.y-l));}
  else if(uM2.y>.5){float a=abs(x);te=tooth(vec3(a,p.yz),vec3(.142,up-.11*s,.115),vec3(.132,.20*s,.055),.052);te=min(te,tooth(vec3(a,p.yz),vec3(.375,up-.05*s,.175),vec3(.098,.13*s,.05),.045));te=min(te,tooth(vec3(a,p.yz),vec3(.565,up-.02*s,.245),vec3(.085,.11*s,.05),.045));}
  if(te<r.x)r=vec2(te,3.);return r;}
vec3 mouthIn(vec2 q,Sf s){
  vec3 d=vec3(-s.Vo.xy,max(s.Vo.z,.34));d=normalize(d);vec3 p=vec3(q,.0);vec2 r=vec2(1.,0.);float t=0.;for(int i=0;i<20;i++){r=mo(p+d*t);if(r.x<.008||t>2.2)break;t+=max(r.x*.95,.012);}p+=d*t;
  vec2 e=vec2(.012,0.);vec3 n=vec3(mo(p+e.xyy).x-mo(p-e.xyy).x,mo(p+e.yxy).x-mo(p-e.yxy).x,mo(p+e.yyx).x-mo(p-e.yyx).x);n=normalize(n+1e-5);vec3 no=vec3(n.xy,-n.z);
  float op=clamp(uM.w,0.,1.),dep=p.z;vec3 A,wr=vec3(.5,.2,.15);float wet=1.,bump=texture(uDet,vec3(p.xz*1.9,1.)).z;
  if(r.y>2.5){A=mix(vec3(.93,.87,.74),vec3(.80,.66,.42),smoothstep(.0,.13,abs(p.y-(-uM2.x*(1.-p.x*p.x)*.55+uM.w*(1.-p.x*p.x)*.24)-.0)*-1.+.10));wr=vec3(.35,.3,.25);}
  else if(r.y>1.5){A=mix(vec3(.74,.17,.19),vec3(.84,.36,.35),bump*.7);no=normalize(no+vec3(texture(uDet,vec3(p.xz*1.9,1.)).xy-.5,0.).xzy*.5);wr=vec3(.6,.22,.18);}
  else if(r.y>.5){A=vec3(.70,.20,.21);}else{A=mix(vec3(.46,.07,.08),vec3(.10,.008,.014),smoothstep(.15,.95,dep));A*=.7+.5*bump;}
  A=mix(A,A*(s.T*.6+.4),r.y>2.5?.0:.45);vec3 N=normalize(s.M*no);float occ=exp(-dep*2.5)*(.40+.60*op)*(1.-.75*max(no.y,0.)*smoothstep(.15,.7,dep)),upl=smoothstep(.0,.35,(-uM2.x*(1.-p.x*p.x)*.55+uM.w*.24)-p.y+.10);
  vec3 c=A*lightOn(N,wr,min(1.,occ*1.4*(.35+.65*upl))*s.sh,occ*s.ao,A,s.bl);vec3 re=reflect(-s.V,N);float F=.04+.5*pow(1.-clamp(dot(N,s.V),0.,1.),4.);c+=(envh(re,1.6)*F*1.5+vec3(1.,.95,.88)*pow(max(dot(N,normalize(LW+s.V)),0.),110.)*.9)*occ*(r.y<.5?.45:1.);return c;}
void lips(inout Sf s,vec2 q,float d){float l=gs(d-.07,.10)*smoothstep(1.30,.85,abs(q.x));s.wet*=1.+.7*l;s.T=mix(s.T,s.T*vec3(.92,.50,.52)+vec3(.05,.0,.012),l*.55);s.ao*=1.-.62*gs(d,.045)*smoothstep(1.2,.8,abs(q.x));}
`;
const RBF = `
uniform vec3 uTint,uHot; uniform vec4 uFx,uA,uPos; uniform mat3 uMR;
in vec3 vP,vO,vVo; centroid in vec3 vN,vNo; in vec4 vD,vB; in vec3 vC; out vec4 o;
void main(){
  vec3 N=normalize(vN),V=normalize(uEye-vP);if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.02);
  if(uFx.w>.75){vec3 c=vec3(.055,.03,.03)+env(reflect(-V,N),1.5)*(.03+.3*pow(1.-clamp(dot(N,V),0.,1.),4.));o=vec4(outc(c),1);return;}
  float lid=step(.5,vC.z);vec3 No=normalize(vNo),Vo=normalize(vVo);float ao=vD.x*(1.-.66*vC.x*smoothstep(.62,1.02,vC.y)*(1.-.55*max(N.z,0.)));
  float d=9.;vec2 q=vec2(9.);
  if(lid<.5&&vO.z>.05){
    float e=.010,h=faceH(vO.xy);vec3 g=vec3(faceH(vO.xy+vec2(e,0.))-h,faceH(vO.xy+vec2(0.,e))-h,0.)/e*smoothstep(.05,.3,vO.z)*max(No.z,.15)*(1.-vD.z);vec3 nd=-(g-No*dot(g,No));float nl=length(nd);nd*=min(1.,1.6/max(nl,1e-3));No=normalize(No+nd);N=normalize(N+uMR*nd);if(dot(N,V)<.02)N=normalize(N-V*(dot(N,V)-.03));
    q=(vO.xy-uM.xy)/uM.z;d=mdist(q);float ey=0.;for(int i=0;i<4;i++)if(uE[i].z>0.)ey=max(ey,gs(max(0.,length(vO.xy-uE[i].xy)/uE[i].z-1.06),.15));ao*=1.-.55*ey;
  }
  gW=(vP-uPos.xyz)/uPos.w;Sf s=Sf(N,No,vO,V,Vo,uTint,uHot,uPos.w,ao,vB.w,vD.y,vD.z,1.,vB.rgb,uMR);
  if(lid>.5){float v=vC.z-1.;s.T=mix(s.T,s.T*vec3(.95,.62,.62)+vec3(.035,.0,.01),smoothstep(.40,.08,v));s.wet=1.+1.5*smoothstep(.22,.05,v);s.ao*=mix(.45,1.,smoothstep(.0,.16,v));}
  else if(q.x<8.){for(float k=-1.;k<2.;k+=2.){float b=length((q-vec2(k*1.45,.22))*vec2(1.,1.25));s.T=mix(s.T,s.T*vec3(1.,.55,.55)+vec3(.10,.0,.02),uM2.z*.55*smoothstep(.75,.0,b));}lips(s,q,d);}
  float px=max(fwidth(d),1e-4),m=smoothstep(px*.9,-px*.9,d);vec3 c=vec3(0.);
  if(m<.999){c=surf(s);
    if(uFx.w>.05){vec3 w=tw(No),g;vec4 a=rel(5.,vO*.7,w,g),b=rel(0.,vO*1.9,w,g);float nv=clamp(dot(N,V),0.,1.),k=clamp(uFx.w*1.15,0.,1.),f=a.z*.6+b.z*.4;
#if LOOK==17
      float lv=floor(uFx.w*5.+.5);vec3 x=vO*2.3+(nz(vO*7.).xyz-.5)*.7,bb=floor(x-.5);float m1=9.,m2=9.;for(int i=0;i<8;i++){vec3 ce=bb+vec3(i&1,(i>>1)&1,(i>>2)&1);float l=length(x-ce-.1-.8*h3(ce+2.));if(l<m1){m2=m1;m1=l;}else m2=min(m2,l);}float reach=smoothstep(.5*lv+.25,.5*lv-.05,length(vO.xy-vec2(.25,.45))),e=(m2-m1)/max(reach,.01),wd=.045+.008*lv;c=mix(c,vec3(.10,.04,.02),smoothstep(wd*1.8,wd,e)*reach);c+=vec3(1.9,.95,.22)*smoothstep(wd,.0,e)*reach*(.8+.2*sin(uTime*5.));
#else
      vec3 fr=vec3(.55,.76,.92)*lightOn(normalize(N+uMR*(-g)*.5),vec3(.4),s.sh,s.ao,vec3(.7),s.bl)*.75+envh(reflect(-V,N),4.)*.10;c=mix(c,fr+smoothstep(.55,.9,f)*.14,k*(.42+.5*smoothstep(.25,.7,f)));
#endif
    }}
  if(m>.001){vec3 mc;if(uM.w>.035){mc=mouthIn(q,s);float sd=smoothstep(.0,.13,-d);mc*=mix(.16,1.,sd);}else mc=c*.12+vec3(.02,.0,.004);c=mix(c,mc,m);}
  if(uM2.y>2.5&&lid<.5&&vO.z>.05){ // tusks, always out, growing up from the lower lip
    float k=1.-min(1.,q.x*q.x),lo=-uM2.x*k*.55-uM.w*sqrt(max(k,0.))*.95,h=(q.y-lo+.16)/.80,cx=.56+.05*h*h,hw=.135*pow(max(0.,1.-h),.62)*smoothstep(-.02,.12,h),dx=(abs(q.x)-cx);float te=(abs(dx)-hw);float a=smoothstep(px,-px,te)*step(0.,h)*step(h,1.);
    c*=1.-.45*gs(max(te,0.),.09)*step(-.05,h)*step(h,1.05);
    if(a>0.){float nx=clamp(dx/max(hw,.01),-1.,1.);vec3 no=normalize(vec3(nx*sign(q.x),.18,sqrt(max(0.,1.-nx*nx))+.12)),tn=normalize(uMR*no);vec3 A=mix(vec3(.60,.42,.22),vec3(.93,.87,.74),smoothstep(.0,.55,h))*(.93+.07*sin(q.y*46.+nx*5.+sin(q.y*17.)*2.))*(1.-.25*smoothstep(.5,1.,abs(nx)));vec3 tc=A*lightOn(tn,vec3(.35,.28,.2),s.sh,s.ao*(.45+.55*smoothstep(0.,.3,h)),A,s.bl)+gloss(s,tn,tn,1.,.12);c=mix(c,tc,a);}}
  c=mix(c,vec3(1.,.95,.86)*1.25,uFx.z*(.22+.65*pow(1.-clamp(dot(N,V),0.,1.),1.5)));
  o=vec4(outc(c),1);
}`;
const REV = `
uniform mat4 uVP; layout(location=0) in vec3 aP; layout(location=1) in vec4 iPos; layout(location=2) in vec4 iLook; layout(location=3) in vec4 iTint; layout(location=4) in vec4 iIris; layout(location=5) in vec4 iTurn; layout(location=6) in vec4 iPup;
out vec3 vN,vP; flat out vec4 vL,vT,vI,vX; flat out mat3 vM;
void main(){float c=cos(iTint.w),s=sin(iTint.w),cy=cos(iTurn.x),sy=sin(iTurn.x),cp=cos(iTurn.y),sp=sin(iTurn.y);mat3 Y=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy),X=mat3(1.,0.,0.,0.,cp,-sp,0.,sp,cp),Z=mat3(c,s,0.,-s,c,0.,0.,0.,1.);vM=Z*Y*X;vN=aP;
  vec2 lk=clamp(iLook.xy,-.72,.72);vec3 g=vec3(lk,sqrt(max(.1,1.-dot(lk,lk))));float b=1.+.10*smoothstep(.80,1.,dot(aP,normalize(g))); // the lens stands out a little
  vP=iPos.xyz+vM*aP*iPos.w*b;vL=iLook;vT=iTint;vI=iIris;vX=vec4(iTurn.zw,iPup.xy);gl_Position=uVP*vec4(vP,1.);}`;
const REF = `
in vec3 vN,vP; flat in vec4 vL,vT,vI,vX; flat in mat3 vM; out vec4 o; // vX: seed, shade, pupil wide, pupil tall
void main(){
  vec3 n=normalize(vN),V=normalize(uEye-vP),v=normalize(V*vM),L=LW*vM;vec2 lk=clamp(vL.xy,-.72,.72);vec3 g=normalize(vec3(lk,sqrt(max(.1,1.-dot(lk,lk)))));vec3 T=vT.rgb;
  float cg=dot(n,g),an=acos(clamp(cg,-1.,1.)),e=max(fwidth(an),.004),IR=.70;vec3 out_=n-g*cg;
  float cor=smoothstep(IR+.10,IR-.12,an);vec3 nc=normalize(n+out_*.42*cor-out_*.55*gs(an-IR-.02,.09)); // the lens bulges, with a dip where it meets the white
  float lt=vL.z-(.16+.34*max(0.,vL.z))*n.x*n.x,lb=vL.w+(.2+.34*max(0.,-vL.w))*n.x*n.x,top=max(0.,lt-n.y),bot=max(0.,n.y-lb);float shd=smoothstep(-.02,.34,top)*(.45+.55*smoothstep(-.02,.12,bot));float cas=smoothstep(-.05,.30,top-.10*L.y); // shade from both lids
  // the white: never quite white, pink and veined at the edges, wet
  float rim=1.-clamp(g.z*0.+n.z,0.,1.);vec2 vu=n.xy*.33+vX.x;vec4 ve=texture(uDet,vec3(vu,3.));float far=smoothstep(IR+.05,1.35,an);
  vec3 W=mix(vec3(.93,.90,.85),vec3(.86,.68,.60),far*.6);W=mix(W,vec3(.62,.07,.06),(smoothstep(.30,.95,ve.z)*.75+smoothstep(.45,1.,ve.w)*.35)*far*(1.-e*8.));W=mix(W,T*.6,.03+.22*rim*rim);
  vec3 N=normalize(vM*n);float sh=cas*vX.y;vec3 c=W*lightOn(N,vec3(.45,.28,.22),sh,shd*(.6+.4*vX.y),W,vec3(0.))*.98+W*.035;
  // the iris, seen through the lens
  vec3 rd=refract(-v,nc,.75);float h=cos(IR)-.07;float t=(dot(n,g)-h)/max(.12,-dot(rd,g));vec3 hp=n+rd*max(t,0.);vec3 rel_=hp-g*dot(hp,g),ux=normalize(cross(vec3(0.,1.,0.),g)),uy=cross(g,ux);vec2 iq=vec2(dot(rel_,ux),dot(rel_,uy))/sin(IR);float rr=length(iq);
  float pu=clamp(vI.w/.72,.12,.80);vec2 pq=iq/vX.zw;float pr=length(pq)-pu+.012*sin(atan(iq.y,iq.x)*9.+vX.x*20.);float ia=atan(iq.y,iq.x)/TAU+.5,rn=clamp((rr-pu*.8)/(1.-pu*.8),0.,1.);
  vec4 fi=textureGrad(uDet,vec3(ia+vX.x,rn*.8+.1,4.),vec2(dFdx(iq.x),0.)*.3,vec2(0.,dFdy(iq.y))*.3);float fb=clamp(fi.z*1.5-.12,0.,1.3);
  vec3 I=vI.rgb;I=mix(I,I*I*1.3+.02,.45);vec3 ic=I*(.20+1.05*fb*fb);ic=mix(ic,mix(I,vec3(.95,.62,.24),.38)*(.22+.90*fb),gs(rn-.14,.15)*.62);ic*=1.-.40*fi.w;ic*=.80+.35*nz(vec3(iq*3.,vX.x*9.)).x;ic*=mix(1.,.16,smoothstep(.72,1.02,rr));
  float ca=pow(max(0.,dot(normalize(iq+1e-4),-normalize(L.xy))),2.)*smoothstep(.15,.75,rr);ic*=(.42+.75*max(0.,L.z*.6+.4))*mix(.35,1.,sh)*1.25+ca*2.3*sh+.18;ic*=.35+.65*shd;
  float pm=smoothstep(.035+e,-.02-e,pr);ic=mix(ic,vec3(.006,.004,.008),pm);ic+=vec3(.20,.03,.01)*pm*pow(max(0.,dot(v,g)),30.)*.10;
  float im=smoothstep(IR+.035+e,IR-.045-e,an);c=mix(c,ic,im);c*=1.-.45*gs(an-IR-.015,.05); // soft dark ring where white meets colour
  // everything reflected in the wet surface: window, lamp, room, cut off by the lids
  vec3 Nc=normalize(vM*nc),r=reflect(-V,Nc);float nv=clamp(dot(Nc,V),0.,1.),F=.045+.7*pow(1.-nv,5.);vec3 ro=reflect(-v,nc);float cut=smoothstep(-.02,.16,lt-n.y)*smoothstep(-.02,.10,n.y-lb);
  vec3 wob=vec3(nz(n*9.+vX.x*7.).xy-.5,0.)*.03;c+=envh(normalize(r+wob*(1.-cor)),mix(1.6,.0,cor))*F*2.3*cut*mix(vec3(1),uMood,.35);
  vec3 hv=normalize(LW+V);c+=vec3(1.,.97,.92)*(pow(max(dot(Nc,hv),0.),900.)*3.5+pow(max(dot(Nc,hv),0.),90.)*.10)*cut*vX.y;
  float tm=gs(n.y-lb-.035,.028)*smoothstep(1.,.7,abs(n.x));c+=(envh(normalize(r+vec3(0.,.8,0.)),3.)*.35+.10)*tm*vX.y;c=mix(c,vec3(.55,.18,.16)*lightOn(N,vec3(.5,.2,.2),sh,shd,T,vec3(0.)),smoothstep(.07,.0,1.-abs(n.x)-.02)*.5); // tear line, and the pink corners
  o=vec4(outc(c),1);
}`;
const RGF = `uniform mat4 uVP; uniform vec4 uS1,uS2; uniform vec3 uTint,uHot; uniform vec4 uFx; in vec3 vW; out vec4 o;
float mp(vec3 p){vec3 a=p-vec3(uS1.xy,0.),b=p-vec3(uS2.xy,0.);a.z/=.9;b.z/=.9;float d1=length(a)-uS1.z,d2=length(b)-uS2.z,k=uS1.w,h=max(k-abs(d1-d2),0.)/k;float rp=sin(p.x*5./uS1.z+uTime*20.)*sin(p.y*5./uS1.z-uTime*17.)*.02*uS1.z;return (min(d1,d2)-h*h*k*.25+rp)*.92;}
void main(){vec3 rd=normalize(vW-uEye),p=vW+rd*(-1.5);if(mp(vec3((vW-rd*(vW.z/rd.z)).xy,0.))>.16*uS1.z)discard;float t=0.,d=1.;for(int i=0;i<28;i++){d=mp(p+rd*t);if(d<.006||t>6.)break;t+=d;}
  if(d>.014)discard;p+=rd*t;vec2 e=vec2(.01,0.);vec3 N=normalize(vec3(mp(p+e.xyy)-mp(p-e.xyy),mp(p+e.yxy)-mp(p-e.yxy),mp(p+e.yyx)-mp(p-e.yyx)));
  vec3 op=(p-vec3((uS1.xy+uS2.xy)*.5,0.))/uS1.z;gW=op;Sf s=Sf(N,N,op,-rd,-rd,uTint,uHot,uS1.z,1.,1.,0.,0.,1.5,vec3(0.),mat3(1.));vec3 c=surf(s);c+=uHot*uFx.z*.22;
  vec4 q=uVP*vec4(p,1.);gl_FragDepth=q.z/q.w*.5+.5;o=vec4(outc(c),1);}`;
const HDRECT = `uniform sampler2D uHD; uniform vec2 uHX; vec3 sharp(vec3 c,vec2 u){float x=(u.x-uHX.x)/(uHX.y-uHX.x),k=smoothstep(.0,.03,x)*smoothstep(1.,.97,x);return k>0.?mix(c,texture(uHD,vec2(x,u.y)).rgb,k):c;}`;

// ---- the renderer's second half. x is what gl.js lends: its context, helpers and camera
const mv = (R, v) => [R[0] * v[0] + R[3] * v[1] + R[6] * v[2], R[1] * v[0] + R[4] * v[1] + R[7] * v[2], R[2] * v[0] + R[5] * v[1] + R[8] * v[2]];
const mm3 = (A, B) => { const o = new Float32Array(9); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = A[r] * B[c * 3] + A[3 + r] * B[c * 3 + 1] + A[6 + r] * B[c * 3 + 2]; return o; };
const FOIL = { 1: 201, 2: 202, 3: 203, 5: 14, 7: 207 }, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const lookId = (k, shiny) => k.sugar ? shiny ? 12 : 100 : shiny ? FOIL[k.glitter] ?? 12 : k.glitter || 0;
export async function createReal(x, onProgress = () => { }) {
  const { gl, start, finish, use, LIB, GOOV, QUAD, SP } = x, par = gl.getExtension('KHR_parallel_shader_compile'), wait = ms => new Promise(r => setTimeout(r, ms)); let done = 0, steps = 1; const tick = () => onProgress(Math.min(1, ++done / steps));
  const RLIB = LIB + HEAD, defs = id => `#define LOOK ${id}\n` + (id === 12 ? '#define FOIL\n' : '') + (id === 9 || id === 11 ? '#define PATT\n' : ''), PATT = { 9: 'float st=smoothstep(-.18,.18,sin(s.op.y*8.5+sin(s.op.x*3.)*.9+n1*1.2));A=mix(A,vec3(.80,.86,.74)*(.85+.2*n2),st*.86);T=mix(T,vec3(.9),st*.6);', 11: 'float st=smoothstep(-.22,.22,sin(s.op.y*8.+atan(s.op.x,s.op.z+.001)*2.-uTime*6.+n1));A=mix(A,vec3(.88,.91,.93),st*.86);T=mix(T,vec3(.92),st*.6);' };
  const src = id => RLIB + FACE + FLESH.replace('  A*=mix(1.,.50+.62*cav', () => (PATT[id] || '') + '\n  A*=mix(1.,.50+.62*cav') + SURF, bodySrc = id => src(id) + MOUTH + RBF, gooSrc = id => src(id) + RGF;
  // pictures: relief, noise, the sharper reflection map
  const layers = 6, DS = 512, det = gl.createTexture(), dp = finish(start(QUAD, DETF)), dfb = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, det); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, DS, DS, layers);
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(dp.p); gl.bindVertexArray(x.quadV); gl.bindFramebuffer(gl.FRAMEBUFFER, dfb); gl.viewport(0, 0, DS, DS); for (let i = 0; i < layers; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, det, 0, i); gl.uniform1f(dp.u.uLayer, i); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(dfb); gl.deleteProgram(dp.p);
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  const n3 = gl.createTexture(), nd = new Uint8Array(32 ** 3 * 4); let sd = 7; for (let i = 0; i < nd.length; i++) { sd = Math.imul(sd ^ sd >>> 15, 2246822519) + 0x9e3779b9 | 0; nd[i] = (sd ^ sd >>> 13) & 255; } gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_3D, n3); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 32, 32, 32, 0, gl.RGBA, gl.UNSIGNED_BYTE, nd); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const units = p => { gl.useProgram(p.p); for (const [n, i] of [['uEnvH', 6], ['uDet', 7], ['uN3', 8], ['uHD', p.hd || 9]]) if (p.u[n]) gl.uniform1i(p.u[n], i); return p; };
  // programs: all started together, the browser compiles them side by side
  const jobs = [], P = {}, B = {}, G = {}, job = (o, k, v, f, d = '', need = true) => jobs.push({ o, k, q: null, v, f, d, need });
  const ids = [...new Set(KINDS.flatMap(k => [lookId(k), lookId(k, true)]))], early = [0, 100, 12, 1, 4]; job(P, 'eye', REV, RLIB + FLESH + REF); job(P, 'plate', QUAD, SP.plate.replace('void main', HDRECT + 'void main').replace('lin(texture(uPlate,pl(s)).rgb)', 'lin(sharp(texture(uPlate,pl(s)).rgb,pl(s)))')); job(P, 'front', QUAD, SP.front.replace('void main', HDRECT + 'void main').replace('lin(texture(uFront,pl(s)).rgb)', 'lin(sharp(texture(uFront,pl(s)).rgb,pl(s)))'));
  for (const id of ids) job(B, id, RBV, bodySrc(id), defs(id), early.includes(id)); for (const id of ids.filter(i => i !== 12 && i < 200 && i !== 14 && i !== 17)) job(G, id, GOOV, gooSrc(id), defs(id) + '#define SOFT\n', false);
  // bodies: two sizes, the fine one for whoever is big on the screen
  const mesh = KINDS.map(() => ({})), bufs = []; const upload = (k, i, n) => { const m = fineMesh(k, i, n), vao = gl.createVertexArray(), mk = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); bufs.push(b); return b; }; gl.bindVertexArray(vao); mk(m.P); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); mk(m.N); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0); mk(m.D); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 0, 0); mk(m.I, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return { vao, n: m.I.length, eyes: m.eyes }; };
  steps = jobs.filter(j => j.need).length + KINDS.length + 1; const setEnv = im => { gl.activeTexture(gl.TEXTURE6); x.tex(6, im, gl.REPEAT, true); };
  const next = () => { const run = jobs.filter(j => j.q), wantd = jobs.find(j => !j.q); if (wantd && (run.length < (par ? 6 : 1))) { wantd.q = start(wantd.v, wantd.f, wantd.d); return true; } const j = run.find(j => !par || gl.getProgramParameter(j.q.p, par.COMPLETION_STATUS_KHR)); if (!j) return false; j.o[j.k] = units(finish(j.q)); if (j.o === P && j.k === 'front') { gl.uniform1i(j.o[j.k].u.uHD, 10); } jobs.splice(jobs.indexOf(j), 1); if (j.need) tick(); return true; };
  jobs.sort((a, b) => b.need - a.need); let mi = 0; while (mi < KINDS.length || jobs.some(j => j.need)) { let busy = false; if (mi < KINDS.length) { mesh[mi].lo = upload(KINDS[mi], mi, 60); mi++; tick(); busy = true; } if (jobs.some(j => j.need)) busy = next() || busy; await wait(busy ? 0 : 16); }
  const later = KINDS.map((_, i) => i).sort((a, b) => KINDS[b].R - KINDS[a].R); // the finest bodies come in one by one afterwards
  function idle(calm) { if (jobs.length) { if (par || calm) next(); } else if (later.length && calm !== false) { const i = later.shift(); mesh[i].hi = upload(KINDS[i], i, 112); } }
  // eyeballs
  const bp = [], bi = [], U = 36, W = 24; for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) { const a = j / W * Math.PI, b = i / U * Math.PI * 2; bp.push(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)); if (j < W && i < U) { const q = j * (U + 1) + i; bi.push(q, q + U + 1, q + 1, q + 1, q + U + 1, q + U + 2); } }
  const eD = new Float32Array(700 * 24); let eN = 0; const eV = gl.createVertexArray(); gl.bindVertexArray(eV); const mk = (d, t = gl.ARRAY_BUFFER, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; }; mk(new Float32Array(bp)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); mk(new Uint16Array(bi), gl.ELEMENT_ARRAY_BUFFER); const eB = mk(eD, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 96, i * 16); gl.vertexAttribDivisor(1 + i, 1); } gl.bindVertexArray(null);
  // ---- small life: heads turn after the eyes, chests breathe, horns trail, skin shivers, tongues wander
  const life = new WeakMap(); let now = 0;
  function live(b, F, dt, k) {
    let s = life.get(b); const vx = b.vx || 0, vy = b.vy || 0, bw = b.w || 0, R0 = b.R0 || 1; if (!s || !(s.sx + s.sy + s.yaw + s.pit < 9)) life.set(b, s = { yaw: 0, pit: 0, yv: 0, pv: 0, sx: 0, sy: 0, svx: 0, svy: 0, vx, vy, w: bw, rip: 0, rt: 9, jx: 0, jy: 0, jt: 0, act: 0, at: 4 + Math.random() * 14, ap: 0, br: Math.random() * 6, seed: hash(b.id || Math.random() * 99), gx: 0, gy: 0, lo: 0, la: 0 });
    if (dt <= 0) return s; const ca = Math.cos(b.a), sa = Math.sin(b.a), stone = b.stone === 'ice' || b.stone === 'egg', still = stone ? 0 : 1;
    if ((s.jt -= dt) < 0) { s.jt = .25 + Math.random() * 1.5; s.jx = (Math.random() - .5) * .09; s.jy = (Math.random() - .5) * .07; } // eyes never hold quite still: tiny jumps
    const tx = (F.lx + s.jx) * still, ty = (F.ly + s.jy) * still, e = 1 - Math.exp(-dt * 38); s.gx += (tx - s.gx) * e; s.gy += (ty - s.gy) * e;
    const lo = s.gx * ca + s.gy * sa, la = -s.gx * sa + s.gy * ca, big = 1 / (1 + R0 * .5), st = 60 + 90 * big, dm = 2 * Math.sqrt(st) * .72; s.lo = lo; s.la = la;
    s.yv += ((clamp(lo * .85, -.42, .42) - s.yaw) * st - s.yv * dm) * dt; s.pv += ((clamp(-la * .55, -.24, .26) - s.pit) * st - s.pv * dm) * dt; s.yaw += s.yv * dt; s.pit += s.pv * dt;
    const ax = clamp((vx - s.vx) / dt, -260, 260), ay = clamp((vy - s.vy) / dt, -260, 260), aw = clamp((bw - s.w) / dt, -60, 60), hit = Math.hypot(vx - s.vx, vy - s.vy); s.vx = vx; s.vy = vy; s.w = bw; const lx = ax * ca + ay * sa, ly = -ax * sa + ay * ca, g = .010 / Math.max(.6, R0 ** .4);
    s.svx += ((-s.sx) * 330 - s.svx * 6.5 + (-lx * g + aw * .05) * 60 * still - s.yv * 5) * dt; s.svy += ((-s.sy) * 420 - s.svy * 8 - ly * g * 34 * still) * dt; s.sx = clamp(s.sx + s.svx * dt, -.55, .55); s.sy = clamp(s.sy + s.svy * dt, -.4, .4);
    if (hit > 2.4 && s.rt > .12 && !stone) { s.rip = Math.min(1, hit * .085); s.rt = 0; } s.rt += dt; s.br += dt * (1.5 + 1.4 * big) * (F.open > .5 ? 1.7 : 1);
    // now and then: a yawn, a lick of the lips, a smack, a sniff
    if (s.act) { s.ap += dt / s.len; if (s.ap >= 1) { s.act = 0; s.at = 7 + Math.random() * 22; } } else if ((s.at -= dt) < 0) { if (F.open < .15 && F.lid < .3 && !b.merging && !b.held && still && Math.hypot(vx, vy) < 1) { s.act = 1 + Math.floor(Math.random() * 4); s.ap = 0; s.len = [0, 1.9, 1.3, .9, .7][s.act]; } else s.at = 2; }
    return s;
  }
  const E = new Float32Array(16), EP = new Float32Array(16), EL = new Float32Array(16), NB = new Float32Array(MAXN * 4), NC = new Float32Array(MAXN * 3), T3 = new Float32Array(9), Z3 = new Float32Array(9), JUICE = KINDS.map(k => (k.glow || k.tint).map(v => v * v * .75));
  function bodies(list, row0, t, floor) {
    const dt = clamp(t - now, 0, .05); if (row0 === 0) now = t; eN = 0; const step_ = row0 ? bodies.dt : bodies.dt = dt; if (!list.length) return; x.rings(list, row0); let was = null, u; gl.enable(gl.CULL_FACE);
    list.forEach((b, r) => {
      const k = KINDS[b.kind], sk = skin(b.kind), F = b.face, z = b.z || 0, ca = Math.cos(b.a), sa = Math.sin(b.a), sc = b.shrink ?? 1, s = live(b, F, step_, k), rp = x.pxOf(b) * sc, id = lookId(k, b.shiny);
      const pr = B[id] || B[k.sugar ? 100 : 0]; if (pr !== was) { was = pr; u = use(pr); }
      let open = F.open, lid = F.lid, low = F.low, tx = Math.sin(t * .7 + s.seed * 9) * .3, ty = 0, smile = F.smile, wide = F.wide; const q = s.ap, h = Math.sin(Math.PI * q);
      if (s.act === 1) { const y = clamp(h * 1.5, 0, 1) ** 1.5; open = Math.max(open, y * 1.05); lid = Math.max(lid, y * .72); low = Math.max(low, y * .45); smile *= 1 - y; wide *= 1 - .14 * y; ty = -.4 * y; } else if (s.act === 2) { open = Math.max(open, .30 * Math.min(1, h * 2)); tx = Math.sin(q * 9.4) * 1.5; ty = .75 * h; } else if (s.act === 3) { open = Math.max(open, .16 * Math.abs(Math.sin(q * 9.4))); smile += .15 * h; } else if (s.act === 4) { low = Math.max(low, .35 * h); smile += .35 * h; }
      const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), cp = Math.cos(s.pit), sp = Math.sin(s.pit); T3.set([cy, 0, -sy, sy * sp, cp, cy * sp, sy * cp, -sp, cy * cp]); Z3.set([ca, sa, 0, -sa, ca, 0, 0, 0, 1]); const M = mm3(Z3, T3); E.fill(0); EP.fill(0); EL.fill(0);
      const me = mesh[b.kind], bre = b.stone === 'ice' || b.stone === 'egg' ? 0 : Math.sin(s.br) * .016 * (1 + .8 * (s.act === 1 ? h * 2 : 0)), shade = b.held ? 1 : 1 - .3 * clamp(b.press || 0, 0, 1);
      me.lo.eyes.forEach((e, i) => {
        E.set([e.x, e.y, e.r, F.eye], i * 4); if (b.hidden) return; const up = Math.max(0, Math.hypot(e.x, e.y) - .92), sw = up * up * 1.5 * (1 + .4 * Math.sin(e.x * 5)), v = mv(T3, [e.x + s.sx * sw, e.y + s.sy * sw, e.z + bre * .3]), p = place(b, v[0], v[1], v[2]), stalk = k.eyes[i][3] ? 1 : 0, sq = 1 + (F.eye - 1) * .9, rad = e.r * b.R * sq * (sc < 1 ? .55 + .45 * sc : 1);
        const px = b.x + (p[0] - b.x) * (b.eyeSpread ?? 1), py = b.y + (p[1] - b.y) * (b.eyeSpread ?? 1), pz = z + p[2] * sc + (b.eyeOut || 0), gx = s.lo * 1.15 - s.yaw * .55 - e.x * .16 * (1 - stalk), gy = s.la * 1.05 + s.pit * .5, roomy = .80 + clamp((F.eye - 1) * 1.6, -.1, .2);
        const lt = Math.min(roomy, 1.15 - lid * 1.2 - k.lid * (1 - F.awake) * .9) + (lid < .7 ? gy * .30 : 0) - (k.lid > .1 ? k.lid * .35 * (1 - lid) : 0), lb = Math.max(-roomy * 1.02, -1.15 + low * 1.05) + (lid < .7 ? gy * .16 : 0);
        EP.set([px, py, pz, rad], i * 4); EL.set([lt, lb, gx, gy], i * 4); if (eN < 700) eD.set([px, py, pz, rad, gx, gy, lt, lb, ...k.tint, b.a, ...k.iris, F.pupil * (1 + .05 * Math.sin(t * 2.3 + s.seed * 30)), s.yaw, s.pit, s.seed + i * .37, shade, ...sk.pup, 0, 0], 24 * eN++);
      });
      // who is close enough to matter
      NB.fill(0); if (!b.tiny) { const cand = []; for (const o of list) if (o !== b && Math.abs((o.z || 0) - z) < 1) { const d = Math.hypot(o.x - b.x, o.y - b.y) - o.R - b.R; if (d < 1.3) cand.push([d, o]); } cand.sort((a, b) => a[0] - b[0]); cand.slice(0, MAXN).forEach(([, o], i) => { NB.set([o.x, o.y, o.z || 0, o.R * .97 * (o.shrink ?? 1)], i * 4); NC.set(JUICE[o.kind], i * 3); }); }
      gl.uniform1f(u.uRow, row0 + r); gl.uniform4f(u.uPos, b.x, b.y, z, b.R * sc); gl.uniform4f(u.uA, ca, sa, b.zs, floor && !b.tiny ? 1 : 0); gl.uniform3fv(u.uTint, k.tint); gl.uniform3fv(u.uHot, k.hot); gl.uniform4fv(u.uE, E); gl.uniform4fv(u.uEP, EP); gl.uniform4fv(u.uEL, EL); gl.uniform4fv(u.uNb, NB); gl.uniform3fv(u.uNc, NC); gl.uniformMatrix3fv(u.uT, false, T3); gl.uniformMatrix3fv(u.uMR, false, M);
      gl.uniform4f(u.uSw, s.sx, s.sy, s.rip * Math.exp(-s.rt * 5.5) * (s.rt < 1.2 ? 1 : 0), bre); gl.uniform4f(u.uM, k.mouth[0], k.mouth[1], k.mouth[2] * wide, open); gl.uniform4f(u.uM2, smile, k.teeth, k.blush, F.wob); gl.uniform4f(u.uFx, 0, 0, b.flash || 0, b.hidden ? 1 : b.frost || 0); gl.uniform4f(u.uAct, tx, ty, clamp(F.wob * 1.2 - F.smile * .4, 0, 1), 0); gl.uniform1f(u.uPx, Math.max(0, Math.log2(652 / Math.max(8, rp)) - .6));
      gl.uniform4f(u.uSk1, sk.d[0], sk.d[1], sk.d[2], sk.wet); gl.uniform4f(u.uSk2, sk.d2[0], sk.d2[1], sk.d2[2], sk.mot); gl.uniform4fv(u.uSpot, sk.spot); gl.uniform4f(u.uSk3, sk.belly, sk.tr, sk.vein, s.seed); gl.uniform3fv(u.uHorn, sk.hc);
      const g = rp > 78 && me.hi || me.lo; gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0);
    });
    if (eN) { const v = use(P.eye); gl.uniform1f(v.uPx, .8); gl.bindVertexArray(eV); gl.bindBuffer(gl.ARRAY_BUFFER, eB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, eD, 0, eN * 24); gl.drawElementsInstanced(gl.TRIANGLES, bi.length, gl.UNSIGNED_SHORT, 0, eN); } gl.disable(gl.CULL_FACE);
  }
  return {
    P, bodies, idle, setEnv, busy: () => jobs.length + later.length, goo(kind) { const k = KINDS[kind], g = G[lookId(k)]; if (!g) return null; const u = use(g), sk = skin(kind); gl.uniform1f(u.uPx, 1.5); gl.uniform4f(u.uSk1, sk.d[0], sk.d[1], sk.d[2], sk.wet); gl.uniform4f(u.uSk2, sk.d2[0], sk.d2[1], sk.d2[2], sk.mot); gl.uniform4fv(u.uSpot, sk.spot); gl.uniform4f(u.uSk3, sk.belly, sk.tr, sk.vein, .3); gl.uniform3fv(u.uHorn, sk.hc); return u; },
  };
}
