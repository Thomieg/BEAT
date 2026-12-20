class_name Data
extends RefCounted
## All medical content lives here, apart from the game code.
## Treatments and facts should be checked against UWorld before release.

const WEAPONS := [
	{"id": "spear", "name": "Spear", "fam": "Penicillins", "kind": "thrust", "reach": 150.0, "dur": 0.34, "dmg": 16.0, "forms": [
		{"id": "peng", "name": "Penicillin G", "tag": "Natural penicillin", "col": "e9eef3", "mark": "G"},
		{"id": "amp", "name": "Ampicillin", "tag": "Aminopenicillin", "col": "eaa7a7", "mark": "A"}]},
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
		"tx": "Penicillin V or amoxicillin. Penicillin allergy: cephalexin if mild, otherwise clindamycin or a macrolide. Treating strep throat prevents rheumatic fever, but not post-streptococcal glomerulonephritis.",
	},
]

static func form_by_id(id: String) -> Dictionary:
	for w in WEAPONS:
		for f in w["forms"]:
			if f["id"] == id:
				return f
	return {}
