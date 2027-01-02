// 蒼穹のターフ — race simulation engine
// A deterministic, seeded "Derby Stallion" style pace-and-kick model:
// each runner has its own running style, jockey tactics (go / makuri timing),
// stamina budget, late kick and stretch-duel grit. No external dependencies.

import {
  RACE_STYLES, getJockeyById, getHorseJockeySetup, evaluateJockeyFit,
  weightAllowanceApplies, JOCKEY_RANK_EXECUTION, jockeyCallText,
} from './jockeys.js';
import { buildGearMods, formatGearName, isHighTensionHorse } from './gear.js';
import { getTrainerMods, hasTrainerId } from './trainers.js';
import {
  resolveTrackCondition, resolveCourseTags, trackStaminaMultiplier, trackStyleMultiplier,
  courseStaminaMultiplier, courseStyleMultiplier, venueStyleMultiplier, venueAbilityBonus,
  venueStaminaMultiplier, venueCommentary,
} from './track.js';

export const STYLES = ['逃げ', '先行', '差し', '追込'];

// Style profile used by the simulation. `early`/`mid`/`late` are cruising-speed
// offsets (fraction of race distance per unit race time). `kickMul` scales the
// rider's late asking, `drain` scales stamina use, `paceSens` is how strongly
// the horse is helped by a slow pace or hurt by a fast one late.
// `frontness` drives how much the horse follows the field pace early.
export const STYLE_INFO = {
  '逃げ': { key: 'nige', label: '逃げ', early: 0.0115, mid: 0.0028, late: -0.0082, kickMul: 0.76, drain: 1.06, paceSens: 1.3, frontness: 1.0, goTau: 0.585, color: '#e0603f' },
  '先行': { key: 'senko', label: '先行', early: 0.0032, mid: 0.0026, late: -0.0018, kickMul: 0.93, drain: 1.04, paceSens: 0.4, frontness: 0.62, goTau: 0.615, color: '#d9a441' },
  '差し': { key: 'sashi', label: '差し', early: -0.0020, mid: 0.0004, late: 0.0066, kickMul: 1.21, drain: 0.92, paceSens: -0.6, frontness: 0.16, goTau: 0.64, color: '#3d8f7a' },
  '追込': { key: 'oikomi', label: '追込', early: -0.0050, mid: -0.0014, late: 0.0108, kickMul: 1.41, drain: 0.82, paceSens: -1.1, frontness: 0.0, goTau: 0.665, color: '#4d6fb0' },
};

const ABILITY_COEF = 0.00095;
const START_COEF = 0.032;
const GRIT_COEF = 0.024;
const PACE_COEF = 0.0058;
const BASE_DRAIN = 0.74;
const KICK_DRAIN = 0.17;
const MAKURI_DRAIN = 0.21;
const FORM_NOISE = 0.0022;
const GATE_NOISE = 0.0044;
const KICK_NOISE = 0.16;
const DUEL_NOISE = 0.0013;

const PACE_TABLE = {
  high: { speed: 0.0065, intensity: 1.22, sign: -1 },
  average: { speed: 0.0, intensity: 1.0, sign: 0 },
  slow: { speed: -0.0065, intensity: 0.78, sign: 1 },
};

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

// Distance boundaries match DISTANCE_APTITUDES in data.js:
// sprint <=1400m, mile <=1800m, middle <=2400m, long >2400m.
function statWeights(distance) {
  if (distance <= 1400) return { speed: 0.34, stamina: 0.12, kick: 0.21, start: 0.20, grit: 0.13 };
  if (distance <= 1800) return { speed: 0.29, stamina: 0.20, kick: 0.24, start: 0.15, grit: 0.12 };
  if (distance <= 2400) return { speed: 0.25, stamina: 0.28, kick: 0.24, start: 0.11, grit: 0.12 };
  return { speed: 0.20, stamina: 0.38, kick: 0.22, start: 0.08, grit: 0.12 };
}

const DRAIN_SCALE_ANCHORS = [
  [1200, 0.84],
  [1600, 0.94],
  [2000, 1.04],
  [2400, 1.13],
  [3000, 1.25],
  [3200, 1.29],
];

// Long-trip stamina reserve keeps standard-stamina rivals alive in 3000-3200m
// races after the higher distance drain is applied, so fields do not all stall.
export function longTripStaminaReserve(distance) {
  const d = Number.isFinite(Number(distance)) ? Number(distance) : 1600;
  return clamp((d - 2400) / 800, 0, 1) * 0.08;
}

