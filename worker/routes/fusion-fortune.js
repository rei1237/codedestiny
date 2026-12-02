import { createHash } from 'node:crypto';
import { registerPreparedGgulDelivery, assertPreparedGgulInput, preparedGgulRequest } from '../lib/ggul-prepared-delivery.js';
import { deferStoredGgulDelivery, ggulNativeLeaseMs } from '../lib/ggul-native-delivery.js';
import { inGgulDeliveryWorker } from '../lib/ggul-delivery-context.js';
import { TossError } from "../toss/policy.js";
import { nativeTossContext } from "../toss/native-context.js";
import { connectDb, withMongoRetry } from "../lib/db.js";
import { isPaidResultRevoked } from "../lib/paid-result-revocation.js";
import { consultationRefundResponse } from "../lib/consultation-refund-state.js";
import { resultStorageUnavailable, resultStorageFailurePayload } from "../lib/result-storage.js";
import { getOptionalUserFromRequest, requireUserFromRequest } from "../lib/auth.js";
import { getRoutePath, handleRouteError, json, methodNotAllowed, notFound, readJson } from "../lib/http.js";
import {
  buildFusionFortuneStatus,
  validateFusionFortuneInput,
  buildFusionFortuneContext,
  createMongoFusionFortuneStore,
  generateFusionFortuneRequest,
  getFusionFortuneDateKey,
  isFusionFortuneApiEnabled,
  isFusionFortuneMockFlowEnabled,
  isFusionFortuneRealLlmAllowed,
  isFusionFortuneUiEnabled,
  FUSION_FORTUNE_ERROR_CODES,
  FUSION_FORTUNE_PAID_FEATURE_KEY,
  FUSION_GENERATION_DEADLINE_MS,
  hasFusionStageOneResult,
  fusionBudgetProfile,
} from "../lib/fusion-fortune.js";
import {
  getFusionFortuneConsultation,
  getFusionFortuneConsultationByRequestId,
  listFusionFortuneConsultations,
  saveFusionFortuneConsultation,
  saveFusionGenerationSnapshot,
  reserveFusionGroupAttempt,
  claimFusionDeliveryLease,
  releaseFusionDeliveryLease,
  fusionConsultationPublicStatus,
  getLatestPendingFusionConsultation,
  requestFusionRecovery,
  reopenFusionRetry,
  markFusionRetryRefundDue,
} from "../lib/fusion-fortune-consultation.js";
import { publicRetryState } from "../lib/paid-delivery-stuck.js";
import { FEATURE_KEY_PRICE_TABLE } from "../lib/paid-feature-registry.js";
import { logPerUsePaymentProof, verifyPerUsePayment } from "../lib/nakshatra-paid-access.js";

function respond(payload) {
  const { status = 200, ...body } = payload || {};
  return json(body, { status });
}

function disabledStatus() {
  return respond({
    ok: true,
    isLoggedIn: false,
    pricing: { featureKey: FUSION_FORTUNE_PAID_FEATURE_KEY },
    canGenerate: false,
    nextAction: "disabled",
    message: "초융합 운세는 준비 중입니다.",
  });
}

/**
 * 초융합 회당 결제 증빙 확인.
 *
 * 🔴 proven === null 은 DB 장애로 "확인 못 함"이다. 402 로 내리면 3만원을 낸 사용자가
 * 결과를 못 받으므로 degraded 로 올려 503(재시도 가능)으로 만든다.
 */
function buildFusionFortunePaidAccessResolver(env, requireExisting = false, native = null, body = null) {
  if (native) return ({ requestId }) => native.access(body, requestId);
  const coinPrice = Number(FEATURE_KEY_PRICE_TABLE[FUSION_FORTUNE_PAID_FEATURE_KEY]?.cost || 0);
  return async ({ userId, requestId }) => {
    if (!userId) return { ok: false };
    if (await isPaidResultRevoked(userId, FUSION_FORTUNE_PAID_FEATURE_KEY, [requestId])) return { ok: false, revoked: true };
    const proof = await verifyPerUsePayment(env, {
      userId,
      featureKey: FUSION_FORTUNE_PAID_FEATURE_KEY,
      coinPrice,
      requestId,
      requireExisting,
    });
    logPerUsePaymentProof(FUSION_FORTUNE_PAID_FEATURE_KEY, proof);
    if (proof?.proven === true) return { ok: true };
    if (proof?.proven === null) return { ok: false, degraded: true };
    return { ok: false };
  };
}

const SSE_HEADERS = Object.freeze({
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-store, no-transform",
  "X-Accel-Buffering": "no",
});

export function formatFusionFortuneSseEvent(event, payload) {
  return `event: ${String(event || "message")}\ndata: ${JSON.stringify(payload || {})}\n\n`;
}

function writeFusionFortuneSse(writer, event, payload) {
  return writer.write(new TextEncoder().encode(formatFusionFortuneSseEvent(event, payload)));
}

