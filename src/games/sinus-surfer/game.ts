// @ts-nocheck -- ported from the single-file prototype; add types as this file gets touched.
// Sinus Surfer. Medical content lives in src/data/sinus-surfer/, not here.
import '../../shared';
import './style.css';
import { DRUG_GROUPS, DRUGS as DRUG_DATA } from '../../data/sinus-surfer/drugs';
import { PATIENTS } from '../../data/sinus-surfer/patients';
import { RHYTHM_CARDS, RHYTHM_ALIAS } from '../../data/sinus-surfer/rhythms';
{
/* ---------- Drug deck: every antiarrhythmic + rescue drug for Step 1 / Step 2 CK ---------- */
/* Drug deck lives in src/data/sinus-surfer/drugs.ts. These adapters keep the game's original shapes. */
const GROUPS=Object.fromEntries(Object.entries(DRUG_GROUPS).map(([k,g])=>[k,[g.title,g.color,g.short]]));
const PO=new Set(Object.entries(DRUG_DATA).filter(([,d])=>d.oral).map(([k])=>k));
const ICON={
 vial:'<svg viewBox="0 0 24 24"><rect x="8" y="2" width="8" height="4" rx="1" fill="currentColor"/><path d="M9 6h6v13a3 3 0 0 1-6 0z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9.8 12h4.4v7a2.2 2.2 0 0 1-4.4 0z" fill="currentColor" opacity=".55"/></svg>',
 pill:'<svg viewBox="0 0 24 24"><g transform="rotate(-40 12 12)"><rect x="3" y="8" width="18" height="8" rx="4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 8h5a4 4 0 0 1 0 8h-5z" fill="currentColor"/></g></svg>',
 syr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l4 4M19 5l-3 3"/><path d="M15 6l3 3-9 9H6v-3z" fill="currentColor" fill-opacity=".3"/><path d="M6 18l-3 3M10 11l2 2M12 9l2 2"/></svg>',
 zap:'<svg viewBox="0 0 24 24"><path d="M13 2L4 14h6l-1 8 9-12h-6z" fill="currentColor"/></svg>'};
const icon=id=>ICON[DRUGS[id][1]==='ZAP'?'zap':DRUGS[id][1]==='RX'?'syr':PO.has(id)?'pill':'vial'];
const DRUGS=Object.fromEntries(Object.entries(DRUG_DATA).map(([k,d])=>[k,[d.name,d.group,d.moa,d.notes]]));

/* ---------- Rhythm generators ---------- */
const TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a);
const N={p:1,rA:1,tA:.3};
const VT={rA:1.25,w:.04,sA:-.55,tA:-.45,tD:.23,tW:.07};
const fib=t=>.045*(Math.sin(TAU*5.7*t)+.8*Math.sin(TAU*7.3*t+1.3)+.6*Math.sin(TAU*9.1*t+2.1));
const saw=t=>.22*(.5-((t/.2)%1));
const R={
 nsr:{hr:'75',g:[()=>({rr:rnd(.78,.82),m:N})]},
 brady:{hr:'38',g:[()=>({rr:1.55,m:N})]},
 svt:{hr:'188',g:[()=>({rr:.32,m:{rA:1,tA:.22,tD:.19}})]},
 af:{hr:'~150 irr',base:fib,g:[()=>({rr:rnd(.3,.68),m:{rA:1,tA:.2}})]},
 afc:{hr:'~85 irr',base:fib,g:[()=>({rr:rnd(.55,.95),m:{rA:1,tA:.25}})]},
 flutter:{hr:'150',base:saw,g:[()=>({rr:.4,m:{rA:1,tA:0}})]},
 wpw:{hr:'~240 irr',base:fib,g:[()=>({rr:rnd(.2,.5),m:{rA:rnd(.75,1.15),w:rnd(.022,.042),delta:1,sA:-.3,tA:-.3,tD:.22}})]},
 vt:{hr:'170',g:[()=>({rr:.353,m:VT})]},
 bivt:{hr:'145',g:[i=>({rr:.41,m:{rA:i%2?-1.1:1.1,w:.028,sA:-.2,tA:i%2?.3:-.3,tD:.22}})]},
 torsades:{hr:'~230',cont:t=>(.25+.85*Math.abs(Math.sin(Math.PI*t/2.3)))*Math.sin(TAU*3.8*t)*(1+.2*Math.sin(TAU*7.6*t))},
 vf:{hr:'---',cont:t=>.33*(Math.sin(TAU*4.3*t)+.7*Math.sin(TAU*6.1*t+1)+.5*Math.sin(TAU*5.2*t+2.4))*(.6+.4*Math.sin(TAU*.37*t))+rnd(-.04,.04)},
 asys:{hr:'0',cont:t=>.03*Math.sin(TAU*.25*t)+rnd(-.01,.01)},
 chb:{hr:'33',g:[()=>({rr:.7,m:{p:1,pr:0,rA:0}}),()=>({rr:1.82,m:{rA:.95,w:.03,sA:-.3,tA:-.35,tD:.3,tW:.07}})]},
 hyperk:{hr:'76',g:[()=>({rr:.79,m:{p:1,pA:.05,rA:.9,w:.016,tA:.95,tW:.03,tD:.24}})]},
 tca:{hr:'125',g:[()=>({rr:.48,m:{p:1,rA:.9,w:.028,sA:-.45,tA:.25,tD:.28}})]},
 bb:{hr:'34',g:[()=>({rr:1.75,m:{p:1,pr:.29,rA:1,tA:.3}})]},
 lqt:{hr:'63',g:[()=>({rr:.95,m:{p:1,rA:1,tA:.3,tD:.47,tW:.07}})]},
 brugada:{hr:'70',lead:'V1',g:[()=>({rr:.86,m:{p:1,pA:.08,rA:.55,sA:0,st:.5,stD:.045,stW:.05,tA:-.32,tD:.25,tW:.06}})]},
 stach:{hr:'84',g:[()=>({rr:.71,m:N})]},
 mat:{hr:'~125 irr',g:[()=>({rr:rnd(.38,.62),m:{p:1,pA:rnd(-.1,.24),pr:rnd(.1,.22),rA:1,tA:.25}})]},
 lvh:{hr:'72',g:[()=>({rr:.83,m:{p:1,rA:1.6,sA:-.5,tA:-.28}})]}
};
/* ---------- Patients (src/data/sinus-surfer/patients.ts) ---------- */
const SC=PATIENTS.map(p=>({id:p.id,tier:p.tier,rh:p.rhythm,name:p.name,story:p.story,bp:p.bp,unst:p.unstable?1:0,ans:p.answer,dis:p.distractors,why:p.why,traps:p.traps}));

