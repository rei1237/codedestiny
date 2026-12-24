// Stage 1B paid-narrative intents. A page registers its exact route body before it
// opens checkout. The ten-minute recovery task promotes the intent to a pending
// paid-narrative execution once the gate's own consumption record proves this
// purchase, and 1A then delivers it on the server. Promotion never consumes a pass
// or charges: verifyPerUsePayment runs with requireExisting.
//
// An intent is invisible to every other reader of the collection: its status is
// awaiting_payment (sweeps and resumes select "pending"), its executionKey has its
// own prefix, and it carries no reportType, reportId, sessionId or idempotencyKey.
import { createHash } from "node:crypto";
import { withMongoRetry } from "./db.js";
import { ServiceExecutionTransaction } from "./models.js";
import { getAmbientAiLocale, runWithAiLocale } from "./ai-locale-context.js";
import { cleanPaidNarrativeBody, paidNarrativeExecutionKey, paidNarrativeInsert, paidNarrativeInputHash } from "./paid-narrative-delivery.js";
import { verifyPerUsePayment } from "./nakshatra-paid-access.js";
import { isPaidResultRevoked } from "./paid-result-revocation.js";
import { resolveOracleConsultationTier } from "../../lib/tarot/oracle-consultation-pricing.mjs";
import { ZIWEI_BIRTH_TIME_REQUIRED_MESSAGE, ZIWEI_BIRTH_TIME_REQUIRED_REASON } from "../../lib/ziwei/birth-time-requirement.mjs";

const RETENTION_MS = 86400000, FIRST_CHECK_MS = 300000, BACKOFF_MS = 600000, MAX_BACKOFF_MS = 21600000;
const MAX_ERRORS = 3, MAX_PER_TICK = 20, MAX_ACTIVE_PER_USER = 20;

// featureKey -> reportType. A product is listed only when its gate records the
// Payment, PointHistory, MonthlyCreditLedger or pass marker under the same
// featureKey and requestId as the route body, and its route seed depends on
// that body alone.
import { INTENT_PRODUCTS, canonicalPaidIntentFeatureKey } from '../payments/consultation-products.js';
export const PAID_INTENT_FEATURE_KEYS = Object.freeze(Object.keys(INTENT_PRODUCTS));
export { INTENT_PRODUCTS as PAID_INTENT_PRODUCTS };
export { canonicalPaidIntentFeatureKey };
export const isPaidNarrativeIntentFeature = featureKey => Object.hasOwn(INTENT_PRODUCTS, canonicalPaidIntentFeatureKey(featureKey));

// Server-resumable products that stay out, and why. They keep 1A browser resume.
export const PAID_INTENT_EXCLUSIONS = Object.freeze({
  "karma-destiny-ai-consultation": "follow-up reuses the original paid report; it has no new checkout intent",
  "love-secret-ai-consultation": "follow-up reuses the original paid report; it has no new checkout intent",
  "compat-saju-compatibility": "legacy purchases resume only; since 2026-11-26 new sales are non-LLM saju-compat-light or the separate premium consultation",
});

export const paidIntentKey = (userId, featureKey, requestId) =>
  `paid-intent:${createHash("sha256").update(JSON.stringify([String(userId), featureKey, requestId])).digest("hex")}`;

const invalid = reason => Object.assign(new Error("Paid intent input rejected"), { code: "INTENT_INPUT_REJECTED", reason });

