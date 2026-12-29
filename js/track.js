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
  if (Number(pos) === 1) {
    return '重い馬場も苦にせず押し切りました。タフさが光りましたね。';
  }
  if (exhausted) {
    return '馬場に脚を取られて最後でスタミナが尽きました。次回の雨の日は作戦や馬具を見直したいところです。';
  }
  if (closingStyle) {
    return '重い馬場で前が止まらず、後ろからは少し厳しかったですね。';
  }
  return 'タフな馬場条件に苦戦しましたが、次に繋がる走りでした。';
}
