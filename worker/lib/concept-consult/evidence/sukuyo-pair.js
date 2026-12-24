// 컨셉 상담 두 사람 숙요 근거 — 본명숙 둘과 그 사이의 상성·거리. 엔진은 고치지 않고 부르기만 한다:
//   · 본명숙: worker/lib/sukuyo-astronomy.js 의 순간 계산 코어(산출법은 natal-mansion.js selectNatalMansionRule 로 고른다).
//   · 상성·거리: worker/lib/sukuyo-ai-calculation.js buildSukuyoAiCompatibility(27수 순행 거리 → 6종 관계와 자리).
// 정의서: docs/plans/concept-consult/03-products/reunion-reading.md 2절((나)안: 타로 대신 숙요 상성).
// loadSukuyoPair 만 엔진을 부르고(비동기), buildSukuyoPairEvidence 는 순수 함수다. 상대의 생년월일은 근거에 넣지 않는다.
import { calculateSukuyoForMoment } from "../../sukuyo-astronomy.js";
import { NATAL_MANSION_META, selectNatalMansionRule } from "../../natal-mansion.js";
import { buildSukuyoAiCompatibility } from "../../sukuyo-ai-calculation.js";

// 이 추출기가 낼 수 있는 근거 id.
export const CONCEPT_SUKUYO_PAIR_FIELDS = Object.freeze(["sukuyoMine", "sukuyoPartner", "sukuyoRelation", "sukuyoDistance"]);
// 본명숙 산출법 스위치(engine-rollout.js NATAL_MANSION_LUNAR_TABLE_V1)에 적는 상품 id.
export const SUKUYO_PAIR_MANSION_ID = "concept-reunion-reading";

function momentOf(person = {}) {
  const [year, month, day] = String(person.birthDate || "").split("-").map(Number);
  if (![year, month, day].every(Number.isInteger)) {
    throw Object.assign(new Error("concept-evidence: 숙요 계산에 쓸 생년월일을 읽을 수 없다"), { code: "CONCEPT_EVIDENCE_INVALID" });
  }
  const time = person.hasBirthTime ? /^([01]?\d|2[0-3]):([0-5]\d)/.exec(String(person.birthTime || "")) : null;
  const place = person.birthPlace || {};
  const lunar = String(person.calendarType || "").toLowerCase().startsWith("lunar");
  return {
    year, month, day, hour: time ? Number(time[1]) : 12, minute: time ? Number(time[2]) : 0,
    latitude: place.latitude, longitude: place.longitude, timezone: place.timezone || "Asia/Seoul",
    calendarType: lunar ? (person.isLeapMonth ? "lunar_leap" : "lunar") : "solar",
    birthTimeKnown: Boolean(time),
  };
}

/**
 * 두 사람의 본명숙 원자료를 엔진에서 받아 온다.
 * @param {object} input 내 프로필(birthDate·birthTime·hasBirthTime·calendarType·isLeapMonth)과 input.partner(같은 모양).
 * @param {{ env?: object, mansionRule?: string|null, calculator?: Function }} options
 *   mansionRule 을 주면 그 값을 쓰고(기록에 고정한 값), 없으면 스위치에서 고른다. calculator 는 테스트 주입용이며 코어와 같은 (env, moment, options) 를 받는다.
 * @returns {Promise<{ me: object, partner: object, mansionRule: string|null, source: string }>}
 */
export async function loadSukuyoPair(input = {}, options = {}) {
  const calculate = options.calculator || calculateSukuyoForMoment;
  const env = options.env || {};
  const mansionRule = options.mansionRule === undefined ? selectNatalMansionRule(options.env, SUKUYO_PAIR_MANSION_ID) : options.mansionRule;
  const calcOptions = { mansionRule };
  const me = await calculate(env, momentOf(input), calcOptions);
  const partner = await calculate(env, momentOf(input.partner), calcOptions);
  return { me, partner, mansionRule, source: `sukuyo-natal:${mansionRule || "moon-longitude"}` };
}

const indexOf = (mansion) => (Number.isInteger(mansion?.index) ? mansion.index : Number.isInteger(mansion?.mansionIdx) ? mansion.mansionIdx : null);
const list = (value) => (Array.isArray(value) ? value.filter((item) => typeof item === "string" && item) : []);

function mansionFact(id, label, who, mansion) {
  const nameKo = String(mansion.nameKo || mansion.name || "");
  const nameHan = String(mansion.nameHan || mansion.mansionCh || "");
  const keywords = list(mansion.keywords);
  return {
    id, label, value: nameHan ? `${nameKo}(${nameHan})` : nameKo,
    plain: `${who} 본명숙은 ${nameKo}${nameHan ? `(${nameHan})` : ""}입니다.${keywords.length ? ` 열쇠말은 ${keywords.join("·")}입니다.` : ""}`,
    source: `sukuyo.natal.${id === "sukuyoMine" ? "me" : "partner"}`,
    detail: { index: indexOf(mansion), nameKo, nameHan, keywords, strengths: list(mansion.strengths), shadows: list(mansion.shadows) },
  };
}

/**
 * @param {{ me: object, partner: object, mansionRule?: string|null, source?: string }} raw loadSukuyoPair 결과.
 * @returns {{ engine: "sukuyo", source: string, facts: object[], timing: object[], unknown: string[] }}
 *   숙 번호를 읽을 수 없으면 facts 가 비어 있다(지어내지 않는다).
 */
export function buildSukuyoPairEvidence({ me, partner, mansionRule = null, source = "" } = {}) {
  const out = { engine: "sukuyo", source: String(source || "sukuyo-natal"), facts: [], timing: [], unknown: [] };
  const mine = indexOf(me);
  const theirs = indexOf(partner);
  if (mine == null || theirs == null || !(me.nameKo || me.name) || !(partner.nameKo || partner.name)) return out;
  // 달 황경으로 세는 옛 산출법은 시각에 따라 숙이 바뀔 수 있다. 월숙표는 날짜로만 정한다.
  if (mansionRule !== NATAL_MANSION_META && partner.birthTimeKnown === false) out.unknown.push("partnerBirthTime");
  let relation;
  try {
    relation = buildSukuyoAiCompatibility({ index: mine }, { index: theirs }, { traditional: true });
  } catch {
    return out;
  }

  out.facts.push(mansionFact("sukuyoMine", "나의 본명숙", "내", me), mansionFact("sukuyoPartner", "상대의 본명숙", "상대", partner));
  out.facts.push({
    id: "sukuyoRelation", label: "숙요 상성", value: `${relation.relationType}(${relation.relationTypeHan})`,
    plain: `내 숙에서 상대 숙까지 순행 ${relation.forwardDistance}칸이며 ${relation.relationType}(${relation.relationTypeHan}) 관계입니다. 나는 ${relation.aRole} 자리, 상대는 ${relation.bRole} 자리에 섭니다.`,
    source: "sukuyo.relation",
    detail: {
      relationType: relation.relationType, relationTypeHan: relation.relationTypeHan,
      myRole: relation.aRole, partnerRole: relation.bRole,
      myRoleGuide: relation.roleActionGuide.meAction, partnerRoleGuide: relation.roleActionGuide.otherAction,
    },
  });
  out.facts.push({
    id: "sukuyoDistance", label: "두 숙 사이의 거리", value: `${relation.distanceLabel}(${relation.shortestDistance}칸)`,
    source: "sukuyo.distance",
    detail: { label: relation.distanceLabel, shortest: relation.shortestDistance, forward: relation.forwardDistance, reverse: relation.reverseDistance },
  });
  return out;
}
