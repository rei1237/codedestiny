const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const source = fs.readFileSync('app/karma-destiny-ai/KarmaDestinyAiClient.tsx', 'utf8');
const ast = ts.createSourceFile('client.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let handler;
function visit(node) { if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'updateRelationshipContext') handler = node.initializer; ts.forEachChild(node, visit); }
visit(ast);

function declaration(tree, name) {
  let found;
  function collect(node) {
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) found = node.getText(tree);
    if (ts.isVariableDeclaration(node) && node.name.getText(tree) === name) found = 'const ' + node.getText(tree) + ';';
    ts.forEachChild(node, collect);
  }
  collect(tree);
  assert.ok(found, name);
  return found;
}

function evaluate(tree, names, context) {
  const code = names.map(name => declaration(tree, name)).join('\n');
  const { outputText } = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022 } });
  vm.runInContext(outputText, context);
}

test('pair input is validated before payment, and returning to personal mode removes the second birth data', () => {
  const ctx = vm.createContext({
    emptyRelationshipContext: () => ({ scene: '' }), detectLocale: () => 'ko', resets: 0,
    setForm: fn => { ctx.form = fn(ctx.form); }, resetAttempt: () => { ctx.resets++; },
    copy: { requiredInputMessage: 'missing', birthTimeRequiredMessage: 'need-time' },
  });
  evaluate(ast, ['PLACE_PRESETS', 'emptyPartner', 'defaultForm', 'selectConsultationMode', 'updatePartner',
    'toNumberOrUndefined', 'buildConsultationPayload', 'validateConsultationForm'], ctx);
  const run = expression => vm.runInContext(expression, ctx);
  ctx.form = { ...run('defaultForm()'), gender: 'female', birthDate: '1990-03-02', birthTime: '12:20', question: '  어떻게 말할까요?  ' };
  const initial = run('buildConsultationPayload(form)');
  assert.equal('partnerBirthInfo' in initial, false);
  assert.equal('consultationMode' in initial, false);
  run("selectConsultationMode('pair')");
  assert.equal(run('validateConsultationForm(form, copy)'), 'missing');
  run("updatePartner({birthDate:'2023-02-01',calendarType:'lunar',isLeapMonth:true})");
  run("updatePartner({consent:true})");
  assert.equal(run('validateConsultationForm(form, copy)'), 'need-time');
  run("updatePartner({birthTimeUnknown:true,birthTime:'09:15'})");
  assert.equal(ctx.form.partner.consent, false);
  run("updatePartner({consent:true})");
  assert.equal(run('validateConsultationForm(form, copy)'), '');
  const changed = run('buildConsultationPayload(form)');
  assert.equal(changed.consultationMode, 'pair');
  assert.equal(changed.partnerConsent, true);
  assert.equal(changed.partnerBirthInfo.birthTime, '');
  assert.equal(changed.partnerBirthInfo.isLeapMonth, true);
  assert.equal(changed.partnerBirthInfo.birthPlace.longitude, 126.978);
  assert.equal(changed.birthDate, initial.birthDate);
  assert.equal(changed.question, '어떻게 말할까요?');
  run("selectConsultationMode('personal')");
  assert.equal(ctx.form.partner.birthDate, '');
  assert.equal(ctx.form.partner.consent, false);
  assert.deepEqual(run('buildConsultationPayload(form)'), initial);
  assert.equal(ctx.resets, 6);
});

test('changing any partner birth detail requires new consent, but blurring an unchanged field does not', () => {
  const ctx = vm.createContext({ setForm: fn => { ctx.form = fn(ctx.form); }, resetAttempt() {} });
  evaluate(ast, ['PLACE_PRESETS', 'emptyPartner', 'updatePartner'], ctx);
  ctx.form = { partner: { ...vm.runInContext('emptyPartner()', ctx), birthDate: '1994-05-16', consent: true } };
  vm.runInContext("updatePartner({birthDate:'1994-05-16'})", ctx);
  assert.equal(ctx.form.partner.consent, true);
  for (const fields of [{ birthDate: '1994-05-17' }, { calendarType: 'lunar' }, { isLeapMonth: true }, { birthTime: '11:20' },
    { birthTimeUnknown: true }, { place: 'Busan' }, { longitude: '129.07' }, { timezone: 'Asia/Tokyo' }]) {
    ctx.fields = fields;
    vm.runInContext('updatePartner({consent:true});updatePartner(fields)', ctx);
    assert.equal(ctx.form.partner.consent, false);
  }
});

