// FLOW_V2 시트 경로(융합운세 ensurePaidAccessViaSheet)가 useCoinGate().ensurePaidAccess 와 같은 규칙인지 단언한다(2026-12-19 C1).
// useCoinGate.ts 는 결제 동결 파일이라 원문을 읽어 문구·일시 장애 코드가 coin-gate-parity.mjs 와 같은지 비교한다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  AUTH_HYDRATE_TIMEOUT_MS, COIN_GATE_PARITY_TEXT, TRANSIENT_BILLING_CODES, classifyGateSuccess, coinGateParityText,
  isDefinitelySignedOut, normalizeGateFailure, paidWelcomeKey,
} from "../../app/consultations/[slug]/_flow-v2/coin-gate-parity.mjs";

const root = resolve(import.meta.dirname, "..", "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8");
const COIN_GATE = read("app/hooks/useCoinGate.ts");
const FUSION = read("app/fusion-fortune/FusionFortuneClient.tsx");

function coinGateTranslations() {
  const start = COIN_GATE.indexOf("const COIN_GATE_TEXT_TRANSLATIONS");
  const body = COIN_GATE.slice(COIN_GATE.indexOf("= {", start) + 2, COIN_GATE.indexOf("\n};", start) + 2);
  return Function(`"use strict"; return (${body});`)();
}

test("parity text matches useCoinGate COIN_GATE_TEXT_TRANSLATIONS for every locale and key", () => {
  const source = coinGateTranslations();
  assert.deepEqual(Object.keys(COIN_GATE_PARITY_TEXT).sort(), Object.keys(source).sort());
  for (const [locale, table] of Object.entries(COIN_GATE_PARITY_TEXT)) {
    for (const [key, value] of Object.entries(table)) assert.equal(value, source[locale][key], `${locale}.${key}`);
  }
  assert.equal(coinGateParityText("xx", "loginRequired"), source.en.loginRequired);
});

test("transient codes and the 4s auth cap match useCoinGate", () => {
  const block = COIN_GATE.slice(COIN_GATE.indexOf("const TRANSIENT_BILLING_CODES"), COIN_GATE.indexOf("]);", COIN_GATE.indexOf("const TRANSIENT_BILLING_CODES")));
  assert.deepEqual([...block.matchAll(/"([A-Z_]+)"/g)].map((m) => m[1]), [...TRANSIENT_BILLING_CODES]);
  assert.match(COIN_GATE, /window\.setTimeout\(resolve, 4000\)/);
  assert.equal(AUTH_HYDRATE_TIMEOUT_MS, 4000);
});

test("failure normalization: login, cancel, transient fallback, server message", () => {
  assert.deepEqual(normalizeGateFailure({ status: 401, error: { code: "X" } }, "ko"),
    { ok: false, code: "AUTH_REQUIRED", message: "로그인이 필요합니다.", loginRequired: true });
  assert.equal(normalizeGateFailure({ status: 200, error: { code: "login_required" } }, "ko").code, "AUTH_REQUIRED");
  assert.equal(normalizeGateFailure({ status: 402, error: { code: "" } }, "ko").code, "PAYMENT_CANCELLED");
  assert.equal(normalizeGateFailure({ status: 400, error: { code: "PAYMENT_REQUIRED" } }, "ko").code, "PAYMENT_CANCELLED");
  const transient = normalizeGateFailure({ status: 503, error: { code: "SERVICE_UNAVAILABLE" } }, "ko");
  assert.equal(transient.code, "SERVICE_UNAVAILABLE");
  assert.equal(transient.message, "일시적인 오류로 처리하지 못했어요. 잠시 후 다시 시도해 주세요.");
  assert.equal(normalizeGateFailure({ status: 0 }, "ko").code, "SERVER_ERROR");
  assert.equal(normalizeGateFailure({ status: 0 }, "ko").message, "일시적인 오류로 처리하지 못했어요. 잠시 후 다시 시도해 주세요.");
  assert.equal(normalizeGateFailure({ status: 200, error: { code: "PASS_STATUS_TEMPORARILY_UNAVAILABLE" } }, "en").message,
    "We couldn't complete this right now. Please try again in a moment.");
  assert.equal(normalizeGateFailure({ status: 400, error: { code: "bad" } }, "ko").message, "단건 결제가 필요합니다.");
  assert.equal(normalizeGateFailure({ status: 400, error: { code: "BAD", message: "  서버 문구 " } }, "ko").message, "서버 문구");
});

