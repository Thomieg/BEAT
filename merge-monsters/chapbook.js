// The Chapters page: a composition book. Every chapter is a page with its levels along a drawn path, and a swipe or a tab turns to another. Art: art/compo.py
const el = (t, c, h = '') => { const e = document.createElement(t); if (c) e.className = c; e.innerHTML = h; return e; };
// Every page is laid out its own way (Tyler). In % of the page: at: the five levels, jar: where the path ends, pen: middle of the doodle and its tilt, say: middle of what is written by it, bow: how far the path swings out where it goes straight down
// stains: [kind, x, y, width, turn, seed], behind everything and never on a doodle. Kinds: br and bl (a puddle in that corner: only a width), low (along the bottom), splat, dot, dash (a splat that came in sideways), roll (hit, bounced, rolled away)
const PAGE = [
  { at: [[27, 25], [73, 38], [30, 50], [72, 61], [28, 78]], jar: [75, 83], pen: [68, 20.5, 2], say: [43, 15.5], stains: [['br', 64], ['splat', 31, 38.3, 13, 20, 3]] },
  { at: [[73, 21], [29, 38], [71, 48], [30, 61], [72, 75]], jar: [28, 84], pen: [30, 22, -4], say: [50, 17], stains: [['low'], ['roll', 69, 35, 46, -3]] },
  { at: [[28, 20], [73, 24], [71, 45], [27, 62], [73, 67]], jar: [31, 85], pen: [28, 42, -3], say: [37, 33], stains: [['br', 42], ['dot', 51, 15.5, 3, 0, 1], ['dot', 88, 38.5, 4.5, 0, 2], ['dot', 50, 56.5, 3.6, 0, 3], ['dot', 53, 58.3, 1.7, 0, 4], ['dot', 15, 75.5, 4, 0, 5], ['dot', 60, 79, 2.6, 0, 6]] },
  { at: [[72, 20], [28, 26], [70, 41], [29, 50], [70, 62]], jar: [75, 85], pen: [30, 71, 3], say: [27, 81.5], stains: [['bl', 64]] },
  { at: [[28, 21], [72, 26], [28, 42], [29, 64], [72, 68]], jar: [33, 86], pen: [71, 46, 3], say: [67, 57], stains: [['splat', 74, 90, 44, 20, 11]] },
  { at: [[72, 19.5], [27, 23], [54, 39], [68, 58.5], [27, 63]], jar: [28, 85], pen: [70, 82, -3], say: [56, 91], bow: 12, stains: [['splat', 49, 16.5, 9, 0, 5], ['splat', 19, 43, 13, 40, 2], ['splat', 82, 38, 10, 10, 7], ['dot', 74, 42, 2.8, 0, 2], ['splat', 74, 94.5, 11, 70, 4], ['dot', 88, 91.5, 3.4, 0, 3], ['dot', 13, 74, 3, 0, 5]] },
  { at: [[73, 21], [28, 21], [29, 40], [30, 58], [28, 76], [71, 63]], jar: [70, 84], pen: [72, 43, 4], say: [57, 34], stains: [['dash', 75, 35, 27, -14, 6], ['dot', 52, 94, 3.6, 0, 1], ['dot', 56, 92.5, 1.8, 0, 2]] }];
// What is written next to each page's pen doodle (the drawings are made by art/doodles.cjs)
const SAYS = ['do not tip!', 'boing!', '3 = 1', 'aim!', 'order up!', 'shhh', 'hmm...'];
const route = ({ at, jar, bow = 22 }) => { // swings from one to the next; straight up or down it bows out to the middle of the page
  const p = [...at, jar], r = v => +v.toFixed(1); let d = `M${p[0]}`; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [x, y] = p[i], X = x - a, Y = y - b, k = Math.sign(X), end = i === p.length - 1 && y > 70; d += 'C' + (Math.abs(X) < 9 ? [a + (a > 50 ? -29 : bow), b + Y * .2, x + (a > 50 ? -29 : bow), y - Y * .2] : end && Y < 12 ? [a + 16 * k, b + 7, x - 24 * k, y + 8] : [a + X * .1, b + Y * .95, x - X * .15, b - 1]).map(r).join(' ') + ` ${x} ${y}`; } return d; };
