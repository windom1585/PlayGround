// 蒼穹のターフ — jockey master and pre-race instruction definitions
// All jockeys and profiles are fictional. This module has no DOM or engine
// dependencies so the race engine can apply the same light modifiers used by
// the UI and balance checks.

export const RACE_STYLES = ['逃げ', '先行', '差し', '追込'];

export const DEFAULT_JOCKEY_ID = 'mochizuki';
export const DEFAULT_RACE_STYLE = 'auto';
export const DEFAULT_TEMPO_INSTRUCTION = 'standard';

// 減量特典を全レースで有効にする（テスト実装）。
// false に切り替えると、G1・重賞（GII / GIII / 海外GIを含む）では減量特典が無効になる。
export const JOCKEY_WEIGHT_ALLOWANCE_IN_GRADED = true;

export const JOCKEY_RANK_EXECUTION = { S: 0.96, A: 0.87, B: 0.79, C: 0.70 };

export const STYLE_CHOICES = [
  { id: 'auto', label: 'おまかせ', desc: '馬の得意脚質で走る（初期値）' },
  { id: '逃げ', label: '逃げ', desc: 'ハナを狙って主導権を取る' },
  { id: '先行', label: '先行', desc: '好位で流れに乗る' },
  { id: '差し', label: '差し', desc: '中団から直線で差す' },
  { id: '追込', label: '追込', desc: '後方から末脚に賭ける' },
];

export const TEMPO_INSTRUCTIONS = [
  {
    id: 'standard', label: '標準', short: '標準',
    desc: '補正なし・安定。騎手の得意条件だけが素直に生きる。',
  },
  {
    id: 'early', label: '早め仕掛け', short: '早め',
    desc: '3〜4角から進出。持久力・スタミナ寄りで、終盤のスタミナ消費が増える。',
  },
  {
    id: 'wait', label: 'ワンテンポ溜める', short: '溜める',
    desc: '直線まで温存。末脚の伸びが増すが、前詰まり・届かないリスクも増える。',
  },
  {
    id: 'relax', label: '折り合い重視', short: '折り合い',
    desc: '掛かり発生率と序盤のスタミナ消費を減らす。やや後ろ寄りになる可能性。',
  },
];

