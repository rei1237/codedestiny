const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const { connectLifeBookSajuAuthority, readSajuAuthority, lifeBookPillars } = require('../../worker/lib/saju-authority-consumer.js');
const { webcrypto } = require('node:crypto');
const { supportRecoveryGenerationOptions, assertSupportRecoveryPreserved, supportRecoveryPartHash } = require('../../worker/lib/support-recovery-budget.js');
const { consultationRefundResponse, consultationRefundState } = require('../../worker/lib/consultation-refund-state.js');
const { retryableFailureMeta, publicRetryState, reopenRetryableConsultation, markRetryableRefundDue } = require('../../worker/lib/paid-delivery-stuck.js');
const { runWithAiLocale, getAmbientAiLocale, storedAiLocale } = require('../../worker/lib/ai-locale-context.js');
const { toAiLocale, AI_OUTPUT_LOCALES } = require('../../lib/i18n/ai-locale.js');
// 다시 시도 우선: 실패는 retryable 로 열리고 환불 예약(refundEligibleAt)은 없다.
const retryOpen = doc => doc?.status === 'generation_failed' && Boolean(doc.llmMeta?.retryable?.refundAt) && doc.llmMeta?.refundEligibleAt === undefined;
const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
const get = (value, key) => key.split('.').reduce((at, part) => at?.[part], value);
function set(value, key, data) {
  const parts = key.split('.'); const last = parts.pop();
  for (const part of parts) value = value[part] ||= {};
  value[last] = clone(data);
}
function matches(doc, filter) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === '$or') return value.some(row => matches(doc, row));
    if (key === '$and') return value.every(row => matches(doc, row));
    const actual = get(doc, key);
    if (value && typeof value === 'object' && '$in' in value) return value.$in.includes(actual);
    if (value && typeof value === 'object' && '$lt' in value) return actual < value.$lt;
    if (value && typeof value === 'object' && '$exists' in value) return (actual !== undefined) === value.$exists;
    if (value === null) return actual == null;
    return String(actual) === String(value);
  });
}
function load(ctx, file, names) {
  Object.assign(ctx, require('../../worker/lib/ggul-native-delivery.js'), require('../../worker/lib/ggul-prepared-delivery.js'));
  const ast = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  for (const name of names) {
    const fn = ast.statements.find(row => ts.isFunctionDeclaration(row) && row.name?.text === name);
    assert.ok(fn, name); vm.runInContext(fn.getText(ast).replace(/^export /, ''), ctx);
  }
}

function fixture(accessType = 'pass', env = {}) {
  let doc = null, calls = [], fault = null, owner = 'owner', permitted = true, applyLost = false, applyDenied = false, charges = 0, refunds = 0;
  let tick = 0;
  const chain = value => ({ lean: async () => clone(value), select: () => chain(value), sort: () => chain(value) });
  const model = {
    findOne: filter => chain(doc && matches(doc, filter) ? doc : null),
    create: async seed => { if (doc) throw Object.assign(new Error('duplicate'), { code: 11000 }); doc = clone(seed); return clone(doc); },
    findOneAndUpdate: (filter, update) => ({ lean: async () => {
      const tag = update.$set?.status || (Object.keys(update.$set || {}).some(key => key.startsWith('llmMeta.sections.')) ? 'checkpoint' : 'lease');
      if (fault === tag) { fault = null; return null; }
      if (!doc || !matches(doc, filter)) return null;
      for (const [key, value] of Object.entries(update.$inc || {})) set(doc, key, (get(doc, key) || 0) + value);
      for (const [key, value] of Object.entries(update.$set || {})) set(doc, key, value);
      return clone(doc);
    } }),
    updateOne: async (filter, update) => { if (!doc || !matches(doc, filter)) return { modifiedCount: 0 }; for (const [key, value] of Object.entries(update.$set || {})) set(doc, key, value); return { modifiedCount: 1 }; },
  };
  const plan = Array.from({ length: 15 }, (_, i) => ({ id: `section${i}`, kind: 'chapter', evidenceRefs: [], targetChars: 2600 }));
  const ctx = vm.createContext({ ...require('../../worker/lib/consultation-answer-contract.js'), ...require('../../worker/lib/life-book-counsel.js'), ...require('../../worker/lib/signature-counsel.js'), ...require('../../worker/lib/trait-profile/index.js'), ...require('../../worker/lib/engine-rollout.js'), buildShinsalFactsBlock: require('../../lib/saju/shinsal-facts-block.mjs').buildShinsalFactsBlock, runWithAiLocale, getAmbientAiLocale, storedAiLocale, toAiLocale, URL, Request, Response, Headers, Date, JSON, Map, crypto: webcrypto,
    fetch: async () => { throw new Error('EXTERNAL_FETCH_BLOCKED'); },
    clean: (v, max = 100000) => String(v || '').trim().slice(0, max), randomToken: () => String(++tick),
    readJson: request => request.json(), json: (body, init) => new Response(JSON.stringify(body), init),
    logLifeBookAi() {}, logLifeBookAction() {}, safeLogPayload: () => ({}), buildProviderLogContext: () => ({}),
    safeGeminiFailure: error => ({ status: error.status || null, providerCode: error.providerCode || '', retryable: error.retryable !== false, message: 'Provider request failed.' }),
    getPricing: () => ({}), getConsultationOrderName: () => '인생의 책', getConsultationFeatureKey: () => 'life-book-ai',
    getOptionalUserFromRequest: async () => ({ userId: owner }), connectDb: async () => {},
    PAID_FEATURE_ACCESS_USER_PROJECTION: {}, BILLING_SNAPSHOT_USER_PROJECTION: {},
    readIdempotencyKey: (request, body) => body.idempotencyKey || request.headers.get('idempotency-key'),
    // 증빙 claim 은 billing-evidence-claim.test.js 가 따로 검증한다 — 여기서는 통과로 둔다.
    claimRequestBillingEvidence: async () => ({ ok: true, skipped: true }), releaseRequestBillingEvidence: async () => ({ released: 0 }), evidenceClaimErrorBody: result => result,
    reserveSupportRecoveryAttempt: async () => {},
    supportRecoveryGenerationOptions, assertSupportRecoveryPreserved,
    consultationRefundResponse, consultationRefundState, retryableFailureMeta, publicRetryState, reopenRetryableConsultation, markRetryableRefundDue, User: {}, Payment: {}, PaidExecutionRecord: {}, PointHistory: {}, MonthlyCreditLedger: {},
    isStoredPaidResultRevoked: async () => false,
    settleLifeBookFailureRefund: async () => { assert.equal(doc.status, 'generation_failed'); assert.equal(doc.llmMeta.lockedAt, null); refunds++; return { ok: true, refundStatus: 'refunded' }; },
    normalizeConsultationInput: body => ({ ok: true, inputHash: body.inputHash || 'same-input', input: { birthInfo: { name: 'mock' }, consultationType: 'lifeBook', topic: '일생' } }),
    resolveStartAccess: async () => ({ ok: permitted, accessType, paymentId: 'original-receipt' }),
    calculateLifeBookAiSaju: () => ({ dayMaster: '壬' }), isLifeFortuneInput: () => false,
    connectLifeBookSajuAuthority, readSajuAuthority, lifeBookPillars,
    loginRequired: () => new Response('', { status: 401 }), invalidInput: (_message, status = 422) => new Response('', { status }),
    paymentVerifyFailed: () => new Response('', { status: 402 }), serverError: () => new Response('server', { status: 500 }),
    MESSAGES: { llmFailed: 'failed' }, startLocks: new Map(), SECTION_LOCK_TTL_MS: 90000,
    MAX_GENERATION_WAVES: 8, LIFE_BOOK_SECTION_PLAN_VERSION: 2, LIFE_FORTUNE_SECTION_PLAN_VERSION: 3, SECTION_BATCH_SIZE: 4, SECTION_CONCURRENCY: 4, LIFE_BOOK_MAX_SECTION_ATTEMPTS: 3, LIFE_BOOK_LENGTH_BOOST_MAX: 2,
    publicSession: row => ({ ok: true, sessionId: row.id, status: row.status, saved: row.status === 'completed', messages: row.messages }),
    restoreAccessBeforeGenerationFailure: async () => { refunds++; return true; },
    applyUsageOnce: async ({ idempotencyKey }) => {
      assert.equal(doc.status, 'delivery_pending'); assert.equal(idempotencyKey, 'original-paid-request');
      assert.equal(Object.keys(doc.llmMeta.sections).length, 15);
      if (applyDenied) { applyDenied = false; throw Object.assign(new Error('limit'), { code: 'MONTHLY_PASS_LIMIT_EXCEEDED' }); }
      if (!doc.usageAppliedAt) { charges++; doc.usageAppliedAt = 'applied'; }
      if (applyLost) { applyLost = false; throw new Error('lost apply reply'); }
    },
    nativeTossContext: () => null, bindNativeTossRequest: () => {},
    normalizeConsultAccessType: value => value, PASS_SETTLEMENT_DENIAL_CODES: new Set(['MONTHLY_PASS_LIMIT_EXCEEDED', 'PAYMENT_REQUIRED', 'PRICE_EXCEEDS_PASS_LIMIT']), console: { warn() {}, error() {}, log() {} },
    nativeLifeBookStoredState: async () => clone(doc),
    LifeBookAiConsultation: model,
    buildSectionPlan: () => plan, buildSectionDigest: () => '', buildSectionPrompt: () => 'mock', pickSajuSlice: v => v,
    createLlmCacheStore: () => null,
    lifeBookSectionValid: () => true, hasRepeatedReportPassage: () => false, hasForbiddenResultTerms: () => false, dropRepeatedReportSentences: text => text,
    countPaidReportBodyChars: text => String(text || '').replace(/\s/g, '').length,
    sectionBodyChars: (_section, body) => body?.content?.replace(/\s/g, '').length || 0,
    generateSectionOnce: async (_env, section) => {
      calls.push(section.id);
      return { ok: true, body: { content: `${section.id} 저장된 해설` }, chars: 2600, provider: 'mock', model: 'mock', error: '' };
    },
    assembleReport: (_input, _plan, sections) => ({ chapters: Object.values(sections).map(row => row.body) }),
    // 완전성 판정 정본은 life-book-ai.sections.test.js 가 검증한다. 여기서는 15조각 본문이 모두 있으면 완성으로 본다.
    isLifeBookComplete: report => Array.isArray(report?.chapters) && report.chapters.length === 15 && report.chapters.every(body => Boolean(String(body?.content || '').trim())),
    LIFE_FORTUNE_CHAPTER_TITLES: [],
    getLifeBookReportQualityIssues: () => [], mapIssuesToSections: () => ({ targets: [] }),
    reportTotalContentChars: () => 25000, extractTitle: () => 'mock report', extractKeywords: () => [],
  });
  load(ctx, 'worker/lib/result-storage.js', ['resultStorageUnavailable', 'resultStorageFailurePayload']);
  load(ctx, 'worker/lib/late-usage-settlement.js', ['lateUsageSettlementFailure', 'usageSettlementSetFields', 'lateAccessDenialSettlement']);
  load(ctx, 'worker/routes/life-book-ai.js', ['handleStart', 'runWithConcurrency', 'reserveProviderCallOnce', 'releaseSectionLock', 'saveLifeBookState', 'finishLifeBookDelivery', 'lifeBookLengthOptions', 'isLifeBookLengthOnlyIssue', 'lifeBookLengthBoostTarget', 'generationWaveCap', 'buildPriorHalfExcerpt', 'isLifeBookSoftIssue', 'scrubLifeBookSectionResult', 'lifeBookDeliveryResponse', 'dropPriorHalfRepeats', 'lifeBookRetryMeta', 'lifeBookRetryPayload', 'lifeBookHeldClaimFields', 'lifeBookRepairTargets', 'lifeBookRetryReset', 'handleRetry', 'handleRefundRequest', 'repairLifeBookSectionResult', 'splitLifeBookSentences', 'dropForbiddenSentences', 'lifeBookFallbackList', 'lifeBookFrameFallback', 'toStringList', 'lifeBookShinsalBlock', 'lifeBookCounselFacts']);
  const post = (body = {}) => ctx.handleStart(new Request('https://mock.test/api/life-book-ai/generate', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'idempotency-key': 'original-paid-request' }, body: JSON.stringify(body),
  }), env);
  return { ctx, post, get doc() { return doc; }, get calls() { return calls; }, get charges() { return charges; }, get refunds() { return refunds; },
    fault: value => { fault = value; }, permitted: value => { permitted = value; }, owner: value => { owner = value; }, loseApply: () => { applyLost = true; }, denyApply: () => { applyDenied = true; } };
}

