import { CHAPTERS, LEVELS, MEADOW } from './levels.js';
import { parse, tickLoop, tickAll, runLoop, isOpen, target } from './engine.js';
import { SOLUTIONS } from './solutions.js';
import * as D from './draw.js';
import * as A from './sound.js';
import * as W from './story.js';

const $ = i => document.getElementById(i), KEY = 'everyone-i-was', wait = ms => new Promise(r => setTimeout(r, ms));
let save = { at: 0, max: 0, used: {}, recs: {}, toll: [], mute: false, end: [] };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };

let lv = 0, L, g, mode = 'off', recs = [], me = 0, script = '', st, path = [], hist = [], allRec = '', selves = [], busy = true, queue = [], run = 0, hintN = 0, demo = false, moved = 0;
const toll = i => W.TOLLS[i].opts.find(o => o.id === save.toll[i]) || W.TOLLS[i].opts[0];
const whoName = w => w === 'v' ? 'The voice on the line' : w === 'w' ? 'You, outside' : w === null ? '' : toll(w).tag;

// ---- captions: they never stop you from playing
let lines = [], capT = 0, capDone = null, typing = 0;
function say(list, wipe = true) { if (wipe) { lines = []; capDone?.(); capDone = null; } lines.push(...list); return new Promise(r => { if (!list.length) return r(); const old = capDone; capDone = () => { old?.(); r(); }; if (wipe || $('cap').hidden) nextLine(); }); }
function nextLine() {
  clearTimeout(capT); clearInterval(typing); const l = lines.shift(), c = $('cap');
  if (!l) { c.hidden = true; const f = capDone; capDone = null; f?.(); return; }
  c.hidden = false; c.className = l[0] === null ? 'n' : ''; c.children[0].textContent = whoName(l[0]); const s = c.children[1], a = document.createElement('span'), b = document.createElement('span'); b.className = 'u'; s.replaceChildren(a, b); let n = 0; b.textContent = l[1];
  typing = setInterval(() => { n += 2; a.textContent = l[1].slice(0, n); b.textContent = l[1].slice(n); if (n % 6 === 0) A.say(l[0]); if (n >= l[1].length) clearInterval(typing); }, 34);
  capT = setTimeout(nextLine, 1500 + l[1].length * 68);
}
$('cap').onclick = nextLine;
const hush = () => { lines = []; nextLine(); };
let toastT; const toast = t => { const e = $('toast'); e.textContent = t; e.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => e.className = '', 2300); };

// ---- overlays
function over(cls, html) { const o = $('over'); o.className = cls ? 'on ' + cls : ''; o.innerHTML = cls ? `<div>${html}</div>` : ''; o.scrollTop = 0; }
const pick = (cls, head, opts) => new Promise(r => { over(cls, head + opts.map((o, i) => `<button class="pick ${o.c || ''}" id="pick${i}">${o.t}</button>`).join('')); opts.forEach((o, i) => $('pick' + i).onclick = () => { A.wake(); A.tick(); over(); r(i); }); });
async function cards(cls, list, ms = 0) { for (const t of list) await pick(cls, `<h2>${t}</h2>`, [{ t: 'Go on', c: 'dim' }]); }

