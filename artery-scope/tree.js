// The artery tree: smooth center lines, branch points, which arteries lie down which branch. No drawing here.
(() => {
  const RAD = { xl: 1.0, l: 0.69, m: 0.53, s: 0.42 }, STEP = 0.18;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const V3 = { sub, add, dot, len, norm, cross, mix };

  // Centripetal Catmull-Rom through the points, resampled at an even spacing.
  function smooth(P) {
    const out = [];
    const ext = [add(P[0], sub(P[0], P[1])), ...P, add(P[P.length - 1], sub(P[P.length - 1], P[P.length - 2]))];
    for (let i = 1; i < ext.length - 2; i++) {
      const p = ext.slice(i - 1, i + 3), t = [0];
      for (let k = 0; k < 3; k++) t.push(t[k] + Math.sqrt(Math.max(1e-4, len(sub(p[k + 1], p[k])))));
      const n = Math.max(4, Math.ceil(len(sub(p[2], p[1])) / 0.05));
      for (let q = 0; q < n; q++) {
        const u = t[1] + (t[2] - t[1]) * q / n, L = (a, b, i, j) => mix(a, b, (u - t[i]) / (t[j] - t[i]));
        const a1 = L(p[0], p[1], 0, 1), a2 = L(p[1], p[2], 1, 2), a3 = L(p[2], p[3], 2, 3);
        out.push(L(L(a1, a2, 0, 2), L(a2, a3, 1, 3), 1, 2));
      }
    }
    out.push(P[P.length - 1]);
    let total = 0; const cum = out.map((p, i) => (total += i ? len(sub(p, out[i - 1])) : 0));
    const m = Math.max(3, Math.round(total / STEP)), res = []; let j = 0;
    for (let i = 0; i <= m; i++) {
      const s = total * i / m; while (j < out.length - 2 && cum[j + 1] < s) j++;
      res.push(mix(out[j], out[j + 1], Math.min(1, (s - cum[j]) / (cum[j + 1] - cum[j] || 1))));
    }
    return { line: res, length: total };
  }

  const T = new Map(), list = window.ARTERIES;
  const make = (a) => {
    if (T.has(a.id)) return T.get(a.id);
    const v = { ...a, r: RAD[a.size], kids: [], at: 0 };
    let pts = a.pts;
    if (a.from) {
      const par = make(list.find((x) => x.id === a.from)); v.parent = par;
      let o = par.line[par.line.length - 1]; v.at = par.length;
      if (a.o) {
        let best = 1e9;
        par.line.forEach((p, i) => { const d = len(sub(p, a.o)); if (d < best) { best = d; o = p; v.at = i * par.length / (par.line.length - 1); } });
      }
      pts = [o, ...a.pts]; v.side = !!a.o;
      par.kids.push(v);
    }
    Object.assign(v, smooth(pts)); T.set(a.id, v); return v;
  };
  list.forEach(make);
  for (const v of T.values()) {
    if (v.next) v.kids.push({ join: T.get(v.next), at: v.length });
    v.kids = v.kids.map((k) => ({ v: k.join || k, at: k.at })).sort((a, b) => a.at - b.at);
  }

  const pos = (v, s) => {
    const f = Math.max(0, Math.min(1, s / v.length)) * (v.line.length - 1), i = Math.min(v.line.length - 2, Math.floor(f));
    return mix(v.line[i], v.line[i + 1], f - i);
  };
  const dir = (v, s) => norm(sub(pos(v, Math.min(v.length, s + 0.25)), pos(v, Math.max(0, Math.min(v.length, s + 0.25) - 0.5))));
  // Arteries taper a little toward their end.
  const rad = (v, s) => v.r * (1 - 0.18 * Math.max(0, Math.min(1, s / v.length)));

  const memo = new Map();
  /** Every artery you can get to by entering v. */
  const reach = (v) => {
    if (memo.has(v)) return memo.get(v);
    const S = new Set([v.id]); memo.set(v, S);
    for (const k of v.kids) for (const id of reach(k.v)) S.add(id);
    return S;
  };
  const reachFrom = (v, s) => { const S = new Set(); for (const k of v.kids) if (k.at >= s - 1e-6) for (const id of reach(k.v)) S.add(id); return S; };
  const chain = (v) => { const c = []; for (let a = v; a; a = a.parent) c.unshift(a); return c; };

  // Places where the scope stops along an artery: just before each branch point, and at the end.
  for (const v of T.values()) {
    const first = v.parent ? (v.side ? v.parent.r : 0) + v.r * 1.1 : 0.4;
    v.start = Math.min(first, v.length * 0.45); v.stops = [];
    for (const k of v.kids) {
      const end = k.at > v.length - 0.05, s = Math.max(v.start, k.at - (end ? 2.6 : 2.0) * v.r), last = v.stops[v.stops.length - 1];
      if (last && !end && !last.end && k.at - last.kids[0].at < 0.5 * v.r) last.kids.push(k);
      else if (last && end && last.end) last.kids.push(k);
      else v.stops.push({ s: last ? Math.max(s, last.s + 0.01) : s, kids: [k], end });
    }
    if (!v.stops.length || !v.stops[v.stops.length - 1].end) v.stops.push({ s: Math.max(v.start, v.length - v.r * 2.4), kids: [], end: true });
  }

  const REGION = [['Heart', ['lca', 'rca']], ['Head and neck', ['l-cca', 'r-cca', 'l-vert', 'r-vert', 'l-thyrocervical', 'r-thyrocervical']], ['Arm', ['l-axillary', 'r-axillary']],
    ['Pelvis and leg', ['l-cia', 'r-cia', 'median-sacral']], ['Abdomen', ['celiac', 'sma', 'ima', 'l-renal-a', 'r-renal-a', 'l-gonadal-a', 'r-gonadal-a', 'l-inf-phrenic', 'r-inf-phrenic']]];
  for (const v of T.values()) { const ids = chain(v).map((a) => a.id); v.region = (REGION.find(([, r]) => r.some((x) => ids.includes(x))) || ['Chest'])[0]; }

  const zone = (v, s) => {
    if (!v.zones) return v;
    const pts = v.pts; let z = v.zones[0];
    for (const q of v.zones) { let best = 1e9, at = 0; v.line.forEach((p, i) => { const d = len(sub(p, pts[q.at])); if (d < best) { best = d; at = i; } }); if (q.at === 0 || at * v.length / (v.line.length - 1) <= s + 0.8) z = q; }
    return z;
  };
  window.TREE = { T, V3, pos, dir, rad, reach, reachFrom, chain, zone, regions: ['Heart', 'Head and neck', 'Chest', 'Abdomen', 'Arm', 'Pelvis and leg'] };
})();
