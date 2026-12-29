const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const { webcrypto } = require('node:crypto');
const { runWithAiLocale, getAmbientAiLocale, storedAiLocale } = require('../../worker/lib/ai-locale-context.js');
const { toAiLocale, AI_OUTPUT_LOCALES } = require('../../lib/i18n/ai-locale.js');
const { consultationRefundState } = require('../../worker/lib/consultation-refund-state.js');
const { retryableFailureMeta, publicRetryState, reopenRetryableConsultation, markRetryableRefundDue, expireRetryableConsultations } = require('../../worker/lib/paid-delivery-stuck.js');
const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
const get = (value, key) => key.split('.').reduce((at, part) => at?.[part], value);
function set(value, key, data) {
  const parts = key.split('.'); const last = parts.pop();
  for (const part of parts) value = value[part] ||= {};
  value[last] = clone(data);
}
const num = v => v instanceof Date ? v.getTime() : typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) ? Date.parse(v) : v;
const OPS = { $lt: (a, v) => num(a) < num(v), $lte: (a, v) => num(a) <= num(v), $in: (a, v) => v.includes(a),
  $exists: (a, v) => (a !== undefined) === Boolean(v), $ne: (a, v) => (v === null ? a != null : String(a) !== String(v)) };
function matches(doc, filter) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === '$or') return value.some(row => matches(doc, row));
    const actual = get(doc, key);
    if (value === null) return actual == null;
    if (value && typeof value === 'object' && !(value instanceof Date) && Object.keys(value).some(op => op.startsWith('$'))) {
      return Object.entries(value).every(([op, v]) => OPS[op] ? OPS[op](actual, v) : false);
    }
    return String(actual) === String(value);
  });
}
function load(ctx, file, names) {
  Object.assign(ctx, require('../../worker/lib/ggul-native-delivery.js'), require('../../worker/lib/ggul-prepared-delivery.js'), require('../../worker/lib/love-secret-advice.js'));
  const ast = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  for (const name of names) {
    const fn = ast.statements.find(row => ts.isFunctionDeclaration(row) && row.name?.text === name);
    assert.ok(fn, name); vm.runInContext(fn.getText(ast).replace(/^export /, ''), ctx);
  }
}
function fixture(accessType = 'pass') {
  let doc = null, providerCalls = 0, refunds = 0, usage = 0, fault = null, permitted = true, owner = 'owner';
  const accessQueue = []; let passOrder = null, withdrawn = false, revokedUse = false;
  const chain = value => ({ lean: async () => clone(value), select: () => chain(value), sort:()=>chain(value) });
  const ctx = vm.createContext({ ...require('../../worker/lib/consultation-answer-contract.js'), ...require('../../worker/lib/love-secret-counsel.js'), ...require('../../worker/lib/signature-counsel.js'), ...require('../../worker/lib/trait-profile/index.js'), sajuAuthorityOn: () => false, nativeTossContext:()=>null, runWithAiLocale, getAmbientAiLocale, storedAiLocale, toAiLocale, Request, Response, Headers, URL, Date, JSON, Map, crypto: webcrypto,
    // 증빙 claim 은 billing-evidence-claim.test.js 가 따로 검증한다 — 여기서는 통과로 둔다.
    claimRequestBillingEvidence: async () => ({ ok: true, skipped: true }), releaseRequestBillingEvidence: async () => ({ released: 0 }), evidenceClaimErrorBody: result => result, FEATURE_KEY: 'love-secret-ai-consultation',
    console: { warn() {}, error() {} }, nativeTossContext:()=>null, nativeLoveSecretStoredState:async()=>null,
    normalizeConsultAccessType: value => value, PASS_SETTLEMENT_DENIAL_CODES: new Set(['MONTHLY_PASS_LIMIT_EXCEEDED', 'PAYMENT_REQUIRED', 'PRICE_EXCEEDS_PASS_LIMIT']),
    fetch: async () => { throw new Error('EXTERNAL_FETCH_BLOCKED'); },
    clean: (v, max = 100000) => String(v || '').trim().slice(0, max), objectOf: v => v || {}, randomToken: () => 'fixture',
    readJson: request => request.json(), json: (body, init) => new Response(JSON.stringify(body), init),
    logLoveSecretAi() {}, safeLogPayload: () => ({}), getPricing: () => ({}),
    getOptionalUserFromRequest: async () => ({ userId: owner }), connectDb: async () => {}, withMongoRetry: async (_env, fn) => fn(),
    readIdempotencyKey: (request, body) => body.idempotencyKey || request.headers.get('idempotency-key'),
    normalizeRequestBody: body => ({ ok: true, inputHash: body.inputHash || 'same-input', input: { myInfo: {}, relationshipStatus: 'single', topic: '관계', userQuestion: '질문' } }),
    resolveStartAccess: async () => ((accessQueue.length ? accessQueue.shift() : permitted) ? { ok: true, accessType } : { ok: false, reason: 'PAYMENT_REQUIRED' }),
    consultationRefundState, retryableFailureMeta, publicRetryState, reopenRetryableConsultation, markRetryableRefundDue, expireRetryableConsultations,
    notFound: () => new Response('', { status: 404 }), LLM_RETRY_MESSAGE: 'mock retry available',
    User: { findOne: () => chain({ _id: owner, status: withdrawn ? 'withdrawn' : 'active' }) },
    Payment: { findOne: filter => chain(filter.paymentType === 'membership_pass' ? passOrder : null) },
    PaidExecutionRecord: { findOne: () => chain(null) }, MonthlyCreditLedger: { findOne: () => chain(null) },
    PointHistory: { findOne: () => chain(revokedUse ? { metadata: { refundedForServiceExecution: true } } : null) },
    calculateLoveSecretAiSaju: () => ({ dayMaster: '壬' }), buildLoveSecretGroundingFacts: () => ({}),
    loginRequired: () => new Response('', { status: 401 }), invalidInput: (_message, status = 422) => new Response('', { status }),
    paymentVerifyFailed: () => new Response('', { status: 402 }), calculationFailed: () => new Response('', { status: 422 }),
    LOVE_SECRET_AI_GENERATING_FRESH_MS: 120000, LOVE_SECRET_AI_LLM_DEADLINE_MS: 86000, LLM_ERROR_MESSAGE: 'mock generation failed',
    LOVE_SECRET_AI_GROUP_PLAN_VERSION: 2, loveSecretGroupsForPlan: version => (Number(version) >= 2 ? 'v2' : 'v1'),
    // S16 완성 판정: 이 픽스처의 생성기는 여섯 갈래를 ok 로 채운다(실제 섹션 판정은 rejection-repair 단위 테스트가 본다).
    isLoveSecretComplete: rows => Array.isArray(rows) && rows.length >= 6 && rows.every(row => row.ok),
    LOVE_SECRET_AI_GROUP_HARD_CAP: 12, LOVE_SECRET_STUCK_STATUSES: ['generating', 'partial', 'delivery_pending'],
    STUCK_LIVE_LEASE_MS: 120000, logStuckSettled: () => {},
    publicSession: row => ({ ok: true, sessionId: row.id, status: row.status, saved: row.status === 'completed', messages: row.messages }),
    restoreBillingGateAccessOnFailure: async () => { refunds++; return { restored: true }; },
    applyUsageOnce: async () => {
      assert.equal(doc.status, 'delivery_pending');
      if (fault === 'usage') { fault = null; throw new Error('USAGE_UNAVAILABLE'); }
      if (fault === 'usage-limit') { fault = null; throw Object.assign(new Error('limit'), { code: 'MONTHLY_PASS_LIMIT_EXCEEDED' }); }
      if (!doc.usageAppliedAt) { usage++; doc.usageAppliedAt = new Date().toISOString(); }
    },
    LoveSecretAiConsultation: {
      findOne: filter => chain(doc && matches(doc, filter) ? doc : null),
      create: async seed => { if (doc) throw Object.assign(new Error('duplicate'), { code: 11000 }); const at = new Date().toISOString(); doc = { ...clone(seed), createdAt: at, updatedAt: at }; return clone(doc); },
      find: filter => { const rows = doc && matches(doc, filter) ? [doc] : []; const c = { limit: () => c, select: () => c, sort: () => c, lean: async () => clone(rows) }; return c; },
      findOneAndUpdate: (filter, update) => ({ lean: async () => {
        if (fault && (fault === update.$set?.status || fault === 'checkpoint' && update.$set?.['llmMeta.delivery'])) { fault = null; return null; }
        if (!doc || !matches(doc, filter)) return null;
        for (const [key, value] of Object.entries(update.$set || {})) set(doc, key, value);
        doc.updatedAt = new Date().toISOString(); return clone(doc);
      } }),
      updateOne: async (filter, update) => {
        if ((fault === 'mark' || fault === 'mark-all') && update.$set?.status === 'generation_failed') { if (fault === 'mark') fault = null; throw new Error('MARK_WRITE_FAILED'); }
        if (!doc || !matches(doc, filter)) return { matchedCount: 0, modifiedCount: 0 };
        for (const [key, value] of Object.entries(update.$set || {})) set(doc, key, value);
        doc.updatedAt = new Date(Date.parse(doc.updatedAt || 0) + 1).toISOString(); return { matchedCount: 1, modifiedCount: 1 };
      },
    },
    generateFirstConsultation: async (_env, _input, _saju, _log, options) => {
      const groups = clone(options.savedGroups);
      const key = ['core', 'pattern', 'partner', 'timing', 'action', 'closing'].find(k => !groups.some(row => row.key === k));
      if (key) {
        await options.onReserve(key); providerCalls++;
        const row = { key, ok: true, sections: [{ body: `${key} 저장된 해설` }] };
        await options.onCheckpoint(row); groups.push(row);
      }
      return { complete: groups.length === 6, answer: groups.map(row => row.sections[0].body).join('\n'), sections: groups.flatMap(row => row.sections), provider: 'mock', model: 'mock', keywords: [], strategy: '', savedGroups: groups };
    },
  });
  load(ctx, 'worker/lib/representative-consumer-facts.js', ['pinRepresentativeFacts', 'readRepresentativeFacts']);
  load(ctx, 'worker/lib/result-storage.js', ['resultStorageUnavailable', 'resultStorageFailurePayload']);
  load(ctx, 'worker/lib/late-usage-settlement.js', ['lateUsageSettlementFailure', 'usageSettlementSetFields', 'lateAccessDenialSettlement']);
  load(ctx, 'worker/routes/love-secret-ai.js', ['handleStart', 'loveSecretTraitPin', 'saveLoveSecretCheckpoint', 'confirmLoveSecretDelivery', 'isStuckDeliveryComplete', 'settleStuckDelivery',
    'loveSecretRetryMeta', 'loveSecretRetryPayload', 'loveSecretRetryReset', 'storedLoveSecretRefundAccess', 'settleLoveSecretRetryRefund',
    'settleDueLoveSecretRetryRefunds', 'handleRetry', 'handleRefundRequest']);
  const post = (body = {}, env = {}) => ctx.handleStart(new Request('https://mock.test/api/love-secret-ai/generate', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'idempotency-key': 'original-paid-request' }, body: JSON.stringify(body),
  }), env);
  const route = (suffix, body) => ctx[suffix === '/retry' ? 'handleRetry' : 'handleRefundRequest'](new Request(`https://mock.test/api/love-secret-ai${suffix}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), {});
  return { ctx, post, route, get doc() { return doc; }, get calls() { return providerCalls; }, get refunds() { return refunds; }, get usage() { return usage; },
    fault: value => { fault = value; }, permitted: value => { permitted = value; }, owner: value => { owner = value; },
    accessSequence: (...values) => { accessQueue.push(...values); }, passOrder: value => { passOrder = value; }, withdrawn: value => { withdrawn = value; }, revokedUse: value => { revokedUse = value; } };
}

for (const accessType of ['pass', 'subscription', 'paid']) test(`${accessType}: 브라우저 종료 뒤 서버가 저장된 상담만 이어 완성하고 재열람은 재생성·중복 차감하지 않는다`, async () => {
  const f = fixture(accessType);
  await f.post();
  load(f.ctx, 'worker/routes/love-secret-ai.js', ['resumeConsultationOnServer']);
  for (let wave = 0; wave < 20 && f.doc.status !== 'completed'; wave++) {
    const response = await f.ctx.resumeConsultationOnServer({}, { id: f.doc.id, userId: f.doc.userId });
    assert.ok([200, 202].includes(response.status), await response.text());
  }
  assert.equal(f.doc.status, 'completed');
  const calls = f.calls;
  const consumed = f.usage;
  assert.equal(consumed, 1);
  const again = await f.ctx.resumeConsultationOnServer({}, { id: f.doc.id, userId: f.doc.userId });
  assert.equal(again.status, 200);
  assert.equal(f.calls, calls);
  assert.equal(f.usage, consumed);
  assert.equal(f.refunds, 0);
});

for (const accessType of ['pass', 'subscription', 'paid']) {
  test(`${accessType}: 여섯 묶음 저장·같은 요청 재개·사용 확정 뒤 완료`, async () => {
    const f = fixture(accessType);
    for (let index = 0; index < 6; index++) {
      const response = await f.post(index ? { resumeSessionId: f.doc.id } : {});
      assert.equal(response.status, index === 5 ? 200 : 202);
      assert.equal(f.calls, index + 1); assert.equal(f.usage, index === 5 ? 1 : 0);
    }
    assert.equal(f.doc.idempotencyKey, 'original-paid-request');
    assert.equal((await f.post()).status, 200); assert.equal(f.calls, 6); assert.equal(f.refunds, 0);
  });
  test(`${accessType}: 최종 저장 null은 환불 없이 503, 보존된 본문 재사용`, async () => {
    const f = fixture(accessType);
    for (let index = 0; index < 5; index++) await f.post();
    f.fault('completed');
    const failed = await f.post();
    assert.equal(failed.status, 503);
    assert.equal((await failed.json()).reason, 'RESULT_STORAGE_UNAVAILABLE');
    assert.equal(f.doc.status, 'delivery_pending'); assert.equal(f.refunds, 0); assert.equal(f.usage, 1);
    assert.equal((await f.post()).status, 200); assert.equal(f.calls, 6); assert.equal(f.usage, 1);
  });
}
test('이용 확정 실패는 완료로 표시하지 않고 저장한 여섯 묶음으로 다시 시도한다', async () => {
  const f = fixture();
  for (let index = 0; index < 5; index++) await f.post();
  f.fault('usage');
  assert.equal((await f.post()).status, 503);
  assert.equal(f.doc.status, 'delivery_pending'); assert.equal(f.usage, 0); assert.equal(f.calls, 6);
  assert.equal((await f.post()).status, 200); assert.equal(f.usage, 1); assert.equal(f.calls, 6);
});
test('늦은 이용권 차감이 한도로 거절돼도 저장한 여섯 묶음을 완료로 전달하고 미차감을 표시한다', async () => {
  const f = fixture();
  for (let index = 0; index < 5; index++) await f.post();
  f.fault('usage-limit');
  assert.equal((await f.post()).status, 200);
  assert.equal(f.doc.status, 'completed'); assert.equal(f.doc.llmMeta.usageSettlement, 'failed');
  assert.equal(f.doc.llmMeta.usageSettlementReason, 'MONTHLY_PASS_LIMIT_EXCEEDED');
  assert.equal(f.usage, 0); assert.equal(f.calls, 6); assert.equal(f.refunds, 0);
});
test('전달 직전 이용권 재확인이 한도로 거절돼도 이용권으로 만든 여섯 묶음을 완료로 전달하고 미차감을 표시한다', async () => {
  const f = fixture();
  for (let index = 0; index < 5; index++) await f.post();
  f.accessSequence(true, false);
  assert.equal((await f.post()).status, 200);
  assert.equal(f.doc.status, 'completed'); assert.equal(f.doc.llmMeta.usageSettlement, 'failed');
  assert.equal(f.doc.llmMeta.usageSettlementReason, 'PAYMENT_REQUIRED');
  assert.equal(f.usage, 0); assert.equal(f.calls, 6); assert.equal(f.refunds, 0);
});
async function pendingLoveSecretAfterStorageLoss() {
  const f = fixture();
  for (let index = 0; index < 5; index++) await f.post();
  f.fault('completed');
  assert.equal((await f.post()).status, 503); assert.equal(f.doc.status, 'delivery_pending');
  f.permitted(false);
  return f;
}
test('이용권이 소진된 뒤 재개해도 delivery_pending 상담은 재생성 없이 완료로 전달한다', async () => {
  const f = await pendingLoveSecretAfterStorageLoss(); const consumed = f.usage;
  assert.equal((await f.post()).status, 200);
  assert.equal(f.doc.status, 'completed'); assert.equal(f.doc.llmMeta.usageSettlement, 'failed');
  assert.equal(f.calls, 6); assert.equal(f.usage, consumed); assert.equal(f.refunds, 0);
});
for (const [label, setup] of [['이용권 주문 환불', f => f.passOrder({ status: 'refunded' })], ['회원 탈퇴', f => f.withdrawn(true)], ['이용권 사용 환불 증빙', f => f.revokedUse(true)]]) {
  test(`${label} 뒤에는 delivery_pending 상담을 전달하지 않는다`, async () => {
    const f = await pendingLoveSecretAfterStorageLoss(); setup(f);
    assert.equal((await f.post()).status, 402);
    assert.equal(f.doc.status, 'delivery_pending'); assert.equal(f.doc.llmMeta.usageSettlement, undefined); assert.equal(f.calls, 6);
  });
}
test('체크포인트 저장 실패는 LLM 호출 전에 중단하며 환불로 흐르지 않는다', async () => {
  const f = fixture(); f.fault('checkpoint');
  assert.equal((await f.post()).status, 503); assert.equal(f.calls, 0); assert.equal(f.refunds, 0);
});
test('재개는 계정 소유권과 현재 결제 권한을 다시 확인한다', async () => {
  const f = fixture(); await f.post(); const id = f.doc.id;
  f.owner('other'); assert.equal((await f.post({ resumeSessionId: id })).status, 404);
  f.owner('owner'); f.permitted(false); assert.equal((await f.post({ resumeSessionId: id })).status, 402); assert.equal(f.calls, 1);
});
test('같은 키의 입력 변경은 409로 거부한다', async () => {
  const f = fixture(); await f.post(); assert.equal((await f.post({ inputHash: 'changed' })).status, 409); assert.equal(f.calls, 1);
});
test('동시 요청은 같은 문서를 잠그고 한 묶음만 생성한다', async () => {
  const f = fixture();
  const responses = await Promise.all([f.post(), f.post()]);
  assert.deepEqual(responses.map(response => response.status), [202, 202]);
  assert.equal(f.calls, 1); assert.equal(f.refunds, 0);
});

function clientFixture({ storageFailure = false, switchAccount = false, hidden = false, respond = null } = {}) {
  const ast = ts.createSourceFile('client.tsx', fs.readFileSync('app/love-secret-ai/LoveSecretAiClient.tsx', 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let fn;
  function visit(node) { if (ts.isFunctionDeclaration(node) && node.name?.text === 'startConsultation') fn = node; ts.forEachChild(node, visit); }
  visit(ast); assert.ok(fn);
  const calls = [], groupProgress = [], resultUrls = [], moved = []; let completed = 0, current = true;
  const pendingGenerationRef = { current: null };
  const listeners = new Set();
  const document = { hidden,
    addEventListener(type, listener) { if (type === 'visibilitychange') listeners.add(listener); },
    removeEventListener(type, listener) { if (type === 'visibilitychange') listeners.delete(listener); } };
  const ctx = vm.createContext({ nativeTossContext:()=>null, document,
    paymentSurface: 'web', paymentNotice: undefined, permissionFailure: '권한 오류', serverFailure: '서버 오류', generationFailure: '생성 오류',
    captureDeliveryScope: () => () => current, pendingGenerationRef,
    setPhase() {}, releasePaidFeatureGate() {}, setGroupProgress(value) { groupProgress.push(JSON.stringify(value)); }, markPaidAttemptGenerationStarted() {},
    activeAttemptId: () => 'paid-attempt', pollResult: async () => { throw new Error('UNEXPECTED_POLL'); },
    setResultUrl(url) { resultUrls.push(url); }, setNotice() {}, setError() {}, moveResultWindow(url) { moved.push(url); },
    buildResultUrl: ({ sessionId }) => `/result/${sessionId}`,
    loveSecretRetryOffer: (body) => (body && body.ok !== true && body.retry?.available === true ? String(body.retry.sessionId || body.sessionId || '') : ''),
    getLoveSecretRetryCopy: () => ({ offer: '무료 다시 시도 안내' }),
    markPaidAttemptGenerationCompleted: () => { completed++; },
    copy: { errorMessages: { serverError: '서버 오류', llmError: '생성 오류', paymentVerifyFailed: '증빙 오류', resultTimeout: '지연 안내' } },
    postJson: async (path, body, key) => {
      calls.push({ path, body, key });
      if (switchAccount) current = false;
      if (respond) return respond(calls.length);
      return { response: { status: 200 }, payload: storageFailure ? { ok: false, reason: 'RESULT_STORAGE_UNAVAILABLE' } : {
        ok: true, sessionId: 'stored-session', status: calls.length === 6 ? 'completed' : 'partial', saved: calls.length === 6,
        messages: [{ role: 'assistant', content: '부분 본문' }], completedGroups: Array(calls.length).fill('group'), totalGroups: 7,
      } };
    },
  });
  vm.runInContext(ts.transpileModule(fn.getText(ast), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, ctx);
  const retryAst = ts.createSourceFile('retry.ts', fs.readFileSync('app/love-secret-ai/love-secret-retry.ts', 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const helpers = retryAst.statements.filter(node => ts.isFunctionDeclaration(node) && ['loveSecretRefundNotice', 'loveSecretRetryClosed'].includes(node.name?.text));
  vm.runInContext(ts.transpileModule(helpers.map(node => node.getText(retryAst).replace(/^export /, '')).join('\n'), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, ctx);
  const show = () => { document.hidden = false; [...listeners].forEach((listener) => listener()); };
  return { ctx, calls, groupProgress, resultUrls, moved, listeners, show, pendingGenerationRef, get completed() { return completed; } };
}
const partialReply = (n) => ({ response: { status: 202 }, payload: { ok: true, sessionId: 'stored-session', status: 'partial', saved: false, completedGroups: Array(Math.min(n, 7)).fill('group'), totalGroups: 7 } });
const completedReply = () => ({ response: { status: 200 }, payload: { ok: true, sessionId: 'stored-session', status: 'completed', saved: true } });
// 2026-11-18 S3-F: 서버는 요청마다 남은 그룹을 쓰거나 축소 전달·환불로 끝낸다. 화면은 그동안 생성 중을 유지한다.
test('연애 화면은 이어 쓰기가 8번을 넘어도 서버가 진행하는 동안 생성 중을 유지하고 완료까지 받는다', async () => {
  const f = clientFixture({ respond: (n) => (n < 15 ? partialReply(n) : completedReply()) });
  assert.equal(await f.ctx.startConsultation({ question: 'original' }, 'paid-request', {}), true);
  assert.equal(f.calls.length, 15); assert.equal(f.completed, 1);
});
test('연애 화면은 탭이 숨으면 오류로 끊지 않고 돌아올 때까지 기다렸다가 이어 쓴다', async () => {
  const f = clientFixture({ hidden: true, respond: (n) => (n < 3 ? partialReply(n) : completedReply()) });
  const run = f.ctx.startConsultation({ question: 'original' }, 'paid-request', {});
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(f.calls.length, 1); assert.equal(f.listeners.size, 1);
  f.show();
  assert.equal(await run, true);
  assert.equal(f.calls.length, 3); assert.equal(f.listeners.size, 0);
});
test('연애 화면은 생성 실패 종결(LLM_ERROR)을 자동 복구 안내 문구로 알린다', async () => {
  const f = clientFixture({ respond: (n) => (n < 2 ? partialReply(n) : { response: { status: 503 }, payload: { ok: false, status: 'generation_failed', reason: 'LLM_ERROR', message: '서버 문구' } }) });
  await assert.rejects(f.ctx.startConsultation({ question: 'original' }, 'paid-request', {}), /생성 오류/);
  assert.deepEqual(f.moved, []);
});
// 2026-11-19 다시 시도 우선(웹): 무료 다시 시도가 열린 실패는 결과 화면(다시 시도·환불 요청)으로 안내하고 새 결제로 보내지 않는다.
test('연애 화면은 무료 다시 시도가 열린 생성 실패를 결과 화면으로 넘기고 다시 시도 안내로 알린다', async () => {
  const f = clientFixture({ respond: (n) => (n < 2 ? partialReply(n) : { response: { status: 503 }, payload: { ok: false, sessionId: 'stored-session', status: 'generation_failed', reason: 'LLM_ERROR', refunded: false, retry: { available: true, sessionId: 'stored-session', refundAt: '2026-11-26T00:00:00.000Z' } } }) });
  await assert.rejects(f.ctx.startConsultation({ question: 'original' }, 'paid-request', {}), /무료 다시 시도 안내/);
  assert.deepEqual(f.moved, ['/result/stored-session']);
  assert.equal(f.completed, 0);
});

for (const reason of ['REFUND_PENDING', 'PAYMENT_REFUNDED']) {
  test(`연애 화면은 ${reason} 서버 증거를 환불 표시로 전달하고 이어쓰기를 중단한다`, async () => {
    const f = clientFixture({ respond: () => ({ response: { status: 409 }, payload: { ok: false, reason } }) });
    f.ctx.getLoveSecretRetryCopy = () => ({ refundClosed: '환불 진행 중', refunded: '환불 완료' });
    await assert.rejects(f.ctx.startConsultation({}, 'paid-request', {}), error => error.paidResumeOutcome === (reason === 'PAYMENT_REFUNDED' ? 'refunded' : 'refunding') && /환불/.test(error.message));
    assert.equal(f.pendingGenerationRef.current, null);
    assert.equal(f.calls.length, 1);
  });
}
test('연애 다시 시도 문구는 12개 로케일 모두 채워져 있고 기한(일수·날짜)을 약속하지 않는다', () => {
  const ast = ts.createSourceFile('retry.ts', fs.readFileSync('app/love-secret-ai/love-secret-retry.ts', 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const js = ts.transpileModule(ast.getText().replace(/^import .*$/m, 'const getCurrentLoadingLocale = () => "ko";'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const mod = { exports: {} }; vm.runInNewContext(js, { module: mod, exports: mod.exports });
  const copy = mod.exports.LOVE_SECRET_RETRY_COPY;
  const locales = ['ko', 'en', 'ja', 'zh-CN', 'zh-TW', 'vi', 'hi', 'es', 'fr', 'de', 'nl', 'ms'];
  assert.deepEqual(Object.keys(copy).sort(), [...locales].sort());
  const keys = Object.keys(copy.ko);
  for (const locale of locales) for (const key of keys) {
    assert.ok(String(copy[locale][key] || '').trim(), `${locale}.${key}`);
    assert.doesNotMatch(copy[locale][key], /[0-9０-９]|七|7/, `${locale}.${key} must not promise a deadline`);
  }
  assert.equal(mod.exports.loveSecretRetryOffer({ ok: false, sessionId: 's', retry: { available: true } }), 's');
  assert.equal(mod.exports.loveSecretRetryOffer({ ok: false, sessionId: 's', retryable: true }), '');
  assert.equal(mod.exports.loveSecretRetryOffer({ ok: true, retry: { available: true, sessionId: 's' } }), '');
  assert.equal(mod.exports.loveSecretRetryClosed({ reason: 'RETRY_WINDOW_EXPIRED' }), true);
  assert.equal(mod.exports.loveSecretRetryClosed({ reason: 'CONFLICT' }), false);
});
test('연애 결과 화면의 다시 시도·환불 요청 버튼은 상담 id 만 보내고 결제·코인·포인트로 보내지 않으며 토스에서는 쓰지 않는다', () => {
  const source = fs.readFileSync('app/love-secret-ai/result/LoveSecretAiResultClient.tsx', 'utf8');
  const ast = ts.createSourceFile('result.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const fns = {};
  (function visit(node) { if (ts.isFunctionDeclaration(node) && node.name) fns[node.name.text] = node.getText(ast); ts.forEachChild(node, visit); })(ast);
  for (const [name, route] of [['handleLoveSecretRetry', '/api/love-secret-ai/retry'], ['handleLoveSecretRefundRequest', '/api/love-secret-ai/refund-request']]) {
    const body = fns[name]; assert.ok(body, name);
    assert.ok(body.includes(`"${route}"`), name);
    assert.ok(body.includes('JSON.stringify({ sessionId })'), name);
    assert.ok(body.includes('paymentSurface === "toss"'), name);
    assert.doesNotMatch(body, /\/points|coin|checkout|requestPayment|PaymentGate|location\.(href|assign|replace)/i, name);
  }
  // FLOW_V2 STEP 6: 새 결제로 가는 "다시 상담하기" 링크는 결과 화면에서 뺐다(완료 시 이어 볼 상담 카드가 대신한다).
  assert.doesNotMatch(source, /<a\s+href="\/love-secret-ai\/"/);
  assert.match(source, /paymentSurface !== "toss" && retryOffer \?/);
});
test('연애 화면은 안전 상한까지 부분 상태면 결과 페이지로 넘기고 지연 안내로 끝낸다(일반 서버 오류 아님)', async () => {
  const f = clientFixture({ respond: (n) => partialReply(n) });
  await assert.rejects(f.ctx.startConsultation({ question: 'original' }, 'paid-request', {}), /지연 안내/);
  assert.ok(f.calls.length > 16, `calls ${f.calls.length}`);
  assert.deepEqual(f.moved, ['/result/stored-session']);
});
test('연애 화면은 부분 본문을 완료 처리하지 않고 결제 없이 같은 상담을 이어받는다', async () => {
  const f = clientFixture();
  assert.equal(await f.ctx.startConsultation({ question: 'original' }, 'paid-request', { transactionId: 'receipt' }), true);
  assert.equal(f.calls.length, 6); assert.equal(f.completed, 1);
  for (const request of f.calls.slice(1)) {
    assert.equal(request.body.resumeSessionId, 'stored-session'); assert.equal(request.key, 'paid-request');
  }
  assert.equal(f.pendingGenerationRef.current, null);
  // 진행 표시는 서버가 돌려준 실제 완성 갈래 수만 쓴다. 시작할 때 비우고, 부분 응답마다 그 수를 그대로 싣는다.
  assert.deepEqual(f.groupProgress, ['null', ...[1, 2, 3, 4, 5].map((n) => JSON.stringify({ completed: n, total: 7 }))]);
});
test('연애 화면 저장 실패는 원래 증빙을 보존한다', async () => {
  const f = clientFixture({ storageFailure: true });
  await assert.rejects(f.ctx.startConsultation({ question: 'original' }, 'paid-request', { transactionId: 'receipt' }));
  assert.equal(f.completed, 0); assert.equal(f.pendingGenerationRef.current.access.transactionId, 'receipt');
});
test('다른 계정으로 전환한 뒤 도착한 응답은 완료·추가 생성에 사용하지 않는다', async () => {
  const f = clientFixture({ switchAccount: true });
  assert.equal(await f.ctx.startConsultation({}, 'paid-request', {}), false);
  assert.equal(f.calls.length, 1); assert.equal(f.completed, 0);
});

for (const failed of [false, true]) {
  test(`실제 연애 생성기는 저장한 그룹을 재사용하고 요청당 호출을 제한한다 (${failed})`, async () => {
    const groups = ['a','b','c','d','e','f'].map(key => ({ key }));
    const calls = []; let reserved = 0;
    const ctx = vm.createContext({ nativeTossContext:()=>null, Date, Promise, Map,
      LOVE_SECRET_AI_GROUPS: groups, LOVE_SECRET_AI_GROUP_TIMEOUT_MS: 54000, LOVE_SECRET_AI_REPAIR_TIMEOUT_MS: 24000,
      LOVE_SECRET_AI_LLM_DEADLINE_MS: 86000, LOVE_SECRET_AI_REPAIR_MIN_REMAINING_MS: 22000,
      LOVE_SECRET_AI_MIN_USABLE_GROUPS: 6, LOVE_SECRET_AI_MIN_TOTAL_BODY_CHARS: 16000,
      LOVE_SECRET_AI_GROUP_MIN_CHARS: 4000, LOVE_SECRET_AI_GROUP_MAX_CHARS: 5500, loveSecretGroupCharRange: group => group?.perspective ? [4800, 6300] : [4000, 5500], buildLoveSecretRejectionRepairLines: () => [],
      LOVE_SECRET_AI_GROUP_ATTEMPTS: 4, LOVE_SECRET_AI_GROUP_HARD_CAP: 12, LOVE_SECRET_AI_QUALITY_REPAIR_ATTEMPTS: 2,
      isLoveSecretComplete: rows => rows.every(row => row.ok),
      createLlmCacheStore: () => null, cmsPromptText: async () => '', LOVE_SECRET_AI_SYSTEM_PROMPT: '',
      buildLoveSecretGroundingTerms: () => [], logLoveSecretAi() {}, clean: value => String(value || ''),
      assembleLoveSecretConsultation: rows => ({ answer: '가'.repeat(21000), rows }),
      validateLoveSecretConsultation: value => ({ issues: value.rows.filter(row => !row.ok).map(row => `SECTION_EMPTY:${row.key}`) }),
      mapLoveSecretIssuesToGroups: (_quality, rows) => new Map(rows.filter(row => !row.ok).map(row => [row.key, ['repair']])),
      countLoveSecretConsultationBodyChars: value => value.rows.filter(row => row.ok).length * 4000,
      generateLoveSecretGroup: async (_env, options) => { calls.push(options.group.key); return { key: options.group.key, ok: !failed, sections: [], provider: 'mock' }; },
    });
    load(ctx, 'worker/routes/love-secret-ai.js', ['generateFirstConsultation']);
    const savedGroups = groups.slice(0, 3).map(group => ({ key: group.key, ok: true, sections: [] }));
    const result = await ctx.generateFirstConsultation({}, {}, {}, {}, {
      savedGroups, onReserve: async () => { reserved++; }, onCheckpoint: async () => {},
    });
    assert.equal(reserved, 1);
    assert.deepEqual(calls, ['d']);
    assert.equal(result.complete, false);
    assert.deepEqual(Array.from(result.savedGroups.slice(0,3), row => row.key), ['a','b','c']);
  });
}

for (const revoked of ['execution', 'payment', 'points']) {
  test(`취소·환불 ${revoked} 증빙은 유효한 토큰/현재 이용권으로 우회하지 않는다`, async () => {
    let fallback = 0;
    const ctx = vm.createContext({ nativeTossContext:()=>null, Promise,
      clean: value => String(value || ''), FEATURE_KEY: 'love-secret-ai-consultation',
      verifyAccessToken: async () => ({ userId: 'owner', idempotencyKey: 'original', inputHash: 'hash', paymentId: 'payment' }),
      collectBillingEvidenceIds: () => ['original', 'payment'],
      buildPaidExecutionEvidenceQuery: () => [{ requestId: 'original' }], buildPaymentEvidenceQuery: () => [{ merchantUid: 'payment' }], buildPointHistoryEvidenceQuery: () => [{ 'metadata.requestId': 'original' }],
      PaidExecutionRecord: { findOne: () => ({ lean: async () => revoked === 'execution' ? { status: 'refunded' } : null }) },
      Payment: { findOne: () => ({ lean: async () => revoked === 'payment' ? { status: 'cancelled' } : null }) },
      PointHistory: { findOne: () => ({ lean: async () => revoked === 'points' ? { metadata: { monthlyCreditRefundedForLoveSecretAiFailure: true } } : null }) },
      withMongoRetry: async (_env, fn) => fn(), resolveBillingUsageEvidence: async () => { fallback++; return { ok: true }; },
    });
    load(ctx, 'worker/routes/love-secret-ai.js', ['resolveStartAccess']);
    const access = await ctx.resolveStartAccess({ request: { headers: { get: () => '' } }, env: {}, auth: { userId: 'owner' },
      body: { accessToken: 'valid-token' }, normalized: { inputHash: 'hash' }, idempotencyKey: 'original', pricing: {} });
    assert.equal(access.ok, false); assert.equal(fallback, 0);
  });
}

test('다시 시도 표시도 실패 표시도 저장하지 못하면 기존 즉시 환불로 되돌리고 기록을 남기며, 환불 뒤 같은 키 재시도는 다시 생성하지 않는다', async () => {
  const f = fixture('paid'); const logs = [];
  f.ctx.logLoveSecretAi = (event, payload, level) => { logs.push({ event, payload, level }); };
  f.ctx.generateFirstConsultation = async () => { throw Object.assign(new Error('provider down'), { code: 'LLM_GENERATION_FAILED' }); };
  f.fault('mark-all');
  assert.equal((await f.post()).status, 503);
  assert.equal(f.refunds, 1); assert.equal(f.doc.status, 'generating');
  const marked = logs.find(row => row.event === 'LLM Failure Mark Failed');
  assert.ok(marked, logs.map(row => row.event).join(','));
  assert.equal(marked.level, 'error'); assert.equal(marked.payload.sessionId, f.doc.id); assert.equal(marked.payload.restored, true);
  // 환불 증빙이 접근 재확인을 거절시키면 잘려 남은 "generating" 문서도 재생성하지 않는다.
  f.doc.updatedAt = new Date(Date.now() - 600000).toISOString(); f.permitted(false);
  assert.equal((await f.post()).status, 402); assert.equal(f.calls, 0); assert.equal(f.refunds, 1);
});

// 2026-11-19 R5 다시 시도 우선(승인: "다시 시도 먼저", 환불 시각 = 결제(생성 시작) + 7일).
const providerDown = () => async () => { throw Object.assign(new Error('provider down'), { code: 'LLM_GENERATION_FAILED' }); };
test('웹 생성 실패는 바로 환불하지 않고 7일 다시 시도 창을 열며, 같은 키 재요청은 자동 재생성하지 않는다', async () => {
  const f = fixture('paid'); let attempts = 0; const down = providerDown();
  f.ctx.generateFirstConsultation = (...args) => { attempts++; return down(...args); };
  const failed = await f.post(); assert.equal(failed.status, 503);
  const body = await failed.json();
  assert.equal(body.reason, 'LLM_ERROR'); assert.equal(body.refunded, false); assert.equal(body.message, 'mock retry available');
  assert.equal(body.retry.available, true); assert.equal(body.retry.sessionId, f.doc.id); assert.equal(body.retryable, undefined);
  assert.equal(f.doc.status, 'generation_failed'); assert.equal(f.refunds, 0);
  assert.equal(Date.parse(f.doc.llmMeta.retryable.refundAt) - Date.parse(f.doc.createdAt), 7 * 86400000);
  const again = await f.post(); assert.equal(again.status, 409); assert.equal((await again.json()).retry.available, true);
  assert.equal(attempts, 1); assert.equal(f.refunds, 0);
});
test('Toss 생성 실패는 다시 시도 창 없이 기존 즉시 복구 경로를 유지한다', async () => {
  const f = fixture('paid'); f.ctx.generateFirstConsultation = providerDown();
  f.ctx.resolveStartAccess = async () => ({ ok: true, accessType: 'paid', accessSource: 'toss' });
  f.ctx.nativeTossContext = () => ({ assertStored: async () => {} });
  f.ctx.claimRequestBillingEvidence = () => { throw Error('WEB_CLAIM_FORBIDDEN'); };
  const failed = await f.post(); assert.equal(failed.status, 503);
  assert.equal((await failed.json()).retry, undefined); assert.equal(f.doc.llmMeta.retryable, undefined); assert.equal(f.refunds, 1);
  assert.equal((await f.route('/retry', { sessionId: f.doc.id })).status, 409);
});
test('다시 시도는 같은 결제 건을 추가 결제·차감 없이 이어 쓰고, 한도에 닿은 묶음만 시도 수를 새로 연다', async () => {
  const f = fixture('paid'); await f.post();
  const original = f.ctx.generateFirstConsultation; f.ctx.generateFirstConsultation = providerDown();
  assert.equal((await f.post()).status, 503);
  f.doc.llmMeta.delivery.attempts.pattern = 12;
  f.ctx.generateFirstConsultation = original;
  const retried = await f.route('/retry', { sessionId: f.doc.id });
  assert.equal(retried.status, 202, await retried.clone().text());
  assert.equal(f.doc.llmMeta.delivery.attempts.pattern, 1); assert.equal(f.doc.llmMeta.delivery.attempts.core, 1);
  assert.equal(f.doc.llmMeta.retryable.reopens, 1); assert.equal(f.calls, 2);
  for (let i = 0; i < 10 && f.doc.status !== 'completed'; i++) await f.post({ resumeSessionId: f.doc.id });
  assert.equal(f.doc.status, 'completed'); assert.equal(f.usage, 1); assert.equal(f.refunds, 0);
  f.owner('other'); assert.equal((await f.route('/retry', { sessionId: f.doc.id })).status, 404);
});
test('고객 환불 요청은 다시 시도를 닫고 같은 키로 한 번만 환불하며, 그 뒤 다시 시도는 거절한다', async () => {
  const f = fixture('paid'); f.ctx.generateFirstConsultation = providerDown();
  await f.post();
  const refunded = await f.route('/refund-request', { sessionId: f.doc.id });
  assert.deepEqual(await refunded.json(), { ok: true, sessionId: f.doc.id, refunded: true, refundStatus: 'refunded' });
  assert.equal(f.refunds, 1); assert.ok(f.doc.llmMeta.refundEligibleAt); assert.equal(f.doc.llmMeta.retryable.refundReason, 'CUSTOMER_REQUEST');
  assert.equal((await f.route('/refund-request', { sessionId: f.doc.id })).status, 200); assert.equal(f.refunds, 1);
  const retry = await f.route('/retry', { sessionId: f.doc.id }); assert.equal(retry.status, 409);
  assert.equal((await retry.json()).reason, 'REFUND_STARTED'); assert.equal(f.refunds, 1);
});
test('창이 지난 다시 시도 건은 복구 크론이 환불하고, 카드 환불 실패는 다음 회차에 다시 정산한다', async () => {
  const f = fixture('paid'); f.ctx.generateFirstConsultation = providerDown();
  await f.post();
  assert.deepEqual(clone(await f.ctx.settleDueLoveSecretRetryRefunds({}, { now: Date.now() })), []);
  let restores = 0; f.ctx.restoreBillingGateAccessOnFailure = async () => (++restores === 1 ? { restored: false, refundFailed: true } : { restored: true });
  const due = Date.now() + 8 * 86400000;
  assert.deepEqual(clone(await f.ctx.settleDueLoveSecretRetryRefunds({}, { now: due })), [{ service: 'love-secret-ai', refundStatus: 'failed' }]);
  assert.equal(f.doc.llmMeta.retryable.refundReason, 'RETRY_WINDOW_EXPIRED'); assert.equal(f.doc.llmMeta.retryable.refundSettledAt, undefined);
  assert.deepEqual(clone(await f.ctx.settleDueLoveSecretRetryRefunds({}, { now: due })), [{ service: 'love-secret-ai', refundStatus: 'refunded' }]);
  assert.deepEqual(clone(await f.ctx.settleDueLoveSecretRetryRefunds({}, { now: due })), []); assert.equal(restores, 2);
  // 다시 연 뒤 지금 생성 중인 건은 창이 지나도 끊지 않는다.
  const g = fixture('paid'); g.ctx.generateFirstConsultation = providerDown(); await g.post();
  g.doc.status = 'generating'; g.doc.updatedAt = new Date(due).toISOString();
  assert.deepEqual(clone(await g.ctx.settleDueLoveSecretRetryRefunds({}, { now: due })), []); assert.equal(g.doc.status, 'generating');
});
test('결과 조회는 다시 시도 가능 실패에 다시 시도 안내를 싣는다', async () => {
  const f = fixture('paid'); f.ctx.generateFirstConsultation = providerDown(); await f.post();
  load(f.ctx, 'worker/routes/love-secret-ai.js', ['handleResult']);
  const response = await f.ctx.handleResult(new Request(`https://mock.test/api/love-secret-ai/result?sessionId=${f.doc.id}`), {});
  assert.equal(response.status, 503); const body = await response.json();
  assert.equal(body.status, 'generation_failed'); assert.equal(body.retry.available, true); assert.equal(body.message, 'mock retry available');
});
test('지난 결제 시도 id 가 함께 와도 새 요청 키 조회는 지난 상담을 돌려주지 않는다', async () => {
  const f = fixture('paid'); f.ctx.generateFirstConsultation = providerDown(); await f.post();
  f.doc.attemptId = 'pa_previous';
  load(f.ctx, 'worker/routes/love-secret-ai.js', ['handleResult']);
  const ask = query => f.ctx.handleResult(new Request(`https://mock.test/api/love-secret-ai/result?${query}`), {});
  const fresh = await ask('requestId=lsai-new-purchase&attemptId=pa_previous');
  assert.equal(fresh.status, 202); const body = await fresh.json();
  assert.equal(body.status, 'awaiting_start'); assert.equal(body.requestId, 'lsai-new-purchase'); assert.equal(body.sessionId, undefined);
  // 시도 id 만 온 조회(토스 앱·복귀 링크)와 원래 요청 키 조회는 그대로 그 상담을 찾는다.
  assert.equal((await (await ask('attemptId=pa_previous')).json()).sessionId, f.doc.id);
  assert.equal((await (await ask('requestId=original-paid-request&attemptId=pa_other')).json()).sessionId, f.doc.id);
  assert.equal((await ask('sessionId=missing-session&attemptId=pa_previous')).status, 404);
});

