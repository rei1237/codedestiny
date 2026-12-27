// 컨셉 상담 후속 질문. 순서는 초융합(worker/lib/fusion-followup.js)을 따른다:
// 결과·원 결제 확인 → 질문 검증 → 중복 → 상한 → 다른 대기 → 원자적 대기 표시 → 생성 → 답 저장.
// 추가 과금은 없다(결제·차감 함수를 부르지 않는다). 답은 서술 엔진 실행 기록의 metadata.conceptFollowup 에 쌓는다.
// 초융합과 다른 점: 큐를 쓰지 않고 같은 요청 안에서 생성한다(큐 소비자 배선은 이 변경의 범위 밖).
import { randomUUID } from "node:crypto";
import { withMongoRetry } from "../db.js";
import { ServiceExecutionTransaction } from "../models.js";
import { isStoredPaidResultRevoked } from "../paid-result-revocation.js";
import { callGeminiText } from "../gemini.js";
import { normalizeNarrativeBody, completeNarrativeBody } from "../paid-narrative-candidate.js";
import { countPaidReportBodyChars } from "../paid-report-quality.js";
import { clampSyncLlmTimeoutMs } from "../sync-llm-timeout.js";
import { isStagingLlmMockEnabled } from "../staging-llm-mock.js";
import { json } from "../http.js";
import { toAiLocale } from "../../../lib/i18n/ai-locale.js";
import { buildConceptFollowupPrompt, conceptPracticeText } from "./prompt.js";
import { conceptQuestionSafety } from "./question-safety.js";

const RESULT_ID_RE = /^[a-zA-Z0-9:_-]{8,120}$/;
const QUESTION_ID_RE = /^[a-f0-9-]{36}$/i;
const STORE = "metadata.conceptFollowup";
const LEASE_MS = 120000;
const SUMMARY_CHARS_PER_CHAPTER = 400;

const store = (doc) => doc?.metadata?.conceptFollowup || {};
const answersOf = (doc) => (Array.isArray(store(doc).answers) ? store(doc).answers : []);
const pendingOf = (doc) => store(doc).pending || null;
const view = (doc, limit) => {
  const pending = pendingOf(doc);
  return { ok: true, limit, exchanges: answersOf(doc).map(({ id, question, answer }) => ({ id, question, answer })),
    pending: pending ? { id: pending.id, question: pending.question, state: pending.state } : null };
};
const unavailable = () => json({ ok: false, reason: "RESULT_UNAVAILABLE" }, { status: 404 });

// 원 결제 재검증. 보관함 상세(worker/routes/saju-compat-basic.js handleArchiveDetail)와 같은 증빙 식별자로
// 저장본의 구매가 나중에 취소·환불됐는지만 본다. 며칠 뒤의 질문이므로 최근 결제 창·30분 토큰은 다시 요구하지 않는다.
async function paid(env, doc) {
  if (!doc?.metadata?.result || !doc.metadata.paidNarrative) return false;
  if (doc.refundStatus && doc.refundStatus !== "none") return false;
  const original = doc.metadata.paidNarrative.body || {};
  const evidence = {
    status: doc.status, executionKey: doc.executionKey, idempotencyKey: doc.idempotencyKey, orderId: doc.orderId, reportId: doc.reportId,
    requestId: original.requestId, purchaseId: original.purchaseId,
    paymentId: doc.paymentId || original.paymentId, sessionId: doc.sessionId || original.sessionId,
    transactionId: doc.metadata.paidNarrativeProof?.transactionId || original.transactionId || "",
  };
  return !await withMongoRetry(env, () => isStoredPaidResultRevoked(doc.userId, doc.featureKey, evidence));
}

// 저장된 근거 묶음과 결과 본문 요약만 보고 답한다. 새 계산은 하지 않는다.
async function generate(env, doc, question, { product, masterName, persona }) {
  const state = doc.metadata.paidNarrative;
  const chapters = (state.tasks || []).map((task) => `- ${task.title || task.id}: ${String(state.parts?.[task.id] || "").slice(0, SUMMARY_CHARS_PER_CHAPTER)}`);
  const earlier = answersOf(doc).map((turn) => `- 앞선 질문: ${turn.question}\n  답: ${String(turn.answer).slice(0, SUMMARY_CHARS_PER_CHAPTER)}`);
  const prompt = buildConceptFollowupPrompt({ product, masterName, persona, evidence: state.conceptEvidence, summary: [...chapters, ...earlier].join("\n"), question });
  const ai = await callGeminiText(env, prompt, {
    taskType: "concept-consult-followup", locale: toAiLocale(state.locale), temperature: 0.4,
    maxOutputTokens: 6000, thinkingBudget: 0, timeoutMs: clampSyncLlmTimeoutMs(75000), maxProviderAttempts: 1, fallbackToWorkersAI: false,
  });
  const isMock = Boolean(ai?.isMock) || /mock/i.test(`${ai?.provider || ""} ${ai?.model || ""}`);
  if (ai?.ok && isMock && isStagingLlmMockEnabled(env)) return conceptPracticeText(question);
  if (!ai?.ok || isMock || ai.truncated || ai.finishReason === "MAX_TOKENS") throw Error("FOLLOWUP_GENERATION_FAILED");
  const answer = normalizeNarrativeBody(String(ai.text || ""));
  if (!completeNarrativeBody(answer) || countPaidReportBodyChars(answer) <= 0) throw Error("FOLLOWUP_ANSWER_INCOMPLETE");
  return answer;
}