test('새 기록만 마스터 직접 상담 판(4)으로 시작하고, 끄거나 이어 쓰는 기록은 앞 판으로 간다', async () => {
  const { calculateLifeBookAiSaju } = require('../../worker/lib/life-book-ai-saju.js');
  const raw = calculateLifeBookAiSaju({ birthDate: '1988-05-15', birthTime: '08:30', gender: 'male', calendarType: 'solar' });
  for (const [env, version] of [[{ SAJU_GYEOKGUK_AUTHORITY_V2: 'true' }, 4], [{ SAJU_GYEOKGUK_AUTHORITY_V2: 'true', SIGNATURE_COUNSEL_ENABLED: 'false' }, 2], [{ SAJU_GYEOKGUK_AUTHORITY_V2: 'false' }, 2]]) {
    const f = fixture('pass', env), seen = [], original = f.ctx.buildSectionPlan;
    f.ctx.calculateLifeBookAiSaju = () => clone(raw);
    f.ctx.buildSectionPlan = (input, options) => { seen.push(options?.version); return original(input, options); };
    await f.post();
    assert.equal(seen[0], version);
    env.SAJU_GYEOKGUK_AUTHORITY_V2 = 'true'; seen.length = 0;
    await f.post({ sessionId: f.doc.id });
    assert.ok(seen.every((value) => value !== 4), '이어 쓰는 기록에 새 판을 고르지 않는다');
  }
});

for (const accessType of ['pass', 'subscription', 'paid']) test(`${accessType}: approved authority survives concurrent start, payment return, OFF resume and completed reread`, async () => {
  const { calculateLifeBookAiSaju } = require('../../worker/lib/life-book-ai-saju.js');
  const env = { SAJU_GYEOKGUK_AUTHORITY_V2: 'true' }, f = fixture(accessType, env);
  const raw = calculateLifeBookAiSaju({ birthDate: '1988-05-15', birthTime: '08:30', gender: 'male', calendarType: 'solar' });
  f.ctx.calculateLifeBookAiSaju = () => clone(raw);
  const seen = [];
  f.ctx.buildSectionPrompt = (_input, facts) => { seen.push(clone(facts.sajuAuthority)); return 'mock authority prompt'; };
  await Promise.all(Array.from({ length: 8 }, () => f.post()));
  const pinned = clone(f.doc.llmMeta.factSnapshot.sajuAuthority);
  assert.ok(pinned.digest);
  env.SAJU_GYEOKGUK_AUTHORITY_V2 = 'false';
  f.ctx.calculateLifeBookAiSaju = () => { throw Error('MUST_NOT_RECALCULATE'); };
  for (let i = 0; i < 10 && f.doc.status !== 'completed'; i++) await f.post({ sessionId: f.doc.id });
  assert.equal(f.doc.status, 'completed');
  assert.equal(f.charges, 1);
  assert.equal(f.calls.length, 15);
  assert.equal(new Set(f.calls).size, 15);
  assert.ok(seen.length >= 15);
  for (const facts of seen) assert.deepEqual(facts, pinned);
  assert.deepEqual(f.doc.sajuResult.sajuAuthority, pinned);
  const saved = JSON.stringify(f.doc), calls = f.calls.length;
  await f.post({ sessionId: f.doc.id });
  assert.equal(JSON.stringify(f.doc), saved);
  assert.equal(f.calls.length, calls);
  assert.equal(f.refunds, 0);
});

test('existing life-book without authority remains legacy when flag becomes ON', async () => {
  const env = {}, f = fixture('paid', env);
  await f.post();
  const snapshot = clone(f.doc.llmMeta.factSnapshot);
  env.SAJU_GYEOKGUK_AUTHORITY_V2 = 'true';
  for (let i = 0; i < 10 && f.doc.status !== 'completed'; i++) await f.post({ sessionId: f.doc.id });
  assert.equal(f.doc.status, 'completed');
  assert.deepEqual(f.doc.llmMeta.factSnapshot, snapshot);
  assert.equal(f.doc.llmMeta.factSnapshot.sajuAuthority, undefined);
});
for (const accessType of ['pass', 'subscription', 'paid']) test(`${accessType}: 브라우저 종료 뒤 서버가 저장된 상담만 이어 완성하고 재열람은 재생성·중복 차감하지 않는다`, async () => {
  const f = fixture(accessType);
  await f.post();
  load(f.ctx, 'worker/routes/life-book-ai.js', ['resumeConsultationOnServer']);
  for (let wave = 0; wave < 20 && f.doc.status !== 'completed'; wave++) {
    const response = await f.ctx.resumeConsultationOnServer({}, { id: f.doc.id, userId: f.doc.userId });
    assert.ok([200, 202].includes(response.status), await response.text());
  }
  assert.equal(f.doc.status, 'completed');
  const calls = f.calls;
  const consumed = f.charges;
  assert.equal(consumed, 1);
  const again = await f.ctx.resumeConsultationOnServer({}, { id: f.doc.id, userId: f.doc.userId });
  assert.equal(again.status, 200);
  assert.equal(f.calls, calls);
  assert.equal(f.charges, consumed);
  assert.equal(f.refunds, 0);
});

// L1(2026-11-20): 결정적 거부는 같은 공급자의 남은 시도를 건너뛰고 마지막 시도(보조 공급자 폴백 허용) 1회 뒤에 실패한다.
test('life book deterministic provider rejection skips to the final fallback attempt once, then stops before other chapters', async () => {
  const f = fixture(); let calls = 0; const seen = [];
  f.ctx.SECTION_BATCH_SIZE = 1; f.ctx.SECTION_CONCURRENCY = 1;
  f.ctx.generateSectionOnce = async (_env, _section, _prompt, options) => { calls++; seen.push(options.finalProviderAttempt); return { ok: false, body: null, error: 'LLM_INPUT_TOKEN_COUNT_UNAVAILABLE',
    failure: { code: 'LLM_INPUT_TOKEN_COUNT_UNAVAILABLE', status: 400, providerCode: 'GEMINI_API_KEY_INVALID', retryable: false, message: 'Provider request failed.' } }; };
  assert.equal((await f.post()).status, 202);
  assert.notEqual(f.doc.status, 'generation_failed');
  assert.equal(f.doc.llmMeta.sections.section0.skippedProviderFailure, 'LLM_INPUT_TOKEN_COUNT_UNAVAILABLE');
  assert.equal((await f.post()).status, 503);
  assert.equal(f.doc.status, 'generation_failed');
  assert.equal(f.doc.generationError.providerCode, 'GEMINI_API_KEY_INVALID');
  assert.equal(Object.keys(f.doc.llmMeta.sections).length, 1);
  assert.equal(calls, 2); assert.deepEqual(seen, [false, true]);
});

test('L1: a deterministic rejection recovered by the final fallback attempt still completes the book', async () => {
  const f = fixture(); const base = f.ctx.generateSectionOnce;
  f.ctx.generateSectionOnce = async (env, section, prompt, options) => section.id === 'section3' && !options.finalProviderAttempt
    ? { ok: false, body: null, error: 'LLM_PROVIDER_UNAVAILABLE', failure: { code: 'LLM_PROVIDER_UNAVAILABLE', status: 403, providerCode: 'GEMINI_PERMISSION_DENIED', retryable: false, message: 'Provider request failed.' } }
    : base(env, section, prompt, options);
  for (let i = 0; i < 40 && !['completed', 'generation_failed'].includes(f.doc?.status); i++) await f.post();
  assert.equal(f.doc.status, 'completed'); assert.equal(f.charges, 1); assert.equal(f.refunds, 0);
  assert.equal(f.calls.filter(id => id === 'section3').length, 1);
});

test('L1: the last attempt drops the 1.25x length boost and repairs empty summary/advice instead of rejecting', async () => {
  const f = fixture(); const targets = []; const lastFlags = [];
  f.ctx.LIFE_BOOK_MAX_SECTION_ATTEMPTS = 3;
  f.ctx.lifeBookSectionValid = (section, body, _input, opts = {}) => section.id !== 'section2' || Boolean(opts.lastChance && body?.summary && body?.advice?.length);
  const base = f.ctx.generateSectionOnce;
  f.ctx.generateSectionOnce = async (env, section, prompt, options) => {
    if (section.id !== 'section2') return base(env, section, prompt, options);
    targets.push(section.targetChars); lastFlags.push(options.lastChance);
    return { ok: true, body: { content: '첫 문장입니다. 둘째 문장입니다.\n\n마지막 문단의 조언입니다.', summary: '', advice: [] }, chars: 2600, provider: 'mock', model: 'mock', error: '' };
  };
  for (let i = 0; i < 40 && !['completed', 'generation_failed'].includes(f.doc?.status); i++) {
    const row = f.doc?.llmMeta?.sections?.section2;
    if (row && !row.ok) row.needsRepair = true; // 재시도마다 분량 보강 대상으로 표시
    await f.post();
  }
  assert.equal(f.doc.status, 'completed'); assert.equal(f.refunds, 0);
  assert.deepEqual(lastFlags, [false, false, true]);
  assert.deepEqual(targets, [2600, 3250, 2600]);
  assert.equal(f.doc.llmMeta.sections.section2.body.summary, '첫 문장입니다.');
  assert.ok(f.doc.llmMeta.sections.section2.body.advice.length >= 1);
});

test('life book transient provider failure keeps the same chapter within its existing retry limit, then opens a free retry', async () => {
  const f = fixture(); let calls = 0;
  f.ctx.SECTION_BATCH_SIZE = 1; f.ctx.SECTION_CONCURRENCY = 1; f.ctx.LIFE_BOOK_MAX_SECTION_ATTEMPTS = 2;
  f.ctx.generateSectionOnce = async () => { calls++; return { ok: false, body: null, error: 'LLM_INPUT_TOKEN_COUNT_UNAVAILABLE',
    failure: { code: 'LLM_INPUT_TOKEN_COUNT_UNAVAILABLE', status: 503, providerCode: 'GEMINI_UNAVAILABLE', retryable: true, message: 'Provider request failed.' } }; };
  assert.equal((await f.post()).status, 503); assert.equal(f.doc.status, 'partial');
  assert.equal((await f.post()).status, 503); assert.equal(f.doc.status, 'generation_failed');
  assert.equal(Object.keys(f.doc.llmMeta.sections).length, 1);
  assert.equal(calls, 2); assert.ok(retryOpen(f.doc)); assert.equal(f.refunds, 0);
});

