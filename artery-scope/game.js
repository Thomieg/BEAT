// Artery scope: orders, steering, score. Medical text lives in arteries.js and cases.js.
{
  const $ = (id) => document.getElementById(id);
  const { T, V3, pos, dir, rad, reach, reachFrom, chain, zone, regions } = TREE, { add, sub, dot, norm, cross, mix, len } = V3;
  const store = (() => { try { return JSON.parse(localStorage.getItem('as-save')) || {}; } catch { return {}; } })();
  const S = { found: 0, streak: 0, best: 0, seen: [], mode: 'name', region: '', names: true, sound: true, ...store };
  const seen = new Set(S.seen.filter((id) => T.has(id)));
  const save = () => { S.seen = [...seen]; try { localStorage.setItem('as-save', JSON.stringify(S)); } catch { /* private window: play on without saving */ } };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const plain = (n) => n.replace(/ a\.(?= |$|\))/, ' artery').replace(/ aa\.(?= |$|\))/, ' arteries');

  const low = (n) => /^[A-Z][a-z]/.test(n) ? n[0].toLowerCase() + n.slice(1) : n;

  const root = T.get('aorta');
  // The scope's route: one entry per stop, so withdrawing just steps back through it.
  let path = [{ v: root, s: 0.4, k: -1 }], pick = 0, moving = null, job = null, hintOn = false, slips = 0, done = false, held = null;
  const here = () => path[path.length - 1];
  const cam = { C: pos(root, .4), Z: dir(root, .4), Y: [0, 0, 1], X: [1, 0, 0], R: 1 }; let flex = [0, 0];

  const view = ScopeView($('eye')); $('eye').addEventListener('webglcontextrestored', () => location.reload()); $('eye').addEventListener('webglcontextlost', (e) => e.preventDefault());
  if (!view) $('lens').insertAdjacentHTML('beforeend', '<p style="position:absolute;inset:20%;color:#fff0d6;text-align:center">The scope view needs WebGL 2. Try a current version of Safari, Chrome or Firefox.</p>');
  const map = BodyMap($('map'), { still: () => calm.matches, onPick: (v) => { if (v && !done) say(v.name, v.fact); } });

  // ---- openings at the current stop
  const stopAt = (h) => h.k >= 0 ? h.v.stops[h.k] : null;
  function openings() {
    const h = here(), st = stopAt(h), out = [];
    if (!st) return [{ v: h.v, on: true }];
    for (const k of st.kids) out.push({ v: k.v, kid: k });
    if (!st.end) out.push({ v: h.v, on: true });
    return out;
  }
  const label = (o) => o.on ? zone(here().v, here().v.stops[here().k + 1].s).name : o.v.name;
  const spots = new Map();
  const mouth = (o) => {
    const h = here();
    const key = h.v.id + h.s + o.v.id; if (!view) return pos(o.v, o.on ? h.s + 3 : o.v.r * 2);
    if (!spots.has(key)) spots.set(key, view.sight(h.v, h.s, pos(h.v, h.s), rad(h.v, h.s), o.v, o.on ? h.s + h.v.r * 6 : h.v.r + o.v.r * 4, o.on ? h.s + h.v.r * 2 : o.v.r)); return spots.get(key);
  };
  // Is the goal somewhere down this opening?
  const goalIn = (set) => job && job.goal.some((g) => set.has(g));
  const right = (o) => o.on ? goalIn(reachFrom(here().v, stopAt(here()) ? here().v.stops[here().k + 1].s : 0)) : goalIn(reach(o.v));

  // ---- moving
  const up = (Z) => { // front of the body is the top of the picture, or the head when the scope points forward or back
    const f = Math.min(1, Math.max(0, (Math.abs(Z[2]) - .72) / .2)), want = norm([0, f, 1 - f + 1e-3]);
    return norm(sub(want, [Z[0] * dot(want, Z), Z[1] * dot(want, Z), Z[2] * dot(want, Z)]));
  };
  function go(target, curve, ahead) {
    const n = 40, pts = []; for (let i = 0; i <= n; i++) pts.push(curve(i / n));
    let L = 0; for (let i = 1; i <= n; i++) L += len(sub(pts[i].p, pts[i - 1].p));
    moving = { pts, t: 0, T: calm.matches ? .01 : Math.min(1.7, .35 + L * .085), target, ahead }; marks(); buttons(); ask();
  }
  const along = (v, a, b) => (t) => ({ v, s: a + (b - a) * t, p: pos(v, a + (b - a) * t) });
  function advance() {
    if (moving || done && !$('again').hidden && false) return;
    const h = here(), os = openings(), o = os[pick] || os[0];
    if (!o) { say('End of the artery', 'It breaks up into capillaries here. Withdraw to try another branch.'); return; }
    flex = [0, 0]; tick2(170);
    if (o.on) {
      const wasOn = goalIn(reachFrom(h.v, h.s)) , k = h.k + 1, s = h.v.stops[k].s;
      path.push({ v: h.v, s, k }); const still = goalIn(reachFrom(h.v, stopAt(here()).kids.length ? Math.min(...stopAt(here()).kids.map((q) => q.at)) : s));
      if (wasOn && !still) slip('Too far', `You passed the turn. The branch you want leaves the ${low(plain(zone(h.v, h.s).name))} behind you.`);
      else if (!done) sayHere();
      go(here(), along(h.v, h.s, s), h.v);
    } else {
      const k = o.kid, v = k.v, s = v.start, a = pos(h.v, h.s), c = pos(h.v, k.at), b = pos(v, s), ok = goalIn(reach(v));
      path.push({ v, s, k: -1 }); seen.add(v.id);
      const curve = (t) => ({ v: t < .5 ? h.v : v, s: t < .5 ? h.s + (k.at - h.s) * t : s * t, p: mix(mix(a, c, t), mix(c, b, t), t) });
      // Each branch opens into its first stop straight away, so one press is one decision.
      const first = v.stops[0], end = v.length;
      go(here(), curve, v); moving.then = () => { path[path.length - 1] = { v, s: first.s, k: 0 }; if (first.s - s > .02) go(here(), along(v, s, first.s), v); else settle(); };
      if (job && job.goal.includes(v.id)) arrive(v); else if (!done && job && !ok && right_was(h)) slip('Wrong turn', null, v); else if (!done) sayHere(v);
    }
    save();
  }
  const right_was = (h) => goalIn(reachFrom(h.v, h.s)); // only count leaving the right route, not wandering once off it
  function withdraw() {
    if (moving || path.length < 2) return;
    const h = path.pop(), b = here(); flex = [0, 0]; tick2(120);
    if (h.v === b.v) go(b, along(h.v, h.s, b.s), h.v);
    else { const at = h.v.parent === b.v ? h.v.at : b.v.length, a = pos(h.v, h.s), c = pos(b.v, at), e = pos(b.v, b.s); go(b, (t) => ({ v: t < .5 ? h.v : b.v, s: t < .5 ? h.s * (1 - 2 * t) : b.s, p: mix(mix(a, c, t), mix(c, e, t), t) }), b.v); }
    if (!done) sayHere();
  }
  function settle() {
    moving = null; const os = openings();
    pick = Math.max(0, hintOn ? os.findIndex(right) : os.findIndex((o) => o.on)); marks(); buttons();
    if (held && !done) setTimeout(() => held && !moving && held(), 260);
  }

  // ---- drawing
  let last = 0, raf = 0;
  const ask = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function frame(now) {
    raf = 0; const raw = last ? now - last : 16, dt = Math.min(.05, raw / 1000); last = now; let more = false;
    let v = here().v, s = here().s, want;
    if (moving) {
      moving.t = Math.min(1, moving.t + dt / moving.T); const e = moving.t < .5 ? 2 * moving.t * moving.t : 1 - Math.pow(-2 * moving.t + 2, 2) / 2, f = e * (moving.pts.length - 1), i = Math.min(moving.pts.length - 2, Math.floor(f)), a = moving.pts[i], b = moving.pts[i + 1];
      cam.C = mix(a.p, b.p, f - i); v = a.v; s = a.s; want = v === here().v ? dir(v, Math.min(v.length, s + v.r)) : norm(sub(pos(here().v, here().s + .3), cam.C));
      if (view) view.pace(raw); if (moving.t >= 1) { const m = moving; moving = null; cam.C = m.pts[m.pts.length - 1].p; m.then ? m.then() : settle(); } more = true;
    } else {
      const base = dir(v, Math.min(v.length, s + v.r)), o = openings()[pick]; want = base;
      if (o && !o.on) want = norm(mix(base, norm(sub(mouth(o), cam.C)), .5));
    }
    const [fx, fy] = flex; if (fx || fy) { const r = Math.hypot(fx, fy); want = norm(add(add([want[0] * Math.cos(r), want[1] * Math.cos(r), want[2] * Math.cos(r)], cam.X, Math.sin(r) * fx / r), cam.Y, Math.sin(r) * fy / r)); }
    const ease = calm.matches ? 1 : 1 - Math.exp(-dt * 8), R = rad(v, s);
    const turn = 1 - dot(cam.Z, want), roll = 1 - dot(cam.Y, up(cam.Z)); cam.Z = norm(mix(cam.Z, want, ease)); cam.R += (R - cam.R) * ease;
    let Y = norm(mix(cam.Y, up(cam.Z), ease)); Y = norm(sub(Y, [cam.Z[0] * dot(Y, cam.Z), cam.Z[1] * dot(Y, cam.Z), cam.Z[2] * dot(Y, cam.Z)])); cam.Y = Y; cam.X = cross(cam.Z, Y);
    if (turn > 1e-5 || roll > 1e-4 || Math.abs(R - cam.R) > .002) more = true;
    if (view) { cam.main = moving ? 0 : Math.min(1, (cam.main || 0) + dt * 4); if (!moving && cam.main < 1) more = true; view.render(v, s, cam); }; place(); bezel();
    map.set({ v, s, trail: trail(), seen, names: S.names, hint: hintOn && !done ? wayIds() : null });
    if (more) ask(); else last = 0;
  }
  const trail = () => { const out = []; for (const h of path) if (out[out.length - 1] !== h.v.id) out.push(h.v.id); return out; };
  function wayIds() { // the rest of the route, for the map
    const on = trail(); let best = null; for (const g of job.goal) { const c = chain(T.get(g)).map((v) => v.id); if (!best || c.filter((x) => on.includes(x)).length > best.filter((x) => on.includes(x)).length) best = c; } return best.filter((id) => !on.includes(id));
  }

  const bz = $('bezel'), DIRS = [['A', [0, 0, 1]], ['P', [0, 0, -1]], ['L', [1, 0, 0]], ['R', [-1, 0, 0]], ['S', [0, 1, 0]], ['I', [0, -1, 0]]];
  bz.innerHTML = '<circle class="ring" r="93" stroke-width=".7"/><circle class="ring" r="88" stroke-width="1.6"/>' + Array.from({ length: 72 }, (_, i) => `<path class="ring" stroke-width=".5" d="M0 -88.5V${i % 6 ? -90.5 : -93}" transform="rotate(${i * 5})"/>`).join('') + DIRS.map(([n]) => `<g id="bz${n}"><circle class="bg" r="7.5"/><circle class="ring" r="7.5" stroke-width=".6"/><text>${n}</text></g>`).join('');
  function bezel() { for (const [n, d] of DIRS) { const x = dot(d, cam.X), y = dot(d, cam.Y), r = Math.hypot(x, y), g = $('bz' + n); g.style.display = r > .55 ? '' : 'none'; if (r > .55) g.setAttribute('transform', `translate(${x / r * 91} ${-y / r * 91})`); } }

  // ---- labels over the openings
  let tags = [];
  function marks() {
    const box = $('marks'); box.textContent = ''; tags = [];
    if (moving) return; const os = openings();
    os.forEach((o, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = (i === pick ? 'on ' : '') + (hintOn && right(o) ? 'way ' : '') + (S.names ? '' : 'bare');
      b.textContent = S.names ? label(o) : i + 1; if (!S.names) b.setAttribute('aria-label', 'Opening ' + (i + 1));
      b.onclick = (e) => { e.stopPropagation(); if (moving) return; if (pick === i) advance(); else { pick = i; flex = [0, 0]; marks(); ask(); } };
      const dot = document.createElement('i'); if (i === pick) dot.className = 'on'; box.append(dot, b); tags.push({ b, o, dot });
    }); place();
  }
  function place() {
    if (!tags.length || !view) return; const D = $('lens').clientWidth, half = D * .435, used = [];
    for (const t of tags) {
      const d = sub(mouth(t.o), cam.C), z = dot(d, cam.Z), l = len(d); let x = dot(d, cam.X), y = dot(d, cam.Y);
      if (z > l * .3) { x /= z * view.F; y /= z * view.F; } else { const r = Math.hypot(x, y) || 1; x /= r; y /= r; }
      const r = Math.hypot(x, y), m = .74; if (r > m) { x *= m / r; y *= m / r; }
      t.dot.style.transform = `translate(${D / 2 + x * half - 7}px,${D / 2 - y * half - 7}px)`;
      // the name sits just outside its opening, so the opening stays in view
      const w = t.b.offsetWidth, h = t.b.offsetHeight, up = t.o.on ? -1 : y >= -.3 ? 1 : -1, side = t.o.on ? 0 : x; let px = D / 2 + (x + side * .35) * half - w / 2, py = D / 2 - y * half - h / 2 - up * (h / 2 + half * .17);
      const fit = () => { const lim = Math.sqrt(Math.max(0, half * half - Math.pow(Math.max(Math.abs(py - D / 2), Math.abs(py + h - D / 2)), 2))); px = w < lim * 2 ? Math.max(D / 2 - lim, Math.min(D / 2 + lim - w, px)) : D / 2 - w / 2; };
      fit(); for (let n = 0; n < 8; n++) { const hit = used.find((u) => px < u.x + u.w + 4 && px + w + 4 > u.x && py < u.y + u.h + 4 && py + h + 4 > u.y); if (!hit) break; py = up > 0 ? hit.y - h - 5 : hit.y + hit.h + 5; fit(); }
      used.push({ x: px, y: py, w, h }); t.b.style.transform = `translate(${px}px,${py}px)`;
    }
  }
  function buttons() { $('back').disabled = path.length < 2; const n = moving ? 0 : openings().length; $('prev').disabled = $('next').disabled = n < 2; $('fwd').disabled = !moving && !n; }

  // ---- words
  function say(title, text, bad, small) {
    const box = $('text'); box.textContent = ''; const b = document.createElement('b'); b.textContent = title; if (bad) b.className = 'bad'; box.append(b, text || '');
    if (small) { const s = document.createElement('small'); s.textContent = small; box.append(s); }
  }
  const flag = (v) => v.flag ? 'Check this one: ' + v.flag : '';
  function sayHere(v = here().v) { if (!S.names) { say('Where are you?', 'Names are off. Use the letters on the rim: A front, P back, L and R the patient\'s left and right, S head, I feet.'); return; } const z = zone(v, v === here().v ? here().s : 0); say(z.name, z.fact, false, flag(v)); }
  function slip(title, text, v) { slips++; S.streak = 0; score(); buzz(); say(title, text || `This is the ${low(plain(v.name))}. ${v.fact} Withdraw to go back.`, true); }
  function score() { $('score').textContent = `${S.found} found, ${S.streak} in a row (best ${S.best}), ${seen.size} of ${T.size} arteries explored`; }

  // ---- orders
  const feeds = (o) => [...T.values()].filter((v) => v.organs && v.organs.includes(o)).map((v) => v.id);
  function pool() {
    const inR = (id) => !S.region || T.get(id).region === S.region;
    if (S.mode === 'case') return CASES.filter((c) => c.goal.some(inR)).map((c) => ({ kind: 'Patient case: get to the artery', text: c.text, goal: c.goal, key: c.text }));
    if (S.mode === 'organ') return ORGANS.map((o) => ({ kind: 'Reach the artery that feeds', text: o.name, goal: feeds(o.id), key: o.id })).filter((q) => q.goal.some(inR));
    return [...T.values()].filter((v) => v !== root && inR(v.id)).map((v) => ({ kind: 'Go to', text: plain(v.name), goal: [v.id], key: v.id }));
  }
  let recent = [];
  function order() {
    const all = pool(), p = all.filter((q) => !recent.includes(q.key) && !q.goal.includes(here().v.id)), from = p.length ? p : all; const on = trail();
    // Look at a few and take one that is not too far away, so the next trip is short but still a trip.
    const far = (q) => Math.min(...q.goal.map((g) => { const c = chain(T.get(g)).map((v) => v.id), same = c.filter((x) => on.includes(x)).length; return c.length - same + on.length - same + (seen.has(g) ? 1.5 : 0) + Math.random(); }));
    const some = Array.from({ length: 4 }, () => from[Math.floor(Math.random() * from.length)]).sort((a, b) => far(a) - far(b));
    job = some[S.found < 3 ? 0 : 1] || from[0]; recent = [job.key, ...recent].slice(0, Math.min(20, Math.floor(all.length / 2)));
    slips = 0; hintOn = false; done = false; $('again').hidden = true; $('hint').disabled = false; $('skip').textContent = 'Skip';
    $('kind').textContent = job.kind; $('goal').textContent = job.text; $('goal').className = job.text.length > 42 ? 'long' : ''; score();
    sayHere(); if (!moving) settle(); ask();
  }
  function arrive(v) {
    done = true; S.found++; const clean = !slips && !hintOn; if (clean) { S.streak++; S.best = Math.max(S.best, S.streak); } else S.streak = 0; hintOn = false; held = null;
    const o = v.organs && ORGANS.find((q) => S.mode === 'organ' ? q.name === job.text : q.id === v.organs[0]);
    $('kind').textContent = clean ? 'Found it, no wrong turns' : 'Found it'; $('goal').textContent = plain(v.name); $('goal').className = '';
    say(S.mode === 'organ' && o ? o.name : 'What it does', S.mode === 'organ' && o ? o.hook : v.fact, false, flag(v)); $('again').hidden = false; $('hint').disabled = true; score(); chime(clean); save();
  }

  // ---- sound
  let ac; const tone = (f, t, d, g, type = 'sine') => { if (!S.sound || !ac) return; const o = ac.createOscillator(), a = ac.createGain(), n = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, n); a.gain.setValueAtTime(0, n); a.gain.linearRampToValueAtTime(g, n + .012); a.gain.exponentialRampToValueAtTime(.0004, n + d); o.connect(a).connect(ac.destination); o.start(n); o.stop(n + d); };
  addEventListener('pointerdown', () => { try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch { /* no audio here */ } }, { capture: true });
  const tick2 = (f) => { tone(f * .42, 0, .13, .16); tone(f * .34, .16, .16, .11); }; // lub-dub
  const buzz = () => { tone(150, .05, .3, .07, 'triangle'); tone(142, .05, .3, .07, 'triangle'); };
  const chime = (c) => [392, 494, 587, ...(c ? [784] : [])].forEach((f, i) => tone(f, .1 + i * .09, .9, .07, 'triangle'));

  // ---- controls
  const cycle = (d) => { const n = openings().length; if (moving || n < 2) return; pick = (pick + d + n) % n; flex = [0, 0]; marks(); ask(); };
  const press = (b, fn) => { let t; const stop = () => { clearTimeout(t); held = null; }; b.addEventListener('click', () => { if (!b.dataset.h) fn(); delete b.dataset.h; }); b.addEventListener('pointerdown', () => { delete b.dataset.h; t = setTimeout(() => { b.dataset.h = 1; held = fn; if (!moving) fn(); }, 380); }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, stop); };
  press($('fwd'), advance); press($('back'), withdraw); $('prev').onclick = () => cycle(-1); $('next').onclick = () => cycle(1);
  $('again').onclick = order; $('skip').onclick = () => { S.streak = 0; order(); };
  $('hint').onclick = () => { if (done) return; hintOn = true; const os = moving ? [] : openings(), i = os.findIndex(right); if (i >= 0) pick = i; else if (!moving) say('Withdraw', 'The way there is behind you. The blue line on the map shows the rest of the route.'); marks(); ask(); };
  const lens = $('lens'); let drag = null;
  lens.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; lens.setPointerCapture(e.pointerId); drag = [e.clientX, e.clientY, ...flex]; });
  lens.addEventListener('pointermove', (e) => { if (!drag || moving) return; const k = 2.4 / lens.clientWidth; let x = drag[2] - (e.clientX - drag[0]) * k, y = drag[3] + (e.clientY - drag[1]) * k; const r = Math.hypot(x, y); if (r > 1.1) { x *= 1.1 / r; y *= 1.1 / r; } flex = [x, y]; ask(); });
  for (const e of ['pointerup', 'pointercancel']) lens.addEventListener(e, () => { drag = null; });
  addEventListener('keydown', (e) => {
    if (e.target.matches('select,input') || e.metaKey || e.ctrlKey) return; const k = e.key.toLowerCase();
    if (k === 'arrowup' || k === 'w') advance(); else if (k === 'arrowdown' || k === 's') withdraw(); else if (k === 'arrowleft' || k === 'a') cycle(-1); else if (k === 'arrowright' || k === 'd') cycle(1);
    else if (k === 'enter' && done && !e.target.matches('button')) order(); else if (k === 'h') $('hint').click(); else if (/^[1-9]$/.test(k) && !moving && openings()[k - 1]) { pick = k - 1; advance(); } else return; e.preventDefault();
  });
  $('region').insertAdjacentHTML('beforeend', regions.map((r) => `<option>${r}</option>`).join(''));
  for (const id of ['mode', 'region']) { $(id).value = S[id]; $(id).onchange = () => { S[id] = $(id).value; save(); order(); }; }
  for (const id of ['names', 'sound']) { $(id).checked = S[id]; $(id).onchange = () => { S[id] = $(id).checked; save(); marks(); if (!done) sayHere(); ask(); }; }
  const fitText = () => { $('map').classList.toggle('near', map.follow); $('fit').textContent = map.follow ? 'Whole body' : 'Follow the tip'; };
  $('fit').onclick = () => { map.follow ? map.whole() : map.track(); fitText(); };
  $('grow').onclick = () => { const on = document.querySelector('main').classList.toggle('big'); $('grow').textContent = on ? 'Back to scope' : 'Bigger map'; };
  let side = 0; $('turn').onclick = () => { side = (side + 1) % 3; map.face([0, Math.PI / 2, Math.PI][side]); $('turn').textContent = ['From the side', 'From the back', 'From the front'][side]; };
  new ResizeObserver(ask).observe(lens);

  seen.add('aorta'); map.whole(); map.follow = false; map.snap(); fitText(); order();
  const zoomIn = () => { if (!map.follow && !zoomIn.done) { map.track(); fitText(); } zoomIn.done = true; }; $('fwd').addEventListener('click', zoomIn); addEventListener('keydown', (e) => { if (e.key === 'ArrowUp') zoomIn(); });
  window.SCOPE = { here, openings, advance, withdraw, order, cam, get job() { return job; }, set job(j) { job = j; }, get moving() { return moving; }, set pick(i) { pick = i; marks(); ask(); }, right, map, get done() { return done; } };
}
