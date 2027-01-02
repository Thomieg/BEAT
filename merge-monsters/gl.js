// Renderer. The room, shelf and jar are pre-rendered in Blender (art/scene.py) from the same camera; everything that moves is shaded live.
import { KINDS, MODES, buildMesh, ZS } from './monsters.js';
import { N as RAYS, place } from './jelly.js';
import { verts as BOLTS } from './plasma.js';
let K = 1; const EYE = [0, 10, 40], TGT = [0, 5.5, 0], DIST = Math.hypot(40, 4.5), ROWS = 256; // K pulls the camera back for the XXL jar
const COMMON = `#version 300 es
precision highp float; precision highp sampler2D; precision highp sampler3D;
#define TAU 6.2831853
`;
const LIB = `
#ifndef GLIT
#define SUGAR uFx.x
#define GLIT uFx.y
#endif
uniform sampler2D uPlate,uEnv,uGlow; uniform vec4 uCrop; uniform vec2 uRes; uniform vec3 uEye; uniform float uTime,uK; uniform vec3 uMood;
const vec3 LW=normalize(vec3(-.55,.5,.62)), LAMP=normalize(vec3(.82,.18,.5));
vec3 lin(vec3 c){return c*c*(c*.3+.7);}
vec3 env(vec3 d,float l){vec3 c=textureLod(uEnv,vec2(.5+atan(d.x,-d.z)/TAU,acos(clamp(d.y,-1.,1.))/3.14159),max(0.,l+log2(float(textureSize(uEnv,0).x)/512.))).rgb;return c*c*16.;}
float crisp(vec3 r,float l){return max(l,log2(length(fwidth(r))*82.+1e-4));} // l, or blurrier where one pixel covers more of the map
vec3 outc(vec3 c){c=max(c,0.);float p=max(c.r,max(c.g,c.b));if(p>.76){float n=1.-.0576/(p-.76+.24);c*=n/p;c=mix(c,vec3(n),1.-1./(.16*(p-n)+1.));}return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
vec2 scr(){return gl_FragCoord.xy/uRes;}
vec2 pl(vec2 s){vec2 n=uCrop.xy+uCrop.zw*(s*2.-1.);return vec2(n.x*.5+.5,.5-n.y*.5);}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
uniform sampler3D uNoise; float ns(vec3 p){vec3 i=floor(p),f=p-i;return textureLod(uNoise,(i+f*f*(3.-2.*f)+.5)/32.,0.).r;} // one look at a 32 cube of random numbers; working them out on the spot was a fifth of a monster
vec3 gW; // where this point sits on the monster, with up always up
// The shiny look: foil that turns through every colour. k is how much of it covers what is underneath.
vec3 foil(vec3 c,float k,float nv,vec3 op,vec3 N,vec3 V,vec3 T,float wr,float foc){
  vec3 ir=.5+.5*cos(TAU*(nv*1.1+op.y*.35-op.x*.2+uTime*.16+vec3(0.,.33,.67)));float fo=ns(op*16.+uTime*.2);
  return mix(c,(T*.55+ir*.62)*(.22+.95*wr*wr)+env(reflect(-V,N),2.)*.18,.72*k)+(ir*pow(1.-nv,2.)*.5+ir*smoothstep(.72,.9,fo)*.35+foc*ir*.25)*k;}
// Fake gummy: light soaks through, tints with thickness, gathers on the far side from the window, and the shell stays glossy.
vec3 gummy(vec3 N,vec3 V,vec3 op,vec3 rfo,vec3 T,vec3 H,float R,float ao,float sug,float glit){
  float nv=clamp(dot(N,V),0.,1.); vec3 rf=refract(-V,N,.74); float tt=-2.*dot(rf,N); vec3 ex=normalize(N+rf*tt); vec2 s=scr();
  float fs=0.; if(glit>12.5&&glit<14.5){fs=1.;glit=glit<13.5?2.:5.;} // shinies that keep what makes them special
  vec3 S=N; float gr=9.,gh=0.;
  if(sug>0.){vec3 x=op*30.,b=floor(x-.5);vec3 bd=vec3(0);for(int k=0;k<8;k++){vec3 ce=b+vec3(k&1,(k>>1)&1,(k>>2)&1),r=h3(ce+3.);vec3 d=x-ce-.15-.7*r;float l=dot(d,d);if(l<gr){gr=l;bd=d;gh=r.x;}}S=normalize(N*.75+normalize(bd+1e-3)*.7+(vec3(gh,fract(gh*7.),fract(gh*13.))-.5)*.5);}
  vec3 back=lin(textureLod(uPlate,pl(s)+vec2(-N.x,N.y)*R*.035/uK,4.6).rgb)*mix(vec3(1),uMood,.8);
  vec3 nb=texture(uGlow,s+N.xy*R*.045/uK).rgb;
  vec3 sig=-log(clamp(T,.02,.97)); 
  float tq=uTime;
  if(glit>8.5&&glit<9.5){float st=smoothstep(-.25,.25,sin(op.y*8.5+sin(op.x*3.)*.9));sig=mix(sig,vec3(.06,.05,.09),st*.8);}
  else if(glit>10.5&&glit<11.5){float st=smoothstep(-.3,.3,sin(op.y*8.+atan(op.x,op.z+.001)*2.-tq*6.));sig=mix(sig,vec3(.05,.04,.03),st*.85);}
  else if(glit>3.5&&glit<4.5)sig=mix(sig,-log(.55+.42*cos(TAU*(op.y*.35+op.x*.2+tq*.13+vec3(0,.33,.67)))),.55)*.8;
  else if(glit>.5&&glit<1.5){vec3 q=op+rfo*.55;float n=ns(q*2.3+vec3(0,uTime*.05,0))*.65+ns(q*5.)*.35;sig=mix(sig,vec3(1.9,1.7,.12),smoothstep(.42,.62,n));sig=mix(sig,vec3(.05,1.4,.5),smoothstep(.6,.75,ns(q*2.+9.)));}
  vec3 ab=exp(-sig*(.55+tt*.75)), body=exp(-sig*1.35);
  float wr=.5+.5*dot(N,LW), foc=pow(max(dot(ex,-LW),0.),5.)*.9+pow(max(dot(N,normalize(vec3(.55,-.62,.42))),0.),3.)*.55;
  float lo=.5+.5*dot(N,normalize(vec3(.3,-.85,.25))), co=pow(nv,1.6); vec3 c=ab*back*(.28+1.15*lo*lo)*mix(1.,.72,co)+body*(.035+.66*wr*wr*wr*wr)*vec3(1.06,1.,.95)+body*max(dot(N,LAMP),0.)*vec3(.34,.18,.08)+mix(H,T,.35)*(body*.85+.12)*foc*1.7+nb*(ab*.22+.015);
  c+=mix(H,T,.5)*pow(1.-nv,2.2)*(.05+.2*wr);
  if(glit>1.5&&glit<2.5){ // cooling crust over a molten middle
    vec3 q=op*vec3(1.,.85,1.);float w=ns(q*1.7+vec3(0,-tq*.10,0)),n=ns(q*3.1+w*1.6+vec3(0,-tq*.12,tq*.03)),v=abs(n-.5),pu=.8+.2*sin(tq*2.1+w*9.);
    float cr=smoothstep(.085,.0,v),ha=smoothstep(.24,.0,v),low=smoothstep(.5,-1.1,op.y);
    vec3 rk=vec3(.05,.022,.026)*(.35+1.5*wr*wr)+vec3(.05,.015,.01)*ns(op*14.);
    c=rk+vec3(1.,.16,.015)*ha*ha*(.35+.45*low)*pu+vec3(1.9,.72,.1)*cr*(.55+.5*low)*pu+vec3(.7,.12,.01)*pow(1.-nv,2.5)*.35+nb*.05;
    if(fs>.5){ // shiny: the crust is foil, the cracks still glow and are full of glitter
      c=foil(c,smoothstep(.03,.13,v),nv,op,N,V,vec3(.62,.2,.12),wr,foc);c=mix(c,vec3(1.25,.30,.03)*(.55+.45*pu)+vec3(.5,.45,.05)*smoothstep(.035,.0,v),smoothstep(.075,.045,v));
      for(int L=0;L<3;L++){float fl=float(L);vec3 g=op*(15.+9.*fl)+fl*7.,ce=floor(g),r=h3(ce+fl*31.);vec2 e=(g-ce).xy-.25-.5*r.xy;float tw=pow(.5+.5*sin(tq*(3.+4.*r.x)+r.z*60.),6.),st=max(0.,1.-length(e)*4.5)+max(0.,1.-abs(e.x*e.y)*160.)*max(0.,1.-length(e)*2.3);c+=st*tw*step(.35,r.y)*smoothstep(.13,.03,v)*vec3(1.,.95,.8)*2.6;}
    }}
  if(glit>2.5&&glit<3.5){ // mother of pearl
    float f=ns(op*2.2+vec3(0,tq*.05,0))*.55+nv*.85+dot(N,LW)*.25;vec3 ir=.5+.5*cos(TAU*(f*1.35+vec3(0.,.33,.62)));
    vec3 p=mix(vec3(.86,.8,.88),ir,.34+.3*pow(1.-nv,1.2));c=p*(.16+.72*wr*wr)+foc*vec3(.5,.36,.55)*.55+back*.10+nb*.12+ir*pow(1.-nv,2.)*.25;}
  if(glit>4.5&&glit<5.5){ // an aquarium: the water stays level however the monster rolls
    vec2 wp=gW.xy;float su=.34+.045*sin(wp.x*4.+tq*2.6)+.03*sin(wp.x*9.-tq*3.7),bk=su+.13,y=wp.y,un=smoothstep(.012,-.012,y-su);
    vec3 air=back*vec3(.72,.92,1.)*.85+vec3(.05,.12,.16)*(.4+wr);
    float ca=pow(1.-abs(ns(vec3(N.xy*4.5,tq*.5))-.5)*2.,7.);
    vec3 wa=mix(vec3(.0,.07,.26),vec3(.02,.5,.72),smoothstep(-1.1,.4,y+N.x*.12))*(.5+.75*wr)+vec3(.25,.75,.85)*ca*.28*smoothstep(-.9,.3,y)+vec3(.1,.5,.6)*foc*.6;
    if(fs>.5){ // shiny: foil on the water, clear glass above it
      wa=foil(wa,1.12,nv,op,N,V,T,wr,foc);air=lin(textureLod(uPlate,pl(s)+vec2(-N.x,N.y)*R*.02/uK,2.4).rgb)*mix(vec3(1),uMood,.8)*vec3(.9,.97,1.)+vec3(.02,.03,.04);air=foil(air,.26,nv,op,N,V,T,wr,foc);}
    for(int i=0;i<5;i++){float f=float(i),a=tq*(.42+.09*f)*(mod(f,2.)<.5?1.:-1.)+f*2.1;vec2 p=fs>.5?vec2(cos(a+f*.9)*(.60+.03*f),-.70+.215*f+.04*sin(tq*1.3+f*2.)):vec2(cos(a)*(.42+.07*f),-.62+.17*f+.04*sin(tq*1.3+f*2.)),d=wp-p;a+=fs*f*.9;float sg=-sign(sin(a))*(mod(f,2.)<.5?1.:-1.);d.x*=sg;float z=.55+.45*sin(a+1.57),sc=mix(.75,1.1,z)*(1.+.2*fs);d/=sc;
      float bo=length(d*vec2(1.,2.1))-.085,ta=max(abs(d.y)-(-d.x-.06)*.8,-d.x-.155+.02*sin(tq*14.+f));ta=max(ta,.05+d.x);float fi=smoothstep(.012,-.006,min(bo,ta));vec3 fc=mix(vec3(1.,.42,.08),vec3(1.,.85,.25),step(.5,fract(f*.5)));fc=mix(fc,vec3(1.,.35,.6),step(3.5,f));
      if(fs>.5){ // fish made of foil: they turn round at the glass and flash as they go
        d.x/=mix(.35,1.,smoothstep(.0,.5,abs(sin(a))));d*=.86;float u=clamp((d.x+.13)/.26,0.,1.),h=.013+.062*pow(max(0.,sin(3.1416*pow(u,.8))),.75),wg=.03*sin(tq*9.+f*2.)*smoothstep(-.06,-.2,d.x),yy=d.y-wg;
        float fb=max(abs(d.y)-h,abs(d.x)-.13),tl=max(max(abs(yy)-.012-(-d.x-.1)*.75,d.x+.1),-d.x-.155-abs(yy)*.75),fn=max(length((d-vec2(-.02,.055))/vec2(.07,.045))-1.,-d.y+.03)*.045,bf=(length((d-vec2(.0,-.06))/vec2(.035,.028))-1.)*.03;
        vec3 hc=.5+.5*cos(TAU*(f*.21+d.x*1.8+d.y*2.5+tq*.3+vec3(0.,.33,.67))),me=mix(fc,hc*1.15+.08,.6);float li=smoothstep(-h,h*.8,d.y),hl=(d.y-h*.45)/.012;
        vec3 fin=me*(.72+.13*sin(yy*190.))+.10;wa=mix(wa,fin,smoothstep(.007,-.005,min(tl,min(fn,bf)))*.85);
        vec3 bd=me*(.3+.95*li)+vec3(1.)*exp(-hl*hl)*.55*smoothstep(.0,.3,u);bd*=.82+.3*smoothstep(.1,.9,sin(d.x*105.+3.*cos(d.y*95.))*cos(d.y*95.))*step(d.x,.045);
        bd+=vec3(1.,.97,.9)*pow(max(0.,cos(d.x*7.+d.y*4.-tq*1.7+f*1.9)),24.)*.8;bd*=1.-.45*smoothstep(.008,.0,abs(length(d-vec2(.11,.0))-.065))*step(d.x,.08);
        float ey=length(d-vec2(.082,.017));bd=mix(bd,vec3(1.),smoothstep(.024,.018,ey));bd=mix(bd,vec3(.02,.01,.04),smoothstep(.015,.010,ey));bd+=smoothstep(.007,.003,length(d-vec2(.087,.022)));
        wa=mix(wa,bd*(.8+.3*z),smoothstep(.006,-.005,fb));wa+=hc*exp(-dot(d,d)*30.)*.10;continue;}
      wa=mix(wa,fc*(.55+.5*z)*(1.-.5*smoothstep(.02,.0,length(d-vec2(.045,.012)))),fi*.9);}
    c=mix(air,wa,un);float to=smoothstep(.0,.015,y-su)*smoothstep(bk-su+.01,bk-su-.02,y-su);c=mix(c,vec3(.3,.8,.9)*(.55+.5*wr),to*.75);c+=vec3(.8,1.,1.)*smoothstep(.022,.0,abs(y-su))*.55;c+=nb*.06;
    if(fs>.5){vec3 ir=.5+.5*cos(TAU*(nv*1.1+op.y*.35-op.x*.2+tq*.16+vec3(0.,.33,.67)));c+=ir*pow(1.-nv,2.)*(.12+.55*(1.-un));}}
  if(glit>5.5&&glit<6.5){ // a thunderstorm in a jar in a jar
    vec3 q=op*1.9+rfo*.5;float n=ns(q+vec3(tq*.16,0,0))*.6+ns(q*2.3-vec3(tq*.22,tq*.05,0))*.4;
    float ep=floor(tq*1.6),hs=h3(vec3(ep,3.,7.)).x,ft=fract(tq*1.6),fl=step(.45,hs)*exp(-ft*7.)*(.6+.4*sin(ft*60.));
    vec3 cl=mix(vec3(.05,.045,.13),vec3(.52,.5,.78),smoothstep(.3,.72,n))*(.25+1.05*wr*wr);
    float bx=(hs-.5)*.9+ (abs(fract(op.y*2.3+hs*9.)-.5)-.25)*.5+(abs(fract(op.y*5.1+hs*5.)-.5)-.25)*.22,bo=abs(op.x-bx);
    c=cl+vec3(.55,.45,1.)*fl*(.25+.8*smoothstep(.35,.7,n))+vec3(1.6,1.5,2.)*smoothstep(.035,.0,bo)*fl*step(op.y,.75)+vec3(.5,.4,1.)*exp(-bo*9.)*fl+foc*vec3(.2,.15,.4)+nb*.12+H*pow(1.-nv,2.4)*.16;}
  if(glit>6.5&&glit<7.5){vec3 re=reflect(-V,normalize(N+(ns(op*7.)-.5)*.05));float gl=dot(env(re,2.)*.55+env(re,4.)*.6,vec3(.35,.45,.2));gl=gl*gl*1.5+gl*.35+.30*wr*wr*wr;vec3 au=mix(vec3(.34,.10,.0),vec3(1.,.55,.035),smoothstep(.0,.42,gl));au=mix(au,vec3(1.3,1.0,.42),smoothstep(.45,1.1,gl));c=au*(.22+gl*1.15)+vec3(.9,.42,.03)*pow(1.-nv,3.)*.35+nb*.06;}
  if(glit>7.5&&glit<8.5){float pu=.55+.45*sin(tq*9.),co=exp(-dot(op.xy-vec2(0,-.1),op.xy-vec2(0,-.1))*2.6);c=c*.75+vec3(1.4,.36,.04)*co*(.25+.55*pu)*(1.-.6*pow(1.-nv,1.))+vec3(2.2,1.,.25)*smoothstep(1.16,1.3,op.y)*(.6+.5*pu);}
  float mir=0.; if(glit>9.5&&glit<10.5){ // mirror ball
    vec3 d=normalize(op);float la=asin(clamp(d.y,-1.,1.)),n1=11.,li=floor(la/3.14159*n1),lc=(li+.5)*3.14159/n1,m=max(5.,floor(22.*cos(lc))),an=atan(d.x,d.z)/TAU*m,ai=floor(an),ac=(ai+.5)/m*TAU;vec3 cd=vec3(cos(lc)*sin(ac),sin(lc),cos(lc)*cos(ac));
    vec3 r=h3(vec3(li,ai,5.)),tn=normalize(N+(cd-d)*1.1+(r-.5)*.22),re=reflect(-V,tn);vec2 e=abs(vec2(fract(an),fract(la/3.14159*n1))-.5);float gp=smoothstep(.5,.43,max(e.x,e.y));
    vec3 hue=.5+.5*cos(TAU*(r.y+tq*.22+vec3(0,.33,.67)));float tw=pow(.5+.5*sin(tq*3.+r.x*40.),14.);c=(env(re,1.4)*.7+env(re,4.4)*.8+vec3(.16,.15,.2)*(.3+wr)+hue*(.13+.3*step(.8,r.z))+tw*hue*1.3)*gp+.012+nb*.1;mir=1.;}
  if(glit>15.5&&glit<16.5){ // cherry soda: bubbles streaming up into a head of foam
    float fo=.60+.05*sin(op.x*7.+tq*1.4)+.04*sin(op.x*13.-tq*2.),k=smoothstep(-.015,.02,op.y-fo);
    for(int L=0;L<3;L++){float fl=float(L),sz=4.2+2.6*fl;vec2 g=(op.xy+rfo.xy*(.1+.25*fl))*sz;g.y-=tq*(1.1+.7*fl);g.x+=.18*sin(g.y*.9+fl*2.);vec2 ce=floor(g);vec3 r=h3(vec3(ce,fl*9.+2.));vec2 e=g-ce-.3-.4*r.xy;float q=length(e)/(.13+.17*r.z);if(r.x>.35&&q<1.){c+=(smoothstep(.55,.95,q)*smoothstep(1.,.9,q)*.5+smoothstep(.42,.1,length(e/(.13+.17*r.z)-vec2(-.35,.4)))*.8+.05)*vec3(1.,.86,.92)*(1.-.22*fl);}}
    c+=vec3(1.,.25,.5)*foc*.25;
    if(k>0.){vec3 x=op*8.5;x.y-=tq*.12;vec3 b=floor(x-.5);float m=9.,m2=9.;for(int i=0;i<8;i++){vec3 ce=b+vec3(i&1,(i>>1)&1,(i>>2)&1),rr=h3(ce+5.);float l=length(x-ce-.2-.6*rr);if(l<m){m2=m;m=l;}else m2=min(m2,l);}vec3 fm=vec3(1.,.93,.94)*(.42+.72*wr*wr)*(.92+.16*smoothstep(.75,.1,m))+vec3(.35,.12,.18)*pow(1.-nv,2.)*.3;fm*=.9+.1*smoothstep(.0,.16,m2-m);c=mix(c,fm,k);}}
  if(glit>11.5&&glit<12.5)c=foil(c,1.,nv,op,N,V,T,wr,foc); // a shiny
  if(glit>.5&&(glit<1.5||glit>11.5&&glit<12.5||glit>2.5&&glit<3.5||fs>.5))for(int L=0;L<(glit>2.?1:3);L++){vec3 q=(op+rfo*(.12+.3*float(L)))*(5.+2.5*float(L));vec3 ce=floor(q),r=h3(ce+float(L)*17.);vec2 e=(q-ce).xy-.2-.6*r.xy;float tw=.35+.65*pow(.5+.5*sin(uTime*2.4+r.z*40.),3.);float st=max(0.,1.-length(e)*7.)+max(0.,1.-abs(e.x*e.y)*900.)*max(0.,1.-length(e)*4.)*.7;c+=st*tw*step(.5,r.z)*vec3(1.,.93,.8)*1.3;}
  float fr=.055+.14*pow(1.-nv,4.); vec3 rr=reflect(-V,S);
  vec3 sp=env(rr,sug>0.?2.2:glit>1.5&&glit<2.5?3.:crisp(rr,-2.))*fr*1.75+env(reflect(-V,N),4.2)*.035;
  if(sug>0.){float g=smoothstep(.34,.12,gr),w2=max(dot(S,LW),0.);c=mix(c,c*.6+vec3(.2,.2,.3)*(.15+w2),g*(.5+.3*pow(1.-nv,2.)));c*=.82+.18*g;sp=sp*.4+vec3(1.,.97,.92)*pow(max(dot(S,normalize(LW+V)),0.),40.)*1.2*g*step(.5,fract(gh*31.));}
  return c*ao+sp*mix(.45,1.,ao)*(1.-.75*mir);
}
`;
const BODYV = `
uniform mat4 uVP; uniform sampler2D uRing; uniform float uRow; uniform vec4 uPos; uniform vec4 uA; // uA: cos, sin, zscale, squash of extras
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
out vec3 vP,vN,vO; out vec2 vC;
vec4 ring(float th){float u=fract(th/TAU+1.)*${RAYS}.;float i=floor(u);vec4 a=texelFetch(uRing,ivec2(int(i)%${RAYS},int(uRow)),0),b=texelFetch(uRing,ivec2((int(i)+1)%${RAYS},int(uRow)),0);return mix(a,b,u-i);}
void main(){
  vec3 q=vec3(aP.x*uA.x-aP.y*uA.y,aP.x*uA.y+aP.y*uA.x,aP.z), n=vec3(aN.x*uA.x-aN.y*uA.y,aN.x*uA.y+aN.y*uA.x,aN.z);
  float r=length(q.xy); vec4 g=ring(atan(q.y,q.x)); float w=smoothstep(0.,.7,r), s=1.+(g.x-1.)*w, ds=g.y*w;
  vec2 er=r>1e-4?q.xy/r:vec2(1,0), et=vec2(-er.y,er.x); float k=r>1.?s+(r-1.)*g.z:s*r;
  float nr=dot(n.xy,er), nt=dot(n.xy,et); vec2 nn=er*nr/s+et*(nt-ds/s*nr)/s;
  vN=vec3(nn,n.z/uA.z); vP=uPos.xyz+vec3(er*k,q.z*uA.z)*uPos.w; vO=aP; vC=vec2(g.w*w,r); gl_Position=uVP*vec4(vP,1.);
}`;
const BODYF = LIB + `
uniform vec3 uTint,uHot; uniform vec4 uM,uM2,uFx,uE[4]; uniform vec4 uA; uniform vec4 uPos; // uM: mouth x,y,width,open  uM2: smile,teeth,blush,wobble  uFx: sugar,glitter,flash,hidden
in vec3 vP,vN,vO; in vec2 vC; out vec4 o;
void main(){
  vec3 N=normalize(vN),V=normalize(uEye-vP); if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.02);
  vec3 rf=refract(-V,N,.74),rfo=vec3(rf.x*uA.x+rf.y*uA.y,-rf.x*uA.y+rf.y*uA.x,rf.z);
  float ao=1.-.72*vC.x*smoothstep(.62,1.02,vC.y)*(1.-.55*max(N.z,0.));
  float ey=0.; if(vO.z>0.)for(int i=0;i<4;i++)if(uE[i].z>0.){float d=length(vO.xy-uE[i].xy)-uE[i].z*uE[i].w;ey=max(ey,smoothstep(.13,-.02,d));} ao*=1.-.42*ey;
  if(uFx.w>.75){vec3 c=vec3(.055,.03,.03)+env(reflect(-V,N),1.5)*(.03+.3*pow(1.-clamp(dot(N,V),0.,1.),4.));o=vec4(outc(c),1);return;}
  gW=(vP-uPos.xyz)/uPos.w;vec3 c=gummy(N,V,vO,rfo,uTint,uHot,uPos.w,ao,SUGAR,GLIT);
  if(vO.z>.05){
    vec2 q=(vO.xy-uM.xy)/uM.z; float px=fwidth(q.x)+fwidth(q.y);
    for(float s=-1.;s<2.;s+=2.){float d=length((q-vec2(s*1.55,.28))*vec2(1.,1.35));c=mix(c,c*vec3(1.05,.62,.62)+vec3(.24,.03,.06),uM2.z*.6*smoothstep(.62,.05,d));}
    float x=clamp(q.x,-1.,1.),k=1.-x*x,mid=-uM2.x*k*.55+uM2.w*sin(q.x*9.)*.13, up=mid+uM.w*k*.22+.055,lo=mid-uM.w*sqrt(max(k,0.))*.95-.055;
    float d=max(max(lo-q.y,q.y-up),(abs(q.x)-1.)*.9); float m=smoothstep(px,-px,d);
    {float W=1.-smoothstep(.85,1.2,abs(q.x));c*=1.-.16*W*exp(-d*d*70.)*step(0.,d);c+=mix(uTint,uHot,.6)*W*.13*exp(-(lo-q.y-.12)*(lo-q.y-.12)*220.)*(.4+.6*k);} // a soft lip
    if(m>0.){
      vec3 dk=uTint*uTint*.13+vec3(.035,.0,.012), mc=dk; float in_=smoothstep(.04,.12,uM.w);
      float tg=length((q-vec2(.05,lo+.12))*vec2(1.05,1.5/max(.35,uM.w))); mc*=1.25-.75*smoothstep(0.,-.7,q.y-up);float tp=px*1.5,tm=in_*smoothstep(.60+tp,.60-tp,tg);vec3 tc=vec3(.90,.21,.28)*(.52+.62*smoothstep(.62,.12,tg));tc*=1.-.22*exp(-pow(abs(q.x-.05)*16.,2.))*smoothstep(.5,.2,tg);mc=mix(mc,tc,tm);
      mc+=tm*vec3(1.,.88,.86)*(.42*smoothstep(.055,.03,length((q-vec2(-.13,lo+.20*uM.w+.10))*vec2(.55,1.5)))+.20*smoothstep(.03,.015,length((q-vec2(.10,lo+.24*uM.w+.09))*vec2(.7,1.4))));
      float te=9.; if(uM2.y>2.5){te=min(max(abs(abs(q.x)-.56)-.12*(1.-(q.y-lo)/.62),q.y-lo-.55),te);} else if(uM2.y>1.5){float z=abs(fract(q.x*2.6+.5)-.5)/2.6;te=max(z-.17*(1.-(up-q.y)/.42),up-q.y-.36);} else if(uM2.y>.5){te=max(abs(abs(q.x)-.135)-.115,up-q.y-.3*min(1.,uM.w*1.5+.25));}
      float show=uM2.y>2.5?1.:in_; mc=mix(mc,vec3(1.,.975,.93)*(.70+.24*smoothstep(-.005,-.09,te)+.12*N.y),show*smoothstep(px,-px,te));
      mc+=env(reflect(-V,N),1.)*.03; c=mix(c,mc,m);
      if(uM2.y>2.5){float ou=smoothstep(px,-px,max(te,d-.4));}
    }
  }
  c=mix(c,vec3(1.,.95,.86)*1.35,uFx.z*(.35+.65*pow(1.-clamp(dot(N,V),0.,1.),1.5)));
  if(GLIT>16.5){ // the egg: chalky shell, brown speckles, and light getting out through the cracks (uFx.w, a fifth each)
    float wr=.5+.5*dot(N,LW),nv=clamp(dot(N,V),0.,1.);vec3 sh=mix(vec3(.93,.79,.60),vec3(.99,.91,.77),ns(vO*3.));
    for(int k=0;k<2;k++){float s=k==0?4.2:9.;vec3 q=vO*s+ns(vO*s*2.)*.35,b=floor(q-.5);for(int i=0;i<8;i++){vec3 ce=b+vec3(i&1,(i>>1)&1,(i>>2)&1),r=h3(ce+float(k)*7.);float l=length(q-ce-.2-.6*r),w=.06+.26*r.x*r.x*r.x+.05*r.y;sh=mix(sh,vec3(.50,.28,.16),smoothstep(w,w*.6,l)*(k==0?.85:.6));}}
    c=sh*(.10+.80*wr*wr+.12*max(dot(N,LAMP),0.))+sh*vec3(1.,.6,.4)*pow(1.-nv,2.)*.12+env(reflect(-V,N),4.)*.05*(.3+pow(1.-nv,3.));c*=ao;
    float lv=floor(uFx.w*5.+.5);if(lv>0.){vec3 x=vO*2.3+vec3(ns(vO*7.),ns(vO*7.+9.),0.)*.35,b=floor(x-.5);float m=9.,m2=9.;for(int i=0;i<8;i++){vec3 ce=b+vec3(i&1,(i>>1)&1,(i>>2)&1);float l=length(x-ce-.1-.8*h3(ce+2.));if(l<m){m2=m;m=l;}else m2=min(m2,l);}
      float reach=smoothstep(.5*lv+.25,.5*lv-.05,length(vO.xy-vec2(.25,.45))),e=(m2-m)/max(reach,.01),wd=.05+.008*lv;c=mix(c,vec3(.12,.05,.03),smoothstep(wd*1.7,wd,e)*reach);c+=vec3(1.7,.95,.25)*smoothstep(wd,.0,e)*reach*(.8+.2*sin(uTime*5.));}
    c+=vec3(1.,.9,.7)*uFx.z*.5;
  } else if(uFx.w>.05){ // frozen: frost on the skin, thinner once it has cracked
    float nv=clamp(dot(N,V),0.,1.),f=ns(vO*6.)*.6+ns(vO*15.)*.4,k=clamp(uFx.w*1.15,0.,1.);vec3 fr=vec3(.50,.74,.92)*(.18+.75*pow(clamp(.5+.5*dot(N,LW),0.,1.),2.))+vec3(.25,.33,.4)*pow(1.-nv,2.);c=mix(c,fr+smoothstep(.55,.8,f)*.16,k*(.55+.35*smoothstep(.35,.65,f)));}
  o=vec4(outc(c),1);
}`;
const EYEV = `
uniform mat4 uVP; layout(location=0) in vec3 aP; layout(location=1) in vec4 iPos; layout(location=2) in vec4 iLook; layout(location=3) in vec4 iTint; layout(location=4) in vec4 iIris;
out vec3 vN,vP; flat out vec4 vL,vT,vI;
void main(){float c=cos(iTint.w),s=sin(iTint.w);vec3 p=aP*vec3(1.,1.,.92);vN=aP;vP=iPos.xyz+vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z)*iPos.w;vL=iLook;vT=iTint;vI=iIris;gl_Position=uVP*vec4(vP,1.);}`;
const EYEF = LIB + `
in vec3 vN,vP; flat in vec4 vL,vT,vI; out vec4 o;
void main(){
  vec3 n=normalize(vN),V=normalize(uEye-vP); float c=cos(vT.w),s=sin(vT.w); vec3 N=vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z);
  float lt=vL.z-.16*n.x*n.x, lb=vL.w+.2*n.x*n.x, px=fwidth(n.y)*1.2; vec3 T=vT.rgb;
  vec2 lk=clamp(vL.xy,-.62,.62); vec3 g=normalize(vec3(lk,sqrt(max(.1,1.-dot(lk,lk))))); float an=acos(clamp(dot(n,g),-1.,1.)), pu=vI.w;
  float wr=.5+.5*dot(N,LW); vec3 w=mix(vec3(.93,.9,.88),T*.8+.1,.5*pow(1.-clamp(n.z,0.,1.),1.6))*(.36+.72*wr);
  float ang=atan(n.y-g.y,n.x-g.x+1e-5), ir=.72, e=fwidth(an), q=clamp((an-pu)/(ir-pu+1e-3),0.,1.), fib=.77+.17*sin(ang*23.+sin(ang*7.)*2.)+.11*sin(ang*61.+sin(ang*11.)*2.5+q*2.)*smoothstep(0.,.35,q)+.07*sin(ang*97.+sin(ang*5.)*3.);
  vec3 ic=vI.rgb*(.35+.95*smoothstep(.2,ir,an))*fib; ic+=vI.rgb*1.1*pow(max(0.,dot(normalize(n-g*dot(n,g)+1e-4),vec3(.5,-.8,.1))),2.)*smoothstep(.25,.6,an); ic*=smoothstep(ir+.02,ir-.13,an)*.85+.15;ic*=1.+.28*exp(-(q-.20)*(q-.20)*90.)*(.6+.4*sin(ang*31.))-.35*smoothstep(.12,0.,q);
  w*=1.-.16*smoothstep(ir+.11,ir,an);w=mix(w,ic,smoothstep(ir+e,ir-e,an)); w=mix(w,vec3(.012,.008,.02),smoothstep(pu+e,pu-e,an));
  w*=1.-.45*smoothstep(.28,-.02,lt-n.y);
  vec3 r=env(reflect(-V,N),crisp(reflect(-V,N),-2.))*(.05+.5*pow(1.-clamp(dot(N,V),0.,1.),4.))*1.5; w+=r;
  w+=smoothstep(.185+px,.165-px,length(n.xy-vec2(-.3,.36)))*.95+smoothstep(.1,.06,length(n.xy-vec2(.3,-.3)))*.5;
  float cl=max(smoothstep(-px,px,n.y-lt),smoothstep(-px,px,lb-n.y));
  if(cl>0.){float ed=min(abs(n.y-lt),abs(n.y-lb));vec3 sg=exp(log(clamp(T,.02,.97))*1.05);vec3 l=sg*(.26+.85*wr*wr*wr)+env(reflect(-V,N),1.)*.09+env(reflect(-V,N),4.)*.03;l*=.55+.45*smoothstep(0.,.13,ed);w=mix(w,l,cl);}
  o=vec4(outc(w),1);
}`;
const QUAD = `layout(location=0) in vec2 aP; out vec2 vU; void main(){vU=aP;gl_Position=vec4(aP,0.,1.);}`;
const HDRECT = `uniform sampler2D uHD; uniform vec2 uHX; vec3 sharp(vec3 c,vec2 u){float x=(u.x-uHX.x)/(uHX.y-uHX.x),k=smoothstep(.0,.03,x)*smoothstep(1.,.97,x);return k>0.?mix(c,texture(uHD,vec2(x,u.y)).rgb,k):c;}`;
const PLATEF = LIB + HDRECT + `
in vec2 vU; out vec4 o;
void main(){vec2 s=vU*.5+.5;vec3 c=lin(sharp(texture(uPlate,pl(s)).rgb,pl(s)))*uMood;vec4 g=texture(uGlow,s);c=c*(1.-.5*g.a)*(1.+g.rgb*1.5)+g.rgb*.10;o=vec4(outc(c),1);}`;
const FRONTF = LIB + HDRECT + `uniform sampler2D uFront; in vec2 vU; out vec4 o;
void main(){vec2 s=vU*.5+.5;vec3 c=lin(sharp(texture(uFront,pl(s)).rgb,pl(s)))*mix(vec3(1),uMood,.6);vec4 g=texture(uGlow,s);float l=max(c.r,max(c.g,c.b));c=max(c-.016,0.)*mix(1.,.5,smoothstep(.12,.7,l));vec3 k=c*(1.+g.rgb*1.6)*.72+g.rgb*smoothstep(.02,.4,l)*.22;o=vec4(pow(k,vec3(.4545)),1);}`;
const GLOWV = `uniform mat4 uVP; layout(location=0) in vec2 aP; layout(location=1) in vec4 iPos; layout(location=2) in vec4 iCol; out vec2 vU; out vec4 vCo; void main(){vU=aP;vCo=iCol;gl_Position=uVP*vec4(iPos.xyz+vec3(aP*iPos.w*2.4,0.),1.);}`;
const GLOWF = `in vec2 vU; in vec4 vCo; out vec4 o; void main(){float d=length(vU);float f=pow(max(0.,1.-d),2.);o=vec4(vCo.rgb*f*.62,smoothstep(.8,.25,d)*vCo.a);}`;
const SPV = `uniform mat4 uVP; layout(location=0) in vec2 aP; layout(location=1) in vec4 iPos; layout(location=2) in vec4 iCol; layout(location=3) in vec4 iT; out vec2 vU; flat out vec4 vCo,vT; void main(){vU=aP;vCo=iCol;vT=iT;float c=cos(iT.y),s=sin(iT.y);vec2 p=aP*vec2(1.,iT.z);gl_Position=uVP*vec4(iPos.xyz+vec3(p.x*c-p.y*s,p.x*s+p.y*c,0.)*iPos.w,1.);}`;
const FL = (({ W, RC, neck, nx, ny }) => ({ c: (1 - RC / W).toFixed(5), r: (RC / W).toFixed(5), x: nx.toFixed(5), y: ny.toFixed(5), h: (neck[1] / W).toFixed(5), n: (neck[0] / W).toFixed(5) }))(MODES.flask), BA = (({ W, ball, neck }) => [ball / W, neck[1] / W, neck[0] / W].map(v => v.toFixed(5)))(MODES.round); // the flask's outline, one unit = half its width
const SPF = `in vec2 vU; flat in vec4 vCo,vT; out vec4 o; void main(){float d=length(vU),a=0.;int t=int(vT.x+.5);
  if(t==0)a=pow(max(0.,1.-d),2.2); else if(t==1)a=smoothstep(.16,0.,abs(d-.82))*.8; else if(t==2)a=max(0.,1.-abs(vU.x*vU.y)*90.)*pow(max(0.,1.-d),1.5)+smoothstep(.22,0.,d);
  else if(t==3){float g=atan(vU.y,vU.x);a=(.5+.5*sin(g*11.+vT.w))*(.6+.4*sin(g*5.-vT.w*.7))*pow(max(0.,1.-d),1.3)+pow(max(0.,1.-d),3.);} else if(t==5){float w=(abs(fract(vU.y*1.7+vT.w)-.5)-.25)*.55+(abs(fract(vU.y*4.3+vT.w*3.)-.5)-.25)*.25;w*=1.-vU.y*vU.y;float e=abs(vU.x-w);a=smoothstep(.07,.0,e)*1.6+exp(-e*11.)*.6*smoothstep(1.,.7,abs(vU.x));} else if(t==8)a=smoothstep(.55,.92,d)*smoothstep(1.,.92,d)*.85+smoothstep(.34,.12,length(vU-vec2(-.34,.38)))*.9+smoothstep(1.,.9,d)*.10; else a=smoothstep(1.,.6,d);
  if(t==7||t==10||t==11){ // the jar full of soda: a wavy top, the round corners of the glass
    float y=(vU.y+1.)*vT.z,top=2.*vT.z-.06+.018*sin(vU.x*7.+vT.w*4.)+.012*sin(vU.x*15.-vT.w*6.),k=smoothstep(.012,-.012,y-top);if(t==7){vec2 q=max(vec2(abs(vU.x)-.67,.33-y),0.);k*=smoothstep(.33,.315,length(q));}else if(t==11){float e=max(-y,y>${BA[1]}?abs(vU.x)-${BA[2]}:length(vec2(vU.x,y-${BA[0]}))-1.);k*=smoothstep(.01,-.005,e);}else{vec2 q=vec2(abs(vU.x)-${FL.c},y-${FL.r}),n=vec2(${FL.x},${FL.y});float e=q.x>0.&&n.x*q.y<n.y*q.x?length(q)-${FL.r}:max(-y,y>${FL.h}?abs(vU.x)-${FL.n}:dot(n,q)-${FL.r});k*=smoothstep(.01,-.005,e);}o=vec4(vCo.rgb*vCo.a*k*(.45+.55*smoothstep(top-.9,top,y)+1.6*smoothstep(.05,.0,abs(y-top))),0.);return;}
  if(t==6){float an=atan(vU.y,vU.x),w=d+.012*sin(an*3.+vT.w*5.);if(w>1.)discard;vec3 ir=.5+.5*cos(TAU*(w*1.7+vU.y*.35+an*.08+vT.w*.22+vec3(0.,.33,.67)));float rim=pow(w,7.)*smoothstep(1.,.965,w);vec2 q=vU-vec2(-.42,.5),q2=vU-vec2(.46,-.52);
    float hl=smoothstep(.23,.12,length(q*mat2(.8,.6,-.6,.8)*vec2(1.,2.1))),h2=smoothstep(.16,.05,length(q2*mat2(.75,.66,-.66,.75)*vec2(1.,2.4)));vec3 c=mix(vec3(.8,.95,1.),ir*1.35,.7)*rim*.95+ir*.10*w*w+vec3(1.)*hl*.75+vec3(.8,.95,1.)*h2*.4+.02;o=vec4(c*vCo.a,0.);return;}
  if(t==12){ // one of Splosh's fish, swimming to the right: a round body, a wagging tail, a dot of an eye
    vec2 q=vU;q.y+=.16*sin(vT.w-q.x*2.4)*smoothstep(.5,-1.,q.x);float b=length((q-vec2(.18,0.))/vec2(.62,.52)),x=-q.x-.28,f=max(abs(q.y)-x*1.05,max(-x,x-.62+.18*cos(q.y*5.)));float k=max(smoothstep(1.,.88,b),smoothstep(.05,-.03,f));k*=1.-.9*smoothstep(.12,.07,length(q-vec2(.46,.12)));o=vec4(vCo.rgb*vCo.a*k*(.55+.35*smoothstep(-.5,.5,q.y)+.25*smoothstep(.3,.0,abs(b-.72))),0.);return;}
  if(t==9){ // a lump of ice: seven rough sides, bevelled, with a crack once it has been knocked
    float A=TAU/7.,an=atan(vU.y,vU.x)+vT.w,fa=an/A+.13*sin(floor(an/A+.5)*2.4+vT.w*7.),se=floor(fa),q=(fract(fa)-.5)*A,e=d*cos(q)/cos(A*.5);e=mix(e,d*1.06,.35);if(e>1.)discard;
    float ma=(se+.5)*A-vT.w,li=.5+.5*dot(vec2(cos(ma),sin(ma)),vec2(-.62,.78)),bv=smoothstep(.72,.80,e);vec3 c=vec3(.50,.78,1.)*(mix(.07,.08+.45*li*li,bv)+smoothstep(.06,.0,abs(e-.77))*(.06+.30*li)+smoothstep(.90,.99,e)*(.15+.45*li));
    float st=vU.x*.8+vU.y*.6;c+=vec3(.9,.97,1.)*(smoothstep(.07,.0,abs(st-.12)-.05)*.12+smoothstep(.04,.0,abs(st+.12)-.012)*.10)*(1.-bv);
    if(vT.z<.9999){float z=vU.y+.16*sin(vU.x*9.)+.08*sin(vU.x*23.+1.),w=vU.x-.1+.14*sin(vU.y*11.)+.06*sin(vU.y*27.);float cr=min(abs(z-.1)+step(.55,vU.x)*9.,abs(w)+step(.15,-vU.y)*9.);c+=vec3(1.)*smoothstep(.035,.0,cr)*.95+vec3(.5,.8,1.)*smoothstep(.12,.0,cr)*.25;}
    o=vec4(c*vCo.a,0.);return;}
  o=vec4(vCo.rgb*vCo.a*a,0.);}`;
