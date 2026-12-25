// Menus, orders, input and saving.
{
  const $ = (id) => document.getElementById(id), { nodes, organs, WORLDS, route, Game } = ENGINE, KEY = 'ef-save';
  let save = { lit: [], best: {}, stars: {}, played: {}, cases: false, names: true, sound: true };
  try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* play without saving */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* same */ } };
  const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
  let mouse = null, mode = 'menu', last = {}, cardT = 0, tipT = 0, demo, o2n = 0, streakShown = 0;

  const card = (head, text, dull, s = 6) => { $('card').children[0].textContent = head; $('card').children[1].textContent = text; $('card').className = dull ? 'on off' : 'on'; cardT = s; };
  const tip = (t, s = 2.4) => { $('tip').textContent = t; $('tip').className = 'on'; tipT = s; };
  const ef = (r) => (r.shots ? Math.round(100 * r.hits / r.shots) : null);
  const WHY = { wall: 'Missed! Wait until it lines up.', clot: 'Hit a clot. Shoot when it drifts aside.', plaque: 'Hit a chunk of plaque. Shoot when it drifts aside.', spasm: 'Vasospasm! Shoot when it opens.', valve: 'The valve was shut. Shoot when it opens.', chase: 'The embolus caught you!' };
  const EVENT = { svt: 'SVT! Everything speeds up!', dark: 'Syncope! Lights out!', chase: 'An embolus is after you! Keep moving!' };

  const on = (k, d) => {
    const play = mode === 'play', S = play ? SOUND : { fire() {}, land() {}, o2() {}, letter() {}, splat() {}, deliver() {}, fresh() {}, ride() {}, bump() {}, boss() {}, alarm() {} };
    if (k === 'fire') { v.puff(g.x + Math.cos(g.ang) * 95, g.y + Math.sin(g.ang) * 95, g.ang); v.kick(d.auto ? 7 : 11); S.fire(d.auto); if (play) navigator.vibrate?.(12); }
    if (k === 'land') { v.burst(g.x, g.y, '255,214,150', 7, 260); S.land(g.streak); if (play) { SOUND.level(g.streak); if (d.counted && !d.n.n && g.streak === 6) v.pop(g.x, g.y, 'On fire!', '#ffd34d'); else if (d.counted && !d.n.n && g.streak > 6 && g.streak % 5 === 0) v.pop(g.x, g.y, `${g.streak} in a row!`, '#ffd34d'); if (!d.n.n && d.n.f && !g.trunkOnly(d.n) && !told.has(d.n.base || d.n.id)) { told.add(d.n.base || d.n.id); card(d.e.name, d.n.f, true, 5); } } }
    if (k === 'ride') { S.ride(); if (play) { tip('Rocket ride! Steer around the clots.', 2.6); $('card').className = ''; cardT = 0; if (!mouse) g.scr = null; } }
    if (k === 'bump') { S.bump(); v.kick(14); v.burst(d.x, d.y, d.k === 'plaque' ? '243,194,77' : '165,28,58', 18); if (play) navigator.vibrate?.(35); }
    if (k === 'smash') { S.bump(); v.kick(8); v.burst(d.x, d.y, '255,180,60', 22); v.pop(d.x, d.y, 'Smash!', '#ffd34d'); }
    if (k === 'boss') { S.boss(d.b.hp); d.b.hit = 0.25; v.kick(d.b.hp ? 14 : 26); v.burst(d.x, d.y, '190,30,60', d.b.hp ? 24 : 60, d.b.hp ? 500 : 900); v.pop(d.x, d.y, d.b.hp ? 'Hit!' : 'Clot busted!', '#ffd34d'); }
    if (k === 'blocked') { S.bump(); v.kick(8); if (play) tip('Mouth shut! Shoot when it opens.'); }
    if (k === 'event' && play) { SOUND.alarm(); tip(EVENT[d.k], 4); if (d.k === 'svt') SOUND.rate(1.45); }
    if (k === 'calm') SOUND.rate(1);
    if (k === 'splat') { v.burst(d.x, d.y, '230,50,60', 22); v.kick(16); S.splat(); if (play) { navigator.vibrate?.(45); tip(g.fuseBlew ? 'The fuse ran out!' : WHY[d.why]); SOUND.level(0); } g.fuseBlew = false; }
    if (k === 'o2') { S.o2(o2n++); v.burst(d.x, d.y, '190,240,255', 4, 200); }
    if (k === 'letter') { S.letter(); v.pop(d.x, d.y, d.c, '#ffd34d'); v.burst(d.x, d.y, '255,201,51', 16); }
    if (k === 'deliver' || k === 'visit') {
      const goal = k === 'deliver'; if (!play) return;
      v.burst(d.n.ox, d.n.oy, goal ? '255,190,170' : '255,214,150', goal ? 34 : 12, 600); if (goal) { S.deliver(); v.kick(9); v.pop(d.n.x, d.n.y, 'Delivered!', '#fff'); } else if (d.fresh) S.fresh();
      card(d.n.n + (goal ? '' : d.wrong ? ' (not this one)' : ''), d.n.f, !goal, goal ? 7 : 5);
      if (!save.lit.includes(d.n.id)) { save.lit.push(d.n.id); keep(); }
    }
    if (k === 'order' && play) order(d.n);
  };
  const g = Game(on), v = View($('cv'), g), told = new Set();
  window.GAME = g; window.VIEW = v; g.lit = new Set(save.lit);

  const order = (n) => {
    const r = g.run, c = r.cases; $('kind').textContent = r.roam ? 'Free roam' : `${c ? 'Patient' : 'Deliver oxygen to'} ${r.orders.length > 1 ? `(${r.i + 1} of ${r.orders.length})` : ''}`;
    $('clock').hidden = !!r.roam; if (r.boss && !r.over && r.i === r.orders.length - 1) tip('Last one! A clot is blocking it. Shoot its open mouth 3 times.', 5);
    $('goal').className = c && !r.roam ? 'case' : ''; $('goal').textContent = r.roam ? 'Feed every organ' : c ? n.c : n.n;
    requestAnimationFrame(inset);
  };
  const inset = () => { v.inset = mode === 'menu' ? { t: 0, b: innerHeight * (innerWidth < 640 ? 0.55 : 0.4) } : { t: $('hud').offsetHeight + 6, b: v.inset.b || 84 }; $('tip').style.top = v.inset.t + 8 + 'px'; };

  const start = (w, o = {}) => {
    last = { w, o }; mode = 'play'; document.body.className = ''; $('panel').hidden = true; g.paused = false; v.map = false; v.snap = true; v.names = save.names; told.clear(); SOUND.init(); SOUND.set(save.sound); SOUND.level(0);
    const firstTime = !save.played[w.id] && !o.roam && w.first; g.lit = new Set(o.roam ? save.lit : []);
    g.start(w, { guided: !!firstTime, cases: save.cases, roam: o.roam, orders: firstTime ? [...w.first] : undefined }); if (o.roam) order(null);
    $('hint').hidden = !!o.roam; $('letters').hidden = !!o.roam; cardT = 0; $('card').className = ''; SOUND.rate(1); tip(firstTime ? 'Follow the oxygen. Tap when the valve opens.' : 'Tap when the valve opens', 5);
  };
  const menu = () => {
    mode = 'menu'; SOUND.rate(1); document.body.className = 'menu'; $('panel').hidden = true; g.paused = false; v.map = false; v.names = false; v.snap = true; SOUND.set(false); inset();
    const mix = organs[Math.floor(Math.random() * organs.length)]; g.lit = new Set(save.lit); demo = 0; g.start(WORLDS[5], { orders: [mix.id, 'spleen', 'l-kid', 'r-fin', 'l-dp', 'l-mcac'], guided: false });
    $('lit').textContent = `${save.lit.length} of ${organs.length} organs fed`;
    $('worlds').replaceChildren(...WORLDS.map((w) => { const b = el('button'); b.type = 'button'; const s = save.best[w.id]; b.append(w.name, el('small', '', w.sub)); if (s != null) b.append(el('em', '', `Best EF ${s}%${save.stars[w.id] ? `, ${save.stars[w.id]} of ${w.n * 3} ★` : ''}`)); b.onclick = () => start(w); return b; }));
  };

  const time = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const verdict = (e) => (e == null ? '' : e <= 40 ? 'Reduced. That is HFrEF territory (40% or less).' : e < 50 ? 'Mildly reduced (41 to 49%).' : e <= 70 ? 'Normal range. A healthy ventricle.' : 'Hyperdynamic. No real heart shoots this well.');
  const panel = (kind) => {
    const r = g.run, done = kind === 'done', e = ef(r), B = $('pbody'); g.paused = !done; $('panel').hidden = false; B.replaceChildren();
    $('ptitle').textContent = done ? (e == null ? 'Delivered' : `EF ${e}%`) : 'Paused'; $('psub').textContent = done ? verdict(e) : r.roam ? `${save.lit.length} of ${organs.length} organs fed` : `${r.i} of ${r.orders.length} delivered`;
    if (done) {
      const ga = el('div', 'gauge'), i = el('i'); i.style.left = `${Math.max(2, Math.min(98, e ?? 0))}%`; ga.append(i);
      const n = el('div', 'nums'); for (const [a, b] of [[`${r.hits}/${r.shots}`, 'shots landed'], [r.best, 'best streak'], [r.o2, 'O₂'], [time(r.time), 'time'], [`${r.letters.length}/4`, 'letters']]) { const s = el('span'); s.append(el('b', '', a), b); n.append(s); }
      const u = el('ul'); for (const [q, o] of r.log.entries()) { const li = el('li'), b = el('b', '', o.n + ' '); b.append(el('i', 'stars', '★'.repeat(r.stars[q])), el('i', 'stars off', '★'.repeat(3 - r.stars[q]))); li.append(b, el('span', '', route(o).filter((x) => !/^(Ascending|Descending|Aortic)/.test(x)).join(' → '))); u.append(li); } B.append(ga, n, u);
      const better = save.best[r.world.id] == null || e > save.best[r.world.id]; if (better) save.best[r.world.id] = e; const st = r.stars.reduce((a, b) => a + b, 0); save.stars[r.world.id] = Math.max(save.stars[r.world.id] || 0, st); save.played[r.world.id] = 1; keep();
    } else for (const [id, t] of [['names', 'Vessel names'], ['sound', 'Sound']]) { const l = el('label', 'tick'), c = el('input'); c.type = 'checkbox'; c.id = 'p-' + id; c.checked = save[id]; c.onchange = () => { save[id] = c.checked; keep(); opts(); v.names = save.names; SOUND.set(save.sound); }; l.append(c, t); B.append(l); }
    $('go').textContent = done ? 'New orders' : 'Keep going'; $('retry').hidden = done; $('go').onclick = done ? () => start(r.world) : resume; $('go').focus({ preventScroll: true });
  };
  const resume = () => { $('panel').hidden = true; g.paused = false; };
  $('retry').onclick = () => start(last.w, last.o); $('quit').onclick = menu; $('pause').onclick = () => { if (mode === 'play' && !g.run.over) panel('pause'); }; $('roam').onclick = () => start(WORLDS[5], { roam: true });
  $('hint').onclick = () => { g.hint(); $('hint').blur(); tip('Follow the oxygen'); }; const map = () => { v.map = !v.map; document.body.classList.toggle('mapping', v.map); $('map').textContent = v.map ? 'Back to game' : 'Map'; $('map').blur(); }; $('map').onclick = map;
  const opts = () => { for (const k of ['cases', 'names', 'sound']) $(k).checked = save[k]; }; for (const k of ['cases', 'names', 'sound']) $(k).onchange = () => { save[k] = $(k).checked; keep(); }; opts();

  // ---- Input. Point to aim, let go to fire. Anywhere on the screen works for the timed cannons.
  const cv = $('cv'), live = () => mode === 'play' && $('panel').hidden && !v.map; let down = false;
  const steer = (e) => { mouse = e.pointerType === 'mouse' ? [e.clientX, e.clientY] : null; if (g.state === 'ride' || mouse) g.scr = [e.clientX, e.clientY]; };
  const aim = (e) => { if (g.state !== 'in' || g.kind(g.cur) !== 'aim') return; const [x, y] = v.toWorld(e.clientX, e.clientY); if (Math.hypot(x - g.x, y - g.y) < 45) return; const a = Math.atan2(y - g.y, x - g.x); g.want = a; if (e.type === 'pointerup' || e.pointerType !== 'mouse') g.ang = a; };
  cv.addEventListener('pointerdown', (e) => { if (v.map) { map(); return; } if (!live()) return; e.preventDefault(); steer(e); g.scr = [e.clientX, e.clientY]; if (g.state !== 'in') return; const k = g.kind(g.cur); if (k === 'aim') { down = g.cur; aim(e); cv.setPointerCapture?.(e.pointerId); } else { down = false; g.fire(); } });
  cv.addEventListener('pointermove', (e) => { if (live()) steer(e); if (live() && (down || e.pointerType === 'mouse')) aim(e); });
  cv.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') g.scr = null; if (live() && down && down === g.cur) { aim(e); g.fire(); } down = false; });
  cv.addEventListener('pointercancel', () => { down = false; });
  const K = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };
  addEventListener('keydown', (e) => {
    if (mode !== 'play') return; const k = K[e.key] || K[e.key.toLowerCase()];
    if (e.key === 'Escape' || e.key === 'p') { if (g.run.over) return; if (g.paused) resume(); else panel('pause'); return; } if (!$('panel').hidden) return;
    if (k) { g.keys[k] = true; e.preventDefault(); } if (e.key === ' ' || e.key === 'Enter') { if (e.target.tagName === 'BUTTON') return; e.preventDefault(); if (v.map) map(); else if (!e.repeat) g.fire(); } if (e.key === 'm') map(); if (e.key === 'h' && !g.run.roam) g.hint();
  });
  addEventListener('keyup', (e) => { const k = K[e.key] || K[e.key.toLowerCase()]; if (k) g.keys[k] = false; }); addEventListener('blur', () => { g.keys = {}; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && !g.run.over && !g.paused) panel('pause'); });
  addEventListener('resize', () => { v.size(); inset(); });

  // ---- Loop
  const show = (id, s) => { s = String(s); if ($(id).textContent !== s) $(id).textContent = s; }; let was = performance.now(), slow = 1;
  const frame = (now) => {
    const dt = Math.min(0.04, (now - was) / 1000); was = now; const r = g.run;
    if (mode === 'menu') { if (r.over) menu(); else g.bot(nodes.get(r.orders[r.i])); }
    slow += ((r.over ? 0.3 : 1) - slow) * Math.min(1, dt * 8); g.ptr = g.scr && mode === 'play' ? v.toWorld(...g.scr) : null; if (!v.map) g.update(dt * slow); v.draw(g.paused ? 0 : dt);
    if (mode === 'play') {
      const e = ef(r); show('ef', e == null ? '–' : e + '%'); show('o2', r.o2); if (!r.roam) { const q = r.clock / r.par; $('clock').firstElementChild.style.transform = `scaleX(${q})`; $('clock').className = q > 0.35 ? '' : 'low'; } show('here', g.cur.vessel.replace(/ \(.*/, '')); const want = !v.map && cardT > 0 && innerWidth < 800 ? 84 + $('card').offsetHeight : 84; v.inset.b += (want - v.inset.b) * Math.min(1, dt * 6); [...$('letters').children].forEach((i) => i.classList.toggle('on', r.letters.includes(i.textContent)));
      if (!g.paused) { if (cardT > 0 && (cardT -= dt) <= 0) $('card').className = ''; if (tipT > 0 && (tipT -= dt) <= 0) $('tip').className = ''; }
      if (r.over && g.doneT > 0.75 && $('panel').hidden) panel('done');
    }
    requestAnimationFrame(frame);
  };
  menu(); requestAnimationFrame(frame);
}
