// FLOW_V2 상품 카탈로그 (STEP 1, 2026-12-19 확정 표 — docs/handoff/flow-v2-payment-redesign-2026-12-19.md).
// 표시용 정본일 뿐 가격 정본은 worker/lib/paid-feature-registry.js 다. 가격이 어긋나면 서버가 아니라
// 이 표를 고친다(__tests__/ui/product-catalog.test.mjs 가 불일치 목록을 출력한다).
//
// narrator: 화면 화자 enum(yeoni | yeongnyangi | neo). 세 캐릭터가 아닌 마스터가 진행하는 상품은
// narrator=null 로 두고 host 에 components/fortune/master-profiles.ts 의 마스터 id 를 적는다(추측 금지).
//   신년운세=네오(master-profiles.ts productMasters.newYear, NewYearAiClient.tsx "화자는 네오 한 사람")
//   연애 비책=연이+서한비 공동(productMasters.love) → narrator yeoni, host 'yeoni+seohanbi'
//   마스터 인연의 서=마스터(story-masters.ts codex: solo('master'))
//   사주 궁합=연이(premium/page.tsx "연이가 … 풀어 드려요")
//   인생의 책=윤달(productMasters.lifeBook)
//   흑월의 경고=표지 흑월, 해석 연이와 네오(heukwol/page.tsx metadata)
//   초융합=마스터 5인 합의(productMasters.fusion)
//   작명소=지정 마스터 없음(story-masters.ts "naming intentionally has no invented master")

import { conceptCatalogItems } from '../concept-consult/catalog.mjs';

export const CATALOG_NARRATORS = Object.freeze(['yeoni', 'yeongnyangi', 'neo']);
export const CATALOG_CATEGORIES = Object.freeze(['today', 'love', 'money-work', 'life-flow', 'tarot', 'compatibility']);
export const CATALOG_INPUTS = Object.freeze(['me', 'me+partner', 'me+question']);
export const HOME_VISIBLE_LIMIT = 12;

const k = (id) => ({
  titleKey: `catalog.items.${id}.title`,
  hookKey: `catalog.items.${id}.hook`,
  worldNameKey: `catalog.items.${id}.world`,
});

const home = (sortOrder, id, fields) => Object.freeze({
  id, ...k(id), homeVisible: true, sortOrder, deep: null, host: null, ...fields,
});

// 홈 비노출 상품: 키·URL·보관함은 유지하고 새 화면 그리드에만 안 올린다.
const hidden = (id, fields) => Object.freeze({
  id, titleKey: `catalog.items.${id}.title`, hookKey: null, worldNameKey: null,
  homeVisible: false, sortOrder: 1000, deep: null, host: null, ...fields,
});

const yn = (system, tier, mode) => Object.freeze({ productId: `yeongnyangi-${system}-${tier}`, tier, mode });