// ---- starting a room
const color = i => D.COATS[i === me ? 3 : [2, 1, 0][i]]; // you wear violet; you only get a colour of your own once you are left behind
function load(i, o = {}) {
  const id = ++run; lv = i; L = LEVELS[i]; save.at = i; save.max = Math.max(save.max, i); keep(); over(); hush(); hintN = 0; demo = false; queue = []; D.setRing(false); moved = 0;
  if (L.stay) return stay(id);
  g = parse(L); const ch = CHAPTERS[L.ch]; D.build(g, L.out ? 'dawn' : ch.pal, { seed: i, dawn: L.out }); A.music(L.out ? 5 : L.ch);
  mode = L.n ? 'loop' : 'all'; ui(L.name, L.out ? 'Morning' : ch.name); busy = false;
  if (mode === 'loop') { recs = ['']; me = 0; script = ''; hist = []; crowd(); }
  else { allRec = ''; st = { pos: g.starts.slice(), broken: new Set(), bump: [] }; selves = L.who.map((w, k) => { const a = D.addSelf(coat(w)); D.place(a, g.starts[k], L.mirror?.[k] ? Math.PI : L.out ? 0 : 0); return a; }); D.spread(true); world(true); rows(); }
  if (L.call) D.setRing(true);
  const R = W.ROOMS[i], t = [...(R.open || [])]; if (L.who && R.line) { const k = L.who[(i - 15) % 3]; const s = W.SELF[toll(k).id][i]; if (s) t.push([k, s]); }
  if (L.out) t.splice(0, 9, ...W.OUTSIDE); if (t.length) setTimeout(() => id === run && say(t), 500);
  if (!i) setTimeout(() => id === run && toast(matchMedia('(pointer:coarse)').matches ? 'Swipe to walk' : 'Arrow keys or swipe to walk'), 900);
}
const coat = w => ({ color: D.COATS[w], size: w === 0 ? .8 : w === 1 ? .93 : 1 });
function ui(a, b) { $('top').hidden = $('bar').hidden = false; $('name').children[0].textContent = a; $('name').children[1].textContent = b; const loop = mode === 'loop'; $('rows').hidden = !loop; $('bell').hidden = $('wait').hidden = !loop; $('bell').classList.remove('go'); pads(); }
function pads() { requestAnimationFrame(() => D.setPads(128, ($('bar').hidden ? 40 : $('bar').offsetHeight + 14))); }
function crowd() { // one little person per self, with you on top
  D.clearSelves(); selves = recs.map((_, i) => { const a = D.addSelf({ color: color(i), ghost: i !== me }); D.place(a, g.start, i === me ? 0 : Math.PI); return a; }); sim(); show(true); rows();
}
function sim() { path = runLoop(g, recs, me); st = path.at(-1); }
function show(quiet) { selves.forEach((a, i) => D.place(a, st.pos[i])); D.spread(mode === 'all'); world(quiet); }
function world(quiet) { const c = D.setWorld(k => isOpen(g, k, st.pos), i => st.pos.includes(i), st.broken); if (quiet) return; if (c.press) A.plate(); if (c.open) A.door(true); else if (c.shut) A.door(false); if (c.crack) { A.crack(); D.rumble(.5); } }

// ---- the strip: when each self stands on what
function rows() {
  if (mode !== 'loop') return; const q = $('rows'); q.replaceChildren(); const now = recs[me].length, len = Math.max(18, now + 2, ...recs.map(r => r.length + 1), (recs[me] + script).length + 1);
  for (let i = 0; i < L.n; i++) {
    const b = document.createElement('button'), r = recs[i]; b.className = 'row' + (i === me ? ' me' : '') + (r === undefined ? ' none' : ''); b.id = 'self' + i; b.innerHTML = `<em style="background:${r === undefined ? 'none' : color(i)}"></em><small>${r === undefined ? 'Not yet' : i === me ? 'You, now' : ['First you', 'Second you', 'Third you'][i]}</small><canvas></canvas>`; q.append(b);
    if (r === undefined) continue; b.onclick = () => i !== me && become(i); if (i !== me) b.setAttribute('aria-label', 'Go back and be ' + ['the first', 'the second', 'the third'][i] + ' you again');
    const c = b.querySelector('canvas'), w = c.clientWidth || 200, x = c.getContext('2d'), s = Math.min(devicePixelRatio || 1, 2); c.width = w * s; c.height = 18 * s; x.scale(s, s); const u = w / len, dark = i === me; x.fillStyle = dark ? '#3b1a3322' : '#ffffff30'; x.fillRect(0, 8, w, 2);
    path.forEach((p, t) => { if (t > now) return; const k = g.cell[p.pos[i]]; if (k.k === 'plate') { x.fillStyle = D.SIGN[k.c]; x.fillRect(t * u, 3, u + .5, 12); } else if (t && r[t - 1] && r[t - 1] !== 'W') { x.fillStyle = dark ? '#3b1a33' : '#ffffffc0'; x.fillRect(t * u, p.bump[i] ? 4 : 7, Math.max(1.5, u - 1.5), p.bump[i] ? 2 : 4); } });
    x.fillStyle = dark ? '#3b1a3340' : '#ffffff55'; for (let t = now + 1; t <= (i === me ? now + script.length : r.length); t++) x.fillRect(t * u + u * .2, 8, u * .5, 2); x.fillStyle = D.SIGN.e; x.fillRect((now + .5) * u - 1, 0, 2.5, 18);
  }
  $('bell').classList.toggle('off', recs.length >= L.n); const f = script.length > 0; $('wait').classList.toggle('f', f); $('wait').children[1].textContent = f ? 'Retrace' : 'Wait'; $('wait').firstElementChild.innerHTML = f ? '<ellipse cx="8.5" cy="8" rx="2.6" ry="4"/><path d="M7 15h3v1.500a1.500 1.500 0 0 1-3 0z"/><ellipse cx="16" cy="12" rx="2.6" ry="4"/><path d="M14.500 19h3v.8a1.500 1.500 0 0 1-3 0z"/>' : '<path d="M7 4h10M7 20h10M8 4c0 5 8 6 8 8s-8 3-8 8M16 4c0 5-8 6-8 8s8 3 8 8"/>';
}
const snap = () => hist.push({ recs: recs.slice(), me, script });

