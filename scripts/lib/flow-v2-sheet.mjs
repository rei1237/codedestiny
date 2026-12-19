// FLOW_V2 한 장 결제 시트(STEP 5a, 2026-12-19) 가드 공유 모듈. 세 가드가 같은 상수·판정을 쓴다:
//   verify:payment-choice-parity → assertSheetParity (정적: 세 옵션·이용권 확인·사전 키·금지 마커)
//   verify:paid-gate-ui          → assertSheetGateUi (정적: runPaidAccessGate 호출만, PG·잔량·/points 직접 경로 0)
//   verify:checkout-pass-card    → runSheetBehaviorChecks (실행: 순수 상태 모듈로 열기·결제·닫기·앱/iOS)
// 🔴 fail-closed: FLOW_V2_SHEET_REQUIRED 인데 파일이 없거나, _flow-v2 아래 목록 밖 파일이 결제 함수를 부르면 실패.
// 🔴 소비처 허용 목록(STEP 5b): FLOW_V2_SHEET_CONSUMERS 밖 app/**·src/** 파일이 PaymentSheet 를 import 하거나,
//    목록의 파일이 import 하지 않으면 실패(assertSheetConsumers, verify:payment-choice-parity 가 호출).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const FLOW_V2_SHEET_DIR = "app/consultations/[slug]/_flow-v2";
export const FLOW_V2_SHEET_COMPONENT = `${FLOW_V2_SHEET_DIR}/PaymentSheet.tsx`;
export const FLOW_V2_SHEET_STATE = `${FLOW_V2_SHEET_DIR}/payment-sheet-state.mjs`;
export const FLOW_V2_SHEET_FILES = [FLOW_V2_SHEET_COMPONENT, FLOW_V2_SHEET_STATE];
// 시트 커밋에서 true. 되돌리려면 정책 개정(payment-gating.md FLOW_V2 예외 절) 롤백과 같은 커밋에서.
export const FLOW_V2_SHEET_REQUIRED = true;
/**
 * 시트를 여는 화면의 정본 목록(2026-12-19 승인 "계속 진행해줘"·"남은 결정 사항은 권장안으로 진행해주면돼").
 * 영냥이 /checkout/ + 꿀꿀 상품 페이지(배치별로 추가). 새 소비처는 여기와 paid-flow-gates.yml·change-risk.mjs 를 함께 올린다.
 */
export const FLOW_V2_SHEET_CONSUMERS = Object.freeze([
  "app/checkout/YeongnyangiCheckout.tsx",
  "app/heukwol/HeukwolClient.tsx",
]);
/** PaymentSheet 모듈을 가리키는 import·동적 import·re-export(별칭 경로·상대 경로 모두). */
export const SHEET_IMPORT_PATTERN = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"][^'"]*\/PaymentSheet(?:\.tsx?)?['"]/;
const SHEET_MARKER = "data-flow-v2-sheet";
const PAYMENT_CALLS = /\b(runPaidAccessGate|setSelectedDirectPayMethod|setRefundConsentAgreed)\b/;

function gitLsFiles(root, ...patterns) {
  return execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "--", ...patterns], { cwd: root, encoding: "utf8" })
    .split(/\r?\n/).filter(Boolean);
}

/** 시트 파일 존재 + 목록 밖 결제 코드 없음. 소스를 돌려준다. */
export function loadSheetSources(root) {
  const sources = {};
  for (const rel of FLOW_V2_SHEET_FILES) {
    const abs = resolve(root, rel);
    if (!existsSync(abs)) {
      assert.ok(!FLOW_V2_SHEET_REQUIRED, `FLOW_V2 결제 시트 파일이 없습니다: ${rel} (FLOW_V2_SHEET_REQUIRED=true — 조용히 건너뛰지 않음)`);
      return null;
    }
    sources[rel] = readFileSync(abs, "utf8").replace(/\r\n/g, "\n");
  }
  const strays = gitLsFiles(root, `${FLOW_V2_SHEET_DIR}/`)
    .filter((rel) => /\.(m?[jt]sx?)$/.test(rel) && !rel.endsWith(".d.ts") && !FLOW_V2_SHEET_FILES.includes(rel))
    .filter((rel) => PAYMENT_CALLS.test(readFileSync(resolve(root, rel), "utf8")));
  assert.deepEqual(strays, [], `_flow-v2 아래 목록 밖 파일이 결제 함수를 부릅니다(미분류 결제 코드): ${strays.join(", ")}`);
  return { component: sources[FLOW_V2_SHEET_COMPONENT], state: sources[FLOW_V2_SHEET_STATE] };
}

