// 결제가 끝나지 않았을 때 단계별 안내 — 2026-12-19 "결제창을 닫았는데 이용권 확인 실패가 뜬다" 회귀.
// 사용자 취소는 PortOne SDK 가 고정 코드 없이 문구("사용자가 결제를 취소하였습니다.")로 보고한다.
// 웹 렌더러 셋(React 모듈·dp 코어·셸)이 같은 표본에서 같은 판정을 내리는지, 그리고 취소가
// 어디서도 이용권 확인 실패 문구로 보이지 않는지를 실제로 실행해 잰다(mock — 결제·네트워크 없음).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const read = (file) => fs.readFileSync(file, "utf8");
const transpile = (code) => ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;

function loadStageModule() {
  const loaded = { exports: {} };
  vm.runInNewContext(transpile(read("app/_lib/payment-failure-stage.ts")), { module: loaded, exports: loaded.exports, URLSearchParams });
  return loaded.exports;
}

// 함수 선언 하나를 원문에서 잘라 낸다(index.html 은 HTML 이라 AST 대신 괄호 짝으로 자른다).
function sliceFunction(source, name) {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  let depth = 0;
  for (let i = source.indexOf("{", start); i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    else if (source[i] === "}") { depth -= 1; if (depth === 0) return source.slice(start, i + 1); }
  }
  throw new Error(`unterminated ${name}`);
}

const stage = loadStageModule();

const CANCELS = [
  { code: "PAYMENT_CANCELLED" },
  { code: "USER_CANCEL" },
  { code: "FAILURE_TYPE_PG", message: "사용자가 결제를 취소하였습니다." },
  { code: "PG_PROVIDER_ERROR", message: "[01] 사용자가 결제를 취소 하였습니다" },
  { code: "PG_PROVIDER_ERROR", message: "[CANCEL] 사용자가 프로세스를 중단하였습니다." },
];
const DECLINES = [
  { code: "PG_PROVIDER_ERROR", message: "[F113] 한도초과" },
  { code: "PG_PROVIDER_ERROR", message: "[3011] 카드사 승인 거절(카드 취소 이력 있음)" },
  { code: "PORTONE_ERROR", message: "결제에 실패했습니다." },
];

test("취소 표본은 세 렌더러 모두 취소로, 거절 표본은 모두 취소가 아닌 것으로 본다", () => {
  const dp = read("js/destiny-profile.js");
  const shell = read("index.html");
  const dpCancel = vm.runInNewContext(`${sliceFunction(dp, "_dpIsPortOneUserCancelCode")}; _dpIsPortOneUserCancelCode`);
  const shellCancel = vm.runInNewContext(`${sliceFunction(shell, "_cdIsPortOneUserCancelCode")}; _cdIsPortOneUserCancelCode`);
  for (const sample of CANCELS) {
    assert.equal(stage.isPortOneUserCancel(sample), true, `react ${JSON.stringify(sample)}`);
    assert.equal(dpCancel(sample.code, sample.message), true, `dp ${JSON.stringify(sample)}`);
    assert.equal(shellCancel(sample.code, sample.message), true, `shell ${JSON.stringify(sample)}`);
  }
  for (const sample of DECLINES) {
    assert.equal(stage.isPortOneUserCancel(sample), false, `react ${JSON.stringify(sample)}`);
    assert.equal(dpCancel(sample.code, sample.message), false, `dp ${JSON.stringify(sample)}`);
    assert.equal(shellCancel(sample.code, sample.message), false, `shell ${JSON.stringify(sample)}`);
  }
});

test("dp 코어는 PortOne 실패 응답에 단계 코드를 붙여 던진다 — 코드 없는 Error 가 런타임 오류로 접히지 않게", () => {
  const dp = read("js/destiny-profile.js");
  const factory = vm.runInNewContext(`${sliceFunction(dp, "_dpIsPortOneUserCancelCode")}\n${sliceFunction(dp, "_dpPortOneFailureError")}; _dpPortOneFailureError`);
  const cancelled = factory({ code: "FAILURE_TYPE_PG", message: "사용자가 결제를 취소하였습니다." });
  assert.equal(cancelled.code, "PAYMENT_CANCELLED");
  assert.equal(cancelled.status, 402);
  assert.equal(cancelled.__cdPaymentAborted, true);
  const declined = factory({ code: "PG_PROVIDER_ERROR", message: "[F113] 한도초과" });
  assert.equal(declined.code, "PG_DECLINED");
  assert.equal(declined.status, 422);
  assert.match(declined.message, /한도초과/);
  assert.doesNotMatch(declined.message, /\[F113\]/);
  const missing = factory(null);
  assert.equal(missing.code, "PAYMENT_RESULT_UNKNOWN");
});

