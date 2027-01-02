// 蒼穹のターフ — pure career logic
// Breeding, automatic training, race rewards and the interactive overseas final model
// (used for both the Etoile Grand Prix and the Arabian World Cup).
// No DOM access in this module, so it can be exercised from Node for balance checks.

import {
  MIN_MONTH_INDEX, MAX_MONTH_INDEX, RETIRE_MIN_MONTH_INDEX, STAT_META, TRAININGS, INTENSITIES,
  getTrainingById, getIntensityById, getRacesForPeriod, getRaceById,
  periodFromIndex, periodIndexFromAgeMonth, periodLabel, growthProfileAt,
  isPreDebutPeriod, debutMonthIndex,
  DISTANCE_APTITUDE_ORDER, APTITUDE_GRADES, getDistanceCategory, getDistanceCategoryById,
  generateDistanceAptitude, createRevealedAptitudeMap, isRaceEligibleForSex, statGrowthBrake,
  isNewHorseRace, isMaidenRace, isGradedRace, GROWTH_TYPES,
  startingStatsForGrowthType, startingStatCapsForGrowthType,
  PRIZE_PLACE_SHARES, getRacePrize,
  BREEDING_SIRES, BREEDING_DAMS,
} from './data.js?v=marketfix22';
import { clamp, mulberry32, hashString, progressAt } from './engine.js?v=marketfix22';
import { trackStaminaMultiplier, courseStaminaMultiplier } from './track.js';
import { getTrainerMods } from './trainers.js';

// ---------------------------------------------------------------------------
// Production (breeding)
// ---------------------------------------------------------------------------
export function potentialGrade(p) {
  if (p >= 1.08) return 'S';
  if (p >= 1.03) return 'A';
  if (p >= 0.98) return 'B';
  if (p >= 0.93) return 'C';
  return 'D';
}

function buildCareerPedigreeTree(sire, dam) {
  const nodeName = (node, fallback = '') => typeof node === 'string'
    ? (node || fallback)
    : (node?.name || node?.nameEn || fallback);
  const normalizeNode = (node, fallback = '') => {
    const name = nodeName(node, fallback);
    if (!name) return null;
    const out = { name };
    if (typeof node === 'object' && typeof node?.line === 'string' && node.line) out.line = node.line;
    const sireNode = normalizeNode(node?.sire);
    const damNode = normalizeNode(node?.dam);
    if (sireNode) out.sire = sireNode;
    if (damNode) out.dam = damNode;
    return out;
  };
  const trimNode = (node, depth) => {
    if (!node || depth < 1) return null;
    const name = nodeName(node);
    if (!name) return null;
    const out = { name };
    if (typeof node === 'object' && typeof node.line === 'string' && node.line) out.line = node.line;
    if (depth > 1) {
      const sireNode = trimNode(node.sire, depth - 1);
      const damNode = trimNode(node.dam, depth - 1);
      if (sireNode) out.sire = sireNode;
      if (damNode) out.dam = damNode;
    }
    return out;
  };
  const horseNode = (horse) => {
    if (!horse) return null;
    const name = horse.name || horse.nameEn || '';
    if (!name) return null;
    const out = { name };
    if (typeof horse.line === 'string' && horse.line) out.line = horse.line;
    const tree = horse.pedigreeTree && typeof horse.pedigreeTree === 'object' ? horse.pedigreeTree : {};
    const ped = horse.pedigree && typeof horse.pedigree === 'object' ? horse.pedigree : {};
    let sireNode = normalizeNode(tree.sire);
    let damNode = normalizeNode(tree.dam);
    if (!sireNode && ped.sire) {
      sireNode = normalizeNode(ped.sire);
      const paternalGrandsire = ped.damSire || '';
      if (sireNode && paternalGrandsire && !sireNode.sire) sireNode.sire = normalizeNode(paternalGrandsire);
    }
    if (!damNode && ped.dam) damNode = normalizeNode(ped.dam);
    if (sireNode) out.sire = sireNode;
    if (damNode) out.dam = damNode;
    return out;
  };
  const sireNode = horseNode(sire);
  const damNode = horseNode(dam);
  return {
    ...(sireNode ? { sire: trimNode(sireNode, 3) } : {}),
    ...(damNode ? { dam: trimNode(damNode, 3) } : {}),
  };
}

export const BREEDING_NICKS = [
  { lines: ['ss', 'mrp'], label: 'SS×ミスプロ', description: 'スピードと万能性を引き出す王道ニックス。' },
  { lines: ['ss', 'roberto'], label: 'SS×ロベルト', description: '瞬発力と底力を兼ね備えるニックス。' },
  { lines: ['ss', 'danzig'], label: 'SS×ダンジグ', description: '切れ味とスピードを高めるニックス。' },
  { lines: ['ss', 'lyphard'], label: 'SS×リファール', description: 'しなやかな切れ味が期待できるニックス。' },
  { lines: ['ss', 'nijinsky'], label: 'SS×ニジンスキー', description: 'スピードに豊かなスタミナを補うニックス。' },
  { lines: ['mrp', 'sc'], label: 'ミスプロ×ストームキャット', description: 'スピードを強化する王道ニックス。' },
  { lines: ['mrp', 'dm'], label: 'ミスプロ×デピュティミニスター', description: 'パワーとスピードの融合が期待できるニックス。' },
  { lines: ['roberto', 'danzig'], label: 'ロベルト×ダンジグ', description: '底力とスピードを引き出すニックス。' },
  { lines: ['bg', 'dm'], label: 'ブラッシンググルーム×デピュティミニスター', description: '持続力とパワーが噛み合うニックス。' },
];

export function buildKnownLineMap() {
  const knownLines = new Map();
  const visit = (node) => {
    if (!node || typeof node !== 'object') return;
    if (node.name && node.line && !knownLines.has(node.name)) knownLines.set(node.name, node.line);
    visit(node.sire);
    visit(node.dam);
  };
  for (const horse of [...BREEDING_SIRES, ...BREEDING_DAMS]) {
    visit(horse.pedigreeTree);
  }
  return knownLines;
}

export function resolveAncestorLine(node, knownLineMap = buildKnownLineMap()) {
  if (!node) return null;
  if (typeof node === 'object' && node.line) return node.line;
  const name = typeof node === 'string' ? node : (node.name || node.nameEn || '');
  return name ? (knownLineMap.get(name) || null) : null;
}

const BREEDING_KNOWN_LINES = buildKnownLineMap();

