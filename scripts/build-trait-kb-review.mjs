// 성향 프로필 2판 원고(사주·자미·서양·베다·숙요·타로·교차 일치)의 검수표를 docs/context/trait-kb-review.md 의 표식 사이에 다시 쓴다.
// 원고를 고친 뒤 `node scripts/build-trait-kb-review.mjs` 로 돌린다. 근거 칸의 간지 사실은 저장소 표로 계산하고, 손으로 적지 않는다.
import fs from 'node:fs';
import { CHANG_SHENG_OFFSET } from '../lib/saju/myeongri-tables.js';
import { BRANCH_EL, BRANCH_KO, BRANCH_ORDER, EL_KO, RELATION_KO, STEM_EL, STEM_KO, STEM_YANG, mainHidden, relationOf, tenGod } from '../lib/saju/natal-core/tables.mjs';
import { DAY_PILLAR_CELLS } from '../worker/lib/trait-profile/kb/saju-day.js';
import * as S from '../worker/lib/trait-profile/kb/saju-structure.js';
import { DAY_STEM_TOPICS } from '../worker/lib/trait-profile/kb/saju-topics.js';
import * as CROSS from '../worker/lib/trait-profile/kb/cross-axes.js';
import { NAKSHATRA_CELLS, NAKSHATRA_KO, NAKSHATRA_TOPICS, PADA_LINES } from '../worker/lib/trait-profile/kb/vedic-stars.js';
import * as GRAHA from '../worker/lib/trait-profile/kb/vedic-structure.js';
import * as HD from '../worker/lib/trait-profile/kb/human-design.js';
import * as MOON from '../worker/lib/trait-profile/kb/sukuyo-mansions.js';
import { COURT_CELLS, LEAN_CELLS } from '../worker/lib/trait-profile/kb/tarot-lean.js';
import * as SIGNS from '../worker/lib/trait-profile/kb/western-signs.js';
import * as SKY from '../worker/lib/trait-profile/kb/western-structure.js';
import * as LIFE from '../worker/lib/trait-profile/kb/ziwei-life.js';
import * as PALACES from '../worker/lib/trait-profile/kb/ziwei-palaces.js';
import { MONTH_CELLS, MONTH_ORDER, SAJU_TRAIT_KB_V2 } from '../worker/lib/trait-profile/saju-profile.js';
import { HUMAN_DESIGN_TRAIT_KB_V2 } from '../worker/lib/trait-profile/human-design-profile.js';
import { AUTHORITY_NAME, TYPE_NAME } from '../lib/human-design/display-names.js';
import { SUKUYO_TRAIT_KB_V2, MANSION_CLASSES } from '../worker/lib/trait-profile/sukuyo-profile.js';
import { TAROT_ATTITUDES, TAROT_TRAIT_KB_V2 } from '../worker/lib/trait-profile/tarot-profile.js';
import { VEDIC_TRAIT_KB_V2 } from '../worker/lib/trait-profile/vedic-profile.js';
import { CROSS_TRAIT_KB_V2, factAgreementAxes } from '../worker/lib/trait-profile/cross-agreement.js';
import { parseAxes } from '../worker/lib/trait-profile/frame.js';
import { TAROT_CARDS } from '../lib/tarot/tarot-cards.mjs';
import { WESTERN_TRAIT_KB_V2 } from '../worker/lib/trait-profile/western-profile.js';
import { ZIWEI_TRAIT_KB_V2 } from '../worker/lib/trait-profile/ziwei-profile.js';
import natalReading from '../js/core/astro/natal-reading.js';

const FILE = new URL('../docs/context/trait-kb-review.md', import.meta.url);
const [OPEN, CLOSE] = ['<!-- trait-kb-v2:start -->', '<!-- trait-kb-v2:end -->'];
const SEASON = { 寅: '초봄', 卯: '한봄', 辰: '늦봄', 巳: '초여름', 午: '한여름', 未: '늦여름', 申: '초가을', 酉: '한가을', 戌: '늦가을', 亥: '초겨울', 子: '한겨울', 丑: '늦겨울' };
// 순서는 myeongri-tables CHANG_SHENG 과 같다(长生 … 养).
const TWELVE_KO = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
const twelve = (stem, branch) => TWELVE_KO[((CHANG_SHENG_OFFSET[stem] + (STEM_YANG[stem] ? 1 : -1) * BRANCH_ORDER.indexOf(branch)) % 12 + 12) % 12];
const row = (...cells) => `| ${cells.map((c) => String(c ?? '').replace(/\|/g, '/').replace(/\n/g, ' ') || '-').join(' | ')} |`;
const table = (head, rows) => [row(...head), `|${head.map(() => '---').join('|')}|`, ...rows, ''];
const TOPIC_KO = { love: '사랑', work: '일', money: '돈', people: '사람', mind: '마음', decision: '결정' };

