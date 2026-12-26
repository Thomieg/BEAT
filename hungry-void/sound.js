// All sound is synthesised: gulps climb a scale as your chain grows, and the music follows the world.
let ac, out, mus, sfx, comp, noise, on = true, timer, next = 0, step = 0, root = 0, energy = 0, frenzy = false, playing = false, low = 0, lastGulp = 0;
const PENTA = [0, 2, 4, 7, 9];
const f = n => 220 * Math.pow(2, n / 12);
const deg = n => PENTA[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
export const Sound = {
  get on() { return on; },
  set(v) { on = v; if (out) out.gain.setTargetAtTime(v ? .8 : 0, ac.currentTime, .03); },
  unlock() {
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { }
      ac = new A(); out = ac.createGain(); out.gain.value = on ? .8 : 0; comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6;
      mus = ac.createGain(); mus.gain.value = .5; sfx = ac.createGain(); sfx.gain.value = .9; mus.connect(comp); sfx.connect(comp); comp.connect(out); out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      timer = setInterval(sched, 60);
    }
    if (ac.state !== 'running') ac.resume().catch(() => { });
  },
  pause(p) { if (ac) p ? ac.suspend() : ac.resume(); },
  music(p) { playing = p; if (ac) { next = ac.currentTime + .05; step = 0; } },
  world(r) { root = r > 6 ? r - 12 : r; },
  mood(e, fr, lo) { energy = e; frenzy = fr; low = lo; if (ac) mus.gain.setTargetAtTime(lo ? .28 : fr ? .62 : .5, ac.currentTime, .1); },
  gulp(chain, rel) {
    if (!ac) return; const t = ac.currentTime; if (t - lastGulp < .028) return; lastGulp = t;
    const n = root + deg(Math.min(chain, 200) % 40 < 20 ? Math.min(chain, 200) % 20 : 20 - chain % 20) + 12;
    osc('sine', f(n) * .55, f(n), .05, .13, .22, t); osc('triangle', f(n) * 2, f(n) * 2, .001, .09, .07, t);
    if (rel > .4) { osc('sine', 190 - rel * 60, 48, .1, .2 + rel * .18, .35 * rel + .12, t); }
    if (rel > .7) nz(t, .16, 500, .12, 'lowpass');
  },
  big() { if (!ac) return; const t = ac.currentTime; osc('sine', 150, 32, .5, .7, .6, t); nz(t, .5, 900, .25, 'lowpass');[0, 4, 7, 12, 16, 19].forEach((n, i) => osc('triangle', f(root + n + 12), f(root + n + 12), .001, .5, .12, t + i * .055)); },
  world_() { if (!ac) return; const t = ac.currentTime; nz(t, 1.5, 300, .4, 'bandpass', 3200); osc('sine', 60, 240, 1.2, 1.3, .3, t); osc('sine', 130, 28, .8, 1.2, .7, t + 1.25);[0, 7, 12, 16, 19, 24].forEach((n, i) => { osc('sawtooth', f(root + n), f(root + n), .001, 1.3, .06, t + 1.25 + i * .02); osc('triangle', f(root + n + 12), f(root + n + 12), .001, .9, .1, t + 1.3 + i * .08); }); },
  frenzy() { if (!ac) return; const t = ac.currentTime; for (let i = 0; i < 10; i++) osc('square', f(root + deg(i) + 12), f(root + deg(i) + 12), .001, .1, .06, t + i * .035); osc('sine', 100, 40, .3, .5, .5, t); },
  pick() { if (!ac) return; const t = ac.currentTime;[0, 4, 7, 11, 14].forEach((n, i) => osc('triangle', f(root + n + 12), f(root + n + 12), .001, .3, .16, t + i * .045)); },
  coin() { if (!ac) return; const t = ac.currentTime; osc('square', f(root + 24), f(root + 24), .001, .06, .05, t); osc('square', f(root + 31), f(root + 31), .001, .22, .05, t + .06); },
  bad() { if (!ac) return; const t = ac.currentTime; nz(t, .5, 1200, .5, 'lowpass'); osc('sawtooth', 160, 38, .4, .5, .3, t); },
  zap() { if (!ac) return; const t = ac.currentTime; osc('sawtooth', 1400, 200, .12, .14, .09, t); nz(t, .12, 3000, .15, 'highpass'); },
  burp() { if (!ac) return; const t = ac.currentTime; osc('sawtooth', 120, 70, .3, .34, .16, t); osc('sine', 90, 45, .3, .4, .4, t); },
  tick() { if (!ac) return; osc('triangle', 880, 880, .001, .05, .08, ac.currentTime); },
  die() { if (!ac) return; const t = ac.currentTime;[7, 4, 0, -5].forEach((n, i) => osc('triangle', f(root + n), f(root + n) * .97, .3, .4, .18, t + i * .17)); osc('sine', 300, 40, .8, .9, .3, t + .6); },
};
function osc(type, f0, f1, glide, len, vol, t, dest = sfx) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + glide);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(dest); o.start(t); o.stop(t + len + .02);
}
function nz(t, len, freq, vol, type, to, dest = sfx) {
  const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = noise; q.type = type; q.frequency.setValueAtTime(freq, t); if (to) q.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(q); q.connect(g); g.connect(dest); s.start(t, Math.random() * .4); s.stop(t + len);
}
const CH = [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 5]];
const MEL = [0, 2, 4, 7, 4, 2, 5, 4, 7, 9, 7, 4, 2, 4, 0, 2];
function sched() {
  if (!playing || !ac || ac.state !== 'running') return;
  const bpm = frenzy ? 138 : 112 + energy * 12, d = 60 / bpm / 4;
  if (next < ac.currentTime - .2) next = ac.currentTime + .02;
  while (next < ac.currentTime + .16) {
    const s = step % 16, bar = (step >> 4) % 4, ch = CH[bar], t = next + (s % 2 ? d * .14 : 0);
    if (s % 8 === 0 || (frenzy && s % 4 === 0)) osc('sine', 120, 42, .09, .2, .5, t, mus);
    if ([0, 3, 6, 10, 12].includes(s)) osc('triangle', f(root + ch[0] - 12), f(root + ch[0] - 12), .001, .22, .34, t, mus);
    if (energy > .15 && s % 8 === 4) nz(t, .11, 1800, .16, 'bandpass', 0, mus);
    if (energy > .3 && s % 2 === 0 || frenzy) nz(t, .03, 8000, s % 4 === 2 ? .09 : .045, 'highpass', 0, mus);
    if (!low && [2, 5, 8, 11, 14].includes(s)) osc('triangle', f(root + ch[(s + bar) % 4] + 12), f(root + ch[(s + bar) % 4] + 12), .001, .26, .085, t, mus);
    if (energy > .5 || frenzy) if ((step * 7 + bar) % 3 !== 0 && s % 2 === 0) { const n = root + deg(MEL[(step >> 1) % 16] + (frenzy ? 5 : 0)) + 12; osc('square', f(n), f(n), .001, .16, .028, t, mus); }
    next += d; step++;
  }
}