// The product's own route seed; it validates the body exactly as the route does.
// The route also derives oracle and totem feature keys from the body, so a body
// that would land under another key is rejected here.
async function seedIntent(env, featureKey, body, userId) {
  switch (INTENT_PRODUCTS[featureKey]) {
    case "guardianPaidTurn": {
      const { seedGuardianPaidNarrative } = await import("./guardian-paid-delivery.js");
      return seedGuardianPaidNarrative(env, body, userId);
    }
    case "featureQuestionConsultation": {
      const { prepareFeatureQuestionIntent } = await import("./feature-question-delivery.js");
      return prepareFeatureQuestionIntent(env, featureKey, body);
    }
    case "geomancyOracle": {
      const { seedGeomancyNarrative } = await import("../routes/oracle.js");
      return seedGeomancyNarrative(body);
    }
    case "yogaGuruCourse": {
      const { seedYogaCourse } = await import("../routes/yoga-guru.js");
      return seedYogaCourse(body, env);
    }
    case "loveTarot": {
      const { seedLoveTarot } = await import("./love-tarot-delivery.js");
      const { buildLoveTarotBase } = await import("../routes/tarot.js");
      return seedLoveTarot(env, userId, body, buildLoveTarotBase);
    }
    case "mindscan": {
      const { seedMindscanNarrative } = await import("./mindscan-delivery.js");
      return seedMindscanNarrative(env, userId, body);
    }
    case "tarotOracleConsultation": {
      const { seedTarotOracleNarrative } = await import("./tarot-oracle-delivery.js");
      const seeded = seedTarotOracleNarrative(body, env);
      if (resolveOracleConsultationTier(body.cards?.length).featureKey !== featureKey) throw invalid("FEATURE_MISMATCH");
      return seeded;
    }
    case "petSajuReport":
    case "petCompatReport": {
      const { seedPetNarrative } = await import("../routes/pet-saju-ai.js");
      return seedPetNarrative(featureKey === "pet-saju-ai-consultation" ? "report" : "compat", body, env);
    }
    case "conceptConsult": {
      // 플래그가 꺼져 있거나 등록소에 없는 상품은 결제 전 의도부터 받지 않는다.
      const { conceptFeatureKey, isConceptConsultEnabled, listConceptProducts } = await import("../../lib/concept-consult/registry.mjs");
      const product = isConceptConsultEnabled(env) ? listConceptProducts().find(item => conceptFeatureKey(item.id) === featureKey) : null;
      if (!product) throw invalid("FEATURE_NOT_SUPPORTED");
      const { seedConceptConsult } = await import("../routes/concept-consult.js");
      return seedConceptConsult(product, body, { env });
    }
    case "dreamPsychoAnalysis": {
      const { seedDreamPsychoNarrative } = await import("../routes/dream.js");
      return seedDreamPsychoNarrative(body, env);
    }
    case "animal-totem": {
      const { seedAnimalTotemNarrative } = await import("../routes/animal-totem.js");
      const seeded = await seedAnimalTotemNarrative(env, body);
      if (seeded.input.spec.featureKey !== featureKey) throw invalid("FEATURE_MISMATCH");
      return seeded;
    }
    default:
      throw invalid("FEATURE_NOT_SUPPORTED");
  }
}

const reply = (status, body) => ({ status, body });

// Checkout guard: only a persisted, owner/request-bound input or an existing
// delivery can admit a new charge attempt. Read failures propagate fail-closed.
export async function hasPaidNarrativeIntent(env, { userId, featureKey, requestId }) {
  featureKey = canonicalPaidIntentFeatureKey(featureKey);
  if (!INTENT_PRODUCTS[featureKey] || !userId || typeof requestId !== "string" || requestId.length < 8 || requestId.length > 180) return false;
  const executionKey = paidNarrativeExecutionKey(String(userId), featureKey, requestId);
  if (await withMongoRetry(env, () => ServiceExecutionTransaction.exists({ userId, featureKey, executionKey,
    status: { $in: ["pending", "success"] }, "metadata.paidNarrative.body.requestId": requestId }))) return true;
  return Boolean(await withMongoRetry(env, () => ServiceExecutionTransaction.exists({ userId, featureKey,
    executionKey: paidIntentKey(userId, featureKey, requestId), status: "awaiting_payment", retentionUntil: null,
    "metadata.paidIntent.body.requestId": requestId, "metadata.paidIntent.inputHash": { $exists: true } })));
}

