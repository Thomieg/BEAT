// Sprites, tweens, input and layout on one canvas. Clearing a scene drops its tweens, so an unfinished scene simply never resumes.
import {ATLAS} from './atlas.js'; import * as snd from './sound.js';
export const cv=document.getElementById('c'),g=cv.getContext('2d'); const cap=document.getElementById('cap');
export const E={W:0,H:0,dpr:1,t:0,objs:[],bg:'day',shake:0,speed:1,want:null,paused:false,onResize:null,over:[]};
const sheets={},bgs={}; let bgc=document.createElement('canvas'),bgk='';
export const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function img(src){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src})}
export async function load(prog){const L=[...['mo','friends','things','ui'].map(n=>[sheets,n,'img/'+n+'.webp']),...['day','stage','noon','night'].map(n=>[bgs,n,'img/bg-'+n+'.jpg'])];let k=0;await Promise.all(L.map(async([o,n,s])=>{o[n]=await img(s)||await img(s);prog(++k/L.length)}))}
export const land=()=>E.W>E.H*1.05;
export function resize(){E.W=innerWidth;E.H=innerHeight;E.dpr=Math.min(2,devicePixelRatio||1);cv.width=Math.round(E.W*E.dpr);cv.height=Math.round(E.H*E.dpr);bgk='';E.onResize&&E.onResize()}
addEventListener('resize',()=>{clearTimeout(resize.q);resize.q=setTimeout(resize,120)});
// ---- drawing
export function spr(n,x,y,size,o={}){const a=ATLAS[n];if(!a||!sheets[a[0]])return;const[s,sx,sy,w,h,ox,oy,fw,fh]=a,k=size/fw;g.save();g.translate(x,y);if(o.rot)g.rotate(o.rot);g.scale(k*(o.sx||1),k*(o.sy||1));if(o.a!=null)g.globalAlpha*=o.a;g.drawImage(sheets[s],sx,sy,w,h,ox-fw/2,oy-fh*(o.ay??.5),w,h);g.restore()}
export const top=n=>{const a=ATLAS[n];return a?a[6]/a[8]:0};
export function shadow(x,y,w,a=.2){g.fillStyle=`rgba(40,20,40,${a})`;g.beginPath();g.ellipse(x,y,w,w*.2,0,0,7);g.fill()}
function drawBg(){const b=bgs[E.bg];if(!b){g.fillStyle='#7fd0f5';g.fillRect(0,0,E.W,E.H);return}
  const k=E.bg+cv.width+'x'+cv.height;if(k!==bgk){bgk=k;bgc.width=cv.width;bgc.height=cv.height;const s=Math.max(cv.width,cv.height)*1.03,x=(cv.width-s)/2,y=E.bg==='stage'?cv.height-s:Math.min(0,(cv.height-s)*(land()?.62:.5));const q=bgc.getContext('2d');q.imageSmoothingQuality='high';if(E.bg==='stage'||land())q.drawImage(b,x,y,s,s);else{ // phones: slide the hills up and stretch the plain grass, so there is ground to play on
    const u=b.width,up=s*.13,a=.74,c=.82;q.drawImage(b,0,0,u,u*a,x,-up,s,s*a);q.drawImage(b,0,u*a,u,u*(c-a),x,s*a-up-1,s,s*(c-a)+up+2);q.drawImage(b,0,u*c,u,u*(1-c),x,s*c,s,s*(1-c))}}
  g.drawImage(bgc,0,0,E.W,E.H)}
