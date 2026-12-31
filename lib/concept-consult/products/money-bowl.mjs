// 돈그릇 상담(2026-12-24 초안. id 는 이름과 무관하게 고정한다).
// 정의서: docs/plans/concept-consult/03-products/money-bowl.md. 순수 데이터만 둔다.
// 등록소(registry.mjs CONCEPT_PRODUCT_LIST)에 올라 있다(2026-12-25). 결제 키는 concept-money-bowl 이고 판매 플래그 CONCEPT_CONSULT_V1 뒤에 있다.
import { QUESTION_CONSULT_PRICE_KRW } from "../tiers.mjs";

export const MONEY_BOWL_PRODUCT = Object.freeze({
  id: "money-bowl",
  brand: "ggulggul",
  master: "neo",
  nameKey: "concept.moneyBowl.name",
  questionKey: "concept.moneyBowl.question",
  engines: Object.freeze(["saju", "ziwei"]),
  tier: "deep",
  amountKRW: QUESTION_CONSULT_PRICE_KRW,
  chapters: Object.freeze([
    { id: "bowl-shape", titleKey: "concept.moneyBowl.c1.title", purpose: "정해진 그릇 모양을 알려 주고, 재성·식상·일간의 힘을 어떻게 세어 그렇게 나왔는지 명식 글자로 풀어 준다.", evidence: ["bowlType", "tenGods", "yearPillar", "monthPillar", "dayPillar", "hourPillar"], rule: "bowlType", weight: 1.3 },
    { id: "income-path", titleKey: "concept.moneyBowl.c2.title", purpose: "돈이 들어오는 길을 재성과 식상이 원국 어느 자리에 있는지로 말한다. 없는 별은 없다고 말하고 그 뜻을 풀어 준다.", evidence: ["wealthStar", "outputStar", "starPlaces"] },
    { id: "leak-spot", titleKey: "concept.moneyBowl.c3.title", purpose: "돈이 새는 자리와 습관을 십성 분포와 합충으로 짚고, 막을 행동 하나를 붙인다.", evidence: ["tenGods", "relation", "dayMaster", "dayPower"] },
    { id: "earning-style", titleKey: "concept.moneyBowl.c4.title", purpose: "이 그릇에 맞는 버는 방식을 그릇 모양과 식상, 일간으로 말한다. 직업을 하나로 찍지 않고 일하는 방식으로 말한다.", evidence: ["bowlType", "outputStar", "dayMaster", "dayPower"] },
    { id: "ziwei-wealth", titleKey: "concept.moneyBowl.c5.title", purpose: "자미두수 재백궁의 자리와 별로 재물을 다루는 버릇을 말한다. 주성이 없으면 없다고 말하고 맞은편 궁의 별을 함께 읽는다.", evidence: ["ziweiWealthPalace", "ziweiWealthStars", "ziweiWealthTriad"] },
    { id: "filling-season", titleKey: "concept.moneyBowl.c6.title", purpose: "정해진 그릇이 차는 시기를 대운과 함께 해 이름으로 말한다. 금액이나 수익률은 말하지 않는다.", evidence: ["wealthWindows", "luckCycle"], rule: "wealthWindows", weight: 1.2 },
    { id: "three-years", titleKey: "concept.moneyBowl.c7.title", purpose: "올해와 앞으로 3년을 해마다 한 문단씩 세운으로 말한다. 그릇이 차는 해로 정해진 해는 그대로 따른다.", evidence: ["yearFlow", "wealthWindows"], weight: 1.2 },
    { id: "guard-time", titleKey: "concept.moneyBowl.c8.title", purpose: "정해진 지켜야 할 해를 알려 주고 그 해에 하지 말 일과 할 일을 말한다. 해당하는 해가 없으면 없다고 말한다. 매수·매도·대출을 권하지 않는다.", evidence: ["wealthCautionYears", "relation"], rule: "wealthCautionYears" },
    { id: "action-three", titleKey: "concept.moneyBowl.c9.title", purpose: "오늘부터 할 일 세 가지를 무엇을·언제까지·어떻게 확인 세 칸으로 준다.", evidence: ["bowlType", "wealthWindows"], weight: 0.8 },
  ]),
  preview: Object.freeze({ facts: ["dayMaster"], chapters: 0 }),
  followUps: null,
  seo: Object.freeze({ titleKey: "concept.moneyBowl.seo.title", descriptionKey: "concept.moneyBowl.seo.description" }),
});