// 2026-11-18 Gemini 우선: 섹션의 마지막 시도만 보조 모델(Workers AI) 폴백을 허용한다.
test('life book lets only the final section attempt fall back to the auxiliary model', async () => {
  const f = fixture(); const seen = [];
  f.ctx.SECTION_BATCH_SIZE = 1; f.ctx.SECTION_CONCURRENCY = 1; f.ctx.LIFE_BOOK_MAX_SECTION_ATTEMPTS = 2;
  f.ctx.generateSectionOnce = async (_env, _section, _prompt, options) => { seen.push(options.finalProviderAttempt); return { ok: false, body: null, error: 'LLM_PROVIDER_UNAVAILABLE',
    failure: { code: 'LLM_PROVIDER_UNAVAILABLE', status: 503, providerCode: 'GEMINI_UNAVAILABLE', retryable: true, message: 'Provider request failed.' } }; };
  await f.post(); await f.post();
  assert.deepEqual(seen, [false, true]);
});

test('life book section call forwards finalProviderAttempt to the provider wrapper', async () => {
  const f = fixture(); const seen = [];
  Object.assign(f.ctx, {
    appendExpertPersona: async () => '', buildSystemPrompt: () => '', jsonSchemaFromExample: () => ({}), buildSectionSchema: () => ({}),
    tokensRequiredForChars: () => 1000, resolveSectionTimeoutMs: () => 52000, isStagingLlmMockEnabled: () => false,
    callGeminiText: async (_env, _prompt, supplied) => { seen.push(supplied.finalProviderAttempt); return { ok: false, error: 'LLM_PROVIDER_UNAVAILABLE', retryable: true }; },
  });
  load(f.ctx, 'worker/routes/life-book-ai.js', ['generateSectionOnce']);
  const section = { kind: 'chapter', targetChars: 2600, maxOutputTokens: 7000, minChars: 2000 };
  await f.ctx.generateSectionOnce({}, section, 'fixture', { finalProviderAttempt: false });
  await f.ctx.generateSectionOnce({}, section, 'fixture', { finalProviderAttempt: true });
  assert.deepEqual(seen, [false, true]);
});

const approvedSupportRecovery = () => ({ active: true, approvedProvider: 'gemini', approvedModel: 'gemini-2.5-flash', maxOutputTokens: 12000 });

test('life book support recovery passes only approved provider options and caps output before calling the wrapper', async () => {
  const f = fixture(); let options;
  Object.assign(f.ctx, {
    appendExpertPersona: async () => '', buildSystemPrompt: () => '', jsonSchemaFromExample: () => ({}), buildSectionSchema: () => ({}),
    tokensRequiredForChars: () => 18000, resolveSectionTimeoutMs: () => 52000, isStagingLlmMockEnabled: () => false,
    callGeminiText: async (_env, _prompt, supplied) => { options = supplied; return { ok: false, error: 'LLM_PROVIDER_UNAVAILABLE', retryable: false }; },
  });
  load(f.ctx, 'worker/routes/life-book-ai.js', ['generateSectionOnce']);
  await f.ctx.generateSectionOnce({}, { kind: 'chapter', targetChars: 2600, maxOutputTokens: 7000, minChars: 2000 }, 'fixture', { supportRecovery: approvedSupportRecovery() });
  assert.equal(options.model, 'gemini-2.5-flash');
  assert.equal(options.maxOutputTokens, 12000);
  assert.equal(options.maxProviderAttempts, 1);
  assert.equal(options.fallbackToWorkersAI, false);
  options = null;
  await assert.rejects(f.ctx.generateSectionOnce({}, {}, 'fixture', { supportRecovery: { ...approvedSupportRecovery(), approvedModel: 'gemini-2.5-pro' } }), error => error.code === 'SUPPORT_RECOVERY_SCOPE_INVALID');
  assert.equal(options, null);
});

test('life book support recovery excludes preserved chapters from pending and repair targets', async () => {
  const f = fixture(); await f.post();
  const original = clone(f.doc.llmMeta.sections.section0.body);
  f.doc.llmMeta.supportRecovery = { ...approvedSupportRecovery(), preserved: { section0: supportRecoveryPartHash(original) } };
  f.doc.llmMeta.sections.section0.needsRepair = true;
  f.calls.length = 0;
  f.ctx.getLifeBookReportQualityIssues = () => ['chapter_count_mismatch'];
  f.ctx.mapIssuesToSections = () => ({ targets: ['section0'] });
  await f.post();
  assert.ok(!f.calls.includes('section0'));
  assert.equal(supportRecoveryPartHash(f.doc.llmMeta.sections.section0.body), supportRecoveryPartHash(original));
});

for (const state of ['pending', 'refunded', 'manual_review']) test(`life book ${state} refund blocks resume and result delivery`, async () => {
  const f = fixture(); await f.post(); const calls = f.calls.length;
  f.doc.status = 'completed'; f.doc.llmMeta.deliveryRefund = { status: state };
  assert.equal((await f.post({ resumeSessionId: f.doc.id })).status, state === 'refunded' ? 403 : 409);
  load(f.ctx, 'worker/routes/life-book-ai.js', ['handleResult']);
  const result = await f.ctx.handleResult(new Request(`https://fixture.invalid/api/life-book-ai/result?sessionId=${f.doc.id}`), {});
  assert.equal(result.status, state === 'refunded' ? 403 : 409);
  assert.equal((await result.json()).refundStatus, state);
  assert.equal(f.calls.length, calls);
});

test('life book terminal support failure closes its approved job before settlement and keeps cleanup retryable', async () => {
  const f = fixture(); await f.post(); let settled = 0;
  f.doc.llmMeta.supportRecovery = { ...approvedSupportRecovery(), refundApproved: false };
  f.ctx.generateSectionOnce = async () => ({ ok: false, body: null, failure: { status: 400, retryable: false, message: 'Provider rejected.' } });
  f.ctx.settleLifeBookFailureRefund = async () => {
    settled++;
    assert.equal(f.doc.status, 'generation_failed'); assert.equal(f.doc.llmMeta.lockedAt, null);
    assert.ok(f.doc.llmMeta.refundEligibleAt);
    assert.equal(f.doc.llmMeta.supportRecovery.active, false);
    assert.ok(f.doc.llmMeta.supportRecovery.finishedAt);
    return { ok: false, refundStatus: '', reason: 'REFUND_NOT_AUTHORIZED', retryable: false };
  };
  assert.equal((await f.post()).status, 503); assert.equal(settled, 1);
  assert.equal(f.refunds, 0);
});

test('a completed life book remains readable after its support job closes', async () => {
  const f = fixture(); await f.post();
  while (f.doc.status !== 'completed') await f.post({ resumeSessionId: f.doc.id });
  const calls = f.calls.length;
  f.doc.llmMeta.supportRecovery = { active: false, finishedAt: new Date().toISOString() };
  assert.equal((await f.post({ resumeSessionId: f.doc.id })).status, 200);
  load(f.ctx, 'worker/routes/life-book-ai.js', ['handleResult']);
  assert.equal((await f.ctx.handleResult(new Request(`https://fixture.invalid/api/life-book-ai/result?sessionId=${f.doc.id}`), {})).status, 200);
  assert.equal(f.calls.length, calls);
});

for (const accessType of ['pass', 'subscription', 'paid']) {
  test(`${accessType}: 다음 웨이브가 저장된 네 장을 재생성하지 않고 15섹션을 완료한다`, async () => {
    const f = fixture(accessType);
    for (let i = 0; i < 4; i++) {
      const response = await f.post(i ? { resumeSessionId: f.doc.id } : {});
      assert.equal(response.status, i === 3 ? 200 : 202, await response.text());
      assert.equal(f.calls.length, Math.min(15, (i + 1) * 4));
      assert.equal(f.charges, i === 3 ? 1 : 0);
    }
    assert.equal(new Set(f.calls).size, 15); assert.equal(f.refunds, 0);
    assert.equal((await f.post()).status, 200); assert.equal(f.charges, 1);
  });
  test(`${accessType}: 최종 저장 null 후 저장된 결과 재사용·추가 차감 없음`, async () => {
    const f = fixture(accessType); for (let i = 0; i < 3; i++) await f.post();
    f.fault('completed'); const failed = await f.post();
    assert.equal(failed.status, 503); assert.equal((await failed.json()).reason, 'RESULT_STORAGE_UNAVAILABLE');
    assert.equal(f.doc.status, 'delivery_pending'); assert.equal(f.refunds, 0);
    assert.equal((await f.post({ resumeSessionId: f.doc.id })).status, 200);
    assert.equal(f.calls.length, 15); assert.equal(f.charges, 1);
  });
}
test('차감 응답 유실은 저장된 본문을 유지하고 같은 멱등키로 확인한다', async () => {
  const f = fixture(); for (let i = 0; i < 3; i++) await f.post(); f.loseApply();
  assert.equal((await f.post()).status, 503); assert.equal(f.doc.status, 'delivery_pending');
  assert.equal((await f.post()).status, 200); assert.equal(f.charges, 1); assert.equal(f.calls.length, 15); assert.equal(f.refunds, 0);
});
test('늦은 이용권 차감이 한도로 거절돼도 저장된 본문을 완료로 전달하고 미차감을 표시한다', async () => {
  const f = fixture(); for (let i = 0; i < 3; i++) await f.post(); f.denyApply();
  assert.equal((await f.post()).status, 200); assert.equal(f.doc.status, 'completed');
  assert.equal(f.doc.llmMeta.usageSettlement, 'failed'); assert.equal(f.doc.llmMeta.usageSettlementReason, 'MONTHLY_PASS_LIMIT_EXCEEDED');
  assert.equal(f.charges, 0); assert.equal(f.calls.length, 15); assert.equal(f.refunds, 0);
});
// 전달 직전 재확인을 실제 판정 경로(resolveStartAccess → resolveServerAccess)로 돌려 이용권 한도 소진 402 를 만든다.
function denyPassByLimit(f, { refundedPass = null, withdrawn = false, revokedEvidence = false } = {}) {
  const ctx = f.ctx;
  Object.assign(ctx, {
    getAcceptedFeatureKeys: () => ['life-book-ai'], collectBillingEvidenceIds: () => [], objectIdLike: () => false,
    paymentEvidenceClauses: ids => ids.map(id => ({ requestId: id })), pointHistoryEvidenceClauses: ids => ids.map(id => ({ 'metadata.requestId': id })),
    withMongoRetry: (_env, run) => run(), resolveBillingGateAccess: async () => ({ ok: false }),
    loadBillingUser: async () => ({ _id: 'owner', role: 'user' }), getPricing: () => ({ coinPrice: 300 }), isAdmin: () => false,
    findPaidPayment: async () => null, mapPaidDecision: () => null,
    resolveFeatureAccessPolicy: () => ({ allowed: false, reason: 'MONTHLY_PASS_LIMIT_EXCEEDED' }),
    canAccessPaidFeature: async () => ({ allowed: false, reason: 'MONTHLY_PASS_LIMIT_EXCEEDED' }),
    PaidExecutionRecord: { findOne: () => ({ lean: async () => null }) }, MonthlyCreditLedger: { findOne: () => ({ lean: async () => null }) },
    PointHistory: { findOne: () => ({ lean: async () => (revokedEvidence ? { id: 'refunded-use' } : null) }) },
    Payment: { findOne: filter => ({ lean: async () => (filter.paymentType === 'membership_pass' ? refundedPass : null) }) },
    User: { findOne: () => ({ select: () => ({ lean: async () => ({ _id: 'owner', status: withdrawn ? 'withdrawn' : 'active' }) }) }) },
  });
  load(ctx, 'worker/routes/life-book-ai.js', ['resolveStartAccess', 'resolveServerAccess']);
}
test('본문 완성 직후 재확인이 이용권 한도 소진으로 402 여도 완료로 전달하고 미정산을 표시한다', async () => {
  const f = fixture(); for (let i = 0; i < 3; i++) await f.post();
  // 요청 시작 확인은 통과하고, 마지막 웨이브 동안 한도가 소진돼 완료 직전 재확인만 402 가 된다.
  denyPassByLimit(f); const realAccess = f.ctx.resolveStartAccess; let checks = 0;
  f.ctx.resolveStartAccess = args => (checks++ === 0 ? { ok: true, accessType: 'pass', paymentId: 'original-receipt' } : realAccess(args));
  const response = await f.post(); assert.equal(checks, 2);
  assert.equal(response.status, 200); assert.equal(f.doc.status, 'completed');
  assert.equal(f.doc.llmMeta.usageSettlement, 'failed'); assert.equal(f.doc.llmMeta.usageSettlementReason, 'PAYMENT_REQUIRED');
  assert.equal(f.charges, 0); assert.equal(f.refunds, 0); assert.equal(f.calls.length, 15);
});
test('delivery_pending 재개 요청의 재확인이 이용권 한도 소진으로 402 여도 저장 본문을 완료로 전달한다', async () => {
  const f = fixture(); for (let i = 0; i < 3; i++) await f.post();
  f.fault('completed'); assert.equal((await f.post()).status, 503); assert.equal(f.doc.status, 'delivery_pending');
  denyPassByLimit(f);
  const response = await f.post({ resumeSessionId: f.doc.id });
  assert.equal(response.status, 200); assert.equal(f.doc.status, 'completed');
  assert.equal(f.doc.llmMeta.usageSettlement, 'failed'); assert.equal(f.calls.length, 15); assert.equal(f.refunds, 0);
});
for (const [label, denial] of [
  ['상담 시작 뒤 이용권 주문 환불', { refundedPass: { merchantUid: 'pass-order', status: 'refunded' } }],
  ['회원 탈퇴', { withdrawn: true }],
  ['이 상담의 이용권 사용 환불 증빙', { revokedEvidence: true }],
]) test(`${label}이면 재확인 402 를 전달로 바꾸지 않는다`, async () => {
  const f = fixture(); for (let i = 0; i < 3; i++) await f.post();
  f.fault('completed'); assert.equal((await f.post()).status, 503);
  denyPassByLimit(f, denial);
  assert.equal((await f.post({ resumeSessionId: f.doc.id })).status, 402);
  assert.equal(f.doc.status, 'delivery_pending'); assert.equal(f.doc.llmMeta.usageSettlement, undefined);
});
for (const accessType of ['paid', 'subscription']) test(`${accessType} 시작 상담은 재확인 402 를 전달로 바꾸지 않는다`, async () => {
  const f = fixture(accessType); for (let i = 0; i < 3; i++) await f.post();
  f.fault('completed'); assert.equal((await f.post()).status, 503);
  denyPassByLimit(f);
  assert.equal((await f.post({ resumeSessionId: f.doc.id })).status, 402); assert.equal(f.doc.status, 'delivery_pending');
});
test('체크포인트 저장 null은 실패 환불 없이 503, 성공한 다른 섹션은 보존한다', async () => {
  const f = fixture(); f.fault('checkpoint');
  const response = await f.post(); assert.equal(response.status, 503);
  assert.equal((await response.json()).reason, 'RESULT_STORAGE_UNAVAILABLE');
  assert.equal(f.refunds, 0); assert.equal(f.calls.length, 3);
  await f.post(); assert.equal(new Set(f.calls).size, f.calls.length);
});
test('서로 다른 아이솔레이트의 중복 요청도 DB 잠금으로 네 섹션만 생성한다', async () => {
  const f = fixture(); await f.post(); f.calls.length = 0;
  const first = f.post(); f.ctx.startLocks = new Map(); const second = f.post();
  const responses = await Promise.all([first, second]);
  assert.ok(responses.every(row => [202, 409].includes(row.status))); assert.equal(f.calls.length, 4);
});
test('원래 요청 변경·계정 변경·취소된 증빙은 재생성 없이 거부한다', async () => {
  const f = fixture(); await f.post();
  assert.equal((await f.post({ inputHash: 'changed' })).status, 409);
  f.owner('other'); assert.equal((await f.post({ resumeSessionId: f.doc.id })).status, 404);
  f.owner('owner'); f.permitted(false); assert.equal((await f.post({ resumeSessionId: f.doc.id })).status, 402);
  assert.equal(f.calls.length, 4);
});

