// The Chapters page: a composition book. Every chapter is a page with its levels along a drawn path, and the pages turn under the finger. Art: art/compo.py
const el = (t, c, h = '') => { const e = document.createElement(t); if (c) e.className = c; e.innerHTML = h; return e; };
const AT = [ // where the five levels sit on each page, in % of the page; the jar is always at the bottom right
  [[27, 31], [73, 42], [30, 55], [71, 65], [29, 82]], [[30, 30], [72, 40], [27, 54], [70, 64], [31, 82]], [[26, 31], [70, 41], [31, 54], [73, 65], [28, 82]], [[31, 31], [73, 41], [28, 55], [69, 65], [30, 82]], [[28, 30], [71, 41], [30, 54], [72, 65], [27, 82]]];
const JAR = [75, 84.5];
// Pen doodles in the corner each page leaves free, with a word or two
const DOODLE = [
  ['<path d="M30 20l38 9-11 48q-2 7-9 5l-20-5q-7-2-5-9zM26 18l45 11M27 50q9-6 17 1t18 1M40 62l1 1M49 66l1 1"/><path d="M78 22q12 10 9 25M87 47l-6-5M87 47l4-7"/>', 'do not tip'],
  ['<path d="M8 40q0-13 11-13t11 13-11 13T8 40zM10 76q-1-12 10-13t12 11-10 13-12-11zM36 57q-1-12 10-12t11 12-11 12-10-12z"/><path d="M15 38v3M23 38v3M17 74v3M25 74v3M42 55v3M50 55v3M62 57h10M68 52l5 5-5 5"/><path d="M78 56q0-15 10-15t11 15-10 15-11-15zM85 52v4M93 52v4M84 61q5 5 9 0M82 44l-3-7M95 44l3-7"/>', '3 = 1'],
  ['<path d="M50 8v25M43 27l7 8 7-8"/><path d="M50 42q9 11 9 18a9 9 0 0 1-18 0q0-7 9-18z"/><path d="M34 80q16 9 33 0M22 78q5 15 28 15t29-15M12 74q3 10 8 15M88 74q-2 9-7 14"/>', 'aim!'],
  ['<path d="M28 62q0-37 20-37t21 37-20 22-21-22zM31 47l8 6 6-8 7 9 7-8 8 5"/><path d="M14 76q8 18 36 18t36-18M16 80l9 7M30 88l9-7M45 92l8-9M60 91l7-8M74 86l5-8"/><path d="M74 20h11l-11 13h11M90 6h7l-7 8h7"/>', 'shhh'],
  ['<path d="M8 52h84l-6 30q-1 5-6 5H20q-5 0-6-5z"/><path d="M18 51q-1-15 11-15t11 15M43 51q-1-20 13-20t13 20M26 44v2M33 44v2M52 42v3M61 42v3M53 48q4 3 7 0M73 50l12-13M74 38l11 11"/>', 'that\u2019s all']];
const route = P => { const p = [...P, JAR]; let d = `M${p[0]}`; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [x, y] = p[i], last = i === p.length - 1; d += last ? `C${a + 16} ${b + 7} ${x - 24} ${y + 8} ${x} ${y}` : `C${a + (x - a) * .1} ${b + (y - b) * .95} ${x - (x - a) * .15} ${b - 1} ${x} ${y}`; } return d; };
const upTo = (P, n) => { const d = route(P).split('C'); return d[0] + d.slice(1, n + 1).map(s => 'C' + s).join(''); };
const rest = (P, n) => { const d = route(P).split('C'); return n ? 'M' + [...P, JAR][n].join(' ') + d.slice(n + 1).map(s => 'C' + s).join('') : d.join('C'); }; // what is still only in pencil

