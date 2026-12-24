// node tools/check.js : every order can be reached from the aortic valve, and every case points at a real artery.
global.window = global; for (const f of ['arteries', 'cases', 'tree']) require(`../${f}.js`);
const { T, reach } = TREE, all = reach(T.get('aorta')), organs = new Set(ORGANS.map((o) => o.id)), bad = [];
for (const v of T.values()) { if (!all.has(v.id)) bad.push(`${v.id} cannot be reached`); for (const o of v.organs || []) if (!organs.has(o)) bad.push(`${v.id}: no organ ${o}`); v.stops.forEach((s, i) => { if (i && s.s <= v.stops[i - 1].s) bad.push(`${v.id}: stops out of order`); }); }
for (const o of organs) if (![...T.values()].some((v) => v.organs?.includes(o))) bad.push(`nothing feeds ${o}`);
for (const c of CASES) for (const g of c.goal) if (!T.has(g)) bad.push(`case "${c.text}": no artery ${g}`);
console.log(bad.length ? bad.join('\n') : `ok: ${T.size} arteries, ${organs.size} organs, ${CASES.length} cases`); process.exit(bad.length ? 1 : 0);