/* ---------- Elements & storage ---------- */
const $=id=>document.getElementById(id);
const cv=$('cv'),ctx=cv.getContext('2d');
const store={get(k,d){try{const v=localStorage.getItem('rr-'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('rr-'+k,JSON.stringify(v))}catch(e){}}};
let cart=new Set(store.get('cart',Object.keys(DRUGS)).filter(k=>DRUGS[k]));if(cart.size<7)cart=new Set(Object.keys(DRUGS));
let best=store.get('best',0),seen=new Set(store.get('seen',[])),mute=store.get('mute',false);
$('optNames').checked=store.get('names',true);

/* ---------- ECG engine ---------- */
const FS=250,PXS=140;           // samples per second, pixels per second
let simT=0,rhythm=R.nsr,gens=[],beats=[],buf=[],shocks=[],segFlag=0;
const g=(x,s)=>Math.exp(-(x*x)/(2*s*s));
function beatY(b,t){
 const d=t-b.t;if(d<-.35||d>.75)return 0;const m=b.m;let y=0;
 if(m.p)y+=(m.pA??.14)*g(d+(m.pr??.16),.022);
 if(m.rA){const w=m.w??.011;
  // Pre-excitation: no Q wave; a slow "delta" ramp blends into the R upstroke (slurred, not a separate bump).
  if(m.delta)y+=m.rA*(g(d,w)+.42*g(d+w*1.9,w*1.3))+(m.sA??-.22)*g(d-w*2.6,w*1.1);
  else y+=-.1*m.rA*g(d+w*2.2,w*.8)+m.rA*g(d,w)+(m.sA??-.22)*g(d-w*2.6,w*1.1);
  if(m.st)y+=m.st*g(d-(m.stD??.09),m.stW??.045);}
 if(m.tA)y+=m.tA*g(d-(m.tD??.26),m.tW??.05);
 return y;
}
function setRhythm(key){
 rhythm=R[key];
 beats=beats.filter(b=>b.t<simT+.2);
 const last=beats.length?beats[beats.length-1].t:simT;
 const start=Math.max(last+.3,simT+.25);
 gens=(rhythm.g||[]).map((f,k)=>({f,i:0,next:start+(k?.15:0)}));
}
function schedule(){
 for(const s of gens){while(s.next<simT+.9){const o=s.f(s.i++);beats.push({t:s.next,m:o.m,beep:o.m.rA>.3||o.m.rA<-.3});s.next+=o.rr;}}
 beats=beats.filter(b=>b.t>simT-1);
}
let lastBeep=0,hbT=0;
function beatHeart(){const h=$('heart');h.classList.add('beat');clearTimeout(hbT);hbT=setTimeout(()=>h.classList.remove('beat'),110);}
let parts=[],fxDt=0;
function burst(big){const H=cv.clientHeight,W=cv.clientWidth,y=buf.length?Math.round(H*.6)-buf[buf.length-1][0]*Math.min(PXS/25*20,H*.36):H/2;for(let k=0;k<(big?110:34);k++){const a=Math.random()*TAU,v=rnd(60,big?420:260);parts.push({x:W-8,y,vx:Math.cos(a)*v-80,vy:Math.sin(a)*v-60,life:rnd(.6,1.1),c:big?`hsl(${Math.random()*360|0},90%,50%)`:Math.random()<.6?'#c41e2c':Math.random()<.5?'#1f7a4a':'#1d1a18',s:rnd(3,big?9:6)});}}
function sample(t){
 let y=0;for(const b of beats)y+=beatY(b,t);
 if(rhythm.base)y+=rhythm.base(t);
 if(rhythm.cont)y+=rhythm.cont(t);
 for(const s of shocks){const d=t-s;if(d>=0&&d<.25)y+=2.4*Math.exp(-d*30)*(d<.012?1:-.6);}
 return y;
}
function advance(dt){
 const n=Math.round(dt*FS);
 schedule();
 for(let k=0;k<n;k++){simT+=1/FS;buf.push([sample(simT),segFlag]);
  for(const b of beats){if(b.done||b.t>simT)continue;b.done=1;if(b.beep)beatHeart();
   if(b.beep&&!mute&&state==='play'&&simT-lastBeep>.15){beep(phase==='case'&&cur&&cur.unst?88:phase==='case'?94:98);lastBeep=simT;}}}
 const max=Math.ceil(cv.clientWidth/PXS*FS)+10;
 if(buf.length>max+400)buf.splice(0,buf.length-max);
}
function resize(){const r=devicePixelRatio||1;cv.width=cv.clientWidth*r;cv.height=cv.clientHeight*r;ctx.setTransform(r,0,0,r,0,0);}
const ro=new ResizeObserver(resize);ro.observe(cv);
function draw(){
 const W=cv.clientWidth,H=cv.clientHeight,bx=PXS/25,mid=Math.round(H*.6),sc=Math.min(bx*20,H*.36);
 ctx.fillStyle='#fbf6ec';ctx.fillRect(0,0,W,H);
 const off=(simT*PXS)%(bx*5);
 const grid=(step,col,lw)=>{ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.beginPath();
  for(let x=-(off%step);x<W;x+=step){const X=Math.round(x)+.5;ctx.moveTo(X,0);ctx.lineTo(X,H);}
  for(let y=mid%step;y<H;y+=step){ctx.moveTo(0,Math.round(y)+.5);ctx.lineTo(W,Math.round(y)+.5);}ctx.stroke();};
 grid(bx,'#f2d2cb',1);grid(bx*5,'#e29a92',1.2);
 const n=buf.length,step=PXS/FS,x0=W-n*step;
 let i=0;while(i<n){const f=buf[i][1];let j=i;while(j<n&&buf[j][1]===f)j++;
  if(f){const x=x0+i*step,w=(j-i)*step;ctx.fillStyle=f===1?'rgba(196,30,44,.07)':'rgba(31,122,74,.05)';ctx.fillRect(x,0,w,H);ctx.fillStyle=f===1?'#c41e2c':'#1f7a4a';ctx.fillRect(x,0,w,4);}i=j;}
 const cx=10,clipX=cx+bx*10;ctx.save();ctx.beginPath();ctx.rect(clipX,0,W,H);ctx.clip();
 const path=()=>{ctx.beginPath();for(let k=0;k<n;k++){const x=x0+k*step,y=mid-buf[k][0]*sc;k?ctx.lineTo(x,y):ctx.moveTo(x,y);}};
 ctx.lineJoin='round';ctx.lineCap='round';if(!(celeb>0)){path();ctx.strokeStyle='rgba(29,26,24,.18)';ctx.lineWidth=3.4;ctx.stroke();}
 let surf=null;
 if(celeb>0){const t=performance.now(),pr=1-celeb/celebMax;let a,yAt;
  if(mega){a=Math.max(0,Math.min(1,(celebMax-celeb)/.45,celeb/.55));yAt=(q,x,ph)=>mid-buf[q][0]*sc*(1+.3*a)+(Math.sin(x*.028-t*.009+ph)*30+Math.sin(x*.071+t*.006+ph*2)*9)*a;}
  else{a=Math.min(1,celeb/.6);yAt=(q,x,ph)=>mid-buf[q][0]*sc+Math.sin(x*.035+t*.012+ph)*7*a;}
  let yS=null;
  if(mega){const win=30,ps=new Float64Array(n+1);for(let k=0;k<n;k++)ps[k+1]=ps[k]+buf[k][0];
   yS=(q,x)=>{const lo=Math.max(0,q-win),hi=Math.min(n,q+win+1);return mid-(ps[hi]-ps[lo])/(hi-lo)*sc*(1+.3*a)+(Math.sin(x*.028-t*.009)*30+Math.sin(x*.071+t*.006)*9)*a;};}
  const strands=mega?[[-14,1.6],[14,3.2]]:[[0,0]],seg=mega?4:6;
  for(const[dy,ph]of strands){ctx.lineWidth=mega&&dy===0?4.4:3.2;ctx.globalAlpha=dy?.6:1;
  for(let k=0;k<n-1;k+=seg){ctx.beginPath();for(let q=k;q<=Math.min(n-1,k+seg);q++){const x=x0+q*step,y=yAt(q,x,ph)+dy*a;q===k?ctx.moveTo(x,y):ctx.lineTo(x,y);}
   ctx.strokeStyle=`hsl(${((x0+k*step)*.8-t*(mega?.9:.45)+ph*60)%360+360},88%,46%)`;ctx.stroke();}}ctx.globalAlpha=1;
  if(mega){ctx.lineWidth=5;ctx.strokeStyle='#fffdf8';ctx.beginPath();for(let q=0;q<n;q+=3){const x=x0+q*step,y=yS(q,x);q?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();
   ctx.lineWidth=3.4;ctx.strokeStyle='#1e5bd8';ctx.beginPath();for(let q=0;q<n;q+=3){const x=x0+q*step,y=yS(q,x);q?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();
   surf=x=>{const q=Math.round((x-x0)/step);return q>=0&&q<n?yS(q,x):mid;};}}
 else{path();ctx.strokeStyle='#1d1a18';ctx.lineWidth=1.8;ctx.stroke();}
 ctx.restore();
 // calibration pulse (1 mV, 0.2 s)
 ctx.beginPath();ctx.moveTo(cx-6,mid);ctx.lineTo(cx+bx,mid);ctx.lineTo(cx+bx,mid-sc);ctx.lineTo(cx+bx*6,mid-sc);ctx.lineTo(cx+bx*6,mid);ctx.lineTo(cx+bx*8,mid);ctx.strokeStyle='#1d1a18';ctx.lineWidth=1.8;ctx.stroke();
 ctx.fillStyle='#c41e2c';ctx.font='600 13px Barlow, sans-serif';ctx.fillText(rhythm.lead||'II',cx+bx*2,mid+18);
 if(n){const y=mid-buf[n-1][0]*sc;ctx.fillStyle='rgba(196,30,44,.18)';ctx.beginPath();ctx.arc(W-3,y,8,0,TAU);ctx.fill();ctx.fillStyle='#c41e2c';ctx.beginPath();ctx.arc(W-3,y,3.2,0,TAU);ctx.fill();}
 for(const q of parts){q.life-=fxDt;q.x+=q.vx*fxDt;q.y+=q.vy*fxDt;q.vy+=380*fxDt;ctx.globalAlpha=Math.max(0,Math.min(1,q.life*1.5));ctx.fillStyle=q.c;ctx.fillRect(q.x-q.s/2,q.y-q.s/6,q.s,q.s/3);ctx.fillRect(q.x-q.s/6,q.y-q.s/2,q.s/3,q.s);}
 ctx.globalAlpha=1;parts=parts.filter(q=>q.life>0);
 if(rider.on){if(surf)updateRider(surf,W,H,clipX);else rider.on=false;}
 drawFloats();
}

/* ---------- Secret snowboarder (3-streak bonus) ---------- */
let rider={on:false},floats=[],style=0,holding=false,rideExt=0,chain=0,freeze=0;
// poses: joint coords relative to board centre (feet fixed on the board)
const J=['kL','kR','hip','ch','hd','eL','hL','eR','hR'];
const POSE={
 ride:  [[-5,-9],[5,-9],[0,-13],[1,-24],[2,-29.5],[-6,-20],[-12,-18],[7,-22],[13,-23]],
 crouch:[[-7,-6],[7,-6],[0,-8],[3,-17],[5,-22],[-3,-13],[-9,-9],[8,-13],[13,-10]],
 grab:  [[-8,-11],[7,-12],[0,-11],[-1,-21],[-1,-26.5],[-8,-26],[-13,-33],[6,-12],[3,-1]],
 float: [[-9,-9],[9,-10],[0,-14],[1,-25],[2,-30.5],[-9,-13],[-15,-1],[10,-28],[17,-27]]};
const clonePose=k=>POSE[k].map(p=>p.slice());
function startRider(){rideExt=0;chain=0;rider={trail:[],on:true,x:-24,y:0,vy:0,air:false,peak:0,spin:0,spinT:0,ang:0,mult:1,ramp:0,prevSy:null,hang:0,airT:0,landT:0,pose:clonePose('ride')};}
function riderTap(){const r=rider;if(!r.on)return;
 if(r.air){r.vy=Math.min(r.vy,0)-340;r.mult=Math.min(9,r.mult+1);r.spinT-=TAU;boing(r.mult);}
 else{r.air=true;r.vy=-480;r.peak=0;r.hang=0;r.airT=0;boing(1);}}
function updateRider(surf,W,H,minX){
 const r=rider,dt=fxDt;if(!dt)return;
 r.x+=(W+50)/(celebMax*.95)*dt;if(r.x>W+30){r.on=false;return;}
 const sx=Math.max(minX,r.x),sy=surf(sx)-3;if(r.prevSy==null)r.prevSy=sy;
 let target='ride',angT;
 if(r.air){
  const fl=holding&&r.hang<1.5;r.airT+=dt;if(fl)r.hang+=dt;
  r.vy+=(fl?380:1900)*dt;if(fl&&r.vy>70)r.vy=70;if(fl&&r.vy<0)r.vy*=Math.pow(.04,dt);r.y+=r.vy*dt;
  if(r.y<46){r.y=46;r.vy=Math.max(r.vy,0);}r.peak=Math.max(r.peak,sy-r.y);
  r.spin+=(r.spinT-r.spin)*Math.min(1,dt*9);
  target=fl?'float':r.airT>.06?'grab':'crouch';
  angT=(fl?-.15:Math.max(-.35,Math.min(.3,r.vy/1500)));
  if(r.y>=sy&&r.vy>0){r.air=false;r.y=sy;r.landT=.2;
   const big=r.peak>38||r.hang>.4;
   if(big){chain++;
    const pts=Math.round(r.peak/5)*r.mult+Math.round(r.hang*15);style+=pts;floats.push({x:Math.min(r.x,W-130),y:Math.max(56,Math.min(H-20,sy-40))-22*floats.length,txt:(r.mult>1?`BIG AIR ×${r.mult}`:'BIG AIR')+(r.hang>.4?' · HANG TIME':'')+(chain>1?` · CHAIN ×${chain}`:'')+` +${pts*Math.max(1,chain)}`,life:1.3});style+=pts*(Math.max(1,chain)-1);land(true,chain);}
   else{r.mult=1;chain=0;land(false);}
   r.spin=r.spinT=0;}}
 else{const vs=(sy-r.prevSy)/dt;r.y+=(sy-r.y)*Math.min(1,dt*30);
  if(vs<-300)r.ramp=Math.min(r.ramp,Math.max(-540,vs));else if(vs>80&&r.ramp<-250){r.air=true;r.vy=r.ramp*.85;r.peak=0;r.hang=0;r.airT=0;r.ramp=0;}else r.ramp*=.9;
  r.landT-=dt;target=r.landT>0||r.ramp<-250?'crouch':'ride';
  angT=Math.max(-.5,Math.min(.5,Math.atan2(surf(sx+9)-surf(sx-9),18)));}
 r.prevSy=sy;
 r.ang+=(angT-r.ang)*Math.min(1,dt*12);
 const k=Math.min(1,dt*16),tp=POSE[target];r.pose.forEach((p,i)=>{p[0]+=(tp[i][0]-p[0])*k;p[1]+=(tp[i][1]-p[1])*k;});
 if(r.air){r.trail.push([r.x,r.y-12]);if(r.trail.length>16)r.trail.shift();}else if(r.trail.length)r.trail.shift();
 r.trail.forEach(([tx,ty],i)=>{ctx.globalAlpha=i/r.trail.length*.7;ctx.fillStyle=`hsl(${(i*22+performance.now()*.5)%360},90%,55%)`;ctx.beginPath();ctx.arc(tx,ty,2+i/4,0,TAU);ctx.fill();});ctx.globalAlpha=1;
 drawRider(r.x,r.y,r.ang+r.spin,r.pose,r.air&&holding);
}
function drawRider(x,y,ang,P,glow){
 const [kL,kR,hip,ch,hd,eL,hL,eR,hR]=P;
 ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.lineCap='round';ctx.lineJoin='round';
 if(glow){ctx.fillStyle='rgba(255,215,64,.35)';ctx.beginPath();ctx.ellipse(0,-14,22,24,0,0,TAU);ctx.fill();}
 const board=()=>{ctx.beginPath();ctx.moveTo(-17,-3);ctx.quadraticCurveTo(-15,0,-10,0);ctx.lineTo(10,0);ctx.quadraticCurveTo(15,0,17,-3);};
 ctx.strokeStyle='#fffdf8';ctx.lineWidth=7.5;board();ctx.stroke();
 ctx.strokeStyle='#c41e2c';ctx.lineWidth=4.5;board();ctx.stroke();
 const limbs=()=>{ctx.beginPath();
  ctx.moveTo(-6,-2);ctx.lineTo(kL[0],kL[1]);ctx.lineTo(hip[0],hip[1]);
  ctx.moveTo(6,-2);ctx.lineTo(kR[0],kR[1]);ctx.lineTo(hip[0],hip[1]);
  ctx.lineTo(ch[0],ch[1]);
  ctx.moveTo(ch[0],ch[1]+2);ctx.lineTo(eL[0],eL[1]);ctx.lineTo(hL[0],hL[1]);
  ctx.moveTo(ch[0],ch[1]+2);ctx.lineTo(eR[0],eR[1]);ctx.lineTo(hR[0],hR[1]);};
 ctx.strokeStyle='#fffdf8';ctx.lineWidth=6;limbs();ctx.stroke();ctx.beginPath();ctx.arc(hd[0],hd[1],5.6,0,TAU);ctx.fillStyle='#fffdf8';ctx.fill();
 ctx.strokeStyle='#1d1a18';ctx.lineWidth=2.6;limbs();ctx.stroke();
 ctx.fillStyle='#1d1a18';ctx.beginPath();ctx.arc(hd[0],hd[1],4,0,TAU);ctx.fill();
 ctx.fillStyle='#1d1a18';for(const h of[hL,hR]){ctx.beginPath();ctx.arc(h[0],h[1],1.9,0,TAU);ctx.fill();}
 ctx.restore();
}
function drawFloats(){
 for(const f of floats){f.life-=fxDt;f.y-=34*fxDt;ctx.globalAlpha=Math.max(0,Math.min(1,f.life*2));ctx.font='800 20px "Barlow Condensed",sans-serif';ctx.lineWidth=4;ctx.strokeStyle='#fffdf8';ctx.strokeText(f.txt,f.x,f.y);ctx.fillStyle=`hsl(${(performance.now()*.4)%360},85%,45%)`;ctx.fillText(f.txt,f.x,f.y);}
 ctx.globalAlpha=1;floats=floats.filter(f=>f.life>0);
}

/* ---------- Sound (all synthesized with Web Audio) ---------- */
let ac=null,out=null,verb=null;
function audio(){
 if(ac)return ac;
 ac=new AudioContext();const comp=ac.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=4;
 out=ac.createGain();out.gain.value=.9;out.connect(comp).connect(ac.destination);
 const len=ac.sampleRate*1.6,ir=ac.createBuffer(2,len,ac.sampleRate);
 for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);}
 const cv=ac.createConvolver();cv.buffer=ir;verb=ac.createGain();verb.gain.value=.22;verb.connect(cv).connect(comp);
 return ac;
}
function tone(f,t0,dur,o={}){
 if(mute)return;try{audio();const t=ac.currentTime+t0,os=ac.createOscillator(),g=ac.createGain();
 os.type=o.type||'sine';os.frequency.setValueAtTime(f,t);if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,t+dur);
 const v=o.vol??.08,at=o.at??.004;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.setValueAtTime(v,t+Math.max(at,dur-(o.rel??.03)));g.gain.linearRampToValueAtTime(0,t+dur);
 os.connect(g);g.connect(out);if(o.wet)g.connect(verb);os.start(t);os.stop(t+dur+.02);}catch(e){}
}
function noise(t0,dur,o={}){
 if(mute)return;try{audio();const t=ac.currentTime+t0,n=ac.sampleRate*dur,bf=ac.createBuffer(1,n,ac.sampleRate),d=bf.getChannelData(0);
 for(let i=0;i<n;i++)d[i]=Math.random()*2-1;const src=ac.createBufferSource();src.buffer=bf;
 const fl=ac.createBiquadFilter();fl.type=o.type||'bandpass';fl.frequency.setValueAtTime(o.f||1000,t);if(o.to)fl.frequency.exponentialRampToValueAtTime(o.to,t+dur);fl.Q.value=o.q??1;
 const g=ac.createGain(),v=o.vol??.1;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 src.connect(fl).connect(g).connect(out);if(o.wet)g.connect(verb);src.start(t);}catch(e){}
}
// bedside pulse-ox beep: pitch drops as saturation drops
const beep=sat=>{const f=sat>=95?988:sat>=90?880:784;tone(f,0,.085,{vol:.07});tone(f*2,0,.05,{vol:.012});};
// IEC-style alarms: medium = 3 pulses, high = 3 + 2 fast pulses
function alarm(high){const f=high?880:660,n=high?[0,.11,.22,.5,.61]:[0,.2,.4];for(const t of n){tone(f,t,.09,{type:'triangle',vol:.06});tone(f*1.5,t,.09,{vol:.02});}}
const push=()=>{noise(0,.28,{f:400,to:2200,q:.8,vol:.18});tone(220,0,.18,{to:330,vol:.03});};
function defib(){tone(500,0,.55,{to:3400,vol:.035,at:.3,rel:.02});tone(3400,.55,.05,{vol:.04});noise(.6,.12,{type:'lowpass',f:1600,vol:.6});tone(90,.6,.35,{to:38,vol:.5,type:'sine'});noise(.6,.5,{type:'lowpass',f:300,vol:.15,wet:1});}
function success(streak){const ns=[1047,1319,1568].concat(streak>=3?[2093]:[]);ns.forEach((f,i)=>{tone(f,.05+i*.075,.32,{vol:.07,wet:1,rel:.25});tone(f/2,.05+i*.075,.2,{type:'triangle',vol:.025});});}
function flatline(){tone(988,0,1.3,{vol:.07,rel:.3});tone(70,0,.3,{to:45,vol:.25});}
const tick=()=>noise(0,.04,{type:'highpass',f:2500,vol:.08});
const startJingle=()=>{tone(660,0,.12,{type:'triangle',vol:.06});tone(990,.13,.2,{type:'triangle',vol:.06,wet:1});};
const megaSound=()=>{[1568,1760,2093,2349,2637,3136].forEach((f,i)=>tone(f,.35+i*.06,.25,{vol:.05,wet:1,type:'triangle'}));};
const whee=m=>{tone(330,0,.6,{to:m?1320:990,vol:.035,wet:1,at:.05,rel:.25});if(m)tone(495,.08,.6,{to:1980,vol:.025,wet:1,at:.05,rel:.25});};
const boing=m=>tone(300,0,.16,{to:700+m*120,vol:.05,type:'triangle'});
const land=(big,c=1)=>{noise(0,.08,{type:'lowpass',f:900,vol:.25});tone(70,0,.15,{to:40,vol:.2});if(big){const m=Math.pow(1.06,Math.min(12,c-1));[1319,1568,2093].forEach((f,i)=>tone(f*m,i*.05,.18,{vol:.045,wet:1}));}};
const ui=()=>tone(1400,0,.03,{vol:.025});