// pages: [{ name, line, open, sum, c1, c2, dots: [button], jar: button, gone: how far the path is inked }]
export function chapPages(list) {
  return list.map((q, i) => {
    const s = el('div', 'sheet' + (q.open ? '' : ' shut')); s.style.setProperty('--c1', q.c1); s.style.setProperty('--c2', q.c2); s.style.setProperty('--i', i);
    s.append(el('h3', '', `<small>Chapter ${i + 1}</small><span>${q.name}</span>`)); if (q.line) s.append(el('p', '', q.line)); if (q.sum) s.append(el('div', 'sum', q.sum));
    s.insertAdjacentHTML('beforeend', `<svg class="goop" viewBox="0 0 200 150" aria-hidden="true"><path d="M200 22c-9 2-14 11-21 9-9-2-7-15-17-16-11 0-9 15-18 21-10 6-24-3-35 4-12 8-6 20-17 27-9 6-22-2-33 4-11 7-7 20-16 28-8 6-20 3-27 10-7 8-4 18-9 26-3 5-7 9-7 15H200zM62 44c5-1 9 3 8 8s-6 8-11 6-6-12 3-14zM22 88c3 0 6 3 5 6s-5 5-8 3-2-9 3-9zM118 12c3 0 5 3 4 6s-5 4-7 2-1-8 3-8z"/></svg><svg class="way" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${rest(AT[i], q.gone)}"/>${q.gone ? `<path class="ink" d="${upTo(AT[i], q.gone)}"/>` : ''}</svg><svg class="doodle" viewBox="0 0 100 100" aria-hidden="true">${DOODLE[i][0]}</svg><i class="scrawl">${DOODLE[i][1]}</i>`);
    q.dots.forEach((b, n) => { const d = el('div', 'dot'); d.style.left = AT[i][n][0] + '%'; d.style.top = AT[i][n][1] + '%'; d.append(b, el('span', '', q.names[n])); s.append(d); });
    const j = el('div', 'dot end'); j.style.left = JAR[0] + '%'; j.style.top = JAR[1] + '%'; j.append(q.jar); s.append(j, el('div', 'flag')); return s; // flag: the end of this chapter's tab that is stuck on the page
  });
}

const N = 15, rad = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// One leaf cut into upright strips that hang on each other, so it bends as it goes over. bend: how far the free edge is ahead of the spine
function leaf(face, W, H, back, bend = .55) {
  const root = el('div', 'curl'), S = []; root.style.cssText = `width:${W}px;height:${H}px`; let up = root; const w = W / N;
  for (let k = 0; k < N; k++) {
    const s = el('div', 'strip'); s.style.cssText = `left:${k ? w : 0}px;width:${w}px;height:${H}px`; const f = el('div', 'face'), b = el('div', 'face back ' + back), dark = el('i'), dim = el('i'); f.style.width = b.style.width = w + .7 + 'px';
    const c = face.cloneNode(true); c.removeAttribute('id'); c.hidden = false; c.setAttribute('aria-hidden', 'true'); c.style.cssText += `;position:absolute;inset:auto;top:0;left:${-k * w}px;width:${W}px;height:${H}px;visibility:visible`; f.append(c, dark); b.append(dim); s.append(f, b); up.append(s); S.push({ s, dark, dim }); up = s;
  }
  const phi = (p, k) => -180 * ss(p * (1 + bend) - (1 - (k + .5) / N) * bend);
  return { root, at(p) { let last = 0; S.forEach((q, k) => { const a = phi(p, k), t = Math.abs(a) * rad; q.s.style.transform = `rotateY(${a - last}deg)`; last = a; q.dark.style.opacity = .42 * Math.sin(Math.min(t, Math.PI / 2)) ** 1.5; q.dim.style.opacity = .34 * Math.sin(t) ** 1.2; }); }, edge(p) { let x = 0; for (let k = 0; k < N; k++) x += w * Math.cos(phi(p, k) * rad); return x; } };
}

