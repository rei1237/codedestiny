import {
  FEATURE_KEY_PRICE_TABLE, MOONSTONE_MIN_PRODUCT_KRW, YEONGNYANGI_PAID_FEATURE_KEYS,
  calculatePaidFeatureMembershipCreditCost, quoteYeongnyangiMoonstoneDiscount,
} from './paid-feature-registry.js';
import { assertFeatureEnabled } from './billing-feature-registry.js';

export const EVENT_MAX_PERCENT = 20;

// Server-only. Add a SKU only after the maximum delivery cost, retries, taxes
// and payment fees are verified. Price changes or overdue reviews close it.
// [featureKey]: { priceKRW, minimumPayableKRW, evidence, validUntil: ISO timestamp }
// 2026-12-24 user approval (option A): floors from the conservative worst-case cost table in
// docs/verification/honey-event-floor-economics-20261224.md. Review before validUntil, or sooner if model
// tariffs, chapter counts or prices change.
const FLOOR_EVIDENCE = 'docs/verification/honey-event-floor-economics-20261224.md (option A, approved 2026-12-24)';
const FLOOR_VALID_UNTIL = '2027-03-31T23:59:59+09:00';
const floor = (priceKRW, minimumPayableKRW) => Object.freeze({ priceKRW, minimumPayableKRW, evidence: FLOOR_EVIDENCE, validUntil: FLOOR_VALID_UNTIL });
const APPROVED_FLOORS = Object.freeze({
  'yeongnyangi-saju-mackerel': floor(10000, 8000),
  'yeongnyangi-saju-salmon': floor(15000, 12740),
  'yeongnyangi-saju-flounder': floor(20000, 17060),
  'yeongnyangi-saju-tuna': floor(30000, 27120),
  'yeongnyangi-ziwei-mackerel': floor(10000, 8000),
  'yeongnyangi-ziwei-salmon': floor(15000, 12740),
  'yeongnyangi-ziwei-flounder': floor(20000, 17060),
  'yeongnyangi-ziwei-tuna': floor(30000, 27120),
  'yeongnyangi-sukuyo-mackerel': floor(10000, 8000),
  'yeongnyangi-sukuyo-salmon': floor(15000, 12740),
  'yeongnyangi-sukuyo-flounder': floor(20000, 17060),
  'yeongnyangi-sukuyo-tuna': floor(30000, 27120),
  'yeongnyangi-vedic-mackerel': floor(10000, 8000),
  'yeongnyangi-vedic-salmon': floor(15000, 12740),
  'yeongnyangi-vedic-flounder': floor(20000, 17060),
  'yeongnyangi-vedic-tuna': floor(30000, 27120),
  'yeongnyangi-astrology-mackerel': floor(10000, 8000),
  'yeongnyangi-astrology-salmon': floor(15000, 12740),
  'yeongnyangi-astrology-flounder': floor(20000, 17060),
  'yeongnyangi-astrology-tuna': floor(30000, 27120),
  'yeongnyangi-tarot-mackerel': floor(10000, 8000),
  'yeongnyangi-tarot-salmon': floor(15000, 12740),
  'yeongnyangi-tarot-flounder': floor(20000, 17060),
  'yeongnyangi-tarot-tuna': floor(30000, 27120),
  'yeongnyangi-fusion-saju-ziwei': floor(50000, 40000),
  'yeongnyangi-fusion-sukuyo-vedic': floor(50000, 40000),
  'yeongnyangi-fusion-astrology-tarot': floor(50000, 40000),
  'yeongnyangi-fusion-all': floor(70000, 56000),
});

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
