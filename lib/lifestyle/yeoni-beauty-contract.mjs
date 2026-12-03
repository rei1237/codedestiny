import { SAME_DAY_DELIVERY } from '../consultation-delivery.mjs';
export const YEONI_BEAUTY_PRODUCT = Object.freeze({
  key: 'yeoni-beauty-recipe',
  title: '연이의 아우라 사진관',
  master: 'yeoni',
  path: '/yeoni-beauty/',
  locale: 'ko',
  schemaVersion: 3,
  productVersion: 1,
  inputVersion: 1,
  priceKRW: 10000,
  publicEntryEnabled: true,
  // 2026-12-03 operator decision: open new sales after the v5 aura edition (mood + handmade recipe chapters).
  newSalesEnabled: true,
  externalAiEnabled: false,
  fulfillment: 'natal-aura-v4',
  saleTerms: Object.freeze({
    policyVersion: '2026-12-03-aura-v5.1',
    // Site privacy policy effective date in force at launch. This edition sends nothing to an outside AI.
    processorNoticeVersion: 'privacy-policy-2026-11-28',
    deliveryRule: SAME_DAY_DELIVERY,
    retention: 'service_lifetime',
    methods: Object.freeze(['single_purchase', 'membership_pass', 'moonlight_stone']),
  }),
});

export const YEONI_BEAUTY_ORDER_ID = /^yb-[a-f0-9]{32}$/;

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasExactKeys(value, keys) {
  return isRecord(value) && Object.keys(value).length === keys.length
    && keys.every(key => Object.hasOwn(value, key));
}

function hasText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

/** @param {{ newSalesEnabled?: boolean, priceKRW?: number | null } | null} settings */
export function canStartYeoniBeautyPurchase(settings = YEONI_BEAUTY_PRODUCT) {
  return settings?.newSalesEnabled === true
    && Number.isSafeInteger(settings.priceKRW) && settings.priceKRW > 0;
}

// The caller projects an authenticated server order and verifies its original payment or ledger receipt.
export function resolveYeoniBeautyOrderAccess(order, userId) {
  const owned = hasText(userId) && order?.userId === userId
    && order.featureKey === YEONI_BEAUTY_PRODUCT.key;
  const verified = owned && order.hasVerifiedAccess === true;
  const awaitingResult = verified && ['paid', 'generating', 'failed'].includes(order.state);
  return {
    readStatus: owned,
    confirm: owned && order.state === 'payment_pending',
    fulfill: awaitingResult,
    readResult: verified && order.state === 'completed',
    requestRefund: awaitingResult,
    settleRefund: verified && order.state === 'refund_pending',
  };
}

export const YEONI_BEAUTY_INPUT_OPTIONS = Object.freeze({
  goal: Object.freeze(['any', 'unknown', 'simple', 'moisturizing', 'daytime']),
  texturePreference: Object.freeze(['any', 'unknown', 'light', 'rich']),
  fragrancePreference: Object.freeze(['any', 'unknown', 'fragrance_free']),
  budgetKRW: Object.freeze([null, 'unknown', 0, 30000, 60000]),
  routineMinutes: Object.freeze([null, 'unknown', 3, 5, 10]),
});

export const YEONI_BEAUTY_PREFERENCE_KEYS = Object.freeze(Object.keys(YEONI_BEAUTY_INPUT_OPTIONS));
export const YEONI_BEAUTY_INPUT_KEYS = Object.freeze(['profileId', ...YEONI_BEAUTY_PREFERENCE_KEYS]);
const PROFILE_ID = /^[\p{L}\p{M}\p{N}_.:-]{1,80}$/u;

export function parseYeoniBeautyInput(value) {
  if (!isRecord(value) || !Object.hasOwn(value, 'profileId') || typeof value.profileId !== 'string'
    || value.profileId.length > 80 || !PROFILE_ID.test(value.profileId)
    || Object.keys(value).some(key => !YEONI_BEAUTY_INPUT_KEYS.includes(key))) {
    return null;
  }
  const { profileId, ...choices } = value;
  const preferences = parseYeoniBeautyPreferences(choices);
  return preferences ? { profileId, ...preferences } : null;
}

export function parseYeoniBeautyPreferences(value) {
  if (!isRecord(value) || Object.keys(value).some(key => !YEONI_BEAUTY_PREFERENCE_KEYS.includes(key)
    || !YEONI_BEAUTY_INPUT_OPTIONS[key].includes(value[key]))) return null;
  return Object.fromEntries(YEONI_BEAUTY_PREFERENCE_KEYS.map(key => [
    key, Object.hasOwn(value, key) ? value[key] : 'unknown',
  ]));
}

