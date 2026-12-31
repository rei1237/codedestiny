// 재회 판독 "그 사람, 다시 닿을 수 있을까?"(서한비). 두 사람 사주 궁합과 숙요 상성으로 본다((나)안 — 타로는 쓰지 않는다).
// 정의서: docs/plans/concept-consult/03-products/reunion-reading.md. 순수 데이터만 둔다. 5~7장의 카드 근거는 숙요 상성 근거로 바꿨다.
// 등록소(registry.mjs CONCEPT_PRODUCT_LIST)에 올라 있다(2026-12-25). 결제 키는 concept-reunion-reading 이고 판매 플래그 CONCEPT_CONSULT_V1 뒤에 있다.
import { QUESTION_CONSULT_PRICE_KRW } from "../tiers.mjs";

export const REUNION_READING_PRODUCT = Object.freeze({
  id: "reunion-reading",
  brand: "ggulggul",
  master: "hanbi",
  nameKey: "concept.reunionReading.name",
  questionKey: "concept.reunionReading.question",
  engines: Object.freeze(["saju", "sukuyo"]),
  inputs: Object.freeze(["me", "partner"]),
  tier: "deep",
  amountKRW: QUESTION_CONSULT_PRICE_KRW,
  chapters: Object.freeze([
    { id: "attraction", titleKey: "concept.reunionReading.c1.title", purpose: "두 사람이 처음 끌린 이유를 두 일간의 관계와 오행의 생극으로 말한다. 내 일간이 어떤 사람인지부터 짚고 상대를 잇는다.", evidence: ["pairDayMasters", "pairElementFit", "dayMaster"] },
    { id: "drift", titleKey: "concept.reunionReading.c2.title", purpose: "멀어진 진짜 이유를 같은 자리 지지의 충·형과 서로에게 놓인 십성으로 짚는다. 누구 탓인지 가리지 않고 부딪힌 자리를 말한다.", evidence: ["pairClash", "pairTenGods"] },
    { id: "their-burden", titleKey: "concept.reunionReading.c3.title", purpose: "그 사람이 이 관계에서 힘들었던 것을 상대의 십성 분포와 지지의 부딪힘으로 말한다. 상대의 속마음을 단정하지 않고 구조로만 말한다.", evidence: ["partnerTenGods", "pairClash", "pairTenGods"] },
    { id: "missed-signals", titleKey: "concept.reunionReading.c4.title", purpose: "내가 놓친 신호를 내 십성 분포와 상대가 나에게 놓인 십성으로 짚고, 다음에는 무엇을 먼저 알아챌지 붙인다.", evidence: ["tenGods", "pairTenGods", "dayPower", "starPlaces"] },
    { id: "their-side", titleKey: "concept.reunionReading.c5.title", purpose: "숙요로 본 그 사람 쪽 자리를 말한다. 상대의 본명숙과 두 숙 사이의 상성에서 상대가 서는 자리를 풀고, 일간 오행의 방향과 잇는다.", evidence: ["sukuyoPartner", "sukuyoRelation", "pairElementFit"] },
    { id: "second-time", titleKey: "concept.reunionReading.c6.title", purpose: "다시 만나면 달라지는 것과 그대로인 것을 나눠 말한다. 지지의 합충은 그대로 남는 것, 숙요의 자리와 거리는 다루는 법을 바꿀 수 있는 것으로 푼다.", evidence: ["pairClash", "sukuyoMine", "sukuyoRelation", "sukuyoDistance"] },
    { id: "verdict", titleKey: "concept.reunionReading.c7.title", purpose: "정해진 판독(기다린다·먼저 다가간다·거리를 둔다·놓아준다)을 분명하게 말하고 왜 그렇게 나왔는지 근거를 풀어 준다. 재회가 된다·안 된다를 단정하지 않으며, 거리를 둔다와 놓아준다도 그대로 전한다.", evidence: ["reunionVerdict", "pairElementFit", "pairClash", "sukuyoRelation"], rule: "reunionVerdict", weight: 1.4 },
    { id: "timing", titleKey: "concept.reunionReading.c8.title", purpose: "앞으로 여섯 달 가운데 정해진 움직이기 좋은 달을 달 이름으로 말한다. 판독이 거리를 둔다나 놓아준다면 연락할 때가 아니라 내 생활을 정리하기 좋은 때로 읽어 준다. 상대가 연락을 거절했다면 연락을 권하지 않는다.", evidence: ["contactWindows", "monthLuck", "reunionVerdict"], rule: "contactWindows", weight: 1.2 },
    { id: "three-actions", titleKey: "concept.reunionReading.c9.title", purpose: "오늘부터 할 일 세 가지를 판독에 맞춰 무엇을·언제까지·어떻게 확인 세 칸으로 준다. 상대를 지켜보거나 반복해 연락하는 행동은 넣지 않는다.", evidence: ["reunionVerdict", "contactWindows"], weight: 0.8 },
  ]),
  preview: Object.freeze({ facts: ["dayMaster"], chapters: 0 }),
  followUps: null,
  seo: Object.freeze({ titleKey: "concept.reunionReading.seo.title", descriptionKey: "concept.reunionReading.seo.description" }),
});
