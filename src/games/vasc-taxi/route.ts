// Vasc Taxi route logic: turns the artery and vein data into a stream of road "nodes"
// (a junction with three lanes, a gate, or a road-name sign). No rendering here.
import { ARTERIES, ARTERY_ROOT, type Artery } from '../../data/vasc-taxi/arteries';
import { VEINS, CHAMBERS, VEIN_END, type Vein } from '../../data/vasc-taxi/veins';
import { ORGANS, type Organ } from '../../data/vasc-taxi/organs';

export const A = new Map<string, Artery>(ARTERIES.map((a) => [a.id, a]));
export const V = new Map<string, Vein>(VEINS.map((v) => [v.id, v]));
export const O = new Map<string, Organ>(ORGANS.map((o) => [o.id, o]));

export type Blood = 'oxy' | 'deoxy';
/** A thing you can tap for a card: a = artery, v = vein or chamber, o = organ. */
export type Ref = `${'a' | 'v' | 'o'}:${string}`;

export interface LaneInfo { label: string; ref: Ref; valid: boolean; kind: 'continue' | 'exit' | 'organ' | 'merge' }
export type RNode =
  | { kind: 'junction'; header: string; lanes: (LaneInfo | null)[] }
  | { kind: 'gate'; gate: 'organ' | 'ra' | 'lungs'; label: string; ref?: Ref }
  | { kind: 'pass'; label: string; ref?: Ref };

export type NavState =
  | { phase: 'art'; id: string; i: number; target: string }
  | { phase: 'organ'; organ: string; via: string; target: string }
  | { phase: 'vein'; vein: string; order: string[]; target: string }
  | { phase: 'via'; label: string; vein: string; target: string }
  | { phase: 'ra'; target: string; via: string }
  | { phase: 'loop'; k: number; target: string };

export const veinName = (id: string) => V.get(id)?.name ?? CHAMBERS[id]?.name ?? id;

