// Spark Runner study cards. Bold links in the log and the "Study cards" deck open these.
// Keys (path, avnode, nsr, ...) are ids: questions link to them with [[id|text]], so don't rename them.
// flag = something to double-check against UWorld; it shows on the card as "Check: ...".

export interface Card {
  title: string;
  /** Section in the deck */
  group: string;
  color: string;
  summary: string;
  points: string[];
  flag?: string;
}

export const CARDS = {
  path: {
    title: "The conduction highway",
    group: "The path",
    color: "#c41e2c",
    summary: "SA node → atria → AV node → bundle of His → right and left bundle branches → Purkinje fibers → ventricular muscle.",
    points: [
      "Speed: Purkinje (~2–4 m/s) > atria (~1 m/s) > ventricles (~0.5 m/s) > AV node (~0.05 m/s). \"Park At Venture Avenue.\"",
      "Bachmann bundle carries the spark from the right atrium to the left atrium.",
      "The fibrous ring between atria and ventricles is an insulator. Normally the AV node is the only door through it.",
      "Ventricles fire septum first (left to right), then apex to base, endocardium to epicardium."
    ],
    flag: "Speeds are approximate textbook values; sources differ."
  },
  avnode: {
    title: "AV node",
    group: "The path",
    color: "#d98a14",
    summary: "The slowest tissue in the heart (~0.05 m/s). Its ~0.1 s delay lets the ventricles fill before they squeeze.",
    points: [
      "Makes most of the PR interval (normal 120–200 ms).",
      "Ca²⁺-dependent action potential, so β-blockers, non-DHP CCBs, digoxin, adenosine and vagal tone slow it.",
      "Blood supply: AV nodal artery, from the right coronary artery in most people (right-dominant). Inferior MI → AV block.",
      "The SA node is also supplied by the RCA in most people (~60%)."
    ]
  },
  pacers: {
    title: "Pacemaker hierarchy",
    group: "The path",
    color: "#2f6fb3",
    summary: "The fastest pacemaker wins and suppresses the others (overdrive suppression). When it fails or is blocked, the next one down escapes.",
    points: [
      "SA node: 60–100/min",
      "AV junction: 40–60/min, narrow QRS (still uses the His–Purkinje highway)",
      "Ventricles (Purkinje/muscle): 20–40/min, wide QRS (cell-to-cell spread)"
    ],
    flag: "Some sources give 30–40/min for ventricular escape."
  },
  ecgmap: {
    title: "ECG ↔ where the spark is",
    group: "The path",
    color: "#1d1a18",
    summary: "Each piece of the ECG is a place on the path.",
    points: [
      "P wave: atria depolarize.",
      "PR interval (120–200 ms): atria + AV node delay + His–Purkinje. His–Purkinje conduction makes no visible wave.",
      "QRS (< 120 ms): ventricular muscle depolarizes. Atrial repolarization hides inside it.",
      "ST segment: plateau (phase 2). T wave: ventricles repolarize.",
      "Lead II looks along the normal current (SA node → apex), so P and QRS point up. V1 sits over the right ventricle."
    ]
  },
  nsr: {
    title: "Normal sinus rhythm",
    group: "Sinus",
    color: "#1f7a4a",
    summary: "Rate 60–100, an upright P before every QRS in II, PR 120–200 ms, QRS < 120 ms.",
    points: ["The spark takes the full highway every beat."]
  },
  brady: {
    title: "Sinus bradycardia",
    group: "Sinus",
    color: "#1f7a4a",
    summary: "Sinus rhythm under 60/min: normal P before every QRS, just slow.",
    points: [
      "Causes: athletes, sleep, β-blockers and CCBs, hypothyroidism, inferior MI, raised ICP (Cushing reflex).",
      "Symptomatic: atropine first, then pacing (or a dopamine/epinephrine drip)."
    ]
  },
  first: {
    title: "1st-degree AV block",
    group: "AV blocks",
    color: "#d98a14",
    summary: "PR > 200 ms, fixed, and every P conducts.",
    points: [
      "The spark just crawls longer in the AV node. Nothing drops.",
      "Causes: high vagal tone (athletes), β-blockers, CCBs, digoxin, inferior MI, acute rheumatic fever, Lyme disease.",
      "Benign and asymptomatic: no treatment."
    ]
  },
  mob1: {
    title: "Mobitz I (Wenckebach)",
    group: "AV blocks",
    color: "#d98a14",
    summary: "PR gets longer each beat until a P wave fails to conduct; then it resets.",
    points: [
      "Grouped beating. The R–R interval shortens before the drop.",
      "Block is usually in the AV node itself.",
      "Causes: inferior MI (RCA), AV nodal blockers, high vagal tone (athletes, sleep).",
      "Usually benign. If symptomatic: atropine, which works because the block is nodal."
    ]
  },
  mob2: {
    title: "Mobitz II",
    group: "AV blocks",
    color: "#c41e2c",
    summary: "PR stays the same, then a P wave suddenly fails to conduct.",
    points: [
      "Block is below the AV node (His–Purkinje), often with a wide QRS.",
      "Can progress to complete heart block without warning.",
      "Treatment: permanent pacemaker. Atropine rarely helps because the block is below the node."
    ]
  },
  third: {
    title: "3rd-degree (complete) heart block",
    group: "AV blocks",
    color: "#c41e2c",
    summary: "P waves and QRS complexes march independently; the atrial rate is faster than the ventricular rate.",
    points: [
      "No spark crosses. A backup pacemaker below the block escapes: narrow at 40–60 = junctional, wide at 20–40 = ventricular.",
      "Cannon a waves: the atria sometimes squeeze against a closed tricuspid valve.",
      "Causes: MI, conduction-system degeneration, drugs, Lyme disease, infiltrative disease.",
      "Treatment: pacing (transcutaneous now, permanent pacemaker after). Lyme carditis often recovers with IV ceftriaxone."
    ]
  },
  rbbb: {
    title: "Right bundle branch block",
    group: "Bundles and pathways",
    color: "#2f6fb3",
    summary: "QRS ≥ 120 ms with rSR′ \"bunny ears\" in V1 and a wide slurred S in I and V6.",
    points: [
      "The right ventricle fires late, cell to cell from the left.",
      "Can be normal. Also: right heart strain (PE, cor pulmonale), ASD, after cardiac surgery.",
      "Wide splitting of S2: the pulmonic valve closes late.",
      "MaRRoW: M in V1, W in V6."
    ]
  },
  lbbb: {
    title: "Left bundle branch block",
    group: "Bundles and pathways",
    color: "#2f6fb3",
    summary: "QRS ≥ 120 ms, deep broad S in V1, broad notched R in I, aVL and V6.",
    points: [
      "The left ventricle fires late, cell to cell from the right.",
      "Usually means disease: ischemic heart disease, long-standing hypertension, aortic stenosis, cardiomyopathy.",
      "Paradoxical splitting of S2: A2 lands after P2.",
      "WiLLiaM: W in V1, M in V6.",
      "New LBBB with chest pain: treat as a possible MI and use the Sgarbossa criteria."
    ],
    flag: "Older teaching calls any new LBBB a STEMI equivalent; current guidance uses Sgarbossa. Check UWorld."
  },
  wpw: {
    title: "Wolff–Parkinson–White",
    group: "Bundles and pathways",
    color: "#7a3fb0",
    summary: "Short PR (< 120 ms), delta wave (slurred QRS upstroke) and a wide QRS.",
    points: [
      "An accessory pathway (bundle of Kent) skips the AV node, so part of the ventricle fires early and slowly through muscle.",
      "Risks: AVRT, and AF that races down the pathway → VF.",
      "Pre-excited AF: avoid AV nodal blockers (adenosine, β-blockers, non-DHP CCBs, digoxin). Give procainamide; cardiovert if unstable.",
      "Definitive: catheter ablation of the pathway.",
      "Linked to Ebstein anomaly."
    ],
    flag: "Some sources list ibutilide alongside procainamide for pre-excited AF."
  },
  junc: {
    title: "Junctional escape rhythm",
    group: "Escapes and ectopics",
    color: "#2f6fb3",
    summary: "Narrow QRS at 40–60/min with no P waves (or an inverted P just before or after the QRS).",
    points: [
      "The AV junction takes over when the SA node fails (sinus arrest, sick sinus) or its sparks are blocked.",
      "Narrow because the spark still rides the His–Purkinje highway."
    ]
  },
  vesc: {
    title: "Ventricular escape rhythm",
    group: "Escapes and ectopics",
    color: "#2f6fb3",
    summary: "Wide, slow QRS at 20–40/min with no P waves (idioventricular rhythm).",
    points: [
      "The last backup: a ventricular focus fires when everything above it fails.",
      "Wide because the spark spreads cell to cell through muscle.",
      "Never suppress it with lidocaine or amiodarone; it is keeping the patient alive. Pace."
    ]
  },
  pvc: {
    title: "Premature ventricular contraction",
    group: "Escapes and ectopics",
    color: "#7a3fb0",
    summary: "Early, wide, bizarre QRS with no P wave, a T wave pointing the opposite way, then a full compensatory pause.",
    points: [
      "Ectopic focus in the ventricle; slow cell-to-cell spread makes it wide.",
      "The sinus P still comes on time but lands in refractory tissue, so the next normal beat arrives right on schedule.",
      "Usually benign. Triggers: caffeine, stimulants, stress, hypokalemia, hypomagnesemia, ischemia."
    ]
  },
  pac: {
    title: "Premature atrial contraction",
    group: "Escapes and ectopics",
    color: "#7a3fb0",
    summary: "An early P wave with a different shape, followed by a normal narrow QRS.",
    points: [
      "Ectopic focus in the atria fires before the SA node.",
      "The SA node gets reset, so the pause is not fully compensatory.",
      "Usually benign: caffeine, alcohol, stress."
    ]
  },
  flutter: {
    title: "Atrial flutter",
    group: "Atrial",
    color: "#c41e2c",
    summary: "Sawtooth flutter waves at ~300/min, best seen in II, III and aVF; often 2:1 block → ventricular rate ~150.",
    points: [
      "A macro re-entry loop runs around the tricuspid annulus in the right atrium.",
      "The AV node blocks every other wave (2:1) or more (4:1 → ~75).",
      "Treat like AF: rate control and anticoagulation. Definitive: ablation of the cavotricuspid isthmus."
    ]
  },
  af: {
    title: "Atrial fibrillation",
    group: "Atrial",
    color: "#c41e2c",
    summary: "Irregularly irregular rhythm with no P waves.",
    points: [
      "Chaotic atrial activity (350–600/min), often triggered from the pulmonary veins.",
      "The AV node lets through random impulses → irregular QRS.",
      "Stasis in the left atrial appendage → stroke risk.",
      "Rate control (β-blocker or non-DHP CCB) plus anticoagulation by CHA₂DS₂-VASc; rhythm control in some."
    ]
  }
} satisfies Record<string, Card>;

export type CardId = keyof typeof CARDS;
