// The rounds. Each is an async story: it awaits speech, tweens and taps from the engine.
import {E,Obj,add,del,spr,g,shadow,wait,to,ez,squash,hop,shakeNo,fly,bits,confetti,floaty,say,grid,land,curtainStrip,top} from './engine.js';
import * as snd from './sound.js'; const {fx}=snd;
import {FRIENDS,NAMES,FOODS,POTS,LV,S,level,result,remembered,hearts,rnd,pick,shuf,save} from './data.js';
export const YES=['yes1','yes2','yes3','yes4','yes5'], NO=['no1','no2','no3'];
// ---- Mo
export class Mo extends Obj{constructor(p){super({ay:.94,face:'idle',bob:.012,shadow:.33,z:5,...p})}
  draw(){const nap=this.face==='idle'&&(E.t+this.ph)%4.3<.14;this.img='m-'+(this.face==='chew'?(Math.floor(E.t*6)%2?'chew':'idle'):nap?'blink':this.face);super.draw();
    if(S.hat&&!this.bare){const f=Math.floor((E.t+this.ph)*12)/12,b=Math.sin(f*3)*this.bob;spr('h-'+S.hat,this.x+this.dx,this.y+this.dy-this.s*.725*this.sy*(1+b),this.s*.4,{ay:.7,sx:this.sx,rot:-.06})}}
  hit(x,y){const cy=this.y-this.s*.42;return Math.hypot(x-this.x,y-cy)<this.s*.4?Math.hypot(x-this.x,y-cy)+30:1e9}}
export let mo; export function putMo(o={}){const l=land(),W=E.W,H=E.H;const d=l?{x:W*.21,y:H*.93,s:Math.min(W*.4,H*.74)}:{x:W*.5,y:H*.545,s:Math.min(W*.78,H*.35)};mo=add(new Mo({...d,...o}));return mo}
export const area=()=>land()?{x:E.W*.41,y:E.H*.17,w:E.W*.57,h:E.H*.72}:{x:E.W*.03,y:E.H*.57,w:E.W*.94,h:E.H*.365};
export async function cheer(big){mo.face='happy';if(big){fx.big();confetti()}hop(mo,.1);await wait(.1)}
export const calmMo=()=>{mo.face='idle'};
export class Kid extends Obj{constructor(c,p){super({c,ay:.92,bob:.02,shadow:.27,pose:0,...p})}
  draw(){const n=this.pose===2?2:(E.t+this.ph*3)%3.7<.13?1:0;this.img=`c-${this.c}-${n}`;super.draw();if(this.crown)spr('h-crown',this.x+this.dx,this.y+this.dy-this.s*(.92-top('c-'+this.c+'-0')-.035)*this.sy,this.s*.34,{ay:.76})}}
// ---- the thought bubble: pictures of what Mo is talking about
export function bubble(items,o={}){const l=land(),m=mo;const w=o.w||Math.min(E.W*(l?.38:.86),Math.max(150,Math.min(E.W*.2,96)*items.length+90)),h=w>300?Math.min(w*.4,150):w*.62;
  const y=o.y??Math.max(h*.5+(l?6:58),m.y-m.s*.86-h*.32);const b=add(new Obj({x:o.x??Math.min(E.W-w/2-6,Math.max(w/2+6,m.x)),y,z:50,s:w,a:1,sx:.2,sy:.2,w,h,items,n:o.n??items.length}));
  b.draw=function(){if(this.a<.02)return;g.save();g.translate(this.x,this.y);g.scale(this.sx,this.sy);g.globalAlpha*=this.a;spr('u-bubble',0,0,this.w*1.14,{sy:this.h/this.w*1.75});const k=grid(this.items.length,-this.w*.44,-this.h*.4,this.w*.88,this.h*.8,this.h*.74);this.items.forEach((n,i)=>{if(i<this.n)spr(n,k[i].x,k[i].y,k[i].s*(n[0]==='c'?1.12:.98))});g.restore()};
  to(b,{sx:1,sy:1},.4,ez.back);return b}
