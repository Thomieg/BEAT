// Vasc Taxi arteries: the road map the RBC taxi drives from the aortic valve out to each organ.
//
// Each artery is a road. Driving down it you meet its junctions in order. A junction is one street sign
// with three lanes [left, middle, right]:
//   - another artery's id: an off-ramp onto that artery
//   - the artery's own id: "keep going" on this road
//   - '@organ-id': an exit straight into an organ (a capillary bed, where the taxi drops off O2)
//   - null: lane closed
// After the last junction the road either ends in an organ (`end`), becomes a new road with no
// choice (`next`, e.g. axillary → brachial at teres major), or stops (when its last junction has no
// "keep going" lane).
// Lanes for paired branches follow the patient's side (left lane = patient's left) where it matters.
// The left and right head, arm and pelvis trees are built from one template below, so both sides
// reach the same organs. `flag` = worth a UWorld check; it shows on the card.

export type Lane = string | null;

export interface Artery {
  id: string;
  name: string;
  /** One line for the card: what it is, what it feeds, the Step hook. */
  fact: string;
  junctions: [Lane, Lane, Lane][];
  end?: string;
  next?: string;
  flag?: string;
}

const core: Artery[] = [
  // Heart and aorta
  {
    id: 'asc-ao', name: 'Ascending aorta',
    fact: 'Leaves the left ventricle through the aortic valve. Its first branches, the coronaries, fill in diastole.',
    junctions: [['lca', 'arch', 'rca']],
  },
  {
    id: 'lca', name: 'Left main coronary a.',
    fact: 'Short trunk off the left aortic sinus. Splits into the LAD and the circumflex. Left main occlusion is a widowmaker-level MI.',
    junctions: [['lcx', null, 'lad']],
  },
  {
    id: 'lad', name: 'Left anterior descending (LAD)',
    fact: 'Most commonly occluded coronary artery. Runs in the anterior interventricular groove with the great cardiac vein. ST elevation V1–V4.',
    junctions: [['@ant-septum', 'lad', 'diagonal']],
    end: 'apex',
  },
  {
    id: 'diagonal', name: 'Diagonal branch (of LAD)',
    fact: 'Runs over the anterolateral left ventricle. Leads I, aVL, V5–V6 when the anterolateral wall is hit.',
    junctions: [], end: 'antlat-wall',
  },
  {
    id: 'lcx', name: 'Left circumflex a.',
    fact: 'Runs in the left atrioventricular groove. Lateral MI: I, aVL, V5–V6. Gives the PDA in left-dominant hearts (~10%).',
    junctions: [['om', 'lcx', null]],
    end: 'post-lat-wall',
  },
  {
    id: 'om', name: 'Obtuse marginal a.',
    fact: 'Branch of the circumflex to the lateral wall of the left ventricle.',
    junctions: [], end: 'lat-wall',
  },
  {
    id: 'rca', name: 'Right coronary a.',
    fact: 'Runs in the right atrioventricular groove. Gives the PDA in right-dominant hearts (~85%). Inferior MI: II, III, aVF; watch for bradycardia and AV block.',
    junctions: [[null, 'rca', 'sa-nodal'], ['pda', 'av-nodal', 'acute-marginal']],
  },
  {
    id: 'sa-nodal', name: 'SA nodal a.',
    fact: 'From the RCA in most people (~60%), otherwise from the circumflex.',
    junctions: [], end: 'sa-node',
    flag: '"From the RCA in ~60%" is the usual teaching; double-check the percentage.',
  },
  {
    id: 'av-nodal', name: 'AV nodal a.',
    fact: 'Arises from the dominant artery at the crux (the RCA in right-dominant hearts). Inferior MI → AV block.',
    junctions: [], end: 'av-node',
  },
  {
    id: 'acute-marginal', name: 'Acute marginal a.',
    fact: 'RCA branch along the sharp right border of the heart. Feeds the right ventricle: RV infarct = hypotension, clear lungs, JVD; avoid nitrates.',
    junctions: [], end: 'rv',
  },
  {
    id: 'pda', name: 'Posterior descending a. (PDA)',
    fact: 'In the posterior interventricular groove with the middle cardiac vein. From the RCA if right-dominant. Sole supply of the posteromedial papillary muscle.',
    junctions: [['@post-septum', 'pda', '@pm-papillary']],
    end: 'inf-wall',
  },
  {
    id: 'arch', name: 'Aortic arch',
    fact: 'Three branches, right to left: brachiocephalic trunk, left common carotid, left subclavian. Ligamentum arteriosum hooks under it.',
    junctions: [['l-cca', 'arch', 'bct'], ['l-sca', 'desc-ao', null]],
  },
  {
    id: 'bct', name: 'Brachiocephalic trunk',
    fact: 'First arch branch. Splits behind the right sternoclavicular joint into the right common carotid and right subclavian.',
    junctions: [['r-cca', null, 'r-sca']],
  },
  {
    id: 'desc-ao', name: 'Descending thoracic aorta',
    fact: 'From the arch to the diaphragm (aortic hiatus, T12). Gives bronchial, esophageal and posterior intercostal arteries. Common site of traumatic tear: just past the ligamentum arteriosum.',
    junctions: [['bronchial', 'desc-ao', 'esophageal'], ['intercostal', 'desc-ao', null]],
    next: 'abd-ao',
  },
  {
    id: 'bronchial', name: 'Bronchial aa.',
    fact: 'Systemic (oxygenated) supply to the bronchi and lung tissue. Source of massive hemoptysis.',
    junctions: [], end: 'bronchi',
  },
  {
    id: 'esophageal', name: 'Esophageal aa.',
    fact: 'Thoracic aorta feeds the middle esophagus. Upper: inferior thyroid a. Lower: left gastric a.',
    junctions: [], end: 'esoph-mid',
  },
  {
    id: 'intercostal', name: 'Posterior intercostal aa.',
    fact: 'Run along the bottom of each rib with the vein and nerve (VAN, top to bottom). Place chest tubes over the top of the rib.',
    junctions: [], end: 'chest-wall',
  },
  // Abdomen
  {
    id: 'abd-ao', name: 'Abdominal aorta',
    fact: 'T12 to L4. Celiac T12, SMA L1, renals L1–L2, gonadals L2, IMA L3, bifurcation L4. AAA: usually below the renals.',
    junctions: [
      ['inf-phrenic', 'abd-ao', 'celiac'],
      [null, 'abd-ao', 'sma'],
      ['l-renal-a', 'abd-ao', 'r-renal-a'],
      ['l-gonadal-a', 'abd-ao', 'r-gonadal-a'],
      [null, 'abd-ao', 'ima'],
      ['l-cia', 'median-sacral', 'r-cia'],
    ],
  },
  {
    id: 'inf-phrenic', name: 'Inferior phrenic aa.',
    fact: 'First abdominal branches. Feed the undersurface of the diaphragm and give the superior suprarenal arteries.',
    junctions: [], end: 'diaphragm',
  },
  {
    id: 'celiac', name: 'Celiac trunk',
    fact: 'T12, foregut artery. Trifurcates into left gastric, splenic and common hepatic. Foregut = esophagus to proximal duodenum, plus liver, gallbladder, pancreas, spleen (spleen is mesoderm, but celiac-fed).',
    junctions: [['l-gastric', 'common-hepatic', 'splenic']],
  },
  {
    id: 'l-gastric', name: 'Left gastric a.',
    fact: 'Lesser curvature and lower esophagus. Bleeds in ulcers of the lesser curvature.',
    junctions: [], end: 'lesser-curve',
  },
  {
    id: 'splenic', name: 'Splenic a.',
    fact: 'Tortuous course along the top of the pancreas. Gives pancreatic branches, short gastrics and the left gastroepiploic.',
    junctions: [['@pancreas-body', 'splenic', null], ['short-gastric', 'splenic', 'l-gastroepiploic']],
    end: 'spleen',
  },
  {
    id: 'short-gastric', name: 'Short gastric aa.',
    fact: 'From the splenic artery to the fundus. Poor collaterals: fundus is at risk if the splenic artery is tied off.',
    junctions: [], end: 'fundus',
  },
  {
    id: 'l-gastroepiploic', name: 'Left gastroepiploic a.',
    fact: 'Runs along the greater curvature and meets the right gastroepiploic (from the gastroduodenal).',
    junctions: [], end: 'greater-curve',
  },
  {
    id: 'common-hepatic', name: 'Common hepatic a.',
    fact: 'Celiac branch that splits into the gastroduodenal and the proper hepatic arteries.',
    junctions: [['gda', null, 'proper-hepatic']],
  },
  {
    id: 'gda', name: 'Gastroduodenal a. (GDA)',
    fact: 'Runs behind the 1st part of the duodenum. A posterior duodenal ulcer erodes into it and bleeds.',
    junctions: [['sup-pd', 'gda', null]],
    end: 'duodenum',
  },
  {
    id: 'sup-pd', name: 'Superior pancreaticoduodenal aa.',
    fact: 'From the GDA (celiac). Meet the inferior pancreaticoduodenal arteries (SMA): a celiac–SMA collateral around the pancreatic head.',
    junctions: [], end: 'pancreas-head-up',
  },
  {
    id: 'proper-hepatic', name: 'Proper hepatic a.',
    fact: 'Runs in the hepatoduodenal ligament with the portal vein and common bile duct (portal triad; Pringle maneuver clamps it).',
    junctions: [['l-hepatic', null, 'r-hepatic']],
  },
  {
    id: 'l-hepatic', name: 'Left hepatic a.',
    fact: 'Feeds the left lobe of the liver.',
    junctions: [], end: 'liver-l',
  },
  {
    id: 'r-hepatic', name: 'Right hepatic a.',
    fact: 'Feeds the right lobe and gives the cystic artery in Calot triangle.',
    junctions: [['cystic', 'r-hepatic', null]],
    end: 'liver-r',
  },
  {
    id: 'cystic', name: 'Cystic a.',
    fact: 'Usually from the right hepatic artery, in the cystohepatic (Calot) triangle. Tied in cholecystectomy.',
    junctions: [], end: 'gallbladder',
  },
  {
    id: 'sma', name: 'Superior mesenteric a. (SMA)',
    fact: 'L1, midgut artery: distal duodenum to proximal 2/3 of the transverse colon. Acute mesenteric ischemia: pain out of proportion to exam (often an embolus from AF).',
    junctions: [['inf-pd', 'sma', 'middle-colic'], ['jejunal', 'sma', 'right-colic']],
    next: 'ileocolic',
  },
  {
    id: 'inf-pd', name: 'Inferior pancreaticoduodenal aa.',
    fact: 'First SMA branches, to the lower pancreatic head and duodenum.',
    junctions: [], end: 'pancreas-head-low',
  },
  {
    id: 'middle-colic', name: 'Middle colic a.',
    fact: 'SMA branch to the proximal 2/3 of the transverse colon.',
    junctions: [], end: 'transverse',
  },
  {
    id: 'jejunal', name: 'Jejunal and ileal aa.',
    fact: 'Arcades in the mesentery. Jejunum: long vasa recta, few arcades. Ileum: short vasa recta, many arcades.',
    junctions: [], end: 'jejunum',
  },
  {
    id: 'right-colic', name: 'Right colic a.',
    fact: 'SMA branch to the ascending colon.',
    junctions: [], end: 'ascending',
  },
  {
    id: 'ileocolic', name: 'Ileocolic a.',
    fact: 'Terminal SMA branch to the terminal ileum, cecum and appendix.',
    junctions: [['appendicular', 'ileocolic', null]],
    end: 'cecum',
  },
  {
    id: 'appendicular', name: 'Appendicular a.',
    fact: 'From the ileocolic artery, in the mesoappendix. An end artery: a blocked appendix goes gangrenous and perforates.',
    junctions: [], end: 'appendix',
  },
  {
    id: 'l-renal-a', name: 'Left renal a.',
    fact: 'L1–L2. Also gives the inferior suprarenal artery. Renal artery stenosis: atherosclerosis (older men) or fibromuscular dysplasia (young women).',
    junctions: [['@l-adrenal', 'l-renal-a', null]],
    end: 'l-kidney',
  },
  {
    id: 'r-renal-a', name: 'Right renal a.',
    fact: 'Longer than the left; runs behind the IVC. Also gives the inferior suprarenal artery.',
    junctions: [[null, 'r-renal-a', '@r-adrenal']],
    end: 'r-kidney',
  },
  {
    id: 'l-gonadal-a', name: 'Left gonadal a.',
    fact: 'Testicular or ovarian artery, straight off the aorta at L2 (gonads start near the kidneys and descend). Ovarian a. runs in the suspensory (infundibulopelvic) ligament.',
    junctions: [], end: 'l-gonad',
  },
  {
    id: 'r-gonadal-a', name: 'Right gonadal a.',
    fact: 'Testicular or ovarian artery, straight off the aorta at L2.',
    junctions: [], end: 'r-gonad',
  },
  {
    id: 'ima', name: 'Inferior mesenteric a. (IMA)',
    fact: 'L3, hindgut artery: distal 1/3 transverse colon to upper rectum. Splenic flexure is the SMA/IMA watershed: ischemic colitis.',
    junctions: [['left-colic', 'ima', 'sigmoid-a']],
    next: 'sup-rectal',
  },
  {
    id: 'left-colic', name: 'Left colic a.',
    fact: 'IMA branch to the distal transverse and descending colon.',
    junctions: [], end: 'descending',
  },
  {
    id: 'sigmoid-a', name: 'Sigmoid aa.',
    fact: 'IMA branches to the sigmoid colon.',
    junctions: [], end: 'sigmoid',
  },
  {
    id: 'sup-rectal', name: 'Superior rectal a.',
    fact: 'End of the IMA. Upper rectum. Rectosigmoid junction is a watershed (sup. rectal vs sigmoid aa.).',
    junctions: [], end: 'rectum-upper',
  },
  {
    id: 'median-sacral', name: 'Median sacral a.',
    fact: 'Small midline branch from the back of the aortic bifurcation to the sacrum and coccyx.',
    junctions: [], end: 'sacrum',
  },
  // Back of the brain: both vertebral arteries join into one basilar.
  {
    id: 'basilar', name: 'Basilar a.',
    fact: 'Formed by the two vertebral arteries at the pons–medulla junction. Occlusion: locked-in syndrome.',
    junctions: [['aica', 'basilar', '@pons'], ['pca', null, 'sup-cerebellar']],
  },
  {
    id: 'aica', name: 'Anterior inferior cerebellar a. (AICA)',
    fact: 'Lateral pontine syndrome: facial paralysis, deafness, vertigo, ipsilateral ataxia.',
    junctions: [], end: 'lat-pons',
  },
  {
    id: 'pca', name: 'Posterior cerebral a. (PCA)',
    fact: 'Occipital lobe. Stroke: contralateral homonymous hemianopia with macular sparing.',
    junctions: [], end: 'occipital',
  },
  {
    id: 'sup-cerebellar', name: 'Superior cerebellar a.',
    fact: 'Last basilar branches before the PCAs. Superior cerebellum and upper pons.',
    junctions: [], end: 'sup-cerebellum',
  },
];

