export const FRIENDS={dot:['Dot','donut'],zuzu:['Zuzu','sock'],boing:['Boing','pizza'],pudge:['Pudge','cheese'],noodle:['Noodle','broccoli'],fizz:['Fizz','fish'],gus:['Gus','icecream'],waffles:['Waffles','banana'],kiki:['Kiki','watermelon'],blub:['Blub','boot'],moss:['Moss','carrot'],twig:['Twig','cookie']};
export const NAMES=Object.keys(FRIENDS), FOODS=['banana','strawberry','cheese','carrot','pizza','donut','icecream','cookie','fish','broccoli','watermelon','egg','sock','boot'], POTS=['red','blue','yellow','green','purple','orange'], HATS=['party','propeller','cowboy','flower','chef','viking','top','crown'];
// difficulty tables, level 0 to 9
export const LV={
 hide:{pots:[3,3,4,4,5,5,6,6,6,6],kids:[2,3,3,3,4,4,4,5,5,6],swaps:[0,0,0,1,1,2,3,4,5,6],asks:[1,2,2,2,2,3,3,3,4,4]},
 snack:{len:[2,2,3,3,4,4,5,5,6,7],pick:[4,5,6,6,8,8,8,10,10,10]},
 song:{len:[2,2,3,3,4,4,5,5,6,7],who:[3,3,3,4,4,4,4,5,5,5],beat:[.72,.68,.64,.6,.58,.54,.5,.46,.42,.38]},
 sneak:{n:[3,4,4,5,5,6,6,7,8,8],gone:[1,1,1,1,1,2,2,2,2,2],pick:[3,3,4,4,5,5,6,6,6,6]}};
export const GAMES=['hide','snack','song','sneak'], LABEL={hide:'Hide and seek',snack:'Snack time',song:'Song time',sneak:"Who's missing"};
export const START={4:0,5:1,6:2,7:3,8:4};
const HOUR=36e5; export const GAP=[0,2*6e4,16*HOUR,44*HOUR,92*HOUR,190*HOUR,380*HOUR]; // wait before a friend asks again, by times remembered
const KEY='mo-forgot'; const fresh=()=>({v:1,age:0,lv:{},run:{},rough:{},best:{},friends:{},hats:[],hat:'',days:0,voice:true,music:true,day:null,eggDay:'',eggs:0,seen:{}});
export let S=fresh();
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.v===1)S=Object.assign(fresh(),s)}catch{}
export const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
export const wipe=()=>{S=fresh();save()};
export const level=k=>S.lv[k]??START[S.age||5];
export function result(k,miss){ // every clean round goes up until the first mistake, then it takes two; three mistakes go down
  if(miss===0){S.run[k]=(S.run[k]||0)+1;if(S.run[k]>=(S.rough[k]?2:1)){S.lv[k]=Math.min(9,level(k)+1);S.run[k]=0}}
  else{S.run[k]=0;S.rough[k]=1;if(miss>=3)S.lv[k]=Math.max(0,level(k)-1)}
  save()}
export function remembered(c,ok,now=Date.now()){const f=S.friends[c];if(!f)return;if(ok){if(now>=f.due){f.box=Math.min(6,f.box+1);f.due=now+GAP[f.box]}f.ok=(f.ok||0)+1}else{f.box=Math.max(0,f.box-1);f.due=now;f.no=(f.no||0)+1}save()}
export const hearts=c=>Math.min(3,S.friends[c]?.box||0);
export const today=()=>new Date().toDateString();
export const rnd=n=>Math.floor(Math.random()*n), pick=a=>a[rnd(a.length)], shuf=a=>{a=[...a];for(let i=a.length;i>1;){const j=rnd(i--);[a[i],a[j]]=[a[j],a[i]]}return a};
