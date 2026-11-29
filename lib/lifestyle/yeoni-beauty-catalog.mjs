import { RECIPES, recipePath } from './recipes.mjs';

export const BEAUTY_CATALOG_VERSION = 'yeoni-beauty-catalog-v1';
export const BEAUTY_REVIEW = Object.freeze({
  pending: 'source_pending',
  official: 'official_use_verified',
  operator: 'operator_reviewed',
  expert: 'expert_reviewed',
});

const checkedAt = '2026-11-29';
const aadCare = 'https://www.aad.org/public/everyday-care/skin-care-basics/care/';
const source = (id, title, url) => ({ id, title, url, checkedAt });
const evidence = {
  budget: source('aad-budget', 'AAD · Skin care on a budget', aadCare + 'skin-care-budget'),
  wash: source('aad-wash', 'AAD · Face washing 101', aadCare + 'face-washing-101'),
  order: source('aad-order', 'AAD · Should I apply my skin care products in a certain order?', aadCare + 'apply-skin-care-certain-order'),
  test: source('aad-product-check', 'AAD · How to test skin care products', 'https://www.aad.org/public/everyday-care/skin-care-secrets/prevent-skin-problems/test-skin-care-products'),
  fragrance: source('aad-fragrance', 'AAD · Dermatologists’ top tips for relieving dry skin', 'https://www.aad.org/public/everyday-care/skin-care-basics/dry/dermatologists-tips-relieve-dry-skin'),
  gradual: source('aad-gradual', 'AAD · National Healthy Skin Month', 'https://www.aad.org/public/public-health/awareness-campaigns/national-healthy-skin-month'),
  cream: source('cerave-us-cream', 'CeraVe 미국 공식 · Moisturizing Cream', 'https://www.cerave.com/skincare/moisturizers/moisturizing-cream'),
};

const entry = (id, type, title, summary, basis, purpose, limits, steps, sources, extra = {}) => ({
  id, version: 1, type, title, summary,
  classification: { basis, traditional: null },
  use: { purpose, limits, steps },
  sources,
  review: { state: BEAUTY_REVIEW.official, scope: basis, checkedAt },
  ...extra,
});

const skin = [
  entry('morning-water', 'skin_info', '아침에는 가볍게 세안', '물로 가볍게 세안할 수 있어요.', 'AAD 아침 세안 선택지',
    '아침 관리 준비', ['문지르지 않고 가볍게 씻어요.'], ['미지근한 물로 얼굴을 가볍게 씻어요.'], [evidence.budget, evidence.wash]),
  entry('gentle-cleanse', 'skin_info', '부드러운 세안', '이미 사용해 본 순한 세안제를 사용할 때의 기본 방법이에요.', 'AAD 세안 부위와 방법',
    '얼굴 세안', ['이미 사용해 본 순한 세안제에 적용해요.'], ['미지근한 물로 적신 얼굴을 손끝으로 가볍게 씻고 물로 헹궈요.'], [evidence.wash]),
  entry('familiar-moisturizer', 'skin_info', '익숙한 보습 유지', '세안 뒤 익숙한 보습제를 이어서 사용해요.', 'AAD 세안 후 보습 순서',
    '세안 후 보습', ['새 제품의 도입은 따로 진행해요.'], ['이미 사용해 본 보습제를 제품 표시대로 사용해요.'], [evidence.budget, evidence.order]),
  entry('day-protection', 'skin_info', '낮의 자외선 차단', '외출할 때 그늘이나 옷을 활용하고 기존 자외선 차단제 표시를 확인해요.', 'AAD 자외선 보호와 표시 기준',
    '낮의 자외선 보호', ['새 차단제를 처음 얼굴 전체에 사용하기 전에 도입 절차를 확인해요.'], ['익숙한 자외선 차단제는 제품 표시대로 사용하고, 그늘이나 햇빛을 가리는 옷을 함께 활용해요.'], [evidence.budget]),
];

