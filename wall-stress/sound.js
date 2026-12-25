// All sound is made here. The heart sounds are the beat: S1 and S2 always, S4 when the wall is stiff, S3 when the chamber is wide.
(() => {
  let ac, out, echo, on = true, nb; const hz = (m) => 440 * 2 ** ((m - 69) / 12), SC = [0, 2, 4, 7, 9];
  const tone = (f, t, d, v, type = 'sine', to = out, f2) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(to); o.start(t); o.stop(t + d + 0.02); };
  const noise = (t, d, v, f, f2, type = 'lowpass') => { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d); };
  const init = () => { if (ac) { ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); const k = ac.createDynamicsCompressor(); k.connect(ac.destination); out = ac.createGain(); out.gain.value = on ? 0.75 : 0; out.connect(k); echo = ac.createGain(); const d = ac.createDelay(), f = ac.createGain(); d.delayTime.value = 0.21; f.gain.value = 0.28; echo.connect(out); echo.connect(d); d.connect(f).connect(d); f.connect(out); document.addEventListener('visibilitychange', () => (document.hidden ? ac.suspend() : ac.resume())); };
  const at = (f) => (...a) => { if (!ac || !on) return; try { f(ac.currentTime, ...a); } catch { /* sound is optional */ } };
  const run = (t, ns, gap, v = 0.13, type = 'triangle') => ns.forEach((n, i) => tone(hz(n), t + i * gap, 0.4, v, type, echo));
  window.SOUND = {
    init, set(v) { on = v; if (out) out.gain.value = v ? 0.75 : 0; },
    s1: at((t, strong) => { tone(74, t, 0.17, strong ? 0.95 : 0.6, 'sine', out, 40); if (strong) noise(t, 0.12, 0.3, 700, 120); }), s2: at((t) => tone(98, t, 0.1, 0.38, 'sine', out, 60)), s3: at((t) => tone(52, t, 0.11, 0.42, 'sine', out, 36)), s4: at((t) => tone(60, t, 0.08, 0.42, 'sine', out, 48)),
    coin: at((t, n) => { const k = Math.min(n, 24); tone(hz(72 + SC[k % 5] + 12 * Math.floor(k / 5) * 0.999 | 0), t, 0.16, 0.07, 'triangle', echo); }),
    brick: at((t) => { for (let i = 0; i < 9; i++) { tone(hz(57 + SC[i % 5] + 12 * Math.floor(i / 5)), t + i * 0.034, 0.07, 0.09, 'square'); noise(t + i * 0.034, 0.03, 0.16, 2600); } tone(120, t + 0.32, 0.16, 0.5, 'sine', out, 60); }),
    creak: at((t, p) => tone(110 + p * 190, t, 0.07, 0.07, 'sawtooth', out, 95 + p * 170)),
    snap: at((t, p) => { tone(210 + p * 100, t, 0.3, 0.45, 'triangle', out, 70); tone(420, t + 0.06, 0.2, 0.16, 'sine', echo, 640); }),
    strong: at((t, n) => { const k = Math.min(n, 14); run(t, [64 + SC[k % 5] + 12 * Math.floor(k / 5)], 0, 0.16); }), miss: at((t) => tone(150, t, 0.1, 0.1, 'triangle', out, 110)),
    buy: at((t) => run(t, [67, 72, 76, 79], 0.055)), trick: at((t) => run(t, [64, 61, 57], 0.12, 0.13, 'square')), poor: at((t) => tone(130, t, 0.13, 0.17, 'square', out, 100)),
    warn: at((t) => { tone(392, t, 0.2, 0.12, 'square', echo); tone(311, t + 0.17, 0.3, 0.12, 'square', echo); }), good: at((t) => run(t, [67, 71, 74], 0.08)),
    clot: at((t) => [0, 1, 2, 3].forEach((i) => tone(680, t + i * 0.14, 0.1, 0.13, 'square', out, 500))), caught: at((t) => { noise(t, 0.15, 0.5, 1500, 200); run(t, [76, 81, 88], 0.05); }),
    tear: at((t) => { noise(t, 0.7, 0.8, 2400, 90); tone(160, t, 0.7, 0.5, 'sawtooth', out, 35); }), flip: at((t) => { tone(500, t, 1.1, 0.25, 'sine', echo, 90); }), lose: at((t) => run(t, [62, 58, 55, 50], 0.24, 0.16)), win: at((t) => run(t, [60, 64, 67, 72, 76, 79, 84], 0.09, 0.15)),
  };
})();