/**
 * 무음 구간을 없애는 심박. 네 묶음을 병렬로 쓰는 동안 이벤트가 55~110초 동안 하나도 안 나가는데,
 * 그 침묵을 중간 프록시가 끊으면 클라이언트는 result 없이 스트림이 닫힌 것만 보고 "결과를 받지
 * 못했어요"로 떨어진다. 진행 상황을 새로 만들어 내지 않고 "아직 살아 있다"만 보낸다.
 */
const FUSION_SSE_HEARTBEAT_MS = 15000;

/**
 * 데드라인을 넘긴 스트림을 서버가 **직접** 닫기까지의 유예.
 *
 * 🔴 abort 신호는 SSE 를 한 줄도 쓰지 않는다. 신호가 실제로 종료로 바뀌는 자리는 생성기 안의
 *    await 경계뿐이라, 그 경계 밖(그룹 병렬 대기·Mongo 저장)에서 걸리면 run 이 영원히 pending
 *    이고 finally 가 안 돌아 ping 만 15초마다 계속 나간다 — 화면이 영원히 도는 정체가 이것이다.
 *    유예 뒤에는 종료를 신호에 맡기지 않고 여기서 확정한다.
 */
const FUSION_STREAM_HARD_STOP_GRACE_MS = 5000;

function canGenerateFusionFortune(env) {
  return isFusionFortuneMockFlowEnabled(env) || isFusionFortuneRealLlmAllowed(env);
}

/**
 * 완성된 결과를 보관본으로 남긴다.
 *
 * 저장·재조회가 확인된 결과만 완료로 전달한다. 저장 장애는 같은 결제 키로 재시도한다.
 */
async function persistFusionDelivery({ env, userId, input, delivery, native = null }) {
  try {
    if (native) await native.assertDelivery(delivery?.requestId, input);
    const payload = {
      requestId: delivery?.requestId,
      userId,
      input: input || {},
      result: delivery?.result,
      generationSource: delivery?.generationSource,
      qualityTier: delivery?.qualityTier,
      qualityNotice: delivery?.qualityNotice,
      stage: delivery?.stage,
      nextStage: delivery?.nextStage,
      lease: delivery?.lease,
    };
    if (delivery?.status === "completed") {
      const pending = await withMongoRetry(env, () => saveFusionFortuneConsultation({ ...payload, deliveryState: "delivery_pending" }), { retries: 0 });
      if (!pending) throw resultStorageUnavailable(delivery?.requestId);
      await assertFusionDeliveryAccess(userId, delivery?.requestId, native);
    }
    const id = await withMongoRetry(env, () => saveFusionFortuneConsultation(payload), { retries: 0 });
    if (!id) throw resultStorageUnavailable(delivery?.requestId);
    return id;
  } catch (error) {
    if (native && error instanceof TossError) throw error;
    if (error?.code === "RESULT_ACCESS_REVOKED") throw error;
    console.warn("[fusion-fortune-persist-failed]", {
      requestId: String(delivery?.requestId || "").slice(0, 120),
      message: String(error?.message || "").slice(0, 200),
    });
    throw resultStorageUnavailable(delivery?.requestId);
  }
}

async function assertFusionDeliveryAccess(userId, requestId, native = null) {
  if (native) { await native.assertDelivery(requestId); return; }
  try {
    if (await isPaidResultRevoked(userId, FUSION_FORTUNE_PAID_FEATURE_KEY, [requestId])) {
      throw Object.assign(new Error("취소·환불된 결제의 결과는 제공할 수 없어요."), { code: "RESULT_ACCESS_REVOKED", status: 403, resultId: requestId });
    }
  } catch (error) {
    if (error?.code === "RESULT_ACCESS_REVOKED") throw error;
    throw resultStorageUnavailable(requestId);
  }
}

async function replayCompletedFusion(consultation, native = null) {
  if (!consultation?.result || (consultation.status && consultation.status !== "completed")) return null;
  await assertFusionDeliveryAccess(consultation.userId, consultation.idempotencyKey, native);
  return json({ ok: true, status: "completed", stage: 2, nextStage: null,
    requestId: consultation.idempotencyKey, consultationId: consultation.id, result: consultation.result,
    qualityTier: consultation.qualityTier || "full", qualityNotice: consultation.qualityNotice || "",
    fusionStatus: await buildFusionFortuneStatus({ userId: consultation.userId }),
  });
}

/**
 * 2단계 생성의 앞 결과. 같은 requestId 로 저장된 1단계 보관본(partial)을 읽는다.
 * 조회 장애는 저장 장애로 반환해 이미 생성한 계산과 본문을 다시 만들지 않는다.
 */
async function loadFusionPriorConsultation({ userId, requestId }) {
  try {
    return await getFusionFortuneConsultationByRequestId({ userId, requestId });
  } catch (error) {
    console.warn("[fusion-fortune-prior-load-failed]", { requestId: String(requestId || "").slice(0, 120), message: String(error?.message || "").slice(0, 200) });
    throw resultStorageUnavailable(requestId);
  }
}

