// "뭘 하면 나는 성공할까?" 상담(2027-01-01). 판매를 마친 사주 티어(saju-tier)를 잇는다.
// 정의서: docs/plans/concept-consult/03-products/success-path.md. 순수 데이터만 둔다.
// 태어난 시간을 모르면 사주 세 기둥만으로 답한다(withoutTime 은 그때 쓰는 장 목적이다).
import { QUESTION_CONSULT_PRICE_KRW } from "../tiers.mjs";

export const SUCCESS_PATH_PRODUCT = Object.freeze({
  id: "success-path",
  brand: "ggulggul",
  master: "neo",
  nameKey: "concept.successPath.name",
  questionKey: "concept.successPath.question",
  engines: Object.freeze(["saju", "ziwei"]),
  optionalBirthTime: true,
  tier: "basic",
  amountKRW: QUESTION_CONSULT_PRICE_KRW,
  chapters: Object.freeze([
    { id: "answer", titleKey: "concept.successPath.c1.title", weight: 1.2, rule: "successPath",
      purpose: "첫 문장에 무엇을 하면 성공에 가까워지는지 정해진 길로 딱 잘라 답한다. 이어서 이 길이 맞는 까닭을 둘로 나눠 푼다. 하나는 주력 능력의 근거에 적힌 사주의 힘과 태어난 달의 힘, 다른 하나는 자미두수 명궁과 관록궁이 보여 주는 일하는 방식이다. 두 풀이가 만나는 곳과 서로 채워 주는 곳을 한 번씩 짚고, 이 길로 움직였을 때의 하루 장면을 하나 그린다.",
      withoutTime: "첫 문장에 무엇을 하면 성공에 가까워지는지 정해진 길로 딱 잘라 답한다. 태어난 시간이 없어 사주로 본다고 짧게 밝힌다. 주력 능력의 근거에 적힌 힘과 태어난 달의 힘이 어떻게 이 길을 고르게 했는지 글자로 풀고, 이 길로 움직였을 때의 하루 장면을 하나 그린다.",
      evidence: ["successPath", "dayMaster", "monthPillar", "tenGods", "ziweiSelfPalace", "ziweiCareerPalace", "ziweiCareerStars", "dayPower", "ziweiCareerTriad"] },
    { id: "skill-tree", titleKey: "concept.successPath.c2.title", weight: 1.2,
      purpose: "능력을 나무처럼 순서대로 펼친다. 이미 켜진 주력 능력과 받쳐 주는 능력이 일에서 드러나는 장면을 먼저 보여 준다. 다음으로 아직 잠긴 능력과 그 능력이 없어 겪었을 불편을 말하고, 키울 순서 첫째와 둘째를 왜 그 순서인지와 함께 여는 연습으로 답한다. 잠긴 능력이 없으면 없다고 말하고 키울 순서로 바로 간다.",
      evidence: ["successPath", "elementBalance", "tenGods", "yearPillar", "dayPillar", "hourPillar"] },
    { id: "work", titleKey: "concept.successPath.c3.title", weight: 1.2,
      purpose: "정해진 맞는 일 세 가지와 맞지 않는 자리 두 가지를 하나씩 답한다. 각각 어떤 하루를 보내는 일인지와 왜 맞거나 맞지 않는지를 붙인다. 자미두수 관록궁과 재백궁으로 어떤 역할을 맡고 어떤 방식으로 돈을 벌 때 편한지 덧붙인다. 지금 하는 일을 당장 그만두라고 하지 않고, 지금 자리에서 이 방식을 늘리는 방법을 준다.",
      withoutTime: "정해진 맞는 일 세 가지와 맞지 않는 자리 두 가지를 하나씩 답한다. 각각 어떤 하루를 보내는 일인지와 왜 맞거나 맞지 않는지를 십성으로 붙인다. 지금 하는 일을 당장 그만두라고 하지 않고, 지금 자리에서 이 방식을 늘리는 방법을 준다.",
      evidence: ["successPath", "tenGods", "ziweiCareerPalace", "ziweiCareerStars", "ziweiWealthPalace", "ziweiWealthStars", "starPlaces"] },
    { id: "habit", titleKey: "concept.successPath.c4.title",
      purpose: "성공을 늦추는 버릇 하나를 말하고, 명식의 어떤 모양에서 나오는지 푼다. 나무라지 않고, 그 버릇이 나오기 직전에 알아챌 수 있는 신호 하나와 그때 바꿔 할 행동 하나를 준다.",
      evidence: ["successPath", "relation", "monthPillar", "dayPillar", "dayPower"] },
    { id: "success-years", titleKey: "concept.successPath.c5.title", weight: 1.1, rule: "successWindows",
      purpose: "정해진 성과가 나는 해를 해 이름과 세기로 말한다. 해마다 무엇을 벌이거나 매듭지으면 좋은지 하나씩 다르게 붙이고, 그 전까지는 무엇을 준비할지 말한다. 해당하는 해가 없으면 없다고 말하고 필요한 힘을 생활에서 채우는 방법을 준다.",
      evidence: ["successWindows", "luckPath", "yearFlow", "luckCycle", "successPath"] },
    { id: "action-three", titleKey: "concept.successPath.c6.title", weight: 0.8,
      purpose: "오늘부터 할 일 세 가지를 무엇을·언제까지·어떻게 확인 세 칸으로 준다. 첫째는 주력 능력을 한 번 더 쓰는 일, 둘째는 먼저 키울 능력을 여는 일, 셋째는 버릇을 멈추는 일이다.",
      evidence: ["successPath", "successWindows"] },
  ]),
  preview: Object.freeze({ facts: ["dayMaster"], chapters: 0 }),
  followUps: null,
  seo: Object.freeze({ titleKey: "concept.successPath.seo.title", descriptionKey: "concept.successPath.seo.description" }),
});