export function evaluateBreeding(sire, dam) {
  const tree = buildCareerPedigreeTree(sire, dam);
  const collect = (root) => {
    const entries = [];
    const visit = (node, generation, path) => {
      if (!node || generation > 3) return;
      const nextPath = [...path, node];
      entries.push({ name: node.name, generation, path: nextPath });
      visit(node.sire, generation + 1, nextPath);
      visit(node.dam, generation + 1, nextPath);
    };
    visit(root, 1, []);
    return entries;
  };
  const sireEntries = collect(tree.sire);
  const damEntries = collect(tree.dam);
  const sireByName = new Map();
  const damByName = new Map();
  for (const entry of sireEntries) {
    if (!sireByName.has(entry.name)) sireByName.set(entry.name, []);
    sireByName.get(entry.name).push(entry);
  }
  for (const entry of damEntries) {
    if (!damByName.has(entry.name)) damByName.set(entry.name, []);
    damByName.get(entry.name).push(entry);
  }

  const allCrosses = [];
  for (const [name, sireOccurrences] of sireByName) {
    const damOccurrences = damByName.get(name);
    if (!damOccurrences) continue;
    let shallowest = null;
    for (const sireOccurrence of sireOccurrences) {
      for (const damOccurrence of damOccurrences) {
        const pair = {
          sireGen: sireOccurrence.generation,
          damGen: damOccurrence.generation,
          sirePath: sireOccurrence.path,
          damPath: damOccurrence.path,
        };
        if (!shallowest || pair.sireGen + pair.damGen < shallowest.sireGen + shallowest.damGen
          || (pair.sireGen + pair.damGen === shallowest.sireGen + shallowest.damGen
            && Math.max(pair.sireGen, pair.damGen) < Math.max(shallowest.sireGen, shallowest.damGen))) {
          shallowest = pair;
        }
      }
    }
    const sireGens = [...new Set(sireOccurrences.map((entry) => entry.generation))].sort((a, b) => a - b);
    const damGens = [...new Set(damOccurrences.map((entry) => entry.generation))].sort((a, b) => a - b);
    const bloodPct = (Math.pow(2, -shallowest.sireGen) + Math.pow(2, -shallowest.damGen)) * 100;
    allCrosses.push({
      name,
      sireGens,
      damGens,
      formula: `${shallowest.sireGen}×${shallowest.damGen}`,
      bloodPct,
      severity: bloodPct >= 50 ? 'danger' : (bloodPct >= 30 ? 'heavy' : 'mild'),
      _sirePath: shallowest.sirePath,
      _damPath: shallowest.damPath,
    });
  }

  for (const cross of allCrosses) {
    cross.derived = allCrosses.some((ancestor) => ancestor !== cross
      && ancestor._sirePath.length < cross._sirePath.length
      && ancestor._damPath.length < cross._damPath.length
      && ancestor._sirePath.every((node, index) => node === cross._sirePath[index])
      && ancestor._damPath.every((node, index) => node === cross._damPath[index]));
  }
  for (const cross of allCrosses) {
    delete cross._sirePath;
    delete cross._damPath;
  }
  const crosses = allCrosses.sort((a, b) => a.bloodPct === b.bloodPct
    ? a.name.localeCompare(b.name, 'ja') : b.bloodPct - a.bloodPct);
  const mainCrosses = crosses.filter((cross) => !cross.derived);
  const derivedCrossedNames = crosses.filter((cross) => cross.derived).map((cross) => cross.name);
  const crossedNames = crosses.map((cross) => cross.name);
  const isOutbreed = mainCrosses.length === 0;

  const paternalGreatGrandfathers = [
    tree.sire?.sire?.sire,
    tree.sire?.dam?.sire,
  ];
  const maternalGreatGrandfathers = [
    tree.dam?.sire?.sire,
    tree.dam?.dam?.sire,
  ];
  const greatGrandfatherLines = [...paternalGreatGrandfathers, ...maternalGreatGrandfathers]
    .map((node) => resolveAncestorLine(node, BREEDING_KNOWN_LINES))
    .filter(Boolean);
  const distinctLines = [...new Set(greatGrandfatherLines)].sort();
  const knownCount = greatGrandfatherLines.length;
  const lineCount = distinctLines.length;
  const interesting = {
    distinctLines,
    lineCount,
    knownCount,
    isInteresting: knownCount === 4 && lineCount === 4,
  };

  const sireLine = resolveAncestorLine(tree.sire?.sire, BREEDING_KNOWN_LINES);
  const damLine = resolveAncestorLine(tree.dam?.sire, BREEDING_KNOWN_LINES);
  const nickDefinition = sireLine && damLine
    ? BREEDING_NICKS.find((entry) => sireLine !== damLine
      && entry.lines.includes(sireLine) && entry.lines.includes(damLine))
    : null;
  const nick = nickDefinition ? {
    label: nickDefinition.label,
    description: nickDefinition.description,
    sireLine,
    damLine,
  } : null;

  const tags = [];
  if (isOutbreed) tags.push('アウトブリード');
  else if (mainCrosses.some((cross) => cross.severity === 'danger')) tags.push('超近親配合');
  else if (mainCrosses.some((cross) => cross.severity === 'heavy')) tags.push('濃いクロス');
  else tags.push('インブリード');
  if (nick) tags.push('ニックス');
  if (interesting.isInteresting) tags.push('面白い配合');

  let comment;
  if (mainCrosses.some((cross) => cross.severity === 'danger')) comment = '血が濃いぞ。強さと引き換えのリスクも覚悟だ！';
  else if (interesting.isInteresting && nick) comment = '血統の広がりに王道ニックス。大物の予感がする！';
  else if (interesting.isInteresting) comment = '血統の広がりは十分。配合の妙が光るぞ！';
  else if (nick) comment = '相性のいい血が響き合う。期待の配合だ！';
  else if (isOutbreed) comment = '新しい血の組み合わせ。未知の可能性に賭けよう！';
  else if (mainCrosses.some((cross) => cross.severity === 'heavy')) comment = '濃いクロスが勝負の鍵。個性が強く出そうだ！';
  else comment = 'ほどよいクロスで血統にまとまり。堅実な配合だ！';

  const severityRank = { mild: 1, heavy: 2, danger: 3 };
  const baseCross = [...mainCrosses].sort((a, b) =>
    (severityRank[b.severity] || 0) - (severityRank[a.severity] || 0)
    || b.bloodPct - a.bloodPct)[0] || null;
  const baseSeverity = baseCross?.severity || null;
  const effects = {
    lateStartAdd: 0,
    hangMult: 1,
    fatigueMult: 1,
    statBonus: 0,
    volatility: '普通',
    riskLabel: '標準',
  };

  if (baseSeverity === 'mild') {
    effects.lateStartAdd += 0.015;
    effects.hangMult *= 1.15;
    effects.fatigueMult *= 1.05;
    effects.statBonus += 2;
    effects.volatility = '長所寄り';
    effects.riskLabel = 'mild';
  } else if (baseSeverity === 'heavy') {
    effects.lateStartAdd += 0.045;
    effects.hangMult *= 1.50;
    effects.fatigueMult *= 1.18;
    effects.statBonus += 4;
    effects.volatility = '高上振れ';
    effects.riskLabel = 'heavy';
  } else if (baseSeverity === 'danger') {
    effects.lateStartAdd += 0.100;
    effects.hangMult *= 2.00;
    effects.fatigueMult *= 1.35;
    effects.statBonus += 5;
    effects.volatility = '上下振れ大（ギャンブル枠）';
    effects.riskLabel = 'danger';
  }

  if (isOutbreed) {
    effects.lateStartAdd -= 0.002;
    effects.hangMult *= 0.85;
    effects.fatigueMult *= 0.90;
    effects.statBonus += 1;
  }
  if (interesting.isInteresting) {
    effects.lateStartAdd -= 0.001;
    effects.hangMult *= 0.90;
    effects.fatigueMult *= 0.95;
    effects.statBonus += 2;
  }
  if (nick) {
    effects.statBonus += 2;
  }

  effects.lateStartAdd = clamp(effects.lateStartAdd, -0.003, 0.15);
  effects.hangMult = clamp(effects.hangMult, 0.75, 2.5);
  effects.fatigueMult = clamp(effects.fatigueMult, 0.85, 1.5);

  return {
    tree,
    crosses,
    crossedNames,
    derivedCrossedNames,
    isOutbreed,
    interesting,
    nick,
    tags,
    comment,
    effects,
  };
}

/** Deterministically combine a real stallion and mare into a foal profile. */
export function breedFoal(sire, dam, seed) {
  const rng = mulberry32(hashString(`${seed}:${sire.id}:${dam.id}:foal`));
  // Sex is determined 50:50 from the breeding seed so the preview and the
  // entered career always agree on the same foal.
  const sex = rollFoalSex(`${seed}:${sire.id}:${dam.id}:sex`);
  const diagnosis = evaluateBreeding(sire, dam);
  const effects = diagnosis.effects;
  const breedingEffects = {
    lateStartAdd: effects.lateStartAdd,
    hangMult: effects.hangMult,
    fatigueMult: effects.fatigueMult,
    riskLabel: effects.riskLabel,
    tags: [...diagnosis.tags],
  };
  const weightedStats = Object.fromEntries(STAT_META.map((m) => [
    m.key, sire.stats[m.key] * 0.52 + dam.stats[m.key] * 0.48,
  ]));
  const preferredStats = new Set(Object.entries(weightedStats)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([key]) => key));
  const stats = {};
  for (const m of STAT_META) {
    const mean = weightedStats[m.key];
    const jitter = (rng() * 2 - 1) * 3.2;
    const bonus = effects.statBonus * 0.35
      + (effects.volatility === '長所寄り' && preferredStats.has(m.key) ? 1.5 : 0);
    const volatilityJitter = effects.riskLabel === 'danger'
      ? (rng() * 2 - 1) * 6.5
      : effects.riskLabel === 'heavy' ? (rng() * 2 - 1) * 2.2 : 0;
    stats[m.key] = clamp(Math.round(46 + (mean - 70) * 0.55 + jitter + bonus + volatilityJitter), 32, 68);
  }
  const styleFromSire = rng() < 0.5;
  const style = styleFromSire ? sire.style : dam.style;
  const coatFromSire = rng() < 0.5;
  let coat = coatFromSire ? sire.coat : dam.coat;
  let coatFrom = coatFromSire ? '父ゆずり' : '母ゆずり';
  if (rng() < 0.07) {
    coat = Math.floor(rng() * 6);
    coatFrom = '突然変異';
  }
  const allStats = STAT_META.flatMap((m) => [sire.stats[m.key], dam.stats[m.key]]);
  const parentAvg = allStats.reduce((a, b) => a + b, 0) / allStats.length;
  const variance = (rng() * 2 - 1) * 0.035;
  const potential = clamp(0.88 + (parentAvg - 65) * 0.01 + variance, 0.86, 1.13);
  const statCaps = {};
  for (const m of STAT_META) {
    const weightedParent = sire.stats[m.key] * 0.52 + dam.stats[m.key] * 0.48;
    const randomJitter = (rng() * 2 - 1) * 3;
    statCaps[m.key] = clamp(
      Math.round(weightedParent * 1.15 * potential + randomJitter),
      stats[m.key] + 10,
      127,
    );
  }
  const growthType = rollFoalGrowthType(sire, dam, seed, diagnosis.interesting?.isInteresting === true);
  // Keep the pre-growth base stats separate for distance aptitude generation,
  // and expose growth-adjusted starting stats as foal.stats for preview/entry.
  const baseStats = stats;
  const startingStats = startingStatsForGrowthType(baseStats, growthType);
  const startingCaps = startingStatCapsForGrowthType(statCaps, startingStats, growthType);
  return {
    baseStats,
    stats: startingStats,
    statCaps: startingCaps,
    breedingEffects,
    growthType,
    sex,
    style,
    styleFrom: styleFromSire ? '父ゆずり' : '母ゆずり',
    coat,
    coatFrom,
    potential,
    potentialGrade: potentialGrade(potential),
    overall: Math.round(STAT_META.reduce((a, m) => a + startingStats[m.key], 0) / STAT_META.length),
    line: rng() < 0.5 ? (sire.line || '') : (dam.line || ''),
    pedigree: {
      sire: sire.name || sire.nameEn || '',
      damSire: sire.pedigree?.damSire || sire.pedigree?.sire || '',
      dam: dam.name || dam.nameEn || '',
    },
    pedigreeTree: buildCareerPedigreeTree(sire, dam),
  };
}

// ---------------------------------------------------------------------------
// Calendar helpers
// ---------------------------------------------------------------------------
/** Resolve a race result entry to its calendar month (supports legacy saves). */
export function raceEntryMonthIndex(r) {
  if (!r) return -1;
  if (Number.isFinite(Number(r.monthIndex))) {
    return clamp(Math.floor(Number(r.monthIndex)), MIN_MONTH_INDEX, MAX_MONTH_INDEX);
  }
  if (Number.isFinite(Number(r.month)) && Number.isFinite(Number(r.age))) {
    return periodIndexFromAgeMonth(Number(r.age), Number(r.month));
  }
  const race = getRaceById(r.raceId || r.id);
  if (race) {
    return periodIndexFromAgeMonth(race.minAge ?? race.age ?? 3, race.month ?? 1);
  }
  if (Number.isFinite(Number(r.week))) {
    return clamp(Math.floor(Number(r.week)) - 1, MIN_MONTH_INDEX, MAX_MONTH_INDEX);
  }
  return -1;
}