for (const revokedIndex of [0, 1, 2]) test(`실제 증빙 판정: 취소/환불 저장소 ${revokedIndex + 1}은 토큰이나 이용권으로 우회할 수 없다`, async () => {
  const f = fixture(); const ctx = f.ctx;
  Object.assign(ctx, {
    verifyAccessToken: async () => ({ userId: 'owner', idempotencyKey: 'original-paid-request', inputHash: 'same-input', featureKey: 'life-book-ai' }),
    getAcceptedFeatureKeys: () => ['life-book-ai'], LEGACY_LIFE_FORTUNE_FEATURE_KEY: 'legacy',
    collectBillingEvidenceIds: () => ['receipt'], objectIdLike: () => false,
    paymentEvidenceClauses: ids => ids.map(id => ({ requestId: id })), pointHistoryEvidenceClauses: ids => ids.map(id => ({ 'metadata.requestId': id })),
    resolveBillingGateAccess: async () => { throw new Error('REVOKED_EVIDENCE_MUST_STOP'); },
    loadBillingUser: async () => { throw new Error('REVOKED_EVIDENCE_MUST_STOP'); },
  });
  ['PaidExecutionRecord', 'Payment', 'PointHistory'].forEach((name, i) => { ctx[name] = { findOne: () => ({ lean: async () => i === revokedIndex ? { id: 'revoked' } : null }) }; });
  load(ctx, 'worker/routes/life-book-ai.js', ['resolveStartAccess']);
  const outcome = await ctx.resolveStartAccess({ request: new Request('https://mock.test'), env: {}, auth: { userId: 'owner' }, body: { accessToken: 'old-token' },
    normalized: { inputHash: 'same-input', input: {} }, idempotencyKey: 'original-paid-request' });
  assert.equal(outcome.ok, false);
});
test('요청 사이 실행 제한으로 중단된 경우 완료 섹션은 그대로 다음 요청에서 진행한다', async () => {
  const f = fixture(); await f.post();
  f.doc.status = 'generating'; f.doc.llmMeta.lockedAt = new Date(Date.now() - 100000).toISOString(); f.doc.llmMeta.lockToken = 'lost-isolate';
  assert.equal((await f.post({ resumeSessionId: f.doc.id })).status, 202);
  assert.equal(f.calls.length, 8); assert.equal(new Set(f.calls).size, 8); assert.equal(f.refunds, 0);
});
test('실제 클라이언트 생성 루프는 재개 ID를 재사용하고 완료 전 결제 복구 정보를 지우지 않는다', async () => {
  const file = 'app/life-book-ai/LifeBookAiClient.tsx';
  const ast = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let callback;
  function visit(node) { if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'runGeneration') callback = node.initializer.arguments[0]; ts.forEachChild(node, visit); }
  visit(ast); assert.ok(callback);
  const requests = [], moves = [], retryRef = { current: { receipt: 'saved' } };
  const ctx = vm.createContext({ document: { hidden: false }, captureDeliveryScope: () => () => true,
    MAX_GENERATE_WAVES: 12, setStatus() {}, releasePaidFeatureGate() {}, setNotice() {}, setError() {}, setWaveProgress() {},
    // 완성까지 도는 루프는 토스 표면(또는 FLOW_V2 off)의 계약이다. 웹 FLOW_V2 의 첫 응답 뒤 이동은 아래 테스트가 본다.
    FLOW_V2: false, paymentSurface: 'toss',
    retryRef, goToResult: id => moves.push(id), FAILURE_COPY: {},
    runGenerateWave: async (payload, key, access) => {
      assert.ok(retryRef.current);
      requests.push({ payload, key, access });
      return { status: requests.length === 4 ? 'completed' : 'generating', httpStatus: requests.length === 4 ? 200 : 202, data: { sessionId: 'server-session' } };
    },
  });
  vm.runInContext(ts.transpileModule(`globalThis.run = ${callback.getText(ast)}`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, ctx);
  assert.equal(await ctx.run({ birth: 'original' }, 'original-paid-request', { receipt: 'paid' }), true);
  assert.equal(requests.length, 4);
  for (const row of requests.slice(1)) { assert.equal(row.payload.resumeSessionId, 'server-session'); assert.equal(row.key, 'original-paid-request'); assert.deepEqual(Object.keys(row.access), []); }
  assert.equal(retryRef.current, null); assert.deepEqual(moves, ['original-paid-request']);
});

test('FLOW_V2 웹: 첫 응답으로 상담이 만들어지면 완성을 기다리지 않고 결과 화면(pending)으로 가고 결제 복구 정보는 남긴다', async () => {
  const file = 'app/life-book-ai/LifeBookAiClient.tsx';
  const ast = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let callback;
  function visit(node) { if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'runGeneration') callback = node.initializer.arguments[0]; ts.forEachChild(node, visit); }
  visit(ast); assert.ok(callback);
  const requests = [], moves = [], outcomes = [], retryRef = { current: { receipt: 'saved' } };
  const ctx = vm.createContext({ document: { hidden: false }, captureDeliveryScope: () => () => true,
    MAX_GENERATE_WAVES: 12, setStatus() {}, releasePaidFeatureGate() {}, setNotice() {}, setError() {}, setWaveProgress() {},
    FLOW_V2: true, paymentSurface: 'web', RESUME_KIND: 'life-book', reportPaidResumeOutcome: (...args) => outcomes.push(args),
    retryRef, goToResult: (id, pending) => moves.push([id, pending]), FAILURE_COPY: {},
    runGenerateWave: async (payload, key, access) => {
      requests.push({ payload, key, access });
      return { status: 'generating', httpStatus: 202, data: { sessionId: 'server-session' } };
    },
  });
  vm.runInContext(ts.transpileModule(`globalThis.run = ${callback.getText(ast)}`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, ctx);
  assert.equal(await ctx.run({ birth: 'original' }, 'original-paid-request', { receipt: 'paid' }), false);
  assert.equal(requests.length, 1);
  assert.deepEqual(moves, [['original-paid-request', true]]);
  assert.deepEqual(outcomes, [['life-book', 'retrying', 'original-paid-request']]);
  assert.deepEqual(retryRef.current, { receipt: 'saved' });
});

