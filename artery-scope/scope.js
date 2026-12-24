// The scope view. The inside of the arteries is a distance field (tubes blended where they meet), so the ridge
// between two openings is smooth and there is no mesh to load. It draws only when the scope moves.
window.ScopeView = function (canvas) {
  const { V3, pos, rad } = TREE, { sub, len } = V3, N = 44;
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const vs = `#version 300 es\nin vec2 p; out vec2 q; void main(){ q=p; gl_Position=vec4(p,0.,1.); }`;
  const fs = `#version 300 es
  precision highp float; in vec2 q; out vec4 o;
  uniform vec4 A[${N}], B[${N}]; uniform float G[${N}]; uniform int M; uniform vec3 cx, cy, cz, C; uniform float R, F, main1;
  float h1(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float ns(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float smin(float a, float b, float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
  // > 0 inside the artery: distance to the nearest wall
  float map(vec3 p){
    float res=1e3, g=1e3, cur=G[0], k=R*.2;
    for(int i=0;i<M;i++){
      if(G[i]!=cur){ res=smin(res,g,k); g=1e3; cur=G[i]; }
      vec3 a=A[i].xyz, d=B[i].xyz-a; float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);
      g=min(g,length(p-a-d*h)-mix(A[i].w,B[i].w,h));
    }
    return -smin(res,g,k);
  }
  // how far a point lies outside the artery the scope is in: the light does not reach into side openings
  float outside(vec3 p){ float g=1e3; for(int i=0;i<M;i++){ if(G[i]!=G[0]) break; vec3 a=A[i].xyz, d=B[i].xyz-a; float h=clamp(dot(p-a,d)/dot(d,d),0.,1.); g=min(g,(length(p-a-d*h)-mix(A[i].w,B[i].w,h))); } return g; }
  void main(){
    float r2=dot(q,q); if(r2>1.02){ o=vec4(.05,.03,.02,1.); return; }
    vec3 rd=normalize(cx*q.x*F+cy*q.y*F+cz), p; float t=0., d=0.; bool hit=false;
    for(int i=0;i<64;i++){ p=C+rd*t; d=map(p); if(d<R*.004+t*.0012){ hit=true; break; } t+=d*.93; if(t>R*26.) break; }
    vec3 dark=vec3(.055,.008,.006), col=dark;
    if(hit){
      float e=R*.02; vec2 k=vec2(1,-1);
      vec3 n=normalize(k.xyy*map(p+k.xyy*e)+k.yyx*map(p+k.yyx*e)+k.yxy*map(p+k.yxy*e)+k.xxx*map(p+k.xxx*e));
      vec3 u=p/R; float big=ns(u*1.3), mid=ns(u*4.5), fine=ns(u*15.);
      // soft folds, so the wet highlights break up
      vec3 w=vec3(ns(u*3.1+7.),ns(u*3.1+19.),ns(u*3.1+31.))-.5, w2=vec3(ns(u*11.+3.),ns(u*11.+13.),ns(u*11.+23.))-.5;
      vec3 nb=normalize(n+w*.42+w2*.16);
      float nl=max(dot(nb,-rd),0.), fall=1./(1.+pow(t/(R*3.1),2.));
      vec3 base=mix(vec3(.86,.27,.19),vec3(1.,.62,.46),smoothstep(.25,.8,big*.65+mid*.35));
      // small vessels in the wall
      float ve=abs(ns(u*2.6+40.)-.5); base=mix(base,vec3(.66,.10,.10),smoothstep(.035,.0,ve)*.42);
      base*=.93+.14*fine;
      float deep=main1*smoothstep(R*.02,R*1.1,outside(p)); float ao=clamp(map(p+n*R*.5)/(R*.5),0.,1.);
      col=base*(.10+1.05*pow(nl,.8))*fall*(.45+.55*ao)*(1.-.93*deep);
      col+=vec3(.50,.10,.06)*pow(1.-nl,3.)*.35*fall*(1.-deep);                       // light bleeding through the edges
      col+=vec3(1.,.93,.84)*pow(nl,46.)*.8*fall*(1.-deep);                 // wet highlight
      col=mix(dark,col,exp(-t/(R*11.)));
    }
    col*=1.-.55*smoothstep(.45,1.02,r2); col=col*1.45/(col*.62+.70);
    o=vec4(col*smoothstep(1.0,.965,r2),1.);
  }`;
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of ['A', 'B', 'G', 'M', 'cx', 'cy', 'cz', 'C', 'R', 'F', 'main1']) U[n] = gl.getUniformLocation(p, n);
  const F = 1.12; // tan of half the view angle (about 96 degrees across)
  const fa = new Float32Array(N * 4), fb = new Float32Array(N * 4), fg = new Float32Array(N);

  /** Tube pieces near the camera: this artery, where it came from, and everything that opens off it. */
  function pieces(v, s, C, R) {
    const out = [], span = R * 15; let g = 0;
    const lay = (a, from, to, step) => { g++; const n = Math.max(1, Math.ceil((to - from) / step)); for (let i = 0; i < n; i++) { const s0 = from + (to - from) * i / n, s1 = from + (to - from) * (i + 1) / n, p0 = pos(a, s0), p1 = pos(a, s1); out.push({ p0, p1, r0: rad(a, s0), r1: rad(a, s1), g, d: Math.min(len(sub(p0, C)), len(sub(p1, C))) }); } };
    lay(v, Math.max(0, s - R * 5), Math.min(v.length, s + span), R * .95);
    if (v.parent && s < R * 7 + v.parent.r) { const a = v.parent; lay(a, Math.max(0, v.at - a.r * 4), Math.min(a.length, v.at + (v.side ? a.r * 4 : 0)), a.r * 1.1); for (const k of a.kids) if (k.v !== v && Math.abs(k.at - v.at) < a.r * 2.2) lay(k.v, 0, Math.min(k.v.length, k.v.r * 5 + a.r), k.v.r * 1.6); }
    for (const k of v.kids) if (k.at > s - R * 3 && k.at < s + span) lay(k.v, 0, Math.min(k.v.length, k.v.r * 7 + v.r), k.v.r * 1.5);
    if (v.organs && v.length - s < span) { // the last stretch breaks up into three small dark openings
      const e = pos(v, v.length), d = TREE.dir(v, v.length), a = V3.norm(V3.cross(d, Math.abs(d[1]) < .8 ? [0, 1, 0] : [1, 0, 0])), b = V3.cross(d, a), r = v.r * .34;
      for (let i = 0; i < 3; i++) { const t = i * 2.094 + 1, q = V3.norm(V3.add(V3.add(d, a, Math.cos(t) * .75), b, Math.sin(t) * .75)); g++; out.push({ p0: e, p1: V3.add(e, q, v.r * 5), r0: r, r1: r * .7, g, d: len(sub(e, C)) }); }
    }
    const keep = out.length > N ? out.sort((x, y) => x.d - y.d).slice(0, N).sort((x, y) => x.g - y.g) : out;
    return keep;
  }
  let scale = Math.min(2, devicePixelRatio || 1) * .8, slow = 0;
  const api = {
    F,
    render(v, s, cam) {
      const css = canvas.clientWidth || 300, want = Math.round(Math.min(640, css * scale)); if (canvas.width !== want) canvas.width = canvas.height = want;
      const R = cam.R, P = pieces(v, s, cam.C, R);
      P.forEach((q, i) => { fa.set([...q.p0, q.r0], i * 4); fb.set([...q.p1, q.r1], i * 4); fg[i] = q.g; });
      gl.viewport(0, 0, want, want); gl.uniform4fv(U.A, fa); gl.uniform4fv(U.B, fb); gl.uniform1fv(U.G, fg); gl.uniform1i(U.M, P.length);
      gl.uniform3fv(U.cx, cam.X); gl.uniform3fv(U.cy, cam.Y); gl.uniform3fv(U.cz, cam.Z); gl.uniform3fv(U.C, cam.C); gl.uniform1f(U.R, R); gl.uniform1f(U.F, F); gl.uniform1f(U.main1, cam.main);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    /** The farthest point down a branch that the scope can see from C: where its opening looks to be. */
    sight(v, s, C, R, k, far, from = k.r) {
      const P = pieces(v, s, C, R), room = (p) => { let m = -1; for (const q of P) { const d = sub(q.p1, q.p0), a = sub(p, q.p0), h = Math.max(0, Math.min(1, V3.dot(a, d) / V3.dot(d, d))); m = Math.max(m, q.r0 + (q.r1 - q.r0) * h - len(sub(a, [d[0] * h, d[1] * h, d[2] * h]))); } return m; };
      let best = pos(k, Math.min(k.length, from)); for (let t = from; t <= Math.min(far, k.length); t += k.r * .15) { const p = pos(k, t); let ok = true; for (let i = 1; i < 24 && ok; i++) ok = room(V3.mix(C, p, i / 24)) > k.r * .12; if (ok) best = p; else if (t > from + k.r * .3) break; }
      return best;
    },
    /** Drop the resolution on a phone that cannot keep up. */
    pace(ms) { slow = ms > 30 ? slow + 1 : Math.max(0, slow - .5); if (slow > 7 && scale > .55) { scale *= .78; slow = 0; } }
  };
  return api;
};
