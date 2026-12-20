// @ts-nocheck -- ported from the single-file prototype; add types as this file gets touched.
// Spark Runner. Medical content lives in src/data/spark-runner/, not here.
import '../../shared';
import './style.css';
import { CARDS as CARD_DATA } from '../../data/spark-runner/cards';
import { QUESTION_TYPES, ANSWER_POOLS, ANSWER_CARD, SCENARIOS } from '../../data/spark-runner/scenarios';
{
const $=id=>document.getElementById(id);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const G=(t,c,s)=>Math.exp(-((t-c)*(t-c))/(2*s*s));
const rnd=(a,b)=>a+Math.random()*(b-a);
const pickOne=a=>a[Math.floor(Math.random()*a.length)];
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const store={get(k,d){try{const v=localStorage.getItem('sr-'+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem('sr-'+k,JSON.stringify(v));}catch(e){}}};

/* ---------- Content (src/data/spark-runner/). Adapters keep the game's original shapes. ---------- */
const clean=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined));
const CARDS=Object.fromEntries(Object.entries(CARD_DATA).map(([k,c])=>[k,clean({t:c.title,g:c.group,c:c.color,sum:c.summary,li:c.points,flag:c.flag})]));
const TYPES=Object.fromEntries(Object.entries(QUESTION_TYPES).map(([k,t])=>[k,[t.label,t.color]]));
const POOL=ANSWER_POOLS,ANSCARD=ANSWER_CARD;
const SC=SCENARIOS.map(s=>clean({id:s.id,tier:s.tier,gen:s.rhythm,vars:s.variants,mark:s.mark,story:s.story,qs:s.questions.map(q=>clean({t:q.type,s:q.setup,q:q.question,a:q.answer,d:q.distractors,w:q.why,v:q.onlyVariant}))}));

/* ---------- Heart geometry (400 × 300 design box) ---------- */
function bez(p0,p1,p2,p3,n=18){const o=[];for(let i=0;i<=n;i++){const u=i/n,v=1-u;o.push([v*v*v*p0[0]+3*v*v*u*p1[0]+3*v*u*u*p2[0]+u*u*u*p3[0],v*v*v*p0[1]+3*v*v*u*p1[1]+3*v*u*u*p2[1]+u*u*u*p3[1]]);}return o;}
function mk(pts){const len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return{pts,len,L:len[len.length-1]||1};}
function at(p,f){f=clamp(f,0,1);const d=f*p.L;let i=1;while(i<p.len.length-1&&p.len[i]<d)i++;const a=p.pts[i-1],b=p.pts[i],seg=(p.len[i]-p.len[i-1])||1,u=(d-p.len[i-1])/seg;return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,Math.atan2(b[1]-a[1],b[0]-a[0])];}
const PT={sa:[122,58],avn:[192,128],pac:[276,74],junc:[196,138],pvc:[292,200],vesc:[200,252],kentTop:[294,116],kentBot:[300,154]};
const ell=(cx,cy,rx,ry,n=40,st=0)=>{const o=[];for(let i=0;i<=n;i++){const a=st-i/n*Math.PI*2;o.push([cx+rx*Math.cos(a),cy+ry*Math.sin(a)]);}return o;};
const P={
 intern:mk(bez([122,58],[150,78],[176,104],[192,128])),
 bach:mk(bez([122,58],[170,46],[228,56],[274,80])),
 node:mk([[192,128],[197,140]]),
 his:mk([[197,140],[200,157]]),
 rbb:mk(bez([200,157],[194,190],[190,228],[172,258])),
 lbbA:mk(bez([200,157],[214,180],[236,206],[256,236])),
 lbbP:mk(bez([200,157],[208,190],[214,226],[226,258])),
 pkR:mk(bez([172,258],[132,244],[104,206],[100,160])),
 pkR2:mk(bez([172,258],[182,272],[196,282],[205,287])),
 pkL:mk(bez([256,236],[290,222],[308,196],[312,160])),
 pkL2:mk(bez([226,258],[240,276],[262,270],[288,248])),
 kent:mk(bez([122,58],[200,48],[282,76],[294,116]).concat([[300,154]])),
 kentLV:mk(bez([300,154],[302,190],[288,224],[262,250])),
 pacTo:mk(bez([276,74],[252,92],[216,112],[192,128])),
 toRV:mk(bez([214,200],[190,216],[150,226],[112,200])),
 toLV:mk(bez([186,200],[214,214],[262,226],[300,196])),
 pvcA:mk(bez([292,200],[262,240],[222,266],[205,286])),
 pvcB:mk(bez([292,200],[240,196],[170,214],[110,188])),
 vA:mk(bez([200,252],[240,240],[290,214],[308,170])),
 vB:mk(bez([200,252],[160,240],[112,214],[100,168])),
 flut:mk(ell(150,114,30,13,40,Math.PI/2))
};
const R2={};
function regions(){
 const p=s=>new Path2D(s);
 R2.RA=p('M140 53a58 42 0 1 0 0.01 0Z');R2.LA=p('M262 52a54 38 0 1 0 0.01 0Z');
 R2.A=new Path2D();R2.A.addPath(R2.RA);R2.A.addPath(R2.LA);
 R2.V=p('M86 140 L320 138 C322 205 270 255 205 292 C140 255 84 200 86 140Z');
 R2.RV=p('M86 140 L200 139 L205 292 C140 255 84 200 86 140Z');
 R2.LV=p('M200 139 L320 138 C322 205 270 255 205 292Z');
}