/** app/**·src/** 에서 PaymentSheet 를 import 하는 파일(시트 디렉터리 안은 제외). */
export function findSheetImporters(root) {
  return gitLsFiles(root, "app/", "src/")
    .filter((rel) => /\.(m?[jt]sx?)$/.test(rel) && !rel.startsWith(`${FLOW_V2_SHEET_DIR}/`))
    .filter((rel) => existsSync(resolve(root, rel)) && SHEET_IMPORT_PATTERN.test(readFileSync(resolve(root, rel), "utf8")));
}

/** 순수 판정: 목록 밖 import 0, 목록의 파일은 모두 import(죽은 목록 항목 금지). */
export function assertSheetConsumers(importers, consumers = FLOW_V2_SHEET_CONSUMERS) {
  const strays = importers.filter((rel) => !consumers.includes(rel));
  assert.deepEqual(strays, [], `FLOW_V2 결제 시트 소비처 목록(FLOW_V2_SHEET_CONSUMERS) 밖에서 PaymentSheet 를 import 합니다: ${strays.join(", ")}`);
  const missing = consumers.filter((rel) => !importers.includes(rel));
  assert.deepEqual(missing, [], `FLOW_V2_SHEET_CONSUMERS 의 파일이 PaymentSheet 를 import 하지 않습니다(목록과 코드 불일치): ${missing.join(", ")}`);
}

/** 시트 마커가 _flow-v2 밖 app/** 에 생기면 실패(네 번째 변형 복제 금지). */
export function assertSheetMarkerContained(root) {
  const outside = gitLsFiles(root, "app/")
    .filter((rel) => /\.(m?[jt]sx?)$/.test(rel) && !rel.startsWith(`${FLOW_V2_SHEET_DIR}/`))
    .filter((rel) => readFileSync(resolve(root, rel), "utf8").includes(SHEET_MARKER));
  assert.deepEqual(outside, [], `${SHEET_MARKER} 시트가 _flow-v2 밖에서 복제됐습니다: ${outside.join(", ")}`);
}

