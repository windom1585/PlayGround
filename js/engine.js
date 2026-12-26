// 蒼穹のターフ — race simulation engine
// A deterministic, seeded pace-and-kick model. No external dependencies.

export const STYLES = ['逃げ', '先行', '差し', '追込'];

export const STYLE_INFO = {
  '逃げ': { key: 'nige', early: 0.0082, mid: 0.0020, late: -0.0062, fatigue: 1.0, paceSens: 1.0, color: '#e0603f' },
  '先行': { key: 'senko', early: 0.0040, mid: 0.0030, late: -0.0010, fatigue: 0.55, paceSens: 0.55, color: '#d9a441' },
  '差し': { key: 'sashi', early: -0.0030, mid: 0.0005, late: 0.0052, fatigue: 0.15, paceSens: -0.55, color: '#3d8f7a' },
  '追込': { key: 'oikomi', early: -0.0070, mid: -0.0020, late: 0.0090, fatigue: 0.0, paceSens: -1.0, color: '#4d6fb0' },
};

const ABILITY_COEF = 0.00062;
const START_COEF = 0.030;
const KICK_COEF = 0.040;
const GRIT_COEF = 0.012;
const FATIGUE_COEF = 0.012;
const PACE_COEF = 0.0042;

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rng) {
  let u = 0, v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function randomSeed() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] >>> 0;
  }
  return (Math.random() * 0xFFFFFFFF) >>> 0;
}

function statWeights(distance) {
  if (distance <= 1600) return { speed: 0.32, stamina: 0.14, kick: 0.22, start: 0.18, grit: 0.14 };
  if (distance <= 1800) return { speed: 0.28, stamina: 0.22, kick: 0.24, start: 0.14, grit: 0.12 };
  if (distance <= 2000) return { speed: 0.25, stamina: 0.28, kick: 0.24, start: 0.11, grit: 0.12 };
  return { speed: 0.22, stamina: 0.33, kick: 0.24, start: 0.09, grit: 0.12 };
}

function baseSpeedFor(distance) {
  if (distance <= 1600) return 17.0;
  if (distance <= 1800) return 16.8;
  if (distance <= 2000) return 16.6;
  return 16.4;
}

export function formBoostFrom(energy, condition) {
  const form = energy * 0.45 + condition * 0.55;
  return ((form - 70) / 100) * 0.012;
}

/**
 * Build the immutable context used by every simulation of a race.
 * `horses` is the full 8-runner field (rivals + player's horse).
 */
export function buildRaceContext(race, horses) {
  const distance = race.distance;
  const weights = statWeights(distance);
  const raw = horses.map((h) => {
    const s = h.stats;
    return s.speed * weights.speed + s.stamina * weights.stamina + s.kick * weights.kick + s.start * weights.start + s.grit * weights.grit;
  });
  const meanRaw = raw.reduce((a, b) => a + b, 0) / raw.length;
  const baseSpeed = baseSpeedFor(distance);
  const baseTime = distance / baseSpeed;

  const runners = horses.map((h, i) => {
    const st = STYLE_INFO[h.style] || STYLE_INFO['先行'];
    const s = h.stats;
    const formBoost = h.formBoost || 0;
    return {
      horse: h,
      index: i,
      num: h.num,
      style: st,
      abilityTerm: (raw[i] - meanRaw) * ABILITY_COEF + formBoost,
      startTerm: ((s.start - 70) / 100) * START_COEF,
      kickTerm: ((s.kick - 70) / 100) * KICK_COEF,
      gritTerm: ((s.grit - 70) / 100) * GRIT_COEF,
      fatigueBase: (1 - s.stamina / 100) * FATIGUE_COEF * (st.fatigue + 0.25),
    };
  });

  const frontCount = horses.reduce((n, h) => n + (h.style === '逃げ' ? 1 : h.style === '先行' ? 0.5 : 0), 0);
  const pHigh = clamp(0.16 + frontCount * 0.055, 0.12, 0.55);
  const pSlow = clamp(0.30 - frontCount * 0.035, 0.10, 0.35);
  const paceProbs = { high: pHigh, average: Math.max(0.1, 1 - pHigh - pSlow), slow: pSlow };

  return { race, horses, runners, distance, weights, baseSpeed, baseTime, paceProbs };
}

function samplePace(ctx, rng) {
  const r = rng();
  const p = ctx.paceProbs;
  if (r < p.high) return 'high';
  if (r < p.high + p.average) return 'average';
  return 'slow';
}

