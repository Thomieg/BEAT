// @ts-nocheck -- ported from the single-file prototype; add types as this file gets touched.
// Murmur Hero. Medical content lives in src/data/murmur-hero/, not here.
import '../../shared';
import './style.css';
import { FAMILY_COLORS, LOCATIONS, RADIATION, MURMURS, UWORLD_FLAGS } from '../../data/murmur-hero/murmurs';
import { MANEUVERS, MANEUVER_ORDER } from '../../data/murmur-hero/maneuvers';
{
const $=id=>document.getElementById(id);
const store={get(k,d){try{const v=localStorage.getItem('mh-'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('mh-'+k,JSON.stringify(v))}catch(e){}}};

/* ---------- Content (src/data/murmur-hero/). Adapters keep the game's original shapes. ---------- */
const clean=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined));
const COL=FAMILY_COLORS;
const LOC=Object.fromEntries(Object.entries(LOCATIONS).map(([k,l])=>[k,[l.short,l.long,l.x,l.y]]));
const RAD=Object.fromEntries(Object.entries(RADIATION).map(([k,r])=>[k,[r.label,r.path]]));
const M=Object.fromEntries(Object.entries(MURMURS).map(([k,m])=>[k,clean({n:m.name,s:m.short,c:m.family,tier:m.tier,loc:m.loudest,rad:m.radiates,...m.sound,desc:m.desc,extra:m.extra,eff:m.effects,why:m.why,vig:m.vignettes,pearls:m.pearls.map(p=>[p.q,p.a,p.wrong]),conf:m.confusers})]));
const MAN=Object.fromEntries(Object.entries(MANEUVERS).map(([k,x])=>[k,{n:x.name,verb:x.verb,mech:x.mechanism,col:x.color,tier:x.tier,rule:x.rule}]));
const MANORDER=MANEUVER_ORDER;
const FLAG=new Set(UWORLD_FLAGS);
const fl=(m,k)=>FLAG.has(m+'.'+k)?'<span class="flag" title="Check this against UWorld">⚑</span>':'';

