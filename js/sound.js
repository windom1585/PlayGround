// 蒼穹のターフ — tiny WebAudio sound engine (no assets required)

class SoundEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.crowd = null;
    this.fanfareBus = null;
  }

  ensure() {
    if (!this.enabled) return null;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.55;
        this.master.connect(this.ctx.destination);
        const len = this.ctx.sampleRate * 2;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this.noiseBuffer = buf;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    } catch {
      return null;
    }
  }

  setEnabled(v) {
    this.enabled = !!v;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.enabled ? 0.55 : 0, this.ctx.currentTime, 0.04);
    }
    if (!this.enabled) {
      this.stopFanfare();
      this.stopCrowd();
    }
  }

  tone(freq, dur = 0.12, type = 'sine', vol = 0.18, when = 0, slideTo = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  noise(dur = 0.08, vol = 0.12, freq = 900, q = 0.8, when = 0, type = 'bandpass') {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.setValueAtTime(freq, t);
    filt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt).connect(g).connect(this.master);
    src.start(t, Math.random() * 1.2, dur + 0.04);
  }

  click() {
    this.tone(720, 0.05, 'triangle', 0.08, 0, 520);
  }

  select() {
    this.tone(520, 0.06, 'sine', 0.09, 0, 760);
  }

  beep(high = false) {
    this.tone(high ? 880 : 520, high ? 0.28 : 0.14, 'square', high ? 0.12 : 0.09);
  }

  gate() {
    this.noise(0.22, 0.2, 420, 0.7, 0, 'lowpass');
    this.tone(180, 0.22, 'sawtooth', 0.1, 0, 90);
  }

  hoof(intensity = 1) {
    this.noise(0.055, 0.055 * intensity, 240 + Math.random() * 160, 0.9, 0, 'lowpass');
    this.noise(0.03, 0.025 * intensity, 1400 + Math.random() * 600, 1.2);
  }

  boost() {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer) return;
    try {
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.Q.value = 1.1;
      filt.frequency.setValueAtTime(520, t);
      filt.frequency.exponentialRampToValueAtTime(1950, t + 0.18);
      filt.frequency.exponentialRampToValueAtTime(720, t + 0.42);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.17, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);
      src.connect(filt).connect(g).connect(this.master);
      src.start(t, Math.random() * 1.0, 0.5);
    } catch {}
  }

  cheer() {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer) return;
    try {
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.Q.value = 0.55;
      filt.frequency.setValueAtTime(520, t);
      filt.frequency.exponentialRampToValueAtTime(1280, t + 0.35);
      filt.frequency.exponentialRampToValueAtTime(680, t + 1.75);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.27, t + 0.22);
      g.gain.setValueAtTime(0.24, t + 0.65);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.15);
      src.connect(filt).connect(g).connect(this.master);
      src.start(t, Math.random() * 0.8);
      src.stop(t + 2.25);
    } catch {}
  }

  startCrowd() {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer || this.crowd) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 520;
      filt.Q.value = 0.45;
      const g = ctx.createGain();
      g.gain.value = 0.0001;
      src.connect(filt).connect(g).connect(this.master);
      src.start();
      this.crowd = { src, g, filt };
    } catch { this.crowd = null; }
  }

  setCrowd(level) {
    if (!this.crowd || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.crowd.g.gain.setTargetAtTime(Math.max(0.0001, level * 0.16), t, 0.25);
    this.crowd.filt.frequency.setTargetAtTime(420 + level * 520, t, 0.3);
  }

  stopCrowd() {
    if (!this.crowd || !this.ctx) { this.crowd = null; return; }
    const { src, g } = this.crowd;
    try {
      g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.15);
      src.stop(this.ctx.currentTime + 0.8);
    } catch {}
    this.crowd = null;
  }

  brass(freq, dur = 0.2, vol = 0.08, when = 0, opts = {}) {
    const ctx = this.ensure();
    if (!ctx) return;
    const out = this.fanfareBus || this.master;
    const t = ctx.currentTime + when;
    const bright = opts.bright ?? 2300;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(bright, t);
    filt.frequency.exponentialRampToValueAtTime(Math.max(650, bright * 0.52), t + Math.max(0.08, dur));
    filt.Q.value = 1.1;
    const g = ctx.createGain();
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const gainA = ctx.createGain();
    const gainB = ctx.createGain();
    oscA.type = 'sawtooth';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(freq, t);
    oscB.frequency.setValueAtTime(freq, t);
    oscA.detune.setValueAtTime(-4, t);
    oscB.detune.setValueAtTime(5, t);
    gainA.gain.value = 0.58;
    gainB.gain.value = 0.82;
    oscA.connect(gainA).connect(filt);
    oscB.connect(gainB).connect(filt);
    filt.connect(g).connect(out);
    const attack = Math.min(0.02, Math.max(0.008, dur * 0.14));
    const hold = Math.max(attack + 0.012, dur * 0.68);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    oscA.start(t);
    oscB.start(t);
    oscA.stop(t + dur + 0.06);
    oscB.stop(t + dur + 0.06);
  }

  timpani(freq, when = 0, dur = 0.5, vol = 0.16, opts = {}) {
    const ctx = this.ensure();
    if (!ctx) return;
    const out = this.fanfareBus || this.master;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = opts.sine ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    const drop = opts.pitchDrop ?? 0.62;
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * drop), t + dur * (opts.sine ? 0.4 : 0.6));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.05);
    if (!this.noiseBuffer) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(190, t);
      filt.frequency.exponentialRampToValueAtTime(70, t + 0.1);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.exponentialRampToValueAtTime(vol * 0.38, t + 0.006);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      src.connect(filt).connect(ng).connect(out);
      src.start(t, Math.random() * 0.5, 0.16);
    } catch {}
  }

  stopFanfare() {
    const nodes = this.fanfareNodes;
    this.fanfareNodes = null;
    if (!this.fanfareBus || !this.ctx) {
      this.fanfareBus = null;
      if (nodes) for (const node of nodes) { try { node.disconnect(); } catch {} }
      return;
    }
    const bus = this.fanfareBus;
    this.fanfareBus = null;
    try {
      const t = this.ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0.0001, t, 0.03);
      setTimeout(() => {
        try { bus.disconnect(); } catch {}
        if (nodes) for (const node of nodes) { try { node.disconnect(); } catch {} }
      }, 320);
    } catch {
      try { bus.disconnect(); } catch {}
      if (nodes) for (const node of nodes) { try { node.disconnect(); } catch {} }
    }
  }

  fmBrass(freq, dur = 0.2, vol = 0.08, when = 0, opts = {}) {
    const ctx = this.ensure();
    if (!ctx) return;
    const out = this.fanfareBus || this.master;
    const t = ctx.currentTime + when;
    const lead = !!opts.lead;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    if (lead) {
      // Trumpet "pa!" envelope: open fast from 450Hz to 2600Hz, then settle near 1700Hz.
      filt.frequency.setValueAtTime(450, t);
      filt.frequency.exponentialRampToValueAtTime(2600, t + 0.045);
      const settle = t + Math.max(0.1, Math.min(0.3, dur * 0.5));
      filt.frequency.exponentialRampToValueAtTime(1700, settle);
      filt.Q.value = 1.15;
    } else {
      const cutoff = Math.min(1200, opts.cutoff ?? 1200);
      filt.frequency.setValueAtTime(cutoff, t);
      filt.frequency.exponentialRampToValueAtTime(
        Math.max(700, cutoff * 0.78),
        t + Math.max(0.12, Math.min(dur, 0.5)),
      );
      filt.Q.value = 0.9;
    }
    const g = ctx.createGain();
    const sawA = ctx.createOscillator();
    const sawB = ctx.createOscillator();
    const gainA = ctx.createGain();
    const gainB = ctx.createGain();
    const detune = opts.detune ?? 7;
    sawA.type = 'sawtooth';
    sawB.type = 'sawtooth';
    sawA.frequency.setValueAtTime(freq, t);
    sawB.frequency.setValueAtTime(freq, t);
    sawA.detune.setValueAtTime(-detune, t);
    sawB.detune.setValueAtTime(detune, t);
    gainA.gain.value = lead ? 0.5 : 0.42;
    gainB.gain.value = lead ? 0.5 : 0.42;
    sawA.connect(gainA).connect(filt);
    sawB.connect(gainB).connect(filt);
    filt.connect(g).connect(out);
    const attack = opts.attack ?? 0.008;
    const hold = Math.max(attack + 0.012, dur * 0.62);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    sawA.start(t);
    sawB.start(t);
    sawA.stop(t + dur + 0.05);
    sawB.stop(t + dur + 0.05);
    if (opts.vibrato) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(5.2, t);
      depth.gain.setValueAtTime(0.0001, t);
      const vibStart = t + dur * 0.45;
      depth.gain.setValueAtTime(0.0001, vibStart);
      depth.gain.linearRampToValueAtTime(9, vibStart + Math.min(0.25, dur * 0.2));
      lfo.connect(depth);
      depth.connect(sawA.detune);
      depth.connect(sawB.detune);
      lfo.start(t);
      lfo.stop(t + dur + 0.05);
    }
  }

  fanfareNoise(dur = 0.08, vol = 0.1, freq = 1800, when = 0, type = 'highpass', q = 0.7, attack = 0.002) {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer) return;
    const out = this.fanfareBus || this.master;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.setValueAtTime(freq, t);
    filt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt).connect(g).connect(out);
    src.start(t, Math.random() * 1.4, dur + 0.05);
  }

  snare(when = 0, vol = 0.08) {
    this.fanfareNoise(0.085, vol, 1500, when, 'bandpass', 0.65, 0.0015);
  }

  cymbal(when = 0, dur = 1.35, vol = 0.1) {
    this.fanfareNoise(dur, vol, 4500, when, 'highpass', 0.65, 0.004);
    this.fanfareNoise(dur * 0.72, vol * 0.45, 8200, when, 'bandpass', 0.6, 0.004);
  }

  fanfareImpulse() {
    const ctx = this.ctx;
    if (this.fanfareIR && this.fanfareIR.sampleRate === ctx.sampleRate) return this.fanfareIR;
    const seconds = 1.8;
    const len = Math.floor(ctx.sampleRate * seconds);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const decay = Math.pow(1 - t, 2.8);
        data[i] = (Math.random() * 2 - 1) * decay;
      }
    }
    this.fanfareIR = ir;
    return ir;
  }

  quietCrowdForFanfare() {
    if (!this.crowd || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const gain = this.crowd.g.gain;
      // Let the roar swell for an instant, then pull it down across ~0.38s
      // so the solo trumpet enters out of a short, dramatic hush.
      gain.cancelScheduledValues(t);
      gain.setValueAtTime(0.0001, t);
      gain.exponentialRampToValueAtTime(0.026, t + 0.04);
      gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    } catch { /* ignore */ }
  }

  /** Full-size G1 fanfare: Bb major, BPM114, 22 beats, exact score + stadium reverb. */
  g1Fanfare() {
    const ctx = this.ensure();
    if (!ctx) return;
    this.stopFanfare();
    this.quietCrowdForFanfare();

    const beat = 60 / 114;
    const timeAt = (b) => b * beat;

    // Fanfare bus: dry + stereo convolution reverb (~27% wet) into a bus compressor.
    const bus = ctx.createGain();
    bus.gain.value = 1;
    const dry = ctx.createGain();
    dry.gain.value = 0.73;
    const wet = ctx.createGain();
    wet.gain.value = 0.27;
    const convolver = ctx.createConvolver();
    convolver.buffer = this.fanfareImpulse();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.006;
    comp.release.value = 0.22;
    bus.connect(dry).connect(comp);
    bus.connect(convolver).connect(wet).connect(comp);
    comp.connect(this.master);
    this.fanfareBus = bus;
    this.fanfareNodes = [dry, wet, convolver, comp];

    const PITCH = {
      Eb2: 77.78, F2: 87.31, G2: 98.00, Gb2: 92.50, Ab2: 103.83, Bb2: 116.54,
      C3: 130.81, Db3: 138.59, D3: 146.83, Eb3: 155.56, F3: 174.61, G3: 196.00, A3: 220.00, Bb3: 233.08,
      C4: 261.63, Db4: 277.18, D4: 293.66, Eb4: 311.13, F4: 349.23, Gb4: 369.99, Ab4: 415.30, Bb4: 466.16,
      C5: 523.25, D5: 587.33, Eb5: 622.25, F5: 698.46, Gb5: 739.99, G5: 783.99, Ab5: 830.61, Bb5: 932.33,
    };
    const Bb1 = 58.27, G1 = 49.00, Eb1 = 38.89, F1 = 43.65, Gb1 = 46.25, Ab1 = 51.91;

    // Part A - lead trumpet: exact startBeat / durationBeat score.
    const lead = [
      // Solo intro (0.0-5.5 beats), complete rest at 5.5-6.0.
      [0.00, 0.22, 'F4'], [0.25, 0.22, 'F4'], [0.50, 0.22, 'F4'], [0.75, 1.20, 'Bb4'],
      [2.00, 0.45, 'D5'], [2.50, 0.45, 'F5'], [3.00, 0.70, 'Eb5'], [3.75, 0.22, 'D5'],
      [4.00, 1.45, 'C5'],
      // Full brass joins (6.0-13.5 beats).
      [6.00, 0.70, 'D5'], [6.75, 0.22, 'Eb5'], [7.00, 0.95, 'F5'], [8.00, 0.70, 'G5'],
      [8.75, 0.22, 'F5'], [9.00, 0.95, 'D5'], [10.00, 0.70, 'Eb5'], [10.75, 0.22, 'D5'],
      [11.00, 0.45, 'C5'], [11.50, 0.45, 'D5'], [12.00, 1.50, 'F5'],
      // Climax with triplets (14.0-18.0 beats).
      [14.00, 0.90, 'Gb5'], [15.00, 0.30, 'Gb5'], [15.33, 0.30, 'Gb5'], [15.66, 0.30, 'Gb5'],
      [16.00, 0.90, 'Ab5'], [17.00, 0.30, 'Ab5'], [17.33, 0.30, 'Ab5'], [17.66, 0.30, 'Ab5'],
      // Finale (18.0-22.0 beats).
      [18.00, 0.60, 'Bb5'], [18.75, 0.22, 'Bb5'], [19.00, 3.00, 'Bb5', { vibrato: true }],
    ];
    for (const [start, dur, name, opts] of lead) {
      const solo = start < 6;
      const vol = solo ? 0.115 : (start >= 14 ? 0.112 : 0.105);
      this.fmBrass(PITCH[name], dur * beat, vol, timeAt(start), {
        lead: true,
        detune: 7,
        vibrato: !!(opts && opts.vibrato),
      });
    }

    // Part B - mid/low brass chords (silent during solo, enters at beat 6).
    const chords = [
      [6.00, 1.95, ['Bb2', 'F3', 'Bb3', 'D4'], 0.058],
      [8.00, 1.95, ['G2', 'D3', 'Bb3', 'D4'], 0.058],
      [10.00, 1.95, ['Eb2', 'Bb2', 'G3', 'Bb3'], 0.058],
      [12.00, 1.60, ['F2', 'C3', 'A3', 'C4'], 0.058],
      [14.00, 1.95, ['Gb2', 'Db3', 'Bb3', 'Db4'], 0.060],
      [16.00, 1.95, ['Ab2', 'Eb3', 'C4', 'Eb4'], 0.060],
      [18.00, 0.60, ['Bb2', 'F3', 'Bb3', 'D4', 'F4'], 0.050],
      [18.75, 0.22, ['Bb2', 'F3', 'Bb3', 'D4', 'F4'], 0.050],
      [19.00, 3.00, ['Bb2', 'F3', 'Bb3', 'D4', 'F4', 'Bb4'], 0.042],
    ];
    for (const [start, dur, names, vol] of chords) {
      for (const name of names) {
        this.fmBrass(PITCH[name], dur * beat, vol, timeAt(start), {
          lead: false,
          cutoff: 1200,
          detune: 5,
        });
      }
    }

    // Part C - timpani on strong beats with each chord's root.
    const timpani = [
      [6.00, Bb1, 0.50, 0.16],
      [8.00, G1, 0.50, 0.16],
      [10.00, Eb1, 0.55, 0.17],
      [12.00, F1, 0.50, 0.16],
      [14.00, Gb1, 0.55, 0.17],
      [16.00, Ab1, 0.55, 0.17],
      [18.00, Bb1, 0.38, 0.16],
      [19.00, Bb1, 1.10, 0.20],
    ];
    for (const [start, freq, dur, vol] of timpani) {
      this.timpani(freq, timeAt(start), dur, vol, { sine: true, pitchDrop: 0.94 });
    }

    // Marching snare, restrained from beat 6.0 to 13.5.
    for (let b = 6.0; b < 13.5; b += 0.5) {
      const onBeat = Math.abs(b - Math.round(b)) < 0.001;
      this.snare(timeAt(b), onBeat ? 0.040 : 0.022);
    }

    // Crescendo rolls: 13.5-14.0 and 14.5-18.0.
    for (let b = 13.5; b < 14.0;) {
      const progress = (b - 13.5) / 0.5;
      this.snare(timeAt(b), 0.020 + progress * 0.035);
      b += 0.11 - progress * 0.04;
    }
    for (let b = 14.5; b < 18.0;) {
      const progress = (b - 14.5) / 3.5;
      this.snare(timeAt(b), 0.024 + progress * 0.060);
      b += 0.16 - progress * 0.09;
    }

    // Crash cymbals: light at 14.0, bright flourish at the 19.0 finale.
    this.cymbal(timeAt(14.0), 1.10, 0.050);
    this.cymbal(timeAt(19.0), 2.00, 0.120);

    setTimeout(() => {
      if (this.fanfareBus !== bus) return;
      try { bus.disconnect(); } catch {}
      for (const node of this.fanfareNodes || []) { try { node.disconnect(); } catch {} }
      this.fanfareNodes = null;
      this.fanfareBus = null;
    }, 14000);
  }

  /** Standard race-day post fanfare for non-G1 races. */
  standardPostFanfare() {
    const ctx = this.ensure();
    if (!ctx) return;
    this.stopFanfare();
    const bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(this.master);
    this.fanfareBus = bus;

    // Three rising triadic calls (Bb - Eb - F) resolving into a broad Bb major chord.
    const lead = [
      [466.16, 0.00, 0.115, 0.105], [466.16, 0.13, 0.115, 0.105], [466.16, 0.26, 0.115, 0.105],
      [587.33, 0.40, 0.30, 0.115],
      [622.25, 0.72, 0.115, 0.105], [622.25, 0.85, 0.115, 0.105], [622.25, 0.98, 0.115, 0.105],
      [783.99, 1.12, 0.30, 0.12],
      [698.46, 1.44, 0.115, 0.105], [698.46, 1.57, 0.115, 0.105], [698.46, 1.70, 0.115, 0.105],
      [932.33, 1.84, 0.28, 0.10],
      [932.33, 2.14, 0.78, 0.095],
    ];
    for (const [freq, when, dur, vol] of lead) {
      this.brass(freq, dur, vol, when, { bright: 2500 });
    }

    const harmony = [
      // Bb
      [233.08, 0.40, 0.31, 0.06], [349.23, 0.40, 0.31, 0.045],
      // Eb
      [311.13, 1.12, 0.31, 0.06], [466.16, 1.12, 0.31, 0.042],
      // F
      [349.23, 1.84, 0.29, 0.06], [440.00, 1.84, 0.29, 0.045],
      // Final Bb major spread
      [116.54, 2.14, 0.80, 0.075], [174.61, 2.14, 0.80, 0.06],
      [233.08, 2.14, 0.80, 0.062], [293.66, 2.14, 0.80, 0.052],
      [349.23, 2.14, 0.80, 0.048], [466.16, 2.14, 0.80, 0.04],
    ];
    for (const [freq, when, dur, vol] of harmony) {
      this.brass(freq, dur, vol, when, { bright: 1350 });
    }

    this.timpani(116.54, 0.40, 0.42, 0.15);
    this.timpani(77.78, 1.12, 0.42, 0.15);
    this.timpani(87.31, 1.84, 0.34, 0.14);
    this.timpani(116.54, 2.14, 0.88, 0.19);

    setTimeout(() => {
      if (this.fanfareBus !== bus) return;
      try { bus.disconnect(); } catch {}
      this.fanfareBus = null;
    }, 3600);
  }

  postFanfare(isG1 = true) {
    if (isG1) this.g1Fanfare();
    else this.standardPostFanfare();
  }

  fanfare(win = false) {
    const notes = win ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568] : [392, 523.25, 659.25, 783.99];
    notes.forEach((f, i) => {
      this.tone(f, win ? 0.34 : 0.26, 'triangle', 0.14, i * 0.13);
      this.tone(f / 2, win ? 0.34 : 0.26, 'sine', 0.07, i * 0.13);
    });
    if (win) {
      this.tone(1046.5, 0.9, 'triangle', 0.12, notes.length * 0.13);
      this.tone(1318.5, 0.9, 'sine', 0.08, notes.length * 0.13);
    }
  }

  playUiSequence(notes) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const schedule = () => {
      if (!this.enabled) return;
      for (const note of notes) {
        this.tone(note.freq, note.dur, note.type, note.vol, note.when);
      }
    };
    if (ctx.state !== 'running' && typeof ctx.resume === 'function') {
      try {
        ctx.resume().then(schedule).catch(() => {});
      } catch { /* ignore */ }
      return;
    }
    schedule();
  }

  training() {
    this.playUiSequence([
      { freq: 523.25, dur: 0.16, type: 'triangle', vol: 0.055, when: 0 },
      { freq: 659.25, dur: 0.16, type: 'triangle', vol: 0.06, when: 0.085 },
      { freq: 783.99, dur: 0.25, type: 'sine', vol: 0.065, when: 0.17 },
    ]);
  }

  rest() {
    this.playUiSequence([
      { freq: 349.23, dur: 0.42, type: 'sine', vol: 0.06, when: 0 },
      { freq: 440, dur: 0.46, type: 'sine', vol: 0.055, when: 0.03 },
      { freq: 220, dur: 0.38, type: 'triangle', vol: 0.022, when: 0.03 },
    ]);
  }

  facilityUpgrade() {
    this.playUiSequence([
      { freq: 523.25, dur: 0.18, type: 'triangle', vol: 0.055, when: 0 },
      { freq: 659.25, dur: 0.18, type: 'triangle', vol: 0.06, when: 0.09 },
      { freq: 783.99, dur: 0.2, type: 'triangle', vol: 0.062, when: 0.18 },
      { freq: 1046.5, dur: 0.36, type: 'sine', vol: 0.065, when: 0.29 },
    ]);
  }

  win() {
    this.fanfare(true);
  }

  lose() {
    this.tone(392, 0.2, 'sine', 0.1, 0);
    this.tone(329.6, 0.32, 'sine', 0.1, 0.18);
  }
}

export const sound = new SoundEngine();