function makeNoise(rng) {
  return {
    form: gaussian(rng) * 0.0026,
    gate: gaussian(rng) * 0.0042,
    kick: gaussian(rng) * 0.0034,
  };
}

function velocityAt(r, p, pace, noise) {
  const st = r.style;
  const earlyW = 1 - smooth(0.28, 0.52, p);
  const midW = smooth(0.25, 0.45, p) * (1 - smooth(0.65, 0.85, p));
  const lateW = smooth(0.58, 0.82, p);
  const startW = 1 - smooth(0.06, 0.22, p);
  const paceSign = pace === 'high' ? -1 : pace === 'slow' ? 1 : 0;

  let v = 1 + r.abilityTerm + noise.form;
  v += earlyW * st.early + midW * st.mid + lateW * (st.late + r.gritTerm + paceSign * st.paceSens * PACE_COEF);
  v += startW * (r.startTerm + noise.gate);
  v += lateW * (r.kickTerm + noise.kick);
  v -= r.fatigueBase * smooth(0.55, 0.95, p) * (pace === 'high' ? 1.25 : 1);
  return v;
}

/** Fast simulation used for odds / popularity. Returns finishing order (indices). */
function simulateFast(ctx, rng) {
  const n = ctx.runners.length;
  const pace = samplePace(ctx, rng);
  const noises = ctx.runners.map(() => makeNoise(rng));
  const progress = new Float64Array(n);
  const finish = new Float64Array(n).fill(Infinity);
  const steps = 150;
  const dt = 1 / steps;
  let active = n;
  for (let step = 1; step <= 300 && active > 0; step++) {
    const p = (step - 0.5) / steps;
    for (let i = 0; i < n; i++) {
      if (finish[i] !== Infinity) continue;
      const v = velocityAt(ctx.runners[i], p, pace, noises[i]);
      const prev = progress[i];
      const next = prev + v * dt;
      if (next >= 1) {
        const frac = (1 - prev) / (next - prev);
        finish[i] = (step - 1 + frac) * dt;
        progress[i] = 1;
        active--;
      } else {
        progress[i] = next;
      }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => finish[a] - finish[b]);
  return { order, finish, pace };
}

/** Detailed simulation with full progress paths, sectionals and call events. */
export function simulateRaceDetailed(ctx, seed) {
  const rng = mulberry32(seed);
  const n = ctx.runners.length;
  const pace = samplePace(ctx, rng);
  const noises = ctx.runners.map(() => makeNoise(rng));
  const steps = 240;
  const dt = 1 / steps;
  const maxSteps = 420;
  const paths = Array.from({ length: n }, () => new Float32Array(maxSteps + 1));
  const finish = new Float64Array(n).fill(Infinity);
  let active = n;
  let lastStep = 0;

  for (let step = 1; step <= maxSteps && active > 0; step++) {
    const p = (step - 0.5) / steps;
    for (let i = 0; i < n; i++) {
      if (finish[i] !== Infinity) {
        paths[i][step] = 1;
        continue;
      }
      const v = velocityAt(ctx.runners[i], p, pace, noises[i]);
      const prev = paths[i][step - 1];
      const next = prev + v * dt;
      if (next >= 1) {
        const frac = (1 - prev) / (next - prev);
        finish[i] = (step - 1 + frac) * dt;
        paths[i][step] = 1;
        active--;
        lastStep = Math.max(lastStep, step);
      } else {
        paths[i][step] = next;
      }
    }
  }
  // Fill any trailing steps (safety) and trim arrays.
  const maxFinish = Math.max(...finish.filter(Number.isFinite));
  const trimStep = Math.min(maxSteps, Math.ceil(maxFinish * steps) + 1);
  for (let i = 0; i < n; i++) {
    for (let s = 0; s <= trimStep; s++) {
      if (paths[i][s] === 0 && s > 0 && finish[i] !== Infinity && s / steps >= finish[i]) paths[i][s] = 1;
    }
    paths[i] = paths[i].slice(0, trimStep + 1);
  }

  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => finish[a] - finish[b]);
  const times = finish.map((f) => f * ctx.baseTime);
  const last3f = finish.map((f, i) => {
    const target = 1 - 600 / ctx.distance;
    const path = paths[i];
    let t600 = 0;
    for (let s = 1; s < path.length; s++) {
      if (path[s] >= target) {
        const prev = path[s - 1];
        const frac = (target - prev) / Math.max(1e-9, path[s] - prev);
        t600 = (s - 1 + frac) / steps;
        break;
      }
    }
    return Math.max(0, (f - t600) * ctx.baseTime);
  });

  const winnerFinish = finish[order[0]];
  const margins = finish.map((f) => (f - winnerFinish) * ctx.baseTime);
  const photoFinish = margins[order[1]] < 0.065;

  const sim = {
    ctx, seed, pace, order, finish, times, last3f, margins, photoFinish,
    paths, steps, maxFinish, winnerFinish, trimStep,
    callEvents: [],
  };
  sim.callEvents = buildCallEvents(sim);
  return sim;
}

