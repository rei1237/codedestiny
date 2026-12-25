"use client";
import "./pass-selection.css";

import { getGiftGuidance } from "@/lib/payment/gift-policy.js";
import { trackConfirmedPurchase, trackEvent } from "@/lib/analytics";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import MoonIcon from "@/components/ui/MoonIcon";
import HoneyPassArtwork from "@/components/yeon/HoneyPassArtwork";
import { getCurrentLoadingLocale, type LoadingLocale } from "@/constants/loadingMessages";
import WithdrawModal from "../components/WithdrawModal";
import { usePaymentProcessing } from "../components/PaymentProcessingContext";
import type { PaymentLoadingProps } from "../components/common/PaymentLoading";
import { getSubscriptionTierLabel } from "../components/subscriptionNotice";
import { getAssetUrlFromPublicPath } from "@/lib/r2-public-url";
import {
  CURRENT_PASS_POLICY_VERSION,
  V4_PASS_POLICY_VERSION,
  v4PassPlan,
  PREVIOUS_PASS_POLICY_VERSION,
  previousPassPlan,
  PRIOR_PASS_POLICY_VERSION,
  currentPassPlan,
  priorPassPlan,
} from "@/lib/payment/pass-policy.js";
import { usePassSaleAvailabilityDetails } from "@/app/hooks/usePassSaleAvailability";
import { PASS_MONTHLY_WON } from "@/lib/payment/pass-pricing";
import { MoonShopMain, MoonShopSkeleton, MoonlightShopHero, ShopPigImage } from "./MoonShopFrame";
import HoneyExchange from "./HoneyExchange";
import { consultationResumePath, isLegacyPackShopEntry, readConsultationContext } from '../components/service-packs/consultation-context';
import { OwnedServicePacks } from "../components/service-packs/ServicePacks";
import { passFishCoverage } from "@/lib/payment/pass-fish-coverage.js";
import { localizedTier } from "@/app/yeongnyangi/_lib/consultation-locale-copy";
import {OwnedPassesSummary, usablePacks, type PackWalletView} from "../components/service-packs/OwnedPassesSummary";
import AccountStateCard, { accountLoginHref } from "../components/account/AccountStateCard";
import SubscriptionStatusCard from "./SubscriptionStatusCard";
import { authFetch, clearClientAuthState } from "../_lib/auth-client";
import { getApiBaseUrl } from "../_lib/api-config";
import { useAuthStore } from "../_lib/auth-store";
import { getAuthState, refreshAuth } from "../_lib/auth-store";
import { clearSubscriptionSnapshotForUser, saveSubscriptionSnapshotForUser } from "../_lib/billing-client";
import {
  clearMoonlightStoreSnapshot,
  fetchMoonlightStoreSnapshot,
  type MoonlightStoreSnapshot,
} from "../_lib/moonlight-store-snapshot";
import { checkoutEntryRuntime as checkoutEntry } from "@/app/_lib/legacy-core-runtime";
import { isAuthUserCacheVerified, persistSanitizedAuthUser, readSanitizedAuthUser, resolveAuthScopeFromUser } from "../_lib/auth-storage";
import { resolveMonthlyStoneBalance, resolveMonthlyStoneExpiresAt, formatMonthlyStoneExpiry } from "../_lib/monthly-stone";
import { describePaymentPhoneFailure, promptPaymentPhoneNumber } from "../_lib/payment-phone-prompt";
import { runAccessCheckWithTransientRetry } from "../_lib/consultationResultPolling";
import { refreshUserAccessAfterPayment, useUserAccess } from "../_lib/user-session-cache";
import PassCycleCard from "../components/PassCycleCard";
import { getPassTierLabel, isConsultationAllowanceExhausted } from "@/lib/payment/pass-eligibility";
import { useFortunePromoActive } from "../hooks/useFortunePromo";
import lightFortunes from "@/lib/payment/light-fortunes.generated.json";
import { isOpenEndedPassExpiry, openEndedPassLabel } from "@/lib/payment/pass-expiry";

type PaymentLoadingVariant = NonNullable<PaymentLoadingProps["variant"]>;

const GIFT_PROMO_LINE = "소중한 사람에게 선물해보세요";

// 이용권 안내(2026-12-22 사용자 요청: 구독처럼 쓰는 이용권을 연이·영냥이가 권한다).
// 실제 조건은 원화 단건 결제 · 자동 갱신 없음 · 기간 제한 없음이다. 무제한·자동 결제·해지권으로 읽히는 말은 쓰지 않는다.
const PASS_PITCH_VOICES = [
  { name: "연이", image: "/assets/yeoni/honey-passes/pitch-yeoni-v2-192.webp", line: "상담을 여러 번 보실 거라면 꿀단지에 한 번 담아 두세요. 볼 때마다 결제하지 않고 한도 안에서 꺼내 쓰시면 돼요." },
  { name: "영냥이", image: "/assets/yeoni/honey-passes/pitch-yn-v2-192.webp", line: "등급에 따라 영냥이 상담도 이용권으로 열 수 있다냥. 기간 걱정 없이 천천히 꺼내 쓰라냥." },
] as const;
const PASS_PITCH_STEPS = ["이용권 고르기", "원화로 한 번 결제", "상담마다 꺼내 쓰기"] as const;
const PASS_PITCH_FOR = ["상담을 여러 번 보실 분", "고민을 나눠 차근차근 묻고 싶은 분", "매번 결제하기 번거로운 분"] as const;

/* ══════════════════════════════════════════════════════════════════
   타입 정의
══════════════════════════════════════════════════════════════════ */

type AuthUser = {
  id?: string;
  userId?: string;
  _id?: string;
  uid?: string;
  name?: string;
  email?: string;
  phone?: string;
  phoneNumber?: string;
  role?: "user" | "admin";
  monthlyStoneBalance?: number;
  monthlyCredits?: number;
  profileSubscription?: {
    tier?: string;
    isActive?: boolean;
    expiresAt?: string | null;
    profileLimit?: number;
    durationMonths?: number;
    membershipCreditBalance?: number;
    membershipCreditGranted?: number;
    membershipCreditUsed?: number;
  };
};

type PrepareSubscriptionOrderResponse = {
  message?: string;
  // 409 는 한 가지가 아니다. IDEMPOTENCY_CONFLICT 는 새 키로 다시 물으면 풀리고,
  // SUBSCRIPTION_DOWNGRADE_BLOCKED 는 정책상 확정 거절이다 — 둘을 같은 토스트로 접으면 안 된다.
  code?: string;
  order?: {
    status?: string;
    purchaseType?: "SELF" | "GIFT";
    merchantUid: string;
    customerUid: string;
    // 서버가 결제창용 구매자 정보를 주문 응답에 실어 보낸다(worker/routes/payments.js buildSinglePaymentCustomer).
    // 이걸 쓰면 결제창 직전의 GET /api/me/payment-phone 왕복이 통째로 사라진다.
    customer?: { fullName?: string; email?: string; phoneNumber?: string };
    tier: "standard" | "premium" | "vvip" | "family";
    planId: string;
    durationMonths: number;
    paymentAmount: number;
    paypalCharge?: import("@/js/core/checkout-entry.js").PaypalCharge | null;
    productName: string;
    productType: "membership_pass";
    profileLimit: number;
    durationDays: number;
    // 해외 발급 카드 결제창 노출 판정(worker/payments/foreign-card-policy.js). offered === true 일 때만 bypass 를 싣는다.
    foreignCard?: { offered?: boolean; reason?: string; policyVersion?: string } | null;
  };
};

// 결제방식 모달이 열릴 때 미리 돌려두는 이용권 결제 준비 1건.
// settled 는 "클릭 시점에 이미 준비가 끝났는가"를 판단해 불필요한 대기 오버레이를 건너뛰는 데 쓴다.
type SubscriptionPrepareAttempt = {
  status: number;
  data: PrepareSubscriptionOrderResponse & { ok?: boolean };
};

type SubscriptionPrepareEntry = {
  planId: string;
  method: string;
  idempotencyKey: string;
  settled: boolean;
  promise: Promise<SubscriptionPrepareAttempt>;
};

const KKULKKUL_POINTS_LOGO_PUBLIC_PATH = "/icons/app-logo-512.webp";
const KKULKKUL_POINTS_LOGO_URL = getAssetUrlFromPublicPath(KKULKKUL_POINTS_LOGO_PUBLIC_PATH);

type ConfirmResponse = {
  message?: string;
  idempotent?: boolean;
  user?: {
    id: string;
    points: number;
  };
  payment?: PaymentHistoryItem;
};

type SinglePaymentConfirmPayload = {
  impUid: string;
  merchantUid?: string;
  paymentAmount?: number;
  chargePoints?: number;
  paymentType?: "digital_content";
  productId?: string;
  featureKey?: string;
  productName?: string;
  paymentMethod?: string;
};

type PendingSinglePaymentConfirm = {
  payload: SinglePaymentConfirmPayload;
  fromRedirect: boolean;
};

type MonthlyCreditLedgerItem = {
  id: string;
  type: "MONTHLY_CREDIT_GRANT" | "MONTHLY_CREDIT_SPEND" | "MONTHLY_CREDIT_REFUND" | string;
  amount: number;
  beforeBalance?: number;
  afterBalance?: number;
  reason?: string;
  sourceId?: string;
  serviceKey?: string;
  createdAt?: string;
  metadata?: Record<string, unknown>;
};

type ConfirmSubscriptionResponse = {
  code?: string;
  retryable?: boolean;
  activationPending?: boolean;
  pollUrl?: string;
  purchaseType?: "SELF" | "GIFT";
  giftId?: string;
  message?: string;
  idempotent?: boolean;
  user?: {
    id: string;
    points: number;
  };
  subscription?: SubscriptionStatus & {
    source?: "card" | "pass" | "monthly_credit";
    customerUid?: string;
    paymentMethod?: string;
    nextBillingAt?: string | null;
    lastBillingStatus?: string;
    membershipCreditBalance?: number;
    membershipCreditCost?: number;
  };
  monthlyCredits?: number;
  monthlyCreditLedger?: MonthlyCreditLedgerItem | null;
};

type SubscriptionConfirmPayload = {
  purchaseType?: "SELF" | "GIFT";
  impUid?: string;
  merchantUid?: string;
  tier: string;
  planId?: string;
  durationMonths: number;
  durationDays?: number;
  amount?: number;
  currency?: string;
  productType: string;
  customerUid?: string;
  paymentMethod?: string;
  requestId?: string;
};

type PendingSubscriptionConfirm = {
  payload: SubscriptionConfirmPayload;
  fromRedirect: boolean;
  /** 결제가 끝난(또는 부팅 재확인이면 결제창을 연) 시각. 결제 직후 PG 미반영(PG_PAYMENT_NOT_PAID) 유예의 기준이다. */
  startedAt?: number;
};

type PaymentHistoryItem = {
  id: string;
  impUid?: string;
  merchantUid?: string;
  paymentAmount: number;
  coinPrice?: number;
  membershipCreditCost?: number;
  chargedPoints: number;
  paymentMethod: string;
  paymentMethodLabel?: string;
  paymentType?: string;
  accessType?: string;
  status: "pending" | "paid" | "processing" | "success" | "fulfilled" | "retryable" | "failed" | "cancelled" | "refunded";
  createdAt?: string;
  updatedAt?: string;
  paidAt?: string;
  approvalNumber?: string | null;
  receiptUrl?: string | null;
  cancelledAt?: string | null;
  /** 이용권으로 커버돼 결제 없이 이용한 합성 행. 취소·영수증 대상이 아니다. */
  isPassAccess?: boolean;
  /** 이용권이 없었다면 냈을 정가(원). 합성 행에만 채운다. */
  passListPriceWon?: number;
};

/** /api/payments/me가 내려주는 이용권 혜택 흐름 기록(PointHistory) 중 주문 내역에 필요한 부분만. */
type PointHistoryEntry = {
  id?: string;
  featureKey?: string;
  reason?: string;
  createdAt?: string;
  accessMethod?: string;
  accessType?: string;
  coinPrice?: number;
  requestId?: string;
  passTier?: string;
};

/* ── 프로필 이용권 타입 ───────────────────────────────────────── */
type SubscriptionTier = "free" | "standard" | "premium" | "vvip" | "family";

type SubscriptionStatus = {
  passPolicyVersion?: string;
  tier:               SubscriptionTier;
  source?:            "card" | "pass" | "monthly_credit";
  isActive:           boolean;
  startedAt?:         string | null;
  expiresAt:          string | null;
  profileLimit:       number; // 0 = unlimited
  durationMonths?:    number;
  lowBalanceWarning?: boolean;
  cancelAtPeriodEnd?: boolean;
  cancelRequestedAt?: string | null;
  freeLimit?: number;
};

type SubscriptionPlan = {
  id:           string;
  tier:         "standard" | "premium" | "vvip" | "family";
  planId:       string;
  title:        string;
  wonPrice:     number;
  baseWonPrice: number;
  durationMonths: 1;
  productType:  "membership_pass";
  profileLimit: number | null; // null = unlimited
  freeUpTo:     number | null; // null = Family all-inclusive, number = normal paid-service pass limit
  theme:        "amber" | "rose" | "purple";
  features:     string[];
  badge?:       string;
};

type MeResponse = {
  ok?: boolean;
  success?: boolean;
  message?: string;
  // 서버가 User 문서를 못 읽고 안전 기본값을 돌려준 응답 표식. 이때의 잔량 0 은 계산 결과가 아니다.
  userFound?: boolean;
  source?: string;
  subscription?: Record<string, unknown> | null;
  subscriptions?: Record<string, unknown>[];
  data?: {
    balance?: number;
    payments?: PaymentHistoryItem[];
    transactions?: PointHistoryEntry[];
    degradedMonthlyCredits?: boolean;
    monthlyCredits?: number;
    membershipCreditBalance?: number;
    monthlyCreditLedgers?: MonthlyCreditLedgerItem[];
    historyDeferred?: boolean;
    storeSnapshot?: MoonlightStoreSnapshot;
    subscription?: Record<string, unknown> | null;
    subscriptions?: Record<string, unknown>[];
  };
  user?: {
    id: string;
    name: string;
    email: string;
    points: number;
    monthlyCredits?: number;
  };
  payments?: PaymentHistoryItem[];
  pointHistories?: PointHistoryEntry[];
  monthlyCreditLedgers?: MonthlyCreditLedgerItem[];
};

type PendingOrder = {
  merchantUid: string;
  paymentAmount: number;
  chargePoints?: number;
  coinPrice?: number;
  productId?: string;
  featureKey?: string;
  productName?: string;
  paymentMethod: string;
};

const PENDING_SINGLE_PAYMENT_CONFIRM_KEY = "fortune_pending_single_payment_confirm";

type PendingSinglePaymentSession = {
  impUid: string;
  merchantUid?: string;
};

function savePendingSinglePaymentSession(payload: PendingSinglePaymentSession) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(PENDING_SINGLE_PAYMENT_CONFIRM_KEY, JSON.stringify(payload));
  } catch {
    /* sessionStorage can be unavailable in privacy-restricted browsers. */
  }
}

function readPendingSinglePaymentSession(): PendingSinglePaymentSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(PENDING_SINGLE_PAYMENT_CONFIRM_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingSinglePaymentSession;
    return parsed?.impUid ? parsed : null;
  } catch {
    return null;
  }
}

function clearPendingSinglePaymentSession() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(PENDING_SINGLE_PAYMENT_CONFIRM_KEY);
  } catch {
    /* noop */
  }
}

type PendingSubscriptionOrder = {
  merchantUid: string;
  customerUid: string;
  tier: "standard" | "premium" | "vvip" | "family";
  planId?: string;
  passPolicyVersion?: string;
  durationMonths?: number;
  paymentMethod: string;
};

type PointStateStatus = "idle" | "loading" | "ready" | "error";

function getPaymentErrorStatus(error: unknown): number | null {
  if (!error || typeof error !== "object" || !("status" in error)) return null;
  const status = Number((error as { status?: unknown }).status);
  return Number.isFinite(status) ? status : null;
}

/** 결제 직후 PG 가 아직 paid 를 못 본 구간. 이 안의 PG_PAYMENT_NOT_PAID 는 실패가 아니라 '확인 중'이다. */
const PENDING_SUBSCRIPTION_NOT_PAID_GRACE_MS = 10 * 60 * 1000;
/** 지급 대기·결제 직후 미확정의 자동 재확인 간격(약 3→5→10→20초, 이후 20초)과 주문당 총 예산(약 2분). */
const SUBSCRIPTION_AUTO_RECHECK_DELAYS_MS = [3000, 5000, 10000, 20000];
const SUBSCRIPTION_AUTO_RECHECK_BUDGET_MS = 2 * 60 * 1000;

function isPgNotPaidConfirmError(error: unknown): boolean {
  return !!error && typeof error === "object" && "code" in error
    && (error as { code?: unknown }).code === "PG_PAYMENT_NOT_PAID";
}

/**
 * 이용권 확정을 '확인 중'으로 두고 대기 기록을 지킬 오류인가.
 * 🔴 결제 직후의 PG_PAYMENT_NOT_PAID(서버 409 retryable, 구 계약 422)는 PG 반영 지연이다 — 예전에는
 *    이것을 실패로 보고 대기 기록을 버린 뒤 오류 토스트를 띄워, 곧 승인되는 결제가 '조회 멈춤'으로 보였다.
 *    유예(startedAt 기준 10분)를 넘기면 종전처럼 실패로 확정한다(결제창을 닫고 떠난 주문).
 */
function isUncertainSubscriptionConfirmError(error: unknown, startedAt?: number, now: number = Date.now()): boolean {
  if (isUncertainPaymentConfirmError(error)) return true;
  if (!isPgNotPaidConfirmError(error)) return false;
  const started = Number(startedAt);
  return Number.isFinite(started) && started > 0 && now - started < PENDING_SUBSCRIPTION_NOT_PAID_GRACE_MS;
}

/** 다음 자동 재확인까지의 대기(ms). 예산(약 2분)을 넘기면 null — 그때부터는 수동 '다시 확인' 버튼이다. */
function nextSubscriptionAutoRecheckDelay(attempt: number, elapsedMs: number): number | null {
  const delays = SUBSCRIPTION_AUTO_RECHECK_DELAYS_MS;
  const delay = delays[Math.min(Math.max(0, attempt), delays.length - 1)];
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0 || elapsedMs + delay > SUBSCRIPTION_AUTO_RECHECK_BUDGET_MS) return null;
  return delay;
}

function assertSubscriptionGrantReady(data: ConfirmSubscriptionResponse): void {
  if (data.code === "GRANT_PENDING" || data.activationPending === true) {
    throw Object.assign(new Error("결제는 확인되었으며 이용권 지급을 확인하고 있어요."), {
      status: 425,
      code: "GRANT_PENDING",
    });
  }
}

function isUncertainPaymentConfirmError(error: unknown): boolean {
  const status = getPaymentErrorStatus(error);
  return status === null || status === 408 || status === 425 || status === 429 || status >= 500;
}

type PaymentFailureReportPayload = {
  merchantUid?: string;
  impUid?: string;
  reasonCode: string;
  reasonMessage: string;
  paymentMethod?: string;
};

type PortOnePaymentResponse = {
  paymentId?: string;
  transactionType?: string;
  code?: string;
  message?: string;
  error_msg?: string;
  errorMsg?: string;
};

type PortOnePaymentConfig = {
  /** 카카오페이처럼 이니시스와 다른 채널을 쓰는 수단용 채널키. 서버 config 가 실어 준다. */
  kakaopayChannelKey?: string;
  ok?: boolean;
  provider?: string;
  pg?: string;
  storeId: string;
  channelKey: string;
  noticeUrl?: string;
  currency?: "CURRENCY_KRW" | "KRW" | string;
  payMethod?: "CARD" | string;
  message?: string;
};

type PortOneCustomer = {
  customerId: string;
  fullName: string;
  phoneNumber?: string;
  email: string;
};

type PortOnePaymentRequest = {
  storeId: string;
  channelKey: string;
  paymentId: string;
  orderName: string;
  totalAmount: number;
  currency: string;
  payMethod: string;
  redirectUrl: string;
  customer: PortOneCustomer;
  customData: Record<string, unknown>;
  noticeUrls?: string[];
  /** 결제창 UI 언어. 값의 범위는 js/core/checkout-entry.js 의 pgWindowLocale 머리주석 참고. */
  locale?: "KO_KR" | "EN_US" | "ZH_CN";
  /**
   * PG 사별 원본 파라미터 통로. 이니시스는 P_RESERVED 한 줄에 `KEY=VALUE` 를 담고,
   * global_visa3d=Y 가 모바일 결제창의 해외카드 노출 옵션이다(portoneBypass 머리주석).
   */
  bypass?: { inicis_v2?: { P_RESERVED?: string[] } };
  /**
   * 상품권 종류. PortOne V2 는 payMethod:"GIFT_CERTIFICATE" 에 이 값을 **필수**로 요구하고,
   * 없으면 결제창을 그리기 전에 거절한다. 값은 js/core/checkout-entry.js 의 표가 정한다.
   */
  giftCertificate?: { giftCertificateType: string };
};

/** Toast 알림 하나의 데이터 구조 */
type ToastItem = {
  id: number;
  type: "error" | "success" | "info";
  text: string;
};

declare global {
  interface Window {
    CODE_DESTINY_API_BASE_URL?: string;
    PortOne?: {
      requestPayment: (request: PortOnePaymentRequest) => Promise<PortOnePaymentResponse>;
    };
  }
}

/* ══════════════════════════════════════════════════════════════════
   상수 정의
══════════════════════════════════════════════════════════════════ */

const PORTONE_MOBILE_REDIRECT_PATH = process.env.NEXT_PUBLIC_PORTONE_MOBILE_REDIRECT_PATH || "/points";
const PORTONE_SDK_READY_TIMEOUT_MS = 8000; // 셸 CD_PORTONE_SDK_BUDGET_MS 와 같은 예산 — 클릭 제스처가 살아 있는 동안 실패를 알린다
const PAYMENT_ACTION_LOCK_TTL_MS = 15 * 60 * 1000;
const PAYMENT_REDIRECT_LOCK_TTL_MS = 90 * 1000;
const PAYMENT_REDIRECT_LOCK_PREFIX = "fortune_payment_redirect_confirm_lock:";

const EMAIL_REGEX = /^[^@\s]+@[^\s@]+\.[^\s@]+$/;

function normalizePortoneEmail(input?: string): string {
  return String(input || "").trim();
}

function isValidEmail(input: string): boolean {
  return EMAIL_REGEX.test(normalizePortoneEmail(input));
}

function pickPhoneNumber(user: AuthUser | null): string | undefined {
  const source = String(user?.phoneNumber || user?.phone || "").trim();
  const cleaned = source ? source.replace(/\D+/g, "") : "";
  return cleaned || undefined;
}

function normalizePaymentPhoneNumber(value: string): string {
  const digits = String(value || "").replace(/\D+/g, "");
  const normalized = digits.startsWith("82") && digits.length >= 11 ? `0${digits.slice(2)}` : digits;
  return /^01\d{8,9}$/.test(normalized) ? normalized : "";
}

async function getSavedPaymentPhoneNumber(apiBase: string): Promise<string> {
  // 결제창 직전 경로라 일시적 503 하나가 결제를 통째로 막는다 — 공용 완충으로 흡수한다.
  const attempt = await runAccessCheckWithTransientRetry(async () => {
    const response = await authFetch(`${apiBase}/api/me/payment-phone`, {
      method: "GET",
      credentials: "include",
  }, {
    retryOn401: true,
    apiBase,
    clientSource: "app:points",
  });
    const parsed = await safeParseJson<{ phoneNumber?: string; phone?: string; message?: string }>(response);
    return { status: response.status, data: { ...parsed, ok: response.ok } };
  }, { maxAttempts: 1, baseDelayMs: 700 });

  if (attempt.data.ok !== true) {
    throw new Error(attempt.data.message || "결제용 휴대폰 번호를 확인하지 못했습니다.");
  }
  return normalizePaymentPhoneNumber(attempt.data.phoneNumber || attempt.data.phone || "");
}

/**
 * 지금 번호를 가져올 수 있는 소셜 공급자. 판정은 서버가 한다(계정 연결 ∩ 동의항목 승인).
 *
 * 🔴 실패를 던지지 않는다 — 이건 가속 버튼을 띄울지 말지의 재료일 뿐이라, 못 물어보면
 * 버튼이 안 뜨고 직접 입력만 남으면 된다. 던지면 번호 입력 자체가 막힌다.
 */
async function getSocialPhoneProviders(apiBase: string): Promise<string[]> {
  try {
    const response = await authFetch(`${apiBase}/api/me/payment-phone`, {
      method: "GET",
      credentials: "include",
    }, {
      retryOn401: true,
      apiBase,
      clientSource: "app:points",
    });
    if (!response.ok) return [];
    const parsed = await safeParseJson<{ socialPhoneProviders?: string[] }>(response);
    return Array.isArray(parsed?.socialPhoneProviders) ? parsed.socialPhoneProviders : [];
  } catch {
    return [];
  }
}

async function savePaymentPhoneNumber(apiBase: string, phoneNumber: string, consented: boolean): Promise<string> {
  const response = await authFetch(`${apiBase}/api/me/payment-phone`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    // phoneConsent 는 모달에서 받은 동의를 서버에 남기기 위한 값이다(제22조 입증책임).
    body: JSON.stringify({ phone: phoneNumber, phoneConsent: consented === true }),
    }, {
      retryOn401: true,
      apiBase,
      clientSource: "app:points",
    });
  const payload = await safeParseJson<{ phoneNumber?: string; phone?: string; message?: string; code?: string }>(response);
  if (!response.ok) throw new Error(describePaymentPhoneFailure(response.status, payload));
  return normalizePaymentPhoneNumber(payload.phoneNumber || payload.phone || phoneNumber);
}

async function ensurePaymentPhoneNumber(
  apiBase: string,
  user: AuthUser | null,
  prefetchedSaved?: Promise<string> | null,
  serverConfirmedNoPhone = false,
): Promise<string> {
  // 서버 값이 진실의 원천이다 — localStorage(fortune_auth_user)의 phoneNumber는 결제 UX용
  // 임시 프리필일 뿐이라 먼저 신뢰하지 않는다. 서버 조회가 비었거나 실패했을 때만(네트워크 문제 등)
  // 결제가 완전히 막히지 않도록 로컬 값으로 최후 폴백한다.
  // prompt 는 절대 프리페치하지 않는다 — 조회분만 미리 받고, 입력이 필요하면 이 시점에 띄운다.
  // 🔴 셸·dp 와 같은 단축(2026-08-15): prepare 응답의 customer.email 이 채워져 왔다면 서버가
  // User 문서를 읽고 customer 를 만든 것이고, 그때 비어 있던 phoneNumber 는 이 조회가 읽을 값과
  // 같은 필드·같은 복호화의 결과다 — 다시 물어도 같은 "" 이므로 왕복 1회를 버린다.
  const saved = serverConfirmedNoPhone
    ? ""
    : await (prefetchedSaved || getSavedPaymentPhoneNumber(apiBase)).catch(() => "");
  if (saved) return saved;
  const cachedUser = readSanitizedAuthUser() as AuthUser | null;
  const current = normalizePaymentPhoneNumber(user?.phoneNumber || user?.phone || cachedUser?.phoneNumber || cachedUser?.phone || "");
  if (current) return current;
  // 모달이 저장까지 끝낸 번호를 돌려준다(인앱 웹뷰에서 억제되는 window.prompt 대체).
  const nextPhone = await promptPaymentPhoneNumber({
    normalize: normalizePaymentPhoneNumber,
    onSave: (phone, consented) => savePaymentPhoneNumber(apiBase, phone, consented),
    // 가속기. 조회·팝업이 모두 실패해도 위 직접 입력이 그대로 남는다.
    socialConsent: {
      listProviders: () => getSocialPhoneProviders(apiBase),
      startUrl: (provider) => `${apiBase}/api/auth/oauth/${provider}/start?mode=phone-consent`,
      readSavedPhoneNumber: () => getSavedPaymentPhoneNumber(apiBase),
    },
  });
  if (!nextPhone) throw new Error("단건 결제를 진행하려면 구매자 휴대폰 번호가 필요합니다.");
  const latestUser = readSanitizedAuthUser() as AuthUser | null;
  if (latestUser) persistSanitizedAuthUser({ ...latestUser, phoneNumber: nextPhone, phone: latestUser.phone || nextPhone });
  return nextPhone;
}

function buildPortOneCustomer(user: AuthUser | null, paymentId: string, phoneNumber?: string): PortOneCustomer {
  const cachedUser = readSanitizedAuthUser() as AuthUser | null;
  const merged = { ...(cachedUser || {}), ...(user || {}) } as AuthUser;
  const fullName = String(merged.name || "회원").trim();
  const email = normalizePortoneEmail(merged.email);
  const customerId = String(merged.id || merged.userId || merged.uid || merged._id || paymentId).trim();
  const resolvedPhoneNumber = normalizePaymentPhoneNumber(phoneNumber || pickPhoneNumber(merged) || "");

  const fallbackEmailId = customerId.replace(/[^a-zA-Z0-9._-]/g, "").slice(-24) || "guest";

  return {
    customerId,
    fullName,
    email: isValidEmail(email) ? email : `buyer-${fallbackEmailId}@code-destiny.com`,
    phoneNumber: resolvedPhoneNumber,
  };
}

const SUBSCRIPTION_DURATION_OPTIONS = [
  { months: 1, label: "30d", discount: 0, badge: "" },
] as const;

/* freeUpTo 는 서버 정본 worker/lib/profile-limits.js 의 PASS_LIMITS(코인) 사본이다 — 프론트는
   worker/ 를 import 할 수 없다. 2026-08-24: 50 / 100 / 200 = 5,000 / 10,000 / 20,000원.
   대조 가드: scripts/verify-pass-tier-policy.mjs
   ⚠️ features 의 under3000·under5000·under10000 은 **플랜별 네임스페이스 안의 키 이름일 뿐**이며
   금액을 뜻하지 않는다(각 플랜의 planFeatures 아래에서만 해석된다). 실제 문구는 그 아래 카피
   테이블에 있고, 지금 값은 5천원급/1만원급/2만원급이다. 키 이름 정리는 이 페이지 개편 때 함께 한다. */
const SUBSCRIPTION_BASE_PLANS = [
  {
    tier:         "standard",
    title:        "standard",
    baseWonPrice: PASS_MONTHLY_WON.standard,
    profileLimit: null,
    freeUpTo:     50,
    theme:        "amber",
    badge:        "",
    features:     [
      "under3000",
      "monthlyCap",
      "over3000Single",
      "pdfSingle",
      "activeImmediately",
      "notAutoBilling",
    ],
  },
  {
    tier:         "premium",
    title:        "premium",
    baseWonPrice: PASS_MONTHLY_WON.premium,
    profileLimit: null,
    freeUpTo:     100,
    theme:        "rose",
    features:     [
      "under5000",
      "monthlyCap",
      "over5000Single",
      "pdfSingle",
      "activeImmediately",
      "notAutoBilling",
    ],
    badge:        "recommended",
  },
  {
    tier:         "vvip",
    title:        "vvip",
    baseWonPrice: PASS_MONTHLY_WON.vvip,
    profileLimit: null,
    freeUpTo:     200,
    theme:        "purple",
    features:     [
      "under10000",
      "monthlyCap",
      "over10000Single",
      "pdfSingle",
      "activeImmediately",
      "notAutoBilling",
    ],
    badge:        "vvip",
  },
  {
    tier:         "family",
    title:        "family",
    baseWonPrice: PASS_MONTHLY_WON.family,
    profileLimit: null,
    freeUpTo:     null,
    theme:        "purple",
    features:     [
      "monthlyCap",
      "allPaidPdf",
      "notAutoBilling",
    ],
    badge:        "family",
  },
] as const;

const LEGACY_SUBSCRIPTION_PLANS: SubscriptionPlan[] = SUBSCRIPTION_BASE_PLANS.flatMap((base) =>
  SUBSCRIPTION_DURATION_OPTIONS.map((duration) => ({
    ...base,
    id: `${base.tier}_${duration.months}m`,
    planId: `${base.tier}_${duration.months}m`,
    durationMonths: duration.months,
    productType: "membership_pass",
    title: `${base.title} · ${duration.label}`,
    wonPrice: Math.round(base.baseWonPrice * duration.months * (1 - duration.discount)),
    badge: duration.badge || base.badge,
    features: base.features.map((feature) =>
      feature
    ),
  }))
);

const SUBSCRIPTION_PLANS: SubscriptionPlan[] = LEGACY_SUBSCRIPTION_PLANS.map(p => {
  const next = currentPassPlan(p.tier)!;
  return { ...p, id: next.planId, planId: next.planId, wonPrice: next.wonPrice, baseWonPrice: next.wonPrice,
    freeUpTo: p.tier === "family" ? null : next.maxCoveredCoin };
});

const SUBSCRIPTION_TIER_RANK: Record<SubscriptionTier, number> = {
  free: 0,
  standard: 1,
  premium: 2,
  vvip: 3,
  family: 4,
};

function getSubscriptionTierRank(tier: SubscriptionTier | string | null | undefined) {
  const normalized = String(tier || "free").toLowerCase() as SubscriptionTier;
  return SUBSCRIPTION_TIER_RANK[normalized] ?? 0;
}

function getSubscriptionPolicyFreeLimit(
  tier: SubscriptionTier | string | null | undefined,
  policyVersion = "legacy",
) {
  const normalized = normalizeSubscriptionTier(tier);
  if (policyVersion === PREVIOUS_PASS_POLICY_VERSION) return previousPassPlan(normalized)?.maxCoveredCoin || 0;
  if (policyVersion === CURRENT_PASS_POLICY_VERSION) return currentPassPlan(normalized)?.maxCoveredCoin || 0;
  if (policyVersion === V4_PASS_POLICY_VERSION) return v4PassPlan(normalized)?.maxCoveredCoin || 0;
  if (policyVersion === PRIOR_PASS_POLICY_VERSION) return priorPassPlan(normalized)?.maxCoveredCoin || 0;
  if (normalized === "family") return 999999999;
  if (normalized === "vvip") return 100;
  if (normalized === "premium") return 50;
  if (normalized === "standard") return 30;
  return 0;
}

function getSubscriptionPolicyProfileLimit(_tier: SubscriptionTier | string | null | undefined) {
  return 0;
}

