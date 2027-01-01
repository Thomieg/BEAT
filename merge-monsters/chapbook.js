// The Chapters page: a composition book. Every chapter is a page with its levels along a drawn path, and a swipe or a tab turns to another. Art: art/compo.py
const el = (t, c, h = '') => { const e = document.createElement(t); if (c) e.className = c; e.innerHTML = h; return e; };
const AT = [ // where the five levels sit on each page, in % of the page; the jar is always at the bottom right
  [[27, 31], [73, 42], [30, 55], [71, 65], [29, 82]], [[30, 30], [72, 40], [27, 54], [70, 64], [31, 82]], [[26, 31], [70, 41], [31, 54], [73, 65], [28, 82]], [[31, 31], [73, 41], [28, 55], [69, 65], [30, 82]], [[28, 30], [71, 41], [30, 54], [72, 65], [27, 82]], [[30, 30], [73, 41], [29, 55], [70, 64], [28, 82]], [[27, 31], [70, 40], [31, 54], [73, 65], [30, 82]]];
const JAR = [75, 84.5];
// Pen doodles in the corner each page leaves free, with a word or two
const DOODLE = [
  ['<path d="M30 20l38 9-11 48q-2 7-9 5l-20-5q-7-2-5-9zM26 18l45 11M27 50q9-6 17 1t18 1M40 62l1 1M49 66l1 1"/><path d="M78 22q12 10 9 25M87 47l-6-5M87 47l4-7"/>', 'do not tip'],
  ['<path d="M12 88l34 0"/><path d="M14 84l30 8M58 40l30-8"/><path d="M18 24q12 20 14 54M34 78q6-34 22-38M62 34q6-16 22-20M84 14l-8-3M84 14l-5 7" stroke-dasharray="6 5"/><path d="M12 16a7 7 0 1 0 .1 0zM10 15v2M15 15v2"/>', 'boing!'],
  ['<path d="M8 40q0-13 11-13t11 13-11 13T8 40zM10 76q-1-12 10-13t12 11-10 13-12-11zM36 57q-1-12 10-12t11 12-11 12-10-12z"/><path d="M15 38v3M23 38v3M17 74v3M25 74v3M42 55v3M50 55v3M62 57h10M68 52l5 5-5 5"/><path d="M78 56q0-15 10-15t11 15-10 15-11-15zM85 52v4M93 52v4M84 61q5 5 9 0M82 44l-3-7M95 44l3-7"/>', '3 = 1'],
  ['<path d="M50 8v25M43 27l7 8 7-8"/><path d="M50 42q9 11 9 18a9 9 0 0 1-18 0q0-7 9-18z"/><path d="M34 80q16 9 33 0M22 78q5 15 28 15t29-15M12 74q3 10 8 15M88 74q-2 9-7 14"/>', 'aim!'],
  ['<path d="M26 12h48v70l-8-6-8 6-8-6-8 6-8-6-8 6z"/><path d="M36 28a5 5 0 1 0 .1 0M50 33h14M36 46a5 5 0 1 0 .1 0M50 51h14M42 66h16"/><path d="M60 29l4 5 9-11"/>', 'order up!'],
  ['<path d="M28 62q0-37 20-37t21 37-20 22-21-22zM31 47l8 6 6-8 7 9 7-8 8 5"/><path d="M14 76q8 18 36 18t36-18M16 80l9 7M30 88l9-7M45 92l8-9M60 91l7-8M74 86l5-8"/><path d="M74 20h11l-11 13h11M90 6h7l-7 8h7"/>', 'shhh'],
  ['<path d="M50 50q0-7 7-7t8 9q0 13-15 13T34 49q1-21 23-21t24 24q-1 27-31 27T18 50q0-36 38-36"/><path d="M84 66q0-8 7-8t6 7q-1 5-6 7v5M91 84v1" transform="translate(-4 2)"/>', 'hmm...']];
const route = P => { const p = [...P, JAR]; let d = `M${p[0]}`; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [x, y] = p[i], last = i === p.length - 1; d += last ? `C${a + 16} ${b + 7} ${x - 24} ${y + 8} ${x} ${y}` : `C${a + (x - a) * .1} ${b + (y - b) * .95} ${x - (x - a) * .15} ${b - 1} ${x} ${y}`; } return d; };
const upTo = (P, n) => { const d = route(P).split('C'); return d[0] + d.slice(1, n + 1).map(s => 'C' + s).join(''); };
const rest = (P, n) => { const d = route(P).split('C'); return n ? 'M' + [...P, JAR][n].join(' ') + d.slice(n + 1).map(s => 'C' + s).join('') : d.join('C'); }; // what is still only in pencil