// ---------- reachability (which organs lie down each lane) ----------
const memo = new Map<string, Set<string>>();
export function reach(id: string, i = 0): Set<string> {
  const key = `${id}#${i}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const out = new Set<string>();
  memo.set(key, out);
  const a = A.get(id)!;
  if (i < a.junctions.length) {
    for (const lane of a.junctions[i]) {
      if (!lane) continue;
      if (lane.startsWith('@')) out.add(lane.slice(1));
      else (lane === id ? reach(id, i + 1) : reach(lane)).forEach((o) => out.add(o));
    }
  } else {
    if (a.end) out.add(a.end);
    if (a.next) reach(a.next).forEach((o) => out.add(o));
  }
  return out;
}
export const laneReach = (artery: string, i: number, lane: string) =>
  lane.startsWith('@') ? new Set([lane.slice(1)]) : lane === artery ? reach(artery, i + 1) : reach(lane);

/** One arterial route from the aortic valve to an organ, as artery ids (for cards and receipts). */
export function supplyPath(organ: string): string[] {
  const path: string[] = [];
  let id = ARTERY_ROOT, i = 0;
  for (let guard = 0; guard < 60; guard++) {
    if (path[path.length - 1] !== id) path.push(id);
    const a = A.get(id)!;
    if (i < a.junctions.length) {
      const lane = a.junctions[i].find((l) => l && laneReach(id, i, l).has(organ))!;
      if (lane.startsWith('@')) break;
      if (lane === id) i++; else { id = lane; i = 0; }
    } else if (a.end === organ) break;
    else if (a.next) { id = a.next; i = 0; } else break;
  }
  return path;
}
/** Veins from an organ back to the right atrium. */
export function drainPath(organ: string): string[] {
  const out: string[] = [];
  let at = O.get(organ)!.drain;
  while (at && at !== VEIN_END && out.length < 14) { out.push(at); at = V.get(at)!.into; }
  out.push(VEIN_END);
  return out;
}

// ---------- the stream of nodes ----------
const shuffle = <T,>(xs: T[]) => {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const veinState = (vein: string, target: string): NavState => {
  const v = V.get(vein)!;
  return { phase: 'vein', vein, order: shuffle([v.into, ...v.decoys]), target };
};
/** Normalize an arterial position: the end of a road becomes its organ. */
function art(id: string, i: number, target: string): NavState {
  const a = A.get(id)!;
  if (i >= a.junctions.length && a.end && !a.next) return { phase: 'organ', organ: a.end, via: id, target };
  return { phase: 'art', id, i, target };
}

export const LOOP: { label: string; gate?: 'lungs' }[] = [
  { label: 'Tricuspid valve · right ventricle' },
  { label: 'Pulmonic valve · pulmonary trunk' },
  { label: 'Lungs', gate: 'lungs' },
  { label: 'Pulmonary veins · left atrium' },
  { label: 'Mitral valve · left ventricle · aortic valve' },
];

export function startState(target: string): NavState { return { phase: 'loop', k: LOOP.length - 1, target }; }

export function bloodOf(s: NavState): Blood {
  if (s.phase === 'vein' || s.phase === 'via' || s.phase === 'ra') return 'deoxy';
  if (s.phase === 'loop') return s.k <= 2 ? 'deoxy' : 'oxy';
  return 'oxy';
}
/** Name of the road that leads to this state's node. */
export function roadOf(s: NavState): string {
  switch (s.phase) {
    case 'art': return A.get(s.id)!.name;
    case 'organ': return A.get(s.via)!.name;
    case 'vein': return veinName(s.vein);
    case 'via': return veinName(s.vein);
    case 'ra': return veinName(s.via);
    case 'loop': return ['Right atrium', 'Right ventricle', 'Pulmonary artery', 'Pulmonary veins', 'Left atrium · left ventricle'][s.k];
  }
}

export function nodeOf(s: NavState): RNode {
  switch (s.phase) {
    case 'art': {
      const a = A.get(s.id)!;
      if (s.i >= a.junctions.length) { // only roads with `next` get here
        const n = A.get(a.next!)!;
        return { kind: 'pass', label: `Now entering ${n.name}`, ref: `a:${n.id}` };
      }
      const lanes = a.junctions[s.i].map((lane): LaneInfo | null => {
        if (!lane) return null;
        const valid = laneReach(s.id, s.i, lane).has(s.target);
        if (lane.startsWith('@')) {
          const o = O.get(lane.slice(1))!;
          return { label: o.name, ref: `o:${o.id}`, valid, kind: 'organ' };
        }
        if (lane === s.id) return { label: a.name, ref: `a:${a.id}`, valid, kind: 'continue' };
        return { label: A.get(lane)!.name, ref: `a:${lane}`, valid, kind: 'exit' };
      });
      return { kind: 'junction', header: a.name, lanes };
    }
    case 'organ': {
      const o = O.get(s.organ)!;
      return { kind: 'gate', gate: 'organ', label: o.name, ref: `o:${o.id}` };
    }
    case 'vein': {
      const v = V.get(s.vein)!;
      return {
        kind: 'junction', header: `${v.name} empties into…`,
        lanes: s.order.map((id) => ({ label: veinName(id), ref: `v:${id}` as Ref, valid: id === v.into, kind: 'merge' as const })),
      };
    }
    case 'via': return { kind: 'pass', label: `Through the ${s.label.toLowerCase()}` };
    case 'ra': return { kind: 'gate', gate: 'ra', label: 'Right atrium', ref: 'v:ra' };
    case 'loop': {
      const l = LOOP[s.k];
      return l.gate ? { kind: 'gate', gate: 'lungs', label: l.label } : { kind: 'pass', label: l.label };
    }
  }
}

/** Next state after taking lane `lane` (only valid lanes are ever taken). pickTarget runs at the lungs. */
export function advance(s: NavState, lane: number, pickTarget: () => string): NavState {
  switch (s.phase) {
    case 'art': {
      const a = A.get(s.id)!;
      if (s.i >= a.junctions.length) return art(a.next!, 0, s.target);
      const l = a.junctions[s.i][lane]!;
      if (l.startsWith('@')) return { phase: 'organ', organ: l.slice(1), via: s.id, target: s.target };
      return l === s.id ? art(s.id, s.i + 1, s.target) : art(l, 0, s.target);
    }
    case 'organ': return veinState(O.get(s.organ)!.drain, s.target);
    case 'vein': {
      const v = V.get(s.vein)!;
      if (v.into === VEIN_END) return { phase: 'ra', target: s.target, via: s.vein };
      if (v.via) return { phase: 'via', label: v.via, vein: v.into, target: s.target };
      return veinState(v.into, s.target);
    }
    case 'via': return veinState(s.vein, s.target);
    case 'ra': return { phase: 'loop', k: 0, target: s.target };
    case 'loop': {
      if (s.k === 1) return { phase: 'loop', k: 2, target: pickTarget() }; // fare is announced at the lungs
      if (s.k < LOOP.length - 1) return { phase: 'loop', k: s.k + 1, target: s.target };
      return art(ARTERY_ROOT, 0, s.target);
    }
  }
}
