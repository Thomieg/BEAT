// All sound is made here: a heartbeat groove that fills in as the streak grows, and the effects.
(() => {
  let ac, out, music, timer, next = 0, step = 0, on = true, level = 0, rate = 1;
  const CH = [[45, 60, 64, 67, 71], [41, 57, 60, 64, 67], [48, 60, 64, 67, 74], [43, 59, 62, 67, 69]], hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const tone = (f, t, d, v, type = 'sine', to = out, f2) => {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(to); o.start(t); o.stop(t + d + 0.02);
  };
  let nb; const noise = (t, d, v, f, q = 0.8, type = 'lowpass', f2) => {
    if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(g).connect(out === null ? ac.destination : out); s.start(t, Math.random()); s.stop(t + d);
  };
  const tick = () => {
    while (next < ac.currentTime + 0.15) {
      const S = 0.625 / 4 / rate, b = step % 16, bar = Math.floor(step / 16), c = CH[Math.floor(bar / 2) % 4], t = next;
      if (b % 8 === 0) { tone(82, t, 0.2, 0.5, 'sine', music, 40); } if (b % 8 === 2) tone(66, t, 0.16, 0.3, 'sine', music, 38);
      if (b % 4 === 0 || b === 6 || b === 14) tone(hz(c[0] - (b === 6 ? 0 : 12)), t, 0.3, 0.16, 'triangle', music);
      if (b === 0 && bar % 2 === 0) for (const n of c.slice(1)) { tone(hz(n - 12), t, 4.8, 0.022, 'sawtooth', pad); }
      const pat = [0, 2, 4, 1, 3, 4, 2, 3], gate = level > 3 ? 1 : 2; if (b % gate === 0 && (b * 7 + bar * 3) % 5 !== 1) { const n = c[1 + pat[(b + bar) % 8] % 4] + 12; tone(hz(n), t, 0.28, 0.06, 'sine', echo); tone(hz(n) * 4, t, 0.05, 0.015, 'sine', echo); }
      if (level > 1 && b % 4 === 2) hat(t, 0.03); if (level > 5 && b % 2 === 1) hat(t, 0.018);
      next += S; step++;
    }
  };
  let pad, echo; const hat = (t, v) => { const s = out; out = music; noise(t, 0.05, v * 2.2, 7000, 0.7, 'highpass'); out = s; };
  const init = () => {
    if (ac) { ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C();
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination); out = ac.createGain(); out.gain.value = on ? 0.7 : 0; out.connect(comp); music = ac.createGain(); music.gain.value = 0.6; music.connect(out);
    pad = ac.createBiquadFilter(); pad.type = 'lowpass'; pad.frequency.value = 700; pad.connect(music);
    echo = ac.createGain(); const d = ac.createDelay(), fb = ac.createGain(); d.delayTime.value = 0.625 * 0.75; fb.gain.value = 0.35; echo.connect(music); echo.connect(d); d.connect(fb).connect(d); fb.connect(music);
    next = ac.currentTime + 0.1; timer = setInterval(tick, 40);
    document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend(); else ac.resume(); });
  };
  const at = (f) => (...a) => { if (!ac || !on) return; try { f(ac.currentTime, ...a); } catch { /* sound is optional */ } };
  window.SOUND = {
    init, set(v) { on = v; if (out) out.gain.value = v ? 0.7 : 0; }, level(v) { level = v; }, rate(v) { rate = v; },
    ride: at((t) => { noise(t, 1.1, 0.4, 300, 1, 'bandpass', 2600); tone(70, t, 0.9, 0.3, 'sawtooth', out, 210); }),
    bump: at((t) => { noise(t, 0.16, 0.5, 900, 1, 'lowpass', 200); tone(150, t, 0.18, 0.3, 'square', out, 70); }),
    boss: at((t, hp) => { tone(300 - hp * 40, t, 0.4, 0.35, 'sawtooth', out, 60); noise(t, 0.3, 0.6, 1800, 1, 'lowpass', 150); if (!hp) [60, 67, 72, 79].forEach((n, i) => tone(hz(n), t + 0.1 + i * 0.07, 0.4, 0.15, 'square', echo)); }),
    alarm: at((t) => [0, 1, 2].forEach((i) => tone(620, t + i * 0.2, 0.15, 0.13, 'square', out, 470))),
    fire: at((t, auto) => { tone(auto ? 210 : 170, t, 0.32, 0.8, 'sine', out, 38); noise(t, 0.28, 0.5, 2600, 0.6, 'lowpass', 200); }),
    land: at((t, s) => { noise(t, 0.06, 0.3, 900); tone(130, t, 0.1, 0.4, 'triangle', out, 80); const S = [0, 2, 4, 7, 9]; tone(hz(69 + S[s % 5] + 12 * Math.min(2, Math.floor(s / 5))), t, 0.3, 0.14, 'triangle', echo); }),
    o2: at((t, k) => tone(hz(84 + [0, 4, 7, 12][k % 4]), t, 0.09, 0.05)),
    letter: at((t) => [72, 79, 84, 91].forEach((n, i) => tone(hz(n), t + i * 0.06, 0.3, 0.13, 'square', echo))),
    splat: at((t) => { noise(t, 0.25, 0.6, 700, 2, 'lowpass', 120); tone(190, t, 0.35, 0.3, 'sawtooth', out, 55); }),
    deliver: at((t) => [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone(hz(n), t + i * 0.07, 0.5, 0.16, 'triangle', echo))),
    fresh: at((t) => [67, 72, 76].forEach((n, i) => tone(hz(n), t + i * 0.07, 0.35, 0.1, 'triangle', echo))),
  };
})();
