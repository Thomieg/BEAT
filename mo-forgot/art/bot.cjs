// Plays the game by itself. node bot.cjs URL WxH age mode(day|hide|snack|song|sneak) errRate outPrefix [shotsEvery] [touchscale]
const {chromium}=require('playwright');const [,,url,wh,age,mode,err,out,every]=process.argv;const [w,h]=wh.split('x').map(Number);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&errs.push(m.text()));
await p.goto(url);await p.waitForFunction('window.__mo&&__mo.E.objs.length',null,{timeout:60000});
await p.evaluate(({age,mode,err})=>{const M=__mo,E=M.E;M.S().age=+age;const lv=new URLSearchParams(location.search).get('lv');if(lv)for(const k of['hide','snack','song','sneak'])M.S().lv[k]=+lv;E.paused=true;M.sim=0;M.miss=0;M.done=false;E.quiet=true;
 const orig=M.home;M.go(mode==='day'?M.day:()=>M.free(mode));let cool=0;
 M.adv=async sec=>{for(let i=0;i<sec*30;i++){M.step(1/30);M.sim+=1/30;await Promise.resolve();if(i%3===0)await new Promise(r=>setTimeout(r));cool-=1/30;
   if(E.objs.some(o=>o.img==='logo')){M.done=true;return}
   if(E.want&&cool<0){cool=1;let t=E.want;if(Math.random()<+err){const a=E.objs.filter(o=>o.tap&&o.z<100&&o!==t);if(a.length){t=a[Math.floor(Math.random()*a.length)];M.miss++}}t.tap&&t.tap(t)}}}},{age,mode,err});
const N=+every||0;let i=0;const seen=[];while(true){await p.evaluate(s=>__mo.adv(s),N||5);if(N){await p.evaluate(()=>__mo.draw());await p.screenshot({path:`${out}-${String(i).padStart(2,'0')}.png`})}i++;const s=await p.evaluate(()=>[__mo.done,Math.round(__mo.sim),__mo.S().day?.i]);if(s[0]||i>260||(N&&i>=48)){console.log(mode,wh,'age',age,'err',err,'done',s[0],'sim s',s[1],'wrong',await p.evaluate(()=>__mo.miss),'lv',JSON.stringify(await p.evaluate(()=>__mo.S().lv)),'errors',JSON.stringify([...new Set(errs)]));break}}
await b.close()})();
