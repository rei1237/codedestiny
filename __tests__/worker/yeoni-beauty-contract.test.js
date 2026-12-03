/** @jest-environment node */
import {
  buildYeoniBeautyAiInput,
  canStartYeoniBeautyPurchase,
  isYeoniBeautyResult,
  parseYeoniBeautyInput,
  resolveYeoniBeautyOrderAccess,
  resolveYeoniBeautyTheme,
  YEONI_BEAUTY_GENERATION_RULE,
  YEONI_BEAUTY_PRODUCT,
} from '../../lib/lifestyle/yeoni-beauty-contract.mjs';
import { resolveYeoniBeautySaleTerms, YEONI_BEAUTY_SALE_TERMS } from '../../lib/lifestyle/yeoni-beauty-sale.mjs';
import { YEONI_BEAUTY_POLICY } from '../../lib/lifestyle/yeoni-beauty-policy.mjs';

const preferences = {
  profileId: 'mock-profile',
  goal: 'moisturizing',
  texturePreference: 'light',
  fragrancePreference: 'fragrance_free',
  budgetKRW: 0,
  routineMinutes: 5,
};

const analysis = {
  status: 'candidates',
  usefulCandidates: ['wood', 'water'],
  calculationVersion: 'mock-saju-v1',
};
const theme = resolveYeoniBeautyTheme(analysis);
const candidateIds = ['routine-mock', 'alternative-mock'];
const result = {
  version: 1,
  summary: '가상 요약',
  theme: { ...theme, explanation: '문화적 오행 해설 예시' },
  routine: [{ candidateId: candidateIds[0], guidance: '관리 순서 예시' }],
  selectionCriteria: ['제품 선택 기준 예시'],
  precautions: ['제품 표시 확인'],
  alternative: { candidateId: candidateIds[1], guidance: '기본 관리 예시' },
  contentVersion: 'mock-content-v1',
};

test('new purchases open only with an explicit flag and a positive price', () => {
  // 2026-12-03 operator decision: the v5 aura edition is on sale.
  expect(YEONI_BEAUTY_PRODUCT).toMatchObject({
    master: 'yeoni',
    path: '/yeoni-beauty/',
    publicEntryEnabled: true,
    newSalesEnabled: true,
    priceKRW: 10000,
  });
  expect(canStartYeoniBeautyPurchase()).toBe(true);
  expect(canStartYeoniBeautyPurchase({ ...YEONI_BEAUTY_PRODUCT, newSalesEnabled: false })).toBe(false);
  expect(canStartYeoniBeautyPurchase({ newSalesEnabled: true, priceKRW: null })).toBe(false);
  expect(canStartYeoniBeautyPurchase({ newSalesEnabled: true, priceKRW: 0 })).toBe(false);
  expect(canStartYeoniBeautyPurchase({ publicEntryEnabled: true, priceKRW: 1 })).toBe(false);
  expect(canStartYeoniBeautyPurchase({ newSalesEnabled: true, publicEntryEnabled: false, priceKRW: 1 })).toBe(true);
});

