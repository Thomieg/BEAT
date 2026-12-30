// The original jelly shaders of Jar of Weirdos, copied from ../merge-monsters/gl.js so this page stands on its own.
const K = 1; export const EYE = [0, 10, 40]; const TGT = [0, 5.5, 0]; export const DIST = Math.hypot(40, 4.5);
export const COMMON = `#version 300 es
precision highp float; precision highp sampler2D;
#define TAU 6.2831853
`;
export const LIB = `
#ifndef GLIT
#define SUGAR uFx.x
#define GLIT uFx.y
#endif
uniform sampler2D uPlate,uEnv,uGlow; uniform vec4 uCrop; uniform vec2 uRes; uniform vec3 uEye; uniform float uTime,uK; uniform vec3 uMood;
const vec3 LW=normalize(vec3(-.55,.5,.62)), LAMP=normalize(vec3(.82,.18,.5));
vec3 lin(vec3 c){return c*c*(c*.3+.7);}
vec3 env(vec3 d,float l){vec3 c=textureLod(uEnv,vec2(.5+atan(d.x,-d.z)/TAU,acos(clamp(d.y,-1.,1.))/3.14159),l).rgb;return c*c*16.;}
vec3 outc(vec3 c){c=max(c,0.);float p=max(c.r,max(c.g,c.b));if(p>.76){float n=1.-.0576/(p-.76+.24);c*=n/p;c=mix(c,vec3(n),1.-1./(.16*(p-n)+1.));}return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
vec2 scr(){return gl_FragCoord.xy/uRes;}
vec2 pl(vec2 s){vec2 n=uCrop.xy+uCrop.zw*(s*2.-1.);return vec2(n.x*.5+.5,.5-n.y*.5);}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float r=0.;for(int k=0;k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,(k>>2)&1);vec3 w=mix(1.-f,f,o);r+=w.x*w.y*w.z*h3(i+o).x;}return r;}
vec3 gW; // where this point sits on the monster, with up always up
// Fake gummy: light soaks through, tints with thickness, gathers on the far side from the window, and the shell stays glossy.
vec3 gummy(vec3 N,vec3 V,vec3 op,vec3 rfo,vec3 T,vec3 H,float R,float ao,float sug,float glit){
  float nv=clamp(dot(N,V),0.,1.); vec3 rf=refract(-V,N,.74); float tt=-2.*dot(rf,N); vec3 ex=normalize(N+rf*tt); vec2 s=scr();
  float fs=0.; vec3 S=N; float gr=9.,gh=0.;
  if(sug>0.){vec3 x=op*30.,b=floor(x-.5);vec3 bd=vec3(0);for(int k=0;k<8;k++){vec3 ce=b+vec3(k&1,(k>>1)&1,(k>>2)&1),r=h3(ce+3.);vec3 d=x-ce-.15-.7*r;float l=dot(d,d);if(l<gr){gr=l;bd=d;gh=r.x;}}S=normalize(N*.75+normalize(bd+1e-3)*.7+(vec3(gh,fract(gh*7.),fract(gh*13.))-.5)*.5);}
  vec3 back=lin(textureLod(uPlate,pl(s)+vec2(-N.x,N.y)*R*.035/uK,4.6).rgb)*mix(vec3(1),uMood,.8);
  vec3 nb=texture(uGlow,s+N.xy*R*.045/uK).rgb;
  vec3 sig=-log(clamp(T,.02,.97)); 
  float tq=uTime;
  if(glit>.5&&glit<1.5){vec3 q=op+rfo*.55;float n=ns(q*2.3+vec3(0,uTime*.05,0))*.65+ns(q*5.)*.35;sig=mix(sig,vec3(1.9,1.7,.12),smoothstep(.42,.62,n));sig=mix(sig,vec3(.05,1.4,.5),smoothstep(.6,.75,ns(q*2.+9.)));}
  vec3 ab=exp(-sig*(.55+tt*.75)), body=exp(-sig*1.35);
  float wr=.5+.5*dot(N,LW), foc=pow(max(dot(ex,-LW),0.),5.)*.9+pow(max(dot(N,normalize(vec3(.55,-.62,.42))),0.),3.)*.55;
  float lo=.5+.5*dot(N,normalize(vec3(.3,-.85,.25))), co=pow(nv,1.6); vec3 c=ab*back*(.28+1.15*lo*lo)*mix(1.,.72,co)+body*(.035+.66*wr*wr*wr*wr)*vec3(1.06,1.,.95)+body*max(dot(N,LAMP),0.)*vec3(.34,.18,.08)+mix(H,T,.35)*(body*.85+.12)*foc*1.7+nb*(ab*.22+.015);
  c+=mix(H,T,.5)*pow(1.-nv,2.2)*(.05+.2*wr);
  if(glit>.5&&(glit<1.5||glit>11.5&&glit<12.5||glit>2.5&&glit<3.5||fs>.5))for(int L=0;L<(glit>2.?1:3);L++){vec3 q=(op+rfo*(.12+.3*float(L)))*(5.+2.5*float(L));vec3 ce=floor(q),r=h3(ce+float(L)*17.);vec2 e=(q-ce).xy-.2-.6*r.xy;float tw=.35+.65*pow(.5+.5*sin(uTime*2.4+r.z*40.),3.);float st=max(0.,1.-length(e)*7.)+max(0.,1.-abs(e.x*e.y)*900.)*max(0.,1.-length(e)*4.)*.7;c+=st*tw*step(.5,r.z)*vec3(1.,.93,.8)*1.3;}
  float mir=0.; float fr=.055+.14*pow(1.-nv,4.); vec3 rr=reflect(-V,S);
  vec3 sp=env(rr,sug>0.?2.2:glit>1.5&&glit<2.5?3.:.4)*fr*1.75+env(reflect(-V,N),4.2)*.035;
  if(sug>0.){float g=smoothstep(.34,.12,gr),w2=max(dot(S,LW),0.);c=mix(c,c*.6+vec3(.2,.2,.3)*(.15+w2),g*(.5+.3*pow(1.-nv,2.)));c*=.82+.18*g;sp=sp*.4+vec3(1.,.97,.92)*pow(max(dot(S,normalize(LW+V)),0.),40.)*1.2*g*step(.5,fract(gh*31.));}
  return c*ao+sp*mix(.45,1.,ao)*(1.-.75*mir);
}
`;
export const EYEF = LIB + `
in vec3 vN,vP; flat in vec4 vL,vT,vI; out vec4 o;
void main(){
  vec3 n=normalize(vN),V=normalize(uEye-vP); float c=cos(vT.w),s=sin(vT.w); vec3 N=vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z);
  float lt=vL.z-.16*n.x*n.x, lb=vL.w+.2*n.x*n.x, px=fwidth(n.y)*1.2; vec3 T=vT.rgb;
  vec2 lk=clamp(vL.xy,-.62,.62); vec3 g=normalize(vec3(lk,sqrt(max(.1,1.-dot(lk,lk))))); float an=acos(clamp(dot(n,g),-1.,1.)), pu=vI.w;
  float wr=.5+.5*dot(N,LW); vec3 w=mix(vec3(.93,.9,.88),T*.8+.1,.5*pow(1.-clamp(n.z,0.,1.),1.6))*(.36+.72*wr);
  float ang=atan(n.y-g.y,n.x-g.x), fib=.75+.25*sin(ang*23.+sin(ang*7.)*2.), ir=.72, e=fwidth(an);
  vec3 ic=vI.rgb*(.35+.95*smoothstep(.2,ir,an))*fib; ic+=vI.rgb*1.1*pow(max(0.,dot(normalize(n-g*dot(n,g)+1e-4),vec3(.5,-.8,.1))),2.)*smoothstep(.25,.6,an); ic*=smoothstep(ir+.02,ir-.13,an)*.85+.15;
  w=mix(w,ic,smoothstep(ir+e,ir-e,an)); w=mix(w,vec3(.012,.008,.02),smoothstep(pu+e,pu-e,an));
  w*=1.-.45*smoothstep(.28,-.02,lt-n.y);
  vec3 r=env(reflect(-V,N),.6)*(.05+.5*pow(1.-clamp(dot(N,V),0.,1.),4.))*1.5; w+=r;
  w+=smoothstep(.2,.14,length(n.xy-vec2(-.3,.36)))*.95+smoothstep(.1,.06,length(n.xy-vec2(.3,-.3)))*.5;
  float cl=max(smoothstep(-px,px,n.y-lt),smoothstep(-px,px,lb-n.y));
  if(cl>0.){float ed=min(abs(n.y-lt),abs(n.y-lb));vec3 sg=exp(log(clamp(T,.02,.97))*1.05);vec3 l=sg*(.26+.85*wr*wr*wr)+env(reflect(-V,N),1.)*.09+env(reflect(-V,N),4.)*.03;l*=.55+.45*smoothstep(0.,.13,ed);w=mix(w,l,cl);}
  o=vec4(outc(w),1);
}`;
export const QUAD = `layout(location=0) in vec2 aP; out vec2 vU; void main(){vU=aP;gl_Position=vec4(aP,0.,1.);}`;
export const GLOWV = `uniform mat4 uVP; layout(location=0) in vec2 aP; layout(location=1) in vec4 iPos; layout(location=2) in vec4 iCol; out vec2 vU; out vec4 vCo; void main(){vU=aP;vCo=iCol;gl_Position=uVP*vec4(iPos.xyz+vec3(aP*iPos.w*2.4,0.),1.);}`;
export const GLOWF = `in vec2 vU; in vec4 vCo; out vec4 o; void main(){float d=length(vU);float f=pow(max(0.,1.-d),2.);o=vec4(vCo.rgb*f*.62,smoothstep(.8,.25,d)*vCo.a);}`;
export const SPV = `uniform mat4 uVP; layout(location=0) in vec2 aP; layout(location=1) in vec4 iPos; layout(location=2) in vec4 iCol; layout(location=3) in vec4 iT; out vec2 vU; flat out vec4 vCo,vT; void main(){vU=aP;vCo=iCol;vT=iT;float c=cos(iT.y),s=sin(iT.y);vec2 p=aP*vec2(1.,iT.z);gl_Position=uVP*vec4(iPos.xyz+vec3(p.x*c-p.y*s,p.x*s+p.y*c,0.)*iPos.w,1.);}`;
export const SPF = `in vec2 vU; flat in vec4 vCo,vT; out vec4 o; void main(){float d=length(vU),a=0.;int t=int(vT.x+.5);
  if(t==0)a=pow(max(0.,1.-d),2.2); else if(t==1)a=smoothstep(.16,0.,abs(d-.82))*.8; else if(t==2)a=max(0.,1.-abs(vU.x*vU.y)*90.)*pow(max(0.,1.-d),1.5)+smoothstep(.22,0.,d);
  else if(t==3){float g=atan(vU.y,vU.x);a=(.5+.5*sin(g*11.+vT.w))*(.6+.4*sin(g*5.-vT.w*.7))*pow(max(0.,1.-d),1.3)+pow(max(0.,1.-d),3.);} else if(t==5){float w=(abs(fract(vU.y*1.7+vT.w)-.5)-.25)*.55+(abs(fract(vU.y*4.3+vT.w*3.)-.5)-.25)*.25;w*=1.-vU.y*vU.y;float e=abs(vU.x-w);a=smoothstep(.07,.0,e)*1.6+exp(-e*11.)*.6*smoothstep(1.,.7,abs(vU.x));} else if(t==8)a=smoothstep(.55,.92,d)*smoothstep(1.,.92,d)*.85+smoothstep(.34,.12,length(vU-vec2(-.34,.38)))*.9+smoothstep(1.,.9,d)*.10; else a=smoothstep(1.,.6,d);
  if(t==7){ // the jar full of soda: a wavy top, the round corners of the glass
    float y=(vU.y+1.)*vT.z,top=2.*vT.z-.06+.018*sin(vU.x*7.+vT.w*4.)+.012*sin(vU.x*15.-vT.w*6.),k=smoothstep(.012,-.012,y-top);vec2 q=max(vec2(abs(vU.x)-.67,.33-y),0.);k*=smoothstep(.33,.315,length(q));o=vec4(vCo.rgb*vCo.a*k*(.45+.55*smoothstep(top-.9,top,y)+1.6*smoothstep(.05,.0,abs(y-top))),0.);return;}
  if(t==6){float an=atan(vU.y,vU.x),w=d+.012*sin(an*3.+vT.w*5.);if(w>1.)discard;vec3 ir=.5+.5*cos(TAU*(w*1.7+vU.y*.35+an*.08+vT.w*.22+vec3(0.,.33,.67)));float rim=pow(w,7.)*smoothstep(1.,.965,w);vec2 q=vU-vec2(-.42,.5),q2=vU-vec2(.46,-.52);
    float hl=smoothstep(.23,.12,length(q*mat2(.8,.6,-.6,.8)*vec2(1.,2.1))),h2=smoothstep(.16,.05,length(q2*mat2(.75,.66,-.66,.75)*vec2(1.,2.4)));vec3 c=mix(vec3(.8,.95,1.),ir*1.35,.7)*rim*.95+ir*.10*w*w+vec3(1.)*hl*.75+vec3(.8,.95,1.)*h2*.4+.02;o=vec4(c*vCo.a,0.);return;}
  if(t==9){ // a lump of ice: seven rough sides, bevelled, with a crack once it has been knocked
    float A=TAU/7.,an=atan(vU.y,vU.x)+vT.w,fa=an/A+.13*sin(floor(an/A+.5)*2.4+vT.w*7.),se=floor(fa),q=(fract(fa)-.5)*A,e=d*cos(q)/cos(A*.5);e=mix(e,d*1.06,.35);if(e>1.)discard;
    float ma=(se+.5)*A-vT.w,li=.5+.5*dot(vec2(cos(ma),sin(ma)),vec2(-.62,.78)),bv=smoothstep(.72,.80,e);vec3 c=vec3(.50,.78,1.)*(mix(.07,.08+.45*li*li,bv)+smoothstep(.06,.0,abs(e-.77))*(.06+.30*li)+smoothstep(.90,.99,e)*(.15+.45*li));
    float st=vU.x*.8+vU.y*.6;c+=vec3(.9,.97,1.)*(smoothstep(.07,.0,abs(st-.12)-.05)*.12+smoothstep(.04,.0,abs(st+.12)-.012)*.10)*(1.-bv);
    if(vT.z<.9999){float z=vU.y+.16*sin(vU.x*9.)+.08*sin(vU.x*23.+1.),w=vU.x-.1+.14*sin(vU.y*11.)+.06*sin(vU.y*27.);float cr=min(abs(z-.1)+step(.55,vU.x)*9.,abs(w)+step(.15,-vU.y)*9.);c+=vec3(1.)*smoothstep(.035,.0,cr)*.95+vec3(.5,.8,1.)*smoothstep(.12,.0,cr)*.25;}
    o=vec4(c*vCo.a,0.);return;}
  o=vec4(vCo.rgb*vCo.a*a,0.);}`;
export const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let v = 0; for (let k = 0; k < 4; k++) v += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = v; } return o; };
export function view() { const f = TGT.map((v, i) => (v * K - EYE[i]) / DIST / K), r = [1, 0, 0], u = [0, -f[2], f[1]]; return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, 0, -(u[1] * EYE[1] + u[2] * EYE[2]), f[1] * EYE[1] + f[2] * EYE[2], 1]); }