export async function popAway(b){await to(b,{sx:.1,sy:.1,a:0},.25,ez.in);del(b)}
// ---- one question: waits for right taps, gives hints, never fails
export function ask(list,right,o={}){let miss=0,busy=false,idle=0,shown=false;E.want=list.find(right);
  E.ask={again:()=>{idle=0;return o.again?o.again():o.prompt&&say(o.prompt)}};
  return new Promise(res=>{
    const tick=dt=>{idle+=dt;if(idle>9){idle=0;list.forEach((q,i)=>q.tap&&wait(i*.07).then(()=>squash(q,.12)));E.ask&&E.ask.again()}else if(shown&&Math.floor(idle*1.1)!==Math.floor((idle-dt)*1.1))hop(E.want||{},.18)};E.over.push(tick);
    const end=q=>{E.over=E.over.filter(f=>f!==tick);list.forEach(v=>v.tap=null);E.want=null;E.ask=null;res({hit:q,miss})};
    list.forEach(q=>q.tap=async()=>{if(busy)return;idle=0;snd.hush();fx.tap();
      if(right(q)){busy=true;end(q);return}
      busy=true;miss++;o.wrong&&o.wrong(q);fx.no();shakeNo(q);if(mo&&!o.keepFace)mo.face='think';
      if(miss===2&&o.hint){await say(pick(NO));await o.hint()}
      else if(miss>=3&&!shown){shown=true;await say('show',0)}else await say(pick(NO),0);
      if(mo&&!o.keepFace)mo.face=o.face||'idle';busy=false})})}
const praise=()=>say(pick(YES));
// ================================================================ hide and seek
class Pot extends Obj{constructor(p){super({ay:.8,lift:1.4,up:0,kid:null,shadow:.36,...p})}
  draw(){const s=this.s,x=this.x+this.dx,y=this.y+this.dy;shadow(x,this.y,s*.36);const q={ay:.8,sx:this.sx,sy:this.sy,rot:this.wob*Math.sin(E.t*26)};spr('p-'+this.c,x,y,s,q);
    const ry=y-s*.515*this.sy,rw=s*.31,rh=s*.095;
    if(this.kid&&this.up>.02){g.save();g.beginPath();g.moveTo(x-s*2,-999);g.lineTo(x-s*2,ry);g.lineTo(x-rw,ry);g.ellipse(x,ry,rw,rh,0,Math.PI,0,true);g.lineTo(x+s*2,ry);g.lineTo(x+s*2,-999);g.clip();
      const ks=s*.88;spr(`c-${this.kid}-${this.sing?2:0}`,x,ry+rh+ks*(.86-.82*this.up),ks,{ay:.92,sx:1+.02*Math.sin(E.t*5)});g.restore()}
    if(this.junk&&this.ju>.02)spr('f-'+this.junk,x,ry-s*.45*this.ju,s*.5,{a:Math.min(1,this.ju*2)});
    const L=this.lift;spr('l-'+this.c,x+(L>1?0:L*s*.12),ry-s*.02-L*s*(L>1?1.6:.55),s,{ay:.62,a:L>1?Math.max(0,1-(L-1)*2.5):1,rot:L>1?0:L*.35,sx:this.sx})}
  hit(x,y){const d=Math.hypot(x-this.x,y-(this.y-this.s*.3));return d<this.s*.5?d:1e9}}
