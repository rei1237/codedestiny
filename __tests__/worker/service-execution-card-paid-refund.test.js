/**
 * @jest-environment node
 *
 * V2 카드 단건 결제 건의 자동환불 회귀 테스트.
 *
 * `runPaymentCancel` 은 Payment 상태가 success·fulfilled 일 때만 환불했는데, V2 승인의 종착
 * 상태는 `worker/payments/orders.js` markOrderPaid 가 쓰는 `status:"paid"`(orderState
 * "PAID_VERIFIED") 다. 같은 Payment 컬렉션을 읽으므로, V2 로 결제한 모든 건이 생성 실패 시
 * `PAYMENT_NOT_SUCCESS` 로 조용히 skip 되고 돈이 그대로 남았다 — ServiceExecutionTransaction
 * 을 쓰는 유료 라우트 전체에 걸린 결함이다.
 *
 * 🔴 이 파일이 무는 것:
 *   1. status "paid" 카드 건에서 PortOne 취소가 실제로 불린다.
 *   2. 구 상태 "success" 도 계속 환불된다(회귀 방지).
 *   3. 승인 전 상태("pending")는 여전히 환불하지 않는다 — 넓히기가 fail-open 이 되면 안 된다.
 *
 * PortOne·DB 는 전부 목이다 — 실호출·실결제 0건.
 */
import { jest } from "@jest/globals";
import mongoose from "mongoose";

const USER_ID = "64b7f2a1c3d4e5f601234567";
const EXECUTION_ID = "64b7f2a1c3d4e5f6012345aa";
const PAYMENT_ID = "64b7f2a1c3d4e5f6012345cc";
const MERCHANT_UID = "cd-order-v2-001";

let failServiceExecution, runPaymentCancel, startServiceExecution, sweepStaleServiceExecutions;
let hdReport;
let cancelPortOnePaymentMock;
let fetchPortOnePaymentMock;
let executions;
let payments;
let paymentUpdates;

function thenableWithLean(value) {
  const promise = Promise.resolve(value);
  promise.lean = () => Promise.resolve(value);
  promise.sort = () => thenableWithLean(value);
  return promise;
}

function applySet(target, update) {
  for (const [path, value] of Object.entries(update.$set || {})) {
    const parts = path.split(".");
    let cursor = target;
    while (parts.length > 1) {
      const key = parts.shift();
      if (!cursor[key] || typeof cursor[key] !== "object") cursor[key] = {};
      cursor = cursor[key];
    }
    cursor[parts[0]] = value;
  }
  for (const [path, value] of Object.entries(update.$inc || {})) {
    target[path] = Number(target[path] || 0) + Number(value);
  }
}

/** runPaymentCancel 의 $or 조회를 그대로 흉내낸다 — merchantUid 든 impUid 든 같은 문서를 찾는다. */
function matchPayment(filter) {
  const clauses = Array.isArray(filter?.$or) ? filter.$or : [filter];
  return payments.find((doc) => clauses.some((clause) => Object.entries(clause)
    .every(([field, value]) => String(doc[field] || "") === String(value)))) || null;
}

