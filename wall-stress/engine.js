// The heart as numbers. No drawing here, so it also runs in Node (tools/check.js).
(function (root) {
  const DATA = typeof module !== 'undefined' ? require('./data.js') : { CASES, TROUBLE, SHOP, PERKS, GEO, JARS };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), pos = (x) => Math.max(0, x);

  function create(id, saved) {
    const C = DATA.CASES.find((c) => c.id === id), ev = [];
    const S = saved || {
      id, age: C.start, t: 0, atp: 40, earned: 0, phase: 0, beats: 0, combo: 0,
      lv: { v: 120, h: 10, c: 1, fib: 0 }, rv: { v: 130, h: 4, c: 1, fib: 0 },
      stacks: 0, pulls: 0, rstacks: 0, rpulls: 0, own: {}, cool: {}, fix: { P: 0, as: 0, leak: 0, H: 0, sten: 0 },
      ramps: C.ramps.map((r) => ({ ...r })), news: 0, lungs: 0, liver: 0, Rp: 0, rev: false, closed: false, sat: 98,
      scar: null, bulge: 0, clot: 0, ac: 0, occl: 0, miDone: false, emb: 0, embT: 12, strokes: 0,
      perks: {}, pick: null, nextPick: C.start + 10, picks: 0, log: [], seen: {}, geo: 'normal', over: null, nextTrouble: C.start + 1.5, troubles: 0, strong: false,
    };
    const say = (type, o = {}) => ev.push({ type, ...o });
    const note = (key, text) => { if (!S.seen[key]) { S.seen[key] = 1; S.log.push([Math.floor(S.age), text]); } };
    const load = (k) => { let x = 0; for (const r of S.ramps) if (r.k === k) x += r.amt * clamp((S.age - r.a) / (r.b - r.a), 0, 1); return pos(x - (S.fix[k] || 0)); };
    const own = (k) => S.own[k] || 0;

    // Everything the screen shows, worked out fresh from the state.
    function calc() {
      const { lv, rv } = S, m = {};
      m.P = 120 + load('P') - 14 * own('ace') - 10 * (S.perks.salt || 0) * (load('P') > 5 ? 1 : 0.3); m.as = load('as'); m.PV = m.P + m.as;
      m.H = S.closed ? 0 : load('H'); m.Q = m.H * 1.5 * (1 - S.Rp); // above 0 the shunt runs left to right
      m.leak = clamp(load('leak') + (own('bb') && load('leak') > 0.1 ? 0.03 : 0), 0, 0.68); m.D = 5 + load('D'); m.sten = clamp(load('sten'), 0, 0.8);
      m.r = Math.cbrt(lv.v / 120); m.s = (m.PV / 120) * m.r * (10 / lv.h); // Laplace: pressure x radius / (2 x wall), 1 = normal
      m.ef = clamp(0.62 * lv.c * clamp(1.2 - 0.2 * m.s, 0.55, 1.14) - 0.09 * S.bulge, 0.08, 0.76);
      const fwd = (1 - m.leak) / (1 + 0.6 * pos(m.Q)); m.sv = m.ef * lv.v; m.fsv = m.sv * fwd;
      m.rs0 = Math.pow((24 + 95 * Math.min(S.Rp, 1.25) * (S.closed ? 0.6 : 1) + load('pp')) / 24, 0.6) * Math.cbrt(rv.v / 130) * Math.pow(4 / rv.h, 0.85); m.rsv = clamp(0.55 * rv.c * (1.2 - 0.2 * m.rs0), 0.1, 0.7) * rv.v * 1.4;
      const need = m.D * 1000 / 70, o70 = Math.min(m.fsv, m.rsv) / need; m.lim = m.rsv < m.fsv ? 'rv' : 'lv'; m.hr = 70 * (1 + 0.38 * clamp((1.02 - o70) * 2.2, 0, 1)) * (own('bb') ? 0.92 : 1); if (S.occl > 0) m.hr *= 1.2;
      m.o = m.fsv * m.hr / 1000 / m.D;
      m.k = Math.pow(lv.h / 10, 1.15) * (1 + 2.4 * lv.fib) / Math.pow(lv.v / 120, 0.6);
      m.w = 8 * (0.35 + 0.65 * m.k) + 34 * pos(1 - m.o) + 10 * pos(0.45 - m.ef) + 9 * pos(m.leak - 0.15) * pos(1.35 - m.r) - 3 * own('sglt'); m.w = clamp(m.w, 4, 45);
      m.pp = 24 + pos(m.w - 13) * 0.9 + 95 * Math.min(S.Rp, 1.25) * (S.closed ? 0.6 : 1) * (own('bos') ? 0.9 : 1) + load('pp');
      m.rs = Math.pow(m.pp / 24, 0.6) * Math.cbrt(rv.v / 130) * Math.pow(4 / rv.h, 0.85) * (S.rev ? 0.85 : 1);
      m.o = Math.min(m.o, m.rsv * m.hr / 1000 / m.D);
      m.mass = (lv.h / 10) * m.r * m.r; m.rwt = 0.38 * (lv.h / 10) / m.r;
      m.need = m.mass * Math.sqrt(m.s) * Math.pow(m.hr / 70, 0.7); m.give = 1.28 * (1 + 0.24 * (own('cap') + (S.perks.walk || 0))) * (1 - m.sten) * (S.sat / 98); m.ox = m.give / m.need; m.isc = pos(1 / m.ox - 1);
      m.sat = S.sat; m.val = Math.pow(1.24, own('mito')) * (1 - 0.35 * clamp(m.isc, 0, 1)); m.coins = Math.round(2 + 5 * clamp(m.o, 0, 1.2)) + (S.perks.iron || 0);
      m.geo = lv.v > 165 && lv.h < 10.5 + (lv.v - 165) * 0.012 && m.s > 1.2 ? 'dil' : m.mass < 1.2 ? (m.rwt > 0.47 ? 'conrem' : 'normal') : m.rwt >= 0.44 ? 'con' : 'ecc';
      return m;
    }
    let M = calc();

    const price = (id) => { const i = DATA.SHOP.find((x) => x.id === id); return Math.round(i.cost * Math.pow(i.up || 1, own(id)) * (i.med && S.perks.sale ? Math.pow(0.85, S.perks.sale) : 1)); };
    const stackCost = (side) => Math.round((side === 'rv' ? 10 : 12) * Math.pow(1.13, side === 'rv' ? S.rstacks : S.stacks) * (C.physio ? 0.8 : 1));
    const pullCost = (side) => Math.round(10 * Math.pow(1.09, side === 'rv' ? S.rpulls : S.pulls) * (C.physio ? 0.8 : 1));
    const shown = (id) => {
      if (own(id) >= DATA.SHOP.find((x) => x.id === id).max) return false;
      if (C.physio) return ['mito', 'cap', 'big'].includes(id) && S.t > 24;
      switch (id) {
        case 'mito': case 'cap': return true; case 'big': return S.t > 25; case 'new': return S.t > 40;
        case 'diur': return S.lungs > 12 || own('diur') > 0;
        case 'ace': return load('P') > 12 || S.scar || M.ef < 0.48; case 'bb': case 'mra': return !!S.scar || M.ef < 0.48 || S.lv.c < 0.75 || (id === 'mra' && S.lv.fib > 0.2); case 'sglt': return S.lungs > 25 || M.ef < 0.45;
        case 'stent': return load('sten') > 0.1 || S.occl > 0; case 'ac': return S.clot > 0.08 && S.ac <= 0; case 'resect': return S.bulge > 0.45;
        case 'valve': return load('as') > 15 || load('leak') > 0.16; case 'patch': return !S.closed && load('H') > 0; case 'bos': return S.Rp > 0.25;
      } return false;
    };
    const pay = (n) => { if (S.atp < n) { say('poor', { need: Math.ceil(n - S.atp) }); return false; } S.atp -= n; return true; };

    function buy(id) {
      const i = DATA.SHOP.find((x) => x.id === id), cost = price(id); if (!shown(id) || (S.cool[id] || 0) > 0) return false;
      if (id === 'patch' && S.rev) { say('toast', { t: 'Too late to close it', d: 'The hole is now the relief valve for the right ventricle. Closing it would cause right heart failure.', bad: true }); return false; }
      if (!pay(cost)) return false; S.own[id] = own(id) + 1; if (i.cool) S.cool[id] = i.cool;
      if (i.trick) { S.atp += cost; say('trick'); }
      if (id === 'diur') S.lungs = pos(S.lungs - 38);
      if (id === 'ac') S.ac = 48;
      if (id === 'stent') { S.fix.sten += Math.max(0.4, load('sten')); if (S.occl > 0) { S.occl = 0; infarct(0.45); } note('stent' + own(id), 'LAD opened with a stent'); }
      if (id === 'resect') { S.bulge = 0; S.clot = 0; S.lv.v = Math.max(110, S.lv.v - 24); if (S.scar) S.scar.size = Math.min(S.scar.size, 0.3); note('resect', 'Aneurysm cut out'); }
      if (id === 'valve') { S.fix.as += load('as'); S.fix.leak += load('leak'); note('valve' + own(id), 'New valve'); }
      if (id === 'patch') { S.closed = true; note('patch', 'VSD closed in time'); }
      if (['ace', 'bb', 'mra', 'sglt'].every(own) && !S.seen.pillars) { note('pillars', 'All four HFrEF medicines on board'); say('toast', { t: 'All four pillars', d: 'ARNI or ACE inhibitor, beta blocker, spironolactone and SGLT2 inhibitor. Together they cut deaths in HFrEF.' }); }
      say('buy', { id, t: i.name, d: i.why, trick: i.trick }); M = calc(); return true;
    }
    // More sarcomeres side by side: thicker wall, slightly smaller chamber.
    function stack(side) {
      const w = S[side], top = side === 'lv' ? 24 : 15; if (w.h >= top) { say('toast', { t: 'That is as thick as it gets', d: 'More muscle would leave no room for blood.' }); return false; }
      if (!pay(stackCost(side))) return false; w.h += (side === 'lv' ? 1 : 0.9) * (1 + 0.22 * own('big')); w.v = Math.max(side === 'lv' ? 78 : 80, w.v - 1.8);
      if (side === 'lv') S.stacks++; else S.rstacks++; say('stack', { side }); M = calc(); return true;
    }
    // More sarcomeres end to end: wider chamber. p is how far the wall was pulled, 1 = safe limit.
    function pull(side, p, th) {
      if (p < 0.2) return false; const q = Math.min(p, 1), soft = side === 'lv' && S.scar && S.scar.soft > 0; if (!pay(Math.ceil(pullCost(side) * q))) return false;
      if (soft && p > 1.02) { say('tear', { th }); finish('rupture'); return true; }
      const w = S[side]; w.v = Math.min(side === 'lv' ? 330 : 300, w.v + 13 * (p > 1 ? 1.25 : q) * (S.perks.elastic ? 1.3 : 1)); w.h = Math.max(side === 'lv' ? 6 : 2.5, w.h - 0.1 * q);
      if (side === 'lv') S.pulls++; else S.rpulls++;
      if (side === 'lv' && soft && p > 0.5) { S.bulge += 0.3 * p; S.scar.th = S.scar.th || th; say('toast', { t: 'The soft scar gave way', d: 'You pulled on a fresh infarct and it is bulging. Wait for it to firm up.', bad: true }); }
      else if (side === 'lv' && p > 1.02) { if (!S.scar) S.scar = { size: 0.5, soft: 0, th: clamp(th, 0.35, 2.0) }; S.bulge += 0.42; note('over', 'Wall overstretched, thin patch scarred'); say('toast', { t: 'Pulled too far', d: 'That patch thinned out, lost its blood supply and scarred. Now it bulges with every beat.', bad: true }); }
      say('pull', { side, p }); M = calc(); return true;
    }
    function infarct(size) {
      if (S.scar) { S.scar.size = Math.min(1, S.scar.size + size * 0.5); S.scar.soft = 20; } else S.scar = { size, soft: 22, th: 1.18 };
      S.lv.c = Math.max(0.3, S.lv.c - 0.3 * size); S.bulge += 0.12 * size; note('mi' + Math.floor(S.age), size > 0.6 ? 'Large anterior MI' : 'Anterior MI, opened early');
      say('toast', { t: size > 0.6 ? 'The muscle died' : 'Opened in time', d: size > 0.6 ? 'A large scar at the apex. It is soft for the next two weeks, so do not pull on the wall.' : 'Only a small scar. It is still soft for two weeks, so do not pull on the wall.', bad: size > 0.6 });
    }
    function squeeze() { // a tap when the chamber is full
      const ph = S.phase, good = ph > 0.44 && ph < 0.68; if (S.strong) return null; if (good) { S.strong = true; S.combo++; say('strong', { n: S.combo }); return true; } S.combo = 0; return false;
    }
    function catchClot() { if (S.emb <= 0) return false; S.emb = 0; S.atp += 25; S.clot = pos(S.clot - 0.12); say('caught'); return true; }
    function perk(id) {
      if (!S.pick || !S.pick.includes(id)) return; S.pick = null; S.perks[id] = (S.perks[id] || 0) + 1;
      if (id === 'rehab') S.lv.c = Math.min(1, S.lv.c + 0.12); if (id === 'save') S.atp += Math.round(40 * M.coins * M.val * 0.9); M = calc();
    }
    const collect = (n) => { S.atp += n; S.earned += n; };
    function finish(jar) { if (S.over) return; S.over = { jar, age: Math.floor(S.age), ef: M.ef, won: false, m: M }; S.log.push([Math.floor(S.age), DATA.JARS[jar].name]); say('over'); }
    const failJar = () => (S.rev ? 'eisen' : M.ef >= 0.5 ? 'hfpef' : M.ef <= 0.4 ? 'hfref' : 'hfmref');

    function step(dt) {
      if (S.over || S.pick) return M; const y = dt / C.sec, { lv, rv } = S, ph = !!C.physio; S.t += dt; S.age += y; M = calc();
      // the beat
      S.phase += dt * M.hr / 60 * 0.82; if (S.phase >= 1) { S.phase -= 1; S.beats++; S.strong = false; say('fill'); }
      if (S.phase >= 0.62 && S.beatDone !== S.beats) { S.beatDone = S.beats; if (!S.strong) S.combo = Math.max(0, S.combo - 0.34); const mult = S.strong ? (S.perks.beat ? 3 : 2) : 1; say('beat', { n: M.coins * (S.strong ? 1.5 : 1) | 0, v: M.val * mult / (S.strong ? 1.5 : 1), strong: S.strong }); }
      // wear: stress and hunger weaken the muscle and scar it
      const over = pos(M.s - 1.2), scarF = (own('ace') ? 0.7 : 1) * (own('mra') ? 0.5 : 1) * Math.pow(0.75, S.perks.sleep || 0);
      if (!ph) {
        lv.c += dt * (-0.0105 * Math.min(over, 1.2) - 0.007 * Math.min(M.isc, 1.5) - 0.00018 * pos(S.age - 40) / 10 - 0.000032 * pos(lv.v - 135) + (over === 0 && M.isc < 0.05 ? 0.0011 : 0) * (own('bb') ? 3 : 1));
        lv.fib += dt * scarF * (0.0032 * Math.min(over, 1.2) + 0.004 * Math.min(M.isc, 1.5) + 0.0016 * pos(lv.h - 11.5) + 0.0004);
        rv.c += dt * (-0.009 * pos(M.rs - 1.25) + (M.rs < 1.15 ? 0.001 : 0)) - (S.rev ? dt * 0.003 * pos(92 - S.sat) / 10 : 0);
      }
      lv.c = clamp(lv.c, 0.18, 1); rv.c = clamp(rv.c, 0.18, 1); lv.fib = clamp(lv.fib, 0, 1);
      if (own('valve') || S.closed) { if (M.s < 0.85 && lv.h > 11) lv.h -= dt * 0.02; if (M.o > 1.12 && lv.v > 125) lv.v -= dt * 0.35; } // reverse remodeling once the load is gone
      if (!ph && (M.leak > 0.15 || M.ef < 0.45) && (M.o < 0.97 || M.w > 18)) { lv.v = Math.min(330, lv.v + dt * 0.55); lv.h = Math.max(7, lv.h - dt * 0.008); if (!S.seen.drift && lv.v > 160) { S.seen.drift = 1; say('toast', { t: 'The chamber is stretching by itself', d: 'Overfilled muscle slips and thins out. This is how a heart dilates when nobody helps it.', bad: true }); } }
      // fluid
      S.lungs = clamp(S.lungs + dt * clamp((M.w - 17) * 0.24, -2.6, 4) * (ph ? 0.5 : 1), 0, 100);
      S.liver = clamp(S.liver + dt * clamp(pos(M.rs - 1.45) * 4 + pos(0.6 - rv.c) * 9 + pos(M.w - 26) * 0.08 + (S.rev ? pos(88 - S.sat) * 0.09 : 0) - 0.9, -1.6, 4), 0, 100);
      if (ph) { S.lungs = Math.min(S.lungs, 60); S.liver = 0; }
      // shunt
      if (M.H > 0) {
        S.Rp += dt * 0.0062 * M.H * (0.5 + pos(M.Q)) * (own('bos') ? 0.5 : 1) * (S.rev ? 0.4 : 1); S.Rp = Math.min(S.Rp, 1.6);
        if (S.Rp > 0.5 && !S.seen.pah) { note('pah', 'Pulmonary hypertension'); say('toast', { t: 'Pulmonary hypertension', d: 'The shunt looks smaller, but only because the lung arteries are closing. Thicken the right ventricle and hurry.', bad: true }); }
        if (S.Rp >= 1 && !S.rev) { S.rev = true; note('rev', 'Shunt reversed, right to left'); say('reverse'); say('toast', { t: 'The flow turned around', d: 'Eisenmenger syndrome. Blue blood now skips the lungs. The hole can no longer be closed.', bad: true }); }
      }
      S.sat = clamp(98 - (S.rev && !S.closed ? 8 + 60 * (S.Rp - 1) * M.H : 0), 60, 98);
      // heart attack
      if (C.mi && S.age >= C.mi && !S.miDone) { S.miDone = true; startMI(); }
      if (S.occl > 0) { S.occl -= dt; lv.c = Math.max(0.3, lv.c - dt * 0.004); if (S.occl <= 0) { S.occl = 0; infarct(1); } }
      if (S.scar) { if (S.scar.soft > 0) { S.scar.soft -= dt; if (S.scar.soft <= 0) { S.scar.soft = 0; say('toast', { t: 'The scar is firm now', d: 'Collagen has replaced the dead muscle. It will not tear, but it will not squeeze either.' }); } }
        S.bulge += dt * 0.011 * pos(M.s - 0.7) * S.scar.size * (S.scar.soft > 0 ? 2.4 : 1) * (own('ace') ? 0.6 : 1); S.bulge = clamp(S.bulge, 0, 1.6); }
      if (S.bulge > 0.35 && !S.seen.aneu) { note('aneu', 'Ventricular aneurysm'); say('toast', { t: 'Ventricular aneurysm', d: 'The scar bulges out when the rest squeezes in. Blood sits still inside it.', bad: true }); }
      // clot: still blood clots
      if (S.ac > 0) { S.ac -= dt; S.clot = pos(S.clot - dt * 0.016); } else S.clot = clamp(S.clot + dt * (0.019 * pos(S.bulge - 0.25) + (M.ef < 0.33 ? 0.006 : 0)), 0, 1);
      if (S.clot > 0.15 && !S.seen.clot) { note('clot', 'Mural thrombus'); say('toast', { t: 'Mural thrombus', d: 'A clot is growing on the still wall. If a piece breaks off, tap it before it reaches the aorta.', bad: true }); }
      if (S.emb > 0) { S.emb -= dt; if (S.emb <= 0) { S.emb = 0; S.strokes++; S.clot = pos(S.clot - 0.2); S.atp *= 0.7; note('st' + S.strokes, S.strokes > 1 ? 'Another stroke' : 'Embolic stroke'); say('stroke', { n: S.strokes }); if (S.strokes >= 3) finish('stroke'); else say('toast', { t: S.strokes === 1 ? 'A clot reached the brain' : 'Second stroke', d: S.strokes === 1 ? 'Embolic stroke. Two more and the run is over. Buy warfarin.' : 'One more and the run is over.', bad: true }); } }
      else if (S.clot > 0.4) { S.embT -= dt * (0.6 + S.clot); if (S.embT <= 0) { S.embT = 13; S.emb = 4.6; say('embolus'); } }
      // endless troubles
      if (C.endless && S.age >= S.nextTrouble) {
        S.nextTrouble = S.age + Math.max(4.5, 9 - S.troubles * 0.45); S.troubles++; const list = DATA.TROUBLE.filter((x) => x.id !== S.last && (!x.mi || S.troubles > 2)), x = list[Math.floor(Math.random() * list.length)]; S.last = x.id;
        if (x.mi) startMI(); else { for (const [k, amt] of x.ramps) S.ramps.push({ k, a: S.age, b: S.age + 9, amt: amt * (1 + S.troubles * 0.05) }); note('tr' + S.troubles, x.t); say('toast', { t: x.t, d: x.d, bad: true }); }
      }
      const N = C.news[S.news]; if (N && S.age >= N.at) { S.news++; note('news' + S.news, N.t); say('toast', { t: N.t, d: N.d, bad: !ph }); }
      if (M.geo !== S.geo) { S.geoT = (S.geoT || 0) + dt; if (S.geoT > 1.5) { S.geo = M.geo; S.geoT = 0; if (M.geo !== 'normal') note('g' + M.geo, DATA.GEO[M.geo][0]); say('geo', { g: M.geo }); } } else S.geoT = 0;
      if (lv.fib > 0.35) note('fib', 'Wall is scarred and stiff'); if (M.ef < 0.4) note('ef', 'EF drops below 40%'); if (S.lungs > 55 && !S.seen.lung) { note('lung', 'Fluid in the lungs'); say('toast', { t: 'Fluid in the lungs', d: M.ef >= 0.5 ? 'The stiff wall needs high pressure to fill. That pressure backs up into the lungs.' : 'What the ventricle cannot push forward backs up into the lungs.', bad: true }); }
      for (const k in S.cool) S.cool[k] = pos(S.cool[k] - dt);
      if (ph && S.age >= C.end && (M.o < 0.92 || S.lv.v < 135)) { S.age = C.end - 0.01; if (!S.seen.wait) { S.seen.wait = 1; say('toast', { t: 'Not ready for race day', d: 'Get Output past its mark. Widen both ventricles, then thicken them.' }); } }
      if (S.lungs >= 100) finish(failJar()); else if (S.liver >= 100) finish(S.rev ? 'eisen' : 'rhf');
      else if (S.age >= C.end) { finish(ph ? 'athlete' : S.rev ? 'eisen' : S.closed ? 'repaired' : M.ef <= 0.4 ? 'hfref' : M.ef < 0.5 ? 'hfmref' : M.w > 17 ? 'hfpef' : 'well'); S.over.won = true; }
      if (!S.over && S.age >= S.nextPick) { S.nextPick += 10; S.picks++; const pool = DATA.PERKS.map((p) => p.id), out = []; while (out.length < 3) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); S.pick = out; say('pick'); }
      return M;
    }
    function startMI() { const covered = load('sten') < 0.06 && own('stent') > 0; if (covered) { say('toast', { t: 'Plaque rupture', d: 'A clot forms in the LAD, but your stent work keeps some flow going.', bad: true }); infarct(0.35); return; } S.occl = 13; say('mi'); say('toast', { t: 'The LAD is blocked!', d: 'The front wall and apex are dying. Buy the stent before the timer runs out.', bad: true }); }

    return { C, S, ev, step, buy, stack, pull, squeeze, catchClot, perk, collect, price, stackCost, pullCost, shown, get M() { return M; } };
  }
  const E = { create }; if (typeof module !== 'undefined') module.exports = E; else root.ENGINE = E;
})(this);