/* ---------- Game ---------- */
let celebMax=1.9,mega=false,tickAcc=0,state='menu',phase='gap',gapLeft=1.5,cur=null,opts=[],timeLeft=0,timeMax=1,score=0,lives=3,combo=0,misses=[],recent=[],locked=false,celeb=0,convertIn=0,zapNow=false,afterLeft=0,sheetPaused=false;
const unlocked=()=>score>=14?3:score>=5?2:1;
const playable=()=>SC.filter(s=>cart.has(s.ans));
function pick(){
 const tier=unlocked(),all=playable();
 let pool=all.filter(s=>s.tier<=tier);if(pool.length<3)pool=all;
 const fresh=pool.filter(s=>!recent.includes(s.id));if(fresh.length)pool=fresh;
 const w=pool.map(s=>s.tier===tier&&tier>1?2.2:1);
 let r=Math.random()*w.reduce((a,b)=>a+b,0),k=0;while((r-=w[k])>0)k++;
 const s=pool[k];recent.push(s.id);if(recent.length>Math.min(4,all.length-1))recent.shift();return s;
}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function renderDrugs(){
 $('drugs').innerHTML=[0,1,2].map(i=>{const id=opts[i];if(!id)return `<button class="drug" disabled><kbd>${i+1}</kbd><strong>—</strong><em>&nbsp;</em></button>`;
  const d=DRUGS[id],gp=GROUPS[d[1]];return `<button class="drug" style="--c:${gp[1]}" data-i="${i}" ${locked?'disabled':''}><kbd>${i+1}</kbd><span class="ic">${icon(id)}</span><strong>${d[0]}</strong><em>${gp[2]}</em></button>`;}).join('');
}
function hud(){
 $('score').textContent=score;$('lives').textContent='♥'.repeat(lives)+'♡'.repeat(3-lives);
 $('best').textContent='Best: '+best;
 $('combo').textContent=combo>=3?'×'+combo+' streak':'';
 const live=(phase==='case'||phase==='after')&&cur,r=live?R[cur.rh]:R.nsr;
 $('hr').textContent=r.hr;$('bp').textContent=live?cur.bp:'122/78';
 $('sp').textContent=phase==='case'&&cur&&cur.unst?'88':'98';
 $('vbp').classList.toggle('bad',!!(phase==='case'&&cur&&cur.unst));
 $('vhr').classList.toggle('bad',phase==='case');
}
function mood(c){}
function flash(c){const f=$('flash');f.className='';void f.offsetWidth;f.className=c;}
function startCase(){
 document.querySelector('.screen').classList.remove('mega');rider.on=false;
 cur=pick();phase='case';locked=false;segFlag=1;mood(cur.unst?'sick':'worry');
 opts=shuffle([cur.ans,...shuffle(cur.dis.slice()).slice(0,2)]);
 timeMax=timeLeft=Math.max(3.2,8.5-score*.17)*(cur.unst?.85:1);
 setRhythm(cur.rh);
 $('ctx').textContent=cur.story;$('ctx').classList.toggle('unst',!!cur.unst);
 $('tag').textContent=$('optNames').checked?cur.name:'Identify the rhythm';
 renderDrugs();hud();alarm(!!cur.unst);tickAcc=0;
}
function toGap(fast){if(state==='play')mood('ok');phase='gap';cur=null;opts=[];gapLeft=fast?.75:rnd(1.3,1.9);segFlag=0;setRhythm('nsr');$('ctx').textContent=fast?'Converted! Next patient incoming…':'The team stabilized them. Next patient incoming…';$('ctx').classList.remove('unst');$('tag').textContent='';renderDrugs();hud();}
const dn=id=>`<button class="dn" data-drug="${id}">${DRUGS[id][0]}</button>`;
// Tappable rhythm name: opens the rhythm card for that patient's strip.
const rn=(s,txt)=>`<button class="rn" data-rh="${s.rh}">${txt??s.name}</button>`;
function addLog(cls,html){const l=$('log');l.querySelector('.empty')?.remove();const li=document.createElement('li');li.className=cls;li.innerHTML=html;l.prepend(li);while(l.children.length>60)l.lastChild.remove();l.scrollTop=0;}
function answer(i){
 if(state!=='play'||phase!=='case'||locked)return;
 const id=opts[i];if(!id)return;locked=true;
 const btns=[...document.querySelectorAll('.drug')];
 if(id===cur.ans){
  btns[i].classList.add('right');score++;combo++;seen.add(id);store.set('seen',[...seen]);
  zapNow=DRUGS[id][1]==='ZAP';if(zapNow)defib();else push();
  phase='saved';convertIn=zapNow?.62:.2;afterLeft=(zapNow?1.25:.85)+(combo%3===0?1.3:0);
  addLog('save',`✓ ${dn(id)} fixed ${rn(cur)}.${combo>=3?` ${combo} in a row!`:''}`);
 }else{
  btns[i].classList.add('wrong');btns[opts.indexOf(cur.ans)].classList.add('right');fail(id);
 }
 btns.forEach(b=>b.disabled=true);hud();
}
function doConvert(){segFlag=2;setRhythm('nsr');success(combo);mood('happy');flash('g');burst();mega=combo>0&&combo%3===0;celeb=celebMax=mega?2.8:1.9;if(mega){whee(true);startRider();}if(mega){burst(true);megaSound();const sc=document.querySelector('.screen');sc.classList.remove('mega');void sc.offsetWidth;sc.classList.add('mega');$('combo').textContent=combo+' in a row!';$('combo').classList.add('big');}
 if(cur)$('tag').textContent=cur.name+' → converted';}