// A party hat: a picture on a card. iT: how far it leans, which of the three
const HATV = `uniform mat4 uVP; layout(location=0) in vec2 aP; layout(location=1) in vec4 iPos; layout(location=2) in vec4 iT; out vec2 vU; flat out float vA; void main(){float s=sin(iT.x),c=cos(iT.x);vec2 p=aP*iPos.w;vU=vec2((iT.y+.5+aP.x*.498)/3.,.5-aP.y*.5);vA=iT.z;gl_Position=uVP*vec4(iPos.xy+vec2(p.x*c-p.y*s,p.x*s+p.y*c),iPos.z,1.);}`;
const HATF = `precision highp float; uniform sampler2D uHat; uniform vec3 uMood; in vec2 vU; flat in float vA; out vec4 o; void main(){vec4 t=texture(uHat,vU);o=vec4(t.rgb*mix(vec3(1.),uMood,.55),t.a)*vA;}`;
const BOLTV = `uniform mat4 uVP; layout(location=0) in vec3 aP; layout(location=1) in vec2 aV; layout(location=2) in vec3 aC; out vec2 vV; out vec3 vCo; void main(){vV=aV;vCo=aC;gl_Position=uVP*vec4(aP,1.);}`;
const BOLTF = `in vec2 vV; in vec3 vCo; out vec4 o; void main(){o=vec4(vCo*pow(max(0.,1.-abs(vV.x)),vV.y),0.);}`;
const DROPF = LIB + `in vec2 vU; flat in vec4 vCo,vT; out vec4 o; void main(){float d=length(vU);float a=smoothstep(1.,1.-fwidth(d)*1.6,d);if(a<=0.)discard;vec2 q=vec2(vU.x*cos(vT.y)-vU.y*sin(vT.y),vU.x*sin(vT.y)+vU.y*cos(vT.y));vec3 N=vec3(q,sqrt(max(0.,1.-dot(q,q))));
  vec3 T=vCo.rgb,s=-log(clamp(T,.02,.97));vec3 back=lin(textureLod(uPlate,pl(scr()),4.).rgb)*uMood;vec3 c=exp(-s*(.2+N.z))*(back+.25)+T*(.25+.4*max(dot(N,LW),0.))+T*pow(max(dot(N,normalize(vec3(.55,-.65,.3))),0.),2.)*.8+env(reflect(vec3(0,0,-1),N),.5)*(.05+.5*pow(max(0.,1.-N.z),4.))*1.6;o=vec4(outc(c),1.)*a*vCo.a;}`;
