// Inspection only, after source literals and personal data have been masked.
// This dictionary never supplies display text. No case folding, transliteration,
// substring matching or generic script-wide exception is safe here.
const terms = new Set([
  'AI', 'MBTI', 'PDF',
  // fortune-glossary.js, saju-section and the 60 valid stem/branch pairs.
  ...('四柱 八字 四柱八字 陰陽 五行 陰陽五行 木火土金水 天干 地支 干支 地藏干 支藏干 十干 十二支 ' +
      '年柱 月柱 日柱 時柱 年干 月干 日干 時干 年支 月支 日支 時支 日主 日元 太歲 歲運 大運 月運 日運 流年 ' +
      '比肩 劫財 食神 傷官 偏財 正財 偏官 正官 偏印 正印 十神 十星 比劫 食傷 財星 官星 印星 七殺 ' +
      '用神 喜神 忌神 仇神 格局 身強 身弱 調候 透干 通根 空亡 神殺 十二運星 十二神殺 羊刃 桃花煞 驛馬煞 華蓋煞 天乙貴人 ' +
      '相生 相剋 六合 三合 半合 方合 六沖 合沖刑破害 沖刑破害 子午沖 丑未沖 寅申沖 卯酉沖 辰戌沖 巳亥沖 ' +
      '甲木 乙木 丙火 丁火 戊土 己土 庚金 辛金 壬水 癸水').split(' '),
  // Ziwei and the sukuyo relation wheel in nakshatra-compat.js.
  ...('紫微斗數 紫微斗数 命盤 命宮 身宮 兄弟宮 夫妻宮 子女宮 財帛宮 疾厄宮 遷移宮 交友宮 奴僕宮 官祿宮 田宅宮 福德宮 父母宮 ' +
      '三方四正 四化 化祿 化權 化科 化忌 大限 小限 五行局 空宮 對宮 紫微 天機 武曲 天同 廉貞 天府 太陰 貪狼 巨門 天相 天梁 破軍 ' +
      '文昌 文曲 左輔 右弼 天魁 天鉞 祿存 擎羊 陀羅 鈴星 地劫 地空 ' +
      '宿曜 宿曜占 宿曜經 本命宿 二十七宿 二十八宿 業胎 榮親 栄親 友衰 安壞 安壊 成危 危成').split(' '),
  'Zi Wei Dou Shu', 'Sukuyo',
  // lib/tarot/tarot-cards.mjs. Common single-word titles need a paired label.
  'Major Arcana', 'Minor Arcana', 'The Fool', 'The Magician', 'The High Priestess',
  'The Empress', 'The Emperor', 'The Hierophant', 'The Lovers', 'The Chariot',
  'The Hermit', 'Wheel of Fortune', 'The Hanged Man', 'The Devil', 'The Tower',
  'The Star', 'The Moon', 'The Sun', 'The World',
  // astrology-ai-prompt.js, vedic-ai-prompt.js and vedic-prashna-prompt.js.
  'ASC', 'MC', 'DSC', 'IC', 'Ascendant', 'Midheaven', 'North Node', 'South Node',
  'Natal Chart', 'Solar Return', 'Lunar Return', 'Part of Fortune', 'Whole Sign',
  'Vedic Astrology', 'Jyotish', 'Lagna', 'Nakshatra', 'Vimshottari Dasha',
  'Mahadasha', 'Antardasha', 'Navamsa', 'Dashamsha', 'Ayanamsa',
  // lib/human-design/labels.js
  'Human Design', 'BodyGraph', 'Bodygraph', 'Manifesting Generator', 'Manifestor',
  'Wait for the Invitation', 'Wait a Lunar Cycle', 'Solar Plexus', 'Sacral Authority',
  'Emotional Authority', 'Splenic Authority', 'Self-Projected Authority', 'Lunar Authority',
  'Single Definition', 'Split Definition', 'Triple Split Definition', 'Quadruple Split Definition',
  'Right Angle Cross', 'Left Angle Cross', 'Juxtaposition Cross', 'Incarnation Cross',
]);
for (let i = 0; i < 60; i++) terms.add('甲乙丙丁戊己庚辛壬癸'[i % 10] + '子丑寅卯辰巳午未申酉戌亥'[i % 12]);
for (const star of '角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫') terms.add(star + '宿');
for (const rank of 'Ace Two Three Four Five Six Seven Eight Nine Ten Page Knight Queen King'.split(' ')) {
  for (const suit of ['Wands', 'Cups', 'Swords', 'Pentacles']) terms.add(rank + ' of ' + suit);
}
for (const center of ['Head', 'Ajna', 'Throat', 'G', 'Heart', 'Solar Plexus', 'Sacral', 'Spleen', 'Root']) {
  terms.add(center + ' Center');
}

