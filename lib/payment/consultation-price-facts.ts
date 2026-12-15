import { resolveServerFeaturePricing } from "./server-feature-pricing";
import { describePassEligibility } from "./pass-eligibility";
import { getPaidFeaturePaymentPolicy } from "../../worker/lib/paid-feature-registry.js";
import { CURRENT_PASS_PLANS } from "./pass-policy.js";

export type ConsultationPriceFacts = {
  amountKRW: number;
  /** "30,000원" 형식. 앱 스토어 가격은 useServerPrice 가 따로 푼다. */
  price: string;
  /** "큰 꿀단지" 처럼 이 상담을 열 수 있는 가장 낮은 이용권 이름. 이용권으로 열 수 없으면 null. */
  passTier: string | null;
};

const passPlans = CURRENT_PASS_PLANS as unknown as Record<string, { name: string }>;
const won = (amount: number) => `${new Intl.NumberFormat("ko-KR").format(amount)}원`;

/**
 * 표시 전용(2026-12-15 D5). 상담 상세(/consultations/<slug>/)와 서비스 시작 화면의 가격·이용권 한 줄이
 * 결제와 같은 등록소에서 같은 답을 읽는다. 숫자를 적지 않는다. 모르면 null 이라 호출부는 문구를 그리지 않는다.
 * 결제 판정·금액·게이트 순서는 바꾸지 않는다 — 최종 판정은 결제창과 서버가 한다.
 */
export function consultationPriceFacts(featureKey: string): ConsultationPriceFacts | null {
  const pricing = resolveServerFeaturePricing({ featureKey });
  if (!pricing || !(pricing.amountKRW > 0)) return null;
  // 서버 결제 정책에 이용권(PASS·FAMILY)이 없으면 이용권 줄을 그리지 않는다(fail-closed).
  const methods: string[] = getPaidFeaturePaymentPolicy(featureKey)?.allowedPaymentMethods || [];
  const tier = pricing.passExcluded || !methods.some((method) => method === "PASS" || method === "FAMILY")
    ? null
    : pricing.familyPassOnly ? "family" : describePassEligibility(pricing.amountKRW, null, "ko").minimumTier;
  return { amountKRW: pricing.amountKRW, price: won(pricing.amountKRW), passTier: tier ? passPlans[tier]?.name ?? null : null };
}