export async function hide(log){
  const L=level('hide'),T=LV.hide,n=T.pots[L],k=T.kids[L];E.bg='day';putMo();const A=area(),G=grid(n,A.x,A.y,A.w,A.h,E.H*.34);const cs=shuf(POTS).slice(0,n),kids=shuf(NAMES).slice(0,k);snd.preload([...kids.map(c=>'where-'+c),...YES,...NO,'peek','all','move']);
  const pots=G.map((p,i)=>add(new Pot({x:p.x,y:p.y+p.s*.34,s:p.s*.98,c:cs[i],a:1,sx:.01,sy:.01,z:10})));pots.forEach((p,i)=>{to(p,{sx:1,sy:1},.45+i*.05,ez.back)});fx.pop();
  await say('hide');const spots=shuf(pots).slice(0,k);
  for(let i=0;i<k;i++){const p=spots[i],o=add(new Kid(kids[i],{x:Math.random()<.5?-60:E.W+60,y:p.y,s:p.s*.95,z:40}));fx.whoosh();o.pose=2;await fly(o,p.x,p.y-p.s*.4,L>5?.45:.62,p.s*.9);del(o);p.kid=kids[i];p.up=1;fx.plop();squash(p,.2);await wait(L>5?.25:.5);await to(p,{up:0},.35)}
  await wait(.15);fx.slide();await Promise.all(pots.map((p,i)=>to(p,{lift:0},.35+i*.04,ez.in)));fx.pop();pots.forEach(p=>squash(p,.1));await wait(.4);
  if(T.swaps[L]){await say('move');const d=[.95,.95,.95,.9,.8,.72,.64,.56,.5,.44][L];for(let i=0;i<T.swaps[L];i++){const[a,b]=shuf(pots),ax=a.x,ay=a.y,bx=b.x,by=b.y,h=a.s*.5;fx.whoosh();a.z=11;b.z=9;const m={t:0},f=()=>{const s=Math.sin(m.t*Math.PI)*h;a.x=ax+(bx-ax)*m.t;a.y=ay+(by-ay)*m.t+s;b.x=bx+(ax-bx)*m.t;b.y=by+(ay-by)*m.t-s};E.over.push(f);await to(m,{t:1},d);f();E.over=E.over.filter(q=>q!==f);a.z=b.z=10;await wait(.12)}}
  let miss=0;const qs=shuf(kids).slice(0,T.asks[L]);let open=pots;
  for(const c of qs){const b=bubble(['c-'+c+'-0'],land()?{}:{w:150});await say('where-'+c,0);
    const r=await ask(open,p=>p.kid===c,{prompt:'where-'+c,wrong(p){if(!p.kid){p.junk=pick(['sock','boot','fish']);p.ju=0;(async()=>{to(p,{lift:.8},.15);await to(p,{ju:1},.3,ez.back);await wait(.5);await to(p,{ju:0},.2);await to(p,{lift:0},.2);p.junk=null})()}else(async()=>{to(p,{lift:.8},.15);await to(p,{up:.55},.25);await wait(.45);await to(p,{up:0},.2);await to(p,{lift:0},.2)})()},
      async hint(){say('peek');await Promise.all(open.map(p=>Promise.all([to(p,{lift:.9},.3),to(p,{up:.6},.4)])));await wait(1.3);await Promise.all(open.map(p=>to(p,{up:0},.3)));await Promise.all(open.map(p=>to(p,{lift:0},.25)))}});
    miss+=r.miss;const p=r.hit;log&&((log.pots[c]??=[]).push(p.c));p.sing=true;to(p,{lift:1.5},.4,ez.out);to(p,{up:1.15},.5,ez.el);fx.yes();bits(p.x,p.y-p.s*.7,22);popAway(b);cheer();await praise();calmMo();p.sing=false;open=open.filter(q=>q!==p)}
  for(const p of open.filter(p=>p.kid)){to(p,{lift:1.5},.3);to(p,{up:1.1},.5,ez.el);fx.pop();await wait(.25)}
  pots.forEach(p=>{if(p.kid)p.sing=true});cheer(true);await say('all');result('hide',miss);S.best.hide=Math.max(S.best.hide||0,miss?0:k);await wait(.7)}