// ---- moving
function act(d) { if (busy) { if (queue.length < 2) queue.push(d); return; } mode === 'loop' ? actLoop(d) : mode === 'all' ? actAll(d) : 0; }
function settle(ms) { busy = true; const id = run; setTimeout(() => { if (id !== run) return; busy = false; if (queue.length) act(queue.shift()); }, ms); }
function actLoop(d, follow) {
  if (d === 'W' && script && !follow) { d = script[0]; follow = true; }
  const p = st.pos[me]; if (d !== 'W' && !follow) { // walking into a wall costs nothing; knocking on a door is a real thing you did
    const t = target(g, p, d, st.pos, st.broken); if (t < 0) { const i = p + { U: -g.w, D: g.w, L: -1, R: 1 }[d], x = p % g.w; const c = (d === 'L' && !x) || (d === 'R' && x === g.w - 1) ? null : g.cell[i]; if (!c || !['door', 'exit'].includes(c.k)) { D.bump(selves[me], d); A.nope(); return settle(120); } }
  }
  if (recs[me].length > 160) return toast('This self is tired. Ring the bell or undo.');
  if (!demo) snap(); script = follow ? script.slice(1) : ''; recs[me] += d; const n = recs[me].length - 1, old = st; st = tickLoop(g, st, recs.map(r => r[n]), me); path.push(st); moved++;
  selves.forEach((a, i) => { const v = recs[i][n]; if (st.won && i === me) return D.leave(a); if (st.pos[i] !== old.pos[i]) { D.move(a, st.pos[i]); A.step(i, st.pos[i] % g.w, st.pos[i] / g.w | 0, i === me); } else if (st.bump[i]) { D.bump(a, st.bump[i]); if (g.cell[st.pos[i]]) A.knock(i === me); } });
  D.spread(); world(); if (d === 'W') A.tick(); rows();
  if (lv === 1 && recs.length === 1 && g.cell[st.pos[0]].k === 'plate') $('bell').classList.add('go');
  if (st.won) return won(); settle(demo ? 190 : 125);
}
function rewindTo(fn) {
  busy = true; queue = []; const id = run, ps = path.map(s => s.pos), dur = Math.min(1.1, .28 + ps.length * .028); A.bell(); A.rewind(dur); D.rewind(ps, dur, () => { if (id !== run) return; fn(); busy = false; });
}
function ring() {
  if (busy || mode !== 'loop') return; if (recs.length >= L.n) { A.nope(); toast(L.n === 1 ? 'You only need one of you here.' : lv >= 5 ? 'No more of you will fit. Tap an old self to be them again.' : 'No more of you will fit in this room.'); return; }
  if (!recs[me].length) return toast('Do something first. That’s what your old self will repeat.');
  snap(); const first = lv === 1 && recs.length === 1; $('bell').classList.remove('go'); rewindTo(() => { recs[me] += script; script = ''; recs.push(''); me = recs.length - 1; crowd(); D.pop(selves[me]); if (first) say(W.ROOMS[1].bell); if (lv === 5) $('self0').classList.add('tap'); });
}
function become(i) {
  if (busy || mode !== 'loop') return; if (lv < 5) return toast('That one’s you, from before. Leave them to it.');
  snap(); rewindTo(() => { recs[me] += script; me = i; script = recs[i]; recs[i] = ''; crowd(); });
}
function undo() {
  if (busy) return; if (mode === 'all') { if (!allRec) return; allRec = allRec.slice(0, -1); st = { pos: g.starts.slice(), broken: new Set(), bump: [] }; for (const c of allRec) st = tickAll(g, st, c); A.undo(); return show(true); }
  if (mode !== 'loop' || !hist.length) return; const h = hist.pop(), same = h.me === me && h.recs.length === recs.length; ({ recs, me, script } = h); recs = recs.slice(); A.undo(); if (same) { sim(); show(true); rows(); } else { crowd(); }
}
function restart() { if (busy || !['loop', 'all'].includes(mode)) return; A.undo(); if (mode === 'all') { allRec = ''; st = { pos: g.starts.slice(), broken: new Set(), bump: [] }; return show(true); } if (!moved && recs.length === 1) return; snap(); recs = ['']; me = 0; script = ''; crowd(); }
function actAll(d) {
  if (d === 'W') return; const old = st, s = tickAll(g, st, d), any = s.pos.some((p, i) => p !== old.pos[i]); selves.forEach((a, i) => { const f = g.mirror[i] ? { L: 'R', R: 'L', U: 'U', D: 'D' }[d] : d; if (s.pos[i] !== old.pos[i]) { D.move(a, s.pos[i]); A.step(L.who[i], s.pos[i] % g.w, s.pos[i] / g.w | 0, true); } else D.bump(a, f); });
  if (!any) { A.nope(); return settle(120); } st = s; allRec += d; world(); moved++;
  if (L.out) { const c = g.cell[st.pos[0]].k; if (c === 'plate') return hold(); if (c === 'dawn') return walkOn(); return settle(170); }
  if (L.call && st.pos.includes(g.phone)) return call(); if (st.won) return won(); settle(125);
}

