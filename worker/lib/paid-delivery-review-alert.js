// 2026-11-28 S5: 자동 환불이 닿지 않는 유료 전달 실패를 운영자에게 알린다(알림만, 쓰기는 표식뿐).
// 대상은 자동 경로가 끝났지만 사람이 처리해야 하는 두 종류다.
//  1) 서술형 실행 원장(ServiceExecutionTransaction)의 보류: paid-narrative-retry.js 의 hold()·refund_failed 가
//     metadata.paidNarrativeRetry.alertPending 을 세운다. 보류되면 reasonCode 가 정산 대상 밖으로 바뀌어
//     예전에는 아무도 다시 읽지 않았다. 토스 서사는 결제 근거가 없어 7일 시점에 전부 여기로 온다.
//  2) 공용 상담 문서(SERVICES)의 수동 검토: 토스 인앱결제(파트너 환불 API 없음 — 환불은 고객이 토스 앱에서
//     요청하고 파트너가 콘솔에서 승인)와 *_REVIEW 코드로 manual_review 가 된 문서.
// 🔴 알림에는 내부 식별자 앞 12자·기능 키·코드·날짜만 넣는다. userId·이메일·생년월일·상담 내용은 넣지 않는다.
// 표식은 전달 성공 뒤에만 읽은 값 CAS 로 내린다(yeongnyangi hold.alertPending, reconcile.js 알림과 같은 방식).
import { connectDb, withMongoRetry } from "./db.js";
import { ServiceExecutionTransaction, NewYearAiConsultation, LifeBookAiConsultation, SajuCompatPremiumConsultation,
  FusionFortuneConsultation } from "./models.js";
import { RECOVERY_WINDOW_MS } from "./paid-delivery-stuck.js";

const CONSULTATION_MODELS = Object.freeze({ "new-year-ai": NewYearAiConsultation, "life-book-ai": LifeBookAiConsultation,
  "saju-compat-premium": SajuCompatPremiumConsultation, "fusion-fortune": FusionFortuneConsultation });

const short = value => String(value ?? "").slice(0, 12);
const code = value => String(value ?? "").replace(/[^A-Za-z0-9_:-]/g, "").slice(0, 60) || "-";
const day = value => { const t = new Date(value ?? NaN); return Number.isFinite(t.getTime()) ? t.toISOString().slice(0, 10) : "-"; };

