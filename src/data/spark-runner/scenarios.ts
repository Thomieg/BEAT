// Spark Runner patients and questions.
// tier 1 is on from the start, tier 2 unlocks at 5 saves, tier 3 at 12. The first 3 saves only ask "name the rhythm" (type R).
// In "why" text, [[cardId|words]] makes a bold link that opens that study card (see cards.ts).

import type { CardId } from './cards';

export type QuestionType = 'R' | 'L' | 'P' | 'N' | 'K';

/** Header label and color for each question type */
export const QUESTION_TYPES: Record<QuestionType, { label: string; color: string }> = {
  R: { label: "Name the rhythm", color: "#1d1a18" },
  L: { label: "Where is the trouble?", color: "#d98a14" },
  P: { label: "Who's pacing the ventricles?", color: "#2f6fb3" },
  N: { label: "Next step?", color: "#1f7a4a" },
  K: { label: "Quick link", color: "#7a3fb0" }
};

/**
 * Wrong-answer pools by question type. A question without its own distractors draws
 * 2 wrong answers from its type's pool.
 */
export const ANSWER_POOLS: Partial<Record<QuestionType, string[]>> = {
  R: [
    "Normal sinus rhythm",
    "Sinus bradycardia",
    "1st-degree AV block",
    "Mobitz I (Wenckebach)",
    "Mobitz II",
    "3rd-degree (complete) block",
    "Right bundle branch block",
    "Left bundle branch block",
    "WPW (pre-excitation)",
    "Junctional escape rhythm",
    "Ventricular escape rhythm",
    "PVC",
    "PAC",
    "Atrial flutter",
    "Atrial fibrillation"
  ],
  L: [
    "SA node",
    "AV node",
    "Below the AV node (His–Purkinje)",
    "Right bundle branch",
    "Left bundle branch",
    "Accessory pathway (bundle of Kent)",
    "Ectopic focus in the ventricle",
    "Ectopic focus in the atria",
    "Re-entry loop around the tricuspid valve",
    "Pulmonary vein triggers (left atrium)"
  ],
  P: ["SA node (60–100)", "AV junction (40–60)", "Ventricles (20–40)"],
  N: [
    "No treatment needed",
    "Atropine",
    "Permanent pacemaker",
    "Catheter ablation of the pathway",
    "Procainamide; avoid AV nodal blockers",
    "Rate control + anticoagulation",
    "Check K⁺ and Mg²⁺, reassure"
  ]
};

/** When a player gets one of these answers wrong, the log links the matching study card. */
export const ANSWER_CARD: Record<string, CardId> = {
  "Normal sinus rhythm": "nsr",
  "Sinus bradycardia": "brady",
  "1st-degree AV block": "first",
  "Mobitz I (Wenckebach)": "mob1",
  "Mobitz II": "mob2",
  "3rd-degree (complete) block": "third",
  "Right bundle branch block": "rbbb",
  "Left bundle branch block": "lbbb",
  "WPW (pre-excitation)": "wpw",
  "Junctional escape rhythm": "junc",
  "Ventricular escape rhythm": "vesc",
  PVC: "pvc",
  PAC: "pac",
  "Atrial flutter": "flutter",
  "Atrial fibrillation": "af",
  "SA node": "pacers",
  "AV node": "avnode",
  "Below the AV node (His–Purkinje)": "mob2",
  "Right bundle branch": "rbbb",
  "Left bundle branch": "lbbb",
  "Accessory pathway (bundle of Kent)": "wpw",
  "Ectopic focus in the ventricle": "pvc",
  "Ectopic focus in the atria": "pac",
  "Re-entry loop around the tricuspid valve": "flutter",
  "Pulmonary vein triggers (left atrium)": "af",
  "SA node (60–100)": "pacers",
  "AV junction (40–60)": "junc",
  "Ventricles (20–40)": "vesc",
  "AV node delay": "avnode",
  "Paradoxical splitting": "lbbb",
  "Wide splitting (late P2)": "rbbb",
  "Lyme disease (Borrelia)": "third",
  "Cannon a waves": "third",
  "Ebstein anomaly": "wpw",
  "Right coronary artery": "avnode"
};

