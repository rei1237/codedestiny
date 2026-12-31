// 매력 아홉 유형 상담 "홀림 사주"(2026-12-23 확정. id 는 이름과 무관하게 고정한다).
// 정의서: docs/plans/concept-consult/03-products/nine-charm.md. 순수 데이터만 둔다.
// 등록소(registry.mjs CONCEPT_PRODUCT_LIST)에 올라 있다. 결제 키는 concept-nine-charm(5,000원)이다.
import { QUESTION_CONSULT_PRICE_KRW } from "../tiers.mjs";

export const NINE_CHARM_PRODUCT = Object.freeze({
  id: "nine-charm",
  brand: "ggulggul",
  master: "hanbi",
  nameKey: "concept.nineCharm.name",
  questionKey: "concept.nineCharm.question",
  engines: Object.freeze(["saju"]),
  tier: "basic",
  amountKRW: QUESTION_CONSULT_PRICE_KRW,
  chapters: Object.freeze([
    { id: "first-impression", titleKey: "concept.nineCharm.c1.title", purpose: "사람들이 이 사람을 처음 볼 때 느끼는 분위기를 일간과 계절, 오행 분포로 말한다.", evidence: ["dayMaster", "season", "elementBalance", "dayPower"] },
    { id: "nine-tails", titleKey: "concept.nineCharm.c2.title", purpose: "아홉 유형 가운데 정해진 주 유형과 부 유형을 알려 주고, 왜 그렇게 나왔는지 근거를 풀어 준다.", evidence: ["charmTail", "dohwa", "hongyeom", "tenGods"], rule: "charmTail", weight: 1.4 },
    { id: "hidden-charm", titleKey: "concept.nineCharm.c3.title", purpose: "본인은 모르지만 남들이 끌리는 지점을 십성 분포와 일주로 짚는다.", evidence: ["tenGods", "dayPillar", "charmTail", "starPlaces"] },
    { id: "charm-killers", titleKey: "concept.nineCharm.c4.title", purpose: "매력이 죽는 순간과 습관을 합충과 오행의 치우침으로 말하고, 바로 바꿀 행동을 붙인다.", evidence: ["relation", "elementBalance", "charmTail"] },
    { id: "drawn-people", titleKey: "concept.nineCharm.c5.title", purpose: "상담받는 사람에게 먼저 다가오는 사람들이 어떤 유형인지 일주와 십성, 도화로 그린다. 상담받는 사람이 누구를 좋아하는지는 말하지 않는다.", evidence: ["dayPillar", "tenGods", "dohwa"] },
    { id: "peak-months", titleKey: "concept.nineCharm.c6.title", purpose: "올해와 내년 가운데 매력이 가장 강해지는 달을 월운에서 골라 달 이름으로 말한다.", evidence: ["monthLuck", "luckFlow", "dohwa", "hongyeom"], weight: 1.2 },
    { id: "three-actions", titleKey: "concept.nineCharm.c7.title", purpose: "오늘부터 할 일 세 가지를 무엇을·언제까지·어떻게 확인 세 칸으로 준다.", evidence: ["charmTail", "monthLuck"], weight: 0.8 },
  ]),
  preview: Object.freeze({ facts: ["dayMaster"], chapters: 0 }),
  followUps: null,
  seo: Object.freeze({ titleKey: "concept.nineCharm.seo.title", descriptionKey: "concept.nineCharm.seo.description" }),
});