const out = [OPEN, `<!-- 이 구간은 scripts/build-trait-kb-review.mjs 가 쓴다. 손으로 고치지 않는다. 판: ${SAJU_TRAIT_KB_V2}, ${ZIWEI_TRAIT_KB_V2}, ${WESTERN_TRAIT_KB_V2}, ${VEDIC_TRAIT_KB_V2}, ${SUKUYO_TRAIT_KB_V2}, ${TAROT_TRAIT_KB_V2}, ${CROSS_TRAIT_KB_V2}, ${HUMAN_DESIGN_TRAIT_KB_V2} -->`, ''];

out.push('### 2판 표 1. 일간 × 태어난 달 (120칸)', '', '공통 근거: 부록 A-1(일간의 상징·밝은 면·그림자), A-6(월지 계절). 이론 ②③. 칸마다 다른 근거는 "계산" 열에 있다.', '');
for (const [stem, cells] of Object.entries(MONTH_CELLS)) {
  out.push(`#### ${stem} ${STEM_KO[stem]}${EL_KO[STEM_EL[stem]]} 일간`, '', ...table(
    ['달', '쉬운 이름', '장면 → 오해 → 속마음', '계절이 바꾼 지점', '장점', '약점 → 도움', '근거(저장소 계산 · 부록)'],
    cells.map(([label, , scene, misread, need, root, strength, weakness, help], i) => {
      const month = MONTH_ORDER[i], god = tenGod(stem, mainHidden(month)), relation = relationOf(STEM_EL[stem], BRANCH_EL[month]);
      return row(`${month} ${BRANCH_KO[month]}월`, label, [scene, misread, need].filter(Boolean).join(' → '), root, strength, `${weakness} → ${help}`,
        `${SEASON[month]}. 월지 ${month}(${EL_KO[BRANCH_EL[month]]})는 일간에게 ${RELATION_KO[relation]}, 본기 ${god}. 부록 A-1 ${stem}, A-3 ${god}`);
    })));
}

out.push('### 2판 표 2. 일주 60칸 (가까운 사이에서 드러나는 모습)', '', '공통 근거: 부록 A-6(일지는 속마음·배우자 자리의 보조), 저장소의 일주 해설 `lib/saju/reading-depth.mjs` PILLAR_NOTES. 이론 ④⑤.', '', ...table(
  ['일주', '쉬운 이름', '장면 → 속마음', '장점', '약점 → 도움', '근거(저장소 계산 · 부록)'],
  Object.entries(DAY_PILLAR_CELLS).map(([id, [label, , scene, need, strength, weakness, help]]) => {
    const god = tenGod(id[0], mainHidden(id[1]));
    return row(`${id} ${STEM_KO[id[0]]}${BRANCH_KO[id[1]]}`, label, `${scene} → ${need}`, strength, `${weakness} → ${help}`, `일지 본기 ${god}, 십이운성 ${twelve(id[0], id[1])}. 부록 A-3 ${god}`);
  })));