const criteria = [
  entry('label-purpose', 'cosmetic_criteria', '용도와 사용 부위', '보유 제품의 용도와 사용 부위부터 읽어보세요.', 'AAD의 표시 확인과 기본 관리',
    '제품 유형 구분', ['화장품 예산과 상담 상품 가격은 별개예요.'], ['세안제와 보습제는 용도가 다르므로 포장의 사용 부위를 확인해요.'], [evidence.budget]),
  entry('texture-light', 'cosmetic_criteria', '가벼운 제형 비교', '가벼운 사용감이 좋다면 제품이 안내하는 로션 제형을 비교해 보세요.', '제조사 보습 제형 설명',
    '사용감 비교', ['사용감은 피부 타입 판정 기준이 아니에요.'], ['제품 설명의 제형과 사용 부위를 함께 확인해요.'], [evidence.cream]),
  entry('texture-rich', 'cosmetic_criteria', '풍부한 제형 비교', '크림처럼 풍부한 사용감을 설명한 제형을 비교해 보세요.', 'AAD 및 제조사의 크림 제형 설명',
    '사용감 비교', ['기존에 쓰던 제품을 먼저 확인해요.'], ['제품 설명의 제형과 사용 부위를 함께 확인해요.'], [evidence.fragrance, evidence.cream]),
  entry('fragrance-label', 'cosmetic_criteria', '향료 무첨가 표시 확인', '향을 피하고 싶다면 향료 무첨가 표시를 확인해요.', 'AAD의 fragrance-free와 unscented 표시 구분',
    '향 관련 표시 비교', ['향이 느껴지지 않는다는 설명만으로 향료 무첨가를 판단하기는 어려워요.'], ['제품의 표시와 성분표를 함께 확인해요.'], [evidence.test]),
  entry('budget-first', 'cosmetic_criteria', '예산 안에서 비교', '새 제품을 추가하기 전에 보유 제품을 먼저 점검해요.', 'AAD 제품 수와 비용 관리',
    '화장품 지출 조절', ['현재 판매가나 구매 가능성을 확인한 안내는 없어요.'], ['새 제품을 비교한다면 구매 전 실제 가격과 표시를 확인해요.'], [evidence.budget]),
];

const finished = entry('cerave-us-moisturizing-cream', 'finished_product', 'CeraVe Moisturizing Cream', '미국 제조사 페이지에서 확인한 얼굴·몸용 크림 예시예요.',
  '미국 제조사 제품 페이지의 제형·향료·부위·사용 안내', '얼굴과 몸의 보습',
  ['미국 공식 제품 예시예요. 가진 제품의 지역별 포장과 사용 표시를 확인해요.', '새 제품인 경우 도입 순서를 먼저 확인해요.'],
  ['제조사는 얼굴과 몸에 필요할 때 충분히 바르는 방법을 안내해요.'], [evidence.cream],
  { match: { texture: 'rich', fragrance: 'fragrance_free', priceKRW: null } });

const basic = entry('basic-homecare', 'skin_info', '기본 홈케어로 정리', '집에 있는 익숙한 제품으로 세안과 보습을 이어가요.',
  'AAD 간단한 관리와 보유 제품 점검', '추가 구매 없이 기본 관리',
  ['처음 써 보는 제품은 도입 순서를 먼저 확인해요.'], ['새 재료를 섞지 않고 평소 사용하던 제품 설명을 확인해요.'], [evidence.budget]);

const introduction = entry('new-product-introduction', 'skin_info', '새 제품은 하나씩 확인', '현재 루틴은 익숙한 제품으로 이어가고, 새 제품의 확인 기간을 따로 둬요.',
  'AAD 소부위 확인 방법과 점진적 도입 안내', '새 제품 도입 전 사용 반응 확인',
  ['소부위 확인만으로 개인의 안전이나 알레르기 위험이 보장되지는 않아요.'],
  ['새 제품은 한 번에 하나만 골라 포장에 표시된 사용 조건부터 읽어요.',
    'AAD 안내에 따라 팔 안쪽처럼 작은 부위에서 7~10일 동안 하루 두 번 반응을 살펴요. 제품에 표시된 사용 빈도·접촉 시간·세안 방법을 지켜요.',
    '확인 기간에는 새 제품을 아침·저녁 얼굴 루틴에 넣지 않아요. 이상이 없으면 표시를 따라 한 제품씩 도입을 고려하고, 자극이 나타나면 씻어내고 사용을 중단해요.'],
  [evidence.test, evidence.gradual]);