// Piecewise-linear distance stamina load: gradual from 1200m through 3200m.
export function drainScaleForDistance(distance) {
  const d = Number.isFinite(Number(distance)) ? Number(distance) : 1600;
  const first = DRAIN_SCALE_ANCHORS[0];
  const last = DRAIN_SCALE_ANCHORS[DRAIN_SCALE_ANCHORS.length - 1];
  if (d <= first[0]) return first[1];
  if (d >= last[0]) return last[1];
  for (let i = 0; i < DRAIN_SCALE_ANCHORS.length - 1; i++) {
    const [d0, v0] = DRAIN_SCALE_ANCHORS[i];
    const [d1, v1] = DRAIN_SCALE_ANCHORS[i + 1];
    if (d <= d1) return v0 + ((d - d0) / (d1 - d0)) * (v1 - v0);
  }
  return last[1];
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
export function rivalDifficultyForRace(race) {
  const key = String(race?.gradeKey || '').toLowerCase();
  const id = String(race?.id || '');
  let mul = { maiden: 0.95, one: 0.97, two: 0.99, open: 1.0, g3: 1.0, g2: 1.01, g1: 1.03, arc: 1.07, dubai: 1.07, bc: 1.07 }[key] ?? 1.0;
  const minAge = race?.minAge ?? race?.age ?? 3;
  if (minAge >= 4) mul += 0.015;
  if (id === 'satsuki-sho') mul += 0.005;
  else if (id === 'tokyo-yushun') mul += 0.01;
  else if (id === 'kikka-sho') mul += 0.015;
  return clamp(mul, 0.9, 1.12);
}

const JOCKEY_RANK_BONUS = { S: 0.0030, A: 0.0019, B: 0.0010, C: 0.0002 };

/**
 * Build the compact jockey / instruction modifier bundle for one runner.
 * Only horses carrying a jockeyId (the player's horse) receive modifiers, so
 * rival simulations and the title animation keep their original behaviour.
 */
function buildJockeyMods(race, h) {
  if (!h || !h.jockeyId) return null;
  const jockey = getJockeyById(h.jockeyId);
  const setup = getHorseJockeySetup(h);
  const tempoId = setup.tempoId;
  const style = RACE_STYLES.includes(h.style) ? h.style : setup.naturalStyle;
  const distance = Number(race?.distance) || 1600;
  const surface = race?.surface || '芝';
  const going = race?.going || '良';
  const fit = evaluateJockeyFit(jockey, { style, tempoId, distance, surface, going, longshot: !!h.longshot });
  const rankBonus = JOCKEY_RANK_BONUS[jockey.rank] || 0;
  const fitBonus = fit.matched ? (fit.count >= 2 ? 0.0030 : 0.0018) : 0;
  const allowanceKg = jockey.allowanceKg > 0 && weightAllowanceApplies(race) ? Number(jockey.allowanceKg) : 0;
  let executionProb = JOCKEY_RANK_EXECUTION[jockey.rank] ?? 0.75;
  if (jockey.special === 'steady') executionProb += 0.07;
  if (jockey.special === 'rookie') executionProb -= 0.08;
  executionProb = clamp(executionProb, 0.42, 0.98);

  let abilityBonus = rankBonus + fitBonus + allowanceKg * 0.0008;
  let startBonus = 0;
  let gritBonus = 0;
  let kickMul = 1;
  let staminaBonus = 0;
  let drainMul = 1;
  let goTauOffset = 0;
  let earlyOffset = 0;
  let lateOffset = 0;
  let blockedChance = 0;
  let upsetFlag = false;

  switch (jockey.special) {
    case 'duel':
      if (style === '追込' || tempoId === 'early') { abilityBonus += 0.0012; gritBonus += 0.0012; }
      break;
    case 'relaxHang':
      if (tempoId === 'relax') drainMul *= 0.93;
      earlyOffset += 0.0004;
      break;
    case 'nige':
      if (style === '逃げ') { earlyOffset += 0.0014; drainMul *= 0.96; }
      break;
    case 'waitKick':
      if (tempoId === 'wait') kickMul *= 1.05;
      break;
    case 'sprintPos':
      if (distance <= 1600) startBonus += 0.010;
      break;
    case 'stayDrain':
      if (distance >= 2400) { staminaBonus += 0.03; drainMul *= 0.94; }
      break;
    case 'dirtPower':
      if (surface === 'ダート') abilityBonus += 0.0022;
      break;
    case 'upset':
      if (fit.matched) { abilityBonus += 0.0024; upsetFlag = true; }
      break;
    case 'youthFront':
      if (style === '逃げ' || style === '先行') startBonus += 0.007;
      break;
    case 'steady':
      abilityBonus += 0.0003;
      break;
    default:
      break;
  }

  if (tempoId === 'early') {
    goTauOffset -= 0.05;
    kickMul *= 0.96;
    drainMul *= 1.06;
  } else if (tempoId === 'wait') {
    goTauOffset += 0.055;
    kickMul *= 1.07;
    drainMul *= 0.98;
    blockedChance = Math.max(0, 0.14 - (jockey.special === 'waitKick' ? 0.06 : 0));
  } else if (tempoId === 'relax') {
    goTauOffset += 0.015;
    drainMul *= 0.93;
    kickMul *= 0.98;
    earlyOffset -= 0.0010;
    lateOffset += 0.0005;
  }

  return {
    id: jockey.id, name: jockey.name, rank: jockey.rank, special: jockey.special, style,
    tempoId, fitMatched: fit.matched, fitCount: fit.count, allowanceKg,
    executionProb, abilityBonus, startBonus, gritBonus, kickMul, staminaBonus, drainMul,
    goTauOffset, earlyOffset, lateOffset, blockedChance, upsetFlag,
  };
}

export function buildRaceContext(race, horses) {
  const distance = race.distance;
  const trackCondition = resolveTrackCondition(race);
  const weights = statWeights(distance);
  const difficultyMul = rivalDifficultyForRace(race);
  const simStats = horses.map((h) => {
    if (h.isPlayer || difficultyMul === 1) return h.stats;
    const k = difficultyMul;
    return {
      speed: clamp(h.stats.speed * k, 0, 105),
      stamina: clamp(h.stats.stamina * k, 0, 105),
      kick: clamp(h.stats.kick * k, 0, 105),
      start: clamp(h.stats.start * k, 0, 105),
      grit: clamp(h.stats.grit * k, 0, 105),
    };
  });
  const raw = horses.map((h, i) => {
    const s = simStats[i];
    return s.speed * weights.speed + s.stamina * weights.stamina + s.kick * weights.kick + s.start * weights.start + s.grit * weights.grit;
  });
  const meanRaw = raw.reduce((a, b) => a + b, 0) / raw.length;
  const baseSpeed = baseSpeedFor(distance);
  const baseTime = distance / baseSpeed;
  // Longer trips demand more from the stamina budget, making stamina a live
  // factor rather than only a weight in the overall ability score.
  const drainScale = drainScaleForDistance(distance);
  const longReserve = longTripStaminaReserve(distance);
  const duelRange = 3.7 / distance;

  const runners = horses.map((h, i) => {
    const st = STYLE_INFO[h.style] || STYLE_INFO['先行'];
    const s = simStats[i];
    const formBoost = h.formBoost || 0;
    const jockeyMods = buildJockeyMods(race, h);
    const trainerMods = hasTrainerId(h.trainerId) ? getTrainerMods(h.trainerId) : null;
    // Gear applies to both the player's horse and auto-geared rivals.
    const gearMods = buildGearMods(race, h);
    // World Stars Jockey Invitational: invited jockeys add only a small,
    // style-fit-weighted nudge so the base race balance remains intact.
    const invitedJockey = h.invitedJockey && typeof h.invitedJockey === 'object' ? h.invitedJockey : null;
    const invitedFit = !!invitedJockey
      && Array.isArray(invitedJockey.fitStyles)
      && invitedJockey.fitStyles.includes(h.style);
    const invitedAbilityBonus = invitedJockey
      ? (Number(invitedJockey.bonus?.ability) || 0) * (invitedFit ? 1 : 0.35)
      : 0;
    const invitedStartBonus = invitedJockey && invitedFit
      ? (Number(invitedJockey.bonus?.start) || 0)
      : 0;
    const invitedKickMul = invitedJockey && invitedFit
      ? (Number(invitedJockey.bonus?.kickMul) || 1)
      : 1;
    // Track condition: stamina drain rises on wet ground, front runners are
    // favoured over closers, and wet-track gear halves the extra drain.
    // Course feature tags multiply on top of the track-condition modifiers.
    const trackStaminaMul = trackStaminaMultiplier(race, h.gearId)
      * courseStaminaMultiplier(race)
      * venueStaminaMultiplier(race)
      * ((trackCondition !== '良' && trainerMods) ? trainerMods.wetStaminaMul : 1);
    const trackStyleMul = trackStyleMultiplier(race, h.style)
      * courseStyleMultiplier(race, h.style)
      * venueStyleMultiplier(race, h.style);
    // Hidden and revealed distance aptitudes both shape race performance and stamina use.
    const aptitudeTerm = Number.isFinite(Number(h.aptitudeMod)) ? Number(h.aptitudeMod) : 0;
    const aptitudeStaminaMul = Number.isFinite(Number(h.aptitudeStaminaMul)) && Number(h.aptitudeStaminaMul) > 0
      ? Number(h.aptitudeStaminaMul)
      : 1;
    const surface = race?.surface === 'ダート' ? 'ダート' : '芝';
    const surfaceTrainerBonus = trainerMods?.surfaceRaceBonus?.[surface] || 0;
    const wetTrainerBonus = trackCondition !== '良' ? (trainerMods?.wetAbilityBonus || 0) : 0;
    const gradeKey = String(race?.gradeKey || '').toLowerCase();
    const gradeText = String(race?.grade || '').trim();
    const isTopRace = gradeKey === 'g1' || gradeKey === 'arc' || gradeKey === 'dubai' || gradeKey === 'bc'
      || /^(GI|G1)$/i.test(gradeText);
    const topRaceTrainerBonus = isTopRace ? (trainerMods?.topRaceAbilityBonus || 0) : 0;
    const kickAmp = (0.0165 + (s.kick - 70) * 0.00042) * st.kickMul
      * (jockeyMods ? jockeyMods.kickMul : 1) * (gearMods?.kickMul || 1) * invitedKickMul;
    return {
      horse: h,
      index: i,
      num: h.num,
      style: st,
      styleName: h.style,
      jockeyMods,
      invitedJockey: invitedJockey || null,
      invitedFit,
      trainerMods,
      gearMods,
      trackStaminaMul,
      trackStyleMul,
      aptitudeStaminaMul,
      abilityTerm: (raw[i] - meanRaw) * ABILITY_COEF + formBoost + aptitudeTerm
        + (jockeyMods?.abilityBonus || 0) + (gearMods?.abilityBonus || 0)
        + invitedAbilityBonus
        + (trainerMods?.raceAbilityBonus || 0) + surfaceTrainerBonus
        + wetTrainerBonus + topRaceTrainerBonus + venueAbilityBonus(race, s),
      startTerm: ((s.start - 70) / 100) * START_COEF + (jockeyMods?.startBonus || 0) + (gearMods?.startBonus || 0) + invitedStartBonus,
      gritTerm: ((s.grit - 80) / 100) * GRIT_COEF + (jockeyMods?.gritBonus || 0) + (gearMods?.gritBonus || 0),
      kickAmp,
      staminaPool: 0.50 + clamp(s.stamina, 0, 120) / 100 * 0.62 + longReserve
        + (jockeyMods?.staminaBonus || 0) + (gearMods?.staminaBonus || 0),
      staminaStat: s.stamina,
      kickStat: s.kick,
      speedStat: s.speed,
      startStat: s.start,
      gritStat: s.grit,
      // Legacy fields kept for any external read of runner metadata.
      kickTerm: ((s.kick - 70) / 100) * 0.04,
      fatigueBase: (1 - s.stamina / 100) * 0.012 * (st.drain * 0.8 + 0.2),
    };
  });

  const frontCount = horses.reduce((n, h) => n + (h.style === '逃げ' ? 1 : h.style === '先行' ? 0.5 : 0), 0);
  // The strongest front-runner's dash influences how fast the field goes.
  let frontTempo = 0;
  let bestFront = -Infinity;
  for (const r of runners) {
    if (r.style.frontness >= 0.6) {
      const tempo = (r.speedStat + r.startStat) / 2;
      if (tempo > bestFront) { bestFront = tempo; frontTempo = tempo; }
    }
  }
  const tempoBias = bestFront > -Infinity ? clamp((frontTempo - 82) / 100, -0.05, 0.08) : 0;
  const pHigh = clamp(0.16 + frontCount * 0.055 + tempoBias, 0.12, 0.55);
  const pSlow = clamp(0.30 - frontCount * 0.035 - tempoBias * 0.55, 0.10, 0.35);
  const paceProbs = { high: pHigh, average: Math.max(0.1, 1 - pHigh - pSlow), slow: pSlow };

  return { race, horses, runners, distance, weights, baseSpeed, baseTime, paceProbs, drainScale, duelRange, difficultyMul, trackCondition };
}

function samplePace(ctx, rng) {
  const r = rng();
  const p = ctx.paceProbs;
  if (r < p.high) return 'high';
  if (r < p.high + p.average) return 'average';
  return 'slow';
}

function makeNoise(rng, runner, pace) {
  const st = runner.style;
  const form = gaussian(rng) * FORM_NOISE;
  const gate = gaussian(rng) * GATE_NOISE;
  const kick = gaussian(rng) * KICK_NOISE;
  const duel = gaussian(rng) * DUEL_NOISE;
  const goJitter = gaussian(rng) * 0.024;
  const moveRoll = rng();
  const moveTiming = rng();

  const mods = runner.jockeyMods;
  const gear = runner.gearMods;
  const horse = runner.horse;
  const breedingEffects = horse?.breedingEffects;
  const lateStartAdd = Number.isFinite(Number(breedingEffects?.lateStartAdd))
    ? clamp(Number(breedingEffects.lateStartAdd), -0.003, 0.15)
    : 0;
  const breedingHangMult = Number.isFinite(Number(breedingEffects?.hangMult))
    ? clamp(Number(breedingEffects.hangMult), 0.75, 2.5)
    : 1;
  let lateStartChance = 0.004;
  if (isHighTensionHorse(horse)) lateStartChance += 0.15;
  lateStartChance += Math.max(0, 65 - runner.startStat) * 0.0008;
  lateStartChance += lateStartAdd;
  if (gear?.id === 'blinkers') lateStartChance *= 0.72;
  else if (gear?.id === 'cheekpieces') lateStartChance *= 0.82;
  else if (gear?.id === 'hood' && gear.highTension) lateStartChance *= 0.8;
  if (mods) lateStartChance *= 1 - clamp((mods.executionProb - 0.72) * 0.2, 0, 0.08);
  if (runner.trainerMods) lateStartChance *= runner.trainerMods.lateStartMul;
  lateStartChance = clamp(lateStartChance, 0.001, 0.45);
  const lateStart = rng() < lateStartChance;
  let goTau = st.goTau + goJitter;
  if (pace === 'high' && st.frontness >= 0.6) goTau -= 0.012;
  if (pace === 'slow' && st.frontness >= 0.6) goTau += 0.014;

  let executed = true;
  let blocked = false;
  let hang = false;
  let upset = false;
  const baseHang = st.frontness >= 0.6 ? 0.10 : 0.05;
  if (mods) {
    const execRoll = rng();
    executed = execRoll >= (1 - mods.executionProb);
    if (mods.tempoId === 'wait') {
      const blockRoll = rng();
      blocked = blockRoll < mods.blockedChance * (executed ? 1 : 1.25);
    }
    const hangMul = mods.tempoId === 'relax'
      ? (mods.special === 'relaxHang' ? 0 : 0.25)
      : 1;
    const hangRoll = rng();
    hang = hangRoll < clamp(baseHang * hangMul * (gear?.hangChanceMul ?? 1) * breedingHangMult, 0, 0.95);
    if (mods.upsetFlag) {
      const upsetRoll = rng();
      upset = upsetRoll < 0.35;
    }
    goTau += mods.goTauOffset * (executed ? 1 : 0.25);
    if (blocked) goTau += 0.02;
    if (!executed) goTau += 0.012;
  } else if (gear && gear.rivalHangRisk > 0) {
    // Rivals only ever hang from a gear side effect (blinkers / cheekpieces).
    const hangRoll = rng();
    hang = hangRoll < clamp(baseHang * gear.rivalHangRisk * 10 * breedingHangMult, 0, 0.95);
  }

  const isCloser = st.key === 'sashi' || st.key === 'oikomi';
  let makuri = false;
  let macStart = 0;
  let macDur = 0;
  let macAmp = 0;
  if (isCloser) {
    // Closers may take matters into their own hands when the pace is soft and
    // the rider fears being left with too much ground to make up.
    const paceProbBase = pace === 'slow' ? 0.44 : pace === 'average' ? 0.22 : 0.07;
    const paceProb = paceProbBase * (mods?.tempoId === 'early' ? 1.15 : mods?.tempoId === 'wait' ? 0.85 : 1);
    const statFactor = clamp(0.72 + (runner.kickStat + runner.staminaStat - 150) * 0.01, 0.5, 1.35);
    if (moveRoll < paceProb * statFactor) {
      makuri = true;
      const base = pace === 'slow' ? 0.455 : 0.485;
      macStart = base + moveTiming * 0.085;
      macDur = 0.17 + moveTiming * 0.07;
      macAmp = (0.0075 + clamp((runner.kickStat - 65) / 100, 0, 0.35) * 0.018) * (1 + gaussian(rng) * 0.1);
      // After spending energy to move up, the final kick comes a little later.
      goTau = Math.max(goTau + 0.02, 0.665 + goJitter * 0.5);
    }
  }

  return { form, gate, kick, duel, goTau, makuri, macStart, macDur, macAmp, executed, blocked, hang, upset, lateStart };
}

/**
 * Shared integrator used by the detailed race and the fast odds Monte Carlo.
 * Race time `tau` is normalised so that actual seconds = tau * ctx.baseTime.
 * Progress is a fraction of the race distance (0..1).
 */
function runRace(ctx, rng, { steps, maxSteps, recordPaths }) {
  const n = ctx.runners.length;
  const pace = samplePace(ctx, rng);
  const temp = PACE_TABLE[pace] || PACE_TABLE.average;
  const noises = ctx.runners.map((r) => makeNoise(rng, r, pace));

  const progress = new Float64Array(n);
  const stamina = new Float64Array(n);
  for (let i = 0; i < n; i++) stamina[i] = ctx.runners[i].staminaPool;
  const finish = new Float64Array(n).fill(Infinity);
  const paths = recordPaths ? Array.from({ length: n }, () => new Float32Array(maxSteps + 1)) : null;
  const dt = 1 / steps;
  let active = n;
  let lastStep = 0;
  const duelFlags = new Uint8Array(n);
  const lateExhausted = new Uint8Array(n);
  const duelRange = ctx.duelRange;

  for (let step = 1; step <= maxSteps && active > 0; step++) {
    const tau = (step - 0.5) * dt;
    const earlyW = 1 - smooth(0.26, 0.46, tau);
    const midW = smooth(0.22, 0.40, tau) * (1 - smooth(0.58, 0.78, tau));
    const lateW = smooth(0.58, 0.80, tau);
    const startW = 1 - smooth(0.04, 0.17, tau);

    // Stretch duels: horses within about 1.5 lengths late in the race fight
    // harder when their grit is high.
    const duelOn = tau > 0.74 && lateW > 0.05;
    if (duelOn) {
      duelFlags.fill(0);
      for (let i = 0; i < n; i++) {
        if (finish[i] !== Infinity) continue;
        const pi = progress[i];
        for (let j = i + 1; j < n; j++) {
          if (finish[j] !== Infinity) continue;
          if (Math.abs(pi - progress[j]) < duelRange) {
            duelFlags[i] = 1;
            duelFlags[j] = 1;
          }
        }
      }
    }

    for (let i = 0; i < n; i++) {
      if (finish[i] !== Infinity) {
        if (recordPaths) paths[i][step] = 1;
        continue;
      }
      const r = ctx.runners[i];
      const st = r.style;
      const d = noises[i];
      const energyRatio = stamina[i] / r.staminaPool;
      const energyMul = clamp(0.22 + energyRatio * 1.55, 0.08, 1.16);

      const jm = r.jockeyMods;
      const gm = r.gearMods;
      let v = 1 + r.abilityTerm + d.form;
      v += startW * (r.startTerm + d.gate);
      // A rare gate stumble costs only a brief beat at the very start.
      if (d.lateStart && tau < 0.006) v *= 0.55;
      const follow = 0.55 + 0.25 * st.frontness;
      v += earlyW * (st.early + temp.speed * follow);
      v += midW * (st.mid + temp.speed * 0.45 * follow);
      v += lateW * (st.late + temp.sign * st.paceSens * PACE_COEF);
      if (gm) {
        v += earlyW * gm.earlyOffset + lateW * gm.lateOffset;
      }
      if (jm) {
        const reliability = d.executed ? 1 : 0.35;
        v += earlyW * jm.earlyOffset * reliability + lateW * jm.lateOffset * reliability;
        if (!d.executed) v -= 0.0008;
      }

      let kickRamp = 0;
      if (tau > d.goTau - 0.025) {
        kickRamp = smooth(d.goTau - 0.025, d.goTau + 0.05, tau)
          * (1 - 0.30 * smooth(d.goTau + 0.10, 1.06, tau));
      }
      let macRamp = 0;
      if (d.makuri && tau > d.macStart - 0.02) {
        macRamp = smooth(d.macStart - 0.02, d.macStart + 0.035, tau)
          * (1 - smooth(d.macStart + d.macDur, d.macStart + d.macDur + 0.09, tau));
      }
      if (kickRamp > 0) {
        let kickFactor = jm ? (d.executed ? 1 : 0.95) : 1;
        if (jm && d.blocked) kickFactor *= 0.86;
        if ((jm || gm) && d.hang) kickFactor *= 0.92;
        if (jm && d.upset) kickFactor *= 1.04;
        v += kickRamp * r.kickAmp * (d.makuri ? 0.76 : 1) * energyMul * (1 + d.kick) * kickFactor;
      }
      if (macRamp > 0) {
        v += macRamp * d.macAmp * energyMul;
      }
      if (stamina[i] < 0) {
        const deficit = -stamina[i] / r.staminaPool;
        v -= Math.min(0.016, deficit * 0.075) * (0.4 + 0.6 * lateW);
      }
      if (duelFlags[i]) {
        v += (r.gritTerm + d.duel + (jm ? jm.gritBonus : 0)) * lateW;
      }
      // 馬場状態による脚質補正は序盤ではなく、中盤以降〜直線で主に効かせる。
      // 補正値そのものは track.js の既存倍率とそのまま合成する。
      const trackStylePhaseW = midW + lateW;
      const trackStyleMulPhase = 1 + (r.trackStyleMul - 1) * trackStylePhaseW;
      v *= trackStyleMulPhase;

      let drain = BASE_DRAIN * temp.intensity * st.drain * ctx.drainScale;
      if (kickRamp > 0) drain += KICK_DRAIN * kickRamp * (d.makuri ? 0.8 : 1);
      if (macRamp > 0) drain += MAKURI_DRAIN * macRamp;
      if (jm || gm) {
        let drainMul = 1;
        if (jm) {
          drainMul *= jm.drainMul;
          if (!d.executed) drainMul *= 1.03;
        }
        if (d.hang) drainMul *= 1.08;
        if (gm) drainMul *= gm.drainMul;
        drain *= drainMul;
      }
      drain *= r.trackStaminaMul * r.aptitudeStaminaMul;
      stamina[i] -= drain * dt;
      if (stamina[i] < -0.35 * r.staminaPool) stamina[i] = -0.35 * r.staminaPool;
      if (tau >= 0.58 && stamina[i] <= 0) lateExhausted[i] = 1;

      const prev = progress[i];
      const next = prev + v * dt;
      if (next >= 1) {
        const frac = clamp((1 - prev) / Math.max(1e-9, next - prev), 0, 1);
        finish[i] = (step - 1 + frac) * dt;
        progress[i] = 1;
        if (recordPaths) paths[i][step] = 1;
        active--;
        lastStep = Math.max(lastStep, step);
      } else {
        // Guard against pathological negative speed while exhausted.
        progress[i] = next > prev ? next : prev;
        if (recordPaths) paths[i][step] = progress[i];
      }
    }
  }

  // Safety net: force-finish any runner still on course after maxSteps.
  if (active > 0) {
    const fallback = maxSteps * dt;
    for (let i = 0; i < n; i++) {
      if (finish[i] === Infinity) {
        finish[i] = fallback;
        progress[i] = 1;
        if (recordPaths) for (let s = 0; s < paths[i].length; s++) paths[i][s] = 1;
      }
    }
  }

  const maxFinish = Math.max(...Array.from(finish).filter(Number.isFinite));
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => finish[a] - finish[b]);

  if (!recordPaths) {
    return { pace, order, finish, maxFinish };
  }

  const trimStep = Math.min(maxSteps, Math.ceil(maxFinish * steps) + 1);
  for (let i = 0; i < n; i++) {
    for (let s = 0; s <= trimStep; s++) {
      if (finish[i] !== Infinity && s / steps >= finish[i] && paths[i][s] === 0) paths[i][s] = 1;
    }
    paths[i] = paths[i].slice(0, trimStep + 1);
  }

  const times = Array.from(finish).map((f) => f * ctx.baseTime);
  const last3f = Array.from(finish).map((f, i) => {
    const target = 1 - 600 / ctx.distance;
    const path = paths[i];
    let t600 = finish[i];
    if (target <= 0) {
      t600 = 0;
    } else {
      for (let s = 1; s < path.length; s++) {
        if (path[s] >= target) {
          const prev = path[s - 1];
          const frac = (target - prev) / Math.max(1e-9, path[s] - prev);
          t600 = (s - 1 + frac) / steps;
          break;
        }
      }
    }
    return Math.max(0, (f - t600) * ctx.baseTime);
  });

  const winnerFinish = finish[order[0]];
  const margins = Array.from(finish).map((f) => (f - winnerFinish) * ctx.baseTime);
  const photoFinish = margins[order[1]] < 0.065;
  const tactics = noises.map((d, i) => ({
    makuri: d.makuri, goTau: d.goTau, macStart: d.macStart, macDur: d.macDur, macAmp: d.macAmp,
    executed: d.executed, blocked: d.blocked, hang: d.hang, upset: d.upset, lateStart: d.lateStart,
    tempoId: ctx.runners[i].jockeyMods?.tempoId || null,
  }));

  return {
    pace, order, finish, paths, steps, times, last3f, margins, photoFinish,
    maxFinish, winnerFinish, trimStep, tactics, noises,
    lateExhausted: Array.from(lateExhausted, (v) => !!v),
  };
}

