// Murmur Hero murmurs.
// tier 1 is on from the start, tier 2 unlocks at 6 saves; Step 2 pearls start at 15 saves.
// effects: 1 = louder, -1 = softer, 'E' = MVP click earlier (longer murmur), 'L' = click later (shorter murmur).
// why: optional custom reason for a maneuver (otherwise the maneuver's mechanism is shown).
// sound: how the murmur is synthesized and drawn. You normally don't need to touch it.
//   sh = shape (cd crescendo-decrescendo, hs holosystolic, late, ed early diastolic, md mid-diastolic rumble, cont continuous, still vibratory)
//   peak = where a crescendo peaks (0-1 of systole), vis = how tall it draws, snd = pitch / filter / volume,
//   s1 / s2 / s4 / os (opening snap) / click / pclick (pulmonic click) / split (fixed split S2) = extra heart sounds.

import type { ManeuverId } from './maneuvers';

/** Valve family colors */
export const FAMILY_COLORS = { aortic: "#c41e2c", mitral: "#2a5db0", right: "#0f8a8a", cong: "#7a3cc4", inn: "#1f7a4a" };

export type Family = keyof typeof FAMILY_COLORS;

/** Auscultation spots. x / y are positions on the chest drawing (0-100). */
export const LOCATIONS = {
  rusb: { short: "RUSB", long: "Right upper sternal border, 2nd ICS", x: 38, y: 30 },
  lusb: { short: "LUSB", long: "Left upper sternal border, 2nd ICS", x: 62, y: 30 },
  erb: { short: "Erb's", long: "Erb's point, 3rd left ICS", x: 62, y: 41 },
  llsb: { short: "LLSB", long: "Left lower sternal border, 4th ICS", x: 60, y: 53 },
  apex: { short: "Apex", long: "Apex, 5th ICS midclavicular line", x: 75, y: 63 },
  infra: { short: "L infraclav", long: "Left infraclavicular area", x: 72, y: 21 }
};

export type LocationId = keyof typeof LOCATIONS;

/** Radiation arrows. path is an SVG path on the chest drawing. */
export const RADIATION = {
  carotids: { label: "the carotids", path: "M38 26 L40 5" },
  axilla: { label: "the left axilla", path: "M79 62 L97 58" },
  rsb: { label: "the right sternal border", path: "M56 53 L38 53" },
  back: { label: "the back and left shoulder", path: "M66 27 Q78 14 90 12" }
};

export type RadiationId = keyof typeof RADIATION;

export type Effect = 1 | -1 | 'E' | 'L';

export interface Pearl {
  q: string;
  /** Right answer */
  a: string;
  /** Two wrong answers */
  wrong: string[];
}

export interface MurmurSound {
  sh: 'cd' | 'hs' | 'late' | 'ed' | 'md' | 'cont' | 'still';
  peak?: number;
  vis: number;
  s1?: number;
  s2?: number;
  s4?: number;
  os?: number;
  click?: number;
  pclick?: number;
  split?: number;
  snd: { f: number; q?: number; vol: number; osc?: number };
}

export interface Murmur {
  name: string;
  short: string;
  family: Family;
  tier: 1 | 2;
  loudest: LocationId;
  radiates: RadiationId | null;
  desc: string;
  extra: string;
  effects: Partial<Record<ManeuverId, Effect>>;
  why?: Partial<Record<ManeuverId, string>>;
  vignettes: string[];
  pearls: Pearl[];
  /** Murmurs offered as wrong answers for "name the murmur" */
  confusers: MurmurId[];
  sound: MurmurSound;
}

// Declared before the object so confusers can be type-checked against the keys.
export type MurmurId = 'as' | 'hcm' | 'mr' | 'mvp' | 'ar' | 'ms' | 'vsd' | 'tr' | 'pda' | 'asd' | 'ps' | 'still';

