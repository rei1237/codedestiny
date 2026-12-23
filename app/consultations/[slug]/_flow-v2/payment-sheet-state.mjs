// FLOW_V2 결제 시트(STEP 5a, 2026-12-19 승인) 순수 상태 모듈. React·window 를 쓰지 않는다.
// 표시 판단(혜택 한 줄·옵션 목록·최종 금액·결제수단 행)과 실행 계획(어떤 함수를 어떤 순서로 부를지)만 만든다.
// 🔴 실제 차감·금액 확정은 서버(runPaidAccessGate → 결제창 정본)가 한다. 이 모듈은 결제 요청을 만들지 않는다.
// 🔴 시트를 여는 것만으로는 실행 단계가 없다(planSheetOpen 은 빈 배열). 결제는 [결제하기] 버튼 한 곳에서만.

export const RECENT_PAY_METHOD_KEY = 'cd:flowv2:recent-pay-method';
export const MAX_VISIBLE_PAY_METHODS = 4;
export const MIN_DIRECT_PAYABLE_KRW = 1000;
// 사용자에게 보이는 문구는 이 모듈에 두지 않는다(STEP 5b). 문구 키(catalog.sheet.*)와 치환값만 돌려주고 컴포넌트가 번역한다.
// 금액 치환값(amount)은 원 단위 숫자이고, 컴포넌트가 catalog.sheet.won 으로 표시한다.
export const SHEET_FAILURE_KEY = 'failure';

/** [변경] 목록의 선택지. pass-store=이용권으로 구매, direct=단건 결제, monthly=월정석, pass-check=서버 이용권 확인. */
export const SHEET_OPTION_IDS = Object.freeze(['pass-store', 'direct', 'monthly', 'pass-check']);

/**
 * 영냥이 이용권 팩(STEP 5b, 2026-12-19). 팩 항목 id 는 `pack:<entitlementId>` 이고, 팩 선택은 게이트를 부르지 않고
 * 호출부가 주입한 기존 service-pack 경로(quoteServicePack → consumeServicePack)만 부른다(payment-gating.md 조건 ③ 예외).
 * 꿀꿀 상품은 팩을 넘기지 않는다.
 */
export const SHEET_PACK_PREFIX = 'pack:';
export const SHEET_PACK_MODE = 'SERVICE_PACK';
const isPackSelection = (value) => typeof value === 'string' && value.startsWith(SHEET_PACK_PREFIX) && value.length > SHEET_PACK_PREFIX.length;

const krw = (value) => Math.max(0, Math.round(Number(value) || 0));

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

/** A missing or stale catalog entry must never silently turn into regular credit. */
export function eventMoonstonesFor({ pricing, wallet, exchange, now = Date.now() }) {
  const balance = wallet?.eventStoneBalance;
  if (!pricing || pricing.monthlyExcluded || pricing.monthlyCreditMultiplier !== 1
      || wallet?.eventStoneUnavailable || !Number.isSafeInteger(balance) || balance < 1) return null;
  const expiresAt = wallet.eventStoneExpiresAt;
  const offer = Array.isArray(exchange?.eventConsultations)
    ? exchange.eventConsultations.find((row) => row?.featureKey === pricing.featureKey) : null;
  const unavailable = { balance, expiresAt, discount: null };
  if (!offer || !Number.isSafeInteger(exchange.minimumPrice) || offer.price < exchange.minimumPrice
      || offer.price !== pricing.amountKRW || offer.stoneCost !== pricing.membershipCreditCost
      || !Number.isSafeInteger(offer.maxQuantity) || offer.maxQuantity < 1
      || !Number.isSafeInteger(offer.maxDiscountKRW) || offer.maxDiscountKRW !== offer.maxQuantity * (offer.price / offer.stoneCost)
      || !Number.isSafeInteger(exchange.maxPercent) || exchange.maxPercent <= 0 || exchange.maxPercent >= 100
      || offer.maxDiscountKRW > Math.floor(offer.price * exchange.maxPercent / 100)
      || !(Date.parse(expiresAt) > now)) return unavailable;
  const discount = quoteMoonstoneDiscount({
    listPriceKRW: offer.price, membershipCreditCost: offer.stoneCost, balance: Math.min(balance, offer.maxQuantity),
  });
  return { balance, expiresAt, discount };
}

/**
 * 시트 모델. 정책(getPaidFeaturePaymentPolicy·서버 가격의 passExcluded/monthlyExcluded)과 서버 적격성으로
 * 옵션 목록과 자동 선택 하나를 정한다.
 * @param {{
 *   listPriceKRW: number, membershipCreditCost: number,
 *   policy: { directOnly?: boolean, passExcluded?: boolean, monthlyExcluded?: boolean, discountAllowed?: boolean },
 *   eligibility?: { passHasActive?: boolean, passCanUse?: boolean, monthlyCanUse?: boolean, monthlyBalance?: number, monthlyKnown?: boolean } | null,
 *   eventMoonstones?: { balance: number, expiresAt: string, discount: ReturnType<typeof quoteMoonstoneDiscount> } | null,
 *   packs?: { id: string, label: string, remainingUses: number, available: boolean }[] | null,
 *   signedIn?: boolean, native?: boolean, ios?: boolean,
 * }} input
 * eligibility.monthlyKnown=false 는 월정석 잔량을 모르는 화면(꿀꿀 상품 — 진입 시 서버 조회 금지)이다.
 * 그때 월정석 항목은 고를 수 있고 잔량·차감은 [결제하기] 뒤 게이트(서버)가 판정한다. 자동 선택·부분 할인은 없다.
 */
