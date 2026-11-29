import { salvageTruncatedJsonObject } from "../../lib/llm-text.js";
import { PAID_LLM_PARTS_PER_REQUEST } from "./sync-llm-timeout.js";
import { createHash, randomUUID } from "node:crypto";
import { ServiceExecutionTransaction } from "./models.js";
import { withMongoRetry } from "./db.js";
import { json } from "./http.js";
import { getAmbientAiLocale, runWithAiLocale } from "./ai-locale-context.js";
import { callGeminiJsonWithRetry } from "./structured-consultation.js";
import { isPaidResultRevoked } from "./paid-result-revocation.js";
import { countPaidReportBodyChars, dropRepeatedReportSentences, hasRepeatedReportPassage } from "./paid-report-quality.js";
import { selectNarrativeCandidate, narrativeRepairTask, narrativePriorDigest, normalizeNarrativeBody, narrativeTextFromJson, NARRATIVE_RESPONSE_SCHEMA } from "./paid-narrative-candidate.js";
import { runWithPaidGenerationContext, getPaidGenerationRaw } from "./paid-generation-context.js";
import { paidDeliveryLeaseMs, inGgulDeliveryWorker, GGUL_GENERATION_MS } from './ggul-delivery-context.js';

const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const failure = resultId => Object.assign(new Error("Result storage unavailable"), { code: "RESULT_STORAGE_UNAVAILABLE", resultId });
const cleanBody = body => JSON.parse(JSON.stringify(body, (key, value) => /^(?:premiumAccessToken|_premiumAccessToken|token|accessToken|authorization)$/i.test(key) ? undefined : value));
// Top-level checkout evidence a gate adds to the route body after payment. The
// executionKey already binds the purchase (user, feature, requestId), so these keys
// never make a different input; a key missing from this list still does.
const EVIDENCE_KEYS = new Set(["transactionId", "purchaseId", "paymentId", "orderId", "merchantUid", "impUid", "idempotencyKey", "ledgerId",
  "accessGrant", "consume", "payment", "paymentContext", "_paymentContext", "accessDecision", "paidAccess",
  "freeBySubscription", "accessType", "accessMethod", "paymentMode"]);
const stable = value => Array.isArray(value) ? value.map(stable)
  : value && typeof value === "object" ? Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])])) : value;
