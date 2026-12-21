// Vasc Taxi map checks: every vessel hangs off a real parent, every organ can be reached and drained.
import { describe, expect, it } from 'vitest';
import { ARTERIES, ARTERY_ROOT, type P3 } from '../src/data/vasc-taxi/arteries';
import { VEINS, CHAMBERS, VEIN_END } from '../src/data/vasc-taxi/veins';
import { ORGANS } from '../src/data/vasc-taxi/organs';
import { reach, endKids, sideKids, supplyPath } from '../src/games/vasc-taxi/route';

const A = new Map(ARTERIES.map((a) => [a.id, a]));
const V = new Map(VEINS.map((v) => [v.id, v]));
const O = new Map(ORGANS.map((o) => [o.id, o]));
const unique = (xs: string[]) => new Set(xs).size === xs.length;

/** Distance from a point to a polyline. */
function distToLine(p: P3, line: P3[]) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1];
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
    const t = Math.max(0, Math.min(1, (ab[0] * ap[0] + ab[1] * ap[1] + ab[2] * ap[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
    best = Math.min(best, Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t));
  }
  return best;
}

describe('Vasc Taxi', () => {
  it('has unique ids', () => {
    expect(unique(ARTERIES.map((a) => a.id))).toBe(true);
    expect(unique(VEINS.map((v) => v.id))).toBe(true);
    expect(unique(ORGANS.map((o) => o.id))).toBe(true);
  });

  it('hangs every vessel off a real parent and points at real organs', () => {
    for (const a of ARTERIES) {
      if (a.id === ARTERY_ROOT) expect(a.from).toBeUndefined();
      else expect(A.has(a.from ?? ''), `${a.id} from ${a.from}`).toBe(true);
      if (a.next) expect(A.has(a.next), `${a.id} next ${a.next}`).toBe(true);
      for (const o of a.organs ?? []) expect(O.has(o), `${a.id} organ ${o}`).toBe(true);
      expect(a.pts.length, a.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('starts every side branch on its parent', () => {
    for (const a of ARTERIES) if (a.o) {
      const parent = A.get(a.from!)!;
      const line = parent.o || !parent.from ? parent.pts : parent.pts; // parent's own points are enough to check
      expect(distToLine(a.o, line), `${a.id} origin is off ${parent.id}`).toBeLessThan(1.2);
    }
  });

  it('ends every vessel in an organ or in vessels that carry on, never both', () => {
    for (const a of ARTERIES) {
      const kids = endKids(a.id).length, organs = (a.organs ?? []).length;
      expect(kids > 0 || organs > 0, `${a.id} is a dead end`).toBe(true);
      expect(kids > 0 && organs > 0, `${a.id} has both an organ and vessels at its end`).toBe(false);
    }
  });

  it('reaches every organ from the aortic valve', () => {
    const all = reach(ARTERY_ROOT);
    expect(ORGANS.map((o) => o.id).filter((id) => !all.has(id))).toEqual([]);
    for (const o of ORGANS) expect(supplyPath(o.id)[0], o.id).toMatch(/^aorta@/);
  });

  it('keeps branch points on a vessel spread out (no two mouths on top of each other)', () => {
    for (const a of ARTERIES) {
      const kids = sideKids(a.id);
      for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
        const p = kids[i].o!, q = kids[j].o!;
        const same = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.05;
        const twins = kids[i].id.slice(2) === kids[j].id.slice(2); // left/right pairs leave from one spot, opposite walls
        if (same) expect(twins, `${kids[i].id} and ${kids[j].id} share a mouth`).toBe(true);
      }
    }
  });

  it('drains every organ back to the right atrium', () => {
    const name = (id: string) => V.get(id)?.name ?? CHAMBERS[id]?.name;
    for (const v of VEINS) {
      expect(name(v.into), `${v.id} into ${v.into}`).toBeTruthy();
      for (const d of v.decoys) expect(name(d), `${v.id} decoy ${d}`).toBeTruthy();
      expect(v.decoys, `${v.id} lists its answer as a decoy`).not.toContain(v.into);
      expect(unique(v.decoys)).toBe(true);
    }
    for (const o of ORGANS) {
      let at = o.drain, steps = 0;
      expect(V.has(at), `${o.id} drain ${at}`).toBe(true);
      while (at !== VEIN_END && steps++ < 12) at = V.get(at)!.into;
      expect(at, `${o.id} never reaches the right atrium`).toBe(VEIN_END);
    }
  });

  it('has organs in tier 1', () => expect(ORGANS.filter((o) => o.tier === 1).length).toBeGreaterThanOrEqual(8));
});