test('코인 생성 실패 환급 표식은 같은 요청 키의 재시작을 거절한다(무료 재생성 차단)', async () => {
  let fallback = 0;
  const ctx = vm.createContext({ nativeTossContext: () => null, Promise,
    clean: value => String(value || ''), FEATURE_KEY: 'love-secret-ai-consultation',
    collectBillingEvidenceIds: () => ['original', 'coin-history'],
    buildPaidExecutionEvidenceQuery: () => [{ requestId: 'original' }], buildPaymentEvidenceQuery: () => [{ merchantUid: 'coin-history' }], buildPointHistoryEvidenceQuery: () => [{ 'metadata.requestId': 'original' }],
    PaidExecutionRecord: { findOne: () => ({ lean: async () => null }) },
    Payment: { findOne: () => ({ lean: async () => null }) },
    PointHistory: { findOne: filter => ({ lean: async () => JSON.stringify(filter).includes('"metadata.refundedForLoveSecretAiFailure":true')
      ? { kind: 'deduct', metadata: { refundedForLoveSecretAiFailure: true, refundedForServiceExecution: true } } : null }) },
    withMongoRetry: async (_env, fn) => fn(), resolveBillingUsageEvidence: async () => { fallback++; return { ok: true, accessType: 'paid' }; },
  });
  load(ctx, 'worker/routes/love-secret-ai.js', ['resolveStartAccess']);
  const access = await ctx.resolveStartAccess({ request: { headers: { get: () => '' } }, env: {}, auth: { userId: 'owner' },
    body: {}, normalized: { inputHash: 'hash' }, idempotencyKey: 'original', pricing: {} });
  assert.equal(access.ok, false); assert.equal(access.reason, 'PAYMENT_REQUIRED'); assert.equal(fallback, 0);
});