// ================================================================ snack time
export async function snack(log){
  const L=level('snack'),T=LV.snack,n=T.len[L],m=T.pick[L],order=L>=3&&Math.random()<.5;E.bg='noon';putMo();const all=shuf(FOODS),menu=all.slice(0,n),tray=shuf(all.slice(0,m));snd.preload([...menu.map(f=>'f-'+f),'want','order','burp','yuck','full','trick']);
  mo.face='wave';fx.rumble();mo.wob=.02;await wait(.6);mo.wob=0;await say('snack');mo.face='idle';
  const tell=async()=>{const b=bubble(menu.map(f=>'f-'+f),{n:0});for(let i=0;i<n;i++){b.n=i+1;fx.pop();await say('f-'+menu[i],L>6?.05:.28)}await wait(L<3?1.1:.6);mo.face='think';await popAway(b);bits(b.x,b.y,8,160,['#fff'],12);mo.face='idle'};
  await tell();
  const A=area(),G=grid(m,A.x,A.y,A.w,A.h,E.H*.24);const F=tray.map((f,i)=>add(new Obj({f,img:'f-'+f,x:G[i].x,y:G[i].y,s:G[i].s*.86,r:G[i].s*.5,sx:.01,sy:.01,bob:.015,z:10})));
  F.forEach(o=>{const d=o.draw;o.draw=function(){shadow(this.hx??this.x,(this.hy2??this.y)+this.s*.4,this.s*.34,.16*(this.gone?0:1));d.call(this)}});F.forEach((o,i)=>wait(i*.06).then(()=>{fx.pop();to(o,{sx:1,sy:1},.4,ez.back)}));
  mo.face='think';await say(order?'order':'want');mo.face='open';
  let left=[...menu],miss=0,on=[...F],tries=0;
  while(left.length){const ok=o=>order?o.f===left[0]:left.includes(o.f);
    const r=await ask(on,ok,{prompt:order?'order':'want',face:'open',keepFace:true,again:async()=>{tries++;await say(order?'order':'want');},
      wrong(o){const x=o.x,y=o.y;(async()=>{o.z=60;await fly(o,mo.x,mo.y-mo.s*.42,.32,60,o.s*.6);mo.face='yuck';fx.spit();await fly(o,x,y,.42,90,G[tray.indexOf(o.f)].s*.86);o.z=10;fx.plop();mo.face='open'})()},
      async hint(){await wait(.3);await say(pick(['trick','peek']));const b=bubble(left.map(f=>'f-'+f),{});fx.pop();for(const f of left)await say('f-'+f,.15);await wait(.5);await popAway(b);mo.face='open'}});
    miss+=r.miss;const o=r.hit;on=on.filter(q=>q!==o);left=left.filter(f=>f!==o.f);o.gone=1;o.z=60;fx.whoosh();mo.face='open';await fly(o,mo.x,mo.y-mo.s*.42,.45,130,o.s*.7);del(o);mo.face='chew';fx.chew();bits(mo.x,mo.y-mo.s*.4,12,240,['#ffe2a8','#d99a52','#ff8a2b'],6);squash(mo,.06);floaty('u-heart',mo.x+mo.s*.3,mo.y-mo.s*.7,34);await wait(.72);fx.gulp();mo.face=left.length?'open':'yum';await wait(.2)}
  log&&log.ate.push(...menu);result('snack',miss);if(!miss)S.best.snack=Math.max(S.best.snack||0,n);
  on.forEach(o=>to(o,{sx:0,sy:0},.3));fx.rumble();to(mo,{sx:1.14,sy:.95},.7);await wait(.9);mo.face='open';to(mo,{sx:.94,sy:1.08},.15);fx.burp();E.shake=1.2;const u=mo.y-mo.s*.42;for(let i=0;i<7;i++)floaty('u-puff',mo.x+(Math.random()-.5)*80,u-20,50+Math.random()*50);confetti(50);await wait(1.2);to(mo,{sx:1,sy:1},.6,ez.el);mo.face='happy';await say('burp');await say(miss?'full':pick(YES));await wait(.3)}
// ================================================================ the stage
function stand(cs,A,max){const G=grid(cs.length,A.x,A.y,A.w,A.h,max);if(G[0].rows>1||A.riser)add(new Obj({z:1,draw(){for(let r=0;r<G[0].rows;r++){const R=G.filter(q=>q.row===r),y=R[0].y+R[0].s*.40,x0=R[0].x-R[0].s*.62,x1=R.at(-1).x+R.at(-1).s*.62;const k=g.createLinearGradient(0,y,0,y+26);k.addColorStop(0,'#e9b06f');k.addColorStop(.35,'#c98645');k.addColorStop(1,'#8d5527');g.fillStyle='rgba(30,5,15,.28)';g.beginPath();g.roundRect(x0+4,y+8,x1-x0,24,10);g.fill();g.fillStyle=k;g.beginPath();g.roundRect(x0,y,x1-x0,24,10);g.fill()}}}));
  return cs.map((c,i)=>add(new Kid(c,{x:G[i].x,y:G[i].y+G[i].s*.43,s:G[i].s*.98,z:10,hs:G[i].s,sx:.01,sy:.01})))}