// 8행(인생 총운) 고유 분기: 위 테스트들은 전부 isLifeFortuneInput 을 false 로 고정 스텁해 이 게이트를 한 번도 타지 않는다.
// 총운은 사주 결과가 구조적으로 불완전하면(대운·용신 등 근거 부족) LLM 생성 전에 결제를 되돌려야 한다(REASON_COPY.SAJU_CALCULATION_FAILED).
function completeLifeFortuneSaju() {
  return {
    yearPillar: '갑자', monthPillar: '을축', dayPillar: '병인', hourPillar: '정묘', dayMaster: '丙',
    pillarDetails: { year: {}, month: {}, day: {} }, fiveElements: {}, tenGods: {},
    tenGodsByPillar: { month: { stemTenGod: '정관' } }, seasonalBalance: { monthBranch: '축' },
    natalInteractions: {}, relationSummary: { mainPattern: 'mock' }, fortuneFacts: { readingBase: { dayMaster: '丙' } },
    interpretationPlan: Array.from({ length: 10 }, (_, i) => ({ title: `chapter${i}` })),
    majorLuck: { available: true, cycles: Array.from({ length: 10 }, (_, i) => ({ index: i })) },
    yearlyLuck: Array.from({ length: 5 }, (_, i) => ({ year: 2026 + i })),
    calculationMeta: { available: true },
  };
}
test('총운: 사주 결과가 구조적으로 불완전하면 생성 전에 환불하고, 완전하면 생성에 들어간다', async () => {
  const f = fixture();
  Object.assign(f.ctx, {
    normalizeConsultationInput: body => ({ ok: true, inputHash: body.inputHash || 'same-input',
      input: { birthInfo: { name: 'mock', birthTimeUnknown: false }, consultationType: 'lifeFortune', topic: '총운' } }),
  });
  load(f.ctx, 'worker/routes/life-book-ai.js', ['isLifeFortuneInput', 'hasRequiredLifeFortuneSaju']);

  f.ctx.calculateLifeBookAiSaju = () => ({ ...completeLifeFortuneSaju(), majorLuck: { available: true, cycles: [] } });
  const blocked = await f.post();
  const blockedBody = await blocked.json();
  assert.equal(blocked.status, 422, JSON.stringify(blockedBody));
  assert.equal(blockedBody.reason, 'SAJU_CALCULATION_FAILED');
  assert.equal(f.refunds, 1);
  assert.equal(f.calls.length, 0, '생성 전 차단이므로 LLM 섹션 호출이 없어야 한다');
  assert.equal(f.doc, null, '실패한 시도는 문서를 남기지 않는다(재시도가 새 시도로 취급됨)');

  f.ctx.calculateLifeBookAiSaju = () => completeLifeFortuneSaju();
  const passed = await f.post();
  assert.equal(passed.status, 202, await passed.text());
  assert.equal(f.calls.length, 4);
  assert.equal(f.refunds, 1, '완전한 사주는 추가 환불을 유발하지 않는다');
});

for (const repair of ['shorter', 'invalid']) test(`life book ${repair} length repair keeps the saved draft`, async () => {
  const f = fixture(); await f.post();
  const prior = clone(f.doc.llmMeta.sections.section0);
  f.doc.llmMeta.sections.section0.needsRepair = true;
  f.doc.llmMeta.sections.section0.repairKind = 'length';
  const base = f.ctx.generateSectionOnce;
  f.ctx.generateSectionOnce = async (...args) => args[1].id === 'section0'
    ? { ok: repair !== 'invalid', body: { content: '짧음' }, chars: 2, error: 'fixture' } : base(...args);
  await f.post();
  assert.equal(f.doc.llmMeta.sections.section0.body.content, prior.body.content);
  assert.equal(f.doc.llmMeta.sections.section0.needsRepair, false);
  assert.equal(f.doc.llmMeta.sections.section0.attempts, 1);
  for (let i = 0; i < 5 && f.doc.status !== 'completed'; i++) await f.post();
  assert.equal(f.doc.status, 'completed'); assert.equal(f.refunds, 0);
});

test('a failed repair keeps a structurally valid saved chapter when another chapter has a repetition issue', async () => {
  const f = fixture(); await f.post();
  const prior = clone(f.doc.llmMeta.sections.section0);
  f.doc.llmMeta.sections.section0.needsRepair = true;
  f.ctx.hasRepeatedReportPassage = () => true;
  f.ctx.generateSectionOnce = async () => ({ ok: false, body: null, chars: 0, error: 'fixture unavailable' });
  await f.post();
  assert.equal(f.doc.llmMeta.sections.section0.body.content, prior.body.content);
  assert.equal(f.doc.llmMeta.sections.section0.ok, true);
});
test('life book reserved length repair resumes without calling that section again', async () => {
  const f = fixture(); await f.post();
  Object.assign(f.doc.llmMeta.sections.section0, { needsRepair: true, repairKind: 'length', lengthRepair: true, attempts: 2 });
  f.calls.length = 0;
  for (let i = 0; i < 5 && f.doc.status !== 'completed'; i++) await f.post();
  assert.equal(f.doc.status, 'completed'); assert.ok(!f.calls.includes('section0'));
  assert.equal(f.doc.llmMeta.sections.section0.attempts, 2);
});

for (const locale of AI_OUTPUT_LOCALES) test(`${locale}: resumes in the purchased language after the UI changes`, async () => {
  const f = fixture();
  const languages = [];
  const original = f.ctx.generateSectionOnce;
  f.ctx.generateSectionOnce = (...args) => { languages.push(getAmbientAiLocale()); return original(...args); };
  await runWithAiLocale(locale, () => f.post({ locale }));
  for (let wave = 0; wave < 20 && f.doc.status !== 'completed'; wave++) {
    await runWithAiLocale(locale === 'en' ? 'ja' : 'en', () => f.post({ locale: 'en' }));
  }
  assert.equal(f.doc.status, 'completed');
  assert.ok(languages.length > 0);
  assert.ok(languages.every(value => value === locale), languages.join(','));
  const count = languages.length;
  await runWithAiLocale('ko', () => f.post());
  assert.equal(languages.length, count);
});

test('Toss original life-book waves use one bound order, saved chapters, recovery and revocation checks', async () => {
  const { build } = require('esbuild');
  const path = require('node:path'), Module = require('node:module');
  const f = fixture('paid');
  const auth = {_id:'identity',ownerId:'owner',userId:'owner',revision:1,userKey:'123',environment:'SANDBOX'};
  const product = {approved:true,nativeService:'life-book',sku:'offline-life',featureKey:'life-book-ai-consultation',productId:'native:life-book:life-book-ai-consultation',approvedPriceKRW:6000,priceEvidence:'offline fixture'};
  const input = {idempotencyKey:'original-paid-request',inputHash:'same-input',topic:'일생'};
  const order = {orderId:'01900000-1111-7111-8111-000000000042',sku:product.sku,status:'PURCHASED',purchaserMatched:true};
  const state = {rows:[],purchases:[],catalog:[product],order,identity:true};
  const chain = value => ({lean:async()=>value,sort(){return this;},limit(){return this;}});
  state.models = {
    TossNativeConsultation:{findOne:q=>chain(state.rows.find(r=>matches(r,q))||null),find:q=>chain(state.rows.filter(r=>matches(r,q))),
      findOneAndUpdate:(q,u)=>{let row=state.rows.find(r=>matches(r,q));if(!row){row={...q,...u.$setOnInsert,createdAt:new Date(Date.now()-600000)};state.rows.push(row);}return chain(row);},
      updateOne:async(q,u)=>{const row=state.rows.find(r=>matches(r,q));if(row)Object.assign(row,u.$set);}},
    TossPurchase:{findOne:q=>chain(state.purchases.find(r=>matches(r,q))||null)},
    TossIdentity:{findOne:()=>chain(state.identity?auth:null)},
  };
  state.transaction=async fn=>fn({assertIdentity:async()=>assert.ok(state.identity),purchase:async id=>state.purchases.find(r=>r._id===id),insertPurchase:async r=>state.purchases.push(r),nativeIntent:async id=>state.rows.find(r=>r._id===id),fundNativeIntent:async(id,owner,orderId)=>Object.assign(state.rows.find(r=>r._id===id),{orderId,status:'paid'}),assignPurchase:async(id,requestId)=>Object.assign(state.purchases.find(r=>r._id===id),{requestId})});
  state.stored=async(_env,userId,id)=>f.doc&&f.doc.userId===userId&&[f.doc.id,f.doc.idempotencyKey].includes(id)?clone(f.doc):null;
  state.handle=async(request,env)=>{
    assert.equal(request.headers.get('Authorization'),null);assert.equal(request.headers.get('Cookie'),null);
    if(state.stopBeforeCheckpoint){state.bootstrapInput=await request.json();return Response.json({ok:false},{status:503});}
    try{return new URL(request.url).pathname.endsWith('/result')?await f.ctx.handleResult(request,env):await f.ctx.handleStart(request,env);}
    catch(error){return Response.json({reason:error.code},{status:error.status||500});}
  };
  globalThis.__lifeNative = state;
  const root = process.cwd();
  const stubs={
    'lib/toss-release.mjs':'export const NEW_PURCHASES_AVAILABLE=true;',
    'worker/lib/db.js':'export const withMongoRetry=async(e,f)=>f();',
    'worker/toss/models.js':'export const {TossNativeConsultation,TossPurchase,TossIdentity}=globalThis.__lifeNative.models;',
    'worker/toss/catalog.js':'export const assertUniqueApprovedSaleSkus=()=>{};export const APPROVED_TOSS_NATIVE_PRODUCTS=globalThis.__lifeNative.catalog;',
    'worker/toss/partner.js':'export const lookupOrder=async()=>globalThis.__lifeNative.order;',
    'worker/toss/purchases.js':'export const purchaseStore={transaction:globalThis.__lifeNative.transaction};export const recordTossRefund=async()=>{};',
    'worker/toss/crypto.js':`import {createHash} from 'node:crypto';export const hash=async x=>createHash('sha256').update(x).digest('hex');export const unseal=async()=> '123';`,
    'worker/lib/billing-feature-registry.js':'export const getBillingFeaturePricing=()=>({pricing:{amountKRW:6000}});',
    'worker/routes/fortune-tea-house.js':'export const nativeTeaContract=()=>{};export const nativeTeaStoredState=()=>{};export const handleFortuneTeaHouseRoutes=()=>{};',
    'worker/toss/native-fusion.js':'export const nativeFusionLibraryItem=()=>{};',
    'worker/toss/native-love-secret.js':'export const nativeLoveSecretLibraryItem=()=>{};',
    'worker/toss/native-neo.js':'export const nativeNeoLibraryItem=()=>{};',
    'worker/routes/life-book-ai.js':`const s=globalThis.__lifeNative;
      export const nativeLifeBookContract=input=>({requestId:input.idempotencyKey,resultId:input.idempotencyKey,featureKey:'life-book-ai-consultation',inputHash:input.inputHash,pricing:{amountKRW:6000}});
      export const nativeLifeBookStoredState=s.stored,handleLifeBookAiRoutes=s.handle;`,
  };
  const bundle=await build({stdin:{contents:"export * from './worker/toss/native-life-book.js';export * from './worker/toss/native-context.js';export * from './worker/toss/native-consultation.js';",resolveDir:root},bundle:true,platform:'node',format:'cjs',write:false,plugins:[{name:'offline',setup(b){b.onLoad({filter:/\.(mjs|js)$/},args=>{const contents=stubs[path.relative(root,args.path).replaceAll('\\','/')];if(contents)return {contents,loader:'js'};});}}]});
  const loaded=new Module(path.join(root,'native-life-book-test.cjs'));loaded.paths=Module._nodeModulePaths(root);loaded._compile(bundle.outputFiles[0].text,loaded.id);const api=loaded.exports;
  f.ctx.nativeTossContext=api.nativeTossContext;f.ctx.bindNativeTossRequest=api.bindNativeTossRequest;
  f.ctx.getOptionalUserFromRequest=async request=>{const native=api.nativeTossContext(request);assert.ok(native,'no web auth fallback');return native.auth;};
  f.ctx.getConsultationFeatureKey=()=>product.featureKey;
  f.ctx.readIdempotencyKey=(_r,body)=>body.idempotencyKey||body.requestId;
  f.ctx.withMongoRetry=async(_e,fn)=>fn();
  f.ctx.Payment={updateOne:()=>{throw Error('WEB_PAYMENT_FORBIDDEN');}};
  f.ctx.normalizeConsultAccessType=x=>x;
  f.ctx.claimRequestBillingEvidence=()=>{throw Error('WEB_CLAIM_FORBIDDEN');};
  f.ctx.releaseRequestBillingEvidence=()=>{throw Error('WEB_RELEASE_FORBIDDEN');};
  f.ctx.isStoredPaidResultRevoked=()=>{throw Error('WEB_REVOCATION_FORBIDDEN');};
  load(f.ctx,'worker/routes/life-book-ai.js',['resolveStartAccess','applyUsageOnce','handleResult']);
  const call=(suffix,body,who=auth)=>api.handleNativeLifeBook(new Request('https://example.invalid'+suffix,{method:body?'POST':'GET',headers:{Authorization:'forbidden',Cookie:'forbidden'},...(body?{body:JSON.stringify(body)}:{})}),{},who,suffix.split('?')[0]);
  const prepared=await api.prepareNativeLifeBook({},auth,input);
  assert.equal((await call('/generate',input)).status,402);
  await assert.rejects(api.prepareNativeLifeBook({},auth,{...input,inputHash:'changed'}),/REQUEST_INPUT_MISMATCH/);
  const args={store:{transaction:state.transaction},auth,order,product,requestId:prepared.id};
  await api.grantNativeOrder(args);await api.grantNativeOrder(args);assert.equal(state.purchases.length,1);
  state.catalog.length=0;
  state.stopBeforeCheckpoint=true;
  const boot=await api.bootstrapNativeLifeBookOrders({TOSS_RELEASE_READY:'true'},{now:Date.now(),deadline:Date.now()+240000});
  assert.equal(boot[0].status,503);assert.deepEqual(state.bootstrapInput,input);assert.equal(f.doc,null);
  assert.ok(state.rows[0].recoveryNextAt);state.stopBeforeCheckpoint=false;
  const first=await call('/result');assert.equal(first.status,202);const virtual=(await first.json()).sessionId;
  assert.equal((await call('/generate',{resumeSessionId:virtual,inputHash:'ignored'})).status,202);
  assert.equal(f.doc.accessSource,'toss');assert.equal(f.doc.paymentId,order.orderId);
  for(let i=0;i<10&&f.doc.status!=='completed';i++)assert.ok([200,202].includes((await call('/generate',{resumeSessionId:f.doc.id})).status));
  assert.equal(f.doc.status,'completed');assert.equal(f.calls.length,15);assert.equal(f.charges,0);assert.equal(f.refunds,0);
  assert.ok(f.doc.usageAppliedAt);const saved=clone(f.doc.messages);
  assert.equal((await call('/generate',input)).status,200);
  assert.deepEqual((await (await call('/result?attemptId='+virtual)).json()).messages,saved);assert.equal(f.calls.length,15);
  assert.equal((await call('/generate',{...input,inputHash:'tampered'})).status,409);
  for(const who of [{...auth,ownerId:'other',userId:'other'},{...auth,environment:'DEFAULT'}])assert.notEqual((await call('/result?attemptId='+f.doc.id,null,who)).status,200);
  const recovery=new Request('https://internal.invalid');
  assert.equal(await api.bindNativeLifeBookRecovery(recovery,{TOSS_RELEASE_READY:'true'},f.doc),true);
  state.order={...order,status:'REFUNDED'};
  assert.equal((await call('/result?attemptId='+f.doc.id)).status,409);
  assert.equal((await call('/generate',{resumeSessionId:f.doc.id})).status,409);
  state.order=order;state.identity=false;assert.equal((await call('/result?attemptId='+f.doc.id)).status,401);
  assert.equal(f.calls.length,15);
  delete globalThis.__lifeNative;
});