// pages: [{ name, line, open, sum, c1, c2, dots: [button], jar: button, gone: how far the path is inked }]
export function chapPages(list) {
  return list.map((q, i) => {
    const s = el('div', 'sheet'); s.style.setProperty('--c1', q.c1); s.style.setProperty('--c2', q.c2); s.style.setProperty('--i', i);
    s.append(el('h3', '', `<small>Chapter ${i + 1}</small><span>${q.name}</span>`)); if (q.sum) s.append(el('div', 'sum', q.sum));
    s.insertAdjacentHTML('beforeend', `<svg class="goop" viewBox="0 0 200 150" aria-hidden="true"><path d="M200 22c-9 2-14 11-21 9-9-2-7-15-17-16-11 0-9 15-18 21-10 6-24-3-35 4-12 8-6 20-17 27-9 6-22-2-33 4-11 7-7 20-16 28-8 6-20 3-27 10-7 8-4 18-9 26-3 5-7 9-7 15H200zM62 44c5-1 9 3 8 8s-6 8-11 6-6-12 3-14zM22 88c3 0 6 3 5 6s-5 5-8 3-2-9 3-9zM118 12c3 0 5 3 4 6s-5 4-7 2-1-8 3-8z"/></svg><svg class="way" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${rest(AT[i], q.gone)}"/>${q.gone ? `<path class="ink" d="${upTo(AT[i], q.gone)}"/>` : ''}</svg><svg class="doodle" viewBox="0 0 100 100" aria-hidden="true">${DOODLE[i][0]}</svg><i class="scrawl">${DOODLE[i][1]}</i>`);
    q.dots.forEach((b, n) => { const d = el('div', 'dot'); d.style.left = AT[i][n][0] + '%'; d.style.top = AT[i][n][1] + '%'; d.append(b, el('span', '', q.names[n])); s.append(d); });
    const j = el('div', 'dot end'); j.style.left = JAR[0] + '%'; j.style.top = JAR[1] + '%'; j.append(q.jar); s.append(j, el('div', 'flag')); return s; // flag: the end of this chapter's tab that is stuck on the page
  });
}

// Turning a page is instant (Tyler): they all lie ready on top of each other and only the open one shows
export function chapBook(root, { pages, tabs, at = 0, cover, Sound, buzz }) {
  const box = root.querySelector('.leaves'), side = root.querySelector('.tabs'); let now = at, drag = null, stop = -1;
  const show = () => { pages.forEach((p, i) => p.hidden = i !== now); B.forEach((b, i) => { b.classList.toggle('on', i === now); b.setAttribute('aria-current', i === now); }); };
  const go = i => { if (i === now || i < 0 || i >= pages.length) return; Sound.page(i > now); buzz(5); now = i; show(); };
  const B = tabs.map((t, i) => { const b = el('button', '', `<b>${i + 1}</b>`); b.style.setProperty('--c1', t.c1); b.style.setProperty('--c2', t.c2); b.setAttribute('aria-label', `Chapter ${i + 1}, ${t.name}`); b.onclick = () => { Sound.unlock(); go(i); }; return b; });
  side.replaceChildren(...B); box.replaceChildren(...pages); show(); if (cover) Sound.page(true);
  // a swipe turns one page, as soon as it is clearly a swipe
  box.onpointerdown = e => { if (e.isPrimary) drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
  box.onpointermove = e => { const d = drag; if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = Math.abs(e.clientY - d.y); if (dy > 24 && dy > Math.abs(dx)) drag = null; else if (Math.abs(dx) > 24) { drag = null; stop = d.id; Sound.unlock(); go(now + (dx < 0 ? 1 : -1)); } };
  box.onpointerup = box.onpointercancel = () => { drag = null; if (stop >= 0) { stop = -2; setTimeout(() => stop = -1, 60); } };
  if (!box.dataset.on) { box.dataset.on = 1; box.addEventListener('click', e => { if (box.swiped?.()) { e.stopPropagation(); e.preventDefault(); } }, true); } box.swiped = () => stop === -2 || stop >= 0; // the end of a swipe is not a tap on a level
  return { go, get at() { return now; } };
}
