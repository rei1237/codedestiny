'use client';

// FLOW_V2 한 장 결제 시트(STEP 5a 파일럿: 영냥이 사주 결제창, 2026-12-19 승인 "영냥이 사주부터 권장안대로").
// 주문 한 줄 · 정가 · 자동 혜택 한 줄([변경]으로 이용권으로 구매/단건 결제/월정석 + 이용권 확인) · 최종 금액 ·
// 결제수단 행 · 환불 동의 한 줄 · [결제하기] 버튼. 판단은 payment-sheet-state.mjs(순수 모듈)가 한다.
// 🔴 시트를 여는 것만으로는 checkout POST·게이트 호출·잔량 조회가 없다. 결제는 [결제하기] 한 곳에서만.
// 🔴 결제는 runPaidAccessGate 호출만 한다(PG·결제 API 직접 호출 금지). 단건 순서:
//    setSelectedDirectPayMethod(id) → setRefundConsentAgreed(true) → runPaidAccessGate(단건 모드).
//    결제 모드 값은 payment-sheet-state.mjs 의 선택 분기에서만 온다(이 파일에 리터럴 없음).
// 🔴 닫기·취소·실패 때 setRefundConsentAgreed(false) — 동의가 다음 결제창으로 새지 않게 한다.
// 🔴 이 컴포넌트를 import 하는 화면은 scripts/lib/flow-v2-sheet.mjs FLOW_V2_SHEET_CONSUMERS 에만 둔다(가드가 강제).
// 팩(영냥이 전용, STEP 5b): packs.redeem 으로 주입된 기존 service-pack 경로만 부른다. 시트는 팩 API 를 모른다.
// 문구는 catalog 사전(catalog.sheet.*)에서 읽는다. ko 는 번들된 ko 사전, 다른 로케일은 useT('catalog').
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import checkoutEntry from '@/js/core/checkout-entry.js';
import {
  isIosAppRuntime, isMobileAppRuntime, rememberedPaymentStage, resolveSnapshotPassVerdict, runPaidAccessGate, type BillingCoinGateInput, type PaymentEligibility,
} from '@/app/_lib/billing-client';
import { isPortOneUserCancel, paymentFailureStageCopy, paymentStageForbidsRepay, readPaymentFailureStage, type PaymentFailureStage } from '@/app/_lib/payment-failure-stage';
import { PaymentCancelledNotice, PaymentHost, paymentHostStep } from '@/app/components/common/PaymentCancelledNotice';
import koCatalog from '@/public/i18n/ko/catalog.json';
import { useLocale, useT } from '@/lib/i18n/useT';
import { interpolate } from '@/lib/i18n/dictionary';
import { resolveServerFeaturePricing, type ServerFeaturePricing } from '@/lib/payment/server-feature-pricing';
import { getPaidFeaturePaymentPolicy } from '@/worker/lib/paid-feature-registry.js';
import {
  RECENT_PAY_METHOD_KEY, SHEET_FAILURE_KEY, executeSheetPlan, optionForSelection, planSheetClose, planSheetFailure,
  planSheetOpen, planSheetPay, quoteSelection, resolvePayMethods, resolveSheetModel, selectionForOption,
  SHEET_PACK_PREFIX, type EventMoonstones, type SheetCopyRef, type SheetOptionId, type SheetPackInput, type SheetSelection,
} from './payment-sheet-state';
import styles from './payment-sheet.module.css';

type GateResult = Awaited<ReturnType<typeof runPaidAccessGate>>;
/** 시트가 사용자의 선택으로 정하는 게이트 인자. 페이지는 이 값을 넘기지 못한다(타입에서 뺀다). */
type SheetDecidedGateKeys = 'paymentMode' | 'allowedPaymentModes' | 'moonstoneQuantity' | 'moonstoneSource' | 'expectedPayableKRW' | 'disablePassFirst';
/**
 * 기존 호출부가 runPaidAccessGate 에 넘기던 인자 그대로(요청 id·가격·재개·categoryKey·productId·requireRecordedPass 등).
 * 결제 모드 관련 값만 시트가 정한다.
 */
