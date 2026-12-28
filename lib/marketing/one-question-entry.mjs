// Public entry only. Prices and availability come from the server catalog.
// 2026-12-28 사용자 결정: 한 질문 상담은 연이의 상품이다. 영냥이 단건은 고등어부터다.
export const ONE_QUESTION_HREF = '/fortune-chat/question/';
const DOMAINS = ['saju', 'ziwei', 'vedic', 'astrology', 'sukuyo', 'tarot'];

/** 고른 체계가 있으면 그 체계로 연다. 융합·모르는 값은 주소에 싣지 않아 사주로 열린다. */
export function oneQuestionHref(domain) {
  return DOMAINS.includes(domain) ? `${ONE_QUESTION_HREF}?domain=${domain}` : ONE_QUESTION_HREF;
}

// 상품을 고른 주소와 결제창에서 돌아온 주소(app/_lib/payment-return-document.ts)는 영냥이 화면이 그대로 이어받는다.
const KEEP_PARAMS = ['product', 'fish', 'portone_redirect', 'paid_pass_resume', 'paymentId', 'payment_id', 'imp_uid'];

/** 카카오 등으로 이미 나간 영냥이 한 질문 주소의 새 도착지. 옮길 주소가 아니면 null. */
export function legacyOneQuestionTarget(search) {
  const params = new URLSearchParams(search);
  if (params.get('flow') !== 'question' || params.get('oneQuestion') !== '1' || KEEP_PARAMS.some(name => params.has(name))) return null;
  return oneQuestionHref(params.get('domain'));
}

export function matchesOneQuestion(term) {
  return /^(?:한질문(?:상담)?|질문(?:하기|상담)?|고민상담|짧은상담|카(?:카오)?톡(?:상담)?|카카오톡으로받기)$/.test(term.replace(/\s/g, ''));
}