// Lightweight master. `fit` is the single source of truth for compatibility:
// styles / instructions / distance range / surface / going / longshot.
export const JOCKEYS = [
  {
    id: 'takatori',
    name: '鷹取 遼',
    rank: 'S',
    tag: '王道エース',
    fit: { styles: [...RACE_STYLES], instructions: TEMPO_INSTRUCTIONS.map((t) => t.id) },
    fitText: '全脚質・全指示で安定（指示の実行率が最も高い）',
    short: 'どんな展開でも崩れにくい王道のエース。',
    special: 'allRound',
    allowanceKg: 0,
  },
  {
    id: 'kurosaki',
    name: '黒崎 剛',
    rank: 'A',
    tag: '剛腕タイプ',
    fit: { styles: ['追込'], instructions: ['early'] },
    fitText: '追込・早め仕掛け／追い比べ時にプラス補正',
    short: '豪快な手綱さばきで、追い比べに強い剛腕。',
    special: 'duel',
    allowanceKg: 0,
  },
  {
    id: 'minase',
    name: '水無瀬 蓮',
    rank: 'A',
    tag: '折り合い職人',
    fit: { instructions: ['relax'] },
    fitText: '折り合い重視／気性難や距離延長時の掛かりを大幅軽減',
    short: '馬の気持ちを読むのが巧い折り合いの名手。',
    special: 'relaxHang',
    allowanceKg: 0,
  },
  {
    id: 'hayami',
    name: '速見 隼人',
    rank: 'B',
    tag: '逃げの名手',
    fit: { styles: ['逃げ'] },
    fitText: '逃げ／序盤〜道中のペース安定・粘り増',
    short: '逃げ馬のリズムを守らせれば右に出る者なし。',
    special: 'nige',
    allowanceKg: 0,
  },
  {
    id: 'kiryu',
    name: '桐生 誠',
    rank: 'B',
    tag: 'イン突き・溜め',
    fit: { instructions: ['wait'] },
    fitText: 'ワンテンポ溜める／直線の末脚補正大（詰まりリスクも残す）',
    short: 'インを突くタイミングと脚溜めが持ち味。',
    special: 'waitKick',
    allowanceKg: 0,
  },
  {
    id: 'akane',
    name: '茜谷 翔',
    rank: 'B',
    tag: 'スプリント職人',
    fit: { distance: { min: 1000, max: 1600 } },
    fitText: '芝・ダート問わず1000〜1600m／位置取り安定',
    short: '短距離〜マイルで的確にポジションを取る。',
    special: 'sprintPos',
    allowanceKg: 0,
  },
  {
    id: 'hasegawa',
    name: '長谷川 厳',
    rank: 'B',
    tag: 'ステイヤー巧者',
    fit: { distance: { min: 2400, max: Infinity } },
    fitText: '2400m以上／道中のスタミナ消費軽減',
    short: '長距離で息を整え、スタミナを残す職人。',
    special: 'stayDrain',
    allowanceKg: 0,
  },
  {
    id: 'todoroki',
    name: '轟 健太',
    rank: 'B',
    tag: 'ダート豪腕',
    fit: { surfaces: ['ダート'] },
    fitText: 'ダート戦全般／パワー・伸び補正',
    short: '砂を嫌わず力強く押し切るダート巧者。',
    special: 'dirtPower',
    allowanceKg: 0,
  },
  {
    id: 'saeki',
    name: '佐伯 辰雄',
    rank: 'B',
    tag: '渋いベテラン',
    fit: { going: ['稍重', '重', '不良'], longshot: true },
    fitText: '人気薄・重／不良など荒れやすい条件で一発補正',
    short: '荒れ模様のレースで底力を引き出すベテラン。',
    special: 'upset',
    allowanceKg: 0,
  },
  {
    id: 'mochizuki',
    name: '望月 陽一',
    rank: 'C',
    tag: '堅実な中堅',
    fit: {},
    fitText: '突出補正はないがクセがなく指示通り運びやすい（初期デフォルト）',
    short: '大きな武器はないが、堅実に指示をこなす。',
    special: 'steady',
    allowanceKg: 0,
  },
  {
    id: 'aoi',
    name: '葵 裕太',
    rank: 'C',
    tag: '勢いのある若手',
    fit: { styles: ['先行', '逃げ'] },
    fitText: '先行・逃げ／減量特典（-2kg相当の軽斤量補正）',
    short: '勢いのある若手。前々で運ぶ競馬が得意。',
    special: 'youthFront',
    allowanceKg: 2,
  },
  {
    id: 'hoshino',
    name: '星野 陸',
    rank: 'C',
    tag: '期待のルーキー',
    fit: {},
    fitText: '指示ズレがやや起きやすい／減量特典（-3kg相当の軽斤量補正）',
    short: '若さゆえのズレはあるが、減量は大きな武器。',
    special: 'rookie',
    allowanceKg: 3,
  },
];

