/** @jest-environment node */
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const crypto = require('node:crypto');
function handler(file, name, overrides = {}) {
  const source = fs.readFileSync(require.resolve('../../worker/routes/' + file + '.js'), 'utf8');
  const ast = ts.createSourceFile(file + '.js', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const node = ast.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === name);
  if (!node) throw new Error('Missing real handler ' + name);
  const denied = jest.fn(async () => { throw Object.assign(new Error('storage unavailable'), { code: 'DELIVERY_INPUT_STORAGE_UNAVAILABLE', status: 503 }); });
  const paid = jest.fn(async () => { throw new Error('payment must not run'); });
  const input = { ok: true, inputHash: 'hash', idempotencyKey: 'native-prepared-001', question: 'my question', field: {}, evidencePack: {} };
  const context = { Request, Response, URL, JSON, Date, console: { info() {}, warn() {}, error() {} },
    FEATURE_KEY: file === 'naming-prompt' ? 'premium-naming-prompt' : file,
    PAID_FEATURE_ACCESS_USER_PROJECTION: {},
    CELESTIAL_FEATURE_KEY: 'tarot-celestial-harmony', CELESTIAL_RESULT_VERSION: 'test', MESSAGES: {},
    readJson: request => request.json(), getOptionalUserFromRequest: async () => ({ userId: 'owner' }), requireAuth: async () => ({ userId: 'owner' }),
    nativeTossContext: () => null, registerPreparedGgulDelivery: denied,
    normalizeInput: () => input, normalizeConsultationInput: body => ({ ...input, input: body }), normalizeCompassReportInput: () => input,
    normalizeBirthBody: body => body.birth, isValidBirth: () => true, computeInputHash: async () => 'hash',
    normalize: () => input, calculateLoveSecretAiSaju: () => ({}),
    normalizeId: String, clean: value => String(value || ""), text: value => String(value || ""), readIdempotencyKey: (_request, body) => body.requestId,
    logKarmaAi() {}, safeLogPayload: value => value, logSukyoAi() {}, normalizeConsultationType: () => 'solo',
    resolveUser: async () => ({}), inputHash: async () => 'hash', buildInputHash: () => 'hash',
    prepareNamingInput: async () => ({ inputHash: 'hash', sajuEvidence: { evidenceHash: 'facts' } }),
    checkRateLimit: () => true, normalizeRequest: body => body, resolveFortuneTeaHouseFeatureKey: () => 'fortune-tea-house-tarot-consultation',
    readFortuneTeaRequestId: body => body.requestId, fortuneTeaRequestHash: () => 'hash',
    buildCelestialMelodyReading: () => ({ reading: {} }), celestialPreparedHash: body => crypto.createHash('sha256').update(JSON.stringify(body.cards)).digest('hex'),
    getPricing: paid, canAccessPaidFeature: paid, resolveEnsureAccess: paid, verifyFortuneTeaHouseConsultAccess: paid,
    json: (body, options = {}) => new Response(JSON.stringify(body), { status: options.status || 200 }),
    ...overrides,
  };
  vm.createContext(context); vm.runInContext(node.getText(ast).replace(/^export /, '') + ';globalThis.invoke=' + name, context);
  return { invoke: context.invoke, denied, paid, context };
}
const body = { requestId: 'native-prepared-001', idempotencyKey: 'native-prepared-001', birth: { date: '1990-01-01' }, input: { nickname: 'original' }, cards: Array.from({ length: 11 }, (_, i) => ({ card: i })) };
test.each([
  ['nakshatra-ai', 'handleEnsureAccess'], ['sukuyo-compatibility-ai', 'handleEnsureAccess'], ['karma-destiny-ai', 'handleEnsureAccess'],
  ['relationship-boundary-test', 'handlePrepare'], ['naming-prompt', 'handleCheckout'], ['human-design-report', 'handlePreparedInput'],
  ['destiny-compass-ai', 'handlePreparedInput'], ['celestial-harmony', 'handlePreparedInput'], ['fortune-tea-house', 'handleEnsureAccess'],
])('%s blocks all paid access when original-input storage fails', async (file, name) => {
  const h = handler(file, name);
  await expect(h.invoke(new Request('https://test.invalid/api/' + file + '/prepare', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), { GGUL_DELIVERY_QUEUE: {} })).rejects.toMatchObject({ code: 'DELIVERY_INPUT_STORAGE_UNAVAILABLE' });
  expect(h.denied).toHaveBeenCalledTimes(1);
  expect(h.denied.mock.calls[0][1]).toMatchObject({ userId: 'owner', requestId: body.requestId, body });
  expect(h.paid).not.toHaveBeenCalled();
});
test.each(['nakshatra-ai','sukuyo-compatibility-ai','karma-destiny-ai','relationship-boundary-test','naming-prompt','human-design-report','destiny-compass-ai','celestial-harmony','fortune-tea-house','fortune','heukwol'])('%s rejects a mismatched trusted starter before accessing stored input', async file => {
  const h = handler(file, 'startPreparedConsultationOnServer');
  await expect(h.invoke({}, { service: 'other', userId: 'owner', body })).rejects.toThrow('PREPARED_DELIVERY_OWNER_REQUIRED');
  await expect(h.invoke({}, { service: file, body })).rejects.toThrow('PREPARED_DELIVERY_OWNER_REQUIRED');
});

