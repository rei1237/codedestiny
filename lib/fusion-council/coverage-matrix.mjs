// 초융합·영냥이 모둠/오마카세 커버리지 매트릭스.
//
// 무엇을 하는가
//   단독 상품(사주·자미·점성·베딕·숙요·타로)의 장 정의에서 "핵심 항목"을 뽑고, 그 항목마다 융합 상품의 어느 장이
//   맡는지 매핑한다. 매핑이 없는 항목, 없는 장을 가리키는 매핑, 그 체계를 다루지 않는 장을 가리키는 매핑은
//   auditCoverage 가 오류로 돌려준다(fail-closed). scripts/verify-fusion-coverage.mjs 가 이 감사를 CI 에서 돌린다.
//
// 항목의 출처(정의를 import 해서 뽑으므로 단독 상품에 장이 늘면 여기에도 자동으로 나타나고, 매핑이 없으면 실패한다)
//   사주   worker/lib/saju-ai-prompt.js SAJU_AI_SECTION_GROUPS 의 장(no)          → saju:ch<no>
//   자미   lib/ziwei/ziwei-ai-chapters.ts ZIWEI_AI_SECTION_ORDER_V2 의 섹션 key     → ziwei:<key>
//   점성   worker/lib/astro-premium-chapters.js ASTRO_PREMIUM_CHAPTERS 의 id       → astrology:<id>
//   베딕   worker/lib/vedic-premium-chapters.js VEDIC_PREMIUM_CHAPTERS 의 id       → vedic:<id>
//   숙요   lib/sukuyo/sukuyo-compat-chapters.ts SUKUYO_COMPAT_SECTION_ORDER_V2 key → sukuyo:<key>
//   타로   worker/lib/tarot-oracle-delivery.js 의 GENERAL 부분(내보내지 않는 상수라 아래 TAROT_ORACLE_PARTS 로
//          옮겨 적었다 — 그 파일은 DB 모델까지 물어 런타임 모듈에서 import 할 수 없다). 원본과 같은지는
//          scripts/verify-fusion-coverage.mjs 와 __tests__/ui/fusion-council-coverage.test.mjs 가 원문을 읽어 대조한다.
//          카드별 자리 해석(card.N)과 카드 짝(pair)은 GENERAL 밖에서 만들어지므로 구조 항목 두 개로 둔다.
//
// 매핑 대상
//   fusion  초융합 v3 장 key. 체계 장(<system>Section)·영역 장(FUSION_DOMAIN_CHAPTERS key)·회의 장(integratedReading 자리,
//           FUSION_COUNCIL_CHAPTER_KEY)·timingAndAction·finalVerdict. 체계 장은 자기 체계 항목만 받을 수 있다.
//   life    영냥이 lifeConsultationManifest(worker/yeongnyangi/fortune/life-consultation.ts) 장. 체계 상대 토큰
//           'structure'·'conditions' 는 life-<system>-structure / -conditions 로, 'transition' 은 life-decade 로,
//           나머지는 life-<토큰>으로 풀린다. 모둠(2체계)과 오마카세(6체계) 모두에 있는 장만 쓴다 — 모둠은 자기 두 체계의
//           항목만 검사한다.
//   exempt  핵심 항목이 아닌 안내·맺음 장. 사유를 적어야 하며, 사라진 항목을 가리키는 면제도 오류다.
import { SAJU_AI_SECTION_GROUPS } from "../../worker/lib/saju-ai-prompt.js";
import { ASTRO_PREMIUM_CHAPTERS } from "../../worker/lib/astro-premium-chapters.js";
import { VEDIC_PREMIUM_CHAPTERS } from "../../worker/lib/vedic-premium-chapters.js";
import { ZIWEI_AI_SECTION_ORDER_V2 } from "../ziwei/ziwei-ai-chapters.ts";
import { SUKUYO_COMPAT_SECTION_ORDER_V2 } from "../sukuyo/sukuyo-compat-chapters.ts";