beforeAll(async () => {
  jest.unstable_mockModule("../../worker/lib/db.js", () => ({
    connectDb: jest.fn(async () => {}),
    withMongoRetry: async (_env, op) => op(),
    isTransientMongoError: () => false,
    mongoose,
  }));

  jest.unstable_mockModule("../../worker/lib/models.js", () => ({
    PaidExecutionRecord: { findOne: () => ({lean: async () => null}) },
    CONTENT_ENTITLEMENT_STATUSES: { REFUNDED: "refunded" },
    ServiceExecutionTransaction: {
      findById: (id) => thenableWithLean(executions.find((doc) => String(doc._id) === String(id)) || null),
      findOne: (filter) => thenableWithLean(
        executions.find((doc) => Object.entries(filter).every(
          ([field, value]) => (field === "userId" ? String(doc.userId) === String(value) : String(doc[field]) === String(value)),
        )) || null,
      ),
      findOneAndUpdate: (filter, update, options = {}) => {
        // _id 없는 호출은 둘뿐이다: startServiceExecution 의 upsert(executionKey)와 타임아웃 스윕의 잠금(status pending).
        // 이 목은 시각 조건을 보지 않으므로 pending 인 원장은 전부 타임아웃된 것으로 스윕에 잡힌다.
        let target = executions.find((doc) => (filter._id ? String(doc._id) === String(filter._id)
          : !filter.executionKey || doc.executionKey === filter.executionKey) && (!filter.status || doc.status === filter.status));
        if (!target && options.upsert) {
          target = { _id: EXECUTION_ID, ...update.$setOnInsert };
          executions.push(target);
        }
        if (!target) return thenableWithLean(null);
        applySet(target, update);
        return thenableWithLean(target);
      },
      async updateOne(filter, update) {
        const target = executions.find((doc) => String(doc._id) === String(filter._id));
        if (!target) return { matchedCount: 0, modifiedCount: 0 };
        if (filter.status && target.status !== filter.status) return { matchedCount: 0, modifiedCount: 0 };
        applySet(target, update);
        return { matchedCount: 1, modifiedCount: 1 };
      },
    },
    MonthlyCreditLedger: { findOne: () => thenableWithLean(null), create: async (doc) => doc, updateOne: async () => ({}) },
    PointHistory: { findOne: () => thenableWithLean(null), updateOne: async () => ({ matchedCount: 0, modifiedCount: 0 }) },
    Payment: {
      findOne: (filter) => thenableWithLean(matchPayment(filter)),
      async updateOne(filter, update) {
        paymentUpdates.push({ filter, update });
        const target = payments.find((doc) => String(doc._id) === String(filter._id));
        if (target && filter['metadata.serviceRefundClaimedAt'] && target.metadata?.serviceRefundClaimedAt) return {matchedCount:0,modifiedCount:0};
        if (target) applySet(target, update);
        return { matchedCount: target ? 1 : 0, modifiedCount: target ? 1 : 0 };
      },
    },
    User: { findById: () => thenableWithLean(null), findByIdAndUpdate: () => thenableWithLean(null) },
    // checkpoint-refund-guard.js 가 환불 전에 저장된 리포트를 읽는다(완료·이어쓰기 가능이면 환불하지 않는다).
    HumanDesignReport: { findOne: () => ({ select: () => ({ lean: async () => hdReport }) }) },
  }));
  // 이용권 사용 증빙 id 만 쓴다(runPassQuotaRefund). 카드 주문에는 그 증빙 행이 없다 — PointHistory 목이 null 을 돌려준다.
  jest.unstable_mockModule("../../worker/payments/passes.js", () => ({
    passUsageEvidenceId: (userId, featureKey, requestId) => `pass-use:${userId}:${featureKey}:${requestId}`,
  }));

  jest.unstable_mockModule("../../worker/lib/monthly-credit-store.js", () => ({
    restoreMonthlyCreditLot: jest.fn(async () => ({})),
  }));
  jest.unstable_mockModule("../../worker/lib/moonstone-spend-proof.js", () => ({
    findMoonstoneSpendEvidence: jest.fn(async () => null),
  }));

  cancelPortOnePaymentMock = jest.fn(async () => ({ cancelled: true, status: "cancelled" }));
  fetchPortOnePaymentMock = jest.fn(async () => ({status:"cancelled",rawV2:{status:"CANCELLED"}}));
  jest.unstable_mockModule("../../worker/lib/portone.js", () => ({
    cancelPortOnePayment: cancelPortOnePaymentMock,
    fetchPortOnePayment: fetchPortOnePaymentMock,
  }));
  jest.unstable_mockModule("../../worker/lib/content-unlocks.js", () => ({
    revokePaymentContentAccess: jest.fn(async () => ({ unlockRevoked: true })),
  }));

  jest.unstable_mockModule('../../worker/payments/db.js',()=>({createPaymentContext:x=>x,withPaymentDb:async(_e,_c,fn)=>fn({transaction:async cb=>cb({findOne:async()=>null})})}));
  ({ failServiceExecution, runPaymentCancel, startServiceExecution, sweepStaleServiceExecutions } = await import("../../worker/lib/service-execution-task.js"));
});