// First browser POST and server promotion must agree with the input accepted
// before checkout. Products with no registered intent keep their existing path.
export async function checkPaidNarrativeIntentInput(env, { userId, featureKey, body }) {
  if (!INTENT_PRODUCTS[featureKey] || !body?.requestId) return true;
  const intent = await withMongoRetry(env, () => ServiceExecutionTransaction.findOne({ userId, featureKey,
    executionKey: paidIntentKey(userId, featureKey, body.requestId), status: "awaiting_payment" }).select("metadata.paidIntent.body").lean());
  return !intent || paidNarrativeInputHash(intent.metadata?.paidIntent?.body || {}) === paidNarrativeInputHash(body);
}

// Registration is a checkout prerequisite. The first validated input wins, even
// when requests race or a successful write loses its reply. No consumption here.
export async function registerPaidNarrativeIntent(env, { userId, featureKey, body, now }) {
  featureKey = canonicalPaidIntentFeatureKey(featureKey);
  if (!INTENT_PRODUCTS[featureKey]) return reply(422, { ok: false, reason: "FEATURE_NOT_SUPPORTED" });
  if (!body || typeof body !== "object" || Array.isArray(body) || body.resumeResultId != null) return reply(422, { ok: false, reason: "INVALID_BODY" });
  const requestId = body.requestId;
  if (typeof requestId !== "string" || requestId.length < 8 || requestId.length > 180) return reply(422, { ok: false, reason: "REQUEST_ID_REQUIRED" });
  const original = cleanPaidNarrativeBody(body);
  const inputHash = paidNarrativeInputHash(original), at = now ?? Date.now();
  const executionKey = paidNarrativeExecutionKey(userId, featureKey, requestId);
  const execution = await withMongoRetry(env, () => ServiceExecutionTransaction.findOne({ userId, executionKey,
    "metadata.paidNarrative": { $exists: true } }).select("metadata.paidNarrative.body").lean());
  if (execution) {
    if (paidNarrativeInputHash(execution.metadata.paidNarrative.body) !== inputHash) return reply(409, { ok: false, reason: "INPUT_MISMATCH" });
    return reply(200, { ok: true, registered: false, alreadyPaid: true, reason: "EXECUTION_EXISTS" });
  }
  const intentKey = paidIntentKey(userId, featureKey, requestId);
  const existing = await withMongoRetry(env, () => ServiceExecutionTransaction.findOne({ userId, executionKey: intentKey, status: "awaiting_payment" }).lean());
  if (existing && paidNarrativeInputHash(existing.metadata?.paidIntent?.body || {}) !== inputHash) return reply(409, { ok: false, reason: "INPUT_MISMATCH" });
  let seeded;
  try { seeded = existing?.metadata?.paidIntent?.seeded || await seedIntent(env, featureKey, original, userId); }
  catch (error) {
    console.warn("[paid-narrative-intent] input rejected", JSON.stringify({ featureKey, name: error?.name, reason: error?.reason || error?.payload?.reason || "" }));
    return reply(400, { ok: false, reason: "INVALID_INPUT" });
  }
  const proof = await verifyIntentPurchase(env, { userId, featureKey, requestId });
  if (proof.proven === null) return reply(503, { ok: false, retryable: true, reason: "VERIFY_UNAVAILABLE" });
  // Admin access is not a purchase: the intent is stored but never promoted.
  const alreadyPaid = proof.proven && proof.source !== "admin";
  if (alreadyPaid && !existing) return reply(409, { ok: false, reason: "ALREADY_PAID" });
  // 2026-12-17 자미 질문 AI는 생시 필수. 결제 전인 새 의도만 돌려보내고, 이미 등록된 의도와 결제한 요청은 그대로 잇는다.
  if (!existing && featureKey === "ziwei_ai_prompt_generator" && original.chartResult?.user?.unknownHour === true) {
    return reply(422, { ok: false, reason: ZIWEI_BIRTH_TIME_REQUIRED_REASON, message: ZIWEI_BIRTH_TIME_REQUIRED_MESSAGE });
  }
  if (!existing) {
    const active = await withMongoRetry(env, () => ServiceExecutionTransaction.countDocuments({ userId, status: "awaiting_payment",
      timeoutAt: { $gt: new Date(at) }, executionKey: { $ne: intentKey } }));
    if (active >= MAX_ACTIVE_PER_USER) return reply(429, { ok: false, retryable: false, reason: "TOO_MANY_INTENTS" });
  }
  const registeredAt = new Date(at);
  // No createdAt/updatedAt here: schema timestamps add them, and a path in both
  // $set and $setOnInsert is rejected by MongoDB (code 40).
  try {
    await withMongoRetry(env, () => ServiceExecutionTransaction.updateOne({ userId, executionKey: intentKey }, {
      // A checkout can be paid while its confirmation is unavailable. TTL must
      // not erase its sole input merely because it still says awaiting_payment.
      $set: { retentionUntil: null },
      $setOnInsert: { userId, executionKey: intentKey, featureKey, status: "awaiting_payment", timeoutAt: new Date(at + RETENTION_MS),
        metadata: { paidIntent: { body: original, inputHash, seeded, requestId, locale: getAmbientAiLocale() || "ko",
          registeredAt, attempts: 0, errors: 0, nextAttemptAt: new Date(at + FIRST_CHECK_MS), reviewRequired: false } },
        premiumStatus: "payment_pending", deliveryStatus: "payment_pending", lock: { token: "", until: null } },
    }, { upsert: true }), { retries: 0 });
  } catch { /* Confirm the write, including a duplicate-key race or a lost reply. */ }
  let stored;
  try { stored = await withMongoRetry(env, () => ServiceExecutionTransaction.findOne({ userId, executionKey: intentKey, status: "awaiting_payment" }).lean()); }
  catch { return reply(503, { ok: false, retryable: true, reason: "INTENT_STORAGE_UNAVAILABLE" }); }
  if (!stored?.metadata?.paidIntent?.body || stored.retentionUntil != null) return reply(503, { ok: false, retryable: true, reason: "INTENT_STORAGE_UNAVAILABLE" });
  if (paidNarrativeInputHash(stored.metadata.paidIntent.body) !== inputHash) return reply(409, { ok: false, reason: "INPUT_MISMATCH" });
  return reply(200, { ok: true, registered: true, ...(alreadyPaid ? { alreadyPaid: true } : {}) });
}

