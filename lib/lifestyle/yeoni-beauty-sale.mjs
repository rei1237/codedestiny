import { SAME_DAY_DELIVERY } from '../consultation-delivery.mjs';
import { canStartYeoniBeautyPurchase, YEONI_BEAUTY_PRODUCT } from './yeoni-beauty-contract.mjs';
import { YEONI_BEAUTY_POLICY } from './yeoni-beauty-policy.mjs';

export const BEAUTY_PAYMENT_METHODS = Object.freeze(['single_purchase', 'membership_pass', 'moonlight_stone']);

// The domestic checkout accepts KRW orders. Method availability and SDK fields come from checkout-entry.
export const BEAUTY_KRW_ORDER_METHODS = Object.freeze([
  'card_general', 'transfer', 'kakaopay', 'gift_cultureland', 'gift_booknlife', 'gift_smart_munsang',
]);

export function resolveYeoniBeautySaleTerms(settings = YEONI_BEAUTY_PRODUCT, policy = YEONI_BEAUTY_POLICY) {
  const terms = settings?.saleTerms;
  const sameDay = terms?.deliveryRule === SAME_DAY_DELIVERY;
  if (!canStartYeoniBeautyPurchase(settings) || (settings.fulfillment !== 'natal-aura-v4' && settings.externalAiEnabled !== true) || policy?.published !== true
    || !terms || terms.policyVersion !== policy.version
    || typeof terms.policyVersion !== 'string' || !terms.policyVersion.trim() || /draft/i.test(terms.policyVersion)
    || typeof terms.processorNoticeVersion !== 'string' || !terms.processorNoticeVersion.trim()
    || (terms.deliveryRule != null && !sameDay)
    || (sameDay ? terms.providedWithinMinutes != null : !Number.isSafeInteger(terms.providedWithinMinutes) || terms.providedWithinMinutes <= 0)
    || terms.retention !== 'service_lifetime'
    || !Array.isArray(terms.methods) || terms.methods.length === 0
    || terms.methods.some(method => !BEAUTY_PAYMENT_METHODS.includes(method))
    || new Set(terms.methods).size !== terms.methods.length) return null;
  return {
    policyVersion: terms.policyVersion,
    processorNoticeVersion: terms.processorNoticeVersion,
    ...(sameDay ? { deliveryRule: SAME_DAY_DELIVERY } : {}),
    providedWithinMinutes: sameDay ? null : terms.providedWithinMinutes,
    retention: terms.retention,
    methods: [...terms.methods],
  };
}

export const YEONI_BEAUTY_SALE_TERMS = resolveYeoniBeautySaleTerms();

export function matchesYeoniBeautySaleTerms(quote, terms = YEONI_BEAUTY_SALE_TERMS) {
  return Boolean(terms && quote && terms.methods.includes(quote.method)
    && quote.version === terms.policyVersion && quote.processorNoticeVersion === terms.processorNoticeVersion
    && quote.deliveryRule === terms.deliveryRule && quote.providedWithinMinutes === terms.providedWithinMinutes && quote.retention === terms.retention);
}