test("셸은 PortOne 문구로 표시된 취소도 중단으로 처리한다", () => {
  const shell = read("index.html");
  const aborted = vm.runInNewContext(`${sliceFunction(shell, "_cdIsPortOneUserCancelCode")}\n${sliceFunction(shell, "_cdIsAbortedPaymentError")}; _cdIsAbortedPaymentError`);
  const error = new Error("사용자가 결제를 취소하였습니다.");
  error.__cdPortOneCode = "FAILURE_TYPE_PG";
  error.__cdPortOneMessage = "사용자가 결제를 취소하였습니다.";
  assert.equal(aborted(error), true);
  const decline = new Error("[F113] 한도초과");
  decline.__cdPortOneCode = "PG_PROVIDER_ERROR";
  decline.__cdPortOneMessage = "[F113] 한도초과";
  assert.equal(aborted(decline), false);
});

test("셸 게이트는 취소·거절·결과 모름·반영 지연을 단계 문구와 행동 하나로 보인다", () => {
  const shell = read("index.html");
  const fallbackStart = shell.indexOf("var CD_PAYMENT_STAGE_FALLBACK = {");
  const fallbackEnd = shell.indexOf("};", fallbackStart) + 2;
  const runtime = vm.runInNewContext(`
    var window = { cdGetCurrentLanguage: function(){ return 'ko'; } };
    function _cdPaymentI18n(key, fallback) { return fallback; }
    ${shell.slice(fallbackStart, fallbackEnd)}
    ${sliceFunction(shell, "_cdIsPortOneUserCancelCode")}
    ${sliceFunction(shell, "_cdIsAbortedPaymentError")}
    ${sliceFunction(shell, "_cdPaymentFailureStage")}
    ${sliceFunction(shell, "_cdPaymentStageCopy")}
    ({ classify: _cdPaymentFailureStage, copy: _cdPaymentStageCopy, fallback: CD_PAYMENT_STAGE_FALLBACK })`);
  const portOneError = (code, message) => Object.assign(new Error(message), { __cdPortOneCode: code, __cdPortOneMessage: message });
  assert.equal(runtime.classify(portOneError("FAILURE_TYPE_PG", "사용자가 결제를 취소하였습니다.")), "cancelled");
  const decline = portOneError("PG_PROVIDER_ERROR", "[F113] 한도초과");
  assert.equal(runtime.classify(decline), "declined");
  assert.match(runtime.copy("declined", decline).message, /한도초과\)$/);
  assert.equal(runtime.classify(portOneError("", "")), "unknown");
  assert.equal(runtime.classify(Object.assign(new Error("x"), { code: "PENDING_CONFIRMATION" })), "paidPending");
  assert.equal(runtime.classify(Object.assign(new Error("x"), { code: "BILLING_REQUEST_TIMEOUT" })), "unknown");
  assert.equal(runtime.classify(Object.assign(new Error("로그인이 필요해요"), { code: "AUTH_REQUIRED" })), null, "업무 거절은 서버 문구 유지");
  // 셸 한국어 폴백 == React 모듈 == ko.json, 그리고 12개 사전 모두 React 모듈과 같은 문구.
  const files = { ko: "ko", en: "en", ja: "ja", "zh-CN": "zh-cn", "zh-TW": "zh-tw", vi: "vi", hi: "hi", es: "es", fr: "fr", de: "de", nl: "nl", ms: "ms" };
  for (const [locale, file] of Object.entries(files)) {
    const dict = JSON.parse(read(`public/i18n/${file}.json`)).payment.stage;
    for (const name of ["passCheck", "cancelled", "declined", "paidPending", "unknown"]) {
      const expected = stage.paymentFailureStageCopy(name, locale);
      assert.deepEqual({ ...dict[name] }, { title: expected.title, message: expected.message, action: expected.action }, `${locale}.${name}`);
      if (locale === "ko") assert.deepEqual({ ...runtime.fallback[name] }, { ...dict[name] }, `shell fallback ${name}`);
    }
  }
  // 버튼: 5·6 단계는 보관함으로, 1·2·3 단계는 닫고 원래 버튼으로 다시 결제(/points 로 보내지 않음).
  assert.ok(/if \(gateStage\) \{\s*if \(_cdPaymentStageForbidsRepay\(gateStage\)\) \{ window\.location\.href = '\/records\/'; return; \}\s*_cdClosePaidFeatureGate\(\);/.test(shell), "셸 단계 버튼 분기");
  assert.ok(/endSharedPaidGate\('noEntitlement', _cdPaymentStageCopy\('cancelled'\)\.message, \{ paymentStage: 'cancelled' \}\)/.test(shell), "셸 취소 게이트");
});