export const PRODUCT_CATALOG = Object.freeze([
  home(1, 'new-year-2027', { narrator: 'neo', category: 'life-flow', price: 30000, inputs: 'me',
    legacy: { productId: 'new-year-ai-consultation' } }),
  home(2, 'saju-reading', { narrator: 'yeongnyangi', category: 'life-flow', price: 10000, inputs: 'me',
    deep: Object.freeze({ price: 30000, labelKey: 'catalog.deep.sajuDeep', extraChapters: null, legacy: yn('saju', 'tuna', 'report') }),
    legacy: yn('saju', 'mackerel', 'report') }),
  home(3, 'saju-question', { narrator: 'yeongnyangi', category: 'life-flow', price: 10000, inputs: 'me+question',
    deep: Object.freeze({ price: 30000, labelKey: 'catalog.deep.sajuDeep', extraChapters: null, legacy: yn('saju', 'tuna', 'question') }),
    legacy: yn('saju', 'mackerel', 'question') }),
  home(4, 'tarot-three', { narrator: 'yeoni', category: 'tarot', price: 5000, inputs: 'me+question',
    deep: Object.freeze({ price: 7000, labelKey: 'catalog.deep.tarotFive', extraChapters: null,
      legacy: { productId: 'fortune-tea-house-tarot-five-consultation' } }),
    legacy: { productId: 'fortune-tea-house-tarot-consultation' } }),
  home(5, 'love-now', { narrator: 'yeoni', host: 'yeoni+seohanbi', category: 'love', price: 30000, inputs: 'me',
    legacy: { productId: 'love-secret-ai-consultation' } }),
  home(6, 'love-pattern', { narrator: null, host: 'master', category: 'love', price: 30000, inputs: 'me',
    legacy: { productId: 'master-love-codex' } }),
  home(7, 'compatibility', { narrator: 'yeoni', category: 'compatibility', price: 3000, inputs: 'me+partner',
    deep: Object.freeze({ price: 10000, labelKey: 'catalog.deep.compatPremium', extraChapters: null,
      legacy: { productId: 'saju-compat-premium' } }),
    legacy: { productId: 'saju-compat-light' } }),
  home(8, 'life-golden-map', { narrator: null, host: 'yun', category: 'life-flow', price: 30000, inputs: 'me',
    legacy: { productId: 'life-book-ai-consultation' } }),
  home(9, 'year-caution', { narrator: null, host: 'heukwol', category: 'life-flow', price: 50000, inputs: 'me',
    legacy: { productId: 'heukwol-warning-consultation' } }),
  home(10, 'six-arts-fusion', { narrator: null, host: 'fusion-council', category: 'life-flow', price: 50000, inputs: 'me',
    legacy: { productId: 'fusion-fortune-consultation' } }),
  home(11, 'neo-direct-strategy', { narrator: 'neo', category: 'money-work', price: 30000, inputs: 'me+question',
    legacy: { productId: 'neo-operation-room-consultation' } }),
  // 작명은 이름을 지을 사람 한 명의 프로필로 진행한다(2026-12-19 사용자 결정). inputs 'me' = 그 사람.
  home(12, 'baby-naming', { narrator: null, host: null, category: 'life-flow', price: 30000, inputs: 'me',
    legacy: { productId: 'premium-naming-prompt' } }),

  ...['ziwei', 'sukuyo', 'vedic', 'astrology', 'tarot'].flatMap((system) => [
    hidden(`yeongnyangi-${system}-reading`, { narrator: 'yeongnyangi', category: system === 'tarot' ? 'tarot' : 'life-flow',
      price: 10000, inputs: 'me',
      deep: Object.freeze({ price: 30000, labelKey: 'catalog.deep.sajuDeep', extraChapters: null, legacy: yn(system, 'tuna', 'report') }),
      legacy: yn(system, 'mackerel', 'report') }),
    hidden(`yeongnyangi-${system}-question`, { narrator: 'yeongnyangi', category: system === 'tarot' ? 'tarot' : 'life-flow',
      price: 10000, inputs: 'me+question',
      deep: Object.freeze({ price: 30000, labelKey: 'catalog.deep.sajuDeep', extraChapters: null, legacy: yn(system, 'tuna', 'question') }),
      legacy: yn(system, 'mackerel', 'question') }),
  ]),
  hidden('tea-house-saju', { narrator: 'yeoni', category: 'life-flow', price: 10000, inputs: 'me',
    legacy: { productId: 'fortune-tea-house-saju-consultation' } }),
  hidden('tea-house-saju-joint', { narrator: 'yeoni', category: 'compatibility', price: 15000, inputs: 'me+partner',
    legacy: { productId: 'fortune-tea-house-saju-joint-consultation' } }),
  hidden('tea-house-saju-compat', { narrator: 'yeoni', category: 'compatibility', price: 10000, inputs: 'me+partner',
    legacy: { productId: 'fortune-tea-house-saju-compatibility-consultation' } }),
  hidden('tea-house-sukuyo-compat', { narrator: 'yeoni', category: 'compatibility', price: 10000, inputs: 'me+partner',
    legacy: { productId: 'fortune-tea-house-sukuyo-compatibility-consultation' } }),
  hidden('yeoni-chat', { narrator: 'yeoni', category: 'today', price: 5000, inputs: 'me+question',
    legacy: { productId: 'fortune-chat-consultation' } }),
  hidden('love-codex-compat', { narrator: null, host: 'master', category: 'compatibility', price: 50000, inputs: 'me+partner',
    legacy: { productId: 'master-love-codex-compat' } }),
  hidden('karma-destiny', { narrator: null, category: 'life-flow', price: 30000, inputs: 'me',
    legacy: { productId: 'karma-destiny-ai-consultation' } }),
  hidden('ziwei-deep-pdf', { narrator: null, category: 'life-flow', price: 30000, inputs: 'me',
    legacy: { productId: 'ziwei-deep-pdf' } }),
  hidden('neo-email', { narrator: 'neo', category: 'money-work', price: 30000, inputs: 'me+question',
    legacy: { productId: 'neo-email-consultation' } }),
  hidden('sibyl-dominator', { narrator: null, category: 'life-flow', price: 20000, inputs: 'me',
    legacy: { productId: 'premium-sibyl-dominator' } }),
  // 컨셉 상담(lib/concept-consult). 운영에서 연 상품만 더하고, 스테이징 빌드에서는 전부 더한다.
  ...conceptCatalogItems(),
]);

const BY_ID = new Map(PRODUCT_CATALOG.map((item) => [item.id, item]));

export function getCatalogItem(id) {
  return BY_ID.get(String(id || '')) || null;
}

export function listHomeCatalog() {
  return PRODUCT_CATALOG.filter((item) => item.homeVisible).sort((a, b) => a.sortOrder - b.sortOrder);
}

/** 컨셉 상담 항목. 운영에서는 연 상품만 나온다(lib/concept-consult/flags.mjs). */
export function listConceptCatalog() {
  return PRODUCT_CATALOG.filter((item) => item.concept === true);
}

export function listCatalogByCategory(category) {
  return listHomeCatalog().filter((item) => item.category === category);
}

/** 선택한 깊이의 결제 대상(기존 상품 키·가격). deep 이 없으면 base 로 떨어진다. */
export function resolveCatalogPurchase(item, depth = 'base') {
  if (!item) return null;
  if (depth === 'deep' && item.deep) {
    return { depth: 'deep', price: item.deep.price, legacy: item.deep.legacy || item.legacy };
  }
  return { depth: 'base', price: item.price, legacy: item.legacy };
}
