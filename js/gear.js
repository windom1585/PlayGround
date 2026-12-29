// 蒼穹のターフ — horse gear (馬具) master and lightweight race modifiers
// Pure module: no DOM or engine imports so both UI and race engine can share it.

import { resolveTrackCondition } from './track.js';

export const DEFAULT_GEAR_ID = 'none';

export const GEAR_CHOICES = [
  {
    id: 'none',
    label: 'なし',
    name: 'なし',
    badge: '',
    title: 'なし（標準）',
    desc: '補正なし・安定。馬の力をそのまま出します。',
  },
  {
    id: 'hood',
    label: 'メンコ',
    name: 'メンコ',
    badge: 'メ',
    title: 'メンコ',
    desc: '掛かり発生率ダウン・テンション安定。反応がわずかに鈍く、ズブい・追込寄りは行き脚がわずかに落ちる。',
  },
  {
    id: 'blinkers',
    label: 'ブリンカー',
    name: 'ブリンカー',
    badge: 'ブ',
    title: 'ブリンカー',
    desc: '行き脚・集中力アップ。追い比べ時に少しプラス。気性難やテンション高めは掛かりやすくなる。初装着時は1戦だけ大きめのボーナス。',
  },
  {
    id: 'cheekpieces',
    label: 'チーク',
    name: 'チークピーシーズ',
    badge: 'チ',
    title: 'チークピーシーズ',
    desc: '程よく集中力アップ。ブリンカーより効果も副作用もマイルド。',
  },
  {
    id: 'shadowroll',
    label: 'シャドー',
    name: 'シャドーロール',
    badge: 'シ',
    title: 'シャドーロール',
    desc: 'ダート戦・重/不良馬場・砂被り時のロスを軽減。芝・良馬場では恩恵が控えめ。',
  },
];

const GEAR_BY_ID = new Map(GEAR_CHOICES.map((gear) => [gear.id, gear]));

export function isValidGearId(id) {
  return GEAR_BY_ID.has(String(id || ''));
}

export function getGear(id) {
  return GEAR_BY_ID.get(String(id || '')) || GEAR_BY_ID.get(DEFAULT_GEAR_ID);
}

/** Fill additive gear defaults for saves created before 馬具 support. */
export function normalizeHorseGear(horse) {
  if (!horse || typeof horse !== 'object') return horse;
  horse.gearId = isValidGearId(horse.gearId) ? String(horse.gearId) : DEFAULT_GEAR_ID;
  horse.usedBlinkers = !!horse.usedBlinkers;
  return horse;
}

export function getHorseGearState(horse) {
  const safe = horse && typeof horse === 'object' ? horse : {};
  const gearId = isValidGearId(safe.gearId) ? String(safe.gearId) : DEFAULT_GEAR_ID;
  const usedBlinkers = !!safe.usedBlinkers;
  return {
    gearId,
    gear: getGear(gearId),
    usedBlinkers,
    isFirstBlinkers: gearId === 'blinkers' && !usedBlinkers,
  };
}

/** Plain-text badge used in race calls / labels: [メ] [ブ] [チ] [シ] [初ブ]. */
export function gearBadgeText(gearId, firstBlinker = false) {
  const gear = getGear(gearId);
  if (!gear || gear.id === 'none') return '';
  if (gear.id === 'blinkers' && firstBlinker) return '[初ブ]';
  return `[${gear.badge}]`;
}

export function gearBadgeHTML(gearId, firstBlinker = false) {
  const gear = getGear(gearId);
  if (!gear || gear.id === 'none') return '';
  const isFirst = gear.id === 'blinkers' && !!firstBlinker;
  const text = gearBadgeText(gear.id, isFirst);
  const label = isFirst ? '初ブリンカー（初装着ボーナス）' : gear.name;
  return `<span class="gear-badge gear-badge--${gear.id}${isFirst ? ' is-first' : ''}" title="${label}" aria-label="馬具 ${label}">${text}</span>`;
}

export function formatGearName(name, gearId, firstBlinker = false) {
  return `${gearBadgeText(gearId, firstBlinker)}${name}`;
}

