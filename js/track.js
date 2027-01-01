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

// Small venue-specific tendencies. These sit beneath the existing course and
// going rules so venue knowledge is noticeable but never decisive on its own.
export const VENUE_PROFILES = Object.freeze({
  tokyo: Object.freeze({ hint: '長い直線と緩い坂。切れ味を生かす差しがわずかに向きます。', front: 0.998, closing: 1.006, stats: { kick: 0.65, speed: 0.35 }, calls: { early: ['府中の長い直線へ向け、各馬じっくり構える。', '左回りの大きなコース、隊列はまだ動かない。'], turn: ['府中の直線勝負へ、各馬が外へ持ち出す！', '緩やかな坂を前に、末脚を温存する構え。'], straight: ['長い直線、末脚比べに火がついた！', '府中の坂を越えて、もうひと伸び！'] } }),
  nakayama: Object.freeze({ hint: '小回りと急坂。スタートと先行力、最後の粘りが鍵です。', front: 1.006, closing: 0.997, stats: { start: 0.45, grit: 0.4, speed: 0.15 }, calls: { early: ['中山の小回り、先行争いが早くも激しい！', 'コーナーの多い中山、内で脚をためる。'], turn: ['小回りを立ち回り、先頭との差を詰める！', '中山の急坂へ、先行勢が粘りを見せる！'], straight: ['ゴール前の急坂、ここからが踏ん張りどころ！', '急坂を駆け上がる、先行馬が懸命に粘る！'] } }),
  kyoto: Object.freeze({ hint: '右回りの平坦コース。下りからのスピード持続と折り合いが大切です。', front: 1.002, closing: 1.002, stats: { speed: 0.6, stamina: 0.4 }, calls: { early: ['淀の流れ、各馬折り合いをつけて進む。', '京都の広いコース、ペースは落ち着いた。'], turn: ['3コーナーの上りから、淀の下りへ！', '下り坂を利用して、各馬一気に加速する！'], straight: ['平坦な直線、スピードを持続できるか！', '淀の直線、脚色の差が出てきた！'] } }),
  hanshin: Object.freeze({ hint: '右回りでゴール前に急坂。根性と末脚が問われます。', front: 0.998, closing: 1.005, stats: { grit: 0.5, kick: 0.5 }, calls: { early: ['阪神の大回り、前半は折り合い重視。', '阪神外回り、長い直線を見据えて進む。'], turn: ['外回りの長い直線へ、後続が動き出す！', '阪神の坂を前に、先行勢が踏ん張る！'], straight: ['ゴール前の急坂、タフな叩き合い！', '阪神の坂を越えて、末脚を振り絞る！'] } }),
  chukyo: Object.freeze({ hint: '左回りの長い直線と急坂。スタミナを残した差し脚が生きます。', front: 0.997, closing: 1.006, stats: { stamina: 0.45, grit: 0.35, kick: 0.2 }, calls: { early: ['中京の長い直線、仕掛けどころを探る。', '左回りの中京、隊列は縦長になってきた。'], turn: ['直線の急坂へ、差し勢が外から進出！', '中京の坂を前に、各馬が追い出しを開始！'], straight: ['坂を上がってからが勝負、差し込んでくる！', '長い直線、坂上でもうひと踏ん張り！'] } }),
  niigata: Object.freeze({ hint: '左回りで直線が長く平坦。切れ味を持続できるかがポイントです。', front: 0.997, closing: 1.007, stats: { kick: 0.7, speed: 0.3 }, calls: { early: ['新潟の広いコース、ゆったりと流れる。', '平坦な直線を見据え、各馬じっくり構える。'], turn: ['長い直線へ向けて、後続が差を詰める！', '新潟の直線勝負、外から進出してきた！'], straight: ['日本最長クラスの直線、瞬発力勝負！', '平坦な長い直線、末脚が一気にはじける！'] } }),
  fukushima: Object.freeze({ hint: '小回りの右回り。先手を取るスタートと器用な立ち回り向きです。', front: 1.006, closing: 0.996, stats: { start: 0.55, speed: 0.45 }, calls: { early: ['福島の小回り、先行争いが活発になる。', 'コーナーまで短い福島、前を取りに行く！'], turn: ['小回りを器用に回って、前との差を詰める！', '福島のコーナー、内を突いて進出！'], straight: ['立ち回りを生かして、先行勢が粘り込む！', '小回りを抜けて、最後のひと伸び！'] } }),
  kokura: Object.freeze({ hint: '小回りで平坦な右回り。スピードと先行力が少し生きます。', front: 1.005, closing: 0.997, stats: { speed: 0.55, start: 0.45 }, calls: { early: ['小倉の小回り、前半から速い流れ！', '平坦コース、スピード比べが始まった。'], turn: ['小回りのコーナー、先行勢が押し切りを狙う！', '小倉の平坦コース、前が止まらない！'], straight: ['ハイペースを乗り越え、前が粘り込む！', '平坦な直線、スピード勝負は続く！'] } }),
  sapporo: Object.freeze({ hint: '大回りで平坦、洋芝のコース。持続力を保つ運びが向きます。', front: 1.001, closing: 1.001, stats: { stamina: 0.65, grit: 0.35 }, calls: { early: ['札幌の大回り、洋芝を踏んで淡々と進む。', '洋芝の札幌、持続力が試される流れ。'], turn: ['平坦な大回り、各馬が長く脚を使う！', '洋芝を力強く踏んで、先頭へ迫る！'], straight: ['洋芝のタフな直線、持続力勝負！', '平坦でも脚を使う札幌、最後の追い比べ！'] } }),
  hakodate: Object.freeze({ hint: '洋芝・小回りで直線は短め。発馬と前めの位置取りが大切です。', front: 1.006, closing: 0.996, stats: { start: 0.6, speed: 0.4 }, calls: { early: ['函館の短い直線、スタートから機動力勝負！', '小回り洋芝の函館、前を取る争い！'], turn: ['短い直線を意識して、各馬早めに動く！', '函館のコーナー、前の馬が粘りを見せる！'], straight: ['短い直線、先行勢がパワーで押し切る！', '函館の洋芝、最後は機動力と粘り！'] } }),
  parislongchamp: Object.freeze({ hint: '長い起伏の芝。フォルスストレートの早仕掛けに注意、重い芝でスタミナとパワーが鍵です。', front: 0.998, closing: 1.005, stats: { kick: 0.35, stamina: 0.4, grit: 0.25 }, staminaMultiplier: 1.012, calls: { early: ['ロンシャンの起伏、まだ脚をためている。', '長い上り坂、各馬じっくり折り合う。'], turn: ['下りからフォルスストレートへ、早仕掛けに注意！', 'フォルスストレート、各馬の手が動き始めた！'], straight: ['重い芝を踏みしめ、末脚比べはタフな展開！', 'ロンシャンの起伏を越えて、最後の追い比べ！'], wet: ['雨を含む重い芝、消耗戦の様相です！'] } }),
  meydan: Object.freeze({ hint: '広く平坦な左回りのダート。持続力を保ち、長い直線で脚を伸ばしたい。', front: 1.003, closing: 1.001, stats: { stamina: 0.55, grit: 0.45 }, calls: { early: ['メイダンの砂、隊列は落ち着いて流れる。', '照明に包まれたメイダン、前半は淡々と。'], turn: ['平坦なダート、各馬スピードを保って進出！', '長い直線を見据え、外から動き出す！'], straight: ['メイダンの長い直線、スピード持続戦！', '平坦な砂の直線、追い比べに持ち込んだ！'] } }),
  churchill: Object.freeze({ hint: '深めでタフな砂。米ダートとしては長めの直線で差しも届きます。道悪では砂が締まり、時計が速まりやすい。', front: 1.003, closing: 1.002, stats: { speed: 0.35, stamina: 0.35, start: 0.15, grit: 0.15 }, staminaMultiplier: 1.008, calls: { early: ['ツインスパイアーズを望むダート戦！', '深い砂のチャーチル、前半から力比べ。'], turn: ['長めの直線へ、差し勢も射程に入った！', '深い砂を蹴って、外から追い上げる！'], straight: ['米ダートでは長めの直線、差しも届く！', 'タフな砂の追い比べ、後続が迫る！'], wet: ['道悪で砂が締まり、時計が速まる！'] } }),
});

