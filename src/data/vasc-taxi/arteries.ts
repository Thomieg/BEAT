// Vasci-Taxi arteries: a 3D map of the major arteries that the RBC taxi drives freely.
//
// Coordinates are in cm-ish body space, measured from the aortic valve:
//   x = patient's LEFT (+) / right (-), y = superior (+) / inferior (-), z = anterior (+) / posterior (-).
// The game drives inside each vessel with anterior as the ceiling where it can, so the celiac, SMA and
// IMA leave through the roof of the abdominal aorta and the renals leave out the left and right walls.
// Proportions are squeezed in places (limbs shorter, branch points spread a little) so the map plays well;
// directions and the order of branches are what matter.
//
// A vessel starts on its parent: at the parent's point nearest `o`, or at the parent's END when `o` is
// left out (a fork like the aortic bifurcation, or a plain continuation like axillary → brachial).
// `pts` then trace the vessel. A vessel with `organs` ends in a capillary bed: the drop-off.
// `next` joins a vessel's end onto another vessel that starts elsewhere (right vertebral → basilar).
// `zones` rename stretches of one long vessel (the aorta), from a point index in [origin, ...pts].
// `flag` = worth a UWorld check; it shows on the card.

export type P3 = [number, number, number];
export type Size = 'xl' | 'l' | 'm' | 's';

export interface Artery {
  id: string;
  name: string;
  /** One line for the card: what it is, what it feeds, the Step hook. */
  fact: string;
  from?: string;
  o?: P3;
  pts: P3[];
  size: Size;
  organs?: string[];
  next?: string;
  zones?: { at: number; name: string; fact: string }[];
  flag?: string;
}

/** Radius in game units for each size class. */
export const RADIUS: Record<Size, number> = { xl: 14, l: 9.6, m: 7.4, s: 5.9 };
/** Game units per body cm. */
export const SCALE = 14;

