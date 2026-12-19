// FLOW_V2 결제 시트(STEP 5a, 2026-12-19 승인) 순수 상태 모듈. React·window 를 쓰지 않는다.
// 표시 판단(혜택 한 줄·옵션 목록·최종 금액·결제수단 행)과 실행 계획(어떤 함수를 어떤 순서로 부를지)만 만든다.
// 🔴 실제 차감·금액 확정은 서버(runPaidAccessGate → 결제창 정본)가 한다. 이 모듈은 결제 요청을 만들지 않는다.
// 🔴 시트를 여는 것만으로는 실행 단계가 없다(planSheetOpen 은 빈 배열). 결제는 [결제하기] 버튼 한 곳에서만.

export const RECENT_PAY_METHOD_KEY = 'cd:flowv2:recent-pay-method';
export const MAX_VISIBLE_PAY_METHODS = 4;
export const MIN_DIRECT_PAYABLE_KRW = 1000;
export const SHEET_FAILURE_MESSAGE = '결제가 완료되지 않았어요. 다시 시도해 주세요';

/** [변경] 목록의 선택지. pass-store=이용권으로 구매, direct=단건 결제, monthly=월정석, pass-check=서버 이용권 확인. */
export const SHEET_OPTION_IDS = Object.freeze(['pass-store', 'direct', 'monthly', 'pass-check']);

const won = (value) => `${Math.max(0, Math.round(Number(value) || 0)).toLocaleString('ko-KR')}원`;
export const formatSheetWon = won;

/**
 * 월정석 부분 할인 견적. 서버 calculateMoonstoneDiscount 와 같은 식(단가 = 정가/전액 월정석 수, 잔액 ≥ 1,000원).
 * 정수로 떨어지지 않거나 쓸 수 있는 개수가 0 이면 null.
 */
export function quoteMoonstoneDiscount({ listPriceKRW, membershipCreditCost, balance }) {
  const price = Number(listPriceKRW), cost = Number(membershipCreditCost), owned = Math.floor(Number(balance) || 0);
  if (!Number.isSafeInteger(price) || !Number.isSafeInteger(cost) || cost < 1 || price < MIN_DIRECT_PAYABLE_KRW) return null;
  const unit = price / cost;
  const max = Math.floor((price - MIN_DIRECT_PAYABLE_KRW) / unit);
  const quantity = Math.min(owned, max);
  if (!(quantity > 0)) return null;
  const discountKRW = quantity * unit, payableKRW = price - discountKRW;
  if (!Number.isSafeInteger(discountKRW) || !Number.isSafeInteger(payableKRW) || payableKRW < MIN_DIRECT_PAYABLE_KRW) return null;
  return { quantity, discountKRW, payableKRW };
}

/**
 * 시트 모델. 정책(getPaidFeaturePaymentPolicy·서버 가격의 passExcluded/monthlyExcluded)과 서버 적격성으로
 * 옵션 목록과 자동 선택 하나를 정한다.
 * @param {{
 *   listPriceKRW: number, membershipCreditCost: number,
 *   policy: { directOnly?: boolean, passExcluded?: boolean, monthlyExcluded?: boolean, discountAllowed?: boolean },
 *   eligibility?: { passHasActive?: boolean, passCanUse?: boolean, monthlyCanUse?: boolean, monthlyBalance?: number } | null,
 *   signedIn?: boolean, native?: boolean, ios?: boolean,
 * }} input
 */
