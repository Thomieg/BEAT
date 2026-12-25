// Loop, touch, screen panels.
{
  const $ = (q) => document.getElementById(q), cv = $('cv'), c = cv.getContext('2d'), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, D, G = null, mode = 'menu', T = 0, geom = null, view = { x: 0, y: 0, k: 1 }, coins = [], bits = [], ui = {}, drag = null, ptr = { x: -999, y: -999 }, chain = 0, chainT = 0, toasts = [], toastT = 0, shake = 0, flash = 0, paused = false, coach = 0, lastUI = 0, shownIds = new Set();
  const store = (() => { try { return JSON.parse(localStorage.getItem('wall-stress-save')) || {}; } catch { return {}; } })(); store.best = store.best || {}; store.jars = store.jars || {};
  const save = () => { try { localStorage.setItem('wall-stress-save', JSON.stringify(store)); } catch { /* private window */ } };
  const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
  const size = () => { D = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; }; addEventListener('resize', size); size();
  const small = () => W <= 820;

  // ---------- play ----------
  function start(id, S) {
    G = ENGINE.create(id, S); mode = 'play'; paused = false; coins = []; bits = []; ui = {}; toasts = []; toastT = 0; coach = 0; chain = 0; shownIds = new Set(); drag = null; document.body.className = ''; $('panel').hidden = true; $('toast').hidden = true; $('shop').textContent = ''; $('shop').scrollLeft = 0; $('cname').textContent = G.C.name; refresh(true); if (S && S.over) over(); else if (S && S.pick) pick();
  }
  const toScreen = (p) => [view.x + p[0] * view.k, view.y + p[1] * view.k], toLocal = (x, y) => [(x - view.x) / view.k, (y - view.y) / view.k];
  function spawn(n, v, strong) {
    for (let i = 0; i < n; i++) { const rv = Math.random() < 0.25, a = rv ? geom.ro : geom.out, p = toScreen(a[Math.floor((0.12 + Math.random() * 0.6) * (a.length - 1))]), w = (rv ? Math.PI * 0.85 : Math.PI * 0.2) + (Math.random() - 0.5) * 1.6, q = 130 + Math.random() * 190; coins.push({ x: p[0], y: p[1], vx: Math.cos(w) * q * 0.85, vy: Math.sin(w) * q * 0.55 - 150, v, t: 0, r: strong ? 8.5 : 7, s: strong, d: Math.random() * 6 }); }
    if (coins.length > 90) coins.splice(0, coins.length - 90);
  }
  const burst = (x, y, n, col, q = 220) => { if (!reduce) for (let i = 0; i < n; i++) { const w = Math.random() * 6.3; bits.push({ x, y, vx: Math.cos(w) * q * Math.random(), vy: Math.sin(w) * q * Math.random() - 60, t: 0, col, r: 2 + Math.random() * 4 }); } };
  const say = (x, y, s, col = '#4a0a20', z = 20) => bits.push({ x, y, vx: 0, vy: -55, t: 0, s, col, z });
  const toast = (t, d, bad) => { if (toasts.length > 2) toasts.shift(); toasts.push({ t, d, bad }); };
  function events() {
    for (const e of G.ev.splice(0)) {
      if (e.type === 'fill') { SOUND.s1(false); const M = G.M; if (M.k > 1.75) setTimeout(() => SOUND.s4(), 60000 / M.hr * 0.62); }
      if (e.type === 'beat') { SOUND.s1(e.strong); spawn(e.n, e.v, e.strong); const M = G.M, b = 60000 / M.hr / 0.82; setTimeout(() => { SOUND.s2(); if (G && (M.geo === 'dil' || M.ef < 0.45)) setTimeout(() => SOUND.s3(), 130); }, b * 0.3); if (e.strong && !reduce) shake = 5; }
      if (e.type === 'strong') { SOUND.strong(e.n); const p = toScreen(geom.ring); say(p[0], p[1] - 20, e.n >= 3 ? `Strong beat, ${Math.floor(e.n)} in a row` : 'Strong beat', '#fff', 22); burst(p[0], p[1], 14, '#ffe27a'); }
      if (e.type === 'stack') { SOUND.brick(); ui.stack = { side: e.side, k: 0 }; ui.kick = 1; }
      if (e.type === 'pull') { SOUND.snap(e.p); }
      if (e.type === 'toast') { toast(e.t, e.d, e.bad); (e.bad ? SOUND.warn : SOUND.good)(); }
      if (e.type === 'buy') { (e.trick ? SOUND.trick : SOUND.buy)(); toast(e.t, e.d, false); }
      if (e.type === 'poor') { SOUND.poor(); const m = $('money'); m.classList.remove('no'); void m.offsetWidth; m.classList.add('no'); if (ptr.x > 0) say(ptr.x, ptr.y - 26, `${e.need} ATP short`, '#a3123a', 18); }
      if (e.type === 'embolus') SOUND.clot(); if (e.type === 'caught') { SOUND.caught(); const p = toScreen(geom.emb || [0, 0]); burst(p[0], p[1], 26, '#74152e', 300); say(p[0], p[1], 'Caught it', '#fff', 24); }
      if (e.type === 'stroke') { SOUND.tear(); flash = 1; shake = 12; } if (e.type === 'tear') { SOUND.tear(); flash = 1; shake = 18; } if (e.type === 'reverse') { SOUND.flip(); flash = 0.6; } if (e.type === 'mi') { SOUND.clot(); shake = 10; }
      if (e.type === 'geo') { const g = $('geo'); if (!reduce) g.animate([{ transform: 'scale(1.15)' }, { transform: 'none' }], 350); }
      if (e.type === 'pick') pick(); if (e.type === 'over') setTimeout(() => G && G.S.over && over(), G.S.over && G.S.over.jar === 'rupture' ? 1500 : 900);
    }
  }
  const pickUp = (k) => { G.collect(k.v); chain++; chainT = 0.7; SOUND.coin(chain); if (chain % 12 === 0) { G.collect(k.v * 4); say(k.x, k.y - 14, `${chain} in a row, bonus`, '#a3123a', 18); burst(k.x, k.y, 10, '#fff'); } const m = $('money'); m.classList.remove('bump'); void m.offsetWidth; m.classList.add('bump'); };
  function moveCoins(dt) {
    const top = $('hud').offsetHeight, floor = H - $('shop').offsetHeight - 10 - (small() ? $('read').offsetHeight + 6 : 0), rad = (ptr.touch ? 58 : 46) * (1 + 0.45 * (G.S.perks.magnet || 0)), hunt = !drag && ptr.x > 0; chainT -= dt; if (chainT < 0) chain = 0;
    for (let i = coins.length - 1; i >= 0; i--) { const k = coins[i]; k.t += dt;
      if (k.go) { k.go += dt * 3.2; k.x += (38 - k.x) * Math.min(1, dt * 11); k.y += (26 - k.y) * Math.min(1, dt * 11); if (k.go > 2) coins.splice(i, 1); continue; }
      k.vy += 520 * dt; k.x += k.vx * dt; k.y += k.vy * dt; if (k.y > floor) { k.y = floor; k.vy *= -0.38; k.vx *= 0.7; } if (k.x < 10) { k.x = 10; k.vx = Math.abs(k.vx) * 0.6; } if (k.x > W - 10) { k.x = W - 10; k.vx = -Math.abs(k.vx) * 0.6; } if (k.y < top + 8) { k.y = top + 8; k.vy = 0; }
      if (hunt && k.t > 0.18) { const dx = ptr.x - k.x, dy = ptr.y - k.y, d = Math.hypot(dx, dy); if (d < 24) { pickUp(k); k.go = 1; } else if (d < rad) { k.x += dx * Math.min(1, dt * 14); k.y += dy * Math.min(1, dt * 14); } }
      if (k.t > 5.5 && !k.go) { G.collect(k.v * 0.5); k.go = 1; k.lost = 1; } }
  }

  // ---------- touch ----------
  function hit(x, y) {
    if (!geom) return null; const [lx, ly] = toLocal(x, y), S = G.S; if (S.emb > 0 && geom.emb && Math.hypot(geom.emb[0] - lx, geom.emb[1] - ly) < 40 / Math.min(1, view.k)) return { k: 'clot' };
    let best = null; const tol = 13 / view.k, try1 = (A, B, side, f) => { for (let i = 0; i < A.length; i++) { const mx = (A[i][0] + B[i][0]) / 2, my = (A[i][1] + B[i][1]) / 2, d = Math.hypot(lx - mx, ly - my) - Math.hypot(A[i][0] - B[i][0], A[i][1] - B[i][1]) / 2; if (d < tol && (!best || d < best.d)) best = { k: 'wall', side, i, d, ...f(i) }; } };
    try1(geom.inn, geom.out, 'lv', (i) => ({ th: i / DRAW.N * Math.PI, n: geom.nor[i], fix: i >= geom.at })); try1(geom.ri, geom.ro, 'rv', (i) => ({ th: i / (geom.ri.length - 1), n: [-0.98, 0.2], fix: false }));
    if (best) return best; const poly = (P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > ly) !== (P[j][1] > ly) && lx < (P[j][0] - P[i][0]) * (ly - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) s = !s; return s; };
    return poly(geom.inn) || poly([...geom.ri, ...[...geom.sep].reverse()]) ? { k: 'blood' } : null;
  }
  const busy = () => mode !== 'play' || paused || !G || G.S.over || G.S.pick;
  cv.addEventListener('pointerdown', (e) => { SOUND.init(); if (busy()) return; ptr = { x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse' }; const h = hit(e.clientX, e.clientY); if (!h) return; if (h.k === 'clot') { G.catchClot(); return; } if (h.k === 'blood') { if (G.squeeze() === false) SOUND.miss(); return; } drag = { ...h, x: e.clientX, y: e.clientY, p: 0, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch { /* fine */ } });
  cv.addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.touch = e.pointerType !== 'mouse'; if (!drag || drag.id !== e.pointerId) { if (!ptr.touch && mode === 'play') { const h = busy() ? null : hit(e.clientX, e.clientY); cv.style.cursor = h ? (h.k === 'wall' && !h.fix ? 'grab' : 'pointer') : 'default'; } return; } if (drag.fix) return; const d = ((e.clientX - drag.x) * drag.n[0] + (e.clientY - drag.y) * drag.n[1]) / view.k, was = drag.p; drag.p = clamp((d - 6) / 62, 0, 1.45); const max = G.S.atp / G.pullCost(drag.side); if (drag.p > max) drag.p = max; if (Math.floor(drag.p * 9) !== Math.floor(was * 9)) SOUND.creak(drag.p); });
  const up = (e) => { if (drag && drag.id === e.pointerId) { const d = drag; drag = null; ui.pull = null; if (busy()) return; const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y); if (d.p >= 0.2) { G.pull(d.side, d.p, d.th); ui.snap = { side: d.side, th: d.th, a: d.p * 40, t: 0, px: d.p * 40 }; say(e.clientX, e.clientY - 24, 'In series, wider'); } else if (moved < 14) { if (G.stack(d.side)) say(e.clientX, e.clientY - 24, 'In parallel, thicker'); } else if (!d.fix && G.S.atp < G.pullCost(d.side) * 0.2) G.pull(d.side, 1, d.th); } if (e.pointerType !== 'mouse') ptr = { x: -999, y: -999, touch: true }; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', (e) => { drag = null; ui.pull = null; void e; ptr.x = -999; });
  addEventListener('keydown', (e) => { if (mode !== 'play' || e.repeat) return; if (e.key === 'Escape' || e.key === 'p') { if (!busy() || paused) pause(!paused); return; } if (busy() || e.target.closest('button') && e.key === ' ') return; const side = e.shiftKey ? 'rv' : 'lv', k = e.key.toLowerCase(); if (k === ' ') { e.preventDefault(); SOUND.init(); if (geom.emb && G.S.emb > 0) G.catchClot(); else if (G.squeeze() === false) SOUND.miss(); } if (k === 's') G.stack(side); if (k === 'd' && G.pull(side, 1, side === 'lv' ? 0.8 : 0.35)) ui.snap = { side, th: side === 'lv' ? 0.8 : 0.35, a: 40, t: 0, px: 40 }; });

  // ---------- readouts ----------
  const GAUGE = [
    ['Output', (M) => clamp(M.o / 1.3, 0.03, 1), 0.92 / 1.3, (M) => M.o >= 0.92, 'Blood pumped forward each minute, against what the body needs. Too low? Widen the chamber that is falling behind, or fix the leak.'],
    ['Wall stress', (M) => clamp(M.s / 2.2, 0.03, 1), 1.2 / 2.2, (M) => M.s <= 1.2, 'Laplace: pressure times radius, over two times the wall. Above the mark, muscle weakens and scars. Thicken the wall to bring it down.'],
    ['Wall oxygen', (M) => clamp(M.ox / 2.2, 0.03, 1), 1 / 2.2, (M) => M.ox >= 1, 'Oxygen reaching the muscle, against what it burns. Thick walls, high stress and narrow coronaries all use it up. Capillaries and stents help.'],
    ['Filling pressure', (M) => clamp(M.w / 34, 0.03, 1), 17 / 34, (M) => M.w <= 17, 'How hard blood must push to fill the left ventricle. A stiff or failing ventricle needs more. Above the mark, the lungs fill with fluid.'],
  ];
  $('gauges').append(...GAUGE.map(([n, , , , d]) => { const b = el('button', n); b.type = 'button'; b.append(el('i')); b.onclick = () => { toasts = [{ t: n, d }]; toastT = 0; }; return b; }));
  function advice(S, M) {
    if (G.C.coach && coach < 5) return ['Move over the gold ATP to collect it.', 'Tap the wall on the right side of the picture. Each tap stacks one layer.', 'Now grab that wall, pull outward and let go before it turns red.', 'Tap inside the chamber when the ring turns gold for a strong beat.', 'The blue right side pumps the same blood. Build it too: tap or pull its wall.'][coach];
    if (S.occl > 0) return `Buy the stent. ${Math.ceil(S.occl)} seconds left.`; if (S.emb > 0) return 'Tap the loose clot before it reaches the aorta!';
    if (S.scar && S.scar.soft > 0) return 'The new scar is soft. Do not pull the red side until it firms up.';
    if (S.rev) return 'Shunt reversed. Slow the damage and hold on as long as you can.';
    if (M.o < 0.92) return M.lim === 'rv' ? 'The blue right side cannot keep up. Thicken it or pull it wider.' : M.ef < 0.4 ? 'The muscle is weak. Lower its stress and buy medicine that lets it recover.' : 'The body needs more blood. Pull the red side wider.';
    if (M.s > 1.2) return 'Wall stress is high. Tap the red side to thicken its wall.'; if (M.w > 17 && M.k > 1.8 && M.rs < 1.5) return 'The wall is stiff and hard to fill. More stacking makes that worse.'; if (M.rs > 1.25) return 'Lung pressure is high. Tap the blue side to thicken its wall.';
    if (M.ox < 1) return M.sten > 0.15 ? 'The wall is starved. Stent the artery or buy capillaries.' : 'The wall is starved. Buy capillaries.';
    if (M.w > 17) return M.k > 1.8 ? 'The wall is stiff and hard to fill. More stacking makes that worse.' : 'Pressure is backing up into the lungs.';
    if (M.H > 0) return 'In balance. Save up to close the hole before the lung artery narrows.'; if (M.as > 15 || M.leak > 0.16) return 'In balance for now. Save up for a new valve.'; return 'In balance. Spend on mitochondria and capillaries.';
  }
  const PASS = [(S) => S.earned > 12, (S) => S.stacks > 0, (S) => S.pulls > 0, (S) => S.seenStrong, (S) => S.rstacks + S.rpulls > 0];
  function refresh(force) {
    if (!force && T - lastUI < 0.12) return; lastUI = T; const S = G.S, M = G.M; if (S.strong) S.seenStrong = true; while (G.C.coach && coach < 5 && PASS[coach](S)) coach++;
    $('atp').textContent = Math.floor(S.atp); $('age').textContent = `Age ${Math.floor(S.age)}`; $('geo').textContent = S.bulge > 0.35 ? (S.geo === 'normal' ? 'Ventricular aneurysm' : GEO[S.geo][0] + ', aneurysm') : GEO[S.geo][0];
    const n = $('nums'), v = [`EF ${Math.round(M.ef * 100)}%`, `Wall ${Math.round(S.lv.h)} mm`, `LV volume ${Math.round(S.lv.v)} mL`]; if (S.sat < 97.5) v.push(`O₂ sat ${Math.round(S.sat)}%`); if (S.strokes) v.push(`Strokes ${S.strokes} of 3`); while (n.children.length < v.length) n.append(el('span')); while (n.children.length > v.length) n.lastChild.remove(); v.forEach((s, i) => { n.children[i].textContent = s; });
    const z = small() ? 13 : 15; $('lp').style.fontSize = clamp(z * M.PV / 120, 10, 27) + 'px'; $('lr').style.fontSize = clamp(z * M.r ** 1.6, 10, 27) + 'px'; $('lh').style.fontSize = clamp(z * S.lv.h / 10, 10, 27) + 'px'; $('advice').textContent = advice(S, M);
    GAUGE.forEach(([, f, m, ok], i) => { const b = $('gauges').children[i].lastChild; b.style.setProperty('--f', f(M).toFixed(3)); b.style.setProperty('--m', (m * 100).toFixed(1) + '%'); b.style.setProperty('--c', ok(M) ? '#7ed0a4' : '#ff6f5e'); });
    const shop = $('shop'); for (const i of SHOP) {
      const has = G.shown(i.id); let b = $('s-' + i.id); if (!has) { if (b) b.remove(); shownIds.delete(i.id); continue; }
      if (!b) { b = el('button', null, i.med ? 'med' : ''); b.type = 'button'; b.id = 's-' + i.id; b.append(el('b', i.name), el('span', i.what), el('em')); b.onclick = () => { SOUND.init(); if (busy()) return; const p = b.getBoundingClientRect(); ptr = { x: -999, y: -999 }; if (G.buy(i.id)) burst(p.x + p.width / 2, p.y, 16, '#ffe27a'); else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); } refresh(true); }; if (i.med) { const first = [...shop.children].find((q) => !q.classList.contains('med')); shop.insertBefore(b, first || null); if (T > 1) b.classList.add('new'); } else shop.append(b); }
      const p = G.price(i.id), cool = S.cool[i.id] || 0; b.lastChild.textContent = i.trick ? 'Try it' : cool > 0 ? `${Math.ceil(cool)} s` : `${p} ATP`; b.classList.toggle('poor', S.atp < p || cool > 0); b.classList.toggle('urgent', i.id === 'stent' && S.occl > 0);
    }
  }

  // ---------- panels ----------
  const panel = (...kids) => { $('box').replaceChildren(...kids); $('panel').hidden = false; $('panel').scrollTop = 0; };
  const row = (...b) => { const r = el('div', null, 'row'); r.append(...b.map(([t, f, m]) => { const x = el('button', t, m ? 'main' : ''); x.type = 'button'; x.onclick = f; return x; })); return r; };
  function pick() { const g = el('div', null, 'cards'); G.S.pick.forEach((id) => { const p = PERKS.find((q) => q.id === id), b = el('button'); b.type = 'button'; b.append(el('b', p.name), el('span', p.d)); b.onclick = () => { G.perk(id); $('panel').hidden = true; SOUND.buy(); }; g.append(b); }); drag = null; ui.pull = null; panel(el('h2', `Age ${Math.floor(G.S.age)}. Pick one habit.`), g); }
  function pause(on) { if (!G || G.S.over || G.S.pick) return; paused = on; $('panel').hidden = !on; if (on) { const p = el('p', 'Collect ATP by moving over it. Tap a wall to stack sarcomeres in parallel, which thickens it. Pull a wall outward to add them in series, which widens the chamber. Tap inside the heart when the ring turns gold. Keys: Space for a strong beat, S to thicken, D to widen, Shift for the right side.'); panel(el('h2', 'Paused'), p, row(['Keep playing', () => pause(false), 1], ['Start over', () => start(G.C.id)], ['All cases', menu])); } }
  $('pause').onclick = () => pause(true);
  const pathOf = (log) => { const u = el('ol', null, 'path'); log.forEach(([a, t]) => { const li = el('li'); li.append(el('b', a), ' ' + t); u.append(li); }); return u; };
  const slim = (S) => { const o = { id: S.id, lv: S.lv, rv: S.rv, scar: S.scar, bulge: S.bulge, clot: S.clot, Rp: S.Rp, rev: S.rev, closed: S.closed, sat: S.sat, lungs: 0, liver: 0, beats: 1, emb: 0, occl: 0, strong: false, phase: 0.6 }; return JSON.parse(JSON.stringify(o)); };
  function jarCard(id, j, head, extra) { const J = JARS[id], e = el('div', null, 'end'), k = document.createElement('canvas'), d = el('div'); k.width = 420; k.height = 560; DRAW.jar(k, j.S, j.M); d.append(el('h2', J.name)); if (J.full) d.append(el('p', J.full)); d.append(el('p', J.why), el('p', J.sign, 'sign')); e.append(k, d); return [el('p', head), e, pathOf(j.log), extra]; }
  function over() {
    const S = G.S, O = S.over, id = O.jar, fresh = !store.jars[id], j = { S: slim(S), M: O.m, log: S.log.slice(-9), age: O.age }; if (!S.saved) { S.saved = true; if (fresh || O.age >= store.jars[id].age) store.jars[id] = j; const old = store.best[S.id] || 0; if (O.age > old) store.best[S.id] = O.age; (store.done = store.done || {})[S.id] = 1; save(); }
    (JARS[id].win ? SOUND.win : SOUND.lose)(); const i = CASES.findIndex((q) => q.id === S.id), nx = CASES[i + 1];
    panel(...jarCard(id, j, `${O.won ? `Made it to age ${O.age}.` : `The heart gave out at age ${O.age}.`}${fresh ? ' New jar for the shelf.' : ''}`, row(['Try again', () => start(S.id), !JARS[id].win || !nx], ...(nx ? [[`Next: ${nx.name}`, () => start(nx.id), JARS[id].win]] : []), ['All cases', menu])));
  }
  function menu() {
    mode = 'menu'; G = null; paused = false; document.body.className = 'menu'; $('panel').hidden = true; $('menu').scrollTop = 0; const next = CASES.find((q) => !(store.done || {})[q.id]) || CASES[CASES.length - 1];
    $('cases').replaceChildren(...CASES.map((q) => { const b = el('button', null, q === next ? 'next' : ''); b.type = 'button'; b.append(el('b', q.name), el('span', q.line)); if (store.best[q.id]) b.append(el('em', q.endless || store.best[q.id] < q.end ? `Best: ${store.best[q.id]}` : 'Done')); b.onclick = () => { SOUND.init(); start(q.id); }; return b; }));
    $('jars').replaceChildren(...Object.keys(JARS).map((id) => { const j = store.jars[id], b = el('button'); b.type = 'button'; if (j) { const k = document.createElement('canvas'); k.width = 240; k.height = 320; try { DRAW.jar(k, j.S, j.M); } catch { /* old save */ } b.append(k, el('span', JARS[id].name)); b.onclick = () => panel(...jarCard(id, j, `Reached age ${j.age}.`, row(['Close', () => { $('panel').hidden = true; }, 1]))); } else { b.append(el('span', '?', 'empty'), el('span', 'Not found yet')); b.onclick = () => {}; } return b; }));
  }
  $('sound').checked = store.sound !== false; SOUND.set($('sound').checked); $('sound').onchange = (e) => { store.sound = e.target.checked; SOUND.set(e.target.checked); SOUND.init(); save(); };

  // ---------- frame ----------
  const demo = ENGINE.create('pressure'), POSES = [['Normal heart', 120, 10, 0], ['Concentric hypertrophy', 100, 19, 0.35], ['Normal heart', 120, 10, 0], ['Dilated ventricle', 285, 8.5, 0.3]];
  function backdrop(x, y) { c.fillStyle = '#f6b92f'; c.fillRect(0, 0, W, H); c.fillStyle = '#f9c84f'; for (let i = 0; i < 24; i += 2) { const a = i / 24 * 6.283 + 0.06, b = (i + 1) / 24 * 6.283 + 0.06, R = W + H; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); c.lineTo(x + Math.cos(b) * R, y + Math.sin(b) * R); c.fill(); } }
  let last = 0; function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; T += dt; c.setTransform(D, 0, 0, D, 0, 0);
    if (mode === 'menu') {
      const sc = $('menu').scrollTop, m = small(), S = demo.S, i = Math.floor(T / 4) % 4, p = POSES[i], q = Math.min(1, dt * 2.6); S.phase = (S.phase + dt * 0.95) % 1; if (S.phase < dt) S.beats++; S.lv.v += (p[1] - S.lv.v) * q; S.lv.h += (p[2] - S.lv.h) * q; S.lv.fib += (p[3] - S.lv.fib) * q; S.lv.c = i === 3 ? 0.62 : 1; S.age = 35; const M = demo.step(0); view = m ? { x: W / 2, y: 128 - sc, k: 0.5 } : { x: W * 0.5 + 240 + (W - 1000) * 0.12, y: H * 0.47 - sc, k: Math.min((H - 90) / 500, (W - 520) / 540) };
      backdrop(view.x, view.y); c.save(); c.translate(view.x, view.y); c.scale(view.k, view.k); DRAW.heart(c, S, M, {}, { t: T }); if (!m) DRAW.text(c, p[0], 40, 262, { z: 24 }); c.restore(); return;
    }
    const S = G.S, stop = paused || S.pick || S.over; if (!stop) { G.step(dt); moveCoins(dt); }
    if (toastT <= 0 && toasts.length) { const t = toasts.shift(), b = $('toast'); b.hidden = true; void b.offsetWidth; b.children[0].textContent = t.t; b.children[1].textContent = t.d; b.className = t.bad ? 'bad' : ''; b.hidden = false; toastT = 3.2 + (t.d || '').length * 0.028; if (toasts.length) toastT *= 0.75; } else if (toastT > 0 && !stop) { toastT -= dt; if (toastT <= 0 && !toasts.length) $('toast').hidden = true; }
    if (drag) { ui.pull = { side: drag.side, th: drag.th, px: Math.min(drag.p, 1.45) * 46 }; } if (ui.snap) { ui.snap.t += dt; ui.snap.px = ui.snap.a * Math.exp(-ui.snap.t * 5.5) * Math.cos(ui.snap.t * 26); if (ui.snap.t > 0.9) ui.snap = null; } if (ui.stack) { ui.stack.k += dt * 2.6; if (ui.stack.k >= 1) ui.stack = null; } if (ui.kick) { ui.kick = Math.max(0, ui.kick - dt * 3); ui.wob = Math.sin(ui.kick * 16) * ui.kick * 0.6; } if (reduce) { ui.wob = 0; ui.snap = null; }
    const top = $('hud').offsetHeight, bot = $('shop').offsetHeight + (small() ? $('read').offsetHeight + 6 : 0), h = H - top - bot; view.k = Math.min(h / 478, W / (small() ? 500 : 620)); view.x = W * 0.5 + (small() ? 0 : Math.min(60, W * 0.03)); view.y = top + h * 0.5 + 4 * view.k;
    shake = Math.max(0, shake - dt * 40); if (shake && !reduce) { view.x += (Math.random() - 0.5) * shake; view.y += (Math.random() - 0.5) * shake; }
    backdrop(view.x, view.y); c.save(); c.translate(view.x, view.y); c.scale(view.k, view.k); geom = DRAW.heart(c, S, G.M, ui, { t: T });
    if (drag && drag.p > 0.05) { const a = drag.side === 'lv' ? geom.out : geom.ro, p = a[drag.i], n = drag.n, red = drag.p > 1, X = p[0] + n[0] * 34, Y = p[1] + n[1] * 34; c.lineWidth = 9; c.strokeStyle = '#4a0a20'; c.beginPath(); c.arc(X, Y, 19, 0, 6.3); c.stroke(); c.lineWidth = 6; c.strokeStyle = red ? '#ff3b3b' : '#7ed0a4'; c.beginPath(); c.arc(X, Y, 19, -1.57, -1.57 + 6.283 * Math.min(1, drag.p)); c.stroke(); DRAW.text(c, red ? 'Too far!' : `${Math.ceil(G.pullCost(drag.side) * Math.min(1, drag.p))} ATP`, X + n[0] * 8, Y + 38, { z: 17, f: red ? '#c3122f' : undefined }); }
    if (G.C.coach && coach >= 1 && coach < 5 && !drag) { const k = (T % 1.4) / 1.4, w = coach === 4 ? geom.ro[8] : coach === 3 ? geom.ring : geom.out[17], n = coach === 2 ? 60 * k : 0, x = w[0] + n, y = w[1] + n * 0.3; c.globalAlpha = 0.9; c.lineWidth = 5; c.strokeStyle = '#fff'; c.beginPath(); c.arc(x, y, 14 + (coach === 2 ? 0 : 16 * k), 0, 6.3); c.stroke(); c.globalAlpha = 1; }
    const hh = drag || (ptr.x > 0 && !ptr.touch && !stop ? hit(ptr.x, ptr.y) : null); if (!drag && hh && hh.k === 'wall') { const p = hh.side === 'lv' ? geom.out[hh.i] : geom.ro[hh.i]; DRAW.text(c, `Thicken ${G.stackCost(hh.side)}${hh.fix ? '' : `, widen ${G.pullCost(hh.side)}`} ATP`, p[0] + (hh.side === 'lv' && !hh.fix ? 30 : -30), p[1] + 34, { z: 15 }); }
    c.restore();
    if (!small() && W > 980) DRAW.loop(c, W - 236, H - $('shop').offsetHeight - 176, 220, 162, S, G.M);
    for (const k of coins) { const s = k.go ? Math.max(0.3, 2 - k.go) : 1, r = k.r * s; c.globalAlpha = k.lost ? 0.5 : k.t > 4.3 && !k.go ? 0.55 + 0.45 * Math.sin(k.t * 22) : 1; c.fillStyle = '#4a0a20'; for (const [dx, dy] of [[-1, 0.5], [0, -0.6], [1, 0.5]]) { c.beginPath(); c.arc(k.x + dx * r, k.y + dy * r, r * 0.86, 0, 6.3); c.fill(); } c.fillStyle = k.s ? '#fff' : '#ffe14d'; for (const [dx, dy] of [[-1, 0.5], [0, -0.6], [1, 0.5]]) { c.beginPath(); c.arc(k.x + dx * r, k.y + dy * r, r * 0.56, 0, 6.3); c.fill(); } } c.globalAlpha = 1;
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t > (b.s ? 1.1 : 0.7)) { bits.splice(i, 1); continue; } b.x += b.vx * dt; b.y += b.vy * dt; if (b.s) { c.globalAlpha = Math.min(1, (1.1 - b.t) * 3); c.font = `400 ${b.z}px 'Dela Gothic One',sans-serif`; c.textAlign = 'center'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = b.col === '#fff' ? '#4a0a20' : '#fff4d8'; const hw = c.measureText(b.s).width / 2 + 8, x = clamp(b.x, hw, Math.max(hw, W - hw)); c.strokeText(b.s, x, b.y); c.fillStyle = b.col; c.fillText(b.s, x, b.y); } else { b.vy += 420 * dt; c.globalAlpha = 1 - b.t / 0.7; c.fillStyle = b.col; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 6.3); c.fill(); } c.globalAlpha = 1; }
    if (S.rev) { c.fillStyle = `rgba(45,60,160,${clamp((98 - S.sat) / 150, 0, 0.24)})`; c.fillRect(0, 0, W, H); } if (flash > 0) { flash -= dt * 1.6; c.fillStyle = `rgba(200,20,50,${Math.max(0, flash) * 0.6})`; c.fillRect(0, 0, W, H); }
    events(); refresh(false);
  }
  menu(); const hot = window.claude && window.claude.hot, boot = (d) => { if (d && d.S && !d.S.over) { start(d.S.id, d.S); pause(true); } }; if (hot) { hot.snapshot(() => ({ S: G ? G.S : null })); if (hot.ready) hot.ready(boot); else boot(hot.data); }
  window.GAME = { get G() { return G; }, get geom() { return geom; }, toScreen, start, get coins() { return coins; } }; requestAnimationFrame(frame);
}
