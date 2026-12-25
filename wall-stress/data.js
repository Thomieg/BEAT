// All the medicine and all the words. Ages are in years, pressures in mmHg, walls in mm, volumes in mL.
// A ramp adds `amt` to a load `k` between ages `a` and `b`:
//   P arterial pressure, as aortic stenosis gradient, leak share of each beat that leaks back, D body demand (L/min), sten coronary narrowing, H hole between the ventricles
const CASES = [
  { id: 'runner', name: 'The runner', line: 'Learn to build a heart. Nothing is broken yet.', start: 18, end: 38, sec: 6, physio: true, coach: true,
    ramps: [{ k: 'D', a: 19, b: 36, amt: 3.6 }],
    news: [{ at: 18.2, t: 'Marathon training', d: 'The body wants more blood every year. Build a bigger pump.' }] },
  { id: 'pressure', name: 'High pressure', line: 'Hypertension, then a stiff aortic valve.', start: 35, end: 80, sec: 6,
    ramps: [{ k: 'P', a: 36, b: 58, amt: 48 }, { k: 'as', a: 55, b: 76, amt: 65 }],
    news: [{ at: 36, t: 'Blood pressure is rising', d: 'The left ventricle has to push harder. Tap its wall to stack on muscle.' }, { at: 55, t: 'Aortic valve is calcifying', d: 'Aortic stenosis. Pressure inside the ventricle climbs even higher than in the arteries.' }] },
  { id: 'leak', name: 'The leaky valve', line: 'Aortic regurgitation. Part of every beat falls back in.', start: 30, end: 80, sec: 6,
    ramps: [{ k: 'leak', a: 31, b: 66, amt: 0.52 }, { k: 'P', a: 40, b: 70, amt: 22 }],
    news: [{ at: 31, t: 'The aortic valve leaks', d: 'Bicuspid valve, aortic regurgitation. The chamber overfills. Grab the wall and pull to make room.' }, { at: 52, t: 'The leak is getting worse', d: 'A wider chamber has more wall stress. Thicken it as you widen it.' }] },
  { id: 'attack', name: 'Heart attack', line: 'A blocked LAD, a scar, a bulge, a clot.', start: 48, end: 80, sec: 8,
    ramps: [{ k: 'sten', a: 48, b: 55, amt: 0.45 }, { k: 'P', a: 48, b: 60, amt: 18 }, { k: 'leak', a: 64, b: 76, amt: 0.24 }],
    news: [{ at: 48.3, t: 'Chest pain on the stairs', d: 'Plaque is narrowing the LAD. The wall is short of oxygen. Save up for a stent.' }, { at: 65, t: 'The mitral valve starts to leak', d: 'The stretched ventricle pulls the leaflets apart. That is functional mitral regurgitation.' }],
    mi: 55 },
  { id: 'hole', name: 'Hole in the heart', line: 'A big VSD. Close it before the flow turns around.', start: 2, end: 50, sec: 5.4,
    ramps: [{ k: 'H', a: 0, b: 1, amt: 0.85 }],
    news: [{ at: 2.3, t: 'Ventricular septal defect', d: 'Blood slips from left to right and floods the lungs. The left ventricle has to pump it twice.' }, { at: 9, t: 'Lung arteries are thickening', d: 'Too much flow makes their smooth muscle multiply. Watch the lung artery at the top right.' }] },
  { id: 'all', name: 'Everything goes wrong', line: 'Random problems until the heart gives out.', start: 20, end: 999, sec: 5, ramps: [], news: [], endless: true },
];

