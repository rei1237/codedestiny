import { FREE_FORTUNE_PROMO_EXPIRES_AT, isFreeFortuneFeatureKey, normalizeFreeFortuneFeatureKey } from '../payment/free-fortune-policy.mjs';
import { FEATURE_KEY_PRICE_TABLE, UNLOCK_PRODUCT_BY_FEATURE_KEY } from '../../worker/lib/paid-feature-registry.js';
import { isSajuBundleAliasMember, isSajuBundleSaleClosed } from '../../worker/lib/saju-bundle-policy.js';

// Describe only the existing purchase route. Historical prices can belong to retired products.
export function fortuneReturnOffer(raw) {
  const key = normalizeFreeFortuneFeatureKey(raw);
  if (!key || isFreeFortuneFeatureKey(key, FREE_FORTUNE_PROMO_EXPIRES_AT)) return null;
  if (isSajuBundleAliasMember(key)) return { kind:'bundle' };
  const product = FEATURE_KEY_PRICE_TABLE[key] || UNLOCK_PRODUCT_BY_FEATURE_KEY[key];
  if (isSajuBundleSaleClosed(key) || !product || product.saleEnabled === false || !(product.amountKRW > 0)) return { kind:'owned' };
  return { kind:'sale', amountKRW:product.amountKRW, cost:product.cost };
}
