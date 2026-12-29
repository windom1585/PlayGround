// 蒼穹のターフ — track condition (馬場状態) rules
// Pure module shared by the race engine, UI and career flow. Track conditions
// are assigned to every race in data.js; this module only defines how they
// affect stamina use, running-style compatibility and race-day text.

export const TRACK_CONDITIONS = ['良', '稍重', '重', '不良'];

// Stamina consumption multiplier during a race.
export const TRACK_STAMINA_MULTIPLIERS = Object.freeze({
  '良': 1.0,
  '稍重': 1.05,
  '重': 1.18,
  '不良': 1.28,
});

// Running-style compatibility. Front runners keep going on wet tracks while
// closers lose more ground.
export const TRACK_STYLE_MULTIPLIERS = Object.freeze({
  '良': Object.freeze({ front: 1.0, closing: 1.0 }),
  '稍重': Object.freeze({ front: 1.02, closing: 0.99 }),
  '重': Object.freeze({ front: 1.06, closing: 0.95 }),
  '不良': Object.freeze({ front: 1.10, closing: 0.91 }),
});

// 道悪対策の馬具（シャドーロール）.
export const WET_TRACK_GEAR_IDS = Object.freeze(['shadowroll']);


// ---------------------------------------------------------------------------
// Course feature tags (コース特徴)
// Each race can carry up to two modest course traits. Tags are resolved from
// explicit `courseTags` when present, otherwise inferred from the course
// surface, direction, distance and recognizable race names. The 1000m straight
// tag is defined for future courses with no forced race additions.
// ---------------------------------------------------------------------------
export const COURSE_FEATURE_TAG_IDS = Object.freeze(['急坂', '長い直線', '小回り', '直線1000m']);

export const COURSE_FEATURE_TAGS = Object.freeze({
  '急坂': Object.freeze({
    id: '急坂',
    staminaMultiplier: 1.06,
    styleMultipliers: null,
    hint: '終盤の急坂でスタミナ消耗がやや増加。',
  }),
  '長い直線': Object.freeze({
    id: '長い直線',
    staminaMultiplier: 1.0,
    styleMultipliers: Object.freeze({ front: 0.97, closing: 1.05 }),
    hint: '長い直線で差し・追込がやや有利。',
  }),
  '小回り': Object.freeze({
    id: '小回り',
    staminaMultiplier: 1.0,
    styleMultipliers: Object.freeze({ front: 1.05, closing: 0.96 }),
    hint: '小回りで前めの立ち回りがやや有利。',
  }),
  '直線1000m': Object.freeze({
    id: '直線1000m',
    staminaMultiplier: 1.0,
    styleMultipliers: Object.freeze({ front: 1.04, closing: 0.97 }),
    hint: '直線1000mで前めの粘りがやや有利。',
  }),
});

const COURSE_TAG_NAME_PATTERNS = [
  {
    pattern: /tokyo-yushun|tenno-sho-autumn|japan-cup|碧波大賞|秋空王座|蒼海大賞/,
    tags: ['長い直線', '急坂'],
  },
  {
    pattern: /satsuki-sho|arima-kinen|osaka-hai|takarazuka-kinen|shiragiku-queen-sho|春嵐賞|歳暮大賞|浪速王座|渚宝冠|白菊女王賞/,
    tags: ['急坂', '小回り'],
  },
  {
    pattern: /(?:^arc$)|(?:^|[-_])arc(?:$|[-_])|凱旋門賞/,
    tags: ['長い直線'],
  },
  {
    pattern: /kawasaki-kinen|teio-sho|japan-dirt-classic|tokyo-daishoten|川崎記念|帝王賞|ジャパンダートクラシック|東京大賞典/,
    tags: ['小回り'],
  },
];

function isFrontRunningStyle(style) {
  return style === '逃げ' || style === '先行';
}