/** 카드 단건 결제로 열린 실행 1건 + 그 Payment 1건을 세운다. */
function seed(paymentStatus) {
  jest.clearAllMocks();
  fetchPortOnePaymentMock.mockResolvedValue({status:"cancelled",rawV2:{status:"CANCELLED"}});
  cancelPortOnePaymentMock.mockResolvedValue({cancelled:true});
  paymentUpdates = [];
  payments = [{
    _id: PAYMENT_ID,
    userId: USER_ID,
    featureKey: "master-love-codex",
    merchantUid: MERCHANT_UID,
    impUid: "pg-tx-v2-001",
    status: paymentStatus,
    orderState: paymentStatus === "paid" ? "PAID_VERIFIED" : "",
    paymentType: "digital_content",
    accessType: "single_purchase",
    paymentMethod: "card",
    paymentAmount: 9900,
    chargedPoints: 0,
  }];
  executions = [{
    _id: EXECUTION_ID,
    userId: USER_ID,
    executionKey: `master-love-codex:${MERCHANT_UID}`,
    status: "pending",
    featureKey: "master-love-codex",
    serviceId: "master-love-codex",
    cost: 0,
    paymentRef: { merchantUid: MERCHANT_UID },
    merchantUid: MERCHANT_UID,
    retryCount: 0,
    maxRetries: 5,
    metadata: { serviceKey: "master-love-codex" },
  }];
}

async function failOnce() {
  return failServiceExecution({}, USER_ID, {
    executionKey: `master-love-codex:${MERCHANT_UID}`,
    reasonCode: "generation_failed",
    reasonMessage: "Chapter generation failed.",
    forceRefundOnClose: true,
  });
}

test('V2 종착 상태 "paid" 카드 결제가 자동 환불된다', async () => {
  seed("paid");
  await failOnce();

  // 🔴 이 단언이 회귀의 정본이다 — "paid" 를 빼면 호출 0회로 돌아간다.
  expect(cancelPortOnePaymentMock).toHaveBeenCalledTimes(1);
  expect(cancelPortOnePaymentMock).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
    merchantUid: MERCHANT_UID,
    checksum: 9900,
  }));
  expect(payments[0].status).toBe("cancelled");
  expect(payments[0].orderState).toBe("CANCELLED");
});

test('구 종착 상태 "success" 도 계속 환불된다', async () => {
  seed("success");
  await failOnce();

  expect(cancelPortOnePaymentMock).toHaveBeenCalledTimes(1);
  expect(payments[0].status).toBe("cancelled");
});

test("승인 전 주문은 여전히 환불하지 않는다", async () => {
  seed("pending");
  await failOnce();

  expect(cancelPortOnePaymentMock).not.toHaveBeenCalled();
  expect(payments[0].status).toBe("pending");
});

test.each([
  [{ userId: '64b7f2a1c3d4e5f601234568' }, 'PAYMENT_OWNER_MISMATCH'],
  [{ featureKey: 'different-product' }, 'PAYMENT_FEATURE_MISMATCH'],
  [{ paymentType: 'membership_pass' }, 'PASS_PURCHASE_NOT_CONSULTATION_REFUND'],
])('다른 계정·상품 또는 이용권 구매는 상담 실패로 취소하지 않는다: %s', async (change, reason) => {
  seed('paid');
  Object.assign(payments[0], change);
  const result = await runPaymentCancel({}, { merchantUid: MERCHANT_UID }, 'generation failed', executions[0]);
  expect(result).toMatchObject({ cancelled: false, reason });
  expect(cancelPortOnePaymentMock).not.toHaveBeenCalled();
  expect(payments[0].status).toBe('paid');
});

