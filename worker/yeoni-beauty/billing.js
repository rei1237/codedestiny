import { YEONI_BEAUTY_ORDER_ID, YEONI_BEAUTY_PRODUCT as PRODUCT } from '../../lib/lifestyle/yeoni-beauty-contract.mjs';
import { YEONI_BEAUTY_POLICY } from '../../lib/lifestyle/yeoni-beauty-policy.mjs';
import { BEAUTY_PAYMENT_METHODS, matchesYeoniBeautySaleTerms, YEONI_BEAUTY_SALE_TERMS } from '../../lib/lifestyle/yeoni-beauty-sale.mjs';
import { mongoose } from '../lib/db.js';
import { scopedModel } from '../lib/db-scope-connection.js';
import { Payment, ProfileCard } from '../lib/models.js';
import { toObjectId } from '../payments/db.js';
import { paymentError } from '../payments/errors.js';
import { readPurchaseEntitlement } from '../payments/executions.js';
import { deriveBeautyReading, YEONI_BEAUTY_PROFILE_FIELDS } from './profile.js';
import { calculatePaidFeatureMembershipCreditCost } from '../lib/paid-feature-registry.js';
import { parseYeoniBeautyInput } from '../../lib/lifestyle/yeoni-beauty-contract.mjs';
import { YEONI_BEAUTY_COLLECTION } from './repository.js';

export const beautyOrderId = YEONI_BEAUTY_ORDER_ID;
export const beautyPaidStatuses = ['paid', 'success', 'fulfilled'];
export const isBeautyProduct = value => value === PRODUCT.key;

const schema = new mongoose.Schema({ _id: String }, { collection: YEONI_BEAUTY_COLLECTION, strict: false });
export const BeautyOrder = scopedModel(mongoose.models.YeoniBeautyOrder || mongoose.model('YeoniBeautyOrder', schema));
export const beautyIdentity = (owner, id) => ({ _id: `${owner}:${id}`, userId: toObjectId(owner) });

const terms = Object.freeze({
  label: PRODUCT.title, currency: 'KRW', inputVersion: PRODUCT.inputVersion, productVersion: PRODUCT.productVersion,
  ...(YEONI_BEAUTY_SALE_TERMS?.deliveryRule ? { deliveryRule: YEONI_BEAUTY_SALE_TERMS.deliveryRule } : {}),
  providedWithinMinutes: YEONI_BEAUTY_SALE_TERMS?.providedWithinMinutes ?? null,
  contentRetentionDays: null, retention: YEONI_BEAUTY_SALE_TERMS?.retention ?? null,
  processorNoticeVersion: YEONI_BEAUTY_SALE_TERMS?.processorNoticeVersion ?? null,
  cancellation: 'before_valid_result_available', version: YEONI_BEAUTY_POLICY.version,
});
const channels = ['card_general', 'kakaopay'];

export async function prepareBeautyIntent(db, owner, input, method, policyVersions, now = new Date()) {
  const parsed = parseYeoniBeautyInput(input);
  if (!parsed || !BEAUTY_PAYMENT_METHODS.includes(method)) throw paymentError('INVALID_REQUEST','프로필과 선택 항목을 확인해 주세요.');
  const { profileId, ...preferences } = parsed;
  const profile = await db.findOne(ProfileCard, { userId: toObjectId(owner), profileId }, { projection: YEONI_BEAUTY_PROFILE_FIELDS });
  const reading = deriveBeautyReading(profile);
  if (!reading) throw paymentError('INVALID_REQUEST','오행 후보를 확인할 수 있는 내 프로필을 선택해 주세요.');
  const id = 'yb-' + crypto.randomUUID().replaceAll('-', '');
  const quote = { ...terms, amount: PRODUCT.priceKRW, discount: 0, method, policyVersions,
    passCost: PRODUCT.priceKRW / 100, monthlyCost: calculatePaidFeatureMembershipCreditCost(PRODUCT.key) };
  await db.insertOne(BeautyOrder, { ...beautyIdentity(owner, id), id, featureKey: PRODUCT.key, status: 'awaiting_payment',
    purchase: quote, input: { preferences, ...reading }, createdAt: now, updatedAt: now });
  return { id, quote, disclosure: YEONI_BEAUTY_POLICY };
}

export async function assertBeautyCheckout(db, { userId, requestId, product, paymentMethod, moonstoneDiscount, paypalCharge }) {
  if (!beautyOrderId.test(String(requestId || '')) || !channels.includes(paymentMethod) || moonstoneDiscount || paypalCharge)
    throw paymentError('INVALID_REQUEST','뷰티 레시피에서 확인한 단건 주문을 사용해 주세요.');
  const row = await db.findOne(BeautyOrder, beautyIdentity(userId, requestId));
  if (!row || row.status !== 'awaiting_payment' || row.purchase?.method !== 'single_purchase'
    || row.purchase.amount !== product.priceKRW || row.purchase.currency !== 'KRW' || row.purchase.discount !== 0
    || (YEONI_BEAUTY_SALE_TERMS && !matchesYeoniBeautySaleTerms(row.purchase)))
    throw paymentError('ORDER_NOT_CONFIRMABLE','이미 진행한 주문이에요. 상품 화면에서 결제 상태를 확인해 주세요.');
  return row.purchase;
}

export async function readBeautyDirectProof(db, row, { allowRefund = false } = {}) {
  const quote = row.purchase;
  if (quote?.method !== 'single_purchase') return null;
  const payment = await db.findOne(Payment, { userId: row.userId, requestId: row.id, featureKey: PRODUCT.key,
    paymentType: 'digital_content', status: { $in: allowRefund ? [...beautyPaidStatuses, 'refunded', 'cancelled'] : beautyPaidStatuses } });
  const snapshot = payment?.pricingSnapshot;
  const purchase = snapshot?.beauty;
  if (!payment || (!allowRefund && (payment.refundLock || /CANCELLED/i.test(payment.orderState || '')))
    || purchase?.version !== quote.version || purchase?.method !== quote.method || purchase?.amount !== quote.amount
    || purchase?.processorNoticeVersion !== quote.processorNoticeVersion || purchase?.retention !== quote.retention
    || purchase?.deliveryRule !== quote.deliveryRule || purchase?.providedWithinMinutes !== quote.providedWithinMinutes
    || purchase?.policyVersions?.terms !== quote.policyVersions?.terms || purchase?.policyVersions?.privacy !== quote.policyVersions?.privacy
    || snapshot.currency !== quote.currency || Number(payment.paymentAmount) !== quote.amount - Number(snapshot.moonstoneDiscount?.discountKRW || 0)
    || (row.payment?.ref && row.payment.ref !== payment.merchantUid)) return null;
  if (allowRefund && ['refunded','cancelled'].includes(payment.status)) return { payment, ref: payment.merchantUid };
  const entitlement = await readPurchaseEntitlement(db, payment);
  if (entitlement?.status !== 'granted' || entitlement.requestId !== row.id || entitlement.orderId !== payment.merchantUid) return null;
  return { payment, ref: payment.merchantUid };
}