// Per-jockey post-race comments. Kept as a small lightweight dictionary:
//   win   = 1着
//   place = 2〜5着（惜敗）
//   loss  = 6着以下（惨敗）
// Each jockey has their own tone so the result screen never falls back to a
// shared template unless an unknown legacy id is encountered.
export const JOCKEY_RESULT_COMMENTS = {
  takatori: {
    win: [
      'この馬の走りを信じていました。堂々たる勝利、誇りに思います。',
      '王道の走りで期待に応えました。次も同じ集中力で臨みます。',
    ],
    place: [
      '勝ち切れませんでしたが、崩れず走れたのは収穫です。次は頂点を取りに行きます。',
      '悔しさは残ります。ですが内容は悪くありません。立て直して参ります。',
    ],
    loss: [
      '今日は力を出し切れませんでした。原因を整理し、次走で取り返します。',
      '敗因は明確です。騎手として、この馬をもう一段上へ導きます。',
    ],
  },
  kurosaki: {
    win: [
      'よっしゃ来た！この馬の強さは本物だ。次も堂々と行くぞ！',
      '力勝負なら負けねえ！いい手応えだった、このまま突っ走るぞ！',
    ],
    place: [
      'チッ、届かなかったか。でも走りは悪くねえ、次は押し切る！',
      'あと一歩か。悔しいが、この馬の底力は見えた。次だ次！',
    ],
    loss: [
      '今日は全然かみ合わなかった。俺が立て直してやるから心配すんな。',
      '負けたもんは仕方ねえ。次はもっと強く押し込んでやる！',
    ],
  },
  minase: {
    win: [
      '道中はしっかり折り合えました。馬のリズムを崩さず、理想的な競馬ができたと思います。',
      '落ち着いて運べたことが何よりです。この馬の良さを引き出せました。',
    ],
    place: [
      '折り合いは取れましたが、最後の詰めがわずかに足りませんでした。次はもっと丁寧に組み立てます。',
      '内容としては悪くありません。ただ、勝ち切るにはもう一段の工夫が必要ですね。',
    ],
    loss: [
      '今日はリズムを崩してしまいました。反省点を整理し、次は落ち着かせて臨みます。',
      '馬に申し訳ない結果です。折り合いから見直して、しっかり立て直します。',
    ],
  },
  hayami: {
    win: [
      '最高のリズムで逃げられました！この馬のスピードを信じて、思い切って行きました。',
      'ハナを取ってからがスムーズでしたね。自分の形に持ち込めば強いです！',
    ],
    place: [
      'いいペースで行けたんですが、最後に差されてしまいました。次は粘り切ります！',
      'リズムは悪くなかったです。勝ち切るために、もうひと伸び磨いてきます。',
    ],
    loss: [
      '今日はペースを守れませんでした。逃げの形に持ち込めず、悔しいですね。',
      '流れが厳しかったです。次はもっと自分のリズムで運べるようにします。',
    ],
  },
  kiryu: {
    win: [
      'じっくり溜めてインを突きました。直線の伸びは狙い通りでしたね。',
      '我慢した分、しっかり脚が溜まりました。あのタイミングで出られたのが大きいです。',
    ],
    place: [
      '溜めは効きましたが、前が詰まって抜けきれませんでした。次はもう少し外も使います。',
      'いい脚は使えました。ただ、届く位置取りではなかったですね。次は修正します。',
    ],
    loss: [
      '内で脚を溜めすぎました。展開が向かず、持ち味を出せませんでした。',
      '今日はタイミングが合いませんでした。次は仕掛けの位置を変えてみます。',
    ],
  },
  akane: {
    win: [
      'ポジションは完璧でした。短いところでのキレを存分に活かせましたね。',
      'スタートから流れに乗れました。この距離ならこの馬のスピードが生きるはずです。',
    ],
    place: [
      '位置取りは悪くなかったですが、最後のひと押しが足りませんでした。',
      'この距離でこの相手なら、もっとやれるはずです。次は仕留めます。',
    ],
    loss: [
      '今日はスタートで後手を踏みました。短距離では致命的ですね。次は修正します。',
      '流れに乗れず、持ち味のスピードを活かせませんでした。次は巻き返します。',
    ],
  },
  hasegawa: {
    win: [
      '長い距離でも息が続きました。道中でしっかり脚を残せたのが大きいです。',
      '慌てずに運べました。この馬のスタミナを信じて、最後まで追えましたよ。',
    ],
    place: [
      '距離は合っていましたが、直線で踏ん張り切れませんでした。次はもっと締めます。',
      '悪くない走りでした。ただ、勝つには終いのもうひと踏ん張りが欲しいですね。',
    ],
    loss: [
      '今日は道中で脚を使ってしまいました。長い距離では響きますね。次は整えます。',
      'スタミナを残す競馬ができませんでした。立て直して、次は自分の形に。',
    ],
  },
  todoroki: {
    win: [
      '砂を噛んでもひるまねえ！この馬のパワーはダートでこそ光る！',
      '力でねじ伏せたな！今日は胸を張っていい走りだったぞ！',
    ],
    place: [
      '押し切れなかったが、パワー負けはしてねえ。次はもっと強く踏み込む！',
      'あと少しだったな。ダートならこの馬の力はもっと出せる、次だ！',
    ],
    loss: [
      '今日は砂をかぶってリズムを崩した。次は位置取りから立て直す！',
      '力が出し切れなかったな。悔しいが、次はもっと熱く行くぞ！',
    ],
  },
  saeki: {
    win: [
      'へへっ、荒れ模様は大歓迎でね。こういう条件でこそ底力が咲くもんだ。',
      'ベテランの読み通りってやつさ。馬の力を信じて乗っただけだよ。',
    ],
    place: [
      '惜しかったねえ。でもこの条件でこれだけ走れれば上出来さ、次も狙うよ。',
      'あと一歩だったが、若い馬に負けなかったのは収穫だ。次はもらうよ。',
    ],
    loss: [
      '今日は読みが外れたね。まあ、こういう日もある。次で取り返すさ。',
      '条件が向かなかったな。ベテランの意地を見せるのは次だよ。',
    ],
  },
  mochizuki: {
    win: [
      '嬉しいです！指示通りに運べましたし、馬がしっかり応えてくれました。',
      '堅実に自分の仕事をできました。次もこの調子で丁寧に乗ります。',
    ],
    place: [
      '惜しい結果でしたが、大きなミスなく運べました。次はもう一歩踏み込みます。',
      'チャンスはありましたね。もう少し積極的に動ければ、と思いました。',
    ],
    loss: [
      'すみません、今日はうまく運べませんでした。次へ向けてしっかり見直します。',
      '力は出せたと思うのですが、結果につながらず悔しいです。次は頑張ります。',
    ],
  },
  aoi: {
    win: [
      'やったー！思い切って行けました！この馬、本当に強いです！',
      '最高です！前々で運べたのが良かったと思います。次も頑張ります！',
    ],
    place: [
      '惜しかったですー！でも手応えはありました。次こそ勝ちたいです！',
      'あと一歩でした！この悔しさをバネにして、次はもっと行きます！',
    ],
    loss: [
      'うーん、今日はうまく行きませんでした…。でも次は絶対巻き返します！',
      'すみません、力が足りませんでした。もっと勉強して、次は見返します！',
    ],
  },
  hoshino: {
    win: [
      'わあ、勝てました！先輩方に教わったことをやってみたら、本当に届きました！',
      '信じられないです…！でも嬉しいです！この馬と一緒に、これからも頑張ります！',
    ],
    place: [
      'あと少しでした…！でも、いい経験になりました。次は勝てるように頑張ります！',
      '悔しいですけど、走りは手応えありました！先輩に教わったことをもっと磨きます！',
    ],
    loss: [
      'ダメでした…。自分の未熟さを感じました。次はもっと落ち着いて乗ります！',
      'すみません、うまく乗れませんでした…。でも今日の反省を次につなげます！',
    ],
  },
};