test('a geomancy run cancels a card payment recorded under its gate key openGeomancyOracle only', async () => {
  seed('paid');
  payments[0].featureKey = 'openGeomancyOracle';
  expect(await runPaymentCancel({}, { merchantUid: MERCHANT_UID }, 'failed', { ...executions[0], featureKey: 'tarot-mindscan' })).toMatchObject({ cancelled: false, reason: 'PAYMENT_FEATURE_MISMATCH' });
  expect(cancelPortOnePaymentMock).not.toHaveBeenCalled();
  expect(await runPaymentCancel({}, { merchantUid: MERCHANT_UID }, 'failed', { ...executions[0], featureKey: 'geomancy' })).toMatchObject({ cancelled: true });
  expect(cancelPortOnePaymentMock).toHaveBeenCalledTimes(1);
});
test('lost PG response is reconciled without a second cancellation request',async()=>{
 seed('paid');cancelPortOnePaymentMock.mockRejectedValueOnce(new Error('response lost'));fetchPortOnePaymentMock.mockRejectedValueOnce(new Error('lookup unavailable'));
 expect(await runPaymentCancel({}, {merchantUid:MERCHANT_UID},'failed',executions[0])).toMatchObject({cancelled:false,adminReviewRequired:true});
 expect(payments[0].status).toBe('paid');
 expect(await runPaymentCancel({}, {merchantUid:MERCHANT_UID},'failed',{...executions[0],executionKey:'different-attempt'})).toMatchObject({cancelled:true});
 expect(cancelPortOnePaymentMock).toHaveBeenCalledTimes(1);
});
test('parallel attempts for one payment issue a single cancel POST',async()=>{
 seed('paid');await Promise.all([runPaymentCancel({}, {merchantUid:MERCHANT_UID},'failed',executions[0]),runPaymentCancel({}, {merchantUid:MERCHANT_UID},'failed',{...executions[0],executionKey:'other-attempt'})]);
 expect(cancelPortOnePaymentMock).toHaveBeenCalledTimes(1);
});
test('partial cancellation is not treated as full refund or access revocation',async()=>{
 seed('paid');fetchPortOnePaymentMock.mockResolvedValue({status:'cancelled',rawV2:{status:'PARTIAL_CANCELLED'}});
 expect(await runPaymentCancel({}, {merchantUid:MERCHANT_UID},'failed',executions[0])).toMatchObject({cancelled:false,adminReviewRequired:true});expect(payments[0].status).toBe('paid');
});


// ── 2026-12-06 재발 방지: 휴먼 디자인 카드·간편결제 주문 ────────────────────────────────────────
// 그 라우트는 실행 원장에 Payment _id(sourceTransactionId)만 남겨, 생성 실패를 확정해도 카드 취소가
// 찾을 PG 참조가 없어 건너뛰었다(원장 failed/refund_failed, Payment 는 paid 그대로).
const HD = "human-design-report", HD_REQUEST = "hd-req-001", HD_REPORT_ID = `${HD}:${USER_ID}:inputhash:ko`;
const HD_PAYMENT_REF = { merchantUid: MERCHANT_UID, impUid: "pg-tx-v2-001" };

/** worker/routes/human-design-report.js openRefundableExecution 이 보내는 모양 그대로 새 원장을 연다. */
async function openHumanDesign({ payment, reportStatus = "generation_failed" } = {}) {
  seed("paid");
  Object.assign(payments[0], { featureKey: HD, requestId: HD_REQUEST });
  executions = [];
  hdReport = { status: reportStatus, idempotencyKey: HD_REQUEST, billingRequestId: HD_REQUEST };
  await startServiceExecution({}, USER_ID, {
    executionKey: `${HD}:${HD_REQUEST}`, requestId: `${HD}:${HD_REQUEST}`, featureKey: HD, cost: 300,
    sourceTransactionId: PAYMENT_ID, ...(payment ? { payment } : {}), reportId: HD_REPORT_ID,
    reportType: "humanDesignPremiumReport", idempotencyKey: HD_REQUEST, metadata: { featureKey: HD, reportId: HD_REPORT_ID },
  });
}
/** 같은 라우트의 refundExecution 이 보내는 모양(즉시 실패·정체 확정 공통). */
const failHumanDesign = () => failServiceExecution({}, USER_ID, {
  executionKey: `${HD}:${HD_REQUEST}`, requestId: `${HD}:${HD_REQUEST}`, reportId: HD_REPORT_ID,
  reasonCode: "human_design_report_generation_failed", reasonMessage: "delivery stuck", failureStage: "generation", forceRefundOnClose: true,
});

