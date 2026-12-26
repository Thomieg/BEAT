class_name Data
extends RefCounted
## All medical content lives here, apart from the game code.
## Treatments and facts should be checked against UWorld before release.

const WEAPONS := [
	{"id": "spear", "name": "Spear", "fam": "Penicillins", "kind": "thrust", "reach": 150.0, "dur": 0.34, "dmg": 16.0, "forms": [
		{"id": "peng", "name": "Penicillin G", "tag": "Natural penicillin", "col": "e9eef3", "mark": "G"},
		{"id": "amp", "name": "Ampicillin", "tag": "Aminopenicillin", "col": "eaa7a7", "mark": "A"},
		{"id": "naf", "name": "Nafcillin", "tag": "Anti-staph penicillin, resists penicillinase", "col": "8fb8e8", "mark": "N"},
		{"id": "ptz", "name": "Piperacillin-tazobactam", "tag": "Antipseudomonal penicillin + beta-lactamase inhibitor", "col": "5fc9b8", "mark": "P"}]},
	{"id": "axe", "name": "Axe", "fam": "Cephalosporins", "kind": "swing", "reach": 125.0, "dur": 0.46, "dmg": 22.0, "forms": [
		{"id": "cfz", "name": "Cefazolin", "tag": "1st-gen cephalosporin", "col": "c98a4b", "mark": "I"},
		{"id": "cro", "name": "Ceftriaxone", "tag": "3rd-gen cephalosporin", "col": "cfd6de", "mark": "III"}]},
	{"id": "bow", "name": "Crossbow", "fam": "Glycopeptide", "kind": "shot", "reach": 0.0, "dur": 0.42, "dmg": 17.0, "forms": [
		{"id": "van", "name": "Vancomycin", "tag": "Binds D-Ala-D-Ala", "col": "5b93d6", "mark": ""}]},
	{"id": "whip", "name": "Whip", "fam": "Macrolide", "kind": "lash", "reach": 215.0, "dur": 0.44, "dmg": 16.0, "forms": [
		{"id": "azi", "name": "Azithromycin", "tag": "Macrolide, 50S", "col": "63ad73", "mark": ""}]},
	{"id": "lamp", "name": "Lantern", "fam": "Nitroimidazole", "kind": "lob", "reach": 0.0, "dur": 0.5, "dmg": 20.0, "forms": [
		{"id": "met", "name": "Metronidazole", "tag": "Anaerobes and protozoa", "col": "ffb02e", "mark": ""}]},
	{"id": "sling", "name": "Sling", "fam": "Aminoglycoside", "kind": "shot", "reach": 0.0, "dur": 0.4, "dmg": 16.0, "forms": [
		{"id": "gen", "name": "Gentamicin", "tag": "Aminoglycoside, 30S", "col": "a7adb3", "mark": ""}]},
]

const SHIELDS := [
	{"id": "plain", "name": "Plain shield", "desc": "No vaccine"},
	{"id": "pcv", "name": "Pneumococcal shield", "desc": "PCV / PPSV vaccine"},
	{"id": "men", "name": "Meningococcal shield", "desc": "MenACWY and MenB"},
	{"id": "hib", "name": "Hib shield", "desc": "H. influenzae type b"},
]

const TABARDS := [
	{"id": "plain", "name": "Healer's tabard", "desc": "No adjunct", "col": "3f7a4e"},
	{"id": "dex", "name": "Dexamethasone tabard", "desc": "Steroid with antibiotics in bacterial meningitis", "col": "6b4f8a"},
	{"id": "drain", "name": "Lancet tabard", "desc": "Source control: drain the abscess", "col": "8a5a2b"},
	{"id": "scope", "name": "Scope tabard", "desc": "Colonoscopy: look for colon cancer", "col": "2b5c7a"},
]

