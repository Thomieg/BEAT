// Murmur Hero bedside maneuvers. Keys (valsalva, stand, ...) are ids used by murmurs.ts.
// tier 1 maneuvers are on from the start; tier 2 unlock at 6 saves.

export interface Maneuver {
  name: string;
  /** What the patient does, shown as the question setup */
  verb: string;
  /** Physiology in a few words */
  mechanism: string;
  color: string;
  tier: 1 | 2;
  /** The rule of thumb on the maneuver card */
  rule: string;
}

export const MANEUVERS = {
  valsalva: {
    name: "Valsalva",
    verb: "Patient bears down (Valsalva strain)",
    mechanism: "Less venous return, so less preload",
    color: "#d06a12",
    tier: 1,
    rule: "Nearly every murmur gets softer. HCM gets louder, and the MVP click comes earlier."
  },
  stand: {
    name: "Standing",
    verb: "Patient stands up quickly from squatting",
    mechanism: "Blood pools in the legs, so less preload",
    color: "#d06a12",
    tier: 1,
    rule: "Same as Valsalva: most get softer, HCM louder, MVP click earlier."
  },
  squat: {
    name: "Squatting",
    verb: "Patient squats",
    mechanism: "More venous return and more afterload",
    color: "#2a5db0",
    tier: 1,
    rule: "Most murmurs get louder. HCM gets softer, and the MVP click comes later."
  },
  leg: {
    name: "Leg raise",
    verb: "You passively raise the legs",
    mechanism: "More venous return, so more preload",
    color: "#2a5db0",
    tier: 1,
    rule: "Most murmurs get louder. HCM gets softer, MVP click later."
  },
  grip: {
    name: "Handgrip",
    verb: "Patient squeezes your hand hard",
    mechanism: "More afterload",
    color: "#7a3cc4",
    tier: 1,
    rule: "Backflow murmurs (MR, VSD, AR) get louder. AS and HCM get softer. MVP click comes later."
  },
  amyl: {
    name: "Amyl nitrite",
    verb: "Patient inhales amyl nitrite",
    mechanism: "Vasodilator: less afterload (and less preload)",
    color: "#7a3cc4",
    tier: 2,
    rule: "Opposite of handgrip: AS and HCM louder, MR, VSD and AR softer, MVP click earlier."
  },
  insp: {
    name: "Inspiration",
    verb: "Patient breathes in deeply",
    mechanism: "More venous return to the right heart",
    color: "#0f8a8a",
    tier: 2,
    rule: "Right-sided murmurs (TR, PS) get louder. The pulmonic ejection click is the exception and gets softer."
  },
  exp: {
    name: "Expiration",
    verb: "Patient breathes all the way out",
    mechanism: "More return to the left heart",
    color: "#0f8a8a",
    tier: 2,
    rule: "Left-sided murmurs get louder."
  },
  lean: {
    name: "Lean forward",
    verb: "Patient sits up, leans forward and exhales",
    mechanism: "Brings the aortic root to the chest wall",
    color: "#6e6158",
    tier: 2,
    rule: "Best position for AR (and a pericardial rub)."
  },
  llat: {
    name: "Left side",
    verb: "Patient rolls onto the left side",
    mechanism: "Brings the apex to the chest wall (use the bell)",
    color: "#6e6158",
    tier: 2,
    rule: "Best position for MS, S3 and S4."
  }
} satisfies Record<string, Maneuver>;

export type ManeuverId = keyof typeof MANEUVERS;

/** Order maneuvers appear in cards and the cheat-sheet table */
export const MANEUVER_ORDER: ManeuverId[] = ["valsalva", "stand", "squat", "leg", "grip", "amyl", "insp", "exp", "lean", "llat"];
