// 이집트 신탁 "지금 이 선택, 해도 되는가?"(연이). 고객이 고민을 직접 적고 카드 세 장을 직접 뽑는다.
// 정의서: docs/plans/concept-consult/03-products/egypt-oracle.md. 순수 데이터만 둔다.
// 등록소(registry.mjs CONCEPT_PRODUCT_LIST)에 올라 있다(2026-12-25). 결제 키는 concept-egypt-oracle 이고 판매 플래그 CONCEPT_CONSULT_V1 뒤에 있다.
export const EGYPT_ORACLE_PRODUCT = Object.freeze({
  id: "egypt-oracle",
  brand: "ggulggul",
  master: "yeoni",
  nameKey: "concept.egyptOracle.name",
  questionKey: "concept.egyptOracle.question",
  engines: Object.freeze(["egypt"]),
  inputs: Object.freeze(["me", "question", "cards"]),
  // 직접 적은 고민에 바로 답하는 장.
  questionOwner: "oracle-answer",
  tier: "basic",
  chapters: Object.freeze([
    { id: "guardian-and-choice", titleKey: "concept.egyptOracle.c1.title", purpose: "생일로 정해진 수호신이 어떤 신인지 알려 주고, 고객이 적은 고민을 그 신의 눈으로 다시 읽어 준다.", evidence: ["guardianDeity", "question"] },
    { id: "past-weight", titleKey: "concept.egyptOracle.c2.title", purpose: "지나온 무게 자리에 뽑힌 카드로 이 선택 앞까지 지고 온 것이 무엇인지 말하고, 수호신의 성향과 이어서 풀어 준다.", evidence: ["cardPast", "guardianDeity"] },
    { id: "present-scale", titleKey: "concept.egyptOracle.c3.title", purpose: "지금의 저울 자리에 뽑힌 카드로 지금 무엇과 무엇을 재고 있는지 말하고, 정해진 답이 어느 쪽으로 기울었는지 짚는다.", evidence: ["cardPresent", "verdict"], rule: "verdict" },
    { id: "door-ahead", titleKey: "concept.egyptOracle.c4.title", purpose: "앞의 문 자리에 뽑힌 카드로 이 선택 뒤에 마주할 장면과 미리 챙길 것을 말한다. 정해진 답과 어긋나지 않게 쓴다.", evidence: ["cardFuture", "verdict"] },
    { id: "oracle-answer", titleKey: "concept.egyptOracle.c5.title", purpose: "정해진 답을 분명하게 말하고, 세 자리의 카드가 왜 그 답으로 모였는지 자리마다 하나씩 풀어 준다.", evidence: ["verdict", "cardPast", "cardPresent", "cardFuture"], weight: 1.4 },
    { id: "three-actions", titleKey: "concept.egyptOracle.c6.title", purpose: "오늘 안에 확인할 사실 하나, 이번 주에 해 볼 작은 시도 하나, 그만둘 기준 하나를 정해진 답에 맞춰 준다.", evidence: ["verdict", "guardianDeity"], weight: 0.8 },
  ]),
  preview: Object.freeze({ facts: ["guardianDeity"], chapters: 0 }),
  followUps: null,
  seo: Object.freeze({ titleKey: "concept.egyptOracle.seo.title", descriptionKey: "concept.egyptOracle.seo.description" }),
});
