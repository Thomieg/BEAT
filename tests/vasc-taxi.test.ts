// Vasc Taxi road map checks: every road leads somewhere, every organ can be reached and drained.
import { describe, expect, it } from 'vitest';
import { ARTERIES, ARTERY_ROOT } from '../src/data/vasc-taxi/arteries';
import { VEINS, CHAMBERS, VEIN_END } from '../src/data/vasc-taxi/veins';
import { ORGANS } from '../src/data/vasc-taxi/organs';

const A = new Map(ARTERIES.map((a) => [a.id, a]));
const V = new Map(VEINS.map((v) => [v.id, v]));
const O = new Map(ORGANS.map((o) => [o.id, o]));
const unique = (xs: string[]) => new Set(xs).size === xs.length;

/** Organs reachable from position (artery, junction index). */
function reach(id: string, i = 0, seen = new Set<string>()): Set<string> {
  const out = new Set<string>();
  const key = `${id}#${i}`;
  if (seen.has(key)) return out;
  seen.add(key);
  const a = A.get(id)!;
  if (i < a.junctions.length) {
    for (const lane of a.junctions[i]) {
      if (!lane) continue;
      if (lane.startsWith('@')) out.add(lane.slice(1));
      else if (lane === id) reach(id, i + 1, seen).forEach((o) => out.add(o));
      else reach(lane, 0, seen).forEach((o) => out.add(o));
    }
  } else {
    if (a.end) out.add(a.end);
    if (a.next) reach(a.next, 0, seen).forEach((o) => out.add(o));
  }
  return out;
}

describe('Vasc Taxi', () => {
  it('has unique ids', () => {
    expect(unique(ARTERIES.map((a) => a.id))).toBe(true);
    expect(unique(VEINS.map((v) => v.id))).toBe(true);
    expect(unique(ORGANS.map((o) => o.id))).toBe(true);
  });

  it('only points lanes at real arteries and organs', () => {
    for (const a of ARTERIES) {
      for (const j of a.junctions) {
        expect(j.filter(Boolean).length, `${a.id} needs 2+ open lanes`).toBeGreaterThanOrEqual(2);
        for (const lane of j) {
          if (!lane || lane === a.id) continue;
          if (lane.startsWith('@')) expect(O.has(lane.slice(1)), `${a.id} → ${lane}`).toBe(true);
          else expect(A.has(lane), `${a.id} → ${lane}`).toBe(true);
        }
      }
      if (a.end) expect(O.has(a.end), `${a.id} end ${a.end}`).toBe(true);
      if (a.next) expect(A.has(a.next), `${a.id} next ${a.next}`).toBe(true);
    }
  });

  it('ends every road: a last junction without "keep going", or an organ, or a next road', () => {
    for (const a of ARTERIES) {
      const last = a.junctions[a.junctions.length - 1];
      const continues = !last || last.includes(a.id);
      if (continues) expect(Boolean(a.end || a.next), a.id).toBe(true);
      else expect(Boolean(a.end || a.next), `${a.id} has an unreachable end`).toBe(false);
      for (const j of a.junctions.slice(0, -1)) expect(j, `${a.id} middle junction must keep going`).toContain(a.id);
    }
  });

  it('reaches every organ from the aortic valve', () => {
    const all = reach(ARTERY_ROOT);
    expect(ORGANS.map((o) => o.id).filter((id) => !all.has(id))).toEqual([]);
  });

  it('makes every sign a real choice (open lanes lead to different organs)', () => {
    // Left/right twins may share organs (either side is accepted), but no two lanes may be identical.
    for (const a of ARTERIES) a.junctions.forEach((j, i) => {
      const open = j.filter((l): l is string => Boolean(l));
      const sets = open.map((lane) => lane.startsWith('@') ? [lane.slice(1)] : [...(lane === a.id ? reach(a.id, i + 1) : reach(lane))].sort());
      for (let x = 0; x < open.length; x++) for (let y = x + 1; y < open.length; y++) {
        const twins = open[x].slice(2) === open[y].slice(2) && /^[lr]-/.test(open[x]) && /^[lr]-/.test(open[y]);
        if (!twins) expect(sets[x].join(), `${a.id} junction ${i}: ${open[x]} vs ${open[y]}`).not.toBe(sets[y].join());
      }
    });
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
