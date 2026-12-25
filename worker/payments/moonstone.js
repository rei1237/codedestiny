/**
 * 월정석 차감. **트랜잭션 없이.**
 *
 * ## 지금 이 결제수단은 죽어 있다
 *
 * 구 코드는 lot 차감·원장·PointHistory·권한을 `mongoose.startSession().withTransaction()` 으로 묶는데,
 * Atlas M0 에는 리플리카셋이 없어 세션이 아예 안 열린다. 그 실패가 503 MONTHLY_ATOMIC_UNAVAILABLE 로
 * 나가는데 **재시도로 절대 성공하지 않는 영구 503** 이다(worker/routes/billing.js:4318).
 * 즉 월정석은 결제창에 보이지만 고르면 반드시 실패한다.
 *
 * ## 트랜잭션이 실제로 하던 일
 *
 * lot 차감 자체는 이미 올바른 낙관적 CAS 다(monthly-credit-store.js — 버전 필드 + 5회 재시도 +
 * recentConsumeRequestIds 멱등 가드). 트랜잭션은 그 위에 원장·권한을 **함께 묶으려는 래퍼**였을 뿐이다.
 * 그러니 필요한 것은 CAS 로의 교체가 아니라 **쓰기 순서 재배치**다.
 *
 *     원장 예약(미정산) → lot 차감 → 원장 정산 → 권한 지급
 *
 * 1↔2 사이에서 죽으면 **미정산 원장 + 미차감 잔액** 이 남는다. 사용자는 과금되지 않았고 재시도가 안전하다.
 * 그 잔상은 두 곳이 걷는다: 같은 requestId 로 다시 온 요청이 그 자리에서 이어받고
 * (STALE_RESERVATION_TAKEOVER_MS), 아무도 다시 오지 않은 것은 크론(settleOrphanSpends)이 정리한다.
 * 크론만 있던 시절에는 재시도가 최대 10분 동안 409 만 받았다.
 * 반대 순서(차감 먼저)가 트랜잭션이 가리고 있던 **유일하게 나쁜 인터리빙**이다 — 거기서 죽으면
 * 기록 없이 차감만 남아 사람이 찾아내기 전까지 복구가 안 된다.
 *
 * 🔴 2026-08-12 에 클러스터가 M10 으로 올라가 트랜잭션이 가능해졌다. 그래도 이 순서를 유지한다 —
 * 차감의 원자성은 애초에 트랜잭션이 아니라 lot CAS 가 주고 있었고(아래 2단계), 크론
 * (settleOrphanSpends)이 예약 잔상을 걷어 복구까지 닫는다. 구 트랜잭션 경로를 되살리지 말 것.
 *
 * ## PointHistory 를 쓰지 않는다
 *
 * 폐지된 통화(코인)의 0-delta 감사행이라 신규 시스템은 쓰지 않는다. 월정석의 회계 정본은
 * MonthlyCreditLedger 하나다. 구 데이터는 그대로 보존되며 아무것도 지우지 않는다.
 */
import { calculatePaidFeatureMembershipCreditCost, FEATURE_KEY_PRICE_TABLE, getPaidFeaturePaymentPolicy } from "../lib/paid-feature-registry.js";
import { assertFeatureEnabled } from "../lib/billing-feature-registry.js";
import { isMoonstoneSpendRefunded } from "../lib/moonstone-spend-proof.js";
import { profileMutationMetadata } from "../lib/profile-mutation-context.js";
import { MonthlyCreditLedger, User, Payment } from "../lib/models.js";
import { consumeMonthlyCreditLotsWithDb, restoreMonthlyCreditLotWithDb } from "../lib/monthly-credit-store.js";
import { paymentError } from "./errors.js";
import { toObjectId } from "./db.js";
import { reserveEventLots, restoreEventLots } from './event-moonstones.js';

const SPEND = "MONTHLY_CREDIT_SPEND";

