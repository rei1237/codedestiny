import { FEATURE_KEY_PRICE_TABLE } from "../../../worker/lib/paid-feature-registry.js";
import { isFreeFortuneFeatureKey } from "../../../lib/payment/free-fortune-policy.mjs";
export function getNakshatraCompatPricing(now = Date.now()) {
  const product = FEATURE_KEY_PRICE_TABLE["nakshatra-compat"];
  return isFreeFortuneFeatureKey("nakshatra-compat", now)
    ? { ...product, cost: 0, coinPrice: 0, amountKRW: 0 }
    : product;
}