/**
 * body 가 null 이면 조회만 한다. limit 은 호출자가 followUpLimit(product) 로 넘긴다.
 * options: { model, run, paid, generate, now } 는 테스트 주입용.
 */
export async function conceptFollowupRoute(env, userId, { product, featureKey, masterName, persona, limit, resultId, body }, options = {}) {
  if (typeof resultId !== "string" || !RESULT_ID_RE.test(resultId)) return unavailable();
  const model = options.model || ServiceExecutionTransaction;
  const run = options.run || ((fn) => withMongoRetry(env, fn));
  const write = options.run || ((fn) => withMongoRetry(env, fn, { retries: 0 }));
  const validate = options.paid || paid;
  const identity = { userId, featureKey, executionKey: resultId, status: "success", premiumStatus: "completed", "metadata.paidNarrative": { $exists: true } };
  const read = () => run(() => model.findOne(identity).lean());
  let doc = await read();
  if (!doc || !await validate(env, doc)) return unavailable();
  if (body == null) return json(view(doc, limit));
  if (!(limit > 0)) return json({ ...view(doc, 0), ok: false, reason: "FOLLOWUP_NOT_INCLUDED" }, { status: 409 });

  const question = typeof body.question === "string" ? body.question.trim() : "";
  const questionId = body.questionId;
  if (!QUESTION_ID_RE.test(questionId || "") || question.length < 2 || question.length > 1200) return json({ ok: false, reason: "QUESTION_INVALID" }, { status: 400 });
  // 위기 신호와 위험한 방법 요청은 답을 만들지 않고 안내만 돌려준다. 이어 묻기 횟수는 줄지 않는다.
  const safety = conceptQuestionSafety(question);
  if (safety) return json({ ...view(doc, limit), ok: false, reason: "QUESTION_SAFETY", message: safety }, { status: 400 });
  const existing = answersOf(doc).find((turn) => turn.id === questionId || turn.question === question);
  if (existing) return existing.question === question ? json(view(doc, limit)) : json({ ok: false, reason: "QUESTION_CONFLICT" }, { status: 409 });
  if (answersOf(doc).length >= limit) return json({ ...view(doc, limit), ok: false, reason: "LIMIT_REACHED" }, { status: 409 });

  const now = options.now ? options.now() : new Date();
  const pending = pendingOf(doc);
  const same = pending && pending.id === questionId && pending.question === question;
  if (pending && !same) return json({ ...view(doc, limit), ok: false, reason: "QUESTION_PENDING" }, { status: 409 });
  // 같은 질문이 아직 만들어지는 중이면 기다리게 한다. 임대가 끝났거나 실패로 남은 대기는 같은 질문만 다시 잡는다.
  const stale = same && (pending.state === "retryable" || !(new Date(pending.until) > now));
  if (same && !stale) return json(view(doc, limit), { status: 202 });

  const token = randomUUID();
  const guard = same ? { [`${STORE}.pending.id`]: questionId, [`${STORE}.pending.token`]: pending.token } : { [`${STORE}.pending`]: null };
  doc = await write(() => model.findOneAndUpdate({ ...identity, ...guard,
    [`${STORE}.answers.${limit - 1}`]: { $exists: false }, [`${STORE}.answers.id`]: { $ne: questionId }, [`${STORE}.answers.question`]: { $ne: question } },
  { $set: { [`${STORE}.pending`]: { id: questionId, question, state: "generating", token, until: new Date(now.getTime() + LEASE_MS) } } },
  { returnDocument: "after" }).lean());
  if (!doc) {
    doc = await read();
    if (!doc || !await validate(env, doc)) return unavailable();
    if (answersOf(doc).some((turn) => turn.question === question)) return json(view(doc, limit));
    const other = pendingOf(doc);
    if (other?.id === questionId && other.question === question) return json(view(doc, limit), { status: 202 });
    return json({ ...view(doc, limit), ok: false, reason: answersOf(doc).length >= limit ? "LIMIT_REACHED" : "QUESTION_CONFLICT" }, { status: 409 });
  }

  const claim = { ...identity, [`${STORE}.pending.token`]: token };
  try {
    const answer = await (options.generate || generate)(env, doc, question, { product, masterName, persona });
    // 생성하는 동안 환불·취소됐으면 답을 붙이지 않는다.
    if (!await validate(env, doc)) {
      await write(() => model.updateOne(claim, { $set: { [`${STORE}.pending`]: null } }));
      return unavailable();
    }
    await write(() => model.updateOne({ ...claim, [`${STORE}.answers.${limit - 1}`]: { $exists: false } },
      { $push: { [`${STORE}.answers`]: { id: questionId, question, answer } }, $set: { [`${STORE}.pending`]: null } }));
  } catch {
    await write(() => model.updateOne(claim, { $set: { [`${STORE}.pending.state`]: "retryable" } })).catch(() => {});
    doc = await read().catch(() => null);
    return json({ ...(doc ? view(doc, limit) : {}), ok: false, retryable: true, reason: "FOLLOWUP_GENERATION_FAILED" }, { status: 503 });
  }
  doc = await read();
  if (!doc) return unavailable();
  const saved = answersOf(doc).some((turn) => turn.id === questionId);
  return saved ? json(view(doc, limit)) : json({ ...view(doc, limit), ok: false, retryable: true, reason: "FOLLOWUP_GENERATION_FAILED" }, { status: 503 });
}