export function stateMonthIndex(state) {
  if (!state) return 0;
  const idx = Number(state.monthIndex);
  return Number.isFinite(idx) ? clamp(Math.floor(idx), MIN_MONTH_INDEX, MAX_MONTH_INDEX) : 0;
}

export function syncStatePeriod(state) {
  if (!state) return null;
  const idx = stateMonthIndex(state);
  state.monthIndex = idx;
  state.week = idx + 1;
  const p = periodFromIndex(idx);
  state.age = p.age;
  state.month = p.month;
  if (state.retiredAge == null) state.retiredAge = null;
  if (state.retiredMonth == null) state.retiredMonth = null;
  return p;
}

export function canRetire(state) {
  return !!state && !state.finished && stateMonthIndex(state) >= RETIRE_MIN_MONTH_INDEX;
}

export function retireState(state) {
  if (!state) return null;
  const p = syncStatePeriod(state);
  state.finished = true;
  state.retired = true;
  state.autoRetired = false;
  state.retiredAge = p.age;
  state.retiredMonth = p.month;
  state.retiredPeriod = periodLabel(p.index);
  return state;
}

/** Complete the current month (rest or race). At 7y December the horse retires. */
export function completeMonth(state) {
  if (!state || state.finished) return { finished: !!state?.finished, monthIndex: stateMonthIndex(state) };
  const before = stateMonthIndex(state);
  if (before >= MAX_MONTH_INDEX) {
    syncStatePeriod(state);
    state.finished = true;
    state.retired = false;
    state.autoRetired = true;
    state.retiredAge = 7;
    state.retiredMonth = 12;
    state.retiredPeriod = periodLabel(MAX_MONTH_INDEX);
  } else {
    state.monthIndex = before + 1;
    state.trainingsThisMonth = 0;
    syncStatePeriod(state);

    const newMonthIndex = stateMonthIndex(state);
    const growthProfile = growthProfileAt(state.growthType || 'normal', newMonthIndex);
    if (growthProfile.status === 'decline' && state.stats) {
      const decayChance = clamp((0.80 - growthProfile.rate) * 1.2, 0.08, 0.65);
      const rng = mulberry32(hashString(`${state.seed || 0}:${newMonthIndex}:peak-decline`));
      for (const stat of ['speed', 'stamina', 'kick', 'start', 'grit']) {
        if (rng() < decayChance && Number.isFinite(Number(state.stats[stat]))) {
          state.stats[stat] = Math.max(32, state.stats[stat] - 1);
        }
      }
    }
  }
  return { finished: !!state.finished, monthIndex: stateMonthIndex(state), period: periodFromIndex(stateMonthIndex(state)) };
}

export function rollGrowthType(seed) {
  const rng = mulberry32(hashString(`${seed}:growth-type`));
  const r = rng();
  if (r < 0.20) return 'early';
  if (r < 0.62) return 'normal';
  if (r < 0.88) return 'late';
  if (r < 0.93) return 'earlyLong';
  return 'lateLong';
}

export function rollFoalSex(seed) {
  const rng = mulberry32(hashString(`${seed}:foal-sex`));
  return rng() < 0.5 ? '牡' : '牝';
}

/** Resolve a display growth type for a parent without changing breeding odds. */
export function resolveParentGrowthType(horse, role = 'sire') {
  if (horse && GROWTH_TYPES.some((g) => g.id === horse.growthType)) {
    return horse.growthType;
  }
  const id = horse?.id || horse?.nameEn || horse?.name || 'parent';
  return rollGrowthType(`parent:${role}:${id}`);
}

function growthTimingProfile(typeId) {
  return {
    period: typeId === 'early' || typeId === 'earlyLong'
      ? 'early'
      : typeId === 'late' || typeId === 'lateLong' ? 'late' : 'normal',
    isLong: typeId === 'earlyLong' || typeId === 'lateLong',
  };
}

/** Deterministically inherit a foal growth type from both parents with 35/35/30 timing and long-type promotion. */
export function rollFoalGrowthType(sire, dam, seed, interestingBonus = false) {
  const sireProfile = growthTimingProfile(resolveParentGrowthType(sire, 'sire'));
  const damProfile = growthTimingProfile(resolveParentGrowthType(dam, 'dam'));
  const rng = mulberry32(hashString(`${seed}:${sire?.id || ''}:${dam?.id || ''}:inherited-growth-type`));
  const pick = rng();
  const mixRoll = rng();
  let period;
  if (pick < 0.35) {
    period = sireProfile.period;
  } else if (pick < 0.70) {
    period = damProfile.period;
  } else {
    const samePeriod = sireProfile.period === damProfile.period;
    const rank = { early: 0, normal: 1, late: 2 };
    if (samePeriod) {
      if (sireProfile.period === 'early') {
        period = mixRoll < 0.72 ? 'early' : 'normal';
      } else if (sireProfile.period === 'late') {
        period = mixRoll < 0.72 ? 'late' : 'normal';
      } else if (mixRoll < 0.80) {
        period = 'normal';
      } else {
        period = mixRoll < 0.90 ? 'early' : 'late';
      }
    } else {
      const low = Math.min(rank[sireProfile.period], rank[damProfile.period]);
      const high = Math.max(rank[sireProfile.period], rank[damProfile.period]);
      if (low === 0 && high === 2) {
        period = mixRoll < 0.70 ? 'normal' : mixRoll < 0.85 ? 'early' : 'late';
      } else if (low === 0 && high === 1) {
        period = mixRoll < 0.55 ? 'normal' : mixRoll < 0.90 ? 'early' : 'late';
      } else {
        period = mixRoll < 0.55 ? 'normal' : mixRoll < 0.90 ? 'late' : 'early';
      }
    }
  }
  if (period === 'normal') return 'normal';
  const longParents = Number(sireProfile.isLong) + Number(damProfile.isLong);
  const basePromotion = longParents === 2 ? 0.50 : longParents === 1 ? 0.30 : 0.12;
  const promotionRate = Math.min(1, basePromotion + (interestingBonus ? 0.05 : 0));
  if (rng() >= promotionRate) return period;
  return period === 'early' ? 'earlyLong' : 'lateLong';
}

export function growthFor(state, monthIndex = stateMonthIndex(state)) {
  return growthProfileAt(state?.growthType || 'normal', monthIndex);
}

// ---------------------------------------------------------------------------
// Distance aptitude state (safe migration for existing saves)
// ---------------------------------------------------------------------------
export function normalizeDistanceAptitudeState(state, aptitudeSourceStats = null) {
  if (!state || typeof state !== 'object') return null;
  const sourceStats = aptitudeSourceStats && typeof aptitudeSourceStats === 'object'
    ? aptitudeSourceStats
    : (state.stats || {});
  const generated = generateDistanceAptitude(sourceStats, state.seed ?? 0);
  const apt = state.distanceAptitude && typeof state.distanceAptitude === 'object'
    ? state.distanceAptitude
    : {};
  const nextApt = {};
  for (const key of DISTANCE_APTITUDE_ORDER) {
    nextApt[key] = APTITUDE_GRADES.includes(apt[key]) ? apt[key] : generated[key];
  }
  // A saved horse must always have at least one clear hint revealed.
  if (!Object.values(nextApt).some((g) => g === '◎' || g === '○')) {
    nextApt[DISTANCE_APTITUDE_ORDER[0]] = '◎';
  }
  state.distanceAptitude = nextApt;

  const rawRevealed = state.distanceRevealed && typeof state.distanceRevealed === 'object'
    ? state.distanceRevealed
    : null;
  if (!rawRevealed) {
    state.distanceRevealed = createRevealedAptitudeMap(nextApt);
  } else {
    const nextRevealed = {};
    for (const key of DISTANCE_APTITUDE_ORDER) {
      nextRevealed[key] = rawRevealed[key] === true;
    }
    if (!DISTANCE_APTITUDE_ORDER.some((key) => nextRevealed[key])) {
      state.distanceRevealed = createRevealedAptitudeMap(nextApt);
    } else {
      state.distanceRevealed = nextRevealed;
    }
  }
  return state;
}

export function distanceAptitudeGrade(state, distance) {
  if (!state) return '?';
  const cat = getDistanceCategory(distance);
  return state.distanceAptitude?.[cat.id] || '?';
}

export function revealDistanceAptitudeAfterRace(state, race) {
  if (!state || !race) return null;
  normalizeDistanceAptitudeState(state);
  const apt = state.distanceAptitude || {};
  const revealed = state.distanceRevealed || {};
  const ranCategory = getDistanceCategory(race.distance);
  const ranGrade = apt[ranCategory.id] || '?';
  let key = null;
  let reason = '';
  if (!revealed[ranCategory.id]) {
    key = ranCategory.id;
    reason = 'ran';
  } else {
    key = DISTANCE_APTITUDE_ORDER.find((id) => !revealed[id]) || null;
    reason = key ? 'observation' : '';
  }
  if (!key) {
    return {
      newlyRevealed: [],
      ranCategory: ranCategory.id,
      ranCategoryLabel: ranCategory.label,
      ranGrade,
      reason: '',
      revealedAll: true,
    };
  }
  revealed[key] = true;
  state.distanceRevealed = revealed;
  const cat = getDistanceCategoryById(key);
  return {
    newlyRevealed: [{ key, short: cat.short, label: cat.label, grade: apt[key] || '?' }],
    ranCategory: ranCategory.id,
    ranCategoryLabel: ranCategory.label,
    ranGrade,
    reason,
    revealedAll: DISTANCE_APTITUDE_ORDER.every((id) => revealed[id]),
  };
}

