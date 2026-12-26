// 蒼穹のターフ — career, race and rival data
// Races, rivals, jockeys and stables are fictional.
// The breeding stallions and mares in BREEDING_SIRES / BREEDING_DAMS are real racehorses,
// used as factual names and performance profiles for the production (breeding) feature.

export const CAREER_WEEKS = 18;

// Two career routes, chosen before breeding. Turf aims for the Arc de Triomphe;
// dirt aims for the Dubai World Cup. Both finals are played by hand.
export const ROUTE_INFO = {
  '芝': {
    id: '芝', label: '芝', en: 'TURF', courseName: '芝コース',
    qualifierId: 'grand-prix', qualifierName: '蒼穹グランプリ',
    finalId: 'arc', finalName: '凱旋門賞', finalNameEn: "PRIX DE L'ARC DE TRIOMPHE", finalShort: '凱旋門',
    venue: 'フランス・ロンシャン競馬場', venueEn: 'FRANCE GALOP ／ PARISLONGCHAMP',
    rivalsHeading: '欧州の強豪', invitationBy: 'FRANCE GALOP',
    goalText: '蒼穹グランプリ制覇 → 凱旋門賞制覇',
  },
  'ダート': {
    id: 'ダート', label: 'ダート', en: 'DIRT', courseName: 'ダートコース',
    qualifierId: 'sokyu-dirt', qualifierName: '蒼穹ダートグランプリ',
    finalId: 'dubai', finalName: 'ドバイワールドカップ', finalNameEn: 'DUBAI WORLD CUP', finalShort: 'ドバイWC',
    venue: 'UAE・メイダン競馬場', venueEn: 'DUBAI RACING CLUB ／ MEYDAN',
    rivalsHeading: '世界の強豪', invitationBy: 'DUBAI RACING CLUB',
    goalText: '蒼穹ダートグランプリ制覇 → ドバイワールドカップ制覇',
  },
};
export const GOAL_TEXT = ROUTE_INFO['芝'].goalText;

export function getRouteInfo(course) {
  return ROUTE_INFO[course] || ROUTE_INFO['芝'];
}

