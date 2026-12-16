// 성향 프로필 2판 사주 원고의 검수표를 docs/context/trait-kb-review.md 의 표식 사이에 다시 쓴다.
// 원고를 고친 뒤 `node scripts/build-trait-kb-review.mjs` 로 돌린다. 근거 칸의 간지 사실은 저장소 표로 계산하고, 손으로 적지 않는다.
import fs from 'node:fs';
import { CHANG_SHENG_OFFSET } from '../lib/saju/myeongri-tables.js';
import { BRANCH_EL, BRANCH_KO, BRANCH_ORDER, EL_KO, RELATION_KO, STEM_EL, STEM_KO, STEM_YANG, mainHidden, relationOf, tenGod } from '../lib/saju/natal-core/tables.mjs';
import { DAY_PILLAR_CELLS } from '../worker/lib/trait-profile/kb/saju-day.js';
import * as S from '../worker/lib/trait-profile/kb/saju-structure.js';
import { DAY_STEM_TOPICS } from '../worker/lib/trait-profile/kb/saju-topics.js';
import { MONTH_CELLS, MONTH_ORDER, SAJU_TRAIT_KB_V2 } from '../worker/lib/trait-profile/saju-profile.js';

const FILE = new URL('../docs/context/trait-kb-review.md', import.meta.url);
const [OPEN, CLOSE] = ['<!-- trait-kb-v2:start -->', '<!-- trait-kb-v2:end -->'];
const SEASON = { 寅: '초봄', 卯: '한봄', 辰: '늦봄', 巳: '초여름', 午: '한여름', 未: '늦여름', 申: '초가을', 酉: '한가을', 戌: '늦가을', 亥: '초겨울', 子: '한겨울', 丑: '늦겨울' };
// 순서는 myeongri-tables CHANG_SHENG 과 같다(长生 … 养).
const TWELVE_KO = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
const twelve = (stem, branch) => TWELVE_KO[((CHANG_SHENG_OFFSET[stem] + (STEM_YANG[stem] ? 1 : -1) * BRANCH_ORDER.indexOf(branch)) % 12 + 12) % 12];
const row = (...cells) => `| ${cells.map((c) => String(c ?? '').replace(/\|/g, '/').replace(/\n/g, ' ') || '-').join(' | ')} |`;
const table = (head, rows) => [row(...head), `|${head.map(() => '---').join('|')}|`, ...rows, ''];
const TOPIC_KO = { love: '사랑', work: '일', money: '돈', people: '사람', mind: '마음', decision: '결정' };

const out = [OPEN, `<!-- 이 구간은 scripts/build-trait-kb-review.mjs 가 쓴다. 손으로 고치지 않는다. 판: ${SAJU_TRAIT_KB_V2} -->`, ''];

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
  Object.entries(DAY_STEM_TOPICS).flatMap(([stem, rows]) => Object.entries(rows).map(([topic, [line, help]]) => row(`${stem} ${STEM_KO[stem]}`, TOPIC_KO[topic], line, help)))), CLOSE);

const before = fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
const [a, b] = [before.indexOf(OPEN), before.indexOf(CLOSE)];
if (a < 0 || b < a) throw new Error('TRAIT_KB_REVIEW_MARKERS_MISSING');
fs.writeFileSync(FILE, before.slice(0, a) + out.join('\n') + before.slice(b + CLOSE.length));
console.log(`trait-kb-review: ${out.filter((line) => line.startsWith('| ')).length} rows`);