// ---- after a room
async function won() {
  const id = run; busy = true; mode = 'off'; A.win(); hush();
  if (L.n) { if (!demo || !save.recs[lv]) { save.used[lv] ??= L.n; save.recs[lv] = { recs: recs.map((r, i) => i === me ? r : r), me }; } } else D.rumble(.4);
  save.max = Math.max(save.max, lv + 1); keep(); await wait(L.n ? 650 : 900); if (id !== run) return;
  const w = W.ROOMS[lv].win; if (w) { await say(w); if (id !== run) return; }
  if (L.toll !== undefined) { const t = W.TOLLS[L.toll], k = await pick('soft', `<h2>${t.ask}</h2><p>${t.sub}</p>`, t.opts.map(o => ({ t: o.name }))); save.toll[L.toll] = t.opts[k].id; keep(); await say([['v', W.TOLL_REPLY[t.opts[k].id]]]); if (id !== run) return; }
  if (L.front) return fakeEnd(id); load(lv + 1);
}
const leftBehind = () => Object.entries(save.used).reduce((n, [i, u]) => n + Math.max(0, u - 1), 0);
async function fakeEnd(id) {
  $('top').hidden = $('bar').hidden = true; A.big(); await wait(500); await cards('dark', W.FAKE_END);
  await pick('dark', `<h2>Everyone I Was</h2><p>The end.</p><p>Doors opened: 14<br>Times you were left standing on a plate: ${leftBehind()}<br>Times you looked back: 0</p>`, [{ t: 'Put down the phone', c: 'hot' }]); load(14);
}
async function stay(id) { // your own answer to the front door plays again. This time you are not the one who leaves.
  L = LEVELS[14]; const F = LEVELS[13], S = save.recs[13] || { recs: SOLUTIONS[13], me: 2 }; g = parse(F); mode = 'off'; busy = true; recs = S.recs.slice(); me = S.me; D.build(g, 'lilac', { seed: 13 }); A.music(2, true); $('bar').hidden = true; $('top').hidden = false; $('name').children[0].textContent = 'The front door'; $('name').children[1].textContent = 'Thin floors'; D.setPads(128, 60);
  D.clearSelves(); const all = runLoop(g, recs, me); if (!all.at(-1).won) { recs = SOLUTIONS[13]; me = 2; } const P = runLoop(g, recs, me); let kept = [0, 1, 2].filter(i => i !== me); const last = P.at(-1); const lead = kept.find(i => g.cell[last.pos[i]]?.c === 'e') ?? kept[0];
  selves = recs.map((_, i) => { const a = D.addSelf({ color: i === lead ? D.COATS[2] : i === me ? D.COATS[3] : D.COATS[1]}); D.place(a, g.start, Math.PI); return a; }); st = P[0]; show(true); await wait(900);
  for (let t = 1; t < P.length; t++) { if (id !== run) return; const o = st; st = P[t]; selves.forEach((a, i) => { if (st.won && i === me) return D.leave(a); if (st.pos[i] !== o.pos[i]) { D.move(a, st.pos[i], .2); A.step(i, st.pos[i] % g.w, st.pos[i] / g.w | 0, i === lead); } else if (st.bump[i]) D.bump(a, st.bump[i]); }); D.spread(); world(); await wait(270); }
  await wait(1100); if (id !== run) return; await say(W.ROOMS[14].stay); if (id !== run) return; toast('You can move'); const gone = selves[me]; g.mirror = []; let pos = kept.map(i => last.pos[i]); if (pos[0] === pos[1]) pos[1] = -1;
  const crew = kept.map(i => selves[i]); selves = crew; let li = kept.indexOf(lead), n = 0, shut = false; st = { pos: kept.map(i => last.pos[i]), broken: last.broken, bump: [] };
  mode = 'stay'; busy = false; queue = []; stayMove = async d => {
    if (busy || d === 'W') return; busy = true; const t = target(g, st.pos[li], d, st.pos, st.broken); if (t >= 0 && t !== g.exit) { st.pos[li] = t; D.move(crew[li], t); A.step(2, t % g.w, t / g.w | 0, true); } else if (t === g.exit) { D.bump(crew[li], d); } else { D.bump(crew[li], d); A.knock(true); } world(); n++;
    if (!shut && !isOpen(g, 'e', st.pos)) { shut = true; n = 0; D.rumble(1); say(W.ROOMS[14].after); } await wait(140); if (id !== run) return; if (shut ? n >= 6 : n >= 14) { mode = 'off'; await say([[null, 'Then the floor gets tired of you.']]); if (id !== run) return; D.rumble(1); A.fall(); D.fallAway(() => id === run && load(15)); return; } busy = false;
  };
}
let stayMove = null;

