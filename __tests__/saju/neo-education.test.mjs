import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../../scripts/lib/load-ts-module.mjs';
import { NEO_EDUCATION_PRODUCT as product, NEO_EDUCATION_SETTINGS as settings, canStartNeoEducationPurchase, resolveNeoEducationOrderAccess } from '../../lib/neo-education/product.mjs';
import { NEO_EDUCATION_CHAPTERS, parseNeoEducationInput, parseNeoEducationResult } from '../../lib/neo-education/contract.mjs';
import { FEATURE_KEY_PRICE_TABLE, getPaidFeatureBillingType } from '../../worker/lib/paid-feature-registry.js';
import { assertFeatureEnabled } from '../../worker/lib/billing-feature-registry.js';
import { resolveProduct } from '../../worker/payments/catalog.js';
const { buildNeoEducationContext, neoEducationPromptContext } = loadTsModule('worker/neo-education/context.ts');
const { calculateScreenSaju } = loadTsModule('worker/yeongnyangi/fortune/saju/runtime.ts');
const profile = { birthDate: '2012-05-17', birthTime: '10:30', calendarType: 'solar', gender: 'female' };
const options = { asOf: '2026-11-29T12:00:00Z', birthTimeCertainty: 'known' };
const input = { profileId: 'child-1', guardianConsentReceiptId: 'consent-1', schoolStage: 'middle', explorationGoal: 'undecided', birthTimeCertainty: 'known' };
const factsOf = snapshot => Object.fromEntries(snapshot.facts.facts.map(f => [f.label, f.value]));

test('registered independently; registry sale flag follows the neo-education sale gate', () => {
  assert.equal(settings.priceKRW, 30000);
  assert.equal(FEATURE_KEY_PRICE_TABLE[product.key].saleEnabled, canStartNeoEducationPurchase());
  assert.equal(getPaidFeatureBillingType(product.key), 'per_use');
  assert.equal(assertFeatureEnabled({ featureKey: product.key })?.code === 'PRODUCT_SALE_DISABLED', !canStartNeoEducationPurchase());
  assert.equal(resolveProduct({ featureKey: product.key }).priceKRW, settings.priceKRW);
  assert.equal(canStartNeoEducationPurchase({ ...settings, newSalesEnabled: false }), false);
  assert.equal(canStartNeoEducationPurchase({ ...settings, priceKRW: 0 }), false);
  assert.ok(resolveProduct({ featureKey: 'neo-operation-room-consultation' }).priceKRW > 0);
});

test('sale closure does not revoke verified saved orders, retry or pending refund', () => {
  const order = { userId: 'parent', featureKey: product.key, hasVerifiedAccess: true, state: 'completed' };
  assert.equal(resolveNeoEducationOrderAccess(order, 'parent').readResult, true);
  assert.equal(resolveNeoEducationOrderAccess(order, 'parent').requestRefundReview, true);
  assert.equal(resolveNeoEducationOrderAccess(order, 'other').readResult, false);
  assert.equal(resolveNeoEducationOrderAccess({ ...order, state: 'failed', retryAllowed: true }, 'parent').retry, true);
  assert.equal(resolveNeoEducationOrderAccess({ ...order, state: 'refund_pending' }, 'parent').settleRefund, true);
  assert.equal(resolveNeoEducationOrderAccess({ ...order, state: 'refunded' }, 'parent').readResult, false);
  assert.equal(resolveNeoEducationOrderAccess({ ...order, hasVerifiedAccess: false }, 'parent').readResult, false);
});

test('input uses profile and verified receipt references; raw child or medical data is rejected', () => {
  assert.deepEqual(parseNeoEducationInput(input), input);
  for (const extra of [{ birthDate: '2012-05-17' }, { name: '아이' }, { school: '학교' }, { diagnosis: 'ADHD' }, { score: 100 }, { guardianConsent: true }, { priceKRW: 1 }]) {
    assert.equal(parseNeoEducationInput({ ...input, ...extra }), null);
  }
  assert.equal(parseNeoEducationInput({ ...input, guardianConsentReceiptId: '' }), null);
});

