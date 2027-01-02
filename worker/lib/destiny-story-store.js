// 운명 서사 — 이야기 진행 저장(destinyStorySessions). 설계: docs/context/destiny-story.md 13.3.
// 모든 질의는 sessionId(unique) 또는 userId 선두 인덱스를 탄다. 턴 저장은 revision 과 예약한 requestId 가 맞을 때만 된다.
import { withMongoRetry } from "./db.js";
import { DestinyStorySession } from "./models.js";

export function createDestinyStoryStore(env) {
  const run = (operation) => withMongoRetry(env, operation);
  return {
    countByUser: (userId) => run(() => DestinyStorySession.countDocuments({ userId })),
    // 이어 보기 목록: userId + updatedAt 인덱스(destiny_story_user_updated)를 타고, 본문(scenes)·팔자 요약(brief)은 읽지 않는다.
    listByUser: (userId, limit) => run(() => DestinyStorySession.find({ userId }).sort({ updatedAt: -1 }).limit(limit).select("-scenes -brief").lean()),
    findOwned: (sessionId, userId) => run(() => DestinyStorySession.findOne({ sessionId, userId }).lean()),
    create: async (doc) => (await run(() => DestinyStorySession.create(doc))).toObject(),
    reserve: ({ sessionId, userId, revision, requestId, now, leaseUntil }) => run(() => DestinyStorySession.findOneAndUpdate(
      { sessionId, userId, status: "active", revision, $or: [{ pendingRequestId: "" }, { pendingRequestId: requestId }, { pendingLeaseUntil: { $lte: now } }] },
      { $set: { pendingRequestId: requestId, pendingLeaseUntil: leaseUntil } },
      { new: true },
    ).lean()),
    finish: ({ sessionId, userId, revision, requestId, state, scene, status, ending }) => run(() => DestinyStorySession.findOneAndUpdate(
      { sessionId, userId, revision, pendingRequestId: requestId },
      { $set: { state, status, ending, lastRequestId: requestId, pendingRequestId: "", pendingLeaseUntil: null }, $push: { scenes: scene }, $inc: { revision: 1 } },
      { new: true },
    ).lean()),
    release: ({ sessionId, userId, requestId }) => run(() => DestinyStorySession.updateOne(
      { sessionId, userId, pendingRequestId: requestId },
      { $set: { pendingRequestId: "", pendingLeaseUntil: null } },
    )),
  };
}