export type PaymentSheetGateArgs = Omit<BillingCoinGateInput, SheetDecidedGateKeys> & {
  featureKey: string; reason: string; requestId: string;
};
/** 영냥이 팩 주입. redeem 은 기존 quoteServicePack → consumeServicePack 경로를 감싼 호출부 함수다. */
export type PaymentSheetPacks = {
  items: SheetPackInput[];
  /** 'done' 이면 호출부가 이동 중이고, 아니면 시트에 보일 안내(빈 문자열 가능). */
  redeem: (gate: PaymentSheetGateArgs, entitlementId: string) => Promise<'done' | string>;
};

const KO_SHEET = koCatalog.catalog.sheet;
export type SheetCopyKey = keyof typeof KO_SHEET;
function useSheetCopy() {
  const locale = useLocale();
  const translate = useT('catalog');
  return useCallback((key: SheetCopyKey, vars?: Record<string, unknown>) => (locale === 'ko'
    ? interpolate(KO_SHEET[key], vars) : translate(`catalog.sheet.${key}`, vars)), [locale, translate]);
}
type SheetT = ReturnType<typeof useSheetCopy>;
/** 원 단위 금액 표시(catalog.sheet.won). 숫자 구분은 기존 표시와 같게 ko-KR. */
function sheetWon(t: SheetT, value: number) {
  return t('won', { amount: Math.max(0, Math.round(Number(value) || 0)).toLocaleString('ko-KR') });
}
/** 상태 모듈이 돌려준 문구 키 + 치환값을 번역한다. amount 는 원 금액, 다른 숫자는 자릿수 구분만. */
function sheetText(t: SheetT, ref: SheetCopyRef) {
  const vars: Record<string, string> = {};
  for (const [name, value] of Object.entries(ref.vars || {})) {
    vars[name] = name === 'amount' ? sheetWon(t, Number(value)) : typeof value === 'number' ? value.toLocaleString('ko-KR') : String(value);
  }
  return t(ref.key as SheetCopyKey, vars);
}
/**
 * " · " 로 이어진 혜택 문구를 구절 단위로 묶는다. 각 구절은 inline-block 이라 좁은 화면(360px)에서
 * 줄이 바뀌어도 "사용 후 1회"의 "1회"처럼 한 단어만 다음 줄로 떨어지지 않고 구절째 넘어간다. 글자는 그대로다.
 */
function keepPhrases(text: string) {
  const parts = text.split(' · ');
  if (parts.length < 2) return text;
  return parts.map((part, index) => <Fragment key={index}>{index > 0 ? ' ' : ''}<span className={styles.phrase}>{index < parts.length - 1 ? `${part} ·` : part}</span></Fragment>);
}

export type PaymentSheetProps = {
  open: boolean;
  onClose: () => void;
  productName: string;
  tierName: string;
  pricing: ServerFeaturePricing;
  eligibility: PaymentEligibility | null;
  /**
   * 꿀꿀 상품용 로컬 스냅샷 판정(서버 조회 없음, 금지 ②). 주면 eligibility 대신 쓰고 월정석 잔량은 '모름'으로 둔다.
   * 서버 판정은 [변경]의 '이용권 확인' 항목과 [결제하기] 뒤 게이트에서만 한다.
   */
  snapshotEligibility?: { passCanUse: boolean } | null;
  /** 영냥이 이용권 팩. 꿀꿀 상품은 넘기지 않는다. */
  packs?: PaymentSheetPacks;
  /** 영냥이 웹 원화 주문 전용. 읽기 조회는 결제 시트 밖의 기존 영냥이 결제 화면에서 한다. */
  eventMoonstones?: EventMoonstones | null;
  signedIn: boolean;
  shopHref?: string;
  /** 결제 결과를 모를 때(5·6단계) 먼저 확인할 보관함. 기본은 꿀꿀운세 보관함. */
  libraryHref?: string;
  /** 결제 직전 준비(상담 레코드 확인 등). null 이면 호출부가 이미 이동했거나 멈춘 것이다. */
  prepare: (paymentMode: string) => Promise<PaymentSheetGateArgs | null>;
  /** 게이트 결과 처리. 'done' 이면 호출부가 이동 중이고, 아니면 시트에 보일 추가 안내(빈 문자열 가능). */
  onGateResult: (result: GateResult) => 'done' | string;
};