/* ---------- Icons ---------- */
const P=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON={
 valsalva:P('<circle cx="12" cy="12" r="8"/><path d="M8 10h.01M16 10h.01"/><path d="M9 15h6"/><path d="M3 12h1M20 12h1"/>'),
 stand:P('<circle cx="12" cy="4" r="2"/><path d="M12 6v8M8 10l4-2 4 2M12 14l-3 7M12 14l3 7"/><path d="M20 12V5M18 7l2-2 2 2"/>'),
 squat:P('<circle cx="11" cy="5" r="2"/><path d="M11 7v6l-4 1 2 6M11 13l5 1-1 6M7 10h8"/>'),
 leg:P('<circle cx="4" cy="15" r="2"/><path d="M6 16h8l6-9M14 16l5-6"/><path d="M2 20h20"/>'),
 grip:P('<path d="M7 11V8a1.5 1.5 0 0 1 3 0v2M10 9a1.5 1.5 0 0 1 3 0v1M13 10a1.5 1.5 0 0 1 3 0v1M16 11a1.5 1.5 0 0 1 3 0v3a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-3l-2-4a1.5 1.5 0 0 1 2.6-1.4L9 13"/>'),
 amyl:P('<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7 15h10"/>'),
 insp:P('<path d="M12 4v8M9 7l3-3 3 3"/><path d="M10 12c-3 0-5 3-5 7 0 1 1 2 2 2 2 0 3-2 3-4zM14 12c3 0 5 3 5 7 0 1-1 2-2 2-2 0-3-2-3-4z"/>'),
 exp:P('<path d="M12 3v9M9 9l3 3 3-3"/><path d="M10 12c-3 0-5 3-5 7 0 1 1 2 2 2 2 0 3-2 3-4zM14 12c3 0 5 3 5 7 0 1-1 2-2 2-2 0-3-2-3-4z"/>'),
 lean:P('<circle cx="15" cy="5" r="2"/><path d="M14 7l-4 7h6l1 7M10 14l-3 7M12 10l5 2"/>'),
 llat:P('<circle cx="5" cy="12" r="2"/><path d="M7 13h12M9 13v4M17 13v4M3 18h18"/>'),
 up:P('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>'),
 down:P('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 12h4"/>'),
 early:P('<path d="M20 12H4M9 7l-5 5 5 5"/>'),
 late:P('<path d="M4 12h16M15 7l5 5-5 5"/>'),
 steth:P('<path d="M6 3v6a5 5 0 0 0 10 0V3"/><path d="M11 14v2a4 4 0 0 0 8 0v-3"/><circle cx="19" cy="11" r="2"/>'),
 pin:P('<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
 rx:P('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>')
};

/* ---------- Chest diagram ---------- */
let chestOpts={m:null,hideLoc:false,hideRad:false};
function drawChest(){
 const o=chestOpts,m=o.m&&M[o.m];
 let s=`<path d="M38 0v9Q20 11 9 18L5 100h90L91 18Q80 11 62 9V0z" fill="#f3e2d3" stroke="#c9a891" stroke-width="1.2"/>
 <path d="M50 13v50" stroke="#c9a891" stroke-width="2"/>
 <g fill="none" stroke="#e1c9b5" stroke-width="1"><path d="M22 25q14 6 26 4M78 25q-14 6-26 4M18 36q16 7 30 5M82 36q-16 7-30 5M16 48q18 7 32 5M84 48q-18 7-32 5M18 60q16 6 30 3M82 60q-16 6-30 3"/></g>`;
 if(m&&!o.hideRad&&m.rad){s+=`<path d="${RAD[m.rad][1]}" fill="none" stroke="#c41e2c" stroke-width="2.4" stroke-dasharray="4 3" marker-end="url(#ah)"/>`;}
 if(m&&!o.hideLoc){const L=LOC[m.loc];s+=`<circle class="ring" id="ring" cx="${L[2]}" cy="${L[3]}" r="6"/><circle class="dot" cx="${L[2]}" cy="${L[3]}" r="5"/><text x="${L[2]>55?L[2]-2:L[2]+2}" y="${L[3]+15}" text-anchor="middle" font-size="10" font-weight="700" fill="#1d1a18" font-family="Barlow Condensed">${L[0]}</text>`;}
 if(m&&o.hideLoc)s+=`<text x="50" y="45" text-anchor="middle" font-size="26" font-weight="700" fill="#c41e2c" font-family="Barlow Condensed">?</text>`;
 $('chest').innerHTML=`<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#c41e2c"/></marker></defs>`+s;
}

/* ---------- Heart model (shared by drawing and sound) ---------- */
// x = seconds since S1 within a beat b = {t0, rr, sys, m, amp, click}
function env(b,x){
 const m=b.m&&M[b.m];if(!m)return 0;const S=b.sys,D=b.rr-S;
 switch(m.sh){
  case 'cd':{const a=.05+(m.pclick?.03:0),e=S-.035;if(x<a||x>e)return 0;const u=(x-a)/(e-a),p=m.peak||.5;return u<p?u/p:(1-u)/(1-p);}
  case 'hs':{if(x<.015||x>S+.012)return 0;return x<.04?(x-.015)/.025:1;}
  case 'late':{const c=S*b.click;if(x<c+.012||x>S)return 0;return .45+.55*(x-c)/(S-c);}
  case 'ed':{const y=x-S,L=Math.min(.45,D*.7);if(y<.008||y>L)return 0;return Math.pow(1-y/L,1.4);}
  case 'md':{const y=x-S,os=.08,st=os+.025,L=D*.5;if(y>st&&y<st+L)return .35+.65*(1-(y-st)/L);const pre=Math.min(.16,D*.25);if(y>D-pre&&y<D-.01)return .2+.8*(y-(D-pre))/pre;return 0;}
  case 'cont':{if(x<S)return .3+.7*x/S;return Math.max(.25,1-.85*(x-S)/D);}
  case 'still':{const a=.06,e=S*.7;if(x<a||x>e)return 0;return Math.sin(Math.PI*(x-a)/(e-a));}
 }
 return 0;
}
// Transient sounds: [time since S1, amplitude, kind] kind 0 low thump, 1 click
function transients(b){
 const m=b.m&&M[b.m],S=b.sys,a=[[0,m?.s1??1,0],[S,m?.s2??.8,0]];
 if(m){if(m.split)a.push([S+.055,.6,0]);if(m.click)a.push([S*b.click,.75,1]);if(m.pclick)a.push([.04,.7,1]);if(m.os)a.push([S+.08,.7,1]);if(m.s4)a.push([b.rr-.1,.35,0]);}
 return a;
}

/* ---------- Sound (all synthesized with Web Audio) ---------- */
let ac=null,out=null,verb=null,nbuf=null,mute=store.get('mute',false);
function audio(){
 if(ac)return ac;
 try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return null;}
 const comp=ac.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=4;
 out=ac.createGain();out.gain.value=mute?0:.9;out.connect(comp).connect(ac.destination);
 const len=ac.sampleRate*1.4,ir=ac.createBuffer(2,len,ac.sampleRate);
 for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);}
 const cv=ac.createConvolver();cv.buffer=ir;verb=ac.createGain();verb.gain.value=.2;verb.connect(cv).connect(comp);
 nbuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 return ac;
}
function tone(f,T,dur,o={}){
 if(!ac)return;try{const os=ac.createOscillator(),g=ac.createGain();
 os.type=o.type||'sine';os.frequency.setValueAtTime(f,T);if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,T+dur);
 const v=o.vol??.08,at=o.at??.004;g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(v,T+at);g.gain.setValueAtTime(v,T+Math.max(at,dur-(o.rel??.03)));g.gain.linearRampToValueAtTime(0,T+dur);
 os.connect(g);g.connect(out);if(o.wet)g.connect(verb);os.start(T);os.stop(T+dur+.02);}catch(e){}
}
function noise(T,dur,o={}){
 if(!ac)return;try{const src=ac.createBufferSource();src.buffer=nbuf;
 const f=ac.createBiquadFilter();f.type=o.type||'bandpass';f.frequency.value=o.f||1000;f.Q.value=o.q??1;
 const g=ac.createGain(),v=o.vol??.1;g.gain.setValueAtTime(v,T);g.gain.exponentialRampToValueAtTime(.0001,T+dur);
 src.connect(f).connect(g).connect(out);src.start(T,Math.random()*1.5,dur+.05);}catch(e){}
}
const now=()=>ac?ac.currentTime:0;
function playBeat(b,T){
 if(!ac||mute)return;
 for(const [x,a,k] of transients(b)){
  const t=T+x;
  if(k===0){const lo=x===0||a<.4;tone(lo?115:155,t,lo?.11:.08,{to:lo?70:95,vol:.32*a});noise(t,lo?.09:.06,{type:'lowpass',f:lo?320:520,vol:.5*a});}
  else{noise(t,.03,{type:'bandpass',f:1500,q:2,vol:.45*a});tone(720,t,.025,{vol:.06*a});}
 }
 const m=b.m&&M[b.m];if(!m)return;
 const N=96,curve=new Float32Array(N);let first=-1,last=-1;
 for(let i=0;i<N;i++){const e=env(b,i/(N-1)*b.rr);curve[i]=Math.max(0,e*b.amp*m.snd.vol);if(e>0){if(first<0)first=i;last=i;}}
 if(first<0)return;
 const i0=Math.max(0,first-1),i1=Math.min(N-1,last+1),seg=curve.slice(i0,i1+1),t0=T+i0/(N-1)*b.rr,dur=(i1-i0)/(N-1)*b.rr;
 if(dur<.03)return;
 try{
  const g=ac.createGain();g.gain.setValueAtTime(0,t0);g.gain.setValueCurveAtTime(seg,t0,dur);g.connect(out);
  if(m.snd.osc){const os=ac.createOscillator(),lfo=ac.createOscillator(),lg=ac.createGain();os.type='triangle';os.frequency.value=m.snd.f;lfo.frequency.value=9;lg.gain.value=8;lfo.connect(lg).connect(os.frequency);os.connect(g);os.start(t0);lfo.start(t0);os.stop(t0+dur+.02);lfo.stop(t0+dur+.02);}
  else{const src=ac.createBufferSource();src.buffer=nbuf;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=m.snd.f;f.Q.value=m.snd.q;src.connect(f).connect(g);src.start(t0,Math.random()*1.5,dur+.02);}
 }catch(e){}
}
const ui=()=>{if(ac&&!mute)tone(1400,now(),.03,{vol:.025});};
function success(st,onbeat){if(!ac||mute)return;const T=now(),ns=[1047,1319,1568].concat(st>=3?[2093]:[]);ns.forEach((f,i)=>{tone(f,T+.03+i*.07,.3,{vol:.06,wet:1,rel:.22});tone(f/2,T+.03+i*.07,.18,{type:'triangle',vol:.02});});if(onbeat)[2637,3136].forEach((f,i)=>tone(f,T+.3+i*.05,.15,{vol:.04,wet:1}));}
function missSnd(){if(!ac||mute)return;const T=now();tone(220,T,.25,{type:'sawtooth',vol:.04,to:150});tone(165,T+.12,.35,{type:'sawtooth',vol:.04,to:110});}
function megaSnd(){if(!ac||mute)return;const T=now();[1568,1760,2093,2349,2637,3136].forEach((f,i)=>tone(f,T+.3+i*.06,.25,{vol:.045,wet:1,type:'triangle'}));}
function flatline(){if(!ac||mute)return;tone(988,now(),1.4,{vol:.06,rel:.3});}
const startJingle=()=>{if(!ac||mute)return;const T=now();tone(660,T,.12,{type:'triangle',vol:.06});tone(990,T+.13,.2,{type:'triangle',vol:.06,wet:1});};