async function call() {
  const id = run; busy = true; mode = 'off'; D.setRing(false); A.ring(); hush(); $('bar').hidden = true; await wait(900); A.ring(); await say(W.CALL.start); if (id !== run) return; const used = new Set();
  for (;;) { const o = W.CALL.opts.map((x, i) => ({ ...x, i })).filter(x => !used.has(x.i)), k = o[await pick('soft', `<h2>${W.CALL.ask}</h2>`, o)]; used.add(k.i); await say(k.r); if (id !== run) return; if (k.ok) break; }
  await say(W.SELF[toll(2).id].end ? [[2, W.SELF[toll(2).id].end], [1, W.SELF[toll(1).id].end], [0, W.SELF[toll(0).id].end]] : []); if (id !== run) return; load(22);
}
async function walkOn() {
  const id = run; mode = 'off'; busy = true; hush(); await wait(500); A.music(5, true); if (!save.end.includes('walk')) save.end.push('walk'); keep(); await cards('dark', W.WALK_ON); if (id !== run) return; await pick('dark', '<h2>The phone is ringing.</h2>', [{ t: 'Go back to the door', c: 'hot' }]); load(22);
}
async function hold() {
  const id = run; mode = 'off'; busy = true; hush(); $('bar').hidden = true; A.plate(); D.rumble(1); await wait(900); await say(W.HOLD); if (id !== run) return; meadow(id);
}
async function meadow(id) { // everyone you left behind, added up over the rooms you finished
  const total = Math.max(3, leftBehind()); g = parse({ map: MEADOW }); D.build(g, 'dawn', { seed: 5, dawn: 1 }); D.setPads(24, Math.max(250, innerHeight * .36)); A.music(5); $('top').hidden = true; const keeper = D.addSelf(coat(3)); D.place(keeper, 1 * 7 + 4, -.6); st = { pos: [11], broken: new Set() }; world(true);
  const seats = []; for (let y = 7; y > 1; y--) for (const x of [3, 2, 4, 1, 5, 0, 6]) if (!(x === 3 && y < 4)) seats.push([x, y]); const n = Math.min(total, seats.length); over('clear', '<p class="count" id="cnt">0</p><p>of you, walking out</p>');
  let done = 0; const walk = async (k, w) => { const [sx, sy] = seats[k], a = D.addSelf(w < 3 ? coat(w) : { color: ['#f2b437', '#1c9d93', '#ea5a41', '#6f7fd0', '#e58aa8', '#74a94e'][k * 5 % 6], size: .78 + (k * 37 % 10) / 45 }); D.place(a, 3, 0); D.move(a, 10, .22); A.step(k % 3, 3, 1, true); const c = $('cnt'); if (c) c.textContent = ++done === n ? total : done; let x = 3, y = 1; while (y < sy || x !== sx) { await wait(230); if (id !== run) return; if (y < sy) y++; else x += Math.sign(sx - x); D.move(a, y * 7 + x, .22); if (k < 8) A.step(k % 3, x, y, false); } await wait(300); a.tr = (k * 1.7 % 1.2) - .6; };
  const ps = []; for (let k = 0; k < n; k++) { ps.push(walk(k, k)); await wait(k < 3 ? 900 : 430); if (id !== run) return; } await Promise.all(ps); A.big(); await wait(1800); if (id !== run) return; if (!save.end.includes('all')) save.end.push('all'); keep();
  const o = [0, 1, 2].map(k => `${toll(k).name} ${W.SELF[toll(k).id].out}.`); await pick('clear', `<p>${o.join('<br>')}</p>`, [{ t: 'Go on', c: 'dim' }]); for (const c of W.CLOSING) await pick('clear', `<h2>${c}</h2>`, [{ t: 'Go on', c: 'dim' }]);
  const r = await pick('clear', `<h2>Everyone I Was</h2><p>${total} left behind. ${total} out.</p>`, [{ t: 'Stay here a while', c: 'dim' }, { t: 'Choose a room', c: 'hot' }]); if (r) menu(); else { over(); $('top').hidden = false; $('name').children[0].textContent = 'Everyone'; $('name').children[1].textContent = 'Outside'; }
}