// Problems the endless heart can catch. `amt` grows every time one is picked.
const TROUBLE = [
  { id: 'htn', ramps: [['P', 24]], t: 'Blood pressure is rising', d: 'Pressure overload. Stack the wall.' },
  { id: 'as', ramps: [['as', 40]], t: 'Aortic stenosis', d: 'The valve calcifies. Pressure overload. Stack the wall.' },
  { id: 'ar', ramps: [['leak', 0.2]], t: 'Aortic regurgitation', d: 'Volume overload. Pull the wall wider.' },
  { id: 'mr', ramps: [['leak', 0.17]], t: 'Mitral regurgitation', d: 'Part of each beat goes back to the left atrium. Volume overload.' },
  { id: 'cad', ramps: [['sten', 0.25]], t: 'Coronary artery disease', d: 'Less oxygen reaches the wall. More capillaries or a stent will help.' },
  { id: 'anemia', ramps: [['D', 1.5]], t: 'Severe anemia', d: 'Thin blood carries less oxygen, so the body wants more of it. High output state.' },
  { id: 'mi', mi: true, t: '', d: '' },
  { id: 'copd', ramps: [['pp', 26]], t: 'Chronic lung disease', d: 'Lung arteries clamp down when oxygen is low. The right ventricle now fights high pressure.' },
];

// what: shop line. why: shown when bought.
const SHOP = [
  { id: 'mito', name: 'Mitochondria', what: 'Each ATP is worth more', why: 'About a third of a heart cell is mitochondria. It runs almost entirely on oxygen.', cost: 25, up: 1.75, max: 9 },
  { id: 'cap', name: 'Capillaries', what: 'More oxygen for the wall', why: 'Thick muscle outgrows its capillaries. That is why a hypertrophied heart gets ischemic.', cost: 35, up: 1.6, max: 8 },
  { id: 'big', name: 'Bigger cells', what: 'Every stack adds more wall', why: 'Hypertrophy: the same number of cells, each one larger.', cost: 60, up: 1.9, max: 4 },
  { id: 'new', name: 'More cells', what: 'Hyperplasia', why: 'That does not work here. Adult heart muscle cells hardly divide, so the heart grows by hypertrophy, not hyperplasia.', cost: 5, max: 1, trick: true },
  { id: 'diur', name: 'Loop diuretic', what: 'Drains the lungs now', why: 'Furosemide clears the fluid and the symptoms. It does not fix the heart.', cost: 70, up: 1.35, max: 99, cool: 9, med: true },
  { id: 'ace', name: 'ACE inhibitor', what: 'Lower pressure, less remodeling', why: 'Less angiotensin II means lower afterload and slower scarring. A sacubitril/valsartan combination is preferred in HFrEF.', cost: 130, max: 1, med: true },
  { id: 'bb', name: 'Beta blocker', what: 'Slower beat, strength recovers', why: 'Carvedilol, metoprolol succinate and bisoprolol lower mortality in HFrEF.', cost: 150, max: 1, med: true },
  { id: 'mra', name: 'Spironolactone', what: 'Half the scarring', why: 'Blocks aldosterone, which drives fibrosis. Watch the potassium.', cost: 170, max: 1, med: true },
  { id: 'sglt', name: 'SGLT2 inhibitor', what: 'Lower filling pressure', why: 'Dapagliflozin and empagliflozin help at any ejection fraction.', cost: 190, max: 1, med: true },
  { id: 'stent', name: 'Stent the LAD', what: 'Opens the artery', why: 'Reperfusion saves muscle. The sooner it opens, the smaller the scar.', cost: 260, max: 2, up: 1.6, med: true },
  { id: 'ac', name: 'Warfarin', what: 'Melts the clot over time', why: 'Anticoagulate a mural thrombus for about 3 months, then image it again.', cost: 160, up: 1.25, max: 9, med: true },
  { id: 'resect', name: 'Aneurysm surgery', what: 'Cuts out the bulge and clot', why: 'The dead sac only steals blood from each beat. Removing it makes the chamber smaller again.', cost: 800, up: 1.5, max: 3, med: true },
  { id: 'valve', name: 'New valve', what: 'Fixes the leak or the narrowing', why: 'The load is gone, so the wall can slowly shrink back. The scar stays.', cost: 1500, up: 1.8, max: 3, med: true },
  { id: 'patch', name: 'Close the hole', what: 'Only while flow goes left to right', why: 'The shunt is closed before the lung arteries were ruined. This is the whole point of early repair.', cost: 1500, max: 1, med: true },
  { id: 'bos', name: 'Bosentan', what: 'Slows the lung artery damage', why: 'Blocks endothelin receptors, so lung arteries relax. Sildenafil works here too.', cost: 240, max: 1, med: true },
];

