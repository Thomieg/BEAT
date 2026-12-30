// Home, the day's path, friends page and the grown-ups page.
import {E,Obj,add,del,spr,g,clear,run,load,wait,to,ez,squash,hop,bits,confetti,floaty,say,grid,land,step,draw,top} from './engine.js';
import * as snd from './sound.js'; const {fx}=snd;
import * as G from './games.js'; import {FRIENDS,NAMES,HATS,GAMES,LABEL,LV,S,save,wipe,level,hearts,today,shuf,pick,rnd} from './data.js';
const $=i=>document.getElementById(i);let scene=null;
function go(fn){scene=fn;clear();E.bg='day';snd.mood.v='day';Promise.resolve(fn()).catch(e=>{console.error(e);if(fn!==home)go(home)})}
E.onResize=()=>scene&&go(scene);
const btn=(n,x,y,s,f,o={})=>add(new Obj({img:'b-'+n,x,y,s,r:s*.52,z:100,tap:b=>{fx.tap();squash(b,.2);setTimeout(f,130)},...o}));
const bs=()=>Math.max(54,Math.min(84,Math.min(E.W,E.H)*.14));
function bars(stops,i){const s=bs();btn('home',s*.6+6,s*.6+6,s,()=>go(home));btn('ear',E.W-s*.6-6,s*.6+6,s,()=>{if(E.ask)E.ask.again();else if(E.lastSaid&&!E.want)snd.speak(E.lastSaid)});
  if(stops)add(new Obj({z:99,draw(){const n=stops.length,w=Math.min(34,(E.W-s*2.6)/n),x0=E.W/2-(n-1)*w/2;g.fillStyle='rgba(255,251,232,.75)';g.beginPath();g.roundRect(x0-w*.75,s*.6+6-w*.62,n*w+w*.5,w*1.24,w*.62);g.fill();for(let k=0;k<n;k++){if(k<i)spr('u-star',x0+k*w,s*.6+6,w*1.0);else{g.fillStyle=k===i?'#ff8a2b':'#d9c3a0';g.beginPath();g.arc(x0+k*w,s*.6+6,w*(k===i?.26+.05*Math.sin(E.t*5):.17),0,7);g.fill()}}}}))}
