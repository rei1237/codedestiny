'use client';

// FLOW_V2 한 장 결제 시트(STEP 5a 파일럿: 영냥이 사주 결제창, 2026-12-19 승인 "영냥이 사주부터 권장안대로").
// 주문 한 줄 · 정가 · 자동 혜택 한 줄([변경]으로 이용권으로 구매/단건 결제/월정석 + 이용권 확인) · 최종 금액 ·
// 결제수단 행 · 환불 동의 한 줄 · [결제하기] 버튼. 판단은 payment-sheet-state.mjs(순수 모듈)가 한다.
// 🔴 시트를 여는 것만으로는 checkout POST·게이트 호출·잔량 조회가 없다. 결제는 [결제하기] 한 곳에서만.
// 🔴 결제는 runPaidAccessGate 호출만 한다(PG·결제 API 직접 호출 금지). 단건 순서:
//    setSelectedDirectPayMethod(id) → setRefundConsentAgreed(true) → runPaidAccessGate(단건 모드).
//    결제 모드 값은 payment-sheet-state.mjs 의 선택 분기에서만 온다(이 파일에 리터럴 없음).
// 🔴 닫기·취소·실패 때 setRefundConsentAgreed(false) — 동의가 다음 결제창으로 새지 않게 한다.
import { useEffect, useMemo, useRef, useState } from 'react';
import checkoutEntry from '@/js/core/checkout-entry.js';
import { isIosAppRuntime, isMobileAppRuntime, runPaidAccessGate, type PaymentEligibility } from '@/app/_lib/billing-client';
import type { ServerFeaturePricing } from '@/lib/payment/server-feature-pricing';
import { getPaidFeaturePaymentPolicy } from '@/worker/lib/paid-feature-registry.js';
import {
  RECENT_PAY_METHOD_KEY, SHEET_FAILURE_MESSAGE, executeSheetPlan, formatSheetWon, optionForSelection, planSheetClose,
  planSheetOpen, planSheetPay, quoteSelection, resolvePayMethods, resolveSheetModel, selectionForOption,
  type SheetOptionId, type SheetSelection,
} from './payment-sheet-state';
import { FLOW_V2_SHEET_COPY as COPY } from './copy';
import styles from './payment-sheet.module.css';

type GateResult = Awaited<ReturnType<typeof runPaidAccessGate>>;
/** 기존 호출부가 runPaidAccessGate 에 넘기던 인자 중 결제 모드와 무관한 것(요청 id·가격·재개). */
export type PaymentSheetGateArgs = {
  featureKey: string; reason: string; requestId: string; cost: number; amountKRW: number;
  membershipCreditCost: number; resume?: Parameters<typeof runPaidAccessGate>[0]['resume'];
};

export type PaymentSheetProps = {
  open: boolean;
  onClose: () => void;
  productName: string;
  tierName: string;
  pricing: ServerFeaturePricing;
  eligibility: PaymentEligibility | null;
  signedIn: boolean;
  shopHref?: string;
  /** 결제 직전 준비(상담 레코드 확인 등). null 이면 호출부가 이미 이동했거나 멈춘 것이다. */
  prepare: (paymentMode: string) => Promise<PaymentSheetGateArgs | null>;
  /** 게이트 결과 처리. 'done' 이면 호출부가 이동 중이고, 아니면 시트에 보일 추가 안내(빈 문자열 가능). */
  onGateResult: (result: GateResult) => 'done' | string;
};

