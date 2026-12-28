/** @jest-environment node */
import { jest } from "@jest/globals";
const create = jest.fn();
const findExisting = jest.fn();
// 요약 집계 mock: $match 의 단순 등호 조건만 흉내 내 seed 를 걸러 rating 별로 센다.
let summarySeed = [];
const aggregate = jest.fn(async (pipeline) => {
  const match = pipeline[0]?.$match || {};
  const rows = summarySeed.filter((doc) => Object.entries(match).every(([key, test]) => {
    if (test && typeof test === "object" && "$ne" in test) return doc[key] !== test.$ne;
    return doc[key] === test;
  }));
  const counts = new Map();
  for (const doc of rows) counts.set(doc.rating, (counts.get(doc.rating) || 0) + 1);
  return [...counts].map(([rating, count]) => ({ _id: rating, count }));
});
let authenticated = true;
const usage = jest.fn(async () => ({ featureKey: "tarot-year-fortune", sources: ["payment"] }));
let handleReviewRoutes;
const createReviewMail = jest.fn((summary, kind) => ({
  ...summary, kind, eventId: "event-" + createReviewMail.mock.calls.length,
}));
const scheduleOperatorMail = jest.fn(async () => {});
const findOneAndUpdate = jest.fn();
const findOne = jest.fn(() => ({ lean: findExisting, select: () => ({ lean: findExisting }) }));
beforeAll(async () => {
  await jest.unstable_mockModule("../../worker/lib/db.js", () => ({
    connectDb: async () => {}, withMongoRetry: async (_env, operation) => operation(),
  }));
  await jest.unstable_mockModule("../../worker/lib/auth.js", () => ({
    requireUserFromRequest: async () => authenticated ? ({ userId: "507f1f77bcf86cd799439011", name: "mock" }) : null,
    isAuthDbInfraError: () => false,
  }));
  await jest.unstable_mockModule("../../worker/lib/models.js", () => ({
    User: { findById: () => ({ select: () => ({ lean: async () => ({ name: "mock" }) }) }) },
  }));
  await jest.unstable_mockModule("../../worker/lib/review-models.js", () => ({
    PUBLIC_REVIEW_STATUS: "approved", REVIEW_BODY_MAX_LENGTH: 1000, REVIEW_BODY_MIN_LENGTH: 20, REVIEW_TITLE_MAX_LENGTH: 60,
    Review: { create, aggregate, findOne, findOneAndUpdate },
  }));
  await jest.unstable_mockModule("../../worker/lib/review-eligibility.js", () => ({
    findUsedReviewProduct: usage, listReviewableProducts: async () => [],
    resolveUsageVerification: () => ({ isVerifiedPurchase: true, usageSource: "purchase" }),
  }));
  await jest.unstable_mockModule("../../worker/lib/operator-mail.js", () => ({ createReviewMail, scheduleOperatorMail }));
  ({ handleReviewRoutes } = await import("../../worker/routes/reviews.js"));
});
beforeEach(() => {
  jest.clearAllMocks();
  authenticated = true;
  findExisting.mockResolvedValue(null);
  usage.mockResolvedValue({ featureKey: "tarot-year-fortune", sources: ["payment"] });
  create.mockResolvedValue({ _id: "507f1f77bcf86cd799439099" });
});
const request = () => new Request("https://mock.local/api/reviews", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ productId: "tarot", rating: 4, body: "카드 설명이 구체적이라 지금 고민을 정리하는 데 도움이 되었어요." }),
});
const socialRequest = (override = {}) => new Request('https://mock.local/api/reviews', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: 'tarot', rating: 1, title: '아쉬운 점', body: '카드 설명은 좋았지만 조금 더 구체적인 조언이 있었으면 좋겠어요.', submissionId: '507f1f77bcf86cd799439099', socialProof: { platform: 'threads', url: 'https://www.threads.com/@reader/post/123', disclosed: true }, ...override }) });
test('SNS evidence and low ratings remain pending', async () => {
  expect((await handleReviewRoutes(socialRequest(), {})).status).toBe(201);
  expect(create).toHaveBeenCalledWith(expect.objectContaining({ rating: 1, status: 'pending', socialProof: { platform: 'threads', url: 'https://www.threads.com/@reader/post/123', disclosed: true } }));
});
test('invalid proof, missing disclosure, and unauthenticated requests cannot submit', async () => {
  expect((await handleReviewRoutes(socialRequest({ socialProof: { platform: 'threads', url: 'javascript:alert(1)', disclosed: true } }), {})).status).toBe(400);
  expect((await handleReviewRoutes(socialRequest({ socialProof: { platform: 'threads', url: 'https://www.threads.com/@reader/post/123', disclosed: false } }), {})).status).toBe(400);
  authenticated = false;
  expect((await handleReviewRoutes(socialRequest(), {})).status).toBe(401);
  expect(create).not.toHaveBeenCalled();
});
test('same account and product may submit again with a new identity', async () => {
  expect((await handleReviewRoutes(socialRequest(), {})).status).toBe(201);
  expect((await handleReviewRoutes(socialRequest({ submissionId: '507f1f77bcf86cd799439098' }), {})).status).toBe(201);
  expect(create).toHaveBeenCalledTimes(2);
});
test('lost response retries are idempotent and changed payloads conflict', async () => {
  create.mockRejectedValueOnce(Object.assign(new Error('duplicate'), { code: 11000 }));
  const payload = await socialRequest().json();
  findExisting.mockResolvedValue({ ...payload, status: 'pending' });
  const response = await handleReviewRoutes(socialRequest(), {});
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ idempotent: true });
  expect(scheduleOperatorMail).not.toHaveBeenCalled();
  create.mockRejectedValueOnce(Object.assign(new Error('duplicate'), { code: 11000 }));
  expect((await handleReviewRoutes(socialRequest({ body: '새로운 내용으로 다시 제출하는 별도의 후기입니다.' }), {})).status).toBe(409);
});
test("제출은 pending이며 서버 이용 기록으로 인증한다", async () => {
  const response = await handleReviewRoutes(request(), {});
  expect(response.status).toBe(201);
  expect(await response.json()).toMatchObject({ status: "pending" });
  expect(create).toHaveBeenCalledWith(expect.objectContaining({ status: "pending", userId: "507f1f77bcf86cd799439011", isVerifiedPurchase: true, publicConsent: false }));
});
test("별점만으로 비공개 후기를 접수하고 빠른 후기 태그는 허용 목록만 저장한다", async () => {
  const response = await handleReviewRoutes(new Request("https://mock.local/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: "tarot", rating: 3, body: "", quickTags: ["조금 아쉬웠어요", "임의 태그"], publicConsent: false }) }), {});
  expect(response.status).toBe(201);
  expect(await response.json()).toMatchObject({ publicConsent: false, rewardStatus: "public_consent_required" });
  expect(create).toHaveBeenCalledWith(expect.objectContaining({ body: "", quickTags: ["조금 아쉬웠어요"], publicConsent: false }));
});
test("중복은 409로 반환하고 이용 기록 없는 제출은 403으로 막는다", async () => {
  create.mockRejectedValueOnce(Object.assign(new Error("duplicate"), { code: 11000 }));
  expect((await handleReviewRoutes(request(), {})).status).toBe(409);
  usage.mockResolvedValueOnce(null);
  expect((await handleReviewRoutes(request(), {})).status).toBe(403);
  expect(create).toHaveBeenCalledTimes(1);
});
test("균형 빠른 태그(긍정·아쉬움)는 허용 목록에 있어 저장된다", async () => {
  const quickTags = ["설명이 이해하기 쉬웠어요", "기대와 달랐어요", "더 구체적이면 좋겠어요"];
  const response = await handleReviewRoutes(new Request("https://mock.local/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: "tarot", rating: 3, body: "", quickTags, publicConsent: false }) }), {});
  expect(response.status).toBe(201);
  expect(create).toHaveBeenCalledWith(expect.objectContaining({ quickTags }));
});
test("요약 verifiedOnly=1 은 운영진 등록 후기(isVerifiedPurchase:false)를 빼고 센다", async () => {
  const base = { status: "approved", productId: "new-year", publicConsent: true, privacyHold: false };
  summarySeed = [
    { ...base, rating: 5, isVerifiedPurchase: true, createdByAdmin: false },
    { ...base, rating: 3, isVerifiedPurchase: true, createdByAdmin: false },
    { ...base, rating: 5, isVerifiedPurchase: false, createdByAdmin: true },
    { ...base, rating: 5, isVerifiedPurchase: false, createdByAdmin: true },
  ];
  const all = await (await handleReviewRoutes(new Request("https://mock.local/api/reviews/summary?productId=new-year"), {})).json();
  const verified = await (await handleReviewRoutes(new Request("https://mock.local/api/reviews/summary?productId=new-year&verifiedOnly=1"), {})).json();
  expect(all).toMatchObject({ total: 4, verifiedOnly: false });
  expect(verified).toMatchObject({ total: 2, average: 4, verifiedOnly: true, distribution: { 5: 1, 3: 1 } });
  expect(aggregate).toHaveBeenLastCalledWith([expect.objectContaining({ $match: expect.objectContaining({ productId: "new-year", isVerifiedPurchase: true }) }), expect.anything()]);
});
test("공개 상품 API의 보상 조건은 기존 승인 보상 상수에서 나온다", async () => {
  const response = await handleReviewRoutes(new Request("https://mock.local/api/reviews/products"), {});
  expect((await response.json()).rewardPolicy).toEqual({ amount: 100, valueKRW: 1000, social: { amount: 3000, valueKRW: 30000 }, currency: "moonstone", trigger: "approved" });
});

describe("후기 운영자 메일", () => {
  const id = "507f1f77bcf86cd799439099";
  const initial = {
    _id: id, productId: "tarot", productName: "이전 표시명", rating: 4,
    status: "pending", body: "기존 후기", quickTags: [], publicConsent: false,
  };
  const patch = (fields) => new Request("https://mock.local/api/reviews/" + id, {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(fields),
  });
  test("접수와 함께 서버 상품명·별점·상태만 저장하고 같은 이벤트를 예약한다", async () => {
    const env = {}, ctx = { waitUntil: jest.fn() };
    const response = await handleReviewRoutes(socialRequest({ productName: "입력값" }), env, ctx);
    expect(response.status).toBe(201);
    const [saved] = create.mock.calls[0];
    expect(saved.productName).not.toBe("입력값");
    expect(createReviewMail).toHaveBeenCalledWith({ productName: saved.productName, rating: 1, status: "pending" }, "new");
    expect(saved.operatorMail).toEqual([createReviewMail.mock.results[0].value]);
    expect(scheduleOperatorMail).toHaveBeenCalledTimes(1);
    expect(scheduleOperatorMail).toHaveBeenCalledWith(env, ctx, "review", id, saved.operatorMail[0].eventId);
    expect(await response.json()).not.toHaveProperty("operatorMail");
  });
  test.each([
    ["pending", { rating: 3 }, 3],
    ["pending", { body: "수정한 후기" }, 4],
    ["pending", { quickTags: ["기대와 달랐어요"] }, 4],
    ["approved", { publicConsent: true }, 4],
  ])("%s 상태에서 %j 변경 시 별도 이벤트로 저장한다", async (status, fields, rating) => {
    findExisting.mockResolvedValueOnce({ ...initial, status });
    findOneAndUpdate.mockImplementationOnce((_, change) => ({ lean: async () => ({ ...initial, ...change.$set }) }));
    const response = await handleReviewRoutes(patch(fields), {});
    expect(response.status).toBe(200);
    expect(createReviewMail).toHaveBeenCalledWith({ productName: expect.any(String), rating, status: "pending" }, "edit");
    const mail = createReviewMail.mock.results[0].value;
    expect(mail.productName).not.toBe(initial.productName);
    expect(findOneAndUpdate.mock.calls[0][1].$push).toEqual({ operatorMail: mail });
    expect(scheduleOperatorMail).toHaveBeenCalledWith({}, undefined, "review", id, mail.eventId);
  });
  test("같은 내용을 저장해도 알림을 추가하지 않는다", async () => {
    findExisting.mockResolvedValueOnce(initial);
    findOneAndUpdate.mockReturnValueOnce({ lean: async () => initial });
    expect((await handleReviewRoutes(patch({ rating: 4, body: initial.body, quickTags: [] }), {})).status).toBe(200);
    expect(findOneAndUpdate.mock.calls[0][1]).not.toHaveProperty("$push");
    expect(createReviewMail).not.toHaveBeenCalled();
    expect(scheduleOperatorMail).not.toHaveBeenCalled();
  });
  test.each([true, false])("중복 수정은 저장을 반복하지 않고 이 요청이 저장한 이벤트만 예약한다 (같은 요청 %s)", async (sameRequest) => {
    findExisting.mockResolvedValueOnce(initial);
    findOneAndUpdate.mockImplementationOnce((filter, change) => {
      const { eventId } = change.$push.operatorMail;
      expect(filter).toMatchObject({ rating: 4, status: "pending", "operatorMail.eventId": { $ne: eventId } });
      findExisting.mockResolvedValueOnce({ ...initial, rating: 5, operatorMail: [{ eventId: sameRequest ? eventId : "other" }] });
      return { lean: async () => null };
    });
    expect((await handleReviewRoutes(patch({ rating: 5 }), {})).status).toBe(200);
    expect(findOne.mock.calls[1][0]).toMatchObject({ _id: id, rating: 5 });
    expect(findOneAndUpdate).toHaveBeenCalledTimes(1);
    expect(scheduleOperatorMail).toHaveBeenCalledTimes(sameRequest ? 1 : 0);
  });
  test("다른 수정과 충돌하면 덮어쓰거나 알리지 않는다", async () => {
    findExisting.mockResolvedValueOnce(initial);
    findOneAndUpdate.mockReturnValueOnce({ lean: async () => null });
    expect((await handleReviewRoutes(patch({ rating: 5 }), {})).status).toBe(409);
    expect(scheduleOperatorMail).not.toHaveBeenCalled();
  });
});