test('the new sales pause leaves verified owner orders serviceable', () => {
  const base = { userId: 'owner', featureKey: YEONI_BEAUTY_PRODUCT.key, hasVerifiedAccess: true };
  expect(canStartYeoniBeautyPurchase({ ...YEONI_BEAUTY_PRODUCT, newSalesEnabled: false })).toBe(false);
  expect(resolveYeoniBeautyOrderAccess({ ...base, state: 'paid' }, 'owner')).toMatchObject({
    readStatus: true, fulfill: true, requestRefund: true, readResult: false,
  });
  expect(resolveYeoniBeautyOrderAccess({ ...base, state: 'completed' }, 'owner')).toMatchObject({
    readResult: true, requestRefund: false, fulfill: false,
  });
  expect(resolveYeoniBeautyOrderAccess({ ...base, state: 'refund_pending' }, 'owner')).toMatchObject({
    settleRefund: true, fulfill: false, readResult: false,
  });
  expect(resolveYeoniBeautyOrderAccess({ ...base, state: 'refunded' }, 'owner')).toMatchObject({
    readStatus: true, readResult: false, settleRefund: false,
  });
  const awaitingPayment = { ...base, state: 'payment_pending', hasVerifiedAccess: false };
  expect(resolveYeoniBeautyOrderAccess(awaitingPayment, 'owner')).toMatchObject({
    confirm: true, fulfill: false, readResult: false,
  });
  expect(resolveYeoniBeautyOrderAccess({ ...base, state: 'completed', hasVerifiedAccess: false }, 'owner').readResult).toBe(false);
  expect(resolveYeoniBeautyOrderAccess({ ...base, state: 'completed' }, 'other').readStatus).toBe(false);
  expect(resolveYeoniBeautyOrderAccess({ ...base, featureKey: 'other', state: 'paid' }, 'owner').fulfill).toBe(false);
});

test('a launch requires a published matching policy, provider notice, measured promise, supported retention and valid rails', () => {
  const policy = { version: 'qa-policy-v1', published: true };
  const saleTerms = { policyVersion: policy.version, processorNoticeVersion: 'qa-processor-v1',
    providedWithinMinutes: 12, retention: 'service_lifetime', methods: ['single_purchase'] };
  const settings = { ...YEONI_BEAUTY_PRODUCT, newSalesEnabled: true, externalAiEnabled: true, saleTerms };
  expect(YEONI_BEAUTY_SALE_TERMS).toEqual({ policyVersion: YEONI_BEAUTY_POLICY.version, processorNoticeVersion: 'privacy-policy-2026-11-28',
    deliveryRule: 'payment-day-asia-seoul-v1', providedWithinMinutes: null, retention: 'service_lifetime',
    methods: ['single_purchase', 'membership_pass', 'moonlight_stone'] });
  expect(YEONI_BEAUTY_POLICY.published).toBe(true);
  expect(resolveYeoniBeautySaleTerms(settings, policy)).toEqual(saleTerms);
  for (const replacement of [{ policyVersion: 'old' }, { processorNoticeVersion: '' }, { providedWithinMinutes: null },
    { providedWithinMinutes: 0 }, { retention: 'one_year' }, { methods: [] }, { methods: ['paypal'] },
    { methods: ['membership_pass', 'membership_pass'] }]) {
    expect(resolveYeoniBeautySaleTerms({ ...settings, saleTerms: { ...saleTerms, ...replacement } }, policy)).toBeNull();
  }
  expect(resolveYeoniBeautySaleTerms(settings, { ...policy, published: false })).toBeNull();
  expect(resolveYeoniBeautySaleTerms({ ...settings, fulfillment: 'external', externalAiEnabled: false }, policy)).toBeNull();
  expect(resolveYeoniBeautySaleTerms({ ...settings, fulfillment: 'natal-aura-v4', externalAiEnabled: false }, policy)).toEqual(saleTerms);
  expect(resolveYeoniBeautySaleTerms({ ...settings, newSalesEnabled: false }, policy)).toBeNull();
});

test('accepts only declared preference values and a profile reference', () => {
  expect(parseYeoniBeautyInput(preferences)).toStrictEqual(preferences);
  expect(parseYeoniBeautyInput({ ...preferences, budgetKRW: null })).not.toBeNull();
  expect(parseYeoniBeautyInput({ profileId: '프로필_1', goal: 'any' })).toStrictEqual({
    profileId: '프로필_1', goal: 'any', texturePreference: 'unknown',
    fragrancePreference: 'unknown', budgetKRW: 'unknown', routineMinutes: 'unknown',
  });
  for (const value of [
    { profileId: '' }, { profileId: 'x'.repeat(81) }, { profileId: 'profile?name=secret' }, { goal: 'diagnosis' },
    { budgetKRW: '30000' }, { routineMinutes: 20 }, { birthDate: 'mock' },
    { skinType: 'dry' }, { allergies: [] }, { medications: [] }, { diseaseHistory: [] },
    { treatmentHistory: [] }, { photo: 'mock' }, { question: 'mock' }, { consultation: {} },
  ]) expect(parseYeoniBeautyInput({ ...preferences, ...value })).toBeNull();
  const { profileId, ...withoutProfile } = preferences;
  expect(profileId).toBeTruthy();
  expect(parseYeoniBeautyInput(withoutProfile)).toBeNull();
});

