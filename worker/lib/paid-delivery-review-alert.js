// 2026-11-28 S5: 자동 환불이 닿지 않는 유료 전달 실패를 운영자에게 알린다(알림만, 쓰기는 표식뿐).
// 대상은 자동 경로가 끝났지만 사람이 처리해야 하는 두 종류다.
//  1) 서술형 실행 원장(ServiceExecutionTransaction)의 보류: paid-narrative-retry.js 의 hold()·refund_failed 가
//     metadata.paidNarrativeRetry.alertPending 을 세운다. 보류되면 reasonCode 가 정산 대상 밖으로 바뀌어
//     예전에는 아무도 다시 읽지 않았다. 토스 서사는 결제 근거가 없어 7일 시점에 전부 여기로 온다.
//  2) 공용 상담 문서(SERVICES)의 수동 검토: 토스 인앱결제(파트너 환불 API 없음 — 환불은 고객이 토스 앱에서
//     요청하고 파트너가 콘솔에서 승인)와 *_REVIEW 코드로 manual_review 가 된 문서.
// 2026-12-06 재발 방지: 운영에서 7일 넘게 멈춘 유료 주문 가운데 아무 알림에도 걸리지 않던 두 종류를 같은 알림에 넣는다.
//  3) 휴먼 디자인 리포트(HumanDesignReport): 복구 크론은 7일 뒤 손을 떼고 타임아웃 스윕은 partial 을 계속 미루기만 한다.
//  4) 결제 전 접수(v2) 표식이 없는 질문 상품 원장: 7일 정산 대상이 아니라 스윕이 매일 다시 보류만 한다.
//  둘 다 알림과 표식만 쓴다. 환불·재생성·주문 상태 변경은 하지 않는다.
// 🔴 알림에는 내부 식별자 앞 12자·기능 키·코드·날짜만 넣는다. userId·이메일·생년월일·상담 내용은 넣지 않는다.
// 발송권과 일일 시도 예산은 전용 원장에, 수락 표식은 원본에 조건부로 기록한다.
import { createHash } from "node:crypto";
import { connectDb, withMongoRetry } from "./db.js";
import { ServiceExecutionTransaction, NewYearAiConsultation, LifeBookAiConsultation, SajuCompatPremiumConsultation,
  FusionFortuneConsultation, HumanDesignReport, LoveSecretAiConsultation, NeoOperationRoomConsultation } from "./models.js";
import { RECOVERY_WINDOW_MS } from "./paid-delivery-stuck.js";
import { PAID_NARRATIVE_RETRYABLE_CODES, PREPARED_QUESTION_RETRY_FEATURES } from "../routes/paid-narrative-retry.js";

const HUMAN_DESIGN = "human-design-report";
export const CONSULTATION_MODELS = Object.freeze({ "new-year-ai": NewYearAiConsultation, "life-book-ai": LifeBookAiConsultation,
  "saju-compat-premium": SajuCompatPremiumConsultation, "fusion-fortune": FusionFortuneConsultation, [HUMAN_DESIGN]: HumanDesignReport,
  // 2026-12-20 FLOW_V2 STEP 6-5: 연애 비책·네오 상담실도 같은 상담 문서 모양(id·userId·status·accessType·llmMeta)이다.
  // 7일 넘게 멈춘 미정산 문서를 같은 알림으로 잡는다. 두 상품은 llmMeta.deliveryRefund 를 쓰지 않아 첫 절(토스·수동 검토)에는 들지 않는다.
  "love-secret-ai": LoveSecretAiConsultation, "neo-operation-room": NeoOperationRoomConsultation });
// 이 상품들의 id 앞부분에는 상품명이나 userId 끝자리가 들어간다(human-design-report:<userId>:…, lsai_<userId 끝 8자>_…,
// neoop_<userId 끝 8자>_…). 알림에는 문서 _id 를 쓴다.
const REF_BY_DOCUMENT_ID = new Set([HUMAN_DESIGN, "love-secret-ai", "neo-operation-room"]);

const short = value => String(value ?? "").slice(0, 12);
const code = value => String(value ?? "").replace(/[^A-Za-z0-9_:-]/g, "").slice(0, 60) || "-";
const day = value => { const t = new Date(value ?? NaN); return Number.isFinite(t.getTime()) ? t.toISOString().slice(0, 10) : "-"; };