// Called within the same transaction as order creation. A discount reserves credit,
// never consultation access. Its sourceId cannot serve as a full-price yn-* proof.
export async function reserveOrderMoonstones(tx, order) {
  const discount = order.pricingSnapshot?.moonstoneDiscount;
  if (!discount?.quantity) return order;
  const event = discount.source === 'event';
  const sourceId = `order-discount:${order.merchantUid}`;
  const filter = {userId:order.userId,type:SPEND,sourceId};
  const existing = await tx.findOne(MonthlyCreditLedger,filter);
  if (existing) {
    if (!existing.settledAt || isMoonstoneSpendRefunded(existing)
      || (existing.metadata?.source === 'event') !== event
      || existing.amount !== discount.quantity || existing.serviceKey !== order.featureKey)
      throw paymentError('IDEMPOTENCY_CONFLICT','이 주문의 월정석 사용 내역을 확인해 주세요.');
    return order;
  }
  const consumed = event ? await reserveEventLots(tx,order.userId,discount.quantity) : await consumeMonthlyCreditLotsWithDb(tx,{
    userId:order.userId,amount:discount.quantity,pushRequestId:sourceId,incrementUsed:true,
  });
  if (!consumed.ok) throw paymentError(consumed.reason==='INSUFFICIENT'?'INSUFFICIENT_MOONSTONE':'MOONSTONE_IN_PROGRESS',
    consumed.reason==='INSUFFICIENT'?'보유 월정석이 부족해요. 사용할 수량을 줄여 주세요.':'월정석 사용을 확인 중이에요. 같은 주문에서 다시 확인해 주세요.',
    {monthlyBalance:consumed.balance});
  const now=new Date();
  await tx.insertOne(MonthlyCreditLedger,{...filter,amount:discount.quantity,
    beforeBalance:consumed.balance+discount.quantity,afterBalance:consumed.balance,
    serviceKey:order.featureKey,reason:'영냥이 단건 결제 월정석 할인',
    metadata:{orderId:order.merchantUid,discountKRW:discount.discountKRW,
      ...(event ? {source:'event',eventAllocation:consumed.eventAllocation} : {})},
    createdAt:now,updatedAt:now,settledAt:now});
  await tx.updateOne(Payment,{merchantUid:order.merchantUid},{$set:{'metadata.moonstoneDiscountReserved':true}});
  return {...order,metadata:{...order.metadata,moonstoneDiscountReserved:true}};
}

// Only callers with an authoritative PG failure/full cancellation may release.
// A closed browser, lookup timeout, not-found response or partial refund is insufficient.
export async function releaseOrderMoonstones(db, orderId) {
  const order=await db.findOne(Payment,{merchantUid:orderId});
  if (!order?.pricingSnapshot?.moonstoneDiscount?.quantity) return false;
  return db.transaction(async tx=>{
    const current=await tx.findOne(Payment,{merchantUid:orderId});
    if (!['failed','cancelled','refunded'].includes(current?.status)) return false;
    const quantity=current.pricingSnapshot.moonstoneDiscount.quantity;
    const sourceId=`order-discount:${orderId}`;
    const spend=await tx.findOne(MonthlyCreditLedger,{userId:current.userId,type:SPEND,sourceId});
    if (!spend?.settledAt || spend.amount!==quantity) throw paymentError('MOONSTONE_IN_PROGRESS','월정석 사용 내역을 확인 중이에요.');
    if (isMoonstoneSpendRefunded(spend)) return true;
    const event=current.pricingSnapshot.moonstoneDiscount.source==='event';
    if (event !== (spend.metadata?.source==='event'))
      throw paymentError('IDEMPOTENCY_CONFLICT','주문과 월정석 사용 내역이 일치하지 않아요.');
    const restored=event ? await restoreEventLots(tx,spend) : await restoreMonthlyCreditLotWithDb(tx,{userId:current.userId,
      lotId:`refund:${sourceId}`,amount:quantity,returnDetails:true});
    if (!restored?.added) throw paymentError('MOONSTONE_IN_PROGRESS','월정석 복원을 확인 중이에요.');
    const now=new Date();
    await tx.insertOne(MonthlyCreditLedger,{userId:current.userId,type:'MONTHLY_CREDIT_GRANT',
      sourceId:`refund:${sourceId}`,amount:quantity,serviceKey:current.featureKey,
      beforeBalance:restored.beforeBalance,afterBalance:restored.afterBalance,
      reason:'영냥이 단건 결제 취소 월정석 복원',metadata:{orderId,originalLedgerId:String(spend._id),
        ...(event ? {source:'event',expired:restored.expired} : {})},
      createdAt:now,updatedAt:now,settledAt:now});
    await tx.updateOne(MonthlyCreditLedger,{_id:spend._id},{$set:{
      'metadata.refundedForServiceExecution':true,'metadata.refundedAt':now}});
    await tx.updateOne(Payment,{merchantUid:orderId},{$set:{'metadata.moonstoneDiscountReleasedAt':now}});
    return true;
  });
}