export function resolveSheetModel(input) {
  const policy = input.policy || {};
  const eligibility = input.eligibility || {};
  const passAllowed = !policy.directOnly && !policy.passExcluded;
  const monthlyAllowed = !policy.directOnly && !policy.monthlyExcluded;
  const passUsable = passAllowed && eligibility.passCanUse === true;
  const monthlyUnknown = monthlyAllowed && eligibility.monthlyKnown === false;
  const monthlyFull = monthlyAllowed && !monthlyUnknown && eligibility.monthlyCanUse === true;
  const discount = monthlyAllowed && !monthlyUnknown && policy.discountAllowed && !input.native
    ? quoteMoonstoneDiscount({ listPriceKRW: input.listPriceKRW, membershipCreditCost: input.membershipCreditCost, balance: eligibility.monthlyBalance })
    : null;
  const eventMoonstones = monthlyAllowed && !monthlyUnknown && policy.discountAllowed && !input.native && input.signedIn
    ? input.eventMoonstones : null;
  // 팩: 기존 결제창과 같이 보유 팩을 모두 보이고, 남은 횟수가 있고 사용 가능한 것만 고를 수 있다.
  const packs = (Array.isArray(input.packs) ? input.packs : [])
    .filter((pack) => pack && typeof pack.id === 'string' && pack.id)
    .map((pack) => ({
      id: pack.id, label: String(pack.label || ''), remainingUses: Math.max(0, Math.floor(Number(pack.remainingUses) || 0)),
      usable: pack.available === true && Number(pack.remainingUses) > 0,
    }));
  const options = [
    ...packs.map((pack) => ({ id: `${SHEET_PACK_PREFIX}${pack.id}`, allowed: true, enabled: pack.usable })),
    { id: 'pass-store', allowed: passAllowed, enabled: passUsable },
    { id: 'direct', allowed: true, enabled: true },
    { id: 'monthly', allowed: monthlyAllowed, enabled: monthlyUnknown || monthlyFull || Boolean(discount) },
    { id: 'event-discount', allowed: Boolean(eventMoonstones), enabled: Boolean(eventMoonstones?.discount) },
    // 로컬 스냅샷이 없는 보유자를 카드로 밀지 않도록 서버 판정 항목을 늘 둔다(이용권이 허용된 상품만).
    { id: 'pass-check', allowed: passAllowed && input.signedIn !== false, enabled: passAllowed && input.signedIn !== false },
  ].filter((option) => option.allowed);
  // 자동 선택 우선순위: 팩(만료가 있으므로 먼저, checkout-method-order.ts defaultCheckoutMethod 와 같음) → 이용권 → 월정석 할인 → 단건.
  const firstPack = packs.find((pack) => pack.usable);
  const auto = firstPack ? `${SHEET_PACK_PREFIX}${firstPack.id}` : passUsable ? 'pass-store' : discount ? 'monthly-discount' : 'direct';
  return {
    options, auto, discount, eventMoonstones, monthlyFull, monthlyUnknown, passUsable, packs,
    native: Boolean(input.native), ios: Boolean(input.ios), listPriceKRW: Number(input.listPriceKRW) || 0,
  };
}