/* ---------- Beats: build events for map + ECG ---------- */
const QW={n:.09,junc:.09,rbbb:.14,lbbb:.15,wpw:.12,pvc:.16,vesc:.16};
function mkBeat(a,pr,vt,o={}){return Object.assign({a,aType:'sinus',cond:'ok',v:a==null?null:a+pr,vType:vt,qw:QW[vt]},o);}
function buildEv(b){
 const S=[],W=[],Z=[],O=[];const sp=(path,s,e,o={})=>S.push(Object.assign({path,s,e,f0:0,f1:1},o));
 const A=b.a,V=b.v;
 if(A!=null){
  const pac=b.aType==='pac',o=pac?PT.pac:PT.sa;
  O.push({x:o[0],y:o[1],t:A,c:pac?'#7a3fb0':'#f2b01e'});
  W.push({reg:'A',s:A,e:A+.09,o,R:200,fs:A+.13,fe:A+.32});
  sp(pac?P.pacTo:P.intern,A,A+.035,{main:1});
  if(!pac)sp(P.bach,A,A+.045);
  Z.push({z:pac?'pac':'atria',s:A-.02,e:A+.035});
  const nin=A+.035;
  if(b.cond==='avblock'||b.cond==='dissoc'||b.cond==='refrac'){
   const d=b.cond==='refrac'?.03:.13;
   sp(P.node,nin,nin+d,{crawl:1,f1:.55,fiz:1,main:1});
   Z.push({z:'avnode',s:nin,e:nin+d*.7});Z.push({z:b.cond==='refrac'?'refrac':'blocked',s:nin+d*.7,e:nin+d+.2});
  }else if(b.cond==='hisblock'){
   sp(P.node,nin,nin+.09,{crawl:1,main:1});sp(P.his,nin+.09,nin+.1,{f1:.45,fiz:1,main:1});
   Z.push({z:'avnode',s:nin,e:nin+.09});Z.push({z:'blocked',s:nin+.09,e:nin+.3});
  }else if(V!=null){
   const vn=b.vType==='wpw'?b.vn:V;
   sp(P.node,nin,vn-.035,{crawl:1,main:1});Z.push({z:'avnode',s:nin,e:vn-.035});
   if(b.vType==='wpw'){sp(P.kent,A,V,{kent:1});Z.push({z:'kent',s:A+.04,e:V+.05});}
  }
 }else if(V!=null&&(b.aType==='flut'||b.aType==='af')){
  sp(P.node,V-.11,V-.035,{crawl:1,main:1});Z.push({z:'avnode',s:V-.11,e:V-.035});
 }
 if(V!=null){
  const vt=b.vType;
  if(vt==='pvc'||vt==='vesc'){
   const o=vt==='pvc'?PT.pvc:PT.vesc;
   O.push({x:o[0],y:o[1],t:V,c:'#c41e2c',big:1});
   if(vt==='pvc'){sp(P.pvcA,V,V+.14,{slow:1,main:1});sp(P.pvcB,V,V+.15,{slow:1});}
   else{sp(P.vA,V,V+.14,{slow:1,main:1});sp(P.vB,V,V+.14,{slow:1});}
   W.push({reg:'V',s:V,e:V+.16,o,R:240,fs:V+.26,fe:V+.48});
   Z.push({z:vt==='pvc'?'ectv':'vesc',s:V-.02,e:V+.16});
   Z.push({z:'repol',s:V+.24,e:V+.46});
  }else{
   const vn=vt==='wpw'?b.vn:V;
   if(vt==='junc'){O.push({x:PT.junc[0],y:PT.junc[1],t:vn-.045,c:'#2f6fb3',big:1});sp(P.node,vn-.045,vn-.035,{f0:.6,main:1});Z.push({z:'junction',s:vn-.07,e:vn-.035});}
   sp(P.his,vn-.035,vn-.025,{main:1});Z.push({z:'his',s:vn-.035,e:vn-.025});
   const rb=vt!=='rbbb',lb=vt!=='lbbb';
   sp(P.rbb,vn-.025,vn-.01,{f1:rb?1:.42,fiz:!rb,main:!rb});
   sp(P.lbbA,vn-.025,vn-.01,{f1:lb?1:.14,fiz:!lb,main:rb});sp(P.lbbP,vn-.025,vn-.01,{f1:lb?1:.12});
   Z.push({z:'bundles',s:vn-.025,e:vn-.01});
   if(rb){sp(P.pkR,vn-.01,vn+.008);sp(P.pkR2,vn-.01,vn+.006);}
   if(lb){sp(P.pkL,vn-.01,vn+.008,{main:1});sp(P.pkL2,vn-.01,vn+.006);}
   Z.push({z:'purk',s:vn-.01,e:vn+.008});
   if(vt==='rbbb'){W.push({reg:'LV',s:V,e:V+.07,o:[226,205],R:150,fs:V+.24,fe:V+.46});sp(P.toRV,V+.02,V+.13,{slow:1,main:1});W.push({reg:'RV',s:V+.04,e:V+.14,o:[205,215],R:140,fs:V+.26,fe:V+.48});Z.push({z:'muscle',s:V+.012,e:V+.13});}
   else if(vt==='lbbb'){W.push({reg:'RV',s:V,e:V+.07,o:[176,215],R:140,fs:V+.24,fe:V+.46});sp(P.toLV,V+.02,V+.14,{slow:1,main:1});W.push({reg:'LV',s:V+.04,e:V+.15,o:[200,205],R:150,fs:V+.26,fe:V+.48});Z.push({z:'muscle',s:V+.012,e:V+.14});}
   else if(vt==='wpw'){sp(P.kentLV,V,V+.06,{slow:1});W.push({reg:'LV',s:V,e:V+.09,o:PT.kentBot,R:110,fs:V+.22,fe:V+.44});W.push({reg:'V',s:vn,e:vn+.07,o:[205,250],R:230,fs:V+.22,fe:V+.44});Z.push({z:'vent',s:vn+.008,e:vn+.06});}
   else{W.push({reg:'V',s:V,e:V+.08,o:[205,250],R:230,fs:V+.2,fe:V+.42});Z.push({z:'vent',s:V+.008,e:V+.08});}
   Z.push({z:'repol',s:V+.2,e:V+.42});
  }
 }
 b.ev={S,W,Z,O};b.k=A!=null?A:(V-.12);
 return b;
}

/* ---------- Rhythm generators ---------- */
function gen(kind,t0,va){
 const B=[],end=t0+70;let t=t0;const j=x=>x*(1+(Math.random()-.5)*.04);
 const sinus=(rate,pr,vt,o)=>{const rr=60/rate;while(t<end){const b=mkBeat(t,pr,vt);if(vt==='wpw')b.vn=t+.155;Object.assign(b,o||{});B.push(b);t+=j(rr);}};
 switch(kind){
  case 'nsr':sinus(rnd(68,86),.16,'n');break;
  case 'brady':sinus(rnd(42,52),.16,'n');break;
  case 'first':sinus(rnd(62,78),rnd(.28,.36),'n');break;
  case 'rbbb':sinus(rnd(68,84),.16,'rbbb');break;
  case 'lbbb':sinus(rnd(68,84),.16,'lbbb');break;
  case 'wpw':sinus(rnd(68,84),.10,'wpw');break;
  case 'mob1':{const rr=60/rnd(74,90),prs=va===3?[.18,.3]:[.18,.28,.34];let k=0;while(t<end){if(k<prs.length)B.push(mkBeat(t,prs[k]+rnd(-.005,.005),'n'));else B.push(mkBeat(t,0,'n',{cond:'avblock',v:null}));k=(k+1)%(prs.length+1);t+=j(rr);}break;}
  case 'mob2':{const rr=60/rnd(72,86);let k=0;while(t<end){if(k===va-1)B.push(mkBeat(t,0,'n',{cond:'hisblock',v:null}));else B.push(mkBeat(t,.17,'n'));k=(k+1)%va;t+=j(rr);}break;}
  case 'third':{const rr=60/rnd(74,92);while(t<end){B.push(mkBeat(t,0,'n',{cond:'dissoc',v:null}));t+=j(rr);}
   const vr=60/(va==='j'?rnd(42,54):rnd(30,38)),vt=va==='j'?'junc':'vesc';let u=t0+rnd(.25,.6);while(u<end){B.push(mkBeat(null,0,vt,{v:u,aType:'none'}));u+=vr;}break;}
  case 'junc':{B.push(mkBeat(t,.16,'n'));let u=t+1.7;const vr=60/rnd(44,56);while(u<end){B.push(mkBeat(null,0,'junc',{v:u,aType:'none'}));u+=j(vr);}break;}
  case 'vesc':{let u=t+.2;const vr=60/rnd(30,38);while(u<end){B.push(mkBeat(null,0,'vesc',{v:u,aType:'none'}));u+=j(vr);}break;}
  case 'pvc':{const rr=60/rnd(70,84);let k=0;while(t<end){if(k%va===va-1){const prev=B[B.length-1];B.push(mkBeat(null,0,'pvc',{v:prev.v+.52*rr,aType:'none'}));B.push(mkBeat(t,0,'n',{cond:'refrac',v:null}));}else B.push(mkBeat(t,.16,'n'));k++;t+=rr;}break;}
  case 'pac':{const rr=60/rnd(70,84);let k=0;while(t<end){if(k%va===va-1){const pa=B[B.length-1].a+.62*rr;B.push(mkBeat(pa,.16,'n',{aType:'pac'}));t=pa+rr;}else{B.push(mkBeat(t,.16,'n'));t+=j(rr);}k++;}break;}
  case 'flutter':{let k=0;while(true){const ft=t0+k*.2;if(ft>end)break;if(k%va===0)B.push(mkBeat(null,0,'n',{v:ft+.25,aType:'flut'}));k++;}break;}
  case 'af':{let u=t0+.2;while(u<end){B.push(mkBeat(null,0,'n',{v:u,aType:'af'}));u+=rnd(.4,1.05);}break;}
 }
 B.forEach(buildEv);B.sort((x,y)=>x.k-y.k);
 return B;
}

