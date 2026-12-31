// 결혼 비책 상담(2026-12-24 초안. id 는 이름과 무관하게 고정한다).
// 정의서: docs/plans/concept-consult/03-products/marriage-secret.md. 순수 데이터만 둔다.
// 등록소(registry.mjs CONCEPT_PRODUCT_LIST)에 올라 있다(2026-12-25). 결제 키는 concept-marriage-secret 이고 판매 플래그 CONCEPT_CONSULT_V1 뒤에 있다.
import { QUESTION_CONSULT_PRICE_KRW } from "../tiers.mjs";

export const MARRIAGE_SECRET_PRODUCT = Object.freeze({
  id: "marriage-secret",
  brand: "ggulggul",
  master: "yeoni",
  nameKey: "concept.marriageSecret.name",
  questionKey: "concept.marriageSecret.question",
  engines: Object.freeze(["saju", "ziwei"]),
  tier: "fine",
  amountKRW: QUESTION_CONSULT_PRICE_KRW,
  chapters: Object.freeze([
    { id: "marriage-wish", titleKey: "concept.marriageSecret.c1.title", purpose: "이 사람이 결혼에서 정말 바라는 것을 일간과 십성 분포로 말한다.", evidence: ["dayMaster", "tenGods", "dayPower"] },
    { id: "spouse-seat", titleKey: "concept.marriageSecret.c2.title", purpose: "배우자 자리(일지)가 어떤 모습인지 일지의 글자와 본기 십성, 충·형·합으로 풀어 준다.", evidence: ["spouseSeat", "dayPillar"] },
    { id: "good-match", titleKey: "concept.marriageSecret.c3.title", purpose: "정해진 배우자 유형을 알려 주고 왜 그렇게 나왔는지 근거를 풀어 준다. 배우자 별이 원국에 있는지도 함께 말한다.", evidence: ["spouseType", "spouseStar"], rule: "spouseType", weight: 1.3 },
    { id: "hard-match", titleKey: "concept.marriageSecret.c4.title", purpose: "끌리지만 같이 살기 어려운 유형을 정해진 유형과 합충으로 그리고, 만났을 때 확인할 것을 붙인다.", evidence: ["spouseType", "relation"] },
    { id: "ziwei-spouse", titleKey: "concept.marriageSecret.c5.title", purpose: "자미두수 부부궁의 자리와 별로 배우자와 결혼 생활의 결을 말한다. 주성이 없으면 없다고 말하고 맞은편 궁의 별을 함께 읽는다.", evidence: ["ziweiSpousePalace", "ziweiSpouseStars", "ziweiSpouseTriad"] },
    { id: "two-views", titleKey: "concept.marriageSecret.c6.title", purpose: "사주의 배우자 자리와 자미두수 부부궁이 같은 말을 하는 곳과 다른 말을 하는 곳을 나눠 말한다. 다르면 어느 쪽을 어떻게 받아들일지 말한다.", evidence: ["spouseSeat", "ziweiSpousePalace"] },
    { id: "meeting-season", titleKey: "concept.marriageSecret.c7.title", purpose: "정해진 인연이 들어오는 시기를 대운과 함께 해 이름으로 말한다. 확률이나 '반드시'는 말하지 않는다.", evidence: ["marriageWindows", "luckCycle"], rule: "marriageWindows", weight: 1.2 },
    { id: "three-years", titleKey: "concept.marriageSecret.c8.title", purpose: "올해와 앞으로 3년을 해마다 한 문단씩 세운으로 말한다. 인연이 들어오는 해로 정해진 해는 그대로 따른다.", evidence: ["yearFlow", "marriageWindows"], weight: 1.2 },
    { id: "slow-down", titleKey: "concept.marriageSecret.c9.title", purpose: "정해진 서두르면 안 되는 해를 알려 주고 그 해에 미룰 결정과 해도 되는 일을 말한다. 해당하는 해가 없으면 없다고 말한다.", evidence: ["marriageCautionYears", "relation"], rule: "marriageCautionYears" },
    { id: "home-money", titleKey: "concept.marriageSecret.c10.title", purpose: "결혼 뒤 돈과 살림을 어떻게 나누면 편한지 십성 분포와 오행 분포로 말한다. 금액은 말하지 않는다.", evidence: ["tenGods", "elementBalance", "dayMaster"] },
    { id: "my-habits", titleKey: "concept.marriageSecret.c11.title", purpose: "관계에서 내가 조심할 습관을 십성 분포와 배우자 자리로 짚고, 바로 바꿀 행동을 붙인다.", evidence: ["tenGods", "spouseSeat", "starPlaces"] },
    { id: "action-three", titleKey: "concept.marriageSecret.c12.title", purpose: "오늘부터 할 일 세 가지를 무엇을·언제까지·어떻게 확인 세 칸으로 준다.", evidence: ["spouseType", "marriageWindows"], weight: 0.8 },
  ]),
  preview: Object.freeze({ facts: ["dayMaster"], chapters: 0 }),
  followUps: null,
  seo: Object.freeze({ titleKey: "concept.marriageSecret.seo.title", descriptionKey: "concept.marriageSecret.seo.description" }),
});