// a wooden board, seen from the front: iCol.x how broken (0 to 1), iCol.y seed
const PLANKF = LIB + `in vec2 vU; flat in vec4 vCo,vT; out vec4 o;
// Puzzle pieces, vT.x: 1 a bouncy board of jelly, 2 a gate (candy stripes), 3 a button to stand on, 4 a hole. vCo.rgb: its colour. vT.w: how hard it was just hit, how open, how far down, the time
vec2 tn(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(v.x*c-v.y*s,v.x*s+v.y*c);}
void piece(int ty){
  vec3 C=vCo.rgb,L=normalize(vec3(-.35,.8,.55)),c,glow=vec3(0.);float a,sh=0.;
  if(ty==4){
    // open: a pool of glowing goo going round and down (Tyler: "portally"), brighter at the ragged rim, which licks outwards and lights up what is around it
    float d=length(vU)*1.45,an=atan(vU.y,vU.x),tm=vT.w,arrow=step(vT.x,4.2),lip=pow(max(cos(an),0.),9.)*.3*arrow,px=fwidth(d);vec2 dir=vU/max(length(vU),1e-3);
    float lick=ns(vec3(dir*2.1+tm*vec2(.35,-.2),tm*.9))-.5,fine=ns(vec3(dir*5.5,tm*1.7))-.5,R=1.+lip+vCo.a*(.13*lick+.07*fine),r=R-lip-.17-.05*lick,k=d/r;a=smoothstep(R+px,R-px,d);
    vec3 S=max(C*1.25-dot(C,vec3(.333))*.25,0.),hot=mix(S,vec3(1.),.5);float q=clamp((d-r)/(R-r),0.,1.),qq=q*2.-1.;vec2 g=tn(dir*qq,vT.y);vec3 n=normalize(vec3(g,sqrt(max(0.,1.-qq*qq))+.12));
    c=mix(S*1.1,hot,smoothstep(.4,0.,abs(q-.4)))+vec3(1.)*pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),50.)*.5;
    vec3 deep=S;if(d<r+px&&vCo.a>.001){float lk=log(max(k,.05)),ph=an+1.9*lk+tm*1.7;vec2 sp1=vec2(cos(ph),sin(ph)),sp2=vec2(cos(ph+.9*lk),sin(ph+.9*lk));
    float n1=ns(vec3(sp1*1.7,lk*2.+tm*1.1)),n2=ns(vec3(sp2*4.5+7.,lk*4.5+tm*1.9)),v=.5+.5*sin(ph*2.+(n1-.5)*7.);v=v*.5+n1*.35+n2*.35;
    deep=S*mix(.05,.20,smoothstep(.25,.5,v));deep=mix(deep,S*.8,smoothstep(.55,.72,v));deep=mix(deep,hot,smoothstep(.80,.88,v)*.9);
    deep=mix(deep,hot,smoothstep(.70,.76,n2)*smoothstep(.2,.5,k)*.85);deep*=.45+.75*smoothstep(.0,.9,k);deep=mix(deep,hot,smoothstep(.22,.0,k)*.75);deep+=S*.5*smoothstep(.72,1.,k);}
    float gw=smoothstep(1.43,R-.05,d);glow=S*gw*gw*.75*vCo.a;sh=mix(smoothstep(R+.22,R-.05,d)*.4,gw*gw*.7,vCo.a);
    // closed: it shrinks a little and a skin of plain purple jelly grows over it from the rim (Tyler: no eye)
    float shut=1.-vCo.a;if(shut>.001){vec2 w=vU*1.45/r;float lid=smoothstep(vCo.a*1.1-.06,vCo.a*1.1+.02,k);vec3 P=mix(vec3(.40,.25,.66),C,.12),ln=normalize(vec3(w*.62,.8));vec3 lc=P*(.42+.58*max(dot(ln,L),0.))+P*P*.35*smoothstep(.55,1.,k)+vec3(1.)*pow(max(dot(ln,normalize(L+vec3(0.,0.,1.))),0.),38.)*.28;deep=mix(deep,lc,lid);c=mix(c,P*(.5+.6*max(dot(n,L),0.))+vec3(1.)*pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),60.)*.5,shut);}
    c=mix(deep,c,smoothstep(r-px,r+px,d));
    vec2 m=vU*1.45-vec2(1.02,0.);float ar=max(abs(m.y)-(.2-m.x)*.42,min(-m.x-.14,9.)+.07-abs(m.y)*.5);c=mix(c,vec3(1.),smoothstep(px,-px,ar)*arrow*.85*(.25+.75*vCo.a));
  }else{
    vec2 p=vU*vec2(1.,vT.z);float T=vT.z*.62,E=1.-(vT.z-T),hit=ty==1?vT.w:0.;if(ty==1)p.y+=hit*.35*T*cos(p.x/E*1.5708);if(ty==3)p.y+=T*.42*vT.w*step(0.,p.y);
    vec2 q=abs(p)-vec2(E,T)+T;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-T,px=fwidth(d),e=clamp(-d/T,0.,1.);a=smoothstep(px,-px,d);sh=smoothstep(vT.z-T,-T*.4,d)*.35;
    vec2 cn=vec2(clamp(p.x,-E+T,E-T),0.),g=(p-cn)/T;g=tn(g,vT.y);vec3 n=normalize(vec3(g,sqrt(max(0.,1.-dot(g,g)))+.1));float li=max(dot(n,L),0.),sp=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),45.),fr=(1.-n.z)*(1.-n.z);
    if(ty==2){float s=smoothstep(-.12,.12,sin((p.x/T*.9+p.y/T*.8)*2.2));c=mix(C,vec3(.93,.88,.8),s);c=c*(.3+.8*li)+vec3(1.)*sp*.7;}
    else if(ty==3){float top=smoothstep(-.1,.05,p.y/T);vec3 b=vec3(.16,.15,.17)*(.5+.9*li)+sp*.5;c=mix(b,C*(.38+.85*li+.6*vT.w)+C*C*.4*fr+vec3(1.)*sp*.8,top);}
    else{float in_=.5+.5*sin(p.x/T*1.1);c=C*(.42+.6*li)+C*C*(.45*fr+.25*e)+vec3(1.,.75,.85)*.10*in_*e+vec3(1.)*sp*1.+C*hit*.5;c+=vec3(1.,.8,.9)*smoothstep(.10,.0,abs(g.y-.55))*.16;}
  }
  c*=mix(vec3(dot(uMood,vec3(.333))),uMood,.2); /* the colour says which belong together, so evening light only dims it */float al=a+(1.-a)*sh;o=vec4(outc(c)*a+outc(glow)*(1.-a),al);}
void main(){if(vT.x>.5){piece(int(vT.x+.5));return;}
  vec2 p=vU*vec2(1.,vT.z);float T=vT.z*.62,L=1.-(vT.z-T);vec2 q=abs(p)-vec2(L,T)+T*.42;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-T*.42,px=fwidth(d);float sh=smoothstep(vT.z-T,-T*.4,d)*.35;float a=smoothstep(px,-px,d);
  vec2 w=vec2(p.x*3.2/vT.z*.12+vCo.y,p.y/T);float n1=ns(vec3(w.x*1.4,w.y*2.2,vCo.y)),n2=ns(vec3(w.x*5.,w.y*17.,3.)),n3=ns(vec3(w.x*2.,w.y*7.+n1*5.,9.));
  vec3 c=mix(vec3(.30,.135,.045),vec3(.62,.34,.13),clamp(.25+.6*n1+.35*n3-.2,0.,1.));c*=.78+.4*n2;c=mix(c,vec3(.12,.05,.02),smoothstep(.62,.75,n3)*.45);
  float e=clamp(-d/T,0.,1.),up=p.y/T;float s=sin(vT.y),k=cos(vT.y);vec2 nn=normalize(vec2(p.x/max(1.-abs(L-abs(p.x)),.2)*step(L-T*.5,abs(p.x)),up)+1e-4);float ly=nn.x*s+nn.y*k;
  c*=.62+.5*smoothstep(-1.,1.,up*k)+.55*smoothstep(.32,.0,e)*max(ly,0.)-.38*smoothstep(.4,.0,e)*max(-ly,0.);c+=vec3(1.,.8,.5)*.16*smoothstep(.16,.05,abs(e-.12))*max(ly,0.);
  if(vCo.x>.01){float cr=1.;for(int i=0;i<3;i++){float k=float(i==1?0:i==0?1:2);if(vCo.x<k*.33+.02)continue;float x=(float(i)-1.)*L*.5+L*.1*sin(vCo.y*7.+float(i)*4.),y=p.y/T,z=x+T*(.35*(abs(fract(y*.9+float(i)*.3)-.5)-.25)*2.+.3*(ns(vec3(y*4.,vCo.y+float(i),1.))-.5));cr=min(cr,abs(p.x-z)/T);}
    float g=.03+.09*vCo.x;c=mix(c,vec3(.035,.014,.006),smoothstep(g+.05,g-.02,cr));c+=vec3(.55,.34,.17)*smoothstep(.07,.0,abs(cr-g-.09))*.45;}
  c*=uMood;float al=a+(1.-a)*sh;o=vec4(outc(c)*a,al)*vCo.a;}`;
