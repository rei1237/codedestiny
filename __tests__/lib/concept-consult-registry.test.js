/** @jest-environment node */
import { readFileSync } from 'node:fs';
import {
  CONCEPT_CONSULT_FLAG, buildConceptRegistry, conceptFeatureKey, getConceptProduct, isConceptSaleOpen,
  listConceptProducts, validateConceptProduct,
} from '../../lib/concept-consult/registry.mjs';
import { CONCEPT_SAJU_EVIDENCE_FIELDS } from '../../worker/lib/concept-consult/evidence/saju.js';
import { CONCEPT_TIERS, QUESTION_CONSULT_PRICE_KRW, conceptPriceKRW } from '../../lib/concept-consult/tiers.mjs';
import { FEATURE_KEY_PRICE_TABLE, isPerUsePaidFeatureKey } from '../../worker/lib/paid-feature-registry.js';
import { assertFeatureEnabled } from '../../worker/lib/billing-feature-registry.js';
import { resolveLegacyProduct } from '../../worker/payments/legacy-pricing.js';
import { createOrder } from '../../worker/payments/orders.js';
import { buildAlternativePaymentRules } from '../../worker/lib/access-control.js';
import { INTENT_PRODUCTS } from '../../worker/payments/consultation-products.js';

// 컨셉 상담 등록소 — 상품 정의 검증은 fail-closed 다.
const options = { evidenceFields: { saju: [...CONCEPT_SAJU_EVIDENCE_FIELDS] }, rules: [] };
const chapter = (index, patch = {}) => ({
  id: `c${index}`, titleKey: `concept.test.c${index}.title`, purpose: `${index}번째 장의 목적`, evidence: ['dayMaster', 'dayPillar'], ...patch,
});
const product = (patch = {}) => ({
  id: 'test-saju', brand: 'ggulggul', master: 'hanbi', nameKey: 'concept.test.name', questionKey: 'concept.test.question',
  engines: ['saju'], tier: 'bite', chapters: [1, 2, 3, 4].map((index) => chapter(index)),
  seo: { titleKey: 'concept.test.seo.title', descriptionKey: 'concept.test.seo.description' }, ...patch,
});
const errors = (patch) => validateConceptProduct(product(patch), options);

test('올바른 정의는 오류가 없다', () => {
  expect(errors()).toEqual([]);
});

test('근거가 1개인 장은 오류다', () => {
  expect(errors({ chapters: [chapter(1, { evidence: ['dayMaster'] }), chapter(2), chapter(3), chapter(4)] }).join('\n')).toContain('근거가 2개 미만');
});

test('추출기가 내지 않는 근거는 오류다', () => {
  expect(errors({ chapters: [chapter(1, { evidence: ['dayMaster', 'peachBlossom'] }), chapter(2), chapter(3), chapter(4)] }).join('\n')).toContain('peachBlossom');
});

test('장 수로 계산한 단계와 정의가 다르면 오류다', () => {
  expect(errors({ tier: 'basic' }).join('\n')).toContain('단계');
});

test('장 id 가 겹치면 오류다', () => {
  expect(errors({ chapters: [chapter(1), chapter(1), chapter(3), chapter(4)] }).join('\n')).toContain('겹친다');
});

test('등록되지 않은 판정 규칙은 오류다', () => {
  expect(errors({ chapters: [chapter(1, { rule: 'missingRule' }), chapter(2), chapter(3), chapter(4)] }).join('\n')).toContain('missingRule');
});

test('등록소는 잘못된 정의와 겹치는 상품 id 에 던진다', () => {
  expect(() => buildConceptRegistry([product({ tier: 'basic' })], options)).toThrow();
  expect(() => buildConceptRegistry([product(), product()], options)).toThrow('겹친다');
  expect(() => buildConceptRegistry([product()], options)).not.toThrow();
});

test('등록 상품은 가격 키와 대응하고 플래그 기본값은 꺼짐이다', () => {
  expect(listConceptProducts().map((item) => item.id)).toEqual(['nine-charm', 'money-bowl', 'marriage-secret', 'reunion-reading', 'success-path', 'saju-tier', 'crush-reading', 'slump-reading', 'noble-and-foe', 'egypt-oracle', 'feng-shui']);
  expect(getConceptProduct('nine-charm')).toMatchObject({ master: 'hanbi', brand: 'ggulggul', tier: 'basic' });
  expect(getConceptProduct('test-saju')).toBeFalsy();
  expect(isConceptSaleOpen({}, 'nine-charm')).toBe(false);
  expect(conceptFeatureKey('test-saju')).toBe('concept-test-saju');
});

test('판매 플래그는 전체 또는 적힌 상품만 열고, 모르는 값은 닫는다', () => {
  const sold = (value) => listConceptProducts().map((item) => item.id).filter((id) => {
    const env = { [CONCEPT_CONSULT_FLAG]: value };
    const open = isConceptSaleOpen(env, id);
    // 화면이 보는 판정과 결제가 보는 판정은 항상 같다.
    expect(assertFeatureEnabled({ featureKey: conceptFeatureKey(id) }, env).ok).toBe(open);
    return open;
  });
  // 판매를 마친 상품은 전체 열림에도, 직접 적어도 열리지 않는다.
  const all = listConceptProducts().filter((item) => !item.retired).map((item) => item.id);
  expect(all).not.toContain('saju-tier');
  expect(sold('concept-saju-tier')).toEqual([]);
  for (const value of ['1', 'true', ' ON ']) expect(sold(value)).toEqual(all);
  expect(sold('concept-money-bowl, concept-nine-charm')).toEqual(['nine-charm', 'money-bowl']);
  expect(sold('1,concept-money-bowl')).toEqual(['money-bowl']);
  expect(sold('concept-feng-shui')).toEqual(['feng-shui']);
  for (const value of [undefined, '', '0', 'false', 'yes', 'money-bowl', 'concept-', 'concept-money', '*']) expect(sold(value)).toEqual([]);
});