const core: Artery[] = [
  {
    id: 'aorta', name: 'Aorta', size: 'xl',
    fact: 'Ascending aorta, arch, descending thoracic aorta, abdominal aorta.',
    pts: [[0, 0, 0], [-0.5, 3, 1.2], [-0.6, 6, 1.4], [0, 8.5, 0.5], [1.5, 9.6, -2], [3, 8.5, -5.5], [3.3, 6, -7],
      [3, 0, -7.5], [2.2, -10, -7.5], [1.2, -20, -6.5], [0.6, -26, -5], [0, -36, -4.5], [0, -44, -4.5]],
    zones: [
      { at: 0, name: 'Ascending aorta', fact: 'Leaves the left ventricle through the aortic valve. Its first branches, the coronaries, fill in diastole.' },
      { at: 3, name: 'Aortic arch', fact: 'Three branches off its roof, right to left: brachiocephalic trunk, left common carotid, left subclavian. Ligamentum arteriosum hooks under it.' },
      { at: 6, name: 'Descending thoracic aorta', fact: 'From the arch to the diaphragm (aortic hiatus, T12). Gives bronchial, esophageal and posterior intercostal arteries. Traumatic tear: just past the ligamentum arteriosum.' },
      { at: 9, name: 'Abdominal aorta', fact: 'T12 to L4. Celiac T12, SMA L1, renals L1–L2, gonadals L2, IMA L3, bifurcation L4. AAA: usually below the renals.' },
    ],
  },
  // Heart: coronaries leave the aortic root right past the valve.
  {
    id: 'lca', name: 'Left main coronary a.', size: 'm', from: 'aorta', o: [-0.45, 3.6, 1.25],
    fact: 'Short trunk off the left aortic sinus. Splits into the LAD and the circumflex. Left main occlusion is a widowmaker-level MI.',
    pts: [[1.5, 0.6, 0.2], [2.6, 0.2, 0.2]],
  },
  {
    id: 'lad', name: 'Left anterior descending (LAD)', size: 's', from: 'lca',
    fact: 'Most commonly occluded coronary artery. Runs in the anterior interventricular groove with the great cardiac vein. Septal perforators feed the anterior 2/3 of the septum. ST elevation V1–V4.',
    pts: [[3.2, -1.5, 2.2], [3.6, -4.5, 3.0], [3.4, -8, 2.5]], organs: ['apex', 'ant-septum'],
  },
  {
    id: 'diagonal', name: 'Diagonal branch (of LAD)', size: 's', from: 'lad', o: [3.5, -3.2, 2.8],
    fact: 'Runs over the anterolateral left ventricle. Leads I, aVL, V5–V6 when the anterolateral wall is hit.',
    pts: [[5, -4.2, 2], [6, -6, 0.8]], organs: ['antlat-wall'],
  },
  {
    id: 'lcx', name: 'Left circumflex a.', size: 's', from: 'lca',
    fact: 'Runs in the left atrioventricular groove. Lateral MI: I, aVL, V5–V6. Gives the PDA in left-dominant hearts (~10%).',
    pts: [[4, -0.6, -0.8], [4.6, -2, -2.4], [4.5, -4, -3]], organs: ['post-lat-wall'],
  },
  {
    id: 'om', name: 'Obtuse marginal a.', size: 's', from: 'lcx', o: [4.3, -1.2, -1.5],
    fact: 'Branch of the circumflex to the lateral wall of the left ventricle.',
    pts: [[5.8, -2.6, -1], [6.4, -5, -0.6]], organs: ['lat-wall'],
  },
  {
    id: 'rca', name: 'Right coronary a.', size: 'm', from: 'aorta', o: [-0.45, 3.6, 1.25],
    fact: 'Runs in the right atrioventricular groove. Gives the PDA in right-dominant hearts (~85%). Inferior MI: II, III, aVF; watch for bradycardia and AV block.',
    pts: [[-1.8, 0.5, 1.4], [-3.5, -1.5, 1.2], [-4, -4, 0], [-3, -6, -2.5], [-1, -6.8, -3.5]],
  },
  {
    id: 'sa-nodal', name: 'SA nodal a.', size: 's', from: 'rca', o: [-1.9, 0.4, 1.4],
    fact: 'From the RCA in most people (~60%), otherwise from the circumflex.',
    pts: [[-2.6, 2, 0.4], [-3, 3, -1]], organs: ['sa-node'],
    flag: '"From the RCA in ~60%" is the usual teaching; double-check the percentage.',
  },
  {
    id: 'acute-marginal', name: 'Acute marginal a.', size: 's', from: 'rca', o: [-3.9, -3.4, 0.4],
    fact: 'RCA branch along the sharp right border of the heart. Feeds the right ventricle: RV infarct = hypotension, clear lungs, JVD; avoid nitrates.',
    pts: [[-4.4, -5.5, 2], [-3.6, -7.5, 2.6]], organs: ['rv'],
  },
  {
    id: 'av-nodal', name: 'AV nodal a.', size: 's', from: 'rca', o: [-1.7, -6.6, -3.2],
    fact: 'Arises from the dominant artery at the crux (the RCA in right-dominant hearts). Inferior MI → AV block.',
    pts: [[-1.5, -5, -4.3], [-1.1, -3.5, -4.6]], organs: ['av-node'],
  },
  {
    id: 'pda', name: 'Posterior descending a. (PDA)', size: 's', from: 'rca',
    fact: 'In the posterior interventricular groove with the middle cardiac vein. From the RCA if right-dominant. Sole supply of the posteromedial papillary muscle; septal branches feed the posterior 1/3 of the septum.',
    pts: [[0.5, -7.6, -3.4], [2, -9, -2.5]], organs: ['inf-wall', 'post-septum', 'pm-papillary'],
  },
  // Arch branches, out of the roof.
  {
    id: 'bct', name: 'Brachiocephalic trunk', size: 'l', from: 'aorta', o: [-0.45, 7.6, 1.0],
    fact: 'First arch branch. Splits behind the right sternoclavicular joint into the right common carotid and right subclavian.',
    pts: [[-1.2, 11, 0.8], [-2, 13, 0.8]],
  },
  // Thoracic aorta
  {
    id: 'bronchial', name: 'Bronchial aa.', size: 's', from: 'aorta', o: [3, -1, -7.4],
    fact: 'Systemic (oxygenated) supply to the bronchi and lung tissue. Source of massive hemoptysis.',
    pts: [[4.6, -1, -6], [6.6, -0.5, -5.5]], organs: ['bronchi'],
  },
  {
    id: 'esophageal', name: 'Esophageal aa.', size: 's', from: 'aorta', o: [2.6, -6, -7.5],
    fact: 'Thoracic aorta feeds the middle esophagus. Upper: inferior thyroid a. Lower: left gastric a.',
    pts: [[1.2, -6.8, -6.2], [0, -7.6, -5.8]], organs: ['esoph-mid'],
  },
  {
    id: 'intercostal', name: 'Posterior intercostal aa.', size: 's', from: 'aorta', o: [2.4, -9, -7.6],
    fact: 'Run along the bottom of each rib with the vein and nerve (VAN, top to bottom). Place chest tubes over the top of the rib.',
    pts: [[4.6, -9.6, -9], [8, -10, -9.5]], organs: ['chest-wall'],
  },
  // Abdomen, top to bottom.
  ...(['l', 'r'] as const).map((s): Artery => ({
    id: `${s}-inf-phrenic`, name: `${s === 'l' ? 'Left' : 'Right'} inferior phrenic a.`, size: 's', from: 'aorta', o: [1.1, -21, -6.3],
    fact: 'First abdominal branches. Feed the undersurface of the diaphragm and give the superior suprarenal arteries.',
    pts: s === 'l' ? [[2.6, -20.2, -5.8], [4.6, -18.6, -5]] : [[-0.6, -20.4, -5.8], [-3, -18.8, -5]], organs: ['diaphragm'],
  })),
  {
    id: 'celiac', name: 'Celiac trunk', size: 'l', from: 'aorta', o: [0.9, -23, -5.8],
    fact: 'T12, foregut artery, straight out the front of the aorta. Trifurcates into left gastric, splenic and common hepatic. Foregut = esophagus to proximal duodenum, plus liver, gallbladder, pancreas, spleen (spleen is mesoderm, but celiac-fed).',
    pts: [[0.9, -23.3, -3.6], [0.9, -23.5, -2]],
  },
  {
    id: 'l-gastric', name: 'Left gastric a.', size: 's', from: 'celiac',
    fact: 'Lesser curvature and lower esophagus. Bleeds in ulcers of the lesser curvature.',
    pts: [[1.8, -21.6, -1], [2.6, -19.6, -0.4]], organs: ['lesser-curve'],
  },
  {
    id: 'splenic', name: 'Splenic a.', size: 'm', from: 'celiac',
    fact: 'Tortuous course to the left along the top of the pancreas. Gives pancreatic branches, short gastrics and the left gastroepiploic.',
    pts: [[3.6, -23.2, -2.6], [5.6, -22.8, -3.4], [7.6, -21.8, -4.4], [9.6, -20.6, -5]], organs: ['spleen'],
  },
  {
    id: 'pancreatic', name: 'Pancreatic branches (splenic a.)', size: 's', from: 'splenic', o: [5, -22.9, -3.2],
    fact: 'The splenic artery runs along the top of the pancreas and feeds the body and tail through many small branches (dorsal and great pancreatic aa.).',
    pts: [[5, -24.6, -3.6], [5.4, -26, -4]], organs: ['pancreas-body'],
  },
  {
    id: 'l-gastroepiploic', name: 'Left gastroepiploic a.', size: 's', from: 'splenic', o: [7.4, -21.9, -4.3],
    fact: 'Runs along the greater curvature and meets the right gastroepiploic (from the gastroduodenal).',
    pts: [[7.8, -23.4, -2.4], [7, -25, 0]], organs: ['greater-curve'],
  },
  {
    id: 'short-gastric', name: 'Short gastric aa.', size: 's', from: 'splenic', o: [8.6, -21.2, -4.7],
    fact: 'From the splenic artery to the fundus. Poor collaterals: fundus is at risk if the splenic artery is tied off.',
    pts: [[8.4, -19.4, -3.6], [7.4, -17.8, -2.6]], organs: ['fundus'],
  },
  {
    id: 'common-hepatic', name: 'Common hepatic a.', size: 'm', from: 'celiac',
    fact: 'Celiac branch that runs to the right and splits into the gastroduodenal and the proper hepatic arteries.',
    pts: [[-1.4, -23.6, -2.3], [-3, -23.6, -2.5]],
  },
  {
    id: 'gda', name: 'Gastroduodenal a. (GDA)', size: 's', from: 'common-hepatic',
    fact: 'Runs down behind the 1st part of the duodenum. A posterior duodenal ulcer erodes into it and bleeds.',
    pts: [[-3.2, -25, -1.6], [-3.1, -27.2, -0.8]], organs: ['duodenum'],
  },
  {
    id: 'sup-pd', name: 'Superior pancreaticoduodenal aa.', size: 's', from: 'gda', o: [-3.15, -25.6, -1.4],
    fact: 'From the GDA (celiac). Meet the inferior pancreaticoduodenal arteries (SMA): a celiac–SMA collateral around the pancreatic head.',
    pts: [[-2.4, -26.4, -2.8], [-2.4, -27.2, -3.6]], organs: ['pancreas-head-up'],
  },
  {
    id: 'proper-hepatic', name: 'Proper hepatic a.', size: 's', from: 'common-hepatic',
    fact: 'Runs up in the hepatoduodenal ligament with the portal vein and common bile duct (portal triad; Pringle maneuver clamps it).',
    pts: [[-3.5, -21.6, -2], [-4, -19.6, -2]],
  },
  {
    id: 'l-hepatic', name: 'Left hepatic a.', size: 's', from: 'proper-hepatic',
    fact: 'Feeds the left lobe of the liver.',
    pts: [[-2.6, -18.2, -1.4], [-0.6, -17, -0.4]], organs: ['liver-l'],
  },
  {
    id: 'r-hepatic', name: 'Right hepatic a.', size: 's', from: 'proper-hepatic',
    fact: 'Feeds the right lobe and gives the cystic artery in Calot triangle.',
    pts: [[-5.6, -18.6, -2.6], [-8.2, -17.6, -3.2]], organs: ['liver-r'],
  },
  {
    id: 'cystic', name: 'Cystic a.', size: 's', from: 'r-hepatic', o: [-5.4, -18.7, -2.5],
    fact: 'Usually from the right hepatic artery, in the cystohepatic (Calot) triangle. Tied in cholecystectomy.',
    pts: [[-5.8, -20.2, -0.6], [-5.8, -21.2, 1]], organs: ['gallbladder'],
  },
  {
    id: 'sma', name: 'Superior mesenteric a. (SMA)', size: 'l', from: 'aorta', o: [0.6, -26.5, -5],
    fact: 'L1, midgut artery, out the front of the aorta and down in front of the 3rd part of the duodenum and the left renal vein. Distal duodenum to proximal 2/3 of the transverse colon. Acute mesenteric ischemia: pain out of proportion to exam (often an embolus from AF).',
    pts: [[0.6, -27, -2.6], [0.5, -29, -0.5], [0, -33, 1], [-1.5, -38, 1]],
  },
  {
    id: 'inf-pd', name: 'Inferior pancreaticoduodenal aa.', size: 's', from: 'sma', o: [0.6, -27.4, -2.2],
    fact: 'First SMA branches, to the lower pancreatic head and duodenum.',
    pts: [[-0.8, -28, -1.6], [-1.9, -29.2, -1]], organs: ['pancreas-head-low'],
  },
  {
    id: 'middle-colic', name: 'Middle colic a.', size: 's', from: 'sma', o: [0.5, -29.2, -0.4],
    fact: 'SMA branch to the proximal 2/3 of the transverse colon.',
    pts: [[0.5, -28.4, 1.6], [0.3, -27.4, 3.6]], organs: ['transverse'],
  },
  {
    id: 'jejunal', name: 'Jejunal and ileal aa.', size: 's', from: 'sma', o: [0.25, -31, 0.3],
    fact: 'Arcades in the mesentery, off the left side of the SMA. Jejunum: long vasa recta, few arcades. Ileum: short vasa recta, many arcades.',
    pts: [[2.6, -31.4, 1.2], [5, -31.8, 1.8]], organs: ['jejunum'],
  },
  {
    id: 'right-colic', name: 'Right colic a.', size: 's', from: 'sma', o: [-0.2, -34, 1],
    fact: 'SMA branch to the ascending colon.',
    pts: [[-3, -34, 1.2], [-6, -33.6, 0.6]], organs: ['ascending'],
  },
  {
    id: 'ileocolic', name: 'Ileocolic a.', size: 's', from: 'sma',
    fact: 'Terminal SMA branch to the terminal ileum, cecum and appendix.',
    pts: [[-3.4, -40.6, 0.6], [-5, -42, 0]], organs: ['cecum'],
  },
  {
    id: 'appendicular', name: 'Appendicular a.', size: 's', from: 'ileocolic', o: [-2.8, -40, 0.8],
    fact: 'From the ileocolic artery, in the mesoappendix. An end artery: a blocked appendix goes gangrenous and perforates.',
    pts: [[-2.9, -42.4, 1.8], [-2.8, -44, 2.6]], organs: ['appendix'],
  },
  ...(['l', 'r'] as const).flatMap((s): Artery[] => {
    const x = s === 'l' ? 1 : -1, S = s === 'l' ? 'Left' : 'Right';
    return [
      {
        id: `${s}-renal-a`, name: `${S} renal a.`, size: 'm', from: 'aorta', o: [0.5, -28.6, -4.9],
        fact: s === 'l'
          ? 'L1–L2, straight out the left side of the aorta. Renal artery stenosis: atherosclerosis (older men) or fibromuscular dysplasia (young women).'
          : 'L1–L2, out the right side. Longer than the left; runs behind the IVC.',
        pts: [[x * 3, -28.7, -5.5], [x * 6.4, -28.6, -6.6]], organs: [`${s}-kidney`],
      },
      {
        id: `${s}-inf-suprarenal`, name: `${S} inferior suprarenal a.`, size: 's', from: `${s}-renal-a`, o: [x * 3.8, -28.7, -5.8],
        fact: 'Small branch of the renal artery to the adrenal. The adrenal also gets superior (from the inferior phrenic) and middle (from the aorta) suprarenal arteries.',
        pts: [[x * 4.1, -26.6, -6.1], [x * 4.5, -25, -6.3]], organs: [`${s}-adrenal`],
        flag: 'The game reaches the adrenal only through the inferior suprarenal; it has three arteries.',
      },
      {
        id: `${s}-gonadal-a`, name: `${S} gonadal a.`, size: 's', from: 'aorta', o: [0.3, -31, -4.8],
        fact: 'Testicular or ovarian artery, straight off the front of the aorta at L2 (gonads start near the kidneys and descend). Ovarian a. runs in the suspensory (infundibulopelvic) ligament.',
        pts: [[x * 1.6, -31.6, -3.4], [x * 3, -36, -3], [x * 4.6, -46, -1.4], [x * 6, -58, 2]], organs: [`${s}-gonad`],
      },
    ];
  }),
  {
    id: 'ima', name: 'Inferior mesenteric a. (IMA)', size: 'm', from: 'aorta', o: [0.1, -36, -4.6],
    fact: 'L3, hindgut artery, out the front of the aorta and off to the left. Distal 1/3 transverse colon to upper rectum. Splenic flexure is the SMA/IMA watershed: ischemic colitis.',
    pts: [[0.6, -37, -2.6], [1.5, -39, -1.3], [1.6, -42, -1]],
  },
  {
    id: 'left-colic', name: 'Left colic a.', size: 's', from: 'ima', o: [1.2, -38.3, -1.6],
    fact: 'IMA branch to the distal transverse and descending colon.',
    pts: [[3.6, -37.6, -0.4], [6, -36, 0]], organs: ['descending'],
  },
  {
    id: 'sigmoid-a', name: 'Sigmoid aa.', size: 's', from: 'ima', o: [1.6, -40.4, -1.1],
    fact: 'IMA branches to the sigmoid colon.',
    pts: [[3.5, -42, 0.2], [4.5, -45, 1.2]], organs: ['sigmoid'],
  },
  {
    id: 'sup-rectal', name: 'Superior rectal a.', size: 's', from: 'ima',
    fact: 'End of the IMA. Upper rectum. Rectosigmoid junction is a watershed (sup. rectal vs sigmoid aa.).',
    pts: [[1, -45, 0], [0.3, -50, -1], [0, -55, -3]], organs: ['rectum-upper'],
  },
  {
    id: 'median-sacral', name: 'Median sacral a.', size: 's', from: 'aorta',
    fact: 'Small midline branch from the back of the aortic bifurcation to the sacrum and coccyx.',
    pts: [[0, -46, -6.2], [0, -52, -8.2]], organs: ['sacrum'],
  },
  // Back of the brain: both vertebral arteries join into one basilar.
  {
    id: 'basilar', name: 'Basilar a.', size: 'm', from: 'l-vert',
    fact: 'Formed by the two vertebral arteries at the pons–medulla junction. Gives AICA, pontine and superior cerebellar arteries, then splits into the PCAs. Occlusion: locked-in syndrome.',
    pts: [[0, 35.5, -2.2], [0, 40, -1.6]],
  },
  {
    id: 'pontine', name: 'Pontine aa.', size: 's', from: 'basilar', o: [0, 36.8, -2.1],
    fact: 'Small paramedian branches straight back off the basilar into the pons.',
    pts: [[0, 37, -3.6], [0, 37.2, -5]], organs: ['pons'],
  },
  ...(['l', 'r'] as const).flatMap((s): Artery[] => {
    const x = s === 'l' ? 1 : -1, S = s === 'l' ? 'Left' : 'Right';
    return [
      {
        id: `${s}-aica`, name: `${S} anterior inferior cerebellar a. (AICA)`, size: 's', from: 'basilar', o: [0, 34.4, -2.3],
        fact: 'Lateral pontine syndrome: facial paralysis, deafness, vertigo, ipsilateral ataxia.',
        pts: [[x * 2, 34.2, -3], [x * 4, 33.6, -4.6]], organs: ['lat-pons'],
      },
      {
        id: `${s}-sup-cerebellar`, name: `${S} superior cerebellar a.`, size: 's', from: 'basilar', o: [0, 38.6, -1.8],
        fact: 'Last basilar branches before the PCAs. Superior cerebellum and upper pons.',
        pts: [[x * 2, 38.6, -2.8], [x * 3.8, 38, -5.2]], organs: ['sup-cerebellum'],
      },
      {
        id: `${s}-pca`, name: `${S} posterior cerebral a. (PCA)`, size: 's', from: 'basilar',
        fact: 'Occipital lobe. Stroke: contralateral homonymous hemianopia with macular sparing.',
        pts: [[x * 2, 40.6, -2.3], [x * 4.5, 40.5, -6]], organs: ['occipital'],
      },
    ];
  }),
];

