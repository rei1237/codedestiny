// FLOW_V2 채널별 표시 가격 — 화면 연결 없음(STEP 1). 결제 금액 확정은 서버가 한다.
//   web     = 카탈로그 가격(서버 정본과 테스트로 묶임)
//   android = Google Play 콘텐츠 티어 확정가(worker/lib/app-store-pricing.js). 등록되지 않은 가격대는 판매 안 함.
//   toss    = 승인된 SKU 5개만(worker/toss/catalog.js). 그 밖의 상품은 토스에서 판매 안 함.
import { resolveCatalogPurchase } from './product-catalog.mjs';
import { resolveAppContentTier } from '../../worker/lib/app-store-pricing.js';
import { APPROVED_TOSS_PRODUCTS } from '../../worker/toss/catalog.js';

export const DISPLAY_CHANNELS = Object.freeze(['web', 'android', 'toss']);

// 카탈로그 legacy 키 → 토스 승인 productId (승인 목록에 있는 것만).
const TOSS_PRODUCT_BY_LEGACY = Object.freeze({
  'yeongnyangi-saju-mackerel': 'saju_mackerel',
  'yeongnyangi-saju-salmon': 'saju_salmon',
  'yeongnyangi-saju-flounder': 'saju_flounder',
  'yeongnyangi-saju-tuna': 'saju_tuna',
});

/**
 * @returns {{ available: boolean, amountKRW: number | null, channelProductId: string | null }}
 */
export function resolveDisplayPrice(item, { channel = 'web', depth = 'base' } = {}) {
  const none = { available: false, amountKRW: null, channelProductId: null };
  const purchase = resolveCatalogPurchase(item, depth);
  if (!purchase) return none;
  const productId = purchase.legacy?.productId || null;
  if (channel === 'web') return { available: true, amountKRW: purchase.price, channelProductId: productId };
  if (channel === 'android') {
    const tier = resolveAppContentTier(Math.round(purchase.price / 100));
    return tier ? { available: true, amountKRW: tier.amountKRW, channelProductId: tier.productId } : none;
  }
  if (channel === 'toss') {
    const tossId = TOSS_PRODUCT_BY_LEGACY[productId];
    const approved = tossId && APPROVED_TOSS_PRODUCTS.find((row) => row.productId === tossId && row.approved);
    return approved ? { available: true, amountKRW: approved.approvedPriceKRW, channelProductId: approved.productId } : none;
  }
  return none;
}
