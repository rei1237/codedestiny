// 컨셉 상담 정의를 표시 카탈로그 항목으로 펼친다(02-framework.md 4·10절).
// 홈 그리드는 12칸이 차 있어 homeVisible 은 false 로 둔다(홈 편입은 별도 결정).
import { CONCEPT_CONSULT_SCREENS, PUBLIC_CONCEPT_IDS } from './flags.mjs';
import { conceptFeatureKey, listConceptProducts } from './registry.mjs';
import { CONCEPT_TIERS, conceptPriceKRW } from './tiers.mjs';

// 상품 id → 카탈로그 분류. 여기 없는 상품은 펼치지 않는다(fail-closed). 판매를 마친 상품(retired)도 올리지 않는다.
const CONCEPT_CATEGORY = Object.freeze({ 'nine-charm': 'love', 'money-bowl': 'money-work', 'marriage-secret': 'love', 'reunion-reading': 'love', 'success-path': 'life-flow', 'crush-reading': 'love', 'slump-reading': 'love', 'noble-and-foe': 'life-flow', 'egypt-oracle': 'tarot', 'feng-shui': 'life-flow' });

function visibleProducts(showAll) {
  return listConceptProducts()
    .filter((product) => (showAll || PUBLIC_CONCEPT_IDS.includes(product.id))
      && product.brand === 'ggulggul' && !product.retired && CONCEPT_CATEGORY[product.id] && CONCEPT_TIERS[product.tier]);
}

export function conceptCatalogItems(showAll = CONCEPT_CONSULT_SCREENS) {
  return visibleProducts(showAll)
    .map((product) => Object.freeze({
      id: product.id,
      titleKey: product.nameKey,
      hookKey: product.questionKey,
      worldNameKey: null,
      narrator: null,
      host: product.master,
      category: CONCEPT_CATEGORY[product.id],
      price: conceptPriceKRW(product),
      deep: null,
      inputs: 'me',
      legacy: Object.freeze({ productId: conceptFeatureKey(product.id) }),
      homeVisible: false,
      sortOrder: 1000,
      concept: true,
    }));
}

/** 사이트맵에 실을 경로. 화면이 열려 있고 정의가 seo.indexable 을 켠 상품만이다(아니면 noindex 라 싣지 않는다). */
export function conceptSitemapPaths(showAll = CONCEPT_CONSULT_SCREENS) {
  return visibleProducts(showAll).filter((product) => product.seo?.indexable === true).map((product) => `/consultations/${product.id}`);
}
