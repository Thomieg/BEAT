// Sinus Surfer drug deck: every antiarrhythmic and rescue drug for Step 1 / Step 2 CK.
// Edit the text freely. Keys (quinidine, procainamide, ...) are ids used by patients.ts, so don't rename them.
// Deck order = the order below.

export interface DrugGroup {
  /** Heading on the drug picker and deck */
  title: string;
  /** Accent color for cards and buttons */
  color: string;
  /** Short label on chips */
  short: string;
}

export interface Drug {
  name: string;
  /** Which group in DRUG_GROUPS */
  group: GroupId;
  /** Mechanism of action, shown on the drug card */
  moa: string;
  /** Uses, toxicities and pearls, shown on the drug card */
  notes: string;
  /** Oral drug (shows a pill icon instead of a vial) */
  oral?: boolean;
}

export const DRUG_GROUPS = {
  IA: { title: "Class IA · Na⁺ block, ↑AP duration", color: "#2c6db3", short: "Class IA" },
  IB: { title: "Class IB · Na⁺ block, ↓AP duration", color: "#13809e", short: "Class IB" },
  IC: { title: "Class IC · strong Na⁺ block, AP unchanged", color: "#5149c4", short: "Class IC" },
  II: { title: "Class II · β-blockers", color: "#b37700", short: "Class II" },
  III: { title: "Class III · K⁺ block, ↑AP duration", color: "#8a35bd", short: "Class III" },
  IV: { title: "Class IV · non-DHP Ca²⁺ blockers", color: "#cf5a14", short: "Class IV" },
  V: { title: "Other antiarrhythmics", color: "#137a5e", short: "Other" },
  RX: { title: "Rescue drugs and antidotes", color: "#c22a6c", short: "Rescue" },
  ZAP: { title: "Electricity", color: "#1d1a18", short: "Shock" }
} satisfies Record<string, DrugGroup>;

export type GroupId = keyof typeof DRUG_GROUPS;

