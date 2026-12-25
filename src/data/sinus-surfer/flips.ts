// Sinus Surfer "flip" rounds: the player is handed a drug and picks the strip it is for.
// right = the strip this drug fixes. wrong = strips it clearly does not fix (2 are picked each time).
// Keep wrong strips unambiguous from the ECG alone: never list a rhythm where the drug is ever a fair choice
// (for example, no AF next to verapamil, and no VF next to epinephrine).
// Written from memory; check the "why" lines against UWorld.

import type { DrugId } from './drugs';
import type { RhythmId } from './patients';

export interface Flip {
  drug: DrugId;
  /** Unlocks with the same tiers as patients */
  tier: 1 | 2 | 3;
  right: RhythmId;
  wrong: RhythmId[];
  why: string;
}

export const FLIPS: Flip[] = [
  { drug: 'adenosine', tier: 1, right: 'svt', wrong: ['wpw', 'vf', 'brady'], why: 'A few seconds of AV block breaks an AV-nodal re-entry loop.' },
  { drug: 'magnesium', tier: 1, right: 'torsades', wrong: ['svt', 'chb', 'brady'], why: 'Magnesium is first line for torsades, even when the serum level is normal.' },
  { drug: 'atropine', tier: 1, right: 'brady', wrong: ['svt', 'vt', 'vf'], why: 'Blocking M2 receptors takes the vagal brake off the SA node.' },
  { drug: 'defib', tier: 1, right: 'vf', wrong: ['asys', 'svt', 'brady'], why: 'Unsynchronized shocks are for VF and pulseless VT. Asystole is not shockable.' },
  { drug: 'epi', tier: 1, right: 'asys', wrong: ['svt', 'af', 'torsades'], why: 'Asystole is not shockable: CPR and epinephrine every 3 to 5 minutes.' },
  { drug: 'procainamide', tier: 2, right: 'wpw', wrong: ['torsades', 'lqt', 'chb'], why: 'Procainamide slows the accessory pathway. It also prolongs QT, so it worsens long QT and torsades.' },
  { drug: 'calcium', tier: 2, right: 'hyperk', wrong: ['svt', 'lqt', 'torsades'], why: 'Calcium stabilizes the cardiac membrane in hyperkalemia. It does not lower potassium.' },
  { drug: 'pacing', tier: 2, right: 'chb', wrong: ['vf', 'af', 'svt'], why: 'No atrial beats reach the ventricles in complete block, so pace.' },
  { drug: 'ibutilide', tier: 2, right: 'flutter', wrong: ['torsades', 'lqt', 'chb'], why: 'Ibutilide converts recent flutter and AF. It prolongs QT, so never give it in torsades or long QT.' },
  { drug: 'bicarb', tier: 3, right: 'tca', wrong: ['svt', 'lqt', 'brady'], why: 'Sodium and a higher pH push TCAs off the Na⁺ channel and narrow the QRS.' },
  { drug: 'digifab', tier: 3, right: 'bivt', wrong: ['svt', 'lqt', 'torsades'], why: 'Bidirectional VT is a classic digoxin toxicity rhythm. The Fab fragments bind the drug.' },
];