test("React 페이지가 단계 없이 실패를 알려도 같은 요청의 직전 결제 단계를 이어 쓴다", () => {
  const billing = read("app/_lib/billing-client.ts");
  assert.ok(/const rememberedStage = input\.requestId \? lastPaymentStageByRequest\.get\(toText\(input\.requestId\)\) : undefined;/.test(billing));
  assert.ok(/const paymentStage = input\.paymentStage !== undefined \? input\.paymentStage : rememberedStage \|\| null;/.test(billing));
  assert.ok(/rememberPaymentStage\(action, detail\);/.test(billing));
});

test("단계 1·2·3·5·6 은 각각 한 가지 안내와 다음 행동을 갖고, 이용권 확인 실패라고 말하지 않는다", () => {
  const cases = [
    [{ code: "PASS_CHECK_UNAVAILABLE" }, "passCheck", /아직 결제되지 않았어요/],
    [{ code: "PAYMENT_CANCELLED" }, "cancelled", /결제를 취소했어요/],
    [{ code: "PG_DECLINED" }, "declined", /승인되지 않았어요/],
    [{ code: "GRANT_PENDING" }, "paidPending", /결제는 완료됐어요/],
    [{ code: "PENDING_CONFIRMATION" }, "paidPending", /결제는 완료됐어요/],
    [{ code: "BILLING_REQUEST_TIMEOUT" }, "unknown", /아직 몰라요/],
    [{ code: "PAYMENT_RUNTIME_ERROR" }, "unknown", /아직 몰라요/],
  ];
  for (const [input, expected, title] of cases) {
    const got = stage.classifyPaymentFailureStage(input);
    assert.equal(got, expected, JSON.stringify(input));
    for (const locale of ["ko", "en", "ja", "zh-CN", "zh-TW", "vi", "hi", "es", "fr", "de", "nl", "ms"]) {
      const copy = stage.paymentFailureStageCopy(got, locale);
      assert.ok(copy.label && copy.title && copy.message && copy.action, `${expected}/${locale}`);
      if (locale !== "ko") assert.doesNotMatch(copy.title + copy.message + copy.action, /[가-힣]/, `${expected}/${locale}`);
    }
    const ko = stage.paymentFailureStageCopy(got, "ko");
    assert.match(ko.title, title);
    assert.doesNotMatch(ko.title + ko.message, /이용권 확인에 실패|확인 실패|오류|에러/);
  }
  // 5·6 단계는 다시 결제를 앞에 두지 않는다(이중결제 방지).
  assert.equal(stage.paymentStageForbidsRepay("paidPending"), true);
  assert.equal(stage.paymentStageForbidsRepay("unknown"), true);
  assert.equal(stage.paymentStageForbidsRepay("declined"), false);
  assert.match(stage.paymentFailureStageCopy("paidPending", "ko").message, /다시 결제하지 마세요/);
  assert.match(stage.paymentFailureStageCopy("unknown", "ko").message, /다시 결제하기 전에/);
});

test("페이지 오류는 단계를 싣고, 취소 게이트는 취소 문구로만 바뀐다", () => {
  const cancelled = stage.paymentStageError({ status: 402, error: { code: "PAYMENT_CANCELLED" } }, "ko");
  assert.equal(stage.readPaymentFailureStage(cancelled), "cancelled");
  assert.doesNotMatch(cancelled.message, /이용권 확인/);
  const runtime = stage.paymentStageError({ status: 500, error: { code: "PAYMENT_RUNTIME_ERROR", message: "사용자가 결제를 취소하였습니다." } }, "ko");
  assert.equal(stage.readPaymentFailureStage(runtime), "cancelled");
  assert.equal(stage.readPaymentFailureStage(new Error("x")), null);
});

