import { HONEY_EXCHANGE } from '../../lib/payment/honey-exchange-policy.mjs';
import { mongoose } from './db.js';
import { User, MonthlyCreditLedger } from './models.js';
import { applyGrantLot, ensureLotsForBalance, MONTHLY_CREDIT_TTL_MS } from './monthly-credit-lots.js';
import { FORTUNE_CHAT_HONEY_COST, HONEY_SCOPE, honeyCollections, withHoneyTransaction } from './honey-wallet.js';
import { createHttpError } from './http.js';
import { invalidateAccessReadCaches } from './content-unlocks.js';
import { KRW_PER_COIN, MEMBERSHIP_CREDIT_PER_COIN } from './billing-policy.js';
import { getBillingFeaturePricing } from './billing-feature-registry.js';
import { getPaidFeaturePaymentPolicy, calculatePaidFeatureMembershipCreditCost, MOONSTONE_MIN_PRODUCT_KRW } from './paid-feature-registry.js';

const fail = (status, code, message) => createHttpError(status, message, { code });

export function honeyExchangeCatalog() {
  const consultations = [
    ['fortune-tea-house-saju-consultation', '연이의 사주 상담', '/fortune-tea-house/'],
    ['yeongnyangi-saju-mackerel', '영냥이의 사주 고등어 상담', '/yeongnyangi/readings/saju/'],
    ['yeongnyangi-tarot-mackerel', '영냥이의 타로 고등어 상담', '/yeongnyangi/readings/tarot/'],
  ].flatMap(([featureKey, title, href]) => {
    const { ok, pricing } = getBillingFeaturePricing({ featureKey });
    if (!ok || !pricing || getPaidFeaturePaymentPolicy(featureKey).monthlyExcluded) return [];
    return [{ featureKey, title, href, price: pricing.amountKRW, stoneCost: calculatePaidFeatureMembershipCreditCost(featureKey, pricing.cost) }];
  });
  return { ...HONEY_EXCHANGE, ttlMs: MONTHLY_CREDIT_TTL_MS, minimumPrice: MOONSTONE_MIN_PRODUCT_KRW,
    discountKRW: HONEY_EXCHANGE.stones * KRW_PER_COIN / MEMBERSHIP_CREDIT_PER_COIN,
    directChatDrops: FORTUNE_CHAT_HONEY_COST, consultations };
}

export async function exchangeHoneyBundles(userId, { bundles, requestId }, store) {
  const spent = bundles * HONEY_EXCHANGE.drops;
  const granted = bundles * HONEY_EXCHANGE.stones;
  if (!Number.isSafeInteger(bundles) || bundles < 1 || !Number.isSafeInteger(granted))
    throw fail(400, 'INVALID_BUNDLES', '교환할 묶음 수를 다시 확인해 주세요.');
  if (typeof requestId !== 'string' || !/^[\w.-]{8,100}$/.test(requestId))
    throw fail(400, 'INVALID_REQUEST_ID', '교환 요청을 다시 확인해 주세요.');
  const uid = String(userId);
  const owner = new mongoose.Types.ObjectId(uid);
  const sourceId = `honey-exchange:${uid}:${requestId}`;
  const walletKey = { userId: uid, serviceScope: HONEY_SCOPE };
  const execute = () => store.transaction(async session => {
    const previous = await store.ledgers.findOne({ _id: sourceId }, { session });
    const user = await store.users.findOne({ _id: owner }, { projection: { profileSubscription: 1 }, session });
    if (!user) throw fail(401, 'UNAUTHORIZED', '다시 로그인해 주세요.');
    const now = new Date();
    const credits = ensureLotsForBalance(user.profileSubscription || {}, now);
    if (previous) {
      if (previous.bundles !== bundles) throw fail(409, 'HONEY_REQUEST_MISMATCH', '이 요청은 다른 수량으로 이미 교환됐어요.');
      const wallet = await store.wallets.findOne(walletKey, { session });
      return { ...previous.receipt, honeyBalance: wallet?.balance ?? 0, stoneBalance: credits.balance, replayed: true };
    }
    const wallet = await store.wallets.findOneAndUpdate({ ...walletKey, balance: { $gte: spent } }, {
      $inc: { balance: -spent, totalSpent: spent }, $set: { updatedAt: now },
    }, { returnDocument: 'after', includeResultMetadata: false, session });
    if (!wallet) throw fail(409, 'INSUFFICIENT_HONEY_DROPS', '꿀방울이 부족해요. 잔액을 확인해 주세요.');
    const grant = applyGrantLot(credits.lots, { lotId: sourceId, amount: granted, grantedAt: now, now });
    if (!grant.added || !Number.isSafeInteger(grant.balance)) throw fail(409, 'HONEY_GRANT_CONFLICT', '교환 내역을 확인해 주세요.');
    await store.users.updateOne({ _id: owner }, {
      $set: { 'profileSubscription.membershipCreditLots': grant.lots, 'profileSubscription.membershipCreditBalance': grant.balance },
      $inc: { 'profileSubscription.membershipCreditLotsVersion': 1, 'profileSubscription.membershipCreditGranted': granted },
    }, { session });
    const receipt = { spent, granted, expiresAt: grant.lot.expiresAt };
    await store.ledgers.insertOne({ _id: sourceId, ...walletKey, type: 'spend', reason: 'HONEY_MOONSTONE_EXCHANGE',
      amount: spent, bundles, receipt, idempotencyKey: requestId, createdAt: now }, { session });
    await store.creditLedgers.insertOne({ userId: owner, type: 'MONTHLY_CREDIT_GRANT', sourceId, amount: granted,
      beforeBalance: credits.balance, afterBalance: grant.balance, reason: '꿀방울 교환', serviceKey: 'honey_exchange',
      createdAt: now, updatedAt: now }, { session });
    return { ...receipt, honeyBalance: wallet.balance, stoneBalance: grant.balance, replayed: false };
  });
  try { return await execute(); }
  catch (error) {
    if (Number(error?.code) !== 11000) throw error;
    return execute();
  }
}

export async function exchangeHoney(env, userId, input) {
  const result = await exchangeHoneyBundles(userId, input, {
    ...honeyCollections(), users: User.collection, creditLedgers: MonthlyCreditLedger.collection,
    transaction: run => withHoneyTransaction(env, run),
  });
  invalidateAccessReadCaches(userId);
  globalThis.__billingBalanceCache?.invalidateForUser?.(String(userId));
  return result;
}
