// The Chapters page: a composition book. Every chapter is a page with its levels along a drawn path, and a swipe or a tab turns to another. Art: art/compo.py
const el = (t, c, h = '') => { const e = document.createElement(t); if (c) e.className = c; e.innerHTML = h; return e; };
// Every page is laid out its own way (Tyler). In % of the page: at: the five levels, jar: where the path ends, pen: middle of the doodle and its tilt, say: middle of what is written by it, spill: a stain in a corner (br, bl, tr) or a splat [x, y, width, turn]
const PAGE = [
  { at: [[27, 25], [73, 38], [30, 50], [72, 61], [28, 78]], jar: [75, 83], pen: [68, 20.5, 2], say: [43, 15.5], spill: 'br' },
  { at: [[73, 21], [29, 38], [71, 48], [30, 61], [72, 75]], jar: [28, 84], pen: [30, 22, -4], say: [50, 17], spill: 'bl' },
  { at: [[28, 20], [73, 24], [71, 45], [27, 62], [73, 67]], jar: [31, 85], pen: [28, 42, -3], say: [37, 33], spill: 'br' },
  { at: [[72, 20], [28, 26], [70, 41], [29, 50], [70, 62]], jar: [75, 85], pen: [30, 71, 3], say: [27, 81.5], spill: 'bl' },
  { at: [[28, 21], [72, 26], [28, 42], [29, 64], [72, 68]], jar: [33, 86], pen: [71, 46, 3], say: [67, 57], spill: [74, 90, 48, 20] },
  { at: [[28, 86], [72, 82], [30, 66], [67, 59], [28, 45]], jar: [72, 35], pen: [31, 24, -3], say: [66, 19], spill: 'tr' },
  { at: [[28, 21], [75, 21], [74, 44], [73, 64], [72, 84]], jar: [28, 82], pen: [28, 52, -4], say: [45, 38], spill: [27, 53, 66, 0] }];
// What is written next to each page's pen doodle (the drawings are made by art/doodles.cjs)
const SAYS = ['do not tip!', 'boing!', '3 = 1', 'aim!', 'order up!', 'shhh', 'hmm...'];
const route = ({ at, jar }) => { // swings from one to the next; straight up or down it bows out to the middle of the page
  const p = [...at, jar], r = v => +v.toFixed(1); let d = `M${p[0]}`; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [x, y] = p[i], X = x - a, Y = y - b, k = Math.sign(X), end = i === p.length - 1 && y > 70; d += 'C' + (Math.abs(X) < 20 ? [a + (a > 50 ? -29 : 22), b + Y * .2, x + (a > 50 ? -29 : 22), y - Y * .2] : end && Y < 12 ? [a + 16 * k, b + 7, x - 24 * k, y + 8] : [a + X * .1, b + Y * .95, x - X * .15, b - 1]).map(r).join(' ') + ` ${x} ${y}`; } return d; };
const upTo = (P, n) => { const d = route(P).split('C'); return d[0] + d.slice(1, n + 1).map(s => 'C' + s).join(''); };
const rest = (P, n) => { const d = route(P).split('C'); return n ? 'M' + [...P.at, P.jar][n].join(' ') + d.slice(n + 1).map(s => 'C' + s).join('') : d.join('C'); }; // what is still only in pencil
const SPILL = '<svg class="goop" viewBox="0 0 200 150" aria-hidden="true"><path d="M200 22c-9 2-14 11-21 9-9-2-7-15-17-16-11 0-9 15-18 21-10 6-24-3-35 4-12 8-6 20-17 27-9 6-22-2-33 4-11 7-7 20-16 28-8 6-20 3-27 10-7 8-4 18-9 26-3 5-7 9-7 15H200zM62 44c5-1 9 3 8 8s-6 8-11 6-6-12 3-14zM22 88c3 0 6 3 5 6s-5 5-8 3-2-9 3-9zM118 12c3 0 5 3 4 6s-5 4-7 2-1-8 3-8z"/></svg>';
const SPLAT = (() => { // a drop that fell flat: a lopsided middle with short fat arms, each with a round end, and a few drops that flew off
  const P = [[8, 82, 13], [47, 74, 10], [83, 92, 11], [128, 76, 14], [171, 86, 10], [205, 72, 12], [243, 90, 12], [279, 73, 9], [318, 84, 13]].flatMap(([a, r, w], i) => [[a - w * 1.25, 60 + i % 3 * 3], [a - w * .62, r - 9], [a, r], [a + w * .62, r - 9], [a + w * 1.25, 59 + i % 2 * 4]]).map(([a, r]) => [100 + r * Math.cos(a / 57.3), 100 + r * .92 * Math.sin(a / 57.3)]), n = P.length; let d = `M${P[0].map(v => v.toFixed(1))}`;
  for (let i = 0; i < n; i++) { const [o, a, b, c] = [-1, 0, 1, 2].map(k => P[(i + k + n) % n]); d += 'C' + [a[0] + (b[0] - o[0]) / 6, a[1] + (b[1] - o[1]) / 6, b[0] - (c[0] - a[0]) / 6, b[1] - (c[1] - a[1]) / 6, b[0], b[1]].map(v => v.toFixed(1)).join(' '); }
  return `<svg class="goop splat" viewBox="0 0 200 200" aria-hidden="true"><path d="${d}z"/><circle cx="184" cy="158" r="5"/><circle cx="21" cy="34" r="6"/><circle cx="10" cy="50" r="3"/><circle cx="150" cy="8" r="4"/></svg>`; })();