/* ---------- State ---------- */
let state='menu',phase='gap',gt=0,last=0,beats=[],curM=null,modAmp=1,modClick=.55,Q=null,timeLeft=0,timeMax=1,
 saves=0,score=0,lives=3,streak=0,bestStreak=0,onbeats=0,locked=false,phaseLeft=1,recent=[],misses=[],pendingOver=false,
 best=store.get('best',0),sheetPaused=false,parts=[],megaLeft=0,okLeft=0,badLeft=0,lastBeatSeen=-1;
const hr=()=>Math.min(120,62+saves*2.4),rr=()=>60/hr(),sysOf=r=>.27+.11*r;
const tier=()=>saves>=15?3:saves>=6?2:1;

/* ---------- Beat generator ---------- */
function genBeats(){
 let lb=beats[beats.length-1];if(!lb){lb={t0:gt-1,rr:1};}
 while(lb.t0+lb.rr<gt+.45){
  const r=rr(),b={t0:lb.t0+lb.rr,rr:r,sys:sysOf(r),m:state==='menu'?null:curM,amp:modAmp,click:modClick,col:okLeft>0?'ok':badLeft>0?'bad':null,mega:megaLeft>0};
  beats.push(b);
  if(ac&&state==='play'&&ac.state==='running')playBeat(b,now()+(b.t0-gt));
  lb=b;
 }
 while(beats.length&&beats[0].t0+beats[0].rr<gt-6)beats.shift();
}
function beatAt(t){for(let i=beats.length-1;i>=0;i--)if(beats[i].t0<=t)return beats[i];return null;}

