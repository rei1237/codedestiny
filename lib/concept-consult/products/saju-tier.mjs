// 🔴 판매를 마친 상품이다(2027-01-01 사용자 결정). 이미 산 사람의 결과 재열람과 결제된 생성 재개에만 쓰고, 새 구매는 success-path 가 받는다.
// 사주 티어 상담(2026-12-27 초안. id 는 이름과 무관하게 고정한다).
// 정의서: docs/plans/concept-consult/03-products/saju-tier.md. 순수 데이터만 둔다.
// 결제 키는 concept-saju-tier 이고 판매 플래그 CONCEPT_CONSULT_V1 뒤에 있다.
import { QUESTION_CONSULT_PRICE_KRW } from "../tiers.mjs";

export const SAJU_TIER_PRODUCT = Object.freeze({
  id: "saju-tier",
  retired: true,
  successor: "success-path",
  brand: "ggulggul",
  master: "neo",
  nameKey: "concept.sajuTier.name",
  questionKey: "concept.sajuTier.question",
  engines: Object.freeze(["saju"]),
  tier: "bite",
  amountKRW: QUESTION_CONSULT_PRICE_KRW,
  chapters: Object.freeze([
    { id: "tier-reason", titleKey: "concept.sajuTier.c1.title", purpose: "정해진 티어를 첫 문장에 말하고, 네 칸(오행의 균형, 십성의 쏠림, 합과 충, 대운의 도움)의 점수를 명식 글자로 하나씩 풀어 준다. 티어는 사람의 가치가 아니라 힘이 모이는 정도라고 말한다. 다른 사람과 견주거나 순위·비율을 말하지 않는다.", evidence: ["sajuTier", "elementBalance", "tenGods", "relation", "luckPath", "yearPillar", "monthPillar", "dayPillar", "hourPillar"], rule: "sajuTier", weight: 1.4 },
    { id: "weapon", titleKey: "concept.sajuTier.c2.title", purpose: "정해진 무기를 말하고, 그 힘이 일과 사람 사이에서 드러나는 장면을 보여 준다. 티어를 올리려면 이 힘을 어디에 먼저 써야 하는지 행동 하나로 답한다.", evidence: ["sajuTier", "tenGods", "dayMaster"] },
    { id: "habit", titleKey: "concept.sajuTier.c3.title", purpose: "정해진 버릇을 말하고 왜 그런 버릇이 생기는지 명식으로 풀어 준다. 나무라지 않고, 버릇이 나오는 순간을 알아채는 법과 바로 막을 행동 하나를 붙인다.", evidence: ["sajuTier", "relation", "tenGods"] },
    { id: "rising-years", titleKey: "concept.sajuTier.c4.title", purpose: "정해진 오르는 해를 해 이름과 세기로 말하고, 그 해에 무엇을 하면 좋은지 하나씩 붙인다. 해당하는 해가 없으면 없다고 말하고 필요한 기운을 생활에서 채우는 방법을 준다.", evidence: ["tierWindows", "yearFlow", "luckCycle", "sajuTier"], rule: "tierWindows", weight: 1.1 },
    { id: "action-three", titleKey: "concept.sajuTier.c5.title", purpose: "오늘부터 할 일 세 가지를 무엇을·언제까지·어떻게 확인 세 칸으로 준다.", evidence: ["sajuTier", "tierWindows"], weight: 0.8 },
  ]),
  preview: Object.freeze({ facts: ["dayMaster"], chapters: 0 }),
  followUps: null,
  seo: Object.freeze({ titleKey: "concept.sajuTier.seo.title", descriptionKey: "concept.sajuTier.seo.description" }),
});