const PAGES := [
	{
		"key": "pyo",
		"title": "The Chain Serpent",
		"species": "Streptococcus pyogenes",
		"sub": "Group A strep",
		"who": "A worried mother",
		"npc": "a8261b",
		"line": "Sir Knight, my seven-year-old has a fever, a strawberry-red tongue and a rash like sandpaper. Half his class has had sore throats this week. Something lives in the cave past the mill.",
		"opts": ["Staphylococcus aureus", "Streptococcus pyogenes", "Streptococcus pneumoniae", "Streptococcus agalactiae (group B)"],
		"answer": 1,
		"shield": "plain",
		"tabard": "plain",
		"gear_note": "No vaccine exists for group A strep, and strep throat needs no adjunct: the plain shield and the healer's tabard were right.",
		"clues": [
			{"bg": "road", "name": "The mill road", "kind": "prints",
				"say": "Small, round prints in the mud, each one touching the next, in a single stripe. Like a snake made of beads slithered through here.",
				"lesson": "Round prints are cocci. Linked in a line, they are chains: a streptococcus. Round prints heaped in clumps would mean staph."},
			{"bg": "rocks", "name": "The standing stones", "kind": "husk",
				"say": "Something scraped itself raw on this boulder and left a husk behind: thick and heavy, layer on layer, like old bark.",
				"lesson": "Every beast sheds its wall somewhere on the trail. A thick, layered husk is a thick peptidoglycan wall: gram positive. A thin, oily double skin with dead grass around it would mean gram negative."},
			{"bg": "square", "name": "The cobbled square", "kind": "blood",
				"say": "Something fed here. Blood is splashed across the stones. Wherever the beast's drool touched it, the blood has turned clear, eaten away entirely.",
				"lesson": "Complete destruction of red cells, leaving a clear zone, is beta-hemolysis (streptolysins). Group A and group B strep are both beta-hemolytic. Green-stained blood would be alpha."},
			{"bg": "forest", "name": "The herbalist's hut", "kind": "potion",
				"say": "A traveler defended himself here with a potion of bacitracin. The bottle is drained, the ground is torn up, and the beast's tracks stagger away. It did not fare well.",
				"lesson": "The beast was hurt by bacitracin: bacitracin sensitive. Group A strep is sensitive. Group B strep is resistant, and its prints would have walked straight through."},
			{"bg": "lair", "name": "The lair", "kind": "lair",
				"say": "The trail ends at a cave in a raw, red hillside. A single stone hangs from the roof of its mouth, and two swollen red bushes, spotted with white berries, crowd the way in.",
				"lesson": "The lair is the organ. A mouth with a hanging uvula and swollen, spotted tonsils is the throat: exudative pharyngitis."},
			{"bg": "cavern", "name": "Inside the mouth", "kind": "tunnels",
				"say": "Inside, the passage splits three ways, and a different heartbeat echoes from each tunnel. I lean toward each one and listen.",
				"right": "This is the one. Over its arch someone carved a heart, cracked through. The beast is close.",
				"lesson": "Mitral stenosis: a loud S1, an opening snap after S2, then a low diastolic rumble. It is the late scar of rheumatic fever after untreated strep throat. Mitral regurgitation is a steady holosystolic blow at the apex. Tricuspid regurgitation is holosystolic too, but louder when you breathe in."},
		],
		"tunnels": ["ms", "mr", "tr"],
		"eff": {
			"peng": [1.0, "Group A strep has never become resistant to penicillin. Penicillin (or amoxicillin) is first line."],
			"amp": [1.0, "Amoxicillin and ampicillin are first line for strep throat too."],
			"naf": [0.7, "It kills strep, but nafcillin is built for staph. Plain penicillin is the right tool here."],
			"ptz": [0.5, "Far broader than this beast needs. Save it for Pseudomonas and mixed infections."],
			"cfz": [0.7, "It works. A 1st-gen cephalosporin like cephalexin is the pick for a mild penicillin allergy."],
			"cro": [0.6, "It kills strep, but it is broader than this beast needs."],
			"van": [0.6, "It works, but vancomycin is saved for MRSA or a severe penicillin allergy."],
			"azi": [0.3, "Many group A strep strains resist macrolides. Use it only for a penicillin allergy."],
			"met": [0.0, "Metronidazole kills only anaerobes and protozoa. Strep shrugs it off."],
			"gen": [0.0, "Aminoglycosides need oxygen-driven transport to get in. Strep lacks it, so alone they fail."],
		},
		"mac": [0.0, "The membrane lance (complement's MAC) cannot pierce a thick gram-positive wall. It works on gram-negatives."],
		"labels": [
			["A chain of purple beads", "Gram-positive cocci in chains: streptococcus."],
			["The gold collar stamped M", "M protein blocks phagocytosis. Antibodies against it cross-react with heart valves: rheumatic fever."],
			["Green spit, a red rash", "Erythrogenic (pyrogenic) toxin: scarlet fever, with a sandpaper rash and strawberry tongue."],
			["Red rain, clear rings", "Streptolysins O and S lyse red cells: beta-hemolysis. An ASO titer marks a recent infection."],
			["A cracked heart over the tunnel", "Untreated strep throat can lead to rheumatic fever and, years later, mitral stenosis."],
		],
		"boss": {"shape": "chain", "name": "The serpent", "guards": [0.7, 0.35], "orbs": 0, "mrsa_at": 0.0,
			"col": ["391462", "7f43ba", "c39ae6"], "c3": [0.42, 0.17, 0.66]},
		"tunnel_right": "ms",
		"tunnel_hint": "That heartbeat is not the one. Listen again: you want a loud first sound, a snap after the second, then a low rumble.",
		"teach": {
			"toxin": ["Erythrogenic toxin", "The green spit is scarlet fever toxin: sandpaper rash, strawberry tongue. Raise the antibody ward (R) to neutralize it."],
			"lysin": ["Streptolysin rain", "Streptolysins O and S burst red cells. The clear rings they leave are beta-hemolysis. Ward (R) or step aside."],
			"guard": ["M protein", "The gold collar is M protein: it fights off phagocytes and blunts every blow. Cast Opsonize (Q) to strip it."],
			"on_guard": ["The collar blazes gold", "M protein is up. Blows glance off. Opsonize (Q) to strip it."],
			"ops": ["Opsonized", "Antibody against M protein lets phagocytes grab it. Strikes deal double while it is held. That same antibody can attack heart valves: rheumatic fever."],
			"ops0": ["Grasping hands", "Opsonizing marks the beast for phagocytes: a short stun and double damage. Save it for the gold collar to strip the M protein."],
			"enrage": ["The serpent thrashes", "Its eyes burn red. Attacks come faster now."],
		},
		"tx": "Penicillin V or amoxicillin. Penicillin allergy: cephalexin if mild, otherwise clindamycin or a macrolide. Treating strep throat prevents rheumatic fever, but not post-streptococcal glomerulonephritis.",
	},
	{
		"key": "aureus",
		"title": "The Golden Hoard",
		"species": "Staphylococcus aureus",
		"sub": "MSSA turning MRSA",
		"who": "The tavern keeper",
		"npc": "7a5a1e",
		"line": "Sir Knight, my lodger is a young man who hides needle marks up his arms. He burns with fever and coughs up blood, and the healer heard a new blowing sound in his chest that grows louder each time he breathes in. Something nests in the old chapel on the hill.",
		"opts": ["Staphylococcus epidermidis", "Staphylococcus aureus", "Streptococcus pyogenes", "Viridans streptococci"],
		"answer": 1,
		"shield": "plain",
		"tabard": "plain",
		"gear_note": "There is no vaccine for S. aureus, and endocarditis on a native valve needs long IV antibiotics rather than a lancet: the plain shield and the healer's tabard were right.",
		"clues": [
			{"bg": "road", "name": "The mill road", "kind": "prints", "v": "cluster",
				"say": "Round prints again, but not in a line. They are heaped together in clumps, as if someone dropped bunches of grapes in the mud.",
				"lesson": "Round prints are cocci. Heaped in clusters like grapes, they are staphylococci. A single line of prints would have been a chain: streptococci."},
			{"bg": "rocks", "name": "The standing stones", "kind": "husk",
				"say": "A husk again, scraped off on the boulder: thick and layered like old bark.",
				"lesson": "A thick, layered husk is a thick peptidoglycan wall: gram positive, like every staph and strep."},
			{"bg": "square", "name": "The cobbled square", "kind": "blood", "v": "clot",
				"say": "Something fed here. But the blood did not run. Wherever the beast's drool touched it, it set into hard, dark lumps of jelly.",
				"lesson": "The beast clots plasma: coagulase positive. Of the staph, only S. aureus makes coagulase. S. epidermidis and S. saprophyticus are coagulase negative."},
			{"bg": "forest", "name": "The herbalist's hut", "kind": "potion", "v": "catalase",
				"say": "A healer splashed a flask of hydrogen peroxide over the tracks. The puddle is still fizzing with bubbles.",
				"lesson": "Bubbles from peroxide mean catalase positive: every staph is. Strep is catalase negative, so the puddle would have stayed flat."},
			{"bg": "lair", "name": "The chapel on the hill", "kind": "lair", "v": "chapel",
				"say": "The trail ends at a chapel. Its right-hand door hangs loose, crusted with lumpy growths, and broken pieces of it lie scattered toward the lungs of the valley.",
				"lesson": "The chapel is the heart. Its right-hand door is the tricuspid valve, crusted with vegetations: endocarditis. Pieces flung toward the lungs are septic emboli, which is why he coughs blood. Injecting drugs seeds the right heart."},
			{"bg": "cavern", "name": "Beneath the chapel", "kind": "tunnels",
				"say": "Under the chapel the crypt splits three ways, and a different heartbeat echoes from each passage. I lean toward each one and listen.",
				"right": "This one: a blowing sound through the whole beat, swelling each time I breathe in. The beast is close.",
				"lesson": "Tricuspid regurgitation: a holosystolic murmur at the left lower sternal border that gets louder with inspiration. Right-sided endocarditis in someone who injects drugs is usually S. aureus. Mitral stenosis is a diastolic rumble after an opening snap; mitral regurgitation is holosystolic at the apex and does not grow with breathing."},
		],
		"tunnels": ["mr", "tr", "ms"],
		"tunnel_right": "tr",
		"tunnel_hint": "Not that one. Listen for a blowing sound through the whole beat that grows louder as the knight breathes in.",
		"eff": {
			"naf": [1.0, "Nafcillin (or oxacillin) shrugs off penicillinase. It is first line for MSSA."],
			"cfz": [1.0, "Cefazolin resists staph penicillinase too. It is first line for MSSA, alongside nafcillin."],
			"van": [0.6, "It works on MSSA, but kills it slower than nafcillin or cefazolin. Save it for MRSA."],
			"peng": [0.0, "The gold orbs are penicillinase. They cut open the beta-lactam ring: over 90% of S. aureus resist penicillin."],
			"amp": [0.0, "The gold orbs are penicillinase, and ampicillin breaks on them just like penicillin."],
			"ptz": [0.6, "Tazobactam soaks up penicillinase, so it works and breaks the orbs, but it is far broader than MSSA needs."],
			"cro": [0.4, "Ceftriaxone is weak against staph. It is not a pick for S. aureus endocarditis."],
			"azi": [0.2, "Macrolides are unreliable against S. aureus."],
			"met": [0.0, "Metronidazole kills only anaerobes and protozoa."],
			"gen": [0.3, "Gentamicin alone will not do it, and it is no longer added for native-valve staph endocarditis: it hurts the kidneys."],
		},
		"eff2": {
			"van": [1.0, "Vancomycin is first line for MRSA. Daptomycin is the alternative for MRSA endocarditis (never for pneumonia)."],
			"naf": [0.0, "MRSA carries mecA, which makes PBP2a: a changed target that no penicillin can grip."],
			"cfz": [0.0, "PBP2a shrugs off cefazolin too. Only ceftaroline, a 5th-generation cephalosporin, binds it."],
			"ptz": [0.0, "Tazobactam stops penicillinase, but MRSA's problem is PBP2a, not an enzyme."],
			"peng": [0.0, "MRSA resists every penicillin."],
			"amp": [0.0, "MRSA resists every penicillin."],
			"cro": [0.0, "PBP2a blocks ceftriaxone."],
			"azi": [0.2, "Macrolides are unreliable against MRSA."],
			"met": [0.0, "Metronidazole kills only anaerobes and protozoa."],
			"gen": [0.3, "Gentamicin alone will not do it."],
		},
		"mac": [0.0, "The membrane lance (complement's MAC) cannot pierce a thick gram-positive wall. It works on gram-negatives."],
		"boss": {"shape": "cluster", "name": "The hoard", "guards": [], "orbs": 4, "mrsa_at": 0.5, "orb_forms": ["peng", "amp"],
			"col": ["6a4a0c", "c89a2a", "f4dc8a"], "c3": [0.78, 0.56, 0.14]},
		"hands_block": ["Protein A", "Protein A grabs antibodies by the wrong end (their Fc tail), so phagocytes cannot use them. Opsonizing barely slows this beast."],
		"teach": {
			"toxin": ["Toxic shock toxin", "The green spit is a superantigen (TSST-1): it switches on T cells wholesale, causing fever, a sunburn-like rash and shock. Ward (R) neutralizes it."],
			"lysin": ["Alpha-toxin rain", "Alpha toxin punches holes in cell membranes. Ward (R) or step aside."],
			"enrage": ["The hoard boils", "Its eyes burn red. Attacks come faster now."],
			"orb": ["Penicillinase", "The gold orbs are penicillinase, an enzyme that cuts the beta-lactam ring. Penicillin and ampicillin break on them. Nafcillin and cefazolin slip past, and the tazobactam in piperacillin-tazobactam shatters them."],
			"mrsa": ["It turns MRSA!", "Gold spikes: the mecA gene makes PBP2a, a target beta-lactams cannot grip. Nafcillin and cefazolin now glance off. Switch to vancomycin (3)."],
		},
		"labels": [
			["Grapes of gold", "Gram-positive cocci in clusters: staphylococcus. Aureus means golden."],
			["Clotted blood", "Coagulase positive: only S. aureus among the staph."],
			["Fizzing peroxide", "Catalase positive: all staph. Strep is catalase negative."],
			["Gold orbs", "Penicillinase: most S. aureus resist penicillin. Nafcillin, oxacillin and cefazolin resist the enzyme."],
			["Gold spikes", "MRSA: mecA makes PBP2a. Vancomycin, daptomycin or ceftaroline."],
			["Hands that slip", "Protein A binds the Fc end of IgG and blocks opsonization."],
			["The loose right-hand door", "Tricuspid endocarditis in people who inject drugs: S. aureus, septic emboli to the lungs, a murmur louder on inspiration."],
		],
		"tx": "MSSA: nafcillin or oxacillin, or cefazolin. MRSA: vancomycin, or daptomycin for endocarditis and bacteremia (daptomycin fails in pneumonia because surfactant inactivates it). Get blood cultures and an echo. Ceftaroline is the cephalosporin that covers MRSA.",
	},
]

static func form_by_id(id: String) -> Dictionary:
	for w in WEAPONS:
		for f in w["forms"]:
			if f["id"] == id:
				return f
	return {}