/** Fast simulation used for odds / popularity. Returns finishing order (indices). */
function simulateFast(ctx, rng) {
  return runRace(ctx, rng, { steps: 120, maxSteps: 240, recordPaths: false });
}

/** Detailed simulation with full progress paths, sectionals and call events. */
export function simulateRaceDetailed(ctx, seed) {
  const rng = mulberry32(seed);
  const res = runRace(ctx, rng, { steps: 240, maxSteps: 420, recordPaths: true });
  const sim = { ...res, ctx, seed };
  sim.callEvents = buildCallEvents(sim);
  return sim;
}

export function progressAt(sim, horseIndex, tau) {
  const path = sim.paths[horseIndex];
  const fin = sim.finish ? sim.finish[horseIndex] : Infinity;
  // Stop exactly on the recorded finish time instead of letting the last
  // sampled step smear the run to the line and compress gaps near the wire.
  if (Number.isFinite(fin) && tau >= fin) return 1;
  const x = clamp(tau * sim.steps, 0, path.length - 1);
  if (Number.isFinite(fin)) {
    const xf = fin * sim.steps;
    const s0 = Math.floor(xf);
    if (x >= s0 && s0 >= 0 && s0 < path.length - 1 && path[s0 + 1] >= 1 - 1e-7) {
      const span = xf - s0;
      if (span > 1e-9) {
        const frac = clamp((x - s0) / span, 0, 1);
        const prev = path[s0];
        return prev + (1 - prev) * frac;
      }
    }
  }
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

export function buildCallEvents(sim, opts = {}) {
  const { ctx } = sim;
  const n = ctx.runners.length;
  const playerIdx = ctx.runners.findIndex((r) => r.horse.isPlayer);
  const name = (idx) => {
    const horse = ctx.runners[idx].horse;
    return formatGearName(horse.name, horse.gearId, horse.gearFirstBlinker);
  };
  const progressOf = opts.progressAt || ((idx, tau) => progressAt(sim, idx, tau));
  const finishOf = opts.finishAt || ((idx) => sim.finish[idx]);
  const orderAt = (tau) => {
    const arr = Array.from({ length: n }, (_, i) => i);
    const prog = arr.map((i) => progressOf(i, tau));
    arr.sort((a, b) => {
      const pa = prog[a], pb = prog[b];
      if (pa >= 1 && pb >= 1) return finishOf(a) - finishOf(b);
      return pb - pa;
    });
    return arr;
  };
  const gapAt = (tau, order) => {
    const leader = order[0];
    const lp = progressOf(leader, tau);
    const lf = finishOf(leader);
    const out = new Map();
    for (const idx of order) {
      const p = progressOf(idx, tau);
      let gap;
      if (p >= 1 && lp >= 1) {
        gap = ((finishOf(idx) - lf) * ctx.baseTime) / 0.165;
      } else {
        gap = ((lp - p) * ctx.distance) / 2.4;
      }
      out.set(idx, Math.max(0, gap));
    }
    return out;
  };
  const gapWords = (gap) => {
    if (gap < 0.15) return 'ハナ';
    if (gap < 0.32) return 'アタマ';
    if (gap < 0.55) return 'クビ';
    return `${gap.toFixed(1)}馬身`;
  };
  const posOf = (idx, order) => order.indexOf(idx) + 1;
  const events = [];
  const push = (tau, text) => events.push({ tau, text });
  const finishTau = sim.winnerFinish;
  const clampTau = (t) => Math.max(0, Math.min(t, finishTau - 0.004));

  const invitedNames = [...new Set(ctx.runners
    .map((runner) => runner.horse?.invitedJockey?.name)
    .filter((nameText) => typeof nameText === 'string' && nameText))];
  if (invitedNames.length) {
    const sample = invitedNames.slice(0, 3).join('、');
    push(0.004, `ワールドスター騎手招待。招待騎手の${sample}${invitedNames.length > 3 ? 'ら' : ''}が世界の技を競います。`);
  }

  const o0 = orderAt(0.012);
  const playerLateStart = playerIdx >= 0 && !!sim.tactics?.[playerIdx]?.lateStart;
  let gateText = `ゲートが開きました！${name(o0[0])}が先手を取る！`;
  if (playerIdx >= 0) {
    const pp = posOf(playerIdx, o0);
    gateText = pp === 1
      ? (playerLateStart
        ? `ゲートが開きました！${name(playerIdx)}は一瞬の出遅れから前へ出る！`
        : `ゲートが開きました！${name(playerIdx)}が好スタートを決めた！`)
      : `ゲートが開きました！${name(o0[0])}が先手、${name(playerIdx)}は${pp}番手のスタート。`;
  }
  push(0.012, gateText);

  const lateStarters = [];
  for (let i = 0; i < n; i++) {
    if (sim.tactics?.[i]?.lateStart) lateStarters.push(i);
  }
  if (lateStarters.length) {
    const firstLate = lateStarters[0];
    if (firstLate === playerIdx) {
      push(clampTau(0.025), `${name(playerIdx)}はゲートが開くのが一瞬遅れ、少し出遅れた！`);
    } else if (lateStarters.length <= 2) {
      push(clampTau(0.025), `${name(firstLate)}がゲートで一瞬の出遅れ！外から追い上げる。`);
    } else {
      push(clampTau(0.025), `ゲートで数頭が一瞬の出遅れ。前へ行く争いはややばらつく。`);
    }
  }

  if (playerIdx >= 0) {
    const pMods = ctx.runners[playerIdx].jockeyMods;
    if (pMods) {
      const tactic = sim.tactics?.[playerIdx] || {};
      const call = jockeyCallText({ jockeyMods: pMods, tactic, horseName: name(playerIdx) });
      if (call) push(clampTau(0.062), call);
    }
  }

  const tau13 = clampTau(0.13);
  const o13 = orderAt(tau13);
  const paceWord = sim.pace === 'high' ? 'ハイペース' : sim.pace === 'slow' ? '落ち着いたスローペース' : '平均ペース';
  let t13 = `1コーナー、${paceWord}で流れる。先頭は${name(o13[0])}、${name(o13[1])}が2番手。`;
  if (playerIdx >= 0) {
    const pp = posOf(playerIdx, o13);
    if (pp >= 3) t13 += `${name(playerIdx)}は${pp}番手。`;
  }
  push(tau13, t13);

  // Venue color is delivered as a few short standalone calls, not folded into
  // the position calls, so the live bar stays readable on narrow screens.
  const race = ctx.race;
  const earlyVenueCall = venueCommentary(race, 'early', 1);
  if (earlyVenueCall) push(clampTau(0.22), earlyVenueCall);

  const tau33 = clampTau(0.33);
  const o33 = orderAt(tau33);
  const g33 = gapAt(tau33, o33).get(o33[1]);
  let t33 = `向正面、${name(o33[0])}が引っ張る。2番手${name(o33[1])}とは${gapWords(g33)}。`;
  if (playerIdx >= 0) {
    const pp = posOf(playerIdx, o33);
    if (pp >= 3) t33 += `${name(playerIdx)}は${pp}番手を進む。`;
  }
  push(tau33, t33);

  // Detect a mid-race move (makuri) by a closer and call it out.
  const tactics = sim.tactics || [];
  let makuriCall = null;
  for (let i = 0; i < n; i++) {
    const tc = tactics[i];
    if (tc && tc.makuri && tc.macStart < 0.62 && tc.macStart < finishTau - 0.12) {
      if (!makuriCall || tc.macStart < makuriCall.at) makuriCall = { idx: i, at: tc.macStart };
    }
  }
  if (makuriCall) {
    const tauM = clampTau(Math.max(0.46, makuriCall.at + 0.04));
    const om = orderAt(tauM);
    if (tauM > tau33 + 0.04 && posOf(makuriCall.idx, om) <= 6) {
      let tm = `3コーナー手前、ここで${name(makuriCall.idx)}がまくり上がる！`;
      if (playerIdx >= 0 && playerIdx !== makuriCall.idx) {
        const pp = posOf(playerIdx, om);
        if (pp >= 3) tm += `${name(playerIdx)}は${pp}番手。`;
      }
      push(tauM, tm);
    }
  }

  const tau63 = clampTau(0.63);
  const o63 = orderAt(tau63);
  let mover = 0, bestGain = -Infinity;
  for (let i = 0; i < n; i++) {
    const gain = progressOf(i, tau63) - progressOf(i, 0.32);
    if (gain > bestGain) { bestGain = gain; mover = i; }
  }
  let t63 = `3コーナーを回って、先頭は${name(o63[0])}！`;
  if (mover !== o63[0] && posOf(mover, o63) <= 5) t63 += `${name(mover)}が上がってきた！`;
  if (playerIdx >= 0 && playerIdx !== mover) {
    const pp = posOf(playerIdx, o63);
    if (pp >= 3) t63 += `${name(playerIdx)}は${pp}番手。`;
  }
  push(tau63, t63);

  const turnVenueCall = venueCommentary(race, 'turn', 2);
  if (turnVenueCall) push(clampTau(0.69), turnVenueCall);

  const tau75 = clampTau(0.75);
  const o75 = orderAt(tau75);
  const g75 = gapAt(tau75, o75).get(o75[1]);
  let t75 = g75 < 1.2
    ? `4コーナー、先頭は${name(o75[0])}！2番手${name(o75[1])}との差は${gapWords(g75)}。`
    : `4コーナー、先頭は${name(o75[0])}！2番手${name(o75[1])}を${gapWords(g75)}引き離す。`;
  if (playerIdx >= 0) {
    const pp = posOf(playerIdx, o75);
    if (playerIdx === o75[0]) {
      /* leader already named */
    } else if (pp <= 4) {
      t75 += `${name(playerIdx)}は${pp}番手で直線へ！`;
    } else {
      t75 += `${name(playerIdx)}は${pp}番手から差を詰められるか。`;
    }
  }
  push(tau75, t75);

  const tau85 = clampTau(0.85);
  const o85 = orderAt(tau85);
  const g85 = gapAt(tau85, o85).get(o85[1]);
  let t85 = g85 < 1.1
    ? `残り400m！${name(o85[0])}と${name(o85[1])}の叩き合い！`
    : `残り400m！${name(o85[0])}が${gapWords(g85)}リードを保つ！`;
  if (playerIdx >= 0) {
    const pp = posOf(playerIdx, o85);
    if (pp >= 2 && pp <= 4) t85 += `${name(playerIdx)}も外から迫る！`;
  }
  push(tau85, t85);

  const straightVenueCall = venueCommentary(race, 'straight', 3);
  if (straightVenueCall) push(clampTau(0.89), straightVenueCall);

  const tau93 = clampTau(0.93);
  const o93 = orderAt(tau93);
  const g93 = gapAt(tau93, o93).get(o93[1]);
  let t93 = g93 < 1.4
    ? `残り200m！${name(o93[0])}、${name(o93[1])}を振り切れるか！`
    : `残り200m！${name(o93[0])}が後続を突き放す！`;
  if (playerIdx >= 0) {
    const pp = posOf(playerIdx, o93);
    if (pp === 1) t93 = `残り200m！${name(playerIdx)}が先頭だ！後続を振り切れるか！`;
    else if (pp <= 4) t93 += `${name(playerIdx)}は${pp}番手から襲いかかる！`;
  }
  push(tau93, t93);

  const winner = sim.order[0];
  const second = sim.order[1];
  let finishText = `ゴールイン！${name(winner)}が1着！`;
  if (second != null) {
    const mLabel = marginLabel(sim.margins[second]);
    finishText += mLabel === '—' ? '僅差の決着！' : `${mLabel}差。`;
  }
  if (playerIdx >= 0) {
    const pp = sim.order.indexOf(playerIdx) + 1;
    finishText += `${name(playerIdx)}は${pp}着。`;
  }
  push(finishTau, finishText);
  return events;
}

// ---------------------------------------------------------------------------
// Odds / popularity (Monte Carlo)
// ---------------------------------------------------------------------------

const oddsCache = new Map();

export function oddsCacheKey(race, horses) {
  return race.id + '|' + resolveTrackCondition(race) + '|' + resolveCourseTags(race).join(',') + '|' + horses.map((h) => `${h.num}:${h.name}:${h.style}:${h.jockeyId || ''}:${h.trainerId || ''}:${h.raceStyle || ''}:${h.tempoInstruction || ''}:${h.stats.speed},${h.stats.stamina},${h.stats.kick},${h.stats.start},${h.stats.grit}:${(h.formBoost || 0).toFixed(4)}:${Number(h.aptitudeMod) || 0}:${Number(h.aptitudeStaminaMul) || 1}:${h.gearId || 'none'}:${h.gearFirstBlinker ? '1' : '0'}:${h.highTension ? 'H' : 'n'}`).join('|');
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
    hint: best === 'high'
      ? '前傾ラップ。逃げ・先行は脚を使い、差し・追込が浮上しやすい。'
      : best === 'slow'
        ? '落ち着いた流れ。逃げ・先行が残りやすく、差し・追込はまくりが必要。'
        : '平均的な流れ。地力と仕掛けのタイミング、立ち回りがものを言う。',
  };
}
