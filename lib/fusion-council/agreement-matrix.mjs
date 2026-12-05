// 초융합 회의 합의 매트릭스: 영역 6개(시기·관계·마음·일·돈·건강 리듬) × 체계 6개(사주·자미·베딕·숙요·점성·타로).
//
// 칸(cell) 값
//   none     그 체계가 그 영역에 의견을 내지 않았다.
//   neutral  의견은 있으나 stance 가 없거나 adapt 라 찬반을 가르지 않는다(또는 비교할 상대 입장이 없다).
//   agree    영역 결론(conclusion)과 같은 입장.
//   conflict 영역 결론과 반대 입장(advance↔pause). 결론이 없거나(conditional·adapt) 정해지지 않으면 다른 체계 입장과 비교한다.
//
// 영역 판정(resolution)
//   1. 기준 체계(basis) = 그 영역 우선 체계(priority) 가운데 stance 를 낸 체계. 하나도 없으면 stance 를 낸 모든 체계.
//      시기·관계·마음·일의 우선 체계와 결론은 기존 buildFusionEvidenceCrossCheck(fusion-expert-contract.js)를 그대로 불러 얻는다.
//      그 파일의 PRIORITY 는 내보내지 않으므로, 모듈을 읽을 때 같은 함수를 합성 입력으로 한 번 불러 우선 체계를 읽어 온다.
//      돈·건강 리듬은 기존 계약(FUSION_DOMAINS)에 없어 같은 규칙을 이 파일에서 되풀이하고 우선 체계만 여기서 정한다:
//        돈 → 사주·자미(재성·재백궁), 건강 리듬 → 사주·베딕(오행 조후·6/8하우스). 계약 파일은 고치지 않는다.
//   2. 결론 = 기준 체계 입장이 하나면 그 입장, 둘 이상이면 'conditional'.
//   3. 갈림(split) = 결론이 'conditional' 이거나, 기준 체계 의견이 모두 '약'인데 기준 밖 체계가 결론과 반대 입장을 '강'으로 냈을 때.
//   4. 상태(status): none(의견 없음) · unstated(의견은 있으나 stance 없음) · single(stance 가 하나) · resolved · split.
//   한 체계가 같은 영역에 의견을 여러 개 내면 가장 강한 것(강>중>약, 같으면 먼저 온 것)만 칸에 쓴다.
import {
  FUSION_DOMAINS,
  FUSION_SYSTEM_KEYS,
  buildFusionEvidenceCrossCheck,
} from "../../worker/lib/fusion-expert-contract.js";
import { COUNCIL_DOMAINS } from "./opinion-schema.mjs";

const OPPOSITE = { advance: "pause", pause: "advance" };
const STRENGTH_RANK = { 강: 3, 중: 2, 약: 1 };
const PROBE_KEY = "councilProbe";

// buildFusionEvidenceCrossCheck 가 받는 최소 컨텍스트·결과. 체계마다 실제 값이 있는 근거 하나를 둔다.
const SYNTHETIC_CONTEXT = {
  systems: Object.fromEntries(FUSION_SYSTEM_KEYS.map((system) => [system,
    system === "tarot" ? { cards: [{ name: PROBE_KEY }] } : { expertEvidence: { [PROBE_KEY]: PROBE_KEY } }])),
};
const evidenceKeyOf = (system) => (system === "tarot" ? "tarot.cards.0.name" : `${system}.expertEvidence.${PROBE_KEY}`);

function crossCheck(signalsBySystem) {
  const result = {};
  for (const [system, signals] of Object.entries(signalsBySystem)) {
    if (signals.length) result[`${system}Section`] = { signals };
  }
  return buildFusionEvidenceCrossCheck(result, SYNTHETIC_CONTEXT);
}

const signalOf = (system, domain, stance, summary = PROBE_KEY) =>
  ({ domain, stance, period: "current", summary, evidenceKeys: [evidenceKeyOf(system)] });

// 기존 계약의 우선 체계를 합성 입력으로 읽어 온다(모든 체계가 같은 입장 → preferredSystems = 우선 체계).
const LEGACY_PRIORITY = Object.fromEntries(FUSION_DOMAINS.map((domain) => {
  const entry = crossCheck(Object.fromEntries(FUSION_SYSTEM_KEYS.map((system) => [system, [signalOf(system, domain, "adapt")]]))).aligned[0];
  return [domain, entry?.preferredSystems || []];
}));

