import { SAME_DAY_DELIVERY } from '../../lib/consultation-delivery.mjs';
import { NEO_EDUCATION_PRODUCT as PRODUCT, NEO_EDUCATION_SETTINGS, canStartNeoEducationPurchase } from '../../lib/neo-education/product.mjs';
import { Payment } from '../lib/models.js';
import { paymentError } from '../payments/errors.js';
import { readPurchaseEntitlement } from '../payments/executions.js';
import { calculatePaidFeatureMembershipCreditCost } from '../lib/paid-feature-registry.js';
import { NEO_EDUCATION_POLICY_VERSION } from '../../lib/neo-education/policy.mjs';
import { prepareNeoEducationIntake } from './intake.js';
import { assertNeoEducationProcessingAllowed } from './privacy.js';
import { createNeoEducationPrivacyDependencies } from './privacy-db.js';
import { buildNeoEducationContext } from './context.ts';
import { NeoEducationOrder, neoEducationIdentity, neoEducationOrderId, neoEducationPaidStatuses } from './models.js';
export { NeoEducationOrder, neoEducationIdentity, neoEducationOrderId, neoEducationPaidStatuses } from './models.js';

export const isNeoEducationProduct = value => value === PRODUCT.key;
const methods = ['single_purchase', 'membership_pass', 'moonlight_stone'];
export const neoEducationPrivacy = (db, deps = {}) => deps.privacyDependencies || createNeoEducationPrivacyDependencies(db);
export async function assertNeoEducationOrderConsent(db, row, now, deps = {}) {
  const check = await (deps.assertConsent || assertNeoEducationProcessingAllowed)({ userId: String(row.userId),
    subjectId: row.subject?.subjectId, receiptId: row.consent?.receiptId, expectedRevision: row.consent?.revision,
    now, dependencies: neoEducationPrivacy(db, deps) });
  if (!check?.ok) throw Object.assign(new Error('NEO_EDUCATION_CONSENT_REQUIRED'), { code: 'NEO_EDUCATION_CONSENT_REQUIRED' });
  return check;
}

export async function prepareNeoEducationIntent(db, owner, input, method, policyVersions, now = new Date(), deps = {}) {
  if (!(deps.canStartPurchase || canStartNeoEducationPurchase)()) throw paymentError('PRODUCT_SALE_DISABLED', '새 상담을 준비하고 있어요.');
  if (!methods.includes(method)) throw paymentError('INVALID_REQUEST', '결제 수단을 확인해 주세요.');
  return db.transaction(async tx => {
    const prepared = await (deps.prepareIntake || prepareNeoEducationIntake)({ userId: String(owner), input, now,
      dependencies: neoEducationPrivacy(tx, deps) });
    if (!prepared?.ok) throw paymentError('INVALID_REQUEST', '프로필과 정보주체의 동의 확인이 필요해요.');
    const { subject, consent, intake } = prepared;
    const snapshot = (deps.buildContext || buildNeoEducationContext)(prepared.birthProfile,
      { asOf: now.toISOString(), birthTimeCertainty: intake.birthTimeCertainty });
    const id = 'ne-' + crypto.randomUUID().replaceAll('-', '');
    const quote = { deliveryRule: SAME_DAY_DELIVERY, label: PRODUCT.title, currency: 'KRW', amount: NEO_EDUCATION_SETTINGS.priceKRW, discount: 0, method,
      inputVersion: PRODUCT.inputVersion, productVersion: PRODUCT.productVersion, version: NEO_EDUCATION_SETTINGS.version,
      policyVersions: { ...policyVersions, neoEducation: NEO_EDUCATION_POLICY_VERSION }, cancellation: 'before_valid_result_available',
      passCost: NEO_EDUCATION_SETTINGS.priceKRW / 100, monthlyCost: calculatePaidFeatureMembershipCreditCost(PRODUCT.key) };
    const binding = JSON.stringify({ subject, consent, intake, snapshot, quote });
    quote.bindingDigest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(binding))),
      b => b.toString(16).padStart(2, '0')).join('');
    const row = { ...neoEducationIdentity(owner, id), id, featureKey: PRODUCT.key, status: 'awaiting_payment',
      subject, consent, purchase: quote, input: { intake, snapshot }, createdAt: now, updatedAt: now };
    await assertNeoEducationOrderConsent(tx, row, now, deps);
    await tx.insertOne(NeoEducationOrder, row);
    return { id, orderId: id, quote };
  });
}