test("결제 오버레이는 단계가 있으면 단계 문구를 쓰고, 5·6 단계에서는 결제 버튼을 내지 않는다", () => {
  const file = "app/components/PaymentProcessingContext.tsx";
  const source = read(file);
  assert.ok(/from "@\/app\/_lib\/payment-failure-stage"|from "\.\.\/_lib\/payment-failure-stage"/.test(source), "overlay imports stage copy");
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let resolver;
  let showPayAction;
  (function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.name?.getText(ast) === "resolvePaidGateCopy") resolver = node.getText(ast);
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === "showPayAction") showPayAction = `const ${node.getText(ast)};`;
    ts.forEachChild(node, visit);
  })(ast);
  assert.ok(resolver && showPayAction);
  const localized = { label: "실패", title: "결제 확인 실패", message: "결제를 완료하지 못했습니다." };
  const ctx = vm.createContext({
    PAID_GATE_COPY: { paymentFailed: localized, checkingEntitlement: localized },
    resolvePaidGateLocalizedCopy: () => localized,
    resolvePaidGateDisplayText: (value, fallback) => value || fallback,
    paymentFailureStageCopy: stage.paymentFailureStageCopy,
  });
  vm.runInContext(transpile(resolver), ctx);
  for (const paymentStage of ["passCheck", "declined", "paidPending", "unknown"]) {
    const copy = ctx.resolvePaidGateCopy({ status: "paymentFailed", paymentStage, title: "이용권 확인 실패", message: "이용권 확인에 실패했습니다." }, "ko");
    assert.equal(copy.title, stage.paymentFailureStageCopy(paymentStage, "ko").title);
    assert.doesNotMatch(copy.title + copy.message, /이용권 확인/);
  }
  const pay = (state) => vm.runInNewContext(`${showPayAction}\nshowPayAction`, { state, paymentStageForbidsRepay: stage.paymentStageForbidsRepay });
  assert.equal(pay({ status: "paymentFailed", paymentStage: "paidPending" }), false);
  assert.equal(pay({ status: "paymentFailed", paymentStage: "unknown" }), false);
  // 단계가 있는 실패는 /points 결제 버튼 대신 오버레이를 닫는 "다시 결제하기"로 원래 결제 버튼에 돌려보낸다.
  assert.equal(pay({ status: "paymentFailed", paymentStage: "declined" }), false);
  assert.equal(pay({ status: "paymentFailed", paymentStage: null }), true);
  assert.match(source, /const showStageLibrary = [^\n]*paymentStageForbidsRepay\(state\.paymentStage\)/);
  assert.match(source, /showStageRetry \? \(\s*<button[\s\S]{0,120}onClick=\{\(\) => close\(state\.requestId\)\}/);
});