/** A browser or scheduled recovery executes exactly one original paid stage. */
export async function runFusionFortuneDeliveryStage(env, { userId, requestId, body, stage, prior, ctx = null, requireExisting = false, native = null, budget = "interactive" }) {
  if (!native && requireExisting) native = await (await import("../toss/native-fusion.js")).nativeFusionRecoveryContext(env, userId, requestId);
  if (env.GGUL_DELIVERY_QUEUE && !native && !prior?.generationSnapshot?.input) await assertPreparedGgulInput(env, { service: 'fusion-fortune', userId, featureKey: FUSION_FORTUNE_PAID_FEATURE_KEY, requestId, inputHash: preparedFusionHash(body) });
  if (native && (await native.access(body, requestId)).ok) await native.assertDelivery(requestId, body);
  let consultationId = "";
  if (inGgulDeliveryWorker()) budget = "queue";
  const result = await generateFusionFortuneRequest({
    input: body, userId, requestId, dateKey: getFusionFortuneDateKey(),
    store: createMongoFusionFortuneStore(env), resolvePaidAccess: buildFusionFortunePaidAccessResolver(env, requireExisting, native, body), env, ctx, stage,
    priorResult: prior?.result || null, priorGenerationSource: prior?.generationSource || "", priorSnapshot: prior?.generationSnapshot || null, budget,
    onDeferred: () => native ? false : deferFusionDelivery(env, userId, requestId),
    onSnapshot: snapshot => withMongoRetry(env, () => saveFusionGenerationSnapshot({ ...snapshot, userId }), { retries: 0 }),
    onReserved: () => withMongoRetry(env, () => claimFusionDeliveryLease({ userId, requestId, ttlMs: ggulNativeLeaseMs(env, fusionBudgetProfile(budget).leaseMs) }), { retries: 0 }),
    onRecoveryRequested: body?.resumeGeneration === true ? lease => requestFusionRecovery({ userId, requestId, lease }) : undefined,
    onReleased: lease => withMongoRetry(env, () => releaseFusionDeliveryLease({ userId, requestId, lease }), { retries: 0 }),
    onAttempt: (groupId, lease, attemptOptions) => withMongoRetry(env, () => reserveFusionGroupAttempt({ userId, requestId, groupId, lease, ...attemptOptions }), { retries: 0 }),
    onCheckpoint: delivery => persistFusionDelivery({ env, userId, input: prior?.generationSnapshot?.input || body, delivery, native }),
    onDelivery: async delivery => {
      consultationId = await persistFusionDelivery({ env, userId, input: prior?.generationSnapshot?.input || body, delivery, native });
    },
  });
  return { ...result, consultationId };
}

/** 자동 환불로 넘어간 주문은 본문·재개 입력 대신 환불 상태만 돌려준다. 예약 전이면 진행 중으로 본다.
 * R10: 다시 시도 보류(생성 + 7일 창 안·환불 전)는 추가 결제 없는 다시 시도와 환불 요청 선택지를 돌려준다. */
function fusionRefundResponse(consultation) {
  if (consultation?.status !== "generation_failed") return null;
  const hold = publicRetryState(consultation);
  if (hold) {
    return respond({
      ok: false, status: 409, reason: "RETRY_AVAILABLE", refunded: false, retryable: false, requestId: consultation.idempotencyKey,
      message: "결과를 끝까지 만들지 못했어요. 추가 결제 없이 다시 시도하거나 환불을 요청할 수 있어요.",
      retry: { available: true, refundAt: hold.refundAt, sessionId: consultation.id },
    });
  }
  const refund = consultationRefundResponse(consultation) || consultationRefundResponse({ llmMeta: { deliveryRefund: { status: "pending" } } });
  return respond({ status: refund.status, ...refund.body });
}

async function respondFusionConsultation(consultation, native = null) {
  if (!consultation) {
    return respond({ ok: false, status: 404, error: "FUSION_FORTUNE_RESULT_NOT_FOUND", message: "저장된 결과를 찾지 못했어요." });
  }
  const refunded = fusionRefundResponse(consultation);
  if (refunded) return refunded;
  await assertFusionDeliveryAccess(consultation.userId, consultation.idempotencyKey, native);
  return respond({
    ok: true,
    status: ["partial", "delivery_pending", "generating"].includes(consultation.status) ? 202 : 200,
    consultation: {
      id: consultation.id,
      requestId: consultation.idempotencyKey,
      resumeBody: consultation.status !== "completed" ? consultation.generationSnapshot?.input : undefined,
      nextStage: consultation.nextStage || consultation.result?.expertMeta?.pendingStage || (hasFusionStageOneResult(consultation.result) ? 2 : 1),
      title: consultation.title || "",
      result: consultation.result,
      inputSummary: consultation.inputSummary || {},
      generationSource: consultation.generationSource || "",
      // 옛 보관본에는 이 필드가 없다 — 없으면 완전 등급으로 읽는다.
      qualityTier: consultation.qualityTier || "full",
      qualityNotice: consultation.qualityNotice || "",
      // 2단계 생성 이전 보관본에는 둘 다 없다 — 완료본으로 읽는다.
      status: fusionConsultationPublicStatus(consultation),
      stage: Number(consultation.stage) || 2,
      createdAt: consultation.createdAt,
    },
  });
}

