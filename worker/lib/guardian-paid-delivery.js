import { readEngineFactSnapshot } from './engine-fact-snapshot.js';
import { createHash } from 'node:crypto';
import { ServiceExecutionTransaction } from './models.js';
import { connectDb } from './db.js';
import { runPaidNarrativeDelivery } from './paid-narrative-delivery.js';
import { selectShinsalFacts } from './engine-rollout.js';
import { natalTraitLines } from './natal-trait-evidence.js';
import { buildGuardianFortuneContext } from './guardian-fortune-context.js';
import { generateGuardianFortuneWithConfiguredLLM } from './guardian-fortune-llm.js';
import { shouldUseRealGuardianFortuneLLM } from './guardian-fortune-llm-policy.js';
import { GUARDIAN_FORTUNE_PAID_FEATURE_KEY } from './guardian-fortune-usage.js';
import { countGuardianFortuneVisibleTextLength, hasUsableGuardianFortuneResult } from './guardian-fortune-result.js';
import { GUARDIAN_FORTUNE_RESULT_LENGTH } from './guardian-fortune-runtime-contract.js';

const featureKey = GUARDIAN_FORTUNE_PAID_FEATURE_KEY;
const executionId = (userId, requestId) => 'paid-narrative:' + createHash('sha256').update(JSON.stringify([String(userId), featureKey, requestId])).digest('hex');
const unavailable = requestId => ({ ok: false, status: 503, error: 'RESULT_STORAGE_UNAVAILABLE', message: '저장된 상담을 확인하고 있어요. 같은 상담으로 다시 시도해 주세요.', requestId, retryable: true, paymentRetainedForRetry: true });

export async function seedGuardianPaidNarrative(env, original, userId, contextBuilder = buildGuardianFortuneContext, contextOptions = {}) {
  if (String(env.NODE_ENV).toLowerCase() !== 'test' && !shouldUseRealGuardianFortuneLLM({ env, userId })) throw Object.assign(Error('LLM_NOT_CONFIGURED'), { accessStatus: 503 });
  const calculated = await contextBuilder(original, { ...contextOptions,
    gyeokgukAuthorityV2: original.category === 'saju' && env?.SAJU_GYEOKGUK_AUTHORITY_V2 === 'true',
    calendarAuthorityV2: original.category === 'ziwei' && env?.ZIWEI_CALENDAR_AUTHORITY_V2 === 'true',
    captureEngineFacts: ['ziwei', 'tarot', 'saju'].includes(original.category) && env?.[original.category.toUpperCase() + '_CONSUMER_FACTS_V1'] === 'true' });
  if (!calculated?.ok || calculated.context?.availableSystems?.length !== 1 || calculated.context.availableSystems[0] !== original.category) throw Object.assign(Error('계산 근거를 확인하지 못했어요.'), { accessStatus: 422 });
  const shinsalFacts = original.category === 'saju' ? selectShinsalFacts(env, 'guardian') : null;
  // 승인 판정 주문의 타고난 성향 근거. 시작할 때 컨텍스트에 줄째 저장해 재시도와 재개가 같은 줄을 읽는다.
  const authority = calculated.context.saju?.sajuAuthority;
  const traitLines = authority ? natalTraitLines(env, 'guardian', { authority }) : [];
  return { input: original, context: traitLines.length ? { ...calculated.context, traitLines } : calculated.context, prompt: '', minBodyChars: GUARDIAN_FORTUNE_RESULT_LENGTH.min,
    tasks: [{ id: 'answer', prompt: '', minChars: GUARDIAN_FORTUNE_RESULT_LENGTH.min }], ...(shinsalFacts ? { shinsalFacts } : {}) };
}

