import { readEngineFactSnapshot } from './engine-fact-snapshot.js';
import { createHash } from 'node:crypto';
import { ServiceExecutionTransaction } from './models.js';
import { connectDb } from './db.js';
import { runPaidNarrativeDelivery } from './paid-narrative-delivery.js';
import { selectShinsalFacts } from './engine-rollout.js';
import { natalTraitLines } from './natal-trait-evidence.js';
import { buildTraitPack, traitPackOn } from './consultation-trait-pack.js';
import { collectTraitProfiles } from './consultation-trait-source.js';
import { buildGuardianFortuneContext } from './guardian-fortune-context.js';
import { generateGuardianFortuneWithConfiguredLLM } from './guardian-fortune-llm.js';
import { shouldUseRealGuardianFortuneLLM } from './guardian-fortune-llm-policy.js';
import { GUARDIAN_FORTUNE_PAID_FEATURE_KEY } from './guardian-fortune-usage.js';
import { countGuardianFortuneVisibleTextLength, hasUsableGuardianFortuneResult } from './guardian-fortune-result.js';
import { GUARDIAN_FORTUNE_RESULT_LENGTH } from './guardian-fortune-runtime-contract.js';
import { GUARDIAN_COUNSEL_VERSION } from './guardian-fortune-prompt.js';

const featureKey = GUARDIAN_FORTUNE_PAID_FEATURE_KEY;
const executionId = (userId, requestId) => 'paid-narrative:' + createHash('sha256').update(JSON.stringify([String(userId), featureKey, requestId])).digest('hex');
const unavailable = requestId => ({ ok: false, status: 503, error: 'RESULT_STORAGE_UNAVAILABLE', message: '저장된 상담을 확인하고 있어요. 같은 상담으로 다시 시도해 주세요.', requestId, retryable: true, paymentRetainedForRetry: true });

// 답 하나가 한 번에 나오므로 필드가 장 구실을 한다. innerState 가 사람을 알아보고, coreReading 은 질문 주제에 맞는 다른 성향으로 연다.
const GUARDIAN_TRAIT_TOPIC = { love: 'love', money_work: 'work', relationship: 'people', mind: 'mind', decision: 'decision', daily: 'decision' };
// 네오의 LLM 상담 본문은 짧고 정돈된 존댓말이다(design-canon 네오 행). 묶음이 채우는 문단도 합니다체로 맞춘다.
// 2026-12-18 2-6c: 반말로 저장했더니 합니다체 본문 한가운데 "여기서 네 버릇 하나가 또 보여."가 끼었다. 이미 시작한 상담은 저장된 묶음을 그대로 쓴다.
// counsel: 2-6c·2-6d 지시문 판(guardian-fortune-prompt.js GUARDIAN_COUNSEL_VERSION). 장면 한 번, '해도 될까' 판단 먼저, 사주 시기의 충·합. 이 값이 없는 저장본은 예전 지시문 그대로다.
const guardianTraitPack = (profiles, { mode, topic }) => {
  const pack = buildTraitPack({ profiles, speech: mode === 'neo' ? 'hamnida' : 'haeyo', chapters: [{ id: 'innerState' }, { id: 'coreReading', topic: GUARDIAN_TRAIT_TOPIC[topic] || 'decision' }] });
  return pack && { ...pack, counsel: GUARDIAN_COUNSEL_VERSION };
};

export async function seedGuardianPaidNarrative(env, original, userId, contextBuilder = buildGuardianFortuneContext, contextOptions = {}) {
  if (String(env.NODE_ENV).toLowerCase() !== 'test' && !shouldUseRealGuardianFortuneLLM({ env, userId })) throw Object.assign(Error('LLM_NOT_CONFIGURED'), { accessStatus: 503 });
  const traits = traitPackOn(env, 'guardian', original.locale) ? collectTraitProfiles() : null;
  const calculated = await contextBuilder(original, { ...contextOptions, ...(traits ? { onTraitSource: traits.onTraitSource } : {}),
    gyeokgukAuthorityV2: original.category === 'saju' && env?.SAJU_GYEOKGUK_AUTHORITY_V2 === 'true',
    calendarAuthorityV2: original.category === 'ziwei' && env?.ZIWEI_CALENDAR_AUTHORITY_V2 === 'true',
    captureEngineFacts: ['ziwei', 'tarot', 'saju'].includes(original.category) && env?.[original.category.toUpperCase() + '_CONSUMER_FACTS_V1'] === 'true' });
  if (!calculated?.ok || calculated.context?.availableSystems?.length !== 1 || calculated.context.availableSystems[0] !== original.category) throw Object.assign(Error('계산 근거를 확인하지 못했어요.'), { accessStatus: 422 });
  const shinsalFacts = original.category === 'saju' ? selectShinsalFacts(env, 'guardian') : null;
  // 새 한국어 상담의 성향 묶음(2판)과 말투. 묶음이 있으면 1판 근거 줄은 쓰지 않는다.
  const traitPack = traits ? guardianTraitPack(traits.profiles(), original) : null;
  // 승인 판정 주문의 타고난 성향 근거. 시작할 때 컨텍스트에 줄째 저장해 재시도와 재개가 같은 줄을 읽는다.
  const authority = calculated.context.saju?.sajuAuthority;
  const traitLines = !traitPack && authority ? natalTraitLines(env, 'guardian', { authority }) : [];
  return { input: original, context: traitPack ? { ...calculated.context, traitPack } : traitLines.length ? { ...calculated.context, traitLines } : calculated.context, prompt: '', minBodyChars: GUARDIAN_FORTUNE_RESULT_LENGTH.min,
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