/**
 * 보관본 조회. 인자가 없으면 최근 목록, `?id=` 면 단건, `?requestId=` 면 결제 키로 회수.
 *
 * 🔴 결제 게이트를 두지 않는다 — 본인이 이미 결제해 받은 결과를 다시 여는 것이다.
 *    생성 플래그(canGenerateFusionFortune)와도 무관하다: 생성이 꺼져도 재열람은 열려 있어야 한다.
 */
async function handleFusionFortuneResultRoute(request, env) {
  const native = nativeTossContext(request);
  let auth;
  try {
    auth = (nativeTossContext(request)?.auth || await requireUserFromRequest(request, env, { allowDbFallback: true }));
  } catch (error) {
    // DB 장애로 신원을 확인하지 못한 것을 401 로 내리면 로그인한 사용자가 자기 결과를
    // 못 보고 재로그인을 반복한다. 재시도 가능한 503 으로 표면화한다.
    if (Number(error?.status) === 401) throw error;
    return respond({ ok: false, status: 503, retryable: true, error: "FUSION_FORTUNE_RESULT_DEGRADED", message: "결과를 불러오지 못했어요. 잠시 후 다시 시도해 주세요." });
  }
  await connectDb(env);
  const userId = String(auth.userId);
  const params = new URL(request.url).searchParams;
  const id = params.get("id") || "";
  // 🔴 결제 증빙 키로 되찾는 경로. 스트림이 result 를 못 보내고 끊긴 사용자가 3만원짜리
  //    결과를 회수하는 유일한 자리다 — 저장이 배달보다 먼저 끝나므로 여기 있으면 있다.
  const requestId = params.get("requestId") || "";
  if (!id && !requestId && params.get("pending") === "1") return respondFusionConsultation(await getLatestPendingFusionConsultation({ userId }), native);
  if (!id && requestId) {
    return respondFusionConsultation(await getFusionFortuneConsultationByRequestId({ userId, requestId }), native);
  }

  if (!id) {
    const consultations = await listFusionFortuneConsultations({ userId });
    if (native) for (const item of consultations) await native.assertDelivery(item.idempotencyKey);
    return respond({
      ok: true,
      consultations: consultations.map((item) => ({
        id: item.id,
        title: item.title || "초융합 운세",
        topic: item.inputSummary?.topic || "",
        nickname: item.inputSummary?.nickname || "",
        qualityTier: item.qualityTier || "full",
        createdAt: item.createdAt,
      })),
    });
  }

  const consultation = await getFusionFortuneConsultation({ userId, id });
  return respondFusionConsultation(consultation, native);
}

