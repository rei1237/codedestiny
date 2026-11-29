import { canStartYeoniBeautyPurchase, YEONI_BEAUTY_PRODUCT } from './yeoni-beauty-contract.mjs';
import { YEONI_BEAUTY_POLICY } from './yeoni-beauty-policy.mjs';

export const BEAUTY_PAYMENT_METHODS = Object.freeze(['single_purchase', 'membership_pass', 'moonlight_stone']);

export function resolveYeoniBeautySaleTerms(settings = YEONI_BEAUTY_PRODUCT, policy = YEONI_BEAUTY_POLICY) {
  const terms = settings?.saleTerms;
  if (!canStartYeoniBeautyPurchase(settings) || settings.externalAiEnabled !== true || policy?.published !== true
    || !terms || terms.policyVersion !== policy.version
    || typeof terms.policyVersion !== 'string' || !terms.policyVersion.trim() || /draft/i.test(terms.policyVersion)
    || typeof terms.processorNoticeVersion !== 'string' || !terms.processorNoticeVersion.trim()
    || !Number.isSafeInteger(terms.providedWithinMinutes) || terms.providedWithinMinutes <= 0
    || terms.retention !== 'service_lifetime'
    || !Array.isArray(terms.methods) || terms.methods.length === 0
    || terms.methods.some(method => !BEAUTY_PAYMENT_METHODS.includes(method))
    || new Set(terms.methods).size !== terms.methods.length) return null;
  return {
    policyVersion: terms.policyVersion,
    processorNoticeVersion: terms.processorNoticeVersion,
    providedWithinMinutes: terms.providedWithinMinutes,
    retention: terms.retention,
    methods: [...terms.methods],
  };
}

export const YEONI_BEAUTY_SALE_TERMS = resolveYeoniBeautySaleTerms();

export function matchesYeoniBeautySaleTerms(quote, terms = YEONI_BEAUTY_SALE_TERMS) {
  return Boolean(terms && quote && terms.methods.includes(quote.method)
    && quote.version === terms.policyVersion && quote.processorNoticeVersion === terms.processorNoticeVersion
    && quote.providedWithinMinutes === terms.providedWithinMinutes && quote.retention === terms.retention);
}
