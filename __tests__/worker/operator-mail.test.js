/** @jest-environment node */
import { jest } from "@jest/globals";
import mongoose from "mongoose";
jest.unstable_mockModule("../../worker/lib/db.js", () => ({
  mongoose, withMongoRetry: async (_env, op) => op(),
}));
let Review, Feedback, FEEDBACK_CATEGORY_LABELS;
let buildOperatorMail, createFeedbackMail, createReviewMail, deliverOperatorMail, scheduleOperatorMail, retryOperatorMail;
const sendEmail = jest.fn();
jest.unstable_mockModule("../../worker/lib/resend.js", () => ({ sendEmail }));
beforeAll(async () => {
  ({ Review } = await import("../../worker/lib/review-models.js"));
  ({ Feedback, FEEDBACK_CATEGORY_LABELS } = await import("../../worker/lib/feedback-models.js"));
  ({ buildOperatorMail, createFeedbackMail, createReviewMail, deliverOperatorMail, scheduleOperatorMail, retryOperatorMail }
    = await import("../../worker/lib/operator-mail.js"));
});

const id = "680c958f9841365f21363450";
const row = {
  _id: id, createdAt: new Date("2026-12-28T15:00:00Z"),
  title: "비공개 제목", body: "비공개 후기", content: "비공개 제보", authorName: "비공개 이름",
  authorEmail: "private@example.com", attachments: [{ url: "https://example.com/private" }],
};
const review = { ...row, productName: "오늘의 운세", rating: 4, status: "pending" };

afterEach(() => jest.restoreAllMocks());

test.each(["bug", "feature", "ui", "typo", "ai-quality", "payment", "translation", "performance", "mobile", "etc"])(
  "%s 제보는 공식 메일에 분류와 접수 번호만 전달한다", category => {
  const mail = buildOperatorMail(row, createFeedbackMail(category));
  expect(mail.to).toBe("admin@code-destiny.com");
  expect(mail.subject).toContain(FEEDBACK_CATEGORY_LABELS[category]);
  expect(mail.subject).toContain("CD-2612-363450");
  expect(mail.html).toContain('href="https://code-destiny.com/admin/feedback/"');
  expect(JSON.stringify(mail)).not.toMatch(/비공개|example\.com/);
});

test("후기 수정은 서로 다른 발송 키로 구분하고 입력 원문을 저장하지 않는다", () => {
  const first = createReviewMail(review);
  const second = createReviewMail(review, "edit");
  expect(second.eventId).not.toBe(first.eventId);
  const message = buildOperatorMail(row, second);
  expect(message.subject).toContain("후기 수정");
  expect(message.text).toContain("승인 대기");
  expect(message.text).toContain("오늘의 운세");
  expect(message.text).toContain("4점");
  expect(message.html).toContain('href="https://code-destiny.com/admin/reviews/"');
  expect(JSON.stringify([message, second])).not.toMatch(/비공개|example\.com/);
});

// Mongoose의 실제 스키마와 쿼리 변환을 거친 뒤 DB 드라이버 경계에서만 대체한다.
function mockCollection(model, events) {
  const doc = { ...row, operatorMail: events.map(mail => ({ ...mail })) };
  jest.spyOn(model.collection, "findOneAndUpdate").mockImplementation(async (filter, update, options) => {
    expect(options.projection).toEqual({ operatorMail: 1, createdAt: 1 });
    expect(update.$set.updatedAt).toBeUndefined();
    const match = filter.operatorMail.$elemMatch;
    const mail = doc.operatorMail.find(item => item.eventId === match.eventId && item.dueAt <= match.dueAt.$lte);
    if (!mail) return null;
    mail.dueAt = update.$set["operatorMail.$.dueAt"];
    mail.attempts += update.$inc["operatorMail.$.attempts"];
    return { ...doc, operatorMail: doc.operatorMail.map(item => ({ ...item })) };
  });
  jest.spyOn(model.collection, "updateOne").mockImplementation(async (filter, update) => {
    const { eventId, attempts } = filter.operatorMail.$elemMatch;
    const mail = doc.operatorMail.find(item => item.eventId === eventId && item.attempts === attempts);
    if (!mail) return { matchedCount: 0 };
    if (update.$pull) doc.operatorMail = doc.operatorMail.filter(item => item.eventId !== update.$pull.operatorMail.eventId);
    else mail.dueAt = update.$set["operatorMail.$.dueAt"];
    doc.outcome = update.$set.lastOperatorMail.result;
    return { matchedCount: 1 };
  });
  return doc;
}

