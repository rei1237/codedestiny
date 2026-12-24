import { lookupServerCoinPrice } from "@/app/_lib/serviceCoinPrice";
// 인생의 책 · 인생 총운의 사용자 노출 문구 정본.
//
// 🔴 개발자 문구(Error / Failed / undefined)가 화면에 뜨지 않게 하는 것이 이 파일의 목적이다.
//    마지막 안전망은 기존 friendlyErrorMessage(app/_lib/friendly-error.ts) — 한글이 없는 메시지는
//    콘솔로만 보내고 폴백을 쓴다. 새 안전망을 만들지 말고 그것을 쓴다.

export type LifeBookMode = "lifeBook" | "lifeFortune";

export const MODE_FEATURE_KEY: Record<LifeBookMode, string> = {
  lifeBook: "life-book-ai-consultation",
  lifeFortune: "life-fortune-ai-consultation",
};

export const MODE_TITLE: Record<LifeBookMode, string> = {
  lifeBook: "인생의 책",
  lifeFortune: "인생 총운 상담",
};

// 서버 레지스트리(worker/lib/paid-feature-registry.js)와 같은 값. degraded 로 서버 금액을
// 못 받았을 때만 쓰는 폴백이며, 실제 금액은 coin-gate 가 featureKey 로 재확정한다.
export const MODE_FALLBACK_PRICE: Record<LifeBookMode, { coinPrice: number; amountKRW: number; membershipCreditCost: number }> = {
  lifeBook: { coinPrice: lookupServerCoinPrice(MODE_FEATURE_KEY.lifeBook)!, amountKRW: lookupServerCoinPrice(MODE_FEATURE_KEY.lifeBook)! * 100, membershipCreditCost: lookupServerCoinPrice(MODE_FEATURE_KEY.lifeBook)! * 10 },
  lifeFortune: { coinPrice: 300, amountKRW: 30000, membershipCreditCost: 3000 },
};

export const PHASE_COPY: Record<string, string> = {
  idle: "아직 쓰이지 않은 다음 장이 기다리고 있습니다",
  opening: "✦ 인생의 장을 준비하는 중...",
  payment: "✦ 달빛으로 책값을 헤아리는 중...",
  navigating: "✦ 완성된 책을 펼치는 중...",
  completed: "인생의 책이 완성되었습니다",
  error: "잠시 운명의 잉크가 번졌습니다",
};

// 집필 단계는 서버 progress(completed/total)에 맞춰 고른다. 서버 값이 없을 때만 경과 시간으로 대체한다.
export const WRITING_STAGES = [
  "✦ 명리학자가 설계한 기준으로 명식을 펼치고 있습니다...",
  "✦ 타고난 오행과 십성의 균형을 살피는 중...",
  "✦ 이야기의 흐름을 엮는 중...",
  "✦ AI가 인생의 책을 집필하고 있습니다...",
  "✦ 마지막 장의 문장을 다듬는 중...",
];

export const FAILURE_COPY = {
  headline: "상담을 끝까지 만들지 못했어요.",
  retrying: "다시 한 번 이야기를 이어가겠습니다.",
  exhausted: "오늘은 잉크가 자꾸 번지네요. 잠시 뒤 다시 펼쳐 주세요.",
  refunded: "이용권과 결제를 되돌려 드렸어요. 처리 내역은 보관함에서 확인해 주세요.",
  // 2026-11-19 다시 시도 우선: 같은 결제 건으로 빠진 장만 다시 쓴다. 기한(일수)은 약속하지 않는다.
  retryAvailable: "몇몇 장의 잉크가 번졌습니다. 이미 쓴 장은 그대로 두고 빠진 장만 다시 써 드립니다.",
  retryFreeLabel: "다시 시도 · 추가 결제·차감 없음",
  retryFreeNote: "추가 결제·차감 없음",
  refundRequestLabel: "다시 시도 대신 환불 요청",
  refundPending: "환불 요청을 받았습니다. 처리가 끝나면 이용권과 결제가 되돌아갑니다.",
  refundRequestFailed: "환불 요청을 전하지 못했습니다. 잠시 뒤 다시 눌러 주세요.",
  // 집필이 일시 장애·조회 상한으로 멈춘 책: 같은 결제 건으로 이미 쓴 장 다음부터 이어 쓴다.
  resumeFreeLabel: "이어서 생성 · 추가 결제·차감 없음",
  resumeFailed: "이어서 쓰기를 시작하지 못했습니다. 잠시 뒤 다시 눌러 주세요.",
} as const;

// 서버 reason → 세계관 문구. 여기에 없는 reason 은 friendlyErrorMessage 가 걸러 준다.
export const REASON_COPY: Record<string, string> = {
  LLM_ERROR: "상담을 완성하지 못했어요. 다시 결제하지 말고 보관함에서 처리 상태를 확인해 주세요.",
  GENERATION_ALREADY_FAILED: "이 상담은 생성을 마치지 못했어요. 다시 결제하지 말고 보관함에서 처리 상태를 확인해 주세요.",
  GENERATION_STALLED: "상담 생성이 오래 멈춰 있어요. 다시 결제하지 말고 보관함에서 처리 상태를 확인해 주세요.",
  REFUND_PENDING: "환불을 진행하고 있어요. 처리 상태는 보관함에서 확인해 주세요.",
  PAYMENT_REFUNDED: "결제를 되돌려 드렸어요. 처리 내역은 보관함에서 확인해 주세요.",
  LIFE_FORTUNE_REPORT_INVALID: "총운의 장이 다 채워지지 않았습니다. 다시 펼쳐 주세요.",
  PAYMENT_VERIFY_FAILED: "결제 확인이 아직 책방에 닿지 않았습니다. 잠시 후 다시 시도해 주세요.",
  PAYMENT_REQUIRED: "이 책은 이용권 또는 결제 확인 후 펼쳐집니다. 결제창을 확인해 주세요.",
  PAYMENT_CANCELLED: "결제를 멈추셨습니다. 필요할 때 다시 펼칠 수 있습니다.",
  LOGIN_REQUIRED: "책방 문을 열려면 먼저 이름을 밝혀 주세요. 로그인 후 다시 시도해 주세요.",
  INVALID_INPUT: "책을 열기 위한 정보가 부족합니다. 생년월일과 성별을 다시 확인해 주세요.",
  SAJU_CALCULATION_FAILED: "명식을 다 세우지 못했습니다. 이용권과 결제는 차감되지 않았습니다.",
  PRICE_NOT_FOUND: "책값을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.",
  NETWORK: "바람에 페이지가 넘어갔습니다. 연결을 확인하고 다시 시도해 주세요.",
  SERVER_ERROR: "책방이 잠시 술렁였습니다. 이용권과 결제는 차감되지 않았습니다.",
};

export function reasonCopy(reason: string, fallback = REASON_COPY.SERVER_ERROR) {
  return REASON_COPY[String(reason || "").toUpperCase()] || fallback;
}
