/** @jest-environment node */
import { jest } from "@jest/globals";
import { clampPromptModelConfig } from '../../worker/lib/cms-prompts.js';
const cmsTokens = jest.fn();
// Stress fixture: preserve multi-part storage/lease failures at the former batch width.
// Production's one-part contract is covered by paid-llm-sequential.test.js.
const timeoutPolicy = jest.requireActual('../../worker/lib/sync-llm-timeout.js');
jest.unstable_mockModule('../../worker/lib/sync-llm-timeout.js', () => ({ ...timeoutPolicy, PAID_LLM_PARTS_PER_REQUEST: 2 }));


const uid = "64b7f2a1c3d4e5f601234567";
const body = { name: "검사", gender: "female", birthDate: "1993-07-21", birthTime: "09:00", birthPlace: { city: "서울", country: "KR", latitude: 37.5665, longitude: 126.978, timezone: "Asia/Seoul" }, topic: "전체 차트 해석" };
let release, card, settleDue, settleStuck, route, docs, provider, chart, fault, accessFault, accessQueue, passOrder, withdrawn, blocked, mode, userId, usage, refund, fetchBlock, lostConfirmation, passReceipt, passRefund, consume;
const clone = value => value == null ? value : structuredClone(value);
function query(value) { const result = Promise.resolve(value); result.lean = async () => clone(value); result.select = result.sort = () => result; return result; }
const getPath = (doc, key) => key.split(".").reduce((row, part) => row?.[part], doc);
function setPath(doc, key, value) { const parts = key.split("."); const last = parts.pop(); let row = doc; for (const part of parts) row = row[part] ??= {}; row[last] = value; }
const applySet = (doc, set) => { for (const [key, value] of Object.entries(clone(set))) setPath(doc, key, value); };
function matches(doc, filter) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === "$or") return value.some(row => matches(doc, row));
    const actual = getPath(doc, key);
    if (value && typeof value === "object" && Object.prototype.toString.call(value) !== "[object Date]") {
      if ("$exists" in value && (actual !== undefined && actual !== null) !== value.$exists) return false;
      if ("$ne" in value) return actual !== value.$ne;
      if ("$nin" in value) return !value.$nin.includes(actual);
      if ("$in" in value) return value.$in.includes(actual);
      if ("$lt" in value) return new Date(actual) < value.$lt;
      if ("$lte" in value) return new Date(actual) <= value.$lte;
      return "$exists" in value;
    }
    return String(actual) === String(value);
  });
}
function findQuery(rows) { const result = { sort: () => result, limit: n => findQuery(rows.slice(0, n)), select: () => result, lean: async () => clone(rows) }; return result; }
const model = {
  findOne: filter => { if (lostConfirmation) { lostConfirmation = false; return query(null); } return query(docs.find(doc => matches(doc, filter)) || null); },
  create: async fields => {
    if (docs.some(doc => doc.userId === fields.userId && doc.idempotencyKey === fields.idempotencyKey)) throw Object.assign(new Error("duplicate"), { code: 11000 });
    const doc = { ...clone(fields), createdAt: new Date(), updatedAt: new Date() }; docs.push(doc); return clone(doc);
  },
  findOneAndUpdate: (filter, update) => {
    if (fault && update.$set.status === fault.status) {
      const current = fault; fault = null;
      if (current.kind === "throw") throw new Error("mock storage");
      if (current.kind === "null") return query(null);
      if (current.kind === "confirm") lostConfirmation = true;
    }
    const doc = docs.find(row => matches(row, filter));
    if (doc) { applySet(doc, update.$set); doc.updatedAt = new Date(); }
    return query(doc || null);
  },
  updateOne: async (filter, update) => {
    const doc = docs.find(row => matches(row, filter));
    if (doc) { applySet(doc, update.$set); doc.updatedAt = new Date(Math.max(Date.now(), new Date(doc.updatedAt || 0).getTime() + 1)); }
    return { modifiedCount: doc ? 1 : 0 };
  },
  find: filter => findQuery(docs.filter(doc => matches(doc, filter))),
};
function prose(seed, length = 3650) {
  let text = `## 분석 ${seed}\n${seed}번의 태양 달 상승궁 수성 금성 화성 목성 토성 원소 균형 하우스 트랜짓 선택 기준 실천 루틴.\n`;
  for (let i = 0; text.replace(/\s/g, "").length < length; i++) text += `${seed}번 분석의 ${i}번째 관찰에서는 계산된 배치를 기준으로 생활의 선택을 살핍니다. `;
  return text;
}
beforeAll(async () => {
  const pass = await import("../../worker/lib/pass-consumption.js");
  jest.unstable_mockModule("../../worker/lib/pass-consumption.js", () => ({ ...pass,
    consumePassForFeature: (...args) => consume(...args), hasConsumedPassFeature: async () => passReceipt,
    refundPassUseEvidence: async (...args) => passRefund(...args) }));
  const db = await import("../../worker/lib/db.js");
  const auth = await import("../../worker/lib/auth.js");
  const models = await import("../../worker/lib/models.js");
  const access = await import("../../worker/lib/paid-feature-access.js");
  const gemini = await import("../../worker/lib/gemini.js");
  const swiss = await import("../../worker/lib/swiss-ephemeris.js");
  jest.unstable_mockModule("../../worker/lib/db.js", () => ({ ...db, connectDb: async () => {}, withMongoRetry: async (_env, work) => work() }));
  jest.unstable_mockModule("../../worker/lib/auth.js", () => ({ ...auth, getOptionalUserFromRequest: async () => ({ userId, authUserDoc: { _id: userId } }) }));
  jest.unstable_mockModule("../../worker/lib/models.js", () => ({ ...models, AstrologyAiConsultation: model, User: { findById: () => query({ _id: uid }), findOne: () => query({ _id: uid, status: withdrawn ? "withdrawn" : "active" }) },
    PaidExecutionRecord: { findOne: () => query(blocked === 0 ? {} : null), findOneAndUpdate: (...args) => { usage(...args); return query({}); } },
    Payment: { findOne: filter => query(filter.paymentType === "membership_pass" ? passOrder : blocked === 1 ? {} : mode === "paid" && filter.status.$in.includes("paid") ? { _id: uid, merchantUid: "payment" } : null) },
    PointHistory: { findOne: () => query(blocked === 2 ? {} : null) },
    MonthlyCreditLedger: { findOne: () => query(blocked === 3 ? {} : null) },
  }));
  jest.unstable_mockModule("../../worker/lib/paid-feature-access.js", () => ({ ...access, canAccessPaidFeature: async () => { if (accessFault?.()) throw new Error("mock access outage"); return { allowed: accessQueue.length ? accessQueue.shift() : mode === "pass", accessType: "pass" }; } }));
  jest.unstable_mockModule("../../worker/lib/moonstone-spend-proof.js", () => ({ findMoonstoneSpendEvidence: async () => mode === "monthly" ? {} : null }));
  jest.unstable_mockModule("../../worker/lib/gemini.js", () => ({ ...gemini, callGeminiText: (...args) => provider(...args) }));
  jest.unstable_mockModule("../../worker/lib/swiss-ephemeris.js", () => ({ ...swiss, getSwissWesternChart: (...args) => chart(...args) }));
  jest.unstable_mockModule("../../worker/lib/cms-prompts.js", () => ({
    cmsPromptText: async (_env, _key, text) => text,
    cmsPromptModelConfig: async (_env, _key, limits) => clampPromptModelConfig({ maxTokens: cmsTokens() }, limits),
  }));
  jest.unstable_mockModule("../../worker/lib/llm-cache-store.js", () => ({ createLlmCacheStore: () => null }));
  jest.unstable_mockModule("../../worker/lib/service-execution-task.js", () => ({ startServiceExecution: async () => ({}), completeServiceExecution: async () => ({}), failServiceExecution: (...args) => refund(...args) }));
  // card 는 카드 환불 갈래만 센다(refund 는 실행 가드 실패 처리와 카드 환불을 함께 센다).
  jest.unstable_mockModule("../../worker/lib/payment-refund.js", () => ({ autoRefundSinglePaymentDeliveryFailure: (...args) => { card(...args); return refund(...args); } }));
  jest.unstable_mockModule("../../worker/lib/billing-evidence-claim.js", () => ({ claimRequestBillingEvidence: async () => ({ ok: true }), evidenceClaimErrorBody: () => ({}), releaseRequestBillingEvidence: (...args) => release(...args) }));
  ({ handleAstrologyAiRoutes: route, settleDueAstrologyRetryRefunds: settleDue, settleStuckDelivery: settleStuck } = await import("../../worker/routes/astrology-ai.js"));
});
beforeEach(() => {
  cmsTokens.mockReset();
  docs = []; fault = null; accessFault = null; accessQueue = []; passOrder = null; withdrawn = false; lostConfirmation = false; blocked = -1; mode = "pass"; userId = uid; usage = jest.fn(); refund = jest.fn(async () => ({})); passReceipt = false; passRefund = jest.fn(async () => ({ refunded: true })); consume = jest.fn(async () => ({ covered: true })); release = jest.fn(async () => ({ released: 1 })); card = jest.fn();
  let count = 0;
  provider = jest.fn(async (_env, _prompt, options) => {
    expect(options.attempts).toBe(1); expect(options.timeoutMs).toBeLessThanOrEqual(45000);
    return { ok: true, provider: "gemini", model: "fixture", text: prose(++count) };
  });
  chart = jest.fn(async () => ({ planets: { Sun: { sign: 0, degree: 5, longitude: 5 }, Moon: { sign: 1, degree: 6, longitude: 36 } }, aspects: [], houseCusps: [] }));
  fetchBlock = jest.spyOn(globalThis, "fetch").mockImplementation(() => { throw new Error("External fetch blocked"); });
});
afterEach(() => { expect(fetchBlock).not.toHaveBeenCalled(); fetchBlock.mockRestore(); });
for (const flags of [{ truncated: true }, { finishReason: "length" }]) it(`delivers complete sentences from a clipped response without regeneration: ${JSON.stringify(flags)}`, async () => {
  const normal = provider.getMockImplementation();
  provider.mockImplementation(async (...args) => ({ ...await normal(...args), ...flags }));
  expect((await start()).status).toBe(202);
  expect(Object.keys(docs[0].llmMeta.sections)).toHaveLength(2);
  expect(Object.keys(docs[0].llmMeta.rawResponses)).toHaveLength(2);
  provider.mockImplementation(normal);
  for (let wave = 0; wave < 2; wave++) await start();
  expect(docs[0].status).toBe("completed");
  expect(provider).toHaveBeenCalledTimes(6);
});
it("keeps room for the section's target and formatting when the CMS requests a smaller output", async () => {
  cmsTokens.mockReturnValue(100);
  expect((await start()).status).toBe(202);
  expect(provider.mock.calls[0][2].maxOutputTokens).toBe(9750);
});
async function start(extra = {}) {
  return route(new Request("https://mock.test/api/astrology-ai/start", { method: "POST", headers: { "Content-Type": "application/json", "idempotency-key": "original-paid-request" }, body: JSON.stringify({ ...body, ...extra }) }), {});
}
for (const paid of ["pass", "monthly", "paid"]) it(`${paid}: reuses sections and calculation across three requests`, async () => {
  mode = paid;
  let response = await start(); expect(response.status).toBe(202);
  const partial = await response.json(); expect(partial.completedSections).toHaveLength(2); expect(usage).not.toHaveBeenCalled();
  response = await start({ resumeSessionId: partial.sessionId }); expect(response.status).toBe(202);
  response = await start({ resumeSessionId: partial.sessionId }); expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ saved: true, status: "completed", sessionId: partial.sessionId });
  expect(provider).toHaveBeenCalledTimes(6); expect(chart).toHaveBeenCalledTimes(5); expect(refund).not.toHaveBeenCalled();
});
for (const status of ["delivery_pending", "completed"]) for (const kind of ["null", "throw", "confirm"]) it(`${status} storage ${kind} is retryable and never refunded`, async () => {
  await start(); await start(); fault = { status, kind };
  const response = await start(); expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ reason: "RESULT_STORAGE_UNAVAILABLE", retryable: true });
  expect(refund).not.toHaveBeenCalled(); expect(usage).not.toHaveBeenCalled();
  expect((await start()).status).toBe(200); expect(provider).toHaveBeenCalledTimes(6);
});
it("keeps a finished delivery_pending body when the pre-delivery access check throws", async () => {
  await start(); await start();
  accessFault = () => docs[0]?.status === "delivery_pending";
  const response = await start(); expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ reason: "RESULT_STORAGE_UNAVAILABLE", retryable: true });
  expect(docs[0].status).toBe("delivery_pending");
  expect(refund).not.toHaveBeenCalled(); expect(passRefund).not.toHaveBeenCalled();
  accessFault = null;
  expect((await start()).status).toBe(200); expect(docs[0].status).toBe("completed"); expect(provider).toHaveBeenCalledTimes(6);
});
it("stops after two unusable section attempts", async () => {
  provider.mockImplementation(async () => ({ ok: true, text: "짧은 결과", provider: "gemini" }));
  for (let i = 0; i < 2; i++) expect((await start()).status).toBe(202);
  expect((await start()).status).toBe(503); expect(provider).toHaveBeenCalledTimes(4);
  expect((await start()).status).toBe(409);
  expect(passRefund).not.toHaveBeenCalled();
});
async function exhaust() {
  provider.mockImplementation(async () => ({ ok: true, text: "짧은 결과", provider: "gemini" }));
  for (let i = 0; i < 2; i++) expect((await start()).status).toBe(202);
  return start();
}
function post(path, payload) {
  return route(new Request(`https://mock.test/api/astrology-ai${path}`, { method: "POST", headers: { "Content-Type": "application/json", "idempotency-key": "original-paid-request" }, body: JSON.stringify(payload) }), {});
}
// 2026-11-20 R10 다시 시도 우선: 웹 결제 건은 품질 시도를 다 써도 바로 환불하지 않고 무료 다시 시도를 연다(환불 = 생성 + 7일 또는 고객 요청).
it("holds a card payment for a free retry once quality attempts are exhausted", async () => {
  mode = "paid";
  const response = await exhaust();
  expect(response.status).toBe(503);
  const payload = await response.json();
  expect(payload).toMatchObject({ reason: "LLM_ERROR", refunded: false, sessionId: docs[0].id, retry: { available: true, sessionId: docs[0].id } });
  expect(Date.parse(payload.retry.refundAt) - docs[0].createdAt.getTime()).toBe(7 * 86400000);
  expect(refund).not.toHaveBeenCalled(); expect(release).not.toHaveBeenCalled(); expect(passRefund).not.toHaveBeenCalled();
  expect(docs[0]).toMatchObject({ status: "generation_failed", llmMeta: { retryable: { access: { source: "payment", paymentDocId: uid } } } });
  const again = await start();
  expect(again.status).toBe(409);
  expect(await again.json()).toMatchObject({ refunded: false, retry: { available: true } });
  const result = await route(new Request(`https://mock.test/api/astrology-ai/result?id=${docs[0].id}`), {});
  expect(result.status).toBe(409);
  expect(await result.json()).toMatchObject({ retry: { available: true, sessionId: docs[0].id } });
});
it("keeps the immediate refund for a chart calculation failure", async () => {
  mode = "paid"; refund.mockResolvedValue({ refunded: true });
  chart.mockImplementation(async () => { throw Object.assign(new Error("ephemeris down"), { code: "ASTRO_EPHEMERIS_FAILED" }); });
  const response = await start();
  expect(response.status).toBe(422);
  expect(await response.json()).not.toHaveProperty("retry");
  expect(card).toHaveBeenCalledTimes(1); expect(release).toHaveBeenCalledTimes(1);
  expect(docs[0].llmMeta.retryable).toBeUndefined();
});
it("retries a held failure without a new charge and keeps the completed sections", async () => {
  mode = "paid";
  const original = provider.getMockImplementation();
  expect((await start()).status).toBe(202);
  provider.mockImplementation(async () => ({ ok: true, text: "짧은 결과", provider: "gemini" }));
  for (let i = 0; i < 3 && docs[0].status !== "generation_failed"; i++) await start();
  expect(docs[0].status).toBe("generation_failed");
  const kept = clone(docs[0].llmMeta.sections);
  expect(Object.keys(kept)).toHaveLength(2);
  provider.mockImplementation(original);
  let response = await post("/retry", { sessionId: docs[0].id });
  expect(response.status).toBe(202);
  for (let i = 0; i < 4 && docs[0].status !== "completed"; i++) response = await start({ resumeSessionId: docs[0].id });
  expect(docs[0].status).toBe("completed");
  for (const [key, row] of Object.entries(kept)) expect(docs[0].llmMeta.sections[key]).toEqual(row);
  expect(docs[0].llmMeta.retryable.reopens).toBe(1);
  expect(refund).not.toHaveBeenCalled(); expect(release).not.toHaveBeenCalled(); expect(chart).toHaveBeenCalledTimes(5);
});
it("rejects a retry or refund request from another account", async () => {
  mode = "paid"; await exhaust(); userId = "64b7f2a1c3d4e5f601234568";
  expect((await post("/retry", { sessionId: docs[0].id })).status).toBe(404);
  expect((await post("/refund-request", { sessionId: docs[0].id })).status).toBe(404);
  expect(docs[0].status).toBe("generation_failed"); expect(refund).not.toHaveBeenCalled();
});
it("refunds the card payment once when the customer asks instead of retrying", async () => {
  mode = "paid"; await exhaust(); refund.mockResolvedValue({ refunded: true });
  const response = await post("/refund-request", { sessionId: docs[0].id });
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ ok: true, sessionId: docs[0].id, refunded: true, refundStatus: "refunded" });
  expect(card).toHaveBeenCalledTimes(1);
  expect(card.mock.calls[0][1]).toMatchObject({ _id: uid, merchantUid: "payment" });
  expect(card.mock.calls[0][4]).toBe("astrology_ai_generation");
  expect(release).toHaveBeenCalledTimes(1);
  expect(release.mock.calls[0][1]).toMatchObject({ requestId: "original-paid-request", evidenceIds: [uid, undefined] });
  expect(docs[0].llmMeta.retryable.refundSettledAt).toBeTruthy();
  expect((await post("/retry", { sessionId: docs[0].id })).status).toBe(409);
  await settleDue({}, { model }); expect(card).toHaveBeenCalledTimes(1);
});
it("closes the execution guard without the timeout reason when the held failure is refunded", async () => {
  mode = "monthly"; await exhaust();
  expect(refund).not.toHaveBeenCalled();
  expect((await post("/refund-request", { sessionId: docs[0].id })).status).toBe(200);
  expect(card).not.toHaveBeenCalled();
  expect(refund).toHaveBeenCalledTimes(1);
  expect(refund.mock.calls[0][2]).toMatchObject({ executionKey: "astrology-ai-consultation:original-paid-request", reasonCode: "CUSTOMER_REQUEST", forceRefundOnClose: true });
  expect(refund.mock.calls[0][2].reasonCode).not.toBe("timeout_auto_refund");
});
it("keeps the claim and the marker unsettled when the card refund fails, so the cron retries", async () => {
  mode = "paid"; await exhaust();
  refund.mockResolvedValue({ refunded: true }); card.mockImplementationOnce(() => { throw new Error("PG down"); });
  await post("/refund-request", { sessionId: docs[0].id });
  expect(release).not.toHaveBeenCalled(); expect(docs[0].llmMeta.retryable.refundSettledAt).toBeUndefined();
  expect(await settleDue({}, { model })).toEqual([{ service: "astrology-ai", refundStatus: "refunded" }]);
  expect(card).toHaveBeenCalledTimes(2); expect(release).toHaveBeenCalledTimes(1);
});
it("settles an expired retry window through the refund cron and restores a checkout pass", async () => {
  passReceipt = true; await exhaust();
  expect(passRefund).not.toHaveBeenCalled();
  docs[0].updatedAt = new Date(Date.now() - 360000);
  expect(await settleDue({}, { model, now: Date.now() + 8 * 86400000 })).toEqual([{ service: "astrology-ai", refundStatus: "refunded" }]);
  expect(passRefund).toHaveBeenCalledTimes(1);
  expect(passRefund.mock.calls[0][0]).toMatchObject({ userId: uid, featureKey: "astrology-ai-consultation", requestId: "original-paid-request" });
  expect(docs[0].llmMeta).toMatchObject({ retryable: { refundReason: "RETRY_WINDOW_EXPIRED", refundStatus: "refunded" } });
  expect((await post("/retry", { sessionId: docs[0].id })).status).toBe(409);
});
it("does not expire a reopened retry that is generating right now", async () => {
  mode = "paid"; await exhaust();
  const later = Date.now() + 8 * 86400000;
  docs[0].status = "partial"; docs[0].updatedAt = new Date(later - 1000);
  await settleDue({}, { model, now: later });
  expect(docs[0].status).toBe("partial"); expect(refund).not.toHaveBeenCalled();
});
it("restores a pass pre-deducted at checkout when the held failure is refunded on request", async () => {
  passReceipt = true;
  expect((await exhaust()).status).toBe(503);
  expect(passRefund).not.toHaveBeenCalled();
  expect((await post("/refund-request", { sessionId: docs[0].id })).status).toBe(200);
  expect(passRefund).toHaveBeenCalledTimes(1);
  expect(passRefund.mock.calls[0][0]).toMatchObject({ featureKey: "astrology-ai-consultation", requestId: "original-paid-request" });
  expect(card).not.toHaveBeenCalled();
});
for (const index of [0, 1, 2, 3]) it(`rejects revoked proof source ${index}`, async () => {
  await start(); blocked = index;
  expect((await start()).status).toBe(402); expect(provider).toHaveBeenCalledTimes(2);
});
it("rejects another account resume and preserves historical results", async () => {
  const partial = await (await start()).json(); userId = "another-user";
  expect((await start({ resumeSessionId: partial.sessionId })).status).toBe(404);
  userId = uid; docs[0].status = "completed"; docs[0].messages = [{ role: "assistant", content: "과거 구매본" }];
  expect((await start()).status).toBe(200); expect(provider).toHaveBeenCalledTimes(2);
});
it("serializes concurrent requests with the stored lease", async () => {
  let release;
  const held = new Promise(resolve => { release = resolve; });
  const original = provider.getMockImplementation();
  provider.mockImplementation(async (...args) => { await held; return original(...args); });
  const first = start();
  for (let i = 0; i < 200 && provider.mock.calls.length < 2; i++) await new Promise(resolve => setImmediate(resolve));
  expect(provider).toHaveBeenCalledTimes(2);
  expect((await start()).status).toBe(202); expect(provider).toHaveBeenCalledTimes(2);
  release(); expect((await first).status).toBe(202);
});
it("returns a saved result when usage bookkeeping fails", async () => {
  await start(); await start(); usage.mockImplementation(() => { throw new Error("bookkeeping unavailable"); });
  expect((await start()).status).toBe(200); expect(docs[0].status).toBe("completed"); expect(refund).not.toHaveBeenCalled();
});
it("delivers the finished body when the late pass settlement exceeds the pass price limit", async () => {
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  await start(); await start(); consume.mockResolvedValue({ covered: false, reason: "price_exceeds_pass_limit" });
  expect((await start()).status).toBe(200);
  expect(docs[0]).toMatchObject({ status: "completed", llmMeta: { usageSettlement: "failed", usageSettlementReason: "PRICE_EXCEEDS_PASS_LIMIT" } });
  expect(refund).not.toHaveBeenCalled(); expect(passRefund).not.toHaveBeenCalled(); expect(provider).toHaveBeenCalledTimes(6);
  expect(warn).toHaveBeenCalledWith("paid_delivery_usage_settlement_failed", expect.objectContaining({ service: "astrology-ai", reason: "PRICE_EXCEEDS_PASS_LIMIT" }));
  warn.mockRestore();
});
it("keeps a finished body pending when the late pass settlement hits a transient error", async () => {
  await start(); await start(); consume.mockRejectedValueOnce(new Error("mock pass db down"));
  expect((await start()).status).toBe(503); expect(docs[0].status).toBe("delivery_pending"); expect(refund).not.toHaveBeenCalled();
  expect((await start()).status).toBe(200); expect(docs[0].status).toBe("completed"); expect(docs[0].llmMeta.usageSettlement).toBeUndefined();
});
it("discovers the owned pending result after a new login", async () => {
  const payload = await (await start()).json();
  const getPending = () => route(new Request("https://mock.test/api/astrology-ai/pending"), {});
  expect(await (await getPending()).json()).toMatchObject({ sessionId: payload.sessionId });
  userId = "another-user";
  expect(await (await getPending()).json()).toMatchObject({ sessionId: "" });
});