/** Pick a deterministic per-jockey comment for win / place (2-5) / loss (6+). */
export function jockeyResultComment(jockeyId, outcome, seed = 0) {
  const jockey = JOCKEY_BY_ID.get(String(jockeyId || '')) || getDefaultJockey();
  const group = JOCKEY_RESULT_COMMENTS[jockey.id] || JOCKEY_RESULT_COMMENTS[DEFAULT_JOCKEY_ID];
  const key = outcome === 'win' ? 'win' : outcome === 'place' ? 'place' : 'loss';
  const list = Array.isArray(group?.[key]) ? group[key] : [];
  if (!list.length) return '';
  const n = Math.abs(Math.floor(Number(seed) || 0));
  return list[n % list.length];
}

const JOCKEY_BY_ID = new Map(JOCKEYS.map((jockey) => [jockey.id, jockey]));
const TEMPO_BY_ID = new Map(TEMPO_INSTRUCTIONS.map((tempo) => [tempo.id, tempo]));
const STYLE_BY_ID = new Map(STYLE_CHOICES.map((style) => [style.id, style]));

export function getDefaultJockey() {
  return JOCKEY_BY_ID.get(DEFAULT_JOCKEY_ID) || JOCKEYS[0];
}

export function getJockeyById(id) {
  return JOCKEY_BY_ID.get(String(id || '')) || getDefaultJockey();
}