const OPTION_LABEL: Record<SheetOptionId, string> = {
  'pass-store': COPY.optionPass, direct: COPY.optionDirect, monthly: COPY.optionMonthly, 'pass-check': COPY.optionPassCheck,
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

export default function PaymentSheet(props: PaymentSheetProps) {
  const { open, pricing, eligibility, signedIn } = props;
  const [native, setNative] = useState(false), [ios, setIos] = useState(false);
  useEffect(() => { const app = isMobileAppRuntime(); setNative(app); setIos(app && isIosAppRuntime()); }, []);
  const policy = getPaidFeaturePaymentPolicy(pricing.featureKey);
  const model = useMemo(() => resolveSheetModel({
    listPriceKRW: pricing.amountKRW,
    membershipCreditCost: pricing.membershipCreditCost,
    policy: {
      directOnly: policy.directOnly, passExcluded: pricing.passExcluded, monthlyExcluded: pricing.monthlyExcluded,
      discountAllowed: pricing.monthlyCreditMultiplier === 1 && pricing.featureKey.startsWith('yeongnyangi-'),
    },
    eligibility: eligibility ? {
      passHasActive: eligibility.pass.hasActivePass, passCanUse: eligibility.pass.canUse,
      monthlyCanUse: eligibility.monthly.canUse, monthlyBalance: eligibility.monthly.balance,
    } : null,
    signedIn, native, ios,
  }), [pricing, policy.directOnly, eligibility, signedIn, native, ios]);
  const [selection, setSelection] = useState<SheetSelection>(model.auto);
  const [changing, setChanging] = useState(false);
  const [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  const methods = useMemo(() => resolvePayMethods({
    order: checkoutEntry.DIRECT_PAY_METHOD_ORDER, isEnabled: (id) => checkoutEntry.isDirectPayMethodEnabled(id),
    recent: open ? readRecentPayMethod() : null, fallback: checkoutEntry.DEFAULT_DIRECT_PAY_METHOD,
  }), [open]);
  const [methodId, setMethodId] = useState(methods.selected);
  const lock = useRef(false), title = useRef<HTMLHeadingElement>(null), openRef = useRef(open);
  openRef.current = open;

  // 열 때: 자동 선택으로 되돌리고 포커스만 옮긴다. 실행 단계는 없다(planSheetOpen 은 빈 배열).
  useEffect(() => {
    if (!open) return;
    void executeSheetPlan(planSheetOpen(), {});
    setSelection(model.auto); setChanging(false); setMessage(''); setMethodId(methods.selected);
    title.current?.focus({ preventScroll: true });
  }, [open, model.auto, methods.selected]);
  // 열린 채 사라지면(이동·언마운트) 동의를 지운다.
  useEffect(() => () => { if (openRef.current) closeConsent(); }, []);

  if (!open) return null;
  const quote = quoteSelection(model, selection);

  function close() {
    if (busy) return;
    closeConsent();
    props.onClose();
  }
  function choose(optionId: SheetOptionId) {
    const next = selectionForOption(model, optionId);
    if (!next) return;
    setSelection(next); setMessage('');
  }
  async function pay() {
    if (lock.current || busy || quote.blocked) return;
    lock.current = true; setBusy(true); setMessage('');
    try {
      const gate = await props.prepare(quote.paymentMode);
      if (!gate) return;
      const plan = planSheetPay({ quote, methodId, gate });
      if (plan.blocked) { setMessage(COPY.methodRequired); return; }
      if (quote.showMethods && methodId) saveRecentPayMethod(methodId);
      const run = await executeSheetPlan(plan.steps, {
        setSelectedDirectPayMethod: checkoutEntry.setSelectedDirectPayMethod,
        setRefundConsentAgreed: checkoutEntry.setRefundConsentAgreed,
        runPaidAccessGate,
      });
      if (!run.ok) { closeConsent(); setMessage(SHEET_FAILURE_MESSAGE); return; }
      const outcome = props.onGateResult(run.result as GateResult);
      if (outcome === 'done') return;
      closeConsent();
      setMessage(outcome ? `${SHEET_FAILURE_MESSAGE}\n${outcome}` : SHEET_FAILURE_MESSAGE);
    } catch (error) {
      closeConsent();
      setMessage(error instanceof Error && /[가-힣]/.test(error.message) ? error.message : SHEET_FAILURE_MESSAGE);
    } finally {
      lock.current = false; setBusy(false);
    }
  }

  const priceText = native ? (ios ? COPY.iosPrice : COPY.playPrice) : formatSheetWon(model.listPriceKRW);
  const finalText = quote.finalKRW === null ? COPY.finalByServer : native && quote.finalKRW > 0 ? COPY.playPrice : formatSheetWon(quote.finalKRW);
  const currentOption = optionForSelection(quote.selection);

  return <div className={styles.backdrop} onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="fv-sheet-title" data-flow-v2-sheet=""
      onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } }}>
      <div className={styles.head}>
        <h2 id="fv-sheet-title" ref={title} tabIndex={-1}>{COPY.title}</h2>
        <button type="button" className={styles.close} onClick={close} disabled={busy} aria-label={COPY.close}>×</button>
      </div>
      <div className={styles.body}>
        <p className={styles.order} data-flow-v2-order="">{props.productName} · {props.tierName}</p>
        <dl className={styles.lines}>
          <div><dt>{COPY.listPrice}</dt><dd>{priceText}</dd></div>
          <div className={styles.benefit}>
            <dt>{COPY.benefit}</dt>
            <dd data-flow-v2-benefit={quote.benefit?.kind || 'none'}>{quote.benefit ? quote.benefit.label : COPY.noBenefit}</dd>
            <button type="button" className={styles.change} aria-expanded={changing} aria-controls="fv-sheet-options"
              onClick={() => setChanging(value => !value)} disabled={busy}>{COPY.change}</button>
          </div>
        </dl>
        {changing && <fieldset id="fv-sheet-options" className={styles.options} disabled={busy}>
          <legend>{COPY.optionsLegend}</legend>
          {model.options.map(option => <label key={option.id} className={styles.option} data-flow-v2-option={option.id}>
            <input type="radio" name="fv-sheet-option" checked={currentOption === option.id} disabled={!option.enabled}
              onChange={() => choose(option.id)} />
            <span>
              <strong>{OPTION_LABEL[option.id]}</strong>
              <small>{option.id === 'pass-store' ? (option.enabled ? COPY.passUsableNote : COPY.passUnavailableNote)
                : option.id === 'direct' ? COPY.directNote
                  : option.id === 'monthly' ? (model.monthlyFull ? COPY.monthlyFullNote : model.discount
                    ? COPY.monthlyDiscountNote(model.discount.quantity, formatSheetWon(model.discount.discountKRW)) : COPY.monthlyUnavailableNote)
                    : COPY.passCheckNote}</small>
              {option.id === 'pass-store' && !option.enabled && props.shopHref && <a href={props.shopHref}>{COPY.passShop}</a>}
            </span>
          </label>)}
        </fieldset>}
        <div className={styles.total}><span>{COPY.finalAmount}</span><strong data-flow-v2-final="">{finalText}</strong></div>
        {quote.showMethods && <fieldset className={styles.methods} disabled={busy}>
          <legend>{COPY.methodsLegend}</legend>
          <div className={styles.methodRow}>
            {methods.visible.map(id => <label key={id} className={styles.method} data-flow-v2-pay-method={id}>
              <input type="radio" name="fv-sheet-method" checked={methodId === id} onChange={() => setMethodId(id)} />
              <span>{checkoutEntry.directPayMethodLabel(id) || id}</span>
            </label>)}
          </div>
        </fieldset>}
        {quote.showConsent && <p className={styles.consent} data-flow-v2-consent="">
          {checkoutEntry.text('payment.directModal.legal.refundConsent', '단건 결제한 콘텐츠는 결제 완료 즉시 열리며, 열람이 시작된 뒤에는 환불·청약철회가 제한될 수 있음을 확인했습니다.')}
          {' '}<a href="/refund-policy/">{COPY.refundLink}</a>
        </p>}
        {quote.blocked && <p className={styles.blocked} role="alert">{COPY.iosBlocked}</p>}
        <p className={styles.message} role="status" aria-live="polite">{message}</p>
      </div>
      {!quote.blocked && <div className={styles.footer}>
        <button type="button" className={styles.pay} onClick={() => void pay()} disabled={busy} data-flow-v2-pay="">
          {busy ? COPY.paying : quote.buttonLabel}
        </button>
      </div>}
    </div>
  </div>;
}