const FLOWER_ADMIN_TOKEN_RE = /^[A-Za-z0-9_-]{20,}\.[0-9a-f]{64}$/;

function hasFlowerAdminPasswordSession(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return String(sessionStorage.getItem("flower_admin_password_ok") || "") === "1";
  } catch {
    return false;
  }
}

function isFlowerAdminSessionClient(): boolean {
  if (typeof window === "undefined") return false;
  if (!hasFlowerAdminPasswordSession()) return false;
  try {
    const token = String(sessionStorage.getItem("flower_admin_token") || "");
    if (FLOWER_ADMIN_TOKEN_RE.test(token)) return true;
  } catch {}
  try {
    const token = String(localStorage.getItem("flower_admin_token") || "");
    if (FLOWER_ADMIN_TOKEN_RE.test(token)) return true;
  } catch {}
  return false;
}

function getFlowerAdminTokenClient(): string {
  if (typeof window === "undefined") return "";
  if (!hasFlowerAdminPasswordSession()) return "";
  try {
    const token = sessionStorage.getItem("flower_admin_token");
    if (token && FLOWER_ADMIN_TOKEN_RE.test(String(token))) return String(token);
  } catch {}
  try {
    const token = localStorage.getItem("flower_admin_token");
    if (token && FLOWER_ADMIN_TOKEN_RE.test(String(token))) return String(token);
  } catch {}
  return "";
}

type PointsPageCopy = {
  defaultUserName: string;
  defaultMemberName: string;
  /** 가격 줄 꼬리("· 기간 제한 없음"). 2026-10-11 이용권은 기간이 없다. */
  periodLabel: string;
  /** 상담 한도를 다 써도 이용권은 유지된다는 고지. */
  passTerminationNote: string;
  /** 이용권 카드의 라이트 운세 줄. */
  passLightLine: (count: number, amount: string) => string;
  passCommonLine: (count: number) => string;
  /** 이용권 카드 묶음 제목. 판매 중인 영냥이 전용 이용권이 없어(SERVICE_PACK_SALE_IDS=[]) 묶음은 하나다. */
  passGroupTitle: string;
  /** 상점 머리의 상담 방법 안내 링크(Tertiary). */
  passMethodsLink: string;
  passConsultLimit: (amount: string) => string;
  passReachNone: string;
  passReachFish: (fish: string) => string;
  passReachFusion: (assorted: string, omakase: string) => string;
  passCount: (fish: string, count: number) => string;
  passCountsLine: (counts: string) => string;
  passDetails: string;
  passBackToConsultation: string;
  heldPass: string;
  allPaidPdfPolicy: string;
  generalLimitPolicy: (value: string) => string;
  familyValueLine: (duration: string) => string;
  planValueLine: (value: string, duration: string) => string;
  monthlyCreditValue: (amount: number, locale: string) => string;
  won: (amount: number, locale: string) => string;
  planTitles: Record<SubscriptionTier, string>;
  planBadges: Record<string, string>;
  planFeatures: Record<SubscriptionTier, Record<string, string>>;
  pointPackages: Record<string, { title: string; description: string }>;
  paymentMethods: Record<string, { label: string; desc: string }>;
  paymentStatuses: Record<string, string>;
  subscriptionAria: string;
  toastCloseLabel: string;
  monthlyBonusAria: string;
  walletAria: string;
  refundAgreement: string;
  passAlt: string;
  wonSinglePaymentAria: string;
  paymentFailureGuide: string[];
  accountInfoAria: string;
  dangerDeleteLines: string[];
  closeLabel: string;
  currentPlan: string;
  lowerTierBlocked: string;
  lowerTierBlockedHelp: string;
  activePassLabel: string;
  currentPassAria: string;
  passRemainingTitle: string;
  monthlyBonusPendingTitle: string;
  monthlyBonusEmptyTitle: string;
  passOrderHistoryPendingTitle: string;
  passCycleAria: string;
  passCycleTitle: string;
  passCycleSummary: (spent: string, cap: string) => string;
  passCycleRemaining: (remaining: string) => string;
  subscriptionPaymentChoiceTitle: string;
  passWonOnlyNotice: string;
  passConditionsTitle: string;
  giftActivationNotice: string;
  selfActivationNotice: string;
  passWonOnlyActivationNotice: string;
  monthlyStoneNotUsableForPass: string;
  giftPendingRefundNotice: string;
  passRefundWindowNotice: string;
  refundPolicyLinkLabel: string;
  giftPrepareLegend: string;
  giftNoAccountNotice: string;
  giftSenderNameLabel: string;
  giftRecipientNameLabel: string;
  giftMessageLabel: string;
  giftGuidanceSummaryLabel: string;
  contentValueWonNotice: string;
};

const POINTS_PAGE_COPY: Record<LoadingLocale, PointsPageCopy> = {
  ko: {
    defaultUserName: "사용자",
    defaultMemberName: "회원",
    periodLabel: "기간 제한 없음",
    passTerminationNote: "상담 한도를 다 써도 이용권은 유지되고 라이트 운세를 계속 이용할 수 있습니다. 다시 구매하면 새 상담 한도로 시작합니다. 이용 가능한 가장 낮은 상담 금액보다 남은 한도가 적으면 상담 한도가 소진됩니다. 이때 다시 구매하면 남은 한도는 이월되지 않습니다.",
    // 영냥이 범위는 등급마다 다르다(작은 꿀단지는 대상 아님) — "모든 꿀단지 공통"에 넣지 않는다. 정본 pass-fish-coverage.js
    passCommonLine: (count) => `모든 꿀단지 공통: 라이트 운세 ${count}종 무제한 · 기간 제한 없음 · 영냥이 상담 범위는 꿀단지마다 달라요`,
    passGroupTitle: "꿀꿀운세에서 쓰고, 등급에 따라 영냥이 상담까지 쓰는 꿀단지",
    passMethodsLink: "상담 방법과 결과 예시 보기",
    passConsultLimit: (amount) => `상담 한도 ${amount}`,
    passReachNone: "영냥이 상담은 대상이 아니에요",
    passReachFish: (fish) => `영냥이 ${fish}까지`,
    passReachFusion: () => "영냥이 모둠·오마카세까지",
    passCount: (fish, count) => `${fish} ${count}회`,
    passCountsLine: (counts) => `한 생선만 쓰면 ${counts}`,
    passDetails: "자세한 조건",
    passBackToConsultation: "이번 상담으로 돌아가기", passLightLine: (count, amount) => `라이트 운세 ${count}종 횟수 제한 없이 · 지금 유료인 운세 기준 ${amount} 상당`,
    heldPass: "보유 이용권",
    allPaidPdfPolicy: "건당 금액 상한 없음 · 최대 35만원 상당",
    generalLimitPolicy: (value) => `일반 ${value} 이하 이용 가능`,
    familyValueLine: (duration) => `패밀리 꿀단지 혜택 · 최대 35만원 상당 · ${duration}`,
    planValueLine: (value, duration) => `${value} 이하 기능 · ${duration}`,
    monthlyCreditValue: (amount, locale) => `${Math.max(0, Math.floor(Number(amount || 0))).toLocaleString(locale)} 월정석`,
    won: (amount, locale) => `${Number(amount || 0).toLocaleString(locale)}원`,
    planTitles: {
      free: "무료 플랜",
      standard: "작은 꿀단지",
      premium: "중간 꿀단지",
      vvip: "큰 꿀단지",
      family: "패밀리 꿀단지",
    },
    planBadges: {
      recommended: "추천",
      family: "영냥이까지",
      vvip: "꽃돼지 최상위",
    },
    planFeatures: {
      free: {},
      standard: {
        under3000: "5천원급 콘텐츠까지 이용",
        monthlyCap: "최대 2만원 상당",
        over3000Single: "이용 한도를 다 쓸 때까지 작은 꿀단지 혜택 유지",
        pdfSingle: "PDF 상품 조건은 결제 전 안내",
        activeImmediately: "결제 즉시 이용권 활성화",
        notAutoBilling: "원화 단건 결제로 구매 가능",
      },
      premium: {
        under5000: "1만원급 콘텐츠까지 이용",
        monthlyCap: "최대 6만원 상당",
        over5000Single: "이용 한도를 다 쓸 때까지 중간 꿀단지 혜택 유지",
        pdfSingle: "PDF 상품 조건은 결제 전 안내",
        activeImmediately: "결제 즉시 이용권 활성화",
        notAutoBilling: "원화 단건 결제로 구매 가능",
      },
      vvip: {
        under10000: "3만원급 콘텐츠까지 이용",
        monthlyCap: "최대 12만원 상당",
        over10000Single: "이용 한도를 다 쓸 때까지 큰 꿀단지 혜택 유지",
        pdfSingle: "PDF 상품 조건은 결제 전 안내",
        activeImmediately: "결제 즉시 이용권 활성화",
        notAutoBilling: "원화 단건 결제로 구매 가능",
      },
      family: {
        allPaidPdf: "꿀꿀·영냥이의 이용권 대상 유료 리딩",
        monthlyCap: "최대 35만원 상당",
        activeImmediately: "결제 즉시 이용권 활성화",
        notAutoBilling: "자동갱신 없음",
      },
    },
    pointPackages: {
      directPaidService: {
        title: "상품별 혜택 안내",
        description: "이용권별 혜택 범위와 PDF 조건은 결제 전 상품 안내에서 확인할 수 있습니다.",
      },
    },
    paymentMethods: {
      cardGeneral: { label: "KG이니시스 카드", desc: "포트원 V2 인증 결제" },
    },
    paymentStatuses: {
      success: "생성 완료",
      paid: "결제 완료",
      processing: "생성 중",
      retryable: "재시도 가능",
      cancelled: "취소완료",
      refunded: "환불완료",
      failed: "실패",
      pending: "대기",
    },
    subscriptionAria: "꿀단지 이용권",
    toastCloseLabel: "알림 닫기",
    monthlyBonusAria: "월정석 보너스 잔량과 사용 내역",
    walletAria: "이용권 상점 안내",
    refundAgreement: "원화 결제된 이용권은 결제 즉시 활성화되며, 유료 기능 이용 시작 후에는 환불이 제한될 수 있음을 확인했습니다.",
    passAlt: "꿀단지 이용권",
    wonSinglePaymentAria: "원화 결제 안내",
    paymentFailureGuide: [
      "창 닫기/취소: 결제가 취소되어 이용권 권한이 생성되지 않습니다.",
      "한도 초과: 다른 카드/계좌이체 또는 금액을 낮춰 재시도해 주세요.",
      "카드사 점검: 잠시 후 다시 시도하거나 다른 결제수단을 선택해 주세요.",
    ],
    accountInfoAria: "계정 정보",
    currentPassAria: "현재 꿀단지 이용권",
    passRemainingTitle: "꿀단지 이용권 상태",
    monthlyBonusPendingTitle: "월정석 정보 대기",
    monthlyBonusEmptyTitle: "월정석 사용 내역 없음",
    passOrderHistoryPendingTitle: "이용권 주문 내역 대기",
    dangerDeleteLines: [
      "탈퇴 시 이용권·운세 프로필 등 모든 데이터가 즉시 영구 삭제됩니다.",
      "탈퇴 후 동일 이메일로 재가입해도 이전 데이터는 복구되지 않습니다.",
      "법적 보존 의무에 따라 결제 거래 금액·일시는 5년간 익명화 보관됩니다.",
    ],
    closeLabel: "닫기",
    currentPlan: "현재 플랜",
    lowerTierBlocked: "상위 티어 사용 중 (구매 불가)",
    lowerTierBlockedHelp: "현재 상위 티어 이용권이 활성화되어 하위 플랜은 선택할 수 없습니다.",
    activePassLabel: "이용권 활성화",
    passCycleAria: "이번 이용권의 이용 한도",
    passCycleTitle: "이번 이용권 이용 한도",
    passCycleSummary: (spent, cap) => `${spent} / ${cap} 사용`,
    passCycleRemaining: (remaining) => `${remaining} 남음`,
    subscriptionPaymentChoiceTitle: "꿀단지 이용권 결제 방식 선택",
    passWonOnlyNotice: "이용권은 원화 단건 결제로만 구매할 수 있습니다.",
    passConditionsTitle: "이용권 조건",
    giftActivationNotice: "서버 결제 확인 후 선물 링크를 만들 수 있으며, 받는 사람이 로그인하여 수령한 날부터 이용권이 활성화됩니다.",
    selfActivationNotice: "결제 완료 즉시 계정에 활성화되며, 별도 이용 기간 없이 유지됩니다. 상담 한도를 다 써도 라이트 운세는 계속 이용할 수 있습니다.",
    passWonOnlyActivationNotice: "이용권은 원화 단건 결제로만 활성화할 수 있으며, 월정석으로는 구매할 수 없습니다.",
    monthlyStoneNotUsableForPass: "보유한 월정석은 이용권 구매에 사용할 수 없습니다. 월정석 자체는 구매·충전하거나 현금 환불할 수 없으며, 각 지급분은 지급일로부터 30일간만 유효하고 미사용분은 소멸합니다.",
    giftPendingRefundNotice: "미수령 선물은 기존 환불 규정에 따라 환불 검토를 요청할 수 있습니다. 수령한 선물은 운영 확인이 필요합니다.",
    passRefundWindowNotice: "원화 결제된 이용권은 유료 기능 이용 전 결제일로부터 7일 이내 환불 요청이 가능하며, 이용권 혜택 사용이 시작된 부분은 환불이 제한될 수 있습니다.",
    refundPolicyLinkLabel: "자세한 환불 규정 보기",
    giftPrepareLegend: "운명의 선물 준비하기",
    giftNoAccountNotice: "받는 사람의 계정 정보 없이 선물 링크로 보낼 수 있어요.",
    giftSenderNameLabel: "보내는 이름 (선택)",
    giftRecipientNameLabel: "받는 이름 (선택)",
    giftMessageLabel: "선물 메시지 (선택)",
    giftGuidanceSummaryLabel: "선물 수령·이용·환불 안내",
    contentValueWonNotice: "콘텐츠 가치는 원화로 표시되며 보안 결제창에서 결제합니다.",
  },
  en: {
    defaultUserName: "User",
    defaultMemberName: "Member",
    periodLabel: "No time limit",
    passTerminationNote: "Even after the consultation allowance is used up, the pass stays active and Light Readings remain available. Buying again starts a new consultation allowance. When the remaining allowance is below the lowest eligible consultation price, it is considered used up. That remainder does not carry over if you buy again.",
    passCommonLine: (count) => `Every Honey Jar includes ${count} Light Readings with no use limit · No expiry · Yeongnyangi coverage differs by jar`,
    passGroupTitle: "Honey Jars for Ggulggul, reaching Yeongnyangi consultations by tier",
    passMethodsLink: "See how consultations work and sample results",
    passConsultLimit: (amount) => `Consultation allowance ${amount}`,
    passReachNone: "Yeongnyangi consultations are not included",
    passReachFish: (fish) => `Yeongnyangi up to ${fish}`,
    passReachFusion: (assorted, omakase) => `Yeongnyangi up to ${assorted} and ${omakase}`,
    passCount: (fish, count) => `${fish} ${count} times`,
    passCountsLine: (counts) => `Using one fish only: ${counts}`,
    passDetails: "Details",
    passBackToConsultation: "Back to this consultation", passLightLine: (count, amount) => `${count} Light Readings with no use limit · worth ${amount}, counting only readings that are paid today`,
    heldPass: "Active pass",
    allPaidPdfPolicy: "No per-item price cap · Up to KRW 350,000 worth",
    generalLimitPolicy: (value) => `General services up to ${value}`,
    familyValueLine: (duration) => `Family Honey Jar benefits · Up to KRW 350,000 worth · ${duration}`,
    planValueLine: (value, duration) => `Services up to ${value} · ${duration}`,
    monthlyCreditValue: (amount, locale) => `${Math.max(0, Math.floor(Number(amount || 0))).toLocaleString(locale)} moon credits`,
    won: (amount, locale) => `KRW ${Number(amount || 0).toLocaleString(locale)}`,
    planTitles: {
      free: "Free plan",
      standard: "Small Honey Jar",
      premium: "Medium Honey Jar",
      vvip: "Large Honey Jar",
      family: "Family Honey Jar",
    },
    planBadges: {
      recommended: "Recommended",
      family: "Incl. Yeongnyangi",
      vvip: "Top Flower Pig tier",
    },
    planFeatures: {
      free: {},
      standard: {
        under3000: "Content priced around KRW 5,000 and below",
        monthlyCap: "Up to KRW 20,000 worth",
        over3000Single: "Small Honey Jar benefits stay active until the usage limit is used up",
        pdfSingle: "PDF terms are shown before purchase",
        activeImmediately: "Pass activates right after payment",
        notAutoBilling: "Monthly credits or KRW purchase available",
      },
      premium: {
        under5000: "Content priced around KRW 10,000 and below",
        monthlyCap: "Up to KRW 60,000 worth",
        over5000Single: "Medium Honey Jar benefits stay active until the usage limit is used up",
        pdfSingle: "PDF terms are shown before purchase",
        activeImmediately: "Pass activates right after payment",
        notAutoBilling: "Monthly credits or KRW purchase available",
      },
      vvip: {
        under10000: "Content priced around KRW 30,000 and below",
        monthlyCap: "Up to KRW 120,000 worth",
        over10000Single: "Large Honey Jar benefits stay active until the usage limit is used up",
        pdfSingle: "PDF terms are shown before purchase",
        activeImmediately: "Pass activates right after payment",
        notAutoBilling: "Monthly credits or KRW purchase available",
      },
      family: {
        allPaidPdf: "Eligible paid Ggulggul and Yeongnyangi readings",
        monthlyCap: "Up to KRW 350,000 worth",
        activeImmediately: "Pass activates right after payment",
        notAutoBilling: "No automatic renewal",
      },
    },
    pointPackages: {
      directPaidService: {
        title: "Benefit details by product",
        description: "Pass benefits and PDF terms are shown in each product guide before purchase.",
      },
    },
    paymentMethods: {
      cardGeneral: { label: "KG Inicis card", desc: "PortOne V2 authenticated payment" },
    },
    paymentStatuses: {
      success: "Generated",
      paid: "Paid",
      processing: "Generating",
      retryable: "Retry available",
      cancelled: "Cancelled",
      refunded: "Refunded",
      failed: "Failed",
      pending: "Pending",
    },
    subscriptionAria: "Honey Jar pass",
    toastCloseLabel: "Close notification",
    monthlyBonusAria: "Moon credit bonus balance and activity",
    walletAria: "Pass shop guide",
    refundAgreement: "I understand that the KRW pass activates immediately after payment and refunds may be limited once paid features are used.",
    passAlt: "Honey Jar pass",
    wonSinglePaymentAria: "KRW payment guide",
    paymentFailureGuide: [
      "Window closed/cancelled: payment is cancelled and pass access is not created.",
      "Limit exceeded: try another card, bank transfer, or a lower amount.",
      "Card issuer maintenance: try again later or choose another payment method.",
    ],
    accountInfoAria: "Account information",
    currentPassAria: "Current Honey Jar pass",
    passRemainingTitle: "Honey Jar pass status",
    monthlyBonusPendingTitle: "Moonstone info unavailable",
    monthlyBonusEmptyTitle: "No moonstone usage history",
    passOrderHistoryPendingTitle: "Pass order history unavailable",
    dangerDeleteLines: [
      "Deleting your account permanently removes passes, fortune profiles, and all other data immediately.",
      "Data cannot be restored even if you sign up again with the same email.",
      "Payment amount and date records are anonymized and retained for 5 years as legally required.",
    ],
    closeLabel: "Close",
    currentPlan: "Current plan",
    lowerTierBlocked: "Higher tier active",
    lowerTierBlockedHelp: "A higher-tier pass is active, so lower plans cannot be selected.",
    activePassLabel: "pass active",
    passCycleAria: "Usage limit for this pass",
    passCycleTitle: "Current pass usage limit",
    passCycleSummary: (spent, cap) => `${spent} of ${cap} used`,
    passCycleRemaining: (remaining) => `${remaining} left`,
    subscriptionPaymentChoiceTitle: "Choose a payment method for the pass",
    passWonOnlyNotice: "Passes can only be purchased with a KRW single payment.",
    passConditionsTitle: "Pass conditions",
    giftActivationNotice: "Once the server confirms payment, you can create the gift link. The pass activates on the day the recipient signs in and claims it.",
    selfActivationNotice: "It activates on your account immediately after payment and has no separate time limit. Light Readings stay available even after the consultation allowance is used up.",
    passWonOnlyActivationNotice: "Passes can only be activated with a KRW single payment and cannot be purchased with moon credits.",
    monthlyStoneNotUsableForPass: "Moon credits you hold cannot be used to buy a pass. Moon credits themselves cannot be purchased, recharged, or refunded in cash; each grant is valid for only 30 days from its grant date and unused amounts expire.",
    giftPendingRefundNotice: "Unclaimed gifts can request a refund review under the existing refund policy. Claimed gifts require operator confirmation.",
    passRefundWindowNotice: "A pass paid in KRW can be refunded within 7 days of the payment date before any paid features are used; refunds may be limited once pass benefits have started being used.",
    refundPolicyLinkLabel: "View full refund policy",
    giftPrepareLegend: "Prepare your gift of destiny",
    giftNoAccountNotice: "You can send a gift link without the recipient's account information.",
    giftSenderNameLabel: "Sender name (optional)",
    giftRecipientNameLabel: "Recipient name (optional)",
    giftMessageLabel: "Gift message (optional)",
    giftGuidanceSummaryLabel: "Gift claim, usage, and refund guide",
    contentValueWonNotice: "Content value is shown in KRW and paid through the secure payment window.",
  },
  ja: null as unknown as PointsPageCopy,
  "zh-CN": null as unknown as PointsPageCopy,
  "zh-TW": null as unknown as PointsPageCopy,
  vi: null as unknown as PointsPageCopy,
  hi: null as unknown as PointsPageCopy,
  es: null as unknown as PointsPageCopy,
  fr: null as unknown as PointsPageCopy,
  de: null as unknown as PointsPageCopy,
  nl: null as unknown as PointsPageCopy,
  ms: null as unknown as PointsPageCopy,
};

POINTS_PAGE_COPY.ja = { ...POINTS_PAGE_COPY.en, passCommonLine: (count) => `すべてのパス共通: ライト占い${count}種を回数制限なし · 期間制限なし · ヨンニャンイの相談範囲はパスごとに異なります`, passGroupTitle: "꿀꿀 운세で使え、等級によってヨンニャンイの相談にも使えるはちみつ壺", passMethodsLink: "相談の進め方と結果の例を見る", passConsultLimit: (amount) => `相談上限 ${amount}`, passReachNone: "ヨンニャンイの相談は対象外です", passReachFish: (fish) => `ヨンニャンイ ${fish}まで`, passReachFusion: (assorted, omakase) => `ヨンニャンイ ${assorted}・${omakase}まで`, passCount: (fish, count) => `${fish} ${count}回`, passCountsLine: (counts) => `1種類だけ使う場合 ${counts}`, passDetails: "詳しい条件", passBackToConsultation: "この相談に戻る", defaultUserName: "ユーザー", defaultMemberName: "会員", periodLabel: "期間制限なし", passTerminationNote: "相談上限を使い切ってもパスは維持され、ライト占いは引き続き利用できます。再度購入すると新しい相談上限で始まります。 残額が対象の相談の最低料金を下回ると、相談枠は消化済みとなります。この状態で再購入しても残額は繰り越されません。", passLightLine: (count, amount) => `ライト占い${count}種を回数制限なし · 現在有料の占いだけで${amount}相当`, passAlt: "はちみつ壺利用券", closeLabel: "閉じる", passCycleAria: "今回の利用券の利用上限", passCycleTitle: "今回の利用券の利用上限", passCycleSummary: (spent, cap) => `${spent} / ${cap} 利用`, passCycleRemaining: (remaining) => `残り ${remaining}`, subscriptionPaymentChoiceTitle: "はちみつ壺利用券の決済方法を選択", passWonOnlyNotice: "利用券はウォン単発決済でのみ購入できます。", passConditionsTitle: "利用券の条件", giftActivationNotice: "サーバー決済確認後にギフトリンクを作成でき、受取人がログインして受け取った日から利用券が有効になります。", selfActivationNotice: "決済完了と同時にアカウントで有効化され、利用期間の定めなく維持されます。相談上限を使い切ってもライト占いは引き続き利用できます。", passWonOnlyActivationNotice: "利用券はウォン単発決済でのみ有効化でき、月精石では購入できません。", monthlyStoneNotUsableForPass: "保有している月精石は利用券の購入に使用できません。月精石自体は購入・チャージや現金払い戻しができず、各付与分は付与日から30日間のみ有効で未使用分は消滅します。", giftPendingRefundNotice: "未受領のギフトは既存の払い戻し規定に従って払い戻し審査を依頼できます。受領済みのギフトは運営確認が必要です。", passRefundWindowNotice: "ウォンで決済された利用券は、有料機能利用前であれば決済日から7日以内に払い戻しを申請でき、利用権の特典利用が開始された部分は払い戻しが制限される場合があります。", refundPolicyLinkLabel: "払い戻し規定の詳細を見る", giftPrepareLegend: "運命のギフトを準備する", giftNoAccountNotice: "受取人のアカウント情報なしでギフトリンクを送ることができます。", giftSenderNameLabel: "送り主の名前(任意)", giftRecipientNameLabel: "受取人の名前(任意)", giftMessageLabel: "ギフトメッセージ(任意)", giftGuidanceSummaryLabel: "ギフトの受け取り・利用・払い戻し案内", contentValueWonNotice: "コンテンツの価値はウォンで表示され、安全な決済ウィンドウで決済します。" };
POINTS_PAGE_COPY["zh-CN"] = { ...POINTS_PAGE_COPY.en, passCommonLine: (count) => `所有蜜罐通用：${count}种轻量运势不限次数 · 不限期限 · 灵喵咨询范围因蜜罐而异`, passGroupTitle: "用于꿀꿀 운세、按等级还可用于灵喵咨询的蜜罐", passMethodsLink: "查看咨询方式与结果示例", passConsultLimit: (amount) => `咨询额度 ${amount}`, passReachNone: "不适用于灵喵咨询", passReachFish: (fish) => `灵喵可用至${fish}`, passReachFusion: (assorted, omakase) => `灵喵可用至${assorted}、${omakase}`, passCount: (fish, count) => `${fish} ${count}次`, passCountsLine: (counts) => `只用一种鱼时：${counts}`, passDetails: "详细条件", passBackToConsultation: "返回本次咨询", defaultUserName: "用户", defaultMemberName: "会员", periodLabel: "不限期限", passTerminationNote: "咨询额度用完后，通行证仍然保留，轻量运势可继续使用。重新购买将以新的咨询额度开始。 剩余额度低于适用咨询的最低价格时，视为额度用尽。此时重新购买，剩余额度不会结转。", passLightLine: (count, amount) => `${count}种轻量运势不限次数 · 仅计目前收费的运势，价值${amount}`, passAlt: "蜜罐通行证", closeLabel: "关闭", passCycleAria: "本次通行证的使用额度", passCycleTitle: "本次通行证使用额度", passCycleSummary: (spent, cap) => `已使用 ${spent} / ${cap}`, passCycleRemaining: (remaining) => `剩余 ${remaining}`, subscriptionPaymentChoiceTitle: "选择蜜罐通行证的支付方式", passWonOnlyNotice: "通行证仅支持韩元单笔支付购买。", passConditionsTitle: "通行证条件", giftActivationNotice: "服务器确认支付后即可生成礼物链接,通行证从接收人登录领取当天起生效。", selfActivationNotice: "支付完成后立即在账户中激活,不设使用期限。咨询额度用完后,轻量运势仍可继续使用。", passWonOnlyActivationNotice: "通行证仅可通过韩元单笔支付激活,无法使用月精石购买。", monthlyStoneNotUsableForPass: "您持有的月精石无法用于购买通行证。月精石本身无法购买、充值或兑换现金,每笔发放自发放之日起仅30天内有效,未使用部分将失效。", giftPendingRefundNotice: "未领取的礼物可依据现行退款政策申请退款审核。已领取的礼物需要运营方确认。", passRefundWindowNotice: "以韩元支付的通行证可在付费功能使用前、自付款日起7天内申请退款,通行证权益已开始使用的部分退款可能受限。", refundPolicyLinkLabel: "查看退款政策详情", giftPrepareLegend: "准备命运之礼", giftNoAccountNotice: "无需接收人的账户信息即可发送礼物链接。", giftSenderNameLabel: "赠送人姓名(选填)", giftRecipientNameLabel: "接收人姓名(选填)", giftMessageLabel: "礼物留言(选填)", giftGuidanceSummaryLabel: "礼物领取、使用与退款说明", contentValueWonNotice: "内容价值以韩元显示,通过安全支付窗口完成支付。" };
POINTS_PAGE_COPY["zh-TW"] = { ...POINTS_PAGE_COPY["zh-CN"], passCommonLine: (count) => `所有蜜罐通用：${count}種輕量運勢不限次數 · 不限期限 · 靈喵諮詢範圍依蜜罐而異`, passGroupTitle: "用於꿀꿀 운세、依等級還可用於靈喵諮詢的蜜罐", passMethodsLink: "查看諮詢方式與結果範例", passConsultLimit: (amount) => `諮詢額度 ${amount}`, passReachNone: "不適用於靈喵諮詢", passReachFish: (fish) => `靈喵可用至${fish}`, passReachFusion: (assorted, omakase) => `靈喵可用至${assorted}、${omakase}`, passCount: (fish, count) => `${fish} ${count}次`, passCountsLine: (counts) => `只用一種魚時：${counts}`, passDetails: "詳細條件", passBackToConsultation: "返回本次諮詢", defaultUserName: "使用者", defaultMemberName: "會員", passTerminationNote: "諮詢額度用完後，通行證仍然保留，輕量運勢可繼續使用。重新購買將以新的諮詢額度開始。 剩餘額度低於適用諮詢的最低價格時，視為額度用盡。此時重新購買，剩餘額度不會結轉。", passLightLine: (count, amount) => `${count}種輕量運勢不限次數 · 僅計目前收費的運勢，價值${amount}`, passAlt: "蜜罐通行證", closeLabel: "關閉", passCycleAria: "本次通行證的使用額度", passCycleTitle: "本次通行證使用額度", passCycleSummary: (spent, cap) => `已使用 ${spent} / ${cap}`, passCycleRemaining: (remaining) => `剩餘 ${remaining}`, subscriptionPaymentChoiceTitle: "選擇蜜罐通行證的支付方式", passWonOnlyNotice: "通行證僅支援韓元單筆支付購買。", passConditionsTitle: "通行證條件", giftActivationNotice: "伺服器確認支付後即可產生禮物連結,通行證從接收人登入領取當天起生效。", selfActivationNotice: "支付完成後立即在帳戶中啟用,不設使用期限。諮詢額度用完後,輕量運勢仍可繼續使用。", passWonOnlyActivationNotice: "通行證僅可透過韓元單筆支付啟用,無法使用月精石購買。", monthlyStoneNotUsableForPass: "您持有的月精石無法用於購買通行證。月精石本身無法購買、儲值或兌換現金,每筆發放自發放之日起僅30天內有效,未使用部分將失效。", giftPendingRefundNotice: "未領取的禮物可依現行退款政策申請退款審核。已領取的禮物需要營運方確認。", passRefundWindowNotice: "以韓元支付的通行證可在付費功能使用前、自付款日起7天內申請退款,通行證權益已開始使用的部分退款可能受限。", refundPolicyLinkLabel: "查看退款政策詳情", giftPrepareLegend: "準備命運之禮", giftNoAccountNotice: "無需接收人的帳戶資訊即可傳送禮物連結。", giftSenderNameLabel: "贈送人姓名(選填)", giftRecipientNameLabel: "接收人姓名(選填)", giftMessageLabel: "禮物留言(選填)", giftGuidanceSummaryLabel: "禮物領取、使用與退款說明", contentValueWonNotice: "內容價值以韓元顯示,並透過安全支付頁面完成付款。" };

for (const locale of ["vi", "hi", "es", "fr", "de", "nl", "ms"] as LoadingLocale[]) {
  POINTS_PAGE_COPY[locale] = POINTS_PAGE_COPY.en;
}

const FORMAT_LOCALE_BY_LANG: Record<LoadingLocale, string> = {
  ko: "ko-KR",
  en: "en-US",
  ja: "ja-JP",
  "zh-CN": "zh-CN",
  "zh-TW": "zh-TW",
  vi: "vi-VN",
  hi: "hi-IN",
  es: "es-ES",
  fr: "fr-FR",
  de: "de-DE",
  nl: "nl-NL",
  ms: "ms-MY",
};

/* ══════════════════════════════════════════════════════════════════
   유틸리티 함수
══════════════════════════════════════════════════════════════════ */

function formatWon(amount: number, copy: PointsPageCopy = POINTS_PAGE_COPY.ko, locale = FORMAT_LOCALE_BY_LANG.ko) {
  return copy.won(Number(amount || 0), locale);
}

function formatCoinValue(amount: number, copy: PointsPageCopy = POINTS_PAGE_COPY.ko, locale = FORMAT_LOCALE_BY_LANG.ko) {
  return formatWon(Math.max(0, Math.floor(Number(amount || 0))) * 100, copy, locale);
}

function formatMonthlyCreditValue(amount: number, copy: PointsPageCopy = POINTS_PAGE_COPY.ko, locale = FORMAT_LOCALE_BY_LANG.ko) {
  return copy.monthlyCreditValue(amount, locale);
}

function normalizeSubscriptionDurationMonths(value: unknown, planIdRaw?: unknown): 1 | 3 | 6 | 12 | null {
  const numeric = Number(value);
  if (numeric === 1 || numeric === 3 || numeric === 6 || numeric === 12) return numeric;
  const planId = String(planIdRaw || "").trim().toLowerCase();
  const match = planId.match(/(?:^|[_-])(1|3|6|12)m(?:$|[_-])/);
  if (!match) return null;
  const months = Number(match[1]);
  return months === 1 || months === 3 || months === 6 || months === 12 ? months : null;
}

function formatSubscriptionDurationLabel(months: unknown, copy: PointsPageCopy = POINTS_PAGE_COPY.ko) {
  const normalized = normalizeSubscriptionDurationMonths(months);
  if (!normalized) return copy.periodLabel;
  if (normalized === 1) return copy.periodLabel;
  return copy.heldPass;
}

