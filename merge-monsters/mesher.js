// Makes the finest monster shapes in the background, so the game never stops for them (see juicy.js)
import { KINDS } from './monsters.js';
import { fineMesh } from './juicy.js';
const all = m => [m.P.buffer, m.N.buffer, m.D.buffer, m.I.buffer];
onmessage = e => { if (e.data === 'all') { KINDS.forEach((k, i) => { const lo = fineMesh(k, 60), tiny = fineMesh(k, 36); postMessage({ i, lo, tiny }, [...all(lo), ...all(tiny)]); }); return; } // the two everyday sizes, while the studio's sign comes up
  const m = fineMesh(KINDS[e.data], 96); postMessage({ i: e.data, m }, all(m)); };
