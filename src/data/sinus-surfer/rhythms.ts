// Sinus Surfer rhythm cards. Tapping a rhythm name in the shift log (or on the game-over screen,
// or in the deck's "ECG rhythms" section) opens its card with a live strip drawn by the game's ECG engine.
// Keys match the rhythm ids in patients.ts. afc and stach reuse another card (see RHYTHM_ALIAS).

import type { RhythmId } from './patients';

export interface RhythmCard {
  title: string;
  /** One line under the title */
  tagline: string;
  /** What to look for on the strip */
  ecg: string[];
  /** Causes and associations */
  causes: string[];
  /** Mechanism and Step 1 facts */
  step1: string[];
  /** Step 2 CK management */
  step2: string[];
  /** Something to double-check against UWorld; shown as "Check: ..." */
  flag?: string;
}

/** Rhythms that share another rhythm's card */
export const RHYTHM_ALIAS = { afc: 'af', stach: 'nsr' } as const satisfies Partial<Record<RhythmId, RhythmId>>;

export type CardRhythm = Exclude<RhythmId, keyof typeof RHYTHM_ALIAS>;

export const RHYTHM_CARDS: Record<CardRhythm, RhythmCard> = {
  nsr: {
    title: 'Normal sinus rhythm',
    tagline: 'The SA node is pacing and every beat takes the normal path.',
    ecg: ['Rate 60–100, regular', 'Upright P wave before every QRS in lead II', 'PR 120–200 ms, QRS under 120 ms', 'QTc under about 440 ms (men) or 460 ms (women)'],
    causes: ['Normal. A sinus rate that stays at 70 or more on a full-dose β-blocker in HFrEF is the ivabradine setup.'],
    step1: [
      'SA node sits in the right atrium near the SVC opening. Its artery usually comes off the RCA.',
      'Phase 4 is the funny current (I_f, HCN channels): a slow Na⁺ leak that sets the rate.',
      'Sympathetic β1 → ↑cAMP → steeper phase 4 → faster. Vagal ACh opens K⁺ channels → slower.',
    ],
    step2: ['Nothing to treat. Ivabradine slows the sinus rate in HFrEF (EF ≤35%, HR ≥70 on a maximal β-blocker).'],
  },
  brady: {
    title: 'Sinus bradycardia',
    tagline: 'Normal sinus beats, just under 60 a minute.',
    ecg: ['Rate under 60, regular', 'Normal P before every QRS, normal PR', 'Narrow QRS'],
    causes: [
      'High vagal tone: athletes, sleep, vasovagal',
      'Drugs: β-blockers, non-DHP CCBs, digoxin, amiodarone',
      'Hypothyroidism, hypothermia, hyperkalemia',
      'Inferior MI (RCA supplies the SA and AV nodes)',
      '↑ICP: Cushing triad (hypertension, bradycardia, irregular breathing)',
      'Sick sinus syndrome in the elderly',
    ],
    step1: ['Vagal ACh → M2 receptors → opens K⁺ channels and lowers cAMP in the SA node → flatter phase 4.'],
    step2: [
      'No symptoms: no treatment.',
      'Symptomatic (hypotension, confusion, chest pain, heart failure): atropine 1 mg IV every 3–5 min, up to 3 mg.',
      'Atropine fails: transcutaneous pacing, or a dopamine or epinephrine drip. Stop the offending drug.',
    ],
  },
  svt: {
    title: 'AVNRT (narrow-complex SVT)',
    tagline: 'A re-entry loop inside the AV node fires the ventricles 150–250 times a minute.',
    ecg: ['Regular, narrow QRS, rate about 150–250', 'No visible P waves: they hide in the QRS', 'Sometimes a pseudo-R′ in V1 (the retrograde P)', 'Starts and stops suddenly'],
    causes: ['Most common paroxysmal SVT, often in young women', 'Triggers: caffeine, alcohol, stress, stimulants'],
    step1: [
      'The AV node has a slow and a fast pathway. A premature beat goes down one and back up the other, round and round.',
      'AVRT is the other big SVT: the loop uses an accessory pathway (WPW).',
      'Adenosine: A1 receptor → K⁺ efflux → hyperpolarizes the AV node → transient block breaks the loop. Half-life under 10 s.',
    ],
    step2: [
      'Unstable: synchronized cardioversion.',
      'Stable: vagal maneuvers (modified Valsalva, carotid massage if no bruit) → adenosine 6 mg rapid IV push, then 12 mg.',
      'Still going: IV diltiazem, verapamil or a β-blocker.',
      'Cure for recurrent episodes: catheter ablation of the slow pathway.',
      'Theophylline and caffeine blunt adenosine. Dipyridamole and a heart transplant make it stronger.',
    ],
  },
  af: {
    title: 'Atrial fibrillation',
    tagline: 'Chaotic atria; the AV node lets random impulses through.',
    ecg: ['Irregularly irregular R–R intervals', 'No P waves, just a wavy fibrillatory baseline', 'Narrow QRS', 'Rapid ventricular response (RVR) when the rate is over about 100–110'],
    causes: [
      'Hypertension (most common risk factor), age, obesity, sleep apnea',
      'Heart disease: CAD, heart failure, mitral stenosis (rheumatic), left atrial enlargement',
      'Hyperthyroidism (check TSH), alcohol ("holiday heart"), PE, sepsis, post-op (cardiac surgery)',
    ],
    step1: [
      'Ectopic firing from the pulmonary vein sleeves in the left atrium plus many wandering re-entry wavelets, 350–600/min.',
      'No atrial kick → stasis in the left atrial appendage → thrombus → embolic stroke.',
      'Fast rates for weeks can cause tachycardia-induced cardiomyopathy.',
    ],
    step2: [
      'Unstable: synchronized cardioversion.',
      'Rate control: β-blocker or diltiazem. Low EF or soft BP: digoxin or IV amiodarone.',
      'Stroke prevention by CHA₂DS₂-VASc (≥2 in men, ≥3 in women): a DOAC. Warfarin for a mechanical valve or moderate to severe mitral stenosis.',
      'Cardioversion: if onset over 48 h (or unknown), anticoagulate 3 weeks first or get a TEE, then 4 weeks after.',
      'Rhythm control: flecainide or propafenone in a normal heart; amiodarone or dofetilide with structural disease; catheter ablation (pulmonary vein isolation).',
    ],
  },
  flutter: {
    title: 'Atrial flutter',
    tagline: 'One big re-entry loop circling the tricuspid valve at about 300 a minute.',
    ecg: [
      'Sawtooth flutter waves about 300/min, negative in II, III and aVF',
      'Regular ventricular rate, usually 150 (2:1) or 75 (4:1)',
      'A regular rate of exactly 150 should make you think flutter',
    ],
    causes: ['COPD, heart failure, after heart surgery, alcohol; overlaps with AF'],
    step1: [
      'Typical flutter: macro re-entry in the right atrium through the cavotricuspid isthmus.',
      'Adenosine or vagal maneuvers slow the AV node and unmask the flutter waves, but do not convert it.',
      'Class IC drugs slow the flutter rate and can allow 1:1 conduction, so pair them with an AV nodal blocker.',
    ],
    step2: [
      'Rate control and anticoagulation follow the AF rules.',
      'Convert: synchronized cardioversion (works at low energy) or ibutilide (watch for torsades for 4 h).',
      'Cure: catheter ablation of the cavotricuspid isthmus.',
    ],
  },
  wpw: {
    title: 'Pre-excited AF (WPW)',
    tagline: 'AF racing down an accessory pathway that skips the AV node.',
    ecg: [
      'Irregularly irregular and very fast, sometimes over 250/min',
      'Wide QRS whose width and shape change beat to beat',
      'Delta waves: a slurred QRS upstroke instead of a sharp one',
      'Baseline WPW in sinus rhythm: short PR (<120 ms), delta wave, wide QRS',
    ],
    causes: [
      'Accessory pathway (bundle of Kent) present from birth',
      'Associations: Ebstein anomaly (maternal lithium), hypertrophic cardiomyopathy',
    ],
    step1: [
      'The pathway bypasses the AV node and does not slow down at fast rates, so AF can conduct nearly 1:1 → VF and sudden death.',
      'Each QRS is a fusion beat: part pathway (early, slurred delta), part AV node. More pathway = wider.',
      'Orthodromic AVRT (down the AV node, up the pathway) is the most common WPW tachycardia and is narrow.',
    ],
    step2: [
      'Unstable: synchronized cardioversion.',
      'Stable: procainamide (or ibutilide), which slows the pathway itself.',
      'Avoid AV nodal blockers, "ABCD": adenosine, β-blockers, calcium channel blockers, digoxin. Avoid IV amiodarone too.',
      'Definitive: catheter ablation of the pathway.',
    ],
  },
  vt: {
    title: 'Monomorphic ventricular tachycardia',
    tagline: 'A ventricular focus or scar loop takes over: wide, fast and regular.',
    ecg: [
      '3 or more wide beats (QRS ≥120 ms) in a row, over 100/min, all the same shape',
      'Clues that prove VT: AV dissociation, capture beats, fusion beats, precordial concordance',
      'Wide-complex tachycardia + structural heart disease = VT until proven otherwise',
    ],
    causes: ['Scar from an old MI (re-entry around the scar), acute ischemia', 'Cardiomyopathy, low K⁺ or Mg²⁺, QT-prolonging and pro-arrhythmic drugs'],
    step1: ['Re-entry around scar is the classic mechanism. Lidocaine (class IB) binds ischemic, depolarized tissue best.'],
    step2: [
      'Pulseless: defibrillate (ACLS).',
      'Pulse but unstable: synchronized cardioversion.',
      'Stable: amiodarone 150 mg IV over 10 min, or procainamide or sotalol. Lidocaine for ischemic VT.',
      'Never give verapamil or diltiazem for a wide-complex tachycardia.',
      'Long term: ICD for survivors or a low EF; sotalol, amiodarone or mexiletine to cut shocks.',
    ],
  },
  bivt: {
    title: 'Bidirectional VT',
    tagline: 'The QRS axis flips every beat: up, down, up, down.',
    ecg: ['Wide-ish complexes that alternate direction beat to beat', 'Regular, usually 140–180/min'],
    causes: [
      'Digoxin toxicity (the classic cause)',
      'Catecholaminergic polymorphic VT (CPVT): RyR2 mutation, exercise or emotion in children',
    ],
    step1: [
      'Digoxin blocks the Na⁺/K⁺-ATPase → more intracellular Ca²⁺ → delayed afterdepolarizations (triggered beats).',
      'Toxicity is pushed by hypokalemia, kidney failure, and drugs that raise the level: verapamil, amiodarone, quinidine.',
      'Other dig-tox clues: nausea, yellow-green vision, hyperkalemia (acute), atrial tachycardia with AV block.',
      'Scooped ST segments ("digoxin effect") mean the drug is on board, not toxicity.',
    ],
    step2: [
      'Digoxin immune Fab for ventricular arrhythmias, K⁺ over 5, end-organ damage, or very high levels.',
      'Correct K⁺ and Mg²⁺. Avoid cardioversion if you can (it can trigger refractory VF).',
    ],
    flag: 'Calcium in digoxin toxicity: classically avoided ("stone heart"), though newer data suggest it may be safe.',
  },
  torsades: {
    title: 'Torsades de pointes',
    tagline: 'Polymorphic VT that twists around the baseline, born from a long QT.',
    ecg: ['QRS amplitude grows and shrinks, twisting around the baseline', 'Rate about 200–250', 'Long QT on the beats before it, often a short-long-short trigger'],
    causes: [
      'IKr-blocking drugs: class IA and III antiarrhythmics, macrolides, fluoroquinolones, haloperidol, TCAs, citalopram, ondansetron, methadone',
      'Low K⁺, Mg²⁺ or Ca²⁺; bradycardia; congenital long QT',
    ],
    step1: ['Prolonged repolarization → early afterdepolarizations (phase 2–3) → triggered beats → torsades.'],
    step2: [
      'IV magnesium sulfate 2 g, even with a normal Mg level.',
      'Stop the culprit drugs, keep K⁺ above 4.',
      'Recurrent: overdrive pacing or isoproterenol (speeding the heart shortens the QT).',
      'Pulseless or unstable: defibrillate. It is polymorphic, so a synchronized shock can\'t lock on.',
    ],
  },
  vf: {
    title: 'Ventricular fibrillation',
    tagline: 'No organized beat at all. No pulse, no output.',
    ecg: ['Chaotic, irregular waves with no QRS, P or T', 'Coarse at first, fine later (fine VF can look like asystole)'],
    causes: ['Acute MI or ischemia (most common cause of sudden cardiac death)', 'Cardiomyopathy, untreated VT or torsades, pre-excited AF, electrocution, commotio cordis'],
    step1: ['Many re-entry wavelets at once; the ventricles quiver instead of contracting.'],
    step2: [
      'CPR plus an unsynchronized shock as fast as possible, then 2 minutes of CPR between checks.',
      'Epinephrine 1 mg every 3–5 min after the 2nd shock. Amiodarone 300 mg (then 150 mg) or lidocaine after the 3rd.',
      'After ROSC: targeted temperature management, cath lab if STEMI. ICD for survivors without a reversible cause.',
    ],
  },
  asys: {
    title: 'Asystole',
    tagline: 'Flat line. Non-shockable.',
    ecg: ['No electrical activity', 'Confirm in 2 leads and check the gain: fine VF can hide as a flat line'],
    causes: [
      "H's: hypovolemia, hypoxia, H⁺ (acidosis), hypo/hyperkalemia, hypothermia",
      "T's: tension pneumothorax, tamponade, toxins, thrombosis (PE), thrombosis (coronary)",
    ],
    step1: ['Same algorithm as pulseless electrical activity (PEA): there is nothing to shock.'],
    step2: [
      'High-quality CPR, epinephrine 1 mg as soon as possible and every 3–5 min.',
      'Find and treat the H\'s and T\'s. No shocks. Atropine is no longer in the arrest algorithm.',
    ],
  },
  chb: {
    title: 'Third-degree (complete) heart block',
    tagline: 'Atria and ventricles beat on their own; nothing crosses the AV junction.',
    ecg: [
      'P waves march out regularly; QRS complexes march out slower; no relationship (AV dissociation)',
      'Narrow escape at 40–60 = junctional; wide escape at 20–40 = ventricular',
    ],
    causes: [
      'Fibrosis of the conduction system in the elderly',
      'MI: inferior (AV node, often temporary) or anterior (below the node, worse)',
      'Lyme disease, sarcoidosis, amyloidosis, endocarditis with aortic root abscess',
      'Drugs: β-blockers, CCBs, digoxin. Neonatal: maternal anti-Ro/SSA (lupus)',
    ],
    step1: ['Exam: cannon a waves (atria squeeze against a closed tricuspid valve), variable S1, slow pulse.'],
    step2: [
      'Unstable: transcutaneous pacing now (atropine rarely works below the node), then transvenous, then a permanent pacemaker.',
      'Lyme carditis: IV ceftriaxone and temporary pacing; it usually resolves.',
    ],
  },
  hyperk: {
    title: 'Hyperkalemia',
    tagline: 'Too much K⁺: peaked T waves first, a sine wave last.',
    ecg: [
      'Tall, narrow, peaked T waves',
      'Then: long PR, flat or lost P waves',
      'Then: wide QRS → sine wave → VF or asystole',
    ],
    causes: [
      'Kidney failure, missed dialysis',
      'Drugs: ACE inhibitors, ARBs, spironolactone, TMP-SMX, heparin, β-blockers, digoxin toxicity, succinylcholine',
      'Cell breakdown: rhabdomyolysis, tumor lysis, hemolysis, burns or crush. DKA and insulin deficiency',
      'Pseudohyperkalemia: a hemolyzed sample',
    ],
    step1: ['High outside K⁺ makes the resting potential less negative → Na⁺ channels inactivate → slower conduction.'],
    step2: [
      'ECG changes: IV calcium gluconate first (stabilizes the membrane, does not lower K⁺).',
      'Shift K⁺ in: insulin with glucose, albuterol, bicarbonate if acidotic.',
      'Remove K⁺: loop diuretic, binders (patiromer, sodium zirconium cyclosilicate), dialysis.',
    ],
  },
  tca: {
    title: 'TCA overdose (Na⁺-channel blockade)',
    tagline: 'Sinus tachycardia with a wide QRS.',
    ecg: [
      'Sinus tachycardia',
      'QRS over 100 ms (seizure risk) or over 160 ms (ventricular arrhythmia risk)',
      'Tall terminal R wave in aVR, deep S in I and aVL (right axis of the terminal QRS)',
      'Long QT; can degrade into VT or VF',
    ],
    causes: ['TCAs (amitriptyline), plus other Na⁺ blockers: class IA and IC drugs, cocaine, diphenhydramine'],
    step1: [
      'TCAs block fast Na⁺ channels (wide QRS), muscarinic receptors (dry, flushed, dilated pupils, retention, fever), α1 (hypotension) and H1 (sedation).',
      '"3 Cs": convulsions, coma, cardiotoxicity.',
    ],
    step2: [
      'Sodium bicarbonate for QRS over 100 ms, ventricular arrhythmias or hypotension (target pH about 7.5).',
      'Benzodiazepines for seizures. Avoid physostigmine, flumazenil and class IA or IC drugs.',
    ],
  },
  bb: {
    title: 'β-blocker overdose',
    tagline: 'Slow sinus rate with a long PR.',
    ecg: ['Sinus bradycardia', 'PR over 200 ms (1st-degree AV block), can progress to higher blocks', 'Propranolol can widen the QRS; sotalol can prolong the QT'],
    causes: ['β-blocker ingestion. Calcium channel blocker overdose looks the same but with hyperglycemia'],
    step1: [
      'Hypoglycemia (especially in children), bronchospasm, hypotension.',
      'Propranolol is lipophilic and membrane-stabilizing: seizures and a wide QRS.',
      'Glucagon has its own receptor that raises cAMP, bypassing the blocked β-receptor.',
    ],
    step2: [
      'Atropine and IV fluids, then glucagon.',
      'High-dose insulin with glucose, calcium, vasopressors, pacing. Lipid emulsion or ECMO if refractory.',
    ],
  },
  lqt: {
    title: 'Long QT',
    tagline: 'Repolarization takes too long, setting the stage for torsades.',
    ecg: ['QTc over 440 ms (men) or 460 ms (women); over 500 ms is high risk', 'The T wave ends past halfway to the next R', 'Broad or notched T waves'],
    causes: [
      'Congenital: Romano-Ward (autosomal dominant, heart only); Jervell and Lange-Nielsen (autosomal recessive, with deafness)',
      'LQT1 (KCNQ1): exercise, swimming. LQT2 (KCNH2/hERG): startle, alarm clocks, postpartum. LQT3 (SCN5A): events at rest or asleep',
      'Acquired: QT-prolonging drugs, low K⁺/Mg²⁺/Ca²⁺, hypothermia, hypothyroidism, anorexia',
    ],
    step1: ['Most congenital forms are K⁺ channel loss of function (slower repolarization). LQT3 is Na⁺ channel gain of function.'],
    step2: [
      'β-blocker (propranolol or nadolol). Avoid QT-prolonging drugs; keep K⁺ and Mg²⁺ normal.',
      'ICD after cardiac arrest or syncope despite a β-blocker. Mexiletine helps LQT3.',
    ],
  },
  brugada: {
    title: 'Brugada pattern',
    tagline: 'Coved ST elevation in V1–V2 and a risk of VF in sleep.',
    ecg: ['Shown in V1: type 1 "coved" ST elevation ≥2 mm sloping down into an inverted T wave', 'Looks like an incomplete RBBB', 'Fever and Na⁺ blockers make it show up'],
    causes: [
      'SCN5A Na⁺ channel loss of function, autosomal dominant',
      'More common in men and in Southeast Asia',
      'Unmasked by fever, flecainide, procainamide (both used as provocation tests), cocaine, TCAs, alcohol',
    ],
    step1: ['Less Na⁺ current in the right ventricular outflow tract → early repolarization there → ST elevation and VF.'],
    step2: [
      'ICD for prior cardiac arrest or arrhythmic syncope (the definitive treatment).',
      'Treat fever fast. Avoid Na⁺ blockers.',
      'Electrical storm: isoproterenol or quinidine.',
    ],
  },
  mat: {
    title: 'Multifocal atrial tachycardia',
    tagline: 'Many atrial pacemakers firing in turn.',
    ecg: ['Rate over 100, irregular', 'At least 3 different P-wave shapes with varying PR intervals', 'Flat baseline between P waves (unlike AF)'],
    causes: ['COPD exacerbation and hypoxia (classic)', 'Pulmonary hypertension, low K⁺ or Mg²⁺, theophylline'],
    step1: ['Increased automaticity in several atrial sites, driven by hypoxia, stretch and catecholamines.'],
    step2: [
      'Treat the lung disease; correct K⁺ and Mg²⁺.',
      'Rate control: verapamil or diltiazem (or a β1-selective blocker if no bronchospasm).',
      'Cardioversion and antiarrhythmics don\'t work on an automatic rhythm.',
    ],
  },
  lvh: {
    title: 'LVH with strain (HCM)',
    tagline: 'Huge voltage from a thick left ventricle.',
    ecg: [
      'Tall QRS voltage (Sokolow-Lyon: S in V1 + R in V5 or V6 ≥35 mm)',
      'ST depression and asymmetric T-wave inversion in the lateral leads ("strain")',
      'HCM extras: deep, narrow "dagger" Q waves laterally; giant T inversions in apical HCM',
    ],
    causes: ['Hypertension (most common), aortic stenosis, HCM, coarctation, athletic heart'],
    step1: [
      'HCM: autosomal dominant sarcomere mutation (β-myosin heavy chain, myosin-binding protein C). Asymmetric septal hypertrophy and systolic anterior motion of the mitral leaflet.',
      'A leading cause of sudden cardiac death in young athletes. Associated with Friedreich ataxia.',
    ],
    step2: [
      'Symptomatic obstructive HCM: β-blocker or verapamil first; add disopyramide or mavacamten.',
      'Refractory: septal myectomy or alcohol septal ablation. ICD if high risk.',
      'Avoid dehydration, diuretics, vasodilators and digoxin.',
    ],
  },
};
