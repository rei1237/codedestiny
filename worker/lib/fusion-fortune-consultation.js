// 초융합 상담 보관본 — 저장·조회.
//
// 왜 있는가: 초융합은 5만원짜리 단발 리딩인데 결과가 어디에도 남지 않아 새로고침 한 번에
// 사라졌다. 생성 중인 결과도 보관해 재개와 완료 후 재열람을 가능하게 한다.
//
// 🔴 이 모듈은 결제를 판정하지 않는다. 저장은 이미 결제·검증이 끝난 결과에만 일어나고,
//    조회는 userId 가 일치하는 본인 결과만 돌려준다(재열람에 추가 결제 없음).
//
// 재개용 최초 입력·계산값은 소유자에게 묶인 비공개 snapshot에 보존한다.
// 목록에는 원문·계산값을 노출하지 않고 주제·닉네임 등 최소 정보만 반환한다.

import { resultStorageUnavailable } from "./result-storage.js";
import { FusionFortuneConsultation } from "./models.js";
import { publicRetryState } from "./paid-delivery-stuck.js";
import { countFusionFortuneVisibleText, FUSION_GROUP_MAX_ATTEMPTS, fusionGroupAttemptLimit, FUSION_UNBILLED_RETRY_LIMIT } from "./fusion-fortune.js";

// mongoose Mixed 필드는 상한이 없어 16MB 문서 한계까지 들어간다. 인생의 책이 본문에
// 200,000자 상한을 둔 것과 같은 이유로, 비정상적으로 커진 결과는 저장하지 않는다.
// 저장 실패는 호출자가 재시도 가능한 저장 장애로 반환한다.
export const FUSION_CONSULTATION_MAX_RESULT_CHARS = 200000;
export { FUSION_GROUP_MAX_ATTEMPTS };
// generation_failed는 환불 절차가 소유한다. 생성·재개 쓰기는 완료본과 마찬가지로 손대지 않는다.
const CLOSED_STATUSES = ["completed", "generation_failed"];

export function fusionConsultationPublicStatus(consultation) {
  return ["generating", "delivery_pending"].includes(consultation?.status) ? "partial" : consultation?.status || "completed";
}

function text(value, max = 200) {
  return String(value || "").trim().slice(0, max);
}

