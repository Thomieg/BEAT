// The Chapters page: a composition book. Every chapter is a page with its levels along a drawn path, and a swipe or a tab turns to another. Art: art/compo.py
const el = (t, c, h = '') => { const e = document.createElement(t); if (c) e.className = c; e.innerHTML = h; return e; };
const AT = [ // where the five levels sit on each page, in % of the page; the jar is always at the bottom right
  [[27, 31], [73, 42], [30, 55], [71, 65], [29, 82]], [[30, 30], [72, 40], [27, 54], [70, 64], [31, 82]], [[26, 31], [70, 41], [31, 54], [73, 65], [28, 82]], [[31, 31], [73, 41], [28, 55], [69, 65], [30, 82]], [[28, 30], [71, 41], [30, 54], [72, 65], [27, 82]], [[30, 30], [73, 41], [29, 55], [70, 64], [28, 82]], [[27, 31], [70, 40], [31, 54], [73, 65], [30, 82]]];
const JAR = [75, 84.5];
// What is written next to each page's pen doodle (the drawings are made by art/doodles.cjs)
const SAYS = ['do not tip!', 'boing!', '3 = 1', 'aim!', 'order up!', 'shhh', 'hmm...'];
const route = P => { const p = [...P, JAR]; let d = `M${p[0]}`; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [x, y] = p[i], last = i === p.length - 1; d += last ? `C${a + 16} ${b + 7} ${x - 24} ${y + 8} ${x} ${y}` : `C${a + (x - a) * .1} ${b + (y - b) * .95} ${x - (x - a) * .15} ${b - 1} ${x} ${y}`; } return d; };
const upTo = (P, n) => { const d = route(P).split('C'); return d[0] + d.slice(1, n + 1).map(s => 'C' + s).join(''); };
const rest = (P, n) => { const d = route(P).split('C'); return n ? 'M' + [...P, JAR][n].join(' ') + d.slice(n + 1).map(s => 'C' + s).join('') : d.join('C'); }; // what is still only in pencil

// pages: [{ name, line, open, sum, c1, c2, dots: [button], jar: button, gone: how far the path is inked }]
export function chapPages(list) {
  return list.map((q, i) => {
    const s = el('div', 'sheet'); s.style.setProperty('--c1', q.c1); s.style.setProperty('--c2', q.c2); s.style.setProperty('--i', i);
    s.append(el('h3', '', `<small>Chapter ${i + 1}</small><span>${q.name}</span>`)); if (q.sum) s.append(el('div', 'sum', q.sum));
    s.insertAdjacentHTML('beforeend', `<svg class="goop" viewBox="0 0 200 150" aria-hidden="true"><path d="M200 22c-9 2-14 11-21 9-9-2-7-15-17-16-11 0-9 15-18 21-10 6-24-3-35 4-12 8-6 20-17 27-9 6-22-2-33 4-11 7-7 20-16 28-8 6-20 3-27 10-7 8-4 18-9 26-3 5-7 9-7 15H200zM62 44c5-1 9 3 8 8s-6 8-11 6-6-12 3-14zM22 88c3 0 6 3 5 6s-5 5-8 3-2-9 3-9zM118 12c3 0 5 3 4 6s-5 4-7 2-1-8 3-8z"/></svg><svg class="way" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${rest(AT[i], q.gone)}"/>${q.gone ? `<path class="ink" d="${upTo(AT[i], q.gone)}"/>` : ''}</svg><img class="doodle" src="art/doodle-${i + 1}.svg" alt="" draggable="false"><i class="scrawl">${SAYS[i]}</i>`);
    q.dots.forEach((b, n) => { const d = el('div', 'dot'); d.style.left = AT[i][n][0] + '%'; d.style.top = AT[i][n][1] + '%'; d.append(b, el('span', '', q.names[n])); s.append(d); });
    const j = el('div', 'dot end'); j.style.left = JAR[0] + '%'; j.style.top = JAR[1] + '%'; j.append(q.jar); s.append(j, el('div', 'flag')); return s; // flag: the end of this chapter's tab that is stuck on the page
  });
}

// Turning a page is instant (Tyler): they all lie ready on top of each other and only the open one shows
export function chapBook(root, { pages, tabs, at = 0, cover, onCab, Sound, buzz }) {
  const box = root.querySelector('.leaves'), side = root.querySelector('.tabs'); let now = at, drag = null, stop = -1;
  const show = () => { pages.forEach((p, i) => p.hidden = i !== now); B.forEach((b, i) => { b.classList.toggle('on', i === now); b.setAttribute('aria-current', i === now); }); };
  const go = i => { if (i === now || i < 0 || i >= pages.length) return; Sound.page(i > now); buzz(5); now = i; show(); };
  const B = tabs.map((t, i) => { const b = el('button', '', `<b>${i + 1}</b>`); b.style.setProperty('--c1', t.c1); b.style.setProperty('--c2', t.c2); b.setAttribute('aria-label', `Chapter ${i + 1}, ${t.name}`); b.onclick = () => { Sound.unlock(); go(i); }; return b; });
  const cab = el('button', 'cab', '<i></i>'); cab.setAttribute('aria-label', 'The cabinet with your jars'); cab.onclick = () => { Sound.unlock(); onCab(now); }; side.replaceChildren(...B, cab); box.replaceChildren(...pages); show(); if (cover) Sound.page(true);
  // a swipe turns one page, as soon as it is clearly a swipe
  box.onpointerdown = e => { if (e.isPrimary) drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
  box.onpointermove = e => { const d = drag; if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = Math.abs(e.clientY - d.y); if (dy > 24 && dy > Math.abs(dx)) drag = null; else if (Math.abs(dx) > 24) { drag = null; stop = d.id; Sound.unlock(); go(now + (dx < 0 ? 1 : -1)); } };
  box.onpointerup = box.onpointercancel = () => { drag = null; if (stop >= 0) { stop = -2; setTimeout(() => stop = -1, 60); } };
  if (!box.dataset.on) { box.dataset.on = 1; box.addEventListener('click', e => { if (box.swiped?.()) { e.stopPropagation(); e.preventDefault(); } }, true); } box.swiped = () => stop === -2 || stop >= 0; // the end of a swipe is not a tap on a level
  return { go, get at() { return now; } };
}
