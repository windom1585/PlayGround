// 蒼穹のターフ — tiny WebAudio sound engine (no assets required)

class SoundEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.crowd = null;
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
    if (!this.enabled) this.stopCrowd();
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

  training() {
    this.tone(440, 0.1, 'triangle', 0.1, 0);
    this.tone(554, 0.1, 'triangle', 0.1, 0.09);
    this.tone(659, 0.18, 'triangle', 0.11, 0.18);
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