async function handleFusionFortuneStreamRoute(request, env, ctx) {
  const native = nativeTossContext(request);
  if (!canGenerateFusionFortune(env)) {
    return respond({
      ok: false,
      status: 503,
      error: FUSION_FORTUNE_ERROR_CODES.FEATURE_DISABLED,
      message: "초융합 운세 생성을 지금 시작할 수 없어요. 잠시 후 다시 시도해 주세요.",
    });
  }

  const auth = (nativeTossContext(request)?.auth || await requireUserFromRequest(request, env, { allowDbFallback: true }));
  const body = await readJson(request);
  await connectDb(env);
  const streamRequestId = String(body?.requestId || request.headers.get("idempotency-key") || request.headers.get("x-idempotency-key") || "").slice(0, 120);
  const priorConsultation = await loadFusionPriorConsultation({ userId: String(auth.userId), requestId: streamRequestId });
  if (env.GGUL_DELIVERY_QUEUE && !native && !priorConsultation?.generationSnapshot?.input) await assertPreparedGgulInput(env, { service: 'fusion-fortune', userId: auth.userId, featureKey: FUSION_FORTUNE_PAID_FEATURE_KEY, requestId: streamRequestId, inputHash: preparedFusionHash(body) });
  const completed = await replayCompletedFusion(priorConsultation, native);
  if (completed) return completed;
  const refunded = fusionRefundResponse(priorConsultation);
  if (refunded) return refunded;
  const transformer = new TransformStream();
  const writer = transformer.writable.getWriter();
  let consultationId = "";
  let heartbeat = null;
  const stopHeartbeat = () => {
    if (heartbeat === null) return;
    clearInterval(heartbeat);
    heartbeat = null;
  };
  // 🔴 이 타이머는 이미 날아간 LLM fetch 를 실제로 끊지 못한다 — abortController.signal 은
  //    providerCall(callGeminiJsonWithRetry → callGeminiText)에 전달되지 않아, 진행 중인
  //    Promise.allSettled 는 각 호출 자신의 timeoutMs 로만 끝난다. 이 가드가 실제로 하는 일은
  //    (1) 미달 그룹 보완 물결(retryTargets)을 새로 시작하지 않게 막고 (2) generator 호출 전/후
  //    같은 await 경계에서 throwIfFusionFortuneAborted 로 CANCELLED 를 던져 release + 에러
  //    SSE(retryRequestId 포함)를 내보내는 것뿐이다. 그래서 이 값은 생성기가 내부에서 쓰는
  //    FUSION_GENERATION_DEADLINE_MS 와 **반드시 같아야** 한다 — 여기가 더 짧으면(과거 90000 vs
  //    120000) 생성기가 "아직 예산이 남았다"고 판단해 진행 중인데 바깥은 이미 포기 판정을 내려
  //    두 시계가 서로 다른 답을 낸다. 플랫폼이 실제로 요청을 강제 종료하는 경우(이 신호로는
  //    막을 수 없다)의 안전망은 store 의 FUSION_RESERVATION_FRESHNESS_MS 신선도 창이다.
  const edgeDeadlineMs = FUSION_GENERATION_DEADLINE_MS;
  const abortController = new AbortController();
  const onClientAbort = () => abortController.abort();
  request.signal?.addEventListener?.("abort", onClientAbort, { once: true });
  const edgeTimer = setTimeout(() => abortController.abort(), edgeDeadlineMs);
  // 2단계 생성. stage 2 는 같은 requestId 의 1단계 보관본(status partial 또는 completed)을
  // 앞 결과로 넘긴다. 없으면 생성기가 STAGE_ONE_MISSING(409, retryable) 로 1단계부터 다시 하게 한다.
  const streamStage = Number(body?.stage) === 2 ? 2 : 1;
  // 🔴 스트림의 **종료 주체**. 이 자리가 비어 있어서 2026-09-03 에 결제한 사용자의 화면이
  //    영원히 돌았다(원칙 6 확인: 추가가 아니라 없던 주체를 만드는 것 — 종료를 담당하던
  //    코드는 run 의 finally 뿐이었고, run 이 pending 이면 그 finally 는 영원히 안 돈다).
  //    성공·실패·하드 스톱 어느 경로로 들어와도 한 번만 실행된다.
  let hardStopTimer = null;
  let settled = false;
  const settleStream = async (errorPayload) => {
    if (settled) return;
    settled = true;
    clearTimeout(edgeTimer);
    if (hardStopTimer !== null) clearTimeout(hardStopTimer);
    request.signal?.removeEventListener?.("abort", onClientAbort);
    stopHeartbeat();
    if (errorPayload) await writeFusionFortuneSse(writer, "error", errorPayload).catch(() => {});
    await writer.close().catch(() => {});
  };
  hardStopTimer = setTimeout(() => {
    console.warn("[fusion-fortune-stream-hard-stop]", { requestId: streamRequestId, deadlineMs: edgeDeadlineMs, graceMs: FUSION_STREAM_HARD_STOP_GRACE_MS });
    void settleStream({
      error: FUSION_FORTUNE_ERROR_CODES.STREAM_TIMEOUT,
      message: "시간 안에 결과를 완성하지 못했어요. 같은 요청으로 다시 시도하면 추가 결제는 없습니다.",
      requestId: streamRequestId,
      status: 504,
      retryable: true,
      // 🔴 결제 증빙 키를 반드시 실어 보낸다. 이 값이 없으면 3만원을 낸 요청을 화면에서
      //    되찾을 방법이 없다(클라이언트가 이 키로 보관본을 조회한다).
      retryRequestId: streamRequestId,
    });
  }, edgeDeadlineMs + FUSION_STREAM_HARD_STOP_GRACE_MS);
  const run = (async () => {
    try {
      await writeFusionFortuneSse(writer, "status", { status: "started" });
      heartbeat = setInterval(() => {
        writeFusionFortuneSse(writer, "ping", {}).catch(stopHeartbeat);
      }, FUSION_SSE_HEARTBEAT_MS);
      const result = await generateFusionFortuneRequest({
        input: body,
        userId: String(auth.userId),
        requestId: body?.requestId || request.headers.get("idempotency-key") || request.headers.get("x-idempotency-key"),
        dateKey: getFusionFortuneDateKey(),
        store: createMongoFusionFortuneStore(env),
        resolvePaidAccess: buildFusionFortunePaidAccessResolver(env, false, native, body),
        env,
        ctx,
        abortSignal: abortController.signal,
        stage: streamStage,
        priorResult: priorConsultation?.result || null,
        priorGenerationSource: priorConsultation?.generationSource || "",
        priorSnapshot: priorConsultation?.generationSnapshot || null,
        onDeferred: () => native ? false : deferFusionDelivery(env, String(auth.userId), streamRequestId),
        onSnapshot: snapshot => saveFusionGenerationSnapshot({ ...snapshot, userId: String(auth.userId) }),
        onReserved: () => claimFusionDeliveryLease({ userId: String(auth.userId), requestId: streamRequestId, ttlMs: ggulNativeLeaseMs(env, 150000) }),
        onRecoveryRequested: body?.resumeGeneration === true ? lease => requestFusionRecovery({ userId: String(auth.userId), requestId: streamRequestId, lease }) : undefined,
        onReleased: lease => releaseFusionDeliveryLease({ userId: String(auth.userId), requestId: streamRequestId, lease }),
        onAttempt: (groupId, lease, attemptOptions) => reserveFusionGroupAttempt({ userId: String(auth.userId), requestId: streamRequestId, groupId, lease, ...attemptOptions }),
        onStage: (stage) => writeFusionFortuneSse(writer, "stage", stage),

        // 저장을 배달보다 **먼저** 한다. 마지막 write 직전 연결이 끊겨도 결과는 남아
        // 재열람이 복구 경로가 된다(예전에는 그 순간 3만원짜리 결과가 그대로 사라졌다).
        onCheckpoint: async (delivery) => {
          const id = await persistFusionDelivery({ env, userId: String(auth.userId), input: priorConsultation?.generationSnapshot?.input || body, delivery, native });
          if (!id) throw new Error("FUSION_CHECKPOINT_SAVE_FAILED");
          await writeFusionFortuneSse(writer, "checkpoint", { result: delivery.result });
        },
        onDelivery: async (delivery) => {
          consultationId = await persistFusionDelivery({ env, userId: String(auth.userId), input: priorConsultation?.generationSnapshot?.input || body, delivery, native });
          const publicDelivery = { ...delivery };
          delete publicDelivery.lease;
          await writeFusionFortuneSse(writer, "result", { ...publicDelivery, consultationId });
        },
      });
      if (!result.ok) {
        await writeFusionFortuneSse(writer, "error", {
          error: result.error || FUSION_FORTUNE_ERROR_CODES.GENERATION_FAILED,
          reason: result.reason,
          resultId: result.resultId,
          message: result.message || "결과를 준비하지 못했어요. 같은 요청으로 다시 시도하면 추가 결제는 없습니다.",
          requestId: result.requestId || "",
          // 402(결제 필요)/503(판단 보류)를 클라이언트가 구분할 수 있어야 결제 게이트를 열지,
          // 재시도를 안내할지 고를 수 있다. SSE 는 HTTP 상태를 다시 줄 수 없어 본문에 싣는다.
          status: Number(result.status || 0) || undefined,
          pricing: result.pricing || undefined,
          retryable: result.retryable === true ? true : undefined,
          retryRequestId: result.retryRequestId || undefined,
          stage: Number(result.stage) || streamStage,
          // 어느 관문에서 죽었는지. 계약 위반 코드만 나가고 본문·개인정보는 실리지 않는다.
          issues: Array.isArray(result.issues) && result.issues.length ? result.issues.slice(0, 8) : undefined,
        });
        return;
      }
      await writeFusionFortuneSse(writer, "complete", {
        requestId: result.requestId,
        fusionStatus: result.fusionStatus,
        // 1단계면 partial — 클라이언트가 같은 requestId 로 stage 2 를 이어서 요청한다.
        stage: Number(result.stage) || streamStage,
        status: result.stageStatus || "completed",
        nextStage: result.nextStage,
        // 클라이언트가 저장된 결과의 ?cid= 딥링크를 남기는 데 쓴다.
        consultationId,
        qualityTier: result.qualityTier || undefined,
        qualityNotice: result.qualityNotice || undefined,
        automaticRetryAllowed: result.automaticRetryAllowed,
        pendingGroups: result.pendingGroups,
      });
    } catch (error) {
      await writeFusionFortuneSse(writer, "error", {
        ...(error?.code === "RESULT_STORAGE_UNAVAILABLE" ? { ...resultStorageFailurePayload(error), status: 503 } : {}),
        error: error?.code === "RESULT_STORAGE_UNAVAILABLE" ? error.code : FUSION_FORTUNE_ERROR_CODES.GENERATION_FAILED,
        message: "결과를 준비하지 못했어요. 같은 요청으로 다시 시도하면 추가 결제는 없습니다.",
        ...(native && error instanceof TossError ? {
          error: error.code,
          status: error.status,
          retryable: error.status >= 500 || error.status === 429,
          requestId: streamRequestId,
          retryRequestId: streamRequestId,
          stage: streamStage,
          message: "상담 권한을 확인하지 못했어요. 로그인 상태와 결제 내역을 확인한 뒤 다시 시도해 주세요.",
        } : {}),
      }).catch(() => {});
    } finally {
      // 하드 스톱이 먼저 닫았으면 settleStream 이 아무것도 하지 않는다(이중 종료 방지).
      await settleStream(null);
    }
  })();
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(run);
  else void run;
  return new Response(transformer.readable, { headers: SSE_HEADERS });
}

