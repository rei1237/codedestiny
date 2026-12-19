const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const source = fs.readFileSync('src/features/neo-war-room/NeoOperationRoomPage.tsx', 'utf8');
const handler = source.slice(source.indexOf('  async function handleSubmit('), source.indexOf('\n  function resetPendingFlow'));
function fixture({ status = 401, gateOk = true, errorCode = 'PAYMENT_CANCELLED', invalid = false, preflight = null, flowV2 = false, surface = 'web' } = {}) {
  const calls = [], states = {};
  const ctx = {
    Error, Boolean, Object, String, Number,
    historySelection: { current: null }, birthState: { birth: {} }, LIFE_CALIBRATION_INPUT_ENABLED: false,
    paymentSurface: surface, FLOW_V2: flowV2, hasRecoveryOrder: false, rememberTossTeaPrice: () => {}, tossPrice: null, tossCopy: new Proxy({}, { get: (_, key) => key }), assertNeoWarRoomIdempotencyKeyStored: () => {}, neoTossAccessError: () => '', clearTossAccess: () => {}, canStart: true, draftOwner: '', busy: false, submitLockRef: { current: false }, pendingAccess: null,
    idempotencyKeyRef: { current: '' }, idempotencyFingerprintRef: { current: '' },
    validationInput: {}, dialogueLocale: 'ko', FEATURE_KEY: 'neo-operation-room-consultation', FEATURE_TITLE: '네오',
    NEO_WAR_ROOM_ACCESS_ENDPOINT: '/ensure-access', API_ENDPOINTS: { ensureAccess: '/ensure-access' },
    registryConsultPrice: { amountKRW: 20000, label: '20,000원' },
    paidGateCopy: new Proxy({}, { get: (_, key) => key }),
    captureOwner: () => () => true,
    validateNeoWarRoomInput: () => invalid ? ['missing'] : [],
    createNeoWarRoomInputFingerprint: () => 'fingerprint', resolveNeoWarRoomIdempotencyKey: () => 'same-request-12345',
    buildNeoWarRoomAccessPayload: (_, idempotencyKey) => ({ idempotencyKey }),
    beginPaidFeatureGateCheck: () => {}, completePaidFeatureGateCheck: () => {}, failPaidFeatureGateCheck: () => {},
    runAccessCheckWithTransientRetry: fn => fn(),
    postJson: async (path, body, key) => { calls.push({ preflight: path, key, body }); if (preflight instanceof Error) throw preflight; return { response: { status }, data: preflight || { ok: false, reason: status === 401 ? 'LOGIN_REQUIRED' : 'DB_DEGRADED' } }; },
    openPaymentSheet: async (input, display) => { calls.push({ sheet: input, display }); return gateOk ? { ok: true, data: { paymentId: 'sheet-verified' } } : { ok: false, error: { code: errorCode } }; },
    isRetriableResultPollFailure: code => code === 503,
    runBillingCoinGate: async input => { calls.push({ gate: input }); return gateOk ? { ok: true, data: { paymentId: 'verified' } } : { ok: false, error: { code: errorCode } }; },
    buildResume: x => x, packPaidResumeArg: x => x,
    asRecord: x => x || {}, toText: x => String(x || ''),
    extractPaymentContext: result => result.data,
    startBriefing: async (id, payload, access) => calls.push({ start: id, payload, access }),
    getNeoErrorCopy: x => x,
  };
  for (const name of handler.match(/\bset[A-Z]\w+/g) || []) ctx[name] = value => { states[name] = value; };
  vm.runInNewContext(ts.transpileModule(`${handler}\nglobalThis.submit = handleSubmit;`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, ctx);
  return { calls, states, ctx, run: () => ctx.submit({ preventDefault() {} }) };
}
// 2026-12-19: 운영 워커는 neo 를 PREPARED_PRODUCTS 로 보고 차감 전에 ensure-access 가 맡긴 입력을 확인한다
// (worker/payments/ggul-delivery.js assertGgulDeliveryPrepared). 웹은 결제 전에 ensure-access 를 한 번 부르되,
// 비로그인·일시 장애·네트워크 실패가 결제창 진입을 막지 않는다(2026-10-05 계약 유지).
test('web registers the consultation input via ensure-access before checkout, and a guest still enters checkout', async () => {
  const f = fixture(); await f.run();
  assert.equal(f.calls[0]?.preflight, '/ensure-access');
  assert.equal(f.calls[0]?.key, 'same-request-12345');
  assert.equal(f.calls[1]?.gate.featureKey, 'neo-operation-room-consultation');
  assert.equal(f.calls[1]?.gate.requestId, 'same-request-12345');
  assert.equal(f.calls[2]?.start, 'same-request-12345');
});
test('an unavailable or failing preflight cannot prevent checkout, and verified evidence reaches start', async () => {
  for (const preflight of [null, new Error('offline')]) {
    const f = fixture({ status: 503, preflight }); await f.run();
    assert.equal(f.calls.length, 3); assert.equal(f.calls[2].access.paymentId, 'verified');
  }
});
test('existing access from ensure-access starts with its token and never opens checkout', async () => {
  const f = fixture({ status: 200, preflight: { ok: true, accessToken: 'neo-token', accessType: 'admin' } }); await f.run();
  assert.equal(f.calls.some(c => c.gate || c.sheet), false);
  assert.equal(f.calls[1].start, 'same-request-12345');
  assert.equal(f.calls[1].access.accessToken, 'neo-token');
});
test('toss surface keeps its own flow without the web preflight', async () => {
  const f = fixture({ surface: 'toss' }); await f.run();
  assert.equal(f.calls.some(c => c.preflight), false);
  assert.equal(f.calls[0]?.gate.featureKey, 'neo-operation-room-consultation');
});
test('FLOW_V2 opens the payment sheet with the same gate input instead of the shared gate', async () => {
  const f = fixture({ flowV2: true }); await f.run();
  assert.equal(f.calls.some(c => c.gate), false);
  assert.equal(f.calls[1].sheet.requestId, 'same-request-12345');
  assert.equal(f.calls[1].sheet.featureKey, 'neo-operation-room-consultation');
  assert.equal(f.calls[1].display.productName, '네오');
  assert.equal(f.calls[2].access.paymentId, 'sheet-verified');
});
test('cancelled or denied checkout never starts generation', async () => {
  for (const errorCode of ['PAYMENT_CANCELLED', 'AUTH_REQUIRED', 'PAYMENT_VERIFY_FAILED']) {
    const f = fixture({ gateOk: false, errorCode }); await f.run();
    assert.equal(f.calls.filter(c => c.gate).length, 1); assert.equal(f.calls.some(c => c.start), false);
  }
});
test('invalid input and duplicate submit cannot enter checkout', async () => {
  const invalid = fixture({ invalid: true }); await invalid.run(); assert.equal(invalid.calls.length, 0);
  const f = fixture(); await Promise.all([f.run(), f.run()]); assert.equal(f.calls.filter(c => c.gate).length, 1);
});
test('retries keep the same payment request and mobile resume payload', async () => {
  const f = fixture({ gateOk: false }); await f.run(); await f.run();
  const inputs = f.calls.filter(c => c.gate).map(c => c.gate);
  assert.equal(inputs[0].idempotencyKey, inputs[1].idempotencyKey);
  assert.equal(inputs[0].resume.payload.idempotencyKey, inputs[0].idempotencyKey);
});
test('selected history changes only the owned birth payload after the payment fingerprint', async () => {
  for (const [enabled, edited, expected] of [[false, false, undefined], [true, true, undefined], [true, false, 'owned-card']]) {
    const f = fixture();
    const savedBirth = { birthDate: '1993-05-14' };
    f.ctx.birthState.birth = edited ? { ...savedBirth } : savedBirth;
    f.ctx.historySelection.current = { profileId: 'owned-card', birth: savedBirth };
    f.ctx.LIFE_CALIBRATION_INPUT_ENABLED = enabled;
    await f.run();
    const [checkout, started] = f.calls.filter(c => c.gate || c.start);
    assert.equal(checkout.gate.resume.inputFingerprint, 'fingerprint');
    assert.equal(checkout.gate.requestId, 'same-request-12345');
    assert.equal(started.payload.historyProfileId, expected);
    assert.equal(checkout.gate.resume.payload.historyProfileId, expected);
  }
});
