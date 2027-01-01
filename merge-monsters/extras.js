// Everything around the jar: the daily jar, goals, room lights, monster bios and the picture you can share.
export const BIO = {
  0: 'Pip has seen everything and learned nothing. Blinks once a week to stay sharp.', 1: 'Bobo picked up a radio station once and has been humming the jingle ever since.', 2: 'Zizi wins every staring contest, usually against two people at a time.',
  3: 'Snork can look forwards and backwards at once, and still walks into the glass.', 4: 'Tugg benches forty Pips. Keeps a photo of his nan under one horn.', 5: 'Mumble has been about to get up for six years. The sugar is from a very good nap in a bakery.',
  6: 'Gala swallowed a small galaxy and will tell you its name, its age and its star sign.', 7: 'Molto gives the best hugs in the jar. Bring oven gloves.', 8: 'Opal was here before the jar, before the shelf, and before you. Opal likes you anyway.',
  9: 'Whoops was meant to be somebody else. Nobody has worked out who, so now it is everybody.', 10: 'Splosh is mostly fish by weight. The fish have a small council and they vote on Tuesdays.', 11: 'Rumble is not angry. Rumble is just weather. Please stop asking.', 12: 'Goldwin is pure gold right through. Sinks in the bath. Worth it.',
  13: 'Fizzbang thinks every landing is a birthday, and that all birthdays end the same way.', 14: 'Gulp is on a strict diet of whoever is standing nearby.', 15: 'Boogie has one song and has never once regretted it.', 16: 'Twizz went into the washing machine as a sock. Came out like this. No notes.',
  17: 'Spritz was told not to run after lunch. Spritz ran after lunch.',
};
export const BOOK = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 9, 13, 14, 15, 16, 17];
// One twist a day; everyone gets the same one, and the same monsters in the same order.
export const TWISTS = [
  { id: 'moon', name: 'Moon jar', note: 'Everything falls slowly.', how: 'Everything floats down like it is on the moon. Take your time and nudge things into place.' }, { id: 'party', name: 'Party jar', note: 'Special monsters everywhere.', how: 'Special finds drop far more often than usual. Expect chaos.' }, { id: 'full', name: 'Full house', note: 'The jar starts half full.', how: 'The jar starts half full, so clear some space before it spills over.' },
  { id: 'power', name: 'Power hour', note: 'Powers come back after you use them.', how: 'Every power comes back 3 seconds after you use it. Watch the little stars return, then tap again.' }, { id: 'shiny', name: 'Shiny day', note: 'Shinies turn up all the time.', how: 'Rare shiny monsters turn up all the time. A good day to fill your book.' }, { id: 'spin', name: 'Laundry day', note: 'Twizz is on every few drops.', how: 'Twizz keeps coming back to put the whole jar on a spin cycle.' }, { id: 'off', name: 'Power cut', note: 'No powers today. Just stacking.', how: 'Nobody has powers today. It all comes down to where you drop.' },
];
export const today = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
export const twist = day => TWISTS[day % TWISTS.length];
export const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Achievements: id (saves point at it), name, what to do, event, key (or null for any), how many, stars, what it unlocks if anything.
// Events in PEAK count the best single try, the rest add up. Secret ones show as ??? until they are earned. Approved by Tyler on 2027-01-01
export const PEAK = new Set(['jar', 'chain', 'score', 'blast', 'meals', 'lift', 'found', 'dance', 'drop', 'scare', 'streak', 'jars', 'seal', 'poke']);
export const GOALS = [
  ['mix', 'Good mixer', 'Merge 60 monsters in one jar', 'jar', null, 60, 2, 'xxl'],
  ['meet', 'Nice to meet you', 'Find 12 different monsters', 'found', null, 12, 2, 'pg'],
  ['oops', 'Oops', 'Lose a jar in under 20 drops', 'oops', null, 1, 1],
  ['full', 'All you can eat', 'Gulp eats 5 monsters in one sitting', 'meals', null, 5, 2],
  ['evict', 'Eviction notice', 'Clear 3 monsters with one Fizzbang', 'blast', null, 3, 2],
  ['liftoff', 'Liftoff', 'Float 12 monsters with one Spritz', 'lift', null, 12, 3],
  ['floor', 'Dance floor', 'Get 20 monsters dancing with Boogie', 'dance', null, 20, 3],
  ['hungry', 'Still hungry', 'Gulp leaves without eating a thing', 'hungry', null, 1, 1],
  ['single', 'One and done', 'Win a level with a single drop', 'single', null, 1, 2],
  ['domino', 'Domino effect', 'Set off 10 merges with one drop', 'drop', null, 10, 3],
  ['hands', 'Hands off', 'Make an Opal without using a power', 'pure', 8, 1, 6],
  ['close', 'Close call', 'Go over the red line and get back under it, 3 times in one jar', 'scare', null, 3, 3],
  ['tidy', 'Tidy jar', 'Get down to 3 monsters after 50 drops', 'tidy', null, 1, 4],
  ['odd', 'Odd one out', 'Have one of everybody from Pip to Molto in the jar', 'odd', null, 1, 3],
  ['gold', 'Solid gold', 'Make a Goldwin', 'make', 12, 1, 6],
  ['nova', 'Kaboom', 'Set off a supernova', 'nova', null, 1, 6],
  ['six', 'Six figures', 'Score 100,000 in the original jar', 'score', 'classic', 100000, 4],
  ['mill', 'Millionaire', 'Score 1,000,000 in the XXL jar', 'score', 'xxl', 1000000, 6],
  ['shiny', 'Shiny hunter', 'Find 25 shinies', 'shiny', null, 25, 5],
  ['seal', 'Sealed', 'Finish a chapter', 'seal', null, 1, 3],
  ['shelf', 'Top shelf', 'Seal all 7 chapter jars', 'seal', null, 7, 6],
  ['show', 'Show off', 'Get 3 stars on every level in a chapter', 'show', null, 1, 5],
  ['daily', 'Regular', 'Play the daily jar 7 days in a row', 'streak', null, 7, 5],
  ['jars', 'Jar collector', 'Play every Quick Play jar', 'jars', null, 7, 2],
  ['poke', 'Stop poking me', 'Poke the same monster 20 times in the monster manual', 'poke', null, 20, 2, null, 1],
  ['owl', 'Night owl', 'Play after midnight', 'owl', null, 1, 2, null, 1],
];
export const UNLOCKS = { xxl: 'XXL jar', pg: 'Playground' };
export const LIGHTS = [
  { name: 'Lamplight', stars: 0, c: [1, 1, 1], sw: '#f7c98a' }, { name: 'Moonlight', stars: 4, c: [.34, .5, 1.05], sw: '#5b7fe0' }, { name: 'Candyfloss', stars: 10, c: [1.15, .55, .95], sw: '#ff7fc2' },
  { name: 'Mint', stars: 18, c: [.5, 1.05, .72], sw: '#6fe0a8' }, { name: 'Ember', stars: 30, c: [1.25, .5, .28], sw: '#ff6a2e' }, { name: 'Aurora', stars: 45, c: null, sw: 'linear-gradient(120deg,#5be0a0,#6b8cff,#d66bff)' },
];
export const lightNow = (i, t) => LIGHTS[i].c || [0, .33, .67].map(o => .8 + .3 * Math.cos(6.283 * (t * .035 + o)));