/** Resolve 0-2 course feature tags for a race. */
export function resolveCourseTags(race) {
  if (!race) return [];
  if (Array.isArray(race.courseTags)) {
    const explicit = race.courseTags.filter((tag) => COURSE_FEATURE_TAGS[tag]);
    return Array.from(new Set(explicit)).slice(0, 2);
  }
  const tags = [];
  const add = (tag) => {
    if (!COURSE_FEATURE_TAGS[tag] || tags.includes(tag) || tags.length >= 2) return;
    tags.push(tag);
  };
  const surface = race.surface === 'ダート' ? 'ダート' : '芝';
  const distance = Number(race.distance) || 0;
  const course = String(race.course || '');
  const isLeft = course.includes('左');
  const isRight = course.includes('右');
  const name = `${race.id || ''} ${race.name || ''} ${race.nameEn || ''}`;

  // Explicit 1000m straight courses are opt-in; current races do not use it.
  if (Number(race.straight) === 1000 || /直線\s*1000\s*m|straight[-_ ]?1000/i.test(name)) {
    add('直線1000m');
  }

  // Recognizable venue/race traits (fictional race names are mapped via id).
  const matched = COURSE_TAG_NAME_PATTERNS.find((entry) => entry.pattern.test(name));
  if (matched) {
    matched.tags.forEach(add);
    return tags;
  }

  // Natural fallback from surface, direction and distance. Standard courses
  // (e.g. right-handed 1600m turf) intentionally stay untagged.
  if (surface === '芝') {
    if (isLeft && distance >= 2000) add('長い直線');
    else if (isRight && distance >= 2000) add('急坂');
    else if (isRight && distance > 0 && distance <= 1400) add('小回り');
  } else if (distance > 0 && distance <= 1600) {
    add('小回り');
  }
  return tags;
}

/** Extra stamina drain from course features (e.g. 急坂 1.06x). */
export function courseStaminaMultiplier(race) {
  return resolveCourseTags(race).reduce((mul, tag) => {
    const value = COURSE_FEATURE_TAGS[tag]?.staminaMultiplier ?? 1;
    return mul * value;
  }, 1);
}

/** Running-style modifier from course features; multiplies with track condition. */
export function courseStyleMultiplier(race, style) {
  const front = isFrontRunningStyle(style);
  return resolveCourseTags(race).reduce((mul, tag) => {
    const row = COURSE_FEATURE_TAGS[tag]?.styleMultipliers;
    if (!row) return mul;
    return mul * (front ? row.front : row.closing);
  }, 1);
}

/** Short one-line hint shown alongside the course feature tags. */
export function courseFeatureHint(race) {
  const tags = resolveCourseTags(race);
  if (!tags.length) return '';
  return tags.map((tag) => COURSE_FEATURE_TAGS[tag]?.hint || '').filter(Boolean).join(' ');
}

export const TRACK_PRE_RACE_HINTS = Object.freeze({
  '良': '絶好の馬場状態です。いつも通りの走りができそうですね。',
  '稍重': '少し湿っていますが、そこまで気にするほどではなさそうです。',
  '重': 'かなり馬場が重くなっています。前めで運ぶか、スタミナに気をつけたいですね。',
  '不良': 'ぬかるんでタフな馬場です。道悪対策がないと最後が苦しくなりそうです。',
});

export function resolveTrackCondition(race) {
  const raw = race?.trackCondition || race?.going || '良';
  return TRACK_CONDITIONS.includes(raw) ? raw : '良';
}

export function isWetTrackCondition(condition) {
  return condition === '重' || condition === '不良';
}

export function isWetTrackGear(gearId) {
  return WET_TRACK_GEAR_IDS.includes(String(gearId || ''));
}

/** Actual stamina multiplier after a wet-track gear halves the increase over 1.0. */
export function trackStaminaMultiplier(race, gearId = null) {
  const condition = resolveTrackCondition(race);
  const base = TRACK_STAMINA_MULTIPLIERS[condition] ?? 1.0;
  if (base > 1 && isWetTrackGear(gearId)) {
    return Math.round((1 + (base - 1) * 0.5) * 1000) / 1000;
  }
  return base;
}

export function trackStyleMultiplier(race, style) {
  const condition = resolveTrackCondition(race);
  const row = TRACK_STYLE_MULTIPLIERS[condition] || TRACK_STYLE_MULTIPLIERS['良'];
  return style === '逃げ' || style === '先行' ? row.front : row.closing;
}

export function trackPreRaceHint(race) {
  return TRACK_PRE_RACE_HINTS[resolveTrackCondition(race)] || TRACK_PRE_RACE_HINTS['良'];
}

/**
 * Post-race strategy memo for heavy/bad tracks only. Priority:
 * win > late stamina exhaustion > closer came up short > other loss.
 */
export function trackPostRaceMemo({ race, pos, exhausted = false, closingStyle = false }) {
  const condition = resolveTrackCondition(race);
  if (!isWetTrackCondition(condition)) return '';
  const trackName = `${condition}馬場`;
  if (Number(pos) === 1) {
    return `${trackName}も苦にせず押し切りました。タフさが光りましたね。`;
  }
  if (exhausted) {
    return `${trackName}に脚を取られて最後でスタミナが尽きました。次回の道悪の日は作戦や馬具を見直したいところです。`;
  }
  if (closingStyle) {
    return `${trackName}で前が止まらず、後ろからは少し厳しかったですね。`;
  }
  return `${trackName}に苦戦しましたが、次に繋がる走りでした。`;
}