const emptyModel = { findOne: () => ({ lean: async () => null }) };
function existingOnlyContext() {
  return { connectDb: async () => {}, ACCESS_TOKEN_HEADER: 'x-access',
    PaidExecutionRecord: emptyModel, Payment: emptyModel, PointHistory: emptyModel, MonthlyCreditLedger: emptyModel,
    billingContextFromBody: () => ({}), hasConsumedPassFeature: async () => false,
    hasPaidPayment: async () => null, hasMonthlyConsume: async () => null,
    collectBillingTokens: () => ['native-prepared-001'], billingTokenClauses: () => [], deferredTokenClauses: () => [], paymentTokenClauses: () => [],
    findBillingGateEvidence: async () => null, mongoose: { Types: { ObjectId: { isValid: () => true } } },
    collectBillingEvidenceIds: () => ['native-prepared-001'], buildPointHistoryEvidenceQuery: () => [],
    resolveBillingUsageEvidence: async () => null, withMongoRetry: async (_env, fn) => fn(),
  };
}
test.each(['nakshatra-ai', 'karma-destiny-ai'])('%s missing purchase never falls back to current pass eligibility in a prepared starter', async file => {
  const h = handler(file, 'resolveStartAccess', existingOnlyContext());
  h.context.loadUser = h.paid; h.context.loadBillingUser = h.paid;
  const access = await h.invoke({ request: new Request('https://test.invalid/start'), env: {}, auth: { userId: 'owner', requireExisting: true }, body, normalized: { inputHash: 'hash' }, pricing: {}, idempotencyKey: body.requestId });
  expect(access.ok).toBe(false); expect(h.paid).not.toHaveBeenCalled();
});
test('sukuyo prepared starter rechecks only committed evidence and never settles a new pass', async () => {
  const proof = jest.fn(async () => ({ proven: false }));
  const settle = jest.fn(async () => { throw new Error('new settlement forbidden'); });
  const h = handler('sukuyo-compatibility-ai', 'resolveStartAccess', { ...existingOnlyContext(), loadPerUsePaidAccess: async () => ({ verifyPerUsePayment: proof, settlePerUseAccessDecision: settle }) });
  const result = await h.invoke(new Request('https://test.invalid/start'), {}, { userId: 'owner', requireExisting: true }, body, {}, 'hash');
  expect(result.ok).toBe(false); expect(proof).toHaveBeenCalledWith({}, expect.objectContaining({ requestId: body.requestId, requireExisting: true }));
  expect(settle).not.toHaveBeenCalled(); expect(h.paid).not.toHaveBeenCalled();
});
test.each(['nakshatra-ai','sukuyo-compatibility-ai','karma-destiny-ai','relationship-boundary-test','naming-prompt','human-design-report','destiny-compass-ai','celestial-harmony','fortune-tea-house','fortune','heukwol'])('%s supplies existing-only authority through an internal argument, never the HTTP body', async file => {
  const start = jest.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 202 }));
  const h = handler(file, 'startPreparedConsultationOnServer', {
    preparedGgulRequest: (_env, intent, path) => new Request('https://test.invalid' + path, { method: 'POST', body: JSON.stringify({ ...intent.body, requestId: intent.requestId }) }),
    handleStart: start, handleGenerate: start, handleReport: start, handleConsult: start, handleHeukwolRoutes: start, routeHeukwol: start, handleSajuAIPrompt: start,
    Payment: emptyModel, PAYMENT_SUCCESS_STATUSES: new Set(['paid']),
  });
  await h.invoke({}, { service: file, userId: 'owner', requestId: body.requestId, body });
  expect(start).toHaveBeenCalledTimes(1);
  expect(start.mock.calls[0]).toContainEqual({ userId: 'owner', requireExisting: true });
  expect(await start.mock.calls[0][0].json()).not.toHaveProperty('requireExisting');
});