/** verify:payment-choice-parity — 정적 구조·문구. */
export function assertSheetParity({ component, state }, { bannedMarkers = [] } = {}) {
  for (const mode of ["MEMBERSHIP_PASS", "DIRECT_KRW", "MOONLIGHT_STONE"]) {
    assert.ok(state.includes(`paymentMode: '${mode}'`), `시트 상태 모듈에 paymentMode '${mode}' 가 없습니다(세 옵션)`);
  }
  assert.ok(/SHEET_OPTION_IDS = Object\.freeze\(\['pass-store', 'direct', 'monthly', 'pass-check'\]\)/.test(state),
    "시트 [변경] 목록 id(pass-store·direct·monthly·pass-check)가 상태 모듈에 고정돼 있지 않습니다");
  assert.ok(component.includes("data-flow-v2-option={option.id}"), "시트 [변경] 목록 노드에 data-flow-v2-option 이 없습니다");
  assert.ok(/selection === 'pass-check'\)[\s\S]{0,80}paymentMode: 'MEMBERSHIP_PASS'/.test(state),
    "이용권 확인(pass-check)이 MEMBERSHIP_PASS 로 서버 판정을 부르지 않습니다");
  assert.ok(/\{ id: 'pass-check', allowed: passAllowed/.test(state), "이용권 확인 항목이 이용권 허용 상품에서 늘 보이지 않습니다");
  assert.ok(/checkoutEntry\.text\('payment\.directModal\.legal\.refundConsent'/.test(component),
    "시트 환불 동의 문구가 사전 키(payment.directModal.legal.refundConsent)를 쓰지 않습니다");
  assert.ok(component.includes('href="/refund-policy/"'), "시트 환불 동의 줄이 /refund-policy/ 로 연결되지 않습니다");
  for (const marker of bannedMarkers) {
    assert.ok(!component.includes(marker) && !state.includes(marker), `시트에 폐기 마커 ${marker} 가 있습니다`);
  }
  assert.ok(!/data-mode\s*=/.test(component), "시트가 data-mode 속성을 씁니다(결제창 닫기 위임 노드와 충돌)");
  assert.ok(/monthlyExcluded: pricing\.monthlyExcluded/.test(component), "시트가 서버 monthlyExcluded(월정석 제외 정본)를 읽지 않습니다");
  assert.ok(component.includes(SHEET_MARKER), `시트 루트에 ${SHEET_MARKER} 가 없습니다`);
}

/** verify:paid-gate-ui — 시트는 runPaidAccessGate 를 import 해 호출만 한다. */
export function assertSheetGateUi({ component, state }) {
  const both = `${component}\n${state}`;
  assert.ok(/import \{[^}]*\brunPaidAccessGate\b[^}]*\} from '@\/app\/_lib\/billing-client'/.test(component),
    "시트가 runPaidAccessGate 를 billing-client 에서 import 하지 않습니다");
  for (const [pattern, why] of [
    [/lib\/payment\/portone|requestPayment|IMP\.request_pay|PortOne\./, "PG 직접 호출(금지 ⑥)"],
    [/\/api\/billing\/checkout|\/api\/payments\//, "결제 API 직접 호출(금지 ⑥)"],
    [/\bfetch\(|authFetch\(/, "시트 안 직접 fetch"],
    [/CD_PASS_FIRST_BUDGET_MS|CD_PASS_SLOW_NOTE|coin-gate\/pass-check/, "이용권 서버 선검사 직접 호출(게이트 경유만)"],
    [/fetchBillingBalance|\/api\/billing\/balance/, "시트 열림 경로의 월정석 잔량 조회"],
    [/router\.push\([^)]*points|location\.(assign|replace|href)[^;\n]*points/, "/points 로 직접 이동(금지 ⑦)"],
  ]) {
    assert.ok(!pattern.test(both), `시트에 금지 패턴이 있습니다: ${why} (${pattern})`);
  }
  // paymentMode 값은 상태 모듈의 선택 분기에서만. 컴포넌트는 리터럴을 쓰지 않는다(⑤ 하드코딩 금지).
  assert.ok(!/paymentMode\s*:\s*['"]/.test(component), "시트 컴포넌트가 paymentMode 를 리터럴로 박습니다(선택 상태에서만 와야 함)");
  assert.ok(/runPaidAccessGate,\n\s*\}\);/.test(component) && /executeSheetPlan\(plan\.steps/.test(component),
    "시트 결제가 상태 모듈 실행 계획(executeSheetPlan)을 거치지 않습니다");
  const payFn = component.slice(component.indexOf("async function pay()"), component.indexOf("const priceText"));
  assert.ok(payFn.length > 0 && /closeConsent\(\)/.test(payFn), "시트 실패 경로가 환불 동의를 지우지 않습니다");
  assert.ok(/function close\(\) \{[\s\S]{0,80}closeConsent\(\)/.test(component), "시트 닫기가 환불 동의를 지우지 않습니다");
}

/**
 * verify:checkout-pass-card — 순수 상태 모듈을 실제로 실행한다.
 * @param {(label: string, fn: () => unknown) => unknown} check 가드의 check(동기/비동기 둘 다 받는다)
 */
export async function runSheetBehaviorChecks(root, check, { directPayMethodOrder, isDirectPayMethodEnabled } = {}) {
  const sheet = await import(pathToFileURL(resolve(root, FLOW_V2_SHEET_STATE)).href);
  const base = { listPriceKRW: 9900, membershipCreditCost: 99, policy: { discountAllowed: true }, signedIn: true };
  const gate = { featureKey: "yeongnyangi-saju-mackerel", reason: "fixture", requestId: "yn-fixture", cost: 99, amountKRW: 9900, membershipCreditCost: 99 };
  const spies = () => {
    const calls = [];
    return {
      calls,
      impl: {
        setSelectedDirectPayMethod: (id) => { calls.push(["setSelectedDirectPayMethod", id]); return isDirectPayMethodEnabled ? (isDirectPayMethodEnabled(id) ? id : "") : id; },
        setRefundConsentAgreed: (v) => { calls.push(["setRefundConsentAgreed", v]); return v; },
        runPaidAccessGate: async (args) => { calls.push(["runPaidAccessGate", args.paymentMode]); return { ok: true }; },
      },
    };
  };
  await check("시트 ① 스냅샷 없음: 이용권 확인 항목이 있고, 여는 것만으로 실행 0", async () => {
    const model = sheet.resolveSheetModel({ ...base, eligibility: null });
    assert.ok(model.options.some((o) => o.id === "pass-check" && o.enabled), "pass-check 항목 없음");
    assert.equal(model.auto, "direct");
    const { calls, impl } = spies();
    await sheet.executeSheetPlan(sheet.planSheetOpen(), impl);
    assert.deepEqual(calls, [], "시트를 열었을 뿐인데 결제 함수가 불렸다");
  });
  await check("시트 ② 이용권 확인 → runPaidAccessGate(MEMBERSHIP_PASS) 만, 수단·동의 0", async () => {
    const model = sheet.resolveSheetModel({ ...base, eligibility: null });
    const plan = sheet.planSheetPay({ quote: sheet.quoteSelection(model, "pass-check"), methodId: "CARD", gate });
    const { calls, impl } = spies();
    await sheet.executeSheetPlan(plan.steps, impl);
    assert.deepEqual(calls, [["runPaidAccessGate", "MEMBERSHIP_PASS"]]);
  });
  await check("시트 ③ 단건: setSelectedDirectPayMethod → setRefundConsentAgreed(true) → runPaidAccessGate(DIRECT_KRW)", async () => {
    const model = sheet.resolveSheetModel({ ...base, eligibility: {} });
    const plan = sheet.planSheetPay({ quote: sheet.quoteSelection(model, "direct"), methodId: "CARD", gate });
    const { calls, impl } = spies();
    await sheet.executeSheetPlan(plan.steps, impl);
    assert.deepEqual(calls, [["setSelectedDirectPayMethod", "CARD"], ["setRefundConsentAgreed", true], ["runPaidAccessGate", "DIRECT_KRW"]]);
    const off = sheet.planSheetPay({ quote: sheet.quoteSelection(model, "direct"), methodId: "", gate });
    assert.equal(off.blocked, true, "수단 없이 단건 계획이 만들어졌다");
    if (isDirectPayMethodEnabled) {
      const disabled = (directPayMethodOrder || []).find((id) => !isDirectPayMethodEnabled(id));
      if (disabled) {
        const second = spies();
        const run = await sheet.executeSheetPlan(sheet.planSheetPay({ quote: sheet.quoteSelection(model, "direct"), methodId: disabled, gate }).steps, second.impl);
        assert.equal(run.ok, false, `비활성 수단 ${disabled} 로 게이트가 열렸다`);
        assert.ok(!second.calls.some(([name]) => name === "runPaidAccessGate"), "비활성 수단인데 게이트 호출");
      }
    }
  });
  await check("시트 ④ 앱: 수단 행·수단 기록 0 / iOS: 결제 버튼 없음", async () => {
    const app = sheet.resolveSheetModel({ ...base, native: true, eligibility: {} });
    const quote = sheet.quoteSelection(app, "direct");
    assert.equal(quote.showMethods, false);
    const { calls, impl } = spies();
    await sheet.executeSheetPlan(sheet.planSheetPay({ quote, methodId: "CARD", gate }).steps, impl);
    assert.ok(!calls.some(([name]) => name === "setSelectedDirectPayMethod"), "앱에서 웹 결제수단을 기록했다");
    const ios = sheet.quoteSelection(sheet.resolveSheetModel({ ...base, native: true, ios: true, eligibility: {} }), "direct");
    assert.equal(ios.blocked, true);
    assert.equal(ios.buttonLabel, "");
    assert.deepEqual(sheet.planSheetPay({ quote: ios, gate }).steps, []);
  });
  await check("시트 ⑤ 닫기 → setRefundConsentAgreed(false)", async () => {
    const { calls, impl } = spies();
    await sheet.executeSheetPlan(sheet.planSheetClose(), impl);
    assert.deepEqual(calls, [["setRefundConsentAgreed", false]]);
  });
  await check("시트 ⑦ 영냥이 팩: 자동 선택 우선, 실행은 redeemServicePack 1회·게이트 0 / 주입 없으면 중단", async () => {
    const model = sheet.resolveSheetModel({ ...base, packs: [{ id: "ent-1", label: "팩", remainingUses: 1, available: true }], eligibility: { passCanUse: true } });
    assert.equal(model.auto, `${sheet.SHEET_PACK_PREFIX}ent-1`, "팩이 이용권보다 먼저 자동 선택되지 않았다(defaultCheckoutMethod 와 다름)");
    const plan = sheet.planSheetPay({ quote: sheet.quoteSelection(model, model.auto), methodId: "CARD", gate });
    const { calls, impl } = spies();
    impl.redeemServicePack = async (_gate, id) => { calls.push(["redeemServicePack", id]); return "done"; };
    await sheet.executeSheetPlan(plan.steps, impl);
    assert.deepEqual(calls, [["redeemServicePack", "ent-1"]], "팩 선택인데 게이트·수단·동의가 불렸다");
    const second = spies();
    const run = await sheet.executeSheetPlan(plan.steps, second.impl);
    assert.equal(run.ok, false);
    assert.deepEqual(second.calls, [], "팩 redeem 미주입인데 다른 결제 함수로 새었다");
  });
  await check("시트 ⑥ 최근 수단: 표에 없거나 비활성이면 무시", () => {
    const order = directPayMethodOrder || ["CARD", "TRANSFER", "KAKAOPAY", "MOBILE"];
    const enabled = isDirectPayMethodEnabled || ((id) => id !== "MOBILE");
    const disabled = order.find((id) => !enabled(id));
    for (const recent of ["NOT_A_METHOD", disabled].filter(Boolean)) {
      const picked = sheet.resolvePayMethods({ order, isEnabled: enabled, recent, fallback: "CARD" });
      assert.notEqual(picked.selected, recent, `최근 수단 ${recent} 가 선택됐다`);
      assert.ok(!picked.visible.includes(recent));
    }
    assert.ok(sheet.resolvePayMethods({ order, isEnabled: enabled, recent: null, fallback: "CARD" }).visible.length <= 4);
  });
}
