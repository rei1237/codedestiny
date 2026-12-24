// FLOW_V2 STEP 6: 완료된 결과 화면 아래의 "다음에 볼 만한 상담" 한 장.
// 결과 화면의 "다시 상담하기"(새 결제로 가는 버튼)를 대신한다. 같은 상품을 다시 사게 하지 않고,
// 지금 본 고민과 이어지는 다른 상품 하나를 고정 표로 고른다(무작위·개인화 없음 — 같은 결과엔 늘 같은 카드).
import { FLOW_V2 } from '../flow-v2/flags.mjs';
import { getCatalogItem, listHomeCatalog } from './product-catalog.mjs';

// 지금 상품 → 다음 추천. 홈 노출 12개만 대상이다. 바꿀 때는 __tests__/ui/result-next-step.test.mjs 를 함께 본다.
export const RESULT_NEXT_STEP = Object.freeze({
  'new-year-2027': 'year-caution',
  'saju-reading': 'saju-question',
  'saju-question': 'saju-reading',
  'tarot-three': 'saju-question',
  'love-now': 'love-pattern',
  'love-pattern': 'compatibility',
  compatibility: 'love-now',
  'life-golden-map': 'new-year-2027',
  'year-caution': 'new-year-2027',
  'six-arts-fusion': 'life-golden-map',
  'neo-direct-strategy': 'saju-question',
  'baby-naming': 'saju-reading',
});

// FLOW_V2 가 꺼졌을 때 돌아갈 기존 상품 페이지(js/core/service-registry.js 의 href 와 같다).
export const LEGACY_PRODUCT_HREF = Object.freeze({
  'new-year-2027': '/new-year-ai-consultation/',
  'saju-reading': '/yeongnyangi/',
  'saju-question': '/yeongnyangi/',
  'tarot-three': '/fortune-tea-house/',
  'love-now': '/love-secret-ai/',
  'love-pattern': '/master-love-codex/',
  compatibility: '/saju/compatibility/',
  'life-golden-map': '/life-book-ai/',
  'year-caution': '/heukwol/',
  'six-arts-fusion': '/fusion-fortune/',
  'neo-direct-strategy': '/neo-operation-room/',
  'baby-naming': '/naming-ai/',
});

/** 지금 상품을 뺀 추천 상품 하나. 표에 없으면 홈 순서에서 지금 상품이 아닌 첫 상품. */
export function pickNextCatalogItem(currentId) {
  const current = String(currentId || '');
  const mapped = getCatalogItem(RESULT_NEXT_STEP[current]);
  if (mapped && mapped.id !== current && mapped.homeVisible) return mapped;
  return listHomeCatalog().find((item) => item.id !== current) || null;
}

// ── 규칙 기반 추천 설정(한 곳) ────────────────────────────────────────────────
// 무작위·LLM·인기순을 쓰지 않는다. 같은 입력(지금 상품·본 상품·닫은 상품·고른 고민)엔 늘 같은 카드다.
// 이유 문구는 public/i18n/ko/catalog.json 의 catalog.nextStep.reasons.<reasonKey> 에 둔다.
const cand = (id, reasonKey) => Object.freeze({ id, reasonKey });

