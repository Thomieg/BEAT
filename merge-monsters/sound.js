// Everything is synthesised: wet blorps for merges, soft thuds for landings, a slow music-box loop underneath.
let ac, out, mus, sfx, noise, on = true, next = 0, step = 0, lastHit = 0, hush = 1, off = 0;
const P = [0, 2, 4, 7, 9], hz = n => 261.63 * 2 ** (n / 12), deg = n => P[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
function osc(type, f0, f1, glide, len, vol, t, dest = sfx, att = .005) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + glide); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0006, t + len); o.connect(g); g.connect(dest); o.start(t); o.stop(t + len + .02); }
function nz(t, len, f0, f1, vol, type = 'lowpass', q = 1, dest = sfx) { const s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0006, t + len); s.connect(b); b.connect(g); g.connect(dest); s.start(t, Math.random() * .5); s.stop(t + len + .02); }
const bell = (n, v, t, d = mus) => { osc('sine', hz(n), hz(n), 0, 1.1, v, t, d); osc('sine', hz(n) * 4, hz(n) * 4, 0, .16, v * .22, t, d); };
const ready = () => ac && ac.state === 'running';
export const Sound = {
  get on() { return on; }, set(v) { on = v; clearTimeout(off); if (!ac) return; out.gain.setTargetAtTime(v ? .85 : 0, ac.currentTime, .03); if (v) this.unlock(); else off = setTimeout(() => ac.suspend(), 180); },
  // With the sound off nothing is ever opened, so music from another app keeps playing. With it on, the game mixes in with that music (and follows the iPhone's silent switch).
  unlock() {
    if (!on) return;
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { }
      ac = new A(); out = ac.createGain(); out.gain.value = on ? .85 : 0; const c = ac.createDynamicsCompressor(); c.threshold.value = -15; c.ratio.value = 5; mus = ac.createGain(); mus.gain.value = .55; sfx = ac.createGain(); mus.connect(c); sfx.connect(c); c.connect(out); out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; next = ac.currentTime + .1; setInterval(sched, 80);
    }
    if (ac.state !== 'running') ac.resume().catch(() => { });
  },
  pause(p) { if (ac) p || !on ? ac.suspend() : ac.resume(); },
  danger(v) { hush = 1 - v * .7; if (ac) mus.gain.setTargetAtTime(.55 * hush, ac.currentTime, .2); },
  drop() { if (!ready()) return; const t = ac.currentTime; osc('sine', 520, 260, .09, .13, .16, t); },
  hit(size, v) { if (!ready()) return; const t = ac.currentTime; if (t - lastHit < .035) return; lastHit = t; const a = Math.min(1, v / 14); osc('sine', 260 - size * 85, 90 - size * 22, .07, .12 + size * .05, .05 + a * .28, t); nz(t, .06 + size * .02, 900 - size * 200, 200, .05 + a * .16); },
  stretch(k) { if (!ready()) return; const t = ac.currentTime; osc('sine', 150 - k * 9, 420 - k * 30, .16, .18, .13, t); nz(t, .17, 300, 1500, .09, 'bandpass', 5); },
  merge(k, combo) {
    if (!ready()) return; const t = ac.currentTime, n = deg(k + Math.min(combo, 9) * 1 - 1);
    osc('sine', 420 - k * 38, 110 - k * 9, .11, .2 + k * .03, .4, t); osc('sine', 130, 640 - k * 40, .06, .09, .2, t + .05); nz(t, .14, 2400, 300, .16, 'bandpass', 2);
    [0, 2, 4].slice(0, k > 2 ? 3 : 2).forEach((o, i) => bell(deg(k + Math.min(combo, 9) - 1 + o), .15 - i * .03, t + .05 + i * .06, sfx)); if (k > 3) { osc('sine', 90, 36, .4, .6, .5, t); }
  },
  reveal(k) { if (!ready()) return; const t = ac.currentTime;[0, 2, 4, 5, 7, 9].forEach((o, i) => bell(deg(k + o), .12, t + .12 + i * .075, sfx)); nz(t, .7, 600, 7000, .06, 'bandpass', 2); },
  pop(i) { if (!ready()) return; const t = ac.currentTime; osc('sine', 300 + i * 26, 700 + i * 40, .05, .09, .22, t); nz(t, .05, 3000, 900, .12, 'bandpass', 1.5); },
  // The pop party: a run of pops climbing the scale and always landing on the same last note, a held breath, and the big finish.
  pip(i, n) { if (!ready()) return; const t = ac.currentTime, d = deg(Math.round(i * 11 / Math.max(5, n - 1))); osc('sine', hz(d) * .5, hz(d) * 1.15, .045, .1, .3, t); nz(t, .04, 3600, 1100, .14, 'bandpass', 1.5); bell(d, .13, t + .012, sfx); },
  breath() { if (!ready()) return; const t = ac.currentTime; nz(t, .44, 500, 5200, .12, 'bandpass', 1.4); osc('sine', 180, 520, .42, .46, .1, t, sfx, .2); },
  finale(k) { if (!ready()) return; const t = ac.currentTime; osc('sine', 260, 900, .05, .1, .4, t); osc('sine', 130, 32, .4, .75, .6, t); nz(t, .7, 6500, 400, .3); nz(t + .05, 1.2, 9000, 4000, .1, 'highpass'); [0, 4, 7, 12, 16].forEach((o, i) => { bell(o + 7, .15, t + .03 + i * .045, sfx); osc('triangle', hz(o - 5), hz(o - 5), 0, 1, .05, t + .04, sfx, .02); }); [19, 24, 28].forEach((o, i) => bell(o, .07, t + .42 + i * .09, sfx)); },
  star(i) { if (!ready()) return; const t = ac.currentTime, d = [4, 7, 11][i]; osc('sine', hz(d) * .5, hz(d), .04, .1, .25, t); [0, 7, 12].forEach((o, q) => bell(d + o, .15 - q * .04, t + .02 + q * .03, sfx)); nz(t, .25, 5000, 9000, .05, 'highpass'); },
  // Sealing a jar: the lid lands, the thread clicks round, the button on top pops in, a label is slapped on, and it is put on a wooden shelf.
  page(fwd) { if (!ready()) return; const t = ac.currentTime; nz(t, .15, fwd ? 1500 : 2600, fwd ? 5200 : 1300, .17, 'bandpass', 1.1); nz(t + .02, .1, 6500, 3000, .06, 'highpass'); nz(t + .1, .05, 1300, 260, .2); }, // a leaf of paper, quick, as the turn itself is
  lid() { if (!ready()) return; const t = ac.currentTime; nz(t, .05, 3000, 900, .4, 'bandpass', 1.5); osc('sine', 240, 110, .05, .14, .4, t); [1570, 2490, 3710].forEach((f, i) => osc('sine', f, f * .995, .2, .22 - i * .05, .06, t)); },
  twist(n) { if (!ready()) return; const t = ac.currentTime; nz(t, .2, 900 + n * 200, 1700 + n * 300, .16, 'bandpass', 2.5); for (let i = 0; i < 4; i++) { const u = t + i * .048; nz(u, .018, 4200 + n * 500, 2600, .34, 'bandpass', 3); osc('sine', 700 + n * 160 + i * 40, 420, .015, .03, .14, u); } },
  seal() { if (!ready()) return; const t = ac.currentTime; osc('sine', 420, 1100, .025, .07, .4, t); nz(t, .03, 5000, 2500, .3, 'bandpass', 2); osc('sine', 150, 70, .08, .16, .35, t); },
  slap() { if (!ready()) return; const t = ac.currentTime; nz(t, .07, 2600, 500, .6, 'bandpass', .8); osc('sine', 190, 70, .06, .14, .5, t); nz(t + .05, .12, 5000, 2500, .07, 'highpass'); },
  shelf() { if (!ready()) return; const t = ac.currentTime; osc('sine', 170, 80, .05, .16, .5, t); nz(t, .05, 1200, 300, .35); [1318, 3060, 5600].forEach((f, i) => osc('sine', f, f, 0, .8 - i * .2, .09 - i * .025, t + .01)); },
  over() { if (!ready()) return; const t = ac.currentTime;[7, 4, 2, 0].forEach((n, i) => bell(n - 5, .2, t + i * .2, sfx)); },
  zap(i) { if (!ready()) return; const t = ac.currentTime; nz(t, .22, 7000, 500, .4, 'bandpass', .9); osc('sawtooth', 900 + i * 60, 70, .1, .16, .12, t); osc('sine', 90, 40, .2, .3, .35, t); },
  fuse(q) { if (!ready()) return; const t = ac.currentTime; nz(t, .07, 5200, 3000, .06 + q * .06, 'bandpass', 2); osc('sine', 420 + q * 700, 460 + q * 760, .04, .06, .08, t); },
  slurp(n) { if (!ready()) return; const t = ac.currentTime; nz(t, .34, 420, 2400 + n * 160, .2, 'bandpass', 3); osc('sine', 190 + n * 18, 520 + n * 40, .06, .3, .09, t); },
  chomp(n) { if (!ready()) return; const t = ac.currentTime; for (let i = 0; i < 2; i++) { nz(t + i * .11, .07, 1700, 300, .4, 'bandpass', 1.4); osc('sine', 210 + n * 22, 90, .05, .09, .34, t + i * .11); } },
  burp(r = .8) { if (!ready()) return; const t = ac.currentTime, k = Math.max(.55, 1.15 - r * .3), d = .3 + r * .2; osc('sawtooth', 118 * k, 62 * k, d, d + .08, .2, t); osc('sine', 95 * k, 48 * k, d, d + .12, .45, t); },
  spin(q, dir) { if (!ready()) return; const t = ac.currentTime; nz(t, .42, dir > 0 ? 260 : 900, dir > 0 ? 1100 : 240, .3 * q, 'bandpass', 1.1); osc('sine', 62, 88, .2, .34, .3 * q, t); osc('triangle', 190 + 50 * dir, 260 + 40 * dir, .3, .32, .05 * q, t); },
  warp(size, v) { if (!ready()) return; const t = ac.currentTime, f = 520 - size * 220, q = Math.min(1, .4 + v / 24); osc('sine', f, f * 2.1, .09, .14, .2 * q, t); osc('sine', f * 2.4, f * 1.1, .12, .2, .16 * q, t + .11); nz(t, .16, 900, 2600, .16 * q, 'bandpass'); },
  boing(q, n = 0) { if (!ready()) return; const t = ac.currentTime, f = 150 + n * 22; osc('sine', f * 2.1, f, .05, .1, .22 * q + .05, t); osc('triangle', f, f * 2.3, .16, .24, .2 * q + .04, t + .03); osc('sine', f * 2.4, f * 1.7, .12, .16, .08 * q, t + .15); },
  crackle() { if (!ready()) return; const t = ac.currentTime; for (let i = 0; i < 3; i++) nz(t + Math.random() * .1, .02 + Math.random() * .05, 4000 + Math.random() * 4000, 2000, .1 + Math.random() * .1, 'bandpass', 3); osc('sawtooth', 100, 100, 0, .14, .035, t, sfx, .02); osc('sawtooth', 151, 149, .1, .14, .022, t, sfx, .02); },
  fizz(q) { if (!ready()) return; const t = ac.currentTime; nz(t, .06, 6500, 9000, .05 + .1 * q, 'highpass'); osc('sine', 500 + 900 * q, 700 + 1100 * q, .03, .04, .05, t); },
  // A fingernail on a glass jar: a tick, then the uneven overtones of glass, the high ones gone first. Each has a twin a hair off, which makes the ring shimmer.
  glass(i) { if (!ready()) return; const t = ac.currentTime, f = 1046 * [1, 1.122, 1.26, 1.498, 1.682][i % 5]; nz(t, .018, 7000, 4200, .3, 'bandpass', 1.2); [[1, .15, 1.5], [2.32, .085, .9], [4.25, .045, .45], [6.63, .02, .2]].forEach(([m, v, l]) => { osc('sine', f * m, f * m, 0, l, v, t, sfx, .002); osc('sine', f * m * 1.0035, f * m * 1.0035, 0, l * .8, v * .5, t, sfx, .002); }); },
  ice(n) { if (!ready()) return; const t = ac.currentTime; nz(t, .05, 7000, 3500, .4, 'bandpass', 2); for (let i = 0; i < (n ? 4 : 9); i++) { const f = 1800 + Math.random() * 2600; osc('sine', f, f * .97, .05, .12, .06, t + .01 + i * (n ? .02 : .035)); } if (!n) nz(t + .05, .5, 6000, 2500, .16, 'highpass'); },
  shell(n) { if (!ready()) return; const t = ac.currentTime; for (let i = 0; i < 3; i++) nz(t + i * .035, .03, 3200 - i * 500, 1200, .4, 'bandpass', 3); osc('sine', 320, 140, .05, .1, .25, t); if (!n) nz(t + .1, .3, 900, 250, .35); },
  ahh() { if (!ready()) return; const t = ac.currentTime; nz(t, .95, 1500, 650, .2, 'bandpass'); nz(t + .02, .8, 5200, 2600, .05, 'highpass'); osc('triangle', 330, 205, .09, .85, .07, t); }, // a cold drink on a hot day
  uncork() { if (!ready()) return; const t = ac.currentTime; osc('sine', 320, 900, .04, .08, .5, t); nz(t + .03, 1.1, 8000, 3000, .3, 'highpass'); osc('sine', 130, 50, .2, .3, .4, t + .02); for (let i = 0; i < 9; i++) { const u = t + .15 + i * .07 + Math.random() * .05, f = 500 + Math.random() * 700; osc('sine', f, f * 1.7, .05, .07, .07, u); }
    nz(t + .25, 2.9, 5200, 2400, .16, 'bandpass', .7); for (let i = 0; i < 34; i++) { const u = t + .3 + Math.random() ** 1.4 * 2.7, f = 900 + Math.random() * 1500; osc('sine', f, f * 1.5, .03, .04, .035, u); } },
  blip(i) { if (!ready()) return; const t = ac.currentTime, f = hz(deg(i)) * 1.5; osc('sine', f * .6, f * 1.3, .09, .14, .2, t); bell(deg(i + 5), .07, t + .05, sfx); },
  splat() { if (!ready()) return; const t = ac.currentTime; osc('sine', 260, 900, .17, .19, .1, t); const h = t + .2; osc('sine', 230, 46, .16, .3, .5, h); nz(h, .22, 2600, 240, .5); nz(h + .02, .3, 900, 300, .22, 'bandpass', 3); [.12, .19, .29].forEach((d, i) => osc('sine', 420 + i * 130, 900 + i * 160, .05, .08, .09, h + d)); },
  ding() { if (!ready()) return; const t = ac.currentTime;[4, 6, 8, 11].forEach((o, i) => bell(deg(o), .13, t + i * .07, sfx)); },
  beat(n) { if (!ready()) return; const t = ac.currentTime; osc('sine', 150, 44, .09, .2, .6, t); nz(t + .183, .04, 8000, 7000, .14, 'highpass'); if (n % 2) nz(t, .12, 1900, 900, .24, 'bandpass', 1); const c = [[0, 3, 7], [0, 3, 7], [5, 8, 12], [3, 7, 10]][(n >> 1) % 4]; c.forEach(o => osc('triangle', hz(o), hz(o), 0, .13, .11, t + .183)); osc('triangle', hz(c[0] - 24), hz(c[0] - 24), 0, .16, .3, t); osc('triangle', hz(c[0] - 12), hz(c[0] - 12), 0, .12, .22, t + .183); },
  sneeze() { if (!ready()) return; const t = ac.currentTime; nz(t, .5, 4500, 400, .5, 'bandpass', .8); osc('sine', 340, 60, .2, .4, .5, t); },
  power(k) {
    if (!ready()) return; const t = ac.currentTime;[0, 2, 4].forEach((o, i) => bell(deg(k + o), .12, t + i * .05, sfx));
    if (k === 3) osc('sine', 130, 620, .28, .34, .3, t);
    if (k === 4) for (let i = 0; i < 4; i++) { osc('sine', 110, 46, .16, .26, .45, t + .12 + i * .42); nz(t + .1 + i * .42, .3, 300, 900, .16, 'bandpass', 2); }
    if (k === 5) { osc('triangle', 150, 330, .5, 1.1, .16, t, sfx, .2); nz(t, 1.1, 300, 2600, .2, 'bandpass', 3); }
    if (k === 6) for (let i = 0; i < 12; i++) bell(deg(5 + i), .06, t + .1 + i * .07, sfx);
    if (k === 7) for (let i = 0; i < 13; i++) { const u = t + i * .19 + Math.random() * .1, f = 110 + Math.random() * 190; osc('sine', f, f * 2.1, .1, .15, .2, u); }
    if (k === 10) { nz(t, 2.4, 300, 1800, .4, 'bandpass', .7); osc('sine', 70, 130, 1.2, 2.2, .2, t, sfx, .4); }
    if (k === 11) { nz(t, .9, 200, 90, .7); osc('sine', 60, 30, .8, 1, .5, t); }
    if (k === 12) [0, 2, 4, 7, 9, 12].forEach((o, i) => bell(deg(6 + o), .09, t + .1 + i * .1, sfx));
    if (k === 8) { for (let i = 0; i < 8; i++) { bell(deg(2 + i), .07, t + i * .22, sfx); bell(deg(4 + i), .07, t + i * .22 + .08, sfx); } osc('triangle', 90, 180, 2, 2.3, .12, t, sfx, .5); }
  },
  big(soft) { if (!ready()) return; if (soft) { const t = ac.currentTime; osc('sine', 150, 34, .35, .6, .7, t); nz(t, .35, 1400, 150, .35); return; } const t = ac.currentTime; osc('sine', 120, 28, .7, 1, .7, t); nz(t, .9, 5000, 200, .3);[0, 2, 4, 5, 7, 9, 10, 12].forEach((o, i) => bell(deg(o), .13, t + i * .06, sfx)); },
};
const CH = [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 5], [-5, -1, 2, 7]], MEL = [4, -9, 2, -9, 5, 4, -9, 2, 0, -9, 2, 4, -9, -9, 1, -9];
function sched() {
  if (!ready()) return; if (next < ac.currentTime - .3) next = ac.currentTime + .05; const d = 60 / 82 / 2;
  while (next < ac.currentTime + .25) {
    const s = step % 8, bar = Math.floor(step / 8) % 4, c = CH[bar], t = next + (s % 2 ? d * .16 : 0);
    if (s === 0) { c.forEach((n, i) => osc('triangle', hz(n - 12), hz(n - 12), 0, d * 7, .055, t + i * .03, mus, .09)); osc('sine', hz(c[0] - 24), hz(c[0] - 24), 0, d * 3, .26, t, mus, .02); }
    if (s === 5) osc('sine', hz(c[2] - 24), hz(c[2] - 24), 0, d * 2, .18, t, mus, .02);
    if (s === 0 || s === 5) osc('sine', 95, 42, .08, .16, .3, t, mus); if (s === 4) nz(t, .1, 1500, 700, .09, 'bandpass', 1, mus); if (s % 2) nz(t, .025, 7000, 6000, .028, 'highpass', 1, mus);
    const m = MEL[(step + (Math.floor(step / 32) % 2) * 3) % 16]; if (m > -9 && Math.floor(step / 64) % 3 !== 2) bell(deg(m + 5) + (bar === 3 ? -1 : 0) * 0, .085, t); next += d; step++;
  }
}
