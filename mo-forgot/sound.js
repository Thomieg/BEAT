// Voice clips, sound effects, singing and a soft background tune. Everything but the voice is made in code.
import {LINES} from './lines.js';
let ac,out,mus,vox,playing=null; const buf=new Map(); export const opt={voice:true,music:true};
export function unlock(){
  if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();out=ac.createDynamicsCompressor();out.connect(ac.destination);
    mus=ac.createGain();mus.gain.value=.16;mus.connect(out);vox=ac.createGain();vox.gain.value=1.15;vox.connect(out);tune()}
  if(ac.state!=='running')ac.resume().catch(()=>{});
}
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume().catch(()=>{})});
async function clip(id){if(!buf.has(id))buf.set(id,fetch('voice/'+id+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((y,n)=>ac.decodeAudioData(b,y,n))).catch(()=>{buf.delete(id);return null}));return buf.get(id)}
export function preload(ids){if(ac)ids.forEach(clip)}
export const secs=id=>(LINES[id]||['',.5])[1], caption=id=>(LINES[id]||[''])[0];
let tok=0;
export async function speak(id){
  hush();const t=++tok;if(!ac||!opt.voice)return;
  const b=await clip(id);if(!b||t!==tok)return;
  const s=ac.createBufferSource();s.buffer=b;s.connect(vox);s.start();playing=s;
  const g=mus.gain,n=ac.currentTime;g.cancelScheduledValues(n);g.setTargetAtTime(.05,n,.08);g.setTargetAtTime(.16,n+b.duration,.4);
}
export function hush(){tok++;try{playing&&playing.stop()}catch{}playing=null}
function env(g,t,a,peak,d){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
function tone(type,f0,f1,d,v=.2,t=0,to=out){if(!ac)return;t+=ac.currentTime;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);env(g,t,.008,v,d);o.connect(g).connect(to);o.start(t);o.stop(t+d+.1)}
let nb;function noise(f,q,d,v=.3,t=0,type='bandpass',f1=f){if(!ac)return;t+=ac.currentTime;if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
  const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f1,t+d);env(g,t,.006,v,d);s.connect(b).connect(g).connect(out);s.start(t);s.stop(t+d+.1)}