export const COVERAGE_SYSTEMS = Object.freeze(["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"]);
export const COVERAGE_SYSTEM_LABELS = Object.freeze({
  saju: "사주", ziwei: "자미두수", vedic: "베다점", sukuyo: "숙요점", astrology: "서양 점성술", tarot: "타로",
});

/** 초융합 v3 에서 integratedReading 자리가 회의 장이 된다(결정 기록 1). */
export const FUSION_COUNCIL_CHAPTER_KEY = "integratedReading";

/** worker/lib/tarot-oracle-delivery.js GENERAL 의 [id, 제목] — 원문 대조 테스트가 있다. */
export const TAROT_ORACLE_PARTS = Object.freeze([
  ["coreQuestion", "질문을 해석하는 기준"], ["bigPicture", "전체 배열의 흐름"],
  ["tension", "카드 사이의 긴장과 반대 조건"], ["categoryFocus", "질문 주제에 맞춘 심화 해석"],
  ["caution", "주의점과 현실의 확인 기준"], ["closingLine", "상담을 맺는 조언"],
  ["timeline.now", "현재 국면의 근거"], ["timeline.near", "가까운 흐름의 조건"],
  ["timeline.turning", "변화의 분기점과 확인 신호"],
  ["action.0", "현재 카드의 흐름에 맞는 선택과 그 이유"], ["action.1", "관계나 상황의 변화에 따라 대응이 달라질 조건"],
  ["action.2", "선택을 다시 검토할 기준"],
].map(Object.freeze));
const TAROT_STRUCTURAL_PARTS = Object.freeze([["cards", "카드별 자리 해석"], ["pairs", "카드 짝의 상호작용"]]);

const stripChapterNo = (title) => String(title || "").replace(/^제\s*\d+\s*장\.?\s*/, "").trim();

/** 단독 상품 정의에서 핵심 항목을 뽑는다. id 가 겹치면 정의가 깨진 것이므로 던진다. */
export function coreCoverageItems() {
  const items = [
    ...SAJU_AI_SECTION_GROUPS.flatMap((group) => group.chapters.map((chapter) => ({
      id: `saju:ch${chapter.no}`, system: "saju", title: chapter.title, source: `SAJU_AI_SECTION_GROUPS.${group.key}`,
    }))),
    ...ZIWEI_AI_SECTION_ORDER_V2.map((key) => ({ id: `ziwei:${key}`, system: "ziwei", title: key, source: "ZIWEI_AI_SECTION_ORDER_V2" })),
    ...ASTRO_PREMIUM_CHAPTERS.map((chapter) => ({
      id: `astrology:${chapter.id}`, system: "astrology", title: stripChapterNo(chapter.title), source: "ASTRO_PREMIUM_CHAPTERS",
    })),
    ...VEDIC_PREMIUM_CHAPTERS.map((chapter) => ({
      id: `vedic:${chapter.id}`, system: "vedic", title: stripChapterNo(chapter.title), source: "VEDIC_PREMIUM_CHAPTERS",
    })),
    ...SUKUYO_COMPAT_SECTION_ORDER_V2.map((key) => ({ id: `sukuyo:${key}`, system: "sukuyo", title: key, source: "SUKUYO_COMPAT_SECTION_ORDER_V2" })),
    ...[...TAROT_ORACLE_PARTS, ...TAROT_STRUCTURAL_PARTS].map(([key, title]) => ({ id: `tarot:${key}`, system: "tarot", title, source: "tarot-oracle-delivery GENERAL" })),
  ];
  const seen = new Set();
  for (const item of items) {
    if (seen.has(item.id)) throw new Error(`coverage item id duplicated: ${item.id}`);
    seen.add(item.id);
  }
  return items;
}

const C = FUSION_COUNCIL_CHAPTER_KEY;
const m = (topic, fusion, life) => Object.freeze({ topic, fusion: Object.freeze(fusion), life: Object.freeze(life) });
const exempt = (reason) => Object.freeze({ exempt: reason });

