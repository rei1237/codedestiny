#!/usr/bin/env node
// 유료 LLM 큐 경로 커버리지 검증기 (A1, 2026-12-03, fail-closed).
// 불변식: 결제·해금이 성공한 유료 LLM 상담은 브라우저가 떠나도 서버 큐가 끝까지 배달한다.
// 잡는 것:
//   1. 카탈로그의 LLM 판매 키(buildPaidDeliveryInventory, LLM_DELIVERY_KINDS) 전부가 아래 큐 경로 중 하나에 있거나
//      QUEUE_EXCEPTIONS 에 이유와 함께 있어야 한다. 어디에도 없으면 실패(새 유료 LLM 상품의 큐 밖 출시 차단).
//        prepared — PREPARED_PRODUCTS(featureKey→service) → ggul-prepared-delivery LOADERS → GGUL_DELIVERY_QUEUE
//        narrative — INTENT_PRODUCTS(정규화 키) → paid-narrative 의도 승격 → GGUL_DELIVERY_QUEUE
//        channel — consultationChannel 이 주문 디스패치 채널(fortune=YEONGNYANGI_QUEUE, education=진로 지도 큐)을 준다
//   2. prepared 서비스는 GGUL_QUEUE_SERVICES(전달 어댑터)와 LOADERS 양쪽에 있어야 한다.
//   3. 큐 상품은 전부 회당(per_use)이어야 한다 — 확정·이용권·월정석 경로는 "이미 해금(alreadyUnlocked)"일 때 디스패치를
//      건너뛰는데, 그 분기는 영구 해금 상품에서만 생긴다. 큐 상품이 영구 해금이 되면 재구매 배달이 빠진다.
//   4. 예외는 실제 LLM 판매 키여야 하고 큐 경로에 이미 있으면 안 된다(낡은 예외 실패).
//   5. 배선: 결제 확정·웹훅·재조정(재지급 포함)·이용권·월정석 성공 경로와 10분 cron 이 디스패치/outbox/감시를 부른다.
//   6. 자기 변이 검사: 위 근거를 하나씩 깬 판정이 매번 실패해야 한다(도는 가드가 아니라 무는 가드).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// 큐 경로 밖에 두는 LLM 판매 키. 이유 필수.
export const QUEUE_EXCEPTIONS = Object.freeze({
  "palm-reading-general": "저장 후 결제(SAVE_BEFORE_CHARGE) — 결과를 결제 전에 저장하므로 '결제됐는데 배달 작업 없음' 상태가 생기지 않는다",
  "compat-saju-compatibility": "기존 구매분 재개 전용(PAID_INTENT_EXCLUSIONS) — 2026-11-26 이후 신규 판매는 비LLM 라이트·별도 프리미엄 상담",
});

// 주문 디스패치 채널 → 실제 큐. consultation-dispatch.js admit 의 분기와 같아야 한다.
export const CHANNEL_QUEUES = Object.freeze({ fortune: "YEONGNYANGI_QUEUE", education: "enqueueNeoEducationPayment" });
const SAMPLE_REQUEST_IDS = Object.freeze([`yn-${"a".repeat(64)}`, `fc-${"a".repeat(64)}`, "sample-request"]);

// 결제·해금 성공 → 디스패치, 10분 cron → outbox·감시 배선. min 은 소스 안 최소 출현 수.
export const DISPATCH_WIRING = Object.freeze([
  { file: "worker/payments/index.js", pattern: "await (await import('./ggul-delivery.js')).dispatchPaidGgulPurchase(env, ", min: 4, why: "확정 알림 + coin-gate/moonstone + pass-check + moonstone/spend" },
  { file: "worker/payments/index.js", pattern: "await notifyConfirmedConsultation(env, ", min: 2, why: "confirmOrder 재생·정산 두 갈래(클라이언트 확정·웹훅·재조정 정산 공용)" },
  { file: "worker/payments/index.js", pattern: "await dispatchRegrantedOrders(env, regranted)", min: 1, why: "runPaymentsV2Reconcile 재지급 뒤 디스패치" },
  { file: "worker/payments/index.js", pattern: "regranted.push(order)", min: 1, why: "재지급 성공 주문만 디스패치 대상으로 모은다" },
  { file: "worker/index.js", pattern: "recoverConsultationOrders(env)", min: 1, why: "10분 cron 주문 디스패치 재시도" },
  { file: "worker/index.js", pattern: "dispatchGgulDeliveryOutbox(env)", min: 1, why: "10분 cron 전달 작업 outbox" },
  { file: "worker/index.js", pattern: "dispatchPreparedGgulOutbox", min: 1, why: "10분 cron prepared outbox(결제 재확인 후 승격)" },
  { file: "worker/index.js", pattern: "runGgulDeliveryNotifications", min: 1, why: "10분 cron 감시 — 결제 후 첫 저장 없음·진행 정체 경보" },
  { file: "worker/lib/paid-narrative-recovery-task.js", pattern: "promotePaidIntents(env", min: 1, why: "paid-narrative 의도 승격 cron" },
  { file: "worker/lib/ggul-delivery-notifications.js", pattern: "PAID_WITHOUT_FIRST_SAVE", min: 1, why: "결제됐는데 첫 저장 없음 경보 코드" },
  { file: "worker/lib/ggul-delivery-notifications.js", pattern: "DELIVERY_PROGRESS_STALLED", min: 1, why: "N분 진행 없음 경보 코드" },
]);

