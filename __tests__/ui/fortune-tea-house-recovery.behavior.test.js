const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const root = path.join(__dirname, "../..");
const page = fs.readFileSync(path.join(root, "src/features/fortune-tea-house/FortuneTeaHousePage.tsx"), "utf8");
const ast = ts.createSourceFile("page.tsx", page, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function functionSource(name) {
  let result;
  function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) result = node.getText(ast);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(result, name);
  return ts.transpileModule(result, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
}
function hookCallbackSource(name) {
  let result;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === name && node.initializer
      && ts.isCallExpression(node.initializer) && node.initializer.expression.getText(ast) === "useCallback") result = node.initializer.arguments[0].getText(ast);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(result, name);
  return ts.transpileModule(`var ${name} = ${result};`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
}
function effectSource(deps) {
  let result;
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(ast) === "useEffect"
      && node.arguments[1]?.getText(ast) === deps) result = node.arguments[0].getText(ast);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(result, deps);
  return result;
}
function store() {
  const values = new Map();
  return { getItem: key => values.get(key) || null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
}
function recoveryApi(window) {
  const exports = {};
  const source = fs.readFileSync(path.join(root, "src/features/fortune-tea-house/lib/consultRecovery.ts"), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(js, { exports, window, Date });
  return exports;
}
function tossAccessApi() {
  const exports = {};
  const source = fs.readFileSync(path.join(root, "src/features/fortune-tea-house/lib/tossAccessBoundary.ts"), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(js, { exports, Error });
  return exports;
}
const input = { consultationMode: "saju", question: "원래 상담 질문", profileId: "profile-a" };
test('actual polling survives 503 without changing evidence and remains bounded', async () => {
  const body={attemptId:'original',billingGate:{paymentId:'original-payment'}};
  const posts=[];let success=true;
  const state={
    FORTUNE_TEA_POLL_BACKOFFS_MS:[0,0,0],window:{setTimeout:fn=>fn()},
    postFortuneTeaConsultRequest:async value=>{
      posts.push(value);
      return {response:{status:success&&posts.length===3?200:503},payload:{code:'RATE_LIMIT_UNAVAILABLE'}};
    },
    isFortuneTeaGenerationPending:()=>false,
  };
  vm.createContext(state);vm.runInContext(functionSource('pollFortuneTeaConsultResult'),state);
  assert.equal((await state.pollFortuneTeaConsultResult(body,()=>false)).response.status,200);
  assert.ok(posts.every(value=>value===body));
  success=false;posts.length=0;
  assert.equal(await state.pollFortuneTeaConsultResult(body,()=>false),null);
  assert.equal(posts.length,3);
  posts.length=0;
  assert.equal(await state.pollFortuneTeaConsultResult(body,()=>true),null);
  assert.equal(posts.length,0);
});
const cup = { id: "cup-a", name: "찻잔", topic: "진로" };
function harness({ window = { localStorage: store(), sessionStorage: store() }, failureStatus = 503, failureReason = "RESULT_STORAGE_UNAVAILABLE", paid = true, saved = null, owner = "user-a", failureExtra = {} } = {}) {
  const api = recoveryApi(window);
  const posts = [];
  let gateCalls = 0;
  let ensureCalls = 0;
  let serial = 0;
  let succeed = false;
  const state = {
    ...api, Error, AbortController, URLSearchParams, console, isSubmitting: false,
    paymentSurface: "web", ...tossAccessApi(),
    // FLOW_V2 결제 시트는 꺼진 경로(기존 게이트)를 검사한다.
    FLOW_V2: false, openPaymentSheet: async () => { throw new Error("FLOW_V2 off: sheet must not open"); },
    trackEvent(_name, properties) { assert.ok(Object.keys(properties).every(key => ["method", "code"].includes(key)), "analytics must not include personal input"); },
    submitLockRef: { current: false }, submitSucceededRef: { current: false },
    consultRunRef: { current: 0 }, unusedPaidAttemptRef: { current: saved },
    pendingProbeRef: { current: false }, wakeBlockedRef: { current: false },
    selectedCup: cup, getAuthState: () => ({ user: { id: owner } }),
    toText: value => String(value || ""), asRecord: value => value || {},
    resolveFortuneTeaFeatureKey: () => "fortune-tea-house-saju-consultation",
    canUseLocalConsultPreview: () => true,
    logSubmitStep() {}, startGenerationProgress() {}, clearGenerationProgressTimer() {}, setQuestionInput(value) { state.input = value; },
    setConsultResult(value) { state.result = value; }, setSubmitError(value) { state.error = value; },
    retryOffer: null, retryBusy: false, setRetryOffer(value) { state.retryOffer = value; }, setRetryBusy(value) { state.retryBusy = value; },
    setIsSubmitting() {}, setGenerationProgress() {}, setNotice(value) { state.notice = value; }, setHoneyDrops() {},
    setHoneyRewardMessage() {}, setHoneyRewardBurstKey() {}, setPartialSections(value) { state.partial = value; },
    authFetch: async () => ({ ok: false }),
    markGenerationComplete() { state.completed = true; }, markGenerationError() {},
    goToStage(value) { state.stage = value; },
    // 사주 초안은 명식이 열린 상태로만 제출된다(닫히면 결제 전에 멈춘다).
    buildFortuneTeaHouseConsultResult: () => ({ body: "LOCAL_PREVIEW", saju: { available: true } }),
    require(moduleName) {
      assert.equal(moduleName, './lib/buildConsultResult', 'only the local draft module may load in this mock');
      return { buildFortuneTeaHouseConsultResult: state.buildFortuneTeaHouseConsultResult };
    },
    createFortuneTeaAttemptId: () => `attempt-${++serial}`,
    beginFortuneTeaAccessGate: async () => {}, completeFortuneTeaAccessGate: async () => {},
    releaseFortuneTeaAccessGate: async () => {}, failFortuneTeaAccessGate: async () => {},
    ensureFortuneTeaAuthReady: async () => {},
    runAccessCheckWithTransientRetry: fn => fn(),
    postFortuneTeaEnsureAccessRequest: async () => { ensureCalls++; return { response: { ok: !paid, status: paid ? 402 : 200 }, payload: { ok: !paid, paymentRequired: paid } }; },
    isRetriableResultPollFailure: () => false, buildResume: value => value, packPaidResumeArg: JSON.stringify,
    runFortuneTeaBillingGate: async () => { gateCalls++; return { featureKey: "fortune-tea-house-saju-consultation", data: { paymentId: "original-payment" } }; },
    buildFortuneTeaBillingEvidenceBody: (body, draft, featureKey, billingGate) => ({ ...body, draftResult: draft, featureKey, billingGate }),
    postFortuneTeaConsultRequest: async body => {
      posts.push(JSON.parse(JSON.stringify(body)));
      if (!succeed && failureStatus === 0) throw new Error("MOCK_RESPONSE_LOST");
      return succeed ? { response: { ok: true, status: 200 }, payload: { ok: true, result: { resultId: body.attemptId, body: "SAVED_RESULT" } } }
        : { response: { ok: false, status: failureStatus }, payload: { ok: false, reason: failureReason, message: "저장 확인 실패", ...failureExtra } };
    },
    isFortuneTeaGenerationPending: () => false, normalizeHoneyDropsState: () => null,
    pollFortuneTeaConsultResult: async () => null,
    buildFortuneTeaGenerationPendingError: message => Object.assign(new Error(message || '상담 이어가기'), {generationPending:true}),
    Date: { now: (() => { let n = 0; return () => (n += 2000); })() },
    window: { ...window, location: window.location || { search: '' }, setTimeout: fn => { fn(); return 1; }, clearTimeout() {} },
  };
  vm.createContext(state);
  vm.runInContext(functionSource("submitQuestion"), state);
  // 마운트 복구 effect 가 이 probe 를 호출하므로 effect 를 실행하는 모든 테스트에 정의가 필요하다.
  vm.runInContext(hookCallbackSource("probeFortuneTeaPending"), state);
  return { state, posts, api, window, submit: value => state.submitQuestion(value || input),
    succeed: () => { succeed = true; }, gateCalls: () => gateCalls, ensureCalls: () => ensureCalls };
}

for (const paid of [true, false]) {
  test(`${paid ? "paid" : "pass"} initial 503 resumes to result without a second gate`, async () => {
    const h=harness({paid,failureStatus:503});
    let retried;
    h.state.pollFortuneTeaConsultResult=async body=>{
      retried=body;
      return {response:{ok:true,status:200},payload:{ok:true,result:{resultId:body.attemptId,body:'SAVED_RESULT'}}};
    };
    await h.submit();
    assert.equal(h.state.completed,true);
    assert.deepEqual(JSON.parse(JSON.stringify(retried)),h.posts[0]);
    assert.equal(h.gateCalls(),paid?1:0);
    assert.equal(h.ensureCalls(),1);
    assert.equal(h.api.readFortuneTeaRecovery('user-a'),null);
  });
  for (const failureStatus of [503, 409, 402, 0]) {
    test(`${paid ? "paid" : "pass"} ${failureStatus}: refresh retains original request and never reopens gate`, async () => {
      const first = harness({ paid, failureStatus });
      await first.submit();
      assert.equal(first.state.completed, undefined);
      assert.equal(first.state.submitSucceededRef.current, false);
      assert.equal(first.state.stage, "questionInput");
      const saved = first.api.readFortuneTeaRecovery("user-a");
      assert.ok(saved);
      const refreshed = harness({ paid, window: first.window, saved });
      refreshed.succeed();
      await refreshed.submit({ ...input, question: "수정된 질문" });
      assert.deepEqual(refreshed.posts[0], first.posts[0]);
      assert.equal(refreshed.gateCalls(), 0);
      assert.equal(refreshed.ensureCalls(), 0);
      assert.equal(refreshed.state.submitSucceededRef.current, true);
      assert.equal(refreshed.api.readFortuneTeaRecovery("user-a"), null);
    });
  }
}

test("confirmed pass refund ends only the failed attempt and a manual retry checks access with a new key", async () => {
  const h = harness({ paid: false, failureStatus: 409, failureReason: "PASS_ALREADY_REFUNDED" });
  await h.submit({ ...input, attemptId: "old-refunded-attempt" });
  assert.equal(h.state.completed, undefined);
  assert.equal(h.state.unusedPaidAttemptRef.current, null);
  assert.equal(h.api.readFortuneTeaRecovery("user-a"), null);
  assert.equal(h.state.input.attemptId, undefined);
  assert.equal(h.state.input.question, input.question);
  h.succeed();
  await h.submit(h.state.input);
  assert.notEqual(h.posts[0].attemptId, h.posts[1].attemptId);
  assert.equal(h.ensureCalls(), 2);
  assert.equal(h.gateCalls(), 0);
  assert.equal(h.state.completed, true);
});

test("blocked storage retains in-page request; API failure cannot become local preview success", async () => {
  const blocked = {};
  for (const key of ["localStorage", "sessionStorage"]) Object.defineProperty(blocked, key, { get() { throw new Error("blocked"); } });
  const h = harness({ window: blocked });
  await h.submit();
  assert.ok(h.state.unusedPaidAttemptRef.current);
  assert.equal(h.state.completed, undefined);
  h.succeed();
  await h.submit();
  assert.equal(h.gateCalls(), 1);
  assert.deepEqual(h.posts[0], h.posts[1]);
});

test("owner scoping, corrupted records and stale completions cannot expose or erase another attempt", async () => {
  const h = harness();
  await h.submit();
  assert.equal(h.api.readFortuneTeaRecovery("user-b"), null);
  const saved = h.api.readFortuneTeaRecovery("user-a");
  const next = { ...saved, attemptId: "new", requestPayload: { ...saved.requestPayload, attemptId: "new", requestId: "new", idempotencyKey: "new" } };
  h.api.saveFortuneTeaRecovery(next);
  h.api.clearFortuneTeaRecovery("user-a", saved.attemptId);
  assert.equal(h.api.readFortuneTeaRecovery("user-a").attemptId, "new");
  h.window.localStorage.setItem("cd_tea_consult_recovery:user-a", "broken");
  assert.equal(h.api.readFortuneTeaRecovery("user-a"), null);
});


test("actual recovery effect restores after login and clears visible state on account switch", async () => {
  const h = harness();
  await h.submit();
  let effect;
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(ast) === "useEffect"
      && node.arguments[1]?.getText(ast) === "[recoveryOwner]") effect = node.arguments[0].getText(ast);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(effect);
  Object.assign(h.state, {
    recoveryOwnerRef: { current: "" }, recoveryOwner: "user-a",
    setSelectedCup: value => { h.state.cup = value; },
    setStage: value => { h.state.stage = value; },
  });
  const run = () => vm.runInContext(ts.transpileModule(`(${effect})();`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, h.state);
  run();
  assert.equal(h.state.stage, "questionInput");
  assert.equal(h.state.input.question, input.question);
  h.state.recoveryOwner = "user-b";
  run();
  assert.equal(h.state.unusedPaidAttemptRef.current, null);
  assert.equal(h.state.cup, null);
  assert.equal(h.state.stage, "landing");
  h.state.recoveryOwner = "user-a";
  run();
  assert.equal(h.state.unusedPaidAttemptRef.current.attemptId, h.posts[0].attemptId);
  assert.equal(h.state.stage, "questionInput");
});


test('actual poll shows each saved wave and keeps the same request until completed', async () => {
  const body = {attemptId: 'original', requestId:'original', billingGate:{paymentId:'paid'}};
  const posted = [], progress = [];
  const state = {
    FORTUNE_TEA_POLL_BACKOFFS_MS: [0,0,0], window:{setTimeout:fn=>fn()},
    postFortuneTeaConsultRequest: async value => {
      posted.push(value);
      return posted.length < 3 ? {response:{status:202},payload:{ok:true,status:'generating',retryable:true,completedSections:[{key:'part-'+posted.length,body:'saved'}]}} : {response:{status:200},payload:{ok:true,result:{resultId:'saved'}}};
    },
    isFortuneTeaGenerationPending: response => response.status===202,
    buildFortuneTeaGenerationPendingError: message=>new Error(message),
  };
  vm.createContext(state);vm.runInContext(functionSource('pollFortuneTeaConsultResult'),state);
  const result = await state.pollFortuneTeaConsultResult(body,()=>false,value=>progress.push(value));
  assert.equal(result.response.status,200);assert.equal(progress.length,2);
  assert.ok(posted.every(value=>value===body));
  state.postFortuneTeaConsultRequest=async()=>({response:{status:202},payload:{retryable:false,completedSections:[]}});
  await assert.rejects(state.pollFortuneTeaConsultResult(body,()=>false),/생성 한도/);
});

test('actual owner effect restores a server checkpoint without local storage or a payment gate', async () => {
  const h = harness();let effect;
  function visit(node){if(ts.isCallExpression(node)&&node.expression.getText(ast)==='useEffect'&&node.arguments[1]?.getText(ast)==='[recoveryOwner]')effect=node.arguments[0].getText(ast);ts.forEachChild(node,visit);}
  visit(ast);
  const body={...input,attemptId:'original',requestId:'original',idempotencyKey:'original',featureKey:'fortune-tea-house-saju-consultation',selectedTeaCupId:cup.id,billingGate:{paymentId:'paid'}};
  Object.assign(h.state,{
    recoveryOwnerRef:{current:''},recoveryOwner:'user-a',
    setSelectedCup:value=>{h.state.cup=value;},setStage:value=>{h.state.stage=value;},
    getTeaHouseCupById:()=>cup,
    authFetch:async()=>({status:202,json:async()=>({requestPayload:body,completedSections:[{key:'part',title:'저장한 장',body:'saved narrative'}]})}),
  });
  vm.runInContext(functionSource('buildFortuneTeaQuestionInputFromRequestPayload'),h.state);
  vm.runInContext(ts.transpileModule(`(${effect})();`,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,h.state);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(h.state.stage,'questionInput');assert.equal(h.state.partial[0].body,'saved narrative');
  assert.equal(h.state.unusedPaidAttemptRef.current.attemptId,'original');
  assert.deepEqual(h.state.unusedPaidAttemptRef.current.requestPayload,body);
  assert.equal(h.gateCalls(),0);assert.equal(h.posts.length,0);
});

const wakeBody = { ...input, attemptId: "original", requestId: "original", idempotencyKey: "original",
  featureKey: "fortune-tea-house-tarot-consultation", selectedTeaCupId: cup.id, billingGate: { paymentId: "paid" } };
function wakeHarness({ owner = "user-a", respond = () => ({ status: 204 }) } = {}) {
  const h = harness({ owner });
  const listeners = new Map();
  const fetches = [];
  const bind = target => Object.assign(target, {
    addEventListener(type, fn) { listeners.set(type, [...(listeners.get(type) || []), fn]); },
    removeEventListener(type, fn) { listeners.set(type, (listeners.get(type) || []).filter(item => item !== fn)); },
  });
  Object.assign(h.state, {
    recoveryOwner: owner, recoveryOwnerRef: { current: owner },
    setSelectedCup: value => { h.state.cup = value; }, setStage: value => { h.state.stage = value; },
    getTeaHouseCupById: () => cup, navigator: { onLine: true },
    document: bind({ visibilityState: "visible" }), window: bind({ ...h.state.window }),
    authFetch: async () => { fetches.push(1); return respond(); },
  });
  vm.runInContext(functionSource("buildFortuneTeaQuestionInputFromRequestPayload"), h.state);
  vm.runInContext(ts.transpileModule(`var __cleanup = (${effectSource("[recoveryOwner, probeFortuneTeaPending]")})();`,
    { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, h.state);
  return { ...h, fetches,
    fire: (type, event) => (listeners.get(type) || []).forEach(fn => fn(event)),
    listenerCount: () => [...listeners.values()].reduce((sum, list) => sum + list.length, 0),
    cleanup: () => h.state.__cleanup(),
    settle: () => new Promise(resolve => setImmediate(resolve)) };
}

test("깨어남 복구는 bfcache 복귀에서만 돌고 한 번의 복귀에 조회 한 번만 쓴다", async () => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const wake = wakeHarness({ respond: () => gate });
  wake.fire("pageshow", { type: "pageshow", persisted: false });
  assert.equal(wake.fetches.length, 0);
  wake.fire("pageshow", { type: "pageshow", persisted: true });
  assert.equal(wake.fetches.length, 1);
  wake.fire("focus", { type: "focus" });
  wake.fire("visibilitychange", { type: "visibilitychange" });
  wake.fire("online", { type: "online" });
  assert.equal(wake.fetches.length, 1);
  release({ status: 202, json: async () => ({ requestPayload: wakeBody, completedSections: [{ key: "part", title: "저장한 장", body: "saved narrative" }] }) });
  await wake.settle();
  assert.equal(wake.state.stage, "questionInput");
  assert.equal(wake.state.partial[0].body, "saved narrative");
  assert.equal(wake.state.unusedPaidAttemptRef.current.attemptId, "original");
  assert.deepEqual(wake.state.unusedPaidAttemptRef.current.requestPayload, wakeBody);
  assert.equal(wake.gateCalls(), 0);
  assert.equal(wake.posts.length, 0);
  wake.cleanup();
  wake.fire("focus", { type: "focus" });
  assert.equal(wake.fetches.length, 1);
});

test("깨어남 복구는 진행 중인 유료 생성도 이미 열린 결과도 건드리지 않는다", async () => {
  const wake = wakeHarness({ respond: () => ({ status: 202, json: async () => ({ requestPayload: wakeBody, completedSections: [] }) }) });
  wake.state.submitLockRef.current = true;
  wake.state.consultRunRef.current = 7;
  wake.fire("focus", { type: "focus" });
  await wake.settle();
  assert.equal(wake.fetches.length, 0);
  assert.equal(wake.state.consultRunRef.current, 7);
  assert.equal(wake.state.stage, undefined);
  wake.state.submitLockRef.current = false;
  wake.state.wakeBlockedRef.current = true;
  wake.fire("focus", { type: "focus" });
  assert.equal(wake.fetches.length, 0);
  wake.state.wakeBlockedRef.current = false;
  wake.state.document.visibilityState = "hidden";
  wake.fire("focus", { type: "focus" });
  assert.equal(wake.fetches.length, 0);
  wake.state.document.visibilityState = "visible";
  wake.fire("focus", { type: "focus" });
  await wake.settle();
  assert.equal(wake.fetches.length, 1);
  assert.equal(wake.state.consultRunRef.current, 7);
  assert.equal(wake.state.stage, "questionInput");
  const loggedOut = wakeHarness({ owner: "" });
  assert.equal(loggedOut.listenerCount(), 0);
  loggedOut.fire("focus", { type: "focus" });
  assert.equal(loggedOut.fetches.length, 0);
});

test("마운트 복구와 깨어남 복구가 같은 probe 하나를 쓴다", () => {
  const mount = effectSource("[recoveryOwner]");
  assert.ok(!mount.includes("/api/fortune-tea-house/pending"));
  assert.ok(mount.includes("probeFortuneTeaPending"));
  assert.ok(effectSource("[recoveryOwner, probeFortuneTeaPending]").includes("probeFortuneTeaPending"));
});


test('BGM restores both saved choices and offers an explicit retry after autoplay blocking', () => {
  for (const [preference, alreadyPlaying, expected] of [['on', false, true], ['off', false, false], [null, false, false], ['on', true, false]]) {
    const state = { bgmAudioRef:{current:{pause(){}}}, teaRoomTrack:{volume:.2},
      registerSoundtrack:()=>()=>{},hasPlayingSoundtrack:()=>alreadyPlaying,
      FORTUNE_TEA_BGM_STORAGE_KEY:'bgm',FORTUNE_TEA_ENTRY_PROLOGUE_SEEN_STORAGE_KEY:'seen',
      window:{localStorage:{getItem:key=>key==='bgm'?preference:null}},setBgmEnabled:value=>state.enabled=value,
      setHasSeenEntryPrologue(){},setIsBgmPreferenceReady:value=>state.ready=value,enterTimerRef:{current:null},clearGenerationProgressTimer(){} };
    vm.runInNewContext('('+effectSource('[clearGenerationProgressTimer]')+')()',state);
    assert.equal(state.enabled,expected); assert.equal(state.ready,true);
  }
  const state={bgmEnabled:true,bgmStatus:'blocked',playBgm:force=>state.played=force,setBgmEnabled:()=>assert.fail('must not turn music off'),window:{}};
  vm.runInNewContext(functionSource('toggleBgm')+';toggleBgm();',state);
  assert.equal(state.played,true);
});

test("Toss access denial stops before checkout or local preview", async () => {
  for (const [status, payload, message] of [[401, { paymentRequired: true }, /로그인/], [403, { paymentRequired: true }, /권한/], [503, { error: "ACCESS_DENIED" }, /권한/]]) {
    const h = harness();
    h.state.paymentSurface = "toss";
    h.state.postFortuneTeaEnsureAccessRequest = async () => ({ response: { ok: false, status }, payload });
    await h.submit();
    assert.equal(h.gateCalls(), 0);
    assert.equal(h.posts.length, 0);
    assert.equal(h.state.completed, undefined);
    assert.match(h.state.error, message);
  }
});

// R7(2026-11-19): 다시 시도 보류(409 RETRY_AVAILABLE)는 결제창 없이 같은 시도를 보관하고, 다시 시도는 같은 요청으로, 환불 요청은 시도를 끝낸다.
function heldHarness(fetchPayload) {
  const h = harness({ paid: false, failureStatus: 409, failureReason: "RETRY_AVAILABLE", failureExtra: { retry: { available: true, resultId: "held-1" } } });
  const calls = [];
  h.state.authFetch = async (url, init) => { calls.push({ url, body: JSON.parse(init.body) }); return { ok: true, json: async () => fetchPayload }; };
  vm.runInContext(functionSource("retryHeldConsultation"), h.state);
  vm.runInContext(functionSource("requestHeldConsultationRefund"), h.state);
  return { ...h, calls };
}
test("a held consultation offers a free retry with the same request and no payment gate", async () => {
  const h = heldHarness({ ok: true, status: "partial" });
  await h.submit({ ...input, attemptId: "held-attempt" });
  assert.equal(JSON.stringify(h.state.retryOffer), JSON.stringify({ resultId: "held-1" }));
  assert.ok(h.state.unusedPaidAttemptRef.current, "the paid attempt stays saved");
  h.succeed();
  await h.state.retryHeldConsultation();
  assert.deepEqual(h.calls, [{ url: "/api/fortune-tea-house/retry", body: { resultId: "held-1" } }]);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.posts.length, 2);
  assert.equal(h.posts[1].attemptId, h.posts[0].attemptId);
  assert.equal(h.gateCalls(), 0);
  assert.equal(h.state.completed, true);
});
test("choosing a refund instead of retry ends the held attempt without generating", async () => {
  const h = heldHarness({ ok: true, refundStatus: "refunded", message: "환불 요청을 접수했어요." });
  await h.submit({ ...input, attemptId: "held-attempt" });
  await h.state.requestHeldConsultationRefund();
  assert.deepEqual(h.calls, [{ url: "/api/fortune-tea-house/refund-request", body: { resultId: "held-1" } }]);
  assert.equal(h.state.retryOffer, null);
  assert.equal(h.state.unusedPaidAttemptRef.current, null);
  assert.equal(h.api.readFortuneTeaRecovery("user-a"), null);
  assert.equal(h.posts.length, 1);
  assert.equal(h.state.notice, "환불 요청을 접수했어요.");
});