// ---- hints, menu, input
$('hint').onclick = async () => {
  if (mode !== 'loop' && mode !== 'all') return; const h = W.ROOMS[lv].hints, sol = SOLUTIONS[lv], full = hintN >= h.length, o = []; if (hintN < h.length) hintN++; const canShow = sol && !L.out && hintN >= h.length;
  const k = await pick('dark', `<h2>${full ? 'Still stuck?' : hintN === 1 ? 'A nudge' : 'A bigger nudge'}</h2><p>${h[hintN - 1]}</p>`, [{ t: 'Back to the room', c: 'hot' }, ...(canShow ? [{ t: 'Show me the whole answer', c: 'dim' }] : hintN < h.length ? [{ t: 'Tell me more', c: 'dim' }] : [])]); if (k === 1) canShow ? showMe() : $('hint').onclick();
};
async function showMe() {
  const id = run; hush(); queue = []; demo = true; if (mode === 'loop') { recs = SOLUTIONS[lv].slice(); me = recs.length - 1; script = recs[me]; recs[me] = ''; hist = []; crowd(); await wait(500); while (id === run && script && mode === 'loop') { if (!busy) actLoop('W'); await wait(60); } }
  else { allRec = ''; st = { pos: g.starts.slice(), broken: new Set(), bump: [] }; show(true); const s = SOLUTIONS[lv]; await wait(500); for (const d of s) { while (busy && id === run && mode === 'all') await wait(40); if (id !== run || mode !== 'all') return; actAll(d); await wait(210); } }
}
async function menu() {
  const show = CHAPTERS.map((c, k) => k <= LEVELS[Math.min(save.max, 22)].ch ? `<section><b>${c.name}</b><div class="wins">${LEVELS.map((l, i) => l.ch !== k ? '' : `<button data-i="${i}" id="room${i}" class="${i < save.max ? 'on' : ''} ${i === lv ? 'now' : ''}" ${i > save.max ? 'disabled' : ''} aria-label="${i > save.max ? 'Locked room' : l.name}">${LEVELS.slice(0, i + 1).filter(q => q.ch === k).length}</button>`).join('')}</div></section>` : '').reverse().join('');
  over('dark', `<h2>The house</h2><div class="house">${show}</div><button class="pick hot" id="mback">Back</button><button class="pick dim" id="msnd">${save.mute ? 'Turn sound on' : 'Turn sound off'}</button><button class="pick dim" id="mnew">Start a new game</button>`);
  $('mback').onclick = () => { over(); if (mode === 'off' && $('bar').hidden) load(save.at); }; $('msnd').onclick = () => { save.mute = !save.mute; keep(); A.wake(); A.mute(save.mute); $('msnd').textContent = save.mute ? 'Turn sound on' : 'Turn sound off'; };
  $('mnew').onclick = e => { if (e.target.dataset.sure) { save = { ...save, at: 0, max: 0, used: {}, recs: {}, toll: [], end: [] }; keep(); load(0); } else { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to erase this game'; } };
  document.querySelectorAll('.wins button').forEach(b => b.onclick = () => { A.wake(); load(+b.dataset.i); });
}
$('menu').onclick = () => { A.wake(); menu(); };
$('undo').onclick = undo; $('bell').onclick = ring; $('again').onclick = restart;
let holdT; const stopHold = () => { clearInterval(holdT); holdT = 0; }; $('wait').addEventListener('pointerdown', () => { A.wake(); act('W'); stopHold(); holdT = setInterval(() => { if (!busy) act('W'); }, 60); setTimeout(() => 0, 0); }); for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, stopHold);
const go = d => { A.wake(); if ($('over').className.startsWith('on')) return; if (mode === 'stay') return stayMove(d); if (demo) return; act(d); };
let p0 = null; $('c').addEventListener('pointerdown', e => { A.wake(); p0 = [e.clientX, e.clientY]; $('c').setPointerCapture?.(e.pointerId); });
$('c').addEventListener('pointermove', e => { if (!p0) return; const x = e.clientX - p0[0], y = e.clientY - p0[1], m = Math.max(Math.abs(x), Math.abs(y)); if (m < 30) return; p0 = [e.clientX, e.clientY]; if (busy && queue.length) return; go(Math.abs(x) > Math.abs(y) ? x > 0 ? 'R' : 'L' : y > 0 ? 'D' : 'U'); });
for (const e of ['pointerup', 'pointercancel']) $('c').addEventListener(e, () => p0 = null);
const KEYS = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', w: 'U', s: 'D', a: 'L', d: 'R', ' ': 'W' };
addEventListener('keydown', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (e.ctrlKey || e.metaKey) return; if ($('over').className.startsWith('on') || !$('title').hidden) return; if (KEYS[k]) { e.preventDefault(); go(KEYS[k]); } else if (demo) return; else if (k === 'z' || k === 'u') undo(); else if (k === 'b' || k === 'Enter' && e.target === document.body) ring(); else if (k === 'r') restart(); else if (k === 'h') $('hint').onclick(); else if ('123'.includes(k)) { if (mode === 'loop' && recs[+k - 1] !== undefined && +k - 1 !== me) become(+k - 1); } });
addEventListener('resize', () => { pads(); if (mode === 'loop') rows(); });

// ---- title
D.init($('c')); g = parse({ map: ['   E   ', '.......', '..#.#..', '...S...', '.......'] }); D.build(g, 'rose', { seed: 3 }); D.setPads(20, innerHeight * .47); st = { pos: [], broken: new Set() };
selves = [[24, 3, 0], [22, 1, 1], [26, 0, 1], [30, 2, 1], [32, 2, 1]].map(([c, w, gh]) => { const a = D.addSelf({ color: D.COATS[w], ghost: gh }); D.place(a, c, Math.PI + (gh ? (c - 27) * .12 : 0)); return a; }); D.setWorld(() => true, () => false, new Set());
if (save.max) { $('play').textContent = 'Keep going'; } A.mute(save.mute);
$('play').onclick = () => { A.wake(); A.ring(); $('title').hidden = true; load(Math.min(save.at, 22)); };
export const T = { get s() { return { lv, mode, recs, me, script, busy, pos: st?.pos, demo, bar: $('bar').hidden }; }, load, setRecs(r) { recs = [...r.slice(0, -1), '']; me = r.length - 1; script = ''; crowd(); }, save: () => save, info: D.info };
if (location.hash === '#test') window.T = T;