// ---- home
let greeted=false;
async function home(){
  const W=E.W,H=E.H,l=land();
  add(new Obj({img:'logo',x:l?W*.7:W/2,y:l?H*.2:H*.135,s:l?Math.min(W*.5,H*.72):Math.min(W*.92,H*.52),bob:.008,z:6}));
  const m=G.putMo(l?{x:W*.27,y:H*.95,s:Math.min(W*.5,H*.98)}:{x:W/2,y:H*.62,s:Math.min(W*.86,H*.44)});m.face='wave';
  let tk=0;m.tap=()=>{fx.boing();squash(m,.12);tk++;m.face=pick(['happy','think','yum','yuck']);floaty('u-heart',m.x+(Math.random()-.5)*m.s*.5,m.y-m.s*.8,38);if(S.hats.length>1&&tk%2===0){S.hat=S.hats[(S.hats.indexOf(S.hat)+1)%S.hats.length];save();fx.pop()}if(tk%4===1)say(pick(['tickle1','tickle2']));clearTimeout(m.q);m.q=setTimeout(()=>m.face='idle',1100)};
  const px=l?W*.7:W/2,py=l?H*.55:H*.685,ps=Math.min(l?H*.33:W*.36,190,H*.2+40);const p=btn('play',px,py,ps,()=>S.age?go(day):go(age),{bob:.035});
  const A=l?{x:W*.47,y:H*.75,w:W*.46,h:H*.2}:{x:W*.03,y:H*.79,w:W*.94,h:H*.15};const Q=grid(4,A.x,A.y,A.w,A.h,150);
  GAMES.forEach((k,i)=>{const s=Q[i].s*.94;add(new Obj({x:Q[i].x,y:Q[i].y,s,r:s*.5,z:20,tap:o=>{fx.pop();squash(o,.2);setTimeout(()=>{if(!S.age)go(age);else go(()=>free(k))},150)},draw(){spr('s-'+i,this.x,this.y,this.s,{sx:this.sx,sy:this.sy});G.icon(k,this.x,this.y,this.s*.82*this.sx)}}))});
  const s=bs();if(Object.keys(S.friends).length)btn('book',s*.6+6,s*.6+6,s,()=>go(book));
  add(new Obj({img:'b-gear',x:W-s*.5-6,y:s*.5+6,s:s*.8,r:s*.5,z:100,a:.95,tap:()=>{fx.tap();E.hold=performance.now()}}));
  add(new Obj({z:101,draw(){if(!E.hold)return;const t=(performance.now()-E.hold)/1500;if(!E.held){E.hold=0;capt('Grown-ups: press and hold');return}g.strokeStyle='#ff8a2b';g.lineWidth=7;g.lineCap='round';g.beginPath();g.arc(W-s*.5-6,s*.5+6,s*.42,-1.57,-1.57+6.28*Math.min(1,t));g.stroke();if(t>=1){E.hold=0;E.held=null;grown()}}}));
  if(!greeted){greeted=true;const once=()=>{cv.removeEventListener('pointerup',once);if(scene===home&&!E.quiet)say(S.age?'back':'hello')};const cv=$('c');cv.addEventListener('pointerup',once)}
  await wait(1.6);if(m.face==='wave')m.face='idle';
}
function capt(t){const c=$('cap');c.textContent=t;c.className='on';clearTimeout(capt.q);capt.q=setTimeout(()=>c.className='',1800)}
// ---- how old are you
async function age(){
  bars();const m=G.putMo(),A=G.area(),Q=grid(5,A.x,A.y,A.w,A.h,E.H*.26);const cs=['#ff5a4d','#ff9d2e','#4fb848','#3f83ea','#b06be8'];
  [4,5,6,7,8].forEach((n,i)=>{const s=Q[i].s*.92;add(new Obj({x:Q[i].x,y:Q[i].y,s,r:s*.5,z:10,bob:.02,tap:o=>{fx.big();bits(o.x,o.y,30);squash(o,.3);S.age=n;S.lv={};S.run={};S.rough={};save();setTimeout(()=>go(day),700)},draw(){spr('u-star',this.x,this.y,this.s*1.15,{sx:this.sx,sy:this.sy,rot:.06*Math.sin(E.t*2+i)});g.fillStyle='#5a2f18';g.font=`800 ${s*.46}px "Baloo 2",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(n,this.x,this.y+s*.05)}}))});
  await say('hello');await say('age')}
// ---- free play: one game, two rounds
let hop2=0;async function free(k){for(let i=0;i<2;i++){if(i){clear()}bars(['a','b'],i);await G[k]()}go(home)}
// ---- a day with Mo
const dueFriend=skip=>{const n=Date.now(),a=Object.keys(S.friends).filter(c=>!skip.includes(c));return a.sort((x,y)=>{const X=S.friends[x],Y=S.friends[y],dx=X.due<=n,dy=Y.due<=n;return dy-dx||(dx?X.due-Y.due:X.box-Y.box)})[0]};
function newDay(){const left=NAMES.filter(c=>!S.friends[c]);if(S.eggDay!==today()){S.eggDay=today();S.eggs=0}const n=S.eggs<(S.age>5?4:2)?Math.min(left.length,S.age>5?2:1):0;const met=shuf(left).slice(0,n);const gs=shuf(GAMES);const st=[...met.map(c=>['egg',c]),[gs[0]],[gs[1]],['visit'],[gs[2]],[gs[3]],['visit'],['bed']];if(!n)st.unshift(['visit']);S.day={st,i:0,log:{met:[],ate:[],pots:{},first:gs[0],song:null},vis:[]};save()}
async function day(){
  E.quiet=true;if(!S.day||S.day.i>=S.day.st.length)newDay();
  for(;;){const D=S.day,i=D.i;if(i>=D.st.length)break;const[k,c]=D.st[i];clear();bars(D.st,i);
    if(k==='egg'){if(!D.log.met.includes(c)&&!S.friends[c])S.eggs++;await G.egg(D.log.met.includes(c)?null:D.log,c)}
    else if(k==='visit'){const f=dueFriend(D.vis)||dueFriend([]);if(f){await G.visit(f);D.vis.push(f)}}
    else if(k==='bed'){await G.bed(D.log);await hats();S.days++;D.i=99;save();break}
    else{await G[k](D.log)}
    D.i=i+1;save();fx.pop()}
  go(home)}
async function hats(){const m=G.mo,left=HATS.filter(h=>!S.hats.includes(h));if(left.length){const A=G.area(),o=left.slice(0,3),Q=grid(o.length,A.x,A.y,A.w,A.h,E.H*.3);const O=o.map((h,i)=>add(new Obj({h,img:'h-'+h,x:Q[i].x,y:Q[i].y,s:Q[i].s*.95,r:Q[i].s*.5,bob:.02,z:10,sx:.01,sy:.01})));O.forEach(q=>to(q,{sx:1,sy:1},.4,ez.back));fx.big();await say('hat',0);const r=await G.ask(O,()=>true,{prompt:'hat'});O.forEach(q=>q!==r.hit&&to(q,{sx:0,sy:0},.3));r.hit.z=60;await to(r.hit,{x:m.x,y:m.y-m.s*.82,s:m.s*.42},.5);del(r.hit);S.hats.push(r.hit.h);S.hat=r.hit.h;save();fx.boing();m.face='happy';squash(m,.15);confetti(80);await say('hatyes')}
  else{fx.big();confetti(90);m.face='happy';await wait(1)}
  m.face='sleep';await say('night');fx.snore();await wait(2.2)}
// ---- friends page
async function book(){
  E.bg='noon';const s=bs();btn('home',s*.6+6,s*.6+6,s,()=>go(home));G.putMo({x:-999});const Q=grid(12,E.W*.03,s*1.3,E.W*.94,E.H-s*1.3-44,220);
  NAMES.forEach((c,i)=>{const q=Q[i],k=new G.Kid(c,{x:q.x,y:q.y+q.s*.3,s:q.s*.74,z:10}),have=!!S.friends[c],h=hearts(c);k.crown=h===3;const d=k.draw;
    k.draw=function(){spr('s-'+i%4,q.x,q.y,q.s*.98);if(have){d.call(this);for(let j=0;j<3;j++)spr(j<h?'u-heart':'u-heart0',q.x+(j-1)*q.s*.19,q.y+q.s*.37,q.s*.2)}else{g.fillStyle='rgba(255,251,232,.85)';g.font=`800 ${q.s*.5}px "Baloo 2",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('?',q.x,q.y+q.s*.03)}};
    k.hit=(x,y)=>Math.abs(x-q.x)<q.s*.5&&Math.abs(y-q.y)<q.s*.5?1:1e9;
    k.tap=()=>{if(have){k.pose=2;hop(k,.15);say('hi-'+c).then(()=>k.pose=0)}else{fx.boing();say('mystery')}};add(k)});await say('book')}
// ---- grown-ups
function grown(){E.paused=true;snd.hush();const p=$('grown');p.hidden=false;p.scrollTop=0;paint()}
function paint(){$('ages').innerHTML=[4,5,6,7,8].map(n=>`<button id="age${n}" aria-pressed="${S.age===n}">${n}</button>`).join('');[4,5,6,7,8].forEach(n=>$('age'+n).onclick=()=>{S.age=n;S.lv={};S.run={};S.rough={};save();paint()});
  for(const[k,t]of[['voice','Voice'],['music','Music']]){const b=$('t-'+k);b.textContent=`${t}: ${S[k]?'on':'off'}`;b.setAttribute('aria-pressed',S[k]);b.onclick=()=>{S[k]=snd.opt[k]=!S[k];save();paint()}}
  const met=Object.keys(S.friends),kept=met.filter(c=>hearts(c)===3);const best={hide:n=>`Best: tracked ${n} hidden friends`,snack:n=>`Best: ${n} snacks from memory`,song:n=>`Best: a song of ${n} notes`,sneak:n=>`Best: spotted the change among ${n}`};
  $('stats').innerHTML=GAMES.map(k=>{const L=S.age?level(k):0;return`<div class="bar"><span>${LABEL[k]}</span><div><i><s style="width:${(L+1)*10}%"></s></i><span class="small">Level ${L+1} of 10. ${S.best[k]?best[k](S.best[k])+' with no mistakes.':'No clean round yet.'}</span></div></div>`}).join('')+`<p>${S.days} ${S.days===1?'day':'days'} finished with Mo. ${met.length} of 12 friends met, ${kept.length} remembered on a later day.</p>`+(met.length?`<p class="small">Ask your child: what does each friend love? ${met.map(c=>FRIENDS[c][0]+' ('+({icecream:'ice cream',sock:'stinky socks',boot:'old boots'}[FRIENDS[c][1]]||FRIENDS[c][1])+')').join(', ')}.</p>`:'')}
$('gx').onclick=()=>{snd.unlock();$('grown').hidden=true;E.paused=false;go(home)};
$('reset').onclick=e=>{const b=e.currentTarget;if(b.dataset.sure){wipe();snd.opt.voice=snd.opt.music=true;delete b.dataset.sure;b.textContent='Erased';paint()}else{b.dataset.sure=1;b.textContent='Tap again to erase everything';setTimeout(()=>{delete b.dataset.sure;b.textContent='Erase all progress'},4000)}};
// ---- start
snd.opt.voice=S.voice;snd.opt.music=S.music;
window.__mo={E,S:()=>S,go,home,day,book,free,age,G,step,draw,grown};
await load(k=>$('bar').style.width=k*100+'%');try{await Promise.race([document.fonts.load('800 40px "Baloo 2"'),new Promise(r=>setTimeout(r,1500))])}catch{}
run();go(home);$('load').className='off';
