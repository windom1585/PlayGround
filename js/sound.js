// 蒼穹のターフ — tiny WebAudio sound engine (no assets required)

const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const GI_FANFARE_SPECS = {
  kanto: {
    bpm: 128, reverbWet: 0.34, reverbTailSec: 0.82, leadBright: 0.98, brassAttack: 0.018,
    wetLp: 6800, wetHp: 185,
    melody: [[0,0.5,62,0.17],[0.5,0.5,66,0.17],[1,0.75,69,0.18],[1.75,0.25,69,0.16],[2,1.5,74,0.2],[3.5,0.5,73,0.18],[4,0.75,71,0.18],[4.75,0.25,69,0.16],[5,1,67,0.18],[6,0.5,66,0.17],[6.5,0.5,67,0.17],[7,0.5,69,0.18],[7.5,0.5,66,0.17],[8,0.75,64,0.17],[8.75,0.25,66,0.17],[9,1,67,0.18],[10,0.5,69,0.18],[10.5,0.5,71,0.19],[11,0.5,73,0.19],[11.5,0.5,76,0.2],[12,1,74,0.2],[13,0.5,71,0.18],[13.5,0.5,69,0.18],[14,0.5,66,0.17],[14.5,0.5,69,0.18],[15,1,71,0.19],[16,0.75,69,0.18],[16.75,0.25,71,0.18],[17,0.5,73,0.19],[17.5,0.5,76,0.2],[18,3.2,74,0.22]],
    harmony: [[18,3.2,69,0.1],[18,3.2,66,0.08]],
    chords: [[0,3.4,[50,54,57],0.052],[3.5,0.5,[49,52,57],0.05],[4,2,[50,55,59],0.05],[6,2,[50,54,57],0.05],[8,2,[52,55,59],0.052],[10,2,[49,55,57],0.054],[12,2,[50,54,57],0.056],[14,1,[50,54,59],0.052],[15,1,[50,55,59],0.052],[16,2,[49,52,57],0.056],[18,3.2,[50,54,57,62],0.058]],
    bass: [[0,1.8,38,0.22],[2,1.4,38,0.21],[3.5,0.5,45,0.19],[4,1.5,43,0.21],[5.5,0.5,43,0.18],[6,1.9,42,0.21],[8,1.9,40,0.21],[10,0.9,45,0.21],[11,0.45,45,0.19],[11.5,0.45,45,0.21],[12,1.9,38,0.22],[14,0.95,47,0.2],[15,0.95,43,0.21],[16,0.9,45,0.21],[17,0.45,45,0.2],[17.5,0.45,45,0.22],[18,3.2,38,0.25]],
    snare: [[1,0.35],[1.75,0.25],[2,0.45],[3.5,0.3],[3.75,0.35],[4,0.4],[4.75,0.28],[5,0.4],[6,0.35],[6.5,0.3],[7,0.38],[7.5,0.35],[8,0.38],[9,0.38],[10,0.18],[10.25,0.2],[10.5,0.23],[10.75,0.26],[11,0.3],[11.25,0.34],[11.5,0.39],[11.75,0.45],[12,0.5],[13,0.35],[14,0.38],[15,0.4],[16.5,0.2],[16.75,0.24],[17,0.3],[17.25,0.36],[17.5,0.42],[17.75,0.5],[18,0.58]],
    timpani: [[0,50,0.55],[2,50,0.5],[4,43,0.52],[7,45,0.48],[8,40,0.52],[10,45,0.48],[11,45,0.52],[11.5,45,0.58],[12,50,0.62],[16,45,0.54],[17,45,0.56],[17.5,45,0.64],[18,50,0.78]],
    crash: [[18,1.9,0.24]]
  },
  kansai: {
    bpm: 140, reverbWet: 0.30, reverbTailSec: 0.72, leadBright: 1.02, brassAttack: 0.012,
    wetLp: 7000, wetHp: 185,
    melody: [[0,0.46,72,0.17],[0.5,0.23,69,0.16],[0.75,0.23,70,0.16],[1,0.46,72,0.18],[1.5,0.46,77,0.19],[2,0.7,76,0.19],[2.75,0.23,74,0.17],[3,0.9,72,0.18],[4,0.46,74,0.18],[4.5,0.46,72,0.17],[5,0.46,70,0.17],[5.5,0.46,69,0.17],[6,0.46,67,0.17],[6.5,0.46,69,0.17],[7,0.46,70,0.18],[7.5,0.46,72,0.18],[8,0.46,69,0.17],[8.5,0.46,72,0.18],[9,0.7,77,0.2],[9.75,0.23,76,0.17],[10,0.46,74,0.18],[10.5,0.46,72,0.18],[11,0.9,74,0.19],[12,0.46,70,0.18],[12.5,0.46,74,0.19],[13,0.46,77,0.2],[13.5,0.46,74,0.18],[14,0.46,72,0.18],[14.5,0.46,74,0.19],[15,0.46,76,0.19],[15.5,0.46,76,0.2],[16,0.46,77,0.2],[16.5,0.46,74,0.19],[17,0.46,70,0.18],[17.5,0.46,74,0.19],[18,0.46,72,0.18],[18.5,0.46,74,0.19],[19,0.46,76,0.2],[19.5,0.46,76,0.2],[20,0.4,77,0.22],[20.75,0.4,77,0.22],[21.5,2.5,77,0.23]],
    harmony: [[20,0.4,72,0.1],[20.75,0.4,72,0.1],[21.5,2.5,72,0.11],[21.5,2.5,69,0.09]],
    chords: [[0,1.9,[53,57,60],0.048],[2,1.9,[52,55,60],0.048],[4,1.9,[53,58,62],0.048],[6,0.95,[50,55,58],0.046],[7,0.95,[52,55,60],0.048],[8,1.9,[53,57,60],0.05],[10,1.9,[50,53,57],0.05],[12,1.9,[50,55,58],0.05],[14,1.9,[52,55,58],0.052],[16,1.9,[53,58,62],0.052],[18,1.9,[52,55,60],0.054],[20,0.4,[53,57,60],0.056],[20.75,0.4,[53,57,60],0.056],[21.5,2.5,[53,57,60,65],0.058]],
    bass: [[0,0.45,41,0.21],[1,0.45,48,0.2],[2,0.45,48,0.21],[3,0.45,43,0.2],[4,0.45,46,0.21],[5,0.45,41,0.2],[6,0.45,43,0.2],[7,0.45,48,0.21],[8,0.45,41,0.22],[9,0.45,48,0.21],[10,0.45,50,0.21],[11,0.45,45,0.2],[12,0.45,43,0.21],[13,0.45,50,0.21],[14,0.9,48,0.21],[15,0.9,48,0.22],[16,0.9,46,0.22],[17,0.9,46,0.21],[18,0.9,48,0.22],[19,0.9,48,0.23],[20,0.4,41,0.24],[20.75,0.4,41,0.24],[21.5,2.5,41,0.25]],
    snare: [[0,0.4],[0.5,0.28],[1,0.36],[1.5,0.42],[2,0.4],[2.5,0.28],[3,0.36],[3.5,0.42],[4,0.4],[4.5,0.28],[5,0.36],[5.5,0.3],[6,0.38],[6.5,0.3],[7,0.36],[7.25,0.25],[7.5,0.36],[7.75,0.42],[8,0.44],[8.5,0.3],[9,0.4],[9.5,0.32],[10,0.4],[10.5,0.32],[11,0.42],[11.5,0.36],[12,0.42],[12.5,0.34],[13,0.42],[13.5,0.36],[14,0.2],[14.25,0.23],[14.5,0.27],[14.75,0.31],[15,0.35],[15.25,0.4],[15.5,0.45],[15.75,0.5],[16,0.46],[17,0.4],[18,0.22],[18.25,0.26],[18.5,0.3],[18.75,0.34],[19,0.38],[19.25,0.42],[19.5,0.47],[19.75,0.52],[20,0.56],[20.75,0.58],[21.5,0.62]],
    timpani: [[0,41,0.52],[2,48,0.48],[4,46,0.5],[6,43,0.48],[8,41,0.55],[10,50,0.48],[14,48,0.52],[15.5,48,0.56],[18,48,0.56],[19.5,48,0.6],[20,41,0.72],[20.75,41,0.72],[21.5,41,0.8]],
    crash: [[20,0.75,0.16],[21.5,1.7,0.24]]
  },
  overseas: {
    bpm: 108, reverbWet: 0.44, reverbTailSec: 0.95, leadBright: 0.92, brassAttack: 0.028,
    wetLp: 6800, wetHp: 175,
    melody: [[0.5,1.5,70,0.18],[2,1,75,0.2],[3,1,74,0.18],[4,1.5,72,0.19],[5.5,0.5,70,0.17],[6,1,68,0.18],[7,1,70,0.18],[8,1,67,0.17],[9,0.5,68,0.17],[9.5,0.5,70,0.18],[10,1,72,0.19],[11,1,70,0.19],[12,1.5,71,0.2],[13.5,1.5,73,0.21],[15,3.2,75,0.23]],
    harmony: [[12,1.5,63,0.09],[13.5,1.5,65,0.09],[15,3.2,67,0.1],[15,3.2,70,0.1]],
    chords: [[0,3,[51,55,58],0.056],[3,1,[50,53,58],0.054],[4,2,[48,51,55],0.056],[6,1,[51,56,60],0.054],[7,1,[50,53,58],0.054],[8,1,[50,55,58],0.054],[9,2,[51,56,60],0.056],[11,1,[50,53,58],0.058],[12,1.5,[47,51,54],0.06],[13.5,1.5,[49,53,56],0.062],[15,3.2,[51,55,58,63],0.062]],
    bass: [[0,2.9,39,0.24],[3,0.95,50,0.21],[4,1.9,48,0.22],[6,0.95,44,0.21],[7,0.95,46,0.21],[8,0.95,43,0.21],[9,1.9,44,0.22],[11,0.95,46,0.22],[12,1.45,47,0.24],[13.5,1.45,49,0.25],[15,3.2,39,0.26],[15,3.2,51,0.14]],
    snare: [[2,0.26],[3.5,0.22],[3.75,0.28],[10.5,0.16],[10.75,0.2],[11,0.24],[11.25,0.28],[11.5,0.34],[11.75,0.4],[12,0.44],[12.75,0.24],[13,0.3],[13.25,0.34],[13.5,0.48],[14,0.28],[14.25,0.33],[14.5,0.39],[14.75,0.46],[15,0.56]],
    timpani: [[0,39,0.8],[1,46,0.46],[2,39,0.72],[4,48,0.58],[6,44,0.54],[7,46,0.54],[11,46,0.6],[11.5,46,0.66],[12,47,0.74],[13.5,49,0.78],[15,39,0.86]],
    crash: [[15,2.4,0.25]]
  }
};

