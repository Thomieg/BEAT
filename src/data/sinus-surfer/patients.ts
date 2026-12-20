// Sinus Surfer patients. Each one is a strip + a vignette, and the player picks the right drug.
// tier 1 is always on; tier 2 unlocks at 5 saves, tier 3 at 14.
// rhythm = which ECG the strip draws (the shapes live in src/games/sinus-surfer/game.ts, see RhythmId below).
// traps = the "why not" text shown in the shift log when the player picks that wrong drug.

import type { DrugId } from './drugs';

/** ECG patterns the strip engine can draw */
export type RhythmId =
  | 'nsr' | 'brady' | 'svt' | 'af' | 'afc' | 'flutter' | 'wpw' | 'vt' | 'bivt' | 'torsades' | 'vf' | 'asys'
  | 'chb' | 'hyperk' | 'tca' | 'bb' | 'lqt' | 'brugada' | 'stach' | 'mat' | 'lvh';

export interface Patient {
  id: string;
  tier: 1 | 2 | 3;
  rhythm: RhythmId;
  /** Rhythm / diagnosis name (hidden if "show rhythm names" is off) */
  name: string;
  story: string;
  bp: string;
  /** Unstable patients get the red alarm styling */
  unstable: boolean;
  /** The right drug */
  answer: DrugId;
  /** Wrong drugs offered next to it (2 are picked each time) */
  distractors: DrugId[];
  /** Explanation shown after the round */
  why: string;
  /** Why each wrong drug is wrong */
  traps: Partial<Record<DrugId, string>>;
}

