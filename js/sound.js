// 蒼穹のターフ — tiny WebAudio sound engine (no assets required)

const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const GI_FANFARE_SPECS = {
  kanto: {
    bpm: 128, reverbWet: 0.32, reverbTailSec: 0.82, leadBright: 0.96, brassAttack: 0.018,
    melody: [[0,0.5,62,0.17],[0.5,0.5,66,0.17],[1,0.75,69,0.18],[1.75,0.25,69,0.16],[2,1.5,74,0.2],[3.5,0.5,73,0.18],[4,0.75,71,0.18],[4.75,0.25,69,0.16],[5,1,67,0.18],[6,0.5,66,0.17],[6.5,0.5,67,0.17],[7,0.5,69,0.18],[7.5,0.5,66,0.17],[8,0.75,64,0.17],[8.75,0.25,66,0.17],[9,1,67,0.18],[10,0.5,69,0.18],[10.5,0.5,71,0.19],[11,0.5,73,0.19],[11.5,0.5,76,0.2],[12,1,74,0.2],[13,0.5,71,0.18],[13.5,0.5,69,0.18],[14,0.5,66,0.17],[14.5,0.5,69,0.18],[15,1,71,0.19],[16,0.75,69,0.18],[16.75,0.25,71,0.18],[17,0.5,73,0.19],[17.5,0.5,76,0.2],[18,3.2,74,0.22]],
    harmony: [[18,3.2,69,0.1],[18,3.2,66,0.08]],
    chords: [[0,3.4,[50,54,57],0.052],[3.5,0.5,[49,52,57],0.05],[4,2,[50,55,59],0.05],[6,2,[50,54,57],0.05],[8,2,[52,55,59],0.052],[10,2,[49,55,57],0.054],[12,2,[50,54,57],0.056],[14,1,[50,54,59],0.052],[15,1,[50,55,59],0.052],[16,2,[49,52,57],0.056],[18,3.2,[50,54,57,62],0.058]],
    bass: [[0,1.8,38,0.22],[2,1.4,38,0.21],[3.5,0.5,45,0.19],[4,1.5,43,0.21],[5.5,0.5,43,0.18],[6,1.9,42,0.21],[8,1.9,40,0.21],[10,0.9,45,0.21],[11,0.45,45,0.19],[11.5,0.45,45,0.21],[12,1.9,38,0.22],[14,0.95,47,0.2],[15,0.95,43,0.21],[16,0.9,45,0.21],[17,0.45,45,0.2],[17.5,0.45,45,0.22],[18,3.2,38,0.25]],
    snare: [[1,0.35],[1.75,0.25],[2,0.45],[3.5,0.3],[3.75,0.35],[4,0.4],[4.75,0.28],[5,0.4],[6,0.35],[6.5,0.3],[7,0.38],[7.5,0.35],[8,0.38],[9,0.38],[10,0.18],[10.25,0.2],[10.5,0.23],[10.75,0.26],[11,0.3],[11.25,0.34],[11.5,0.39],[11.75,0.45],[12,0.5],[13,0.35],[14,0.38],[15,0.4],[16.5,0.2],[16.75,0.24],[17,0.3],[17.25,0.36],[17.5,0.42],[17.75,0.5],[18,0.58]],
    timpani: [[0,50,0.55],[2,50,0.5],[4,43,0.52],[7,45,0.48],[8,40,0.52],[10,45,0.48],[11,45,0.52],[11.5,45,0.58],[12,50,0.62],[16,45,0.54],[17,45,0.56],[17.5,45,0.64],[18,50,0.78]],
    crash: [[18,1.9,0.24]]
  },
  kansai: {
    bpm: 140, reverbWet: 0.28, reverbTailSec: 0.72, leadBright: 1.02, brassAttack: 0.012,
    melody: [[0,0.46,72,0.17],[0.5,0.23,69,0.16],[0.75,0.23,70,0.16],[1,0.46,72,0.18],[1.5,0.46,77,0.19],[2,0.7,76,0.19],[2.75,0.23,74,0.17],[3,0.9,72,0.18],[4,0.46,74,0.18],[4.5,0.46,72,0.17],[5,0.46,70,0.17],[5.5,0.46,69,0.17],[6,0.46,67,0.17],[6.5,0.46,69,0.17],[7,0.46,70,0.18],[7.5,0.46,72,0.18],[8,0.46,69,0.17],[8.5,0.46,72,0.18],[9,0.7,77,0.2],[9.75,0.23,76,0.17],[10,0.46,74,0.18],[10.5,0.46,72,0.18],[11,0.9,74,0.19],[12,0.46,70,0.18],[12.5,0.46,74,0.19],[13,0.46,77,0.2],[13.5,0.46,74,0.18],[14,0.46,72,0.18],[14.5,0.46,74,0.19],[15,0.46,76,0.19],[15.5,0.46,76,0.2],[16,0.46,77,0.2],[16.5,0.46,74,0.19],[17,0.46,70,0.18],[17.5,0.46,74,0.19],[18,0.46,72,0.18],[18.5,0.46,74,0.19],[19,0.46,76,0.2],[19.5,0.46,76,0.2],[20,0.4,77,0.22],[20.75,0.4,77,0.22],[21.5,2.5,77,0.23]],
    harmony: [[20,0.4,72,0.1],[20.75,0.4,72,0.1],[21.5,2.5,72,0.11],[21.5,2.5,69,0.09]],
    chords: [[0,1.9,[53,57,60],0.048],[2,1.9,[52,55,60],0.048],[4,1.9,[53,58,62],0.048],[6,0.95,[50,55,58],0.046],[7,0.95,[52,55,60],0.048],[8,1.9,[53,57,60],0.05],[10,1.9,[50,53,57],0.05],[12,1.9,[50,55,58],0.05],[14,1.9,[52,55,58],0.052],[16,1.9,[53,58,62],0.052],[18,1.9,[52,55,60],0.054],[20,0.4,[53,57,60],0.056],[20.75,0.4,[53,57,60],0.056],[21.5,2.5,[53,57,60,65],0.058]],
    bass: [[0,0.45,41,0.21],[1,0.45,48,0.2],[2,0.45,48,0.21],[3,0.45,43,0.2],[4,0.45,46,0.21],[5,0.45,41,0.2],[6,0.45,43,0.2],[7,0.45,48,0.21],[8,0.45,41,0.22],[9,0.45,48,0.21],[10,0.45,50,0.21],[11,0.45,45,0.2],[12,0.45,43,0.21],[13,0.45,50,0.21],[14,0.9,48,0.21],[15,0.9,48,0.22],[16,0.9,46,0.22],[17,0.9,46,0.21],[18,0.9,48,0.22],[19,0.9,48,0.23],[20,0.4,41,0.24],[20.75,0.4,41,0.24],[21.5,2.5,41,0.25]],
    snare: [[0,0.4],[0.5,0.28],[1,0.36],[1.5,0.42],[2,0.4],[2.5,0.28],[3,0.36],[3.5,0.42],[4,0.4],[4.5,0.28],[5,0.36],[5.5,0.3],[6,0.38],[6.5,0.3],[7,0.36],[7.25,0.25],[7.5,0.36],[7.75,0.42],[8,0.44],[8.5,0.3],[9,0.4],[9.5,0.32],[10,0.4],[10.5,0.32],[11,0.42],[11.5,0.36],[12,0.42],[12.5,0.34],[13,0.42],[13.5,0.36],[14,0.2],[14.25,0.23],[14.5,0.27],[14.75,0.31],[15,0.35],[15.25,0.4],[15.5,0.45],[15.75,0.5],[16,0.46],[17,0.4],[18,0.22],[18.25,0.26],[18.5,0.3],[18.75,0.34],[19,0.38],[19.25,0.42],[19.5,0.47],[19.75,0.52],[20,0.56],[20.75,0.58],[21.5,0.62]],
    timpani: [[0,41,0.52],[2,48,0.48],[4,46,0.5],[6,43,0.48],[8,41,0.55],[10,50,0.48],[14,48,0.52],[15.5,48,0.56],[18,48,0.56],[19.5,48,0.6],[20,41,0.72],[20.75,41,0.72],[21.5,41,0.8]],
    crash: [[20,0.75,0.16],[21.5,1.7,0.24]]
  },
  overseas: {
    bpm: 108, reverbWet: 0.40, reverbTailSec: 1.02, leadBright: 0.90, brassAttack: 0.03,
    melody: [[0.5,1.5,70,0.18],[2,1,75,0.2],[3,1,74,0.18],[4,1.5,72,0.19],[5.5,0.5,70,0.17],[6,1,68,0.18],[7,1,70,0.18],[8,1,67,0.17],[9,0.5,68,0.17],[9.5,0.5,70,0.18],[10,1,72,0.19],[11,1,70,0.19],[12,1.5,71,0.2],[13.5,1.5,73,0.21],[15,3.2,75,0.23]],
    harmony: [[12,1.5,63,0.09],[13.5,1.5,65,0.09],[15,3.2,67,0.1],[15,3.2,70,0.1]],
    chords: [[0,3,[51,55,58],0.056],[3,1,[50,53,58],0.054],[4,2,[48,51,55],0.056],[6,1,[51,56,60],0.054],[7,1,[50,53,58],0.054],[8,1,[50,55,58],0.054],[9,2,[51,56,60],0.056],[11,1,[50,53,58],0.058],[12,1.5,[47,51,54],0.06],[13.5,1.5,[49,53,56],0.062],[15,3.2,[51,55,58,63],0.062]],
    bass: [[0,2.9,39,0.24],[3,0.95,50,0.21],[4,1.9,48,0.22],[6,0.95,44,0.21],[7,0.95,46,0.21],[8,0.95,43,0.21],[9,1.9,44,0.22],[11,0.95,46,0.22],[12,1.45,47,0.24],[13.5,1.45,49,0.25],[15,3.2,39,0.26],[15,3.2,51,0.14]],
    snare: [[2,0.26],[3.5,0.22],[3.75,0.28],[10.5,0.16],[10.75,0.2],[11,0.24],[11.25,0.28],[11.5,0.34],[11.75,0.4],[12,0.44],[12.75,0.24],[13,0.3],[13.25,0.34],[13.5,0.48],[14,0.28],[14.25,0.33],[14.5,0.39],[14.75,0.46],[15,0.56]],
    timpani: [[0,39,0.8],[1,46,0.46],[2,39,0.72],[4,48,0.58],[6,44,0.54],[7,46,0.54],[11,46,0.6],[11.5,46,0.66],[12,47,0.74],[13.5,49,0.78],[15,39,0.86]],
    crash: [[15,2.4,0.25]]
  }
};

class SoundEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.crowd = null;
    this.crowdLevel = 0;
    this.fanfareBus = null;
    this.fanfareNodes = null;
    this.fanfareCleanupTimer = null;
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
    this.trackFanfareNode(oscA);
    this.trackFanfareNode(oscB);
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
    this.trackFanfareNode(osc);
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
      src.stop(t + 0.16);
      this.trackFanfareNode(src);
    } catch {}
  }

  trackFanfareNode(node) {
    if (this.fanfareNodes && node && !this.fanfareNodes.includes(node)) this.fanfareNodes.push(node);
    return node;
  }

  disconnectFanfareNodes(nodes) {
    if (!nodes) return;
    for (const node of nodes) {
      try { node.disconnect(); } catch {}
    }
  }

  scheduleFanfareCleanup(bus, delayMs) {
    if (this.fanfareCleanupTimer) clearTimeout(this.fanfareCleanupTimer);
    this.fanfareCleanupTimer = setTimeout(() => {
      if (this.fanfareBus !== bus) return;
      this.fanfareCleanupTimer = null;
      this.fanfareBus = null;
      const nodes = this.fanfareNodes;
      this.fanfareNodes = null;
      try { bus.disconnect(); } catch {}
      this.disconnectFanfareNodes(nodes);
    }, Math.max(0, delayMs));
  }

  stopFanfare() {
    const nodes = this.fanfareNodes;
    const bus = this.fanfareBus;
    this.fanfareNodes = null;
    this.fanfareBus = null;
    if (this.fanfareCleanupTimer) clearTimeout(this.fanfareCleanupTimer);
    this.fanfareCleanupTimer = null;

    // Only source nodes have stop(); filters, gains, and the convolver are disconnected only.
    if (nodes) {
      const now = this.ctx ? this.ctx.currentTime : 0;
      for (const node of nodes) {
        if (typeof node.stop === 'function') {
          try { node.stop(now); } catch {}
        }
      }
    }
    if (!bus || !this.ctx) {
      try { bus?.disconnect(); } catch {}
      this.disconnectFanfareNodes(nodes);
      return;
    }
    try {
      const t = this.ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0.0001, t, 0.03);
      setTimeout(() => {
        try { bus.disconnect(); } catch {}
        this.disconnectFanfareNodes(nodes);
      }, 320);
    } catch {
      try { bus.disconnect(); } catch {}
      this.disconnectFanfareNodes(nodes);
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
    src.stop(t + dur + 0.05);
    this.trackFanfareNode(src);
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

  g1SpecFanfare(specName) {
    const ctx = this.ensure();
    if (!ctx) return;
    this.stopFanfare();

    const spec = GI_FANFARE_SPECS[specName];
    if (!spec) return;
    const beat = 60 / spec.bpm;

    const bus = ctx.createGain();
    bus.gain.value = 1;
    const convolver = ctx.createConvolver();
    convolver.buffer = this.fanfareImpulse();
    const dry = ctx.createGain();
    const wet = ctx.createGain();
    const wetLpf = ctx.createBiquadFilter();
    wetLpf.type = 'lowpass';
    wetLpf.frequency.value = specName === 'overseas' ? 7200 : 6800;
    wetLpf.Q.value = 0.7;
    dry.gain.value = 1 - spec.reverbWet;
    wet.gain.value = spec.reverbWet;
    bus.connect(dry).connect(this.master);
    bus.connect(convolver).connect(wetLpf).connect(wet).connect(this.master);
    this.fanfareBus = bus;
    this.fanfareNodes = [dry, wet, wetLpf, convolver];

    let toneEnd = 0;
    let fxEnd = 0;

    const scheduleTone = (startBeat, durBeats, midi, vol, lead = false) => {
      const when = startBeat * beat;
      const dur = durBeats * beat;
      const end = when + dur;
      toneEnd = Math.max(toneEnd, end);
      this.brass(midiToHz(midi), dur, vol * (lead ? 0.98 : 0.92), when, {
        bright: (lead ? 2500 : 1550) * spec.leadBright,
        attack: spec.brassAttack,
      });
    };

    for (const [start, dur, midi, vol] of spec.melody) {
      scheduleTone(start, dur, midi, vol, true);
    }
    for (const [start, dur, midi, vol] of spec.harmony) {
      scheduleTone(start, dur, midi, vol, false);
    }
    for (const [start, dur, notes, vol] of spec.chords) {
      for (const midi of notes) scheduleTone(start, dur, midi, vol, false);
    }

    for (const [start, dur, midi, vol] of spec.bass) {
      const when = start * beat;
      const toneDur = dur * beat;
      toneEnd = Math.max(toneEnd, when + toneDur);
      this.trackFanfareNode(this.timpaniBass(midiToHz(midi), when, toneDur, vol * 1.04));
    }

    for (const [start, vol] of spec.snare) {
      const when = start * beat;
      const dur = 0.085;
      fxEnd = Math.max(fxEnd, when + dur);
      this.snare(when, vol);
    }

    for (const [start, midi, vol] of spec.timpani) {
      const when = start * beat;
      const dur = 0.55;
      fxEnd = Math.max(fxEnd, when + dur);
      this.timpani(midiToHz(midi), when, dur, vol);
    }

    for (const [start, dur, vol] of spec.crash) {
      const when = start * beat;
      const fxDur = dur * beat;
      fxEnd = Math.max(fxEnd, when + fxDur);
      this.crashNoiseOnly(when, fxDur, vol);
    }

    const totalSec = Math.max(toneEnd, fxEnd) + spec.reverbTailSec;
    this.quietCrowdForFanfare(totalSec);
    this.scheduleFanfareCleanup(bus, Math.ceil((totalSec + 0.20) * 1000));
    return totalSec;
  }

  timpaniBass(freq, when = 0, dur = 0.2, vol = 0.12) {
    const ctx = this.ensure();
    if (!ctx) return;
    const out = this.fanfareBus || this.master;
    const t = ctx.currentTime + when;

    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(780, t);
    filt.frequency.exponentialRampToValueAtTime(220, t + dur);
    filt.Q.value = 0.8;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    filt.connect(g).connect(out);

    const saw = ctx.createOscillator();
    const sawGain = ctx.createGain();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(freq, t);
    saw.frequency.exponentialRampToValueAtTime(Math.max(20, freq * 0.72), t + dur);
    sawGain.gain.value = 0.36;
    saw.connect(sawGain).connect(filt);

    const triangle = ctx.createOscillator();
    const triangleGain = ctx.createGain();
    triangle.type = 'triangle';
    triangle.frequency.setValueAtTime(freq, t);
    triangle.frequency.exponentialRampToValueAtTime(Math.max(20, freq * 0.72), t + dur);
    triangleGain.gain.value = 0.64;
    triangle.connect(triangleGain).connect(filt);

    saw.start(t);
    triangle.start(t);
    saw.stop(t + dur + 0.03);
    triangle.stop(t + dur + 0.03);
    this.trackFanfareNode(saw);
    this.trackFanfareNode(triangle);
  }

  crashNoiseOnly(when = 0, dur = 1.0, vol = 0.1) {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer) return;
    const out = this.fanfareBus || this.master;
    const t = ctx.currentTime + when;

    const makeLayer = (filterType, freq, q, volume) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = ctx.createBiquadFilter();
      filt.type = filterType;
      filt.frequency.setValueAtTime(freq, t);
      filt.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(volume, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filt).connect(g).connect(out);
      src.start(t, Math.random() * 1.4, dur + 0.05);
      src.stop(t + dur + 0.05);
      this.trackFanfareNode(src);
    };

    makeLayer('highpass', 6500, 0.7, vol);
    makeLayer('bandpass', 3400, 0.75, vol * 0.55);
  }

  /** Spec-driven Kanto / classic score G1 fanfare. */
  g1Fanfare() {
    return this.g1SpecFanfare('kanto');
  }

  /** Spec-driven Kansai-style G1 fanfare. */
  g1KansaiFanfare() {
    return this.g1SpecFanfare('kansai');
  }

  /** Spec-driven overseas G1 fanfare. */
  g1OverseasFanfare() {
    return this.g1SpecFanfare('overseas');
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