const FANFARE_SNARE_DURATION = 0.085;
const FANFARE_TIMPANI_DURATION = 0.55;

export function fanfareSpecTiming(spec) {
  if (!spec || !Number.isFinite(spec.bpm) || spec.bpm <= 0) {
    return { beat: 0, toneEnd: 0, fxEnd: 0, tailSec: 0, totalSec: 0 };
  }
  const beat = 60 / spec.bpm;
  let toneEnd = 0;
  let fxEnd = 0;
  const addTone = (entries = []) => {
    for (const [start, dur] of entries) toneEnd = Math.max(toneEnd, (start + dur) * beat);
  };
  addTone(spec.melody);
  addTone(spec.counter);
  addTone(spec.harmony);
  addTone(spec.chords);
  addTone(spec.bass);
  for (const [start] of spec.snare || []) fxEnd = Math.max(fxEnd, start * beat + FANFARE_SNARE_DURATION);
  for (const [start] of spec.timpani || []) fxEnd = Math.max(fxEnd, start * beat + FANFARE_TIMPANI_DURATION);
  for (const [start, dur] of spec.crash || []) fxEnd = Math.max(fxEnd, (start + dur) * beat);
  const tailSec = spec.reverbTailSec ?? 0.75;
  return { beat, toneEnd, fxEnd, tailSec, totalSec: Math.max(toneEnd, fxEnd) + tailSec };
}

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
    this.fanfarePanners = null;
    this.fanfareCleanupTimer = null;
    this.fanfareIR = null;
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
    const lead = opts.lead ?? false;
    this.fmBrass(freq, dur, vol, when, {
      ...opts,
      lead,
      pan: opts.pan ?? (lead ? 0.08 : -0.22),
      attack: opts.attack ?? 0.016,
    });
  }

  timpani(freq, when = 0, dur = 0.55, vol = 0.16, opts = {}) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + Math.max(0, when);
    const safeDur = Math.max(0.18, dur);
    const panner = this.getFanfarePanner(ctx, 'timpani', opts.pan ?? 0.20);
    const localNodes = [];
    const sources = [];

    // Layer 1: single triangle kettle body with a subtle downward settle.
    const body = ctx.createOscillator();
    body.type = 'triangle';
    const baseFreq = Math.max(24, freq);
    body.frequency.setValueAtTime(baseFreq, t);
    body.frequency.exponentialRampToValueAtTime(
      Math.max(20, baseFreq * 0.94),
      t + Math.min(safeDur * 0.42, Math.max(0.05, safeDur * 0.32)),
    );
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, t);
    bodyGain.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * 1.04), t + 0.008);
    bodyGain.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, vol * 0.36),
      t + Math.min(safeDur * 0.35, 0.18),
    );
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);
    body.connect(bodyGain).connect(panner);
    body.start(t);
    body.stop(t + safeDur + 0.05);
    this.trackFanfareNode(body);
    this.trackFanfareNode(bodyGain);
    sources.push(body);
    localNodes.push(body, bodyGain);

    // Layer 2: low-passed mallet attack noise.
    if (this.noiseBuffer) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(215, t);
        filt.frequency.exponentialRampToValueAtTime(70, t + 0.1);
        filt.Q.value = 0.8;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, t);
        ng.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * 0.42), t + 0.005);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
        src.connect(filt).connect(ng).connect(panner);
        src.start(t, Math.random() * 0.5, 0.17);
        src.stop(t + 0.17);
        this.trackFanfareNode(src);
        this.trackFanfareNode(filt);
        this.trackFanfareNode(ng);
        sources.push(src);
        localNodes.push(src, filt, ng);
      } catch {}
    }

    this.registerVoiceCleanup(sources, localNodes);
  }

  createFanfarePanner(ctx, pan = 0) {
    const value = Number.isFinite(pan) ? Math.max(-1, Math.min(1, pan)) : 0;
    if (typeof ctx.createStereoPanner === 'function') {
      try {
        const panner = ctx.createStereoPanner();
        panner.pan.value = value;
        this.trackFanfareNode(panner);
        return panner;
      } catch {}
    }
    // Safe mono fallback for engines without StereoPannerNode.
    const fallback = ctx.createGain();
    fallback.gain.value = 1;
    this.trackFanfareNode(fallback);
    return fallback;
  }

  getFanfarePanner(ctx, key = 'center', pan = 0) {
    const panners = this.fanfarePanners;
    if (panners) {
      if (panners[key]) return panners[key];
      if (panners.center) return panners.center;
    }
    const fallback = this.createFanfarePanner(ctx, pan);
    fallback.connect(this.fanfareBus || this.master);
    return fallback;
  }

  registerVoiceCleanup(sources = [], nodes = []) {
    const localNodes = [];
    for (const node of nodes) {
      if (node && !localNodes.includes(node)) localNodes.push(node);
    }
    const pending = new Set(sources.filter((src) => src && typeof src.stop === 'function'));
    if (!pending.size) return;

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      for (const node of localNodes) {
        try { node.disconnect(); } catch {}
        if (this.fanfareNodes) {
          const idx = this.fanfareNodes.indexOf(node);
          if (idx >= 0) this.fanfareNodes.splice(idx, 1);
        }
      }
    };
    const handleEnded = (src) => {
      pending.delete(src);
      if (pending.size === 0) cleanup();
    };
    for (const src of pending) {
      try { src.onended = () => handleEnded(src); } catch {}
    }
  }

  buildFanfareOutput(ctx, opts = {}) {
    const wetAmount = Math.max(0, Math.min(0.7, opts.reverbWet ?? 0.32));
    const bus = ctx.createGain();
    bus.gain.value = 1;
    this.fanfareBus = bus;
    this.fanfareNodes = [];
    this.fanfarePanners = {};
    this.trackFanfareNode(bus);

    const addSharedPanner = (key, pan) => {
      const panner = this.createFanfarePanner(ctx, pan);
      panner.connect(bus);
      this.fanfarePanners[key] = panner;
      return panner;
    };
    // Only six shared panners per fanfare instead of one per note.
    addSharedPanner('lead', 0.06);
    addSharedPanner('chordLeft', -0.28);
    addSharedPanner('chordRight', 0.26);
    addSharedPanner('snare', -0.16);
    addSharedPanner('timpani', 0.20);
    addSharedPanner('center', 0);

    const dry = ctx.createGain();
    dry.gain.value = Math.max(0.55, 1 - wetAmount * 0.55);

    const convolver = ctx.createConvolver();
    try {
      convolver.normalize = true;
      convolver.buffer = this.fanfareImpulse();
    } catch {}

    const wetHp = ctx.createBiquadFilter();
    wetHp.type = 'highpass';
    wetHp.frequency.value = opts.wetHp ?? 190;
    wetHp.Q.value = 0.7;

    const wetLp = ctx.createBiquadFilter();
    wetLp.type = 'lowpass';
    wetLp.frequency.value = opts.wetLp ?? 6800;
    wetLp.Q.value = 0.7;

    const wet = ctx.createGain();
    wet.gain.value = wetAmount;

    const mix = ctx.createGain();
    mix.gain.value = 1;

    let comp;
    if (typeof ctx.createDynamicsCompressor === 'function') {
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = Math.max(-100, Math.min(0, opts.threshold ?? -16));
      comp.knee.value = Math.max(0, Math.min(40, opts.knee ?? 18));
      comp.ratio.value = Math.max(1, Math.min(20, opts.ratio ?? 4));
      comp.attack.value = Math.max(0, Math.min(1, opts.compAttack ?? 0.005));
      comp.release.value = Math.max(0, Math.min(1, opts.compRelease ?? 0.22));
    } else {
      comp = ctx.createGain();
      comp.gain.value = 1;
    }

    const makeup = ctx.createGain();
    makeup.gain.value = opts.makeup ?? 1.04;

    for (const node of [dry, convolver, wetHp, wetLp, wet, mix, comp, makeup]) {
      this.trackFanfareNode(node);
    }

    bus.connect(dry).connect(mix);
    bus.connect(convolver).connect(wetHp).connect(wetLp).connect(wet).connect(mix);
    mix.connect(comp).connect(makeup).connect(this.master);
    return bus;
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
    const timer = setTimeout(() => {
      if (this.fanfareCleanupTimer !== timer) return;
      this.fanfareCleanupTimer = null;
      if (this.fanfareBus !== bus) return;
      this.fanfareBus = null;
      this.fanfarePanners = null;
      const nodes = this.fanfareNodes;
      this.fanfareNodes = null;
      try { bus.disconnect(); } catch {}
      this.disconnectFanfareNodes(nodes);
    }, Math.max(0, delayMs));
    this.fanfareCleanupTimer = timer;
  }

  stopFanfare() {
    const nodes = this.fanfareNodes;
    const bus = this.fanfareBus;
    this.fanfareNodes = null;
    this.fanfareBus = null;
    this.fanfarePanners = null;
    if (this.fanfareCleanupTimer) clearTimeout(this.fanfareCleanupTimer);
    this.fanfareCleanupTimer = null;

    // Only source nodes have stop(); filters, gains, panners, convolver and compressor are disconnected.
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
    const t = ctx.currentTime + Math.max(0, when);
    const safeFreq = Math.max(20, freq);
    const safeDur = Math.max(0.055, dur);
    const lead = !!opts.lead;
    const attack = Math.max(0.006, Math.min(safeDur * 0.45, opts.attack ?? (lead ? 0.016 : 0.022)));
    const bright = Math.max(0.78, Math.min(1.25, opts.leadBright ?? 1));

    let panKey = opts.pannerKey;
    if (!panKey) {
      if (lead) panKey = 'lead';
      else {
        const pan = opts.pan ?? -0.22;
        panKey = pan >= 0.18 ? 'chordRight' : pan <= -0.04 ? 'chordLeft' : 'center';
      }
    }
    const panner = this.getFanfarePanner(ctx, panKey, opts.pan ?? (lead ? 0.06 : -0.22));

    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    if (lead) {
      // Trumpet "pa!" envelope: 450Hz -> bright peak, settling to a warm sustained band.
      const peak = Math.max(2500, Math.min(3200, 2900 * bright));
      const settle = Math.max(1450, Math.min(1950, 1750 * bright));
      const openTime = Math.min(safeDur * 0.5, Math.max(0.032, Math.min(0.095, attack * 2.6 + 0.018)));
      const settleAt = Math.min(
        safeDur * 0.9,
        Math.max(openTime + 0.012, Math.min(safeDur * 0.72, openTime + Math.max(0.08, safeDur * 0.3))),
      );
      filt.frequency.setValueAtTime(460, t);
      filt.frequency.exponentialRampToValueAtTime(peak, t + openTime);
      filt.frequency.exponentialRampToValueAtTime(settle, t + settleAt);
      if (safeDur > settleAt + 0.03) {
        filt.frequency.exponentialRampToValueAtTime(Math.max(1100, settle * 0.86), t + safeDur);
      }
      filt.Q.value = 1.22;
    } else {
      const base = Math.max(1200, Math.min(1800, opts.bright ?? 1550));
      const openTime = Math.min(safeDur * 0.45, Math.max(0.03, Math.min(0.11, attack * 2 + 0.02)));
      const settleAt = Math.min(
        safeDur * 0.9,
        Math.max(openTime + 0.012, Math.min(safeDur * 0.74, openTime + Math.max(0.08, safeDur * 0.35))),
      );
      filt.frequency.setValueAtTime(base * 0.62, t);
      filt.frequency.exponentialRampToValueAtTime(base, t + openTime);
      filt.frequency.exponentialRampToValueAtTime(base * 0.84, t + settleAt);
      filt.Q.value = 0.82;
    }
    const g = ctx.createGain();
    filt.connect(g).connect(panner);
    this.trackFanfareNode(filt);
    this.trackFanfareNode(g);

    const oscs = [];
    const addOsc = (type, detuneCents) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(safeFreq, t);
      if (detuneCents) osc.detune.setValueAtTime(detuneCents, t);
      osc.connect(filt);
      osc.start(t);
      osc.stop(t + safeDur + 0.07);
      this.trackFanfareNode(osc);
      oscs.push(osc);
    };
    if (lead) {
      const detune = Math.max(6, Math.min(7, opts.detune ?? 6.5));
      addOsc('sawtooth', -detune);
      addOsc('sawtooth', detune);
      addOsc('triangle', 0);
    } else {
      addOsc('sawtooth', opts.detune ?? 0);
      addOsc('triangle', 0);
    }

    const peakLevel = Math.max(0.0001, vol * (lead ? 0.44 : 0.50));
    const sustainLevel = Math.max(0.0001, peakLevel * 0.82);
    const attackEnd = t + attack;
    const decayEnd = Math.min(t + safeDur * 0.62, attackEnd + 0.12);
    const releaseStart = Math.max(decayEnd, t + safeDur * 0.84);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peakLevel, attackEnd);
    if (decayEnd > attackEnd + 0.005) g.gain.exponentialRampToValueAtTime(sustainLevel, decayEnd);
    if (releaseStart > decayEnd + 0.004) g.gain.setValueAtTime(sustainLevel, releaseStart);
    g.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);

    let lfo = null;
    let depth = null;
    const vibratoOn = opts.vibrato ?? (lead && safeDur >= 0.45);
    if (vibratoOn && safeDur >= 0.3) {
      lfo = ctx.createOscillator();
      depth = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(opts.vibratoRate ?? 5.15, t);
      const vibStart = t + safeDur * (lead ? 0.48 : 0.56);
      const vibRamp = Math.max(0.06, Math.min(0.24, safeDur * 0.22));
      depth.gain.setValueAtTime(0.0001, t);
      depth.gain.setValueAtTime(0.0001, Math.max(t, vibStart - 0.02));
      depth.gain.linearRampToValueAtTime(
        opts.vibratoDepth ?? 7.5,
        Math.min(t + safeDur * 0.92, vibStart + vibRamp),
      );
      lfo.connect(depth);
      for (const osc of oscs) depth.connect(osc.detune);
      lfo.start(t);
      lfo.stop(t + safeDur + 0.07);
      this.trackFanfareNode(lfo);
      this.trackFanfareNode(depth);
    }

    const localNodes = [filt, g, ...oscs];
    const sources = [...oscs];
    if (lfo) {
      localNodes.push(depth, lfo);
      sources.push(lfo);
    }
    this.registerVoiceCleanup(sources, localNodes);
  }

  fmBrassChord(when, dur, notes, vols, opts = {}) {
    const ctx = this.ensure();
    if (!ctx || !notes || !notes.length) return;
    const t = ctx.currentTime + Math.max(0, when);
    const safeDur = Math.max(0.055, dur);
    const attack = Math.max(0.006, Math.min(safeDur * 0.45, opts.attack ?? 0.022));
    const base = Math.max(1200, Math.min(1800, opts.bright ?? 1540));
    const volumeList = Array.isArray(vols) ? vols : notes.map(() => vols);
    const groups = { left: [], right: [] };
    for (let i = 0; i < notes.length; i++) {
      const side = i % 2 === 0 ? 'left' : 'right';
      groups[side].push({
        midi: notes[i],
        vol: volumeList[i] ?? volumeList[volumeList.length - 1] ?? 0.05,
      });
    }

    for (const side of ['left', 'right']) {
      const group = groups[side];
      if (!group.length) continue;
      const panner = this.getFanfarePanner(
        ctx,
        side === 'left' ? 'chordLeft' : 'chordRight',
        side === 'left' ? -0.28 : 0.26,
      );
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      const openTime = Math.min(safeDur * 0.45, Math.max(0.03, Math.min(0.11, attack * 2 + 0.02)));
      const settleAt = Math.min(
        safeDur * 0.9,
        Math.max(openTime + 0.012, Math.min(safeDur * 0.74, openTime + Math.max(0.08, safeDur * 0.35))),
      );
      filt.frequency.setValueAtTime(base * 0.62, t);
      filt.frequency.exponentialRampToValueAtTime(base, t + openTime);
      filt.frequency.exponentialRampToValueAtTime(base * 0.84, t + settleAt);
      filt.Q.value = 0.82;

      const g = ctx.createGain();
      filt.connect(g).connect(panner);
      this.trackFanfareNode(filt);
      this.trackFanfareNode(g);

      const oscs = [];
      let volSum = 0;
      for (const note of group) {
        const hz = Math.max(20, 440 * Math.pow(2, (note.midi - 69) / 12));
        volSum += note.vol;
        for (const type of ['sawtooth', 'triangle']) {
          const osc = ctx.createOscillator();
          osc.type = type;
          osc.frequency.setValueAtTime(hz, t);
          osc.connect(filt);
          osc.start(t);
          osc.stop(t + safeDur + 0.07);
          this.trackFanfareNode(osc);
          oscs.push(osc);
        }
      }

      const groupVol = volSum / group.length;
      const peakLevel = Math.max(0.0001, groupVol * (opts.peakScale ?? 0.50));
      const sustainLevel = Math.max(0.0001, peakLevel * 0.82);
      const attackEnd = t + attack;
      const decayEnd = Math.min(t + safeDur * 0.62, attackEnd + 0.12);
      const releaseStart = Math.max(decayEnd, t + safeDur * 0.84);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peakLevel, attackEnd);
      if (decayEnd > attackEnd + 0.005) g.gain.exponentialRampToValueAtTime(sustainLevel, decayEnd);
      if (releaseStart > decayEnd + 0.004) g.gain.setValueAtTime(sustainLevel, releaseStart);
      g.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);

      this.registerVoiceCleanup(oscs, [filt, g, ...oscs]);
    }
  }

  fanfareNoise(dur = 0.08, vol = 0.1, freq = 1800, when = 0, type = 'highpass', q = 0.7, attack = 0.002, pan = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime + Math.max(0, when);
    const safeDur = Math.max(0.02, dur);
    const safeAttack = Math.max(0.002, Math.min(safeDur * 0.4, attack));
    const panner = this.getFanfarePanner(ctx, 'center', pan);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.setValueAtTime(freq, t);
    filt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol), t + safeAttack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);
    src.connect(filt).connect(g).connect(panner);
    src.start(t, Math.random() * 0.5, safeDur + 0.05);
    src.stop(t + safeDur + 0.05);
    this.trackFanfareNode(src);
    this.trackFanfareNode(filt);
    this.trackFanfareNode(g);
    this.registerVoiceCleanup([src], [src, filt, g]);
  }

  snare(when = 0, vol = 0.08) {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime + Math.max(0, when);
    const panner = this.getFanfarePanner(ctx, 'snare', -0.16);

    // Two layers: short marching-drum shell body + one bandpass snappy noise layer.
    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(185, t);
    body.frequency.exponentialRampToValueAtTime(115, t + 0.052);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, t);
    bodyGain.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * 0.34), t + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
    body.connect(bodyGain).connect(panner);
    body.start(t);
    body.stop(t + 0.085);
    this.trackFanfareNode(body);
    this.trackFanfareNode(bodyGain);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(1750, t);
    filt.Q.value = 0.72;
    const wireGain = ctx.createGain();
    wireGain.gain.setValueAtTime(0.0001, t);
    wireGain.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * 0.92), t + 0.002);
    wireGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
    src.connect(filt).connect(wireGain).connect(panner);
    src.start(t, Math.random() * 0.5, 0.11);
    src.stop(t + 0.105);
    this.trackFanfareNode(src);
    this.trackFanfareNode(filt);
    this.trackFanfareNode(wireGain);

    this.registerVoiceCleanup(
      [body, src],
      [body, bodyGain, src, filt, wireGain],
    );
  }

  cymbal(when = 0, dur = 1.35, vol = 0.1) {
    this.crashNoiseOnly(when, dur, vol);
  }

  fanfareImpulse() {
    const ctx = this.ctx;
    if (!ctx) return null;
    if (this.fanfareIR && this.fanfareIR.sampleRate === ctx.sampleRate) return this.fanfareIR;
    const seconds = 1.20;
    const sr = ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * seconds));
    const ir = ctx.createBuffer(2, len, sr);
    let seed = 0x51f15e;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const reflections = [
      [0.017, 0.34, -0.35], [0.029, 0.26, 0.42], [0.043, 0.21, -0.55],
      [0.061, 0.17, 0.58], [0.083, 0.13, -0.48], [0.109, 0.10, 0.44],
      [0.139, 0.08, -0.32], [0.173, 0.06, 0.36],
    ];
    const kernel = [-0.22, 0.58, 0.36, -0.14];
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const white = rand() * 2 - 1;
        lp += (white - lp) * 0.28;
        const fadeIn = t < 0.022 ? t / 0.022 : 1;
        const decay = Math.pow(Math.max(0, 1 - t / seconds), 2.35);
        data[i] = lp * fadeIn * decay * 0.42;
      }
      for (const [time, amp, pan] of reflections) {
        const start = Math.floor((time + (ch === 0 ? 0 : 0.0013)) * sr);
        const tapGain = amp * (1 + pan * (ch === 0 ? -1 : 1) * 0.35);
        for (let k = 0; k < kernel.length; k++) {
          const idx = start + k;
          if (idx >= 0 && idx < len) data[idx] += tapGain * kernel[k];
        }
      }
    }
    this.fanfareIR = ir;
    return ir;
  }

  g1LastCheer(when = 0, duration = 2.6) {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime + Math.max(0, when);
    const safeDur = Math.max(1.2, duration);

    const addCheerLayer = (opts) => {
      const layerDur = safeDur * (opts.decayScale ?? 1);
      const attack = Math.max(0.05, Math.min(layerDur * 0.35, opts.attack ?? 0.16));
      const panner = this.getFanfarePanner(ctx, opts.pannerKey, opts.pan ?? 0);
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(Math.max(40, opts.freq), t);
      filt.frequency.exponentialRampToValueAtTime(
        Math.max(40, opts.endFreq ?? opts.freq),
        t + layerDur,
      );
      filt.Q.value = opts.q ?? 0.6;

      const g = ctx.createGain();
      const peak = Math.max(0.0001, opts.level);
      const holdEnd = Math.min(
        t + layerDur * 0.92,
        t + attack + layerDur * (opts.holdScale ?? 0.32),
      );
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + attack);
      if (holdEnd > t + attack + 0.01) {
        g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * 0.88), holdEnd);
      }
      g.gain.exponentialRampToValueAtTime(0.0001, t + layerDur);

      src.connect(filt).connect(g).connect(panner);
      src.start(t, Math.random() * 0.8);
      src.stop(t + layerDur + 0.08);
      this.trackFanfareNode(src);
      this.trackFanfareNode(filt);
      this.trackFanfareNode(g);
      this.registerVoiceCleanup([src], [src, filt, g]);
    };

    // Two smooth layers: low stadium swell + warm mid-high crowd roar (no harsh top band).
    addCheerLayer({
      freq: 390, endFreq: 470, q: 0.48, level: 0.22,
      pannerKey: 'chordLeft', pan: -0.28, attack: 0.18, holdScale: 0.38,
    });
    addCheerLayer({
      freq: 760, endFreq: 1120, q: 0.52, level: 0.16,
      pannerKey: 'chordRight', pan: 0.26, attack: 0.18, decayScale: 0.94,
    });
  }

  quietCrowdForFanfare(returnAt = null) {
    if (!this.crowd || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const gain = this.crowd.g.gain;
      // Smoothly pull the live crowd down from its current level (no 0ms gain jump).
      if (typeof gain.cancelAndHoldAtTime === 'function') {
        gain.cancelAndHoldAtTime(t);
      } else {
        const current = Math.max(0.0001, Number.isFinite(gain.value) ? gain.value : 0.0001);
        gain.cancelScheduledValues(t);
        if (current > 0.0002) gain.setValueAtTime(current, t);
      }
      gain.setTargetAtTime(0.0001, t, 0.08);

      if (returnAt != null) {
        const level = this.crowdLevel > 0 ? this.crowdLevel : 0.18;
        gain.setTargetAtTime(Math.max(0.0001, level * 0.16), t + returnAt, 0.25);
        this.crowd.filt.frequency.setTargetAtTime(420 + level * 520, t + returnAt, 0.3);
      }
    } catch { /* ignore */ }
  }

  g1SpecFanfare(specName) {
    const spec = GI_FANFARE_SPECS[specName];
    if (!spec) return 0;
    const timing = fanfareSpecTiming(spec);
    const ctx = this.ensure();
    if (!ctx) return timing.totalSec;
    this.stopFanfare();

    const beat = timing.beat;
    const bus = this.buildFanfareOutput(ctx, {
      reverbWet: spec.reverbWet,
      wetHp: spec.wetHp,
      wetLp: spec.wetLp,
    });

    for (const [start, dur, midi, vol] of spec.melody || []) {
      const noteDur = dur * beat;
      this.fmBrass(midiToHz(midi), noteDur, vol * 0.98, start * beat, {
        lead: true,
        attack: spec.brassAttack,
        leadBright: spec.leadBright,
        pan: 0.08,
        vibrato: noteDur >= 0.45,
      });
    }

    for (const [start, dur, midi, vol] of spec.counter || []) {
      this.fmBrass(midiToHz(midi), dur * beat, vol, start * beat, {
        lead: false,
        attack: Math.min(0.04, spec.brassAttack * 1.25),
        bright: 1480,
        pan: -0.30,
      });
    }

    for (const [start, dur, midi, vol] of spec.harmony || []) {
      this.fmBrass(midiToHz(midi), dur * beat, vol, start * beat, {
        lead: false,
        attack: Math.min(0.04, spec.brassAttack * 1.2),
        bright: 1520,
        pan: -0.22,
      });
    }

    for (const [start, dur, notes, vol] of spec.chords || []) {
      this.fmBrassChord(start * beat, dur * beat, notes, vol, {
        attack: Math.min(0.05, spec.brassAttack * 1.35),
        bright: 1540,
      });
    }

    for (const [start, dur, midi, vol] of spec.bass || []) {
      this.tubaBass(midiToHz(midi), start * beat, dur * beat, vol);
    }

    for (const [start, vol] of spec.snare || []) {
      this.snare(start * beat, vol);
    }

    for (const [start, midi, vol] of spec.timpani || []) {
      this.timpani(midiToHz(midi), start * beat, FANFARE_TIMPANI_DURATION, vol);
    }

    for (const [start, dur, vol] of spec.crash || []) {
      this.crashNoiseOnly(start * beat, dur * beat, vol);
    }

    const cheerStart = Math.max(0, timing.toneEnd - 0.55);
    const crowdReturnAt = Math.max(0, timing.toneEnd - 0.35);
    const lastCheerDur = 2.6;
    const cheerEnd = cheerStart + lastCheerDur;
    this.g1LastCheer(cheerStart, lastCheerDur);
    this.quietCrowdForFanfare(crowdReturnAt);
    this.scheduleFanfareCleanup(
      bus,
      Math.ceil((Math.max(timing.totalSec, cheerEnd) + 0.3) * 1000),
    );
    return timing.toneEnd + 0.15;
  }

  tubaBass(freq, when = 0, dur = 0.2, vol = 0.12) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + Math.max(0, when);
    const safeFreq = Math.max(20, freq);
    const safeDur = Math.max(0.08, dur);

    const panner = this.getFanfarePanner(ctx, 'center', 0);

    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    const openTime = Math.min(safeDur * 0.45, 0.075);
    const settleAt = Math.min(safeDur * 0.7, Math.max(openTime + 0.04, 0.26));
    filt.frequency.setValueAtTime(360, t);
    filt.frequency.exponentialRampToValueAtTime(820, t + openTime);
    filt.frequency.exponentialRampToValueAtTime(440, t + settleAt);
    filt.Q.value = 0.72;
    const g = ctx.createGain();
    filt.connect(g).connect(panner);
    this.trackFanfareNode(filt);
    this.trackFanfareNode(g);

    // Stable low-brass pitch: triangle body + restrained sawtooth warmth.
    const triangle = ctx.createOscillator();
    triangle.type = 'triangle';
    triangle.frequency.setValueAtTime(safeFreq, t);
    triangle.connect(filt);
    triangle.start(t);
    triangle.stop(t + safeDur + 0.06);

    const saw = ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(safeFreq, t);
    const sawGain = ctx.createGain();
    sawGain.gain.value = 0.28;
    saw.connect(sawGain).connect(filt);
    saw.start(t);
    saw.stop(t + safeDur + 0.06);
    this.trackFanfareNode(triangle);
    this.trackFanfareNode(saw);
    this.trackFanfareNode(sawGain);

    const attack = Math.max(0.016, Math.min(0.042, safeDur * 0.28));
    const peakLevel = Math.max(0.0001, vol * 0.94);
    const sustainLevel = Math.max(0.0001, peakLevel * 0.86);
    const attackEnd = t + attack;
    const decayEnd = Math.min(t + safeDur * 0.55, attackEnd + 0.14);
    const releaseStart = Math.max(decayEnd, t + safeDur * 0.86);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peakLevel, attackEnd);
    if (decayEnd > attackEnd + 0.005) g.gain.exponentialRampToValueAtTime(sustainLevel, decayEnd);
    if (releaseStart > decayEnd + 0.004) g.gain.setValueAtTime(sustainLevel, releaseStart);
    g.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);

    this.registerVoiceCleanup(
      [triangle, saw],
      [triangle, saw, sawGain, filt, g],
    );
  }

  crashNoiseOnly(when = 0, dur = 1.0, vol = 0.1) {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime + Math.max(0, when);
    const safeDur = Math.max(0.18, dur);
    const panner = this.getFanfarePanner(ctx, 'center', 0);

    const addLayer = (filterType, freq, q, level, decayScale, attack) => {
      const layerDur = safeDur * decayScale;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = ctx.createBiquadFilter();
      filt.type = filterType;
      filt.frequency.setValueAtTime(freq, t);
      filt.Q.value = q;
      const g = ctx.createGain();
      const peak = Math.max(0.0001, level);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + attack);
      g.gain.exponentialRampToValueAtTime(
        Math.max(0.0001, peak * 0.42),
        t + Math.min(layerDur * 0.35, 0.26),
      );
      g.gain.exponentialRampToValueAtTime(0.0001, t + layerDur);
      src.connect(filt).connect(g).connect(panner);
      src.start(t, Math.random() * 0.4, layerDur + 0.05);
      src.stop(t + layerDur + 0.05);
      this.trackFanfareNode(src);
      this.trackFanfareNode(filt);
      this.trackFanfareNode(g);
      this.registerVoiceCleanup([src], [src, filt, g]);
    };

    addLayer('highpass', 5600, 0.7, vol, 1, 0.004);
    addLayer('bandpass', 3500, 0.68, vol * 0.62, 0.88, 0.003);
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
    const totalSec = 2.92;
    const ctx = this.ensure();
    if (!ctx) return totalSec;
    this.stopFanfare();
    const bus = this.buildFanfareOutput(ctx, {
      reverbWet: 0.16,
      wetHp: 210,
      wetLp: 6200,
      threshold: -16,
      knee: 16,
      ratio: 3.2,
      compAttack: 0.004,
      compRelease: 0.18,
      makeup: 1.04,
    });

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
      this.fmBrass(freq, dur, vol, when, {
        lead: true,
        attack: 0.014,
        leadBright: 1.02,
        pan: 0.08,
        vibrato: dur >= 0.45,
      });
    }

    const harmony = [
      // Bb
      [233.08, 0.40, 0.31, 0.065], [349.23, 0.40, 0.31, 0.05],
      // Eb
      [311.13, 1.12, 0.31, 0.06], [466.16, 1.12, 0.31, 0.045],
      // F
      [349.23, 1.84, 0.29, 0.06], [440.00, 1.84, 0.29, 0.045],
    ];
    const groupedHarmony = new Map();
    for (const [freq, when, dur, vol] of harmony) {
      let group = groupedHarmony.get(when);
      if (!group) {
        group = { dur, freqs: [], vols: [] };
        groupedHarmony.set(when, group);
      }
      group.freqs.push(freq);
      group.vols.push(vol);
    }
    for (const [when, group] of groupedHarmony) {
      this.fmBrassChord(when, group.dur, group.freqs, group.vols, {
        attack: 0.018,
        bright: 1420,
      });
    }

    const finalChord = [
      [174.61, 2.14, 0.80, 0.062], [233.08, 2.14, 0.80, 0.066],
      [293.66, 2.14, 0.80, 0.055], [349.23, 2.14, 0.80, 0.052],
      [466.16, 2.14, 0.80, 0.045],
    ];
    this.fmBrassChord(
      2.14,
      0.80,
      finalChord.map((note) => note[0]),
      finalChord.map((note) => note[3]),
      { attack: 0.022, bright: 1500 },
    );

    const bass = [
      [116.54, 0.40, 0.31, 0.115], [155.56, 1.12, 0.31, 0.115],
      [174.61, 1.84, 0.29, 0.115], [116.54, 2.14, 0.80, 0.145],
    ];
    for (const [freq, when, dur, vol] of bass) {
      this.tubaBass(freq, when, dur, vol);
    }

    this.timpani(116.54, 0.40, 0.42, 0.15, { pan: 0.20 });
    this.timpani(77.78, 1.12, 0.42, 0.15, { pan: 0.22 });
    this.timpani(87.31, 1.84, 0.34, 0.14, { pan: 0.24 });
    this.timpani(116.54, 2.14, 0.88, 0.19, { pan: 0.20 });

    this.quietCrowdForFanfare(totalSec);
    this.scheduleFanfareCleanup(bus, 3350);
    return totalSec;
  }

  postFanfare(isG1 = true, fanfareType = null) {
    if (!isG1) return this.standardPostFanfare();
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
