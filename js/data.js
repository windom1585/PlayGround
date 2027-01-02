// 蒼穹のターフ — career, race and rival data
// Races, rivals, jockeys and stables are fictional.
// The breeding stallions and mares in BREEDING_SIRES / BREEDING_DAMS are real racehorses,
// used as factual names and performance profiles for the production (breeding) feature.

// Calendar progression: one turn = one month. June of the 2-year-old season is
// index 0 and December of the 7-year-old season is index 66 (67 months total).
// Early/normal growth types board before June, represented by indexes -5..-1
// (2-year-old January through May). Existing saves therefore keep their indexes.
export const CAREER_START_AGE = 2;
export const CAREER_START_MONTH = 6;
export const DEBUT_START_MONTH = 6;
export const CAREER_MAX_AGE = 7;
export const CAREER_MAX_MONTH = 12;
export const MIN_MONTH_INDEX = 1 - CAREER_START_MONTH;
export const MAX_MONTH_INDEX = (CAREER_MAX_AGE - CAREER_START_AGE) * 12 + (CAREER_MAX_MONTH - CAREER_START_MONTH);
export const RETIRE_MIN_MONTH_INDEX = (4 - CAREER_START_AGE) * 12 + (1 - CAREER_START_MONTH);
// Legacy alias kept for older integrations. New code uses month indexes.
export const CAREER_WEEKS = 18;

// Prize money configuration. Change this single multiplier to scale all race
// prize payouts together for future economy adjustments.
export const PRIZE_MONEY_MULTIPLIER = 1.0;
// Shares of the first-place prize paid to positions 1-5 (6th and below receive 0).
export const PRIZE_PLACE_SHARES = [1, 0.4, 0.25, 0.15, 0.1];
// Races without an explicit firstPrize use 55% of the defined total purse as
// their first-place prize. Every race then uses the same placement shares.
const LEGACY_FIRST_PRIZE_SHARE = 0.55;

export function hasExplicitFirstPrize(race) {
  return Number.isFinite(Number(race?.firstPrize)) && Number(race.firstPrize) > 0;
}

export function getRaceFirstPrize(race) {
  if (!race) return 0;
  const base = hasExplicitFirstPrize(race)
    ? Number(race.firstPrize)
    : (Number(race.purse) || 0) * LEGACY_FIRST_PRIZE_SHARE;
  return Math.round(base * PRIZE_MONEY_MULTIPLIER);
}

export function getRacePrize(race, pos) {
  if (!race || !Number.isInteger(pos) || pos < 1 || pos > PRIZE_PLACE_SHARES.length) return 0;
  return Math.round(getRaceFirstPrize(race) * PRIZE_PLACE_SHARES[pos - 1]);
}

export function periodFromIndex(index) {
  const idx = Math.max(MIN_MONTH_INDEX, Math.min(MAX_MONTH_INDEX, Number.isFinite(Number(index)) ? Math.floor(Number(index)) : 0));
  return {
    index: idx,
    age: CAREER_START_AGE + Math.floor((idx + CAREER_START_MONTH - 1) / 12),
    month: ((idx + CAREER_START_MONTH - 1) % 12) + 1,
  };
}

export function periodIndexFromAgeMonth(age, month) {
  const a = Math.max(CAREER_START_AGE, Math.min(CAREER_MAX_AGE, Math.floor(Number(age) || CAREER_START_AGE)));
  const m = Math.max(1, Math.min(12, Math.floor(Number(month) || CAREER_START_MONTH)));
  return Math.max(MIN_MONTH_INDEX, Math.min(MAX_MONTH_INDEX, (a - CAREER_START_AGE) * 12 + (m - CAREER_START_MONTH)));
}

export function isPreDebutPeriod(age, month) {
  return Number(age) === CAREER_START_AGE && Number(month) < DEBUT_START_MONTH;
}

export function debutMonthIndex() {
  return periodIndexFromAgeMonth(CAREER_START_AGE, DEBUT_START_MONTH);
}

export function periodLabel(index) {
  const p = periodFromIndex(index);
  return `${p.age}歳 ${p.month}月`;
}

// Two career routes, chosen before breeding. Turf aims for the Etoile Grand Prix;
// dirt aims for the Arabian World Cup. Both finals are played by hand.
export const ROUTE_INFO = {
  '芝': {
    id: '芝', label: '芝', en: 'TURF', courseName: '芝コース',
    qualifierId: 'grand-prix', qualifierName: '蒼穹グランプリ',
    finalId: 'arc', finalName: 'エトワール大賞', finalNameEn: 'ETOILE GRAND PRIX', finalShort: 'エトワール',
    finalMonth: 10, finalMinAge: 4, finalMaxAge: 7,
    venue: 'フランス・ロンシャン競馬場', venueEn: 'FRANCE GALOP ／ PARISLONGCHAMP',
    rivalsHeading: '欧州の強豪', invitationBy: 'FRANCE GALOP',
    goalText: '国内G1制覇 → エトワール大賞制覇（4〜7歳・10月）',
  },
  'ダート': {
    id: 'ダート', label: 'ダート', en: 'DIRT', courseName: 'ダートコース',
    qualifierId: 'sokyu-dirt', qualifierName: '蒼穹ダートグランプリ',
    finalId: 'dubai', finalName: 'アラビアンワールドカップ', finalNameEn: 'ARABIAN WORLD CUP', finalShort: 'アラビアン',
    finalMonth: 3, finalMinAge: 4, finalMaxAge: 7,
    venue: 'UAE・メイダン競馬場', venueEn: 'DUBAI RACING CLUB ／ MEYDAN',
    rivalsHeading: '世界の強豪', invitationBy: 'DUBAI RACING CLUB',
    goalText: '国内G1制覇 → アラビアンワールドカップ制覇（4〜7歳・3月）',
  },
};
export const GOAL_TEXT = ROUTE_INFO['芝'].goalText;

// Growth curves are evaluated on the calendar month index. Training gains are
// multiplied by the current rate, and the status label is shown on the SVG.
export const GROWTH_TYPES = [
  {
    id: 'early', label: '早熟', short: '早', color: '#c98032', startMonth: 1,
    desc: '入厩時から高い能力を備え、2〜3歳で即戦力に。成長は早く、ピークアウトも早い。',
    peakStart: 2.85, peakEnd: 3.55, maintainEnd: 4.25,
    initialBonus: 10, capBonus: -6,
    growthBase: 1.03, growthRise: 0.15, peakBase: 1.19, peakAmp: 0.05, maintainRate: 0.98,
  },
  {
    id: 'normal', label: '普通', short: '普', color: '#2f7a63', startMonth: 3,
    desc: '入厩時は標準的な能力。3〜5歳にかけて順調に成長し、長く活躍できる。',
    peakStart: 3.85, peakEnd: 5.05, maintainEnd: 5.85,
    initialBonus: 0, capBonus: 0,
    growthBase: 1.06, growthRise: 0.17, peakBase: 1.25, peakAmp: 0.05, maintainRate: 1.02,
  },
  {
    id: 'late', label: '晩成', short: '晩', color: '#3c67ab', startMonth: 6,
    desc: '入厩時は控えめだが、3歳秋から古馬にかけて伸び続け、5〜6歳で大きく開花する大器晩成型。',
    peakStart: 4.95, peakEnd: 6.05, maintainEnd: 6.65,
    initialBonus: -6, capBonus: 6,
    growthBase: 1.08, growthRise: 0.24, peakBase: 1.28, peakAmp: 0.06, maintainRate: 1.04,
  },
  {
    id: 'earlyLong', label: '早熟持続', short: '早持', color: '#b86420', startMonth: 1,
    desc: '入厩時から高く、早くから成長しながらピークを長く保つ希少な成長型。',
    peakStart: 2.85, peakEnd: 4.35, maintainEnd: 5.45,
    initialBonus: 8, capBonus: -2,
    growthBase: 1.04, growthRise: 0.16, peakBase: 1.22, peakAmp: 0.05, maintainRate: 1.03,
  },
  {
    id: 'lateLong', label: '晩成持続', short: '晩持', color: '#2d4f91', startMonth: 6,
    desc: '入厩時は最も控えめだが、晩成ながら7歳まで高い成長効率を維持し、最も高い到達点を狙える希少型。',
    peakStart: 5.05, peakEnd: 6.85, maintainEnd: 7.6,
    initialBonus: -8, capBonus: 9,
    growthBase: 1.08, growthRise: 0.26, peakBase: 1.28, peakAmp: 0.06, maintainRate: 1.05,
  },
];
export const GROWTH_TYPE_LABELS = { growth: '成長', peak: 'ピーク', maintain: '維持', decline: 'ピークアウト' };

export function getGrowthType(id) {
  return GROWTH_TYPES.find((g) => g.id === id) || GROWTH_TYPES.find((g) => g.id === 'normal');
}

export function getGrowthStartMonth(typeId) {
  const month = Number(getGrowthType(typeId)?.startMonth);
  return month === 1 || month === 3 || month === 6 ? month : 3;
}

export function getGrowthStartIndex(typeId) {
  return periodIndexFromAgeMonth(CAREER_START_AGE, getGrowthStartMonth(typeId));
}

export function growthProfileAt(typeId, monthIndex) {
  const def = getGrowthType(typeId);
  const p = periodFromIndex(monthIndex);
  const t = p.age + (p.month - 1) / 12;
  const growthBase = Number.isFinite(def.growthBase) ? def.growthBase : 1.06;
  const growthRise = Number.isFinite(def.growthRise) ? def.growthRise : 0.17;
  const peakBase = Number.isFinite(def.peakBase) ? def.peakBase : 1.25;
  const peakAmp = Number.isFinite(def.peakAmp) ? def.peakAmp : 0.05;
  const maintainRate = Number.isFinite(def.maintainRate) ? def.maintainRate : 1.02;
  let status = 'growth';
  let rate = growthBase;
  if (t >= def.peakStart && t <= def.peakEnd) {
    status = 'peak';
    rate = peakBase + peakAmp * Math.max(0, 1 - Math.abs((t - (def.peakStart + def.peakEnd) / 2) / Math.max(0.01, (def.peakEnd - def.peakStart) / 2)));
  } else if (t > def.peakEnd && t <= def.maintainEnd) {
    status = 'maintain';
    rate = maintainRate;
  } else if (t > def.maintainEnd) {
    status = 'decline';
    const span = Math.max(0.25, CAREER_MAX_AGE + (CAREER_MAX_MONTH - 1) / 12 - def.maintainEnd);
    const decay = Math.min(1, (t - def.maintainEnd) / span);
    rate = 0.74 - decay * 0.34;
  } else {
    const rise = Math.min(1, Math.max(0, (t - (CAREER_START_AGE + (CAREER_START_MONTH - 1) / 12)) / Math.max(0.05, def.peakStart - (CAREER_START_AGE + (CAREER_START_MONTH - 1) / 12))));
    rate = growthBase + growthRise * rise;
  }
  return {
    type: def,
    status,
    statusLabel: GROWTH_TYPE_LABELS[status],
    rate: Math.round(rate * 100) / 100,
    t,
  };
}

export function getRouteInfo(course) {
  return ROUTE_INFO[course] || ROUTE_INFO['芝'];
}

// ---------------------------------------------------------------------------
// Distance aptitude (hybrid reveal system) and long-term growth tuning
// ---------------------------------------------------------------------------
export const DISTANCE_APTITUDES = [
  { id: 'sprint', short: '短', label: '短距離', min: 0, max: 1400 },
  { id: 'mile', short: 'マ', label: 'マイル', min: 1500, max: 1800 },
  { id: 'middle', short: '中', label: '中距離', min: 1900, max: 2400 },
  { id: 'long', short: '長', label: '長距離', min: 2500, max: Infinity },
];
export const DISTANCE_APTITUDE_ORDER = DISTANCE_APTITUDES.map((d) => d.id);
export const APTITUDE_GRADES = ['◎', '○', '△', '×'];
// Effective race ability offset applied directly to the runner's base speed term.
export const APTITUDE_PERFORMANCE = { '◎': 0.0055, '○': 0.0022, '△': -0.0040, '×': -0.0105 };
// Distance aptitude also shapes stamina consumption during the race.
export const APTITUDE_STAMINA_MULTIPLIER = { '◎': 0.95, '○': 1.00, '△': 1.08, '×': 1.20 };
const APTITUDE_SCORE_CALIBRATION = { sprint: 0.78, mile: 1.08, middle: 1.08, long: 0.86 };

export function getDistanceCategory(distance) {
  const d = Number(distance) || 1600;
  if (d <= 1400) return DISTANCE_APTITUDES[0];
  if (d <= 1800) return DISTANCE_APTITUDES[1];
  if (d <= 2400) return DISTANCE_APTITUDES[2];
  return DISTANCE_APTITUDES[3];
}

export function getDistanceCategoryById(id) {
  return DISTANCE_APTITUDES.find((d) => d.id === id) || DISTANCE_APTITUDES[1];
}