const GROUPS = [
  ['GYEOKGUK_CELLS', '3. 격국 16칸', (id) => `승인 판정이 "확정"일 때만. ${{ 종재격: '부록 없음. 이론 ⑦', 종살격: '부록 없음. 이론 ⑦', 종아격: '부록 없음. 이론 ⑦', 종왕강격: '부록 없음. 이론 ⑦', 화기격: '부록 없음. 이론 ⑦', 건록격: '부록 A-3 비견. 이론 ⑥', 월겁격: '부록 A-3 겁재. 이론 ⑥', 양인격: '부록 A-3 겁재. 이론 ⑥' }[id] || `부록 A-3 ${id.replace('격', '')}. 이론 ⑥`}`],
  ['TEN_GOD_CELLS', '4. 두드러진 십성 10칸', (id) => `천간·지지 본기에 ${id}이(가) 둘 이상. 부록 A-3 ${id}. 이론 ⑤`],
  ['MISSING_FAMILY_CELLS', '5. 없는 십성 무리 5칸', (id) => `천간·지지·지장간 어디에도 ${id} 없음. 부록 A-2 ${id} "완전 부재". 이론 ⑧`],
  ['HIDDEN_FAMILY_CELLS', '6. 숨은 십성 무리 5칸', (id) => `지장간에만 ${id} 있음. 부록 A-2 ${id} "잠재". 이론 ⑧`],
  ['PATTERN_CELLS', '7. 십성 조합 11칸', (id) => `\`lib/saju/ten-god-patterns.mjs\` 등급이 "성립". ${id === '관살혼잡' ? '부록 없음' : `부록 A-4 ${id}`}. 이론 ⑤`],
  ['STRENGTH_CELLS', '8. 강약의 원인 5칸', (id) => `승인 판정 ${id.startsWith('strong') ? '신강' : '신약'}, 가장 크게 작용한 무리 ${{ 'strong-self': '비겁', 'strong-support': '인성', 'weak-officer': '관살', 'weak-output': '식상', 'weak-wealth': '재성' }[id]}. 부록 A-6. 이론 ⑤`],
  ['ELEMENT_CELLS', '9. 오행 10칸', (id) => `겉 여덟 글자에서 ${EL_KO[id.split('-')[0]]} ${id.endsWith('high') ? '29% 이상(`saju-derived-signals.js`)' : '0개'}. 부록 A-5. 이론 ⑧`],
  ['RELATION_CELLS', '10. 일주의 합충 4칸', (id) => `${{ 'day-branch-clash': '일지가 월지·시지와 충', 'day-branch-union': '일지가 월지·시지와 육합', 'day-stem-union': '일간이 옆 천간과 합', 'day-branch-punish': '일지가 월지·시지와 자형' }[id]}. 부록 없음. 이론 ⑧`],
  ['CLIMATE_CELLS', '11. 계절과 온도가 엇갈리는 2칸', (id) => `${id === 'summer-cool' ? '여름 월령이지만 한난 판정이 뜨겁지 않음' : '겨울 월령이지만 한난 판정이 차갑지 않음'}. 부록 A-6(월지 계절)의 반대 경우. 이론 ③`],
];
for (const [name, title, basis] of GROUPS) {
  out.push(`### 2판 표 ${title}`, '', ...table(['칸', '쉬운 이름', '장면 → 오해 → 속마음', '장점', '약점 → 도움', '성립 조건과 근거'],
    Object.entries(S[name]).map(([id, [label, , , , , scene, misread, need, strength, weakness, help]]) => row(id, label, [scene, misread, need].filter(Boolean).join(' → '), strength, `${weakness} → ${help}`, basis(id)))));
}
out.push('### 2판 표 12. 일간의 주제 문장 60칸', '', '장이 여럿인 상품에서 그 주제에 맞는 사실이 없을 때 쓴다. 근거는 모두 부록 A-1의 같은 일간 행이고, 주제로 옮긴 문장은 새로 썼다. 이론 ②.', '', ...table(['일간', '주제', '문장', '도움'],
  Object.entries(DAY_STEM_TOPICS).flatMap(([stem, rows]) => Object.entries(rows).map(([topic, [line, help]]) => row(`${stem} ${STEM_KO[stem]}`, TOPIC_KO[topic], line, help)))));

