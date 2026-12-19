// FLOW_V2 시트 경로를 useCoinGate().ensurePaidAccess 와 같은 규칙으로 맞추는 순수 도우미(2026-12-19 C1).
// useCoinGate.ts 는 결제 동결 파일이라 도우미를 export 하지 않는다 — 같은 판정·같은 문구를 여기 옮겨 두고
// __tests__/ui/flow-v2-coin-gate-parity.test.mjs 가 useCoinGate.ts 원문과 문구·코드 목록이 같은지 단언한다.
// 🔴 결제 게이트·PG 함수를 부르지 않는다. 판정만 한다 — 실행은 소비처(FusionFortuneClient)가 한다.

/** useCoinGate COIN_GATE_TEXT_TRANSLATIONS 중 시트 경로가 쓰는 키(원문과 글자 단위로 같아야 한다). */
export const COIN_GATE_PARITY_TEXT = Object.freeze({
  ko: { paymentInProgress: "결제가 이미 진행 중입니다. 잠시만 기다려 주세요.", loginRequired: "로그인이 필요합니다.", paymentComplete: "결제가 완료되었습니다.", singlePaymentRequired: "단건 결제가 필요합니다.", temporarilyUnavailable: "일시적인 오류로 처리하지 못했어요. 잠시 후 다시 시도해 주세요.", generatingResult: "결제가 완료되었습니다. 결과를 생성하고 있습니다..." },
  en: { paymentInProgress: "A payment is already in progress. Please wait a moment.", loginRequired: "Login is required.", paymentComplete: "Payment has been completed.", singlePaymentRequired: "A one-time payment is required.", temporarilyUnavailable: "We couldn't complete this right now. Please try again in a moment.", generatingResult: "Payment has been completed. Creating your result..." },
  ja: { paymentInProgress: "決済がすでに進行中です。少しお待ちください。", loginRequired: "ログインが必要です。", paymentComplete: "決済が完了しました。", singlePaymentRequired: "単発決済が必要です。", temporarilyUnavailable: "一時的なエラーで処理できませんでした。しばらくしてからもう一度お試しください。", generatingResult: "決済が完了しました。結果を生成しています..." },
  "zh-CN": { paymentInProgress: "付款已在进行中，请稍候。", loginRequired: "需要登录。", paymentComplete: "付款已完成。", singlePaymentRequired: "需要单次付款。", temporarilyUnavailable: "因临时故障未能处理。请稍后再试。", generatingResult: "付款已完成。正在生成结果..." },
  "zh-TW": { paymentInProgress: "付款已在進行中，請稍候。", loginRequired: "需要登入。", paymentComplete: "付款已完成。", singlePaymentRequired: "需要單次付款。", temporarilyUnavailable: "因暫時性故障而無法處理。請稍後再試。", generatingResult: "付款已完成。正在生成結果..." },
  vi: { paymentInProgress: "Đang có một thanh toán được xử lý. Vui lòng chờ.", loginRequired: "Bạn cần đăng nhập.", paymentComplete: "Thanh toán đã hoàn tất.", singlePaymentRequired: "Cần thanh toán một lần.", temporarilyUnavailable: "Không thể xử lý do lỗi tạm thời. Vui lòng thử lại sau giây lát.", generatingResult: "Thanh toán đã hoàn tất. Đang tạo kết quả..." },
  hi: { paymentInProgress: "भुगतान पहले से चल रहा है. कृपया प्रतीक्षा करें.", loginRequired: "लॉगिन आवश्यक है.", paymentComplete: "भुगतान पूरा हो गया.", singlePaymentRequired: "एक बार का भुगतान आवश्यक है.", temporarilyUnavailable: "अस्थायी त्रुटि के कारण यह पूरा नहीं हो सका. कृपया कुछ देर बाद पुनः प्रयास करें.", generatingResult: "भुगतान पूरा हो गया. आपका result बनाया जा रहा है..." },
  es: { paymentInProgress: "Ya hay un pago en curso. Espera un momento.", loginRequired: "Debes iniciar sesión.", paymentComplete: "El pago se ha completado.", singlePaymentRequired: "Se requiere un pago único.", temporarilyUnavailable: "No se pudo completar por un error temporal. Inténtalo de nuevo en un momento.", generatingResult: "El pago se ha completado. Creando tu resultado..." },
  fr: { paymentInProgress: "Un paiement est déjà en cours. Veuillez patienter.", loginRequired: "Connexion requise.", paymentComplete: "Le paiement est terminé.", singlePaymentRequired: "Un paiement unique est requis.", temporarilyUnavailable: "Impossible d'aboutir en raison d'une erreur temporaire. Réessayez dans un instant.", generatingResult: "Le paiement est terminé. Création de votre résultat..." },
  de: { paymentInProgress: "Eine Zahlung läuft bereits. Bitte warte kurz.", loginRequired: "Anmeldung erforderlich.", paymentComplete: "Die Zahlung wurde abgeschlossen.", singlePaymentRequired: "Eine Einmalzahlung ist erforderlich.", temporarilyUnavailable: "Aufgrund eines vorübergehenden Fehlers nicht möglich. Bitte versuche es gleich noch einmal.", generatingResult: "Die Zahlung wurde abgeschlossen. Dein Ergebnis wird erstellt..." },
  nl: { paymentInProgress: "Er loopt al een betaling. Wacht even.", loginRequired: "Inloggen is vereist.", paymentComplete: "De betaling is voltooid.", singlePaymentRequired: "Een eenmalige betaling is vereist.", temporarilyUnavailable: "Door een tijdelijke fout niet gelukt. Probeer het zo meteen opnieuw.", generatingResult: "De betaling is voltooid. Je resultaat wordt gemaakt..." },
  ms: { paymentInProgress: "Bayaran sedang diproses. Sila tunggu sebentar.", loginRequired: "Log masuk diperlukan.", paymentComplete: "Bayaran telah selesai.", singlePaymentRequired: "Bayaran sekali diperlukan.", temporarilyUnavailable: "Tidak dapat diselesaikan kerana ralat sementara. Sila cuba lagi sebentar lagi.", generatingResult: "Bayaran telah selesai. Sedang menjana keputusan..." },
});