export async function assertNeoEducationCheckout(db, { userId, requestId, product, paymentMethod, moonstoneDiscount, paypalCharge }, deps = {}) {
  if (!(deps.canStartPurchase || canStartNeoEducationPurchase)()) throw paymentError('PRODUCT_SALE_DISABLED', '새 상담을 준비하고 있어요.');
  if (!neoEducationOrderId.test(String(requestId || '')) || !['card_general', 'kakaopay'].includes(paymentMethod)
    || moonstoneDiscount || paypalCharge) throw paymentError('INVALID_REQUEST', '진로 지도에서 확인한 단건 주문을 사용해 주세요.');
  const row = await db.findOne(NeoEducationOrder, { ...neoEducationIdentity(userId, requestId), featureKey: PRODUCT.key });
  if (!row || row.status !== 'awaiting_payment' || row.purchase?.method !== 'single_purchase'
    || row.purchase.amount !== product.priceKRW || row.purchase.currency !== 'KRW' || row.purchase.discount !== 0)
    throw paymentError('ORDER_NOT_CONFIRMABLE', '상품 화면에서 주문 상태를 확인해 주세요.');
  // A delayed queue/webhook must not let common checkout rotate an already paid request
  // into another payable PG generation. Recover the existing order instead.
  if (await db.findOne(Payment, { userId: row.userId, featureKey: PRODUCT.key, requestId: row.id,
    status: { $in: neoEducationPaidStatuses } }))
    throw paymentError('ORDER_NOT_CONFIRMABLE', '결제된 주문을 확인하고 있어요. 같은 주문의 상태를 다시 확인해 주세요.');
  await assertNeoEducationOrderConsent(db, row, deps.now?.() || new Date(), deps);
  return row.purchase;
}

export async function readNeoEducationDirectProof(db, row, { allowRefund = false } = {}) {
  const quote = row?.purchase;
  if (row?.featureKey !== PRODUCT.key || quote?.method !== 'single_purchase' || !(quote.amount > 0)) return null;
  const payment = await db.findOne(Payment, { userId: row.userId, requestId: row.id, featureKey: PRODUCT.key,
    ...(row.payment?.ref ? { merchantUid: row.payment.ref } : {}),
    paymentType: 'digital_content', status: { $in: allowRefund ? [...neoEducationPaidStatuses, 'refunded', 'cancelled'] : neoEducationPaidStatuses } });
  const snapshot = payment?.pricingSnapshot, purchase = snapshot?.neoEducation;
  if (!payment || (!allowRefund && (payment.refundLock || /CANCELLED/i.test(payment.orderState || '')))
    || !quote.bindingDigest || purchase?.bindingDigest !== quote.bindingDigest || purchase?.version !== quote.version
    || purchase?.productVersion !== quote.productVersion || purchase?.inputVersion !== quote.inputVersion
    || purchase?.method !== quote.method || purchase?.amount !== quote.amount || purchase?.currency !== quote.currency
    || purchase?.deliveryRule !== quote.deliveryRule || purchase?.policyVersions?.neoEducation !== quote.policyVersions?.neoEducation
    || purchase?.policyVersions?.terms !== quote.policyVersions?.terms || purchase?.policyVersions?.privacy !== quote.policyVersions?.privacy
    || snapshot.currency !== 'KRW' || quote.currency !== 'KRW' || Number(payment.paymentAmount) !== quote.amount
    || Number(snapshot.moonstoneDiscount?.discountKRW || 0) !== 0
    || (row.payment?.ref && row.payment.ref !== payment.merchantUid)) return null;
  if (allowRefund && ['refunded', 'cancelled'].includes(payment.status)) return { payment, ref: payment.merchantUid };
  const entitlement = await readPurchaseEntitlement(db, payment);
  if (entitlement?.status !== 'granted' || entitlement.requestId !== row.id || entitlement.orderId !== payment.merchantUid) return null;
  return { payment, ref: payment.merchantUid };
}