export const paidNarrativeInputHash = body => hash(stable(Object.fromEntries(Object.entries(cleanBody(body)).filter(([key]) => !EVIDENCE_KEYS.has(key)))));
// Only ids and the pass cycle are kept from a verifier's result; auth and user documents are never stored.
export function paidNarrativeRefundEvidence(result) {
  const outer = result && typeof result === "object" ? result : {};
  const access = outer.access && typeof outer.access === "object" ? outer.access : outer;
  const proof = access.evidence && typeof access.evidence === "object" ? { ...access, ...access.evidence } : access;
  const id = [proof.transactionId, proof.matchedTransactionId, proof.sourceTransactionId]
    .find(value => (typeof value === "string" && value.trim()) || value?._bsontype === "ObjectId");
  const transactionId = id ? String(id).trim().slice(0, 120) : "";
  const cycleKey = String(proof.passRefund?.cycleKey || "").slice(0, 160), cost = Math.floor(Number(proof.passRefund?.cost) || 0);
  const passRefund = cycleKey && cost > 0 ? { cycleKey, cost } : null;
  return transactionId || passRefund ? { ...(transactionId ? { transactionId } : {}), ...(passRefund ? { passRefund } : {}) } : null;
}
export const paidNarrativeExecutionKey = (userId, featureKey, requestId) => `paid-narrative:${hash([String(userId), featureKey, requestId])}`;
export { cleanBody as cleanPaidNarrativeBody };
// One insert shape for the route and for an intent the cron proved paid
// (paid-narrative-intent.js), so both land in the same record under the unique key.
// No updatedAt: schema timestamps add $set.updatedAt to every update, and MongoDB
// rejects a path under both $set and $setOnInsert (code 40).
export function paidNarrativeInsert({ userId, executionKey, featureKey, reportType, original, seeded, locale, lock, now, timeoutAt, metadata = {}, refundEvidence = null }) {
  // A seed may pin its delivery plan or its shinsal facts version; a pin is not evidence, so the hash and prompt stay the same.
  const { deliveryPlanVersion, shinsalFacts, ...evidence } = seeded;
  const state = { ...evidence, body: cleanBody(original), evidenceHash: hash(evidence), locale, parts: {}, attempts: {}, ...(deliveryPlanVersion ? { deliveryPlanVersion } : {}), ...(shinsalFacts ? { shinsalFacts } : {}) };
  return {
    userId, executionKey, featureKey, reportType,
    reportId: typeof original.sessionId === "string" && original.sessionId ? original.sessionId : executionKey,
    sessionId: typeof original.sessionId === "string" ? original.sessionId : "",
    idempotencyKey: original.requestId,
    // C2: the refund settle (routes/paid-narrative-retry.js) restores by this evidence at created + 7 days.
    ...(refundEvidence?.transactionId ? { sourceTransactionId: refundEvidence.transactionId } : {}),
    status: "pending", premiumStatus: "generating", metadata: { ...metadata, ...(refundEvidence?.passRefund ? { passRefund: refundEvidence.passRefund } : {}), paidNarrative: state }, lock,
    timeoutAt, createdAt: now,
  };
}
// measure is an adapter's own body length for structured parts (a JSON string's
// syntax is not reading text). Without one, the shared narrative count applies.
// Length targets guide generation; accepted parts and persisted reread decide delivery.
const ready = state => state.tasks.length > 0 && state.tasks.every(task => state.parts[task.id]);
const limited = state => state.tasks.some(task => !state.parts[task.id] && state.attempts[task.id] >= 2);
const reviewRequired = state => limited(state);
// Delivery v2 (6c-4) runs only for an adapter that passes deliveryV2 and a record its seed pinned
// to plan 2; every other adapter and record keeps the v1 hold above. Under v2 a failing part never
// stops the others, the last attempts keep their best scrubbed text, and length is repaired at most
// V2_LENGTH_REPAIRS times per record, only below the floor. A part that never returns any text is
// not dropped: it is retried up to V2_PART_ATTEMPTS and only then held, after every other part is saved.
const V2_PART_ATTEMPTS = 4, V2_LENGTH_REPAIRS = 3, V2_FLOOR_RATIO = 0.75;
const deliveryV2Active = (state, enabled) => Boolean(enabled) && state?.deliveryPlanVersion === 2;
const v2Exhausted = state => !ready(state) && state.tasks.every(task => state.parts[task.id] || (state.attempts[task.id] || 0) >= V2_PART_ATTEMPTS);