test("런타임 실패는 아는 실패만 단계로 바꾸고, 업무 거절은 서버 문구에 맡긴다(셸과 같은 규칙)", () => {
  assert.equal(stage.classifyKnownPaymentFailureStage({ code: "MISSING_PROFILE_ID", message: "프로필이 필요해요" }), null);
  assert.equal(stage.classifyKnownPaymentFailureStage({ code: "PAY_METHOD_UNAVAILABLE" }), null);
  assert.equal(stage.classifyKnownPaymentFailureStage({ code: "PAYMENT_CANCELLED" }), "cancelled");
  assert.equal(stage.classifyKnownPaymentFailureStage({ code: "BILLING_REQUEST_TIMEOUT" }), "unknown");
  assert.equal(stage.classifyKnownPaymentFailureStage({ code: "PAYMENT_RUNTIME_ERROR" }), "unknown");
  assert.equal(stage.classifyKnownPaymentFailureStage({ code: "GRANT_PENDING" }), "paidPending");
  // 결제를 증명하지 않는 코드는 "결제는 완료됐어요"가 아니라 결과 모름(6단계)이다.
  for (const code of ["PAYMENT_PENDING", "RECOVERY_REQUIRED", "RECOVERY_IN_PROGRESS"]) assert.equal(stage.classifyKnownPaymentFailureStage({ code }), "unknown", code);
  const billing = read("app/_lib/billing-client.ts");
  assert.doesNotMatch(billing, /paymentStage: classifyPaymentFailureStage\(/, "런타임 emit 은 null 을 돌려주는 분류만 쓴다");
  // 1단계(아직 결제 안 됨)는 서버가 이용권 조회 불가라고 밝힌 경우만. 그 밖의 5xx·시간 초과는 차감 POST 였을 수 있어 결과 모름.
  assert.match(billing, /: code === "PASS_CHECK_UNAVAILABLE" \? "passCheck"\s*: explicitPassMode && [^\n]*\? "passCheck"\s*: !\(Number\(parsed\.status\) >= 400 && Number\(parsed\.status\) < 500\) \? "unknown" : null,/);
});

test("결제 시트는 5·6 단계에서 결제 버튼을 막고, 옵션을 바꿔도 안내를 지우지 않는다", () => {
  const sheet = read("app/consultations/[slug]/_flow-v2/PaymentSheet.tsx");
  assert.match(sheet, /disabled=\{busy \|\| paymentStageForbidsRepay\(stage\)\} data-flow-v2-pay=""/);
  assert.match(sheet, /if \(lock\.current \|\| busy \|\| quote\.blocked \|\| paymentStageForbidsRepay\(stage\)\) return;/);
  assert.match(sheet, /if \(!paymentStageForbidsRepay\(stage\)\) \{ setMessage\(''\); setStage\(null\); \}/);
  assert.match(sheet, /rememberedPaymentStage\(gate\.requestId\)/);
});

test("결제 화면(영냥이·체크아웃)은 취소를 취소 문구로, 결제 결과를 모르면 다시 결제 전에 보관함 확인으로 안내한다", async () => {
  const src = read("app/checkout/checkout-copy.ts");
  const mod = { exports: {} };
  const code = transpile(src).replace(/require\("@\/app\/_lib\/payment-failure-stage"\)|require\("\.\.\/_lib\/payment-failure-stage"\)/g, "__stage");
  vm.runInNewContext(code, { module: mod, exports: mod.exports, require: () => ({}), __stage: stage });
  const { checkoutFailureStage, checkoutPaymentStageText } = mod.exports;
  assert.equal(checkoutFailureStage(null, { code: "PAYMENT_CANCELLED" }), "cancelled");
  assert.equal(checkoutFailureStage("unknown", { code: "PAYMENT_RUNTIME_ERROR" }), "unknown");
  assert.match(checkoutPaymentStageText("unknown", "ko"), /영냥이 보관함/);
  assert.match(checkoutPaymentStageText("declined", "ko", "결제가 승인되지 않았어요. 돈은 빠져나가지 않았어요. (카드 한도 초과)"), /카드 한도 초과/);
  assert.doesNotMatch(checkoutPaymentStageText("cancelled", "ko"), /이용권 확인|실패/);
});

test("셸 202(5단계) 경로는 정의된 주문 번호로 확인 폴링을 시작한다 — 미정의 변수로 문구가 사라지지 않게", () => {
  const shell = read("index.html");
  assert.match(shell, /__cdDirectOrderPollHook\.start\(order\.merchantUid\)/);
  assert.doesNotMatch(shell, /__cdDirectOrderPollHook\.start\(merchantUid\)/);
});

test("결제가 됐거나 결과를 모를 때(5·6단계) 오버레이에 '필요 금액'을 다시 보이지 않는다", () => {
  const overlay = read("app/components/PaymentProcessingContext.tsx");
  assert.match(overlay, /state\.status !== "cancelled" && !\(state\.paymentStage && paymentStageForbidsRepay\(state\.paymentStage\)\)/);
});

test("이중결제 안전망 판정은 코드만 본다 — 문구로 취소 판정해 기존 주문 확정을 건너뛰지 않는다", () => {
  const dp = read("js/destiny-profile.js");
  assert.match(dp, /dpDuplicateConfirm = !_dpIsPortOneUserCancelCode\(dpRspCode\)\n/);
  assert.match(dp, /&& !_dpIsPortOneUserCancelCode\(query\.get\('code'\)\);/);
});

test("이용권 확인(MEMBERSHIP_PASS) 서버 장애는 '결과 모름'이 아니라 1단계로 안내해 시트를 잠그지 않는다", () => {
  const billing = read("app/_lib/billing-client.ts");
  assert.match(billing, /: explicitPassMode && !\(Number\(parsed\.status\) >= 400 && Number\(parsed\.status\) < 500\) \? "passCheck"/);
});