type Side = 'l' | 'r';

/** Head, neck, arm, pelvis and leg arteries for one side, mirrored across the midline. */
function side(s: Side): Artery[] {
  const S = s === 'l' ? 'Left' : 'Right', x = s === 'l' ? 1 : -1;
  const p = (id: string) => `${s}-${id}`;
  const m = (pts: P3[]): P3[] => pts.map(([a, b, c]) => [a * x, b, c]);
  const at = (a: number, b: number, c: number): P3 => [a * x, b, c];
  return [
    // Neck and head
    {
      id: p('cca'), name: `${S} common carotid a.`, size: 'l',
      ...(s === 'l' ? { from: 'aorta', o: [0.9, 9.3, -1.0] as P3 } : { from: 'bct' }),
      fact: s === 'l'
        ? 'Straight off the aortic arch. Splits at C4 (upper thyroid cartilage) into internal and external carotids; the carotid sinus is at the split.'
        : 'From the brachiocephalic trunk. Splits at C4 into internal and external carotids; the carotid sinus is at the split.',
      pts: s === 'l' ? [[1.6, 13, 0.2], [2.4, 17, 1], [2.6, 23, 1]] : [[-2.3, 17, 1], [-2.6, 23, 1]],
    },
    {
      id: p('ica'), name: `${S} internal carotid a.`, size: 'm', from: p('cca'),
      fact: 'No branches in the neck; runs up behind the external carotid. Gives the ophthalmic artery, then ends as the ACA and MCA. Carotid stenosis: amaurosis fugax, TIA.',
      pts: m([[2.9, 26, -0.6], [2.6, 30, -1], [2, 32, 0]]),
    },
    {
      id: p('ophthalmic'), name: `${S} ophthalmic a.`, size: 's', from: p('ica'), o: at(2.3, 31.4, -0.5),
      fact: 'First ICA branch, forward into the orbit. Gives the central retinal artery: occlusion = sudden painless vision loss, cherry-red spot.',
      pts: m([[2.6, 31.8, 2], [3, 32.2, 4.6]]), organs: ['retina'],
    },
    {
      id: p('mca'), name: `${S} middle cerebral a. (MCA)`, size: 's', from: p('ica'),
      fact: 'Most common stroke artery. Runs out to the side of the brain. Lateral cortex: contralateral face and arm > leg, aphasia if dominant side, hemineglect if not.',
      pts: m([[4.5, 33, -0.3], [7, 34, -0.5]]), organs: ['lateral-cortex'],
    },
    {
      id: p('aca'), name: `${S} anterior cerebral a. (ACA)`, size: 's', from: p('ica'),
      fact: 'Runs forward and up along the midline. Medial frontal and parietal cortex. Stroke: contralateral leg and foot weakness and numbness.',
      pts: m([[1, 33.6, 1], [0.5, 36, 3]]), organs: ['medial-cortex'],
    },
    {
      id: p('eca'), name: `${S} external carotid a.`, size: 'm', from: p('cca'),
      fact: 'Face, scalp, neck; runs up in front of the internal carotid. Branches: superior thyroid, lingual, facial, ... maxillary, superficial temporal.',
      pts: m([[2.6, 25, 2], [3, 28, 2.5], [4, 31, 1.5]]),
    },
    {
      id: p('sup-thyroid'), name: `${S} superior thyroid a.`, size: 's', from: p('eca'), o: at(2.6, 24.2, 1.6),
      fact: 'First ECA branch, down to the upper thyroid pole. Runs with the external branch of the superior laryngeal nerve (cricothyroid).',
      pts: m([[2.1, 22.4, 2.8], [1.5, 19.6, 2.8]]), organs: ['thyroid-up'],
    },
    {
      id: p('facial'), name: `${S} facial a.`, size: 's', from: p('eca'), o: at(2.8, 27, 2.3),
      fact: 'Hooks over the mandible in front of the masseter (palpable pulse). Face and lips.',
      pts: m([[3.6, 27.4, 4], [3.1, 28.4, 6.6]]), organs: ['face'],
    },
    {
      id: p('maxillary'), name: `${S} maxillary a.`, size: 's', from: p('eca'),
      fact: 'Terminal ECA branch, deep and forward. Gives the middle meningeal and ends as the sphenopalatine (posterior epistaxis).',
      pts: m([[3, 30.6, 3], [1.6, 31, 5]]), organs: ['post-nose'],
    },
    {
      id: p('mid-meningeal'), name: `${S} middle meningeal a.`, size: 's', from: p('maxillary'), o: at(3.4, 30.8, 2.4),
      fact: 'Up through the foramen spinosum, under the pterion. Torn by a temporal fracture: epidural hematoma with a lucid interval.',
      pts: m([[4.3, 32.6, 2.6], [5.5, 34, 2]]), organs: ['dura'],
    },
    {
      id: p('sup-temporal'), name: `${S} superficial temporal a.`, size: 's', from: p('eca'),
      fact: 'Terminal ECA branch, up in front of the ear. Giant cell arteritis: headache, jaw claudication, biopsy here.',
      pts: m([[5, 34, 1], [5.5, 37, 0.4]]), organs: ['temple'],
    },
    // Subclavian and arm
    {
      id: p('sca'), name: `${S} subclavian a.`, size: 'l',
      ...(s === 'l' ? { from: 'aorta', o: [2.2, 9.2, -2.6] as P3 } : { from: 'bct' }),
      fact: s === 'l'
        ? 'Straight off the arch. Branches: vertebral (up), internal thoracic (down), thyrocervical. Subclavian steal: stenosis before the vertebral → arm use pulls blood backward from the brain.'
        : 'From the brachiocephalic trunk. Branches: vertebral (up), internal thoracic (down), thyrocervical.',
      pts: s === 'l' ? [[3.5, 12.5, -1.5], [5, 13.5, -0.6], [7, 13.4, -0.2], [10, 12.5, -0.5]] : [[-4, 13.5, 0.3], [-7, 13.4, -0.2], [-10, 12.5, -0.5]],
    },
    {
      id: p('vert'), name: `${S} vertebral a.`, size: 'm', from: p('sca'), o: at(5.3, 13.5, -0.5),
      fact: 'Up through the transverse foramina of C6–C1. Gives the PICA, then joins the other vertebral to form the basilar.',
      pts: [...m([[5, 16, -2.6], [4, 24, -3.6], [2.5, 30, -3.5], [0.4, 32.8, -2.7]]), [0, 33.4, -2.6]],
      ...(s === 'r' ? { next: 'basilar' } : {}),
    },
    {
      id: p('pica'), name: `${S} posterior inferior cerebellar a. (PICA)`, size: 's', from: p('vert'), o: at(1.6, 31.4, -3.2),
      fact: 'Lateral medullary (Wallenberg) syndrome: dysphagia, hoarseness, ipsilateral face and contralateral body pain/temp loss, Horner, vertigo.',
      pts: m([[3, 31, -4.6], [4, 30, -6]]), organs: ['lat-medulla'],
    },
    {
      id: p('int-thoracic'), name: `${S} internal thoracic a.`, size: 's', from: p('sca'), o: at(6.2, 13.4, -0.3),
      fact: 'Runs down behind the costal cartilages. The left one is the go-to CABG graft to the LAD. Continues as the superior epigastric.',
      pts: m([[5.8, 11.6, 1.8], [3.4, 5, 5.2], [3.2, -8, 5.6]]), organs: ['ant-chest'],
    },
    {
      id: p('thyrocervical'), name: `${S} thyrocervical trunk`, size: 's', from: p('sca'), o: at(7.4, 13.3, -0.25),
      fact: 'Short trunk up off the subclavian. Gives the inferior thyroid artery (lower thyroid pole, runs near the recurrent laryngeal nerve).',
      pts: m([[7.4, 15.6, 0], [5.6, 17.4, 1.2]]), organs: ['thyroid-low'],
    },
    {
      id: p('axillary'), name: `${S} axillary a.`, size: 'm', from: p('sca'),
      fact: 'From the lateral border of the 1st rib to the lower border of teres major.',
      pts: m([[13, 11.6, 0], [16, 9.4, 0]]),
    },
    {
      id: p('lat-thoracic'), name: `${S} lateral thoracic a.`, size: 's', from: p('axillary'), o: at(12, 11.9, 0),
      fact: 'Runs down the chest wall with the long thoracic nerve (serratus anterior, winged scapula). Feeds the lateral breast.',
      pts: m([[12.2, 9.4, 1.8], [11.6, 4.4, 3]]), organs: ['lat-breast'],
    },
    {
      id: p('post-circumflex'), name: `${S} posterior circumflex humeral a.`, size: 's', from: p('axillary'), o: at(15, 10.2, 0),
      fact: 'Wraps backward around the surgical neck of the humerus with the axillary nerve. Surgical neck fracture hurts both.',
      pts: m([[16, 10.6, -2], [17.6, 10.6, -2.8]]), organs: ['deltoid'],
    },
    {
      id: p('brachial'), name: `${S} brachial a.`, size: 'm', from: p('axillary'),
      fact: 'Down the medial arm with the median nerve. Supracondylar fracture can injure it. Splits at the cubital fossa into radial and ulnar.',
      pts: m([[17, 4, 0.5], [17.5, -6, 1], [17.5, -14, 2]]),
    },
    {
      id: p('deep-brachial'), name: `${S} deep brachial a.`, size: 's', from: p('brachial'), o: at(17, 3, 0.5),
      fact: 'Runs back into the radial groove with the radial nerve (midshaft humerus fracture hurts both).',
      pts: m([[17.6, 1, -1.6], [18.2, -4, -2.2]]), organs: ['post-arm'],
    },
    {
      id: p('radial'), name: `${S} radial a.`, size: 's', from: p('brachial'),
      fact: 'Thumb side of the forearm, pulse at the wrist, mostly forms the deep palmar arch. Check the Allen test before an ABG.',
      pts: m([[19, -20, 3], [20, -30, 3.5]]), organs: ['thumb-side'],
    },
    {
      id: p('ulnar'), name: `${S} ulnar a.`, size: 's', from: p('brachial'),
      fact: 'Pinky side of the forearm, mostly forms the superficial palmar arch. Hypothenar hammer syndrome.',
      pts: m([[16.4, -20, 3], [15.8, -30, 3.5]]), organs: ['pinky-side'],
    },
    // Pelvis and leg
    {
      id: p('cia'), name: `${S} common iliac a.`, size: 'l', from: 'aorta',
      fact: s === 'l'
        ? 'From the aortic bifurcation (L4). Splits at the sacroiliac joint into internal and external iliacs.'
        : 'From the aortic bifurcation (L4). Crosses over the left common iliac vein (May–Thurner compression → left leg DVT).',
      pts: m([[2.5, -46, -3.6], [4, -48.6, -3.6]]),
    },
    {
      id: p('iia'), name: `${S} internal iliac a.`, size: 'm', from: p('cia'),
      fact: 'Dives back into the pelvis. Pelvic organs, buttock and perineum.',
      pts: m([[4.2, -51, -5.6], [3.8, -54, -7], [3, -57, -7.6]]),
    },
    {
      id: p('sup-gluteal'), name: `${S} superior gluteal a.`, size: 's', from: p('iia'), o: at(4.2, -51.3, -5.7),
      fact: 'Leaves the pelvis backward above piriformis with the superior gluteal nerve (gluteus medius: Trendelenburg sign).',
      pts: m([[5.6, -51.4, -8.6], [7, -52.4, -10]]), organs: ['buttock'],
    },
    {
      id: p('sup-vesical'), name: `${S} superior vesical a.`, size: 's', from: p('iia'), o: at(4.1, -52.6, -6.2),
      fact: 'Forward to the bladder dome. Comes off the patent part of the umbilical artery (the rest becomes the medial umbilical ligament).',
      pts: m([[3, -53, -3.6], [1.4, -53.6, -1]]), organs: ['bladder'],
    },
    {
      id: p('uterine'), name: `${S} uterine a.`, size: 's', from: p('iia'), o: at(3.9, -54, -7),
      fact: 'Runs medially in the cardinal ligament and crosses over the ureter ("water under the bridge"): the ureter can be tied in a hysterectomy.',
      pts: m([[2.2, -55, -5.4], [0.9, -55.6, -4.8]]), organs: ['uterus'],
    },
    {
      id: p('mid-rectal'), name: `${S} middle rectal a.`, size: 's', from: p('iia'), o: at(3.4, -55.6, -7.4),
      fact: 'Internal iliac branch to the middle rectum.',
      pts: m([[2, -56.6, -8.6], [1, -57.4, -8.4]]), organs: ['rectum-mid'],
    },
    {
      id: p('int-pudendal'), name: `${S} internal pudendal a.`, size: 's', from: p('iia'),
      fact: 'Through the greater, then lesser sciatic foramen with the pudendal nerve. Perineum, erectile tissue; gives the inferior rectal artery.',
      pts: m([[3.4, -60, -6.2], [3, -63, -4]]), organs: ['perineum'],
    },
    {
      id: p('inf-rectal'), name: `${S} inferior rectal a.`, size: 's', from: p('int-pudendal'), o: at(3.25, -61.2, -5.5),
      fact: 'Anal canal below the pectinate line (somatic pain, external hemorrhoids).',
      pts: m([[1.6, -62, -6.4], [0.7, -63, -6.8]]), organs: ['anal-canal'],
    },
    {
      id: p('eia'), name: `${S} external iliac a.`, size: 'l', from: p('cia'),
      fact: 'Runs along the pelvic brim. Becomes the femoral artery under the inguinal ligament.',
      pts: m([[6, -52, -2], [7.5, -56, 0.5]]),
    },
    {
      id: p('inf-epigastric'), name: `${S} inferior epigastric a.`, size: 's', from: p('eia'), o: at(7.1, -55.1, 0),
      fact: 'Up the back of rectus abdominis. Landmark: indirect inguinal hernias are lateral to it, direct hernias medial (MDs don\'t lie).',
      pts: m([[6, -54, 2.6], [5, -48, 3.6]]), organs: ['ant-abd-wall'],
    },
    {
      id: p('femoral'), name: `${S} femoral a.`, size: 'l', from: p('eia'),
      fact: 'In the femoral triangle: NAVEL lateral to medial (nerve, artery, vein, empty space, lymphatics). Becomes popliteal at the adductor hiatus.',
      pts: m([[7.8, -61, 1.4], [7.5, -70, 0.4], [7, -80, -1.5]]),
    },
    {
      id: p('deep-femoral'), name: `${S} deep femoral a. (profunda femoris)`, size: 'm', from: p('femoral'), o: at(7.8, -62, 1.3),
      fact: 'Main supply of the thigh muscles; leaves the femoral backward and laterally. Its medial circumflex branch feeds the femoral head (avascular necrosis with neck fracture).',
      pts: m([[9.2, -64.6, -1], [9.6, -74, -2]]), organs: ['thigh'],
    },
    {
      id: p('popliteal'), name: `${S} popliteal a.`, size: 'm', from: p('femoral'),
      fact: 'Deepest structure in the popliteal fossa; injured in knee dislocation. Popliteal aneurysm = pulsatile mass behind the knee.',
      pts: m([[7, -85, -3.6], [7, -88, -3.6]]),
    },
    {
      id: p('ant-tibial'), name: `${S} anterior tibial a.`, size: 's', from: p('popliteal'),
      fact: 'Forward through the interosseous membrane to the front of the leg, then becomes the dorsalis pedis at the ankle.',
      pts: m([[8, -90, -1], [8.2, -106, 0.5]]),
    },
    {
      id: p('dorsalis-pedis'), name: `${S} dorsalis pedis a.`, size: 's', from: p('ant-tibial'),
      fact: 'Pulse on the dorsum of the foot, lateral to the extensor hallucis longus tendon.',
      pts: m([[8, -110, 3], [7.5, -111, 8]]), organs: ['dorsum-foot'],
    },
    {
      id: p('post-tibial'), name: `${S} posterior tibial a.`, size: 's', from: p('popliteal'),
      fact: 'Down the back of the leg; pulse behind the medial malleolus (tarsal tunnel, with the tibial nerve). Feeds the sole.',
      pts: m([[7, -93, -4.6], [6.5, -108, -3.6], [6.2, -112, -1], [6.5, -113, 3]]), organs: ['sole'],
    },
  ];
}

export const ARTERIES: Artery[] = [...core, ...side('l'), ...side('r')];

/** Where every shift starts: the aortic valve. */
export const ARTERY_ROOT = 'aorta';
