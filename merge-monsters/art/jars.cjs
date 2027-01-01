// art/jar-*.webp, the round pictures on the Quick Play page: each jar in the game with its menu monsters. node art/jars.cjs OUT (Playwright), then see the last lines for the cut in Pillow
const { chromium } = require('playwright'), { spawn, execFileSync } = require('child_process'), path = require('path');
(async () => {
  const out = process.argv[2], P = +process.env.PORT || 8477, dir = path.join(__dirname, '..'), sv = spawn('python3', ['-m', 'http.server', P, '-d', dir], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 700));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 760, height: 870 }, deviceScaleFactor: 2 });
  await p.goto('http://localhost:' + P); await p.waitForFunction(() => window.mm?.s?.jar && document.getElementById('load').hidden, null, { timeout: 60000 });
  await p.evaluate(async () => { mm.manual = true; await new Promise(r => setTimeout(r, 1500)); while (mm.R.realBusy()) { mm.R.pump(); await new Promise(r => setTimeout(r, 2)); } }); // every look ready first
  for (const m of (process.argv[3] || 'classic,skinny,flask,lean,shelf,crates,xxl').split(',')) {
    await p.evaluate(async m => { mm.manual = false; (await import('/monsters.js')).MODES[m].menu = 0; await mm.begin(m); mm.menu(); }, m); await p.addStyleTag({ content: '#title,#cog,#sign{visibility:hidden!important}#title *{visibility:hidden!important}' }); await p.waitForTimeout(3500);
    await p.waitForFunction(() => { const J = mm.s.jar; return !J.merges.length && J.b.every(b => b.face.eye > .8); }, null, { timeout: 30000 }); // nobody in the middle of a merge
    const f = `${out}/jar-${m}.png`; await p.screenshot({ path: f });
    execFileSync('python3', ['-c', `from PIL import Image,ImageDraw
im=Image.open('${f}').convert('RGB');w,h=im.size;s=int(h*.79);x=(w-s)//2;y=int(h*.596-s/2);im=im.crop((x,y,x+s,y+s)).resize((512,512),Image.LANCZOS).convert('RGBA');m=Image.new('L',(1024,1024));ImageDraw.Draw(m).ellipse((4,4,1020,1020),fill=255);im.putalpha(m.resize((512,512),Image.LANCZOS));im.resize((240,240),Image.LANCZOS).save('${dir}/art/jar-${m}.webp',quality=86)`]);
  }
  await b.close(); sv.kill();
})();
