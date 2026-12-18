// The console listing is independent of the permission to start new sales.
// A missing or incomplete entry never opens sales for this or any other product.
export const MAYI_FEATURE = 'physiognomy-mayi-deep';
export const MAYI_SUPPLY_KRW = 9090;
export const MAYI_PRICE_KRW = MAYI_SUPPLY_KRW * 11 / 10;
export function mayiProduct(entry) {
  if (!entry || entry.approved !== true || !/^ait\.[A-Za-z0-9.]+$/.test(entry.sku) ||
      entry.supplyPriceKRW !== MAYI_SUPPLY_KRW || entry.approvedPriceKRW !== MAYI_PRICE_KRW ||
      entry.priceEvidence !== 'https://apps-in-toss.toss.im/workspace/21957/mini-app/ai-saju-studio/in-app-purchase/list?tab=products&inAppProductId=' + entry.sku) return null;
  return Object.freeze({
    nativeService: 'mayi', featureKey: MAYI_FEATURE, productId: 'native:mayi:' + MAYI_FEATURE,
    sku: entry.sku, approvedPriceKRW: entry.approvedPriceKRW, supplyPriceKRW: entry.supplyPriceKRW,
    priceEvidence: entry.priceEvidence, approved: true,
  });
}
// 2026-12-18: Allow this consumable only. Runtime availability also requires a matching Toss SDK listing.
export const MAYI_LISTING = Object.freeze({
  approved: true,
  sku: 'ait.0000019957.1e361df5.76910b6d05.7555220693',
  priceEvidence: 'https://apps-in-toss.toss.im/workspace/21957/mini-app/ai-saju-studio/in-app-purchase/list?tab=products&inAppProductId=ait.0000019957.1e361df5.76910b6d05.7555220693',
  supplyPriceKRW: MAYI_SUPPLY_KRW, approvedPriceKRW: MAYI_PRICE_KRW,
});
export const MAYI_SALE = mayiProduct(MAYI_LISTING);
export const isMayiSku = sku => Boolean(MAYI_SALE && MAYI_SALE.sku === sku);