for (const mansion of [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
  'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha',
  'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
]) terms.add(mansion + ' Nakshatra');

// A proper name, an ordinary noun or a single character is not enough.
// Only accept these as an exact Korean gloss, e.g. 달(Moon), never 이름(Moon).
const paired = new Map([
  ['힘', 'Strength'], ['정의', 'Justice'], ['죽음', 'Death'], ['절제', 'Temperance'], ['심판', 'Judgement'],
  ['태양', 'Sun'], ['달', 'Moon'], ['수성', 'Mercury'], ['금성', 'Venus'], ['화성', 'Mars'],
  ['목성', 'Jupiter'], ['토성', 'Saturn'], ['천왕성', 'Uranus'], ['해왕성', 'Neptune'], ['명왕성', 'Pluto'],
  ['라후', 'Rahu'], ['케투', 'Ketu'], ['다샤', 'Dasha'], ['라시', 'Rashi'], ['바바', 'Bhava'],
  ['양자리', 'Aries'], ['황소자리', 'Taurus'], ['쌍둥이자리', 'Gemini'], ['게자리', 'Cancer'],
  ['사자자리', 'Leo'], ['처녀자리', 'Virgo'], ['천칭자리', 'Libra'], ['전갈자리', 'Scorpio'],
  ['사수자리', 'Sagittarius'], ['염소자리', 'Capricorn'], ['물병자리', 'Aquarius'], ['물고기자리', 'Pisces'],
  ['제너레이터', 'Generator'], ['제너레이터형', 'Generator'], ['프로젝터', 'Projector'], ['리플렉터', 'Reflector'],
  ['목', '木'], ['화', '火'], ['토', '土'], ['금', '金'], ['수', '水'], ['명', '命'],
  ['합', '合'], ['충', '沖'], ['형', '刑'], ['파', '破'], ['해', '害'], ['양', '陽'], ['음', '陰'],
]);

// Only static dictionary data enters these patterns. A normal JS word boundary
// would accept AI in 김AI, AI님 or AI테스트. Permit only closed grammatical endings.
const start = String.raw`(^|[\s([「『〈《“‘·、,])`;
const end = String.raw`(?=(?:으로는|에서는|으로|에서|에게|에는|에도|보다|처럼|까지|부터|입니다|이다|은|는|이|가|을|를|의|에|도|와|과|로|만)?(?:$|[\s()\]」』〉》”’·、,!?…]|[.:](?=\s|$)))`;
const known = new RegExp(start + '(' + [...terms].sort((a, b) => b.length - a.length).join('|') +
  '|[EI][NS][FT][JP])' + end, 'gu');
const gloss = new RegExp(start + '([가-힣]{1,8})[(]([A-Za-z一-龥]+)[)]' + end, 'gu');
const identity = /(?:아이디|계정|사용자명|닉네임|별명|성함|이름|본명|실명|연락처|메일|주소|아이디값|\b(?:ID|id|handle|username)\b)|(?:님|씨|이라는 사람|라는 사람)(?:께|은|는|이|가|의|과|와)?(?=[\s,.!?]|$)/u;

export function withoutDomainTerms(line) {
  if (identity.test(line)) return line;
  return line.replace(gloss, (match, left, ko, foreign) =>
    paired.get(ko) === foreign ? left + ko + '( )' : match
  ).replace(known, '$1 ');
}