/** useCoinGate coinGateText 와 같은 대체 순서: 로케일 → en → ko. */
export function coinGateParityText(locale, key) {
  return COIN_GATE_PARITY_TEXT[locale]?.[key] || COIN_GATE_PARITY_TEXT.en[key] || COIN_GATE_PARITY_TEXT.ko[key];
}

/** useCoinGate TRANSIENT_BILLING_CODES 와 같은 목록. */
export const TRANSIENT_BILLING_CODES = Object.freeze([
  "AUTH_STATUS_TEMPORARILY_UNAVAILABLE",
  "PASS_STATUS_TEMPORARILY_UNAVAILABLE",
  "BALANCE_SNAPSHOT_UNAVAILABLE",
  "AUTH_REFRESH_TEMPORARY_FAILURE",
  "AUTH_DB_UNAVAILABLE",
  "SERVICE_UNAVAILABLE",
  "MONTHLY_CREDIT_CONTENDED",
  "MONTHLY_CREDIT_CONSUME_IN_PROGRESS",
]);
/** 결제 시도 전 클라 인증 확인 상한(useCoinGate 와 같은 4초). */
export const AUTH_HYDRATE_TIMEOUT_MS = 4000;

const text = (value) => String(value || "").trim();
const upper = (value) => text(value).toUpperCase();
const nested = (source, key) => (source && typeof source[key] === "object" && source[key]) ? source[key] : {};

/** 클라 인증이 확실히 비로그인인지(useCoinGate 의 definitelySignedOut && !hasClientAuthSessionHint). */
export function isDefinitelySignedOut(auth, hasSessionHint) {
  return Boolean(auth && auth.authReady && !auth.isAuthenticated && (auth.status === "guest" || auth.status === "expired")) && !hasSessionHint;
}

