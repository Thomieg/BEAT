// Shared sound for the strip games: everything is synthesized with Web Audio.
// tone() and noise() are the building blocks; the groove is a quiet loop that fills in as the streak grows.

export interface ToneOpts { type?: OscillatorType; to?: number; vol?: number; at?: number; rel?: number; wet?: boolean }
export interface NoiseOpts { type?: BiquadFilterType; f?: number; to?: number; q?: number; vol?: number; wet?: boolean }

export interface GrooveStyle {
  bpm: number;
  /** Bass note + four chord tones (MIDI) per two bars */
  chords: number[][];
  lead: OscillatorType;
  /** 16-step pattern: which chord tone the lead plays, -1 = rest */
  pattern: number[];
  swing?: number;
}

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

export function createSound(o: { muted: boolean; music: boolean; groove: GrooveStyle }) {
  let ac: AudioContext | null = null, out: GainNode, verb: GainNode, bus: GainNode, lp: BiquadFilterNode, nb: AudioBuffer;
  let muted = o.muted, music = o.music, level = 0, calm = true, playing = false, next = 0, step = 0;
  const G = o.groove;

  function init() {
    try {
      if (!ac) {
        ac = new AudioContext();
        const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.connect(ac.destination);
        out = ac.createGain(); out.gain.value = .9; out.connect(comp);
        const len = ac.sampleRate * 1.6, ir = ac.createBuffer(2, len, ac.sampleRate);
        for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
        const cv = ac.createConvolver(); cv.buffer = ir; verb = ac.createGain(); verb.gain.value = .22; verb.connect(cv).connect(comp);
        nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6000;
        bus = ac.createGain(); bus.gain.value = 0; bus.connect(lp); lp.connect(out);
        const w = ac.createGain(); w.gain.value = .5; lp.connect(w).connect(verb);
        next = ac.currentTime + .1; setInterval(tick, 50);
      }
      if (ac.state === 'suspended') void ac.resume();
    } catch { ac = null; }
  }
  function tone(f: number, t0: number, dur: number, p: ToneOpts = {}, dest?: AudioNode, abs = false) {
    if (muted || !ac) return;
    const t = abs ? t0 : ac.currentTime + t0, os = ac.createOscillator(), g = ac.createGain(), v = p.vol ?? .08, at = p.at ?? .004;
    os.type = p.type || 'sine'; os.frequency.setValueAtTime(f, t); if (p.to) os.frequency.exponentialRampToValueAtTime(p.to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.setValueAtTime(v, t + Math.max(at, dur - (p.rel ?? .03))); g.gain.linearRampToValueAtTime(0, t + dur);
    os.connect(g); g.connect(dest ?? out); if (p.wet) g.connect(verb); os.start(t); os.stop(t + dur + .02);
  }
  function noise(t0: number, dur: number, p: NoiseOpts = {}, dest?: AudioNode, abs = false) {
    if (muted || !ac) return;
    const t = abs ? t0 : ac.currentTime + t0, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = nb; fl.type = p.type || 'bandpass'; fl.frequency.setValueAtTime(p.f || 1000, t); if (p.to) fl.frequency.exponentialRampToValueAtTime(p.to, t + dur); fl.Q.value = p.q ?? 1;
    g.gain.setValueAtTime(p.vol ?? .1, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(fl).connect(g).connect(dest ?? out); if (p.wet) g.connect(verb); s.start(t, Math.random()); s.stop(t + dur + .02);
  }
  function tick() {
    if (!ac) return;
    const on = playing && music && !muted && !document.hidden;
    bus.gain.setTargetAtTime(on ? .55 : 0, ac.currentTime, .15);
    lp.frequency.setTargetAtTime(calm ? 6000 : 620, ac.currentTime, .25);
    if (!on) { next = Math.max(next, ac.currentTime + .05); return; }
    while (next < ac.currentTime + .16) {
      const S = 60 / G.bpm / 4, b = step % 16, bar = step >> 4, c = G.chords[(bar >> 1) % G.chords.length], t = next + (b % 2 ? S * (G.swing ?? 0) : 0);
      if (b === 0 || b === 8 || (b === 10 && level > 0)) tone(120, t, .16, { to: 42, vol: .3 }, bus, true);
      if (b === 4 || b === 12) noise(t, .1, { type: 'highpass', f: 1800, vol: level > 0 ? .06 : .03 }, bus, true);
      if (b === 0 || b === 6 || b === 8 || b === 14) tone(hz(c[0]), t, .22, { type: 'triangle', vol: .13, rel: .12 }, bus, true);
      if (b === 0 && bar % 2 === 0) for (const n of c.slice(1)) tone(hz(n), t, S * 30, { type: 'triangle', vol: .018, at: .4, rel: 1 }, bus, true);
      const p = G.pattern[(b + (bar % 2) * 16) % G.pattern.length];
      if (p >= 0 && (level > 0 || b % 4 === 0)) tone(hz(c[1 + (p % 4)] + 12 * (p >> 2)), t, .2, { type: G.lead, vol: .032, rel: .16, wet: true }, bus, true);
      if (level > 1 && b % 2 === 0) noise(t, .035, { type: 'highpass', f: 7000, vol: b % 4 === 2 ? .06 : .03 }, bus, true);
      if (level > 2 && b % 4 === 2) tone(hz(c[3] + 12), t, .07, { type: 'square', vol: .012, wet: true }, bus, true);
      next += S; step++;
    }
  }
  return {
    init, tone, noise,
    get muted() { return muted; },
    setMuted(v: boolean) { muted = v; },
    setMusic(v: boolean) { music = v; },
    /** The groove runs only while playing; it gets busier with level (0 to 3) and muffled when not calm */
    groove(p: { playing?: boolean; level?: number; calm?: boolean }) { playing = p.playing ?? playing; level = p.level ?? level; calm = p.calm ?? calm; },
  };
}
export type Sound = ReturnType<typeof createSound>;