/** 미정산 예약행을 골라내는 조건. `settledAt` 에 default 를 두지 않은 이유가 이것이다. */
export const UNSETTLED_FILTER = Object.freeze({ settledAt: { $exists: false } });

/**
 * 🔴 미정산 예약을 "주인이 죽은 것"으로 보고 이어받는 나이.
 *
 * 이 시스템에서 요청 하나가 살아 있을 수 있는 최대 시간은 셸의 checkout 상한 25초이고, 서버 예산
 * (시도 8초 × 2 + admission 대기)도 그 안쪽이다. 90초를 넘긴 미정산 예약의 주인은 살아 있을 수 없다.
 * 그보다 짧게 잡으면 **진행 중인 형제를 가로챌** 수 있으므로 예산 상한 아래로 내리지 말 것.
 */
const STALE_RESERVATION_TAKEOVER_MS = 90_000;

function ledgerFilter(uid, sourceId) {
  return { userId: uid, type: SPEND, sourceId };
}

/**
 * 차감이 실제로 일어났는가. 증거는 `recentConsumeRequestIds` 하나뿐이다 — lot CAS 가 차감과 **같은
 * 갱신에서** 넣으므로 둘은 한 세트이고, 따라서 이 배열에 sourceId 가 있으면 잔액은 이미 깎였다.
 * 인라인 인수와 크론이 같은 판정을 써야 한다(둘이 갈라지면 한쪽은 정산, 한쪽은 되돌림을 한다).
 */
async function readSpendEvidence(db, userId, sourceId) {
  const user = await db.findOne(User, { _id: userId }, {
    projection: { recentConsumeRequestIds: 1, "profileSubscription.membershipCreditBalance": 1 },
  });
  return {
    deducted: Array.isArray(user?.recentConsumeRequestIds)
      && user.recentConsumeRequestIds.includes(String(sourceId)),
    balance: Number(user?.profileSubscription?.membershipCreditBalance || 0),
  };
}

/**
 * 월정석으로 결제한다.
 *
 * @param {object} db withPaymentDb 가 준 핸들(왕복이 계수된다)
 * @param {{ userId: string, product: object, purchaseId: string, profileId?: string }} input
 * @param {{ consumeLots?: (input: object) => Promise<object> }} [deps] 테스트용 주입 — 차감 결과를
 *   고정해 **쓰기 순서와 실패 시 되돌림**만 따로 보기 위한 것이다. 그게 트랜잭션을 대체하는
 *   부분이고, 틀리면 돈이 사라진다. 주입하지 않으면 실제 CAS 가 아래 db 핸들로 그대로 돈다.
 * @returns {Promise<{ balance: number, replayed: boolean, ledgerId: string }>}
 */
