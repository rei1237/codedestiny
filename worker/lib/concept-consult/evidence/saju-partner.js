// 컨셉 상담 사주 근거 — 상대 한 사람의 명식에서 보이는 것. 순수 함수만 둔다(LLM·네트워크·현재 시각 없음).
// 정의서: docs/plans/concept-consult/03-products/crush-reading.md 2절.
// 상대의 성별은 받지 않으므로 성별이 있어야 정해지는 배우자 별은 내지 않는다. 배우자 자리(일지)는 성별과 상관없다.
// 여기서는 글자 수와 자리만 사실로 적는다. 속도의 단계와 판정은 rules/crush-stage.js 가 정한다.
// 상대의 생년월일·이름은 근거에 넣지 않는다.
import { normalizeShinsalChart } from "../../../../lib/saju/natal-core/shinsal/index.mjs";
import {
  STEM_KO, BRANCH_KO, STEM_EL, BRANCH_EL, EL_KO, ELEMENTS, relationOf, tenGod, mainHidden,
} from "../../../../lib/saju/natal-core/tables.mjs";
import { buildSajuCharmEvidence } from "./saju-charm.js";
import { SAJU_LIFE_GROUPS as GROUP } from "./saju-life.js";

export const CONCEPT_SAJU_PARTNER_FIELDS = Object.freeze(["partnerSeat", "partnerPace", "partnerElements", "partnerCharm"]);

const SLOTS = Object.freeze(["year", "month", "day", "hour"]);
const chartOf = (pillars, timeKnown) => normalizeShinsalChart({
  pillars: { ...(pillars || {}), hour: timeKnown ? pillars?.hour : null }, timeUnknown: !timeKnown,
});

/**
 * @param {{ me: object, partner: object, partnerTimeKnown?: boolean }} args 두 사람의 사주 어댑터 결과.
 * @returns {{ facts: object[] }} 명식을 읽지 못하면 빈 묶음.
 */
export function buildSajuPartnerEvidence({ me, partner, partnerTimeKnown = true } = {}) {
  const theirs = chartOf(partner?.pillars, partnerTimeKnown);
  const mine = chartOf(me?.pillars, false);
  if (!theirs.valid || !mine.valid) return { facts: [] };
  const natal = theirs.natal;
  const slots = SLOTS.filter((key) => natal[key]?.stem && natal[key]?.branch);
  const dayStem = natal.day.stem;
  const groupOf = (stem) => GROUP[relationOf(STEM_EL[dayStem], STEM_EL[stem])];
  const timeNote = partnerTimeKnown ? "" : " 태어난 시간을 몰라 시주는 세지 않았습니다.";
  const facts = [];

  // 배우자 자리: 상대가 곁에 두고 편해하는 사람의 결. 일지 본기가 일간에게 어떤 십성인가로 읽는다.
  const seat = mainHidden(natal.day.branch);
  const seatTenGod = tenGod(dayStem, seat);
  facts.push({
    id: "partnerSeat", label: "상대의 배우자 자리(일지)",
    value: `${BRANCH_KO[natal.day.branch]}(${EL_KO[BRANCH_EL[natal.day.branch]]}) · 본기 ${STEM_KO[seat]} ${seatTenGod}`,
    plain: `배우자 자리는 곁에 두고 편해하는 사람의 결을 보는 자리입니다. 상대의 일지 ${BRANCH_KO[natal.day.branch]}에 든 본기(${STEM_KO[seat]})는 상대 일간 ${STEM_KO[dayStem]}에게 ${seatTenGod}(${groupOf(seat)})입니다.`,
    source: "saju.partner.day.branch",
    detail: { branch: BRANCH_KO[natal.day.branch], mainStem: STEM_KO[seat], tenGod: seatTenGod, group: groupOf(seat) },
  });

  // 꺼내는 기운(식상·재성)과 담는 기운(관성·인성). 일간을 뺀 천간과 지지 본기를 한 글자씩 센다.
  const counts = { 비겁: 0, 식상: 0, 재성: 0, 관성: 0, 인성: 0 };
  for (const key of slots) {
    if (key !== "day") counts[groupOf(natal[key].stem)] += 1;
    counts[groupOf(mainHidden(natal[key].branch))] += 1;
  }
  const show = counts.식상 + counts.재성;
  const keep = counts.관성 + counts.인성;
  const monthGroup = groupOf(mainHidden(natal.month.branch));
  facts.push({
    id: "partnerPace", label: "상대가 마음을 꺼내는 속도",
    value: `꺼내는 기운 ${show}글자, 담는 기운 ${keep}글자, 태어난 달의 기운 ${monthGroup}`,
    plain: `식상(표현하는 힘)과 재성(움직여 얻는 힘)은 마음을 밖으로 꺼내는 기운이고, 관성(스스로 다잡는 힘)과 인성(속으로 헤아리는 힘)은 안에 담는 기운입니다. 상대 명식에는 식상 ${counts.식상}, 재성 ${counts.재성}, 관성 ${counts.관성}, 인성 ${counts.인성}, 비겁 ${counts.비겁}글자가 있습니다.${timeNote}`,
    source: "saju.partner.tenGods",
    detail: { show, keep, monthGroup, counts },
  });

  // 상대에게 많은 오행과 없는 오행, 그리고 내 일간의 오행이 상대에게 몇 글자 있는가.
  const elements = Object.fromEntries(ELEMENTS.map((element) => [EL_KO[element], 0]));
  for (const key of slots) {
    elements[EL_KO[STEM_EL[natal[key].stem]]] += 1;
    elements[EL_KO[BRANCH_EL[natal[key].branch]]] += 1;
  }
  const most = Math.max(...Object.values(elements));
  const strong = Object.keys(elements).filter((name) => elements[name] === most);
  const missing = Object.keys(elements).filter((name) => elements[name] === 0);
  const myElement = EL_KO[STEM_EL[mine.natal.day.stem]];
  facts.push({
    id: "partnerElements", label: "상대의 오행과 내 자리",
    value: `많은 기운 ${strong.join("·")}, 없는 기운 ${missing.length ? missing.join("·") : "없음"}, 내 일간의 기운(${myElement})은 상대 명식에 ${elements[myElement]}글자`,
    plain: `상대 명식의 오행은 ${Object.entries(elements).map(([name, count]) => `${name} ${count}`).join(", ")}입니다. 내 일간의 기운(${myElement})은 상대 명식에 ${elements[myElement]}글자 있습니다.${timeNote}`,
    source: "saju.partner.elements",
    detail: { counts: elements, strong, missing, myElement, myElementCount: elements[myElement] },
  });

  // 상대의 도화와 홍염. 계산은 내 도화·홍염과 같은 함수를 쓴다.
  const charm = buildSajuCharmEvidence({ pillars: partner.pillars, timeKnown: partnerTimeKnown }).facts || [];
  const dohwa = charm.find((row) => row.id === "dohwa");
  const hongyeom = charm.find((row) => row.id === "hongyeom");
  if (dohwa && hongyeom) {
    facts.push({
      id: "partnerCharm", label: "상대의 도화와 홍염",
      value: `도화 ${dohwa.value}, 홍염 ${hongyeom.value}`,
      plain: `도화는 여러 사람의 눈길을 끄는 기운이고 홍염은 가까이서 느껴지는 끌림입니다. ${dohwa.plain} ${hongyeom.plain}`,
      source: "saju.partner.shinsal",
      detail: { dohwa: dohwa.detail.found, hongyeom: hongyeom.detail.found },
    });
  }
  return { facts };
}