/** One-line description shown next to the gear pills in the paddock. */
export function gearEffectSummary(gearId, firstBlinker = false, race = null) {
  const gear = getGear(gearId);
  switch (gear.id) {
    case 'hood':
      return '掛かりダウン・テンション安定。ズブい・追込寄りは行き脚がやや控えめ。';
    case 'blinkers':
      if (firstBlinker) return '初装着ボーナスあり！ 行き脚・集中力・末脚を今回の1戦だけ後押し。';
      return '行き脚・集中力アップ。追い比べで少しプラス（高テンションは掛かり注意）。';
    case 'cheekpieces':
      return '程よく集中力アップ。ブリンカーより効果も副作用もマイルド。';
    case 'shadowroll': {
      const surface = race?.surface || '';
      const going = resolveTrackCondition(race);
      if (surface === 'ダート' || going === '重' || going === '不良') {
        return 'ダート・重/不良馬場のロスを軽減。砂被りに強い。';
      }
      if (going === '稍重') return '稍重の芝ではわずかに恩恵。ダート・重馬場で本領を発揮。';
      return '芝・良馬場では恩恵は控えめ。ダート・重馬場で本領を発揮。';
    }
    default:
      return '補正なし・安定。馬の力をそのまま出します。';
  }
}

function hash32(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function isHighTensionHorse(horse) {
  if (!horse || typeof horse !== 'object') return false;
  if (typeof horse.highTension === 'boolean') return horse.highTension;
  const stats = horse.stats || {};
  const text = `${horse.name || ''} ${horse.comment || ''} ${horse.profile || ''}`;
  if (/気性|気迫|テンション|喧嘩|闘志|勝気|激し/.test(text)) return true;
  return Number(stats.grit) >= 80 || Number(stats.start) >= 78;
}

export function isSluggishHorse(horse) {
  if (!horse || typeof horse !== 'object') return false;
  if (typeof horse.sluggish === 'boolean') return horse.sluggish;
  const text = `${horse.comment || ''} ${horse.profile || ''}`;
  if (/ズブ|鈍|重い/.test(text)) return true;
  const style = horse.style || '';
  const start = Number(horse.stats?.start ?? 70);
  return style === '追込' || (style === '差し' && start <= 55);
}

/**
 * Build the compact gear modifier bundle for one runner.
 * Returns null for なし so the baseline race calculation is untouched.
 */
export function buildGearMods(race, horse) {
  const gearId = isValidGearId(horse?.gearId) ? String(horse.gearId) : DEFAULT_GEAR_ID;
  if (gearId === 'none') return null;

  const firstBlinker = gearId === 'blinkers' && !!horse?.gearFirstBlinker;
  const highTension = isHighTensionHorse(horse);
  const sluggish = isSluggishHorse(horse);
  const style = horse?.style || '先行';
  const closer = style === '差し' || style === '追込';
  const surface = race?.surface || '芝';
  const going = race?.going || '良';
  const dirt = surface === 'ダート';
  const wet = going === '不良' ? 1 : going === '重' ? 0.85 : going === '稍重' ? 0.4 : 0;

  const mods = {
    id: gearId,
    firstBlinker,
    highTension,
    abilityBonus: 0,
    startBonus: 0,
    gritBonus: 0,
    kickMul: 1,
    staminaBonus: 0,
    drainMul: 1,
    earlyOffset: 0,
    lateOffset: 0,
    hangChanceMul: 1,
    rivalHangRisk: 0,
  };

  switch (gearId) {
    case 'hood':
      // 掛かりを抑えてテンション安定。反応はやや鈍く、ズブい/追込寄りは行き脚が少し落ちる。
      mods.hangChanceMul = highTension ? 0.34 : 0.46;
      mods.drainMul = 0.992;
      mods.staminaBonus = 0.004;
      mods.kickMul = 0.996;
      mods.earlyOffset = (sluggish || closer) ? -0.00020 : -0.00005;
      mods.lateOffset = -0.00003;
      break;
    case 'blinkers':
      if (firstBlinker) {
        // 初ブリンカー・ボーナス（その馬の初めてのブリンカー出走1戦のみ）。
        mods.abilityBonus = 0.00018;
        mods.startBonus = 0.0009;
        mods.gritBonus = 0.00024;
        mods.kickMul = 1.008;
        mods.drainMul = 0.996;
        mods.earlyOffset = 0.00014;
        mods.lateOffset = 0.00005;
        mods.hangChanceMul = highTension ? 1.35 : 1.08;
        mods.rivalHangRisk = highTension ? 0.060 : 0.012;
      } else {
        mods.abilityBonus = 0.00008;
        mods.startBonus = 0.0004;
        mods.gritBonus = 0.00009;
        mods.kickMul = 1.003;
        mods.drainMul = 0.9985;
        mods.earlyOffset = 0.00006;
        mods.lateOffset = 0.00002;
        mods.hangChanceMul = highTension ? 1.22 : 1.04;
        mods.rivalHangRisk = highTension ? 0.045 : 0.008;
      }
      break;
    case 'cheekpieces':
      // ブリンカーより効果も副作用もマイルド。
      mods.abilityBonus = 0.00004;
      mods.startBonus = 0.0002;
      mods.gritBonus = 0.00005;
      mods.kickMul = 1.0015;
      mods.drainMul = 0.999;
      mods.earlyOffset = 0.00003;
      mods.lateOffset = 0.00001;
      mods.hangChanceMul = highTension ? 1.10 : 1.02;
      mods.rivalHangRisk = highTension ? 0.025 : 0.004;
      break;
    case 'shadowroll':
      if (dirt) {
        mods.abilityBonus = 0.00015 + 0.000125 * wet;
        mods.startBonus = 0.0001 + 0.00015 * wet;
        mods.lateOffset = 0.00004 + 0.000035 * wet;
        mods.drainMul = 1 - 0.006 - 0.004 * wet;
      } else {
        // 芝・良馬場では控えめ。稍重〜不良で少しだけ恩恵。
        mods.abilityBonus = 0.00002 + 0.0001 * wet;
        mods.startBonus = wet > 0 ? 0.000075 * wet : 0;
        mods.lateOffset = wet > 0 ? 0.00003 * wet : 0;
        mods.drainMul = 1 - 0.001 - 0.003 * wet;
      }
      break;
    default:
      return null;
  }
  return mods;
}

/**
 * Deterministic, attribute-weighted rival gear assignment.
 * Roughly 60-65% of rivals stay at なし; dirt/heavy going favors シャドー,
 * front/high-tension types favor ブリンカー/メンコ, closers favor チーク/メンコ.
 */
export function assignRivalGear(race, horse, seedText = '') {
  const stats = horse?.stats || {};
  const style = horse?.style || '先行';
  const surface = race?.surface || '芝';
  const going = race?.going || '良';
  const dirt = surface === 'ダート';
  const wet = going === '不良' ? 1 : going === '重' ? 0.85 : going === '稍重' ? 0.4 : 0;
  const highTension = isHighTensionHorse(horse);
  const sluggish = isSluggishHorse(horse);
  const text = `${horse?.name || ''} ${horse?.comment || ''} ${horse?.profile || ''}`;

  const weights = {
    none: 66,
    blinkers: 6,
    hood: 8,
    cheekpieces: 9,
    shadowroll: dirt ? 12 : (wet > 0 ? 8 : 2),
  };

  if (style === '逃げ' || style === '先行') weights.blinkers += 4;
  if (style === '差し' || style === '追込') {
    weights.hood += 2;
    weights.cheekpieces += 2;
    if (dirt) weights.shadowroll += 2;
  }
  if (style === '追込') weights.hood += 2;
  if (Number(stats.start) >= 80) weights.blinkers += 2;
  if (Number(stats.kick) >= 70) {
    weights.blinkers += 2;
    weights.cheekpieces += 2;
  }
  if (Number(stats.stamina) >= 78) weights.hood += 2;
  if (highTension) {
    weights.hood += 4;
    weights.blinkers += 2;
  }
  if (/気性|気迫|テンション|喧嘩|闘志|勝気|激し/.test(text)) {
    weights.blinkers += 3;
    weights.hood += 2;
  }
  if (sluggish) weights.hood += 2;
  if (dirt) weights.shadowroll += 2;
  if (wet > 0) weights.shadowroll += Math.round(6 * wet);

  const ids = ['none', 'blinkers', 'hood', 'cheekpieces', 'shadowroll'];
  const total = ids.reduce((sum, id) => sum + weights[id], 0);
  const key = seedText || `${race?.id || ''}:${horse?.num || 0}:${horse?.name || ''}`;
  const roll = (hash32(`${key}:gear`) % 10000) / 10000;
  let acc = 0;
  let gearId = 'none';
  for (const id of ids) {
    acc += weights[id] / total;
    if (roll < acc) { gearId = id; break; }
  }

  let firstBlinker = false;
  if (gearId === 'blinkers') {
    // たまにライバルにも「初ブリンカー」が混ざる。
    firstBlinker = (hash32(`${key}:first-blinkers`) % 100) < 16;
  }
  return { gearId, firstBlinker, highTension };
}

/** One-line effect comment for the result screen 作戦メモ. */
export function gearMemoLine({ gearId, firstBlinker = false, race = null, tactic = null, pos = 0 }) {
  const id = isValidGearId(gearId) ? String(gearId) : DEFAULT_GEAR_ID;
  const place = Number(pos) || 0;
  const win = place === 1;
  const placed = place >= 1 && place <= 3;
  const hang = !!tactic?.hang;
  const surface = race?.surface || '芝';
  const going = resolveTrackCondition(race);

  switch (id) {
    case 'blinkers':
      if (firstBlinker) {
        if (win) return '初ブリンカーがドンピシャ！最後まで集中して走り切った。';
        if (placed) return '初ブリンカーの初戦効果で行き脚よく運び、上位争いに加わった。';
        return '初ブリンカーの初戦効果で行き脚は出たが、次走からは通常効果となる。';
      }
      if (hang) return 'ブリンカーで行き脚は出たが、テンション高めで道中掛かり気味になった。';
      if (win) return 'ブリンカー効果で行き脚と集中力が続き、追い比べで踏ん張り切った。';
      return 'ブリンカー効果で行き脚と集中力を保ち、前向きに走り切った。';
    case 'hood':
      if (hang) return 'メンコを着けても道中はやや掛かり気味。次は折り合い面を再調整したい。';
      if (win) return 'メンコ効果で道中しっかり折り合い、ロスなく運んで押し切った。';
      if (placed) return 'メンコ効果で道中しっかり折り合い、上位争いを支えた。';
      return 'メンコ効果で道中しっかり折り合い、テンションを安定させた。';
    case 'cheekpieces':
      if (hang) return 'チークピーシーズで程よく集中したが、道中やや掛かり気味になった。';
      if (win) return 'チークピーシーズ効果で程よく集中し、スムーズに押し切った。';
      return 'チークピーシーズ効果で程よく集中し、スムーズな競馬ができた。';
    case 'shadowroll':
      if (going === '重' || going === '不良') {
        const trackName = `${going}馬場`;
        if (win) return `シャドーロールが${trackName}での消耗を抑え、最後まで安定して押し切った。`;
        return `シャドーロールが${trackName}での消耗を抑え、安定した走りを支えた。`;
      }
      if (surface === 'ダート') {
        if (win) return 'シャドーロールが砂の影響を抑え、最後まで安定して押し切った。';
        return 'シャドーロールが砂などの影響を抑え、安定した走りを支えた。';
      }
      if (win) return 'シャドーロールが足元の気掛かりを抑え、最後まで集中して押し切った。';
      return 'シャドーロールが足元の気掛かりを抑え、走りに集中できた。';
    default:
      return '補正なしの標準仕様。馬の力をそのまま発揮した。';
  }
}