async function mark(env, intent, fields) {
  try {
    await withMongoRetry(env, () => ServiceExecutionTransaction.updateOne({ _id: intent._id, status: "awaiting_payment" },
      { $set: Object.fromEntries(Object.entries(fields).map(([key, value]) => [`metadata.paidIntent.${key}`, value])) }), { retries: 0 });
  } catch { /* the next tick reads the same stored state */ }
}

async function close(env, intent) {
  try { await withMongoRetry(env, () => ServiceExecutionTransaction.deleteOne({ _id: intent._id, status: "awaiting_payment" })); }
  catch { /* the next tick finds the execution and closes it again */ }
}

async function enqueueExecution(env, userId, executionKey, options) {
  if (!env.GGUL_DELIVERY_QUEUE && !options.enqueue) return;
  const enqueue = options.enqueue || (await import("./ggul-delivery-queue.js")).enqueueGgulDelivery;
  await enqueue(env, { service: "paid-narrative", userId, recordId: executionKey });
}

async function verifyIntentPurchase(env, { userId, featureKey, requestId }) {
  // Geomancy's checkout/pass marker has a documented alias; never manufacture
  // new evidence or consume either feature while resolving that old contract.
  const keys = featureKey === "geomancy" ? ["geomancy", "openGeomancyOracle"] : [featureKey];
  let unverified = null;
  for (const key of keys) {
    const proof = await verifyPerUsePayment(env, { userId, featureKey: key, requestId, requireExisting: true });
    if (proof.proven && proof.source !== "admin") return { ...proof, featureKey: key };
    if (proof.proven === null) return proof;
    unverified = proof;
  }
  return unverified;
}

