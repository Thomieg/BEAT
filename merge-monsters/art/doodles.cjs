// The pen doodles of the chapter book: node art/doodles.cjs writes art/doodle-1.svg to -7.svg. Every line below is redrawn with a shaky
// hand and changing pressure, lines behind a body are left out, and colored pencil goes inside (a bit sloppy, as one does in class).
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const E = (x, y, r, q = r) => `M${x - r} ${y}C${x - r} ${y - q * 1.33} ${x + r} ${y - q * 1.33} ${x + r} ${y}C${x + r} ${y + q * 1.33} ${x - r} ${y + q * 1.33} ${x - r} ${y}`.replace(/1\.33/g, '');
const ink = (d, w = 1.9) => ({ d, w }), body = (c, d) => ({ d, w: 2.2, solid: 1, c, twice: 1 }), dot = (x, y, r) => ({ dot: [x, y, r] }), clear = d => ({ d, w: 1.9, solid: 1 });
const eye = (x, y, r, dx = 0, dy = 0) => [clear(E(x, y, r)), dot(x + dx * r * .42, y + dy * r * .42, r * .46)], shut = (x, y, r) => [ink(`M${x - r} ${y}q${r} ${r * 1.1} ${r * 2} 0`)];
const at = (x, y, s, a, list) => ({ t: [x, y, s, a], list: list.flat(9) });
// the monsters, about 40 across, round (0, 0)
const PIP = (o = {}) => [body('#ff7d92', 'M1 -30C5 -20 21 -14 21 3C21 17 11 22 0 22C-12 22 -21 16 -21 2C-21 -13 -4 -18 1 -30Z'), eye(0, -1, 9.5, o.dx, o.dy), o.oh ? clear(E(0, 14, 3.2, 3.8)) : ink('M-6 13Q0 18 7 12'), ink('M-15 -3Q-14 -9 -10 -12', 1.4)];
const BOBO = (o = {}) => [ink('M-8 -17Q-10 -24 -13 -27'), ink('M8 -17Q10 -24 14 -27'), body('#ffa04f', E(-14, -30, 4.5)), body('#ffa04f', E(15, -30, 4.5)), body('#ffa04f', 'M0 -19C14 -19 21 -10 21 2C21 15 12 21 0 21C-13 21 -21 15 -21 2C-21 -10 -13 -19 0 -19Z'), eye(-7, -3, 6, o.dx, o.dy), eye(8, -3, 6, o.dx, o.dy), o.oh ? clear('M-5 12q5 -6 11 0q-1 6 -6 6t-5 -6z') : [ink('M-9 8Q0 18 10 8'), ink('M-3 12v4h3v-3M0 16h3v-4', 1.4)]];
const ZIZI = (o = {}) => [body('#ffcf3f', 'M-20 4C-20 -4 -19 -10 -22 -19Q-15 -17 -12 -13Q-11 -22 -8 -28Q-3 -22 0 -16Q4 -23 9 -28Q11 -20 12 -13Q17 -17 23 -19Q19 -10 20 4C20 16 11 21 0 21C-12 21 -20 16 -20 4Z'), o.dizzy ? [[-10, 0, 5.5], [1, -6, 6.5], [11, 1, 5.5]].map(([x, y, r]) => [clear(E(x, y, r)), ink(`M${x} ${y}q${r * .4} ${-r * .4} ${r * .45} ${r * .1}t${-r * .7} ${r * .35}t${-r * .1} ${-r}t${r * 1.2} ${r * .1}`, 1.2)]) : [eye(-10, 0, 5, o.dx, o.dy), eye(1, -6, 6, o.dx, o.dy), eye(11, 1, 5, o.dx, o.dy)], o.dizzy ? ink('M-8 13q3 -4 5 0t5 0t5 -1') : ink('M-8 11Q1 17 9 11')];
const SNORK = (o = {}) => [body('#8edb58', 'M-16 -17C-6 -13 7 -13 16 -17C22 -8 22 2 20 8C17 19 9 21 0 21C-10 21 -17 18 -20 8C-22 1 -21 -9 -16 -17Z'), body('#8edb58', E(-11, -20, 7.5)), body('#8edb58', E(11, -20, 7.5)), eye(-11, -20, 5, o.dx, o.dy), eye(11, -20, 5, o.dx, o.dy), o.flat ? ink('M-9 4h17') : ink('M-12 1Q0 13 13 1')];
const TUGG = (o = {}) => [body('#56cfe0', 'M-16 -14C-22 -18 -24 -26 -21 -32Q-15 -24 -7 -18Q0 -20 7 -18Q15 -24 21 -32C25 -25 22 -18 17 -14C22 -7 22 2 21 6C18 18 10 21 0 21C-10 21 -18 18 -21 6C-22 0 -21 -8 -16 -14Z'), eye(-7, -4, 5.6, o.dx, o.dy), eye(8, -4, 5.6, o.dx, o.dy), ink('M-10 9Q0 14 11 8'), ink('M-6 10.500l2 -5l2.500 5.500M4 10.800l2.500 -5l2 4.300', 1.4)];
const MUMBLE = () => [body('#9b98f5', E(-16, -17, 7)), body('#9b98f5', E(16, -17, 7)), body('#9b98f5', 'M0 -20C15 -20 23 -11 22 2C21 16 12 22 0 22C-13 22 -21 16 -22 2C-23 -11 -14 -20 0 -20Z'), shut(-8, -1, 4.5), shut(9, -1, 4.5), ink('M-3 9q3 3 7 0'), ink('M-16 7l3 -3M-13 9l3 -3M12 8l3 -3M15 9l3 -3', 1.1)];
const star = (x, y, r) => ink([0, 1, 2, 3, 4, 5, 6].map(i => { const a = i * 1.047 - 1.2, q = i % 2 ? .55 : 1; return i < 6 ? `M${x + Math.cos(a) * r * .55} ${y + Math.sin(a) * r * .55}L${x + Math.cos(a) * r * (1 + q * .5)} ${y + Math.sin(a) * r * (1 + q * .5)}` : ''; }).join(''), 1.8);
const S = [
  // 1: two of them pressed into a jar that is about to go over
  [at(92, 62, 1, .2, [ink('M-31 -40C-33 -50 33 -50 32 -40C31 -33 -30 -33 -31 -40Z', 2.2), ink('M-27 -36V-29C-40 -24 -42 -16 -42 -8V34C-42 45 -36 48 -26 48H27C37 48 42 45 42 34V-8C42 -17 40 -24 28 -29V-36', 2.3), ink('M33 -12q3 4 2 20M35 16v5', 1.5)]),
    at(81, 82, .88, .12, BOBO({ oh: 1, dx: .9, dy: .3 })), at(112, 66, .86, .45, PIP({ dx: 1, dy: .7, oh: 1 })), ink('M22 116C60 112 110 118 164 113', 2.1), ink('M30 121l8 -6M46 121l8 -6M128 122l8 -6M146 120l8 -6', 1.2), ink('M146 30q12 10 13 26M152 23q16 13 17 32', 1.7), ink('M31 100q-7 -8 -7 -18M39 102q-5 -6 -6 -13', 1.7)],
  // 2: Pip off the paddle, up and into the cup
  [ink('M20 103L62 112', 4.6), ink('M30 105v11M52 110v8', 1.6), star(45, 98, 9), { d: 'M14 20C30 34 40 62 43 86', w: 1.8, dash: 1 }, { d: 'M49 86C56 48 72 22 92 22', w: 1.8, dash: 1 }, at(108, 31, .72, .5, PIP({ dx: .8, dy: 1 })), ink('M80 10q5 -5 10 -6M76 18q3 -3 6 -4', 1.5),
    clear('M116 76C118 68 158 66 160 74C159 83 118 84 116 76Z'), ink('M116 77L122 113C128 119 150 118 154 111L160 75', 2.2), ink('M120 92C130 98 148 97 157 90M122 102C132 108 146 107 156 100', 1.5), { d: 'M128 42C136 48 139 56 139 66', w: 1.8, dash: 1 }, ink('M133 62l6 8l5 -8', 1.8)],
  // 3: three of a kind hug, and there is the big one
  [at(27, 44, .6, -.1, SNORK({ dx: .6, dy: .4 })), at(25, 90, .6, .08, SNORK({ dx: .7, dy: -.2 })), at(60, 67, .6, .05, SNORK({ dx: .8 })), ink('M81 68C86 64 92 72 101 67M95 60l8 7l-7 8', 2.3), at(138, 72, 1.12, .04, TUGG({ dx: -.7, dy: .1 })), ink('M138 22v-9M114 30l-6 -7M162 30l6 -7', 1.8), ink('M112 103q26 6 52 -1M14 108q12 3 24 0M49 84q11 3 23 0', 1.3)],
  // 4: head first at the target
  [at(94, 36, .92, 3.3, PIP({ dx: 0, dy: -.9, oh: 1 })), ink('M74 4v12M86 -2v8M108 0v10M118 8v12', 1.7), { d: 'M92 72V90', w: 1.8, dash: 1 }, ink(E(92, 99, 44, 14), 2.1), ink(E(92, 99, 28, 8.5), 1.8), { d: E(92, 99, 12, 3.6), w: 1.7, c: '#ff8f8f', solid: 1 }, ink('M136 72q7 -2 9 -9M143 78q9 -2 13 -10M46 72q-7 -2 -9 -9M39 78q-9 -2 -13 -10', 1.6)],
  // 5: the cook, with the bell and the order
  [at(70, 74, 1.1, -.04, TUGG({ dx: .8, dy: .3 })), clear('M50 42C36 38 38 20 53 23C56 9 82 8 86 21C101 18 104 36 91 41L89 53C78 57 62 57 52 54Z'), ink('M52 46C64 50 78 49 90 45M64 28q-1 7 1 11M77 27q1 7 0 11', 1.5),
    clear('M118 24L154 30L146 90l-6 -6l-6 4l-5 -6l-6 4l-6 -6l-6 3Z'), ink('M124 39a3.500 3.500 0 1 0 .1 0M134 43l13 2M122 53a3.500 3.500 0 1 0 .1 0M132 57l12 2M120 67a3.500 3.500 0 1 0 .1 0M130 71l10 1.500', 1.5), ink('M121 41l3 4l7 -10M119 55l3 4l7 -10', 2.3), ink('M96 82Q103 84 109 78', 2.1), ink('M12 106C12 90 38 90 38 106ZM8 107H42M25 93v-4M21 88h8', 2), ink('M13 84l-5 -5M25 80v-7M37 84l5 -5', 1.6)],
  // 6: an egg in its nest, and nobody dares to breathe
  [at(50, 74, 1.05, -.05, MUMBLE()), ink('M76 37h9l-9 10h10M90 21h11l-11 12h12M108 4h13l-13 14h14', 2), { d: 'M128 46C140 46 149 66 148 82C147 96 139 101 128 101C116 101 108 95 108 82C108 66 117 46 128 46Z', w: 2.2, solid: 1, c: '#ffd98a', twice: 1 }, ink('M128 48l-4 9l7 5l-5 8', 1.7), ink('M118 70q-2 6 -1 10M139 84l1 .5M134 90l1 .5M120 89l1 .5', 1.8),
    clear('M98 90Q112 97 128 96T159 89Q157 112 129 113Q100 112 98 90Z'), ink('M101 97q20 9 54 -1M103 103q24 8 49 -2M108 108q20 5 38 0M104 93l16 15M119 97l14 14M135 97l-14 14M152 93l-17 17M97 92l-6 -4M160 90l7 -5M157 96l8 1M100 100l-8 2', 1.4), ink('M24 101q26 7 52 -1', 1.3)],
  // 7: Zizi thought about it too long
  [at(68, 78, 1.14, -.1, ZIZI({ dizzy: 1 })), ink('M64 38C50 36 50 22 66 20C86 18 92 38 72 42C46 46 34 24 54 12C76 0 108 12 104 34', 1.9), ink('M122 42C120 28 142 24 145 38C147 50 133 50 133 64', 3), dot(133.5, 75, 2.6), ink('M151 72C151 64 163 63 163 71C163 78 156 78 156 86', 2.2), dot(156.5, 93, 1.8), ink('M22 48C21 41 31 39 32 46C33 52 27 53 27 59', 2), dot(27.5, 65, 1.700), ink('M36 104q32 8 68 -1M98 62q6 4 5 11M33 74q-5 6 -3 13', 1.5)],
];
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const out = await p.evaluate(S => {
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, NS = 'http://www.w3.org/2000/svg', svg = document.body.appendChild(document.createElementNS(NS, 'svg')), f = n => Math.round(n * 10);
    const mk = d => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); svg.append(e); return e; };
    return S.map((scene, n) => {
      const marks = [], fills = []; // marks: runs of points
      const add = (o, [tx, ty, s, a]) => {
        const c = Math.cos(a), q = Math.sin(a), T = (x, y) => [tx + s * (x * c - y * q), ty + s * (x * q + y * c)];
        if (o.dot) { const [x, y, r] = o.dot, pts = []; for (let i = 0; i <= 30; i++) { const u = i * .5, k = r * .5 * (1 - i / 34); pts.push([...T(x + Math.cos(u) * k, y + Math.sin(u) * k), r * s * .95]); } marks.push({ pts, blob: 1 }); return; }
        for (const sub of o.d.match(/M[^M]*/g)) {
          const e = mk(sub), L = e.getTotalLength(), N = Math.max(4, Math.round(L * s / 2.4)), w = o.w * (s < .8 ? .86 : 1);
          if (o.solid) { const inside = ([x, y]) => { const dx = (x - tx) / s, dy = (y - ty) / s; return e.isPointInFill(new DOMPoint(dx * c + dy * q, -dx * q + dy * c)); };
            for (const m of [...marks]) { const runs = []; let run = []; for (const pt of m.pts) if (inside(pt)) { if (run.length > 1) runs.push(run); run = []; } else run.push(pt); if (run.length > 1) runs.push(run); marks.splice(marks.indexOf(m), 1, ...runs.map(pts => ({ ...m, pts }))); }
            const poly = []; for (let i = 0; i < 40; i++) { const P = e.getPointAtLength(L * i / 40); poly.push(T(P.x, P.y)); } fills.push({ poly, c: o.c }); }
          for (let k = 0; k < (o.twice ? 2 : 1); k++) {
            const from = k ? L * rnd() * .5 : 0, len = k ? L * (.3 + rnd() * .2) : L, M = Math.max(3, Math.round(N * len / L)), ph = [rnd() * 9, rnd() * 9, rnd() * 9], amp = k ? .9 : .5, pts = [];
            for (let i = 0; i <= M; i++) { const u = i / M, P = e.getPointAtLength((from + len * u) % (L + .001)), [x, y] = T(P.x, P.y), z = i * .42; const press = .8 + .3 * Math.sin(z * .55 + ph[2]) * .8, tip = Math.min(1, .45 + u * 7, .35 + (1 - u) * 6);
              pts.push([x + amp * (Math.sin(z + ph[0]) * .6 + Math.sin(z * 2.3 + ph[1]) * .25), y + amp * (Math.sin(z * .9 + ph[1]) * .6 + Math.sin(z * 2.1 + ph[2]) * .25), w * press * tip * (k ? .7 : 1)]); }
            if (o.dash) { for (let i = 0; i < pts.length; i += 5) { const r = pts.slice(i, i + 4); if (r.length > 2) marks.push({ pts: r.map(q => [q[0], q[1], w]) }); } } else marks.push({ pts });
          } e.remove();
        }
      };
      for (const g of scene.flat(9)) g.list ? g.list.forEach(o => add(o, g.t)) : add(g, [0, 0, 1, 0]);
      let ink = ''; for (const { pts } of marks) { const A = [], B = []; pts.forEach(([x, y, w], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / h * w / 2, ny = (b[0] - a[0]) / h * w / 2; A.push([x + nx, y + ny]); B.push([x - nx, y - ny]); });
        let px, py; [...A, ...B.reverse()].forEach(([x, y], i) => { x = f(x); y = f(y); ink += i ? `${i === 1 ? 'l' : ' '}${x - px} ${y - py}` : `M${x} ${y}`; px = x; py = y; }); ink += 'z'; }
      // colored pencil: a tight zigzag inside each body; what a later shape covers stays bare
      const P = fs => fs.map(({ poly }) => 'M' + poly.map(([x, y]) => f(x) + ' ' + f(y)).join('L') + 'z').join(''); let defs = '', col = '';
      fills.forEach((F, i) => { if (!F.c) return; const xs = F.poly.map(q => q[0]), ys = F.poly.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), h = y1 - y0; let z = ''; for (let x = x0 - h * .5, k = 0; x < x1 + 3; x += 1.9 + rnd() * .9, k++) { const up = k % 2, j = () => (rnd() - .5) * 2.5; z += (k ? 'L' : 'M') + f(x + (up ? h * .5 : 0) + j()) + ' ' + f((up ? y0 : y1) + j()); }
        const later = fills.slice(i + 1).filter(({ poly }) => { const X = poly.map(q => q[0]), Y = poly.map(q => q[1]); return Math.max(...X) > x0 - 2 && Math.min(...X) < x1 + 2 && Math.max(...Y) > y0 - 2 && Math.min(...Y) < y1 + 2; }); defs += `<mask id="m${i}" maskUnits="userSpaceOnUse" x="-50" y="-100" width="1850" height="1400"><path fill="#fff" stroke="#fff" stroke-width="6" transform="translate(8 6)" d="${P([F])}"/>${later.length ? `<path fill="#000" d="${P(later)}"/>` : ''}</mask>`; col += `<path mask="url(#m${i})" stroke="${F.c}" d="${z}"/>`; });
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -50 1750 1250">${defs ? `<defs>${defs}</defs>` : ''}<g fill="none" stroke-width="27" stroke-linejoin="round" opacity=".8">${col}</g><path fill="#234f96" d="${ink}"/></svg>`;
    });
  }, S);
  out.forEach((s, i) => fs.writeFileSync(path.join(__dirname, `doodle-${i + 1}.svg`), s)); console.log(out.map(s => s.length).join(' '));
  if (process.argv[2]) { await p.setViewportSize({ width: 1500, height: 640 }); await p.setContent(`<body style="margin:0;background:#fdf6e6;display:grid;grid-template-columns:repeat(4,1fr)">${out.map(s => `<div style="height:310px">${s.replace('<svg', '<svg width="370"').replace(/"m(\d)|#m(\d)/g, (m, a, c) => a ? `"m${a}_${s.length}` : `#m${c}_${s.length}`)}</div>`).join('')}`); await p.screenshot({ path: process.argv[2] }); }
  await b.close();
})();