test('initial sign-in keeps the current draft, account changes clear partner data and the previous request key', () => {
  const state = { owner: null, form: { consultationMode: 'pair', partner: { birthDate: '1994-05-16', consent: true } } };
  const idempotencyKeyRef = { current: 'old' };
  const ctx = vm.createContext({
    getAuthState: () => ({ user: state.owner }), useRef: current => ({ current }), usePaidDeliveryScope: callback => callback,
    setMessages() {}, setSessionId() {}, setIntegratedResult() {}, setSummaryCards() {}, setFollowUp() {}, setSending() {}, setError() {},
    setNotice() {}, setTossLeapMonth() {}, setStatus() {}, setRecoveryEpoch() {}, startLockRef: { current: false },
    idempotencyKeyRef, createIdempotencyKey: () => 'new', paymentSurface: 'web',
    emptyRelationshipContext: () => ({}), setForm: form => { state.form = form; },
  });
  evaluate(ast, ['PLACE_PRESETS', 'emptyPartner', 'defaultForm', 'hadOwner', 'captureOwner'], ctx);
  state.owner = { id: 'first' };
  vm.runInContext('captureOwner()', ctx);
  assert.equal(state.form.partner.birthDate, '1994-05-16');
  state.owner = { id: 'second' };
  vm.runInContext('captureOwner()', ctx);
  assert.equal(state.form.consultationMode, 'personal');
  assert.equal(state.form.partner.birthDate, '');
  assert.equal(state.form.partner.consent, false);
  assert.equal(idempotencyKeyRef.current, 'new');
});