/* ---------- ECG model (mV) ---------- */
const Tw=(x,w=1)=>x<0?G(x,0,.055*w):G(x,0,.04*w);
function beatV(b,t,L){
 let y=0;
 if(b.a!=null){const p=t-b.a;if(p>-.05&&p<.2){
  if(b.aType==='pac')y+=L?.12*G(p,.045,.02):(.09*G(p,.028,.013)-.07*G(p,.068,.015));
  else y+=L?(.07*G(p,.03,.014)-.06*G(p,.066,.016)):.2*G(p,.045,.021);}}
 if(b.v!=null){const q=t-b.v;if(q>-.06&&q<.75){
  switch(b.vType){
   case 'n':case 'junc':y+=L?(.22*G(q,.025,.008)-.95*G(q,.05,.011)+.07*Tw(q-.3)):(-.08*G(q,.012,.005)+1.15*G(q,.04,.0095)-.22*G(q,.066,.008)+.3*Tw(q-.3));break;
   case 'rbbb':y+=L?(.25*G(q,.022,.007)-.42*G(q,.05,.01)+.85*G(q,.1,.016)-.15*Tw(q-.33)):(1.0*G(q,.035,.009)-.32*G(q,.098,.02)+.22*Tw(q-.33));break;
   case 'lbbb':y+=L?(.05*G(q,.015,.006)-1.25*G(q,.075,.03)+.3*Tw(q-.36,1.2)):(.62*G(q,.045,.02)+.72*G(q,.105,.02)-.2*Tw(q-.36,1.2));break;
   case 'wpw':y+=L?(.2*G(q,.04,.022)+.6*G(q,.072,.012)-.2*G(q,.1,.01)-.1*Tw(q-.32)):(.3*G(q,.04,.022)+.95*G(q,.072,.0095)-.2*G(q,.097,.008)+.2*Tw(q-.32));break;
   case 'pvc':case 'vesc':y+=L?(.15*G(q,.02,.01)-1.1*G(q,.075,.035)+.35*Tw(q-.36,1.4)):(1.25*G(q,.075,.035)-.25*G(q,.15,.02)-.45*Tw(q-.36,1.4));break;
  }}}
 return y;
}
function segV(s,t,L){
 if(t<s.t0||t>=s.t1)return 0;
 if(s.kind==='flut'){const ph=(((t-s.t0)/.2)%1+1)%1;return L?.13*G(ph,.3,.08):(ph<.8?-.24*ph/.8:-.24*(1-ph)/.2)+.1;}
 if(s.kind==='af'){return (L?.07:.045)*(Math.sin(t*39.6+s.ph)+.7*Math.sin(t*55.9+1.3+s.ph)+.5*Math.sin(t*73.5+2.1));}
 return 0;
}

/* ---------- Sound ---------- */
let ac=null,out=null,verb=null,mute=store.get('mute',false);
function audio(){if(ac)return ac;ac=new (window.AudioContext||window.webkitAudioContext)();const comp=ac.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=4;out=ac.createGain();out.gain.value=.9;out.connect(comp).connect(ac.destination);
 const len=ac.sampleRate*1.4,ir=ac.createBuffer(2,len,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);}
 const cv=ac.createConvolver();cv.buffer=ir;verb=ac.createGain();verb.gain.value=.22;verb.connect(cv).connect(comp);return ac;}
function tone(f,t0,dur,o={}){if(mute)return;try{audio();const t=ac.currentTime+t0,os=ac.createOscillator(),g=ac.createGain();os.type=o.type||'sine';os.frequency.setValueAtTime(f,t);if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,t+dur);
 const v=o.vol??.08,a=o.at??.004;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,t+Math.max(a,dur-(o.rel??.03)));g.gain.linearRampToValueAtTime(0,t+dur);os.connect(g);g.connect(out);if(o.wet)g.connect(verb);os.start(t);os.stop(t+dur+.02);}catch(e){}}
function noise(t0,dur,o={}){if(mute)return;try{audio();const t=ac.currentTime+t0,n=Math.floor(ac.sampleRate*dur),bf=ac.createBuffer(1,n,ac.sampleRate),d=bf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;const src=ac.createBufferSource();src.buffer=bf;
 const fl=ac.createBiquadFilter();fl.type=o.type||'bandpass';fl.frequency.setValueAtTime(o.f||1000,t);if(o.to)fl.frequency.exponentialRampToValueAtTime(o.to,t+dur);fl.Q.value=o.q??1;const g=ac.createGain(),v=o.vol??.1;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);src.connect(fl).connect(g).connect(out);if(o.wet)g.connect(verb);src.start(t);}catch(e){}}
const sBeat=w=>{tone(w?740:880,0,.07,{vol:.045});tone(68,0,.14,{to:42,vol:.2});};
const sZip=()=>noise(0,.07,{type:'highpass',f:2500,to:7000,vol:.035});
const sFizz=()=>{noise(0,.28,{f:1800,to:260,q:2,vol:.13});tone(320,0,.2,{to:110,type:'triangle',vol:.035});};
const sPop=()=>tone(560,0,.11,{to:240,type:'triangle',vol:.05});
const sTick=()=>noise(0,.04,{type:'highpass',f:2500,vol:.07});
function sRight(st){const ns=[1047,1319,1568].concat(st>=3?[2093]:[]);ns.forEach((f,i)=>{tone(f,.03+i*.07,.3,{vol:.065,wet:1,rel:.24});tone(f/2,.03+i*.07,.18,{type:'triangle',vol:.022});});}
const sWrong=()=>{tone(156,0,.28,{type:'square',vol:.04});tone(117,.12,.32,{type:'square',vol:.04});};
const sTurbo=()=>{noise(0,.55,{f:300,to:5000,q:.7,vol:.12,wet:1});[1568,1760,2093,2349,2637,3136].forEach((f,i)=>tone(f,.25+i*.055,.22,{vol:.045,wet:1,type:'triangle'}));};
const sStart=()=>{tone(660,0,.1,{type:'triangle',vol:.06});tone(990,.11,.18,{type:'triangle',vol:.06,wet:1});};
const sOver=()=>{tone(988,0,1.1,{vol:.06,rel:.3});tone(70,0,.3,{to:45,vol:.22});};
const sUi=()=>tone(1400,0,.03,{vol:.022});

/* ---------- State ---------- */
let state='menu',phase='idle',paused=false,sheetOpen=false;
let tE=0,ts=1/3,beats=[],segs=[],pat=null,opts=[],qCur=null,timeLeft=1,timeMax=1,ffEnd=0,revealLeft=0;
let score=0,lives=3,combo=0,best=store.get('best',0),misses=[],recent=[],turbo=0,thump=0,locked=false,tickAcc=0;
let lastQ=[],vit={hr:'—',pr:null,qrs:null},parts=[],hide=store.get('hide',false);
$('optHide').checked=hide;
const baseTs=()=>1/(3-Math.min(1.25,score*.05));
const FFTS=5.5;