test("휴먼 디자인 카드 주문: PG 참조가 실린 원장은 실패 확정 때 카드 취소가 정확히 1회 나가고, 다시 닫거나 스윕해도 더 나가지 않는다", async () => {
  await openHumanDesign({ payment: HD_PAYMENT_REF });
  expect(executions[0]).toMatchObject({ status: "pending", sourceTransactionId: PAYMENT_ID, paymentRef: HD_PAYMENT_REF, merchantUid: MERCHANT_UID });

  const first = await failHumanDesign();
  expect(first.settlement).toMatchObject({ status: "refunded", paymentResult: { cancelled: true } });
  expect(cancelPortOnePaymentMock).toHaveBeenCalledTimes(1);
  expect(cancelPortOnePaymentMock).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
    merchantUid: MERCHANT_UID, checksum: 9900, idempotencyKey: expect.stringContaining(PAYMENT_ID),
  }));
  expect(payments[0]).toMatchObject({ status: "cancelled", orderState: "CANCELLED" });
  expect(executions[0]).toMatchObject({ status: "refunded", refundStatus: "refunded" });

  // 두 번째 실패 신고와 타임아웃 스윕 두 번: 닫힌 원장은 다시 정산하지 않는다.
  expect(await failHumanDesign()).toMatchObject({ idempotent: true });
  expect(await sweepStaleServiceExecutions({}, { limit: 5 })).toMatchObject({ scanned: 0, refunded: 0 });
  expect(await sweepStaleServiceExecutions({}, { limit: 5 })).toMatchObject({ scanned: 0, refunded: 0 });
  expect(cancelPortOnePaymentMock).toHaveBeenCalledTimes(1);
});

test("휴먼 디자인 카드 주문: 실패 신고 없이 남은 생성 실패 원장도 스윕이 한 번만 취소한다", async () => {
  await openHumanDesign({ payment: HD_PAYMENT_REF });
  expect(await sweepStaleServiceExecutions({}, { limit: 5 })).toMatchObject({ scanned: 1, refunded: 1 });
  expect(await sweepStaleServiceExecutions({}, { limit: 5 })).toMatchObject({ scanned: 0, refunded: 0 });
  expect(cancelPortOnePaymentMock).toHaveBeenCalledTimes(1);
  expect(payments[0].status).toBe("cancelled");
});

test.each([
  ["completed", { status: "success", deliveryStatus: "delivered" }],
  ["partial", { status: "pending" }],
  ["delivery_pending", { status: "pending" }],
])("휴먼 디자인 카드 주문: 전달됐거나 저장분이 있는 리포트(%s)는 PG 참조가 있어도 환불하지 않는다", async (reportStatus, ledger) => {
  await openHumanDesign({ payment: HD_PAYMENT_REF, reportStatus });
  await failHumanDesign();
  await sweepStaleServiceExecutions({}, { limit: 2 });
  expect(cancelPortOnePaymentMock).not.toHaveBeenCalled();
  expect(payments[0]).toMatchObject({ status: "paid", orderState: "PAID_VERIFIED" });
  expect(payments[0].metadata?.serviceRefundClaimedAt).toBeUndefined();
  expect(executions[0]).toMatchObject({ ...ledger, refundStatus: "none" });
});

test("휴먼 디자인 카드 주문: PG 참조 없이 열린 기존 원장은 소급하지 않는다(취소 0회, 결제 그대로)", async () => {
  await openHumanDesign();
  expect(executions[0].paymentRef).toMatchObject({ merchantUid: "", impUid: "" });
  const result = await failHumanDesign();
  expect(result.settlement).toMatchObject({ status: "failed", paymentResult: { cancelled: false, skipped: true } });
  // 같은 요청이 PG 참조와 함께 다시 와도 이미 있는 원장은 바뀌지 않는다($setOnInsert).
  await startServiceExecution({}, USER_ID, { executionKey: `${HD}:${HD_REQUEST}`, featureKey: HD, sourceTransactionId: PAYMENT_ID, payment: HD_PAYMENT_REF });
  expect(executions).toHaveLength(1);
  expect(executions[0].paymentRef).toMatchObject({ merchantUid: "", impUid: "" });
  expect(cancelPortOnePaymentMock).not.toHaveBeenCalled();
  expect(payments[0].status).toBe("paid");
});