/** R10: 보류 주문 다시 시도(같은 회차, 추가 결제·차감 없음)와 고객 환불 요청. sessionId 는 상담 id 다. */
async function handleFusionRetryRoute(request, env, refund) {
  const auth = (nativeTossContext(request)?.auth || await requireUserFromRequest(request, env, { allowDbFallback: true }));
  const body = await readJson(request);
  await connectDb(env);
  const userId = String(auth.userId), id = String(body?.sessionId || "").slice(0, 120);
  const doc = await withMongoRetry(env, () => getFusionFortuneConsultation({ userId, id }));
  if (!doc) return respond({ ok: false, status: 404, error: "FUSION_FORTUNE_RESULT_NOT_FOUND", message: "저장된 결과를 찾지 못했어요." });
  if (refund) {
    const marked = await withMongoRetry(env, () => markFusionRetryRefundDue({ userId, id }), { retries: 0 });
    if (!marked) return respond({ ok: false, status: 409, reason: "NOT_RETRYABLE", message: "환불을 요청할 수 있는 상태가 아니에요. 결제 내역을 확인해 주세요." });
    const { settleFailedConsultationRefund } = await import("../lib/consultation-delivery-refund.js");
    const settled = await settleFailedConsultationRefund(env, { service: "fusion-fortune", id, userId });
    const refundStatus = settled?.refundStatus || "pending";
    return json({ ok: true, refunded: refundStatus === "refunded", refundStatus });
  }
  if (await isPaidResultRevoked(userId, FUSION_FORTUNE_PAID_FEATURE_KEY, [doc.idempotencyKey])) {
    return respond({ ok: false, status: 409, reason: "PAYMENT_REVOKED", message: "취소·환불된 결제는 다시 시도할 수 없어요." });
  }
  const reopened = await withMongoRetry(env, () => reopenFusionRetry({ userId, id }), { retries: 0 });
  if (!reopened) return respond({ ok: false, status: 409, reason: "RETRY_UNAVAILABLE", message: "다시 시도할 수 있는 기간이 지났거나 환불이 진행 중이에요." });
  return json({ ok: true, status: "partial", requestId: reopened.idempotencyKey, nextStage: reopened.nextStage || (hasFusionStageOneResult(reopened.result) ? 2 : 1) });
}