export const PATIENTS: Patient[] = [
  {
    id: "svt",
    tier: 1,
    rhythm: "svt",
    name: "Narrow-complex SVT (AVNRT)",
    story: "24F, palpitations for 1 hour. Vagal maneuvers failed. Alert and talking.",
    bp: "118/76",
    unstable: false,
    answer: "adenosine",
    distractors: ["lidocaine", "atropine", "defib"],
    why: "Stable, regular, narrow-complex tachycardia after failed vagal maneuvers → adenosine 6 mg rapid IV push (then 12 mg). The brief AV block breaks the re-entry loop.",
    traps: {
      lidocaine: "Class IB acts on ventricular tissue and does nothing to an AV-nodal re-entry loop.",
      atropine: "Atropine speeds the heart up. She is already at 188.",
      defib: "Unsynchronized shocks are only for pulseless VT/VF."
    }
  },
  {
    id: "afrvr",
    tier: 1,
    rhythm: "af",
    name: "Atrial fibrillation with RVR",
    story: "68M, palpitations, normal EF on last echo.",
    bp: "132/84",
    unstable: false,
    answer: "diltiazem",
    distractors: ["adenosine", "atropine", "lidocaine"],
    why: "Stable AF with RVR and a normal EF → rate control with a non-DHP calcium channel blocker (diltiazem) or a β-blocker.",
    traps: {
      adenosine: "AF is not an AV-node re-entry loop, so adenosine only slows it for seconds.",
      atropine: "Atropine would make the ventricular rate even faster.",
      lidocaine: "Lidocaine has no role in atrial arrhythmias."
    }
  },
  {
    id: "afrvr2",
    tier: 1,
    rhythm: "af",
    name: "Atrial fibrillation with RVR",
    story: "71F, palpitations, history of stable angina, normal EF.",
    bp: "138/82",
    unstable: false,
    answer: "metoprolol",
    distractors: ["adenosine", "atropine", "lidocaine"],
    why: "Stable AF with RVR → rate control. With coronary disease a β-blocker like metoprolol does double duty (rate and ischemia).",
    traps: {
      adenosine: "Adenosine cannot convert AF; it only causes a brief pause.",
      atropine: "Atropine would speed the ventricular rate.",
      lidocaine: "Lidocaine has no role in atrial arrhythmias."
    }
  },
  {
    id: "vf",
    tier: 1,
    rhythm: "vf",
    name: "Ventricular fibrillation",
    story: "Collapsed in the hallway. No pulse. CPR in progress.",
    bp: "0/0",
    unstable: true,
    answer: "defib",
    distractors: ["sync", "adenosine", "atropine"],
    why: "Pulseless VF → immediate unsynchronized defibrillation, then 2 minutes of CPR. Epinephrine and amiodarone come after the shocks.",
    traps: {
      sync: "Synchronized mode looks for an R wave to time to. VF has none, so the device may never fire.",
      adenosine: "No pulse, no drug first. Shock.",
      atropine: "Atropine has no role in VF."
    }
  },
  {
    id: "torsades",
    tier: 1,
    rhythm: "torsades",
    name: "Torsades de pointes",
    story: "Started azithromycin and ondansetron yesterday. QTc was 560. Has a pulse.",
    bp: "98/60",
    unstable: false,
    answer: "magnesium",
    distractors: ["amiodarone", "sotalol", "procainamide"],
    why: "Torsades → IV magnesium sulfate, even if serum Mg is normal. Stop the QT-prolonging drugs and correct K⁺.",
    traps: {
      amiodarone: "Amiodarone prolongs the QT further.",
      sotalol: "Sotalol is class III. It prolongs the QT and causes torsades.",
      procainamide: "Class IA prolongs the QT, a classic torsades trigger."
    }
  },
  {
    id: "brady",
    tier: 1,
    rhythm: "brady",
    name: "Symptomatic sinus bradycardia",
    story: "Dizzy, pale, clammy. Normal mental status.",
    bp: "82/50",
    unstable: true,
    answer: "atropine",
    distractors: ["metoprolol", "adenosine", "diltiazem"],
    why: "Symptomatic bradycardia → atropine 1 mg IV first. If it fails: pacing, dopamine or epinephrine.",
    traps: {
      metoprolol: "A β-blocker would slow her further.",
      adenosine: "Adenosine blocks the AV node, the opposite of what she needs.",
      diltiazem: "A nodal Ca²⁺ blocker would slow her further."
    }
  },
  {
    id: "asys",
    tier: 1,
    rhythm: "asys",
    name: "Asystole",
    story: "Unresponsive, no pulse. Flat line confirmed in two leads.",
    bp: "0/0",
    unstable: true,
    answer: "epi",
    distractors: ["defib", "sync", "adenosine"],
    why: "Asystole and PEA are non-shockable → high-quality CPR plus epinephrine 1 mg every 3–5 minutes. Look for the H's and T's.",
    traps: {
      defib: "There is no chaotic electrical activity to reset. Shocking asystole does not work.",
      sync: "Nothing to synchronize to, and asystole is non-shockable anyway.",
      adenosine: "Adenosine blocks the AV node. There is no rhythm to slow."
    }
  },
  {
    id: "vt",
    tier: 1,
    rhythm: "vt",
    name: "Stable monomorphic VT",
    story: "Wide, regular tachycardia. Talking, mild chest discomfort.",
    bp: "120/80",
    unstable: false,
    answer: "amiodarone",
    distractors: ["verapamil", "digoxin", "atropine"],
    why: "Stable monomorphic VT → antiarrhythmic: amiodarone 150 mg IV (procainamide or sotalol are alternatives). Cardiovert if they become unstable.",
    traps: {
      verapamil: "IV verapamil in VT can cause cardiovascular collapse. Never give it for a wide-complex tachycardia.",
      digoxin: "Digoxin does not terminate VT, and its toxicity can cause VT.",
      atropine: "Atropine speeds the heart; this is the wrong direction."
    }
  },
  {
    id: "unstable",
    tier: 1,
    rhythm: "svt",
    name: "Unstable SVT",
    story: "Chest pain, confused, cool and mottled.",
    bp: "72/40",
    unstable: true,
    answer: "sync",
    distractors: ["defib", "atropine", "digoxin"],
    why: "Unstable tachycardia with a pulse (hypotension, altered mental status, chest pain) → synchronized cardioversion now.",
    traps: {
      defib: "With a pulse, always synchronize. An unsynchronized shock can land on the T wave (R-on-T) and cause VF.",
      atropine: "Atropine speeds the heart; this patient is already too fast.",
      digoxin: "Digoxin takes hours to work. This patient has minutes."
    }
  },
  {
    id: "wpw",
    tier: 2,
    rhythm: "wpw",
    name: "Pre-excited AF (WPW)",
    story: "19M with a known delta wave. Irregular, wide, very fast.",
    bp: "110/70",
    unstable: false,
    answer: "procainamide",
    distractors: ["adenosine", "verapamil", "digoxin"],
    why: "AF with WPW → procainamide (or ibutilide), or synchronized cardioversion if unstable. It slows conduction down the accessory pathway itself. Avoid AV nodal blockers (adenosine, β-blockers, CCBs, digoxin) and IV amiodarone.",
    traps: {
      adenosine: "AV nodal blocker: pushes every impulse down the accessory pathway → VF.",
      verapamil: "AV nodal blocker: shunts conduction down the accessory pathway → VF.",
      digoxin: "Digoxin blocks the AV node and shortens the accessory pathway's refractory period → VF."
    }
  },
  {
    id: "afhf",
    tier: 2,
    rhythm: "af",
    name: "AF with RVR in decompensated HFrEF",
    story: "EF 20%, crackles to mid-lung, soft pressure.",
    bp: "94/60",
    unstable: false,
    answer: "digoxin",
    distractors: ["diltiazem", "verapamil", "flecainide"],
    why: "Rate control with low EF and soft BP → digoxin (or IV amiodarone). It slows the AV node and adds inotropy.",
    traps: {
      diltiazem: "Non-DHP Ca²⁺ blockers are negative inotropes and can push decompensated HFrEF into shock.",
      verapamil: "Strong negative inotrope; contraindicated in decompensated HFrEF.",
      flecainide: "Class IC is contraindicated in structural heart disease (CAST trial)."
    }
  },
  {
    id: "hyperk",
    tier: 2,
    rhythm: "hyperk",
    name: "Hyperkalemia (peaked T waves)",
    story: "ESRD, missed two dialysis sessions. K⁺ 7.2.",
    bp: "148/90",
    unstable: false,
    answer: "calcium",
    distractors: ["digoxin", "lidocaine", "sotalol"],
    why: "Hyperkalemia with ECG changes → IV calcium gluconate first to stabilize the myocardium. Then shift K⁺ (insulin + glucose, albuterol) and remove it (dialysis).",
    traps: {
      digoxin: "Digoxin blocks the Na⁺/K⁺-ATPase and raises K⁺ further.",
      lidocaine: "Lidocaine does not protect against hyperkalemic arrhythmias.",
      sotalol: "β-blockade blunts the β2-driven Na⁺/K⁺-ATPase that pulls K⁺ into cells, so serum K⁺ rises."
    }
  },
  {
    id: "flutter",
    tier: 2,
    rhythm: "flutter",
    name: "Atrial flutter, 2:1",
    story: "Sawtooth waves, onset 6 hours ago. Stable, wants it converted today.",
    bp: "128/80",
    unstable: false,
    answer: "ibutilide",
    distractors: ["lidocaine", "adenosine", "atropine"],
    why: "Recent-onset flutter (<48 h) → chemical conversion with ibutilide (class III, IV), or electrical cardioversion. Monitor 4 hours for torsades.",
    traps: {
      lidocaine: "Lidocaine has no atrial effect.",
      adenosine: "Adenosine unmasks the flutter waves for a moment but will not convert flutter.",
      atropine: "Atropine could allow 1:1 conduction at 300/min."
    }
  },
  {
    id: "postmi",
    tier: 2,
    rhythm: "vt",
    name: "VT after acute MI",
    story: "Anterior STEMI yesterday. Recurrent stable VT. Has thyroid disease, so amiodarone is on hold.",
    bp: "112/70",
    unstable: false,
    answer: "lidocaine",
    distractors: ["flecainide", "verapamil", "adenosine"],
    why: "Lidocaine (class IB) binds preferentially to ischemic, depolarized myocardium, which makes it the classic choice for ischemic VT.",
    traps: {
      flecainide: "CAST trial: class IC drugs increase mortality after MI.",
      verapamil: "Verapamil in VT can cause collapse.",
      adenosine: "Adenosine will not terminate ventricular re-entry."
    }
  },
  {
    id: "chb",
    tier: 2,
    rhythm: "chb",
    name: "Third-degree AV block",
    story: "Syncope. P waves march through, unrelated to the wide QRS.",
    bp: "78/44",
    unstable: true,
    answer: "pacing",
    distractors: ["metoprolol", "adenosine", "diltiazem"],
    why: "Unstable complete heart block → transcutaneous pacing (then transvenous). Atropine rarely works when the block is below the AV node.",
    traps: {
      metoprolol: "A β-blocker would worsen the block.",
      adenosine: "Adenosine blocks the AV node further.",
      diltiazem: "A nodal Ca²⁺ blocker would worsen the block."
    }
  },
  {
    id: "thyroid",
    tier: 2,
    rhythm: "af",
    name: "AF with RVR in thyrotoxicosis",
    story: "Heat intolerance, tremor, 8 kg weight loss. TSH undetectable.",
    bp: "150/70",
    unstable: false,
    answer: "propranolol",
    distractors: ["amiodarone", "adenosine", "digoxin"],
    why: "Thyrotoxic AF → propranolol: slows the rate, blunts adrenergic symptoms and reduces peripheral T4→T3 conversion.",
    traps: {
      amiodarone: "Amiodarone is iodine-rich and can cause or worsen thyrotoxicosis.",
      adenosine: "Adenosine cannot convert AF.",
      digoxin: "Digoxin works poorly in high-catecholamine states like thyrotoxicosis."
    }
  },
  {
    id: "digtox",
    tier: 3,
    rhythm: "bivt",
    name: "Digoxin toxicity (bidirectional VT)",
    story: "82F on digoxin, just started verapamil. Nausea, yellow halos around lights. K⁺ 5.9.",
    bp: "96/58",
    unstable: false,
    answer: "digifab",
    distractors: ["calcium", "sync", "verapamil"],
    why: "Life-threatening digoxin toxicity → digoxin immune Fab. Bidirectional VT is the classic dig-tox rhythm. Correct K⁺ and Mg²⁺.",
    traps: {
      calcium: "Classically avoided: extra Ca²⁺ on top of digoxin's Ca²⁺ overload (\"stone heart\").",
      sync: "Cardioversion in digoxin toxicity can trigger refractory VF.",
      verapamil: "Verapamil raised her digoxin level in the first place."
    }
  },
  {
    id: "tca",
    tier: 3,
    rhythm: "tca",
    name: "TCA overdose (wide QRS)",
    story: "Took a bottle of amitriptyline. Dry, flushed, dilated pupils. QRS 140 ms.",
    bp: "86/50",
    unstable: false,
    answer: "bicarb",
    distractors: ["procainamide", "flecainide", "amiodarone"],
    why: "TCAs block fast Na⁺ channels → sodium bicarbonate (Na⁺ load plus alkalinization) narrows the QRS and prevents arrhythmias.",
    traps: {
      procainamide: "Another Na⁺ channel blocker. It worsens the conduction delay.",
      flecainide: "Class IC adds more Na⁺ block.",
      amiodarone: "Amiodarone further slows conduction and prolongs QT."
    }
  },
  {
    id: "bbod",
    tier: 3,
    rhythm: "bb",
    name: "β-blocker overdose",
    story: "Took a handful of her propranolol. Glucose 52.",
    bp: "70/40",
    unstable: true,
    answer: "glucagon",
    distractors: ["digoxin", "diltiazem", "adenosine"],
    why: "β-blocker overdose → glucagon, which raises cAMP through its own receptor. Atropine, fluids and high-dose insulin are also used.",
    traps: {
      digoxin: "Digoxin slows the AV node further.",
      diltiazem: "A Ca²⁺ blocker would deepen the shock.",
      adenosine: "Adenosine blocks the AV node further."
    }
  },
  {
    id: "flec",
    tier: 3,
    rhythm: "afc",
    name: "Paroxysmal AF, normal heart",
    story: "32F, structurally normal heart, rate already controlled. Wants rhythm control.",
    bp: "122/76",
    unstable: false,
    answer: "flecainide",
    distractors: ["verapamil", "digoxin", "adenosine"],
    why: "Rhythm control with no structural or ischemic heart disease → class IC (flecainide, propafenone), the \"pill in the pocket.\" Pair with an AV nodal blocker so flutter cannot conduct 1:1.",
    traps: {
      verapamil: "That is rate control. Her rate is already fine.",
      digoxin: "Rate control, not rhythm control.",
      adenosine: "Adenosine cannot convert AF."
    }
  },
  {
    id: "amiohf",
    tier: 3,
    rhythm: "afc",
    name: "Persistent AF with HFrEF",
    story: "EF 25%, prior MI. Wants to stay in sinus rhythm.",
    bp: "108/68",
    unstable: false,
    answer: "amiodarone",
    distractors: ["flecainide", "propafenone", "dronedarone"],
    why: "Rhythm control with HFrEF or coronary disease → amiodarone or dofetilide. These are the agents that do not raise mortality in a damaged heart.",
    traps: {
      flecainide: "Class IC after MI raises mortality (CAST).",
      propafenone: "Class IC is contraindicated in structural heart disease.",
      dronedarone: "Contraindicated in advanced or recently decompensated HF."
    }
  },
  {
    id: "ivab",
    tier: 3,
    rhythm: "stach",
    name: "Sinus rhythm, HFrEF, HR still high",
    story: "EF 30% on max-dose carvedilol. Sinus rhythm at 84.",
    bp: "110/70",
    unstable: false,
    answer: "ivabradine",
    distractors: ["verapamil", "flecainide", "disopyramide"],
    why: "Ivabradine blocks the funny current (I_f) in the SA node and slows the sinus rate. Indicated when HR ≥70 in sinus rhythm despite a maximal β-blocker.",
    traps: {
      verapamil: "Negative inotrope, avoided in HFrEF.",
      flecainide: "Class IC is contraindicated in structural heart disease.",
      disopyramide: "Negative inotropy and anticholinergic effects worsen HF."
    }
  },
  {
    id: "brugada",
    tier: 3,
    rhythm: "brugada",
    name: "Brugada pattern, VF storm",
    story: "28M from Southeast Asia. Coved ST elevation in V1–V2. Repeated ICD shocks tonight.",
    bp: "118/72",
    unstable: false,
    answer: "quinidine",
    distractors: ["flecainide", "procainamide", "lidocaine"],
    why: "Brugada electrical storm → quinidine (blocks I_to) or isoproterenol. An ICD is the definitive therapy.",
    traps: {
      flecainide: "Na⁺ channel blockers unmask and worsen Brugada (flecainide is used as a provocation test).",
      procainamide: "Procainamide is a Brugada provocation drug.",
      lidocaine: "Lidocaine is not effective for Brugada storms."
    }
  },
  {
    id: "esmolol",
    tier: 2,
    rhythm: "af",
    name: "Post-op AF with RVR in the ICU",
    story: "Day 1 after CABG. BP drifting down. Team wants a rate drip they can switch off within minutes.",
    bp: "104/66",
    unstable: false,
    answer: "esmolol",
    distractors: ["atropine", "adenosine", "lidocaine"],
    why: "Esmolol is IV, β1-selective and has a half-life of about 9 minutes, so it can be titrated and stopped fast if the pressure drops.",
    traps: {
      atropine: "Atropine would speed the ventricular rate.",
      adenosine: "Adenosine cannot convert AF.",
      lidocaine: "Lidocaine has no role in atrial arrhythmias."
    }
  },
  {
    id: "mat",
    tier: 2,
    rhythm: "mat",
    name: "Multifocal atrial tachycardia",
    story: "COPD exacerbation, wheezing. Irregular, with P waves of at least 3 shapes.",
    bp: "128/78",
    unstable: false,
    answer: "verapamil",
    distractors: ["propranolol", "adenosine", "sync"],
    why: "MAT: treat the lung disease first. For rate, use a non-DHP calcium channel blocker like verapamil (or diltiazem). Correct K⁺ and Mg²⁺.",
    traps: {
      propranolol: "Nonselective β-blockade can trigger bronchospasm in COPD.",
      adenosine: "Ineffective in MAT and can cause bronchospasm.",
      sync: "Cardioversion does not work on an automatic rhythm like MAT."
    }
  },
  {
    id: "mexil",
    tier: 3,
    rhythm: "vt",
    name: "Recurrent VT, needs an oral option",
    story: "IV lidocaine stopped his VT storm. The team wants an oral drug from the same class for discharge.",
    bp: "118/74",
    unstable: false,
    answer: "mexiletine",
    distractors: ["flecainide", "verapamil", "adenosine"],
    why: "Mexiletine is the oral class IB cousin of lidocaine. It is used for recurrent ventricular arrhythmias (often added to amiodarone) and for LQT3.",
    traps: {
      flecainide: "Class IC is contraindicated with structural heart disease, which most VT patients have.",
      verapamil: "Verapamil in VT can cause collapse.",
      adenosine: "Adenosine will not suppress ventricular arrhythmias."
    }
  },
  {
    id: "sotalol",
    tier: 3,
    rhythm: "vt",
    name: "Recurrent VT with an ICD",
    story: "45M, prior MI, EF 45%, normal kidneys. Repeated ICD shocks. Wants to avoid long-term amiodarone toxicity.",
    bp: "124/78",
    unstable: false,
    answer: "sotalol",
    distractors: ["flecainide", "verapamil", "adenosine"],
    why: "Sotalol (class III plus β-blockade) suppresses VT and cuts ICD shocks. Start it inpatient and watch the QT and creatinine.",
    traps: {
      flecainide: "Class IC after MI raises mortality (CAST).",
      verapamil: "Verapamil in VT can cause collapse.",
      adenosine: "Adenosine will not suppress VT."
    }
  },
  {
    id: "dofet",
    tier: 3,
    rhythm: "afc",
    name: "Persistent AF with HFrEF",
    story: "EF 30%. Amiodarone caused pulmonary fibrosis. Still wants sinus rhythm.",
    bp: "110/70",
    unstable: false,
    answer: "dofetilide",
    distractors: ["flecainide", "dronedarone", "propafenone"],
    why: "Dofetilide is a pure I_Kr blocker that is safe in HFrEF. It needs a 3-day inpatient start for QT monitoring, dosed by kidney function.",
    traps: {
      flecainide: "Class IC is contraindicated in structural heart disease.",
      dronedarone: "Contraindicated in advanced or recently decompensated HF.",
      propafenone: "Class IC is contraindicated in structural heart disease."
    }
  },
  {
    id: "droned",
    tier: 3,
    rhythm: "afc",
    name: "Paroxysmal AF with CAD, normal EF",
    story: "64M, stable CAD, EF 60%. Amiodarone made him hypothyroid. Wants rhythm control.",
    bp: "130/80",
    unstable: false,
    answer: "dronedarone",
    distractors: ["flecainide", "propafenone", "digoxin"],
    why: "Dronedarone is an iodine-free amiodarone analogue, reasonable for rhythm control in CAD with a preserved EF. Avoid it in advanced HF or permanent AF.",
    traps: {
      flecainide: "Coronary disease rules out class IC (CAST).",
      propafenone: "Coronary disease rules out class IC.",
      digoxin: "Digoxin controls rate, not rhythm."
    }
  },
  {
    id: "diso",
    tier: 3,
    rhythm: "lvh",
    name: "Obstructive HCM, still symptomatic",
    story: "22M with HCM. Exertional syncope and an LVOT gradient despite a full-dose β-blocker.",
    bp: "118/72",
    unstable: false,
    answer: "disopyramide",
    distractors: ["digoxin", "atropine", "adenosine"],
    why: "Disopyramide (class IA) is a strong negative inotrope, which lowers the outflow gradient in obstructive HCM. It is added to a β-blocker.",
    traps: {
      digoxin: "A positive inotrope makes the obstruction worse.",
      atropine: "A faster rate shortens filling and worsens the obstruction.",
      adenosine: "Vasodilation worsens the gradient, and it does nothing long term."
    }
  },
  {
    id: "propaf",
    tier: 3,
    rhythm: "afc",
    name: "Paroxysmal AF, normal heart",
    story: "29M, no heart disease. Gets AF a few times a year. Wants a pill to take when it starts.",
    bp: "124/78",
    unstable: false,
    answer: "propafenone",
    distractors: ["verapamil", "digoxin", "adenosine"],
    why: "Pill in the pocket: a class IC drug (propafenone or flecainide) taken at onset, only in a structurally normal heart, with an AV nodal blocker.",
    traps: {
      verapamil: "That is rate control, not conversion.",
      digoxin: "Rate control, not rhythm control.",
      adenosine: "Adenosine cannot convert AF."
    }
  },
  {
    id: "lqt",
    tier: 3,
    rhythm: "lqt",
    name: "Congenital long QT",
    story: "15F faints when startled by her alarm clock. Uncle died suddenly at 30.",
    bp: "112/70",
    unstable: false,
    answer: "propranolol",
    distractors: ["sotalol", "ibutilide", "quinidine"],
    why: "Congenital long QT → β-blockers (propranolol, nadolol) blunt the adrenergic triggers. ICD if high risk. Avoid QT-prolonging drugs.",
    traps: {
      sotalol: "Sotalol prolongs the QT.",
      ibutilide: "Ibutilide prolongs the QT and causes torsades.",
      quinidine: "Quinidine prolongs the QT."
    }
  }
];