export const DRUGS = {
  quinidine: {
    name: "Quinidine",
    group: "IA",
    moa: "Blocks Na⁺ and K⁺ (and I_to). ↑QRS and ↑QT.",
    notes: "Cinchonism (tinnitus, headache), diarrhea, thrombocytopenia, torsades. Used for Brugada storms and malaria.",
    oral: true
  },
  procainamide: {
    name: "Procainamide",
    group: "IA",
    moa: "Blocks Na⁺ and K⁺. Slows conduction in the accessory pathway.",
    notes: "Drug-induced lupus (slow acetylators, anti-histone), torsades. Drug of choice for AF with WPW."
  },
  disopyramide: {
    name: "Disopyramide",
    group: "IA",
    moa: "Na⁺ and K⁺ block with strong anticholinergic effects.",
    notes: "Negative inotrope, so it worsens HFrEF. Urinary retention, dry mouth. Niche use in HCM.",
    oral: true
  },
  lidocaine: {
    name: "Lidocaine",
    group: "IB",
    moa: "Fast on/off Na⁺ block. Prefers ischemic, depolarized tissue. ↓AP duration.",
    notes: "Ischemic VT, digoxin arrhythmias. CNS toxicity: paresthesias, tremor, seizures."
  },
  mexiletine: {
    name: "Mexiletine",
    group: "IB",
    moa: "Oral lidocaine cousin.",
    notes: "Ventricular arrhythmias, LQT3. GI upset, tremor.",
    oral: true
  },
  flecainide: {
    name: "Flecainide",
    group: "IC",
    moa: "Strong Na⁺ block, slow dissociation, use-dependent. ↑QRS, AP duration unchanged.",
    notes: "Rhythm control in structurally normal hearts. CAST trial: ↑mortality after MI. Contraindicated in structural/ischemic disease.",
    oral: true
  },
  propafenone: {
    name: "Propafenone",
    group: "IC",
    moa: "Strong Na⁺ block plus weak β-blockade.",
    notes: "Same rules as flecainide: normal hearts only. Metallic taste, bronchospasm.",
    oral: true
  },
  metoprolol: {
    name: "Metoprolol",
    group: "II",
    moa: "β1-selective. ↓cAMP, ↓phase 4 slope in SA/AV nodes, ↑PR.",
    notes: "First-line rate control. Bradycardia, AV block, fatigue. Overdose → glucagon."
  },
  esmolol: {
    name: "Esmolol",
    group: "II",
    moa: "β1-selective, IV, half-life ~9 min.",
    notes: "Titratable rate control in the ICU or OR. Also aortic dissection."
  },
  propranolol: {
    name: "Propranolol",
    group: "II",
    moa: "Nonselective β-blocker. ↓peripheral T4→T3.",
    notes: "Thyrotoxic tachycardia, congenital long QT, essential tremor. Bronchospasm, masks hypoglycemia.",
    oral: true
  },
  amiodarone: {
    name: "Amiodarone",
    group: "III",
    moa: "K⁺ block, plus class I, II and IV effects. ↑QT but low torsades risk.",
    notes: "Check PFTs, TFTs, LFTs. Pulmonary fibrosis, hypo/hyperthyroid, hepatotoxicity, corneal deposits, blue-gray skin, photosensitivity. CYP inhibitor (↑warfarin, ↑digoxin)."
  },
  sotalol: {
    name: "Sotalol",
    group: "III",
    moa: "K⁺ block plus nonselective β-blockade.",
    notes: "Torsades (start inpatient, watch QT and renal function), bradycardia.",
    oral: true
  },
  dofetilide: {
    name: "Dofetilide",
    group: "III",
    moa: "Pure I_Kr blocker.",
    notes: "Rhythm control even in HFrEF. Torsades, so 3-day inpatient start with renal dosing.",
    oral: true
  },
  ibutilide: {
    name: "Ibutilide",
    group: "III",
    moa: "IV I_Kr blocker.",
    notes: "Chemical conversion of recent-onset flutter/AF. Torsades risk, monitor 4 h."
  },
  dronedarone: {
    name: "Dronedarone",
    group: "III",
    moa: "Iodine-free amiodarone analogue.",
    notes: "Less thyroid/lung toxicity. Contraindicated in advanced/decompensated HF and permanent AF.",
    oral: true
  },
  verapamil: {
    name: "Verapamil",
    group: "IV",
    moa: "Blocks L-type Ca²⁺ in SA/AV nodes. ↓conduction, ↑PR.",
    notes: "Constipation, gingival hyperplasia, negative inotropy. Never in WPW, VT or decompensated HFrEF. ↑digoxin levels."
  },
  diltiazem: {
    name: "Diltiazem",
    group: "IV",
    moa: "Blocks L-type Ca²⁺ in nodal tissue.",
    notes: "IV rate control for AF/flutter with normal EF. Hypotension, bradycardia, edema."
  },
  adenosine: {
    name: "Adenosine",
    group: "V",
    moa: "A1 agonist → ↑K⁺ efflux, hyperpolarizes AV node. Half-life <10 s.",
    notes: "Flushing, chest burning, bronchospasm, \"sense of doom.\" Blocked by theophylline/caffeine, boosted by dipyridamole."
  },
  digoxin: {
    name: "Digoxin",
    group: "V",
    moa: "Inhibits Na⁺/K⁺-ATPase → ↑Ca²⁺ (inotropy). ↑vagal tone slows AV node.",
    notes: "Toxicity: N/V, yellow-green vision, hyperkalemia, atrial tach with block, bidirectional VT. Worse with hypokalemia, renal failure, verapamil, amiodarone, quinidine."
  },
  magnesium: {
    name: "Magnesium sulfate",
    group: "V",
    moa: "Stabilizes membranes, suppresses early afterdepolarizations.",
    notes: "First-line for torsades even with a normal Mg level. Also helps digoxin toxicity."
  },
  ivabradine: {
    name: "Ivabradine",
    group: "V",
    moa: "Blocks the funny current (I_f) in the SA node, ↓phase 4 slope.",
    notes: "HFrEF in sinus rhythm with HR ≥70 on max β-blocker. Luminous phenomena (phosphenes), bradycardia.",
    oral: true
  },
  atropine: {
    name: "Atropine",
    group: "V",
    moa: "Muscarinic antagonist. Removes vagal brake on SA/AV nodes.",
    notes: "First drug for symptomatic bradycardia. Weak for infranodal block. Dry, hot, dilated pupils."
  },
  epi: {
    name: "Epinephrine",
    group: "RX",
    moa: "α and β agonist. ↑coronary perfusion pressure in CPR.",
    notes: "1 mg IV every 3–5 min in cardiac arrest. Give early in asystole/PEA."
  },
  calcium: {
    name: "Calcium gluconate",
    group: "RX",
    moa: "Raises threshold potential, stabilizes myocardium.",
    notes: "First step in hyperkalemia with ECG changes. Does not lower K⁺."
  },
  digifab: {
    name: "Digoxin immune Fab",
    group: "RX",
    moa: "Antibody fragments that bind digoxin.",
    notes: "Life-threatening digoxin toxicity: arrhythmias, K⁺ >5, end-organ dysfunction."
  },
  bicarb: {
    name: "Sodium bicarbonate",
    group: "RX",
    moa: "Na⁺ load plus alkalinization overcomes Na⁺ channel block.",
    notes: "TCA overdose with QRS >100 ms. Also class IC toxicity."
  },
  glucagon: {
    name: "Glucagon",
    group: "RX",
    moa: "Raises cAMP through its own receptor, bypassing β-receptors.",
    notes: "β-blocker overdose. Causes vomiting, hyperglycemia."
  },
  sync: {
    name: "Synchronized cardioversion",
    group: "ZAP",
    moa: "Shock timed to the R wave.",
    notes: "Unstable tachycardia with a pulse. Timing avoids R-on-T."
  },
  defib: {
    name: "Defibrillation",
    group: "ZAP",
    moa: "Unsynchronized high-energy shock.",
    notes: "Pulseless VT and VF only. Then CPR immediately."
  },
  pacing: {
    name: "Transcutaneous pacing",
    group: "ZAP",
    moa: "External pads capture the ventricle at a set rate.",
    notes: "Unstable bradycardia, Mobitz II, third-degree block. Atropine often fails below the node."
  }
} satisfies Record<string, Drug>;

export type DrugId = keyof typeof DRUGS;