test("동시 선점과 재호출이 겹쳐도 한 번 보내고 후속 수정 건은 유지한다", async () => {
  const mail = createReviewMail(review), edit = createReviewMail(review, "edit");
  const doc = mockCollection(Review, [mail, edit]);
  const send = jest.fn().mockResolvedValue({ ok: true });
  const deliver = () => deliverOperatorMail({}, "review", id, mail.eventId, { send });
  await Promise.all([deliver(), deliver()]);
  await deliver();
  expect(send).toHaveBeenCalledTimes(1);
  expect(doc.operatorMail).toEqual([edit]);
  expect(doc.outcome).toBe("accepted");
});

test("발송 실패 후 10분이 지나면 같은 키와 내용으로 재시도한다", async () => {
  const mail = createFeedbackMail("bug");
  const doc = mockCollection(Feedback, [mail]);
  const send = jest.fn().mockResolvedValueOnce({ ok: false, status: 429 }).mockResolvedValue({ ok: true });
  const deliver = minutes => deliverOperatorMail({}, "feedback", id, mail.eventId,
    { now: new Date(+mail.occurredAt + minutes * 60000), send });
  await deliver(0);
  expect(doc.outcome).toBe("http_429");
  await deliver(9);
  expect(send).toHaveBeenCalledTimes(1);
  await deliver(10);
  expect(send.mock.calls[1][1].idempotencyKey).toBe(send.mock.calls[0][1].idempotencyKey);
  expect(send.mock.calls[1][1].html).toBe(send.mock.calls[0][1].html);
  expect(doc.operatorMail).toHaveLength(0);
  expect(doc.outcome).toBe("accepted");
});

test("예약 작업은 발송 대기 중인 건만 회수하고 웹훅 성공을 메일 성공으로 기록하지 않는다", async () => {
  const due = createReviewMail(review);
  const later = { ...createReviewMail(review, "edit"), dueAt: new Date(Date.now() + 600000) };
  const doc = mockCollection(Review, [later, due]);
  for (const [model, rows] of [[Review, [doc]], [Feedback, []]]) {
    jest.spyOn(model.collection, "find").mockImplementation(filter => {
      expect(filter["operatorMail.dueAt"].$lte).toBeInstanceOf(Date);
      return { toArray: async () => rows };
    });
  }
  jest.spyOn(globalThis, "fetch").mockResolvedValue({ ok: true, status: 200 });
  sendEmail.mockResolvedValueOnce({ ok: false, status: 500 });
  await retryOperatorMail({ FEEDBACK_SLACK_WEBHOOK_URL: "https://example.test/webhook" });
  expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  expect(sendEmail).toHaveBeenCalledTimes(1);
  expect(doc.outcome).toBe("http_500");
  expect(doc.operatorMail[0].attempts).toBe(0);
  expect(doc.operatorMail[1].attempts).toBe(1);
});

test("여섯 번째 실패 뒤에는 같은 이벤트를 다시 보내지 않는다", async () => {
  const mail = { ...createFeedbackMail("bug"), attempts: 5 };
  const doc = mockCollection(Feedback, [mail]);
  jest.spyOn(console, "error").mockImplementation(() => {});
  const send = jest.fn().mockResolvedValue({ ok: false, configError: true });
  await deliverOperatorMail({}, "feedback", id, mail.eventId, { send });
  expect(doc.operatorMail).toHaveLength(0);
  expect(doc.outcome).toBe("configuration");
});

test("중단된 발송의 잠금을 지키고 오래된 재시도는 중단한다", async () => {
  const mail = createReviewMail(review);
  const doc = mockCollection(Review, [mail]);
  const send = jest.fn().mockRejectedValueOnce(new Error("timeout")).mockResolvedValue({ ok: true });
  const deliver = minutes => deliverOperatorMail({}, "review", id, mail.eventId,
    { now: new Date(+mail.occurredAt + minutes * 60000), send });
  await expect(deliver(0)).rejects.toThrow("timeout");
  await deliver(4);
  expect(send).toHaveBeenCalledTimes(1);
  jest.spyOn(console, "error").mockImplementation(() => {});
  await deliver(24 * 60);
  expect(send).toHaveBeenCalledTimes(1);
  expect(doc.outcome).toBe("expired");
});

test("저장 이후 연결 실패는 접수 응답에 전파하지 않는다", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(Feedback.collection, "findOneAndUpdate").mockRejectedValue(new Error("offline"));
  const ctx = { waitUntil: jest.fn() };
  await scheduleOperatorMail({}, ctx, "feedback", id, "test");
  await expect(ctx.waitUntil.mock.calls[0][0]).resolves.toBeUndefined();
});