// The picture for friends: your jar as it stood, in a frame, with the score.
export function shareCard(shot, logo, { score, label, biggest }) {
  const W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
  const bg = g.createLinearGradient(0, 0, W * .4, H); bg.addColorStop(0, '#7a3fd0'); bg.addColorStop(.55, '#e2558f'); bg.addColorStop(1, '#ff9a4d'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,240,205,.2)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i * 397) % W, (i * 263) % H, 18 + (i * 37) % 34, 0, 7); g.fill(); }
  const T = (s, x, y, size, col, sh, font = "'Titan One',Nunito,sans-serif", w = 400, max = W - 90) => { g.font = `${w} ${size}px ${font}`; g.textAlign = 'center'; g.lineJoin = 'round'; if (sh) { g.fillStyle = sh; g.fillText(s, x, y + size * .06, max); } g.fillStyle = col; g.fillText(s, x, y, max); };
  if (logo?.naturalWidth) g.drawImage(logo, W / 2 - 215, 8, 430, 430 * logo.naturalHeight / logo.naturalWidth); else T('Jar of Weirdos', W / 2, 128, 104, '#fff6e6', '#8f1430');
  const bh = 770, bw = Math.min(880, bh * shot.width / shot.height), x = (W - bw) / 2, y = 224, rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  g.save(); g.translate(W / 2, y + bh / 2); g.rotate(-.022); g.translate(-W / 2, -y - bh / 2); g.shadowColor = 'rgba(40,10,40,.5)'; g.shadowBlur = 50; g.shadowOffsetY = 22; g.fillStyle = '#fff6e6'; rr(x - 20, y - 20, bw + 40, bh + 40, 54); g.fill(); g.shadowColor = 'transparent'; rr(x, y, bw, bh, 38); g.clip(); g.drawImage(shot, x, y, bw, bh); g.restore();
  T(score.toLocaleString(), W / 2, 1190, 170, '#ffe06a', '#8a3b12'); T(`${label}. Biggest: ${biggest}. Beat that!`, W / 2, 1282, 44, '#fff', '', 'Nunito,sans-serif', 900);
  return c;
}