function fail(chosen){
 lives--;combo=0;flatline();mood('crit');flash('r');$('mon').classList.remove('shake');void $('mon').offsetWidth;$('mon').classList.add('shake');
 misses.push({s:cur,chosen});
 const why=chosen?(cur.traps[chosen]||'Not the right tool here.'):'';
 addLog('miss',chosen?`✗ ${dn(chosen)} doesn't work for ${rn(cur)}. ${why} Use ${dn(cur.ans)}.`:`✗ Too slow on ${rn(cur)}. It needed ${dn(cur.ans)}.`);
 $('tag').textContent=cur.name;phase='after';afterLeft=lives>0?1.3:1.6;
}
function gameOver(){
 state='over';const nb=score>best;if(nb){best=score;store.set('best',best);snap();}
 const uniq=[...new Map(misses.map(m=>[m.s.id,m])).values()];
 $('ovOver').innerHTML=`<h2>Shift over: ${score} save${score===1?'':'s'}${nb?' · new best':''}</h2>
  <p>Best: ${best}.${style?` Style points from big air: ${style}.`:''} Review what got away, then go again.</p>
  ${uniq.map(m=>{const c=DRUGS[m.s.ans],cg=GROUPS[c[1]];return `<div class="card" style="--c:${cg[1]}"><b>${rn(m.s)}</b><em>→ ${c[0]}</em><p>${m.s.why}</p>${m.chosen&&m.s.traps[m.chosen]?`<p class="miss">You picked ${DRUGS[m.chosen][0]}: ${m.s.traps[m.chosen]}</p>`:m.chosen?'':'<p class="miss">Ran out of time.</p>'}</div>`}).join('')}
  <div class="row"><button class="btn go" id="bAgain">New shift, same drugs (Space)</button><button class="btn" id="bPick2">Change drugs</button><button class="btn" id="bDeck3">Drug deck</button></div>`;
 $('ovOver').classList.add('on');hud();
}
function renderPick(){
 const by={};for(const[id,d]of Object.entries(DRUGS))(by[d[1]]=by[d[1]]||[]).push(id);
 const cnt={};for(const s of SC)cnt[s.ans]=(cnt[s.ans]||0)+1;
 $('pGrid').innerHTML=Object.keys(GROUPS).map(k=>{const ids=by[k]||[],allOn=ids.every(i=>cart.has(i));return `<div class="grp" style="--c:${GROUPS[k][1]}"><h3>${GROUPS[k][0]}<button data-g="${k}">${allOn?'Clear group':'Add group'}</button></h3><div class="chipset">${ids.map(id=>`<button class="chip" style="--c:${GROUPS[k][1]}" data-d="${id}" aria-pressed="${cart.has(id)}"><i>${icon(id)}</i>${DRUGS[id][0]}<small>${cnt[id]||0}</small></button>`).join('')}</div></div>`;}).join('');
 const n=cart.size,p=playable().length,all=n===Object.keys(DRUGS).length;
 $('pCount').textContent=n<7?`${n} picked. Pick at least 7.`:`${n} picked · ${p} patient types`;$('pCount').classList.toggle('low',n<7);
 $('pAll').setAttribute('aria-pressed',all);$('bGo').disabled=n<7;
}
function showPick(){['ovMenu','ovOver'].forEach(o=>$(o).classList.remove('on'));state='pick';renderPick();$('ovPick').classList.add('on');$('ovPick').scrollTop=0;}
function saveCart(){store.set('cart',[...cart]);snap();renderPick();}
$('pGrid').addEventListener('click',e=>{const c=e.target.closest('[data-d]'),gb=e.target.closest('[data-g]');
 if(c){ui();const id=c.dataset.d;cart.has(id)?cart.delete(id):cart.add(id);saveCart();}
 else if(gb){const ids=Object.keys(DRUGS).filter(i=>DRUGS[i][1]===gb.dataset.g),on=ids.every(i=>cart.has(i));ids.forEach(i=>on?cart.delete(i):cart.add(i));saveCart();}});