export async function spendMoonstone(db, { userId, product, purchaseId, profileId = "", profileAction = "", env }, deps = {}) {
  /* 🔴 mongoose 판(consumeMonthlyCreditLots)이 아니라 db 핸들 판이다. 결제 컨텍스트는 공유
     핸드셰이크를 건너뛸 수 있어(worker/payments/db.js), mongoose 모델을 부르면 콜드
     아이솔레이트에서 bufferCommands:false 때문에 즉시 죽어 503 이 된다 — 잔량이 충분해도
     월정석만 실패하던 원인이다(2026-08-12). 회계 로직은 두 판이 같은 CAS 를 공유한다. */
  const consumeLots = deps.consumeLots || ((input) => consumeMonthlyCreditLotsWithDb(db, input));
  const uid = toObjectId(userId);
  if (!uid) throw paymentError("UNAUTHORIZED", "로그인이 필요합니다.");
  /* env 를 넘겨야 saleFlag 가 붙은 상품이 플래그가 켜진 환경에서 팔린다. 넘기지 않은 호출은 그대로 닫힌다(fail-closed). */
  const enabled = assertFeatureEnabled(product, env);
  if (!enabled.ok) throw paymentError(enabled.code, enabled.message);
  const sourceId = String(purchaseId || "").trim();
  if (!sourceId) throw paymentError("IDEMPOTENCY_KEY_REQUIRED", "결제 요청 식별자가 필요합니다.");
  const cost = Math.max(0, Math.floor(Number(product?.monthlyCost || 0)));
  if (cost <= 0) throw paymentError("PRODUCT_NOT_FOUND", "월정석으로 결제할 수 없는 상품입니다.");
  const mutationMetadata = profileMutationMetadata({ featureKey: product.featureKey, profileId, purchaseId: sourceId, action: profileAction });
  if (!mutationMetadata) throw paymentError("INVALID_REQUEST", "프로필 변경 정보를 확인해 주세요.");
  if (getPaidFeaturePaymentPolicy(product.featureKey).monthlyExcluded) {
    // Completed charges remain replayable; a new debit cannot bypass the catalog floor.
    const existing = await db.findOne(MonthlyCreditLedger, ledgerFilter(uid, sourceId));
    if (existing && (existing.serviceKey !== product.featureKey || Number(existing.amount) !== cost))
      throw paymentError('IDEMPOTENCY_CONFLICT', '기존 월정석 결제의 대상 또는 금액이 일치하지 않습니다.');
    if (existing?.settledAt && !isMoonstoneSpendRefunded(existing)
      && existing.serviceKey === product.featureKey && Number(existing.amount) === cost
      && String(existing.profileId || '') === String(profileId || '')) {
      return { balance: Number(existing.afterBalance || 0), replayed: true, ledgerId: String(existing._id || '') };
    }
    throw paymentError("MONTHLY_NOT_ALLOWED", "월정석은 1만원 이상 대상 상품에 사용할 수 있습니다. 다른 결제 방식을 선택해 주세요.");
  }

  if(String(product.featureKey || '').startsWith('yeongnyangi-')
    && (Number(product.priceCoins)!==Number(FEATURE_KEY_PRICE_TABLE[product.featureKey]?.cost)
      || cost!==calculatePaidFeatureMembershipCreditCost(product.featureKey)))
    throw paymentError('INVALID_REQUEST','상담 상품의 월정석 금액이 일치하지 않습니다.');
  const funding=/^yeongnyangi-/.test(String(product.featureKey || ''))?await import('../yeongnyangi/payment-funding.js'):null;
  const fundingClaim=funding?await funding.reserveFortuneFunding(db,{userId,requestId:sourceId,featureKey:product.featureKey,coinCost:product.priceCoins,method:'MOONLIGHT_STONE'}):null;
  const finishSpend=async result=>{
    if(funding)await funding.completeFortuneFunding(db,fundingClaim,{ledgerId:result.ledgerId});
    return result;
  };
  const now = new Date();

  // ── 1. 원장 예약. **효과보다 의도를 먼저 남긴다.**
  //    unique {userId,type,sourceId} 가 프로덕션에 실제로 존재함을 확인했으므로(2026-08-11 실측)
  //    여기서의 중복 판정은 DB 가 보장한다.
  const inProgress = () => paymentError(
    "MOONSTONE_IN_PROGRESS", "월정석 사용을 처리하는 중입니다. 잠시 후 다시 시도해 주세요.", { sourceId },
  );
  /* 🔴 예약이 만든 행의 _id 를 붙들어 둔다. 예전에는 성공 경로가 `ledgerId: ""` 를 돌려줬고,
     compat.legacyMoonstoneEnvelope 가 그것을 requestId 로 폴백해 consume.transactionId 에 실었다.
     그러면 소비 라우트 중 "ObjectId 를 되돌려 받아야 조회하는" 구현들이 증빙을 못 찾아, 월정석이
     차감된 사용자가 402(미결제)를 받는다(네오 팩폭 전략실 실사고). replay 경로만 실제 _id 를
     돌려주던 비대칭도 여기서 사라진다. */
  let reservedLedgerId = "";
  const reserve = async () => {
    try {
      const inserted = await db.insertOne(MonthlyCreditLedger, {
        userId: uid,
        type: SPEND,
        amount: cost,
        sourceId,
        serviceKey: String(product.featureKey || ""),
        profileId: String(profileId || ""),
        reason: String(product.label || ""),
        metadata: { purchaseId: sourceId, productId: String(product.productId || ""), ...mutationMetadata },
        createdAt: now,
        updatedAt: now,
        // settledAt 은 일부러 넣지 않는다 — 이 순간의 이 행이 '미정산 예약'이라는 표식이다.
      });
      reservedLedgerId = String(inserted?.insertedId || "");
      return true;
    } catch (error) {
      if (Number(error?.code) !== 11000) throw error;
      return false;
    }
  };

  if (!(await reserve())) {
    // 이미 같은 purchaseId 로 진행됐거나 진행 중이다. 어느 쪽인지는 정산 여부가 말해 준다.
    const existing = await db.findOne(MonthlyCreditLedger, ledgerFilter(uid, sourceId));
    if(existing && (String(existing.serviceKey)!==String(product.featureKey) || Number(existing.amount)!==cost))
      throw paymentError('IDEMPOTENCY_CONFLICT','같은 결제 요청의 상품이나 금액이 일치하지 않습니다.');
    if(existing && isMoonstoneSpendRefunded(existing))
      throw paymentError('IDEMPOTENCY_CONFLICT','복원된 월정석 결제로 상담을 다시 열 수 없습니다.');
    if (mutationMetadata.profileAction && existing && (existing.serviceKey !== String(product.featureKey || "") || String(existing.profileId || "") !== String(profileId || "") || Number(existing.amount) !== cost || (existing.metadata?.profileAction && existing.metadata.profileAction !== mutationMetadata.profileAction))) {
      throw paymentError("IDEMPOTENCY_CONFLICT", "기존 월정석 결제의 대상 또는 금액이 일치하지 않습니다.");
    }
    if (existing?.settledAt) {
      return finishSpend({ balance: Number(existing.afterBalance || 0), replayed: true, ledgerId: String(existing._id || "") });
    }

    /* 🔴 여기는 오래 막다른 길이었다. 형제 요청이 예약만 남기고 죽으면(아이솔레이트 종료·op 타임아웃)
       그 미정산 행이 unique 인덱스를 계속 점유해, 같은 requestId 로 오는 재시도는 크론 sweep(5분,
       최대 10분)까지 409 만 받았다. 호출부는 requestId 를 세션 단위로 캐시하므로 사용자에게는
       "월정석이 한동안 안 되는" 상태다. 주인이 확실히 죽었다면 그 자리에서 이어받는다. */
    const ageMs = now.getTime() - new Date(existing?.createdAt || now).getTime();
    if (!existing || ageMs < STALE_RESERVATION_TAKEOVER_MS) throw inProgress();

    const evidence = await readSpendEvidence(db, uid, sourceId);
    if (evidence.deducted) {
      // 형제가 차감까지 하고 원장을 못 닫았다. 다시 깎지 않고 정산만 마무리한다(크론과 같은 판정).
      await db.updateOne(
        MonthlyCreditLedger,
        { ...ledgerFilter(uid, sourceId), ...UNSETTLED_FILTER },
        { $set: { beforeBalance: evidence.balance + cost, afterBalance: evidence.balance, settledAt: new Date(), updatedAt: new Date() } },
      );
      return finishSpend({ balance: evidence.balance, replayed: true, ledgerId: String(existing._id || "") });
    }

    /* 차감은 없었다 = 사용자는 과금되지 않았다. 죽은 예약을 걷어내고 이 요청이 이어받는다.
       삭제는 _id + 미정산 조건부라, 같은 순간 다른 요청이 먼저 이어받았으면 0건이 나오고 그때는
       진짜로 진행 중인 형제가 있는 것이므로 기존대로 409 다. */
    const removed = await db.deleteOne(MonthlyCreditLedger, { _id: existing._id, ...UNSETTLED_FILTER });
    if (Number(removed?.deletedCount || 0) !== 1) throw inProgress();
    if (!(await reserve())) throw inProgress();
  }

  // ── 2. lot 차감. 이미 올바른 CAS 를 **그대로** 쓴다(동결 대상 — 여기서 재구현하지 않는다).
  const deducted = await consumeLots({
    userId: uid,
    amount: cost,
    pushRequestId: sourceId,
    incrementUsed: true,
  });

  if (!deducted.ok && deducted.reason !== "ALREADY_PROCESSED") {
    /* 차감이 일어나지 않았다. 예약을 지워 다음 시도가 "형제가 진행 중"으로 오해하지 않게 한다 —
       지우지 않으면 재시도가 영영 409 만 받는 데드락이 된다. */
    await db.deleteOne(MonthlyCreditLedger, { ...ledgerFilter(uid, sourceId), ...UNSETTLED_FILTER });

    if(funding)await funding.releaseFortuneFunding(db,fundingClaim);
    if (deducted.reason === "INSUFFICIENT") {
      throw paymentError("INSUFFICIENT_MOONSTONE", "월정석이 부족합니다.", {
        required: cost,
        balance: Number(deducted.balance || 0),
      });
    }
    if (deducted.reason === "USER_NOT_FOUND") throw paymentError("UNAUTHORIZED", "로그인이 필요합니다.");
    // CONTENDED = 5회 write 가 모두 경합으로 실패 = 미차감. 장애가 아니라 동시성이므로 409 다.
    throw paymentError("MOONSTONE_CONTENDED", "월정석 사용이 일시적으로 지연되고 있습니다. 잠시 후 다시 시도해 주세요.", {
      sourceId,
    });
  }

  /* ALREADY_PROCESSED 인데 예약은 방금 새로 만들어졌다 = 이전 실행이 차감까지 하고 원장을 남기지
     못한 채 죽었다는 뜻이다(recentConsumeRequestIds 에 우리 sourceId 가 있는 것이 그 증거다).
     차감은 이미 됐으므로 다시 하지 않고, 아래 정산·지급만 이어서 마무리한다. */
  const afterBalance = Number(
    deducted.balance ?? deducted.user?.profileSubscription?.membershipCreditBalance ?? 0,
  );

  // ── 3. 정산. 관측된 잔액을 원장에 적어 예약을 확정으로 바꾼다.
  await db.updateOne(
    MonthlyCreditLedger,
    ledgerFilter(uid, sourceId),
    { $set: { beforeBalance: afterBalance + cost, afterBalance, settledAt: new Date(), updatedAt: new Date() } },
  );

  return finishSpend({ balance: afterBalance, replayed: deducted.reason === "ALREADY_PROCESSED", ledgerId: reservedLedgerId });
}

