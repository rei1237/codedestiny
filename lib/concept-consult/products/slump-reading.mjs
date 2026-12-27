// 권태기 판독 "지나가는 권태기일까, 끝나가는 걸까?"(연이). 두 사람의 사주로 식은 이유와 흐름을 보고 지금 둘 사이를 다룰 방향을 말한다.
// 정의서: docs/plans/concept-consult/03-products/slump-reading.md. 순수 데이터만 둔다.
// 결제 키는 concept-slump-reading 이고 판매 플래그 CONCEPT_CONSULT_V1 뒤에 있다.
import { QUESTION_CONSULT_PRICE_KRW } from "../tiers.mjs";

export const SLUMP_READING_PRODUCT = Object.freeze({
  id: "slump-reading",
  brand: "ggulggul",
  master: "yeoni",
  nameKey: "concept.slumpReading.name",
  questionKey: "concept.slumpReading.question",
  engines: Object.freeze(["saju"]),
  inputs: Object.freeze(["me", "partner"]),
  tier: "deep",
  amountKRW: QUESTION_CONSULT_PRICE_KRW,
  chapters: Object.freeze([
    { id: "first-warmth", titleKey: "concept.slumpReading.c1.title", purpose: "처음에 서로가 왜 그렇게 좋았는지를 두 일간의 관계와 오행의 생극으로 먼저 말하고, 상대의 도화·홍염과 내 도화로 설렘이 어디서 왔는지 덧붙인다. 도화나 홍염이 없으면 없는 대로 다른 끌림을 말한다. 그 끌림 가운데 지금도 남아 있는 것을 하나 짚는다.", evidence: ["pairDayMasters", "pairElementFit", "partnerCharm", "dohwa"] },
    { id: "heart-or-life", titleKey: "concept.slumpReading.c2.title", purpose: "식은 쪽이 마음인지 생활인지를 정해진 결과(cooled)로 첫 문장에서 말하고, 두 일간의 생극과 일지·월지의 부딪힘에서 왜 그런지 풀어 준다. 둘 다 아니라고 나오면 지나는 때에 눌린 것이라고 말한다. 네 가지 판정의 이름은 여기서 말하지 않고 여섯째 장에 맡긴다.", evidence: ["slumpVerdict", "pairElementFit", "pairClash", "partnerSeat"] },
    { id: "their-fatigue", titleKey: "concept.slumpReading.c3.title", purpose: "그 사람이 지친 지점을 상대의 배우자 자리와 마음을 꺼내는 속도, 치우친 오행으로 짚는다. 상대가 지쳤을 때 겉으로 드러나는 말과 행동을 생활 장면으로 그리고, 상대의 속마음을 사실처럼 말하지 않는다.", evidence: ["partnerPace", "partnerSeat", "partnerElements", "partnerTenGods"] },
    { id: "my-fatigue", titleKey: "concept.slumpReading.c4.title", purpose: "내가 지친 지점을 내 배우자 자리와 십성, 오행의 치우침으로 짚는다. 내가 이 관계에서 맡아 온 몫과 그 몫이 무거워진 이유를 말하고, 내려놓아도 되는 것을 하나 알려 준다. 나를 탓하는 말로 끝내지 않는다.", evidence: ["spouseSeat", "tenGods", "elementBalance", "pairTenGods"] },
    { id: "same-fight", titleKey: "concept.slumpReading.c5.title", purpose: "같은 일로 자꾸 싸우는 이유를 두 사람의 지지가 부딪히는 자리와 서로에게 놓이는 십성으로 말한다. 부딪히는 자리가 없으면 싸움이 아니라 말하지 않은 것이 쌓이는 모습으로 풀어 준다. 싸움이 시작되는 순간과 끊는 방법을 하나씩 짚는다.", evidence: ["pairClash", "pairTenGods", "pairElementFit", "partnerSeat"] },
    { id: "verdict", titleKey: "concept.slumpReading.c6.title", purpose: "정해진 판정(쉬어 간다·다시 맞춘다·거리를 둔다·정리를 준비한다)을 첫 문장에서 분명하게 말하고, 두 사람의 맞음과 올해에서 다음 해로 넘어가는 흐름에서 왜 그렇게 나왔는지 풀어 준다. 거리를 둔다와 정리를 준비한다도 돌리지 않고 그대로 전하고 나를 지키는 법을 붙인다.", evidence: ["slumpVerdict", "pairElementFit", "pairClash", "yearFlow"], rule: "slumpVerdict", weight: 1.2 },
    { id: "closer-months", titleKey: "concept.slumpReading.c7.title", purpose: "앞으로 여섯 달 가운데 정해진 다시 가까워지기 좋은 달을 달 이름으로 말한다. 이미 지난 달은 권하지 않는다. 판정이 거리를 둔다나 정리를 준비한다면 다시 붙을 때가 아니라 차분히 이야기를 나누거나 내 마음을 정리하기 좋은 때로 읽어 준다. 고른 달이 없으면 그렇다고 말하고 도화나 홍염이 드는 달을 내 기운이 살아나는 때로 대신 짚는다.", evidence: ["contactWindows", "monthLuck", "slumpVerdict"], rule: "contactWindows" },
    { id: "words", titleKey: "concept.slumpReading.c8.title", purpose: "꺼낼 말과 참을 말을 상대의 배우자 자리와 마음을 꺼내는 속도, 상대가 나에게 놓이는 십성으로 고른다. 꺼낼 말 두 개와 참을 말 두 개를 실제로 쓸 수 있는 문장으로 주고, 참을 말마다 대신 할 말을 붙인다. 판정의 방향과 어긋나는 말은 권하지 않는다.", evidence: ["partnerPace", "partnerSeat", "pairTenGods", "slumpVerdict"] },
    { id: "action-three", titleKey: "concept.slumpReading.c9.title", purpose: "오늘부터 할 일 세 가지를 판정에 맞춰 무엇을·언제까지·어떻게 확인 세 칸으로 준다. 하나는 둘이 할 일, 하나는 싸움을 줄이는 약속, 하나는 나를 챙기는 일이다. 상대를 떠보거나 몰래 확인하는 행동은 넣지 않는다.", evidence: ["slumpVerdict", "contactWindows"], weight: 0.8 },
  ]),
  preview: Object.freeze({ facts: ["dayMaster"], chapters: 0 }),
  followUps: null,
  seo: Object.freeze({ titleKey: "concept.slumpReading.seo.title", descriptionKey: "concept.slumpReading.seo.description" }),
});