// The third clause mirrors what settleDuePaidNarrativeRetryRefunds leaves out: a question product without the
// pre-checkout proof (paidNarrativeProof.deliveryVersion 2). It keeps its hold code and is only re-held each day.
export const heldNarrativeFilter = (now = Date.now()) => ({ $or: [
  { status: { $in: ["pending", "failed"] }, "metadata.paidNarrativeRetry.alertPending": true },
  { status: "pending", featureKey: { $in: [...PREPARED_QUESTION_RETRY_FEATURES] }, "metadata.paidNarrativeProof.deliveryVersion": { $ne: 2 },
    "metadata.paidNarrative": { $exists: true }, reasonCode: { $in: [...PAID_NARRATIVE_RETRYABLE_CODES] },
    refundStatus: { $in: [null, "none"] }, createdAt: { $lte: new Date(now - RECOVERY_WINDOW_MS) },
    "metadata.paidNarrativeRetry.heldAt": null, "metadata.paidNarrativeRetry.alertedAt": null },
  { status: 'awaiting_payment', 'metadata.paidIntent.reviewRequired': true, $or: [
    { 'metadata.paidIntent.alertedAt': null },
    { 'metadata.paidIntent.alertedCode': { $exists: true },
      $expr: { $ne: ['$metadata.paidIntent.alertedCode', '$metadata.paidIntent.code'] } },
  ] },
] });
// Old partial records can predate retryable.refundAt. Neither the seven-day generation
// scan nor the retry-expiry sweep sees them. Discover them without generating/refunding
// anything: historical repairs still require a reviewed, owner-scoped recovery list.
export const overdueConsultationFilter = now => ({
  status: { $in: ["partial", "generating", "delivery_pending"] },
  createdAt: { $lte: new Date(now - RECOVERY_WINDOW_MS) },
  accessType: { $ne: "admin" },
  "llmMeta.refundEligibleAt": null, "llmMeta.deliveryRefund": null,
  $or: [{ "llmMeta.lockedAt": null }, { "llmMeta.lockedAt": { $lte: new Date(now - 330000) } },
    { "llmMeta.lockedAt": { $lte: new Date(now - 330000).toISOString() } }],
});
const consultationFields = ["accessSource", "llmMeta.refundEligibleAt", "llmMeta.deliveryRefund.status", "llmMeta.deliveryRefund.code", "llmMeta.deliveryRefund.updatedAt"];
export const consultationReviewFilter = (now = Date.now()) => ({ $and: [{ $or: [
    { "llmMeta.operatorAlertedAt": { $exists: false } },
    { "llmMeta.operatorReviewVersion": { $exists: true }, $expr: { $ne: ["$llmMeta.operatorReviewVersion",
      consultationFields.map(path => ({ $ifNull: ["$" + path, null] }))] } },
  ] }],
  $or: [
    { status: "generation_failed", $or: [{ accessSource: "toss", "llmMeta.refundEligibleAt": { $exists: true } }, { "llmMeta.deliveryRefund.status": "manual_review" }] },
    overdueConsultationFilter(now),
  ] });

function narrativeLine(doc) {
  if (doc.status === 'awaiting_payment') return `- 입력 준비 ${short(doc._id)} ${code(doc.featureKey)} ${code(doc.metadata?.paidIntent?.code)} → 결제 증빙·접수 상태 확인(자동 재결제 없음)`;
  const retry = doc.metadata?.paidNarrativeRetry || {}, toss = doc.metadata?.tossPaidNarrative === true;
  const cause = retry.refundFailedAt ? "REFUND_FAILED" : code(retry.holdCode || doc.reasonCode);
  // alertPending 없이 온 원장은 7일 정산 대상 밖의 질문 상품이다(heldNarrativeFilter 셋째 절).
  const hint = toss ? "토스 콘솔 환불 요청 승인·고객 안내" : retry.refundFailedAt ? "PG·이용권 환불 수동 확인"
    : retry.alertPending === true ? "결제 근거 수동 확인" : "7일 초과 미정산 → 결제 근거·저장 결과 대조(자동 환불·재생성 없음)";
  return `- 서사 ${short(doc._id)} ${code(doc.featureKey)} ${cause}${toss ? " [토스]" : ""} 생성 ${day(doc.createdAt)} → ${hint}`;
}
function consultationLine(service, doc) {
  // 휴먼 디자인의 id 는 "human-design-report:<userId>:…" 라 앞 12자가 상품명뿐이다. 문서 _id 를 쓴다.
  const ref = short(REF_BY_DOCUMENT_ID.has(service) ? doc._id : doc.id);
  if (["partial", "generating", "delivery_pending"].includes(doc.status)) {
    return `- 상담 ${service} ${ref} DELIVERY_WINDOW_EXPIRED_UNSETTLED 생성 ${day(doc.createdAt)} → 구매 증빙·저장 결과 대조 후 선별 복구 검토(자동 재생성·환불 없음)`;
  }
  const toss = doc.accessSource === "toss", cause = toss ? "TOSS_ORDER_REVIEW_REQUIRED" : code(doc.llmMeta?.deliveryRefund?.code || "MANUAL_REVIEW");
  return `- 상담 ${service} ${ref} ${cause} 생성 ${day(doc.createdAt)} → ${toss ? "토스 콘솔 환불 요청 승인·고객 안내" : "환불 수동 확인"}`;
}

