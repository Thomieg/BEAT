// Draws the kitchen, the jelly and the faces. Each monster's particles are splatted into a small field, and the field says, for every pixel, which spot of the monster is there
// and how thick it is. Cold, the thickness is the monster's own rounded shape; hot, it is a pool with a soft edge. The original gummy shader then lights either one.
import { COMMON, LIB, EYEF, QUAD, SPV, SPF, EYE, DIST, mul, view } from './gummy.js';
import { KINDS, field } from './monsters.js';
import { N, X, Y, QX, QY, T, M, C, F, Z, S, mon, PAN } from './sim.js';
const HR = [-1.75, -1.5, 3.5, 3.5], HN = 160, PXU = 34, KS = .36, KW = .62;
const PLATEF = LIB + `uniform sampler2D uHot; uniform float uHeat; in vec2 vU; out vec4 o;
void main(){vec2 s=vU*.5+.5,p=pl(s);vec3 c=lin(texture(uPlate,p).rgb);vec4 g=texture(uGlow,s);c=c*(1.-.5*g.a)*(1.+g.rgb*1.5)+g.rgb*.10;c+=lin(texture(uHot,p).rgb)*mix(vec3(1.,.12,.1),vec3(1.,.62,.7),uHeat)*uHeat*1.05;o=vec4(outc(c),1);}`;
const FRONTF = LIB + `uniform sampler2D uFront; in vec2 vU; out vec4 o;
void main(){vec2 s=vU*.5+.5;vec3 c=lin(texture(uFront,pl(s)).rgb);vec4 g=texture(uGlow,s);float l=max(c.r,max(c.g,c.b));c=max(c-.016,0.)*mix(1.,.5,smoothstep(.12,.7,l));vec3 k=c*(1.+g.rgb*1.6)*.42+g.rgb*smoothstep(.02,.4,l)*.12;o=vec4(pow(k,vec3(.4545)),1);}`;
const GLV = `uniform mat4 uVP; layout(location=0) in vec2 aP; layout(location=1) in vec4 iPos; layout(location=2) in vec4 iCol; out vec2 vU; out vec4 vCo; void main(){vU=aP;vCo=iCol;gl_Position=uVP*vec4(iPos.xyz+vec3(aP*iPos.w,0.),1.);}`;
const GLF = `in vec2 vU; in vec4 vCo; out vec4 o; void main(){float d=length(vU);float f=max(0.,1.-d);f*=f;o=vCo*f;}`;
// the field
const FV = `uniform vec4 uBox; layout(location=0) in vec2 aP; layout(location=1) in vec4 iA; layout(location=2) in vec4 iF; layout(location=3) in vec4 iB; out vec2 vD; flat out vec4 vA,vF,vB;
void main(){vD=aP*${KW}; vA=iA; vF=iF; vB=iB; gl_Position=vec4((iA.xy+vD-uBox.xy)/uBox.zw*2.-1.,0.,1.);}`;
const FF = `uniform vec4 uAf,uAg; in vec2 vD; flat in vec4 vA,vF,vB; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){float zz=fract(vB.w);float r2=dot(vD,vD),a=max(0.,1.-r2/${KS * KS}),b=max(0.,1.-r2/${KW * KW});a=a*a*a*zz;b=b*b*zz;vec2 q=vA.zw+vec2(vF.x*vD.x+vF.z*vD.y,vF.y*vD.x+vF.w*vD.y);vec2 w=vA.xy+vD-uAf.xy;q-=vec2(w.x*uAf.z+w.y*uAf.w,-w.x*uAf.w+w.y*uAf.z)+uAg.xy;o0=vec4(q*a,a,vB.x*a);o1=vec4(b,vB.y*a,vB.z*a,0.);}`;
// who is where: one channel for each monster, all in one go; then, for one monster, how strongly any other claims each spot
const OF = `uniform vec4 uAf,uAg; in vec2 vD; flat in vec4 vA,vF,vB; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; layout(location=3) out vec4 o3;
void main(){float a=max(0.,1.-dot(vD,vD)/${KS * KS});a=a*a*a*fract(vB.w);int k=int(vB.w);vec4 h=vec4(equal(ivec4(k%4),ivec4(0,1,2,3)))*a;k/=4;o0=k==0?h:vec4(0.);o1=k==1?h:vec4(0.);o2=k==2?h:vec4(0.);o3=k==3?h:vec4(0.);}`;
const CV = `uniform vec4 uBox; layout(location=0) in vec2 aP; out vec2 vW; void main(){vW=uBox.xy+uBox.zw*(aP*.5+.5);gl_Position=vec4(aP,0.,1.);}`;
const CF = `uniform sampler2D uO0,uO1,uO2,uO3; uniform vec4 uOB; uniform int uId; in vec2 vW; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
float mx(vec4 v,int k){if(uId/4==k)v*=vec4(notEqual(ivec4(uId%4),ivec4(0,1,2,3)));return max(max(v.x,v.y),max(v.z,v.w));}
void main(){vec2 t=(vW-uOB.xy)/uOB.zw;o0=vec4(0.);o1=vec4(0.,0.,0.,max(max(mx(texture(uO0,t),0),mx(texture(uO1,t),1)),max(mx(texture(uO2,t),2),mx(texture(uO3,t),3))));}`;
const BV = `uniform mat4 uVP; uniform vec4 uBox; layout(location=0) in vec2 aP; out vec2 vT,vW; void main(){vT=aP*.5+.5;vW=uBox.xy+uBox.zw*vT;gl_Position=uVP*vec4(vW,0.,1.);}`;
const BF = LIB + `
uniform sampler2D uF0,uF1,uShape; uniform vec4 uBox,uM,uM2,uMo,uE[4]; uniform vec3 uTint,uHot2; uniform vec4 uFS,uAf,uAg; uniform float uR,uHeat,uAng,uPx,uLid; in vec2 vT,vW; out vec4 o;
// uM: mouth stretch x,y, droop, open  uM2: smile,teeth,blush,wobble  uMo: mouth x,y,angle,size
float wide_; vec4 a_; vec4 b_;
vec2 q_; float smin_(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float phi(vec2 t){
  vec4 a=texture(uF0,t),b=texture(uF1,t);a_=a;b_=b;if(a.z<.03)return -.5;vec2 w0=uBox.xy+uBox.zw*t/uFS.xy-uAf.xy;q_=(a.xy/a.z+vec2(w0.x*uAf.z+w0.y*uAf.w,-w0.x*uAf.w+w0.y*uAf.z)+uAg.xy)/uR;vec2 q=q_;float m=smoothstep(.12,.88,a.w/a.z);
  float co=texture(uShape,(q-vec2(${HR[0]},${HR[1]}))/${HR[2]}).r*uR*uR;
  float w=b.x*${(.0250 * 3 / (Math.PI * KW * KW)).toFixed(5)},e=a.z-.75,ho=e<0.?e*.22:.34*(1.-exp(-e*.8))*(.35+.95*smoothstep(.25,1.05,w));
  float f=mix(co,ho,m); if(f<=-.05)return f;
  // pressed against a neighbour: both flatten along one shared border instead of lying over each other
  float c=(a.z-b.w+.11)*.34+(1.-smoothstep(.02,.22,b.w)); f=smin_(f,c,.05);
  // and against the glass, the floor and the press
  vec2 W=uBox.xy+uBox.zw*t/uFS.xy; if(W.y<6.6){vec2 d=vec2(abs(W.x)-2.23,.77-W.y);float g=.80-length(max(d,0.))-min(max(d.x,d.y),0.);f=smin_(f,(g+.05)*.9,.05);} f=smin_(f,(uLid-W.y+.02)*1.1,.04);
  return f;}
void main(){
  vec2 t=vT*uFS.xy,uTx=uFS.zw,sz=uBox.zw/uFS.xy; // field spots per unit
  float f1=phi(t+vec2(uTx.x,0.)),f2=phi(t-vec2(uTx.x,0.)),f3=phi(t+vec2(0.,uTx.y)),f4=phi(t-vec2(0.,uTx.y)),f=phi(t); vec4 a=a_,b=b_; if(a.z<.03||f<-.05)discard; vec2 g=vec2((f1-f2)/(uTx.x*sz.x),(f3-f4)/(uTx.y*sz.y))*.5;
  float al=clamp(f/max(length(g)*uPx,1e-5)+.5,0.,1.); if(al<=0.)discard;
  float m=smoothstep(.12,.88,a.w/a.z),z=sqrt(max(f,0.));
  // slow swells on runny jelly
  vec2 sw=vec2(ns(vec3(vW*2.3,uTime*.35))-ns(vec3(vW*2.3+vec2(.35,0.),uTime*.35)),ns(vec3(vW*2.3,uTime*.35))-ns(vec3(vW*2.3+vec2(0.,.35),uTime*.35)));
  vec3 N=normalize(vec3(-g*.5+sw*z*.8*m,max(z,.02))),P=vec3(vW,z),V=normalize(uEye-P); if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.02);
  vec2 q=q_; vec3 op=vec3(q,z/uR),rf=refract(-V,N,.74); float ca=cos(uAng),sa=sin(uAng); vec3 rfo=vec3(rf.x*ca+rf.y*sa,-rf.x*sa+rf.y*ca,rf.z);
  float edge=1.-smoothstep(.0,.55,z/(.3+.35*uR)),ao=1.-.62*clamp(b.y/a.z,0.,1.)*edge*(1.-.5*N.z);
  float ey=0.; for(int i=0;i<4;i++)if(uE[i].z>0.){float d=(length(vW-uE[i].xy)-uE[i].z)/uR;ey=max(ey,smoothstep(.13,-.02,d));} ao*=1.-.42*ey;
  vec3 T=uTint; float tp=clamp(b.z/a.z,0.,1.2);
  vec3 c=gummy(N,V,op,rfo,T,uHot2,uR,ao,SUGAR,GLIT);
  // light from the coil soaks up through the bottom, and hot jelly glows a little from inside
  float low=exp(-max(vW.y,0.)*1.5); c+=uHeat*(T*.7+vec3(.35,.10,.02))*(low*(.55+.45*max(-N.y,0.))*.55); c+=uHot2*T*tp*tp*.10*(1.-.5*edge);
  if(m>.02){float cw=ns(vec3(vW*2.1+N.xy*.5,uTime*.22))*.6+ns(vec3(vW*4.3-N.xy*.8,uTime*.3))*.4;float ln=max(0.,1.-abs(cw-.5)*7.);c+=(T*.75+uHot2*.25)*ln*ln*.22*m*(.5+.5*N.z)*ao;c*=1.-.18*m*(1.-smoothstep(.0,.9,z/.55));} // light rippling in the runny jelly
  { vec2 d=vW-uMo.xy; float cm=cos(uMo.z),sm=sin(uMo.z); q=vec2(d.x*cm+d.y*sm,-d.x*sm+d.y*cm)/uMo.w/uM.xy; q.y+=uM.z*q.x*q.x*.6; float px=fwidth(q.x)+fwidth(q.y);
    for(float s=-1.;s<2.;s+=2.){float d=length((q-vec2(s*1.55,.28))*vec2(1.,1.35));c=mix(c,c*vec3(1.05,.62,.62)+vec3(.24,.03,.06),uM2.z*.6*smoothstep(.62,.05,d));}
    float x=clamp(q.x,-1.,1.),k=1.-x*x,mid=-uM2.x*k*.55+uM2.w*sin(q.x*9.)*.13,up=mid+uM.w*k*.22+.055,lo=mid-uM.w*sqrt(max(k,0.))*.95-.055;
    float dd=max(max(lo-q.y,q.y-up),(abs(q.x)-1.)*.9),mm=smoothstep(px,-px,dd);
    if(mm>0.&&px<1.){ vec3 dk=T*T*.13+vec3(.035,.0,.012),mc=dk; float in_=smoothstep(.04,.12,uM.w);
      float tg=length((q-vec2(.05,lo+.12))*vec2(1.05,1.5/max(.35,uM.w))); mc=mix(mc,vec3(.86,.2,.26)*(.75+.3*(1.-tg)),in_*smoothstep(.62,.55,tg));
      float te=9.; if(uM2.y>2.5){te=min(max(abs(abs(q.x)-.56)-.12*(1.-(q.y-lo)/.62),q.y-lo-.55),te);} else if(uM2.y>1.5){float z=abs(fract(q.x*2.6+.5)-.5)/2.6;te=max(z-.17*(1.-(up-q.y)/.42),up-q.y-.36);} else if(uM2.y>.5){te=max(abs(abs(q.x)-.135)-.115,up-q.y-.3*min(1.,uM.w*1.5+.25));}
      float show=uM2.y>2.5?1.:in_; mc=mix(mc,vec3(1.,.97,.9)*(.8+.2*N.y),show*smoothstep(px,-px,te)); mc+=env(reflect(-V,N),1.)*.03; c=mix(c,mc,mm); } }
  c=mix(min(c,T*.9+.12),c,smoothstep(.02,.16,z)); // no stray glints on the very rim
  c*=1.-.45*smoothstep(.12,.5,b.w)*(1.-smoothstep(.0,.34,a.z-b.w)); // a soft shade where two press together
  o=vec4(outc(c)*al,al);
}`;
// eyes: flat cards that light themselves like balls
const EV = `uniform mat4 uVP; layout(location=0) in vec2 aP; layout(location=1) in vec4 iPos; layout(location=2) in vec4 iLook; layout(location=3) in vec4 iTint; layout(location=4) in vec4 iIris; layout(location=5) in vec4 iX;
out vec2 vN2; out vec3 vP; flat out vec4 vL,vT,vI,vX; void main(){float c=cos(iTint.w),s=sin(iTint.w);vN2=aP*1.04;vec2 p=vN2;vP=iPos.xyz+vec3(p.x*c-p.y*s,p.x*s+p.y*c,0.)*iPos.w;vL=iLook;vT=iTint;vI=iIris;vX=iX;gl_Position=uVP*vec4(vP,1.);}`;
const EF = EYEF.replace('in vec3 vN,vP; flat in vec4 vL,vT,vI;', 'in vec2 vN2; in vec3 vP; flat in vec4 vL,vT,vI,vX;')
  .replace('vec3 n=normalize(vN),V', 'float r2=dot(vN2,vN2),rr=sqrt(r2),aa=fwidth(rr),al=smoothstep(vX.x+aa*.5,vX.x-aa*.7,rr); if(al<=0.)discard; vec3 n=vec3(vN2,sqrt(max(0.,1.-r2))),V')
  .replace('o=vec4(outc(w),1);', '{float sk=smoothstep(vX.x-.22,vX.x,rr+.10*sin(atan(vN2.y,vN2.x)*2.+vX.z))*vX.y;vec3 je=vT.rgb*(.25+.8*wr*wr);w=mix(w,je,sk*.85);} o=vec4(outc(w)*al,al);');