/** Small venue-specific commentary snippets, selected deterministically per race. */
export function venueCommentary(race, phase, salt = 0) {
  const calls = VENUE_PROFILES[String(race?.venueId || '')]?.calls;
  if (!calls) return '';
  const wet = resolveTrackCondition(race) !== '良';
  const pool = wet && calls.wet && phase === 'turn' ? calls.wet : calls[phase];
  if (!pool?.length) return '';
  const id = String(race?.id || race?.name || 'race');
  let hash = Math.abs(Number(salt) || 0);
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return pool[hash % pool.length];
}

export function venueStaminaMultiplier(race) {
  return VENUE_PROFILES[String(race?.venueId || '')]?.staminaMultiplier || 1;
}

export function venueStyleMultiplier(race, style) {
  const profile = VENUE_PROFILES[String(race?.venueId || '')];
  if (!profile) return 1;
  const front = style === '逃げ' || style === '先行';
  return front ? profile.front : profile.closing;
}

export function venueAbilityBonus(race, stats) {
  const profile = VENUE_PROFILES[String(race?.venueId || '')];
  if (!profile || !stats) return 0;
  const weightedDeviation = Object.entries(profile.stats).reduce((sum, [key, weight]) => {
    const value = Number(stats[key]);
    return sum + (Number.isFinite(value) ? (value - 70) * weight : 0);
  }, 0);
  return weightedDeviation * 0.000008;
}

export function venueFeatureHint(race) {
  const profile = VENUE_PROFILES[String(race?.venueId || '')];
  if (!profile) return '';
  if (race?.venueId === 'parislongchamp' && resolveTrackCondition(race) !== '良') {
    return `${profile.hint} 道悪ならさらにタフさが増します。`;
  }
  if (race?.venueId === 'churchill' && resolveTrackCondition(race) !== '良') {
    return '深めの砂は道悪で締まり、時計が速まりやすい。長めの直線で差しも届きます。';
  }
  return profile.hint;
}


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
    pattern: /(?:^arc$)|(?:^|[-_])arc(?:$|[-_])|エトワール大賞/,
    tags: ['長い直線'],
  },
  {
    pattern: /kawasaki-kinen|teio-sho|japan-dirt-classic|tokyo-daishoten|京浜記念|覇王賞|大和ダートクラシック|東都大賞典/,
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
