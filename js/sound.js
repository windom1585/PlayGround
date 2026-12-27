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

  timpani(freq, when = 0, dur = 0.5, vol = 0.16) {
    const ctx = this.ensure();
    if (!ctx) return;
    const out = this.fanfareBus || this.master;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(38, freq * 0.62), t + dur * 0.6);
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
    if (!this.fanfareBus || !this.ctx) { this.fanfareBus = null; return; }
    const bus = this.fanfareBus;
    this.fanfareBus = null;
    try {
      const t = this.ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0.0001, t, 0.03);
      setTimeout(() => { try { bus.disconnect(); } catch {} }, 320);
    } catch {
      try { bus.disconnect(); } catch {}
    }
  }

  fmBrass(freq, dur = 0.2, vol = 0.08, when = 0, opts = {}) {
    const ctx = this.ensure();
    if (!ctx) return;
    const out = this.fanfareBus || this.master;
    const t = ctx.currentTime + when;
    const bright = opts.bright ?? 3600;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(bright, t);
    filt.frequency.exponentialRampToValueAtTime(Math.max(700, bright * 0.42), t + Math.max(0.08, dur));
    filt.Q.value = 1.35;
    const g = ctx.createGain();
    const sawA = ctx.createOscillator();
    const sawB = ctx.createOscillator();
    const gainA = ctx.createGain();
    const gainB = ctx.createGain();
    const detune = opts.detune ?? 6;
    sawA.type = 'sawtooth';
    sawB.type = 'sawtooth';
    sawA.frequency.setValueAtTime(freq, t);
    sawB.frequency.setValueAtTime(freq, t);
    sawA.detune.setValueAtTime(-detune, t);
    sawB.detune.setValueAtTime(detune, t);
    gainA.gain.value = 0.55;
    gainB.gain.value = 0.55;
    sawA.connect(gainA).connect(filt);
    sawB.connect(gainB).connect(filt);
    filt.connect(g).connect(out);
    const attack = opts.attack ?? 0.005;
    const hold = Math.max(attack + 0.012, dur * 0.55);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    sawA.start(t);
    sawB.start(t);
    sawA.stop(t + dur + 0.05);
    sawB.stop(t + dur + 0.05);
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
    this.fanfareNoise(0.085, vol, 1700, when, 'highpass', 0.75, 0.0015);
    this.fanfareNoise(0.14, vol * 0.32, 900, when, 'bandpass', 0.9, 0.002);
  }

  cymbal(when = 0, dur = 1.35, vol = 0.1) {
    this.fanfareNoise(dur, vol, 5200, when, 'highpass', 0.65, 0.004);
    this.fanfareNoise(dur * 0.72, vol * 0.45, 8200, when, 'bandpass', 0.6, 0.004);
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

  /** Original full-size G1 fanfare: BPM128, 90s arcade FM brass, four-part arrangement. */
  g1Fanfare() {
    const ctx = this.ensure();
    if (!ctx) return;
    this.stopFanfare();
    this.quietCrowdForFanfare();
    const bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(this.master);
    this.fanfareBus = bus;

    const chord = (freqs, when, dur, vol, bright = 2300) => {
      for (const freq of freqs) {
        this.fmBrass(freq, dur, vol, when, { bright, detune: 7 });
      }
    };
    const melody = (notes, brightBase, detune = 6, attack = 0.004) => {
      for (const [freq, when, dur, vol] of notes) {
        this.fmBrass(freq, dur, vol, when, {
          bright: brightBase + Math.min(900, freq * 0.45),
          detune,
          attack,
        });
      }
    };

    // Section 1 (0.0-2.8s): brief silence, then an unaccompanied solo trumpet.
    melody([
      [466.16, 0.40, 0.22, 0.075],
      [587.33, 0.62, 0.18, 0.08],
      [698.46, 0.80, 0.34, 0.082],
      [587.33, 1.14, 0.16, 0.076],
      [698.46, 1.30, 0.16, 0.08],
      [783.99, 1.46, 0.16, 0.082],
      [932.33, 1.62, 0.44, 0.086],
      [880.00, 2.06, 0.14, 0.078],
      [783.99, 2.20, 0.14, 0.08],
      [698.46, 2.34, 0.14, 0.08],
      [783.99, 2.48, 0.14, 0.082],
      [880.00, 2.62, 0.16, 0.084],
    ], 4300, 5, 0.003);

    const BbChord = [58.27, 116.54, 146.83, 174.61, 233.08, 293.66, 349.23];
    const EbChord = [77.78, 116.54, 155.56, 196.00, 233.08, 311.13, 392.00];
    const FChord = [87.31, 130.81, 174.61, 220.00, 261.63, 349.23];
    const GmChord = [98.00, 146.83, 196.00, 233.08, 293.66, 392.00];

    // Section 2 (2.8-6.5s): low-mid brass avalanche, timpani and marching snare.
    chord(BbChord, 2.8125, 0.92, 0.050, 2300);
    chord(EbChord, 3.75, 0.90, 0.052, 2350);
    chord(BbChord, 4.6875, 0.92, 0.055, 2400);
    chord(FChord, 5.6953, 0.83, 0.058, 2450);
    melody([
      [698.46, 2.8125, 0.34, 0.082],
      [587.33, 3.1875, 0.20, 0.076],
      [698.46, 3.4219, 0.28, 0.080],
      [783.99, 3.75, 0.20, 0.080],
      [698.46, 3.9844, 0.20, 0.078],
      [622.25, 4.2188, 0.20, 0.078],
      [587.33, 4.4531, 0.20, 0.078],
      [698.46, 4.6875, 0.50, 0.084],
      [783.99, 5.2266, 0.20, 0.080],
      [698.46, 5.4609, 0.20, 0.080],
      [622.25, 5.6953, 0.20, 0.080],
      [587.33, 5.9297, 0.20, 0.080],
      [523.25, 6.1641, 0.20, 0.080],
      [587.33, 6.3984, 0.14, 0.082],
    ], 3800, 7, 0.004);
    const marchPattern = [0.072, 0.028, 0.05, 0.032];
    for (let i = 0; i < 16; i++) {
      this.snare(2.8125 + i * 0.234375, marchPattern[i % 4]);
    }
    this.cymbal(2.8125, 0.72, 0.07);
    const timpani2 = [
      [58.27, 2.8125, 0.38, 0.12], [77.78, 3.75, 0.34, 0.115],
      [58.27, 4.6875, 0.36, 0.125], [87.31, 5.6953, 0.38, 0.12],
      [58.27, 6.3984, 0.18, 0.105],
    ];
    for (const [freq, when, dur, vol] of timpani2) this.timpani(freq, when, dur, vol);

    // Section 3 (6.5-9.8s): snare roll and stepwise rising crescendo.
    chord(BbChord, 6.54, 0.47, 0.055, 2500);
    chord(FChord, 7.02, 0.47, 0.060, 2550);
    chord(BbChord, 7.50, 0.34, 0.063, 2600);
    chord(GmChord, 7.86, 0.26, 0.062, 2550);
    chord(BbChord, 8.12, 0.31, 0.066, 2650);
    chord(EbChord, 8.44, 0.53, 0.068, 2650);
    chord(FChord, 8.98, 0.82, 0.072, 2700);
    melody([
      [587.33, 6.54, 0.16, 0.078],
      [698.46, 6.70, 0.16, 0.080],
      [783.99, 6.86, 0.16, 0.082],
      [880.00, 7.02, 0.16, 0.084],
      [932.33, 7.18, 0.16, 0.086],
      [1046.50, 7.34, 0.16, 0.088],
      [1174.66, 7.50, 0.32, 0.090],
      [1174.66, 7.86, 0.13, 0.082],
      [1244.51, 7.99, 0.13, 0.084],
      [1396.91, 8.12, 0.29, 0.086],
      [1396.91, 8.44, 0.13, 0.080],
      [1567.98, 8.57, 0.13, 0.080],
      [1396.91, 8.70, 0.13, 0.082],
      [1244.51, 8.83, 0.13, 0.080],
      [1396.91, 8.96, 0.13, 0.082],
      [1567.98, 9.09, 0.13, 0.084],
      [1567.98, 9.22, 0.13, 0.082],
      [1396.91, 9.35, 0.16, 0.084],
      [1396.91, 9.53, 0.13, 0.084],
      [1567.98, 9.67, 0.13, 0.086],
    ], 4000, 7, 0.004);
    let rollT = 6.54;
    while (rollT < 9.78) {
      const progress = (rollT - 6.54) / 3.24;
      this.snare(rollT, 0.022 + progress * 0.06);
      rollT += 0.14 - progress * 0.075;
    }
    const timpani3 = [
      [58.27, 6.54, 0.32, 0.115], [87.31, 7.02, 0.28, 0.11],
      [58.27, 7.50, 0.26, 0.115], [98.00, 7.86, 0.22, 0.10],
      [58.27, 8.12, 0.26, 0.115], [77.78, 8.44, 0.30, 0.12],
      [87.31, 8.98, 0.34, 0.13],
    ];
    for (const [freq, when, dur, vol] of timpani3) this.timpani(freq, when, dur, vol);

    // Section 4 (9.8-12.5s): grand full-brass major cadence with crash cymbals.
    const finalShort = [58.27, 116.54, 146.83, 174.61, 233.08, 293.66, 349.23, 466.16, 587.33, 698.46, 932.33, 1174.66];
    const finalFull = [...finalShort, 1396.91];
    chord(finalShort, 9.82, 0.46, 0.050, 2600);
    melody([
      [1174.66, 9.82, 0.44, 0.086],
      [932.33, 9.82, 0.44, 0.068],
    ], 4400, 7, 0.004);
    this.snare(9.82, 0.09);
    this.cymbal(9.82, 0.90, 0.075);
    this.timpani(58.27, 9.82, 0.42, 0.14);

    chord(finalFull, 10.40, 1.78, 0.036, 2800);
    melody([
      [1174.66, 10.40, 1.78, 0.078],
      [1396.91, 10.40, 1.78, 0.064],
      [932.33, 10.40, 1.78, 0.062],
    ], 4400, 8, 0.004);
    this.snare(10.40, 0.085);
    this.cymbal(10.40, 2.00, 0.12);
    this.timpani(58.27, 10.40, 1.00, 0.18);

    setTimeout(() => {
      if (this.fanfareBus !== bus) return;
      try { bus.disconnect(); } catch {}
      this.fanfareBus = null;
    }, 12800);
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
