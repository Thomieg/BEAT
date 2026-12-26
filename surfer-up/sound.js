// All sound is synthesized. Music is an original surf-rock loop.
let ac, master, mus, sfx, noiseBuf, slide, slideF, slideG, wind, windG, delay;
export const S = { on: true, music: true };
try { S.on = localStorage.getItem('su-sound') !== '0'; S.music = localStorage.getItem('su-music') !== '0'; } catch {}
const save = () => { try { localStorage.setItem('su-sound', S.on ? 1 : 0); localStorage.setItem('su-music', S.music ? 1 : 0); } catch {} };
export function initSound() {
  if (ac) { ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A();
  master = ac.createGain(); const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination); mus = ac.createGain(); sfx = ac.createGain(); mus.connect(master); sfx.connect(master); sfx.gain.value = .8;
  delay = ac.createDelay(1); delay.delayTime.value = .19; const fb = ac.createGain(); fb.gain.value = .3; delay.connect(fb); fb.connect(delay); delay.connect(mus);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = (type, f, q) => { const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = 0; n.connect(fl); fl.connect(g); g.connect(sfx); n.start(); return [fl, g]; };
  [slideF, slideG] = loop('bandpass', 900, .7); [wind, windG] = loop('bandpass', 420, 1.2); apply(); next = ac.currentTime + .1; setInterval(sched, 60);
}
function apply() { if (!ac) return; master.gain.setTargetAtTime(S.on ? .8 : 0, ac.currentTime, .03); mus.gain.setTargetAtTime(S.music ? .34 : 0, ac.currentTime, .05); }
export function toggle(k) { S[k] = !S[k]; save(); apply(); }
export function quiet(q) { if (ac) q ? ac.suspend() : ac.resume(); }
const SF = { wet: [2600, .16], ice: [3600, .1], snow: [700, .3], water: [1300, .24], wood: [500, .16], tile: [1500, .1], stone: [420, .22], pad: [900, .2] };
export function surface(kind, air, v) { if (!ac) return; const t = ac.currentTime, f = SF[kind] || SF.stone; slideF.frequency.setTargetAtTime(f[0] * (.7 + v / 90), t, .05); slideG.gain.setTargetAtTime(air ? 0 : f[1] * Math.min(1, v / 24), t, .04); windG.gain.setTargetAtTime(air ? .2 : .04, t, .1); wind.frequency.setTargetAtTime(air ? 700 : 380, t, .2); }
function tone(type, f0, f1, d, g = .3, at = 0, out = sfx) { const t = ac.currentTime + at, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a); a.connect(out); o.start(t); o.stop(t + d + .02); }
function noise(type, f0, f1, d, g = .3, at = 0, q = 1, out = sfx) { const t = ac.currentTime + at, n = ac.createBufferSource(), fl = ac.createBiquadFilter(), a = ac.createGain(); n.buffer = noiseBuf; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + d); n.connect(fl); fl.connect(a); a.connect(out); n.start(t, Math.random()); n.stop(t + d + .02); }
let fishN = 0, fishT = 0;
export function play(k) {
  if (!ac || !S.on) return;
  switch (k) {
    case 'fish': { const t = ac.currentTime; fishN = t - fishT < .6 ? Math.min(fishN + 1, 12) : 0; fishT = t; const f = 660 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28][fishN] / 12); tone('triangle', f, f * 1.01, .14, .22); tone('sine', f * 2, f * 2, .1, .08, .03); break; }
    case 'pad': tone('sawtooth', 160, 900, .28, .16); tone('sine', 300, 1300, .4, .25); noise('bandpass', 600, 3800, .4, .3); break;
    case 'hop': tone('sine', 300, 620, .14, .22); break;
    case 'trick': noise('bandpass', 900, 2800, .22, .28, 0, 2); tone('triangle', 520, 1040, .16, .12); break;
    case 'land': noise('lowpass', 900, 120, .2, .5); tone('sine', 150, 60, .16, .4); break;
    case 'glass': noise('highpass', 3000, 5000, .5, .5); for (let i = 0; i < 9; i++) tone('sine', 2200 + Math.random() * 3600, 1800 + Math.random() * 2600, .16 + Math.random() * .3, .07, Math.random() * .3); break;
    case 'wood': noise('bandpass', 700, 200, .16, .7); tone('square', 190, 70, .1, .2); noise('bandpass', 1400, 500, .1, .4, .05); break;
    case 'snow': noise('lowpass', 1800, 200, .35, .7); break;
    case 'bowl': tone('sine', 1900, 1800, .3, .18); tone('sine', 2750, 2700, .2, .12, .04); noise('highpass', 2500, 4000, .14, .3); break;
    case 'pumpkin': noise('lowpass', 900, 160, .24, .7); tone('sine', 220, 70, .18, .4); break;
    case 'splash': noise('lowpass', 2600, 300, .5, .5); break;
    case 'close': tone('triangle', 880, 1320, .12, .14); break;
    case 'crash': tone('square', 220, 50, .3, .2); noise('lowpass', 1400, 90, .4, .8); [0, .16, .32].forEach((d, i) => tone('sawtooth', 520 - i * 90, 380 - i * 90, .13, .13, .25 + d)); break;
    case 'acid': noise('lowpass', 900, 200, .9, .6); for (let i = 0; i < 8; i++) tone('sine', 200 + Math.random() * 300, 600 + Math.random() * 500, .1, .16, .1 + i * .09); break;
    case 'flush': noise('bandpass', 1800, 220, 1.7, .9, 0, .8); noise('lowpass', 700, 140, 1.6, .7); for (let i = 0; i < 10; i++) tone('sine', 420 - i * 20, 150, .13, .14, .6 + i * .08); break;
    case 'life': [0, 4, 7, 12].forEach((n, i) => tone('triangle', 520 * 2 ** (n / 12), 520 * 2 ** (n / 12), .2, .2, i * .08)); break;
    case 'click': tone('triangle', 700, 900, .06, .15); break;
  }
}
// ---- music: 8 bars, 160 bpm, E minor-ish surf ----
let next = 0, step = 0; const SP = 60 / 160 / 2;
const BASS = [40, 40, 45, 40, 47, 45, 40, 47], CH = [[64, 67, 71], [64, 67, 71], [69, 72, 76], [64, 67, 71], [71, 75, 78], [69, 72, 76], [64, 67, 71], [71, 75, 78]];
const A = '76 . 79 78 76 . 74 76 . 71 . 74 76 . . .|81 . 79 . 78 76 . 78 79 . 76 . 71 . 74 .|72 72 76 . 79 . 81 . 79 . 76 . 72 . 76 .|76 . 79 78 76 . 83 . 81 79 76 . 74 . 71 .|83 . 81 . 78 . 75 . 71 . 75 . 78 . 81 .|81 . 84 83 81 . 79 . 76 . 79 . 81 . 79 .|76 . 83 . 81 . 79 . 78 . 76 . 74 . 71 .|71 71 75 75 78 78 81 81 83 . . . 83 81 78 75'.split('|').map(b => b.split(' '));
const hz = m => 440 * 2 ** ((m - 69) / 12);
function twang(m, at, d, g) { const o = ac.createOscillator(), f = ac.createBiquadFilter(), a = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz(m), at); l.frequency.value = 6.5; lg.gain.value = hz(m) * .008; l.connect(lg); lg.connect(o.frequency); f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(4200, at); f.frequency.exponentialRampToValueAtTime(700, at + d); a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(g, at + .005); a.gain.exponentialRampToValueAtTime(.001, at + d); o.connect(f); f.connect(a); a.connect(mus); a.connect(delay); o.start(at); l.start(at); o.stop(at + d); l.stop(at + d); }
function sched() {
  if (!ac || ac.state !== 'running') return; if (next < ac.currentTime - .3) next = ac.currentTime + .05;
  while (next < ac.currentTime + .22) {
    const at = next - ac.currentTime, bar = (step >> 3) % 16, e = step % 8, b8 = bar % 8; // 8 eighths per bar
    if (e % 4 === 0) tone('sine', 140, 45, .16, .9, at, mus); if (e === 2 || e === 5 || e === 6) noise('bandpass', 1900, 1200, .13, e === 5 ? .35 : .7, at, .7, mus); noise('highpass', 7000, 8000, .04, .16, at, 1, mus);
    if (b8 === 7 && e > 3) for (const k of [0, .5]) tone('sine', 260 - e * 22, 80, .14, .6, at + k * SP, mus);
    const r = BASS[b8] - 0; tone('triangle', hz(r + [0, 0, 7, 0, 0, 12, 7, 5][e]), hz(r + [0, 0, 7, 0, 0, 12, 7, 5][e]), SP * 1.1, .55, at, mus);
    if (e % 2) CH[b8].forEach(n => twang(n - 12, next, .09, .09));
    if (bar < 8 || bar > 11) for (const k of [0, 1]) { const n = A[b8][e * 2 + k]; if (n !== '.') twang(+n - 12, next + k * SP / 2, .32, .3); } else if (e % 2 === 0) twang(CH[b8][(e / 2) % 3] + 12, next, .4, .2);
    next += SP; step++;
  }
}
