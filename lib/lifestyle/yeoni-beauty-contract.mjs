export const YEONI_BEAUTY_PRODUCT = Object.freeze({
  key: 'yeoni-beauty-recipe',
  title: '연이의 오행 뷰티 레시피',
  master: 'yeoni',
  path: '/yeoni-beauty/',
  locale: 'ko',
  schemaVersion: 1,
  priceKRW: null,
  publicEntryEnabled: false,
  newSalesEnabled: false,
});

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
  goal: Object.freeze(['simple', 'moisturizing', 'daytime']),
  texturePreference: Object.freeze(['any', 'light', 'rich']),
  fragrancePreference: Object.freeze(['any', 'fragrance_free']),
  budgetKRW: Object.freeze([0, 30000, 60000, null]),
  routineMinutes: Object.freeze([3, 5, 10]),
});

const PREFERENCE_KEYS = Object.keys(YEONI_BEAUTY_INPUT_OPTIONS);
const INPUT_KEYS = ['profileId', ...PREFERENCE_KEYS];

export function parseYeoniBeautyInput(value) {
  if (!hasExactKeys(value, INPUT_KEYS) || !hasText(value.profileId)
    || value.profileId.trim() !== value.profileId || value.profileId.length > 80
    || !PREFERENCE_KEYS.every(key => YEONI_BEAUTY_INPUT_OPTIONS[key].includes(value[key]))) {
    return null;
  }
  return Object.fromEntries(INPUT_KEYS.map(key => [key, value[key]]));
}

const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];

// Accept only the approved saju engine projection. A pending or empty reading has no theme.
export function resolveYeoniBeautyTheme(analysis) {
  const candidates = analysis?.usefulCandidates;
  if (analysis?.status !== 'candidates' || !hasText(analysis.calculationVersion)
    || !Array.isArray(candidates) || candidates.length === 0
    || !Array.from(candidates).every(element => ELEMENTS.includes(element))
    || new Set(candidates).size !== candidates.length) {
    return null;
  }
  return { candidates: [...candidates], calculationVersion: analysis.calculationVersion };
}

const BUDGET_BANDS = Object.freeze({
  0: 'use_existing',
  30000: 'up_to_30000_krw',
  60000: 'up_to_60000_krw',
  null: 'unspecified',
});

// selectedCandidates comes from the server's reviewed catalog, after suitability filtering.
export function buildYeoniBeautyAiInput(input, selectedCandidates) {
  const preferences = parseYeoniBeautyInput(input);
  if (!preferences || !Array.isArray(selectedCandidates) || selectedCandidates.length === 0
    || !Array.from(selectedCandidates).every(candidate => hasText(candidate?.id) && hasText(candidate.reviewedText))
    || new Set(selectedCandidates.map(candidate => candidate.id)).size !== selectedCandidates.length) {
    return null;
  }
  return {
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
  if (!hasExactKeys(result, RESULT_KEYS) || result.version !== YEONI_BEAUTY_PRODUCT.schemaVersion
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