function schedule(kind,va){
 const tn=tE+.05;
 beats=beats.filter(b=>b.k<=tn&&b.k>tE-16);
 let tl=tn;for(const b of beats){const e=Math.max(b.a??-9,b.v??-9);if(e+.42>tl)tl=e+.42;}
 for(const s of segs)if(s.t1>tl)s.t1=tl;
 segs=segs.filter(s=>s.t1>tE-16);
 if(kind==='flutter')segs.push({t0:tl,t1:1e9,kind:'flut'});
 if(kind==='af')segs.push({t0:tl,t1:1e9,kind:'af',ph:rnd(0,6)});
 beats=beats.concat(gen(kind,tl,va)).sort((x,y)=>x.k-y.k);
}

/* ---------- Canvas setup ---------- */
const mapC=$('map'),stripC=$('strip'),mx=mapC.getContext('2d'),sx=stripC.getContext('2d');
let dpr=1,MW=0,MH=0,SW=0,SH=0,stripPxs=100;
function resize(){dpr=Math.min(2,window.devicePixelRatio||1);for(const[c,k]of[[mapC,'m'],[stripC,'s']]){const r=c.getBoundingClientRect();c.width=Math.max(1,Math.round(r.width*dpr));c.height=Math.max(1,Math.round(r.height*dpr));if(k==='m'){MW=r.width;MH=r.height;}else{SW=r.width;SH=r.height;}}}
const ro=new ResizeObserver(resize);ro.observe(mapC);ro.observe(stripC);

/* ---------- Draw: heart map ---------- */
const ZINFO={
 atria:['Atria','~1 m/s · P wave',3,'#e2434f'],pac:['Atrial ectopic focus','early P, odd shape',3,'#7a3fb0'],
 avnode:['AV node','~0.05 m/s · slowest · the PR delay',1,'#d98a14'],his:['Bundle of His','fast lane',4,'#c41e2c'],
 bundles:['Bundle branches','fast lane',4,'#c41e2c'],purk:['Purkinje','~2–4 m/s · fastest',5,'#c41e2c'],
 vent:['Ventricles','~0.5 m/s · QRS',2,'#6e6158'],muscle:['Cell to cell through muscle','slow · wide QRS',1,'#2f6fb3'],
 kent:['Bundle of Kent','skips the AV node · delta wave',4,'#7a3fb0'],repol:['Ventricles recharging','T wave',0,'#2f6fb3'],
 blocked:['Blocked','no QRS follows',0,'#c41e2c'],refrac:['Refractory','the P lands in recovering tissue',0,'#c41e2c'],
 ectv:['Ventricular focus','early, wide, no P',1,'#7a3fb0'],vesc:['Ventricular backup','20–40/min · wide',1,'#2f6fb3'],
 junction:['AV junction backup','40–60/min · narrow',1,'#2f6fb3'],flut:['Re-entry loop','~300/min · sawtooth',3,'#c41e2c'],
 af:['Atrial chaos','350–600/min · no P waves',3,'#c41e2c'],sa:['SA node','pacemaker · waiting to fire',0,'#d98a14']
};
let zoneKey='';
function setZone(k){if(k===zoneKey)return;zoneKey=k;const z=$('zone');if(!k){z.innerHTML='';return;}if(k==='hidden'){z.style.setProperty('--c','#6e6158');z.innerHTML='<b>Spark hidden</b><span>read the strip</span>';return;}
 const i=ZINFO[k];z.style.setProperty('--c',i[3]);z.innerHTML=`<b>${i[0]}</b><span>${i[1]}</span>${i[2]?`<i>${'▮'.repeat(i[2])}${'▯'.repeat(5-i[2])}</i>`:''}`;}
function pathSeg(c,p,f0,f1){if(f1<=f0)return;const a=at(p,f0);c.moveTo(a[0],a[1]);const d0=f0*p.L,d1=f1*p.L;for(let i=1;i<p.pts.length;i++){if(p.len[i]>d0&&p.len[i]<d1)c.lineTo(p.pts[i][0],p.pts[i][1]);}const b=at(p,f1);c.lineTo(b[0],b[1]);}
function strokePath(c,p,col,w,f0=0,f1=1){c.beginPath();pathSeg(c,p,f0,f1);c.strokeStyle=col;c.lineWidth=w;c.stroke();}
function drawSpark(c,x,y,ang,mode,r=7,hue=null){
 c.save();c.translate(x,y);
 const g=c.createRadialGradient(0,0,0,0,0,r*2.6);g.addColorStop(0,hue?`hsla(${hue},100%,70%,.9)`:'rgba(255,214,80,.9)');g.addColorStop(1,'rgba(255,180,40,0)');
 c.fillStyle=g;c.beginPath();c.arc(0,0,r*2.6,0,7);c.fill();
 let sxs=1,sys=1;if(mode==='crawl'){const w=Math.sin(performance.now()/90)*.12;sxs=1.18+w;sys=.86-w;}
 c.scale(sxs,sys);
 c.fillStyle=hue?`hsl(${hue},95%,62%)`:'#ffd24a';c.strokeStyle='#1d1a18';c.lineWidth=1.6;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.stroke();
 const ex=Math.cos(ang)*1.6,ey=Math.sin(ang)*1.2;c.fillStyle='#1d1a18';c.strokeStyle='#1d1a18';c.lineWidth=1.3;
 if(mode==='crawl'){c.beginPath();c.moveTo(-3.6+ex,-1.2+ey);c.lineTo(-1+ex,-1.2+ey);c.moveTo(1+ex,-1.2+ey);c.lineTo(3.6+ex,-1.2+ey);c.stroke();c.beginPath();c.arc(ex,3+ey,1.3,0,7);c.stroke();}
 else{const big=mode==='fast'?1.3:1;c.beginPath();c.arc(-2.4+ex,-1.4+ey,1.25*big,0,7);c.arc(2.4+ex,-1.4+ey,1.25*big,0,7);c.fill();c.beginPath();if(mode==='fast')c.arc(ex,1.6+ey,2.2,0,Math.PI);else{c.moveTo(-2+ex,2.2+ey);c.quadraticCurveTo(ex,3.6+ey,2+ex,2.2+ey);}c.stroke();}
 c.restore();
 if(mode==='crawl'){c.fillStyle='#7fc9ee';c.beginPath();c.ellipse(x+r+1,y-r+1,1.4,2.2,0,0,7);c.fill();}
}
function burst(x,y,col,n=14,sp=60){for(let i=0;i<n;i++){const a=Math.random()*7,v=sp*(.4+Math.random());parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:.5+Math.random()*.4,m:.9,c:col});}}

