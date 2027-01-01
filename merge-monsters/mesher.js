// Makes the finest monster shapes in the background, so the game never stops for them (see juicy.js)
import { KINDS } from './monsters.js';
import { fineMesh } from './juicy.js';
onmessage = e => { const m = fineMesh(KINDS[e.data], 96); postMessage({ i: e.data, m }, [m.P.buffer, m.N.buffer, m.D.buffer, m.I.buffer]); };
