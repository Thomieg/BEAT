// Powers, fusions, skins, permanent upgrades, missions.
const I = { // 24x24 icons
  magnet: '<path d="M4 3h5v9a3 3 0 0 0 6 0V3h5v9a8 8 0 0 1-16 0zM4 7h5M15 7h5" />', zoom: '<path d="M13 1 4 14h6l-2 9 11-14h-7z"/>',
  mouth: '<path d="M12 2a10 10 0 1 0 9.500 7L12 12l7-7.200A10 10 0 0 0 12 2zM11 5a2 2 0 1 1 0 4 2 2 0 0 1 0-4z" fill-rule="evenodd"/>', belly: '<path d="M12 21C5 16 2 12.500 2 8.500A5.500 5.500 0 0 1 12 5.300 5.500 5.500 0 0 1 22 8.500C22 12.500 19 16 12 21z"/>',
  twin: '<circle cx="9" cy="14" r="8"/><circle cx="19" cy="6" r="4.500"/>', burp: '<path d="M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm0-4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm0-4.500a11.500 11.500 0 1 1 0 23 11.500 11.500 0 0 1 0-23zm0 2.200a9.300 9.300 0 1 0 0 18.600 9.300 9.300 0 0 0 0-18.600z" fill-rule="evenodd"/>',
  crack: '<path d="M2 20 9 4l3 6 2-5 8 15h-6l-3-6-2 6z"/>', gold: '<path d="m12 1 3.200 7.200 7.800.8-5.900 5.200 1.700 7.800L12 18l-6.800 4 1.700-7.800L1 9l7.800-.8z"/>', party: '<path d="M12 1c1 5 6 6 6 13a6 6 0 0 1-12 0c0-3 1.500-4 2-7 2 1 3 2.500 3 4 1.500-2 2-6 1-10z"/>',
};
export const UP = {
  magnet: { n: 'Magnet', d: 'Small food slides to you', c: '#ff4d5e', i: I.magnet, max: 4 },
  zoom: { n: 'Zoom', d: 'Move faster', c: '#ff9a1f', i: I.zoom, max: 4 },
  mouth: { n: 'Big mouth', d: 'Eat bigger things', c: '#e24dff', i: I.mouth, max: 3 },
  belly: { n: 'Iron belly', d: 'Get hungry slower', c: '#3dbb4f', i: I.belly, max: 4 },
  twin: { n: 'Mini void', d: 'A helper that eats too', c: '#5a5cff', i: I.twin, max: 3 },
  burp: { n: 'Burp', d: 'Every 25 bites, pull it all in', c: '#12b0a0', i: I.burp, max: 3 },
  crack: { n: 'Smasher', d: 'Breaks things too big to eat', c: '#2f8ff0', i: I.crack, max: 3 },
  gold: { n: 'Midas', d: 'More golden food', c: '#d99a00', i: I.gold, max: 3 },
  party: { n: 'Party', d: 'Frenzy comes sooner, lasts longer', c: '#ff5cb0', i: I.party, max: 3 },
};
export const FUSE = { // two powers at level 2 can fuse
  hurricane: { n: 'Hurricane', d: 'Everything near you flies in', c: '#ff4d5e', i: I.magnet, of: ['magnet', 'burp'] },
  moons: { n: 'Hungry moons', d: 'Two more minis, twice as big', c: '#5a5cff', i: I.twin, of: ['twin', 'mouth'] },
  quake: { n: 'Earthquake', d: 'Smash three big things at once', c: '#2f8ff0', i: I.crack, of: ['crack', 'zoom'] },
  jackpot: { n: 'Jackpot', d: 'Frenzy turns all food gold', c: '#d99a00', i: I.gold, of: ['gold', 'party'] },
};
export const PERM = {
  start: { n: 'Head start', d: 'Begin each run a little bigger', cost: [40, 90, 180, 320, 500] },
  slow: { n: 'Slow hunger', d: 'Your hunger bar drains slower', cost: [40, 90, 180, 320, 500] },
  fast: { n: 'Quick feet', d: 'Move a little faster', cost: [60, 120, 220, 380, 600] },
  luck: { n: 'Golden touch', d: 'Golden food turns up more often', cost: [60, 120, 220, 380, 600] },
  pack: { n: 'Packed lunch', d: 'Start each run with a random power', cost: [250, 700] },
};
export const SKINS = [
  { id: 'void', n: 'Void', cost: 0, rim: '#ffffff', a: '#4a2a8f', eyes: 2 },
  { id: 'frog', n: 'Frog', cost: 60, rim: '#7be04f', a: '#1f7a3a', eyes: 2, acc: 'frog' },
  { id: 'cat', n: 'Cat', cost: 100, rim: '#ff9a3f', a: '#a03c1a', eyes: 2, acc: 'cat' },
  { id: 'cyclops', n: 'Cyclops', cost: 140, rim: '#4fd6e8', a: '#14608f', eyes: 1 },
  { id: 'bunny', n: 'Bunny', cost: 180, rim: '#ffd1e3', a: '#c43c7a', eyes: 2, acc: 'bunny' },
  { id: 'devil', n: 'Imp', cost: 240, rim: '#ff3b4e', a: '#7a0a22', eyes: 2, acc: 'horns' },
  { id: 'spider', n: 'Spider', cost: 300, rim: '#8a6cff', a: '#2c1a70', eyes: 4 },
  { id: 'king', n: 'King', cost: 400, rim: '#ffd23f', a: '#8f3f0a', eyes: 2, acc: 'crown' },
  { id: 'alien', n: 'Alien', cost: 550, rim: '#a8ff5c', a: '#0a6a5c', eyes: 3, acc: 'antenna' },
  { id: 'unicorn', n: 'Unicorn', cost: 800, rim: '#ffb3f0', a: '#6a3cff', eyes: 2, acc: 'unicorn' },
];
export function newMission(save, TYPES, WORLDS) {
  const lv = Math.min(6, save.done / 5 | 0), top = Math.min(6, save.maxWorld), pick = a => a[Math.random() * a.length | 0];
  const w = Math.random() * (top + 1) | 0, T = pick(TYPES.filter(t => t.w === w && t.size < 4)), n = Math.round((T.size < .5 ? 40 : T.size < 1.3 ? 15 : 5) * (1 + lv * .25));
  const all = [
    { k: 'eat', id: T.id, n, t: `Eat ${n} ${T.plural}`, r: 15 },
    { k: 'chain', n: 40 + lv * 25, t: `Reach a ${40 + lv * 25} chain`, r: 20, max: 1 },
    { k: 'frenzy', n: 4 + lv, t: `Go into a frenzy ${4 + lv} times`, r: 15 },
    { k: 'gold', n: 5 + lv * 2, t: `Eat ${5 + lv * 2} golden things`, r: 20 },
    { k: 'all', n: 400 + lv * 200, t: `Eat ${400 + lv * 200} things`, r: 15 },
    { k: 'huge', n: 12 + lv * 4, t: `Eat ${12 + lv * 4} things as big as you`, r: 20 },
  ];
  if (top < 6) all.push({ k: 'world', n: top + 1, t: `Eat ${WORLDS[top].eat}`, r: 40 + top * 15, max: 1 });
  if (top > 0) all.push({ k: 'rival', n: 2 + (lv >> 1), t: `Swallow ${2 + (lv >> 1)} rival voids`, r: 30 });
  const have = save.missions.map(m => m.k), free = all.filter(m => !have.includes(m.k)), m = pick(free);
  return { ...m, p: 0 };
}