test('preserves multiple approved candidates and leaves uncertain data without a theme', () => {
  expect(theme).toStrictEqual({ candidates: ['wood', 'water'], calculationVersion: 'mock-saju-v1' });
  for (const reading of [undefined, { ...analysis, status: 'pending' },
    { ...analysis, calculationVersion: '' }, { ...analysis, usefulCandidates: [] },
    { ...analysis, usefulCandidates: ['wood', 'unknown'] }, { ...analysis, usefulCandidates: ['wood', 'wood'] },
    { ...analysis, usefulCandidates: Array(1) },
  ]) expect(resolveYeoniBeautyTheme(reading)).toBeNull();
});

test('projects a minimal AI payload from preferences and server-selected copy', () => {
  const candidate = { id: candidateIds[0], reviewedText: '선정된 예시 자료', birthDate: 'mock', element: 'wood' };
  const choices = { ...preferences };
  delete choices.profileId;
  expect(buildYeoniBeautyAiInput(choices, [candidate], theme)).toStrictEqual({
    instructions: YEONI_BEAUTY_GENERATION_RULE,
    theme: ['wood', 'water'],
    goal: 'moisturizing',
    texturePreference: 'light',
    fragrancePreference: 'fragrance_free',
    budgetBand: 'use_existing',
    routineMinutes: 5,
    candidates: [{ id: candidateIds[0], reviewedText: '선정된 예시 자료' }],
  });
  expect(buildYeoniBeautyAiInput(preferences, [candidate], theme)).toBeNull();
  expect(buildYeoniBeautyAiInput({ ...choices, health: 'mock' }, [candidate], theme)).toBeNull();
  expect(buildYeoniBeautyAiInput(choices, [], theme)).toBeNull();
  expect(buildYeoniBeautyAiInput(choices, [candidate, candidate], theme)).toBeNull();
  expect(buildYeoniBeautyAiInput({}, [candidate], theme)).toMatchObject({
    goal: 'unknown', texturePreference: 'unknown', fragrancePreference: 'unknown',
    budgetBand: 'unknown', routineMinutes: 'unknown',
  });
});

test('requires the full result and references to the pinned theme and selected candidates', () => {
  const context = { theme, candidateIds };
  expect(isYeoniBeautyResult(result, context)).toBe(true);
  for (const key of Object.keys(result)) {
    const incomplete = { ...result };
    delete incomplete[key];
    expect(isYeoniBeautyResult(incomplete, context)).toBe(false);
  }
  expect(isYeoniBeautyResult({ ...result, routine: [] }, context)).toBe(false);
  expect(isYeoniBeautyResult({ ...result, alternative: { ...result.alternative, candidateId: 'invented' } }, context)).toBe(false);
  expect(isYeoniBeautyResult({ ...result, theme: { ...result.theme, candidates: ['fire'] } }, context)).toBe(false);
  expect(isYeoniBeautyResult({ ...result, theme: { ...result.theme, calculationVersion: 'different' } }, context)).toBe(false);
  expect(isYeoniBeautyResult({ ...result, theme: { ...result.theme, calculationVersion: '' } }, {
    ...context, theme: { ...theme, calculationVersion: '' },
  })).toBe(false);
  expect(isYeoniBeautyResult({ ...result, rawProviderResponse: {} }, context)).toBe(false);
});