export function resolveSheetModel(input) {
  const policy = input.policy || {};
  const eligibility = input.eligibility || {};
  const passAllowed = !policy.directOnly && !policy.passExcluded;
  const monthlyAllowed = !policy.directOnly && !policy.monthlyExcluded;
  const passUsable = passAllowed && eligibility.passCanUse === true;
  const monthlyFull = monthlyAllowed && eligibility.monthlyCanUse === true;
  const discount = monthlyAllowed && policy.discountAllowed && !input.native
    ? quoteMoonstoneDiscount({ listPriceKRW: input.listPriceKRW, membershipCreditCost: input.membershipCreditCost, balance: eligibility.monthlyBalance })
    : null;
  const options = [
    { id: 'pass-store', allowed: passAllowed, enabled: passUsable },
    { id: 'direct', allowed: true, enabled: true },
    { id: 'monthly', allowed: monthlyAllowed, enabled: monthlyFull || Boolean(discount) },
    // 로컬 스냅샷이 없는 보유자를 카드로 밀지 않도록 서버 판정 항목을 늘 둔다(이용권이 허용된 상품만).
    { id: 'pass-check', allowed: passAllowed && input.signedIn !== false, enabled: passAllowed && input.signedIn !== false },
  ].filter((option) => option.allowed);
  const auto = passUsable ? 'pass-store' : discount ? 'monthly-discount' : 'direct';
  return { options, auto, discount, monthlyFull, passUsable, native: Boolean(input.native), ios: Boolean(input.ios), listPriceKRW: Number(input.listPriceKRW) || 0 };
}

/** [변경] 목록의 '월정석' 라디오가 가리키는 실제 선택(전액 가능하면 전액, 아니면 부분 할인). */
export function monthlySelectionFor(model) {
  return model.monthlyFull ? 'monthly' : model.discount ? 'monthly-discount' : '';
}

/** 라디오 id → 선택. 비활성 옵션이면 빈 문자열. */
export function selectionForOption(model, optionId) {
  const option = model.options.find((item) => item.id === optionId);
  if (!option || !option.enabled) return '';
  if (optionId === 'monthly') return monthlySelectionFor(model);
  return optionId;
}

/** 선택 → 라디오 id(월정석 두 형태는 같은 라디오). */
export function optionForSelection(selection) {
  return selection === 'monthly-discount' ? 'monthly' : selection;
}

/**
 * 선택 하나의 견적: 결제 모드, 혜택 한 줄, 최종 금액, 결제수단 행 노출, 버튼 문구.
 * finalKRW 가 null 이면 서버가 정한다(이용권 확인).
 */
export function quoteSelection(model, selection) {
  const price = model.listPriceKRW;
  const base = { selection, moonstoneQuantity: 0, benefit: null, disablePassFirst: true };
  let quote;
  if (selection === 'pass-store') {
    quote = { ...base, paymentMode: 'MEMBERSHIP_PASS', allowedPaymentModes: ['pass'], disablePassFirst: false, finalKRW: 0,
      benefit: { kind: 'pass', label: `보유 이용권 사용 −${won(price)}`, amountKRW: price } };
  } else if (selection === 'pass-check') {
    quote = { ...base, paymentMode: 'MEMBERSHIP_PASS', allowedPaymentModes: ['pass'], disablePassFirst: false, finalKRW: null,
      benefit: { kind: 'pass-check', label: '보유 이용권을 서버에서 확인해요', amountKRW: 0 } };
  } else if (selection === 'monthly') {
    quote = { ...base, paymentMode: 'MOONLIGHT_STONE', allowedPaymentModes: ['monthly'], finalKRW: 0,
      benefit: { kind: 'monthly', label: `월정석 사용 −${won(price)}`, amountKRW: price } };
  } else if (selection === 'monthly-discount' && model.discount) {
    quote = { ...base, paymentMode: 'DIRECT_KRW', allowedPaymentModes: ['direct'], moonstoneQuantity: model.discount.quantity,
      finalKRW: model.discount.payableKRW,
      benefit: { kind: 'monthly-discount', label: `월정석 할인 −${won(model.discount.discountKRW)}`, amountKRW: model.discount.discountKRW } };
  } else {
    quote = { ...base, selection: 'direct', paymentMode: 'DIRECT_KRW', allowedPaymentModes: ['direct'], finalKRW: price };
  }
  const isDirect = quote.paymentMode === 'DIRECT_KRW';
  // 수단 행: 웹 단건(최종 > 0)에서만. 앱은 Play 결제라 수단을 고르지 않는다.
  quote.showMethods = isDirect && !model.native && quote.finalKRW > 0;
  quote.showConsent = isDirect && !model.native && quote.finalKRW > 0;
  quote.blocked = model.ios && isDirect;
  quote.buttonLabel = quote.blocked ? '' : quote.finalKRW === 0 ? '바로 보기'
    : quote.finalKRW === null ? '이용권 확인하고 보기'
      : model.native ? 'Google Play로 결제하기' : `${won(quote.finalKRW)} 결제하기`;
  return quote;
}