// 자미·서양. 자미 표는 별과 궁의 성립 조건을 저장소 명반이 정하고, 서양 표는 natal-reading.js 가 정한다. 성격 풀이의 출처는 앞 설명표 ⑨~⑬.
const HEAD = ['칸', '쉬운 이름', '장면 → 오해 → 속마음', '바탕', '장점', '약점 → 도움', '성립 조건과 근거'];
const cellRow = (id, label, parts, rootText, strength, weakness, help, basis) => row(id, label, parts.filter(Boolean).join(' → '), rootText, strength, `${weakness} → ${help}`, basis);
const lifeRows = (cells, basis) => Object.entries(cells).map(([id, [label, , scene, misread, need, rootText, strength, weakness, help]]) => cellRow(id, label, [scene, misread, need], Array.isArray(rootText) ? `묘·왕·득·리: ${rootText[0]} / 평·불·함: ${rootText[1]}` : rootText, strength, weakness, help, basis(id)));
const palaceRows = (cells, basis) => Object.entries(cells).map(([id, [label, , , , , scene, misread, need, strength, weakness, help]]) => cellRow(id, label, [scene, misread, need], '', strength, weakness, help, basis(id)));
const section = (title, note, rows, head = HEAD) => out.push(`### 2판 표 ${title}`, '', note, '', ...table(head, rows));
section('13. 자미 명궁 주성 14칸', '대표 성향. 근거는 부록 B-1의 같은 별 행이고 이론 ⑨다.', lifeRows(LIFE.LIFE_STAR_CELLS, (id) => `명궁에 ${id} 하나. 부록 B-1 ${id}`));
section('14. 자미 명궁 쌍성 24칸', '두 별이 함께 앉은 조합을 하나의 성격으로 썼다. 부록 B에는 조합 설명이 없다. 이론 ⑩.', lifeRows(LIFE.LIFE_PAIR_CELLS, (id) => `명궁에 ${id.replace('+', '·')} 동궁. 부록 B-1 두 별 행을 합쳐 새로 씀. 조합 풀이는 원문 미확인`));
section('15. 자미 명궁이 빈 12칸', '맞은편 천이궁의 두 별을 빌려 본다. 부록 B-1 "무주성 명궁". 이론 ⑩.', lifeRows(LIFE.LIFE_EMPTY_CELLS, (id) => `명궁에 주성 없음, 천이궁에 ${id.replace('+', '·')}. 빌려 보는 규칙은 부록 B-1, 조합 풀이는 원문 미확인`));
const CHANGE = '이론 ⑪';
for (const [cells, title, basis] of [
  [PALACES.SIHUA_JI_CELLS, '16. 생년 화기가 앉은 궁 12칸', (id) => `생년 화기가 ${id}에 있음. 명궁은 부록 B-2 "화기(명궁)", 나머지 궁은 부록 없음. ${CHANGE}`],
  [PALACES.SIHUA_LU_CELLS, '17. 생년 화록이 앉은 궁 12칸', (id) => `생년 화록이 ${id}에 있음. 부록 B-2 "화록"과 B-3 궁의 뜻. ${CHANGE}`],
  [PALACES.SIHUA_LIFE_CELLS, '18. 명궁의 화권·화과 2칸', (id) => `생년 ${id}이(가) 명궁에 있음. 부록 B-2 "${id}". ${CHANGE}`],
  [PALACES.PATTERN_CELLS, '19. 자미 격국 7칸', (id) => `명궁 삼방사정(명궁·재백궁·관록궁·천이궁)만으로 판정. 조건은 \`ziwei-profile.js\` patternOf. ${id}의 성격 풀이는 부록 없음. 이론 ⑫`],
  [PALACES.AUX_CELLS, '20. 명궁 보좌성·살성 10칸', (id) => `명궁에 동궁할 때 앞 순서 하나만. ${['천마', '함요'].includes(id) ? '부록 없음' : '부록 B-2'}. 이론 ⑫`],
  [PALACES.BODY_CELLS, '21. 신궁 6칸', (id) => `신궁이 ${id}에 있음. 부록 B-3 "신궁". 이론 ⑫`],
  [PALACES.INNER_CELLS, '22. 복덕궁(속마음) 15칸', (id) => `복덕궁에서 힘이 센 주성이 ${id}. 부록 B-3 "복덕궁"과 B-1. 이론 ⑨`],
  [PALACES.OUTER_CELLS, '23. 천이궁(겉모습) 15칸', (id) => `천이궁에서 힘이 센 주성이 ${id}. 명궁이 비면 쓰지 않음. 부록 B-3 "천이궁"과 B-1. 이론 ⑨`],
  [PALACES.YEAR_CELLS, '24. 생시 미상일 때 쓰는 생년 사화 10칸', (id) => `생년 화록이 ${id}인 해. 같은 해 천간이면 같은 문장을 받는다. ${CHANGE}`],
]) section(title, '공통 근거: 부록 B.', palaceRows(cells, basis));
section('25. 자미 주제 문장 60칸', '장이 여럿인 상품에서 그 주제에 맞는 사실이 없을 때 쓴다. 사랑은 부부궁, 돈은 재백궁, 일은 관록궁, 결정은 명궁의 힘이 센 주성으로 고른다. 근거는 부록 B-1과 B-3.',
  Object.entries(PALACES.PALACE_TOPICS).flatMap(([topic, cells]) => Object.entries(cells).map(([star, [line, help]]) => row(star, TOPIC_KO[topic], line, help))), ['주성', '주제', '문장', '도움']);