/* ---------- Questions ---------- */
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const rnd=a=>a[Math.floor(Math.random()*a.length)];
function manOK(k){return MAN[k].tier<=tier();}
function pickMurmur(){
 const t=tier();let pool=Object.keys(M).filter(k=>M[k].tier<=t&&!recent.includes(k));
 const w=pool.map(k=>M[k].tier===t&&t===2&&saves<14?2:1);
 let r=Math.random()*w.reduce((a,b)=>a+b,0),i=0;while((r-=w[i])>0)i++;
 const k=pool[i];recent.push(k);if(recent.length>3)recent.shift();return k;
}
function makeQ(mk){
 const m=M[mk],t=tier(),types=[['eff',t===1?.6:.35],['name',t===1?.4:.18]];
 if(t>=2)types.push(['which',.25],['loc',.18]);
 if(t>=3)types.push(['pearl',.3]);
 for(let tries=0;tries<12;tries++){
  let r=Math.random()*types.reduce((a,b)=>a+b[1],0),i=0;while((r-=types[i][1])>0)i++;
  const q=build(types[i][0],mk,m);if(q){q.m=mk;q.vig=rnd(m.vig);return q;}
 }
 return build('name',mk,m);
}
function build(type,mk,m){
 const effK=Object.keys(m.eff).filter(manOK);
 if(type==='eff'){
  if(!effK.length)return null;const k=rnd(effK),e=m.eff[k],mvp=e==='E'||e==='L';
  const opts=mvp?[{t:'Click earlier',sub:'murmur longer',ic:'early',col:'#7a3cc4',v:'E'},{t:'Click later',sub:'murmur shorter',ic:'late',col:'#7a3cc4',v:'L'}]
   :[{t:'Louder',sub:'murmur grows',ic:'up',col:'#1f7a4a',v:1},{t:'Softer',sub:'murmur fades',ic:'down',col:'#c41e2c',v:-1}];
  opts.forEach(o=>o.ok=o.v===e);
  return {type,k,q:MAN[k].verb+'. What happens?',opts,extra:0};
 }
 if(type==='which'){
  const mvp=m.eff[effK[0]]==='E'||m.eff[effK[0]]==='L';
  const dirs=mvp?[['E','click earlier'],['L','click later']]:[[1,'LOUDER'],[-1,'SOFTER']];
  const [d,word]=rnd(dirs),opp=mvp?(d==='E'?'L':'E'):-d;
  const yes=effK.filter(k=>m.eff[k]===d),no=shuffle(effK.filter(k=>m.eff[k]===opp));
  if(!yes.length||no.length<2)return null;const k=rnd(yes);
  const opts=shuffle([k,no[0],no[1]]).map(x=>({t:MAN[x].n,sub:MAN[x].mech.split(',')[0],ic:x,col:MAN[x].col,ok:x===k,man:x}));
  return {type,k,d,q:'Which maneuver makes it '+(mvp?'<u>'+word+'</u>':word)+'?',opts,extra:1};
 }
 if(type==='name'){
  const ds=shuffle(m.conf.filter(k=>M[k].tier<=tier())).slice(0,2);
  while(ds.length<2){const k=rnd(Object.keys(M));if(k!==mk&&!ds.includes(k)&&M[k].tier<=tier())ds.push(k);}
  const opts=shuffle([mk,...ds]).map(x=>({t:M[x].s==='Innocent'?'Innocent':M[x].s,sub:M[x].n,ic:'steth',col:COL[M[x].c],ok:x===mk,mm:x}));
  return {type,q:'Name this murmur.',opts,extra:1,hideName:1};
 }
 if(type==='loc'){
  const useRad=m.rad&&Math.random()<.5;
  if(useRad){const ds=shuffle(Object.keys(RAD).filter(r=>r!==m.rad)).slice(0,2);
   const opts=shuffle([m.rad,...ds]).map(r=>({t:'To '+RAD[r][0].replace('the ',''),sub:'radiation',ic:'pin',col:'#c41e2c',ok:r===m.rad}));
   return {type,rad:1,q:'Where does this murmur radiate?',opts,extra:1,hideRad:1};}
  const ds=shuffle(Object.keys(LOC).filter(l=>l!==m.loc)).slice(0,2);
  const opts=shuffle([m.loc,...ds]).map(l=>({t:LOC[l][0],sub:LOC[l][1].split(',')[1]||'',ic:'pin',col:'#c41e2c',ok:l===m.loc}));
  return {type,q:'Where is it loudest?',opts,extra:1,hideLoc:1};
 }
 if(type==='pearl'){
  const p=rnd(m.pearls);const opts=shuffle([p[1],...p[2]]).map(s=>({t:s,sub:'',ic:'rx',col:COL[m.c],ok:s===p[1],small:1}));
  return {type,p,q:p[0],opts,extra:3};
 }
 return null;
}

/* ---------- Rendering helpers ---------- */
const dn=(txt,attr)=>`<button class="dn" ${attr}>${txt}</button>`;
const mLink=k=>dn(M[k].s==='Innocent'?'innocent murmur':M[k].s,`data-m="${k}"`);
const kLink=k=>dn(MAN[k].n,`data-k="${k}"`);
function renderOpts(){
 const o=Q?Q.opts:[],two=o.length===2;
 $('opts').className='opts'+(two?' two':'');
 const n=two?2:3;let h='';
 for(let i=0;i<n;i++){const x=o[i];
  if(!x){h+=`<button class="opt" disabled style="--c:var(--line)"><kbd>${i+1}</kbd><strong>—</strong><em>&nbsp;</em></button>`;continue;}
  h+=`<button class="opt" style="--c:${x.col}" data-i="${i}" ${locked?'disabled':''}><kbd>${i+1}</kbd><span class="ic">${ICON[x.ic]||''}</span><strong${x.small?' style="font-size:clamp(15px,1.9vw,19px);line-height:1.15"':''}>${x.t}</strong>${x.sub?`<em>${x.sub}</em>`:''}</button>`;}
 $('opts').innerHTML=h;
}
function hud(){
 $('score').textContent=score;$('streak').textContent=streak;$('lives').textContent='♥'.repeat(lives)+'♡'.repeat(Math.max(0,3-lives));
 $('best').textContent='Best: '+best;$('hr').textContent=Math.round(hr());
 $('combo').textContent=streak>=3?'×'+mult()+' · '+streak+' streak':'';
}
const mult=()=>1+Math.floor(streak/5);
function setCtx(top,q){$('ctx').innerHTML=`<small>${top}</small><b>${q}</b>`;}
function setTag(){
 if(!Q||state!=='play'){$('tag').textContent='';return;}
 const m=M[Q.m];
 $('tag').textContent=(Q.hideName||!$('optNames').checked)?'Murmur ?':m.n;
}
function logLine(cls,html){const ul=$('log');if(ul.firstElementChild?.classList.contains('empty'))ul.innerHTML='';const li=document.createElement('li');li.className=cls;li.innerHTML=html;ul.prepend(li);while(ul.children.length>60)ul.lastElementChild.remove();}
function stamp(html,col){const s=$('stamp');s.style.color=col;s.innerHTML=html;s.classList.remove('on');void s.offsetWidth;s.classList.add('on');}
function flash(c){const f=$('flash');f.className='';void f.offsetWidth;f.className=c;}