const LV = `uniform mat4 uVP; uniform vec4 uRc; layout(location=0) in vec2 aP; out vec2 vU; void main(){vU=vec2(aP.x*.5+.5,.5-aP.y*.5);gl_Position=uVP*vec4(uRc.x+aP.x*uRc.z,uRc.y+aP.y*uRc.w,0.,1.);}`;
const LF = `uniform sampler2D uTex; uniform float uA; in vec2 vU; out vec4 o; void main(){vec4 c=texture(uTex,vU);o=vec4(c.rgb*c.a,c.a)*uA;}`;

export async function create(cv, load) {
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw Error('no webgl2');
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw Error('no float target');
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const prog = (v, f, d = '') => { const p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, COMMON + v), b = sh(gl.FRAGMENT_SHADER, COMMON + d + f); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return { p, a, b }; };
  const D0 = '#define GLIT 0.\n', plain = D0 + '#define SUGAR 0.\n';
  const P = { plate: prog(QUAD, PLATEF, plain), front: prog(QUAD, FRONTF, plain), glow: prog(GLV, GLF), field: prog(FV, FF), own: prog(FV, OF), claim: prog(CV, CF), body: prog(BV, BF, plain), sugar: prog(BV, BF, D0 + '#define SUGAR 1.\n'), stars: prog(BV, BF, '#define GLIT 1.\n#define SUGAR 0.\n'), eye: prog(EV, EF, plain), lid: prog(LV, LF), sp: prog(SPV, SPF) };
  const unit = { uPlate: 0, uEnv: 1, uGlow: 2, uHot: 3, uFront: 4, uF0: 5, uF1: 6, uShape: 7, uTex: 8, uO0: 9, uO1: 10, uO2: 11, uO3: 12 };
  for (const k in P) { const q = P[k]; if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw Error(k + ': ' + gl.getProgramInfoLog(q.p) + gl.getShaderInfoLog(q.a) + gl.getShaderInfoLog(q.b)); q.u = {}; for (let i = 0, n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); i < n; i++) { const nm = gl.getActiveUniform(q.p, i).name.replace('[0]', ''); q.u[nm] = gl.getUniformLocation(q.p, nm); } gl.useProgram(q.p); for (const t in unit) if (q.u[t]) gl.uniform1i(q.u[t], unit[t]); }
  const par = (f, w, m) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, m ? gl.LINEAR_MIPMAP_LINEAR : f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
  const tex = (u, im, w = gl.CLAMP_TO_EDGE) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); par(gl.LINEAR, w, true); return t; };
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const im = await Promise.all(['back', 'hot', 'front', 'env', 'lid'].map(load)); tex(0, im[0]); tex(1, im[3], gl.REPEAT); tex(3, im[1]); tex(4, im[2]); const lidT = tex(8, im[4]); const lidA = im[4].width / im[4].height;
  const blank = (u, w, h, i, f, t) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, null); par(gl.LINEAR, gl.CLAMP_TO_EDGE); return x; };
  // each kind's own shape: how thick it is, squared, at every spot; below zero outside
  const shp = {}; const shapeOf = k => shp[k] ||= (() => {
    const f = field(KINDS[k].parts), a = new Float32Array(HN * HN); for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) {
      const x = HR[0] + (i + .5) / HN * HR[2], y = HR[1] + (j + .5) / HN * HR[3]; let z = 1.05, lo = 9, v = -1; for (let s = 0; s < 40; s++) { const d = f(x, y, z); if (d < lo) lo = d; if (d < .003) { v = z * z; break; } z -= Math.max(.004, d * .92); if (z < 0) break; }
      a[j * HN + i] = v > 0 ? v : -Math.max(.003, lo) * 1.6; }
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, HN, HN, 0, gl.RED, gl.FLOAT, a); par(gl.LINEAR, gl.CLAMP_TO_EDGE); return t; })();
  // geometry: one square, and lists of things to stamp
  const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const inst = (n4, max) => { const va = gl.createVertexArray(), b = gl.createBuffer(), d = new Float32Array(n4 * 4 * max); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < n4; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, n4 * 16, i * 16); gl.vertexAttribDivisor(i + 1, 1); } return { va, b, d, n: 0, w: n4 * 4, put(...v) { this.d.set(v, this.n++ * this.w); }, up() { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, this.n * this.w); }, draw() { if (!this.n) return; gl.bindVertexArray(va); this.up(); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); } }; };
  const I = { glow: inst(2, 900), field: inst(3, 1700), eye: inst(5, 90), sp: inst(3, 200) }, one = inst(1, 1);
  const quad = () => { gl.bindVertexArray(one.va); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const V = view(); let VP, crop, pw, ph, gw, gh, time = 0, glowT, f0, f1; const glowF = gl.createFramebuffer(), fF = gl.createFramebuffer();
  const FW = 256, FH = 400; f0 = blank(5, FW, FH, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT); f1 = blank(6, FW, FH, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f0, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, f1, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('field target');
  const OB = [-3.7, -.5, 7.4, 11.4], OW = 192, OH = 296, oT = [0, 1, 2, 3].map(i => blank(9 + i, OW, OH, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT)), oF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, oF);
  oT.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0)); gl.drawBuffers([0, 1, 2, 3].map(i => gl.COLOR_ATTACHMENT0 + i)); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('claim target');
  const use = p => { gl.useProgram(p.p); const u = p.u; if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, VP); if (u.uCrop) gl.uniform4fv(u.uCrop, crop); if (u.uRes) gl.uniform2f(u.uRes, pw, ph); if (u.uEye) gl.uniform3fv(u.uEye, EYE); if (u.uTime) gl.uniform1f(u.uTime, time); if (u.uK) gl.uniform1f(u.uK, 1); if (u.uMood) gl.uniform3f(u.uMood, 1, 1, 1); if (u.uHeat) gl.uniform1f(u.uHeat, heat); return u; };
  let heat = 0;
  function resize(w, h, dpr) {
    pw = cv.width = Math.round(w * dpr); ph = cv.height = Math.round(h * dpr); let hx = 4.35 / 12, hy = hx * 4 / 3 * h / w; if (hy < .80) { hy = .80; hx = hy * .75 * w / h; } if (hx > 1) { hy /= hx; hx = 1; } hy = Math.min(hy, .985); hx = hy * .75 * w / h;
    const bottom = -.95 - (h < 640 ? 88 : 112) / h * 18 * hy, cy = Math.max(-1 + hy, Math.min(1 - hy, (bottom - 5.5) / 9 + hy)); crop = [0, cy, hx, hy];
    const t = 12 / DIST, n = 10, f = 70, p = new Float32Array([1 / t / hx, 0, 0, 0, 0, 4 / 3 / t / hy, 0, 0, 0, cy / hy, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]); VP = mul(p, V);
    gw = 48; gh = Math.max(24, Math.round(48 * h / w)); if (glowT) gl.deleteTexture(glowT); glowT = blank(2, gw, gh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); gl.bindFramebuffer(gl.FRAMEBUFFER, glowF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, glowT, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  const project = (x, y, z = 0) => { const m = VP, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2, (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2]; };
  const unproject = (sx, sy) => { let x = 0, y = 5; for (let i = 0; i < 6; i++) { const a = project(x, y), b = project(x + 1, y), c = project(x, y + 1); y += (sy - a[1]) / (c[1] - a[1]); x += (sx - a[0]) / (b[0] - a[0]); } return [x, y]; };
  const bind = (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); }, box = [0, 0, 1, 1], E = new Float32Array(16);
  function frame(t, glow, puffs) {
    time = t % 600; heat = glow; gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); bind(2, null);
    // coloured light the jelly throws on the room, and the shade behind it
    gl.bindFramebuffer(gl.FRAMEBUFFER, glowF); gl.viewport(0, 0, gw, gh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendFunc(gl.ONE, gl.ONE); I.glow.n = 0;
    for (const m of mon) { const c = KINDS[m.k].tint; for (let i = m.s; i < m.s + m.n; i += 2) I.glow.put(X[i], Y[i], 0, 1.7, c[0] * c[0] * .034, c[1] * c[1] * .034, c[2] * c[2] * .034, .034); }
    use(P.glow); I.glow.draw(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, pw, ph); bind(2, glowT);
    gl.disable(gl.BLEND); use(P.plate); quad(); gl.enable(gl.BLEND);
    I.field.n = 0; let mi = 0; for (const m of mon) { m.ch = mi++ % 16; m.i0 = I.field.n; for (let i = m.s; i < m.s + m.n; i++) { const o = i * 4; I.field.put(X[i], Y[i], QX[i], QY[i], F[o], F[o + 1], F[o + 2], F[o + 3], M[i], Math.min(1, C[i] * .45), T[i], m.ch + Math.min(.998, Z[i])); } }
    gl.bindBuffer(gl.ARRAY_BUFFER, I.field.b); I.field.up();
    for (let i = 0; i < 4; i++) bind(9 + i, null); gl.bindFramebuffer(gl.FRAMEBUFFER, oF); gl.viewport(0, 0, OW, OH); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendFunc(gl.ONE, gl.ONE);
    { const u = use(P.own); gl.uniform4fv(u.uBox, OB); gl.bindVertexArray(I.field.va); gl.bindBuffer(gl.ARRAY_BUFFER, I.field.b); for (let i = 0; i < 3; i++) gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 48, i * 16); if (I.field.n) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, I.field.n); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); for (let i = 0; i < 4; i++) bind(9 + i, oT[i]);
    for (const m of [...mon].sort((a, b) => (b.melt > .6) - (a.melt > .6))) { // runny ones first: a stray drop caught against a firm one goes behind it
      let x0 = 99, x1 = -99, y0 = 99, y1 = -99; for (let i = m.s; i < m.s + m.n; i++) { const x = X[i], y = Y[i]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const pad = .42; box[0] = x0 - pad; box[1] = y0 - pad; box[2] = x1 - x0 + 2 * pad; box[3] = y1 - y0 + 2 * pad; const w = Math.min(FW, Math.ceil(box[2] * PXU)), h = Math.min(FH, Math.ceil(box[3] * PXU));
      bind(5, null); bind(6, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fF); gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, Math.min(FW, w + 3), Math.min(FH, h + 3)); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); gl.blendFunc(gl.ONE, gl.ONE);
      let mx = 0, my = 0, qx = 0, qy = 0; for (let i = m.s; i < m.s + m.n; i++) { mx += X[i]; my += Y[i]; qx += QX[i]; qy += QY[i]; } const A0 = [mx / m.n, my / m.n, Math.cos(m.a), Math.sin(m.a)], A1 = [qx / m.n, qy / m.n, 0, 0];
      let u = use(P.field); gl.uniform4fv(u.uBox, box); gl.uniform4fv(u.uAf, A0); gl.uniform4fv(u.uAg, A1); gl.bindVertexArray(I.field.va); gl.bindBuffer(gl.ARRAY_BUFFER, I.field.b); for (let i = 0; i < 3; i++) gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 48, i * 16 + m.i0 * 48); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m.n);
      u = use(P.claim); gl.uniform4fv(u.uBox, box); gl.uniform4fv(u.uOB, OB); gl.uniform1i(u.uId, m.ch); quad();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, pw, ph); bind(5, f0); bind(6, f1); bind(7, shapeOf(m.k));
      const k = KINDS[m.k], pr = k.sugar ? P.sugar : k.glitter ? P.stars : P.body, b = m.mouth; u = use(pr); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform4fv(u.uBox, box); gl.uniform4fv(u.uAf, A0); gl.uniform4fv(u.uAg, A1); gl.uniform1f(u.uPx, 1 / (project(1, 2)[0] - project(0, 2)[0]) / pw); gl.uniform1f(u.uR, m.R); gl.uniform1f(u.uLid, S.lid); gl.uniform1f(u.uAng, m.a); gl.uniform3fv(u.uTint, k.tint); gl.uniform3fv(u.uHot2, k.hot);
      E.fill(0); m.eyes.forEach((e, i) => E.set([e.x, e.y, e.r * (e.sc ?? 1) * e.s, 1], i * 4)); gl.uniform4fv(u.uE, E);
      gl.uniform4f(u.uMo, b.x, b.y, b.a, b.r * Math.max(.06, b.s)); gl.uniform4f(u.uM, Math.min(b.sx, b.fit), Math.min(b.sy, b.fiy), b.dr || 0, b.open || 0); gl.uniform4f(u.uM2, b.smile ?? .55, k.teeth, k.blush * (1 - b.m * .8), b.wob || 0); gl.uniform4f(u.uFS, w / FW, h / FH, 1 / FW, 1 / FH); quad();
    }
    I.eye.n = 0; for (const m of mon) { const k = KINDS[m.k]; m.eyes.forEach((e, i) => { const c = Math.cos(e.a), s = Math.sin(e.a), lx = e.lx * c + e.ly * s, ly = -e.lx * s + e.ly * c; I.eye.put(e.x, e.y, 0, e.r * (e.sc ?? 1) * e.s * Math.min(1, Math.max(0, e.s * 5 - .8)), lx, ly, 1.15 - e.lid * 1.2, -1.15 + e.low * 1.05, ...k.tint, e.a, ...k.iris, e.pu, e.full ? 1 : .94, .25 + .75 * e.m, e.j * 2.1 + e.t * .4, 0); }); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use(P.eye); I.eye.draw();
    if (S.lid < 20) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const u = use(P.lid); bind(8, lidT); lid(u); }
    if (puffs.length) { gl.blendFunc(gl.ONE, gl.ONE); I.sp.n = 0; for (const p of puffs) I.sp.put(...p); use(P.sp); I.sp.draw(); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); use(P.front); quad();
  }
  function lid(u) { const w = 3.36; gl.uniform4f(u.uRc, 0, S.lid + LIDY, w, w / lidA); gl.uniform1f(u.uA, 1); quad(); }
  return { gl, resize, frame, project, unproject, shapeOf };
}
export const LIDY = 1.32; // the picture's middle above the plate's underside
