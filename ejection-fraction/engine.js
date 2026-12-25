// The rules: cannons, shots, obstacles, orders, score. No drawing, no sound. Runs headless for tools/check.js.
(() => {
  const { NODES, EXTRA, WORLDS, RIDES, EVENTS } = window.BODYMAP;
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
  for (const L of RIDES) for (let i = 1; i < L.length; i++) { const e = nodes.get(L[i]).up; e.r = Math.max(e.r, 112); e.ride = true; }
  for (const n of nodes.values()) if (n.trunk && n.up) n.up.ride = true;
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

  // ---- The clot that guards the last organ. Its mouth opens and shuts, faster as it gets hurt.
  const bossOpen = (b, t) => Math.sin(t * TAU / [1.5, 1.5, 1.9, 2.4][b.hp]) > -0.1;
  const bossS = (e) => (e.boss.n === e.b ? 0.56 : 0.44) * e.len;

  function Game(on = () => {}) {
    const g = { t: 0, state: 'in', cur: nodes.get('lv'), came: null, ang: -Math.PI / 2, x: 0, y: 0, inT: 0, keys: {}, run: null, lit: new Set(), nodes, edges, organs, streak: 0, guided: false, path: null, ev: null, trace: [] };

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
      if (n.n || (out.some((e) => e.boss && e.boss.hp > 0) && out.length > 1)) return 'aim';
      if (out.length === 1 && (came || n.id === 'lv')) return n.id === 'root' || n.trunk && !n.mv ? 'auto' : 'swing';
      return n.type || (g.run && g.run.mix && !n.trunk && (hash(n.id) + g.run.seed) % 3 === 0 ? 'spin' : 'aim');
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
      if (g.rideOf(n, e)) return true;
      if (e.boss && e.boss.hp > 0) { const s = n === e.a ? bossS(e) : e.len - bossS(e); return bossOpen(e.boss, t + (s - 70) / v); }
      if (e.ob && !e.boss) for (let k = -40; k <= 40; k += 10) if (obAt(e, t + (e.len / 2 + k) / v).shut) return false;
      const hit = (tt) => { const q = pos(m, tt), s = (tt - t) * v / d; return Math.hypot(p[0] + (m.x - p[0]) * s - q[0], p[1] + (m.y - p[1]) * s - q[1]) < CATCH - 6; };
      for (let k = -CATCH; k <= 10; k += 10) if (hit(t + (d + k) / v)) return true;
      return false;
    };
    /** The cannons a rocket ride runs through, if this exit starts one. */
    g.rideOf = (n, e) => {
      if (!g.run) return null; const m = other(e, n);
      if (n.id === 'arch3' && m.id === 'dt1') { const L = [n]; let k = m; while (k) { L.push(k); if (!g.trunkOnly(k)) break; k = k.kids.find((q) => q.trunk); } return L.length > 4 ? L : null; }
      const r = RIDES.find((L) => L[0] === n.id && L[1] === m.id); return r ? r.map((id) => nodes.get(id)) : null;
    };
    const board = (L, counted) => {
      const seg = [], items = [], safe = []; let len = 0; for (let i = 1; i < L.length; i++) { const e = L[i].up; seg.push({ e, at: len, len: e.len }); len += e.len; }
      const W = Math.min(...seg.map((s) => s.e.r)) - 34; let lane = 0, row = 0;
      for (let s = 430; s < len - 300; s += 225, row++) {
        const next = Math.max(-1, Math.min(1, lane + (Math.random() < 0.75 ? (Math.random() < 0.5 ? -1 : 1) : 0))); for (let k = 0; k < 3; k++) items.push({ o2: 1, s: s - 130 + k * 65, u: (lane + (next - lane) * (k + 1) / 3) * W }); lane = next;
        safe.push([s, lane * W]); const free = [-1, 0, 1].filter((l) => l !== lane), two = row > 1 && Math.random() < 0.55; if (!two) free.splice(Math.floor(Math.random() * 2), 1);
        for (const l of free) items.push({ s: s + (Math.random() - 0.5) * 30, u: l * W, k: Math.random() < 0.5 ? 'clot' : 'plaque', q: Math.random() * 6 });
      }
      g.rd = { L, seg, len, W, items, safe, s: 60, u: 0, v: 900, hurt: 0, counted, bumps: 0 }; g.state = 'ride'; on('ride', { n: L[0] });
    };
    /** Center point and side direction s units along a ride, with the bends rounded off. */
    g.rail = (s) => {
      const R = g.rd, pt = (d) => { d = Math.max(0, Math.min(R.len, d)); const q = R.seg.findLast((x) => x.at <= d) || R.seg[0]; return [q.e.a.x + q.e.ux * (d - q.at), q.e.a.y + q.e.uy * (d - q.at)]; };
      const a = pt(s - 90), b = pt(s + 90), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, c = pt(s), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; return { x: (a[0] + b[0] + 2 * c[0]) / 4, y: (a[1] + b[1] + 2 * c[1]) / 4, dx, dy };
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
      if (g.trace[g.trace.length - 1] !== n) { g.trace.push(n); if (g.trace.length > 12) { g.trace.shift(); if (g.ev && g.ev.k === 'chase') g.ev.i--; } }
    };

    g.fire = (auto = false) => {
      if (g.state !== 'in' || (!auto && g.inT < 0.1) || g.paused) return false;
      const n = g.cur, k = g.kind(n); if (!auto && (k === 'auto' || (k === 'end' && !g.clear(n, g.came, g.t)))) return false;
      const e = auto || k === 'end' ? g.onward(n) : g.lined(), p = pos(n, g.t);
      if (e) { const m = other(e, n); g.ang = Math.atan2(m.y - p[1], m.x - p[0]); }
      const counted = k !== 'auto' && k !== 'end';
      if (counted && g.run) g.run.shots++;
      g.fl = { from: n, e, dx: Math.cos(g.ang), dy: Math.sin(g.ang), v: speed(e ? e.len : 500), d: 0, counted };
      [g.x, g.y] = p; g.state = 'fly'; const L = e && g.rideOf(n, e); if (L) board(L, counted); on('fire', { n, auto: !counted, e }); return true;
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
        const left = r.clock / r.par; r.i++; r.log.push(m); r.stars.push(left > 0.35 ? 3 : left > 0 ? 2 : 1); if (g.ev) { on('calm', g.ev); g.ev = null; } g.path = null; g.hold = 1.1; on('deliver', { n: m, last: r.i >= r.orders.length, fresh });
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
    const nextOrder = () => {
      const r = g.run, n = nodes.get(r.orders[r.i]), P = g.find(g.cur, n); let at = g.cur, hops = 0; for (const e of P) { hops += at.trunk ? 0.4 : 1; at = other(e, at); }
      const boss = r.orders.length > 1 && r.i === r.orders.length - 1; for (const e of edges) e.boss = null; if (boss) { const b = { hp: 3, n }; for (const e of n.e) if (e.a === n || e.b === n) e.boss = b; r.boss = b; }
      r.par = r.clock = 11 + hops * 2.8 + (boss ? 9 : 0); r.evAt = r.i > 0 && !boss ? g.t + 2.2 : Infinity;
      g.wrong = 0; g.path = null; if (g.guided) g.hint(); else scatter(); on('order', { n: nodes.get(g.run.orders[g.run.i]) }); };
    const scatter = () => { for (const e of edges) { e.o2 = []; const w = g.run.world; if (!w.groups || w.groups.includes(e.group) || (e.group === 'trunk')) put(e); } };

    g.start = (w, { guided = false, cases = false, roam = false, orders, rnd = Math.random } = {}) => {
      const pool = organs.filter((n) => !w.groups || w.groups.includes(n.group));
      const pick = []; if (!orders && !roam) { const P = [...pool]; while (pick.length < w.n && P.length) { const c = P.splice(Math.floor(rnd() * P.length), 1)[0]; if (!pick.some((p) => p.base && p.base === c.base)) pick.push(c); } }
      g.run = { world: w, orders: roam ? [] : orders || pick.map((n) => n.id), i: 0, shots: 0, hits: 0, miss: 0, best: 0, o2: 0, time: 0, log: [], letters: [], stars: [], cases, roam, mix: !guided && !roam, seed: Math.floor(rnd() * 99), par: 1, clock: 1, evAt: Infinity };
      g.ev = null; g.rd = null; g.trace = []; for (const e of edges) e.boss = null;
      g.guided = guided; g.streak = 0; g.t = 0; g.ang = -Math.PI / 2; g.path = null; g.wrong = 0; g.hold = 0;
      for (const e of edges) e.letter = null;
      enter(nodes.get('lv'), null); g.ang = g.base;
      if (roam) scatter(); else nextOrder();
      // B, E, A, T hide in side branches of this region.
      const first = new Set(); g.run.orders.forEach((id) => chain(nodes.get(id)).forEach((n) => first.add(n.up)));
      const side = pool.map((n) => n.up).filter((e) => !first.has(e) && !e.ride); const near = pool.map((n) => n.up).filter((e) => first.has(e) && !e.ride && !e.boss && e.b.id !== g.run.orders[g.run.orders.length - 1]);
      [...'BEAT'].forEach((c, k) => { const L = k < 2 && near.length > 1 ? near : side.length ? side : near, e = L.splice(Math.floor(rnd() * L.length), 1)[0]; if (e) e.letter = c; });
      on('start', {});
    };

    g.update = (dt) => {
      if (g.paused) return;
      const r = g.run; if (r && !r.over && r.shots) { r.time += dt; r.clock = Math.max(0, r.clock - dt); }
      if (g.ev && (g.ev.t -= dt) <= 0) { on('calm', g.ev); g.ev = null; }
      if (g.ev && g.ev.k === 'svt') dt *= 1.45;
      g.t += dt; g.inT += dt;
      if (r && !r.over && !g.ev && g.t > r.evAt && g.state === 'in') {
        r.evAt = Infinity; const L = EVENTS[r.world.id], k = L[(r.i + r.seed) % L.length]; g.ev = { k, t: { svt: 9, dark: 12, chase: 18 }[k] };
        if (k === 'chase') { let i = g.trace.length - 1, d = 0; while (i > 0 && d < 1000) { d += Math.hypot(g.trace[i].x - g.trace[i - 1].x, g.trace[i].y - g.trace[i - 1].y); i--; } if (d < 700) g.ev = null; else Object.assign(g.ev, { i, x: g.trace[i].x, y: g.trace[i].y }); }
        if (g.ev) on('event', g.ev);
      }
      if (g.ev && g.ev.k === 'chase') {
        const c = g.ev; let st = 270 * dt; while (st > 0 && c.i < g.trace.length - 1) { const q = g.trace[c.i + 1], d = Math.hypot(q.x - c.x, q.y - c.y); if (d <= st) { c.x = q.x; c.y = q.y; c.i++; st -= d; } else { c.x += (q.x - c.x) / d * st; c.y += (q.y - c.y) / d * st; st = 0; } }
        if (g.state === 'in' && Math.hypot(c.x - g.x, c.y - g.y) < 100) { g.fl = { from: g.cur, dx: 1, dy: 0, d: 999 }; if (r) r.shots++; g.ev = null; splat('chase'); }
      }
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
          if (n.fuse && !(g.onward(n).boss && g.onward(n).boss.hp > 0) && g.inT > BEAT * 6) { g.fuseBlew = true; g.fire(); }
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
            const hot = g.streak >= 6;
            if (e.boss && e.boss.hp > 0) { const b = e.boss; if (Math.abs(s0 - bossS(e)) < 72) { if (bossOpen(b, tt)) { b.hp--; if (r && f.counted) r.hits++; f.counted = false; on('boss', { b, x: g.x, y: g.y }); if (b.hp > 0) { g.state = 'bounce'; g.spT = 0; break; } } else { g.streak = 0; if (r) r.miss++; on('blocked', { x: g.x, y: g.y }); g.state = 'bounce'; g.spT = 0; break; } } }
            else if (e.ob && !e.boss && Math.abs(s0 - e.len / 2) < 30 && obAt(e, tt).shut) { if (hot && obAt(e, tt).off != null) { if (f.sm !== e) { f.sm = e; on('smash', { x: g.x, y: g.y }); } } else { splat(e.ob); break; } }
          }
          for (const e of exits(f.from)) { const m = other(e, f.from), q = pos(m, tt); if (Math.hypot(g.x - q[0], g.y - q[1]) < CATCH) { land(m, e); break; } }
          if (g.state === 'fly' && (!f.e || f.d > f.e.len - 60) && !inside(f.from, g.x, g.y)) splat('wall');
        }
      } else if (g.state === 'bounce') {
        g.spT += dt; const p = pos(g.fl.from, g.t), k = Math.min(1, dt * 9); g.x += (p[0] - g.x) * k; g.y += (p[1] - g.y) * k; if (g.spT > 0.42) enter(g.fl.from, g.came);
      } else if (g.state === 'ride') {
        const R = g.rd, hot = g.streak >= 6; R.hurt = Math.max(0, R.hurt - dt); R.v += ((R.hurt > 0.5 ? 230 : 560 + Math.min(140, R.s * 0.05)) - R.v) * Math.min(1, dt * 5); R.s += R.v * dt;
        const c = g.rail(R.s), nx = -c.dy, ny = c.dx, K = g.keys, kx = (K.right ? 1 : 0) - (K.left ? 1 : 0), ky = (K.down ? 1 : 0) - (K.up ? 1 : 0); let want = R.u;
        if (kx || ky) want = R.u + Math.sign(Math.round((kx * nx + ky * ny) * 2)) * 60; else if (g.steer != null) want = g.steer; else if (g.ptr) want = (g.ptr[0] - c.x) * nx + (g.ptr[1] - c.y) * ny;
        want = Math.max(-R.W, Math.min(R.W, want)); R.u += Math.max(-520 * dt, Math.min(520 * dt, want - R.u)); g.x = c.x + nx * R.u; g.y = c.y + ny * R.u; g.ang = Math.atan2(c.dy, c.dx);
        for (const o of R.items) if (!o.got && Math.abs(o.s - R.s) < (o.o2 ? 34 : 38) && Math.abs(o.u - R.u) < (o.o2 ? 46 : 42)) {
          if (o.o2) { o.got = true; if (r) r.o2++; on('o2', { x: g.x, y: g.y }); } else if (hot) { o.got = true; on('smash', { x: g.x, y: g.y }); } else if (!R.hurt) { o.got = true; R.hurt = 1; R.bumps++; g.streak = 0; if (r) { r.miss++; r.shots++; } on('bump', { x: g.x, y: g.y, k: o.k }); }
        }
        if (R.s > R.len - 70) { const m = R.L[R.L.length - 1]; g.fl = { from: R.L[0], counted: R.counted, dx: c.dx, dy: c.dy, d: 999 }; for (const q of R.L.slice(1, -1)) g.trace.push(q); land(m, m.up); }
      } else if (g.state === 'splat') { g.spT += dt; if (g.spT > 0.62) { const c = g.came; enter(g.fl.from, c); on('back', {}); } }
      else if (g.state === 'done') g.doneT += dt;
    };

    /** Plays by itself. Used behind the menu and by the route check. */
    g.bot = (goal) => {
      if (g.state === 'ride') { const q = g.rd.safe.find((x) => x[0] > g.rd.s - 45); g.steer = q ? q[1] : 0; return; } g.steer = null;
      if (g.state !== 'in') return; const k = g.kind(g.cur); if (k === 'auto' || k === 'end' || g.inT < 0.45) return;
      const p = g.find(g.cur, goal); const e = p[0] || g.onward(g.cur); if (!e) return;
      if (k === 'aim') { g.want = angTo(g.cur, other(e, g.cur), g.t); if (g.inT < 0.8) return; }
      if (g.lined() === e && g.clear(g.cur, e, g.t)) g.fire();
    };
    return g;
  }
  window.ENGINE = { Game, nodes, edges, organs, WORLDS, pos, obAt, other, exits, route, chain, wrap, bossOpen, bossS, BEAT, HERO, RAD };
})();