/** 항목 id → 담당 장. 첫 key 가 주 담당 장이다. */
export const COVERAGE_MAP = Object.freeze({
  // ── 사주
  "saju:ch1": m("질문에 대한 명식의 답", ["finalVerdict", "sajuSection"], ["answer"]),
  "saju:ch2": m("일간·월령·강약·격국이 만드는 중심 성향", ["natureSection", "sajuSection"], ["nature", "structure"]),
  "saju:ch3": m("십성 구조와 반복 패턴", ["sajuDepthSection"], ["structure"]),
  "saju:ch4": m("오행 균형·조후", ["sajuDepthSection", "healthSection"], ["structure", "health"]),
  "saju:ch5": m("현재 고민과 명식의 연결", ["sajuSection", C], ["answer"]),
  "saju:ch6": m("일·돈·관계·연애·건강 영역의 명리 근거", ["careerSection", "wealthSection", "loveSection", "relationsSection", "healthSection"], ["work", "money", "relationships", "health"]),
  "saju:ch7": m("대운의 순서와 전환점", ["lifeCycleSection", "timingAndAction"], ["current", "transition"]),
  "saju:ch8": m("세운이 원국·대운을 강화하거나 조정하는 올해 흐름", ["lifeCycleSection", "timingAndAction"], ["current", "roadmap"]),
  "saju:ch9": m("판단이 달라지는 반대 조건과 반복 패턴", ["sajuSection", C], ["conditions", "triggers"]),
  "saju:ch10": m("명리 근거를 살리는 선택과 소모시키는 선택", ["timingAndAction"], ["strength", "priorities"]),
  "saju:ch11": m("실천과 확인 기준", ["timingAndAction"], ["priorities"]),
  "saju:ch12": exempt("맺음말 — 상담을 닫는 한마디로, 명식 근거를 새로 다루는 항목이 아니다"),
  // ── 자미두수
  "ziwei:personality_profile": m("명반이 말하는 타고난 성격", ["natureSection", "ziweiSection"], ["nature"]),
  "ziwei:essence": m("명궁·신궁의 본질", ["ziweiSection", "natureSection"], ["nature", "structure"]),
  "ziwei:core_answer": m("질문에 대한 별궁의 답", ["finalVerdict", "ziweiSection"], ["answer"]),
  "ziwei:reading_guide": exempt("명반 읽는 순서 안내 — 안내문이며 명반 근거 항목이 아니다"),
  "ziwei:structure_core": m("명반의 핵심 구조", ["ziweiSection"], ["structure"]),
  "ziwei:influence_factors": m("흐름을 만드는 영향 요인", ["ziweiSection"], ["structure"]),
  "ziwei:evidence_basis": m("판단 근거가 된 별과 궁", ["ziweiSection"], ["structure"]),
  "ziwei:flow": m("사화의 흐름", ["ziweiDepthSection"], ["structure"]),
  "ziwei:triad_axis": m("삼방사정이 여는 축", ["ziweiDepthSection"], ["structure"]),
  "ziwei:twelve_palaces": m("12궁의 연결 구조", ["ziweiDepthSection"], ["structure"]),
  "ziwei:career": m("관록궁으로 본 일", ["careerSection"], ["work"]),
  "ziwei:wealth": m("재백궁으로 본 재물", ["wealthSection"], ["money"]),
  "ziwei:domain_matrix": m("일·재물 영역의 궁 배치 비교", ["careerSection", "wealthSection"], ["work", "money"]),
  "ziwei:relationship": m("부부궁·교우궁으로 본 인연", ["loveSection", "marriageSection", "relationsSection"], ["relationships"]),
  "ziwei:dayun_now": m("현재 대한", ["lifeCycleSection"], ["current"]),
  "ziwei:timing_strategy": m("대한·유년의 때와 전략", ["lifeCycleSection", "timingAndAction"], ["transition", "roadmap"]),
  "ziwei:caution": m("명반이 경고하는 조건", ["ziweiSection", C], ["conditions"]),
  "ziwei:action_plan": m("명반 근거의 실행 계획", ["timingAndAction"], ["priorities"]),
  "ziwei:prescription": m("명반 근거의 처방", ["timingAndAction", "healthSection"], ["priorities", "recovery"]),
  // ── 서양 점성술
  "astrology:astro_cosmic_summary": m("출생 차트 전체 총론", ["astrologySection", "natureSection"], ["nature", "structure"]),
  "astrology:astro_sun": m("태양 별자리와 자아", ["astrologySection", "natureSection"], ["structure"]),
  "astrology:astro_moon": m("달 별자리와 마음의 구조", ["astrologySection"], ["structure", "emotion"]),
  "astrology:astro_asc_mc": m("상승궁·MC", ["astrologySection"], ["structure"]),
  "astrology:astro_personal_planets": m("개인 행성의 성향과 재능", ["astrologySection"], ["structure", "strength"]),
  "astrology:astro_jupiter_saturn": m("사회·외행성의 성장 과제", ["astrologyDepthSection", "lifeCycleSection"], ["structure", "conditions"]),
  "astrology:astro_houses": m("하우스로 본 인생 영역", ["astrologyDepthSection"], ["structure"]),
  "astrology:astro_aspects": m("어스펙트의 긴장과 재능", ["astrologyDepthSection"], ["conditions"]),
  "astrology:astro_love": m("사랑과 관계의 별자리 코드", ["loveSection", "marriageSection"], ["relationships"]),
  "astrology:astro_career": m("직업과 사회적 성공 방향", ["careerSection"], ["work"]),
  "astrology:astro_timing": m("운의 흐름과 전환점", ["lifeCycleSection", "timingAndAction"], ["current", "transition"]),
  "astrology:astro_master_plan": m("별자리 마스터플랜", ["timingAndAction"], ["priorities"]),
  // ── 베다점
  "vedic:vedic_soul_map": m("베다 차트 전체 총론", ["vedicSection", "natureSection"], ["nature", "structure"]),
  "vedic:vedic_lagna": m("라그나와 인생 설계", ["vedicSection"], ["structure"]),
  "vedic:vedic_moon_nakshatra": m("문 사인과 나크샤트라", ["vedicSection"], ["structure"]),
  "vedic:vedic_sun_self": m("태양과 자아의 방향", ["vedicSection"], ["structure"]),
  "vedic:vedic_planet_talents": m("행성들이 말하는 재능", ["vedicDepthSection"], ["structure", "strength"]),
  "vedic:vedic_bhavas": m("하우스(바바)로 본 인생 영역", ["vedicDepthSection"], ["structure"]),
  "vedic:vedic_career_success": m("직업과 사회적 성공운", ["careerSection"], ["work"]),
  "vedic:vedic_money_flow": m("재물과 풍요의 흐름", ["wealthSection"], ["money"]),
  "vedic:vedic_love_partnership": m("사랑과 배우자운", ["loveSection", "marriageSection"], ["relationships"]),
  "vedic:vedic_dasha_flow": m("다샤로 본 운의 흐름", ["lifeCycleSection", "timingAndAction"], ["current", "transition"]),
  "vedic:vedic_karma_growth": m("라후·케투와 카르마 과제", ["vedicDepthSection"], ["conditions"]),
  "vedic:vedic_master_plan": m("베다 마스터플랜", ["timingAndAction"], ["priorities"]),
  // ── 숙요점
  "sukuyo:twoStars": m("본명숙(두 별)의 본성", ["sukuyoSection"], ["structure"]),
  "sukuyo:overview": m("숙요 관계 총평", ["sukuyoSection", "relationsSection"], ["structure"]),
  "sukuyo:evidence_basis": m("숙요 판단 근거", ["sukuyoSection"], ["structure"]),
  "sukuyo:attraction": m("끌림의 방향", ["loveSection"], ["relationships"]),
  "sukuyo:emotionalDirection": m("마음이 향하는 방향", ["loveSection", "relationsSection"], ["relationships"]),
  "sukuyo:communication": m("소통 방식", ["relationsSection"], ["relationships", "conversation"]),
  "sukuyo:energyFlow": m("기운의 주고받음", ["sukuyoDepthSection", "relationsSection"], ["conditions"]),
  "sukuyo:conflict": m("갈등이 생기는 조건", ["relationsSection"], ["conditions"]),
  "sukuyo:caution": m("숙요가 경고하는 조건", ["sukuyoDepthSection", C], ["conditions"]),
  "sukuyo:karma": m("인연의 뜻", ["marriageSection"], ["partnership"]),
  "sukuyo:mutualGrowth": m("함께 성장하는 방식", ["relationsSection"], ["partnership"]),
  "sukuyo:radiantMoment": m("관계가 빛나는 순간", ["loveSection"], ["relationships"]),
  "sukuyo:domains": m("영역별 협력", ["relationsSection", "careerSection"], ["cooperation"]),
  "sukuyo:outlook": m("관계의 앞으로의 길", ["relationsSection"], ["scenarios"]),
  "sukuyo:closingLetter": exempt("맺음 편지 — 상담을 닫는 글로, 숙요 근거를 새로 다루는 항목이 아니다"),
  // ── 타로
  "tarot:coreQuestion": m("질문을 해석하는 기준", ["tarotSection"], ["answer"]),
  "tarot:bigPicture": m("전체 배열의 흐름", ["tarotSection"], ["structure"]),
  "tarot:tension": m("카드 사이의 긴장과 반대 조건", ["tarotDepthSection", C], ["conditions"]),
  "tarot:categoryFocus": m("질문 주제에 맞춘 심화 해석", ["tarotSection"], ["answer"]),
  "tarot:caution": m("주의점과 현실의 확인 기준", ["tarotDepthSection"], ["conditions"]),
  "tarot:closingLine": exempt("맺음 조언 — 상담을 닫는 문단으로, 카드 근거를 새로 다루는 항목이 아니다"),
  "tarot:timeline.now": m("현재 국면의 근거", ["tarotSection"], ["current"]),
  "tarot:timeline.near": m("가까운 흐름의 조건", ["tarotSection"], ["scenarios"]),
  "tarot:timeline.turning": m("변화의 분기점과 확인 신호", ["tarotSection"], ["signals"]),
  "tarot:action.0": m("카드에 비춰 본 선택과 이유", ["timingAndAction"], ["priorities"]),
  "tarot:action.1": m("상황이 달라질 때의 대응", ["timingAndAction"], ["review"]),
  "tarot:action.2": m("선택을 다시 검토할 기준", ["timingAndAction"], ["signals"]),
  "tarot:cards": m("카드별 자리 해석", ["tarotSection"], ["answer"]),
  "tarot:pairs": m("카드 짝의 상호작용", ["tarotDepthSection"], ["structure"]),
});