const smallMo=()=>{const l=land();return putMo({x:l?E.W*.12:E.W*.17,y:E.H*(l?.95:.95),s:Math.min(E.W*(l?.24:.4),E.H*.3),z:70})};
const SCALE=[60,64,67,69,72];
export async function song(log){
  const L=level('song'),T=LV.song,w=T.who[L];let n=T.len[L];const bt=T.beat[L];E.bg='stage';snd.mood.v='song';smallMo();const l=land();const cs=shuf(NAMES).slice(0,w);snd.preload(['turn','longer','bravo',...YES,...NO]);
  const K=stand(cs,l?{x:E.W*.2,y:E.H*.2,w:E.W*.6,h:E.H*.6,riser:1}:{x:E.W*.05,y:E.H*.16,w:E.W*.9,h:E.H*.52,riser:1},E.H*.36);K.forEach((k,i)=>{k.i=i;wait(i*.12).then(()=>{fx.pop();to(k,{sx:1,sy:1},.45,ez.back)})});
  let lit=null;add(new Obj({z:2,draw(){if(!lit)return;const k=g.createRadialGradient(lit.x,lit.y-lit.s*.45,8,lit.x,lit.y-lit.s*.45,lit.s*.75);k.addColorStop(0,'rgba(255,240,160,.95)');k.addColorStop(1,'rgba(255,220,120,0)');g.fillStyle=k;g.beginPath();g.arc(lit.x,lit.y-lit.s*.45,lit.s*.75,0,7);g.fill()}}));
  const toot=async(k,d=bt,q)=>{lit=k;k.pose=2;snd.sing(SCALE[k.i],k.i,d*.72);floaty('u-note',k.x+k.s*.25,k.y-k.s*.8,34);if(!q)to(k,{sy:1.13,sx:.92},d*.25);await wait(d*.72);k.pose=0;if(lit===k)lit=null;to(k,{sx:1,sy:1},.25);await wait(d*.28)};
  await wait(.6);await say('song');const seq=[];const grow=()=>{let c;do c=pick(K);while(seq.length&&c===seq.at(-1)&&Math.random()<.8);seq.push(c)};while(seq.length<n)grow();
  const play=async()=>{for(const k of seq)await toot(k)};let miss=0;log&&(log.song??=seq[0].c);
  for(let r=0;r<2;r++){await play();await wait(.25);await say('turn',0);mo.face='wave';
    for(let i=0;i<seq.length;){const q=await ask(K,k=>k===seq[i],{prompt:'turn',keepFace:true,again:async()=>{await say('song');await play();i=0;E.want=seq[0]},wrong(k){k.pose=2;setTimeout(()=>k.pose=0,300)},
        async hint(){await say('song');await play();i=0;E.want=seq[0]}});miss+=q.miss;
      await toot(q.hit,Math.min(bt,.42),true);i++}
    fx.yes();cheer();S.best.song=Math.max(S.best.song||0,miss?0:seq.length);await praise();calmMo();if(r===0){await say('longer');grow()}}
  result('song',miss);log&&(log.song=seq[0].c);
  mo.face='happy';for(let q=0;q<2;q++)for(const k of seq){K.forEach(o=>hop(o,.12,.24));toot(k,.27,true);snd.sing(SCALE[k.i]-12,3,.2,.25);await wait(.27)}
  K.forEach((k,i)=>{k.pose=2;snd.sing([60,64,67,72,76][i],i,1.1,.3)});fx.clap();confetti(90);await say('bravo');await wait(.5);snd.mood.v='day'}