function aptitudeHash(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministically derive 4 distance aptitudes from a horse's relative stat balance.
 * Stats are centered on the horse's own average so uniform growth-type starting
 * bonuses (early +10, late -6, etc.) cannot shift the aptitude profile.
 * Neighboring categories are lightly smoothed together and the best distance
 * always keeps at least one adjacent ○/△, avoiding an unnatural single ◎ with
 * three × aptitudes.
 */
export function generateDistanceAptitude(stats, seed = 0) {
  const s = stats || {};
  const rawStat = (key) => (Number.isFinite(Number(s[key])) ? Number(s[key]) : 50);
  const statKeys = ['speed', 'stamina', 'kick', 'start', 'grit'];
  const mean = statKeys.reduce((sum, key) => sum + rawStat(key), 0) / statKeys.length;
  const get = (key) => rawStat(key) - mean;
  const base = {
    sprint: get('speed') * 0.45 + get('start') * 0.38 + get('kick') * 0.17,
    mile: get('speed') * 0.40 + get('kick') * 0.26 + get('start') * 0.18 + get('stamina') * 0.16,
    middle: get('speed') * 0.20 + get('stamina') * 0.42 + get('kick') * 0.23 + get('grit') * 0.15,
    long: get('stamina') * 0.46 + get('grit') * 0.28 + get('kick') * 0.15 + get('speed') * 0.11,
  };
  let state = (aptitudeHash(String(seed ?? 0)) ^ 0x9e3779b9) >>> 0;
  const rng = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const raw = {};
  for (const key of DISTANCE_APTITUDE_ORDER) {
    raw[key] = base[key] + (rng() * 2 - 1) * 7.5;
  }
  // Blend a little of the adjacent categories so closely related distances
  // do not swing to opposite extremes from a single roll. Calibrate each
  // category's score spread so sprint/long are not over-represented by variance.
  const scores = {};
  DISTANCE_APTITUDE_ORDER.forEach((key, index, order) => {
    const neighbors = [order[index - 1], order[index + 1]].filter(Boolean);
    const neighborAvg = neighbors.reduce((sum, k) => sum + raw[k], 0) / neighbors.length;
    scores[key] = (raw[key] * 0.82 + neighborAvg * 0.18) * (APTITUDE_SCORE_CALIBRATION[key] || 1);
  });
  const bestKey = DISTANCE_APTITUDE_ORDER.reduce((a, b) => (scores[b] > scores[a] ? b : a));
  const bestIndex = DISTANCE_APTITUDE_ORDER.indexOf(bestKey);
  const max = scores[bestKey];
  const out = {};
  for (const key of DISTANCE_APTITUDE_ORDER) {
    const index = DISTANCE_APTITUDE_ORDER.indexOf(key);
    if (key === bestKey) {
      out[key] = '◎';
      continue;
    }
    const diff = max - scores[key];
    const adjacent = Math.abs(index - bestIndex) === 1;
    if (diff <= (adjacent ? 8.5 : 6)) out[key] = '○';
    else if (diff <= (adjacent ? 13.5 : 12)) out[key] = '△';
    else out[key] = '×';
  }
  // Natural distribution guard: at least one neighbor of the best distance
  // should remain a viable ○ or △ option.
  const neighborKeys = [bestIndex - 1, bestIndex + 1]
    .filter((index) => index >= 0 && index < DISTANCE_APTITUDE_ORDER.length)
    .map((index) => DISTANCE_APTITUDE_ORDER[index]);
  if (!neighborKeys.some((key) => out[key] === '○' || out[key] === '△')) {
    const closest = neighborKeys.reduce((a, b) => (scores[b] > scores[a] ? b : a));
    out[closest] = max - scores[closest] <= 10 ? '○' : '△';
  }
  return out;
}

/** Entry-time reveal: only one strong (◎/○) category, everything else hidden. */
export function createRevealedAptitudeMap(aptitudes) {
  const out = {};
  for (const key of DISTANCE_APTITUDE_ORDER) out[key] = false;
  const apt = aptitudes || {};
  const pick = DISTANCE_APTITUDE_ORDER.find((key) => apt[key] === '◎')
    || DISTANCE_APTITUDE_ORDER.find((key) => apt[key] === '○')
    || DISTANCE_APTITUDE_ORDER[0];
  out[pick] = true;
  return out;
}

export function isFillyOnlyRace(race) {
  if (!race) return false;
  if (race.sexRestriction === '牝') return true;
  if (race.series === 'fillyTriple') return true;
  const texts = [race.condition, ...(Array.isArray(race.tags) ? race.tags : [])]
    .filter((text) => typeof text === 'string')
    .join(' ');
  return /牝馬限定|牝馬三冠/.test(texts);
}

export function isRaceEligibleForSex(race, sex) {
  if (!race) return false;
  const horseSex = sex === '牝' ? '牝' : '牡';
  if (isFillyOnlyRace(race)) return horseSex === '牝';
  if (race.sexRestriction === '牡') return horseSex === '牡';
  return true;
}

export function isNewHorseRace(race) {
  if (!race) return false;
  if (String(race.gradeKey || '').toLowerCase() === 'new') return true;
  return String(race.grade || '').startsWith('新馬');
}

export function isMaidenRace(race) {
  if (!race || isNewHorseRace(race)) return false;
  if (String(race.gradeKey || '').toLowerCase() === 'maiden') return true;
  return String(race.grade || '').includes('未勝利');
}

export function isGradedRace(race) {
  if (!race) return false;
  const key = String(race.gradeKey || '').toLowerCase();
  if (['g1', 'g2', 'g3', 'arc', 'dubai'].includes(key)) return true;
  return /^(GI|GII|GIII|G1|G2|G3)$/i.test(String(race.grade || '').trim());
}

// Stage-based soft cap: low stats grow normally, high stats slow down stepwise.
// 75+ 60%, 85+ 35%, 92+ 15%, then 100+ 8%, 110+ 4%, 120+ 2% toward 127.
export function statGrowthBrake(value) {
  const v = Number(value) || 0;
  if (v < 75) return 1;
  if (v < 85) return 0.6;
  if (v < 92) return 0.35;
  if (v < 100) return 0.15;
  if (v < 110) return 0.08;
  if (v < 120) return 0.04;
  if (v < 127) return 0.02;
  return 0;
}

// Growth-type starting ability differences (early high / normal standard / late modest).
// Each type also adjusts new-horse stat caps so early bloomers plateau earlier
// while late bloomers keep growing into a higher career ceiling.
export function startingStatsForGrowthType(stats, growthType) {
  const def = GROWTH_TYPES.find((g) => g.id === growthType);
  const bonus = def && Number.isFinite(def.initialBonus) ? def.initialBonus : 0;
  const out = {};
  for (const m of STAT_META) {
    const base = Number.isFinite(Number(stats?.[m.key])) ? Number(stats[m.key]) : 50;
    out[m.key] = Math.max(20, Math.min(127, Math.round(base + bonus)));
  }
  return out;
}

export function startingStatCapsForGrowthType(statCaps, startingStats, growthType) {
  const def = GROWTH_TYPES.find((g) => g.id === growthType);
  const bonus = def && Number.isFinite(def.capBonus) ? def.capBonus : 0;
  const out = {};
  for (const m of STAT_META) {
    const base = Number.isFinite(Number(statCaps?.[m.key])) ? Number(statCaps[m.key]) : 127;
    const start = Number.isFinite(Number(startingStats?.[m.key])) ? Number(startingStats[m.key]) : 20;
    out[m.key] = Math.max(start + 4, Math.min(127, Math.round(base + bonus)));
  }
  return out;
}

// ---------------------------------------------------------------------------
// 生産（配合）データ — 実在の牡馬・牝馬
// 基礎能力は0〜100を基準に表示し、条件次第でさらに伸びる能力値として配合の初期能力に反映する。
// ---------------------------------------------------------------------------
export const BREEDING_LINES = {
  deepImpact: { line: 'サンデーサイレンス系', sire: 'サンデーサイレンス', damSire: 'ノーザンテースト' },
  king: { line: 'キングマンボ系', sire: 'キングマンボ', damSire: 'サドラーズウェルズ' },
  orfevre: { line: 'ステイゴールド系', sire: 'ステイゴールド', damSire: 'ダンスインザダーク' },
  kanaloa: { line: 'キングカメハメハ系', sire: 'キングカメハメハ', damSire: 'ブライアンズタイム' },
  contrail: { line: 'ディープインパクト系', sire: 'ディープインパクト', damSire: 'ゼンノロブロイ' },
  equinox: { line: 'キングマンボ系', sire: 'キタサンブラック', damSire: 'マンハッタンカフェ' },
  epiphaneia: { line: 'シンボリクリスエス系', sire: 'シンボリクリスエス', damSire: 'サンデーサイレンス' },
  doDeuce: { line: 'ディープインパクト系', sire: 'ハーツクライ', damSire: 'ゼンノロブロイ' },
  dirt: { line: 'ダート中南米系', sire: 'フレンチデピュティ', damSire: 'フォーティナイナー' },
  usDirt: { line: 'ダート米国系', sire: 'エーピーインディ', damSire: 'ストームキャット' },
  ss: { line: 'サンデーサイレンス系', sire: 'サンデーサイレンス', damSire: 'ヘイロー' },
  mrp: { line: 'ミスタープロスペクター系', sire: 'ミスタープロスペクター', damSire: 'ミエスク' },
  dm: { line: 'デピュティミニスター系', sire: 'デピュティミニスター', damSire: '' },
  sc: { line: 'ストームキャット系', sire: 'ストームキャット', damSire: '' },
  roberto: { line: 'ロベルト系', sire: 'ロベルト', damSire: '' },
  br: { line: 'ボールドルーラー系', sire: 'ボールドルーラー', damSire: '' },
  bg: { line: 'ブラッシンググルーム系', sire: 'ブラッシンググルーム', damSire: '' },
  native: { line: 'ネイティヴダンサー系', sire: 'ネイティヴダンサー', damSire: '' },
  nd: { line: 'ノーザンダンサー系', sire: 'ノーザンダンサー', damSire: '' },
  lyphard: { line: 'リファール系', sire: 'リファール', damSire: '' },
  danzig: { line: 'ダンチヒ系', sire: 'ダンチヒ', damSire: '' },
  nijinsky: { line: 'ニジンスキー系', sire: 'ニジンスキー', damSire: '' },
  fk: { line: 'フェアリーキング系', sire: 'フェアリーキング', damSire: '' },
  brSeattle: { line: 'シアトルスルー系', sire: 'シアトルスルー', damSire: '' },
  partholon: { line: 'パーソロン系', sire: 'パーソロン', damSire: '' },
};

export const BREEDING_SIRES = [
  {
    surface: '芝',
    id: 'deep-impact', name: 'ディープインパクト', nameEn: 'Deep Impact', born: 2002, coat: 1, style: '差し',
    growthType: 'normal',
    note: '無敗の三冠馬。圧倒的な末脚で知られ、種牡馬としても数多くのGI馬を輩出した。',
    stats: { speed: 92, stamina: 90, kick: 96, start: 74, grit: 86 },
    line: 'サンデーサイレンス系', pedigree: { sire: 'サンデーサイレンス', damSire: 'ノーザンテースト', dam: 'ウインドインハーヘア' },
    pedigreeTree: {
      sire: { name: 'サンデーサイレンス', line: 'ss', sire: { name: 'ヘイロー', line: 'ss' }, dam: { name: 'ウィッシングウェル' } },
      dam: { name: 'ウインドインハーヘア', line: 'lyphard', sire: { name: 'アルザオ', line: 'lyphard' }, dam: { name: 'バークレア' } },
    },
  },
  {
    surface: '芝',
    id: 'king-kamehameha', name: 'キングカメハメハ', nameEn: 'King Kamehameha', born: 2001, coat: 1, style: '先行',
    growthType: 'normal',
    note: 'NHKマイルカップと東京優駿を制した変則二冠馬。スピードと先行力を兼備する。',
    stats: { speed: 90, stamina: 84, kick: 82, start: 88, grit: 84 },
    line: 'ミスタープロスペクター系', pedigree: { sire: 'キングマンボ', damSire: 'ラストタイクーン', dam: 'マンファス' },
    pedigreeTree: {
      sire: { name: 'キングマンボ', line: 'mrp', sire: { name: 'ミスタープロスペクター', line: 'mrp' }, dam: { name: 'ミエスク' } },
      dam: { name: 'マンファス', line: 'nd', sire: { name: 'ラストタイクーン', line: 'nd' }, dam: { name: 'パイロットバード' } },
    },
  },
  {
    surface: '芝',
    id: 'orfevre', name: 'オルフェーヴル', nameEn: 'Orfevre', born: 2008, coat: 0, style: '差し',
    growthType: 'lateLong',
    note: '皐月賞・東京優駿・菊花賞の三冠馬。有馬記念連覇とエトワール大賞2着2回の実績を持つ。',
    stats: { speed: 86, stamina: 92, kick: 93, start: 78, grit: 96 },
    line: 'サンデーサイレンス系', pedigree: { sire: 'ステイゴールド', damSire: 'メジロマックイーン', dam: 'オリエンタルアート' },
    pedigreeTree: {
      sire: { name: 'ステイゴールド', line: 'ss', sire: { name: 'サンデーサイレンス', line: 'ss' }, dam: { name: 'ゴールデンサッシュ' } },
      dam: { name: 'オリエンタルアート', line: 'partholon', sire: { name: 'メジロマックイーン', line: 'partholon' }, dam: { name: 'エレクトロアート' } },
    },
  },
  {
    surface: '芝',
    id: 'lord-kanaloa', name: 'ロードカナロア', nameEn: 'Lord Kanaloa', born: 2008, coat: 1, style: '先行',
    growthType: 'late',
    note: 'スプリンターズステークス連覇、香港スプリント3連覇を達成した世界最速のスプリンター。',
    stats: { speed: 96, stamina: 68, kick: 90, start: 94, grit: 86 },
    line: 'ミスタープロスペクター系', pedigree: { sire: 'キングカメハメハ', damSire: 'ストームキャット', dam: 'レディブラッサム' },
    pedigreeTree: {
      sire: { name: 'キングカメハメハ', line: 'mrp', sire: { name: 'キングマンボ', line: 'mrp' }, dam: { name: 'マンファス' } },
      dam: { name: 'レディブラッサム', line: 'sc', sire: { name: 'ストームキャット', line: 'sc' }, dam: { name: 'サラトガデュー' } },
    },
  },
  {
    surface: '芝',
    id: 'contrail', name: 'コントレイル', nameEn: 'Contrail', born: 2017, coat: 2, style: '先行',
    growthType: 'early',
    note: '無敗で三冠を達成。菊花賞後のジャパンカップや引退レースの有馬記念でも頂点に立った。',
    stats: { speed: 92, stamina: 92, kick: 90, start: 82, grit: 90 },
    line: 'サンデーサイレンス系', pedigree: { sire: 'ディープインパクト', damSire: 'アンブライドルズソング', dam: 'ロードクロサイト' },
    pedigreeTree: {
      sire: { name: 'ディープインパクト', line: 'ss', sire: { name: 'サンデーサイレンス', line: 'ss' }, dam: { name: 'ウインドインハーヘア' } },
      dam: { name: 'ロードクロサイト', line: 'mrp', sire: { name: 'アンブライドルズソング', line: 'mrp' }, dam: { name: 'フォルクローレ' } },
    },
  },
  {
    surface: '芝',
    id: 'equinox', name: 'イクイノックス', nameEn: 'Equinox', born: 2019, coat: 2, style: '先行',
    growthType: 'normal',
    note: '天皇賞（秋）連覇、有馬記念、ドバイシーマクラシックを制した現代の名馬。',
    stats: { speed: 96, stamina: 94, kick: 94, start: 86, grit: 92 },
    line: 'サンデーサイレンス系', pedigree: { sire: 'キタサンブラック', damSire: 'キングヘイロー', dam: 'シャトーブランシュ' },
    pedigreeTree: {
      sire: { name: 'キタサンブラック', line: 'ss', sire: { name: 'ブラックタイド', line: 'ss' }, dam: { name: 'シュガーハート' } },
      dam: { name: 'シャトーブランシュ', line: 'lyphard', sire: { name: 'キングヘイロー', line: 'lyphard' }, dam: { name: 'ブランシェリー' } },
    },
  },
  {
    surface: '芝',
    id: 'epiphaneia', name: 'エピファネイア', nameEn: 'Epiphaneia', born: 2010, coat: 1, style: '差し',
    growthType: 'early',
    note: '菊花賞とジャパンカップを制した長距離型。産駒にもGI馬を多数送り出す。',
    stats: { speed: 86, stamina: 94, kick: 88, start: 76, grit: 90 },
    line: 'ロベルト系', pedigree: { sire: 'シンボリクリスエス', damSire: 'スペシャルウィーク', dam: 'シーザリオ' },
    pedigreeTree: {
      sire: { name: 'シンボリクリスエス', line: 'roberto', sire: { name: 'クリスエス', line: 'roberto' }, dam: { name: 'ティーケイ' } },
      dam: { name: 'シーザリオ', line: 'ss', sire: { name: 'スペシャルウィーク', line: 'ss' }, dam: { name: 'キロフプリミエール' } },
    },
  },
  {
    surface: '芝',
    id: 'do-deuce', name: 'ドウデュース', nameEn: 'Do Deuce', born: 2019, coat: 1, style: '差し',
    growthType: 'earlyLong',
    note: '朝日杯フューチュリティステークス、東京優駿、有馬記念、天皇賞（秋）を制した名馬。',
    stats: { speed: 90, stamina: 90, kick: 95, start: 78, grit: 92 },
    line: 'サンデーサイレンス系', pedigree: { sire: 'ハーツクライ', damSire: 'ヴィンディケーション', dam: 'ダストアンドダイヤモンズ' },
    pedigreeTree: {
      sire: { name: 'ハーツクライ', line: 'ss', sire: { name: 'サンデーサイレンス', line: 'ss' }, dam: { name: 'アイリッシュダンス' } },
      dam: { name: 'ダストアンドダイヤモンズ', line: 'br', sire: { name: 'ヴィンディケーション', line: 'br' }, dam: { name: 'マジェスティカリ' } },
    },
  },
  // ---- ダート適性の種牡馬 ----
  {
    surface: 'ダート',
    id: 'kurofune', name: 'クロフネ', nameEn: 'Kurofune', born: 1998, coat: 3, style: '先行',
    growthType: 'early',
    note: 'NHKマイルカップとジャパンカップダートを制したダートの名馬。種牡馬としても多くの砂の重賞馬を送り出した。',
    stats: { speed: 94, stamina: 86, kick: 86, start: 90, grit: 88 },
    line: 'dm', pedigree: { sire: 'フレンチデピュティ', damSire: 'フォーティナイナー', dam: 'ブルーアヴェニュー' },
    pedigreeTree: {
      sire: { name: 'フレンチデピュティ', line: 'dm', sire: { name: 'デピュティミニスター', line: 'dm' }, dam: { name: 'ミッテラン' } },
      dam: { name: 'ブルーアヴェニュー', line: 'brSeattle', sire: { name: 'クラシックゴーゴー', line: 'br' }, dam: { name: 'イライザブルー' } },
    },
  },
  {
    surface: 'ダート',
    id: 'gold-allure', name: 'ゴールドアリュール', nameEn: 'Gold Allure', born: 1999, coat: 0, style: '先行',
    growthType: 'late',
    note: '如月ステークスとジャパンカップダートを制したダート王者。産駒からも数々のダートGI馬が誕生した。',
    stats: { speed: 90, stamina: 90, kick: 84, start: 88, grit: 92 },
    line: 'ss', pedigree: { sire: 'サンデーサイレンス', damSire: 'フォーティナイナー', dam: 'グッバイハロー' },
    pedigreeTree: {
      sire: { name: 'サンデーサイレンス', line: 'ss', sire: { name: 'ヘイロー', line: 'ss' }, dam: { name: 'ウィッシングウェル' } },
      dam: { name: 'グッバイハロー', line: 'brSeattle', sire: { name: 'ヘイロー', line: 'br' }, dam: { name: 'ノーダブル' } },
    },
  },
  {
    surface: 'ダート',
    id: 'sinister-minister', name: 'シニスターミニスター', nameEn: 'Sinister Minister', born: 2003, coat: 0, style: '逃げ',
    growthType: 'late',
    note: '米国のダート重賞を制し、日本では種牡馬としてダート路線に多くの重賞馬を輩出した快速種牡馬。',
    stats: { speed: 92, stamina: 82, kick: 78, start: 95, grit: 84 },
    line: 'brSeattle', pedigree: { sire: 'オールドトリック', damSire: 'フォーティナイナー', dam: 'エクストラオーダー' },
    pedigreeTree: {
      sire: { name: 'オールドトリック', line: 'dm', sire: { name: 'デピュティミニスター', line: 'dm' }, dam: { name: 'ベアリーイベン' } },
      dam: { name: 'エクストラオーダー', line: 'mrp', sire: { name: 'ミスタープロスペクター', line: 'mrp' }, dam: { name: 'ウィンターサン' } },
    },
  },
  {
    surface: 'ダート',
    id: 'henny-hughes', name: 'ヘニーヒューズ', nameEn: 'Henny Hughes', born: 2003, coat: 0, style: '先行',
    growthType: 'early',
    note: '米国の快速スプリンター。種牡馬として日本でダートの短距離〜マイル路線を中心に活躍馬を送り出した。',
    stats: { speed: 95, stamina: 78, kick: 84, start: 93, grit: 85 },
    line: 'sc', pedigree: { sire: 'ヘネシー', damSire: 'ストームキャット', dam: 'メドウフライヤー' },
    pedigreeTree: {
      sire: { name: 'ヘネシー', line: 'sc', sire: { name: 'ストームキャット', line: 'sc' }, dam: { name: 'アイランドキティ' } },
      dam: { name: 'メドウフライヤー', sire: { name: 'メドウレイク' }, dam: { name: 'ショートリイ' } },
    },
  },
  {
    surface: 'ダート',
    id: 'vermilion', name: 'ヴァーミリアン', nameEn: 'Vermilion', born: 2002, coat: 1, style: '先行',
    growthType: 'lateLong',
    note: '錦秋ダートクラシック、東都大賞典、京浜記念などダートGIを多数制覇。息の長い活躍を見せたダートの名馬。',
    stats: { speed: 88, stamina: 93, kick: 86, start: 84, grit: 94 },
    line: 'mrp', pedigree: { sire: 'エルコンドルパサー', damSire: 'サンデーサイレンス', dam: 'スカーレットブーケ' },
    pedigreeTree: {
      sire: { name: 'エルコンドルパサー', line: 'mrp', sire: { name: 'キングマンボ', line: 'mrp' }, dam: { name: 'サドラーズギャル' } },
      dam: { name: 'スカーレットブーケ', line: 'ss', sire: { name: 'ノーザンテースト', line: 'ss' }, dam: { name: 'スカーレットイン' } },
    },
  },
  {
    surface: 'ダート',
    id: 'espoir-city', name: 'エスポワールシチー', nameEn: 'Espoir City', born: 2005, coat: 0, style: '先行',
    growthType: 'normal',
    note: 'ジャパンカップダートと如月ステークスを制した快速馬。2010年のアラビアンワールドカップでは3着に健闘した。',
    stats: { speed: 92, stamina: 88, kick: 80, start: 92, grit: 88 },
    line: 'ss', pedigree: { sire: 'ゴールドアリュール', damSire: 'サンデーサイレンス', dam: 'エミネントシチー' },
    pedigreeTree: {
      sire: { name: 'ゴールドアリュール', line: 'ss', sire: { name: 'サンデーサイレンス', line: 'ss' }, dam: { name: 'グッバイハロー' } },
      dam: { name: 'エミネントシチー', line: 'dm', sire: { name: 'ブライアンズタイム', line: 'roberto' }, dam: { name: 'エミネントガール' } },
    },
  },
  {
    surface: 'ダート',
    id: 'curlin', name: 'カーリン', nameEn: 'Curlin', born: 2004, coat: 0, style: '先行',
    growthType: 'normal',
    note: '2007年・2008年の米国年度代表馬。2008年のアラビアンワールドカップを制し、世界のダート路線を代表する存在となった。',
    stats: { speed: 94, stamina: 92, kick: 88, start: 88, grit: 94 },
    line: 'mrp', pedigree: { sire: 'スマートストライク', damSire: 'ストームキャット', dam: 'シャーリナウ' },
    pedigreeTree: {
      sire: { name: 'スマートストライク', line: 'mrp', sire: { name: 'ミスタープロスペクター', line: 'mrp' }, dam: { name: 'クラシックアンガー' } },
      dam: { name: 'シャーリナウ', line: 'sc', sire: { name: 'ストームキャット', line: 'sc' }, dam: { name: 'シャーリー' } },
    },
  },
  {
    surface: 'ダート',
    id: 'south-vigorous', name: 'サウスヴィグラス', nameEn: 'South Vigorous', born: 1996, coat: 1, style: '逃げ',
    growthType: 'early',
    note: 'ダート短距離路線で活躍した快速馬。種牡馬としても多くのダートスプリントホースを輩出した。',
    stats: { speed: 94, stamina: 76, kick: 82, start: 96, grit: 82 },
    line: 'mrp', pedigree: { sire: 'ロングワン', damSire: 'ノーザンダンサー', dam: 'イグアス' },
    pedigreeTree: {
      sire: { name: 'ロングワン', line: 'nd', sire: { name: 'ノーザンダンサー', line: 'nd' }, dam: { name: 'ルアージュ' } },
      dam: { name: 'イグアス', line: 'native', sire: { name: 'アトランティックフィヨルド', line: 'native' }, dam: { name: 'イグアス' } },
    },
  },
];

export const BREEDING_DAMS = [
  {
    surface: '芝',
    id: 'gentildonna', name: 'ジェンティルドンナ', nameEn: 'Gentildonna', born: 2009, coat: 1, style: '先行',
    growthType: 'earlyLong',
    note: '牝馬三冠を達成し、ジャパンカップ連覇と有馬記念制覇も果たした歴史的名牝。',
    stats: { speed: 90, stamina: 94, kick: 93, start: 80, grit: 96 },
    line: 'サンデーサイレンス系', pedigree: { sire: 'ディープインパクト', damSire: 'バートリニ', dam: 'ドナブリーニ' },
    pedigreeTree: {
      sire: { name: 'ディープインパクト', line: 'ss', sire: { name: 'サンデーサイレンス', line: 'ss' }, dam: { name: 'ウインドインハーヘア' } },
      dam: { name: 'ドナブリーニ', line: 'danzig', sire: { name: 'バートリニ', line: 'danzig' }, dam: { name: 'カルノーマズレディ' } },
    },
  },
  {
    surface: '芝',
    id: 'chrono-genesis', name: 'クロノジェネシス', nameEn: 'Chrono Genesis', born: 2016, coat: 3, style: '差し',
    growthType: 'late',
    note: '秋華賞を制し、有馬記念と宝塚記念連覇を達成。大舞台に強い末脚の持ち主。',
    stats: { speed: 90, stamina: 94, kick: 94, start: 78, grit: 92 },
    line: 'ブラッシンググルーム系', pedigree: { sire: 'バゴ', damSire: 'クロフネ', dam: 'クロノロジスト' },
    pedigreeTree: {
      sire: { name: 'バゴ', line: 'bg', sire: { name: 'ナシュワン', line: 'bg' }, dam: { name: 'ムーンライツボックス' } },
      dam: { name: 'クロノロジスト', line: 'dm', sire: { name: 'クロフネ', line: 'dm' }, dam: { name: 'インディスユニゾン' } },
    },
  },
  {
    surface: '芝',
    id: 'lys-gracieux', name: 'リスグラシュー', nameEn: 'Lys Gracieux', born: 2014, coat: 1, style: '差し',
    growthType: 'late',
    note: '優駿牝馬を制し、宝塚記念・コックスプレート・有馬記念を制覇した万能型。',
    stats: { speed: 90, stamina: 92, kick: 92, start: 82, grit: 90 },
    line: 'サンデーサイレンス系', pedigree: { sire: 'ハーツクライ', damSire: 'アメリカンポスト', dam: 'リリサイド' },
    pedigreeTree: {
      sire: { name: 'ハーツクライ', line: 'ss', sire: { name: 'サンデーサイレンス', line: 'ss' }, dam: { name: 'アイリッシュダンス' } },
      dam: { name: 'リリサイド', line: 'native', sire: { name: 'アメリカンポスト', line: 'native' }, dam: { name: 'ミラーズリリー' } },
    },
  },
  {
    surface: '芝',
    id: 'buena-vista', name: 'ブエナビスタ', nameEn: 'Buena Vista', born: 2006, coat: 2, style: '差し',
    growthType: 'normal',
    note: '牝馬三冠を達成し、天皇賞（秋）やジャパンカップも制した名牝。',
    stats: { speed: 90, stamina: 88, kick: 94, start: 80, grit: 90 },
    line: 'サンデーサイレンス系', pedigree: { sire: 'スペシャルウィーク', damSire: 'カーリアン', dam: 'ビワハイジ' },
    pedigreeTree: {
      sire: { name: 'スペシャルウィーク', line: 'ss', sire: { name: 'サンデーサイレンス', line: 'ss' }, dam: { name: 'キャンペンガール' } },
      dam: { name: 'ビワハイジ', line: 'nijinsky', sire: { name: 'カーリアン', line: 'nijinsky' }, dam: { name: 'アグサン' } },
    },
  },
  {
    surface: '芝',
    id: 'almond-eye', name: 'アーモンドアイ', nameEn: 'Almond Eye', born: 2015, coat: 1, style: '差し',
    growthType: 'earlyLong',
    note: '牝馬三冠とGI最多タイの9勝を達成。国内外で圧倒的な強さを見せた。',
    stats: { speed: 95, stamina: 88, kick: 96, start: 86, grit: 90 },
    line: 'ミスタープロスペクター系', pedigree: { sire: 'ロードカナロア', damSire: 'サンデーサイレンス', dam: 'フサイチパンドラ' },
    pedigreeTree: {
      sire: { name: 'ロードカナロア', line: 'mrp', sire: { name: 'キングカメハメハ', line: 'mrp' }, dam: { name: 'レディブラッサム' } },
      dam: { name: 'フサイチパンドラ', line: 'ss', sire: { name: 'サンデーサイレンス', line: 'ss' }, dam: { name: 'ロッタレース' } },
    },
  },
  {
    surface: '芝',
    id: 'sodashi', name: 'ソダシ', nameEn: 'Sodashi', born: 2018, coat: 5, style: '逃げ',
    growthType: 'early',
    note: '白毛のアイドルホース。阪神ジュベナイルフィリーズと桜花賞を制した快速牝馬。',
    stats: { speed: 92, stamina: 82, kick: 86, start: 92, grit: 88 },
    line: 'デピュティミニスター系', pedigree: { sire: 'クロフネ', damSire: 'キングカメハメハ', dam: 'ブチコ' },
    pedigreeTree: {
      sire: { name: 'クロフネ', line: 'dm', sire: { name: 'フレンチデピュティ', line: 'dm' }, dam: { name: 'ブルーアヴェニュー' } },
      dam: { name: 'ブチコ', line: 'mrp', sire: { name: 'キングカメハメハ', line: 'mrp' }, dam: { name: 'シラユキヒメ' } },
    },
  },
  {
    surface: '芝',
    id: 'stars-on-earth', name: 'スターズオンアース', nameEn: 'Stars on Earth', born: 2019, coat: 1, style: '差し',
    growthType: 'normal',
    note: '桜花賞と優駿牝馬を制した牝馬二冠馬。しぶとい末脚が武器。',
    stats: { speed: 88, stamina: 90, kick: 88, start: 80, grit: 90 },
    line: 'ミスタープロスペクター系', pedigree: { sire: 'ドゥラメンテ', damSire: 'スマートストライク', dam: 'サザンスターズ' },
    pedigreeTree: {
      sire: { name: 'ドゥラメンテ', line: 'mrp', sire: { name: 'キングカメハメハ', line: 'mrp' }, dam: { name: 'アドマイヤグルーヴ' } },
      dam: { name: 'サザンスターズ', line: 'mrp', sire: { name: 'スマートストライク', line: 'mrp' }, dam: { name: 'スタセリタ' } },
    },
  },
  {
    surface: '芝',
    id: 'harp-star', name: 'ハープスター', nameEn: 'Harp Star', born: 2011, coat: 2, style: '追込',
    growthType: 'early',
    note: '桜花賞馬。札幌2歳ステークスでは圧巻の末脚を見せ、エトワール大賞にも挑戦した。',
    stats: { speed: 88, stamina: 86, kick: 96, start: 78, grit: 84 },
    line: 'サンデーサイレンス系', pedigree: { sire: 'ディープインパクト', damSire: 'ファルブラヴ', dam: 'ヒストリックスター' },
    pedigreeTree: {
      sire: { name: 'ディープインパクト', line: 'ss', sire: { name: 'サンデーサイレンス', line: 'ss' }, dam: { name: 'ウインドインハーヘア' } },
      dam: { name: 'ヒストリックスター', line: 'fk', sire: { name: 'ファルブラヴ', line: 'fk' }, dam: { name: 'ベガ' } },
    },
  },
  // ---- ダート適性の繁殖牝馬 ----
  {
    surface: 'ダート',
    id: 'marche-lorraine', name: 'マルシュロレーヌ', nameEn: 'Marche Lorraine', born: 2016, coat: 1, style: '差し',
    growthType: 'late',
    note: '2021年のワールドダートディスタフを制し、日本の牝馬としてダートの世界制覇を果たした。',
    stats: { speed: 88, stamina: 92, kick: 90, start: 82, grit: 94 },
    line: 'ss', pedigree: { sire: 'オルフェーヴル', damSire: 'ストームキャット', dam: 'ヴィートマルシェ' },
    pedigreeTree: {
      sire: { name: 'オルフェーヴル', line: 'ss', sire: { name: 'ステイゴールド', line: 'ss' }, dam: { name: 'オリエンタルアート' } },
      dam: { name: 'ヴィートマルシェ', line: 'dm', sire: { name: 'フレンチデピュティ', line: 'dm' }, dam: { name: 'キョウエイマーチ' } },
    },
  },
  {
    surface: 'ダート',
    id: 'la-verita', name: 'ラヴェリータ', nameEn: 'La Verita', born: 2005, coat: 1, style: '先行',
    growthType: 'normal',
    note: '錦秋ダートレディスクラシックやエンプレス杯を制したダート牝馬。パワフルな先行力で砂の重賞を席巻した。',
    stats: { speed: 88, stamina: 88, kick: 84, start: 88, grit: 90 },
    line: 'mrp', pedigree: { sire: 'フジキセキ', damSire: 'サンデーサイレンス', dam: 'トキオリアリティ' },
    pedigreeTree: {
      sire: { name: 'フジキセキ', line: 'ss', sire: { name: 'サンデーサイレンス', line: 'ss' }, dam: { name: 'ミルレーサー' } },
      dam: { name: 'トキオリアリティ', line: 'mrp', sire: { name: 'ミスタープロスペクター', line: 'mrp' }, dam: { name: 'トキオリアリティ' } },
    },
  },
  {
    surface: 'ダート',
    id: 'medea', name: 'メーデイア', nameEn: 'Medea', born: 2008, coat: 1, style: '先行',
    growthType: 'late',
    note: '錦秋ダートレディスクラシックとTCK女王盃を制したダート牝馬。粘り強い走りで知られる。',
    stats: { speed: 86, stamina: 90, kick: 84, start: 84, grit: 92 },
    line: 'dm', pedigree: { sire: 'ステイゴールド', damSire: 'サンデーサイレンス', dam: 'タムロウ' },
    pedigreeTree: {
      sire: { name: 'ステイゴールド', line: 'ss', sire: { name: 'サンデーサイレンス', line: 'ss' }, dam: { name: 'ゴールデンサッシュ' } },
      dam: { name: 'タムロウ', line: 'dm', sire: { name: 'デピュティミニスター', line: 'dm' }, dam: { name: 'タムロウボ' } },
    },
  },
  {
    surface: 'ダート',
    id: 'gold-tiara', name: 'ゴールドティアラ', nameEn: 'Gold Tiara', born: 1996, coat: 0, style: '先行',
    growthType: 'normal',
    note: '錦秋ダートスプリントを制した快速牝馬。ダート短距離路線で存在感を示した。',
    stats: { speed: 92, stamina: 78, kick: 84, start: 92, grit: 84 },
    line: 'mrp', pedigree: { sire: 'ブライアンズタイム', damSire: 'サンデーサイレンス', dam: 'ゴールドティアラ' },
    pedigreeTree: {
      sire: { name: 'ブライアンズタイム', line: 'roberto', sire: { name: 'ロベルト', line: 'roberto' }, dam: { name: 'ケリーズデイ' } },
      dam: { name: 'ゴールドティアラ', line: 'mrp', sire: { name: 'シーキングザゴールド', line: 'mrp' }, dam: { name: 'ゴールドティアラ' } },
    },
  },
  {
    surface: 'ダート',
    id: 'zenyatta', name: 'ゼニヤッタ', nameEn: 'Zenyatta', born: 2004, coat: 1, style: '追込',
    growthType: 'lateLong',
    note: '2010年のワールドダートクラシックを制し、無敗の19連勝を達成した米国の伝説的牝馬。',
    stats: { speed: 92, stamina: 94, kick: 96, start: 78, grit: 96 },
    line: 'mrp', pedigree: { sire: 'ストリートクライ', damSire: 'ストームキャット', dam: 'ヴェルティゴア' },
    pedigreeTree: {
      sire: { name: 'ストリートクライ', line: 'brSeattle', sire: { name: 'シアトルスルー', line: 'brSeattle' }, dam: { name: 'アーバンシアター' } },
      dam: { name: 'ヴェルティゴア', line: 'sc', sire: { name: 'ストームキャット', line: 'sc' }, dam: { name: 'ヴェルティゴ' } },
    },
  },
  {
    surface: 'ダート',
    id: 'rachel-alexandra', name: 'レイチェルアレクサンドラ', nameEn: 'Rachel Alexandra', born: 2006, coat: 1, style: '先行',
    growthType: 'early',
    note: '2009年の米国年度代表馬。チェサピークステークスなどで牡馬を破り、ダート牝馬の歴史に名を刻んだ。',
    stats: { speed: 94, stamina: 90, kick: 88, start: 90, grit: 94 },
    line: 'mrp', pedigree: { sire: 'メダグリアドーロ', damSire: 'ストームキャット', dam: 'ロッキンリビー' },
    pedigreeTree: {
      sire: { name: 'メダグリアドーロ', line: 'mrp', sire: { name: 'エルプラド', line: 'mrp' }, dam: { name: 'ミシェル' } },
      dam: { name: 'ロッキンリビー', line: 'sc', sire: { name: 'ストームキャット', line: 'sc' }, dam: { name: 'リビー' } },
    },
  },
  {
    surface: 'ダート',
    id: 'royal-delta', name: 'ロイヤルデルタ', nameEn: 'Royal Delta', born: 2008, coat: 1, style: '先行',
    growthType: 'normal',
    note: 'ワールドダートレディスクラシックを2度制覇した米国の名牝。ダート中距離で圧倒的な強さを見せた。',
    stats: { speed: 90, stamina: 92, kick: 88, start: 86, grit: 92 },
    line: 'mrp', pedigree: { sire: 'エンパイアメーカー', damSire: 'ストームキャット', dam: 'デルタプリンセス' },
    pedigreeTree: {
      sire: { name: 'エンパイアメーカー', line: 'mrp', sire: { name: 'アンブライドルズソング', line: 'mrp' }, dam: { name: 'トゥーソード' } },
      dam: { name: 'デルタプリンセス', line: 'sc', sire: { name: 'ストームキャット', line: 'sc' }, dam: { name: 'デルタプリンセス' } },
    },
  },
  {
    surface: 'ダート',
    id: 'beholder', name: 'ビホルダー', nameEn: 'Beholder', born: 2010, coat: 1, style: '先行',
    growthType: 'earlyLong',
    note: 'ワールドダートディスタフを3度制覇。2015年にはパシフィッククラシックで牡馬相手に勝利した名牝。',
    stats: { speed: 93, stamina: 90, kick: 90, start: 90, grit: 95 },
    line: 'sc', pedigree: { sire: 'ヘニーヒューズ', damSire: 'ストームキャット', dam: 'レスビホルダ' },
    pedigreeTree: {
      sire: { name: 'ヘニーヒューズ', line: 'sc', sire: { name: 'ヘネシー', line: 'sc' }, dam: { name: 'メドウフライヤー' } },
      dam: { name: 'レスビホルダ', line: 'sc', sire: { name: 'ストームキャット', line: 'sc' }, dam: { name: 'レスビホルダ' } },
    },
  },
];

export const PLAYER_SILKS = [
  { id: 'sky', name: '蒼穹の青', body: '#2f7fd1', sleeve: '#f6f1e4', cap: '#e7b84b', pattern: 'sash' },
  { id: 'crimson', name: '紅蓮', body: '#c8342c', sleeve: '#1c1c1c', cap: '#e7b84b', pattern: 'stripes' },
  { id: 'emerald', name: '常磐', body: '#1f6b4a', sleeve: '#e7b84b', cap: '#f6f1e4', pattern: 'hoops' },
  { id: 'ivory', name: '白銀', body: '#f2efe6', sleeve: '#1f3b63', cap: '#1f3b63', pattern: 'diamonds' },
];

export const DEFAULT_HORSE = {
  name: 'ソウキュウノツバサ',
  style: '先行',
  silkId: 'sky',
  coat: 0,
  stats: { speed: 50, stamina: 48, kick: 52, start: 46, grit: 48 },
};

export const STAT_META = [
  { key: 'speed', label: 'スピード', short: '速', desc: '直線での最高速度。全距離で重要。' },
  { key: 'stamina', label: 'スタミナ', short: '持', desc: '長い距離での粘り。2400mでは特に重要。' },
  { key: 'kick', label: '切れ味', short: '切', desc: '終盤の加速力。差し・追込の武器。' },
  { key: 'start', label: 'スタート', short: '発', desc: 'ゲートの出脚。先行争いを制する鍵。' },
  { key: 'grit', label: '根性', short: '根', desc: '叩き合いでの踏ん張り。接戦で差がつく。' },
];

export const TRAININGS = [
  {
    surface: '芝',
    id: 'hill', name: '坂路ダッシュ', en: 'HILL SPRINT', icon: 'hill',
    main: 'speed', sub: 'grit', energy: 14, condition: 1,
    desc: '急坂を一気に駆け上がり、スピードと心肺を叩き込む。',
    tip: 'スピードを伸ばしたいならまずここ。根性も少し伸びる。',
    gains: { speed: [2, 3], grit: [1, 2] },
  },
  {
    surface: '芝',
    id: 'canter', name: '長距離キャンター', en: 'LONG CANTER', icon: 'canter',
    main: 'stamina', sub: 'speed', energy: 13, condition: 1,
    desc: 'コースをじっくり乗り込み、スタミナの土台を作る。',
    tip: '2400mのG1を見据えるなら、スタミナは多めに。',
    gains: { stamina: [2, 3], speed: [1, 2] },
  },
  {
    surface: '芝',
    id: 'workout', name: '併せ馬', en: 'PAIR WORKOUT', icon: 'workout',
    main: 'speed', sub: 'stamina', energy: 18, condition: 5,
    desc: '僚馬と併走して追い比べ。スピードとパワー（スタミナ）、気合、終いの切れ味を鍛える。',
    tip: 'スピード・パワー・気合・切れ味を同時に強化。実戦感覚を掴む主力メニュー。',
    gains: { speed: [2, 3], stamina: [1, 2], kick: [2, 3], grit: [1, 2] },
  },
  {
    surface: '芝',
    id: 'gate', name: 'ゲート練習', en: 'GATE PRACTICE', icon: 'gate',
    main: 'start', sub: 'grit', energy: 10, condition: 1,
    desc: '発馬の反応を繰り返し確認。スタートの不安を消す。',
    tip: '消費体力が軽い。逃げ・先行なら優先したい。',
    gains: { start: [2, 3], grit: [1, 2] },
  },
  {
    surface: '芝',
    id: 'pool', name: 'プール調教', en: 'POOL SESSION', icon: 'pool',
    main: 'stamina', sub: null, energy: 5, condition: 4,
    desc: '水中ウォーキングで疲労を抜きながら脚を鍛える。',
    tip: '体力を大きく使わず、コンディションを整えたい時に。',
    gains: { stamina: [1, 2] },
  },
  {
    surface: '芝',
    id: 'rest', name: '休養', en: 'REST DAY', icon: 'rest',
    main: null, sub: null, energy: 0, condition: 12, recovery: 45,
    desc: '厩舎でゆっくり休ませ、体力と気合を回復する。',
    tip: '体力が減ったら無理せず休養。万全の状態でレースへ。',
    gains: {},
  },
];

export const INTENSITIES = [
  { id: 'light', label: '軽め', gain: 0.72, energy: 0.65, condition: 2, desc: '疲労を抑えて調整' },
  { id: 'normal', label: '標準', gain: 1.0, energy: 1.0, condition: 0, desc: 'バランス重視' },
  { id: 'hard', label: '追い切り', gain: 1.42, energy: 1.38, condition: -5, desc: '成功で大幅成長／失敗リスクあり', risk: true, successRate: 0.7, successBonus: 1.3, failFactor: 0.55 },
];

const SILKS = {
  whiteNavy: { body: '#f4f1e8', sleeve: '#17325c', cap: '#17325c', pattern: 'stripes' },
  cobalt: { body: '#1f5fbf', sleeve: '#f4f1e8', cap: '#f4f1e8', pattern: 'hoops' },
  sunrise: { body: '#c8342c', sleeve: '#e7b84b', cap: '#c8342c', pattern: 'sash' },
  sakura: { body: '#e88aa8', sleeve: '#fbf7ef', cap: '#e88aa8', pattern: 'diamonds' },
  clover: { body: '#2c7a4b', sleeve: '#f0d24a', cap: '#f0d24a', pattern: 'check' },
  midnight: { body: '#2a2440', sleeve: '#8b5fc7', cap: '#8b5fc7', pattern: 'stripes' },
  dawn: { body: '#e8782e', sleeve: '#fbf7ef', cap: '#e8782e', pattern: 'hoops' },
  tempest: { body: '#167d86', sleeve: '#cfd8dc', cap: '#cfd8dc', pattern: 'sash' },
  lemon: { body: '#f0c93c', sleeve: '#1c1c1c', cap: '#1c1c1c', pattern: 'hoops' },
  skyGold: { body: '#4b9bd8', sleeve: '#e7b84b', cap: '#4b9bd8', pattern: 'sash' },
  scarlet: { body: '#d3312b', sleeve: '#fbf7ef', cap: '#fbf7ef', pattern: 'stripes' },
  nocturne: { body: '#5b3b8c', sleeve: '#c9c9d4', cap: '#5b3b8c', pattern: 'diamonds' },
  citrus: { body: '#f08a2e', sleeve: '#5aa65a', cap: '#5aa65a', pattern: 'check' },
  feather: { body: '#fbfaf5', sleeve: '#3f7fc4', cap: '#3f7fc4', pattern: 'hoops' },
  grandBlue: { body: '#1e3f9c', sleeve: '#fbfaf5', cap: '#fbfaf5', pattern: 'sash' },
  morning: { body: '#3d9a5b', sleeve: '#f29bb5', cap: '#f29bb5', pattern: 'stripes' },
  imperial: { body: '#14503a', sleeve: '#d9b45a', cap: '#d9b45a', pattern: 'sash' },
  wind: { body: '#7cc4e8', sleeve: '#fbfaf5', cap: '#fbfaf5', pattern: 'hoops' },
  blaze: { body: '#c92a2a', sleeve: '#1c1c1c', cap: '#1c1c1c', pattern: 'check' },
  mystic: { body: '#b7a6d9', sleeve: '#2a2440', cap: '#2a2440', pattern: 'diamonds' },
  orient: { body: '#fbfaf5', sleeve: '#c92a2a', cap: '#c92a2a', pattern: 'sash' },
  deepGrace: { body: '#1b2a5c', sleeve: '#d9b45a', cap: '#d9b45a', pattern: 'hoops' },
  silverArrow: { body: '#c9ced4', sleeve: '#1c1c1c', cap: '#1c1c1c', pattern: 'stripes' },
  floral: { body: '#e98aa8', sleeve: '#3d9a5b', cap: '#3d9a5b', pattern: 'check' },
  goldBlack: { body: '#d9a441', sleeve: '#1c1c1c', cap: '#1c1c1c', pattern: 'sash' },
  silkSky: { body: '#fbfaf5', sleeve: '#6b4fa3', cap: '#6b4fa3', pattern: 'diamonds' },
  royalStorm: { body: '#4a2a8a', sleeve: '#d9b45a', cap: '#d9b45a', pattern: 'stripes' },
  eternal: { body: '#167d86', sleeve: '#fbfaf5', cap: '#fbfaf5', pattern: 'hoops' },
  brilliant: { body: '#e8782e', sleeve: '#1b2a5c', cap: '#1b2a5c', pattern: 'sash' },
  noble: { body: '#7a1f2b', sleeve: '#d9b45a', cap: '#d9b45a', pattern: 'check' },
  iron: { body: '#22201f', sleeve: '#c8342c', cap: '#c8342c', pattern: 'hoops' },
  snow: { body: '#fbfaf5', sleeve: '#9cc7e8', cap: '#9cc7e8', pattern: 'diamonds' },
  crimsonGold: { body: '#b3202a', sleeve: '#d9b45a', cap: '#d9b45a', pattern: 'sash' },
  astral: { body: '#14224f', sleeve: '#c9ced4', cap: '#c9ced4', pattern: 'diamonds' },
  vanguard: { body: '#0f6b4a', sleeve: '#fbfaf5', cap: '#fbfaf5', pattern: 'stripes' },
  lunatic: { body: '#5b3b8c', sleeve: '#e88aa8', cap: '#e88aa8', pattern: 'hoops' },
  celestial: { body: '#6fb7e8', sleeve: '#fbfaf5', cap: '#fbfaf5', pattern: 'sash' },
  blackHorizon: { body: '#1c1c1c', sleeve: '#d9a441', cap: '#d9a441', pattern: 'hoops' },
  crimsonFlare: { body: '#d3312b', sleeve: '#f08a2e', cap: '#f08a2e', pattern: 'check' },
  whiteEternity: { body: '#fbfaf5', sleeve: '#3d9a5b', cap: '#3d9a5b', pattern: 'stripes' },
};

const r = (num, name, jockey, style, stats, form, comment, silkKey, coat, profile) => ({
  num, name, jockey, style,
  stats: { speed: stats[0], stamina: stats[1], kick: stats[2], start: stats[3], grit: stats[4] },
  form, comment, silks: SILKS[silkKey], coat, profile,
});

export const RACES = [
  {
    id: 'debut', week: 3, no: '1R', age: 2, surface: '芝', name: '新馬戦', nameEn: 'DEBUT STAKES', grade: '新馬', gradeKey: 'maiden',
    distance: 1600, postTime: '10:10', weather: '晴', going: '良', course: '芝・右', theme: 'morning',
    purse: 7000000, tagline: 'デビューの舞台。まずは初勝利を掴め。',
    description: 'キャリアの第一歩。同世代のライバルたちと、芝1600mで初勝利を争う。',
    rivals: [
      r(1, 'ホープフルソング', '佐伯 蓮', '先行', [56, 52, 54, 50, 52], [2, 1, 3], '素直な先行タイプ。好位から抜け出す。', 'whiteNavy', 0, '牡2 55.0kg'),
      r(2, 'ミライノカケハシ', '水野 陽菜', '差し', [52, 54, 58, 46, 50], [3, 2, 1], '終いの伸びが光る。展開が向けば一発。', 'cobalt', 1, '牝2 53.0kg'),
      r(3, 'アオゾラブリーズ', '鷹野 蒼', '逃げ', [58, 48, 50, 58, 50], [1, 4, 2], 'スピード自慢の逃げ馬。ハナを切ればしぶとい。', 'skyGold', 2, '牡2 55.0kg'),
      r(4, 'コットンキャンディ', '森下 凛', '先行', [53, 50, 52, 52, 54], [4, 2, 3], '小柄だが気性の強さが武器。', 'sakura', 3, '牝2 53.0kg'),
      r(5, 'レインボーノート', '白石 葵', '追込', [50, 54, 56, 44, 48], [5, 3, 2], '後方一気の追込馬。展開次第で怖い。', 'nocturne', 4, '牡2 55.0kg'),
      r(6, 'グラスホッパー', '大和 颯', '先行', [54, 52, 50, 54, 52], [2, 3, 4], 'ゲートが速く、前々で運べる。', 'clover', 5, '牡2 55.0kg'),
      r(7, 'ステラポラリス', '黒木 隼', '差し', [55, 50, 56, 48, 50], [3, 1, 2], '素質は世代屈指。初戦から注目。', 'sunrise', 0, '牡2 55.0kg'),
    ],
  },
  {
    id: 'wakaba', week: 6, no: '2R', age: 2, surface: '芝', name: '若葉賞', nameEn: 'WAKABA SHO', grade: '1勝クラス', gradeKey: 'one',
    distance: 1800, postTime: '11:20', weather: '晴', going: '良', course: '芝・右', theme: 'day',
    purse: 11000000, tagline: '一勝の壁を越え、次のステージへ。',
    description: '芝1800mの1勝クラス。スピードとスタミナのバランスが問われる一戦。',
    rivals: [
      r(1, 'スプリングベル', '佐伯 蓮', '先行', [66, 62, 64, 60, 62], [1, 2, 3], '安定感抜群の先行馬。崩れにくい。', 'lemon', 1, '牡2 55.0kg'),
      r(2, 'カゼマチグサ', '水野 陽菜', '差し', [62, 64, 68, 56, 60], [2, 1, 4], '直線で鋭く脚を伸ばす。', 'morning', 2, '牝2 53.0kg'),
      r(3, 'サンセットクルーズ', '鷹野 蒼', '逃げ', [68, 58, 60, 68, 58], [1, 3, 2], '快速を飛ばす逃げ馬。マイペースなら残る。', 'dawn', 3, '牡2 55.0kg'),
      r(4, 'ミッドナイトブルー', '森下 凛', '追込', [60, 64, 66, 54, 58], [3, 2, 1], '末脚勝負に徹する。ハイペース歓迎。', 'midnight', 4, '牡2 55.0kg'),
      r(5, 'オレンジペコ', '白石 葵', '先行', [64, 62, 62, 62, 64], [2, 2, 3], 'しぶとい先行力が持ち味。', 'citrus', 5, '牝2 53.0kg'),
      r(6, 'シルバーリーフ', '大和 颯', '差し', [63, 60, 66, 58, 62], [4, 1, 2], '展開ひとつで一気に浮上する。', 'silverArrow', 0, '牡2 55.0kg'),
      r(7, 'トゥインクルアイ', '黒木 隼', '先行', [65, 60, 62, 64, 60], [1, 4, 3], '好位から抜け出す器用さが光る。', 'grandBlue', 1, '牝2 53.0kg'),
    ],
  },
  {
    // 朝日杯FS枠
    id: 'seisou-juvenile', week: 8, no: '3R', age: 2, surface: '芝', name: '星霜ジュベナイルステークス', nameEn: 'SEISOU JUVENILE STAKES', grade: 'GI', gradeKey: 'g1', firstPrize: 80000000,
    distance: 1600, postTime: '15:40', weather: '晴', going: '良', course: '芝・右', theme: 'golden',
    purse: 80000000, tagline: '冬のマイルで2歳王者を決める一戦。',
    description: '12月の芝1600m・右回り。スピードと先行力を武器に、世代の頂上を争う2歳GI。',
    condition: '2歳・GI', tags: ['2歳', 'マイル'],
    rivals: [
      r(1, 'フレッシュスター', '佐伯 蓮', '先行', [74, 66, 70, 70, 68], [1, 2, 1], '世代の中心。素直な先行策で押し切る。', 'skyGold', 0, '牡2 55.0kg'),
      r(2, 'ミルキーウェイ', '水野 陽菜', '差し', [72, 68, 76, 62, 68], [2, 1, 3], '終いの伸びが光る。直線で一気に抜け出す。', 'snow', 1, '牝2 53.0kg'),
      r(3, 'ブレイブハート', '鷹野 蒼', '逃げ', [76, 62, 66, 76, 66], [1, 3, 2], '快速を飛ばす逃げ馬。ハナを切ればしぶとい。', 'blaze', 2, '牡2 55.0kg'),
      r(4, 'ステラドリーム', '森下 凛', '追込', [70, 70, 78, 58, 68], [3, 1, 2], '後方一気の末脚。展開が向けば一発。', 'nocturne', 3, '牝2 53.0kg'),
      r(5, 'ゴールドラッシュ', '白石 葵', '先行', [74, 68, 72, 70, 72], [2, 1, 2], '総合力の高い先行馬。死角が少ない。', 'goldBlack', 4, '牡2 55.0kg'),
      r(6, 'スカイリボン', '大和 颯', '差し', [72, 68, 74, 64, 68], [1, 2, 3], 'しなやかな脚捌き。直線で弾ける。', 'floral', 5, '牝2 53.0kg'),
      r(7, 'ノーブルスピリット', '黒木 隼', '先行', [74, 66, 70, 72, 70], [2, 2, 1], '気迫の先行力。譲らない競馬を見せる。', 'royalStorm', 0, '牡2 55.0kg'),
    ],
  },
  {
    id: 'seiran', week: 9, no: '3R', age: 3, surface: '芝', name: '青嵐ステークス', nameEn: 'SEIRAN STAKES', grade: '2勝クラス', gradeKey: 'two',
    distance: 2000, postTime: '13:40', weather: '晴', going: '良', course: '芝・右', theme: 'afternoon',
    purse: 22000000, tagline: '重賞への登竜門。ここで力試し。',
    description: '芝2000mの2勝クラス。クラスが上がり、スピードと持続力の両方が必要になる。',
    rivals: [
      r(1, 'インペリアルロード', '藤原 翔', '先行', [76, 74, 74, 70, 72], [1, 2, 1], '素質馬。王道の先行策で押し切る。', 'imperial', 2, '牡3 57.0kg'),
      r(2, 'カゼノシラベ', '水野 陽菜', '差し', [72, 74, 78, 64, 70], [2, 1, 3], 'しなやかな脚捌き。直線で弾ける。', 'wind', 3, '牝3 55.0kg'),
      r(3, 'ブレイズランサー', '佐伯 蓮', '逃げ', [78, 68, 70, 78, 68], [1, 3, 2], 'ハイラップで飛ばす逃げ馬。', 'blaze', 4, '牡3 57.0kg'),
      r(4, 'ミスティックムーン', '森下 凛', '追込', [70, 76, 80, 62, 70], [3, 1, 2], '後方から一気に差し切る末脚自慢。', 'mystic', 5, '牡3 57.0kg'),
      r(5, 'オリエントスター', '鷹野 蒼', '先行', [74, 72, 72, 72, 74], [2, 3, 1], '安定した先行力。展開を問わない。', 'orient', 0, '牡3 57.0kg'),
      r(6, 'ディープグレイス', '白石 葵', '差し', [72, 74, 76, 66, 72], [1, 2, 4], '長くいい脚を使う差し馬。', 'deepGrace', 1, '牡3 57.0kg'),
      r(7, 'シルバーアロー', '大和 颯', '先行', [74, 72, 70, 74, 70], [3, 2, 1], 'ゲート巧者。好位から粘り込む。', 'silverArrow', 2, '牡3 57.0kg'),
    ],
  },
  {
    // 青葉賞枠
    id: 'sokyu-kinen', week: 12, no: '4R', age: 3, surface: '芝', name: '蒼穹記念', nameEn: 'SOKYU KINEN', grade: 'GII', gradeKey: 'g2', firstPrize: 54000000,
    distance: 2400, postTime: '14:50', weather: '晴', going: '良', course: '芝・左', theme: 'golden',
    purse: 54000000, tagline: '春の2400mでクラシック本番へ弾みをつける一戦。',
    description: '4月の芝2400m・左回り。長い直線でスタミナと持続力を確かめる、3歳GIIの登竜門。',
    condition: '3歳・GII', tags: ['3歳', '中距離'],
    rivals: [
      r(1, 'ゴールドインパクト', '藤原 翔', '先行', [84, 82, 82, 78, 80], [1, 2, 1], '重賞級の先行馬。長くいい脚を使う。', 'goldBlack', 0, '牡3 57.0kg'),
      r(2, 'シルクオブスカイ', '水野 陽菜', '差し', [80, 84, 88, 68, 78], [2, 1, 3], '華麗な末脚。直線で一気に抜け出す。', 'silkSky', 1, '牝3 55.0kg'),
      r(3, 'ロイヤルストーム', '佐伯 蓮', '逃げ', [86, 76, 74, 86, 74], [1, 3, 2], '快速逃げ。自分のペースに持ち込めば強い。', 'royalStorm', 2, '牡3 57.0kg'),
      r(4, 'エターナルソング', '森下 凛', '追込', [78, 86, 90, 64, 78], [3, 1, 2], '豪快な追込脚。展開がハマれば一発。', 'eternal', 3, '牡3 57.0kg'),
      r(5, 'ブリリアントパス', '鷹野 蒼', '先行', [82, 82, 80, 78, 80], [2, 1, 2], '器用な立ち回り。好位から抜け出す。', 'brilliant', 4, '牡3 57.0kg'),
      r(6, 'ノーブルクレスト', '白石 葵', '差し', [80, 84, 84, 68, 80], [1, 2, 3], '堅実な差し馬。崩れることが少ない。', 'noble', 5, '牡3 57.0kg'),
      r(7, 'アイアンハート', '大和 颯', '先行', [82, 80, 78, 82, 84], [2, 3, 1], '勝負根性が武器。接戦に強い。', 'iron', 0, '牡3 57.0kg'),
    ],
  },
  {
    // NHKマイルC枠
    id: 'grand-prix', week: 16, no: '5R', age: 3, surface: '芝', name: '蒼穹グランプリ', nameEn: 'SOKYU GRAND PRIX', grade: 'GI', gradeKey: 'g1', firstPrize: 130000000,
    distance: 1600, postTime: '15:40', weather: '晴', going: '良', course: '芝・左', theme: 'final',
    purse: 130000000, tagline: '春のマイル王者を決める3歳GI。',
    description: '5月の芝1600m・左回り。スピードと立ち回り、直線の切れ味を競う3歳マイルGI。',
    condition: '3歳・GI', tags: ['3歳', 'マイル'],
    rivals: [
      r(1, 'テンペストノヴァ', '藤原 翔', '先行', [92, 90, 90, 86, 90], [1, 1, 2], '世代の主役。王道の先行策で頂点を狙う。', 'crimsonGold', 1, '牡3 57.0kg'),
      r(2, 'アストラルクラウン', '水野 陽菜', '差し', [90, 92, 94, 74, 86], [2, 1, 1], '鋭い末脚を持つ素質馬。GIの舞台が似合う。', 'astral', 2, '牡3 57.0kg'),
      r(3, 'ヴァンガードエッジ', '佐伯 蓮', '逃げ', [94, 86, 82, 94, 84], [1, 2, 3], '圧巻のスピード。逃げ切れば史上に残る。', 'vanguard', 3, '牡3 57.0kg'),
      r(4, 'ルナティックエコー', '森下 凛', '追込', [86, 92, 96, 66, 86], [3, 1, 2], '豪脚の追込馬。前が崩れれば一気に。', 'lunatic', 4, '牡3 57.0kg'),
      r(5, 'セレスティアル', '鷹野 蒼', '先行', [90, 90, 88, 86, 88], [2, 1, 2], '総合力の高い先行馬。死角が少ない。', 'celestial', 5, '牡3 57.0kg'),
      r(6, 'ブラックホライズン', '白石 葵', '差し', [88, 90, 92, 74, 88], [1, 3, 1], '勝負強さが光る差し馬。GIでこそ本領。', 'blackHorizon', 0, '牡3 57.0kg'),
      r(7, 'クリムゾンフレア', '大和 颯', '先行', [90, 88, 86, 88, 86], [2, 2, 1], '気迫の先行力。譲らない競馬を見せる。', 'crimsonFlare', 1, '牡3 57.0kg'),
    ],
  },
  {
    id: 'arc', week: 18, no: '6R', age: 3, surface: '芝', name: 'エトワール大賞', nameEn: 'ETOILE GRAND PRIX', grade: '海外GI', gradeKey: 'arc',
    distance: 2400, postTime: '17:00', weather: '晴', going: '良', course: '芝・右', theme: 'paris',
    purse: 700000000, tagline: '欧州の頂点。世界最強を決める一戦。', invitationOnly: true, interactive: true,
    description: '対象の芝GIを制した者だけが挑める、世界最高峰の2400m。',
    rivals: [
      r(1, 'モンパルナスキング', 'L. デュポン', '先行', [94, 92, 92, 88, 90], [1, 2, 1], '欧州王者。王道の先行策で押し切る。', 'goldBlack', 0, '牡4 58.0kg'),
      r(2, 'エトワールドパリ', 'C. ルフェーブル', '差し', [92, 94, 96, 76, 88], [2, 1, 1], 'パリの星。華麗な末脚で一気に抜け出す。', 'astral', 1, '牝4 56.5kg'),
      r(3, 'ロンシャンロード', 'M. ベルナール', '逃げ', [96, 88, 84, 96, 86], [1, 1, 3], '快速逃げ。欧州の芝を切り裂く。', 'vanguard', 2, '牡4 58.0kg'),
      r(4, 'セーヌノカゼ', 'A. モレル', '追込', [88, 94, 98, 68, 88], [3, 1, 2], 'セーヌの風。豪快な追込脚が武器。', 'lunatic', 3, '牡4 58.0kg'),
      r(5, 'グランドエカル', 'P. デュラン', '先行', [92, 92, 90, 88, 90], [2, 1, 2], '総合力の高い先行馬。死角が少ない。', 'celestial', 4, '牡4 58.0kg'),
      r(6, 'ノートルダム', 'S. ローラン', '差し', [90, 92, 94, 76, 90], [1, 3, 1], '勝負強さが光る差し馬。欧州遠征の経験豊富。', 'blackHorizon', 5, '牡4 58.0kg'),
      r(7, 'ヴェルサイユ', 'J. ミッシェル', '先行', [92, 90, 88, 90, 88], [2, 2, 1], '気迫の先行力。譲らない競馬を見せる。', 'crimsonFlare', 0, '牡4 58.0kg'),
    ],
  },
];

// Alternative races for months where the player can choose which race to enter.
// These are optional: the feature race of the week is always listed first above.
RACES.push(
  {
    id: 'debut-sprint', week: 3, no: '1R', age: 2, surface: '芝', optional: true, name: '新馬戦（芝1200m）', nameEn: 'DEBUT STAKES 1200', grade: '新馬', gradeKey: 'maiden',
    distance: 1200, postTime: '09:50', weather: '晴', going: '良', course: '芝・右', theme: 'morning',
    purse: 7000000, tagline: 'スピード勝負の短距離デビュー戦。',
    description: '芝1200mの新馬戦。スピードとスタートが問われるスプリント戦。',
    rivals: [
      r(1, 'ヒカリノスプリント', '佐伯 蓮', '先行', [58, 46, 52, 58, 50], [2, 1, 3], '快速タイプ。短距離でこそ本領を発揮する。', 'lemon', 0, '牡2 55.0kg'),
      r(2, 'サクラフブキ', '水野 陽菜', '逃げ', [60, 44, 48, 60, 50], [1, 3, 2], 'ゲートを決めてそのまま逃げ切る。', 'sakura', 3, '牝2 53.0kg'),
      r(3, 'アオバノキセキ', '鷹野 蒼', '差し', [54, 48, 56, 50, 50], [3, 1, 2], '直線でじわじわと脚を伸ばす。', 'skyGold', 4, '牡2 55.0kg'),
      r(4, 'ミナモノート', '森下 凛', '先行', [56, 46, 52, 56, 52], [2, 2, 3], '好位からしぶとく粘る。', 'cobalt', 1, '牝2 53.0kg'),
      r(5, 'ツバメダッシュ', '白石 葵', '逃げ', [59, 44, 50, 62, 48], [1, 2, 4], 'ハナ争いで譲らない気性の持ち主。', 'clover', 2, '牡2 55.0kg'),
      r(6, 'ホシノカケラ', '大和 颯', '追込', [52, 50, 58, 46, 48], [4, 2, 1], '後方から一気に追い込む。', 'midnight', 5, '牡2 55.0kg'),
      r(7, 'ルリイロブリーズ', '黒木 隼', '差し', [56, 48, 56, 52, 52], [3, 2, 1], '素質は世代屈指。短距離戦で注目。', 'whiteNavy', 1, '牝2 53.0kg'),
    ],
  },
  {
    id: 'wakaba-mile', week: 6, no: '2R', age: 2, surface: '芝', optional: true, name: '若草ステークス', nameEn: 'WAKAKUSA STAKES', grade: '1勝クラス', gradeKey: 'one',
    distance: 1400, postTime: '10:40', weather: '晴', going: '良', course: '芝・右', theme: 'day',
    purse: 11000000, tagline: 'スピードと切れ味がものを言うマイル戦。',
    description: '芝1400mの1勝クラス。スピードとスタート、終いの切れ味が問われる。',
    rivals: [
      r(1, 'スズカフレイム', '佐伯 蓮', '逃げ', [70, 56, 62, 72, 60], [1, 2, 3], '快速を飛ばして主導権を狙う。', 'dawn', 0, '牡2 55.0kg'),
      r(2, 'フジノマホウ', '水野 陽菜', '先行', [68, 58, 64, 66, 62], [2, 1, 3], '好位から抜け出す王道タイプ。', 'cobalt', 1, '牝2 53.0kg'),
      r(3, 'アカツキクルーズ', '鷹野 蒼', '先行', [67, 58, 62, 66, 62], [1, 3, 2], '安定感抜群。崩れにくい。', 'sunrise', 2, '牡2 55.0kg'),
      r(4, 'ユメノツヅキ', '森下 凛', '差し', [64, 60, 68, 58, 60], [3, 2, 1], '終いの伸びが光る。', 'sakura', 3, '牝2 53.0kg'),
      r(5, 'コバルトスター', '白石 葵', '先行', [66, 60, 64, 62, 62], [2, 2, 1], '器用な立ち回りが武器。', 'silkSky', 4, '牡2 55.0kg'),
      r(6, 'ライトニングベル', '大和 颯', '追込', [62, 62, 70, 54, 60], [4, 1, 2], 'ハマれば一気に差し切る。', 'midnight', 5, '牡2 55.0kg'),
      r(7, 'ミドリノハネ', '黒木 隼', '差し', [64, 58, 66, 58, 60], [1, 4, 2], '展開が向けば浮上する。', 'clover', 0, '牝2 53.0kg'),
    ],
  },
  {
    id: 'seiran-mile', week: 9, no: '3R', age: 3, surface: '芝', optional: true, name: '彩雲ステークス', nameEn: 'SAIUN STAKES', grade: '2勝クラス', gradeKey: 'two',
    distance: 1600, postTime: '12:50', weather: '晴', going: '良', course: '芝・右', theme: 'afternoon',
    purse: 22000000, tagline: 'スピード自慢が集うマイルの2勝クラス。',
    description: '芝1600mの2勝クラス。スピードと切れ味、立ち回りのうまさが試される。',
    rivals: [
      r(1, 'フラッシュアロー', '佐伯 蓮', '逃げ', [78, 64, 70, 78, 68], [1, 2, 1], 'ハイラップで飛ばす逃げ馬。', 'blaze', 0, '牡3 57.0kg'),
      r(2, 'シエルブルー', '水野 陽菜', '先行', [75, 68, 72, 72, 70], [2, 1, 3], '好位から粘り強い競馬を見せる。', 'skyGold', 1, '牝3 55.0kg'),
      r(3, 'オーロラベル', '鷹野 蒼', '差し', [72, 70, 78, 64, 70], [3, 1, 2], '直線で鋭く脚を伸ばす。', 'morning', 2, '牝3 55.0kg'),
      r(4, 'スカイランナー', '森下 凛', '先行', [74, 70, 72, 72, 72], [2, 2, 1], '総合力の高い先行馬。', 'whiteNavy', 3, '牡3 57.0kg'),
      r(5, 'トキノカゼ', '白石 葵', '差し', [72, 70, 76, 66, 70], [1, 3, 2], '長くいい脚を使う差し馬。', 'wind', 4, '牡3 57.0kg'),
      r(6, 'ムーンライトパーク', '大和 颯', '追込', [70, 72, 80, 62, 70], [3, 1, 2], '後方一気の末脚が魅力。', 'nocturne', 5, '牡3 57.0kg'),
      r(7, 'グリーンソード', '黒木 隼', '先行', [73, 70, 72, 72, 70], [2, 3, 1], 'ゲート巧者で安定感がある。', 'imperial', 0, '牡3 57.0kg'),
    ],
  },
  {
    id: 'hakugin', week: 12, no: '4R', age: 3, surface: '芝', optional: true, name: '白銀ステークス', nameEn: 'HAKUGIN STAKES', grade: '2勝クラス', gradeKey: 'two',
    distance: 2000, postTime: '14:40', weather: '晴', going: '良', course: '芝・右', theme: 'golden',
    purse: 22000000, tagline: 'GI前哨戦とは別路線。2000mで力試し。',
    description: '芝2000mの2勝クラス。重賞へ向けて、ここで確実に結果を残したい。',
    rivals: [
      r(1, 'シルバーホープ', '佐伯 蓮', '先行', [78, 76, 74, 72, 72], [1, 2, 3], '安定した先行力が持ち味。', 'silverArrow', 0, '牡3 57.0kg'),
      r(2, 'カガヤキロード', '水野 陽菜', '逃げ', [80, 72, 72, 80, 70], [2, 1, 3], 'マイペースに持ち込めばしぶとい。', 'lemon', 1, '牡3 57.0kg'),
      r(3, 'スノウドロップ', '鷹野 蒼', '差し', [74, 78, 80, 66, 72], [3, 1, 2], '直線一気の末脚が武器。', 'snow', 2, '牝3 55.0kg'),
      r(4, 'ミストラル', '森下 凛', '追込', [72, 80, 82, 62, 72], [2, 3, 1], '展開が向けば一発がある。', 'lunatic', 3, '牡3 57.0kg'),
      r(5, 'チェリーブロッサム', '白石 葵', '先行', [76, 76, 74, 74, 74], [1, 2, 2], '総合力で押し切るタイプ。', 'crimsonFlare', 4, '牝3 55.0kg'),
      r(6, 'トパーズソング', '大和 颯', '差し', [75, 76, 78, 68, 74], [2, 1, 3], '堅実な末脚で上位を狙う。', 'citrus', 5, '牡3 57.0kg'),
      r(7, 'アサギリ', '黒木 隼', '先行', [77, 74, 72, 76, 72], [1, 3, 1], '好位から抜け出す競馬が理想。', 'deepGrace', 0, '牡3 57.0kg'),
    ],
  },
  {
    id: 'debut-dirt', week: 3, no: '1R', age: 2, surface: 'ダート', name: '新馬戦（ダート1400m）', nameEn: 'DEBUT STAKES DIRT 1400', grade: '新馬', gradeKey: 'maiden',
    distance: 1400, postTime: '10:30', weather: '晴', going: '良', course: 'ダート・右', theme: 'day',
    purse: 7000000, tagline: '砂煙を上げて、ダートの主役へ。',
    description: 'ダート1400mの新馬戦。スピードとパワー、そして砂を被らない根性が問われる。',
    rivals: [
      r(1, 'サンドストーム', '佐伯 蓮', '先行', [56, 50, 50, 56, 54], [2, 1, 3], '砂を物ともしない先行力が武器。', 'dawn', 0, '牡2 55.0kg'),
      r(2, 'クリムゾンダスト', '水野 陽菜', '逃げ', [60, 46, 48, 60, 50], [1, 3, 2], 'ゲートを決めてそのまま逃げる。', 'scarlet', 2, '牡2 55.0kg'),
      r(3, 'ハヤブサダッシュ', '鷹野 蒼', '差し', [54, 50, 56, 50, 50], [3, 2, 1], '直線で鋭く砂を蹴って伸びる。', 'lemon', 1, '牡2 55.0kg'),
      r(4, 'キャメルベル', '森下 凛', '先行', [55, 48, 52, 54, 52], [2, 2, 3], '好位からしぶとく粘り込む。', 'citrus', 3, '牝2 53.0kg'),
      r(5, 'ココアブリーズ', '白石 葵', '追込', [50, 52, 58, 44, 48], [4, 3, 2], '後方から一気に追い込む。', 'midnight', 4, '牝2 53.0kg'),
      r(6, 'ブラックサンダー', '大和 颯', '逃げ', [59, 46, 50, 62, 48], [1, 2, 4], '二の脚が速く、ハナを切ればしぶとい。', 'imperial', 5, '牡2 55.0kg'),
      r(7, 'ムジカノート', '黒木 隼', '差し', [55, 50, 56, 50, 52], [2, 1, 3], '素直な差し脚で上位をうかがう。', 'cobalt', 1, '牝2 53.0kg'),
    ],
  },
  {
    id: 'wakaba-dirt', week: 6, no: '2R', age: 2, surface: 'ダート', name: '若葉ダートステークス', nameEn: 'WAKABA DIRT STAKES', grade: '1勝クラス', gradeKey: 'one',
    distance: 1600, postTime: '11:50', weather: '晴', going: '稍重', course: 'ダート・右', theme: 'afternoon',
    purse: 11000000, tagline: '砂のコースで一勝の壁を越えろ。',
    description: 'ダート1600mの1勝クラス。パワーと持続力、そして立ち回りのうまさがカギを握る。',
    rivals: [
      r(1, 'オーシャンダスト', '佐伯 蓮', '先行', [66, 60, 62, 62, 62], [1, 2, 3], '力強い先行策で押し切る。', 'grandBlue', 0, '牡2 55.0kg'),
      r(2, 'サンライズダート', '水野 陽菜', '逃げ', [68, 56, 58, 68, 58], [2, 1, 3], '砂を巻き上げて逃げる快速馬。', 'sunrise', 1, '牡2 55.0kg'),
      r(3, 'ブロンズアロー', '鷹野 蒼', '差し', [64, 62, 66, 58, 60], [3, 2, 1], '終いの伸びが光るダート巧者。', 'cobalt', 2, '牡2 55.0kg'),
      r(4, 'アカツキテンペスト', '森下 凛', '先行', [65, 60, 62, 64, 62], [2, 2, 1], '安定感抜群。崩れにくい。', 'tempest', 3, '牡2 55.0kg'),
      r(5, 'スイートポテト', '白石 葵', '差し', [62, 62, 66, 56, 60], [1, 3, 2], 'しぶとく脚を伸ばす。', 'sakura', 4, '牝2 53.0kg'),
      r(6, 'ギンガノカゼ', '大和 颯', '追込', [60, 64, 68, 54, 60], [4, 1, 2], 'ハマれば一気に差し切る。', 'nocturne', 5, '牝2 53.0kg'),
      r(7, 'ルビーパレス', '黒木 隼', '先行', [65, 58, 62, 64, 62], [2, 1, 4], '好位から抜け出す器用さが光る。', 'floral', 1, '牝2 53.0kg'),
    ],
  },
  {
    id: 'seisou-dirt', week: 8, no: '3R', age: 2, surface: 'ダート', name: '星霜ジュベナイルダート', nameEn: 'SEISOU JUVENILE DIRT', grade: 'GII', gradeKey: 'g2',
    distance: 1400, postTime: '14:40', weather: '晴', going: '良', course: 'ダート・右', theme: 'golden',
    purse: 50000000, tagline: '砂の2歳王者を決めるGII。',
    description: 'ダート1400mの2歳GII。鋭いスタートとパワフルな末脚が求められる。',
    rivals: [
      r(1, 'ゴールデンサンド', '佐伯 蓮', '先行', [74, 66, 70, 70, 70], [1, 2, 1], '世代の中心。パワフルな先行策で押し切る。', 'goldBlack', 0, '牡2 55.0kg'),
      r(2, 'マイティダート', '水野 陽菜', '逃げ', [76, 62, 64, 76, 66], [2, 1, 3], '快速を飛ばす逃げ馬。ハナを切ればしぶとい。', 'blaze', 1, '牡2 55.0kg'),
      r(3, 'サンダークラウン', '鷹野 蒼', '差し', [72, 68, 74, 64, 68], [1, 3, 2], '直線で砂を蹴って一気に抜け出す。', 'royalStorm', 2, '牡2 55.0kg'),
      r(4, 'ナイトオブダート', '森下 凛', '追込', [68, 70, 76, 60, 68], [3, 1, 2], '後方一気の末脚。展開が向けば一発。', 'midnight', 3, '牡2 55.0kg'),
      r(5, 'コーラルリーフ', '白石 葵', '先行', [72, 66, 70, 70, 70], [2, 2, 1], '総合力の高い先行馬。死角が少ない。', 'silkSky', 4, '牝2 53.0kg'),
      r(6, 'スピードスター', '大和 颯', '逃げ', [76, 60, 64, 78, 66], [1, 2, 2], 'ゲート最速。逃げ切れば強い。', 'lemon', 5, '牡2 55.0kg'),
      r(7, 'ブラックダイヤ', '黒木 隼', '差し', [72, 68, 74, 64, 68], [2, 1, 3], 'しなやかな脚捌きで直線勝負に徹する。', 'blackHorizon', 0, '牝2 53.0kg'),
    ],
  },
  {
    id: 'seiran-dirt', week: 9, no: '3R', age: 3, surface: 'ダート', name: '青嵐ダートステークス', nameEn: 'SEIRAN DIRT STAKES', grade: '2勝クラス', gradeKey: 'two',
    distance: 1800, postTime: '14:20', weather: '晴', going: '良', course: 'ダート・右', theme: 'afternoon',
    purse: 22000000, tagline: '砂の重賞戦線へ、ここで力試し。',
    description: 'ダート1800mの2勝クラス。スタミナとパワー、そして長く続く末脚が必要になる。',
    rivals: [
      r(1, 'サンドリバー', '佐伯 蓮', '先行', [74, 70, 70, 68, 70], [1, 2, 3], 'しぶとい先行力が持ち味。', 'dawn', 0, '牡3 57.0kg'),
      r(2, 'タービュレンス', '水野 陽菜', '逃げ', [76, 66, 68, 76, 66], [2, 1, 3], 'マイペースなら粘り強い。', 'tempest', 1, '牡3 57.0kg'),
      r(3, 'ゴールドダスト', '鷹野 蒼', '差し', [72, 72, 76, 64, 68], [3, 1, 2], '直線で長くいい脚を使う。', 'goldBlack', 2, '牡3 57.0kg'),
      r(4, 'ダスティロード', '森下 凛', '追込', [70, 74, 76, 60, 68], [2, 3, 1], '展開が向けば一発がある。', 'midnight', 3, '牡3 57.0kg'),
      r(5, 'エメラルドサンド', '白石 葵', '先行', [73, 70, 70, 70, 72], [1, 2, 2], '総合力で押し切るタイプ。', 'clover', 4, '牝3 55.0kg'),
      r(6, 'ファイアストーム', '大和 颯', '逃げ', [76, 66, 66, 78, 68], [2, 1, 2], 'ハイラップで飛ばす逃げ馬。', 'scarlet', 5, '牡3 57.0kg'),
      r(7, 'スチールハート', '黒木 隼', '差し', [72, 72, 74, 66, 70], [1, 3, 1], '堅実な末脚で上位を狙う。', 'silverArrow', 0, '牝3 55.0kg'),
    ],
  },
  {
    id: 'sokyu-dirt-kinen', week: 12, no: '4R', age: 3, surface: 'ダート', name: '蒼穹ダート記念', nameEn: 'SOKYU DIRT KINEN', grade: 'GII', gradeKey: 'g2',
    distance: 1800, postTime: '15:30', weather: '晴', going: '稍重', course: 'ダート・右', theme: 'golden',
    purse: 60000000, tagline: 'ダートG1前哨戦。砂の強豪との真剣勝負。',
    description: 'ダート1800mのGII。ここを勝てば、蒼穹ダートグランプリへ弾みがつく。',
    rivals: [
      r(1, 'サンドクラウン', '佐伯 蓮', '先行', [84, 80, 80, 78, 80], [1, 2, 1], '重賞級の先行馬。長くいい脚を使う。', 'goldBlack', 0, '牡3 57.0kg'),
      r(2, 'ブラックミラージュ', '水野 陽菜', '逃げ', [86, 74, 76, 86, 78], [2, 1, 3], '快速逃げ。自分のペースに持ち込めば強い。', 'blackHorizon', 1, '牡3 57.0kg'),
      r(3, 'レッドデザート', '鷹野 蒼', '差し', [80, 84, 88, 68, 80], [1, 3, 2], '豪快な末脚。直線で一気に抜け出す。', 'royalStorm', 2, '牡3 57.0kg'),
      r(4, 'シルバーダスト', '森下 凛', '追込', [78, 86, 90, 64, 80], [3, 1, 2], '後方一気の追込脚。展開がハマれば一発。', 'scarlet', 3, '牡3 57.0kg'),
      r(5, 'オアシスソング', '白石 葵', '先行', [82, 80, 80, 78, 82], [2, 1, 2], '器用な立ち回り。好位から抜け出す。', 'lemon', 4, '牝3 55.0kg'),
      r(6, 'ルビーサンド', '大和 颯', '差し', [80, 82, 86, 68, 80], [1, 2, 3], '堅実な差し馬。崩れることが少ない。', 'silverArrow', 5, '牝3 55.0kg'),
      r(7, 'アイアンサンド', '黒木 隼', '先行', [82, 80, 78, 84, 82], [2, 3, 1], '勝負根性が武器。接戦に強い。', 'grandBlue', 0, '牡3 57.0kg'),
    ],
  },
  {
    id: 'sokyu-dirt', week: 16, no: '5R', age: 3, surface: 'ダート', name: '蒼穹ダートグランプリ', nameEn: 'SOKYU DIRT GRAND PRIX', grade: 'GI', gradeKey: 'g1',
    distance: 2000, postTime: '17:10', weather: '晴', going: '良', course: 'ダート・右', theme: 'final',
    purse: 150000000, tagline: '砂の頂点。世代最強を決める2000m。',
    description: 'ダート2000mのGI。優勝馬は、アラビアンワールドカップへの招待対象となる。',
    rivals: [
      r(1, 'デザートキング', '佐伯 蓮', '先行', [92, 90, 88, 88, 90], [1, 1, 2], '砂の王者。王道の先行策で頂点を狙う。', 'goldBlack', 0, '牡3 57.0kg'),
      r(2, 'ブラックタイガー', '水野 陽菜', '逃げ', [94, 86, 84, 94, 86], [2, 1, 1], '圧巻のスピード。逃げ切れば史上に残る。', 'blackHorizon', 1, '牡3 57.0kg'),
      r(3, 'サンドブレイカー', '鷹野 蒼', '差し', [90, 90, 94, 78, 88], [1, 2, 3], '豪快な末脚で砂を切り裂く。', 'royalStorm', 2, '牡3 57.0kg'),
      r(4, 'レッドクリフ', '森下 凛', '追込', [88, 92, 96, 72, 88], [3, 1, 2], '後方一気の追込馬。前が崩れれば一気に。', 'scarlet', 3, '牡3 57.0kg'),
      r(5, 'ゴールドハンマー', '白石 葵', '先行', [90, 90, 88, 88, 90], [2, 1, 2], '総合力の高い先行馬。死角が少ない。', 'lemon', 4, '牡3 57.0kg'),
      r(6, 'プラチナダスト', '大和 颯', '差し', [90, 90, 92, 78, 88], [1, 3, 1], '勝負強さが光る差し馬。GIでこそ本領。', 'silverArrow', 5, '牝3 55.0kg'),
      r(7, 'オーシャンクラウン', '黒木 隼', '先行', [92, 88, 86, 90, 88], [2, 2, 1], '気迫の先行力。譲らない競馬を見せる。', 'grandBlue', 0, '牡3 57.0kg'),
    ],
  },
  {
    id: 'dubai', week: 18, no: '6R', age: 3, surface: 'ダート', name: 'アラビアンワールドカップ', nameEn: 'ARABIAN WORLD CUP', grade: '海外GI', gradeKey: 'dubai',
    distance: 2000, postTime: '20:40', weather: '晴', going: '良', course: 'ダート・左', theme: 'dubai',
    purse: 700000000, tagline: '砂漠の頂点。世界最強を決める一戦。', invitationOnly: true, interactive: true,
    description: '対象のダートGIを制した者だけが挑める、世界最高峰のダート2000m。',
    rivals: [
      r(1, 'メイダンモナーク', 'R. アル・ファラシ', '先行', [95, 93, 92, 90, 92], [1, 2, 1], 'UAEの英雄。王道の先行策で押し切る。', 'goldBlack', 0, '牡5 57.0kg'),
      r(2, 'デザートミラージュ', 'S. オコナー', '差し', [93, 94, 97, 78, 90], [2, 1, 1], '欧州のダート王。華麗な末脚で一気に抜け出す。', 'astral', 1, '牡4 57.0kg'),
      r(3, 'サンドストームキング', 'J. ロドリゲス', '逃げ', [97, 90, 86, 97, 88], [1, 1, 3], '快速逃げ。砂漠のコースを切り裂く。', 'vanguard', 2, '牡5 57.0kg'),
      r(4, 'ナイトオブドバイ', 'A. ハッサン', '追込', [90, 95, 99, 70, 90], [3, 1, 2], '豪快な追込脚。展開が向けば一発。', 'lunatic', 3, '牡4 57.0kg'),
      r(5, 'シルクロードブレイズ', 'K. タナカ', '先行', [94, 93, 92, 90, 92], [2, 1, 2], '総合力の高い先行馬。死角が少ない。', 'celestial', 4, '牡4 57.0kg'),
      r(6, 'ゴールデンファルコン', 'M. デュボワ', '差し', [92, 94, 96, 78, 92], [1, 3, 1], '勝負強さが光る差し馬。世界遠征の経験豊富。', 'blackHorizon', 5, '牡5 57.0kg'),
      r(7, 'クリムゾンダイヤ', 'L. フェルナンデス', '先行', [94, 92, 90, 92, 90], [2, 2, 1], '気迫の先行力。譲らない競馬を見せる。', 'crimsonFlare', 0, '牡4 57.0kg'),
    ],
  },
  {
    id: 'debut-dirt-sprint', week: 3, no: '1R', age: 2, surface: 'ダート', optional: true, name: '新馬戦（ダート1200m）', nameEn: 'DEBUT STAKES DIRT 1200', grade: '新馬', gradeKey: 'maiden',
    distance: 1200, postTime: '09:50', weather: '晴', going: '良', course: 'ダート・右', theme: 'morning',
    purse: 7000000, tagline: '砂の短距離でスピード勝負。',
    description: 'ダート1200mの新馬戦。スタートとスピードが問われるデビュー戦。',
    rivals: [
      r(1, 'サンドスプリンター', '佐伯 蓮', '先行', [58, 46, 50, 58, 50], [2, 1, 3], '快速タイプ。短距離でこそ本領を発揮する。', 'lemon', 0, '牡2 55.0kg'),
      r(2, 'アカシアダッシュ', '水野 陽菜', '逃げ', [60, 44, 48, 60, 50], [1, 3, 2], 'ゲートを決めてそのまま逃げ切る。', 'scarlet', 3, '牝2 53.0kg'),
      r(3, 'キャラバンスター', '鷹野 蒼', '差し', [54, 48, 56, 50, 50], [3, 1, 2], '直線でじわじわと脚を伸ばす。', 'skyGold', 4, '牡2 55.0kg'),
      r(4, 'オアシスノート', '森下 凛', '先行', [56, 46, 52, 56, 52], [2, 2, 3], '好位からしぶとく粘る。', 'cobalt', 1, '牝2 53.0kg'),
      r(5, 'ドリームダスト', '白石 葵', '逃げ', [59, 44, 50, 62, 48], [1, 2, 4], 'ハナ争いで譲らない気性の持ち主。', 'citrus', 2, '牡2 55.0kg'),
      r(6, 'ミラージュベル', '大和 颯', '追込', [52, 50, 58, 46, 48], [4, 2, 1], '後方から一気に追い込む。', 'midnight', 5, '牡2 55.0kg'),
      r(7, 'サンセットダッシュ', '黒木 隼', '差し', [56, 48, 56, 52, 52], [3, 2, 1], '素質は世代屈指。短距離戦で注目。', 'whiteNavy', 1, '牝2 53.0kg'),
    ],
  },
  {
    id: 'wakaba-dirt-sprint', week: 6, no: '2R', age: 2, surface: 'ダート', optional: true, name: '若草ダートステークス', nameEn: 'WAKAKUSA DIRT STAKES', grade: '1勝クラス', gradeKey: 'one',
    distance: 1400, postTime: '10:40', weather: '晴', going: '良', course: 'ダート・右', theme: 'day',
    purse: 11000000, tagline: '砂の短距離でスピードと切れ味を競う。',
    description: 'ダート1400mの1勝クラス。スピードとスタート、終いの切れ味が問われる。',
    rivals: [
      r(1, 'サンドフレイム', '佐伯 蓮', '逃げ', [70, 56, 62, 72, 60], [1, 2, 3], '快速を飛ばして主導権を狙う。', 'dawn', 0, '牡2 55.0kg'),
      r(2, 'オアシスロード', '水野 陽菜', '先行', [68, 58, 64, 66, 62], [2, 1, 3], '好位から抜け出す王道タイプ。', 'cobalt', 1, '牝2 53.0kg'),
      r(3, 'キャメルキング', '鷹野 蒼', '先行', [67, 58, 62, 66, 62], [1, 3, 2], '安定感抜群。崩れにくい。', 'sunrise', 2, '牡2 55.0kg'),
      r(4, 'ダストデビル', '森下 凛', '差し', [64, 60, 68, 58, 60], [3, 2, 1], '終いの伸びが光る。', 'scarlet', 3, '牡2 55.0kg'),
      r(5, 'ブロンズスター', '白石 葵', '先行', [66, 60, 64, 62, 62], [2, 2, 1], '器用な立ち回りが武器。', 'lemon', 4, '牝2 53.0kg'),
      r(6, 'サンドベリー', '大和 颯', '追込', [62, 62, 70, 54, 60], [4, 1, 2], 'ハマれば一気に差し切る。', 'midnight', 5, '牝2 53.0kg'),
      r(7, 'キャラメルソング', '黒木 隼', '差し', [64, 58, 66, 58, 60], [1, 4, 2], '展開が向けば浮上する。', 'floral', 0, '牝2 53.0kg'),
    ],
  },
  {
    id: 'seiran-dirt-mile', week: 9, no: '3R', age: 3, surface: 'ダート', optional: true, name: '彩雲ダートステークス', nameEn: 'SAIUN DIRT STAKES', grade: '2勝クラス', gradeKey: 'two',
    distance: 1600, postTime: '12:50', weather: '晴', going: '良', course: 'ダート・右', theme: 'afternoon',
    purse: 22000000, tagline: '砂のマイルでスピードと立ち回りを試す。',
    description: 'ダート1600mの2勝クラス。スピードと持続力、そして器用さが問われる。',
    rivals: [
      r(1, 'サンドアロー', '佐伯 蓮', '逃げ', [78, 64, 70, 78, 68], [1, 2, 1], 'ハイラップで飛ばす逃げ馬。', 'blaze', 0, '牡3 57.0kg'),
      r(2, 'オアシスブルー', '水野 陽菜', '先行', [75, 68, 72, 72, 70], [2, 1, 3], '好位から粘り強い競馬を見せる。', 'skyGold', 1, '牝3 55.0kg'),
      r(3, 'デザートベル', '鷹野 蒼', '差し', [72, 70, 78, 64, 70], [3, 1, 2], '直線で鋭く脚を伸ばす。', 'morning', 2, '牝3 55.0kg'),
      r(4, 'キャラバンロード', '森下 凛', '先行', [74, 70, 72, 72, 72], [2, 2, 1], '総合力の高い先行馬。', 'whiteNavy', 3, '牡3 57.0kg'),
      r(5, 'サンドストーン', '白石 葵', '差し', [72, 70, 76, 66, 70], [1, 3, 2], '長くいい脚を使う差し馬。', 'wind', 4, '牡3 57.0kg'),
      r(6, 'ミッドナイトサンド', '大和 颯', '追込', [70, 72, 80, 62, 70], [3, 1, 2], '後方一気の末脚が魅力。', 'nocturne', 5, '牡3 57.0kg'),
      r(7, 'エメラルドダスト', '黒木 隼', '先行', [73, 70, 72, 72, 70], [2, 3, 1], 'ゲート巧者で安定感がある。', 'clover', 0, '牝3 55.0kg'),
    ],
  },
  {
    id: 'hakugin-dirt', week: 12, no: '4R', age: 3, surface: 'ダート', optional: true, name: '白銀ダートステークス', nameEn: 'HAKUGIN DIRT STAKES', grade: '2勝クラス', gradeKey: 'two',
    distance: 1600, postTime: '14:40', weather: '晴', going: '良', course: 'ダート・右', theme: 'golden',
    purse: 22000000, tagline: '重賞前哨戦とは別路線。砂のマイルで力試し。',
    description: 'ダート1600mの2勝クラス。重賞へ向けて、ここで確実に結果を残したい。',
    rivals: [
      r(1, 'シルバーサンド', '佐伯 蓮', '先行', [78, 76, 74, 72, 72], [1, 2, 3], '安定した先行力が持ち味。', 'silverArrow', 0, '牡3 57.0kg'),
      r(2, 'ゴールドキャメル', '水野 陽菜', '逃げ', [80, 72, 72, 80, 70], [2, 1, 3], 'マイペースに持ち込めばしぶとい。', 'lemon', 1, '牡3 57.0kg'),
      r(3, 'スノウサンド', '鷹野 蒼', '差し', [74, 78, 80, 66, 72], [3, 1, 2], '直線一気の末脚が武器。', 'snow', 2, '牝3 55.0kg'),
      r(4, 'ミストラルダスト', '森下 凛', '追込', [72, 80, 82, 62, 72], [2, 3, 1], '展開が向けば一発がある。', 'lunatic', 3, '牡3 57.0kg'),
      r(5, 'チェリーサンド', '白石 葵', '先行', [76, 76, 74, 74, 74], [1, 2, 2], '総合力で押し切るタイプ。', 'crimsonFlare', 4, '牝3 55.0kg'),
      r(6, 'トパーズダスト', '大和 颯', '差し', [75, 76, 78, 68, 74], [2, 1, 3], '堅実な末脚で上位を狙う。', 'citrus', 5, '牡3 57.0kg'),
      r(7, 'アサギリダート', '黒木 隼', '先行', [77, 74, 72, 76, 72], [1, 3, 1], '好位から抜け出す競馬が理想。', 'deepGrace', 0, '牡3 57.0kg'),
    ],
  },
);

// ---------------------------------------------------------------------------
// Calendar mapping for existing races, then annual classic / older-horse G1s
// ---------------------------------------------------------------------------
const LEGACY_RACE_CALENDAR = {
  'debut': [2, 6], 'debut-sprint': [2, 6],
  'wakaba': [2, 9], 'wakaba-mile': [2, 9],
  'seisou-juvenile': [2, 12],
  'seiran': [3, 1], 'seiran-mile': [3, 1],
  'sokyu-kinen': [3, 4], 'hakugin': [3, 3],
  'grand-prix': [3, 5],
  'arc': [4, 10],
  'debut-dirt': [2, 6], 'debut-dirt-sprint': [2, 6],
  'wakaba-dirt': [2, 9], 'wakaba-dirt-sprint': [2, 9],
  'seisou-dirt': [2, 11],
  'seiran-dirt': [3, 1], 'seiran-dirt-mile': [3, 1],
  'sokyu-dirt-kinen': [3, 3], 'hakugin-dirt': [3, 3],
  'sokyu-dirt': [3, 11],
  'dubai': [4, 3],
};

for (const race of RACES) {
  const cal = LEGACY_RACE_CALENDAR[race.id] || [race.age || 3, race.week || 1];
  race.minAge = cal[0];
  race.maxAge = race.id === 'arc' || race.id === 'dubai' ? 7 : cal[0];
  race.age = race.minAge;
  race.month = cal[1];
  delete race.week;
}

const TIER_STYLES = ['先行', '差し', '逃げ', '追込', '先行', '差し', '先行'];
const DIRT_TIER_STYLES = ['逃げ', '先行', '差し', '追込', '先行', '差し', '追込'];
const TIER_JOCKEYS = ['佐伯 蓮', '水野 陽菜', '鷹野 蒼', '森下 凛', '白石 葵', '大和 颯', '黒木 隼'];
const TIER_SILKS = ['goldBlack', 'royalStorm', 'blaze', 'midnight', 'silkSky', 'crimsonFlare', 'imperial'];
const TIER_COATS = [0, 1, 2, 3, 4, 5, 0];
const STYLE_OFFSETS = {
  '逃げ': { speed: 3, stamina: -1, kick: -4, start: 4, grit: 0 },
  '先行': { speed: 1, stamina: 1, kick: 0, start: 1, grit: 1 },
  '差し': { speed: 0, stamina: 1, kick: 3, start: -1, grit: 1 },
  '追込': { speed: -1, stamina: 2, kick: 5, start: -4, grit: 2 },
};
// Dirt rivals trade one point of speed for stamina while keeping the same
// overall style profile and total adjustment as turf rivals.
const DIRT_STYLE_OFFSETS = {
  '逃げ': { speed: 2, stamina: 0, kick: -4, start: 4, grit: 0 },
  '先行': { speed: 0, stamina: 2, kick: 0, start: 1, grit: 1 },
  '差し': { speed: -1, stamina: 2, kick: 3, start: -1, grit: 1 },
  '追込': { speed: -2, stamina: 3, kick: 5, start: -4, grit: 2 },
};
const STYLE_COMMENTS = {
  '逃げ': '快速を飛ばして主導権を狙う。ハナを切ればしぶとい。',
  '先行': '王道の先行策で好位から抜け出す。安定感がある。',
  '差し': '直線で鋭い末脚を繰り出す。展開が向けば一気に届く。',
  '追込': '後方から豪快に追い込む。ハマれば一発がある。',
};

function tierHash(text, salt = 0) {
  let h = (2166136261 ^ salt) >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeTierRivals(names, base, salt = 0, rivalLimit = 127, options = {}) {
  const isDirt = options.surface === 'ダート';
  const styles = isDirt ? DIRT_TIER_STYLES : TIER_STYLES;
  const offsets = isDirt ? DIRT_STYLE_OFFSETS : STYLE_OFFSETS;
  const minAge = Math.max(2, Math.min(7, Number.isFinite(Number(options.minAge)) ? Math.floor(Number(options.minAge)) : 3));
  const maxAge = Math.max(minAge, Math.min(7, Number.isFinite(Number(options.maxAge)) ? Math.floor(Number(options.maxAge)) : minAge));
  const sexRestriction = options.sexRestriction === '牝' || options.series === 'fillyTriple' ? '牝' : options.sexRestriction === '牡' ? '牡' : null;
  return names.map((name, i) => {
    const style = styles[i % styles.length];
    const off = offsets[style];
    const jitter = (tierHash(`${name}:${salt}:${i}`, salt) % 7) - 3;
    const stats = [
      Math.min(rivalLimit, base + off.speed + jitter),
      Math.min(rivalLimit, base + off.stamina + ((i * 2 + salt) % 5) - 2),
      Math.min(rivalLimit, base + off.kick + ((i + salt) % 5) - 2),
      Math.min(rivalLimit, base + off.start + ((i * 3 + salt) % 5) - 2),
      Math.min(rivalLimit, base + off.grit + ((i * 2) % 5) - 2),
    ];
    const form = [1 + ((i + salt) % 2), 2 - ((i + salt) % 2), 1 + ((i * 2) % 3)];
    const jockey = i === 1 ? (salt % 2 ? 'L. デュポン' : 'C. ルフェーブル') : TIER_JOCKEYS[(i + salt) % TIER_JOCKEYS.length];
    const silk = TIER_SILKS[(i + salt) % TIER_SILKS.length];
    const coat = TIER_COATS[(i + salt) % TIER_COATS.length];
    let profile;
    if (isDirt) {
      const agePool = [];
      for (let a = minAge; a <= maxAge; a++) {
        const weight = a === minAge ? 3 : a === minAge + 1 ? 2 : 1;
        for (let w = 0; w < weight; w++) agePool.push(a);
      }
      const age = agePool[tierHash(`${name}:age:${salt}:${i}`, salt + 17) % agePool.length];
      const isFilly = sexRestriction === '牝'
        || (sexRestriction !== '牡' && ((i + salt) % 4 === 1));
      const weight = age <= 2
        ? (isFilly ? '53.0kg' : '55.0kg')
        : age === 3
          ? (isFilly ? '53.0kg' : '57.0kg')
          : (isFilly ? '55.0kg' : '58.0kg');
      profile = `${isFilly ? '牝' : '牡'}${age} ${weight}`;
    } else {
      const agePool = [];
      for (let a = minAge; a <= maxAge; a++) {
        const weight = a === minAge ? 3 : a === minAge + 1 ? 2 : 1;
        for (let w = 0; w < weight; w++) agePool.push(a);
      }
      const age = agePool[tierHash(`${name}:age:${salt}:${i}`, salt + 17) % agePool.length];
      const isFilly = sexRestriction === '牝'
        || (sexRestriction !== '牡' && ((i + salt) % 4 === 1));
      const weight = age <= 2
        ? (isFilly ? '53.0kg' : '55.0kg')
        : age === 3
          ? (isFilly ? '55.0kg' : '57.0kg')
          : (isFilly ? '56.0kg' : '58.0kg');
      profile = `${isFilly ? '牝' : '牡'}${age} ${weight}`;
    }
    return r(i + 1, name, jockey, style, stats, form, STYLE_COMMENTS[style], silk, coat, profile);
  });
}

function makeCalendarRace(def) {
  const minAge = def.minAge;
  const maxAge = def.maxAge ?? minAge;
  return {
    id: def.id,
    no: def.no || '5R',
    age: minAge,
    minAge,
    maxAge,
    month: def.month,
    surface: def.surface || '芝',
    name: def.name,
    nameEn: def.nameEn,
    grade: def.grade || 'GI',
    gradeKey: def.gradeKey || 'g1',
    distance: def.distance,
    postTime: def.postTime || '15:40',
    weather: '晴',
    going: def.surface === 'ダート' ? '稍重' : '良',
    course: `${def.surface === 'ダート' ? 'ダート' : '芝'}・${def.course || '右'}`,
    theme: def.theme || 'golden',
    purse: def.purse ?? def.firstPrize ?? 180000000,
    ...(def.firstPrize ? { firstPrize: def.firstPrize } : {}),
    tagline: def.tagline,
    description: def.description,
    optional: !!def.optional,
    program: !!def.program,
    condition: def.condition || null,
    tags: Array.isArray(def.tags) ? def.tags.slice() : [],
    sexRestriction: def.sexRestriction || null,
    series: def.series || null,
    invitationJockeys: !!def.invitationJockeys,
    rivals: makeTierRivals(
      def.rivals,
      def.base,
      def.salt ?? 0,
      def.rivalLimit ?? (
        def.invitationOnly || /エトワール大賞|アラビアンワールドカップ|ワールドダートクラシック|ETOILE GRAND PRIX|ARABIAN WORLD CUP|WORLD DIRT CLASSIC/i.test(`${def.name || ''} ${def.nameEn || ''}`)
          ? 127
          : /^(?:GI|G1|海外GI)$/i.test(def.grade || '') ? 120 : (def.base >= 78 ? 110 : 100)
      ),
      {
        surface: def.surface || '芝',
        minAge,
        maxAge,
        sexRestriction: def.sexRestriction || null,
        series: def.series || null,
      },
    ),
  };
}

RACES.push(
  // ---- ダート古馬G1（毎年循環） ----
  makeCalendarRace({
    id: 'japan-dirt-classic', month: 10, minAge: 3, surface: 'ダート', name: '大和ダートクラシック', nameEn: 'YAMATO DIRT CLASSIC', grade: 'GI', gradeKey: 'g1',
    distance: 2000, course: '右', theme: 'golden', purse: 120000000, base: 83, salt: 11,
    tagline: '砂の3歳頂上決戦。',
    description: 'ダート2000mの3歳G1。パワーとスタミナ、立ち回りのうまさが問われる。',
    rivals: ['サンドキング', 'ブラックパール', 'ゴールドダスト', 'レッドクリフ', 'オアシスソング', 'プラチナサンド', 'スチールハート'],
  }),
  makeCalendarRace({
    id: 'february-stakes', month: 2, minAge: 4, maxAge: 7, surface: 'ダート', name: '如月ステークス', nameEn: 'KISARAGI STAKES', grade: 'GI', gradeKey: 'g1',
    distance: 1600, course: '左', theme: 'day', purse: 180000000, base: 87, salt: 12,
    tagline: '砂のマイル王者決定戦。',
    description: '東京ダート1600mの古馬G1。スピードとパワー、そしてスタートが問われる。',
    rivals: ['ゴールドアロー', 'ブラックタイガー', 'サンドブレイカー', 'レッドデザート', 'シルバーダスト', 'オアシスロード', 'アイアンサンド'],
  }),
  makeCalendarRace({
    id: 'kawasaki-kinen', month: 4, minAge: 4, maxAge: 7, surface: 'ダート', name: '京浜記念', nameEn: 'KEIHIN KINEN', grade: 'GI', gradeKey: 'g1',
    distance: 2100, course: '左', theme: 'day', purse: 120000000, base: 88, salt: 13,
    tagline: '地方砂の頂点を懸けた2100m。',
    description: '川崎ダート2100mの古馬G1。スタミナとパワーが存分に試される。',
    rivals: ['サンドリバー', 'ファイアストーム', 'ゴールドキャメル', 'ダスティロード', 'エメラルドサンド', 'タービュレンス', 'ルビーサンド'],
  }),
  makeCalendarRace({
    id: 'teio-sho', month: 6, minAge: 4, maxAge: 7, surface: 'ダート', name: '覇王賞', nameEn: 'HAO SHO', grade: 'GI', gradeKey: 'g1',
    distance: 2000, course: '左', theme: 'golden', purse: 150000000, base: 89, salt: 14,
    tagline: '上半期のダート総決算。',
    description: '大井ダート2000mの古馬G1。パワーと持続力、そして勝負根性が問われる。',
    rivals: ['サンドクラウン', 'ブラックミラージュ', 'レッドデザート', 'シルバーダスト', 'オアシスソング', 'ルビーサンド', 'アイアンサンド'],
  }),
  makeCalendarRace({
    id: 'jbc-classic', month: 11, minAge: 4, maxAge: 7, surface: 'ダート', name: '錦秋ダートクラシック', nameEn: 'KINSHU DIRT CLASSIC', grade: 'GI', gradeKey: 'g1',
    distance: 2000, course: '右', theme: 'golden', purse: 180000000, base: 90, salt: 15,
    tagline: '秋のダート中距離王決定戦。',
    description: 'ダート2000mの古馬G1。パワーとスタミナ、そして立ち回りが勝敗を分ける。',
    rivals: ['デザートキング', 'ブラックタイガー', 'サンドブレイカー', 'レッドクリフ', 'ゴールドハンマー', 'プラチナダスト', 'オーシャンクラウン'],
  }),
  makeCalendarRace({
    id: 'champions-cup', month: 12, minAge: 4, maxAge: 7, surface: 'ダート', name: '尾張ダート王座', nameEn: 'OWARI DIRT CROWN', grade: 'GI', gradeKey: 'g1',
    distance: 1800, course: '左', theme: 'final', purse: 200000000, base: 91, salt: 16,
    tagline: '砂のチャンピオンを決める1800m。',
    description: '中京ダート1800mの古馬G1。スピードとパワー、そして持久力が試される。',
    rivals: ['メイダンモナーク', 'デザートミラージュ', 'サンドストームキング', 'ナイトオブドバイ', 'シルクロードブレイズ', 'ゴールデンファルコン', 'クリムゾンダイヤ'],
  }),
  makeCalendarRace({
    id: 'tokyo-daishoten', month: 12, minAge: 4, maxAge: 7, surface: 'ダート', name: '東都大賞典', nameEn: 'TOHTO DAISHOTEN', grade: 'GI', gradeKey: 'g1',
    distance: 2000, course: '左', theme: 'golden', purse: 180000000, base: 91, salt: 17,
    tagline: '一年の締めくくり、砂の大一番。',
    description: '大井ダート2000mの古馬G1。スタミナとパワー、そして一年の集大成が問われる。',
    rivals: ['ゴールデンサンド', 'マイティダート', 'サンダークラウン', 'ナイトオブダート', 'コーラルリーフ', 'スピードスター', 'ブラックダイヤ'],
  }),
  // ---- 米国ダート三冠（3歳・5〜7月） ----
  makeCalendarRace({
    id: 'kentucky-derby', month: 5, minAge: 3, maxAge: 3, surface: 'ダート', name: 'ブルーグラスダービー', nameEn: 'BLUEGRASS DERBY',
    grade: '海外GI', gradeKey: 'g1', series: 'usDirtTriple',
    distance: 2000, course: '左', theme: 'golden', firstPrize: 300000000, base: 88, salt: 18,
    tags: ['3歳', '海外ダート', '中距離'],
    tagline: '米国ダート三冠の第一関門。',
    description: '5月のダート2000m・左回り。砂の頂点を目指す3歳馬たちが、スピードとパワーを競う海外GI。',
    rivals: ['サンダーキャニオン', 'アイアンマスタング', 'ブラックコマンド', 'ゴールドラッシュ', 'デザートホーク', 'シルバーバレット', 'ルビーリバー'],
  }),
  makeCalendarRace({
    id: 'preakness-stakes', month: 6, minAge: 3, maxAge: 3, surface: 'ダート', name: 'チェサピークステークス', nameEn: 'CHESAPEAKE STAKES',
    grade: '海外GI', gradeKey: 'g1', series: 'usDirtTriple',
    distance: 1900, course: '左', theme: 'golden', firstPrize: 200000000, base: 88, salt: 19,
    tags: ['3歳', '海外ダート', '中距離'],
    tagline: '米国ダート三冠の第二関門。',
    description: '6月のダート1900m・左回り。初戦の勝ち馬に挑む強豪たちが、一瞬の切れ味と粘りをぶつけ合う海外GI。',
    rivals: ['クリムゾンタイフーン', 'スチールプレッシャー', 'オアシスブレイズ', 'ミッドナイトダスト', 'ファイアキャニオン', 'コーラルサンド', 'ブラックダイヤ'],
  }),
  makeCalendarRace({
    id: 'belmont-stakes', month: 7, minAge: 3, maxAge: 3, surface: 'ダート', name: 'エンパイアステークス', nameEn: 'EMPIRE STAKES',
    grade: '海外GI', gradeKey: 'g1', series: 'usDirtTriple',
    distance: 2400, course: '左', theme: 'golden', firstPrize: 300000000, base: 89, salt: 20,
    tags: ['3歳', '海外ダート', '中距離'],
    tagline: '米国ダート三冠の最終関門。',
    description: '7月のダート2400m・左回り。スタミナと勝負根性が限界まで試される、米国ダート三冠の最終決戦。',
    rivals: ['サンダークレスト', 'アイアンタイガー', 'ゴールドキャニオン', 'ブラックストーム', 'デザートリバー', 'シルバータイフーン', 'ルビーコマンド'],
  }),
);

// ---------------------------------------------------------------------------
// Domestic turf free-selection program (fictional names, 12-month calendar)
// Every month offers condition races from sprint to long distance plus
// seasonally placed graded races. Classic / filly-triple slots are included.
// ---------------------------------------------------------------------------
const PROGRAM_MONTH_NAMES = ['寒梅', '雪解', '春風', '花信', '新緑', '青葉', '夏雲', '潮風', '秋晴', '紅葉', '木枯', '冬星'];
const PROGRAM_MONTH_EN = ['KANBAI', 'YUKIDOKE', 'HARUKAZE', 'HANASHIN', 'SHINRYOKU', 'AOBA', 'NATSUGUMO', 'SHIOKAZE', 'AKIBARE', 'MOMIJI', 'KOGARASHI', 'FUYUBOSHI'];
const PROGRAM_DIST_WORD = { sprint: 'スプリント', mile: 'マイル', middle: '中距離', long: '長距離' };
const PROGRAM_DIST_EN = { sprint: 'SPRINT', mile: 'MILE', middle: 'MIDDLE', long: 'LONG' };
const PROGRAM_DIST_VARIANTS = {
  sprint: [1200, 1400],
  mile: [1600, 1800],
  middle: [2000, 2200, 2400],
  long: [2500, 2600, 3000],
};
const PROGRAM_CLASSES = {
  '2y': [
    { key: 'new', grade: '新馬', gradeKey: 'maiden', base: 54, purse: 7000000 },
    { key: 'maiden', grade: '未勝利', gradeKey: 'maiden', base: 55, purse: 7000000 },
    { key: 'one', grade: '1勝クラス', gradeKey: 'one', base: 63, purse: 11000000 },
    { key: 'open', grade: 'OP', gradeKey: 'open', base: 82, purse: 50000000 },
  ],
  '3p': [
    { key: 'maiden', grade: '未勝利', gradeKey: 'maiden', base: 59, purse: 7000000 },
    { key: 'one', grade: '1勝クラス', gradeKey: 'one', base: 67, purse: 11000000 },
    { key: 'two', grade: '2勝クラス', gradeKey: 'two', base: 75, purse: 22000000 },
    { key: 'three', grade: '3勝クラス', gradeKey: 'three', base: 81, purse: 36000000 },
    { key: 'open', grade: 'OP', gradeKey: 'open', base: 85, purse: 50000000 },
  ],
};
const PROGRAM_NAME_A = ['アオバ', 'キラメキ', 'シルバー', 'ゴールド', 'サクラ', 'ミナモ', 'ホシノ', 'カゼノ', 'ユメノ', 'アカツキ', 'ミドリ', 'ソラノ', 'ナギサ', 'ハルカゼ', 'ユキノ', 'ツキノ', 'ヒカリ', 'ルリイロ', 'ヤマブキ', 'シラユキ', 'カガヤキ', 'トキノ', 'ハヤテ', 'コハク'];
const PROGRAM_NAME_B = ['スター', 'ダッシュ', 'ブリーズ', 'ソング', 'クルーズ', 'ハート', 'アロー', 'クラウン', 'スピリット', 'ノート', 'キセキ', 'ロード', 'ベル', 'リーフ', 'ムーン', 'サン', 'リバー', 'パレス', 'エコー', 'フレア', 'シャイン', 'ホープ', 'ダイヤ', 'レガシー'];
const DIRT_NAME_A = ['サンダー', 'アイアン', 'ブラック', 'ゴールド', 'デザート', 'シルバー', 'ルビー', 'クリムゾン', 'ファイア', 'オアシス', 'スチール', 'ミッドナイト'];
const DIRT_NAME_B = ['キャニオン', 'マスタング', 'コマンド', 'ラッシュ', 'ホーク', 'バレット', 'リバー', 'タイフーン', 'プレッシャー', 'ブレイズ', 'ダスト', 'サンド'];

function fictionalRivalNames(seedText, surface = '芝') {
  const isDirt = surface === 'ダート';
  const poolA = isDirt ? DIRT_NAME_A : PROGRAM_NAME_A;
  const poolB = isDirt ? DIRT_NAME_B : PROGRAM_NAME_B;
  const names = [];
  for (let i = 0; i < 7; i++) {
    const a = poolA[tierHash(`${seedText}:a:${i}`) % poolA.length];
    const b = poolB[tierHash(`${seedText}:b:${i * 3 + 1}`) % poolB.length];
    names.push(`${a}${b}`);
  }
  return names;
}

const TURF_GRADED_RACES = [
  // ---- 2歳（10レース） ----
  // 函館2歳S枠
  {
    id: 'prog-2y-natsugumo', month: 7, minAge: 2, maxAge: 2, name: '夏雲ジュベナイルステークス', nameEn: 'NATSUGUMO JUVENILE STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 34000000,
    distance: 1200, course: '右', base: 70, tags: ['2歳', '短距離'],
    tagline: '北の夏空に若駒が集う1200m。',
    description: '7月の芝1200m・右回り。スタートとスピードがものを言う、夏の2歳スプリント重賞。',
  },
  // 新潟2歳S枠
  {
    id: 'prog-2y-shiokaze', month: 8, minAge: 2, maxAge: 2, name: '潮風ジュベナイルステークス', nameEn: 'SHIOKAZE JUVENILE STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 34000000,
    distance: 1600, course: '左', base: 71, tags: ['2歳', 'マイル'],
    tagline: '海風の吹くマイルで世代の一歩を刻む。',
    description: '8月の芝1600m・左回り。スピードと折り合いを試される、夏の2歳マイル重賞。',
  },
  // サウジアラビアRC枠
  {
    id: 'shurei-juvenile', month: 10, minAge: 2, maxAge: 2, name: '秋麗ジュベナイルステークス', nameEn: 'SHUREI JUVENILE STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 36000000,
    distance: 1600, course: '左', base: 72, tags: ['2歳', 'マイル'],
    tagline: '秋の気配が深まるマイルで将来性を競う。',
    description: '10月の芝1600m・左回り。世代の有力株が顔をそろえ、秋のマイル路線へ名乗りを上げる2歳GIII。',
  },
  // 京王杯2歳S枠
  {
    id: 'prog-2y-akibare', month: 11, minAge: 2, maxAge: 2, name: '秋晴ジュベナイルステークス', nameEn: 'AKIBARE JUVENILE STAKES', grade: 'GII', gradeKey: 'g2', firstPrize: 40000000,
    distance: 1400, course: '左', base: 75, tags: ['2歳', '短距離'],
    tagline: '秋晴れの1400mで快速自慢が激突。',
    description: '11月の芝1400m・左回り。スタートとスピード、終いの伸びを競う2歳スプリントGII。',
  },
  // デイリー杯2歳S枠
  {
    id: 'shimotsuki-juvenile', month: 11, minAge: 2, maxAge: 2, name: '霜月ジュベナイルステークス', nameEn: 'SHIMOTSUKI JUVENILE STAKES', grade: 'GII', gradeKey: 'g2', firstPrize: 40000000,
    distance: 1600, course: '右', base: 75, tags: ['2歳', 'マイル'],
    tagline: '晩秋のマイルで次代の主役が名乗りを上げる。',
    description: '11月の芝1600m・右回り。好位からの立ち回りと切れ味が問われる、2歳マイルGII。',
  },
  // 東スポ杯2歳S枠
  {
    id: 'prog-2y-momiji', month: 11, minAge: 2, maxAge: 2, name: '紅葉ジュベナイルステークス', nameEn: 'MOMIJI JUVENILE STAKES', grade: 'GII', gradeKey: 'g2', firstPrize: 40000000,
    distance: 1800, course: '左', base: 76, tags: ['2歳', 'マイル', '中距離'],
    tagline: '紅葉の1800mで王道ステップに挑む。',
    description: '11月の芝1800m・左回り。来春の大舞台を見据え、スピードとスタミナの兼備を確かめる2歳GII。',
  },
  // 京都2歳S枠
  {
    id: 'kyoraku-juvenile', month: 11, minAge: 2, maxAge: 2, name: '京洛ジュベナイルステークス', nameEn: 'KYORAKU JUVENILE STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 36000000,
    distance: 2000, course: '右', base: 73, tags: ['2歳', '中距離'],
    tagline: '古都の2000mで中距離の素質を試す。',
    description: '11月の芝2000m・右回り。折り合いと持続力を求められる、2歳中距離GIII。',
  },
  // 阪神JF枠
  {
    id: 'yukitsubaki-juvenile-fillies', month: 12, minAge: 2, maxAge: 2, name: '雪椿ジュベナイルフィリーズ', nameEn: 'YUKITSUBAKI JUVENILE FILLIES', grade: 'GI', gradeKey: 'g1', firstPrize: 75000000,
    distance: 1600, course: '右', base: 80, sexRestriction: '牝', tags: ['2歳', '牝馬限定', 'マイル'],
    tagline: '2歳牝馬の頂点を決める冬のマイル。',
    description: '12月の芝1600m・右回り。スピードと切れ味、そして立ち回りを競う2歳牝馬限定GI。',
  },
  // ホープフルS枠
  {
    id: 'prog-2y-fuyuboshi', month: 12, minAge: 2, maxAge: 2, name: '冬星ジュベナイルステークス', nameEn: 'FUYUBOSHI JUVENILE STAKES', grade: 'GI', gradeKey: 'g1', firstPrize: 80000000,
    distance: 2000, course: '右', base: 81, tags: ['2歳', '中距離'],
    tagline: '一年の締めくくり、2000mで2歳王者を決める。',
    description: '12月の芝2000m・右回り。スタミナと精神力が試される、2歳中距離GIの頂上決戦。',
  },

  // ---- 3歳（20レース） ----
  // シンザン記念枠
  {
    id: 'baika-stakes', month: 1, minAge: 3, maxAge: 3, name: '梅香ステークス', nameEn: 'BAIKA STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 40000000,
    distance: 1600, course: '右', base: 78, tags: ['3歳', 'マイル'],
    tagline: '新春のマイルでクラシック候補が始動。',
    description: '1月の芝1600m・右回り。冬を越えて逞しさを増した3歳馬が、春の王道へ第一歩を踏み出すGIII。',
  },
  // 京成杯枠
  {
    id: 'kangetsu-stakes', month: 1, minAge: 3, maxAge: 3, name: '寒月ステークス', nameEn: 'KANGETSU STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 40000000,
    distance: 2000, course: '右', base: 78, tags: ['3歳', '中距離'],
    tagline: '寒空の2000mでクラシックへ名乗り。',
    description: '1月の芝2000m・右回り。スタミナと折り合いを確かめる、3歳中距離GIIIの新春ステップ。',
  },
  // クイーンC枠
  {
    id: 'prog-akibare-mile', month: 2, minAge: 3, maxAge: 3, name: '雪晴ステークス', nameEn: 'YUKIBARE STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 38000000,
    distance: 1600, course: '左', base: 78, sexRestriction: '牝', tags: ['3歳', '牝馬限定', 'マイル'],
    tagline: '冬晴れのマイルで牝馬クラシックへ前進。',
    description: '2月の芝1600m・左回り。スピードと立ち回りを競う3歳牝馬限定GIII。',
  },
  // 共同通信杯枠
  {
    id: 'yukima-stakes', month: 2, minAge: 3, maxAge: 3, name: '雪間ステークス', nameEn: 'YUKIMA STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 41000000,
    distance: 1800, course: '左', base: 79, tags: ['3歳', 'マイル'],
    tagline: '雪解け間近の1800mで王道ステップを踏む。',
    description: '2月の芝1800m・左回り。スピードと持続力のバランスが問われる3歳GIII。',
  },
  // チューリップ賞枠
  {
    id: 'hanadayori-sho', month: 3, minAge: 3, maxAge: 3, name: '花便り賞', nameEn: 'HANADAYORI SHO', grade: 'GII', gradeKey: 'g2', firstPrize: 52000000,
    distance: 1600, course: '右', base: 81, sexRestriction: '牝', tags: ['3歳', '牝馬限定', 'マイル'],
    tagline: '春の訪れを告げる牝馬マイル前哨戦。',
    description: '3月の芝1600m・右回り。桜の舞台へ向け、スピードと切れ味を磨く3歳牝馬限定GII。',
  },
  // 弥生賞枠
  {
    id: 'wakaba-taisho', month: 3, minAge: 3, maxAge: 3, name: '若葉大賞', nameEn: 'WAKABA TAISHO', grade: 'GII', gradeKey: 'g2', firstPrize: 54000000,
    distance: 2000, course: '右', base: 82, tags: ['3歳', '中距離'],
    tagline: '若葉芽吹く2000mでクラシックへ弾み。',
    description: '3月の芝2000m・右回り。王道の中距離路線を歩む3歳馬が、総合力を試すGII。',
  },
  // ファルコンS枠
  {
    id: 'haruhayate-stakes', month: 3, minAge: 3, maxAge: 3, name: '春疾風ステークス', nameEn: 'HARUHAYATE STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 38000000,
    distance: 1400, course: '左', base: 78, tags: ['3歳', '短距離'],
    tagline: '春のスパート戦、1400mで快速を競う。',
    description: '3月の芝1400m・左回り。スタートダッシュと直線の切れ味が勝敗を分ける3歳短距離GIII。',
  },
  // 桜花賞枠
  {
    id: 'filly-sprint-crown', month: 4, minAge: 3, maxAge: 3, name: '花霞賞', nameEn: 'HANAKASUMI SHO', grade: 'GI', gradeKey: 'g1', firstPrize: 140000000,
    distance: 1600, course: '右', base: 80, sexRestriction: '牝', tags: ['牝馬限定', '牝馬三冠', 'クラシック', 'マイル'], series: 'fillyTriple',
    condition: '3歳牝馬限定', salt: 22,
    tagline: '春のマイル女王を決める牝馬クラシック第一戦。',
    description: '4月の芝1600m・右回り。スピードと切れ味、立ち回りの巧拙がぶつかり合う3歳牝馬GI。',
    rivals: ['サクラフブキ', 'ミライノホープ', 'アオバノキセキ', 'スイートベル', 'ルリイロブリーズ', 'ハルカゼソング', 'ミナモノート'],
  },
  // 皐月賞枠
  {
    id: 'satsuki-sho', month: 4, minAge: 3, maxAge: 3, name: '春嵐賞', nameEn: 'SHUNRAN SHO', grade: 'GI', gradeKey: 'g1', firstPrize: 200000000,
    distance: 2000, course: '右', base: 81, tags: ['クラシック', '三冠', '中距離'], series: 'classic',
    condition: '3歳・GI', salt: 2,
    tagline: '三冠の第一関門。世代の頂点へ、2000mの決戦。',
    description: '4月の芝2000m・右回り。スピードと立ち回り、勝負根性のすべてが問われるクラシック初戦。',
    rivals: ['レッドスピリット', 'アオバノホープ', 'サクラインスパイア', 'ゴールドテンペスト', 'シルバークラウン', 'ミッドナイトサン', 'ノーブルブレイズ'],
  },
  // ニュージーランドT枠
  {
    id: 'shunyo-taisho', month: 4, minAge: 3, maxAge: 3, name: '春陽大賞', nameEn: 'SHUNYO TAISHO', grade: 'GII', gradeKey: 'g2', firstPrize: 54000000,
    distance: 1600, course: '右', base: 81, tags: ['3歳', 'マイル'],
    tagline: '春のマイルで王道マイル路線へ名乗り。',
    description: '4月の芝1600m・右回り。世代の快速馬が集い、スピードと切れ味を競う3歳マイルGII。',
  },
  // フローラS枠
  {
    id: 'hanazono-taisho', month: 4, minAge: 3, maxAge: 3, name: '花園大賞', nameEn: 'HANAZONO TAISHO', grade: 'GII', gradeKey: 'g2', firstPrize: 52000000,
    distance: 2000, course: '左', base: 81, sexRestriction: '牝', tags: ['3歳', '牝馬限定', '中距離'],
    tagline: '花園の2000mで牝馬クラシック最後の扉を開く。',
    description: '4月の芝2000m・左回り。スタミナと持続力を試される、3歳牝馬限定GII。',
  },
  // オークス枠
  {
    id: 'filly-middle-crown', month: 5, minAge: 3, maxAge: 3, name: '白百合大賞', nameEn: 'SHIRAYURI GRAND PRIX', grade: 'GI', gradeKey: 'g1', firstPrize: 150000000,
    distance: 2400, course: '左', base: 82, sexRestriction: '牝', tags: ['牝馬限定', '牝馬三冠', 'クラシック', '中距離'], series: 'fillyTriple',
    condition: '3歳牝馬限定', salt: 23,
    tagline: '牝馬クラシック第二戦。2400mで二冠を狙う。',
    description: '5月の芝2400m・左回り。スタミナと切れ味、精神力が試される3歳牝馬の大一番。',
    rivals: ['ミルキーウェイ', 'ステラドリーム', 'カゼマチグサ', 'シエルブルー', 'オーロラベル', 'スノウドロップ', 'トパーズソング'],
  },
  // 日本ダービー枠
  {
    id: 'tokyo-yushun', month: 5, minAge: 3, maxAge: 3, name: '碧波大賞', nameEn: 'HEKIHA GRAND PRIX', grade: 'GI', gradeKey: 'g1', firstPrize: 300000000,
    distance: 2400, course: '左', base: 84, tags: ['クラシック', '三冠', '中距離'], series: 'classic',
    condition: '3歳・GI', salt: 3,
    tagline: '世代の頂点を決める2400m。三冠の第二関門。',
    description: '5月の芝2400m・左回り。スタミナと切れ味、精神力のすべてが試される3歳クラシック最高峰。',
    rivals: ['アドマイヤスカイ', 'トウショウレジェンド', 'ダークインパクト', 'ホワイトフェニックス', 'サンライズソブリン', 'ブルーグラス', 'キングオブターフ'],
  },
  // ラジオNIKKEI賞枠
  {
    id: 'prog-aoba-sprint', month: 7, minAge: 3, maxAge: 3, name: '青葉ステークス', nameEn: 'AOBA STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 39000000,
    distance: 1800, course: '右', base: 79, tags: ['3歳', 'マイル'],
    tagline: '初夏の1800mで夏クラシックへの切符を争う。',
    description: '7月の芝1800m・右回り。スピードと持続力を兼ね備えた3歳馬が集う、夏のハンデ重賞の登竜門。',
  },
  // ローズS枠
  {
    id: 'akizakura-taisho', month: 9, minAge: 3, maxAge: 3, name: '秋桜大賞', nameEn: 'AKIZAKURA TAISHO', grade: 'GII', gradeKey: 'g2', firstPrize: 52000000,
    distance: 1800, course: '右', base: 82, sexRestriction: '牝', tags: ['3歳', '牝馬限定', 'マイル'],
    tagline: '秋桜咲く1800mで牝馬三冠最終戦へ。',
    description: '9月の芝1800m・右回り。スピードと立ち回りを磨き、秋の牝馬三冠へ挑む3歳牝馬限定GII。',
  },
  // 神戸新聞杯枠
  {
    id: 'prog-tsukimi-middle', month: 9, minAge: 3, maxAge: 3, name: '月見ステークス', nameEn: 'TSUKIMI STAKES', grade: 'GII', gradeKey: 'g2', firstPrize: 54000000,
    distance: 2400, course: '右', base: 83, tags: ['3歳', '中距離'],
    tagline: '中秋の2400mで菊の舞台へ最後の調整。',
    description: '9月の芝2400m・右回り。スタミナと折り合いを確かめ、秋の大一番へ向かう3歳GII。',
  },
  // 秋華賞枠
  {
    id: 'filly-autumn-crown', month: 10, minAge: 3, maxAge: 3, name: '秋沙賞', nameEn: 'SHUSA SHO', grade: 'GI', gradeKey: 'g1', firstPrize: 110000000,
    distance: 2000, course: '右', base: 84, sexRestriction: '牝', tags: ['牝馬限定', '牝馬三冠', 'クラシック', '中距離'], series: 'fillyTriple',
    condition: '3歳牝馬限定', salt: 24,
    tagline: '牝馬クラシック最終戦。秋の女王を決める2000m。',
    description: '10月の芝2000m・右回り。スピードと持続力、勝負根性がぶつかり合う3歳牝馬三冠の最終関門。',
    rivals: ['ミスティックムーン', 'チェリーブロッサム', 'カガヤキロード', 'シルバーホープ', 'アサギリ', 'トパーズソング', 'エメラルドサンド'],
  },
  // 菊花賞枠
  {
    id: 'kikka-sho', month: 10, minAge: 3, maxAge: 3, name: '秋嶺賞', nameEn: 'SHUREI SHO', grade: 'GI', gradeKey: 'g1', firstPrize: 200000000,
    distance: 3000, course: '右', base: 85, tags: ['クラシック', '三冠', '長距離'], series: 'classic',
    condition: '3歳・GI', salt: 4,
    tagline: '三冠の最終関門。3000mの長距離決戦。',
    description: '10月の芝3000m・右回り。スタミナと折り合い、長く続く末脚が勝敗を分けるクラシック最終戦。',
    rivals: ['オルフェノキセキ', 'タイガーシャイン', 'ブラックダイヤモンド', 'ロイヤルアロー', 'ステイゴールド', 'ブルームーン', 'グランドスピリット'],
  },

  // ---- 古馬（34レース） ----
  // 中山金杯枠
  {
    id: 'wakamatsu-stakes', month: 1, minAge: 4, maxAge: 7, name: '若松ステークス', nameEn: 'WAKAMATSU STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 45000000,
    distance: 2000, course: '右', base: 84, tags: ['古馬', '中距離'],
    tagline: '新春の2000mで古馬の新たな一年が始まる。',
    description: '1月の芝2000m・右回り。スピードと持続力、立ち回りを競う新春の古馬GIII。',
  },
  // 京都金杯枠
  {
    id: 'prog-kanbai-mile', month: 1, minAge: 4, maxAge: 7, name: '寒梅ステークス', nameEn: 'KANBAI STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 43000000,
    distance: 1600, course: '右', base: 84, tags: ['古馬', 'マイル'],
    tagline: '寒梅香るマイルで古馬マイル路線が始動。',
    description: '1月の芝1600m・右回り。スピードと切れ味、そして立ち回りが問われる新春の古馬マイルGIII。',
  },
  // 日経新春杯枠
  {
    id: 'prog-shinshun-cup', month: 1, minAge: 4, maxAge: 7, name: '新春金杯', nameEn: 'SHINSHUN KINHAI', grade: 'GII', gradeKey: 'g2', firstPrize: 60000000,
    distance: 2400, course: '右', base: 87, tags: ['古馬', '中距離'],
    tagline: '新春の2400mで古馬中距離の実力馬が激突。',
    description: '1月の芝2400m・右回り。スタミナと持続力を試される、年明け最初の古馬中距離GII。',
  },
  // シルクロードS枠
  {
    id: 'prog-yukidoke-sprint', month: 2, minAge: 4, maxAge: 7, name: '雪解ステークス', nameEn: 'YUKIDOKE STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 41000000,
    distance: 1200, course: '右', base: 84, tags: ['古馬', '短距離'],
    tagline: '雪解けの1200mで快速自慢が顔をそろえる。',
    description: '2月の芝1200m・右回り。スタートダッシュと押し切りを競う古馬スプリントGIII。',
  },
  // 高松宮記念枠
  {
    id: 'prog-hayate-sprint', month: 3, minAge: 4, maxAge: 7, name: '疾風ステークス', nameEn: 'HAYATE STAKES', grade: 'GI', gradeKey: 'g1', firstPrize: 170000000,
    distance: 1200, course: '左', base: 89, tags: ['古馬', '短距離', '古馬王道'],
    tagline: '春を告げる1200m、全国の快速馬が頂点を争う。',
    description: '3月の芝1200m・左回り。スピードとスタート、直線の押し切りが問われる古馬スプリントGI。',
  },
  // 中山記念枠
  {
    id: 'prog-risshun-kinen', month: 3, minAge: 4, maxAge: 7, name: '立春記念', nameEn: 'RISSHUN KINEN', grade: 'GII', gradeKey: 'g2', firstPrize: 63000000,
    distance: 1800, course: '右', base: 87, tags: ['古馬', 'マイル'],
    tagline: '春の1800mで古馬の実力と総合力を試す。',
    description: '3月の芝1800m・右回り。スピードと持続力、立ち回りの巧拙が問われる古馬GII。',
  },
  // 金鯱賞枠
  {
    id: 'prog-wakakusa-kinen', month: 3, minAge: 4, maxAge: 7, name: '若草記念', nameEn: 'WAKAKUSA KINEN', grade: 'GII', gradeKey: 'g2', firstPrize: 60000000,
    distance: 2000, course: '左', base: 87, tags: ['古馬', '中距離'],
    tagline: '春の2000mで中距離路線の主役が名乗り。',
    description: '3月の芝2000m・左回り。スピードと持続力を競う、春の中距離GII。',
  },
  // 阪神大賞典枠
  {
    id: 'prog-minazuki-middle', month: 3, minAge: 4, maxAge: 7, name: '春霞大賞', nameEn: 'HARUGASUMI GRAND PRIX', grade: 'GII', gradeKey: 'g2', firstPrize: 67000000,
    distance: 3000, course: '右', base: 87, tags: ['古馬', '長距離'],
    tagline: '霞む3000mで古馬長距離の底力を確かめる。',
    description: '3月の芝3000m・右回り。スタミナと折り合いが問われる、春の長距離GII。',
  },
  // 日経賞枠
  {
    id: 'prog-natsuowari-long', month: 3, minAge: 4, maxAge: 7, name: '春嶺賞', nameEn: 'SHUNREI SHO', grade: 'GII', gradeKey: 'g2', firstPrize: 60000000,
    distance: 2500, course: '右', base: 87, tags: ['古馬', '長距離'],
    tagline: '春の2500mで長距離路線の実力馬が集う。',
    description: '3月の芝2500m・右回り。スタミナと持続力を競う、春の長距離GII。',
  },
  // 大阪杯枠
  {
    id: 'osaka-hai', month: 4, minAge: 4, maxAge: 7, name: '浪速王座', nameEn: 'NANIWA KING', grade: 'GI', gradeKey: 'g1', firstPrize: 300000000,
    distance: 2000, course: '右', base: 88, tags: ['古馬王道', '中距離'],
    condition: '4歳以上', salt: 5,
    tagline: '春の古馬中距離王決定戦。',
    description: '4月の芝2000m・右回り。スピードと持続力、立ち回りのうまさが問われる古馬中距離GI。',
    rivals: ['ロードオブスカイ', 'サンライズエッジ', 'カフェノワール', 'インペリアルスター', 'メジロブリーズ', 'ダノンファントム', 'ヒカリノカケラ'],
  },
  // マイラーズC枠
  {
    id: 'hanameguri-sho', month: 4, minAge: 4, maxAge: 7, name: '花巡り賞', nameEn: 'HANAMEGURI SHO', grade: 'GII', gradeKey: 'g2', firstPrize: 62000000,
    distance: 1600, course: '右', base: 87, tags: ['古馬', 'マイル'],
    tagline: '花の季節のマイルで古馬マイラーが集う。',
    description: '4月の芝1600m・右回り。スピードと切れ味、立ち回りが問われる古馬マイルGII。',
  },
  // ダービー卿CT枠
  {
    id: 'prog-hanashin-sprint', month: 4, minAge: 4, maxAge: 7, name: '花信ステークス', nameEn: 'HANASHIN STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 43000000,
    distance: 1600, course: '右', base: 84, tags: ['古馬', 'マイル'],
    tagline: '花信の便りとともに古馬マイルの争いが開幕。',
    description: '4月の芝1600m・右回り。スピードと持続力、直線の押し比べが問われる古馬マイルGIII。',
  },
  // 天皇賞（春）枠
  {
    id: 'tenno-sho-spring', month: 5, minAge: 4, maxAge: 7, name: '天翔賞', nameEn: 'TENSHO SHO', grade: 'GI', gradeKey: 'g1', firstPrize: 300000000,
    distance: 3200, course: '右', base: 89, tags: ['古馬王道', '長距離'],
    condition: '4歳以上', salt: 6,
    tagline: '3200m、古馬長距離の最高峰。',
    description: '5月の芝3200m・右回り。圧倒的なスタミナと折り合いが求められる古馬長距離GI。',
    rivals: ['テンペストソング', 'シルバーレガシー', 'グランドホライズン', 'フジノキセキ', 'ゴールドストリーム', 'アサギリボス', 'ブラックパール'],
  },
  // ヴィクトリアマイル枠
  {
    id: 'kunpu-queen-sho', month: 5, minAge: 4, maxAge: 7, name: '薫風女王賞', nameEn: 'KUNPU QUEEN SHO', grade: 'GI', gradeKey: 'g1', firstPrize: 150000000,
    distance: 1600, course: '左', base: 87, sexRestriction: '牝', tags: ['古馬', '牝馬限定', 'マイル', '古馬王道'],
    tagline: '薫風のマイルで古馬牝馬の頂点を決める。',
    description: '5月の芝1600m・左回り。スピードと切れ味、立ち回りを競う古馬牝馬限定GI。',
  },
  // 京王杯SC枠
  {
    id: 'prog-shinryoku-mile', month: 5, minAge: 4, maxAge: 7, name: '新緑ステークス', nameEn: 'SHINRYOKU STAKES', grade: 'GII', gradeKey: 'g2', firstPrize: 59000000,
    distance: 1400, course: '左', base: 87, tags: ['古馬', '短距離'],
    tagline: '新緑の1400mで快速自慢が激突。',
    description: '5月の芝1400m・左回り。スピードとスタート、直線の切れ味を競う古馬スプリントGII。',
  },
  // エプソムC枠
  {
    id: 'prog-harukaze-mile', month: 5, minAge: 4, maxAge: 7, name: '春風ステークス', nameEn: 'HARUKAZE STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 42000000,
    distance: 1800, course: '左', base: 84, tags: ['古馬', 'マイル'],
    tagline: '春風薫る1800mで古馬の総合力を試す。',
    description: '5月の芝1800m・左回り。スピードと持続力、立ち回りの巧拙が問われる古馬GIII。',
  },
  // 安田記念枠
  {
    id: 'prog-konpeki-mile', month: 6, minAge: 3, maxAge: 7, name: '紺碧マイルステークス', nameEn: 'KONPEKI MILE STAKES', grade: 'GI', gradeKey: 'g1', firstPrize: 180000000,
    distance: 1600, course: '左', base: 89, tags: ['マイル', '古馬王道'],
    tagline: '初夏のマイルで現役最強マイラーを決める。',
    description: '6月の芝1600m・左回り。スピードと切れ味、立ち回りのすべてが試されるマイルGI。',
  },
  // 宝塚記念枠
  {
    id: 'takarazuka-kinen', month: 6, minAge: 3, maxAge: 7, name: '渚宝冠', nameEn: 'NAGISA HOKAN', grade: 'GI', gradeKey: 'g1', firstPrize: 300000000,
    distance: 2200, course: '右', base: 89, tags: ['古馬王道', '中距離'],
    condition: '3歳以上', salt: 7,
    tagline: '上半期の総決算。ファン投票で選ばれる古馬の祭典。',
    description: '6月の芝2200m・右回り。総合力と展開対応力が試される、上半期の頂上決戦。',
    rivals: ['キングスカイ', 'ミラクルロード', 'サクラテンペスト', 'ロイヤルブルー', 'オーロラナイト', 'スピードマスター', 'レインボーアーチ'],
  },
  // 白波ステークス枠（サマースプリントシリーズ）
  {
    id: 'prog-shiranami-sprint', month: 7, minAge: 3, maxAge: 7, name: '白波ステークス', nameEn: 'SHIRANAMI STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 41000000,
    distance: 1200, course: '左', base: 84, tags: ['短距離'], series: 'summerSprint',
    tagline: '白波立つ夏の1200m、快速馬が夏の頂点を争う。',
    description: '7月の芝1200m・左回り。スタートとスピード、押し切りを競う夏のスプリントGIII。',
  },
  // 七夕賞枠
  {
    id: 'prog-natsugumo-mile', month: 7, minAge: 3, maxAge: 7, name: '夏雲ステークス', nameEn: 'NATSUGUMO STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 41000000,
    distance: 2000, course: '右', base: 85, tags: ['中距離'],
    tagline: '七夕の2000mで夏の中距離戦が開幕。',
    description: '7月の芝2000m・右回り。スピードと持続力、立ち回りが問われる夏のGIII。',
  },
  // 関屋記念枠
  {
    id: 'prog-hoshimatsuri-mile', month: 7, minAge: 3, maxAge: 7, name: '星祭ステークス', nameEn: 'HOSHIMATSURI STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 41000000,
    distance: 1600, course: '左', base: 84, tags: ['マイル'],
    tagline: '星祭の夜空の下、夏のマイル戦が熱を帯びる。',
    description: '7月の芝1600m・左回り。スピードと切れ味を競う、夏のマイルGIII。',
  },
  // キーンランドC枠
  {
    id: 'prog-shiokaze-sprint', month: 8, minAge: 3, maxAge: 7, name: '潮風ステークス', nameEn: 'SHIOKAZE STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 41000000,
    distance: 1200, course: '右', base: 84, tags: ['短距離'], series: 'summerSprint',
    tagline: '潮風の1200mで夏のスプリント王が決まる。',
    description: '8月の芝1200m・右回り。スタートとスピード、押し切りを競う夏のスプリントGIII。',
  },
  // 札幌記念枠
  {
    id: 'prog-seika-middle', month: 8, minAge: 3, maxAge: 7, name: '盛夏ステークス', nameEn: 'SEIKA STAKES', grade: 'GII', gradeKey: 'g2', firstPrize: 70000000,
    distance: 2000, course: '右', base: 87, tags: ['中距離'],
    tagline: '盛夏の2000mに実力馬が集う真夏のGII。',
    description: '8月の芝2000m・右回り。スピードとスタミナ、総合力が試される夏のGII。',
  },
  // セントウルS枠
  {
    id: 'tsukishiro-stakes', month: 9, minAge: 3, maxAge: 7, name: '月白ステークス', nameEn: 'TSUKISHIRO STAKES', grade: 'GII', gradeKey: 'g2', firstPrize: 59000000,
    distance: 1200, course: '右', base: 86, tags: ['短距離'], series: 'summerSprint',
    tagline: '月白の秋空へ、スプリント戦線が本格始動。',
    description: '9月の芝1200m・右回り。秋のスプリント戦線へ向け、快速馬がスピードを磨くGII。',
  },
  // スプリンターズS枠
  {
    id: 'prog-akibare-sprint', month: 9, minAge: 3, maxAge: 7, name: '秋嵐ステークス', nameEn: 'SHURAN STAKES', grade: 'GI', gradeKey: 'g1', firstPrize: 170000000,
    distance: 1200, course: '右', base: 89, tags: ['短距離', '古馬王道'],
    tagline: '秋の嵐を呼ぶ1200m、最速馬が頂点を争う。',
    description: '9月の芝1200m・右回り。スピードとスタート、押し切りの技術が問われる秋のスプリントGI。',
  },
  // 毎日王冠枠
  {
    id: 'prog-momiji-mile', month: 10, minAge: 3, maxAge: 7, name: '紅葉ステークス', nameEn: 'MOMIJI STAKES', grade: 'GII', gradeKey: 'g2', firstPrize: 67000000,
    distance: 1800, course: '左', base: 88, tags: ['マイル', '中距離'],
    tagline: '紅葉の1800mで秋の古馬王道路線が始動。',
    description: '10月の芝1800m・左回り。スピードと持続力、立ち回りを競う秋のGII。',
  },
  // 京都大賞典枠
  {
    id: 'prog-kinshu-middle', month: 10, minAge: 3, maxAge: 7, name: '錦秋ステークス', nameEn: 'KINSHU STAKES', grade: 'GII', gradeKey: 'g2', firstPrize: 67000000,
    distance: 2400, course: '右', base: 88, tags: ['中距離'],
    tagline: '錦秋の2400mで秋の長距離路線へ弾み。',
    description: '10月の芝2400m・右回り。スタミナと持続力、総合力が問われる秋のGII。',
  },
  // 天皇賞（秋）枠
  {
    id: 'tenno-sho-autumn', month: 10, minAge: 3, maxAge: 7, name: '秋空王座', nameEn: 'SHUKU KING', grade: 'GI', gradeKey: 'g1', firstPrize: 300000000,
    distance: 2000, course: '左', base: 91, tags: ['古馬王道', '中距離'],
    condition: '3歳以上', salt: 8,
    tagline: '秋の古馬王座決定戦。2000mの頂上決戦。',
    description: '10月の芝2000m・左回り。スピード、切れ味、精神力のすべてが試される秋の古馬GI。',
    rivals: ['アストラルノヴァ', 'ゴールデンフェニックス', 'ロードカイザー', 'シルクロード', 'グランパルス', 'ダークムーン', 'セレスティア'],
  },
  // エリザベス女王杯枠
  {
    id: 'shiragiku-queen-sho', month: 11, minAge: 3, maxAge: 7, name: '白菊女王賞', nameEn: 'SHIRAGIKU QUEEN SHO', grade: 'GI', gradeKey: 'g1', firstPrize: 150000000,
    distance: 2200, course: '右', base: 88, sexRestriction: '牝', tags: ['牝馬限定', '中距離'],
    tagline: '白菊の季節、2200mで秋の牝馬女王を決める。',
    description: '11月の芝2200m・右回り。スピードとスタミナ、勝負根性が問われる古馬牝馬限定GI。',
  },
  // マイルCS枠
  {
    id: 'prog-banshu-middle', month: 11, minAge: 3, maxAge: 7, name: '晩秋ステークス', nameEn: 'BANSHU STAKES', grade: 'GI', gradeKey: 'g1', firstPrize: 180000000,
    distance: 1600, course: '右', base: 89, tags: ['マイル', '古馬王道'],
    tagline: '晩秋のマイルで最強マイラーが頂点を決める。',
    description: '11月の芝1600m・右回り。スピードと切れ味、立ち回りを競う秋のマイルGI。',
  },
  // ジャパンC枠
  {
    id: 'japan-cup', month: 11, minAge: 3, maxAge: 7, name: '蒼海大賞', nameEn: 'SOKAI GRAND PRIX', grade: 'GI', gradeKey: 'g1', firstPrize: 500000000,
    distance: 2400, course: '左', base: 92, tags: ['古馬王道', '中距離'],
    condition: '3歳以上', salt: 9,
    tagline: '世界の強豪が集う2400m。',
    description: '11月の芝2400m・左回り。国内外の強豪が激突する、秋の国際GI。',
    rivals: ['アルマンドール', 'サンライズクラウン', 'トパーズスター', 'ホワイトナイト', 'ミスターゼファー', 'ブリリアントロード', 'ブルーサファイア'],
  },
  // ステイヤーズS枠
  {
    id: 'prog-saibo-middle', month: 12, minAge: 3, maxAge: 7, name: '冬至ステークス', nameEn: 'TOJI STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 43000000,
    distance: 3600, course: '右', base: 84, tags: ['長距離'],
    tagline: '冬至の3600m、一年を締める長距離の力比べ。',
    description: '12月の芝3600m・右回り。スタミナと折り合いの極限を試す、冬の長距離GIII。',
  },
  // ターコイズS枠
  {
    id: 'prog-fuyuboshi-mile', month: 12, minAge: 3, maxAge: 7, name: '冬星ステークス', nameEn: 'FUYUBOSHI STAKES', grade: 'GIII', gradeKey: 'g3', firstPrize: 38000000,
    distance: 1600, course: '右', base: 84, sexRestriction: '牝', tags: ['牝馬限定', 'マイル'],
    tagline: '冬の星空の下、牝馬マイルの頂点を争う。',
    description: '12月の芝1600m・右回り。スピードと切れ味、立ち回りを競う冬の牝馬限定GIII。',
  },
  // 阪神C枠
  {
    id: 'prog-kogarashi-sprint', month: 12, minAge: 3, maxAge: 7, name: '木枯ステークス', nameEn: 'KOGARASHI STAKES', grade: 'GII', gradeKey: 'g2', firstPrize: 60000000,
    distance: 1400, course: '右', base: 87, tags: ['短距離'],
    tagline: '木枯らし吹く1400mで一年のスプリント総決算。',
    description: '12月の芝1400m・右回り。スタートとスピード、直線の押し比べが問われる冬のスプリントGII。',
  },
  // 有馬記念枠
  {
    id: 'arima-kinen', month: 12, minAge: 3, maxAge: 7, name: '歳暮大賞', nameEn: 'SAIBO GRAND PRIX', grade: 'GI', gradeKey: 'g1', firstPrize: 500000000,
    distance: 2500, course: '右', base: 92, tags: ['古馬王道', '長距離'],
    condition: '3歳以上', salt: 10,
    tagline: '一年の締めくくり。中山2500mのグランプリ。',
    description: '12月の芝2500m・右回り。スタミナと勝負根性、一年の集大成が問われる古馬GI。',
    rivals: ['オルフェウス', 'グランドクロス', 'サクラユウシャ', 'ロイヤルストーム', 'ノースウインド', 'ゴールドラッシュ', 'スカイハイ'],
  },
];

for (let i = 0; i < TURF_GRADED_RACES.length; i++) {
  const def = TURF_GRADED_RACES[i];
  const gradeKey = String(def.gradeKey || 'g1').toLowerCase();
  const purse = def.purse ?? def.firstPrize ?? 0;
  const ageText = def.minAge === def.maxAge ? `${def.minAge}歳` : `${def.minAge}歳以上`;
  const condition = def.condition || `${ageText}${def.sexRestriction === '牝' ? '牝馬限定' : ''}・${def.grade}`;
  RACES.push(makeCalendarRace({
    ...def,
    surface: '芝',
    optional: true,
    program: true,
    condition,
    course: def.course || '右',
    theme: def.theme || (gradeKey === 'g1' || gradeKey === 'g2' ? 'golden' : 'day'),
    postTime: def.postTime || (gradeKey === 'g1' ? '15:40' : '14:50'),
    purse,
    salt: def.salt ?? (40 + i),
    rivals: def.rivals || fictionalRivalNames(def.id, def.surface || '芝'),
  }));
}

// ---------------------------------------------------------------------------
// ワールドスター騎手招待（8月OP特別）／オリジナル招待騎手
// OP特別のため重賞制覇コレクションには含めない。出走時に脚質相性を加味して
// 各馬へ招待騎手を配し、控えめな計算補正だけを加える。
// ---------------------------------------------------------------------------
export const JOCKEY_INVITATIONAL_RACE_IDS = Object.freeze([
  'world-jockeys-sprint',
  'world-jockeys-middle',
]);

export const INVITED_JOCKEYS = Object.freeze([
  {
    id: 'inv-valente', name: 'ルカ・ヴァレンテ', region: '欧州', fitStyles: Object.freeze(['逃げ', '先行']),
    note: '欧州の快速馬を手綱さばきで導くスプリント巧者。',
    bonus: Object.freeze({ ability: 0.0008, start: 0.0026, kickMul: 1.0 }),
  },
  {
    id: 'inv-winslow', name: 'ノア・ウィンスロー', region: '北米', fitStyles: Object.freeze(['先行', '差し']),
    note: '好位取りと立ち回りに定評のある北米の実力派。',
    bonus: Object.freeze({ ability: 0.0010, start: 0.0012, kickMul: 1.0 }),
  },
  {
    id: 'inv-marquez', name: 'エリオ・マルケス', region: '南米', fitStyles: Object.freeze(['差し', '追込']),
    note: '直線で鋭く脚を伸ばすラテンの末脚職人。',
    bonus: Object.freeze({ ability: 0.0008, start: 0, kickMul: 1.03 }),
  },
  {
    id: 'inv-leonard', name: 'カイ・レナード', region: '大洋州', fitStyles: Object.freeze(['逃げ', '差し']),
    note: '前後どちらでもリズムを崩さない大洋州の若き名手。',
    bonus: Object.freeze({ ability: 0.0007, start: 0.0022, kickMul: 1.0 }),
  },
  {
    id: 'inv-ferrer', name: 'ダリオ・フェレル', region: '欧州', fitStyles: Object.freeze(['追込', '差し']),
    note: '後方から一瞬の脚を引き出す欧州の追込巧者。',
    bonus: Object.freeze({ ability: 0.0008, start: 0, kickMul: 1.035 }),
  },
  {
    id: 'inv-ardi', name: 'セナ・アルディ', region: '中東', fitStyles: Object.freeze(['先行', '追込']),
    note: '勝負所の判断が鋭く、しぶとく脚を使える中東の俊腕。',
    bonus: Object.freeze({ ability: 0.0009, start: 0.0012, kickMul: 1.015 }),
  },
  {
    id: 'inv-castel', name: 'ミロ・カステル', region: '欧州', fitStyles: Object.freeze(['逃げ', '追込']),
    note: '思い切りのいい騎乗で流れを変える欧州の気鋭。',
    bonus: Object.freeze({ ability: 0.0011, start: 0, kickMul: 1.0 }),
  },
  {
    id: 'inv-sorel', name: 'アヤ・ソレル', region: '北米', fitStyles: Object.freeze(['差し', '先行']),
    note: '折り合いと終いの集中力を兼ね備えた北米の新星。',
    bonus: Object.freeze({ ability: 0.0009, start: 0, kickMul: 1.02 }),
  },
]);

const JOCKEY_INVITATIONAL_RACES = [
  {
    id: 'world-jockeys-sprint', month: 8, minAge: 3, maxAge: 7, surface: '芝',
    name: 'ワールドスター騎手招待（短距離）', nameEn: 'WORLD STARS JOCKEY INVITATIONAL (SPRINT)',
    grade: 'OP', gradeKey: 'open', distance: 1200, course: '左', base: 85,
    purse: 70000000, tags: ['短距離', '騎手招待'], condition: '3歳以上・OP',
    invitationJockeys: true,
    tagline: '世界の名手が集う夏の1200m招待競走。',
    description: '8月の芝1200m・左回り。海外・招待騎手が各馬に配され、スピードと立ち回りを競うOP特別。',
  },
  {
    id: 'world-jockeys-middle', month: 8, minAge: 3, maxAge: 7, surface: '芝',
    name: 'ワールドスター騎手招待（中距離）', nameEn: 'WORLD STARS JOCKEY INVITATIONAL (MIDDLE)',
    grade: 'OP', gradeKey: 'open', distance: 2000, course: '右', base: 85,
    purse: 70000000, tags: ['中距離', '騎手招待'], condition: '3歳以上・OP',
    invitationJockeys: true,
    tagline: '世界の名手が腕を競う夏の2000m招待競走。',
    description: '8月の芝2000m・右回り。海外・招待騎手が各馬に配され、スピードと持続力を競うOP特別。',
  },
];

for (let i = 0; i < JOCKEY_INVITATIONAL_RACES.length; i++) {
  const def = JOCKEY_INVITATIONAL_RACES[i];
  RACES.push(makeCalendarRace({
    ...def,
    optional: true,
    program: true,
    theme: 'golden',
    postTime: i === 0 ? '15:10' : '15:40',
    salt: 900 + i,
    rivals: fictionalRivalNames(def.id, '芝'),
  }));
}

const PROGRAM_DIST_CATEGORIES_2Y = ['sprint', 'mile', 'middle'];
const PROGRAM_DIST_CATEGORIES_3P = ['sprint', 'mile', 'middle', 'long'];
const PROGRAM_DIST_CATEGORIES_DIRT = ['sprint', 'mile', 'middle'];

function addProgramConditionRaces(ageGroup, months, categories, surface = '芝') {
  const classes = PROGRAM_CLASSES[ageGroup];
  const isDirt = surface === 'ダート';
  const prefix = isDirt ? 'dirt' : 'turf';
  for (const month of months) {
    const monthName = PROGRAM_MONTH_NAMES[month - 1];
    const monthEn = PROGRAM_MONTH_EN[month - 1];
    for (let ci = 0; ci < classes.length; ci++) {
      const cls = classes[ci];
      for (let di = 0; di < categories.length; di++) {
        const cat = categories[di];
        const variants = PROGRAM_DIST_VARIANTS[cat];
        const distance = variants[(month + ci + di) % variants.length];
        const id = `prog-${prefix}-${month}-${ageGroup}-${cls.key}-${cat}`;
        const ageLabel = ageGroup === '2y' ? '2歳' : '3歳以上';
        const condition = `${ageLabel}${isDirt ? '・ダート' : ''}・${cls.grade}`;
        const course = (month + ci + di) % 2 ? '左' : '右';
        RACES.push(makeCalendarRace({
          id,
          month,
          minAge: ageGroup === '2y' ? 2 : 3,
          maxAge: ageGroup === '2y' ? 2 : 7,
          surface,
          name: `${monthName}${isDirt ? 'ダート' : ''}${PROGRAM_DIST_WORD[cat]}${cls.grade}`,
          nameEn: `${monthEn}${isDirt ? ' DIRT' : ''} ${PROGRAM_DIST_EN[cat]} ${cls.key.toUpperCase()}`,
          grade: cls.grade,
          gradeKey: cls.gradeKey,
          distance,
          base: cls.base,
          purse: cls.purse,
          course,
          theme: cls.gradeKey === 'open' ? 'golden' : 'day',
          postTime: `1${(ci + di) % 5}:${String(((month * 7 + ci * 11 + di * 13) % 6) * 10).padStart(2, '0')}`,
          salt: (isDirt ? 500 : 200) + month * 31 + ci * 7 + di,
          optional: true,
          program: true,
          condition,
          tags: [cat === 'sprint' ? '短距離' : cat === 'mile' ? 'マイル' : cat === 'middle' ? '中距離' : '長距離'],
          rivals: fictionalRivalNames(id, surface),
          tagline: `${condition}の${surface}${distance}m。条件と距離適性を見て出走を選ぼう。`,
          description: `${surface}${distance}mで行われる${condition}の条件戦。${ageGroup === '2y' ? '若駒' : '古馬'}の力試しの一戦。`,
        }));
      }
    }
  }
}

addProgramConditionRaces('2y', [6, 7, 8, 9, 10, 11, 12], PROGRAM_DIST_CATEGORIES_2Y);
addProgramConditionRaces('3p', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], PROGRAM_DIST_CATEGORIES_3P);
addProgramConditionRaces('2y', [6, 7, 8, 9, 10, 11, 12], PROGRAM_DIST_CATEGORIES_DIRT, 'ダート');
addProgramConditionRaces('3p', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], PROGRAM_DIST_CATEGORIES_DIRT, 'ダート');