for (const repair of ["shorter", "repeated", "empty", "truncated", "throw"]) it(`preserves the longer valid short draft after one ${repair} repair`, async () => {
  const normal = provider.getMockImplementation();
  provider.mockImplementation(async (...args) => {
    const call = provider.mock.calls.length;
    if (call === 1) return { ok: true, provider: "gemini", text: prose("초안", 3000) };
    if (args[1].includes("[보강 요청]")) {
      expect(args[1]).toContain("[보강 요청]");
      if (repair === "throw") throw new Error("provider unavailable");
      const text = repair === "empty" ? "" : repair === "repeated" ? prose("반복", 4500) + prose("반복", 4500) : prose("보강", 2800);
      return { ok: true, provider: "gemini", text, truncated: repair === "truncated" };
    }
    return normal(...args);
  });
  expect((await start()).status).toBe(202);
  const [key] = Object.keys(docs[0].llmMeta.sections);
  const draft = clone(docs[0].llmMeta.sections[key]);
  for (let i = 0; i < 4 && docs[0].status !== "completed"; i++) await start();
  expect(docs[0].status).toBe("completed");
  expect(docs[0].llmMeta.sections[key]).toEqual(draft);
  expect(docs[0].llmMeta.attempts[key]).toBe(2);
  expect(provider).toHaveBeenCalledTimes(7); expect(refund).not.toHaveBeenCalled();
});
it("accepts a valid short section on the last attempt after structural failures", async () => {
  const normal = provider.getMockImplementation();
  provider.mockImplementation(async (...args) => provider.mock.calls.length <= 2
    ? { ok: true, text: "", provider: "gemini" }
    : provider.mock.calls.length <= 4 ? { ok: true, text: prose(`최종${provider.mock.calls.length}`, 3000), provider: "gemini" } : normal(...args));
  for (let i = 0; i < 6 && docs[0]?.status !== "completed"; i++) await start();
  expect(docs[0].status).toBe("completed"); expect(provider).toHaveBeenCalledTimes(8);
});
it("trims overlong sections without rejecting or regenerating them", async () => {
  provider.mockImplementation(async () => ({ ok: true, provider: "gemini", text: prose(`상한${provider.mock.calls.length}`, 6500) }));
  for (let i = 0; i < 3; i++) await start();
  const { countPaidReportBodyChars } = await import("../../worker/lib/paid-report-quality.js");
  expect(docs[0].status).toBe("completed"); expect(provider).toHaveBeenCalledTimes(6);
  for (const row of Object.values(docs[0].llmMeta.sections)) expect(countPaidReportBodyChars(row.text)).toBeLessThanOrEqual(6000);
});
it("delivers a complete report whose list lines push the total past the result cap", async () => {
  const list = seed => Array.from({ length: 40 }, (_, i) => `${i + 1}. ${seed} 점검 ${i}번 항목은 하우스 배치와 트랜짓 흐름을 함께 봅니다`).join("\n");
  provider.mockImplementation(async () => {
    const seed = `총량${provider.mock.calls.length}`; const [head, ...rest] = prose(seed, 6500).split("\n");
    return { ok: true, provider: "gemini", text: [head, list(seed), ...rest].join("\n") };
  });
  for (let i = 0; i < 3; i++) await start();
  const content = Object.values(docs[0].llmMeta.sections).map(row => row.text).join("\n\n");
  expect(content.replace(/\s/g, "").length).toBeGreaterThan(38000);
  expect(docs[0].status).toBe("completed"); expect(provider).toHaveBeenCalledTimes(6); expect(refund).not.toHaveBeenCalled();
});
it("delivers all usable short sections after one length repair each", async () => {
  provider.mockImplementation(async () => ({ ok: true, provider: "gemini", text: prose(`부족${provider.mock.calls.length}`, 1000) }));
  for (let i = 0; i < 14 && docs[0]?.status !== "completed"; i++) expect((await start()).status).not.toBe(503);
  expect((await start()).status).toBe(200);
  expect(provider).toHaveBeenCalledTimes(12); expect(docs[0].status).toBe("completed");
  for (const value of Object.values(docs[0].llmMeta.attempts).filter(Number.isFinite)) expect([1, 2]).toContain(value);
  expect(Object.keys(docs[0].llmMeta.attempts).filter(key => key.endsWith(":lengthRepair"))).toHaveLength(6);
  expect(refund).not.toHaveBeenCalled();
});