$('pAll').addEventListener('click',()=>{cart=new Set(Object.keys(DRUGS));saveCart();});
$('pNone').addEventListener('click',()=>{cart=new Set();saveCart();});
$('pBack').addEventListener('click',()=>{$('ovPick').classList.remove('on');$('ovMenu').classList.add('on');state='menu';});
$('bGo').addEventListener('click',()=>{if(cart.size>=7)start();});
function start(){
 if(cart.size<7)return showPick();
 ['ovMenu','ovOver','ovDeck','ovPause','ovPick'].forEach(o=>$(o).classList.remove('on'));$('log').innerHTML='<li class="empty">New shift. Saves and misses land here.</li>';celeb=0;convertIn=0;style=0;rider={on:false};floats=[];
 store.set('names',$('optNames').checked);snap();
 score=0;lives=3;combo=0;misses=[];recent=[];state='play';toGap();gapLeft=1.2;
 try{audio();ac.resume();}catch(e){}startJingle();
}
function openDrug(id){
 const d=DRUGS[id],gp=GROUPS[d[1]];if(!d)return;
 const uses=[...new Set(SC.filter(s=>s.ans===id).map(s=>s.name))];
 const avoid=[...new Map(SC.filter(s=>s.dis.includes(id)&&s.traps[id]).map(s=>[s.name,s.traps[id]])).entries()];
 $('shBody').innerHTML=`<h2 id="shT"><i>${icon(id)}</i>${d[0]}</h2><div class="cls">${gp[0]}</div>
  <h4>How it works</h4><p>${d[2]}</p>
  <h4>Watch for</h4><p>${d[3]}</p>
  ${uses.length?`<h4>Use it for</h4><ul>${uses.map(u=>`<li>${u}</li>`).join('')}</ul>`:''}
  ${avoid.length?`<h4>Wrong choice for</h4><ul>${avoid.map(([n,t])=>`<li><b>${n}:</b> ${t}</li>`).join('')}</ul>`:''}
  ${seen.has(id)?'<p class="note">✓ You have used this one correctly.</p>':''}`;
 $('sheet').querySelector('.sc').style.setProperty('--c',gp[1]);
 if(state==='play'){state='paused';sheetPaused=true;}
 $('sheet').hidden=false;$('shClose').focus({preventScroll:true});
}
/* ---------- Rhythm cards (content in src/data/sinus-surfer/rhythms.ts) ---------- */
function drawRhythmStrip(c,key){
 const r=R[key];if(!r)return;
 const W=c.clientWidth||600,H=c.clientHeight||140,dpr=Math.min(2,devicePixelRatio||1);
 c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);
 const DUR=Math.max(3,Math.min(6,W/115)),pxs=W/DUR,bx=pxs/25,mid=H*.6,sc=H*.3;
 x.fillStyle='#fbf6ec';x.fillRect(0,0,W,H);
 const grid=(st,col)=>{x.strokeStyle=col;x.lineWidth=1;x.beginPath();for(let i=0;i<W;i+=st){x.moveTo(Math.round(i)+.5,0);x.lineTo(Math.round(i)+.5,H);}for(let i=mid%st;i<H;i+=st){x.moveTo(0,Math.round(i)+.5);x.lineTo(W,Math.round(i)+.5);}x.stroke();};
 grid(bx,'#f2d2cb');grid(bx*5,'#e29a92');
 const bs=[];(r.g||[]).forEach((f,j)=>{let t=.3+(j?.15:0),i=0;while(t<DUR+.8){const o=f(i++);bs.push({t,m:o.m});t+=o.rr;}});
 x.strokeStyle='#1d1a18';x.lineWidth=1.8;x.lineJoin='round';x.beginPath();
 for(let px=0;px<=W;px+=1){const t=px/pxs;let y=0;for(const b of bs)y+=beatY(b,t);if(r.base)y+=r.base(t);if(r.cont)y+=r.cont(t);
  const Y=Math.max(2,Math.min(H-2,mid-y*sc));px?x.lineTo(px,Y):x.moveTo(px,Y);}
 x.stroke();
 x.fillStyle='#c41e2c';x.font='600 13px Barlow, sans-serif';x.fillText(r.lead||'II',8,18);
}
function openRhythm(key){
 const ck=RHYTHM_ALIAS[key]||key,c=RHYTHM_CARDS[ck];if(!c)return;
 const list=(h,a)=>a?.length?`<h4>${h}</h4><ul>${a.map(t=>`<li>${t}</li>`).join('')}</ul>`:'';
 const pts=[...new Map(SC.filter(s=>(RHYTHM_ALIAS[s.rh]||s.rh)===ck).map(s=>[s.id,s])).values()];
 $('shBody').innerHTML=`<h2 id="shT">${c.title}</h2><div class="cls">${c.tagline}</div>
  <canvas class="rstrip" role="img" aria-label="${c.title} strip"></canvas>
  ${list('On the strip',c.ecg)}${list('Causes and links',c.causes)}${list('Step 1',c.step1)}${list('Step 2 CK',c.step2)}
  ${pts.length?`<h4>In the game</h4><ul>${pts.map(s=>`<li>${s.name}: ${dn(s.ans)}</li>`).join('')}</ul>`:''}
  ${c.flag?`<p class="flagp">Check: ${c.flag}</p>`:''}`;
 $('sheet').querySelector('.sc').style.setProperty('--c','#1d1a18');
 if(state==='play'){state='paused';sheetPaused=true;}
 $('sheet').hidden=false;$('sheet').querySelector('.sc').scrollTop=0;
 drawRhythmStrip($('shBody').querySelector('.rstrip'),key);
 $('shClose').focus({preventScroll:true});
}
document.addEventListener('click',e=>{const b=e.target.closest('.rn');if(b){e.preventDefault();e.stopPropagation();ui();openRhythm(b.dataset.rh);}},true);
function closeDrug(){$('sheet').hidden=true;if(sheetPaused&&state==='paused'&&!$('ovPause').classList.contains('on'))state='play';sheetPaused=false;}
document.addEventListener('click',e=>{const b=e.target.closest('.dn');if(b){e.preventDefault();openDrug(b.dataset.drug);}});
$('sheetBg').addEventListener('click',closeDrug);$('shClose').addEventListener('click',closeDrug);
function showDeck(){
 const by={};for(const[id,d]of Object.entries(DRUGS))(by[d[1]]=by[d[1]]||[]).push([id,d]);
 $('ovDeck').innerHTML=`<h2>Drug deck · ${Object.keys(DRUGS).length} cards</h2><p>Every antiarrhythmic and rescue drug in the game, by Vaughan Williams class. Tap a name for the full card. A check means you have used it correctly.</p>
 <div class="deck">${Object.keys(GROUPS).map(k=>`<h3>${GROUPS[k][0]}</h3>`+(by[k]||[]).map(([id,d])=>`<div class="card dcard" style="--c:${GROUPS[k][1]}"><b>${dn(id)}</b>${cart.has(id)?'':'<span class="seen" style="color:var(--dim)">not on cart</span>'}${seen.has(id)?'<span class="seen">✓ used</span>':''}<p>${d[2]}</p><p style="color:var(--dim)">${d[3]}</p></div>`).join('')).join('')}
 <h3>ECG rhythms · ${Object.keys(RHYTHM_CARDS).length} cards</h3>${Object.entries(RHYTHM_CARDS).map(([k,c])=>`<div class="card dcard" style="--c:#1d1a18"><b>${rn({rh:k},c.title)}</b><p>${c.tagline}</p></div>`).join('')}</div>
 <div class="row"><button class="btn go" id="bDeckClose">Back (Esc)</button></div>`;
 $('ovDeck').dataset.prev=state;if(state==='play')state='paused';
 $('ovDeck').classList.add('on');$('bDeckClose').focus();
}
function closeDeck(){$('ovDeck').classList.remove('on');if($('ovDeck').dataset.prev==='play')state='play';}
function pause(){if(!$('sheet').hidden)return;if(state==='play'){state='paused';$('ovPause').classList.add('on');}else if(state==='paused'&&$('ovPause').classList.contains('on')){state='play';$('ovPause').classList.remove('on');}}
document.querySelector('.screen').addEventListener('pointerdown',e=>{holding=true;if(rider.on&&state==='play'){e.preventDefault();window.__rt=Date.now();riderTap();}});
document.querySelector('.screen').addEventListener('click',e=>{if(e.target.id==='bQuit'||rider.on||Date.now()-(window.__rt||0)<350)return;if(state==='play'||state==='paused')pause();});