// Paid conversation turns use the same existing private execution collection as
// reports. Free conversations retain their own usage and generation contract.
export async function deliverGuardianPaid({ env, input, userId, requestId, resolvePaidAccess, resumeOnly = false, readOnly = false,
  contextBuilder = buildGuardianFortuneContext, generator = generateGuardianFortuneWithConfiguredLLM, contextOptions = {} }) {
  if (!userId) return null;
  try {
    await connectDb(env);
    // Promotion also pins the pre-checkout date/context before the route adds
    // today's targetDate. It never consumes a free slot or another purchase.
    const draft = requestId && !readOnly ? await ServiceExecutionTransaction.findOne({ userId, featureKey, status: 'awaiting_payment', 'metadata.paidIntent.requestId': requestId }).lean() : null;
    if (draft) {
      const { promotePaidIntentForPurchase } = await import('./paid-narrative-intent.js');
      const result = await promotePaidIntentForPurchase(env, { userId, featureKey, requestId });
      if (!['promoted', 'execution_exists', 'not_found', 'unpaid'].includes(result.outcome)) return unavailable(requestId);
    }
    // An unpaid input draft is never a result and cannot shadow a prior turn.
    const found = await ServiceExecutionTransaction.findOne({ userId, featureKey, 'metadata.paidNarrative': { $exists: true }, ...(requestId ? { executionKey: executionId(userId, requestId) } : {}) }).sort({ createdAt: -1 }).lean();
    if (resumeOnly && !found) return null;
    if (readOnly && !found) return { ok: false, status: 404, error: 'RESULT_NOT_FOUND' };
    if (!found?.metadata?.paidNarrative?.parts?.answer && String(env.NODE_ENV).toLowerCase() !== 'test' && !shouldUseRealGuardianFortuneLLM({ env, userId })) {
      return { ...unavailable(requestId), error: 'LLM_NOT_CONFIGURED', retryable: false, message: '상담 생성 연결을 확인하고 있어요. 기존 결제 내역을 보존했습니다.' };
    }
    const body = found ? { resumeResultId: found.executionKey } : { ...input, requestId };
    const response = await runPaidNarrativeDelivery(new Request('https://internal.invalid/api/fortune/guardian/generate' + (readOnly ? '?resultId=' + encodeURIComponent(found.executionKey) : ''), { method: readOnly ? 'GET' : 'POST' }), env, { userId }, body, {
      ...guardianNarrativeAdapter(env, userId, generator), featureKey,
      verify: async original => {
        const proof = await resolvePaidAccess({ userId, requestId: original.requestId });
        if (!proof?.ok) throw Object.assign(Error('결제 내역을 확인하지 못했어요.'), { accessStatus: proof?.degraded ? 503 : 403 });
        return { transactionId: proof.transactionId || proof.sourceTransactionId, passRefund: proof.passRefund };
      },
      seed: original => seedGuardianPaidNarrative(env, original, userId, contextBuilder, contextOptions),
    });
    const payload = await response.json();
    if (response.status === 202) return { ...payload, ok: false, status: 202, error: 'DELIVERY_PENDING', message: payload.retryable === false ? '상담 생성을 완료하지 못했어요. 기존 결제 내역을 기준으로 확인이 필요합니다.' : '같은 상담의 저장된 답변을 이어서 확인하고 있어요.', paymentRetainedForRetry: true };
    return { ...payload, status: response.status, ...(response.status >= 400 ? { error: payload.reason || payload.code } : {}) };
  } catch (error) {
    if (error.accessStatus) return { ok: false, status: error.accessStatus, error: error.accessStatus === 403 ? 'PAYMENT_REVOKED' : 'PAID_ACCESS_VERIFY_RETRYABLE', message: error.message, requestId, retryable: error.accessStatus === 503 };
    return unavailable(requestId);
  }
}

const parseAnswer = body => { try { return JSON.parse(body); } catch { return null; } };

// The route and the server resume task share produce and render. The request id
// comes from the stored turn so a resumed call logs the original request.
export function guardianNarrativeAdapter(env, userId, generator = generateGuardianFortuneWithConfiguredLLM) {
  return {
    reportType: 'guardianPaidTurn',
    // Parts are JSON strings. Length is the answer's visible text, and a draft is
    // a candidate only with every visible field and both lists present. A body the
    // producer marked as a length draft was short as the model wrote it; the
    // normalized CTA fallback reason must not lift it over the floor.
    measureBody: body => {
      const answer = parseAnswer(body);
      if (!answer || typeof answer !== 'object') return 0;
      const length = countGuardianFortuneVisibleTextLength(answer);
      return answer.lengthDraft ? Math.min(length, GUARDIAN_FORTUNE_RESULT_LENGTH.min - 1) : length;
    },
    completeBody: body => hasUsableGuardianFortuneResult(parseAnswer(body)),
    produce: async (task, state) => {
      // Development stays mock-only. Production must never silently sell a
      // mock or deterministic fallback as a completed paid LLM consultation.
      if (String(env.NODE_ENV).toLowerCase() !== 'test' && !shouldUseRealGuardianFortuneLLM({ env, userId })) return null;
      // Records seeded before the draft contract (minChars 1) keep the producer's
      // short-answer rejection: their total floor cannot hold a short draft back.
      for (const system of state.context?.availableSystems || []) {
        if (state.context.factSnapshotProtocol === 'engine-facts-v1' && !state.context[system]?.engineFacts) throw new Error('ENGINE_FACT_SNAPSHOT_REQUIRED');
        if (state.context[system]?.engineFacts) readEngineFactSnapshot(state.context[system].engineFacts, { system });
      }
      const drafts = task.minChars >= GUARDIAN_FORTUNE_RESULT_LENGTH.min;
      const generated = await generator({ input: state.input, context: state.context, env, requestId: state.body.requestId, userId, generationSource: 'paid', singleAttempt: true,
        ...(drafts ? { acceptShortDraft: true, repairDraft: state.drafts?.[task.id] || '' } : {}), ...(state.shinsalFacts ? { shinsalFacts: state.shinsalFacts } : {}) });
      if (!generated?.result || generated.usedFallback || generated.isMock || generated.deliverable === false) return null;
      return { evidenceHash: state.evidenceHash, body: JSON.stringify(generated.lengthDraft ? { ...generated.result, lengthDraft: true } : generated.result) };
    },
    render: state => ({ result: state.parts.answer ? (({ lengthDraft, ...answer }) => answer)(JSON.parse(state.parts.answer)) : null, generationSource: 'paid', requestId: state.body.requestId, resumeInputs: state.input,
      ...(state.context?.availableSystems?.some(system => state.context[system]?.engineFacts) ? { engineFacts: Object.fromEntries(state.context.availableSystems.filter(system => state.context[system]?.engineFacts).map(system => [system, state.context[system].engineFacts])) } : {}) }),
  };
}