// 2026-11-27 마지막 허용 시도: 되풀이·깨진 문장은 거부하지 않고 덜어 낸 뒤 받는다(1차 시도의 거부 기준은 그대로).
it("rejects a repeated section on the first attempt and delivers it deduped and scrubbed on the last", async () => {
  const { hasRepeatedReportPassage } = await import("../../worker/lib/paid-report-quality.js");
  provider.mockImplementation(async () => {
    const seed = `반복${provider.mock.calls.length}`;
    return { ok: true, provider: "gemini", text: `${prose(seed, 3600)}\n\n${prose(seed, 3600)}\n\n깨진 Ã 문장이 끼어든 줄입니다.` };
  });
  expect((await start()).status).toBe(202);
  expect(Object.keys(docs[0].llmMeta.sections)).toHaveLength(0);
  for (let i = 0; i < 8 && docs[0].status !== "completed"; i++) expect((await start()).status).not.toBe(503);
  expect(docs[0].status).toBe("completed");
  expect(provider).toHaveBeenCalledTimes(12);
  const rows = Object.values(docs[0].llmMeta.sections);
  expect(rows).toHaveLength(6);
  for (const row of rows) {
    expect(row.finalScrubbed).toBe(true);
    expect(row.text).not.toContain("Ã");
    expect(hasRepeatedReportPassage(row.text)).toBe(false);
  }
  expect(hasRepeatedReportPassage(rows.map(row => row.text).join("\n\n"))).toBe(false);
  expect(refund).not.toHaveBeenCalled(); expect(card).not.toHaveBeenCalled();
});
it("drops sentences copied from an accepted section on the last attempt", async () => {
  const { scrubAstrologyFinalSectionText } = await import("../../worker/routes/astrology-ai.js");
  const { hasRepeatedReportPassage } = await import("../../worker/lib/paid-report-quality.js");
  const prior = prose("앞섹션", 1200);
  const own = prose("이섹션", 1200);
  const scrubbed = scrubAstrologyFinalSectionText(`${own}

${prior}`, prior);
  expect(scrubbed).toContain("이섹션번 분석의 0번째");
  expect(scrubbed).not.toContain("앞섹션번 분석의 0번째");
  expect(hasRepeatedReportPassage(`${prior}

${scrubbed}`)).toBe(false);
});
it('server resumes the stored owner after the browser leaves without a new purchase',async()=>{
 await start();const {resumeConsultationOnServer}=await import('../../worker/routes/astrology-ai.js');
 userId='not-the-owner-of-the-browser';
 for(let i=0;i<5&&docs[0].status!=='completed';i++)await resumeConsultationOnServer({},docs[0]);
 expect(docs[0].status).toBe('completed');const calls=provider.mock.calls.length;await resumeConsultationOnServer({},docs[0]);expect(provider).toHaveBeenCalledTimes(calls);expect(refund).not.toHaveBeenCalled();
});
// R7 2026-10-10: "미입력 님"이 이름처럼 쓰였고, 맺음말 요구가 섹션마다 부딪혔다.
it("never offers a placeholder as the reader's name and allows a closing only in the last part", async () => {
  await start({ name: "" });
  for (let i = 0; i < 4 && docs[0]?.status !== "completed"; i++) await start({ name: "" });
  const prompts = provider.mock.calls.map(([, prompt]) => String(prompt));
  expect(prompts.length).toBeGreaterThan(0);
  for (const prompt of prompts) expect(prompt).not.toMatch(/닉네임: 미입력/u);
  const { __astrologyAiTestUtils } = await import("../../worker/routes/astrology-ai.js");
  const last = __astrologyAiTestUtils.ASTROLOGY_SECTIONS.at(-1).label;
  const closing = prompts.filter(prompt => prompt.includes(`[이번에 쓸 부분] ${last}`));
  expect(closing.length).toBeGreaterThan(0);
  expect(closing.every(prompt => prompt.includes("추가 질문을 자연스럽게 청하세요"))).toBe(true);
  expect(prompts.filter(prompt => !prompt.includes(`[이번에 쓸 부분] ${last}`)).every(prompt => prompt.includes("맺음말을 새로 쓰지 말고"))).toBe(true);
});
// R7 2026-10-11 재실행: 지시에도 4·5부 끝에 추가 질문 안내가 남았고, 괄호 영문 병기가 15건이었다.
it("drops a follow-up invitation ending an inner part and English glosses from the body", async () => {
  const { dropClosingInvitation, sanitizeConsultationText } = (await import("../../worker/routes/astrology-ai.js")).__astrologyAiTestUtils;
  const body = "토성은 책임을 요구합니다.\n\n당신의 선택이 중요합니다. 혹시 더 궁금하거나 깊이 있게 논의하고 싶은 부분이 있으신가요? 언제든지 편하게 질문해 주세요.";
  expect(dropClosingInvitation(body)).toBe("토성은 책임을 요구합니다.\n\n당신의 선택이 중요합니다.");
  expect(dropClosingInvitation("궁금한 마음을 충분히 이해합니다. 목성은 확장을 돕습니다.")).toBe("궁금한 마음을 충분히 이해합니다. 목성은 확장을 돕습니다.");
  expect(sanitizeConsultationText("차트 지배성(Chart Ruler)은 **화성**, 고정(Fixed) 양식과 대립(Jupiter opposition Saturn, 오브 1.2도)")).toBe("차트 지배성은 **화성**, 고정 양식과 대립(오브 1.2도)");
});
// R7 2026-10-10: 분기별 흐름을 쓰게 하면서 트랜짓은 오늘 한 시점뿐이었다.
it("calculates transits at the start of each of the next four quarters", async () => {
  await start();
  const transitDates = chart.mock.calls.slice(1).map(([, at]) => `${at.year}-${String(at.month).padStart(2, "0")}`);
  expect(transitDates).toHaveLength(4);
  const months = transitDates.map(text => { const [y, m] = text.split("-").map(Number); return y * 12 + m; });
  expect(months.slice(1).map((month, i) => month - months[i])).toEqual([3, 3, 3]);
  const prompt = String(provider.mock.calls[0][1]);
  expect((prompt.match(/"quarter":[1-4]/gu) || [])).toHaveLength(4);
});
// 2026-10-15: 점성술 전문가 상담은 윤달 페르소나를 시스템 프롬프트 끝에 붙인다(섹션 지시는 그대로).
it("sends the Yundal persona at the end of every section's system prompt", async () => {
  await start();
  const systemPrompts = provider.mock.calls.map(([, , options]) => String(options.systemPrompt));
  expect(systemPrompts.length).toBeGreaterThan(0);
  for (const prompt of systemPrompts) {
    expect(prompt).toMatch(/\[상담자 페르소나 — 윤달\][\s\S]*$/u);
    expect(prompt).not.toMatch(/\d+년 경력/u);
  }
});