/** Rhythm generators the heart map + strip engine knows (in src/games/spark-runner/game.ts) */
export type RhythmId =
  | 'nsr' | 'brady' | 'first' | 'mob1' | 'mob2' | 'third' | 'rbbb' | 'lbbb' | 'wpw' | 'junc' | 'vesc' | 'pvc' | 'pac' | 'flutter' | 'af';

/** Heart-map marks drawn for a scenario ('' = none) */
export type Mark = '' | 'swell' | 'hiswall' | 'avwall' | 'rcut' | 'lcut' | 'kent' | 'loop' | 'chaos';

export interface Question {
  type: QuestionType;
  /** Extra line of vignette shown before the question */
  setup?: string;
  /** Custom question text (otherwise the type's label is used) */
  question?: string;
  /** Right answer. An object picks the answer by the scenario's variant (e.g. junctional vs ventricular escape). */
  answer: string | Record<string, string>;
  distractors?: string[];
  /** Explanation. [[cardId|text]] makes a study-card link. */
  why: string;
  /** Only ask this question when the scenario rolled this variant */
  onlyVariant?: number | string;
}

export interface Scenario {
  id: string;
  tier: 1 | 2 | 3;
  rhythm: RhythmId;
  /** Possible variants, e.g. conduction ratios [3, 4] or escape type ['j', 'v'] */
  variants?: (number | string)[];
  mark: Mark;
  /** One is picked at random */
  story: string[];
  questions: Question[];
}

