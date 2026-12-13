import { neoEducationPolicyActivation } from './policy.mjs';
import { neoEducationLaunchActivation } from './launch.mjs';
// Operating configuration. Sales opened 2026-12-13 by user instruction. null means undecided, never a free offer.
export const NEO_EDUCATION_SETTINGS = Object.freeze({
  version: 'neo-education-operations-v1',
  priceKRW: 30000,
  newSalesEnabled: true,
  // 2026-12-03 operator decision: minimize the child's intake 30 days after delivery; keep consent records 5 years,
  // matching the e-commerce transaction-record period. Purchased results keep the existing preservation rule.
  inputRetentionDays: 30,
  consentRetentionDays: 1825,
  inputRetentionCleanupEnabled: true,
  resultRetentionPolicy: 'preserve-purchased-results',
});

export const NEO_EDUCATION_PRODUCT = Object.freeze({
  key: 'neo-education-career',
  title: '네오의 별빛 진로 지도',
  subtitle: '사주로 살펴보는 내 아이의 학업운과 미래의 가능성',
  master: 'neo',
  masterForm: 'human',
  image: '/images/neo-education/card-640.webp',
  path: '/neo-education/',
  locale: 'ko',
  schemaVersion: 3,
  productVersion: 1,
  inputVersion: 2,
  publicEntryEnabled: true,
  fulfillmentReady: true,
  libraryPath: '/records/',
});

export function canStartNeoEducationPurchase(settings = NEO_EDUCATION_SETTINGS) {
  return getNeoEducationSaleReadiness(settings).allowed;
}

export function getNeoEducationSaleReadiness(settings = NEO_EDUCATION_SETTINGS, { now = new Date() } = {}) {
  const policy = neoEducationPolicyActivation({ now });
  const launch = neoEducationLaunchActivation({ policyVersion: policy.policyVersion, now });
  const blockers = [...policy.blockers, ...launch.blockers];
  if (NEO_EDUCATION_PRODUCT.fulfillmentReady !== true) blockers.push('fulfillment-not-ready');
  if (settings?.newSalesEnabled !== true) blockers.push('new-sales-disabled');
  if (!Number.isSafeInteger(settings?.priceKRW) || settings.priceKRW <= 0) blockers.push('price-unconfirmed');
  if (!Number.isSafeInteger(settings?.inputRetentionDays) || settings.inputRetentionDays <= 0) blockers.push('input-retention-unconfirmed');
  if (!Number.isSafeInteger(settings?.consentRetentionDays) || settings.consentRetentionDays <= 0) blockers.push('consent-retention-unconfirmed');
  if (settings?.inputRetentionCleanupEnabled !== true) blockers.push('input-retention-cleanup-disabled');
  return { allowed: blockers.length === 0, policyVersion: policy.policyVersion, blockers,
    scope: 'new-purchases-only', existingPurchaseAccess: 'original-ownership-and-consent-checks' };
}

// Only authenticated server records with verified original funding may be projected here.
// New-sale settings deliberately do not participate in existing-order access.
export function resolveNeoEducationOrderAccess(order, userId) {
  const owned = typeof userId === 'string' && userId.length > 0
    && order?.userId === userId && order.featureKey === NEO_EDUCATION_PRODUCT.key;
  const verified = owned && order.hasVerifiedAccess === true;
  const pending = verified && ['paid', 'queued', 'generating', 'failed'].includes(order.state);
  return {
    readStatus: owned,
    readResult: verified && order.state === 'completed',
    fulfill: pending,
    retry: verified && order.state === 'failed' && order.retryAllowed === true,
    requestRefund: pending,
    requestRefundReview: verified && order.state === 'completed',
    settleRefund: verified && order.state === 'refund_pending',
  };
}