// 전달 직전 재확인은 실제 resolveStartAccess 로 돈다 — 이용권 판정만 거절(한도 소진)로 바꾼다.
it("delivers a finished pass body when only the pre-delivery recheck is denied by the pass limit", async () => {
  await start(); await start(); accessQueue = [true, false];
  const response = await start();
  expect(response.status).toBe(200); expect(accessQueue).toHaveLength(0);
  expect(docs[0].status).toBe("completed"); expect(docs[0].llmMeta.usageSettlement).toBe("failed");
  expect(refund).not.toHaveBeenCalled(); expect(passRefund).not.toHaveBeenCalled(); expect(consume).not.toHaveBeenCalled();
});
it("delivers a stored delivery_pending pass body on resume after the pass limit is exhausted", async () => {
  await start(); await start(); fault = { status: "completed", kind: "null" };
  expect((await start()).status).toBe(503); expect(docs[0].status).toBe("delivery_pending");
  mode = "none";
  const response = await start();
  expect(response.status).toBe(200); expect(docs[0].status).toBe("completed"); expect(docs[0].llmMeta.usageSettlement).toBe("failed");
  expect(refund).not.toHaveBeenCalled(); expect(passRefund).not.toHaveBeenCalled();
});
for (const [label, deny] of [["a refunded pass order", () => { passOrder = { merchantUid: "pass-order", status: "refunded" }; }], ["a withdrawn member", () => { withdrawn = true; }], ["revoked pass use evidence", () => { blocked = 2; }]]) it(`keeps the 402 for ${label}`, async () => {
  await start(); await start(); fault = { status: "completed", kind: "null" };
  expect((await start()).status).toBe(503);
  mode = "none"; deny();
  expect((await start()).status).toBe(402); expect(docs[0].status).toBe("delivery_pending"); expect(docs[0].llmMeta.usageSettlement).toBeUndefined();
});