const upTo = (P, n) => { const d = route(P).split('C'); return d[0] + d.slice(1, n + 1).map(s => 'C' + s).join(''); };
const rest = (P, n) => { const d = route(P).split('C'); return n ? 'M' + [...P.at, P.jar][n].join(' ') + d.slice(n + 1).map(s => 'C' + s).join('') : d.join('C'); }; // what is still only in pencil
// The stains
const PUDDLE = '<path d="M200 22c-9 2-14 11-21 9-9-2-7-15-17-16-11 0-9 15-18 21-10 6-24-3-35 4-12 8-6 20-17 27-9 6-22-2-33 4-11 7-7 20-16 28-8 6-20 3-27 10-7 8-4 18-9 26-3 5-7 9-7 15H200zM62 44c5-1 9 3 8 8s-6 8-11 6-6-12 3-14zM22 88c3 0 6 3 5 6s-5 5-8 3-2-9 3-9zM118 12c3 0 5 3 4 6s-5 4-7 2-1-8 3-8z"/>';
const LOW = '<path d="M0 9c8-3 13 2 20 4 8 3 13-5 21-3 9 2 8 12 17 14 10 2 15-7 25-5 9 2 10 10 20 11 11 1 15-8 26-7 10 1 11 8 20 9 10 1 14-6 24-5 9 1 12 6 27 4V50H0zM74 11c3 0 5 2 4 5s-5 3-6 1-1-6 2-6zM147 19c2 0 4 2 3 4s-4 2-5 1 0-5 2-5z"/>';
const smooth = P => { const n = P.length, f = v => v.toFixed(1); let d = `M${P[0].map(f)}`; for (let i = 0; i < n; i++) { const [o, a, b, c] = [-1, 0, 1, 2].map(k => P[(i + k + n) % n]); d += 'C' + [a[0] + (b[0] - o[0]) / 6, a[1] + (b[1] - o[1]) / 6, b[0] - (c[0] - a[0]) / 6, b[1] - (c[1] - a[1]) / 6, b[0], b[1]].map(f).join(' '); } return d + 'z'; };
// A drop that fell flat: a lopsided middle with short fat arms, each with a round end, and a few drops that flew off. fly: how much more of it went to the right
const blot = (seed, x = 100, y = 100, R = 88, fly = 0, arms = 7 + seed % 4) => { let q = seed * 7919 + 13; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647, at = (a, r) => { const c = Math.max(0, Math.cos(a)), k = R / 100 * (1 + fly * c * c); return [x + r * k * Math.cos(a), y + r * k * .92 * Math.sin(a)]; }, P = []; rnd(); let d = '';
  for (let i = 0; i < arms; i++) { const a = (i + (rnd() - .5) * .5) * 6.283 / arms, r = 76 + rnd() * 24, w = (.17 + rnd() * .09) / (1 + fly * .5); P.push(at(a - w * 1.5, 60 + rnd() * 7), at(a - w * .7, r - 11), at(a, r), at(a + w * .7, r - 11), at(a + w * 1.5, 60 + rnd() * 7)); if (rnd() < .5 || fly && Math.cos(a) > .4) { const [u, v] = at(a + .12, r + 14 + rnd() * 16), z = R / 100 * (3.5 + rnd() * 5); d += `M${(u - z).toFixed(1)} ${v.toFixed(1)}a${z.toFixed(1)} ${(z * .9).toFixed(1)} 0 1 0 ${(z * 2).toFixed(1)} 0a${z.toFixed(1)} ${(z * .9).toFixed(1)} 0 1 0 ${(-z * 2).toFixed(1)} 0z`; } }
  return `<path d="${smooth(P)}${d}"/>`; };
const speck = (seed, x = 100, y = 100, R = 90, flat = 1) => `<path d="${smooth([0, 1, 2, 3, 4, 5, 6].map(i => { const r = R * (.84 + .16 * Math.sin(seed * 2.3 + i * 4.1)), a = i * .8976 + seed; return [x + r * Math.cos(a), y + r * flat * Math.sin(a)]; }))}"/>`;
const ROLL = blot(8, 34, 52, 27, .25, 8) + speck(1, 88, 62, 9, .62) + speck(3, 78, 56, 2.5) + speck(2, 117, 65, 6.5, .6) + speck(5, 139, 67, 5, .62) + '<path d="M153 66c8-3 15 1 23 0 9-1 14-4 21-3 2-6 9-9 15-6 7 3 8 12 3 17-5 4-12 3-15-2-8 1-14 2-23 2-9 1-17 1-24-2-4-2-4-5 0-6z"/>';
const stain = ([t, x, y, w, turn = 0, seed]) => { const e = el('div'); const box = { br: '0 0 200 150', bl: '0 0 200 150', low: '0 0 200 50', roll: '0 0 224 100' }[t] || '0 0 200 200';
  e.innerHTML = `<svg class="goop" viewBox="${box}" aria-hidden="true">${t === 'low' ? LOW : t === 'roll' ? ROLL : t === 'dot' ? speck(seed) : t === 'splat' ? blot(seed) : t === 'dash' ? blot(seed, 62, 100, 50, .9, 9) : PUDDLE}</svg>`; const g = e.firstChild;
  if (t === 'br' || t === 'bl' || t === 'low') { g.classList.add(t); if (t !== 'low') g.style.width = x + 'cqw'; } else g.style.cssText = `right:auto;bottom:auto;translate:-50% -50%;overflow:visible;left:${x}%;top:${y}%;width:${w}cqw;rotate:${turn}deg`; return g; };

// pages: [{ name, line, open, sum, c1, c2, dots: [button], jar: button, gone: how far the path is inked }]
export function chapPages(list) {
  return list.map((q, i) => {
    const s = el('div', 'sheet'); s.style.setProperty('--c1', q.c1); s.style.setProperty('--c2', q.c2); s.style.setProperty('--i', i);
    s.append(el('h3', '', `<small>Chapter ${i + 1}</small><span>${q.name}</span>`)); if (q.sum) s.append(el('div', 'sum', q.sum));
    const P = PAGE[i], put = (e, [x, y, r]) => { e.style.left = x + '%'; e.style.top = y + '%'; if (r !== undefined) e.style.rotate = r + 'deg'; };
    s.prepend(...P.stains.map(stain)); s.insertAdjacentHTML('beforeend', `<svg class="way" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${rest(P, q.gone)}"/>${q.gone ? `<path class="ink" d="${upTo(P, q.gone)}"/>` : ''}</svg><img class="doodle" src="art/doodle-${i + 1}.svg" alt="" draggable="false"><i class="scrawl">${SAYS[i]}</i>`);
    put(s.querySelector('.doodle'), P.pen); put(s.querySelector('.scrawl'), P.say);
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