test('life book section cut at the token cap retries with the doubled-budget flag and still delivers', async () => {
  const f = fixture(); const flags = [];
  const base = f.ctx.generateSectionOnce;
  f.ctx.generateSectionOnce = async (...args) => {
    if (args[1].id !== 'section0') return base(...args);
    flags.push(args[3].truncatedRetry);
    return flags.length === 1 ? { ok: false, body: null, chars: 0, error: 'SECTION_TRUNCATED' } : base(...args);
  };
  for (let i = 0; i < 8 && f.doc?.status !== 'completed'; i++) await f.post();
  assert.deepEqual(flags, [false, true]);
  assert.equal(f.doc.status, 'completed'); assert.equal(f.refunds, 0);
});

// 2026-11-08 분량 넉넉·비치명화(F9): 분량만 모자란 결과는 보강을 먼저 시도하고, 그래도 짧으면 그대로 배달한다.
function v2ShortFixture(shortIds, boostChars) {
  const f = fixture();
  f.ctx.buildSectionPlan = () => Array.from({ length: 15 }, (_, i) => ({ id: `section${i}`, kind: 'chapter', planVersion: 2, evidenceRefs: [], minChars: 2000, targetChars: 4000 }));
  const boosts = [];
  f.ctx.generateSectionOnce = async (_env, section) => {
    f.calls.push(section.id);
    const repeat = f.calls.filter(id => id === section.id).length > 1;
    if (repeat) boosts.push({ id: section.id, targetChars: section.targetChars });
    const chars = repeat ? boostChars : shortIds.includes(section.id) ? 600 + shortIds.indexOf(section.id) * 100 : 4000;
    return { ok: true, body: { content: '가'.repeat(chars) }, chars, provider: 'mock', model: 'mock', error: '' };
  };
  return { f, boosts };
}

test('F9: V2 short chapters get at most two length boosts, shortest first, then the report is delivered', async () => {
  const { f, boosts } = v2ShortFixture(['section3', 'section7', 'section9'], 4200);
  for (let i = 0; i < 12 && f.doc?.status !== 'completed'; i++) await f.post();
  assert.equal(f.doc.status, 'completed');
  assert.deepEqual(boosts.map(row => row.id), ['section3', 'section7']);
  assert.ok(boosts.every(row => row.targetChars === 5000));
  assert.equal(f.doc.llmMeta.sections.section3.body.content.length, 4200);
  assert.equal(f.doc.llmMeta.sections.section9.body.content.length, 800);
  assert.equal(f.charges, 1); assert.equal(f.refunds, 0);
});

test('F9: a boost that comes back shorter keeps the earlier draft and still delivers', async () => {
  const { f, boosts } = v2ShortFixture(['section3'], 300);
  for (let i = 0; i < 12 && f.doc?.status !== 'completed'; i++) await f.post();
  assert.equal(f.doc.status, 'completed');
  assert.deepEqual(boosts.map(row => row.id), ['section3']);
  assert.equal(f.doc.llmMeta.sections.section3.body.content.length, 600);
  assert.equal(f.charges, 1); assert.equal(f.refunds, 0);
});

test('F9: a V1 plan is never boosted for length', async () => {
  const f = fixture();
  for (let i = 0; i < 12 && f.doc?.status !== 'completed'; i++) await f.post();
  assert.equal(f.doc.status, 'completed'); assert.equal(f.calls.length, 15);
});

test('F9: length-only final issues deliver, structural issues still fail', async () => {
  const ok = fixture();
  ok.ctx.getLifeBookReportQualityIssues = () => ['chapter_3_content_too_short', 'expert_reading_1_content_too_short', 'total_content_too_long'];
  for (let i = 0; i < 12 && ok.doc?.status !== 'completed'; i++) await ok.post();
  assert.equal(ok.doc.status, 'completed'); assert.equal(ok.refunds, 0);
  const bad = fixture();
  bad.ctx.getLifeBookReportQualityIssues = () => ['chapter_3_content_too_short', 'chapter_3_summary_missing'];
  for (let i = 0; i < 12 && !['completed', 'generation_failed'].includes(bad.doc?.status); i++) await bad.post();
  assert.notEqual(bad.doc.status, 'completed');
});

// 2026-11-19 S16: 줄인 전달(저하 배달)은 없다. 필수 조각이 하나라도 끝내 비면 generation_failed, 본문은 내보내지 않는다.
// 2026-11-19 다시 시도 우선(R3): 종결 실패는 즉시 환불하지 않고 생성 + 7일 무료 다시 시도를 연다(환불 0회, refundEligibleAt 없음).
const noDeliveredBody = doc => !(doc.messages || []).some(message => message.role === 'assistant') && doc.llmMeta?.reportJson == null;
function v3Fixture() {
  const f = fixture();
  f.ctx.buildSectionPlan = () => Array.from({ length: 15 }, (_, i) => ({ id: `section${i}`, kind: 'chapter', planVersion: 3, chapterId: `chapter-${Math.floor(i / 2) + 1}`, half: i % 2 ? 'b' : 'a', evidenceRefs: [], minChars: 1200, targetChars: 2200 }));
  return f;
}
const terminalFailure = { ok: false, body: null, error: 'LLM_INPUT_TOKEN_COUNT_UNAVAILABLE',
  failure: { code: 'LLM_INPUT_TOKEN_COUNT_UNAVAILABLE', status: 400, providerCode: 'GEMINI_API_KEY_INVALID', retryable: false, message: 'Provider request failed.' } };

test('S16: V3 structural final issues open a free retry instead of a reduced delivery', async () => {
  const f = v3Fixture();
  f.ctx.getLifeBookReportQualityIssues = () => ['chapter_3_summary_missing'];
  for (let i = 0; i < 40 && !['completed', 'generation_failed'].includes(f.doc?.status); i++) await f.post();
  assert.equal(f.doc.status, 'generation_failed'); assert.ok(noDeliveredBody(f.doc));
  assert.equal(f.charges, 0); assert.equal(f.refunds, 0); assert.ok(retryOpen(f.doc));
});

test('S16: V3 terminal provider failure on one section fails the whole book into a free retry; with no body it still opens the retry', async () => {
  const late = v3Fixture(); const base = late.ctx.generateSectionOnce;
  late.ctx.generateSectionOnce = async (env, section) => section.id === 'section5' ? (late.calls.push(section.id), terminalFailure) : base(env, section);
  for (let i = 0; i < 40 && !['completed', 'generation_failed'].includes(late.doc?.status); i++) await late.post();
  assert.equal(late.doc.status, 'generation_failed'); assert.ok(noDeliveredBody(late.doc));
  assert.equal(late.refunds, 0); assert.equal(late.charges, 0); assert.ok(retryOpen(late.doc));
  // L1: 결정적 거부는 마지막(폴백 허용) 시도 1회를 더 거친 뒤 실패한다.
  assert.equal(late.calls.filter(id => id === 'section5').length, 2);
  const early = v3Fixture();
  early.ctx.generateSectionOnce = async () => terminalFailure;
  for (let i = 0; i < 4 && !['completed', 'generation_failed'].includes(early.doc?.status); i++) await early.post();
  assert.equal(early.doc.status, 'generation_failed'); assert.equal(early.refunds, 0); assert.ok(retryOpen(early.doc));
});

// S16(2026-11-19)이 S3-G 의 축소 배달을 대체한다: 인생의 책(판 2)도 장 하나가 시도를 다 쓰면 전체 실패 + 환불 1회.
function v2Fixture() {
  const f = fixture();
  f.ctx.buildSectionPlan = () => Array.from({ length: 15 }, (_, i) => ({ id: `section${i}`, kind: 'chapter', planVersion: 2, evidenceRefs: [], minChars: 2000, targetChars: 4000 }));
  return f;
}

test('S16: V2 structural final issues open a free retry instead of a reduced delivery', async () => {
  const f = v2Fixture();
  f.ctx.getLifeBookReportQualityIssues = () => ['chapter_3_summary_missing'];
  for (let i = 0; i < 40 && !['completed', 'generation_failed'].includes(f.doc?.status); i++) await f.post();
  assert.equal(f.doc.status, 'generation_failed'); assert.ok(noDeliveredBody(f.doc));
  assert.equal(f.charges, 0); assert.equal(f.refunds, 0); assert.ok(retryOpen(f.doc));
});