// 2026-11-22 D: 복구 크론의 정체 확정. 창 안은 다시 시도 가능(장 보존·환불 없음), 창이 지나면 기존 보류 환불(settleAstrologyRetryRefund).
describe("settleStuckDelivery", () => {
  const stuckDoc = () => ({ id: docs[0].id, userId: docs[0].userId });
  const quiet = async work => { const warn = jest.spyOn(console, "warn").mockImplementation(() => {}); try { return await work(); } finally { warn.mockRestore(); } };
  async function stalled() { mode = "paid"; expect((await start()).status).toBe(202); docs[0].updatedAt = new Date(Date.now() - 360000); return clone(docs[0].llmMeta.sections); }
  it("holds a stalled card payment for a free retry and keeps the saved sections", async () => {
    const sections = await stalled();
    expect((await quiet(() => settleStuck({}, { doc: stuckDoc(), now: Date.now() }))).outcome).toBe("retryable");
    expect(docs[0]).toMatchObject({ status: "generation_failed", generationError: { code: "DELIVERY_STUCK" }, llmMeta: { sections, retryable: { access: { source: "payment", paymentDocId: uid } } } });
    expect(card).not.toHaveBeenCalled(); expect(release).not.toHaveBeenCalled();
    expect((await post("/retry", { sessionId: docs[0].id })).status).toBe(202);
  });
  it("refunds once through the held-refund path after the retry window", async () => {
    await stalled(); refund.mockResolvedValue({ refunded: true });
    expect(await quiet(() => settleStuck({}, { doc: stuckDoc(), now: Date.now() + 8 * 86400000 }))).toEqual({ outcome: "generation_failed", refundStatus: "refunded" });
    expect(card).toHaveBeenCalledTimes(1); expect(card.mock.calls[0][4]).toBe("astrology_ai_generation"); expect(release).toHaveBeenCalledTimes(1);
    await settleDue({}, { model, now: Date.now() + 8 * 86400000 }); expect(card).toHaveBeenCalledTimes(1);
  });
  // 2026-11-22 감사 B1: 재판정이 거절된 이용권 건(결제창이 이미 차감)도 창이 지나면 요청 키로 이용권을 되돌린다.
  it("keeps a pass refund possible when the pass recheck is denied for a stalled report", async () => {
    expect((await start()).status).toBe(202); docs[0].updatedAt = new Date(Date.now() - 360000); mode = "none";
    expect((await quiet(() => settleStuck({}, { doc: stuckDoc(), now: Date.now() }))).outcome).toBe("retryable");
    expect(docs[0].llmMeta.retryable.access).toMatchObject({ accessType: "pass", source: "pass-receipt" });
    expect(passRefund).not.toHaveBeenCalled();
    docs[0].updatedAt = new Date(Date.now() - 360000);
    expect(await quiet(() => settleDue({}, { model, now: Date.now() + 8 * 86400000 }))).toEqual([{ service: "astrology-ai", refundStatus: "refunded" }]);
    expect(passRefund).toHaveBeenCalledTimes(1); expect(passRefund.mock.calls[0][0]).toMatchObject({ requestId: "original-paid-request" });
  });
  it("leaves a live generation, a Toss native session, missing paid evidence and a finished result alone", async () => {
    mode = "paid"; expect((await start()).status).toBe(202);
    expect((await settleStuck({}, { doc: stuckDoc(), now: Date.now() })).outcome).toBe("leased");
    docs[0].updatedAt = new Date(Date.now() - 360000); docs[0].accessSource = "toss";
    expect((await quiet(() => settleStuck({}, { doc: stuckDoc(), now: Date.now() }))).outcome).toBe("unsettled");
    docs[0].accessSource = ""; mode = "none";
    expect((await settleStuck({}, { doc: stuckDoc(), now: Date.now() })).outcome).toBe("pending");
    docs[0].status = "completed";
    expect((await settleStuck({}, { doc: stuckDoc(), now: Date.now() })).outcome).toBe("progressed");
    expect(card).not.toHaveBeenCalled();
  });
});