// ---------------------------------------------------------------------------
// Schedule helpers
// ---------------------------------------------------------------------------
export function raceWinsCount(state) {
  return Array.isArray(state?.races)
    ? state.races.filter((entry) => entry && Number(entry.pos) === 1).length
    : 0;
}

function isGradedRaceEntry(entry) {
  if (!entry) return false;
  if (isGradedRace(entry)) return true;
  const race = getRaceById(entry.raceId || entry.id);
  return !!(race && isGradedRace(race));
}

export function hasGradedWin(state) {
  if (Array.isArray(state?.races)
    && state.races.some((entry) => entry && Number(entry.pos) === 1 && isGradedRaceEntry(entry))) {
    return true;
  }
  // Legacy / transferred saves may retain graded titles even when a race
  // history row is missing its grade metadata.
  if (Array.isArray(state?.titles)) {
    return state.titles.some((id) => {
      const race = getRaceById(id);
      return !!(race && isGradedRace(race));
    });
  }
  return false;
}

export function hasGIWin(state) {
  function isGIEntry(entry) {
    if (!entry || Number(entry.pos) !== 1) return false;
    const gradeKey = String(entry.gradeKey || '').toLowerCase();
    if (['g1', 'arc', 'dubai'].includes(gradeKey)) return true;
    const grade = String(entry.grade || '').toUpperCase().trim();
    if (/^(GI|海外GI|G1)$/i.test(grade)) return true;
    const race = getRaceById(entry.raceId || entry.id);
    if (!race) return false;
    const key = String(race.gradeKey || '').toLowerCase();
    return ['g1', 'arc', 'dubai'].includes(key)
      || /^(GI|海外GI|G1)$/i.test(String(race.grade || '').toUpperCase().trim());
  }
  if (Array.isArray(state?.races) && state.races.some(isGIEntry)) return true;
  if (Array.isArray(state?.titles)) {
    return state.titles.some((id) => {
      const race = getRaceById(id);
      if (!race) return false;
      const key = String(race.gradeKey || '').toLowerCase();
      return ['g1', 'arc', 'dubai'].includes(key)
        || /^(GI|海外GI|G1)$/i.test(String(race.grade || '').toUpperCase().trim());
    });
  }
  return false;
}

export function breedingRegistrationEligibility(state) {
  const sex = state?.horse?.sex;
  if (sex === '牝') return { eligible: true, syndicateEligible: false, reason: '牝馬は戦績を問わず登録できます' };
  if (sex === '牡' && hasGradedWin(state)) {
    return { eligible: true, syndicateEligible: hasGIWin(state), reason: hasGIWin(state) ? '重賞・GI勝利済み／クラブ登録候補' : '重賞勝利済み／繁殖登録候補' };
  }
  return { eligible: false, syndicateEligible: false, reason: '牡馬は重賞勝利以上が必要です' };
}

export function horseHasOpenStatus(state) {
  return raceWinsCount(state) >= 4 || hasGradedWin(state);
}

function raceProgramClass(race) {
  if (isNewHorseRace(race)) return 'new';
  if (isMaidenRace(race)) return 'maiden';
  if (isGradedRace(race)) return 'graded';
  const key = String(race?.gradeKey || '').toLowerCase();
  if (['one', 'two', 'three', 'open'].includes(key)) return key;
  const grade = String(race?.grade || '');
  if (grade.includes('1勝')) return 'one';
  if (grade.includes('2勝')) return 'two';
  if (grade.includes('3勝')) return 'three';
  if (grade === 'OP' || grade.includes('オープン')) return 'open';
  return 'other';
}

/**
 * Strict class eligibility used by both the race program and entry checks.
 * - 0 starts: new-horse races only (maiden races when no new-horse race is held)
 * - 1+ starts / 0 wins: maiden races only
 * - 1-3 wins: matching condition class + age-appropriate graded races
 * - 4+ wins or any graded win: OP and graded races only
 */
export function isRaceEligibleForHorseClass(race, state, age = null, options = {}) {
  if (!race || !state) return false;
  const races = Array.isArray(state.races) ? state.races : [];
  const starts = races.length;
  const wins = raceWinsCount(state);
  const openHorse = wins >= 4 || hasGradedWin(state);
  const group = raceProgramClass(race);
  const currentAge = age == null ? periodFromIndex(stateMonthIndex(state)).age : Number(age);
  const minAge = Number(race.minAge ?? race.age);
  const maxAge = Number(race.maxAge ?? race.minAge ?? race.age);
  if (Number.isFinite(minAge) && Number.isFinite(maxAge)
    && (currentAge < minAge || currentAge > maxAge)) return false;
  const hasNewRace = options.hasNewRace !== false;

  if (openHorse) return group === 'open' || group === 'graded';
  if (starts === 0) {
    if (group === 'new') return hasNewRace;
    if (group === 'maiden') return !hasNewRace;
    return false;
  }
  if (wins === 0) return group === 'maiden';
  if (wins === 1) return group === 'one' || group === 'graded';
  if (wins === 2) return group === 'two' || group === 'graded';
  if (wins === 3) return group === 'three' || group === 'graded';
  return false;
}

export function getScheduledRaces(state, monthIndex = stateMonthIndex(state)) {
  if (!state) return [];
  const idx = clamp(Math.floor(Number(monthIndex) || 0), MIN_MONTH_INDEX, MAX_MONTH_INDEX);
  const p = periodFromIndex(idx);
  // New-horse races open from June of the 2-year-old season.
  if (isPreDebutPeriod(p.age, p.month)) return [];
  const surface = state.route === 'ダート' ? 'ダート' : '芝';
  const sex = state.horse?.sex;
  const periodRaces = getRacesForPeriod(surface, p.age, p.month)
    .filter((race) => isRaceEligibleForSex(race, sex));
  const hasNewRace = periodRaces.some((race) => isNewHorseRace(race));
  return periodRaces.filter((race) => isRaceEligibleForHorseClass(race, state, p.age, { hasNewRace }));
}

export function getAvailableRaces(state, monthIndex = stateMonthIndex(state)) {
  if (!state) return [];
  const idx = Math.floor(Number(monthIndex));
  if (!Number.isFinite(idx) || idx < MIN_MONTH_INDEX || idx > MAX_MONTH_INDEX) return [];
  const invited = !!(state.finalInvited ?? state.arcInvited);
  return getScheduledRaces(state, idx).filter((race) => {
    if (race.invitationOnly && !invited) return false;
    const already = (state.races || []).some((r) => (
      raceEntryMonthIndex(r) === idx && r.raceId === race.id
    ));
    return !already;
  });
}

/** Next race the player can still enter at or after `monthIndex` (feature race first). */
export function getUpcomingRace(state, monthIndex = stateMonthIndex(state)) {
  const start = clamp(Math.floor(Number(monthIndex) || 0), MIN_MONTH_INDEX, MAX_MONTH_INDEX);
  for (let idx = start; idx <= MAX_MONTH_INDEX; idx++) {
    if ((state.races || []).some((r) => raceEntryMonthIndex(r) === idx)) continue;
    const list = getAvailableRaces(state, idx);
    if (list.length) return { ...list[0], monthIndex: idx };
  }
  return null;
}

export function nextFinalInvitation(state) {
  if (!state) return null;
  for (let idx = stateMonthIndex(state); idx <= MAX_MONTH_INDEX; idx++) {
    const list = getAvailableRaces(state, idx);
    const final = list.find((r) => r.invitationOnly);
    if (final) return { ...final, monthIndex: idx };
  }
  return null;
}

export function entryFeeShare(pos) {
  return PRIZE_PLACE_SHARES[pos - 1] || 0;
}

// ---------------------------------------------------------------------------
// Automatic training
// ---------------------------------------------------------------------------
const DIST_WEIGHTS = {
  sprint: { speed: 1.35, stamina: 0.65, kick: 1.05, start: 1.4, grit: 0.85 },
  mile: { speed: 1.3, stamina: 0.8, kick: 1.15, start: 1.2, grit: 0.85 },
  middle: { speed: 1.2, stamina: 1.05, kick: 1.2, start: 0.95, grit: 0.95 },
  classic: { speed: 1.1, stamina: 1.25, kick: 1.15, start: 0.8, grit: 1.0 },
  long: { speed: 1.02, stamina: 1.36, kick: 1.15, start: 0.95, grit: 1.02 },
};

const STYLE_WEIGHTS = {
  '逃げ': { speed: 0.25, stamina: 0.1, kick: -0.15, start: 0.35, grit: 0.0 },
  '先行': { speed: 0.1, stamina: 0.1, kick: 0.1, start: 0.1, grit: 0.1 },
  '差し': { speed: 0.15, stamina: 0.05, kick: 0.3, start: -0.1, grit: 0.05 },
  '追込': { speed: 0.1, stamina: 0.0, kick: 0.35, start: -0.25, grit: 0.15 },
};

function distanceWeights(distance) {
  if (distance <= 1400) return DIST_WEIGHTS.sprint;
  if (distance <= 1600) return DIST_WEIGHTS.mile;
  if (distance <= 1800) return DIST_WEIGHTS.middle;
  if (distance <= 2000) return DIST_WEIGHTS.classic;
  return DIST_WEIGHTS.long;
}

function statWeightsFor(distance, style) {
  const base = distanceWeights(distance);
  const sw = STYLE_WEIGHTS[style] || STYLE_WEIGHTS['先行'];
  const out = {};
  for (const m of STAT_META) out[m.key] = Math.max(0.25, base[m.key] + sw[m.key]);
  return out;
}

// Global tuning knob: keeps a six-session preparation block from maxing out stats.
export const TRAINING_SCALE = 0.86;
// Even a peak-growth, max-facility, successful hard session stays in the +6..7 band.
export const MAX_SESSION_STAT_GAIN = 7;
export const MAX_ABILITY_STAT = 127;

