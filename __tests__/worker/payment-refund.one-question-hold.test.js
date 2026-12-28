/**
 * @jest-environment node
 *
 * 연이 한 질문의 운영자 환불: 결제 취소를 요청하기 전에 상담을 멈추고, 결제사가 분명히 거절했을 때만 다시 연다.
 */
import { jest } from "@jest/globals";
import { makeFakePaymentDb } from "../fixtures/fake-payment-db.mjs";

const cancelPortOnePayment = jest.fn(), fetchPortOnePayment = jest.fn();
const Payment = {};
let db, refundPaymentAsOperator, order;

beforeAll(async () => {
  await Promise.all([
    jest.unstable_mockModule("../../worker/lib/db.js", () => ({ mongoose: { Types: { ObjectId: { isValid: () => true } } }, withMongoRetry: async (_env, fn) => fn(), isTransientMongoError: () => false })),
    jest.unstable_mockModule("../../worker/lib/models.js", () => ({
      CONTENT_ENTITLEMENT_STATUSES: { REFUNDED: "REFUNDED", CANCELLED: "CANCELLED" },
      Payment, User: {}, PointHistory: {}, MonthlyCreditLedger: {},
    })),
    jest.unstable_mockModule("../../worker/lib/portone.js", () => ({ cancelPortOnePayment, fetchPortOnePayment, getPortOneConfig: jest.fn() })),
    jest.unstable_mockModule("../../worker/lib/content-unlocks.js", () => ({ revokePaymentContentAccess: jest.fn() })),
    jest.unstable_mockModule("../../worker/lib/monthly-credit-lots.js", () => ({ ensureLotsForBalance: jest.fn() })),
    jest.unstable_mockModule("../../worker/lib/monthly-credit-store.js", () => ({ consumeMonthlyCreditLots: jest.fn() })),
  ]);
  ({ refundPaymentAsOperator } = await import("../../worker/lib/payment-refund.js"));
});

beforeEach(() => {
  jest.resetAllMocks();
  db = makeFakePaymentDb();
  order = { _id: "pay-1", merchantUid: "order-1", paymentAmount: 3000, status: "paid", featureKey: "fortune-chat-one-question-core", metadata: {} };
  db.rows.push(order);
  Payment.updateOne = (filter, update) => db.updateOne(Payment, filter, update);
  Payment.findByIdAndUpdate = (_id, update) => db.findOneAndUpdate(Payment, { _id }, update, { returnDocument: "after" });
});

const suspended = () => db.rows[0].metadata.yeongnyangiRefundPending === true;
const refund = () => refundPaymentAsOperator({ env: {}, payment: { ...order } });
const rejected = (status, code) => Object.assign(new Error("rejected"), { status, code });

test("상담은 결제 취소를 요청하기 전에 멈춘다", async () => {
  let before;
  cancelPortOnePayment.mockImplementation(async () => { before = suspended(); throw rejected(409, "PAYMENT_ALREADY_CANCELLED"); });
  fetchPortOnePayment.mockResolvedValue({ status: "cancelled" });
  await refund();
  expect(before).toBe(true);
  expect(suspended()).toBe(true);
});

test.each([[403, "FORBIDDEN"], [502, "PG_PROVIDER"]])("결제사가 거절했고(%s %s) 결제가 그대로면 상담을 다시 연다", async (status, code) => {
  cancelPortOnePayment.mockRejectedValue(rejected(status, code));
  fetchPortOnePayment.mockResolvedValue({ status: "paid" });
  expect(await refund()).toMatchObject({ ok: false, status: 502, code: "PORTONE_CANCEL_REQUEST_FAILED" });
  expect(db.rows[0].metadata).toEqual({});
});

test.each([["시간 초과", new Error("timed out")], ["결제사 장애", rejected(503, "UNAVAILABLE")], ["요청 과다", rejected(429, "RATE")]])(
  "%s 는 취소 여부를 모르므로 멈춘 채로 둔다", async (_name, error) => {
    cancelPortOnePayment.mockRejectedValue(error);
    fetchPortOnePayment.mockResolvedValue({ status: "paid" });
    await refund();
    expect(suspended()).toBe(true);
  });

test.each([["일부 취소", async () => ({ status: "cancelled" })], ["조회 실패", async () => { throw new Error("lookup failed"); }]])(
  "거절 뒤 %s 이면 멈춘 채로 둔다", async (_name, lookup) => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    cancelPortOnePayment.mockRejectedValue(rejected(409, "CONFLICT"));
    fetchPortOnePayment.mockImplementation(lookup);
    await refund();
    expect(suspended()).toBe(true);
    warn.mockRestore();
  });

test("자동 환불이 이미 예약한 결제는 운영자 환불이 거절돼도 풀지 않는다", async () => {
  order.metadata.yeongnyangiRefundPending = true;
  cancelPortOnePayment.mockRejectedValue(rejected(403, "FORBIDDEN"));
  fetchPortOnePayment.mockResolvedValue({ status: "paid" });
  await refund();
  expect(db.rows[0].metadata).toEqual({ yeongnyangiRefundPending: true });
});

test("영냥이 상담의 운영자 환불은 전과 같다", async () => {
  order.featureKey = "yeongnyangi-saju-mackerel";
  cancelPortOnePayment.mockRejectedValue(rejected(403, "FORBIDDEN"));
  await refund();
  expect(db.rows[0].metadata).toEqual({ yeongnyangiRefundPending: true });
  expect(fetchPortOnePayment).not.toHaveBeenCalled();
});