test("success classification: pass, monthly, already unlocked, plain payment", () => {
  const pass = classifyGateSuccess({ accessMethod: "PASS", consume: { transactionId: "tx1" } }, "req1", "ko");
  assert.equal(pass.code, "PASS_FREE"); assert.equal(pass.pass, true); assert.equal(pass.welcome, true); assert.equal(pass.welcomeId, "req1");
  assert.equal(classifyGateSuccess({ freeBySubscription: true }, "r", "ko").code, "PASS_FREE");
  assert.equal(classifyGateSuccess({ accessGrant: { accessType: "family_pass" } }, "r", "ko").code, "PASS_FREE");
  const monthly = classifyGateSuccess({ paymentMode: "MOONLIGHT_STONE" }, "r", "ko");
  assert.equal(monthly.code, "MOONLIGHT_STONE"); assert.equal(monthly.monthly, true);
  const already = classifyGateSuccess({ accessType: "already_unlocked" }, "r", "ko");
  assert.equal(already.welcome, false);
  const paid = classifyGateSuccess({ paymentMode: "DIRECT_KRW", consume: { _id: "tx9" } }, "", "ko");
  assert.equal(paid.code, "OK"); assert.equal(paid.welcomeId, "tx9"); assert.equal(paid.message, "결제가 완료되었습니다.");
});

test("auth hydration verdict and welcome key match useCoinGate showConfirmedAccess", () => {
  assert.equal(isDefinitelySignedOut({ authReady: true, isAuthenticated: false, status: "guest" }, false), true);
  assert.equal(isDefinitelySignedOut({ authReady: true, isAuthenticated: false, status: "expired" }, true), false);
  assert.equal(isDefinitelySignedOut({ authReady: false, isAuthenticated: false, status: "guest" }, false), false);
  assert.equal(isDefinitelySignedOut({ authReady: true, isAuthenticated: true, status: "authenticated" }, false), false);
  assert.equal(paidWelcomeKey("req1", "/fusion-fortune/"), "cdPaidWelcome:req1");
  assert.equal(paidWelcomeKey("req1", "/yeongnyangi/x"), "");
  assert.equal(paidWelcomeKey("req1", "/checkout/"), "");
  assert.equal(paidWelcomeKey("", "/fusion-fortune/"), "");
  assert.match(COIN_GATE, /`cdPaidWelcome:\$\{requestId\}`/);
  assert.match(COIN_GATE, /startPayment\(monthly \? "월정석이 적용됐어요\." : undefined, pass \? "pass-applied" : "payment-complete"\)/);
});

test("fusion sheet path wires every useCoinGate step", () => {
  const start = FUSION.indexOf("const ensurePaidAccessViaSheet");
  const body = FUSION.slice(start, FUSION.indexOf("const [status, setStatus]", start));
  const order = [
    "sheetPayingRef.current) return",
    "refreshAuth({ force: true, silent: true })",
    "AUTH_HYDRATE_TIMEOUT_MS",
    "isDefinitelySignedOut(getAuthState(), hasClientAuthSessionHint())",
    "checkoutEntry.consumePaidGrantReceipt",
    "openPaymentSheet(",
    "normalizeGateFailure(charge, locale)",
    "handleSessionInvalidated({ redirect: true })",
    "classifyGateSuccess(charge.data",
    'setPaymentMessage(coinGateParityText(locale, "generatingResult"))',
    "showSheetConfirmedAccess(granted.welcomeId",
    "refreshUserAccessAfterPayment()",
    "endPayment();",
    "setSheetPaying(false)",
  ];
  let at = -1;
  for (const marker of order) {
    const next = body.indexOf(marker, at + 1);
    assert.ok(next > at, `missing or out of order: ${marker}`);
    at = next;
  }
  // 영수증 단축에도 확인 오버레이를 띄운다(useCoinGate 와 같이).
  const receipt = body.slice(body.indexOf("if (receipt)"), body.indexOf("openPaymentSheet("));
  assert.match(receipt, /showSheetConfirmedAccess\(/);
  assert.match(receipt, /generatingResult/);
  // 시트 경로는 웹만, 토스는 기존 useCoinGate 그대로.
  assert.match(FUSION, /FLOW_V2 && paymentSurface !== "toss" \? await ensurePaidAccessViaSheet\(gateInput\) : await ensurePaidAccess\(gateInput\)/);
});