// Every raw op is its own withMongoRetry unit because the cron resume path reaches
// this engine (verify:cron-mongo-op-coverage). Reads may retry; writes keep
// { retries: 0 } so a lost reply is settled by the confirming read, not a rewrite.
async function find(env, filter) {
  try { return await withMongoRetry(env, () => ServiceExecutionTransaction.findOne(filter).sort({ createdAt: -1 }).lean()); }
  catch { throw failure(filter.executionKey || "pending"); }
}
async function save(env, filter, fields) {
  try {
    const written = await withMongoRetry(env, () => ServiceExecutionTransaction.findOneAndUpdate({ ...filter, "lock.until": { $gt: new Date() } }, { $set: fields }, { returnDocument: "after" }).lean(), { retries: 0 });
    if (!written) throw failure(filter.executionKey);
    const confirmed = await withMongoRetry(env, () => ServiceExecutionTransaction.findOne({ userId: filter.userId, executionKey: filter.executionKey }).lean());
    for (const [key, value] of Object.entries(fields)) if (JSON.stringify(confirmed?.[key]) !== JSON.stringify(value)) throw failure(filter.executionKey);
    return confirmed;
  } catch { throw failure(filter.executionKey); }
}
async function revoked(env, doc, featureKey, body) {
  if (["refunded", "cancelled"].includes(doc?.status)) return true;
  const proof = doc.metadata?.paidNarrativeProof;
  const keys = [...new Set([featureKey, proof?.featureKey].filter(Boolean))];
  for (const key of keys) if (await withMongoRetry(env, () => isPaidResultRevoked(doc.userId, key,
    [doc.executionKey, body.requestId, body.transactionId, body.purchaseId, body.paymentId, body.sessionId, proof?.transactionId]))) return true;
  return false;
}
function respond(doc, render, busy = false, measure, deliveryV2 = false) {
  const state = doc.metadata.paidNarrative;
  const review = deliveryV2Active(state, deliveryV2) ? v2Exhausted(state) : reviewRequired(state, measure);
  if (state.failureResult) return json(state.failureResult, { status: 500 });
  if (state.exhaustionClaimed) return json({ ok: false, code: "RESULT_STORAGE_UNAVAILABLE", reason: "DELIVERY_REVIEW_REQUIRED", resultId: doc.executionKey, retryable: false, paymentRetainedForRetry: true }, { status: 503 });
  if (doc.premiumStatus === "completed") return json({ ...doc.metadata.result, ok: true, status: "completed", resultId: doc.executionKey, saved: true });
  return json({ ...render(state), ok: true, status: ready(state, measure) ? "delivery_pending" : Object.keys(state.parts).length ? "partial" : "generating",
    saved: false, retryable: !review, reviewRequired: review,
    ...(review ? { code: "DELIVERY_REVIEW_REQUIRED", nextAction: "support" } : {}),
    resultId: doc.executionKey, resumeBody: { resumeResultId: doc.executionKey },
    completedParts: Object.keys(state.parts), totalParts: state.tasks.length, busy, retryAfterMs: busy ? 5000 : 1000,
  }, { status: 202 });
}

