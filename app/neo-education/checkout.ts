'use client';

import { NEO_EDUCATION_PRODUCT, canStartNeoEducationPurchase } from '../../lib/neo-education/product.mjs';
import type { PortOneCustomer } from '../../lib/payment/portone';

type PaymentOptions = Parameters<typeof import('../../lib/payment/portone').requestPortOneSinglePayment>[0];
type PaymentResponse = Awaited<ReturnType<typeof import('../../lib/payment/portone').requestPortOneSinglePayment>>;
export type NeoEducationPaymentMethod = 'single_purchase' | 'membership_pass' | 'moonlight_stone';
export type NeoEducationQuote = { amount: number; currency: 'KRW'; method: NeoEducationPaymentMethod; productVersion?: number; inputVersion?: number };
export type NeoEducationOrderStatus = { ok: boolean; orderId: string; state: string; paymentConfirmed: boolean;
  quote?: NeoEducationQuote; checkoutOrderId?: string; [key: string]: unknown };
type Prepared = { ok: boolean; id?: string; orderId: string; quote: NeoEducationQuote };
type PreparedCheckout = { order: { merchantUid: string; paymentAmount: number; featureKey: string; currency: string;
  customer: PortOneCustomer; storeId?: string; channelKey?: string } };
type Call = <T>(path: string, body: object) => Promise<T>;
export type NeoEducationCheckoutDependencies = {
  call?: Call; requestPayment?: (options: PaymentOptions) => Promise<PaymentResponse>;
  canStart?: () => boolean; isApp?: () => boolean | Promise<boolean>;
};
export type NeoEducationPurchaseInput = {
  input: object; method: NeoEducationPaymentMethod; onPrepared?: (orderId: string) => void | Promise<void>;
};
const methods = new Set(['single_purchase', 'membership_pass', 'moonlight_stone']);
const validOrderId = (id: string) => /^ne-[a-f0-9]{32}$/.test(id);
const pending = new Set(['awaiting_payment', 'funding_pending']);
const codeError = (code: string, message: string) => Object.assign(new Error(message), { code });