function newConsultationId() {
  return globalThis.crypto?.randomUUID?.()
    || `fusion-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// Shortens the longest string field (keys, arrays and structure stay) until the document fits.
// null only when no prose is left to clip, e.g. a runaway array of short strings.
function clipFusionResultToCap(result, cap) {
  const copy = JSON.parse(JSON.stringify(result));
  for (let size = JSON.stringify(copy).length, pass = 0; size > cap && pass < 400; size = JSON.stringify(copy).length, pass += 1) {
    let longest = null;
    const visit = node => Object.keys(node).forEach(key => {
      if (typeof node[key] === "string") { if (!longest || node[key].length > longest.node[longest.key].length) longest = { node, key }; }
      else if (node[key] && typeof node[key] === "object") visit(node[key]);
    });
    visit(copy);
    const value = longest ? longest.node[longest.key] : "";
    if (value.length < 2) return null;
    const keep = Math.max(Math.floor(value.length / 2), value.length - (size - cap));
    const head = value.slice(0, keep), end = Math.max(...[".", "!", "?", "。", "\n"].map(mark => head.lastIndexOf(mark)));
    longest.node[longest.key] = (end >= keep / 2 ? head.slice(0, end + 1) : head).trim();
  }
  return JSON.stringify(copy).length <= cap ? copy : null;
}

/**
 * 보관본 문서를 만든다. DB 를 건드리지 않는 순수 함수 — 프라이버시 경계와 상한을
 * 여기서 확인하므로 테스트가 DB 없이 계약 전체를 검증할 수 있다.
 *
 * @returns {{ ok: true, doc: object } | { ok: false, reason: string }}
 */
export function buildFusionConsultationDoc({ requestId, userId, input = {}, result, generationSource = "", llmMeta = null, qualityTier = "", qualityNotice = "", stage = 2, nextStage = null, deliveryState } = {}) {
  if (!text(userId, 120)) return { ok: false, reason: "missing_user" };
  if (!text(requestId, 180)) return { ok: false, reason: "missing_request_id" };
  if (!result || typeof result !== "object" || Array.isArray(result)) return { ok: false, reason: "missing_result" };

  let serialized = "";
  try {
    serialized = JSON.stringify(result);
  } catch {
    return { ok: false, reason: "unserializable_result" };
  }
  if (!serialized || serialized.length > FUSION_CONSULTATION_MAX_RESULT_CHARS) {
    // A paid result is never refused for its length: prose is clipped at a sentence end to fit the cap.
    result = serialized ? clipFusionResultToCap(result, FUSION_CONSULTATION_MAX_RESULT_CHARS) : null;
    if (!result) return { ok: false, reason: "result_too_large" };
  }

  return {
    ok: true,
    doc: {
      id: newConsultationId(),
      userId: text(userId, 120),
      idempotencyKey: text(requestId, 180),
      title: text(result.title, 200),
      inputSummary: {
        topic: text(input.topic, 80),
        calendarType: text(input.calendarType, 10) === "lunar" ? "lunar" : "solar",
        gender: ["female", "male", "unspecified"].includes(text(input.gender, 20)) ? text(input.gender, 20) : "unspecified",
        nickname: text(input.nickname, 40),
        birthTimeKnown: input.birthTimeUnknown !== true && Boolean(text(input.birthTime, 5)),
        birthPlaceKnown: Boolean(input.birthPlace && typeof input.birthPlace === "object"),
      },
      result,
      // 🔴 이름 그대로 **화면에 보이는 글자 수**다. 옛 값은 JSON 직렬화 길이(serialized.length)라
      //    키·따옴표·이스케이프까지 세어 실제보다 컸고(2026-09-06 실측: 36,690자 결과가 39,325자,
      //    +7%), 그래서 클라이언트가 이 값을 못 쓰고 따로 셌다(app/fusion-fortune/_lib/reading.ts).
      //    서버·클라이언트가 같은 셈법(countFusionFortuneVisibleText)을 보게 맞춘다.
      // 🔴 문서 크기 상한은 별개 축이라 그대로 serialized.length 로 판정한다(위 result_too_large) —
      //    16MB 문서 한계를 막는 것은 직렬화 크기이지 화면 글자 수가 아니다.
      visibleTextLength: countFusionFortuneVisibleText(result),
      generationSource: text(generationSource, 40),
      // 강등 배달이면 그 사실이 재열람·PDF 에도 따라가야 한다. 화면에서만 알리면
      // 다시 열었을 때 "왜 짧지?"에 답할 근거가 사라진다.
      qualityTier: text(qualityTier, 20) || "full",
      qualityNotice: text(qualityNotice, 300),
      // 2단계 생성: 1단계(여섯 체계 섹션)만 저장된 문서는 partial 이다. 소유 목록과
      // requestId 조회에서 되찾아 미완료 부분을 이어 간다. 2단계 저장이 같은 문서를 completed 로 덮는다.
      // 옛 보관본(stage 필드 없음)은 응답 기본값이 completed/2 로 읽는다.
      status: deliveryState === "delivery_pending" ? "delivery_pending" : Number(stage) === 1 || result.expertMeta?.complete === false || qualityTier === "partial" ? "partial" : "completed",
      stage: Number(stage) === 1 ? 1 : 2,
      nextStage: nextStage === 1 || nextStage === 2 ? nextStage : null,
      llmMeta: llmMeta && typeof llmMeta === "object" ? llmMeta : null,
    },
  };
}

/**
 * 보관본 저장(멱등). 같은 requestId 재시도는 같은 문서를 갱신한다 —
 * 결제 1회당 보관본 1개라는 불변식이 여기서 지켜진다.
 *
 * @returns 저장된 문서의 id. 저장하지 않았으면 "".
 */
export async function saveFusionFortuneConsultation(payload) {
  const built = buildFusionConsultationDoc(payload);
  if (!built.ok) {
    console.warn("[fusion-fortune-consultation-skipped]", { reason: built.reason });
    return "";
  }
  const { id, userId, idempotencyKey, ...rest } = built.doc;
  const existing = await FusionFortuneConsultation.findOne({ userId, idempotencyKey }).lean();
  if (existing?.status === "completed") {
    if (payload.lease && JSON.stringify(existing.result) !== JSON.stringify(rest.result)) return "";
    return text(existing.id, 120);
  }
  if (existing?.status === "generation_failed") return "";
  const saved = await FusionFortuneConsultation.findOneAndUpdate(
    { userId, idempotencyKey, status: { $nin: CLOSED_STATUSES }, ...fusionLeaseFilter(payload.lease) },
    { $set: rest, $setOnInsert: { id, userId, idempotencyKey } },
    { upsert: !payload.lease, new: true, setDefaultsOnInsert: true },
  ).lean();
  if (!saved?.id) return "";
  const confirmed = await FusionFortuneConsultation.findOne({ userId, idempotencyKey }).lean();
  if (!confirmed || confirmed.status !== rest.status || JSON.stringify(confirmed.result) !== JSON.stringify(rest.result)) return "";
  return text(confirmed.id, 120);
}

function fusionLeaseFilter(lease) {
  return lease ? { "generationLease.token": lease.token, "generationLease.expiresAt": { $gt: new Date() } } : {};
}

/** One lease spans both generation stages, provider reservations and verified delivery. */
export async function claimFusionDeliveryLease({ userId, requestId, ttlMs = 150000 }) {
  const owner = text(userId, 120), key = text(requestId, 180);
  if (!owner || !key) throw resultStorageUnavailable(key);
  const now = new Date();
  // Background generation holds the lease past its own deadline so a browser retry cannot run beside it.
  const lease = { token: crypto.randomUUID(), expiresAt: new Date(now.getTime() + (Number(ttlMs) > 0 ? Number(ttlMs) : 150000)) };
  try {
    const saved = await FusionFortuneConsultation.findOneAndUpdate(
      { userId: owner, idempotencyKey: key, status: { $nin: CLOSED_STATUSES }, $or: [{ generationLease: null }, { "generationLease.expiresAt": { $lte: now } }] },
      { $set: { generationLease: lease }, $setOnInsert: { id: newConsultationId(), userId: owner, idempotencyKey: key, generationSnapshot: null, result: {}, status: "partial", stage: 1, nextStage: 1 } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).lean();
    const confirmed = saved?.id && await FusionFortuneConsultation.findOne({ userId: owner, idempotencyKey: key, "generationLease.token": lease.token }).lean();
    if (!confirmed) throw resultStorageUnavailable(key);
    return lease;
  } catch (error) {
    if (Number(error?.code) === 11000) throw Object.assign(new Error("generation lease busy"), { code: "FUSION_FORTUNE_REQUEST_IN_PROGRESS", status: 409 });
    throw resultStorageUnavailable(key);
  }
}

export async function releaseFusionDeliveryLease({ userId, requestId, lease }) {
  if (!lease?.token) return;
  await FusionFortuneConsultation.updateOne({ userId: text(userId, 120), idempotencyKey: text(requestId, 180), "generationLease.token": lease.token }, { $set: { generationLease: null } });
}

/** Private, owner-bound resume input and calculated context. Never included in lists. */
export async function saveFusionGenerationSnapshot({ userId, requestId, input, context, calculatedAt, lease, history }) {
  try {
    const owner = text(userId, 120), key = text(requestId, 180);
    if (!owner || !key || !context || JSON.stringify({ input, context }).length > 1000000) throw resultStorageUnavailable(key);
    const existing = await FusionFortuneConsultation.findOne({ userId: owner, idempotencyKey: key }).lean();
    if (existing?.generationSnapshot?.context || existing?.status === "completed") return existing.generationSnapshot;
    const snapshot = { input, context, calculatedAt, requestId: key, attempts: {}, ...(history ? { history } : {}) };
    const saved = await FusionFortuneConsultation.findOneAndUpdate(
      { userId: owner, idempotencyKey: key, generationSnapshot: null, status: { $nin: CLOSED_STATUSES }, ...fusionLeaseFilter(lease) },
      { $set: { generationSnapshot: snapshot }, $setOnInsert: { id: newConsultationId(), userId: owner, idempotencyKey: key, result: {}, status: "partial", stage: 1, qualityTier: "partial" } },
      { upsert: !lease, new: true, setDefaultsOnInsert: true },
    ).lean();
    if (!saved?.id) throw resultStorageUnavailable(key);
    const confirmed = await FusionFortuneConsultation.findOne({ userId: owner, idempotencyKey: key }).lean();
    if (JSON.stringify(confirmed?.generationSnapshot) !== JSON.stringify(snapshot)) throw resultStorageUnavailable(key);
    return confirmed.generationSnapshot;
  } catch { throw resultStorageUnavailable(requestId); }
}

/** Reserve a provider call before starting it; lost responses never reset its budget. */
export async function reserveFusionGroupAttempt({ userId, requestId, groupId, lease, lengthRepair = false, unbilled = false }) {
  if (unbilled) return returnUnbilledFusionAttempt({ userId, requestId, groupId, lease, lengthRepair });
  const owner = text(userId, 120), key = text(requestId, 180);
  if (!/^[a-zA-Z0-9_-]{1,60}$/.test(String(groupId))) throw resultStorageUnavailable(key);
  const field = `generationSnapshot.attempts.${groupId}`;
  const repairField = `generationSnapshot.lengthRepairs.${groupId}`;
  try {
    const current = await FusionFortuneConsultation.findOne({ userId: owner, idempotencyKey: key }).lean();
    const limit = fusionGroupAttemptLimit(current?.generationSnapshot);
    const reserved = await FusionFortuneConsultation.findOneAndUpdate({ userId: owner, idempotencyKey: key, status: { $nin: CLOSED_STATUSES }, ...fusionLeaseFilter(lease),
      ...(lengthRepair ? { [repairField]: { $ne: true } } : {}),
      "generationSnapshot.context": { $exists: true }, $or: [{ [field]: { $exists: false } }, { [field]: { $lt: limit } }] },
      { $inc: { [field]: 1 }, ...(lengthRepair ? { $set: { [repairField]: true } } : {}) }, { new: true }).lean();
    const attempt = Number(reserved?.generationSnapshot?.attempts?.[groupId]);
    if (!attempt || attempt > limit) throw resultStorageUnavailable(key);
    const confirmed = await FusionFortuneConsultation.findOne({ userId: owner, idempotencyKey: key }).lean();
    const confirmedAttempt = Number(confirmed?.generationSnapshot?.attempts?.[groupId]);
    if (lengthRepair && confirmed?.generationSnapshot?.lengthRepairs?.[groupId] !== true) throw resultStorageUnavailable(key);
    if (!Number.isFinite(confirmedAttempt) || confirmedAttempt < attempt) throw resultStorageUnavailable(key);
    return attempt;
  } catch { throw resultStorageUnavailable(key); }
}

/**
 * Hand back a reservation whose call Gemini never billed (token-count outage, 429, 5xx).
 * At most FUSION_UNBILLED_RETRY_LIMIT per group, so a provider outage cannot loop forever.
 * Returns the attempt count after the hand-back, or null when nothing changed.
 */
export async function returnUnbilledFusionAttempt({ userId, requestId, groupId, lease, lengthRepair = false }) {
  if (!lease?.token || !/^[a-zA-Z0-9_-]{1,60}$/.test(String(groupId))) return null;
  const field = `generationSnapshot.attempts.${groupId}`;
  const unbilledField = `generationSnapshot.unbilledFailures.${groupId}`;
  try {
    const saved = await FusionFortuneConsultation.findOneAndUpdate({ userId: text(userId, 120), idempotencyKey: text(requestId, 180),
      status: { $nin: CLOSED_STATUSES }, ...fusionLeaseFilter(lease), [field]: { $gte: 1 },
      $or: [{ [unbilledField]: { $exists: false } }, { [unbilledField]: { $lt: FUSION_UNBILLED_RETRY_LIMIT } }] },
    { $inc: { [field]: -1, [unbilledField]: 1 }, ...(lengthRepair ? { $set: { [`generationSnapshot.lengthRepairs.${groupId}`]: false } } : {}) }, { new: true }).lean();
    const attempt = Number(saved?.generationSnapshot?.attempts?.[groupId]);
    return saved && Number.isInteger(attempt) && attempt >= 0 ? attempt : null;
  } catch { return null; }
}

/** One explicit recovery allowance for the existing purchase; never reset spent attempts. */
export async function requestFusionRecovery({ userId, requestId, lease }) {
  if (!lease?.token) throw resultStorageUnavailable(requestId);
  const saved = await FusionFortuneConsultation.findOneAndUpdate({
    userId: text(userId, 120), idempotencyKey: text(requestId, 180),
    status: { $nin: CLOSED_STATUSES }, ...fusionLeaseFilter(lease),
    "generationSnapshot.context": { $exists: true },
  }, { $set: {
    "generationSnapshot.recovery.manualGranted": true,
    "generationSnapshot.recovery.reviewRequired": false,
  } }, { new: true }).lean();
  if (!saved?.generationSnapshot?.recovery?.manualGranted) throw resultStorageUnavailable(requestId);
  return saved.generationSnapshot;
}

/**
 * 2026-11-20 R10 다시 시도(사용자 결정 "7일 다시 시도로 통일"): 보류된 주문을 같은 회차로 다시 연다.
 * 추가 결제·차감 없이 장별 시도 예산만 새로 연다. 창(생성 + 7일)이 지났거나 환불이 시작됐으면 null.
 */
export async function reopenFusionRetry({ userId, id, now = Date.now() } = {}) {
  const fresh = await getFusionFortuneConsultation({ userId, id });
  if (!fresh || !publicRetryState(fresh, now)) return null;
  const saved = await FusionFortuneConsultation.updateOne({
    userId: fresh.userId, id: fresh.id, status: "generation_failed", updatedAt: fresh.updatedAt,
    "llmMeta.refundEligibleAt": { $exists: false }, "llmMeta.deliveryRefund": { $exists: false },
  }, { $set: {
    status: "partial", generationLease: null,
    "generationSnapshot.attempts": {}, "generationSnapshot.unbilledFailures": {}, "generationSnapshot.recovery": {},
    "llmMeta.retryable.reopens": Number(fresh.llmMeta.retryable.reopens || 0) + 1, "llmMeta.retryable.reopenedAt": new Date(now),
  } });
  return saved?.matchedCount ? { ...fresh, status: "partial" } : null;
}

/** 보류 주문을 환불 대상으로 넘긴다(고객 요청·창 만료). 이미 환불이 시작됐으면 그대로 true(멱등). */
export async function markFusionRetryRefundDue({ userId, id, now = Date.now(), reason = "CUSTOMER_REQUEST" } = {}) {
  const fresh = await getFusionFortuneConsultation({ userId, id });
  if (!fresh || fresh.status !== "generation_failed" || !fresh.llmMeta?.retryable) return false;
  if (fresh.llmMeta.refundEligibleAt || fresh.llmMeta.deliveryRefund) return true;
  const saved = await FusionFortuneConsultation.updateOne({
    userId: fresh.userId, id: fresh.id, status: "generation_failed", updatedAt: fresh.updatedAt,
    "llmMeta.refundEligibleAt": { $exists: false },
  }, { $set: { "llmMeta.refundEligibleAt": new Date(now), "llmMeta.retryable.refundReason": String(reason).slice(0, 40) } });
  return Boolean(saved?.matchedCount);
}

/** 단건 조회 — 본인 결과만. 없으면 null. */
export async function getFusionFortuneConsultation({ userId, id } = {}) {
  if (!text(userId, 120) || !text(id, 120)) return null;
  return FusionFortuneConsultation.findOne({ userId: text(userId, 120), id: text(id, 120) }).lean();
}

/**
 * requestId(= 결제 증빙 키)로 단건 조회 — 본인 결과만. 없으면 null.
 *
 * 🔴 이것이 회수 앵커다. 저장은 배달보다 **먼저** 일어나므로(routes/fusion-fortune.js 의
 *    onDelivery), result SSE 가 나가기 직전에 연결이 끊겨도 결과는 이미 남아 있다.
 *    클라이언트는 실패 UI 를 띄우기 전에 이 키로 한 번 되찾아 본다.
 *    userId+idempotencyKey 에는 unique 인덱스가 있다
 *    (scripts/migrations/20260812-add-fusion-fortune-consultation-indexes.mjs).
 */
export async function getFusionFortuneConsultationByRequestId({ userId, requestId } = {}) {
  if (!text(userId, 120) || !text(requestId, 180)) return null;
  return FusionFortuneConsultation.findOne({ userId: text(userId, 120), idempotencyKey: text(requestId, 180) }).lean();
}

export async function getLatestPendingFusionConsultation({ userId }) {
  if (!text(userId, 120)) return null;
  return FusionFortuneConsultation.findOne({ userId: text(userId, 120), status: { $in: ["partial", "generating", "delivery_pending"] }, "generationSnapshot.context": { $exists: true } }).sort({ createdAt: -1 }).lean();
}

/** 최근 목록 — 본문(result)은 제외한다. 목록 응답에 2만자를 실을 이유가 없다. */
export async function listFusionFortuneConsultations({ userId, limit = 10 } = {}) {
  if (!text(userId, 120)) return [];
  const size = Math.min(Math.max(Number(limit) || 10, 1), 20);
  return FusionFortuneConsultation.find({ userId: text(userId, 120), status: "completed" })
    .select("id idempotencyKey title inputSummary generationSource qualityTier status createdAt")
    .sort({ createdAt: -1 })
    .limit(size)
    .lean();
}
