// FLOW_V2 혜택 자동 선택 — 표시용 판단만 한다. 실제 차감·금액 확정은 서버(worker/payments/passes.js
// evaluatePassCoverage, 결제창)가 한다. 여기서 결제·차감 요청을 만들지 않는다.
import { CURRENT_PASS_PLANS } from '../payment/pass-policy.js';
import {
  getPaidFeaturePaymentPolicy,
  quoteYeongnyangiMoonstoneDiscount,
} from '../../worker/lib/paid-feature-registry.js';

const KRW_PER_COIN = 100;

/**
 * 보유 이용권이 이 결제에 적용되는지.
 * @param {{ featureKey: string, priceKRW: number, pass?: { tier: string, usedCoinThisMonth?: number } | null }} input
 * @returns {{ applies: boolean, reason: 'ok'|'no-pass'|'not-allowed'|'over-cap'|'monthly-exhausted', coveredKRW: number }}
 */
export function resolvePassApplicability({ featureKey, priceKRW, pass = null }) {
  const no = (reason) => ({ applies: false, reason, coveredKRW: 0 });
  const plan = pass && CURRENT_PASS_PLANS[String(pass.tier || '').toLowerCase()];
  if (!plan) return no('no-pass');
  const methods = getPaidFeaturePaymentPolicy(featureKey).allowedPaymentMethods;
  const allowed = plan.tier === 'family' ? (methods.includes('FAMILY') || methods.includes('PASS')) : methods.includes('PASS');
  if (!allowed) return no('not-allowed');
  const coin = Math.ceil(Number(priceKRW) / KRW_PER_COIN);
  if (!Number.isFinite(coin) || coin <= 0) return no('not-allowed');
  if (coin > plan.maxCoveredCoin) return no('over-cap');
  const used = Math.max(0, Number(pass.usedCoinThisMonth) || 0);
  if (used + coin > plan.monthlyLimitCoin) return no('monthly-exhausted');
  return { applies: true, reason: 'ok', coveredKRW: coin * KRW_PER_COIN };
}

function couponDiscount(coupon, { featureKey, priceKRW, now }) {
  if (!coupon) return 0;
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() <= now.getTime()) return 0;
  if (Array.isArray(coupon.featureKeys) && !coupon.featureKeys.includes(featureKey)) return 0;
  if (coupon.minPriceKRW && priceKRW < coupon.minPriceKRW) return 0;
  if (coupon.kind === 'moonstone') {
    try {
      return quoteYeongnyangiMoonstoneDiscount(featureKey, Number(coupon.quantity) || 0)?.discountKRW || 0;
    } catch {
      return 0; // 월정석 할인 불가 상품·한도 초과는 후보에서 뺀다.
    }
  }
  if (coupon.kind === 'amount') {
    const value = Math.floor(Number(coupon.amountKRW) || 0);
    // 서버 규칙과 같게 PG 최소 1,000원을 남긴다.
    return value > 0 && priceKRW - value >= 1000 ? value : 0;
  }
  return 0;
}

/**
 * 할인 혜택 중 가장 큰 것 하나. 없으면 null.
 * @param {Array<{ id: string, kind: 'moonstone'|'amount', quantity?: number, amountKRW?: number,
 *   expiresAt?: string, minPriceKRW?: number, featureKeys?: string[] }>} coupons
 */
export function pickBestCoupon(coupons, { featureKey, priceKRW, now = new Date() }) {
  let best = null;
  for (const coupon of Array.isArray(coupons) ? coupons : []) {
    const discountKRW = couponDiscount(coupon, { featureKey, priceKRW, now });
    if (discountKRW > 0 && (!best || discountKRW > best.discountKRW)) best = { coupon, discountKRW };
  }
  return best;
}

/** 결제 시트 한 줄 혜택: 이용권 전액이 되면 이용권, 아니면 가장 큰 할인. */
export function pickAutoBenefit({ featureKey, priceKRW, pass = null, coupons = [], now = new Date() }) {
  const passResult = resolvePassApplicability({ featureKey, priceKRW, pass });
  if (passResult.applies) return { kind: 'pass', discountKRW: priceKRW, finalKRW: 0 };
  const coupon = pickBestCoupon(coupons, { featureKey, priceKRW, now });
  if (coupon) return { kind: 'coupon', couponId: coupon.coupon.id, discountKRW: coupon.discountKRW, finalKRW: priceKRW - coupon.discountKRW };
  return { kind: 'none', discountKRW: 0, finalKRW: priceKRW };
}