const count = (text, needle) => (needle ? String(text || "").split(needle).length - 1 : 0);

export function classify(input, key) {
  if (Object.hasOwn(input.prepared, key)) return { path: "prepared", service: input.prepared[key] };
  const canonical = input.canonical(key);
  if (Object.hasOwn(input.intent, canonical)) return { path: "narrative", service: "paid-narrative" };
  const channel = input.channels[key] || "";
  if (Object.hasOwn(CHANNEL_QUEUES, channel)) return { path: "channel", service: CHANNEL_QUEUES[channel] };
  return null;
}

/** 순수 판정. 실패 문자열 목록을 돌려준다(빈 배열 = 통과). */
export function evaluate(input) {
  const failures = [];
  const llm = new Set(input.llmFeatureKeys);
  for (const key of input.llmFeatureKeys) {
    const route = classify(input, key);
    if (!route && !Object.hasOwn(input.exceptions, key)) failures.push(`${key}: LLM 판매 키가 큐 경로(prepared·narrative·channel)에도 QUEUE_EXCEPTIONS 에도 없다`);
    if (route && Object.hasOwn(input.exceptions, key)) failures.push(`${key}: 큐 경로(${route.path})에 있는데 QUEUE_EXCEPTIONS 에도 남아 있다 — 낡은 예외를 지운다`);
  }
  for (const [key, reason] of Object.entries(input.exceptions)) {
    if (!llm.has(key)) failures.push(`${key}: QUEUE_EXCEPTIONS 항목이 LLM 판매 키가 아니다(낡은 예외)`);
    if (String(reason || "").trim().length < 10) failures.push(`${key}: QUEUE_EXCEPTIONS 이유가 비었다`);
  }
  for (const [key, service] of Object.entries(input.prepared)) {
    if (!input.queueServices.includes(service)) failures.push(`${key}: prepared 서비스 ${service} 가 GGUL_QUEUE_SERVICES(전달 어댑터)에 없다`);
    if (!input.loaders.includes(service)) failures.push(`${key}: prepared 서비스 ${service} 의 LOADERS 항목이 ggul-prepared-delivery.js 에 없다`);
  }
  if (!input.queueServices.includes("paid-narrative")) failures.push("GGUL_QUEUE_SERVICES 에 paid-narrative 가 없다");
  for (const key of [...Object.keys(input.prepared), ...Object.keys(input.intent)]) {
    const billing = input.billingTypes[key];
    if (billing !== "per_use") failures.push(`${key}: 큐 상품의 billingType 이 per_use 가 아니다(${billing}) — alreadyUnlocked 분기가 재구매 디스패치를 건너뛴다`);
  }
  for (const rule of input.wiring) {
    const found = count(input.sources[rule.file], rule.pattern);
    if (found < rule.min) failures.push(`${rule.file}: "${rule.pattern}" ${found}회 < ${rule.min}회 — ${rule.why}`);
  }
  return failures;
}

/** 자기 변이: 근거를 하나씩 깬 입력마다 evaluate 가 실패해야 한다. 살아남은 변이 이름을 돌려준다. */
export function mutationCheck(input) {
  const mutants = [];
  const clone = () => ({ ...input, prepared: { ...input.prepared }, intent: { ...input.intent }, channels: { ...input.channels },
    exceptions: { ...input.exceptions }, billingTypes: { ...input.billingTypes }, sources: { ...input.sources }, queueServices: [...input.queueServices], loaders: [...input.loaders] });
  mutants.push(["unknown-llm-key", (m) => { m.llmFeatureKeys = [...m.llmFeatureKeys, "mutant-unqueued-llm"]; }]);
  mutants.push(["stale-exception", (m) => { m.exceptions["mutant-stale"] = "존재하지 않는 판매 키에 대한 예외 이유"; }]);
  for (const key of Object.keys(input.exceptions)) mutants.push([`drop-exception:${key}`, (m) => { delete m.exceptions[key]; }]);
  const firstPrepared = Object.keys(input.prepared)[0], firstIntent = Object.keys(input.intent)[0];
  mutants.push(["prepared-unlock", (m) => { m.billingTypes[firstPrepared] = "unlock"; }]);
  mutants.push(["intent-unlock", (m) => { m.billingTypes[firstIntent] = "unlock"; }]);
  mutants.push(["drop-prepared-product", (m) => { delete m.prepared[firstPrepared]; }]);
  mutants.push(["drop-queue-service", (m) => { m.queueServices = m.queueServices.filter((s) => s !== input.prepared[firstPrepared]); }]);
  mutants.push(["drop-loader", (m) => { m.loaders = m.loaders.filter((s) => s !== input.prepared[firstPrepared]); }]);
  const firstChannel = Object.keys(input.channels).find((key) => input.channels[key] && input.llmFeatureKeys.includes(key) && !Object.hasOwn(input.exceptions, key));
  if (firstChannel) mutants.push(["drop-channel", (m) => { m.channels[firstChannel] = ""; }]);
  for (const rule of input.wiring) {
    mutants.push([`wiring:${rule.pattern}`, (m) => { m.sources[rule.file] = String(m.sources[rule.file]).split(rule.pattern).join("/*mutant*/"); }]);
  }
  const survivors = [];
  for (const [name, mutate] of mutants) {
    const m = clone();
    mutate(m);
    if (evaluate(m).length === 0) survivors.push(name);
  }
  return { total: mutants.length, survivors };
}