const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
const validElements = candidates => Array.isArray(candidates) && candidates.length > 0
  && Array.from(candidates).every(element => ELEMENTS.includes(element))
  && new Set(candidates).size === candidates.length;

// Accept only the approved saju engine projection. A pending or empty reading has no theme.
export function resolveYeoniBeautyTheme(analysis) {
  const candidates = analysis?.usefulCandidates;
  if (analysis?.status !== 'candidates' || !hasText(analysis.calculationVersion)
    || !validElements(candidates)) {
    return null;
  }
  return { candidates: [...candidates], calculationVersion: analysis.calculationVersion };
}

const BUDGET_BANDS = Object.freeze({
  0: 'use_existing',
  30000: 'up_to_30000_krw',
  60000: 'up_to_60000_krw',
  null: 'unspecified',
  unknown: 'unknown',
});

export const YEONI_BEAUTY_GENERATION_RULE = '선택하지 않은 항목과 잘 모르겠다는 답변은 미확인으로 둔다. 피부 타입·상태·특성, 질병, 알레르기나 적합성을 추론하지 않는다. 오행은 문화적 테마로만 사용한다.';

// selectedCandidates comes from the server's reviewed catalog, after suitability filtering.
export function buildYeoniBeautyAiInput(choices, selectedCandidates, theme) {
  const preferences = parseYeoniBeautyPreferences(choices);
  if (!preferences || !validElements(theme?.candidates) || !Array.isArray(selectedCandidates)
    || selectedCandidates.length === 0 || selectedCandidates.length > 12
    || !Array.from(selectedCandidates).every(candidate => typeof candidate?.id === 'string'
      && /^[a-z0-9_-]{1,64}$/i.test(candidate.id) && hasText(candidate.reviewedText) && candidate.reviewedText.length <= 600)
    || new Set(selectedCandidates.map(candidate => candidate.id)).size !== selectedCandidates.length) {
    return null;
  }
  return {
    instructions: YEONI_BEAUTY_GENERATION_RULE,
    theme: [...theme.candidates],
    goal: preferences.goal,
    texturePreference: preferences.texturePreference,
    fragrancePreference: preferences.fragrancePreference,
    budgetBand: BUDGET_BANDS[preferences.budgetKRW],
    routineMinutes: preferences.routineMinutes,
    candidates: selectedCandidates.map(({ id, reviewedText }) => ({ id, reviewedText })),
  };
}

const RESULT_KEYS = [
  'version', 'summary', 'theme', 'routine', 'selectionCriteria', 'precautions', 'alternative', 'contentVersion',
];
const THEME_KEYS = ['candidates', 'calculationVersion', 'explanation'];
const GUIDANCE_KEYS = ['candidateId', 'guidance'];

function isNonEmptyList(value, predicate) {
  return Array.isArray(value) && value.length > 0 && Array.from(value).every(predicate);
}

// Validate the composed result against the pinned server theme and selected catalog entries.
export function isYeoniBeautyResult(result, { theme, candidateIds } = {}) {
  if (!hasExactKeys(result, RESULT_KEYS) || result.version !== 1
    || !hasText(result.summary) || !hasText(result.contentVersion)
    || !hasExactKeys(result.theme, THEME_KEYS) || !hasText(result.theme.explanation)
    || !hasText(theme?.calculationVersion) || !Array.isArray(theme?.candidates) || !Array.isArray(candidateIds)
    || result.theme.calculationVersion !== theme.calculationVersion
    || !isNonEmptyList(result.theme.candidates, (element) => ELEMENTS.includes(element))
    || result.theme.candidates.length !== theme.candidates.length
    || !result.theme.candidates.every((element, index) => element === theme.candidates[index])) {
    return false;
  }
  const allowedIds = new Set(candidateIds);
  const validGuidance = item => hasExactKeys(item, GUIDANCE_KEYS) && hasText(item.candidateId)
    && allowedIds.has(item.candidateId) && hasText(item.guidance);
  return isNonEmptyList(result.routine, validGuidance)
    && isNonEmptyList(result.selectionCriteria, hasText)
    && isNonEmptyList(result.precautions, hasText)
    && validGuidance(result.alternative);
}