test('등록 상품마다 가격 행이 있고 금액은 상품 정의와 같다', () => {
  for (const item of listConceptProducts()) {
    const row = FEATURE_KEY_PRICE_TABLE[conceptFeatureKey(item.id)];
    expect(row).toMatchObject({ amountKRW: conceptPriceKRW(item), saleFlag: CONCEPT_CONSULT_FLAG });
    expect(row.cost * 100).toBe(row.amountKRW);
    expect(isPerUsePaidFeatureKey(conceptFeatureKey(item.id))).toBe(true);
    expect(INTENT_PRODUCTS[conceptFeatureKey(item.id)]).toBe('conceptConsult');
  }
  // 질문형 상담의 기존 단가와 별도로 신탁은 단계 금액, 풍수는 지정 상품 금액을 쓴다.
  expect(QUESTION_CONSULT_PRICE_KRW).toBe(5000);
  const separatePrices = { 'egypt-oracle': CONCEPT_TIERS.basic.amountKRW, 'feng-shui': 20000 };
  for (const item of listConceptProducts()) {
    expect(conceptPriceKRW(item)).toBe(separatePrices[item.id] ?? QUESTION_CONSULT_PRICE_KRW);
  }
});

test('풍수 인테리어는 클라이언트 금액과 무관하게 2만원으로 주문·결제 증빙을 검증한다', () => {
  const featureKey = 'concept-feng-shui';
  const env = { [CONCEPT_CONSULT_FLAG]: featureKey };
  const body = { featureKey, amountKRW: 5000, priceKRW: 5000, cost: 50 };
  expect(resolveLegacyProduct(body, env)).toMatchObject({ featureKey, priceKRW: 20000, priceCoins: 200 });
  expect(buildAlternativePaymentRules('conceptConsult', body).map(({ minCost }) => minCost)).toEqual([200, 200]);
  expect(() => resolveLegacyProduct(body, { [CONCEPT_CONSULT_FLAG]: '0' })).toThrow(expect.objectContaining({ code: 'PRODUCT_SALE_DISABLED' }));
  expect(() => resolveLegacyProduct({ featureKey: 'concept-money-bowl' }, env)).toThrow(expect.objectContaining({ code: 'PRODUCT_SALE_DISABLED' }));
});

test('플래그가 꺼져 있거나 env 를 넘기지 않으면 주문이 만들어지지 않는다', async () => {
  const body = { featureKey: 'concept-nine-charm' };
  for (const env of [undefined, {}, { [CONCEPT_CONSULT_FLAG]: '0' }, { [CONCEPT_CONSULT_FLAG]: 'yes' }]) {
    expect(assertFeatureEnabled(body, env)).toMatchObject({ ok: false, code: 'PRODUCT_SALE_DISABLED' });
    expect(() => resolveLegacyProduct(body, env)).toThrow(expect.objectContaining({ code: 'PRODUCT_SALE_DISABLED' }));
  }
  const on = { [CONCEPT_CONSULT_FLAG]: '1' };
  expect(assertFeatureEnabled(body, on).ok).toBe(true);
  const product = resolveLegacyProduct(body, on);
  expect(product).toMatchObject({ featureKey: 'concept-nine-charm', priceKRW: 5000, priceCoins: 50 });
  // 주문 생성의 마지막 방어선도 같은 판정을 쓴다(DB 에 닿기 전에 던진다).
  await expect(createOrder(null, { userId: '64b7f2a1c3d4e5f601234567', product, idempotencyKey: 'concept-order-0001', env: {} }))
    .rejects.toMatchObject({ code: 'PRODUCT_SALE_DISABLED' });
  // 플래그가 없는 기존 상품은 env 와 무관하게 그대로 팔린다.
  expect(assertFeatureEnabled({ featureKey: 'pet-saju-ai-consultation' }).ok).toBe(true);
});

test('결제 방식 없이 온 구 coin-gate 요청도 판매 목록을 보고 판정한다', () => {
  const source = readFileSync(new URL('../../worker/routes/billing.js', import.meta.url), 'utf8');
  const gate = source.slice(source.indexOf('async function processCoinGateFromPricing('));
  expect(gate).toMatch(/^[^]{0,1200}?assertFeatureEnabled\(pricingResult\.pricing, env\)/);
});

test('결제 확인 규칙은 가격 행이 있는 컨셉 키에만 열린다', () => {
  const rules = buildAlternativePaymentRules('conceptConsult', { featureKey: 'concept-nine-charm' });
  expect(rules.map((rule) => [rule.featureKey, rule.minCost, rule.windowMinutes])).toEqual([['concept-nine-charm', 50, 120], ['coin-gate-per-use', 50, 120]]);
  expect(buildAlternativePaymentRules('conceptConsult', { featureKey: 'concept-unknown' })).toEqual([]);
  expect(buildAlternativePaymentRules('conceptConsult', { featureKey: 'pet-saju-ai-consultation' })).toEqual([]);
  expect(buildAlternativePaymentRules('conceptConsult', {})).toEqual([]);
});
