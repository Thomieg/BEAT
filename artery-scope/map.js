// The body map: a posed figure shaded like a pen drawing (WebGL), with the artery tree drawn over it in red chalk (canvas).
window.BodyMap = function (root, opts) {
  const { T, V3 } = TREE, { sub, dot, norm, cross, len } = V3;
  const under = root.querySelector('.under'), glc = root.querySelector('.fig'), over = root.querySelector('.over');
  const u2 = under.getContext('2d'), o2 = over.getContext('2d');
  const INK = '58,34,20', CHALK = '158,42,24';
  let W = 1, H = 1, dpr = 1;
  const cam = { x: 0, y: 103, z: 3, h: 222, yaw: 0, pitch: 0 }, goal = { ...cam };

  // Fit the game's artery coordinates onto the figure. The game map is squeezed for play, so this is piecewise.
  const lerpT = (tab, v) => {
    if (v <= tab[0][0]) return tab[0][1] + (v - tab[0][0]) * (tab[1][1] - tab[0][1]) / (tab[1][0] - tab[0][0]);
    for (let i = 1; i < tab.length; i++) if (v <= tab[i][0] || i === tab.length - 1) { const [a, b] = [tab[i - 1], tab[i]]; return a[1] + (v - a[0]) * (b[1] - a[1]) / (b[0] - a[0]); }
  };
  const Y = [[-113, 2.5], [-110, 6], [-88, 45], [-80, 54], [-61, 83], [-56, 90], [-44, 101], [-36, 105], [-23, 114], [-10, 121], [0, 127], [9.6, 137], [13.5, 143], [23, 153], [33, 161.5], [41, 168]];
  const legX = [[-113, 16.2], [-88, 13.4], [-61, 10.6], [-52, 6.8], [-46, 2.5]], legOld = [[-113, 6.6], [-88, 7], [-61, 7.7], [-52, 6], [-46, 2.5]];
  const armIds = /^[lr]-(axillary|post-circumflex|brachial|deep-brachial|radial|ulnar)$/;
  const fit = (v, p) => {
    const sx = p[0] < 0 ? -1 : 1, ax = Math.abs(p[0]); let x = ax, y = lerpT(Y, p[1]), z = p[2] + (p[1] > 20 ? 6 : p[1] > 10 ? 3 + (p[1] - 10) * .3 : 3);
    if (p[1] < -46 && /^[lr]-/.test(v.id)) { x = Math.max(0, lerpT(legX, p[1]) + (ax - lerpT(legOld, p[1])) * 1.15); if (p[1] < -60) z = p[2] * (p[1] < -100 ? 1 : .8) + 2.6; if (p[1] < -109) z = p[2] * 1.1 + 1; }
    if (armIds.test(v.id)) {
      const w = Math.min(1, Math.max(0, (ax - 10) / 5)), axis = lerpT([[-30, 18], [-14, 17.5], [9.4, 16]], p[1]);
      const X = lerpT([[-30, 71], [-14, 45], [9.4, 20.5], [12, 15]], p[1]), Yy = 142.6 + (ax - axis) * 1.1, Zz = p[2] * .55 + 2;
      x = x + (X - x) * w; y = y + (Yy - y) * w; z = z + (Zz - z) * w;
    }
    return [sx * x, y, z];
  };
  const lines = [...T.values()].map((v) => {
    const n = v.line.length, step = Math.max(1, Math.floor(n / 26)), pts = [];
    for (let i = 0; i < n; i += step) pts.push(fit(v, v.line[i]));
    pts.push(fit(v, v.line[n - 1]));
    // The arm has no palm in the game map: run the last stretch into the hand.
    if (/-(radial|ulnar)$/.test(v.id)) { const e = pts[pts.length - 1], q = Math.sign(e[0]); pts.push([e[0] + q * 5, e[1] * .5 + 71.2, e[2] + .6], [e[0] + q * 9, 142.2, e[2] + 1]); }
    // Fine twigs where the artery breaks up in its organ. Drawn for texture only.
    const twigs = []; if (v.organs) {
      const a = pts[pts.length - 1], d = norm(sub(a, pts[pts.length - 2])), R = rng(v.id), L = v.region === 'Arm' || v.region === 'Pelvis and leg' ? 5 : 2.6;
      for (let k = 0; k < 6; k++) { let p = a, g = d; const tw = [a]; const w = [R() - .5, R() - .5, R() - .5].map((q) => q * 1.7); for (let j = 1; j < 5; j++) { g = norm([g[0] + w[0] * .4 + (R() - .5) * .5, g[1] + w[1] * .4 + (R() - .5) * .5, g[2] + w[2] * .4 + (R() - .5) * .5]); p = V3.add(p, g, L * (.5 + R()) / 5); tw.push(p); } twigs.push(tw); }
    }
    return { v, pts, twigs };
  });
  const byId = new Map(lines.map((l) => [l.v.id, l]));
  function rng(s) { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
  const at = (v, s) => { const l = byId.get(v.id), f = Math.max(0, Math.min(1, s / v.length)) * (Math.min(l.pts.length, 60) - 1), i = Math.min(l.pts.length - 2, Math.floor(f)); return V3.mix(l.pts[i], l.pts[i + 1], f - i); };

  // ---- figure
  const gl = glc.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  let figure = null;
  if (gl) {
    const bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer;
    const idx = new Uint16Array(bytes(BODY.index));
    const poses = BODY.poses.map((b) => {
      const q = new Int16Array(bytes(b)), n = q.length / 3, P = new Float32Array(q.length), N = new Float32Array(q.length), D = new Float32Array(n * 7);
      for (let i = 0; i < q.length; i++) P[i] = q[i] / BODY.scale;
      const avg = new Float32Array(q.length), cnt = new Float32Array(n);
      for (let i = 0; i < idx.length; i += 3) {
        const [a, b2, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
        const e = [P[b2] - P[a], P[b2 + 1] - P[a + 1], P[b2 + 2] - P[a + 2]], f = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], m = cross(e, f);
        for (const [k, k1, k2] of [[a, b2, c], [b2, a, c], [c, a, b2]]) { for (let j = 0; j < 3; j++) { N[k + j] += m[j]; avg[k + j] += P[k1 + j] + P[k2 + j]; } cnt[k / 3] += 2; }
      }
      const cav = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; let c = 0;
        for (let j = 0; j < 3; j++) { N[i * 3 + j] /= l; c += (avg[i * 3 + j] / (cnt[i] || 1) - P[i * 3 + j]) * N[i * 3 + j]; } cav[i] = c;
      }
      for (let i = 0; i < n; i++) { D.set([P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], cav[i]], i * 7); }
      return D;
    });
    // Hair and beard: loose pen strokes from the scalp and chin.
    const hair = (() => {
      const P = poses[0], R = rng('hair'), S = [];
      for (let i = 0; i < P.length / 7; i++) {
        const [x, y, z, nx, ny, nz] = P.subarray(i * 7, i * 7 + 6); if (y < 154 || Math.abs(x) > 10) continue;
        const scalp = y > 164.5 && z < 5 + Math.max(0, y - 168) * 1.5 && z < 12.5, beard = y < 158.2 && z > 6.5 && nz > -.2 && Math.abs(x) < 7;
        if (!(scalp || beard) || R() > (scalp ? .5 : .4)) continue;
        for (let r = 0; r < 1; r++) {
          let p = [x + (R() - .5) * .5, y + (R() - .5) * .5, z + (R() - .5) * .5], d = scalp ? norm([nx + (x > 0 ? .5 : -.5), ny * .4 + .1, nz - .3]) : norm([nx * .5, -.7, nz]);
          const L = scalp ? Math.max(6, y - 149 + R() * 4) : 5 + R() * 4, ph = R() * 6, n = 14, wv = .5 + R() * .6;
          for (let k = 0; k < n; k++) {
            const q = V3.add(p, d, L / n); q[0] += Math.sin(k * .9 + ph) * wv * .6; q[2] += Math.cos(k * .8 + ph) * wv * .5;
            if (scalp && q[1] < 168) { const m = Math.hypot(q[0] / 9.6, (q[2] - 3.4) / 8.6); if (m < 1) { q[0] /= m; q[2] = 3.4 + (q[2] - 3.4) / m; } if (q[2] > 8) q[2] = 8 - R(); }
            S.push(...p, ...q); p = q; d = norm([d[0] * .72, d[1] * .8 - .42, d[2] * .72]);
          }
        }
      }
      return new Float32Array(S);
    })();
    const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); return p; };
    const U = `uniform vec3 X,Yy,Z,C; uniform vec2 S; vec4 proj(vec3 p){ p-=C; return vec4(dot(p,X)*S.x, dot(p,Yy)*S.y, -dot(p,Z)*.004, 1.); }`;
    const pb = prog(`in vec3 p; in vec3 n; in float c; ${U} out vec3 N; out float K; out vec3 Q; void main(){ gl_Position=proj(p); N=vec3(dot(n,X),dot(n,Yy),dot(n,Z)); K=c; Q=p; }`,
      `in vec3 N; in float K; in vec3 Q; uniform float ghost, px, zoom; out vec4 o;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
      float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      // one family of pen strokes: thicker where the tone is darker, broken where it is light
      float pen(vec2 q, vec2 d, float gap, float tone, float seed){ vec2 a=vec2(dot(q,d),dot(q,vec2(-d.y,d.x))); a.y+=(ns(a*.018+seed)-.5)*gap*2.2; float l=abs(fract(a.y/gap)-.5)*2.; float w=tone*(.75+.5*ns(vec2(a.x*.05,floor(a.y/gap)*7.+seed))); return smoothstep(1.-w, 1.-w+.42, l)*smoothstep(0.,.12,tone); }
      void main(){
        vec3 n=normalize(N); vec2 q=gl_FragCoord.xy/px;
        float L=dot(n,normalize(vec3(-.72,.52,.46)));
        float crease=clamp(K*5.,-.25,.75);
        float shade=clamp(.62-L*.78+crease,0.,1.);
        float rim=smoothstep(.36,.08,n.z);
        float grain=.72+.5*ns(q*.9);
        float a=0.;
        if(ghost>.5){ a=max(rim*.55, pen(q,normalize(vec2(-.62,.78)),4.6,clamp(shade*.8-.18,0.,.45),3.)*.32); o=vec4(vec3(.25,.14,.08)*a*grain,a*grain); return; }
        a=pen(q,normalize(vec2(-.62,.78)),4.2,clamp(shade*1.0-.10,0.,.72),1.)*.62;
        vec2 cr=normalize(vec2(.92,.28)+n.xy*.5);
        a=max(a,pen(q,cr,3.6,clamp(shade*1.25-.72,0.,.6),9.)*.6);
        a=max(a,rim*(.72+.25*ns(q*.12)));
        a+=shade*.10;
        a=clamp(a*grain,0.,.92);
        float chalk=smoothstep(.62,1.,L)*.42*(.6+.6*ns(q*.8));
        vec3 paper=mix(vec3(.867,.757,.573),vec3(.985,.94,.83),chalk+.12);
        o=vec4(mix(paper,vec3(.20,.11,.06),a),1.)*.96;
      }`);
    const ph = prog(`in vec3 p; ${U} void main(){ gl_Position=proj(p); gl_Position.z-=.0015; }`, `uniform float al; out vec4 o; void main(){ o=vec4(.2,.11,.06,1.)*al; }`);
    const vao = (p, data, attrs, stride, ib) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); for (const [n, s, o] of attrs) { const l = gl.getAttribLocation(p, n); if (l < 0) continue; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, stride, o); } if (ib) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bindVertexArray(null); return v; };
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    const vb = poses.map((d) => vao(pb, d, [['p', 3, 0], ['n', 3, 12], ['c', 1, 24]], 28, ib)), vh = vao(ph, hair, [['p', 3, 0]], 12);
    figure = (B) => {
      gl.viewport(0, 0, glc.width, glc.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      const set = (p) => { gl.useProgram(p); const L = (n) => gl.getUniformLocation(p, n); gl.uniform3fv(L('X'), B.X); gl.uniform3fv(L('Yy'), B.Y); gl.uniform3fv(L('Z'), B.Z); gl.uniform3f(L('C'), cam.x, cam.y, cam.z); gl.uniform2f(L('S'), 2 * B.k / W, 2 * B.k / H); return L; };
      const L = set(pb); gl.uniform1f(L('px'), dpr); gl.uniform1f(L('zoom'), B.k);
      gl.disable(gl.BLEND); gl.uniform1f(L('ghost'), 1); gl.bindVertexArray(vb[1]); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1f(L('ghost'), 0); gl.bindVertexArray(vb[0]); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const Lh = set(ph); gl.uniform1f(Lh('al'), Math.min(.6, .12 + B.k * .035)); gl.bindVertexArray(vh); gl.drawArrays(gl.LINES, 0, hair.length / 3);
    };
    glc.addEventListener('webglcontextlost', (e) => e.preventDefault());
  }

  const basis = () => {
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    // Seen from the front, the patient's left (+x) is on the viewer's right.
    const Z = [sy * cp, sp, cy * cp], X = [cy, 0, -sy], Yv = cross(Z, X);
    return { X, Y: Yv, Z, k: H / cam.h };
  };
  const project = (B, p) => { const d = [p[0] - cam.x, p[1] - cam.y, p[2] - cam.z]; return [W / 2 + dot(d, B.X) * B.k, H / 2 - dot(d, B.Y) * B.k, dot(d, B.Z)]; };
  const size = () => {
    const r = root.getBoundingClientRect(); W = Math.max(40, r.width); H = Math.max(40, r.height); dpr = Math.min(2, devicePixelRatio || 1);
    for (const c of [under, glc, over]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  };

  let state = { v: null, s: 0, trail: [], seen: new Set(), hint: null, names: true }, picked = null, raf = 0;
  const stroke = (c, pts, B) => { c.beginPath(); pts.forEach((p, i) => { const q = project(B, p); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); };
  function draw() {
    const B = basis();
    // compass-and-rule construction lines
    u2.setTransform(dpr, 0, 0, dpr, 0, 0); u2.clearRect(0, 0, W, H); u2.strokeStyle = `rgba(${INK},.5)`; u2.lineWidth = 1;
    for (const o of [0, .5]) { const c = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.2832; c.push([Math.cos(a) * (104 + o), 104 + Math.sin(a) * (104 + o), 3]); } stroke(u2, c, B); u2.stroke(); }
    for (const o of [0, .5]) { const q = 88.6 + o; stroke(u2, [[-q, -o, 3], [q, -o, 3], [q, 177 + o, 3], [-q, 177 + o, 3], [-q, -o, 3]], B); u2.stroke(); }
    if (figure) figure(B);

    o2.setTransform(dpr, 0, 0, dpr, 0, 0); o2.clearRect(0, 0, W, H); o2.lineCap = o2.lineJoin = 'round';
    const wBase = { xl: 1.9, l: 1.25, m: .95, s: .62 }, trail = new Set(state.trail), order = lines.map((l) => ({ l, d: project(B, l.pts[l.pts.length >> 1])[2] })).sort((a, b) => a.d - b.d);
    const wid = (l) => Math.max({ xl: 2.6, l: 1.9, m: 1.4, s: 1 }[l.v.size], wBase[l.v.size] * B.k * .8);
    for (const { l, d } of order) {
      const seen = state.seen.has(l.v.id), on = trail.has(l.v.id), w = wid(l), a = (on ? 1 : seen ? .92 : .62) * (d < -4 ? .75 : 1);
      o2.lineWidth = Math.max(.5, w * .22); o2.strokeStyle = `rgba(${CHALK},${a * .7})`; if (seen || on || B.k > 3) for (const t of l.twigs) { stroke(o2, t, B); o2.stroke(); }
      stroke(o2, l.pts, B); o2.lineWidth = w + Math.max(1, w * .3); o2.strokeStyle = `rgba(74,20,10,${a})`; o2.stroke();
      o2.lineWidth = w; o2.strokeStyle = on ? '#d8361a' : seen ? '#b23a22' : '#c98a6c'; o2.globalAlpha = on || seen ? 1 : .9; o2.stroke(); o2.globalAlpha = 1;
      if (w > 3) { o2.lineWidth = w * .22; o2.strokeStyle = 'rgba(255,226,196,.55)'; o2.save(); o2.translate(-w * .2, -w * .2); stroke(o2, l.pts, B); o2.stroke(); o2.restore(); }
    }
    if (state.hint) for (const id of state.hint) { const l = byId.get(id); stroke(o2, l.pts, B); o2.lineWidth = wid(l) + 5; o2.strokeStyle = 'rgba(28,74,110,.55)'; o2.stroke(); o2.lineWidth = wid(l); o2.strokeStyle = '#2c6f9e'; o2.stroke(); }
    if (picked) { const l = byId.get(picked.id); stroke(o2, l.pts, B); o2.lineWidth = wid(l) + 3; o2.strokeStyle = `rgba(${INK},.9)`; o2.stroke(); o2.lineWidth = wid(l); o2.strokeStyle = '#f3dcae'; o2.stroke(); }
    if (state.v) {
      const p = project(B, at(state.v, state.s)), q = project(B, at(state.v, Math.min(state.v.length, state.s + 1.5))), an = Math.atan2(q[1] - p[1], q[0] - p[0]);
      // the scope itself: a dark cable down the middle of the route, and a brass tip
      o2.lineWidth = 1.6; o2.strokeStyle = 'rgb(30,17,10)';
      state.trail.forEach((id, i) => { const l = byId.get(id), v = l.v, nx = state.trail[i + 1] && T.get(state.trail[i + 1]), end = nx ? (nx.parent === v ? nx.at : v.length) : state.s; const m = Math.max(2, Math.ceil(end)); o2.beginPath(); for (let k = 0; k <= m; k++) { const c = project(B, at(v, end * k / m)); k ? o2.lineTo(c[0], c[1]) : o2.moveTo(c[0], c[1]); } o2.stroke(); });
      o2.save(); o2.translate(p[0], p[1]); o2.beginPath(); o2.arc(0, 0, 15, 0, 7); o2.strokeStyle = 'rgb(30,17,10)'; o2.lineWidth = 1.4; o2.stroke();
      o2.rotate(an); o2.beginPath(); o2.moveTo(4, 0); o2.lineTo(26, -11); o2.quadraticCurveTo(30, 0, 26, 11); o2.closePath(); o2.fillStyle = 'rgba(255,246,214,.6)'; o2.fill();
      o2.beginPath(); o2.arc(0, 0, 5, 0, 7); o2.fillStyle = '#f7e3a6'; o2.fill(); o2.lineWidth = 2; o2.stroke(); o2.restore();
      const lab = picked && state.names ? picked : null; if (state.names) label(p, TREE.zone(state.v, state.s).name);
      if (lab) label(project(B, byId.get(lab.id).pts[byId.get(lab.id).pts.length >> 1]), lab.name);
    }
  }
  function label(p, text) {
    o2.font = 'italic 17px "IM Fell DW Pica", "Iowan Old Style", Georgia, serif'; const w = o2.measureText(text).width, right = p[0] < W / 2;
    let x = right ? p[0] + 44 : p[0] - 44 - w; x = Math.max(8, Math.min(W - w - 8, x)); const y = Math.max(24, Math.min(H - 14, p[1] - 34));
    o2.fillStyle = 'rgba(232,212,172,.9)'; o2.fillRect(x - 5, y - 15, w + 10, 21);
    o2.strokeStyle = `rgb(${INK})`; o2.lineWidth = 1; o2.beginPath(); o2.moveTo(p[0] + (right ? 11 : -11), p[1] - 11); o2.lineTo(right ? x - 5 : x + w + 5, y + 6); o2.lineTo(right ? x + w + 5 : x - 5, y + 6); o2.stroke();
    o2.fillStyle = `rgb(${INK})`; o2.fillText(text, x, y);
  }
  function tick() {
    raf = 0; let more = false;
    for (const k in cam) { const d = goal[k] - cam[k]; if (Math.abs(d) > (k === 'h' ? .1 : .004)) { cam[k] += d * (opts.still() ? 1 : .16); more = true; } else cam[k] = goal[k]; }
    draw(); if (more) ask();
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(tick); };

  // ---- touch, mouse and wheel
  const ptr = new Map(); let moved = 0, pinch = 0;
  over.addEventListener('pointerdown', (e) => { over.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; });
  over.addEventListener('pointermove', (e) => {
    const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
    if (ptr.size === 1) { goal.yaw -= dx * .009; goal.pitch = Math.max(-.7, Math.min(.7, goal.pitch + dy * .006)); cam.yaw = goal.yaw; cam.pitch = goal.pitch; }
    else { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) api.zoom(pinch / d); pinch = d; }
    ask();
  });
  const up = (e) => {
    if (ptr.delete(e.pointerId) && moved < 6 && e.type === 'pointerup' && state.names) {
      const r = over.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, B = basis(); let best = 15, hit = null;
      for (const l of lines) for (const p of l.pts) { const q = project(B, p), d = Math.hypot(q[0] - x, q[1] - y); if (d < best) { best = d; hit = l.v; } }
      picked = hit; opts.onPick(hit); ask();
    } pinch = 0;
  };
  over.addEventListener('pointerup', up); over.addEventListener('pointercancel', up);
  over.addEventListener('wheel', (e) => { e.preventDefault(); api.zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
  const ro = new ResizeObserver(() => { size(); if (api.follow) api.track(); else api.whole(); draw(); }); 

  const api = {
    follow: true, lines, at, cam, goal,
    zoom(f) { goal.h = Math.max(16, Math.min(260, goal.h * f)); ask(); },
    whole() { api.follow = false; Object.assign(goal, { x: 0, y: 104, z: 3, h: Math.max(216, 214 * H / W) }); ask(); },
    track() { api.follow = true; if (!state.v) return; const p = at(state.v, state.s); Object.assign(goal, { x: p[0], y: p[1], z: p[2] }); if (goal.h > 90) goal.h = Math.max(46, Math.min(70, H * .11)); ask(); },
    face(yaw) { const t = Math.PI * 2; goal.yaw = yaw + Math.round((cam.yaw - yaw) / t) * t; goal.pitch = 0; ask(); },
    set(s) { Object.assign(state, s); if (s.v || s.trail) picked = null; if (api.follow) api.track(); ask(); },
    redraw: ask,
    snap() { Object.assign(cam, goal); draw(); }
  };
  size(); ro.observe(root); document.fonts?.ready.then(ask);
  return api;
};
