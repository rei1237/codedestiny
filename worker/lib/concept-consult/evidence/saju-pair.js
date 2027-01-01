// 컨셉 상담 두 사람 사주 근거 — 일간 관계·오행 생극·같은 자리 지지의 합충형·서로의 십성. 순수 함수만 둔다(LLM·네트워크·현재 시각 없음).
// 정의서: docs/plans/concept-consult/03-products/reunion-reading.md 2절. 엔진은 고치지 않고 정본을 읽기만 한다:
//   · 천간합·충, 육합·충·삼합, 오행 생극, 십성: lib/saju/natal-core/tables.mjs(삼합은 왕지를 낀 두 글자만 반합으로 본다).
//   · 형·자형: worker/lib/saju-shinsal.js getBranchPairRelations(寅巳申·丑戌未·子卯, 자형 辰午酉亥).
// 여기서는 관계를 사실로만 적는다. 점수와 판독은 rules/reunion-verdict.js 가 정한다.
// 상대의 생년월일·이름은 근거에 넣지 않는다(일간·지지 글자와 관계만 남긴다).
import { normalizeShinsalChart } from "../../../../lib/saju/natal-core/shinsal/index.mjs";
import {
  STEM_KO, BRANCH_KO, STEM_EL, EL_KO, GENERATES, CONTROLS, STEM_HAP, STEM_CHUNG,
  BRANCH_LIUHE, BRANCH_CHUNG, SAMHAP, tenGod,
} from "../../../../lib/saju/natal-core/tables.mjs";
import { getBranchPairRelations } from "../../saju-shinsal.js";
import { dayMasterPlain, tenGodsPlain } from "../../../../lib/saju/plain-terms.mjs";

// 이 추출기가 낼 수 있는 근거 id.
export const CONCEPT_SAJU_PAIR_FIELDS = Object.freeze(["pairDayMasters", "pairElementFit", "pairClash", "pairTenGods", "partnerTenGods"]);

const SPOTS = Object.freeze([["day", "일지"], ["month", "월지"], ["year", "연지"], ["hour", "시지"]]);
const SUBJECT = Object.freeze({ 목: "목이", 화: "화가", 토: "토가", 금: "금이", 수: "수가" });
const OBJECT = Object.freeze({ 목: "목을", 화: "화를", 토: "토를", 금: "금을", 수: "수를" });
const textOf = (value) => (typeof value === "string" || typeof value === "number" ? String(value).trim() : "");
const flagsOf = (adapter) => new Set(Array.isArray(adapter?.evidence) ? adapter.evidence : []);
const chartOf = (adapter, timeKnown) => normalizeShinsalChart({
  pillars: { ...(adapter?.pillars || {}), hour: timeKnown ? adapter?.pillars?.hour : null }, timeUnknown: !timeKnown,
});

/** 두 지지(한자)의 관계. 육합·삼합(왕지를 낀 반합)·충·형·자형만 본다. 규칙(contact-windows)도 같은 기준을 쓴다. */
export function branchPairRelations(a, b) {
  if (!BRANCH_KO[a] || !BRANCH_KO[b]) return [];
  const out = [];
  if (BRANCH_LIUHE[a]?.[0] === b) out.push("육합");
  if (a !== b && SAMHAP.some(({ members }) => members.includes(a) && members.includes(b) && [a, b].includes(members[1]))) out.push("삼합");
  if (BRANCH_CHUNG[a] === b) out.push("충");
  for (const name of getBranchPairRelations(a, b)) if (name === "형" || name === "자형") out.push(name);
  return out;
}

// 일간 오행 관계. giver 는 살리거나(생) 누르는(극) 쪽이다.
function elementFit(mine, theirs) {
  if (mine === theirs) return { relation: "비화", giver: null };
  if (GENERATES[mine] === theirs) return { relation: "생", giver: "me" };
  if (GENERATES[theirs] === mine) return { relation: "생", giver: "partner" };
  return { relation: "극", giver: CONTROLS[mine] === theirs ? "me" : "partner" };
}

/**
 * @param {{ me: object, partner: object, meTimeKnown?: boolean, partnerTimeKnown?: boolean }} args
 *   me·partner 는 buildSajuAdapter 결과. 시간을 모르는 쪽이 있으면 시지는 견주지 않는다.
 * @returns {{ engine: "saju", source: string, facts: object[], timing: object[], unknown: string[] }}
 *   명식을 읽을 수 없으면 facts 가 비어 있다(지어내지 않는다).
 */
