// The body map: every cannon sits on an artery. No drawing or game rules here.
// World units, y down, seen from the front: the patient's LEFT side is on the RIGHT of the screen (x > 0).
// A node's `vessel` is the artery you fly through to reach it from its parent.
// Layout is stretched for play. Facts and clues were written from memory: check against UWorld.
(() => {
  const NODES = [], EXTRA = [];
  const add = (id, from, x, y, vessel, size, group, o = {}) => { NODES.push({ id, from, x, y, vessel, size, group, ...o }); };
  // `n` = the organ fed here, `ic` = its picture, `f` = what to remember, `c` = the patient-case order.
  const both = (id, from, x, y, vessel, size, group, o = {}) => {
    for (const [p, S, s, q] of [['l-', 'Left', 'left', 1], ['r-', 'Right', 'right', -1]]) {
      const other = s === 'left' ? 'right' : 'left', sub = (t) => t && t.replace(/\{s\}/g, s).replace(/\{S\}/g, S).replace(/\{o\}/g, other).replace(/\{O\}/g, S === 'Left' ? 'Right' : 'Left');
      add(p + id, typeof from === 'string' ? p + from : from[q > 0 ? 0 : 1], x * q, y, `${S} ${vessel}`, size, group, { ...o, n: o.n && `${S} ${o.n}`, f: sub(o.f), c: sub(o.c), base: id });
    }
  };

  // ---- Aorta
  add('lv', null, 60, 330, 'Left ventricle', 'xl', 'trunk', { trunk: 1, f: 'Every trip starts here. Ejection fraction = stroke volume ÷ end-diastolic volume. Normal is about 55 to 70%.' });
  add('root', 'lv', 0, -60, 'Ascending aorta', 'xl', 'trunk', { trunk: 1, gate: 'valve', oneway: 1, f: 'The coronaries leave just above the aortic valve and fill mostly in diastole.' });
  add('arch1', 'root', -60, -480, 'Ascending aorta', 'xl', 'trunk', { trunk: 1, f: 'Arch branches, right to left: brachiocephalic trunk, left common carotid, left subclavian.' });
  add('arch2', 'arch1', 210, -680, 'Aortic arch', 'xl', 'trunk', { trunk: 1 });
  add('arch3', 'arch2', 500, -540, 'Aortic arch', 'xl', 'trunk', { trunk: 1, f: 'The ligamentum arteriosum hooks under the arch here. Traumatic aortic tears happen just past it.' });
  add('dt1', 'arch3', 580, -130, 'Descending thoracic aorta', 'xl', 'trunk', { trunk: 1 });
  add('dt2', 'dt1', 600, 330, 'Descending thoracic aorta', 'xl', 'trunk', { trunk: 1 });
  add('dt3', 'dt2', 620, 820, 'Descending thoracic aorta', 'xl', 'trunk', { trunk: 1 });
  add('dt4', 'dt3', 230, 1640, 'Descending thoracic aorta', 'xl', 'trunk', { trunk: 1, mv: 130, f: 'The aorta passes through the diaphragm at T12.' });
  add('ab1', 'dt4', 0, 2050, 'Abdominal aorta', 'xl', 'trunk', { trunk: 1, f: 'Celiac trunk: T12. Feeds the foregut.' });
  add('ab2', 'ab1', 0, 2500, 'Abdominal aorta', 'xl', 'trunk', { trunk: 1, f: 'SMA: L1. Feeds the midgut.' });
  add('ab3', 'ab2', 0, 2870, 'Abdominal aorta', 'xl', 'trunk', { trunk: 1, f: 'Renal arteries: L1 to L2, out the sides.' });
  add('ab4', 'ab3', 0, 3280, 'Abdominal aorta', 'l', 'trunk', { trunk: 1, f: 'Gonadal arteries: L2. Most AAAs sit below the renals.' });
  add('ab5', 'ab4', 0, 3750, 'Abdominal aorta', 'l', 'trunk', { trunk: 1, f: 'IMA: L3. Feeds the hindgut.' });
  add('ab6', 'ab5', 0, 4200, 'Abdominal aorta', 'l', 'trunk', { trunk: 1, f: 'The aorta splits at L4 (bi-FOUR-cation).' });
  add('bron', 'dt2', 1420, 690, 'Bronchial arteries', 's', 'chest', { n: 'Bronchi', ic: 'lung', f: 'Systemic supply of the airways. The usual source of massive hemoptysis.', c: 'Coughing up cups of blood. Embolize the usual source.' });
  add('icost', 'dt3', 1330, 1200, 'Posterior intercostal arteries', 's', 'chest', { n: 'Chest wall', ic: 'rib', f: 'Vein, artery, nerve run under each rib. Put the chest tube over the top of the rib below.', c: 'Notched ribs in a patient with coarctation. Which arteries are swollen?' });

  // ---- Heart
  add('lca', 'root', 340, 50, 'Left main coronary artery', 'm', 'heart', { f: 'Short trunk that splits into the LAD and the circumflex.' });
  add('lad', 'lca', 330, 500, 'Left anterior descending (LAD)', 'm', 'heart', { f: 'The most commonly occluded coronary. ST elevation in V1 to V4.' });
  add('septum', 'lad', 90, 740, 'Septal perforators', 's', 'heart', { n: 'Front of the septum', ic: 'heart', f: 'LAD septal perforators feed the anterior 2/3 of the septum, bundle branches included.', c: 'Anterior MI, then a new right bundle branch block. Rescue the front of the septum.' });
  add('diag', 'lad', 850, 520, 'Diagonal branch', 's', 'heart', { n: 'Anterolateral wall', ic: 'heart', f: 'Diagonals come off the LAD (D from LAD). They feed the anterolateral left ventricle.', c: 'Anterolateral MI. Find the branch that comes off the LAD, not the circumflex.' });
  add('apex', 'lad', 420, 1060, 'Left anterior descending (LAD)', 's', 'heart', { n: 'Apex', ic: 'heart', ob: 'plaque', f: 'The LAD runs down the front to the apex. LAD infarcts can leave an apical aneurysm or thrombus.', c: 'ST elevation in V1 to V4. Get to the far end of the culprit artery.' });
  add('lcx', 'lca', 800, 60, 'Left circumflex artery', 'm', 'heart', { f: 'Runs in the left AV groove. Gives the PDA in about 10% of people (left dominant).' });
  add('om', 'lcx', 1130, 340, 'Obtuse marginal artery', 's', 'heart', { n: 'Lateral wall', ic: 'heart', f: 'Obtuse marginals come off the circumflex. Lateral MI: I, aVL, V5, V6.', c: 'ST elevation in I, aVL, V5 and V6.' });
  add('plv', 'lcx', 1180, -110, 'Left circumflex artery', 's', 'heart', { n: 'Back of the left ventricle', ic: 'heart', f: 'The circumflex wraps around to the posterior left ventricle. Posterior MI: ST depression in V1 to V3.', c: 'ST depression in V1 to V3 with tall R waves. Follow the circumflex to the posterior wall.' });
  add('rca', 'root', -390, 120, 'Right coronary artery (RCA)', 'm', 'heart', { f: 'Runs in the right AV groove. Inferior MI: II, III, aVF.' });
  add('sanode', 'rca', -640, -180, 'SA nodal artery', 's', 'heart', { n: 'SA node', ic: 'node', f: 'Comes from the RCA in most people (about 60%).', c: 'Sinus bradycardia during an RCA infarct. Feed the pacemaker.' });
  add('rca2', 'rca', -600, 570, 'Right coronary artery (RCA)', 'm', 'heart', { mv: 100 });
  add('rv', 'rca2', -930, 880, 'Acute marginal artery', 's', 'heart', { n: 'Right ventricle', ic: 'heart', f: 'RV infarct: hypotension, JVD, clear lungs. Give fluids and avoid nitrates.', c: 'Inferior MI with hypotension, JVD and clear lungs.' });
  add('crux', 'rca2', -270, 910, 'Right coronary artery (RCA)', 'm', 'heart', { f: 'The crux: where the RCA gives the AV nodal artery and the PDA when right dominant (about 85%).' });
  add('avnode', 'crux', -190, 610, 'AV nodal artery', 's', 'heart', { n: 'AV node', ic: 'node', f: 'Fed by the dominant artery, usually the RCA. That is why inferior MIs cause heart block.', c: 'Inferior MI, and the PR interval keeps getting longer.' });
  add('pda', 'crux', 60, 1130, 'Posterior descending artery (PDA)', 's', 'heart', { n: 'Inferior wall', ic: 'heart', ob: 'clot', f: 'The PDA feeds the inferior wall, the posterior 1/3 of the septum and the posteromedial papillary muscle, which has no backup.', c: 'New mitral regurgitation days after an MI: the posteromedial papillary muscle tore. Find its only supply.' });

  // ---- Arch branches
  add('bct', 'arch1', -400, -900, 'Brachiocephalic trunk', 'l', 'neck', { f: 'First arch branch, on the right side only. Splits into the right common carotid and right subclavian.' });
  both('sub', ['arch3', 'bct'], 790, -1010, 'subclavian artery', 'l', 'neck', { f: 'Subclavian steal: a stenosis before the vertebral makes arm exercise pull blood back from the brain.' });
  both('ita', 'sub', 1010, -480, 'internal thoracic artery', 's', 'chest', { n: 'front chest wall', ic: 'rib', f: 'Runs behind the costal cartilages. The left one is the classic bypass graft to the LAD.', c: 'Bypass surgery. Harvest the {s} internal thoracic graft.' });
  both('thy', 'sub', 900, -1590, 'inferior thyroid artery', 's', 'neck', { n: 'thyroid lobe', ic: 'thyroid', f: 'Two supplies: superior thyroid (external carotid) and inferior thyroid (thyrocervical trunk), which runs near the recurrent laryngeal nerve.', c: 'Thyroidectomy. Reach the {s} lobe before you tie its arteries.' });
  both('cca', ['arch2', 'bct'], 540, -1450, 'common carotid artery', 'l', 'neck', { mv: 110 });
  both('bif', 'cca', 660, -2000, 'common carotid artery', 'l', 'neck', { f: 'Splits at about C4. Carotid sinus = stretch (CN IX). Carotid body = O₂, CO₂, pH.' });

  // ---- Face
  both('eca', 'bif', 1020, -2140, 'external carotid artery', 'm', 'face', { f: 'External carotid = outside the skull: face, scalp, neck, dura.' });
  both('fac', 'eca', 1420, -2050, 'facial artery', 's', 'face', { n: 'cheek', ic: 'face', f: 'Hooks over the mandible in front of the masseter. You can feel its pulse there.', c: 'Deep cut across the {s} cheek. Find the artery that hooks over the jaw.' });
  both('eca2', 'eca', 1130, -2560, 'external carotid artery', 'm', 'face', { f: 'Its two end branches: maxillary (deep) and superficial temporal (up).' });
  both('sta', 'eca2', 1180, -2990, 'superficial temporal artery', 's', 'face', { n: 'temple', ic: 'face', f: 'Giant cell arteritis: headache, jaw claudication, vision loss. Start steroids, then biopsy here.', c: 'Age 74, new headache, jaw claudication, tender {s} temple.' });
  both('max', 'eca2', 1500, -2500, 'maxillary artery', 's', 'face', { f: 'Runs deep to the jaw. Gives the middle meningeal and ends as the sphenopalatine.' });
  both('mma', 'max', 1640, -2890, 'middle meningeal artery', 's', 'face', { n: 'temporal dura', ic: 'skull', ob: 'clot', f: 'Through the foramen spinosum, under the pterion. Torn: epidural hematoma, lens-shaped, with a lucid interval.', c: 'Hit on the {s} side of the head. Wakes up, talks, then passes out. Lens-shaped bleed.' });
  both('sph', 'max', 1800, -2260, 'sphenopalatine artery', 's', 'face', { n: 'nasal cavity', ic: 'nose', f: 'The source of most serious posterior nosebleeds.', c: 'Posterior nosebleed that packing will not stop, {s} side.' });

  // ---- Brain
  both('ica', 'bif', 650, -2560, 'internal carotid artery', 'm', 'brain', { f: 'No branches in the neck.', mv: 90 });
  both('icat', 'ica', 530, -3200, 'internal carotid artery', 'm', 'brain', { f: 'Ends as the ACA and MCA. The PComm links it to the back circulation.' });
  both('eye', 'icat', 850, -2880, 'ophthalmic artery', 's', 'brain', { n: 'retina', ic: 'eye', f: 'Gives the central retinal artery. Blocked: sudden painless vision loss with a cherry-red spot.', c: 'Sudden painless vision loss in the {s} eye. Cherry-red spot.' });
  both('mca', 'icat', 960, -3270, 'middle cerebral artery (MCA)', 'm', 'brain', { f: 'The most common stroke artery.' });
  both('lent', 'mca', 860, -3660, 'lenticulostriate arteries', 's', 'brain', { n: 'internal capsule', ic: 'brain', f: 'Tiny MCA branches hit by hypertension: lacunar strokes and deep bleeds. Pure motor stroke.', c: 'Pure motor stroke on the {o} side after years of hypertension.' });
  both('mcac', 'mca', 1390, -3420, 'middle cerebral artery (MCA)', 's', 'brain', { n: 'lateral cortex', ic: 'brain', f: 'Contralateral face and arm weakness. Aphasia if dominant side, neglect if not.', c: '{O} face and arm weakness, leg mostly spared.' });
  both('aca', 'icat', 190, -3500, 'anterior cerebral artery (ACA)', 'm', 'brain', { type: 'spin', f: 'The AComm joins the two ACAs. It is the most common site of a berry aneurysm.' });
  both('acac', 'aca', 260, -3950, 'anterior cerebral artery (ACA)', 's', 'brain', { n: 'medial cortex', ic: 'brain', f: 'Contralateral leg and foot weakness, urinary incontinence.', c: '{O} leg is weak and numb. Face and arm are fine.' });
  both('vert', 'sub', 230, -1650, 'vertebral artery', 'm', 'brain', { f: 'Climbs through the transverse foramina of C6 to C1.' });
  both('vert2', 'vert', 200, -2130, 'vertebral artery', 'm', 'brain', { f: 'The two vertebrals join to form the basilar at the bottom of the pons.' });
  both('pica', 'vert2', 440, -2290, 'PICA', 's', 'brain', { n: 'lateral medulla', ic: 'stem', f: 'Wallenberg: dysphagia, hoarseness, Horner, vertigo, crossed loss of pain and temperature. "Don\'t pick a (PICA) horse (hoarseness) that can\'t eat."', c: 'Hoarse, cannot swallow, {s} Horner, and pain loss in the {s} face and {o} body.' });
  add('bas', 'l-vert2', 0, -2430, 'Basilar artery', 'm', 'brain', { f: 'Two vertebrals become one basilar. Occlusion: locked-in syndrome.' });
  both('aica', ['bas', 'bas'], 280, -2560, 'AICA', 's', 'brain', { n: 'lateral pons', ic: 'stem', f: 'Lateral pontine syndrome: facial paralysis and deafness. "Facial droop means AICA\'s pooped."', c: '{S} facial droop (forehead too), {s} deafness and vertigo.' });
  add('btip', 'bas', 0, -2860, 'Basilar artery', 'm', 'brain', { type: 'spin', f: 'The basilar tip splits into the two PCAs. CN III passes between the PCA and the superior cerebellar artery.' });
  both('pca', ['btip', 'btip'], 270, -3040, 'posterior cerebral artery (PCA)', 'm', 'brain', { f: 'PComm aneurysm: blown pupil, eye down and out (CN III).' });
  both('occ', 'pca', 420, -2790, 'posterior cerebral artery (PCA)', 's', 'brain', { n: 'occipital lobe', ic: 'brain', f: 'Contralateral homonymous hemianopia with macular sparing.', c: '{O} homonymous hemianopia, macula spared.' });
  EXTRA.push(['r-vert2', 'bas', 'Right vertebral artery', 'm'], ['l-aca', 'r-aca', 'Anterior communicating artery', 's'], ['l-icat', 'l-pca', 'Left posterior communicating artery', 's'], ['r-icat', 'r-pca', 'Right posterior communicating artery', 's'],
    ['l-eca', 'l-thy', 'Left superior thyroid artery', 's'], ['r-eca', 'r-thy', 'Right superior thyroid artery', 's']);

  // ---- Arm
  both('ax', 'sub', 1420, -900, 'axillary artery', 'l', 'arm', { f: 'From the outer edge of the 1st rib to the lower border of teres major.' });
  both('delt', 'ax', 1680, -1300, 'posterior circumflex humeral artery', 's', 'arm', { n: 'deltoid', ic: 'muscle', f: 'Wraps the surgical neck of the humerus with the axillary nerve.', c: 'Fracture of the {s} surgical neck of the humerus, numb patch over the deltoid.' });
  both('latt', 'ax', 1560, -400, 'lateral thoracic artery', 's', 'arm', { n: 'serratus anterior', ic: 'muscle', f: 'Runs with the long thoracic nerve. Nerve hurt in a mastectomy: winged scapula.', c: 'Winged {s} scapula after a mastectomy. Which artery runs beside that nerve?' });
  both('br', 'ax', 2080, -790, 'brachial artery', 'm', 'arm', { f: 'Runs with the median nerve down the medial arm.' });
  both('dbr', 'br', 2450, -1190, 'deep brachial artery', 's', 'arm', { n: 'triceps', ic: 'muscle', ob: 'spasm', f: 'In the radial groove with the radial nerve. Midshaft humerus fracture hits both.', c: 'Midshaft fracture of the {s} humerus with wrist drop.' });
  both('cub', 'br', 2880, -760, 'brachial artery', 'm', 'arm', { f: 'Splits in the cubital fossa. A supracondylar fracture can injure it here.' });
  both('rad', 'cub', 3500, -960, 'radial artery', 's', 'arm', { mv: 80 });
  both('wri', 'rad', 4070, -930, 'radial artery', 's', 'arm', { f: 'Radial pulse. Check the Allen test before an arterial line.' });
  both('scaph', 'wri', 4210, -1290, 'dorsal carpal branch', 's', 'arm', { n: 'scaphoid', ic: 'bone', f: 'Blood enters the far end first, so a fractured scaphoid can lose its near end (avascular necrosis).', c: 'Fell on an outstretched {s} hand. Tender in the anatomic snuffbox.' });
  both('uln', 'cub', 3480, -520, 'ulnar artery', 's', 'arm', { fuse: 1 });
  both('hyp', 'uln', 4060, -560, 'ulnar artery', 's', 'arm', { f: 'Runs through Guyon canal with the ulnar nerve. Mostly forms the superficial palmar arch.' });
  both('fin', 'hyp', 4500, -760, 'superficial palmar arch', 's', 'arm', { n: 'fingers', ic: 'hand', f: 'The palmar arches join the ulnar and radial sides. The Allen test checks this backup.', c: 'Cold, pale {s} fingers in a jackhammer worker. Get there from either side of the palm.' });
  EXTRA.push(['l-wri', 'l-fin', 'Left deep palmar arch', 's'], ['r-wri', 'r-fin', 'Right deep palmar arch', 's']);

  // ---- Foregut
  add('cel', 'ab1', -240, 1790, 'Celiac trunk', 'l', 'fore', { f: 'Three branches: left gastric, splenic, common hepatic.' });
  add('lgas', 'cel', 200, 1370, 'Left gastric artery', 's', 'fore', { n: 'Lesser curvature', ic: 'stomach', f: 'Also feeds the lower esophagus. Bleeds from lesser curvature ulcers.', c: 'Bleeding ulcer high on the lesser curvature of the stomach.' });
  add('spl', 'cel', 480, 1800, 'Splenic artery', 'm', 'fore', { mv: 90, f: 'Winds along the top of the pancreas.' });
  add('spl2', 'spl', 960, 1700, 'Splenic artery', 'm', 'fore', { f: 'Gives the short gastrics and the left gastroepiploic just before the spleen.' });
  add('spleen', 'spl2', 1560, 1760, 'Splenic artery', 'm', 'fore', { n: 'Spleen', ic: 'spleen', f: 'Mesoderm organ, but fed by the foregut artery. Ruptured by left rib fractures or mono.', c: 'Left rib fractures, low blood pressure, left shoulder pain (Kehr sign).' });
  add('fund', 'spl2', 1080, 1370, 'Short gastric arteries', 's', 'fore', { n: 'Fundus', ic: 'stomach', f: 'Poor backup: tie off the splenic artery and the fundus is at risk.', c: 'The splenic artery is tied off. Which part of the stomach is in trouble?' });
  add('lge', 'spl2', 840, 2080, 'Left gastroepiploic artery', 's', 'fore', { f: 'Runs along the greater curvature to meet the right gastroepiploic.' });
  add('chep', 'cel', -720, 1830, 'Common hepatic artery', 'm', 'fore', { f: 'Splits into the proper hepatic (up) and the gastroduodenal (down).' });
  add('phep', 'chep', -960, 1510, 'Proper hepatic artery', 'm', 'fore', { f: 'In the portal triad. The Pringle maneuver clamps it with the portal vein and bile duct.' });
  add('rgas', 'phep', -560, 1400, 'Right gastric artery', 's', 'fore', { n: 'Pylorus', ic: 'stomach', f: 'Meets the left gastric along the lesser curvature.', c: 'Partial gastrectomy near the pylorus. Tie the small branch of the hepatic side.' });
  add('lhep', 'phep', -880, 1130, 'Left hepatic artery', 's', 'fore', { n: 'Left liver', ic: 'liver', f: 'The liver gets about 75% of its flow from the portal vein and 25% from the hepatic artery.', c: 'A tumor in the left liver. Chemo goes in through its artery.' });
  add('rhep', 'phep', -1420, 1470, 'Right hepatic artery', 'm', 'fore', { f: 'Usually gives the cystic artery.' });
  add('rliv', 'rhep', -1640, 1110, 'Right hepatic artery', 's', 'fore', { n: 'Right liver', ic: 'liver', f: 'Liver tumors live off the hepatic artery, so embolizing it starves them.', c: 'Hepatocellular carcinoma in the right liver. Embolize it.' });
  add('cyst', 'rhep', -1590, 1850, 'Cystic artery', 's', 'fore', { n: 'Gallbladder', ic: 'gallbladder', f: 'Found in Calot triangle: cystic duct, common hepatic duct, liver edge.', c: 'Cholecystectomy. Find the artery in Calot triangle.' });
  add('gda', 'chep', -830, 2160, 'Gastroduodenal artery', 'm', 'fore', { f: 'Runs behind the first part of the duodenum. Posterior ulcers erode into it.' });
  add('rge', 'gda', -400, 2150, 'Right gastroepiploic artery', 's', 'fore', {});
  add('gcur', 'rge', 330, 2190, 'Right gastroepiploic artery', 's', 'fore', { n: 'Greater curvature', ic: 'stomach', f: 'Left gastroepiploic (from the splenic) meets right gastroepiploic (from the GDA).', c: 'Bleeding along the greater curvature of the stomach.' });
  add('duo', 'gda', -1150, 2390, 'Superior pancreaticoduodenal artery', 's', 'fore', { n: 'Duodenum', ic: 'gut', f: 'Superior (celiac) meets inferior (SMA) around the pancreatic head: foregut meets midgut.', c: 'Whipple procedure. Reach the spot where celiac and SMA branches meet.' });
  EXTRA.push(['lge', 'gcur', 'Left gastroepiploic artery', 's']);

  // ---- Midgut and hindgut
  add('sma1', 'ab2', -340, 2780, 'Superior mesenteric artery (SMA)', 'l', 'gut', { f: 'SMA syndrome: it pinches the 3rd part of the duodenum after big weight loss.' });
  add('mcol', 'sma1', -520, 2440, 'Middle colic artery', 's', 'gut', { n: 'Transverse colon', ic: 'colon', f: 'Midgut ends at the proximal 2/3 of the transverse colon.', c: 'Cancer in the middle of the transverse colon. Find its artery.' });
  add('sma2', 'sma1', -430, 3200, 'Superior mesenteric artery (SMA)', 'm', 'gut', { f: 'An AF embolus loves the SMA: pain far out of proportion to the exam.' });
  add('rcol', 'sma2', -1240, 3120, 'Right colic artery', 's', 'gut', { n: 'Ascending colon', ic: 'colon', f: 'Right colon cancer bleeds (iron deficiency). Left colon cancer obstructs.', c: 'Iron deficiency anemia, and a mass in the ascending colon.' });
  add('sma3', 'sma2', -480, 3690, 'Superior mesenteric artery (SMA)', 'm', 'gut', {});
  add('ile', 'sma3', -190, 3990, 'Jejunal and ileal arteries', 's', 'gut', { n: 'Small bowel', ic: 'gut', ob: 'clot', f: 'Jejunum: few arcades, long vasa recta. Ileum: many arcades, short vasa recta.', c: 'AF, then sudden belly pain out of proportion to the exam. Save the small bowel.' });
  add('iloc', 'sma3', -1000, 3780, 'Ileocolic artery', 'm', 'gut', { f: 'Last branch of the SMA: ileum, cecum, appendix.' });
  add('cec', 'iloc', -1480, 3930, 'Ileocolic artery', 's', 'gut', { n: 'Cecum', ic: 'colon', f: 'Widest part of the colon, so it is where a distended colon tends to perforate.', c: 'Large bowel obstruction. The widest part of the colon is about to burst.' });
  add('app', 'iloc', -1020, 4270, 'Appendicular artery', 's', 'gut', { n: 'Appendix', ic: 'appendix', ob: 'spasm', f: 'An end artery with no backup: a swollen appendix goes gangrenous and perforates.', c: 'Pain moved from the umbilicus to McBurney point.' });
  add('marg', 'mcol', 380, 2530, 'Marginal artery (of Drummond)', 's', 'gut', { f: 'Runs along the colon and links the SMA to the IMA.' });
  add('flex', 'marg', 1160, 2560, 'Marginal artery (of Drummond)', 's', 'gut', { n: 'Splenic flexure', ic: 'colon', f: 'SMA and IMA watershed: the first part of the colon to suffer in shock.', c: 'Crampy pain and bloody stool after a hypotensive episode. Find the watershed.' });
  add('ima', 'ab5', 420, 3960, 'Inferior mesenteric artery (IMA)', 'm', 'gut', { f: 'Hindgut: distal 1/3 of the transverse colon to the upper rectum.' });
  add('lcol', 'ima', 970, 3570, 'Left colic artery', 's', 'gut', { n: 'Descending colon', ic: 'colon', f: 'The IMA is often covered in AAA repair: watch for ischemic left colon.', c: 'Bloody diarrhea the day after an AAA repair. Feed the descending colon.' });
  add('sig', 'ima', 960, 4180, 'Sigmoid arteries', 's', 'gut', { n: 'Sigmoid colon', ic: 'colon', f: 'The most common place for diverticulosis.', c: 'Left lower quadrant pain and fever. Diverticulitis.' });
  add('srec', 'ima', 40, 4590, 'Superior rectal artery', 's', 'gut', { n: 'Upper rectum', ic: 'rectum', f: 'End of the IMA. Its vein drains to the portal system, a portocaval meeting point.', c: 'Cancer of the upper rectum. Follow the IMA to its end.' });
  EXTRA.push(['sma1', 'duo', 'Inferior pancreaticoduodenal artery', 's'], ['flex', 'lcol', 'Marginal artery (of Drummond)', 's']);

  // ---- Kidneys, gonads
  both('ren', ['ab3', 'ab3'], 650, 2920, 'renal artery', 'm', 'renal', { mv: 90 });
  both('kid', 'ren', 1130, 2880, 'renal artery', 'm', 'renal', { n: 'kidney', ic: 'kidney', ob: 'plaque', f: 'Stenosis: plaque in older men, fibromuscular dysplasia in young women. High renin, small kidney.', c: 'Hard-to-treat hypertension, a flank bruit and a small {s} kidney.' });
  both('gon', ['ab4', 'ab4'], 600, 3420, 'gonadal artery', 's', 'renal', { f: 'Long trip down, because the gonads start near the kidneys.' });
  both('gona', 'gon', 1400, 4500, 'gonadal artery', 's', 'renal', { n: 'gonad', ic: 'gonad', f: 'Straight from the aorta at L2, so lymph from the testis or ovary drains to the para-aortic nodes.', c: 'Torsion of the {s} testis or ovary. Its artery is twisted shut.' });

  // ---- Pelvis
  both('cia', ['ab6', 'ab6'], 460, 4640, 'common iliac artery', 'l', 'pelvis', { f: 'Splits over the sacroiliac joint. The ureter crosses in front of the split.' });
  both('iia', 'cia', 330, 5100, 'internal iliac artery', 'm', 'pelvis', { f: 'Pelvic organs, buttock and perineum.' });
  both('glut', 'iia', 790, 5390, 'superior gluteal artery', 's', 'pelvis', { n: 'gluteus medius', ic: 'muscle', f: 'Leaves above piriformis with the superior gluteal nerve. Nerve palsy: Trendelenburg gait.', c: 'Pelvis drops to the {o} side when standing on the {s} leg.' });
  add('uter', 'l-iia', 0, 5540, 'Left uterine artery', 's', 'pelvis', { n: 'Uterus', ic: 'uterus', f: 'The uterine artery crosses over the ureter: water under the bridge.', c: 'Hysterectomy. Clamp the artery that crosses over the ureter.' });
  EXTRA.push(['r-iia', 'uter', 'Right uterine artery', 's']);
  both('pud', 'iia', 390, 5830, 'internal pudendal artery', 's', 'pelvis', { n: 'perineum', ic: 'muscle', f: 'Out the greater sciatic foramen, back in the lesser, with the pudendal nerve at the ischial spine.', c: 'Pudendal block at the {s} ischial spine. Follow the artery beside the nerve.' });
  both('eia', 'cia', 900, 5010, 'external iliac artery', 'l', 'pelvis', { f: 'Becomes the femoral artery under the inguinal ligament.' });
  both('epi', 'eia', 1240, 4760, 'inferior epigastric artery', 's', 'pelvis', { n: 'rectus abdominis', ic: 'muscle', f: "MDs don't LIe: Medial to it = Direct hernia, Lateral = Indirect.", c: 'Is it a direct or an indirect hernia? Find the {s} landmark artery.' });

  // ---- Leg
  both('cfa', 'eia', 1130, 5650, 'femoral artery', 'l', 'leg', { f: 'Femoral triangle, lateral to medial: nerve, artery, vein, empty space, lymphatics (NAVEL).' });
  both('dfa', 'cfa', 1540, 5950, 'deep femoral artery', 'm', 'leg', { f: 'The main supply of the thigh muscles.' });
  both('hip', 'dfa', 1640, 5530, 'medial circumflex femoral artery', 's', 'leg', { n: 'femoral head', ic: 'bone', f: 'Torn in a femoral neck fracture: avascular necrosis of the head.', c: 'Elderly fall, {s} femoral neck fracture. The head may die.' });
  both('ham', 'dfa', 1900, 6480, 'perforating arteries', 's', 'leg', { n: 'hamstrings', ic: 'muscle', f: 'Perforators of the deep femoral pierce adductor magnus to reach the back of the thigh.', c: 'Torn {s} hamstring with a big bruise on the back of the thigh.' });
  both('sfa', 'cfa', 1390, 6530, 'femoral artery', 'm', 'leg', { mv: 110, f: 'Runs in the adductor canal.' });
  both('pop', 'sfa', 1620, 7330, 'popliteal artery', 'm', 'leg', { f: 'Through the adductor hiatus. The deepest thing in the popliteal fossa.' });
  both('knee', 'pop', 1270, 7440, 'genicular arteries', 's', 'leg', { n: 'knee', ic: 'bone', f: 'Knee dislocation can tear the popliteal artery. Check foot pulses every time.', c: 'Dislocated {s} knee, then no pulses in the foot.' });
  both('ata', 'pop', 2030, 7840, 'anterior tibial artery', 's', 'leg', { fuse: 1 });
  both('dp', 'ata', 2380, 8700, 'dorsalis pedis artery', 's', 'leg', { n: 'foot (top)', ic: 'foot', f: 'Anterior tibial becomes dorsalis pedis. Feel it lateral to the big toe extensor tendon.', c: 'Claudication. Check the pulse on top of the {s} foot.' });
  both('tpt', 'pop', 1660, 7950, 'tibioperoneal trunk', 'm', 'leg', { type: 'spin', f: 'Splits into the posterior tibial and fibular arteries.' });
  both('sole', 'tpt', 1680, 8780, 'posterior tibial artery', 's', 'leg', { n: 'foot (sole)', ic: 'foot', ob: 'plaque', f: 'Pulse behind the medial malleolus. Tom, Dick And Very Nervous Harry.', c: 'Diabetic ulcer on the {s} sole. Check the pulse behind the medial malleolus.' });
  both('fib', 'tpt', 2010, 8480, 'fibular artery', 's', 'leg', { n: 'outer leg', ic: 'muscle', f: 'Runs beside the fibula and feeds the lateral compartment.', c: 'Raising a {s} free fibula flap. Take the artery that comes with it.' });

  const WORLDS = [
    { id: 'heart', name: 'Heart', sub: 'Coronary arteries', groups: ['heart'], first: ['apex', 'om', 'rv', 'pda'], n: 4 },
    { id: 'arm', name: 'Arms', sub: 'Subclavian to fingertips', groups: ['arm', 'chest'], first: ['r-delt', 'r-dbr', 'r-fin'], n: 3 },
    { id: 'head', name: 'Head and neck', sub: 'Carotids and circle of Willis', groups: ['brain', 'face', 'neck'], first: ['l-mma', 'l-eye', 'r-acac', 'r-occ'], n: 4 },
    { id: 'belly', name: 'Belly', sub: 'Celiac, SMA, IMA, renals', groups: ['fore', 'gut', 'renal'], first: ['spleen', 'cyst', 'app', 'l-kid'], n: 4 },
    { id: 'leg', name: 'Pelvis and legs', sub: 'Iliacs to the feet', groups: ['pelvis', 'leg'], first: ['uter', 'l-hip', 'l-dp'], n: 3 },
    { id: 'all', name: 'Whole body', sub: 'Anywhere, any order', groups: null, first: null, n: 5 },
  ];
  // Long stretches you ride as a rocket and steer, first cannon to last. The aorta ride is worked out in engine.js.
  const RIDES = [['arch2', 'l-cca', 'l-bif'], ['bct', 'r-cca', 'r-bif']]; for (const p of ['l-', 'r-']) RIDES.push([p + 'br', p + 'cub'], [p + 'cfa', p + 'sfa', p + 'pop'], [p + 'gon', p + 'gona']);
  // The surprise that can hit a region: svt (everything speeds up), dark (blackout), chase (an embolus follows you).
  const EVENTS = { heart: ['svt'], arm: ['svt', 'chase'], head: ['dark', 'svt'], belly: ['chase', 'dark'], leg: ['chase', 'svt'], all: ['svt', 'dark', 'chase'] };
  window.BODYMAP = { NODES, EXTRA, WORLDS, RIDES, EVENTS };
})();