export async function handleFusionFortuneRoutes(request, env, ctx = null) {
  const native = nativeTossContext(request);
  const method = request.method.toUpperCase();
  const path = getRoutePath(request, "/api/fusion-fortune");
  try {
    if (!isFusionFortuneApiEnabled(env)) {
      if (method === "GET" && path === "/status") return disabledStatus();
      return respond({ ok: false, status: 403, error: FUSION_FORTUNE_ERROR_CODES.FEATURE_DISABLED, message: "초융합 운세는 준비 중입니다." });
    }

    if (method === "GET" && path === "/status") {
      if (!isFusionFortuneUiEnabled(env)) return disabledStatus();
      const auth = (native?.auth || await getOptionalUserFromRequest(request, env, { allowDbFallback: true, surfaceDbInfraError: true }));
      await connectDb(env);
      const status = await buildFusionFortuneStatus({ userId: auth?.userId || "", enabled: true });
      return respond({ ok: true, ...status });
    }

    if (path === '/follow-up' && ['GET','POST'].includes(method)) {
      const auth = await requireUserFromRequest(request, env, { allowDbFallback: true });
      const id = new URL(request.url).searchParams.get('id');
      const { fusionFollowupRoute } = await import('../lib/fusion-followup.js');
      return await fusionFollowupRoute(env, String(auth.userId), id, method === 'GET' ? null : (await readJson(request) || {}));
    }
    if (method === "POST" && path === "/prepare") return await handleFusionPrepare(request, env);
    if (method === "POST" && path === "/generate") {
      if (!isFusionFortuneMockFlowEnabled(env) && !isFusionFortuneRealLlmAllowed(env)) {
        return respond({ ok: false, status: 503, error: FUSION_FORTUNE_ERROR_CODES.FEATURE_DISABLED, message: "초융합 운세 생성은 아직 준비 중입니다." });
      }
      const auth = (nativeTossContext(request)?.auth || await requireUserFromRequest(request, env, { allowDbFallback: true }));
      const body = await readJson(request);
      await connectDb(env);
      const requestId = String(body?.requestId || request.headers.get("idempotency-key") || request.headers.get("x-idempotency-key") || "").slice(0, 120);
      // 한 요청에는 한 단계만 실행한다. 다음 단계도 같은 결제 요청 ID를 사용한다.
      const stage = Number(body?.stage) === 2 ? 2 : 1;
      const prior = await loadFusionPriorConsultation({ userId: String(auth.userId), requestId });
      const completed = await replayCompletedFusion(prior, native);
      if (completed) return completed;
      const refunded = fusionRefundResponse(prior);
      if (refunded) return refunded;
      const result = await runFusionFortuneDeliveryStage(env, { userId: String(auth.userId), requestId, body, stage, prior, ctx, native });
      if (!result.ok) return respond(result);
      return json({ ...result, status: result.stageStatus || "completed" }, { status: result.stageStatus === "partial" ? 202 : 200 });
    }

    if (method === "POST" && path === "/generate/stream") {
      return await handleFusionFortuneStreamRoute(request, env, ctx);
    }

    // 재열람은 생성 플래그와 무관하게 열려 있어야 한다 — 이미 결제해 받은 결과다.
    if (method === "GET" && path === "/result") {
      return await handleFusionFortuneResultRoute(request, env);
    }

    if (method === "POST" && path === "/retry") return await handleFusionRetryRoute(request, env, false);
    if (method === "POST" && path === "/refund-request") return await handleFusionRetryRoute(request, env, true);

    if (["/status", "/prepare", "/generate", "/generate/stream", "/result", "/retry", "/refund-request"].includes(path)) return methodNotAllowed();
    return notFound();
  } catch (error) {
    if (native && error instanceof TossError) return json({ok:false,error:error.code,retryable:error.status >= 500 || error.status === 429}, {status:error.status});
    if (error?.code === "RESULT_ACCESS_REVOKED") return json({ ok: false, reason: error.code, retryable: false, resultId: error.resultId, message: error.message }, { status: 403 });
    if (error?.code === "RESULT_STORAGE_UNAVAILABLE") return json(resultStorageFailurePayload(error), { status: 503 });
    return handleRouteError(error, { request, env, trace: { route: "fusion-fortune", method, requestPath: new URL(request.url).pathname } });
  }
}