// 2026-12-17 2-4b: 새 한국어 상담은 차트를 처음 계산할 때 성향 묶음을 저장하고, 묶음이 없는 상담은 예전 지시문 그대로다.
describe("trait pack", () => {
  const node = (longitude, house = 1) => ({ longitude, sign: Math.floor(longitude / 30), degree: longitude % 30, house, retrograde: false });
  const real = { planets: { Sun: node(54, 10), Moon: node(293, 6), Mercury: node(38, 9), Venus: node(16, 9), Mars: node(348, 8), Jupiter: node(97, 11), Saturn: node(295, 6) }, ascendant: node(140), midheaven: node(48, 10), aspects: [], houseCusps: Array.from({ length: 12 }, (_, i) => (140 + i * 30) % 360), houseSystem: "placidus" };
  const send = (env, extra = {}) => route(new Request("https://mock.test/api/astrology-ai/start", { method: "POST", headers: { "Content-Type": "application/json", "idempotency-key": "original-paid-request" }, body: JSON.stringify({ ...body, ...extra }) }), env);
  const ON = { TRAIT_PROFILE_V2: "astrology-ai" };
  beforeEach(() => chart.mockImplementation(async () => structuredClone(real)));

  it("stores the pack once, keeps it after the switch goes off and supplements a body that missed the trait", async () => {
    await send(ON);
    const pack = docs[0].llmMeta.traitPack;
    expect(docs[0].llmMeta).toMatchObject({ answerVoice: "answer-voice-v6", traitFirst: "v2" });
    expect(pack.rows.opening_core.lines[1]).toContain("태양 황소자리");
    for (let i = 0; i < 3 && docs[0].status !== "completed"; i++) await send({});
    expect(docs[0].status).toBe("completed");
    expect(docs[0].llmMeta.traitPack).toEqual(pack);
    for (const [, prompt, options] of provider.mock.calls) { expect(prompt).toContain("[타고난 성향"); expect(options.systemPrompt).toContain("answer-voice-v6"); }
    const text = docs[0].messages[1].content;
    expect(text).toMatch(/^## 분석 1\n먼저 어떤 분인지부터 말할게요\./u);
    expect(text.split("먼저 어떤 분인지부터 말할게요.")).toHaveLength(2);
  });

  it("keeps the old prompts without a pack, byte for byte", async () => {
    for (const [env, extra] of [[{}, {}], [ON, { locale: "en" }]]) {
      docs = []; await send(env, extra);
      expect(docs[0].llmMeta.traitPack).toBeUndefined(); expect(docs[0].llmMeta.traitFirst).toBeUndefined();
    }
    docs = []; provider.mockClear(); await send({}); await send(ON);
    expect(provider.mock.calls.every(([, prompt]) => !prompt.includes("[타고난 성향"))).toBe(true);
    const { createHash } = await import("node:crypto");
    const { __astrologyAiTestUtils: utils } = await import("../../worker/routes/astrology-ai.js");
    const fixture = { zodiacType: "tropical", birthTimeUnknown: false, sun: { name: "Sun", sign: "Taurus", signKo: "황소자리", house: 10 }, planets: [], houses: [], majorAspects: [], elementBalance: {}, modalityBalance: {}, transits: { quarters: [] } };
    const input = { birthInfo: { name: "", gender: "female", birthDate: "1990-05-15", birthTime: "10:30", birthPlace: { city: "서울", country: "대한민국" } }, topic: "직업", userQuestion: "올해 이직을 해도 될까요?", locale: "ko" };
    // 묶음을 넣기 직전 소스(6f5835ca93)에서 잰 값.
    expect(createHash("sha256").update(utils.ASTROLOGY_SECTIONS.map((section) => utils.buildSectionPrompt(input, fixture, section)).join("\n")).digest("hex")).toBe("f9d78e237c54c51f8934a81d6df26edbb6b594c4e6d95fad5ae597e3fb1052e8");
  });
});
