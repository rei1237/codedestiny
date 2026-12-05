// 초융합 회의·영냥이 정확도 근거층이 받는 차트 입력을 한 모양으로 맞춘다.
//
// 받는 모양 세 가지(계산은 다시 하지 않는다. 이미 계산된 값만 읽는다):
//   1. 초융합 어댑터 결과(worker/lib/guardian-fortune/adapters/*.js, fusionExpert:true) — `{ expertEvidence: {...} }`
//      타로는 `{ cards: [...] }`. 초융합 컨텍스트 `{ systems: { saju: {...}, ... } }` 는 chartsFromFusionContext 로 푼다.
//   2. 영냥이 DomainContext(worker/yeongnyangi/fortune/shared/domain.ts context()) — `{ domain, facts: [{ label, value }] }`
//   3. 엔진 원본(calculateLifeBookAiSaju·calculateZiweiAiChart·calculateVedicAiChart 반환값) — 그대로 읽는다.
//
// 근거 경로는 어느 모양이든 초융합과 같은 `체계.expertEvidence.키...` 로 쓴다. 그래야 fusionEvidenceReferences
// (worker/lib/fusion-expert-contract.js)의 경로 규칙을 그대로 재사용할 수 있다.
import { FUSION_SYSTEM_KEYS } from "../../worker/lib/fusion-expert-contract.js";

// 출생 원본이 들어 있는 메타는 근거로 노출하지 않는다(fusionEvidenceReferences 의 금지 키와 같은 취지).
const PRIVATE_FACT_KEYS = new Set(["calculationMeta"]);

/** 한 체계의 차트 입력을 근거 객체(expertEvidence 와 같은 꼴)로 바꾼다. 읽을 수 없으면 null. */
export function chartFacts(chart) {
  if (!chart || typeof chart !== "object") return null;
  let facts;
  if (Array.isArray(chart.facts)) {
    facts = Object.fromEntries(chart.facts.filter((fact) => fact && typeof fact.label === "string").map((fact) => [fact.label, fact.value]));
  } else if (chart.expertEvidence && typeof chart.expertEvidence === "object") {
    facts = { ...chart.expertEvidence };
  } else {
    facts = { ...chart };
  }
  for (const key of PRIVATE_FACT_KEYS) delete facts[key];
  return facts;
}

/** 초융합 컨텍스트(`context.systems`)를 체계별 차트 입력 맵으로 푼다. */
export function chartsFromFusionContext(context) {
  const systems = context?.systems;
  if (!systems || typeof systems !== "object") return {};
  return Object.fromEntries(FUSION_SYSTEM_KEYS.filter((system) => systems[system]).map((system) => [system, systems[system]]));
}

/**
 * 체계별 차트 입력 맵을 근거 검증용 컨텍스트(`{ systems: { saju: { expertEvidence } , tarot: { cards } } }`)로 만든다.
 * 초융합 컨텍스트를 그대로 갖고 있으면 그것을 쓰면 되고, 영냥이·엔진 원본일 때 이것으로 같은 꼴을 만든다.
 */
export function fusionEvidenceContext(charts = {}) {
  const systems = {};
  for (const system of FUSION_SYSTEM_KEYS) {
    const chart = charts?.[system];
    if (!chart) continue;
    if (system === "tarot") {
      const cards = Array.isArray(chart.cards) ? chart.cards : chartFacts(chart)?.cards;
      if (Array.isArray(cards)) systems.tarot = { cards };
      continue;
    }
    const facts = chartFacts(chart);
    if (facts) systems[system] = { expertEvidence: facts };
  }
  return { systems };
}
