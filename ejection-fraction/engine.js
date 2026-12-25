// The rules: cannons, shots, obstacles, orders, score. No drawing, no sound. Runs headless for tools/check.js.
(() => {
  const { NODES, EXTRA, WORLDS } = window.BODYMAP;
  const TAU = Math.PI * 2, BEAT = 0.625, HERO = 26, CATCH = 80, RAD = { xl: 118, l: 90, m: 76, s: 62 };
  const wrap = (a) => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

  // ---- Map
  const nodes = new Map(NODES.map((n) => [n.id, { ...n, e: [], kids: [], ph: hash(n.id) % 100 / 100 * TAU }]));
  const edges = [];
  const link = (a, b, name, size, o = {}) => {
    const A = nodes.get(a), B = nodes.get(b), len = Math.hypot(A.x - B.x, A.y - B.y);
    const e = { i: edges.length, a: A, b: B, name, len, r: RAD[size], ux: (B.x - A.x) / len, uy: (B.y - A.y) / len, group: B.group === 'trunk' ? 'trunk' : B.group, ob: o.ob || o.gate, oneway: !!o.oneway, ph: hash(a + b) % 4 * Math.PI / 2, o2: [] };
    edges.push(e); A.e.push(e); B.e.push(e); return e;
  };
  for (const n of nodes.values()) if (n.from) { n.up = link(n.from, n.id, n.vessel, n.size, n); n.parent = nodes.get(n.from); n.parent.kids.push(n); }
  for (const [a, b, name, size] of EXTRA) link(a, b, name, size);
  for (const n of nodes.values()) { n.r = Math.max(...n.e.map((e) => e.r)) + 8; const e = n.up || n.e[0]; n.px = -e.uy; n.py = e.ux; }
  const other = (e, n) => (e.a === n ? e.b : e.a);
  const exits = (n) => n.e.filter((e) => !(e.oneway && e.b === n));
  const chain = (n) => { const c = []; for (let a = n; a; a = a.parent) c.unshift(a); return c; };
  /** The vessels from the heart to n, repeats dropped. */
  const route = (n) => { const c = []; for (const a of chain(n).slice(1)) if (c[c.length - 1] !== a.vessel) c.push(a.vessel); return c; };
  const organs = [...nodes.values()].filter((n) => n.n);

  // ---- Things that move with the heartbeat. All are functions of time, so a shot can be judged in advance.
  const beat4 = TAU / (BEAT * 4);
  const pos = (n, t) => { if (!n.mv) return [n.x, n.y]; const s = Math.sin(t * beat4 + n.ph) * n.mv; return [n.x + n.px * s, n.y + n.py * s]; };
  const obAt = (e, t) => {
    const s = Math.sin(t * beat4 + e.ph);
    if (e.ob === 'clot') return { off: s * 100, shut: Math.abs(s * 100) < 34 + HERO };
    if (e.ob === 'plaque') return { off: s * 100, shut: Math.abs(s * 100) < 34 + HERO };
    return { open: 0.5 + 0.5 * s, shut: 0.5 + 0.5 * s < (e.ob === 'valve' ? 0.36 : 0.45) }; // spasm, valve
  };

  function Game(on = () => {}) {
    const g = { t: 0, state: 'in', cur: nodes.get('lv'), came: null, ang: -Math.PI / 2, x: 0, y: 0, inT: 0, keys: {}, run: null, lit: new Set(), nodes, edges, organs, streak: 0, guided: false, path: null };

    const speed = (len) => 1350 + Math.min(700, len * 0.6);
    const angTo = (n, m, t) => { const p = pos(n, t); return Math.atan2(m.y - p[1], m.x - p[0]); };
    g.trunkOnly = (n) => n.trunk && g.run && !n.kids.some((k) => !k.trunk && reaches(k)) ;
    const memo = new Map();
    function reaches(n) {
      const w = g.run.world, key = w.id + n.id; if (memo.has(key)) return memo.get(key);
      const r = !w.groups || (n.n && w.groups.includes(n.group)) || n.kids.some(reaches); memo.set(key, !!r); return !!r;
    }
    /** How this cannon behaves right now. */
    g.kind = (n, came = g.came) => {
      const out = exits(n).filter((e) => e !== came);
      if (!out.length) return 'end';
      if (n.trunk && g.trunkOnly(n) && (!came || (other(came, n).trunk))) return n.id === 'lv' ? 'swing' : 'auto';
      if (n.n) return 'aim';
      if (out.length === 1 && (came || n.id === 'lv')) return n.id === 'root' || n.trunk && !n.mv ? 'auto' : 'swing';
      return n.type || 'aim';
    };
    /** Where a cannon with one way on sends you. */
    g.onward = (n, came = g.came) => {
      const out = exits(n).filter((e) => e !== came);
      if (!out.length) return came;
      const k = g.kind(n, came);
      if (k === 'auto') return out.find((e) => other(e, n).trunk && other(e, n).id !== 'lv') || out[0];
      return out[0];
    };

    /** Would a shot from n down e, fired at t, land? */
    g.clear = (n, e, t) => {
      const m = other(e, n), p = pos(n, t), d = Math.hypot(m.x - p[0], m.y - p[1]), v = speed(e.len);
      if (e.ob) for (let k = -40; k <= 40; k += 10) if (obAt(e, t + (e.len / 2 + k) / v).shut) return false;
      const hit = (tt) => { const q = pos(m, tt), s = (tt - t) * v / d; return Math.hypot(p[0] + (m.x - p[0]) * s - q[0], p[1] + (m.y - p[1]) * s - q[1]) < CATCH - 6; };
      for (let k = -CATCH; k <= 10; k += 10) if (hit(t + (d + k) / v)) return true;
      return false;
    };
    /** The exit the barrel is lined up with, if any. */
    g.lined = (ang = g.ang) => {
      let best = null, bd = 0.3;
      for (const e of exits(g.cur)) { const d = Math.abs(wrap(ang - angTo(g.cur, other(e, g.cur), g.t))); if (d < bd) { bd = d; best = e; } }
      return best;
    };

    const enter = (n, came) => {
      g.state = 'in'; g.cur = n; g.came = came; g.inT = 0; g.fresh = true;
      const k = g.kind(n), e = g.onward(n);
      g.base = angTo(n, other(e, n), g.t); g.spin0 = g.ang;
      if (k === 'spin') g.ang = wrap(g.base + 1.2); else if (k === 'aim') g.want = came ? Math.atan2(came.b === n ? came.uy : -came.uy, came.b === n ? came.ux : -came.ux) : g.base;
      g.lastShut = false;
    };

    g.fire = (auto = false) => {
      if (g.state !== 'in' || (!auto && g.inT < 0.1) || g.paused) return false;
      const n = g.cur, k = g.kind(n); if (!auto && (k === 'auto' || (k === 'end' && !g.clear(n, g.came, g.t)))) return false;
      const e = auto || k === 'end' ? g.onward(n) : g.lined(), p = pos(n, g.t);
      if (e) { const m = other(e, n); g.ang = Math.atan2(m.y - p[1], m.x - p[0]); }
      const counted = k !== 'auto' && k !== 'end';
      if (counted && g.run) g.run.shots++;
      g.fl = { from: n, e, dx: Math.cos(g.ang), dy: Math.sin(g.ang), v: speed(e ? e.len : 500), d: 0, counted };
      [g.x, g.y] = p; g.state = 'fly'; on('fire', { n, auto: !counted, e }); return true;
    };

    const inside = (n, x, y) => {
      const ch = (m) => Math.hypot(x - m.x, y - m.y) < m.r + (m.mv ? m.mv : 0);
      if (ch(n)) return true;
      for (const e of exits(n)) {
        const m = other(e, n); if (ch(m)) return true;
        const s = (x - e.a.x) * e.ux + (y - e.a.y) * e.uy; if (s < 0 || s > e.len) continue;
        const off = Math.abs((x - e.a.x) * -e.uy + (y - e.a.y) * e.ux);
        if (off < e.r - 12 || (e.ob && Math.abs(s - e.len / 2) < 110 && off < e.r + 40)) return true;
      }
      return false;
    };
    const splat = (why) => { g.state = 'splat'; g.spT = 0; g.streak = 0; g.why = why; if (g.run) g.run.miss++; on('splat', { why, x: g.x, y: g.y }); };

    const land = (m, e) => {
      if (g.fl.counted) { g.streak++; if (g.run) { g.run.hits++; g.run.best = Math.max(g.run.best, g.streak); } }
      enter(m, e); on('land', { n: m, e, counted: g.fl.counted });
      if (g.path && !g.path.includes(e)) g.hint(); // off the marked route: mark a new one from here
      if (!m.n) return;
      const fresh = !g.lit.has(m.id); g.lit.add(m.id);
      const r = g.run, goal = r && r.orders[r.i];
      if (goal && goal === m.id) {
        r.i++; r.log.push(m); g.path = null; g.hold = 1.1; on('deliver', { n: m, last: r.i >= r.orders.length, fresh });
        if (r.i >= r.orders.length) { g.state = 'done'; r.over = true; g.doneT = 0; } else nextOrder();
      } else { on('visit', { n: m, fresh, wrong: !!goal }); if (goal && !g.path) { g.wrong = (g.wrong || 0) + 1; if (g.wrong > 1) g.hint(); } }
    };

    /** Shortest way in shots, as edges. */
    g.find = (from, to, came = null) => {
      const seen = new Map([[from, null]]), q = [from];
      while (q.length) { const n = q.shift(); if (n === to) break; for (const e of exits(n)) { const m = other(e, n); if (!seen.has(m)) { seen.set(m, e); q.push(m); } } }
      const out = []; for (let n = to; seen.get(n); n = other(seen.get(n), n)) out.unshift(seen.get(n)); return out;
    };
    const put = (e) => { e.o2 = []; const n = Math.floor((e.len - 260) / 95); for (let k = 0; k <= n; k++) e.o2.push({ s: 130 + (e.len - 260) * (n ? k / n : 0.5) }); };
    g.hint = () => {
      const r = g.run; if (!r || r.over || !r.orders[r.i]) return;
      for (const e of edges) e.o2 = [];
      g.path = g.find(g.state === 'fly' && g.fl.e ? other(g.fl.e, g.fl.from) : g.cur, nodes.get(r.orders[r.i])); g.path.forEach(put); on('hint', {});
    };
    const nextOrder = () => { g.wrong = 0; g.path = null; if (g.guided) g.hint(); else scatter(); on('order', { n: nodes.get(g.run.orders[g.run.i]) }); };
    const scatter = () => { for (const e of edges) { e.o2 = []; const w = g.run.world; if (!w.groups || w.groups.includes(e.group) || (e.group === 'trunk')) put(e); } };

    g.start = (w, { guided = false, cases = false, roam = false, orders, rnd = Math.random } = {}) => {
      const pool = organs.filter((n) => !w.groups || w.groups.includes(n.group));
      const pick = []; if (!orders && !roam) { const P = [...pool]; while (pick.length < w.n && P.length) { const c = P.splice(Math.floor(rnd() * P.length), 1)[0]; if (!pick.some((p) => p.base && p.base === c.base)) pick.push(c); } }
      g.run = { world: w, orders: roam ? [] : orders || pick.map((n) => n.id), i: 0, shots: 0, hits: 0, miss: 0, best: 0, o2: 0, time: 0, log: [], letters: [], cases, roam };
      g.guided = guided; g.streak = 0; g.t = 0; g.ang = -Math.PI / 2; g.path = null; g.wrong = 0; g.hold = 0;
      for (const e of edges) e.letter = null;
      enter(nodes.get('lv'), null); g.ang = g.base;
      if (roam) scatter(); else nextOrder();
      // B, E, A, T hide in side branches of this region.
      const first = new Set(); g.run.orders.forEach((id) => chain(nodes.get(id)).forEach((n) => first.add(n.up)));
      const side = pool.map((n) => n.up).filter((e) => !first.has(e)); const near = pool.map((n) => n.up).filter((e) => first.has(e));
      [...'BEAT'].forEach((c, k) => { const L = k < 2 && near.length > 1 ? near : side.length ? side : near, e = L.splice(Math.floor(rnd() * L.length), 1)[0]; if (e) e.letter = c; });
      on('start', {});
    };

    g.update = (dt) => {
      if (g.paused) return;
      g.t += dt; g.inT += dt; const r = g.run; if (r && !r.over && r.shots) r.time += dt;
      if (g.state === 'in') {
        const n = g.cur, k = g.kind(n);[g.x, g.y] = pos(n, g.t);
        const ease = (to, s = 12) => { g.ang = wrap(g.ang + wrap(to - g.ang) * Math.min(1, dt * s)); };
        if (k === 'auto' || k === 'end') {
          const e = g.onward(n), m = other(e, n), wait = k === 'auto' ? 0.24 : (g.hold || 0.75);
          ease(angTo(n, m, g.t), 16);
          if (g.inT > wait && g.clear(n, e, g.t)) { g.hold = 0; g.fire(true); }
        } else if (k === 'swing') {
          const b = angTo(n, other(g.onward(n), n), g.t), sw = b + Math.sin(g.inT * beat4 * 1.1 - Math.PI / 2) * 0.95;
          ease(sw, g.inT < 0.25 ? 14 : 40);
          if (n.fuse && g.inT > BEAT * 6) { g.fuseBlew = true; g.fire(); }
        } else if (k === 'spin') g.ang = wrap(g.ang + dt * 2.0);
        else {
          const K = g.keys, dx = (K.right ? 1 : 0) - (K.left ? 1 : 0), dy = (K.down ? 1 : 0) - (K.up ? 1 : 0);
          if (dx || dy) { const d = wrap(Math.atan2(dy, dx) - g.ang); g.ang = wrap(g.ang + Math.sign(d) * Math.min(Math.abs(d), dt * 4.6)); g.want = null; }
          else if (g.want != null) ease(g.want, 22);
        }
      } else if (g.state === 'fly') {
        const f = g.fl; let left = f.v * dt;
        while (left > 0 && g.state === 'fly') {
          const st = Math.min(10, left); left -= st; f.d += st; g.x += f.dx * st; g.y += f.dy * st;
          const tt = g.t - left / f.v;
          if (f.e) {
            const e = f.e, s0 = f.from === e.a ? f.d : e.len - f.d;
            for (const o of e.o2) if (!o.got && Math.abs(o.s - s0) < 30) { o.got = true; if (r) r.o2++; on('o2', { x: g.x, y: g.y }); }
            if (e.letter && Math.abs(s0 - e.len * 0.72) < 45) { if (r) r.letters.push(e.letter); on('letter', { c: e.letter, x: g.x, y: g.y }); e.letter = null; }
            if (e.ob && Math.abs(s0 - e.len / 2) < 30 && obAt(e, tt).shut) { splat(e.ob); break; }
          }
          for (const e of exits(f.from)) { const m = other(e, f.from), q = pos(m, tt); if (Math.hypot(g.x - q[0], g.y - q[1]) < CATCH) { land(m, e); break; } }
          if (g.state === 'fly' && (!f.e || f.d > f.e.len - 60) && !inside(f.from, g.x, g.y)) splat('wall');
        }
      } else if (g.state === 'splat') { g.spT += dt; if (g.spT > 0.62) { const c = g.came; enter(g.fl.from, c); on('back', {}); } }
      else if (g.state === 'done') g.doneT += dt;
    };

    /** Plays by itself. Used behind the menu and by the route check. */
    g.bot = (goal) => {
      if (g.state !== 'in') return; const k = g.kind(g.cur); if (k === 'auto' || k === 'end' || g.inT < 0.45) return;
      const p = g.find(g.cur, goal); const e = p[0] || g.onward(g.cur); if (!e) return;
      if (k === 'aim') { g.want = angTo(g.cur, other(e, g.cur), g.t); if (g.inT < 0.8) return; }
      if (g.lined() === e && g.clear(g.cur, e, g.t)) g.fire();
    };
    return g;
  }
  window.ENGINE = { Game, nodes, edges, organs, WORLDS, pos, obAt, other, exits, route, chain, wrap, BEAT, HERO, RAD };
})();