function drawMap(){
 const c=mx;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,MW,MH);
 // grid
 c.strokeStyle='rgba(196,30,44,.07)';c.lineWidth=1;c.beginPath();for(let x=0;x<MW;x+=12){c.moveTo(x+.5,0);c.lineTo(x+.5,MH);}for(let y=0;y<MH;y+=12){c.moveTo(0,y+.5);c.lineTo(MW,y+.5);}c.stroke();
 const top=MW<520?26:30;const s=Math.min(MW/400,(MH-top)/300)*.98,ox=(MW-400*s)/2,oy=top+(MH-top-300*s)/2;
 c.translate(ox,oy);c.scale(s,s);
 const th=1+.025*thump;c.translate(205,200);c.scale(th,th);c.translate(-205,-200);
 const show=!hide||phase==='reveal'||state!=='play';
 // vessels
 c.lineJoin='round';c.lineCap='round';
 c.fillStyle='#e8c9c1';c.strokeStyle='#1d1a18';c.lineWidth=2.2;
 c.beginPath();c.moveTo(108,4);c.lineTo(108,56);c.lineTo(134,56);c.lineTo(134,4);c.fill();c.stroke();
 c.fillStyle='#ecc4bd';c.beginPath();c.moveTo(214,120);c.bezierCurveTo(212,40,226,14,262,14);c.bezierCurveTo(290,14,300,34,300,56);c.lineTo(282,56);c.bezierCurveTo(282,40,276,32,262,32);c.bezierCurveTo(240,32,236,60,238,120);c.closePath();c.fill();c.stroke();
 // chambers
 c.fillStyle='#f6ddd6';c.fill(R2.RA);c.fill(R2.LA);c.fillStyle='#f3d2cb';c.fill(R2.V);
 const t=tE,vis=show?beats.filter(b=>b.k>t-1.3&&b.k<t+.3):[];
 // atrial background activity
 const seg=segs.find(q=>t>=q.t0&&t<q.t1);
 if(show&&seg){c.save();c.clip(R2.A);c.fillStyle=`rgba(226,67,79,${seg.kind==='af'?.14+.08*Math.random():.12+.1*Math.max(0,Math.sin((t-seg.t0)/.2*Math.PI*2))})`;c.fillRect(60,30,280,110);c.restore();}
 // washes
 if(show)for(const b of vis)for(const w of b.ev.W){if(t<w.s||t>w.fe)continue;const g=clamp((t-w.s)/(w.e-w.s),0,1),al=t<w.fs?.42:.42*(1-(t-w.fs)/(w.fe-w.fs));
  c.save();c.clip(R2[w.reg]);const rr=Math.max(1,w.R*g);const gr=c.createRadialGradient(w.o[0],w.o[1],rr*.6,w.o[0],w.o[1],rr);gr.addColorStop(0,`rgba(214,40,56,${al})`);gr.addColorStop(1,`rgba(214,40,56,${al*.35})`);
  c.fillStyle=t<w.fs?gr:`rgba(${Math.round(214-120*(1-al/.42))},${Math.round(40+70*(1-al/.42))},${Math.round(56+120*(1-al/.42))},${al})`;c.beginPath();c.arc(w.o[0],w.o[1],rr,0,7);c.fill();c.restore();}
 // outlines
 c.strokeStyle='#1d1a18';c.lineWidth=2.4;c.stroke(R2.RA);c.stroke(R2.LA);c.stroke(R2.V);
 c.setLineDash([3,4]);c.lineWidth=1.6;c.strokeStyle='#8a6a5e';c.beginPath();c.moveTo(200,142);c.lineTo(205,288);c.stroke();
 c.strokeStyle='#a3866f';c.lineWidth=3;c.beginPath();c.moveTo(84,136);c.lineTo(186,136);c.moveTo(206,136);c.lineTo(322,136);c.stroke();c.setLineDash([]);
 // the highway (always visible)
 const hw=[P.intern,P.bach,P.node,P.his,P.rbb,P.lbbA,P.lbbP,P.pkR,P.pkR2,P.pkL,P.pkL2];
 for(const p of hw)strokePath(c,p,'rgba(150,90,80,.45)',2.2);
 const mk=pat&&show?pat.mark:'';
 if(mk==='kent'){c.setLineDash([4,3]);strokePath(c,mk2(P.kent,.78),'rgba(122,63,176,.75)',3);c.setLineDash([]);}
 // nodes
 c.fillStyle='#f2b01e';c.strokeStyle='#1d1a18';c.lineWidth=1.6;c.beginPath();c.arc(PT.sa[0],PT.sa[1],6,0,7);c.fill();c.stroke();
 const sw=mk==='swell'?1.6:1;c.fillStyle='#e7a33a';c.beginPath();c.ellipse(194,133,6*sw,8*sw,-.3,0,7);c.fill();c.stroke();
 // block markers
 c.lineWidth=4;c.strokeStyle='#c41e2c';
 if(mk==='hiswall'){c.beginPath();c.moveTo(190,149);c.lineTo(209,146);c.stroke();}
 if(mk==='avwall'){c.beginPath();c.moveTo(180,141);c.lineTo(212,136);c.stroke();c.beginPath();c.moveTo(180,147);c.lineTo(212,142);c.stroke();}
 if(mk==='rcut')xMark(c,at(P.rbb,.47));if(mk==='lcut'){xMark(c,at(P.lbbA,.2));}
 if(mk==='loop')strokePath(c,P.flut,'rgba(196,30,44,.35)',2);
 // labels
 const fs=Math.max(10,11*s)/s;c.font=`600 ${fs}px Barlow, sans-serif`;c.textBaseline='middle';
 const lab=(txt,x,y,al,on)=>{c.textAlign=al;c.fillStyle=on?'#c41e2c':'rgba(110,97,88,.95)';c.fillText(txt,x,y);};
 const zk=zoneKey;
 lab('SA node',112,64,'right',zk==='sa'||zk==='atria');lab('AV node',178,124,'right',zk==='avnode');lab('His',214,152,'left',zk==='his');
 lab('RBB',186,214,'right',zk==='bundles');lab('LBB',224,192,'left',zk==='bundles');lab('Purkinje',318,186,'left',zk==='purk');
 if(MW>380){lab('RA',140,104,'center');lab('LA',262,96,'center');lab('RV',140,190,'center');lab('LV',266,180,'center');}
 if(mk==='kent')lab('Kent',308,132,'left',zk==='kent');
 // origin rings
 for(const b of vis)for(const o of b.ev.O){const d=t-o.t;if(d<0||d>.14)continue;c.strokeStyle=o.c;c.lineWidth=2.5*(1-d/.14)+.5;c.beginPath();c.arc(o.x,o.y,6+d*(o.big?220:150),0,7);c.stroke();}
 // flutter / AF sparks
 if(show&&seg){
  if(seg.kind==='flut'){const f=(((t-seg.t0)/.2)%1+1)%1,p=at(P.flut,f),pt=at(P.flut,Math.max(0,f-.25));strokePath(c,P.flut,'rgba(255,190,40,.7)',3,Math.max(0,f-.3),f);drawSpark(c,p[0],p[1],p[2],'fast',5.5);void pt;}
  else{for(let i=0;i<9;i++){const x=(i<5?140:262)+(i<5?44:38)*Math.sin(t*(7+i*1.7)+i*2.1),y=(i<5?95:90)+(i<5?28:24)*Math.cos(t*(9.3+i*1.3)+i);drawSpark(c,x,y,0,'fast',3.6);}}
 }
 // sparks
 let lastMain=null;
 if(show)for(const b of vis)for(const q of b.ev.S){
  if(t<q.s)continue;const dur=q.e-q.s,g=clamp((t-q.s)/dur,0,1),f=q.f0+(q.f1-q.f0)*g;
  const after=t-q.e;
  if(after>.18)continue;
  const fast=(q.path.L/dur)>2500,lw=q.slow?3:fast?4:3;
  const alpha=after>0?1-after/.18:1;
  // lit trail
  const trailF=Math.max(q.f0,f-(fast?.9:q.slow?.35:.5));
  const tg=turbo>0?`hsla(${(performance.now()/4)%360},95%,55%,${.85*alpha})`:q.kent?`rgba(122,63,176,${.85*alpha})`:q.slow?`rgba(47,111,179,${.75*alpha})`:`rgba(255,176,30,${.9*alpha})`;
  strokePath(c,q.path,tg,lw,trailF,f);
  if(after<=0){const p=at(q.path,f);const mode=q.crawl?'crawl':fast?'fast':'run';drawSpark(c,p[0],p[1],p[2],mode,q.main?7:5,turbo>0?(performance.now()/3)%360:null);if(q.main)lastMain=q;}
  else if(q.fiz&&after<.18){const p=at(q.path,q.f1);c.strokeStyle=`rgba(196,30,44,${alpha})`;c.lineWidth=3;const r=7+after*30;c.beginPath();c.moveTo(p[0]-r*.5,p[1]-r*.5);c.lineTo(p[0]+r*.5,p[1]+r*.5);c.moveTo(p[0]+r*.5,p[1]-r*.5);c.lineTo(p[0]-r*.5,p[1]+r*.5);c.stroke();}
 }
 // particles (design coords)
 for(const p of parts){c.globalAlpha=Math.max(0,p.l/p.m);c.fillStyle=p.c;c.beginPath();c.arc(p.x,p.y,2.2,0,7);c.fill();}c.globalAlpha=1;
 // zone readout
 if(state==='play'&&!show)setZone('hidden');
 else{let zk2='';for(const b of vis)for(const z of b.ev.Z)if(t>=z.s&&t<z.e)zk2=z.z;if(!zk2&&seg)zk2=seg.kind==='flut'?'flut':'af';if(!zk2)zk2=state==='play'?'sa':'';setZone(zk2);}
 c.setTransform(1,0,0,1,0,0);
}
function mk2(p,f){return p;}
function xMark(c,p){c.save();c.strokeStyle='#c41e2c';c.lineWidth=3.5;c.beginPath();c.moveTo(p[0]-6,p[1]-6);c.lineTo(p[0]+6,p[1]+6);c.moveTo(p[0]+6,p[1]-6);c.lineTo(p[0]-6,p[1]+6);c.stroke();c.restore();}