function statCapFor(state, key) {
  const cap = Number(state?.statCaps?.[key]);
  return Number.isFinite(cap) ? clamp(Math.floor(cap), 0, MAX_ABILITY_STAT) : MAX_ABILITY_STAT;
}

const AUTO_REASONS = {
  hill: 'スピードと根性を伸ばします。',
  canter: 'スタミナの土台を作ります。',
  workout: 'スピード・パワー・気合を併せ馬で磨きます。',
  gate: '発馬の反応を鍛えます。',
  pool: '疲労を抜きながらコンディションを整えます。',
  rest: '体力を回復させ、万全の状態へ整えます。',
};

export const WORKOUT_LOGS = [
  '{name}は併せ馬で僚馬をぐんぐん引き離した。力強い踏み込みで、スピードとパワーに磨きがかかる。',
  '{name}は併せ馬で僚馬と互角の叩き合い。最後まで食い下がり、気合の入った走りを見せた。',
  '{name}は併せ馬で一歩先んじた。折り合いも良く、併走相手をねじ伏せる実戦感覚を掴んだ。',
  '{name}は併せ馬で僚馬に食らいついた。直線でぐっと身を沈め、パワフルな推進力を示す。',
  '{name}は併せ馬で終始リードを保った。余裕のある手応えで、気合とスピードが一段と高まった。',
  '{name}は併せ馬で競り合いを制した。勝負根性がにじみ出て、厩舎の期待も膨らむ。',
  '{name}は併せ馬で僚馬と並んでゴール。粘り強い走りで、実戦向きの気合を見せつけた。',
];

const TRAINING_LOGS = {
  hill: [
    '{name}は坂路を一気に駆け上がった。ラストの伸び脚が目立ち、心肺にもいい刺激が入った。',
    '{name}の坂路ダッシュは力強い踏み込み。スピードと根性がしっかり鍛えられた。',
  ],
  canter: [
    '{name}は長距離キャンターでじっくり乗り込んだ。呼吸のリズムが整い、スタミナの土台が固まる。',
    '{name}はコースを淡々と周回。折り合い良く、長く使える脚を作り上げた。',
  ],
  gate: [
    '{name}はゲート練習で鋭い発馬を見せた。反応が良くなり、スタートの不安が薄れる。',
    '{name}はゲートで集中力を保った。出脚にキレが出て、実戦への備えが整う。',
  ],
  pool: [
    '{name}はプールで疲労を流した。軽やかな動きを取り戻し、コンディションが整う。',
    '{name}は水中ウォーキングで脚をほぐした。呼吸が落ち着き、次走へ向けて体が軽くなった。',
  ],
  rest: [
    '{name}は厩舎でゆっくり休養した。体力が戻り、落ち着いた雰囲気を取り戻している。',
    '{name}は休養日をのんびり過ごした。疲れが抜け、目に力が戻ってきた。',
  ],
};

function pickLog(rng, pool, name) {
  const template = pool[Math.floor(rng() * pool.length) % pool.length] || pool[0] || '';
  return template.replaceAll('{name}', name);
}

function bestTrainingFor(state, intensityId) {
  const upcoming = getUpcomingRace(state);
  const dist = upcoming ? upcoming.distance : (state.route === 'ダート' ? 2000 : 2400);
  const weights = statWeightsFor(dist, state.horse.style);
  const inten = getIntensityById(intensityId);
  let best = null;
  for (const t of TRAININGS) {
    if (t.id === 'rest' || t.id === 'pool') continue;
    let score = 0;
    for (const [key, [lo, hi]] of Object.entries(t.gains)) {
      const avg = (lo + hi) / 2;
      const cur = state.stats[key] || 40;
      const priority = 1 + ((MAX_ABILITY_STAT - cur) / MAX_ABILITY_STAT) * 1.6;
      score += avg * inten.gain * weights[key] * priority;
      if (t.main === key) score *= 1.04;
    }
    // 併せ馬は気合も伸びるため、余力がある時に少し優先する。
    if (t.id === 'workout' && state.condition < 70) score *= 1.06;
    // Slight penalty for training near the soft-cap ceiling: returns are naturally lower.
    const mainCur = state.stats[t.main] || 0;
    if (mainCur >= 120) score *= 0.7;
    if (!best || score > best.score) best = { trainingId: t.id, score };
  }
  return best.trainingId;
}

/**
 * Choose this month's training and intensity for the player.
 * At most two non-rest sessions fit in a month; rest ends the month.
 */
export function computeAutoTraining(state, monthIndex = stateMonthIndex(state)) {
  const idx = clamp(Math.floor(Number(monthIndex) || 0), MIN_MONTH_INDEX, MAX_MONTH_INDEX);
  const used = Math.max(0, Math.min(2, Number(state.trainingsThisMonth) || 0));
  if (used >= 2) {
    return { trainingId: 'rest', intensityId: 'normal', reason: '今月の調教は2回完了。休養を入れて来月へ進みましょう。' };
  }
  const energy = state.energy;
  const cond = state.condition;
  const hasRaceNextMonth = getAvailableRaces(state, idx + 1).length > 0;
  const upcoming = getUpcomingRace(state, idx);
  const monthsToRace = upcoming ? upcoming.monthIndex - idx : 99;

  // Very low energy: rest is mandatory and closes the month.
  if (energy < 33) {
    return { trainingId: 'rest', intensityId: 'normal', reason: '体力が少ないため、今月はゆっくり休ませます。' };
  }
  if (cond < 34) {
    return { trainingId: 'rest', intensityId: 'normal', reason: '気合が落ちています。休養で立て直します。' };
  }

  // Light taper just before a race month.
  if (hasRaceNextMonth && energy < 62) {
    return { trainingId: 'rest', intensityId: 'normal', reason: '来月はレース。まずは休養でスタミナを整えます。' };
  }

  // Post-race recovery: rest when energy is low.
  if (energy < 46) {
    return { trainingId: 'rest', intensityId: 'normal', reason: 'レースの疲れが残っています。休養で回復を優先します。' };
  }

  // Pool is useful when condition is dull but energy is still available.
  if (cond < 48 && energy >= 72) {
    return { trainingId: 'pool', intensityId: 'light', reason: '気合を戻しながら、軽く脚を動かします。' };
  }

  let intensityId = 'normal';
  const cost = (id) => getTrainingById(id).energy;
  if (cond < 50) intensityId = 'light';
  if (energy >= 78 && cond >= 58 && monthsToRace >= 1 && used === 0) intensityId = 'hard';
  else if (energy < 62) intensityId = 'light';

  let trainingId = bestTrainingFor(state, intensityId);
  // If the chosen plan would overdraw energy, step the intensity down.
  while (intensityId !== 'light' && energy < cost(trainingId) * getIntensityById(intensityId).energy * 1.12) {
    intensityId = intensityId === 'hard' ? 'normal' : 'light';
    trainingId = bestTrainingFor(state, intensityId);
  }
  return {
    trainingId,
    intensityId,
    reason: `${AUTO_REASONS[trainingId]}${intensityId === 'hard' ? '追い切りで一気に強化します（成功すれば大伸び、失敗リスクあり）。' : intensityId === 'light' ? '疲労を残さないよう軽めに調整します。' : 'バランスを見て標準強度で進めます。'}`,
  };
}

function facilityLevel(facilities, key) {
  const level = Number(facilities?.[key]);
  return Number.isFinite(level) ? Math.max(1, Math.min(5, Math.floor(level))) : 1;
}

export function trainingParams(state, t, inten, opts = {}) {
  const isRest = t.id === 'rest';
  const facilities = opts.facilities || state?.facilities || {};
  const trainerMods = getTrainerMods(state?.horse?.trainerId);
  const hillLevel = facilityLevel(facilities, 'hill');
  const stableLevel = facilityLevel(facilities, 'stable');
  const poolLevel = facilityLevel(facilities, 'pool');
  const baseCost = isRest ? 0 : t.energy * inten.energy * trainerMods.trainingCostMul;
  const hillReduction = t.id === 'hill' ? 0.03 * (hillLevel - 1) : 0;
  const cost = isRest ? 0 : Math.max(1, Math.round(baseCost * (1 - hillReduction)));
  const overdraw = !isRest && state.energy < cost;
  const lowEnergy = !isRest && state.energy < 25;
  let eff = 1;
  if (overdraw) eff *= 0.55;
  if (lowEnergy) eff *= 0.8;
  if (state.condition < 30) eff *= 0.85;
  if (state.condition > 85) eff *= 1.08;
  let energyAfter = isRest
    ? Math.min(100, state.energy + t.recovery)
    : Math.max(0, Math.min(100, state.energy - cost));
  let conditionAfter = isRest
    ? Math.min(100, state.condition + t.condition)
    : Math.max(0, Math.min(100, state.condition + t.condition + inten.condition + (overdraw ? -4 : 0)));
  if (isRest) {
    const stableBonus = 1 + 0.15 * (stableLevel - 1);
    const poolBonus = t.id === 'pool' ? 1 + 0.12 * (poolLevel - 1) : 1;
    energyAfter = Math.min(100, state.energy + Math.round(t.recovery * stableBonus * poolBonus * trainerMods.restRecoveryMul));
    conditionAfter = Math.min(100, state.condition + Math.round(t.condition * stableBonus * trainerMods.restConditionMul));
  }
  return { cost, overdraw, lowEnergy, lowCondition: state.condition < 30, eff, energyAfter, conditionAfter };
}