/** [변경] 목록의 '월정석' 라디오가 가리키는 실제 선택(전액 가능하면 전액, 아니면 부분 할인). */
export function monthlySelectionFor(model) {
  return model.monthlyFull || model.monthlyUnknown ? 'monthly' : model.discount ? 'monthly-discount' : '';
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
  const pack = isPackSelection(selection) ? (model.packs || []).find((item) => `${SHEET_PACK_PREFIX}${item.id}` === selection && item.usable) : null;
  if (pack) {
    quote = { ...base, paymentMode: SHEET_PACK_MODE, allowedPaymentModes: [], finalKRW: 0, packId: pack.id,
      benefit: { kind: 'pack', key: 'benefitPack', vars: { label: pack.label, remaining: pack.remainingUses - 1 }, amountKRW: price } };
  } else if (selection === 'monthly' && model.monthlyUnknown) {
    quote = { ...base, paymentMode: 'MOONLIGHT_STONE', allowedPaymentModes: ['monthly'], finalKRW: null,
      benefit: { kind: 'monthly', key: 'benefitMonthlyServer', vars: {}, amountKRW: 0 } };
  } else if (selection === 'pass-store') {
    quote = { ...base, paymentMode: 'MEMBERSHIP_PASS', allowedPaymentModes: ['pass'], disablePassFirst: false, finalKRW: 0,
      benefit: { kind: 'pass', key: 'benefitPass', vars: { amount: krw(price) }, amountKRW: price } };
  } else if (selection === 'pass-check') {
    quote = { ...base, paymentMode: 'MEMBERSHIP_PASS', allowedPaymentModes: ['pass'], disablePassFirst: false, finalKRW: null,
      benefit: { kind: 'pass-check', key: 'benefitPassCheck', vars: {}, amountKRW: 0 } };
  } else if (selection === 'monthly') {
    quote = { ...base, paymentMode: 'MOONLIGHT_STONE', allowedPaymentModes: ['monthly'], finalKRW: 0,
      benefit: { kind: 'monthly', key: 'benefitMonthly', vars: { amount: krw(price) }, amountKRW: price } };
  } else if (selection === 'event-discount') {
    const discount = model.eventMoonstones?.discount;
    // A lost event quote cannot authorize a full-price order.
    quote = { ...base, paymentMode: 'DIRECT_KRW', allowedPaymentModes: ['direct'],
      moonstoneQuantity: discount?.quantity ?? 0, finalKRW: discount?.payableKRW ?? null,
      benefit: discount ? { kind: 'event-discount', key: 'benefitEvent', vars: { amount: discount.discountKRW }, amountKRW: discount.discountKRW } : null };
  } else if (selection === 'monthly-discount' && model.discount) {
    quote = { ...base, paymentMode: 'DIRECT_KRW', allowedPaymentModes: ['direct'], moonstoneQuantity: model.discount.quantity,
      finalKRW: model.discount.payableKRW,
      benefit: { kind: 'monthly-discount', key: 'benefitMonthlyDiscount', vars: { amount: krw(model.discount.discountKRW) }, amountKRW: model.discount.discountKRW } };
  } else {
    quote = { ...base, selection: 'direct', paymentMode: 'DIRECT_KRW', allowedPaymentModes: ['direct'], finalKRW: price };
  }
  const isDirect = quote.paymentMode === 'DIRECT_KRW';
  // 수단 행: 웹 단건(최종 > 0)에서만. 앱은 Play 결제라 수단을 고르지 않는다.
  quote.showMethods = isDirect && !model.native && quote.finalKRW > 0;
  quote.showConsent = isDirect && !model.native && quote.finalKRW > 0;
  quote.blocked = (model.ios && isDirect) || (selection === 'event-discount' && !model.eventMoonstones?.discount);
  // 버튼 문구: 키 + 치환값. iOS 단건 차단이면 null(버튼 없음).
  quote.button = quote.blocked ? null : quote.finalKRW === 0 ? { key: 'buttonFree', vars: {} }
    : quote.finalKRW === null ? { key: quote.paymentMode === 'MOONLIGHT_STONE' ? 'buttonMonthlyServer' : 'buttonPassCheck', vars: {} }
      : model.native ? { key: 'buttonPlay', vars: {} } : { key: 'buttonPay', vars: { amount: krw(quote.finalKRW) } };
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
 * 시트 안 결제 실패·취소(2026-12-19): 동의를 지우고, 게이트가 같은 요청 id 로 띄운 공용 결제 확인 오버레이
 * (PaymentProcessingContext, z 2147483002)의 실패 상태를 닫는다 — 실패 안내·다시 시도·닫기는 시트 하나가 맡는다.
 * 요청 id 가 없으면 오버레이는 건드리지 않는다(다른 결제의 오버레이를 닫지 않게). 성공·로그인 이동은 이 계획을 쓰지 않는다.
 */
export function planSheetFailure(requestId) {
  const id = String(requestId || '').trim();
  return [...planSheetClose(), ...(id ? [{ call: 'closeGateOverlay', args: [id] }] : [])];
}

/**
 * [결제하기] 한 번의 실행 계획. gate 는 기존 호출부가 넘기던 runPaidAccessGate 인자(요청 id·가격·재개)다.
 * 단건(웹): setSelectedDirectPayMethod(id) → setRefundConsentAgreed(true) → runPaidAccessGate(DIRECT_KRW).
 * 이용권·이용권 확인: runPaidAccessGate(MEMBERSHIP_PASS). 월정석: runPaidAccessGate(MOONLIGHT_STONE).
 * iOS 단건은 막는다(빈 계획 + blocked).
 */
export function planSheetPay({ quote, methodId, gate }) {
  if (!quote || quote.blocked) return { blocked: true, steps: [] };
  // 팩: 게이트·수단·동의 없이 호출부가 주입한 기존 service-pack 경로 하나만 부른다.
  if (quote.paymentMode === SHEET_PACK_MODE) {
    if (!quote.packId) return { blocked: true, steps: [] };
    return { blocked: false, steps: [{ call: 'redeemServicePack', args: [gate, quote.packId] }] };
  }
  const event = quote.selection === 'event-discount';
  if (event && (!quote.moonstoneQuantity || !quote.finalKRW || /^paypal$/i.test(methodId))) return { blocked: true, steps: [] };
  const { moonstoneSource: _source, expectedPayableKRW: _expected, ...prepared } = gate;
  const args = {
    ...prepared,
    ...(event ? { moonstoneSource: 'event', expectedPayableKRW: quote.finalKRW } : {}),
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