// ---------------------------------------------------------------------------
// 生産（配合）データ — 実在の牡馬・牝馬
// stats are 0-100 ratings used to shape the foal's starting ability.
// ---------------------------------------------------------------------------
export const BREEDING_SIRES = [
  {
    surface: '芝',
    id: 'deep-impact', name: 'ディープインパクト', nameEn: 'Deep Impact', born: 2002, coat: 1, style: '差し',
    note: '無敗の三冠馬。圧倒的な末脚で知られ、種牡馬としても数多くのGI馬を輩出した。',
    stats: { speed: 92, stamina: 90, kick: 96, start: 74, grit: 86 },
  },
  {
    surface: '芝',
    id: 'king-kamehameha', name: 'キングカメハメハ', nameEn: 'King Kamehameha', born: 2001, coat: 1, style: '先行',
    note: 'NHKマイルカップと東京優駿を制した変則二冠馬。スピードと先行力を兼備する。',
    stats: { speed: 90, stamina: 84, kick: 82, start: 88, grit: 84 },
  },
  {
    surface: '芝',
    id: 'orfevre', name: 'オルフェーヴル', nameEn: 'Orfevre', born: 2008, coat: 0, style: '差し',
    note: '皐月賞・東京優駿・菊花賞の三冠馬。有馬記念連覇と凱旋門賞2着2回の実績を持つ。',
    stats: { speed: 86, stamina: 92, kick: 93, start: 78, grit: 96 },
  },
  {
    surface: '芝',
    id: 'lord-kanaloa', name: 'ロードカナロア', nameEn: 'Lord Kanaloa', born: 2008, coat: 1, style: '先行',
    note: 'スプリンターズステークス連覇、香港スプリント3連覇を達成した世界最速のスプリンター。',
    stats: { speed: 96, stamina: 68, kick: 90, start: 94, grit: 86 },
  },
  {
    surface: '芝',
    id: 'contrail', name: 'コントレイル', nameEn: 'Contrail', born: 2017, coat: 2, style: '先行',
    note: '無敗で三冠を達成。菊花賞後のジャパンカップや引退レースの有馬記念でも頂点に立った。',
    stats: { speed: 92, stamina: 92, kick: 90, start: 82, grit: 90 },
  },
  {
    surface: '芝',
    id: 'equinox', name: 'イクイノックス', nameEn: 'Equinox', born: 2019, coat: 2, style: '先行',
    note: '天皇賞（秋）連覇、有馬記念、ドバイシーマクラシックを制した現代の名馬。',
    stats: { speed: 96, stamina: 94, kick: 94, start: 86, grit: 92 },
  },
  {
    surface: '芝',
    id: 'epiphaneia', name: 'エピファネイア', nameEn: 'Epiphaneia', born: 2010, coat: 1, style: '差し',
    note: '菊花賞とジャパンカップを制した長距離型。産駒にもGI馬を多数送り出す。',
    stats: { speed: 86, stamina: 94, kick: 88, start: 76, grit: 90 },
  },
  {
    surface: '芝',
    id: 'do-deuce', name: 'ドウデュース', nameEn: 'Do Deuce', born: 2019, coat: 1, style: '差し',
    note: '朝日杯フューチュリティステークス、東京優駿、有馬記念、天皇賞（秋）を制した名馬。',
    stats: { speed: 90, stamina: 90, kick: 95, start: 78, grit: 92 },
  },
  // ---- ダート適性の種牡馬 ----
  {
    surface: 'ダート',
    id: 'kurofune', name: 'クロフネ', nameEn: 'Kurofune', born: 1998, coat: 3, style: '先行',
    note: 'NHKマイルカップとジャパンカップダートを制したダートの名馬。種牡馬としても多くの砂の重賞馬を送り出した。',
    stats: { speed: 94, stamina: 86, kick: 86, start: 90, grit: 88 },
  },
  {
    surface: 'ダート',
    id: 'gold-allure', name: 'ゴールドアリュール', nameEn: 'Gold Allure', born: 1999, coat: 0, style: '先行',
    note: 'フェブラリーステークスとジャパンカップダートを制したダート王者。産駒からも数々のダートGI馬が誕生した。',
    stats: { speed: 90, stamina: 90, kick: 84, start: 88, grit: 92 },
  },
  {
    surface: 'ダート',
    id: 'sinister-minister', name: 'シニスターミニスター', nameEn: 'Sinister Minister', born: 2003, coat: 0, style: '逃げ',
    note: '米国のダート重賞を制し、日本では種牡馬としてダート路線に多くの重賞馬を輩出した快速種牡馬。',
    stats: { speed: 92, stamina: 82, kick: 78, start: 95, grit: 84 },
  },
  {
    surface: 'ダート',
    id: 'henny-hughes', name: 'ヘニーヒューズ', nameEn: 'Henny Hughes', born: 2003, coat: 0, style: '先行',
    note: '米国の快速スプリンター。種牡馬として日本でダートの短距離〜マイル路線を中心に活躍馬を送り出した。',
    stats: { speed: 95, stamina: 78, kick: 84, start: 93, grit: 85 },
  },
  {
    surface: 'ダート',
    id: 'vermilion', name: 'ヴァーミリアン', nameEn: 'Vermilion', born: 2002, coat: 1, style: '先行',
    note: 'JBCクラシック、東京大賞典、川崎記念などダートGIを多数制覇。息の長い活躍を見せたダートの名馬。',
    stats: { speed: 88, stamina: 93, kick: 86, start: 84, grit: 94 },
  },
  {
    surface: 'ダート',
    id: 'espoir-city', name: 'エスポワールシチー', nameEn: 'Espoir City', born: 2005, coat: 0, style: '先行',
    note: 'ジャパンカップダートとフェブラリーステークスを制した快速馬。2010年のドバイワールドカップでは3着に健闘した。',
    stats: { speed: 92, stamina: 88, kick: 80, start: 92, grit: 88 },
  },
  {
    surface: 'ダート',
    id: 'curlin', name: 'カーリン', nameEn: 'Curlin', born: 2004, coat: 0, style: '先行',
    note: '2007年・2008年の米国年度代表馬。2008年のドバイワールドカップを制し、世界のダート路線を代表する存在となった。',
    stats: { speed: 94, stamina: 92, kick: 88, start: 88, grit: 94 },
  },
  {
    surface: 'ダート',
    id: 'south-vigorous', name: 'サウスヴィグラス', nameEn: 'South Vigorous', born: 1996, coat: 1, style: '逃げ',
    note: 'ダート短距離路線で活躍した快速馬。種牡馬としても多くのダートスプリントホースを輩出した。',
    stats: { speed: 94, stamina: 76, kick: 82, start: 96, grit: 82 },
  },
];