/* ---------- Loop ---------- */
let last=performance.now();
function loop(now){
 const dt=Math.min(.05,(now-last)/1000);last=now;fxDt=dt;
 if(state==='play'||state==='menu'||state==='over'||state==='pick'){if(freeze>0){freeze-=dt;fxDt=0;}else{advance(dt*(celeb>0?2.6:1));if(celeb>0){celeb-=dt;if(celeb<=0){document.querySelector('.screen').classList.remove('mega');$('combo').classList.remove('big');}}}}
 if(state==='play'){
  if(convertIn>0){convertIn-=dt;if(convertIn<=0){if(zapNow)shocks.push(simT+.01);doConvert();}}
  if(phase==='saved'||phase==='after'){afterLeft-=dt;if(afterLeft<=0){if(lives<=0)gameOver();else toGap(phase==='saved');}}
  else if(phase==='gap'){gapLeft-=dt;if(gapLeft<=0)startCase();}
  else if(!locked){timeLeft-=dt;if(timeLeft/timeMax<.3){tickAcc-=dt;if(tickAcc<=0){tick();tickAcc=.4;}}if(timeLeft<=0){locked=true;timeLeft=0;document.querySelectorAll('.drug').forEach(b=>b.disabled=true);const k=opts.indexOf(cur.ans);document.querySelectorAll('.drug')[k]?.classList.add('right');fail(null);hud();}}
  else if(phase==='case'){}
 }
 const f=phase==='after'?0:phase==='case'&&cur?Math.max(0,timeLeft/timeMax):1;
 $('timer').style.transform=`scaleX(${f})`;$('timer').style.background=f<.3?'var(--red)':'var(--ink)';
 draw();requestAnimationFrame(loop);
}