async function defaultCall<T>(path: string, body: object): Promise<T> {
  const { authFetch } = await import('../_lib/auth-client');
  const response = await authFetch(path, { method: 'POST', cache: 'no-store',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const payload = await response.json();
  if (!response.ok || payload?.ok === false || payload?.success === false)
    throw codeError(payload?.code || payload?.error?.code || 'REQUEST_UNAVAILABLE',
      payload?.message || payload?.error?.message || '주문을 확인하지 못했어요. 같은 주문에서 다시 확인해 주세요.');
  return payload as T;
}

/** No child/profile/consent identifiers or intake fields enter the PG request or analytics. */
export function createNeoEducationCheckout(dependencies: NeoEducationCheckoutDependencies = {}) {
  const call = dependencies.call || defaultCall;
  const canStart = dependencies.canStart || canStartNeoEducationPurchase;
  const isApp = dependencies.isApp || (async () => (await import('../_lib/billing-client')).isMobileAppRuntime());
  const requestPayment = dependencies.requestPayment || (async (options: PaymentOptions) =>
    (await import('../../lib/payment/portone')).requestPortOneSinglePayment(options));
  let purchaseFlight: Promise<NeoEducationOrderStatus> | null = null;
  let prepared: { id: string; input: string; method: NeoEducationPaymentMethod; quote: NeoEducationQuote } | null = null;
  const resumeFlights = new Map<string, Promise<NeoEducationOrderStatus>>();
  const status = (orderId: string) => call<NeoEducationOrderStatus>('/api/neo-education/status', { orderId });
  const retry = (orderId: string) => call<NeoEducationOrderStatus>('/api/neo-education/retry', { orderId });

  function assertNewPaymentAllowed() {
    if (!canStart()) throw codeError('PRODUCT_SALE_DISABLED', '새 상담을 준비하고 있어요. 기존 주문은 계속 확인할 수 있어요.');
  }
  function assertQuote(quote: NeoEducationQuote | undefined, method: NeoEducationPaymentMethod): asserts quote is NeoEducationQuote {
    if (!quote || quote.method !== method || quote.currency !== 'KRW' || !Number.isSafeInteger(quote.amount) || quote.amount <= 0)
      throw codeError('ORDER_QUOTE_INVALID', '저장된 주문과 결제 수단을 다시 확인해 주세요.');
  }
  function rememberOrder(orderId: string) {
    // Persist only the opaque transaction reference before a mobile PG navigation can close this page.
    if (typeof window !== 'undefined' && window.location.pathname.replace(/\/$/, '') === '/neo-education') {
      const url = new URL(window.location.href);
      url.searchParams.set('orderId', orderId);
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    }
  }
  async function confirmExisting(paymentId: string) {
    if (!/^[A-Za-z0-9_.-]{1,160}$/.test(paymentId)) throw codeError('ORDER_MISMATCH', '결제 주문을 다시 확인해 주세요.');
    try { await call('/api/payments/orders/' + encodeURIComponent(paymentId) + '/confirm', {}); }
    catch (error) {
      // An unpaid PG window can be reopened. Uncertain verification must stop, never create another intent.
      if ((error as { code?: string })?.code !== 'PG_PAYMENT_NOT_PAID') throw error;
    }
  }
  async function resume(orderId: string, method: NeoEducationPaymentMethod, displayedQuote?: NeoEducationQuote) {
    if (!validOrderId(orderId) || !methods.has(method)) throw codeError('INVALID_REQUEST', '주문 정보를 다시 확인해 주세요.');
    rememberOrder(orderId);
    let current = await status(orderId);
    if (current.orderId !== orderId) throw codeError('ORDER_MISMATCH', '주문 정보를 다시 확인해 주세요.');
    if (current.paymentConfirmed || !pending.has(current.state)) return current;
    // Existing funding is recovered even when new sales have stopped. No debit occurs in /retry.
    current = await retry(orderId);
    if (current.paymentConfirmed || !pending.has(current.state)) return current;
    const quote = current.quote;
    assertQuote(quote, method);
    if (displayedQuote && (displayedQuote.amount !== quote.amount || displayedQuote.currency !== quote.currency || displayedQuote.method !== quote.method))
      throw codeError('ORDER_QUOTE_CHANGED', '저장된 주문 금액을 확인한 뒤 다시 진행해 주세요.');

    if (method !== 'single_purchase') {
      assertNewPaymentAllowed();
      return call<NeoEducationOrderStatus>('/api/neo-education/fund', { orderId });
    }
    // A redirect might have returned before the webhook. Reconcile the existing PG transaction first.
    const refreshed = await status(orderId);
    if (refreshed.paymentConfirmed || !pending.has(refreshed.state)) return refreshed;
    if (refreshed.checkoutOrderId) {
      await confirmExisting(refreshed.checkoutOrderId);
      const recovered = await retry(orderId);
      if (recovered.paymentConfirmed || !pending.has(recovered.state)) return recovered;
    }
    assertNewPaymentAllowed();
    if (await isApp()) throw codeError('APP_PURCHASE_UNAVAILABLE', '앱 안에서는 이 상담의 새 신청을 아직 지원하지 않아요.');
    const checkout = await call<PreparedCheckout>('/api/payments/prepare', {
      featureKey: NEO_EDUCATION_PRODUCT.key, productId: NEO_EDUCATION_PRODUCT.key,
      requestId: orderId, idempotencyKey: orderId, paymentMethod: 'card_general', paymentAmount: quote.amount,
      // Current common refund-consent semantics are not the new product's legal acknowledgement.
      refundConsent: false, returnPath: '/neo-education/?orderId=' + orderId,
    });
    const order = checkout.order;
    if (!order || !/^[A-Za-z0-9_.-]{1,160}$/.test(order.merchantUid) || order.featureKey !== NEO_EDUCATION_PRODUCT.key
      || order.paymentAmount !== quote.amount || !['KRW', 'CURRENCY_KRW'].includes(order.currency)
      || !order.customer?.fullName || !order.customer?.email)
      throw codeError('ORDER_MISMATCH', '주문과 결제 정보가 다릅니다. 같은 주문의 상태를 다시 확인해 주세요.');
    const customer: PortOneCustomer = { customerId: order.merchantUid, fullName: order.customer.fullName, email: order.customer.email,
      ...(order.customer.phoneNumber ? { phoneNumber: order.customer.phoneNumber } : {}) };
    const result = await requestPayment({ apiBase: '', paymentId: order.merchantUid, orderName: NEO_EDUCATION_PRODUCT.title,
      totalAmount: order.paymentAmount, redirectPath: '/neo-education/?orderId=' + orderId, customer,
      storeId: order.storeId, channelKey: order.channelKey, payFields: { payMethod: 'CARD' },
      customData: { featureKey: NEO_EDUCATION_PRODUCT.key } });
    if (!result.ok) throw codeError(result.code || 'PAYMENT_UNCERTAIN', result.message || '결제창이 닫혔어요. 같은 주문의 상태를 다시 확인해 주세요.');
    if (result.paymentId !== order.merchantUid) throw codeError('ORDER_MISMATCH', '결제 응답의 주문을 다시 확인해 주세요.');
    await confirmExisting(order.merchantUid);
    return retry(orderId); // Only the server can say paid/queued/available; SDK success is not delivery.
  }
  function resumeNeoEducationCheckout(orderId: string, method: NeoEducationPaymentMethod, quote?: NeoEducationQuote) {
    const existing = resumeFlights.get(orderId);
    if (existing) return existing;
    const work = resume(orderId, method, quote).finally(() => resumeFlights.delete(orderId));
    resumeFlights.set(orderId, work);
    return work;
  }
  function purchaseNeoEducation(args: NeoEducationPurchaseInput) {
    if (purchaseFlight) return purchaseFlight;
    purchaseFlight = (async () => {
      if (!methods.has(args.method)) throw codeError('INVALID_REQUEST', '결제 수단을 확인해 주세요.');
      const fingerprint = JSON.stringify(args.input);
      if (prepared && prepared.input === fingerprint && prepared.method === args.method)
        return resumeNeoEducationCheckout(prepared.id, args.method, prepared.quote);
      assertNewPaymentAllowed();
      const created = await call<Prepared>('/api/neo-education/prepare', { input: args.input, method: args.method });
      if (!validOrderId(created.orderId)) throw codeError('ORDER_MISMATCH', '준비된 주문을 다시 확인해 주세요.');
      assertQuote(created.quote, args.method);
      prepared = { id: created.orderId, input: fingerprint, method: args.method, quote: created.quote };
      rememberOrder(created.orderId);
      await args.onPrepared?.(created.orderId);
      return resumeNeoEducationCheckout(created.orderId, args.method, created.quote);
    })().finally(() => { purchaseFlight = null; });
    return purchaseFlight;
  }
  return { purchaseNeoEducation, resumeNeoEducationCheckout };
}
const checkout = createNeoEducationCheckout();
export const purchaseNeoEducation = checkout.purchaseNeoEducation;
export const resumeNeoEducationCheckout = checkout.resumeNeoEducationCheckout;