const pending = {
  id: 'diy-review-pending', version: 1, type: 'homecare_recipe', title: '공용 팩 검토 대기',
  summary: '얼굴 적용 조건의 출처가 확인되기 전에는 안내 후보에서 제외해요.',
  classification: { basis: '부위·재료·분량·시간·빈도·세안·보관 근거 미확인', traditional: null },
  use: null, sources: [], review: { state: BEAUTY_REVIEW.pending, scope: '얼굴 사용 근거 미확인', checkedAt: null },
};

export const BEAUTY_THEMES = freezeCatalog({
  wood: { traditional: '목의 전통 오미는 신맛', design: '가볍게 자라는 잎사귀', recipeId: 'lemon-chickpea-salad' },
  fire: { traditional: '화의 전통 오미는 쓴맛', design: '빛이 비치는 저녁', recipeId: 'chicory-chicken-salad' },
  earth: { traditional: '토의 전통 오미는 단맛', design: '편안한 흙빛', recipeId: 'pumpkin-mushroom-risotto' },
  metal: { traditional: '금의 전통 오미는 매운맛', design: '정돈된 은빛', recipeId: 'ginger-scallion-tofu' },
  water: { traditional: '수의 전통 오미는 짠맛', design: '잔잔한 물결', recipeId: 'seaweed-mushroom-soup' },
});

const food = Object.entries(BEAUTY_THEMES).map(([element, theme]) => {
  const recipe = RECIPES.find(item => item.slug === theme.recipeId);
  if (!recipe) throw new Error('BEAUTY_FOOD_RECIPE_MISSING');
  const path = recipePath(recipe);
  const basis = '기존 레시피의 조리·식사용 오미 분류';
  return entry(recipe.slug, 'food_recipe', recipe.name, '기존 서비스에서 볼 수 있는 식사용 레시피예요.', basis,
    '조리와 식사', ['음식 레시피는 피부 사용 안내로 변환하지 않아요.'], ['조리법은 연결된 요리 페이지를 확인해요.'],
    [source('food-' + recipe.slug, recipe.name, 'https://code-destiny.com' + path)],
    { path, classification: { basis, traditional: { element, taste: recipe.taste } } });
});

function freezeCatalog(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freezeCatalog);
    Object.freeze(value);
  }
  return value;
}

export const BEAUTY_CATALOG = freezeCatalog([...skin, ...criteria, finished, basic, introduction, pending, ...food]);

const diyFields = ['area', 'materials', 'amount', 'duration', 'frequency', 'rinse', 'storageOrDisposal'];
const excludedDiy = /레몬|라임|식초|고추|와사비|겨자|후추|생강|매운\s*재료|고농도\s*소금|고염|소금\s*팩|에센셜\s*오일|생약|자외선\s*차단제|lemon|lime|vinegar|chili|pepper|ginger|salt|essential\s*oil|herbal|sunscreen/i;

const hasText = value => typeof value === 'string' && Boolean(value.trim());
const reviewTimestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

function coversCondition(ref, key) {
  if (!hasText(ref?.id) || !hasText(ref.title) || !/^\d{4}-\d{2}-\d{2}$/.test(ref.checkedAt)
    || !Number.isFinite(Date.parse(ref.checkedAt)) || !Array.isArray(ref.covers) || !ref.covers.includes(key)) return false;
  try { return new URL(ref.url).protocol === 'https:'; } catch { return false; }
}

export function canUseBeautyDiy(item) {
  const diy = item?.use?.diy;
  const review = item?.review;
  if (item?.type !== 'homecare_recipe' || !diy || ![BEAUTY_REVIEW.operator, BEAUTY_REVIEW.expert].includes(review?.state)
    || !hasText(review.scope) || !hasText(review.reviewer) || !reviewTimestamp.test(review.reviewedAt)
    || !Number.isFinite(Date.parse(review.reviewedAt)) || !hasText(item.use.purpose)
    || !Array.isArray(item.use.limits) || item.use.limits.length === 0 || !item.use.limits.every(hasText)
    || !Array.isArray(item.use.steps) || item.use.steps.length === 0 || item.use.riskTags?.length
    || !Array.isArray(item.sources)
    || [item.title, item.summary, ...item.use.steps].some(text => !hasText(text) || excludedDiy.test(text))) return false;
  return diyFields.every(key => hasText(diy[key]) && !excludedDiy.test(diy[key])
    && item.sources.some(ref => coversCondition(ref, key)));
}

export function beautyContent(id) {
  return BEAUTY_CATALOG.find(item => item.id === id);
}
