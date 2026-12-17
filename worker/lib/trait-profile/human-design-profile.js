// 휴먼 디자인 성향 프로필(2026-12-17 2-4b). 입력은 저장된 차트 계산 결과(worker/lib/human-design-ephemeris.js)다. 다시 계산하지 않는다.
// 무게 순서: 타입×내적 권위 → 프로파일 → 뜻대로 안 될 때의 얼굴(타입).
// 🔴 센터·채널·게이트의 뜻은 여기 없다. 저장소에 검수된 원고가 없고, 리포트가 자기 장에서 계산값으로 다룬다.
import { AUTHORITY_NAME, TYPE_NAME } from '../../../lib/human-design/display-names.js';
import { assembleTraitProfile, traitFact } from './frame.js';
import { AUTHORITY_DECISION, DESIGN_LINE_LOVE, PERSONALITY_LINE_MIND, PRESS_CELLS, PROFILE_CELLS, TYPE_AUTHORITY_CELLS, TYPE_PEOPLE, TYPE_ROOTS, TYPE_WORK } from './kb/human-design.js';

export const HUMAN_DESIGN_TRAIT_KB_V2 = 'human-design-trait-kb-20261217-v2';

const cell = ([label, axes, scene, misread, need, strength, weakness, help]) => ({ label, axes, scene, misread, need, strength, weakness, help });
const topic = ([line, help]) => ({ line, help });

/** 차트 계산 결과 → 성향 프로필. 타입·내적 권위·프로파일 가운데 하나라도 없으면 null. */
export function buildHumanDesignTraitProfileV2(chart) {
  try {
    const { type, authority, profile } = chart, lead = TYPE_AUTHORITY_CELLS[`${type}/${authority}`], role = PROFILE_CELLS[profile];
    if (!lead || !role) return null;
    const [conscious, unconscious] = profile.split('/'), typeKo = TYPE_NAME[type].ko, authorityKo = AUTHORITY_NAME[authority].ko;
    return assembleTraitProfile({ system: 'humanDesign', kbVersion: HUMAN_DESIGN_TRAIT_KB_V2, candidates: [
      traitFact({ ...cell(lead), key: `type:${type}/${authority}`, layer: '타입과 내적 권위', weight: 100, place: 'usual', root: TYPE_ROOTS[type], evidence: `타입 ${typeKo}, 내적 권위 ${authorityKo}`,
        topics: { work: topic(TYPE_WORK[type]), people: topic(TYPE_PEOPLE[type]), decision: topic(AUTHORITY_DECISION[authority]), love: topic(DESIGN_LINE_LOVE[unconscious]), mind: topic(PERSONALITY_LINE_MIND[conscious]) } }),
      traitFact({ ...cell(role), key: `profile:${profile}`, layer: '프로파일', weight: 90, place: 'crowd', evidence: `프로파일 ${profile}(의식 라인 ${conscious}, 무의식 라인 ${unconscious})` }),
      traitFact({ ...cell(PRESS_CELLS[type]), key: `press:${type}`, layer: '시그니처와 낫셀프', weight: 80, place: 'press', topics: 'mind', evidence: `타입 ${typeKo}의 시그니처와 낫셀프 테마` }),
    ] });
  } catch {
    return null;
  }
}