type Side = 'l' | 'r';

/** Head, neck, arm and pelvis arteries for one side. Both sides lead to the same organs. */
function side(s: Side): Artery[] {
  const S = s === 'l' ? 'Left' : 'Right';
  const p = (id: string) => `${s}-${id}`;
  return [
    // Neck and head
    {
      id: p('cca'), name: `${S} common carotid a.`,
      fact: s === 'l'
        ? 'Straight off the aortic arch. Splits at C4 (upper thyroid cartilage) into internal and external carotids; the carotid sinus is at the split.'
        : 'From the brachiocephalic trunk. Splits at C4 into internal and external carotids; the carotid sinus is at the split.',
      junctions: [[p('ica'), null, p('eca')]],
    },
    {
      id: p('ica'), name: `${S} internal carotid a.`,
      fact: 'No branches in the neck. Gives the ophthalmic artery, then ends as the ACA and MCA. Carotid stenosis: amaurosis fugax, TIA.',
      junctions: [[p('ophthalmic'), p('ica'), null], [p('aca'), null, p('mca')]],
    },
    {
      id: p('ophthalmic'), name: `${S} ophthalmic a.`,
      fact: 'First ICA branch. Gives the central retinal artery: occlusion = sudden painless vision loss, cherry-red spot.',
      junctions: [], end: 'retina',
    },
    {
      id: p('aca'), name: `${S} anterior cerebral a. (ACA)`,
      fact: 'Medial frontal and parietal cortex. Stroke: contralateral leg and foot weakness and numbness.',
      junctions: [], end: 'medial-cortex',
    },
    {
      id: p('mca'), name: `${S} middle cerebral a. (MCA)`,
      fact: 'Most common stroke artery. Lateral cortex: contralateral face and arm > leg, aphasia if dominant side, hemineglect if not.',
      junctions: [], end: 'lateral-cortex',
    },
    {
      id: p('eca'), name: `${S} external carotid a.`,
      fact: 'Face, scalp, neck. Branches: superior thyroid, lingual, facial, ... maxillary, superficial temporal.',
      junctions: [[p('sup-thyroid'), p('eca'), p('facial')], [p('maxillary'), null, p('sup-temporal')]],
    },
    {
      id: p('sup-thyroid'), name: `${S} superior thyroid a.`,
      fact: 'First ECA branch, to the upper thyroid pole. Runs with the external branch of the superior laryngeal nerve (cricothyroid).',
      junctions: [], end: 'thyroid-up',
    },
    {
      id: p('facial'), name: `${S} facial a.`,
      fact: 'Hooks over the mandible in front of the masseter (palpable pulse). Face and lips.',
      junctions: [], end: 'face',
    },
    {
      id: p('maxillary'), name: `${S} maxillary a.`,
      fact: 'Terminal ECA branch. Gives the middle meningeal and ends as the sphenopalatine (posterior epistaxis).',
      junctions: [[p('mid-meningeal'), p('maxillary'), null]],
      end: 'post-nose',
    },
    {
      id: p('mid-meningeal'), name: `${S} middle meningeal a.`,
      fact: 'Through the foramen spinosum, under the pterion. Torn by a temporal fracture: epidural hematoma with a lucid interval.',
      junctions: [], end: 'dura',
    },
    {
      id: p('sup-temporal'), name: `${S} superficial temporal a.`,
      fact: 'Terminal ECA branch in front of the ear. Giant cell arteritis: headache, jaw claudication, biopsy here.',
      junctions: [], end: 'temple',
    },
    // Subclavian and arm
    {
      id: p('sca'), name: `${S} subclavian a.`,
      fact: s === 'l'
        ? 'Straight off the arch. Branches: vertebral, internal thoracic, thyrocervical. Subclavian steal: stenosis before the vertebral → arm use pulls blood backward from the brain.'
        : 'From the brachiocephalic trunk. Branches: vertebral, internal thoracic, thyrocervical.',
      junctions: [[p('vert'), p('sca'), p('int-thoracic')], [p('thyrocervical'), p('sca'), null]],
      next: p('axillary'),
    },
    {
      id: p('vert'), name: `${S} vertebral a.`,
      fact: 'Up through the transverse foramina of C6–C1. Gives the PICA, then joins the other vertebral to form the basilar.',
      junctions: [[p('pica'), p('vert'), null]],
      next: 'basilar',
    },
    {
      id: p('pica'), name: `${S} posterior inferior cerebellar a. (PICA)`,
      fact: 'Lateral medullary (Wallenberg) syndrome: dysphagia, hoarseness, ipsilateral face and contralateral body pain/temp loss, Horner, vertigo.',
      junctions: [], end: 'lat-medulla',
    },
    {
      id: p('int-thoracic'), name: `${S} internal thoracic a.`,
      fact: 'Runs down behind the costal cartilages. The left one is the go-to CABG graft to the LAD. Continues as the superior epigastric.',
      junctions: [], end: 'ant-chest',
    },
    {
      id: p('thyrocervical'), name: `${S} thyrocervical trunk`,
      fact: 'Gives the inferior thyroid artery (lower thyroid pole, runs near the recurrent laryngeal nerve).',
      junctions: [], end: 'thyroid-low',
    },
    {
      id: p('axillary'), name: `${S} axillary a.`,
      fact: 'From the lateral border of the 1st rib to the lower border of teres major.',
      junctions: [[p('lat-thoracic'), p('axillary'), p('post-circumflex')]],
      next: p('brachial'),
    },
    {
      id: p('lat-thoracic'), name: `${S} lateral thoracic a.`,
      fact: 'Runs with the long thoracic nerve (serratus anterior, winged scapula). Feeds the lateral breast.',
      junctions: [], end: 'lat-breast',
    },
    {
      id: p('post-circumflex'), name: `${S} posterior circumflex humeral a.`,
      fact: 'Wraps the surgical neck of the humerus with the axillary nerve. Surgical neck fracture hurts both.',
      junctions: [], end: 'deltoid',
    },
    {
      id: p('brachial'), name: `${S} brachial a.`,
      fact: 'Down the medial arm with the median nerve. Supracondylar fracture can injure it. Splits at the cubital fossa into radial and ulnar.',
      junctions: [[p('deep-brachial'), p('brachial'), null], [p('radial'), null, p('ulnar')]],
    },
    {
      id: p('deep-brachial'), name: `${S} deep brachial a.`,
      fact: 'Runs in the radial groove with the radial nerve (midshaft humerus fracture hurts both).',
      junctions: [], end: 'post-arm',
    },
    {
      id: p('radial'), name: `${S} radial a.`,
      fact: 'Thumb side of the forearm, pulse at the wrist, mostly forms the deep palmar arch. Check the Allen test before an ABG.',
      junctions: [], end: 'thumb-side',
    },
    {
      id: p('ulnar'), name: `${S} ulnar a.`,
      fact: 'Pinky side of the forearm, mostly forms the superficial palmar arch. Hypothenar hammer syndrome.',
      junctions: [], end: 'pinky-side',
    },
    // Pelvis and leg
    {
      id: p('cia'), name: `${S} common iliac a.`,
      fact: s === 'l'
        ? 'From the aortic bifurcation (L4). Splits at the sacroiliac joint into internal and external iliacs.'
        : 'From the aortic bifurcation (L4). Crosses over the left common iliac vein (May–Thurner compression → left leg DVT).',
      junctions: [[p('iia'), null, p('eia')]],
    },
    {
      id: p('iia'), name: `${S} internal iliac a.`,
      fact: 'Pelvic organs, buttock and perineum.',
      junctions: [[p('sup-gluteal'), p('iia'), p('uterine')], [p('mid-rectal'), p('iia'), p('sup-vesical')]],
      next: p('int-pudendal'),
    },
    {
      id: p('sup-gluteal'), name: `${S} superior gluteal a.`,
      fact: 'Leaves the pelvis above piriformis with the superior gluteal nerve (gluteus medius: Trendelenburg sign).',
      junctions: [], end: 'buttock',
    },
    {
      id: p('uterine'), name: `${S} uterine a.`,
      fact: 'Runs in the cardinal ligament and crosses over the ureter ("water under the bridge"): the ureter can be tied in a hysterectomy.',
      junctions: [], end: 'uterus',
    },
    {
      id: p('mid-rectal'), name: `${S} middle rectal a.`,
      fact: 'Internal iliac branch to the middle rectum.',
      junctions: [], end: 'rectum-mid',
    },
    {
      id: p('sup-vesical'), name: `${S} superior vesical a.`,
      fact: 'Bladder dome. Comes off the patent part of the umbilical artery (the rest becomes the medial umbilical ligament).',
      junctions: [], end: 'bladder',
    },
    {
      id: p('int-pudendal'), name: `${S} internal pudendal a.`,
      fact: 'Through the greater, then lesser sciatic foramen with the pudendal nerve. Perineum, erectile tissue; gives the inferior rectal artery.',
      junctions: [[p('inf-rectal'), p('int-pudendal'), null]],
      end: 'perineum',
    },
    {
      id: p('inf-rectal'), name: `${S} inferior rectal a.`,
      fact: 'Anal canal below the pectinate line (somatic pain, external hemorrhoids).',
      junctions: [], end: 'anal-canal',
    },
    {
      id: p('eia'), name: `${S} external iliac a.`,
      fact: 'Runs along the pelvic brim. Becomes the femoral artery under the inguinal ligament.',
      junctions: [[p('inf-epigastric'), p('eia'), null]],
      next: p('femoral'),
    },
    {
      id: p('inf-epigastric'), name: `${S} inferior epigastric a.`,
      fact: 'Up the back of rectus abdominis. Landmark: indirect inguinal hernias are lateral to it, direct hernias medial (MDs don\'t lie).',
      junctions: [], end: 'ant-abd-wall',
    },
    {
      id: p('femoral'), name: `${S} femoral a.`,
      fact: 'In the femoral triangle: NAVEL lateral to medial (nerve, artery, vein, empty space, lymphatics). Becomes popliteal at the adductor hiatus.',
      junctions: [[p('deep-femoral'), p('femoral'), null]],
      next: p('popliteal'),
    },
    {
      id: p('deep-femoral'), name: `${S} deep femoral a. (profunda femoris)`,
      fact: 'Main supply of the thigh muscles. Its medial circumflex branch feeds the femoral head (avascular necrosis with neck fracture).',
      junctions: [], end: 'thigh',
    },
    {
      id: p('popliteal'), name: `${S} popliteal a.`,
      fact: 'Deepest structure in the popliteal fossa; injured in knee dislocation. Popliteal aneurysm = pulsatile mass behind the knee.',
      junctions: [[p('ant-tibial'), null, p('post-tibial')]],
    },
    {
      id: p('ant-tibial'), name: `${S} anterior tibial a.`,
      fact: 'Front of the leg, then becomes the dorsalis pedis at the ankle.',
      junctions: [], next: p('dorsalis-pedis'),
    },
    {
      id: p('dorsalis-pedis'), name: `${S} dorsalis pedis a.`,
      fact: 'Pulse on the dorsum of the foot, lateral to the extensor hallucis longus tendon.',
      junctions: [], end: 'dorsum-foot',
    },
    {
      id: p('post-tibial'), name: `${S} posterior tibial a.`,
      fact: 'Pulse behind the medial malleolus (tarsal tunnel, with the tibial nerve). Feeds the sole.',
      junctions: [], end: 'sole',
    },
  ];
}

export const ARTERIES: Artery[] = [...core, ...side('l'), ...side('r')];

/** Where every lap starts: just past the aortic valve. */
export const ARTERY_ROOT = 'asc-ao';
