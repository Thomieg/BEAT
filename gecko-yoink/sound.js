// All sounds are made in code.
let A, M, S, noise, hum, humG, str, strG, on = true, mus = true, timer, beat = 0, nextT = 0, mood = 0;
export const snd = {
  get on() { return on; },
  start() { if (A) { A.state !== 'running' && A.resume().catch(() => {}); return; } try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    M = A.createDynamicsCompressor(); const g = S = A.createGain(); g.gain.value = on ? .8 : 0; g.connect(M); M.connect(A.destination);
    noise = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    hum = A.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 62; const n = A.createBufferSource(); n.buffer = noise; n.loop = true; const f = A.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = .6; humG = A.createGain(); humG.gain.value = 0; const hg = A.createGain(); hg.gain.value = .16; hum.connect(hg).connect(humG); n.connect(f).connect(humG); humG.connect(S); hum.start(); n.start();
    str = A.createOscillator(); str.type = 'triangle'; strG = A.createGain(); strG.gain.value = 0; str.connect(strG).connect(S); str.start();
    nextT = A.currentTime + .1; timer = setInterval(tune, 60); },
  toggle() { on = !on; if (S) S.gain.setTargetAtTime(on ? .8 : 0, A.currentTime, .03); return on; },
  set(v) { on = v; }, sleep() { A?.suspend(); }, wake() { A && on && A.resume(); },
  vac(v) { if (A) { humG.gain.setTargetAtTime(v * .3, A.currentTime, .1); hum.frequency.setTargetAtTime(52 + v * 46, A.currentTime, .1); } },
  stretch(v) { if (A) { strG.gain.setTargetAtTime(v > .02 ? .05 + v * .05 : 0, A.currentTime, .02); str.frequency.setTargetAtTime(130 + v * 420 + Math.sin(A.currentTime * 40) * 14, A.currentTime, .02); } },
  mood(m) { mood = m; },
};
const tone = (t, f0, f1, d, v, type = 'sine', to = S) => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(to); o.start(t); o.stop(t + d + .02); return o; };
const hiss = (t, f0, f1, d, v, type = 'lowpass', q = 1) => { const n = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); n.buffer = noise; n.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); n.connect(f).connect(g).connect(S); n.start(t, Math.random() * .5); n.stop(t + d + .02); };
const PENT = [0, 2, 4, 7, 9], note = i => 392 * 2 ** ((PENT[i % 5] + 12 * Math.floor(i / 5)) / 12);
const FX = {
  splat(t, p = .5) { hiss(t, 2600, 180, .2, .75 + p * .3); tone(t, 240, 52, .19, .7); hiss(t + .03, 900, 2600, .1, .22, 'bandpass', 5); },
  twang(t, p = .5) { tone(t, 180 + p * 200, 620 + p * 500, .13, .28, 'triangle'); hiss(t, 500, 4200, .2, .3, 'bandpass', 1.5); },
  pop(t, i = 0) { tone(t, 520 + i * 130, 1300 + i * 200, .055, .34); hiss(t, 3000, 900, .04, .22, 'bandpass', 3); },
  crunch(t, i = 0) { const f = note(Math.min(i, 14)); tone(t, f, f, .28, .24, 'triangle'); tone(t, f * 2, f * 2, .18, .1); hiss(t, 3600, 1300, .05, .32, 'bandpass', 2); hiss(t + .05, 2800, 900, .05, .25, 'bandpass', 2); },
  lick(t) { tone(t, 900, 300, .07, .14, 'sine'); },
  gold(t) { [0, 4, 7, 12].forEach((s, i) => tone(t + i * .055, 784 * 2 ** (s / 12), 784 * 2 ** (s / 12), .3, .17, 'triangle')); },
  glass(t) { for (let i = 0; i < 7; i++) { const f = 1800 + Math.random() * 3600; tone(t + i * .018, f, f * .97, .12 + Math.random() * .22, .085); } hiss(t, 7000, 3500, .16, .32, 'highpass'); },
  pot(t) { hiss(t, 2200, 400, .16, .5); for (let i = 0; i < 4; i++) tone(t + i * .03, 600 + Math.random() * 700, 400, .08, .13, 'triangle'); },
  wood(t) { hiss(t, 1500, 260, .14, .6); tone(t, 210, 95, .12, .5, 'square'); },
  squeak(t) { tone(t, 700, 1500, .09, .22, 'square'); tone(t + .1, 1450, 640, .13, .2, 'square'); },
  goo(t) { hiss(t, 1400, 200, .3, .55, 'lowpass', 6); tone(t, 320, 70, .25, .4); },
  fart(t) { const o = tone(t, 135, 62, .62, .34, 'sawtooth'), l = A.createOscillator(), g = A.createGain(); l.frequency.setValueAtTime(34, t); l.frequency.linearRampToValueAtTime(15, t + .6); g.gain.value = 46; l.type = 'square'; l.connect(g).connect(o.frequency); l.start(t); l.stop(t + .62); hiss(t, 700, 300, .5, .16, 'bandpass', 2); },
  boom(t) { hiss(t, 1600, 60, .75, 1); tone(t, 130, 30, .6, .9); for (let i = 0; i < 6; i++) hiss(t + .1 + i * .07, 1500, 400, .07, .25, 'bandpass', 2); },
  rocket(t) { hiss(t, 300, 2400, 2.6, .42, 'bandpass', .8); tone(t, 90, 340, 2.4, .2, 'sawtooth'); },
  meow(t) { const o = tone(t, 560, 420, .42, .2, 'sawtooth'); o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(480, t); o.frequency.linearRampToValueAtTime(840, t + .14); o.frequency.linearRampToValueAtTime(400, t + .42); },
  swipe(t) { hiss(t, 900, 5000, .13, .5, 'bandpass', 2); tone(t + .08, 220, 80, .12, .5); },
  click(t) { tone(t, 1900, 900, .025, .3, 'square'); tone(t + .05, 800, 500, .03, .25, 'square'); },
  slip(t) { tone(t, 1250, 900, .22, .07, 'sine'); },
  fall(t) { tone(t, 900, 240, .5, .18, 'sine'); },
  suck(t) { hiss(t, 300, 5200, .5, .7, 'bandpass', 2); tone(t, 180, 1500, .46, .3); tone(t + .5, 420, 90, .12, .8); hiss(t + .5, 1500, 200, .15, .7); },
  whoosh(t, p = .5) { hiss(t, 400, 3800 + p * 2500, .34, .6, 'bandpass', 1.6); tone(t, 260, 900 + p * 500, .3, .16, 'triangle'); },
  step(t, i = 0) { tone(t, 420 + i * 60 + Math.random() * 90, 900 + i * 80, .035, .1); hiss(t, 2400, 800, .03, .13, 'bandpass', 3); },
  beep(t) { tone(t, 880, 880, .09, .16, 'square'); tone(t + .14, 1175, 1175, .12, .16, 'square'); },
  bonk(t) { tone(t, 150, 60, .22, .8); hiss(t, 900, 200, .16, .6); },
  up(t) { [0, 4, 7, 11, 14].forEach((s, i) => tone(t + i * .07, 523 * 2 ** (s / 12), 523 * 2 ** (s / 12), .3, .15, 'triangle')); },
};
export const play = (n, v) => { if (A && on && A.state === 'running') FX[n](A.currentTime, v); };
const CH = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], RIFF = [0, -1, 2, 1, -1, 2, 0, 1, 2, -1, 1, 0, -1, 1, 2, -1];
function tune() {
  if (!A || !on || A.state !== 'running') { if (A) nextT = Math.max(nextT, A.currentTime); return; }
  if (nextT < A.currentTime - .3) nextT = A.currentTime;
  while (nextT < A.currentTime + .15) {
    const b = beat % 16, c = CH[Math.floor(beat / 16) % 4], t = nextT + (b % 2 ? .022 : 0), hz = s => 261.6 * 2 ** (s / 12), v = mood === 1 ? .6 : 1;
    if (b % 4 === 0) tone(t, hz(c[b % 8 ? 2 : 0] - 24), hz(c[b % 8 ? 2 : 0] - 24) * .99, .26, .2 * v, 'triangle');
    if (b % 4 === 2) for (const s of c) tone(t, hz(s), hz(s), .1, .028 * v, 'triangle');
    const r = RIFF[(b + Math.floor(beat / 64) * 5) % 16]; if (r >= 0 && mood !== 1) tone(t, hz(c[r] + 12), hz(c[r] + 12), .16, .045, 'sine');
    if (b % 8 === 4) hiss(t, 2600, 1500, .05, .06, 'bandpass', 1); if (mood === 2) hiss(t, 9000, 7000, .025, .05, 'highpass');
    beat++; nextT += mood === 2 ? .125 : .15;
  }
}