export function previewTrainingGain(state, t, inten, statKey, opts = {}) {
  const gainDef = t.gains[statKey];
  if (!gainDef) return null;
  const cur = state.stats[statKey];
  const statCap = statCapFor(state, statKey);
  if (cur >= statCap) return null;
  const [lo, hi] = gainDef;
  const { eff } = trainingParams(state, t, inten, opts);
  const facilities = opts.facilities || state?.facilities || {};
  const trainerMods = getTrainerMods(state?.horse?.trainerId);
  const hillLevel = facilityLevel(facilities, 'hill');
  const trackLevel = facilityLevel(facilities, 'track');
  const poolLevel = facilityLevel(facilities, 'pool');
  let facilityBonus = 1;
  if (t.id === 'hill' && ['speed', 'grit'].includes(statKey)) facilityBonus *= 1 + 0.12 * (hillLevel - 1);
  if (['canter', 'workout', 'gate'].includes(t.id) && ['stamina', 'kick', 'speed', 'grit', 'start'].includes(statKey)) facilityBonus *= 1 + 0.12 * (trackLevel - 1);
  if (t.id === 'pool') facilityBonus *= 1 + 0.12 * (poolLevel - 1);
  const trainerBonus = trainerMods.trainingMul * (t.id === 'gate' ? trainerMods.gateTrainingMul : 1);
  const potential = state.breeding?.potential ?? 1;
  const growthMod = growthProfileAt(state.growthType || 'normal', stateMonthIndex(state)).rate;
  const dim = statGrowthBrake(cur);
  const scale = inten.gain * eff * dim * potential * growthMod * TRAINING_SCALE * facilityBonus * trainerBonus;
  const minRaw = lo * scale * (inten.risk ? inten.failFactor : 1);
  const maxRaw = hi * scale * (inten.risk ? inten.successBonus : 1.08);
  const roundMin = Math.floor(minRaw);
  const roundMax = Math.floor(maxRaw);
  const min = Math.min(statCap - cur, MAX_SESSION_STAT_GAIN, Math.max(0, roundMin));
  const max = Math.min(statCap - cur, MAX_SESSION_STAT_GAIN, Math.max(0, roundMax));
  const probUpMin = minRaw - roundMin;
  const probUpMax = maxRaw - roundMax;
  return { min, max, probUpMin, probUpMax };
}

/**
 * Apply one training session to state. This does NOT advance the month:
 * up to two sessions fit in a month, and rest/race completes it.
 */
export function applyTraining(state, monthIndex, trainingId, intensityId, opts = {}) {
  const t = getTrainingById(trainingId);
  const isRest = t.id === 'rest';
  const inten = isRest ? getIntensityById('normal') : getIntensityById(intensityId);
  const used = Math.max(0, Math.min(2, Number(state.trainingsThisMonth) || 0));
  if (!isRest && used >= 2) return null;
  const currentIndex = stateMonthIndex(state);
  const idx = Number.isFinite(Number(monthIndex))
    ? clamp(Math.floor(Number(monthIndex)), MIN_MONTH_INDEX, MAX_MONTH_INDEX)
    : currentIndex;
  const rng = mulberry32(hashString(`${state.seed}:${idx}:${used}:${t.id}:${inten.id}`));
  const potential = state.breeding?.potential ?? 1;
  const growthProfile = growthProfileAt(state.growthType || 'normal', currentIndex);
  const growth = potential * (isRest ? 1 : growthProfile.rate);
  const eb = state.energy;
  const cb = state.condition;
  const { cost, overdraw, eff } = trainingParams(state, t, inten, opts);
  const riskRoll = inten.risk ? rng() : 0;
  const riskSuccess = !inten.risk || riskRoll < inten.successRate;
  const gains = {};
  const facilities = opts.facilities || state?.facilities || {};
  const trainerMods = getTrainerMods(state?.horse?.trainerId);
  const trainerBonus = trainerMods.trainingMul * (t.id === 'gate' ? trainerMods.gateTrainingMul : 1);
  const hillLevel = facilityLevel(facilities, 'hill');
  const trackLevel = facilityLevel(facilities, 'track');
  const poolLevel = facilityLevel(facilities, 'pool');
  for (const [stat, [lo, hi]] of Object.entries(t.gains)) {
    const base = lo + Math.floor(rng() * (hi - lo + 1));
    const dim = statGrowthBrake(state.stats[stat]);
    let facilityBonus = 1;
    if (t.id === 'hill' && ['speed', 'grit'].includes(stat)) facilityBonus *= 1 + 0.12 * (hillLevel - 1);
    if (['canter', 'workout', 'gate'].includes(t.id) && ['stamina', 'kick', 'speed', 'grit', 'start'].includes(stat)) facilityBonus *= 1 + 0.12 * (trackLevel - 1);
    if (t.id === 'pool') facilityBonus *= 1 + 0.12 * (poolLevel - 1);
    let g = base * inten.gain * eff * dim * growth * TRAINING_SCALE * facilityBonus * trainerBonus;
    if (inten.risk) g *= riskSuccess ? inten.successBonus : inten.failFactor;
    const before = state.stats[stat];
    const whole = Math.floor(g);
    const gain = Math.min(MAX_SESSION_STAT_GAIN, Math.max(0, whole + (rng() < g - whole ? 1 : 0)));
    state.stats[stat] = Math.min(statCapFor(state, stat), state.stats[stat] + gain);
    if (state.stats[stat] > before) gains[stat] = state.stats[stat] - before;
  }
  if (isRest) {
    const stableLevel = facilityLevel(facilities, 'stable');
    const stableBonus = 1 + 0.15 * (stableLevel - 1);
    const poolBonus = t.id === 'pool' ? 1 + 0.12 * (poolLevel - 1) : 1;
    state.energy = Math.min(100, state.energy + Math.round(t.recovery * stableBonus * poolBonus * trainerMods.restRecoveryMul));
    state.condition = Math.min(100, state.condition + Math.round(t.condition * stableBonus * trainerMods.restConditionMul));
  } else {
    const riskPenalty = inten.risk && !riskSuccess ? -4 : 0;
    state.energy = Math.max(0, Math.min(100, state.energy - cost));
    state.condition = Math.max(0, Math.min(100, state.condition + t.condition + inten.condition + (overdraw ? -4 : 0) + riskPenalty));
    state.trainingsThisMonth = Math.min(2, used + 1);
  }
  const name = state.horse?.name || '愛馬';
  let log;
  if (t.id === 'workout') {
    log = pickLog(rng, WORKOUT_LOGS, name);
    if (inten.risk) {
      log += riskSuccess
        ? ' 追い切りが決まり、出色の動きを見せた。'
        : ' しかし追い切りの反動か、動きに精彩を欠いた。';
    }
  } else {
    const pool = t.id === 'rest' ? TRAINING_LOGS.rest : (TRAINING_LOGS[t.id] || (t.id === 'pool' ? TRAINING_LOGS.pool : TRAINING_LOGS.canter));
    log = pickLog(rng, pool, name);
    if (inten.risk) {
      log += riskSuccess ? ' 追い切りが決まり、大きく成長した。' : ' 追い切りの反動で気合がやや沈んだ。';
    }
  }
  return {
    monthIndex: idx, periodLabel: periodLabel(idx),
    trainingId: t.id, intensityId: inten.id, gains,
    energyBefore: eb, energyAfter: state.energy,
    conditionBefore: cb, conditionAfter: state.condition,
    overdraw, auto: !!opts.auto,
    outcome: inten.risk ? (riskSuccess ? 'success' : 'fail') : 'normal',
    growthStatus: growthProfile.statusLabel, growthRate: growthProfile.rate,
    trainingsUsed: state.trainingsThisMonth || 0,
    log,
  };
}

// ---------------------------------------------------------------------------
// Pre-debut auto training (available while the horse has 通算0戦)
// ---------------------------------------------------------------------------
export const PRE_DEBUT_POLICIES = [
  {
    id: 'balance', label: 'バランス重視', short: 'バランス',
    desc: 'スピード・スタミナ・切れ味・スタート・根性を偏りなく鍛えます。',
    weights: { speed: 1.0, stamina: 1.0, kick: 1.0, start: 1.0, grit: 1.0 },
  },
  {
    id: 'speed', label: 'スピード・短距離重視', short: 'スピード・短距離',
    desc: 'スピード・スタート・切れ味を中心に、短距離向けの機動力を伸ばします。',
    weights: { speed: 2.4, stamina: 0.12, kick: 2.0, start: 1.7, grit: 0.25 },
  },
  {
    id: 'stamina', label: 'スタミナ・中長距離重視', short: 'スタミナ・中長距離',
    desc: 'スタミナ・根性を中心に、中長距離向けの持久力とスタートの基礎を伸ばします。',
    weights: { speed: 0.12, stamina: 2.6, kick: 0.3, start: 0.75, grit: 2.2 },
  },
];

export function getPreDebutPolicy(id) {
  return PRE_DEBUT_POLICIES.find((p) => p.id === id) || PRE_DEBUT_POLICIES[0];
}

export function preDebutMonthsRemaining(state) {
  if (!state) return 0;
  const remaining = MAX_MONTH_INDEX - stateMonthIndex(state) + 1;
  return Math.max(0, Math.min(12, remaining));
}

/**
 * True while the horse has no career starts (未デビュー), regardless of age.
 * Late / lateLong horses boarding at 2y June can still use pre-debut auto training.
 */
export function canPreDebutAutoTrain(state) {
  if (!state || state.finished) return false;
  if (Array.isArray(state.races) && state.races.length > 0) return false;
  return !state.retired && !state.autoRetired;
}

const PRE_DEBUT_TUNING = {
  deficitK: 0.3,
  floorK: 0.02,
  volume: 0.2,
  menuDecay: 0.45,
  statCover: 0.45,
  useDecay: 0.25,
  startBonus: 1.12,
  mainBonus: 0.65,
};