class Curtain extends Obj{constructor(){super({z:60,k:0})}draw(){if(this.k<.01)return;const w=E.W*.53*this.k;for(const s of[0,1]){g.save();g.beginPath();g.rect(s?E.W-w:0,0,w,E.H);g.clip();curtainStrip(s?E.W-w:w-E.W*.53,E.W*.53);g.fillStyle='rgba(60,0,20,.18)';g.fillRect(s?E.W-w:w-14,0,14,E.H);g.restore()}}}
export async function sneak(log){
  const L=level('sneak'),T=LV.sneak,n=T.n[L],isNew=L>=2&&Math.random()<.45,gone=isNew?1:T.gone[L];E.bg='stage';snd.mood.v='day';smallMo();const l=land();const cast=shuf(NAMES),on=cast.slice(0,n),rest=cast.slice(n);snd.preload(['gone','gone2','newone','trick2',...YES,...NO]);
  const A=l?{x:E.W*.14,y:E.H*.12,w:E.W*.72,h:E.H*.5,riser:1}:{x:E.W*.04,y:E.H*.13,w:E.W*.92,h:E.H*.46,riser:1};let K=stand(on,A,E.H*.32);const cur=add(new Curtain());
  K.forEach((k,i)=>wait(i*.13).then(()=>{fx.pop();to(k,{sx:1,sy:1},.4,ez.back)}));await wait(.4+n*.13);await say('stage');for(const k of K){k.pose=2;hop(k,.13,.34);fx.tap();await wait(L<4?.5:.34);k.pose=0}await wait(L<3?1.2:.7);
  if(L>=3&&!S.seen.trick2){S.seen.trick2=1;save();await say('trick2')}
  fx.slide();await to(cur,{k:1},.7);const out=shuf(K).slice(0,gone);await wait(.5);fx.boing();
  const pos=shuf(K.map(k=>({x:k.x,y:k.y})));if(L>=4)K.forEach((k,i)=>{k.x=pos[i].x;k.y=pos[i].y});
  let list,right;
  if(isNew){out[0].c=rest[0];out[0].nw=1;list=K;right=k=>k.nw}
  else{out.forEach(k=>k.a=0);out.forEach(k=>add(new Obj({x:k.x,y:k.y-k.s*.4,s:k.s*.7,z:9,img:'',draw(){if(k.a>.5)return;g.globalAlpha=.5;g.fillStyle='#fff3cf';g.font=`800 ${k.s*.6}px "Baloo 2",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('?',k.x,k.y-k.s*.4+Math.sin(E.t*4)*4);g.globalAlpha=1}})))}
  await wait(.4);fx.slide();await to(cur,{k:0},.7);const p=isNew?'newone':gone>1?'gone2':'gone';mo.face='think';await say(p,0);mo.face='idle';
  let miss=0;
  if(!isNew){const m=T.pick[L],opt=shuf([...out.map(k=>k.c),...rest.slice(0,Math.max(1,m-gone))]);const B=l?{x:E.W*.26,y:E.H*.7,w:E.W*.7,h:E.H*.27}:{x:E.W*.33,y:E.H*.65,w:E.W*.65,h:E.H*.27};const G=grid(opt.length,B.x,B.y,B.w,B.h,E.H*.23);
    list=opt.map((c,i)=>{const o=add(new Kid(c,{x:G[i].x,y:G[i].y+G[i].s*.4,s:G[i].s*.88,z:72,sx:.01,sy:.01,shadow:0}));const d=o.draw;o.draw=function(){spr('s-'+i%4,this.x+this.dx,this.y-this.s*.42,G[i].s*1.02,{sx:this.sx,sy:this.sy});d.call(this)};fx.pop();to(o,{sx:1,sy:1},.4,ez.back);return o});right=o=>out.some(k=>k.c===o.c&&k.a<.5)}
  for(let i=0;i<gone;i++){const r=await ask(list,right,{prompt:p});miss+=r.miss;list=list.filter(o=>o!==r.hit);fx.yes();const o=r.hit;if(isNew){o.pose=2;hop(o,.4);bits(o.x,o.y-o.s*.4,24)}else{const k=out.find(k=>k.c===o.c);o.z=90;o.draw=Kid.prototype.draw;await fly(o,k.x,k.y,.55,120,k.s);del(o);k.a=1;k.pose=2;squash(k,.3);bits(k.x,k.y-k.s*.4,24)}cheer();await praise();calmMo()}
  result('sneak',miss);if(!miss)S.best.sneak=Math.max(S.best.sneak||0,n);K.forEach(k=>{k.pose=2;hop(k,.2)});cheer(true);fx.clap();await wait(1.5)}
// ================================================================ friends
export async function egg(log,c){
  E.bg='day';snd.preload(['hi-'+c,'loves-'+c,'newf','ask-'+c]);putMo();const A=area(),cx=A.x+A.w/2,cy=A.y+A.h*.93,s=Math.min(A.w*.8,A.h*1.02);
  const e=add(new Obj({img:'e-0',x:cx,y:-80,s,ay:.91,shadow:.3,z:10,r:s*.5,hy:0}));await to(e,{y:cy},.6,ez.in);fx.boing();E.shake=.3;squash(e,.3);mo.face='wave';say('egg');
  for(let i=0;i<4;i++){await ask([e],()=>true,{prompt:'egg',keepFace:true});fx.crack();e.wob=.05*(i+1);bits(e.x,e.y-e.s*.5,8,260,['#fff1d8','#ff7fb0','#57c7e8']);await squash(e,.12+.05*i);e.wob=.02*(i+1)}
  snd.hush();del(e);fx.big();E.shake=.7;bits(cx,cy-s*.4,40,560);const bot=add(new Obj({img:'e-1',x:cx,y:cy,s,ay:.91,z:12,shadow:.3})),tp=add(new Obj({img:'e-2',x:cx,y:cy,s,ay:.91,z:13}));to(tp,{y:cy-s*1.4,x:cx+s*.5,rot:1.6,a:0},.8,ez.out);
  const k=add(new Kid(c,{x:cx,y:cy-s*.1,s:s*.72,z:11}));k.pose=2;await hop(k,.35);mo.face='happy';await say('newf');bot.a=1;to(bot,{a:0},.3);await to(k,{y:cy,s:s*.95},.4,ez.back);
  const f=FRIENDS[c][1];const o=add(new Obj({img:'f-'+f,x:Math.min(E.W-s*.24,cx+s*.6),y:cy-s*.62,s:s*.45,sx:.01,sy:.01,z:14}));k.pose=2;const h=say('hi-'+c);await wait(.9);fx.pop();to(o,{sx:1,sy:1},.4,ez.back);await h;k.pose=0;
  if(!S.friends[c])S.friends[c]={box:0,due:0,met:Date.now()};save();log&&log.met.push(c);await say('loves-'+c);
  await fly(o,k.x,k.y-k.s*.45,.4,50,o.s*.4);del(o);fx.chew();k.pose=2;floaty('u-heart',k.x,k.y-k.s*.8,46);await wait(.8);k.pose=0;hop(k);await wait(.5)}
export async function visit(c){
  E.bg='day';const f=S.friends[c],want=FRIENDS[c][1];snd.preload(['ask-'+c,'yes-'+c,'hi-'+c]);putMo();const A=area(),l=land();fx.knock();await wait(.3);await say('visit');
  const hs=hearts(c),due=Date.now()>=f.due;
  if(f.box>=2&&Object.keys(S.friends).length>=3&&Math.random()<.35){ // name to face
    const others=shuf(NAMES.filter(q=>q!==c)).slice(0,S.age>5?3:2),cs=shuf([c,...others]),G=grid(cs.length,A.x,A.y,A.w,A.h,E.H*.3);const K=cs.map((q,i)=>add(new Kid(q,{x:G[i].x,y:G[i].y+G[i].s*.4,s:G[i].s*.95,z:10,sx:.01,sy:.01})));K.forEach(k=>to(k,{sx:1,sy:1},.4,ez.back));fx.pop();await say('who-'+c,0);
    const r=await ask(K,k=>k.c===c,{prompt:'who-'+c});K.forEach(k=>k!==r.hit&&to(k,{a:.35},.3));return joy(r.hit,c,!r.miss,hs,due)}
  const k=add(new Kid(c,{x:l?A.x+A.w/2:E.W+90,y:A.y+A.h*(l?.5:.45),s:Math.min(A.w*.5,A.h*.56),z:11}));if(l)k.x=E.W+90;const tx=A.x+A.w/2;fx.boing();k.pose=2;await fly(k,tx,k.y,.6,90);k.rot=0;squash(k,.25);k.pose=0;
  const m=S.age>=6||f.box>=2?4:3,opt=shuf([want,...shuf(FOODS.filter(q=>q!==want)).slice(0,m-1)]),G=grid(m,A.x,A.y+A.h*.5,A.w,A.h*.5,E.H*.27);mo.face='think';await say('ask-'+c,0);mo.face='idle';
  const F=opt.map((q,i)=>add(new Obj({f:q,img:'f-'+q,x:G[i].x,y:G[i].y+(l?8:4),s:G[i].s*.92,r:G[i].s*.5,bob:.015,sx:.01,sy:.01,z:12})));F.forEach(o=>to(o,{sx:1,sy:1},.4,ez.back));fx.pop();
  let list=F;const r=await ask(F,o=>o.f===want,{prompt:'ask-'+c,wrong(o){to(o,{a:.3},.4)}});F.forEach(o=>o!==r.hit&&to(o,{sx:0,sy:0},.3));fx.whoosh();r.hit.z=30;await fly(r.hit,k.x,k.y-k.s*.45,.45,90,r.hit.s*.5);del(r.hit);fx.chew();return joy(k,c,!r.miss,hs,due)}
async function joy(k,c,ok,was){remembered(c,ok);const now=hearts(c);k.pose=2;hop(k,.35);fx.yes();bits(k.x,k.y-k.s*.5,24);cheer();const W=Math.min(56,k.s*.3);const H=[0,1,2].map(i=>add(new Obj({img:()=>i<(H.n??was)?'u-heart':'u-heart0',x:k.x+(i-1)*W*1.05,y:k.y-k.s*1.02,s:W,z:40,sx:.01,sy:.01})));H.forEach(h=>to(h,{sx:1,sy:1},.3,ez.back));await say('yes-'+c);
  if(now!==was){H.n=now;if(now>was){fx.big();squash(H[now-1],.5)}await wait(.5)}
  if(now===3&&was<3){k.crown=true;confetti(90);hop(k,.4);await say('forever')}calmMo();await wait(.7)}
// ================================================================ bedtime
export async function bed(log){
  E.bg='night';snd.mood.v='night';const l=land();putMo(l?{}:{y:E.H*.55,s:Math.min(E.W*.8,E.H*.38)});mo.face='sleep';mo.bob=.02;fx.snore();await wait(1.4);mo.face='idle';await say('bed');
  const Q=[];const n=S.age>5?4:3;
  if(log.met.length)Q.push(['q_met',log.met.map(c=>'c-'+c+'-0'),NAMES.filter(c=>!log.met.includes(c)).map(c=>'c-'+c+'-0')]);
  if(log.ate.length)Q.push(['q_ate',log.ate.map(f=>'f-'+f),FOODS.filter(f=>!log.ate.includes(f)).map(f=>'f-'+f)]);
  if(log.first)Q.push(['q_first',['G'+log.first],['hide','snack','song','sneak'].filter(q=>q!==log.first).map(q=>'G'+q)]);
  const pc=Object.keys(log.pots);if(pc.length&&S.age>4){const c=pc.at(-1);Q.push(['q_pot',log.pots[c].map(p=>'p-'+p),POTS.filter(p=>!log.pots[c].includes(p)).map(p=>'p-'+p),'c-'+c+'-0'])}
  if(log.song&&S.age>5)Q.push(['q_song',['c-'+log.song+'-2'],NAMES.filter(c=>c!==log.song).map(c=>'c-'+c+'-2')]);
  const qs=shuf(Q).slice(0,S.age>5?3:2);let good=0;
  for(const[id,yes,no,pic]of qs){const right=pick(yes),opt=shuf([right,...shuf(no).slice(0,n-1)]),A=area(),G=grid(opt.length,A.x,A.y,A.w,A.h,E.H*.27);const b=pic?bubble([pic],{w:140}):null;mo.face='think';await say(id,0);mo.face='idle';
    const O=opt.map((q,i)=>{const o=add(new Obj({q,x:G[i].x,y:G[i].y,s:G[i].s*.9,r:G[i].s*.5,z:10,sx:.01,sy:.01,bob:.012}));o.draw=function(){const v={sx:this.sx,sy:this.sy,rot:this.wob*Math.sin(E.t*26)};spr('s-'+i%4,this.x,this.y+this.dy,this.s*1.05,{...v,a:this.a});if(q[0]==='G')icon(q.slice(1),this.x,this.y+this.dy,this.s*.8*this.sx);else spr(q,this.x,this.y+this.dy,this.s*.74,v)};to(o,{sx:1,sy:1},.4,ez.back);return o});fx.pop();
    const r=await ask(O,o=>o.q===right,{prompt:id});if(!r.miss)good++;fx.yes();r.hit.z=20;hop(r.hit,.2);bits(r.hit.x,r.hit.y,24,420,['#ffe9a0','#fff','#a9c4f0']);mo.face='happy';O.forEach(o=>o!==r.hit&&to(o,{sx:0,sy:0},.3));b&&popAway(b);await praise();to(r.hit,{sx:0,sy:0},.25);await wait(.3);O.forEach(del);mo.face='idle'}
  return good}
export function icon(k,x,y,s){if(k==='hide'){spr('p-purple',x,y+s*.2,s*.78);spr('c-boing-0',x,y-s*.16,s*.5)}if(k==='snack'){spr('f-donut',x-s*.16,y+s*.12,s*.6);spr('f-pizza',x+s*.2,y-s*.12,s*.56)}if(k==='song'){spr('c-kiki-2',x-s*.08,y+s*.06,s*.72);spr('u-note',x+s*.3,y-s*.22,s*.36)}if(k==='sneak'){spr('c-fizz-0',x-s*.2,y+s*.04,s*.6);g.fillStyle='#fffbe8';g.font=`800 ${s*.62}px "Baloo 2",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('?',x+s*.25,y+s*.04)}}
