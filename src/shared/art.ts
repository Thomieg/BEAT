// Small canvas drawings shared by the strip games: hearts to collect and the drugs you throw or ride into.
import { DRUGS, DRUG_GROUPS, type Drug, type DrugId } from '../data/sinus-surfer/drugs';

export const INK = '#1d1216';
export type DrugKind = 'vial' | 'pill' | 'syringe' | 'bolt';
export const drugKind = (id: DrugId): DrugKind => { const d: Drug = DRUGS[id]; return d.group === 'ZAP' ? 'bolt' : d.group === 'RX' ? 'syringe' : d.oral ? 'pill' : 'vial'; };
export const drugColor = (id: DrugId) => (DRUGS[id].group === 'ZAP' ? '#f2b01e' : DRUG_GROUPS[DRUGS[id].group].color);

export function heartPath(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath(); c.moveTo(x, y + r);
  c.bezierCurveTo(x - r * 1.7, y - r * .1, x - r * .95, y - r * 1.25, x, y - r * .4);
  c.bezierCurveTo(x + r * .95, y - r * 1.25, x + r * 1.7, y - r * .1, x, y + r); c.closePath();
}
export function drawHeart(c: CanvasRenderingContext2D, x: number, y: number, r: number, color = '#ff4d5e') {
  heartPath(c, x, y, r); c.lineJoin = 'round'; c.lineWidth = r * .42 + 2; c.strokeStyle = INK; c.stroke(); c.fillStyle = color; c.fill();
  c.beginPath(); c.arc(x - r * .42, y - r * .34, r * .2, 0, 7); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill();
}

/** Draws a drug icon centred on 0,0 in a box about 2r tall */
export function drawDrug(c: CanvasRenderingContext2D, kind: DrugKind, color: string, r: number) {
  c.save(); c.scale(r / 12, r / 12); c.lineWidth = 2.2; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round';
  if (kind === 'vial') {
    c.beginPath(); c.roundRect(-6, -6, 12, 17, 3); c.fillStyle = '#fffaf0'; c.fill();
    c.fillStyle = color; c.beginPath(); c.roundRect(-5, 0, 10, 10, 2.4); c.fill();
    c.beginPath(); c.roundRect(-6, -6, 12, 17, 3); c.stroke();
    c.beginPath(); c.roundRect(-5, -11.5, 10, 5.5, 1.4); c.fillStyle = color; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-2.8, -3); c.lineTo(-2.8, 5); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.6; c.stroke();
  } else if (kind === 'pill') {
    c.rotate(-.7);
    c.beginPath(); c.roundRect(-11, -5.5, 22, 11, 5.5); c.fillStyle = '#fffaf0'; c.fill();
    c.beginPath(); c.roundRect(-11, -5.5, 11, 11, [5.5, 0, 0, 5.5]); c.fillStyle = color; c.fill();
    c.beginPath(); c.roundRect(-11, -5.5, 22, 11, 5.5); c.moveTo(0, -5.5); c.lineTo(0, 5.5); c.stroke();
    c.beginPath(); c.moveTo(-7, -2.4); c.lineTo(-3, -2.4); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.6; c.stroke();
  } else if (kind === 'syringe') {
    c.rotate(.75);
    c.beginPath(); c.moveTo(0, 7); c.lineTo(0, 13); c.moveTo(0, -8); c.lineTo(0, -12); c.moveTo(-3.6, -12); c.lineTo(3.6, -12); c.moveTo(-5.4, -8); c.lineTo(5.4, -8); c.stroke();
    c.beginPath(); c.roundRect(-3.8, -7.4, 7.6, 14.4, 1.6); c.fillStyle = '#fffaf0'; c.fill();
    c.fillStyle = color; c.fillRect(-3, -1.5, 6, 8);
    c.beginPath(); c.roundRect(-3.8, -7.4, 7.6, 14.4, 1.6); c.stroke();
  } else {
    c.beginPath(); c.moveTo(3, -12); c.lineTo(-8, 2); c.lineTo(-1, 2); c.lineTo(-3, 12); c.lineTo(8, -3); c.lineTo(1, -3); c.closePath(); c.fillStyle = color; c.fill(); c.stroke();
  }
  c.restore();
}
/** The same icon as a data URL, for buttons */
const cache = new Map<string, string>();
export function drugImg(id: DrugId): string {
  const kind = drugKind(id), color = drugColor(id), k = kind + color;
  if (!cache.has(k)) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 96; const c = cv.getContext('2d')!;
    c.translate(48, 48); drawDrug(c, kind, color, 40); cache.set(k, cv.toDataURL());
  }
  return cache.get(k)!;
}