// pages: [{ name, line, open, sum, c1, c2, dots: [button], jar: button, gone: how far the path is inked }]
export function chapPages(list) {
  return list.map((q, i) => {
    const s = el('div', 'sheet'); s.style.setProperty('--c1', q.c1); s.style.setProperty('--c2', q.c2); s.style.setProperty('--i', i);
    s.append(el('h3', '', `<small>Chapter ${i + 1}</small><span>${q.name}</span>`)); if (q.sum) s.append(el('div', 'sum', q.sum));
    const P = PAGE[i], put = (e, [x, y, r]) => { e.style.left = x + '%'; e.style.top = y + '%'; if (r !== undefined) e.style.rotate = r + 'deg'; };
    s.insertAdjacentHTML('afterbegin', typeof P.spill === 'string' ? SPILL : SPLAT); s.insertAdjacentHTML('beforeend', `<svg class="way" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${rest(P, q.gone)}"/>${q.gone ? `<path class="ink" d="${upTo(P, q.gone)}"/>` : ''}</svg><img class="doodle" src="art/doodle-${i + 1}.svg" alt="" draggable="false"><i class="scrawl">${SAYS[i]}</i>`);
    const G = s.querySelector('.goop'); if (typeof P.spill === 'string') G.classList.add(P.spill); else { put(G, [P.spill[0], P.spill[1], P.spill[3]]); G.style.width = P.spill[2] + 'cqw'; } put(s.querySelector('.doodle'), P.pen); put(s.querySelector('.scrawl'), P.say);
    q.dots.forEach((b, n) => { const d = el('div', 'dot'); d.style.left = P.at[n][0] + '%'; d.style.top = P.at[n][1] + '%'; d.append(b, el('span', '', q.names[n])); s.append(d); });
    const j = el('div', 'dot end'); j.style.left = P.jar[0] + '%'; j.style.top = P.jar[1] + '%'; j.append(q.jar); s.append(j, el('div', 'flag')); return s; // flag: the end of this chapter's tab that is stuck on the page
  });
}

// Turning a page is instant (Tyler): they all lie ready on top of each other and only the open one shows
export function chapBook(root, { pages, tabs, at = 0, cover, onCab, Sound, buzz }) {
  const box = root.querySelector('.leaves'), side = root.querySelector('.tabs'); let now = at, drag = null, stop = -1;
  const show = () => { pages.forEach((p, i) => p.hidden = i !== now); B.forEach((b, i) => { b.classList.toggle('on', i === now); b.setAttribute('aria-current', i === now); }); };
  const go = i => { if (i === now || i < 0 || i >= pages.length) return; Sound.page(i > now); buzz(5); now = i; show(); };
  const B = tabs.map((t, i) => { const b = el('button', '', `<b>${i + 1}</b>`); b.style.setProperty('--c1', t.c1); b.style.setProperty('--c2', t.c2); b.setAttribute('aria-label', `Chapter ${i + 1}, ${t.name}`); b.onclick = () => { Sound.unlock(); go(i); }; return b; });
  root.querySelector('#b-cab').onclick = () => { Sound.unlock(); onCab(now); }; side.replaceChildren(...B); box.replaceChildren(...pages); show(); if (cover) Sound.page(true);
  // a swipe turns one page, as soon as it is clearly a swipe
  box.onpointerdown = e => { if (e.isPrimary) drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
  box.onpointermove = e => { const d = drag; if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = Math.abs(e.clientY - d.y); if (dy > 24 && dy > Math.abs(dx)) drag = null; else if (Math.abs(dx) > 24) { drag = null; stop = d.id; Sound.unlock(); go(now + (dx < 0 ? 1 : -1)); } };
  box.onpointerup = box.onpointercancel = () => { drag = null; if (stop >= 0) { stop = -2; setTimeout(() => stop = -1, 60); } };
  if (!box.dataset.on) { box.dataset.on = 1; box.addEventListener('click', e => { if (box.swiped?.()) { e.stopPropagation(); e.preventDefault(); } }, true); } box.swiped = () => stop === -2 || stop >= 0; // the end of a swipe is not a tap on a level
  return { go, get at() { return now; } };
}