export function curtainStrip(x,w){const b=bgs.stage;if(!b)return;g.drawImage(b,0,b.height*.1,b.width*.5,b.height*.6,x,-4,w,E.H+8)}
// ---- objects
export class Obj{constructor(p){Object.assign(this,{x:0,y:0,s:100,sx:1,sy:1,rot:0,a:1,z:0,ay:.5,img:null,bob:0,ph:Math.random()*9,tap:null,r:null,dx:0,dy:0,wob:0},p)}
  draw(){const f=Math.floor((E.t+this.ph)*12)/12,b=this.bob?Math.sin(f*3)*this.bob:0;if(this.shadow&&this.a>.3&&!this.rot)shadow(this.x+this.dx,this.y,this.s*this.shadow*(1+Math.min(0,this.dy)/this.s*.4),.2*this.a);
    spr(typeof this.img==='function'?this.img():this.img,this.x+this.dx,this.y+this.dy,this.s,{sx:this.sx*(1-b),sy:this.sy*(1+b),rot:this.rot+this.wob*Math.sin(E.t*26),a:this.a,ay:this.ay})}
  hit(x,y){const r=this.r||this.s*.42,cy=this.y+this.dy+(this.ay>.8?-this.s*.4:0)+(this.hy||0);return Math.hypot(x-this.x,y-cy)<Math.max(26,r)?Math.hypot(x-this.x,y-cy):1e9}}
export const add=p=>{const o=p instanceof Obj?p:new Obj(p);E.objs.push(o);return o};
export const del=o=>{E.objs=E.objs.filter(v=>v!==o)};
let tws=[],tms=[],parts=[];
export function clear(){E.objs=[];tws=[];tms=[];parts=[];E.over=[];E.want=null;E.ask=null;snd.hush();cap.className=''}
export const wait=s=>new Promise(r=>tms.push({t:s,r}));
export const ez={io:t=>t<.5?2*t*t:1-(2-2*t)**2/2,out:t=>1-(1-t)**3,in:t=>t*t*t,back:t=>1+2.7*(t-1)**3+1.7*(t-1)**2,el:t=>t>=1?1:1-Math.cos(t*13)*2**(-8*t),lin:t=>t};
export function to(o,p,d=.4,e=ez.io){tws=tws.filter(w=>{if(w.o!==o)return true;for(const k in p)delete w.p[k];return Object.keys(w.p).length||(w.r(),false)});return new Promise(r=>tws.push({o,p:{...p},f:null,t:0,d,e,r}))}
export async function squash(o,k=.25){o.sx=1+k;o.sy=1-k;await to(o,{sx:1,sy:1},.6,ez.el)}
export async function hop(o,h=.5,d=.42){const y=o.s*h;o.sx=1.12;o.sy=.86;to(o,{sx:.94,sy:1.08},d*.4);await to(o,{dy:-y},d/2,ez.out);await to(o,{dy:0},d/2,ez.in);squash(o,.14)}
export async function shakeNo(o){o.wob=.13;await wait(.4);o.wob=0}
export async function fly(o,x,y,d=.55,h=120,s){const x0=o.x,y0=o.y,s0=o.s,m={t:0};let done=false;const w=to(m,{t:1},d,ez.lin);const f=()=>{o.x=x0+(x-x0)*m.t;o.y=y0+(y-y0)*m.t-Math.sin(m.t*Math.PI)*h;o.rot=m.t*6.28;if(s!=null)o.s=s0+(s-s0)*m.t};E.over.push(f);await w;f();o.rot=0;E.over=E.over.filter(q=>q!==f)}
const CC=['#ff5a4d','#ffcf3a','#5fc84a','#3fa8f0','#b06be8','#ff7fc0'];
export function bits(x,y,n=20,v=420,cols=CC,r=9){for(let i=0;i<n;i++){const a=Math.random()*6.28,k=v*(.35+Math.random()*.65);parts.push({x,y,vx:Math.cos(a)*k,vy:Math.sin(a)*k-v*.55,r:r*(.5+Math.random()*.7),c:cols[i%cols.length],t:0,l:1.1+Math.random()*.7,q:Math.random()*6})}}
export function confetti(n=70){for(let i=0;i<n;i++)parts.push({x:Math.random()*E.W,y:-20-Math.random()*E.H*.4,vx:(Math.random()-.5)*60,vy:120+Math.random()*160,r:6+Math.random()*7,c:CC[i%6],t:0,l:3.4,q:Math.random()*6,g:.25})}
export function floaty(img,x,y,s,c){parts.push({img,x,y,vx:(Math.random()-.5)*50,vy:-110,r:s,t:0,l:1.2,g:0,q:0})}
export function step(dt){dt*=E.speed;E.t+=dt;
  for(const w of [...tws]){if(!w.f){w.f={};for(const k in w.p)w.f[k]=w.o[k]}w.t+=dt;const k=Math.min(1,w.t/w.d),v=w.e(k);for(const q in w.p)w.o[q]=w.f[q]+(w.p[q]-w.f[q])*v;if(k>=1){tws=tws.filter(u=>u!==w);w.r()}}
  for(const m of [...tms])if((m.t-=dt)<=0){tms=tms.filter(u=>u!==m);m.r()}
  for(const p of parts){p.t+=dt;p.vy+=900*(p.g??1)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}parts=parts.filter(p=>p.t<p.l&&p.y<E.H+60);
  for(const f of [...E.over])f(dt);E.shake=Math.max(0,E.shake-dt*2)}
