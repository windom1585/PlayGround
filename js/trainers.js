// 蒼穹のターフ — trainer (調教師) master
// Pure module shared by the career logic, race engine and UI. Trainers give
// light, readable bonuses to training, rest, gate work or race-day readiness.

export const DEFAULT_TRAINER_ID = 'satori';

export const TRAINERS = [
  {
    id: 'satori',
    name: '佐鳥 玄',
    field: '均衡型',
    tag: '堅実な現場型',
    short: '調教も休養も無難にこなす、最初に任せたいバランス型。',
    effectText: '調教の伸び +4% ／ 休養の回復 +4%',
    effects: {
      trainingMul: 1.04,
      restRecoveryMul: 1.04,
      restConditionMul: 1.04,
    },
  },
  {
    id: 'kito',
    name: '鬼頭 剛',
    field: '追い込み型',
    tag: '叩き上げの鬼軍曹',
    short: 'ガンガン追い込んで伸ばすが、疲労も溜まりやすい。',
    effectText: '調教の伸び +10% ／ 調教の体力消費 +10% ／ 休養の気合回復 -6%',
    effects: {
      trainingMul: 1.10,
      trainingCostMul: 1.10,
      restConditionMul: 0.94,
    },
  },
  {
    id: 'izumi',
    name: '和泉 澪',
    field: '休養重視',
    tag: 'ケアの名手',
    short: '休養と体調管理を得意とする、穏やかな担当。',
    effectText: '休養の体力回復 +22% ／ 休養の気合回復 +16% ／ 調教の伸び -3%',
    effects: {
      trainingMul: 0.97,
      restRecoveryMul: 1.22,
      restConditionMul: 1.16,
    },
  },
  {
    id: 'hiiragi',
    name: '柊 真澄',
    field: 'ゲート・気性',
    tag: 'ゲート職人',
    short: 'ゲート練習を重点的に指導し、気性難による出遅れも抑える。',
    effectText: 'ゲート練習の伸び +38% ／ 出遅れ確率 ×0.70',
    effects: {
      trainingMul: 1.0,
      gateTrainingMul: 1.38,
      lateStartMul: 0.70,
    },
  },
  {
    id: 'asakura',
    name: '朝倉 遼',
    field: '実戦型',
    tag: 'レース調整の達人',
    short: 'レース当日の仕上げに定評。実戦での力をわずかに引き上げる。',
    effectText: 'レース時の実戦補正 +0.25% ／ 休養の気合回復 +6% ／ 調教の伸び -2%',
    effects: {
      trainingMul: 0.98,
      raceAbilityBonus: 0.0025,
      restConditionMul: 1.06,
    },
  },
];

const TRAINER_BY_ID = new Map(TRAINERS.map((trainer) => [trainer.id, trainer]));

const NEUTRAL_MODS = Object.freeze({
  trainingMul: 1,
  trainingCostMul: 1,
  gateTrainingMul: 1,
  restRecoveryMul: 1,
  restConditionMul: 1,
  raceAbilityBonus: 0,
  lateStartMul: 1,
});

export function getDefaultTrainer() {
  return TRAINER_BY_ID.get(DEFAULT_TRAINER_ID) || TRAINERS[0];
}

export function getTrainerById(id) {
  return TRAINER_BY_ID.get(String(id || '')) || getDefaultTrainer();
}

export function hasTrainerId(id) {
  return TRAINER_BY_ID.has(String(id || ''));
}

export function normalizeHorseTrainer(horse) {
  if (!horse || typeof horse !== 'object') return horse;
  horse.trainerId = hasTrainerId(horse.trainerId) ? String(horse.trainerId) : DEFAULT_TRAINER_ID;
  return horse;
}

export function getHorseTrainer(horse) {
  return getTrainerById(horse?.trainerId);
}

/** Resolve a merged modifier bundle with safe neutral defaults. */
export function getTrainerMods(id) {
  const trainer = getTrainerById(id);
  return { ...NEUTRAL_MODS, ...(trainer.effects || {}) };
}
