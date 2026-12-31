// 蒼穹のターフ — tiny WebAudio sound engine (no assets required)

class SoundEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.crowd = null;
    this.crowdLevel = 0;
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
    this.crowdLevel = level;
    this.crowd.g.gain.cancelScheduledValues(t);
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

  quietCrowdForFanfare(returnAt = null) {
    if (!this.crowd || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const gain = this.crowd.g.gain;
      // Let the roar swell for an instant, then pull it down across ~0.38s.
      gain.cancelScheduledValues(t);
      gain.setValueAtTime(0.0001, t);
      gain.exponentialRampToValueAtTime(0.026, t + 0.04);
      gain.exponentialRampToValueAtTime(0.0001, t + 0.38);

      if (returnAt != null) {
        const level = this.crowdLevel > 0 ? this.crowdLevel : 0.18;
        gain.setTargetAtTime(Math.max(0.0001, level * 0.16), t + returnAt, 0.25);
        this.crowd.filt.frequency.setTargetAtTime(420 + level * 520, t + returnAt, 0.3);
      }
    } catch { /* ignore */ }
  }

  /** Original arcade-brass G1 fanfare: Kanto / classic score. */
  g1Fanfare() {
    const ctx = this.ensure();
    if (!ctx) return;
    this.stopFanfare();

    const beat = 60 / 118;
    const actualEnd = (12.25 * beat) + 1.80 + 0.50;
    this.quietCrowdForFanfare(actualEnd);


    const bus = ctx.createGain();
    bus.gain.value = 1;
    const convolver = ctx.createConvolver();
    convolver.buffer = this.fanfareImpulse();
    const dry = ctx.createGain();
    dry.gain.value = 0.78;
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    bus.connect(dry).connect(this.master);
    bus.connect(convolver).connect(wet).connect(this.master);
    this.fanfareBus = bus;
    this.fanfareNodes = [dry, wet, convolver];

    const P = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25, 587.33, 659.25, 698.46, 783.99, 880.00];
    const lead = [
      [0, 0.24, 5], [0.50, 0.24, 5], [1.0, 0.42, 7], [1.5, 0.55, 9],
      [2.25, 0.22, 8], [2.75, 0.22, 7], [3.25, 0.55, 9],
      [4.0, 0.42, 10], [4.75, 0.22, 9], [5.25, 0.22, 8], [5.75, 0.75, 11],
      [7.0, 0.32, 7], [7.5, 0.32, 9], [8.0, 0.32, 10], [8.5, 0.70, 12],
      [9.5, 0.55, 11], [10.25, 0.28, 10], [10.75, 0.28, 9], [11.25, 1.10, 12],
    ];
    const chords = [
      [2.25, 1.20, [0, 2, 5, 7]], [4.0, 1.20, [2, 4, 7, 9]],
      [7.0, 1.25, [1, 3, 6, 8]], [9.5, 1.25, [2, 5, 7, 10]],
      [11.25, 1.10, [0, 3, 5, 7, 11]],
    ];

    for (const [start, dur, pitchIndex] of lead) {
      this.brass(P[pitchIndex], dur * beat, start < 2.25 ? 0.095 : 0.105, start * beat, {
        bright: 2350,
        cutoff: 2100,
      });
    }
    for (const [start, dur, indexes] of chords) {
      for (const index of indexes) {
        this.brass(P[index], dur * beat, 0.050, start * beat, {
          bright: 1500,
          cutoff: 1250,
        });
      }
    }
    for (let b = 0.5; b < 12.3; b += 2.0) this.snare(b * beat, b < 8 ? 0.026 : 0.042);
    this.timpani(130.81, 2.25 * beat, 0.65, 0.15);
    this.timpani(146.83, 7.0 * beat, 0.65, 0.16);
    this.timpani(130.81, 11.25 * beat, 1.15, 0.20);
    this.cymbal(8.5 * beat, 1.20, 0.055);
    this.cymbal(11.25 * beat, 1.80, 0.115);

    setTimeout(() => {
      if (this.fanfareBus !== bus) return;
      try { bus.disconnect(); } catch {}
      for (const node of this.fanfareNodes || []) { try { node.disconnect(); } catch {} }
      this.fanfareNodes = null;
      this.fanfareBus = null;
    }, Math.ceil((actualEnd + 1.0) * 1000));

    return actualEnd;
  }

  /** Original Kansai-style arcade G1 fanfare: brighter, faster and more syncopated. */
  g1KansaiFanfare() {
    const ctx = this.ensure();
    if (!ctx) return;
    this.stopFanfare();

    const beat = 60 / 132;
    const actualEnd = (8.45 * beat) + 1.70 + 0.50;
    this.quietCrowdForFanfare(actualEnd);


    const bus = ctx.createGain();
    bus.gain.value = 1;
    const convolver = ctx.createConvolver();
    convolver.buffer = this.fanfareImpulse();
    const dry = ctx.createGain();
    dry.gain.value = 0.76;
    const wet = ctx.createGain();
    wet.gain.value = 0.24;
    bus.connect(dry).connect(this.master);
    bus.connect(convolver).connect(wet).connect(this.master);
    this.fanfareBus = bus;
    this.fanfareNodes = [dry, wet, convolver];

    const P = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 466.16, 523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 1046.50];
    const lead = [
      [0, 0.18, 5], [0.25, 0.18, 7], [0.50, 0.18, 9], [0.75, 0.38, 12],
      [1.50, 0.18, 10], [1.75, 0.18, 9], [2.0, 0.18, 7], [2.25, 0.55, 11],
      [3.25, 0.20, 8], [3.50, 0.20, 10], [3.75, 0.20, 12], [4.0, 0.20, 13],
      [4.50, 0.18, 12], [4.75, 0.18, 10], [5.0, 0.18, 9], [5.25, 0.75, 13],
      [6.5, 0.22, 11], [6.75, 0.22, 12], [7.0, 0.22, 10], [7.25, 0.22, 9], [7.5, 0.95, 13],
    ];
    const chords = [
      [1.50, 0.75, [2, 5, 7, 9]], [3.25, 0.75, [4, 7, 9, 11]],
      [4.50, 0.75, [3, 6, 8, 10]], [6.50, 0.95, [5, 8, 10, 12]],
      [7.50, 0.95, [0, 4, 7, 9, 13]],
    ];

    for (const [start, dur, pitchIndex] of lead) {
      this.brass(P[pitchIndex], dur * beat, 0.105, start * beat, { bright: 2800, cutoff: 2350, attack: 0.006 });
    }
    for (const [start, dur, indexes] of chords) {
      for (const index of indexes) {
        this.brass(P[index], dur * beat, 0.052, start * beat, { bright: 1750, cutoff: 1450, attack: 0.008 });
      }
    }
    for (let b = 0; b < 8.4; b += 0.5) this.snare(b * beat, b % 1 === 0 ? 0.038 : 0.020);
    this.timpani(146.83, 1.50 * beat, 0.45, 0.16);
    this.timpani(174.61, 3.25 * beat, 0.45, 0.17);
    this.timpani(130.81, 6.50 * beat, 0.55, 0.18);
    this.timpani(146.83, 7.50 * beat, 1.05, 0.21);
    this.cymbal(4.0 * beat, 0.90, 0.050);
    this.cymbal(7.50 * beat, 1.70, 0.120);

    setTimeout(() => {
      if (this.fanfareBus !== bus) return;
      try { bus.disconnect(); } catch {}
      for (const node of this.fanfareNodes || []) { try { node.disconnect(); } catch {} }
      this.fanfareNodes = null;
      this.fanfareBus = null;
    }, Math.ceil((actualEnd + 1.0) * 1000));

    return actualEnd;
  }

  /** Original heavy overseas G1 fanfare with thick chords and bright percussion attacks. */
  g1OverseasFanfare() {
    const ctx = this.ensure();
    if (!ctx) return;
    this.stopFanfare();

    const beat = 60 / 108;
    const actualEnd = (11.70 * beat) + 2.20 + 0.50;
    this.quietCrowdForFanfare(actualEnd);


    const bus = ctx.createGain();
    bus.gain.value = 1;
    const convolver = ctx.createConvolver();
    convolver.buffer = this.fanfareImpulse();
    const dry = ctx.createGain();
    dry.gain.value = 0.70;
    const wet = ctx.createGain();
    wet.gain.value = 0.30;
    bus.connect(dry).connect(this.master);
    bus.connect(convolver).connect(wet).connect(this.master);
    this.fanfareBus = bus;
    this.fanfareNodes = [dry, wet, convolver];

    const P = [98.00, 116.54, 130.81, 146.83, 174.61, 196.00, 220.00, 233.08, 261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 466.16, 523.25, 587.33, 659.25];
    const chordBlocks = [
      [0.0, 2.2, [0, 4, 7, 10, 12]], [2.5, 1.8, [2, 5, 8, 11, 13]],
      [4.5, 1.8, [1, 6, 9, 12, 14]], [6.5, 2.0, [3, 7, 10, 13, 15]],
      [9.0, 2.8, [0, 4, 8, 12, 15, 17]],
    ];
    const lead = [
      [2.5, 0.55, 14], [3.25, 0.55, 15], [4.5, 0.75, 16],
      [6.5, 0.50, 15], [7.25, 0.50, 16], [8.0, 0.50, 17],
      [9.0, 0.70, 15], [9.75, 0.70, 16], [10.5, 1.20, 17],
    ];

    for (const [start, dur, indexes] of chordBlocks) {
      for (const index of indexes) {
        this.brass(P[index], dur * beat, 0.058, start * beat, { bright: 1450, cutoff: 1050, attack: 0.012 });
      }
    }
    for (const [start, dur, pitchIndex] of lead) {
      this.brass(P[pitchIndex], dur * beat, 0.112, start * beat, { bright: 2100, cutoff: 1800, attack: 0.010 });
    }

    for (let b = 0; b < 11.8; b += 0.50) {
      const strong = Math.abs(b - Math.round(b)) < 0.001;
      this.snare(b * beat, strong ? 0.055 : 0.030);
    }
    for (const b of [0, 2.5, 4.5, 6.5, 9.0, 10.5]) {
      this.cymbal(b * beat, b === 10.5 ? 2.20 : 1.35, b === 10.5 ? 0.150 : 0.090);
    }
    this.timpani(98.00, 0 * beat, 0.80, 0.18);
    this.timpani(116.54, 2.5 * beat, 0.70, 0.18);
    this.timpani(130.81, 4.5 * beat, 0.70, 0.19);
    this.timpani(146.83, 6.5 * beat, 0.80, 0.20);
    this.timpani(98.00, 9.0 * beat, 1.35, 0.23);

    setTimeout(() => {
      if (this.fanfareBus !== bus) return;
      try { bus.disconnect(); } catch {}
      for (const node of this.fanfareNodes || []) { try { node.disconnect(); } catch {} }
      this.fanfareNodes = null;
      this.fanfareBus = null;
    }, Math.ceil((actualEnd + 1.0) * 1000));

    return actualEnd;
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

  postFanfare(isG1 = true, fanfareType = null) {
    if (!isG1) {
      this.standardPostFanfare();
      return 2.92;
    }
    if (fanfareType === 'kansai') return this.g1KansaiFanfare();
    if (fanfareType === 'overseas') return this.g1OverseasFanfare();
    return this.g1Fanfare();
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