const GOOV = `uniform mat4 uVP; uniform vec4 uBox; layout(location=0) in vec2 aP; out vec3 vW; void main(){vW=vec3(uBox.xy+aP*uBox.zw,1.5);gl_Position=uVP*vec4(vW,1.);}`;
const GOOF = LIB + `uniform mat4 uVP; uniform vec4 uS1,uS2; uniform vec3 uTint,uHot; uniform vec4 uFx; in vec3 vW; out vec4 o;
// Two balls melting into one. Everything is worked out with z stretched, so that the flattened monsters are round. Big merges fill a third of the screen, so every step counts:
// the ray starts right where it meets the balls, a few steps find the skin, and its slope comes straight from the formula.
vec3 sN; float mp(vec3 p){vec3 a=p-vec3(uS1.xy,0.),b=p-vec3(uS2.xy,0.);float la=length(a),lb=length(b),d1=la-uS1.z,d2=lb-uS2.z,k=uS1.w,h=max(k-abs(d1-d2),0.)/k,f=5./uS1.z,A=.02*uS1.z;
  vec2 q=vec2(p.x*f+uTime*20.,p.y*f-uTime*17.),s=sin(q);sN=mix(a/la,b/lb,d1<d2?h*.5:1.-h*.5);sN.xy+=A*f*s.yx*cos(q);return (min(d1,d2)-h*h*k*.25+s.x*s.y*A)*.92;}
float hit(vec3 o,vec3 d,vec4 s){o-=s.xyz;float a=dot(d,d),b=dot(o,d),h=b*b-a*(dot(o,o)-s.w*s.w);return h<0.?99.:(-b-sqrt(h))/a;}
void main(){vec3 rd=normalize(vW-uEye),sc=vec3(1.,1.,1./.9),p=vW*sc,rs=rd*sc;float g=uS1.w*.25+.02*uS1.z,t=min(hit(p,rs,vec4(uS1.xy,0.,uS1.z+g)),hit(p,rs,vec4(uS2.xy,0.,uS2.z+g))),d=1.;if(t>90.)discard;
  for(int i=0;i<14;i++){d=mp(p+rs*t);if(d<.006||t>8.)break;t+=d;}
  if(d>.03)discard;vec3 N=normalize(sN*sc);p=vW+rd*t;
  vec3 op=(p-vec3((uS1.xy+uS2.xy)*.5,0.))/uS1.z;gW=op;vec3 c=gummy(N,-rd,op,refract(rd,N,.74),uTint,uHot,uS1.z,1.,SUGAR,GLIT);c+=uHot*uFx.z*.5;
  vec4 q=uVP*vec4(p,1.);gl_FragDepth=q.z/q.w*.5+.5;o=vec4(outc(c),1);}`;
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let v = 0; for (let k = 0; k < 4; k++) v += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = v; } return o; };
function view() { const f = TGT.map((v, i) => (v * K - EYE[i]) / DIST / K), r = [1, 0, 0], u = [0, -f[2], f[1]]; return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, 0, -(u[1] * EYE[1] + u[2] * EYE[2]), f[1] * EYE[1] + f[2] * EYE[2], 1]); }