/* ---------- Input ---------- */
$('drugs').addEventListener('click',e=>{const b=e.target.closest('.drug');if(b&&b.dataset.i)answer(+b.dataset.i);});
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'&&e.key!==' ')return;
 const k=e.key;
 if(['1','2','3'].includes(k)){answer(+k-1);e.preventDefault();return;}
 if(k===' '&&state==='play'){e.preventDefault();if(!e.repeat){holding=true;if(rider.on)riderTap();}return;}
 if(k===' '||k==='Enter'){
  if($('ovDeck').classList.contains('on')||!$('sheet').hidden)return;
  if(state==='pick'&&e.target.tagName==='BUTTON'&&e.target.id!=='bGo')return;
  e.preventDefault();
  if(state==='menu')showPick();else if(state==='pick'){if(cart.size>=7)start();}else if(state==='over')start();else if(state==='play'||state==='paused')pause();
  return;}
 if(k==='p'||k==='P'){pause();return;}
 if(k==='Escape'){if(!$('sheet').hidden)closeDrug();else if($('ovDeck').classList.contains('on'))closeDeck();else pause();return;}
 if(k==='m'||k==='M')toggleMute();
});
function toggleMute(){mute=!mute;store.set('mute',mute);$('bMute').textContent='Sound: '+(mute?'off':'on');snap();}
$('bMute').textContent='Sound: '+(mute?'off':'on');
$('bMute').addEventListener('click',toggleMute);
$('bStart').addEventListener('click',showPick);
$('bPause').addEventListener('click',pause);
$('bQuit').addEventListener('click',e=>{e.stopPropagation();$('ovPause').classList.remove('on');gameOver();});
$('bDeck').addEventListener('click',showDeck);
$('bDeck2').addEventListener('click',showDeck);
$('mon').addEventListener('click',e=>{const id=e.target.id;
 if(id==='bAgain')start();else if(id==='bDeck3')showDeck();else if(id==='bPick2')showPick();else if(id==='bDeckClose')closeDeck();});
$('optNames').addEventListener('change',()=>{store.set('names',$('optNames').checked);snap();});

for(const ev of['pointerup','pointercancel'])addEventListener(ev,()=>{holding=false;});
document.addEventListener('keyup',e=>{if(e.key===' ')holding=false;});
addEventListener('blur',()=>{holding=false;});
document.querySelector('.screen').addEventListener('pointerleave',()=>{holding=false;});
document.querySelector('.screen').addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- Keep settings across page updates ---------- */
function snap(){}
function boot(d){d=d||{};if(d.best>best)best=d.best;if(typeof d.mute==='boolean'){mute=d.mute;$('bMute').textContent='Sound: '+(mute?'off':'on');}if(typeof d.names==='boolean')$('optNames').checked=d.names;if(Array.isArray(d.cart)&&d.cart.filter(k=>DRUGS[k]).length>=7)cart=new Set(d.cart.filter(k=>DRUGS[k]));
 snap();resize();setRhythm('nsr');renderDrugs();hud();requestAnimationFrame(t=>{last=t;loop(t);});}
boot({});
}
