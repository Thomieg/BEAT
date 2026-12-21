// Strip Shredder: what happens on the monitor when the player rides into a wrong drug.
// Keyed by patient id (src/data/sinus-surfer/patients.ts), then by one of that patient's distractors.
// rhythm = the strip it turns into (a shape from src/shared/ecg.ts); bp = the new blood pressure.
// note = one short line on what the player sees and why. Leave a drug out when nothing visible happens:
// the game then just shows the "why not" text from patients.ts.
// flag = a point to check against UWorld; it shows in the game.

import type { DrugId } from '../sinus-surfer/drugs';
import type { StripRhythm } from '../../shared/ecg';

export interface Consequence {
  rhythm?: StripRhythm;
  bp?: string;
  note: string;
  flag?: string;
}

const VF_FROM_SHOCK: Consequence = { rhythm: 'vf', bp: '0/0', note: 'An unsynchronized shock landed on the T wave (R-on-T) and threw an organized rhythm into VF.' };
const WPW_VF: Consequence = { rhythm: 'vf', bp: '0/0', note: 'Blocking the AV node sent every impulse down the accessory pathway, and the ventricles went into VF.' };
const IC_IN_SICK_HEART: Consequence = { rhythm: 'vt', bp: '76/48', note: 'Class IC in a scarred or failing heart is proarrhythmic (CAST trial): new VT.' };
const CCB_SHOCK: Consequence = { bp: '62/34', note: 'Nondihydropyridine CCBs are negative inotropes. The pressure crashed.' };

export const CONSEQUENCES: Record<string, Partial<Record<DrugId, Consequence>>> = {
  svt: { defib: VF_FROM_SHOCK },
  unstable: { defib: VF_FROM_SHOCK },
  vf: { sync: { rhythm: 'vf', bp: '0/0', note: 'Synchronized mode waits for an R wave that VF never makes, so no shock fired.' } },
  asys: { defib: { rhythm: 'asys', bp: '0/0', note: 'Nothing happened. Asystole has no rhythm to reset, so shocking it does nothing.' } },
  torsades: {
    amiodarone: { rhythm: 'vf', bp: '0/0', note: 'It lengthened the QT even more, and torsades degenerated into VF.' },
    sotalol: { rhythm: 'vf', bp: '0/0', note: 'It lengthened the QT even more, and torsades degenerated into VF.' },
    procainamide: { rhythm: 'vf', bp: '0/0', note: 'It lengthened the QT even more, and torsades degenerated into VF.' },
  },
  brady: {
    metoprolol: { rhythm: 'bb', bp: '64/38', note: 'The β-blocker slowed the sinus node and AV node even more.' },
    diltiazem: { rhythm: 'bb', bp: '62/36', note: 'The CCB slowed the sinus node and AV node even more.' },
    adenosine: { rhythm: 'asys', bp: '0/0', note: 'Adenosine blocked the AV node outright: a long pause of asystole.' },
  },
  vt: { verapamil: { ...CCB_SHOCK, note: 'Verapamil in VT: no effect on the ventricular circuit, but the negative inotropy crashed the pressure.' } },
  postmi: {
    flecainide: { rhythm: 'vf', bp: '0/0', note: 'Class IC after an MI is proarrhythmic (CAST trial): the VT degenerated into VF.' },
    verapamil: { ...CCB_SHOCK, note: 'Verapamil in VT: no effect on the ventricular circuit, but the negative inotropy crashed the pressure.' },
  },
  mexil: { flecainide: { rhythm: 'vf', bp: '0/0', note: 'Class IC in a scarred heart is proarrhythmic (CAST trial): the VT degenerated into VF.' }, verapamil: CCB_SHOCK },
  sotalol: { flecainide: { rhythm: 'vf', bp: '0/0', note: 'Class IC in a scarred heart is proarrhythmic (CAST trial): the VT degenerated into VF.' }, verapamil: CCB_SHOCK },
  wpw: { adenosine: WPW_VF, verapamil: WPW_VF, digoxin: WPW_VF },
  afhf: {
    diltiazem: { bp: '68/40', note: 'Diltiazem in decompensated HFrEF: the negative inotropy tipped the patient into cardiogenic shock.' },
    verapamil: { bp: '66/38', note: 'Verapamil in decompensated HFrEF: the negative inotropy tipped the patient into cardiogenic shock.' },
    flecainide: IC_IN_SICK_HEART,
  },
  amiohf: { flecainide: IC_IN_SICK_HEART, propafenone: IC_IN_SICK_HEART },
  dofet: { flecainide: IC_IN_SICK_HEART, propafenone: IC_IN_SICK_HEART },
  droned: { flecainide: IC_IN_SICK_HEART, propafenone: IC_IN_SICK_HEART },
  ivab: {
    verapamil: { bp: '74/46', note: 'Verapamil in HFrEF depresses contractility: the pressure fell and the failure got worse.' },
    flecainide: IC_IN_SICK_HEART,
  },
  chb: {
    metoprolol: { rhythm: 'asys', bp: '0/0', note: 'The β-blocker suppressed the slow escape rhythm that was keeping the patient alive.' },
    diltiazem: { rhythm: 'asys', bp: '0/0', note: 'The CCB suppressed the slow escape rhythm that was keeping the patient alive.' },
  },
  tca: {
    procainamide: { rhythm: 'vt', bp: '70/40', note: 'Another Na⁺-channel blocker widened the QRS further, into VT.' },
    flecainide: { rhythm: 'vt', bp: '70/40', note: 'Another Na⁺-channel blocker widened the QRS further, into VT.' },
  },
  bbod: { diltiazem: { rhythm: 'bb', bp: '52/28', note: 'Adding a CCB to a β-blocker overdose: even slower, and the pressure fell further.' } },
  brugada: {
    flecainide: { rhythm: 'vf', bp: '0/0', note: 'Na⁺-channel blockers unmask Brugada: the ST rose further, then VF.' },
    procainamide: { rhythm: 'vf', bp: '0/0', note: 'Na⁺-channel blockers unmask Brugada: the ST rose further, then VF.' },
  },
  lqt: {
    sotalol: { rhythm: 'torsades', bp: '0/0', note: 'A QT-prolonging drug on top of long QT: torsades de pointes.' },
    ibutilide: { rhythm: 'torsades', bp: '0/0', note: 'A QT-prolonging drug on top of long QT: torsades de pointes.' },
    quinidine: { rhythm: 'torsades', bp: '0/0', note: 'A QT-prolonging drug on top of long QT: torsades de pointes.' },
  },
  mat: { sync: { rhythm: 'mat', note: 'Nothing changed. MAT comes from several automatic foci, not a re-entry loop, so cardioversion can\'t reset it.' } },
  diso: { digoxin: { bp: '78/50', note: 'A positive inotrope in obstructive HCM squeezed the outflow tract tighter, and the pressure fell.' } },
};