export function hasJockeyId(id) {
  return JOCKEY_BY_ID.has(String(id || ''));
}

export function getTempoInstruction(id) {
  return TEMPO_BY_ID.get(String(id || '')) || TEMPO_BY_ID.get(DEFAULT_TEMPO_INSTRUCTION);
}

export function isValidTempoInstruction(id) {
  return TEMPO_BY_ID.has(String(id || ''));
}

export function isValidRaceStyleChoice(id) {
  return STYLE_BY_ID.has(String(id || ''));
}

export function getStyleChoice(id, naturalStyle = '先行') {
  const key = isValidRaceStyleChoice(id) ? String(id) : DEFAULT_RACE_STYLE;
  if (key === 'auto') {
    return { id: 'auto', label: `おまかせ（${naturalStyle}）`, short: 'おまかせ' };
  }
  const def = STYLE_BY_ID.get(key);
  return { id: key, label: def.label, short: def.short || def.label };
}

/** Fill additive defaults for saves created before jockey/instruction support. */
export function normalizeHorseJockeySetup(horse) {
  if (!horse || typeof horse !== 'object') return horse;
  horse.jockeyId = hasJockeyId(horse.jockeyId) ? String(horse.jockeyId) : DEFAULT_JOCKEY_ID;
  horse.raceStyle = isValidRaceStyleChoice(horse.raceStyle) ? String(horse.raceStyle) : DEFAULT_RACE_STYLE;
  horse.tempoInstruction = isValidTempoInstruction(horse.tempoInstruction)
    ? String(horse.tempoInstruction)
    : DEFAULT_TEMPO_INSTRUCTION;
  return horse;
}

export function getHorseJockeySetup(horse) {
  const safe = horse && typeof horse === 'object' ? horse : {};
  const jockey = getJockeyById(safe.jockeyId);
  const raceStyle = isValidRaceStyleChoice(safe.raceStyle) ? String(safe.raceStyle) : DEFAULT_RACE_STYLE;
  const tempoId = isValidTempoInstruction(safe.tempoInstruction)
    ? String(safe.tempoInstruction)
    : DEFAULT_TEMPO_INSTRUCTION;
  const naturalStyle = RACE_STYLES.includes(safe.style) ? safe.style : '先行';
  const effectiveStyle = raceStyle === 'auto' ? naturalStyle : raceStyle;
  return {
    jockeyId: jockey.id,
    jockey,
    raceStyle,
    naturalStyle,
    effectiveStyle,
    styleChoice: getStyleChoice(raceStyle, naturalStyle),
    tempoId,
    tempo: getTempoInstruction(tempoId),
  };
}

export function isGradedRaceForAllowance(race) {
  if (!race) return false;
  const key = String(race.gradeKey || '').toLowerCase();
  if (['g1', 'g2', 'g3', 'arc', 'dubai', 'bc'].includes(key)) return true;
  if (race.invitationOnly) return true;
  const grade = String(race.grade || '').trim();
  return /^(GI|GII|GIII|G1|G2|G3)$/i.test(grade) || grade.includes('重賞');
}

/** Single switch for future G1 / graded weight-allowance restrictions. */
export function weightAllowanceApplies(race) {
  if (JOCKEY_WEIGHT_ALLOWANCE_IN_GRADED) return true;
  return !isGradedRaceForAllowance(race);
}

/**
 * Evaluate whether a jockey's good-condition tags match this race/setup.
 * Any listed condition can trigger compatibility; `count` lets specific
 * effects reward a double match (e.g. 黒崎's 追込 + 早め仕掛け).
 */