/* ---------- Game flow ---------- */
function start(){
 audio();if(ac&&ac.state!=='running')ac.resume().catch(()=>{});
 ['ovMenu','ovOver','ovDeck'].forEach(i=>$(i).classList.remove('on'));$('ovPause').classList.remove('on');
 state='play';phase='gap';phaseLeft=1.2;saves=0;score=0;lives=3;streak=0;bestStreak=0;onbeats=0;misses=[];recent=[];curM=null;Q=null;modAmp=1;modClick=.55;pendingOver=false;locked=false;megaLeft=0;
 $('log').innerHTML='<li class="empty">Saves and misses land here. Tap the strip anytime to pause.</li>';
 chestOpts={m:null};drawChest();setCtx('Normal S1, S2.','Next patient coming in…');renderOpts();setTag();hud();startJingle();snap();
}
function nextCase(){
 const mk=pickMurmur();Q=makeQ(mk);curM=mk;modAmp=1;modClick=.55;locked=false;okLeft=0;badLeft=0;
 const beatsN=Math.max(4,8-Math.floor(saves/5))+Q.extra+(!$('optNames').checked&&Q.type==='eff'?1:0);
 timeMax=timeLeft=beatsN*rr();phase='case';
 chestOpts={m:mk,hideLoc:!!Q.hideLoc,hideRad:!!Q.hideRad||!!Q.hideLoc};drawChest();
 const showName=$('optNames').checked&&!Q.hideName;
 setCtx(showName?Q.vig+' · '+M[mk].desc:Q.vig+' · listen and look',Q.q);
 renderOpts();setTag();hud();
}
function answer(i){
 if(state!=='play'||phase!=='case'||locked||!Q)return;const o=Q.opts[i];if(!o)return;
 resolve(o.ok,i);
}
function nearBeat(){let d=9;for(const b of beats){d=Math.min(d,Math.abs(gt-b.t0));}return d;}
function resolve(ok,i){
 locked=true;const m=M[Q.m],btns=[...$('opts').children];
 Q.opts.forEach((o,j)=>{const b=btns[j];if(!b)return;b.disabled=true;if(o.ok)b.classList.add('right');else if(j===i)b.classList.add('wrong');});
 const onbeat=ok&&nearBeat()<.11;
 if(ok){
  saves++;streak++;bestStreak=Math.max(bestStreak,streak);const pts=100*mult()+(onbeat?50:0);score+=pts;if(onbeat)onbeats++;
  success(streak,onbeat);flash('g');burst();okLeft=1.5*rr();
  if(onbeat){const p=$('beatpop');p.classList.remove('on');void p.offsetWidth;p.classList.add('on');}
  if(streak%5===0){megaLeft=3*rr();megaSnd();const bn=$('banner');bn.textContent=streak+' in a row! ×'+mult();bn.classList.remove('on');void bn.offsetWidth;bn.classList.add('on');}
  logLine('save','✓ '+saveText());
 }else{
  lives--;streak=0;missSnd();flash('r');badLeft=1.5*rr();const mon=$('mon');mon.classList.remove('shake');void mon.offsetWidth;mon.classList.add('shake');
  logLine('miss',(i<0?'<b>Too slow.</b> ':'')+missText(i));misses.push({m:Q.m,html:missText(i)});
  if(lives<=0)pendingOver=true;
 }
 // Demonstrate the answer on the next beats
 let col=ok?'#1f7a4a':'#c41e2c';
 if(Q.k){const e=m.eff[Q.k];
  if(e===1)modAmp=1.8;else if(e===-1)modAmp=.3;else if(e==='E')modClick=.28;else if(e==='L')modClick=.8;
  const w=e===1?'LOUDER':e===-1?'SOFTER':e==='E'?'CLICK EARLIER':'CLICK LATER';
  stamp(`${MAN[Q.k].n.toUpperCase()} → ${w}<small>${MAN[Q.k].mech}</small>`,col);
 }else{const L=LOC[m.loc];stamp(`${m.n.toUpperCase()}<small>${L[0]}${m.rad?' → '+RAD[m.rad][0]:''} · ${m.desc.toLowerCase()}</small>`,col);
  chestOpts={m:Q.m};drawChest();}
 $('tag').textContent=m.n;
 phase='after';phaseLeft=(ok?2:2.6)*rr();hud();
}
function effWord(e){return e===1?'louder':e===-1?'softer':e==='E'?'click earlier (murmur longer)':'click later (murmur shorter)';}
function why(mk,k){const m=M[mk];return m.why?.[k]||MAN[k].mech.toLowerCase();}
function saveText(){
 const m=M[Q.m];
 if(Q.k)return `${kLink(Q.k)} → ${mLink(Q.m)} ${effWord(m.eff[Q.k])}${fl(Q.m,Q.k)}`;
 if(Q.type==='name')return `${mLink(Q.m)}: ${m.desc.toLowerCase()}`;
 if(Q.type==='loc')return `${mLink(Q.m)}: ${LOC[m.loc][0]}${m.rad?' → '+RAD[m.rad][0]:''}`;
 return `${mLink(Q.m)}: ${Q.p[1]}`;
}
function missText(i){
 const m=M[Q.m],picked=i>=0?Q.opts[i]:null;
 if(Q.type==='eff'){const e=m.eff[Q.k];return `${kLink(Q.k)} makes ${mLink(Q.m)} <b>${effWord(e)}</b>${fl(Q.m,Q.k)}: ${why(Q.m,Q.k)}.`;}
 if(Q.type==='which'){const same=Object.keys(m.eff).filter(k=>m.eff[k]===Q.d&&manOK(k));
  return `${mLink(Q.m)} ${effWord(Q.d)} with ${same.map(kLink).join(', ')}.`+(picked?` ${kLink(picked.man)} does the opposite${fl(Q.m,picked.man)}.`:'');}
 if(Q.type==='name')return `That was ${mLink(Q.m)}: ${m.desc.toLowerCase()} at ${LOC[m.loc][0]}.`+(picked?` Not ${mLink(picked.mm)}.`:'');
 if(Q.type==='loc')return `${mLink(Q.m)} is loudest at ${LOC[m.loc][1].split(',')[0].toLowerCase()} (${LOC[m.loc][0]})`+(m.rad?` and radiates to ${RAD[m.rad][0]}.`:', no classic radiation.');
 return `${mLink(Q.m)}: ${Q.p[0]} <b>${Q.p[1]}</b>.`;
}
function pause(){
 if(state==='play'){state='paused';$('ovPause').classList.add('on');if(ac)ac.suspend().catch(()=>{});}
 else if(state==='paused'){state='play';$('ovPause').classList.remove('on');if(ac)ac.resume().catch(()=>{});}
}
function gameOver(){
 state='over';phase='gap';Q=null;curM=null;locked=false;renderOpts();setTag();flatline();
 if(score>best){best=score;store.set('best',best);}snap();hud();
 const seen=new Set(),uniq=misses.filter(x=>{if(seen.has(x.html))return false;seen.add(x.html);return true;});
 $('ovOver').innerHTML=`<h2>${saves?'Shift over':'Code blue'}: ${score} points</h2>
 <p>${saves} saves · longest streak ${bestStreak} · ${onbeats} answers on the beat · best score ${best}</p>
 <div class="row"><button class="btn go" id="bAgain">Play again (Space)</button><button class="btn" id="bDeck3">Murmur deck</button></div>
 ${uniq.length?'<h3>Review your misses</h3>'+uniq.map(x=>`<div class="card" style="--c:${COL[M[x.m].c]}"><p>${x.html}</p></div>`).join(''):''}`;
 $('ovOver').classList.add('on');$('ovOver').scrollTop=0;
 chestOpts={m:null};drawChest();setCtx('Normal S1, S2.','Round over.');
}

