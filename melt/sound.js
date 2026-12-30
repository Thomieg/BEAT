// All made on the spot: a soft sizzle that grows with the heat, thick blops, a click for the knob.
let ac, out, siz, sg, sf, noise, on = true, next = 0, lastQ = 0; const ok = () => ac && ac.state === 'running';
function osc(f0, f1, len, vol, type = 'sine', att = .012) { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * .8); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0006, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .03); }
function nz(len, f, vol, q = 1, type = 'bandpass') { const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0006, t + len); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + len + .03); }
export const Sound = {
  unlock() {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { } ac = new A(); out = ac.createGain(); out.gain.value = on ? .8 : 0; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      siz = ac.createBufferSource(); siz.buffer = noise; siz.loop = true; sf = ac.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 5200; sf.Q.value = .5; sg = ac.createGain(); sg.gain.value = 0; siz.connect(sf); sf.connect(sg); sg.connect(out); siz.start(); }
    if (ac.state !== 'running') ac.resume().catch(() => { });
  },
  toggle() { on = !on; if (ac) out.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .03); return on; },
  pause(p) { if (ac) (p ? ac.suspend() : ac.resume()).catch(() => { }); },
  click() { if (ok()) { nz(.04, 2600, .3, 3); osc(190, 120, .06, .2); } },
  plop(r) { if (ok()) { osc(420 - r * 160, 130, .16, .3); nz(.08, 700, .1); } },
  melt(r) { if (ok()) { osc(150 - r * 30, 460 - r * 120, .32, .22); setTimeout(() => ok() && osc(360, 110, .3, .18), 170); nz(.3, 900, .12, 4); } },
  squish() { if (ok() && ac.currentTime > lastQ + .18) { lastQ = ac.currentTime; osc(120 + Math.random() * 60, 70, .2, .16); nz(.16, 500 + Math.random() * 400, .14, 5); } },
  heat(h, melt, dt) { if (!ok()) return; sg.gain.setTargetAtTime(h * h * .030 * (.6 + .4 * Math.sin(ac.currentTime * 3.1) * Math.sin(ac.currentTime * 7.7)), ac.currentTime, .2); if ((next -= dt) < 0) { next = .25 + Math.random() * 1.6 / (.2 + h * 1.5); if (h > .2 && Math.random() < .3 + melt) { const f = 140 + Math.random() * 170; osc(f, f * 2.1, .13, .05 + .07 * melt); } } },
};
