// 蒼穹のターフ — game application
import {
  PLAYER_SILKS, DEFAULT_HORSE, STAT_META, ROUTE_INFO, getRouteInfo,
  TRAININGS, INTENSITIES, GROWTH_TYPES, MIN_MONTH_INDEX, MAX_MONTH_INDEX, RETIRE_MIN_MONTH_INDEX,
  CAREER_START_AGE,
  getSiresForSurface, getDamsForSurface,
  getRaceById, getGradedRaces, getGradedCollectionRaces, getSilkById, getTrainingById, getIntensityById, getSireById, getDamById,
  isGradedCollectionRace,
  isEventOnlyRace,
  getRacesForPeriod, raceAgeLabel, periodFromIndex, periodIndexFromAgeMonth, periodLabel,
  getGrowthType, getGrowthStartMonth, growthProfileAt, isPreDebutPeriod,
  DISTANCE_APTITUDES, APTITUDE_PERFORMANCE, getDistanceCategory,
  isFillyOnlyRace, isGradedRace, isNewHorseRace, isRaceEligibleForSex,
  startingStatsForGrowthType,
  getRaceFirstPrize, getRacePrize,
  TRIPLE_CROWN_SERIES, getTripleCrownSeriesForRace, completedTripleCrownSeriesIds,
  SUMMER_SPRINT_SERIES, isSummerSprintRace, summerSprintPointsForPos,
  isJockeyInvitationalRace, INVITED_JOCKEYS,
  BREEDING_DAMS, BREEDING_LINES,
} from './data.js?v=marketfix8';
import {
  buildRaceContext, simulateRaceDetailed, getOdds, formBoostFrom, randomSeed, hashString,
  formatTime, marginLabel, paceForecast, clamp, orderAtTau, gapAtTau,
  progressAt, buildCallEvents,
} from './engine.js';
import {
  breedFoal, getAvailableRaces, getUpcomingRace, computeAutoTraining,
  trainingParams, previewTrainingGain, applyTraining, grantRaceRewards,
  createArcLive, buildArcLiveResult,
  stateMonthIndex, syncStatePeriod, completeMonth, canRetire, retireState,
  rollGrowthType, growthFor, getScheduledRaces, raceEntryMonthIndex,
  PRE_DEBUT_POLICIES, getPreDebutPolicy, preDebutMonthsRemaining,
  canPreDebutAutoTrain, runPreDebutAutoTraining, normalizeDistanceAptitudeState,
  hasGradedWin, hasGIWin, breedingRegistrationEligibility, evaluateBreeding,
} from './career.js?v=marketfix8';
import { silkSVG, shade } from './silk.js';
import { sound } from './sound.js';
import { createRaceRenderer } from './render.js';
import {
  JOCKEYS, STYLE_CHOICES, TEMPO_INSTRUCTIONS, DEFAULT_JOCKEY_ID, DEFAULT_TEMPO_INSTRUCTION,
  getDefaultJockey, getJockeyById, hasJockeyId, getHorseJockeySetup, normalizeHorseJockeySetup,
  isValidRaceStyleChoice, isValidTempoInstruction,
  weightAllowanceApplies, evaluateJockeyFit, jockeyResultMemo, jockeyResultComment,
} from './jockeys.js';
import {
  GEAR_CHOICES, DEFAULT_GEAR_ID, getGear, isValidGearId, normalizeHorseGear,
  getHorseGearState, gearBadgeHTML, formatGearName, gearEffectSummary, gearMemoLine,
  isHighTensionHorse, assignRivalGear,
} from './gear.js';
import {
  resolveTrackCondition, resolveCourseTags, courseFeatureHint,
  trackPreRaceHint, trackPostRaceMemo, venueFeatureHint,
} from './track.js';
import {
  TRAINERS, DEFAULT_TRAINER_ID, hasTrainerId, getHorseTrainer, normalizeHorseTrainer,
} from './trainers.js';

const SAVE_KEY = 'sky-turf-career-v4';
const PERSIST_KEY = 'sky-turf-persistent-v1';
const PERSIST_VERSION = 1;
const SOUND_KEY = 'sky-turf-sound';
const SAVE_VERSION = 4;
const JOCKEY = getDefaultJockey().name;
const DEFAULT_FACILITIES = { hill: 1, track: 1, pool: 1, stable: 1 };
const ICON = {
  soundOn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4z" fill="currentColor" stroke="none"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/><path d="M18 6.5a8 8 0 0 1 0 11"/></svg>',
  soundOff: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4z" fill="currentColor" stroke="none"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
  help: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.4 9.3a2.7 2.7 0 0 1 5.2.7c0 1.8-2.6 2.1-2.6 3.9"/><circle cx="12" cy="17.2" r=".7" fill="currentColor" stroke="none"/></svg>',
  reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4.5V9h4.5"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5v1.5A3.5 3.5 0 0 0 8.5 11M16 6h3v1.5A3.5 3.5 0 0 1 15.5 11"/><path d="M12 13v4M8.5 20h7M9.5 17h5v3h-5z"/></svg>',
  medal: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="5"/><path d="M8.6 13.4L7 21l5-2.5L17 21l-1.6-7.6"/></svg>',
  flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4"/><path d="M6 5h11l-2 4 2 4H6"/></svg>',
  invite: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 7l8 6 8-6"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  hill: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19L9.5 8l4 6 2.5-3.5L21 19z"/><path d="M8 19l3-4.5"/><circle cx="18" cy="5" r="1.6"/></svg>',
  canter: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18"/><path d="M5 15c2-5 6-7 11-7"/><path d="M13 5l4 3-3 3"/><circle cx="18" cy="16" r="2"/></svg>',
  workout: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7l5 5-5 5"/><path d="M12 7l5 5-5 5"/><path d="M20 7v10"/></svg>',
  gate: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V6h14v14"/><path d="M5 10h14M5 14.5h14M12 6v14"/></svg>',
  pool: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M3 13.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M3 18.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></svg>',
  rest: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/></svg>',
};

const TRAIN_ICON = { hill: ICON.hill, canter: ICON.canter, workout: ICON.workout, gate: ICON.gate, pool: ICON.pool, rest: ICON.rest };

const STYLE_DESC = {
  '逃げ': '最初からハナを奪い、そのまま押し切る。スピードとスタートが命。',
  '先行': '好位で流れに乗り、直線で抜け出す。総合力を問われる王道。',
  '差し': '中団で脚を溜め、直線一気に差し切る。切れ味が武器。',
  '追込': '後方から豪快に追い込む。ハマれば怖いが展開に左右される。',
};
const STYLE_KEY = { '逃げ': 'nige', '先行': 'senko', '差し': 'sashi', '追込': 'oikomi' };
const COAT_META = [
  { name: '栗毛', color: '#a85a2a' },
  { name: '鹿毛', color: '#8a4b2a' },
  { name: '青鹿毛', color: '#5a3524' },
  { name: '芦毛', color: '#a9adb2' },
  { name: '青毛', color: '#3a2f2a' },
  { name: '白毛', color: '#e2ddd2' },
];
const GRADE_LABEL = { maiden: '新馬', one: '1勝クラス', two: '2勝クラス', three: '3勝クラス', open: 'OP', g3: 'GIII', g2: 'GII', g1: 'GI', arc: '海外GI', dubai: '海外GI', bc: '海外GI' };
const GRADE_SHORT = { maiden: '新馬', one: '1勝', two: '2勝', three: '3勝', open: 'OP', g3: 'GIII', g2: 'GII', g1: 'GI', arc: 'G1', dubai: 'アラビアン', bc: 'ワールド' };

// ---------------------------------------------------------------------------
// Utilities
// ---------------------------------------------------------------------------
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function formatMoney(yen) {
  if (yen >= 100000000) {
    const oku = Math.floor(yen / 100000000);
    const man = Math.round((yen % 100000000) / 10000);
    return `${oku}億${man ? man.toLocaleString('ja-JP') + '万' : ''}円`;
  }
  if (yen >= 10000) return `${Math.round(yen / 10000).toLocaleString('ja-JP')}万円`;
  return `${Math.round(yen).toLocaleString('ja-JP')}円`;
}

function formatFunds(man) {
  const value = Number.isFinite(Number(man)) ? Math.max(0, Math.round(Number(man))) : 0;
  if (value >= 10000) {
    const oku = Math.floor(value / 10000);
    const rest = value % 10000;
    return `${oku}億${rest ? `${rest.toLocaleString('ja-JP')}万` : ''}円`;
  }
  return `${value.toLocaleString('ja-JP')}万円`;
}

// Wallet funds are stored in units of 10,000 yen. Keep the exact yen-equivalent
// value (including fractional man-yen) so career prize money and wallet funds
// are always the same amount for the same race and finishing position.
function prizeFundsFor(race, pos) {
  return getRacePrize(race, pos) / 10000;
}

function formatLast3f(sec) {
  return sec.toFixed(1);
}

function gradeBadge(race) {
  const isFinalGrade = race.gradeKey === 'arc' || race.gradeKey === 'dubai' || race.gradeKey === 'bc';
  return `<span class="grade-badge grade-${race.gradeKey}">${isFinalGrade ? 'GI' : esc(race.grade)}</span>`;
}

const WEATHER_META = {
  '晴': { icon: '☀', effect: 'clear' },
  '曇': { icon: '☁', effect: 'cloudy' },
  '雨': { icon: '☂', effect: 'rain' },
  '雪': { icon: '☃', effect: 'snow' },
};
function weatherInfoFor(race) {
  const weather = WEATHER_META[race?.weather] ? race.weather : '晴';
  const trackCondition = resolveTrackCondition(race);
  let effect = WEATHER_META[weather].effect;
  if (weather === '晴' && trackCondition === '稍重') effect = 'cloudy';
  return { weather, trackCondition, icon: WEATHER_META[weather].icon, effect };
}

function weatherBadgeHTML(race) {
  const info = weatherInfoFor(race);
  return `<span class="weather-badge weather-badge--${info.effect}" data-weather="${esc(info.weather)}" data-track-condition="${esc(info.trackCondition)}" title="天気：${esc(info.weather)} ／ 馬場状態：${esc(info.trackCondition)}" aria-label="天気 ${esc(info.weather)}、馬場状態 ${esc(info.trackCondition)}"><span class="weather-badge-icon" aria-hidden="true">${info.icon}</span><span class="weather-badge-text">${esc(info.trackCondition)}</span></span>`;
}

function resultTrackBadgeHTML(race) {
  const info = weatherInfoFor(race);
  const label = `${raceSurface(race)}・${info.trackCondition}`;
  return `<span class="weather-badge weather-badge--${info.effect}" data-weather="${esc(info.weather)}" data-track-condition="${esc(info.trackCondition)}" title="天気：${esc(info.weather)} ／ 馬場状態：${esc(info.trackCondition)}" aria-label="コース ${esc(raceSurface(race))}、馬場状態 ${esc(info.trackCondition)}"><span class="weather-badge-icon" aria-hidden="true">${info.icon}</span><span class="weather-badge-text">${esc(label)}</span></span>`;
}

function weatherFXHTML(race) {
  const info = weatherInfoFor(race);
  if (info.effect === 'clear') return '';
  return `<div class="weather-fx weather-fx--${info.effect}" aria-hidden="true"></div>`;
}

function raceSurface(race) {
  return race && race.surface ? race.surface : '芝';
}

function raceVenueShort(race) {
  return String(race?.venueShort || race?.venue || '');
}

function isDirtRace(race) {
  return raceSurface(race) === 'ダート';
}

function isFinalRace(race) {
  return !!race && (race.interactive || race.id === 'arc' || race.id === 'dubai' || race.id === 'bc-classic');
}

function isG1Race(race) {
  return !!race && ['g1', 'arc', 'dubai', 'bc'].includes(String(race.gradeKey || '').toLowerCase());
}

function stateRoute() {
  return getRouteInfo(state?.route || '芝');
}

function selectedRoute() {
  return getRouteInfo(ui.route || '芝');
}

function isFinalInvited() {
  return !!(state && (state.finalInvited ?? state.arcInvited));
}

function statePeriod() {
  return periodFromIndex(state ? stateMonthIndex(state) : 0);
}

function horseSex() {
  return state?.horse?.sex === '牝' ? '牝' : '牡';
}

function horseAgeLabel() {
  const p = statePeriod();
  return `${p.age}歳${p.month}月・${horseSex() === '牝' ? '牝馬' : '牡馬'}`;
}

function playerProfileFor(race) {
  const age = state ? statePeriod().age : (race?.age || 3);
  const sex = horseSex();
  if (sex === '牝') {
    if (age <= 2) return '牝2 53.0kg';
    if (age === 3) return '牝3 55.0kg';
    return `牝${age} ${age >= 4 ? '56.0kg' : '55.0kg'}`;
  }
  if (age <= 2) return '牡2 55.0kg';
  if (age === 3) return '牡3 57.0kg';
  return `牡${age} ${age >= 4 ? '58.0kg' : '57.0kg'}`;
}

function aptitudeGradeClass(grade) {
  if (grade === '◎') return 'is-excellent';
  if (grade === '○') return 'is-good';
  if (grade === '△') return 'is-fair';
  if (grade === '×') return 'is-poor';
  return 'is-hidden';
}

function shownAptitude(categoryId) {
  if (!state?.distanceRevealed?.[categoryId]) return '?';
  return state?.distanceAptitude?.[categoryId] || '?';
}

function distanceAptitudeHTML(extraClass = '') {
  const items = DISTANCE_APTITUDES.map((cat) => {
    const grade = shownAptitude(cat.id);
    return `<span class="apt-item ${aptitudeGradeClass(grade)}" title="${esc(cat.label)}：${grade === '?' ? '未開示' : `適性 ${grade}`}"><span class="apt-cat">${esc(cat.short)}</span> <b class="apt-grade">${esc(grade)}</b></span>`;
  }).join('<span class="apt-sep" aria-hidden="true">/</span>');
  return `<div class="aptitude-summary${extraClass ? ` ${extraClass}` : ''}" aria-label="距離適性">${items}</div>`;
}

function raceAptitudeInfo(race) {
  const cat = getDistanceCategory(race?.distance);
  const grade = shownAptitude(cat.id);
  return { cat, grade, revealed: grade !== '?' };
}

function styleTag(style) {
  return `<span class="style-tag style-${STYLE_KEY[style] || 'senko'}">${esc(style)}</span>`;
}

function styleMiniTag(style) {
  return `<span class="style-tag style-${STYLE_KEY[style] || 'senko'}" title="${esc(style)}" style="padding:0 4px;margin-right:4px;border-radius:3px;font-size:9px;line-height:1.5;vertical-align:1px">${esc(String(style || '先行').slice(0, 1))}</span>`;
}

function winsCount() {
  return state ? state.races.filter((r) => r.pos === 1).length : 0;
}

function abilityDisplay(value) {
  const actual = Math.max(0, Math.round(Number(value) || 0));
  if (actual >= 120) return { text: '100+++', className: 'is-over-120', bar: 100 };
  if (actual >= 110) return { text: '100++', className: 'is-over-110', bar: 100 };
  if (actual >= 101) return { text: '100+', className: 'is-over-101', bar: 100 };
  return { text: String(actual), className: '', bar: Math.min(100, actual) };
}

function activeSilks() {
  return getSilkById(state ? state.horse.silkId : 'sky');
}

function formInfo(energy, condition) {
  const form = energy * 0.45 + condition * 0.55;
  if (form >= 82) return { label: '万全の仕上がり', cls: 'form-great', form };
  if (form >= 68) return { label: '好調', cls: 'form-good', form };
  if (form >= 52) return { label: '平均的', cls: 'form-mid', form };
  if (form >= 36) return { label: 'やや重い', cls: 'form-low', form };
  return { label: '苦しい', cls: 'form-bad', form };
}

function formComment(energy, condition) {
  const f = formInfo(energy, condition).form;
  if (f >= 82) return '「仕上がりは万全。自信を持って送り出せます」';
  if (f >= 68) return '「順調にきています。いい走りができそうです」';
  if (f >= 52) return '「悪くはないが、もう一段階ほしいところ」';
  if (f >= 36) return '「少し重め。レースまでに整えたい」';
  return '「正直、厳しい状態です。無理はさせたくない」';
}

// ---------------------------------------------------------------------------
// Summer Sprint Series state helpers
// ---------------------------------------------------------------------------
const SUMMER_SPRINT_REWARD = Number(SUMMER_SPRINT_SERIES?.reward) || 50_000_000;
const SUMMER_SPRINT_MIN_WINS = Number(SUMMER_SPRINT_SERIES?.minWins) || 1;
const SUMMER_SPRINT_MIN_POINTS = Number(SUMMER_SPRINT_SERIES?.minPoints) || 13;

function summerSprintYearKey(age) {
  const value = Math.floor(Number(age));
  return Number.isFinite(value) ? String(value) : '';
}

function emptySummerSprintYear() {
  return {
    points: 0,
    wins: 0,
    races: [],
    champion: false,
    rewardGranted: false,
    championPoints: 0,
    championWins: 0,
    championPeriod: '',
  };
}

function sanitizeSummerSprintRace(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const raceId = typeof raw.raceId === 'string'
    ? raw.raceId
    : (typeof raw.id === 'string' ? raw.id : '');
  if (!raceId) return null;
  const pos = Math.floor(Number(raw.pos));
  if (!Number.isFinite(pos) || pos < 1) return null;
  const rawIndex = Number(raw.monthIndex);
  const monthIndex = Number.isFinite(rawIndex) ? Math.floor(rawIndex) : null;
  const period = monthIndex != null ? periodFromIndex(monthIndex) : null;
  const rawMonth = Number(raw.month);
  return {
    ...(monthIndex != null ? { monthIndex } : {}),
    raceId,
    raceName: typeof raw.raceName === 'string' ? raw.raceName : (getRaceById(raceId)?.name || ''),
    month: Number.isFinite(rawMonth) ? Math.floor(rawMonth) : (period ? period.month : null),
    pos,
    points: Number.isFinite(Number(raw.points))
      ? Math.max(0, Math.floor(Number(raw.points)))
      : summerSprintPointsForPos(pos),
  };
}

function normalizeSummerSprintYear(raw) {
  const out = emptySummerSprintYear();
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    out.points = Math.max(0, Math.floor(raw));
    return out;
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const rawRaces = Array.isArray(raw.races) ? raw.races : [];
  const races = [];
  const seen = new Set();
  for (const item of rawRaces) {
    const clean = sanitizeSummerSprintRace(item);
    if (!clean) continue;
    const key = `${clean.monthIndex ?? ''}:${clean.raceId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    races.push(clean);
  }
  const computedPoints = races.reduce((sum, race) => sum + race.points, 0);
  const computedWins = races.filter((race) => race.pos === 1).length;
  const explicitPoints = Number(raw.points);
  const explicitWins = Number(raw.wins);
  out.races = races;
  out.points = Math.max(
    Number.isFinite(explicitPoints) ? Math.max(0, Math.floor(explicitPoints)) : 0,
    computedPoints,
  );
  out.wins = Math.max(
    Number.isFinite(explicitWins) ? Math.max(0, Math.floor(explicitWins)) : 0,
    computedWins,
  );
  out.champion = raw.champion === true;
  out.rewardGranted = raw.rewardGranted === true;
  out.championPoints = Math.max(0, Math.floor(Number(raw.championPoints) || 0));
  out.championWins = Math.max(0, Math.floor(Number(raw.championWins) || 0));
  out.championPeriod = typeof raw.championPeriod === 'string' ? raw.championPeriod : '';
  return out;
}

function rebuildSummerSprintYearsFromRaces(s) {
  const years = {};
  const entries = Array.isArray(s?.races) ? s.races : [];
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;
    const raceId = entry.raceId || entry.id;
    const race = getRaceById(raceId);
    if (!isSummerSprintRace(race || { id: raceId, series: entry.series })) continue;
    const pos = Math.floor(Number(entry.pos));
    if (!Number.isFinite(pos) || pos < 1) continue;
    let idx;
    if (Number.isFinite(Number(entry.monthIndex))) idx = Math.floor(Number(entry.monthIndex));
    else if (Number.isFinite(Number(entry.age)) && Number.isFinite(Number(entry.month))) {
      idx = periodIndexFromAgeMonth(Number(entry.age), Number(entry.month));
    } else idx = periodIndexFromAgeMonth(2, 6);
    const period = periodFromIndex(idx);
    const age = Number.isFinite(Number(entry.age)) ? Math.floor(Number(entry.age)) : period.age;
    const yearKey = summerSprintYearKey(age);
    if (!yearKey) continue;
    const year = years[yearKey] || (years[yearKey] = emptySummerSprintYear());
    if (year.races.some((saved) => saved.monthIndex === idx && saved.raceId === raceId)) continue;
    const points = summerSprintPointsForPos(pos);
    year.races.push({
      monthIndex: idx,
      raceId,
      raceName: entry.raceName || race?.name || '',
      month: period.month,
      pos,
      points,
    });
    year.points += points;
    if (pos === 1) year.wins += 1;
  }
  for (const year of Object.values(years)) {
    if (year.wins >= SUMMER_SPRINT_MIN_WINS && year.points >= SUMMER_SPRINT_MIN_POINTS) {
      year.champion = true;
      year.championPoints = year.points;
      year.championWins = year.wins;
    }
  }
  return years;
}

function normalizeSummerSprintAchievement(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rawYear = Number(raw.year ?? raw.age ?? raw.yearKey);
  if (!Number.isFinite(rawYear)) return null;
  const year = Math.floor(rawYear);
  const rawIndex = Number(raw.monthIndex);
  const points = Math.max(0, Math.floor(Number(raw.points) || 0));
  const wins = Math.max(0, Math.floor(Number(raw.wins) || 0));
  return {
    year,
    age: year,
    yearLabel: typeof raw.yearLabel === 'string' && raw.yearLabel.trim() ? raw.yearLabel.trim() : `${year}歳`,
    period: typeof raw.period === 'string' ? raw.period : '',
    monthIndex: Number.isFinite(rawIndex) ? Math.floor(rawIndex) : null,
    points,
    wins,
    reward: Number.isFinite(Number(raw.reward)) ? Math.max(0, Number(raw.reward)) : SUMMER_SPRINT_REWARD,
    horseName: typeof raw.horseName === 'string' && raw.horseName.trim() ? raw.horseName.trim() : '—',
    raceIds: Array.isArray(raw.raceIds)
      ? [...new Set(raw.raceIds.filter((id) => typeof id === 'string' && isSummerSprintRace(id)))]
      : [],
  };
}

function normalizeSummerSprintState(s) {
  if (!s || typeof s !== 'object') return s;
  const raw = s.summerSprint && typeof s.summerSprint === 'object' && !Array.isArray(s.summerSprint)
    ? s.summerSprint
    : {};
  const rawYears = raw.years && typeof raw.years === 'object' && !Array.isArray(raw.years)
    ? raw.years
    : {};
  const years = {};
  for (const [key, value] of Object.entries(rawYears)) {
    const age = Math.floor(Number(key));
    if (!Number.isFinite(age) || age < 0) continue;
    const yearKey = summerSprintYearKey(age);
    if (!yearKey) continue;
    years[yearKey] = normalizeSummerSprintYear(value);
  }
  if (!Object.keys(years).length) {
    Object.assign(years, rebuildSummerSprintYearsFromRaces(s));
  }
  const rawAchievements = Array.isArray(raw.achievements) ? raw.achievements : [];
  const achievements = [];
  const seenYears = new Set();
  for (const item of rawAchievements) {
    const clean = normalizeSummerSprintAchievement(item);
    if (!clean) continue;
    const yearKey = summerSprintYearKey(clean.year);
    if (!yearKey || seenYears.has(yearKey)) continue;
    seenYears.add(yearKey);
    achievements.push(clean);
    const year = years[yearKey] || (years[yearKey] = emptySummerSprintYear());
    year.champion = true;
    year.rewardGranted = true;
    if (!year.championPoints) year.championPoints = clean.points;
    if (!year.championWins) year.championWins = clean.wins;
    if (!year.championPeriod) year.championPeriod = clean.period;
  }
  for (const year of Object.values(years)) {
    if (year.wins >= SUMMER_SPRINT_MIN_WINS && year.points >= SUMMER_SPRINT_MIN_POINTS) {
      year.champion = true;
      if (!year.championPoints) year.championPoints = year.points;
      if (!year.championWins) year.championWins = year.wins;
    }
  }
  s.summerSprint = { years, achievements };
  return s;
}

// ---------------------------------------------------------------------------
// Persistence & state
// ---------------------------------------------------------------------------
function normalizeState(s) {
  if (!s || typeof s !== 'object') return null;
  const safeNumber = (value, fallback, min, max, integer = false) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
    const bounded = Math.max(min, Math.min(max, value));
    return integer ? Math.floor(bounded) : bounded;
  };
  if (!s.breeding || typeof s.breeding !== 'object') s.breeding = { potential: 1, potentialGrade: 'B', sireName: '—', damName: '—' };
  if (!s.horse || typeof s.horse !== 'object') s.horse = {};
  const rawStats = s.stats && typeof s.stats === 'object' && !Array.isArray(s.stats) ? s.stats : {};
  s.stats = Object.fromEntries(STAT_META.map((meta) => [meta.key, safeNumber(rawStats[meta.key], 40, 0, 127)]));
  const rawCaps = s.statCaps && typeof s.statCaps === 'object' && !Array.isArray(s.statCaps) ? s.statCaps : {};
  const statCaps = {};
  for (const meta of STAT_META) {
    if (Object.prototype.hasOwnProperty.call(rawCaps, meta.key)) {
      statCaps[meta.key] = safeNumber(rawCaps[meta.key], 127, 0, 127, true);
    }
  }
  s.statCaps = statCaps;
  s.energy = safeNumber(s.energy, 85, 0, 100);
  s.condition = safeNumber(s.condition, 70, 0, 100);
  if (Object.prototype.hasOwnProperty.call(s, 'fatigue')) {
    s.fatigue = safeNumber(s.fatigue, 0, 0, 100);
  }
  s.money = safeNumber(s.money, 0, 0, Number.MAX_SAFE_INTEGER);
  const savedEffects = s.horse.breedingEffects || s.breeding.breedingEffects || {};
  const safeEffectNumber = (value, fallback, min, max) => {
    const number = Number(value);
    return Math.max(min, Math.min(max, Number.isFinite(number) ? number : fallback));
  };
  s.horse.breedingEffects = {
    lateStartAdd: safeEffectNumber(savedEffects.lateStartAdd, 0, -0.003, 0.15),
    hangMult: safeEffectNumber(savedEffects.hangMult, 1, 0.75, 2.5),
    fatigueMult: safeEffectNumber(savedEffects.fatigueMult, 1, 0.85, 1.5),
    riskLabel: typeof savedEffects.riskLabel === 'string' ? savedEffects.riskLabel : '標準',
    tags: Array.isArray(savedEffects.tags) ? savedEffects.tags.filter((tag) => typeof tag === 'string') : [],
  };
  s.breeding.breedingEffects = { ...s.horse.breedingEffects, tags: [...s.horse.breedingEffects.tags] };
  if (!s.horse.pedigree || typeof s.horse.pedigree !== 'object') s.horse.pedigree = null;
  s.horse.pedigreeTree = normalizePedigreeTree(s.horse.pedigreeTree, s.horse);
  if (s.breeding && typeof s.breeding === 'object') {
    s.breeding.pedigreeTree = normalizePedigreeTree(s.breeding.pedigreeTree, s.horse);
  }
  if (!Array.isArray(s.races)) s.races = [];
  if (!Array.isArray(s.titles)) {
    s.titles = [];
  } else {
    s.titles = [...new Set(s.titles.filter((id) => typeof id === 'string' && !!getRaceById(id)))];
  }
  const validTripleCrowns = new Set(Object.keys(TRIPLE_CROWN_SERIES));
  const rawTripleCrowns = Array.isArray(s.tripleCrowns) ? s.tripleCrowns : [];
  s.tripleCrowns = [...new Set(rawTripleCrowns.filter((id) => typeof id === 'string' && validTripleCrowns.has(id)))];
  normalizeSummerSprintState(s);
  if (!Array.isArray(s.autoLog)) s.autoLog = [];
  // Fill additive defaults for race entries saved before 実戦成長 existed.
  for (const entry of s.races) {
    if (!entry || typeof entry !== 'object') continue;
    if (!entry.rewards || typeof entry.rewards !== 'object') entry.rewards = { prize: 0, gains: {} };
    if (!entry.rewards.gains || typeof entry.rewards.gains !== 'object') entry.rewards.gains = {};
    const rg = entry.rewards.raceGrowth;
    if (!rg || typeof rg !== 'object') {
      entry.rewards.raceGrowth = {
        gains: {}, growthRate: 1, growthStatus: '', victoryBonus: false,
        strongBonus: false, conditionBonus: 0, highGrade: false, message: '',
      };
    } else {
      if (!rg.gains || typeof rg.gains !== 'object') rg.gains = {};
      if (!Number.isFinite(Number(rg.growthRate))) rg.growthRate = 1;
      if (typeof rg.growthStatus !== 'string') rg.growthStatus = '';
      if (typeof rg.victoryBonus !== 'boolean') rg.victoryBonus = false;
      if (typeof rg.strongBonus !== 'boolean') rg.strongBonus = false;
      if (!Number.isFinite(Number(rg.conditionBonus))) rg.conditionBonus = 0;
      if (typeof rg.highGrade !== 'boolean') rg.highGrade = false;
      if (typeof rg.message !== 'string') rg.message = '';
    }
  }
  if (!s.horse || typeof s.horse !== 'object') s.horse = {};
  if (s.horse.sex !== '牝' && s.horse.sex !== '牡') s.horse.sex = '牡';
  normalizeHorseJockeySetup(s.horse);
  normalizeHorseGear(s.horse);
  normalizeHorseTrainer(s.horse);
  normalizeDistanceAptitudeState(s);
  if (s.route !== '芝' && s.route !== 'ダート') s.route = '芝';
  if (typeof s.finalInvited !== 'boolean') s.finalInvited = !!s.arcInvited;
  // Keep the legacy flag in sync so older v4 saves keep loading cleanly.
  s.arcInvited = !!s.finalInvited;
  if (!s.finalResult && s.arcResult) s.finalResult = s.arcResult;
  if (!s.muchaBuri || typeof s.muchaBuri !== 'object') {
    s.muchaBuri = { status: 'none', offeredAge: null, route: null, firstLeg: null, secondLeg: null, rewardGranted: false };
  } else {
    if (typeof s.muchaBuri.status !== 'string') s.muchaBuri.status = 'none';
    if (s.muchaBuri.offeredAge != null && !Number.isFinite(Number(s.muchaBuri.offeredAge))) s.muchaBuri.offeredAge = null;
    if (s.muchaBuri.firstLeg && typeof s.muchaBuri.firstLeg !== 'object') s.muchaBuri.firstLeg = null;
    if (s.muchaBuri.secondLeg && typeof s.muchaBuri.secondLeg !== 'object') s.muchaBuri.secondLeg = null;
    if (typeof s.muchaBuri.rewardGranted !== 'boolean') s.muchaBuri.rewardGranted = false;
  }
  if (typeof s.finished !== 'boolean') s.finished = false;
  if (!s.growthType || !GROWTH_TYPES.some((g) => g.id === s.growthType)) {
    s.growthType = 'normal';
  }
  // Existing saves predate growth-based boarding months. Indexes stay June-based,
  // so current calendar positions are preserved; derive the display start month.
  s.startMonth = getGrowthStartMonth(s.growthType);
  s.startMonthIndex = periodIndexFromAgeMonth(CAREER_START_AGE, s.startMonth);
  const hadMonthIndex = Number.isFinite(Number(s.monthIndex));
  const legacyFinished = s.finished === true && typeof s.retired !== 'boolean' && typeof s.autoRetired !== 'boolean';
  // Migrate legacy fixed-week saves into the month calendar without losing data.
  if (!hadMonthIndex) {
    if (legacyFinished) {
      // A completed legacy career stays completed at the end of the calendar.
      s.monthIndex = MAX_MONTH_INDEX;
    } else {
      const legacyWeek = Number.isFinite(Number(s.week)) ? Number(s.week) : 1;
      s.monthIndex = Math.floor(legacyWeek) - 1;
    }
  }
  s.monthIndex = Math.max(MIN_MONTH_INDEX, Math.min(MAX_MONTH_INDEX, Math.floor(Number(s.monthIndex))));
  s.trainingsThisMonth = safeNumber(s.trainingsThisMonth, 0, 0, 2, true);
  if (typeof s.retired !== 'boolean') s.retired = false;
  if (typeof s.autoRetired !== 'boolean') s.autoRetired = false;
  if (s.retiredAge == null) s.retiredAge = null;
  if (s.retiredMonth == null) s.retiredMonth = null;
  if (typeof s.retiredPeriod !== 'string') s.retiredPeriod = null;
  syncStatePeriod(s);
  // Keep legacy week field in sync for old UI/integrations.
  s.week = s.monthIndex + 1;
  if (s.retired || s.autoRetired) s.finished = true;
  if (s.finished && !s.retired && !s.autoRetired) {
    // Old saves predate the retirement fields; treat them as a completed career.
    s.autoRetired = true;
    s.retiredAge = s.age;
    s.retiredMonth = s.month;
    s.retiredPeriod = periodLabel(s.monthIndex);
  }
  return s;
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || s.version !== SAVE_VERSION || !s.horse || !s.stats) return null;
    const needsMigration = !Number.isFinite(Number(s.monthIndex))
      || !s.growthType
      || Number(s.startMonth) !== getGrowthStartMonth(s.growthType)
      || !Number.isFinite(Number(s.startMonthIndex))
      || !Number.isFinite(Number(s.trainingsThisMonth))
      || typeof s.retired !== 'boolean'
      || typeof s.autoRetired !== 'boolean'
      || typeof s.finalInvited !== 'boolean'
      || typeof s.arcInvited !== 'boolean'
      || !s.summerSprint || typeof s.summerSprint !== 'object'
      || !s.summerSprint.years || typeof s.summerSprint.years !== 'object'
      || !Array.isArray(s.summerSprint.achievements)
      || !Array.isArray(s.tripleCrowns)
      || !s.horse?.sex
      || !hasJockeyId(s.horse?.jockeyId)
      || !isValidRaceStyleChoice(s.horse?.raceStyle)
      || !isValidTempoInstruction(s.horse?.tempoInstruction)
      || !isValidGearId(s.horse?.gearId)
      || typeof s.horse?.usedBlinkers !== 'boolean'
      || !hasTrainerId(s.horse?.trainerId)
      || !s.distanceAptitude
      || !s.distanceRevealed
      || Number(s.week) !== Number(s.monthIndex) + 1
      || (Array.isArray(s.races)
        && s.races.some((r) => r && (!r.rewards || !r.rewards.gains || !r.rewards.raceGrowth || !r.rewards.raceGrowth.gains)));
    const normalized = normalizeState(s);
    migrateLegacyGradedWins(normalized);
    if (needsMigration && !testShortcutActive) { // TEST_SHORTCUT: never migrate/write a slot during an isolated trial.
      // Persist normalized fields additively so legacy saves keep all prior data.
      try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...normalized, version: SAVE_VERSION })); } catch { /* ignore */ }
    }
    return normalized;
  } catch { return null; }
}
function saveState() {
  if (!state) return;
  if (testShortcutActive) return; // TEST_SHORTCUT: the trial horse is memory-only.
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, version: SAVE_VERSION })); } catch { /* ignore */ }
}
function clearSave() {
  if (testShortcutActive) return; // TEST_SHORTCUT: preserve the user's existing career slot.
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}

const OVERSEAS_SYNDICATE_SIRES = [
  { id: 'os-frankel', name: 'フランケル', nameEn: 'Frankel', region: '欧州・芝', line: 'サドラーズウェルズ系', rank: 'S', sharePrice: 2000, resalePrice: 1700, studFee: 320, minBookings: 36, maxBookings: 52 },
  { id: 'os-into-mischief', name: 'イントゥミスチーフ', nameEn: 'Into Mischief', region: '米国・ダート', line: 'ストームキャット系', rank: 'S', sharePrice: 2000, resalePrice: 1700, studFee: 320, minBookings: 36, maxBookings: 52 },
  { id: 'os-dubawi', name: 'ドバウィ', nameEn: 'Dubawi', region: '欧州・芝', line: 'ミスタープロスペクター系', rank: 'A', sharePrice: 1000, resalePrice: 850, studFee: 160, minBookings: 34, maxBookings: 48 },
  { id: 'os-ghostzapper', name: 'ゴーストザッパー', nameEn: 'Ghostzapper', region: '米国・ダート', line: 'ヴァイスリージェント系', rank: 'A', sharePrice: 1000, resalePrice: 850, studFee: 160, minBookings: 34, maxBookings: 48 },
  { id: 'os-siyouni', name: 'シユーニ', nameEn: 'Siyouni', region: '欧州・芝', line: 'ヌレイエフ系', rank: 'B', sharePrice: 500, resalePrice: 425, studFee: 80, minBookings: 30, maxBookings: 46 },
  { id: 'os-tapit', name: 'タピット', nameEn: 'Tapit', region: '米国・ダート', line: 'エーピーインディ系', rank: 'B', sharePrice: 500, resalePrice: 425, studFee: 80, minBookings: 30, maxBookings: 46 },
];

// Persistent meta-progression kept outside the monthly career save so it
// survives retiring a horse and starting the next generation.
function normalizePersistent(p) {
  const out = {
    version: PERSIST_VERSION,
    funds: 0,
    facilities: { ...DEFAULT_FACILITIES },
    customSires: [],
    customDams: [],
    market: { cycleKey: '', lots: [], unseen: true },
    studBusiness: { lastSettledCycleKey: '', lastSummary: null, records: {}, unseen: false },
    overseasSyndicate: { lastSettledCycleKey: '', lastSummary: null, holdings: {}, unseen: false },
    gradedWins: {},
    gradedWinsMigrated: false,
  };
  if (!p || typeof p !== 'object') return out;
  const funds = Number(p.funds);
  out.funds = Number.isFinite(funds) && funds > 0 ? Math.round(funds * 10000) / 10000 : 0;
  const facilities = p.facilities && typeof p.facilities === 'object' ? p.facilities : {};
  for (const key of Object.keys(DEFAULT_FACILITIES)) {
    const level = Number(facilities[key]);
    out.facilities[key] = Number.isFinite(level) && level >= 1
      ? Math.min(5, Math.floor(level))
      : DEFAULT_FACILITIES[key];
  }
  function normalizeHorseStock(items) {
    if (!Array.isArray(items)) return [];
    const seen = new Set();
    return items.filter((item) => {
      if (!item || typeof item !== 'object' || typeof item.id !== 'string') return false;
      const id = item.id;
      if (seen.has(id)) return false;
      seen.add(id);
      if (!item.stats || typeof item.stats !== 'object') return false;
      return true;
    }).map((item) => ({
      ...item,
      name: typeof item.name === 'string' ? item.name : '登録繁殖馬',
      nameEn: typeof item.nameEn === 'string' ? item.nameEn : 'HOME-BRED',
      surface: item.surface === 'ダート' ? 'ダート' : '芝',
      style: typeof item.style === 'string' ? item.style : '差し',
      coat: Number.isFinite(Number(item.coat)) ? Number(item.coat) : 0,
      born: Number.isFinite(Number(item.born)) ? Number(item.born) : 0,
      stats: Object.fromEntries(STAT_META.map((m) => [m.key, Number.isFinite(Number(item.stats[m.key])) ? Number(item.stats[m.key]) : 40])),
      line: typeof item.line === 'string' ? item.line : '自家育成系',
      pedigree: item.pedigree && typeof item.pedigree === 'object' ? item.pedigree : null,
      pedigreeTree: normalizePedigreeTree(item.pedigreeTree, item),
      custom: true,
    }));
  }
  out.customSires = normalizeHorseStock(p.customSires);
  out.customDams = normalizeHorseStock(p.customDams);
  const market = p.market && typeof p.market === 'object' ? p.market : {};
  const lots = Array.isArray(market.lots) ? market.lots.filter((lot) => {
    if (!lot || typeof lot !== 'object' || typeof lot.id !== 'string') return false;
    if (!lot.horse || typeof lot.horse !== 'object' || typeof lot.horse.id !== 'string') return false;
    return Number.isFinite(Number(lot.price));
  }).map((lot) => ({
    ...lot,
    horse: normalizeHorseStock([lot.horse])[0] || lot.horse,
    price: Math.max(1, Math.round(Number(lot.price))),
  })) : [];
  out.market = {
    cycleKey: typeof market.cycleKey === 'string' ? market.cycleKey : '',
    lots,
    unseen: market.unseen !== false,
  };
  const studBusiness = p.studBusiness && typeof p.studBusiness === 'object' ? p.studBusiness : {};
  const nonNegativeInt = (value) => Number.isFinite(Number(value)) ? Math.max(0, Math.round(Number(value))) : 0;
  const rawRecords = studBusiness.records && typeof studBusiness.records === 'object' ? studBusiness.records : {};
  const records = {};
  for (const [sireId, record] of Object.entries(rawRecords)) {
    if (!sireId || !record || typeof record !== 'object') continue;
    records[sireId] = {
      feeTier: ['low', 'standard', 'high'].includes(record.feeTier) ? record.feeTier : 'standard',
      lastYearBookings: nonNegativeInt(record.lastYearBookings),
      lastYearIncome: nonNegativeInt(record.lastYearIncome),
      totalBookings: nonNegativeInt(record.totalBookings),
      totalIncome: nonNegativeInt(record.totalIncome),
    };
  }
  const summary = studBusiness.lastSummary && typeof studBusiness.lastSummary === 'object'
    ? studBusiness.lastSummary
    : null;
  out.studBusiness = {
    lastSettledCycleKey: typeof studBusiness.lastSettledCycleKey === 'string' ? studBusiness.lastSettledCycleKey : '',
    lastSummary: summary ? {
      cycleKey: typeof summary.cycleKey === 'string' ? summary.cycleKey : '',
      totalBookings: nonNegativeInt(summary.totalBookings),
      totalIncome: nonNegativeInt(summary.totalIncome),
      details: Array.isArray(summary.details) ? summary.details.filter((detail) => detail && typeof detail === 'object').map((detail) => ({
        sireId: typeof detail.sireId === 'string' ? detail.sireId : '',
        name: typeof detail.name === 'string' ? detail.name : '登録種牡馬',
        bookings: nonNegativeInt(detail.bookings),
        income: nonNegativeInt(detail.income),
      })) : [],
    } : null,
    records,
    unseen: studBusiness.unseen === true,
  };
  const overseas = p.overseasSyndicate && typeof p.overseasSyndicate === 'object' ? p.overseasSyndicate : {};
  const rawHoldings = overseas.holdings && typeof overseas.holdings === 'object' ? overseas.holdings : {};
  const holdings = {};
  for (const sire of OVERSEAS_SYNDICATE_SIRES) {
    const raw = rawHoldings[sire.id] && typeof rawHoldings[sire.id] === 'object' ? rawHoldings[sire.id] : {};
    holdings[sire.id] = {
      shares: Math.min(5, nonNegativeInt(raw.shares)),
      lastYearBookings: nonNegativeInt(raw.lastYearBookings),
      lastYearDividend: nonNegativeInt(raw.lastYearDividend),
      totalDividend: nonNegativeInt(raw.totalDividend),
    };
  }
  const overseasSummary = overseas.lastSummary && typeof overseas.lastSummary === 'object' ? overseas.lastSummary : null;
  out.overseasSyndicate = {
    lastSettledCycleKey: typeof overseas.lastSettledCycleKey === 'string' ? overseas.lastSettledCycleKey : '',
    lastSummary: overseasSummary ? {
      cycleKey: typeof overseasSummary.cycleKey === 'string' ? overseasSummary.cycleKey : '',
      totalDividend: nonNegativeInt(overseasSummary.totalDividend),
      details: Array.isArray(overseasSummary.details) ? overseasSummary.details.filter((detail) => detail && typeof detail === 'object').map((detail) => ({
        sireId: typeof detail.sireId === 'string' ? detail.sireId : '',
        name: typeof detail.name === 'string' ? detail.name : '海外種牡馬',
        bookings: nonNegativeInt(detail.bookings),
        dividendPerShare: nonNegativeInt(detail.dividendPerShare),
        shares: nonNegativeInt(detail.shares),
        dividend: nonNegativeInt(detail.dividend),
      })) : [],
    } : null,
    holdings,
    unseen: overseas.unseen === true,
  };
  const rawGradedWins = p.gradedWins && typeof p.gradedWins === 'object' && !Array.isArray(p.gradedWins)
    ? p.gradedWins
    : {};
  const gradedWins = {};
  for (const [raceId, raw] of Object.entries(rawGradedWins)) {
    if (!isGradedCollectionRace(raceId) || !raw || typeof raw !== 'object') continue;
    const count = nonNegativeInt(raw.count);
    if (count <= 0) continue;
    const firstHorse = typeof raw.firstHorse === 'string' && raw.firstHorse.trim() ? raw.firstHorse.trim() : '歴代馬';
    const latestHorse = typeof raw.latestHorse === 'string' && raw.latestHorse.trim() ? raw.latestHorse.trim() : firstHorse;
    gradedWins[raceId] = { count, firstHorse, latestHorse };
  }
  out.gradedWins = gradedWins;
  out.gradedWinsMigrated = p.gradedWinsMigrated === true;
  normalizeMarketHorseNames(out);
  return out;
}

function loadPersistent() {
  let parsed = null;
  try {
    const raw = localStorage.getItem(PERSIST_KEY);
    if (raw) parsed = JSON.parse(raw);
  } catch { /* fall through to defaults */ }
  const normalized = normalizePersistent(parsed);
  if (!testShortcutActive) { // TEST_SHORTCUT: avoid normalization writes in an isolated trial.
    try { localStorage.setItem(PERSIST_KEY, JSON.stringify(normalized)); } catch { /* ignore */ }
  }
  return normalized;
}

function savePersistent() {
  if (!persistent) return;
  if (testShortcutActive) return; // TEST_SHORTCUT: rewards/facility changes stay in the disposable in-memory copy.
  try { localStorage.setItem(PERSIST_KEY, JSON.stringify({ ...persistent, version: PERSIST_VERSION })); } catch { /* ignore */ }
}

function clearPersistent() {
  if (testShortcutActive) return; // TEST_SHORTCUT: preserve the user's persistent wallet and facilities.
  try { localStorage.removeItem(PERSIST_KEY); } catch { /* ignore */ }
}

function encodeSaveCode(payload) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeSaveCode(code) {
  if (typeof code !== 'string') throw new Error('invalid code');
  let base64 = code.trim().replace(/-/g, '+').replace(/_/g, '/');
  if (!base64 || base64.length % 4 === 1) throw new Error('invalid code');
  base64 += '='.repeat((4 - base64.length % 4) % 4);
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  const payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (!payload || payload.kind !== 'sky-turf-save' || payload.version !== 1) throw new Error('invalid code');
  if (!payload.persistent || typeof payload.persistent !== 'object') throw new Error('invalid code');
  if (!payload.career || typeof payload.career !== 'object') throw new Error('invalid code');
  return payload;
}

function createTransferPayload() {
  const p = normalizePersistent(ensurePersistent());
  const career = normalizeState(state ? { ...state } : null);
  if (!career) throw new Error('career unavailable');
  return {
    kind: 'sky-turf-save',
    version: 1,
    exportedAt: Date.now(),
    persistent: p,
    career,
  };
}

function validateTransferPayload(payload) {
  const p = normalizePersistent(payload.persistent);
  const career = normalizeState(payload.career);
  if (!career || career.version !== SAVE_VERSION || !career.horse || !career.stats) return null;
  if (!Object.prototype.hasOwnProperty.call(payload.persistent, 'funds')) return null;
  if (!payload.persistent.facilities || typeof payload.persistent.facilities !== 'object') return null;
  return { persistent: p, career: { ...career, version: SAVE_VERSION } };
}

const FACILITY_UPGRADE_COSTS = {
  hill: { 1: 1000, 2: 4000, 3: 9000, 4: 18000 },
  track: { 1: 1000, 2: 3000, 3: 7000, 4: 14000 },
  pool: { 1: 1000, 2: 3500, 3: 8000, 4: 16000 },
  stable: { 1: 1000, 2: 2500, 3: 5500, 4: 11000 },
};
const FACILITY_GRADES = {
  hill: ['簡易坂路', 'ウッド坂路', '屋根付き坂路', '全天候坂路', '蒼穹ハイグレード坂路'],
  track: ['簡易ダート', 'ウッドトラック', '芝ダート併設', '国際規格トラック', '蒼穹ターフトラック'],
  pool: ['簡易プール', '屋根付き円形プール', '温水プール', '高水圧リハビリプール', '蒼穹アクアアリーナ'],
  stable: ['木造厩舎', '換気整備厩舎', '空調完備厩舎', 'パドック併設厩舎', '蒼穹プレミアム厩舎'],
};
const FACILITY_INFO = {
  hill: { name: '坂路', icon: 'hill', bonus: 'スピード・根性 +12%/Lv', detail: '坂路調教の上昇量。Lvごとに体力消費も軽減。' },
  track: { name: 'トラック', icon: 'canter', bonus: 'トラック系調教 +12%/Lv', detail: 'キャンター・併せ馬・ゲート練習の上昇量。スタミナ・切れ味・スタート系にも適用。' },
  pool: { name: 'プール', icon: 'pool', bonus: 'プール調教・回復 +12%/Lv', detail: 'プール調教の上昇量と疲労回復効果。' },
  stable: { name: '厩舎', icon: 'rest', bonus: '休養回復 +15%/Lv', detail: '休養時の体力・調子・気合の回復量。' },
};

function facilityGrade(key, level) {
  const grades = FACILITY_GRADES[key] || [];
  return grades[Math.min(5, Math.max(1, Math.floor(level))) - 1] || '';
}

function facilityUpgradeCost(key, level) {
  return FACILITY_UPGRADE_COSTS[key]?.[level];
}

function facilitiesModalHTML(feedback = '') {
  const p = ensurePersistent();
  const cards = Object.entries(FACILITY_INFO).map(([key, info]) => {
    const level = p.facilities[key];
    const maxed = level >= 5;
    const cost = facilityUpgradeCost(key, level);
    const grade = facilityGrade(key, level);
    const canAfford = cost != null && p.funds >= cost;
    const percentPerLevel = key === 'stable' ? 15 : 12;
    const currentBonus = (level - 1) * percentPerLevel;
    const currentBonusText = currentBonus === 0
      ? '標準（+0%）'
      : `+${currentBonus}%${maxed ? '（最大）' : ''}`;
    const nextLevel = level + 1;
    const nextBonus = (level) * percentPerLevel;
    const nextBonusText = key === 'stable'
      ? `Lv${nextLevel}：休養回復 +${nextBonus}%（+${percentPerLevel}%アップ）`
      : key === 'pool'
        ? `Lv${nextLevel}：調教・回復 +${nextBonus}%（+${percentPerLevel}%アップ）`
        : key === 'hill'
          ? `Lv${nextLevel}：+${nextBonus}%（+${percentPerLevel}%アップ）`
          : `Lv${nextLevel}：+${nextBonus}%（+${percentPerLevel}%アップ）`;
    const detail = key === 'hill'
      ? (level === 1
        ? '坂路調教の上昇量は標準。Lv2以降、調教上昇量と体力消費軽減が強化されます。'
        : `坂路調教の上昇量と体力消費軽減：+${currentBonus}%相当。`)
      : info.detail;
    return `<article class="facility-card">
      <div class="facility-card-head"><span class="facility-icon">${TRAIN_ICON[info.icon] || ''}</span><div><h4>${esc(info.name)}</h4><span class="facility-level">Lv ${level} / 5 ・ ${esc(grade)}</span></div></div>
      <p class="facility-bonus"><b>現在効果：</b>${esc(currentBonusText)}</p>
      <p class="facility-detail">${esc(detail)}</p>
      ${maxed
        ? '<div class="facility-next"><b>次Lv効果：</b>最大レベル到達</div><button type="button" class="facility-upgrade is-max" disabled>MAX</button>'
        : `<div class="facility-next"><b>次Lv効果：</b>${esc(nextBonusText)}</div><div class="facility-cost"><span>強化費用</span><b>${esc(formatFunds(cost))}</b></div><button type="button" class="facility-upgrade" data-action="upgrade-facility" data-facility="${key}" ${canAfford ? '' : 'disabled'}>${canAfford ? '強化する' : '資金不足'}</button>`}
    </article>`;
  }).join('');
  return `<h3 class="modal-title">育成場</h3><div class="modal-body facility-modal"><div class="facility-funds"><span>所持金</span><b>${esc(formatFunds(p.funds))}</b></div>${feedback ? `<div class="facility-feedback" role="status">${esc(feedback)}</div>` : ''}<div class="facility-grid">${cards}</div></div>`;
}

function ensurePersistent() {
  if (!persistent) persistent = loadPersistent();
  persistent = normalizePersistent(persistent);
  if (!persistent.market) persistent.market = { cycleKey: '', lots: [], unseen: true };
  if (!persistent.overseasSyndicate) persistent.overseasSyndicate = { lastSettledCycleKey: '', lastSummary: null, holdings: {}, unseen: false };
  if (!persistent.gradedWins) persistent.gradedWins = {};
  return persistent;
}

function legacyHistoryRaceIds(entry) {
  const ids = new Set();
  const add = (value) => {
    if (typeof value === 'string' && isGradedCollectionRace(value)) ids.add(value);
  };
  if (!entry || typeof entry !== 'object') return ids;
  add(entry.raceId);
  if (Array.isArray(entry.raceIds)) entry.raceIds.forEach(add);
  if (Array.isArray(entry.titles)) entry.titles.forEach(add);
  if (Array.isArray(entry.wins)) {
    for (const win of entry.wins) {
      if (typeof win === 'string') add(win);
      else if (win && typeof win === 'object') add(win.raceId || win.id);
    }
  }
  if (Array.isArray(entry.races)) {
    for (const race of entry.races) {
      if (!race || typeof race !== 'object') continue;
      if (race.pos != null && Number(race.pos) !== 1) continue;
      add(race.raceId || race.id);
    }
  }
  return ids;
}

function migrateLegacyGradedWins(career = null) {
  const p = ensurePersistent();
  if (p.gradedWinsMigrated) return false;
  const addMissing = (raceId, horseName) => {
    if (!isGradedCollectionRace(raceId) || p.gradedWins[raceId]) return false;
    const name = typeof horseName === 'string' && horseName.trim() ? horseName.trim() : '歴代馬';
    p.gradedWins[raceId] = { count: 1, firstHorse: name, latestHorse: name };
    return true;
  };
  if (career) {
    const horseName = career.horse?.name || '愛馬';
    for (const id of legacyHistoryRaceIds(career)) addMissing(id, horseName);
  }
  const legacyLists = new Set([
    'retiredHorses', 'hallOfFame', 'hallOfFameHorses', 'retiredHistory', 'careerHistory', 'legacyHorses',
    ...Object.keys(p).filter((key) => Array.isArray(p[key]) && /(retir|hall|fame|histor|legend|champion|heritage)/i.test(key)),
  ]);
  for (const key of legacyLists) {
    const list = p[key];
    if (!Array.isArray(list)) continue;
    for (const entry of list) {
      const name = entry && typeof entry === 'object'
        ? (entry.name || entry.horseName || (typeof entry.horse === 'string' ? entry.horse : entry.horse?.name) || '歴代馬')
        : '歴代馬';
      for (const id of legacyHistoryRaceIds(entry)) addMissing(id, name);
    }
  }
  p.gradedWinsMigrated = true;
  if (!testShortcutActive) savePersistent();
  return true;
}

function marketCycleKey() {
  if (!state) return 'title';
  const idx = stateMonthIndex(state);
  const period = periodFromIndex(idx);
  return `career-${state.seed || 'none'}-y${period.age}-m${period.month}`;
}

function marketUnseenCount(p = ensurePersistent()) {
  return (p.market?.unseen || p.studBusiness?.unseen) ? 1 : 0;
}

function rankFromAverage(average, allowC = false) {
  if (average >= 62) return 'S';
  if (average >= 57) return 'A';
  if (allowC && average < 52) return 'C';
  return 'B';
}

const STUD_RANK_SETTINGS = {
  S: { fee: 150, min: 8, max: 16 },
  A: { fee: 80, min: 6, max: 14 },
  B: { fee: 40, min: 5, max: 12 },
  C: { fee: 20, min: 4, max: 10 },
};

function studFeeAndRange(horse, feeTier = 'standard') {
  const average = STAT_META.reduce((sum, meta) => sum + (Number(horse?.stats?.[meta.key]) || 0), 0) / STAT_META.length;
  const rank = rankFromAverage(average, true);
  const base = STUD_RANK_SETTINGS[rank];
  const tier = ['low', 'standard', 'high'].includes(feeTier) ? feeTier : 'standard';
  const feeMultiplier = tier === 'low' ? 0.7 : tier === 'high' ? 1.3 : 1;
  const bookingMultiplier = tier === 'low' ? 1.35 : tier === 'high' ? 0.75 : 1;
  const rawFee = base.fee * feeMultiplier;
  const fee = tier === 'standard' ? base.fee : Math.max(5, Math.round(rawFee / 5) * 5);
  return {
    average,
    rank,
    fee,
    minBookings: Math.max(1, Math.round(base.min * bookingMultiplier)),
    maxBookings: Math.max(1, Math.round(base.max * bookingMultiplier)),
  };
}

function settleStudBusinessOnJanuary() {
  if (!state) return false;
  const period = periodFromIndex(stateMonthIndex(state));
  if (period.month !== 1) return false;
  const p = ensurePersistent();
  const cycleKey = januaryMarketKey();
  const business = p.studBusiness;
  if (business.lastSettledCycleKey === cycleKey) return false;

  const details = [];
  let totalBookings = 0;
  let totalIncome = 0;
  for (const sire of p.customSires) {
    if (!sire || typeof sire.id !== 'string') continue;
    const existing = business.records[sire.id] || {
      feeTier: 'standard', lastYearBookings: 0, lastYearIncome: 0, totalBookings: 0, totalIncome: 0,
    };
    const quote = studFeeAndRange(sire, existing.feeTier);
    const bookings = quote.minBookings + Math.floor(Math.random() * (quote.maxBookings - quote.minBookings + 1));
    const income = bookings * quote.fee;
    business.records[sire.id] = {
      feeTier: existing.feeTier,
      lastYearBookings: bookings,
      lastYearIncome: income,
      totalBookings: existing.totalBookings + bookings,
      totalIncome: existing.totalIncome + income,
    };
    totalBookings += bookings;
    totalIncome += income;
    details.push({ sireId: sire.id, name: sire.name || '登録種牡馬', bookings, income });
  }
  p.funds = Math.round((p.funds + totalIncome) * 10000) / 10000;
  business.lastSettledCycleKey = cycleKey;
  business.lastSummary = { cycleKey, totalBookings, totalIncome, details };
  business.unseen = details.length > 0;
  savePersistent();
  if (totalBookings > 0) toast(`種牡馬種付け料収入：計${totalBookings}頭・＋${formatFunds(totalIncome)}`);
  return true;
}

function settleOverseasSyndicateOnJanuary() {
  if (!state) return false;
  const period = periodFromIndex(stateMonthIndex(state));
  if (period.month !== 1) return false;
  const p = ensurePersistent();
  const cycleKey = januaryMarketKey();
  const syndicate = p.overseasSyndicate;
  if (syndicate.lastSettledCycleKey === cycleKey) return false;

  const details = [];
  let totalDividend = 0;
  for (const sire of OVERSEAS_SYNDICATE_SIRES) {
    const holding = syndicate.holdings[sire.id] || { shares: 0, lastYearBookings: 0, lastYearDividend: 0, totalDividend: 0 };
    if (holding.shares < 1) continue;
    const bookings = sire.minBookings + Math.floor(Math.random() * (sire.maxBookings - sire.minBookings + 1));
    const dividendPerShare = Math.round((bookings * sire.studFee) / 40);
    const dividend = dividendPerShare * holding.shares;
    syndicate.holdings[sire.id] = {
      shares: holding.shares,
      lastYearBookings: bookings,
      lastYearDividend: dividend,
      totalDividend: holding.totalDividend + dividend,
    };
    totalDividend += dividend;
    details.push({ sireId: sire.id, name: sire.name, bookings, dividendPerShare, shares: holding.shares, dividend });
  }
  p.funds = Math.round((p.funds + totalDividend) * 10000) / 10000;
  syndicate.lastSettledCycleKey = cycleKey;
  syndicate.lastSummary = { cycleKey, totalDividend, details };
  syndicate.unseen = details.length > 0;
  savePersistent();
  if (totalDividend > 0) toast(`海外シンジケート配当：＋${formatFunds(totalDividend)}`);
  return true;
}

function marketLotId(surface, horseId, cycleKey) {
  return `market-${hashString(`${cycleKey}:${surface}:${horseId}`)}`;
}

const MARKET_TURF_PREFIXES = [
  ['アズール', 'Azure'], ['ルミエール', 'Lumiere'], ['セルリアン', 'Cerulean'],
  ['セレナ', 'Selena'], ['クレール', 'Claire'], ['アイリス', 'Iris'],
  ['フローラ', 'Flora'], ['グレース', 'Grace'], ['ノーブル', 'Noble'], ['ミモザ', 'Mimosa'],
];
const MARKET_DIRT_PREFIXES = [
  ['アンバー', 'Amber'], ['クリムゾン', 'Crimson'], ['スカーレット', 'Scarlet'],
  ['サハラ', 'Sahara'], ['シエラ', 'Sierra'], ['コッパー', 'Copper'],
  ['サンダー', 'Thunder'], ['ブロンズ', 'Bronze'], ['テラ', 'Terra'], ['キャニオン', 'Canyon'],
];
const MARKET_SUFFIXES = [
  ['ミューズ', 'Muse'], ['ソング', 'Song'], ['ティアラ', 'Tiara'],
  ['フェアリー', 'Fairy'], ['ウィッシュ', 'Wish'], ['メロディ', 'Melody'],
  ['ブリーズ', 'Breeze'], ['レディ', 'Lady'], ['ローズ', 'Rose'], ['ベル', 'Belle'],
];

function marketReservedHorseNames(p = ensurePersistent()) {
  const used = new Set();
  for (const dam of BREEDING_DAMS) {
    if (dam?.name) used.add(dam.name);
    if (dam?.nameEn) used.add(dam.nameEn);
  }
  for (const horse of p?.customDams || []) {
    if (horse?.name) used.add(horse.name);
    if (horse?.nameEn) used.add(horse.nameEn);
  }
  for (const lot of p?.market?.lots || []) {
    if (lot?.horse?.name) used.add(lot.horse.name);
    if (lot?.horse?.nameEn) used.add(lot.horse.nameEn);
  }
  return used;
}

function generateMarketHorseName(surface, seed, p = ensurePersistent()) {
  const used = marketReservedHorseNames(p);
  const prefixes = surface === 'ダート' ? MARKET_DIRT_PREFIXES : MARKET_TURF_PREFIXES;
  let x = (Number(seed) >>> 0) || 1;
  const random = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
  for (let attempt = 0; attempt < prefixes.length * MARKET_SUFFIXES.length; attempt++) {
    const prefixIndex = (Math.floor(random() * prefixes.length) + attempt) % prefixes.length;
    const suffixIndex = (Math.floor(random() * MARKET_SUFFIXES.length) + attempt) % MARKET_SUFFIXES.length;
    const [prefixJa, prefixEn] = prefixes[prefixIndex];
    const [suffixJa, suffixEn] = MARKET_SUFFIXES[suffixIndex];
    const name = `${prefixJa}・${suffixJa}`;
    const nameEn = `${prefixEn} ${suffixEn}`;
    if (!used.has(name) && !used.has(nameEn)) return { name, nameEn };
  }
  let n = 1;
  while (true) {
    const [prefixJa, prefixEn] = prefixes[n % prefixes.length];
    const [suffixJa, suffixEn] = MARKET_SUFFIXES[n % MARKET_SUFFIXES.length];
    const name = `${prefixJa}・${suffixJa}${n}`;
    const nameEn = `${prefixEn} ${suffixEn} ${n}`;
    if (!used.has(name) && !used.has(nameEn)) return { name, nameEn };
    n++;
  }
}

function normalizeMarketHorseNames(p) {
  if (!p || !p.market) return;
  const used = marketReservedHorseNames(p);
  for (const lot of p.market.lots || []) {
    const horse = lot?.horse;
    if (!horse) continue;
    const isTemporary = typeof horse.name === 'string'
      && (/^(芝繁殖牝馬|ダート繁殖牝馬)/.test(horse.name) || /^MARKET DAM/i.test(horse.nameEn || ''));
    if (!isTemporary) continue;
    used.delete(horse.name);
    used.delete(horse.nameEn);
    const generated = generateMarketHorseName(horse.surface === 'ダート' ? 'ダート' : '芝', hashString(`${lot.id || ''}:${horse.id || ''}:rename`), p);
    horse.name = generated.name;
    horse.nameEn = generated.nameEn;
    used.add(generated.name);
    used.add(generated.nameEn);
  }
  for (const horse of p.customDams || []) {
    if (!horse) continue;
    if (typeof horse.name === 'string' && /^(芝繁殖牝馬|ダート繁殖牝馬)/.test(horse.name)) {
      const generated = generateMarketHorseName(horse.surface === 'ダート' ? 'ダート' : '芝', hashString(`${horse.id || ''}:owned-rename`), p);
      horse.name = generated.name;
      horse.nameEn = generated.nameEn;
      used.add(generated.name);
      used.add(generated.nameEn);
    }
  }
}

function marketHorseStats(base, horseId, cycleKey) {
  const rngSeed = hashString(`${cycleKey}:lot:${horseId}`);
  // Deterministic within a cycle, with a moderately strong cap band.
  let x = (rngSeed >>> 0) || 1;
  const random = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
  const stats = {};
  for (const meta of STAT_META) {
    const baseValue = Number(base.stats?.[meta.key]) || 60;
    stats[meta.key] = Math.max(55, Math.min(96, Math.round(baseValue + (random() * 10 - 5))));
  }
  return stats;
}

function generateMarketLots(cycleKey) {
  // Read the current persistent snapshot once without replacing the caller's
  // reference via ensurePersistent() during lot generation.
  const namePersistent = persistent || loadPersistent();
  const lots = [];
  for (const surface of ['芝', 'ダート']) {
    const sires = getSiresForSurface(surface);
    const dams = getDamsForSurface(surface);
    for (let i = 0; i < 2; i++) {
      const dam = dams[(hashString(`${cycleKey}:${surface}:dam:${i}`) >>> 0) % dams.length];
      const sirePool = sires.length ? sires : dams;
      const sire = sirePool[(hashString(`${cycleKey}:${surface}:sire:${i}`) >>> 0) % sirePool.length];
      const seed = hashString(`${cycleKey}:${surface}:lot:${i}`);
      const foal = breedFoal(sire, dam, seed);
      const baseStats = foal.stats;
      const stats = Object.fromEntries(STAT_META.map((meta) => [
        meta.key,
        Math.max(55, Math.min(96, Number(baseStats[meta.key]) + ((seed >>> (meta.key.length % 16)) % 9 - 4))),
      ]));
      const average = STAT_META.reduce((sum, meta) => sum + stats[meta.key], 0) / STAT_META.length;
      const rank = rankFromAverage(average);
      const price = rank === 'S' ? 2600 : rank === 'A' ? 1800 : 1200;
      const marketName = generateMarketHorseName(surface, seed ^ (i + 1) * 2654435761, namePersistent);
      const horse = {
        id: marketLotId(surface, `${dam.id}:${i}`, cycleKey),
        name: marketName.name,
        nameEn: marketName.nameEn,
        sex: '牝',
        surface,
        style: foal.style,
        coat: foal.coat,
        born: (periodFromIndex(state ? stateMonthIndex(state) : 0)?.age || 2) * 100 + (periodFromIndex(state ? stateMonthIndex(state) : 0)?.month || 1),
        stats,
        line: foal.line || 'セリ市育成系',
        pedigree: foal.pedigree,
        pedigreeTree: foal.pedigreeTree,
        custom: true,
        marketRank: rank,
      };
      lots.push({ id: marketLotId(surface, `${dam.id}:${i}`, cycleKey), horse, price, rank, sold: false });
    }
  }
  return lots;
}

function refreshMarket(force = false) {
  const p = ensurePersistent();
  const period = state ? periodFromIndex(stateMonthIndex(state)) : null;
  if (!force && period?.month === 1) {
    refreshMarketOnJanuary();
    return ensurePersistent().market;
  }
  const key = marketCycleKey();
  if (!force && p.market?.cycleKey === key && Array.isArray(p.market.lots) && p.market.lots.length > 0) return p.market;
  const lots = generateMarketLots(key);
  const latest = ensurePersistent();
  latest.market = { cycleKey: key, lots, unseen: true };
  savePersistent();
  return latest.market;
}

function januaryMarketKey() {
  if (!state) return '';
  const period = periodFromIndex(stateMonthIndex(state));
  return `jan-${state.seed || 'none'}-${period.age}`;
}

function refreshMarketOnJanuary() {
  if (!state) return;
  const period = periodFromIndex(stateMonthIndex(state));
  if (period.month !== 1) return;
  const p = ensurePersistent();
  const key = januaryMarketKey();
  if (p.market?.cycleKey !== key || !Array.isArray(p.market.lots) || p.market.lots.length === 0) {
    const lots = generateMarketLots(key);
    const latest = ensurePersistent();
    latest.market = { cycleKey: key, lots, unseen: true };
    savePersistent();
  }
}

function stockStatsHTML(stats) {
  return STAT_META.map((meta) => `<span>${esc(meta.label)} <b>${Number(stats?.[meta.key]) || 0}</b></span>`).join('');
}

function completeMonthAndRefreshMarket(targetState) {
  completeMonth(targetState);
  settleStudBusinessOnJanuary();
  settleOverseasSyndicateOnJanuary();
  refreshMarketOnJanuary();
  refreshMarket();
}

function marketModalHTML(feedback = '') {
  refreshMarketOnJanuary();
  refreshMarket();
  const p = ensurePersistent();
  const tab = ['stable', 'stud'].includes(ui.marketTab) ? ui.marketTab : 'auction';
  const rawLots = Array.isArray(p.market?.lots) ? p.market.lots : [];
  const lots = rawLots.filter((lot) => !lot.sold);
  const auctionCards = lots.map((lot) => {
    const horse = lot.horse;
    const confirm = ui.marketConfirm?.kind === 'buy' && ui.marketConfirm.id === lot.id;
    return `<article class="market-card">
      <div class="market-card-head"><div><span class="market-rank market-rank--${lot.rank}">${esc(lot.rank)}ランク</span><h4>${esc(horse.name)}</h4></div><span class="market-surface">${esc(horse.surface)}</span></div>
      ${pedigreeTableHTML(normalizePedigreeTree(horse.pedigreeTree, horse), {})}
      <div class="market-stats">${stockStatsHTML(horse.stats)}</div>
      <div class="market-price"><span>セリ価格</span><b>${esc(formatFunds(lot.price))}</b></div>
      ${confirm
        ? `<div class="market-confirm"><b>購入しますか？</b><div><button type="button" class="btn btn-outline" data-action="market-confirm-cancel">キャンセル</button><button type="button" class="btn btn-gold" data-action="market-buy-confirm" data-lot-id="${esc(lot.id)}">購入確定</button></div></div>`
        : `<button type="button" class="btn btn-gold market-action" data-action="market-buy" data-lot-id="${esc(lot.id)}" ${p.funds >= lot.price ? '' : 'disabled'}>${p.funds >= lot.price ? '購入する' : '資金不足'}</button>`}
    </article>`;
  }).join('');

  const fixedDamIds = new Set(BREEDING_DAMS.map((dam) => dam.id));
  const dams = p.customDams.filter((horse) => horse && horse.custom !== false && !fixedDamIds.has(horse.id));
  const stableCards = dams.length ? dams.map((horse) => {
    const confirm = ui.marketConfirm?.kind === 'sell' && ui.marketConfirm.id === horse.id;
    const sellPrice = Math.max(300, Math.round(Number(horse.born) ? 600 : 600));
    return `<article class="market-card market-card--stable">
      <div class="market-card-head"><div><h4>${esc(horse.name)}</h4><span class="market-line">${esc(horse.line || '自家育成系')}</span></div><span class="market-surface">${esc(horse.surface)}</span></div>
      ${pedigreeTableHTML(normalizePedigreeTree(horse.pedigreeTree, horse), {})}
      <div class="market-stats">${stockStatsHTML(horse.stats)}</div>
      <div class="market-price"><span>売却予定額</span><b>${esc(formatFunds(sellPrice))}</b></div>
      ${confirm
        ? `<div class="market-confirm"><b>売却しますか？</b><div><button type="button" class="btn btn-outline" data-action="market-confirm-cancel">キャンセル</button><button type="button" class="btn btn-gold" data-action="market-sell-confirm" data-horse-id="${esc(horse.id)}">売却確定</button></div></div>`
        : `<button type="button" class="btn btn-outline market-action" data-action="market-sell" data-horse-id="${esc(horse.id)}">売却する</button>`}
    </article>`;
  }).join('') : '<div class="market-empty">自家繁殖牝馬はまだ登録されていません。</div>';

  const studs = p.customSires.filter((horse) => horse && horse.sex === '牡');
  const studCards = studs.length ? studs.map((horse) => {
    const record = p.studBusiness.records[horse.id] || { feeTier: 'standard', lastYearBookings: 0, lastYearIncome: 0, totalBookings: 0, totalIncome: 0 };
    const quote = studFeeAndRange(horse, record.feeTier);
    const tierLabels = { low: 'low', standard: 'standard', high: 'high' };
    return `<article class="market-card stud-card">
      <div class="market-card-head"><div><span class="market-rank market-rank--${quote.rank}">${esc(quote.rank)}ランク</span><h4>${esc(horse.name)}</h4></div><span class="market-surface">${esc(horse.surface)}</span></div>
      ${pedigreeTableHTML(normalizePedigreeTree(horse.pedigreeTree, horse), {})}
      <div class="market-stats">${stockStatsHTML(horse.stats)}</div>
      <div class="stud-quote"><div><span>種付け料</span><b>${esc(formatFunds(quote.fee))}</b></div><div><span>年間頭数目安</span><b>${quote.minBookings}〜${quote.maxBookings}頭</b></div></div>
      <div class="stud-tier" role="group" aria-label="種付け料率">${Object.keys(tierLabels).map((tier) => `<button type="button" class="stud-tier-btn ${record.feeTier === tier ? 'is-active' : ''}" data-action="stud-tier" data-sire-id="${esc(horse.id)}" data-tier="${tier}">${tier === 'low' ? 'low・安' : tier === 'high' ? 'high・高' : 'standard・標準'}</button>`).join('')}</div>
      <div class="stud-record"><div><span>直近決算</span><b>${record.lastYearBookings}頭 / ${esc(formatFunds(record.lastYearIncome))}</b></div><div><span>通算実績</span><b>${record.totalBookings}頭 / ${esc(formatFunds(record.totalIncome))}</b></div></div>
    </article>`;
  }).join('') : '<div class="market-empty">供用中の自家生産牡馬はまだ登録されていません。</div>';

  const summary = p.studBusiness.lastSummary;
  const summaryHTML = summary
    ? `<div class="stud-summary"><div class="stud-summary-head"><b>直近の種牡馬決算</b><span>${esc(summary.cycleKey)}</span></div><div class="stud-summary-total"><span>合計</span><b>${summary.totalBookings}頭 / ${esc(formatFunds(summary.totalIncome))}</b></div>${summary.details.map((detail) => `<div class="stud-summary-row"><span>${esc(detail.name)}</span><b>${detail.bookings}頭 / ${esc(formatFunds(detail.income))}</b></div>`).join('')}</div>`
    : '<div class="market-empty stud-summary-empty">まだ種牡馬収入の決算はありません。</div>';

  const overseasSummary = p.overseasSyndicate.lastSummary;
  const overseasSummaryHTML = overseasSummary
    ? `<div class="stud-summary overseas-summary"><div class="stud-summary-head"><b>直近1月の海外シンジケート配当</b><span>${esc(overseasSummary.cycleKey)}</span></div><div class="stud-summary-total"><span>合計配当</span><b>＋${esc(formatFunds(overseasSummary.totalDividend))}</b></div>${overseasSummary.details.map((detail) => `<div class="stud-summary-row"><span>${esc(detail.name)}（${detail.shares}口）</span><b>${detail.bookings}頭 / ＋${esc(formatFunds(detail.dividend))}</b></div>`).join('')}</div>`
    : '<div class="market-empty stud-summary-empty">まだ海外シンジケート配当の決算はありません。</div>';
  const overseasCards = OVERSEAS_SYNDICATE_SIRES.map((sire) => {
    const holding = p.overseasSyndicate.holdings[sire.id] || { shares: 0, lastYearBookings: 0, lastYearDividend: 0, totalDividend: 0 };
    const shares = holding.shares;
    const sellConfirm = ui.marketConfirm?.kind === 'overseas-sell' && ui.marketConfirm.id === sire.id;
    const buyDisabled = p.funds < sire.sharePrice || shares >= 5;
    return `<article class="market-card overseas-card">
      <div class="market-card-head"><div><span class="market-rank market-rank--${sire.rank}">${esc(sire.rank)}ランク</span><h4>${esc(sire.name)} <small>${esc(sire.nameEn)}</small></h4></div><span class="market-surface">${esc(sire.region)}</span></div>
      <div class="overseas-line"><span>系統</span><b>${esc(sire.line)}</b></div>
      <div class="stud-quote"><div><span>1口価格</span><b>${esc(formatFunds(sire.sharePrice))}</b></div><div><span>種付け料</span><b>${esc(formatFunds(sire.studFee))}</b></div><div><span>想定頭数／年</span><b>${sire.minBookings}〜${sire.maxBookings}頭</b></div><div><span>保有口数</span><b>${shares} / 5口</b></div></div>
      <div class="stud-record"><div><span>前年種付け・配当</span><b>${holding.lastYearBookings}頭 / ＋${esc(formatFunds(holding.lastYearDividend))}</b></div><div><span>通算配当</span><b>＋${esc(formatFunds(holding.totalDividend))}</b></div></div>
      ${sellConfirm
        ? `<div class="market-confirm"><b>1口売却しますか？（取得価格の85%）</b><div><button type="button" class="btn btn-outline" data-action="market-confirm-cancel">戻る</button><button type="button" class="btn btn-gold" data-action="overseas-sell-confirm" data-sire-id="${esc(sire.id)}">確定</button></div></div>`
        : `<div class="overseas-actions"><button type="button" class="btn btn-gold market-action" data-action="overseas-buy" data-sire-id="${esc(sire.id)}" ${buyDisabled ? 'disabled' : ''}>${shares >= 5 ? '上限達成' : p.funds < sire.sharePrice ? '資金不足' : '1口購入'}</button><button type="button" class="btn btn-outline market-action" data-action="overseas-sell" data-sire-id="${esc(sire.id)}" ${shares >= 1 ? '' : 'disabled'}>1口売却</button></div>`}
    </article>`;
  }).join('');

  const studSubTab = ui.studSubTab === 'overseas' ? 'overseas' : 'home';
  const studSubTabs = tab === 'stud' ? `<div class="stud-sub-tabs" role="tablist"><button type="button" class="stud-sub-tab ${studSubTab === 'home' ? 'is-active' : ''}" data-action="stud-sub-tab" data-sub-tab="home"><span class="stud-sub-label">自家供用</span><span class="stud-sub-count">${p.customSires.length}</span></button><button type="button" class="stud-sub-tab ${studSubTab === 'overseas' ? 'is-active' : ''}" data-action="stud-sub-tab" data-sub-tab="overseas"><span class="stud-sub-label">海外シンジケート ${p.overseasSyndicate.unseen ? '<span class="stud-new">NEW</span>' : ''}</span><span class="stud-sub-count">${OVERSEAS_SYNDICATE_SIRES.length}</span></button></div>` : '';

  return `<h3 class="modal-title">繁殖市場</h3><div class="modal-body market-modal"><div class="facility-funds market-funds"><span>所持金</span><b>${esc(formatFunds(p.funds))}</b></div><div class="market-tabs" role="tablist"><button type="button" class="market-tab ${tab === 'auction' ? 'is-active' : ''}" data-action="market-tab" data-tab="auction">セリ市 <span>${lots.length}</span></button><button type="button" class="market-tab ${tab === 'stable' ? 'is-active' : ''}" data-action="market-tab" data-tab="stable">自家牧場 <span>${dams.length}</span></button><button type="button" class="market-tab ${tab === 'stud' ? 'is-active' : ''}" data-action="market-tab" data-tab="stud">種牡馬 <span>${studs.length}</span></button></div>${feedback ? `<div class="facility-feedback" role="status">${esc(feedback)}</div>` : ''}${tab === 'stud' ? `${studSubTabs}${studSubTab === 'overseas' ? `${overseasSummaryHTML}<div class="market-grid stud-grid">${overseasCards}</div>` : `${summaryHTML}<div class="market-grid stud-grid">${studCards}</div>`}` : `<div class="market-grid">${tab === 'auction' ? (auctionCards || '<div class="market-empty">本日上場馬はありません。</div>') : stableCards}</div>`}</div>`;
}

let state = null;
let persistent = null;
let testShortcutActive = false; // TEST_SHORTCUT: non-persistent disposable race/event test mode.
let testShortcutBackup = null; // TEST_SHORTCUT: original in-memory career/meta snapshot for immediate restoration.
let titleSave = null;
let renderedScreen = null;
let titleAnim = null;
let raceLoop = null;

const ui = {
  screen: 'title',
  speed: 2,
  lastTraining: null,
  result: null,
  raceRun: null,
  route: null,
  breeding: null,
  naming: null,
  selectedRaceId: null,
  raceProgramFilter: 'all',
  raceProgramSelectedId: null,
  gradedSurfaceFilter: 'all',
  gradedGradeFilter: 'all',
  gradedWinsCategory: 'all',
  gradedWinsUnbeatenOnly: false,
  trainingMode: 'auto',
  manualTrainingId: null,
  manualIntensityId: 'normal',
  marketTab: 'auction',
  studSubTab: 'home',
  marketConfirm: null,
  preDebutAuto: null,
  helpOpen: false,
  paddockHorseNum: 8,
  trainerJockeyDisclosure: { raceKey: null, open: false },
};

// ---------------------------------------------------------------------------
// Production (breeding) helpers
// ---------------------------------------------------------------------------
function ensureBreeding() {
  if (!ui.breeding) ui.breeding = { seed: randomSeed() >>> 0, sireId: null, damId: null };
  return ui.breeding;
}

function pedigreeNodeName(node, fallback = '') {
  if (typeof node === 'string') return node || fallback;
  if (!node || typeof node !== 'object') return fallback;
  return node.name || node.nameEn || fallback;
}

function normalizePedigreeNode(node, fallbackName = '') {
  if (typeof node === 'string') {
    return node ? { name: node } : null;
  }
  if (!node || typeof node !== 'object') {
    return fallbackName ? { name: fallbackName } : null;
  }
  const name = pedigreeNodeName(node, fallbackName);
  if (!name) return null;
  const normalized = { name };
  if (typeof node.line === 'string' && node.line) normalized.line = node.line;
  const sire = normalizePedigreeNode(node.sire);
  const dam = normalizePedigreeNode(node.dam);
  if (sire) normalized.sire = sire;
  if (dam) normalized.dam = dam;
  return normalized;
}

function fallbackPedigreeNode(horse, role) {
  if (!horse) return null;
  const ped = horse.pedigree && typeof horse.pedigree === 'object' ? horse.pedigree : {};
  const preferredTree = role === 'sire'
    ? (horse.pedigreeTree?.sire || horse.pedigreeTree?.dam)
    : (horse.pedigreeTree?.dam || horse.pedigreeTree?.sire);
  const name = role === 'dam'
    ? (ped.dam || horse.name || horse.nameEn || '')
    : role === 'sire'
      ? (ped.sire || horse.name || horse.nameEn || '')
      : '';

  const node = normalizePedigreeNode(preferredTree, name);
  if (node) return node;
  if (!name) return null;

  const result = { name };
  if (typeof horse.line === 'string' && horse.line) result.line = horse.line;

  // 旧形式 pedigree: sire=父名, damSire=父父名, dam=母名
  const sireName = ped.sire || '';
  const damName = ped.dam || '';
  if (role === 'sire') {
    const father = ped.damSire || '';
    if (father) result.sire = normalizePedigreeNode(father);
    if (damName) result.dam = normalizePedigreeNode(damName);
  } else if (role === 'dam') {
    if (sireName) result.sire = normalizePedigreeNode(sireName);
    if (damName) result.dam = normalizePedigreeNode(damName);
  }
  return result;
}

function normalizePedigreeTree(tree, horse = null) {
  if (tree && typeof tree === 'object') {
    const normalizedSire = normalizePedigreeNode(tree.sire);
    const normalizedDam = normalizePedigreeNode(tree.dam);
    if (normalizedSire || normalizedDam) {
      return {
        ...(normalizedSire ? { sire: normalizedSire } : {}),
        ...(normalizedDam ? { dam: normalizedDam } : {}),
      };
    }
  }
  if (!horse) return null;
  const fallbackSire = fallbackPedigreeNode(horse, 'sire');
  const fallbackDam = fallbackPedigreeNode(horse, 'dam');
  return fallbackSire || fallbackDam ? {
    ...(fallbackSire ? { sire: fallbackSire } : {}),
    ...(fallbackDam ? { dam: fallbackDam } : {}),
  } : null;
}

function currentFoal() {
  const b = ensureBreeding();
  const p = ensurePersistent();
  const sire = b.sireId
    ? (getSireById(b.sireId) || p.customSires.find((item) => item.id === b.sireId))
    : null;
  const dam = b.damId
    ? (getDamById(b.damId) || p.customDams.find((item) => item.id === b.damId))
    : null;
  if (!sire || !dam) return { sire, dam, foal: null };
  return { sire, dam, foal: breedFoal(sire, dam, b.seed) };
}

function createState(naming) {
  const b = ensureBreeding();
  const p = ensurePersistent();
  const sire = getSireById(b.sireId) || p.customSires.find((item) => item.id === b.sireId);
  const dam = getDamById(b.damId) || p.customDams.find((item) => item.id === b.damId);
  const foal = breedFoal(sire, dam, b.seed);
  const route = selectedRoute();
  const seed = randomSeed() >>> 0;
  const growthType = rollGrowthType(`${seed}:${b.seed}`);
  const startMonth = getGrowthStartMonth(growthType);
  const startIndex = periodIndexFromAgeMonth(CAREER_START_AGE, startMonth);
  const period = periodFromIndex(startIndex);
  const newState = {
    version: SAVE_VERSION,
    seed,
    route: route.id,
    breeding: {
      seed: b.seed,
      sireId: sire.id,
      damId: dam.id,
      sireName: sire.name,
      damName: dam.name,
      potential: foal.potential,
      potentialGrade: foal.potentialGrade,
      breedingEffects: { ...foal.breedingEffects, tags: [...foal.breedingEffects.tags] },
      pedigreeTree: foal.pedigreeTree,
    },
    horse: {
      name: naming.name.trim() || DEFAULT_HORSE.name,
      sex: naming.sex === '牝' ? '牝' : '牡',
      style: foal.style,
      breedingEffects: { ...foal.breedingEffects, tags: [...foal.breedingEffects.tags] },
      jockeyId: DEFAULT_JOCKEY_ID,
      raceStyle: 'auto',
      tempoInstruction: DEFAULT_TEMPO_INSTRUCTION,
      gearId: DEFAULT_GEAR_ID,
      usedBlinkers: false,
      trainerId: hasTrainerId(naming.trainerId) ? String(naming.trainerId) : DEFAULT_TRAINER_ID,
      silkId: naming.silkId,
      coat: foal.coat,
      line: foal.line,
      pedigree: foal.pedigree,
      pedigreeTree: foal.pedigreeTree,
    },
    monthIndex: startIndex,
    startMonth,
    startMonthIndex: startIndex,
    age: period.age,
    month: period.month,
    week: startIndex + 1,
    growthType,
    trainingsThisMonth: 0,
    energy: 85,
    condition: 70,
    stats: startingStatsForGrowthType(foal.stats, growthType),
    statCaps: { ...foal.statCaps },
    money: 0,
    races: [],
    titles: [],
    tripleCrowns: [],
    summerSprint: { years: {}, achievements: [] },
    finalInvited: false,
    arcInvited: false,
    muchaBuri: { status: 'none', offeredAge: null, route: null, firstLeg: null, secondLeg: null, rewardGranted: false },
    finished: false,
    retired: false,
    autoRetired: false,
    retiredAge: null,
    retiredMonth: null,
    retiredPeriod: null,
    g1Result: null,
    finalResult: null,
    arcResult: null,
    autoLog: [],
    createdAt: Date.now(),
  };
  normalizeDistanceAptitudeState(newState);
  return newState;
}

// Build the 8-runner field: rivals 1-7 plus the player's horse as #8.
function buildField(race) {
  const silks = activeSilks();
  const setup = getHorseJockeySetup(state.horse);
  const playerGear = getHorseGearState(state.horse);
  const monthIdx = stateMonthIndex(state);
  const player = {
    num: 8,
    name: state.horse.name,
    jockey: setup.jockey.name,
    jockeyId: setup.jockeyId,
    trainerId: getHorseTrainer(state.horse).id,
    raceStyle: setup.raceStyle,
    tempoInstruction: setup.tempoId,
    naturalStyle: setup.naturalStyle,
    style: setup.effectiveStyle,
    gearId: playerGear.gearId,
    gearFirstBlinker: playerGear.isFirstBlinkers,
    stats: { ...state.stats },
    form: [],
    comment: '',
    silks,
    coat: state.horse.coat,
    profile: playerProfileFor(race),
    isPlayer: true,
    formBoost: formBoostFrom(state.energy, state.condition),
    aptitudeMod: APTITUDE_PERFORMANCE[state.distanceAptitude?.[getDistanceCategory(race?.distance).id]] || 0,
  };
  const isInvitational = isJockeyInvitationalRace(race);
  const invitedPool = isInvitational
    ? INVITED_JOCKEYS.slice().sort((a, b) => (
      hashString(`${state.seed}:${race.id}:${a.id}:invited-order`)
      - hashString(`${state.seed}:${race.id}:${b.id}:invited-order`)
    ))
    : [];
  const usedInvited = new Set();
  const rivals = race.rivals.map((h) => {
    const assigned = assignRivalGear(race, h, `${state.seed}:${monthIdx}:${race.id}:${h.num}:${h.name}`);
    let invitedJockey = null;
    if (invitedPool.length) {
      const available = invitedPool.filter((jockey) => !usedInvited.has(jockey.id));
      const fit = available.find((jockey) => Array.isArray(jockey.fitStyles) && jockey.fitStyles.includes(h.style));
      invitedJockey = fit || available[0] || invitedPool[0];
      if (invitedJockey) usedInvited.add(invitedJockey.id);
    }
    return {
      ...h,
      jockey: invitedJockey ? invitedJockey.name : h.jockey,
      invitedJockey,
      gearId: assigned.gearId,
      gearFirstBlinker: assigned.firstBlinker,
      highTension: assigned.highTension,
    };
  });
  return [...rivals, player];
}

function monthResult(monthIndex) {
  return state ? state.races.find((r) => raceEntryMonthIndex(r) === monthIndex) : null;
}

// ---------------------------------------------------------------------------
// Chrome: topbar, footer, modal, toast
// ---------------------------------------------------------------------------
function renderChrome() {
  const topbar = document.getElementById('topbar');
  const footer = document.getElementById('footer');
  const inCareer = !!state && ['stable', 'race', 'raceview', 'result', 'invite', 'ending'].includes(ui.screen);
  const hideMeta = ['raceview'].includes(ui.screen);

  let meta = '';
  if (inCareer && !hideMeta) {
    settleStudBusinessOnJanuary();
    settleOverseasSyndicateOnJanuary();
    refreshMarketOnJanuary();
    if (ui.screen === 'ending') {
      meta = `<span class="meta-chip meta-chip--gold">CAREER COMPLETE</span>`;
    } else {
      const p = statePeriod();
      meta += `<span class="meta-chip meta-chip--gold"><b>${p.age}歳 ${p.month}月</b></span>`;
    }
    const p = ensurePersistent();
      meta += `<span class="meta-chip meta-chip--funds" title="周回を引き継ぐ所持金"><span class="funds-label">資金</span><b>${esc(formatFunds(p.funds))}</b></span>`;
    meta += `<button type="button" class="facility-open-btn" data-action="open-facilities" title="育成場">育成場</button>`;
    meta += `<button type="button" class="market-open-btn" data-action="open-market" title="繁殖牝馬セリ市">セリ市${marketUnseenCount() ? '<span class="market-new">NEW</span>' : ''}</button>`;
    if (ui.screen !== 'ending') {
      meta += `<span class="meta-chip meta-optional">賞金 <b>${esc(formatMoney(state.money))}</b></span>`;
      meta += `<span class="meta-chip meta-optional">成績 <b>${state.races.length}戦${winsCount()}勝</b></span>`;
    }
  }

  topbar.innerHTML = `
    <div class="topbar-inner">
      <button type="button" class="brand" data-action="go-title" aria-label="タイトル画面へ">
        <span class="brand-mark" aria-hidden="true">蒼</span>
        <span class="brand-text"><strong>蒼穹のターフ</strong><small>SKY TURF DERBY</small></span>
      </button>
      <div class="topbar-meta">${meta}</div>
      <div class="topbar-actions">
        <button type="button" class="icon-btn" data-action="open-graded-wins" aria-label="重賞制覇一覧" title="重賞制覇一覧">${ICON.medal}</button>
        <button type="button" class="icon-btn" data-action="open-graded-races" aria-label="重賞一覧" title="重賞一覧">${ICON.trophy}</button>
        <button type="button" class="icon-btn" data-action="toggle-sound" aria-label="サウンド切替" title="${sound.enabled ? 'サウンド OFF' : 'サウンド ON'}">${sound.enabled ? ICON.soundOn : ICON.soundOff}</button>
        <button type="button" class="icon-btn" data-action="open-help" aria-label="遊び方" title="遊び方">${ICON.help}</button>
        ${inCareer ? `<button type="button" class="icon-btn" data-action="open-reset" aria-label="最初からやり直す" title="最初から">${ICON.reset}</button>` : ''}
      </div>
    </div>`;

  footer.classList.toggle('is-hidden', ui.screen === 'raceview');
  footer.innerHTML = `<div class="footer-inner"><span>蒼穹のターフ — Sky Turf Derby</span><span>レース・騎手・団体はフィクションです。生産に登場する実在馬名は配合選択のための事実情報です。</span></div>`;
}

function toast(msg) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { el.remove(); }, 2900);
}

function helpModalHTML() {
  return `
    <p class="eyebrow">HOW TO PLAY</p>
    <h3 class="modal-title">遊び方</h3>
    <div class="modal-body">
      <p>あなたは実在の名馬から愛馬を<b>生産</b>し、成長型に応じた入厩時期（早熟は2歳1月、普通は2歳3月、晩成は2歳6月）から<b>7歳12月</b>までの月進行キャリアを歩みます。最初に<b>芝</b>か<b>ダート</b>の路線を選びます。1ターンは1ヶ月。毎月<b>調教（最大2回）</b>・<b>休養</b>・<b>レース出走</b>を自由に選べ、レースを見送って翌月へ進むこともできます。</p>
      <ol>
        <li><b>路線選択：</b>キャリア開始時に<b>芝</b>か<b>ダート</b>を選択。芝なら<strong>エトワール大賞</strong>、ダートなら<strong>アラビアンワールドカップ</strong>が最終目標です。</li>
        <li><b>生産：</b>選択した路線に適した実在の種牡馬（牡馬）と繁殖牝馬（牝馬）を1頭ずつ選びます。ダート路線ではダート適性の実在馬だけが候補に並びます。生まれる仔の初期能力・脚質・毛色・素質は両親から受け継がれます。</li>
        <li><b>成長型：</b>早熟・普通・晩成・早熟持続・晩成持続の5タイプ。持続型は低確率で、成長曲線・調教の伸び・ピークアウトの時期が変わります。カレンダー横の成長グラフで現在の成長状態（成長／ピーク／維持／ピークアウト）を確認できます。</li>
        <li><b>調教：</b>1ヶ月に最大2回まで調教できます。休養・レースでターン完了。追い切りは成功すれば大きな成長が狙えますが、失敗リスクと疲労も大きい高リスク・高ボーナス。併せ馬はスピード・パワー（スタミナ）・気合・切れ味を同時に鍛えます。おまかせと手動選択を切り替えられます。</li>
        <li><b>調教師：</b>愛馬の作成（登録）画面で8人から初期の担当を選べます。調教の伸び・体力消費、休養の回復、ゲート練習、実戦補正、道悪やG1での強み、出遅れ抑制など担当ごとの得意分野が、調教・休養・レース結果に反映されます。担当は馬ごとに保存され、作成時に選んだ調教師のまま育成を始められ、あとから騎手・作戦パネルでいつでも変更できます。</li>
        <li><b>デビュー前：</b>2歳6月の新馬戦解禁前はレースに出走できません。通算0戦の間は入厩時期や年齢に関わらず、<b>デビュー前おまかせ育成</b>で方針（バランス／スピード・短距離／スタミナ・中長距離）と期間を選んで一括育成できます。通常の調教・休養で1ヶ月ずつ進めることもできます。</li>
        <li><b>レース：</b>2歳6月以降、国内芝の条件戦・重賞・G1から、勝利数・年齢・性別の出走資格を満たすレースだけが番組表に表示され、自由に選べます。牝馬は牝馬三冠・牝馬限定戦に加えてクラシック・一般・混合戦にも出走でき、牡馬は牝馬限定レースを除くクラシック・一般・混合戦に出走できます。距離適性は短距離・マイル・中距離・長距離の4区分で、入厩時に得意な1区分だけが開示され、出走や厩舎の見立てで残りが判明します。未開示の適性もレース性能にわずかに反映されます。出走しない場合は見送って翌月へ。通常レースは自動観戦で、<b>エトワール大賞・アラビアンワールドカップはあなたが手綱を取ります</b>。予選GIやG1を制すると海外決戦へ招待されます。</li>
        <li><b>海外決戦：</b>エトワール大賞は4〜7歳の10月、アラビアンワールドカップは4〜7歳の3月に毎年挑戦できます。SPACEキー、または画面の<b>PUSH</b>ボタンを長押しして仕掛けます。スタミナは有限。早くから押し続けると脚を使い切って失速します。残り600〜900mあたり（進捗60〜70%付近）から、最後まで押し切るのが理想です。</li>
        <li><b>古馬G1と引退：</b>4歳以上は春秋の古馬G1が毎年循環します。4歳1月以降はいつでも<b>任意引退</b>できます。7歳12月を終えると自動引退し、キャリアの幕が閉じます。</li>
      </ol>
      <div class="help-tip"><b>攻略のヒント：</b>2400mのエトワール大賞・2000mのアラビアンワールドカップではスタミナの重要度が高くなります。芝路線の3歳クラシック（春嵐賞・碧波大賞・秋嶺賞）や牝馬三冠（花霞賞・白百合大賞・秋沙賞）、古馬G1、ダート路線の各重賞にも挑戦できます。生産で路線に合う両親を選び、月ごとの調教回数を有効に使い、レース経験を積んで愛馬を成長させましょう。進行状況は自動保存されます。</div>
    </div>
    <div class="modal-actions"><button type="button" class="btn btn-dark" data-action="close-modal">とじる</button></div>`;
}

function resetModalHTML() {
  const p = ensurePersistent();
  return `
    <p class="eyebrow">RESET CAREER</p>
    <h3 class="modal-title">新しい馬で始めますか？</h3>
    <div class="modal-body">
      <p>現在の愛馬「${esc(state?.horse?.name || '')}」のキャリア（${state ? periodLabel(stateMonthIndex(state)) : '2歳6月'}）とセーブデータは終了し、新しい馬で最初から育成します。</p>
      <p class="reset-carry-note"><b>引き継ぎ：</b>所持金 ${esc(formatFunds(p.funds))} と育成施設レベルは、次の周回へそのまま引き継がれます。</p>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-outline" data-action="close-modal">キャンセル</button>
      <button type="button" class="btn btn-gold" data-action="confirm-reset">新しい馬で始める ${ICON.arrow}</button>
    </div>
    <p class="reset-danger-row"><button type="button" class="reset-danger-link" data-action="open-full-reset">所持金・施設も含めて完全初期化する</button></p>
    <section class="transfer-section" aria-labelledby="transfer-title">
      <h4 id="transfer-title" class="transfer-title">データ引き継ぎ（セーブコード）</h4>
      <div class="transfer-block">
        <button type="button" class="btn btn-outline transfer-action" data-action="export-save-code">コードを作成してコピー</button>
        <label class="transfer-label" for="save-code-export">作成したコード</label>
        <textarea id="save-code-export" class="transfer-code" readonly rows="3" placeholder="ここに引き継ぎコードが表示されます"></textarea>
      </div>
      <div class="transfer-block">
        <label class="transfer-label" for="save-code-import">引き継ぎコードを貼り付け</label>
        <textarea id="save-code-import" class="transfer-code" rows="3" placeholder="セーブコードを貼り付け"></textarea>
        <button type="button" class="btn btn-gold transfer-action" data-action="import-save-code">コードから復元する</button>
        <p id="transfer-feedback" class="transfer-feedback" role="status" aria-live="polite"></p>
      </div>
    </section>`;
}

function fullResetModalHTML() {
  const p = ensurePersistent();
  return `
    <p class="eyebrow">FULL RESET</p>
    <h3 class="modal-title">全データを初期化しますか？</h3>
    <div class="modal-body">
      <p>現在の愛馬のキャリアに加えて、<b>所持金 ${esc(formatFunds(p.funds))}</b> と <b>育成施設レベル</b> もすべて消去されます。</p>
      <p class="reset-warning">この操作は取り消せません。通常は「新しい馬で始める」を選ぶと、所持金・施設を引き継いだまま次の周回へ進めます。</p>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-outline" data-action="open-reset">戻る</button>
      <button type="button" class="btn btn-danger" data-action="confirm-full-reset">完全初期化する</button>
    </div>`;
}

const GRADED_SURFACE_FILTERS = [
  { id: 'all', label: 'すべて' },
  { id: 'turf', label: '芝' },
  { id: 'dirt', label: 'ダート' },
];
const GRADED_GRADE_FILTERS = [
  { id: 'all', label: 'すべて' },
  { id: 'g1', label: 'GI' },
  { id: 'g2', label: 'GII' },
  { id: 'g3', label: 'GIII' },
];

function gradedRaceGradeKey(race) {
  const key = String(race?.gradeKey || '').toLowerCase();
  if (key === 'g2') return 'g2';
  if (key === 'g3') return 'g3';
  return 'g1';
}

function gradedRaceTags(race) {
  const tags = [];
  const add = (tag) => { if (tag && !tags.includes(tag)) tags.push(tag); };
  if (isFillyOnlyRace(race)) add('牝馬限定');
  if (race?.series === 'classic') add('クラシック');
  if (race?.series === 'fillyTriple') add('牝馬三冠');
  if (race?.series === 'usDirtTriple') add('米国三冠');
  if (isSummerSprintRace(race)) add('夏スプリント');
  if (isJockeyInvitationalRace(race)) add('騎手招待');
  for (const tag of race?.tags || []) {
    if (/牝馬限定/.test(tag)) continue;
    add(tag);
  }
  if (race?.invitationOnly) add('招待制');
  return tags;
}

function gradedRacesModalHTML() {
  const surfaceFilter = GRADED_SURFACE_FILTERS.some((item) => item.id === ui.gradedSurfaceFilter)
    ? ui.gradedSurfaceFilter
    : 'all';
  const gradeFilter = GRADED_GRADE_FILTERS.some((item) => item.id === ui.gradedGradeFilter)
    ? ui.gradedGradeFilter
    : 'all';
  ui.gradedSurfaceFilter = surfaceFilter;
  ui.gradedGradeFilter = gradeFilter;

  const allRaces = getGradedRaces();
  const persistentData = ensurePersistent();
  const surfaceMatches = (race) => surfaceFilter === 'all'
    || (surfaceFilter === 'dirt' ? raceSurface(race) === 'ダート' : raceSurface(race) === '芝');
  const gradeMatches = (race) => gradeFilter === 'all' || gradedRaceGradeKey(race) === gradeFilter;
  const gradeFiltered = allRaces.filter(gradeMatches);
  const surfaceFiltered = allRaces.filter(surfaceMatches);
  const filtered = allRaces.filter((race) => surfaceMatches(race) && gradeMatches(race));
  const surfaceCounts = {
    all: gradeFiltered.length,
    turf: gradeFiltered.filter((race) => raceSurface(race) === '芝').length,
    dirt: gradeFiltered.filter((race) => raceSurface(race) === 'ダート').length,
  };
  const gradeCounts = {
    all: surfaceFiltered.length,
    g1: surfaceFiltered.filter((race) => gradedRaceGradeKey(race) === 'g1').length,
    g2: surfaceFiltered.filter((race) => gradedRaceGradeKey(race) === 'g2').length,
    g3: surfaceFiltered.filter((race) => gradedRaceGradeKey(race) === 'g3').length,
  };

  const careerActive = !!(state && !state.finished);
  const idx = careerActive ? stateMonthIndex(state) : 0;
  const currentPeriod = careerActive ? periodFromIndex(idx) : null;
  const currentSurface = careerActive ? stateRoute().id : null;
  const availableIds = careerActive
    ? new Set(getAvailableRaces(state, idx).map((race) => race.id))
    : new Set();

  const monthSections = [];
  for (let month = 1; month <= 12; month++) {
    const races = filtered.filter((race) => Number(race.month) === month);
    if (!races.length) continue;
    const cards = races.map((race) => {
      const surface = raceSurface(race);
      const isDirt = surface === 'ダート';
      const gradeKey = gradedRaceGradeKey(race);
      const firstPrize = getRaceFirstPrize(race);
      const canEnterNow = availableIds.has(race.id);
      const isRouteMonth = careerActive
        && currentPeriod.month === month
        && currentSurface === surface;
      const statusChip = canEnterNow
        ? '<span class="gr-chip is-go">今月出走可</span>'
        : isRouteMonth
          ? '<span class="gr-chip is-now">今月</span>'
          : '';
      const tagsHTML = gradedRaceTags(race)
        .map((tag) => `<span class="gr-chip${/招待制|クラシック|牝馬三冠|古馬王道|夏スプリント|騎手招待/.test(tag) ? ' is-major' : ''}">${esc(tag)}</span>`)
        .join('');
      return `<article class="gr-card is-${gradeKey}${isDirt ? ' is-dirt' : ''}">
        <div class="gr-card-top">
          ${gradeBadge(race)}
          ${gradedWonMiniHTML(race, persistentData)}
          <span class="gr-venue" title="${esc(race.venue || '')}">${esc(raceVenueShort(race))}</span>
          <span class="gr-surface${isDirt ? ' is-dirt' : ''}">${esc(surface)} ${esc(String(race.distance))}m</span>
          <span class="gr-age">${esc(raceAgeLabel(race))}</span>
          ${statusChip}
        </div>
        <div class="gr-card-name">${esc(race.name)}</div>
        <div class="gr-card-meta">
          <span>${esc(race.course)}</span>
          <span>発走 ${esc(race.postTime)}</span>
          <span>1着賞金 ${esc(formatMoney(firstPrize))}</span>
        </div>
        ${tagsHTML ? `<div class="gr-card-tags">${tagsHTML}</div>` : ''}
      </article>`;
    }).join('');
    monthSections.push(`<section class="gr-month" aria-label="${month}月の重賞">
      <div class="gr-month-head"><h4>${month}月</h4><span>${races.length}レース</span></div>
      <div class="gr-grid">${cards}</div>
    </section>`);
  }

  const surfaceTabs = GRADED_SURFACE_FILTERS.map((item) => {
    const active = item.id === surfaceFilter;
    return `<button type="button" class="race-filter-tab${active ? ' is-active' : ''}" role="tab" aria-selected="${active ? 'true' : 'false'}" data-action="graded-filter-surface" data-surface="${item.id}">${esc(item.label)}<span>${surfaceCounts[item.id]}</span></button>`;
  }).join('');
  const gradeTabs = GRADED_GRADE_FILTERS.map((item) => {
    const active = item.id === gradeFilter;
    return `<button type="button" class="race-filter-tab${active ? ' is-active' : ''}" role="tab" aria-selected="${active ? 'true' : 'false'}" data-action="graded-filter-grade" data-grade="${item.id}">${esc(item.label)}<span>${gradeCounts[item.id]}</span></button>`;
  }).join('');

  const contextHTML = careerActive
    ? `<div class="gr-context">
        <span class="gr-context-label">現在の愛馬</span>
        <b>${esc(state.horse?.name || '')}</b>
        <span>${esc(stateRoute().label)}路線</span>
        <span>${esc(horseAgeLabel())}</span>
        <span>通算 ${state.races.length}戦${winsCount()}勝</span>
        <span class="gr-context-hint">「今月出走可」は現在の番組表から出走できる重賞です。</span>
      </div>`
    : '';
  const listHTML = monthSections.length
    ? monthSections.join('')
    : '<div class="gr-empty" role="status">条件に合う重賞はありません。別の絞り込みをお試しください。</div>';

  return `
    <p class="eyebrow">GRADED RACES ／ ${allRaces.length} RACES</p>
    <h3 class="modal-title">重賞一覧</h3>
    <div class="modal-body graded-modal-body">
      <p class="gr-lead">2歳7月から7歳12月までに施行される芝・ダートの重賞を月別に確認できます。出走は毎月の番組表から。年齢・性別・クラス・招待の条件を満たすレースが表示されます。</p>
      ${contextHTML}
      <div class="gr-toolbar">
        <div class="gr-filter-row">
          <span class="gr-filter-label">馬場</span>
          <div class="race-filter-tabs" role="tablist" aria-label="馬場で絞り込み">${surfaceTabs}</div>
        </div>
        <div class="gr-filter-row">
          <span class="gr-filter-label">グレード</span>
          <div class="race-filter-tabs" role="tablist" aria-label="グレードで絞り込み">${gradeTabs}</div>
          <span class="gr-count">${filtered.length}レース表示中</span>
        </div>
      </div>
      <div class="gr-list">${listHTML}</div>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-outline" data-action="open-graded-wins">🏆 重賞制覇一覧</button>
      <button type="button" class="btn btn-dark" data-action="close-modal">とじる</button>
    </div>`;
}

const GRADED_WINS_CATEGORIES = [
  { id: 'all', label: 'すべて' },
  { id: 'turf-g1', label: '国内芝G1' },
  { id: 'dirt-g1', label: '国内ダートG1' },
  { id: 'overseas-g1', label: '海外G1' },
  { id: 'others', label: 'G2・その他' },
];

function gradedRaceIsG1(race) {
  if (!race) return false;
  const key = String(race.gradeKey || '').toLowerCase();
  if (['g1', 'arc', 'dubai', 'bc'].includes(key)) return true;
  return /^(GI|G1|海外GI)$/i.test(String(race.grade || '').trim());
}

function gradedRaceCollectionCategory(race) {
  if (!gradedRaceIsG1(race)) return 'others';
  const key = String(race?.gradeKey || '').toLowerCase();
  const tags = Array.isArray(race?.tags) ? race.tags : [];
  const overseas = ['arc', 'dubai', 'bc'].includes(key)
    || race?.series === 'usDirtTriple'
    || /海外/.test(String(race?.grade || ''))
    || tags.some((tag) => String(tag).includes('海外'));
  if (overseas) return 'overseas-g1';
  return raceSurface(race) === 'ダート' ? 'dirt-g1' : 'turf-g1';
}

function gradedWinRecord(raceId, p = ensurePersistent()) {
  const record = p?.gradedWins?.[raceId];
  return record && Number(record.count) > 0 ? record : null;
}

function currentHorseWonGradedRace(raceId) {
  if (!state) return false;
  return (Array.isArray(state.titles) && state.titles.includes(raceId))
    || (Array.isArray(state.races) && state.races.some((entry) => entry && (entry.raceId || entry.id) === raceId && Number(entry.pos) === 1));
}

function gradedWonMiniHTML(race, p = ensurePersistent()) {
  if (!isGradedCollectionRace(race)) return '';
  const won = !!gradedWinRecord(race?.id, p);
  return `<span class="gw-mini ${won ? 'is-won' : 'is-unwon'}" title="${won ? '制覇済' : '未制覇'}">${won ? '🏆済' : '未制覇'}</span>`;
}

function gradedWinsModalHTML() {
  migrateLegacyGradedWins(state);
  const p = ensurePersistent();
  const allRaces = getGradedCollectionRaces();
  const category = GRADED_WINS_CATEGORIES.some((item) => item.id === ui.gradedWinsCategory)
    ? ui.gradedWinsCategory
    : 'all';
  ui.gradedWinsCategory = category;
  const unbeatenOnly = ui.gradedWinsUnbeatenOnly === true;

  const isWon = (race) => !!gradedWinRecord(race.id, p);
  const wonRaces = allRaces.filter(isWon);
  const g1Races = allRaces.filter(gradedRaceIsG1);
  const wonCount = wonRaces.length;
  const totalCount = allRaces.length;
  const g1WonCount = wonRaces.filter(gradedRaceIsG1).length;
  const percent = totalCount ? Math.round((wonCount / totalCount) * 100) : 0;

  const categoryMatches = (race) => category === 'all' || gradedRaceCollectionCategory(race) === category;
  const filtered = allRaces.filter((race) => categoryMatches(race) && (!unbeatenOnly || !isWon(race)));

  const categoryTabs = GRADED_WINS_CATEGORIES.map((item) => {
    const racesInCategory = allRaces.filter((race) => item.id === 'all' || gradedRaceCollectionCategory(race) === item.id);
    const wonInCategory = racesInCategory.filter(isWon).length;
    const active = item.id === category;
    return `<button type="button" class="race-filter-tab${active ? ' is-active' : ''}" role="tab" aria-selected="${active ? 'true' : 'false'}" data-action="graded-wins-category" data-category="${item.id}">${esc(item.label)}<span>${wonInCategory}/${racesInCategory.length}</span></button>`;
  }).join('');

  const cards = filtered.map((race) => {
    const record = gradedWinRecord(race.id, p);
    const won = !!record;
    const surface = raceSurface(race);
    const isDirt = surface === 'ダート';
    const conditionParts = [raceAgeLabel(race)];
    if (isFillyOnlyRace(race)) conditionParts.push('牝馬限定');
    if (race.condition) conditionParts.push(race.condition);
    if (race.invitationOnly) conditionParts.push('招待制');
    if (race.eventOnly) conditionParts.push('イベント限定');
    const current = currentHorseWonGradedRace(race.id);
    const topHTML = `<div class="gw-card-top">
        ${gradeBadge(race)}
        <span class="gr-venue" title="${esc(race.venue || '')}">${esc(raceVenueShort(race))}</span>
        <span class="gw-category-chip">${esc(GRADED_WINS_CATEGORIES.find((item) => item.id === gradedRaceCollectionCategory(race))?.label || '')}</span>
      </div>`;
    const metaHTML = `<div class="gw-card-meta">
        <span><i>開催</i>${esc(String(race.month))}月</span>
        <span><i>馬場</i>${esc(surface)} ${esc(String(race.distance))}m</span>
        <span><i>条件</i>${esc(conditionParts.join('・'))}</span>
      </div>`;
    if (won) {
      return `<article class="gw-card is-won${isDirt ? ' is-dirt' : ''}">
        ${topHTML}
        <div class="gw-card-name">${esc(race.name)}</div>
        ${metaHTML}
        <div class="gw-status-row">
          <span class="gw-status is-won">🏆制覇済</span>
          <span class="gw-count">通算 ${esc(String(record.count))}勝</span>
          ${current ? '<span class="gw-current">現愛馬済</span>' : ''}
        </div>
        <div class="gw-horses">
          <span><i>初制覇</i><b>${esc(record.firstHorse || '—')}</b></span>
          <span><i>最新</i><b>${esc(record.latestHorse || record.firstHorse || '—')}</b></span>
        </div>
      </article>`;
    }
    return `<article class="gw-card is-locked${isDirt ? ' is-dirt' : ''}">
      ${topHTML}
      <div class="gw-card-name">${esc(race.name)}</div>
      ${metaHTML}
      <div class="gw-status-row">
        <span class="gw-status is-locked">未制覇</span>
        ${current ? '<span class="gw-current">現愛馬済</span>' : ''}
      </div>
    </article>`;
  }).join('');

  const listHTML = cards || '<div class="gr-empty" role="status">条件に合う重賞はありません。別の絞り込みをお試しください。</div>';
  const contextHTML = state
    ? `<div class="gr-context">
        <span class="gr-context-label">現在の愛馬</span>
        <b>${esc(state.horse?.name || '')}</b>
        <span>${esc(stateRoute().label)}路線</span>
        <span>${esc(horseAgeLabel())}</span>
        <span class="gr-context-hint">牧場通算の重賞制覇記録です。「現愛馬済」は現在の愛馬が制覇した重賞です。</span>
      </div>`
    : '';

  return `
    <p class="eyebrow">GRADED WINS ／ ${totalCount} RACES</p>
    <h3 class="modal-title">重賞制覇一覧</h3>
    <div class="modal-body graded-modal-body graded-wins-body">
      <p class="gr-lead">牧場通算で制覇した重賞コレクションです。G1・G2・G3とイベント限定G1を、レースIDごとに記録しています。</p>
      ${contextHTML}
      <div class="gw-progress" role="group" aria-label="重賞制覇の進捗">
        <div class="gw-progress-head">
          <span class="gw-progress-main">重賞制覇：<b>${wonCount} / ${totalCount}</b></span>
          <span class="gw-progress-sub">うちG1制覇 <b>${g1WonCount} / ${g1Races.length}</b> ／ 達成率 <b>${percent}%</b></span>
        </div>
        <div class="gw-progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}" aria-label="重賞制覇達成率 ${percent}%"><i style="width:${percent}%"></i></div>
      </div>
      <div class="gr-toolbar">
        <div class="gr-filter-row">
          <span class="gr-filter-label">カテゴリ</span>
          <div class="race-filter-tabs" role="tablist" aria-label="カテゴリで絞り込み">${categoryTabs}</div>
        </div>
        <div class="gr-filter-row">
          <span class="gr-filter-label">表示</span>
          <button type="button" class="gw-toggle${unbeatenOnly ? ' is-active' : ''}" data-action="graded-wins-toggle-unbeaten" aria-pressed="${unbeatenOnly ? 'true' : 'false'}">${unbeatenOnly ? '✓ ' : ''}未制覇のみ</button>
          <span class="gr-count">${filtered.length}レース表示中</span>
        </div>
      </div>
      <div class="gw-grid">${listHTML}</div>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-outline" data-action="open-graded-races">重賞一覧へ</button>
      <button type="button" class="btn btn-dark" data-action="close-modal">とじる</button>
    </div>`;
}

function openModal(html, extraClass = '') {
  const root = document.getElementById('modal-root');
  const cls = extraClass ? `modal-card ${esc(extraClass)}` : 'modal-card';
  root.innerHTML = `<div class="modal-overlay" data-action="modal-overlay"><div class="${cls}" role="dialog" aria-modal="true">${html}<button type="button" class="modal-close" data-action="close-modal" aria-label="閉じる">×</button></div></div>`;
  const btn = root.querySelector('.modal-close');
  if (btn) btn.focus();
}
function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
  if (ui.muchaBuriModalOpen && state?.muchaBuri?.status === 'offered') {
    state.muchaBuri.status = 'declined';
    state.muchaBuriModalOpen = false;
    saveState();
  }
}

function muchaBuriOfferHTML(route, age) {
  const first = route === '芝' ? 'エトワール大賞（10月・芝2400m）' : 'アラビアンワールドカップ（3月・ダート2000m）';
  const second = route === '芝' ? 'ワールドダートクラシック（11月・ダート2000m）' : '宝塚記念（6月・芝2200m）';
  return `<p class="eyebrow">TRAINER CHALLENGE ／ FUTAMI</p>
    <h3 class="modal-title">特別挑戦ローテの提案</h3>
    <div class="modal-body mucha-buri-modal">
      <p>担当調教師・<b>双海 湊</b>が、4歳シーズンに向けた大胆な連戦を持ちかけてきました。</p>
      <div class="mucha-buri-route"><b>第1戦</b><span>${first}</span><i>→</i><b>第2戦</b><span>${second}</span></div>
      <p>第1戦を走ったあと、そのまま第2戦の大舞台にも挑めます。※今回は見送ることもでき、通常どおり進行します。</p>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-outline" data-action="decline-mucha-buri">今回は見送る</button>
      <button type="button" class="btn btn-gold" data-action="accept-mucha-buri">挑戦を受ける →</button>
    </div>`;
}

function maybeOfferMuchaBuri() {
  if (!state || ui.screen !== 'stable' || state.finished
    || getHorseTrainer(state.horse).id !== 'futami'
    || !isFinalInvited()) return;
  const period = statePeriod();
  if (period.age < 4 || period.age > 7) return;
  const route = state.route === 'ダート' ? 'ダート' : '芝';
  const offerMonth = route === '芝' ? 10 : 3;
  if (period.month !== offerMonth) return;
  const event = state.muchaBuri;
  if (event.status === 'accepted' || event.status === 'completed') return;
  if (event.status === 'declined' && Number(event.offeredAge) === period.age) return;
  const root = document.getElementById('modal-root');
  if (root?.innerHTML) return;
  event.status = 'offered';
  event.offeredAge = period.age;
  event.route = route;
  saveState();
  ui.muchaBuriModalOpen = true;
  openModal(muchaBuriOfferHTML(route, period.age), 'mucha-buri-modal');
}

function handleMuchaBuriResult(entry) {
  const event = state?.muchaBuri;
  if (!event || event.status !== 'accepted') return null;
  const firstId = event.route === '芝' ? 'arc' : 'dubai';
  const secondId = event.route === '芝' ? 'bc-classic' : 'takarazuka-kinen';
  const legResult = { raceId: entry.raceId, pos: entry.pos, period: entry.period, age: entry.age };
  if (entry.raceId === firstId) {
    event.firstLeg = legResult;
    saveState();
    return null;
  }
  if (entry.raceId !== secondId || !event.firstLeg || event.rewardGranted) return null;
  event.secondLeg = legResult;
  event.status = 'completed';
  const strongFinish = event.firstLeg.pos <= 5 || entry.pos <= 5;
  const sweep = event.firstLeg.pos === 1 && entry.pos === 1;
  let reward = null;
  if (strongFinish || sweep) {
    const gains = sweep
      ? { speed: 4, stamina: 4, kick: 3, grit: 2 }
      : { speed: 2, stamina: 2, kick: 2, grit: 1 };
    for (const [key, amount] of Object.entries(gains)) {
      const rawCap = Number(state.statCaps?.[key]);
      const statCap = Number.isFinite(rawCap) ? Math.max(0, Math.min(127, Math.floor(rawCap))) : 127;
      const current = Number(state.stats[key]);
      state.stats[key] = Math.min(statCap, (Number.isFinite(current) ? current : 0) + amount);
    }
    state.condition = Math.min(100, state.condition + (sweep ? 15 : 10));
    const prize = sweep ? 100_000_000 : 50_000_000;
    state.money += prize;
    ensurePersistent().funds += prize / 10000;
    savePersistent();
    event.rewardGranted = true;
    reward = { gains, prize, sweep };
  }
  const comment = sweep
    ? 'いやあ、無茶振りどころか最高のローテになったね。二つとも勝ち切るとは、君とこの馬の底力に驚いたよ。'
    : strongFinish
      ? '厳しい連戦をよく乗り切ったね。世界を相手に走った経験は、きっとこの馬の力になるよ。'
      : '今回は結果が届かなかったけれど、最後まで挑戦したことが大切だよ。次はもっといい形に仕上げよう。';
  return { comment, reward };
}

// TEST_SHORTCUT: isolate all test careers in memory and preserve the live save/meta snapshots.
function beginTestShortcut(route, skipToBc = false) {
  if (!state || testShortcutActive) return;
  const isDirt = route === 'ダート';
  const prompt = skipToBc
    ? '専用の芝ルート仮馬を作り、エトワール大賞1着完走済み・11月のワールドダート出走候補状態にします。既存セーブは変更されません。続けますか？'
    : `専用の${isDirt ? 'ダート' : '芝'}ルート仮馬に一時切替します。既存の馬・セーブ・所持金は変更されません。続けますか？`;
  if (!window.confirm(prompt)) return;
  const meta = ensurePersistent();
  testShortcutBackup = {
    state: structuredClone(state),
    persistent: structuredClone(meta),
  };
  testShortcutActive = true;

  const testState = structuredClone(state);
  const testRoute = skipToBc ? '芝' : (isDirt ? 'ダート' : '芝');
  const eventAge = 4;
  const eventMonth = testRoute === '芝' ? 10 : 3;
  const offerIndex = periodIndexFromAgeMonth(eventAge, eventMonth);
  testState.route = testRoute;
  testState.horse = {
    ...testState.horse,
    name: `試走用ホース（${testRoute}）`,
    trainerId: 'futami',
    style: testRoute === '芝' ? '差し' : '先行',
    gearId: testState.horse?.gearId || DEFAULT_GEAR_ID,
    usedBlinkers: false,
  };
  testState.stats = { ...testState.stats, speed: 100, stamina: 100, kick: 100, start: 100, grit: 100 };
  testState.condition = 100;
  testState.energy = 100;
  testState.monthIndex = skipToBc ? periodIndexFromAgeMonth(4, 11) : offerIndex;
  syncStatePeriod(testState);
  testState.trainingsThisMonth = 0;
  testState.money = 0;
  testState.races = [{
    raceId: 'test-shortcut-qualification', raceName: '試走用・G1勝利実績', gradeKey: 'g1', pos: 1,
    monthIndex: 0, age: 3, period: '3歳6月', rewards: { gains: {}, raceGrowth: { gains: {} } },
  }];
  testState.titles = [];
  testState.finalInvited = true;
  testState.arcInvited = true;
  testState.g1Result = { raceId: 'test-shortcut-qualification', pos: 1, period: '3歳6月' };
  testState.finalResult = null;
  testState.arcResult = null;
  testState.distanceAptitude = { sprint: '◎', mile: '○', middle: '◎', long: '○' };
  testState.distanceRevealed = { sprint: true, mile: true, middle: true, long: true };
  testState.eventRaceAcceptedId = null;
  testState.muchaBuri = {
    status: 'none', offeredAge: null, route: testRoute, firstLeg: null, secondLeg: null, rewardGranted: false,
  };
  if (skipToBc) {
    const arcEntry = {
      raceId: 'arc', raceName: 'エトワール大賞', gradeKey: 'arc', pos: 1,
      monthIndex: offerIndex, age: 4, period: '4歳10月', rewards: { gains: {}, raceGrowth: { gains: {} } },
    };
    testState.races.push(arcEntry);
    testState.titles.push('arc');
    testState.eventRaceAcceptedId = 'bc-classic';
    testState.muchaBuri = {
      status: 'accepted', offeredAge: 4, route: '芝', firstLeg: { raceId: 'arc', pos: 1, age: 4, period: '4歳10月' },
      secondLeg: null, rewardGranted: false,
    };
    testState.finalResult = { raceId: 'arc', pos: 1, age: 4, period: '4歳10月' };
    testState.arcResult = testState.finalResult;
  }
  state = testState;
  ui.result = null;
  ui.lastTraining = null;
  ui.selectedRaceId = null;
  ui.raceProgramSelectedId = null;
  ui.screen = 'stable';
  render();
}

// TEST_SHORTCUT: restore the original in-memory objects; no test progress is ever saved.
function endTestShortcut() {
  if (!testShortcutActive || !testShortcutBackup) return;
  if (!window.confirm('試走を終了し、試走前の馬と画面に戻りますか？')) return;
  testShortcutActive = false;
  state = testShortcutBackup.state;
  persistent = testShortcutBackup.persistent;
  testShortcutBackup = null;
  ui.muchaBuriModalOpen = false;
  ui.result = null;
  ui.lastTraining = null;
  ui.selectedRaceId = null;
  ui.raceProgramSelectedId = null;
  ui.screen = 'stable';
  closeModal();
  render();
}

// TEST_SHORTCUT: read-only view of the live event and candidate checks.
function testShortcutPanelHTML() {
  const acceptedId = state?.eventRaceAcceptedId || '';
  const arcComplete = state?.muchaBuri?.firstLeg?.raceId === 'arc'
    || (state?.races || []).some((entry) => entry?.raceId === 'arc');
  const bcAvailable = statePeriod().month === 11
    && currentRaceCandidates().some((race) => race.id === 'bc-classic');
  return `<details class="test-shortcut-panel">
    <summary>試走用（仮）${testShortcutActive ? '<b>試走中</b>' : ''}</summary>
    <div class="tsp-body">
      <div class="tsp-status" aria-live="polite">
        <span>ワールドダート受諾フラグ：<b>${acceptedId ? `ON（${esc(acceptedId)}）` : 'OFF'}</b></span>
        <span>エトワール大賞 第1戦：<b>${arcComplete ? '済' : '未'}</b></span>
        <span>ワールドダート出走候補：<b>${bcAvailable ? '可' : '不可'}</b></span>
      </div>
      ${testShortcutActive
        ? '<button type="button" class="tsp-end" data-action="end-test-shortcut">試走を終了して元に戻す</button>'
        : `<button type="button" data-action="start-test-shortcut" data-route="芝">試走：仮馬（芝・10月・最強）</button>
           <button type="button" data-action="start-test-shortcut" data-route="ダート">試走：仮馬（ダート・3月・最強）</button>
           <button type="button" data-action="start-test-shortcut" data-route="芝" data-skip-to-bc="true">試走：仮馬でエトワール1着スキップ→11月</button>`}
      <small>仮馬の進行・報酬は保存されません。リロードでも試走を終了できます。</small>
    </div>
  </details>`;
}

// ---------------------------------------------------------------------------
// Title screen
// ---------------------------------------------------------------------------
function renderTitle() {
  titleSave = loadSave();
  const cont = titleSave ? `
    <button type="button" class="btn btn-gold btn-lg" data-action="continue-career">前回の続きから <small>${esc(periodLabel(stateMonthIndex(titleSave)))}・${esc(titleSave.horse.name)}・${esc(getRouteInfo(titleSave.route).label)}</small></button>` : '';
  const road = [
    ['芝', 'debut'], ['芝', 'seisou-juvenile'], ['芝', 'sokyu-kinen'], ['芝', 'grand-prix'], ['芝', 'arc'],
    ['ダート', 'debut-dirt'], ['ダート', 'seisou-dirt'], ['ダート', 'sokyu-dirt-kinen'], ['ダート', 'sokyu-dirt'], ['ダート', 'dubai'],
  ];
  const ladder = road.map(([route, id]) => {
    const race = getRaceById(id);
    if (!race) return '';
    const isFinal = isFinalRace(race);
    const cls = `${isFinal ? ' is-final' : (race.gradeKey === 'g1' ? ' is-goal' : '')}${route === 'ダート' ? ' is-dirt' : ''}`;
    const label = isFinal ? 'INVITATION' : race.grade;
    const when = race.id === 'arc' || race.id === 'dubai'
      ? `${race.minAge ?? race.age}〜${race.maxAge ?? race.age}歳 ${race.month}月`
      : race.minAge && race.maxAge && race.maxAge > race.minAge
        ? `${race.minAge}〜${race.maxAge}歳 ${race.month}月`
        : `${race.minAge ?? race.age}歳 ${race.month}月`;
    return `<div class="ladder-card${cls}">
      <div class="ladder-top"><span class="ladder-week">${esc(when)}</span><span class="grade-badge grade-${race.gradeKey}">${esc(label)}</span></div>
      <div class="ladder-name">${esc(race.name)}</div>
      <div class="ladder-dist">${route} ／ ${race.distance}m ／ ${race.course}${isFinal ? ' ／ 招待制' : ''}</div>
    </div>`;
  }).join('');

  return `
  <div class="screen screen--dark">
    <div class="title-inner">
      <div class="title-hero">
        <div class="title-copy">
          <p class="eyebrow">JAPANESE HORSE RACING CAREER</p>
          <h1 class="title-logo">
            <span class="title-logo-main">蒼穹のターフ</span>
            <span class="title-logo-sub">SKY TURF DERBY</span>
          </h1>
          <p class="title-lead">実在の名馬から愛馬を生産し、成長型に応じた入厩時期から7歳12月まで月ごとに育成。<br>最初に<b>芝</b>か<b>ダート</b>を選び、出るレースは自分で選択。<br>芝なら<em>エトワール大賞</em>、ダートなら<em>アラビアンワールドカップ</em>の頂点へ。</p>
          <div class="title-actions">
            ${cont}
            <button type="button" class="btn ${titleSave ? 'btn-ghost' : 'btn-gold'} btn-lg" data-action="new-career">${titleSave ? '新しいキャリアを始める' : 'キャリアを始める'}</button>
            <button type="button" class="btn btn-ghost btn-lg" data-action="open-graded-races">重賞一覧</button>
            <button type="button" class="btn btn-ghost btn-lg" data-action="open-graded-wins">🏆 重賞制覇一覧</button>
            <button type="button" class="btn btn-ghost btn-lg" data-action="open-help">遊び方</button>
          </div>
        </div>
        <div class="title-art" aria-hidden="true">
          <canvas id="title-canvas" class="title-canvas"></canvas>
          <div class="title-art-caption"><span class="live-dot">RACE FILM</span><span>蒼穹グランプリ（GI） 芝1600m</span></div>
        </div>
      </div>

      <div class="title-ladder">
        <div class="ladder-head">
          <h2>月進行の栄光ロード</h2>
          <span>2歳6月の新馬戦解禁〜7歳12月。芝はエトワール大賞、ダートはアラビアンワールドカップへ。古馬G1は毎年循環。</span>
        </div>
        <div class="ladder-grid">${ladder}</div>
      </div>

      <div class="title-features">
        <div class="feature-card">
          <span class="feature-icon">${ICON.hill}</span>
          <div><h3>生産</h3><p>選んだ路線に合う実在の種牡馬と繁殖牝馬から愛馬を生産。ダート路線ではダート適性馬だけが候補に。</p></div>
        </div>
        <div class="feature-card">
          <span class="feature-icon">${ICON.flag}</span>
          <div><h3>育てる</h3><p>1ヶ月に最大2回の調教。追い切りや併せ馬を選び、成長型と成長曲線を見ながら月を重ねる。</p></div>
        </div>
        <div class="feature-card">
          <span class="feature-icon">${ICON.trophy}</span>
          <div><h3>頂点へ</h3><p>予選GIやG1制覇で海外決戦へ招待。4〜7歳の決戦を自らの手で押し上げろ。</p></div>
        </div>
      </div>
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Career route selection (turf / dirt)
// ---------------------------------------------------------------------------
function routeCardHTML(route, badge) {
  const isDirt = route.id === 'ダート';
  return `
  <button type="button" class="route-card route-card--${isDirt ? 'dirt' : 'turf'}" data-action="select-route" data-route="${esc(route.id)}">
    <span class="route-card-top">
      <span class="route-en">${esc(route.en)} ROUTE</span>
      <span class="route-surface-badge${isDirt ? ' is-dirt' : ''}">${esc(route.label)}</span>
    </span>
    <span class="route-emblem" aria-hidden="true">${badge}</span>
    <span class="route-title">${esc(route.courseName)}で挑む</span>
    <span class="route-goal"><small>4〜7歳 ${route.finalMonth}月 最終目標</small><b>${esc(route.finalName)}</b><i>${esc(route.finalNameEn)}</i></span>
    <span class="route-steps">
      <span><em>${route.finalMinAge}〜${route.finalMaxAge}歳</em>${esc(route.finalName)}は毎年${route.finalMonth}月に開催</span>
      <span><em>予選</em>${esc(route.qualifierName)}（GI）制覇などで招待</span>
      <span><em>${esc(route.venue)}</em>${esc(route.courseName)} ／ 1ヶ月ごとの育成</span>
    </span>
    <span class="route-breeding"><b>配合候補：</b>${isDirt ? 'ダート適性の実在種牡馬・繁殖牝馬のみ' : '芝適性の実在種牡馬・繁殖牝馬'}</span>
    <span class="route-cta">この路線ではじめる ${ICON.arrow}</span>
  </button>`;
}

function renderRoute() {
  const turf = getRouteInfo('芝');
  const dirt = getRouteInfo('ダート');
  return `
  <div class="screen screen--paper route-screen">
    <div class="container">
      <button type="button" class="back-link" data-action="go-title">← タイトルへ戻る</button>
      <div class="section-head route-head">
        <p class="eyebrow">NEW CAREER ／ CHOOSE YOUR SURFACE</p>
        <h2>どちらの舞台を目指しますか？</h2>
        <p>キャリア開始時に<b>芝</b>か<b>ダート</b>を選択します。選んだ路線によって、配合候補の実在馬、出走できるレース、4〜7歳の最終目標が決まります。</p>
      </div>
      <div class="route-grid">
        ${routeCardHTML(turf, ICON.trophy)}
        ${routeCardHTML(dirt, ICON.flag)}
      </div>
      <p class="route-footnote">※ 路線はキャリア開始後に変更できません。生産画面の「路線を変更」から選び直せます。レース・騎手・団体はフィクション、配合候補の実在馬名は事実情報です。</p>
    </div>
  </div>`;
}

function startTitleAnimation() {
  const canvas = document.getElementById('title-canvas');
  if (!canvas) return;
  const race = getRaceById('grand-prix');
  const hero = {
    num: 8, name: 'ソウキュウノツバサ', jockey: JOCKEY, style: '先行',
    stats: { speed: 88, stamina: 90, kick: 90, start: 86, grit: 88 },
    form: [], comment: '', silks: getSilkById('sky'), coat: 0, profile: '牡3 57.0kg', isPlayer: true, formBoost: 0.004,
  };
  const ctx = buildRaceContext(race, [...race.rivals, hero]);
  const sim = simulateRaceDetailed(ctx, hashString('title-hero-film-v1'));
  const renderer = createRaceRenderer(canvas, race, sim, 7);
  const start = performance.now();
  const startTau = 0.235;
  const tauPerSec = 0.045;
  const leaderIdx = Array.from({ length: sim.finish.length }, (_, i) => i)
    .sort((a, b) => sim.finish[a] - sim.finish[b])[0];
  const finishTau = sim.finish[leaderIdx] + 0.002;
  const raceSeconds = Math.max(0.1, (finishTau - startTau) / tauPerSec);
  const afterglowSeconds = 1.8;
  const cycleSeconds = raceSeconds + afterglowSeconds;
  titleAnim = { raf: 0 };
  const loop = (now) => {
    if (!titleAnim) return;
    const t = (now - start) / 1000;
    const cycle = t % cycleSeconds;
    const finished = cycle >= raceSeconds;
    const tau = startTau + cycle * tauPerSec;
    renderer.render({
      phase: finished ? 'finished' : 'running',
      tau,
      time: t,
      elapsed: 10,
      gallopTime: t * 0.55 + tau * 1.0,
      finishTimer: finished ? cycle - raceSeconds : 0,
      confettiEnabled: true,
      confettiStartTau: sim.finish[leaderIdx],
    });
    titleAnim.raf = requestAnimationFrame(loop);
  };
  titleAnim.raf = requestAnimationFrame(loop);
}

// ---------------------------------------------------------------------------
// Production (breeding) screen — choose a real stallion and a real mare
// ---------------------------------------------------------------------------
function pedigreeLineLabel(p) {
  const line = p?.line;
  if (line && BREEDING_LINES[line]) return BREEDING_LINES[line].line;
  return typeof line === 'string' && line ? line : '系統未設定';
}

function pedigreeSummaryHTML(p) {
  const ped = p?.pedigree || null;
  const sire = ped?.sire || p?.nameEn || '不明';
  const damSire = ped?.damSire || '不明';
  const dam = ped?.dam || '不明';
  return `<span class="pedigree-summary"><span><b>系統：</b>${esc(pedigreeLineLabel(p))}</span><span><b>簡易血統表</b> 父：${esc(sire)} ／ 母父：${esc(damSire)} ／ 母：${esc(dam)}</span></span>`;
}

function pedigreeTableHTML(tree, options = {}) {
  const normalized = normalizePedigreeTree(tree);
  const crossedNames = new Set(options.crossedNames || []);
  const derivedCrossedNames = new Set(options.derivedCrossedNames || []);
  const nodeName = (node) => typeof node?.name === 'string' && node.name ? node.name : '不明';
  const sire = normalized?.sire || null;
  const dam = normalized?.dam || null;
  const sireSire = sire?.sire || null;
  const sireDam = sire?.dam || null;
  const damSire = dam?.sire || null;
  const damDam = dam?.dam || null;

  const cell = (label, node) => {
    if (!node || typeof node !== 'object' || !node.name) return '';
    const line = typeof node.line === 'string' && node.line
      ? (BREEDING_LINES[node.line]?.line || node.line)
      : '';
    const name = nodeName(node);
    const crossClass = derivedCrossedNames.has(name)
      ? ' is-cross-derived'
      : (crossedNames.has(name) ? ' is-cross-main' : '');
    return `<div class="pedigree-cell${crossClass}"><span>${esc(label)}</span><strong>${esc(name)}</strong>${line ? `<small>${esc(line)}</small>` : ''}</div>`;
  };

  return `<div class="pedigree-table" aria-label="血統表"><div class="pedigree-table-grid">
    <div class="pedigree-table-column pedigree-table-column--parent">
      ${cell('父', sire)}${cell('母', dam)}
    </div>
    <div class="pedigree-table-column pedigree-table-column--grand">
      ${cell('父父', sireSire)}${cell('父母', sireDam)}${cell('母父', damSire)}${cell('母母', damDam)}
    </div>
    <div class="pedigree-table-column pedigree-table-column--great">
      ${cell('父父父', sireSire?.sire)}${cell('父父母', sireSire?.dam)}
      ${cell('父母父', sireDam?.sire)}${cell('父母母', sireDam?.dam)}
      ${cell('母父父', damSire?.sire)}${cell('母父母', damSire?.dam)}
      ${cell('母母父', damDam?.sire)}${cell('母母母', damDam?.dam)}
    </div>
  </div></div>`;
}

function breedingDiagnosisHTML(diagnosis) {
  const tagClass = (tag) => ({
    '超近親配合': 'is-danger',
    '濃いクロス': 'is-heavy',
    'インブリード': 'is-inbreed',
    'アウトブリード': 'is-outbreed',
    '面白い配合': 'is-interesting',
    'ニックス': 'is-nick',
  }[tag] || 'is-neutral');
  const crossHTML = (cross) => `<li><b>${esc(cross.name)}</b> ${esc(cross.formula)}（${Number(cross.bloodPct).toFixed(Number.isInteger(cross.bloodPct) ? 0 : 1)}%）</li>`;
  const mainCrosses = diagnosis.crosses.filter((cross) => !cross.derived);
  const derivedCrosses = diagnosis.crosses.filter((cross) => cross.derived);
  const interesting = diagnosis.interesting || {};
  const effects = diagnosis.effects || {};
  const riskLabel = ({ danger: '超近親・危険', heavy: '警戒', mild: '注意', 標準: '安定' })[effects.riskLabel] || '安定';
  const signedPercent = Number(effects.lateStartAdd || 0) * 100;
  const nickHTML = diagnosis.nick
    ? `<div class="breeding-diagnosis-nick"><b>${esc(diagnosis.nick.label || 'ニックス')}</b><span>${esc(diagnosis.nick.description || '')}</span></div>`
    : '';
  return `<section class="breeding-diagnosis" aria-label="配合診断">
    <div class="breeding-diagnosis-head"><b>配合診断</b><div class="breeding-diagnosis-tags">${(diagnosis.tags || []).map((tag) => `<span class="breeding-tag ${tagClass(tag)}">${esc(tag)}</span>`).join('')}</div></div>
    <div class="breeding-diagnosis-crosses">
      ${mainCrosses.length || derivedCrosses.length
        ? `${mainCrosses.length ? `<div><span class="breeding-diagnosis-label">主クロス</span><ul>${mainCrosses.map(crossHTML).join('')}</ul></div>` : ''}${derivedCrosses.length ? `<div><span class="breeding-diagnosis-label">派生クロス</span><ul>${derivedCrosses.map(crossHTML).join('')}</ul></div>` : ''}`
        : '<p class="breeding-diagnosis-none">クロスなし</p>'}
    </div>
    <div class="breeding-diagnosis-facts"><span>曾祖父母の牡馬系統：<b>${Number(interesting.knownCount) || 0}/4</b>（異なる系統 ${Number(interesting.lineCount) || 0}）</span>${nickHTML}</div>
    <p class="breeding-diagnosis-comment">${esc(diagnosis.comment || '')}</p>
    <div class="breeding-diagnosis-effects"><span class="breeding-risk is-${effects.riskLabel === 'danger' ? 'danger' : effects.riskLabel === 'heavy' ? 'heavy' : effects.riskLabel === 'mild' ? 'mild' : 'stable'}">${riskLabel}</span><span>出遅れ補正 <b>${signedPercent >= 0 ? '+' : ''}${signedPercent.toFixed(1)}%</b></span><span>掛かり倍率 <b>×${Number(effects.hangMult ?? 1).toFixed(2)}</b></span><span>疲労倍率 <b>×${Number(effects.fatigueMult ?? 1).toFixed(2)}</b></span></div>
  </section>`;
}

function parentCardHTML(p, sex, selected, action) {
  const coat = COAT_META[p.coat] || COAT_META[0];
  const isDirt = p.surface === 'ダート';
  return `
  <button type="button" class="parent-card${selected ? ' is-selected' : ''}${isDirt ? ' is-dirt' : ''}" data-action="${action}" data-id="${esc(p.id)}" aria-pressed="${selected}">
    <span class="parent-top">
      <span class="parent-sex parent-sex--${sex === '牡' ? 'male' : 'female'}">${sex}</span>
      <span class="parent-name-wrap">
        <strong>${esc(p.name)}</strong>
        <small>${esc(p.nameEn)} ／ ${p.born}年 ／ <i class="coat-dot coat-dot--sm" style="background:${coat.color}"></i>${esc(coat.name)}</small>
      </span>
      <span class="parent-badges">
        ${p.custom ? '<span class="parent-self">自家</span>' : ''}
        <span class="parent-surface${isDirt ? ' is-dirt' : ''}">${esc(p.surface)}</span>
        ${styleTag(p.style)}
      </span>
    </span>
    ${pedigreeSummaryHTML(p)}
    <span class="parent-note">${esc(p.note || '永続繁殖ストック')}</span>
    <span class="parent-stats">
      ${STAT_META.map((m) => {
        const display = abilityDisplay(p.stats[m.key]);
        return `<span class="parent-stat"><i>${esc(m.short)}</i><b class="${display.className}">${display.text}</b></span>`;
      }).join('')}
    </span>
  </button>`;
}

function foalStatsHTML(stats) {
  return STAT_META.map((m) => {
    const display = abilityDisplay(stats[m.key]);
    return `<div class="preview-stat"><span>${esc(m.label)}</span><span class="preview-bar"><i class="${display.className}" style="width:${display.bar}%"></i></span><b class="${display.className}">${display.text}</b></div>`;
  }).join('');
}

function breedingPreviewHTML() {
  const route = selectedRoute();
  const { sire, dam, foal } = currentFoal();
  if (!foal) {
    const picked = [];
    if (sire) picked.push(`父：${esc(sire.name)}`);
    if (dam) picked.push(`母：${esc(dam.name)}`);
    return `
    <p class="eyebrow">FOAL PREVIEW ／ ${esc(route.en)} ROUTE</p>
    <div class="preview-empty">
      <span class="preview-empty-mark">仔</span>
      <strong>${esc(route.label)}路線の配合相手を選んでください</strong>
      <p>${route.id === 'ダート' ? 'ダート適性の実在種牡馬（牡馬）と繁殖牝馬（牝馬）' : '実在の芝種牡馬（牡馬）と繁殖牝馬（牝馬）'}を1頭ずつ選ぶと、生まれる仔の初期能力・脚質・毛色・素質が表示されます。</p>
    </div>
    ${picked.length ? `<div class="preview-picked">${picked.map((t) => `<span class="preview-chip">${t}</span>`).join('')}</div>` : ''}`;
  }
  const prominent = [...STAT_META].sort((a, b) => foal.stats[b.key] - foal.stats[a.key])[0];
  const diagnosis = evaluateBreeding(sire, dam);
  return `
    <p class="eyebrow">FOAL PREVIEW ／ ${esc(route.en)} ROUTE</p>
    <div class="preview-top">
      <div class="preview-silk preview-silk--foal"><span style="background:${COAT_META[foal.coat].color}"></span></div>
      <div>
        <div class="preview-name"><span>${esc(sire.name)}</span><b>×</b><span>${esc(dam.name)}</span></div>
        <div class="preview-meta">
          <span class="preview-chip">${esc(foal.style)}・${esc(foal.styleFrom)}</span>
          <span class="preview-chip">${esc(COAT_META[foal.coat].name)}・${esc(foal.coatFrom)}</span>
          <span class="preview-chip preview-chip--grade">素質 ${esc(foal.potentialGrade)}</span>
        </div>
      </div>
    </div>
    <p class="preview-desc">${esc(STYLE_DESC[foal.style])}</p>
    ${breedingDiagnosisHTML(diagnosis)}
    ${pedigreeTableHTML(foal.pedigreeTree, { crossedNames: diagnosis.crossedNames, derivedCrossedNames: diagnosis.derivedCrossedNames })}
    <div class="preview-stats">${foalStatsHTML(foal.stats)}</div>
    <div class="preview-rating">
      <span>初期総合 <b>${foal.overall}</b></span>
      <span>成長補正 <b>×${foal.potential.toFixed(2)}</b></span>
      <span>得意 <b>${esc(prominent.label)}</b></span>
    </div>
    <p class="preview-note">父：${esc(sire.name)}（${sire.born}年・牡馬）<br>母：${esc(dam.name)}（${dam.born}年・牝馬）<br>${esc(route.goalText)}</p>`;
}

function renderBreeding() {
  const route = selectedRoute();
  const b = ensureBreeding();
  const { foal } = currentFoal();
  const persistent = ensurePersistent();
  const sires = [...getSiresForSurface(route.id), ...persistent.customSires.filter((p) => p.surface === route.id)];
  const dams = [...getDamsForSurface(route.id), ...persistent.customDams.filter((p) => p.surface === route.id)];
  const sireCards = sires.map((p) => parentCardHTML(p, '牡', b.sireId === p.id, 'select-sire')).join('');
  const damCards = dams.map((p) => parentCardHTML(p, '牝', b.damId === p.id, 'select-dam')).join('');
  const sire = b.sireId
    ? (getSireById(b.sireId) || persistent.customSires.find((item) => item.id === b.sireId))
    : null;
  const dam = b.damId
    ? (getDamById(b.damId) || persistent.customDams.find((item) => item.id === b.damId))
    : null;
  const isDirt = route.id === 'ダート';

  return `
  <div class="screen screen--paper">
    <div class="container">
      <div class="breeding-nav">
        <button type="button" class="back-link" data-action="go-title">← タイトルへ戻る</button>
        <button type="button" class="route-change-btn" data-action="go-route">路線を変更 <b>${esc(route.label)}コース</b> →</button>
      </div>
      <div class="section-head">
        <p class="eyebrow">PRODUCTION ／ BREEDING ・ ${esc(route.en)} ROUTE</p>
        <h2>愛馬を生産する <span class="route-pill${isDirt ? ' is-dirt' : ''}">${esc(route.label)}路線</span></h2>
        <p>${isDirt ? 'ダート路線に適した実在の種牡馬（牡馬）と繁殖牝馬（牝馬）だけが候補に並びます。' : '芝路線の実在種牡馬（牡馬）と繁殖牝馬（牝馬）から選びます。'}初期能力・脚質・毛色・素質は両親から受け継がれます。目標は<b>${esc(route.qualifierName)}</b>制覇、そして<b>${esc(route.finalName)}</b>です。</p>
      </div>
      <div class="naming-grid">
        <div class="panel breeding-panel">
          <div class="parent-block">
            <div class="parent-block-head">
              <span class="field-label">種牡馬 <small>${esc(route.label)}適性・牡馬から1頭選択</small></span>
              <span class="parent-selected">${sire ? `選択中：<b>${esc(sire.name)}</b>` : `${sires.length}頭から選択`}</span>
            </div>
            <div class="parent-grid">${sireCards}</div>
          </div>
          <div class="parent-block">
            <div class="parent-block-head">
              <span class="field-label">繁殖牝馬 <small>${esc(route.label)}適性・牝馬から1頭選択</small></span>
              <span class="parent-selected">${dam ? `選択中：<b>${esc(dam.name)}</b>` : `${dams.length}頭から選択`}</span>
            </div>
            <div class="parent-grid">${damCards}</div>
          </div>
        </div>
        <aside class="naming-preview">
          <div class="preview-card" id="breeding-preview">${breedingPreviewHTML()}</div>
          <button type="button" class="btn btn-gold btn-lg btn-block" data-action="breed-confirm" ${foal ? '' : 'disabled'}>この配合で生産する ${ICON.arrow}</button>
          <p class="goal-note">※ 実在馬名は配合選択のために使用しています。生まれた仔の能力はゲーム用に調整されたものです。<br>${esc(route.goalText)}</p>
        </aside>
      </div>
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Naming screen (name and silks for the produced foal)
// ---------------------------------------------------------------------------
function trainerChoiceHTML(selectedId, action, ariaLabel = '担当調教師') {
  const selected = getHorseTrainer({ trainerId: selectedId });
  const buttons = TRAINERS.map((trainer) => {
    const active = trainer.id === selected.id;
    return `<button type="button" class="trainer-pick${active ? ' is-selected' : ''}" data-action="${esc(action)}" data-id="${esc(trainer.id)}" aria-pressed="${active}" title="${esc(trainer.name)}・${esc(trainer.field)}">
      <b>${esc(trainer.name)}</b>
      <small>${esc(trainer.field)}</small>
    </button>`;
  }).join('');
  return `<div class="trainer-picker">
    <div class="trainer-pick-grid" role="group" aria-label="${esc(ariaLabel)}">${buttons}</div>
    <div class="trainer-pick-detail" aria-live="polite">
      <div class="tpd-head"><b>${esc(selected.name)}</b><span>${esc(selected.field)}・${esc(selected.tag)}</span></div>
      <p class="tpd-effect">${esc(selected.effectText)}</p>
      <p class="tpd-short">${esc(selected.short)}</p>
    </div>
  </div>`;
}

function ensureNaming() {
  if (!ui.naming) ui.naming = { name: DEFAULT_HORSE.name, silkId: DEFAULT_HORSE.silkId, sex: '牡', trainerId: DEFAULT_TRAINER_ID };
  if (ui.naming.sex !== '牝' && ui.naming.sex !== '牡') ui.naming.sex = '牡';
  if (!hasTrainerId(ui.naming.trainerId)) ui.naming.trainerId = DEFAULT_TRAINER_ID;
  return ui.naming;
}

function previewHorseHTML() {
  const n = ensureNaming();
  const route = selectedRoute();
  const { sire, dam, foal } = currentFoal();
  const silks = getSilkById(n.silkId);
  const trainer = getHorseTrainer(n);
  if (!foal) {
    return `<p class="eyebrow">ENTRY CARD</p><p class="preview-note">配合情報がありません。生産画面へ戻ってください。</p>`;
  }
  return `
    <p class="eyebrow">ENTRY CARD ／ ${esc(route.en)} ROUTE</p>
    <div class="preview-top">
      <div class="preview-silk">${silkSVG(silks)}</div>
      <div>
        <div class="preview-name" id="preview-name">${esc(n.name.trim() || '（馬名未入力）')}</div>
        <div class="preview-meta">
          <span class="preview-chip">2歳 ${n.sex === '牝' ? '牝馬' : '牡馬'}</span>
          <span class="preview-chip preview-chip--route${route.id === 'ダート' ? ' is-dirt' : ''}">${esc(route.label)}路線</span>
          <span class="preview-chip">${esc(foal.style)}</span>
          <span class="preview-chip">${esc(silks.name)}</span>
          <span class="preview-chip">${esc(COAT_META[foal.coat].name)}</span>
          <span class="preview-chip">調教師 ${esc(trainer.name)}</span>
          <span class="preview-chip preview-chip--grade">素質 ${esc(foal.potentialGrade)}</span>
        </div>
      </div>
    </div>
    <div class="preview-lineage"><span>父</span><b>${esc(sire.name)}</b><i>×</i><span>母</span><b>${esc(dam.name)}</b></div>
    <p class="preview-desc" id="preview-desc">${esc(STYLE_DESC[foal.style])}</p>
    <div class="preview-stats" id="preview-stats">${foalStatsHTML(foal.stats)}</div>
    <p class="preview-note">キャリアは成長型に応じた入厩時期（2歳1月・3月・6月）からスタート。1ヶ月に最大2回調教でき、休養・レースで月が進みます。出るレースは自分で選びましょう。<br>目標：${esc(route.goalText)}<br>調教師は登録時に8人から選べます（現在：${esc(trainer.name)}）。あとから騎手・作戦パネルで変更できます。<br>騎手は出走前に12人から自由に選べます（初期値：${esc(getDefaultJockey().name)}）。脚質と仕掛けもレースごとに指示できます。</p>`;
}

function renderNaming() {
  const n = ensureNaming();
  const route = selectedRoute();
  const { sire, dam, foal } = currentFoal();
  const silks = PLAYER_SILKS.map((s) => `
    <button type="button" class="silk-option${n.silkId === s.id ? ' is-selected' : ''}" data-action="select-silk" data-value="${s.id}" aria-pressed="${n.silkId === s.id}">
      <span class="silk-box">${silkSVG(s)}</span>
      <span>${esc(s.name)}</span>
    </button>`).join('');

  const lineage = foal ? `
    <div class="lineage-box">
      <div><span>父</span><strong>${esc(sire.name)}</strong><small>${esc(sire.nameEn)}</small></div>
      <div><span>母</span><strong>${esc(dam.name)}</strong><small>${esc(dam.nameEn)}</small></div>
      <div><span>脚質</span><strong>${esc(foal.style)}</strong><small>${esc(foal.styleFrom)}</small></div>
      <div><span>毛色</span><strong>${esc(COAT_META[foal.coat].name)}</strong><small>${esc(foal.coatFrom)}</small></div>
    </div>` : '';

  return `
  <div class="screen screen--paper">
    <div class="container">
      <button type="button" class="back-link" data-action="go-breeding">← 配合を選び直す</button>
      <div class="section-head">
        <p class="eyebrow">NEW CAREER ／ REGISTER ・ ${esc(route.en)} ROUTE</p>
        <h2>愛馬を登録する</h2>
        <p>馬名と勝負服を決めて、成長型に応じた入厩時期から始まる月進行キャリアをスタートしましょう。能力・脚質・毛色は生産した時点で決まっています。目標は<b>${esc(route.qualifierName)}</b>制覇、そして<b>${esc(route.finalName)}</b>です。</p>
      </div>
      <div class="naming-grid">
        <div class="panel">
          <label class="field-label" for="horse-name">馬名 <small>全角12文字まで</small></label>
          <div class="name-input-wrap">
            <input id="horse-name" class="name-input" type="text" maxlength="12" autocomplete="off" spellcheck="false" value="${esc(n.name)}" placeholder="ソウキュウノツバサ">
            <span class="name-count" id="name-count">${[...n.name].length} / 12</span>
          </div>

          <div class="option-block">
            <span class="field-label">性別 <small>牝馬限定レースは牝馬のみ出走できます</small></span>
            <div class="sex-options" role="group" aria-label="愛馬の性別">
              ${['牡', '牝'].map((sex) => `<button type="button" class="sex-option${n.sex === sex ? ' is-selected' : ''}" data-action="select-sex" data-value="${sex}" aria-pressed="${n.sex === sex ? 'true' : 'false'}"><b>${sex}馬</b><small>${sex === '牡' ? 'クラシック・一般／混合戦（牝馬限定を除く）' : '牝馬三冠・牝馬限定戦＋クラシック・混合戦'}</small></button>`).join('')}
            </div>
          </div>

          <div class="option-block">
            <span class="field-label">担当調教師 <small>入厩時に8人から選択・あとから騎手・作戦パネルで変更可能</small></span>
            ${trainerChoiceHTML(n.trainerId, 'select-naming-trainer')}
          </div>

          <div class="option-block">
            <span class="field-label">生産情報 <small>配合で決まる資質</small></span>
            ${lineage}
          </div>

          <div class="option-block">
            <span class="field-label">勝負服 <small>レース映像とカードに反映されます</small></span>
            <div class="silk-options">${silks}</div>
          </div>

          <div class="naming-actions">
            <p>1ヶ月に最大2回調教し、休養・レースでターン完了。出走レースは自分で選びます。（${esc(route.label)}路線）</p>
            <button type="button" class="btn btn-gold btn-lg" data-action="start-career">この馬でキャリアを始める</button>
          </div>
        </div>
        <aside class="naming-preview">
          <div class="preview-card" id="naming-preview">${previewHorseHTML()}</div>
        </aside>
      </div>
    </div>
  </div>`;
}

function paintNamingPreview() {
  const box = document.getElementById('naming-preview');
  if (box) box.innerHTML = previewHorseHTML();
}

function fmtNum(v) {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

function calendarRailHTML() {
  const route = stateRoute();
  const currentIdx = stateMonthIndex(state);
  const currentPeriod = periodFromIndex(currentIdx);
  const startMonth = [1, 3, 6].includes(Number(state?.startMonth))
    ? Number(state.startMonth)
    : getGrowthStartMonth(state?.growthType);
  const startIdx = periodIndexFromAgeMonth(CAREER_START_AGE, startMonth);
  const rows = [2, 3, 4, 5, 6, 7].map((age) => {
    const cells = [];
    for (let month = 1; month <= 12; month++) {
      const idx = periodIndexFromAgeMonth(age, month);
      if (idx < startIdx) {
        cells.push(`<div class="week-cell cal-cell is-disabled" aria-hidden="true" title="${age}歳${month}月：入厩前"><span class="week-num">${month}</span><span class="week-tag">—</span></div>`);
        continue;
      }
      const races = getRacesForPeriod(route.id, age, month)
        .filter((r) => isRaceEligibleForSex(r, state.horse?.sex));
      const race = races.find((r) => !r.optional) || races[0];
      const res = monthResult(idx);
      const done = idx < currentIdx || (state.finished && idx === currentIdx);
      const current = idx === currentIdx && !state.finished;
      const finalLocked = race && race.invitationOnly && !isFinalInvited() && !res;
      const classes = ['week-cell', 'cal-cell'];
      if (race) classes.push('is-race', `grade-${race.gradeKey}`);
      if (done) classes.push('is-done');
      if (current) classes.push('is-current');
      if (finalLocked) classes.push('is-locked');
      let tag = '';
      if (race) {
        if (res) tag = `${res.pos}着`;
        else if (finalLocked) tag = '招待制';
        else if (race.id === route.finalId) tag = route.finalShort;
        else tag = GRADE_SHORT[race.gradeKey] || race.grade;
        if (races.length > 1 && !res) tag += '+';
      }
      const title = race
        ? `${age}歳${month}月：${race.name}（${race.grade}・${race.venue || raceVenueShort(race)}）${res ? ` → ${res.pos}着` : finalLocked ? '／招待制' : ''}`
        : isPreDebutPeriod(age, month)
          ? `${age}歳${month}月：デビュー前（調教・休養）`
          : `${age}歳${month}月：調教・休養`;
       cells.push(`<div class="${classes.join(' ')}" title="${esc(title)}"><span class="week-num">${month}</span><span class="week-tag">${esc(tag)}</span>${race ? `<span class="week-venue">${esc(raceVenueShort(race))}</span>` : ''}</div>`);
    }
    const isCurrentAge = currentPeriod.age === age;
    return `<div class="calendar-year${isCurrentAge ? ' is-current-age' : ''}">
      <div class="calendar-age-label"><b>${age}歳</b><span>${age === 2 ? `${startMonth}月〜` : '1月〜12月'}</span></div>
      <div class="calendar-months">${cells.join('')}</div>
    </div>`;
  }).join('');
  return `<div class="week-rail-wrap calendar-wrap" aria-label="2歳${startMonth}月から7歳12月までの月進行カレンダー"><div class="calendar-grid">${rows}</div></div>`;
}

function growthCurveSVG() {
  const typeId = state?.growthType || 'normal';
  const def = getGrowthType(typeId);
  const currentIdx = stateMonthIndex(state);
  const graphStart = periodIndexFromAgeMonth(CAREER_START_AGE, 1);
  const graphSpan = Math.max(1, MAX_MONTH_INDEX - graphStart);
  const xFor = (idx) => 26 + ((idx - graphStart) / graphSpan) * 314;
  const pts = [];
  for (let i = graphStart; i <= MAX_MONTH_INDEX; i++) {
    const prof = growthProfileAt(typeId, i);
    const x = xFor(i);
    const norm = Math.max(0, Math.min(1, (prof.rate - 0.38) / (1.34 - 0.38)));
    const y = 76 - norm * 60;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  const markerProf = growthProfileAt(typeId, currentIdx);
  const markerX = xFor(currentIdx);
  const markerY = 76 - Math.max(0, Math.min(1, (markerProf.rate - 0.38) / (1.34 - 0.38))) * 60;
  const ageTicks = [2, 3, 4, 5, 6, 7].map((age) => {
    const idx = periodIndexFromAgeMonth(age, 1);
    const x = xFor(idx);
    return `<line x1="${x.toFixed(1)}" y1="78" x2="${x.toFixed(1)}" y2="82" stroke="rgba(16,38,31,.25)" stroke-width="1"/>
      <text x="${x.toFixed(1)}" y="93" text-anchor="middle" font-size="8.5" fill="#7b8a84">${age}歳</text>`;
  }).join('');
  return `<svg class="growth-svg" viewBox="0 0 366 98" role="img" aria-label="${esc(def.label)}の成長曲線。現在は${esc(markerProf.statusLabel)}">
    <defs>
      <linearGradient id="growth-fill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${def.color}" stop-opacity=".34"/>
        <stop offset="1" stop-color="${def.color}" stop-opacity=".02"/>
      </linearGradient>
    </defs>
    <line x1="26" y1="46" x2="340" y2="46" stroke="rgba(16,38,31,.09)" stroke-width="1" stroke-dasharray="3 4"/>
    <line x1="26" y1="78" x2="340" y2="78" stroke="rgba(16,38,31,.2)" stroke-width="1"/>
    <polygon points="${pts.join(' ')} 340,78 26,78" fill="url(#growth-fill)"/>
    <polyline points="${pts.join(' ')}" fill="none" stroke="${def.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    ${ageTicks}
    <line x1="${markerX.toFixed(1)}" y1="14" x2="${markerX.toFixed(1)}" y2="78" stroke="${def.color}" stroke-width="1.2" stroke-dasharray="3 3" opacity=".7"/>
    <circle cx="${markerX.toFixed(1)}" cy="${markerY.toFixed(1)}" r="4.2" fill="#fff" stroke="${def.color}" stroke-width="2.4"/>
    <text x="${Math.min(326, Math.max(38, markerX)).toFixed(1)}" y="11" text-anchor="middle" font-size="9" font-weight="700" fill="${def.color}">${esc(markerProf.statusLabel)}</text>
  </svg>`;
}

function growthPanelHTML() {
  const def = getGrowthType(state.growthType || 'normal');
  const prof = growthFor(state);
  const startMonth = getGrowthStartMonth(def.id);
  return `
  <section class="panel growth-panel" aria-label="成長型と成長曲線">
    <div class="growth-head">
      <div>
        <p class="eyebrow">GROWTH TYPE</p>
        <h3 class="growth-title">${esc(def.label)} <span class="growth-short" style="background:${def.color}">${esc(def.short)}</span></h3>
      </div>
      <div class="growth-rate">
        <span>成長状態</span>
        <b>${esc(prof.statusLabel)} ×${prof.rate.toFixed(2)}</b>
      </div>
    </div>
    ${growthCurveSVG()}
    <p class="growth-desc">${esc(def.desc)}</p>
    <p class="growth-note">入厩時期 <b>2歳${startMonth}月</b> ／ 現在の調教補正 <b>×${prof.rate.toFixed(2)}</b>。年齢と成長状態が調教の伸びに反映されます。</p>
  </section>`;
}

function horseCardHTML(preview) {
  const silks = activeSilks();
  const fi = formInfo(state.energy, state.condition);
  const boost = formBoostFrom(state.energy, state.condition);
  const races = state.races.length;
  const wins = winsCount();
  const t = preview ? getTrainingById(preview.trainingId) : null;
  const inten = preview ? getIntensityById(preview.intensityId) : null;
  const hasTrainingPreview = Boolean(t && inten);

  const stats = STAT_META.map((m) => {
    const v = state.stats[m.key];
    const display = abilityDisplay(v);
    let deltaHTML = '<span class="stat-delta is-empty">—</span>';
    let ghost = '';
    if (t && inten && t.gains[m.key]) {
      const pg = previewTrainingGain(state, t, inten, m.key, { facilities: ensurePersistent().facilities });
      if (pg) {
        const previewDisplay = abilityDisplay(v + pg.max);
        ghost = `<i class="stat-fill is-preview ${previewDisplay.className}" style="width:${previewDisplay.bar}%"></i>`;
        const baseDelta = pg.min === pg.max ? pg.min : `${pg.min}〜${pg.max}`;
        deltaHTML = `<span class="stat-delta">+${baseDelta}</span>`;
      } else {
        deltaHTML = '<span class="stat-delta">MAX</span>';
      }
    }
    return `<div class="stat-row">
      <span class="stat-label">${esc(m.label)}</span>
      <span class="stat-bar"><i class="stat-fill${t && t.main === m.key ? ' is-main' : ''} ${display.className}" style="width:${display.bar}%"></i>${ghost}</span>
      <span class="stat-val ${display.className}">${display.text}</span>
      ${hasTrainingPreview ? deltaHTML : ''}
    </div>`;
  }).join('');

  return `
  <section class="panel horse-card${hasTrainingPreview ? ' has-training-preview' : ''}" aria-label="愛馬の状態">
    <div class="hc-head">
      <div class="hc-silk">${silkSVG(silks)}</div>
      <div>
        <p class="eyebrow">MY HORSE</p>
        <div class="hc-name">${esc(state.horse.name)}</div>
        <div class="hc-sub">${esc(state.horse.style)} ／ ${horseAgeLabel()} ／ 騎手 ${esc(getHorseJockeySetup(state.horse).jockey.name)} ／ 調教師 ${esc(getHorseTrainer(state.horse).name)}</div>
      </div>
    </div>
    <div class="record-row">
      <div class="record-cell"><b>${races}</b><span>出走</span></div>
      <div class="record-cell"><b>${wins}</b><span>勝利</span></div>
      <div class="record-cell"><b>${races ? Math.round((wins / races) * 100) : 0}%</b><span>勝率</span></div>
    </div>
    <div class="apt-profile" aria-label="距離適性">
      <div class="apt-head"><span>距離適性</span><small>未開示は「?」／ 出走と厩舎見立てで判明</small></div>
      ${distanceAptitudeHTML('is-profile')}
    </div>
    <div class="title-history" aria-label="主な勝鞍">
      <span class="title-history-label">主な勝鞍</span>
      ${state.titles.length ? state.titles.map((id) => {
        const race = getRaceById(id);
        if (!race) return '';
        const gradeKey = String(race.gradeKey || '').toLowerCase();
        const cls = ['g1', 'arc', 'dubai', 'bc'].includes(gradeKey) ? ' is-g1' : ' is-major';
        return `<span class="title-badge${cls}">${esc(race.name)}</span>`;
      }).join('') : '<span class="title-empty">まだなし</span>'}
    </div>
    <div class="stat-list">${stats}</div>
    <div class="vitals">
      <div class="vital${state.energy < 30 ? ' is-low' : ''}">
        <div class="vital-head"><span>体力</span><b>${Math.round(state.energy)}<small>/100</small></b></div>
        <div class="vital-bar"><i class="vital-fill energy" style="width:${clamp(state.energy, 0, 100)}%"></i></div>
      </div>
      <div class="vital">
        <div class="vital-head"><span>気合</span><b>${Math.round(state.condition)}<small>/100</small></b></div>
        <div class="vital-bar"><i class="vital-fill condition" style="width:${clamp(state.condition, 0, 100)}%"></i></div>
      </div>
    </div>
    <div class="form-line">
      <span class="form-pill ${fi.cls}">${fi.label}</span>
      <span class="form-note">レース補正 <b>${boost >= 0 ? '+' : ''}${(boost * 100).toFixed(2)}%</b></span>
    </div>
  </section>`;
}

function nextRaceCardHTML() {
  const route = stateRoute();
  const idx = stateMonthIndex(state);
  const race = getUpcomingRace(state, idx);
  if (!race) {
    return `<section class="next-race"><div class="nr-top"><span class="nr-label">NEXT RACE</span></div><p class="nr-empty">予定されたレースはありません。休養と調教でキャリアを重ねられます。</p></section>`;
  }
  const diff = race.monthIndex - idx;
  const when = diff <= 0 ? '今月' : diff === 1 ? '来月' : `あと ${diff}ヶ月`;
  const whenLabel = periodLabel(race.monthIndex);
  let note = '';
  if (race.id === route.qualifierId) note = `優勝で${route.finalName}（${route.finalMinAge}〜${route.finalMaxAge}歳 ${route.finalMonth}月）へ招待`;
  if (race.id === route.finalId) note = route.venue;
  return `
  <section class="next-race" aria-label="次のレース">
    <div class="nr-top"><span class="nr-label">NEXT RACE</span><span class="nr-when">${esc(whenLabel)} ・ ${when}</span></div>
    <div class="nr-name">${esc(race.name)}</div>
    <div class="nr-meta">${gradeBadge(race)}<span class="nr-venue">${esc(raceVenueShort(race))}</span><span>${raceSurface(race)} ${race.distance}m</span><span class="dot">・</span><span>${esc(race.course)}</span>${note ? `<span class="dot">・</span><span>${esc(note)}</span>` : ''}</div>
  </section>`;
}

function trainingResultHTML() {
  const lt = ui.lastTraining;
  if (!lt) return '';
  const t = getTrainingById(lt.trainingId);
  const inten = getIntensityById(lt.intensityId);
  const chips = Object.entries(lt.gains).map(([k, v]) => {
    const meta = STAT_META.find((m) => m.key === k);
    return `<span class="gain-chip${t.main === k ? ' is-gold' : ''}"><i>${esc(meta.short)}</i>+${v}</span>`;
  }).join('');
  const outcomeHTML = lt.outcome === 'success'
    ? '<span class="tr-outcome is-success">追い切り成功！</span>'
    : lt.outcome === 'fail'
      ? '<span class="tr-outcome is-fail">追い切り失敗…</span>'
      : '';
  const periodText = lt.periodLabel || periodLabel(lt.monthIndex ?? stateMonthIndex(state));
  return `
  <div class="training-result${lt.completedMonth ? ' is-month-end' : ''}" role="status">
    <span class="tr-title">${esc(periodText)} 調教完了${lt.completedMonth ? ' ／ ターン完了' : ''}</span>
    <span>${esc(t.name)}${t.id === 'rest' ? '' : `（${esc(inten.label)}）`}</span>
    ${outcomeHTML}
    <div class="tr-gains">${chips || '<span class="gain-chip is-rest"><i>休</i>回復</span>'}</div>
    <span class="tr-meta">体力 ${fmtNum(lt.energyAfter)} ／ 気合 ${fmtNum(lt.conditionAfter)}${lt.growthStatus ? ` ／ 成長 ${esc(lt.growthStatus)} ×${lt.growthRate}` : ''}</span>
    ${lt.log ? `<p class="tr-log">${esc(lt.log)}</p>` : ''}
    <button type="button" class="tr-close" data-action="dismiss-training-result" aria-label="調教結果を閉じる">×</button>
  </div>`;
}

function trainingStableComment(t, inten, params, final = false) {
  const route = stateRoute();
  const idx = stateMonthIndex(state);
  const upcoming = getUpcomingRace(state, idx);
  const monthsToRace = upcoming ? upcoming.monthIndex - idx : 99;
  if (final) return '最終月は控えめに。体力と気合を保ったまま、キャリアの締めくくりへ。';
  if (upcoming && (upcoming.id === route.finalId || upcoming.id === route.qualifierId)) {
    const mainRace = upcoming.id === route.finalId ? '大一番の最終戦' : '最終へ進む大一番';
    return monthsToRace <= 1
      ? `${mainRace}は来月ではなく、今月の調整で仕上げます。集中を切らさず送り出しましょう。`
      : `${mainRace}まであと${monthsToRace}ヶ月。無理をせず、体力と気合を万全に整えます。`;
  }
  if (t.id === 'rest') {
    return state.energy < 33
      ? '体力がかなり落ちています。今月は完全休養。無理に追い込まず回復を優先します。'
      : '調子を崩さない休養月です。気合も落ち着かせ、次走へ向けて脚を戻します。';
  }
  if (params.overdraw) return '体力が足りません。無理な追い切りを避け、回復できる調整を選びましょう。';
  if (state.energy < 55) return '疲れがやや残る月。強度は抑えめにして、次のレースに余力を残します。';
  if (inten.id === 'hard') return '追い切りで仕上げます。成功すれば大きく伸びますが、気合と体力の消費、失敗リスクには注意します。';
  if (state.condition >= 82) return '気合は十分です。調教予定通りに仕上げ、よい切れ味を保ちましょう。';
  if (upcoming && upcoming.gradeKey === 'g1') return `次走はG1・${upcoming.name}。調教の段階から一つのレースへ集中させます。`;
  return '今月も調教予定に沿って進めます。体力と気合のバランスを見ながら仕上げます。';
}

function autoTrainingPanelHTML(final = false) {
  const idx = stateMonthIndex(state);
  const period = periodFromIndex(idx);
  const used = Math.max(0, Math.min(2, Number(state.trainingsThisMonth) || 0));
  const auto = computeAutoTraining(state, idx);
  if (ui.manualTrainingId == null) {
    ui.manualTrainingId = auto.trainingId;
    ui.manualIntensityId = getTrainingById(auto.trainingId).id === 'rest' ? 'normal' : auto.intensityId;
  }
  const manualMode = ui.trainingMode === 'manual';
  let plan = manualMode
    ? { trainingId: ui.manualTrainingId, intensityId: ui.manualIntensityId, reason: '厩舎スタッフの提案ではなく、選択した調教メニューです。' }
    : auto;
  if (used >= 2) {
    plan = { trainingId: 'rest', intensityId: 'normal', reason: '今月の調教は2回完了。休養を入れて来月へ進みましょう。' };
  }
  const t = getTrainingById(plan.trainingId);
  const inten = t.id === 'rest' ? getIntensityById('normal') : getIntensityById(plan.intensityId);
  const params = trainingParams(state, t, inten, { facilities: ensurePersistent().facilities });
  const growth = growthFor(state, idx);
  const trainer = getHorseTrainer(state.horse);

  let chips = '';
  if (t.id === 'rest') {
    chips = `<span class="gain-chip is-rest"><i>体</i>体力 +${t.recovery}</span><span class="gain-chip is-rest"><i>気</i>気合 +${t.condition}</span>`;
  } else {
    chips = Object.entries(t.gains).map(([stat]) => {
      const meta = STAT_META.find((m) => m.key === stat);
      const pg = previewTrainingGain(state, t, inten, stat, { facilities: ensurePersistent().facilities });
      const cls = t.main === stat ? ' is-gold' : '';
      if (!pg) return `<span class="gain-chip is-max${cls}"><i>${esc(meta.short)}</i>MAX</span>`;
      return `<span class="gain-chip${cls}"><i>${esc(meta.short)}</i>+${pg.min === pg.max ? pg.max : `${pg.min}〜${pg.max}`}</span>`;
    }).join('');
  }
  const costHTML = t.id === 'rest'
    ? `<span class="tc-cost">体力 <b>+${t.recovery}</b></span>`
    : `<span class="tc-cost">体力 <b>-${fmtNum(params.cost)}</b></span>`;
  const stableComment = trainingStableComment(t, inten, params, final);

  const modeTabs = `
    <div class="training-mode-tabs" role="tablist" aria-label="調教選択モード">
      <button type="button" class="training-mode-tab${manualMode ? '' : ' is-active'}" data-action="training-mode" data-mode="auto" role="tab" aria-selected="${manualMode ? 'false' : 'true'}">おまかせ</button>
      <span aria-hidden="true">｜</span>
      <button type="button" class="training-mode-tab${manualMode ? ' is-active' : ''}" data-action="training-mode" data-mode="manual" role="tab" aria-selected="${manualMode ? 'true' : 'false'}">自分で選ぶ</button>
    </div>`;

  let manualHTML = '';
  if (manualMode) {
    manualHTML = `<div class="manual-training-grid" aria-label="調教メニュー選択">${TRAININGS.map((mt) => {
      const selected = mt.id === t.id;
      const locked = used >= 2 && mt.id !== 'rest';
      return `<button type="button" class="training-card${selected ? ' is-selected' : ''}${locked ? ' is-locked' : ''}" data-action="select-training" data-id="${esc(mt.id)}" aria-pressed="${selected ? 'true' : 'false'}" ${locked ? 'disabled' : ''}>
        <span class="tc-icon">${TRAIN_ICON[mt.id] || ICON.hill}</span>
        <span class="tc-body"><span class="tc-top"><span class="tc-name">${esc(mt.name)}</span><span class="tc-en">${esc(mt.en)}</span></span><span class="tc-desc">${esc(mt.desc)}</span></span>
      </button>`;
    }).join('')}</div>
    <div class="intensity-row${t.id === 'rest' ? ' is-disabled' : ''}">
      <span class="intensity-label">強度</span>
      <span class="intensity-options">${INTENSITIES.map((ii) => `<button type="button" class="intensity-btn${ii.id === inten.id ? ' is-selected' : ''}" data-action="select-intensity" data-id="${esc(ii.id)}"${t.id === 'rest' ? ' disabled' : ''} aria-pressed="${ii.id === inten.id ? 'true' : 'false'}">${esc(ii.label)} <small>×${ii.gain.toFixed(2)}</small></button>`).join('')}</span>
      <span class="intensity-desc">${t.id === 'rest' ? '休養は標準強度で回復します' : esc(inten.desc)}</span>
    </div>`;
  }

  const actionLabel = t.id === 'rest'
    ? (final ? '休養してキャリアを終える' : '休養して来月へ')
    : 'この調教を行う';

  return `
  <section class="panel training-panel auto-panel" aria-label="調教">
    <div class="panel-head">
      <div>
        <p class="eyebrow">${manualMode ? 'MANUAL TRAINING' : 'AUTO TRAINING'} ／ ${state.trainingsThisMonth || 0}/2</p>
        <h2>${manualMode ? '調教メニュー選択' : 'おまかせ調教'} <span>${esc(periodLabel(idx))}</span></h2>
        ${modeTabs}
        <div class="training-trainer-line">
          <span>調教師 <b>${esc(trainer.name)}</b>（${esc(trainer.field)}）</span>
          <span class="training-trainer-effect">${esc(trainer.effectText)}</span>
          <button type="button" class="js-open" data-action="open-trainer-picker">変更</button>
        </div>
      </div>
      <div class="panel-note monthly-note">
        <span class="monthly-count">今月の調教 <b>${used}</b> / 2</span>
        <span>${used >= 2 ? '上限到達。休養で来月へ進みます。' : (manualMode ? 'メニューと強度を選んで調整します。' : (final ? '最終月。厩舎が最後の調整を整えます。' : '最大2回まで調教できます。休養・レースで月が進みます。'))}</span>
      </div>
    </div>
    ${trainingResultHTML()}
    ${manualMode ? manualHTML : `<div class="auto-plan">
      <span class="tc-icon">${TRAIN_ICON[t.id] || ICON.hill}</span>
      <div class="tc-body">
        <div class="tc-top"><span class="tc-name">${esc(t.name)}</span><span class="tc-en">${esc(t.en)}</span><span class="auto-inten">${esc(inten.label)} ×${inten.gain.toFixed(2)}</span></div>
        <p class="auto-reason">${esc(plan.reason)}</p>
        <div class="tc-chips">${chips}${costHTML}</div>
      </div>
    </div>`}
    <div class="stable-comment" aria-label="厩舎コメント">
      <span class="stable-comment-label">厩舎コメント</span>
      <p>「${esc(stableComment)}」</p>
    </div>
    <div class="training-summary">
      <div class="ts-info">
        <div class="ts-title">${esc(t.name)}${t.id === 'rest' ? '' : `<i>×</i>${esc(inten.label)}`}<span class="ts-growth">${esc(growth.statusLabel)} ×${growth.rate.toFixed(2)}</span></div>
        <div class="ts-sub">${esc(t.tip)} ／ 実行後：体力 <b>${fmtNum(params.energyAfter)}</b>・気合 <b>${fmtNum(params.conditionAfter)}</b>${t.id === 'rest' ? ` ／ ${final ? '7歳12月で自動引退' : `${esc(periodLabel(Math.min(MAX_MONTH_INDEX, idx + 1)))}へ`}` : ` ／ 今月 ${used + 1}/2 回目`}</div>
      </div>
      <button type="button" class="btn btn-gold btn-lg" data-action="auto-training">${actionLabel} ${ICON.arrow}</button>
    </div>
  </section>`;
}

function raceRowSeriesBadgesHTML(race) {
  const badges = [];
  if (isSummerSprintRace(race)) {
    badges.push('<span class="race-series-chip is-summer" title="サマースプリントシリーズ対象">夏スプリント</span>');
  }
  if (isJockeyInvitationalRace(race)) {
    badges.push('<span class="race-series-chip is-invite" title="ワールドスター騎手招待">騎手招待</span>');
  }
  return badges.join('');
}

function raceTagsHTML(race) {
  const items = [];
  if (race.sexRestriction === '牝') items.push('牝馬限定');
  if (race.condition) items.push(race.condition);
  if (isSummerSprintRace(race) && !items.includes('夏スプリント')) items.push('夏スプリント');
  if (isJockeyInvitationalRace(race) && !items.includes('騎手招待')) items.push('騎手招待');
  for (const tag of race.tags || []) {
    if (!items.includes(tag)) items.push(tag);
  }
  if (!items.length) return '';
  return `<div class="ro-tags">${items.map((tag) => `<span class="ro-tag-chip${/クラシック|三冠|牝馬限定|古馬王道|夏スプリント|騎手招待/.test(tag) ? ' is-major' : ''}">${esc(tag)}</span>`).join('')}</div>`;
}

const RACE_PROGRAM_FILTERS = [
  { id: 'all', label: 'すべて' },
  { id: 'stakes', label: '重賞' },
  { id: 'conditions', label: '条件・OP' },
];

function raceProgramGradeInfo(race) {
  const key = String(race?.gradeKey || '').toLowerCase();
  const grade = String(race?.grade || '');
  if (isNewHorseRace(race)) return { key: 'new', label: '新馬' };
  if (key === 'maiden' || grade.includes('未勝利')) return { key: 'maiden', label: '未勝利' };
  if (key === 'one' || grade.includes('1勝')) return { key: 'one', label: '1勝' };
  if (key === 'two' || grade.includes('2勝')) return { key: 'two', label: '2勝' };
  if (key === 'three' || grade.includes('3勝')) return { key: 'three', label: '3勝' };
  if (key === 'open' || grade === 'OP') return { key: 'open', label: 'OP' };
  if (isGradedRace(race)) {
    if (key === 'g3' || /^(GIII|G3)$/i.test(grade)) return { key: 'g3', label: 'G3' };
    if (key === 'g2' || /^(GII|G2)$/i.test(grade)) return { key: 'g2', label: 'G2' };
    return { key: 'g1', label: 'G1' };
  }
  return { key: 'maiden', label: grade || '—' };
}

function raceProgramFilterMatches(race, filter) {
  if (filter === 'stakes') return isGradedRace(race);
  if (filter === 'conditions') return !isGradedRace(race);
  return true;
}

function racePaceHint(race) {
  const surface = raceSurface(race);
  const distance = Number(race.distance) || 1600;
  if (surface === 'ダート') {
    if (distance <= 1400) return 'ダート短距離。ゲートの速さと前半から押していく持久力が鍵。';
    if (distance <= 1800) return 'ダートマイル〜中距離。砂を被らず運ぶ立ち回りとパワーが問われる。';
    return 'ダート中長距離。道中のペース配分と終盤まで続くスタミナが勝負を分ける。';
  }
  if (distance <= 1400) return '芝短距離。スタートを決めて前々で運びたい。直線の押し切りと終いの脚比べ。';
  if (distance <= 1800) return '芝マイル。好位からの立ち回りと直線での切れ味が鍵。';
  if (distance <= 2400) return '芝中距離。道中の折り合いを保ち、長くいい脚を使えるかがポイント。';
  return '芝長距離。序盤から続くスタミナ勝負。ペース配分と折り合いが重要。';
}

function raceCourseHintHTML(race) {
  const tags = resolveCourseTags(race);
  const hint = courseFeatureHint(race);
  if (!tags.length || !hint) return '';
  return `<span class="rd-course-hint">${tags.map((tag) => `<span class="rd-course-tag">${esc(tag)}</span>`).join('')}<span class="rd-course-text">${esc(hint)}</span></span>`;
}

function raceProgramDetailHTML(race, route, period) {
  const firstPrize = getRaceFirstPrize(race);
  const isFinal = race.id === route.finalId;
  const isQualifier = race.id === route.qualifierId;
  const apt = raceAptitudeInfo(race);
  const aptDesc = apt.revealed
    ? `${apt.grade}（${apt.grade === '◎' ? '最適' : apt.grade === '○' ? '適性' : apt.grade === '△' ? 'やや課題' : '不向き'}）`
    : '未開示（出走で判明）';
  let note = '';
  if (isQualifier) note = `優勝すれば${route.finalName}（${route.finalMinAge}〜${route.finalMaxAge}歳 ${route.finalMonth}月）へ招待`;
  if (isFinal) note = '招待制 ／ あなたが手綱を取り、SPACE・PUSHで仕掛ける';
  if (isJockeyInvitationalRace(race)) note = 'ワールドスター騎手招待 ／ 各国の招待騎手が各馬に騎乗するOP特別';
  if (isSummerSprintRace(race)) {
    const yearRecord = state?.summerSprint?.years?.[summerSprintYearKey(period.age)];
    const currentText = yearRecord ? `現在 ${yearRecord.points}pt・${yearRecord.wins}勝` : '現在 0pt・0勝';
    note = `${SUMMER_SPRINT_SERIES.label}対象 ／ ${currentText}（1着10pt・2着6pt・3着4pt・4着3pt・5着2pt・6着以下1pt）`;
  }
  const condition = race.condition || raceAgeLabel(race);
  return `<div class="race-detail" id="race-detail-${esc(race.id)}">
    <div class="rd-top">
      <div class="rd-headline">
        <p class="rd-en">${esc(race.nameEn)}</p>
        <p class="rd-tagline">${esc(race.tagline)}</p>
      </div>
      <div class="rd-apt ${aptitudeGradeClass(apt.grade)}" aria-label="このレースの距離適性">
        <span class="rd-apt-label">距離適性 <b>${esc(apt.cat.label)}</b></span>
        <strong class="rd-apt-grade">${esc(apt.grade)}</strong>
        <small>${esc(aptDesc)}</small>
      </div>
    </div>
    ${raceTagsHTML(race)}
    <div class="rd-meta-grid">
      <span><i>条件</i>${esc(condition)}</span>
      <span><i>馬場</i>${esc(raceSurface(race))} ${esc(String(race.distance))}m（${esc(race.course)}）</span>
      <span><i>競馬場</i>${esc(race.venue || raceVenueShort(race))}</span>
      <span><i>馬場状態</i>${weatherBadgeHTML(race)}</span>
      <span><i>発走</i>${esc(race.postTime)} ／ ${period.age}歳${period.month}月</span>
      <span><i>1着賞金</i>${esc(formatMoney(firstPrize))}</span>
      <span><i>グレード</i>${esc(raceProgramGradeInfo(race).label)}</span>
    </div>
    <div class="rd-hint rd-venue-hint"><b>競馬場のクセ</b>${esc(venueFeatureHint(race))}</div>
    <div class="rd-hint"><b>展開ヒント</b>${esc(racePaceHint(race))}${raceCourseHintHTML(race)}</div>
    <div class="rd-hint rd-track-hint"><b>馬場ヒント</b>${esc(trackPreRaceHint(race))}</div>
    <p class="rd-desc">${esc(race.description)}</p>
    ${note ? `<div class="ro-note">${isFinal ? ICON.invite : ICON.trophy}<span>${esc(note)}</span></div>` : ''}
    <button type="button" class="btn btn-gold" data-action="select-race" data-id="${esc(race.id)}">このレースに出走する ${ICON.arrow}</button>
  </div>`;
}

function raceSelectPanelHTML() {
  const route = stateRoute();
  const idx = stateMonthIndex(state);
  const period = periodFromIndex(idx);
  const races = currentRaceCandidates();
  const isLastMonth = idx >= MAX_MONTH_INDEX;
  const activeFilter = RACE_PROGRAM_FILTERS.some((item) => item.id === ui.raceProgramFilter)
    ? ui.raceProgramFilter
    : 'all';
  ui.raceProgramFilter = activeFilter;
  const counts = {
    all: races.length,
    stakes: races.filter((race) => isGradedRace(race)).length,
    conditions: races.filter((race) => !isGradedRace(race)).length,
  };
  const filtered = races
    .filter((race) => raceProgramFilterMatches(race, activeFilter))
    .sort((a, b) => (parseInt(a.no, 10) || 999) - (parseInt(b.no, 10) || 999)
      || String(a.postTime || '').localeCompare(String(b.postTime || '')));
  const selectedId = ui.raceProgramSelectedId;
  const persistentData = ensurePersistent();
  const rows = filtered.map((race) => {
    const firstPrize = getRaceFirstPrize(race);
    const info = raceProgramGradeInfo(race);
    const apt = raceAptitudeInfo(race);
    const selected = selectedId === race.id;
    const fillyOnly = isFillyOnlyRace(race);
    const aptTitle = apt.revealed
      ? `距離適性 ${apt.cat.label}：${apt.grade}`
      : `距離適性 ${apt.cat.label}：未開示`;
    return `<div class="race-row-wrap${selected ? ' is-open' : ''}" role="listitem">
      <button type="button" class="race-row${selected ? ' is-selected' : ''}" data-action="toggle-race-detail" data-id="${esc(race.id)}" aria-expanded="${selected ? 'true' : 'false'}" aria-controls="race-detail-${esc(race.id)}">
        <span class="race-row-no" aria-label="レース番号 ${esc(race.no)}">${esc(race.no)}</span>
        <span class="race-row-badge-cell"><span class="grade-badge race-row-badge grade-${info.key}">${esc(info.label)}</span></span>
        <span class="race-row-name"><span class="race-row-venue" title="${esc(race.venue || '')}">${esc(raceVenueShort(race))}</span><span class="rrn-text">${esc(race.name)}</span>${fillyOnly ? '<span class="filly-chip" title="牝馬限定" aria-label="牝馬限定">牝</span>' : ''}${raceRowSeriesBadgesHTML(race)}${gradedWonMiniHTML(race, persistentData)}</span>
        <span class="race-row-dist" title="${esc(raceSurface(race))} ${esc(String(race.distance))}m">${esc(raceSurface(race))}${esc(String(race.distance))}</span>
        <span class="race-row-apt ${aptitudeGradeClass(apt.grade)}" title="${esc(aptTitle)}" aria-label="${esc(aptTitle)}">${esc(apt.grade)}</span>
        <span class="race-row-prize" aria-label="1着賞金 ${esc(formatMoney(firstPrize))}">${esc(formatMoney(firstPrize))}</span>
      </button>
      ${selected ? raceProgramDetailHTML(race, route, period) : ''}
    </div>`;
  }).join('');
  const listHTML = filtered.length
    ? `<div class="race-program-list" role="list" aria-label="出走可能なレース一覧">${rows}</div>`
    : '<div class="race-program-empty" role="status">この条件に合う出走可能なレースはありません。別のタブに切り替えてください。</div>';
  const tabsHTML = RACE_PROGRAM_FILTERS.map((item) => {
    const active = item.id === activeFilter;
    return `<button type="button" class="race-filter-tab${active ? ' is-active' : ''}" role="tab" aria-selected="${active ? 'true' : 'false'}" data-action="race-filter" data-filter="${item.id}">${esc(item.label)}<span>${counts[item.id]}</span></button>`;
  }).join('');
  const skipLabel = isLastMonth ? '見送ってキャリアを終える' : '今月は出走を見送る';
  const skipNote = isLastMonth
    ? '7歳12月を終えると自動引退し、キャリアの幕が閉じます。'
    : '出走しない場合は休養して翌月へ進みます。';
  return `
  <section class="panel race-select-panel" aria-label="出走レース選択">
    <div class="panel-head race-program-head">
      <div class="race-program-head-main">
        <p class="eyebrow">RACE MONTH ／ ${esc(route.en)} ROUTE</p>
        <h2>出走レースを選ぶ <span>${esc(periodLabel(idx))}</span></h2>
        <div class="race-apt-summary">
          ${distanceAptitudeHTML('is-select')}
          <small>未開示の適性もレース性能へわずかに反映されます。</small>
        </div>
      </div>
      <div class="race-program-head-side">
        <button type="button" class="btn btn-outline race-skip-top" data-action="skip-week">${esc(skipLabel)}</button>
        <span class="race-skip-note">${esc(skipNote)}</span>
      </div>
    </div>
    <div class="race-program-toolbar">
      <div class="race-filter-tabs" role="tablist" aria-label="レース絞り込み">${tabsHTML}</div>
      <span class="race-program-count">${filtered.length}レース表示中</span>
      <button type="button" class="graded-open-link" data-action="open-graded-wins">🏆 制覇一覧</button>
      <button type="button" class="graded-open-link" data-action="open-graded-races">重賞一覧</button>
    </div>
    ${listHTML}
  </section>`;
}

function mobileSkipBarHTML(period, isLastMonth, raceCount) {
  const skipLabel = isLastMonth ? '見送ってキャリアを終える' : '今月は出走を見送る';
  const info = raceCount > 0 ? `${raceCount}レース出走可能` : '出走できるレースはありません';
  return `
  <div class="mobile-skip-bar" role="region" aria-label="レース見送り">
    <div class="msb-info"><b>${esc(periodLabel(period.index))}</b><span>${esc(info)}</span></div>
    <button type="button" class="btn btn-ghost msb-btn" data-action="skip-week">${esc(skipLabel)}</button>
  </div>`;
}

function raceLockedPanelHTML(period) {
  const preDebut = isPreDebutPeriod(period.age, period.month);
  const isLastMonth = period.index >= MAX_MONTH_INDEX;
  const label = preDebut ? '2歳6月より新馬戦解禁' : '今月のレースはありません';
  const note = preDebut
    ? 'デビュー前の期間です。調教・休養で基礎体力とステータスを仕上げ、2歳6月の新馬戦解禁を待ちましょう。'
    : '今月は出走できるレースがありません。調教・休養で翌月へ進めます。';
  const skipLabel = isLastMonth ? '見送ってキャリアを終える' : '今月は出走を見送る';
  return `
  <section class="panel race-select-panel race-locked-panel" aria-label="出走レース">
    <div class="panel-head">
      <div>
        <p class="eyebrow">RACE MONTH ／ ${esc(stateRoute().en)} ROUTE</p>
        <h2>今月のレース <span>${esc(periodLabel(period.index))}</span></h2>
      </div>
    </div>
    <div class="race-locked-status">${ICON.lock}<span>${esc(label)}</span></div>
    <div class="race-skip-row">
      <button type="button" class="btn btn-outline" data-action="skip-week">${esc(skipLabel)}</button>
      <span class="race-skip-note">${esc(note)}</span>
    </div>
  </section>`;
}

function preDebutPeriodOptions() {
  const remaining = preDebutMonthsRemaining(state);
  if (remaining <= 0) return [];
  const monthsList = [];
  const add = (months, label) => {
    if (months < 1 || months > remaining || monthsList.some((o) => o.months === months)) return;
    monthsList.push({ months, label });
  };
  add(remaining, `通算0戦の間まとめて育成（${remaining}ヶ月）`);
  add(1, '1ヶ月');
  add(3, '3ヶ月');
  add(6, '6ヶ月');
  return monthsList;
}

function ensurePreDebutDraft() {
  if (!ui.preDebutAuto) ui.preDebutAuto = {};
  const draft = ui.preDebutAuto;
  if (!PRE_DEBUT_POLICIES.some((p) => p.id === draft.policyId)) draft.policyId = PRE_DEBUT_POLICIES[0].id;
  const options = preDebutPeriodOptions();
  const allowed = options.map((o) => o.months);
  if (!allowed.includes(Number(draft.months))) draft.months = allowed[0] || 0;
  return draft;
}

function preDebutPanelHTML() {
  const remaining = preDebutMonthsRemaining(state);
  return `
  <section class="panel pre-debut-panel" aria-label="デビュー前おまかせ育成">
    <div class="pd-copy">
      <p class="eyebrow">PRE-DEBUT AUTO TRAINING</p>
      <h2>デビュー前おまかせ育成 <span>${esc(periodLabel(stateMonthIndex(state)))}</span></h2>
      <p class="panel-note">通算0戦の間は、入厩時期や年齢に関わらず方針と期間を選んでまとめて育成できます（最大${remaining}ヶ月まで一括対応）。</p>
    </div>
    <button type="button" class="btn btn-gold" data-action="open-pre-debut-auto">デビュー前おまかせ育成 ${ICON.arrow}</button>
  </section>`;
}

function preDebutAutoModalHTML() {
  const draft = ensurePreDebutDraft();
  const idx = stateMonthIndex(state);
  const period = periodFromIndex(idx);
  const options = preDebutPeriodOptions();
  const selectedPolicy = getPreDebutPolicy(draft.policyId);
  const selectedMonths = options.find((o) => o.months === Number(draft.months)) || options[0];
  const endIdx = selectedMonths ? Math.min(MAX_MONTH_INDEX, idx + selectedMonths.months) : idx;
  const statsHTML = STAT_META.map((m) => {
    const val = Math.round(Number(state.stats[m.key]) || 0);
    const display = abilityDisplay(val);
    return `<div class="pd-stat-row">
      <span class="pd-stat-label">${esc(m.label)}</span>
      <span class="pd-stat-bar"><i class="${display.className}" style="width:${display.bar}%"></i></span>
      <b class="pd-stat-val ${display.className}">${display.text}</b>
    </div>`;
  }).join('');
  const policyHTML = PRE_DEBUT_POLICIES.map((p) => {
    const selected = p.id === selectedPolicy.id;
    return `<button type="button" class="pd-policy-card${selected ? ' is-selected' : ''}" data-action="pre-debut-policy" data-policy="${esc(p.id)}" aria-pressed="${selected ? 'true' : 'false'}">
      <strong>${esc(p.label)}</strong>
      <span>${esc(p.desc)}</span>
    </button>`;
  }).join('');
  const periodHTML = options.map((o) => {
    const selected = selectedMonths && o.months === selectedMonths.months;
    return `<button type="button" class="pd-period-btn${selected ? ' is-selected' : ''}" data-action="pre-debut-period" data-months="${o.months}" aria-pressed="${selected ? 'true' : 'false'}">${esc(o.label)}</button>`;
  }).join('');
  return `
    <p class="eyebrow">PRE-DEBUT AUTO TRAINING</p>
    <h3 class="modal-title">デビュー前おまかせ育成</h3>
    <div class="modal-body pre-debut-modal">
      <p class="pd-lead">現在 <b>${esc(periodLabel(idx))}</b>。通算0戦の間はいつでも、育成方針と期間を選んで一括進行できます。体力が低下した場合は自動で休養し、成長型補正と育成場ボーナスも反映されます。</p>
      <section class="pd-block" aria-label="現在のステータス">
        <span class="pd-block-title">現在のステータス</span>
        <div class="pd-stat-grid">${statsHTML}</div>
      </section>
      <section class="pd-block" aria-label="育成方針">
        <span class="pd-block-title">育成方針</span>
        <div class="pd-policy-grid">${policyHTML}</div>
      </section>
      <section class="pd-block" aria-label="期間">
        <span class="pd-block-title">期間</span>
        <div class="pd-period-row">${periodHTML}</div>
        <p class="pd-hint">完了予定：${esc(periodLabel(endIdx))}（${selectedMonths ? selectedMonths.months : 0}ヶ月） ／ おまかせ育成を使わず、1ヶ月ずつ調教・休養で進めることもできます。</p>
      </section>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-outline" data-action="close-modal">キャンセル</button>
      <button type="button" class="btn btn-gold" data-action="run-pre-debut-auto" ${options.length ? '' : 'disabled'}>おまかせ育成を開始 ${ICON.arrow}</button>
    </div>`;
}

function preDebutReportModalHTML(report) {
  if (!report) return '';
  const rows = STAT_META.map((m) => {
    const before = Number(report.beforeStats?.[m.key]);
    const after = Number(report.afterStats?.[m.key]);
    const gain = Number.isFinite(before) && Number.isFinite(after) ? after - before : (report.gains?.[m.key] || 0);
    return `<div class="pd-report-row">
      <span class="pd-stat-label">${esc(m.label)}</span>
      <span class="pd-report-change"><b>${before}</b><i>→</i><b>${after}</b></span>
      <span class="pd-report-gain${gain > 0 ? ' is-up' : ''}">${gain > 0 ? `+${gain}` : '±0'}</span>
    </div>`;
  }).join('');
  const totalGain = STAT_META.reduce((sum, m) => {
    const before = Number(report.beforeStats?.[m.key]);
    const after = Number(report.afterStats?.[m.key]);
    return sum + (Number.isFinite(before) && Number.isFinite(after) ? after - before : 0);
  }, 0);
  return `
    <p class="eyebrow">PRE-DEBUT REPORT</p>
    <h3 class="modal-title">おまかせ育成レポート</h3>
    <div class="modal-body pre-debut-report">
      <p class="pd-lead">育成方針：<b>${esc(report.policyLabel)}</b><br>経過月数：<b>${report.months}ヶ月</b>（${esc(report.fromPeriod)} → ${esc(report.toPeriod)}）</p>
      <div class="pd-report-head"><span>ステータス</span><span>育成前 → 育成後</span><span>上昇</span></div>
      <div class="pd-report-grid">${rows}</div>
      <p class="pd-report-meta">調教 <b>${report.sessions}回</b> ／ 休養 <b>${report.rests}回</b> ／ 合計上昇 <b>+${Math.max(0, totalGain)}</b><br>体力 ${fmtNum(report.energyBefore)} → <b>${fmtNum(report.energyAfter)}</b> ／ 気合 ${fmtNum(report.conditionBefore)} → <b>${fmtNum(report.conditionAfter)}</b></p>
      <p class="pd-hint">${state.finished ? '育成を終えました。' : `${esc(periodLabel(stateMonthIndex(state)))}から通常の調教・休養・レース選択に戻れます。`}</p>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-gold" data-action="close-modal">閉じる ${ICON.arrow}</button>
    </div>`;
}

function handlePreDebutAutoRun() {
  if (!canPreDebutAutoTrain(state)) {
    closeModal();
    render();
    return;
  }
  const draft = ensurePreDebutDraft();
  const report = runPreDebutAutoTraining(state, {
    policyId: draft.policyId,
    months: draft.months,
    facilities: ensurePersistent().facilities,
    completeMonth: completeMonthAndRefreshMarket,
  });
  if (!report) {
    toast('おまかせ育成を実行できませんでした');
    return;
  }
  ui.lastTraining = null;
  ui.manualTrainingId = null;
  ui.manualIntensityId = 'normal';
  ui.selectedRaceId = null;
  ui.raceProgramSelectedId = null;
  ui.preDebutAuto = null;
  saveState();
  sound.training();
  render();
  openModal(preDebutReportModalHTML(report));
  toast(`おまかせ育成完了（${report.months}ヶ月）`);
}

function finalBannerHTML(route) {
  const race = getRaceById(route.finalId);
  const isDirt = route.id === 'ダート';
  const flag = isDirt
    ? '<span class="uae-flag-mini" aria-hidden="true"><i></i><i></i><i></i></span>'
    : '<span class="tricolor-mini" aria-hidden="true"><i></i><i></i><i></i></span>';
  return `<div class="arc-banner${isDirt ? ' is-dubai' : ''}">${flag}<span><b>来月は${esc(route.finalName)}（GI）。</b>${esc(route.venue)} ${raceSurface(race)}${race ? race.distance : ''}m。今月は体調を整え、万全の状態で本番へ挑みましょう。</span></div>`;
}

function registerBreedingStock() {
  const eligibility = breedingRegistrationEligibility(state);
  if (!eligibility.eligible) return false;
  const horse = state?.horse || {};
  const route = stateRoute();
  const seed = String(state.seed || state.breeding?.seed || state.horse?.name || 'home-bred');
  const idBase = `home-${seed}-${horse.name || 'horse'}`;
  const id = `home-${hashString(idBase)}-${horse.sex === '牝' ? 'd' : 's'}`;
  const stock = {
    id,
    name: horse.name || '登録繁殖馬',
    nameEn: horse.name || 'HOME-BRED',
    sex: horse.sex,
    surface: route.id,
    style: horse.style || '差し',
    coat: Number.isFinite(Number(horse.coat)) ? Number(horse.coat) : 0,
    born: state.startMonthIndex || 0,
    stats: { ...(state.stats || {}) },
    line: horse.line || '自家育成系',
    pedigree: horse.pedigree || null,
    pedigreeTree: normalizePedigreeTree(horse.pedigreeTree, horse),
    syndicateEligible: eligibility.syndicateEligible,
    custom: true,
  };
  const p = ensurePersistent();
  if (horse.sex === '牝') {
    p.customDams = Array.isArray(p.customDams) ? p.customDams : [];
    if (p.customDams.some((item) => item.id === id)) return false;
    p.customDams.push(stock);
  } else {
    p.customSires = Array.isArray(p.customSires) ? p.customSires : [];
    if (p.customSires.some((item) => item.id === id)) return false;
    p.customSires.push(stock);
  }
  savePersistent();
  return true;
}

function retireModalHTML() {
  const p = statePeriod();
  const route = stateRoute();
  const eligibility = breedingRegistrationEligibility(state);
  const horse = state?.horse || {};
  const ped = horse.pedigree || {};
  return `
    <p class="eyebrow">RETIRE HORSE</p>
    <h3 class="modal-title">愛馬を引退させますか？</h3>
    <div class="modal-body">
      <p>「${esc(horse.name || '')}」は現在<b>${p.age}歳${p.month}月</b>。${esc(route.finalName)}への挑戦を残して、ここで現役生活に別れを告げます。</p>
      <p>引退後はここまでの戦績を振り返り、所持金と育成施設を次の周回へ引き継げます。</p>
      <p class="reset-carry-note"><b>ここまでの成績：</b>${state.races.length}戦${winsCount()}勝 ／ 獲得賞金 ${esc(formatMoney(state.money))}</p>
      <div class="retire-pedigree">
        <div class="retire-pedigree-summary">
          <span><b>系統：</b>${esc(pedigreeLineLabel(horse))}</span>
          <span><b>簡易血統表</b> 父：${esc(ped.sire || '不明')} ／ 母父：${esc(ped.damSire || '不明')} ／ 母：${esc(ped.dam || '不明')}</span>
          <span>${esc(horse.sex || '性別不明')} ／ ${esc(route.id)}</span>
        </div>
        ${pedigreeTableHTML(normalizePedigreeTree(horse.pedigreeTree, horse))}
      </div>
      ${eligibility.eligible ? `
        <label class="breeding-register-choice">
          <input type="checkbox" name="register-breeding" checked>
          <span><b>繁殖登録する</b><small>${esc(eligibility.reason)}</small></span>
          ${eligibility.syndicateEligible ? '<em>GI勝利：クラブ登録候補</em>' : ''}
        </label>` : `
        <p class="breeding-register-unavailable"><b>繁殖登録：</b>登録できません。${esc(eligibility.reason)}</p>`}
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-outline" data-action="close-modal">まだ続ける</button>
      <button type="button" class="btn btn-gold" data-action="confirm-retire">引退してキャリアを振り返る ${ICON.arrow}</button>
    </div>`;
}

function renderStable() {
  if (!state) { ui.screen = 'title'; return renderTitle(); }
  if (state.finished) { ui.screen = 'ending'; return renderEnding(); }
  const route = stateRoute();
  const idx = stateMonthIndex(state);
  const period = periodFromIndex(idx);
  const races = currentRaceCandidates();
  const isRaceMonth = races.length > 0;
  const isLastMonth = idx >= MAX_MONTH_INDEX;
  const nextIdx = idx + 1;
  const finalNextMonth = nextIdx <= MAX_MONTH_INDEX
    && isFinalInvited()
    && getScheduledRaces(state, nextIdx).some((r) => r.id === route.finalId);
  const autoPreDebut = canPreDebutAutoTrain(state) ? preDebutPanelHTML() : '';
  const racePanel = isRaceMonth ? raceSelectPanelHTML() : raceLockedPanelHTML(period);
  const main = `${autoPreDebut}${autoTrainingPanelHTML(isLastMonth)}${racePanel}`;
  let preview = null;
  const used = Math.max(0, Math.min(2, Number(state.trainingsThisMonth) || 0));
  if (ui.trainingMode === 'manual' && used < 2) {
    preview = { trainingId: ui.manualTrainingId, intensityId: ui.manualIntensityId };
  } else {
    preview = computeAutoTraining(state, idx);
  }
  return `
  <div class="screen screen--paper">
    <div class="container stable-screen">
      ${calendarRailHTML()}
      <div class="stable-grid">
        <div class="stable-main">${finalNextMonth ? finalBannerHTML(route) : ''}${main}</div>
        <aside class="stable-side">
          ${horseCardHTML(preview)}
          ${growthPanelHTML()}
          ${nextRaceCardHTML()}
          <button type="button" class="btn btn-outline graded-wins-side-btn" data-action="open-graded-wins">🏆 重賞制覇一覧 <small>牧場通算</small></button>
          ${canRetire(state) ? `<button type="button" class="btn btn-outline retire-btn" data-action="open-retire">任意引退する <small>4歳1月以降</small></button>` : ''}
          <p class="goal-note">${esc(route.goalText)}<br>1ヶ月に最大2回の調教。休養・レースで月が進みます。進行状況は自動保存されます。</p>
          ${testShortcutPanelHTML()}<!-- TEST_SHORTCUT: temporary disposable test controls/status -->
        </aside>
      </div>
      ${mobileSkipBarHTML(period, isLastMonth, races.length)}
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Paddock
// ---------------------------------------------------------------------------
function paddockHorseSVG(horse) {
  const coatIndex = horse.coat ?? 0;
  const meta = COAT_META[coatIndex] || COAT_META[0];
  const base = meta.color;
  const light = shade(base, 0.16);
  const dark = shade(base, -0.22);
  const deeper = shade(base, -0.42);
  const pale = coatIndex === 3 || coatIndex === 5;
  const mane = pale ? shade(base, -0.24) : shade(base, -0.5);
  const maneLight = pale ? shade(base, -0.12) : shade(base, -0.36);
  const uid = `paddock-horse-${horse.num}`;
  return `<svg class="paddock-horse-svg" viewBox="0 0 440 280" role="img" aria-label="${esc(horse.name)}の右向き立ち姿">
    <defs>
      <linearGradient id="${uid}-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${light}"/>
        <stop offset=".46" stop-color="${base}"/>
        <stop offset="1" stop-color="${dark}"/>
      </linearGradient>
      <linearGradient id="${uid}-leg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${base}"/>
        <stop offset=".7" stop-color="${dark}"/>
        <stop offset="1" stop-color="${deeper}"/>
      </linearGradient>
      <linearGradient id="${uid}-mane" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${maneLight}"/>
        <stop offset="1" stop-color="${mane}"/>
      </linearGradient>
    </defs>
    <g transform="translate(-34 2)">
      <ellipse cx="258" cy="248" rx="124" ry="8" fill="rgba(7,28,18,.18)"/>
      <ellipse cx="224" cy="249" rx="88" ry="3.5" fill="rgba(7,28,18,.22)" opacity=".55"/>
      <path d="M140 103 C125 108 115 124 111 148 C107 174 105 202 109 228 C114 224 118 208 120 188 C122 164 126 138 144 118 Z" fill="url(#${uid}-mane)"/>
      <path d="M133 116 C122 134 117 162 116 193" fill="none" stroke="${maneLight}" stroke-width="1.1" opacity=".4"/>

      <path d="M140 146 C152 145 162 154 159 167 C156 177 146 183 138 190 C139 201 143 213 142 224 L142 239 L154 243 L154 232 C153 222 150 212 151 203 C160 194 169 181 166 164 C163 151 150 143 140 146 Z" fill="${deeper}" opacity=".94"/>
      <path d="M280 151 C289 151 296 158 295 169 C294 180 289 190 287 200 C286 211 289 222 288 232 L288 239 L299 243 L299 232 C298 222 296 211 297 200 C301 187 305 174 301 162 C297 153 288 149 280 151 Z" fill="${deeper}" opacity=".9"/>

      <path d="M270 104 C276 84 294 64 319 49 C333 41 348 37 358 42 C367 48 367 65 360 83 C350 105 331 130 311 154 C300 163 286 164 276 155 C266 140 264 120 270 104 Z" fill="url(#${uid}-body)"/>
      <path d="M357 84 C349 106 331 130 311 153 C301 162 288 163 279 156 C290 157 303 150 315 135 C330 117 346 95 354 78 Z" fill="${deeper}" opacity=".18"/>
      <path d="M292 97 C272 87 242 84 210 86 C176 88 148 93 135 108 C123 121 124 137 136 148 C149 160 172 165 206 164 C242 163 282 158 301 144 C315 132 312 110 299 101 C296 99 294 98 292 97 Z" fill="url(#${uid}-body)"/>
      <path d="M300 104 C314 117 317 135 305 147 C294 158 273 163 250 165 C278 159 299 151 305 138 C310 124 306 112 296 103 Z" fill="${deeper}" opacity=".16"/>
      <path d="M138 145 C154 158 183 164 216 163 C250 161 282 156 300 143 C286 160 254 168 216 169 C180 170 149 162 138 145 Z" fill="${deeper}" opacity=".18"/>

      <path d="M352 38 C334 43 312 55 295 70 C279 84 269 99 264 116 C273 107 282 95 294 83 C311 66 333 50 356 43 Z" fill="url(#${uid}-mane)"/>
      <path d="M350 44 C354 51 356 59 354 67 C348 60 344 52 343 45 Z" fill="${maneLight}"/>
      <path d="M346 48 C342 38 341 29 344 22 C351 28 357 37 359 47 Z" fill="${dark}"/>
      <path d="M356 47 C356 34 360 25 365 20 C370 30 371 41 367 52 Z" fill="${base}"/>
      <path d="M349 47 C361 42 375 46 389 58 C402 69 415 81 421 92 C424 99 419 106 410 107 C399 108 386 103 374 96 C362 89 353 80 349 70 C344 61 344 52 349 47 Z" fill="url(#${uid}-body)"/>
      <path d="M357 70 C367 76 379 84 392 94 C381 98 369 94 360 86 C354 80 353 74 357 70 Z" fill="${dark}" opacity=".22"/>
      <ellipse cx="367" cy="63" rx="2" ry="2.3" fill="#241c17"/>
      <circle cx="367.7" cy="62.2" r=".65" fill="rgba(255,255,255,.55)"/>
      <ellipse cx="409" cy="96" rx="1.6" ry="1" fill="${deeper}" opacity=".65"/>
      <path d="M403 103 C408 104 412 103 415 101" fill="none" stroke="${deeper}" stroke-width="1" stroke-linecap="round" opacity=".65"/>
      <path d="M357 50 C365 60 375 73 384 84" fill="none" stroke="#4a392c" stroke-width="1.7" stroke-linecap="round" opacity=".82"/>
      <path d="M350 76 C362 84 375 91 391 97" fill="none" stroke="#4a392c" stroke-width="1.4" stroke-linecap="round" opacity=".72"/>
      <path d="M397 77 C405 82 410 90 408 102" fill="none" stroke="#4a392c" stroke-width="1.7" stroke-linecap="round" opacity=".82"/>
      <circle cx="386" cy="86" r="1.9" fill="#c9a84e" stroke="#7a642d" stroke-width=".7"/>

      <path d="M164 148 C177 149 188 160 184 173 C181 182 168 186 159 193 C160 203 164 213 163 224 L163 240 L178 244 L178 232 C177 222 173 212 173 204 C183 195 195 181 193 164 C190 152 175 145 164 148 Z" fill="url(#${uid}-leg)"/>
      <path d="M297 148 C309 146 322 153 322 165 C322 176 315 188 313 199 C312 211 314 223 313 233 L313 240 L327 244 L327 232 C326 222 323 211 325 199 C331 186 337 173 332 160 C327 150 312 145 297 148 Z" fill="url(#${uid}-leg)"/>
      <path d="M141 237 L154 241 L153 246 L138 243 Z" fill="${deeper}"/>
      <path d="M287 238 L299 241 L299 246 L286 243 Z" fill="${deeper}"/>
      <path d="M163 238 L177 241 L177 246 L161 243 Z" fill="${deeper}"/>
      <path d="M312 238 L327 241 L328 246 L310 243 Z" fill="${deeper}"/>

      <path d="M203 103 C216 98 239 97 254 102 L254 144 C239 151 214 151 198 146 Z" fill="#f5f1e4" stroke="#cfc5ab" stroke-width="1.2"/>
      <path d="M203 103 C216 98 239 97 254 102 L254 108 C238 103 216 104 201 109 Z" fill="rgba(255,255,255,.45)"/>
      <text x="227" y="136" text-anchor="middle" font-size="32" font-family="Georgia, serif" font-weight="800" fill="#1c3b2e">${horse.num}</text>
    </g>
  </svg>`;
}

const PADDOCK_STATE_META = {
  great: { key: 'great', tone: 'great', icon: '▲', arrow: '↑', short: '絶好調', label: '気配抜群' },
  good: { key: 'good', tone: 'good', icon: '↗', arrow: '↗', short: '好調', label: '落ち着き十分' },
  normal: { key: 'normal', tone: 'normal', icon: '→', arrow: '→', short: '普通', label: '平行線' },
  low: { key: 'low', tone: 'low', icon: '↘', arrow: '↘', short: 'やや不調', label: 'やや発汗・気負い気味' },
  bad: { key: 'bad', tone: 'bad', icon: '↘', arrow: '↘', short: '不調', label: '気合不足・やや重い' },
};

const PADDOCK_COMMENTS = {
  great: '馬体に張りがあり、踏み込みも力強い。絶好の仕上がり。',
  good: '落ち着き十分で歩様もスムーズ。好調をキープしている。',
  normal: '気配は平行線。目立つ上積みはないが、安定した歩様を見せる。',
  low: 'やや発汗が見られ、少し気負い気味。落ち着かせて臨みたい。',
  bad: '気合が乗らず、歩様にも重さ。厳しい仕上がりか。',
};

function paddockStateProfile(energy, condition) {
  const e = clamp(energy, 0, 100);
  const c = clamp(condition, 0, 100);
  const form = e * 0.45 + c * 0.55;
  let key = 'bad';
  if (form >= 82) key = 'great';
  else if (form >= 68) key = 'good';
  else if (form >= 52) key = 'normal';
  else if (form >= 36) key = 'low';
  return { ...PADDOCK_STATE_META[key], energy: e, condition: c, form };
}

function paddockStateForHorse(horse, race) {
  if (horse.isPlayer) return paddockStateProfile(state.energy, state.condition);
  const recent = Array.isArray(horse.form) && horse.form.length ? horse.form : [3, 3, 3];
  const avgPos = recent.reduce((sum, v) => sum + (Number(v) || 3), 0) / recent.length;
  const statValues = Object.values(horse.stats || {}).filter((v) => Number.isFinite(v));
  const ability = statValues.length ? statValues.reduce((a, b) => a + b, 0) / statValues.length : 60;
  const seed = hashString(`${race.id}|${horse.num}|${horse.name}|paddock-state`);
  const jitterCondition = ((seed % 25) - 12) * 0.9;
  const jitterEnergy = (((seed >>> 8) % 25) - 12) * 0.8;
  const base = 72 - (avgPos - 2) * 11 + (ability - 64) * 0.35;
  const condition = clamp(Math.round(base + jitterCondition), 24, 96);
  const energy = clamp(Math.round(base + 2 + jitterEnergy), 28, 97);
  return paddockStateProfile(energy, condition);
}

function paddockWeightForHorse(horse, race, isPlayer, stateInfo = null) {
  const baseWeight = isPlayer
    ? (typeof state.horse.weight === 'number' ? state.horse.weight : (typeof state.horse.weightKg === 'number' ? state.horse.weightKg : 480))
    : (480 + ((horse.num || 1) * 3) % 24);
  const profile = stateInfo || paddockStateForHorse(horse, race);
  const seed = hashString(`${race.id}|${horse.num}|${horse.name}|paddock-weight|${isPlayer ? state.seed : ''}`);
  const dailyShift = (seed % 7) - 3;
  const fitnessShift = Math.round((profile.condition - 65) / 15 + (profile.energy - 65) / 25);
  const weight = clamp(baseWeight + dailyShift + fitnessShift, 430, 550);
  const isDebut = race.gradeKey === 'maiden' || (isPlayer && state.races.length === 0);
  if (isDebut) return { weight, delta: null, deltaText: '初出走', isDebut: true };
  const delta = ((seed >>> 8) % 13) - 6;
  const deltaText = delta > 0 ? `+${delta}kg` : delta < 0 ? `${delta}kg` : '±0kg';
  return { weight, delta, deltaText, isDebut: false };
}

function paddockCommentFor(stateInfo, weightInfo) {
  const base = PADDOCK_COMMENTS[stateInfo.key] || PADDOCK_COMMENTS.normal;
  let weightNote = '';
  if (weightInfo.isDebut) {
    weightNote = `初出走で馬体重${weightInfo.weight}kg。`;
  } else if (weightInfo.delta > 0) {
    const note = stateInfo.key === 'great' || stateInfo.key === 'good'
      ? '成長分もうかがえる。'
      : stateInfo.key === 'normal' ? 'まずまずの範囲。' : 'やや増え気味で気合が入りやすい。';
    weightNote = `馬体重は前走比+${weightInfo.delta}kgで、${note}`;
  } else if (weightInfo.delta < 0) {
    const note = stateInfo.key === 'low' || stateInfo.key === 'bad' ? '細さが少し気になる。' : 'キビキビとした動き。';
    weightNote = `馬体重は前走比${weightInfo.delta}kgで、${note}`;
  } else {
    weightNote = '馬体重は前走比±0kgで変わりない。';
  }
  return `${base}${weightNote}`;
}

function currentRaceCandidates() {
  const available = getAvailableRaces(state, stateMonthIndex(state));
  const event = state?.muchaBuri;
  if (event?.status !== 'accepted' || !event.firstLeg) return available;
  const period = statePeriod();
  let eventRace = null;
  if (event.route === '芝' && event.firstLeg.raceId === 'arc' && period.month === 11) {
    eventRace = getRaceById('bc-classic');
  } else if (event.route === 'ダート' && event.firstLeg.raceId === 'dubai' && period.month === 6) {
    eventRace = getRaceById('takarazuka-kinen');
  }
  if (eventRace && period.age >= 4 && period.age <= 7 && !available.some((race) => race.id === eventRace.id)) {
    return [...available, eventRace];
  }
  return available;
}

function raceIsScheduledNow(race) {
  if (!race || !state) return false;
  if (isEventOnlyRace(race)) {
    const period = statePeriod();
    return state.eventRaceAcceptedId === race.id
      && state.muchaBuri?.status === 'accepted'
      && state.muchaBuri?.firstLeg?.raceId === 'arc'
      && period.month === race.month
      && period.age >= race.minAge
      && period.age <= race.maxAge;
  }
  return currentRaceCandidates().some((candidate) => candidate.id === race.id);
}


function paddockJockeyPanelHTML(race) {
  const manualRace = isFinalRace(race);
  const disclosureRaceKey = `${stateMonthIndex(state)}:${race?.id || ''}`;
  if (ui.trainerJockeyDisclosure?.raceKey !== disclosureRaceKey) {
    ui.trainerJockeyDisclosure = { raceKey: disclosureRaceKey, open: false };
  }
  const trainerJockeyDisclosureOpen = manualRace && ui.trainerJockeyDisclosure.open;
  const setup = getHorseJockeySetup(state.horse);
  const gearState = getHorseGearState(state.horse);
  const jockey = setup.jockey;
  const trainer = getHorseTrainer(state.horse);
  const fit = evaluateJockeyFit(jockey, {
    style: setup.effectiveStyle,
    tempoId: setup.tempoId,
    distance: race?.distance,
    surface: raceSurface(race),
    going: race?.going,
  });
  const allowanceActive = jockey.allowanceKg > 0 && weightAllowanceApplies(race);
  const allowanceOff = jockey.allowanceKg > 0 && !allowanceActive;
  const styleButtons = STYLE_CHOICES.map((choice) => {
    const active = setup.raceStyle === choice.id;
    const label = choice.id === 'auto' ? 'おまかせ' : choice.label;
    const title = choice.id === 'auto' ? `おまかせ（${setup.naturalStyle}）` : choice.desc;
    return `<button type="button" class="js-pill${active ? ' is-active' : ''}" data-action="set-race-style" data-id="${esc(choice.id)}" aria-pressed="${active}" title="${esc(title)}">${esc(label)}</button>`;
  }).join('');
  const tempoButtons = TEMPO_INSTRUCTIONS.map((tempo) => {
    const active = setup.tempoId === tempo.id;
    return `<button type="button" class="js-pill${active ? ' is-active' : ''}" data-action="set-tempo-instruction" data-id="${esc(tempo.id)}" aria-pressed="${active}" title="${esc(tempo.desc)}">${esc(tempo.short)}</button>`;
  }).join('');
  const gearButtons = GEAR_CHOICES.map((gear) => {
    const active = gearState.gearId === gear.id;
    return `<button type="button" class="js-pill${active ? ' is-active' : ''}" data-action="set-gear" data-id="${esc(gear.id)}" aria-pressed="${active}" title="${esc(gear.desc)}">${esc(gear.label)}</button>`;
  }).join('');
  const gearSummary = `${gearState.gear.name}${gearState.isFirstBlinkers ? '・初' : ''}`;
  const gearNote = gearEffectSummary(gearState.gearId, gearState.isFirstBlinkers, race);
  const styleSummary = setup.raceStyle === 'auto' ? `おまかせ（${setup.naturalStyle}）` : setup.effectiveStyle;
  const fitBadge = fit.matched ? '<span class="js-fit is-match">相性○</span>' : '<span class="js-fit">相性—</span>';
  const allowBadge = jockey.allowanceKg > 0
    ? (allowanceActive
      ? `<span class="js-allow">減量 ${jockey.allowanceKg}kg 有効</span>`
      : allowanceOff ? `<span class="js-allow is-off">減量 ${jockey.allowanceKg}kg 対象外</span>` : '')
    : '';
  const trainerJockeyControls = manualRace
    ? `<p class="js-manual-note">現在の調教師・騎手補正と作戦（脚質・仕掛け・馬具）は基礎走行に反映されます。仕掛け操作はあなたの入力で行われます。</p>
      <details class="js-trainer-jockey-disclosure" data-race-key="${esc(disclosureRaceKey)}"${trainerJockeyDisclosureOpen ? ' open' : ''}>
        <summary>調教師・騎手を確認・変更</summary>
        <div class="js-trainer-jockey-body">
          ${trainerChoiceHTML(trainer.id, 'select-trainer', '担当調教師')}
          <button type="button" class="js-jockey" data-action="open-jockey-picker" aria-label="騎手を選ぶ">
            <span class="js-rank is-${esc(jockey.rank)}">${esc(jockey.rank)}</span>
            <span class="js-jockey-main">
              <strong>${esc(jockey.name)}<small>${esc(jockey.tag)}</small></strong>
              <small class="js-fit-text">${fitBadge} ${esc(jockey.fitText)}</small>
            </span>
          </button>
        </div>
      </details>`
    : `${trainerChoiceHTML(trainer.id, 'select-trainer', '担当調教師')}
      <button type="button" class="js-jockey" data-action="open-jockey-picker" aria-label="騎手を選ぶ">
        <span class="js-rank is-${esc(jockey.rank)}">${esc(jockey.rank)}</span>
        <span class="js-jockey-main">
          <strong>${esc(jockey.name)}<small>${esc(jockey.tag)}</small></strong>
          <small class="js-fit-text">${fitBadge} ${esc(jockey.fitText)}</small>
        </span>
      </button>`;
  return `
  <div class="paddock-card jockey-setup" aria-label="${manualRace ? '愛馬の作戦・レース補正' : '愛馬の騎手とレース指示'}">
    <div class="js-head">
      <span class="paddock-kicker">${manualRace ? '作戦・レース補正' : '愛馬の調教師・騎手・作戦'}</span>
      ${manualRace ? '' : '<button type="button" class="js-open" data-action="open-jockey-picker">騎手を変更</button>'}
    </div>
    ${trainerJockeyControls}
    <div class="js-axis">
      <span class="js-axis-label">脚質<small>${esc(styleSummary)}</small></span>
      <div class="js-pills" role="group" aria-label="脚質">${styleButtons}</div>
    </div>
    <details class="js-tempo-disclosure">
      <summary class="js-axis">
        <span class="js-axis-label">仕掛け<small>${esc(setup.tempo.label)}</small></span>
        <span class="js-pills" role="group" aria-label="仕掛け">${tempoButtons}</span>
      </summary>
      <p class="js-note js-tempo-desc">${esc(setup.tempo.desc)}${allowBadge ? ` ${allowBadge}` : ''}</p>
    </details>
    <div class="js-axis js-axis--gear">
      <span class="js-axis-label">馬具<small>${esc(gearSummary)}</small></span>
      <div class="js-pills" role="group" aria-label="馬具">${gearButtons}</div>
    </div>
    <p class="js-note js-gear-note${gearState.isFirstBlinkers ? ' is-first' : ''}">${esc(gearNote)}</p>
  </div>`;
}

function jockeyPickerModalHTML() {
  if (!state) return '';
  const setup = getHorseJockeySetup(state.horse);
  const candidates = currentRaceCandidates();
  const race = getRaceById(ui.selectedRaceId) || candidates[0] || null;
  const cards = JOCKEYS.map((jockey) => {
    const fit = race
      ? evaluateJockeyFit(jockey, {
        style: setup.effectiveStyle,
        tempoId: setup.tempoId,
        distance: race.distance,
        surface: raceSurface(race),
        going: race.going,
      })
      : { matched: false };
    const selected = jockey.id === setup.jockeyId;
    const allowActive = jockey.allowanceKg > 0 && weightAllowanceApplies(race);
    const allowBadge = jockey.allowanceKg > 0
      ? `<span class="jo-badge is-allow${allowActive ? '' : ' is-off'}">減量 ${jockey.allowanceKg}kg${allowActive ? '' : '（対象外）'}</span>`
      : '';
    const fitBadge = fit.matched ? '<span class="jo-badge is-match">相性○</span>' : '';
    return `<button type="button" class="jockey-option rank-${esc(jockey.rank)}${selected ? ' is-selected' : ''}" data-action="select-jockey" data-id="${esc(jockey.id)}" aria-pressed="${selected}">
      <span class="jo-rank is-${esc(jockey.rank)}">${esc(jockey.rank)}</span>
      <span class="jo-body">
        <span class="jo-name">${esc(jockey.name)}<small>${esc(jockey.tag)}</small></span>
        <span class="jo-fit">相性：${esc(jockey.fitText)}</span>
        <span class="jo-short">${esc(jockey.short)}</span>
      </span>
      <span class="jo-badges">${fitBadge}${allowBadge}${selected ? '<span class="jo-badge is-current">選択中</span>' : ''}</span>
    </button>`;
  }).join('');
  return `
    <h3 class="modal-title">騎手を選ぶ</h3>
    <div class="modal-body jockey-modal-body">
      <p class="jp-lead">架空騎手12人から誰でもいつでも自由に選べます（先約・拒否・契約・依頼料なし）。騎手・脚質・仕掛けは馬ごとに保存されます。</p>
      <div class="jockey-grid">${cards}</div>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-dark" data-action="close-modal">とじる</button>
    </div>`;
}

function trainerPickerModalHTML() {
  if (!state) return '';
  const current = getHorseTrainer(state.horse);
  const cards = TRAINERS.map((trainer) => {
    const selected = trainer.id === current.id;
    return `<button type="button" class="jockey-option trainer-option${selected ? ' is-selected' : ''}" data-action="select-trainer" data-id="${esc(trainer.id)}" aria-pressed="${selected}">
      <span class="jo-rank trainer-mark">調</span>
      <span class="jo-body">
        <span class="jo-name">${esc(trainer.name)}<small>${esc(trainer.field)}・${esc(trainer.tag)}</small></span>
        <span class="jo-fit">${esc(trainer.effectText)}</span>
        <span class="jo-short">${esc(trainer.short)}</span>
      </span>
      <span class="jo-badges">${selected ? '<span class="jo-badge is-current">担当中</span>' : ''}</span>
    </button>`;
  }).join('');
  return `
    <h3 class="modal-title">調教師を選ぶ</h3>
    <div class="modal-body jockey-modal-body">
      <p class="jp-lead">架空調教師8人から誰でもいつでも自由に選べます（契約・依頼料なし）。調教・休養・ゲート練習・実戦補正・道悪やG1での強みが馬ごとに保存され、担当調教師の得意分野が育成とレースに反映されます。</p>
      <div class="jockey-grid">${cards}</div>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-dark" data-action="close-modal">とじる</button>
    </div>`;
}

function renderRaceDay() {
  const route = stateRoute();
  const candidates = currentRaceCandidates();
  const race = getRaceById(ui.selectedRaceId) || candidates[0] || null;
  if (!race || !raceIsScheduledNow(race)) {
    ui.screen = 'stable';
    return renderStable();
  }
  const field = buildField(race);
  const odds = getOdds(race, field);
  const ctx = buildRaceContext(race, field);
  const pace = paceForecast(ctx);
  const playerIdx = field.findIndex((h) => h.isPlayer);
  const firstPrize = getRaceFirstPrize(race);

  if (!field.some((h) => h.num === ui.paddockHorseNum)) ui.paddockHorseNum = playerIdx >= 0 ? field[playerIdx].num : 8;
  const activeIdx = field.findIndex((h) => h.num === ui.paddockHorseNum);
  const activeFieldIdx = activeIdx >= 0 ? activeIdx : playerIdx;
  const active = field[activeFieldIdx];
  const activePop = odds.popByIndex[activeFieldIdx];
  const isActivePlayer = !!active?.isPlayer;
  const paddockStates = field.map((h) => paddockStateForHorse(h, race));
  const paddockWeights = field.map((h, i) => paddockWeightForHorse(h, race, !!h.isPlayer, paddockStates[i]));
  const activeState = paddockStates[activeFieldIdx];
  const activeWeightInfo = paddockWeights[activeFieldIdx];
  const activeComment = paddockCommentFor(activeState, activeWeightInfo);
  const recentText = isActivePlayer
    ? (state.races.length ? `近走 ${state.races.slice(-3).reverse().map((r) => r.pos).join('-')}` : '初出走')
    : `近走 ${active?.form?.join('-') || 'データなし'}`;

  const runnerButtons = field.map((h, i) => {
    const isPlayer = !!h.isPlayer;
    const selected = h.num === ui.paddockHorseNum;
    const pop = odds.popByIndex[i];
    const stateInfo = paddockStates[i];
    return `<button type="button" class="paddock-runner${selected ? ' is-selected' : ''}${isPlayer ? ' is-my-horse' : ''}" data-action="paddock-select-horse" data-num="${h.num}" aria-label="${esc(h.name)}（${esc(stateInfo.short)}：${esc(stateInfo.label)}）を表示">
      <span class="pr-num">${h.num}</span>
      <span class="pr-silk">${silkSVG(h.silks)}</span>
      <span class="pr-name">${gearBadgeHTML(h.gearId, h.gearFirstBlinker)}${esc(h.name)}${h.invitedJockey ? `<small>招待騎手：${esc(h.invitedJockey.name)}</small>` : (isPlayer ? '<small>MY HORSE</small>' : '')}</span>
      <span class="pr-state is-${stateInfo.tone}" title="${esc(stateInfo.short)}：${esc(stateInfo.label)}">${stateInfo.arrow}</span>
      <span class="pr-pop">${pop}人気</span>
    </button>`;
  }).join('');

  const isFinal = race.id === route.finalId;
  const isQualifier = race.id === route.qualifierId;
  const raceApt = raceAptitudeInfo(race);
  const raceWeather = weatherInfoFor(race);
  const note = isQualifier
    ? `<div class="rh-note">${ICON.trophy}<span>優勝すれば、${esc(route.finalName)}（${route.finalMinAge}〜${route.finalMaxAge}歳 ${route.finalMonth}月・GI）への招待状が届きます。</span></div>`
    : isFinal
      ? `<div class="rh-note">${ICON.invite}<span>本馬場入場後は発走画面へ進みます。SPACE ／ PUSHで手綱を取ります。</span></div>`
      : isJockeyInvitationalRace(race)
        ? `<div class="rh-note">${ICON.invite}<span>ワールドスター騎手招待。各国の招待騎手が各馬を導くOP特別です。</span></div>`
        : isSummerSprintRace(race)
          ? `<div class="rh-note">${ICON.trophy}<span>${esc(SUMMER_SPRINT_SERIES.label)}対象。勝利とポイントでサマースプリント王者を目指します。</span></div>`
          : '';

  return `
  <div class="screen screen--paddock">
    <div class="paddock-shell">
      <header class="paddock-topbar">
        <button type="button" class="back-link paddock-back" data-action="back-stable">← 出走レースへ</button>
        <div class="paddock-race-title">
          <span>${esc(race.no)} / ${esc(GRADE_LABEL[race.gradeKey] || race.grade)}</span>
          <strong>${esc(race.name)}</strong>
          <small class="paddock-venue-hint"><b>${esc(race.venue || raceVenueShort(race))}</b> ／ ${esc(venueFeatureHint(race))}</small>
        </div>
        <div class="paddock-race-meta">${raceSurface(race)} ${race.distance}m　${weatherBadgeHTML(race)}　発走 ${esc(race.postTime)}　距離適性 ${esc(raceApt.cat.label)} <b>${esc(raceApt.grade)}</b></div>
      </header>

      <main class="paddock-main">
        <section class="paddock-stage weather-${raceWeather.effect}" aria-label="パドック馬場（天気：${esc(raceWeather.weather)}、馬場状態：${esc(raceWeather.trackCondition)}）">
          <div class="paddock-sky"></div>
          <div class="paddock-grandstand"></div>
          <div class="paddock-field">
            <div class="paddock-rail rail-near"></div>
            <div class="paddock-rail rail-far"></div>
            ${paddockHorseSVG(active)}
          </div>
          ${weatherFXHTML(race)}
          <div class="paddock-nameplate">
            ${isActivePlayer ? '<span class="my-horse-tag">MY HORSE</span>' : ''}
            ${active.invitedJockey ? '<span class="invited-jockey-chip">招待騎手</span>' : ''}
            <span class="pn-num">${active.num}</span>
            <strong>${gearBadgeHTML(active.gearId, active.gearFirstBlinker)}${esc(active.name)}</strong>
            <span>${esc(active.style)} / ${esc(active.profile)}</span>
          </div>
          <span class="paddock-silk-badge" title="騎手服色">${silkSVG(active.silks)}</span>
        </section>

        <aside class="paddock-info" aria-label="選択馬の状態">
          <div class="paddock-card horse-card">
            <div class="paddock-card-head">
              <div>
                <span class="paddock-kicker">選択馬</span>
                <h2>${esc(active.name)}</h2>
              </div>
              <div class="paddock-pop"><strong>${odds.winOdds[activeIdx >= 0 ? activeIdx : playerIdx].toFixed(1)}</strong><span>${activePop}番人気</span></div>
            </div>
            <div class="paddock-badges">
              ${styleTag(active.style)}
              ${gearBadgeHTML(active.gearId, active.gearFirstBlinker)}
              ${isActivePlayer ? '<span class="my-horse-tag">MY HORSE</span>' : ''}
              <span class="paddock-state is-${activeState.tone}" title="${esc(activeState.short)}"><b>${activeState.icon}</b>${esc(activeState.label)}</span>
            </div>
            <dl class="paddock-specs">
              <div><dt>馬番</dt><dd>${active.num}番</dd></div>
              <div><dt>脚質</dt><dd>${esc(active.style)}</dd></div>
              <div><dt>馬具</dt><dd>${esc(getGear(active.gearId).name)}${active.gearFirstBlinker ? '（初）' : ''}</dd></div>
              <div><dt>騎手</dt><dd>${esc(active.jockey)}${active.invitedJockey ? '<span class="invited-jockey-chip" title="ワールドスター騎手招待">招待</span>' : ''}</dd></div>
              <div><dt>馬体重</dt><dd>${activeWeightInfo.weight}kg</dd></div>
              <div><dt>前走比</dt><dd class="paddock-weight-delta is-${activeWeightInfo.isDebut ? 'debut' : activeWeightInfo.delta > 0 ? 'up' : activeWeightInfo.delta < 0 ? 'down' : 'flat'}">${esc(activeWeightInfo.deltaText)}</dd></div>
            </dl>
            <div class="paddock-vitals">
              <div class="vital"><div class="vital-head"><span>調子</span><b>${Math.round(activeState.form)}<small>/100</small></b></div><div class="vital-bar"><i class="vital-fill condition" style="width:${clamp(activeState.form, 0, 100)}%"></i></div></div>
              <div class="vital"><div class="vital-head"><span>気合</span><b>${Math.round(activeState.condition)}<small>/100</small></b></div><div class="vital-bar"><i class="vital-fill condition" style="width:${clamp(activeState.condition, 0, 100)}%"></i></div></div>
              <div class="vital"><div class="vital-head"><span>体力</span><b>${Math.round(activeState.energy)}<small>/100</small></b></div><div class="vital-bar"><i class="vital-fill energy" style="width:${clamp(activeState.energy, 0, 100)}%"></i></div></div>
            </div>
            <div class="paddock-comment"><span>パドック寸評</span><p>${esc(activeComment)}</p></div>
            <div class="paddock-comment paddock-track-comment"><span>馬場ヒント</span><p>${esc(trackPreRaceHint(race))}</p></div>
            <p class="paddock-last-run">${esc(recentText)}　／　馬体重 ${activeWeightInfo.weight}kg（前走比 ${esc(activeWeightInfo.deltaText)}）</p>
          </div>

          ${paddockJockeyPanelHTML(race)}

          <div class="paddock-runner-list" aria-label="出走馬一覧">${runnerButtons}</div>

          <button type="button" class="btn btn-gold btn-lg paddock-enter" data-action="enter-track">本馬場入場 / レース開始 ${ICON.arrow}</button>
        </aside>
      </main>
      ${note}
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Race view (canvas race + interactive overseas finals)
// ---------------------------------------------------------------------------
const RACE_TAU_PER_SEC = 1 / 34;

function arcConsoleHTML(race) {
  return `
  <div class="arc-console" id="arc-console" data-zone="wait">
    <div class="arc-meter-wrap">
      <div class="arc-meter-head">
        <span>スタミナ</span>
        <b id="arc-stamina-text">100 / 100</b>
        <span class="arc-remaining" id="arc-remaining">残り ${race ? race.distance : 2400}m</span>
      </div>
      <div class="arc-meter"><i id="arc-stamina-fill" style="width:100%"></i></div>
      <div class="arc-progress"><i id="arc-progress-fill" style="width:0%"></i></div>
      <div class="arc-zones" aria-hidden="true">
        <span style="left:45%">仕掛け準備</span>
        <span style="left:58%">勝負所</span>
        <span style="left:85%">ラスト</span>
      </div>
    </div>
    <div class="arc-zone">
      <span class="arc-zone-label" id="arc-zone-label">我慢の時</span>
      <span class="arc-zone-hint" id="arc-zone-hint">まだ仕掛けない。脚を溜めます。</span>
      <span class="arc-warn" id="arc-warn"></span>
    </div>
    <button type="button" class="arc-push" id="arc-push" data-action="arc-push" aria-label="PUSH 長押しで仕掛ける">
      <span class="arc-push-main">PUSH</span>
      <span class="arc-push-sub">SPACE ／ 長押し</span>
    </button>
  </div>`;
}

function renderRaceView() {
  const run = ui.raceRun;
  if (!run) {
    ui.screen = 'stable';
    return renderStable();
  }
  const race = run.race;
  const raceWeather = weatherInfoFor(race);
  const interactive = isFinalRace(race);
  const controls = interactive
    ? `<span class="rv-ctrl is-active">SPACE ／ PUSH</span>`
    : `<button type="button" class="rv-ctrl" data-action="race-speed" data-speed="1">1×</button>
       <button type="button" class="rv-ctrl is-active" data-action="race-speed" data-speed="2">2×</button>
       <button type="button" class="rv-ctrl" data-action="race-speed" data-speed="4">4×</button>
       <button type="button" class="rv-ctrl rv-skip" data-action="race-skip">スキップ</button>`;
  return `
  <div class="screen screen--race">
    <div class="race-view">
      <div class="rv-top">
        <div class="rv-title">
          ${gradeBadge(race)}
          <h2>${esc(race.name)}</h2>
          ${raceRowSeriesBadgesHTML(race)}
          ${weatherBadgeHTML(race)}
          <span class="rv-meta">${esc(periodLabel(stateMonthIndex(state)))} ／ ${esc(raceVenueShort(race))} ／ ${raceSurface(race)} ${race.distance}m ／ ${esc(race.course)}</span>
        </div>
        <div class="rv-place" id="rv-place"><b>8</b>番手</div>
      </div>
      <div class="rv-stage weather-${raceWeather.effect}" id="rv-stage">
        <canvas id="race-canvas"></canvas>
        ${weatherFXHTML(race)}
        <div class="rv-board" id="rv-board"></div>
        <div class="rv-controls" id="rv-controls">${controls}</div>
        <div class="rv-countdown" id="rv-countdown"><span>3</span></div>
        <div class="rv-photo" id="rv-photo">PHOTO FINISH</div>
        ${interactive ? '<div class="rv-spurt" id="rv-spurt" aria-hidden="true">SPURT!</div>' : ''}
        <div class="rv-call">
          <span class="rv-call-tag">実況</span>
          <span class="rv-call-text" id="rv-call-text">ゲート入り完了。発走を待っています。</span>
        </div>
      </div>
      ${interactive ? arcConsoleHTML(race) : ''}
      <p class="rv-hint">${interactive ? 'SPACEキー、またはPUSHボタンを長押しして仕掛けます。残り600〜900m（進捗60〜70%付近）が勝負所。' : 'レースは自動で進行します。右上の速度切替／スキップで観戦できます。'}</p>
    </div>
  </div>`;
}

function prepareRace() {
  if (!state || state.finished) return false;
  const candidates = currentRaceCandidates();
  const race = getRaceById(ui.selectedRaceId) || candidates[0] || null;
  if (!race || !raceIsScheduledNow(race)) return false;
  const field = buildField(race);
  const ctx = buildRaceContext(race, field);
  const simSeed = hashString(`${state.seed}:${race.id}:${stateMonthIndex(state)}`);
  const sim = simulateRaceDetailed(ctx, simSeed);
  const odds = getOdds(race, field);
  const playerIdx = field.findIndex((h) => h.isPlayer);
  ui.raceRun = {
    race, field, ctx, sim, odds, playerIdx,
    phase: 'countdown',
    countdown: 3.0,
    lastCountNum: null,
    elapsed: 0,
    tau: 0,
    speed: 2,
    finishTimer: 0,
    finishDelay: 0,
    postAnchors: null,
    finalized: false,
    lastCallIdx: -1,
    lastCallKey: null,
    lastPos: null,
    lastBoardHTML: '',
    boardTimer: 0,
    live: isFinalRace(race) ? createArcLive(sim, playerIdx, state.stats) : null,
    fanfareTimer: 0,
    holdingKey: false,
    holdingPointer: false,
    hoofTimer: 0.24,
    wasBoosting: false,
    raf: 0,
    lastNow: 0,
    renderer: null,
    result: null,
  };
  return true;
}

function stopRaceLoop() {
  const run = ui.raceRun;
  if (run) {
    if (run.raf) cancelAnimationFrame(run.raf);
    run.raf = 0;
    run.holdingKey = false;
    run.holdingPointer = false;
  }
  ui.raceRun = null;
  sound.stopFanfare();
  sound.stopCrowd();
}

function startRaceView() {
  const run = ui.raceRun;
  if (!run) return;
  const canvas = document.getElementById('race-canvas');
  if (!canvas) return;
  run.renderer = createRaceRenderer(canvas, run.race, run.sim, run.playerIdx);
  run.lastNow = performance.now();
  run.phase = 'countdown';
  run.countdown = 3.0;
  run.lastCountNum = null;
  run.elapsed = 0;
  run.tau = 0;
  run.finishTimer = 0;
  run.finishDelay = 0;
  run.postAnchors = null;
  run.finalized = false;
  run.lastCallIdx = -1;
  run.lastCallKey = null;
  run.lastPos = null;
  run.lastBoardHTML = '';
  run.boardTimer = 0;
  run.result = null;
  run.holdingKey = false;
  run.holdingPointer = false;
  run.hoofTimer = 0.24;
  run.wasBoosting = false;
  const g1Race = isG1Race(run.race);
  let fanfareType = null;
  if (g1Race) {
    const gradeKey = String(run.race?.gradeKey || '').toLowerCase();
    const venueId = String(run.race?.venueId || '');
    if (gradeKey === 'arc' || gradeKey === 'dubai' || gradeKey === 'bc' ||
        venueId === 'parislongchamp' || venueId === 'meydan' || venueId === 'churchill') {
      fanfareType = 'overseas';
    } else if (venueId === 'kyoto' || venueId === 'hanshin' || venueId === 'chukyo') {
      fanfareType = 'kansai';
    } else {
      fanfareType = 'kanto';
    }
  }
  sound.startCrowd();
  sound.setCrowd(0.18);
  const fanfareDuration = sound.postFanfare(g1Race, fanfareType);
  run.fanfareTimer = g1Race ? fanfareDuration : 2.92;

  const countEl = document.getElementById('rv-countdown');
  if (countEl) {
    countEl.classList.remove('is-hidden', 'is-go');
    countEl.classList.add('is-fanfare');
    countEl.innerHTML = '<span><i>♪</i>FANFARE</span>';
  }

  const pushBtn = document.getElementById('arc-push');
  if (pushBtn) {
    const down = (e) => {
      e.preventDefault();
      if (ui.raceRun === run) run.holdingPointer = true;
      pushBtn.classList.add('is-holding');
      try { pushBtn.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    };
    const up = () => {
      if (ui.raceRun === run) run.holdingPointer = false;
      pushBtn.classList.remove('is-holding');
    };
    pushBtn.addEventListener('pointerdown', down);
    pushBtn.addEventListener('pointerup', up);
    pushBtn.addEventListener('pointercancel', up);
    pushBtn.addEventListener('pointerleave', up);
    pushBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  updateRaceHud(run, 0);
  renderRaceFrame(run, 0);

  const loop = (now) => {
    if (!ui.raceRun || ui.raceRun !== run || ui.screen !== 'raceview') return;
    const dt = Math.min(0.25, Math.max(0, (now - run.lastNow) / 1000));
    run.lastNow = now;
    stepRace(run, dt);
    if (!ui.raceRun || ui.raceRun !== run || ui.screen !== 'raceview') return;
    run.raf = requestAnimationFrame(loop);
  };
  run.raf = requestAnimationFrame(loop);
}

function stepRace(run, dt) {
  if (run.phase === 'countdown') {
    const el = document.getElementById('rv-countdown');
    if (run.fanfareTimer > 0) {
      run.fanfareTimer = Math.max(0, run.fanfareTimer - dt);
      if (run.fanfareTimer > 0) {
        updateRaceHud(run, dt);
        renderRaceFrame(run, dt);
        return;
      }
      if (el) el.classList.remove('is-fanfare');
    }
    run.countdown -= dt;
    if (run.countdown > 0) {
      const num = Math.min(3, Math.ceil(run.countdown));
      if (num !== run.lastCountNum) {
        run.lastCountNum = num;
        if (el) { el.classList.remove('is-hidden', 'is-go'); el.innerHTML = `<span>${num}</span>`; }
        sound.beep(false);
      }
    } else {
      run.phase = 'running';
      run.elapsed = 0;
      if (el) { el.classList.add('is-go'); el.innerHTML = '<span>GO!</span>'; }
      sound.gate();
      sound.setCrowd(0.55);
      run.hoofTimer = 0.15;
      setTimeout(() => {
        const node = document.getElementById('rv-countdown');
        if (node) node.classList.add('is-hidden');
      }, 650);
    }
    updateRaceHud(run, dt);
    renderRaceFrame(run, dt);
    return;
  }

  if (run.phase === 'running') {
    run.elapsed += dt;
    let raceProgress = 0;
    if (run.live) {
      const holding = run.holdingKey || run.holdingPointer;
      run.live.step(dt, holding);
      run.tau = run.live.tau;
      raceProgress = run.live.progress;
      if (run.live.boostEff > 0 && !run.wasBoosting) sound.boost();
      run.wasBoosting = run.live.boostEff > 0;
      if (run.live.finished) {
        run.phase = 'finished';
        run.tau = Math.max(run.tau, run.live.finishTau);
        run.finishTimer = 0;
        run.finishDelay = 1.8;
        run.result = computeRaceResult(run);
        sound.stopCrowd();
        sound.cheer();
      }
    } else {
      run.tau += dt * RACE_TAU_PER_SEC * run.speed;
      raceProgress = clamp(run.tau / Math.max(0.01, run.sim.maxFinish), 0, 1);
      if (run.tau >= run.sim.maxFinish + 0.003) {
        run.phase = 'finished';
        run.finishTimer = 0;
        run.finishDelay = 1.8;
        run.result = computeRaceResult(run);
        sound.stopCrowd();
        sound.cheer();
      }
    }
    if (run.phase === 'running') {
      const liveBoost = run.live ? run.live.boostEff || 0 : 0;
      const exhausted = run.live ? run.live.exhausted : false;
      sound.setCrowd(clamp(0.42 + raceProgress * 0.58 + liveBoost * 0.35 - (exhausted ? 0.22 : 0), 0.2, 1.35));
      run.hoofTimer -= dt;
      if (run.hoofTimer <= 0) {
        sound.hoof(liveBoost > 0 ? 1.25 : 0.78 + raceProgress * 0.35);
        run.hoofTimer = 0.23 - Math.min(0.05, raceProgress * 0.04);
      }
    }
    updateRaceHud(run, dt);
    renderRaceFrame(run, dt);
    return;
  }

  if (run.phase === 'finished') {
    run.finishTimer += dt;
    run.finishDelay -= dt;
    // Keep the race clock running through the run-out so the camera keeps
    // gliding with the field instead of stopping at the line.
    run.tau += dt * RACE_TAU_PER_SEC * (run.live ? 1.4 : run.speed);
    updateRaceHud(run, dt);
    renderRaceFrame(run, dt);
    if (run.finishDelay <= 0 && !run.finalized) {
      run.finalized = true;
      finishRace(run);
    }
  }
}

function renderRaceFrame(run, dt) {
  if (!run.renderer) return;
  const view = {
    phase: run.phase,
    tau: run.tau,
    time: run.elapsed,
    elapsed: run.elapsed,
    gallopTime: run.elapsed * 0.55 + run.tau * 1.0,
    finishTimer: run.phase === 'finished' ? run.finishTimer : 0,
    confettiEnabled: !!run.result
      && run.result.pos === 1
      && ['g1', 'g2', 'arc', 'dubai'].includes(run.race.gradeKey),
    boost: run.live && !run.live.finished ? Math.min(1, run.live.boostEff || 0) : 0,
    exhausted: !!(run.live && run.live.exhausted),
  };
  const finishOf = (i) => (run.live
    ? (i === run.playerIdx ? (run.live.finished ? run.live.finishTau : Infinity) : run.sim.finish[i])
    : run.sim.finish[i]);
  let confettiStartTau = Infinity;
  for (let i = 0; i < run.sim.finish.length; i++) {
    if (Number.isFinite(finishOf(i))) confettiStartTau = Math.min(confettiStartTau, finishOf(i));
  }
  view.confettiStartTau = confettiStartTau;

  if (run.live) {
    ensurePostAnchors(run);
    view.progressOf = (i, tau) => (i === run.playerIdx ? run.live.progress : progressAt(run.sim, i, tau));
    view.finishOf = (i) => (i === run.playerIdx ? (run.live.finished ? run.live.finishTau : Infinity) : run.sim.finish[i]);
    view.postAnchors = run.postAnchors;
  }
  run.renderer.render(view);
}

function computeRaceResult(run) {
  let order, times, last3f, margins, photoFinish;
  if (run.live) {
    ({ order, times, last3f, margins, photoFinish } = buildArcLiveResult(run.sim, run.live, run.playerIdx));
  } else {
    ({ order, times, last3f, margins, photoFinish } = run.sim);
  }
  const pos = order.indexOf(run.playerIdx) + 1;
  const rows = order.map((idx, rank) => {
    const h = run.field[idx];
    return {
      rank: rank + 1,
      idx,
      num: h.num,
      name: h.name,
      jockey: h.jockey,
      invitedJockey: h.invitedJockey || null,
      style: h.style,
      gearId: h.gearId || DEFAULT_GEAR_ID,
      gearFirstBlinker: !!h.gearFirstBlinker,
      silks: h.silks,
      coat: h.coat,
      isPlayer: !!h.isPlayer,
      time: times[idx],
      last3f: last3f[idx],
      margin: margins[idx],
      odds: run.odds.winOdds[idx],
      popularity: run.odds.popByIndex[idx],
    };
  });
  return { order, times, last3f, margins, photoFinish, pos, rows, playerIdx: run.playerIdx };
}

// Snapshot the field the moment the first runner (player or rival) reaches the
// line. The live player's progress is only available for the current frame, so
// latch it once and reuse it for the shared post-finish run-out and gap board.
function ensurePostAnchors(run) {
  if (!run.live || run.postAnchors) return;
  let firstTau = run.live.finished ? run.live.finishTau : Infinity;
  for (let i = 0; i < run.sim.finish.length; i++) {
    if (i !== run.playerIdx) firstTau = Math.min(firstTau, run.sim.finish[i]);
  }
  if (!Number.isFinite(firstTau) || run.tau < firstTau) return;
  run.postAnchors = Array.from({ length: run.sim.paths.length }, (_, i) =>
    (i === run.playerIdx ? Math.min(1, run.live.progress) : progressAt(run.sim, i, firstTau)));
}

function anchoredOrderAndGaps(sim, anchors, finishOf) {
  const n = anchors.length;
  const order = Array.from({ length: n }, (_, i) => i);
  order.sort((a, b) => {
    const d = anchors[b] - anchors[a];
    return Math.abs(d) > 1e-9 ? d : finishOf(a) - finishOf(b);
  });
  const gaps = new Map();
  const lp = anchors[order[0]];
  for (const idx of order) {
    gaps.set(idx, Math.max(0, ((lp - anchors[idx]) * sim.ctx.distance) / 2.4));
  }
  return { order, gaps };
}

function simOrderAndGaps(run) {
  const sim = run.sim;
  let firstFinTau = Infinity;
  for (const f of sim.finish) if (f < firstFinTau) firstFinTau = f;
  if (run.tau < firstFinTau) {
    const order = orderAtTau(sim, run.tau);
    return { order, gaps: gapAtTau(sim, run.tau, order) };
  }
  const anchors = Array.from({ length: sim.paths.length }, (_, i) => progressAt(sim, i, firstFinTau));
  return anchoredOrderAndGaps(sim, anchors, (i) => sim.finish[i]);
}

function arcOrderAndGaps(run) {
  ensurePostAnchors(run);
  if (run.postAnchors) {
    return anchoredOrderAndGaps(run.sim, run.postAnchors, (i) =>
      (i === run.playerIdx ? run.live.finishTau : run.sim.finish[i]));
  }
  const n = run.sim.paths.length;
  const prog = new Array(n);
  for (let i = 0; i < n; i++) {
    prog[i] = i === run.playerIdx ? run.live.progress : progressAt(run.sim, i, run.tau);
  }
  const arr = Array.from({ length: n }, (_, i) => i);
  arr.sort((a, b) => {
    const pa = prog[a], pb = prog[b];
    if (pa >= 1 && pb >= 1) {
      const fa = a === run.playerIdx ? run.live.finishTau : run.sim.finish[a];
      const fb = b === run.playerIdx ? run.live.finishTau : run.sim.finish[b];
      return fa - fb;
    }
    return pb - pa;
  });
  const leader = arr[0];
  const lp = prog[leader];
  const lf = leader === run.playerIdx ? run.live.finishTau : run.sim.finish[leader];
  const gaps = new Map();
  for (const idx of arr) {
    const p = prog[idx];
    let gap;
    if (p >= 1 && lp >= 1) {
      const f = idx === run.playerIdx ? run.live.finishTau : run.sim.finish[idx];
      gap = ((f - lf) * run.sim.ctx.baseTime) / 0.165;
    } else {
      gap = ((lp - p) * run.sim.ctx.distance) / 2.4;
    }
    gaps.set(idx, Math.max(0, gap));
  }
  return { order: arr, gaps };
}

function updateRaceHud(run, dt) {
  const finished = run.phase === 'finished' && run.result;
  const stageEl = document.getElementById('rv-stage');
  if (stageEl) {
    stageEl.classList.toggle('is-finished', !!finished);
    if (!run.live) stageEl.classList.remove('is-boosting', 'is-exhausted');
  }
  let order, gaps;
  if (finished) {
    order = run.result.order;
    gaps = null;
  } else if (run.live) {
    ({ order, gaps } = arcOrderAndGaps(run));
  } else {
    ({ order, gaps } = simOrderAndGaps(run));
  }

  const pos = finished ? run.result.pos : order.indexOf(run.playerIdx) + 1;
  if (pos !== run.lastPos) {
    run.lastPos = pos;
    const placeEl = document.getElementById('rv-place');
    if (placeEl) {
      placeEl.classList.toggle('is-first', pos === 1);
      placeEl.innerHTML = `<b>${pos}</b>${finished ? '着' : '番手'}`;
    }
  }

  run.boardTimer -= dt;
  if (run.boardTimer <= 0 || finished) {
    run.boardTimer = 0.1;
    updateBoard(run, order, gaps, finished);
  }
  updateCall(run);

  if (finished && run.result.photoFinish) {
    const photo = document.getElementById('rv-photo');
    if (photo) photo.classList.add('is-show');
  }
  if (run.live) updateArcHud(run);
}

function updateBoard(run, order, gaps, finished) {
  const board = document.getElementById('rv-board');
  if (!board) return;
  let html = '';
  if (finished) {
    html = run.result.rows.map((row) => `
      <div class="rv-board-row${row.isPlayer ? ' is-player' : ''}">
        <span class="rv-pos">${row.rank}</span>
        <span class="rv-silk">${silkSVG(row.silks)}</span>
        <span class="rv-name">${styleMiniTag(row.style)}${gearBadgeHTML(row.gearId, row.gearFirstBlinker)}${esc(row.name)}</span>
        <span class="rv-gap">${row.rank === 1 ? '1着' : marginLabel(row.margin)}</span>
      </div>`).join('');
  } else {
    html = order.map((idx, rank) => {
      const h = run.field[idx];
      const gap = gaps ? gaps.get(idx) : 0;
      return `
      <div class="rv-board-row${h.isPlayer ? ' is-player' : ''}">
        <span class="rv-pos">${rank + 1}</span>
        <span class="rv-silk">${silkSVG(h.silks)}</span>
        <span class="rv-name">${styleMiniTag(h.style)}${gearBadgeHTML(h.gearId, h.gearFirstBlinker)}${esc(h.name)}</span>
        <span class="rv-gap">${rank === 0 ? '先頭' : `+${gap.toFixed(1)}`}</span>
      </div>`;
    }).join('');
  }
  if (html !== run.lastBoardHTML) {
    run.lastBoardHTML = html;
    board.innerHTML = html;
  }
}

function setCallText(run, text) {
  const el = document.getElementById('rv-call-text');
  if (!el) return;
  el.textContent = text;
  el.classList.remove('is-new');
  void el.offsetWidth;
  el.classList.add('is-new');
}

function updateCall(run) {
  if (run.phase === 'countdown') {
    const key = run.fanfareTimer > 0 ? 'fanfare' : 'countdown';
    if (run.lastCallKey !== key) {
      run.lastCallKey = key;
      setCallText(run, key === 'fanfare' ? 'ファンファーレが響く。まもなく発走です。' : 'ゲート入り完了。カウントダウン。');
    }
    return;
  }
  if (run.phase === 'finished' && run.result) {
    if (run.lastCallKey !== 'finish') {
      run.lastCallKey = 'finish';
      const pos = run.result.pos;
      const winnerRow = run.result.rows[0];
      const myRow = run.result.rows.find((row) => row.isPlayer) || {};
      const winner = formatGearName(winnerRow.name, winnerRow.gearId, winnerRow.gearFirstBlinker);
      const myName = formatGearName(state.horse.name, myRow.gearId, myRow.gearFirstBlinker);
      const text = pos === 1
        ? `ゴールイン！${myName}が1着！`
        : `ゴールイン！${winner}が1着。${myName}は${pos}着。`;
      setCallText(run, text);
    }
    return;
  }
  const events = run.sim.callEvents;
  if (run.live) {
    // In the hand-played final the player's own run can differ from the base
    // simulation, so rebuild the latest call with the live order and progress.
    let idx = -1;
    for (let i = 0; i < events.length - 1; i++) {
      if (run.tau >= events[i].tau) idx = i;
    }
    if (idx >= 0 && idx !== run.lastCallIdx) {
      run.lastCallIdx = idx;
      const playerIdx = run.playerIdx;
      const liveEvents = buildCallEvents(run.sim, {
        progressAt: (i, tau) => (i === playerIdx ? run.live.progress : progressAt(run.sim, i, tau)),
        finishAt: (i) => (i === playerIdx ? (run.live.finished ? run.live.finishTau : Infinity) : run.sim.finish[i]),
      });
      const baseTau = events[idx].tau;
      const matched = liveEvents.find((ev) => Math.abs(ev.tau - baseTau) < 1e-6);
      setCallText(run, (matched || events[idx]).text);
    }
    return;
  }
  let idx = -1;
  for (let i = 0; i < events.length; i++) {
    if (run.tau >= events[i].tau) idx = i;
  }
  if (idx >= 0 && idx !== run.lastCallIdx) {
    run.lastCallIdx = idx;
    setCallText(run, events[idx].text);
  }
}

function updateArcHud(run) {
  const live = run.live;
  if (!live) return;
  const fill = document.getElementById('arc-stamina-fill');
  const text = document.getElementById('arc-stamina-text');
  const prog = document.getElementById('arc-progress-fill');
  const zoneLabel = document.getElementById('arc-zone-label');
  const zoneHint = document.getElementById('arc-zone-hint');
  const remaining = document.getElementById('arc-remaining');
  const warn = document.getElementById('arc-warn');
  const consoleEl = document.getElementById('arc-console');
  const pushBtn = document.getElementById('arc-push');
  const stageEl = document.getElementById('rv-stage');
  const spurtEl = document.getElementById('rv-spurt');
  if (!fill) return;
  const ratio = live.stamina / live.staminaMax;
  const boosting = live.boostEff > 0 && !live.finished;
  const exhausted = live.exhausted && !live.finished;
  fill.style.width = `${Math.max(0, Math.min(100, ratio * 100))}%`;
  fill.classList.toggle('is-low', ratio < 0.25);
  fill.classList.toggle('is-empty', live.exhausted);
  if (text) text.textContent = `${Math.round(live.stamina)} / ${Math.round(live.staminaMax)}`;
  if (prog) prog.style.width = `${Math.min(100, live.progress * 100)}%`;
  const zone = live.zone;
  if (zoneLabel) zoneLabel.textContent = zone.label;
  if (zoneHint) zoneHint.textContent = live.exhausted ? 'スタミナ切れ！脚が止まってしまった…' : zone.hint;
  if (remaining) remaining.textContent = `残り ${Math.max(0, Math.round((1 - live.progress) * live.distance))}m`;
  if (warn) warn.textContent = live.earlyWaste > 0.35 ? '早仕掛けで脚を使った！' : '';
  if (consoleEl) {
    consoleEl.dataset.zone = zone.key;
    consoleEl.classList.toggle('is-boosting', boosting);
    consoleEl.classList.toggle('is-exhausted', live.exhausted);
  }
  if (stageEl) {
    stageEl.classList.toggle('is-boosting', boosting);
    stageEl.classList.toggle('is-exhausted', exhausted);
  }
  if (spurtEl) spurtEl.classList.toggle('is-show', boosting);
  if (pushBtn) {
    pushBtn.classList.toggle('is-holding', live.boostEff > 0);
    pushBtn.classList.toggle('is-exhausted', live.exhausted);
    pushBtn.disabled = live.finished;
  }
}

// Infer the shape a horse actually ran from the simulated early positions.
// This is intentionally separate from the requested running style so an
// "おまかせ（差し）" horse that led can be reported honestly as 実走:逃げ.
function deriveActualRaceStyle(sim, playerIdx, lateStart = false) {
  if (!sim || !Array.isArray(sim.paths) || playerIdx < 0) return null;
  const posAt = (tau) => orderAtTau(sim, tau).indexOf(playerIdx) + 1;
  const p05 = posAt(0.05);
  const p13 = posAt(0.13);
  const p25 = posAt(0.25);
  const p35 = posAt(0.35);
  if (p13 === 1 || (p05 === 1 && p25 <= 2)) {
    return {
      id: '逃げ',
      label: '逃げ',
      detail: lateStart
        ? '出遅れから立て直して先頭を奪い、主導権を握った'
        : '好スタートから先頭を奪い、主導権を握った',
    };
  }
  if (p13 <= 3 || p25 <= 3) {
    return {
      id: '先行',
      label: '先行',
      detail: lateStart
        ? '出遅れから立て直し、序盤から好位を確保して運んだ'
        : '序盤から好位を確保して運んだ',
    };
  }
  if (p35 <= 6 || p25 <= 7) {
    return { id: '差し', label: '差し', detail: '中団から直線で差し込んだ' };
  }
  return { id: '追込', label: '追込', detail: '後方から末脚に賭けた' };
}

function raceStyleDeviationNote(setup, actual) {
  if (!actual || actual.id === setup.effectiveStyle) return '';
  const natural = setup.naturalStyle;
  if (setup.raceStyle === 'auto') {
    if (actual.id === '逃げ') return `得意脚質は${natural}だが、今日は${actual.detail}。逃げの形になった。`;
    if (actual.id === '先行') return `得意脚質は${natural}だが、今日は${actual.detail}。先行の形になった。`;
    return `得意脚質は${natural}だが、今日は${actual.detail}。${actual.label}の形で運んだ。`;
  }
  return `${setup.effectiveStyle}の指示だったが、今日は${actual.detail}。実走は${actual.label}の形。`;
}

function resultRaceStyleLabel(row) {
  if (!row) return '';
  const actual = String(row.actualStyle || '');
  const requested = String(row.requestedStyle || row.style || '');
  if (!row.isPlayer || !actual || !requested) return row.style || requested || actual;
  if (actual === requested) return row.style || requested;
  if (row.raceStyleChoice === 'auto') return `${actual}（おまかせ・得意${requested}）`;
  return `${actual}（指示 ${requested}）`;
}

const TRIPLE_CROWN_REWARD = 200_000_000;

function awardTripleCrownIfEligible(race, pos) {
  if (!state || pos !== 1) return null;
  const series = getTripleCrownSeriesForRace(race);
  if (!series) return null;
  if (!Array.isArray(state.tripleCrowns)) state.tripleCrowns = [];
  if (state.tripleCrowns.includes(series.id)) return null;
  const titleSet = new Set(Array.isArray(state.titles) ? state.titles : []);
  if (series.raceIds.length !== 3 || !series.raceIds.every((id) => titleSet.has(id))) return null;
  state.tripleCrowns.push(series.id);
  state.money += TRIPLE_CROWN_REWARD;
  ensurePersistent().funds += TRIPLE_CROWN_REWARD / 10000;
  savePersistent();
  return { seriesId: series.id, label: series.label, prize: TRIPLE_CROWN_REWARD };
}

function recordSummerSprintResult(race, entry) {
  if (!state || !entry || !isSummerSprintRace(race)) return null;
  if (!state.summerSprint || typeof state.summerSprint !== 'object') {
    state.summerSprint = { years: {}, achievements: [] };
  }
  if (!state.summerSprint.years || typeof state.summerSprint.years !== 'object') {
    state.summerSprint.years = {};
  }
  if (!Array.isArray(state.summerSprint.achievements)) state.summerSprint.achievements = [];
  const idx = Number.isFinite(Number(entry.monthIndex)) ? Math.floor(Number(entry.monthIndex)) : stateMonthIndex(state);
  const period = periodFromIndex(idx);
  const age = Number.isFinite(Number(entry.age)) ? Math.floor(Number(entry.age)) : period.age;
  const pos = Math.floor(Number(entry.pos));
  if (!Number.isFinite(pos) || pos < 1) return null;
  const yearKey = summerSprintYearKey(age);
  if (!yearKey) return null;
  const year = state.summerSprint.years[yearKey] && typeof state.summerSprint.years[yearKey] === 'object'
    ? state.summerSprint.years[yearKey]
    : (state.summerSprint.years[yearKey] = emptySummerSprintYear());
  if (!Array.isArray(year.races)) year.races = [];
  year.points = Math.max(0, Math.floor(Number(year.points) || 0));
  year.wins = Math.max(0, Math.floor(Number(year.wins) || 0));
  if (year.races.some((saved) => saved && saved.monthIndex === idx && saved.raceId === race.id)) {
    return null;
  }
  const pointsEarned = summerSprintPointsForPos(pos);
  year.races.push({
    monthIndex: idx,
    raceId: race.id,
    raceName: race.name,
    month: period.month,
    pos,
    points: pointsEarned,
  });
  year.points += pointsEarned;
  if (pos === 1) year.wins += 1;
  let champion = null;
  const qualified = year.wins >= SUMMER_SPRINT_MIN_WINS && year.points >= SUMMER_SPRINT_MIN_POINTS;
  if (qualified) {
    year.champion = true;
    if (!year.rewardGranted) {
      const existing = state.summerSprint.achievements.find((item) => (
        item && summerSprintYearKey(item.year ?? item.age) === yearKey
      ));
      let achievement = existing || null;
      if (!achievement) {
        achievement = {
          year: age,
          age,
          yearLabel: `${age}歳`,
          period: periodLabel(idx),
          monthIndex: idx,
          points: year.points,
          wins: year.wins,
          reward: SUMMER_SPRINT_REWARD,
          horseName: state.horse?.name || '—',
          raceIds: [...new Set(year.races.map((item) => item.raceId).filter(Boolean))],
        };
        state.summerSprint.achievements.push(achievement);
        state.money += SUMMER_SPRINT_REWARD;
        const persistentData = ensurePersistent();
        persistentData.funds += SUMMER_SPRINT_REWARD / 10000;
        savePersistent();
      }
      year.rewardGranted = true;
      year.championPoints = year.points;
      year.championWins = year.wins;
      year.championPeriod = achievement.period || periodLabel(idx);
      champion = { ...achievement };
    }
  }
  return {
    year: age,
    yearKey,
    raceId: race.id,
    raceName: race.name,
    pos,
    pointsEarned,
    points: year.points,
    wins: year.wins,
    minPoints: SUMMER_SPRINT_MIN_POINTS,
    minWins: SUMMER_SPRINT_MIN_WINS,
    qualified,
    champion: !!champion,
    achievement: champion,
  };
}

function finishRace(run) {
  const race = run.race;
  const route = stateRoute();
  const result = run.result || computeRaceResult(run);
  const pos = result.pos;
  const rewards = grantRaceRewards(state, race, pos);
  const persistentData = ensurePersistent();
  const prizeMan = prizeFundsFor(race, pos);
  const fundsBefore = persistentData.funds;
  persistentData.funds = fundsBefore + prizeMan;
  if (pos === 1 && isGradedCollectionRace(race)) {
    const horseName = state.horse?.name || '—';
    const current = persistentData.gradedWins?.[race.id];
    const record = current && typeof current === 'object'
      ? { ...current }
      : { count: 0, firstHorse: '', latestHorse: '' };
    record.count = Math.max(0, Math.round(Number(record.count) || 0)) + 1;
    if (!record.firstHorse) record.firstHorse = horseName;
    record.latestHorse = horseName;
    persistentData.gradedWins[race.id] = record;
    persistentData.gradedWinsMigrated = true;
  }
  savePersistent();
  const fundsAfter = persistentData.funds;
  const playerRow = result.rows.find((r) => r.isPlayer);
  const setup = getHorseJockeySetup(state.horse);
  const playerRunner = run.ctx.runners.find((r) => r.horse?.isPlayer) || run.ctx.runners[run.playerIdx];
  const jockeyMods = playerRunner?.jockeyMods || null;
  const tactic = run.sim.tactics?.[run.playerIdx] || {};
  const jockeyNote = jockeyMods
    ? jockeyResultMemo({ jockeyMods, tactic, pos, horseName: state.horse.name })
    : '';
  const playerGearId = isValidGearId(playerRunner?.horse?.gearId)
    ? String(playerRunner.horse.gearId)
    : getHorseGearState(state.horse).gearId;
  const playerFirstBlinker = !!playerRunner?.horse?.gearFirstBlinker;
  const gearMemo = gearMemoLine({
    gearId: playerGearId,
    firstBlinker: playerFirstBlinker,
    race,
    tactic,
    pos,
  });
  const gateMemo = tactic.lateStart
    ? 'ゲートで少し出遅れた。やや出遅れてしまったが立て直した。'
    : (isHighTensionHorse(state.horse) ? 'ゲートでは落ち着いて出走。気性面のゲート注意は継続。' : 'ゲートは落ち着いて決まり、出遅れはなかった。');
  const actualStyle = deriveActualRaceStyle(run.sim, run.playerIdx, !!tactic.lateStart);
  const trackExhausted = run.live ? !!run.live.exhausted : !!run.sim.lateExhausted?.[run.playerIdx];
  const trackClosingStyle = ['差し', '追込'].includes(run.live ? setup.effectiveStyle : (actualStyle?.id || setup.effectiveStyle));
  const trackMemo = trackPostRaceMemo({
    race,
    pos,
    exhausted: trackExhausted,
    closingStyle: trackClosingStyle,
  });
  const styleNote = raceStyleDeviationNote(setup, actualStyle);
  const stylePart = setup.raceStyle === 'auto'
    ? `おまかせ（得意：${setup.naturalStyle}）`
    : setup.effectiveStyle === setup.naturalStyle
      ? `${setup.effectiveStyle}（得意脚質）`
      : `${setup.effectiveStyle}（得意：${setup.naturalStyle}）`;
  const jockeyTacticLabel = `${stylePart} ／ ${setup.tempo.label}`;
  if (playerRow) {
    playerRow.naturalStyle = setup.naturalStyle;
    playerRow.requestedStyle = setup.effectiveStyle;
    playerRow.actualStyle = actualStyle?.id || setup.effectiveStyle;
    playerRow.raceStyleChoice = setup.raceStyle;
    playerRow.gearId = playerGearId;
    playerRow.gearFirstBlinker = playerFirstBlinker;
  }
  const idx = stateMonthIndex(state);
  const period = periodFromIndex(idx);
  const entry = {
    monthIndex: idx,
    month: period.month,
    period: periodLabel(idx),
    week: idx + 1,
    raceId: race.id,
    raceName: race.name,
    nameEn: race.nameEn,
    grade: race.grade,
    gradeKey: race.gradeKey,
    distance: race.distance,
    surface: raceSurface(race),
    age: period.age,
    raceAge: race.age,
    course: race.course,
    pos,
    time: result.times[run.playerIdx],
    last3f: result.last3f[run.playerIdx],
    margin: playerRow ? playerRow.margin : 0,
    photoFinish: result.photoFinish,
    rows: result.rows,
    jockeyId: setup.jockeyId,
    jockeyName: setup.jockey.name,
    raceStyle: setup.raceStyle,
    raceStyleChoice: setup.raceStyle,
    tempoInstruction: setup.tempoId,
    naturalStyle: setup.naturalStyle,
    requestedStyle: setup.effectiveStyle,
    actualStyle: actualStyle?.id || setup.effectiveStyle,
    actualStyleDetail: actualStyle?.detail || '',
    styleNote,
    jockeyTacticLabel,
    jockeyNote,
    weather: race.weather,
    trackCondition: resolveTrackCondition(race),
    trackExhausted,
    trackMemo,
    gearId: playerGearId,
    gearFirstBlinker: playerFirstBlinker,
    gearMemo,
    gateMemo,
    tactic: {
      executed: !!tactic.executed,
      blocked: !!tactic.blocked,
      hang: !!tactic.hang,
      upset: !!tactic.upset,
    },
    rewards,
    prizeMan,
    fundsBefore,
    fundsAfter,
    final: run.live ? {
      exhausted: run.live.exhausted,
      earlyWaste: run.live.earlyWaste,
      heldTime: run.live.heldTime,
      staminaLeft: run.live.stamina,
      staminaMax: run.live.staminaMax,
    } : null,
  };
  if (playerGearId === 'blinkers') state.horse.usedBlinkers = true;
  normalizeSummerSprintState(state);
  state.races.push(entry);
  const summerSprint = recordSummerSprintResult(race, entry);
  if (summerSprint) entry.summerSprint = summerSprint;
  const gradeKeyLower = String(race.gradeKey || '').toLowerCase();
  const invitationRaceWin = pos === 1
    && (race.id === route.qualifierId || gradeKeyLower === 'g1')
    && race.surface === route.id;
  const invitationUnlockedNow = invitationRaceWin && !isFinalInvited();
  if (pos === 1) {
    const majorGrade = ['g1', 'g2', 'g3', 'bc'].includes(gradeKeyLower);
    const isMajorRace = race.id === route.qualifierId || race.id === route.finalId;
    if ((majorGrade || isMajorRace) && !state.titles.includes(race.id)) {
      state.titles.push(race.id);
    }
    // Winning the route qualifier or any G1 on the chosen surface earns an
    // invitation to the annual overseas final (Arc in Oct / Dubai in Mar).
    if ((race.id === route.qualifierId || gradeKeyLower === 'g1') && race.surface === route.id) {
      state.finalInvited = true;
      state.arcInvited = true;
      state.g1Result = { raceId: race.id, pos, time: entry.time, period: entry.period };
    }
  }
  if (race.id === route.qualifierId && pos === 1 && !state.titles.includes(race.id)) {
    state.titles.push(race.id);
  }
  if (race.id === route.finalId) {
    state.finalResult = { raceId: race.id, pos, time: entry.time, period: entry.period, age: period.age };
    state.arcResult = state.finalResult;
    if (pos === 1 && !state.titles.includes(race.id)) state.titles.push(race.id);
  }
  const tripleCrown = awardTripleCrownIfEligible(race, pos);
  if (tripleCrown) entry.tripleCrown = tripleCrown;
  entry.trainerEvent = handleMuchaBuriResult(entry);
  // The event reward is added after the race-prize snapshot above; keep the
  // result card in sync with the header's post-event wallet total.
  entry.fundsAfter = persistentData.funds;
  // A race always completes the month. Completing 7y December auto-retires.
  completeMonthAndRefreshMarket(state);
  ui.result = { ...entry, race, invitationUnlockedNow };
  ui.lastTraining = null;
  ui.selectedRaceId = null;
  ui.raceProgramSelectedId = null;
  ui.manualTrainingId = null;
  ui.manualIntensityId = 'normal';
  sound.stopCrowd();
  if (pos === 1) sound.win(); else sound.lose();
  saveState();
  stopRaceLoop();
  ui.screen = 'result';
  render();
  if (tripleCrown) toast(`${tripleCrown.label}達成！ 三冠報奨金 2億円を獲得`);
  if (summerSprint?.champion) {
    const reward = Number(summerSprint.achievement?.reward) || SUMMER_SPRINT_REWARD;
    toast(`${SUMMER_SPRINT_SERIES.championLabel}達成！ 報奨金${formatMoney(reward)}を獲得`);
  }
}

// ---------------------------------------------------------------------------
// Result screen
// ---------------------------------------------------------------------------
// Post-race interview parts: flow (how the race unfolded), analysis (why the
// horse lost) and advice (what to work on before the next start). Each factor
// has several interchangeable lines so repeated losses do not read identically.
const JOCKEY_COMMENT_PARTS = {
  stamina: {
    tag: 'スタミナ不足',
    flow: [
      '道中は折り合い良く運べましたが、4コーナーから手応えが怪しくなりました。',
      '道中はリズム良く運べましたが、直線に向いてから脚が止まりました。',
      '道中はスムーズに運べましたが、直線で脚が上がり、上位に食らいつけませんでした。',
    ],
    analysis: [
      '直線で脚色が鈍ったのは、終盤まで脚を残すスタミナが足りなかった証拠ですね。',
      '直線で脚が止まったのは、終盤のスタミナがまだ足りないからですね。',
      '息が続かず終盤で失速したのは、スタミナ配分が課題ということですね。',
    ],
    advice: [
      '次は長距離キャンターでスタミナを鍛え、休養を挟んで臨みましょう。',
      '次はスタミナを鍛え直し、余裕のあるローテで長い距離に備えましょう。',
      'スタミナ強化を優先し、一度休ませてから次走へ向かいましょう。',
    ],
  },
  kick: {
    tag: '切れ味不足',
    flow: [
      '道中は落ち着いて運び、4コーナーから直線勝負に持ち込みました。',
      '道中は折り合いを保ち、4コーナーも手応え良く回ってこられました。',
      '道中は流れに乗り、4コーナーでは十分な手応えを感じました。',
    ],
    analysis: [
      '道中は良い手応えでしたが、最後の切れ味で一歩及びませんでした。',
      '直線で前との差を詰め切れず、終盤の加速力が敗因ですね。',
      '4コーナーの反応は悪くなく、そこから突き放す切れ味が足りませんでした。',
    ],
    advice: [
      '次は終盤の切れ味を磨く調教を重ね、直線勝負に持ち込みましょう。',
      '次は切れ味を磨いて、直線でしっかり差し切れる脚を作りましょう。',
      '終盤の加速力を鍛えれば、次は同じ展開でも届くはずです。',
      '一度休ませて状態を整え、終盤の切れ味を磨く調教を重ねましょう。',
    ],
  },
  speed: {
    tag: 'スピード負け',
    flow: [
      'スタートは悪くなく、道中もスムーズに運べましたが、直線で伸び切れませんでした。',
      '道中はリズム良く運べましたが、4コーナーから直線でスピードが上がりませんでした。',
      '道中はスムーズでしたが、直線で前を捉えるだけの勢いがありませんでした。',
    ],
    analysis: [
      '位置取りは悪くなかったのですが、直線のトップスピードで見劣りしました。',
      '道中は流れに乗れたものの、最後はスピード差がそのまま出てしまいました。',
      '4コーナーまでは互角でしたが、直線で伸びるスピードが足りませんでした。',
    ],
    advice: [
      '次は坂路ダッシュでスピードを強化し、直線で抜け出せる脚を作りましょう。',
      'スピードを底上げすれば、次は同じ相手でも互角に渡り合えます。',
      '次はスピード重視の調教を重ね、レース前半から流れに乗りましょう。',
      '一度休ませてから、坂路ダッシュでスピードを鍛え直しましょう。',
    ],
  },
  start: {
    tag: 'スタートで後手',
    flow: [
      'スタートで後手を踏み、道中は後ろから追いかける形になりました。',
      '発馬がひと息で、ポジションを取り戻すのに手間取りました。',
      'スタートで遅れ、4コーナーまで流れに乗り切れませんでした。',
    ],
    analysis: [
      'スタートで後手を踏み、前半で脚を使ってしまったのが響きました。',
      '出遅れを取り戻そうと焦ったことで、道中のリズムを崩しました。',
      'ゲートの出が遅れたことで、終始後手に回る競馬になりました。',
    ],
    advice: [
      '次はゲート練習を重ね、先手を取れるようにして臨みましょう。',
      '発馬を改善できれば、次は自分のペースで運べるはずです。',
      'スタート練習で反応を磨き、次は前目の位置を確保しましょう。',
      '一度休ませてから、ゲート練習で発馬の反応を磨きましょう。',
    ],
  },
  grit: {
    tag: '競り負け',
    flow: [
      '道中は競り合いながら進み、4コーナーでは外から並びかける形でした。',
      '4コーナーで並びかけ、直線では最後まで食い下がる展開でした。',
    ],
    flowByStyle: {
      front: [
        '道中は前目で競り合いながら進み、直線は勝ち馬との叩き合いになりました。',
        '道中は好位で粘り、直線は勝ち馬との叩き合いになりました。',
      ],
      closing: [
        '道中は後方で脚をため、直線は勝ち馬との叩き合いになりました。',
        '道中から進出し、4コーナーで勝ち馬に並びかける形でした。',
      ],
    },
    analysis: [
      '直線の叩き合いで競り負けたのは、最後の踏ん張りが足りなかったからです。',
      '勝ち馬との競り合いで、あと一歩踏ん張り切れませんでした。',
      '最後の押し合いで競り負けたのは、あと一歩の粘りが足りなかったからです。',
    ],
    advice: [
      '次は根性を磨く調教を重ね、接戦でも粘り切れる馬に育てましょう。',
      '次は最後の競り合いを想定した調教で、踏ん張る力を鍛えましょう。',
      '根性を鍛えれば、次は接戦でも押し切れるようになります。',
      '一度休ませてから、根性を磨く調教で踏ん張る力を鍛えましょう。',
    ],
  },
  condition: {
    tag: '気合・疲労の影響',
    flow: [
      'スタートはまずまずでしたが、道中で推進力が続かず、4コーナーで手応えが怪しくなりました。',
      '道中は無難に運びましたが、直線に向いた時の反応が今ひとつでした。',
      '道中は流れに乗れましたが、直線で踏ん張りが利かず後退してしまいました。',
    ],
    analysis: [
      '気合が乗り切らず、最後の競り合いで本来の粘りが出ませんでした。',
      'レース前の疲れが残っていて、4コーナーからの反応が今ひとつでした。',
      '状態面が整い切らず、力を出し切れないレースになりました。',
    ],
    advice: [
      'まずはしっかり休ませて体力と気合を整え、次走に向かいましょう。',
      '次は休養を挟んで万全の状態に戻し、本来の力を出しましょう。',
      '一度休ませてコンディションを整えれば、次は巻き返せます。',
    ],
  },
  class: {
    tag: '相手が一枚上',
    flow: [
      'スタートは決まりましたが、道中から相手のペースに付いていくのが精一杯でした。',
      '道中は必死に食らいつきましたが、4コーナーで前との差が開いてしまいました。',
      '道中は食い下がりましたが、直線に入ると上位との力差がはっきり出ました。',
    ],
    analysis: [
      '相手が一枚上で、このメンバーでは地力差を感じる内容でした。',
      'レースのレベルが高く、直線でも上位勢の脚には付いていけませんでした。',
      '格上の相手に食らいつく場面は作れず、力差を見せつけられました。',
    ],
    advice: [
      '次は基礎能力を底上げし、展開が向くレースで自信を取り戻しましょう。',
      '相手関係が緩むレースを選びつつ、基礎から鍛え直しましょう。',
      '次は休養も挟みながら基礎を固め、この舞台での再挑戦に備えましょう。',
      '一度休ませてから基礎能力を鍛え直し、次は立て直しましょう。',
    ],
  },
  close: {
    tag: 'あと一歩の展開負け',
    flow: [
      'スタートはまずまずで、道中は折り合い良く運べました。',
      '道中は落ち着いて運び、4コーナーも手応え十分に回ってきました。',
      '道中は流れに乗り、4コーナーからスムーズに加速できました。',
    ],
    analysis: [
      '勝ち馬との差はわずかで、展開が向けばすぐ逆転できる内容でした。',
      'ゴール前で差された形ですが、勝てる力は十分にあります。',
      '上位と互角に渡り合っており、内容は決して悪くありません。',
    ],
    advice: [
      'この内容なら展開次第で勝てるので、状態を整えて次へ向かいましょう。',
      '次は展開が向けば十分勝機があるので、この調子で調整しましょう。',
      '力は示せましたから、次は折り合いを大切に、もう一度この舞台で狙いましょう。',
      '展開次第で勝てる内容ですから、一度休ませて状態を整え次へ向かいましょう。',
    ],
  },
  pace: {
    tag: '展開がかみ合わず',
    flow: [
      '道中は折り合いを欠く場面があり、思うように運べませんでした。',
    ],
    flowByStyle: {
      '逃げ': [
        '道中は先頭で運びましたが、ペースが落ち着かず直線で脚を使わされました。',
        '道中は先頭をキープしましたが、流れが合わず直線で脚が残りませんでした。',
      ],
      front: [
        '道中は前目で運びましたが、ペースが落ち着かず直線で脚を使わされました。',
        '道中は好位をキープしましたが、流れが合わず直線で脚が残りませんでした。',
      ],
      closing: [
        '道中は脚をためて運びましたが、前が止まらず差し届きませんでした。',
        '道中は後方で脚をためましたが、ペースが合わず終いの脚が活きませんでした。',
      ],
    },
    analysis: [
      'レースの流れが馬の得意な形と合わず、力を出し切れませんでした。',
      '展開が向かず、道中でロスが重なってしまったのが痛かったですね。',
      'ペースが合わず、4コーナーで持ち味を活かせませんでした。',
    ],
    advice: [
      '次は展開が向くレースを選び、得意な形に持ち込みましょう。',
      '次は折り合いを重視し、脚をためて直線に賭ける競馬をしましょう。',
      '一度休ませて気持ちをリセットし、次は展開が向く舞台で狙いましょう。',
    ],
  },
  photo: {
    tag: '写真判定の惜敗',
    flow: [
      'ゴール前までもつれた接戦で、4コーナーからの伸びも悪くありませんでした。',
      '道中は落ち着いて運び、直線では勝ち馬と並ぶ勢いでした。',
      '道中は流れに乗り、4コーナーからスムーズに加速できました。',
    ],
    analysis: [
      '写真判定まで持ち込んだのは収穫ですし、内容は決して悪くありません。',
      'ゴール前で並ばれたのは悔しいですが、勝ち馬と遜色ない走りでした。',
      'あと一歩で届かなかったものの、勝ち馬と遜色ない走りはできました。',
    ],
    advice: [
      '力は示せましたから、状態を維持して次へ向かえば結果はついてきます。',
      '次は展開が向けば十分勝機があるので、この調子で調整しましょう。',
      'この内容なら次も勝ち負けできますから、折り合いを大切に臨みましょう。',
      '一度休ませて状態を整え、この調子を次走につなげましょう。',
    ],
  },
  'early-push': {
    tag: '早仕掛けで脚を使った',
    flow: [
      '道中から徐々にペースを上げましたが、4コーナーで脚を使い切ってしまいました。',
    ],
    flowByStyle: {
      '逃げ': [
        '道中は先頭で運びましたが、早めに仕掛けた分、直線では伸びを欠いてしまいました。',
        '道中は先頭から早めに仕掛けましたが、4コーナーで脚を使い切ってしまいました。',
      ],
      front: [
        '道中は前目で運びましたが、早めに仕掛けた分、直線では伸びを欠いてしまいました。',
        '道中は好位から早めに仕掛けましたが、4コーナーで脚を使い切ってしまいました。',
      ],
      closing: [
        '道中は後方で脚をためましたが、早めに仕掛けた分、直線では伸びを欠いてしまいました。',
        '道中から早めに押し上げましたが、4コーナーで脚を使い切ってしまいました。',
      ],
    },
    analysis: [
      '早めに仕掛けたことで、肝心の直線で脚が残らなかったのが痛いですね。',
      '仕掛けが早く、直線を向いた時点で脚が残っていなかったのが敗因です。',
    ],
    advice: [
      '次は仕掛けのタイミングを合わせ、直線で脚を残せるようにしましょう。',
      '次は道中で脚をため、直線勝負に徹すれば違う結果になります。',
      '一度休ませて脚をリフレッシュし、次は仕掛けのタイミングを見直しましょう。',
    ],
  },
  'track-stamina': {
    tag: '馬場でスタミナ切れ',
    flow: [
      '道中は自分のペースで運べましたが、終盤は馬場に脚を取られて失速しました。',
      '終盤に向けてペースを上げましたが、道悪の馬場にスタミナを削られて脚が残りませんでした。',
    ],
    flowByStyle: {
      '逃げ': [
        '道中は先頭で運びましたが、道悪の終盤に脚を取られて失速しました。',
        '道中は先頭を保ちましたが、馬場にスタミナを削られて直線で脚が止まりました。',
      ],
      front: [
        '道中は前目で運びましたが、道悪の終盤に脚を取られて失速しました。',
        '道中は好位を保ちましたが、馬場にスタミナを削られて直線で脚が止まりました。',
      ],
      closing: [
        '道中は後方で脚をためましたが、道悪の終盤に脚を取られて届きませんでした。',
        '道中は脚をためて進出しましたが、馬場にスタミナを削られて直線で失速しました。',
      ],
    },
    analysis: [
      '道悪の馬場で終盤にスタミナを削られ、脚が止まったのが敗因ですね。',
      '馬場状態に脚を取られ、終盤まで脚を残せなかったのが痛かったです。',
      '道悪でスタミナ消耗が増し、直線で脚が残らなかったのが敗因です。',
    ],
    advice: [
      '次は道悪に備えてスタミナを鍛え、作戦や馬具も見直しましょう。',
      '一度休ませてスタミナを整え、道悪時の馬具や仕掛けを見直しましょう。',
      '道悪の日は早めの仕掛けを控え、スタミナを残す作戦も試しましょう。',
    ],
  },
  big: {
    tag: '流れに乗れず',
    flow: [
      'スタートはまずまずでしたが、道中でポジションを下げてしまいました。',
      '道中から流れに乗れず、4コーナーでは後方のまま直線を迎えました。',
      '道中で折り合いを欠き、直線では見せ場を作れませんでした。',
    ],
    analysis: [
      '道中で流れに乗れず、自分の競馬ができなかったのが大きいですね。',
      '4コーナーからの反応が鈍く、上位との力差を感じるレースでした。',
      'リズムを崩したまま最後まで立て直せなかったのが敗因ですね。',
    ],
    advice: [
      'しっかり休ませて立て直し、基礎から鍛え直して次へ向かいましょう。',
      '一度休養を挟んで気力を取り戻し、得意な展開で立て直しましょう。',
      '次は休養を挟んで基礎能力を見直し、立て直しを図りましょう。',
    ],
  },
};

function lossFlowList(parts, style) {
  const byStyle = parts?.flowByStyle;
  if (byStyle) {
    if (Array.isArray(byStyle[style]) && byStyle[style].length) return byStyle[style];
    const front = style === '逃げ' || style === '先行';
    const closing = style === '差し' || style === '追込';
    if (front && Array.isArray(byStyle.front) && byStyle.front.length) return byStyle.front;
    if (closing && Array.isArray(byStyle.closing) && byStyle.closing.length) return byStyle.closing;
  }
  return parts?.flow || [];
}

function jockeyLossComment(res) {
  const safe = res || {};
  const pos = Math.max(2, Number(safe.pos) || 8);
  const race = safe.race || {};
  const gradeKey = String(safe.gradeKey || race.gradeKey || '').toLowerCase();
  const distance = Number(safe.distance ?? race.distance) || 1600;
  const rows = Array.isArray(safe.rows) ? safe.rows : [];
  const playerRow = rows.find((r) => r && r.isPlayer) || {};
  // Match trip wording to the instructed / actual running style, never the
  // horse's preferred (natural) style from the stable screen.
  const style = String(
    safe.actualStyle
    || playerRow.actualStyle
    || safe.requestedStyle
    || playerRow.requestedStyle
    || playerRow.style
    || '先行'
  );
  const rewards = safe.rewards || {};
  const gains = rewards.gains || {};
  const raceGrowthGains = rewards.raceGrowth?.gains || {};
  const stateStats = state?.stats || {};
  const stats = {};
  for (const m of STAT_META) {
    const cur = Number(stateStats[m.key]);
    const gain = (Number(gains[m.key]) || 0) + (Number(raceGrowthGains[m.key]) || 0);
    stats[m.key] = Number.isFinite(cur) ? Math.max(0, cur - gain) : 50;
  }
  const pickNumber = (value, fallback) => (
    value !== null && value !== undefined && Number.isFinite(Number(value)) ? Number(value) : fallback
  );
  const energyBefore = pickNumber(rewards.energyBefore, pickNumber(state?.energy, 70));
  const conditionBefore = pickNumber(rewards.conditionBefore, pickNumber(state?.condition, 70));
  const energyAfter = pickNumber(rewards.energyAfter, energyBefore);
  const conditionAfter = pickNumber(rewards.conditionAfter, conditionBefore);
  const live = safe.final || safe.arc || null;
  const trackCondition = resolveTrackCondition(
    safe.trackCondition ? { ...race, trackCondition: safe.trackCondition } : race
  );
  const dampOrWetTrack = trackCondition !== '良';
  const liveExhausted = !!(live && live.exhausted);
  const lateExhausted = !!(safe.trackExhausted || safe.lateExhausted);
  const exhausted = liveExhausted || lateExhausted;
  const trackExhausted = dampOrWetTrack && exhausted;
  const earlyWaste = Number(live?.earlyWaste) || 0;

  const ranked = STAT_META
    .map((m) => ({ key: m.key, value: stats[m.key] || 0 }))
    .sort((a, b) => a.value - b.value);
  const weakest = ranked[0] || { key: 'kick', value: 0 };
  const avgStat = ranked.reduce((sum, s) => sum + s.value, 0) / Math.max(1, ranked.length);

  const last3f = Number(playerRow.last3f);
  const last3fValues = rows.map((r) => Number(r?.last3f)).filter(Number.isFinite);
  const last3fRank = Number.isFinite(last3f) && last3fValues.length
    ? last3fValues.filter((v) => v < last3f - 0.001).length + 1
    : 0;
  const slowKick = last3fRank > 0 && last3fRank > Math.ceil(last3fValues.length / 2);
  const margin = Number(playerRow.margin);
  const narrowMargin = Number.isFinite(margin) && margin > 0 && margin < 0.42;
  const longRace = distance >= 2000;
  const sprintRace = distance <= 1400;
  const highGrade = ['g1', 'g2', 'arc', 'dubai'].includes(gradeKey);
  const frontStyle = style === '逃げ' || style === '先行';
  const closingStyle = style === '差し' || style === '追込';
  const lowEnergy = energyBefore <= 38 || energyAfter <= 25;
  const lowCondition = conditionBefore <= 38 || conditionAfter <= 28;
  const popularity = Number(playerRow.popularity) || 9;

  const scores = [];
  const addScore = (key, score) => { if (score > 0) scores.push({ key, score }); };

  // A relative weakness only becomes a defeat cause when the stat is actually
  // low, so strong horses are not blamed for their "least best" ability.
  const weakestBonus = (key) => (
    weakest.key === key && stats[key] <= 58 ? 20 + (58 - stats[key]) : 0
  );

  if (earlyWaste >= 0.35) addScore('early-push', 96);
  if (exhausted) addScore('stamina', 99);
  if (trackExhausted) addScore('track-stamina', 100);
  addScore('stamina',
    weakestBonus('stamina') +
    (longRace && stats.stamina <= 62 ? 20 + (62 - stats.stamina) : 0) +
    (stats.stamina <= 48 ? 28 + (48 - stats.stamina) * 1.2 : 0) +
    (frontStyle && longRace && stats.stamina <= 60 ? 10 : 0));
  addScore('kick',
    weakestBonus('kick') +
    (stats.kick <= 50 ? 24 + (50 - stats.kick) : 0) +
    (closingStyle && stats.kick <= 58 ? 16 : 0) +
    (slowKick ? 16 : 0));
  addScore('speed',
    weakestBonus('speed') +
    (stats.speed <= 50 ? 24 + (50 - stats.speed) : 0) +
    (sprintRace && stats.speed <= 62 ? 16 + (62 - stats.speed) * 0.5 : 0) +
    (slowKick && sprintRace ? 6 : 0));
  addScore('start',
    weakestBonus('start') +
    (stats.start <= 48 ? 24 + (48 - stats.start) : 0) +
    (frontStyle && stats.start <= 56 ? 14 + (56 - stats.start) * 0.4 : 0));
  addScore('grit',
    weakestBonus('grit') +
    (stats.grit <= 48 ? 22 + (48 - stats.grit) : 0) +
    ((pos <= 4 || narrowMargin) && stats.grit <= 58 ? 14 : 0));
  addScore('condition',
    (lowCondition ? 42 + Math.max(0, 42 - conditionBefore) * 0.9 : 0) +
    (lowEnergy ? 34 + Math.max(0, 38 - energyBefore) * 1.1 : 0));
  addScore('class',
    (highGrade ? Math.max(0, 72 - avgStat) * 1.6 + (pos >= 4 ? 16 : 0) : 0) +
    (popularity <= 2 && pos >= 4 ? 12 : 0));
  if (pos === 2) {
    if (safe.photoFinish) addScore('photo', 88);
    else addScore('close', 70 + (avgStat >= 66 ? 4 : 0));
  }
  if (pos === 3) addScore('close', 62 + (avgStat >= 66 ? 4 : 0));
  if (pos >= 4 && pos <= 5 && narrowMargin) addScore('close', 54);
  if (pos >= 4 && pos <= 5) addScore('pace', 30 + (narrowMargin ? 8 : 0));
  if (pos >= 6) addScore('big', 62 + (pos - 6) * 6 + (avgStat < 58 ? 12 : 0) + (highGrade ? 8 : 0));

  scores.sort((a, b) => b.score - a.score);
  const scoredKey = scores.length ? scores[0].key : 'close';
  // Late-race stamina exhaustion on a damp/wet track is a concrete race-day
  // cause, so it takes priority over generic pace mismatch wording.
  const factorKey = trackExhausted ? 'track-stamina' : scoredKey;
  const parts = JOCKEY_COMMENT_PARTS[factorKey] || JOCKEY_COMMENT_PARTS.close;
  const restNeeded = lowEnergy || lowCondition || energyAfter <= 30 || exhausted || pos >= 6;

  // Keep the description of the trip consistent with a heavy defeat.
  const flowKey = pos >= 6 && factorKey !== 'early-push' && factorKey !== 'track-stamina' ? 'big' : factorKey;
  const flowParts = JOCKEY_COMMENT_PARTS[flowKey] || parts;
  const flowList = lossFlowList(flowParts, style);
  let adviceList = parts.advice;
  if (restNeeded) {
    const restChoices = adviceList.filter((line) => /休|整え|立て直/.test(line));
    if (restChoices.length) adviceList = restChoices;
  }

  const base = `${safe.raceId || race.id || ''}:${safe.period || safe.monthIndex || ''}:${pos}:${state?.seed || 0}:${factorKey}`;
  const pick = (list, salt) => list[hashString(`${base}:${salt}`) % list.length];
  const text = `${pick(flowList, 'flow')}${pick(parts.analysis, 'analysis')}${pick(adviceList, 'advice')}`;
  return { tag: parts.tag, text };
}

function aptitudeRevealHTML(reveal) {
  if (!reveal || typeof reveal !== 'object') return '';
  const newly = Array.isArray(reveal.newlyRevealed) ? reveal.newlyRevealed : [];
  const ranGrade = reveal.ranGrade || '?';
  const ranLabel = reveal.ranCategoryLabel || '今回の距離';
  const reasonText = reveal.reason === 'ran'
    ? '今回走った距離区分の適性が判明しました。'
    : reveal.reason === 'observation'
      ? '既に判明していた距離を走り、厩舎の見立てで未開示の1区分が判明しました。'
      : '全ての距離適性が判明済みです。';
  const remainingHidden = DISTANCE_APTITUDES.filter((cat) => !state?.distanceRevealed?.[cat.id]).length;
  const rows = newly.map((item) => `<span class="arv-item ${aptitudeGradeClass(item.grade)}"><span class="arv-cat">${esc(item.label)}</span><b class="arv-grade">${esc(item.grade)}</b></span>`).join('');
  const ranRow = `<span class="arv-ran ${aptitudeGradeClass(ranGrade)}">今回の距離 <b>${esc(ranLabel)}</b><strong>${esc(ranGrade)}</strong></span>`;
  return `
            <div class="apt-reveal${newly.length ? '' : ' is-complete'}" aria-label="距離適性の開示">
              <div class="arv-head"><span class="arv-label">今回新しく判明した距離適性</span>${newly.length ? '<span class="arv-badge">NEW</span>' : ''}</div>
              <div class="arv-list">${rows || ranRow}</div>
              ${newly.length ? `<div class="arv-ran-wrap">${ranRow}</div>` : ''}
              <p class="arv-note">${esc(reasonText)}${remainingHidden > 0 ? ` 未開示は残り${remainingHidden}区分。` : ' 全4区分が開示されました。'}</p>
            </div>`;
}

// Race-day jockey comment card. Deterministically picks one natural line from
// several patterns based on grade, result, distance aptitude and horse state.
const JOCKEY_RACE_COMMENTS = {
  g1Win: [
    '大舞台を制するなんて、本当に誇らしいです！この馬ならクラシックや世界の舞台でも戦えるはずです。',
    'G1の歓喜は格別ですね。次はクラシック、そして世界の大舞台へ挑ませたいです。',
    '最高の舞台でこの走り、感無量です。この馬の未来が本当に楽しみです。',
  ],
  lowAptWin: [
    '距離は少し厳しかったですが、地力で押し切ってくれました。',
    '正直この距離は不安でしたが、能力の高さでねじ伏せてくれました。',
    '距離適性だけを見れば厳しかったのですが、力でカバーしてくれました。',
  ],
  excellentWin: [
    'この距離は本当に合っていますね。抜群の手応えでした。',
    '距離が合っている証拠ですね。道中から抜群の手応えでした。',
    'この距離は本当に合っていますね。直線の伸びが違いました。',
  ],
  goodWin: [
    'しっかり結果を出してくれました。次走もこの勢いでいきましょう。',
    'いい勝ち方でした。この調子なら次も楽しみです。',
    '勝利を掴んでくれました。さらに良くなる余地を感じます。',
  ],
  lowAptLossLong: [
    '少し距離が長かったかもしれません。次はもう少し短い距離も試してみたいです。',
    '今日は距離が長かったですね。もう少し短いところの方が合いそうです。',
  ],
  lowAptLossShort: [
    '少し距離が短かったかもしれません。次はもう少し長い距離も試してみたいです。',
    '今日は距離が短かったですね。ゆったり運べる距離の方が合いそうです。',
  ],
  lowAptLoss: [
    '距離が合わなかったかもしれません。次は別の距離も試してみましょう。',
    '今日は距離がかみ合いませんでした。条件を変えて挑戦したいですね。',
  ],
  lossTired: [
    '疲れが残っているので、まずはしっかり休ませてあげましょう。次はもっとやれるはずです。',
    '今日は状態面が整い切っていませんでした。休ませてあげればまだ成長の余地があります。',
  ],
  lossNarrow: [
    'あと一歩の内容でした。次はもっとやれるはずです。',
    '勝ちに近い走りはできています。まだ成長の余地がありますよ。',
  ],
  lossFine: [
    '次はもっとやれるはずです。立て直して頑張りましょう。',
    'まだ成長の余地があります。次走に期待しましょう。',
    '今日は結果につながりませんでしたが、能力は感じます。次はもっとやれるはずです。',
  ],
};

function jockeyRaceComment(res) {
  const safe = res || {};
  const race = safe.race || getRaceById(safe.raceId) || {};
  const pos = Math.max(1, Number(safe.pos) || 8);
  const isWin = pos === 1;
  const distance = Number(safe.distance ?? race.distance) || 1600;
  const category = getDistanceCategory(distance);
  const aptMap = state?.distanceAptitude && typeof state.distanceAptitude === 'object' ? state.distanceAptitude : {};
  const grade = aptMap[category.id] || '?';
  const lowAptitude = grade === '×' || grade === '△';
  const gradeKey = String(safe.gradeKey || race.gradeKey || '').toLowerCase();
  const raceText = [race.name, race.nameEn, safe.raceName, safe.nameEn].filter(Boolean).join(' ');
  const isG1 = ['g1', 'arc', 'dubai', 'bc'].includes(gradeKey)
    || race.id === 'arc' || race.id === 'dubai'
    || /^(GI|G1)$/i.test(String(race.grade || '').trim())
    || /エトワール大賞|アラビアンワールドカップ|ETOILE GRAND PRIX|ARABIAN WORLD CUP/i.test(raceText);
  const rows = Array.isArray(safe.rows) ? safe.rows : [];
  const playerRow = rows.find((row) => row && row.isPlayer) || {};
  const jockeyId = safe.jockeyId || playerRow.jockeyId || state?.horse?.jockeyId || DEFAULT_JOCKEY_ID;
  const jockey = getJockeyById(jockeyId);
  const jockeyName = String(safe.jockeyName || playerRow.jockey || jockey.name || JOCKEY).trim().replace(/\s*騎手$/, '');
  const rewards = safe.rewards && typeof safe.rewards === 'object' ? safe.rewards : {};
  const energyAfter = Number.isFinite(Number(rewards.energyAfter)) ? Number(rewards.energyAfter) : Number(state?.energy ?? 100);
  const conditionAfter = Number.isFinite(Number(rewards.conditionAfter)) ? Number(rewards.conditionAfter) : Number(state?.condition ?? 100);
  const margin = Number(playerRow.margin);
  const narrow = pos === 2 || !!safe.photoFinish || (pos === 3 && Number.isFinite(margin) && margin > 0 && margin < 0.4);

  let kind = 'goodWin';
  let tag = '勝利';
  if (isWin) {
    if (isG1) {
      kind = 'g1Win';
      tag = 'G1制覇 ／ 大舞台の歓喜';
    } else if (lowAptitude) {
      kind = 'lowAptWin';
      tag = `距離適性 ${grade} ／ 地力で押し切り`;
    } else if (grade === '◎') {
      kind = 'excellentWin';
      tag = '距離適性 ◎ ／ ベストの舞台';
    } else if (grade === '○') {
      tag = '距離適性 ○ ／ 好走';
    }
  } else if (lowAptitude) {
    const best = DISTANCE_APTITUDES.find((d) => aptMap[d.id] === '◎')
      || DISTANCE_APTITUDES.find((d) => aptMap[d.id] === '○');
    const raceIndex = DISTANCE_APTITUDES.findIndex((d) => d.id === category.id);
    const bestIndex = best ? DISTANCE_APTITUDES.findIndex((d) => d.id === best.id) : -1;
    if (bestIndex >= 0 && raceIndex !== bestIndex) {
      if (raceIndex > bestIndex) {
        kind = 'lowAptLossLong';
        tag = `距離適性 ${grade} ／ 距離が長め`;
      } else {
        kind = 'lowAptLossShort';
        tag = `距離適性 ${grade} ／ 距離が短め`;
      }
    } else {
      kind = 'lowAptLoss';
      tag = `距離適性 ${grade} ／ 次走へのヒント`;
    }
  } else if (energyAfter <= 35 || conditionAfter <= 35) {
    kind = 'lossTired';
    tag = '状態面 ／ 次走へのヒント';
  } else if (narrow) {
    kind = 'lossNarrow';
    tag = 'あと一歩 ／ 次走へのヒント';
  } else {
    kind = 'lossFine';
    tag = '次走へのヒント';
  }

  const outcome = isWin ? 'win' : pos <= 5 ? 'place' : 'loss';
  const list = JOCKEY_RACE_COMMENTS[kind] || JOCKEY_RACE_COMMENTS.lossFine;
  const seed = `${safe.raceId || race.id || ''}:${safe.period || safe.monthIndex || ''}:${pos}:${state?.seed || 0}:${kind}:${jockeyId}`;
  const hash = hashString(seed);
  const text = jockeyResultComment(jockeyId, outcome, hash) || list[hash % list.length];
  return { tag, text, kind, jockeyName, outcome };
}

function renderResult() {
  const res = ui.result;
  if (!res) { ui.screen = 'stable'; return renderStable(); }
  const route = stateRoute();
  const race = res.race || getRaceById(res.raceId);
  const pos = res.pos;
  const isWin = pos === 1;
  const isFinal = race.id === route.finalId;
  const isQualifier = race.id === route.qualifierId;
  const heroCls = isWin ? 'is-win' : pos <= 3 ? 'is-place' : 'is-loss';
  const playerRow = res.rows.find((r) => r.isPlayer) || res.rows[res.rows.length - 1];
  const kicker = `${res.period || periodLabel(stateMonthIndex(state))} ／ ${isFinal ? route.finalNameEn : race.nameEn}`;
  const title = isWin
    ? (isFinal ? '世界の頂点に立つ' : isQualifier ? (route.id === 'ダート' ? '砂の頂点へ' : '蒼穹の頂点へ') : '勝利を掴む')
    : pos <= 3 ? '掲示板を確保' : '次へ向けて';
  const podium = res.rows.slice(0, 3).map((row) => `
    <div class="podium-card${row.isPlayer ? ' is-player' : ''}">
      <span class="pc-pos">${row.rank}</span>
      <span class="pc-silk">${silkSVG(row.silks)}</span>
      <div class="pc-info">
        <div class="pc-name">${gearBadgeHTML(row.gearId, row.gearFirstBlinker)}${esc(row.name)}</div>
        <div class="pc-sub">${row.invitedJockey ? '<span class="invited-jockey-chip">招待</span>' : ''}${esc(row.jockey)} ／ ${esc(resultRaceStyleLabel(row))}</div>
      </div>
    </div>`).join('');
  const fullRows = res.rows.map((row) => `
    <div class="res-row${row.isPlayer ? ' is-player' : ''}${row.rank === 1 ? ' is-p1' : ''}">
      <span class="rr-pos">${row.rank}</span>
      <span class="num-badge" style="width:26px;height:26px;font-size:15px">${row.num}</span>
      <span class="rr-silk">${silkSVG(row.silks)}</span>
      <div class="rr-main">
        <div class="rr-name">${gearBadgeHTML(row.gearId, row.gearFirstBlinker)}${esc(row.name)}${row.isPlayer ? '<span class="you-tag">あなた</span>' : ''}${row.invitedJockey ? '<span class="invited-jockey-chip" title="ワールドスター騎手招待">招待騎手</span>' : ''}</div>
        <div class="rr-sub">${esc(row.jockey)} ／ ${esc(resultRaceStyleLabel(row))} ／ ${row.popularity}番人気</div>
      </div>
      <span class="rr-time">${formatTime(row.time)}</span>
      <span class="rr-margin">${row.rank === 1 ? '—' : marginLabel(row.margin)}</span>
      <span class="rr-last">${formatLast3f(row.last3f)}</span>
      <span class="rr-odds">${row.odds.toFixed(1)}</span>
    </div>`).join('');
  const rawRewards = res.rewards && typeof res.rewards === 'object' ? res.rewards : {};
  const rewards = {
    ...rawRewards,
    prize: Number.isFinite(Number(rawRewards.prize)) ? Number(rawRewards.prize) : 0,
    gains: rawRewards.gains && typeof rawRewards.gains === 'object' ? rawRewards.gains : {},
    energyAfter: Number.isFinite(Number(rawRewards.energyAfter)) ? Number(rawRewards.energyAfter) : state.energy,
    conditionAfter: Number.isFinite(Number(rawRewards.conditionAfter)) ? Number(rawRewards.conditionAfter) : state.condition,
  };
  const rawRaceGrowth = rawRewards.raceGrowth && typeof rawRewards.raceGrowth === 'object' ? rawRewards.raceGrowth : null;
  const raceGrowth = rawRaceGrowth ? {
    ...rawRaceGrowth,
    gains: rawRaceGrowth.gains && typeof rawRaceGrowth.gains === 'object' ? rawRaceGrowth.gains : {},
    strongBonus: !!rawRaceGrowth.strongBonus,
    victoryBonus: !!rawRaceGrowth.victoryBonus,
    conditionBonus: Number.isFinite(Number(rawRaceGrowth.conditionBonus)) ? Number(rawRaceGrowth.conditionBonus) : 0,
    growthRate: Number.isFinite(Number(rawRaceGrowth.growthRate)) ? Number(rawRaceGrowth.growthRate) : 1,
    growthStatus: typeof rawRaceGrowth.growthStatus === 'string' ? rawRaceGrowth.growthStatus : '',
    message: typeof rawRaceGrowth.message === 'string' ? rawRaceGrowth.message : '',
  } : null;
  const persistentData = ensurePersistent();
  const prizeMan = Number.isFinite(res.prizeMan) ? res.prizeMan : prizeFundsFor(race, pos);
  const fundsAfter = Number.isFinite(res.fundsAfter) ? res.fundsAfter : persistentData.funds;
  const prizeClass = GRADE_LABEL[race.gradeKey] || race.grade || '';
  // Unified growth display: new results record every stat gain in raceGrowth.
  // Pre-raceGrowth saves only had rewards.gains, so show those once instead.
  const legacyGains = rewards.gains || {};
  const raceGrowthGains = raceGrowth?.gains || {};
  const hasRaceGrowthGains = Object.values(raceGrowthGains).some((v) => Number(v) > 0);
  const hasLegacyGains = Object.values(legacyGains).some((v) => Number(v) > 0);
  const displayGrowth = raceGrowth
    ? { ...raceGrowth, gains: hasRaceGrowthGains || !hasLegacyGains ? raceGrowthGains : legacyGains }
    : {
      gains: legacyGains, strongBonus: false, victoryBonus: false, conditionBonus: 0,
      growthRate: 1, growthStatus: '', message: '',
    };
  const totalXp = Object.values(displayGrowth.gains || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const raceGrowthChips = Object.entries(displayGrowth.gains || {})
    .filter(([, v]) => Number(v) > 0)
    .map(([k, v]) => {
      const meta = STAT_META.find((m) => m.key === k) || { short: k.slice(0, 1) };
      return `<span class="gain-chip is-gold"><i>${esc(meta.short)}</i>+${v}</span>`;
    }).join('');
  const raceGrowthBadges = `${displayGrowth.victoryBonus ? '<span class="rg-badge is-win">勝利ボーナス</span>' : ''}${displayGrowth.strongBonus ? '<span class="rg-badge is-strong">強敵ボーナス</span>' : ''}`;
  const raceGrowthHTML = `
            <div class="race-growth${displayGrowth.strongBonus ? ' is-strong' : ''}" aria-label="レース後の実戦成長">
              <div class="rg-head"><span class="rg-label">実戦成長</span>${raceGrowthBadges}</div>
              ${displayGrowth.message ? `<p class="rg-message${displayGrowth.strongBonus ? ' is-strong' : ''}">${esc(displayGrowth.message)}</p>` : ''}
              <div class="gain-chips rg-chips">
                ${raceGrowthChips || '<span class="gain-chip is-max"><i>経</i>実戦成長なし</span>'}
                ${displayGrowth.conditionBonus > 0 ? `<span class="gain-chip is-rest"><i>気</i>+${displayGrowth.conditionBonus}</span>` : ''}
              </div>
              <small class="rg-note">成長曲線 ×${displayGrowth.growthRate.toFixed(2)}${displayGrowth.growthStatus ? `（${displayGrowth.growthStatus}）` : ''} ／ 走った距離と勝敗に応じて成長</small>
            </div>`;
  const tripleCrown = res.tripleCrown && typeof res.tripleCrown === 'object'
    ? {
      label: typeof res.tripleCrown.label === 'string'
        ? res.tripleCrown.label
        : (TRIPLE_CROWN_SERIES[res.tripleCrown.seriesId]?.label || '三冠'),
      prize: Number.isFinite(Number(res.tripleCrown.prize)) ? Number(res.tripleCrown.prize) : TRIPLE_CROWN_REWARD,
    }
    : null;
  const tripleCrownHTML = tripleCrown ? `
            <section class="mucha-buri-result" aria-label="三冠達成">
              <div class="mbr-head"><span>TRIPLE CROWN</span><b>${esc(tripleCrown.label)}</b></div>
              <p><b>${esc(tripleCrown.label)}達成！ 三冠報奨金 ${esc(formatMoney(tripleCrown.prize))}を獲得</b></p>
              <small>同じキャリア内の三冠報奨金は一度のみ付与されます。</small>
            </section>` : '';
  const summerSprint = res.summerSprint && typeof res.summerSprint === 'object'
    ? {
      pointsEarned: Math.max(0, Math.floor(Number(res.summerSprint.pointsEarned) || 0)),
      points: Math.max(0, Math.floor(Number(res.summerSprint.points) || 0)),
      wins: Math.max(0, Math.floor(Number(res.summerSprint.wins) || 0)),
      minPoints: Math.max(1, Math.floor(Number(res.summerSprint.minPoints) || SUMMER_SPRINT_MIN_POINTS)),
      minWins: Math.max(1, Math.floor(Number(res.summerSprint.minWins) || SUMMER_SPRINT_MIN_WINS)),
      champion: res.summerSprint.champion === true,
      reward: Number.isFinite(Number(res.summerSprint.achievement?.reward))
        ? Number(res.summerSprint.achievement.reward)
        : SUMMER_SPRINT_REWARD,
    }
    : null;
  const summerSprintHTML = summerSprint ? `
            <section class="mucha-buri-result summer-sprint-result${summerSprint.champion ? ' is-champion' : ''}" aria-label="サマースプリントシリーズ">
              <div class="mbr-head"><span>SUMMER SPRINT SERIES</span><b>${esc(summerSprint.champion ? SUMMER_SPRINT_SERIES.championLabel : 'サマースプリントシリーズ')}</b></div>
              <p>対象レース ${esc(String(summerSprint.pointsEarned))}pt獲得 ／ 今年度累計 <b>${esc(String(summerSprint.points))}pt・${esc(String(summerSprint.wins))}勝</b></p>
              ${summerSprint.champion
                ? `<p><b>${esc(SUMMER_SPRINT_SERIES.championLabel)}達成！ 報奨金 ${esc(formatMoney(summerSprint.reward))}を獲得</b></p><small>報奨金は同一年内で一度のみ付与されます。</small>`
                : `<small>シリーズ条件：${esc(String(summerSprint.minWins))}勝以上 かつ ${esc(String(summerSprint.minPoints))}pt以上（1着10・2着6・3着4・4着3・5着2・6着以下1）</small>`}
            </section>` : '';
  const trainerEventHTML = res.trainerEvent ? `
            <section class="mucha-buri-result" aria-label="調教師・特別挑戦ローテ結果">
              <div class="mbr-head"><span>調教師・特別コメント</span><b>双海 湊 ／ 特別挑戦ローテ</b></div>
              <p>「${esc(res.trainerEvent.comment)}」</p>
              ${res.trainerEvent.reward ? `<div class="mbr-reward"><b>${res.trainerEvent.reward.sweep ? '連勝・制覇ボーナス' : '連続挑戦ボーナス'}</b><span>能力成長 ${Object.entries(res.trainerEvent.reward.gains).map(([key, value]) => `${STAT_META.find((item) => item.key === key)?.short || key}+${value}`).join(' ／ ')}</span><span>コンディション +${res.trainerEvent.reward.sweep ? 15 : 10} ／ 追加賞金 ${esc(formatMoney(res.trainerEvent.reward.prize))}</span></div>` : '<small>今回は追加報酬なし。挑戦した経験は次につながります。</small>'}
            </section>` : '';
  const aptitudeReveal = rawRewards.aptitudeReveal && typeof rawRewards.aptitudeReveal === 'object'
    ? rawRewards.aptitudeReveal
    : null;
  const aptitudeRevealBlock = aptitudeRevealHTML(aptitudeReveal);

  let actions = '';
  let inviteCallout = '';
  if (res.invitationUnlockedNow) {
    const finalRace = getRaceById(route.finalId);
    const flag = route.id === 'ダート'
      ? '<div class="uae-flag" aria-hidden="true"><i></i><i></i><i></i></div>'
      : '<div class="tricolor" aria-hidden="true"><i></i><i></i><i></i></div>';
    inviteCallout = `
      <div class="invite-callout${route.id === 'ダート' ? ' is-dubai' : ''}">
        ${flag}
        <p class="ic-eyebrow">OFFICIAL INVITATION ／ ${esc(route.invitationBy)}</p>
        <h3>${esc(route.finalName)}への招待</h3>
        <p>${esc(route.qualifierName)}制覇おめでとうございます。<b>${route.finalMinAge}〜${route.finalMaxAge}歳 ${route.finalMonth}月</b>に開催される${esc(route.finalName)}（GI・${raceSurface(finalRace)}${finalRace.distance}m）へ正式に招待します。招待は毎年の開催月まで有効です。</p>
      </div>`;
    actions = `
      <button type="button" class="btn btn-gold btn-lg" data-action="go-invite">招待状を読む ${ICON.arrow}</button>
      <button type="button" class="btn btn-outline" data-action="go-stable">翌月へ進む</button>`;
  } else if (state.finished) {
    actions = `<button type="button" class="btn btn-gold btn-lg" data-action="go-ending">${state.autoRetired ? 'キャリアを振り返る' : '引退してキャリアを振り返る'} ${ICON.arrow}</button>`;
  } else {
    actions = `<button type="button" class="btn btn-gold btn-lg" data-action="go-stable">次月へ進む ${ICON.arrow}</button>`;
  }

  const jockeyComment = jockeyRaceComment(res);
  const lossAnalysis = isWin ? null : jockeyLossComment(res);
  const resultGearId = isValidGearId(res.gearId) ? String(res.gearId) : DEFAULT_GEAR_ID;
  const resultGear = getGear(resultGearId);
  const resultFirstBlinker = !!res.gearFirstBlinker;
  const resultGearMemo = res.gearMemo || gearMemoLine({
    gearId: resultGearId,
    firstBlinker: resultFirstBlinker,
    race,
    tactic: res.tactic,
    pos,
  });
  const resultTrackMemo = typeof res.trackMemo === 'string'
    ? res.trackMemo
    : trackPostRaceMemo({
      race,
      pos,
      exhausted: !!(res.final?.exhausted || res.arc?.exhausted || res.trackExhausted),
      closingStyle: ['差し', '追込'].includes(String(res.actualStyle || playerRow.style || '')),
    });
  const resultWeatherRace = {
    ...race,
    weather: res.weather || race.weather,
    trackCondition: res.trackCondition || race.trackCondition,
  };
  const live = res.final || res.arc;
  const fatigue = Number.isFinite(rewards.fatigue) ? Math.max(0, Math.round(rewards.fatigue)) : null;
  const fatigueMultValue = state?.horse?.breedingEffects?.fatigueMult;
  const fatigueMult = Number.isFinite(fatigueMultValue) ? fatigueMultValue : 1;
  let fatigueComment = '';
  let fatigueCommentColor = '';
  if (fatigue !== null && fatigueMult >= 1.25 && fatigue >= 28) {
    fatigueComment = '激しい消耗。濃い血ゆえか疲れが残りやすい様子…';
    fatigueCommentColor = '#b42318';
  } else if (fatigue !== null && fatigue >= 28) {
    fatigueComment = 'かなり消耗した様子。次走前にしっかり休ませたい';
    fatigueCommentColor = '#c26716';
  } else if (fatigue !== null && fatigueMult <= 0.90 && fatigue <= 22) {
    fatigueComment = 'ケロッとした表情。丈夫な体質が光る！';
    fatigueCommentColor = '#56813b';
  }
  const arcExtra = live ? `
    <div class="pc-stat-grid" style="margin-top:8px">
      <div class="pc-stat"><span>スタミナ残量</span><b>${Math.round(live.staminaLeft)}</b></div>
      <div class="pc-stat"><span>早仕掛け時間</span><b>${live.earlyWaste.toFixed(1)}s</b></div>
    </div>` : '';

  return `
  <div class="screen screen--paper">
    <div class="container">
      <section class="result-hero ${heroCls} grade-${race.gradeKey}">
        <div class="res-hero-inner">
          <div class="res-pos">
            <span class="res-pos-num">${pos}</span>
            <span class="res-pos-label">着</span>
          </div>
          <div class="res-headline">
            <p class="res-kicker">${esc(kicker)}</p>
            <h2 class="res-title">${esc(title)}</h2>
            <div class="res-race">${gradeBadge(race)}<span class="res-venue">${esc(raceVenueShort(race))}</span><b>${esc(race.name)}</b><span>${raceSurface(race)} ${race.distance}m ／ ${esc(race.course)}</span><span class="res-track-badge"><i>馬場状態</i>${weatherBadgeHTML(resultWeatherRace)}</span>${res.photoFinish ? '<span class="photo-chip">PHOTO FINISH</span>' : ''}</div>
            <div class="res-time">
              <div><span>タイム</span><b>${formatTime(res.time)}</b></div>
              <div><span>上がり3F</span><b>${formatLast3f(res.last3f)}</b></div>
              <div><span>着差</span><b>${pos === 1 ? '—' : marginLabel(playerRow.margin)}</b></div>
              <div><span>人気</span><b>${playerRow.popularity}番</b></div>
            </div>
          </div>
        </div>
      </section>

      <div class="result-grid">
        <div class="result-main">
          <div class="podium">${podium}</div>
          <section class="panel full-result" aria-label="全着順">
            <div class="res-row res-head-row">
              <span>着順</span><span>馬番</span><span>服</span><span>馬名 ／ 騎手</span><span style="text-align:right">タイム</span><span style="text-align:right">着差</span><span style="text-align:right">上がり</span><span style="text-align:right">単勝</span>
            </div>
            ${fullRows}
          </section>
        </div>
        <aside class="result-side">
          <section class="panel player-card">
            <h3>愛馬の成長</h3>
            <div class="result-prize" aria-label="賞金と所持金">
              <div class="rp-cell is-earned">
                <span>獲得賞金</span>
                <b>+${esc(formatFunds(prizeMan))}</b>
                <small>${esc(prizeClass)} ／ ${pos <= 5 ? `${pos}着` : '6着以下・賞金対象外'}</small>
              </div>
              <div class="rp-cell is-total">
                <span>現在の所持金</span>
                <b>${esc(formatFunds(fundsAfter))}</b>
                <small>次回の周回へ引き継ぎ</small>
              </div>
            </div>
            <div class="pc-stat-grid">
              <div class="pc-stat"><span>成長合計</span><b>+${totalXp}</b></div>
              <div class="pc-stat"><span>体力 ／ 消耗</span><b>${Math.round(rewards.energyAfter)}${fatigue !== null ? ` <small>（-${fatigue}）</small>` : ''}</b></div>
              <div class="pc-stat"><span>気合</span><b>${Math.round(rewards.conditionAfter)}</b></div>
              <div class="pc-stat"><span>通算賞金</span><b>${esc(formatMoney(state.money))}</b></div>
            </div>
            ${fatigueComment ? `<p role="status" style="margin:8px 0 0;color:${fatigueCommentColor};font-weight:600">${esc(fatigueComment)}</p>` : ''}
            ${arcExtra}
            ${raceGrowthHTML}
            ${tripleCrownHTML}
            ${summerSprintHTML}
            ${trainerEventHTML}
            ${aptitudeRevealBlock}
          </section>
          ${jockeyComment ? `
          <section class="jockey-comment${isWin ? ' is-win' : ' is-loss'}" aria-label="騎手コメント">
            <div class="jc-head"><span class="jc-label">騎手コメント</span><span class="jc-name">${esc(jockeyComment.jockeyName)} 騎手</span></div>
            <p class="jc-tag">${esc(jockeyComment.tag)}</p>
            <p class="jc-text">「${esc(jockeyComment.text)}」</p>
            <div class="jc-tactic-log">
              <div class="jc-tactic-head"><span>作戦メモ</span>${resultTrackBadgeHTML(resultWeatherRace)}</div>
              <b>${esc(res.jockeyTacticLabel || '')}</b>
              ${resultTrackMemo ? `<p class="jc-track-log"><strong>馬場メモ：</strong>${esc(resultTrackMemo)}</p>` : ''}
              ${res.styleNote ? `<p class="jc-actual-style"><strong>実走：${esc(res.actualStyle || '')}</strong> ${esc(res.styleNote)}</p>` : ''}
              ${res.jockeyNote ? `<p>${esc(res.jockeyNote)}</p>` : ''}
              ${res.gateMemo ? `<p class="jc-gate-log"><strong>ゲート：</strong>${esc(res.gateMemo)}</p>` : ''}
              <p class="jc-gear-log"><strong>馬具：${esc(resultGear.name)}</strong>${gearBadgeHTML(resultGearId, resultFirstBlinker)} ${esc(resultGearMemo)}</p>
            </div>
            ${lossAnalysis ? `<details class="jc-analysis"><summary>詳しい敗因分析</summary><p class="jc-analysis-tag">敗因メモ：${esc(lossAnalysis.tag)}</p><p class="jc-analysis-text">${esc(lossAnalysis.text)}</p></details>` : ''}
          </section>` : ''}
          ${inviteCallout}
          <div class="next-actions">${actions}</div>
        </aside>
      </div>
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Invitation screen (qualifier / G1 win -> annual overseas final)
// ---------------------------------------------------------------------------
function renderInvite() {
  if (!state) { ui.screen = 'title'; return renderTitle(); }
  const route = stateRoute();
  const race = getRaceById(route.finalId);
  const isDirt = route.id === 'ダート';
  const rivals = race.rivals.map((r) => `
    <div class="ir-rival">
      <span class="silk-box">${silkSVG(r.silks)}</span>
      <b>${esc(r.name)}</b>
      <small>${esc(r.style)} ／ ${esc(r.jockey)}</small>
    </div>`).join('');
  const firstPrize = getRaceFirstPrize(race);
  return `
  <div class="screen screen--dark">
    <div class="container invite-screen">
      <div class="invite-letter${isDirt ? ' is-dubai' : ''}">
        <p class="invite-eyebrow">OFFICIAL INVITATION ／ ${esc(route.finalNameEn)}</p>
        <h2 class="invite-title">${esc(route.finalName)}への招待</h2>
        <p class="invite-sub">${esc(route.venueEn)}</p>
        <p class="invite-text">${esc(route.qualifierName)}（GI）を制した<b>${esc(state.horse.name)}</b>陣営へ。<br>貴馬の輝かしい成績を称え、<b>${route.finalMinAge}〜${route.finalMaxAge}歳 ${route.finalMonth}月</b>に${esc(route.venue)}で行われる<b>${esc(route.finalName)}（GI・${raceSurface(race)}${race.distance}m）</b>への出走を正式に招待いたします。</p>
        <div class="invite-divider"></div>
        <div class="invite-race">
          ${gradeBadge(race)}
          <div>
            <div class="ir-name">${esc(race.name)}</div>
            <div class="ir-en">${esc(race.nameEn)}</div>
          </div>
        </div>
        <div class="ir-meta">
          <span>距離<b>${raceSurface(race)} ${race.distance}m</b></span>
          <span>条件<b>${route.finalMinAge}〜${route.finalMaxAge}歳 ／ ${route.finalMonth}月</b></span>
          <span>コース<b>${esc(race.course)}</b></span>
          <span>発走<b>${esc(race.postTime)}</b></span>
          <span>1着賞金<b>${esc(formatMoney(firstPrize))}</b></span>
        </div>
        <div class="invite-rivals">
          <h3>${esc(route.rivalsHeading)}</h3>
          <div class="ir-list">${rivals}</div>
        </div>
        <div class="invite-actions">
          <button type="button" class="btn btn-gold btn-lg" data-action="go-stable">カレンダーへ戻る ${ICON.arrow}</button>
          <span class="invite-note">招待は${route.finalMinAge}〜${route.finalMaxAge}歳の毎年${route.finalMonth}月に有効です。<br>開催月に${esc(route.finalName)}が待っています。レースでは SPACE ／ PUSH 長押しで仕掛けます。</span>
        </div>
      </div>
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Ending screen
// ---------------------------------------------------------------------------
function renderEnding() {
  if (!state) { ui.screen = 'title'; return renderTitle(); }
  const route = stateRoute();
  const isDirt = route.id === 'ダート';
  const retiredPeriod = state.retiredPeriod || periodLabel(stateMonthIndex(state));
  const won = (id) => state.titles.includes(id) || state.races.some((r) => r.raceId === id && r.pos === 1);
  const hasQualifier = won(route.qualifierId);
  const hasFinal = won(route.finalId);
  const juvenileId = isDirt ? 'seisou-dirt' : 'seisou-juvenile';
  const hasJuvenile = won(juvenileId);
  const prepId = isDirt ? 'sokyu-dirt-kinen' : 'sokyu-kinen';
  const hasPrep = won(prepId);
  const achievedTripleCrowns = new Set([
    ...(Array.isArray(state.tripleCrowns) ? state.tripleCrowns : []),
    ...completedTripleCrownSeriesIds(state.titles),
  ]);
  const summerSprintAchievements = Array.isArray(state.summerSprint?.achievements)
    ? state.summerSprint.achievements.filter((item) => item && typeof item === 'object')
    : [];
  const races = state.races.length;
  const wins = state.races.filter((r) => r.pos === 1).length;
  const sireName = state.breeding?.sireName || '—';
  const damName = state.breeding?.damName || '—';
  const title = hasFinal
    ? (isDirt ? '砂漠の頂点へ' : '世界の頂点へ')
    : hasQualifier
      ? (isDirt ? '砂の頂点へ' : '蒼穹の頂点へ')
      : `${retiredPeriod}の終わり`;
  const sub = hasFinal
    ? (isDirt
      ? `世界の強豪を砂漠で退け、${state.horse.name}はアラビアンワールドカップの頂点に立った。父${sireName}、母${damName}の血が、世界の舞台で花開いた。`
      : `欧州の強豪を退け、${state.horse.name}はエトワール大賞の頂点に立った。父${sireName}、母${damName}の血が、世界の舞台で花開いた。`)
    : hasQualifier
      ? `${route.qualifierName}を制した${state.horse.name}。${route.finalName}の頂点はわずかに届かなかったが、その走りは多くの人々の記憶に刻まれた。`
      : `勝利の喜びも悔しさも、すべてが${state.horse.name}を強くした。${retiredPeriod}までの歩みは、次の世代へと受け継がれる。`;
  let evalLabel = '健闘';
  if (hasFinal) evalLabel = '世界制覇';
  else if (hasQualifier) evalLabel = '国内頂点';
  else if (hasJuvenile) evalLabel = '重賞ウィナー';
  else if (wins >= 2) evalLabel = '重賞級';
  else if (wins >= 1) evalLabel = '初勝利';
  const medals = `
    <div class="title-medal${hasQualifier ? '' : ' is-locked'}">
      <span class="tm-icon">${ICON.trophy}</span>
      <span class="tm-text"><b>${esc(route.qualifierName)}</b><small>${hasQualifier ? `${isDirt ? 'DIRT ' : ''}GI WINNER` : 'NOT WON'}</small></span>
    </div>
    <div class="title-medal${hasFinal ? '' : ' is-locked'}">
      <span class="tm-icon">${ICON.trophy}</span>
      <span class="tm-text"><b>${esc(route.finalName)}</b><small>${hasFinal ? 'GI WINNER' : 'NOT WON'}</small></span>
    </div>
    <div class="title-medal${hasJuvenile ? '' : ' is-locked'}">
      <span class="tm-icon">${ICON.trophy}</span>
      <span class="tm-text"><b>${isDirt ? '星霜ジュベナイルダート' : '星霜ジュベナイルS'}</b><small>${hasJuvenile ? (isDirt ? '2歳GII WINNER' : '2歳GI WINNER') : 'NOT WON'}</small></span>
    </div>
    <div class="title-medal${hasPrep ? '' : ' is-locked'}">
      <span class="tm-icon">${ICON.trophy}</span>
      <span class="tm-text"><b>${isDirt ? '蒼穹ダート記念' : '蒼穹記念'}</b><small>${hasPrep ? 'GII WINNER' : 'NOT WON'}</small></span>
    </div>
    ${Object.values(TRIPLE_CROWN_SERIES).map((series) => {
      const achieved = achievedTripleCrowns.has(series.id);
      return `
    <div class="title-medal${achieved ? '' : ' is-locked'}">
      <span class="tm-icon">${ICON.trophy}</span>
      <span class="tm-text"><b>${esc(series.label)}</b><small>${achieved ? 'TRIPLE CROWN' : 'NOT ACHIEVED'}</small></span>
    </div>`;
    }).join('')}
    ${summerSprintAchievements.length
      ? summerSprintAchievements.map((achievement) => {
        const yearText = achievement.period || achievement.yearLabel || (achievement.year != null ? `${achievement.year}歳` : '');
        return `
    <div class="title-medal">
      <span class="tm-icon">${ICON.medal}</span>
      <span class="tm-text"><b>${esc(SUMMER_SPRINT_SERIES.championLabel)}${yearText ? `（${esc(String(yearText))}）` : ''}</b><small>SUMMER SPRINT CHAMPION</small></span>
    </div>`;
      }).join('')
      : `
    <div class="title-medal is-locked">
      <span class="tm-icon">${ICON.medal}</span>
      <span class="tm-text"><b>${esc(SUMMER_SPRINT_SERIES.championLabel)}</b><small>NOT ACHIEVED</small></span>
    </div>`}`;
  const sorted = [...state.races].sort((a, b) => raceEntryMonthIndex(a) - raceEntryMonthIndex(b));
  const history = sorted.length
    ? sorted.map((r) => {
      const mp = raceEntryMonthIndex(r);
      const whenLabel = r.period || (r.month ? `${r.age}歳${r.month}月` : periodLabel(mp));
      const newlyApt = Array.isArray(r.rewards?.aptitudeReveal?.newlyRevealed)
        ? r.rewards.aptitudeReveal.newlyRevealed
        : [];
      const aptHistory = newlyApt.length
        ? `<small class="hr-apt">距離適性判明: ${newlyApt.map((item) => `${esc(item.label)}${esc(item.grade)}`).join('・')}</small>`
        : '';
      return `
      <div class="history-row${r.pos === 1 ? ' is-won' : ''}">
        <span class="hr-week">${esc(whenLabel)}</span>
        <span class="hr-grade">${gradeBadge({ gradeKey: r.gradeKey, grade: r.grade })}</span>
        <span class="hr-race"><b>${esc(r.raceName)}</b><small>${esc(r.course)} ${esc(r.surface || '芝')}${r.distance}m</small>${aptHistory}</span>
        <span class="hr-pos">${r.pos}着</span>
        <span class="rr-margin">${r.pos === 1 ? '—' : marginLabel(r.margin)}</span>
        <span class="hr-time">${formatTime(r.time)}</span>
        <span class="hr-money">${r.rewards?.prize ? formatMoney(r.rewards.prize) : '—'}</span>
      </div>`; }).join('')
    : '<p class="preview-note">出走したレースはありませんでした。</p>';
  const statRows = STAT_META.map((m) => {
    const display = abilityDisplay(state.stats[m.key]);
    return `
    <div class="stat-row">
      <span class="stat-label">${esc(m.label)}</span>
      <span class="stat-bar"><i class="stat-fill ${display.className}" style="width:${display.bar}%"></i></span>
      <span class="stat-val ${display.className}">${display.text}</span>
    </div>`;
  }).join('');
  const quote = hasFinal
    ? `「${state.horse.name}は世界の頂点に立ちました。${route.finalName}制覇、生産からここまで本当にありがとうございました」`
    : hasQualifier
      ? `「${state.horse.name}は${route.qualifierName}の頂点を極めました。${route.finalName}では惜しくも及びませんでしたが、立派な走りでした」`
      : `「${state.horse.name}はよく走り抜きました。このキャリアで得たものは、必ず次につながります」`;

  return `
  <div class="screen screen--paper">
    <div class="container">
      <section class="ending-hero${hasFinal ? '' : ' is-defeat'}${isDirt ? ' is-dirt' : ''}">
        <p class="ending-eyebrow">CAREER COMPLETE ／ ${state.autoRetired ? `${esc(retiredPeriod)} 自動引退` : `任意引退 ・ ${esc(retiredPeriod)}`} ・ ${esc(route.en)} ROUTE</p>
        <h2 class="ending-title">${esc(title)}</h2>
        <p class="ending-sub">${esc(sub)}</p>
        <div class="titles-row">${medals}</div>
        <div style="margin-top:16px;position:relative"><span class="eval-badge${hasFinal || hasQualifier ? '' : ' is-muted'}">${esc(evalLabel)}</span></div>
      </section>

      <div class="ending-grid">
        <div class="ending-main">
          <section class="panel full-result" aria-label="全戦績">
            <div class="field-head">
              <h2>全戦績</h2>
              <span>${races}戦${wins}勝 ／ 獲得賞金 ${esc(formatMoney(state.money))}</span>
            </div>
            <div class="history-row history-head">
              <span>時期</span><span>格</span><span>レース</span><span style="text-align:center">着順</span><span style="text-align:right">着差</span><span style="text-align:right">タイム</span><span style="text-align:right">賞金</span>
            </div>
            ${history}
          </section>
          ${summerSprintAchievements.length ? `
          <section class="panel summer-sprint-record" aria-label="サマースプリント達成記録">
            <div class="field-head">
              <h2>サマースプリント達成記録</h2>
              <span>${summerSprintAchievements.length}回達成</span>
            </div>
            <div class="ssr-list">
              ${summerSprintAchievements.map((achievement) => {
                const whenText = achievement.period || achievement.yearLabel || (achievement.year != null ? `${achievement.year}歳` : '—');
                const reward = Number.isFinite(Number(achievement.reward)) ? Number(achievement.reward) : SUMMER_SPRINT_REWARD;
                return `<div class="ssr-row">
                  <b>${esc(String(whenText))}</b>
                  <span>${esc(SUMMER_SPRINT_SERIES.championLabel)}</span>
                  <small>${esc(String(achievement.points ?? 0))}pt ／ ${esc(String(achievement.wins ?? 0))}勝 ／ 報奨金 ${esc(formatMoney(reward))}</small>
                </div>`;
              }).join('')}
            </div>
          </section>` : ''}
          <div class="ending-quote">${esc(quote)}<small>— 調教師より</small></div>
        </div>
        <aside class="ending-side">
          ${horseCardHTML(null)}
          <section class="panel">
            <div class="ending-total">
              <div class="et-cell"><b>${races}</b><span>出走</span></div>
              <div class="et-cell"><b>${wins}</b><span>勝利</span></div>
              <div class="et-cell"><b>${esc(formatMoney(state.money))}</b><span>獲得賞金</span></div>
            </div>
            <div class="ending-final-stats">${statRows}</div>
          </section>
        </aside>
      </div>

      <div class="ending-actions">
        <button type="button" class="btn btn-gold btn-lg" data-action="new-career">新しいキャリアを始める ${ICON.arrow}</button>
        <button type="button" class="btn btn-outline btn-lg" data-action="go-title">タイトルへ戻る</button>
      </div>
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Screen renderer
// ---------------------------------------------------------------------------
function render() {
  if (ui.screen !== 'title' && titleAnim) {
    cancelAnimationFrame(titleAnim.raf);
    titleAnim = null;
  }
  if (ui.screen !== 'raceview' && ui.raceRun) stopRaceLoop();
  if (state && state.finished && ui.screen === 'stable') ui.screen = 'ending';
  renderChrome();
  const view = document.getElementById('view');
  let html = '';
  switch (ui.screen) {
    case 'title': html = renderTitle(); break;
    case 'route': html = renderRoute(); break;
    case 'breeding': html = renderBreeding(); break;
    case 'naming': html = renderNaming(); break;
    case 'stable': html = renderStable(); break;
    case 'race': html = renderRaceDay(); break;
    case 'raceview': html = renderRaceView(); break;
    case 'result': html = renderResult(); break;
    case 'invite': html = renderInvite(); break;
    case 'ending': html = renderEnding(); break;
    default: ui.screen = 'title'; html = renderTitle();
  }
  view.innerHTML = html;
  renderedScreen = ui.screen;
  if (ui.screen === 'title') startTitleAnimation();
  if (ui.screen === 'raceview') startRaceView();
  if (ui.screen === 'stable') maybeOfferMuchaBuri();
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------
function handleAutoTraining() {
  if (!state || state.finished) return;
  const idx = stateMonthIndex(state);
  const used = Math.max(0, Math.min(2, Number(state.trainingsThisMonth) || 0));
  let plan;
  if (used >= 2) {
    plan = { trainingId: 'rest', intensityId: 'normal' };
  } else if (ui.trainingMode === 'manual') {
    plan = { trainingId: ui.manualTrainingId || 'rest', intensityId: ui.manualIntensityId || 'normal' };
  } else {
    plan = computeAutoTraining(state, idx);
  }
  if (!plan) return;
  if (plan.trainingId !== 'rest' && used >= 2) return;
  const res = applyTraining(state, idx, plan.trainingId, plan.intensityId, {
    auto: ui.trainingMode === 'auto' || used >= 2,
    facilities: ensurePersistent().facilities,
  });
  if (!res) return;
  state.autoLog.push({
    monthIndex: idx, period: periodLabel(idx),
    trainingId: res.trainingId, intensityId: res.intensityId, gains: res.gains,
  });
  if (res.trainingId === 'rest') {
    const periodText = res.periodLabel;
    completeMonthAndRefreshMarket(state);
    ui.lastTraining = { ...res, completedMonth: true, periodLabel: periodText };
    ui.raceProgramSelectedId = null;
    ui.manualTrainingId = null;
    ui.manualIntensityId = 'normal';
    sound.rest();
    saveState();
    if (state.finished) {
      ui.lastTraining = null;
      openModal(retireModalHTML());
      saveState();
      return;
    }
    const nextLabel = periodLabel(stateMonthIndex(state));
    render();
    toast(`${periodText} 休養完了。${nextLabel}へ進みました`);
    return;
  }
  ui.lastTraining = res;
  sound.training();
  saveState();
  render();
  const gainText = Object.entries(res.gains).map(([k, v]) => `${STAT_META.find((m) => m.key === k).label} +${v}`).join('・');
  toast(`調教 ${res.trainingsUsed}/2 完了！ ${gainText || '体力と気合を整えました'}`);
}

function handleSkipWeek() {
  if (!state || state.finished) return;
  const idx = stateMonthIndex(state);
  const periodText = periodLabel(idx);
  const res = applyTraining(state, idx, 'rest', 'normal', {
    auto: true, facilities: ensurePersistent().facilities,
  });
  if (!res) return;
  completeMonthAndRefreshMarket(state);
  ui.lastTraining = { ...res, completedMonth: true, periodLabel: periodText };
  state.autoLog.push({
    monthIndex: idx, period: periodText,
    trainingId: 'rest', intensityId: 'normal', gains: res.gains, skippedRace: true,
  });
  ui.raceProgramSelectedId = null;
  ui.manualTrainingId = null;
  ui.manualIntensityId = 'normal';
  sound.rest();
  saveState();
  if (state.finished) {
    openModal(retireModalHTML());
    saveState();
    return;
  }
  render();
  toast(`${periodText} は見送り。休養して${periodLabel(stateMonthIndex(state))}へ進みました。`);
}

function handleAction(action, el, e) {
  switch (action) {
    case 'go-title':
      stopRaceLoop();
      ui.screen = 'title';
      ui.result = null;
      closeModal();
      render();
      break;
    case 'new-career':
      stopRaceLoop();
      clearSave();
      ensurePersistent();
      state = null;
      ui.route = null;
      ui.breeding = null;
      ui.naming = null;
      ui.lastTraining = null;
      ui.result = null;
      ui.selectedRaceId = null;
      ui.raceProgramFilter = 'all';
      ui.raceProgramSelectedId = null;
      ui.manualTrainingId = null;
      ui.manualIntensityId = 'normal';
      ui.screen = 'route';
      closeModal();
      render();
      break;
    case 'select-route': {
      const route = el.dataset.route === 'ダート' ? 'ダート' : '芝';
      ui.route = route;
      ui.breeding = null;
      ui.naming = null;
      ui.screen = 'breeding';
      sound.select();
      render();
      break;
    }
    case 'go-route':
      ui.screen = 'route';
      render();
      break;
    case 'continue-career': {
      const loaded = loadSave();
      if (!loaded) { toast('セーブデータが見つかりません'); break; }
      state = loaded;
      ui.lastTraining = null;
      ui.result = null;
      ui.selectedRaceId = null;
      ui.raceProgramFilter = 'all';
      ui.raceProgramSelectedId = null;
      ui.manualTrainingId = null;
      ui.manualIntensityId = 'normal';
      ui.screen = state.finished ? 'ending' : 'stable';
      render();
      break;
    }
    case 'open-help':
      openModal(helpModalHTML());
      break;
    case 'open-graded-races':
      sound.select();
      openModal(gradedRacesModalHTML(), 'graded-races-modal');
      break;
    case 'open-graded-wins':
      sound.select();
      openModal(gradedWinsModalHTML(), 'graded-wins-modal');
      break;
    case 'graded-wins-category': {
      const category = el.dataset.category;
      if (!GRADED_WINS_CATEGORIES.some((item) => item.id === category)) break;
      ui.gradedWinsCategory = category;
      sound.select();
      openModal(gradedWinsModalHTML(), 'graded-wins-modal');
      break;
    }
    case 'graded-wins-toggle-unbeaten':
      ui.gradedWinsUnbeatenOnly = !ui.gradedWinsUnbeatenOnly;
      sound.select();
      openModal(gradedWinsModalHTML(), 'graded-wins-modal');
      break;
    case 'graded-filter-surface': {
      const surface = el.dataset.surface;
      if (!GRADED_SURFACE_FILTERS.some((item) => item.id === surface)) break;
      ui.gradedSurfaceFilter = surface;
      sound.select();
      openModal(gradedRacesModalHTML(), 'graded-races-modal');
      break;
    }
    case 'graded-filter-grade': {
      const grade = el.dataset.grade;
      if (!GRADED_GRADE_FILTERS.some((item) => item.id === grade)) break;
      ui.gradedGradeFilter = grade;
      sound.select();
      openModal(gradedRacesModalHTML(), 'graded-races-modal');
      break;
    }
    case 'open-facilities':
      openModal(facilitiesModalHTML());
      break;
    case 'open-market': {
      refreshMarketOnJanuary();
      refreshMarket();
      ui.marketTab = 'auction';
      ui.marketConfirm = null;
      const p = ensurePersistent();
      p.market.unseen = false;
      savePersistent();
      openModal(marketModalHTML());
      renderChrome();
      break;
    }
    case 'market-tab': {
      ui.marketTab = ['stable', 'stud'].includes(el.dataset.tab) ? el.dataset.tab : 'auction';
      ui.marketConfirm = null;
      if (ui.marketTab === 'stud') {
        const p = ensurePersistent();
        p.studBusiness.unseen = false;
        savePersistent();
        renderChrome();
      }
      openModal(marketModalHTML());
      break;
    }
    case 'stud-tier': {
      const p = ensurePersistent();
      const sireId = el.dataset.sireId;
      const tier = ['low', 'standard', 'high'].includes(el.dataset.tier) ? el.dataset.tier : 'standard';
      if (!p.customSires.some((horse) => horse.id === sireId)) break;
      const record = p.studBusiness.records[sireId] || { feeTier: 'standard', lastYearBookings: 0, lastYearIncome: 0, totalBookings: 0, totalIncome: 0 };
      record.feeTier = tier;
      p.studBusiness.records[sireId] = record;
      savePersistent();
      openModal(marketModalHTML('種付け料率を変更しました。次回1月決算から反映されます。'));
      break;
    }
    case 'stud-sub-tab': {
      ui.studSubTab = el.dataset.subTab === 'overseas' ? 'overseas' : 'home';
      ui.marketConfirm = null;
      if (ui.studSubTab === 'overseas') {
        const p = ensurePersistent();
        p.overseasSyndicate.unseen = false;
        savePersistent();
        renderChrome();
      }
      openModal(marketModalHTML());
      break;
    }
    case 'overseas-buy': {
      const p = ensurePersistent();
      const sire = OVERSEAS_SYNDICATE_SIRES.find((item) => item.id === el.dataset.sireId);
      if (!sire) break;
      const holding = p.overseasSyndicate.holdings[sire.id] || { shares: 0, lastYearBookings: 0, lastYearDividend: 0, totalDividend: 0 };
      if (holding.shares >= 5) {
        openModal(marketModalHTML('保有上限は5口です。'));
        break;
      }
      if (p.funds < sire.sharePrice) {
        openModal(marketModalHTML('資金が不足しています。'));
        break;
      }
      p.funds = Math.round((p.funds - sire.sharePrice) * 10000) / 10000;
      holding.shares += 1;
      p.overseasSyndicate.holdings[sire.id] = holding;
      ui.marketConfirm = null;
      savePersistent();
      sound.facilityUpgrade();
      openModal(marketModalHTML(`${sire.name}のシンジケートを1口購入しました。`));
      renderChrome();
      break;
    }
    case 'overseas-sell': {
      ui.marketConfirm = { kind: 'overseas-sell', id: el.dataset.sireId };
      openModal(marketModalHTML());
      break;
    }
    case 'overseas-sell-confirm': {
      const p = ensurePersistent();
      const sire = OVERSEAS_SYNDICATE_SIRES.find((item) => item.id === el.dataset.sireId);
      if (!sire) break;
      const holding = p.overseasSyndicate.holdings[sire.id];
      if (!holding || holding.shares < 1) {
        ui.marketConfirm = null;
        openModal(marketModalHTML('売却できる口数がありません。'));
        break;
      }
      const refund = Math.round(sire.sharePrice * 0.85 * 10000) / 10000;
      holding.shares -= 1;
      p.funds = Math.round((p.funds + refund) * 10000) / 10000;
      p.overseasSyndicate.holdings[sire.id] = holding;
      ui.marketConfirm = null;
      savePersistent();
      sound.select();
      openModal(marketModalHTML(`${sire.name}を1口売却し、${esc(formatFunds(refund))}を返還しました。`));
      renderChrome();
      break;
    }
    case 'market-buy': {
      ui.marketConfirm = { kind: 'buy', id: el.dataset.lotId };
      openModal(marketModalHTML());
      break;
    }
    case 'market-buy-confirm': {
      const p = ensurePersistent();
      const lot = p.market?.lots.find((item) => item.id === el.dataset.lotId);
      if (!lot || lot.sold) break;
      if (p.funds < lot.price) {
        ui.marketConfirm = null;
        openModal(marketModalHTML('資金が不足しています。'));
        break;
      }
      p.funds = Math.round((p.funds - lot.price) * 10000) / 10000;
      const horse = { ...lot.horse, custom: true };
      p.customDams = Array.isArray(p.customDams) ? p.customDams : [];
      if (!p.customDams.some((item) => item.id === horse.id)) p.customDams.push(horse);
      lot.sold = true;
      ui.marketConfirm = null;
      savePersistent();
      sound.facilityUpgrade();
      openModal(marketModalHTML(`${horse.name}を購入し、自家牧場へ登録しました。`));
      renderChrome();
      break;
    }
    case 'market-sell': {
      ui.marketConfirm = { kind: 'sell', id: el.dataset.horseId };
      openModal(marketModalHTML());
      break;
    }
    case 'market-sell-confirm': {
      const p = ensurePersistent();
      const fixedDamIds = new Set(BREEDING_DAMS.map((dam) => dam.id));
      const horseId = el.dataset.horseId;
      if (fixedDamIds.has(horseId)) {
        openModal(marketModalHTML('固定繁殖牝馬は売却できません。'));
        break;
      }
      const index = p.customDams.findIndex((horse) => horse.id === horseId);
      if (index < 0) break;
      const horse = p.customDams[index];
      p.customDams.splice(index, 1);
      p.funds = Math.round((p.funds + 600) * 10000) / 10000;
      ui.marketConfirm = null;
      savePersistent();
      sound.select();
      openModal(marketModalHTML(`${horse.name}を${formatFunds(600)}で売却しました。`));
      renderChrome();
      break;
    }
    case 'market-confirm-cancel':
      ui.marketConfirm = null;
      openModal(marketModalHTML());
      break;
    case 'upgrade-facility': {
      const key = el.dataset.facility;
      if (!Object.prototype.hasOwnProperty.call(FACILITY_INFO, key)) break;
      const p = ensurePersistent();
      const level = p.facilities[key];
      if (level >= 5) {
        openModal(facilitiesModalHTML('すでに最大Lvです。'));
        break;
      }
      const cost = facilityUpgradeCost(key, level);
      if (!cost || p.funds < cost) {
        openModal(facilitiesModalHTML('資金が不足しています。レース賞金を獲得してください。'));
        break;
      }
      p.funds -= cost;
      p.facilities[key] += 1;
      savePersistent();
      sound.facilityUpgrade();
      openModal(facilitiesModalHTML(`${FACILITY_INFO[key].name}を Lv ${p.facilities[key]}（${facilityGrade(key, p.facilities[key])}）に強化しました。`));
      renderChrome();
      break;
    }
    case 'close-modal':
      closeModal();
      break;
    case 'accept-mucha-buri': {
      if (!state || state.muchaBuri?.status !== 'offered') break;
      const event = state.muchaBuri;
      event.status = 'accepted';
      event.route = state.route === 'ダート' ? 'ダート' : '芝';
      event.firstLeg = null;
      event.secondLeg = null;
      event.rewardGranted = false;
      event.acceptedAt = stateMonthIndex(state);
      if (event.route === '芝') state.eventRaceAcceptedId = 'bc-classic';
      ui.muchaBuriModalOpen = false;
      saveState();
      closeModal();
      sound.select();
      render();
      break;
    }
    case 'decline-mucha-buri':
      if (!state || state.muchaBuri?.status !== 'offered') break;
      state.muchaBuri.status = 'declined';
      ui.muchaBuriModalOpen = false;
      saveState();
      closeModal();
      sound.select();
      render();
      break;
    case 'start-test-shortcut': // TEST_SHORTCUT: each button swaps only the in-memory career copy.
      beginTestShortcut(el.dataset.route, el.dataset.skipToBc === 'true');
      break;
    case 'end-test-shortcut': // TEST_SHORTCUT: return to the untouched in-memory snapshot.
      endTestShortcut();
      break;
    case 'modal-overlay':
      if (e.target === el) closeModal();
      break;
    case 'toggle-sound':
      sound.setEnabled(!sound.enabled);
      if (!testShortcutActive) { // TEST_SHORTCUT: do not write any localStorage key while the disposable trial is active.
        try { localStorage.setItem(SOUND_KEY, sound.enabled ? '1' : '0'); } catch { /* ignore */ }
      }
      renderChrome();
      break;
    case 'open-reset':
      if (state) openModal(resetModalHTML());
      break;
    case 'confirm-reset':
      stopRaceLoop();
      clearSave();
      ensurePersistent();
      state = null;
      ui.route = null;
      ui.breeding = null;
      ui.naming = null;
      ui.lastTraining = null;
      ui.result = null;
      ui.selectedRaceId = null;
      ui.raceProgramFilter = 'all';
      ui.raceProgramSelectedId = null;
      ui.manualTrainingId = null;
      ui.manualIntensityId = 'normal';
      ui.screen = 'route';
      closeModal();
      render();
      toast('資金・施設を引き継いで新しい周回を始めます');
      break;
    case 'open-full-reset':
      if (state) openModal(fullResetModalHTML());
      break;
    case 'export-save-code': {
      const output = document.getElementById('save-code-export');
      const feedback = document.getElementById('transfer-feedback');
      try {
        const code = encodeSaveCode(createTransferPayload());
        if (output) {
          output.value = code;
          output.focus();
          output.select();
        }
        let copied = false;
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(code).then(() => {
            if (feedback) feedback.textContent = 'コードを作成してコピーしました';
          }).catch(() => {
            if (feedback) feedback.textContent = 'コードを作成しました。テキストを選択して手動でコピーしてください';
          });
          copied = true;
        }
        if (!copied && document.execCommand) {
          try { copied = document.execCommand('copy'); } catch { /* Manual copy remains available. */ }
        }
        if (feedback && !copied) feedback.textContent = 'コードを作成しました。テキストを選択して手動でコピーしてください';
      } catch {
        if (feedback) feedback.textContent = 'コードを作成できませんでした';
      }
      break;
    }
    case 'import-save-code': {
      if (testShortcutActive) { toast('試走中はセーブデータを復元できません'); break; } // TEST_SHORTCUT
      const input = document.getElementById('save-code-import');
      const feedback = document.getElementById('transfer-feedback');
      if (!input) break;
      try {
        const payload = decodeSaveCode(input.value);
        const valid = validateTransferPayload(payload);
        if (!valid) throw new Error('invalid save');

        localStorage.setItem(PERSIST_KEY, JSON.stringify({ ...valid.persistent, version: PERSIST_VERSION }));
        localStorage.setItem(SAVE_KEY, JSON.stringify(valid.career));

        persistent = valid.persistent;
        state = valid.career;
        migrateLegacyGradedWins(state);
        savePersistent();
        ui.lastTraining = null;
        ui.result = null;
        ui.selectedRaceId = null;
        ui.raceProgramFilter = 'all';
        ui.raceProgramSelectedId = null;
        ui.manualTrainingId = null;
        ui.manualIntensityId = 'normal';
        ui.route = valid.career.route;
        ui.screen = state.finished ? 'ending' : 'stable';
        stopRaceLoop();
        closeModal();
        render();
        toast('データを復元しました');
      } catch {
        if (feedback) feedback.textContent = 'コードが正しくありません';
      }
      break;
    }
    case 'confirm-full-reset':
      if (testShortcutActive) { toast('試走中は初期化できません。試走を終了してください'); break; } // TEST_SHORTCUT
      stopRaceLoop();
      clearSave();
      clearPersistent();
      persistent = normalizePersistent(null);
      state = null;
      ui.route = null;
      ui.breeding = null;
      ui.naming = null;
      ui.lastTraining = null;
      ui.result = null;
      ui.selectedRaceId = null;
      ui.raceProgramFilter = 'all';
      ui.raceProgramSelectedId = null;
      ui.screen = 'title';
      closeModal();
      render();
      toast('すべてのデータを初期化しました');
      break;
    case 'select-sire': {
      const sire = getSireById(el.dataset.id) || ensurePersistent().customSires.find((item) => item.id === el.dataset.id);
      if (!sire || sire.surface !== selectedRoute().id) break;
      ensureBreeding().sireId = sire.id;
      sound.select();
      render();
      break;
    }
    case 'select-dam': {
      const dam = getDamById(el.dataset.id) || ensurePersistent().customDams.find((item) => item.id === el.dataset.id);
      if (!dam || dam.surface !== selectedRoute().id) break;
      ensureBreeding().damId = dam.id;
      sound.select();
      render();
      break;
    }
    case 'breed-confirm':
      if (!currentFoal().foal) break;
      ui.naming = { name: DEFAULT_HORSE.name, silkId: DEFAULT_HORSE.silkId, sex: '牡', trainerId: DEFAULT_TRAINER_ID };
      ui.screen = 'naming';
      sound.select();
      render();
      break;
    case 'go-breeding':
      ui.screen = 'breeding';
      render();
      break;
    case 'select-sex':
      if (el.dataset.value !== '牡' && el.dataset.value !== '牝') break;
      ensureNaming().sex = el.dataset.value;
      sound.select();
      render();
      break;
    case 'select-silk':
      ensureNaming().silkId = el.dataset.value;
      sound.select();
      render();
      break;
    case 'start-career':
      if (!currentFoal().foal) break;
      state = createState(ensureNaming());
      refreshMarket(true);
      saveState();
      ui.lastTraining = null;
      ui.result = null;
      ui.selectedRaceId = null;
      ui.raceProgramFilter = 'all';
      ui.raceProgramSelectedId = null;
      ui.manualTrainingId = null;
      ui.manualIntensityId = 'normal';
      ui.trainingMode = 'auto';
      ui.screen = 'stable';
      sound.select();
      render();
      break;
    case 'training-mode':
      if (el.dataset.mode === 'auto' || el.dataset.mode === 'manual') {
        ui.trainingMode = el.dataset.mode;
        if (ui.manualTrainingId == null && state) {
          const used = Math.max(0, Math.min(2, Number(state.trainingsThisMonth) || 0));
          ui.manualTrainingId = used >= 2 ? 'rest' : computeAutoTraining(state, stateMonthIndex(state)).trainingId;
        }
        sound.select();
        render();
      }
      break;
    case 'select-training': {
      const training = getTrainingById(el.dataset.id);
      if (!training) break;
      const used = state ? Math.max(0, Math.min(2, Number(state.trainingsThisMonth) || 0)) : 0;
      if (used >= 2 && training.id !== 'rest') break;
      ui.manualTrainingId = training.id;
      if (training.id === 'rest') ui.manualIntensityId = 'normal';
      sound.select();
      render();
      break;
    }
    case 'select-intensity': {
      const training = getTrainingById(ui.manualTrainingId);
      const intensity = getIntensityById(el.dataset.id);
      if (!intensity || !training || training.id === 'rest') break;
      ui.manualIntensityId = intensity.id;
      sound.select();
      render();
      break;
    }
    case 'open-pre-debut-auto':
      if (!state || !canPreDebutAutoTrain(state)) break;
      ensurePreDebutDraft();
      sound.select();
      openModal(preDebutAutoModalHTML());
      break;
    case 'pre-debut-policy': {
      if (!state || !canPreDebutAutoTrain(state)) break;
      const policyId = el.dataset.policy;
      if (!PRE_DEBUT_POLICIES.some((p) => p.id === policyId)) break;
      ensurePreDebutDraft().policyId = policyId;
      sound.select();
      openModal(preDebutAutoModalHTML());
      break;
    }
    case 'pre-debut-period': {
      if (!state || !canPreDebutAutoTrain(state)) break;
      const months = Number(el.dataset.months);
      if (!preDebutPeriodOptions().some((o) => o.months === months)) break;
      ensurePreDebutDraft().months = months;
      sound.select();
      openModal(preDebutAutoModalHTML());
      break;
    }
    case 'run-pre-debut-auto':
      handlePreDebutAutoRun();
      break;
    case 'auto-training':
      handleAutoTraining();
      break;
    case 'dismiss-training-result':
      ui.lastTraining = null;
      render();
      break;
    case 'race-filter': {
      const filter = el.dataset.filter;
      if (!RACE_PROGRAM_FILTERS.some((item) => item.id === filter)) break;
      ui.raceProgramFilter = filter;
      ui.raceProgramSelectedId = null;
      sound.select();
      render();
      break;
    }
    case 'toggle-race-detail': {
      const id = el.dataset.id;
      if (!id) break;
      ui.raceProgramSelectedId = ui.raceProgramSelectedId === id ? null : id;
      sound.select();
      render();
      break;
    }
    case 'select-race':
      ui.selectedRaceId = el.dataset.id;
      ui.raceProgramSelectedId = null;
      ui.paddockHorseNum = 8;
      ui.screen = 'race';
      sound.select();
      render();
      break;
    case 'paddock-select-horse':
      ui.paddockHorseNum = Number(el.dataset.num) || 8;
      sound.select();
      render();
      break;
    case 'open-jockey-picker':
      if (state) {
        openModal(jockeyPickerModalHTML(), 'jockey-picker-modal');
        sound.select();
      }
      break;
    case 'open-trainer-picker':
      if (state) {
        openModal(trainerPickerModalHTML(), 'jockey-picker-modal');
        sound.select();
      }
      break;
    case 'select-naming-trainer':
      if (!hasTrainerId(el.dataset.id)) break;
      ensureNaming().trainerId = el.dataset.id;
      sound.select();
      render();
      break;
    case 'select-trainer':
      if (!state || !hasTrainerId(el.dataset.id)) break;
      state.horse.trainerId = el.dataset.id;
      saveState();
      closeModal();
      sound.select();
      render();
      break;
    case 'select-jockey':
      if (!state || !hasJockeyId(el.dataset.id)) break;
      state.horse.jockeyId = el.dataset.id;
      saveState();
      closeModal();
      sound.select();
      render();
      break;
    case 'set-race-style':
      if (!state || !isValidRaceStyleChoice(el.dataset.id)) break;
      state.horse.raceStyle = el.dataset.id;
      saveState();
      sound.select();
      render();
      break;
    case 'set-tempo-instruction':
      if (!state || !isValidTempoInstruction(el.dataset.id)) break;
      state.horse.tempoInstruction = el.dataset.id;
      saveState();
      sound.select();
      render();
      break;
    case 'set-gear':
      if (!state || !isValidGearId(el.dataset.id)) break;
      state.horse.gearId = el.dataset.id;
      normalizeHorseGear(state.horse);
      saveState();
      sound.select();
      render();
      break;
    case 'back-stable':
      ui.screen = 'stable';
      ui.selectedRaceId = null;
      render();
      break;
    case 'skip-week':
      handleSkipWeek();
      break;
    case 'start-race':
      if (prepareRace()) {
        ui.screen = 'raceview';
        render();
      }
      break;
    case 'enter-track':
      if (prepareRace()) {
        ui.screen = 'raceview';
        render();
      }
      break;
    case 'race-speed': {
      if (!ui.raceRun) break;
      ui.raceRun.speed = Number(el.dataset.speed) || 2;
      const controls = document.getElementById('rv-controls');
      if (controls) {
        controls.querySelectorAll('[data-action="race-speed"]').forEach((btn) => {
          btn.classList.toggle('is-active', Number(btn.dataset.speed) === ui.raceRun.speed);
        });
      }
      break;
    }
    case 'race-skip': {
      if (!ui.raceRun || isFinalRace(ui.raceRun.race)) break;
      const run = ui.raceRun;
      run.result = computeRaceResult(run);
      run.finalized = true;
      finishRace(run);
      break;
    }
    case 'arc-push':
      break;
    case 'open-retire':
      if (state && canRetire(state)) openModal(retireModalHTML());
      break;
    case 'confirm-retire':
      if (state && canRetire(state)) {
        const checkbox = document.querySelector('input[name="register-breeding"]');
        if (checkbox?.checked) registerBreedingStock();
        retireState(state);
        saveState();
        ui.lastTraining = null;
        ui.selectedRaceId = null;
        closeModal();
        ui.screen = 'ending';
        render();
        toast('愛馬が現役を引退しました');
      }
      break;
    case 'go-invite':
      ui.screen = 'invite';
      render();
      break;
    case 'go-stable':
      ui.screen = 'stable';
      ui.selectedRaceId = null;
      render();
      break;
    case 'go-ending':
      if (state?.finished && stateMonthIndex(state) >= MAX_MONTH_INDEX) {
        openModal(retireModalHTML());
        saveState();
        break;
      }
      if (state) { state.finished = true; saveState(); }
      ui.screen = 'ending';
      render();
      break;
    case 'finish-career':
      if (state) { state.finished = true; saveState(); }
      ui.screen = 'ending';
      render();
      break;
    default:
      break;
  }
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'arc-push') return;
  handleAction(action, el, e);
});

document.addEventListener('toggle', (e) => {
  const details = e.target;
  if (!(details instanceof HTMLDetailsElement) || !details.matches('.js-trainer-jockey-disclosure')) return;
  const raceKey = details.dataset.raceKey;
  if (!raceKey || raceKey !== ui.trainerJockeyDisclosure?.raceKey) return;
  ui.trainerJockeyDisclosure.open = details.open;
}, true);

document.addEventListener('input', (e) => {
  if (e.target && e.target.id === 'horse-name') {
    const n = ensureNaming();
    n.name = e.target.value;
    const count = document.getElementById('name-count');
    if (count) count.textContent = `${[...n.name].length} / 12`;
    paintNamingPreview();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    if (ui.screen === 'raceview' && ui.raceRun && isFinalRace(ui.raceRun.race)) {
      e.preventDefault();
      if (!e.repeat) ui.raceRun.holdingKey = true;
    }
  } else if (e.key === 'Escape') {
    const root = document.getElementById('modal-root');
    if (root && root.innerHTML) closeModal();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' && ui.raceRun) {
    e.preventDefault();
    ui.raceRun.holdingKey = false;
  }
});

window.addEventListener('blur', () => {
  if (ui.raceRun) {
    ui.raceRun.holdingKey = false;
    ui.raceRun.holdingPointer = false;
  }
});

function init() {
  try {
    const s = localStorage.getItem(SOUND_KEY);
    if (s === '0') sound.setEnabled(false);
  } catch { /* ignore */ }
  persistent = loadPersistent();
  state = null;
  ui.screen = 'title';
  render();
}

init();
