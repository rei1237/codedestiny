/** @jest-environment node */
import { jest } from "@jest/globals";

const findOneAndUpdate = jest.fn(), updateOne = jest.fn(), findAccount = jest.fn(), send = jest.fn();
const view = value => ({ select: () => ({ lean: async () => value }) });
jest.unstable_mockModule("../../worker/lib/db.js", () => ({connectDb: async () => {}, withMongoRetry: async (_env, op) => op()}));
jest.unstable_mockModule("../../worker/lib/review-models.js", () => ({ Review: { findOneAndUpdate, updateOne } }));
jest.unstable_mockModule("../../worker/lib/models.js", () => ({ User: { findOne: findAccount } }));
let deliverReviewRewardMail;
beforeAll(async () => { ({deliverReviewRewardMail} = await import("../../worker/lib/review-reward-mail.js")); });
const now = new Date(), id = "mock-review";
let doc;
beforeEach(() => {
  jest.clearAllMocks();
  doc = { status:"approved", publicConsent:true, productId:"yeongnyangi", userId:"mock-owner",
    reviewReward:{granted:true, amount:100, ledgerSourceId:"review-reward:mock-review", grantedAt:now},
    rewardMail:{state:"pending", dueAt:now} };
  findOneAndUpdate.mockImplementation((filter, change) => {
    expect(filter._id).toBe(id);
    if (doc.status !== filter.status || doc.reviewReward.granted !== filter["reviewReward.granted"] ||
      !filter["rewardMail.state"].$in.includes(doc.rewardMail.state) || doc.rewardMail.dueAt > filter["rewardMail.dueAt"].$lte) return view(null);
    doc.rewardMail = {state:"sending", dueAt:change.$set["rewardMail.dueAt"], firstAttemptAt:doc.rewardMail.firstAttemptAt || change.$min["rewardMail.firstAttemptAt"]};
    return view(doc);
  });
  updateOne.mockImplementation((filter, change) => {
    expect(filter["rewardMail.dueAt"]).toEqual(doc.rewardMail.dueAt);
    doc.rewardMail = {...doc.rewardMail, state:change.$set["rewardMail.state"],dueAt:change.$set["rewardMail.dueAt"]};
  });
  findAccount.mockReturnValue(view({email:"test@example.com"}));
  send.mockResolvedValue({ok:true});
});
const deliver = (at = now) => deliverReviewRewardMail({}, id, {now:at,send});
test("동시 처리와 재호출은 동일 지급 메일 한 통만 보낸다",async()=>{
  await Promise.all([deliver(),deliver()]); await deliver();
  expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0][1]).toMatchObject({to:"test@example.com", idempotencyKey:doc.reviewReward.ledgerSourceId,
    text:expect.stringContaining("월정석 100개")});
  expect(doc.rewardMail.state).toBe("sent");
});
test("실패 재시도는 원래 지급 키를 사용하며 비공개 건에 공개 링크를 넣지 않는다",async()=>{
  doc.privacyHold=true;send.mockResolvedValueOnce({ok:false});
  await deliver();expect(doc.rewardMail.state).toBe("retry");await deliver(doc.rewardMail.dueAt);
  expect(doc.rewardMail.state).toBe("sent");
  expect(send.mock.calls[1][1].idempotencyKey).toBe(send.mock.calls[0][1].idempotencyKey);
  expect(send.mock.calls[1][1].text).not.toContain("공개 후기 보기");
});
test("과거 지급·미승인·미지급은 발송하지 않는다",async()=>{
  doc.rewardMail={};await deliver();
  doc.rewardMail={state:"pending",dueAt:now};doc.status="pending";await deliver();
  doc.status="approved";doc.reviewReward.granted=false;await deliver();expect(send).not.toHaveBeenCalled();
});
test("수신 불가 계정과 오래된 불확실한 발송 이력을 보류한다",async()=>{
  findAccount.mockReturnValue(view({email:"test@social.invalid"})); await deliver(); expect(doc.rewardMail.state).toBe("no_email");
  doc.rewardMail={state:"retry",dueAt:now,firstAttemptAt:now}; await deliver(new Date(+now+86400000));expect(doc.rewardMail.state).toBe("needs_review");
  expect(send).not.toHaveBeenCalled();
});
