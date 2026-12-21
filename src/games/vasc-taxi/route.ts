// Vasci-Taxi map logic (no rendering): who branches off whom, which organs lie down each vessel,
// supply and drainage paths for cards.
import { ARTERIES, ARTERY_ROOT, type Artery, type P3 } from '../../data/vasc-taxi/arteries';
import { VEINS, CHAMBERS, VEIN_END, type Vein } from '../../data/vasc-taxi/veins';
import { ORGANS, type Organ } from '../../data/vasc-taxi/organs';

export const A = new Map<string, Artery>(ARTERIES.map((a) => [a.id, a]));
export const V = new Map<string, Vein>(VEINS.map((v) => [v.id, v]));
export const O = new Map<string, Organ>(ORGANS.map((o) => [o.id, o]));

/** A thing you can tap for a card: a = artery (aorta zones as aorta@k), v = vein or chamber, o = organ. */
export type Ref = `${'a' | 'v' | 'o'}:${string}`;

export const veinName = (id: string) => V.get(id)?.name ?? CHAMBERS[id]?.name ?? id;

/** Branches that leave a vessel's side wall. */
export const sideKids = (id: string) => ARTERIES.filter((a) => a.from === id && a.o);
/** Vessels that carry on from a vessel's end: a fork, a continuation, or a `next` join. */
export function endKids(id: string): Artery[] {
  const a = A.get(id)!;
  const out = ARTERIES.filter((k) => k.from === id && !k.o);
  if (a.next) out.push(A.get(a.next)!);
  return out;
}

const memo = new Map<string, Set<string>>();
/** Organs reachable by driving down this vessel. */
export function reach(id: string): Set<string> {
  const hit = memo.get(id);
  if (hit) return hit;
  const out = new Set<string>(A.get(id)!.organs ?? []);
  memo.set(id, out);
  for (const k of [...sideKids(id), ...endKids(id)]) reach(k.id).forEach((o) => out.add(o));
  return out;
}

/** Vessels whose end is a capillary bed for this organ. */
export const leavesOf = (organ: string) => ARTERIES.filter((a) => a.organs?.includes(organ));

const d2 = (a: P3, b: P3) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
/** Which aorta zone a point sits in (index into the aorta's zones). */
export function aortaZone(p: P3 | undefined): number {
  const ao = A.get(ARTERY_ROOT)!, zones = ao.zones!;
  if (!p) return zones.length - 1;
  let bi = 0, bd = Infinity;
  ao.pts.forEach((q, i) => { const d = d2(p, q); if (d < bd) { bd = d; bi = i; } });
  let z = 0;
  zones.forEach((zz, k) => { if (zz.at <= bi) z = k; });
  return z;
}
/** Display id for a vessel on a route: the aorta shows as the zone the next vessel leaves from. */
const shown = (id: string, child?: Artery) => (id === ARTERY_ROOT ? `${ARTERY_ROOT}@${aortaZone(child?.o)}` : id);

/** Artery ids from the aortic valve down to this vessel (aorta as its zone). */
export function pathTo(id: string): string[] {
  const chain: Artery[] = [];
  for (let a: Artery | undefined = A.get(id); a; a = a.from ? A.get(a.from) : undefined) chain.unshift(a);
  return chain.map((a, i) => shown(a.id, chain[i + 1]));
}
/** One arterial route from the aortic valve to an organ (left side first where paired). */
export function supplyPath(organ: string): string[] {
  const leaf = leavesOf(organ)[0];
  return leaf ? pathTo(leaf.id) : [];
}
export function arteryName(id: string): string {
  const [base, z] = id.split('@');
  const a = A.get(base)!;
  return z != null ? a.zones![+z].name : a.name;
}
export function arteryFact(id: string): string {
  const [base, z] = id.split('@');
  const a = A.get(base)!;
  return z != null ? a.zones![+z].fact : a.fact;
}

export function drainPath(organ: string): string[] {
  const out: string[] = [];
  let at = O.get(organ)!.drain;
  while (at && at !== VEIN_END && out.length < 14) { out.push(at); at = V.get(at)!.into; }
  out.push(VEIN_END);
  return out;
}