/* ---------- Draw: ECG strip ---------- */
function drawStrip(){
 const c=sx;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,SW,SH);
 const penX=SW*.86,pxmm=Math.min(SH/52,penX/(25*(SW<600?3.8:4.6))),pxs=pxmm*25;stripPxs=pxs;const extra=SH-52*pxmm;
 const t=tE,tL=t-penX/pxs;
 // grid scrolls with time
 const x0=k=>penX-(t-k*.04)*pxs;
 const kStart=Math.floor(tL/.04)-1,kEnd=Math.ceil((t+(SW-penX)/pxs)/.04)+1;
 c.lineWidth=1;
 for(let pass=0;pass<2;pass++){c.beginPath();c.strokeStyle=pass?'rgba(196,30,44,.26)':'rgba(196,30,44,.1)';
  for(let k=kStart;k<=kEnd;k++){if((k%5===0)!==!!pass)continue;const x=Math.round(x0(k))+.5;c.moveTo(x,0);c.lineTo(x,SH);}
  for(let m=0;m*pxmm<=SH+1;m++){if((m%5===0)!==!!pass)continue;const y=Math.round(m*pxmm)+.5;c.moveTo(0,y);c.lineTo(SW,y);}c.stroke();}
 const bl=[16*pxmm+extra*.3,40*pxmm+extra*.75],gain=10*pxmm;
 c.font=`600 ${Math.max(12,pxmm*3.2)}px "Barlow Condensed", sans-serif`;c.fillStyle='#c41e2c';c.textBaseline='top';c.fillText('II',6,4);c.fillText('V1',6,28*pxmm+extra*.55);
 const vb=beats.filter(b=>{const e=Math.max(b.a??-99,b.v??-99);return e>tL-.8&&b.k<t+.1;});
 const vs=segs.filter(s=>s.t1>tL&&s.t0<t);
 const ink=turbo>0?null:'#1d1a18';
 for(let L=0;L<2;L++){
  c.beginPath();const step=Math.max(1,1/dpr);
  for(let x=0;x<=penX;x+=step){const tt=tL+x/pxs;let y=.018*Math.sin(tt*1.9);for(const b of vb)y+=beatV(b,tt,L);for(const s of vs)y+=segV(s,tt,L);const py=bl[L]-y*gain;x?c.lineTo(x,py):c.moveTo(x,py);}
  if(ink)c.strokeStyle=ink;else{const gr=c.createLinearGradient(0,0,penX,0);const h=(performance.now()/5)%360;for(let i=0;i<=6;i++)gr.addColorStop(i/6,`hsl(${(h+i*60)%360},90%,45%)`);c.strokeStyle=gr;}
  c.lineWidth=L?1.5:1.9;c.lineJoin='round';c.stroke();
  // pen spark
  let y=.018*Math.sin(t*1.9);for(const b of vb)y+=beatV(b,t,L);for(const s of vs)y+=segV(s,t,L);
  const py=bl[L]-y*gain;const gg=c.createRadialGradient(penX,py,0,penX,py,10);gg.addColorStop(0,'rgba(255,210,74,.95)');gg.addColorStop(1,'rgba(255,180,40,0)');c.fillStyle=gg;c.beginPath();c.arc(penX,py,10,0,7);c.fill();c.fillStyle='#ffd24a';c.strokeStyle='#1d1a18';c.lineWidth=1.2;c.beginPath();c.arc(penX,py,3.2,0,7);c.fill();c.stroke();
 }
 // annotate the most recent finished beat on lead II
 let lb=null;for(const b of vb){if(b.v!=null&&b.v+.42<t)lb=b;}
 if(lb){
  const X=tt=>penX-(t-tt)*pxs,yb=bl[0];c.font=`600 ${Math.max(12,pxmm*2.6)}px Barlow, sans-serif`;c.fillStyle='rgba(196,30,44,.85)';c.strokeStyle='rgba(196,30,44,.6)';c.textAlign='center';c.textBaseline='bottom';c.lineWidth=1.2;
  if(lb.a!=null){c.fillText('P',X(lb.a+.045),yb-3.2*pxmm);const y2=yb+5*pxmm;c.beginPath();c.moveTo(X(lb.a),y2-pxmm);c.lineTo(X(lb.a),y2);c.lineTo(X(lb.v),y2);c.lineTo(X(lb.v),y2-pxmm);c.stroke();c.textBaseline='top';c.fillText('PR',(X(lb.a)+X(lb.v))/2,y2+1);c.textBaseline='bottom';}
  const big=lb.vType==='pvc'||lb.vType==='vesc'||lb.vType==='lbbb';c.fillText(lb.vType==='wpw'?'δ QRS':'QRS',X(lb.v+lb.qw/2),yb-(big?(lb.vType==='lbbb'?9:14):13)*pxmm);
  const neg=lb.vType==='pvc'||lb.vType==='vesc'||lb.vType==='lbbb';c.fillText('T',X(lb.v+.3),yb-(neg?-6.5:4.4)*pxmm);
  c.textAlign='left';
 }
 // dropped P label
 for(const b of vb){if(b.v==null&&b.a!=null&&b.cond!=='dissoc'&&b.a+.2<t&&b.a>tL){const X=penX-(t-b.a-.045)*pxs;c.font=`600 ${Math.max(12,pxmm*2.5)}px Barlow, sans-serif`;c.fillStyle='rgba(196,30,44,.9)';c.textAlign='center';c.textBaseline='bottom';c.fillText(b.cond==='refrac'?'':'dropped',X,bl[0]-3.2*pxmm);c.textAlign='left';}}
}