export const MURMURS: Record<MurmurId, Murmur> = {
  as: {
    name: "Aortic stenosis",
    short: "AS",
    family: "aortic",
    tier: 1,
    loudest: "rusb",
    radiates: "carotids",
    desc: "Harsh crescendo-decrescendo systolic ejection murmur",
    extra: "Soft or single S2 (can split paradoxically). Ejection click if bicuspid. Pulsus parvus et tardus. Later peak means more severe.",
    effects: { squat: 1, leg: 1, amyl: 1, exp: 1, valsalva: -1, stand: -1, grip: -1 },
    why: {
      grip: "more afterload shrinks the LV-to-aorta gradient, so less flow crosses the valve",
      amyl: "less afterload widens the gradient, so more flow crosses the valve"
    },
    vignettes: [
      "78-year-old with syncope on the stairs",
      "55-year-old with a bicuspid valve and angina",
      "Elderly patient with exertional dyspnea and GI bleeding"
    ],
    pearls: [
      {
        q: "Symptomatic severe AS (syncope, angina or dyspnea). Best treatment?",
        a: "Aortic valve replacement (TAVR or SAVR)",
        wrong: ["Beta blocker and a repeat echo in a year", "Balloon valvuloplasty as the definitive fix"]
      },
      {
        q: "AS in a 50-year-old. Most likely cause?",
        a: "Bicuspid aortic valve",
        wrong: ["Rheumatic heart disease", "Age-related calcific degeneration"]
      },
      {
        q: "Classic carotid pulse in severe AS?",
        a: "Pulsus parvus et tardus (weak and late)",
        wrong: ["Bounding water-hammer pulse", "Pulsus paradoxus"]
      },
      {
        q: "AS plus GI bleeding from angiodysplasia is called?",
        a: "Heyde syndrome",
        wrong: ["Osler-Weber-Rendu syndrome", "Plummer-Vinson syndrome"]
      }
    ],
    confusers: ["hcm", "ps", "mr", "still"],
    sound: { sh: "cd", peak: 0.5, vis: 0.85, s2: 0.45, snd: { f: 340, q: 0.8, vol: 0.6 } }
  },
  hcm: {
    name: "Hypertrophic cardiomyopathy",
    short: "HCM",
    family: "aortic",
    tier: 1,
    loudest: "llsb",
    radiates: null,
    desc: "Harsh crescendo-decrescendo systolic murmur, often with an S4",
    extra: "Dynamic LV outflow obstruction from septal hypertrophy and systolic anterior motion (SAM) of the mitral leaflet. Does not radiate to the carotids. Bisferiens pulse.",
    effects: { valsalva: 1, stand: 1, amyl: 1, squat: -1, leg: -1, grip: -1 },
    why: {
      valsalva: "a smaller LV lets the septum and mitral leaflet close off the outflow tract",
      stand: "a smaller LV lets the septum and mitral leaflet close off the outflow tract",
      amyl: "less afterload and reflex tachycardia empty the LV, so more obstruction",
      squat: "a fuller LV holds the outflow tract open",
      leg: "a fuller LV holds the outflow tract open",
      grip: "more afterload keeps the LV full, so less obstruction"
    },
    vignettes: [
      "17-year-old collapses during a basketball game",
      "Young athlete with a family history of sudden death",
      "22-year-old with exertional chest pain and an S4"
    ],
    pearls: [
      {
        q: "First-line drug for symptomatic HCM?",
        a: "Beta blocker (or verapamil)",
        wrong: ["Loop diuretic", "Nitroglycerin"]
      },
      {
        q: "HCM genetics, classically?",
        a: "Autosomal dominant, beta-myosin heavy chain",
        wrong: ["X-linked, dystrophin", "Mitochondrial, maternal"]
      },
      {
        q: "HCM survivor of a VF arrest. Next step?",
        a: "Implantable cardioverter-defibrillator",
        wrong: ["Start digoxin", "Start hydralazine"]
      },
      {
        q: "What should a patient with obstructive HCM avoid?",
        a: "Dehydration, diuretics and vasodilators",
        wrong: ["Beta blockers", "Verapamil"]
      }
    ],
    confusers: ["as", "vsd", "mr"],
    sound: { sh: "cd", peak: 0.55, vis: 0.75, s4: 1, snd: { f: 300, q: 0.8, vol: 0.55 } }
  },
  mr: {
    name: "Mitral regurgitation",
    short: "MR",
    family: "mitral",
    tier: 1,
    loudest: "apex",
    radiates: "axilla",
    desc: "Blowing holosystolic murmur",
    extra: "Causes: MVP, LV dilation, post-MI papillary muscle rupture, rheumatic disease, endocarditis. May have an S3.",
    effects: { squat: 1, leg: 1, grip: 1, exp: 1, valsalva: -1, stand: -1, amyl: -1 },
    why: {
      grip: "more afterload pushes more blood backward through the leaky valve",
      amyl: "less afterload lets more blood go forward into the aorta instead of back"
    },
    vignettes: [
      "Day 4 after an inferior MI, sudden pulmonary edema",
      "Dyspnea and a dilated LV",
      "History of rheumatic fever, apical murmur"
    ],
    pearls: [
      {
        q: "New murmur and flash pulmonary edema 3 to 5 days after an MI. Cause?",
        a: "Papillary muscle rupture",
        wrong: ["Free wall rupture", "Dressler syndrome"]
      },
      {
        q: "Which papillary muscle ruptures most often?",
        a: "Posteromedial, because it has a single blood supply (PDA)",
        wrong: ["Anterolateral, because it has a single supply (LAD)", "Both equally"]
      },
      {
        q: "Acute severe MR, bridging to surgery. Best drug?",
        a: "Afterload reduction, such as nitroprusside",
        wrong: ["Phenylephrine", "High-dose beta blocker"]
      }
    ],
    confusers: ["vsd", "tr", "mvp", "as"],
    sound: { sh: "hs", vis: 0.6, snd: { f: 560, q: 1.2, vol: 0.45 } }
  },
  mvp: {
    name: "Mitral valve prolapse",
    short: "MVP",
    family: "mitral",
    tier: 1,
    loudest: "apex",
    radiates: null,
    desc: "Mid-systolic click, then a late systolic murmur",
    extra: "Most common valve lesion. Myxomatous degeneration. Anything that shrinks the LV makes the leaflets prolapse sooner: click earlier, murmur longer.",
    effects: { valsalva: "E", stand: "E", amyl: "E", squat: "L", leg: "L", grip: "L" },
    why: {
      valsalva: "a smaller LV lets the leaflets prolapse sooner",
      stand: "a smaller LV lets the leaflets prolapse sooner",
      amyl: "less afterload empties the LV, so it prolapses sooner",
      squat: "a bigger LV keeps the leaflets taut longer",
      leg: "a bigger LV keeps the leaflets taut longer",
      grip: "more afterload keeps the LV bigger, so prolapse comes later"
    },
    vignettes: [
      "Thin 25-year-old woman with palpitations",
      "Tall patient with long fingers and a dislocated lens",
      "Patient with polycystic kidneys and a click"
    ],
    pearls: [
      {
        q: "MVP goes with which connective tissue disorders?",
        a: "Marfan and Ehlers-Danlos",
        wrong: ["Turner and Noonan", "DiGeorge and Down"]
      },
      {
        q: "Underlying pathology of MVP?",
        a: "Myxomatous degeneration of the leaflets",
        wrong: ["Rheumatic fusion of the commissures", "Calcification of the annulus"]
      },
      {
        q: "Kidney disease linked to MVP?",
        a: "Autosomal dominant polycystic kidney disease",
        wrong: ["Alport syndrome", "Medullary sponge kidney"]
      }
    ],
    confusers: ["mr", "as", "hcm"],
    sound: { sh: "late", vis: 0.6, click: 1, snd: { f: 520, q: 1, vol: 0.45 } }
  },
  ar: {
    name: "Aortic regurgitation",
    short: "AR",
    family: "aortic",
    tier: 1,
    loudest: "erb",
    radiates: null,
    desc: "High-pitched blowing early diastolic decrescendo murmur",
    extra: "Best heard sitting up, leaning forward, at end expiration. Wide pulse pressure, bounding pulses, head bobbing. Severe AR can add an Austin Flint rumble.",
    effects: { squat: 1, leg: 1, grip: 1, exp: 1, lean: 1, valsalva: -1, stand: -1, amyl: -1 },
    why: {
      grip: "more afterload pushes more blood back through the aortic valve",
      amyl: "less afterload lets more blood run forward",
      lean: "it brings the aortic root up against the chest wall"
    },
    vignettes: [
      "Tall man with Marfan syndrome and head bobbing",
      "BP 160/40 with bounding pulses",
      "Patient with ankylosing spondylitis and dyspnea"
    ],
    pearls: [
      {
        q: "Classic pulse in chronic AR?",
        a: "Bounding water-hammer pulse with a wide pulse pressure",
        wrong: ["Pulsus parvus et tardus", "Pulsus alternans"]
      },
      {
        q: "Apical mid-diastolic rumble in severe AR is called?",
        a: "Austin Flint murmur",
        wrong: ["Graham Steell murmur", "Carey Coombs murmur"]
      },
      {
        q: "AR from aortic root dilation. Classic causes?",
        a: "Marfan, tertiary syphilis, ankylosing spondylitis",
        wrong: ["Rheumatic fever only", "Hypertrophic cardiomyopathy"]
      },
      {
        q: "Acute severe AR. Which support is contraindicated?",
        a: "Intra-aortic balloon pump",
        wrong: ["Urgent valve surgery", "Nitroprusside as a bridge"]
      }
    ],
    confusers: ["ms", "pda", "as"],
    sound: { sh: "ed", vis: 0.45, snd: { f: 950, q: 1.6, vol: 0.4 } }
  },
  ms: {
    name: "Mitral stenosis",
    short: "MS",
    family: "mitral",
    tier: 1,
    loudest: "apex",
    radiates: null,
    desc: "Opening snap, then a low-pitched diastolic rumble",
    extra: "Loud S1. Best heard with the bell, patient in left lateral decubitus. Shorter S2-to-opening-snap interval means more severe. Presystolic accentuation if still in sinus rhythm.",
    effects: { exp: 1, llat: 1, squat: 1, leg: 1, amyl: 1, valsalva: -1, stand: -1 },
    why: {
      amyl: "reflex tachycardia and more flow across the narrow valve",
      llat: "it brings the apex against the chest wall"
    },
    vignettes: [
      "Immigrant woman with dyspnea late in pregnancy",
      "Atrial fibrillation and new hoarseness",
      "History of rheumatic fever and hemoptysis"
    ],
    pearls: [
      {
        q: "Most common cause of mitral stenosis?",
        a: "Rheumatic heart disease",
        wrong: ["Myxomatous degeneration", "Congenital"]
      },
      {
        q: "Shorter S2-to-opening-snap interval means?",
        a: "More severe stenosis (higher LA pressure)",
        wrong: ["Milder stenosis", "Valve is calcified but mild"]
      },
      {
        q: "Hoarseness or dysphagia in MS comes from?",
        a: "A huge left atrium pressing on the recurrent laryngeal nerve or esophagus",
        wrong: ["Pulmonary embolism", "Aortic dissection"]
      },
      {
        q: "Rheumatic MS with atrial fibrillation. Anticoagulant?",
        a: "Warfarin (not a DOAC)",
        wrong: ["Apixaban", "Aspirin alone"]
      },
      {
        q: "Why does MS often decompensate in pregnancy?",
        a: "More blood volume and a faster heart rate shorten diastolic filling",
        wrong: ["Progesterone thickens the valve", "Estrogen fuses the commissures"]
      }
    ],
    confusers: ["ar", "pda", "mr"],
    sound: { sh: "md", vis: 0.55, s1: 1.4, os: 1, snd: { f: 170, q: 0.8, vol: 1.5 } }
  },
  vsd: {
    name: "Ventricular septal defect",
    short: "VSD",
    family: "cong",
    tier: 2,
    loudest: "llsb",
    radiates: null,
    desc: "Harsh holosystolic murmur",
    extra: "Most common congenital heart defect. The smaller the defect, the louder the murmur. Untreated large VSD can lead to Eisenmenger syndrome.",
    effects: { squat: 1, grip: 1, valsalva: -1, stand: -1, amyl: -1 },
    why: {
      grip: "more systemic afterload drives more left-to-right flow",
      amyl: "less systemic afterload means less left-to-right flow"
    },
    vignettes: [
      "2-month-old with a loud harsh murmur and poor feeding",
      "Infant with a thrill at the left lower sternal border",
      "Child whose mother drank heavily in pregnancy"
    ],
    pearls: [
      {
        q: "Which VSD is louder?",
        a: "A small one (high-velocity jet)",
        wrong: ["A large one", "Size does not change it"]
      },
      {
        q: "Years of a large VSD, now cyanosis and clubbing. Name?",
        a: "Eisenmenger syndrome",
        wrong: ["Tetralogy spell", "Ebstein anomaly"]
      },
      {
        q: "Day 3 to 5 post-MI, new holosystolic murmur at LLSB, O2 step-up in the RV. Cause?",
        a: "Interventricular septal rupture",
        wrong: ["Papillary muscle rupture", "LV aneurysm"]
      },
      {
        q: "Prenatal exposure classically linked to VSD?",
        a: "Alcohol (fetal alcohol syndrome)",
        wrong: ["Lithium", "Congenital rubella"]
      }
    ],
    confusers: ["mr", "tr", "hcm"],
    sound: { sh: "hs", vis: 0.8, snd: { f: 380, q: 0.7, vol: 0.6 } }
  },
  tr: {
    name: "Tricuspid regurgitation",
    short: "TR",
    family: "right",
    tier: 2,
    loudest: "llsb",
    radiates: "rsb",
    desc: "Blowing holosystolic murmur",
    extra: "Gets louder with inspiration (Carvallo sign). Giant v waves in the JVP, pulsatile liver.",
    effects: { insp: 1, leg: 1, valsalva: -1, stand: -1 },
    why: { insp: "inspiration pulls more venous blood into the right heart" },
    vignettes: [
      "IV drug user with fever and a new murmur",
      "Carcinoid syndrome with flushing and diarrhea",
      "Pulmonary hypertension and a pulsatile liver"
    ],
    pearls: [
      {
        q: "IV drug user, fever, new murmur louder on inspiration. Most likely organism?",
        a: "Staphylococcus aureus",
        wrong: ["Viridans streptococci", "Enterococcus"]
      },
      {
        q: "Physical signs of severe TR?",
        a: "Giant v waves and a pulsatile liver",
        wrong: ["Water-hammer pulse", "Pulsus paradoxus"]
      },
      {
        q: "Carcinoid heart disease hits which valves?",
        a: "Tricuspid and pulmonic (right side)",
        wrong: ["Mitral and aortic", "Mitral only"]
      },
      {
        q: "Ebstein anomaly (TR) is linked to which drug in pregnancy?",
        a: "Lithium",
        wrong: ["Valproate", "Phenytoin"]
      }
    ],
    confusers: ["mr", "vsd", "ps"],
    sound: { sh: "hs", vis: 0.5, snd: { f: 460, q: 1.2, vol: 0.4 } }
  },
  pda: {
    name: "Patent ductus arteriosus",
    short: "PDA",
    family: "cong",
    tier: 2,
    loudest: "infra",
    radiates: null,
    desc: "Continuous machine-like murmur, loudest around S2",
    extra: "Left-to-right flow from aorta to pulmonary artery in both systole and diastole. Bounding pulses, wide pulse pressure.",
    effects: { grip: 1, valsalva: -1, stand: -1 },
    why: { grip: "more aortic pressure drives more flow through the ductus" },
    vignettes: [
      "Premature newborn with bounding pulses",
      "Infant whose mother had rubella in pregnancy",
      "Child with a continuous murmur under the left clavicle"
    ],
    pearls: [
      {
        q: "Drug to close a PDA in a preemie?",
        a: "Indomethacin (or ibuprofen)",
        wrong: ["Alprostadil (PGE1)", "Digoxin"]
      },
      {
        q: "Drug to keep the ductus open in a ductal-dependent lesion?",
        a: "Alprostadil (PGE1)",
        wrong: ["Indomethacin", "Ibuprofen"]
      },
      {
        q: "Uncorrected PDA with Eisenmenger. Classic finding?",
        a: "Cyanosis and clubbing of the toes, not the fingers",
        wrong: ["Cyanosis of the fingers only", "Cyanosis of the face only"]
      },
      {
        q: "Prenatal infection linked to PDA?",
        a: "Congenital rubella",
        wrong: ["Toxoplasmosis", "Parvovirus B19"]
      }
    ],
    confusers: ["ar", "vsd", "asd"],
    sound: { sh: "cont", vis: 0.6, snd: { f: 420, q: 0.7, vol: 0.5 } }
  },
  asd: {
    name: "Atrial septal defect",
    short: "ASD",
    family: "cong",
    tier: 2,
    loudest: "lusb",
    radiates: null,
    desc: "Soft systolic ejection murmur with a wide, fixed split S2",
    extra: "The murmur is extra flow across the pulmonic valve, not flow through the hole. The S2 split stays the same on inspiration and expiration.",
    effects: { leg: 1, valsalva: -1, stand: -1 },
    vignettes: [
      "30-year-old with a stroke and a leg DVT",
      "Child with Down syndrome",
      "Adult with a fixed split S2 on a routine exam"
    ],
    pearls: [
      {
        q: "S2 in ASD during breathing?",
        a: "Wide and fixed: the split never changes",
        wrong: ["Splits only on inspiration", "Splits only on expiration (paradoxical)"]
      },
      {
        q: "Young patient with a DVT, then a stroke, and an ASD. Mechanism?",
        a: "Paradoxical embolism across the defect",
        wrong: ["Atrial fibrillation thrombus", "Vasculitis"]
      },
      {
        q: "Classic heart defect in Down syndrome?",
        a: "Endocardial cushion defect (AV canal, ostium primum)",
        wrong: ["Coarctation of the aorta", "Transposition of the great arteries"]
      },
      {
        q: "Where does the ASD murmur actually come from?",
        a: "Extra flow across the pulmonic valve",
        wrong: ["Blood jetting through the hole", "Mitral regurgitation"]
      }
    ],
    confusers: ["ps", "still", "pda"],
    sound: { sh: "cd", peak: 0.45, vis: 0.32, split: 1, snd: { f: 400, q: 1, vol: 0.28 } }
  },
  ps: {
    name: "Pulmonic stenosis",
    short: "PS",
    family: "right",
    tier: 2,
    loudest: "lusb",
    radiates: "back",
    desc: "Ejection click, then a crescendo-decrescendo systolic murmur",
    extra: "Louder with inspiration. The ejection click is the one right-sided sound that gets softer with inspiration. Widely split S2.",
    effects: { insp: 1, leg: 1, valsalva: -1, stand: -1 },
    why: { insp: "inspiration pulls more venous blood into the right heart" },
    vignettes: [
      "Child with Noonan syndrome (webbed neck, short stature)",
      "Carcinoid syndrome with a new murmur",
      "Toddler with an ejection click at the LUSB"
    ],
    pearls: [
      {
        q: "Syndrome classically with pulmonic stenosis?",
        a: "Noonan syndrome",
        wrong: ["Turner syndrome", "Williams syndrome"]
      },
      {
        q: "The one right-sided sound that gets softer with inspiration?",
        a: "Pulmonic ejection click",
        wrong: ["TR murmur", "Right-sided S3"]
      },
      {
        q: "In tetralogy of Fallot, what sets how cyanotic the baby is?",
        a: "How tight the RV outflow (pulmonic) obstruction is",
        wrong: ["Size of the VSD", "How far the aorta overrides"]
      }
    ],
    confusers: ["as", "asd", "still"],
    sound: { sh: "cd", peak: 0.5, vis: 0.6, pclick: 1, snd: { f: 380, q: 0.9, vol: 0.45 } }
  },
  still: {
    name: "Innocent (Still's) murmur",
    short: "Innocent",
    family: "inn",
    tier: 2,
    loudest: "llsb",
    radiates: null,
    desc: "Soft, vibratory, musical midsystolic murmur in a well child",
    extra: "Grade 2/6 or softer, louder lying down, softer standing. Normal S2, no symptoms. Fever, anemia and exercise make it louder.",
    effects: { leg: 1, valsalva: -1, stand: -1 },
    vignettes: [
      "Healthy 4-year-old at a well-child visit, febrile today",
      "Thriving toddler, murmur louder lying down",
      "6-year-old with a soft musical murmur"
    ],
    pearls: [
      {
        q: "Which finding makes a murmur pathologic?",
        a: "Any diastolic murmur",
        wrong: ["Grade 2/6, softer standing", "Vibratory and musical"]
      },
      {
        q: "Innocent murmur in a thriving child. Next step?",
        a: "Reassure, no workup",
        wrong: ["Echocardiogram for everyone", "Cardiology referral and catheterization"]
      },
      {
        q: "A child's murmur gets louder on standing. Think?",
        a: "HCM, not an innocent murmur",
        wrong: ["Still's murmur", "Venous hum"]
      }
    ],
    confusers: ["asd", "as", "vsd"],
    sound: { sh: "still", vis: 0.32, snd: { osc: 1, f: 120, vol: 0.22 } }
  }
};

/**
 * Facts to double-check against UWorld, as "murmur.maneuver".
 * They show a ⚑ flag in the game and the cheat sheet.
 */
export const UWORLD_FLAGS: string[] = ["ms.amyl", "ms.squat", "pda.grip", "asd.leg", "vsd.squat", "still.leg"];
