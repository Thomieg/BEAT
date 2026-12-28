// Everything you hear is made here. Each self plays its own instrument, so a room full of you is a little band.
let ctx, out, verb, pad = [], muted = false, chap = 0;
const SCALES = [[0, 2, 4, 7, 9], [0, 2, 5, 7, 9], [0, 4, 7, 9, 11], [0, 3, 5, 7, 10], [0, 3, 7, 8, 10], [0, 2, 4, 7, 9]];
const ROOT = [57, 55, 60, 50, 52, 60], CH = [[0, 7, 16], [0, 7, 14], [0, 7, 16], [0, 7, 15], [0, 7, 12], [0, 7, 16]];
const hz = m => 440 * 2 ** ((m - 69) / 12);
export function wake() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = muted ? 0 : .8; out.connect(ctx.destination);
    verb = ctx.createConvolver(); const n = ctx.sampleRate * 2.4 | 0, b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    verb.buffer = b; const w = ctx.createGain(); w.gain.value = .3; verb.connect(w); w.connect(out); music(chap);
  } catch { ctx = null; }
}
export function mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : .8, ctx.currentTime, .05); }
function tone(f, t, len, vol, type = 'sine', to) {
  if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + len);
  g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .008); g.gain.exponentialRampToValueAtTime(.0004, s + len);
  o.connect(g); g.connect(out); g.connect(verb); o.start(s); o.stop(s + len + .05);
}
function noise(t, len, vol, f0, f1, q = 1) {
  if (!ctx) return; const n = ctx.sampleRate * len | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), a = ctx.currentTime + t; s.buffer = b; f.type = 'bandpass'; f.Q.value = q;
  f.frequency.setValueAtTime(f0, a); f.frequency.exponentialRampToValueAtTime(f1, a + len); g.gain.setValueAtTime(vol, a); g.gain.exponentialRampToValueAtTime(.0005, a + len); s.connect(f); f.connect(g); g.connect(out); g.connect(verb); s.start(a);
}
export function music(c, quiet) {
  chap = c; if (!ctx) return; const now = ctx.currentTime;
  for (const p of pad) { p.g.gain.setTargetAtTime(0, now, .6); p.o.stop(now + 4); p.l.stop(now + 4); } pad = [];
  if (quiet) return;
  CH[c].forEach((n, i) => [-4, 4].forEach(det => {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(), l = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = hz(ROOT[c] - 12 + n); o.detune.value = det; f.type = 'lowpass'; f.frequency.value = 520; l.frequency.value = .05 + i * .023; lg.gain.value = .007; l.connect(lg); lg.connect(g.gain);
    g.gain.value = 0; g.gain.setTargetAtTime(.017, now + .3, 1.6); o.connect(f); f.connect(g); g.connect(out); g.connect(verb); o.start(); l.start(); pad.push({ o, g, l });
  }));
}
const note = k => { const s = SCALES[chap]; k = ((k % 15) + 15) % 15; return ROOT[chap] + 12 + s[k % 5] + 12 * (k / 5 | 0); };
export function step(self, x, y, me) { const k = (x + (7 - y)) + self * 2, v = me ? .11 : .05; tone(hz(note(k) - (self % 3 === 1 ? 12 : 0)), 0, me ? .5 : .7, v, ['triangle', 'sine', 'sine', 'triangle'][self % 4]); if (me) noise(0, .05, .05, 900, 300); }
export const knock = me => { for (const t of [0, .09]) { tone(190, t, .09, me ? .3 : .14, 'triangle', 110); noise(t, .04, me ? .1 : .05, 1200, 500); } };
export const door = open => { if (open) { tone(hz(note(5)), 0, .5, .08); tone(hz(note(7)), .07, .7, .08); } else tone(120, 0, .18, .16, 'triangle', 60); noise(0, .16, .06, open ? 400 : 900, open ? 1400 : 200); };
export const plate = () => { tone(hz(ROOT[chap]), 0, .2, .12, 'triangle'); };
export const tick = () => { tone(1500, 0, .03, .05, 'square'); };
export const nope = () => tone(150, 0, .12, .1, 'triangle', 110);
export const undo = () => tone(500, 0, .1, .07, 'sine', 330);
export const crack = () => { noise(0, .3, .25, 1800, 200, .7); tone(110, .03, .3, .15, 'triangle', 45); };
export const bell = () => { const f = hz(ROOT[chap] + 24); [[1, .22, 2.6], [2.01, .1, 1.8], [2.76, .08, 1.2], [5.4, .04, .5]].forEach(([m, v, l]) => tone(f * m, 0, l, v)); };
export const rewind = len => { noise(0, len, .16, 300, 3200, 2); tone(160, 0, len, .07, 'sawtooth', 900); };
export const win = () => [0, 2, 4, 5, 7, 9].forEach((k, i) => tone(hz(note(k)), i * .075, 1.3, .1, 'triangle'));
export const big = () => [0, 5, 7, 9, 10, 12, 14].forEach((k, i) => tone(hz(note(k)), i * .16, 3, .1, 'triangle'));
export const ring = () => { for (let i = 0; i < 12; i++) tone(i % 2 ? 1180 : 940, i * .05, .06, .07, 'triangle'); };
export const fall = () => { noise(0, 1.4, .3, 900, 80, .6); tone(300, 0, 1.4, .12, 'sine', 40); };
const VO = { v: 330, w: 270, 0: 470, 1: 300, 2: 250, null: 0 };
export const say = who => { const f = VO[who]; if (f) tone(f * (.92 + Math.random() * .2), 0, .055, .035, 'triangle'); };
