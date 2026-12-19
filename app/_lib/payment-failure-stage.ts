// 결제가 끝나지 않았을 때 "무슨 일이 있었는지"를 한 단계로 정하고, 그 단계의 안내 문구를 고른다.
//
// 배경(2026-12-19): 결제창을 닫거나 취소해도 화면에 "이용권 확인에 실패했습니다"가 떴다. PortOne V2
// SDK 는 사용자 취소에 고정 코드를 주지 않는다 — 창을 닫으면 SDK 가 message "사용자가 결제를
// 취소하였습니다." 로 실패를 보고하고 code 는 서버가 정한다. 실제 운영 기록도 pgCode=CANCEL·
// "사용자가 프로세스를 중단하였습니다."였다(docs/qa/yeongnyangi-payment-investigation-20260930.md).
// 그래서 취소는 코드만이 아니라 pgCode 와 문구로도 가린다. 다만 문구 판정은 "사용자가 … 취소/중단"
// 처럼 좁게 잡는다 — 넓게 잡으면 진짜 거절이 취소로 세탁된다.
//
// 이 파일은 문구와 분기만 다룬다. 금액·차감·이용권 판정·서버 검증은 바꾸지 않는다.
// 같은 취소 판정이 js/destiny-profile.js(_dpIsPortOneUserCancelCode)와 index.html
// (_cdIsPortOneUserCancelCode)에도 있다. __tests__/ui/payment-failure-stage.test.mjs 가 셋을 같은
// 표본으로 돌려 어긋나지 않게 묶는다.

export type PaymentFailureStage =
  | "passCheck" // 1. 결제창을 열기 전 이용권·잔액 조회 실패 — 아직 결제 전
  | "cancelled" // 2. 사용자가 결제창을 닫거나 취소 — 돈이 나가지 않음
  | "declined" // 3. 카드사·PG 거절 — 돈이 나가지 않음, 다른 수단으로 다시
  | "paidPending" // 5. 결제는 됐는데 이용권 반영이 늦거나 확정 실패 — 다시 결제 금지
  | "unknown"; // 6. 연결 끊김·시간 초과 — 결과를 모름, 다시 결제하기 전에 확인

const CANCEL_CODES = new Set(["PAYMENT_CANCELLED", "PG_PAYMENT_CANCELLED", "USER_CANCELED", "USER_CANCELLED", "CANCELLED", "CANCELED", "CANCEL"]);
const DECLINED_CODES = new Set(["PG_DECLINED", "PG_PAYMENT_FAILED", "PG_PROVIDER_ERROR", "PORTONE_ERROR", "PAYMENT_DECLINED"]);
// 결제가 확인된 코드만 5단계. PAYMENT_PENDING(PG 상태 ready·pay_pending)·RECOVERY_* 는 결제를 증명하지 않으므로 6단계(결과 모름).
const PAID_PENDING_CODES = new Set(["GRANT_PENDING", "PENDING_CONFIRMATION"]);
const PASS_CHECK_CODES = new Set(["PASS_CHECK_UNAVAILABLE", "PASS_CHECK_FAILED"]);
// "사용자가 결제를 취소하였습니다"(SDK), "[01] 사용자가 결제를 취소 하였습니다"(이니시스),
// "사용자가 프로세스를 중단하였습니다"(카카오페이) 같은 사용자 행동 문구만 잡는다.
const USER_CANCEL_MESSAGE = /사용자가?\s*(?:결제를?\s*)?(?:취소|중단)|프로세스를?\s*중단|user[\s_-]*cancel|cancel(?:l)?ed by (?:the )?user/i;

export type PaymentFailureInput = {
  code?: unknown;
  status?: unknown;
  message?: unknown;
  pgCode?: unknown;
  pgMessage?: unknown;
};

function upper(value: unknown) {
  return String(value ?? "").trim().toUpperCase();
}

export function isPortOneUserCancel(input: PaymentFailureInput) {
  const code = upper(input.code);
  if (CANCEL_CODES.has(code) || code.startsWith("CANCEL") || code.startsWith("USER_CANCEL")) return true;
  const pgCode = upper(input.pgCode);
  if (pgCode === "CANCEL" || pgCode.startsWith("USER_CANCEL")) return true;
  return USER_CANCEL_MESSAGE.test(String(input.message ?? "")) || USER_CANCEL_MESSAGE.test(String(input.pgMessage ?? ""));
}

/** 가릴 수 없는 실패는 "unknown"(다시 결제하지 말고 먼저 확인)으로 보낸다 — 안전한 쪽이다. */
export function classifyPaymentFailureStage(input: PaymentFailureInput | null | undefined): PaymentFailureStage {
  const source = input || {};
  if (isPortOneUserCancel(source)) return "cancelled";
  const code = upper(source.code);
  if (PAID_PENDING_CODES.has(code)) return "paidPending";
  if (DECLINED_CODES.has(code)) return "declined";
  if (PASS_CHECK_CODES.has(code)) return "passCheck";
  return "unknown";
}

