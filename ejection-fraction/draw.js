// Everything on the canvas. Reads the game, never changes it.
window.View = function (cv, g) {
  const { nodes, edges, organs, pos, obAt, other, exits, bossOpen, bossS, BEAT } = ENGINE, TAU = Math.PI * 2, C = cv.getContext('2d', { alpha: false });
  const v = { x: 0, y: 0, z: 0.5, shake: 0, map: false, names: true, inset: { t: 110, b: 90 }, calm: matchMedia('(prefers-reduced-motion:reduce)').matches };
  let W = 1, H = 1, dpr = 1; const bits = [], pops = [], TINT = { heart: [120, 18, 60, 0.4], neck: [40, 60, 130, 0.3], brain: [70, 40, 160, 0.45], face: [130, 50, 110, 0.35], arm: [10, 120, 110, 0.3], chest: [90, 40, 60, 0.3], fore: [150, 80, 20, 0.36], gut: [130, 40, 20, 0.4], renal: [100, 30, 90, 0.34], pelvis: [120, 30, 90, 0.36], leg: [10, 60, 150, 0.42], trunk: [90, 20, 50, 0.25] }, tint = [90, 20, 50, 0.25];
  const BG = '#0a2a30', B0 = [-5400, -5100, 10800, 14700];
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  v.size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth || 1; H = cv.clientHeight || 1; cv.width = W * dpr; cv.height = H * dpr; };

  // ---- The body behind the vessels: painted once, small and soft.
  const back = (() => {
    const k = 0.1, c = canvas(B0[2] * k, B0[3] * k), x = c.getContext('2d'); x.fillStyle = BG; x.fillRect(0, 0, c.width, c.height); x.scale(k, k); x.translate(-B0[0], -B0[1]); x.lineCap = x.lineJoin = 'round';
    const L = (w, ...p) => { x.lineWidth = w; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); }, El = (a, b, r, s, f = 1) => { x.beginPath(); x.ellipse(a, b, r, s, 0, 0, TAU); f ? x.fill() : x.stroke(); };
    const flesh = (grow) => {
      El(0, -3250, 2050 + grow, 1620 + grow); El(0, -2500, 1500 + grow, 1150 + grow); L(1700 + 2 * grow, [0, -2000], [0, -900]);
      x.beginPath(); x.moveTo(-1500, -1250); x.quadraticCurveTo(0, -1700, 1500, -1250); x.bezierCurveTo(2100, 600, 1500, 2300, 1750, 3500); x.bezierCurveTo(1900, 4400, 2150, 5000, 1900, 5700); x.lineTo(0, 6150); x.lineTo(-1900, 5700); x.bezierCurveTo(-2150, 5000, -1900, 4400, -1750, 3500); x.bezierCurveTo(-1500, 2300, -2100, 600, -1500, -1250); x.fill(); x.lineWidth = 2 * grow; if (grow) x.stroke();
      for (const s of [-1, 1]) {
        L(1250 + 2 * grow, [s * 1250, -820], [s * 2800, -790]); L(1050 + 2 * grow, [s * 2700, -780], [s * 3900, -780]); El(s * 4180, -790, 560 + grow, 560 + grow);
        for (const [a, b, w] of [[5050, -950, 230], [5120, -740, 230], [5010, -530, 220], [4420, -1480, 260]]) L(w + 2 * grow, [s * 4300, b < -1000 ? -1000 : b], [s * a, b]);
        L(1500 + 2 * grow, [s * 1230, 5500], [s * 1560, 7100]); L(1200 + 2 * grow, [s * 1600, 7100], [s * 1850, 8600]); L(760 + 2 * grow, [s * 1880, 8800], [s * 2420, 9020]);
      }
    };
    x.fillStyle = x.strokeStyle = '#2f8a86'; flesh(45); x.fillStyle = x.strokeStyle = '#144a50'; flesh(0);
    const gr = x.createRadialGradient(100, 200, 100, 100, 300, 2600); gr.addColorStop(0, 'rgba(190,70,70,.42)'); gr.addColorStop(1, 'rgba(120,40,60,0)'); x.fillStyle = gr; x.fillRect(-3000, -2600, 6000, 6000);
    // Bones
    x.strokeStyle = x.fillStyle = 'rgba(150,205,190,.2)'; const bone = (w, a, b) => { L(w, a, b); for (const p of [a, b]) El(p[0], p[1], w * 0.72, w * 0.62); };
    for (let i = 0; i < 6; i++) { x.beginPath(); x.roundRect(-190, 4630 - i * 430 - 150, 380, 300, 90); x.fill(); L(80, [-330, 4630 - i * 430], [330, 4630 - i * 430]); }
    for (let i = 0; i < 12; i++) { const y = 2110 - i * 225; x.beginPath(); x.roundRect(-140, y - 80, 280, 160, 50); x.fill(); if (i > 1) for (const s of [-1, 1]) { x.lineWidth = 95; x.beginPath(); x.moveTo(s * 170, y); x.bezierCurveTo(s * 900, y - 260, s * (1500 - i * 25), y + 60, s * (i > 5 ? 420 : 1100), y + 560); x.stroke(); } }
    for (let i = 0; i < 7; i++) { x.beginPath(); x.roundRect(-110, -760 - i * 165, 220, 110, 40); x.fill(); }
    x.lineWidth = 110; El(0, -3350, 1780, 1330, 0); L(110, [-1300, -2350], [-900, -1900], [0, -1780], [900, -1900], [1300, -2350]);
    for (const s of [-1, 1]) {
      bone(120, [s * 250, -1130], [s * 1300, -1180]); bone(190, [s * 1480, -880], [s * 2760, -800]); bone(120, [s * 2980, -870], [s * 3950, -870]); bone(120, [s * 2960, -690], [s * 3950, -650]);
      for (let i = 0; i < 4; i++) L(85, [s * 4180, -960 + i * 120], [s * 4560, -1010 + i * 150]);
      x.lineWidth = 170; x.beginPath(); x.ellipse(s * 900, 4900, 620, 720, s * 0.5, 0, TAU); x.stroke(); El(s * 560, 5750, 260, 210, 0);
      bone(230, [s * 1600, 5560], [s * 1600, 7200]); El(s * 1610, 7400, 190, 170); bone(190, [s * 1680, 7650], [s * 1830, 8620]); bone(95, [s * 1960, 7700], [s * 2090, 8620]);
      for (let i = 0; i < 4; i++) L(80, [s * 2000, 8880 + i * 30], [s * 2560, 8860 + i * 75]);
    }
    const s = canvas(c.width, c.height), y = s.getContext('2d'); y.filter = 'blur(1.6px)'; y.drawImage(c, 0, 0); return s;
  })();

  // ---- Sprites
  const paint = (w, f) => { const c = canvas(w * 2, w * 2), x = c.getContext('2d'); x.scale(2, 2); x.translate(w / 2, w / 2); x.lineJoin = x.lineCap = 'round'; f(x); c.w = w; return c; };
  const SKIN = { auto: ['#ff9b6b', '#e2452b', '#7a1712', '#ffd9a0'], swing: ['#ffe39a', '#d99a2b', '#6e3f0e', '#fff3cf'], aim: ['#fffaf0', '#cfd9d4', '#5b7378', '#ffffff'], spin: ['#d9c2ff', '#8a62d6', '#3b2275', '#f1e6ff'], end: ['#ffd0d8', '#e5718d', '#7c2445', '#ffeef1'], fuse: ['#8d979b', '#3c4549', '#111618', '#ff7a3a'] };
  const barrel = (k) => paint(220, (x) => {
    const [hi, mid, lo, band] = SKIN[k], gr = x.createLinearGradient(0, -52, 0, 54); gr.addColorStop(0, mid); gr.addColorStop(0.22, hi); gr.addColorStop(0.5, mid); gr.addColorStop(1, lo);
    const sh = () => { x.beginPath(); x.moveTo(-52, -45); x.bezierCurveTo(-20, -52, 30, -42, 62, -40); x.lineTo(78, -53); x.quadraticCurveTo(90, -54, 90, -44); x.lineTo(90, 44); x.quadraticCurveTo(90, 54, 78, 53); x.lineTo(62, 40); x.bezierCurveTo(30, 42, -20, 52, -52, 45); x.bezierCurveTo(-88, 34, -88, -34, -52, -45); x.closePath(); };
    x.fillStyle = lo; x.beginPath(); x.arc(-84, 0, 13, 0, TAU); x.fill(); x.lineWidth = 9; x.strokeStyle = '#1c0a10'; sh(); x.stroke(); x.fillStyle = gr; sh(); x.fill();
    x.save(); sh(); x.clip(); for (const [a, w] of [[-46, 13], [6, 11], [66, 9]]) { const b = x.createLinearGradient(0, -52, 0, 54); b.addColorStop(0, band); b.addColorStop(0.55, mid); b.addColorStop(1, lo); x.fillStyle = lo; x.fillRect(a - 2, -60, w + 4, 120); x.fillStyle = b; x.fillRect(a, -60, w, 120); } x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(-16, -31, 30, 5, 0.03, 0, TAU); x.fill(); x.restore();
    x.fillStyle = '#1c0a10'; x.beginPath(); x.ellipse(88, 0, 9, 42, 0, 0, TAU); x.fill();
    x.fillStyle = k === 'fuse' ? '#ffb27a' : lo; x.strokeStyle = x.fillStyle; x.lineWidth = 7;
    if (k === 'auto') { for (const a of [22, 40]) { x.beginPath(); x.moveTo(a, -15); x.lineTo(a + 14, 0); x.lineTo(a, 15); x.stroke(); } }
    if (k === 'aim') { x.lineWidth = 5; x.beginPath(); x.arc(41, 0, 14, 0, TAU); x.moveTo(41, -21); x.lineTo(41, -8); x.moveTo(41, 21); x.lineTo(41, 8); x.moveTo(20, 0); x.lineTo(33, 0); x.moveTo(62, 0); x.lineTo(49, 0); x.stroke(); }
    if (k === 'spin') { x.beginPath(); x.arc(41, 0, 14, 0.6, 5.4); x.stroke(); x.beginPath(); x.moveTo(44, -19); x.lineTo(60, -14); x.lineTo(49, -2); x.fill(); }
    if (k === 'swing') { x.beginPath(); x.moveTo(34, -16); x.quadraticCurveTo(50, 0, 34, 16); x.stroke(); }
    if (k === 'end') { x.beginPath(); x.moveTo(40, 15); x.bezierCurveTo(16, -4, 28, -18, 40, -7); x.bezierCurveTo(52, -18, 64, -4, 40, 15); x.fill(); }
  });
  const ring = paint(180, (x) => { const gr = x.createLinearGradient(-60, -70, 60, 70); gr.addColorStop(0, '#6f8a8f'); gr.addColorStop(0.5, '#2c4147'); gr.addColorStop(1, '#101c20'); x.fillStyle = '#12060a'; x.beginPath(); x.arc(0, 0, 73, 0, TAU); x.fill(); x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 68, 0, TAU); x.fill(); x.fillStyle = '#17262b'; x.beginPath(); x.arc(0, 0, 50, 0, TAU); x.fill(); x.fillStyle = '#b9cdcf'; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(Math.cos(i * TAU / 8) * 59, Math.sin(i * TAU / 8) * 59, 4.5, 0, TAU); x.fill(); } });
  const barrels = Object.fromEntries(Object.keys(SKIN).map((k) => [k, barrel(k)]));
  const hero = (mood) => paint(100, (x) => {
    const gr = x.createRadialGradient(-10, -14, 4, 0, 0, 36); gr.addColorStop(0, '#ff8f7d'); gr.addColorStop(0.55, '#ee3b3b'); gr.addColorStop(1, '#a80f22'); x.fillStyle = '#3a040c'; x.beginPath(); x.arc(0, 0, 37, 0, TAU); x.fill(); x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 34, 0, TAU); x.fill();
    x.fillStyle = 'rgba(120,6,24,.35)'; x.beginPath(); x.ellipse(0, 6, 22, 18, 0, 0, TAU); x.fill();
    x.strokeStyle = '#f5c542'; x.lineWidth = 9; x.beginPath(); x.moveTo(-32, -13); x.quadraticCurveTo(0, -25, 32, -13); x.stroke();
    for (const s of [-1, 1]) { x.fillStyle = '#5b3a10'; x.beginPath(); x.arc(s * 11, -8, 12.5, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(s * 11, -8, 9.5, 0, TAU); x.fill(); x.fillStyle = '#1b0b12'; if (mood === 'ow') { x.strokeStyle = '#1b0b12'; x.lineWidth = 3; x.beginPath(); x.moveTo(s * 11 - 4, -12); x.lineTo(s * 11 + 4, -4); x.moveTo(s * 11 + 4, -12); x.lineTo(s * 11 - 4, -4); x.stroke(); } else { x.beginPath(); x.arc(s * 11 + 2, -8, 4.6, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(s * 11 + 3.6, -10, 1.7, 0, TAU); x.fill(); } }
    x.fillStyle = '#4b0713'; x.beginPath(); if (mood === 'fly') { x.ellipse(1, 14, 10, 9, 0, 0, TAU); x.fill(); x.fillStyle = '#ff8f8f'; x.beginPath(); x.ellipse(1, 19, 6, 3.5, 0, 0, TAU); x.fill(); } else if (mood === 'ow') { x.ellipse(0, 15, 8, 4, 0, 0, TAU); x.fill(); } else { x.moveTo(-10, 9); x.quadraticCurveTo(0, 24, 11, 9); x.closePath(); x.fill(); }
  });
  const heroes = { in: hero('in'), fly: hero('fly'), splat: hero('ow') };
  const blob = paint(200, (x) => { const gr = x.createRadialGradient(0, 0, 30, 0, 0, 95); gr.addColorStop(0, 'rgba(150,30,45,.10)'); gr.addColorStop(0.7, 'rgba(210,60,70,.22)'); gr.addColorStop(1, 'rgba(210,60,70,0)'); x.fillStyle = gr; x.fillRect(-100, -100, 200, 200); });
  const motes = Array.from({ length: 13 }, (_, i) => ({ x: (i * 0.377) % 1, y: (i * 0.619) % 1, d: 0.5 + (i % 5) * 0.28 }));

  // Organs, drawn in a 100 × 100 box. [shape, detail lines, fed colour]
  const P = (d) => new Path2D(d);
  const ORG = Object.fromEntries(Object.entries({
    heart: ['M2 42C-34 18-42-8-28-26C-16-38 0-30 4-20C10-34 30-36 38-20C46 0 28 26 2 42Z', 'M-8-28C-10-44 6-48 8-34M4-20C8 0 2 20-4 28M4-6C14 0 22 0 26 8', '#e0484f'],
    node: ['M-44 0A44 44 0 1 0 44 0A44 44 0 1 0-44 0Z', 'M-34 4H-14L-6-20L6 22L14 4H34', '#f2b93b'],
    lung: ['M-6-40C-2-10-6 20-10 38C-26 46-46 40-44 14C-42-10-26-38-6-40ZM6-40C2-10 6 20 10 38C26 46 46 40 44 14C42-10 26-38 6-40Z', 'M0-48V-26M0-26L-20-4M0-26L20-4M-20-4L-28 16M20-4L28 16', '#ef8f97'],
    rib: ['M-10-44H10V44H-10Z', 'M-10-30C-34-34-44-18-44-6M-10-10C-34-14-44 2-44 14M-10 10C-34 6-44 22-44 32M10-30C34-34 44-18 44-6M10-10C34-14 44 2 44 14M10 10C34 6 44 22 44 32', '#f0dcc0'],
    thyroid: ['M-6 10C-12 30-34 34-38 12C-42-12-30-38-20-36C-10-34-10-8-6-2H6C10-8 10-34 20-36C30-38 42-12 38 12C34 30 12 30 6 10Z', 'M0-44V-8M0 14V44', '#d9604f'],
    face: ['M-30-30C-20-48 26-48 32-24C34-8 30 0 32 10C28 30 16 44 2 44C-14 44-28 24-30 4C-38 0-36-14-30-12Z', 'M-14-6H-6M10-6H18M2-4L-2 12H6M-10 24C-2 30 8 30 14 24', '#e8a27c'],
    nose: ['M4-42C8-16 32 12 28 26C24 38 8 34 0 36C-10 40-26 34-22 20C-20 8-6-10-6-42Z', 'M-12 24C-8 18-2 22-2 28M10 28C14 20 20 22 20 26', '#e8a27c'],
    skull: ['M-38-8C-40-34-18-44 0-44C18-44 40-34 38-8C38 6 30 12 24 16V34H-24V16C-30 12-38 6-38-8Z', 'M-22-6A9 9 0 1 0-4-6A9 9 0 1 0-22-6M4-6A9 9 0 1 0 22-6A9 9 0 1 0 4-6M-10 34V24M0 34V24M10 34V24M0 6L-3 14H3Z', '#efe2c8'],
    eye: ['M-46 0C-24-30 24-30 46 0C24 30-24 30-46 0Z', 'M-17 0A17 17 0 1 0 17 0A17 17 0 1 0-17 0M-6 0A6 6 0 1 0 6 0A6 6 0 1 0-6 0', '#fff2ea'],
    brain: ['M-6-36C8-46 26-40 32-28C46-24 48-4 42 6C42 20 26 26 14 22C10 32-4 34-10 26C-26 32-42 22-40 8C-50-2-44-20-34-24C-30-38-16-42-6-36Z', 'M-34-10C-22-16-18-4-8-10M-24 12C-14 4-6 14 4 8M-12-30C-4-22-10-16 2-16M12-32C8-20 24-20 22-8M10 0C20-6 28 4 36-2M10 22L18 40', '#f0a3a0'],
    stem: ['M-26-40C-10-48 14-48 26-40C36-24 32-6 18 0C16 18 12 32 10 46H-10C-12 32-16 18-18 0C-32-6-36-24-26-40Z', 'M-28-30H28M-31-18H31M-24-6H24M0 4V42', '#f0b596'],
    muscle: ['M-46 4C-30-26 28-30 46-6C36 26-28 32-46 4Z', 'M-34 4C-16-12 14-16 34-6M-30 10C-12 0 14-2 32 2M-20 15C-6 9 12 8 24 9M-46 4L-54 8M46-6L54-10', '#d2454b'],
    bone: ['M-40-24C-36-40-20-36-20-24L16 12C30 8 42 18 34 28C36 40 20 44 14 32C2 34 6 20 8 18L-28-14C-38-10-48-14-40-24Z', 'M-16-10L4 10', '#f3e6cb'],
    hand: ['M-22 44L-26 8L-42-10C-46-20-34-24-28-14L-20-4L-22-34C-22-44-10-44-10-34L-7-10L-5-40C-4-50 7-50 7-40V-10L12-36C14-44 25-42 23-32L20-6L28-22C33-29 42-24 38-15L22 24L20 44Z', 'M-14 14C-4 20 8 18 14 8', '#eaa884'],
    foot: ['M-24-44H4C4-22 8-8 22 4C38 14 46 22 42 34C40 42 20 42 4 40C-14 40-32 42-34 28C-36 10-22-14-24-44Z', 'M22 34V26M30 34V27M37 32V26', '#eaa884'],
    stomach: ['M-14-46C-8-46-6-34-4-26C6-40 34-40 38-14C42 18 14 40-10 34C-22 32-28 36-30 44L-42 38C-40 20-26 14-14 16C4 18 8 6-2-4C-12-14-18-30-14-46Z', 'M18-24C26-14 24 4 12 14M8-22C14-12 14 0 6 8', '#e98b74'],
    spleen: ['M-26-34C4-50 42-24 38 10C36 36 12 44 4 30C0 20 10 14 2 6C-6-2-14 2-20-6C-30-16-38-26-26-34Z', 'M-14-28C8-34 28-14 28 10', '#a23a6a'],
    liver: ['M-46 6C-48-24-20-38 6-32C26-30 48-26 48-16C44 0 20 2 8 12C-4 26-22 40-36 32C-44 26-46 16-46 6Z', 'M8-32C6-16 10-4 6 12M-34-8C-28-20-16-24-8-24', '#a8402f'],
    gallbladder: ['M0-44C6-34 6-26 14-16C32 4 26 42 0 42C-26 42-30 6-14-14C-6-24-10-34-12-42Z', 'M-14 10C-14-2-6-8-4-14', '#6fae4b'],
    kidney: ['M-6-42C26-46 42-20 40 4C38 32 14 48-8 40C-24 32-18 16-8 8C0 2 0-6-8-12C-20-20-26-38-6-42Z', 'M-8 0H-40M-4-4L16-20M-4 0H22M-4 4L14 22', '#b0413f'],
    colon: ['M-34 44C-46 40-42 28-40 20C-46 12-44 2-40-4C-46-12-44-22-38-26C-38-40-22-44-14-38C-4-44 6-44 14-38C24-44 40-38 38-26C46-20 46-10 40-4C46 4 46 14 40 20C44 32 40 42 30 40C20 38 22 28 22 20C16 14 18 2 22-4C18-10 18-16 18-20H-18C-18-16-16-10-20-4C-14 4-16 14-20 20C-18 30-22 46-34 44Z', 'M-40-4H-32M-40 20H-32M40-4H32M40 20H32M-14-38V-32M14-38V-32', '#d98466'],
    appendix: ['M-44-40H30C44-20 40 6 20 14C10 18 6 24 8 32C12 46-2 50-8 42C-16 30-8 16-10 12C-30 12-46-8-44-40Z', 'M-30-26H14M-26-10H16', '#e0745c'],
    gut: ['M-38-34C-20-46 28-44 38-30C44-18 34-8 20-8C34-6 42 4 36 16C30 28 12 24 4 24C16 28 14 44 0 44C-20 44-40 36-36 20C-34 10-22 8-14 8C-32 8-42-2-38-14C-36-20-44-26-38-34Z', 'M-24-22H22M-20-4H16M-20 22H16', '#eb9a86'],
    rectum: ['M-20-44H20C22-24 34-14 32 6C30 24 12 28 10 44H-10C-12 28-30 24-32 6C-34-14-22-24-20-44Z', 'M-26-6C-10 0-4-4 0-8M28 8C12 14 6 10 2 6', '#d8705f'],
    uterus: ['M-14 44V16C-26 0-28-10-34-16C-44-20-50-14-52-6M14 44V16C26 0 28-10 34-16C44-20 50-14 52-6M-14 44H14V14C28 0 32-14 26-26C12-36-12-36-26-26C-32-14-28 0-14 14Z', 'M0-20L-10-10L0 10L10-10ZM0 10V36', '#ec7f97'],
    gonad: ['M-26 4A26 32 0 1 0 26 4A26 32 0 1 0-26 4Z', 'M20-22C34-34 24-48 10-44M-12 6A8 8 0 1 0 4 6A8 8 0 1 0-12 6', '#f0b8a0'],
  }).map(([k, [a, b, c]]) => [k, [P(a), P(b), c]]));
  // Each organ sits in the widest gap between the vessels at its cannon.
  for (const n of organs) { const A = n.e.map((e) => { const m = other(e, n); return Math.atan2(m.y - n.y, m.x - n.x); }).sort((a, b) => a - b); let b = 0, at = 0; A.forEach((a, i) => { const nx = i + 1 < A.length ? A[i + 1] : A[0] + TAU, d = nx - a; if (d > b) { b = d; at = a + d / 2; } }); n.ox = n.x + Math.cos(at) * 178; n.oy = n.y + Math.sin(at) * 178; n.glow = 0; }

  // ---- Effects
  v.puff = (x, y, a, k = 10) => { for (let i = 0; i < k; i++) { const q = a + (Math.random() - 0.5) * 1.1, s = 120 + Math.random() * 420; bits.push({ x, y, vx: Math.cos(q) * s, vy: Math.sin(q) * s, r: 14 + Math.random() * 22, t: 0, l: 0.35 + Math.random() * 0.35, c: i % 3 ? '255,226,205' : '255,150,90', grow: 60 }); } };
  v.burst = (x, y, c, k = 18, s0 = 500) => { for (let i = 0; i < k; i++) { const q = Math.random() * TAU, s = s0 * (0.3 + Math.random()); bits.push({ x, y, vx: Math.cos(q) * s, vy: Math.sin(q) * s, r: 5 + Math.random() * 11, t: 0, l: 0.4 + Math.random() * 0.5, c, grow: -8 }); } };
  v.pop = (x, y, text, c = '#fff') => pops.push({ x, y, text, c, t: 0 });
  v.kick = (k) => { if (!v.calm) v.shake = Math.max(v.shake, k); };

  // ---- Camera
  const cam = (dt) => {
    const av = [W, H - v.inset.t - v.inset.b]; let x0, x1, y0, y1, z;
    if (v.map) { x0 = -5000; x1 = 5000; y0 = -4750; y1 = 9300; z = Math.min(av[0] / (x1 - x0), av[1] / (y1 - y0)); }
    else if (g.state === 'ride') { const c = g.rail(g.rd.s), q = g.rail(g.rd.s + 170); x0 = x1 = c.x + q.dx * 210; y0 = y1 = c.y + q.dy * (W < 600 ? 260 : 170); z = W < 600 ? 0.62 : 0.74; }
    else {
      const n = g.state === 'fly' ? g.fl.from : g.cur, box = [n.x, n.x, n.y, n.y], cap = 640, k = g.kind(n);
      const list = g.state === 'fly' && g.fl.e ? [g.fl.e] : (k === 'aim' || k === 'spin') ? exits(n) : [g.onward(n)];
      for (const e of list) { if (!e) continue; const m = other(e, n), d = Math.min(1, cap / e.len), x = n.x + (m.x - n.x) * d, y = n.y + (m.y - n.y) * d; box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], y); box[3] = Math.max(box[3], y); }
      if (g.state === 'fly') { box[0] = Math.min(box[0], g.x); box[1] = Math.max(box[1], g.x); box[2] = Math.min(box[2], g.y); box[3] = Math.max(box[3], g.y); }
      [x0, x1, y0, y1] = box; const pad = W < 600 ? 300 : 420; z = Math.max(0.3, Math.min(0.82, av[0] / (x1 - x0 + pad), av[1] / (y1 - y0 + pad)));
      if (g.state === 'fly') { const f = 0.55; x0 = x1 = (x0 + x1) / 2 * (1 - f) + (g.x + g.fl.dx * 130) * f; y0 = y1 = (y0 + y1) / 2 * (1 - f) + (g.y + g.fl.dy * 130) * f; z *= 0.96; }
    }
    const k = 1 - Math.exp(-dt * (v.map ? 7 : g.state === 'fly' || g.state === 'ride' ? 7 : 5)); v.goal = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z }; if (v.snap) { v.snap = false; v.x = (x0 + x1) / 2; v.y = (y0 + y1) / 2; v.z = z; }
    v.x += ((x0 + x1) / 2 - v.x) * k; v.y += ((y0 + y1) / 2 - v.y) * k; v.z += (z - v.z) * k * 0.8;
  };
  const cx = () => W / 2, cy = () => v.inset.t + (H - v.inset.t - v.inset.b) / 2;
  v.toWorld = (sx, sy) => [(sx - cx()) / v.z + v.x, (sy - cy()) / v.z + v.y];
  const scr = (x, y) => [(x - v.x) * v.z + cx(), (y - v.y) * v.z + cy()];

  // ---- Vessels
  const FULL = ['#22060d', '#d14a56', '#590b1b', '#7d1626', 'rgba(255,190,175,.5)'], DIM = ['#0c2a30', '#5a3a48', '#1f2a35', '#27303a', 'rgba(255,190,175,.1)'];
  const tubes = (list, c, mult = 1) => {
    const pass = (col, w) => { C.strokeStyle = col; for (const r of [62, 76, 90, 112, 118]) { C.beginPath(); let any = 0; for (const e of list) if (e.r === r) { C.moveTo(e.a.x, e.a.y); C.lineTo(e.b.x, e.b.y); any = 1; } if (any) { C.lineWidth = w(r); C.stroke(); } } };
    const dots = (col, d) => { C.fillStyle = col; C.beginPath(); for (const e of list) { for (const n of [e.a, e.b]) if (n.mv) { const w = n.mv, r = n.r + d - 6; for (let k = -1; k <= 1; k += 0.5) { C.moveTo(n.x + n.px * w * k + r, n.y + n.py * w * k); C.arc(n.x + n.px * w * k, n.y + n.py * w * k, r, 0, TAU); } } if (e.ob) { const x = (e.a.x + e.b.x) / 2, y = (e.a.y + e.b.y) / 2, r = (e.ob === 'valve' ? 150 : e.ob === 'spasm' ? 92 : 128) + d; C.moveTo(x + r, y); C.arc(x, y, r, 0, TAU); } } C.fill(); };
    pass(c[0], (r) => 2 * r + 30); dots(c[0], 15); pass(c[1], (r) => 2 * r + 14); dots(c[1], 7); pass(c[2], (r) => 2 * r - 6); dots(c[2], -3); pass(c[3], (r) => 1.25 * r);
    C.strokeStyle = c[4]; C.lineWidth = 9; C.beginPath(); for (const e of list) { let nx = -e.uy, ny = e.ux; if (nx * -0.5 + ny * -0.8 < 0) { nx = -nx; ny = -ny; } const o = e.r + 1, t = Math.min(e.a.r + 50 + (e.a.mv || 0), e.len * 0.45), u = Math.min(e.b.r + 50 + (e.b.mv || 0), e.len * 0.45); C.moveTo(e.a.x + e.ux * t + nx * o, e.a.y + e.uy * t + ny * o); C.lineTo(e.b.x - e.ux * u + nx * o, e.b.y - e.uy * u + ny * o); } C.stroke();
  };
  const seen = (x0, y0, x1, y1, m = 260) => { const a = v.view; return Math.max(x0, x1) > a[0] - m && Math.min(x0, x1) < a[2] + m && Math.max(y0, y1) > a[1] - m && Math.min(y0, y1) < a[3] + m; };

  const chunk = (x, y, pl, a) => { C.save(); C.translate(x, y); C.rotate(a); for (const [r0, r1, c] of [[20, 19, pl ? '#7b4c0c' : '#1e0307'], [17, 15, pl ? '#f3c24d' : '#a51c3a']]) { C.fillStyle = c; C.beginPath(); for (let i = 0; i < 6; i++) { const q = i * TAU / 6; C.moveTo(Math.cos(q) * r0 + r1, Math.sin(q) * r0); C.arc(Math.cos(q) * r0, Math.sin(q) * r0, r1, 0, TAU); } C.arc(0, 0, r0, 0, TAU); C.fill(); } C.strokeStyle = pl ? '#fff1b8' : '#f0a0a8'; C.lineWidth = 3; C.beginPath(); C.moveTo(-22, -6); C.quadraticCurveTo(0, 10, 22, -8); C.stroke(); C.restore(); };
  // The clot with a face: guards the last organ, or chases you.
  const beast = (x, y, k, open, hp, hit) => {
    C.save(); C.translate(x, y); C.scale(k, k); const w = Math.sin(g.t * 5) * 3; for (const [d, c] of [[7, '#1a0206'], [0, hit ? '#ffb0a0' : '#7d1230']]) { C.fillStyle = c; C.beginPath(); for (let i = 0; i < 10; i++) { const q = i * TAU / 10 + g.t * 0.25, r = 50 + (i % 2 ? w : -w), s = 24 + (i % 3) * 5 + d; C.moveTo(Math.cos(q) * r + s, Math.sin(q) * r); C.arc(Math.cos(q) * r, Math.sin(q) * r, s, 0, TAU); } C.arc(0, 0, 52 + d, 0, TAU); C.fill(); }
    C.strokeStyle = 'rgba(255,200,190,.45)'; C.lineWidth = 4; C.beginPath(); for (let i = 0; i < 4; i++) { const q = i * 1.7 + 0.4; C.moveTo(Math.cos(q) * 66, Math.sin(q) * 66); C.quadraticCurveTo(10, -10 + i * 6, Math.cos(q + 2) * 66, Math.sin(q + 2) * 66); } C.stroke();
    for (const s of [-1, 1]) { C.fillStyle = '#fff3c9'; C.beginPath(); C.ellipse(s * 23, -20, 15, 14, 0, 0, TAU); C.fill(); C.fillStyle = '#1a0206'; C.beginPath(); C.arc(s * 20, -17, 6, 0, TAU); C.fill(); C.strokeStyle = '#1a0206'; C.lineWidth = 8; C.beginPath(); C.moveTo(s * 42, -44); C.lineTo(s * 8, -29); C.stroke(); }
    C.fillStyle = '#1a0206'; C.beginPath(); if (open) { C.ellipse(0, 26, 32, 26, 0, 0, TAU); C.fill(); C.fillStyle = '#ffd34d'; C.beginPath(); C.arc(0, 30, 13 + Math.sin(g.t * 14) * 2, 0, TAU); C.fill(); } else { C.roundRect(-34, 12, 68, 24, 8); C.fill(); }
    C.fillStyle = '#fff3e0'; for (let i = -2; i < 3; i++) { const t = open ? 5 + Math.abs(i) * 4 : 13; C.beginPath(); C.moveTo(i * 12 - 6, t); C.lineTo(i * 12 + 6, t); C.lineTo(i * 12, t + 12); C.fill(); }
    for (let i = 0; i < hp; i++) { C.fillStyle = '#1a0206'; C.beginPath(); C.arc((i - (hp - 1) / 2) * 26, -92, 11, 0, TAU); C.fill(); C.fillStyle = '#ff5a4a'; C.beginPath(); C.arc((i - (hp - 1) / 2) * 26, -92, 7, 0, TAU); C.fill(); } C.restore();
  };
  const obstacle = (e) => {
    const x = (e.a.x + e.b.x) / 2, y = (e.a.y + e.b.y) / 2, o = obAt(e, g.t); C.save(); C.translate(x, y); C.rotate(Math.atan2(e.uy, e.ux));
    if (o.off != null) {
      const pl = e.ob === 'plaque'; C.translate(0, o.off); C.rotate(g.t * 0.8); C.fillStyle = pl ? '#7b4c0c' : '#1e0307'; C.beginPath(); for (let i = 0; i < 7; i++) { const a = i * TAU / 7; C.moveTo(Math.cos(a) * 22 + 21, Math.sin(a) * 22); C.arc(Math.cos(a) * 22, Math.sin(a) * 22, 21, 0, TAU); } C.fill();
      C.fillStyle = pl ? '#f3c24d' : '#8c1530'; C.beginPath(); for (let i = 0; i < 7; i++) { const a = i * TAU / 7; C.moveTo(Math.cos(a) * 20 + 16, Math.sin(a) * 20); C.arc(Math.cos(a) * 20, Math.sin(a) * 20, 16, 0, TAU); } C.arc(0, 0, 20, 0, TAU); C.fill();
      C.strokeStyle = pl ? '#fff1b8' : '#f0a0a8'; C.lineWidth = 3; C.beginPath(); C.moveTo(-26, -8); C.quadraticCurveTo(0, 10, 28, -10); C.moveTo(-14, 24); C.quadraticCurveTo(4, 0, 12, -28); C.stroke();
    } else if (e.ob === 'spasm') {
      const gap = 6 + o.open * 62; for (const s of [-1, 1]) { C.fillStyle = '#3a0811'; C.beginPath(); C.ellipse(0, s * (gap + 46), 44, 50, 0, 0, TAU); C.fill(); C.fillStyle = o.shut ? '#ff6a5c' : '#e08a88'; C.beginPath(); C.ellipse(0, s * (gap + 48), 36, 44, 0, 0, TAU); C.fill(); C.strokeStyle = 'rgba(90,10,25,.55)'; C.lineWidth = 5; C.beginPath(); for (const q of [-16, 0, 16]) { C.moveTo(q, s * (gap + 14)); C.lineTo(q, s * (gap + 84)); } C.stroke(); }
    } else for (const s of [-1, 1]) { C.save(); C.translate(-50, s * 128); C.rotate(-s * (1.15 * (1 - o.open) + 0.02)); C.fillStyle = '#5b2a20'; C.beginPath(); C.moveTo(0, -s * 14); C.quadraticCurveTo(80, -s * 44, 146, -s * 4); C.quadraticCurveTo(80, s * 8, 0, s * 14); C.fill(); C.fillStyle = o.shut ? '#e9b49a' : '#ffe6cf'; C.beginPath(); C.moveTo(6, -s * 8); C.quadraticCurveTo(80, -s * 34, 136, -s * 4); C.quadraticCurveTo(80, s * 2, 6, s * 8); C.fill(); C.restore(); }
    C.restore();
  };
  const organ = (n, dt, full) => {
    n.glow += ((g.lit.has(n.id) ? 1 : 0) - n.glow) * Math.min(1, dt * 4); const [a, b, c] = ORG[n.ic] || ORG.heart, goal = g.path && g.run && g.run.orders[g.run.i] === n.id, p = 1 + (n.glow > 0.05 && !v.calm ? 0.05 * Math.max(0, Math.sin(g.t / BEAT * TAU)) : 0);
    C.save(); C.translate(n.ox, n.oy); C.scale(2.1 * p, 2.1 * p); C.lineJoin = C.lineCap = 'round'; if (!full) C.globalAlpha = 0.45;
    if (goal) { C.fillStyle = 'rgba(255,240,190,.28)'; C.beginPath(); C.arc(0, 0, 62 + Math.sin(g.t * 6) * 4, 0, TAU); C.fill(); }
    C.lineWidth = 9; C.strokeStyle = '#120a12'; C.stroke(a); C.fillStyle = '#7488a3'; C.fill(a); if (n.glow > 0.01) { const G = C.globalAlpha; C.globalAlpha = G * n.glow; C.fillStyle = c; C.fill(a); C.globalAlpha = G; }
    C.save(); C.clip(a); C.fillStyle = 'rgba(20,0,30,.2)'; C.beginPath(); C.ellipse(16, 26, 52, 40, -0.5, 0, TAU); C.fill(); C.fillStyle = 'rgba(255,255,255,.22)'; C.beginPath(); C.ellipse(-14, -28, 24, 9, -0.5, 0, TAU); C.fill(); C.restore();
    C.lineWidth = 3.4; C.strokeStyle = 'rgba(40,8,25,.7)'; C.stroke(b); C.restore();
  };
  const img = (c, x, y, a = 0, sx = 1, sy = sx) => { C.save(); C.translate(x, y); C.rotate(a); C.scale(sx, sy); C.drawImage(c, -c.w / 2, -c.w / 2, c.w, c.w); C.restore(); };
  const cannon = (n, full) => {
    const cur = g.cur === n && g.state === 'in' || g.cur === n && g.state === 'done', p = pos(n, g.t), from = g.state === 'fly' && g.fl.from === n; if (g.state === 'ride' && g.rd.L.indexOf(n) > 0 && n !== g.rd.L[g.rd.L.length - 1]) return;
    const k = cur || from ? g.kind(n) : n.e.length === 1 ? 'end' : g.run && n.trunk && g.trunkOnly(n) ? 'auto' : g.kind(n, n.up); let a;
    if (cur || from) a = g.ang; else if (k === 'aim') a = -Math.PI / 2 + Math.sin(g.t + n.ph) * 0.2; else if (k === 'spin') a = g.t * 2; else { const e = k === 'end' ? n.e[0] : g.onward(n, n.up) || n.e[0], m = other(e, n); a = Math.atan2(m.y - p[1], m.x - p[0]) + (k === 'swing' ? Math.sin(g.t * 2.5 + n.ph) * 0.9 : 0); }
    if (!full) { C.globalAlpha = 0.4; }
    img(ring, p[0], p[1]); let kx = 0, sq = 1;
    if (from) { const q = Math.max(0, 1 - g.fl.d / 260); kx = -34 * q; sq = 1 + 0.14 * q; }
    if (cur) { const q = Math.max(0, 1 - g.inT / 0.22); kx = -20 * q; sq = 1 - 0.1 * q; const pk = 104 + Math.sin(g.t * 5) * 4; if (g.state !== 'done') img(heroes.in, p[0] + Math.cos(a) * pk, p[1] + Math.sin(a) * pk, 0, 1); }
    img(barrels[n.fuse && k === 'swing' ? 'fuse' : k], p[0] + Math.cos(a) * kx, p[1] + Math.sin(a) * kx, a, 1 + (sq - 1) * -0.8, sq); C.globalAlpha = 1;
    if (cur && n.fuse && k === 'swing' && !(g.onward(n).boss && g.onward(n).boss.hp > 0)) { const l = Math.ceil(6 - g.inT / BEAT); C.font = '64px "Lilita One",sans-serif'; C.textAlign = 'center'; C.textBaseline = 'middle'; C.lineWidth = 12; C.strokeStyle = '#2a0508'; const X = p[0], Y = p[1] - 118; C.strokeText(Math.max(1, l), X, Y); C.fillStyle = l < 3 ? '#ff8a4a' : '#fff'; C.fillText(Math.max(1, l), X, Y); }
  };

  const split = (s) => { s = s.replace(/ arteries\b/, ' aa.').replace(/ artery\b/, ' a.'); if (s.length < 17) return [s]; const w = s.split(' '); let b = null, best = 1e9; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), c = w.slice(i).join(' '), d = Math.max(a.length, c.length); if (d < best) { best = d; b = [a, c]; } } return b; };
  // Name tags sit beside their vessel, in the clearest spot nearby, with a short pointer to it.
  const segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - ax - dx * t, py - ay - dy * t); };
  let spots = { key: '' };
  const layout = (n, fs) => {
    const Z = v.goal.z, S = (x, y) => [(x - v.goal.x) * Z + cx(), (y - v.goal.y) * Z + cy()], top = v.inset.t, bot = H - v.inset.b, out = [], walls = [], round = [];
    for (const e of edges) { const a = S(e.a.x, e.a.y), b = S(e.b.x, e.b.y); if (Math.max(a[0], b[0]) < -80 || Math.min(a[0], b[0]) > W + 80 || Math.max(a[1], b[1]) < 0 || Math.min(a[1], b[1]) > H) continue; walls.push([...a, ...b, e.r * Z + 7, e.group === n.group || n.e.includes(e) ? 34 : 5]); }
    for (const m of nodes.values()) { const p = S(m.x, m.y); if (p[0] < -90 || p[0] > W + 90 || p[1] < 0 || p[1] > H) continue; round.push([...p, (82 + (m.mv || 0) * 0.6) * Z + 4, 22]); if (m.n) round.push([...S(m.ox, m.oy), 112 * Z, 16]); }
    for (const e of exits(n)) {
      const m = other(e, n), T = split((n.up === e ? '♥ ' : '') + e.name), w = Math.max(...T.map((t) => C.measureText(t).width)) + 16, h = T.length * (fs + 2) + 9, ux = (m.x - n.x) / e.len, uy = (m.y - n.y) / e.len; let best = null, bc = 1e9;
      for (const f of [0.3, 0.38, 0.46, 0.54, 0.62, 0.72, 0.84]) for (const sd of [-1, 1]) for (const ex of [9, 26]) {
        const nx = -uy * sd, ny = ux * sd, d = f * Math.min(e.len, 900), b = S(n.x + ux * d + nx * e.r, n.y + uy * d + ny * e.r), o = ex + Math.abs(nx) * w / 2 + Math.abs(ny) * h / 2, x = b[0] + nx * o, y = b[1] + ny * o; let c = Math.abs(f - 0.46) * 30 + ex * 0.4;
        c += 9 * (Math.max(0, w / 2 + 6 - x) + Math.max(0, x + w / 2 + 6 - W) + Math.max(0, top + h / 2 - y) + Math.max(0, y + h / 2 - bot - 10));
        if (W >= 800 && x - w / 2 < 370 && y + h / 2 > H - 190) c += 160;
        for (const q of out) if (Math.abs(q.x - x) < (q.w + w) / 2 + 6 && Math.abs(q.y - y) < (q.h + h) / 2 + 6) c += 900;
        for (let i = -2; i < 3; i++) for (let k = -1; k < 2; k++) { const X = x + i * w / 4, Y = y + k * h / 2; for (const q of walls) if (segDist(X, Y, q[0], q[1], q[2], q[3]) < q[4]) c += q[5]; for (const q of round) if (Math.hypot(X - q[0], Y - q[1]) < q[2]) c += q[3]; }
        if (c < bc) { bc = c; best = { T, w, h, x, y, e, back: n.up === e, bx: n.x + ux * d + nx * (e.r - 14), by: n.y + uy * d + ny * (e.r - 14), dx: x - b[0], dy: y - b[1], wx: n.x + ux * d + nx * e.r, wy: n.y + uy * d + ny * e.r }; }
      }
      out.push(best);
    }
    return out;
  };
  const labels = () => {
    if (g.state !== 'in' || v.map || !v.names) return; const n = g.cur, k = g.kind(n); if (k !== 'aim' && k !== 'spin') return;
    const fs = W < 600 ? 14 : 16; C.font = `700 ${fs}px "Nunito Sans",sans-serif`; C.textAlign = 'center'; C.textBaseline = 'middle';
    const key = [n.id, W, H, Math.round(v.goal.z * 25), Math.round(v.inset.t), Math.round(v.inset.b / 40)].join(); if (key !== spots.key) spots = { key, list: layout(n, fs) };
    const lined = g.lined(); v.tags = [];
    for (const p of spots.list) {
      const on = p.e === lined, w0 = scr(p.wx, p.wy), q = scr(p.bx, p.by), x = Math.max(p.w / 2 + 5, Math.min(W - p.w / 2 - 5, w0[0] + p.dx)), y = Math.max(v.inset.t + p.h / 2 - 8, Math.min(H - 70 - p.h / 2, w0[1] + p.dy)); v.tags.push({ x, y, w: p.w, h: p.h, e: p.e });
      const bg = on ? '#ffd34d' : p.back ? '#0a2a30' : '#fff7ec'; C.strokeStyle = on ? '#ffd34d' : p.back ? '#a0d7cd' : '#fff7ec'; C.lineWidth = 3; C.beginPath(); C.moveTo(x, y); C.lineTo(...q); C.stroke(); C.fillStyle = C.strokeStyle; C.beginPath(); C.arc(...q, 4.5, 0, TAU); C.fill();
      C.fillStyle = bg; C.beginPath(); C.roundRect(x - p.w / 2, y - p.h / 2, p.w, p.h, 8); C.fill(); if (p.back && !on) { C.lineWidth = 1.5; C.stroke(); }
      C.fillStyle = p.back && !on ? '#d5efe8' : '#2a0b12'; p.T.forEach((t, i) => C.fillText(t, x, y + (i - (p.T.length - 1) / 2) * (fs + 2) + 1));
    }
  };

  let trail = [];
  v.draw = (dt) => {
    cam(dt); v.shake *= Math.exp(-dt * 9); const sh = v.shake, S = v.z * dpr, ox = (Math.random() - 0.5) * sh, oy = (Math.random() - 0.5) * sh;
    C.setTransform(1, 0, 0, 1, 0, 0); C.fillStyle = BG; C.fillRect(0, 0, cv.width, cv.height); C.setTransform(S, 0, 0, S, (cx() + ox) * dpr - v.x * S, (cy() + oy) * dpr - v.y * S); C.lineCap = C.lineJoin = 'round';
    const a = v.toWorld(0, 0), b = v.toWorld(W, H); v.view = [...a, ...b]; C.drawImage(back, B0[0], B0[1], B0[2], B0[3]);
    if (v.map) return drawMap();
    C.font = '90px "Lilita One",sans-serif'; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillStyle = 'rgba(190,235,220,.4)'; ['T12', 'L1', 'L2', 'L3', 'L4', 'L5'].forEach((t, i) => C.fillText(t, i > 2 || i === 0 ? 250 : 250, [2050, 2500, 3280, 3750, 4200, 4630][i]));
    { const T = TINT[(g.state === 'ride' ? g.rd.L[g.rd.L.length - 1] : g.cur).group]; for (let i = 0; i < 4; i++) tint[i] += (T[i] - tint[i]) * Math.min(1, dt * 1.6); C.fillStyle = `rgba(${tint[0] | 0},${tint[1] | 0},${tint[2] | 0},${tint[3]})`; C.fillRect(a[0] - 40, a[1] - 40, b[0] - a[0] + 80, b[1] - a[1] + 80); }
    const vis = edges.filter((e) => seen(e.a.x, e.a.y, e.b.x, e.b.y)), n0 = g.cur, grp = (g.state === 'fly' ? g.fl.from : n0).group, full = (e) => e.group === grp || (g.state === 'ride' && g.rd.seg.some((q) => q.e === e)) || e.a === n0 || e.b === n0 || (g.path && g.path.includes(e));
    const F = vis.filter(full), D = vis.filter((e) => !full(e)); tubes(D, DIM); const near = new Set(F.flatMap((e) => [e.a, e.b]));
    for (const e of D) for (const n of [e.a, e.b]) if (!near.has(n) && !n.dr) { n.dr = 1; if (n.n) organ(n, dt, 0); cannon(n, 0); } for (const e of D) e.a.dr = e.b.dr = 0;
    for (const n of near) if (n.n) organ(n, dt, 1); 
    // The aorta lies behind; branches cross over it and open into it only where they join.
    const T = F.filter((e) => e.group === 'trunk'), R = F.filter((e) => e.group !== 'trunk'); if (T.length) tubes(T, FULL); if (R.length) tubes(R, FULL);
    for (const e of R) for (const n of [e.a, e.b]) if (n.trunk) {
      const m = other(e, n), sg = (q, d, w, c, from = 0) => { const p = other(q, n), x = (p.x - n.x) / q.len, y = (p.y - n.y) / q.len; C.strokeStyle = c; C.lineWidth = w; C.beginPath(); C.moveTo(n.x + x * from, n.y + y * from); C.lineTo(n.x + x * d, n.y + y * d); C.stroke(); };
      C.lineCap = 'butt'; for (const q of n.e) if (q.group === 'trunk') sg(q, e.r + 60, 2 * q.r - 6, FULL[2]); C.fillStyle = FULL[2]; C.beginPath(); C.arc(n.x, n.y, n.r - 11, 0, TAU); C.fill(); C.lineCap = 'round';
      sg(e, n.r + 60, 2 * e.r - 6, FULL[2]); for (const q of n.e) sg(q, n.r + 70, 1.25 * q.r, FULL[3]);
    }
    // Blood drifts away from the heart, on the beat.
    C.fillStyle = 'rgba(235,80,85,.55)'; C.beginPath(); const fl = v.calm ? 0 : g.t * 150 + Math.sin(g.t / BEAT * TAU) * 14; for (const e of F) for (let k = 0; k < e.len; k += 170) { const s = (k + fl) % e.len, w = Math.sin(k * 1.7) * e.r * 0.55, x = e.a.x + e.ux * s - e.uy * w, y = e.a.y + e.uy * s + e.ux * w; C.moveTo(x + 13, y); C.ellipse(x, y, 13, 9, k, 0, TAU); } C.fill();
    for (const e of F) {
      const bob = Math.sin(g.t * 4) * 4; if (!(g.state === 'ride' && e.ride)) for (const o of e.o2) if (!o.got) { const x = e.a.x + e.ux * o.s, y = e.a.y + e.uy * o.s + bob; C.fillStyle = 'rgba(8,30,50,.5)'; C.beginPath(); C.arc(x, y, 21, 0, TAU); C.fill(); C.fillStyle = '#bdf0ff'; C.beginPath(); C.arc(x - 7, y, 12, 0, TAU); C.arc(x + 7, y, 12, 0, TAU); C.fill(); C.fillStyle = '#fff'; C.beginPath(); C.arc(x - 10, y - 4, 4, 0, TAU); C.fill(); }
      if (e.boss && e.boss.hp > 0) { const s = bossS(e), b = e.boss; b.hit = Math.max(0, (b.hit || 0) - dt); beast(e.a.x + e.ux * s, e.a.y + e.uy * s, 1.05 + b.hp * 0.07 + b.hit, bossOpen(b, g.t), b.hp, b.hit > 0); } else if (e.ob && !e.boss) obstacle(e);
      if (e.letter) { const s = e.len * 0.72, x = e.a.x + e.ux * s, y = e.a.y + e.uy * s; C.fillStyle = '#5b3303'; C.beginPath(); C.roundRect(x - 36, y - 36 + bob, 72, 72, 16); C.fill(); C.fillStyle = '#ffc933'; C.beginPath(); C.roundRect(x - 31, y - 32 + bob, 62, 62, 13); C.fill(); C.fillStyle = '#7a1416'; C.font = '54px "Lilita One",sans-serif'; C.fillText(e.letter, x, y + 3 + bob); }
    }
    // Aim line
    if (g.state === 'in') { const k = g.kind(n0); if (k === 'aim' || k === 'spin' || k === 'swing') { const l = g.lined(), p = pos(n0, g.t), q = l ? pos(other(l, n0), g.t) : null, A = l && k === 'aim' ? Math.atan2(q[1] - p[1], q[0] - p[0]) : g.ang; C.fillStyle = l ? '#ffe27a' : 'rgba(255,255,255,.45)'; C.beginPath(); for (let i = 0; i < 7; i++) { const d = 135 + i * 38 + (g.t * 60) % 38, x = p[0] + Math.cos(A) * d, y = p[1] + Math.sin(A) * d, r = 8 - i * 0.7; C.moveTo(x + r, y); C.arc(x, y, r, 0, TAU); } C.fill(); } }
    for (const n of near) if (n !== n0) cannon(n, 1); if (near.has(n0)) cannon(n0, 1);
    if (g.state === 'ride') for (const o of g.rd.items) if (!o.got && o.s > g.rd.s - 500 && o.s < g.rd.s + 1500) {
      const c = g.rail(o.s), x = c.x - c.dy * o.u, y = c.y + c.dx * o.u; if (o.o2) { C.fillStyle = '#bdf0ff'; C.beginPath(); C.arc(x - 7, y, 12, 0, TAU); C.arc(x + 7, y, 12, 0, TAU); C.fill(); C.fillStyle = '#fff'; C.beginPath(); C.arc(x - 10, y - 4, 4, 0, TAU); C.fill(); } else chunk(x, y, o.k === 'plaque', g.t * 1.2 + o.q);
    }
    if (g.ev && g.ev.k === 'chase') beast(g.ev.x, g.ev.y, 1.1, Math.sin(g.t * 9) > 0, 0, false);
    // Hero in flight, with a scarf of speed
    const hot = g.streak >= 6; if (hot) { const p = g.state === 'in' ? [g.x + Math.cos(g.ang) * 104, g.y + Math.sin(g.ang) * 104] : [g.x, g.y]; if (Math.random() < 0.6) bits.push({ x: p[0], y: p[1], vx: (Math.random() - 0.5) * 160, vy: -120 - Math.random() * 160, r: 12 + Math.random() * 12, t: 0, l: 0.35, c: Math.random() < 0.5 ? '255,190,60' : '255,110,40', grow: -20 }); }
    if (g.state !== 'in' && g.state !== 'done') {
      if (g.state === 'fly' || g.state === 'ride') { trail.push([g.x, g.y]); if (trail.length > 13) trail.shift(); }
      for (let i = 1; i < trail.length; i++) { C.strokeStyle = hot ? `rgba(255,${170 + i * 6},70,${i / trail.length * 0.85})` : `rgba(255,${120 + i * 9},90,${i / trail.length * 0.6})`; C.lineWidth = 6 + i * 3.2; C.beginPath(); C.moveTo(...trail[i - 1]); C.lineTo(...trail[i]); C.stroke(); }
      const ride = g.state === 'ride', A = ride ? g.ang : Math.atan2(g.fl.dy, g.fl.dx); if (ride) { img(barrels.auto, g.x - Math.cos(A) * 30, g.y - Math.sin(A) * 30, A, 0.5); if (Math.random() < 0.7) bits.push({ x: g.x - Math.cos(A) * 72, y: g.y - Math.sin(A) * 72, vx: -Math.cos(A) * 200, vy: -Math.sin(A) * 200, r: 14, t: 0, l: 0.3, c: '255,170,80', grow: 30 }); } C.save(); C.translate(g.x, g.y); C.rotate(A); if (g.state === 'fly') C.scale(1.24, 0.86); else if (ride) { if (g.rd.hurt && Math.sin(g.t * 50) > 0) C.globalAlpha = 0.4; } else if (g.state === 'splat') { const q = Math.min(1, g.spT * 8); C.scale(1 - 0.45 * q, 1 + 0.5 * q); } C.rotate(-A); C.drawImage(heroes[g.state === 'ride' ? (g.rd.hurt > 0.4 ? 'splat' : 'fly') : g.state === 'bounce' ? 'splat' : g.state], -50, -50, 100, 100); C.restore();
    } else trail = [];
    for (let i = bits.length; i--;) { const p = bits[i]; p.t += dt; if (p.t > p.l) { bits.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; C.fillStyle = `rgba(${p.c},${1 - p.t / p.l})`; C.beginPath(); C.arc(p.x, p.y, Math.max(1, p.r + p.grow * p.t), 0, TAU); C.fill(); }
    C.setTransform(dpr, 0, 0, dpr, 0, 0); C.textAlign = 'center'; C.textBaseline = 'middle';
    v.dark = (v.dark || 0) + ((g.ev && g.ev.k === 'dark' ? 1 : 0) - (v.dark || 0)) * Math.min(1, dt * 3);
    if (v.dark > 0.02) { const [x, y] = scr(g.x, g.y), R = Math.min(W, H) * 0.42, q = C.createRadialGradient(x, y, R * 0.35, x, y, R); q.addColorStop(0, 'rgba(3,6,14,0)'); q.addColorStop(1, `rgba(3,6,14,${0.95 * v.dark})`); C.fillStyle = q; C.fillRect(0, 0, W, H); }
    if (g.ev && g.ev.k === 'svt' && !v.calm) { const k = 0.16 + 0.14 * Math.sin(g.t / BEAT * TAU), q = C.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.7); q.addColorStop(0, 'rgba(255,40,60,0)'); q.addColorStop(1, `rgba(255,40,60,${k * 1.6})`); C.fillStyle = q; C.fillRect(0, 0, W, H); }
    if (v.names) { const ff = W < 600 ? 15 : 18; C.font = `${ff}px "Lilita One",sans-serif`; C.lineWidth = 5; C.strokeStyle = 'rgba(8,24,28,.85)'; for (const n of near) if (n.n) { const [x, y] = scr(n.ox, n.oy + (n.oy < n.y - 60 ? -122 : 128)); if (y > v.inset.t + 6 && y < H - v.inset.b + 10) { const w = C.measureText(n.n).width / 2 + 6, X = Math.max(w, Math.min(W - w, x)); if (Math.abs(X - x) > 70) continue; C.strokeText(n.n, X, y); C.fillStyle = g.lit.has(n.id) ? '#ffd9c9' : '#c9dcea'; C.fillText(n.n, X, y); } } }
    labels();
    for (let i = pops.length; i--;) { const p = pops[i]; p.t += dt; if (p.t > 1) { pops.splice(i, 1); continue; } const [x, y] = scr(p.x, p.y); C.globalAlpha = Math.min(1, 2 - p.t * 2); C.font = '24px "Lilita One",sans-serif'; C.lineWidth = 6; C.strokeStyle = '#2a0508'; C.strokeText(p.text, x, y - 40 - p.t * 46); C.fillStyle = p.c; C.fillText(p.text, x, y - 40 - p.t * 46); C.globalAlpha = 1; }
    if (!v.calm) for (const m of motes) { const s = m.d * 150, X = W + s * 2, Y = H + s * 2, x = (((m.x * X - v.x * v.z * m.d * 1.5 + g.t * 14 * m.d) % X) + X) % X - s, y = (((m.y * Y - v.y * v.z * m.d * 1.5) % Y) + Y) % Y - s; C.drawImage(blob, x - s / 2, y - s / 2, s, s); }
  };
  const drawMap = () => {
    const px = 1 / v.z, hot = new Set(g.path || []); C.lineCap = 'round';
    for (const [w, c] of [[5, '#2b0710'], [3, '#e2525c']]) { C.strokeStyle = c; for (const e of edges) { C.lineWidth = px * w * (0.55 + e.r / 130); C.beginPath(); C.moveTo(e.a.x, e.a.y); C.lineTo(e.b.x, e.b.y); C.stroke(); } }
    C.strokeStyle = '#ffe27a'; C.lineWidth = 3.4 * px; C.beginPath(); for (const e of hot) { C.moveTo(e.a.x, e.a.y); C.lineTo(e.b.x, e.b.y); } C.stroke();
    for (const n of organs) { C.fillStyle = '#0a2a30'; C.beginPath(); C.arc(n.x, n.y, 4.6 * px, 0, TAU); C.fill(); C.fillStyle = g.lit.has(n.id) ? '#ffd34d' : '#8fa9bd'; C.beginPath(); C.arc(n.x, n.y, 3.2 * px, 0, TAU); C.fill(); }
    const q = (g.t * 1.6) % 1; C.strokeStyle = `rgba(255,255,255,${1 - q})`; C.lineWidth = 2.5 * px; C.beginPath(); C.arc(g.x, g.y, (6 + q * 20) * px, 0, TAU); C.stroke(); C.fillStyle = '#fff'; C.beginPath(); C.arc(g.x, g.y, 7 * px, 0, TAU); C.fill(); C.fillStyle = '#ee3b3b'; C.beginPath(); C.arc(g.x, g.y, 5 * px, 0, TAU); C.fill();
    C.setTransform(dpr, 0, 0, dpr, 0, 0); C.font = '700 14px "Nunito Sans",sans-serif'; C.textBaseline = 'middle'; C.fillStyle = '#d5efe8'; const [xl, y] = scr(-2500, 1600), [xr] = scr(2500, 1600); C.textAlign = 'right'; C.fillText("Patient's right", Math.max(100, xl), y); C.textAlign = 'left'; C.fillText("Patient's left", Math.min(W - 95, xr), y);
  };
  v.size(); return v;
};