// Assign natural, non-overlapping race numbers across each surface/month
// program. The old generated races all fell back to the same "5R" (and even
// age-group numbering could collide for older horses eligible for both
// 3歳以上 and 4歳以上 races), so number the whole race day chronologically.
function racePostMinutes(race) {
  const match = String(race?.postTime || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return 0;
  return Number(match[1]) * 60 + Number(match[2]);
}
function raceNumberClassKey(race) {
  if (isNewHorseRace(race)) return 'new';
  if (isMaidenRace(race)) return 'maiden';
  const key = String(race.gradeKey || '').toLowerCase();
  if (['one', 'two', 'three', 'open'].includes(key)) return key;
  const grade = String(race.grade || '');
  if (grade.includes('1勝')) return 'one';
  if (grade.includes('2勝')) return 'two';
  if (grade.includes('3勝')) return 'three';
  if (grade === 'OP' || grade.includes('オープン')) return 'open';
  return 'other';
}
function raceAgeRange(race) {
  const min = Number(race.minAge ?? race.age ?? 3);
  const max = Number(race.maxAge ?? min);
  return { min, max };
}
function raceRangesOverlap(a, b) {
  const ra = raceAgeRange(a);
  const rb = raceAgeRange(b);
  return ra.min <= rb.max && rb.min <= ra.max;
}
function raceSexesCompatible(a, b) {
  const sa = String(a.sexRestriction || '');
  const sb = String(b.sexRestriction || '');
  if (!sa || sa === 'both' || !sb || sb === 'both') return true;
  return sa === sb;
}
function raceNumbersCanShareProgram(a, b) {
  if (a.surface !== b.surface || Number(a.month) !== Number(b.month)) return false;
  if (!raceRangesOverlap(a, b) || !raceSexesCompatible(a, b)) return false;
  const ga = isGradedRace(a);
  const gb = isGradedRace(b);
  if (ga && gb) return true;
  if (ga || gb) {
    const cond = ga ? b : a;
    const cls = raceNumberClassKey(cond);
    return cls === 'one' || cls === 'two' || cls === 'three' || cls === 'open';
  }
  return raceNumberClassKey(a) === raceNumberClassKey(b);
}
function compareRaceDayOrder(a, b) {
  const timeDiff = racePostMinutes(a) - racePostMinutes(b);
  if (timeDiff) return timeDiff;
  const ageDiff = Number(a.minAge ?? a.age ?? 0) - Number(b.minAge ?? b.age ?? 0);
  if (ageDiff) return ageDiff;
  return String(a.id || '').localeCompare(String(b.id || ''));
}

const raceNumberGroups = new Map();
for (const race of RACES) {
  // Number races by surface/month. Graded races prefer the main-race slots
  // (11R, then 10R/12R and downward when overlapping age/sex groups share a
  // month), and condition classes reuse slots only for horses that cannot see
  // those races together (different age or class). Every horse therefore sees
  // unique 1R-12R numbers even when a month has more than 12 races in total.
  const key = `${race.surface || '芝'}|${race.month || 1}`;
  if (!raceNumberGroups.has(key)) raceNumberGroups.set(key, []);
  raceNumberGroups.get(key).push(race);
}

for (const groupRaces of raceNumberGroups.values()) {
  const sorted = groupRaces.slice().sort(compareRaceDayOrder);
  const gradePriority = { g1: 0, g2: 1, g3: 2, arc: 3, dubai: 3 };
  const graded = sorted
    .filter((race) => isGradedRace(race))
    .sort((a, b) => (gradePriority[String(a.gradeKey || '').toLowerCase()] ?? 9)
      - (gradePriority[String(b.gradeKey || '').toLowerCase()] ?? 9)
      || compareRaceDayOrder(a, b));
  const conditions = sorted.filter((race) => !isGradedRace(race));
  const assigned = [];
  const usedNumbers = new Map();
  const canUse = (race, number) => {
    for (const other of assigned) {
      if (usedNumbers.get(other) !== number) continue;
      if (raceNumbersCanShareProgram(race, other)) return false;
    }
    return true;
  };
  const assign = (race, preferred) => {
    let number = preferred;
    if (!number || number > 12 || !canUse(race, number)) {
      number = 0;
      for (let candidate = 1; candidate <= 12; candidate++) {
        if (canUse(race, candidate)) { number = candidate; break; }
      }
    }
    if (!number) number = 1;
    usedNumbers.set(race, number);
    assigned.push(race);
    race.no = `${number}R`;
  };
  const mainRaceSlots = [11, 10, 12, 9, 8, 7, 6, 5, 4, 3, 2, 1];
  for (const race of graded) {
    const preferred = mainRaceSlots.find((candidate) => canUse(race, candidate));
    assign(race, preferred);
  }
  const classOrder = ['new', 'maiden', 'one', 'two', 'three', 'open', 'other'];
  for (const cls of classOrder) {
    const classRaces = conditions.filter((race) => raceNumberClassKey(race) === cls);
    for (const race of classRaces) assign(race, null);
  }
}

// ---------------------------------------------------------------------------
// Weather and track condition (presentation data)
// Deterministic per race so reloads and existing saves always show the same
// conditions. Spring-autumn is mostly sunny/cloudy with some rain; winter also
// sprinkles in snow. `going` is intentionally left as the legacy engine input
// so existing race/jockey/gear calculations keep their original balance;
// `trackCondition` drives the new weather badge and lightweight visual effects.
// ---------------------------------------------------------------------------
const RACE_WEATHER_TYPES = ['晴', '曇', '雨', '雪'];
const RACE_TRACK_CONDITIONS = ['良', '稍重', '重', '不良'];

function weatherSeed(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickWeatherValue(weighted, roll) {
  let total = 0;
  for (const [, weight] of weighted) total += weight;
  let target = roll * total;
  for (const [value, weight] of weighted) {
    target -= weight;
    if (target < 0) return value;
  }
  return weighted[weighted.length - 1][0];
}

function assignRaceWeather(race) {
  const month = Number(race.month) || 6;
  const winter = month === 12 || month === 1 || month === 2;
  const weatherRoll = weatherSeed(`${race.id}|${month}|weather`) / 4294967296;
  const weather = winter
    ? pickWeatherValue([['晴', 0.42], ['曇', 0.30], ['雪', 0.23], ['雨', 0.05]], weatherRoll)
    : pickWeatherValue([['晴', 0.46], ['曇', 0.30], ['雨', 0.24]], weatherRoll);
  const conditionRoll = weatherSeed(`${race.id}|${weather}|track-condition`) / 4294967296;
  let trackCondition;
  if (weather === '晴') trackCondition = pickWeatherValue([['良', 0.88], ['稍重', 0.12]], conditionRoll);
  else if (weather === '曇') trackCondition = pickWeatherValue([['良', 0.62], ['稍重', 0.38]], conditionRoll);
  else if (weather === '雨') trackCondition = pickWeatherValue([['重', 0.55], ['不良', 0.35], ['稍重', 0.10]], conditionRoll);
  else trackCondition = pickWeatherValue([['重', 0.45], ['不良', 0.45], ['稍重', 0.10]], conditionRoll);
  race.weather = RACE_WEATHER_TYPES.includes(weather) ? weather : '晴';
  race.trackCondition = RACE_TRACK_CONDITIONS.includes(trackCondition) ? trackCondition : '良';
}

// Venue assignments for the existing fictional race program. Named race-frame
// analogues are mapped explicitly; generic program races use a direction-safe
// central-course rotation. This is metadata only and does not alter schedules.
const VENUE_DIRECTORY = Object.freeze({
  tokyo: { name: '東京競馬場', short: '東京' },
  nakayama: { name: '中山競馬場', short: '中山' },
  kyoto: { name: '京都競馬場', short: '京都' },
  hanshin: { name: '阪神競馬場', short: '阪神' },
  chukyo: { name: '中京競馬場', short: '中京' },
  niigata: { name: '新潟競馬場', short: '新潟' },
  fukushima: { name: '福島競馬場', short: '福島' },
  kokura: { name: '小倉競馬場', short: '小倉' },
  sapporo: { name: '札幌競馬場', short: '札幌' },
  hakodate: { name: '函館競馬場', short: '函館' },
  parislongchamp: { name: ROUTE_INFO['芝'].venue, short: 'ロンシャン' },
  meydan: { name: ROUTE_INFO['ダート'].venue, short: 'メイダン' },
  churchill: { name: 'チャーチルダウンズ競馬場（代表場）', short: 'チャーチル' },
  pimlico: { name: 'ピムリコ競馬場', short: 'ピムリコ' },
  belmont: { name: 'ベルモントパーク競馬場', short: 'ベルモント' },
});

const RACE_VENUE_OVERRIDES = Object.freeze({
  // Existing main program and overseas finals.
  debut: 'nakayama', 'debut-sprint': 'hakodate', 'wakaba-mile': 'nakayama', 'seiran-mile': 'nakayama',
  'seisou-juvenile': 'hanshin', 'sokyu-kinen': 'tokyo', 'grand-prix': 'tokyo',
  'debut-dirt': 'hanshin', 'debut-dirt-sprint': 'kokura', 'wakaba-dirt': 'nakayama',
  'wakaba-dirt-sprint': 'fukushima', 'seisou-dirt': 'hanshin', 'seiran-dirt': 'hanshin',
  'seiran-dirt-mile': 'hanshin', 'sokyu-dirt-kinen': 'nakayama', 'sokyu-dirt': 'nakayama',
  arc: 'parislongchamp', dubai: 'meydan', 'bc-classic': 'churchill',
  'kentucky-derby': 'churchill', 'preakness-stakes': 'pimlico', 'belmont-stakes': 'belmont',
  // Juvenile and classic race frames.
  'prog-2y-natsugumo': 'hakodate', 'prog-2y-shiokaze': 'niigata', 'shurei-juvenile': 'tokyo',
  'prog-2y-akibare': 'tokyo', 'shimotsuki-juvenile': 'kyoto', 'prog-2y-momiji': 'tokyo',
  'kyoraku-juvenile': 'kyoto', 'yukitsubaki-juvenile-fillies': 'hanshin', 'prog-2y-fuyuboshi': 'nakayama',
  'baika-stakes': 'kyoto', 'kangetsu-stakes': 'nakayama', 'prog-akibare-mile': 'tokyo',
  'yukima-stakes': 'tokyo', 'hanadayori-sho': 'hanshin', 'wakaba-taisho': 'nakayama',
  'haruhayate-stakes': 'chukyo', 'filly-sprint-crown': 'hanshin', 'satsuki-sho': 'nakayama',
  'shunyo-taisho': 'nakayama', 'hanazono-taisho': 'tokyo', 'filly-middle-crown': 'tokyo',
  'tokyo-yushun': 'tokyo', 'prog-aoba-sprint': 'fukushima', 'akizakura-taisho': 'hanshin',
  'prog-tsukimi-middle': 'hanshin', 'filly-autumn-crown': 'kyoto', 'kikka-sho': 'kyoto',
  // Turf graded race frames (the existing race names remain unchanged).
  'wakamatsu-stakes': 'nakayama', 'prog-kanbai-mile': 'kyoto', 'prog-shinshun-cup': 'kyoto',
  'prog-yukidoke-sprint': 'kyoto', 'prog-hayate-sprint': 'chukyo', 'prog-risshun-kinen': 'nakayama',
  'prog-wakakusa-kinen': 'chukyo', 'prog-minazuki-middle': 'hanshin', 'prog-natsuowari-long': 'nakayama',
  'osaka-hai': 'hanshin', 'hanameguri-sho': 'kyoto', 'prog-hanashin-sprint': 'nakayama',
  'tenno-sho-spring': 'kyoto', 'kunpu-queen-sho': 'tokyo', 'prog-shinryoku-mile': 'tokyo',
  'prog-harukaze-mile': 'tokyo', 'prog-konpeki-mile': 'tokyo', 'takarazuka-kinen': 'hanshin',
  'prog-natsugumo-mile': 'fukushima', 'prog-hoshimatsuri-mile': 'niigata',
  'prog-shiranami-sprint': 'niigata', 'prog-shiokaze-sprint': 'sapporo', 'prog-seika-middle': 'sapporo',
  'tsukishiro-stakes': 'hanshin', 'prog-akibare-sprint': 'nakayama',
  'world-jockeys-sprint': 'sapporo', 'world-jockeys-middle': 'hanshin',
  'prog-momiji-mile': 'tokyo', 'prog-kinshu-middle': 'kyoto', 'tenno-sho-autumn': 'tokyo',
  'shiragiku-queen-sho': 'kyoto', 'prog-banshu-middle': 'kyoto', 'japan-cup': 'tokyo',
  'prog-saibo-middle': 'nakayama', 'prog-fuyuboshi-mile': 'nakayama',
  'prog-kogarashi-sprint': 'hanshin', 'arima-kinen': 'nakayama',
  // Domestic dirt program. Venue is course metadata; surface stays as authored.
  'japan-dirt-classic': 'nakayama', 'february-stakes': 'tokyo', 'kawasaki-kinen': 'tokyo',
  'teio-sho': 'tokyo', 'jbc-classic': 'kyoto', 'champions-cup': 'chukyo', 'tokyo-daishoten': 'tokyo',
});

const LEFT_VENUE_ROTATION = ['tokyo', 'chukyo', 'niigata'];
const RIGHT_VENUE_ROTATION = ['nakayama', 'kyoto', 'hanshin', 'fukushima', 'kokura', 'sapporo', 'hakodate'];

function assignRaceVenue(race) {
  const explicitId = RACE_VENUE_OVERRIDES[race.id];
  const left = String(race.course || '').includes('左');
  const month = Math.max(1, Math.min(12, Number(race.month) || 1));
  const distanceBucket = Math.floor((Number(race.distance) || 1600) / 600);
  const pool = left ? LEFT_VENUE_ROTATION : RIGHT_VENUE_ROTATION;
  const venueId = explicitId || pool[(month + distanceBucket) % pool.length];
  const venue = VENUE_DIRECTORY[venueId] || VENUE_DIRECTORY.tokyo;
  race.venueId = venueId;
  race.venue = venue.name;
  race.venueShort = venue.short;
}

for (const race of RACES) {
  assignRaceVenue(race);
  assignRaceWeather(race);
}

// Event-only overseas race. Kept outside RACES so it never enters the normal
// calendar, race picker, or graded-race directory. Event handlers can resolve
// it by ID after acceptance.
export const EVENT_ONLY_RACES = Object.freeze([
  {
    id: 'bc-classic', eventOnly: true, month: 11, minAge: 4, maxAge: 7,
    surface: 'ダート', name: 'ワールドダートクラシック', nameEn: 'WORLD DIRT CLASSIC',
    grade: '海外GI', gradeKey: 'bc', distance: 2000, postTime: '17:25',
    weather: '晴', going: '良', course: 'ダート・左', theme: 'bc-classic',
    venueId: 'churchill', venue: 'アメリカ・チャーチルダウンズ競馬場', venueShort: VENUE_DIRECTORY.churchill.short,
    purse: 600000000, tagline: 'アメリカの砂の頂点を懸けた世界決戦。',
    interactive: true,
    description: '世界各地の強豪が集う、海外ダート2000m決戦。',
    rivals: [
      r(1, 'フリーダムチャージ', 'J. ロサリオ', '先行', [97, 94, 94, 92, 95], [1, 1, 2], '米国のダート王者。力強い先行策で主導権を握る。', 'goldBlack', 0, '牡5 57.0kg'),
      r(2, 'サンダーコマンド', 'F. プラ', '逃げ', [99, 91, 88, 99, 92], [1, 2, 1], '圧倒的なスピードを誇る快速逃げ馬。', 'vanguard', 2, '牡4 57.0kg'),
      r(3, 'ロイヤルアセンブリ', 'I. オルティスJr.', '差し', [96, 97, 99, 82, 94], [2, 1, 1], '世界を渡り歩く末脚自慢。直線の勝負に強い。', 'astral', 1, '牡5 57.0kg'),
      r(4, 'ナイトレイダー', 'M. スミス', '追込', [94, 98, 100, 76, 93], [3, 1, 2], '最後方からでも届く豪脚の持ち主。', 'lunatic', 3, '牡6 57.0kg'),
      r(5, 'グランドエンパイア', 'L. サエス', '先行', [97, 96, 95, 90, 96], [1, 2, 1], '総合力に優れた欧州遠征馬。崩れにくい。', 'celestial', 4, '牡4 57.0kg'),
      r(6, 'オーシャンフロンティア', 'R. サンタナJr.', '差し', [95, 96, 98, 84, 97], [1, 3, 1], 'タフな展開で真価を発揮する勝負強い一頭。', 'blackHorizon', 5, '牡5 57.0kg'),
      r(7, 'レッドヴァンガード', 'T. ガファリオン', '先行', [98, 94, 92, 94, 96], [2, 1, 1], '先行力と勝負根性を兼ね備えた強豪。', 'crimsonFlare', 0, '牡4 57.0kg'),
    ],
  },
]);

export function isEventOnlyRace(raceOrId) {
  const id = typeof raceOrId === 'string' ? raceOrId : raceOrId?.id;
  return EVENT_ONLY_RACES.some((race) => race.id === id);
}

export const FEATURE_RACES = RACES.filter((race) => !race.optional);

export function getRaceById(id) {
  return RACES.find((r) => r.id === id) || EVENT_ONLY_RACES.find((r) => r.id === id) || null;
}

export const SUMMER_SPRINT_RACE_IDS = Object.freeze([
  'prog-shiranami-sprint',
  'prog-shiokaze-sprint',
  'tsukishiro-stakes',
]);
export const SUMMER_SPRINT_POINTS = Object.freeze([10, 6, 4, 3, 2, 1]);
export const SUMMER_SPRINT_SERIES = Object.freeze({
  id: 'summerSprint',
  label: 'サマースプリントシリーズ',
  championLabel: 'サマースプリント王者',
  raceIds: SUMMER_SPRINT_RACE_IDS,
  minWins: 1,
  minPoints: 13,
  reward: 50000000,
});

export function isSummerSprintRace(raceOrId) {
  const id = typeof raceOrId === 'string' ? raceOrId : raceOrId?.id;
  return SUMMER_SPRINT_RACE_IDS.includes(id) || raceOrId?.series === 'summerSprint';
}

export function summerSprintPointsForPos(pos) {
  const place = Number(pos);
  if (!Number.isFinite(place) || place < 1) return 0;
  return place <= SUMMER_SPRINT_POINTS.length ? SUMMER_SPRINT_POINTS[place - 1] : 1;
}

export function isJockeyInvitationalRace(raceOrId) {
  const id = typeof raceOrId === 'string' ? raceOrId : raceOrId?.id;
  return JOCKEY_INVITATIONAL_RACE_IDS.includes(id) || raceOrId?.invitationJockeys === true;
}

export const TRIPLE_CROWN_SERIES = Object.freeze({
  classic: Object.freeze({
    id: 'classic',
    label: 'クラシック三冠',
    raceIds: Object.freeze(RACES.filter((race) => race.series === 'classic').map((race) => race.id)),
  }),
  fillyTriple: Object.freeze({
    id: 'fillyTriple',
    label: '牝馬三冠',
    raceIds: Object.freeze(RACES.filter((race) => race.series === 'fillyTriple').map((race) => race.id)),
  }),
  usDirtTriple: Object.freeze({
    id: 'usDirtTriple',
    label: '米国ダート三冠',
    raceIds: Object.freeze(RACES.filter((race) => race.series === 'usDirtTriple').map((race) => race.id)),
  }),
});

export function getTripleCrownSeriesForRace(raceOrId) {
  const race = typeof raceOrId === 'string' ? getRaceById(raceOrId) : raceOrId;
  return race?.series ? TRIPLE_CROWN_SERIES[race.series] || null : null;
}

export function completedTripleCrownSeriesIds(titles) {
  const titleSet = new Set(Array.isArray(titles) ? titles : []);
  return Object.values(TRIPLE_CROWN_SERIES)
    .filter((series) => series.raceIds.length === 3 && series.raceIds.every((id) => titleSet.has(id)))
    .map((series) => series.id);
}

/** Every graded race (G1/G2/G3 and event-only G1) used by the ranch collection. */
export function isGradedCollectionRace(raceOrId) {
  const race = typeof raceOrId === 'string' ? getRaceById(raceOrId) : raceOrId;
  if (!race) return false;
  if (isJockeyInvitationalRace(race)) return false;
  const key = String(race.gradeKey || '').toLowerCase();
  if (['g1', 'g2', 'g3', 'arc', 'dubai', 'bc'].includes(key)) return true;
  return /^(GI|GII|GIII|G1|G2|G3|海外GI)$/i.test(String(race.grade || '').trim());
}

export function getGradedCollectionRaces() {
  const gradeOrder = { g1: 0, arc: 0, dubai: 0, bc: 0, g2: 1, g3: 2 };
  const seen = new Set();
  return [...RACES, ...EVENT_ONLY_RACES]
    .filter((race) => {
      if (!race || typeof race.id !== 'string' || seen.has(race.id)) return false;
      if (!isGradedCollectionRace(race)) return false;
      seen.add(race.id);
      return true;
    })
    .sort((a, b) => {
      const monthDiff = Number(a.month || 0) - Number(b.month || 0);
      if (monthDiff) return monthDiff;
      const surfaceDiff = (a.surface === '芝' ? 0 : 1) - (b.surface === '芝' ? 0 : 1);
      if (surfaceDiff) return surfaceDiff;
      const gradeDiff = (gradeOrder[String(a.gradeKey || '').toLowerCase()] ?? 9)
        - (gradeOrder[String(b.gradeKey || '').toLowerCase()] ?? 9);
      if (gradeDiff) return gradeDiff;
      const ageDiff = Number(a.minAge ?? a.age ?? 0) - Number(b.minAge ?? b.age ?? 0);
      if (ageDiff) return ageDiff;
      const timeDiff = racePostMinutes(a) - racePostMinutes(b);
      if (timeDiff) return timeDiff;
      return String(a.name || '').localeCompare(String(b.name || ''), 'ja');
    });
}

/** All graded races ordered chronologically for the graded-race directory. */
export function getGradedRaces() {
  const gradeOrder = { g1: 0, arc: 0, dubai: 0, g2: 1, g3: 2 };
  return RACES
    .filter((race) => isGradedRace(race) && String(race.gradeKey || '').toLowerCase() !== 'arc')
    .slice()
    .sort((a, b) => {
      const monthDiff = Number(a.month || 0) - Number(b.month || 0);
      if (monthDiff) return monthDiff;
      const surfaceDiff = (a.surface === '芝' ? 0 : 1) - (b.surface === '芝' ? 0 : 1);
      if (surfaceDiff) return surfaceDiff;
      const gradeDiff = (gradeOrder[String(a.gradeKey || '').toLowerCase()] ?? 9)
        - (gradeOrder[String(b.gradeKey || '').toLowerCase()] ?? 9);
      if (gradeDiff) return gradeDiff;
      const ageDiff = Number(a.minAge ?? a.age ?? 0) - Number(b.minAge ?? b.age ?? 0);
      if (ageDiff) return ageDiff;
      const timeDiff = racePostMinutes(a) - racePostMinutes(b);
      if (timeDiff) return timeDiff;
      return String(a.name || '').localeCompare(String(b.name || ''), 'ja');
    });
}

export function raceAgeLabel(race) {
  if (!race) return '';
  const min = race.minAge ?? race.age ?? 3;
  const max = race.maxAge ?? min;
  return min === max ? `${min}歳` : `${min}〜${max}歳`;
}

export function getRacesForPeriod(routeSurface, age, month) {
  return RACES.filter((r) => r.surface === routeSurface && r.month === month && age >= (r.minAge ?? r.age) && age <= (r.maxAge ?? r.minAge ?? r.age));
}

export function getRacesByWeek(legacyWeek, surface) {
  // Legacy helper: old week 1-18 maps roughly to the first nine calendar months.
  const idx = Math.max(0, Math.min(MAX_MONTH_INDEX, Math.floor((Number(legacyWeek) - 1) / 2)));
  const p = periodFromIndex(idx);
  return getRacesForPeriod(surface || '芝', p.age, p.month);
}

export function getRaceByWeek(legacyWeek, surface) {
  const list = getRacesByWeek(legacyWeek, surface);
  return list.find((r) => !r.optional) || list[0] || null;
}

export function getSiresForSurface(surface) {
  return BREEDING_SIRES.filter((s) => s.surface === surface);
}

export function getDamsForSurface(surface) {
  return BREEDING_DAMS.filter((d) => d.surface === surface);
}

export function getSireById(id) {
  return BREEDING_SIRES.find((s) => s.id === id) || null;
}

export function getDamById(id) {
  return BREEDING_DAMS.find((d) => d.id === id) || null;
}

export function getSilkById(id) {
  return PLAYER_SILKS.find((s) => s.id === id) || PLAYER_SILKS[0];
}

export function getTrainingById(id) {
  return TRAININGS.find((t) => t.id === id) || TRAININGS[0];
}

export function getIntensityById(id) {
  return INTENSITIES.find((i) => i.id === id) || INTENSITIES[1];
}
