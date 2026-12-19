// 숙요 성향 프로필 2판(2026-12-17). 입력은 worker/lib/natal-mansion.js natalMansionFromBirth 결과(월숙표 본명숙)다.
// 무게 순서: 본명숙 → 숙 일곱 분류 → 태어난 날의 칠요.
// 🔴 달의 황경으로 낸 옛 본명숙(sukuyo-coordinate.js)을 넣지 않는다. rule 이 월숙표가 아니면 null 을 준다(상품끼리 숙이 갈리지 않게).
// 🔴 베다 낙샤트라 사실을 섞지 않는다. 두 체계를 함께 볼 때도 한 근거로 센다(cross-agreement.js).
// NATAL_MANSION_META(natal-mansion.js)와 같은 값이다. 셸 번들(lib/sukuyo/temperament-shell.mjs)이 natal-mansion.js 의 음양력 코드까지 끌어오지 않게 상수만 읽는다.
import { LUNAR_TABLE_RULE as NATAL_MANSION_META } from '../sukuyo-lunar-table.js';
import { assembleTraitProfile, fromPlaceCell, traitFact } from './frame.js';
import { CLASS_CELLS, LUMINARY_CELLS, MANSION_CELLS, MANSION_TOPICS } from './kb/sukuyo-mansions.js';

export const SUKUYO_TRAIT_KB_V2 = 'sukuyo-trait-kb-20261217-v2';
/** 전통 일곱 분류. 낙샤트라 활동 분류(nakshatra-muhurta.js)를 숙 번호 + 13 으로 옮겨 읽은 것과 같다(시험이 맞춰 본다). */
export const MANSION_CLASSES = Object.freeze({ 안중: '畢翼斗壁', 화선: '觜角房奎', 독해: '參柳心尾', 급속: '鬼軫婁', 맹악: '胃星張箕室', 경조: '井亢女虛危', 강유: '昴氐' });
const CLASS_HAN = { 안중: '安重', 화선: '和善', 독해: '毒害', 급속: '急速', 맹악: '猛惡', 경조: '輕躁', 강유: '剛柔' };
const WEEKDAY = ['일요', '월요', '화요', '수요', '목요', '금요', '토요'];

/** 숙요 성향 프로필. 계산할 수 없으면 null. @param {ReturnType<import('../natal-mansion.js').natalMansionFromBirth>} mansion */
export function buildSukuyoTraitProfileV2(mansion) {
  try {
    if (mansion?.rule !== NATAL_MANSION_META || !MANSION_CELLS[mansion.index]) return null;
    const { index, mansionCh: han, name, lunarMonth, lunarDay, isLeapMonth, weekday } = mansion;
    const [label, axes, scene, misread, need, root, strength, weakness, help] = MANSION_CELLS[index];
    const group = Object.keys(MANSION_CLASSES).find((key) => MANSION_CLASSES[key].includes(han));
    return assembleTraitProfile({ system: 'sukuyo', kbVersion: SUKUYO_TRAIT_KB_V2, dataQuality: { rule: mansion.rule }, candidates: [
      traitFact({ key: `mansion:${han}`, layer: '본명숙', label, weight: 100, axes, place: 'usual', scene, misread, need, root, strength, weakness, help,
        // 화면이 정한 숙 번호만 받은 정적 상품(숙요 인연 도감)은 음력 날짜가 없다. 그때는 숙 이름만 근거로 적는다.
        evidence: Number.isInteger(lunarMonth) ? `본명숙 ${name}숙(${han}宿), 음력 ${isLeapMonth ? '윤' : ''}${lunarMonth}월 ${lunarDay}일의 월숙표` : `본명숙 ${name}숙(${han}宿)`,
        topics: Object.fromEntries(Object.entries(MANSION_TOPICS).map(([topic, rows]) => [topic, { line: rows[index][0], help: rows[index][1] }])) }),
      group && fromPlaceCell(`class:${group}`, '숙 분류', 80, `${name}숙(${han}宿)은 ${group}숙(${CLASS_HAN[group]}宿)`, CLASS_CELLS[group]),
      LUMINARY_CELLS[weekday] && fromPlaceCell(`luminary:${weekday}`, '칠요', 70, `태어난 날의 칠요 ${WEEKDAY[weekday]}(${'日月火水木金土'[weekday]}曜)`, LUMINARY_CELLS[weekday]),
    ] });
  } catch {
    return null;
  }
}
