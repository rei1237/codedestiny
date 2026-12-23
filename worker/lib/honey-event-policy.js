import {
  FEATURE_KEY_PRICE_TABLE, MOONSTONE_MIN_PRODUCT_KRW, YEONGNYANGI_PAID_FEATURE_KEYS,
  calculatePaidFeatureMembershipCreditCost, quoteYeongnyangiMoonstoneDiscount,
} from './paid-feature-registry.js';
import { assertFeatureEnabled } from './billing-feature-registry.js';

export const EVENT_MAX_PERCENT = 20;

// Server-only. Add a SKU only after the maximum delivery cost, retries, taxes
// and payment fees are verified. Price changes or overdue reviews close it.
// [featureKey]: { priceKRW, minimumPayableKRW, evidence, validUntil: ISO timestamp }
const APPROVED_FLOORS = Object.freeze({});

function eventOffer(featureKey, floor, now) {
  const spec = FEATURE_KEY_PRICE_TABLE[featureKey];
  if (!floor || !spec || !YEONGNYANGI_PAID_FEATURE_KEYS.includes(featureKey)
      || !assertFeatureEnabled({ featureKey }).ok
      || !Number.isSafeInteger(floor.minimumPayableKRW) || floor.minimumPayableKRW <= 0
      || typeof floor.evidence !== 'string' || !floor.evidence.trim()
      || typeof floor.validUntil !== 'string' || !(Date.parse(floor.validUntil) > now)
      || floor.priceKRW !== spec.amountKRW || spec.amountKRW < MOONSTONE_MIN_PRODUCT_KRW) return null;
  const price = spec.amountKRW;
  const stoneCost = calculatePaidFeatureMembershipCreditCost(featureKey);
  const ceiling = Math.min(Math.floor(price * EVENT_MAX_PERCENT / 100), price - floor.minimumPayableKRW);
  const maxQuantity = Math.floor(ceiling / (price / stoneCost));
  if (maxQuantity < 1) return null;
  // Enforce all existing exclusions, conversion rates and the PG minimum too.
  const quote = quoteYeongnyangiMoonstoneDiscount(featureKey, maxQuantity);
  const id = featureKey.slice('yeongnyangi-'.length).replaceAll('-', '_');
  const domain = id.split('_')[0];
  return {
    featureKey, title: spec.reason, price, stoneCost, maxQuantity, maxDiscountKRW: quote.discountKRW,
    href: `/yeongnyangi/fortune/?domain=${domain}&product=${id}`,
  };
}

// The catalog and payment preparation must always use the same limits.
export function getEventConsultations(floors = APPROVED_FLOORS, now = Date.now()) {
  return YEONGNYANGI_PAID_FEATURE_KEYS.flatMap(key => {
    try { return eventOffer(key, floors[key], now) ?? []; }
    catch { return []; } // A disabled or unpriced SKU must not block attendance.
  });
}

export function quoteEventDiscount(featureKey, quantity, expectedPayableKRW, floors = APPROVED_FLOORS) {
  const offer = eventOffer(featureKey, floors[featureKey], Date.now());
  if (!offer || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > offer.maxQuantity)
    throw new RangeError('EVENT_DISCOUNT_UNAVAILABLE');
  const discount = quoteYeongnyangiMoonstoneDiscount(featureKey, quantity);
  if (discount.payableKRW !== expectedPayableKRW) throw new RangeError('EVENT_PRICE_CHANGED');
  return { ...discount, source: 'event' };
}