/* ---------- Game flow ---------- */
const dnHTML=s=>s.replace(/\[\[(\w+)\|([^\]]+)\]\]/g,(m,id,l)=>`<button class="dn" data-c="${id}">${l}</button>`);
const term=a=>ANSCARD[a]?`<button class="dn" data-c="${ANSCARD[a]}">${a}</button>`:`<b>${a}</b>`;
function pickScenario(){
 const tier=score>=12?3:score>=5?2:1;let pool=SC.filter(s=>s.tier<=tier&&!recent.includes(s.id));
 const w=pool.map(s=>s.tier===tier&&tier>1?2.2:1);let r=Math.random()*w.reduce((a,b)=>a+b,0),k=0;while((r-=w[k])>0)k++;
 const s=pool[Math.min(k,pool.length-1)];recent.push(s.id);if(recent.length>3)recent.shift();return s;
}
function pickQuestion(s,va){
 let qs=s.qs.filter(q=>q.v==null||q.v===va);
 if(score<3)qs=qs.filter(q=>q.t==='R').concat(qs.filter(q=>q.t==='R'));
 const fresh=qs.filter(q=>!lastQ.includes(q));if(fresh.length)qs=fresh;
 const w=qs.map(q=>q.t==='R'?1.4:1);let r=Math.random()*w.reduce((a,b)=>a+b,0),k=0;while((r-=w[k])>0)k++;
 const q=qs[Math.min(k,qs.length-1)];lastQ.push(q);if(lastQ.length>6)lastQ.shift();return q;
}
function newPatient(){
 const s=pickScenario(),va=s.vars?pickOne(s.vars):null,q=pickQuestion(s,va);
 const ans=typeof q.a==='object'?q.a[va]:q.a;
 let dis=q.d?shuffle(q.d.slice()):shuffle((POOL[q.t]||[]).filter(x=>x!==ans));
 dis=dis.filter(x=>x!==ans).slice(0,2);
 if(dis.length<2)dis=dis.concat(shuffle(POOL.R.filter(x=>x!==ans&&!dis.includes(x))).slice(0,2-dis.length));
 pat={s,va,mark:s.mark};qCur={...q,ans};opts=shuffle([ans,...dis]);
 schedule(s.gen,va);
 const vis=(SW*.86)/Math.max(1,stripPxs);ffEnd=tE+clamp(vis*.82,3.2,7.2);
 phase='ff';locked=false;timeMax=timeLeft=Math.max(6,15-score*.35);tickAcc=0;
 const ty=TYPES[q.t];$('qtype').textContent=q.q||ty[0];$('qtype').style.setProperty('--c',ty[1]);
 $('ctx').textContent=q.s||pickOne(s.story);
 renderOpts();
}
function renderOpts(){
 const col=qCur?TYPES[qCur.t][1]:'#1d1a18';
 $('opts').innerHTML=[0,1,2].map(i=>{const o=opts[i];return o?`<button class="opt" style="--c:${col}" data-i="${i}"><kbd>${i+1}</kbd>${o}</button>`:`<button class="opt" disabled><kbd>${i+1}</kbd>—</button>`;}).join('');
}
function addLog(cls,html){const l=$('log');l.querySelector('.empty')?.remove();const li=document.createElement('li');li.className=cls;li.innerHTML=html;l.prepend(li);while(l.children.length>60)l.lastChild.remove();l.scrollTop=0;}
function flash(c){const f=$('flash');f.className='';void f.offsetWidth;f.className=c;}
function answer(i){
 if(state!=='play'||paused||locked||!(phase==='ff'||phase==='ask'))return;
 const pick=i<0?null:opts[i];if(i>=0&&!pick)return;locked=true;
 const btns=[...document.querySelectorAll('.opt')],k=opts.indexOf(qCur.ans);
 const label=qCur.q||TYPES[qCur.t][0];
 if(pick===qCur.ans){
  btns[i].classList.add('right');score++;combo++;
  if(score>best){best=score;store.set('best',best);snap();}
  sRight(combo);flash('g');const st=$('stage');st.classList.remove('bump');void st.offsetWidth;st.classList.add('bump');
  burst(205,200,'#ffd24a',22,90);burst(205,200,'#c41e2c',12,70);
  addLog('save',`✓ ${term(qCur.ans)} <i>· ${label}</i>${combo>=3?` · ${combo} in a row!`:''}`);
  if(combo%3===0){turbo=2.8;sTurbo();const s=$('stage');s.classList.remove('mega');void s.offsetWidth;s.classList.add('mega');$('combo').textContent=combo+' in a row!';$('combo').classList.add('big');burst(205,200,'#7fc9ee',30,140);}
  revealLeft=1.15;
 }else{
  if(i>=0)btns[i].classList.add('wrong');btns[k]?.classList.add('right');
  lives--;combo=0;sWrong();flash('r');const m=$('mon');m.classList.remove('shake');void m.offsetWidth;m.classList.add('shake');
  misses.push({s:pat.s,q:qCur,pick});
  addLog('miss',`✗ <i>${label}</i> ${term(qCur.ans)}. ${dnHTML(qCur.w)}${pick?` You picked ${term(pick)}.`:' Time ran out.'}`);
  revealLeft=lives>0?2:2.2;
 }
 btns.forEach(b=>b.disabled=true);phase='reveal';hud();
}
function hud(){
 $('score').textContent=score;$('lives').textContent='♥'.repeat(Math.max(0,lives))+'♡'.repeat(3-Math.max(0,lives));$('best').textContent='Best: '+best;
 $('combo').textContent=combo>=3&&turbo<=0?'×'+combo+' streak':$('combo').textContent;if(combo<3&&turbo<=0)$('combo').textContent='';
}
function vitals(){
 $('hr').textContent=vit.hr;
 $('pr').innerHTML=vit.pr==null?'—':`${vit.pr}<u>ms</u>`;$('vpr').classList.toggle('bad',vit.pr!=null&&(vit.pr>200||vit.pr<120));
 $('qrs').innerHTML=vit.qrs==null?'—':`${vit.qrs}<u>ms</u>`;$('vqrs').classList.toggle('bad',vit.qrs!=null&&vit.qrs>=120);
}
let lastV=[];
function events(t0,t1){
 const loud=ts<1&&state==='play'&&(!hide||phase==='reveal');
 for(const b of beats){
  if(b.k>t1+.3)break;
  if(b.v!=null&&b.v>t0&&b.v<=t1){
   thump=1;lastV.push(b.v);if(lastV.length>3)lastV.shift();
   if(lastV.length>1)vit.hr=Math.round(60/(lastV[lastV.length-1]-lastV[lastV.length-2]));
   vit.pr=b.a!=null&&b.vType!=='junc'?Math.round((b.v-b.a)*1000):null;vit.qrs=Math.round(b.qw*1000);vitals();
   if(ts<1&&state==='play')sBeat(b.qw>.11);
  }
  if(!loud)continue;
  for(const q of b.ev.S){if(q.fiz&&q.e>t0&&q.e<=t1){sFizz();const p=at(q.path,q.f1);burst(p[0],p[1],'#c41e2c',12,50);}
   if(!q.slow&&!q.crawl&&q.main&&q.path===P.his&&q.s>t0&&q.s<=t1)sZip();}
  for(const o of b.ev.O)if(o.big&&o.t>t0&&o.t<=t1)sPop();
 }
}
let last=performance.now();
function loop(now){
 const dt=Math.min(.05,(now-last)/1000);last=now;
 const run=state==='play'&&!paused&&!sheetOpen&&!$('ovDeck').classList.contains('on');
 if(run){
  const target=phase==='ff'?FFTS:baseTs()*(turbo>0?1.15:1);
  ts+=(target-ts)*(1-Math.exp(-dt*(phase==='ff'?9:3.2)));
  const t0=tE;tE+=dt*ts;events(t0,tE);
  if(phase==='ff'&&tE>=ffEnd){phase='ask';}
  if(phase==='ask'&&!locked){timeLeft-=dt;if(timeLeft/timeMax<.3){tickAcc-=dt;if(tickAcc<=0){sTick();tickAcc=.45;}}if(timeLeft<=0){timeLeft=0;answer(-1);}}
  else if(phase==='reveal'){revealLeft-=dt;if(revealLeft<=0){if(lives<=0)gameOver();else newPatient();}}
  if(turbo>0){turbo-=dt;if(turbo<=0){$('stage').classList.remove('mega');$('combo').classList.remove('big');hud();}}
  thump=Math.max(0,thump-dt*5);
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96;p.l-=dt;}parts=parts.filter(p=>p.l>0);
 }else if(state==='menu'||state==='over'){tE+=dt/3;if(!beats.length||beats[beats.length-1].k<tE+4){beats=beats.filter(b=>b.k>tE-16).concat(gen('nsr',tE+.5));}thump=Math.max(0,thump-dt*5);}
 const f=phase==='ask'?Math.max(0,timeLeft/timeMax):phase==='ff'?1:0;
 $('timer').style.transform=`scaleX(${f})`;$('timer').style.background=f<.3?'var(--red)':'var(--ink)';
 if(MW&&SW){drawMap();drawStrip();}
 requestAnimationFrame(loop);
}
function start(){
 ['ovMenu','ovOver','ovDeck'].forEach(o=>$(o).classList.remove('on'));paused=false;$('ovPause').classList.remove('on');
 hide=$('optHide').checked;store.set('hide',hide);snap();
 $('log').innerHTML='<li class="empty">New run. Saves and misses land here.</li>';
 score=0;lives=3;combo=0;misses=[];recent=[];lastQ=[];turbo=0;parts=[];lastV=[];vit={hr:'—',pr:null,qrs:null};vitals();
 $('stage').classList.remove('mega');$('combo').classList.remove('big');
 beats=[];segs=[];tE=0;ts=FFTS;beats=gen('nsr',0);
 state='play';try{audio();ac.resume();}catch(e){}sStart();newPatient();hud();
}
function gameOver(){
 state='over';phase='idle';sOver();const nb=score>=best&&score>0;
 const uniq=[...new Map(misses.map(m=>[m.s.id+m.q.t+(m.q.q||''),m])).values()];
 $('ovOver').innerHTML=`<h2>Flatline: ${score} save${score===1?'':'s'}${nb?' · new best':''}</h2>
  <p>Best: ${best}. Here is what got away. Tap a bold term for its full card.</p>
  ${uniq.map(m=>{const c=CARDS[m.s.id];return `<div class="card" style="--c:${c.c}"><b>${c.t}</b><p><i style="font-style:normal;color:var(--dim)">${m.q.q||TYPES[m.q.t][0]}</i> → <b style="font:inherit;font-weight:700">${m.q.ans}</b></p><p>${dnHTML(m.q.w)}</p>${m.pick?`<p class="miss">You picked ${m.pick}.</p>`:'<p class="miss">Ran out of time.</p>'}</div>`;}).join('')}
  <div class="row"><button class="btn go" id="bAgain">Run again (Space)</button><button class="btn" id="bDeck3">Study cards</button><button class="btn" id="bMenu">Menu</button></div>`;
 $('ovOver').classList.add('on');$('ovOver').scrollTop=0;hud();
}
function cardHTML(id){const c=CARDS[id];return `<h2 id="shT">${c.t}</h2><p class="sum">${c.sum}</p><ul>${c.li.map(x=>`<li>${x}</li>`).join('')}</ul>${c.flag?`<p class="flag">Check: ${c.flag}</p>`:''}`;}
function openCard(id){if(!CARDS[id])return;$('shBody').innerHTML=cardHTML(id);$('sheet').querySelector('.sc').style.setProperty('--c',CARDS[id].c);$('sheet').hidden=false;sheetOpen=true;$('shClose').focus({preventScroll:true});}
function closeCard(){$('sheet').hidden=true;sheetOpen=false;}
function showDeck(){
 const groups=[...new Set(Object.values(CARDS).map(c=>c.g))];
 $('ovDeck').innerHTML=`<h2>Study cards</h2><p>The path, every rhythm in the game, and the facts each question tests.</p>
 <div class="deck">${groups.map(g=>`<h3>${g}</h3>`+Object.entries(CARDS).filter(([,c])=>c.g===g).map(([id,c])=>`<div class="card" style="--c:${c.c}"><b>${c.t}</b><p>${c.sum}</p><ul>${c.li.map(x=>`<li>${x}</li>`).join('')}</ul>${c.flag?`<p class="flag">Check: ${c.flag}</p>`:''}</div>`).join('')).join('')}</div>
 <div class="row"><button class="btn go" id="bDeckClose">Back (Esc)</button></div>`;
 $('ovDeck').classList.add('on');$('ovDeck').scrollTop=0;$('bDeckClose').focus();
}
function closeDeck(){$('ovDeck').classList.remove('on');}
function pause(){if(sheetOpen||state!=='play')return;paused=!paused;$('ovPause').classList.toggle('on',paused);}