async function promoteOne(env, intent, options = {}) {
  const state = intent.metadata?.paidIntent || {};
  const userId = String(intent.userId), featureKey = intent.featureKey, body = state.body || {};
  const executionKey = paidNarrativeExecutionKey(userId, featureKey, state.requestId);
  try {
    // Protect old drafts as well before checking a possibly delayed payment.
    await withMongoRetry(env, () => ServiceExecutionTransaction.updateOne({ _id: intent._id, status: "awaiting_payment" }, { $set: { retentionUntil: null } }), { retries: 0 });
    // The browser reached the route itself; its record already owns the delivery.
    if (await withMongoRetry(env, () => ServiceExecutionTransaction.exists({ userId, executionKey }))) {
      const existing = await withMongoRetry(env, () => ServiceExecutionTransaction.findOne({ userId, executionKey }).select("metadata.paidNarrative.body").lean());
      if (!existing?.metadata?.paidNarrative?.body || paidNarrativeInputHash(existing.metadata.paidNarrative.body) !== paidNarrativeInputHash(body)) throw Object.assign(new Error("Prepared input conflict"), { code: "INPUT_MISMATCH" });
      await enqueueExecution(env, userId, executionKey, options);
      await close(env, intent);
      return "execution_exists";
    }
    const proof = await verifyIntentPurchase(env, { userId, featureKey, requestId: state.requestId });
    if (proof.proven === null) {
      await mark(env, intent, { code: "VERIFY_UNAVAILABLE", nextAttemptAt: new Date((options.now ?? Date.now()) + BACKOFF_MS) });
      return "degraded";
    }
    if (!proof.proven || proof.source === "admin") {
      const attempts = (Number(state.attempts) || 0) + 1;
      await mark(env, intent, { attempts, nextAttemptAt: new Date((options.now ?? Date.now()) + Math.min(MAX_BACKOFF_MS, BACKOFF_MS * 2 ** Math.min(attempts - 1, 10))) });
      return "unpaid";
    }
    const proofKeys = [...new Set([featureKey, proof.featureKey].filter(Boolean))];
    let revoked = false;
    for (const key of proofKeys) if (await withMongoRetry(env, () => isPaidResultRevoked(userId, key, [executionKey, state.requestId, proof.transactionId, body.sessionId]))) revoked = true;
    if (revoked) {
      await close(env, intent);
      return "revoked";
    }
    const locale = state.locale || "ko";
    const seeded = state.seeded || await runWithAiLocale(locale, () => seedIntent(env, featureKey, body, userId));
    // The record starts like one the route inserts (ten-minute deadline), so the
    // recovery task resumes it once idle.
    const promotedAt = new Date();
    const insert = paidNarrativeInsert({ userId, executionKey, featureKey, reportType: INTENT_PRODUCTS[featureKey],
      original: body, seeded, locale, lock: { token: "", until: null }, now: promotedAt, timeoutAt: new Date(promotedAt.getTime() + 600000),
      refundEvidence: proof.transactionId ? { transactionId: String(proof.transactionId) } : null,
      metadata: { paidNarrativeProof: { source: proof.source, featureKey: proof.featureKey || featureKey, transactionId: proof.transactionId || "", requestId: state.requestId, provenAt: promotedAt, deliveryVersion: 2 } } });
    try {
      await withMongoRetry(env, () => ServiceExecutionTransaction.updateOne({ userId, executionKey }, { $setOnInsert: insert }, { upsert: true }), { retries: 0 });
    } catch (error) {
      if (error?.code !== 11000) throw error;
    }
    // A lost reply, a duplicate-key race or a browser insert all settle here.
    const confirmed = await withMongoRetry(env, () => ServiceExecutionTransaction.findOne({ userId, executionKey, "metadata.paidNarrative": { $exists: true } }).select("metadata.paidNarrative.body").lean());
    if (!confirmed) {
      throw Object.assign(new Error("Promotion not confirmed"), { code: "PROMOTION_UNCONFIRMED" });
    }
    if (paidNarrativeInputHash(confirmed.metadata.paidNarrative.body) !== paidNarrativeInputHash(body)) throw Object.assign(new Error("Prepared input conflict"), { code: "INPUT_MISMATCH" });
    await enqueueExecution(env, userId, executionKey, options);
    await close(env, intent);
    return "promoted";
  } catch (error) {
    const code = String(error?.code || error?.reason || "PROMOTION_FAILED").slice(0, 120);
    const errors = (Number(state.errors) || 0) + 1;
    await mark(env, intent, errors >= MAX_ERRORS ? { errors, code, reviewRequired: true }
      : { errors, code, nextAttemptAt: new Date(Date.now() + Math.min(MAX_BACKOFF_MS, BACKOFF_MS * 2 ** errors)) });
    return code;
  }
}

