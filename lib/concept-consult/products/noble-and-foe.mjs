// 귀인과 악연 상담(2026-12-27 초안. id 는 이름과 무관하게 고정한다).
// 정의서: docs/plans/concept-consult/03-products/noble-and-foe.md. 순수 데이터만 둔다.
// 결제 키는 concept-noble-and-foe 이고 판매 플래그 CONCEPT_CONSULT_V1 뒤에 있다.
import { QUESTION_CONSULT_PRICE_KRW } from "../tiers.mjs";

export const NOBLE_AND_FOE_PRODUCT = Object.freeze({
  id: "noble-and-foe",
  brand: "ggulggul",
  master: "yun",
  nameKey: "concept.nobleAndFoe.name",
  questionKey: "concept.nobleAndFoe.question",
  engines: Object.freeze(["saju", "ziwei"]),
  tier: "basic",
  amountKRW: QUESTION_CONSULT_PRICE_KRW,
  chapters: Object.freeze([
    { id: "helper-shape", titleKey: "concept.nobleAndFoe.c1.title", purpose: "정해진 돕는 사람의 모습을 첫 문장에 말하고, 필요한 기운과 십성으로 왜 그런 사람인지 풀어 준다. 띠·생일·직업으로 찍지 않고 나를 대하는 행동으로 말한다.", evidence: ["nobleType", "nobleStars", "tenGods", "dayMaster", "starPlaces"], rule: "nobleType" },
    { id: "meeting-place", titleKey: "concept.nobleAndFoe.c2.title", purpose: "정해진 만나는 자리를 첫 문장에 말하고, 귀인 신살이 놓인 기둥과 천이궁의 별로 그 자리에서 무엇을 하면 되는지 생활 장면으로 말한다.", evidence: ["nobleType", "nobleStars", "ziweiTravelPalace", "ziweiTravelStars"] },
    { id: "ziwei-people", titleKey: "concept.nobleAndFoe.c3.title", purpose: "자미두수 교우궁의 자리와 별로 내 곁에 모이는 사람들의 결을 말한다. 주성이 없으면 없다고 말하고 맞은편 궁의 별을 함께 읽는다.", evidence: ["ziweiFriendsPalace", "ziweiFriendsStars", "ziweiTravelStars", "ziweiFriendsTriad"] },
    { id: "draining-type", titleKey: "concept.nobleAndFoe.c4.title", purpose: "정해진 지치게 하는 유형을 첫 문장에 말하고, 알아보는 말과 행동, 거리를 두는 문장 하나를 준다. 특정 띠·생일·직업을 악연으로 찍지 않는다.", evidence: ["nobleType", "tenGods", "relation", "ziweiFriendsStars"] },
    { id: "noble-years", titleKey: "concept.nobleAndFoe.c5.title", purpose: "정해진 귀인이 들어오는 해를 해 이름으로 말하고, 그해에 할 일을 붙인다. 해당하는 해가 없으면 없다고 말하고 대운에서 이어지는 도움을 말한다.", evidence: ["nobleWindows", "yearFlow", "luckCycle", "nobleStars"], rule: "nobleWindows" },
    { id: "missed-habit", titleKey: "concept.nobleAndFoe.c6.title", purpose: "정해진 놓치는 버릇을 첫 문장에 말하고, 그 버릇이 나오는 장면과 바꿔 말할 문장 하나를 준다. 나무라지 않고 버릇이 생긴 까닭을 먼저 알아준다.", evidence: ["nobleType", "dayMaster", "elementBalance", "nobleStars", "dayPower"] },
    { id: "action-three", titleKey: "concept.nobleAndFoe.c7.title", purpose: "오늘부터 할 일 세 가지를 무엇을·언제까지·어떻게 확인 세 칸으로 준다.", evidence: ["nobleType", "nobleWindows"], weight: 0.8 },
  ]),
  preview: Object.freeze({ facts: ["dayMaster"], chapters: 0 }),
  followUps: null,
  seo: Object.freeze({ titleKey: "concept.nobleAndFoe.seo.title", descriptionKey: "concept.nobleAndFoe.seo.description" }),
});