/* ---------- Particles ---------- */
function burst(){const W=cvW(),H=cvH();for(let i=0;i<26;i++)parts.push({x:W-30,y:H*.7,vx:-Math.random()*260-40,vy:(Math.random()-.6)*300,l:.9,c:['#c41e2c','#1f7a4a','#2a5db0','#ffb300','#7a3cc4'][i%5]});}

/* ---------- Canvas ---------- */
const cv=$('cv'),ctx=cv.getContext('2d');let dpr=1;
const cvW=()=>cv.clientWidth,cvH=()=>cv.clientHeight;
function resize(){dpr=Math.min(2,window.devicePixelRatio||1);cv.width=cvW()*dpr;cv.height=cvH()*dpr;}
const ro=new ResizeObserver(resize);ro.observe(cv);
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
function ecgV(b,t){
 const r=t-(b.t0-.03),g=(c,w,a)=>a*Math.exp(-(((r-c)/w)**2));
 return g(-.12,.025,.12)+g(-.005,.008,-.12)+g(.015,.009,1)+g(.04,.01,-.25)+g(b.sys-.06,.045,.28);
}
function draw(){
 const W=cvW(),H=cvH();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
 const win=W<500?2.6:3.4,sp=W/win,off=(gt*sp)%30;
 // grid
 ctx.lineWidth=1;ctx.strokeStyle='rgba(196,30,44,.07)';ctx.beginPath();
 for(let x=-((gt*sp)%6);x<W;x+=6){ctx.moveTo(x,0);ctx.lineTo(x,H);}for(let y=0;y<H;y+=6){ctx.moveTo(0,y);ctx.lineTo(W,y);}ctx.stroke();
 ctx.strokeStyle='rgba(196,30,44,.18)';ctx.beginPath();
 for(let x=-off;x<W;x+=30){ctx.moveTo(x,0);ctx.lineTo(x,H);}for(let y=0;y<H;y+=30){ctx.moveTo(0,y);ctx.lineTo(W,y);}ctx.stroke();
 const y0=H*.2,sE=H*.14,y1=H*.66,sP=H*.27;
 ctx.fillStyle='#c41e2c';ctx.font='600 13px Barlow Condensed, sans-serif';ctx.fillText('II',8,y0-sE*.9);ctx.fillText('PCG',8,y1-sP-4);
 // ECG
 ctx.strokeStyle='#1d1a18';ctx.lineWidth=1.8;ctx.lineJoin='round';ctx.beginPath();
 for(let x=0;x<=W;x+=1.5){const t=gt-(W-x)/sp,b=beatAt(t+.17),v=b?ecgV(b,t):0;x?ctx.lineTo(x,y0-v*sE):ctx.moveTo(x,y0-v*sE);}
 ctx.stroke();
 // PCG baseline
 ctx.strokeStyle='rgba(29,26,24,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,y1);ctx.lineTo(W,y1);ctx.stroke();
 // PCG per beat
 for(const b of beats){
  const xa=W-(gt-b.t0)*sp,xb=W-(gt-b.t0-b.rr)*sp;if(xb<0||xa>W)continue;
  const m=b.m&&M[b.m],trs=transients(b);
  let col=b.col==='ok'?'#1f7a4a':b.col==='bad'?'#c41e2c':'#1d1a18';
  if(b.mega){const g=ctx.createLinearGradient(xa,0,xb,0);['#ff3b3b','#ffb300','#3bd16f','#3b82ff','#c04bff'].forEach((c,i)=>g.addColorStop(i/4,c));col=g;}
  // murmur
  if(m){ctx.strokeStyle=col;ctx.globalAlpha=.75;ctx.lineWidth=1.2;ctx.beginPath();
   const fq=m.snd.osc?60:m.snd.f/6;
   for(let x=Math.max(0,Math.floor(xa));x<Math.min(W,xb);x+=1.5){const t=gt-(W-x)/sp,e=env(b,t-b.t0);if(e<=0)continue;
    const a=Math.min(1.05,e*b.amp*m.vis)*sP*(m.snd.osc?.55+.45*Math.abs(Math.sin(t*fq)):.3+.7*hash(Math.floor(t*fq*20)));
    ctx.moveTo(x,y1-a);ctx.lineTo(x,y1+a);}
   ctx.stroke();ctx.globalAlpha=1;}
  // heart sounds
  ctx.strokeStyle=b.mega?col:'#1d1a18';ctx.lineWidth=2.2;ctx.beginPath();
  for(const [x0,a,k] of trs){const xc=xa+x0*sp,w=(k?.012:.035)*sp;if(xc<-w||xc>W+w)continue;
   for(let x=xc-w;x<=xc+w;x+=1.5){const u=(x-xc)/w,h=a*Math.exp(-(u*u)*3)*(k?.5:.6)*sP*(.6+.4*Math.abs(Math.sin(u*9)));ctx.moveTo(x,y1-h);ctx.lineTo(x,y1+h);}}
  ctx.stroke();
 }
 // write head
 ctx.fillStyle='rgba(251,246,236,.9)';ctx.fillRect(W-3,0,3,H);
 // particles
 for(const p of parts){ctx.globalAlpha=Math.max(0,p.l);ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,5,5);}ctx.globalAlpha=1;
}