export const heldNarrativeFilter = () => ({ $or: [
  { "metadata.paidNarrativeRetry.alertPending": true },
  { status: 'awaiting_payment', 'metadata.paidIntent.reviewRequired': true, 'metadata.paidIntent.alertedAt': null },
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
export const consultationReviewFilter = (now = Date.now()) => ({ "llmMeta.operatorAlertedAt": { $exists: false },
  $or: [
    { status: "generation_failed", $or: [{ accessSource: "toss", "llmMeta.refundEligibleAt": { $exists: true } }, { "llmMeta.deliveryRefund.status": "manual_review" }] },
    overdueConsultationFilter(now),
  ] });

function narrativeLine(doc) {
  if (doc.status === 'awaiting_payment') return `- 입력 준비 ${short(doc._id)} ${code(doc.featureKey)} ${code(doc.metadata?.paidIntent?.code)} → 결제 증빙·접수 상태 확인(자동 재결제 없음)`;
  const retry = doc.metadata?.paidNarrativeRetry || {}, toss = doc.metadata?.tossPaidNarrative === true;
  const cause = retry.refundFailedAt ? "REFUND_FAILED" : code(retry.holdCode || doc.reasonCode);
  const hint = toss ? "토스 콘솔 환불 요청 승인·고객 안내" : retry.refundFailedAt ? "PG·이용권 환불 수동 확인" : "결제 근거 수동 확인";
  return `- 서사 ${short(doc._id)} ${code(doc.featureKey)} ${cause}${toss ? " [토스]" : ""} 생성 ${day(doc.createdAt)} → ${hint}`;
}
function consultationLine(service, doc) {
  if (["partial", "generating", "delivery_pending"].includes(doc.status)) {
    return `- 상담 ${service} ${short(doc.id)} DELIVERY_WINDOW_EXPIRED_UNSETTLED 생성 ${day(doc.createdAt)} → 구매 증빙·저장 결과 대조 후 선별 복구 검토(자동 재생성·환불 없음)`;
  }
  const toss = doc.accessSource === "toss", cause = toss ? "TOSS_ORDER_REVIEW_REQUIRED" : code(doc.llmMeta?.deliveryRefund?.code || "MANUAL_REVIEW");
  return `- 상담 ${service} ${short(doc.id)} ${cause} 생성 ${day(doc.createdAt)} → ${toss ? "토스 콘솔 환불 요청 승인·고객 안내" : "환불 수동 확인"}`;
}

/** 10분 크론. notify 는 createOperatorAlertSender(env) 형태({delivered}). 미전달이면 표식을 그대로 두고 다음 주기에 다시 보낸다. */
export async function alertPaidDeliveryReviews(env, { notify, now = Date.now(), limit = 10,
  executionModel = ServiceExecutionTransaction, consultationModels = CONSULTATION_MODELS } = {}) {
  if (typeof notify !== "function") return { alerted: 0, reason: "no_notify" };
  const held = await withMongoRetry(env, () => executionModel.find(heldNarrativeFilter()).sort({ createdAt: 1 }).limit(limit)
    .select("_id status featureKey reasonCode createdAt metadata.tossPaidNarrative metadata.paidNarrativeRetry metadata.paidIntent.code metadata.paidIntent.reviewRequired").lean());
  const reviews = [];
  for (const [service, model] of Object.entries(consultationModels)) {
    if (reviews.length >= limit) break;
    const docs = await withMongoRetry(env, () => model.find(consultationReviewFilter(now)).sort({ updatedAt: 1 }).limit(limit - reviews.length)
      .select("id userId status accessSource createdAt updatedAt llmMeta.deliveryRefund llmMeta.refundEligibleAt").lean());
    reviews.push(...docs.map(doc => ({ service, model, doc })));
  }
  if (!held.length && !reviews.length) return { alerted: 0 };
  const text = ["전달·정산 경로에서 운영자 확인이 필요한 상담입니다. 구매 증빙과 저장 결과를 먼저 대조해 주세요(개인정보 제외).",
    ...held.map(narrativeLine), ...reviews.map(({ service, doc }) => consultationLine(service, doc))].join("\n");
  const sent = await notify({ subject: `[결제 전달] 운영자 처리 필요 ${held.length + reviews.length}건`, text });
  if (!sent?.delivered) return { alerted: 0, reason: sent?.reason || "not_delivered" };
  const at = new Date(now);
  for (const doc of held) {
    if (doc.status === 'awaiting_payment') {
      await withMongoRetry(env, () => executionModel.updateOne({ _id: doc._id, status: 'awaiting_payment',
        'metadata.paidIntent.reviewRequired': true, 'metadata.paidIntent.code': doc.metadata?.paidIntent?.code, 'metadata.paidIntent.alertedAt': null },
      { $set: { 'metadata.paidIntent.alertedAt': at } }), { retries: 0 });
      continue;
    }
    await withMongoRetry(env, () => executionModel.updateOne({ _id: doc._id, "metadata.paidNarrativeRetry.alertPending": true },
      { $set: { "metadata.paidNarrativeRetry.alertPending": false, "metadata.paidNarrativeRetry.alertedAt": at } }), { retries: 0 });
  }
  for (const { model, doc } of reviews) {
    await withMongoRetry(env, () => model.updateOne({ ...consultationReviewFilter(now), id: doc.id, userId: doc.userId, status: doc.status,
      ...(doc.updatedAt ? { updatedAt: doc.updatedAt } : {}) },
      { $set: { "llmMeta.operatorAlertedAt": at } }), { retries: 0 });
  }
  return { alerted: held.length + reviews.length };
}

export async function runPaidDeliveryReviewAlertTask(env, { connect, notify } = {}) {
  await (connect || connectDb)(env);
  const sender = notify || (await import("../payments/fulfillment-alert.js")).createOperatorAlertSender(env);
  return alertPaidDeliveryReviews(env, { notify: sender });
}