// One free card every ten years.
const PERKS = [
  { id: 'walk', name: 'Walk every day', d: 'One free level of capillaries' },
  { id: 'salt', name: 'Less salt', d: 'Pressure drops by 10' },
  { id: 'rehab', name: 'Cardiac rehab', d: 'Muscle strength recovers a little' },
  { id: 'sleep', name: 'Treat the sleep apnea', d: 'Scars form 25% slower' },
  { id: 'iron', name: 'Iron-rich dinner', d: 'One more ATP every beat' },
  { id: 'magnet', name: 'Magnet hands', d: 'Pick up ATP from further away' },
  { id: 'save', name: 'Savings account', d: 'ATP right now, about 40 seconds of income' },
  { id: 'elastic', name: 'Elastic walls', d: 'Pull 30% further for the same price' },
  { id: 'sale', name: 'Good insurance', d: 'Medicine and surgery cost 15% less' },
  { id: 'beat', name: 'Perfect rhythm', d: 'Strong beats pay three times, not two' },
];

const GEO = {
  normal: ['Normal heart', 'Wall and chamber fit each other.'],
  conrem: ['Concentric remodeling', 'Thicker wall for its size, normal mass.'],
  con: ['Concentric hypertrophy', 'Sarcomeres stacked in parallel. Thick wall, small stiff chamber.'],
  ecc: ['Eccentric hypertrophy', 'Sarcomeres added in series. Wide chamber, heavier heart.'],
  dil: ['Dilated ventricle', 'Wide chamber, thin wall. Wall stress is high.'],
};

// Endings become jars on the shelf. sign: exam clue.
const JARS = {
  athlete: { name: "Athlete's heart", win: true, why: 'Training widened the chambers and thickened the walls in step. No scar, normal function, and it shrinks back when training stops.', sign: 'Slow resting pulse, normal diastolic function.' },
  well: { name: 'Compensated heart', win: true, why: 'You kept wall stress low without letting the wall turn stiff.', sign: 'Adaptation that holds: normal output at normal filling pressure.' },
  hfpef: { name: 'HFpEF', full: 'Heart failure with preserved ejection fraction', why: 'The thick, scarred wall could still squeeze but could not relax. Filling pressure rose and backed up into the lungs.', sign: 'S4, EF of 50% or more, concentric hypertrophy.' },
  hfref: { name: 'HFrEF', full: 'Heart failure with reduced ejection fraction', why: 'The wide chamber raised wall stress until the muscle wore out. Each beat pushed out less, and blood backed up into the lungs.', sign: 'S3, displaced apex beat, EF of 40% or less.' },
  hfmref: { name: 'HFmrEF', full: 'Heart failure with mildly reduced ejection fraction', why: 'This heart was stiff and starting to weaken at once. It sits between the two classic types.', sign: 'EF from 41 to 49%.' },
  eisen: { name: 'Eisenmenger syndrome', why: 'Years of extra flow made the lung arteries thick and narrow. Right-sided pressure passed the left, and blue blood crossed to the body.', sign: 'Late cyanosis, clubbing, polycythemia. Closing the hole now is contraindicated.' },
  repaired: { name: 'Repaired VSD', win: true, why: 'You closed the hole while blood still ran left to right. The lung arteries were spared.', sign: 'Holosystolic murmur at the left lower sternal border, now gone.' },
  rhf: { name: 'Right heart failure', why: 'The right ventricle could not push against the lung pressure. Blood backed up into the liver and legs.', sign: 'Raised JVP, tender big liver, leg edema. The usual cause is left heart failure.' },
  rupture: { name: 'Free wall rupture', why: 'Fresh infarct is soft while macrophages clear the dead muscle. You pulled on it and it tore.', sign: 'About 3 to 14 days after an MI: sudden tamponade, PEA arrest.' },
  stroke: { name: 'Embolic stroke', why: 'Blood sat still in a wall that did not move, and it clotted. Pieces of the mural thrombus reached the brain.', sign: 'Anterior MI plus aneurysm: look for thrombus on echo and anticoagulate.' },
};
if (typeof module !== 'undefined') module.exports = { CASES, TROUBLE, SHOP, PERKS, GEO, JARS };