function choosePreDebutTraining(state, policyId, context = {}) {
  const policy = getPreDebutPolicy(policyId);
  const weights = policy.weights || {};
  const isBalance = policy.id === 'balance';
  const menuUses = context.menuUses || {};
  const statUses = context.statUses || {};
  const keys = STAT_META.map((m) => m.key);
  const values = keys.map((key) => Number(state.stats?.[key]) || 40);
  const avg = values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
  const maxWeight = Math.max(0.0001, ...keys.map((key) => Number(weights[key]) || 0.5));
  const focusOf = (key) => (isBalance ? 1 : Math.max(0.15, (Number(weights[key]) || 0.5) / maxWeight));

  // Give lagging stats a stronger pull so "balance" really evens out all five
  // abilities instead of repeatedly selecting the four-stat workout menu.
  const need = {};
  for (const key of keys) {
    const cur = Number(state.stats?.[key]) || 40;
    const deficit = Math.max(0, avg - cur);
    const over = Math.max(0, cur - avg);
    const belowFloor = Math.max(0, 50 - cur);
    need[key] = (1 + deficit * PRE_DEBUT_TUNING.deficitK * focusOf(key)
      + belowFloor * PRE_DEBUT_TUNING.floorK)
      / (1 + over * 0.15 * focusOf(key));
  }

  let best = null;
  for (const t of TRAININGS) {
    if (t.id === 'rest') continue;
    const entries = Object.entries(t.gains || {});
    if (!entries.length) continue;
    let weightedSum = 0;
    let weightTotal = 0;
    for (const [key, [lo, hi]] of entries) {
      const avgGain = (lo + hi) / 2;
      const weight = (Number(weights[key]) || 0.5) * need[key];
      const uses = Number(statUses[key]) || 0;
      const cover = uses === 0
        ? 1 + PRE_DEBUT_TUNING.statCover * (isBalance ? 1 : Math.max(0.2, focusOf(key)))
        : 1 / Math.sqrt(1 + uses * PRE_DEBUT_TUNING.useDecay);
      weightedSum += avgGain * weight * cover;
      weightTotal += weight;
    }
    if (!(weightTotal > 0)) continue;
    const statCount = entries.length;
    let score = (weightedSum / Math.sqrt(statCount))
      * (1 + PRE_DEBUT_TUNING.volume * (statCount - 1));
    const mainWeight = Number(weights[t.main]) || 0.5;
    score *= 1 + PRE_DEBUT_TUNING.mainBonus * Math.min(1, mainWeight / 2.6);
    // Start is easy to neglect; make sure a lagging gate break gets attention
    // in every policy.
    const startCur = Number(state.stats?.start) || 40;
    if (entries.some(([key]) => key === 'start') && startCur < avg - 1) {
      score *= PRE_DEBUT_TUNING.startBonus;
    }
    score /= 1 + (Number(menuUses[t.id]) || 0) * PRE_DEBUT_TUNING.menuDecay;
    if (t.id === 'pool' && state.condition >= 55) score *= 0.25;
    if (!best || score > best.score) best = { trainingId: t.id, score };
  }
  return best?.trainingId || 'hill';
}

function choosePreDebutIntensity(state, trainingId) {
  const t = getTrainingById(trainingId);
  if (state.condition < 48) return 'light';
  if (state.energy < t.energy * 1.2 + 2) return 'light';
  return 'normal';
}

/**
 * Run pre-debut auto training for the chosen policy and number of months.
 * Uses the normal training/growth/facility rules, rests automatically when
 * tired, and advances the calendar one month at a time while the horse is
 * still unraced (通算0戦). Stops at retirement if the career reaches its end.
 */
export function runPreDebutAutoTraining(state, opts = {}) {
  if (!canPreDebutAutoTrain(state)) return null;
  const policy = getPreDebutPolicy(opts.policyId);
  const remaining = preDebutMonthsRemaining(state);
  const requested = Math.max(1, Math.min(remaining, Math.floor(Number(opts.months) || remaining)));
  if (requested <= 0) return null;
  const facilities = opts.facilities || state.facilities || {};
  const beforeIndex = stateMonthIndex(state);
  const beforePeriod = periodLabel(beforeIndex);
  const beforeStats = { ...state.stats };
  const energyBefore = state.energy;
  const conditionBefore = state.condition;
  const gains = {};
  const addGains = (delta) => {
    for (const [key, value] of Object.entries(delta || {})) {
      if (value > 0) gains[key] = (gains[key] || 0) + value;
    }
  };
  let monthsDone = 0;
  let sessions = 0;
  let rests = 0;
  let hardSessions = 0;
  const trainingContext = { menuUses: {}, statUses: {} };

  for (let m = 0; m < requested; m++) {
    if (!canPreDebutAutoTrain(state)) break;
    const idx = stateMonthIndex(state);
    let guard = 0;
    let monthClosed = false;
    while ((Number(state.trainingsThisMonth) || 0) < 2 && guard < 4) {
      guard++;
      const closeWithRest = () => {
        const restRes = applyTraining(state, idx, 'rest', 'normal', { auto: true, facilities });
        if (restRes) { addGains(restRes.gains); rests++; }
        (opts.completeMonth || completeMonth)(state);
        monthClosed = true;
      };
      if (state.energy < 30 || state.condition < 28) {
        closeWithRest();
        break;
      }
      let trainingId = choosePreDebutTraining(state, policy.id, trainingContext);
      let t = getTrainingById(trainingId);
      let intensityId = choosePreDebutIntensity(state, trainingId);
      const cost = t.energy * getIntensityById(intensityId).energy;
      if (state.energy < Math.max(4, cost)) {
        if (state.energy < 14) {
          closeWithRest();
          break;
        }
        trainingId = 'pool';
        t = getTrainingById(trainingId);
        intensityId = 'light';
      }
      const res = applyTraining(state, idx, trainingId, intensityId, { auto: true, facilities });
      if (!res) {
        closeWithRest();
        break;
      }
      addGains(res.gains);
      sessions++;
      if (res.outcome === 'success') hardSessions++;
      trainingContext.menuUses[t.id] = (trainingContext.menuUses[t.id] || 0) + 1;
      for (const key of Object.keys(t.gains || {})) {
        trainingContext.statUses[key] = (trainingContext.statUses[key] || 0) + 1;
      }
    }
    // Finish the month with rest (also recovers fatigue after two sessions).
    if (!monthClosed && stateMonthIndex(state) === idx) {
      const restRes = applyTraining(state, idx, 'rest', 'normal', { auto: true, facilities });
      if (restRes) { addGains(restRes.gains); rests++; }
      (opts.completeMonth || completeMonth)(state);
    }
    monthsDone++;
  }

  const afterIndex = stateMonthIndex(state);
  const afterStats = { ...state.stats };
  const report = {
    policyId: policy.id,
    policyLabel: policy.label,
    policyShort: policy.short,
    months: monthsDone,
    requestedMonths: requested,
    fromPeriod: beforePeriod,
    toPeriod: periodLabel(afterIndex),
    fromIndex: beforeIndex,
    toIndex: afterIndex,
    gains,
    beforeStats,
    afterStats,
    energyBefore,
    energyAfter: state.energy,
    conditionBefore,
    conditionAfter: state.condition,
    sessions,
    rests,
    hardSessions,
    autoRetired: // pre-debut should never auto-retire, kept for safety
      !!state.autoRetired,
  };
  if (Array.isArray(state.autoLog)) {
    state.autoLog.push({
      preDebutAuto: true,
      monthIndex: beforeIndex,
      period: beforePeriod,
      policyId: policy.id,
      months: monthsDone,
      gains: { ...gains },
    });
  }
  return report;
}

// ---------------------------------------------------------------------------
// Race rewards (money, experience, fatigue)
// ---------------------------------------------------------------------------
/**
 * Apply prize money, race-day growth ("実戦成長") and fatigue after a race.
 * All stat increases are consolidated into 実戦成長 (the legacy additive
 * experience pool is no longer applied a second time).
 */
