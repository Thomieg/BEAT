// A speech bubble and its point drawn as one shape (Tyler: seamless). skin(box) lays it behind the words of box; shape(w, h, c, tip, up, len) bends it: the point grows out of the edge at c and ends at tip, both in px from the left; up: out of the top; no c, no point
let N = 0; const S = 'http://www.w3.org/2000/svg';
export function skin(box) {
  const s = document.createElementNS(S, 'svg'), id = 'bub' + N++; s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'skin'); let was = '';
  s.innerHTML = `<defs><clipPath id="${id}c"><path/></clipPath><linearGradient id="${id}f" x2=".12" y2="1"><stop stop-color="var(--a)"/><stop offset="1" stop-color="var(--b)"/></linearGradient><linearGradient id="${id}d" x2="0" y2="1"><stop offset=".3" stop-color="var(--d)" stop-opacity="0"/><stop offset=".95" stop-color="var(--d)"/></linearGradient><linearGradient id="${id}w" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#fff" stop-opacity=".25"/></linearGradient><radialGradient id="${id}g" cx=".62" cy="1" r=".62"><stop stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><path fill="url(#${id}f)"/><g clip-path="url(#${id}c)"><path fill="url(#${id}g)"/><path fill="none" stroke="url(#${id}d)" stroke-width="7" style="filter:blur(2.5px)"/><path fill="none" stroke="url(#${id}w)" stroke-width="3.4" style="filter:blur(.7px)"/></g>`;
  box.append(s); const P = [...s.querySelectorAll('path')];
  return (w, h, c, tip, up, len = 20) => {
    const a = Math.min(25, h / 2), b = Math.min(29, h / 2), k = .45, y = v => (up ? h - v : v).toFixed(1), x = v => v.toFixed(1); let p = '';
    if (c !== undefined) { c = Math.max(a + 11, Math.min(w - b - 11, c)); tip = Math.max(c - 20, Math.min(c + 20, tip)); const e = h + len, j = c + (tip - c) * .45;
      p = `L${x(c + 19)} ${y(h)}C${x(c + 9)} ${y(h)} ${x(j + 6)} ${y(h + len * .42)} ${x(tip + 2.4)} ${y(e - 2.6)}Q${x(tip)} ${y(e + 1)} ${x(tip - 2.4)} ${y(e - 2.6)}C${x(j - 6)} ${y(h + len * .42)} ${x(c - 9)} ${y(h)} ${x(c - 19)} ${y(h)}`; }
    const d = `M${a} ${y(0)}L${x(w - b)} ${y(0)}C${x(w - b * k)} ${y(0)} ${x(w)} ${y(b * k)} ${x(w)} ${y(b)}L${x(w)} ${y(h - b)}C${x(w)} ${y(h - b * k)} ${x(w - b * k)} ${y(h)} ${x(w - b)} ${y(h)}${p}L${x(a)} ${y(h)}C${x(a * k)} ${y(h)} 0 ${y(h - a * k)} 0 ${y(h - a)}L0 ${y(a)}C0 ${y(a * k)} ${x(a * k)} ${y(0)} ${x(a)} ${y(0)}Z`;
    if (d !== was) { was = d; for (const q of P) q.setAttribute('d', d); }
  };
}