// Confirmation, webhook and reconciliation use the same owner-bound entry. The
// purchase arguments select a draft; only server evidence can promote it.
export async function promotePaidIntentForPurchase(env, purchase, options = {}) {
  const { userId, requestId } = purchase || {}, featureKey = canonicalPaidIntentFeatureKey(purchase?.featureKey);
  if (!INTENT_PRODUCTS[featureKey]) return { outcome: "unsupported" };
  if (!userId || typeof requestId !== "string" || requestId.length < 8 || requestId.length > 180) return { outcome: "invalid_purchase" };
  const executionKey = paidNarrativeExecutionKey(String(userId), featureKey, requestId);
  const intent = await withMongoRetry(env, () => ServiceExecutionTransaction.findOne({ userId, featureKey,
    executionKey: paidIntentKey(userId, featureKey, requestId), status: "awaiting_payment" }).lean());
  if (!intent) {
    if (!await withMongoRetry(env, () => ServiceExecutionTransaction.exists({ userId, featureKey, executionKey, "metadata.paidNarrative": { $exists: true } }))) return { executionKey, featureKey, outcome: "not_found" };
    await enqueueExecution(env, String(userId), executionKey, options);
    return { executionKey, featureKey, outcome: "execution_exists" };
  }
  return { executionKey, featureKey, outcome: await promoteOne(env, intent, options) };
}

// Runs at the start of the recovery tick. Expiration is not evidence of an
// unpaid purchase: keep original inputs until a proven terminal disposition.
// (Plain parameters: the cron
// op-coverage verifier cuts a signature at its first closing parenthesis.)
export async function promotePaidIntents(env, options = {}) {
  const now = options.now ?? Date.now(), deadline = options.deadline ?? now + 30000, at = new Date(now);
  const intents = await withMongoRetry(env, () => ServiceExecutionTransaction.find({
    status: "awaiting_payment", featureKey: { $in: [...PAID_INTENT_FEATURE_KEYS] },
    "metadata.paidIntent.nextAttemptAt": { $lte: at }, "metadata.paidIntent.reviewRequired": { $ne: true },
  }).sort({ "metadata.paidIntent.nextAttemptAt": 1 }).limit(MAX_PER_TICK).lean());
  const outcomes = [];
  for (const intent of intents) {
    if (Date.now() > deadline) break;
    const outcome = await promoteOne(env, intent, { ...options, now });
    outcomes.push({ executionKey: paidNarrativeExecutionKey(String(intent.userId), intent.featureKey, intent.metadata?.paidIntent?.requestId), featureKey: intent.featureKey, outcome });
  }
  const result = { expired: 0, scanned: intents.length, outcomes };
  console.log("[paid-narrative-intent]", JSON.stringify(result));
  return result;
}
