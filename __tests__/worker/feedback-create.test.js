/** @jest-environment node */
import { jest } from "@jest/globals";
import mongoose from "mongoose";

const scheduleOperatorMail = jest.fn();
const createFeedbackMail = jest.fn((category) => ({
  eventId: "mail-1", kind: "feedback", category, occurredAt: new Date(), dueAt: new Date(),
}));
const notifyNewFeedback = jest.fn(async () => ({ ok: true }));
const existing = jest.fn();
let Feedback;
let handleFeedbackRoutes;
let save;

beforeAll(async () => {
  jest.unstable_mockModule("../../worker/lib/db.js", () => ({
    mongoose,
    connectDb: async () => {},
    withMongoRetry: async (_env, operation) => operation(),
  }));
  jest.unstable_mockModule("../../worker/lib/db-scope-connection.js", () => ({ scopedModel: (model) => model }));
  jest.unstable_mockModule("../../worker/lib/auth.js", () => ({
    getOptionalUserFromRequest: async () => ({ userId: "507f1f77bcf86cd799439011" }),
    isAuthDbInfraError: (error) => error?.name === "MongoNetworkError",
  }));
  jest.unstable_mockModule("../../worker/lib/security/index.js", () => ({
    enforceSensitiveEndpointSecurity: async () => ({ ok: true }),
    getSecuritySubjectHash: () => "mock",
  }));
  jest.unstable_mockModule("../../worker/lib/env.js", () => ({ getEnv: () => "" }));
  jest.unstable_mockModule("../../worker/lib/operator-mail.js", () => ({ createFeedbackMail, scheduleOperatorMail }));
  jest.unstable_mockModule("../../worker/lib/feedback-notify.js", () => ({
    buildTicketNo: () => "CD-2612-ABCDEF",
    notifyNewFeedback,
  }));
  ({ Feedback } = await import("../../worker/lib/feedback-models.js"));
  ({ handleFeedbackRoutes } = await import("../../worker/routes/feedback.js"));
});

beforeEach(() => {
  jest.clearAllMocks();
  existing.mockResolvedValue(null);
  jest.spyOn(Feedback, "findOne").mockReturnValue({ select: () => ({ lean: existing }) });
  save = jest.spyOn(Feedback.prototype, "save").mockResolvedValue(undefined);
});
afterEach(() => jest.restoreAllMocks());

function submit(category = "bug") {
  const request = new Request("https://example.test/api/feedback", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ category, title: "제보 제목", content: "오류가 발생해 결과를 볼 수 없습니다." }),
  });
  return handleFeedbackRoutes(request, {});
}

test.each(["bug", "feature", "ui", "typo", "ai-quality", "payment", "translation", "performance", "mobile", "etc"])(
  "%s 제보 저장 시 발송 대기를 함께 남기고 저장 후 해당 이벤트만 요청한다",
  async (category) => {
    const response = await submit(category);
    expect(response.status).toBe(201);
    const saved = save.mock.contexts[0];
    await saved.validate();
    expect(saved.operatorMail).toHaveLength(1);
    expect(saved.operatorMail[0].eventId).toBe("mail-1");
    expect(createFeedbackMail).toHaveBeenCalledWith(category);
    expect(save.mock.invocationCallOrder[0]).toBeLessThan(scheduleOperatorMail.mock.invocationCallOrder[0]);
    expect(scheduleOperatorMail).toHaveBeenCalledTimes(1);
    expect(scheduleOperatorMail).toHaveBeenCalledWith({}, undefined, "feedback", saved._id, "mail-1");
    expect(notifyNewFeedback).toHaveBeenCalledWith({}, { _id: saved._id, category });
    const data = await response.json();
    expect(data).toMatchObject({ ok: true, persisted: true, item: { id: String(saved._id), ticketNo: "CD-2612-ABCDEF" } });
    expect(data.item).not.toHaveProperty("operatorMail");
  },
);

test("저장 실패 시 503으로 재제출을 안내하고 원문 대체 발송을 하지 않는다", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  save.mockRejectedValueOnce(Object.assign(new Error("mock"), { name: "MongoNetworkError" }));
  const response = await submit();
  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ ok: false, code: "DB_DEGRADED", message: expect.stringContaining("다시 시도") });
  expect(scheduleOperatorMail).not.toHaveBeenCalled();
  expect(notifyNewFeedback).not.toHaveBeenCalled();
});

test("이미 접수한 내용의 재제출은 저장과 알림을 반복하지 않는다", async () => {
  existing.mockResolvedValueOnce({ _id: "duplicate" });
  expect((await submit()).status).toBe(409);
  expect(save).not.toHaveBeenCalled();
  expect(scheduleOperatorMail).not.toHaveBeenCalled();
  expect(notifyNewFeedback).not.toHaveBeenCalled();
});
