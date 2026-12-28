// node tools/play.cjs [w h from to outdir]   plays the real game with real keys, room by room, using the saved answers
const S = require('./shot.cjs'); const [w = 390, h = 844, from = 0, to = 22, out = '/tmp/play'] = process.argv.slice(2); const fs = require('fs'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const { SOLUTIONS } = await import('../solutions.js'); const { p, errs, end } = await S.start(+w, +h), K = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight', W: ' ' }, st = () => p.evaluate(() => T.s), t0 = Date.now();
  const drain = async (lv, shots) => { // click through captions and cards until the next room is playable
    for (let i = 0; i < 400; i++) { const s = await st(); if (s.lv !== lv && s.mode !== 'off' && !s.busy) return s; if (s.mode === 'stay' && !s.busy) return s; const b = await p.$('#over.on .pick'); if (b) { const txt = await p.textContent('#over'); if (shots && !shots.has(txt)) { shots.add(txt); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/o${lv}_${shots.size}.png` }); } if (/Choose a room/.test(txt)) return { done: txt }; const all = await p.$$('#over.on .pick'); await all[Math.min(all.length - 1, lv === 21 ? all.length - 1 : lv % 3)].click(); } else if (await p.isVisible('#cap')) await p.click('#cap', { timeout: 500 }).catch(() => 0); await p.waitForTimeout(110); } throw Error('stuck after room ' + lv + ' ' + JSON.stringify(await st())); };
  await p.click('#play'); if (+from) await p.evaluate(i => { T.save().toll = ['why', 'sorry', 'no']; for (let k = 0; k < 14; k++) T.save().used[k] = 2 + k % 2; T.load(i); }, +from);
  for (let i = +from; i <= +to; i++) {
    await p.waitForFunction(i => T.s.lv === i && !T.s.busy, i); const s = await st();
    if (s.mode === 'stay') { await p.screenshot({ path: `${out}/r14.png` }); for (let k = 0; k < 40 && (await st()).lv === 14; k++) { await p.keyboard.press(K['DUDDLRUL'[k % 8]]); if (await p.isVisible('#cap')) await p.click('#cap', { timeout: 400 }).catch(() => 0); await p.waitForTimeout(200); } await p.waitForFunction(() => T.s.lv === 15, null, { timeout: 9000 }); console.log('14 ok'); continue; }
    let seq = SOLUTIONS[i]; if (s.mode === 'loop') { await p.evaluate(r => T.setRecs(r), seq); seq = seq.at(-1); }
    for (const [n, c] of [...seq].entries()) { await p.keyboard.press(K[c]); await p.waitForFunction(() => !T.s.busy || T.s.mode === 'off'); if (n === (seq.length * .6 | 0)) await p.screenshot({ path: `${out}/r${i}.png` }); }
    const d = await drain(i, new Set()); console.log(i, 'ok', d.done || ''); if (d.done) break;
  }
  console.log('errors', errs, ((Date.now() - t0) / 1000 | 0) + 's'); await end(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
