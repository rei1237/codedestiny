// FLOW_V2 시트 안 결제가 실패·취소되면 공용 결제 확인 오버레이(z 2147483002)를 닫아 시트 하나만 남긴다(2026-12-19).
// 성공·로그인 이동은 오버레이를 그대로 두고, 시트 밖(비시트) 결제 화면의 오버레이 동작은 바뀌지 않는다.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  executeSheetPlan, planSheetClose, planSheetFailure,
} from "../../app/consultations/[slug]/_flow-v2/payment-sheet-state.mjs";

const root = resolve(import.meta.dirname, "..", "..");
const read = (rel) => readFileSync(resolve(root, rel), "utf8").replace(/\r\n/g, "\n");
const SHEET = read("app/consultations/[slug]/_flow-v2/PaymentSheet.tsx");
const CONTEXT = read("app/components/PaymentProcessingContext.tsx");

test("failure plan clears consent and closes only the same request's gate overlay", async () => {
  assert.deepEqual(planSheetFailure("req-1"), [
    { call: "setRefundConsentAgreed", args: [false] },
    { call: "closeGateOverlay", args: ["req-1"] },
  ]);
  // 요청 id 가 없으면 다른 결제의 오버레이를 닫지 않도록 건드리지 않는다.
  assert.deepEqual(planSheetFailure(""), planSheetClose());
  assert.deepEqual(planSheetFailure(undefined), planSheetClose());
  // 사용자가 시트를 닫는 계획은 그대로(오버레이 단계 없음).
  assert.deepEqual(planSheetClose(), [{ call: "setRefundConsentAgreed", args: [false] }]);

  // 오버레이 close(requestId) 의미를 그대로 흉내 낸다: id 가 다르면 무시.
  const overlay = { open: true, status: "error", requestId: "req-1" };
  const close = (id) => { if (id && overlay.requestId && id !== overlay.requestId) return; overlay.open = false; };
  let consent = true;
  const run = await executeSheetPlan(planSheetFailure("req-1"), {
    setRefundConsentAgreed: (value) => { consent = value; }, closeGateOverlay: close,
  });
  assert.equal(run.ok, true);
  assert.equal(consent, false);
  assert.equal(overlay.open, false);
  const other = { open: true, status: "error", requestId: "other" };
  const closeOther = (id) => { if (id && other.requestId && id !== other.requestId) return; other.open = false; };
  await executeSheetPlan(planSheetFailure("req-1"), { setRefundConsentAgreed: () => {}, closeGateOverlay: closeOther });
  assert.equal(other.open, true, "다른 요청의 오버레이는 닫지 않는다");
});

test("sheet pay(): every failure branch runs failSheet with the gate request id, success returns first", () => {
  const pay = SHEET.slice(SHEET.indexOf("  async function pay() {"), SHEET.indexOf("  const priceText ="));
  assert.match(pay, /gateRequestId = gate\.requestId;/);
  assert.match(pay, /if \(!run\.ok\) \{ failSheet\(gateRequestId\); setMessage\(failure\); return; \}/);
  assert.match(pay, /if \(outcome === 'done'\) return;\n\s*failSheet\(gateRequestId\);/);
  assert.match(pay, /\} catch \(error\) \{\n\s*failSheet\(gateRequestId\);/);
  assert.doesNotMatch(pay, /closeConsent\(\)/, "실패 경로가 오버레이를 남기는 closeConsent 로 되돌아가면 안 된다");
  // failSheet 은 planSheetFailure 와 오버레이 닫기 이벤트(같은 요청 id)만 쓴다.
  assert.match(SHEET, /function failSheet\(requestId: string\) \{\n\s*void executeSheetPlan\(planSheetFailure\(requestId\), \{\n\s*setRefundConsentAgreed: checkoutEntry\.setRefundConsentAgreed, closeGateOverlay: closeGateCheckOverlay,/);
  assert.match(SHEET, /dispatchEvent\(new CustomEvent\('cd:paid-feature-gate', \{ detail: \{ action: 'close', requestId \} \}\)\)/);
  // 사용자가 × 로 닫을 때는 동의만 지운다(기존 그대로).
  assert.match(SHEET, /function close\(\) \{\n\s*if \(busy\) return;\n\s*closeConsent\(\);/);
});

test("non-sheet payment screens keep their overlay behavior", () => {
  // 오버레이 close 는 요청 id 가 다르면 무시한다 — 시트가 닫는 범위가 그 요청으로 한정된다.
  assert.match(CONTEXT, /if \(requestId && prev\.requestId && requestId !== prev\.requestId\) return prev;/);
  // 실패 닫기 계획(planSheetFailure)은 시트 디렉터리 밖에서 쓰지 않는다(비시트 경로 불변).
  const users = execFileSync("git", ["grep", "-l", "planSheetFailure", "--", "app", "src", "js", "lib"], { cwd: root, encoding: "utf8" })
    .split(/\r?\n/).filter((rel) => rel && /\.(m?[jt]sx?)$/.test(rel));
  assert.deepEqual(users.sort(), [
    "app/consultations/[slug]/_flow-v2/PaymentSheet.tsx",
    "app/consultations/[slug]/_flow-v2/payment-sheet-state.d.ts",
    "app/consultations/[slug]/_flow-v2/payment-sheet-state.mjs",
  ]);
});
