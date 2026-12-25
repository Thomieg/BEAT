// node tools/crossings.js: vessels of the same colour group that cross without joining (they would look like a junction).
global.window = global; const path = require('path'); require(path.join(__dirname, '../vessels.js')); require(path.join(__dirname, '../engine.js'));
const E = ENGINE.edges, side = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
for (let i = 0; i < E.length; i++) for (let j = 0; j < i; j++) { const e = E[i], f = E[j]; if (e.group !== f.group || [f.a, f.b].includes(e.a) || [f.a, f.b].includes(e.b)) continue; if (side(e.a, e.b, f.a) !== side(e.a, e.b, f.b) && side(f.a, f.b, e.a) !== side(f.a, f.b, e.b)) console.log(`${e.a.id}>${e.b.id} x ${f.a.id}>${f.b.id}`); }