export const COUNCIL_PRIORITY = Object.freeze({
  ...LEGACY_PRIORITY,
  money: ["saju", "ziwei"],
  health: ["saju", "vedic"],
});

function strongestBySystem(opinions, domain) {
  const picked = new Map();
  for (const opinion of opinions) {
    if (opinion?.domain !== domain || !FUSION_SYSTEM_KEYS.includes(opinion.system)) continue;
    const current = picked.get(opinion.system);
    if (!current || (STRENGTH_RANK[opinion.strength] || 0) > (STRENGTH_RANK[current.strength] || 0)) picked.set(opinion.system, opinion);
  }
  return picked;
}

function resolveDomain(domain, picked) {
  const stanced = [...picked.values()].filter((opinion) => opinion.stance);
  const priority = COUNCIL_PRIORITY[domain];
  let basisSystems;
  let conclusion = null;
  if (stanced.length >= 2 && FUSION_DOMAINS.includes(domain)) {
    const entry = (() => {
      const check = crossCheck(Object.fromEntries(stanced.map((o) => [o.system, [signalOf(o.system, domain, o.stance, o.claim)]])));
      return [...check.aligned, ...check.divergent].find((item) => item.domain === domain);
    })();
    basisSystems = entry.preferredSystems;
    conclusion = entry.conclusion;
  } else if (stanced.length) {
    const preferred = stanced.filter((opinion) => priority.includes(opinion.system));
    const basis = preferred.length ? preferred : stanced;
    const stances = [...new Set(basis.map((opinion) => opinion.stance))];
    basisSystems = basis.map((opinion) => opinion.system);
    conclusion = stances.length === 1 ? stances[0] : "conditional";
  } else {
    basisSystems = [];
  }
  const basis = basisSystems.map((system) => picked.get(system));
  const strongOpposition = Boolean(conclusion && OPPOSITE[conclusion])
    && basis.length > 0 && basis.every((opinion) => opinion.strength === "약")
    && stanced.some((opinion) => !basisSystems.includes(opinion.system) && opinion.strength === "강" && opinion.stance === OPPOSITE[conclusion]);
  const status = !picked.size ? "none" : !stanced.length ? "unstated" : stanced.length === 1 ? "single"
    : conclusion === "conditional" || strongOpposition ? "split" : "resolved";
  return { status, conclusion, basisSystems, prioritySystems: [...priority], splitReason: status !== "split" ? null
    : conclusion === "conditional" ? "기준 체계끼리 입장이 다름" : "기준 체계가 약한데 반대 체계가 강함" };
}

function cellOf(system, picked, conclusion) {
  const opinion = picked.get(system);
  if (!opinion) return "none";
  if (!opinion.stance || opinion.stance === "adapt") return "neutral";
  if (conclusion === "advance" || conclusion === "pause") return opinion.stance === conclusion ? "agree" : "conflict";
  const others = [...picked.values()].filter((other) => other.system !== system && other.stance && other.stance !== "adapt");
  if (others.some((other) => other.stance === OPPOSITE[opinion.stance])) return "conflict";
  return others.some((other) => other.stance === opinion.stance) ? "agree" : "neutral";
}

/**
 * 교정된 의견(normalizeCouncilOpinions().opinions)으로 합의 매트릭스를 만든다.
 * @returns {{ domains: Record<string, { status, conclusion, basisSystems, prioritySystems, splitReason, cells: Record<string, 'agree'|'conflict'|'neutral'|'none'>, opinions: object[] }>, legacyCrossCheck: { aligned: object[], divergent: object[] } }}
 */
export function buildAgreementMatrix(opinions = []) {
  const list = Array.isArray(opinions) ? opinions : [];
  const domains = {};
  const legacySignals = Object.fromEntries(FUSION_SYSTEM_KEYS.map((system) => [system, []]));
  for (const domain of COUNCIL_DOMAINS) {
    const picked = strongestBySystem(list, domain);
    const resolution = resolveDomain(domain, picked);
    domains[domain] = {
      ...resolution,
      cells: Object.fromEntries(FUSION_SYSTEM_KEYS.map((system) => [system, cellOf(system, picked, resolution.conclusion)])),
      opinions: [...picked.values()],
    };
    if (FUSION_DOMAINS.includes(domain)) {
      for (const opinion of picked.values()) {
        if (opinion.stance) legacySignals[opinion.system].push(signalOf(opinion.system, domain, opinion.stance, opinion.claim));
      }
    }
  }
  return { domains, legacyCrossCheck: crossCheck(legacySignals) };
}
