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

export function catalogItemHref(item, flowV2 = FLOW_V2) {
  if (!item) return '';
  if (flowV2) return `/consultations/${item.id}/`;
  return LEGACY_PRODUCT_HREF[item.id] || `/consultations/${item.id}/`;
}