/**
 * 결제수단 행. DIRECT_PAY_METHOD_ORDER 중 활성만, 최대 4개. 최근 수단이 활성이면 기본 선택이고 보이게 둔다.
 * 최근 값이 표에 없거나 비활성이면 무시한다.
 */
export function resolvePayMethods({ order, isEnabled, recent, fallback, max = MAX_VISIBLE_PAY_METHODS }) {
  const enabled = (Array.isArray(order) ? order : []).filter((id) => isEnabled(id));
  const visible = enabled.slice(0, max);
  const remembered = typeof recent === 'string' && enabled.includes(recent.toUpperCase()) ? recent.toUpperCase() : '';
  if (remembered && !visible.includes(remembered)) visible[visible.length - 1] = remembered;
  const selected = remembered || (fallback && visible.includes(fallback) ? fallback : visible[0] || '');
  return { visible, selected };
}

/** 시트를 여는 것만으로는 아무것도 실행하지 않는다. */
export function planSheetOpen() {
  return [];
}

/** 닫기·취소·실패: 동의가 다음 결제창으로 새지 않게 지운다(TTL 슬롯 공유). */
export function planSheetClose() {
  return [{ call: 'setRefundConsentAgreed', args: [false] }];
}

/**
 * [결제하기] 한 번의 실행 계획. gate 는 기존 호출부가 넘기던 runPaidAccessGate 인자(요청 id·가격·재개)다.
 * 단건(웹): setSelectedDirectPayMethod(id) → setRefundConsentAgreed(true) → runPaidAccessGate(DIRECT_KRW).
 * 이용권·이용권 확인: runPaidAccessGate(MEMBERSHIP_PASS). 월정석: runPaidAccessGate(MOONLIGHT_STONE).
 * iOS 단건은 막는다(빈 계획 + blocked).
 */
export function planSheetPay({ quote, methodId, gate }) {
  if (!quote || quote.blocked) return { blocked: true, steps: [] };
  const args = {
    ...gate,
    paymentMode: quote.paymentMode,
    allowedPaymentModes: quote.allowedPaymentModes,
    moonstoneQuantity: quote.moonstoneQuantity,
    disablePassFirst: quote.disablePassFirst,
  };
  const steps = [];
  if (quote.paymentMode === 'DIRECT_KRW' && quote.showMethods) {
    if (!methodId) return { blocked: true, steps: [] };
    steps.push({ call: 'setSelectedDirectPayMethod', args: [methodId] });
  }
  if (quote.paymentMode === 'DIRECT_KRW' && quote.showConsent) steps.push({ call: 'setRefundConsentAgreed', args: [true] });
  steps.push({ call: 'runPaidAccessGate', args: [args] });
  return { blocked: false, steps };
}

/**
 * 계획을 순서대로 실행한다. setSelectedDirectPayMethod 가 거절(빈 문자열)하면 게이트를 부르지 않고 멈춘다.
 * @returns {Promise<{ ok: boolean, aborted?: string, result?: unknown }>}
 */
export async function executeSheetPlan(steps, impl) {
  let result;
  for (const step of steps) {
    const fn = impl[step.call];
    if (typeof fn !== 'function') return { ok: false, aborted: `missing:${step.call}` };
    result = await fn(...step.args);
    if (step.call === 'setSelectedDirectPayMethod' && !result) return { ok: false, aborted: 'pay-method-unavailable' };
  }
  return { ok: true, result };
}