/** 영냥이 life 토큰을 매니페스트 장 key 로 푼다. */
export function resolveLifeChapterKey(system, token) {
  if (token === "structure" || token === "conditions") return `life-${system}-${token}`;
  if (token === "transition") return "life-decade";
  return `life-${token}`;
}

const systemOf = (id) => String(id).split(":")[0];

/**
 * 커버리지 감사. 오류 문자열 배열을 돌려준다(빈 배열 = 통과).
 * @param {{ items: Array<{id:string, system:string}>, map?: object,
 *   fusionChapters: Array<{key:string, systems:string[]}>,
 *   lifeProducts: Array<{id:string, systems:string[], chapters:Array<{key:string, systems:string[]}>}> }} input
 */
export function auditCoverage({ items, map = COVERAGE_MAP, fusionChapters, lifeProducts }) {
  const errors = [];
  if (!Array.isArray(items) || !items.length) return ["no core items derived (fail-closed)"];
  if (!Array.isArray(fusionChapters) || !fusionChapters.length) errors.push("no fusion v3 chapters supplied (fail-closed)");
  if (!Array.isArray(lifeProducts) || !lifeProducts.length) errors.push("no yeongnyangi life products supplied (fail-closed)");
  const itemIds = new Set(items.map((item) => item.id));
  for (const id of Object.keys(map)) if (!itemIds.has(id)) errors.push(`stale mapping: ${id} is not a core item any more`);
  for (const system of COVERAGE_SYSTEMS) {
    if (!items.some((item) => item.system === system)) errors.push(`no core items derived for ${system} (fail-closed)`);
  }
  const fusionByKey = new Map((fusionChapters || []).map((chapter) => [chapter.key, chapter]));
  for (const item of items) {
    const row = map[item.id];
    if (!row) { errors.push(`unmapped core item: ${item.id} (${item.title})`); continue; }
    if (row.exempt !== undefined) {
      if (!String(row.exempt).trim()) errors.push(`exemption without reason: ${item.id}`);
      continue;
    }
    if (!String(row.topic || "").trim()) errors.push(`mapping without topic: ${item.id}`);
    if (!row.fusion?.length) errors.push(`no fusion chapter mapped: ${item.id}`);
    if (!row.life?.length) errors.push(`no life chapter mapped: ${item.id}`);
    for (const key of row.fusion || []) {
      const chapter = fusionByKey.get(key);
      if (!chapter) errors.push(`fusion: ${item.id} → ${key} (no such chapter)`);
      else if (!chapter.systems.includes(item.system)) errors.push(`fusion: ${item.id} → ${key} (chapter does not cover ${item.system})`);
    }
    for (const product of lifeProducts || []) {
      if (!product.systems.includes(item.system)) continue;
      const byKey = new Map(product.chapters.map((chapter) => [chapter.key, chapter]));
      for (const token of row.life || []) {
        const key = resolveLifeChapterKey(item.system, token);
        const chapter = byKey.get(key);
        if (!chapter) errors.push(`life ${product.id}: ${item.id} → ${key} (no such chapter)`);
        else if (!(chapter.systems || []).includes(item.system)) errors.push(`life ${product.id}: ${item.id} → ${key} (chapter does not cover ${item.system})`);
      }
    }
  }
  return errors;
}