const durable = { writeConcern: { w: "majority" } };
const retryWindow = 23 * 60 * 60 * 1000; // Resend retains keys for 24h. Leave room for request latency.
const valueAt = (doc, path) => path.split(".").reduce((parent, key) => parent?.[key], doc);
function snapshot(doc, paths) {
  return Object.fromEntries(paths.map(path => {
    const value = valueAt(doc, path);
    if (value === undefined) return [path, { $exists: false }];
    if (value === null) return [path, { $eq: null, $exists: true }];
    return [path, value];
  }));
}
const warn = (reason, key, error) => console.warn("[paid-delivery-review-alert]", { reason, key, dbCode: error?.code });

function reviewEvent(service, model, doc, now) {
  const intent = !service && doc.status === "awaiting_payment";
  const fields = service ? consultationFields : intent ? ["metadata.paidIntent.code"] :
    ["metadata.paidNarrativeRetry.heldAt", "metadata.paidNarrativeRetry.holdCode", "metadata.paidNarrativeRetry.refundFailedAt", "reasonCode"];
  const version = fields.map(path => valueAt(doc, path) ?? null);
  const source = { kind: service || (intent ? "intent" : "narrative"), id: String(doc._id ?? doc.id) };
  const identity = [source.kind, source.id, doc.createdAt, ...version];
  const key = "review/" + createHash("sha256").update(JSON.stringify(identity)).digest("hex");
  const filter = { ...(service ? consultationReviewFilter(now) : heldNarrativeFilter(now)),
    ...(doc._id != null ? { _id: doc._id } : {}),
    ...(service ? { id: doc.id, userId: doc.userId } : {}),
    ...snapshot(doc, [...fields, "createdAt", "updatedAt", "status"]) };
  function mark(at) {
    if (service) {
      const marker = { operatorAlertedAt: at, operatorReviewVersion: { $literal: version } };
      return [{ $set: { llmMeta: { $mergeObjects: ["$llmMeta", marker] } } }];
    }
    if (intent) return { $set: { "metadata.paidIntent.alertedAt": at, "metadata.paidIntent.alertedCode": doc.metadata?.paidIntent?.code ?? null } };
    return { $set: { "metadata.paidNarrativeRetry.alertPending": false, "metadata.paidNarrativeRetry.alertedAt": at } };
  }
  return { key, source, model, filter, mark, message: { idempotencyKey: key, subject: "[결제 전달] 운영자 처리 필요 1건",
    text: service ? consultationLine(service, doc) : narrativeLine(doc) } };
}

// Walk past unresolved dispatches without allowing them to hide later incidents.
async function* candidates(env, service, model, now, limit) {
  const filter = service ? consultationReviewFilter(now) : heldNarrativeFilter(now);
  const projection = service ? "id userId status createdAt updatedAt " + consultationFields.join(" ") :
    "status featureKey reasonCode createdAt updatedAt metadata.tossPaidNarrative metadata.paidNarrativeRetry metadata.paidIntent.code";
  let after;
  while (true) {
    const docs = await withMongoRetry(env, () => model.find(after ? { ...filter, _id: { $gt: after } } : filter)
      .sort({ _id: 1 }).limit(limit).select(projection).lean());
    for (const doc of docs) yield reviewEvent(service, model, doc, now);
    if (docs.length < limit) return;
    after = docs[docs.length - 1]._id;
  }
}

async function reserveAttempt(ledger, now) {
  const key = "budget/" + day(now);
  try {
    const result = await ledger.updateOne({ _id: key, attempts: { $lt: 5 } }, { $inc: { attempts: 1 } }, { ...durable, upsert: true });
    return result.matchedCount === 1 || result.upsertedCount === 1;
  } catch (error) {
    // A full bucket cannot match. Its unique _id rejects the attempted insert.
    if (error.code === 11000) return false;
    throw error;
  }
}