// Uses the existing execution collection; no provider call survives beyond its own
// bounded request, and every accepted part is confirmed before the next wave.
export async function runPaidNarrativeDelivery(request, env, auth, body, { featureKey, reportType, seed, verify, render, produce, onExhausted, measureBody, completeBody, recoverSavedPart, repairShortParts = false, deliveryV2 = false, savedOnly = false, timeoutMs = 45000, generationOrigin = "", verifyRecovery }) {
  const userId = auth.userId;
  const params = new URL(request.url).searchParams;
  const resumeId = request.method === "GET" ? params.get("resultId") : body.resumeResultId;
  if (resumeId != null && (typeof resumeId !== "string" || !/^[a-zA-Z0-9:_-]{8,120}$/.test(resumeId))) return json({ ok: false, reason: "INVALID_RESULT_ID" }, { status: 422 });
  if (request.method !== "GET" && !resumeId && (typeof body.requestId !== "string" || body.requestId.length < 8 || body.requestId.length > 180)) return json({ ok: false, reason: "REQUEST_ID_REQUIRED" }, { status: 422 });
  const executionKey = resumeId || (request.method === "GET" ? "" : paidNarrativeExecutionKey(userId, featureKey, body.requestId));
  const nativeOrigin = generationOrigin === 'toss';
  const sourcePath = 'metadata.paidNarrative.input.accessSource';
  // Older expert follow-ups seeded the trusted consultation itself. Other
  // adapters may seed arbitrary user input, so that input is not proof of origin.
  const nativeSources = [{ 'metadata.tossPaidNarrative': true }, { reportType: 'expertFollowUp', [sourcePath]: 'toss' }];
  const nativeRecord = row => row?.metadata?.tossPaidNarrative === true || (row?.reportType === 'expertFollowUp' && row?.metadata?.paidNarrative?.input?.accessSource === 'toss');
  // A paid-intent record shares the collection but never carries paidNarrative.
  const lookup = { userId, featureKey, "metadata.paidNarrative": { $exists: true }, ...(executionKey ? { executionKey } : { status: "pending" }) };
  let doc = await find(env, nativeOrigin && !executionKey ? { ...lookup, $or: nativeSources } : lookup);
  if (!executionKey && !nativeOrigin && generationOrigin !== 'server' && nativeRecord(doc)) doc = await find(env, { ...lookup, $nor: nativeSources });
  if (!doc && (request.method === "GET" || resumeId)) return json({ ok: false, reason: "RESULT_NOT_FOUND" }, { status: 404 });
  const sourceDenied = row => Boolean(row && (nativeOrigin ? !nativeRecord(row) : generationOrigin !== 'server' && nativeRecord(row)));
  if (sourceDenied(doc)) return json({ ok: false, reason: "RESULT_NOT_FOUND" }, { status: 404 });
  if (nativeOrigin && typeof verify !== 'function') throw Object.assign(new Error('TOSS_AUTHORITY_REQUIRED'), { code: 'TOSS_AUTHORITY_REQUIRED' });
  const verifyNativeRecovery = async () => {
    if (generationOrigin !== 'server' || !nativeRecord(doc)) return;
    if (!verifyRecovery) throw Object.assign(new Error('TOSS_RECOVERY_UNAVAILABLE'), { code: 'TOSS_RECOVERY_UNAVAILABLE' });
    await verifyRecovery(doc);
  };
  await verifyNativeRecovery();
  if (!doc && request.method !== 'GET' && !resumeId && !nativeOrigin) {
    const { checkPaidNarrativeIntentInput } = await import('./paid-narrative-intent.js');
    if (!await checkPaidNarrativeIntentInput(env, { userId, featureKey, body })) return json({ ok: false, reason: 'INPUT_MISMATCH' }, { status: 409 });
  }
  const original = doc?.metadata?.paidNarrative?.body || body;
  // C3b: once a refund is requested, approved or settled, a POST must not re-verify (re-settle a pass) or
  // generate missing parts for free. GET, a completed result and a held (exhausted) partial still deliver.
  if (request.method !== "GET" && doc && doc.premiumStatus !== "completed" && !doc.metadata?.paidNarrative?.exhaustionClaimed) {
    if (doc.status === "refunded" || doc.status === "cancelled") return json({ ok: false, retryable: false, reason: "PAYMENT_REVOKED" }, { status: 403 });
    if ((doc.refundStatus && doc.refundStatus !== "none") || doc.metadata?.paidNarrativeRetry?.refundApprovedAt) return json({ ok: false, retryable: false, reason: "REFUND_IN_PROGRESS" }, { status: 409 });
  }
  // A record the intent task created stores its server proof of this exact
  // purchase, and its body predates the checkout evidence the route verifier
  // reads. revoked() below still blocks a refunded or cancelled payment.
  if (nativeOrigin) await verify(original, doc);
  // A route verifier may return its access proof; a new record keeps the restorable part (C2 retry-first refund).
  let refundEvidence = null;
  // C2-UI: a run the owner reopened through /api/paid-narrative/retry (paid-narrative-retry.js) was verified when it was
  // created, so a free retry days later does not re-check a lapsed proof (recent-payment window, 30-minute token) or settle
  // a pass again. The lookup above already binds userId, featureKey and executionKey; revoked() below still applies.
  const reopenedRetry = Boolean(resumeId && doc?.metadata?.paidNarrativeRetry?.reopenedAt);
  if (!nativeOrigin && !doc?.metadata?.paidNarrativeProof && !reopenedRetry) refundEvidence = paidNarrativeRefundEvidence(await verify(original));
  if (await revoked(env, doc || { userId, executionKey }, featureKey, original)) return json({ ok: false, retryable: false, reason: "PAYMENT_REVOKED" }, { status: 403 });
  if (doc && !resumeId && request.method !== "GET" && paidNarrativeInputHash(body) !== paidNarrativeInputHash(original)) return json({ ok: false, reason: "INPUT_MISMATCH" }, { status: 409 });
  const deliver = async (busy = false) => {
    if (nativeOrigin) await verify(original, doc);
    await verifyNativeRecovery();
    if ((nativeOrigin || nativeRecord(doc)) && await revoked(env, doc, featureKey, original)) return json({ ok: false, retryable: false, reason: "PAYMENT_REVOKED" }, { status: 403 });
    return respond(doc, render, busy, measureBody, deliveryV2);
  };
  if (doc?.premiumStatus === "completed" || doc?.metadata?.paidNarrative?.exhaustionClaimed || request.method === "GET") return deliver();
  const now = new Date(), token = randomUUID();
  const lock = { token, until: new Date(now.getTime() + paidDeliveryLeaseMs(120000)) };
  if (doc?.lock?.token && new Date(doc.lock.until) > now) return deliver(true);
  if (!doc) {
    const baseSeed = await seed(original);
    // A tarot engine snapshot signs its unmodified input. The outer origin marker below remains authoritative.
    const seeded = nativeOrigin && !baseSeed.engineFacts ? { ...baseSeed, input: { ...baseSeed.input, accessSource: 'toss' } } : baseSeed;
    const insert = paidNarrativeInsert({ userId, executionKey, featureKey, reportType, original, seeded, locale: getAmbientAiLocale() || "ko", lock, now, timeoutAt: new Date(now.getTime() + 600000), refundEvidence, ...(nativeOrigin ? { metadata: { tossPaidNarrative: true } } : {}) });
    try {
      const inserted = await withMongoRetry(env, () => ServiceExecutionTransaction.findOneAndUpdate({ userId, executionKey }, { $setOnInsert: insert }, { upsert: true, returnDocument: "after" }).lean(), { retries: 0 });
      if (!inserted) throw failure(executionKey);
      doc = await find(env, { userId, executionKey });
      if (!doc?.metadata?.paidNarrative) throw failure(executionKey);
    } catch { throw failure(executionKey); }
    if (sourceDenied(doc)) return json({ ok: false, reason: "RESULT_NOT_FOUND" }, { status: 404 });
    if (nativeOrigin) {
      if (paidNarrativeInputHash(doc.metadata.paidNarrative.body) !== paidNarrativeInputHash(original)) return json({ ok: false, reason: "INPUT_MISMATCH" }, { status: 409 });
    }
  } else {
    try {
      const claim = await withMongoRetry(env, () => ServiceExecutionTransaction.findOneAndUpdate({ userId, executionKey, status: "pending", "lock.token": doc.lock?.token ?? null }, { $set: { lock } }, { returnDocument: "after" }).lean(), { retries: 0 });
      if (!claim) return deliver(true);
      doc = claim;
    } catch { throw failure(executionKey); }
  }
  if (doc.lock.token !== token) return deliver(true);
  const filter = { userId, executionKey, status: "pending", "lock.token": token };
  let state = doc.metadata.paidNarrative;
  const v2 = deliveryV2Active(state, deliveryV2);
  // With repairShortParts a short complete answer is a draft for the part's second (repair)
  // attempt; only the last attempt keeps it, so a paid result is never refunded for length alone.
  // Other adapters keep delivering a short complete answer without buying a repair.
  const longEnough = (task, body) => Boolean(body) && (measureBody || countPaidReportBodyChars)(body) >= (task.minChars || 0);
  const finalAttempt = task => !repairShortParts || (state.attempts[task.id] || 0) >= 2;
  // The part's last allowed provider call, passed to produce(): an adapter then corrects a parseable,
  // non-empty answer (paragraph count, repeats) instead of rejecting it. finalAttempt above is true on
  // every call for an adapter without repairShortParts, so it cannot carry this.
  const lastAttempt = task => (state.attempts[task.id] || 0) >= (v2 ? V2_PART_ATTEMPTS : 2);
  const persist = async () => { doc = await save(env, filter, { metadata: { ...doc.metadata, paidNarrative: structuredClone(state), paidNarrativeAlertedAt: null,
    // A crash after the checkpoint must not turn a saved-only review into a paid resume.
    paidNarrativeRecovery: savedOnly ? { ...doc.metadata.paidNarrativeRecovery, reviewRequired: true, code: "DELIVERY_REVIEW_REQUIRED" } : null },
    timeoutAt: new Date(Date.now() + 600000) }); };
  try {
    if (nativeOrigin) await verify(original, doc);
    if (env.GGUL_DELIVERY_QUEUE) {
      const { enqueueGgulDelivery } = await import('./ggul-delivery-queue.js');
      if (await enqueueGgulDelivery(env, { service: 'paid-narrative', userId: String(userId), recordId: executionKey })) return deliver(true);
    }
    for (const task of state.tasks) {
      const draft = state.drafts?.[task.id] || (!state.parts[task.id] && recoverSavedPart?.(task, state));
      if (!state.parts[task.id] && draft && v2) {
        // A short v2 draft waits for its one repair call; after it, the draft is the part.
        if ((state.attempts[task.id] || 0) < 2) continue;
        state.parts[task.id] = selectNarrativeCandidate(null, draft, { ...(completeBody && { complete: completeBody }), ...(measureBody && { measure: measureBody }) }) || draft;
        state.drafts = { ...state.drafts, [task.id]: null };
        await persist();
      } else if (!state.parts[task.id] && draft) {
        const candidate = selectNarrativeCandidate(null, draft, { ...(completeBody && { complete: completeBody }), ...(measureBody && { measure: measureBody }) });
        if (candidate && !hasRepeatedReportPassage(Object.values(state.parts).join("\n") + "\n" + candidate)) {
          if (longEnough(task, candidate) || finalAttempt(task)) state.parts[task.id] = candidate;
          else if (state.drafts?.[task.id] !== candidate) state.drafts = { ...state.drafts, [task.id]: candidate };
          else continue;
          await persist();
        }
      }
    }
    // Once an unrecoverable part has exhausted its budget, preserve any
    // delivered parts for review. Stored drafts above can still be repaired
    // without another provider call.
    const partialReview = limited(state) && Object.keys(state.parts).length > 0;
    const open = limit => state.tasks.filter(task => !state.parts[task.id] && (state.attempts[task.id] || 0) < limit);
    const missing = savedOnly ? [] : v2 ? (open(2).length ? open(2) : open(V2_PART_ATTEMPTS)).slice(0, PAID_LLM_PARTS_PER_REQUEST)
      : partialReview ? [] : state.tasks.filter(task => !state.parts[task.id] && (state.attempts[task.id] || 0) < 2).slice(0, PAID_LLM_PARTS_PER_REQUEST);
    for (const task of missing) state.attempts[task.id] = (state.attempts[task.id] || 0) + 1;
    if (missing.length) await persist();
    let queue = Promise.resolve();
    const calls = await Promise.allSettled(missing.map(originalTask => runWithPaidGenerationContext({
      serviceId: featureKey, requestId: executionKey, sectionGroup: originalTask.id,
      attempt: state.attempts[originalTask.id], generationSource: (generationOrigin === "server" ? "server_" : "")
        + (state.drafts?.[originalTask.id] ? 'repair' : state.attempts[originalTask.id] > 1 ? 'recovery' : 'initial'),
    }, async () => {
      const draft = state.drafts?.[originalTask.id];
      const task = narrativeRepairTask(originalTask, draft);
      const prompt = `${state.prompt}\n\n[이번 호출 범위]\n${task.prompt}${narrativePriorDigest(state, task)}\nJSON {"body":"본문"} 하나만 출력하세요. 본문은 제목·목차·마크다운·공백 제외 최소 ${task.minChars}자, 목표 ${Math.ceil(task.minChars * 1.3)}~${Math.ceil(task.minChars * 1.5)}자입니다. 확정 계산값을 바꾸지 말고 근거 → 생활 패턴 → 반대 조건·주의점 → 행동 조언 순으로 짧은 문단을 나누세요. 반복으로 분량을 채우지 마세요.`;
      let ai, value;
      try {
        if (produce) {
          value = await runWithAiLocale(state.locale, () => produce(task, state, { finalAttempt: lastAttempt(originalTask) }));
          ai = value ? { ok: true } : null;
        } else {
          ai = await runWithAiLocale(state.locale, () => callGeminiJsonWithRetry(env, prompt, {
            systemPrompt: state.systemPrompt, taskType: "fortune", temperature: 0.55, attempts: 1,
            responseSchema: NARRATIVE_RESPONSE_SCHEMA,
            timeoutMs: inGgulDeliveryWorker() ? GGUL_GENERATION_MS : Math.min(45000, Math.max(15000, Number(timeoutMs) || 45000)), baseTokens: 9500, capTokens: 9500, fallbackToWorkersAI: false,
          }));
          try { value = JSON.parse(ai?.text || ""); } catch { value = salvageTruncatedJsonObject(ai?.text || ""); }
          if (value && !value.evidenceHash) value.evidenceHash = state.evidenceHash;
        }
      } catch { ai = null; }
      const valid = ai?.ok && !ai.isMock && !/mock/i.test(`${ai.provider || ""} ${ai.model || ""}`)
        && value?.evidenceHash === state.evidenceHash && typeof value.body === "string" && countPaidReportBodyChars(value.body) > 0;
      const accept = async () => {
        const raw = getPaidGenerationRaw() || ai?.rawText || ai?.text || (value ? JSON.stringify(value) : "");
        if (raw) state.rawResponses = { ...state.rawResponses, [task.id]: raw };
        // Prose drops a sentence already given (here or in an earlier part) instead of
        // discarding the whole part; JSON products keep their adapter's validation.
        const prior = Object.values(state.parts).join("\n");
        const dedupe = text => typeof text === "string" && !/^\s*[\[{]/.test(text) ? dropRepeatedReportSentences(text, prior) : text;
        // Without completeBody a part is prose: a JSON document (a whole-report schema
        // filled in one part) is not a part result; the last attempt delivers its text.
        const jsonDocument = valid && !completeBody && /^\s*[\[{]/.test(value.body);
        const text = jsonDocument ? ((state.attempts[task.id] || 0) >= 2 ? narrativeTextFromJson(value.body) : "") : value?.body;
        const edited = valid ? dedupe(/^\s*[\[{]/.test(text) ? text : normalizeNarrativeBody(text)) : value?.body;
        const body = valid && !hasRepeatedReportPassage(edited)
          && !hasRepeatedReportPassage(prior + "\n" + edited) ? edited : null;
        const kept = dedupe(draft);
        const previous = kept && !hasRepeatedReportPassage(prior + "\n" + kept) ? kept : null;
        const candidate = selectNarrativeCandidate(previous, body, { ...(completeBody && { complete: completeBody }), ...(measureBody && { measure: measureBody }) });
        if (v2) {
          const final = (state.attempts[task.id] || 0) >= 2, chars = measureBody || countPaidReportBodyChars;
          // The last attempts keep the longest prose they have, already scrubbed of repeated sentences.
          const salvage = [candidate, valid ? edited : null, kept].filter(text => typeof text === "string" && !/^\s*[\[{]/.test(text) && chars(text) > 0)
            .sort((a, b) => chars(b) - chars(a))[0] || null;
          const chosen = final ? salvage : candidate;
          if (!chosen) { await persist(); return; }
          const repair = !final && chars(chosen) < Math.ceil((task.minChars || 0) * V2_FLOOR_RATIO) && (state.lengthRepairs || 0) < V2_LENGTH_REPAIRS;
          state = { ...state, drafts: { ...state.drafts, [task.id]: repair ? chosen : null },
            parts: repair ? state.parts : { ...state.parts, [task.id]: chosen }, ...(repair ? { lengthRepairs: (state.lengthRepairs || 0) + 1 } : {}) };
          await persist(); return;
        }
        // Preserve the existing producer acceptance for full structured results.
        // Short narratives/structured adapters use their own completeness check.
        const accepted = longEnough(task, body) ? candidate || body
          : candidate && (longEnough(task, candidate) || finalAttempt(task)) ? candidate : null;
        const chosen = accepted || candidate;
        if (!chosen || hasRepeatedReportPassage(chosen) || hasRepeatedReportPassage(Object.values(state.parts).join("\n") + "\n" + chosen)) { await persist(); return; }
        state = { ...state,
          drafts: { ...state.drafts, [task.id]: accepted ? null : candidate },
          parts: accepted ? { ...state.parts, [task.id]: accepted } : state.parts };
        await persist();
      };
      queue = queue.then(accept, accept); await queue;
    })));
    const rejected = calls.find(call => call.status === "rejected"); if (rejected) throw rejected.reason;
    if (!ready(state, measureBody)) {
      if (!savedOnly && (v2 ? v2Exhausted(state) : limited(state)) && onExhausted && !nativeRecord(doc) && doc.metadata?.paidNarrativeProof?.deliveryVersion !== 2 && Object.keys(state.parts).length === 0) {
        // Persist a single refund claim before any external side effect. An
        // uncertain refund response is for reconciliation, never another refund.
        state = { ...state, exhaustionClaimed: true };
        await persist();
        const failureResult = await onExhausted(state);
        state = { ...state, failureResult };
        await persist();
      }
      return await deliver();
    }
    doc = await save(env, filter, { metadata: { ...doc.metadata, result: render(state) }, premiumStatus: "generating" });
    if (nativeOrigin) await verify(original, doc);
    await verifyNativeRecovery();
    if (await revoked(env, doc, featureKey, original)) return json({ ok: false, retryable: false, reason: "PAYMENT_REVOKED" }, { status: 403 });
    doc = await save(env, filter, { status: "success", premiumStatus: "completed", deliveryStatus: "delivered", completedAt: new Date(),
      ...(savedOnly ? { metadata: { ...doc.metadata, paidNarrativeRecovery: null } } : {}) });
    return await deliver();
  } finally {
    await withMongoRetry(env, () => ServiceExecutionTransaction.updateOne({ userId, executionKey, "lock.token": token }, { $set: { "lock.token": "", "lock.until": null } }), { retries: 0 }).catch(() => {});
  }
}

// Cron entry for an execution the browser left unfinished. The record exists only
// after the product's verify() accepted this user and body, so verify is not rerun:
// product verifiers read request cookies or consume a pass. revoked() still blocks
// refunded or cancelled payments before any provider call and before completion.
// A resume never creates a record, so seed is unreachable and fails closed.
export function resumePaidNarrativeOnServer(env, doc, adapter) {
  const request = new Request("https://internal.invalid/paid-narrative/resume", { method: "POST" });
  return runPaidNarrativeDelivery(request, env, { userId: String(doc.userId) }, { resumeResultId: doc.executionKey }, {
    ...adapter, featureKey: doc.featureKey,
    // Token logs label cron calls server_* so their cost is separable from browser retries.
    generationOrigin: "server",
    verify: async () => {},
    seed: async () => { throw failure(doc.executionKey); },
  });
}