const hz=n=>440*2**((n-69)/12);
export const fx={
  tap(){tone('sine',420,640,.09,.22)}, pop(){tone('sine',300,900,.12,.3);noise(1800,1,.05,.2)}, plop(){tone('sine',520,130,.16,.32)},
  whoosh(){noise(500,.8,.28,.22,0,'bandpass',1900)}, boing(){for(let i=0;i<5;i++)tone('triangle',190+i*18,330-i*20,.1,.2,i*.075)},
  no(){tone('triangle',250,190,.16,.22);tone('triangle',200,140,.22,.22,.15)},
  yes(){[72,76,79,84].forEach((n,i)=>{tone('triangle',hz(n),hz(n),.28,.2,i*.075);tone('sine',hz(n+12),hz(n+12),.2,.08,i*.075)})},
  big(){[60,64,67,72,76,79,84].forEach((n,i)=>tone('triangle',hz(n),hz(n),.5,.17,i*.06));[72,76,79].forEach(n=>tone('sawtooth',hz(n),hz(n),.8,.04,.46))},
  chew(){for(let i=0;i<4;i++)noise(700+i%2*250,2.2,.08,.4,i*.17)}, gulp(){tone('sine',330,90,.2,.4);tone('sine',120,300,.1,.25,.17)},
  crack(){noise(2600,1.4,.05,.5);noise(1500,2,.06,.4,.06)}, spit(){noise(900,.9,.34,.3);tone('sawtooth',140,95,.34,.12)},
  burp(){if(!ac)return;const t=ac.currentTime,o=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),am=ac.createGain(),b=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(92,t);o.frequency.linearRampToValueAtTime(128,t+.35);o.frequency.linearRampToValueAtTime(64,t+1.25);l.frequency.value=27;l.type='square';lg.gain.value=.45;am.gain.value=.55;l.connect(lg).connect(am.gain);b.type='lowpass';b.Q.value=6;b.frequency.setValueAtTime(380,t);b.frequency.linearRampToValueAtTime(900,t+.4);b.frequency.linearRampToValueAtTime(300,t+1.25);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.7,t+.06);g.gain.setValueAtTime(.7,t+.95);g.gain.exponentialRampToValueAtTime(.0001,t+1.3);o.connect(b).connect(am).connect(g).connect(out);o.start(t);l.start(t);o.stop(t+1.4);l.stop(t+1.4)},
  rumble(){for(let i=0;i<6;i++)tone('sine',62+Math.random()*30,48,.2,.4,i*.13)}, snore(){noise(240,1.6,.9,.22,0,'bandpass',420);tone('sine',900,1500,.5,.035,1.1)}, clap(){for(let i=0;i<34;i++)noise(1100+Math.random()*900,1.1,.04,.12,Math.random()*1.3)},
  slide(){noise(260,.7,.7,.25,0,'lowpass',500)}, knock(){[0,.16,.32].forEach(t=>{noise(320,3,.06,.8,t);tone('sine',170,120,.07,.35,t)})}
};
// little round "la" voices for the choir
const VOW=[[730,1090],[570,840],[440,1020],[660,1720],[300,870]];
export function sing(note,who=0,d=.42,v=.55){if(!ac)return;const t=ac.currentTime,f=hz(note),o=ac.createOscillator(),vi=ac.createOscillator(),vg=ac.createGain(),g=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f*.93,t);o.frequency.exponentialRampToValueAtTime(f,t+.05);vi.frequency.value=5.6;vg.gain.value=f*.012;vi.connect(vg).connect(o.frequency);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.035);g.gain.setValueAtTime(v,t+d*.7);g.gain.exponentialRampToValueAtTime(.0001,t+d+.12);
  for(const[i,k]of VOW[who%5].entries()){const b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=k*1.25;b.Q.value=5;const m=ac.createGain();m.gain.value=i?.6:1;o.connect(b).connect(m).connect(g)}
  const s=ac.createOscillator(),sg=ac.createGain();s.frequency.value=f;sg.gain.value=.22;s.connect(sg).connect(g);s.start(t);s.stop(t+d+.2);g.connect(out);o.start(t);vi.start(t);o.stop(t+d+.2);vi.stop(t+d+.2)}
// ukulele-ish loop
let next=0,step=0;export let mood={v:'day'};
function pluck(n,t,v){const o=ac.createOscillator(),g=ac.createGain(),b=ac.createBiquadFilter();o.type='triangle';o.frequency.value=hz(n);b.type='lowpass';b.frequency.setValueAtTime(2600,t);b.frequency.exponentialRampToValueAtTime(500,t+.3);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+.55);o.connect(b).connect(g).connect(mus);o.start(t);o.stop(t+.6)}
const CH=[[60,64,67,72],[57,60,64,69],[53,57,60,65],[55,59,62,67]],ME=[76,0,79,0,76,74,72,0,69,0,72,0,74,72,69,0,65,0,69,0,72,0,69,0,67,0,71,0,74,0,0,0];
function tune(){setInterval(()=>{if(ac.state!=='running')return;const n=ac.currentTime;if(next<n)next=n+.05;while(next<n+.3){if(opt.music&&mood.v!=='song'){const nite=mood.v==='night',c=CH[(step>>3)%4],i=step%8;if(!nite||i%2===0)pluck(c[[0,2,1,3,2,1,3,2][i]]+(nite?0:0),next,.5);if(i===0)pluck(c[0]-12,next,.8);const m=ME[step%32];if(m&&(step>>5)%2&&!nite)pluck(m,next,.55)}step++;next+=mood.v==='night'?.34:.205}},90)}