/* ---------- Loop ---------- */
function loop(ts){
 const dt=Math.min(.1,(ts-last)/1000||0);last=ts;
 if(state!=='paused'&&!sheetPaused){
  gt+=dt;genBeats();
  if(okLeft>0)okLeft-=dt;if(badLeft>0)badLeft-=dt;if(megaLeft>0)megaLeft-=dt;
  $('screen').classList.toggle('mega',megaLeft>0);
  // beat cue
  const b=beatAt(gt);if(b&&b.t0!==lastBeatSeen){lastBeatSeen=b.t0;const h=$('heart');h.classList.add('beat');setTimeout(()=>h.classList.remove('beat'),110);const r=$('ring');if(r){r.classList.remove('p');r.getBoundingClientRect();r.classList.add('p');}}
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;p.l-=dt*1.1;}parts=parts.filter(p=>p.l>0);
  if(state==='play'){
   if(phase==='gap'){phaseLeft-=dt;if(phaseLeft<=0)nextCase();}
   else if(phase==='case'){timeLeft-=dt;if(timeLeft<=0){timeLeft=0;resolve(false,-1);}}
   else if(phase==='after'){phaseLeft-=dt;if(phaseLeft<=0){if(pendingOver)gameOver();else{phase='gap';curM=null;Q=null;modAmp=1;modClick=.55;phaseLeft=rr()*.9;renderOpts();setCtx('Normal S1, S2.','Next patient…');setTag();chestOpts={m:null};drawChest();}}}
  }
  const f=phase==='case'?timeLeft/timeMax:phase==='after'?0:1;
  $('timer').style.transform=`scaleX(${Math.max(0,f)})`;$('timer').style.background=f<.3&&phase==='case'?'#c41e2c':'#1d1a18';
  $('beatsLbl').textContent=phase==='case'?Math.ceil(timeLeft/rr())+' beats':'Beats';
 }
 draw();requestAnimationFrame(loop);
}

/* ---------- Cards ---------- */
function effLists(mk){const m=M[mk],g={};for(const k of MANORDER){const e=m.eff[k];if(e==null)continue;(g[e]=g[e]||[]).push(kLink(k)+fl(mk,k));}return g;}
function murmurCard(mk){
 const m=M[mk],L=LOC[m.loc],g=effLists(mk),mvp=m.sh==='late';
 return `<h2>${m.n}</h2><p class="cls">${m.desc}</p>
 <h4>Where</h4><p>${L[1]}${m.rad?', radiates to '+RAD[m.rad][0]:mk==='hcm'?', does not radiate to the carotids':''}.</p>
 <h4>Also</h4><p>${m.extra}</p>
 ${mvp?`<h4>Click earlier, longer murmur</h4><p>${(g.E||[]).join(', ')}</p><h4>Click later, shorter murmur</h4><p>${(g.L||[]).join(', ')}</p>`
  :`<h4>Louder with</h4><p>${(g[1]||[]).join(', ')||'—'}</p><h4>Softer with</h4><p>${(g[-1]||[]).join(', ')||'—'}</p>`}
 <h4>Step 1 and Step 2 pearls</h4><ul>${m.pearls.map(p=>`<li>${p[0]} <b>${p[1]}</b></li>`).join('')}</ul>
 ${[...FLAG].some(f=>f.startsWith(mk+'.'))?'<p class="note"><span class="flag">⚑</span> Less standard; check against UWorld.</p>':''}`;
}
function manCard(k){
 const a=MAN[k],up=[],down=[],e1=[],l1=[];
 for(const mk in M){const e=M[mk].eff[k],l=mLink(mk)+fl(mk,k);if(e===1)up.push(l);else if(e===-1)down.push(l);else if(e==='E')e1.push(l);else if(e==='L')l1.push(l);}
 return `<h2>${a.n}</h2><p class="cls">${a.mech}</p><p>${a.rule}</p>
 ${up.length?`<h4>Louder</h4><p>${up.join(', ')}</p>`:''}${down.length?`<h4>Softer</h4><p>${down.join(', ')}</p>`:''}
 ${e1.length?`<h4>Click earlier</h4><p>${e1.join(', ')}</p>`:''}${l1.length?`<h4>Click later</h4><p>${l1.join(', ')}</p>`:''}`;
}
function openSheet(html,col){
 $('sheetC').style.setProperty('--c',col);$('sheetC').innerHTML='<button class="x" id="sheetX" aria-label="Close">×</button>'+html;$('sheet').hidden=false;
 if(state==='play'&&!sheetPaused){sheetPaused=true;if(ac)ac.suspend().catch(()=>{});}
 $('sheetX').focus();
}
function closeSheet(){$('sheet').hidden=true;if(sheetPaused){sheetPaused=false;if(ac&&state==='play')ac.resume().catch(()=>{});}}
function onLink(e){const b=e.target.closest('.dn');if(!b)return false;e.stopPropagation();ui();
 if(b.dataset.m)openSheet(murmurCard(b.dataset.m),COL[M[b.dataset.m].c]);else if(b.dataset.k)openSheet(manCard(b.dataset.k),MAN[b.dataset.k].col);return true;}