const OPTION_LABEL_KEY: Record<'pass-store' | 'direct' | 'monthly' | 'event-discount' | 'pass-check', SheetCopyKey> = {
  'pass-store': 'optionPass', direct: 'optionDirect', monthly: 'optionMonthly', 'event-discount': 'optionEvent', 'pass-check': 'optionPassCheck',
};

function readRecentPayMethod() {
  try { return window.localStorage.getItem(RECENT_PAY_METHOD_KEY); } catch { return null; }
}
function saveRecentPayMethod(id: string) {
  try { window.localStorage.setItem(RECENT_PAY_METHOD_KEY, id); } catch { /* 표시 선호일 뿐이다. */ }
}
function closeConsent() {
  void executeSheetPlan(planSheetClose(), { setRefundConsentAgreed: checkoutEntry.setRefundConsentAgreed });
}
/** 시트 안 결제 실패·취소: 동의를 지우고 같은 요청의 공용 결제 확인 오버레이를 닫아 시트만 남긴다(planSheetFailure). */
function failSheet(requestId: string) {
  void executeSheetPlan(planSheetFailure(requestId), {
    setRefundConsentAgreed: checkoutEntry.setRefundConsentAgreed, closeGateOverlay: closeGateCheckOverlay,
  });
}

export default function PaymentSheet(props: PaymentSheetProps) {
  const { open, pricing, eligibility, snapshotEligibility, signedIn } = props;
  const t = useSheetCopy();
  const packItems = props.packs?.items;
  const [native, setNative] = useState(false), [ios, setIos] = useState(false);
  useEffect(() => { const app = isMobileAppRuntime(); setNative(app); setIos(app && isIosAppRuntime()); }, []);
  const policy = getPaidFeaturePaymentPolicy(pricing.featureKey);
  const methods = useMemo(() => resolvePayMethods({
    order: checkoutEntry.DIRECT_PAY_METHOD_ORDER, isEnabled: (id) => checkoutEntry.isDirectPayMethodEnabled(id),
    recent: open ? readRecentPayMethod() : null, fallback: checkoutEntry.DEFAULT_DIRECT_PAY_METHOD,
  }), [open]);
  const krwMethod = methods.visible.find(id => id !== 'PAYPAL');
  const model = useMemo(() => resolveSheetModel({
    listPriceKRW: pricing.amountKRW,
    membershipCreditCost: pricing.membershipCreditCost,
    policy: {
      directOnly: policy.directOnly, passExcluded: pricing.passExcluded, monthlyExcluded: pricing.monthlyExcluded,
      discountAllowed: pricing.monthlyCreditMultiplier === 1 && pricing.featureKey.startsWith('yeongnyangi-'),
    },
    eligibility: snapshotEligibility ? { passCanUse: snapshotEligibility.passCanUse === true, monthlyKnown: false }
      : eligibility ? {
        passHasActive: eligibility.pass.hasActivePass, passCanUse: eligibility.pass.canUse,
        monthlyCanUse: eligibility.monthly.canUse, monthlyBalance: eligibility.monthly.balance,
      } : null,
    packs: packItems || null,
    eventMoonstones: krwMethod ? props.eventMoonstones : null,
    signedIn, native, ios,
  }), [pricing, policy.directOnly, eligibility, snapshotEligibility, packItems, signedIn, native, ios, krwMethod, props.eventMoonstones]);
  const [selection, setSelection] = useState<SheetSelection>(model.auto);
  const [changing, setChanging] = useState(false);
  const [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  // 2026-12-19: 결제가 끝나지 않은 이유(취소·거절·확인 필요). 있으면 일반 실패 문구 대신 단계 문구를 쓴다.
  const locale = useLocale();
  const [stage, setStage] = useState<PaymentFailureStage | null>(null);
  const [methodId, setMethodId] = useState(methods.selected);
  const lock = useRef(false), title = useRef<HTMLHeadingElement>(null);

  // 열 때: 자동 선택으로 되돌리고 포커스만 옮긴다. 실행 단계는 없다(planSheetOpen 은 빈 배열).
  useEffect(() => {
    if (!open) return;
    void executeSheetPlan(planSheetOpen(), {});
    setSelection(model.auto); setChanging(false); setMessage(''); setStage(null); setMethodId(methods.selected);
    title.current?.focus({ preventScroll: true });
  }, [open, model.auto, methods.selected]);
  // 열린 시트가 닫히거나(호출부가 open=false — 결제 성공 뒤 포함) 사라지면(이동·언마운트) 동의를 지운다.
  useEffect(() => { if (open) return () => closeConsent(); }, [open]);

  if (!open) return null;
  const quote = quoteSelection(model, selection);
  const failure = t(SHEET_FAILURE_KEY);
  const event = model.eventMoonstones;
  const usingEvent = selection === 'event-discount';
  const visibleMethods = usingEvent ? methods.visible.filter(id => id !== 'PAYPAL') : methods.visible;

  function close() {
    if (busy) return;
    closeConsent();
    props.onClose();
  }
  function choose(optionId: SheetOptionId) {
    const next = selectionForOption(model, optionId);
    if (!next) return;
    setSelection(next);
    if (next === 'event-discount' && methodId === 'PAYPAL') setMethodId(krwMethod || '');
    // 5·6단계(결제됐거나 결과를 모름)는 옵션을 바꿔도 안내를 지우지 않는다 — 다시 결제하지 않게.
    if (!paymentStageForbidsRepay(stage)) { setMessage(''); setStage(null); }
  }
  function showStage(next: PaymentFailureStage, reason = '') {
    const copy = paymentFailureStageCopy(next, locale);
    // 3단계는 PG 사유가 있으면 쉬운 말로 덧붙인다(한국어 화면에서 한국어 사유일 때만).
    const pgReason = next === 'declined' ? (reason.match(/\(([^()]{1,80})\)\s*$/) || [])[1] || '' : '';
    const extra = pgReason && /[가-힣]/.test(pgReason) && String(locale || 'ko').startsWith('ko') ? `\n(${pgReason})` : '';
    setStage(next); setMessage(`${copy.title}\n${copy.message}${extra}`);
  }
  async function pay() {
    if (lock.current || busy || quote.blocked || paymentStageForbidsRepay(stage)) return;
    if (usingEvent && !(Date.parse(event?.expiresAt || '') > Date.now())) { setMessage(t('eventUnavailable')); return; }
    lock.current = true; setBusy(true); setMessage(''); setStage(null);
    let gateRequestId = '';
    try {
      const gate = await props.prepare(quote.paymentMode);
      if (!gate) return;
      gateRequestId = gate.requestId;
      const plan = planSheetPay({ quote, methodId, gate });
      if (plan.blocked) { setMessage(quote.packId ? failure : t('methodRequired')); return; }
      if (quote.showMethods && methodId) saveRecentPayMethod(methodId);
      const packRedeem = props.packs?.redeem;
      const run = await executeSheetPlan(plan.steps, {
        setSelectedDirectPayMethod: checkoutEntry.setSelectedDirectPayMethod,
        setRefundConsentAgreed: checkoutEntry.setRefundConsentAgreed,
        ...(packRedeem ? { redeemServicePack: (args: PaymentSheetGateArgs, id: string) => packRedeem(args, id) } : {}),
        runPaidAccessGate,
      });
      if (!run.ok) { failSheet(gateRequestId); setMessage(failure); return; }
      const outcome = quote.packId ? String(run.result ?? '') : props.onGateResult(run.result as GateResult);
      if (outcome === 'done') return;
      failSheet(gateRequestId);
      const gateResult = quote.packId ? null : run.result as GateResult;
      const failedStage = quote.packId ? null : rememberedPaymentStage(gate.requestId)
        || (isPortOneUserCancel({ code: gateResult?.error?.code, message: gateResult?.error?.message }) ? 'cancelled' : null);
      if (failedStage) { showStage(failedStage, String(gateResult?.error?.message || '')); return; }
      setMessage(outcome ? `${failure}\n${outcome}` : failure);
    } catch (error) {
      failSheet(gateRequestId);
      const failedStage = readPaymentFailureStage(error) || rememberedPaymentStage(gateRequestId);
      if (failedStage) { showStage(failedStage); return; }
      setMessage(error instanceof Error && /[가-힣]/.test(error.message) ? error.message : failure);
    } finally {
      lock.current = false; setBusy(false);
    }
  }

  const priceText = native ? (ios ? t('iosPrice') : t('playPrice')) : sheetWon(t, model.listPriceKRW);
  const finalText = quote.finalKRW === null ? (quote.selection === 'monthly' ? t('finalByServerMonthly') : t('finalByServer'))
    : native && quote.finalKRW > 0 ? t('playPrice') : sheetWon(t, quote.finalKRW);
  const currentOption = optionForSelection(quote.selection);
  const isCat = props.libraryHref === '/records/?source=yeongnyangi';
  const optionLabel = (id: SheetOptionId) => id.startsWith(SHEET_PACK_PREFIX)
    ? model.packs.find(pack => `${SHEET_PACK_PREFIX}${pack.id}` === id)?.label || ''
    : t(OPTION_LABEL_KEY[id as keyof typeof OPTION_LABEL_KEY]);
  const optionNote = (id: SheetOptionId, enabled: boolean) => {
    if (id.startsWith(SHEET_PACK_PREFIX)) {
      const pack = model.packs.find(item => `${SHEET_PACK_PREFIX}${item.id}` === id);
      return pack?.usable ? t('packNote', { count: pack.remainingUses.toLocaleString('ko-KR') }) : t('packUnavailableNote');
    }
    if (id === 'pass-store') return enabled ? t('passUsableNote') : t('passUnavailableNote');
    if (id === 'direct') return t('directNote');
    if (id === 'event-discount' && event) return event.discount
      ? t('eventNote', { balance: event.balance.toLocaleString('ko-KR'), count: event.discount.quantity.toLocaleString('ko-KR'), amount: sheetWon(t, event.discount.discountKRW) })
      : t('eventUnavailable');
    if (id === 'monthly') return model.monthlyUnknown ? t('monthlyServerNote') : model.monthlyFull ? t('monthlyFullNote') : model.discount
      ? t('monthlyDiscountNote', { count: model.discount.quantity.toLocaleString('ko-KR'), amount: sheetWon(t, model.discount.discountKRW) })
      : t('monthlyUnavailableNote');
    return t('passCheckNote');
  };

  return <div className={styles.backdrop} onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="fv-sheet-title" data-flow-v2-sheet=""
      onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } }}>
      {stage === 'cancelled' ? (
        <PaymentCancelledNotice locale={locale} titleId="fv-sheet-title" onClose={close}
          closeLabel={t('close')} yeongnyangi={isCat} />
      ) : <>
      <div className={styles.head}>
        <h2 id="fv-sheet-title" ref={title} tabIndex={-1}>{t('title')}</h2>
        <button type="button" className={styles.close} onClick={close} disabled={busy} aria-label={t('close')}>×</button>
      </div>
      <div className={styles.body}>
        <PaymentHost locale={locale} yeongnyangi={isCat} compact
          step={paymentHostStep(busy ? "paymentPreparing" : "readyToPay", stage)} />
        <p className={styles.order} data-flow-v2-order="">{props.productName}{props.tierName ? ` · ${props.tierName}` : ''}</p>
        <dl className={styles.lines}>
          <div><dt>{t('listPrice')}</dt><dd>{priceText}</dd></div>
          <div className={styles.benefit}>
            <dt>{t('benefit')}</dt>
            <dd data-flow-v2-benefit={quote.benefit?.kind || 'none'}>{quote.benefit ? keepPhrases(sheetText(t, quote.benefit)) : t('noBenefit')}</dd>
            <button type="button" className={styles.change} aria-expanded={changing} aria-controls="fv-sheet-options"
              onClick={() => setChanging(value => !value)} disabled={busy}>{t('change')}</button>
          </div>
        </dl>
        {event?.discount && !changing && !usingEvent && <p className={styles.consent}>{t('eventHint', { amount: sheetWon(t, event.discount.discountKRW) })}</p>}
        {changing && <fieldset id="fv-sheet-options" className={styles.options} disabled={busy}>
          <legend>{t('optionsLegend')}</legend>
          {model.options.map(option => <label key={option.id} className={styles.option} data-flow-v2-option={option.id}>
            <input type="radio" name="fv-sheet-option" checked={currentOption === option.id} disabled={!option.enabled}
              onChange={() => choose(option.id)} />
            <span>
              <strong>{optionLabel(option.id)}{option.id === 'monthly' && event && eligibility ? t('balanceSuffix', { count: eligibility.monthly.balance.toLocaleString('ko-KR') }) : ''}</strong>
              <small>{optionNote(option.id, option.enabled)}</small>
              {option.id === 'pass-store' && !option.enabled && props.shopHref && <a href={props.shopHref}>{t('passShop')}</a>}
            </span>
          </label>)}
        </fieldset>}
        <div className={styles.total}><span>{t('finalAmount')}</span><strong data-flow-v2-final="" aria-live="polite">{finalText}</strong></div>
        {quote.showMethods && <fieldset className={styles.methods} disabled={busy}>
          <legend>{t('methodsLegend')}</legend>
          <div className={styles.methodRow}>
            {visibleMethods.map(id => <label key={id} className={styles.method} data-flow-v2-pay-method={id}>
              <input type="radio" name="fv-sheet-method" checked={methodId === id} onChange={() => setMethodId(id)} />
              <span>{checkoutEntry.directPayMethodLabel(id) || id}</span>
            </label>)}
          </div>
        </fieldset>}
        {quote.showConsent && <p className={styles.consent} data-flow-v2-consent="">
          {checkoutEntry.text('payment.directModal.legal.refundConsent', '단건 결제한 콘텐츠는 결제 완료 즉시 열리며, 열람이 시작된 뒤에는 환불·청약철회가 제한될 수 있음을 확인했습니다.')}
          {' '}<a href="/refund-policy/">{t('refundLink')}</a>
        </p>}
        {quote.blocked && <p className={styles.blocked} role="alert">{usingEvent ? t('eventUnavailable') : t('iosBlocked')}</p>}
        <p className={styles.message} role="status" aria-live="polite" data-payment-stage={stage || undefined}>{message}</p>
        {paymentStageForbidsRepay(stage) && <a className={styles.stageLink} href={props.libraryHref || '/records/'}>{paymentFailureStageCopy(stage as PaymentFailureStage, locale).action}</a>}
      </div>
      {!quote.blocked && <div className={styles.footer}>
        <button type="button" className={styles.pay} onClick={() => void pay()} disabled={busy || paymentStageForbidsRepay(stage)} data-flow-v2-pay="">
          {busy ? t('paying') : quote.button ? sheetText(t, quote.button) : ''}
        </button>
      </div>}
      </>}
    </div>
  </div>;
}