function formatSubscriptionPlanPolicy(plan: Pick<SubscriptionPlan, "freeUpTo">, copy: PointsPageCopy = POINTS_PAGE_COPY.ko, locale = FORMAT_LOCALE_BY_LANG.ko) {
  if (plan.freeUpTo === null) return langSensitiveLabel(copy, "건당 금액 상한 없음", "No per-item price cap");
  return copy.generalLimitPolicy(formatCoinValue(plan.freeUpTo, copy, locale));
}

function formatSubscriptionPlanValueLine(plan: Pick<SubscriptionPlan, "tier" | "freeUpTo" | "durationMonths">, copy: PointsPageCopy = POINTS_PAGE_COPY.ko, locale = FORMAT_LOCALE_BY_LANG.ko) {
  const duration = formatSubscriptionDurationLabel(plan.durationMonths, copy);
  if (plan.tier === "family") return formatSalePlanFeature(plan.tier, "monthlyCap", copy, locale) + " · " + duration;
  return copy.planValueLine(formatCoinValue(Number(plan.freeUpTo || 0), copy, locale), duration);
}

function formatSalePlanFeature(tier: SubscriptionTier, feature: string, copy: PointsPageCopy, locale: string) {
  const offer = currentPassPlan(tier);
  if (offer && feature === "monthlyCap") {
    const amount = formatCoinValue(offer.monthlyLimitCoin, copy, locale);
    return langSensitiveLabel(copy, `최대 ${amount} 상당`, `Up to ${amount} worth`);
  }
  if (offer && feature.startsWith("under")) return copy.generalLimitPolicy(formatCoinValue(offer.maxCoveredCoin, copy, locale));
  return copy.planFeatures[tier]?.[feature] || feature;
}

function isMonthlyCreditPayment(payment: Pick<PaymentHistoryItem, "paymentMethod" | "accessType">) {
  const method = String(payment.paymentMethod || "").trim().toLowerCase();
  const accessType = String(payment.accessType || "").trim().toLowerCase();
  return method === "monthly_credit" || method === "monthly" || method === "moonlight_stone"
    || accessType === "membership_credit";
}

// 이용권으로 커버돼 결제 없이 이용한 건. 실제 과금이 없으므로 "카드 결제"로 보이면 안 된다.
function isPassCoveredPayment(payment: Pick<PaymentHistoryItem, "paymentMethod" | "accessType">) {
  const method = String(payment.paymentMethod || "").trim().toLowerCase();
  const accessType = String(payment.accessType || "").trim().toLowerCase();
  return method === "pass" || method === "family" || method === "membership_pass" || method === "subscription"
    || accessType === "pass" || accessType === "family" || accessType === "membership_pass";
}

// 🔴 확정 시점에 PortOne V2 의 method.type 이 그대로 저장된 주문이 있다(worker/payments/orders.js).
// 내부 코드로 접지 않으면 계좌이체·상품권 결제가 아래 기본값에 삼켜져 "카드 결제"로 보인다.
// 서버 정본은 worker/lib/payment-method-label.js 의 같은 표다.
const PG_METHOD_CODE: Record<string, string> = {
  paymentmethodcard: "card_general",
  paymentmethodeasypay: "easy_pay",
  paymentmethodtransfer: "transfer",
  paymentmethodvirtualaccount: "virtual_account",
  paymentmethodgiftcertificate: "gift_certificate",
  paymentmethodmobile: "mobile",
};

function langSensitiveLabel(copy: PointsPageCopy, ko: string, en: string) {
  return copy === POINTS_PAGE_COPY.ko ? ko : en;
}

function formatPaymentMethodLabel(payment: PaymentHistoryItem, copy: PointsPageCopy = POINTS_PAGE_COPY.ko) {
  // 이용권 > 월정석 > 원화 단건 순으로 판정한다. 실제 과금이 없는 건이 "카드 결제"로 보이면 안 된다.
  if (isPassCoveredPayment(payment)) return langSensitiveLabel(copy, "이용권으로 처리", "Covered by pass");
  if (isMonthlyCreditPayment(payment)) return langSensitiveLabel(copy, "프로모션 처리", "Promotion");
  // 판정은 원본 코드(paymentMethod)로만 한다 — 서버가 내려주는 paymentMethodLabel은 이미 한글이라 코드 비교에 쓸 수 없다.
  const method = String(payment.paymentMethod || "").trim();
  const normalized = method.toLowerCase();
  if (!method) return String(payment.paymentMethodLabel || "").trim() || "-";
  const code = PG_METHOD_CODE[normalized] || normalized;
  if (code === "virtual_account") return langSensitiveLabel(copy, "가상계좌", "Virtual account");
  if (code === "transfer") return langSensitiveLabel(copy, "실시간 계좌이체", "Real-time bank transfer");
  if (code === "kakaopay") return "KakaoPay";
  if (code === "naverpay") return "Naver Pay";
  if (code === "easy_pay") return langSensitiveLabel(copy, "간편결제", "Easy pay");
  if (code === "mobile") return langSensitiveLabel(copy, "휴대폰 소액결제", "Mobile carrier billing");
  // 상품권은 발행사별로 코드가 다르다(js/core/checkout-entry.js DIRECT_PAY_METHODS.orderMethod).
  // 🔴 여기 없는 코드는 아래 기본값이 삼켜서 "카드 결제"로 보인다 — 표에 orderMethod 를 늘리면
  // 워커 라벨표(resolvePaymentMethodLabel)와 이 분기를 같은 커밋에서 함께 늘린다.
  if (code === "gift_certificate") return langSensitiveLabel(copy, "상품권", "Gift certificate");
  if (code === "gift_cultureland") return langSensitiveLabel(copy, "컬쳐랜드 문화상품권", "Cultureland gift certificate");
  if (code === "gift_booknlife") return langSensitiveLabel(copy, "도서문화상품권", "Book&Life gift certificate");
  if (code === "gift_smart_munsang") return langSensitiveLabel(copy, "스마트문상", "Smart Munsang gift certificate");
  // 준비 단계 레코드는 paymentMethod가 single_purchase/unknown으로 저장된다(payments.js prepare 기본값).
  // 어느 쪽이든 원화 단건 결제 건이므로 내부 코드명이 그대로 노출되지 않게 카드 결제로 묶는다.
  return copy.paymentMethods.cardGeneral?.label || langSensitiveLabel(copy, "카드 결제", "Card payment");
}

function formatDateTime(raw?: string | null, locale = FORMAT_LOCALE_BY_LANG.ko) {
  if (!raw) return "-";
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return "-";
  return dt.toLocaleString(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function formatPaymentTimeLabel(payment: PaymentHistoryItem, copy: PointsPageCopy = POINTS_PAGE_COPY.ko, locale = FORMAT_LOCALE_BY_LANG.ko) {
  const paidOrCancelledAt = payment.paidAt || payment.cancelledAt || null;
  if (paidOrCancelledAt) return formatDateTime(paidOrCancelledAt, locale);
  if (payment.status === "pending") return copy.paymentStatuses.pending;
  if (payment.status === "failed") return copy.paymentStatuses.failed;
  return "-";
}

function formatMonthlyCreditLedgerType(type: string) {
  if (type === "MONTHLY_CREDIT_GRANT") return "지급";
  if (type === "MONTHLY_CREDIT_SPEND") return "사용";
  if (type === "MONTHLY_CREDIT_REFUND") return "복원";
  return "기록";
}

function formatMonthlyCreditLedgerAmount(entry: MonthlyCreditLedgerItem, copy: PointsPageCopy = POINTS_PAGE_COPY.ko, locale = FORMAT_LOCALE_BY_LANG.ko) {
  const amount = Math.max(0, Math.floor(Number(entry.amount || 0)));
  const type = String(entry.type || "");
  const sign = type === "MONTHLY_CREDIT_SPEND" ? "-" : "+";
  return `${sign}${copy.monthlyCreditValue(amount, locale)}`;
}

function formatMonthlyCreditLedgerReason(entry: MonthlyCreditLedgerItem) {
  const reason = String(entry.reason || "").trim();
  if (reason.includes("membership_credit_access")) return "유료 기능 이용";
  if (reason.includes("monthly-credit membership pass purchase")) return "꿀단지 이용권 활성화";
  if (reason) return reason;
  if (entry.type === "MONTHLY_CREDIT_GRANT") return "보너스 월정석 지급";
  if (entry.type === "MONTHLY_CREDIT_SPEND") return "보너스 월정석 사용";
  if (entry.type === "MONTHLY_CREDIT_REFUND") return "보너스 월정석 복원";
  return "월정석 내역";
}

// 서버 취소 허용 규칙(worker/routes/payments.js handleCancel)과 같은 기준을 쓴다. 단건 디지털콘텐츠
// 주문은 "success" 로 끝나지 않아(prepare=pending / 웹훅정산=fulfilled) 예전 조건이면 카드가 승인된
// 주문에서도 취소 버튼이 영영 비활성이었다. 최종 판정은 서버가 하고 여기서는 버튼만 열어 준다.
function canRequestPaymentCancel(payment: PaymentHistoryItem) {
  if (payment.isPassAccess === true) return false;
  const isSinglePurchase = payment.paymentType === "digital_content" && payment.accessType === "single_purchase";
  if (isSinglePurchase) {
    return payment.status === "success"
      || payment.status === "fulfilled"
      || payment.status === "processing"
      || payment.status === "pending";
  }
  return payment.status === "success";
}

function mapPaymentStatusLabel(status: string, copy: PointsPageCopy = POINTS_PAGE_COPY.ko) {
  if (status === "success" || status === "fulfilled") return { label: copy.paymentStatuses.success, cls: "bg-emerald-100 text-emerald-800 border-emerald-300" };
  if (status === "paid") return { label: copy.paymentStatuses.paid, cls: "bg-sky-100 text-sky-800 border-sky-300" };
  if (status === "processing") return { label: copy.paymentStatuses.processing, cls: "bg-indigo-100 text-indigo-800 border-indigo-300" };
  if (status === "retryable") return { label: copy.paymentStatuses.retryable, cls: "bg-orange-100 text-orange-800 border-orange-300" };
  if (status === "cancelled") return { label: copy.paymentStatuses.cancelled, cls: "bg-neutral-100 text-neutral-700 border-neutral-300" };
  if (status === "refunded") return { label: copy.paymentStatuses.refunded, cls: "bg-cyan-100 text-cyan-800 border-cyan-300" };
  if (status === "failed") return { label: copy.paymentStatuses.failed, cls: "bg-rose-100 text-rose-700 border-rose-300" };
  return { label: copy.paymentStatuses.pending, cls: "bg-amber-100 text-amber-700 border-amber-300" };
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    // 한국어 안내문(서버/코드가 만든 사용자용 메시지)만 그대로 노출하고,
    // "Failed to fetch" 같은 기술 원문은 로그로만 남기고 폴백을 보여준다.
    if (/[가-힣]/.test(error.message)) return error.message;
    console.error("[points] technical error hidden from user:", error);
  }
  return fallback;
}

function mapAuthRefreshTemporaryFailureMessage() {
  return "로그인 세션 확인이 일시적으로 지연되고 있습니다. 잠시 후 다시 시도해 주세요.";
}

/* PortOne 브라우저 SDK 가 돌려준 실패의 **원문**을 뽑는다.
   🔴 mapPaymentErrorMessage 는 표시용이고 판정용이 아니다. 그 함수는 문자열에 "취소"가 들어 있으면
   취소로 접는데, 예전 호출부가 rsp.message 가 비었을 때의 기본값으로 "…결제가 취소되었습니다"를
   넘겼다. 그래서 **원인 불명 실패가 전부 "사용자 취소"로 기록**됐고, 실제로 그 기록을 근거로
   원인을 잘못 짚었다. 원문은 여기서 따로 보존해 서버에 그대로 넘긴다. */
function describePortOneSdkFailure(rsp: unknown): { code: string; message: string } {
  const r = isRecord(rsp) ? rsp : {};
  const code = String(r.code ?? r.errorCode ?? r.error_code ?? "").trim().slice(0, 60);
  const message = String(r.message ?? r.error_msg ?? r.errorMsg ?? "").trim().slice(0, 400);
  return { code, message };
}

function mapPaymentErrorMessage(rawMessage: string) {
  const text = String(rawMessage || "").toLowerCase();
  if (text.includes("취소") || text.includes("cancel"))
    return "결제가 취소되었습니다. 원하실 때 다시 시도하실 수 있어요.";
  if (text.includes("한도") || text.includes("limit"))
    return "결제 한도 초과로 진행되지 않았습니다. 다른 카드나 결제수단을 이용해 주세요.";
  if (text.includes("점검") || text.includes("maintenance") || text.includes("unavailable"))
    return "카드사·결제 서비스 점검 시간이라 결제가 잠시 늦어지고 있어요. 잠시 후 다시 시도해 주세요.";
  return "결제를 완료하지 못했습니다. 네트워크 상태와 결제 정보를 확인 후 다시 시도해 주세요.";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function normalizeSubscriptionTier(value: unknown): SubscriptionTier {
  const text = String(value || "").trim().toLowerCase();
  if (text === "standard" || text.includes("스탠다드")) return "standard";
  if (text === "premium" || text.includes("프리미엄")) return "premium";
  if (text === "vvip" || text.includes("브이브이아이피") || text.includes("골드")) return "vvip";
  if (text === "family" || text.includes("code destiny family")) return "family";
  return "free";
}

function normalizeSubscriptionSource(value: unknown): "card" | "pass" {
  const text = String(value || "").trim().toLowerCase();
  return text === "card" || text === "legacy_subscription" || text === "subscription" ? "card" : "pass";
}

function normalizeSubscriptionDate(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? value : null;
}

function statusIndicatesActive(value: unknown) {
  const status = String(value || "").trim().toLowerCase();
  return [
    "active",
    "paid",
    "current",
    "subscribed",
    "trialing",
    "success",
    "registered",
    "registering",
    "pending",
    "processing",
    "enrolled",
    "enabled",
    "valid",
    "ok",
    "complete",
    "completed",
    "confirmed",
    "approved",
    "등록중",
    "이용중",
    "유효",
    "완료",
  ].includes(status);
}

function statusIndicatesInactive(value: unknown) {
  const status = String(value || "").trim().toLowerCase();
  return ["expired", "canceled", "cancelled", "inactive", "failed", "paused", "refunded"].includes(status);
}

function normalizeSubscriptionStatusFromPayload(value: unknown): SubscriptionStatus | null {
  if (!isRecord(value)) return null;
  const nested = isRecord(value.subscription) ? value.subscription : {};
  const tier = normalizeSubscriptionTier(
    value.tier
      ?? value.plan
      ?? value.passTier
      ?? value.subscriptionTier
      ?? nested.tier
      ?? nested.plan
      ?? nested.passTier,
  );
  const expiresAt = normalizeSubscriptionDate(
    value.expiresAt
      ?? value.currentPeriodEnd
      ?? value.endsAt
      ?? value.validUntil
      ?? nested.expiresAt
      ?? nested.currentPeriodEnd
      ?? nested.endsAt
      ?? nested.validUntil,
  );
  const startedAt = normalizeSubscriptionDate(
    value.startedAt
      ?? value.activatedAt
      ?? value.currentPeriodStart
      ?? nested.startedAt
      ?? nested.activatedAt
      ?? nested.currentPeriodStart,
  );
  const expiresDate = expiresAt ? new Date(expiresAt) : null;
  const isDateActive = !!expiresDate && Number.isFinite(expiresDate.getTime()) && expiresDate.getTime() > Date.now();
  const rawStatus = value.status ?? value.subscriptionStatus ?? value.membershipStatus ?? nested.status ?? nested.subscriptionStatus ?? nested.membershipStatus;
  const explicitActive = value.isActive === true
    || value.isSubscribed === true
    || value.active === true
    || value.enabled === true
    || value.valid === true
    || nested.isActive === true
    || nested.isSubscribed === true
    || statusIndicatesActive(rawStatus);
  const explicitInactive = statusIndicatesInactive(rawStatus)
    || (value.isActive === false && !explicitActive)
    || (value.isSubscribed === false && !explicitActive)
    || (nested.isActive === false && !explicitActive)
    || (nested.isSubscribed === false && !explicitActive);
  const isActive = tier !== "free" && !explicitInactive && (isDateActive || explicitActive);
  const profileLimit = Number(value.profileLimit ?? value.maxProfiles ?? nested.profileLimit ?? nested.maxProfiles);
  const freeLimit = Number(value.freeLimit ?? value.passLimit ?? value.maxCoveredCoin ?? nested.freeLimit ?? nested.passLimit ?? nested.maxCoveredCoin);
  const rawPlanId = value.planId ?? value.plan ?? nested.planId ?? nested.plan;
  const durationMonths = normalizeSubscriptionDurationMonths(value.durationMonths ?? nested.durationMonths, rawPlanId);
  const cancelRequestedAt = normalizeSubscriptionDate(value.cancelRequestedAt ?? nested.cancelRequestedAt);
  const normalizedPolicyVersion = String(value.passPolicyVersion || nested.passPolicyVersion || "legacy");
  const policyFreeLimit = isActive ? getSubscriptionPolicyFreeLimit(tier, normalizedPolicyVersion) : 0;
  const normalizedFreeLimit = Number.isFinite(freeLimit) && freeLimit > 0 ? Math.floor(freeLimit) : policyFreeLimit;

  return {
    tier,
    source: normalizeSubscriptionSource(value.source ?? nested.source),
    isActive,
    passPolicyVersion: normalizedPolicyVersion,
    startedAt,
    expiresAt,
    profileLimit: Number.isFinite(profileLimit) && profileLimit >= 0 ? Math.floor(profileLimit) : getSubscriptionPolicyProfileLimit(tier),
    ...(durationMonths ? { durationMonths } : {}),
    lowBalanceWarning: !!(value.lowBalanceWarning ?? nested.lowBalanceWarning),
    cancelAtPeriodEnd: !!(value.cancelAtPeriodEnd ?? nested.cancelAtPeriodEnd),
    cancelRequestedAt,
    freeLimit: normalizedFreeLimit,
  };
}

function normalizeFirstSubscription(value: unknown): SubscriptionStatus | null {
  const entries = Array.isArray(value) ? value : [value];
  const normalized = entries
    .map((entry) => normalizeSubscriptionStatusFromPayload(entry))
    .filter((entry): entry is SubscriptionStatus => !!entry);
  return normalized.find((entry) => entry.isActive) || normalized[0] || null;
}

function mergeSubscriptionState(prev: SubscriptionStatus, next: SubscriptionStatus): SubscriptionStatus {
  const policyFreeLimit = next.isActive ? getSubscriptionPolicyFreeLimit(next.tier, next.passPolicyVersion) : 0;
  const normalizedFreeLimit = typeof next.freeLimit === "number" && next.freeLimit > 0
    ? next.freeLimit
    : policyFreeLimit;
  return {
    ...next,
    startedAt: next.startedAt ?? prev.startedAt ?? null,
    durationMonths: next.durationMonths ?? prev.durationMonths,
    freeLimit: normalizedFreeLimit,
    lowBalanceWarning: next.lowBalanceWarning ?? prev.lowBalanceWarning,
  };
}

function normalizeMePayload(payload: MeResponse) {
  const node = payload?.data && typeof payload.data === "object" ? payload.data : {};
  const user = payload?.user;
  const balance = Number(
    (typeof node.balance === "number" ? node.balance : undefined)
    ?? 0,
  );
  const payments = Array.isArray(node.payments)
    ? node.payments
    : (Array.isArray(payload?.payments) ? payload.payments : []);
  const transactions = Array.isArray(node.transactions)
    ? node.transactions
    : (Array.isArray(payload?.pointHistories) ? payload.pointHistories : []);
  // 서버가 조회 실패를 안전 기본값(잔량 0)으로 내려보내는 경로가 있다(payments.js buildTokenFallbackPaymentsMe /
  // user 미조회). 그 0 을 진짜 잔량으로 믿으면 결제창의 월정석 수단이 통째로 잠긴다 → null(미확정)로 구분한다.
  const monthlyCreditsUnverified = node.degradedMonthlyCredits === true
    || payload?.userFound === false
    || String(payload?.source || "").toLowerCase() === "token";
  const monthlyStoneBalance = monthlyCreditsUnverified
    ? null
    : resolveMonthlyStoneBalance(node, payload?.user);
  const monthlyCreditLedgers = Array.isArray(node.monthlyCreditLedgers)
    ? node.monthlyCreditLedgers
    : (Array.isArray(payload?.monthlyCreditLedgers) ? payload.monthlyCreditLedgers : []);
  const subscription = normalizeFirstSubscription(node.subscriptions)
    || normalizeFirstSubscription(payload?.subscriptions)
    || normalizeSubscriptionStatusFromPayload(node.subscription)
    || normalizeSubscriptionStatusFromPayload(payload?.subscription);

  return {
    user,
    balance: Number.isFinite(balance) ? balance : 0,
    monthlyStoneBalance,
    monthlyStoneExpiresAt: resolveMonthlyStoneExpiresAt(node, payload),
    payments,
    transactions,
    monthlyCreditLedgers,
    historyDeferred: node.historyDeferred === true,
    subscription,
  };
}

/**
 * 이용권으로 커버돼 결제 없이 이용한 기록(PointHistory)을 주문 내역 행으로 합성한다.
 * 이 건들은 payments 컬렉션에 남지 않아 합성하지 않으면 주문 내역에서 통째로 사라진다.
 */
function buildPassAccessHistoryItems(entries: PointHistoryEntry[]): PaymentHistoryItem[] {
  return entries
    .filter((entry) => {
      const method = String(entry?.accessMethod || "").trim().toUpperCase();
      return method === "PASS" || method === "FAMILY";
    })
    .map((entry) => {
      const listPriceWon = Math.max(0, Math.floor(Number(entry.coinPrice || 0))) * 100;
      return {
        id: `pass:${String(entry.id || entry.requestId || "")}`,
        merchantUid: String(entry.requestId || ""),
        paymentAmount: 0,
        chargedPoints: 0,
        paymentMethod: "pass",
        accessType: "membership_pass",
        status: "success" as const,
        createdAt: entry.createdAt,
        updatedAt: entry.createdAt,
        paidAt: entry.createdAt,
        approvalNumber: null,
        receiptUrl: null,
        isPassAccess: true,
        passListPriceWon: listPriceWon,
      };
    })
    .filter((item) => item.id !== "pass:");
}

/**
 * API 응답을 안전하게 JSON으로 파싱합니다.
 * Content-Type이 application/json이 아닌 경우(예: HTML 에러 페이지)
 * 사용자 친화적인 에러 메시지를 던집니다.
 */
async function safeParseJson<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new Error(
      `서버 점검 중입니다. 잠시 후 다시 시도해 주세요. (HTTP ${response.status})`,
    );
  }
  return response.json() as Promise<T>;
}

function ensurePortoneSdk() {
  return new Promise<void>((resolve, reject) => {
    if (typeof window === "undefined") {
      reject(new Error("브라우저 환경에서만 결제를 진행할 수 있습니다."));
      return;
    }
    if (window.PortOne?.requestPayment) { resolve(); return; }
    const scriptId = "portone-v2-sdk";

    /* 🔴 load 이벤트에만 기대면 안 된다 — 이미 발화가 끝났거나 실패한 기존 태그에 리스너만 달면
       그 이벤트는 영영 울리지 않아 이 Promise 가 영원히 풀리지 않는다(이용권 결제 멈춤 제보의 실체).
       상한도 짧아야 한다: 클릭 핸들러 안이라 오래 기다리면 브라우저가 사용자 제스처로 보지 않아
       결제창이 팝업 차단된다. lib/payment/portone.ts 의 ensurePortOneSdk 와 같은 패턴. */
    let settled = false;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let capTimer: ReturnType<typeof setTimeout> | null = null;

    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (pollTimer) clearInterval(pollTimer);
      if (capTimer) clearTimeout(capTimer);
      if (ok && window.PortOne?.requestPayment) {
        resolve();
        return;
      }
      // 죽은 태그를 남기면 다음 시도가 그것을 물려받아 새 요청 없이 상한까지만 기다린다.
      try {
        document.getElementById(scriptId)?.remove();
      } catch { /* 제거 실패는 무시 */ }
      reject(new Error("결제 SDK를 불러오지 못했습니다. 네트워크 상태를 확인한 뒤 다시 시도해 주세요."));
    };

    const existingScript = document.getElementById(scriptId) as HTMLScriptElement | null;
    const script = existingScript || document.createElement("script");
    if (!existingScript) {
      script.id = scriptId;
      script.src = "https://cdn.portone.io/v2/browser-sdk.js";
      script.async = true;
    }

    script.addEventListener("load", () => finish(true), { once: true });
    script.addEventListener("error", () => finish(false), { once: true });

    // 이미 로드가 끝난 태그를 구제하는 경로. 50ms 는 클릭 반응으로 체감되지 않는 간격이다.
    pollTimer = setInterval(() => { if (window.PortOne?.requestPayment) finish(true); }, 50);
    capTimer = setTimeout(() => finish(false), PORTONE_SDK_READY_TIMEOUT_MS);

    if (!existingScript) document.body.appendChild(script);
  });
}

async function fetchPortOnePaymentConfig(apiBase: string): Promise<PortOnePaymentConfig> {
  const response = await authFetch(`${apiBase}/api/payments/config`, {
    method: "GET",
    credentials: "include",
  }, {
    retryOn401: false,
    apiBase,
  });
  const payload = await safeParseJson<PortOnePaymentConfig>(response);
  if (!response.ok) {
    throw new Error(payload.message || "포트원 V2 결제 설정을 확인할 수 없습니다.");
  }
  const storeId = String(payload.storeId || "").trim();
  const channelKey = String(payload.channelKey || "").trim();

  if (!storeId || !channelKey) {
    throw new Error(payload.message || "포트원 V2 결제 설정을 확인할 수 없습니다.");
  }
  return {
    ...payload,
    storeId,
    channelKey,
    noticeUrl: payload.noticeUrl,
    currency: payload.currency || "CURRENCY_KRW",
    payMethod: payload.payMethod || "CARD",
  };
}

// PortOne 결제 config(스토어/채널 키)는 세션 내 안정값이라 promise를 메모이즈해 반복 조회를 없앤다.
// 결제창 오픈 임계경로에서 재조회 왕복을 제거하고, 실패는 캐시하지 않아 다음 시도에 재조회한다.
let portOneConfigCachePromise: Promise<PortOnePaymentConfig> | null = null;
function fetchPortOnePaymentConfigCached(apiBase: string): Promise<PortOnePaymentConfig> {
  if (!portOneConfigCachePromise) {
    portOneConfigCachePromise = fetchPortOnePaymentConfig(apiBase).catch((error) => {
      portOneConfigCachePromise = null;
      throw error;
    });
  }
  return portOneConfigCachePromise;
}

function readPendingOrder() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("fortune_pending_order");
    if (!raw) return null;
    return JSON.parse(raw) as PendingOrder;
  } catch { return null; }
}

function clearPendingOrder() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("fortune_pending_order");
}

function readPendingSubscriptionOrder(expectedMerchantUid?: string) {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("fortune_pending_subscription_order");
    if (!raw) return null;
    const order = JSON.parse(raw) as PendingSubscriptionOrder;
    if (expectedMerchantUid && order?.merchantUid !== expectedMerchantUid) return null;
    return order;
  } catch {
    return null;
  }
}

function savePendingSubscriptionOrder(order: PendingSubscriptionOrder) {
  if (typeof window === "undefined") return;
  localStorage.setItem("fortune_pending_subscription_order", JSON.stringify(order));
}

function clearPendingSubscriptionOrder(expectedMerchantUid?: string) {
  if (typeof window === "undefined") return;
  if (expectedMerchantUid && !readPendingSubscriptionOrder(expectedMerchantUid)) return;
  try {
    localStorage.removeItem("fortune_pending_subscription_order");
    localStorage.removeItem("fortune_pending_subscription_pass");
  } catch { /* Storage may be unavailable after an external-app return. */ }
}

/** 주문에 기록된 결제수단(orderMethod)을 대기 화면 문구용 라벨로 푼다. 모르면 빈 문자열 → 종전 문구 그대로. */
function subscriptionMethodLabel(orderMethod: string | undefined) {
  const method = String(orderMethod || "").trim().toLowerCase();
  if (!method) return "";
  try {
    const label = checkoutEntry.directPayMethodLabel(method === "card_general" ? "CARD" : method.toUpperCase());
    return typeof label === "string" ? label.trim() : "";
  } catch {
    return "";
  }
}

/** 주문에 기록된 결제수단에서 **지금 무엇을 해야 하는지** 한 줄. 정본은 checkout-entry 의 표다. 모르면 "". */
function subscriptionMethodWaitText(orderMethod: string | undefined) {
  const method = String(orderMethod || "").trim();
  if (!method) return "";
  try {
    // 표기 정규화(card_general → CARD)는 코어가 맡는다 — 호출부마다 삼항을 두지 않는다.
    const wait = checkoutEntry.directPayMethodWaitText(method);
    return typeof wait === "string" ? wait.trim() : "";
  } catch {
    return "";
  }
}

/**
 * 대기 화면 문구 앞에 "{수단} 이용권 결제" 한 줄을 붙인다 — 어느 수단의 결제를 기다리는지 화면이 말한다.
 * `wait` 를 켜면 그 수단에서 지금 해야 할 일 한 줄을 뒤에 더 붙인다.
 * 🔴 켜는 곳은 **결제창을 띄우기 직전 단계 하나뿐이다.** 복귀 뒤 확인 화면에서 "인증을 마치면 돌아옵니다"
 * 는 이미 돌아온 사용자에게 거짓이고, 카카오페이라면 없는 카카오톡을 다시 찾아 나가게 만든다.
 */
function withSubscriptionMethod(orderMethod: string | undefined, text: string, options?: { wait?: boolean }) {
  const label = subscriptionMethodLabel(orderMethod);
  const head = label ? `${label} 이용권 결제\n${text}` : text;
  const wait = options?.wait ? subscriptionMethodWaitText(orderMethod) : "";
  return wait ? `${head}\n${wait}` : head;
}

/** PG 결제창에서 페이지가 통째로 리다이렉트돼 돌아온 복귀인지. 낙관 이용권 표시의 유일한 발동 조건이다. */
function isPortOneSubscriptionRedirectReturn() {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("portone_subscription_redirect") === "1";
}

function acquirePaymentRedirectLock(key: string) {
  if (typeof window === "undefined") return false;
  const lockKey = `${PAYMENT_REDIRECT_LOCK_PREFIX}${key}`;
  const now = Date.now();
  try {
    const expiresAt = Number(sessionStorage.getItem(lockKey) || 0);
    if (Number.isFinite(expiresAt) && expiresAt > now) return false;
    sessionStorage.setItem(lockKey, String(now + PAYMENT_REDIRECT_LOCK_TTL_MS));
    return true;
  } catch {
    return true;
  }
}

function releasePaymentRedirectLock(key: string) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(`${PAYMENT_REDIRECT_LOCK_PREFIX}${key}`);
  } catch {
    /* noop */
  }
}

type PendingSubscriptionPass = {
  merchantUid: string;
  tier: "free" | "standard" | "premium" | "vvip" | "family";
  profileLimit: number;
  startedAt: number;
};

function getPendingSubscriptionProfileLimit(_tier: PendingSubscriptionPass["tier"]) {
  return 0;
}

function savePendingSubscriptionPass(tier: PendingSubscriptionPass["tier"], merchantUid: string) {
  if (typeof window === "undefined") return;
  const payload: PendingSubscriptionPass = {
    merchantUid,
    tier,
    profileLimit: getPendingSubscriptionProfileLimit(tier),
    startedAt: Date.now(),
  };
  localStorage.setItem("fortune_pending_subscription_pass", JSON.stringify(payload));
}

// 낙관 이용권은 "PG 결제창에 다녀오는 동안"만 유효하다. 결제창에서 탭을 닫는 등으로 정리 코드가
// 돌지 못하면 키가 그대로 남는데, TTL 이 없으면 며칠 뒤 재방문에도 이용권 보유로 보인다.
const PENDING_SUBSCRIPTION_PASS_TTL_MS = 15 * 60 * 1000;
// 대기 기록 자체는 결과 확정(지급 성공·서버의 명확한 실패)까지 24시간 보존한다 — 재진입 부팅 재확인이
// 그동안 이어 간다. 위 15분은 낙관 이용권 '표시'에만 쓰는 창이라 둘을 나눈다(기록을 15분에 지우면
// 지급이 늦게 끝난 주문을 다시 찾지 못해 사용자가 '조회 멈춤'을 본다).
const PENDING_SUBSCRIPTION_PASS_RETENTION_MS = 24 * 60 * 60 * 1000;
/** 부팅 재확인이 결제창 직후(아직 PG 창이 열려 있을 수 있는 구간)의 주문을 건드리지 않게 하는 최소 경과 시간. */
const PENDING_SUBSCRIPTION_BOOT_RETRY_MIN_AGE_MS = 60 * 1000;

function readPendingSubscriptionPass(maxAgeMs: number = PENDING_SUBSCRIPTION_PASS_TTL_MS) {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("fortune_pending_subscription_pass");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingSubscriptionPass;
    const startedAt = Number(parsed?.startedAt || 0);
    const age = Date.now() - startedAt;
    if (!Number.isFinite(startedAt) || age > PENDING_SUBSCRIPTION_PASS_RETENTION_MS) {
      localStorage.removeItem("fortune_pending_subscription_pass");
      return null;
    }
    if (age > maxAgeMs) return null;
    return parsed;
  } catch {
    return null;
  }
}

/* ══════════════════════════════════════════════════════════════════
   서브 컴포넌트: Toast 알림 컨테이너
   화면 상단 중앙에 알림을 쌓아 표시하며 5초 후 자동 닫힙니다.
══════════════════════════════════════════════════════════════════ */

