// 컨셉 상담 근거 묶음 조립. 엔진별 추출기가 모은 근거(parts)를 합치고 결정적 판정 규칙을 돌린다.
// 설계: docs/plans/concept-consult/02-framework.md 5절. 순수 함수만 둔다(LLM·네트워크·현재 시각 없음).
import { engineFactDigest } from "../../engine-fact-snapshot.js";

export const CONCEPT_EVIDENCE_SCHEMA = "concept-evidence-v1";

function fail(message) {
  throw Object.assign(new Error(`concept-evidence: ${message}`), { code: "CONCEPT_EVIDENCE_INVALID" });
}

/**
 * @param {{ product: object, input: object, parts: Array<{ engine: string, source?: string, facts?: object[], timing?: object[], unknown?: string[] }>, rules?: Record<string, Function> }} args
 * rules: 판정 규칙 이름 → 순수 함수({ facts, timing, unknown, input }) → { id, version, value, from }.
 * 규칙은 정의의 장 순서대로 한 번씩 돌고, 서로의 결과를 읽지 못한다.
 */
export function finalizeConceptEvidence({ product, input, parts = [], rules = {} } = {}) {
  if (!product?.id) fail("상품이 없다");
  const facts = [];
  const timing = [];
  const unknown = [];
  const seen = new Set();
  for (const part of parts) {
    for (const [list, rows] of [[facts, part?.facts], [timing, part?.timing]]) {
      for (const row of Array.isArray(rows) ? rows : []) {
        if (!row?.id || seen.has(row.id)) fail(`근거 id ${row?.id || "(없음)"} 가 비었거나 겹친다`);
        seen.add(row.id);
        list.push(row);
      }
    }
    for (const id of Array.isArray(part?.unknown) ? part.unknown : []) if (!unknown.includes(id)) unknown.push(id);
  }

  const derived = [];
  const names = [...new Set((product.chapters || []).map((chapter) => chapter?.rule).filter(Boolean))];
  for (const name of names) {
    const rule = Object.hasOwn(rules, name) ? rules[name] : null;
    if (typeof rule !== "function") fail(`판정 규칙 ${name} 이 등록되지 않았다`);
    const out = rule({ facts, timing, unknown, input });
    if (out?.id !== name || out.value == null) fail(`판정 규칙 ${name} 이 값을 내지 않았다`);
    derived.push({ id: out.id, rule: `${name}@${out.version || 1}`, value: out.value, from: Array.isArray(out.from) ? out.from : [] });
  }

  // 엔진이 하나면 처음 틀과 같은 모양으로 잰다(이미 고정된 실행 기록의 값과 같다).
  const engines = parts.map((part) => ({ engine: String(part?.engine || ""), source: String(part?.source || "") }));
  const engineDigest = engines.length === 1
    ? engineFactDigest({ engine: engines[0].engine, source: engines[0].source, facts, timing })
    : engineFactDigest({ engines, facts, timing });

  return {
    schema: CONCEPT_EVIDENCE_SCHEMA,
    product: product.id,
    inputDigest: engineFactDigest(input || {}),
    engineDigest,
    facts, derived, timing, unknown,
    lifeHistory: null,
  };
}
