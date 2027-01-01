// The monsters as everybody sees them: the jelly of gl.js, only juicier. Rounder bodies, clearer jelly with light moving inside, crisp shine, colours that spill onto the neighbours,
// ears and spikes that jiggle after them. Never realistic: Tyler found real skin terrifying (0.6.8), so no pores, wrinkles, gums or veins. gl.js alone is the plain look from before.
import { KINDS, field, ZS } from './monsters.js';
import { N as RAYS, place } from './jelly.js';
const MAXN = 7;
// ---- bodies: surface nets again, but only near the skin, much finer, and every point also knows how sheltered it is, how thin the jelly is there, and how far it sticks out
export function fineMesh(kind, n) { const g = fineSteps(kind, n); let q; while (!(q = g.next()).done); return q.value; }
function* fineSteps(kind, n) { // stops every so often, so that a big one can be made a little at a time
  const f = field(kind.parts), B = 1.68, nz = Math.ceil(n * .7), h = 2 * B / (n - 1), oz = -(nz - 1) * h / 2, oy = -1.27, C = 4;
  const val = new Float32Array(n * n * nz).fill(9), ids = new Int32Array(n * n * nz).fill(-1), at = (i, j, k) => i + n * (j + n * k), blocks = [];
  for (let k = 0; k < nz; k += C) for (let j = 0; j < n; j += C) for (let i = 0; i < n; i += C) {
    const v = f(-B + (i + C / 2) * h, oy + (j + C / 2) * h, oz + (k + C / 2) * h), far = Math.abs(v) > h * C * 1.35; if (!far) { blocks.push(i, j, k); if (blocks.length % 24 === 0) yield; }
    for (let c = k; c < Math.min(k + C, nz); c++) for (let b = j; b < Math.min(j + C, n); b++) for (let a = i; a < Math.min(i + C, n); a++) val[at(a, b, c)] = far ? v : f(-B + a * h, oy + b * h, oz + c * h);
  }
  const pos = [], idx = [], each = fn => { for (let q = 0; q < blocks.length; q += 3) for (let c = blocks[q + 2]; c < Math.min(blocks[q + 2] + C, nz - 1); c++) for (let b = blocks[q + 1]; b < Math.min(blocks[q + 1] + C, n - 1); b++) for (let a = blocks[q]; a < Math.min(blocks[q] + C, n - 1); a++) fn(a, b, c); };
  yield; each((i, j, k) => {
    let sx = 0, sy = 0, sz = 0, c = 0; const g = (a, b, d) => val[at(i + a, j + b, k + d)];
    const e = (a, b, d, a2, b2, d2) => { const u = g(a, b, d), v = g(a2, b2, d2); if (u < 0 === v < 0) return; const t = u / (u - v); sx += a + (a2 - a) * t; sy += b + (b2 - b) * t; sz += d + (d2 - d) * t; c++; };
    for (let p = 0; p < 2; p++) for (let q = 0; q < 2; q++) { e(0, p, q, 1, p, q); e(p, 0, q, p, 1, q); e(p, q, 0, p, q, 1); }
    if (c) { ids[at(i, j, k)] = pos.length / 3; pos.push(-B + (i + sx / c) * h, oy + (j + sy / c) * h, oz + (k + sz / c) * h); }
  });
  const quad = (a, b, c, d, flip) => { if (Math.min(a, b, c, d) < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  yield; each((i, j, k) => { if (!i || !j || !k) return; const v = val[at(i, j, k)] < 0;
    if (v !== val[at(i + 1, j, k)] < 0) quad(ids[at(i, j - 1, k - 1)], ids[at(i, j, k - 1)], ids[at(i, j, k)], ids[at(i, j - 1, k)], !v);
    if (v !== val[at(i, j + 1, k)] < 0) quad(ids[at(i - 1, j, k - 1)], ids[at(i - 1, j, k)], ids[at(i, j, k)], ids[at(i, j, k - 1)], !v);
    if (v !== val[at(i, j, k + 1)] < 0) quad(ids[at(i - 1, j - 1, k)], ids[at(i, j - 1, k)], ids[at(i, j, k)], ids[at(i - 1, j, k)], !v); });
  const nb = pos.length / 3, nv = nb, P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), D = new Uint8Array(nv * 4), E = .01; P.set(pos);
  for (let i = 0; i < nb * 3; i += 3) {
    let gx, gy, gz; if (i % 300 === 0) yield;
    for (let s = 0; s < 3; s++) {
      const x = P[i], y = P[i + 1], z = P[i + 2];
      gx = (f(x + E, y, z) - f(x - E, y, z)) / (2 * E); gy = (f(x, y + E, z) - f(x, y - E, z)) / (2 * E); gz = (f(x, y, z + E) - f(x, y, z - E)) / (2 * E);
      const g2 = gx * gx + gy * gy + gz * gz || 1; if (s < 2) { const d = f(x, y, z) / g2; P[i] -= gx * d; P[i + 1] -= gy * d; P[i + 2] -= gz * d; }
    }
    const l = Math.hypot(gx, gy, gz) || 1, X = P[i], Y = P[i + 1], Z = P[i + 2], a = gx / l, b = gy / l, c = gz / l; N[i] = a; N[i + 1] = b; N[i + 2] = c;
    let o = 0, w = 1; for (const s of [.05, .11, .2, .34]) { o += Math.max(0, s - f(X + a * s, Y + b * s, Z + c * s)) / s * w; w *= .72; }
    const thin = 1 - Math.min(1, Math.max(0, -f(X - a * .4, Y - b * .4, Z - c * .4) / .36)), q = i / 3 * 4;
    D[q] = 255 * Math.max(0, 1 - o * .62); D[q + 1] = 255 * thin; D[q + 3] = 255 * Math.min(1, Math.max(0, Math.hypot(X, Y, Z / ZS) - 1) / .6);
  }
  const front = (x, y) => { let z = 1.2; for (let i = 0; i < 40; i++) { const d = f(x, y, z); if (d < .002) break; z -= Math.max(d, .004); } return Math.max(z, 0); };
  return { P, N, D, I: new Uint16Array(idx), eyes: kind.eyes.map(([x, y, r, z]) => ({ x, y, r, z: z ?? front(x, y) - r * .42 })) };
}

// ---- the original shaders with better jelly. sub() stops the build if gl.js changed underneath
const sub = (s, ...r) => { for (const [a, b] of r) { if (!s.includes(a)) throw Error('juicy.js: not found: ' + a); s = s.replace(a, () => b); } return s; };
const better = LIB => sub(LIB,
  [LIB.slice(LIB.indexOf('  // tiny air bubbles held inside'), LIB.indexOf('  if(glit>.5&&(glit<1.5')), ''], // no air bubbles here: they blinked on the phone, and Tyler wanted them gone
  ['vec3 outc(vec3 c)', `uniform sampler2D uEnvH; uniform float uPx;
vec3 envh(vec3 d,float l){vec3 c=textureLod(uEnvH,vec2(.5+atan(d.x,-d.z)/TAU,acos(clamp(d.y,-1.,1.))/3.14159),max(l+1.,uPx)).rgb;return c*c*16.;}
vec3 outc(vec3 c)`],
  // the room seen upside down through the jelly, as in a glass marble
  ['4.6).rgb)*mix(vec3(1),uMood,.8);', `4.6).rgb);{vec2 lz=pl(s)+vec2(-N.x,N.y)*R*(.066+.02*dot(N.xy,N.xy))/uK; back=mix(back,lin(textureLod(uPlate,lz,1.7).rgb),.68)*mix(vec3(1),uMood,.8);}`],
  // more light through it, less paint on it: a deep middle, a bright pool where the window's light gathers, and a thin crescent of it on the far wall
  ['vec3 c=ab*back*(.28+1.15*lo*lo)*mix(1.,.72,co)+body*(.035+.66*wr*wr*wr*wr)', `float cre=pow(max(dot(ex,-LW),0.),22.),pool=pow(max(dot(ex,normalize(vec3(.42,-.72,-.35))),0.),2.5);
  {float bl=dot(back,vec3(.3,.5,.2));back*=(.55+1.5*bl)/(1.+1.6*bl*bl);back=mix(back,vec3(dot(back,vec3(.3,.5,.2))),.45);}float eg=smoothstep(.0,.30,nv)*smoothstep(.72,.34,nv);ab=exp(-sig*(.60+tt*.82)); vec3 c=ab*back*(.26+.80*lo*lo)+exp(-sig*1.42)*(.31+.60*wr*wr*wr)+exp(-sig*1.45)*pool*pool*.80;
  {vec3 wq=op*1.35+rfo*.9;float cw=ns(wq+vec3(uTime*.10,-uTime*.07,0.))*.6+ns(wq*2.1-vec3(0.,uTime*.12,uTime*.05))*.4;c+=exp(-sig*1.05)*pow(1.-min(abs(cw-.5)*2.4,1.),2.6)*(.04+.95*pool+.35*foc)*.34;c+=mix(H,T,.6)*smoothstep(.12,.24,nv)*smoothstep(.40,.26,nv)*(.05+.30*wr*wr+.35*pool);} // light rippling inside, and the bright line just within the edgec*=1.-.20*eg*(1.-.75*pool)`],
  ['body*max(dot(N,LAMP),0.)*vec3(.34,.18,.08)', 'body*max(dot(N,LAMP),0.)*vec3(.26,.13,.06)'],
  ['*foc*1.7+', '*(foc*1.0+cre*1.5)+'],
  ['.16*(p-n)+1.', '.09*(p-n)+1.'],
  ['c+=mix(H,T,.5)*pow(1.-nv,2.2)*(.05+.2*wr);', 'c+=mix(H,T,.6)*pow(1.-nv,2.6)*(.08+.42*wr*wr);'],
  ['env(rr,sug>0.?2.2:glit>1.5&&glit<2.5?3.:crisp(rr,-2.))*fr*1.75', '(sug>0.?env(rr,2.2):glit>1.5&&glit<2.5?env(rr,3.):envh(rr,log2(length(fwidth(N))*420.+1.)-1.))*fr*2.1']);
const RBV = `
uniform mat4 uVP; uniform sampler2D uRing; uniform float uRow,uTime; uniform vec4 uPos,uA,uSw; uniform mat3 uT; // uSw: how far ears trail (x, y), ripple, breath
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aD;
out vec3 vP,vN,vO; out vec2 vC; out vec4 vD;
vec4 rf(int i){return texelFetch(uRing,ivec2((i+${RAYS})%${RAYS},int(uRow)),0);}
vec4 ring(float th,out float dv){float u=fract(th/TAU+1.)*${RAYS}.;int i=int(floor(u));float f=u-floor(u);vec4 a=rf(i-1),b=rf(i),c=rf(i+1),d=rf(i+2),m=(c-a)*.5,n=(d-b)*.5,p=2.*b-2.*c+m+n,q=-3.*b+3.*c-2.*m-n;dv=((3.*p.x*f+2.*q.x)*f+m.x)*${RAYS}./TAU;return ((p*f+q)*f+m)*f+b;}
void main(){
  float ot=aD.w,sw=ot*ot*.9*(1.+.35*sin(aP.x*5.)); vec3 a=aP+aN*(uSw.w*(1.-ot)+uSw.z*.022*sin(length(aP.xy-vec2(0.,-.8))*9.-uTime*34.)); a.xy+=uSw.xy*sw; a=uT*a; vec3 m=uT*aN;
  vec3 q=vec3(a.x*uA.x-a.y*uA.y,a.x*uA.y+a.y*uA.x,a.z), n=vec3(m.x*uA.x-m.y*uA.y,m.x*uA.y+m.y*uA.x,m.z);
  float r=length(q.xy),dv; vec4 g=ring(atan(q.y,q.x),dv); float w=smoothstep(0.,.7,r), s=1.+(g.x-1.)*w, ds=dv*w;
  vec2 er=r>1e-4?q.xy/r:vec2(1,0), et=vec2(-er.y,er.x); float k=r>1.?s+(r-1.)*g.z:s*r;
  float nr=dot(n.xy,er), nt=dot(n.xy,et); vec2 nn=er*nr/s+et*(nt-ds/s*nr)/s;
  vN=vec3(nn,n.z/uA.z); vP=uPos.xyz+vec3(er*k,q.z*uA.z)*uPos.w; vO=aP; vC=vec2(clamp(g.w,0.,1.)*w,r); vD=aD; gl_Position=uVP*vec4(vP,1.);
}`;
const skinOf = BODYF => sub(BODYF,
  ['in vec2 vC;', `in vec2 vC; in vec4 vD; uniform vec4 uNb[${MAXN}]; uniform vec3 uNc[${MAXN}];`],
  ['float ao=1.-.72*vC.x', 'float ao=mix(.55,1.,vD.x)*(1.-.5*vC.x'],
  ['(1.-.55*max(N.z,0.));', '(1.-.55*max(N.z,0.)));'],
  ['float d=length(vO.xy-uE[i].xy)-uE[i].z*uE[i].w;ey=max(ey,smoothstep(.13,-.02,d));} ao*=1.-.42*ey;', 'float d=length(vO.xy-uE[i].xy-vec2(.03,-.05)*uE[i].z*2.)-uE[i].z*uE[i].w;ey=max(ey,smoothstep(.17,-.04,d));} ao*=1.-.36*ey;'],
  ['uTint,uHot,uPos.w,ao,SUGAR,GLIT);', `uTint,uHot,uPos.w,ao,SUGAR,GLIT);
  {float nv=clamp(dot(N,V),0.,1.),wr=.5+.5*dot(N,LW),gel=GLIT<1.5||GLIT>3.5&&GLIT<4.5||GLIT>7.5&&GLIT<9.5||GLIT>10.5&&GLIT<11.5||GLIT>15.5&&GLIT<16.5?1.:GLIT>6.5&&GLIT<7.5||GLIT>9.5&&GLIT<10.5?0.:.3;gel*=SUGAR>0.?.45:1.;
    vec3 jt=mix(uTint,uHot,.55);c+=jt*vD.y*vD.w*gel*(.10+.42*wr*wr); // thin ears and spikes let the light through
    c+=uHot*uTint*gel*pow(1.-nv,1.6)*(.06+.30*wr*wr*wr); // a lit edge on the window side
    c+=jt*gel*.16*pow(max(dot(N,normalize(vec3(.35,-.75,.45))),0.),2.); // light gathered at the bottom
    float oc=0.;vec3 bl=vec3(0.);for(int i=0;i<${MAXN};i++){if(uNb[i].w<=0.)break;vec3 d=uNb[i].xyz-vP;float l=length(d),f=clamp((dot(N,d/l)+.2)/1.2,0.,1.)*min(1.,uNb[i].w*uNb[i].w/(l*l));f*=f;oc+=f;bl+=uNc[i]*f;}
    c*=1.-.42*min(oc,1.);c+=bl*(.30+.35*gel)*(.35+.65*uTint); // neighbours shade each other and tint each other
    float hs=max(dot(N,normalize(LW+V)),0.);c+=vec3(1.,.98,.95)*(.05*pow(hs,14.)+.10*pow(hs,70.))*(SUGAR>0.?.3:1.);}`]);
// Eyes: the same big friendly ones, with a lens, a brighter iris and a soft shadow under the lid
const EYE = `
in vec3 vN,vP; flat in vec4 vL,vT,vI; out vec4 o;
void main(){
  vec3 n=normalize(vN),V=normalize(uEye-vP); float c=cos(vT.w),s=sin(vT.w); vec3 N=vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z);
  float lt=vL.z-.16*n.x*n.x, lb=vL.w+.2*n.x*n.x, px=fwidth(n.y)*1.2; vec3 T=vT.rgb;
  vec2 lk=clamp(vL.xy,-.62,.62); vec3 g=normalize(vec3(lk,sqrt(max(.1,1.-dot(lk,lk))))); float cd=clamp(dot(n,g),-1.,1.),an=acos(cd*.99999), pu=vI.w;
  float wr=.5+.5*dot(N,LW); vec3 w=mix(vec3(.97,.95,.94),T*.7+.25,.55*pow(1.-clamp(n.z,0.,1.),1.5))*(.40+.66*wr); w+=T*.10*smoothstep(.1,-.9,n.y);
  vec3 t1=normalize(cross(vec3(0.,1.,0.),g)),t2=cross(g,t1); vec2 e2=vec2(dot(n,t1),dot(n,t2)); float ang=atan(e2.y,e2.x+1e-5),ir=.74,e=fwidth(an),q=an/ir;
  float fib=.5+.5*sin(ang*19.+sin(ang*7.)*2.),fb2=.5+.5*sin(ang*43.+sin(ang*5.)*3.),fb3=.5+.5*sin(ang*89.+sin(ang*11.)*2.5+q*3.),qp=clamp((an-pu)/(ir-pu+1e-3),0.,1.);
  vec3 I=vI.rgb; vec3 ic=I*mix(.45,1.35,smoothstep(1.,.45,q))*(.72+.24*fib*smoothstep(.25,.75,q)+.16*fb2+.16*fb3*smoothstep(.0,.3,qp)); ic*=1.+.34*exp(-(qp-.20)*(qp-.20)*80.)*(.55+.45*sin(ang*31.+1.))-.30*smoothstep(.14,0.,qp); ic+=(I*1.2+.10)*pow(clamp(.5-.62*e2.y/ir-.2*e2.x,0.,1.),2.2)*1.15; ic*=1.-.72*smoothstep(.80,1.,q); ic*=.80+.35*wr;
  w*=1.-.22*smoothstep(ir+.16,ir,an); w=mix(w,ic,smoothstep(ir+e,ir-e,an)); w=mix(w,vec3(.010,.006,.018)+I*.05*smoothstep(-.1,-.5,e2.y),smoothstep(pu+e*1.4,pu-e*1.4,an));
  w*=1.-.42*smoothstep(.34,-.02,lt-n.y);
  float nv=clamp(dot(N,V),0.,1.); w+=envh(reflect(-V,N),.6)*(.045+.5*pow(1.-nv,4.))*1.3;
  float h1=length((n.xy-vec2(-.27,.34))*vec2(1.,1.08)),h2=length(n.xy-vec2(.27,-.28)),h3_=length(n.xy-vec2(-.02,.50)); w=mix(w,vec3(1.25),smoothstep(.205+px*.8,.195-px*.8,h1)*.97); w+=smoothstep(.115,.07,h2)*.55+smoothstep(.06,.03,h3_)*.5;
  float cl=max(smoothstep(-px,px,n.y-lt),smoothstep(-px,px,lb-n.y));
  if(cl>0.){float ed=min(abs(n.y-lt),abs(n.y-lb));vec3 sg=exp(log(clamp(T,.02,.97))*1.05);vec3 l=sg*(.30+.88*wr*wr*wr)+sg*.22*pow(1.-nv,2.)+envh(reflect(-V,N),1.)*.085+env(reflect(-V,N),4.)*.03;l*=.62+.38*smoothstep(0.,.11,ed);l+=sg*.25*exp(-(ed-.12)*(ed-.12)*400.);w=mix(w,l,cl);}
  o=vec4(outc(w),1);
}`;

// ---- the renderer's second half. x is what gl.js lends: its context, helpers and camera
const mv = (R, v) => [R[0] * v[0] + R[3] * v[1] + R[6] * v[2], R[1] * v[0] + R[4] * v[1] + R[7] * v[2], R[2] * v[0] + R[5] * v[1] + R[8] * v[2]];
const FOIL = { 2: 13, 5: 14 }, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const lookId = (k, shiny) => shiny ? `0_${FOIL[k.glitter] || 12}` : `${k.sugar || 0}_${k.glitter || 0}`;
export async function createReal(x, onProgress = () => { }) {
  const { gl, start, finish, use, SP, GOOV, QUAD } = x, par = gl.getExtension('KHR_parallel_shader_compile'), wait = ms => new Promise(r => setTimeout(r, ms)); let done = 0, steps = 1; const tick = () => onProgress(Math.min(1, ++done / steps));
  const LIB = better(x.LIB), swap = s => LIB + s.slice(x.LIB.length), defs = id => { const [s, g] = id.split('_'); return `#define SUGAR ${s}.\n#define GLIT ${g}.\n`; };
  const units = p => { gl.useProgram(p.p); for (const [n, i] of [['uEnvH', 6], ['uHD', 9]]) if (p.u[n]) gl.uniform1i(p.u[n], i); return p; };
  // programs: all started together, the browser compiles them side by side; the rarer looks follow in the background
  const warm = [], jobs = [], P = {}, B = {}, G = {}, job = (o, k, v, f, d = '', need = true) => jobs.push({ o, k, q: null, v, f, d, need });
  const ids = [...new Set(KINDS.flatMap(k => [lookId(k), lookId(k, true)]))], early = ['0_0', '1_0', '0_12', '0_1', '0_4'], body = skinOf(swap(SP.body)), goo = sub(swap(SP.goo), ['if(d>.03)discard;', 'if(d>.014)discard;'], ['c+=uHot*uFx.z*.5;', 'c+=uHot*uFx.z*.34;']);
  job(P, 'eye', SP.eyeV, LIB + EYE); job(P, 'plate', QUAD, sub(SP.plate, ['(1.+g.rgb*1.5)+g.rgb*.10', '(1.+g.rgb*2.2)+g.rgb*.12'])); job(P, 'front', QUAD, sub(SP.front, ['(1.+g.rgb*1.6)', '(1.+g.rgb*2.2)']));
  for (const id of ids) job(B, id, RBV, body, defs(id), early.includes(id)); for (const id of ids.filter(i => !/_1[234]$|_17$/.test(i))) job(G, id, GOOV, goo, defs(id), false);
  // bodies: three sizes, by how big somebody is on the screen. Triangles much smaller than a few pixels cost the phone a lot and show nothing (they were most of the work until 0.6.53)
  const mesh = KINDS.map(() => ({})), upload = m => { const vao = gl.createVertexArray(), mk = (d, t = gl.ARRAY_BUFFER) => { gl.bindBuffer(t, gl.createBuffer()); gl.bufferData(t, d, gl.STATIC_DRAW); }; gl.bindVertexArray(vao); mk(m.P); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); mk(m.N); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0); mk(m.D); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 0, 0); mk(m.I, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return { vao, n: m.I.length, eyes: m.eyes }; };
  steps = jobs.filter(j => j.need).length + KINDS.length + 1; const setEnv = im => x.tex(6, im, gl.REPEAT, true);
  const next = () => { const run = jobs.filter(j => j.q), wantd = jobs.find(j => !j.q); if (wantd && run.length < (par ? 6 : 1)) { wantd.q = start(wantd.v, wantd.f, wantd.d); return true; } const j = run.find(j => !par || gl.getProgramParameter(j.q.p, par.COMPLETION_STATUS_KHR)); if (!j) return false; j.o[j.k] = units(finish(j.q)); if (j.o !== P) warm.push([j.o, j.o[j.k]]); if (j.o === P && j.k === 'front') gl.uniform1i(P.front.u.uHD, 10); jobs.splice(jobs.indexOf(j), 1); if (j.need) tick(); return true; };
  jobs.sort((a, b) => b.need - a.need); const made = globalThis.shapes; let mi = 0, since = performance.now(); /* shapes: index.html has had them made beside the sign's entrance; without that help they are made here */ while (mi < KINDS.length || jobs.some(j => j.need)) { let busy = false; if (mi < KINDS.length) { const m = made?.got[mi]; if (m || !made?.w || performance.now() - since > 2500) { mesh[mi].lo = upload(m?.lo || fineMesh(KINDS[mi], 60)); mesh[mi].tiny = upload(m?.tiny || fineMesh(KINDS[mi], 36)); mi++; tick(); busy = true; if (m) since = performance.now(); } } if (jobs.some(j => j.need)) busy = next() || busy; await wait(busy ? 0 : 16); }
  const later = KINDS.map((_, i) => i).filter(i => KINDS[i].R > 1).sort((a, b) => KINDS[b].R - KINDS[a].R); let making = null, helper = null, waiting = false;
  try { helper = made?.w || new Worker(new URL('./mesher.js', import.meta.url), { type: 'module' }); globalThis.shapes = null; helper.onmessage = e => { if (!e.data.m) return; waiting = false; mesh[e.data.i].hi = upload(e.data.m); later.splice(later.indexOf(e.data.i), 1); if (!later.length) { helper.terminate(); helper = null; } }; helper.onerror = e => { e.preventDefault?.(); helper = null; }; } catch { helper = null; } // the sharpest monsters are made beside the game, not in it
  function warmUp() { // the phone finishes a shader the first time it draws with it, which would be in the middle of the first big merge. So each one draws a speck nobody sees as soon as it is ready
    const [o, p] = warm.pop(); use(p); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); if (o === G) { gl.uniform4f(p.u.uBox, 0, 0, 0, 0); gl.bindVertexArray(x.quadV); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } else { gl.uniform4f(p.u.uPos, 0, 0, -99, 0); gl.enable(gl.CULL_FACE); gl.bindVertexArray(mesh[0].lo.vao); gl.drawElements(gl.TRIANGLES, 3, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE); } }
  function idle(calm) { if (warm.length) warmUp(); else if (jobs.length) { if (par || calm) next(); } else if (helper) { if (later.length && !waiting) { waiting = true; helper.postMessage(later[0]); } } else if (later.length && calm) { making ??= fineSteps(KINDS[later[0]], 96); const end = performance.now() + 5; let q; do q = making.next(); while (!q.done && performance.now() < end); if (q.done) { mesh[later.shift()].hi = upload(q.value); making = null; } } }
  // eyeballs, in two sizes as well. Only the side that faces the room: nobody sees the back
  const mk = (d, t = gl.ARRAY_BUFFER, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; };
  const ball = (U, W, max) => { const bp = [], bi = []; for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) { const a = j / W * Math.PI * .64, b = i / U * Math.PI * 2; bp.push(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)); if (j < W && i < U) { const q = j * (U + 1) + i; bi.push(q, q + U + 1, q + 1, q + 1, q + U + 1, q + U + 2); } }
    const e = { d: new Float32Array(max * 16), n: 0, max, len: bi.length, v: gl.createVertexArray() }; gl.bindVertexArray(e.v); mk(new Float32Array(bp)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); mk(new Uint16Array(bi), gl.ELEMENT_ARRAY_BUFFER); e.b = mk(e.d, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(1 + i, 1); } gl.bindVertexArray(null); return e; };
  const EYES = [ball(22, 9, 700), ball(44, 18, 200)];
  // ---- small life: the face turns a little after the eyes, ears trail behind, a knock sends a ripple, and now and then somebody yawns, giggles, looks about or shimmies
  const life = new WeakMap(); let now = 0;
  function live(b, F, dt) {
    let s = life.get(b); const vx = b.vx || 0, vy = b.vy || 0, bw = b.w || 0, R0 = b.R0 || 1; if (!s || !(s.sx + s.sy + s.yaw + s.pit < 9)) life.set(b, s = { yaw: 0, pit: 0, yv: 0, pv: 0, sx: 0, sy: 0, svx: 0, svy: 0, vx, vy, w: bw, rip: 0, rt: 9, bx: 0, by: 0, act: 0, at: 3 + Math.random() * 12, ap: 0, len: 1, br: Math.random() * 6, seed: hash(b.id || Math.random() * 99), lo: 0, la: 0 });
    if (dt <= 0) return s; const ca = Math.cos(b.a), sa = Math.sin(b.a), stone = b.stone === 'ice' || b.stone === 'egg', still = stone ? 0 : 1, big = 1 / (1 + R0 * .5);
    let gx = F.lx * still, gy = F.ly * still; if (s.act === 3) { gx += Math.sin(s.ap * 12.5) * .5; gy += .15 * Math.sin(s.ap * 6.3); } const e = 1 - Math.exp(-dt * 30), lo = gx * ca + gy * sa, la = -gx * sa + gy * ca; s.lo += (lo - s.lo) * e; s.la += (la - s.la) * e;
    const st = 50 + 80 * big, dm = 2 * Math.sqrt(st) * .55; s.yv += ((clamp(s.lo * .6, -.27, .27) - s.yaw) * st - s.yv * dm) * dt; s.pv += ((clamp(-s.la * .4, -.16, .18) - s.pit) * st - s.pv * dm) * dt; s.yaw += s.yv * dt; s.pit += s.pv * dt;
    const ax = clamp((vx - s.vx) / dt, -260, 260), ay = clamp((vy - s.vy) / dt, -260, 260), aw = clamp((bw - s.w) / dt, -60, 60), hit = Math.hypot(vx - s.vx, vy - s.vy); s.vx = vx; s.vy = vy; s.w = bw; const lx = ax * ca + ay * sa, ly = -ax * sa + ay * ca, g = .008 / Math.max(.6, R0 ** .4), shim = s.act === 4 ? Math.sin(s.ap * 25) * Math.sin(s.ap * Math.PI) * 60 : 0;
    s.svx += (-s.sx * 300 - s.svx * 5 + (-lx * g + aw * .018) * 60 * still - s.yv * 6 + shim) * dt; s.svy += (-s.sy * 380 - s.svy * 6.5 - ly * g * 34 * still) * dt; s.sx = clamp(s.sx + s.svx * dt, -.42, .42); s.sy = clamp(s.sy + s.svy * dt, -.4, .4);
    if (hit > 2.4 && s.rt > .12 && !stone) { s.rip = Math.min(1, hit * .09); s.rt = 0; } s.rt += dt; s.br += dt * (1.5 + 1.4 * big);
    if (s.act) { s.ap += dt / s.len; if (s.ap >= 1) { s.act = 0; s.at = 5 + Math.random() * 16; } } else if ((s.at -= dt) < 0) { if (F.open < .2 && F.lid < .3 && !b.merging && !b.held && still && Math.hypot(vx, vy) < 1) { s.act = 1 + Math.floor(Math.random() * 4); s.ap = 0; s.len = [0, 1.8, 1.1, 1.5, 1][s.act]; } else s.at = 2; }
    return s;
  }
  const E = new Float32Array(16), NB = new Float32Array(MAXN * 4), NC = new Float32Array(MAXN * 3), T3 = new Float32Array(9), JUICE = KINDS.map(k => (k.glow || k.tint).map(v => v * v * .8));
  function bodies(list, row0, t) {
    const dt = clamp(t - now, 0, .05); if (row0 === 0) now = t; for (const e of EYES) e.n = 0; const step_ = row0 ? bodies.dt : bodies.dt = dt; if (!list.length) return; x.rings(list, row0); let was = null, u; gl.enable(gl.CULL_FACE);
    list.forEach((b, r) => {
      const k = KINDS[b.kind], F = b.face, z = b.z || 0, ca = Math.cos(b.a), sa = Math.sin(b.a), sc = b.shrink ?? 1, s = live(b, F, step_), rp = x.pxOf(b) * sc, sug = b.shiny ? 0 : k.sugar || 0, pr = B[lookId(k, b.shiny)] || B[b.shiny ? '0_12' : sug ? '1_0' : '0_0']; if (pr !== was) { was = pr; u = use(pr); }
      let { open, lid, low, smile, wide } = F; const q = s.ap, h = Math.sin(Math.PI * q); let jig = 0;
      if (s.act === 1) { const y = clamp(h * 1.5, 0, 1) ** 1.5; open = Math.max(open, y * .9); lid = Math.max(lid, y * .8); low = Math.max(low, y * .4); smile *= 1 - .6 * y; wide *= 1 - .12 * y; } else if (s.act === 2) { open = Math.max(open, .6 * Math.min(1, h * 2) * (.75 + .25 * Math.sin(q * 38))); smile = Math.max(smile, h); low = Math.max(low, .65 * Math.min(1, h * 2)); jig = Math.sin(q * 38) * h * .02; } else if (s.act === 4) smile = Math.max(smile, .9 * h);
      const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), cp = Math.cos(s.pit), sp = Math.sin(s.pit); T3.set([cy, 0, -sy, sy * sp, cp, cy * sp, sy * cp, -sp, cy * cp]); E.fill(0);
      const me = mesh[b.kind], bre = b.stone === 'ice' || b.stone === 'egg' ? 0 : Math.sin(s.br) * .014 + jig;
      me.lo.eyes.forEach((e, i) => {
        E.set([e.x, e.y, e.r, F.eye], i * 4); if (b.hidden) return; const ot = clamp((Math.hypot(e.x, e.y) - 1) / .6, 0, 1), sw = ot * ot * .9 * (1 + .35 * Math.sin(e.x * 5)), v = mv(T3, [e.x + s.sx * sw, e.y + s.sy * sw, e.z + bre * .3]), p = place(b, v[0], v[1], v[2]), stalk = k.eyes[i][3] ? 1 : 0; const er = e.r * b.R * F.eye * (sc < 1 ? .55 + .45 * sc : 1), I = EYES[er * rp / (b.R * sc) > 26 ? 1 : 0]; if (I.n >= I.max) return;
        I.d.set([b.x + (p[0] - b.x) * (b.eyeSpread ?? 1), b.y + (p[1] - b.y) * (b.eyeSpread ?? 1), z + p[2] * sc + (b.eyeOut || 0), er, s.lo + s.yaw * .3 - e.x * .22 * (1 - stalk), s.la - s.pit * .3, 1.15 - lid * 1.2 - k.lid * (1 - F.awake) * .9, -1.15 + low * 1.05, ...k.tint, b.a, ...k.iris, F.pupil * 1.04 + .012 * Math.sin(t * 2 + s.seed * 30)], 16 * I.n++);
      });
      // who is close enough to matter
      NB.fill(0); if (!b.tiny) { const cand = []; for (const o of list) if (o !== b && Math.abs((o.z || 0) - z) < 1) { const d = Math.hypot(o.x - b.x, o.y - b.y) - o.R - b.R; if (d < 1.3) cand.push([d, o]); } cand.sort((a, b) => a[0] - b[0]); cand.slice(0, MAXN).forEach(([, o], i) => { NB.set([o.x, o.y, o.z || 0, o.R * .97 * (o.shrink ?? 1)], i * 4); NC.set(JUICE[o.kind], i * 3); }); }
      gl.uniform1f(u.uRow, row0 + r); gl.uniform4f(u.uPos, b.x, b.y, z, b.R * sc); gl.uniform4f(u.uA, ca, sa, b.zs, 0); gl.uniform3fv(u.uTint, k.tint); gl.uniform3fv(u.uHot, k.hot); gl.uniform4fv(u.uE, E); gl.uniform4fv(u.uNb, NB); gl.uniform3fv(u.uNc, NC); gl.uniformMatrix3fv(u.uT, false, T3);
      gl.uniform4f(u.uSw, s.sx, s.sy, s.rip * Math.exp(-s.rt * 5) * (s.rt < 1.3 ? 1 : 0), bre); gl.uniform4f(u.uM, k.mouth[0], k.mouth[1], k.mouth[2] * wide, open); gl.uniform4f(u.uM2, smile, b.face.teeth ?? k.teeth, b.face.blush ?? k.blush, F.wob); gl.uniform4f(u.uFx, sug, 0, b.flash || 0, b.hidden ? 1 : b.frost || 0); gl.uniform1f(u.uPx, Math.max(0, Math.log2(326 / Math.max(8, rp))));
      const g = rp < 90 ? me.tiny : rp > 230 && me.hi || me.lo; gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0);
    });
    gl.disable(gl.CULL_FACE); if (EYES[0].n + EYES[1].n) { const v = use(P.eye); gl.uniform1f(v.uPx, 1.5); for (const e of EYES) if (e.n) { gl.bindVertexArray(e.v); gl.bindBuffer(gl.ARRAY_BUFFER, e.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, e.d, 0, e.n * 16); gl.drawElementsInstanced(gl.TRIANGLES, e.len, gl.UNSIGNED_SHORT, 0, e.n); } }
  }
  return { life, P, bodies, idle, setEnv, busy: () => jobs.length + warm.length + later.length, goo(kind) { const g = G[lookId(KINDS[kind])] || Object.values(G)[0]; if (!g) return null; const u = use(g); gl.uniform1f(u.uPx, 1); return u; } };
}