test('heukwol preparation pins verified profile birth before any access check', async () => {
  const save = jest.fn(async () => ({})), birth = { date: '1990-05-15', time: '14:30', gender: 'female' };
  const h = handler('heukwol', 'routeHeukwol', { HEUKWOL_FEATURE_KEY: 'heukwol-warning-consultation', heukwolUserId: auth => auth.userId,
    registerPreparedGgulDelivery: save, connectDb: async () => {}, ServiceExecutionTransaction: emptyModel,
    ProfileCard: { findOne: () => ({ lean: async () => ({ profileId: 'profile' }) }) },
    heukwolProfileBirth: () => birth, buildHeukwolAnalysis: () => ({ year: 2027, method: 'verified' }),
    heukwolDeliveryV2Enabled: () => true, heukwolReportV3Enabled: () => false,
    selectRemedyFacts: () => null, getBillingFeaturePricing: () => ({ pricing: {} }),
    executionKey: id => id, digest: () => 'hash', handleRouteError: error => { throw error; },
  });
  const response = await h.invoke(new Request('https://test.invalid/api/heukwol/prepare', { method: 'POST', body: JSON.stringify({ requestId: body.requestId, profileId: 'profile', year: 2027, question: '원래 상담에서 궁금한 질문입니다', preparedBirth: { date: 'forged' } }) }), {});
  expect(response.status).toBe(200);
  expect(save.mock.calls[0][1].body.preparedBirth).toEqual(birth); expect(h.paid).not.toHaveBeenCalled();
});
test('human design trusted starter passes existing-only to the payment verifier', async () => {
  const proof = jest.fn(async () => ({ proven: false }));
  const h = handler('human-design-report', 'handleStart', { assertPreparedGgulInput: async () => null,
    resolveLocale: () => 'ko', reportKeyOf: () => 'key', findReport: async () => null, findArchivedChart: async () => null,
    verifyPerUsePayment: proof, logPerUsePaymentProof() {}, COIN_PRICE: 1, AMOUNT_KRW: 1, noStore: {},
  });
  const response = await h.invoke(new Request('https://test.invalid/start', { method: 'POST', body: JSON.stringify(body) }), {}, { userId: 'owner', requireExisting: true });
  expect(response.status).toBe(402);
  expect(proof).toHaveBeenCalledWith({}, expect.objectContaining({ requestId: body.requestId, requireExisting: true }));
});


test.each(['handleEnsureAccess', 'handleConsult'])('tea %s keeps transient auth failure retryable before preparation', async name => {
  const h = handler('fortune-tea-house', name, {
    getOptionalUserFromRequest: async () => { throw Error('temporary database error'); },
    isTransientMongoError: () => true,
    buildFortuneTeaAccessDegradedResponse: () => Response.json({ ok: false, retryable: true, reason: 'ACCESS_CHECK_DEGRADED' }, { status: 503 }),
  });
  const response = await h.invoke(new Request('https://test.invalid/api/fortune-tea-house', { method: 'POST', body: JSON.stringify(body) }), { GGUL_DELIVERY_QUEUE: {} });
  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ retryable: true, reason: 'ACCESS_CHECK_DEGRADED' });
  expect(h.denied).not.toHaveBeenCalled(); expect(h.paid).not.toHaveBeenCalled();
});