test('S16: soft final issues (repetition, evidence, title, length) still deliver the complete book', async () => {
  const f = v2Fixture();
  f.ctx.getLifeBookReportQualityIssues = () => ['duplicate_narrative:4', 'chapter_2_evidence_refs_missing', 'chapter_4_title_mismatch', 'chapter_3_content_too_short'];
  for (let i = 0; i < 40 && !['completed', 'generation_failed'].includes(f.doc?.status); i++) await f.post();
  assert.equal(f.doc.status, 'completed'); assert.equal(f.charges, 1); assert.equal(f.refunds, 0);
  assert.equal(f.doc.llmMeta.degraded, undefined);
});

test('S16: V2 terminal provider failure on one chapter fails the whole book into a free retry; with no body it still opens the retry', async () => {
  const late = v2Fixture(); const base = late.ctx.generateSectionOnce;
  late.ctx.generateSectionOnce = async (env, section) => section.id === 'section5' ? (late.calls.push(section.id), terminalFailure) : base(env, section);
  for (let i = 0; i < 40 && !['completed', 'generation_failed'].includes(late.doc?.status); i++) await late.post();
  assert.equal(late.doc.status, 'generation_failed'); assert.ok(noDeliveredBody(late.doc));
  assert.equal(late.refunds, 0); assert.equal(late.charges, 0); assert.ok(retryOpen(late.doc));
  // L1: 결정적 거부는 마지막(폴백 허용) 시도 1회를 더 거친 뒤 실패한다.
  assert.equal(late.calls.filter(id => id === 'section5').length, 2);
  const early = v2Fixture();
  early.ctx.generateSectionOnce = async () => terminalFailure;
  for (let i = 0; i < 4 && !['completed', 'generation_failed'].includes(early.doc?.status); i++) await early.post();
  assert.equal(early.doc.status, 'generation_failed'); assert.equal(early.refunds, 0); assert.ok(retryOpen(early.doc));
});

test('S16: a chapter that keeps failing transiently retries up to its attempts, never completes, then fails into a free retry', async () => {
  const f = v2Fixture(); const base = f.ctx.generateSectionOnce; f.ctx.LIFE_BOOK_MAX_SECTION_ATTEMPTS = 4;
  const transient = { ok: false, body: null, error: 'LLM_INPUT_TOKEN_COUNT_UNAVAILABLE',
    failure: { code: 'LLM_INPUT_TOKEN_COUNT_UNAVAILABLE', status: 503, providerCode: 'GEMINI_UNAVAILABLE', retryable: true, message: 'Provider request failed.' } };
  f.ctx.generateSectionOnce = async (env, section) => section.id === 'section9' ? (f.calls.push(section.id), transient) : base(env, section);
  const seen = new Set();
  for (let i = 0; i < 40 && !['completed', 'generation_failed'].includes(f.doc?.status); i++) {
    const response = await f.post(); seen.add(f.doc.status);
    if (f.doc.status !== 'generation_failed') assert.ok(noDeliveredBody(f.doc), `no body while ${f.doc.status}`);
    if (response.status === 200) assert.fail('must not deliver while a chapter is missing');
  }
  assert.ok(!seen.has('completed'));
  assert.equal(f.doc.status, 'generation_failed'); assert.ok(noDeliveredBody(f.doc));
  assert.equal(f.refunds, 0); assert.equal(f.charges, 0); assert.ok(retryOpen(f.doc));
  assert.equal(f.calls.filter(id => id === 'section9').length, 4);
  // 실패 확정 뒤 재요청은 환불하지 않고 다시 시도 안내만 돌려준다.
  const again = await f.post(); assert.equal(f.refunds, 0);
  assert.equal((await again.json()).retry?.available, true);
});

test('S16: a section that exhausted its attempts without a provider failure fails the book on the next wave into a free retry', async () => {
  const f = v2Fixture(); await f.post();
  f.doc.llmMeta.sections.section0 = { ...f.doc.llmMeta.sections.section0, ok: false, attempts: 3, failure: null };
  f.calls.length = 0;
  for (let i = 0; i < 10 && !['completed', 'generation_failed'].includes(f.doc?.status); i++) await f.post();
  assert.equal(f.doc.status, 'generation_failed'); assert.equal(f.refunds, 0); assert.equal(f.charges, 0); assert.ok(retryOpen(f.doc));
  assert.ok(!f.calls.includes('section0'));
});

test('S16: a section still invalid on its last attempt fails the book in that same wave even if the assembled report looks full', async () => {
  const f = fixture(); f.ctx.LIFE_BOOK_MAX_SECTION_ATTEMPTS = 4;
  // 조립 스텁은 무효 조각 본문도 장으로 넣는다 — V3 반쪽 결손처럼 리포트만으로는 차 보이는 경우.
  f.ctx.lifeBookSectionValid = section => section?.id !== 'section7';
  for (let i = 0; i < 40 && !['completed', 'generation_failed'].includes(f.doc?.status); i++) await f.post();
  assert.equal(f.doc.status, 'generation_failed'); assert.ok(noDeliveredBody(f.doc));
  assert.equal(f.refunds, 0); assert.equal(f.charges, 0); assert.ok(retryOpen(f.doc));
  assert.equal(f.doc.llmMeta.sections.section7.attempts, 4);
});

// R3 다시 시도: 같은 소유자는 무료로 빠진 장만 다시 쓰고 완성, 차감은 전달 때 1회뿐이다.
test('R3: retry reopens a retryable book, regenerates only the missing chapter, completes with one charge and no refund', async () => {
  const f = v2Fixture(); const base = f.ctx.generateSectionOnce; let broken = true;
  f.ctx.generateSectionOnce = async (env, section) => section.id === 'section5' && broken ? (f.calls.push(section.id), terminalFailure) : base(env, section);
  for (let i = 0; i < 40 && !['completed', 'generation_failed'].includes(f.doc?.status); i++) await f.post();
  assert.ok(retryOpen(f.doc)); assert.ok(noDeliveredBody(f.doc));
  const failedBody = await (await f.post()).json();
  assert.equal(failedBody.refunded, false); assert.equal(failedBody.retry.available, true); assert.ok(failedBody.retry.refundAt);
  const kept = Object.entries(f.doc.llmMeta.sections).filter(([, row]) => row.ok && !row.needsRepair).map(([id]) => id);
  assert.ok(kept.length > 0 && !kept.includes('section5'));
  broken = false; f.calls.length = 0;
  const retry = (sessionId = f.doc.id) => f.ctx.handleRetry(new Request('https://mock.test/api/life-book-ai/retry', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'idempotency-key': 'original-paid-request' }, body: JSON.stringify({ sessionId }) }), {});
  await retry();
  assert.ok(f.calls.includes('section5')); assert.ok(f.calls.every(id => !kept.includes(id)), 'passed chapters are not rewritten');
  for (let i = 0; i < 10 && f.doc.status !== 'completed'; i++) await f.post();
  assert.equal(f.doc.status, 'completed'); assert.equal(f.charges, 1); assert.equal(f.refunds, 0);
  assert.equal(f.doc.llmMeta.retryable.reopens, 1);
});

test('R3: retry is refused for another user and after the refund window, without reopening or refunding', async () => {
  const f = v2Fixture(); f.ctx.generateSectionOnce = async () => terminalFailure;
  for (let i = 0; i < 4 && f.doc?.status !== 'generation_failed'; i++) await f.post();
  assert.ok(retryOpen(f.doc));
  const retry = () => f.ctx.handleRetry(new Request('https://mock.test/api/life-book-ai/retry', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: f.doc.id }) }), {});
  f.owner('stranger');
  assert.equal((await retry()).status, 404); assert.equal(f.doc.status, 'generation_failed');
  f.owner('owner');
  f.doc.llmMeta.retryable.refundAt = new Date(Date.now() - 1000).toISOString();
  const expired = await retry();
  assert.equal(expired.status, 409); assert.equal(f.doc.status, 'generation_failed'); assert.equal(f.refunds, 0);
});

test('R3: a customer refund request marks the retryable book due and settles it', async () => {
  const f = v2Fixture(); f.ctx.generateSectionOnce = async () => terminalFailure;
  for (let i = 0; i < 4 && f.doc?.status !== 'generation_failed'; i++) await f.post();
  const ask = () => f.ctx.handleRefundRequest(new Request('https://mock.test/api/life-book-ai/refund-request', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: f.doc.id }) }), {});
  const first = await ask();
  assert.equal(first.status, 200); const body = await first.json();
  assert.equal(body.ok, true); assert.equal(body.refundStatus, 'refunded');
  assert.equal(f.refunds, 1); assert.ok(f.doc.llmMeta.refundEligibleAt);
  assert.equal(f.doc.llmMeta.retryable.refundReason, 'CUSTOMER_REQUEST');
  // 다시 요청해도 다시 시도는 닫힌 채다(정산은 공용 settle 이 deliveryRefund 로 멱등 처리).
  assert.equal((await ask()).status, 200); assert.equal(f.doc.status, 'generation_failed');
});

test('R3: Toss native, support recovery and deferred usage failures keep the immediate refund instead of a retry window', () => {
  const f = fixture(); const request = new Request('https://mock.test/api/life-book-ai/generate');
  const doc = { createdAt: new Date().toISOString(), llmMeta: {} };
  assert.ok(f.ctx.lifeBookRetryMeta(request, { userId: 'owner' }, doc, 'LLM_ERROR')?.refundAt);
  assert.equal(f.ctx.lifeBookRetryMeta(request, { userId: 'owner', tossNative: true }, doc, 'LLM_ERROR'), null);
  assert.equal(f.ctx.lifeBookRetryMeta(request, { userId: 'owner' }, { ...doc, accessSource: 'toss' }, 'LLM_ERROR'), null);
  assert.equal(f.ctx.lifeBookRetryMeta(request, { userId: 'owner' }, { ...doc, llmMeta: { supportRecovery: { by: 'ops' } } }, 'LLM_ERROR'), null);
  assert.equal(f.ctx.lifeBookRetryMeta(request, { userId: 'owner' }, doc, 'DEFERRED_USAGE_APPLY_FAILED'), null);
  assert.equal(f.ctx.lifeBookRetryMeta(request, { userId: 'owner' }, { ...doc, llmMeta: { refundEligibleAt: new Date().toISOString() } }, 'LLM_ERROR'), null);
});

// 다시 시도 우선: 미완성 본문은 차감·전달하지 않고, 환불 대신 무료 다시 시도(빠진 장)를 연다.
test('S16: a delivery_pending record whose stored report is incomplete holds a free retry instead of completing or refunding', async () => {
  const f = fixture();
  for (let i = 0; i < 10 && f.doc?.status !== 'completed'; i++) await f.post();
  Object.assign(f.doc, { status: 'delivery_pending', usageAppliedAt: undefined });
  f.doc.llmMeta.reportJson = { chapters: [{ content: '한 장만 남은 예전 저하 배달' }] };
  const chargesBefore = f.charges;
  const response = await f.post();
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.ok, false); assert.equal(body.reason, 'LLM_ERROR');
  assert.equal(body.retry?.available, true); assert.equal(body.refundStatus, undefined); assert.ok(!body.reportJson);
  assert.equal(f.doc.status, 'generation_failed'); assert.equal(f.doc.generationError.code, 'LIFE_BOOK_RESULT_INCOMPLETE');
  assert.ok(retryOpen(f.doc));
  assert.equal(f.refunds, 0); assert.equal(f.charges, chargesBefore);
});