export function buildSajuPairEvidence({ me, partner, meTimeKnown = true, partnerTimeKnown = false } = {}) {
  const myTime = meTimeKnown === true && !flagsOf(me).has("saju.birth_time_unknown");
  const theirTime = partnerTimeKnown === true && !flagsOf(partner).has("saju.birth_time_unknown");
  const out = {
    engine: "saju", source: `saju-pair:${textOf(me?.source)}:${textOf(partner?.source)}`, facts: [], timing: [],
    unknown: [...(myTime ? [] : ["birthTime"]), ...(theirTime ? [] : ["partnerBirthTime"])],
  };
  const mine = chartOf(me, myTime);
  const theirs = chartOf(partner, theirTime);
  if (!mine.valid || !theirs.valid) return out;

  // 두 일간과 천간합·충.
  const a = mine.natal.day.stem;
  const b = theirs.natal.day.stem;
  const elA = EL_KO[STEM_EL[a]];
  const elB = EL_KO[STEM_EL[b]];
  const stemPair = STEM_HAP[a]?.[0] === b ? "천간합" : STEM_CHUNG[a] === b ? "천간충" : "없음";
  out.facts.push({
    id: "pairDayMasters", label: "두 사람의 일간", value: `나 ${STEM_KO[a]}${elA}, 상대 ${STEM_KO[b]}${elB}`,
    plain: `내 일간은 ${STEM_KO[a]}${elA}, 상대 일간은 ${STEM_KO[b]}${elB}입니다.${stemPair === "없음" ? "" : ` 두 일간은 ${stemPair} 관계입니다.`} 내 쪽: ${dayMasterPlain(a)}. 상대 쪽: ${dayMasterPlain(b)}.`,
    source: "saju.pair.dayMasters",
    detail: { me: STEM_KO[a], partner: STEM_KO[b], meElement: elA, partnerElement: elB, stemPair },
  });

  // 일간 오행의 생·비화·극과 방향.
  const fit = elementFit(STEM_EL[a], STEM_EL[b]);
  const [from, to] = fit.giver === "partner" ? [`상대 ${SUBJECT[elB]}`, `내 ${OBJECT[elA]}`] : [`내 ${SUBJECT[elA]}`, `상대 ${OBJECT[elB]}`];
  out.facts.push({
    id: "pairElementFit", label: "일간 오행의 생극",
    value: fit.relation === "비화" ? `둘 다 ${elA}(비화)` : `${from} ${to} ${fit.relation === "생" ? "살린다(생)" : "누른다(극)"}`,
    source: "saju.pair.elementFit",
    detail: { relation: fit.relation, giver: fit.giver, meElement: elA, partnerElement: elB },
  });

  // 같은 자리 지지끼리의 합·충·형. 시지는 두 사람 모두 시간을 알 때만 견준다.
  const spots = {};
  const lines = [];
  for (const [key, label] of SPOTS) {
    const mineAt = mine.natal[key]?.branch;
    const theirsAt = theirs.natal[key]?.branch;
    if (!mineAt || !theirsAt) continue;
    const relations = branchPairRelations(mineAt, theirsAt);
    spots[key] = { spot: label, me: BRANCH_KO[mineAt], partner: BRANCH_KO[theirsAt], relations };
    if (relations.length) lines.push(`${label} ${BRANCH_KO[mineAt]}·${BRANCH_KO[theirsAt]} ${relations.join("·")}`);
  }
  out.facts.push({
    id: "pairClash", label: "같은 자리 지지의 합·충·형", value: lines.length ? lines.join(", ") : "같은 자리 지지에 합·충·형이 없음",
    plain: `${Object.values(spots).map((row) => `${row.spot}는 나 ${row.me}, 상대 ${row.partner}`).join(" / ")}.${spots.hour ? "" : " 태어난 시간을 모르는 쪽이 있어 시지는 견주지 않았습니다."}`,
    source: "saju.pair.branches",
    detail: spots,
  });

  // 서로의 일간이 상대에게 어떤 십성인가.
  const partnerToMe = tenGod(a, b);
  const meToPartner = tenGod(b, a);
  out.facts.push({
    id: "pairTenGods", label: "서로에게 놓인 십성", value: `나에게 상대는 ${partnerToMe}, 상대에게 나는 ${meToPartner}`,
    plain: tenGodsPlain(`${partnerToMe} ${meToPartner}`),
    source: "saju.pair.tenGods",
    detail: { partnerToMe, meToPartner },
  });

  // 상대의 십성 분포는 어댑터가 실제 계산값으로 만들었을 때(표시가 있을 때)만 낸다.
  const summary = textOf(partner?.tenGodsSummary);
  if (summary && flagsOf(partner).has("saju.tenGods")) {
    out.facts.push({ id: "partnerTenGods", label: "상대의 십성 분포", value: summary, plain: tenGodsPlain(summary) || summary, source: "saju.partner.tenGods" });
  }
  return out;
}
