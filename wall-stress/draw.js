// The heart picture, built from the numbers every frame. Each brick in the wall is a bundle of sarcomeres.
(() => {
  const PX = 3.6, N = 60, TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
  const hash = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }, ease = (t) => t * t * (3 - 2 * t);
  const rgb = (a, b, t) => { const f = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = f(a), B = f(b); return `rgb(${A.map((x, i) => Math.round(mix(x, B[i], t))).join()})`; };
  const INK = '#4a0a20', CREAM = '#fff4d8', RED = '#a50f2d', BLUE = '#2d55b8', MUSCLE = ['#ee5564', '#e5475a', '#f36c74', '#dc3d53'], SCAR = ['#ecd9b4', '#e2c99d', '#f3e4c6', '#d9bd8f'];

  // How squeezed the ventricle is, 0 to 1, for a point in the beat
  const squeeze = (p) => (p < 0.62 ? (p < 0.16 ? 1 - ease(p / 0.16) : 0) : ease(clamp((p - 0.62) / 0.24, 0, 1)));

  function geom(S, M, ui = {}) {
    const ph = S.phase, sys = squeeze(ph), fill = ph < 0.62 ? 0.9 + 0.1 * ease(ph / 0.62) : 1, wob = ui.wob || 0, r = M.r, g = { sys };
    const ve = 1 - M.ef * sys, a = 49 * Math.pow(r, 1.35) * Math.pow(ve, 0.46) * mix(fill, 1, 0.4) * (1 + wob * 0.05), b = 148 * Math.pow(r, 0.72) * Math.pow(ve, 0.16) * (1 - wob * 0.03);
    const hp = S.lv.h * PX * (1 + 0.38 * sys * clamp(M.ef / 0.6, 0.2, 1.1)), sx = 4, cx = sx + a; g.a = a; g.b = b; g.cx = cx;
    const inn = [], nor = [], out = [], loc = [];
    for (let i = 0; i <= N; i++) { const t = i / N * Math.PI, c = Math.cos(t), s = Math.sin(t), y = b * Math.pow(s, 0.86); inn.push([cx + a * Math.sign(c) * Math.pow(Math.abs(c), 0.7) + 20 * (y / b) ** 2, y]); }
    for (let i = 0; i <= N; i++) { const p = inn[Math.max(0, i - 1)], q = inn[Math.min(N, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; nor.push([dy / l, -dx / l]); }
    nor[0] = [1, 0]; nor[N] = [-1, 0];
    for (let i = 0; i <= N; i++) {
      const t = i / N * Math.PI; let push = 0, th = 1, sc = 0;
      if (S.scar) { const w = 0.2 + 0.2 * S.scar.size, d = (t - S.scar.th) / w; sc = Math.exp(-d * d); th = 1 - 0.55 * sc * clamp(0.35 + S.bulge, 0, 1); push += Math.exp(-(Math.abs(d) ** 3) * 0.7) * Math.min(S.bulge, 1.25) * (46 + 16 * sys); }
      if (ui.pull && ui.pull.side === 'lv') { const d = (t - ui.pull.th) / 0.34; push += ui.pull.px * Math.exp(-d * d); th *= 1 - 0.0035 * ui.pull.px * Math.exp(-d * d); }
      if (ui.snap && ui.snap.side === 'lv') { const d = (t - ui.snap.th) / 0.36; push += ui.snap.px * Math.exp(-d * d); }
      const n = nor[i], p = inn[i]; p[0] += n[0] * push; p[1] += n[1] * push; const h = hp * th * (0.86 + 0.14 * Math.sin(t)) * mix(1, 0.75, Math.exp(-(((t - 1.57) / 0.3) ** 2))); loc.push({ sc, t }); out.push([p[0] + n[0] * h, p[1] + n[1] * h]);
    }
    g.inn = inn; g.out = out; g.nor = nor; g.loc = loc; g.hp = hp;
    // the right ventricle wraps around the septum
    const rs = squeeze(clamp(ph, 0, 1)) * 0.5, wr = 66 * Math.pow(S.rv.v / 130, 0.75) * (1 - rs * clamp(S.rv.c, 0.3, 1)), hr = S.rv.h * PX * (1 + 0.25 * sys), at = Math.round(N * 0.6), sep = [], ri = [], ro = [];
    for (let i = N; i >= at; i--) { const t = (N - i) / (N - at), q = out[i]; let d = wr * Math.pow(Math.cos(t * Math.PI / 2), 0.72); const k = -0.98, ky = 0.2 + 0.25 * t;
      if (ui.pull && ui.pull.side === 'rv') d += ui.pull.px * Math.exp(-(((t - ui.pull.th) / 0.3) ** 2)); if (ui.snap && ui.snap.side === 'rv') d += ui.snap.px * Math.exp(-(((t - ui.snap.th) / 0.3) ** 2));
      sep.push(q); ri.push([q[0] + k * d, q[1] + ky * d * t]); ro.push([q[0] + k * (d + hr), q[1] + ky * d * t + hr * (0.1 + 0.55 * t)]); }
    ro[0][1] = ri[0][1]; g.sep = sep; g.ri = ri; g.ro = ro; g.at = at; g.wr = wr; g.hr = hr;
    g.la = 40 + clamp(M.w - 8, 0, 26) * 0.85; g.ra = 38 + clamp(M.rs - 1, 0, 2) * 12 + S.liver * 0.1;
    g.lax = out[0][0] * 0.62 + inn[0][0] * 0.2 + 14; g.rax = (ri[0][0] + sep[0][0]) / 2 - 18; g.ao = 17; g.aox = sx + 15; g.pax = sep[0][0] - 17; g.vsd = out[Math.round(N * 0.93)];
    return g;
  }
  const line = (c, pts, first = true) => { pts.forEach((p, i) => (i || !first ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); };
  const smooth = (c, pts) => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); const l = pts[pts.length - 1]; c.lineTo(l[0], l[1]); };

  // Lay bricks between two curves. rows = sarcomeres in parallel, columns = sarcomeres in series.
  function bricks(c, A, B, rows, w, o) {
    const n = A.length, acc = [0]; for (let i = 1; i < n; i++) acc.push(acc[i - 1] + Math.hypot((A[i][0] + B[i][0] - A[i - 1][0] - B[i - 1][0]) / 2, (A[i][1] + B[i][1] - A[i - 1][1] - B[i - 1][1]) / 2));
    const L = acc[n - 1], cols = Math.max(6, Math.round(o.len / w)), at = (u) => { const d = clamp(u, 0, 1) * L; let i = 1; while (i < n - 1 && acc[i] < d) i++; const f = (d - acc[i - 1]) / (acc[i] - acc[i - 1] || 1); return [[mix(A[i - 1][0], A[i][0], f), mix(A[i - 1][1], A[i][1], f)], [mix(B[i - 1][0], B[i][0], f), mix(B[i - 1][1], B[i][1], f)], i]; };
    c.beginPath(); smooth(c, A); for (let i = n - 1; i >= 0; i--) c.lineTo(B[i][0], B[i][1]); c.closePath(); c.fillStyle = '#7d1230'; c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(); c.fill();
    const paths = {}, gap = 0.9 / w, even = [], odd = []; for (let j = 0; j <= cols; j++) { even.push([at(j / cols + gap / cols * 0.6), at((j + 1) / cols - gap / cols * 0.6)]); odd.push([at((j - 0.5) / cols + gap / cols * 0.6), at((j + 0.5) / cols - gap / cols * 0.6)]); }
    for (let k = 0; k < rows; k++) { const f0 = (k + 0.1) / rows, f1 = (k + 0.92) / rows, set = k % 2 ? odd : even, last = k === 0 && o.anim < 1;
      for (let j = 0; j < (k % 2 ? cols + 1 : cols); j++) { const [p, q] = set[j]; if (p[2] === q[2] && Math.hypot(p[0][0] - q[0][0], p[0][1] - q[0][1]) < 0.5) continue; let pop = 0; if (last) { const z = o.anim * 1.35 - j / cols; if (z < 0) continue; pop = z < 0.3 ? 1 : 0; }
        const id = k * 97 + j, sc = o.scar ? o.scar(p[2]) : 0, pale = sc > 0.42 || hash(id + 3) < o.fib, col = pop ? '#fff3b0' : (pale ? SCAR : MUSCLE)[Math.floor(hash(id) * 4)], P = paths[col] || (paths[col] = new Path2D()), V = (e, f) => [mix(e[0][0], e[1][0], f), mix(e[0][1], e[1][1], f)], a = V(p, f0), b = V(q, f0), d = V(q, f1), e = V(p, f1);
        P.moveTo(a[0], a[1]); P.lineTo(b[0], b[1]); P.lineTo(d[0], d[1]); P.lineTo(e[0], e[1]); P.closePath(); } }
    for (const k in paths) { c.fillStyle = k; c.fill(paths[k]); }
    if (o.hot > 0.02) { c.save(); c.globalAlpha = clamp(o.hot, 0, 0.72); c.fillStyle = '#ffb01f'; c.beginPath(); smooth(c, A); for (let i = n - 1; i >= 0; i--) c.lineTo(B[i][0], B[i][1]); c.closePath(); c.fill(); c.restore(); }
    if (o.dark > 0.02) { c.save(); c.globalAlpha = clamp(o.dark, 0, 0.5); c.fillStyle = '#3f2a78'; c.beginPath(); smooth(c, A); for (let i = n - 1; i >= 0; i--) c.lineTo(B[i][0], B[i][1]); c.closePath(); c.fill(); c.restore(); }
  }
  const tube = (c, pts, w, col) => { c.lineCap = 'butt'; c.lineJoin = 'round'; for (const [lw, st] of [[w + 13, INK], [w + 8, '#f4a08c'], [w, col]]) { c.lineWidth = lw; c.strokeStyle = st; c.beginPath(); smooth(c, pts); c.stroke(); } };
  const along = (pts, t) => { const f = clamp(t, 0, 0.999) * (pts.length - 1), i = Math.floor(f); return [mix(pts[i][0], pts[i + 1][0], f - i), mix(pts[i][1], pts[i + 1][1], f - i)]; };
  const curve = (p, n = 16) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u ** 3 * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t ** 3 * p[3][0], u ** 3 * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t ** 3 * p[3][1]]); } return o; };

  function lung(c, side, S, t) {
    const x = side * 196, P = new Path2D(); c.save(); P.moveTo(x - side * 62, -150); P.bezierCurveTo(x - side * 40, -225, x + side * 46, -205, x + side * 62, -70); P.bezierCurveTo(x + side * 78, 60, x + side * 66, 150, x + side * 30, 165); P.bezierCurveTo(x - side * 30, 160, x - side * 88, 70, x - side * 84, -20); P.closePath();
    c.fillStyle = '#f9b39c'; c.fill(P); c.save(); c.clip(P); c.strokeStyle = '#ee917d'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const y = -150 + i * 48; c.beginPath(); c.moveTo(x - side * 80, y - 14); c.quadraticCurveTo(x, y + 8, x + side * 46, y + 44); c.stroke(); }
    if (S.lungs > 0.5) { const y = 170 - S.lungs * 3.6; c.fillStyle = 'rgba(38,120,200,.82)'; c.beginPath(); c.moveTo(x - 110, 200); for (let i = -110; i <= 110; i += 10) c.lineTo(x + i, y + Math.sin(i * 0.06 + t * 2.4) * 4); c.lineTo(x + 110, 200); c.fill(); c.fillStyle = 'rgba(255,255,255,.65)'; for (let i = 0; i < 9; i++) { const k = (t * (0.12 + hash(i) * 0.12) + hash(i + 9)) % 1, by = 175 - k * (170 - y); if (by > y + 5) { c.beginPath(); c.arc(x - 60 + hash(i + 5) * 120, by, 2 + hash(i) * 4, 0, TAU); c.fill(); } } }
    c.restore(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(P); c.restore();
  }
  const text = (c, s, x, y, o = {}) => { c.font = `${o.w || 700} ${o.z || 13}px 'Atkinson Hyperlegible',sans-serif`; c.textAlign = o.a || 'center'; c.lineJoin = 'round'; c.lineWidth = o.lw || 4; c.strokeStyle = o.back || CREAM; c.strokeText(s, x, y); c.fillStyle = o.f || INK; c.fillText(s, x, y); };

  function heart(c, S, M, ui, o = {}) {
    const g = geom(S, M, ui), t = o.t || 0, ph = S.phase, sys = g.sys, low = clamp((98 - S.sat) / 26, 0, 1), art = rgb(RED, '#3b3f9e', low), sysNow = ph >= 0.62, tf = clamp(ph / 0.55, 0, 1), te = clamp((ph - 0.64) / 0.34, 0, 1);
    if (!o.jar) { lung(c, -1, S, t); lung(c, 1, S, t);
      const L = 1 + S.liver * 0.0045; c.save(); c.translate(-150, 196); c.scale(L, L); c.beginPath(); c.moveTo(-78, 8); c.bezierCurveTo(-70, -42, 20, -46, 88, -16); c.bezierCurveTo(60, 14, 10, 44, -40, 40); c.bezierCurveTo(-66, 38, -80, 26, -78, 8); c.fillStyle = rgb('#a5503c', '#5b1e3f', S.liver / 100); c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.restore(); text(c, S.liver > 25 ? 'Liver, congested' : 'Liver', -156, 202, { back: 'rgba(255,244,216,.85)' }); }
    // vessels behind
    const ao = curve([[g.aox, 4], [g.aox - 14, -90], [g.aox + 4, -120], [g.aox + 26, -236]]), pa = curve([[g.pax, 6], [g.pax - 12, -60], [g.pax - 6, -96], [g.pax + 22, -140]]), paL = curve([pa[16], [g.pax - 20, -168], [-90, -160], [-152, -128]]), paR = curve([pa[16], [g.pax + 66, -172], [96, -168], [152, -128]]);
    const svc = curve([[g.rax - 14, -50], [g.rax - 22, -110], [g.rax - 20, -160], [g.rax - 16, -236]]), pv = curve([[g.lax + 20, -52], [g.lax + 46, -72], [130, -76], [168, -62]]), pw = 26 + clamp(M.pp - 25, 0, 90) * 0.1;
    if (!o.jar) { tube(c, svc, 24, BLUE); tube(c, pv, 17, RED); }
    tube(c, paR, pw * 0.72, BLUE); tube(c, paL, pw * 0.72, BLUE); tube(c, ao, 30, art);
    // atria
    const atr = (x, r, col) => { const q = r * (1 + 0.07 * (sysNow ? te : 1 - tf)); c.beginPath(); c.ellipse(x, -44, q * 1.02, q * 0.9, 0, 0, TAU); c.lineWidth = 17; c.strokeStyle = INK; c.stroke(); c.lineWidth = 11; c.strokeStyle = '#e85b66'; c.stroke(); c.fillStyle = col; c.fill(); };
    atr(g.rax, g.ra, BLUE); atr(g.lax, g.la, RED);
    tube(c, pa, pw, BLUE);
    // blood in the chambers
    c.beginPath(); smooth(c, g.inn); c.closePath(); c.fillStyle = art; c.fill();
    c.beginPath(); smooth(c, g.ri); line(c, [...g.sep].reverse(), false); c.closePath(); c.fillStyle = BLUE; c.fill();
    if (S.strong && sys > 0) { c.save(); c.globalAlpha = 0.35 * (1 - te); c.fillStyle = '#ffd98a'; c.beginPath(); smooth(c, g.inn); c.closePath(); c.fill(); c.restore(); }
    // walls
    const an = ui.stack || {}, ra = an.side === 'rv' ? an.k : 1, la = an.side === 'lv' ? an.k : 1, hot = clamp((M.s - 1.15) * 0.75, 0, 0.7) * (0.6 + 0.4 * sys), dark = clamp(M.isc * 0.5, 0, 0.3);
    bricks(c, g.ri, g.ro, Math.max(2, Math.round(2 + (S.rv.h - 4) * 0.85)), 15, { len: 150 * Math.pow(S.rv.v / 130, 0.62) + 20, fib: clamp(1 - S.rv.c, 0, 0.6), anim: ra, hot: clamp((M.rs - 1.2) * 0.8, 0, 0.7) });
    bricks(c, g.inn, g.out, Math.max(3, Math.round(5 + (S.lv.h - 10) * 0.85)), 15, { len: 430 * Math.pow(S.lv.v / 120, 0.55), fib: S.lv.fib * 0.8, anim: la, hot, dark, scar: S.scar ? (i) => g.loc[i].sc * clamp(0.6 + S.scar.size * 0.6, 0, 1) : null });
    // hole in the septum
    if (S.id === 'hole' || M.H > 0) { const q = Math.round(N * 0.9), A = g.inn[q], B = g.out[q]; c.lineCap = 'round'; c.lineWidth = 25; c.strokeStyle = INK; c.beginPath(); c.moveTo(A[0] + 1, A[1]); c.lineTo(B[0] - 1, B[1]); if (!S.closed) { c.stroke(); c.lineWidth = 17; c.strokeStyle = M.Q > 0 ? art : BLUE; c.beginPath(); c.moveTo(A[0] + 7, A[1]); c.lineTo(B[0] - 7, B[1]); c.stroke(); if (!o.jar) { const d = M.Q > 0 ? -1 : 1, x = (A[0] + B[0]) / 2; c.fillStyle = CREAM; c.beginPath(); c.moveTo(x + d * 13, A[1]); c.lineTo(x - d * 6, A[1] - 8); c.lineTo(x - d * 6, A[1] + 8); c.fill(); } } else { c.stroke(); c.lineWidth = 19; c.strokeStyle = CREAM; c.stroke(); c.lineWidth = 2.5; c.strokeStyle = '#8a7a66'; c.setLineDash([4, 4]); c.stroke(); c.setLineDash([]); } }
    // clot in the bulge
    if (S.clot > 0.03) { const th = S.scar ? S.scar.th : 1.57, i = Math.round(th / Math.PI * N), p = g.inn[i], n = g.nor[i], r = 9 + S.clot * 25; c.fillStyle = '#3c0716'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); for (let k = 0; k <= 22; k++) { const w = k / 22 * TAU, q = r * (0.86 + 0.2 * hash(k % 22 + 40)); c.lineTo(p[0] - n[0] * r * 0.55 + Math.cos(w) * q * 1.15, p[1] - n[1] * r * 0.55 + Math.sin(w) * q * 0.85); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#74152e'; for (let k = 0; k < 7; k++) { c.beginPath(); c.arc(p[0] - n[0] * r * 0.6 + (hash(k) - 0.5) * r * 1.4, p[1] - n[1] * r * 0.6 + (hash(k + 8) - 0.5) * r, 2.6, 0, TAU); c.fill(); } g.clot = [p[0] - n[0] * r * 0.6, p[1] - n[1] * r * 0.6]; }
    // red cells: 30 in the left ventricle, and the share that leaves IS the ejection fraction
    if (!o.jar) {
      const cell = (x, y, col, r = 5.4) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc(x - 1.4, y - 1.6, r * 0.42, 0, TAU); c.fill(); }, K = 30, colA = rgb('#ff6a5e', '#7f8cf0', low), beat = S.beats;
      const spot = (i, L) => { const u = hash(i * 3.1 + 7), v = hash(i * 7.7 + 2), k = Math.round(mix(0.06, 0.94, u) * N), p = L ? g.inn[k] : g.ri[Math.floor(u * (g.ri.length - 6))], q = L ? [g.cx + 14 * v, p[1] * 0.92] : g.sep[Math.floor(u * (g.ri.length - 6))], f = 0.14 + 0.72 * v; return [mix(p[0], q[0], f), mix(p[1] - (L ? 6 : 0), q[1], f) + 5]; };
      for (let i = 0; i < K; i++) {
        const id = i, goes = (i + 0.5) / K < M.ef, h = spot(id, true), late = hash(i + beat * 1.7) * 0.25; let p = h;
        if (sysNow && goes) { const e = clamp(te * 1.35 - late, 0, 1), back = hash(i + beat * 3.3) < M.leak; p = e < 0.45 ? [mix(h[0], g.aox, ease(e / 0.45)), mix(h[1], 0, ease(e / 0.45))] : along(ao, (e - 0.45) / 0.55 * (back ? 0.5 : 1)); if (e >= 1 && !back) continue; }
        else if (!sysNow && goes) { const e = clamp(tf * 1.4 - late, 0, 1), back = hash(i + (beat - 1) * 3.3) < M.leak; const s = back ? along(ao, 0.5 * (1 - e)) : [g.lax + (hash(i + 2) - 0.5) * g.la, -48 + (hash(i + 4) - 0.5) * g.la]; p = back && e < 0.5 ? along(ao, 0.5 * (1 - e * 2)) : back ? [mix(g.aox, h[0], ease(e * 2 - 1)), mix(0, h[1], ease(e * 2 - 1))] : [mix(s[0], h[0], ease(e)), mix(s[1], h[1], ease(e))]; }
        cell(p[0], p[1], colA);
      }
      for (let i = 0; i < 20; i++) { const goes = (i + 0.5) / 20 < 0.55 * S.rv.c, h = spot(i + 50, false), late = hash(i + beat * 2.1) * 0.25; let p = h; if (sysNow && goes) { const e = clamp(te * 1.35 - late, 0, 1); p = e < 0.4 ? [mix(h[0], g.pax, ease(e / 0.4)), mix(h[1], 2, ease(e / 0.4))] : e < 0.7 ? along(pa, (e - 0.4) / 0.3) : along(i % 2 ? paL : paR, (e - 0.7) / 0.3); if (e >= 1) continue; } else if (!sysNow && goes) { const e = clamp(tf * 1.4 - late, 0, 1); p = [mix(g.rax + (hash(i + 6) - 0.5) * g.ra, h[0], ease(e)), mix(-48 + (hash(i + 3) - 0.5) * g.ra, h[1], ease(e))]; } cell(p[0], p[1], '#8fb0ff', 4.8); }
      if (M.H > 0 && sysNow) { const q = Math.round(N * 0.9), A = g.inn[q], B = g.out[q], n = Math.round(Math.abs(M.Q) * 7) + 1; for (let i = 0; i < n; i++) { const e = clamp(te * 1.6 - hash(i + beat) * 0.6, 0, 1), f = M.Q > 0 ? e : 1 - e; cell(mix(A[0] + 34, B[0] - 34, f), A[1] + (hash(i + 5) - 0.5) * 16 * (0.3 + Math.abs(f - 0.5)), M.Q > 0 ? colA : '#8fb0ff'); } }
    }
    // valves
    const open = sysNow ? 0 : clamp(tf * 5, 0, 1), leaf = (x1, x2, k, col = CREAM) => { c.strokeStyle = INK; c.lineCap = 'round'; for (const [w, s] of [[8, INK], [4.4, col]]) { c.lineWidth = w; c.strokeStyle = s; const m = (x1 + x2) / 2, h = Math.abs(x2 - x1) / 2; for (const d of [-1, 1]) { const x = m - d * h * -1; c.beginPath(); c.moveTo(x, 0); c.lineTo(x - d * h * Math.cos(k * 1.35), 12 + h * Math.sin(k * 1.35) * 0.9); c.stroke(); } } };
    const mx1 = g.aox + 19, mx2 = g.inn[0][0] - 2; leaf(mx1, mx2, S.id !== 'leak' && M.leak > 0.1 ? Math.max(open, 0.22) : open); leaf(g.ri[0][0] + 3, g.pax - 15, open);
    const as = clamp(M.as / 60, 0, 1), ar = S.id === 'leak' || S.id === 'all' ? M.leak : 0, vo = sysNow ? clamp(te * 6, 0, 1) * (1 - 0.6 * as) : clamp(ar * 0.7, 0, 0.4); c.lineCap = 'round';
    for (const [x, w, k, cal] of [[g.aox, 16, vo, as], [g.pax, 15, sysNow ? clamp(te * 6, 0, 1) : 0, 0]]) for (const [lw, st] of [[7 + cal * 5, INK], [3.8 + cal * 5, cal > 0.15 ? '#e9e0c4' : CREAM]]) { c.lineWidth = lw; c.strokeStyle = st; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x + d * w, -14); c.lineTo(x + d * w * k * 0.8, -14 - w * 0.75 * (0.3 + k)); c.stroke(); } }
    if (o.jar) return g;
    // timing ring inside the chamber
    const rx = g.cx + 10, ry = g.b * 0.46; g.ring = [rx, ry, Math.min(g.a * 0.62, 46)]; if (!sysNow || S.strong) { const R = g.ring[2], hit = ph > 0.44, k = clamp(ph / 0.55, 0, 1); c.lineWidth = hit ? 6 : 3; c.strokeStyle = S.strong ? '#fff' : hit ? '#ffe27a' : 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(rx, ry, R, 0, TAU); c.stroke(); if (!hit) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(rx, ry, R * mix(0.2, 1, k), 0, TAU); c.stroke(); } }
    if (S.emb > 0) { const k = 1 - S.emb / 4.6, st = g.clot || [g.cx, g.b * 0.9], p = k < 0.72 ? [mix(st[0], g.aox + 4, ease(k / 0.72)) + Math.sin(k * 16) * 12, mix(st[1], 0, ease(k / 0.72))] : along(ao, (k - 0.72) / 0.28); g.emb = p; c.fillStyle = '#3c0716'; c.strokeStyle = '#ffe27a'; c.lineWidth = 5; c.beginPath(); c.arc(p[0], p[1], 14, 0, TAU); c.fill(); c.stroke(); c.globalAlpha = 0.6; c.beginPath(); c.arc(p[0], p[1], 24 + 6 * Math.sin(t * 12), 0, TAU); c.stroke(); c.globalAlpha = 1; }
    if (S.lungs > 8) for (const d of [-1, 1]) text(c, 'Lung', d * 214, -92);
    text(c, 'To the body', g.aox + 72, -196, { z: 13 });
    // small artery seen end on: lung arteriole or LAD
    const lad = M.sten > 0.04 || S.occl > 0, res = S.id === 'hole' || S.Rp > 0; if (lad || res) { const x = 196, y = -178, R = 35, n = res ? clamp(S.Rp / 1.1, 0, 1) : 0; c.fillStyle = CREAM; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(x, y, R + 13, 0, TAU); c.fill(); c.stroke();
      const lum = res ? R * mix(0.72, 0.16, n) : R * 0.76; c.fillStyle = '#ef8b84'; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); if (res) { const rows = 1 + Math.round(n * 4); for (let k = 0; k < rows; k++) { const rr = mix(lum, R, (k + 0.5) / rows), m = Math.round(rr * 0.55); for (let j = 0; j < m; j++) { const w = (j + k * 0.5) / m * TAU; c.fillStyle = k % 2 ? '#c13a56' : '#d9516a'; c.beginPath(); c.ellipse(x + Math.cos(w) * rr, y + Math.sin(w) * rr, 5, 2.7, w + Math.PI / 2, 0, TAU); c.fill(); } } }
      c.fillStyle = res ? BLUE : RED; c.beginPath(); c.arc(x, y, lum, 0, TAU); c.fill(); if (!res) { c.save(); c.beginPath(); c.arc(x, y, lum, 0, TAU); c.clip(); c.fillStyle = '#f4cf62'; c.beginPath(); c.arc(x - lum * mix(1.9, 0.75, M.sten / 0.8), y, lum * 1.2, 0, TAU); c.fill(); if (S.occl > 0) { c.fillStyle = '#3c0716'; c.fillRect(x - lum, y - lum, lum * 2, lum * 2); } c.restore(); }
      text(c, res ? 'Lung artery' : 'LAD', x, y + R + 30); }
    return g;
  }
  // Pressure-volume loop, with the normal one behind it
  function loop(c, x, y, w, h, S, M) {
    c.save(); c.translate(x, y); c.fillStyle = 'rgba(255,244,216,.93)'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.roundRect(0, 0, w, h, 14); c.fill(); c.stroke();
    const X = (v) => 34 + v / 340 * (w - 48), Y = (p) => h - 30 - p / 250 * (h - 52), pts = (ed, es, pd, ps) => [[X(es), Y(pd * 0.7)], [X(ed), Y(pd)], [X(ed), Y(ps * 0.66)], [X((ed + es) / 2), Y(ps)], [X(es), Y(ps * 0.86)]], draw = (p, st, fi) => { c.beginPath(); c.moveTo(...p[0]); c.lineTo(...p[1]); c.lineTo(...p[2]); c.quadraticCurveTo(...p[3], ...p[4]); c.closePath(); if (fi) { c.fillStyle = fi; c.fill(); } c.strokeStyle = st; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(); };
    c.beginPath(); c.moveTo(30, 14); c.lineTo(30, h - 26); c.lineTo(w - 10, h - 26); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); draw(pts(120, 46, 8, 120), 'rgba(74,10,32,.28)'); const p = pts(S.lv.v, S.lv.v * (1 - M.ef), M.w, M.PV); draw(p, RED, 'rgba(229,71,90,.28)');
    const f = S.phase < 0.62 ? S.phase / 0.62 : 1 + (S.phase - 0.62) / 0.38 * 3, i = Math.floor(f) % 4, q = [p[0], p[1], p[2], p[4]], A = q[i], B = q[(i + 1) % 4], k = f % 1; c.fillStyle = INK; c.beginPath(); c.arc(mix(A[0], B[0], k), mix(A[1], B[1], k) - (i === 2 ? Math.sin(k * Math.PI) * 8 : 0), 5, 0, TAU); c.fill();
    c.font = "700 13px 'Atkinson Hyperlegible',sans-serif"; c.textAlign = 'right'; c.fillText('LV volume', w - 10, h - 9); c.save(); c.translate(19, 16); c.rotate(-Math.PI / 2); c.fillText('LV pressure', 0, 0); c.restore(); c.restore();
  }
  // A finished heart in a jar for the shelf
  function jar(cv, S, M) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height, k = W / 300; c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, 300, H / k); const h = H / k;
    c.fillStyle = 'rgba(255,236,170,.9)'; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.roundRect(22, 34, 256, h - 44, 30); c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(246,185,47,.5)'; c.fillRect(0, 62, 300, h); c.translate(136, h * 0.44); const sc = Math.min(0.72, 0.72 * 140 / (100 + 40 * M.r)); c.scale(sc, sc); heart(c, { ...S, phase: 0.6, strong: false }, M, {}, { jar: true }); c.restore();
    c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.roundRect(22, 34, 256, h - 44, 30); c.stroke(); c.beginPath(); c.fillStyle = 'rgba(255,255,255,.5)'; c.roundRect(38, 74, 11, h - 140, 6); c.fill(); c.fillStyle = '#1f6f78'; c.beginPath(); c.roundRect(12, 8, 276, 36, 10); c.fill(); c.lineWidth = 6; c.stroke();
  }
  window.DRAW = { heart, geom, loop, jar, N, text, INK, CREAM };
})();