export function evaluateJockeyFit(jockey, opts = {}) {
  const fit = jockey?.fit || {};
  const style = String(opts.style || '');
  const tempoId = String(opts.tempoId || '');
  const distance = Number(opts.distance) || 0;
  const surface = String(opts.surface || '芝');
  const going = String(opts.going || '良');
  const longshot = !!opts.longshot;

  const styleMatch = Array.isArray(fit.styles) ? fit.styles.includes(style) : false;
  const instructionMatch = Array.isArray(fit.instructions) ? fit.instructions.includes(tempoId) : false;
  const distanceMatch = fit.distance
    ? distance >= Number(fit.distance.min ?? 0) && distance <= Number(fit.distance.max ?? Infinity)
    : false;
  const surfaceMatch = Array.isArray(fit.surfaces) ? fit.surfaces.includes(surface) : false;
  const goingMatch = Array.isArray(fit.going) ? fit.going.includes(going) : false;
  const longshotMatch = fit.longshot === true && longshot;
  const matches = {
    style: styleMatch,
    instruction: instructionMatch,
    distance: distanceMatch,
    surface: surfaceMatch,
    going: goingMatch,
    longshot: longshotMatch,
  };
  const count = Object.values(matches).filter(Boolean).length;
  return { matched: count > 0, matches, count };
}

// ---------------------------------------------------------------------------
// Short race-call / result-log lines. Kept here so live calls and the result
// screen use the same wording rules.
// ---------------------------------------------------------------------------
function callTempoPhrase(mods, tactic) {
  const tempo = getTempoInstruction(mods?.tempoId);
  if (mods?.tempoId === 'early') return '早め仕掛けで3〜4角から押し上げる';
  if (mods?.tempoId === 'wait') return 'ワンテンポ溜めて直線へ';
  if (mods?.tempoId === 'relax') return '折り合い重視で脚を溜める';
  return `${tempo.label}の指示で運ぶ`;
}

export function jockeyCallText({ jockeyMods, tactic, horseName }) {
  if (!jockeyMods) return '';
  const jockey = getJockeyById(jockeyMods.id);
  const mods = jockeyMods;
  const t = tactic || {};
  const name = horseName || '愛馬';
  const tempo = getTempoInstruction(mods.tempoId);

  if (t.executed === false) {
    if (jockey.rank === 'C') {
      return `${jockey.name}騎手、${tempo.label}の指示がやや噛み合わず…${name}のリズムが乱れる。`;
    }
    return `${jockey.name}騎手の${tempo.label}、わずかに指示とズレる。立て直して${name}を導く。`;
  }

  if (mods.special === 'allRound') {
    return `王道エース・鷹取が${tempo.label}の指示を完璧にこなし、${name}をエスコート。`;
  }
  if (!mods.fitMatched && !['steady', 'rookie', 'allRound'].includes(mods.special)) {
    return `${jockey.name}騎手、得意条件とは外れたが${callTempoPhrase(mods, t)}。`;
  }
  switch (mods.special) {
    case 'duel':
      return mods.tempoId === 'early'
        ? `剛腕・黒崎が早め先頭へ！${name}をぐいぐい押し上げる。`
        : `剛腕・黒崎が追込一閃！${name}を馬群の外へ誘う。`;
    case 'relaxHang':
      return `折り合い職人・水無瀬が掛かりを抑え、${name}を折り合い重視で導く。`;
    case 'nige':
      return mods.style === '逃げ'
        ? `逃げの名手・速見が${name}を軽快に先導する。`
        : `${jockey.name}騎手が${callTempoPhrase(mods, t)}。`;
    case 'waitKick':
      return `桐生のイン突き！${name}をワンテンポ溜めて直線へ。`;
    case 'sprintPos':
      return `スプリント職人・茜谷が${name}の位置取りをピタリと決める。`;
    case 'stayDrain':
      return `ステイヤー巧者・長谷川が${name}のペースを整え、スタミナを温存する。`;
    case 'dirtPower':
      return `ダート豪腕・轟が${name}のパワーを引き出す！`;
    case 'upset':
      return t.upset
        ? `渋いベテラン・佐伯、${name}で一発の気配！`
        : `渋いベテラン・佐伯が荒れ展開を狙い、${name}を迎える。`;
    case 'youthFront':
      return `若手・葵が${name}を先行策で軽やかに運ぶ！`;
    case 'rookie': {
      const kg = mods.allowanceKg > 0 ? `減量${mods.allowanceKg}kgを活かして` : '';
      return `期待のルーキー・星野、${kg}${name}を粘らせる！`;
    }
    case 'steady':
      return `堅実な望月が${name}を指示通りに運ぶ。${tempo.short}策で折り合い良好。`;
    default:
      return `${jockey.name}騎手が${callTempoPhrase(mods, t)}。`;
  }
}