test('S16: an incomplete support-recovery delivery still refunds once right away (no retry screen)', async () => {
  const f = fixture();
  for (let i = 0; i < 10 && f.doc?.status !== 'completed'; i++) await f.post();
  Object.assign(f.doc, { status: 'delivery_pending', usageAppliedAt: undefined });
  f.doc.llmMeta.reportJson = { chapters: [{ content: '한 장만 남은 예전 저하 배달' }] };
  f.doc.llmMeta.supportRecovery = { active: true, by: 'ops' };
  const chargesBefore = f.charges;
  const response = await f.post();
  assert.equal(response.status, 503);
  assert.equal(f.doc.status, 'generation_failed'); assert.ok(f.doc.llmMeta.refundEligibleAt);
  assert.equal(f.refunds, 1); assert.equal(f.charges, chargesBefore);
});

test('S16: an in-progress 202 response carries progress only, no report body or messages', async () => {
  const f = fixture();
  load(f.ctx, 'worker/routes/life-book-ai.js', ['publicSession', 'publicSessionFields', 'buildSectionProgress']);
  f.ctx.FEATURE_KEY = 'life-book-ai-consultation';
  const first = await f.post();
  assert.equal(first.status, 202);
  const body = await first.json();
  assert.equal(body.status, 'partial');
  assert.equal(body.reportJson, null); assert.deepEqual(body.messages, []); assert.equal(body.title, '');
  assert.equal(body.progress.total, 15); assert.ok(body.progress.completed > 0 && body.progress.completed < 15);
  assert.ok(body.resumeSessionId); assert.equal(f.doc.llmMeta.reportJson, undefined);
  for (let i = 0; i < 10 && f.doc.status !== 'completed'; i++) await f.post();
  assert.equal(f.doc.status, 'completed');
  const done = await (await f.post()).json();
  assert.equal(done.status, 'completed'); assert.ok(done.reportJson?.chapters?.length === 15);
  assert.ok(done.messages.some(message => message.role === 'assistant' && message.content));
});

// L2: 품질·조립 결손으로 닫힌 책은 모든 장이 ok·시도 소진이라 리셋 대상이 없었다 — 다시 시도가 생성 없이 같은 결손으로 또 실패했다.
// 다시 시도는 결손 책임 장을 실제로 다시 쓰고(캐시 우회) 완성해야 한다.
function qualityTrapFixture(issueFor) {
  const f = fixture();
  f.ctx.buildSectionPlan = () => Array.from({ length: 15 }, (_, i) => ({ id: `section${i}`, kind: 'chapter', index: i, planVersion: 2, evidenceRefs: [], minChars: 2000, targetChars: 4000 }));
  load(f.ctx, 'worker/routes/life-book-ai.js', ['mapIssuesToSections']);
  const state = { retrying: false, healed: false, retryCaches: [] };
  const base = f.ctx.generateSectionOnce;
  f.ctx.generateSectionOnce = async (env, section, prompt, options) => {
    if (state.retrying) { state.retryCaches.push(options?.cache ?? null); if (section.id === 'section2') state.healed = true; }
    return base(env, section, prompt, options);
  };
  f.ctx.getLifeBookReportQualityIssues = () => state.healed ? [] : [issueFor];
  return { f, state };
}
const retryRequest = (f, sessionId = f.doc.id) => f.ctx.handleRetry(new Request('https://mock.test/api/life-book-ai/retry', {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'idempotency-key': 'original-paid-request' }, body: JSON.stringify({ sessionId }) }), {});

for (const issue of ['chapter_3_summary_missing', 'forbidden_terms']) test(`L2: a book held for ${issue} regenerates on retry (cache bypassed) and completes`, async () => {
  const { f, state } = qualityTrapFixture(issue);
  for (let i = 0; i < 80 && !['completed', 'generation_failed'].includes(f.doc?.status); i++) await f.post();
  assert.equal(f.doc.status, 'generation_failed'); assert.ok(retryOpen(f.doc));
  // 모든 장이 통과·시도 소진 상태라도 다시 시도는 최소 한 장을 실제로 다시 쓴다.
  if (issue === 'chapter_3_summary_missing') state.healed = false;
  state.retrying = true; f.calls.length = 0;
  if (issue === 'forbidden_terms') f.ctx.getLifeBookReportQualityIssues = () => f.calls.length ? [] : [issue];
  await retryRequest(f);
  for (let i = 0; i < 10 && !['completed', 'generation_failed'].includes(f.doc.status); i++) await f.post();
  assert.ok(f.calls.length >= 1, 'retry must call the provider at least once');
  if (issue === 'chapter_3_summary_missing') assert.ok(f.calls.includes('section2'));
  assert.ok(f.calls.length < 15, 'retry does not rewrite the whole book');
  assert.equal(f.doc.status, 'completed'); assert.equal(f.charges, 1); assert.equal(f.refunds, 0);
  assert.ok(state.retryCaches.length && state.retryCaches.every(cache => cache === null), 'retry bypasses the LLM cache');
});

test('L2: a reset with no failed or repair-marked row still reopens one chapter for regeneration', () => {
  const f = fixture();
  load(f.ctx, 'worker/routes/life-book-ai.js', ['mapIssuesToSections']);
  const plan = Array.from({ length: 4 }, (_, i) => ({ id: `section${i}`, kind: 'chapter', index: i }));
  const sections = Object.fromEntries(plan.map((row, i) => [row.id, { id: row.id, ok: true, needsRepair: false, attempts: 3, chars: 3000 - i * 10 }]));
  const fromMessage = f.ctx.lifeBookRetryReset({ llmMeta: { plan, sections }, generationError: { message: 'Life book result quality check failed: chapter_2_summary_missing' } });
  assert.deepEqual(Object.entries(fromMessage['llmMeta.sections']).filter(([, row]) => row.needsRepair).map(([id]) => id), ['section1']);
  assert.equal(fromMessage['llmMeta.sections'].section1.attempts, 0);
  const fallback = f.ctx.lifeBookRetryReset({ llmMeta: { plan, sections }, generationError: { message: 'incomplete_report' } });
  assert.deepEqual(Object.entries(fallback['llmMeta.sections']).filter(([, row]) => row.needsRepair).map(([id]) => id), ['section3']);
});

test('L2: an unexpected server error on a held book returns the retry state instead of a dead-end 500', async () => {
  const f = v2Fixture(); f.ctx.generateSectionOnce = async () => terminalFailure;
  for (let i = 0; i < 4 && f.doc?.status !== 'generation_failed'; i++) await f.post();
  assert.ok(retryOpen(f.doc));
  const model = f.ctx.LifeBookAiConsultation; const findOne = model.findOne; let broken = true;
  model.findOne = filter => { if (broken) { broken = false; throw new Error('unexpected read failure'); } return findOne(filter); };
  const response = await f.post();
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.ok, false); assert.equal(body.retry?.available, true); assert.equal(body.retry?.sessionId, f.doc.id); assert.equal(body.refunded, false);
  assert.equal(f.refunds, 0);
  // 보류가 아닌 문서의 알 수 없는 오류는 그대로 500 이다.
  const fresh = fixture(); fresh.ctx.LifeBookAiConsultation.findOne = () => { throw new Error('unexpected read failure'); };
  assert.equal((await fresh.post()).status, 500);
});

// L2: 다시 시도 동안 붙잡아 둔 결제 증빙 claim 은 환불 요청(처음 한 번)·기한 만료(복구 크론이 llmMeta.claimEvidenceIds 로) 때 푼다.
test('L2: a held book records its billing claim and releases it once on the first refund request', async () => {
  const f = v2Fixture(); f.ctx.generateSectionOnce = async () => terminalFailure;
  f.ctx.resolveStartAccess = async () => ({ ok: true, accessType: 'paid', paymentId: 'original-receipt', claimEvidenceId: 'evidence-1' });
  const released = [];
  f.ctx.releaseRequestBillingEvidence = async (_env, args) => { released.push(clone(args)); return { released: 1 }; };
  for (let i = 0; i < 4 && f.doc?.status !== 'generation_failed'; i++) await f.post();
  assert.ok(retryOpen(f.doc)); assert.equal(released.length, 0, 'the retry keeps the claim');
  assert.deepEqual(f.doc.llmMeta.claimEvidenceIds, ['evidence-1']);
  const ask = () => f.ctx.handleRefundRequest(new Request('https://mock.test/api/life-book-ai/refund-request', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: f.doc.id }) }), {});
  assert.equal((await ask()).status, 200);
  assert.deepEqual(released, [{ userId: 'owner', requestId: 'original-paid-request', evidenceIds: ['evidence-1'] }]);
  assert.equal((await ask()).status, 200); assert.equal(released.length, 1, 'idempotent repeats do not release again');
});

// 신살 블록(SAJU_SHINSAL_FACTS_V1 'life-book'): 새 기록만 llmMeta.shinsalFacts 로 고정하고, 핀과 플래그가 모두 맞을 때만 대상 장(0·7·8) 프롬프트에 넘긴다.
// 블록은 저장하지 않고 factSnapshot 으로 프롬프트 때만 만든다 — 이어쓰기·플래그 전환에도 결제·완성 흐름이 같다.
test('life-book shinsal block pins only new records and follows the kill switch through resume', async () => {
  const { calculateLifeBookAiSaju } = require('../../worker/lib/life-book-ai-saju.js');
  const raw = calculateLifeBookAiSaju({ birthDate: '1988-05-15', birthTime: '08:30', gender: 'male', calendarType: 'solar' });
  const plan = Array.from({ length: 15 }, (_, i) => ({ id: `section${i}`, kind: i < 10 ? 'chapter' : 'expert', index: i % 10, evidenceRefs: [], targetChars: 2600 }));
  const run = async (createFlag, resumeFlag) => {
    const env = { SAJU_SHINSAL_FACTS_V1: createFlag }, f = fixture('pass', env), seen = [];
    f.ctx.calculateLifeBookAiSaju = () => clone(raw);
    f.ctx.buildSectionPlan = () => plan;
    f.ctx.buildSectionPrompt = (_input, _slice, section, _digest, options) => { seen.push([section.id, options.shinsalFacts]); return 'mock'; };
    assert.ok(![409, 500].includes((await f.post()).status));
    const created = seen.length;
    env.SAJU_SHINSAL_FACTS_V1 = resumeFlag;
    for (let i = 0; i < 10 && f.doc.status !== 'completed'; i++) assert.ok(![409, 500].includes((await f.post({ sessionId: f.doc.id })).status));
    assert.equal(f.doc.status, 'completed'); assert.equal(f.charges, 1); assert.equal(f.calls.length, 15);
    assert.equal(JSON.stringify(f.doc).includes('[신살 계산값'), false, 'the block is never stored');
    const expected = id => f.ctx.lifeBookShinsalBlock(raw, plan.find(row => row.id === id));
    return { pin: f.doc.llmMeta.shinsalFacts, seen, created, expected };
  };
  const pinned = await run('life-book', 'life-book');
  assert.equal(pinned.pin, 'shinsal-facts-v1');
  assert.deepEqual(pinned.seen.filter(([, block]) => block).map(([id]) => id), ['section0', 'section7', 'section8']);
  for (const [id, block] of pinned.seen) assert.equal(block, pinned.expected(id));
  const legacy = await run('', 'life-book');
  assert.equal(legacy.pin, undefined);
  for (const [, block] of legacy.seen) assert.equal(block, '');
  const killed = await run('true', '');
  assert.equal(killed.pin, 'shinsal-facts-v1');
  assert.ok(killed.seen.slice(0, killed.created).some(([, block]) => block), 'the first wave used the pinned block');
  for (const [, block] of killed.seen.slice(killed.created)) assert.equal(block, '');
  const other = await run('new-year', 'new-year');
  assert.equal(other.pin, undefined);
});
