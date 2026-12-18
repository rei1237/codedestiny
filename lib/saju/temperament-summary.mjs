// 사주 고정 문구 결과가 함께 쓰는 성향 요약(2026-12-18, docs/handoff/innate-temperament-first-2026-12-17.md 3-1).
// LLM 상담이 쓰는 성향 프로필 2판(worker/lib/trait-profile/saju-profile.js)을 그대로 읽어 고객 문장으로 옮긴다.
// 그래서 같은 명식이면 무료 만세력·동물점·카드·LLM 상담이 같은 대표 성향(일간 × 태어난 달)으로 시작한다.
// 🔴 순수 함수다(DB·LLM·난수 없음). 문장은 모두 원고(kb/)에서 오고, 근거(evidence)는 계산 사실이다.
// 🔴 계산할 수 없으면 null 을 돌려준다(던지지 않는다). 요약이 빠져도 화면의 나머지는 그대로 나가야 한다.
import { buildSajuTraitProfileV2, SAJU_TRAIT_KB_V2 } from '../../worker/lib/trait-profile/saju-profile.js';
import { leadFacts, traitCustomerParagraphs } from '../../worker/lib/trait-profile/frame.js';

export const TEMPERAMENT_SUMMARY_VERSION = 'saju-temperament-summary-20261218';

/**
 * @param {{ pillars?: object, timeUnknown?: boolean, authority?: object|null, speech?: 'haeyo'|'hae', compact?: boolean }} input
 *   pillars 는 { year, month, day, hour } 이고 각 값은 '庚午' 같은 한자 간지, { stem, branch }, { g, j } 를 받는다. 시각을 모르면 hour 를 비운다.
 *   compact 는 대표 성향 여섯 걸음을 한 문단으로 줄인다(카드처럼 자리가 좁은 화면).
 * @returns {null | { version: string, kbVersion: string, label: string, evidence: string, timeUnknown: boolean,
 *   paragraphs: string[], facts: { key: string, layer: string, label: string, evidence: string }[] }}
 */
export function buildTemperamentSummary({ pillars, timeUnknown = false, authority = null, speech = 'haeyo', compact = false } = {}) {
  try {
    const profile = buildSajuTraitProfileV2({ pillars, authority, timeUnknown });
    if (!profile?.headline) return null;
    const paragraphs = traitCustomerParagraphs(profile, { speech, compact }).filter(Boolean);
    if (!paragraphs.length) return null;
    const { headline } = profile;
    return {
      version: TEMPERAMENT_SUMMARY_VERSION,
      kbVersion: profile.kbVersion || SAJU_TRAIT_KB_V2,
      label: headline.label,
      evidence: headline.evidence,
      timeUnknown: profile.timeUnknown === true,
      paragraphs,
      facts: (compact ? [headline] : leadFacts(profile)).map(({ key, layer, label, evidence }) => ({ key, layer, label, evidence })),
    };
  } catch {
    return null;
  }
}