/* ---------- Input ---------- */
$('opts').addEventListener('click',e=>{const b=e.target.closest('.opt');if(b&&b.dataset.i)answer(+b.dataset.i);});
$('stage').addEventListener('click',e=>{if(e.target.id==='bQuit')return;pause();});
$('bQuit').addEventListener('click',e=>{e.stopPropagation();paused=false;$('ovPause').classList.remove('on');gameOver();});
document.addEventListener('click',e=>{const b=e.target.closest('.dn');if(b){e.preventDefault();openCard(b.dataset.c);}});
$('sheetBg').addEventListener('click',closeCard);$('shClose').addEventListener('click',closeCard);
$('mon').addEventListener('click',e=>{const id=e.target.id;if(id==='bAgain')start();else if(id==='bDeck3')showDeck();else if(id==='bDeckClose')closeDeck();else if(id==='bMenu'){$('ovOver').classList.remove('on');$('ovMenu').classList.add('on');state='menu';}});
$('bStart').addEventListener('click',start);$('bDeck').addEventListener('click',showDeck);$('bDeck2').addEventListener('click',showDeck);$('bPause').addEventListener('click',pause);
function toggleMute(){mute=!mute;store.set('mute',mute);$('bMute').textContent='Sound: '+(mute?'off':'on');snap();}
$('bMute').textContent='Sound: '+(mute?'off':'on');$('bMute').addEventListener('click',toggleMute);
$('optHide').addEventListener('change',()=>{hide=$('optHide').checked;store.set('hide',hide);snap();});
document.addEventListener('keydown',e=>{
 const k=e.key;
 if(k==='Escape'){if(sheetOpen)closeCard();else if($('ovDeck').classList.contains('on'))closeDeck();else pause();return;}
 if(sheetOpen||$('ovDeck').classList.contains('on'))return;
 if(['1','2','3'].includes(k)){answer(+k-1);e.preventDefault();return;}
 if(k===' '){if(e.target.tagName==='BUTTON'&&state==='play')return;if(state==='menu'||state==='over'){e.preventDefault();start();}return;}
 if(k==='p'||k==='P'){pause();return;}
 if(k==='m'||k==='M')toggleMute();
});

/* ---------- Keep settings across page updates ---------- */
function snap(){}
function boot(d){d=d||{};if(d.best>best)best=d.best;if(typeof d.mute==='boolean'){mute=d.mute;$('bMute').textContent='Sound: '+(mute?'off':'on');}if(typeof d.hide==='boolean'){hide=d.hide;$('optHide').checked=hide;}
 regions();resize();beats=gen('nsr',0);hud();snap();requestAnimationFrame(t=>{last=t;loop(t);});}
boot({});
}