for (const locale of AI_OUTPUT_LOCALES) test(`${locale}: resumes in the purchased language after the UI changes`, async () => {
  const f = fixture();
  const languages = [];
  const original = f.ctx.generateFirstConsultation;
  f.ctx.generateFirstConsultation = (...args) => { languages.push(getAmbientAiLocale()); return original(...args); };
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

test('Toss original love-secret waves use one bound order, saved chapters, recovery and revocation checks', async () => {
  const { build } = require('esbuild');
  const path = require('node:path'), Module = require('node:module');
  const f = fixture('paid');
  const auth = {_id:'identity',ownerId:'owner',userId:'owner',revision:1,userKey:'123',environment:'SANDBOX'};
  const product = {approved:true,nativeService:'love-secret',sku:'offline-love',featureKey:'love-secret-ai-consultation',productId:'native:love-secret:love-secret-ai-consultation',approvedPriceKRW:6000,priceEvidence:'offline fixture'};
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
    try{const path=new URL(request.url).pathname;return path.endsWith('/result')?await f.ctx.handleResult(request,env):path.endsWith('/message')?await f.ctx.handleMessage(request,env):await f.ctx.handleStart(request,env);}
    catch(error){return Response.json({reason:error.code},{status:error.status||500});}
  };
  globalThis.__loveNative = state;
  const root = process.cwd();
  const stubs={
    'lib/toss-release.mjs':'export const NEW_PURCHASES_AVAILABLE=true;',
    'worker/lib/db.js':'export const withMongoRetry=async(e,f)=>f();',
    'worker/toss/models.js':'export const {TossNativeConsultation,TossPurchase,TossIdentity}=globalThis.__loveNative.models;',
    'worker/toss/catalog.js':'export const assertUniqueApprovedSaleSkus=()=>{};export const APPROVED_TOSS_NATIVE_PRODUCTS=globalThis.__loveNative.catalog;',
    'worker/toss/partner.js':'export const lookupOrder=async()=>globalThis.__loveNative.order;',
    'worker/toss/purchases.js':'export const purchaseStore={transaction:globalThis.__loveNative.transaction};export const recordTossRefund=async()=>{};',
    'worker/toss/crypto.js':`import {createHash} from 'node:crypto';export const hash=async x=>createHash('sha256').update(x).digest('hex');export const unseal=async()=> '123';`,
    'worker/lib/billing-feature-registry.js':'export const getBillingFeaturePricing=()=>({pricing:{amountKRW:6000}});',
    'worker/routes/fortune-tea-house.js':'export const nativeTeaContract=()=>{};export const nativeTeaStoredState=()=>{};export const handleFortuneTeaHouseRoutes=()=>{};',
    'worker/toss/native-fusion.js':'export const nativeFusionLibraryItem=()=>{};',
    'worker/toss/native-life-book.js':'export const nativeLifeBookLibraryItem=()=>{};',
    'worker/toss/native-neo.js':'export const nativeNeoLibraryItem=()=>{};',
    'worker/routes/love-secret-ai.js':`const s=globalThis.__loveNative;
      export const nativeLoveSecretContract=input=>({requestId:input.idempotencyKey,resultId:input.idempotencyKey,featureKey:'love-secret-ai-consultation',inputHash:input.inputHash,pricing:{amountKRW:6000}});
      export const nativeLoveSecretStoredState=s.stored,handleLoveSecretAiRoutes=s.handle;`,
  };
  const bundle=await build({stdin:{contents:"export * from './worker/toss/native-love-secret.js';export * from './worker/toss/native-context.js';export * from './worker/toss/native-consultation.js';",resolveDir:root},bundle:true,platform:'node',format:'cjs',write:false,plugins:[{name:'offline',setup(b){b.onLoad({filter:/\.(mjs|js)$/},args=>{const contents=stubs[path.relative(root,args.path).replaceAll('\\','/')];if(contents)return {contents,loader:'js'};});}}]});
  const loaded=new Module(path.join(root,'native-love-secret-test.cjs'));loaded.paths=Module._nodeModulePaths(root);loaded._compile(bundle.outputFiles[0].text,loaded.id);const api=loaded.exports;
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
  f.ctx.recoverSavedExpertFollowUps=async ({consultation,verifyAccess})=>{await verifyAccess();return consultation;};
  f.ctx.deliverExpertFollowUp=async ({consultation,verifyAccess})=>{await verifyAccess();assert.equal(consultation.accessSource,'toss');return Response.json({ok:true,saved:true});};
  load(f.ctx,'worker/routes/love-secret-ai.js',['resolveStartAccess','applyUsageOnce','handleResult','handleMessage']);
  const call=(suffix,body,who=auth)=>api.handleNativeLoveSecret(new Request('https://example.invalid'+suffix,{method:body?'POST':'GET',headers:{Authorization:'forbidden',Cookie:'forbidden'},...(body?{body:JSON.stringify(body)}:{})}),{},who,suffix.split('?')[0]);
  const prepared=await api.prepareNativeLoveSecret({},auth,input);
  assert.equal((await call('/generate',input)).status,402);
  await assert.rejects(api.prepareNativeLoveSecret({},auth,{...input,inputHash:'changed'}),/REQUEST_INPUT_MISMATCH/);
  const args={store:{transaction:state.transaction},auth,order,product,requestId:prepared.id};
  await api.grantNativeOrder(args);await api.grantNativeOrder(args);assert.equal(state.purchases.length,1);
  state.catalog.length=0;
  state.stopBeforeCheckpoint=true;
  const boot=await api.bootstrapNativeLoveSecretOrders({TOSS_RELEASE_READY:'true'},{now:Date.now(),deadline:Date.now()+240000});
  assert.equal(boot[0].status,503);assert.deepEqual(state.bootstrapInput,input);assert.equal(f.doc,null);
  assert.ok(state.rows[0].recoveryNextAt);state.stopBeforeCheckpoint=false;
  const first=await call('/result');assert.equal(first.status,202);const virtual=(await first.json()).sessionId;
  assert.equal((await call('/generate',{resumeSessionId:virtual,inputHash:'ignored'})).status,202);
  assert.equal(f.doc.paymentId,order.orderId);
  const resumedRequest=new Request('https://internal.invalid/api/love-secret-ai/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({resumeSessionId:f.doc.id})});
  assert.equal(await api.bindNativeLoveSecretRecovery(resumedRequest,{TOSS_RELEASE_READY:'true'},f.doc),true);
  assert.equal((await f.ctx.handleStart(resumedRequest,{})).status,202);
  assert.equal((await call('/message',{sessionId:f.doc.id,message:'question'})).status,404);
  for(let i=0;i<10&&f.doc.status!=='completed';i++)assert.ok([200,202].includes((await call('/generate',{resumeSessionId:f.doc.id})).status));
  assert.equal(f.doc.status,'completed');
  assert.equal((await call('/message',{sessionId:f.doc.id,message:'question'})).status,200);
  const library=await api.nativeLoveSecretLibraryItem({},auth,state.purchases[0]);
  assert.equal(library.state,'COMPLETED');assert.ok(library.href.startsWith('/love-secret-ai/result/'));
  assert.equal(f.calls,6);assert.equal(f.usage,0);assert.equal(f.refunds,0);
  assert.ok(f.doc.usageAppliedAt);const saved=clone(f.doc.messages);
  assert.equal((await call('/generate',input)).status,200);
  assert.deepEqual((await (await call('/result?attemptId='+virtual)).json()).messages,saved);assert.equal(f.calls,6);
  assert.equal((await call('/generate',{...input,inputHash:'tampered'})).status,409);
  for(const who of [{...auth,ownerId:'other',userId:'other'},{...auth,environment:'DEFAULT'}])assert.notEqual((await call('/result?attemptId='+f.doc.id,null,who)).status,200);
  const recovery=new Request('https://internal.invalid');
  assert.equal(await api.bindNativeLoveSecretRecovery(recovery,{TOSS_RELEASE_READY:'true'},f.doc),true);
  state.order={...order,status:'REFUNDED'};
  assert.equal((await call('/result?attemptId='+f.doc.id)).status,409);
  assert.equal((await call('/generate',{resumeSessionId:f.doc.id})).status,409);
  state.order=order;state.identity=false;assert.equal((await call('/result?attemptId='+f.doc.id)).status,401);
  assert.equal(f.calls,6);
  delete globalThis.__loveNative;
});

test('Toss generation failure never releases or refunds web payment evidence',async()=>{
 const f=fixture('paid');
 f.ctx.resolveStartAccess=async()=>({ok:true,accessType:'paid',accessSource:'toss'});
 f.ctx.calculateLoveSecretAiSaju=()=>{throw Error('mock calculation failure');};
 f.ctx.releaseRequestBillingEvidence=()=>{throw Error('WEB_REFUND_FORBIDDEN');};
 load(f.ctx,'worker/routes/love-secret-ai.js',['restoreBillingGateAccessOnFailure']);
 assert.equal((await f.post()).status,422);assert.equal(f.calls,0);assert.equal(f.refunds,0);
});

test('이용권 결제 화면에서 미리 차감한 한도는 생성 실패 때 증빙으로 한 번 되돌린다',async()=>{
 const f=fixture('pass');const calls=[];
 f.ctx.resolveStartAccess=async()=>({ok:true,accessType:'pass',accessSource:'billing_gate_pass'});
 f.ctx.calculateLoveSecretAiSaju=()=>{throw Error('mock calculation failure');};
 f.ctx.refundPassUseEvidence=async args=>{calls.push(args);return {refunded:true};};
 load(f.ctx,'worker/routes/love-secret-ai.js',['restoreBillingGateAccessOnFailure']);
 assert.equal((await f.post()).status,422);assert.equal(f.calls,0);assert.equal(calls.length,1);
 assert.equal(calls[0].featureKey,'love-secret-ai-consultation');assert.equal(calls[0].requestId,'original-paid-request');
});

test('new love-secret facts stay pinned across OFF resume without regenerating grounding facts', async () => {
 const f=fixture('paid');const helper=await import('../../worker/lib/representative-consumer-facts.js');Object.assign(f.ctx,helper);
 await f.post({}, {SAJU_CONSUMER_FACTS_V1:'true'});assert.ok(f.doc.sajuResult.consumerFactIdentity);
 const saved=clone(f.doc.sajuResult);f.ctx.calculateLoveSecretAiSaju=()=>{throw Error('RECALC_BLOCKED')};f.ctx.buildLoveSecretGroundingFacts=()=>{throw Error('REBUILD_BLOCKED')};
 for(let i=0;i<20&&f.doc.status!=='completed';i++)await f.post({resumeSessionId:f.doc.id});
 assert.equal(f.doc.status,'completed');assert.deepEqual(f.doc.sajuResult,saved);assert.equal(f.usage,1);
});

// 2026-11-22 C3: 불일치는 다시 해도 같은 409 라 결제를 되돌린다(이전 계약: 환불 없이 중단).
test('corrupt pinned love-secret facts stop before the provider and restore the payment', async () => {
 const f=fixture('paid');Object.assign(f.ctx,await import('../../worker/lib/representative-consumer-facts.js'));
 await f.post({}, {SAJU_CONSUMER_FACTS_V1:'true'});const calls=f.calls,refunds=f.refunds;f.doc.sajuResult.dayMaster='tampered';
 const result=await f.post({resumeSessionId:f.doc.id});assert.equal(result.status,409);assert.equal(f.calls,calls);assert.equal(f.refunds,refunds+1);
 const payload=await result.json();assert.equal(payload.reason,'REPRESENTATIVE_FACTS_MISMATCH');assert.equal(payload.refunded,true);
});

test('새 상담은 7개 그룹 계획(V2)으로, 버전 없는 예전 상담은 V1 계획으로 이어 쓴다', async () => {
  const fresh = fixture();
  await fresh.post();
  assert.equal(fresh.doc.llmMeta.delivery.groupPlanVersion, 2);
  const legacy = fixture();
  await legacy.post();
  delete legacy.doc.llmMeta.delivery.groupPlanVersion;
  await legacy.post({ resumeSessionId: legacy.doc.id });
  assert.equal(legacy.doc.llmMeta.delivery.groupPlanVersion, 1);
});

test('상담을 이어 쓸 때는 새 질문으로 주제와 목차를 바꾸거나 구 상담에 주제를 덧붙이지 않는다', async () => {
  const f = fixture();
  const keys = [];
  f.ctx.loveSecretGroupsForPlan = (version, key) => { keys.push(key); return 'v2'; };
  await f.post();
  assert.equal(f.doc.llmMeta.delivery.adviceKey, 'overall');
  f.ctx.loveAdviceKey = () => 'reunion';
  await f.post({resumeSessionId: f.doc.id});
  assert.equal(f.doc.llmMeta.delivery.adviceKey, 'overall');
  delete f.doc.llmMeta.delivery.adviceKey;
  await f.post({resumeSessionId: f.doc.id});
  assert.equal(f.doc.llmMeta.delivery.adviceKey, undefined);
  assert.deepEqual(keys, ['overall', 'overall', undefined]);
});

test('S5: 카드 단건으로 연 상담이 본문 없이 실패하면 공용 단건 자동 환불로 PG 취소한다', async () => {
  const refunds = [], lookups = [];
  const card = { _id: '507f1f77bcf86cd799439055', userId: 'owner', merchantUid: 'm-1', status: 'paid', featureKey: 'love-secret-ai-consultation' };
  const ctx = vm.createContext({ FEATURE_KEY: 'love-secret-ai-consultation', LLM_ERROR_MESSAGE: 'mock', clean: (v, max = 1000) => String(v || '').trim().slice(0, max),
    objectOf: v => v || {}, getPricing: () => ({}), releaseRequestBillingEvidence: async () => ({ released: 1 }),
    mongoose: { Types: { ObjectId: { isValid: v => /^[a-f0-9]{24}$/.test(String(v)) } } },
    Payment: { findOne: filter => { lookups.push(filter); return { lean: async () => card }; } },
    PointHistory: { findOne: () => { throw new Error('COIN_PATH_USED'); } },
    autoRefundSinglePaymentDeliveryFailure: async (...args) => { refunds.push(args); return { refunded: true }; } });
  load(ctx, 'worker/routes/love-secret-ai.js', ['restoreBillingGateAccessOnFailure', 'refundBillingGateCardPayment']);
  const access = { accessSource: 'billing_gate_paid', accessType: 'paid', paymentId: 'm-1',
    billingEvidence: { paymentId: card._id, merchantUid: 'm-1', impUid: '', requestId: 'req' } };
  const result = await ctx.restoreBillingGateAccessOnFailure({ env: {}, userId: 'owner', access, idempotencyKey: 'req', error: new Error('boom') });
  assert.equal(result.restored, true); assert.equal(refunds.length, 1); assert.equal(refunds[0][1]._id, card._id);
  assert.equal(lookups[0].userId, 'owner'); assert.equal(JSON.stringify(lookups[0].status), JSON.stringify({ $in: ['paid', 'success', 'fulfilled'] }));
  // PG 가 취소를 확인하지 않으면 복원으로 보고하지 않는다(결제는 refund_failed 로 남아 지원 검토).
  ctx.autoRefundSinglePaymentDeliveryFailure = async () => ({ refunded: false, refundFailed: true });
  assert.equal((await ctx.restoreBillingGateAccessOnFailure({ env: {}, userId: 'owner', access, idempotencyKey: 'req' })).restored, false);
});

// S16 정체 확정: 복구 크론이 진전 없는 상담을 끝낸다(완성분은 정상 완료, 미완성은 실패 + 같은 키 환불 1회).
const later = () => Date.now() + 10 * 60 * 1000;
test('정체 확정은 이미 끝난 상담을 건드리지 않고, 살아 있는 생성 임대는 기다린다', async () => {
  const f = fixture();
  for (let index = 0; index < 6; index++) await f.post();
  assert.equal(f.doc.status, 'completed');
  assert.deepEqual(clone(await f.ctx.settleStuckDelivery({}, { doc: f.doc, now: later() })), { outcome: 'progressed' });
  const g = fixture(); await g.post(); g.doc.status = 'generating'; g.doc.updatedAt = new Date().toISOString();
  assert.equal((await g.ctx.settleStuckDelivery({}, { doc: g.doc, now: Date.now() })).outcome, 'leased');
  assert.equal(f.refunds + g.refunds, 0);
});
test('정체된 미완성 상담은 창 안이면 환불하지 않고 다시 시도 가능 실패로 확정하고, 창이 지나면 한 번만 환불한다', async () => {
  const f = fixture();
  for (let index = 0; index < 3; index++) await f.post();
  assert.notEqual(f.doc.status, 'completed');
  const settled = clone(await f.ctx.settleStuckDelivery({}, { doc: f.doc, now: later() }));
  assert.equal(settled.outcome, 'retryable'); assert.equal(settled.refundAt, f.doc.llmMeta.retryable.refundAt);
  assert.equal(f.doc.status, 'generation_failed'); assert.equal(f.doc.generationError.code, 'DELIVERY_STUCK');
  assert.equal(f.refunds, 0); assert.equal(f.calls, 3);
  assert.equal((await f.ctx.settleStuckDelivery({}, { doc: f.doc, now: later() })).outcome, 'progressed');
  // 다시 연 뒤 또 멈춘 채 창이 지나면 다시 시도를 닫고 환불한다(창 만료 정산이 다시 고르지 않게 정산 표시).
  assert.equal((await f.route('/retry', { sessionId: f.doc.id })).status, 202);
  f.doc.status = 'partial'; const expired = Date.now() + 8 * 86400000;
  assert.deepEqual(clone(await f.ctx.settleStuckDelivery({}, { doc: f.doc, now: expired })), { outcome: 'generation_failed', refundStatus: 'refunded' });
  assert.equal(f.refunds, 1); assert.ok(f.doc.llmMeta.retryable.refundSettledAt);
  assert.deepEqual(clone(await f.ctx.settleDueLoveSecretRetryRefunds({}, { now: expired })), []); assert.equal(f.refunds, 1);
});
test('정체 확정은 그 사이 다른 저장이 있으면(updatedAt CAS) 실패 표시·환불하지 않는다', async () => {
  const f = fixture();
  for (let index = 0; index < 3; index++) await f.post();
  const stale = { ...clone(f.doc), updatedAt: '2000-01-01T00:00:00.000Z' };
  const model = { findOne: () => ({ lean: async () => clone(stale) }), updateOne: f.ctx.LoveSecretAiConsultation.updateOne };
  assert.equal((await f.ctx.settleStuckDelivery({}, { doc: f.doc, now: later(), model })).outcome, 'progressed');
  assert.notEqual(f.doc.status, 'generation_failed'); assert.equal(f.refunds, 0);
});
test('정체된 delivery_pending 은 여섯 묶음이 다 있으면 재생성 없이 정상 완료로 전달하고, 빠진 묶음이 있으면 다시 시도 가능 실패로 둔다', async () => {
  const f = fixture();
  for (let index = 0; index < 5; index++) await f.post();
  f.fault('completed');
  assert.equal((await f.post()).status, 503); assert.equal(f.doc.status, 'delivery_pending');
  assert.deepEqual(clone(await f.ctx.settleStuckDelivery({}, { doc: f.doc, now: later() })), { outcome: 'completed' });
  assert.equal(f.doc.status, 'completed'); assert.equal(f.calls, 6); assert.equal(f.refunds, 0);

  const g = fixture();
  for (let index = 0; index < 5; index++) await g.post();
  g.fault('completed'); await g.post();
  g.doc.llmMeta.delivery.groups = g.doc.llmMeta.delivery.groups.slice(0, 4);
  assert.equal(g.ctx.isStuckDeliveryComplete(g.doc), false);
  assert.equal((await g.ctx.settleStuckDelivery({}, { doc: g.doc, now: later() })).outcome, 'retryable');
  assert.equal(g.doc.status, 'generation_failed'); assert.equal(g.refunds, 0);
});
// Trait-First(게이트 B): 새 상담만 시작 때 traitFirst 를 고정하고, 키 없이 시작한 상담은 플래그가 켜져도 끝까지 OFF 이며, 전달은 그대로다.
test('Trait-First 는 시작 때 고정하고 옛 상담은 플래그가 켜져도 OFF 로 같은 여섯 묶음을 전달한다', async () => {
  const ON = { TRAIT_FIRST_SAJU: 'true' };
  const seen = f => { const rows = []; const gen = f.ctx.generateFirstConsultation; f.ctx.generateFirstConsultation = (...args) => { rows.push(args[4].traitFirst); return gen(...args); }; return rows; };
  const on = fixture(); const onSeen = seen(on);
  for (let index = 0; index < 6; index++) await on.post({}, ON);
  assert.equal(on.doc.status, 'completed'); assert.equal(on.calls, 6);
  assert.equal(on.doc.llmMeta.delivery.traitFirst, 'v1'); assert.deepEqual([...new Set(onSeen)], ['v1']);
  const old = fixture(); const oldSeen = seen(old);
  await old.post();
  assert.equal(old.doc.llmMeta.delivery.traitFirst, undefined);
  for (let index = 0; index < 5; index++) await old.post({}, ON);
  assert.equal(old.doc.status, 'completed'); assert.equal(old.calls, 6);
  assert.equal(old.doc.llmMeta.delivery.traitFirst, undefined); assert.deepEqual([...new Set(oldSeen)], [null]);
});