/**
 * 크론용. 예약만 남고 정산되지 않은 행을 마무리하거나 되돌린다.
 *
 * 판정 기준은 **차감이 실제로 일어났는가** 하나뿐이고, 그 증거는 사용자 문서의
 * recentConsumeRequestIds 다(lot CAS 가 차감과 같은 갱신에서 함께 넣는다 — 둘은 한 세트다).
 */
export async function settleOrphanSpends(db, { now = new Date(), olderThanMs = 5 * 60_000, limit = 50 } = {}) {
  const cutoff = new Date(now.getTime() - olderThanMs);
  const orphans = await db.find(
    MonthlyCreditLedger,
    { type: SPEND, ...UNSETTLED_FILTER, createdAt: { $lt: cutoff } },
    { limit },
  );

  let settled = 0;
  let reverted = 0;
  for (const row of orphans) {
    const { deducted, balance } = await readSpendEvidence(db, row.userId, row.sourceId);

    if (deducted) {
      await db.updateOne(MonthlyCreditLedger, { _id: row._id }, {
        $set: { beforeBalance: balance + Number(row.amount || 0), afterBalance: balance, settledAt: now, updatedAt: now },
      });
      settled += 1;
    } else {
      // 차감이 없었다 = 사용자는 과금되지 않았다. 예약만 걷어낸다.
      await db.deleteOne(MonthlyCreditLedger, { _id: row._id, ...UNSETTLED_FILTER });
      reverted += 1;
    }
  }
  return { scanned: orphans.length, settled, reverted };
}

export const __moonstoneTestUtils = { SPEND, ledgerFilter };
