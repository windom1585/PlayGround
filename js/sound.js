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

  /** Race-day post fanfare: an original brass arrangement in the classic JRA fanfare spirit. */
  postFanfare() {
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