export const BREEDING_DAMS = [
  {
    surface: '芝',
    id: 'gentildonna', name: 'ジェンティルドンナ', nameEn: 'Gentildonna', born: 2009, coat: 1, style: '先行',
    note: '牝馬三冠を達成し、ジャパンカップ連覇と有馬記念制覇も果たした歴史的名牝。',
    stats: { speed: 90, stamina: 94, kick: 93, start: 80, grit: 96 },
  },
  {
    surface: '芝',
    id: 'chrono-genesis', name: 'クロノジェネシス', nameEn: 'Chrono Genesis', born: 2016, coat: 1, style: '差し',
    note: '秋華賞を制し、有馬記念と宝塚記念連覇を達成。大舞台に強い末脚の持ち主。',
    stats: { speed: 90, stamina: 94, kick: 94, start: 78, grit: 92 },
  },
  {
    surface: '芝',
    id: 'lys-gracieux', name: 'リスグラシュー', nameEn: 'Lys Gracieux', born: 2014, coat: 1, style: '差し',
    note: '優駿牝馬を制し、宝塚記念・コックスプレート・有馬記念を制覇した万能型。',
    stats: { speed: 90, stamina: 92, kick: 92, start: 82, grit: 90 },
  },
  {
    surface: '芝',
    id: 'buena-vista', name: 'ブエナビスタ', nameEn: 'Buena Vista', born: 2006, coat: 2, style: '差し',
    note: '牝馬三冠を達成し、天皇賞（秋）やジャパンカップも制した名牝。',
    stats: { speed: 90, stamina: 88, kick: 94, start: 80, grit: 90 },
  },
  {
    surface: '芝',
    id: 'almond-eye', name: 'アーモンドアイ', nameEn: 'Almond Eye', born: 2015, coat: 1, style: '差し',
    note: '牝馬三冠とGI最多タイの9勝を達成。国内外で圧倒的な強さを見せた。',
    stats: { speed: 95, stamina: 88, kick: 96, start: 86, grit: 90 },
  },
  {
    surface: '芝',
    id: 'sodashi', name: 'ソダシ', nameEn: 'Sodashi', born: 2018, coat: 5, style: '逃げ',
    note: '白毛のアイドルホース。阪神ジュベナイルフィリーズと桜花賞を制した快速牝馬。',
    stats: { speed: 92, stamina: 82, kick: 86, start: 92, grit: 88 },
  },
  {
    surface: '芝',
    id: 'stars-on-earth', name: 'スターズオンアース', nameEn: 'Stars on Earth', born: 2019, coat: 1, style: '差し',
    note: '桜花賞と優駿牝馬を制した牝馬二冠馬。しぶとい末脚が武器。',
    stats: { speed: 88, stamina: 90, kick: 88, start: 80, grit: 90 },
  },
  {
    surface: '芝',
    id: 'harp-star', name: 'ハープスター', nameEn: 'Harp Star', born: 2011, coat: 2, style: '追込',
    note: '桜花賞馬。札幌2歳ステークスでは圧巻の末脚を見せ、凱旋門賞にも挑戦した。',
    stats: { speed: 88, stamina: 86, kick: 96, start: 78, grit: 84 },
  },
  // ---- ダート適性の繁殖牝馬 ----
  {
    surface: 'ダート',
    id: 'marche-lorraine', name: 'マルシュロレーヌ', nameEn: 'Marche Lorraine', born: 2016, coat: 1, style: '差し',
    note: '2021年のブリーダーズカップ・ディスタフを制し、日本の牝馬としてダートの世界制覇を果たした。',
    stats: { speed: 88, stamina: 92, kick: 90, start: 82, grit: 94 },
  },
  {
    surface: 'ダート',
    id: 'la-verita', name: 'ラヴェリータ', nameEn: 'La Verita', born: 2005, coat: 1, style: '先行',
    note: 'JBCレディスクラシックやエンプレス杯を制したダート牝馬。パワフルな先行力で砂の重賞を席巻した。',
    stats: { speed: 88, stamina: 88, kick: 84, start: 88, grit: 90 },
  },
  {
    surface: 'ダート',
    id: 'medea', name: 'メーデイア', nameEn: 'Medea', born: 2008, coat: 1, style: '先行',
    note: 'JBCレディスクラシックとTCK女王盃を制したダート牝馬。粘り強い走りで知られる。',
    stats: { speed: 86, stamina: 90, kick: 84, start: 84, grit: 92 },
  },
  {
    surface: 'ダート',
    id: 'gold-tiara', name: 'ゴールドティアラ', nameEn: 'Gold Tiara', born: 1996, coat: 0, style: '先行',
    note: 'JBCスプリントを制した快速牝馬。ダート短距離路線で存在感を示した。',
    stats: { speed: 92, stamina: 78, kick: 84, start: 92, grit: 84 },
  },
  {
    surface: 'ダート',
    id: 'zenyatta', name: 'ゼニヤッタ', nameEn: 'Zenyatta', born: 2004, coat: 1, style: '追込',
    note: '2010年のブリーダーズカップ・クラシックを制し、無敗の19連勝を達成した米国の伝説的牝馬。',
    stats: { speed: 92, stamina: 94, kick: 96, start: 78, grit: 96 },
  },
  {
    surface: 'ダート',
    id: 'rachel-alexandra', name: 'レイチェルアレクサンドラ', nameEn: 'Rachel Alexandra', born: 2006, coat: 1, style: '先行',
    note: '2009年の米国年度代表馬。プリークネスステークスなどで牡馬を破り、ダート牝馬の歴史に名を刻んだ。',
    stats: { speed: 94, stamina: 90, kick: 88, start: 90, grit: 94 },
  },
  {
    surface: 'ダート',
    id: 'royal-delta', name: 'ロイヤルデルタ', nameEn: 'Royal Delta', born: 2008, coat: 1, style: '先行',
    note: 'ブリーダーズカップ・レディスクラシックを2度制覇した米国の名牝。ダート中距離で圧倒的な強さを見せた。',
    stats: { speed: 90, stamina: 92, kick: 88, start: 86, grit: 92 },
  },
  {
    surface: 'ダート',
    id: 'beholder', name: 'ビホルダー', nameEn: 'Beholder', born: 2010, coat: 1, style: '先行',
    note: 'ブリーダーズカップ・ディスタフを3度制覇。2015年にはパシフィッククラシックで牡馬相手に勝利した名牝。',
    stats: { speed: 93, stamina: 90, kick: 90, start: 90, grit: 95 },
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
    gains: { speed: [11, 14], grit: [3, 5] },
  },
  {
    surface: '芝',
    id: 'canter', name: '長距離キャンター', en: 'LONG CANTER', icon: 'canter',
    main: 'stamina', sub: 'speed', energy: 13, condition: 1,
    desc: 'コースをじっくり乗り込み、スタミナの土台を作る。',
    tip: '2400mのG1を見据えるなら、スタミナは多めに。',
    gains: { stamina: [11, 14], speed: [3, 5] },
  },
  {
    surface: '芝',
    id: 'workout', name: '併せ馬', en: 'PAIR WORKOUT', icon: 'workout',
    main: 'kick', sub: 'grit', energy: 15, condition: 2,
    desc: '僚馬と並んで追い比べ。終盤の切れ味と闘争心を磨く。',
    tip: '切れ味を伸ばす主力メニュー。気合も入る。',
    gains: { kick: [11, 14], grit: [3, 5] },
  },
  {
    surface: '芝',
    id: 'gate', name: 'ゲート練習', en: 'GATE PRACTICE', icon: 'gate',
    main: 'start', sub: 'grit', energy: 10, condition: 1,
    desc: '発馬の反応を繰り返し確認。スタートの不安を消す。',
    tip: '消費体力が軽い。逃げ・先行なら優先したい。',
    gains: { start: [11, 14], grit: [3, 5] },
  },
  {
    surface: '芝',
    id: 'pool', name: 'プール調教', en: 'POOL SESSION', icon: 'pool',
    main: 'stamina', sub: null, energy: 5, condition: 4,
    desc: '水中ウォーキングで疲労を抜きながら脚を鍛える。',
    tip: '体力を大きく使わず、コンディションを整えたい時に。',
    gains: { stamina: [3, 5] },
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
  { id: 'hard', label: '追い切り', gain: 1.28, energy: 1.25, condition: -3, desc: '大きく伸ばすが疲労大' },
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
    id: 'seisou-juvenile', week: 8, no: '3R', age: 2, surface: '芝', name: '星霜ジュベナイルステークス', nameEn: 'SEISOU JUVENILE STAKES', grade: 'GI', gradeKey: 'g1',
    distance: 1600, postTime: '15:10', weather: '晴', going: '良', course: '芝・右', theme: 'golden',
    purse: 70000000, tagline: '2歳世代の頂点を決めるマイルGI。',
    description: '芝1600mの2歳GI。世代最強の座を懸け、スピードと切れ味がぶつかり合う。',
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
    id: 'sokyu-kinen', week: 12, no: '4R', age: 3, surface: '芝', name: '蒼穹記念', nameEn: 'SOKYU KINEN', grade: 'GII', gradeKey: 'g2',
    distance: 2400, postTime: '15:30', weather: '晴', going: '良', course: '芝・右', theme: 'golden',
    purse: 60000000, tagline: 'G1前哨戦。強豪たちとの真剣勝負。',
    description: '芝2400mのGII。ここを勝てば、蒼穹グランプリへ弾みがつく。',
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
    id: 'grand-prix', week: 16, no: '5R', age: 3, surface: '芝', name: '蒼穹グランプリ', nameEn: 'SOKYU GRAND PRIX', grade: 'GI', gradeKey: 'g1',
    distance: 2400, postTime: '16:50', weather: '晴', going: '良', course: '芝・右', theme: 'final',
    purse: 150000000, tagline: '頂点。世代最強を決める2400m。',
    description: '芝2400mのGI。これまでのすべてを懸けて、蒼穹の頂点へ挑む。',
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
    id: 'arc', week: 18, no: '6R', age: 3, surface: '芝', name: '凱旋門賞', nameEn: "PRIX DE L'ARC DE TRIOMPHE", grade: 'GI', gradeKey: 'arc',
    distance: 2400, postTime: '17:00', weather: '晴', going: '良', course: '芝・右', theme: 'paris',
    purse: 500000000, tagline: '欧州の頂点。世界最強を決める一戦。', invitationOnly: true, interactive: true,
    description: 'フランス・ロンシャン競馬場。蒼穹グランプリを制した者だけが挑める、世界最高峰の2400m。',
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

// Alternative races for weeks where the player can choose which race to enter.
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
    description: 'ダート2000mのGI。ここを制した者だけが、ドバイワールドカップへの招待を受ける。',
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
    id: 'dubai', week: 18, no: '6R', age: 3, surface: 'ダート', name: 'ドバイワールドカップ', nameEn: 'DUBAI WORLD CUP', grade: 'GI', gradeKey: 'dubai',
    distance: 2000, postTime: '20:40', weather: '晴', going: '良', course: 'ダート・左', theme: 'dubai',
    purse: 600000000, tagline: '砂漠の頂点。世界最強を決める一戦。', invitationOnly: true, interactive: true,
    description: 'UAE・メイダン競馬場。蒼穹ダートグランプリを制した者だけが挑める、世界最高峰のダート2000m。',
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

export const FEATURE_RACES = RACES.filter((race) => !race.optional);

export function getRaceById(id) {
  return RACES.find((r) => r.id === id) || null;
}

export function getRacesByWeek(week, surface) {
  return RACES.filter((r) => r.week === week && (!surface || r.surface === surface));
}

export function getRaceByWeek(week, surface) {
  const list = getRacesByWeek(week, surface);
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
