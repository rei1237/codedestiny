// 컨셉 상담 가격 단계의 한 곳 설정. 설계: docs/plans/concept-consult/02-framework.md 9절.
// targetChars 는 내부 목표다. 화면·상세에는 글자 수를 적지 않는다(장 수와 후속 질문 횟수만).
export const CONCEPT_TIERS = Object.freeze({
  bite: Object.freeze({ id: "bite", amountKRW: 5900, minChapters: 4, maxChapters: 5, targetChars: 4000, followUps: 0, minEngines: 1 }),
  basic: Object.freeze({ id: "basic", amountKRW: 9900, minChapters: 6, maxChapters: 7, targetChars: 7000, followUps: 1, minEngines: 1 }),
  deep: Object.freeze({ id: "deep", amountKRW: 14900, minChapters: 8, maxChapters: 10, targetChars: 12000, followUps: 2, minEngines: 1 }),
  fine: Object.freeze({ id: "fine", amountKRW: 19900, minChapters: 11, maxChapters: 13, targetChars: 18000, followUps: 3, minEngines: 1 }),
  master: Object.freeze({ id: "master", amountKRW: 29900, minChapters: 14, maxChapters: 16, targetChars: 26000, followUps: 5, minEngines: 3 }),
});

// 하한은 목표의 80%다(CLAUDE.md 코딩 원칙 17). 분량 미달만으로 실패시키지 않는다.
export const CONCEPT_MIN_RATIO = 0.8;

export function tierFor({ chapters, engines }) {
  const count = chapters.length;
  if (count > CONCEPT_TIERS.master.maxChapters) throw new Error("concept-consult: 장은 16개 이하여야 한다");
  if (count >= 14 && engines.length >= 3) return "master";
  if (count >= 11) return "fine";
  if (count >= 8) return "deep";
  if (count >= 6) return "basic";
  if (count >= 4) return "bite";
  throw new Error("concept-consult: 장은 4개 이상이어야 한다");
}

// 장별 분량. weight 로 단계 목표를 나눈다. minChars 는 서술 엔진에 그대로 넘긴다.
export function chapterBudgets(product) {
  const tier = CONCEPT_TIERS[product.tier];
  const total = product.chapters.reduce((sum, chapter) => sum + (chapter.weight || 1), 0);
  return product.chapters.map((chapter) => {
    const targetChars = Math.round((tier.targetChars * (chapter.weight || 1)) / total);
    return { id: chapter.id, targetChars, minChars: Math.floor(targetChars * CONCEPT_MIN_RATIO) };
  });
}

// 질문형 상담의 공통 판매가. 2026-12-26 사용자 지시로 장 수와 무관하게 5,000원이다.
// 장 수·분량·이어 묻기는 단계 표를 그대로 따른다. 결제 금액의 정본은 가격 행(worker/lib/paid-feature-registry.js)이고 테스트가 둘을 맞춘다.
export const QUESTION_CONSULT_PRICE_KRW = 5000;

// 12장 풍수 상담의 단건 판매가. 화면과 서버 가격 행이 함께 읽는다.
export const FENG_SHUI_PRICE_KRW = 20000;

// 화면에 보일 상품 금액. 정의에 amountKRW 가 있으면 그 값, 없으면 단계 금액이다.
export function conceptPriceKRW(product) {
  return Number.isInteger(product?.amountKRW) ? product.amountKRW : CONCEPT_TIERS[product.tier].amountKRW;
}

export function followUpLimit(product) {
  return Number.isInteger(product.followUps) ? product.followUps : CONCEPT_TIERS[product.tier].followUps;
}