async function markAccepted(env, event, at) {
  try {
    const result = await withMongoRetry(env, () => event.model.updateOne(event.filter, event.mark(at),
      { ...durable, updatePipeline: true, timestamps: false }), { retries: 0 });
    if (!result.matchedCount) warn("source_changed", event.key);
    return result.matchedCount;
  } catch (error) {
    warn("marker_write_failed", event.key, error);
    return 0;
  }
}

export async function alertPaidDeliveryReviews(env, { notify, now, clock = () => now ?? Date.now(), limit = 10,
  executionModel = ServiceExecutionTransaction, consultationModels = CONSULTATION_MODELS,
  ledger: collection } = {}) {
  if (typeof notify !== "function") return { alerted: 0, reason: "no_notify" };
  if (!Number.isSafeInteger(limit) || limit <= 0) return { alerted: 0, reason: "invalid_limit" };
  const dispatches = () => collection ?? executionModel.db.db.collection("paid_delivery_review_dispatches");
  const ledger = {
    findOne: filter => withMongoRetry(env, () => dispatches().findOne(filter)),
    updateOne: (filter, update, options) => withMongoRetry(env, () => dispatches().updateOne(filter, update, options), { retries: 0 }),
  };
  let attempted = false, alerted = 0, reason;
  for (const [service, model] of [[null, executionModel], ...Object.entries(consultationModels)]) {
    for await (const event of candidates(env, service, model, clock(), limit)) {
      const { key, message } = event;
      try {
        let row = await ledger.findOne({ _id: key });
        if (row?.state === "accepted") {
          alerted += await markAccepted(env, event, row.acceptedAt);
          continue;
        }
        if (row && row.state !== "ready") { warn("needs_reconciliation", key); continue; }
        if (!row) {
          await ledger.updateOne({ _id: key }, { $setOnInsert: { message, source: event.source, state: "ready" } }, { ...durable, upsert: true });
          row = await ledger.findOne({ _id: key });
        }
        const at = new Date(clock());
        if (row.firstAttemptAt && +at - +row.firstAttemptAt >= retryWindow) {
          await ledger.updateOne({ _id: key, state: "ready", firstAttemptAt: row.firstAttemptAt },
            { $set: { state: "unknown", reason: "retry_window_closed" } }, durable);
          warn("retry_window_closed", key);
          continue;
        }
        // No lease takeover. A dead worker may have reached the provider already.
        const own = await ledger.updateOne({ _id: key, state: "ready", firstAttemptAt: row.firstAttemptAt ?? null }, { $set: { state: "dispatching", claimedAt: at } }, durable);
        if (!own.matchedCount) continue;
        const owned = { _id: key, state: "dispatching" };
        if (!(await withMongoRetry(env, () => model.exists(event.filter)))) {
          await ledger.updateOne(owned, { $set: { state: "ready" } }, durable);
          warn("source_changed", key);
          continue;
        }
        let allowed = false;
        const budgetTime = clock();
        try {
          allowed = await reserveAttempt(ledger, budgetTime);
          if (!allowed) reason = "daily_limit";
        } catch (error) { reason = "budget_unavailable"; warn(reason, key, error); }
        if (!allowed || day(clock()) !== day(budgetTime)) {
          reason ||= "utc_rollover";
          warn(reason, key);
          await ledger.updateOne(owned, { $set: { state: "ready" } }, durable);
          return { alerted, reason };
        }
        attempted = true;
        const sent = await notify(row.message);
        if (!sent?.delivered) {
          reason = sent?.reason || "not_delivered";
          // Only "unconfigured" guarantees zero outbound requests. One bounded retry uses the frozen message.
          const retry = reason === "unconfigured" && !row.firstAttemptAt;
          await ledger.updateOne(owned, { $set: { state: retry ? "ready" : "unknown", reason,
            firstAttemptAt: row.firstAttemptAt || at } }, durable);
          warn(reason, key);
          return { alerted, reason };
        }
        await ledger.updateOne(owned, { $set: { state: "accepted", acceptedAt: at } }, durable);
        alerted += await markAccepted(env, event, at);
        return { alerted };
      } catch (error) {
        warn("dispatch_reconciliation_required", key, error);
        if (attempted) return { alerted, reason: "dispatch_reconciliation_required" };
      }
    }
  }
  return reason ? { alerted, reason } : { alerted };
}

export async function runPaidDeliveryReviewAlertTask(env, { connect, notify } = {}) {
  await (connect || connectDb)(env);
  const sender = notify || (await import("../payments/fulfillment-alert.js")).createOperatorAlertSender(env);
  return alertPaidDeliveryReviews(env, { notify: sender });
}
