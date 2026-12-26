// 썸 판독 "이 사람, 나한테 마음이 있을까?"(서한비). 두 사람의 사주로 끌림과 속도를 보고 지금 내가 움직일 방향을 말한다.
// 정의서: docs/plans/concept-consult/03-products/crush-reading.md. 순수 데이터만 둔다.
// 결제 키는 concept-crush-reading 이고 판매 플래그 CONCEPT_CONSULT_V1 뒤에 있다.
import { QUESTION_CONSULT_PRICE_KRW } from "../tiers.mjs";

export const CRUSH_READING_PRODUCT = Object.freeze({
  id: "crush-reading",
  brand: "ggulggul",
  master: "hanbi",
  nameKey: "concept.crushReading.name",
  questionKey: "concept.crushReading.question",
  engines: Object.freeze(["saju"]),
  inputs: Object.freeze(["me", "partner"]),
  tier: "basic",
  amountKRW: QUESTION_CONSULT_PRICE_KRW,
  chapters: Object.freeze([
    { id: "first-spark", titleKey: "concept.crushReading.c1.title", purpose: "처음 눈이 간 이유를 두 일간의 관계와 오행의 생극으로 먼저 말하고, 상대의 도화·홍염과 내 도화로 눈길이 오간 모습을 덧붙인다. 상대에게 도화나 홍염이 없으면 없는 대로 다른 끌림을 말한다.", evidence: ["pairDayMasters", "pairElementFit", "partnerCharm", "dohwa"] },
    { id: "their-type", titleKey: "concept.crushReading.c2.title", purpose: "그 사람이 끌리는 사람의 모습을 상대의 배우자 자리와 상대에게 없는 오행으로 그린다. 성격·말투·함께 있을 때의 느낌으로 말하고 외모나 직업으로 단정하지 않는다.", evidence: ["partnerSeat", "partnerElements", "partnerTenGods"] },
    { id: "my-reflection", titleKey: "concept.crushReading.c3.title", purpose: "그 사람에게 내가 어떤 자리로 놓이는지를 상대 일간에서 본 내 십성과 상대 명식에 있는 내 오행으로 말한다. 돋보이는 점과 오해받기 쉬운 점을 하나씩 짚는다. 상대의 속마음을 사실처럼 말하지 않는다.", evidence: ["pairTenGods", "partnerElements", "pairDayMasters", "dayMaster"] },
    { id: "stage", titleKey: "concept.crushReading.c4.title", purpose: "정해진 판정(다가간다·천천히 간다·기다린다·마음을 아낀다)을 첫 문장에서 분명하게 말하고, 두 사람의 맞음과 상대의 속도에서 왜 그렇게 나왔는지 풀어 준다. 상대가 좋아한다·아니다를 단정하지 않으며, 마음을 아낀다도 그대로 전하고 나를 지키는 법을 붙인다.", evidence: ["crushStage", "pairElementFit", "pairClash", "partnerPace"], rule: "crushStage", weight: 1.3 },
    { id: "timing", titleKey: "concept.crushReading.c5.title", purpose: "앞으로 여섯 달 가운데 정해진 먼저 연락하기 좋은 달을 달 이름으로 말한다. 이미 지난 달은 권하지 않는다. 판정이 기다린다나 마음을 아낀다면 고백할 때가 아니라 가볍게 안부를 나누거나 내 마음을 정리하기 좋은 때로 읽어 준다. 고른 달이 없으면 그렇다고 말하고 날짜를 지어내지 않으며, 월운에서 도화나 홍염이 드는 달을 내 매력이 살아나는 때로 대신 짚는다. 상대가 연락을 거절했다면 연락을 권하지 않는다.", evidence: ["contactWindows", "monthLuck", "crushStage"], rule: "contactWindows", weight: 1.1 },
    { id: "turn-off", titleKey: "concept.crushReading.c6.title", purpose: "이 사람에게 하면 멀어지는 행동을 상대의 배우자 자리와 마음을 꺼내는 속도, 부딪히는 지지로 짚는다. 행동마다 대신 할 말이나 할 일을 하나씩 붙인다.", evidence: ["partnerSeat", "partnerPace", "pairClash", "partnerTenGods"] },
    { id: "three-actions", titleKey: "concept.crushReading.c7.title", purpose: "오늘부터 할 일 세 가지를 판정에 맞춰 무엇을·언제까지·어떻게 확인 세 칸으로 준다. 상대를 떠보거나 지켜보거나 반복해 연락하는 행동은 넣지 않는다.", evidence: ["crushStage", "contactWindows"], weight: 0.8 },
  ]),
  preview: Object.freeze({ facts: ["dayMaster"], chapters: 0 }),
  followUps: null,
  seo: Object.freeze({ titleKey: "concept.crushReading.seo.title", descriptionKey: "concept.crushReading.seo.description" }),
});
