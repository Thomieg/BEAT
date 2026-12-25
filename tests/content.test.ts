// Content checks: catch typos and broken links in the medical data before they reach a game.
import { describe, expect, it } from 'vitest';
import { DRUGS, DRUG_GROUPS } from '../src/data/sinus-surfer/drugs';
import { PATIENTS } from '../src/data/sinus-surfer/patients';
import { CARDS } from '../src/data/spark-runner/cards';
import { SCENARIOS, ANSWER_POOLS, ANSWER_CARD } from '../src/data/spark-runner/scenarios';
import { MURMURS, UWORLD_FLAGS, LOCATIONS, RADIATION } from '../src/data/murmur-hero/murmurs';
import { MANEUVERS, MANEUVER_ORDER } from '../src/data/murmur-hero/maneuvers';

const unique = (xs: string[]) => new Set(xs).size === xs.length;

describe('Sinus Surfer', () => {
  it('has unique patient ids', () => expect(unique(PATIENTS.map((p) => p.id))).toBe(true));

  it('only uses drugs that are in the deck', () => {
    for (const p of PATIENTS) {
      for (const id of [p.answer, ...p.distractors, ...Object.keys(p.traps)]) {
        expect(DRUGS, `${p.id} uses ${id}`).toHaveProperty(id);
      }
      expect(p.distractors.length, p.id).toBeGreaterThanOrEqual(2);
      expect(p.distractors, `${p.id} lists its answer as a distractor`).not.toContain(p.answer);
    }
  });

  it('makes every drug the right answer at least once', () => {
    const answers = new Set(PATIENTS.map((p) => p.answer));
    const missing = Object.keys(DRUGS).filter((id) => !answers.has(id as keyof typeof DRUGS));
    expect(missing).toEqual([]);
  });

  it('puts every drug in a known group', () => {
    for (const d of Object.values(DRUGS)) expect(DRUG_GROUPS).toHaveProperty(d.group);
  });
});

describe('Sinus Surfer flip rounds', () => {
  it('never lists a strip the drug could also be right for', async () => {
    const { FLIPS } = await import('../src/data/sinus-surfer/flips');
    expect(unique(FLIPS.map((f) => f.drug))).toBe(true);
    for (const f of FLIPS) {
      expect(DRUGS).toHaveProperty(f.drug);
      expect(f.wrong.length, f.drug).toBeGreaterThanOrEqual(2);
      expect(f.wrong, f.drug).not.toContain(f.right);
      for (const p of PATIENTS) if (f.wrong.includes(p.rhythm)) expect(p.answer, `${f.drug} is right for ${p.id}`).not.toBe(f.drug);
      expect(PATIENTS.some((p) => p.rhythm === f.right && p.answer === f.drug), `${f.drug} should match a ${f.right} patient`).toBe(true);
    }
  });
});

describe('Spark Runner', () => {
  const links = (s: string) => [...s.matchAll(/\[\[([^|\]]+)\|[^\]]+\]\]/g)].map((m) => m[1]);

  it('has unique scenario ids', () => expect(unique(SCENARIOS.map((s) => s.id))).toBe(true));

  it('links only to study cards that exist', () => {
    for (const s of SCENARIOS) for (const q of s.questions) {
      for (const id of links(q.why)) expect(CARDS, `${s.id}: [[${id}|...]]`).toHaveProperty(id);
    }
    for (const id of Object.values(ANSWER_CARD)) expect(CARDS).toHaveProperty(id);
  });

  it('gives every question enough wrong answers', () => {
    for (const s of SCENARIOS) for (const q of s.questions) {
      const own = q.distractors?.length ?? 0;
      const pool = ANSWER_POOLS[q.type]?.length ?? 0;
      expect(own >= 2 || pool >= 3, `${s.id} ${q.type} ${q.question ?? ''}`).toBe(true);
    }
  });

  it('covers every variant when an answer depends on the variant', () => {
    for (const s of SCENARIOS) for (const q of s.questions) {
      if (typeof q.answer === 'object') {
        for (const v of s.variants ?? []) expect(q.answer, `${s.id} variant ${v}`).toHaveProperty(String(v));
      }
    }
  });
});

describe('Murmur Hero', () => {
  it('points at real locations, radiation and confusers', () => {
    for (const [id, m] of Object.entries(MURMURS)) {
      expect(LOCATIONS, id).toHaveProperty(m.loudest);
      if (m.radiates) expect(RADIATION, id).toHaveProperty(m.radiates);
      for (const c of m.confusers) expect(MURMURS, `${id} confuser ${c}`).toHaveProperty(c);
      for (const p of m.pearls) expect(p.wrong.length, `${id}: ${p.q}`).toBe(2);
    }
  });

  it('only uses known maneuvers', () => {
    for (const [id, m] of Object.entries(MURMURS)) {
      for (const k of Object.keys(m.effects)) expect(MANEUVERS, `${id}.${k}`).toHaveProperty(k);
    }
    expect([...MANEUVER_ORDER].sort()).toEqual(Object.keys(MANEUVERS).sort());
  });

  it('flags only facts that exist in the game', () => {
    for (const f of UWORLD_FLAGS) {
      const [m, k] = f.split('.') as [keyof typeof MURMURS, keyof typeof MANEUVERS];
      expect(MURMURS[m]?.effects[k], f).toBeDefined();
    }
  });
});

describe('Sinus Surfer rhythm cards', () => {
  it('has a card for every rhythm a patient can show', async () => {
    const { RHYTHM_CARDS, RHYTHM_ALIAS } = await import('../src/data/sinus-surfer/rhythms');
    for (const p of PATIENTS) {
      const key = (RHYTHM_ALIAS as Record<string, string>)[p.rhythm] ?? p.rhythm;
      expect(RHYTHM_CARDS, `${p.id} → ${p.rhythm}`).toHaveProperty(key);
    }
  });
});

describe('Strip Shredder', () => {
  it('has a diagnosis tag for every rhythm card, with valid wrong tags', async () => {
    const { RHYTHM_CARDS } = await import('../src/data/sinus-surfer/rhythms');
    const { DX } = await import('../src/data/strip-shredder/diagnoses');
    expect(Object.keys(DX).sort()).toEqual(Object.keys(RHYTHM_CARDS).sort());
    for (const [k, d] of Object.entries(DX)) {
      expect(d.confuse.length, k).toBeGreaterThanOrEqual(2);
      expect(d.confuse, `${k} confuses itself`).not.toContain(k);
      expect(unique(d.confuse), k).toBe(true);
      expect(d.short.length, `${k} tag is too long for a phone`).toBeLessThanOrEqual(24);
    }
  });

  it('never offers two tags that share a label', async () => {
    const { DX } = await import('../src/data/strip-shredder/diagnoses');
    expect(unique(Object.values(DX).map((d) => d.short))).toBe(true);
  });
});

describe('Strip Shredder consequences', () => {
  it('only describes real patients and drugs that patient can be offered', async () => {
    const { CONSEQUENCES } = await import('../src/data/strip-shredder/consequences');
    const byId = new Map(PATIENTS.map((p) => [p.id, p]));
    for (const [id, drugs] of Object.entries(CONSEQUENCES)) {
      const p = byId.get(id);
      expect(p, `unknown patient ${id}`).toBeDefined();
      for (const d of Object.keys(drugs)) expect(p!.distractors, `${id}: ${d} is never offered`).toContain(d);
    }
  });
});