/**
 * 꿀꿀 상품 페이지용 다리(STEP 5b, payment-gating.md 시트 절 8번). 페이지가 기존 게이트를 부르던 자리에서
 * `await openPaymentSheet(같은 게이트 인자)` 로 바꾸면, 시트가 열리고 사용자가 [결제하기]를 누를 때 시트가
 * 그 인자 + 고른 결제 모드로 runPaidAccessGate 를 부른다. 돌려받는 값은 runPaidAccessGate 결과 그대로라
 * 페이지의 기존 후속 처리(성공·취소·로그인·실패 문구)를 그대로 쓴다.
 * - 시트를 여는 것만으로는 PG·checkout·서버 이용권 조회가 없다. 혜택 표시는 로컬 스냅샷 판정만(금지 ②).
 * - 성공·로그인 필요는 즉시 돌려준다. 다른 실패는 시트에 남겨 다시 고르게 하고, 사용자가 닫으면 마지막 실패
 *   (없으면 PAYMENT_CANCELLED)를 돌려준다.
 * - 시트는 document.body 로 포털한다(페이지 레이아웃과 무관하게 화면 하단에 뜬다).
 * - 열려 있던 이용권 확인 오버레이(beginPaidFeatureGateCheck)는 시트를 가리므로 닫는다. 결제 뒤에는 게이트가 다시 연다.
 * - 정책 가격을 못 찾는 featureKey 면 시트 없이 기존 게이트(결제창 정본)로 간다.
 */