const FOIL = { 2: 13, 5: 14 }; // shinies that keep what makes them special; the rest are 12
export async function createRenderer(cv, first, onProgress = () => { }, fine = true) { // fine: also fetch the sharp room, glass and reflections
  let V, pw = 0, ph = 0, last, tip = null, VP0, real = null, on = false, scene = first; // tip: how the jar leans; everything in it, and the eye, are in the jar's own axes
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw Error('This game needs WebGL 2.');
  const start = (v, f, d = '') => { const p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, COMMON + d + s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); return { p, hs }; };
  const finish = ({ p, hs }) => {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(hs.map(h => gl.getShaderInfoLog(h)).join('') || gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
    gl.useProgram(p); ['uPlate', 'uEnv', 'uGlow', 'uRing', 'uFront'].forEach((n, i) => u[n] && gl.uniform1i(u[n], i)); if (u.uNoise) gl.uniform1i(u.uNoise, 7); return { p, u };
  }, prog = (v, f) => finish(start(v, f));
  // the phone builds these side by side while the pictures load. The plain look's own (PLAIN) are slow to build and hardly ever needed, so they wait until somebody asks
  const P = {}, soon = Object.entries({ glow: [GLOWV, GLOWF], sp: [SPV, SPF], drop: [SPV, DROPF], plank: [SPV, PLANKF], bolt: [BOLTV, BOLTF] }).map(([n, a]) => [n, start(...a)]);
  const PLAIN = { body: [BODYV, BODYF], eye: [EYEV, EYEF], plate: [QUAD, PLATEF], front: [QUAD, FRONTF], goo: [GOOV, GOOF] }, plain = n => { if (!P[n]) { P[n] = prog(...PLAIN[n]); sharpen(P[n], ['plate', 'front'].indexOf(n)); } return P[n]; };
  const sharpen = (q, i) => { if (!q || i < 0) return; gl.useProgram(q.p); gl.uniform1i(q.u.uHD, 9 + i); gl.uniform2f(q.u.uHX, ...isSharp[i] ? SHARP : [9, 10]); }, isSharp = [0, 0];
  // The body and goo shaders know every look there is, which makes them heavy. Each look also gets a small shader of its own, built in the background; until it is ready the big one stands in.
  const par = gl.getExtension('KHR_parallel_shader_compile'), looks = {}, look = (sugar, glit) => looks[sugar + '_' + glit], warm = [];
  const plan = [...new Set(KINDS.flatMap(k => [`${k.sugar || 0}_${k.glitter || 0}`, `0_${FOIL[k.glitter] || 12}`]))]; let building = null;
  function build(idle) { // one step per frame, never waiting for the compiler
    if (!par && !idle) return; // it would have to wait here, so only do it on the menu
    if (warm.length) { const [q, goo] = warm.pop(); use(q); gl.uniform4f(q.u.uFx, 0, 0, 0, 0); if (goo) { gl.uniform4f(q.u.uBox, 0, 0, 0, 0); gl.bindVertexArray(quadV); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } else { gl.uniform4f(q.u.uPos, 0, 0, -99, 0); gl.bindVertexArray(shape(0).vao); gl.drawElements(gl.TRIANGLES, 3, gl.UNSIGNED_SHORT, 0); } return; }
    if (building) { const { id, q, goo } = building; if (par && !gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR)) return; const r = finish(q); (looks[id] ??= {})[goo ? 'goo' : 'body'] = r; warm.push([r, goo]); building = null; return; }
    const j = plan.shift(); if (!j) return; const goo = j[0] === 'g', id = goo ? j.slice(1) : j, [s, k] = id.split('_'); if (!goo && !['12', '13', '14'].includes(k)) plan.push('g' + id); building = { id, goo, q: start(goo ? GOOV : BODYV, goo ? GOOF : BODYF, `#define SUGAR ${s}.\n#define GLIT ${k}.\n`) };
  }
  { const d = new Uint8Array(32768), fr = v => v - Math.floor(v); for (let z = 0, n = 0; z < 32; z++) for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { let p = [[x, .1031], [y, .1030], [z, .0973]].map(([v, k]) => fr((v > 15 ? v - 32 : v) * k)); const e = p[0] * (p[1] + 33.33) + p[1] * (p[0] + 33.33) + p[2] * (p[2] + 33.33); p = p.map(v => v + e); d[n++] = fr((p[0] + p[1]) * p[2]) * 255; }
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_3D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 32, 32, 32, 0, gl.RED, gl.UNSIGNED_BYTE, d); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); } // the noise ns() reads, repeating by itself
  let done = 0; const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => { onProgress(++done / 6); ok(i); }; i.onerror = () => no(Error('Could not load ' + src)); i.src = src; });
  const cache = {}, fetchScene = dir => cache[dir] ??= Promise.all(['room.jpg', 'env.png', 'glass.jpg'].map(f => load(dir + f))).catch(e => { delete cache[dir]; throw e; });
  const texs = {}, tex = (unit, img, wrap, mip) => { const t = texs[unit] ??= gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t; };
  // The sharp middle of each room: art/hd/, drawn over the ordinary picture
  const SHARP = [.3, .7], sharps = {}, sharp = M => sharps[M.dir] ??= Promise.all([`${M.id}-room`, `${M.id}-glass`, M.id === 'xxl' ? 'xxl-env' : 'env'].map(f => load(`art/hd/${f}.webp`).then(async i => { await i.decode?.().catch(() => { }); return i; }).catch(() => null))), putSharp = im => { if (im[2]) { tex(1, im[2], gl.REPEAT, true); real?.setEnv(im[2]); } [9, 10].forEach((u, i) => { tex(u, im[i] || new ImageData(1, 1), gl.CLAMP_TO_EDGE, true); isSharp[i] = im[i]; for (const p of [P, real?.P]) sharpen(p?.[i ? 'front' : 'plate'], i); }); };
  async function setScene(M) { const im = await fetchScene(M.dir), hd = fine && sharps[M.dir + '!']; scene = M; tex(0, im[0], gl.CLAMP_TO_EDGE, true); tex(1, im[1], gl.REPEAT, true); tex(4, im[2], gl.CLAMP_TO_EDGE, true); K = M.K; EYE.splice(0, 3, 0, 10 * K, 40 * K); V = view(); tip = null; if (M.lean) { const c = Math.cos(M.lean), s = Math.sin(M.lean), x = -M.dx, y = EYE[1] - M.dy; tip = { m: new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, M.dx, M.dy, 0, 1]), eye: [x * c + y * s, -x * s + y * c, EYE[2]] }; } if (pw) resize(...last); putSharp(hd || []); if (fine && !hd && pw) hone(); }
  const hone = () => { const M = scene; if (fine) sharp(M).then(im => { sharps[M.dir + '!'] = im; if (scene === M && !gl.isContextLost()) putSharp(im); }); };
  await setScene(first); for (const [n, q] of soon) P[n] = finish(q);
  const glowT = gl.createTexture(), glowF = gl.createFramebuffer(); let gw = 0, gh = 0;
  const ringT = gl.createTexture(), ringD = new Float32Array(RAYS * ROWS * 4); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, ringT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, RAYS, ROWS, 0, gl.RGBA, gl.FLOAT, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  const buf = (d, t = gl.ARRAY_BUFFER, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; };
  const attr = (i, n, stride = 0, off = 0, div = 0) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); if (div) gl.vertexAttribDivisor(i, div); };
  const upload = k => { const m = buildMesh(k), vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(m.P); attr(0, 3); buf(m.N); attr(1, 3); buf(m.I, gl.ELEMENT_ARRAY_BUFFER); return { vao, n: m.I.length, eyes: m.eyes }; };
  const tiny = [], small = k => tiny[k] ??= upload({ ...KINDS[k], res: 28 }); // the row of little ones does not need thousands of triangles each
  const mesh = [], shape = k => mesh[k] ??= upload(KINDS[k]); onProgress(1); // the plain look's shapes, made when they are first drawn
  // unit ball for eyes
  const bp = [], bi = []; for (let j = 0; j <= 26; j++) for (let i = 0; i <= 48; i++) { const a = j / 26 * Math.PI, b = i / 48 * Math.PI * 2; bp.push(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)); if (j < 26 && i < 48) { const q = j * 49 + i; bi.push(q, q + 1, q + 49, q + 1, q + 50, q + 49); } }
  const inst = (max, floats) => ({ d: new Float32Array(max * floats), n: 0, max, f: floats, b: null });
  const eyeI = inst(700, 16), glowI = inst(270, 8), spI = inst(900, 12), drI = inst(260, 12), plI = inst(40, 12), haI = inst(230, 8);
  const eyeV = gl.createVertexArray(); gl.bindVertexArray(eyeV); buf(new Float32Array(bp)); attr(0, 3); buf(new Uint16Array(bi), gl.ELEMENT_ARRAY_BUFFER); eyeI.b = buf(eyeI.d, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) attr(1 + i, 4, 64, i * 16, 1);
  const Q = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), quadV = gl.createVertexArray(); gl.bindVertexArray(quadV); buf(Q); attr(0, 2);
  const qi = (I, n) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); buf(Q); attr(0, 2); I.b = buf(I.d, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); for (let i = 0; i < n; i++) attr(1 + i, 4, n * 16, i * 16, 1); return v; };
  const glowV = qi(glowI, 2), spVa = qi(spI, 3), drVa = qi(drI, 3), plVa = qi(plI, 3), haVa = qi(haI, 2); let hatP = null; // the hats' program and picture, made the first time somebody wears one
  const hatUp = () => { if (hatP) return hatP.ok; hatP = {}; const g = start(HATV, HATF), i = new Image(); i.onload = () => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); hatP.p = finish(g); gl.useProgram(hatP.p.p); gl.uniform1i(hatP.p.u.uHat, 14); hatP.ok = true; }; i.src = 'art/hats.webp'; };
  const boltV = gl.createVertexArray(); gl.bindVertexArray(boltV); const boltB = buf(BOLTS.d, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); attr(0, 3, 36, 0); attr(1, 2, 36, 12); attr(2, 3, 36, 20);
  const push = (I, ...v) => { if (I.n < I.max) I.d.set(v, I.f * I.n++); };
  const flush = I => { gl.bindBuffer(gl.ARRAY_BUFFER, I.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, I.d, 0, I.n * I.f); };
  let VP, dip = 0, cy0 = 0, flatVP, crop = [0, 0, 1, 1], time = 0, mood = [1, 1, 1];
  const use = p => { gl.useProgram(p.p); const u = p.u; if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, VP); if (u.uCrop) gl.uniform4fv(u.uCrop, crop); if (u.uRes) gl.uniform2f(u.uRes, pw, ph); if (u.uEye) gl.uniform3fv(u.uEye, tip ? tip.eye : EYE); if (u.uTime) gl.uniform1f(u.uTime, time); if (u.uK) gl.uniform1f(u.uK, K); if (u.uMood) gl.uniform3fv(u.uMood, mood); return u; };
  // Which part of the room the screen shows. dip: how far the whole picture sits lower than while playing, in screen heights (the menu)
  // and the menu moves closer (scene.menu: how much larger, then how far right and up, in half screens), so that every jar fits around the buttons
  let base = [1, 1], near = 0;
  const lens = (q, d) => { const [Z, mx, my] = scene.menu || [1, 0, 0], z = 1 / (1 + (Z - 1) * q), hx = base[0] * z, hy = base[1] * z; return [mx * hx * q, Math.max(-1 + hy, Math.min(1 - hy, cy0 + d * 2 * base[1] - base[1] + hy + my * hy * q)), hx, hy]; };
  const see = ([cx, cy, hx, hy]) => { const t = 12 / DIST, n = 10 * K, f = 70 * K; return mul(new Float32Array([1 / t / hx, 0, 0, 0, 0, 4 / 3 / t / hy, 0, 0, cx / hx, cy / hy, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]), V); };
  // The sheet of a level covers the bottom of the screen (up[1] of it). up[0], 0 to 1: how far the jar has moved up and back to fit above it
  let up = [0, 0]; const above = (w, h) => { const s = 1 - up[1], [hx, hy, cy] = fitIn(w, h * s, 0); return [0, cy + hy - hy / s, hx, hy / s]; };
  const fitIn = (w, h, foot) => { let hx = 3.5 / 12, hy = hx * 4 / 3 * h / w; if (hy < .722) { hy = .722; hx = hy * .75 * w / h; } if (hx > 1) { hy /= hx; hx = 1; } hy = Math.min(hy, .985); hx = hy * .75 * w / h; const bottom = -2.35 - Math.max(0, hy - .722) * 3.6; return [hx, hy, Math.max(-1 + hy, Math.min(1 - hy, (bottom - 5.5) / 9 + hy - foot * 2 * hy / h))]; };
  function frameUp() { crop = lens(near, dip); if (up[0]) { const a = above(last[0], last[1]); crop = crop.map((v, i) => v + (a[i] - v) * up[0]); } flatVP = see(lens(0, 0)); VP = VP0 = see(crop); if (tip) VP = mul(VP0, tip.m); }
  function resize(w, h, dpr, foot = 0) {
    last = [w, h, dpr, foot];    pw = cv.width = Math.round(w * dpr); ph = cv.height = Math.round(h * dpr);
    const [hx, hy, cy] = fitIn(w, h, foot); cy0 = cy; base = [hx, hy]; frameUp();
    gw = 48; gh = Math.max(24, Math.round(48 * h / w)); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, glowT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gw, gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, glowF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, glowT, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  const project = (x, y, z = 0, m = VP) => { const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2, (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2]; };
  const unproject = (sx, sy, z = 0) => { let x = 0, y = 5; for (let i = 0; i < 6; i++) { const a = project(x, y, z), b = project(x + 1, y, z), c = project(x, y + 1, z); y += (sy - a[1]) / (c[1] - a[1]); x += (sx - a[0]) / (b[0] - a[0]); } return [x, y]; };
  function rings(list, row0) {
    list.forEach((b, r) => { const o = (row0 + r) * RAYS * 4; for (let i = 0; i < RAYS; i++) { const s = b.s, j = o + i * 4; ringD[j] = s[i]; ringD[j + 1] = (s[(i + 1) % RAYS] - s[(i + RAYS - 1) % RAYS]) / (2 * Math.PI * 2 / RAYS); ringD[j + 2] = b.gap[i]; ringD[j + 3] = b.con[i]; } });
    if (!list.length) return; gl.activeTexture(gl.TEXTURE3); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, row0, RAYS, list.length, gl.RGBA, gl.FLOAT, ringD, row0 * RAYS * 4);
  }
  function bodies(list, row0) {
    if (on) { real.bodies(list, row0, time, !row0); return; } eyeI.n = 0; rings(list, row0); if (!list.length) return;
    const E = new Float32Array(16); let was = null, u; gl.enable(gl.CULL_FACE);
    list.forEach((b, r) => {
      const k = KINDS[b.kind], F = b.face, z = b.z || 0, ca = Math.cos(b.a), sa = Math.sin(b.a), sc = b.shrink ?? 1; E.fill(0);
      shape(b.kind).eyes.forEach((e, i) => {
        E.set([e.x, e.y, e.r, F.eye], i * 4); if (b.hidden) return; const p = place(b, e.x, e.y, e.z), stalk = k.eyes[i][3] ? 1 : 0;
        const lx = F.lx, ly = F.ly, lo = lx * ca + ly * sa, la = -lx * sa + ly * ca; push(eyeI, b.x + (p[0] - b.x) * (b.eyeSpread ?? 1), b.y + (p[1] - b.y) * (b.eyeSpread ?? 1), z + p[2] * sc + (b.eyeOut || 0), e.r * b.R * F.eye * (sc < 1 ? .55 + .45 * sc : 1), lo - e.x * .22 * (1 - stalk), la, 1.15 - F.lid * 1.2 - k.lid * (1 - F.awake) * .9, -1.15 + F.low * 1.05, ...k.tint, b.a, ...k.iris, F.pupil);
      });
      const sug = b.shiny ? 0 : k.sugar || 0, glit = b.shiny ? FOIL[k.glitter] || 12 : k.glitter || 0, pr = look(sug, glit)?.body || plain('body'); if (pr !== was) { was = pr; u = use(pr); }
      gl.uniform1f(u.uRow, row0 + r); gl.uniform4f(u.uPos, b.x, b.y, z, b.R * sc); gl.uniform4f(u.uA, ca, sa, b.zs, 0); gl.uniform3fv(u.uTint, k.tint); gl.uniform3fv(u.uHot, k.hot); gl.uniform4fv(u.uE, E);
      gl.uniform4f(u.uM, k.mouth[0], k.mouth[1], k.mouth[2] * F.wide, F.open); gl.uniform4f(u.uM2, F.smile, F.teeth ?? k.teeth, F.blush ?? k.blush, F.wob); gl.uniform4f(u.uFx, sug, glit, b.flash || 0, b.hidden ? 1 : b.frost || 0);
      const me = b.tiny ? small(b.kind) : shape(b.kind); gl.bindVertexArray(me.vao); gl.drawElements(gl.TRIANGLES, me.n, gl.UNSIGNED_SHORT, 0);
    });
    gl.disable(gl.CULL_FACE);
    if (eyeI.n) { use(plain('eye')); gl.bindVertexArray(eyeV); flush(eyeI); gl.drawElementsInstanced(gl.TRIANGLES, bi.length, gl.UNSIGNED_SHORT, 0, eyeI.n); }
  }
  // The jelly everybody sees is juicy.js; what this file draws by itself is the plain look, for a phone that can't manage it
  async function setReal(v, onP, ready) {
    if (v && !real) { const [mod, env] = await Promise.all([import('./juicy.js'), load(scene.dir + 'env.png').catch(() => load('art/env.png'))]); const r = await mod.createReal({ gl, start, finish, use, tex, rings, LIB, GOOV, QUAD, quadV, SP: { plate: PLATEF, front: FRONTF, body: BODYF, eyeV: EYEV, goo: GOOF }, pxOf: b => { const w = VP[3] * b.x + VP[7] * b.y + VP[11] * (b.z || 0) + VP[15]; return b.R * VP[0] / w * pw / 2; } }, onP); r.setEnv(env); real = r; }
    ready?.(); on = v; putSharp(sharps[scene.dir + '!'] || []); hone(); }
  const quads = (p, va, I) => { if (!I.n) return; use(p); gl.bindVertexArray(va); flush(I); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, I.n); I.n = 0; };
  const full = p => { use(p); gl.bindVertexArray(quadV); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  return {
    gl, mood: c => { mood = c; }, resize, setScene, preload: M => fetchScene(M.dir).catch(() => { }), project, flat: (x, y, z = 0) => project(x, y, z, flatVP), unproject, sink: (v, q) => { if (v !== dip || q !== near) { dip = v; near = q; frameUp(); } }, lift: (q, c) => { if (q !== up[0] || q && c !== up[1]) { up = [q, c]; frameUp(); } }, menuY: (y, d) => project(0, y, 0, see(lens(1, d)))[1], get room() { return (1 - base[1] - cy0) / 2 / base[1]; }, // flat: where things are while playing
    hone, setReal, get real() { return on; }, realBusy: () => real?.busy() ?? 0, lifeOf: b => real?.life.get(b), pump: () => on ? real.idle(true) : build(true), meshEyes: k => shape(k).eyes,
    frame({ t, jar, goo, drops, sprites, top, topSprites, lights, bolts, idle, planks, hats }) {
      time = t; gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, glowF); gl.viewport(0, 0, gw, gh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      glowI.n = 0; for (const b of jar) push(glowI, b.x, b.y, 0, b.R, ...(KINDS[b.kind].glow || KINDS[b.kind].tint).map(v => v * v), .7); for (const l of lights) push(glowI, ...l); quads(P.glow, glowV, glowI);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, pw, ph); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, glowT); gl.disable(gl.BLEND);
      gl.clear(gl.DEPTH_BUFFER_BIT); full(on ? real.P.plate : plain('plate')); if (planks?.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); plI.n = 0; for (const d of planks) push(plI, ...d); quads(P.plank, plVa, plI); gl.disable(gl.BLEND); } gl.enable(gl.DEPTH_TEST); if (on) real.idle(idle || !goo.length && jar.length < 2 || undefined); else build(idle);
      for (const g of goo) { const k = KINDS[g.kind], u = on ? real.goo(g.kind) : use(look(k.sugar || 0, k.glitter || 0)?.goo || plain('goo')); if (!u) continue; const x0 = Math.min(g.x1, g.x2) - Math.max(g.r1, g.r2) * 1.95, x1 = Math.max(g.x1, g.x2) + Math.max(g.r1, g.r2) * 1.95, y0 = Math.min(g.y1, g.y2) - Math.max(g.r1, g.r2) * 1.95, y1 = Math.max(g.y1, g.y2) + Math.max(g.r1, g.r2) * 1.95; gl.uniform4f(u.uBox, (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2); gl.uniform4f(u.uS1, g.x1, g.y1, g.r1, g.k); gl.uniform4f(u.uS2, g.x2, g.y2, g.r2, 0); gl.uniform3fv(u.uTint, g.tint); gl.uniform3fv(u.uHot, g.hot); gl.uniform4f(u.uFx, k.sugar || 0, k.glitter || 0, g.glow, 0); gl.bindVertexArray(quadV); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      bodies(jar.slice(0, 229), 0); // after the goo: whatever is inside it or behind it then costs nothing
      gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); drI.n = 0; for (const d of drops) push(drI, ...d); const wear = hats?.length && hatUp(), some = back => { for (const h of hats) if (!h[7] === !back) push(haI, ...h); quads(hatP.p, haVa, haI); }; if (wear) some(1); /* worn behind the eyes: whatever is in front covers it */ gl.disable(gl.DEPTH_TEST); if (wear) some(0); quads(P.drop, drVa, drI);
      if (bolts && BOLTS.n) { gl.blendFunc(gl.ONE, gl.ONE); use(P.bolt); gl.bindVertexArray(boltV); gl.bindBuffer(gl.ARRAY_BUFFER, boltB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, BOLTS.d, 0, BOLTS.n * 9); gl.drawArrays(gl.TRIANGLE_STRIP, 0, BOLTS.n); }
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); full(on ? real.P.front : plain('front'));
      gl.blendFunc(gl.ONE, gl.ONE); spI.n = 0; for (const d of sprites) push(spI, ...d); quads(P.sp, spVa, spI);
      if (top.length) { for (const d of topSprites) push(spI, ...d); quads(P.sp, spVa, spI); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT); bodies(top, 230); }
      gl.depthMask(true);
    },
  };
}