function showDeck(){
 const cols=MANORDER;
 const cell=(mk,k)=>{const e=M[mk].eff[k];if(e==null)return '<td></td>';const c=e===1?'<span class="up">▲</span>':e===-1?'<span class="dn2">▼</span>':`<span class="sh">${e==='E'?'◀ early':'late ▶'}</span>`;return `<td>${c}${fl(mk,k)}</td>`;};
 $('ovDeck').innerHTML=`<div class="row" style="margin-top:0;justify-content:space-between"><h2 style="margin:0">Murmur deck</h2><button class="btn" id="bDeckClose">Close (Esc)</button></div>
 <h3>Maneuver cheat sheet</h3><p>▲ louder, ▼ softer. For MVP: when the click comes. Tap any name for its card.</p>
 <div class="scroll"><table class="cs"><thead><tr><th>Murmur</th>${cols.map(k=>`<th>${MAN[k].n}</th>`).join('')}</tr></thead>
 <tbody>${Object.keys(M).map(mk=>`<tr><td>${mLink(mk)}</td>${cols.map(k=>cell(mk,k)).join('')}</tr>`).join('')}</tbody></table></div>
 <h3>Rules of thumb</h3><div class="deck">${cols.map(k=>`<div class="card" style="--c:${MAN[k].col}"><b>${kLink(k)}</b><p><i>${MAN[k].mech}.</i> ${MAN[k].rule}</p></div>`).join('')}</div>
 <h3>Murmurs</h3><div class="deck">${Object.keys(M).map(mk=>{const m=M[mk];return `<div class="card" style="--c:${COL[m.c]}"><b>${mLink(mk)}</b> <small>${m.n}</small><p>${m.desc}. ${LOC[m.loc][0]}${m.rad?' → '+RAD[m.rad][0]:''}.</p></div>`;}).join('')}</div>
 <p class="note">Items marked <span class="flag">⚑</span> are less standard in review books. Check them against UWorld.</p>`;
 $('ovDeck').classList.add('on');$('ovDeck').scrollTop=0;
 if(state==='play')pause();
}
function closeDeck(){$('ovDeck').classList.remove('on');}

/* ---------- Input ---------- */
$('opts').addEventListener('click',e=>{const b=e.target.closest('.opt');if(b&&b.dataset.i)answer(+b.dataset.i);});
$('screen').addEventListener('click',e=>{if(e.target.id==='bQuit')return;if(state==='play'||state==='paused')pause();});
$('bQuit').addEventListener('click',e=>{e.stopPropagation();$('ovPause').classList.remove('on');if(ac)ac.resume().catch(()=>{});gameOver();});
$('log').addEventListener('click',onLink);
$('sheetC').addEventListener('click',e=>{if(e.target.id==='sheetX'){closeSheet();return;}onLink(e);});
$('sheetBg').addEventListener('click',closeSheet);
$('mon').addEventListener('click',e=>{if(onLink(e))return;const id=e.target.id;
 if(id==='bAgain')start();else if(id==='bDeck3')showDeck();else if(id==='bDeckClose')closeDeck();});
$('bStart').addEventListener('click',start);
$('bPause').addEventListener('click',()=>{if(state==='play'||state==='paused')pause();});
$('bDeck').addEventListener('click',showDeck);$('bDeck2').addEventListener('click',showDeck);
function toggleMute(){mute=!mute;store.set('mute',mute);if(out)out.gain.value=mute?0:.9;$('bMute').textContent='Sound: '+(mute?'off':'on');snap();}
$('bMute').textContent='Sound: '+(mute?'off':'on');$('bMute').addEventListener('click',toggleMute);
$('optNames').addEventListener('change',()=>{store.set('names',$('optNames').checked);setTag();snap();});
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'&&e.key!==' ')return;const k=e.key;
 if(k==='Escape'){if(!$('sheet').hidden)closeSheet();else if($('ovDeck').classList.contains('on'))closeDeck();else if(state==='play'||state==='paused')pause();return;}
 if(!$('sheet').hidden)return;
 if(['1','2','3'].includes(k)){answer(+k-1);e.preventDefault();return;}
 if(k===' '||k==='Enter'){
  if(k==='Enter'&&e.target.tagName==='BUTTON')return;
  if($('ovDeck').classList.contains('on'))return;
  if(e.target.tagName==='BUTTON'&&!['bStart','bAgain'].includes(e.target.id)&&state!=='play')return;
  e.preventDefault();
  if(state==='menu'||state==='over')start();else pause();return;}
 if(k==='p'||k==='P'){if(state==='play'||state==='paused')pause();return;}
 if(k==='m'||k==='M')toggleMute();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause();});

/* ---------- Keep settings across page updates ---------- */
function snap(){}
function boot(d){d=d||{};if(d.best>best)best=d.best;if(typeof d.mute==='boolean'){mute=d.mute;$('bMute').textContent='Sound: '+(mute?'off':'on');}
 const nm=typeof d.names==='boolean'?d.names:store.get('names',true);$('optNames').checked=nm;
 snap();resize();drawChest();renderOpts();hud();requestAnimationFrame(t=>{last=t;loop(t);});}
boot({});
}