export const SCENARIOS: Scenario[] = [
  {
    id: "nsr",
    tier: 1,
    rhythm: "nsr",
    mark: "",
    story: ["Routine physical. Feels great.", "Pre-op clearance, no complaints."],
    questions: [
      {
        type: "R",
        answer: "Normal sinus rhythm",
        distractors: ["Sinus bradycardia", "1st-degree AV block"],
        why: "P before every QRS, PR 120–200 ms, narrow QRS, rate 60–100. The spark takes the full [[path|highway]]."
      },
      {
        type: "P",
        answer: "SA node (60–100)",
        why: "The [[pacers|SA node]] is the fastest pacemaker, so it sets the pace and keeps the backups quiet."
      },
      {
        type: "K",
        question: "What makes the flat PR segment?",
        answer: "AV node delay",
        distractors: ["Atrial repolarization", "Ventricular depolarization"],
        why: "The [[avnode|AV node]] holds the spark ~0.1 s so the ventricles can fill. Atrial repolarization hides inside the QRS ([[ecgmap|ECG map]])."
      }
    ]
  },
  {
    id: "brady",
    tier: 1,
    rhythm: "brady",
    mark: "",
    story: ["Marathon runner, resting.", "Asleep on telemetry."],
    questions: [
      {
        type: "R",
        answer: "Sinus bradycardia",
        distractors: ["Normal sinus rhythm", "Junctional escape rhythm"],
        why: "P before every QRS, normal PR, rate under 60. Same highway, slower SA node ([[brady|sinus brady]])."
      },
      {
        type: "N",
        setup: "Dizzy and hypotensive, HR 42.",
        answer: "Atropine",
        distractors: ["Permanent pacemaker", "No treatment needed"],
        why: "Symptomatic [[brady|sinus bradycardia]]: atropine first (blocks vagal slowing of the SA and AV nodes), then pacing."
      }
    ]
  },
  {
    id: "first",
    tier: 1,
    rhythm: "first",
    mark: "swell",
    story: ["On metoprolol. No symptoms.", "Fit 24-year-old rower."],
    questions: [
      {
        type: "R",
        answer: "1st-degree AV block",
        distractors: ["Mobitz I (Wenckebach)", "Normal sinus rhythm"],
        why: "Every P conducts, but the PR is fixed and over 200 ms. The spark crawls extra long in the [[avnode|AV node]] and never drops."
      },
      {
        type: "L",
        answer: "AV node",
        distractors: ["Below the AV node (His–Purkinje)", "SA node"],
        why: "A long, fixed PR means a slow [[avnode|AV node]]."
      },
      {
        type: "N",
        answer: "No treatment needed",
        distractors: ["Permanent pacemaker", "Atropine"],
        why: "[[first|1st-degree block]] is benign. β-blockers, CCBs, digoxin and vagal tone are common causes."
      }
    ]
  },
  {
    id: "mob1",
    tier: 1,
    rhythm: "mob1",
    variants: [3, 4],
    mark: "swell",
    story: ["Found on a routine ECG.", "Overnight telemetry, asleep."],
    questions: [
      {
        type: "R",
        answer: "Mobitz I (Wenckebach)",
        distractors: ["Mobitz II", "1st-degree AV block"],
        why: "PR grows each beat until one P drops, then resets. The spark gets slower in the [[avnode|AV node]] until it gives up."
      },
      {
        type: "L",
        answer: "AV node",
        distractors: ["Below the AV node (His–Purkinje)", "Right bundle branch"],
        why: "Progressive PR lengthening is classic [[avnode|AV nodal]] fatigue ([[mob1|Wenckebach]])."
      },
      {
        type: "N",
        setup: "No symptoms at all.",
        answer: "No treatment needed",
        distractors: ["Permanent pacemaker", "Procainamide; avoid AV nodal blockers"],
        why: "Asymptomatic [[mob1|Wenckebach]] is benign. Atropine only if symptomatic."
      },
      {
        type: "K",
        setup: "Day 2 after an inferior MI.",
        question: "Which artery usually feeds the AV node?",
        answer: "Right coronary artery",
        distractors: ["Left anterior descending", "Left circumflex"],
        why: "The AV nodal artery comes off the RCA in most (right-dominant) hearts, so inferior MI → [[avnode|AV nodal]] block."
      }
    ]
  },
  {
    id: "mob2",
    tier: 1,
    rhythm: "mob2",
    variants: [3, 4],
    mark: "hiswall",
    story: ["74 years old, two fainting spells this week.", "Light-headed on the stairs."],
    questions: [
      {
        type: "R",
        answer: "Mobitz II",
        distractors: ["Mobitz I (Wenckebach)", "3rd-degree (complete) block"],
        why: "PR stays fixed, then a P suddenly drops. The spark gets through the AV node fine and hits a wall below it ([[mob2|Mobitz II]])."
      },
      {
        type: "L",
        answer: "Below the AV node (His–Purkinje)",
        distractors: ["AV node", "SA node"],
        why: "[[mob2|Mobitz II]] is infranodal, which is why it is dangerous."
      },
      {
        type: "N",
        answer: "Permanent pacemaker",
        distractors: ["No treatment needed", "Atropine"],
        why: "[[mob2|Mobitz II]] can jump to complete block. Pace it; atropine acts on the node, not below it."
      }
    ]
  },
  {
    id: "third",
    tier: 1,
    rhythm: "third",
    variants: ["j", "v"],
    mark: "avwall",
    story: ["Syncope. Slow, regular pulse.", "Found confused, pulse in the 30s–40s."],
    questions: [
      {
        type: "R",
        answer: "3rd-degree (complete) block",
        distractors: ["Mobitz II", "Mobitz I (Wenckebach)"],
        why: "P waves and QRS complexes ignore each other. No spark crosses; a backup below the block keeps the ventricles going ([[third|complete block]])."
      },
      {
        type: "P",
        answer: { j: "AV junction (40–60)", v: "Ventricles (20–40)" },
        why: "Narrow escape at 40–60 = [[junc|AV junction]]; wide escape at 20–40 = [[vesc|ventricular]] focus ([[pacers|hierarchy]])."
      },
      {
        type: "N",
        answer: "Permanent pacemaker",
        distractors: ["No treatment needed", "Atropine"],
        why: "[[third|Complete block]] needs pacing: transcutaneous now, permanent after."
      },
      {
        type: "K",
        setup: "Camper in July. Expanding red rash, now fainting.",
        question: "Most likely cause?",
        answer: "Lyme disease (Borrelia)",
        distractors: ["Acute rheumatic fever", "Rocky Mountain spotted fever"],
        why: "Lyme carditis causes AV block, often reversible with IV ceftriaxone ([[third|complete block]])."
      },
      {
        type: "K",
        question: "What do the neck veins show?",
        answer: "Cannon a waves",
        distractors: ["Kussmaul sign", "Prominent v waves"],
        why: "The atria sometimes contract against a closed tricuspid valve ([[third|AV dissociation]])."
      }
    ]
  },
  {
    id: "rbbb",
    tier: 2,
    rhythm: "rbbb",
    mark: "rcut",
    story: ["Incidental finding in a healthy 30-year-old.", "Sudden dyspnea after a long flight."],
    questions: [
      {
        type: "R",
        answer: "Right bundle branch block",
        distractors: ["Left bundle branch block", "WPW (pre-excitation)"],
        why: "Wide QRS with rSR′ in V1. The right bundle is cut, so the RV fires late, cell to cell from the left ([[rbbb|RBBB]])."
      },
      {
        type: "L",
        answer: "Right bundle branch",
        distractors: ["Left bundle branch", "Accessory pathway (bundle of Kent)"],
        why: "Late RV, terminal R′ in V1: [[rbbb|right bundle]]."
      },
      {
        type: "K",
        question: "How does S2 split?",
        answer: "Wide splitting (late P2)",
        distractors: ["Paradoxical splitting", "Fixed splitting"],
        why: "The RV fires late, so the pulmonic valve closes late ([[rbbb|RBBB]]). [[lbbb|LBBB]] gives paradoxical splitting."
      }
    ]
  },
  {
    id: "lbbb",
    tier: 2,
    rhythm: "lbbb",
    mark: "lcut",
    story: ["Long-standing hypertension, short of breath.", "Known aortic stenosis."],
    questions: [
      {
        type: "R",
        answer: "Left bundle branch block",
        distractors: ["Right bundle branch block", "Ventricular escape rhythm"],
        why: "Wide QRS with a deep broad S in V1. The left bundle is cut, so the LV fires late, cell to cell from the right ([[lbbb|LBBB]])."
      },
      {
        type: "L",
        answer: "Left bundle branch",
        distractors: ["Right bundle branch", "Ectopic focus in the ventricle"],
        why: "Late LV, deep wide S in V1: [[lbbb|left bundle]]."
      },
      {
        type: "K",
        question: "How does S2 split?",
        answer: "Paradoxical splitting",
        distractors: ["Wide splitting (late P2)", "Fixed splitting"],
        why: "The LV fires late, so A2 lands after P2 and the split narrows on inspiration ([[lbbb|LBBB]])."
      },
      {
        type: "K",
        question: "V1 / V6 mnemonic for this block?",
        answer: "WiLLiaM: W in V1, M in V6",
        distractors: ["MaRRoW: M in V1, W in V6", "Sawtooth in II, III, aVF"],
        why: "WiLLiaM = LBBB, MaRRoW = RBBB ([[lbbb|LBBB]])."
      }
    ]
  },
  {
    id: "wpw",
    tier: 2,
    rhythm: "wpw",
    mark: "kent",
    story: ["Teen with episodes of a racing heart.", "Palpitations since childhood."],
    questions: [
      {
        type: "R",
        answer: "WPW (pre-excitation)",
        distractors: ["1st-degree AV block", "Left bundle branch block"],
        why: "Short PR, delta wave, wide QRS. A second spark skips the AV node through the bundle of Kent and fires the ventricle early ([[wpw|WPW]])."
      },
      {
        type: "L",
        answer: "Accessory pathway (bundle of Kent)",
        distractors: ["AV node", "Left bundle branch"],
        why: "The [[wpw|accessory pathway]] crosses the fibrous ring that normally insulates atria from ventricles."
      },
      {
        type: "N",
        setup: "Now in fast, irregular, wide-complex AF.",
        question: "Drug choice?",
        answer: "Procainamide; avoid AV nodal blockers",
        distractors: ["Rate control + anticoagulation", "Atropine"],
        why: "Blocking the AV node pushes more AF down the pathway → VF. Use procainamide; cardiovert if unstable ([[wpw|WPW]])."
      },
      {
        type: "N",
        question: "Definitive fix?",
        answer: "Catheter ablation of the pathway",
        distractors: ["Permanent pacemaker", "No treatment needed"],
        why: "Burn the [[wpw|bundle of Kent]] and the shortcut is gone."
      },
      {
        type: "K",
        question: "Congenital heart link?",
        answer: "Ebstein anomaly",
        distractors: ["Tetralogy of Fallot", "Coarctation of the aorta"],
        why: "Ebstein anomaly (low tricuspid valve) is classically linked to [[wpw|WPW]]."
      }
    ]
  },
  {
    id: "junc",
    tier: 2,
    rhythm: "junc",
    mark: "",
    story: ["Sick sinus syndrome, light-headed.", "Sinus node went quiet on telemetry."],
    questions: [
      {
        type: "R",
        answer: "Junctional escape rhythm",
        distractors: ["Ventricular escape rhythm", "Sinus bradycardia"],
        why: "Narrow QRS at 40–60 with no P waves. The SA node stopped and the [[junc|AV junction]] took over."
      },
      {
        type: "P",
        answer: "AV junction (40–60)",
        why: "Narrow and 40–60 = [[junc|AV junction]], the second pacemaker in the [[pacers|hierarchy]]."
      }
    ]
  },
  {
    id: "vesc",
    tier: 2,
    rhythm: "vesc",
    mark: "",
    story: ["Barely responsive, weak pulse.", "Pulse 32, confused."],
    questions: [
      {
        type: "R",
        answer: "Ventricular escape rhythm",
        distractors: ["Junctional escape rhythm", "PVC"],
        why: "Wide, slow (20–40), no P waves. Only a [[vesc|ventricular focus]] is left firing."
      },
      {
        type: "P",
        answer: "Ventricles (20–40)",
        why: "Wide and 20–40 = [[vesc|ventricular escape]], the last backup in the [[pacers|hierarchy]]."
      },
      {
        type: "N",
        answer: "Pacing (transcutaneous, then permanent)",
        distractors: ["Lidocaine to suppress the wide beats", "No treatment needed"],
        why: "Never suppress an escape rhythm; it is the only thing working ([[vesc|ventricular escape]])."
      }
    ]
  },
  {
    id: "pvc",
    tier: 2,
    rhythm: "pvc",
    variants: [3, 4],
    mark: "",
    story: [
      "Feels skipped beats after three energy drinks.",
      "On a diuretic, feels a \"thump\" now and then."
    ],
    questions: [
      {
        type: "R",
        answer: "PVC",
        distractors: ["PAC", "Ventricular escape rhythm"],
        why: "Early wide beat, no P, T flipped, then a full compensatory pause ([[pvc|PVC]])."
      },
      {
        type: "L",
        answer: "Ectopic focus in the ventricle",
        distractors: ["Ectopic focus in the atria", "Accessory pathway (bundle of Kent)"],
        why: "Wide and bizarre because it starts in muscle and spreads cell to cell ([[pvc|PVC]])."
      },
      {
        type: "N",
        answer: "Check K⁺ and Mg²⁺, reassure",
        distractors: ["Permanent pacemaker", "Catheter ablation of the pathway"],
        why: "Isolated [[pvc|PVCs]] are usually benign; fix low K⁺ or Mg²⁺ and cut stimulants."
      },
      {
        type: "K",
        question: "Why is the pause fully compensatory?",
        answer: "The sinus P hits refractory tissue",
        distractors: ["The SA node gets reset", "The AV node speeds up"],
        why: "The SA node keeps its schedule; its P just lands in refractory tissue ([[pvc|PVC]]). [[pac|PACs]] reset the SA node instead."
      }
    ]
  },
  {
    id: "pac",
    tier: 3,
    rhythm: "pac",
    variants: [3, 4],
    mark: "",
    story: ["Occasional flutter in the chest after coffee.", "Anxious student before exams."],
    questions: [
      {
        type: "R",
        answer: "PAC",
        distractors: ["PVC", "Atrial fibrillation"],
        why: "Early P with a different shape, then a normal narrow QRS. The SA node resets after it ([[pac|PAC]])."
      },
      {
        type: "L",
        answer: "Ectopic focus in the atria",
        distractors: ["Ectopic focus in the ventricle", "SA node"],
        why: "An odd-shaped early P = [[pac|atrial focus]]; the QRS stays narrow because the highway is intact."
      }
    ]
  },
  {
    id: "flutter",
    tier: 3,
    rhythm: "flutter",
    variants: [2, 4],
    mark: "loop",
    story: ["Palpitations, regular pulse.", "COPD, new palpitations."],
    questions: [
      {
        type: "R",
        answer: "Atrial flutter",
        distractors: ["Atrial fibrillation", "PAC"],
        why: "Sawtooth waves at 300/min; the AV node lets every 2nd or 4th through ([[flutter|flutter]])."
      },
      {
        type: "L",
        answer: "Re-entry loop around the tricuspid valve",
        distractors: ["Pulmonary vein triggers (left atrium)", "Accessory pathway (bundle of Kent)"],
        why: "Typical [[flutter|flutter]] is a macro re-entry circuit in the right atrium."
      },
      {
        type: "K",
        question: "Definitive cure?",
        answer: "Ablate the cavotricuspid isthmus",
        distractors: ["Pulmonary vein isolation", "Permanent pacemaker"],
        why: "Cutting the isthmus breaks the [[flutter|flutter]] loop. Pulmonary vein isolation is for [[af|AF]]."
      },
      {
        type: "K",
        question: "Ventricular rate with 2:1 block?",
        answer: "About 150/min",
        distractors: ["About 300/min", "About 75/min"],
        why: "Atria ~300, AV node passes every 2nd → ~150. A regular rate of exactly 150 should make you think [[flutter|flutter]].",
        onlyVariant: 2
      }
    ]
  },
  {
    id: "af",
    tier: 3,
    rhythm: "af",
    mark: "chaos",
    story: ["72, hypertensive, diabetic, palpitations.", "Irregular pulse after a weekend of drinking."],
    questions: [
      {
        type: "R",
        answer: "Atrial fibrillation",
        distractors: ["Atrial flutter", "PAC"],
        why: "Irregularly irregular with no P waves. Chaos in the atria; the AV node lets random sparks through ([[af|AF]])."
      },
      {
        type: "L",
        answer: "Pulmonary vein triggers (left atrium)",
        distractors: ["Re-entry loop around the tricuspid valve", "SA node"],
        why: "Most [[af|AF]] starts from ectopic firing in the pulmonary vein sleeves."
      },
      {
        type: "N",
        answer: "Rate control + anticoagulation",
        distractors: ["Atropine", "Permanent pacemaker"],
        why: "Stable [[af|AF]]: β-blocker or diltiazem for rate, anticoagulate by CHA₂DS₂-VASc."
      }
    ]
  }
];