export const __fusionFortuneRouteTestUtils = { disabledStatus, formatFusionFortuneSseEvent };

async function deferFusionDelivery(env, userId, requestId) {
  if (!env.GGUL_DELIVERY_QUEUE || inGgulDeliveryWorker()) return false;
  const saved = await getFusionFortuneConsultationByRequestId({ userId, requestId });
  if (!saved?.generationSnapshot?.input) throw resultStorageUnavailable(requestId);
  return deferStoredGgulDelivery(env, 'fusion-fortune', userId, saved.id, saved.accessType);
}
export async function resumeConsultationOnServer(env, row) {
  const stage = row.nextStage === 1 || !hasFusionStageOneResult(row.result) ? 1 : 2;
  const result = await runFusionFortuneDeliveryStage(env, { userId: String(row.userId), requestId: row.idempotencyKey,
    body: row.generationSnapshot.input, stage, prior: row, requireExisting: true });
  return respond(result);
}

function preparedFusionHash(body) {
  return createHash('sha256').update(JSON.stringify(validateFusionFortuneInput(body))).digest('hex');
}
async function handleFusionPrepare(request, env) {
  const auth = await requireUserFromRequest(request, env, { allowDbFallback: true });
  const body = await readJson(request), requestId = String(body.requestId || body.idempotencyKey || '');
  if (!/^[a-zA-Z0-9:_-]{12,120}$/.test(requestId)) return respond({ ok:false, status:400, error:'INVALID_INPUT' });
  const input = validateFusionFortuneInput(body), inputHash = preparedFusionHash(body);
  const context = await buildFusionFortuneContext(input, { env, now:new Date() });
  if (!context?.ok) return respond({ ok:false, status:422, error:'CALCULATION_FAILED' });
  await registerPreparedGgulDelivery(env, { service:'fusion-fortune', userId:auth.userId, featureKey:FUSION_FORTUNE_PAID_FEATURE_KEY, requestId, inputHash, body });
  return json({ ok:true, prepared:true, requestId });
}
export async function startPreparedConsultationOnServer(env, intent) {
  if (intent.service !== 'fusion-fortune' || !intent.userId) throw new Error('PREPARED_OWNER_REQUIRED');
  const request = preparedGgulRequest(env, intent, '/api/fusion-fortune/generate');
  const body = await request.json(), prior = await loadFusionPriorConsultation({ userId:intent.userId, requestId:intent.requestId });
  if (prior?.status === 'completed') return respondFusionConsultation(prior);
  if (prior?.generationSnapshot?.input && await deferStoredGgulDelivery(env, 'fusion-fortune', intent.userId, prior.id, prior.accessType)) return json({ok:true,status:'partial',retryable:true},{status:202});
  const stage = prior && hasFusionStageOneResult(prior.result) ? 2 : 1;
  const result = await runFusionFortuneDeliveryStage(env, { userId:intent.userId, requestId:intent.requestId, body, stage, prior, requireExisting:true });
  return respond(result);
}