export function progressAt(sim, horseIndex, tau) {
  const path = sim.paths[horseIndex];
  const x = clamp(tau * sim.steps, 0, path.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  const a = path[i];
  const b = path[Math.min(path.length - 1, i + 1)];
  return a + (b - a) * f;
}

export function orderAtTau(sim, tau) {
  const n = sim.paths.length;
  const arr = Array.from({ length: n }, (_, i) => i);
  const prog = arr.map((i) => progressAt(sim, i, tau));
  arr.sort((a, b) => {
    const pa = prog[a], pb = prog[b];
    if (pa >= 1 && pb >= 1) return sim.finish[a] - sim.finish[b];
    return pb - pa;
  });
  return arr;
}

export function gapAtTau(sim, tau, order) {
  const leader = order[0];
  const lp = progressAt(sim, leader, tau);
  const lf = sim.finish[leader];
  const out = new Map();
  for (const idx of order) {
    const p = progressAt(sim, idx, tau);
    let gap;
    if (p >= 1 && lp >= 1) {
      gap = ((sim.finish[idx] - lf) * sim.ctx.baseTime) / 0.165;
    } else {
      gap = ((lp - p) * sim.ctx.distance) / 2.4;
    }
    out.set(idx, Math.max(0, gap));
  }
  return out;
}

function buildCallEvents(sim) {
  const { ctx, paths } = sim;
  const n = paths.length;
  const playerIdx = ctx.runners.findIndex((r) => r.horse.isPlayer);
  const name = (idx) => ctx.runners[idx].horse.name;
  const posOf = (idx, order) => order.indexOf(idx) + 1;
  const events = [];
  const push = (tau, text) => events.push({ tau, text });

  const order0 = orderAtTau(sim, 0.015);
  push(0, `ゲートが開きました！${name(order0[0])}が先手を取る！`);
  if (playerIdx >= 0) {
    const pp = posOf(playerIdx, order0);
    events[0].text = pp === 1
      ? `ゲートが開きました！${name(playerIdx)}が好スタートを決めた！`
      : `ゲートが開きました！${name(order0[0])}が先手、${name(playerIdx)}は${pp}番手のスタート。`;
  }

  const o18 = orderAtTau(sim, 0.18);
  push(0.18, `先頭は${name(o18[0])}、${name(o18[1])}が続く。`);
  if (playerIdx >= 0) events[events.length - 1].text += `${name(playerIdx)}は${posOf(playerIdx, o18)}番手。`;

  const o38 = orderAtTau(sim, 0.38);
  push(0.38, `${name(o38[0])}がペースを握る。`);
  if (playerIdx >= 0) events[events.length - 1].text += `${name(playerIdx)}は${posOf(playerIdx, o38)}番手で運ぶ。`;

  const o55 = orderAtTau(sim, 0.55);
  push(0.55, `折り返し、先頭は${name(o55[0])}。${name(o55[1])}との差は${gapAtTau(sim, 0.55, o55).get(o55[1]).toFixed(1)}馬身。`);

  // Find the biggest mover between 45% and 70%.
  let mover = 0, bestGain = -Infinity;
  for (let i = 0; i < n; i++) {
    const gain = progressAt(sim, i, 0.70) - progressAt(sim, i, 0.45);
    if (gain > bestGain) { bestGain = gain; mover = i; }
  }
  const o70 = orderAtTau(sim, 0.70);
  let t70 = `残り800m、先頭は${name(o70[0])}！`;
  if (mover !== o70[0] && posOf(mover, o70) <= 5) t70 += `${name(mover)}が上がってきた！`;
  if (playerIdx >= 0) t70 += `${name(playerIdx)}は${posOf(playerIdx, o70)}番手。`;
  push(0.70, t70);

  const o82 = orderAtTau(sim, 0.82);
  push(0.82, `残り400m！${name(o82[0])}と${name(o82[1])}の叩き合い！`);
  if (playerIdx >= 0 && posOf(playerIdx, o82) <= 4) events[events.length - 1].text += `${name(playerIdx)}も外から迫る！`;

  const o91 = orderAtTau(sim, 0.91);
  let t91 = `残り200m！${name(o91[0])}、${name(o91[1])}を振り切れるか！`;
  if (playerIdx >= 0) {
    const pp = posOf(playerIdx, o91);
    if (pp === 1) t91 = `残り200m！${name(playerIdx)}が先頭だ！後続を振り切れるか！`;
    else if (pp <= 4) t91 += `${name(playerIdx)}は${pp}番手から襲いかかる！`;
  }
  push(0.91, t91);

  const winner = sim.order[0];
  let finishText = `ゴールイン！${name(winner)}が1着！`;
  if (playerIdx >= 0) {
    const pp = sim.order.indexOf(playerIdx) + 1;
    finishText += `${name(playerIdx)}は${pp}着。`;
  }
  push(sim.winnerFinish, finishText);
  return events;
}

// ---------------------------------------------------------------------------
// Odds / popularity (Monte Carlo)
// ---------------------------------------------------------------------------

const oddsCache = new Map();

export function oddsCacheKey(race, horses) {
  return race.id + '|' + horses.map((h) => `${h.num}:${h.name}:${h.style}:${h.stats.speed},${h.stats.stamina},${h.stats.kick},${h.stats.start},${h.stats.grit}:${(h.formBoost || 0).toFixed(4)}`).join('|');
}

export function computeOdds(ctx, nSims = 1600) {
  const n = ctx.runners.length;
  const rng = mulberry32(hashString(ctx.race.id + ':odds:' + ctx.horses.map((h) => h.name + h.stats.speed + h.stats.stamina + h.stats.kick + h.stats.start + h.stats.grit).join(',')));
  const win = new Array(n).fill(0);
  const place = new Array(n).fill(0);
  for (let s = 0; s < nSims; s++) {
    const { order } = simulateFast(ctx, rng);
    win[order[0]]++;
    place[order[0]]++;
    place[order[1]]++;
    place[order[2]]++;
  }
  const takeout = 0.22;
  const winOdds = win.map((c) => roundOdds((1 - takeout) / ((c + 0.5) / (nSims + 4))));
  const placeOdds = place.map((c) => roundOdds((1 - takeout) / ((c + 0.5) / (nSims + 4))));
  const popularity = Array.from({ length: n }, (_, i) => i)
    .sort((a, b) => winOdds[a] - winOdds[b] || a - b)
    .map((idx, rank) => ({ idx, rank: rank + 1 }));
  const popByIndex = new Array(n);
  popularity.forEach(({ idx, rank }) => { popByIndex[idx] = rank; });
  return { winOdds, placeOdds, popByIndex, winProb: win.map((c) => c / nSims), nSims };
}

function roundOdds(v) {
  return Math.min(999.9, Math.max(1.1, Math.floor(v * 10) / 10));
}

export function getOdds(race, horses) {
  const key = oddsCacheKey(race, horses);
  if (oddsCache.has(key)) return oddsCache.get(key);
  const ctx = buildRaceContext(race, horses);
  const odds = computeOdds(ctx);
  oddsCache.set(key, odds);
  return odds;
}

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

export function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

export function marginLabel(gap) {
  if (!Number.isFinite(gap)) return '—';
  if (gap <= 0.001) return '—';
  if (gap < 0.045) return 'ハナ';
  if (gap < 0.09) return 'アタマ';
  if (gap < 0.17) return 'クビ';
  if (gap < 0.26) return '1/2馬身';
  if (gap < 0.42) return '3/4馬身';
  if (gap < 0.58) return '1馬身';
  return `${(gap / 0.165).toFixed(1)}馬身`;
}

export function paceLabel(pace) {
  return pace === 'high' ? 'ハイペース' : pace === 'slow' ? 'スローペース' : '平均ペース';
}

export function paceForecast(ctx) {
  const p = ctx.paceProbs;
  const best = p.high >= p.average && p.high >= p.slow ? 'high' : p.slow >= p.average ? 'slow' : 'average';
  return {
    key: best,
    label: paceLabel(best),
    probs: p,
    hint: best === 'high' ? '前傾ラップ。差し・追込が浮上しやすい。' : best === 'slow' ? '落ち着いた流れ。逃げ・先行が残りやすい。' : '平均的な流れ。地力と立ち回りがものを言う。',
  };
}