// 결과를 모르는 실패(연결 끊김·시간 초과·확정 조회 실패). index.html _cdPaymentFailureStage 의 목록과 같다.
const UNKNOWN_CODE = /^(PG_PAYMENT_NOT_PAID|PG_UNAVAILABLE|BILLING_REQUEST_TIMEOUT|PAYMENT_RESULT_UNKNOWN|PAYMENT_RUNTIME_ERROR|DB_)|^(PAYMENT_PENDING|RECOVERY_REQUIRED|RECOVERY_IN_PROGRESS)$|TIMEOUT|^NETWORK_/;

/**
 * 결제 런타임 실패용 분류. 아는 실패만 단계로 바꾸고, 업무 거절(프로필 누락·결제수단 없음 등)은 null 로 둔다 —
 * 서버 문구를 "결제 결과를 몰라요"로 덮지 않게 한다(셸 _cdPaymentFailureStage 와 같은 규칙).
 */
export function classifyKnownPaymentFailureStage(input: PaymentFailureInput | null | undefined): PaymentFailureStage | null {
  const stage = classifyPaymentFailureStage(input);
  if (stage !== "unknown") return stage;
  return UNKNOWN_CODE.test(upper(input?.code)) ? "unknown" : null;
}

type StageCopy = { label: string; title: string; message: string; action: string };
type StageLocale = "ko" | "en" | "ja" | "zh-CN" | "zh-TW" | "vi" | "hi" | "es" | "fr" | "de" | "nl" | "ms";

const EN: Record<PaymentFailureStage, StageCopy> = {
  passCheck: { label: "Not paid", title: "You haven't paid yet", message: "We couldn't check your pass just now. You haven't been charged.\nPlease tap again in a moment.", action: "Try again" },
  cancelled: { label: "Cancelled", title: "Payment cancelled", message: "You haven't been charged.\nYou can pay again whenever you like.", action: "Pay again" },
  declined: { label: "Not approved", title: "Payment wasn't approved", message: "You haven't been charged.\nPlease try again with another payment method.", action: "Pay again" },
  paidPending: { label: "Paid", title: "Your payment went through", message: "Your access is taking longer than usual. Please don't pay again.\nCheck your library in a moment.", action: "Check your library" },
  unknown: { label: "Check needed", title: "We don't know the result yet", message: "We couldn't confirm the result.\nBefore paying again, please check your library first.", action: "Check your library" },
};

const STAGE_COPY: Record<StageLocale, Record<PaymentFailureStage, StageCopy>> = {
  ko: {
    passCheck: { label: "결제 전", title: "아직 결제되지 않았어요", message: "이용권 상태를 잠시 확인하지 못했어요. 돈은 빠져나가지 않았어요.\n잠시 후 다시 눌러 주세요.", action: "다시 시도하기" },
    cancelled: { label: "취소됨", title: "결제를 취소했어요", message: "돈은 빠져나가지 않았어요.\n필요할 때 다시 결제할 수 있어요.", action: "다시 결제하기" },
    declined: { label: "결제 안 됨", title: "결제가 승인되지 않았어요", message: "돈은 빠져나가지 않았어요.\n다른 결제 수단으로 다시 시도해 주세요.", action: "다시 결제하기" },
    paidPending: { label: "결제 완료", title: "결제는 완료됐어요", message: "이용 권한 반영이 늦어지고 있어요. 다시 결제하지 마세요.\n잠시 뒤 보관함에서 확인할 수 있어요.", action: "보관함에서 확인하기" },
    unknown: { label: "확인 필요", title: "결제 결과를 아직 몰라요", message: "결제 결과를 확인하지 못했어요.\n다시 결제하기 전에 보관함을 먼저 확인해 주세요.", action: "보관함에서 확인하기" },
  },
  en: EN,
  ja: {
    passCheck: { label: "未決済", title: "まだ決済されていません", message: "利用券の状態を確認できませんでした。料金は発生していません。\n少し待ってからもう一度押してください。", action: "もう一度試す" },
    cancelled: { label: "キャンセル", title: "決済をキャンセルしました", message: "料金は発生していません。\n必要なときにまた決済できます。", action: "もう一度決済する" },
    declined: { label: "未承認", title: "決済が承認されませんでした", message: "料金は発生していません。\n別の支払い方法でもう一度お試しください。", action: "もう一度決済する" },
    paidPending: { label: "決済済み", title: "決済は完了しています", message: "利用権限の反映が遅れています。もう一度決済しないでください。\n少し後にライブラリで確認できます。", action: "ライブラリで確認する" },
    unknown: { label: "要確認", title: "決済結果をまだ確認できません", message: "決済結果を確認できませんでした。\nもう一度決済する前に、まずライブラリを確認してください。", action: "ライブラリで確認する" },
  },
  "zh-CN": {
    passCheck: { label: "未付款", title: "尚未付款", message: "暂时无法确认使用券状态，没有产生扣款。\n请稍后再点一次。", action: "再试一次" },
    cancelled: { label: "已取消", title: "已取消付款", message: "没有产生扣款。\n需要时可以再次付款。", action: "重新付款" },
    declined: { label: "未批准", title: "付款未获批准", message: "没有产生扣款。\n请换一种付款方式再试。", action: "重新付款" },
    paidPending: { label: "已付款", title: "付款已完成", message: "使用权限到账较慢，请不要重复付款。\n稍后可在记录库中查看。", action: "在记录库中查看" },
    unknown: { label: "需确认", title: "暂时无法确认付款结果", message: "未能确认付款结果。\n再次付款前，请先查看记录库。", action: "在记录库中查看" },
  },
  "zh-TW": {
    passCheck: { label: "未付款", title: "尚未付款", message: "暫時無法確認使用券狀態，沒有產生扣款。\n請稍後再點一次。", action: "再試一次" },
    cancelled: { label: "已取消", title: "已取消付款", message: "沒有產生扣款。\n需要時可以再次付款。", action: "重新付款" },
    declined: { label: "未核准", title: "付款未獲核准", message: "沒有產生扣款。\n請換一種付款方式再試。", action: "重新付款" },
    paidPending: { label: "已付款", title: "付款已完成", message: "使用權限到帳較慢，請不要重複付款。\n稍後可在紀錄庫中查看。", action: "在紀錄庫中查看" },
    unknown: { label: "需確認", title: "暫時無法確認付款結果", message: "未能確認付款結果。\n再次付款前，請先查看紀錄庫。", action: "在紀錄庫中查看" },
  },
  // 저작 범위는 ko·en·ja·zh-CN·zh-TW 다. 나머지 7개는 영어를 그대로 쓴다(locale-authoring-scope).
  vi: EN,
  hi: EN,
  es: EN,
  fr: EN,
  de: EN,
  nl: EN,
  ms: EN,
};