/** 담당 장에 붙일 반복 금지 원칙. fusion-book.ts applications 의 "정의는 반복하지 않는다"를 융합 전 장으로 넓힌다. */
export const COVERAGE_NO_REPEAT_RULE = "단독 상품의 정의·설명을 그대로 반복하지 않는다. 이 장이 맡은 항목마다 다른 체계와 비교했을 때 새로 보이는 것과, 체계들이 함께 가리키는 합의 결론을 쓴다. 갈리는 부분은 갈린다고 밝힌다.";

/**
 * 한 장이 맡은 핵심 항목. scope 'fusion' 은 초융합 v3 장 key, 'life' 는 영냥이 매니페스트 장 key 를 받는다.
 * systems 를 주면 그 체계 항목만 고른다(모둠은 자기 두 체계).
 */
export function coverageItemsForChapter({ scope, chapterKey, systems = COVERAGE_SYSTEMS, map = COVERAGE_MAP }) {
  if (scope !== "fusion" && scope !== "life") throw new Error(`unknown coverage scope: ${scope}`);
  const rows = [];
  for (const [id, row] of Object.entries(map)) {
    if (row.exempt !== undefined) continue;
    const system = systemOf(id);
    if (!systems.includes(system)) continue;
    const owns = scope === "fusion"
      ? row.fusion.includes(chapterKey)
      : row.life.some((token) => resolveLifeChapterKey(system, token) === chapterKey);
    if (owns) rows.push({ id, system, topic: row.topic });
  }
  return rows;
}

/** 장 focus 에 덧붙일 문장. 맡은 항목이 없으면 빈 문자열이다(아직 실제 프롬프트에는 넣지 않는다 — 3·4단계에서 플래그 뒤에 넣는다). */
export function coverageFocusText(input) {
  const rows = coverageItemsForChapter(input);
  if (!rows.length) return "";
  const bySystem = new Map();
  for (const row of rows) bySystem.set(row.system, [...(bySystem.get(row.system) || []), row.topic]);
  const list = [...bySystem].map(([system, topics]) => `${COVERAGE_SYSTEM_LABELS[system]}(${topics.join("·")})`).join(", ");
  return `이 장이 맡은 단독 상품 핵심 항목: ${list}. ${COVERAGE_NO_REPEAT_RULE}`;
}
