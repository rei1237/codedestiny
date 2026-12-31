// Toss IAP listings for web consultations sold at a fixed Toss price.
// Each SKU and price comes from the console product page in priceEvidence
// (registered 2026-12-31, consumable, minimum version 20261228-25).
const EVIDENCE = 'https://apps-in-toss.toss.im/workspace/21957/mini-app/ai-saju-studio/in-app-purchase/list?tab=products&inAppProductId=';

function fixedSale({nativeService, featureKey, sku, supplyPriceKRW}) {
  const approvedPriceKRW = supplyPriceKRW * 11 / 10;
  if (!/^ait\.[A-Za-z0-9.]+$/.test(sku) || !Number.isInteger(approvedPriceKRW)) return null;
  return Object.freeze({nativeService, featureKey, productId: `native:${nativeService}:${featureKey}`, sku,
    approvedPriceKRW, supplyPriceKRW, priceEvidence: EVIDENCE + sku, approved: true});
}

export const NEW_YEAR_SALE = fixedSale({nativeService: 'new-year', featureKey: 'new-year-ai-consultation',
  sku: 'ait.0000019957.ab912d15.2d4f90a19a.8708946445', supplyPriceKRW: 27270});
export const HEUKWOL_SALE = fixedSale({nativeService: 'heukwol', featureKey: 'heukwol-warning-consultation',
  sku: 'ait.0000019957.46e8ab7c.5576ec1ead.8708989231', supplyPriceKRW: 45450});

export const FIXED_NATIVE_SALES = Object.freeze([NEW_YEAR_SALE, HEUKWOL_SALE].filter(Boolean));
export const fixedNativeSale = nativeService => FIXED_NATIVE_SALES.find(sale => sale.nativeService === nativeService) || null;