export type PaymentSheetDisplay = { productName?: string; tierName?: string; signedIn?: boolean };
type SheetGateRequest = {
  gate: PaymentSheetGateArgs; display: PaymentSheetDisplay; pricing: ServerFeaturePricing; passCanUse: boolean;
  settle: (result: GateResult) => void; failure: GateResult | null;
};
const SHEET_LOGIN_CODES = new Set(['AUTH_REQUIRED', 'LOGIN_REQUIRED', 'UNAUTHORIZED']);

function cancelledGateResult(): GateResult {
  return { ok: false, status: 0, data: null, message: '', error: { code: 'PAYMENT_CANCELLED', message: '' }, raw: {} };
}
function positive(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
function closeGateCheckOverlay(requestId: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('cd:paid-feature-gate', { detail: { action: 'close', requestId } }));
}

export function usePaymentSheetGate() {
  const [request, setRequest] = useState<SheetGateRequest | null>(null);
  const live = useRef<SheetGateRequest | null>(null);
  const finish = useCallback((target: SheetGateRequest, result: GateResult) => {
    if (live.current !== target) return;
    live.current = null; setRequest(null); target.settle(result);
  }, []);
  // 페이지가 사라지면 기다리던 쪽을 취소로 풀어 준다.
  useEffect(() => () => { const current = live.current; live.current = null; current?.settle(cancelledGateResult()); }, []);
  const openPaymentSheet = useCallback((gate: PaymentSheetGateArgs, display: PaymentSheetDisplay = {}): Promise<GateResult> => {
    const base = resolveServerFeaturePricing({ featureKey: gate.featureKey });
    if (!base) return runPaidAccessGate(gate);
    const pricing: ServerFeaturePricing = {
      ...base,
      cost: positive(gate.cost ?? gate.coinPrice) ?? base.cost,
      amountKRW: positive(gate.amountKRW) ?? base.amountKRW,
      membershipCreditCost: positive(gate.membershipCreditCost) ?? base.membershipCreditCost,
    };
    const passCanUse = resolveSnapshotPassVerdict({ featureKey: gate.featureKey, cost: pricing.cost, amountKRW: pricing.amountKRW }).coversNow;
    closeGateCheckOverlay(gate.requestId);
    return new Promise<GateResult>((resolve) => {
      const previous = live.current;
      if (previous) { live.current = null; previous.settle(cancelledGateResult()); }
      const next: SheetGateRequest = { gate, display, pricing, passCanUse, settle: resolve, failure: null };
      live.current = next; setRequest(next);
    });
  }, []);
  // body 로 띄운다 — 상품 페이지의 transform·overflow 조상이 position:fixed 시트를 가두지 않게.
  const paymentSheet = request && typeof document !== 'undefined' ? createPortal(<PaymentSheet open onClose={() => finish(request, request.failure || cancelledGateResult())}
    productName={request.display.productName || request.gate.reason} tierName={request.display.tierName || ''} pricing={request.pricing}
    eligibility={null} snapshotEligibility={{ passCanUse: request.passCanUse }} signedIn={request.display.signedIn !== false}
    prepare={async () => (live.current === request ? request.gate : null)}
    onGateResult={(result) => {
      if (live.current !== request) return 'done';
      const code = String(result.error?.code || '').toUpperCase();
      if (result.ok || result.status === 401 || SHEET_LOGIN_CODES.has(code)) { finish(request, result); return 'done'; }
      request.failure = result;
      return result.error?.message || result.message || '';
    }} />, document.body) : null;
  return { openPaymentSheet, paymentSheet };
}