export function jockeyResultMemo({ jockeyMods, tactic, pos, horseName }) {
  if (!jockeyMods) return '';
  const jockey = getJockeyById(jockeyMods.id);
  const mods = jockeyMods;
  const t = tactic || {};
  const name = horseName || '愛馬';
  const place = Number(pos) === 1 ? '1着でゴール' : `${Number(pos) || 8}着`;
  const tempo = getTempoInstruction(mods.tempoId);
  const allowanceNote = mods.allowanceKg > 0 ? `減量${mods.allowanceKg}kgを活かし、` : '';

  if (t.executed === false) {
    if (jockey.rank === 'C') {
      return `${jockey.name}騎手、${tempo.label}の指示がややズレたが${allowanceNote}${name}は${place}。`;
    }
    return `${jockey.name}騎手、${tempo.label}の指示とややズレながら${name}を${place}に導いた。`;
  }
  if (t.hang) {
    return `${jockey.name}騎手、道中で掛かり気味になったが${name}は${place}。次は折り合い重視で。`;
  }
  if (mods.special === 'waitKick' && mods.tempoId === 'wait') {
    if (t.blocked) return `桐生のイン突きからワンテンポ溜めたが前が詰まり、${name}は${place}。`;
    return `桐生のイン突きからワンテンポ溜め、${name}の末脚が弾けて${place}！`;
  }
  if (mods.special === 'upset' && mods.fitMatched) {
    return t.upset
      ? `渋いベテラン・佐伯の一発が炸裂！荒れ条件で${name}が${place}。`
      : `渋いベテラン・佐伯が荒れ展開を狙ったが、${name}は${place}。`;
  }
  if (!mods.fitMatched && !['steady', 'rookie', 'allRound'].includes(mods.special)) {
    return `${jockey.name}騎手、得意条件とは外れたが${name}を${place}に導いた。`;
  }
  switch (mods.special) {
    case 'allRound':
      return `王道エース・鷹取が${tempo.label}の指示を完璧に実行。${name}は${place}。`;
    case 'duel':
      return `剛腕・黒崎が${mods.tempoId === 'early' ? '早めに動いて' : '追い比べで'}粘り込み、${name}は${place}。`;
    case 'relaxHang':
      return `折り合い職人・水無瀬が掛かりを抑え、${name}は折り合い重視の競馬で${place}。`;
    case 'nige':
      if (mods.style === '逃げ') return `逃げの名手・速見がペースを守り、${name}は${place}。`;
      return `${jockey.name}騎手が${tempo.label}で運び、${name}は${place}。`;
    case 'sprintPos':
      return `スプリント職人・茜谷が位置取りを決め、${name}は${place}。`;
    case 'stayDrain':
      return `ステイヤー巧者・長谷川がスタミナを温存し、${name}は${place}。`;
    case 'dirtPower':
      return `ダート豪腕・轟のパワーが実り、${name}は${place}。`;
    case 'youthFront':
      return `若手・葵が${name}を先行策で運び、${place}。`;
    case 'rookie':
      return `期待のルーキー・星野が${allowanceNote}${name}を${place}に導いた。`;
    case 'steady':
      return `堅実な望月が指示通りに運び、${name}は${place}。`;
    default:
      return `${jockey.name}騎手が${tempo.label}で導き、${name}は${place}。`;
  }
}