const { SIGN, KO } = natalReading._shared;
const signRows = (cells, basis) => cells.map(([label, , scene, need, strength, weakness, help], i) => cellRow(SIGN[i], label, [scene, need], '', strength, weakness, help, basis(SIGN[i])));
section('26. 태양 별자리 12칸', '서양 점성의 대표 성향. 상승을 알면 오해 칸 대신 표 27의 첫인상을 쓴다. 부록 D-1, D-2 "태양". 이론 ⑬.',
  SIGNS.SUN_CELLS.map(([label, , scene, misread, need, rootText, strength, weakness, help], i) => cellRow(SIGN[i], label, [scene, misread, need], rootText, strength, weakness, help, `태양 ${SIGN[i]}. 부록 D-1 ${SIGN[i]}. 바탕 문장은 북반구의 그 무렵 계절과 해에 빗댐`)));
section('27. 상승 별자리 12칸', '생시와 출생지를 모두 알 때만. 부록 D-1, D-2 "상승궁". 이론 ⑬.', SIGNS.ASC_CELLS.map(([label, , first, scene, need, strength, weakness, help], i) => cellRow(SIGN[i], label, [first, scene, need], '', strength, weakness, help, `상승 ${SIGN[i]}. 부록 D-1 ${SIGN[i]}`)));
for (const [cells, title, name] of [[SIGNS.MOON_CELLS, '28', 'Moon'], [SIGNS.MERCURY_CELLS, '29', 'Mercury'], [SIGNS.VENUS_CELLS, '30', 'Venus'], [SIGNS.MARS_CELLS, '31', 'Mars']]) {
  section(`${title}. ${KO[name]} 별자리 12칸`, `생시를 모르고 그날 별자리를 옮기면 쓰지 않는다. 부록 D-1, D-2 "${KO[name]}". 이론 ⑬.`, signRows(cells, (sign) => `${KO[name]} ${sign}. 부록 D-1 ${sign}`));
}
const skyRows = (entries, basis) => entries.map(([id, [label, , , scene, need, strength, weakness, help]]) => cellRow(id, label, [scene, need], '', strength, weakness, help, basis(id)));
section('32. 상승 주인 별의 하우스 12칸', '전통 주인 별(전갈 화성, 물병 토성, 물고기 목성)로 본다. 현대 행성은 근거 줄에 보조로만 적는다. 부록 D에는 하우스 설명이 없다. 이론 ⑭.', skyRows(SKY.RULER_HOUSE_CELLS.map((cell, i) => [`${i + 1}하우스`, cell]), (id) => `상승 주인 별이 ${id}. 부록 없음. 원문 미확인`));
const APPENDIX_ASPECTS = ['Sun-Saturn', 'Moon-Saturn', 'Moon-Pluto', 'Venus-Uranus', 'Venus-Pluto', 'Mars-Pluto', 'Mercury-Neptune', 'Sun-Uranus', 'Sun-Neptune'];
section('33. 긴장각 26칸', '합·사각·대립 가운데 오차가 가장 작은 것 하나와 달의 각 하나. 허용 오차는 저장소 정책값(태양·달 8도, 나머지 6도)이다. 이론 ⑭.', skyRows(Object.entries(SKY.ASPECT_CELLS), (id) => `${id.split('-').map((name) => KO[name]).join('·')}. ${APPENDIX_ASPECTS.includes(id) ? '부록 D-4' : '부록 없음. 원문 미확인'}`));
section('34. 원소 8칸', '치우침 40%는 문헌 수치가 아니라 저장소 정책값이다. 부록 D-3. 이론 ⑭.', skyRows(Object.entries(SKY.ELEMENT_CELLS), (id) => `${natalReading._shared.EL_KO[id.split('-')[0]]} 원소 ${id.endsWith('high') ? '40% 이상' : '없음(태양부터 화성까지)'}. 부록 D-3`));
section('35. 태양의 주제 문장 36칸', '일·돈·결정 장에 맞는 사실이 없을 때 쓴다. 부록 D-1의 같은 별자리를 주제로 옮겨 새로 썼다.', Object.entries(SIGNS.SUN_TOPICS).flatMap(([topic, rows]) => rows.map(([line, help], i) => row(SIGN[i], TOPIC_KO[topic], line, help))), ['별자리', '주제', '문장', '도움']);
// 베다·숙요·타로·교차 일치(2-1c)
const topicRows = (topics, names) => Object.entries(topics).flatMap(([topic, rows]) => rows.map(([line, help], i) => row(names[i], TOPIC_KO[topic], line, help)));
const TOPIC_HEAD = ['칸', '주제', '문장', '도움'];
const starRows = (cells, names, basis) => cells.map(([label, , scene, misread, need, rootText, strength, weakness, help], i) => cellRow(names[i], label, [scene, misread, need], rootText, strength, weakness, help, basis(names[i], i)));
const listRows = (cells, names, basis) => palaceRows(Object.fromEntries(Object.values(cells).map((cell, i) => [names[i], cell])), basis);
section('36. 베다: 달이 머문 낙샤트라 27칸', '베다의 대표 성향. 생시를 모르면 그날 달이 낙샤트라를 넘지 않을 때만 쓴다. 숙요 27숙과 이름이 비슷하지만 문장을 나누어 썼다. 부록 E. 이론 ⑮.', starRows(NAKSHATRA_CELLS, NAKSHATRA_KO, (name) => `달 ${name}(항성 황도, 라히리)`));
out.push('### 2판 표 37. 베다: 파다의 바탕 문장 12칸', '', '나밤샤 별자리(양자리부터)로 고른다. 생시를 알 때만 표 36의 바탕 문장 뒤에 한 줄 붙는다. 이론 ⑮.', '', ...table(['나밤샤', '문장'], PADA_LINES.map((line, i) => row(SIGN[i], line))));
section('38. 베다: 낙샤트라 주제 문장 81칸', '사랑·일·돈 장에 맞는 사실이 없을 때 쓴다. 표 36의 같은 낙샤트라를 주제로 옮겨 새로 썼다.', topicRows(NAKSHATRA_TOPICS, NAKSHATRA_KO), TOPIC_HEAD);
section('39. 베다: 라그나 12칸', '생시를 알 때만. 부록 E. 이론 ⑯.', listRows(GRAHA.LAGNA_CELLS, SIGN, (id) => `라그나 ${id}(항성 기준)`));
section('40. 베다: 라그나 주인 별의 하우스 12칸', '생시를 알 때만. 온별자리 하우스. 부록에 하우스별 성격 설명이 없다. 이론 ⑯.', listRows(GRAHA.LAGNA_LORD_CELLS, SIGN.map((_, i) => `${i + 1}하우스`), (id) => `라그나 주인 별이 ${id}에 있음`));
section('41. 베다: 달 라시 12칸', '혼자 있을 때의 마음. 생시를 모르고 그날 달이 라시를 옮기면 쓰지 않는다. 이론 ⑯.', listRows(GRAHA.MOON_SIGN_CELLS, SIGN, (id) => `달 ${id}(항성 기준)`));
section('42. 베다: 아트마카라카 7칸', '일곱 카라카 방식(라후를 넣지 않음). 생시를 모르면 하루 안에 순서가 바뀌지 않을 때만. 이론 ⑰.', palaceRows(GRAHA.ATMAKARAKA_CELLS, (id) => `${KO[id]}이 라시 안의 도수가 가장 큼`));
section('43. 베다: 요가 11칸', '온전히 성립한 요가만 둘까지. 조건은 `worker/lib/vedic-yogas.js`가 판정한다. 이론 ⑱.', palaceRows(GRAHA.YOGA_CELLS, (id) => `${id} 성립`));
section('44. 베다: 태양 라시 12칸', '생시를 몰라 달을 쓸 수 없을 때를 위한 자리. 이론 ⑯.', listRows(GRAHA.SUN_SIGN_CELLS, SIGN, (id) => `태양 ${id}(항성 기준)`));
const HAN = [...'角亢氐房心尾箕斗女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫'], CLASS_OF = (han) => Object.keys(MANSION_CLASSES).find((key) => MANSION_CLASSES[key].includes(han));
section('45. 숙요: 본명숙 27칸', '숙요의 대표 성향. 숙은 음력 월숙표로 정한다(달의 황경으로 정하는 지금 상품의 숙과 다를 수 있다). 부록 F. 이론 ⑲.', starRows(MOON.MANSION_CELLS, HAN, (han) => `본명숙 ${han}宿, ${CLASS_OF(han)}숙`));
section('46. 숙요: 본명숙 주제 문장 81칸', '사랑·일·돈 장에 맞는 사실이 없을 때 쓴다. 표 45의 같은 숙을 주제로 옮겨 새로 썼다.', topicRows(MOON.MANSION_TOPICS, HAN), TOPIC_HEAD);
section('47. 숙요: 일곱 분류 7칸', '본명숙에서 정해진다. 이론 ⑳.', palaceRows(MOON.CLASS_CELLS, (id) => `${id}숙: ${[...MANSION_CLASSES[id]].join(' ')}`));
section('48. 숙요: 태어난 날의 칠요 7칸', '가까운 사이에서 나오는 얼굴. 이론 ⑳.', listRows(MOON.LUMINARY_CELLS, ['일요', '월요', '화요', '수요', '목요', '금요', '토요'], (id) => `태어난 날이 ${id}`));
section('49. 타로: 카드 78장의 지금 태도 156칸', '타고난 성격이 아니라 지금 취하고 있는 태도다. \'나\' 자리 카드 한 장에만 쓴다. 이론 ㉑.', TAROT_CARDS.flatMap((card) => ['upright', 'reversed'].map((side) => { const [label, , scene, misread, need, strength, weakness, help] = TAROT_ATTITUDES[card.code][side]; return cellRow(`${card.nameKo} ${side === 'upright' ? '정' : '역'}`, label, [scene, misread, need], '', strength, weakness, help, `${card.code}, ${(card.keywords || []).slice(0, 3).join('·')}`); })));
section('50. 타로: 치우침 7칸과 코트 카드 4칸', '치우침은 78장에서 우연히 그만큼 모일 확률이 16% 이하일 때만 말한다(저장소 정책값). 역방향은 상품이 카드를 뒤집는 비율과 견준다. 이론 ㉒.', [...palaceRows(LEAN_CELLS, (id) => `치우침 ${id}`), ...palaceRows(COURT_CELLS, (id) => `코트 ${['페이지', '나이트', '퀸', '킹'][id - 11]}`)]);
const AXIS_ORDER = Object.keys(CROSS.AGREEMENT_AXES), all = (system, entries) => entries.map(([id, key, axes]) => [id, factAgreementAxes(system, { key, axes: parseAxes(axes), weight: 100 })]);
const mapped = { 자미: all('ziwei', Object.entries(LIFE.LIFE_STAR_CELLS).map(([id, c]) => [id, `life:${id}`, c[1]])), 서양: all('western', SIGNS.SUN_CELLS.map((c, i) => [SIGN[i], `sun:${SIGN[i]}`, c[1]])), 베다: all('vedic', NAKSHATRA_CELLS.map((c, i) => [NAKSHATRA_KO[i], `nakshatra:${i}`, c[1]])), 숙요: all('sukuyo', MOON.MANSION_CELLS.map((c, i) => [HAN[i], `mansion:${HAN[i]}`, c[1]])) };
const on = (system, axis) => mapped[system].filter(([, row]) => row[axis]).map(([id, row]) => `${id}${row[axis] < 0.7 ? '(확장)' : ''}`).join(', ');
out.push('### 2판 표 51. 교차 일치: 일곱 축과 함께 가리키는 말', '', '부록 G의 축이다. "(확장)"은 부록에 없거나 우리 원고의 장면이 축과 달라 낮춰 센 칸이고, 확장끼리만 만난 것은 일치로 치지 않는다. 사주는 일간·십성·격국, 타로는 정방향 카드로 매긴다(코드: `cross-agreement.js`). 숙요와 베다는 한 근거로 센다. 이론 ㉓.', '', ...table(['축', '함께 가리키는 한 줄', '자미', '서양', '베다', '숙요'], AXIS_ORDER.map((axis) => row(CROSS.AGREEMENT_AXES[axis][0], CROSS.AGREEMENT_AXES[axis][2], ...['자미', '서양', '베다', '숙요'].map((system) => on(system, axis))))));
const AXIS_KO = { v: '말', p: '속도', s: '사람', r: '기준', b: '씀씀이', n: '새것과 익숙함' };
out.push('### 2판 표 52. 교차 일치: 두 얼굴을 잇는 말 12칸', '', '두 체계가 같은 자리에서 반대를 가리킬 때 앞에 말한 쪽부터 한 문장으로 잇는다. 이번에 새로 썼다.', '', ...table(['방향', '앞에 말한 쪽', '문장'], Object.entries(CROSS.TWO_FACES).flatMap(([axis, rows]) => Object.entries(rows).map(([side, line]) => row(AXIS_KO[axis], side, line)))));
// 휴먼 디자인(2-4b)
const hdRows = (cells, name, basis) => Object.entries(cells).map(([id, [label, , scene, misread, need, strength, weakness, help]]) => cellRow(name(id), label, [scene, misread, need], HD.TYPE_ROOTS[id.split('/')[0]] && id.includes('/AUTHORITY') ? HD.TYPE_ROOTS[id.split('/')[0]] : '', strength, weakness, help, basis(id)));
const hdPair = (id) => { const [type, authority] = id.split('/'); return `${TYPE_NAME[type].ko} · ${AUTHORITY_NAME[authority].ko}`; };
section('53. 휴먼 디자인: 타입과 내적 권위 13칸', '휴먼 디자인의 대표 성향. 계산에서 나올 수 있는 짝은 이 13가지다. 이론 ㉔. 원문 미확인.', hdRows(HD.TYPE_AUTHORITY_CELLS, hdPair, (id) => `타입 ${TYPE_NAME[id.split('/')[0]].ko}, ${AUTHORITY_NAME[id.split('/')[1]].ko}`));
section('54. 휴먼 디자인: 프로파일 12칸', '여럿이 함께 있을 때의 모습. 이론 ㉕. 원문 미확인.', hdRows(HD.PROFILE_CELLS, (id) => id, (id) => `의식 라인 ${id[0]}, 무의식 라인 ${id[2]}`));
section('55. 휴먼 디자인: 마음이 눌릴 때 5칸', '타입의 시그니처와 낫셀프 테마를 생활 장면으로 옮겼다. 이론 ㉔. 원문 미확인.', hdRows(HD.PRESS_CELLS, (id) => TYPE_NAME[id].ko, (id) => `타입 ${TYPE_NAME[id].ko}의 시그니처·낫셀프`));
section('56. 휴먼 디자인: 주제 문장 29칸', '주제가 맞는 사실이 없을 때 대표 성향에서 쓴다. 일·사람은 타입, 결정은 내적 권위, 사랑은 무의식 라인, 마음은 의식 라인에서 온다. 이론 ㉔㉕. 원문 미확인.', [[HD.TYPE_WORK, '일', (id) => TYPE_NAME[id].ko], [HD.TYPE_PEOPLE, '사람', (id) => TYPE_NAME[id].ko], [HD.AUTHORITY_DECISION, '결정', (id) => AUTHORITY_NAME[id].ko], [HD.DESIGN_LINE_LOVE, '사랑', (id) => `무의식 라인 ${id}`], [HD.PERSONALITY_LINE_MIND, '마음', (id) => `의식 라인 ${id}`]].flatMap(([cells, topic, name]) => Object.entries(cells).map(([id, [line, help]]) => row(name(id), topic, line, help))), TOPIC_HEAD);
out.push(CLOSE);

const before = fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
const [a, b] = [before.indexOf(OPEN), before.indexOf(CLOSE)];
if (a < 0 || b < a) throw new Error('TRAIT_KB_REVIEW_MARKERS_MISSING');
fs.writeFileSync(FILE, before.slice(0, a) + out.join('\n') + before.slice(b + CLOSE.length));
console.log(`trait-kb-review: ${out.filter((line) => line.startsWith('| ')).length} rows`);