/** 상품별 후보(순서 있음). 첫 후보는 RESULT_NEXT_STEP 의 1:1 값과 같아야 한다(테스트가 지킨다). */
export const RESULT_NEXT_CANDIDATES = Object.freeze({
  'new-year-2027': Object.freeze([cand('year-caution', 'yearCaution'), cand('neo-direct-strategy', 'directPlan'), cand('love-now', 'loveNow'), cand('life-golden-map', 'goldenMap')]),
  'saju-reading': Object.freeze([cand('saju-question', 'askOne'), cand('new-year-2027', 'yearFlow'), cand('love-now', 'loveNow'), cand('neo-direct-strategy', 'directPlan')]),
  'saju-question': Object.freeze([cand('saju-reading', 'wholeChart'), cand('new-year-2027', 'yearFlow'), cand('love-now', 'loveNow'), cand('neo-direct-strategy', 'directPlan')]),
  'tarot-three': Object.freeze([cand('saju-question', 'askOne'), cand('love-now', 'loveNow'), cand('neo-direct-strategy', 'directPlan'), cand('new-year-2027', 'yearFlow')]),
  'love-now': Object.freeze([cand('love-pattern', 'lovePattern'), cand('compatibility', 'pairMatch'), cand('saju-question', 'askOne')]),
  'love-pattern': Object.freeze([cand('compatibility', 'pairMatch'), cand('love-now', 'loveNow'), cand('saju-reading', 'wholeChart')]),
  compatibility: Object.freeze([cand('love-now', 'loveNow'), cand('love-pattern', 'lovePattern'), cand('saju-question', 'askOne')]),
  'life-golden-map': Object.freeze([cand('new-year-2027', 'yearFlow'), cand('year-caution', 'yearCaution'), cand('neo-direct-strategy', 'directPlan')]),
  'year-caution': Object.freeze([cand('new-year-2027', 'yearFlow'), cand('neo-direct-strategy', 'directPlan'), cand('life-golden-map', 'goldenMap')]),
  'six-arts-fusion': Object.freeze([cand('life-golden-map', 'goldenMap'), cand('new-year-2027', 'yearFlow'), cand('neo-direct-strategy', 'directPlan'), cand('love-now', 'loveNow')]),
  'neo-direct-strategy': Object.freeze([cand('saju-question', 'askOne'), cand('new-year-2027', 'yearFlow'), cand('life-golden-map', 'goldenMap')]),
  'baby-naming': Object.freeze([cand('saju-reading', 'wholeChart'), cand('new-year-2027', 'yearFlow'), cand('life-golden-map', 'goldenMap')]),
});

/** 홈에서 고른 고민(lib/marketing/home-concerns.mjs 의 id) → 그 고민을 다루는 상품. */
export const RESULT_NEXT_CONCERN_PRODUCTS = Object.freeze({
  love: Object.freeze(['love-now', 'love-pattern', 'compatibility']),
  reunion: Object.freeze(['love-now', 'love-pattern']),
  money: Object.freeze(['neo-direct-strategy']),
  job: Object.freeze(['neo-direct-strategy']),
  year: Object.freeze(['new-year-2027', 'year-caution']),
});

/** 고민과 맞아서 고른 카드의 이유 키. */
export const RESULT_NEXT_CONCERN_REASON = Object.freeze({
  love: 'concernLove', reunion: 'concernReunion', money: 'concernMoney', job: 'concernJob', year: 'concernYear',
});

/** 후보가 모두 빠져 홈 순서로 고른 카드의 이유 키. */
export const RESULT_NEXT_DEFAULT_REASON = 'default';

const idSet = (ids) => new Set((Array.isArray(ids) ? ids : []).map((id) => String(id || '')).filter(Boolean));

/**
 * 규칙: ① 지금 상품 제외 → ② 이미 본 상품·닫은 상품 제외 → ③ 고른 고민과 맞는 후보 우선 → ④ 없으면 남은 첫 후보
 * → ⑤ 후보가 하나도 안 남으면 홈 순서에서 ①② 를 통과한 첫 상품 → ⑥ 그것도 없으면 null.
 * 옵션 없이 부르면 pickNextCatalogItem(currentId) 와 같은 상품이 나온다.
 */
export function pickNextRecommendation(currentId, { seenIds = [], concern = '', dismissedIds = [] } = {}) {
  const current = String(currentId || '');
  const excluded = new Set([current, ...idSet(seenIds), ...idSet(dismissedIds)]);
  const candidates = (RESULT_NEXT_CANDIDATES[current] || [])
    .map((entry) => ({ item: getCatalogItem(entry.id), reasonKey: entry.reasonKey }))
    .filter(({ item }) => item && item.homeVisible && !excluded.has(item.id));
  const concernKey = typeof concern === 'string' ? concern.trim() : '';
  const concernProducts = Object.hasOwn(RESULT_NEXT_CONCERN_PRODUCTS, concernKey) ? RESULT_NEXT_CONCERN_PRODUCTS[concernKey] : [];
  const matched = candidates.find(({ item }) => concernProducts.includes(item.id));
  if (matched) return { item: matched.item, reasonKey: RESULT_NEXT_CONCERN_REASON[concernKey] };
  if (candidates.length) return candidates[0];
  const fallback = listHomeCatalog().find((item) => !excluded.has(item.id));
  return fallback ? { item: fallback, reasonKey: RESULT_NEXT_DEFAULT_REASON } : null;
}

export function catalogItemHref(item, flowV2 = FLOW_V2) {
  if (!item) return '';
  if (flowV2) return `/consultations/${item.id}/`;
  return LEGACY_PRODUCT_HREF[item.id] || `/consultations/${item.id}/`;
}