test('context matches existing engine and carries approved candidates, no raw birth data', () => {
  const snapshot = buildNeoEducationContext(profile, options), facts = factsOf(snapshot);
  const existing = calculateScreenSaju(profile, new Date(options.asOf));
  assert.equal(facts.pillars.day, existing.dayPillar);
  assert.equal(facts.pillars.hour, existing.hourPillar);
  assert.deepEqual(facts.yearlyLuck, JSON.parse(JSON.stringify(existing.yearlyLuck)));
  assert.deepEqual(facts.majorLuck.currentCycle, JSON.parse(JSON.stringify(existing.majorLuck.currentCycle)));
  assert.equal(facts.yongshin.singleFinal, null);
  assert.equal(facts.yongshin.heesin.status, 'not-evaluated');
  const prompt = neoEducationPromptContext(snapshot);
  assert.ok(prompt.engine.natal && prompt.engine.calendar && prompt.engine.natalCoreVersion);
  const serialized = JSON.stringify(prompt);
  for (const field of ['birthDate', 'birthPlace', 'birthCivilYear', 'genderCode', 'profileId', 'guardianConsentReceiptId', 'calculationMeta']) assert.ok(!serialized.includes('"' + field + '"'), field);
  assert.ok(!serialized.includes(profile.birthDate));
  const changed = structuredClone(snapshot); changed.facts.facts[0].value.day = '甲子';
  assert.throws(() => neoEducationPromptContext(changed), /ENGINE_FACT_SNAPSHOT_INVALID/);
});

test('unknown, approximate, missing and explicitly unknown time never create an hour or timed forecast', () => {
  for (const [p, certainty] of [[profile, 'unknown'], [profile, 'approximate'], [{ ...profile, birthTime: undefined }, 'known'], [{ ...profile, birthTimeUnknown: true }, 'known']]) {
    const snapshot = buildNeoEducationContext(p, { ...options, birthTimeCertainty: certainty });
    const facts = factsOf(snapshot);
    assert.equal(facts.pillars.hour, null);
    assert.equal(facts.yongshin.status, 'pending');
    assert.equal(snapshot.facts.timeScope, 'provisional-natal-only');
    for (const field of ['majorLuck', 'yearlyLuck', 'monthlyLuck']) assert.ok(!(field in facts));
    assert.ok(snapshot.facts.limitations.some(line => line.includes('날짜 경계')));
  }
  assert.throws(() => buildNeoEducationContext(profile, { ...options, asOf: 'invalid' }));
});

test('annual context preserves the existing 입춘 boundary instead of switching on January 1', () => {
  const before = factsOf(buildNeoEducationContext(profile, { ...options, asOf: '2026-01-01T03:00:00Z' }));
  const after = factsOf(buildNeoEducationContext(profile, { ...options, asOf: '2026-05-01T03:00:00Z' }));
  assert.equal(before.yearlyLuck[0].year, 2025);
  assert.equal(after.yearlyLuck[0].year, 2026);
  assert.ok(before.monthlyLuck[0].start.year < 2026);
});

test('report contract separates traditional facts from learning sources and rejects scores or invented evidence', () => {
  const result = { schemaVersion: 1, title: product.title, closing: '아이의 반응을 함께 살펴보세요.', limitations: ['전통 해석입니다.'],
    chapters: NEO_EDUCATION_CHAPTERS.map(id => ({ id, title: id, blocks: [{ basis: 'traditional', content: '해석 예시', references: ['fact-1'] }] })) };
  const refs = { factIds: ['fact-1'], learningSourceIds: ['source-1'] };
  assert.ok(parseNeoEducationResult(result, refs));
  assert.equal(parseNeoEducationResult({ ...result, score: 95 }, refs), null);
  assert.equal(parseNeoEducationResult(result, { factIds: [] }), null);
  const mixed = structuredClone(result); mixed.chapters[0].blocks[0].basis = 'learning-information';
  assert.equal(parseNeoEducationResult(mixed, refs), null);
  mixed.chapters[0].blocks[0].references = ['source-1'];
  assert.ok(parseNeoEducationResult(mixed, refs));
});