/**
 * 결제 게이트 실패 결과 → useCoinGate 의 반환 코드·문구.
 * 401·인증 코드 → AUTH_REQUIRED(호출부가 세션 정리), 402·PAYMENT_REQUIRED → PAYMENT_CANCELLED,
 * 5xx·0·일시 장애 코드 → 서버 문구가 없으면 '일시적인 오류' 문구, 그 밖은 서버 문구 또는 '단건 결제가 필요합니다'.
 */
export function normalizeGateFailure(result, locale) {
  const status = Number(result?.status) || 0;
  const code = upper(result?.error?.code || "SERVER_ERROR") || "SERVER_ERROR";
  const transient = status >= 500 || status === 0 || TRANSIENT_BILLING_CODES.includes(code);
  const fallback = coinGateParityText(locale, transient ? "temporarilyUnavailable" : "singlePaymentRequired");
  const message = text(result?.error?.message || result?.message || fallback) || fallback;
  if (status === 401 || code === "AUTH_REQUIRED" || code === "LOGIN_REQUIRED" || code === "UNAUTHORIZED") {
    return { ok: false, code: "AUTH_REQUIRED", message: coinGateParityText(locale, "loginRequired"), loginRequired: true };
  }
  if (status === 402 || code === "PAYMENT_REQUIRED") {
    return { ok: false, code: "PAYMENT_CANCELLED", message: message || coinGateParityText(locale, "singlePaymentRequired"), loginRequired: false };
  }
  return { ok: false, code, message, loginRequired: false };
}

/**
 * 결제 게이트 성공 데이터 → useCoinGate 의 접근 판정(이용권·월정석·이미 열림)과 반환 코드.
 * welcome 은 확인 오버레이를 띄울지(이미 열린 기능이면 띄우지 않는다), welcomeId 는 1회 표시 키.
 */
export function classifyGateSuccess(data, requestId, locale) {
  const source = data && typeof data === "object" ? data : {};
  const consume = nested(source, "consume");
  const grant = nested(source, "accessGrant");
  const pricing = nested(source, "pricing");
  const method = upper(source.accessMethod || consume.accessMethod || consume.paymentMethod || grant.accessMethod);
  const mode = upper(source.paymentMode || consume.paymentMode || consume.paymentMethod || grant.paymentMode || grant.paymentMethod);
  const currency = upper(source.currency || consume.currency || pricing.currency || grant.currency);
  const accessType = text(source.accessType || consume.accessType || consume.transactionType || grant.accessType).toLowerCase();
  const signal = `${accessType}|${method}|${mode}|${currency}`.toLowerCase();
  const pass = Boolean(source.freeBySubscription === true || method === "PASS" || method === "FAMILY"
    || signal.includes("family") || signal.includes("membership_pass"));
  const monthly = /membership_credit|monthly_credit|moonlight_stone/.test(signal);
  const alreadyGranted = accessType === "already_unlocked";
  const transactionId = text(consume.transactionId || consume._id || "");
  return {
    ok: true,
    code: pass ? "PASS_FREE" : monthly ? "MOONLIGHT_STONE" : "OK",
    message: coinGateParityText(locale, "paymentComplete"),
    pass, monthly, alreadyGranted, transactionId,
    welcome: !alreadyGranted,
    welcomeId: text(requestId || transactionId),
  };
}

/** 확인 오버레이 1회 표시 판정(useCoinGate showConfirmedAccess): 영냥이·/checkout 경로와 빈 id 는 띄우지 않는다. */
export function paidWelcomeKey(requestId, pathname) {
  const id = text(requestId);
  const path = String(pathname || "");
  if (!id || path.startsWith("/yeongnyangi") || path.startsWith("/checkout")) return "";
  return `cdPaidWelcome:${id}`;
}