export async function loadInput(root = ROOT) {
  const href = (rel) => pathToFileURL(path.join(root, rel)).href;
  const { buildPaidDeliveryInventory, LLM_DELIVERY_KINDS } = await import(href("scripts/lib/paid-delivery-inventory.mjs"));
  const { PREPARED_PRODUCTS, INTENT_PRODUCTS, canonicalPaidIntentFeatureKey, consultationChannel } = await import(href("worker/payments/consultation-products.js"));
  const { GGUL_QUEUE_SERVICES } = await import(href("worker/lib/ggul-delivery-adapters.js"));
  const { getPaidFeatureBillingType } = await import(href("worker/lib/paid-feature-registry.js"));
  const cwd = process.cwd();
  process.chdir(root); // 인벤토리는 상대 경로로 docs/payments 를 읽는다.
  let inventory;
  try { inventory = buildPaidDeliveryInventory(); } finally { process.chdir(cwd); }
  const llmFeatureKeys = inventory.products.filter((row) => LLM_DELIVERY_KINDS.includes(row.deliveryKind)).map((row) => row.featureKey);
  const channels = {};
  for (const key of llmFeatureKeys) {
    channels[key] = SAMPLE_REQUEST_IDS.map((requestId) => consultationChannel({ featureKey: key, requestId })).find((c) => Object.hasOwn(CHANNEL_QUEUES, c)) || "";
  }
  const billingTypes = {};
  for (const key of [...Object.keys(PREPARED_PRODUCTS), ...Object.keys(INTENT_PRODUCTS)]) billingTypes[key] = getPaidFeatureBillingType(key);
  const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
  const preparedSource = read("worker/lib/ggul-prepared-delivery.js");
  const loaderBlock = preparedSource.slice(preparedSource.indexOf("const LOADERS"), preparedSource.indexOf("};", preparedSource.indexOf("const LOADERS")));
  const loaders = [...loaderBlock.matchAll(/'([^']+)':\s*\(\)\s*=>\s*import\(/g)].map((match) => match[1]);
  const sources = {};
  for (const rule of DISPATCH_WIRING) sources[rule.file] ??= read(rule.file);
  return { llmFeatureKeys, prepared: { ...PREPARED_PRODUCTS }, intent: { ...INTENT_PRODUCTS }, canonical: canonicalPaidIntentFeatureKey,
    channels, queueServices: [...GGUL_QUEUE_SERVICES], loaders, billingTypes, exceptions: { ...QUEUE_EXCEPTIONS }, wiring: DISPATCH_WIRING, sources };
}

async function main() {
  const input = await loadInput();
  if (input.llmFeatureKeys.length === 0) {
    console.error("verify:paid-llm-queue-coverage FAIL — LLM 판매 키를 하나도 읽지 못했다(인벤토리 경로 확인)");
    process.exit(1);
  }
  const failures = evaluate(input);
  const mutation = mutationCheck(input);
  if (failures.length || mutation.survivors.length) {
    console.error("verify:paid-llm-queue-coverage FAIL");
    for (const failure of failures) console.error(`  - ${failure}`);
    for (const name of mutation.survivors) console.error(`  - 변이가 살아남았다(가드가 물지 않는다): ${name}`);
    process.exit(1);
  }
  const tally = {};
  for (const key of input.llmFeatureKeys) { const route = classify(input, key); const k = route ? route.path : "exception"; tally[k] = (tally[k] || 0) + 1; }
  console.log(`verify:paid-llm-queue-coverage ok — LLM 판매 키 ${input.llmFeatureKeys.length}개(prepared ${tally.prepared || 0} · narrative ${tally.narrative || 0} · channel ${tally.channel || 0} · 예외 ${tally.exception || 0}), 큐 상품 per_use ${Object.keys(input.billingTypes).length}개, 배선 ${input.wiring.length}개, 변이 ${mutation.total}/${mutation.total} 탐지`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => { console.error(error?.stack || error); process.exit(1); });
}
