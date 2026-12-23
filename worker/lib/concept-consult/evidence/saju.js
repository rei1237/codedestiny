// 컨셉 상담 사주 근거 추출기. 기존 사주 어댑터(buildSajuAdapter) 결과를 읽기만 하고 다시 계산하지 않는다.
// 설계: docs/plans/concept-consult/02-framework.md 5절. 어댑터가 주지 않는 값 가운데 도화·홍염·월운만
// saju-charm.js 가 정본 신살·절기표로 따로 낸다. 그 밖(다른 신살·구조화된 대운)은 내지 않는다.
import { engineFactDigest } from "../../engine-fact-snapshot.js";
import { buildSajuCharmEvidence } from "./saju-charm.js";

export const CONCEPT_EVIDENCE_SCHEMA = "concept-evidence-v1";

// 이 추출기가 낼 수 있는 근거 id. 상품 정의의 chapters[].evidence 는 이 목록(과 판정 규칙 id) 안에서만 고른다.
export const CONCEPT_SAJU_EVIDENCE_FIELDS = Object.freeze([
  "dayMaster", "yearPillar", "monthPillar", "dayPillar", "hourPillar",
  "elementBalance", "tenGods", "season", "relation", "luckFlow",
  "dohwa", "hongyeom", "monthLuck",
]);

const PILLARS = Object.freeze([
  ["yearPillar", "year", "연주"], ["monthPillar", "month", "월주"], ["dayPillar", "day", "일주"], ["hourPillar", "hour", "시주"],
]);
// 어댑터가 실제 계산값으로 만들었을 때만 붙이는 표시(adapterResult.evidence)와 짝을 맞춘다.
// 표시가 없으면 그 요약은 일반 문구이므로 근거로 쓰지 않는다.
const SUMMARIES = Object.freeze([
  ["elementBalance", "오행 분포", "fiveElementsSummary", "saju.fiveElements"],
  ["tenGods", "십성 분포", "tenGodsSummary", "saju.tenGods"],
  ["season", "월지와 계절", "seasonSummary", "saju.season"],
  ["relation", "합충형파해", "relationSummary", "saju.relation"],
]);
// 어댑터가 흐름 값을 못 구했을 때 쓰는 일반 문구의 끝. 이 문구는 근거가 아니다.
const GENERIC_FLOW_END = "에 에너지를 나누어 쓰는 흐름입니다.";

const textOf = (value) => (typeof value === "string" || typeof value === "number" ? String(value).trim() : "");
const pillarText = (value) => textOf(value && typeof value === "object" ? value.ganji : value);

function fail(message) {
  throw Object.assign(new Error(`concept-evidence: ${message}`), { code: "CONCEPT_EVIDENCE_INVALID" });
}

/**
 * @param {{ product: object, input: object, adapterResult: object, rules?: Record<string, Function> }} args
 * rules: 판정 규칙 이름 → 순수 함수({ facts, timing, unknown, input }) → { id, version, value, from }.
 * year: 월운 기준 연도(올해). 없으면 input.targetDate 의 연도를 쓰고, 둘 다 없으면 월운을 내지 않는다(현재 시각을 읽지 않는다).
 */
export function buildSajuConceptEvidence({ product, input, adapterResult, rules = {}, year } = {}) {
  if (!product?.id || !adapterResult || typeof adapterResult !== "object") fail("상품 또는 어댑터 결과가 없다");
  const flags = new Set(Array.isArray(adapterResult.evidence) ? adapterResult.evidence : []);
  const timeKnown = Boolean(input?.hasBirthTime) && !flags.has("saju.birth_time_unknown");
  const facts = [];

  const dayMaster = textOf(adapterResult.dayMaster);
  if (dayMaster) facts.push({ id: "dayMaster", label: "일간", value: dayMaster, source: "saju.dayMaster" });
  for (const [id, key, label] of PILLARS) {
    if (key === "hour" && !timeKnown) continue;
    const value = pillarText(adapterResult.pillars?.[key]);
    if (value) facts.push({ id, label, value, source: `saju.pillars.${key}` });
  }
  for (const [id, label, key, flag] of SUMMARIES) {
    const value = textOf(adapterResult[key]);
    if (value && flags.has(flag)) facts.push({ id, label, value, plain: value, source: flag });
  }

  const timing = [];
  const flow = textOf(adapterResult.currentFlow);
  // 흐름 문구는 기준일에 따라 달라진다. 기준일이 입력에 고정돼 있을 때만 낸다(같은 입력 = 같은 결과).
  if (flow && input?.targetDate && !flow.endsWith(GENERIC_FLOW_END) && !flags.has("saju.authority")) {
    timing.push({ id: "luckFlow", value: flow, from: ["saju.currentFlow"] });
  }

  // 도화·홍염(원국)과 월운(올해·내년). 명식을 읽을 수 없으면 아무것도 붙지 않는다.
  const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(textOf(input?.targetDate)) ? textOf(input.targetDate) : "";
  const baseYear = Number.isInteger(year) ? year : (targetDate ? Number(targetDate.slice(0, 4)) : undefined);
  const charm = buildSajuCharmEvidence({ pillars: adapterResult.pillars, timeKnown, year: baseYear, targetDate: targetDate || undefined });
  facts.push(...charm.facts);
  timing.push(...charm.timing);

  const unknown = timeKnown ? [] : ["birthTime"];
  const derived = [];
  const names = [...new Set((product.chapters || []).map((chapter) => chapter?.rule).filter(Boolean))];
  for (const name of names) {
    const rule = Object.hasOwn(rules, name) ? rules[name] : null;
    if (typeof rule !== "function") fail(`판정 규칙 ${name} 이 등록되지 않았다`);
    const out = rule({ facts, timing, unknown, input });
    if (out?.id !== name || out.value == null) fail(`판정 규칙 ${name} 이 값을 내지 않았다`);
    derived.push({ id: out.id, rule: `${name}@${out.version || 1}`, value: out.value, from: Array.isArray(out.from) ? out.from : [] });
  }

  return {
    schema: CONCEPT_EVIDENCE_SCHEMA,
    product: product.id,
    inputDigest: engineFactDigest(input || {}),
    engineDigest: engineFactDigest({ engine: "saju", source: textOf(adapterResult.source), facts, timing }),
    facts, derived, timing, unknown,
    lifeHistory: null,
  };
}
