// Vasci-Taxi veins: the road home. After dropping O2 at an organ, the taxi picks up CO2 and leaves on
// the organ's draining vein (organs.ts `drain`). At the end of every vein a "MERGE" sign asks which
// road it empties into: `into` is right, `decoys` are two plausible wrong roads.
// `into` can be another vein, 'ra' (right atrium, the end of the trip) or 'la' (left atrium).
// `via` labels a stop on the way, like the liver sinusoids between the portal vein and hepatic veins.

export interface Vein {
  id: string;
  name: string;
  into: string;
  decoys: [string, string];
  fact: string;
  via?: string;
  flag?: string;
}

/** Chambers a vein can empty into. */
export const CHAMBERS: Record<string, { name: string; fact: string }> = {
  ra: { name: 'Right atrium', fact: 'Receives the SVC, IVC and coronary sinus. Deoxygenated blood goes on through the tricuspid valve to the right ventricle.' },
  la: { name: 'Left atrium', fact: 'Receives the four pulmonary veins: oxygenated blood from the lungs. Enlarged LA (mitral stenosis) can compress the esophagus.' },
};

export const VEINS: Vein[] = [
  // Heart
  {
    id: 'great-cardiac', name: 'Great cardiac v.', into: 'coronary-sinus', decoys: ['ra', 'middle-cardiac'],
    fact: 'Runs up with the LAD, then around the left AV groove with the circumflex, and becomes the coronary sinus.',
  },
  {
    id: 'middle-cardiac', name: 'Middle cardiac v.', into: 'coronary-sinus', decoys: ['ra', 'great-cardiac'],
    fact: 'Runs with the PDA in the posterior interventricular groove.',
  },
  {
    id: 'small-cardiac', name: 'Small cardiac v.', into: 'coronary-sinus', decoys: ['ra', 'svc'],
    fact: 'Runs with the acute marginal artery along the right border of the heart.',
  },
  {
    id: 'coronary-sinus', name: 'Coronary sinus', into: 'ra', decoys: ['la', 'svc'],
    fact: 'In the posterior AV groove. Drains most of the heart into the right atrium. Dilated by a persistent left SVC or high right-sided pressure.',
  },
  // Head and neck
  {
    id: 'dural-sinus', name: 'Dural venous sinuses', into: 'ij', decoys: ['ext-jugular', 'vertebral-v'],
    fact: 'Superior sagittal → confluence → transverse → sigmoid sinus → internal jugular. CSF drains into them through arachnoid granulations.',
  },
  {
    id: 'cavernous', name: 'Cavernous sinus', into: 'dural-sinus', decoys: ['ext-jugular', 'facial-v'],
    via: 'Petrosal sinuses',
    fact: 'Beside the sella. Holds CN III, IV, V1, V2, VI and the ICA. Drains back through the petrosal sinuses. Thrombosis: ophthalmoplegia, proptosis.',
  },
  {
    id: 'central-retinal-v', name: 'Central retinal v.', into: 'cavernous', decoys: ['facial-v', 'ext-jugular'],
    fact: 'Central retinal vein occlusion: sudden painless vision loss with "blood and thunder" retina.',
    flag: 'Usually drains to the cavernous sinus (sometimes via the superior ophthalmic vein).',
  },
  {
    id: 'facial-v', name: 'Facial v.', into: 'ij', decoys: ['ext-jugular', 'subclavian-v'],
    fact: 'Connects to the cavernous sinus through the ophthalmic veins with no valves: "danger triangle" infections can spread inward.',
  },
  {
    id: 'retromandibular', name: 'Retromandibular v.', into: 'ext-jugular', decoys: ['subclavian-v', 'dural-sinus'],
    fact: 'Formed by the superficial temporal and maxillary veins in the parotid. Its posterior division helps form the external jugular.',
    flag: 'Its anterior division also joins the facial vein (→ internal jugular); we follow the external jugular route.',
  },
  {
    id: 'mid-meningeal-v', name: 'Middle meningeal vv.', into: 'pterygoid', decoys: ['dural-sinus', 'ext-jugular'],
    fact: 'Run with the middle meningeal artery between dura and skull.',
    flag: 'They also drain into nearby dural sinuses; the pterygoid plexus route is the usual textbook answer.',
  },
  {
    id: 'pterygoid', name: 'Pterygoid venous plexus', into: 'retromandibular', decoys: ['ij', 'subclavian-v'],
    via: 'Maxillary v.',
    fact: 'In the infratemporal fossa. Drains through the maxillary vein into the retromandibular vein; links to the cavernous sinus.',
  },
  {
    id: 'sup-thyroid-v', name: 'Superior thyroid v.', into: 'ij', decoys: ['brachiocephalic-v', 'ext-jugular'],
    fact: 'Superior and middle thyroid veins → internal jugular.',
  },
  {
    id: 'inf-thyroid-v', name: 'Inferior thyroid vv.', into: 'brachiocephalic-v', decoys: ['ij', 'ext-jugular'],
    fact: 'Drain down in front of the trachea into the brachiocephalic veins (watch them in a tracheostomy).',
  },
  {
    id: 'ext-jugular', name: 'External jugular v.', into: 'subclavian-v', decoys: ['ij', 'brachiocephalic-v'],
    fact: 'Crosses sternocleidomastoid superficially. Visible JVD is judged on the internal jugular, not this one.',
  },
  {
    id: 'vertebral-v', name: 'Vertebral v.', into: 'brachiocephalic-v', decoys: ['ij', 'subclavian-v'],
    fact: 'Runs with the vertebral artery through the transverse foramina.',
  },
  {
    id: 'ij', name: 'Internal jugular v.', into: 'brachiocephalic-v', decoys: ['svc', 'subclavian-v'],
    fact: 'In the carotid sheath, lateral to the carotid. Joins the subclavian vein behind the sternoclavicular joint. Central lines go here.',
  },
  // Arm and chest
  {
    id: 'cephalic', name: 'Cephalic v.', into: 'axillary-v', decoys: ['basilic', 'brachial-v'],
    fact: 'Thumb side of the arm, up the deltopectoral groove into the axillary vein.',
  },
  {
    id: 'basilic', name: 'Basilic v.', into: 'axillary-v', decoys: ['cephalic', 'subclavian-v'],
    fact: 'Pinky side of the arm. Joins the brachial veins to form the axillary vein. PICC lines often go in here.',
  },
  {
    id: 'brachial-v', name: 'Brachial vv.', into: 'axillary-v', decoys: ['cephalic', 'subclavian-v'],
    fact: 'Paired veins beside the brachial artery (venae comitantes).',
  },
  {
    id: 'lat-thoracic-v', name: 'Lateral thoracic v.', into: 'axillary-v', decoys: ['int-thoracic-v', 'azygos'],
    fact: 'Lateral chest wall and breast. Breast lymph mostly goes to the axillary nodes the same way.',
  },
  {
    id: 'post-circumflex-v', name: 'Posterior circumflex humeral v.', into: 'axillary-v', decoys: ['cephalic', 'brachial-v'],
    fact: 'Runs with its artery around the surgical neck of the humerus.',
  },
  {
    id: 'axillary-v', name: 'Axillary v.', into: 'subclavian-v', decoys: ['brachiocephalic-v', 'ij'],
    fact: 'Becomes the subclavian vein at the lateral border of the 1st rib.',
  },
  {
    id: 'subclavian-v', name: 'Subclavian v.', into: 'brachiocephalic-v', decoys: ['svc', 'ij'],
    fact: 'Runs in front of the anterior scalene (the artery runs behind it). Thoracic outlet: effort thrombosis (Paget–Schroetter).',
  },
  {
    id: 'int-thoracic-v', name: 'Internal thoracic v.', into: 'brachiocephalic-v', decoys: ['subclavian-v', 'azygos'],
    fact: 'Runs with the internal thoracic artery behind the costal cartilages.',
  },
  {
    id: 'brachiocephalic-v', name: 'Brachiocephalic v.', into: 'svc', decoys: ['ivc', 'azygos'],
    fact: 'IJ + subclavian. The left one is longer and crosses in front of the arch branches. Both join to form the SVC.',
  },
  {
    id: 'svc', name: 'Superior vena cava (SVC)', into: 'ra', decoys: ['la', 'coronary-sinus'],
    fact: 'Drains everything above the diaphragm except the heart and lungs. SVC syndrome: facial plethora, arm swelling (lung cancer, lymphoma).',
  },
  {
    id: 'bronchial-v', name: 'Bronchial vv.', into: 'azygos', decoys: ['pulmonary-v', 'ivc'],
    fact: 'Drain the large bronchi into the azygos system. Some bronchial blood drains into pulmonary veins: a small normal shunt.',
    flag: 'Left side drains to the accessory hemiazygos, which crosses to the azygos; we simplify to azygos.',
  },
  {
    id: 'pulmonary-v', name: 'Pulmonary vv.', into: 'la', decoys: ['ra', 'svc'],
    fact: 'The only veins carrying oxygenated blood (with the umbilical vein). Four of them into the left atrium; AF ablation isolates them.',
  },
  {
    id: 'esophageal-v', name: 'Esophageal vv.', into: 'azygos', decoys: ['l-gastric-v', 'ivc'],
    fact: 'Middle esophagus → azygos. Lower esophageal veins link to the left gastric (portal) vein: esophageal varices in portal hypertension.',
  },
  {
    id: 'intercostal-v', name: 'Posterior intercostal vv.', into: 'azygos', decoys: ['int-thoracic-v', 'svc'],
    fact: 'Run in the costal groove (VAN: vein on top). Right side → azygos; left → hemiazygos systems.',
  },
  {
    id: 'azygos', name: 'Azygos v.', into: 'svc', decoys: ['ivc', 'brachiocephalic-v'],
    fact: 'Arches over the right lung root into the SVC. A collateral path back to the heart if the IVC is blocked.',
  },
  // Abdomen: portal system
  {
    id: 'splenic-v', name: 'Splenic v.', into: 'portal-v', decoys: ['ivc', 'l-renal-v'],
    fact: 'Runs behind the pancreas. Joins the SMV behind the pancreatic neck to form the portal vein. Splenic vein thrombosis (pancreatitis) → isolated gastric varices.',
  },
  {
    id: 'short-gastric-v', name: 'Short gastric vv.', into: 'splenic-v', decoys: ['l-gastric-v', 'portal-v'],
    fact: 'Fundus → splenic vein. This is why splenic vein thrombosis causes gastric (fundal) varices.',
  },
  {
    id: 'l-gastroepiploic-v', name: 'Left gastroepiploic v.', into: 'splenic-v', decoys: ['smv', 'portal-v'],
    fact: 'Greater curvature → splenic vein.',
  },
  {
    id: 'l-gastric-v', name: 'Left gastric v.', into: 'portal-v', decoys: ['splenic-v', 'azygos'],
    fact: 'Also called the coronary vein. Links with esophageal veins: the portosystemic anastomosis behind esophageal varices.',
  },
  {
    id: 'smv', name: 'Superior mesenteric v. (SMV)', into: 'portal-v', decoys: ['ivc', 'imv'],
    fact: 'Drains the midgut. Joins the splenic vein to form the portal vein.',
  },
  {
    id: 'imv', name: 'Inferior mesenteric v. (IMV)', into: 'splenic-v', decoys: ['smv', 'ivc'],
    fact: 'Drains the hindgut. Usually empties into the splenic vein (it does not run with the IMA at its top end).',
    flag: 'Usually the splenic vein; sometimes the SMV or the splenic–SMV junction.',
  },
  {
    id: 'sup-rectal-v', name: 'Superior rectal v.', into: 'imv', decoys: ['int-iliac-v', 'ivc'],
    fact: 'Upper rectum → portal system. Its link with the middle and inferior rectal veins is a portosystemic anastomosis (anorectal varices).',
  },
  {
    id: 'cystic-v', name: 'Cystic vv.', into: 'portal-v', decoys: ['hepatic-v', 'ivc'],
    fact: 'Small veins from the gallbladder into the portal system.',
    flag: 'Many cystic veins drain straight into the liver tissue rather than the portal vein trunk.',
  },
  {
    id: 'portal-v', name: 'Hepatic portal v.', into: 'hepatic-v', decoys: ['ivc', 'splenic-v'],
    via: 'Liver sinusoids',
    fact: 'SMV + splenic vein. Brings ~75% of the liver\'s blood (nutrient-rich, low O2) through the sinusoids to the hepatic veins. Portal hypertension: varices, caput medusae, ascites.',
  },
  {
    id: 'hepatic-v', name: 'Hepatic vv.', into: 'ivc', decoys: ['portal-v', 'ra'],
    fact: 'Three veins straight into the IVC just under the diaphragm. Thrombosis = Budd–Chiari (polycythemia vera, OCPs).',
  },
  // Abdomen: systemic
  {
    id: 'inf-phrenic-v', name: 'Inferior phrenic vv.', into: 'ivc', decoys: ['azygos', 'portal-v'],
    fact: 'Undersurface of the diaphragm.',
    flag: 'The right drains to the IVC; the left often drains to the left suprarenal or left renal vein.',
  },
  {
    id: 'l-renal-v', name: 'Left renal v.', into: 'ivc', decoys: ['portal-v', 'azygos'],
    fact: 'Long: crosses in front of the aorta under the SMA (nutcracker syndrome). Also takes the left gonadal and left adrenal veins.',
  },
  {
    id: 'r-renal-v', name: 'Right renal v.', into: 'ivc', decoys: ['portal-v', 'r-gonadal-v'],
    fact: 'Short, straight into the IVC. Renal cell carcinoma can grow up the renal vein into the IVC.',
  },
  {
    id: 'l-adrenal-v', name: 'Left adrenal v.', into: 'l-renal-v', decoys: ['ivc', 'splenic-v'],
    fact: 'Left adrenal → left renal vein (like the left gonadal).',
  },
  {
    id: 'r-adrenal-v', name: 'Right adrenal v.', into: 'ivc', decoys: ['r-renal-v', 'portal-v'],
    fact: 'Very short, straight into the IVC: the tricky one in adrenal vein sampling.',
  },
  {
    id: 'l-gonadal-v', name: 'Left gonadal v.', into: 'l-renal-v', decoys: ['ivc', 'l-common-iliac-v'],
    fact: 'Enters the left renal vein at a right angle: higher pressure, so varicoceles are mostly left-sided. Left RCC can cause a new left varicocele.',
  },
  {
    id: 'r-gonadal-v', name: 'Right gonadal v.', into: 'ivc', decoys: ['r-renal-v', 'int-iliac-v'],
    fact: 'Straight into the IVC at an angle. A new right varicocele should prompt a look for a mass blocking the IVC.',
  },
  {
    id: 'ivc', name: 'Inferior vena cava (IVC)', into: 'ra', decoys: ['la', 'coronary-sinus'],
    fact: 'Formed at L5 by the common iliac veins, right of the aorta. Passes the diaphragm at T8.',
  },
  // Pelvis and leg
  {
    id: 'vesical-plexus', name: 'Vesical venous plexus', into: 'int-iliac-v', decoys: ['ext-iliac-v', 'ivc'],
    fact: 'Around the bladder base; links with the prostatic plexus and the valveless vertebral (Batson) plexus.',
  },
  {
    id: 'uterine-v', name: 'Uterine vv.', into: 'int-iliac-v', decoys: ['l-gonadal-v', 'ivc'],
    fact: 'Uterine venous plexus → internal iliac vein. The ovaries drain separately through the gonadal veins.',
  },
  {
    id: 'mid-rectal-v', name: 'Middle rectal v.', into: 'int-iliac-v', decoys: ['sup-rectal-v', 'imv'],
    fact: 'Systemic side of the rectal anastomosis.',
  },
  {
    id: 'inf-rectal-v', name: 'Inferior rectal v.', into: 'int-pudendal-v', decoys: ['sup-rectal-v', 'imv'],
    fact: 'Below the pectinate line → systemic veins. External hemorrhoids are here (painful); internal ones are above (painless, bleed).',
  },
  {
    id: 'int-pudendal-v', name: 'Internal pudendal v.', into: 'int-iliac-v', decoys: ['ext-iliac-v', 'femoral-v'],
    fact: 'Runs with the internal pudendal artery and pudendal nerve.',
  },
  {
    id: 'sup-gluteal-v', name: 'Superior gluteal vv.', into: 'int-iliac-v', decoys: ['femoral-v', 'ext-iliac-v'],
    fact: 'Buttock → internal iliac vein.',
  },
  {
    id: 'int-iliac-v', name: 'Internal iliac v.', into: 'common-iliac-v', decoys: ['ivc', 'ext-iliac-v'],
    fact: 'Pelvic organs, buttock, perineum. Joins the external iliac vein to form the common iliac vein.',
  },
  {
    id: 'inf-epigastric-v', name: 'Inferior epigastric v.', into: 'ext-iliac-v', decoys: ['femoral-v', 'int-iliac-v'],
    fact: 'Runs with its artery up the back of rectus abdominis.',
  },
  {
    id: 'great-saphenous', name: 'Great saphenous v.', into: 'femoral-v', decoys: ['popliteal-v', 'ext-iliac-v'],
    fact: 'Starts in front of the medial malleolus, runs up the medial leg, joins the femoral vein at the saphenous opening. Used for CABG grafts and varicose veins.',
  },
  {
    id: 'post-tibial-v', name: 'Posterior tibial vv.', into: 'popliteal-v', decoys: ['great-saphenous', 'femoral-v'],
    fact: 'Deep calf veins. Calf DVT starts here.',
  },
  {
    id: 'popliteal-v', name: 'Popliteal v.', into: 'femoral-v', decoys: ['great-saphenous', 'ext-iliac-v'],
    fact: 'Behind the knee. DVT from the popliteal vein up is "proximal" and the one most likely to cause a PE.',
  },
  {
    id: 'deep-femoral-v', name: 'Deep femoral v.', into: 'femoral-v', decoys: ['great-saphenous', 'int-iliac-v'],
    fact: 'Runs with the profunda femoris and drains the thigh muscles.',
  },
  {
    id: 'femoral-v', name: 'Femoral v.', into: 'ext-iliac-v', decoys: ['int-iliac-v', 'ivc'],
    fact: 'Medial to the femoral artery (NAVEL). Femoral lines and DVTs. Becomes the external iliac vein under the inguinal ligament.',
  },
  {
    id: 'ext-iliac-v', name: 'External iliac v.', into: 'common-iliac-v', decoys: ['ivc', 'int-iliac-v'],
    fact: 'Continues the femoral vein along the pelvic brim.',
  },
  {
    id: 'common-iliac-v', name: 'Common iliac v.', into: 'ivc', decoys: ['l-renal-v', 'azygos'],
    fact: 'Internal + external iliac. The two common iliac veins join at L5 to form the IVC. Left one can be squeezed by the right common iliac artery (May–Thurner).',
  },
  {
    id: 'l-common-iliac-v', name: 'Left common iliac v.', into: 'ivc', decoys: ['l-renal-v', 'azygos'],
    fact: 'Crossed by the right common iliac artery (May–Thurner syndrome: left iliofemoral DVT).',
  },
];

/** Where every return trip ends. */
export const VEIN_END = 'ra';