export function chapBook(root, { pages, tabs, at = 0, cover, Sound, buzz, calm }) {
  const box = root.querySelector('.leaves'), side = root.querySelector('.tabs'), cb = root.querySelector('.cb'); box.querySelectorAll('.curl').forEach(e => e.remove()); cb.querySelectorAll(':scope>.curl').forEach(e => e.remove()); let now = at, busy = null, drag = null, run = 0;
  const shade = el('i', 'shade'); box.replaceChildren(...pages, shade); const B = tabs.map((t, i) => { const b = el('button', t.open ? '' : 'shut', `<b>${i + 1}</b>`); b.style.setProperty('--c1', t.c1); b.style.setProperty('--c2', t.c2); b.setAttribute('aria-label', `Chapter ${i + 1}, ${t.name}`); b.onclick = () => { Sound.unlock(); go(i); }; return b; }); side.replaceChildren(...B);
  const show = (...v) => pages.forEach((p, i) => { p.hidden = !v.includes(i); p.style.zIndex = i === v[0] ? 2 : 1; }), mark = () => B.forEach((b, i) => { b.classList.toggle('on', i === now); b.setAttribute('aria-current', i === now); });
  show(now); mark();
  // The page that moves is always the lower number: it goes over to the left (p 1) or comes back (p 0)
  function lift(to) { const a = Math.min(now, to), W = box.offsetWidth, H = box.offsetHeight, L = leaf(pages[a], W, H, 'plain'); box.append(L.root); show(Math.max(now, to)); return { L, a, to, W, fwd: to > now, p: to > now ? 0 : 1 }; }
  const put = (t, p) => { t.p = p; t.L.at(p); shade.style.opacity = .55 * (1 - p) ** .7 * (p > 0 ? 1 : 0); shade.style.width = Math.max(0, t.L.edge(p)) + 26 + 'px'; };
  const drop = t => { t.L.root.remove(); shade.style.opacity = 0; show(now); mark(); busy = null; };
  function ride(t, goal, ms) { const me = ++run, p0 = t.p, T = performance.now(); busy = t; return new Promise(r => { const f = () => { if (me !== run || !root.isConnected) return r(false); const q = clamp((performance.now() - T) / ms, 0, 1); put(t, p0 + (goal - p0) * (1 - (1 - q) ** 2.2 * (1 + q * .9))); if (q < 1 && !root.hidden) requestAnimationFrame(f); else { drop(t); r(true); } }; f(); }); }
  async function go(i) {
    if (busy || drag || i === now || i < 0 || i >= pages.length) return; if (calm) { now = i; show(now); mark(); return; }
    const n = Math.abs(i - now); while (now !== i) { const to = now + Math.sign(i - now), t = lift(to); now = to; mark(); put(t, t.p); Sound.page(t.fwd); buzz(5); if (!await ride(t, t.fwd ? 1 : 0, n > 1 ? 300 : 620)) return; }
  }
  // Turning with the finger: the free edge of the page stays under it
  const solve = (t, x) => { let a = 0, b = 1; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (t.L.edge(m) > x) a = m; else b = m; } return (a + b) / 2; };
  box.onpointerdown = e => { if (busy || drag || !e.isPrimary) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: 0, v: 0, lx: e.clientX, lt: e.timeStamp }; };
  box.onpointermove = e => {
    const d = drag; if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x; d.v = d.v * .6 + .4 * (e.clientX - d.lx) / Math.max(1, e.timeStamp - d.lt); d.lx = e.clientX; d.lt = e.timeStamp;
    if (!d.t) { if (Math.abs(dx) < 9) return; if (Math.abs(e.clientY - d.y) > Math.abs(dx) * 1.3) { drag = null; return; } const to = now + (dx < 0 ? 1 : -1); d.x0 = e.clientX; try { box.setPointerCapture(d.id); } catch { } d.moved = 1; if (to < 0 || to >= pages.length || calm) { d.t = 'end'; if (calm) { drag = null; go(to); } return; } d.t = lift(to); Sound.page(d.t.fwd); }
    if (d.t === 'end') { box.style.translate = clamp((e.clientX - d.x0) * .12, -12, 12) + 'px 0'; return; }
    const W = d.t.W, m = (e.clientX - d.x0) / (W * .85); put(d.t, solve(d.t, d.t.fwd ? W + clamp(m, -1, 0) * 2 * W : -W + clamp(m, 0, 1) * 2 * W));
  };
  box.onpointerup = box.onpointercancel = e => {
    const d = drag; if (!d || e.pointerId !== d.id) return; drag = null; if (d.moved) { stop = performance.now(); } if (!d.t) return; if (d.t === 'end') { box.animate([{ translate: box.style.translate }, { translate: '0 0' }], { duration: 260, easing: 'cubic-bezier(.3,1.6,.5,1)' }); box.style.translate = ''; return; }
    const t = d.t, away = t.fwd ? t.p : 1 - t.p, flick = t.fwd ? -d.v : d.v, yes = e.type === 'pointerup' && (flick > .25 || away > .42 && flick > -.15); if (yes) { now = t.to; mark(); buzz(5); } const goal = yes === t.fwd ? 1 : 0; ride(t, goal, 180 + 380 * Math.abs(goal - t.p));
  };
  let stop = -1e9; box.onclickcapture = null; box.addEventListener('click', e => { if (performance.now() - stop < 60) { e.stopPropagation(); e.preventDefault(); } }, true);
  if (cover && !calm) { // the book opens
    const W = cb.offsetWidth, H = cb.offsetHeight, L = leaf(root.querySelector('.front'), W, H, 'lining', .16); cb.append(L.root); L.at(0); busy = {}; const me = ++run; setTimeout(() => { if (me !== run) return; Sound.page(1, 1); const T = performance.now(), f = () => { const q = clamp((performance.now() - T) / 720, 0, 1); L.at(q * q * (3 - 2 * q)); if (q < 1 && !root.hidden && me === run) requestAnimationFrame(f); else { L.root.remove(); if (me === run) busy = null; } }; f(); }, 340);
  }
  return { go, get at() { return now; } };
}
