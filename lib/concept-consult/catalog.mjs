// 컨셉 상담 정의를 표시 카탈로그 항목으로 펼친다(02-framework.md 4·10절).
// 운영에서는 flags.mjs 의 CONCEPT_LIVE_PRODUCT_IDS 만, 화면 스위치가 켜진 스테이징 빌드에서는 전부 펼친다.
// 홈 그리드는 12칸이 차 있어 homeVisible 은 false 로 둔다(홈 편입은 별도 결정).
import { CONCEPT_CONSULT_SCREENS, CONCEPT_LIVE_PRODUCT_IDS } from './flags.mjs';
import { conceptFeatureKey, listConceptProducts } from './registry.mjs';
import { CONCEPT_TIERS, conceptPriceKRW } from './tiers.mjs';

// 상품 id → 카탈로그 분류. 여기 없는 상품은 펼치지 않는다(fail-closed).
const CONCEPT_CATEGORY = Object.freeze({ 'nine-charm': 'love', 'money-bowl': 'money-work', 'marriage-secret': 'love', 'reunion-reading': 'love', 'saju-tier': 'life-flow', 'crush-reading': 'love', 'slump-reading': 'love', 'noble-and-foe': 'life-flow', 'egypt-oracle': 'tarot' });

export function conceptCatalogItems(all = CONCEPT_CONSULT_SCREENS) {
  return listConceptProducts()
    .filter((product) => all || CONCEPT_LIVE_PRODUCT_IDS.includes(product.id))
    .filter((product) => product.brand === 'ggulggul' && CONCEPT_CATEGORY[product.id] && CONCEPT_TIERS[product.tier])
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

/** 사이트맵에 실을 경로. 운영에서 열려 있고 정의가 seo.indexable 을 켠 상품만이다(아니면 noindex 라 싣지 않는다). */
export function conceptSitemapPaths() {
  return listConceptProducts()
    .filter((product) => CONCEPT_LIVE_PRODUCT_IDS.includes(product.id) && product.seo?.indexable === true)
    .map((product) => `/consultations/${product.id}`);
}
