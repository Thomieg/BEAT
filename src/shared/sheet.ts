// Bottom-sheet study cards for drugs and rhythms. Used by Sinus Surfer and Strip Shredder.
// Any element with class "dn" + data-drug, or "rn" + data-rh, opens its card when tapped.
import './sheet.css';
import { drawRhythmStrip, RHYTHMS } from './ecg';
import { PATIENTS } from '../data/sinus-surfer/patients';
import { DRUGS, DRUG_GROUPS, type DrugId } from '../data/sinus-surfer/drugs';
import { RHYTHM_CARDS, RHYTHM_ALIAS, type CardRhythm } from '../data/sinus-surfer/rhythms';

export const cardOf = (r: string): CardRhythm => ((RHYTHM_ALIAS as Record<string, string>)[r] || r) as CardRhythm;
export const dn = (id: string) => `<button class="dn" data-drug="${id}">${DRUGS[id as DrugId].name}</button>`;
export const rn = (key: string, txt: string) => `<button class="rn" data-rh="${key}">${txt}</button>`;

interface SheetOptions {
  closeLabel: string;
  onOpen: () => void;
  onClose: () => void;
  /** Extra line at the bottom of a drug card */
  drugNote?: (id: string) => string;
}

export function setupSheet(o: SheetOptions) {
  const el = document.createElement('div');
  el.id = 'sheet'; el.hidden = true;
  el.innerHTML = `<div class="sb"></div><div class="sc" role="dialog" aria-modal="true" aria-labelledby="shT"><div class="body"></div><button class="btn go close">${o.closeLabel}</button></div>`;
  document.body.append(el);
  const sc = el.querySelector('.sc') as HTMLElement, body = el.querySelector('.body') as HTMLElement, btn = el.querySelector('.close') as HTMLButtonElement;
  let from: HTMLElement | null = null;

  const list = (h: string, a?: string[]) => (a?.length ? `<h3>${h}</h3><ul>${a.map((t) => `<li>${t}</li>`).join('')}</ul>` : '');
  const show = (html: string, color: string) => {
    body.innerHTML = html; sc.style.setProperty('--c', color);
    if (el.hidden) { from = document.activeElement as HTMLElement; el.hidden = false; o.onOpen(); }
    sc.scrollTop = 0; btn.focus({ preventScroll: true });
  };
  const rhythm = (key: string) => {
    const ck = cardOf(key), c = RHYTHM_CARDS[ck]; if (!c) return;
    const pts = PATIENTS.filter((p) => cardOf(p.rhythm) === ck);
    show(`<h2 id="shT">${c.title}</h2><div class="cls">${c.tagline}</div>
      <canvas class="rstrip" role="img" aria-label="${c.title} strip"></canvas>
      ${list('On the strip', c.ecg)}${list('Causes and links', c.causes)}${list('Step 1', c.step1)}${list('Step 2 CK', c.step2)}
      ${list('Patients in the game', pts.map((p) => `${p.name}: ${dn(p.answer)}`))}
      ${c.flag ? `<p class="flagp">Check: ${c.flag}</p>` : ''}`, '#1d1a18');
    drawRhythmStrip(body.querySelector('.rstrip') as HTMLCanvasElement, key in RHYTHMS ? key : ck);
  };
  const drug = (id: string) => {
    const d = DRUGS[id as DrugId]; if (!d) return;
    const gp = DRUG_GROUPS[d.group];
    const uses = [...new Set(PATIENTS.filter((p) => p.answer === id).map((p) => p.name))];
    const avoid = [...new Map(PATIENTS.filter((p) => p.traps[id as DrugId]).map((p) => [p.name, p.traps[id as DrugId]!])).entries()];
    show(`<h2 id="shT">${d.name}</h2><div class="cls">${gp.title}</div>
      <h3>How it works</h3><p>${d.moa}</p><h3>Watch for</h3><p>${d.notes}</p>
      ${list('Use it for', uses)}${list('Wrong choice for', avoid.map(([n, t]) => `<b>${n}:</b> ${t}`))}
      ${o.drugNote?.(id) ?? ''}`, gp.color);
  };
  const close = () => { if (el.hidden) return; el.hidden = true; from?.focus?.({ preventScroll: true }); o.onClose(); };

  document.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest?.('.rn,.dn') as HTMLElement | null; if (!t) return;
    e.preventDefault(); e.stopPropagation();
    if (t.dataset.rh) rhythm(t.dataset.rh); else if (t.dataset.drug) drug(t.dataset.drug);
  }, true);
  btn.addEventListener('click', close);
  el.querySelector('.sb')!.addEventListener('click', close);
  return { isOpen: () => !el.hidden, close };
}
