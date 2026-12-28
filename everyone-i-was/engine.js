// Pure game rules. No drawing here, so the solver and the tests share it.
// Two kinds of room:
//  loop:     one self at a time. Ring the bell and time restarts with your old self replaying its moves.
//  together: several selves on the floor at once, all moved by the same input.
export const DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0], W: [0, 0] };
const MIRROR = { L: 'R', R: 'L', U: 'U', D: 'D', W: 'W' };
const ARROW = { '^': 'U', v: 'D', '<': 'L', '>': 'R' };
const OPP = { U: 'D', D: 'U', L: 'R', R: 'L' };

export function parse(level) {
  const rows = level.map, h = rows.length, w = Math.max(...rows.map(r => r.length));
  const cell = [], plates = [], starts = [], marks = [];
  let start = -1, exit = -1, phone = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = rows[y][x] || ' ', i = y * w + x;
    let t = { k: 'floor' };
    if (c === ' ') t = { k: 'void' };
    else if (c === '#') t = { k: 'wall' };
    else if (c === 'S') start = i;
    else if (c === 'E') { t = { k: 'exit', c: 'e' }; exit = i; }
    else if ('ABC'.includes(c)) t = { k: 'door', c: c.toLowerCase() };
    else if ('abce'.includes(c)) { t = { k: 'plate', c, p: plates.length }; plates.push({ i, c }); }
    else if (c === '~') t = { k: 'crumble' };
    else if (ARROW[c]) t = { k: 'arrow', d: ARROW[c] };
    else if ('123'.includes(c)) starts[+c - 1] = i;
    else if (c === 'o') { t = { k: 'mark' }; marks.push(i); }
    else if (c === 'T') { t = { k: 'phone' }; phone = i; }
    else if (c === 'G') t = { k: 'dawn' };
    else if (c === 'X') t = { k: 'gate' };
    cell.push(t);
  }
  return { w, h, cell, plates, start, exit, phone, starts, marks, mirror: level.mirror || [] };
}

export const held = (g, pos) => g.plates.map(p => pos.includes(p.i));
export function isOpen(g, c, pos) { // a door needs every plate of its colour held
  for (const p of g.plates) if (p.c === c && !pos.includes(p.i)) return false;
  return true;
}
// Can someone at `from` step in direction d? Returns the target cell, or -1.
export function target(g, from, d, pos, broken) {
  if (d === 'W') return -1;
  const [dx, dy] = DIRS[d], x = from % g.w + dx, y = (from / g.w | 0) + dy;
  if (x < 0 || y < 0 || x >= g.w || y >= g.h) return -1;
  const i = y * g.w + x, t = g.cell[i], f = g.cell[from];
  if (t.k === 'void' || t.k === 'wall' || t.k === 'gate') return -1;
  if (t.k === 'arrow' && d === OPP[t.d]) return -1;
  if (f.k === 'arrow' && d === OPP[f.d]) return -1;
  if (t.k === 'crumble' && broken.has(i)) return -1;
  if ((t.k === 'door' || t.k === 'exit') && !isOpen(g, t.c, pos)) return -1;
  return i;
}
function crack(g, before, after, broken) {
  const out = new Set(broken);
  for (const p of before) if (g.cell[p].k === 'crumble' && !after.includes(p)) out.add(p);
  return out;
}
// One tick of a loop room. acts[i] is what self i does; self `me` is the one you are being.
export function tickLoop(g, st, acts, me) {
  const pos = st.pos, next = pos.slice(), bump = [];
  let won = false;
  pos.forEach((p, i) => {
    const d = acts[i] || 'W', t = target(g, p, d, pos, st.broken);
    if (t >= 0 && t === g.exit) { if (i === me) { won = true; next[i] = t; } else bump[i] = d; }
    else if (t >= 0) next[i] = t;
    else if (d !== 'W') bump[i] = d;
  });
  return { pos: next, broken: crack(g, pos, next, st.broken), won, bump };
}
// Replay recordings from the start. Returns every state along the way.
export function runLoop(g, recs, me) {
  const n = recs.length, len = recs[me].length;
  let st = { pos: Array(n).fill(g.start), broken: new Set(), won: false, bump: [] };
  const out = [st];
  for (let t = 0; t < len && !st.won; t++) out.push(st = tickLoop(g, st, recs.map(r => r[t]), me));
  return out;
}
// One tick of a together room. Selves are solid to each other.
export function tickAll(g, st, d) {
  const pos = st.pos, n = pos.length, bump = [], want = [], dir = [];
  for (let i = 0; i < n; i++) {
    dir[i] = g.mirror[i] ? MIRROR[d] : d;
    want[i] = target(g, pos[i], dir[i], pos, st.broken);
  }
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < n; i++) {
      if (want[i] < 0) continue;
      for (let j = 0; j < n; j++) if (j !== i) {
        const wj = want[j] < 0 ? pos[j] : want[j];
        if (wj === want[i] || (want[j] === pos[i] && want[i] === pos[j])) {
          want[i] = -1; again = true; if (want[j] >= 0) want[j] = -1; break;
        }
      }
    }
  }
  const next = pos.map((p, i) => { if (want[i] < 0) { bump[i] = dir[i]; return p; } return want[i]; });
  const won = g.marks.length > 0 && next.every(p => g.cell[p].k === 'mark');
  return { pos: next, broken: crack(g, pos, next, st.broken), won, bump, dir };
}