export function draw(){g.setTransform(E.dpr,0,0,E.dpr,0,0);g.globalAlpha=1;g.imageSmoothingQuality='high';if(E.shake&&!calm)g.translate((Math.random()-.5)*E.shake*22,(Math.random()-.5)*E.shake*22);drawBg();
  for(const o of E.objs.slice().sort((a,b)=>a.z-b.z||a.y-b.y))if(o.a>.01)o.draw();
  for(const p of parts){g.globalAlpha=Math.min(1,(p.l-p.t)*3);if(p.img)spr(p.img,p.x,p.y,p.r);else{g.fillStyle=p.c;g.beginPath();g.ellipse(p.x,p.y,p.r,p.r*(.35+.65*Math.abs(Math.sin(p.t*7+p.q))),p.q+p.t*3,0,7);g.fill()}}g.globalAlpha=1}
let last=0;function loop(n){const dt=Math.min(.05,(n-last)/1000||0);last=n;if(!E.paused){step(dt);draw()}requestAnimationFrame(loop)}
export const run=()=>{resize();requestAnimationFrame(loop)};
// ---- input
export function press(x,y){let b=null,d=1e8;for(const o of E.objs)if(o.tap&&o.a>.3){const h=o.hit(x,y);if(h<d){d=h;b=o}}if(b)b.tap(b);return b}
cv.addEventListener('pointerdown',e=>{snd.unlock();cv.setPointerCapture?.(e.pointerId);E.downAt=performance.now();E.held=press(e.clientX,e.clientY)});
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>{E.held=null});
cv.addEventListener('contextmenu',e=>e.preventDefault());
// ---- speech
export function say(id,hold=.12){E.lastSaid=id;snd.speak(id);cap.textContent=snd.caption(id);cap.className='on';const me=say.n=(say.n||0)+1;return wait(snd.secs(id)+hold).then(()=>{if(me===say.n)cap.className=''})}
// ---- layout: n items in a rectangle, as large as they fit
export function grid(n,x,y,w,h,max=1e9,gap=1){let best=null;for(let c=1;c<=n;c++){const r=Math.ceil(n/c),s=Math.min(w/c,h/r,max);if(!best||s>best.s+.5)best={c,r,s}}const{c,r,s}=best,out=[],cw=Math.min(w/c,s*1.15*gap),rh=Math.min(h/r,s*1.12*gap);for(let i=0;i<n;i++){const q=Math.floor(i/c),m=Math.min(c,n-q*c),k=i-q*c;out.push({x:x+w/2+(k-(m-1)/2)*cw,y:y+h/2+(q-(r-1)/2)*rh,s,row:q,rows:r})}return out}