test('the action section of a new reading uses the actual habit-change chapter and preserves older results', () => {
  const raw = fs.readFileSync('app/karma-destiny-ai/result/_lib/report-model.ts', 'utf8');
  const { outputText } = ts.transpileModule(raw, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const ctx = vm.createContext({ exports: {} });
  vm.runInContext(outputText, ctx);
  const saved = { schemaVersion: 2, chapters: [
    { id: 'chapter-01', order: 2, title: '지금의 고민', content: '시작', keyTakeaways: ['처음의 요약'] },
    { id: 'chapter-12', order: 13, title: '다음 행동', content: '제안', keyTakeaways: ['즉답하기 전 가능한 시간을 먼저 확인하기'] },
  ] };
  assert.deepEqual(Array.from(ctx.exports.normalizeReport(saved).actionItems), ['처음의 요약', '즉답하기 전 가능한 시간을 먼저 확인하기']);
  const current = { ...saved, integratedResult: { relationshipAnalysis: { version: 2, partnerChartAvailable: true } } };
  assert.deepEqual(Array.from(ctx.exports.normalizeReport(current).actionItems), ['즉답하기 전 가능한 시간을 먼저 확인하기']);
});

function webCheckoutFixture(stage) {
  const events = [], requests = [], startLockRef = { current: false };
  const idempotencyKeyRef = { current: 'old-request' };
  let owner = 'first', release, reached, resume, captures = 0;
  const pending = new Promise(resolve => { release = resolve; });
  const waiting = new Promise(resolve => { reached = resolve; });
  const pause = async point => {
    if (point !== stage) return;
    reached();
    await pending;
  };
  const ctx = vm.createContext({
    paymentSurface: 'web', FEATURE_KEY: 'karma-destiny-ai-consultation', copy: {}, isBusy: false,
    form: { partnerBirthInfo: { birthDate: '1994-05-16' } }, startLockRef, idempotencyKeyRef,
    useCallback: fn => fn, captureOwner: () => { captures++; const submitted = owner; return () => submitted === owner; },
    buildConsultationPayload: form => form, validateConsultationForm: () => '', buildBillingGateInput: () => ({}),
    usePaidResume: (_key, callback) => { resume = callback; return value => value; },
    packPaidResumeArg: value => value, unpackPaidResumeArg: value => value, asRecord: value => value,
    beginPaidFeatureGateCheck() {}, primePaymentEligibility() {}, holdPaidFeatureGateOpen() {},
    completePaidFeatureGateCheck: () => events.push('approved'), releasePaidFeatureGate: () => events.push('released'),
    failPaidFeatureGateCheck: () => events.push('failed'), setError: error => events.push(error), setNotice() {},
    setStatus: status => events.push(status), setMessages() {}, setSessionId: id => events.push(id),
    setAccessType() {}, setSummaryCards() {}, setIntegratedResult() {}, window: { location: { replace: url => events.push(url) } },
    runCommonBillingGate: async () => {
      events.push('billing');
      await pause('billing');
      return { billingGate: {} };
    },
    postJson: async (path, payload) => {
      requests.push({ path, payload, owner });
      if (path.endsWith('/ensure-access')) {
        await pause('access');
        await pause('approval');
        await pause('failure');
        if (stage === 'failure') throw new Error('old account');
        return { payload: stage === 'approval' ? { ok: true, accessToken: 'first-token' } : { ok: false, reason: 'PAYMENT_REQUIRED' } };
      }
      await pause('start');
      return { payload: { ok: true, status: 'completed', sessionId: 'first-report' } };
    },
  });
  evaluate(ast, ['startConsultation', 'buildResume', 'handleSubmit'], ctx);
  return {
    submit: () => vm.runInContext('handleSubmit({preventDefault(){}})', ctx),
    resume: () => resume({ idempotencyKey: 'old-request', payload: ctx.form }, { payload: {} }),
    async switchAtPause() {
      await waiting;
      owner = 'second';
      idempotencyKeyRef.current = 'new-request';
      startLockRef.current = true; // second owner has already submitted a fresh request
      events.length = 0;
      release();
    },
    requests, events, startLockRef, captures: () => captures,
  };
}

for (const stage of ['access', 'approval', 'billing', 'failure', 'start', 'resume']) {
  test('web checkout ignores a stale owner at ' + stage + ' and leaves the next submit locked', async () => {
    const fixture = webCheckoutFixture(stage === 'resume' ? 'start' : stage);
    const first = stage === 'resume' ? fixture.resume() : fixture.submit();
    await fixture.switchAtPause();
    await first;
    assert.equal(fixture.captures(), 1);
    assert.equal(fixture.requests.some(row => row.owner !== 'first'), false);
    assert.equal(fixture.requests.filter(row => row.path.endsWith('/start')).length, ['start', 'resume'].includes(stage) ? 1 : 0);
    assert.deepEqual(fixture.events, []);
    assert.equal(fixture.startLockRef.current, true);
  });
}

test('authorized web pair checkout delivers the same input with the original request key', async () => {
  const fixture = webCheckoutFixture('none');
  await fixture.submit();
  assert.equal(fixture.captures(), 1);
  assert.equal(fixture.requests.length, 2);
  assert.equal(fixture.requests[1].payload.partnerBirthInfo.birthDate, '1994-05-16');
  assert.equal(fixture.requests[1].payload.requestId, 'old-request');
  assert.equal(fixture.startLockRef.current, false);
  assert.equal(fixture.events.at(-1), '/karma-destiny-ai/result?sessionId=first-report');
});

test('web result asks only against the saved report, retries one pending question and ignores a session mismatch', async () => {
  const raw = fs.readFileSync('app/karma-destiny-ai/result/KarmaDestinyAiResultClient.tsx', 'utf8');
  const tree = ts.createSourceFile('result.tsx', raw, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const calls = [], messages = [], questions = [], errors = [];
  const original = { status: 'completed', sessionId: 'mine', saved: true };
  const replies = [{ status: 409, retryable: true }, { status: 'generating' }, { ...original, messages: [{ role: 'assistant', content: '답변' }] },
    { ...original, sessionId: 'other', messages: [{ role: 'assistant', content: '다른 상담' }] }];
  const ctx = vm.createContext({
    paymentSurface: 'web', followQuestion: ' 다툰 뒤 첫마디는요? ', result: original, useCallback: fn => fn,
    followLockRef: { current: null }, authorityRevisionRef: { current: 1 }, captureOwner: () => () => true,
    copy: {}, tossLocale: 'ko', tossLogin: '', tossDeniedMessage: '', tossUncertain: '', tossRefunded: '',
    TOSS_FOLLOW_FAILURE: { ko: ['retry', 'support'] }, window: { setTimeout: callback => callback() },
    setFollowSending() {}, setFollowError: e => errors.push(e), setResult: result => messages.push(result),
    setFollowQuestion: question => questions.push(question),
    requestJson: async (url, init, _copy, strict) => {
      calls.push([url, JSON.parse(init.body), strict]);
      const next = replies.shift();
      if (next.status === 409) throw next;
      return next;
    },
  });
  evaluate(tree, ['sendTossFollowUp'], ctx);
  const ask = () => vm.runInContext('sendTossFollowUp({preventDefault(){}})', ctx);
  await ask();
  const sent = ['/api/karma-destiny-ai/message', { sessionId: 'mine', message: '다툰 뒤 첫마디는요?' }, true];
  assert.deepEqual(calls, [sent, sent, sent]);
  assert.equal(messages[0].messages[0].content, '답변');
  await ask();
  assert.equal(errors.at(-1), 'retry');
  assert.equal(messages.length, 1);
  assert.deepEqual(questions, ['']);
  ctx.result = { ...original, saved: false };
  await ask();
  assert.equal(calls.length, 4);
});
test('editing the relationship preserves birth fields and resets the paid attempt', () => {
  let state = { birthDate: '1993-07-21', relationshipContext: { scene: 'old' } };
  let resets = 0;
  const context = vm.createContext({ setForm: fn => { state = fn(state); }, resetAttempt: () => { resets++; } });
  vm.runInContext(ts.transpileModule('var run = ' + handler.getText(ast), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, context);
  context.run({ person: 'A', scene: 'changed' });
  assert.equal(state.birthDate, '1993-07-21');
  assert.equal(state.relationshipContext.scene, 'changed');
  assert.equal(resets, 1);
  context.run({});
  assert.equal(resets, 2);
});