export function grantRaceRewards(state, race, pos) {
  const eb = state.energy;
  const cb = state.condition;
  const prize = getRacePrize(race, pos);
  // Kept empty for schema compatibility; stat gains live in raceGrowth.gains.
  const gains = {};

  // ---- 実戦成長 (race-day growth) ----
  const growthProfile = growthProfileAt(state.growthType || 'normal', stateMonthIndex(state));
  const growthRate = Number.isFinite(Number(growthProfile?.rate)) ? Number(growthProfile.rate) : 1;
  const raceDistance = Number(race?.distance) || 1600;
  const gradeKey = String(race?.gradeKey || '').toLowerCase();
  const gradeText = String(race?.grade || '');
  const raceNameText = `${race?.name || ''} ${race?.nameEn || ''}`;
  const isOverseas = gradeKey === 'arc' || gradeKey === 'dubai' || gradeKey === 'bc'
    || race?.id === 'arc' || race?.id === 'dubai' || race?.id === 'bc-classic'
    || !!race?.invitationOnly
    || /エトワール大賞|ETOILE GRAND PRIX|アラビアンワールドカップ|ARABIAN WORLD CUP|ワールドダートクラシック|WORLD DIRT CLASSIC/i.test(raceNameText);
  const isHighGrade = isOverseas
    || ['g1', 'g2'].includes(gradeKey)
    || /(?:^|\s)(?:GI|GII|G1|G2|重賞)(?:\s|$)/.test(gradeText);
  const raceRng = mulberry32(hashString(
    `${state.seed || 0}:${race?.id || ''}:${stateMonthIndex(state)}:${pos}:race-growth`,
  ));
  const raceGrowthGains = {};
  const growRaceStat = (key, minAmount, maxAmount, totalCap = 2) => {
    const cur = Number(state.stats?.[key]);
    const statCap = statCapFor(state, key);
    if (!Number.isFinite(cur) || cur >= statCap) return 0;
    const alreadyGained = raceGrowthGains[key] || 0;
    const remainingCap = Math.max(0, totalCap - alreadyGained);
    if (remainingCap <= 0) return 0;
    const roll = minAmount + Math.floor(raceRng() * (maxAmount - minAmount + 1));
    // Linked to the growth curve and the staged high-stat brake. Fractional
    // gains use stochastic rounding so 92+ stats can still inch upward at ~15%.
    const brake = statGrowthBrake(cur);
    const rawScaled = roll * growthRate * brake;
    const whole = Math.floor(rawScaled);
    const rounded = whole + (raceRng() < rawScaled - whole ? 1 : 0);
    const scaled = Math.min(maxAmount, remainingCap, rounded);
    if (scaled <= 0) return 0;
    const after = Math.min(statCap, cur + scaled);
    const actual = after - cur;
    if (actual > 0) {
      state.stats[key] = after;
      raceGrowthGains[key] = alreadyGained + actual;
    }
    return actual;
  };

  // Basic race experience: up to 3 related stats, each +1-2 at most.
  growRaceStat('grit', 1, 2);
  growRaceStat('start', 1, 2);
  if (raceDistance <= 1800) growRaceStat('speed', 1, 2);
  else growRaceStat('stamina', 1, 2);

  // Victory bonus: a modest extra point in the distance-related stat (capped
  // at +2 total per stat) plus a small condition lift.
  let victoryBonus = false;
  let conditionBonus = 0;
  if (pos === 1) {
    victoryBonus = true;
    growRaceStat(raceDistance <= 1800 ? 'speed' : 'stamina', 1, 1);
    conditionBonus = 1 + Math.floor(raceRng() * 2);
  }

  // Strong-rival bonus: in graded/G1/overseas races the horse can mature even
  // in defeat after mixing it with stronger company.
  let strongBonus = false;
  if (isHighGrade) {
    const strongChance = isOverseas ? 0.65 : gradeKey === 'g1' ? 0.55 : 0.4;
    if (raceRng() < strongChance) {
      strongBonus = true;
      growRaceStat('grit', 1, 1);
    }
  }
  const growthMessage = strongBonus
    ? '強敵と競り合って一皮むけた！'
    : victoryBonus ? '勝利の実戦経験で自信を掴んだ。' : '';
  const raceGrowth = {
    gains: raceGrowthGains,
    growthRate,
    growthStatus: growthProfile?.statusLabel || '',
    victoryBonus,
    strongBonus,
    conditionBonus,
    highGrade: isHighGrade,
    message: growthMessage,
  };

  const aptitudeReveal = revealDistanceAptitudeAfterRace(state, race);
  const fatigueMultRaw = Number(state.horse?.breedingEffects?.fatigueMult);
  const fatigueMult = Number.isFinite(fatigueMultRaw) ? clamp(fatigueMultRaw, 0.85, 1.5) : 1;
  const fatigue = Math.max(1, Math.round((15 + race.distance / 300) * fatigueMult));
  state.money += prize;
  state.energy = Math.max(0, Math.min(100, state.energy - fatigue));
  const condDelta = pos === 1 ? 3 : pos <= 3 ? 1 : pos <= 5 ? -1 : -3;
  state.condition = Math.max(0, Math.min(100, state.condition + condDelta + conditionBonus));
  return {
    prize, gains, fatigue,
    raceGrowth,
    aptitudeReveal,
    energyBefore: eb, energyAfter: state.energy,
    conditionBefore: cb, conditionAfter: state.condition,
  };
}

// ---------------------------------------------------------------------------
// Interactive overseas final model (Etoile Grand Prix / Arabian World Cup)
// ---------------------------------------------------------------------------
// Calibrated so that:
//  - holding PUSH from the start drains stamina early and loses almost always,
//  - waiting until the 60-70% mark (remaining 600-900m) and pushing to the line
//    gives a strong but not guaranteed edge depending on the horse's ability.
export const ARC_TAU_PER_SEC = 1 / 34;
export const ARC_PARAMS = {
  maxBoost: 0.02,
  staminaBase: 58,
  staminaCoef: 0.46,
  drainRate: 9.2,
  earlyThreshold: 0.5,
  earlyK: 0.012,
  earlyCap: 0.13,
  exhaustedPenalty: 0.055,
};

export function arcZoneAt(p) {
  if (p < 0.45) return { key: 'wait', label: '我慢の時', hint: 'まだ仕掛けない。脚を溜めます。' };
  if (p < 0.58) return { key: 'warm', label: '勝負所が近い', hint: 'そろそろ準備。残り900mを切る頃が合図です。' };
  if (p <= 0.85) return { key: 'go', label: '勝負所', hint: '今だ！ PUSHを押し続けて押し切れ！' };
  return { key: 'last', label: 'ラストスパート', hint: '最後まで脚を止めずに押し切れ！' };
}

export function createArcLive(sim, playerIdx, stats, opts = {}) {
  const P = { ...ARC_PARAMS, ...(opts.params || {}) };
  const distance = sim.ctx.distance;
  const playerGearId = sim.ctx.runners?.[playerIdx]?.horse?.gearId || null;
  const playerTrainerMods = sim.ctx.runners?.[playerIdx]?.trainerMods || null;
  const trainerWetMul = sim.ctx.trackCondition !== '良' && playerTrainerMods
    ? playerTrainerMods.wetStaminaMul
    : 1;
  const trackDrainMul = Number.isFinite(Number(opts.trackDrainMul))
    ? Number(opts.trackDrainMul)
    : trackStaminaMultiplier(sim.ctx.race, playerGearId) * courseStaminaMultiplier(sim.ctx.race) * trainerWetMul;
  const baseFinish = sim.finish[playerIdx];
  const lateStart = !!sim.tactics?.[playerIdx]?.lateStart;
  const baseProg = (t) => progressAt(sim, playerIdx, t);
  // Velocity of the no-push base run. Integrating this from 0 to baseFinish lands
  // exactly on 1, so a player who never pushes finishes at the base time; after
  // the base finish they keep cruising at their average race speed.
  const cruiseSpeed = 1 / baseFinish;
  const baseVel = (tau) => {
    if (tau >= baseFinish) return cruiseSpeed;
    const lo = Math.max(0, tau - 0.004);
    const hi = Math.min(baseFinish, tau + 0.001);
    if (hi - lo < 1e-7) return cruiseSpeed;
    return (baseProg(hi) - baseProg(lo)) / (hi - lo);
  };
  const staminaMax = P.staminaBase + (stats?.stamina ?? 70) * P.staminaCoef;
  const target600 = 1 - 600 / distance;
  let tau = 0;
  let p = 0;
  let stamina = staminaMax;
  let earlyWaste = 0;
  let exhausted = false;
  let finishTau = null;
  let last3f = null;
  let t600 = null;
  let heldTime = 0;
  let pushHoldCount = 0;
  let boosting = false;
  let lastBoostEff = 0;
  let finished = false;

  function step(dtSec, holding) {
    if (finished) return;
    const dt = Math.max(0, dtSec);
    const dtTau = dt * ARC_TAU_PER_SEC;
    let eff = 0;
    boosting = false;
    if (holding && stamina > 0 && !exhausted) {
      boosting = true;
      eff = p < 0.45 ? 0.25 : p < 0.58 ? 0.6 : p <= 0.85 ? 1.0 : 0.85;
      lastBoostEff = eff;
      const drain = P.drainRate * (p < P.earlyThreshold ? 1.35 : 1.0) * trackDrainMul * dt;
      stamina -= drain;
      heldTime += dt;
      if (p < P.earlyThreshold) earlyWaste += dt;
      if (stamina <= 0) { stamina = 0; exhausted = true; }
    } else {
      lastBoostEff = 0;
    }
    const boost = boosting ? P.maxBoost * eff : 0;
    const fatiguePenalty = Math.min(P.earlyCap, earlyWaste * P.earlyK) + (exhausted ? P.exhaustedPenalty : 0);
    let v = baseVel(tau) + boost - fatiguePenalty;
    if (lateStart && tau < 0.006) v *= 0.55;
    const prev = p;
    p += v * dtTau;
    tau += dtTau;
    if (t600 === null && prev < target600 && p >= target600) {
      const frac = (target600 - prev) / Math.max(1e-9, p - prev);
      t600 = (tau - dtTau) + dtTau * frac;
    }
    if (p >= 1 && !finished) {
      const overshoot = p - 1;
      const frac = overshoot / Math.max(1e-9, v * dtTau);
      finishTau = tau - dtTau * frac;
      finished = true;
      last3f = t600 !== null ? Math.max(0, (finishTau - t600) * sim.ctx.baseTime) : null;
    }
  }

  return {
    P, distance, playerIdx, trackDrainMul,
    get progress() { return Math.min(1, p); },
    get rawProgress() { return p; },
    get tau() { return tau; },
    get stamina() { return Math.max(0, stamina); },
    get staminaMax() { return staminaMax; },
    get earlyWaste() { return earlyWaste; },
    get exhausted() { return exhausted; },
    get finished() { return finished; },
    get finishTau() { return finishTau != null ? finishTau : Math.max(baseFinish, tau); },
    get last3f() { return last3f; },
    get heldTime() { return heldTime; },
    get boostEff() { return lastBoostEff; },
    get zone() { return arcZoneAt(Math.min(1, p)); },
    step,
    baseVel,
  };
}

/** Combine the live player run with the pre-simulated rivals. */
export function buildArcLiveResult(sim, live, playerIdx) {
  const n = sim.paths.length;
  const finishes = Array.from(sim.finish);
  finishes[playerIdx] = live.finishTau;
  const baseTime = sim.ctx.baseTime;
  const times = finishes.map((f) => f * baseTime);
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => finishes[a] - finishes[b]);
  const winnerFinish = finishes[order[0]];
  const margins = finishes.map((f) => (f - winnerFinish) * baseTime);
  const last3f = Array.from(sim.last3f);
  if (live.last3f != null) last3f[playerIdx] = live.last3f;
  const photoFinish = margins[order[1]] < 0.065;
  return { order, finishes, times, last3f, margins, photoFinish };
}