function ToastContainer({
  toasts,
  onDismiss,
  closeLabel,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
  closeLabel: string;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-5 left-1/2 z-[1010] -translate-x-1/2 flex flex-col gap-2 w-full max-w-sm px-4 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="alert"
          className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm font-semibold shadow-[0_8px_32px_rgba(0,0,0,0.18)] ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-300 text-emerald-800"
              : toast.type === "error"
                ? "bg-rose-50 border-rose-300 text-rose-800"
                : "bg-amber-50 border-amber-300 text-amber-900"
          }`}
        >
          {/* 아이콘 */}
          <span className="mt-0.5 flex-shrink-0 text-base">
            {toast.type === "success" ? "✅" : toast.type === "error" ? "⚠️" : "ℹ️"}
          </span>
          {/* 메시지 */}
          <span className="flex-1 leading-snug">{toast.text}</span>
          {/* 수동 닫기 버튼 */}
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="flex-shrink-0 text-base opacity-50 hover:opacity-90 transition-opacity"
            aria-label={closeLabel}
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

function MonthlyCreditBonusCard({
  balance,
  expiresAt,
  ledgers,
  copy,
  formatLocale,
}: {
  balance: number;
  expiresAt?: string | null;
  ledgers: MonthlyCreditLedgerItem[];
  copy: PointsPageCopy;
  formatLocale: string;
}) {
  const expiresLine = balance > 0 ? formatMonthlyStoneExpiry(expiresAt) : null;
  return (
    <section
      aria-label={copy.monthlyBonusAria}
      className="rounded-[24px] border border-[#cab8ff]/36 bg-[#0b1028]/92 p-5 text-slate-50 shadow-[0_18px_46px_rgba(7,10,28,0.36)]"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#ded4ff]">보너스 월정석</p>
          <h3 className="mt-1 text-lg font-black text-white">월정석 잔량</h3>
          <p className="mt-1 text-sm text-slate-200">
            월정석은 꿀단지 이용권과 이벤트로 지급되는 보너스 혜택이며, 월정석 자체는 별도로 구매하거나 충전할 수 없습니다. 받은 날로부터 30일간만 유효하고, 그 안에 쓰지 않은 지급분은 소멸합니다.
          </p>
        </div>
        <div className="rounded-[18px] border border-[#f3dd9a]/48 bg-[#f3dd9a]/18 px-4 py-3 text-left sm:text-right">
          <p className="text-xs font-bold text-[#ffe8a3]">현재 사용 가능</p>
          <p className="mt-1 text-2xl font-black text-white">{formatMonthlyCreditValue(balance, copy, formatLocale)}</p>
          <p className="mt-1 text-[11px] font-bold text-rose-100">구매·충전 불가</p>
          {expiresLine ? (
            <p className="mt-1 text-[11px] font-bold text-[#ffe8a3]">⏳ {expiresLine}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-4 rounded-[18px] border border-white/16 bg-[#050817]/72 p-3.5">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h4 className="text-sm font-bold text-white">월정석 사용 내역</h4>
          <span className="text-[11px] font-semibold text-slate-300">최근 {Math.min(ledgers.length, 8)}건</span>
        </div>
        {ledgers.length === 0 ? (
          <p className="text-sm text-slate-300">아직 월정석 사용 내역이 없습니다.</p>
        ) : (
          <div className="space-y-2">
            {ledgers.slice(0, 8).map((entry) => {
              const isSpend = entry.type === "MONTHLY_CREDIT_SPEND";
              return (
                <div
                  key={entry.id}
                  className="grid gap-2 rounded-[14px] border border-white/14 bg-white/[0.09] px-3 py-2.5 text-[12.5px] text-slate-100 sm:grid-cols-[88px_1fr_auto]"
                >
                  <span className={`w-fit rounded-full border px-2 py-0.5 text-[11px] font-bold ${isSpend ? "border-rose-200/50 text-rose-100" : "border-emerald-200/50 text-emerald-100"}`}>
                    {formatMonthlyCreditLedgerType(entry.type)}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-white">{formatMonthlyCreditLedgerReason(entry)}</span>
                    <span className="block text-[11px] text-slate-300">
                      {formatDateTime(entry.createdAt, formatLocale)} · {formatMonthlyCreditValue(Number(entry.afterBalance || 0), copy, formatLocale)}
                    </span>
                  </span>
                  <span className={`font-black ${isSpend ? "text-rose-100" : "text-emerald-100"}`}>
                    {formatMonthlyCreditLedgerAmount(entry, copy, formatLocale)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════════
  서브 컴포넌트: 콘텐츠 가치 단위 카드
  콘텐츠 기준은 가격 산정용 내부 단위로만 안내합니다.
══════════════════════════════════════════════════════════════════ */

function WalletCard({ name, copy }: { name: string; copy: PointsPageCopy }) {
  return (
    <section
      aria-label={copy.walletAria}
      className="overflow-hidden rounded-[24px] border border-white/16 bg-[#0b1028]/92 text-slate-50 shadow-[0_18px_46px_rgba(7,10,28,0.42)] backdrop-blur"
    >
      <div
        className="h-[3px] w-full"
        style={{ background: "linear-gradient(90deg, rgba(255,255,255,0), #f3dd9a 26%, #cab8ff 52%, #8cb8ff 78%, rgba(255,255,255,0))" }}
        aria-hidden="true"
      />
      <div
        className="rounded-b-[24px] p-5"
        style={{ background: "linear-gradient(135deg, rgba(13,19,43,0.94) 0%, rgba(39,34,82,0.86) 58%, rgba(92,78,137,0.72) 100%)" }}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl text-[26px]"
              style={{
                background: "radial-gradient(circle at 35% 30%, #fff8d8 0%, #f3dd9a 48%, #cab8ff 100%)",
                boxShadow: "0 0 24px rgba(243,221,154,0.32)",
              }}
              aria-hidden="true"
            >
              <ShopPigImage className="h-11 w-11 object-contain drop-shadow-[0_4px_8px_rgba(3,4,18,0.42)]" />
            </div>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#ded4ff]">
                연이의 꿀단지 이용권 상점
              </p>
              <p className="mt-1 text-[17px] font-black leading-tight text-white">{name} 님의 꿀단지 이용권 상점</p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-1 sm:items-end">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#ffe8a3]">
              원화 결제 기준
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[22px] font-black leading-none text-white">
                이용권
              </span>
            </div>
            <p className="max-w-[300px] text-[12.5px] leading-5 text-slate-100 sm:text-right">
              원화 단건 결제로 여는 기간 제한 없는 이용권이며, PDF와 고가 서비스 조건은 상품별 안내에 따릅니다.
            </p>
            <p className="max-w-[300px] text-[12.5px] font-bold leading-5 text-[#ffe8a3] sm:text-right">
              월정석은 보너스 혜택으로만 지급되며 월정석 자체는 구매·충전할 수 없습니다.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════════
  서브 컴포넌트: 원화 결제 상품 카드
  클릭 시 결제 방법 모달로 이동합니다.
══════════════════════════════════════════════════════════════════ */

const MOONLIGHT_TIER_LABELS: Record<SubscriptionTier, string> = {
  free: "이용권 없음",
  standard: "작은 꿀단지",
  premium: "중간 꿀단지",
  vvip: "큰 꿀단지",
  family: "패밀리 꿀단지",
};

function getMoonlightDaysLeft(expiresAt: string | null | undefined) {
  if (!expiresAt) return null;
  const date = new Date(expiresAt);
  if (!Number.isFinite(date.getTime())) return null;
  return Math.max(0, Math.ceil((date.getTime() - Date.now()) / 86_400_000));
}

function getMoonlightExpiryLabel(expiresAt: string | null | undefined, formatLocale: string) {
  if (!expiresAt) return "만료일 정보 없음";
  const date = new Date(expiresAt);
  if (!Number.isFinite(date.getTime())) return "만료일 정보 없음";
  return date.toLocaleDateString(formatLocale, { year: "numeric", month: "long", day: "numeric" });
}

// 🔴 2026-08-24 문구 정책: 모든 등급에 월 이용 한도가 있으므로 한도가 없다는 뜻의 표현을 쓰지
//    않는다. 금액은 worker/lib/profile-limits.js 의 PASS_LIMITS 와 뜻이 같아야 한다
//    (5,000 / 10,000 / 30,000원, family 상한 없음). 가드: verify:pass-tier-policy
function getMoonlightBenefitLabel(tier: SubscriptionTier) {
  if (tier === "family") return "이용권 대상 전체";
  if (tier === "vvip") return "3만원급 콘텐츠까지";
  if (tier === "premium") return "1만원급 콘텐츠까지";
  if (tier === "standard") return "5천원급 콘텐츠까지";
  return "이용권 혜택 선택 가능";
}

// 🔴 ShopPigImage · MoonlightShopHero 는 app/points/MoonShopFrame.tsx 로 옮겼다(2026-09-07).
//    로딩 폴백(ssr:false)과 부팅 중 화면이 본 렌더와 **같은 히어로**를 그려야 LCP/CLS 가 잡히는데,
//    이 파일은 지연 로드되는 청크라 여기 두면 서버 HTML 에 들어가지 못한다.

function MoonlightActivePassCard({
  subscription,
  formatLocale,
  isProcessing,
  onCancelSubscription,
  copy,
}: {
  subscription: SubscriptionStatus;
  formatLocale: string;
  isProcessing: boolean;
  onCancelSubscription: (resume: boolean) => void;
  copy: PointsPageCopy;
}) {
  const isActivePass = subscription.isActive && subscription.tier !== "free";
  const tier = isActivePass ? subscription.tier : "free";
  // 기간 없는 이용권(서버 센티널 만료일)은 날짜·D-day 대신 "기간 제한 없음 · 자동 갱신 없음".
  const isOpenEnded = isOpenEndedPassExpiry(subscription.expiresAt);
  const daysLeft = isOpenEnded ? null : getMoonlightDaysLeft(subscription.expiresAt);
  const daysLeftLabel = daysLeft === null ? "남은 기간 확인 중" : `${daysLeft}일 남음`;
  const progress = isActivePass ? (isOpenEnded ? 1 : Math.max(0, Math.min(1, (daysLeft ?? 0) / 30))) : 0;
  const expiryLabel = getMoonlightExpiryLabel(subscription.expiresAt, formatLocale);
  const title = MOONLIGHT_TIER_LABELS[tier];
  const benefits = [
    { icon: "✨", label: getMoonlightBenefitLabel(tier) },
    { icon: "🌙", label: copy.planFeatures.standard.notAutoBilling },
    { icon: "🗝️", label: tier === "family" ? "초융합 심층 리딩까지 이용권으로" : "한도 내 유료 리딩 혜택" },
  ];

  return (
    <section className="moon-card moon-active-card rounded-[24px] p-5 sm:p-6" aria-label={copy.currentPassAria}>
      <div className="relative z-10">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col items-start gap-3 sm:flex-row sm:items-center">
            {isActivePass ? (
              <HoneyPassArtwork tier={tier} className="h-16 w-16 sm:h-20 sm:w-20" sizes="(min-width: 640px) 80px, 64px" />
            ) : (
              <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-[rgba(167,139,250,0.12)] shadow-[0_0_28px_rgba(167,139,250,0.32)]">
                <span className="text-2xl text-white" aria-hidden="true">∞</span>
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-[color:var(--moon-mist)]">나의 꿀단지 이용권 혜택</p>
              <h2 className="mt-1 text-xl font-black leading-tight text-white">{title}</h2>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-sm font-bold text-[color:var(--moon-teal)]">
                <span className="h-2 w-2 rounded-full bg-[color:var(--moon-teal)] shadow-[0_0_12px_rgba(94,234,212,0.76)]" aria-hidden="true" />
                {isActivePass ? `${title} 이용 중 · 이용 한도 안에서 이용 가능` : "활성 이용권이 없습니다"}
              </p>
            </div>
          </div>
          <span className="moon-family-badge absolute right-0 top-0 rounded-full px-3 py-1 text-[11px] font-black sm:static">
            {tier === "family" ? "FAMILY HONEY JAR" : tier === "vvip" ? "LARGE HONEY JAR" : tier === "premium" ? "MEDIUM HONEY JAR" : tier === "standard" ? "SMALL HONEY JAR" : tier === "free" ? "READY" : String(tier).toUpperCase()}
          </span>
        </div>

        <div className="moon-phase-panel mt-5 rounded-[18px] p-4">
          <div className="moon-phase-stars" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <MoonIcon phase="progress" progress={progress} className="h-20 w-20 flex-shrink-0" title={copy.passRemainingTitle} />
              <div>
                <p className="text-xs font-bold text-[color:var(--moon-mist)]">{isActivePass && isOpenEnded ? "이용 기간" : "만료일"}</p>
                <p className="mt-1 text-base font-black text-white">{isActivePass ? (isOpenEnded ? openEndedPassLabel("ko") : expiryLabel) : "이용권 구매 후 표시됩니다"}</p>
              </div>
            </div>
            <p className="text-xl font-black text-[color:var(--moon-teal)]">{isActivePass ? (isOpenEnded ? null : daysLeftLabel) : MOONLIGHT_TIER_LABELS.free}</p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {benefits.map((benefit) => (
            <div key={benefit.label} className="moon-benefit-cell rounded-[16px] px-4 py-3">
              <span className="mr-2" aria-hidden="true">{benefit.icon}</span>
              <span className="text-sm font-black text-white">{benefit.label}</span>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <a href="/terms/#refund-policy" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm font-black text-[color:var(--moon-glow)] underline-offset-4 hover:underline">
            환불 요청 안내 보기 →
          </a>
          {isActivePass ? (
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => onCancelSubscription(Boolean(subscription.cancelAtPeriodEnd))}
              className="btn-moonlight-ghost inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-black disabled:cursor-not-allowed disabled:opacity-50"
            >
              이용권 상태 확인
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function MoonlightMonthlyCreditCard({
  balance,
  expiresAt,
  ledgers,
  copy,
  formatLocale,
  isLoading,
  hasError,
}: {
  balance: number;
  expiresAt?: string | null;
  ledgers: MonthlyCreditLedgerItem[];
  copy: PointsPageCopy;
  formatLocale: string;
  isLoading: boolean;
  hasError: boolean;
}) {
  const expiresLine = balance > 0 ? formatMonthlyStoneExpiry(expiresAt) : null;
  if (isLoading) {
    return (
      <section className="moon-card rounded-[24px] p-5 sm:p-6" aria-label={copy.monthlyBonusAria}>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[color:var(--moon-glow)]">보너스 월정석</p>
            <h2 className="mt-2 text-2xl font-black text-white">월정석의 흐름을 불러오는 중이에요</h2>
            <p className="mt-3 text-sm font-semibold leading-7 text-[color:var(--moon-silver)]">
              꿀단지 이용권과 보너스 혜택을 조용히 정돈하고 있어요.
            </p>
          </div>
          <div className="moonstone-counter flex min-h-[168px] min-w-[196px] flex-col items-center justify-center rounded-[22px] px-8 py-6 text-center">
            <p className="moon-loading-orb moonstone-counter__symbol text-4xl font-black">✦</p>
            <p className="moonstone-counter__label mt-3 text-sm font-black text-white">달빛 확인 중</p>
            <p className="moonstone-counter__note mt-1 text-xs font-bold text-[color:var(--moon-gold)]">잠시만 기다려 주세요</p>
          </div>
        </div>
        <div className="mt-6 space-y-3 border-t border-[color:var(--moon-rim)] pt-5">
          <div className="moon-loading-line h-4 w-40 rounded-full" />
          <div className="moon-loading-line h-20 rounded-[18px]" />
        </div>
      </section>
    );
  }

  if (hasError) {
    return (
      <section className="moon-card rounded-[24px] p-5 sm:p-6" aria-label={copy.monthlyBonusAria}>
        <div className="moon-empty flex flex-col items-center rounded-[18px] px-4 py-8 text-center">
          <MoonIcon phase="crescent" className="h-14 w-14" title={copy.monthlyBonusPendingTitle} />
          <p className="mt-3 text-base font-black text-white">월정석의 달빛이 잠시 흐려졌어요</p>
          <p className="mt-2 max-w-md text-sm font-semibold leading-6 text-[color:var(--moon-mist)]">
            잔량과 사용 내역은 곧 다시 확인할 수 있어요.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="moon-card rounded-[24px] p-5 sm:p-6" aria-label={copy.monthlyBonusAria}>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[color:var(--moon-glow)]">보너스 월정석</p>
          <h2 className="mt-2 text-2xl font-black text-white">월정석이란?</h2>
          <p className="mt-3 text-sm font-semibold leading-7 text-[color:var(--moon-silver)]">
            특별한 날, 카카오톡 공유, 운영 이벤트를 통해서만 얻을 수 있는 보너스 재화입니다. 월정석 자체는 별도로 구매하거나 충전할 수 없습니다.
          </p>
          <p className="mt-2 text-xs font-semibold leading-6 text-[color:var(--moon-glow)]">
            월정석은 받은 날로부터 30일간만 쓸 수 있고, 그 안에 안 쓰면 사라져요. 나눠 받았다면 각각 받은 날을 기준으로 따로 만료되고, 쓸 때는 먼저 만료되는 것부터 빠져나갑니다.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {["특별한 날", "카카오톡 공유", "운영 이벤트"].map((source) => (
              <span key={source} className="moonstone-source-pill rounded-full px-3 py-1 text-xs font-black">
                ✦ {source}
              </span>
            ))}
          </div>
        </div>
        <div className="moonstone-counter flex min-h-[178px] min-w-[206px] flex-col items-center justify-center rounded-[24px] px-8 py-6 text-center">
          <p className="moonstone-counter__symbol text-base font-black">✦</p>
          <p className="moonstone-counter__value mt-1 text-5xl font-black leading-none">{Math.max(0, Math.floor(Number(balance || 0))).toLocaleString(formatLocale)}</p>
          <p className="moonstone-counter__label mt-3 text-sm font-black text-white">현재 사용 가능</p>
          <p className="moonstone-counter__note mt-1 text-xs font-bold text-[color:var(--moon-gold)]">이벤트 전용 재화</p>
          {expiresLine ? (
            <p className="moonstone-counter__note mt-1 text-xs font-bold text-[color:var(--moon-glow)]">⏳ {expiresLine}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-6 border-t border-[color:var(--moon-rim)] pt-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-base font-black text-white">월정석 사용 내역</h3>
          <span className="text-xs font-bold text-[color:var(--moon-mist)]">최근 {Math.min(ledgers.length, 8)}건</span>
        </div>
        {ledgers.length === 0 ? (
          <div className="moon-empty flex flex-col items-center rounded-[18px] px-4 py-8 text-center">
            <MoonIcon phase="crescent" className="h-14 w-14" title={copy.monthlyBonusEmptyTitle} />
            <p className="mt-3 text-base font-black text-white">아직 달빛이 흐르지 않았어요</p>
            <p className="mt-2 max-w-md text-sm font-semibold leading-6 text-[color:var(--moon-mist)]">
              꿀단지 이용권을 구매하면 보너스 월정석을 받을 수 있어요.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {ledgers.slice(0, 8).map((entry) => {
              const isSpend = entry.type === "MONTHLY_CREDIT_SPEND";
              return (
                <div key={entry.id} className="moonstone-ledger-row grid gap-2 rounded-[16px] px-4 py-3 text-sm text-[color:var(--moon-silver)] sm:grid-cols-[110px_1fr_auto]">
                  <span className={`w-fit rounded-full border px-2 py-0.5 text-xs font-black ${isSpend ? "border-rose-300/50 text-rose-100" : "border-teal-300/50 text-teal-100"}`}>
                    {formatMonthlyCreditLedgerType(entry.type)}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-black text-white">{formatMonthlyCreditLedgerReason(entry)}</span>
                    <span className="block text-xs text-[color:var(--moon-mist)]">
                      {formatDateTime(entry.createdAt, formatLocale)} · {formatMonthlyCreditValue(Number(entry.afterBalance || 0), copy, formatLocale)}
                    </span>
                  </span>
                  <span className={`font-black ${isSpend ? "text-rose-100" : "text-[color:var(--moon-teal)]"}`}>
                    {formatMonthlyCreditLedgerAmount(entry, copy, formatLocale)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

type OverseasCharge = { notice: string; approx: (krw: number) => string };

/**
 * 해외카드 결제 고지 — 이용권 상점용.
 *
 * 🔴 문구·환산 규격의 정본은 js/core/checkout-entry.js 하나다(결제창 3종과 **같은 i18n 키**를 쓴다).
 *    여기서 문구를 새로 적으면 12개 로케일을 또 손으로 써야 하고, 결제창과 상점의 고지가 갈라진다.
 * 🔴 마운트 뒤에만 조회한다 — checkoutEntry 는 레거시 스크립트가 올라온 뒤에야 존재해서
 *    렌더 중에 부르면 SSR 과 첫 클라 렌더에서 throw 한다(legacy-core-runtime 계약).
 * 한국어 화면에서는 null 이라 기존 마크업과 완전히 같다.
 */
function useOverseasCharge(): OverseasCharge | null {
  const [charge, setCharge] = useState<OverseasCharge | null>(null);
  useEffect(() => {
    try {
      // 빈 문자열이면 한국어 화면이다 — 고지를 통째로 생략한다(국내 사용자에게는 노이즈).
      if (checkoutEntry.buildOverseasChargeNoticeHtml({ amountKrw: 0 }) === "") return;
      const notice = checkoutEntry.text(
        "payment.overseas.chargedInKrw",
        "결제는 원화(KRW)로 승인됩니다. 해외 발급 카드 결제는 준비 중이며 아직 이용이 보장되지 않습니다. 환전은 카드사 환율로 이루어집니다.",
      );
      setCharge(() => ({
        notice,
        approx: (krw: number) => {
          // 🔴 표시 전용이다. 이 값을 결제 금액으로 쓰면 화면 금액 ≠ 승인 금액이 된다
          //    (승인 통화는 언제나 KRW — scripts/verify-overseas-payment-notice.mjs 가 막는다).
          const amount = checkoutEntry.formatReferenceAmount(krw);
          return amount ? checkoutEntry.text("payment.overseas.approx", "약 {amount} 상당", { amount }) : "";
        },
      }));
    } catch {
      // 런타임이 아직 없으면 고지를 생략한다 — 결제 자체와 무관한 부가 표기다.
    }
  }, []);
  return charge;
}
// 사용자가 화면을 만지면 #moonlight-plans 진입 맞춤을 멈춘다.
const PLANS_ENTRY_STOP_EVENTS = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
function MoonlightShopPlans({
  subscription,
  onSubscribe,
  onGift,
  onCancelSubscription,
  isProcessing,
  highlightedPlan,
  copy,
  formatLocale,
  consultationExhausted,
  lang,
  entrySettled,
}: {
  lang: LoadingLocale;
  /** 로그인 확인과 보유 이용권 첫 조회가 끝났는가(#moonlight-plans 진입 맞춤용). */
  entrySettled: boolean;
  subscription: SubscriptionStatus;
  onSubscribe: (plan: SubscriptionPlan) => void;
  onGift: (plan: SubscriptionPlan) => void;
  onCancelSubscription: (resume: boolean) => void;
  isProcessing: boolean;
  highlightedPlan: "standard" | "premium" | "vvip" | "family" | null;
  copy: PointsPageCopy;
  formatLocale: string;
  consultationExhausted: boolean;
}) {
  const promoActive = useFortunePromoActive();
  const comparison = promoActive ? lightFortunes : lightFortunes.afterPromo;
  const { ready: saleReady, status: saleStatus, refresh: refreshSale } = usePassSaleAvailabilityDetails();
  // #moonlight-plans 로 들어오면 이용권 머리에 맞춘다(렌더 순서는 그대로). 들어올 때의 해시만 본다.
  // 첫 조회(로그인·보유 이용권)가 끝나면 다시 맞추고, 그 뒤 위 카드(교환소·남은 한도·상태 카드)가 늦게 커지면
  // 사용자가 화면을 만지기 전 잠깐만 따라 맞춘다(실측: 교환소가 168→567px 로 커지며 이용권을 밀어냈다).
  // 그다음은 움직이지 않으므로 페이지 안 링크(#moonlight-plans)는 브라우저 스크롤에 맡긴다.
  const plansEntry = useRef<"pending" | "done" | null>(null);
  useEffect(() => {
    if (plansEntry.current === null) plansEntry.current = window.location.hash === "#moonlight-plans" ? "pending" : "done";
    if (plansEntry.current !== "pending") return;
    const plans = document.getElementById("moonlight-plans");
    if (!entrySettled) {
      if (window.location.hash === "#moonlight-plans") plans?.scrollIntoView({ block: "start" });
      return;
    }
    plansEntry.current = "done";
    if (window.location.hash !== "#moonlight-plans" || !plans?.parentElement) return;
    const align = () => plans.scrollIntoView({ block: "start", behavior: "instant" });
    align();
    // ResizeObserver 가 없는 옛 브라우저는 진입 맞춤 한 번으로 끝낸다(따라 맞추기 생략).
    if (typeof ResizeObserver !== "function") return;
    const follow = new ResizeObserver(align);
    follow.observe(plans.parentElement);
    const stop = () => {
      follow.disconnect();
      window.clearTimeout(timer);
      for (const type of PLANS_ENTRY_STOP_EVENTS) window.removeEventListener(type, stop);
    };
    const timer = window.setTimeout(stop, 6000);
    for (const type of PLANS_ENTRY_STOP_EVENTS) window.addEventListener(type, stop, { passive: true });
    return stop;
  }, [entrySettled]);
  const activeTierRank = subscription.isActive ? getSubscriptionTierRank(subscription.tier) : 0;
  const overseasCharge = useOverseasCharge();

  return (
    <section id="moonlight-plans" className="moon-pass-benefits moon-card scroll-mt-24 rounded-[24px] p-5 sm:p-6" aria-label={copy.subscriptionAria}>
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="mt-2 text-2xl font-black text-white">꿀단지 이용권</h2>
          {/* Tertiary: 상담 방법 전용 공개 페이지가 없어 상담 비교·결과 예시 페이지로 보낸다. */}
          <Link href="/consultation-samples/" prefetch={false} className="inline-flex min-h-11 items-center text-sm font-bold text-[color:var(--moon-gold)] underline underline-offset-4 [word-break:keep-all]" data-pass-methods-link>{copy.passMethodsLink}</Link>
        </div>
        {subscription.isActive && subscription.tier !== "free" ? (
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => onCancelSubscription(Boolean(subscription.cancelAtPeriodEnd))}
            className="btn-moonlight-ghost inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-black disabled:cursor-not-allowed disabled:opacity-50"
          >
            이용권 상태 확인
          </button>
        ) : null}
      </div>

      {lang === "ko" ? (
        <div data-pass-pitch className="mb-6 rounded-[20px] border border-[color:var(--moon-rim)] p-4 sm:p-5">
          <p className="text-lg font-black leading-snug text-white [word-break:keep-all]">구독처럼 한 번 담아 두고 상담마다 꺼내 쓰기</p>
          <p className="mt-1 text-sm font-black text-[color:var(--moon-gold)]">{openEndedPassLabel(lang)}</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {PASS_PITCH_VOICES.map((voice) => (
              <li key={voice.name} className="flex items-start gap-3" data-pass-pitch-voice>
                <Image src={voice.image} alt="" width={192} height={192} sizes="56px" loading="lazy" className="h-14 w-14 flex-shrink-0 rounded-2xl" />
                <p className="min-w-0 text-sm leading-relaxed text-[color:var(--moon-silver)] [word-break:keep-all]">
                  <strong className="block font-black text-white">{voice.name}</strong>
                  {voice.line}
                </p>
              </li>
            ))}
          </ul>
          <ol className="mt-4 grid grid-cols-3 gap-2" data-pass-steps>
            {PASS_PITCH_STEPS.map((step, index) => (
              <li key={step} className="rounded-xl border border-[color:var(--moon-rim)] px-2 py-2 text-center text-xs font-bold leading-snug text-[color:var(--moon-silver)] [word-break:keep-all]">
                <span className="block text-sm font-black text-[color:var(--moon-gold)]">{index + 1}</span>
                {step}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs font-black text-[color:var(--moon-gold)]">이런 분께 권해요</p>
          <ul className="mt-1 grid gap-1 text-sm font-bold text-white [word-break:keep-all]">
            {PASS_PITCH_FOR.map((who) => (
              <li key={who} className="flex gap-2"><span aria-hidden="true" className="text-[color:var(--moon-gold)]">·</span>{who}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <h3 className="text-lg font-black leading-snug text-white [word-break:keep-all]" data-pass-group>{copy.passGroupTitle}</h3>
      <p className="mb-4 mt-1 text-sm font-black leading-relaxed text-[color:var(--moon-gold)] [word-break:keep-all]" data-pass-common>{copy.passCommonLine(lightFortunes.count)}</p>
      {saleStatus === "error" ? (
        <div role="status" className="mb-4 rounded-xl border border-[color:var(--moon-rim)] p-4 text-sm text-[color:var(--moon-mist)]">
          <p>이용권 판매 정보를 불러오지 못했어요. 다시 확인해 주세요.</p>
          <button type="button" onClick={refreshSale} className="mt-2 min-h-11 px-3 font-bold text-[color:var(--moon-gold)] underline underline-offset-4">판매 정보 다시 확인하기</button>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isCurrentActive = subscription.isActive && subscription.tier === plan.tier;
          const isHighlighted = highlightedPlan === plan.tier;
          const planTierRank = getSubscriptionTierRank(plan.tier);
          // 상담 한도를 다 쓴 보유자의 구매는 새 이용권이다. 서버도 같은 기준으로 받는다.
          const lowerTierBlocked = !consultationExhausted && activeTierRank > 0 && planTierRank < activeTierRank;
          const ctaDisabled = isProcessing || lowerTierBlocked || !saleReady[plan.tier] || (subscription.isActive && !consultationExhausted && subscription.passPolicyVersion !== CURRENT_PASS_POLICY_VERSION);
          // under* 는 위 정책 칩과 같은 "일반 N원 이하 이용 가능" 문구라 중복으로 보인다.
          const features = plan.features.slice(0, 4)
            .filter((feature) => !feature.startsWith("under"))
            .map((feature) => formatSalePlanFeature(plan.tier, feature, copy, formatLocale));
          const coverage = passFishCoverage(plan.tier);
          // 절약률은 자세히 보기의 "단건 결제 기준 이용 가치"(라이트 운세 각 1회 + 상담 한도)와 같은 값에서 계산한다.
          const singleValue = comparison.paidValueKRW + (currentPassPlan(plan.tier)?.monthlyLimitCoin || 0) * 100;
          const savePercent = promoActive !== null && singleValue > plan.wonPrice ? Math.floor((1 - plan.wonPrice / singleValue) * 100) : 0;
          const reachable = coverage.fish.filter((fish) => fish.usable);
          const reach = coverage.fusion
            ? copy.passReachFusion(localizedTier("assorted", lang), localizedTier("omakase", lang))
            : reachable.length ? copy.passReachFish(localizedTier(reachable[reachable.length - 1].id, lang)) : copy.passReachNone;

          return (
            <article key={plan.id} data-pass-plan={plan.tier} className={`moon-plan-card flex flex-col rounded-[22px] p-4 ${isHighlighted ? "ring-2 ring-[color:var(--moon-glow)]" : ""} ${lowerTierBlocked ? "opacity-60" : ""}`}>
              <div className="flex items-center gap-3">
                <div className="relative h-[72px] w-[72px] flex-shrink-0">
                  <HoneyPassArtwork tier={plan.tier} className="h-[72px] w-[72px]" sizes="72px" />
                  {/* 추천 등급 강조용 장식 이미지 — 텍스트 배지가 의미를 전달하므로 alt 는 비운다. */}
                  {plan.badge === "recommended" && !isCurrentActive ? (
                    <Image src="/assets/yeoni/honey-passes/recommend-badge-v1.webp" alt="" width={120} height={120} sizes="40px" loading="lazy" className="absolute -bottom-1 -right-2 h-10 w-10 object-contain drop-shadow-[0_4px_8px_rgba(3,4,18,0.42)]" />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-black leading-snug text-white [word-break:keep-all]">{currentPassPlan(plan.tier)?.name || copy.planTitles[plan.tier]}</h3>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {plan.badge && !isCurrentActive ? (
                      <span className="rounded-full bg-[rgba(129,140,248,0.16)] px-2 py-0.5 text-[11px] font-black text-[color:var(--moon-family)]">
                        {copy.planBadges[plan.badge] || plan.badge}
                      </span>
                    ) : null}
                    {isCurrentActive ? (
                      <span className="rounded-full bg-[rgba(94,234,212,0.16)] px-2 py-0.5 text-[11px] font-black text-[color:var(--moon-teal)]">현재 이용 중</span>
                    ) : null}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold text-[color:var(--moon-gold)]">{formatWon(plan.wonPrice, copy, formatLocale)}</p>
              {lang === "ko" && savePercent > 0 ? (
                <p className="mt-1 w-fit rounded-full bg-[rgba(94,234,212,0.14)] px-2.5 py-0.5 text-xs font-black text-[color:var(--moon-teal)]" data-pass-save>단건 결제 기준 최대 {savePercent}% 절약</p>
              ) : null}
              {overseasCharge?.approx(plan.wonPrice) ? (
                <p className="text-xs font-bold text-[color:var(--moon-mist)]">{overseasCharge.approx(plan.wonPrice)}</p>
              ) : null}
              <p className="mt-2 text-sm font-black text-white">{copy.passConsultLimit(formatWon((currentPassPlan(plan.tier)?.monthlyLimitCoin || 0) * 100, copy, formatLocale))}</p>
              <p className="text-xs font-bold leading-relaxed text-[color:var(--moon-silver)] [word-break:keep-all]">{formatSubscriptionPlanPolicy(plan, copy, formatLocale)}</p>
              {/* 생선 칩: 이 등급으로 실제 열 수 있는 생선만 그린다(범위 정본 passFishCoverage). 하나도 없으면 목록을 생략한다.
                  뜻은 아래 글자가 전달하므로 그림은 장식이다. */}
              {reachable.length ? (
                <ul className="mt-3 grid grid-cols-4 gap-1" aria-hidden="true" data-pass-fish-ladder>
                  {reachable.map((fish) => (
                    <li key={fish.id} data-usable={fish.usable} className="min-w-0 text-center">
                      <Image src={`/assets/yeongnyangi/fish/${fish.id}.webp`} alt="" width={240} height={160} sizes="56px" loading="lazy" className="mx-auto h-auto w-full max-w-14 object-contain" />
                      <span className="block text-[10px] font-bold leading-tight text-[color:var(--moon-silver)] [word-break:keep-all]">{localizedTier(fish.id, lang)}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="mt-2 text-sm font-black text-[color:var(--moon-teal)] [word-break:keep-all]" data-pass-reach>{reach}</p>
              <div className="mt-auto pt-3">
                <button
                  type="button"
                  onClick={() => onSubscribe(plan)}
                  disabled={ctaDisabled}
                  className={`${plan.badge === "recommended" ? "btn-moonlight" : "btn-moonlight-ghost !border-[color:var(--moon-silver)]"} inline-flex min-h-11 w-full items-center justify-center rounded-xl px-4 text-sm font-black disabled:cursor-not-allowed disabled:opacity-75`}
                >
                  {saleStatus === "loading" ? "판매 정보 확인 중" : saleStatus === "error" ? "판매 정보 확인 필요" : saleReady[plan.tier] === undefined ? "판매 정보 확인 필요" : !saleReady[plan.tier] ? "판매 준비 중" : isCurrentActive ? (consultationExhausted ? "다시 구매하기 →" : "연장하기 →") : lowerTierBlocked ? copy.lowerTierBlocked : "구매하기 →"}
                </button>
                <button type="button" onClick={() => onGift(plan)} disabled={isProcessing || !saleReady[plan.tier]} className="mt-2 min-h-11 w-full rounded-xl border border-[color:var(--moon-rim)] px-3 py-2 text-sm font-bold disabled:opacity-50">🎁 선물하기</button>
                <p className="mt-1 flex items-center justify-center gap-1 text-center text-[11px] font-bold text-[color:var(--moon-mist)]">
                  <ShopPigImage className="h-4 w-4 object-contain" />
                  {GIFT_PROMO_LINE}
                </p>
                {lowerTierBlocked ? (
                  <p className="mt-1 text-xs font-bold text-[color:var(--moon-mist)]">{copy.lowerTierBlockedHelp}</p>
                ) : null}
              </div>
              <details className="mt-3 border-t border-[color:var(--moon-rim)] pt-1 text-xs leading-relaxed text-[color:var(--moon-mist)]">
                <summary className="flex min-h-11 cursor-pointer items-center font-bold text-[color:var(--moon-silver)]">{copy.passDetails}</summary>
                {/* 첫 줄은 기간 조건. 생선 개수는 그 아래로 내린다(예전에는 첫 줄이 생선 개수였다). */}
                <p className="font-bold text-[color:var(--moon-silver)]" data-pass-details-first>{openEndedPassLabel(lang)}</p>
                <p className="mb-2 font-bold">원화 단건 결제로 구매하는 이용권</p>
                {reachable.length ? <p className="mb-2 font-bold text-[color:var(--moon-silver)] [word-break:keep-all]">{copy.passCountsLine(reachable.map((fish) => copy.passCount(localizedTier(fish.id, lang), fish.count)).join(" · "))}</p> : null}
                {promoActive !== null && <p className="mt-1 font-black text-[color:var(--moon-gold)]">{copy.passLightLine(lightFortunes.count, formatWon(comparison.paidValueKRW, copy, formatLocale))}</p>}
                <div className="mt-2 flex flex-wrap gap-1">
                  {features.map((feature) => (
                    <span key={feature} className="rounded-full border border-[color:var(--moon-rim)] px-2 py-0.5 font-bold">
                      {feature}
                    </span>
                  ))}
                </div>
                {promoActive !== null && <p className="mt-2">단건 결제 기준 이용 가치 <s>{formatWon(comparison.paidValueKRW + (currentPassPlan(plan.tier)?.monthlyLimitCoin || 0)*100, copy, formatLocale)}</s></p>}
                <p>지금 유료인 라이트 운세 각 1회와 상담 한도를 모두 이용했을 때 기준 · 지금 무료인 운세는 더하지 않았어요</p>
              </details>
            </article>
          );
        })}
      </div>
      <p className="mt-4 text-[12px] leading-relaxed text-[color:var(--moon-mist)]">{copy.passTerminationNote}</p>
      {overseasCharge ? (
        <p className="mt-2 text-xs font-bold leading-relaxed text-[color:var(--moon-mist)]">{overseasCharge.notice}</p>
      ) : null}
    </section>
  );
}

function MoonlightOrderHistory({
  payments,
  cancelingPaymentId,
  requestCancelPayment,
  copy,
  formatLocale,
  isLoading,
  hasError,
  historyDeferred,
}: {
  payments: PaymentHistoryItem[];
  cancelingPaymentId: string | null;
  requestCancelPayment: (payment: PaymentHistoryItem) => void;
  copy: PointsPageCopy;
  formatLocale: string;
  isLoading: boolean;
  hasError: boolean;
  historyDeferred: boolean;
}) {
  if (isLoading) {
    return (
      <section className="moon-card rounded-[24px] p-5 sm:p-6">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-xl font-black text-white">최근 주문 내역</h2>
          <span className="text-xs font-bold text-[color:var(--moon-mist)]">이용권 주문 기록 확인 중</span>
        </div>
        <div className="space-y-3">
          <div className="moon-loading-line h-24 rounded-[18px]" />
          <div className="moon-loading-line h-24 rounded-[18px]" />
        </div>
      </section>
    );
  }

  if (hasError) {
    return (
      <section className="moon-card rounded-[24px] p-5 sm:p-6">
        <div className="moon-empty flex flex-col items-center rounded-[18px] px-4 py-8 text-center">
          <MoonIcon phase="outline" className="h-14 w-14" title={copy.passOrderHistoryPendingTitle} />
          <p className="mt-3 text-base font-black text-white">주문 내역을 잠시 불러오지 못했어요</p>
          <p className="mt-2 max-w-md text-sm font-semibold leading-6 text-[color:var(--moon-mist)]">
            결제 기능은 그대로 유지되며, 내역은 잠시 뒤 다시 확인할 수 있어요.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="moon-card rounded-[24px] p-5 sm:p-6">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-black text-white">최근 주문 내역</h2>
        <span className="text-xs font-bold text-[color:var(--moon-mist)]">주문시각 / 결제시각 / 승인번호 / 영수증</span>
      </div>
      {historyDeferred ? (
        <div className="moon-empty flex flex-col items-center rounded-[18px] px-4 py-8 text-center">
          <p className="text-base font-black text-white">주문 내역은 별도 화면에서 확인할 수 있어요.</p>
          <Link href="/points/history" className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-[#f3dd9a] hover:text-[#ffe8a3]">이용권 주문 내역</Link>
        </div>
      ) : payments.length === 0 ? (
        <div className="moon-empty flex flex-col items-center rounded-[18px] px-4 py-8 text-center">
          <ShopPigImage className="h-[72px] w-[72px] object-contain drop-shadow-[0_6px_14px_rgba(3,4,18,0.5)]" />
          <p className="mt-3 text-base font-black text-white">첫 번째 꿀단지 이용권을 구매해보세요</p>
          <p className="mt-2 max-w-md text-sm font-semibold leading-6 text-[color:var(--moon-mist)]">
            이용권 주문 내역이 이곳에 차분히 쌓입니다.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {payments.map((payment) => {
            const isPassAccess = payment.isPassAccess === true;
            const statusMeta = mapPaymentStatusLabel(payment.status, copy);
            // 이용권 이용 건은 실제 결제가 아니므로 취소·영수증 대상이 아니다.
            const canCancel = canRequestPaymentCancel(payment);
            return (
              <div key={payment.id} className="rounded-[18px] border border-[color:var(--moon-rim)] bg-[rgba(21,24,64,0.78)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-base font-black text-white">
                    {formatWon(payment.paymentAmount, copy, formatLocale)}
                    {isPassAccess && (payment.passListPriceWon || 0) > 0 && (
                      <span className="ml-2 text-xs font-bold text-[color:var(--moon-mist)]">
                        정가 {formatWon(payment.passListPriceWon || 0, copy, formatLocale)} · 이용권 적용
                      </span>
                    )}
                  </p>
                  <span
                    className={`rounded-full border px-2.5 py-1 text-xs font-black ${
                      isPassAccess
                        ? "border-[color:var(--moon-family)] text-[color:var(--moon-family)]"
                        : statusMeta.cls
                    }`}
                  >
                    {isPassAccess ? "이용권 적용" : statusMeta.label}
                  </span>
                </div>
                <div className="mt-3 grid gap-1 text-xs font-semibold text-[color:var(--moon-mist)] sm:grid-cols-2">
                  <p>주문시각: {formatDateTime(payment.createdAt || payment.updatedAt, formatLocale)}</p>
                  <p>결제시각: {formatPaymentTimeLabel(payment, copy, formatLocale)}</p>
                  <p>최근변경: {formatDateTime(payment.updatedAt || payment.paidAt || payment.createdAt, formatLocale)}</p>
                  <p>결제수단: {formatPaymentMethodLabel(payment, copy)}</p>
                  {!isPassAccess && <p>승인번호: {payment.approvalNumber || "-"}</p>}
                  <p>주문번호: {payment.merchantUid || "-"}</p>
                  {!isPassAccess && <p>결제ID: {payment.impUid || "-"}</p>}
                </div>
                {isPassAccess ? (
                  <p className="mt-3 text-xs font-bold text-[color:var(--moon-teal)]">
                    이용권으로 무료 이용한 건이라 결제·환불 대상이 아닙니다.
                  </p>
                ) : (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {payment.receiptUrl ? (
                    <a href={payment.receiptUrl} target="_blank" rel="noreferrer" className="btn-moonlight-ghost inline-flex min-h-11 items-center rounded-lg px-3 text-xs font-black">
                      영수증 보기
                    </a>
                  ) : (
                    <span className="text-xs font-bold text-[color:var(--moon-mist)]">영수증 URL 미제공</span>
                  )}
                  <button
                    type="button"
                    disabled={!canCancel || cancelingPaymentId === payment.id}
                    onClick={() => requestCancelPayment(payment)}
                    className="inline-flex min-h-11 items-center rounded-lg border border-rose-300/45 bg-rose-400/10 px-3 text-xs font-black text-rose-100 transition-colors hover:bg-rose-400/16 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {cancelingPaymentId === payment.id ? "취소 처리 중..." : "결제 취소 요청"}
                  </button>
                </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function MoonlightPaymentNotice() {
  return (
    <section className="moon-card rounded-[20px] px-5 py-4 text-sm font-semibold leading-7 text-[color:var(--moon-silver)]">
      꿀단지는 꿀꿀 운세의 대상 상담에 쓸 수 있고, 영냥이 상담은 등급에 따라 적용 범위가 달라요. 작은 꿀단지는 영냥이 상담에 쓸 수 없고, 모둠·오마카세는 패밀리 꿀단지에만 적용돼요. 상품별 이용 가능 여부는 결제 전에 확인할 수 있어요. 자동 갱신은 없고, 기존 구매와 선물은 원래 조건을 유지해요.
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════════
   메인 페이지 컴포넌트: PointsPage
══════════════════════════════════════════════════════════════════ */

export default function PointsPage() {
  const [consultationQuery]=useState(()=>new URLSearchParams(typeof window==='undefined'?'':window.location.search));
  const consultationContext=useMemo(()=>readConsultationContext(consultationQuery),[consultationQuery]);
  const consultationShop=consultationQuery.get('context')==='yeongnyangi';
  const router = useRouter();
  const authState = useAuthStore();
  const userAccess = useUserAccess();
  const authStoreUserId = authState.user?.id || "";
  // 영냥이 세트 카드도 꿀단지 이용권 카드와 같은 원화 청구 고지를 쓴다(문구 정본은 이 파일의 useOverseasCharge 하나).

  /** 모바일 리디렉션 복귀를 한 번만 처리하기 위한 플래그 */
  const redirectHandledRef = useRef(false);
  // 리다이렉트 복귀 효과가 이용권 confirm 을 **실제로 발사했는지**. 부팅 폴백의 양보 기준이다.
  const redirectConfirmStartedRef = useRef(false);
  const pendingSubscriptionBootRetryRef = useRef(false);
  const paymentActionLockRef = useRef<{ key: string; startedAt: number } | null>(null);
  const confirmPaymentInFlightRef = useRef(new Map<string, Promise<ConfirmResponse>>());
  const confirmSubscriptionInFlightRef = useRef(new Map<string, Promise<ConfirmSubscriptionResponse>>());
  const pendingSubscriptionConfirmRef = useRef<PendingSubscriptionConfirm | null>(null);
  const subscriptionStatusCheckInFlightRef = useRef(false);
  const subscriptionStatusCheckHandlerRef = useRef<(() => Promise<void>) | null>(null);
  // 지급 대기·결제 직후 미확정 주문의 자동 재확인(주문당 약 2분 예산). 재시도는 수동 버튼과 같은 핸들러를 탄다.
  const subscriptionAutoRecheckRef = useRef<{ merchantUid: string; firstAt: number; attempt: number; timer: number | null } | null>(null);
  useEffect(() => () => {
    const auto = subscriptionAutoRecheckRef.current;
    if (auto?.timer != null) window.clearTimeout(auto.timer);
    subscriptionAutoRecheckRef.current = null;
  }, []);
  const pendingSinglePaymentConfirmRef = useRef<PendingSinglePaymentConfirm | null>(null);
  const singlePaymentStatusCheckInFlightRef = useRef(false);
  const singlePaymentStatusCheckHandlerRef = useRef<(() => Promise<void>) | null>(null);
  const singlePaymentConfirmFlowRef = useRef<{
    key: string;
    promise: Promise<"success" | "unknown" | "failed">;
  } | null>(null);
  const singlePaymentConfirmTimerRef = useRef<number | null>(null);
  const fetchMyPointStateInFlightRef = useRef<Promise<void> | null>(null);
  const fetchSubscriptionStatusInFlightRef = useRef<Promise<void> | null>(null);
  const hasVerifiedShopSnapshotRef = useRef(false);
  /** Toast ID 증가용 카운터 */
  const toastCounter = useRef(0);

  /* ── API 기본 URL ─────────────────────────────────────────────── */
  const apiBase = useMemo(() => getApiBaseUrl(), []);
  const [lang, setLang] = useState<LoadingLocale>(() => getCurrentLoadingLocale());
  const copy = POINTS_PAGE_COPY[lang] || POINTS_PAGE_COPY.en;
  const formatLocale = FORMAT_LOCALE_BY_LANG[lang] || FORMAT_LOCALE_BY_LANG.ko;

  /**
   * 이용권 결제 확인 모달의 결제수단 목록.
   *
   * 🔴 **id·라벨·활성여부를 여기에 손으로 적지 않는다.** 정본은 결제창 표(js/core/checkout-entry.js 의
   * DIRECT_PAY_METHODS) 하나이고, 콘텐츠 단건결제가 이미 그 표를 그린다. 여기서 복제하면 PG 가 새 수단을
   * 승인했을 때 결제창만 늘고 이용권 상점은 조용히 낡는다(2026-09-02 이 화면이 카드 하나로 굳어 있던 이유).
   *
   * 결제창 2단계와 달리 buildDirectPayMethodStepHtml 을 쓰지 않는다 — 그 마크업은 cd-direct-payment-* CSS
   * (PAYMENT_CHOICE_CSS_RULES)를 전제하는데 /points 는 Tailwind 화면이라 그 배열의 4번째 주입자를
   * 만들게 된다. 표는 그대로 읽고 마크업만 이 화면 어휘로 그린다.
   *
   * lang 이 바뀌면 다시 계산한다 — checkoutEntry.text 는 cdTranslate(LocaleRuntimeBridge)를 통해 읽으므로
   * 사전 로드 전에는 한국어 폴백이 나온다.
   */
  const [payMethodConfigVersion, setPayMethodConfigVersion] = useState(0);
  const passPayMethods = useMemo(() => {
    const decorate = (id: string) => ({
      id,
      label: checkoutEntry.directPayMethodLabel(id),
      glyph: checkoutEntry.directPayMethodMeta(id)?.glyph || "",
      enabled: checkoutEntry.isDirectPayMethodEnabled(id),
    });
    const isGift = (id: string) => Boolean(checkoutEntry.directPayMethodMeta(id)?.isGiftCertificate);
    return {
      // 🔴 상품권은 타일 3칸이 아니라 묶음 1칸 + 칩 3개다(결제창 2단계와 같은 구성). PortOne V2 가
      // giftCertificateType 을 창 열기 전에 요구해 선택지 자체는 3개로 남지만 칸을 3개 먹을 이유는 없다.
      tiles: checkoutEntry.DIRECT_PAY_METHOD_ORDER.filter((id) => !isGift(id)).map(decorate),
      gifts: checkoutEntry.DIRECT_PAY_METHOD_ORDER.filter(isGift).map(decorate),
      giftGroupLabel: checkoutEntry.directPayGiftGroupLabel(),
      comingSoon: checkoutEntry.directPayMethodComingSoonText(),
      prompt: checkoutEntry.text("payment.directModal.method.prompt", "어떤 방법으로 결제할까요?"),
    };
    // checkoutEntry.text 는 런타임 사전(globalThis.cdTranslate)을 읽으므로 ESLint 가 이 memo 의
    // 언어 의존을 볼 수 없다 — lang 을 빼면 로케일을 바꿔도 라벨이 옛 언어로 굳는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, payMethodConfigVersion]);

  /* ── 상태 ──────────────────────────────────────────────────────── */
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  useEffect(() => {
    if (!authUser?.id || checkoutEntry.shouldUseAppStoreEntry()) return;
    let active = true;
    void fetchPortOnePaymentConfigCached(apiBase).then((config) => {
      if (!active) return;
      checkoutEntry.setDirectPayMethodAvailability(config as unknown as Record<string, unknown>);
      setPayMethodConfigVersion((version) => version + 1);
    }).catch(() => { /* PayPal remains unavailable until config is confirmed. */ });
    return () => { active = false; };
  }, [apiBase, authUser?.id]);

  const [isBooting, setIsBooting] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingVariant, setProcessingVariant] = useState<PaymentLoadingVariant>("subscription");
  const [processingText, setProcessingText] = useState(
    copy.subscriptionAria,
  );
  const {
    startProcessing: showProcessingOverlay,
    stopProcessing: hideProcessingOverlay,
    setProcessingAction,
  } = usePaymentProcessing();
  const [showStarBurst, setShowStarBurst] = useState(false);
  const [paymentHistory, setPaymentHistory] = useState<PaymentHistoryItem[]>([]);
  const [paymentHistoryDeferred, setPaymentHistoryDeferred] = useState(false);
  const [monthlyStoneBalance, setMonthlyStoneBalance] = useState(0);
  // 서버가 잔량을 확인해주지 못한 상태. 이때는 "부족"이 아니라 "미확정"이므로 결제 수단을 잠그지 않는다.
  const [monthlyStoneUnverified, setMonthlyStoneUnverified] = useState(false);
  const [monthlyStoneExpiresAt, setMonthlyStoneExpiresAt] = useState<string | null>(null);
  const [monthlyCreditLedgers, setMonthlyCreditLedgers] = useState<MonthlyCreditLedgerItem[]>([]);
  const [pointStateStatus, setPointStateStatus] = useState<PointStateStatus>("idle");
  const [pointStateError, setPointStateError] = useState<string | null>(null);
  const [cancelingPaymentId, setCancelingPaymentId] = useState<string | null>(null);
  const [landingPlanPreset, setLandingPlanPreset] = useState<"standard" | "premium" | "vvip" | "family" | null>(null);
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [pendingSubscriptionPaymentPlan, setPendingSubscriptionPaymentPlan] = useState<SubscriptionPlan | null>(null);
  const [isSubscriptionRefundAgreed, setIsSubscriptionRefundAgreed] = useState(false);
  const [subscription, setSubscription] = useState<SubscriptionStatus>({
    tier:         "free",
    isActive:     false,
    expiresAt:    null,
    profileLimit: 0,
    cancelAtPeriodEnd: false,
    cancelRequestedAt: null,
    freeLimit: 0,
  });
  // OwnedServicePacks 가 이미 읽은 영냥이 보유 목록을 상단 '내 이용권' 요약에 그대로 쓴다.
  const [ownedPacks, setOwnedPacks] = useState<PackWalletView>("loading");
  // 옛 판매 링크(#fish-packs, ?pack=)는 보유분이 있으면 보유 영역으로, 없으면 꿀단지로 데려간다.
  const legacyEntryHandled = useRef(false);
  useEffect(() => {
    if (legacyEntryHandled.current || !authState.authReady || ownedPacks === "loading") return;
    if (!isLegacyPackShopEntry(window.location.search, window.location.hash)) return;
    legacyEntryHandled.current = true;
    (document.getElementById("fish-packs") || document.getElementById("moonlight-plans"))?.scrollIntoView({ block: "start" });
  }, [authState.authReady, ownedPacks]);

  // 낙관 이용권을 덮어쓰기 직전의 상태를 보관해 두고, 결제가 취소·실패하면 그대로 되돌린다.
  // 예전에는 취소 시 localStorage 만 지워서 화면은 계속 "이용권 적용됨"으로 남았다.
  const subscriptionRef = useRef(subscription);
  useEffect(() => { subscriptionRef.current = subscription; }, [subscription]);
  const optimisticPassBackupRef = useRef<SubscriptionStatus | null>(null);

  /** Toast 알림 목록 */
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  useEffect(() => {
    const refreshLocale = () => setLang(getCurrentLoadingLocale());
    refreshLocale();
    window.addEventListener("cd:locale-ready", refreshLocale as EventListener);
    window.addEventListener("storage", refreshLocale);
    return () => {
      window.removeEventListener("cd:locale-ready", refreshLocale as EventListener);
      window.removeEventListener("storage", refreshLocale);
    };
  }, []);

  /* ── 이용권 결제 준비 ────────────────────────────────────────────────
     결제 준비 요청은 사용자가 실제 원화 결제 버튼을 누른 뒤에만 실행한다.
     동일 Idempotency-Key는 서버의 멱등 분기와 함께 사용해 연속 클릭 중복을 막는다. */
  const subscriptionPrepareRef = useRef<SubscriptionPrepareEntry | null>(null);

  const [giftDraft, setGiftDraft] = useState<null | { senderName: string; recipientName: string; giftMessage: string }>(null);
  const openSelfPurchase = (plan: SubscriptionPlan) => { setGiftDraft(null); subscriptionPrepareRef.current = null; setPendingSubscriptionPaymentPlan(plan); };
  const openGiftPurchase = (plan: SubscriptionPlan) => {
    if (!authUser) { router.replace("/login?next=%2Fpoints"); return; }
    if (checkoutEntry.shouldUseAppStoreEntry()) { pushToast("info", "선물 구매는 웹 이용권 상점에서 이용할 수 있습니다."); return; }
    setGiftDraft({ senderName: "", recipientName: "", giftMessage: "" });
    subscriptionPrepareRef.current = null;
    setPendingSubscriptionPaymentPlan(plan);
  };

  const requestSubscriptionPrepare = useCallback(async (
    plan: SubscriptionPlan,
    idempotencyKey: string,
    method: string,
    refundAgreed: boolean,
  ): Promise<SubscriptionPrepareAttempt> => {
    const flowerAdminToken = getFlowerAdminTokenClient();
    const response = await authFetch(`${apiBase}/api/payments/subscription/prepare`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
        ...(flowerAdminToken ? { "x-admin-token": flowerAdminToken } : {}),
      },
      credentials: "include",
      body: JSON.stringify({
        tier: plan.tier,
        planId: plan.planId,
        passPolicyVersion: CURRENT_PASS_POLICY_VERSION,
        durationMonths: plan.durationMonths,
        durationDays: 30,
        amount: plan.wonPrice,
        currency: "KRW",
        productType: plan.productType,
        paymentMethod: method,
        purchaseType: giftDraft ? "GIFT" : "SELF",
        // 결제 전 환불·청약철회 고지 동의. 서버가 주문에 기록한다(제22조 입증책임) —
        // phoneConsent 와 같은 계약이고, 서버는 이 값이 없어도 거절하지 않는다.
        refundConsent: refundAgreed === true,
        gift: giftDraft || undefined,
        paidResume: giftDraft ? undefined : checkoutEntry.peekCheckoutReturn()?.paidResume || undefined,
      }),
    }, {
      retryOn401: true,
      apiBase,
    });
    const data = await safeParseJson<PrepareSubscriptionOrderResponse>(response);
    return { status: response.status, data: { ...data, ok: response.ok && Boolean(data.order) } };
  }, [apiBase, giftDraft]);

  // 🔴 method 는 인자로 받는다. 예전에는 카드 고정 state 를 읽었지만, 이제 사용자가 결제 확인 모달에서
  // 수단을 고르고 같은 클릭에서 바로 여기까지 오므로 state 로 넘기면 그 tick 에서 옛 값을 읽는다.
  const startSubscriptionPrepare = useCallback((plan: SubscriptionPlan, method: string, refundAgreed: boolean): SubscriptionPrepareEntry => {
    const existing = subscriptionPrepareRef.current;
    if (existing && existing.planId === plan.planId && existing.method === method) return existing;

    const idempotencyKey = `membership-prepare-${plan.planId}-${method}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const entry: SubscriptionPrepareEntry = {
      planId: plan.planId,
      method,
      idempotencyKey,
      settled: false,
      promise: null as unknown as Promise<SubscriptionPrepareAttempt>,
    };
    entry.promise = requestSubscriptionPrepare(plan, idempotencyKey, method, refundAgreed)
      .catch((error: unknown) => ({
        status: 0,
        data: { message: getErrorMessage(error, "이용권 결제 준비에 실패했습니다.") },
      } as SubscriptionPrepareAttempt))
      .then((result) => {
        entry.settled = true;
        return result;
      });
    subscriptionPrepareRef.current = entry;
    return entry;
  }, [requestSubscriptionPrepare]);

  useEffect(() => {
    setIsSubscriptionRefundAgreed(false);
    // 🔴 선택 슬롯(window.__cdSelectedDirectPayMethod)은 콘텐츠 결제창과 **같은 자리**다. 비우지 않으면
    // 직전에 콘텐츠를 상품권으로 산 사용자가 이용권 모달을 열자마자 상품권이 고른 상태로 상속된다.
    checkoutEntry.clearSelectedDirectPayMethod();
    // 결제 모달을 여는 것만으로는 결제 준비 API를 호출하지 않는다 —
    // config/prepare/payment-phone은 실제 원화 결제 버튼을 누른 뒤에만 준비한다.
    if (!pendingSubscriptionPaymentPlan) {
      subscriptionPrepareRef.current = null;
      return;
    }
    // 예외는 PortOne SDK 스크립트 하나다. 우리 API 호출도 주문 생성도 아닌 CDN 다운로드일 뿐이고,
    // 이걸 버튼 클릭 뒤로 미루면 콜드 다운로드 시간이 그대로 결제창 오픈 지연이 된다.
    void ensurePortoneSdk().catch(() => {});
  }, [pendingSubscriptionPaymentPlan?.id]);

  // 결제창 오픈 임계경로에서 DNS+TLS 를 걷어낸다. 정적 셸(index.html)에는 이미 있고 /points 에만 없었다.
  useEffect(() => {
    if (typeof document === "undefined") return;
    for (const rel of ["preconnect", "dns-prefetch"]) {
      if (document.head.querySelector(`link[rel="${rel}"][href="https://cdn.portone.io"]`)) continue;
      const link = document.createElement("link");
      link.rel = rel;
      link.href = "https://cdn.portone.io";
      if (rel === "preconnect") link.crossOrigin = "anonymous";
      document.head.appendChild(link);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const query = new URLSearchParams(window.location.search);
    const raw = String(query.get("plan") || "").toLowerCase();
    if (raw === "standard" || raw === "premium" || raw === "vvip" || raw === "family") {
      setLandingPlanPreset(raw);
    }
    // ?plan= 은 강조만 한다. 결제 확인 모달 자동 오픈(cdco=1)은 2026-09-03 제거 — 결제창에서 넘어온
    // 사용자도 상점 화면에서 다른 플랜·기간을 먼저 볼 수 있어야 한다(사용자 결정).
  }, []);

  /* ── Toast 헬퍼 ───────────────────────────────────────────────── */

  /** 새 Toast를 추가하고 5초 후 자동 제거합니다. */
  const pushToast = useCallback((type: ToastItem["type"], text: string) => {
    const id = ++toastCounter.current;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5000);
  }, []);

  /** 특정 Toast를 수동으로 닫습니다. */
  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /**
   * 🔴 결제창의 '이용권으로 구매'로 넘어온 사용자를 원래 보던 화면으로 돌려보낸다.
   * 예전에는 상점으로 이동하는 순간 원래 요청이 버려져(status:'cancelled') 사용자가 스스로
   * 되돌아가야 했다. 이제 주문에 저장한 입력과 requestId로 원래 화면에서 서버 이용권 검사를
   * 거쳐 상담을 재개한다. PG 승인만으로 상담 완료나 이용권 소비를 판정하지 않는다.
   */
  const scheduleCheckoutReturn = useCallback(async (orderId?: string) => {
    if (typeof window === "undefined") return false;
    let target = checkoutEntry.consumeCheckoutReturn();
    // PG가 새 브라우저로 돌아왔으면 로컬 복귀 티켓이 없다. 승인된 주문의
    // 암호화 context를 소유자 인증으로 되읽는다. URL에는 주문 ID만 추가한다.
    if ((!target?.paidResume || !target?.url) && orderId) {
      try {
        const restored = await authFetch(`${apiBase}/api/payments/orders/${encodeURIComponent(orderId)}/resume`, { credentials: "include" }, { retryOn401: true, apiBase });
        const payload = await safeParseJson<{ context?: { originPath: string; resume: { kind: string; action: string; args: Record<string, string | number | boolean | null> }; gate: Record<string, string | number>; version: number } }>(restored);
        if (restored.ok && payload.context) target = { url: payload.context.originPath, label: "", featureKey: String(payload.context.gate.featureKey || ""), paidResume: payload.context };
      } catch { /* context 확인 실패 시 기존 복귀 정보만 사용한다. */ }
    }
    if (!target?.url) return false;
    const destination = new URL(target.url, window.location.origin);
    if (destination.origin !== window.location.origin) return false;
    if (target.paidResume && orderId) {
      destination.searchParams.set("paid_pass_resume", "1");
      destination.searchParams.set("paymentId", orderId);
    }
    pushToast("success", "꿀단지 이용권이 적용되었습니다. 원래 보시던 화면으로 돌아갈게요.");
    // 🔴 예전에는 스냅샷을 지우고 떠났다. 그러면 목적지의 재예열이 idle(1200~2200ms)이라, 도착 직후
    // 첫 클릭이 snapshotVerdictOnly 진입 판정에서 indeterminate 로 떨어져 **방금 이용권을 산 사용자에게
    // 결제창이 다시 뜨는** 레이스가 났다(이중구매 노출). 인증이 가장 뜨거운 지금 서버 정본을 직접 받아
    // 신선한 스냅샷을 심어 두고 떠난다 — 실패·지연(상한 2.5s)일 때만 종전대로 삭제 폴백(오염된 옛
    // 'none' 잔존 방지). 토스트 최소 체류 1.2s 는 유지된다.
    const departAt = Date.now() + 1200;
    const warmFreshSnapshot = async (): Promise<boolean> => {
      const response = await authFetch(`${apiBase}/api/subscription/status`, {
        method: "GET",
        credentials: "include",
        headers: { "x-code-destiny-cache-refresh": "1" },
      }, { retryOn401: true, apiBase, clientSource: "app:points-checkout-return" });
      const payload = await safeParseJson<Record<string, unknown>>(response);
      if (!response.ok || (payload as { degraded?: boolean }).degraded === true) return false;
      const normalized = normalizeSubscriptionStatusFromPayload(payload);
      if (!normalized) return false;
      saveSubscriptionSnapshotForUser(undefined, normalized, "checkout-return");
      return true;
    };
    void (async () => {
      let warmed = false;
      try {
        warmed = await Promise.race([
          warmFreshSnapshot(),
          new Promise<boolean>((resolve) => { window.setTimeout(() => resolve(false), 2500); }),
        ]);
      } catch { warmed = false; }
      if (!warmed) {
        try { clearSubscriptionSnapshotForUser(); } catch { /* 스냅샷 정리 실패는 복귀를 막지 않는다 */ }
      }
      window.setTimeout(() => { window.location.assign(destination.toString()); }, Math.max(0, departAt - Date.now()));
    })();
    return true;
  }, [apiBase, pushToast]);

  const acquirePaymentActionLock = useCallback((key: string) => {
    const now = Date.now();
    const active = paymentActionLockRef.current;
    if (active && now - active.startedAt < PAYMENT_ACTION_LOCK_TTL_MS) return false;
    paymentActionLockRef.current = { key, startedAt: now };
    return true;
  }, []);

  const releasePaymentActionLock = useCallback((key: string) => {
    if (paymentActionLockRef.current?.key === key) {
      paymentActionLockRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (isProcessing) {
      showProcessingOverlay(processingText, processingVariant);
      return;
    }
    hideProcessingOverlay();
  }, [hideProcessingOverlay, isProcessing, processingText, processingVariant, showProcessingOverlay]);

  const setProcessingStage = useCallback((text: string, variant: PaymentLoadingVariant) => {
    setProcessingVariant(variant);
    setProcessingText(text);
  }, []);

  // 🔴 동기 함수여야 한다. 예전에는 여기서 rAF 를 await 해 PG 창을 여는 직전에 한 프레임을 더
  // 먹었다 — 쓸모없는 지연이고, 사용자 제스처와 requestPayment 사이가 벌어져 모바일에서
  // 결제창이 차단될 위험까지 만든다. 오버레이 정리만 하고 곧바로 PG 를 연다.
  const closeProcessingOverlayBeforeExternalCheckout = useCallback(() => {
    setIsProcessing(false);
    hideProcessingOverlay();
  }, [hideProcessingOverlay]);

  const buildPassAppliedMessage = useCallback((tier?: unknown) => {
    const label = getSubscriptionTierLabel(tier || subscription.tier);
    const passLabel = label === "이용권" ? "이용권" : `${label} 이용권`;
    return `${passLabel} 혜택이 적용되었습니다.\n결과를 불러오는 중이에요`;
  }, [subscription.tier]);

  const showPassAppliedStage = useCallback(async (message?: string, tier?: unknown) => {
    setProcessingStage(message || buildPassAppliedMessage(tier), "pass-applied");
    await new Promise((resolve) => window.setTimeout(resolve, 980));
  }, [buildPassAppliedMessage, setProcessingStage]);

  useEffect(() => {
    return () => {
      hideProcessingOverlay();
    };
  }, [hideProcessingOverlay]);

  /** 이용권 성공 후 legacy destiny-profile.js가 읽는 localStorage 캐시를 갱신합니다. */
  const persistSubscriptionCache = useCallback((sub: SubscriptionStatus) => {
    try {
      const user = readSanitizedAuthUser();
      const scope = resolveAuthScopeFromUser(user) || "guest";
      const nextUser = {
        ...(user || {}),
        profileSubscription: {
          tier: sub.tier || "free",
          isActive: !!sub.isActive,
          profileLimit: sub.profileLimit ?? 0,
          freeLimit: sub.isActive ? (sub.freeLimit ?? getSubscriptionPolicyFreeLimit(sub.tier, sub.passPolicyVersion)) : 0,
          startedAt: sub.startedAt || null,
          durationMonths: sub.durationMonths,
          expiresAt: sub.expiresAt || null,
        },
      };
      const payload = JSON.stringify({
        tier: sub.tier || "free",
        isActive: !!sub.isActive,
        profileLimit: sub.profileLimit ?? 0,
        freeLimit: sub.isActive ? (sub.freeLimit ?? getSubscriptionPolicyFreeLimit(sub.tier, sub.passPolicyVersion)) : 0,
        startedAt: sub.startedAt || null,
        durationMonths: sub.durationMonths,
        expiresAt: sub.expiresAt || null,
      });
      persistSanitizedAuthUser(nextUser);
      const scopedKey = `fortune_profile_subscription::${scope}`;
      localStorage.setItem(scopedKey, payload);
      localStorage.setItem("fortune_profile_subscription", payload);
      localStorage.setItem("fortune_profile_subscription_owner", scope);
      saveSubscriptionSnapshotForUser(scope === "guest" ? undefined : scope, sub, "points-page");

      const eventPayload = { source: "points-page", event: "subscription", at: Date.now() };
      window.dispatchEvent(new CustomEvent("cd:auth-changed", { detail: eventPayload }));
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel("code-destiny-auth-sync");
        channel.postMessage(eventPayload);
        channel.close();
      }
    } catch { /* noop */ }
  }, []);

  /**
   * 결제가 취소·실패했을 때의 정리. localStorage 를 비우는 것만으로는 부족하다 —
   * 낙관 이용권으로 이미 뒤집어 놓은 화면 상태까지 원래대로 되돌려야 한다.
   * 되돌리지 않으면 이용권이 적용된 것처럼 보이고, 티어 랭크 비교 때문에 재구매까지 막힌다.
   */
  const discardPendingSubscriptionPass = useCallback((expectedMerchantUid?: string) => {
    clearPendingSubscriptionOrder(expectedMerchantUid);
    const backup = optimisticPassBackupRef.current;
    if (!backup) return;
    optimisticPassBackupRef.current = null;
    setSubscription(backup);
  }, []);

  /* ── 서버에서 주문/이용권 상태 조회 ─────────────────────────────── */
  const fetchMyPointState = useCallback(
    async ({ force = false, signal }: { force?: boolean; signal?: AbortSignal } = {}) => {
      if (fetchMyPointStateInFlightRef.current) {
        return fetchMyPointStateInFlightRef.current;
      }
      const requestPromise = (async () => {
        if (!authStoreUserId) return;
        // 일시적 DB 장애(503)는 상점 요약을 하드 실패시키지 말고 공용 완충으로 흡수한다.
        // 완충이 없던 탓에 DB 블립 한 번이 "결제 및 이용권 정보를 불러오지 못했습니다"로 굳었다.
        const attempt = await runAccessCheckWithTransientRetry(async () => {
          const snapshotResult = await fetchMoonlightStoreSnapshot({
            userId: authStoreUserId,
            apiBase,
            force,
            signal,
          });
          // Content-Type 검증 후 JSON 파싱 — HTML 에러 페이지 방어
          return {
            status: snapshotResult.status,
            data: { ...snapshotResult.payload, ok: snapshotResult.ok },
          };
        }, { maxAttempts: 1, baseDelayMs: 700 });

        const response = { status: attempt.status, ok: attempt.data.ok === true, statusText: "" };
        if (response.status === 401 || response.status === 403) {
          clearClientAuthState();
          router.replace("/login?next=%2Fpoints");
          return;
        }

        const payload = attempt.data as MeResponse;
        const payloadCode = String((payload as { code?: string; error?: string })?.code || (payload as { code?: string; error?: string })?.error || "").toUpperCase();
        if (!response.ok) {
          console.warn("[points-page] API error", {
            endpoint: "/api/payments/me",
            status: response.status,
            code: payloadCode || undefined,
            message: payload.message || response.statusText || "Unknown API error",
          });
        }

        if (!response.ok) {
          if (payloadCode === "AUTH_REFRESH_TEMPORARY_FAILURE") {
            throw new Error(mapAuthRefreshTemporaryFailureMessage());
          }
          throw new Error(payload.message || "결제 및 이용권 정보를 불러오지 못했습니다.");
        }

        const normalized = normalizeMePayload(payload);
        const nextUser = normalized.user;
        if (normalized.subscription) {
          saveSubscriptionSnapshotForUser(undefined, normalized.subscription, "payments-me");
          setSubscription((prev) => {
            const nextSubscription = mergeSubscriptionState(prev, normalized.subscription as SubscriptionStatus);
            if (nextSubscription.isActive) persistSubscriptionCache(nextSubscription);
            return nextSubscription;
          });
        }

        const normalizedPayments = Array.isArray(normalized.payments)
          ? normalized.payments
              .filter((entry) => entry && typeof entry === "object")
              .slice(0, 10)
          : [];
      // 결제 건과 이용권 이용 건을 각각 10건씩 자른 뒤 병합한다. 하나의 상한을 공유하면
      // 이용권 이용이 잦은 계정에서 실제 결제 내역이 목록 밖으로 밀려난다.
        const passAccessItems = buildPassAccessHistoryItems(
          Array.isArray(normalized.transactions)
            ? normalized.transactions.filter((entry) => entry && typeof entry === "object")
            : [],
        ).slice(0, 10);
        setPaymentHistory(
          [...normalizedPayments, ...passAccessItems].sort(
            (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
          ),
        );
        setPaymentHistoryDeferred(normalized.historyDeferred);
      // null = 서버가 잔량을 확인하지 못한 경우(침묵-0). 0 으로 덮어써 결제 수단을 잠그지 않는다.
        if (normalized.monthlyStoneBalance !== null) setMonthlyStoneBalance(normalized.monthlyStoneBalance);
        if (normalized.monthlyStoneBalance !== null) {
          const cachedUser = readSanitizedAuthUser();
          if (cachedUser) {
            persistSanitizedAuthUser({
              ...cachedUser,
              monthlyStoneBalance: normalized.monthlyStoneBalance,
              monthlyCredits: normalized.monthlyStoneBalance,
              profileSubscription: {
                ...(cachedUser.profileSubscription || {}),
                monthlyStoneBalance: normalized.monthlyStoneBalance,
                membershipCreditBalance: normalized.monthlyStoneBalance,
              },
            });
          }
        }
        setMonthlyStoneUnverified(normalized.monthlyStoneBalance === null);
        setMonthlyStoneExpiresAt(normalized.monthlyStoneExpiresAt);
        setMonthlyCreditLedgers(
          Array.isArray(normalized.monthlyCreditLedgers)
            ? normalized.monthlyCreditLedgers.filter((entry) => entry && typeof entry === "object").slice(0, 8)
            : [],
        );
        if (nextUser) {
          setAuthUser((prev) => ({
            ...(prev || {}),
            id: nextUser.id,
            name: nextUser.name,
            email: nextUser.email,
          }));
        }
      })();
      fetchMyPointStateInFlightRef.current = requestPromise;
      try {
        await requestPromise;
      } finally {
        if (fetchMyPointStateInFlightRef.current === requestPromise) {
          fetchMyPointStateInFlightRef.current = null;
        }
      }
    },
    [apiBase, authStoreUserId, persistSubscriptionCache, router],
  );

  const syncSubscriptionAppliedStage = useCallback(async (tier?: unknown) => {
    const label = getSubscriptionTierLabel(tier || subscription.tier);
    const passLabel = label === "이용권" ? "이용권" : `${label} 이용권`;
    // 🔴 서버 confirm 이 끝난 뒤라 이용권 적용은 이미 확정이다. 남은 일은 잔량 표시 갱신뿐이므로
    //    완료 안내를 그 왕복 뒤로 미루지 않는다 — 승인이 끝난 뒤 다시 기다리게 만들던 중간
    //    "반영 중" 대기 프레임을 여기서 없앴다(순수 인위적 지연이었다).
    // 🔴 이 단계가 알리는 것은 이용권 적용 하나다. 이벤트 지급 재화의 잔량 문구를 여기 섞지 않는다
    //    — 정적 테스트가 이 블록에 그 재화 이름이 다시 들어오는 것을 막는다.
    clearMoonlightStoreSnapshot(authStoreUserId, apiBase);
    void fetchMyPointState({ force: true }).catch(() => {});
    await showPassAppliedStage(`${passLabel}이 적용되었습니다.\n이제 이용할 수 있어요.`, tier);
  }, [apiBase, authStoreUserId, fetchMyPointState, showPassAppliedStage, subscription.tier]);

  /* ── 초기 인증 토큰 확인 ───────────────────────────────────────── */
  useEffect(() => {
    const parsedUser = readSanitizedAuthUser() as AuthUser | null;

    if (parsedUser) {
      setAuthUser(parsedUser);
      const verifiedSnapshot = isAuthUserCacheVerified(parsedUser);
      const cachedSubscription = normalizeSubscriptionStatusFromPayload(parsedUser.profileSubscription);
      if (cachedSubscription?.isActive) {
        setSubscription((prev) => mergeSubscriptionState(prev, cachedSubscription));
      }
      const cachedMonthlyBalance = resolveMonthlyStoneBalance(parsedUser, parsedUser.profileSubscription);
      if (cachedMonthlyBalance !== null) {
        setMonthlyStoneBalance(cachedMonthlyBalance);
        // This is display-only until the single shop summary request confirms it.
        setMonthlyStoneUnverified(true);
      }
      hasVerifiedShopSnapshotRef.current = verifiedSnapshot
        && (cachedSubscription?.isActive === true || cachedMonthlyBalance !== null);
    }

    setIsBooting(false);
  }, [router]);

  // 이 화면에는 로그인 여부를 확정해 주는 위젯이 없다(헤더는 상점에서 숨는다). 확정되지 않으면 비로그인 방문자가
  // 로그인 카드 대신 끝나지 않는 "확인 중"을 보므로, 보관함(/records/)과 같은 방식으로 한 번 확인한다.
  useEffect(() => { if (!getAuthState().authReady) void refreshAuth({ silent: true }).catch(() => {}); }, []);

  useEffect(() => {
    if (!authState.authReady) return;
    setAuthUser(authState.user as AuthUser | null);
  }, [authState.authReady, authState.user]);

  /* ── 부팅 후 결제/주문 정보 로드 ─────────────────────────────── */
  useEffect(() => {
    if (isBooting || !authState.authReady || !authState.isAuthenticated || !authStoreUserId) return;

    setPointStateStatus("loading");
    setPointStateError(null);
    fetchMyPointState().then(() => {
      setPointStateStatus("ready");
    }).catch((error) => {
      if (hasVerifiedShopSnapshotRef.current) {
        setMonthlyStoneUnverified(true);
        setPaymentHistoryDeferred(true);
        setPointStateStatus("ready");
        setPointStateError(null);
        console.warn("[points-page] shop summary unavailable; keeping verified snapshot", error);
        return;
      }
      // 조회 실패는 잔액 부족이 아니라 미확정 상태다. 월정석 결제 선택은 열어 두고
      // 최종 잔액·차감 가능 여부는 서버 confirm이 판정한다.
      setMonthlyStoneUnverified(true);
      setPointStateStatus("error");
      setPointStateError(getErrorMessage(error, "이용권 상점 정보를 잠시 불러오지 못했습니다."));
      console.warn("[points-page] shop summary unavailable", error);
    });
  }, [authState.authReady, authState.isAuthenticated, authStoreUserId, fetchMyPointState, isBooting]);

  /* ── 월정석 잔량 실시간 반영: 차감/지급 표준 브로드캐스트 구독 ─────────── */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const applyFromDetail = (detail: unknown) => {
      const next = resolveMonthlyStoneBalance(detail);
      if (next === null) return; // 잔량이 없는 이벤트 — 기존 값 유지
      setMonthlyStoneBalance(next);
      setMonthlyStoneUnverified(false); // 실제 잔량이 도착했으므로 미확정 해제
    };
    const onBillingBalanceUpdated = (event: Event) => {
      applyFromDetail((event as CustomEvent<Record<string, unknown>>)?.detail || {});
    };
    const onAuthChanged = (event: Event) => {
      const detail = (event as CustomEvent<Record<string, unknown>>)?.detail;
      if (String((detail as { event?: unknown } | undefined)?.event || "").toLowerCase() !== "monthlystonebalance") return;
      applyFromDetail(detail);
    };
    window.addEventListener("cd:billing-balance-updated", onBillingBalanceUpdated as EventListener);
    window.addEventListener("cd:auth-changed", onAuthChanged as EventListener);
    return () => {
      window.removeEventListener("cd:billing-balance-updated", onBillingBalanceUpdated as EventListener);
      window.removeEventListener("cd:auth-changed", onAuthChanged as EventListener);
    };
  }, []);

  /* ── 이용권 상태 로드 ─────────────────────────────────────────────── */
  useEffect(() => {
    if (isBooting) return;
    // 🔴 낙관 이용권 표시는 **PG 리다이렉트 복귀**에서만 쓴다. 페이지가 통째로 떠났다 돌아온 뒤
    // confirm 이 끝나기 전까지의 공백을 메우는 장치이기 때문이다. 같은 페이지에서 결제창을 연
    // 데스크탑 흐름은 confirm 응답으로 실제 상태를 받으므로 낙관 적용이 애초에 필요 없고,
    // 예전에는 그 흐름에서도 발동해 "취소했는데 이용권이 적용된 것처럼 보이는" 버그가 됐다.
    const pendingPass = isPortOneSubscriptionRedirectReturn() ? readPendingSubscriptionPass() : null;
    if (pendingPass && pendingPass.tier !== "free") {
      optimisticPassBackupRef.current = subscriptionRef.current;
      setSubscription((prev) => prev.isActive ? prev : ({
        ...prev,
        tier: pendingPass.tier,
        isActive: true,
        profileLimit: pendingPass.profileLimit,
        lowBalanceWarning: false,
      }));
      return;
    }
    const isAdminSession = authUser?.role === "admin" && isFlowerAdminSessionClient();
    // /api/payments/me already returns the canonical subscription snapshot and
    // monthly credit state. Normal users must not issue a second status request
    // during the same shop entry; keep the legacy status fallback for admin tools.
    if (!isAdminSession) return;
    const flowerAdminToken = isAdminSession ? getFlowerAdminTokenClient() : "";
    const adminHeaders: Record<string, string> = flowerAdminToken ? {
      "x-admin-token": flowerAdminToken,
    } : {};
    if (fetchSubscriptionStatusInFlightRef.current) return;
    const requestPromise = authFetch(`${apiBase}/api/subscription/status`, {
      method: "GET",
      credentials: "include",
      headers: adminHeaders,
      cache: "no-store",
    }, {
      retryOn401: true,
      apiBase,
      clientSource: "app:points",
    })
      .then(async (r) => {
        const data = await safeParseJson<Record<string, unknown>>(r);
        if (!r.ok && r.status !== 401 && r.status !== 403) {
          console.warn("[points-page] API error", {
            endpoint: "/api/subscription/status",
            status: r.status,
            code: String(data?.code || data?.error || "") || undefined,
            message: String(data?.message || r.statusText || "Unknown API error"),
          });
        }
        return r.ok ? data : null;
      })
      .then((d) => {
        if (!d) return;
        // DB 일시오류 시 서버는 degraded 스냅샷(tier:"free")을 준다. normalizeSubscriptionStatusFromPayload 는
        // 이걸 정상 무료 응답과 구분하지 못하므로 여기서 걸러야 한다. 그대로 두면 이용권 카드가 무료로
        // 뒤집히고, saveSubscriptionSnapshotForUser 가 공용 결제 적격성 캐시까지 오염시킨다.
        if ((d as { degraded?: boolean }).degraded === true) return;
        const normalizedSubscription = normalizeSubscriptionStatusFromPayload(d);
        if (!normalizedSubscription) {
          saveSubscriptionSnapshotForUser(undefined, { tier: "free", isActive: false, status: "inactive" }, "subscription-status");
          return;
        }
        saveSubscriptionSnapshotForUser(undefined, normalizedSubscription, "subscription-status");
        setSubscription((prev) => {
          const nextSubscription = mergeSubscriptionState(prev, normalizedSubscription);
          if (nextSubscription.isActive) persistSubscriptionCache(nextSubscription);
          return nextSubscription;
        });
        if (normalizedSubscription.isActive) {
          localStorage.removeItem("fortune_pending_subscription_pass");
        }
      })
      .catch(() => {});
    fetchSubscriptionStatusInFlightRef.current = requestPromise;
    void requestPromise.finally(() => {
      if (fetchSubscriptionStatusInFlightRef.current === requestPromise) {
        fetchSubscriptionStatusInFlightRef.current = null;
      }
    });
  }, [isBooting, apiBase, authUser, persistSubscriptionCache]);

  /* ── 서버 결제 검증 ────────────────────────────────────────────── */
  const confirmPaymentWithServer = useCallback(
    async (params: SinglePaymentConfirmPayload) => {
      const body: Record<string, unknown> = {
        impUid: params.impUid,
        merchantUid: params.merchantUid,
        paymentMethod: params.paymentMethod,
      };
      if (Number.isInteger(params.paymentAmount)) body.paymentAmount = params.paymentAmount;
      if (Number.isInteger(params.chargePoints)) body.chargePoints = params.chargePoints;
      if (params.paymentType) body.paymentType = params.paymentType;
      if (params.productId) body.productId = params.productId;
      if (params.featureKey) body.featureKey = params.featureKey;
      if (params.productName) body.productName = params.productName;

      const confirmKey = `${params.impUid}:${params.merchantUid || ""}`;
      const existing = confirmPaymentInFlightRef.current.get(confirmKey);
      if (existing) return existing;

      const requestPromise = (async () => {
        const response = await authFetch(`${apiBase}/api/payments/confirm`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(body),
        }, {
          retryOn401: true,
          apiBase,
        });

      // Content-Type 검증 후 JSON 파싱
      const payload = await safeParseJson<ConfirmResponse & { message?: string }>(response);

      if (!response.ok) {
        const error = new Error(payload.message || "서버 결제 검증에 실패했습니다.");
        (error as Error & { status?: number }).status = response.status;
        throw error;
      }

        // 기존 분석 동의·승인 상태·금액·거래번호 검증과 중복 방지 규칙을 재사용한다.
        trackConfirmedPurchase(payload);
        // 🔴 서버가 확정을 검증한 뒤에만 /api/me/access-state 의 60초 스냅샷을 강제 무효화한다.
        //    안 하면 방금 결제한 기능이 최대 60초간 잠긴 채로 보인다. 실패 갈래는 위에서 throw 로 빠졌다.
        //    결과를 기다리지 않는다 — 화면 잠금 해제는 로컬 스냅샷이 판정한다(결제 게이팅 1번).
        refreshUserAccessAfterPayment().catch(() => {});
        return payload;
      })();

      confirmPaymentInFlightRef.current.set(confirmKey, requestPromise);
      try {
        return await requestPromise;
      } finally {
        if (confirmPaymentInFlightRef.current.get(confirmKey) === requestPromise) {
          confirmPaymentInFlightRef.current.delete(confirmKey);
        }
      }
    },
    [apiBase],
  );

  const confirmSubscriptionWithServer = useCallback(
    async (body: SubscriptionConfirmPayload) => {
      const confirmKey = `${body.impUid || body.requestId || "monthly_credit"}:${body.merchantUid || body.planId || ""}`;
      const existing = confirmSubscriptionInFlightRef.current.get(confirmKey);
      if (existing) return existing;

      const requestPromise = (async () => {
        const response = await authFetch(`${apiBase}/api/payments/subscription/confirm`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(body),
        }, {
          retryOn401: true,
          apiBase,
        });

        const data = await safeParseJson<ConfirmSubscriptionResponse>(response);
        if (!response.ok) {
          // 상태코드만으로는 PG 반영 지연(PG_PAYMENT_NOT_PAID)과 명확한 실패를 가르지 못해 서버 code 를 함께 싣는다.
          throw Object.assign(new Error(data.message || "Subscription payment confirm failed."), {
            status: response.status,
            code: typeof data.code === "string" ? data.code : undefined,
            retryable: data.retryable === true,
          });
        }
        // HTTP 성공과 이용권 지급 완료는 다르다. 원 주문과 복귀 티켓은 지급 확인까지 보존한다.
        trackConfirmedPurchase(data);
        assertSubscriptionGrantReady(data);
        // 🔴 복귀 예약보다 **먼저** 서버 스냅샷을 무효화한다 — scheduleCheckoutReturn 은 복귀 티켓이
        //    없으면 곧바로 false 로 빠지므로(일반 /points 구매), 거기에 얹으면 그 경로가 통째로 빈다.
        refreshUserAccessAfterPayment().catch(() => {});
        // 결제 성공 지점은 카드·월정석·모바일 리다이렉트 복귀 세 곳인데 전부 이 헬퍼를 지난다.
        // 여기서 '예약'만 하므로(1.2초 뒤 이동) 호출부의 상태 갱신·토스트가 끝날 시간이 남는다.
        await scheduleCheckoutReturn(body.merchantUid);
        return data;
      })();

      confirmSubscriptionInFlightRef.current.set(confirmKey, requestPromise);
      try {
        return await requestPromise;
      } finally {
        if (confirmSubscriptionInFlightRef.current.get(confirmKey) === requestPromise) {
          confirmSubscriptionInFlightRef.current.delete(confirmKey);
        }
      }
    },
    [apiBase, scheduleCheckoutReturn],
  );

  const markSubscriptionPaymentUnknown = useCallback((error?: unknown) => {
    const grantPending = !!error && typeof error === "object" && "code" in error && error.code === "GRANT_PENDING";
    const backup = optimisticPassBackupRef.current;
    if (backup) {
      setSubscription(backup);
      optimisticPassBackupRef.current = null;
    }
    const pendingPayload = pendingSubscriptionConfirmRef.current?.payload;
    const merchantUid = pendingPayload?.merchantUid || "";
    const orderHint = merchantUid ? `\n주문번호 끝자리 ${merchantUid.slice(-4)}` : "";
    const lead = grantPending ? "결제는 확인되었으며 이용권 지급을 확인하고 있어요." : "결제 결과를 확인하는 데 시간이 걸리고 있어요.";
    // 🔴 예전에는 여기서 수동 버튼만 남겨, 사용자가 누르지 않으면 지급이 끝나도 화면이 '확인 중'에 멈췄다.
    //    주문마다 약 2분(3→5→10→20초 간격) 같은 확인 핸들러로 자동 재확인하고, 예산이 끝나면 버튼과 문의 안내를 둔다.
    let auto = subscriptionAutoRecheckRef.current;
    if (auto?.timer != null && typeof window !== "undefined") window.clearTimeout(auto.timer);
    if (!auto || auto.merchantUid !== merchantUid) {
      auto = { merchantUid, firstAt: Date.now(), attempt: 0, timer: null };
      subscriptionAutoRecheckRef.current = auto;
    }
    auto.timer = null;
    const delay = merchantUid && typeof window !== "undefined"
      ? nextSubscriptionAutoRecheckDelay(auto.attempt, Date.now() - auto.firstAt)
      : null;
    if (delay !== null) {
      const scheduled = auto;
      scheduled.attempt += 1;
      scheduled.timer = window.setTimeout(() => {
        scheduled.timer = null;
        if (subscriptionAutoRecheckRef.current !== scheduled) return;
        if (pendingSubscriptionConfirmRef.current?.payload.merchantUid !== scheduled.merchantUid) return;
        void subscriptionStatusCheckHandlerRef.current?.();
      }, delay);
      setProcessingStage(
        withSubscriptionMethod(
          pendingPayload?.paymentMethod,
          `${lead}\n잠시 뒤 자동으로 다시 확인할게요. 중복 결제를 시도하지 말아 주세요.${orderHint}`,
        ),
        "subscription",
      );
      setProcessingAction(null);
      return;
    }
    setProcessingStage(
      withSubscriptionMethod(
        pendingPayload?.paymentMethod,
        `${lead}\n중복 결제를 시도하지 말아 주세요.\n계속 반영되지 않으면 고객센터(/contact/)로 주문번호 끝자리와 함께 문의해 주세요.${orderHint}`,
      ),
      "subscription",
    );
    setProcessingAction({
      label: grantPending ? "이용권 지급 다시 확인" : "결제 상태 다시 확인",
      onClick: () => { void subscriptionStatusCheckHandlerRef.current?.(); },
    });
  }, [setProcessingAction, setProcessingStage]);

  const checkPendingSubscriptionPayment = useCallback(async (options?: { silentFailure?: boolean }) => {
    const pending = pendingSubscriptionConfirmRef.current;
    if (!pending || subscriptionStatusCheckInFlightRef.current) return;

    subscriptionStatusCheckInFlightRef.current = true;
    setProcessingAction(null);
    setIsProcessing(true);
    setProcessingStage(
      withSubscriptionMethod(pending.payload.paymentMethod, "결제 상태를 다시 확인하고 있어요.\n중복 결제를 시도하지 말아 주세요."),
      "subscription",
    );

    try {
      const data = await confirmSubscriptionWithServer(pending.payload);
      // 🔴 지급 대기 → 지급 완료도 다른 확정 경로(리다이렉트 복귀·결제창 확정)와 같이 상태·캐시를 쓴다.
      //    빠지면 셸·독립 정적이 읽는 구독 스냅샷과 레거시 캐시가 '미보유'로 남아 산 이용권이 안 보인다.
      if (data.subscription) {
        const newSub: SubscriptionStatus = {
          tier: data.subscription?.tier || "free",
          source: data.subscription?.source || "pass",
          isActive: !!data.subscription?.isActive,
          startedAt: data.subscription?.startedAt || null,
          expiresAt: data.subscription?.expiresAt || null,
          profileLimit: typeof data.subscription?.profileLimit === "number"
            ? data.subscription.profileLimit
            : getSubscriptionPolicyProfileLimit(data.subscription?.tier || pending.payload.tier),
          durationMonths: normalizeSubscriptionDurationMonths(data.subscription?.durationMonths ?? pending.payload.durationMonths) ?? pending.payload.durationMonths,
          lowBalanceWarning: false,
          cancelAtPeriodEnd: !!data.subscription?.cancelAtPeriodEnd,
          cancelRequestedAt: data.subscription?.cancelRequestedAt || null,
          freeLimit: getSubscriptionPolicyFreeLimit(
            data.subscription?.tier || pending.payload.tier,
            data.subscription?.passPolicyVersion || CURRENT_PASS_POLICY_VERSION,
          ),
        };
        setSubscription((prev) => mergeSubscriptionState(prev, newSub));
        persistSubscriptionCache(newSub);
      }
      pendingSubscriptionConfirmRef.current = null;
      subscriptionAutoRecheckRef.current = null;
      clearPendingSubscriptionOrder();
      optimisticPassBackupRef.current = null;
      await syncSubscriptionAppliedStage(data.subscription?.tier || pending.payload.tier);
      pushToast("success", data.message || "이용권 결제가 확인되어 이용권이 활성화되었습니다.");
      setShowStarBurst(true);
      setTimeout(() => setShowStarBurst(false), 1200);
      if (pending.fromRedirect && typeof window !== "undefined" && window.location.search) {
        window.history.replaceState({}, "", window.location.pathname);
      }
      setIsProcessing(false);
    } catch (error: unknown) {
      const uncertain = isUncertainSubscriptionConfirmError(error, pending.startedAt);
      if (uncertain && options?.silentFailure && isPgNotPaidConfirmError(error)) {
        // 부팅 재확인에서 PG 가 아직 '미결제'라고 답한 유예 구간 — 결제창을 닫고 나온 사용자일 수 있으니
        // 막는 오버레이를 띄우지 않고, 대기 기록은 남겨 다음 재진입에서 다시 확인한다.
        pendingSubscriptionConfirmRef.current = null;
        subscriptionAutoRecheckRef.current = null;
        setIsProcessing(false);
      } else if (uncertain) {
        markSubscriptionPaymentUnknown(error);
      } else {
        pendingSubscriptionConfirmRef.current = null;
        subscriptionAutoRecheckRef.current = null;
        discardPendingSubscriptionPass();
        setIsProcessing(false);
        // 부팅 재확인(결제창을 닫고 나온 사용자)에는 오류를 띄우지 않는다 — 사용자가 시작한 확인만 알린다.
        if (!options?.silentFailure) {
          pushToast("error", getErrorMessage(error, "결제 결과를 확인하지 못했습니다. 잠시 후 다시 확인해 주세요."));
        }
      }
    } finally {
      subscriptionStatusCheckInFlightRef.current = false;
    }
  }, [
    confirmSubscriptionWithServer,
    discardPendingSubscriptionPass,
    markSubscriptionPaymentUnknown,
    persistSubscriptionCache,
    pushToast,
    setProcessingAction,
    setProcessingStage,
    syncSubscriptionAppliedStage,
  ]);

  useEffect(() => {
    subscriptionStatusCheckHandlerRef.current = checkPendingSubscriptionPayment;
    return () => {
      subscriptionStatusCheckHandlerRef.current = null;
    };
  }, [checkPendingSubscriptionPayment]);

  const reportPaymentFailureToServer = useCallback(
    async (payload: PaymentFailureReportPayload) => {
      try {
        await authFetch(`${apiBase}/api/payments/report-failure`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(payload),
        }, {
          retryOn401: true,
          apiBase,
        });
      } catch {
        // 실패 보고는 보조 경로이므로 UI 흐름을 막지 않는다.
      }
    },
    [apiBase],
  );

  /* ── 결제 성공 후 처리 ─────────────────────────────────────────── */
  const handleConfirmSuccess = useCallback(
    async (result: ConfirmResponse, fromRedirect = false) => {
      setProcessingStage(
        "상품 이용 권한을 반영하고 있어요.\n최신 이용 상태를 확인하는 중이에요.",
        "unlock-saving",
      );
      clearMoonlightStoreSnapshot(authStoreUserId, apiBase);
      const [refreshResult] = await Promise.allSettled([fetchMyPointState({ force: true })]);
      const refreshFailed = refreshResult.status === "rejected";
      pushToast(
        "success",
        refreshFailed
          ? "결제와 상품 반영은 완료됐어요. 최신 이용 상태는 잠시 후 다시 확인해 주세요."
          : fromRedirect
            ? "결제 복귀와 상품 반영이 완료되었습니다. 이제 이용할 수 있어요."
            : result.message || "결제와 상품 반영이 완료되었습니다. 이제 이용할 수 있어요.",
      );
      setShowStarBurst(true);
      setTimeout(() => setShowStarBurst(false), 1200);
    },
    [apiBase, authStoreUserId, fetchMyPointState, pushToast, setProcessingStage],
  );

  const clearSinglePaymentConfirmTimer = useCallback(() => {
    if (singlePaymentConfirmTimerRef.current !== null) {
      if (typeof window !== "undefined") window.clearTimeout(singlePaymentConfirmTimerRef.current);
      singlePaymentConfirmTimerRef.current = null;
    }
  }, []);

  const markSinglePaymentUnknown = useCallback(() => {
    clearSinglePaymentConfirmTimer();
    const merchantUid = pendingSinglePaymentConfirmRef.current?.payload.merchantUid || "";
    const orderHint = merchantUid ? `\n주문번호 끝자리 ${merchantUid.slice(-4)}` : "";
    setProcessingStage(
      `결제 결과를 확인하는 데 시간이 걸리고 있어요.\n중복 결제를 시도하지 말아 주세요.${orderHint}`,
      "confirm",
    );
    setProcessingAction({
      label: "결제 상태 다시 확인",
      onClick: () => { void singlePaymentStatusCheckHandlerRef.current?.(); },
    });
  }, [clearSinglePaymentConfirmTimer, setProcessingAction, setProcessingStage]);

  const armSinglePaymentConfirmTimer = useCallback(() => {
    clearSinglePaymentConfirmTimer();
    if (typeof window === "undefined") return;
    singlePaymentConfirmTimerRef.current = window.setTimeout(() => {
      if (pendingSinglePaymentConfirmRef.current) markSinglePaymentUnknown();
    }, 20000);
  }, [clearSinglePaymentConfirmTimer, markSinglePaymentUnknown]);

  const confirmPendingSinglePayment = useCallback((
    payload: SinglePaymentConfirmPayload,
    fromRedirect = false,
  ): Promise<"success" | "unknown" | "failed"> => {
    const flowKey = `${payload.impUid}:${payload.merchantUid || ""}`;
    const existingFlow = singlePaymentConfirmFlowRef.current;
    if (existingFlow?.key === flowKey) return existingFlow.promise;

    const flow = (async (): Promise<"success" | "unknown" | "failed"> => {
      pendingSinglePaymentConfirmRef.current = { payload, fromRedirect };
      savePendingSinglePaymentSession({
        impUid: payload.impUid,
        merchantUid: payload.merchantUid,
      });
      setProcessingAction(null);
      setIsProcessing(true);
      setProcessingStage(
        "결제 승인 내역을 안전하게 확인하고 있어요.\n중복 결제를 시도하지 말아 주세요.",
        "confirm",
      );
      armSinglePaymentConfirmTimer();

      try {
        const result = await confirmPaymentWithServer(payload);
        clearSinglePaymentConfirmTimer();
        pendingSinglePaymentConfirmRef.current = null;
        clearPendingSinglePaymentSession();
        clearPendingOrder();
        await handleConfirmSuccess(result, fromRedirect);
        if (fromRedirect && typeof window !== "undefined" && window.location.search) {
          window.history.replaceState({}, "", window.location.pathname);
        }
        return "success";
      } catch (error: unknown) {
        clearSinglePaymentConfirmTimer();
        if (isUncertainPaymentConfirmError(error)) {
          markSinglePaymentUnknown();
          return "unknown";
        }

        pendingSinglePaymentConfirmRef.current = null;
        clearPendingSinglePaymentSession();
        clearPendingOrder();
        await reportPaymentFailureToServer({
          merchantUid: payload.merchantUid,
          impUid: payload.impUid,
          reasonCode: fromRedirect ? "redirect_confirm_failed" : "confirm_failed",
          reasonMessage: getErrorMessage(error, "결제 검증에 실패했습니다."),
          paymentMethod: payload.paymentMethod,
        });
        pushToast("error", getErrorMessage(error, "결제 검증에 실패했습니다."));
        if (fromRedirect && typeof window !== "undefined" && window.location.search) {
          window.history.replaceState({}, "", window.location.pathname);
        }
        return "failed";
      } finally {
        if (!pendingSinglePaymentConfirmRef.current) setIsProcessing(false);
      }
    })();

    singlePaymentConfirmFlowRef.current = { key: flowKey, promise: flow };
    void flow.then(
      () => {
        if (singlePaymentConfirmFlowRef.current?.promise === flow) {
          singlePaymentConfirmFlowRef.current = null;
        }
      },
      () => {
        if (singlePaymentConfirmFlowRef.current?.promise === flow) {
          singlePaymentConfirmFlowRef.current = null;
        }
      },
    );
    return flow;
  }, [
    armSinglePaymentConfirmTimer,
    clearSinglePaymentConfirmTimer,
    confirmPaymentWithServer,
    handleConfirmSuccess,
    markSinglePaymentUnknown,
    pushToast,
    reportPaymentFailureToServer,
    setProcessingAction,
    setProcessingStage,
  ]);

  const checkPendingSinglePayment = useCallback(async () => {
    const pending = pendingSinglePaymentConfirmRef.current;
    if (!pending || singlePaymentStatusCheckInFlightRef.current) return;

    singlePaymentStatusCheckInFlightRef.current = true;
    try {
      await confirmPendingSinglePayment(pending.payload, pending.fromRedirect);
    } finally {
      singlePaymentStatusCheckInFlightRef.current = false;
    }
  }, [confirmPendingSinglePayment]);

  useEffect(() => {
    singlePaymentStatusCheckHandlerRef.current = checkPendingSinglePayment;
    return () => {
      singlePaymentStatusCheckHandlerRef.current = null;
    };
  }, [checkPendingSinglePayment]);

  const requestCancelPayment = useCallback(
    async (payment: PaymentHistoryItem) => {
      const ok = window.confirm(
        `${formatWon(payment.paymentAmount)} 결제를 취소할까요?\n이미 이용한 콘텐츠 또는 이용권 혜택이 있으면 취소가 제한될 수 있습니다.`,
      );
      if (!ok) return;

      setCancelingPaymentId(payment.id);
      try {
        const response = await authFetch(`${apiBase}/api/payments/cancel`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            impUid: payment.impUid,
            merchantUid: payment.merchantUid,
            reason: "사용자 취소 요청",
          }),
        }, {
          retryOn401: true,
          apiBase,
        });

        const payload = await safeParseJson<{
          message?: string;
          user?: { points: number };
          payment?: PaymentHistoryItem;
        }>(response);

        if (!response.ok) {
          throw new Error(payload.message || "결제 취소에 실패했습니다.");
        }

        clearMoonlightStoreSnapshot(authStoreUserId, apiBase);
        await fetchMyPointState({ force: true });
        pushToast("success", payload.message || "결제가 취소되었습니다.");
      } catch (error: unknown) {
        pushToast("error", getErrorMessage(error, "결제 취소 처리 중 오류가 발생했습니다."));
      } finally {
        setCancelingPaymentId(null);
      }
    },
    [apiBase, authStoreUserId, fetchMyPointState, pushToast],
  );

  /* ── 모바일 결제 리디렉션 복귀 처리 ───────────────────────────── */
  useEffect(() => {
    if (isBooting || redirectHandledRef.current) return;
    if (typeof window === "undefined") return;

    const query = new URLSearchParams(window.location.search);
    if (query.get("service_pack_return") === "1") return; // Dedicated pack recovery owns this return.
    const redirectMarked = query.get("portone_redirect");
    const subscriptionRedirectMarked = query.get("portone_subscription_redirect");
    const impSuccess = String(query.get("imp_success") || "").toLowerCase();
    // 🔴 PG 는 실패를 `code=FAILURE_TYPE_PG_PROVIDER` 처럼 **코드로** 알린다. 예전처럼 code 를 imp_success 와
    // 한 변수에 합쳐 `=== "false"` 로만 재면 그 복귀가 성공으로 읽혀 승인되지도 않은 주문에 confirm 을 쏜다.
    // dp(_dpResumeDirectPaymentAfterRedirect)는 처음부터 code 존재를 실패로 봤다 — 판정을 그쪽에 맞춘다.
    const failureCode = String(query.get("code") || "").trim();
    const redirectFailed = impSuccess === "false" || failureCode !== "";
    const impUid = query.get("paymentId") || query.get("payment_id") || query.get("imp_uid");
    const pendingSingleSession = readPendingSinglePaymentSession();
    const isSubscriptionRedirect = !!subscriptionRedirectMarked;
    const effectiveImpUid = impUid || (!isSubscriptionRedirect ? pendingSingleSession?.impUid : undefined);

    if (!effectiveImpUid && !redirectFailed && !redirectMarked && !subscriptionRedirectMarked) return;

    redirectHandledRef.current = true;

    const merchantUidFromQuery = query.get("paymentId") || query.get("payment_id") || query.get("merchant_uid") || undefined;
    const pending = readPendingOrder();
    const pendingSubscription = readPendingSubscriptionOrder(merchantUidFromQuery);
    const effectiveMerchantUid = merchantUidFromQuery || pendingSingleSession?.merchantUid;
    const redirectConfirmKey = `${isSubscriptionRedirect ? "subscription" : "point"}:${effectiveImpUid || "missing"}:${effectiveMerchantUid || (isSubscriptionRedirect ? pendingSubscription?.merchantUid : pending?.merchantUid) || ""}`;

    if (!effectiveImpUid || redirectFailed) {
      clearPendingOrder();
      discardPendingSubscriptionPass(merchantUidFromQuery);
      clearPendingSinglePaymentSession();

      const failMessage = mapPaymentErrorMessage(
        query.get("error_msg") || query.get("errorMsg") || "결제가 취소되었습니다.",
      );

      reportPaymentFailureToServer({
        merchantUid: merchantUidFromQuery || (isSubscriptionRedirect ? pendingSubscription?.merchantUid : pending?.merchantUid),
        impUid: effectiveImpUid || undefined,
        reasonCode: isSubscriptionRedirect ? "subscription_mobile_redirect_failed" : "mobile_redirect_failed",
        reasonMessage: failMessage,
        paymentMethod: isSubscriptionRedirect ? pendingSubscription?.paymentMethod : pending?.paymentMethod,
      });

      pushToast("error", failMessage);
      if (window.location.search) {
        window.history.replaceState({}, "", window.location.pathname);
      }
      return;
    }

    if (!acquirePaymentRedirectLock(redirectConfirmKey)) return;

    setIsProcessing(true);
    setProcessingStage(
      isSubscriptionRedirect
        ? withSubscriptionMethod(pendingSubscription?.paymentMethod, "결제 결과를 확인하고 있어요.\n중복 결제를 시도하지 말아 주세요.")
        : "결제 결과를 확인하고 있어요.\n중복 결제를 시도하지 말아 주세요.",
      isSubscriptionRedirect ? "subscription" : "confirm",
    );

    if (isSubscriptionRedirect) {
      const pendingSub = pendingSubscription;
      const merchantUid = merchantUidFromQuery || pendingSub?.merchantUid;

      if (!merchantUid) {
        discardPendingSubscriptionPass();
        // 복귀 정보가 없어도 PG 승인분은 웹훅·재조정 크론이 정산한다 — 재결제를 유도하지 않는다.
        pushToast("info", "이용권 결제 복귀 정보를 찾지 못했습니다. 결제가 승인됐다면 잠시 뒤(최대 20분) 자동으로 반영되니 다시 결제하지 마세요.");
        if (window.location.search) {
          window.history.replaceState({}, "", window.location.pathname);
        }
        releasePaymentRedirectLock(redirectConfirmKey);
        setIsProcessing(false);
        return;
      }

      /* 🔴 대기 정보(pendingSub)가 없어도 **주문번호 하나로** 확정한다. 카카오페이처럼 앱을 왕복하는 수단은
         새 탭으로 돌아오는 일이 있고 그때 로컬 대기 정보는 통째로 비어 있다 — 거기서 포기하면 돈만 나간
         화면이 된다. tier 가 비면 서버(handlePassConfirm)가 주문의 subscriptionTier 로 채우고, 소유자
         검사(assertOrderOwner)와 등급 위조 검사는 그대로 돈다. */
      const confirmPayload: SubscriptionConfirmPayload = {
          impUid: effectiveImpUid,
          merchantUid,
          tier: pendingSub?.tier || "",
          planId: pendingSub?.planId,
          durationMonths: pendingSub?.durationMonths || 1,
          productType: "membership_pass",
          customerUid: pendingSub?.customerUid,
          paymentMethod: pendingSub?.paymentMethod,
          durationDays: 30,
      };
      // 위 효과가 확정을 **실제로 시작했는지** 아래 부팅 폴백이 본다(마커 존재만으로 물러나지 않게).
      redirectConfirmStartedRef.current = true;
      const redirectStartedAt = Date.now();
      pendingSubscriptionConfirmRef.current = {
        payload: confirmPayload,
        fromRedirect: true,
        startedAt: redirectStartedAt,
      };

      confirmSubscriptionWithServer(confirmPayload)
        .then(async (data) => {
          if (data.subscription) {
            const newSub: SubscriptionStatus = {
              tier: data.subscription?.tier || "free",
              source: data.subscription?.source || "card",
              isActive: !!data.subscription?.isActive,
              startedAt: data.subscription?.startedAt || null,
              expiresAt: data.subscription?.expiresAt || null,
              profileLimit: typeof data.subscription?.profileLimit === "number"
                ? data.subscription.profileLimit
                : getSubscriptionPolicyProfileLimit(data.subscription?.tier || pendingSub?.tier),
              durationMonths: normalizeSubscriptionDurationMonths(data.subscription?.durationMonths ?? pendingSub?.durationMonths) ?? pendingSub?.durationMonths,
              lowBalanceWarning: false,
              cancelAtPeriodEnd: !!data.subscription?.cancelAtPeriodEnd,
              cancelRequestedAt: data.subscription?.cancelRequestedAt || null,
              freeLimit: getSubscriptionPolicyFreeLimit(
                data.subscription?.tier || pendingSub?.tier,
                data.subscription?.passPolicyVersion || pendingSub?.passPolicyVersion,
              ),
            };
            setSubscription((prev) => mergeSubscriptionState(prev, newSub));
            persistSubscriptionCache(newSub);
          }

          clearPendingSubscriptionOrder(merchantUid);
          optimisticPassBackupRef.current = null;
          pendingSubscriptionConfirmRef.current = null;
          await syncSubscriptionAppliedStage(data.subscription?.tier || pendingSub?.tier);
          pushToast("success", data.message || "이용권 결제가 완료되어 이용권이 활성화되었습니다.");
          setShowStarBurst(true);
          setTimeout(() => setShowStarBurst(false), 1200);
          if (window.location.search) {
            window.history.replaceState({}, "", window.location.pathname);
          }
        })
        .catch((error) => {
          if (isUncertainSubscriptionConfirmError(error, redirectStartedAt)) {
            markSubscriptionPaymentUnknown(error);
            return;
          }
          pendingSubscriptionConfirmRef.current = null;
          subscriptionAutoRecheckRef.current = null;
          discardPendingSubscriptionPass(merchantUid);
          reportPaymentFailureToServer({
            merchantUid,
            impUid: effectiveImpUid,
            reasonCode: "subscription_redirect_confirm_failed",
            reasonMessage: getErrorMessage(error, "모바일 이용권 결제 검증에 실패했습니다."),
            paymentMethod: pendingSub?.paymentMethod,
          });
          pushToast("error", getErrorMessage(error, "모바일 이용권 결제 검증에 실패했습니다."));
          if (window.location.search) {
            window.history.replaceState({}, "", window.location.pathname);
          }
        })
        .finally(() => {
          releasePaymentRedirectLock(redirectConfirmKey);
          if (pendingSubscriptionConfirmRef.current?.payload !== confirmPayload) {
            setIsProcessing(false);
          }
        });

      return;
    }

    if (!pending || !effectiveImpUid) {
      clearPendingOrder();
      clearPendingSinglePaymentSession();
      pushToast("error", "결제 복귀 정보를 찾지 못했습니다. 다시 시도해 주세요.");
      releasePaymentRedirectLock(redirectConfirmKey);
      setIsProcessing(false);
      return;
    }

    void confirmPendingSinglePayment({
      impUid: effectiveImpUid,
      merchantUid: merchantUidFromQuery || pending?.merchantUid,
      paymentAmount: pending?.paymentAmount,
      chargePoints: pending?.chargePoints,
      paymentType: "digital_content",
      productId: pending?.productId,
      featureKey: pending?.featureKey,
      productName: pending?.productName,
      paymentMethod: pending?.paymentMethod,
    }, true).finally(() => {
      releasePaymentRedirectLock(redirectConfirmKey);
    });
  }, [
    confirmPendingSinglePayment,
    confirmSubscriptionWithServer,
    discardPendingSubscriptionPass,
    isBooting,
    markSubscriptionPaymentUnknown,
    persistSubscriptionCache,
    pushToast,
    reportPaymentFailureToServer,
    setProcessingStage,
    syncSubscriptionAppliedStage,
  ]);

  /**
   * 이용권 결제 확인 모달의 타일·칩 하나를 눌렀을 때.
   *
   * 🔴 **고른 수단을 handleSubscribe 의 인자로 넘기지 않는다.** 코어의 window 슬롯
   * (setSelectedDirectPayMethod → TTL 120초)에 넣고, handleSubscribe 가 진입에서 resolveDirectPayFields("")
   * 로 한 번 푼다 — 셸·독립 정적 결제창과 **같은 기전**이라 새 상태 경로를 만들지 않는다.
   * React state 로 넘기면 같은 tick 에서 옛 값을 읽는다.
   */
  const startPassCheckoutWithMethod = (methodId: string) => {
    const plan = pendingSubscriptionPaymentPlan;
    if (!plan) return;
    // 🔴 실제 disabled 가 아니라 aria-disabled 로 잠가 두었으므로 클릭이 여기까지 온다. 결제창과 같은
    // 이유다 — 잠긴 타일이 클릭을 삼키면 "왜 안 되는지"를 설명할 자리가 사라진다.
    if (!checkoutEntry.isDirectPayMethodEnabled(methodId)) {
      pushToast("info", checkoutEntry.directPayMethodComingSoonText());
      return;
    }
    checkoutEntry.setSelectedDirectPayMethod(methodId);
    setPendingSubscriptionPaymentPlan(null);
    void handleSubscribe(plan);
  };

  /* ── 부팅 시 미확정 이용권 주문 재확인 ─────────────────────────────
     결제창 승인 뒤 confirm 이 22초 타임아웃·탭 이탈로 끊기면 대기 payload 는 메모리에만 있어 사라졌다.
     localStorage 의 대기 주문이 살아 있으면(24시간 보존, PENDING_SUBSCRIPTION_PASS_RETENTION_MS) 리다이렉트 복귀가 아니어도 한 번 다시 확정한다.
     🔴 락은 리다이렉트 복귀와 같은 키 체계를 쓴다(새 락 금지) — 같은 주문을 두 경로가 동시에 확정하지 않는다.
     확정 실패는 조용히 버린다(결제창을 닫고 나온 사용자에게 오류를 띄우지 않는다). */
  useEffect(() => {
    if (isBooting || pendingSubscriptionBootRetryRef.current) return;
    if (typeof window === "undefined") return;
    // 리다이렉트 복귀는 위 효과가 맡는다 — 다만 **확정을 실제로 시작했을 때만** 양보한다.
    // 🔴 마커 존재만으로 물러나면, 위 효과가 락 충돌·복귀 정보 부재로 확정 없이 끝났을 때 아무도 확정하지 않는다.
    const query = new URLSearchParams(window.location.search);
    if (query.get("service_pack_return") === "1") return; // Dedicated pack recovery owns this return.
    const hasRedirectMarker = !!(
      query.get("portone_redirect") || query.get("portone_subscription_redirect")
      || query.get("paymentId") || query.get("payment_id") || query.get("imp_uid")
    );
    if (hasRedirectMarker && redirectConfirmStartedRef.current) return;
    pendingSubscriptionBootRetryRef.current = true;
    if (pendingSubscriptionConfirmRef.current) return;

    const pendingSub = readPendingSubscriptionOrder();
    if (!pendingSub?.merchantUid) return;
    // 🔴 표시용 15분 창이 아니라 24시간 보존 창으로 읽는다 — 지급이 늦게 끝난 주문도 재진입에서 다시 확정한다.
    const pendingPass = readPendingSubscriptionPass(PENDING_SUBSCRIPTION_PASS_RETENTION_MS);
    if (!pendingPass || pendingPass.merchantUid !== pendingSub.merchantUid) {
      // 24시간 보존이 지났거나 짝이 안 맞는다 — 그 뒤는 서버(웹훅·재조정 크론)가 정산 주체다.
      clearPendingSubscriptionOrder();
      return;
    }
    // 결제창이 아직 열려 있을 수 있는 직후는 건드리지 않는다 — 미결제 주문을 confirm 하면 서버가 실패로 확정한다.
    if (Date.now() - pendingPass.startedAt < PENDING_SUBSCRIPTION_BOOT_RETRY_MIN_AGE_MS) return;

    // V2 는 paymentId == merchantUid 다(결제창 요청에 주문번호를 그대로 싣는다).
    const retryKey = `subscription:${pendingSub.merchantUid}:${pendingSub.merchantUid}`;
    if (!acquirePaymentRedirectLock(retryKey)) return;
    pendingSubscriptionConfirmRef.current = {
      payload: {
        impUid: pendingSub.merchantUid,
        merchantUid: pendingSub.merchantUid,
        tier: pendingSub.tier,
        planId: pendingSub.planId,
        durationMonths: pendingSub.durationMonths || 1,
        productType: "membership_pass",
        customerUid: pendingSub.customerUid,
        paymentMethod: pendingSub.paymentMethod,
        durationDays: 30,
      },
      fromRedirect: false,
      startedAt: pendingPass.startedAt,
    };
    void checkPendingSubscriptionPayment({ silentFailure: true }).finally(() => {
      releasePaymentRedirectLock(retryKey);
    });
  }, [checkPendingSubscriptionPayment, isBooting]);

  /* ── 이용권(30일) 결제 핸들러 — PortOne V2 · KG이니시스 ─────────── */
  const handleSubscribe = async (plan: SubscriptionPlan) => {
    const isGift = Boolean(giftDraft);
    if (pendingSubscriptionConfirmRef.current) return;

    const activeTierRank = subscription.isActive ? getSubscriptionTierRank(subscription.tier) : 0;
    const requestedTierRank = getSubscriptionTierRank(plan.tier);

    if (!authUser) {
      router.replace("/login?next=%2Fpoints");
      return;
    }

    if (plan.durationMonths !== 1) {
      pushToast("error", "현재 신규 판매 중인 이용권만 선택할 수 있습니다.");
      return;
    }

    if (!isGift && !consultationExhausted && activeTierRank > requestedTierRank) {
      pushToast("info", "현재 상위 티어 이용권이 활성화되어 하위 플랜은 신청할 수 없습니다.");
      return;
    }

    // 🔴 **여기서 한 번만 푼다.** 선택 슬롯의 TTL 은 120초인데 아래 ensurePaymentPhoneNumber 가 사용자의
    // 번호 입력을 그보다 오래 기다릴 수 있다. 조립부에서 다시 풀면 그 사이 슬롯이 만료돼, 주문에는
    // 카카오페이가 기록됐는데 PG 는 이니시스 카드창을 여는 어긋남이 난다(멱등키·주문·요청이 갈라진다).
    const directPayFields = checkoutEntry.resolveDirectPayFields("");
    const orderMethod = directPayFields.orderMethod || "card_general";

    const actionLockKey = `subscription:${plan.planId}:${orderMethod}`;
    if (!acquirePaymentActionLock(actionLockKey)) return;

    try {
      /* 🔴 동의도 method 와 같이 **인자**로 넘긴다. requestSubscriptionPrepare 는 useCallback 이라
         그 안에서 state 를 읽으면 deps 가 마지막으로 바뀐 렌더의 값(초기 false)을 읽는다.
         handleSubscribe 는 일반 함수라 여기서는 현재 렌더 값이 신선하고, 이 줄은 모달을 닫는
         아래 setPendingSubscriptionPaymentPlan(null) 보다 먼저 도는다(닫힐 때 동의가 false 로 리셋된다). */
      const prepareEntry = startSubscriptionPrepare(plan, orderMethod, isSubscriptionRefundAgreed);
      // SDK 로드·config 조회는 prepare 결과와 아무 의존이 없다. 예전에는 prepare 뒤로 직렬화돼 있어
      // 결제창 오픈이 두 홉을 기다렸다 — 같은 클릭에서 함께 발사해 한 홉으로 접는다.
      // prepare 실패로 아래에서 조기 return 될 때 unhandled rejection 이 되지 않도록 catch 를 먼저 건다.
      const checkoutAssets = Promise.all([ensurePortoneSdk(), fetchPortOnePaymentConfigCached(apiBase)]);
      checkoutAssets.catch(() => {});

      setPendingSubscriptionPaymentPlan(null);
      setProcessingStage(
        withSubscriptionMethod(orderMethod, "이용권 결제 정보를 준비하고 있어요.\n중복 결제를 시도하지 말아 주세요.", { wait: true }),
        "checkout",
      );
      setIsProcessing(true);

      const prepareAttempt = await prepareEntry.promise;
      let prepareStatus = prepareAttempt.status;
      let prepareData = prepareAttempt.data;

      if (prepareStatus === 404 || prepareStatus === 405 || prepareStatus === 501) {
        pushToast("error", "이용권 결제 API를 확인할 수 없습니다. 잠시 후 다시 시도해 주세요.");
        return;
      }

      if (!prepareData.order) {
        // 준비 요청이 실패한 결과를 계속 물고 있으면 재시도해도 같은 실패가 되풀이된다.
        subscriptionPrepareRef.current = null;
        /* 🔴 409 를 한 덩어리로 접지 않는다(2026-08-16). IDEMPOTENCY_CONFLICT 는 "그 멱등키로는 결제
           가능한 주문을 만들 수 없다"는 뜻이라 **새 키로 다시 물으면 풀린다** — 결제창이 열리기 전이라
           이중결제 위험도 없다. 그런데 여기서 "이미 활성 이용권이 있어…" 토스트로 끝내는 바람에,
           사용자는 틀린 이유를 보고 스스로 다시 눌러야 했다(서버는 이제 이 코드를 거의 내지 않지만,
           세대 발급이 실패하는 fail-closed 경로가 남아 있어 이 안전망도 함께 살아 있어야 한다).
           SUBSCRIPTION_DOWNGRADE_BLOCKED 같은 정책 거절은 종전대로 확정 실패다. */
        if (!isGift && prepareStatus === 409 && prepareData.code === "IDEMPOTENCY_CONFLICT") {
          const retryAttempt = await requestSubscriptionPrepare(
            plan,
            `membership-retry-${plan.planId}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
            orderMethod,
            // 같은 구매 시도의 재발급이다 — 동의를 다시 받지 않았으므로 앞서 받은 동의가 그대로 따라간다.
            // 안 넘기면 409 로 재시도된 주문만 동의 기록을 잃는다.
            isSubscriptionRefundAgreed,
          );
          prepareStatus = retryAttempt.status;
          prepareData = retryAttempt.data;
        }
      }

      if (!prepareData.order) {
        subscriptionPrepareRef.current = null;
        if (prepareStatus === 409) {
          pushToast("error", prepareData.message || "이미 활성 이용권이 있어 중복 구매를 신청할 수 없습니다.");
          return;
        }
        if (prepareStatus === 503 || prepareStatus === 0) {
          pushToast("error", "결제 서버가 잠시 혼잡합니다. 잠시 후 다시 시도해 주세요.");
          return;
        }
        pushToast("error", prepareData.message || "이용권 결제 준비에 실패했습니다.");
        return;
      }

      // prepareData 가 재시도로 재대입될 수 있어(let) 타입 내로잉이 유지되지 않는다 — 명시적으로 좁힌다.
      // 위 블록에서 이미 걸러지므로 런타임에는 도달하지 않는 방어 분기다.
      const order = prepareData.order;
      if (!order) {
        pushToast("error", "이용권 결제 준비에 실패했습니다. 잠시 후 다시 시도해 주세요.");
        return;
      }

      if (isGift && order.status && order.status !== "pending") {
        window.location.assign(`/gift/complete?orderId=${encodeURIComponent(order.merchantUid)}`);
        return;
      }
      const redirectUrl = new URL(isGift ? "/gift/complete" : PORTONE_MOBILE_REDIRECT_PATH, window.location.origin);
      if (isGift) redirectUrl.searchParams.set("orderId", order.merchantUid);
      else redirectUrl.searchParams.set("portone_subscription_redirect", "1");

      // prepare 응답이 이미 구매자 번호를 실어 왔으면 그걸 쓴다 — 결제창 직전의 왕복 1회가 통째로 사라진다.
      // 못 준 경우에도 customer.email 이 채워져 있으면 서버가 User 문서를 읽고 답한 것이므로
      // "번호 없음"이 확정이다 → 재조회를 건너뛰고 곧바로 입력 모달로 간다.
      // 🔴 이 확보는 checkoutAssets(SDK·config) 회수보다 **앞**에 온다(2026-08-17, 셸·dp 와 같은 순서).
      // 둘은 클릭 시점에 이미 발사돼 있고 서로 의존이 없는데, 뒤에 두면 번호가 없는 첫 결제 사용자가
      // SDK 다운로드를 다 기다린 뒤에야 입력창을 봤다. 앞에 두면 그 다운로드가 입력 시간 뒤에 숨는다.
      const customerPhoneNumber = normalizePaymentPhoneNumber(order.customer?.phoneNumber || "")
        || (order.paypalCharge ? "" : await ensurePaymentPhoneNumber(apiBase, authUser, null, Boolean(order.customer?.email)));
      setAuthUser((prev) => prev ? { ...prev, phoneNumber: customerPhoneNumber, phone: prev.phone || customerPhoneNumber } : prev);

      // 클릭 시점에 prepare 와 함께 발사해 둔 것을 여기서 회수한다(대개 이미 끝나 있다).
      const [, paymentConfig] = await checkoutAssets;
      if (!window.PortOne?.requestPayment) throw new Error("포트원 V2 결제 SDK가 초기화되지 않았습니다.");
      const customer = buildPortOneCustomer(authUser, order.merchantUid, customerPhoneNumber);

      // 🔴 카카오페이만 채널이 다르다. PortOne V2 는 requestPayment 호출당 채널키를 하나만 받으므로
      // 표가 channelKeyName 을 준 수단은 그 키를 쓴다. 🔴 **비어 있으면 던지고 끝낸다** —
      // paymentConfig.channelKey 로 폴백하면 "카카오페이를 눌렀는데 이니시스 카드창"이 뜬다.
      const channelKey = directPayFields.channelKeyName
        ? String((paymentConfig as unknown as Record<string, unknown>)[directPayFields.channelKeyName] || "").trim()
        : String(paymentConfig.channelKey || "").trim();
      // 🔴 두 실패를 구분해서 알린다(셸 index.html 과 같은 순서·같은 문구). 전용 채널키만 비었다면 결제
      // 배관 자체는 멀쩡하고 "그 수단만" 못 쓰는 상태라 다른 수단으로 돌아가면 결제를 끝낼 수 있다.
      // 설정값 누락과 같은 문구로 뭉뚱그리면 사용자는 결제 전체가 죽은 줄 알고 이탈한다.
      if (paymentConfig.storeId && !channelKey && directPayFields.channelKeyName) {
        throw new Error("선택한 결제수단은 현재 이용할 수 없습니다. 다른 결제수단으로 다시 시도해 주세요.");
      }
      if (!paymentConfig.storeId || !channelKey) {
        throw new Error("포트원 V2 결제 설정값(storeId/channelKey)이 누락되었습니다.");
      }

      const requestData: PortOnePaymentRequest = {
        storeId: paymentConfig.storeId,
        channelKey,
        paymentId: order.merchantUid,
        orderName: order.productName,
        totalAmount: order.paymentAmount,
        currency: paymentConfig.currency || "CURRENCY_KRW",
        payMethod: directPayFields.payMethod || paymentConfig.payMethod || "CARD",
        // 🔴 안 보내면 PG 가 한국어 결제창을 연다. 값의 범위는 PG 가 정한다(pgWindowLocale 머리주석).
        locale: checkoutEntry.pgWindowLocale(),
        redirectUrl: redirectUrl.toString(),
        customer,
        customData: {
          userId: authUser.id,
          subscriptionTier: plan.tier,
          planId: plan.planId,
          durationMonths: plan.durationMonths,
          durationDays: 30,
          productType: plan.productType,
          subscriptionSource: "pass",
          paymentMethod: orderMethod,
        },
      };

      if (paymentConfig.noticeUrl) requestData.noticeUrls = [paymentConfig.noticeUrl];
      // 🔴 상품권은 payMethod 만으로 부족하다 — PortOne V2 가 giftCertificateType 을 요구하고,
      // 없으면 **결제창을 그리기 전에** 거절해 "그 카드만 창이 안 뜬다"가 된다.
      if (directPayFields.giftCertificate) requestData.giftCertificate = directPayFields.giftCertificate;
      // 🔴 bypass 는 이니시스 전용 페이로드다. 전용 채널(카카오페이)에 실으면 그 PG 가 모르는 키라
      // 창이 안 열리거나 조용히 무시된다 — 셸·독립 정적과 같은 채널 게이팅을 쓴다.
      const passBypass = directPayFields.channelKeyName ? null : checkoutEntry.portoneBypass(order.foreignCard);
      if (passBypass) requestData.bypass = passBypass;

      if (!isGift) savePendingSubscriptionOrder({
        merchantUid: order.merchantUid,
        customerUid: order.customerUid,
        tier: plan.tier,
        planId: plan.planId,
        durationMonths: plan.durationMonths,
        paymentMethod: orderMethod,
      });
      if (!isGift) savePendingSubscriptionPass(plan.tier, order.merchantUid);

      closeProcessingOverlayBeforeExternalCheckout();
      // 이 주문은 결제창으로 넘어갔다. 성공하든 취소되든 재사용하지 않는다 —
      // 이미 시도된 paymentId 로 다시 결제창을 열면 PG 가 거절한다.
      subscriptionPrepareRef.current = null;
      trackEvent("begin_checkout", {
        currency: "KRW",
        value: order.paymentAmount,
        items: [{ item_id: plan.planId, quantity: 1 }],
      });
      const rsp = directPayFields.orderMethod === "paypal"
        ? await checkoutEntry.requestPaypalPayment(requestData, order.paypalCharge)
        : await window.PortOne.requestPayment(requestData);
      const paymentId = String(rsp?.paymentId || order.merchantUid || "").trim();

      if (!rsp || rsp.code || !paymentId) {
        if (!isGift) discardPendingSubscriptionPass();
        const raw = describePortOneSdkFailure(rsp);
        const message = mapPaymentErrorMessage(raw.message || "이용권 결제를 완료하지 못했습니다.");
        reportPaymentFailureToServer({
          merchantUid: order.merchantUid,
          impUid: paymentId || undefined,
          reasonCode: raw.code ? `pg_${raw.code}` : "subscription_client_cancel_or_fail",
          // 표시용 문장이 아니라 PG 원문을 남긴다 — 매핑된 문장은 원인을 지운다.
          reasonMessage: raw.message || message,
          paymentMethod: orderMethod,
        });
        pushToast("error", message);
        return;
      }

      const confirmStartedAt = Date.now();
      try {
        setProcessingStage(
          withSubscriptionMethod(orderMethod, "결제 승인 내역을 안전하게 확인하고 있어요.\n중복 결제를 시도하지 말아 주세요."),
          "subscription",
        );
        setIsProcessing(true);
        const confirmPayload: SubscriptionConfirmPayload = {
          impUid: paymentId,
          merchantUid: order.merchantUid,
          tier: plan.tier,
          planId: plan.planId,
          durationMonths: plan.durationMonths,
          durationDays: 30,
          amount: order.paymentAmount,
          currency: "KRW",
          productType: plan.productType,
          customerUid: order.customerUid,
          paymentMethod: orderMethod,
        };
        pendingSubscriptionConfirmRef.current = {
          payload: confirmPayload,
          fromRedirect: false,
          startedAt: confirmStartedAt,
        };
        if (isGift) {
          pendingSubscriptionConfirmRef.current = null;
          window.location.assign(`/gift/complete?orderId=${encodeURIComponent(order.merchantUid)}`);
          return;
        }
        const confirmData = await confirmSubscriptionWithServer(confirmPayload);

        if (confirmData.subscription) {
          const newSub: SubscriptionStatus = {
            tier: confirmData.subscription?.tier || "free",
            source: confirmData.subscription?.source || "pass",
            isActive: !!confirmData.subscription?.isActive,
            startedAt: confirmData.subscription?.startedAt || null,
            expiresAt: confirmData.subscription?.expiresAt || null,
            profileLimit: typeof confirmData.subscription?.profileLimit === "number"
              ? confirmData.subscription.profileLimit
              : getSubscriptionPolicyProfileLimit(confirmData.subscription?.tier || plan.tier),
            durationMonths: normalizeSubscriptionDurationMonths(confirmData.subscription?.durationMonths ?? plan.durationMonths) ?? plan.durationMonths,
            lowBalanceWarning: false,
            cancelAtPeriodEnd: !!confirmData.subscription?.cancelAtPeriodEnd,
            cancelRequestedAt: confirmData.subscription?.cancelRequestedAt || null,
            freeLimit: getSubscriptionPolicyFreeLimit(
              confirmData.subscription?.tier || plan.tier,
              confirmData.subscription?.passPolicyVersion || CURRENT_PASS_POLICY_VERSION,
            ),
          };
          setSubscription((prev) => mergeSubscriptionState(prev, newSub));
          persistSubscriptionCache(newSub);
        }

        clearPendingSubscriptionOrder();
        optimisticPassBackupRef.current = null;
        pendingSubscriptionConfirmRef.current = null;
        await syncSubscriptionAppliedStage(confirmData.subscription?.tier || plan.tier);
        pushToast("success", confirmData.message || `${copy.planTitles[plan.tier]} ${copy.activePassLabel}`);
        setShowStarBurst(true);
        setTimeout(() => setShowStarBurst(false), 1200);
      } catch (error: unknown) {
        if (isUncertainSubscriptionConfirmError(error, confirmStartedAt)) {
          markSubscriptionPaymentUnknown(error);
          return;
        }
        pendingSubscriptionConfirmRef.current = null;
        subscriptionAutoRecheckRef.current = null;
        if (!isGift) discardPendingSubscriptionPass();
        reportPaymentFailureToServer({
          merchantUid: order.merchantUid,
          impUid: paymentId,
          reasonCode: "subscription_confirm_failed",
          reasonMessage: getErrorMessage(error, "이용권 결제 확인에 실패했습니다."),
          paymentMethod: orderMethod,
        });
        pushToast("error", getErrorMessage(error, "이용권 결제 확인에 실패했습니다."));
      }
    } catch (error: unknown) {
      const message = getErrorMessage(error, "이용권 처리 중 오류가 발생했습니다.");
      if (!isGift) discardPendingSubscriptionPass();
      if (message.includes("SUBSCRIPTION_CONFLICT") || message.includes("중복 이용권") || message.includes("중복 구매")) {
        pushToast("error", "이미 활성 이용권이 있어 중복 구매를 신청할 수 없습니다.");
        return;
      }
      pushToast("error", message);
    } finally {
      releasePaymentActionLock(actionLockKey);
      // 결제가 끝났으니(성공·취소·실패 모두) 고른 수단을 놓아 준다. 리다이렉트 결제는 여기 오기 전에
      // 페이지를 떠나므로 그쪽은 TTL 이 닫는다. 🔴 이 함수는 자기 자신을 재귀 호출하지 않아
      // (셸·독립 조립부와 달리) 여기서 비워도 진행 중인 결제의 수단이 사라지지 않는다.
      checkoutEntry.clearSelectedDirectPayMethod();
      if (!pendingSubscriptionConfirmRef.current) {
        setIsProcessing(false);
      }
    }
  };

  // Pass products are purchased through direct KRW checkout only.











  const handleSubscriptionCancel = async (resume: boolean) => {
    const flowerAdminToken = getFlowerAdminTokenClient();
    if (!authUser) {
      router.replace("/login?next=%2Fpoints");
      return;
    }

    const confirmText = resume
      ? "이용권 상태를 다시 확인할까요?"
      : "이용권 상태를 확인할까요? 이용권이 종료될 때까지 모든 혜택을 유지합니다.";
    if (!window.confirm(confirmText)) return;

    const actionLockKey = `subscription-cancel:${resume ? "resume" : "cancel"}`;
    if (!acquirePaymentActionLock(actionLockKey)) return;

    setIsProcessing(true);
    setProcessingStage("월정석 정보를 확인하는 중이에요", "monthly");
    try {
      const res = await authFetch(`${apiBase}/api/fortune/pig-coin/profile-subscription/cancel`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(flowerAdminToken ? { "x-admin-token": flowerAdminToken } : {}),
        },
        credentials: "include",
        body: JSON.stringify({ resume }),
      }, {
        retryOn401: true,
        apiBase,
      });
      const data = await safeParseJson<{ message?: string; subscription?: SubscriptionStatus }>(res);
      if (!res.ok) {
        pushToast("error", data.message || "이용권 상태 변경에 실패했습니다.");
        return;
      }
      if (data.subscription) {
        const newSub: SubscriptionStatus = {
          tier: data.subscription?.tier || "free",
          source: data.subscription?.source || subscription.source,
          isActive: !!data.subscription?.isActive,
          startedAt: data.subscription?.startedAt || subscription.startedAt || null,
          expiresAt: data.subscription?.expiresAt || null,
          profileLimit: typeof data.subscription?.profileLimit === "number" ? data.subscription.profileLimit : getSubscriptionPolicyProfileLimit(data.subscription?.tier || subscription.tier),
          durationMonths: normalizeSubscriptionDurationMonths(data.subscription?.durationMonths) ?? subscription.durationMonths,
          lowBalanceWarning: false,
          cancelAtPeriodEnd: !!data.subscription?.cancelAtPeriodEnd,
          cancelRequestedAt: data.subscription?.cancelRequestedAt || null,
          freeLimit: data.subscription?.isActive
            ? getSubscriptionPolicyFreeLimit(
              data.subscription?.tier || subscription.tier,
              data.subscription?.passPolicyVersion || subscription.passPolicyVersion,
            )
            : 0,
        };
        setSubscription((prev) => mergeSubscriptionState(prev, { ...newSub, lowBalanceWarning: prev.lowBalanceWarning }));
        persistSubscriptionCache(newSub);
      }
      pushToast("success", data.message || "이용권 상태가 변경되었습니다.");
    } catch (error: unknown) {
      pushToast("error", getErrorMessage(error, "이용권 상태 변경 중 오류가 발생했습니다."));
    } finally {
      releasePaymentActionLock(actionLockKey);
      setIsProcessing(false);
    }
  };

  /* ── 패키지 선택 핸들러 ─────────────────────────────────────────── */

  /* ── 부팅 중 화면 ───────────────────────────────────────────────── */
  // 🔴 next/dynamic 로딩 폴백과 **같은 컴포넌트**를 쓴다(2026-09-07).
  //    예전에는 여기서 가운데 정렬 로더를 그렸는데, 폴백(2열 그리드) → 이 화면 → 본 렌더로
  //    기하가 세 번 바뀌면서 CLS 0.524 가 났다. 셋이 같은 껍데기를 쓰면 히어로는 움직이지 않는다.
  // 로그인 여부가 아직 정해지지 않았고 기억된 계정도 없으면 같은 껍데기를 유지한다 — 비로그인 방문자에게
  // 교환소·보유 이용권·주문 내역의 "확인 중" 로더를 먼저 그렸다가 걷어내지 않기 위해서다.
  // 결제 복귀 안내(토스트)는 세션이 늦게 복원되는 동안에도 보여야 한다 — 조기 반환 분기에도 같은 컨테이너를 둔다.
  const returnToasts = <ToastContainer toasts={toasts} onDismiss={dismissToast} closeLabel={copy.toastCloseLabel} />;
  if (isBooting || (!authState.authReady && !authUser)) {
    return <><MoonShopSkeleton />{returnToasts}</>;
  }

  // 비로그인: 히어로와 로그인 카드 한 장만 그린다. 계정 설정·탈퇴 절과 지갑·교환소·주문 조회는 로그인 뒤에만 있다.
  const stateTone = consultationShop ? "night" : "moon";
  // 서버 확인이 잠시 끊긴 상태(temporarilyOffline)나 결제 복귀 중에는 "로그아웃"으로 단정하지 않는다 —
  // 결제 확인이 뒤에서 도는 동안 로그인 카드가 그 안내를 가리지 않게 기존 화면을 그대로 둔다.
  const paymentReturnPending = typeof window !== "undefined"
    && /[?&](portone_redirect|portone_subscription_redirect|paymentId|payment_id|imp_uid|imp_success|service_pack_return)=/.test(window.location.search);
  if (authState.authReady && !authState.isAuthenticated && authState.status !== "temporarilyOffline" && !paymentReturnPending) {
    return (
      <MoonShopMain>
        <div className="relative mx-auto w-full max-w-6xl space-y-5">
          {!consultationShop && <MoonlightShopHero />}
          {/* 비로그인에서도 /points/#moonlight-plans 링크가 닿을 자리(로그인 뒤 같은 해시로 돌아와 이용권 머리에 맞춰진다). */}
          <div id="moonlight-plans" className="scroll-mt-24">
            <AccountStateCard
              state="logged-out"
              tone={stateTone}
              message="이용권과 월정석은 로그인한 뒤 확인할 수 있어요."
              action={{ label: "로그인", href: accountLoginHref("/points/") }}
            />
          </div>
        </div>
        {returnToasts}
      </MoonShopMain>
    );
  }

  // 잔량이 "확정적으로" 부족할 때만 버튼을 잠근다. 미확정(서버가 확인 못 함)이면 열어두고
  // 최종 판정은 서버 402(INSUFFICIENT_MONTHLY_CREDITS)에 맡긴다 — 과금 없이 안전하게 거절된다.
  // 예전에는 조회 실패의 0 이 곧 "부족"이 되어 월정석 구매 자체가 막다른 길이 됐다.
  const pointStateIsLoading = pointStateStatus === "idle" || pointStateStatus === "loading";
  const pointStateHasError = pointStateStatus === "error" || Boolean(pointStateError);
  const retryPointState = () => {
    setPointStateStatus("loading");
    setPointStateError(null);
    clearMoonlightStoreSnapshot(authStoreUserId, apiBase);
    fetchMyPointState({ force: true }).then(() => {
      setPointStateStatus("ready");
    }).catch((error) => {
      // 재조회 실패도 잔액 0으로 간주하지 않는다. 서버 confirm이 최종 판정한다.
      setMonthlyStoneUnverified(true);
      setPointStateStatus("error");
      setPointStateError(getErrorMessage(error, "이용권 상점 정보를 잠시 불러오지 못했습니다."));
      console.warn("[points-page] shop summary retry failed", error);
    });
  };

  const passUsage = userAccess.accessState?.entitlementSnapshot?.passUsage as {
    tier?: string | null;
    limitKRW?: number | null;
    usedKRW?: number | null;
    remainingKRW?: number | null;
    perItemLimitKRW?: number | null;
  } | undefined;
  const consultationExhausted = subscription.isActive && isConsultationAllowanceExhausted(passUsage);
  const passCycleCapWon = Number(passUsage?.limitKRW || 0);
  const passCycleSpentWon = Number(passUsage?.usedKRW || 0);
  const passCycleRemainingWon = Number(passUsage?.remainingKRW ?? Math.max(0, passCycleCapWon - passCycleSpentWon));
  const passCyclePercent = passCycleCapWon > 0
    ? Math.min(100, Math.round((passCycleSpentWon / passCycleCapWon) * 100))
    : 0;
  // 히어로 바로 아래 상태 카드 한 장. 오류는 조회 실패(재조회 = retryPointState), 빈 상태는 조회가 끝났는데
  // 쓸 수 있는 꿀단지 이용권·영냥이 이용권·월정석이 하나도 없을 때다. 잔량이 미확정이면 비었다고 말하지 않는다.
  const ownsNothing = pointStateStatus === "ready"
    && !pointStateHasError
    && !monthlyStoneUnverified
    && monthlyStoneBalance <= 0
    && !(subscription.isActive && subscription.tier !== "free")
    && Array.isArray(ownedPacks)
    && usablePacks(ownedPacks).length === 0;
  const accountState = pointStateHasError ? (
    <AccountStateCard
      state="error"
      tone={stateTone}
      message="이용권과 월정석 정보를 불러오지 못했어요."
      action={{ label: "다시 불러오기", onClick: retryPointState }}
    />
  ) : ownsNothing ? (
    <AccountStateCard
      state="empty"
      tone={stateTone}
      message="아직 가진 이용권이나 월정석이 없어요."
      action={{ label: "이용권 고르기", href: "#moonlight-plans" }}
    />
  ) : null;

  /* ── 메인 렌더 ─────────────────────────────────────────────────── */
  return (
    <MoonShopMain>
      {/* ── 결제 성공 StarBurst 이펙트 ───────────────────────────── */}
      {showStarBurst && (
        <div className="pointer-events-none fixed inset-0 z-[90]" aria-hidden="true">
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-5xl motion-safe:animate-ping">💰</div>
          <div className="absolute left-[42%] top-[44%] text-2xl motion-safe:animate-pulse">✨</div>
          <div className="absolute left-[57%] top-[43%] text-3xl motion-safe:animate-bounce">🐷</div>
          <div className="absolute left-[49%] top-[57%] text-2xl motion-safe:animate-ping">💰</div>
        </div>
      )}

      {/* ── Toast 컨테이너 ────────────────────────────────────────── */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} closeLabel={copy.toastCloseLabel} />

      {pendingSubscriptionPaymentPlan && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/72 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="subscriptionPaymentChoiceTitle"
          onClick={(event) => {
            if (event.target === event.currentTarget && !isProcessing) setPendingSubscriptionPaymentPlan(null);
          }}
        >
          <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-[20px] border border-amber-200/35 bg-[#111832] p-5 text-slate-100 shadow-[0_24px_70px_rgba(0,0,0,0.45)]">
            <HoneyPassArtwork tier={pendingSubscriptionPaymentPlan.tier} className="mx-auto mb-3 h-24 w-24" sizes="96px" />
            <p id="subscriptionPaymentChoiceTitle" className="text-base font-black text-white">
              {copy.subscriptionPaymentChoiceTitle}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              {copy.planTitles[pendingSubscriptionPaymentPlan.tier]} · {formatSubscriptionPlanValueLine(pendingSubscriptionPaymentPlan, copy, formatLocale)} · {formatWon(pendingSubscriptionPaymentPlan.wonPrice, copy, formatLocale)}
            </p>
            <p className="mt-1 text-[12px] font-bold text-[#f3dd9a]">
              {copy.passWonOnlyNotice}
            </p>
            <div className="mt-4 rounded-[14px] border border-white/12 bg-white/[0.07] px-3.5 py-3 text-[12px] leading-relaxed text-slate-200">
              <p className="font-black text-white">{copy.passConditionsTitle}</p>
              <p className="mt-1">{giftDraft ? copy.giftActivationNotice : copy.selfActivationNotice}</p>
              <p className="mt-1 font-bold text-[#f3dd9a]">{copy.passWonOnlyActivationNotice}</p>
              <p className="mt-1 font-bold text-[#cab8ff]">{copy.monthlyStoneNotUsableForPass}</p>
              <p className="mt-1">{giftDraft ? copy.giftPendingRefundNotice : copy.passRefundWindowNotice}</p>
              <a href="/terms/#refund-policy" target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center font-black text-[#cab8ff] underline">
                {copy.refundPolicyLinkLabel}
              </a>
            </div>
            {giftDraft && (
              <fieldset className="mt-4 space-y-3 text-white">
                <legend className="text-lg font-bold">{copy.giftPrepareLegend}</legend>
                <p className="text-sm">{copy.giftNoAccountNotice}</p>
                {([['senderName', copy.giftSenderNameLabel], ['recipientName', copy.giftRecipientNameLabel]] as const).map(([key, label]) => (
                  <label key={key} className="block text-sm">{label}<input maxLength={40} value={giftDraft[key]} onChange={e => { setGiftDraft({ ...giftDraft, [key]: e.target.value }); subscriptionPrepareRef.current = null; }} className="mt-1 block min-h-11 w-full rounded-lg border border-white/30 bg-slate-900 p-3 text-base text-white" /></label>
                ))}
                <label className="block text-sm">{copy.giftMessageLabel}<textarea maxLength={500} rows={3} value={giftDraft.giftMessage} onChange={e => { setGiftDraft({ ...giftDraft, giftMessage: e.target.value }); subscriptionPrepareRef.current = null; }} className="mt-1 block w-full rounded-lg border border-white/30 bg-slate-900 p-3 text-base text-white" /></label>
                <details className="text-sm leading-relaxed"><summary className="min-h-11 cursor-pointer py-3">{copy.giftGuidanceSummaryLabel}</summary><p>{getGiftGuidance(lang)}</p></details>
              </fieldset>
            )}
            <label className="mt-3 flex items-start gap-2 rounded-[14px] border border-amber-200/35 bg-amber-200/10 px-3.5 py-3 text-[12px] font-bold text-amber-100">
              <input
                type="checkbox"
                checked={isSubscriptionRefundAgreed}
                onChange={(event) => setIsSubscriptionRefundAgreed(event.currentTarget.checked)}
                className="mt-0.5 h-4 w-4 flex-shrink-0 accent-amber-300"
              />
              <span>{copy.refundAgreement}</span>
            </label>
            {/*
              결제수단 그리드. 🔴 월정석 타일은 여기에 **없다** — 목록이 결제창 표(DIRECT_PAY_METHODS)에서
              오는데 그 표는 PortOne 으로 나가는 단건 레일만 담고, 서버도 이용권 상품에서 "pg" 외 결제수단을
              전부 거절한다(worker/lib/entitlement-policy.js). 위 안내 문구까지 3중 방어다.
              환불 동의 전에는 그리드 전체가 잠긴다 — 기존 [원화 결제] 버튼이 지키던 순서를 그대로 유지한다.
            */}
            <div className="mt-4">
              <p className="text-[12px] font-black text-slate-200">{passPayMethods.prompt}</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-200">{checkoutEntry.text("payment.paypal.internationalGuide", "해외 접속에서는 PayPal로 단건 상담과 이용권을 구매할 수 있어요. 승인 전에 USD 금액을 확인해 주세요. 보유 이용권·월정석은 기존 조건대로 사용할 수 있어요.")}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {passPayMethods.tiles.map((method) => (
                  <button
                    key={method.id}
                    type="button"
                    disabled={isProcessing || !isSubscriptionRefundAgreed}
                    /* 🔴 준비 중은 aria-disabled 로만 잠근다. 진짜 disabled 를 걸면 클릭이 삼켜져
                       "왜 안 되는지"를 알려 줄 자리가 사라진다(결제창 2단계와 같은 규칙). */
                    aria-disabled={!method.enabled}
                    data-pass-pay-method={method.id}
                    onClick={() => startPassCheckoutWithMethod(method.id)}
                    className={`flex min-h-[76px] flex-col items-start justify-center gap-1 rounded-[14px] border px-3.5 py-3 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      method.enabled
                        ? "border-amber-200/45 bg-amber-200/12 text-amber-50 hover:bg-amber-200/20"
                        : "border-white/12 bg-white/[0.05] text-slate-400 hover:bg-white/[0.08]"
                    }`}
                  >
                    <span aria-hidden="true" className="text-lg leading-none">{method.glyph}</span>
                    <span className="text-[13px] font-black leading-snug">{method.label}</span>
                    {!method.enabled && (
                      <span className="rounded-full border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                        {passPayMethods.comingSoon}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              {passPayMethods.gifts.length > 0 && (
                <div className="mt-2 rounded-[14px] border border-white/12 bg-white/[0.05] px-3.5 py-3">
                  <p className="text-[12px] font-black text-slate-200">
                    <span aria-hidden="true" className="mr-1">{passPayMethods.gifts[0].glyph}</span>
                    {passPayMethods.giftGroupLabel}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {passPayMethods.gifts.map((gift) => (
                      <button
                        key={gift.id}
                        type="button"
                        disabled={isProcessing || !isSubscriptionRefundAgreed}
                        aria-disabled={!gift.enabled}
                        data-pass-pay-method={gift.id}
                        onClick={() => startPassCheckoutWithMethod(gift.id)}
                        className="rounded-full border border-amber-200/40 bg-amber-200/12 px-3 py-1.5 text-[12px] font-bold text-amber-50 transition hover:bg-amber-200/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {gift.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <p className="mt-2 text-[11px] font-semibold leading-relaxed text-slate-400">
                {copy.contentValueWonNotice}
              </p>
            </div>
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => setPendingSubscriptionPaymentPlan(null)}
              className="mt-4 w-full rounded-[12px] border border-white/15 bg-white/10 px-3 py-2.5 text-sm font-bold text-slate-200 transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50"
            >
                  {copy.closeLabel}
            </button>
          </div>
        </div>
      )}

      {/* ── 페이지 콘텐츠 ────────────────────────────────────────── */}
      <div className="relative mx-auto w-full max-w-6xl space-y-5">
        {!consultationShop&&<MoonlightShopHero />}
        {accountState}
        {/* 교환소·선물함은 히어로·계정 상태 다음이다(예전에는 히어로 위에 있어 첫 화면에 계정 상태가 없었다). */}
        <HoneyExchange key={authStoreUserId} owner={authStoreUserId} onGrant={balance => {
          setMonthlyStoneBalance(balance);
          clearMoonlightStoreSnapshot(authStoreUserId, apiBase);
          void fetchMyPointState({ force: true }).catch(() => {});
          void refreshUserAccessAfterPayment().catch(() => {});
        }} />
        <a href="/gift/box/" className="inline-flex min-h-11 items-center rounded-xl border border-current px-4 font-bold">보낸 선물 · 받은 선물</a>
        {/* 이용권 남은 한도는 접지 않고 항상 보여 준다(얼마 남았는지가 이용권 화면의 첫 질문이다). */}
        {passUsage?.tier && passCycleCapWon > 0 && (
          <PassCycleCard
            tier={passUsage.tier}
            capWon={passCycleCapWon}
            spentWon={passCycleSpentWon}
            remainingWon={passCycleRemainingWon}
            percent={passCyclePercent}
            copy={{
              ariaLabel: copy.passCycleAria,
              title: copy.passCycleTitle,
              tierLabel: getPassTierLabel(passUsage.tier, lang) || passUsage.tier,
              summary: copy.passCycleSummary,
              remaining: copy.passCycleRemaining,
            }}
            formatWon={(value) => formatWon(value, copy, formatLocale)}
          />
        )}
        <details className="moon-card rounded-[24px] p-5"><summary className="min-h-11 cursor-pointer font-bold">{lang==='ko'?'보유 혜택 확인':'Your benefits'}</summary>
        <OwnedPassesSummary
          locale={lang}
          flower={{
            active: subscription.isActive && subscription.tier !== "free",
            tier: subscription.tier,
            tierLabel: getPassTierLabel(subscription.tier, lang) || subscription.tier,
            expiresAt: subscription.expiresAt,
            limit: passUsage?.tier && passCycleCapWon > 0
              ? {
                remaining: copy.passCycleRemaining(formatWon(passCycleRemainingWon, copy, formatLocale)),
                summary: copy.passCycleSummary(formatWon(passCycleSpentWon, copy, formatLocale), formatWon(passCycleCapWon, copy, formatLocale)),
              }
              : null,
          }}
          packs={ownedPacks}
        />
        <MoonlightActivePassCard
          subscription={subscription}
          formatLocale={formatLocale}
          isProcessing={isProcessing}
          onCancelSubscription={handleSubscriptionCancel}
          copy={copy}
        />
        <MoonlightMonthlyCreditCard
          balance={monthlyStoneBalance}
          expiresAt={monthlyStoneExpiresAt}
          ledgers={monthlyCreditLedgers}
          copy={copy}
          formatLocale={formatLocale}
          isLoading={pointStateIsLoading}
          hasError={pointStateHasError}
        />
        </details>
        <OwnedServicePacks locale={lang} onWalletChange={setOwnedPacks} context={consultationContext}/>
        {consultationContext ? (
          <Link href={consultationResumePath(consultationContext)} prefetch={false} className="btn-moonlight-ghost inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-black" data-consultation-back>{copy.passBackToConsultation}</Link>
        ) : null}
        <MoonlightShopPlans
          lang={lang}
          subscription={subscription}
          onSubscribe={openSelfPurchase}
          onGift={openGiftPurchase}
          onCancelSubscription={handleSubscriptionCancel}
          isProcessing={isProcessing}
          highlightedPlan={landingPlanPreset}
          copy={copy}
          formatLocale={formatLocale}
          consultationExhausted={consultationExhausted}
          entrySettled={authState.authReady && ownedPacks !== "loading"}
        />
        <MoonlightPaymentNotice />
        <MoonlightOrderHistory
          payments={paymentHistory}
          cancelingPaymentId={cancelingPaymentId}
          requestCancelPayment={requestCancelPayment}
          copy={copy}
          formatLocale={formatLocale}
          isLoading={pointStateIsLoading}
          hasError={pointStateHasError}
          historyDeferred={paymentHistoryDeferred}
        />

        {false && (
        <>

        {/* ① 헤더 카드 */}
        <header className="overflow-hidden rounded-[24px] border border-white/16 bg-[#0b1028]/92 shadow-[0_18px_46px_rgba(7,10,28,0.42)] backdrop-blur">
          {/* 헤더 탐색 프리리엄 바 */}
          <div
            className="h-[3px] w-full"
            style={{ background: "linear-gradient(90deg, rgba(255,255,255,0), #f3dd9a 24%, #cab8ff 52%, #8cb8ff 76%, rgba(255,255,255,0))" }}
            aria-hidden="true"
          />
          <div
            className="rounded-b-[24px] p-6 backdrop-blur-sm"
            style={{ background: "linear-gradient(135deg, rgba(13,19,43,0.94) 0%, rgba(39,34,82,0.86) 58%, rgba(92,78,137,0.72) 100%)" }}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <Image
                  src={KKULKKUL_POINTS_LOGO_URL}
                  sizes="72px"
                  width={72}
                  height={72}
                  alt={copy.passAlt}
                  className="rounded-2xl shadow-[0_0_22px_rgba(243,221,154,0.24)]"
                  priority
                />
                <div>
                  <p className="text-xs font-extrabold tracking-[0.22em] text-[#ded4ff] uppercase">
                    연이의 꿀단지 이용권 상점
                  </p>
                  {/* 🔴 h1 이 아니라 h2 다(2026-09-07). 이 블록은 `{false &&}` 로 죽어 있지만
                      verify:hydrated-h1-integrity 는 파일을 정적으로 읽으므로, 여기 h1 이 남아 있으면
                      "서버 h1(MoonShopFrame 히어로) + ssr:false 클라이언트 h1" 으로 잡힌다.
                      /points 의 h1 정본은 app/points/MoonShopFrame.tsx 의 MoonlightShopHero 하나다. */}
                  <h2 className="mt-0.5 text-[22px] font-black text-white sm:text-3xl leading-tight">
                    연이의 꿀단지 이용권 상점
                  </h2>
                  <p className="mt-2 text-[15px] leading-relaxed text-slate-100">
                    꿀단지 이용권 상품과 원화 결제 조건을 한 화면에서 확인하세요.
                  </p>
                  <p className="mt-1 text-[13px] font-semibold text-[#ffe8a3]">
                    이용권은 원화 단건 결제로만 구매할 수 있습니다. 월정석으로는 이용권을 구매할 수 없습니다.
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Link
                  href="/points/history"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#cab8ff]/55 bg-[#cab8ff]/18 px-4 py-2.5 text-sm font-bold text-[#ffe8a3] shadow-[0_2px_12px_rgba(202,184,255,0.18)] transition-all hover:bg-[#cab8ff]/24 hover:-translate-y-0.5 active:scale-[0.97]"
                >
                  📋 이용권 주문 내역
                </Link>
                <Link
                  href="/"
                  prefetch={false}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/[0.14] px-4 py-2.5 text-sm font-bold text-slate-50 shadow-[0_2px_12px_rgba(7,10,28,0.18)] transition-all hover:bg-white/20 hover:-translate-y-0.5 active:scale-[0.97]"
                >
                  ← 서비스 화면으로
                </Link>
              </div>
            </div>
          </div>
        </header>

        {/* ② 이용권 안내 카드 */}
        <WalletCard name={authUser?.name || copy.defaultUserName} copy={copy} />

        {/* ②-1 이용권 상태 카드 */}
        <SubscriptionStatusCard subscription={subscription} passUsage={passUsage} />

        <MonthlyCreditBonusCard
          balance={monthlyStoneBalance}
          expiresAt={monthlyStoneExpiresAt}
          ledgers={monthlyCreditLedgers}
          copy={copy}
          formatLocale={formatLocale}
        />

        {/* ②-2 이용권 섹션 구분선 */}
        <div className="flex items-center gap-3 px-1">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent opacity-50" />
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#f3dd9a]">
            이용권 상품
          </span>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent via-amber-400 to-transparent opacity-50" />
        </div>

        {/* ③ 섹션 구분선 */}
        <section
          aria-label={copy.wonSinglePaymentAria}
          className="rounded-[20px] border border-white/16 bg-[#0b1028]/82 px-5 py-4 text-[15px] leading-7 text-slate-100"
        >
          작은·중간·큰 꿀단지는 꽃돼지 서비스에 적용되며, 패밀리 꿀단지는 꽃돼지와 영냥이 유료 리딩을 함께 커버합니다. 자동갱신은 없고, 기존 구매와 선물은 원래 조건을 유지합니다.
        </section>

        <section className="rounded-[20px] border border-white/16 bg-[#0b1028]/82 p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="font-bold text-white">최근 주문 내역</h3>
            <span className="text-xs font-semibold text-slate-200">주문시각 / 결제시각 / 승인번호 / 영수증</span>
          </div>

          {paymentHistory.length === 0 ? (
            <p className="text-sm text-slate-300">아직 주문 내역이 없습니다.</p>
          ) : (
            <div className="space-y-2.5">
              {paymentHistory.map((payment) => {
                const statusMeta = mapPaymentStatusLabel(payment.status);
                const canCancel = payment.status === "success";
                return (
                  <div
                    key={payment.id}
                    className="rounded-[14px] border border-[#EFDCA8] bg-white/90 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#5C3A1E]">
                        {formatWon(payment.paymentAmount)}
                      </p>
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${statusMeta.cls}`}>
                        {statusMeta.label}
                      </span>
                    </div>

                    <div className="mt-2 grid gap-1 text-[11.5px] text-[#7A5230] sm:grid-cols-2">
                      <p>주문시각: {formatDateTime(payment.createdAt || payment.updatedAt)}</p>
                      <p>결제시각: {formatPaymentTimeLabel(payment)}</p>
                      <p>최근변경: {formatDateTime(payment.updatedAt || payment.paidAt || payment.createdAt)}</p>
                      <p>결제수단: {formatPaymentMethodLabel(payment)}</p>
                      <p>승인번호: {payment.approvalNumber || "-"}</p>
                      <p>주문번호: {payment.merchantUid || "-"}</p>
                      <p>결제ID: {payment.impUid || "-"}</p>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {payment.receiptUrl ? (
                        <a
                          href={payment.receiptUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center rounded-lg border border-[#D9C07A] bg-[#FFF8E2] px-2.5 py-1 text-[11.5px] font-bold text-[#7A5230] hover:bg-[#FFF2CC]"
                        >
                          영수증 보기
                        </a>
                      ) : (
                        <span className="text-[11px] text-[#9B7040]">영수증 URL 미제공</span>
                      )}

                      <button
                        type="button"
                        disabled={!canCancel || cancelingPaymentId === payment.id}
                        onClick={() => requestCancelPayment(payment)}
                        className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11.5px] font-bold text-rose-700 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {cancelingPaymentId === payment.id ? "취소 처리 중..." : "결제 취소 요청"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ⑤ 결제 실패 안내 */}
        <section className="cd-card-light rounded-[20px] border border-[#EDDBA3]/60 bg-[rgba(255,248,228,0.55)] p-5">
          <h3 className="font-bold text-[#5C3A1E]">결제 실패 안내</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-[#7A5230]">
            <li>• 창 닫기/취소: 결제가 취소되어 이용권 권한이 생성되지 않습니다.</li>
            <li>• 한도 초과: 다른 카드/계좌이체 또는 금액을 낮춰 재시도해 주세요.</li>
            <li>• 카드사 점검: 잠시 후 다시 시도하거나 다른 결제수단을 선택해 주세요.</li>
          </ul>
        </section>

        {/* ⑥ 섹션 구분선 — 계정 설정 */}
        </>
        )}

        <div className="flex items-center gap-3 px-1 pt-2">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-400 to-transparent opacity-40" />
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
            계정 설정
          </span>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent via-slate-400 to-transparent opacity-40" />
        </div>

        {/* ⑦ 계정 정보 카드 */}
        <section
          aria-label={copy.accountInfoAria}
          className="rounded-[24px] border border-slate-200 bg-white/90 shadow-[0_4px_20px_rgba(0,0,0,0.06)] overflow-hidden"
        >
          {/* 헤더 */}
          <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
            <div className="flex items-center gap-2">
              <span className="text-lg" aria-hidden="true">👤</span>
              <h2 className="text-base font-bold text-slate-700">내 계정 정보</h2>
            </div>
          </div>

          {/* 계정 상세 */}
          <div className="p-5 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[14px] border border-slate-100 bg-slate-50/80 px-4 py-3">
                <p className="mb-1 text-xs font-bold text-slate-600">이름</p>
                <p className="text-sm font-semibold text-slate-700 truncate">{authUser?.name || "—"}</p>
              </div>
              <div className="rounded-[14px] border border-slate-100 bg-slate-50/80 px-4 py-3">
                <p className="mb-1 text-xs font-bold text-slate-600">아이디 (이메일)</p>
                <p className="text-sm font-semibold text-slate-700 truncate">{authUser?.email || "—"}</p>
              </div>
              <div className="rounded-[14px] border border-slate-100 bg-slate-50/80 px-4 py-3">
                <p className="mb-1 text-xs font-bold text-slate-600">현재 이용권</p>
                <p className="text-sm font-semibold text-slate-700">
                  {subscription.isActive ? MOONLIGHT_TIER_LABELS[subscription.tier] : MOONLIGHT_TIER_LABELS.free}
                </p>
              </div>
            </div>
          </div>

          {/* 위험 구역 구분선 */}
          <div className="mx-5 border-t border-dashed border-red-200" />

          {/* 위험 구역 */}
          <div className="p-5">
            <div className="rounded-[18px] border border-red-200 bg-red-50/60 overflow-hidden">
              {/* 위험 구역 헤더 */}
              <div className="px-4 py-3 bg-red-100/70 border-b border-red-200 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"
                  className="w-4 h-4 text-red-600 flex-shrink-0" aria-hidden="true">
                  <path fillRule="evenodd"
                    d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495ZM10 5a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 5Zm0 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
                    clipRule="evenodd" />
                </svg>
                <p className="text-[13px] font-extrabold text-red-700">회원 탈퇴 안내</p>
              </div>

              <div className="p-4 space-y-3">
                {/* 경고 안내 */}
                <div className="text-[12px] text-red-700 leading-relaxed space-y-1">
                  <p>• 탈퇴 시 이용권·운세 프로필 등 <strong>모든 데이터가 즉시 영구 삭제</strong>됩니다.</p>
                  <p>• 탈퇴 후 <strong>동일 이메일로 재가입해도 이전 데이터는 복구되지 않습니다.</strong></p>
                  <p>• 법적 보존 의무에 따라 결제 거래 금액·일시는 5년간 익명화 보관됩니다.</p>
                </div>

                {/* 탈퇴 버튼 */}
                <button
                  type="button"
                  onClick={() => setIsWithdrawOpen(true)}
                  className="mt-1 inline-flex items-center gap-2 rounded-[12px] border border-red-300 bg-white hover:bg-red-50 px-4 py-2.5 text-sm font-bold text-red-600 transition-all hover:-translate-y-0.5 active:scale-[0.97] shadow-sm"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
                    strokeWidth={2} stroke="currentColor" className="w-4 h-4" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round"
                      d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0 3 3m-3-3h12.75" />
                  </svg>
                  회원 탈퇴
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ══ 회원 탈퇴 모달 ══════════════════════════════════════════ */}
      <WithdrawModal
        isOpen={isWithdrawOpen}
        onClose={() => setIsWithdrawOpen(false)}
        hasLocalAuth={true}
      />

    </MoonShopMain>
  );
}
