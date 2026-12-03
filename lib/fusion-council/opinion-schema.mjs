// 초융합 회의 의견(opinion) 스키마와 교정.
//
// 의견 모양: { system, domain, claim, evidenceIds[], strength: '강'|'중'|'약', stance?, window? }
//   system   FUSION_SYSTEM_KEYS 중 하나.
//   domain   회의 영역 6개(시기·관계·마음·일·돈·건강 리듬). 한글 이름과 영문 키를 모두 받는다.
//   claim    그 체계가 말하는 한 줄 주장(빈 문자열 불가).
//   evidenceIds 근거 경로. fusionEvidenceReferences·ownFusionEvidencePath·validFusionSignals
//            (worker/lib/fusion-expert-contract.js)의 경로 규칙을 그대로 쓴다 — 자기 체계의 계산된 값만,
//            출생 원본·결제 같은 금지 키는 불가, 경로 끝의 값이 실제로 있어야 한다.
//   strength 강·중·약. 다른 값은 '약'으로 낮춘다(거부 대신 교정).
//   stance   (계획 대비 추가) advance|pause|adapt — 합의 매트릭스가 찬반을 가르려면 필요하다. 한글 별칭(추진·멈춤·조율)도 받는다.
//   window   시기 행 id(timing-concordance.mjs buildTimingRows). 같은 체계의 행만 가리킬 수 있다.
//
// 교정 원칙("거부보다 교정"): 의견 전체를 버리는 것은 system·domain·claim 이 틀렸거나 유효한 근거가 하나도 없을 때뿐이다.
// 틀린 근거 id·window·strength·stance 는 그 칸만 고치거나 뺀다. 버리거나 고친 내용은 issues 에 남긴다.
import {
  FUSION_SYSTEM_KEYS,
  fusionEvidenceReferences,
  ownFusionEvidencePath,
  validFusionSignals,
} from "../../worker/lib/fusion-expert-contract.js";

export const COUNCIL_DOMAINS = ["timing", "relationship", "psychology", "work", "money", "health"];
export const COUNCIL_DOMAIN_LABELS = {
  timing: "시기", relationship: "관계", psychology: "마음", work: "일", money: "돈", health: "건강 리듬",
};
export const OPINION_STRENGTHS = ["강", "중", "약"];
export const OPINION_STANCES = ["advance", "pause", "adapt"];

const DOMAIN_ALIASES = new Map([
  ...COUNCIL_DOMAINS.map((key) => [key, key]),
  ...Object.entries(COUNCIL_DOMAIN_LABELS).map(([key, label]) => [label.replace(/\s+/g, ""), key]),
  ["건강", "health"], ["리듬", "health"], ["재물", "money"], ["금전", "money"], ["심리", "psychology"], ["직업", "work"],
]);
const STANCE_ALIASES = new Map([
  ...OPINION_STANCES.map((key) => [key, key]),
  ["추진", "advance"], ["전진", "advance"], ["멈춤", "pause"], ["보류", "pause"], ["조율", "adapt"], ["조정", "adapt"],
]);

export function councilDomainOf(value) {
  return DOMAIN_ALIASES.get(String(value ?? "").trim().toLowerCase().replace(/\s+/g, "")) || null;
}

function stanceOf(value) {
  return STANCE_ALIASES.get(String(value ?? "").trim().toLowerCase()) || null;
}

/**
 * 근거 id 하나를 그 체계 소유 경로로 맞추고 계약 규칙으로 확인한다. 통과하면 정규화한 경로, 아니면 null.
 * fusionEvidenceReferences 가 내놓는 참조(최상위 근거 키 또는 타로 카드 칸) 아래여야 하고,
 * validFusionSignals 의 경로 검사(소유 체계·금지 키·실제 값 존재)를 통과해야 한다.
 */
export function ownedEvidenceId(id, system, context) {
  if (typeof id !== "string" || !id.trim()) return null;
  const path = ownFusionEvidencePath(id, system, context);
  const references = fusionEvidenceReferences(system, context?.systems?.[system]);
  if (!references.some((ref) => path === ref || path.startsWith(`${ref}.`))) return null;
  const probe = { signals: [{ domain: "timing", stance: "adapt", period: "current", summary: "probe", evidenceKeys: [path] }] };
  return validFusionSignals(probe, system, context) ? path : null;
}

/**
 * 의견 목록을 교정한다.
 * @param {unknown[]} raw 모델·규칙이 낸 의견 목록
 * @param {{ context: { systems: object }, timing?: { rows: object[] } }} env
 *   context 는 초융합 컨텍스트 또는 chart-facts.fusionEvidenceContext 결과, timing 은 buildTimingRows 결과.
 * @returns {{ opinions: object[], issues: Array<{ index: number, field: string, action: 'dropped'|'corrected'|'removed', detail: string }> }}
 */
export function normalizeCouncilOpinions(raw, { context, timing } = {}) {
  const issues = [];
  const opinions = [];
  const rows = new Map((timing?.rows || []).map((row) => [row.id, row]));
  (Array.isArray(raw) ? raw : []).forEach((item, index) => {
    const issue = (field, action, detail) => issues.push({ index, field, action, detail });
    if (!item || typeof item !== "object") return issue("opinion", "dropped", "객체가 아님");
    const system = String(item.system ?? "").trim().toLowerCase();
    if (!FUSION_SYSTEM_KEYS.includes(system)) return issue("system", "dropped", `알 수 없는 체계: ${item.system}`);
    const domain = councilDomainOf(item.domain);
    if (!domain) return issue("domain", "dropped", `알 수 없는 영역: ${item.domain}`);
    const claim = typeof item.claim === "string" ? item.claim.trim() : "";
    if (!claim) return issue("claim", "dropped", "주장이 비어 있음");
    const evidenceIds = [];
    for (const id of Array.isArray(item.evidenceIds) ? item.evidenceIds : []) {
      const owned = ownedEvidenceId(id, system, context);
      if (!owned) issue("evidenceIds", "removed", `근거로 쓸 수 없는 경로: ${id}`);
      else if (!evidenceIds.includes(owned)) evidenceIds.push(owned);
    }
    if (!evidenceIds.length) return issue("evidenceIds", "dropped", "유효한 근거가 없음");
    let strength = String(item.strength ?? "").trim();
    if (!OPINION_STRENGTHS.includes(strength)) {
      issue("strength", "corrected", `'${item.strength}' → '약'`);
      strength = "약";
    }
    const opinion = { system, domain, claim, evidenceIds, strength };
    if (item.stance !== undefined && item.stance !== null && item.stance !== "") {
      const stance = stanceOf(item.stance);
      if (stance) opinion.stance = stance;
      else issue("stance", "removed", `알 수 없는 입장: ${item.stance}`);
    }
    if (item.window !== undefined && item.window !== null && item.window !== "") {
      const row = rows.get(String(item.window));
      if (row && row.system === system) opinion.window = row.id;
      else issue("window", "removed", row ? `다른 체계의 시기 행: ${item.window}` : `없는 시기 행: ${item.window}`);
    }
    opinions.push(opinion);
  });
  return { opinions, issues };
}