const STAGE_LOCALES = Object.keys(STAGE_COPY) as StageLocale[];

function normalizeStageLocale(value: unknown): StageLocale {
  const normalized = String(value || "").trim().toLowerCase().replace("_", "-");
  if (!normalized) return "ko";
  if (normalized === "zh" || normalized === "zh-hans" || normalized === "zh-cn") return "zh-CN";
  if (normalized === "zh-hant" || normalized === "zh-tw" || normalized === "zh-hk") return "zh-TW";
  return STAGE_LOCALES.find((locale) => locale.toLowerCase() === normalized || locale.toLowerCase() === normalized.split("-")[0]) || "ko";
}

/** PaymentProcessingContext 의 getCurrentLoadingLocale 과 같은 순서로 화면 언어를 읽는다. */
export function currentPaymentStageLocale(): StageLocale {
  if (typeof window === "undefined") return "ko";
  try {
    const runtimeLang = (window as typeof window & { cdGetCurrentLanguage?: () => string }).cdGetCurrentLanguage?.();
    if (runtimeLang) return normalizeStageLocale(runtimeLang);
  } catch {}
  try {
    const fromQuery = new URLSearchParams(window.location.search || "").get("lang");
    if (fromQuery) return normalizeStageLocale(fromQuery);
  } catch {}
  try {
    const fromStorage = window.localStorage.getItem("cd_lang");
    if (fromStorage) return normalizeStageLocale(fromStorage);
  } catch {}
  try {
    const match = document.cookie.match(/(?:^|;\s*)cd_locale=([^;]+)/);
    if (match) return normalizeStageLocale(decodeURIComponent(match[1]));
  } catch {}
  return normalizeStageLocale(typeof document !== "undefined" ? document.documentElement.lang : "ko");
}

export function paymentFailureStageCopy(stage: PaymentFailureStage, locale?: unknown): StageCopy {
  const table = STAGE_COPY[normalizeStageLocale(locale ?? currentPaymentStageLocale())] || STAGE_COPY.ko;
  return table[stage] || table.unknown;
}

/** 5·6단계는 다시 결제하면 이중결제가 될 수 있다. 결제 버튼 대신 보관함 확인을 앞에 둔다. */
export function paymentStageForbidsRepay(stage: PaymentFailureStage | null | undefined) {
  return stage === "paidPending" || stage === "unknown";
}

export type PaymentStageError = Error & { paymentStage: PaymentFailureStage; code?: string };

type GateLike = { status?: unknown; error?: { code?: unknown; message?: unknown } | null; message?: unknown } | null | undefined;

/** 결제 게이트 실패를 단계 안내 문구를 담은 Error 로 바꾼다. 화면에는 message 를, 오버레이에는 paymentStage 를 쓴다. */
export function paymentStageError(gate: GateLike, locale?: unknown): PaymentStageError {
  const stage = classifyPaymentFailureStage({ code: gate?.error?.code, status: gate?.status, message: gate?.error?.message || gate?.message });
  const copy = paymentFailureStageCopy(stage, locale);
  const error = new Error(`${copy.title}. ${copy.message.replace(/\n/g, " ")}`) as PaymentStageError;
  error.paymentStage = stage;
  error.code = String(gate?.error?.code || "") || undefined;
  return error;
}

export function readPaymentFailureStage(error: unknown): PaymentFailureStage | null {
  const stage = (error as { paymentStage?: unknown } | null)?.paymentStage;
  return typeof stage === "string" && stage in STAGE_COPY.ko ? (stage as PaymentFailureStage) : null;
}
