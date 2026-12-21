// Strip Shredder diagnosis tags. Each rhythm card from Sinus Surfer becomes a tag the surfer can hit.
// short = the text on the tag (keep it under ~24 characters so it fits on a phone).
// confuse = wrong tags that can float next to it. Pick ones a student could mix up but that the strip
// alone can still rule out (for example, never put sinus bradycardia next to β-blocker overdose,
// because both are slow sinus beats and only the story tells them apart).
// Patients, drug answers and "why not" text come from src/data/sinus-surfer/patients.ts.

import type { CardRhythm } from '../sinus-surfer/rhythms';

export interface DxTag {
  short: string;
  confuse: CardRhythm[];
}

export const DX: Record<CardRhythm, DxTag> = {
  nsr: { short: 'Sinus rhythm', confuse: ['af', 'mat', 'chb'] },
  brady: { short: 'Sinus bradycardia', confuse: ['chb', 'asys', 'nsr'] },
  svt: { short: 'SVT (AVNRT)', confuse: ['af', 'vt', 'flutter'] },
  af: { short: 'Atrial fibrillation', confuse: ['mat', 'flutter', 'svt'] },
  flutter: { short: 'Atrial flutter', confuse: ['af', 'svt', 'mat'] },
  wpw: { short: 'Pre-excited AF (WPW)', confuse: ['af', 'vt', 'torsades'] },
  vt: { short: 'Monomorphic VT', confuse: ['svt', 'torsades', 'vf'] },
  bivt: { short: 'Bidirectional VT', confuse: ['vt', 'torsades', 'tca'] },
  torsades: { short: 'Torsades de pointes', confuse: ['vf', 'vt', 'bivt'] },
  vf: { short: 'Ventricular fibrillation', confuse: ['torsades', 'asys', 'vt'] },
  asys: { short: 'Asystole', confuse: ['vf', 'chb', 'brady'] },
  chb: { short: '3rd-degree AV block', confuse: ['brady', 'bb', 'nsr'] },
  hyperk: { short: 'Hyperkalemia', confuse: ['lqt', 'nsr', 'brugada'] },
  tca: { short: 'TCA overdose', confuse: ['vt', 'hyperk', 'svt'] },
  bb: { short: 'β-blocker overdose', confuse: ['chb', 'asys', 'svt'] },
  lqt: { short: 'Long QT', confuse: ['hyperk', 'brugada', 'nsr'] },
  brugada: { short: 'Brugada pattern', confuse: ['hyperk', 'lqt', 'lvh'] },
  mat: { short: 'Multifocal atrial tach', confuse: ['af', 'nsr', 'flutter'] },
  lvh: { short: 'LVH with strain', confuse: ['nsr', 'brugada', 'hyperk'] },
};
