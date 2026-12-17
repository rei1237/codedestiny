import { completeNarrativeBody } from "../lib/paid-narrative-candidate.js";
import { registerPreparedGgulDelivery, assertPreparedGgulInput, preparedGgulRequest } from '../lib/ggul-prepared-delivery.js';
import { deferStoredGgulDelivery, ggulNativeLeaseMs } from '../lib/ggul-native-delivery.js';
import {nativeTossContext} from '../toss/native-context.js';
import { FEATURE_KEY_PRICE_TABLE } from "../lib/paid-feature-registry.js";
// 휴먼 디자인 프리미엄 리포트 — 회당 결제(human-design-report, 100코인 = ₩10,000).
//
//   POST /api/human-design-report/start     결제 확인 + 차트 준비 + 문서 생성. 🔴 LLM 을 부르지 않는다
//   POST /api/human-design-report/generate  한 요청 = 한 웨이브(동시성 4). 🔴 결제를 재검증하지 않는다
//   GET  /api/human-design-report/result    재열람. 🔴 결제 게이트 없음
//
// 왜 무료 차트 라우트(human-design.js)와 파일을 나눴나
// ─────────────────────────────────────────────────────────────────────────────
// 무료 라우트는 무료 계약(인증만)을, 유료 라우트는 결제 계약을 각자 갖는다. 나크샤트라
// (nakshatra.js ↔ nakshatra-premium.js)와 운명의 지도(destiny-compass.js ↔ -ai.js)가 정한
// 관례이고, 한 파일에 섞으면 "무료 경로에 결제 검사가 새는" 사고가 반복된다.
//
// 왜 한 요청에 다 안 만드나
// ─────────────────────────────────────────────────────────────────────────────
// 엣지 응답 데드라인이 100초다. 12,000자는 gemini-2.5-flash 비스트리밍 기준 약 90초가 들어 데드라인에 붙는다
// (인생의 책 실측). 그래서 서버가 18유닛으로 쪼개 한 요청당 4개씩만 만들고, 클라이언트가
// 끝날 때까지 반복 호출한다. 🔴 ctx.waitUntil 백그라운드 생성은 이 저장소에서 금지다.
//
// 결제와 생성을 한 트랜잭션으로 묶지 않는다
// ─────────────────────────────────────────────────────────────────────────────
// /start 가 결제를 확인하고 환불 가능 상태를 연다. 생성이 실패해도 결제를 되돌릴 뿐 결과를
// 버리지 않는다 — 렌더 가능한 분량이 남아 있으면 degraded 로 전달하고 결제를 유지한다.

import { resultStorageUnavailable, resultStorageFailurePayload } from "../lib/result-storage.js";
import { countPaidReportBodyChars, dropRepeatedReportSentences, hasRepeatedReportPassage } from "../lib/paid-report-quality.js";
import { tokensRequiredForChars } from "../lib/llm-budget.js";
import { isPaidResultRevoked, isStoredPaidResultRevoked } from "../lib/paid-result-revocation.js";
import { getRoutePath, json, methodNotAllowed, notFound, readJson, HttpError } from "../lib/http.js";
import { isAuthDbInfraError, requireAuth } from "../lib/auth.js";
import { connectDb, isTransientMongoError, withMongoRetry } from "../lib/db.js";
import { STUCK_LIVE_LEASE_MS, logStuckSettled, logStuckUnsettled } from "../lib/paid-delivery-stuck.js";
import { HumanDesignCalculation, HumanDesignReport } from "../lib/models.js";
import { logPerUsePaymentProof, verifyPerUsePayment } from "../lib/nakshatra-paid-access.js";
import { calculateHumanDesignChart } from "../lib/human-design-ephemeris.js";
import { callGeminiJsonWithRetry } from "../lib/structured-consultation.js";
import { escapeRawControlCharsInJsonStrings } from "../lib/json-text-repair.js";
import { createLlmCacheStore } from "../lib/llm-cache-store.js";
import { getAmbientAiLocale } from "../lib/ai-locale-context.js";
import { toAiLocale } from "../../lib/i18n/ai-locale.js";
import { completeServiceExecution, failServiceExecution, startServiceExecution } from "../lib/service-execution-task.js";
import { systemTraitProfile } from "../lib/consultation-trait-source.js";
import { traitAdditions, traitStartMeta, withOpeningTrait } from "../lib/consultation-trait-start.js";
import { CALCULATION_VERSION } from "../../lib/human-design/version.js";
import { clean, computeInputHash, isValidBirth, normalizeBirthBody } from "../lib/human-design-birth-input.js";
import {
  HD_REPORT_LOCALES,
  HD_REPORT_LOCK_TTL_MS,
  HD_REPORT_MAX_SECTION_ATTEMPTS,
  HD_REPORT_MAX_WAVES,
  HD_REPORT_SECTIONS,
  HD_REPORT_SECTION_CONCURRENCY,
  HD_REPORT_SECTION_MAX_OUTPUT_TOKENS,
  HD_REPORT_SECTION_TIMEOUT_MS,
  HD_REPORT_VERSION,
  buildAllowedIds,
  buildHumanDesignFactSnapshot,
  effectiveMinChars,
  hdReportFallbackMinChars,
  rememberSentences,
  requiredSubsectionIds,
  scrubHumanDesignFactualSentences,
  sectionCharCount,
  validateHumanDesignReportSection,
} from "../lib/human-design-report-contract.js";
import {
  HD_REPORT_SECTION_TITLES,
  HD_TRAIT_CHAPTERS,
  buildHumanDesignReportSectionPrompt,
  sectionDigest,
} from "../lib/human-design-report-prompt.js";

// 레지스트리(worker/lib/paid-feature-registry.js)와 일치해야 한다.
// 🔴 scripts/verify-human-design-report.mjs 가 이 셋의 정합성을 강제한다.
const FEATURE_KEY = "human-design-report";
const COIN_PRICE = FEATURE_KEY_PRICE_TABLE["human-design-report"].cost;
const AMOUNT_KRW = COIN_PRICE * 100;

const CHART_ARCHIVE_ID_PREFIX = "human-design-chart";

const MESSAGES = Object.freeze({
  login: "로그인이 필요합니다.",
  invalidInput: "생년월일·태어난 시각·타임존을 정확히 입력해 주세요.",
  degraded: "잠시 접속이 불안정합니다. 잠시 후 다시 시도해 주세요.",
  ephemeris: "천문 계산 엔진을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.",
  failed: "리포트를 만들지 못했습니다. 결제는 되돌려 드렸습니다.",
  busy: "리포트를 만드는 중입니다. 잠시 후 다시 시도해 주세요.",
  notFound: "리포트를 찾지 못했습니다.",
});

function degraded() {
  return json(
    { ok: false, retryable: true, reason: "TEMPORARILY_UNAVAILABLE", message: MESSAGES.degraded },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}

const noStore = { "Cache-Control": "no-store" };

function resolveLocale(body) {
  return toAiLocale(getAmbientAiLocale() || body?.locale);
}

function reportKeyOf(inputHash, locale) {
  return `${inputHash}:${locale}:${HD_REPORT_VERSION}`;
}

function executionKeyOf(requestId) {
  return `${FEATURE_KEY}:${requestId}`;
}

/** 화면·PDF 가 함께 쓰는 공개 형태. 저장 문서의 내부 필드(lock·basis)는 내보내지 않는다. */
function publicReport(doc) {
  const sections = (doc.sections || [])
    // 미완성 본문도 표시하되 완료 진행률은 검증된 섹션만 센다.
    .filter((section) => section.status === "ok" || section.status === "degraded")
    .sort((a, b) => a.order - b.order)
    .map((section) => ({
      key: section.key,
      order: section.order,
      title: section.title,
      body: section.body,
      subsections: section.subsections || [],
      keyPoints: section.keyPoints || [],
      evidence: section.evidence || [],
    }));
  return {
    reportId: doc.id,
    chart: doc.basis?.chart || null,
    contractVersion: doc.contractVersion,
    locale: doc.locale,
    status: doc.status,
    degraded: doc.degraded === true,
    totalChars: doc.totalChars || 0,
    progress: { completed: (doc.sections || []).filter(section => section.status === "ok").length, total: HD_REPORT_SECTIONS.length },
    sections,
  };
}

// ── 저장 ─────────────────────────────────────────────────────────────────────

async function findReport(env, userId, filter) {
  await connectDb(env);
  return withMongoRetry(env, () => HumanDesignReport.findOne({ userId, ...filter }).lean());
}

async function findArchivedChart(env, userId, inputHash) {
  try {
    await connectDb(env);
    return await withMongoRetry(env, () => HumanDesignCalculation.findOne({
      userId,
      inputHash,
      calculationVersion: CALCULATION_VERSION,
    }).lean());
  } catch (error) {
    console.error("[human-design-report] chart lookup failed", clean(error?.message || error, 200));
    return null;
  }
}

/**
 * 🔴 락 획득과 문서 읽기를 **한 번의 왕복**으로 겸한다. `{new:true}` 가 갱신된 문서 전체를
 *    돌려주므로 웨이브당 DB 읽기가 1회로 끝난다(LAX↔서울 왕복이 1.3초라 이게 설계 목표다).
 *    획득 실패는 "이미 다른 요청이 이 리포트를 만들고 있다" 는 뜻이고, 그게 이중 팬아웃을 막는다.
 */
async function claimWave(env, userId, reportId) {
  await connectDb(env);
  const staleBefore = new Date(Date.now() - ggulNativeLeaseMs(env, HD_REPORT_LOCK_TTL_MS));
  return withMongoRetry(env, () => HumanDesignReport.findOneAndUpdate(
    {
      id: reportId,
      userId,
      status: { $in: ["generating", "delivery_pending"] },
      // 🔴 웨이브 상한. 이게 없으면 클라이언트가 /generate 를 무한히 부를 수 있고, 실패가
      //    반복되는 리포트 하나가 LLM 호출을 끝없이 태운다. 상한을 조건에 넣어야 원자적으로 막힌다.
      waveCount: { $lt: HD_REPORT_MAX_WAVES },
      $or: [
        { "lock.at": { $exists: false } },
        { "lock.at": null },
        { "lock.at": { $lt: staleBefore } },
      ],
    },
    { $inc: { waveCount: 1 }, $set: { lock: { at: new Date(), token: crypto.randomUUID() } } },
    { new: true },
  ).lean());
}

async function releaseLock(env, userId, reportId, token) {
  try {
    await connectDb(env);
    await withMongoRetry(env, () => HumanDesignReport.updateOne(
      { id: reportId, userId, "lock.token": token },
      { $set: { lock: null } },
    ));
  } catch (error) {
    // 락은 만료로도 풀린다. 해제 실패가 생성을 막지 않는다.
    console.warn("[human-design-report] lock release failed", clean(error?.message || error, 200));
  }
}

// ── 결제 · 환불 ──────────────────────────────────────────────────────────────

// paymentRef: 카드·간편결제 증빙의 PG 결제 참조(verifyPerUsePayment 가 Payment 문서에서 읽은 값). 원장에 이 값이 있어야
// 생성 실패 확정 때 공용 환불(runPaymentCancel)이 카드 취소를 건너뛰지 않는다. 새 원장을 만들 때만 기록된다($setOnInsert).
async function openRefundableExecution(env, userId, requestId, reportId, transactionId, passRefund, paymentRef) {
  // 관리자 통과는 차감이 없으므로 되돌릴 것도 없다. 이용권 통과는 passRefund 가 있으면
  // monthlySpendCoin 을 실제로 차감했다는 뜻이라 되돌릴 것이 있다(2026-09-12 실사고 수정).
  const hasPassRefund = Number(passRefund?.cost) > 0 && Boolean(passRefund?.cycleKey);
  if (!transactionId && !hasPassRefund) return false;
  // 🔴 되돌릴 자리가 실제로 열렸는지 호출부에 알린다 — 열리지 않았는데 환불을 걸면
  //    없는 실행 건을 닫으려다 실패 로그만 남는다.
  return await startServiceExecution(env, userId, {
    executionKey: executionKeyOf(requestId),
    requestId: executionKeyOf(requestId),
    featureKey: FEATURE_KEY,
    cost: transactionId ? COIN_PRICE : 0,
    sourceTransactionId: transactionId || "",
    ...(paymentRef ? { payment: paymentRef } : {}),
    reportId,
    reportType: "humanDesignPremiumReport",
    idempotencyKey: requestId,
    metadata: { featureKey: FEATURE_KEY, reportId, ...(hasPassRefund ? { passRefund } : {}) },
  }).then(() => true).catch((error) => {
    console.warn("[human-design-report] execution open failed", clean(error?.message || error, 200));
    return false;
  });
}

async function closeExecution(env, userId, requestId, reportId) {
  if (!requestId) return;
  await completeServiceExecution(env, userId, {
    executionKey: executionKeyOf(requestId),
    requestId: executionKeyOf(requestId),
    reportId,
    metadata: { featureKey: FEATURE_KEY, reportId },
  }).catch((error) => {
    console.warn("[human-design-report] execution close failed", clean(error?.message || error, 200));
  });
}

async function refundExecution(env, userId, requestId, reportId, reasonMessage) {
  if (!requestId) return false;
  const result = await failServiceExecution(env, userId, {
    executionKey: executionKeyOf(requestId),
    requestId: executionKeyOf(requestId),
    reportId,
    reasonCode: "human_design_report_generation_failed",
    reasonMessage: clean(reasonMessage, 300),
    failureStage: "generation",
    forceRefundOnClose: true,
  }).catch((error) => {
    console.error("[human-design-report] execution refund failed", clean(error?.message || error, 200));
    return null;
  });
  // 응답이 왔다는 것만으로 환불이 아니다(404·이미 완료·정산 보류·환불할 것 없음) — 실제 환불만 알린다.
  return result?.execution?.status === "refunded" || result?.settlement?.status === "refunded";
}

// ── 생성 ─────────────────────────────────────────────────────────────────────

function parseSectionPayload(raw) {
  const attempt = (text) => {
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  };
  let parsed = attempt(raw);
  // 🔴 responseMimeType 을 줘도 gemini-2.5-flash 는 긴 한국어의 문자열 안에 raw 개행을 넣어
  //    Bad control character 로 파싱을 깨뜨린다(worker/lib/json-text-repair.js 실측 주석).
  if (!parsed) parsed = attempt(escapeRawControlCharsInJsonStrings(String(raw)));
  if (!parsed) {
    const start = String(raw).indexOf("{");
    const end = String(raw).lastIndexOf("}");
    if (start >= 0 && end > start) parsed = attempt(String(raw).slice(start, end + 1));
  }
  return parsed && typeof parsed === "object" ? parsed : null;
}

async function generateSection(env, context, spec, attemptState) {
  const { snapshot, allowed, locale, priorDigests, seenSentences, cacheStore, inputHash, traitPack } = context;
  const requiredIds = requiredSubsectionIds(spec, allowed);
  const built = buildHumanDesignReportSectionPrompt({
    snapshot,
    spec,
    locale,
    requiredIds,
    priorDigests,
    repairIssues: attemptState.issues,
    traitPack,
  });

  const ai = await callGeminiJsonWithRetry(env, built.prompt, {
    // Continue the report in its saved language even if the UI changed between waves.
    locale,
    systemPrompt: built.systemPrompt,
    responseSchema: built.responseSchema,
    baseTokens: Math.max(HD_REPORT_SECTION_MAX_OUTPUT_TOKENS, tokensRequiredForChars(built.targetMaxChars || spec.maxChars)),
    capTokens: Math.max(HD_REPORT_SECTION_MAX_OUTPUT_TOKENS, tokensRequiredForChars(built.targetMaxChars || spec.maxChars)),
    temperature: 0.8,
    taskType: "fortune",
    timeoutMs: HD_REPORT_SECTION_TIMEOUT_MS,
    attempts: 1,
    fallbackToWorkersAI: false,
    // 🔴 폴백을 켠 유료 라우트는 이게 필수다. 안 주면 Workers AI 가 8% 분량을 내놔도
    //    정상 결제 결과로 전달되고 재시도·환불 경로가 사라진다.
    fallbackMinChars: hdReportFallbackMinChars(spec),
    cache: {
      store: cacheStore,
      deterministic: true,
      keyExtra: `${HD_REPORT_VERSION}:${locale}:${spec.key}:${inputHash}`,
      // 🔴 안 주면 분량 미달 응답이 TTL 30일 동안 굳어, 재생성이 같은 미달을 다시 받는다.
      minChars: effectiveMinChars(spec, requiredIds.length),
      skipRead: attemptState.attempt > 1,
    },
    logContext: { route: "human-design-report", section: spec.key, locale },
  });

  if (!ai?.ok || !ai.text) {
    return { ok: false, issues: [`ai_unavailable:${clean(ai?.error, 40) || "unknown"}`], meta: ai };
  }
  const payload = parseSectionPayload(ai.text);
  if (!payload) return { ok: false, issues: ["ai_malformed"], meta: ai };

  const verdict = validateHumanDesignReportSection(payload, {
    spec, snapshot, locale, allowed, requiredIds, seenSentences,
  });
  if (countPaidReportBodyChars(hdSectionBody({ ...payload, subsections: verdict.keptSubsections })) < Math.max(spec.minChars, effectiveMinChars(spec, requiredIds.length))) {
    verdict.ok = false; verdict.issues.push("body_minimum_not_met");
  }
  if (!countPaidReportBodyChars(payload.body) || verdict.keptSubsections.some(row => !countPaidReportBodyChars(row.body))) {
    verdict.ok = false; verdict.issues.push("empty_body");
  }
  return { ok: verdict.ok, issues: verdict.issues, payload, verdict, meta: ai };
}

/** 검증을 통과했거나(ok) 시도를 다 쓴 섹션을 저장 형태로 만든다. */
function toStoredSection(spec, locale, result) {
  const title = HD_REPORT_SECTION_TITLES[spec.key]?.[locale] || spec.key;
  const payload = result.payload || {};
  const subsections = result.verdict?.keptSubsections || [];
  return {
    key: spec.key,
    order: spec.order,
    title: clean(payload.title || title, 160),
    body: String(payload.body || "").trim(),
    subsections,
    keyPoints: (payload.keyPoints || []).map((point) => clean(point, 240)).filter(Boolean).slice(0, 8),
    evidence: result.verdict?.evidence || [],
    chars: sectionCharCount({ ...payload, subsections }),
    status: result.ok ? "ok" : "degraded",
    attempts: result.attempts,
    issues: result.issues.slice(0, 6),
  };
}

// ── 라우트 ───────────────────────────────────────────────────────────────────

async function handleStart(request, env, recoveryAuth = null) {
  const native = nativeTossContext(request);
  const auth = native?.auth || recoveryAuth || await requireAuth(request, env);
  const body = await readJson(request);
  const input = normalizeBirthBody(body);
  if (!isValidBirth(input)) {
    return json({ ok: false, reason: "INVALID_INPUT", message: MESSAGES.invalidInput }, { status: 400 });
  }

  const locale = resolveLocale(body);
  const requestId = clean(body?.requestId || body?.idempotencyKey, 180);
  const inputHash = await computeInputHash(input);
  const reportKey = (native ? "toss:" : "") + reportKeyOf(inputHash, locale);
  if (!native) await assertPreparedGgulInput(env, { userId: auth.userId, featureKey: FEATURE_KEY, requestId, inputHash });

  // 🔴 이미 만든 리포트면 결제 검사 없이 그대로 돌려준다. 본인이 이미 결제해 받은 것을
  //    다시 여는 길이다(fusion-fortune.js 의 재열람 계약과 같다).
  const existing = await findReport(env, auth.userId, { reportKey });
  if (existing && existing.status !== "generation_failed") {
    if (native) await native.assertStored(existing);
    else if (existing.accessSource === "toss") return notFound();
    if (existing.status !== "completed" && !await verifyStoredHdAccess(existing, env, native)) return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED" }, { status: 402 });
    return json({ ok: true, reused: true, ...publicReport(existing) }, { headers: noStore });
  }

  // 🔴 차트 조회와 결제 증빙을 **겹쳐서** 읽는다. 둘은 서로를 필요로 하지 않고,
  //    LAX↔서울 왕복이 1.3초라 직렬로 두면 그만큼 그대로 늘어난다.
  const [archived, proof] = await Promise.all([
    findArchivedChart(env, auth.userId, inputHash),
    (native ? native.access(requestId, {inputHash, locale}) : verifyPerUsePayment(env, {
      userId: auth.userId,
      featureKey: FEATURE_KEY,
      coinPrice: COIN_PRICE,
      requestId,
      requireExisting: Boolean(recoveryAuth?.requireExisting),
    })).catch((error) => {
      console.error("[human-design-report] payment verify threw", clean(error?.message || error, 200));
      return { proven: null, source: "", reason: "VERIFY_THREW" };
    }),
  ]);
  logPerUsePaymentProof(FEATURE_KEY, proof);

  // 🔴 null 은 판단 보류(DB 장애)다. 402 로 세탁하면 결제한 사용자가 막힌다 — 503 이어야 한다.
  if (proof.proven === null) return degraded();
  if (proof.proven !== true) {
    return json(
      { ok: false, reason: "PAYMENT_REQUIRED", featureKey: FEATURE_KEY, coinPrice: COIN_PRICE, amountKRW: AMOUNT_KRW },
      { status: 402, headers: noStore },
    );
  }

  // 🔴 증빙이 통과한 이 지점에서 차감은 **이미 끝나 있다** — verifyPerUsePayment 는 조회 전용이
  //    아니라 코인·월정석을 그 자리에서 차감하고, 이용권 통과도 monthlySpendCoin 을 깎는다.
  //    아래의 차트 계산·확정표 조립·저장은 모두 실패할 수 있으므로 되돌릴 자리를 **여기서** 연다.
  //    실행 기록보다 뒤에서 실패하면 sweepStaleServiceExecutions(service-execution-task.js)도
  //    잠글 건이 없어 그냥 지나치고, 차감은 회수 경로 없이 고아로 남는다(2026-09-19 실측).
  const reportId = `${native ? "toss:" : ""}${FEATURE_KEY}:${auth.userId}:${inputHash}:${locale}`;
  const refundable = native ? false : await openRefundableExecution(env, auth.userId, requestId, reportId, clean(proof.transactionId, 120), proof.passRefund,
    proof.source === "payment" ? proof.paymentRef : undefined);

  // 🔴 클라이언트가 보낸 차트를 믿지 않는다 — 믿으면 결제 없이도 리포트를 받을 수 있다.
  let calculation = archived?.calculation || null;
  if (!calculation) {
    try {
      calculation = await calculateHumanDesignChart(env, input, {
        requestUrl: request.url,
        calculatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error("[human-design-report] calculation failed", clean(error?.message || error, 300));
      if (refundable) await refundExecution(env, auth.userId, requestId, reportId, "chart calculation unavailable");
      return json({ ok: false, retryable: true, reason: "EPHEMERIS_UNAVAILABLE", message: MESSAGES.ephemeris }, { status: 502 });
    }
  }

  let snapshot;
  let allowed;
  try {
    snapshot = buildHumanDesignFactSnapshot(calculation);
    allowed = buildAllowedIds(calculation);
  } catch (error) {
    // fail-closed — 계산 결과가 온전하지 않으면 모델에게 넘기지 않는다.
    console.error("[human-design-report] basis refused", clean(error?.message || error, 200));
    if (refundable) await refundExecution(env, auth.userId, requestId, reportId, "calculation basis incomplete");
    return json({ ok: false, reason: "CALCULATION_INCOMPLETE", message: MESSAGES.failed }, { status: 500 });
  }

  // 새 한국어 리포트만: 계산된 타입·내적 권위·프로파일의 뜻으로 성향 묶음을 만들어 이 문서에 고정한다. 못 만들면 예전 방식 그대로.
  const traitMeta = traitStartMeta(env, FEATURE_KEY, locale, {
    profile: () => systemTraitProfile("humanDesign", calculation), chapters: HD_TRAIT_CHAPTERS, speech: "hamnida",
  });
  const pinnedMeta = Object.keys(traitMeta).length ? traitMeta : null;
  const doc = {
    id: reportId,
    userId: auth.userId,
    profileId: clean(body?.profileId, 120),
    reportKey,
    idempotencyKey: requestId || reportKey,
    calculationId: archived?.id || `${CHART_ARCHIVE_ID_PREFIX}:${auth.userId}:${inputHash}`,
    inputHash,
    calculationVersion: calculation.calculationVersion || CALCULATION_VERSION,
    contractVersion: HD_REPORT_VERSION,
    locale,
    basis: { chart: calculation, snapshot, allowed: { ...allowed, all: [...allowed.all] } },
    status: "generating",
    // 18유닛 자리를 미리 심어 둔다 — 이후 웨이브가 배열 push 없이 제자리 갱신만 하면 된다.
    sections: HD_REPORT_SECTIONS.map((spec) => ({
      key: spec.key,
      order: spec.order,
      title: HD_REPORT_SECTION_TITLES[spec.key]?.[locale] || spec.key,
      body: "",
      subsections: [],
      keyPoints: [],
      evidence: [],
      chars: 0,
      status: "pending",
      attempts: 0,
      issues: [],
    })),
    accessType: proof.source === "pass" ? "pass" : (proof.source === "monthly" ? "membership_credit" : "paid"),
    accessSource: clean(proof.source, 40),
    ...(native ? {paymentId: clean(proof.transactionId,160)} : {}),
    billingRequestId: requestId,
    // 🔴 배달 2판은 새 문서에만 붙는다(진행 중인 1판 문서는 옛 동작으로 끝난다).
    deliveryPlanVersion: hdDeliveryV2Enabled(env) ? HD_DELIVERY_PLAN_VERSION : 1,
    lengthRepairsUsed: 0,
    ...(pinnedMeta ? { llmMeta: pinnedMeta } : {}),
  };

  try {
  await connectDb(env);
  let write;
  if (existing) {
    // 🔴 여기 도달하는 existing 은 generation_failed 하나뿐이다(위 재열람 분기가 나머지를 돌려준다).
    //    그런데 $setOnInsert 는 **기존 문서에 아무것도 쓰지 못한다.** 닫힌 문서를 그대로 두면
    //    /generate 가 곧바로 409 GENERATION_ALREADY_FAILED 를 돌려주고, 사용자는 다시 결제하고도
    //    잠금 화면으로 되돌아온다. reportKey 가 결정적이라 그 고착은 영구적이다.
    // 🔴 waveCount·lock 은 doc 에 없으므로 여기서 따로 되돌린다. 소진된 waveCount 가 남으면
    //    claimWave 의 상한 조건이 첫 웨이브부터 걸린다.
    // 🔴 billingRequestId 는 doc 안에서 이번 requestId 로 갱신된다 — 옛 값을 남기면 이후 환불이
    //    이미 환불된 실행을 다시 닫고, 이번 결제금은 영영 돌아가지 않는다.
    write = await withMongoRetry(env, () => HumanDesignReport.updateOne(
      { userId: auth.userId, reportKey, status: "generation_failed" },
      {
        $set: {
          ...doc,
          waveCount: 0,
          providerCallCount: 0,
          totalChars: 0,
          qualityIssues: [],
          degraded: false,
          lock: null,
          generationError: null,
          llmMeta: pinnedMeta,
          completedAt: null,
        },
      },
    ));
  } else {
    write = await withMongoRetry(env, () => HumanDesignReport.updateOne(
      { userId: auth.userId, reportKey },
      { $setOnInsert: doc },
      { upsert: true },
    ));
  }

  if (!write || !(write.matchedCount || write.upsertedCount)) throw resultStorageUnavailable(reportId);
  const saved = await findReport(env, auth.userId, { id: reportId });
  if (!saved || saved.status !== "generating" || saved.billingRequestId !== requestId || !saved.basis?.snapshot) throw resultStorageUnavailable(reportId);
  } catch { throw resultStorageUnavailable(reportId); }
  await deferStoredGgulDelivery(env, 'human-design-report', auth.userId, reportId, doc.accessType);
  // 🔴 저장 실패 창은 여기서 즉시 환불하지 않는다 — 쓰기가 들어갔는지 확인할 수 없는 창이라
  //    (재읽기 실패 포함) 환불과 동시에 문서가 살아 있으면 무료 리포트가 된다. 대신 실행 기록이
  //    위에서 이미 열려 있으므로, 완주하지 못하면 만료 스윕이 되돌린다.

  return json(
    {
      ok: true,
      reused: false,
      reportId,
      locale,
      status: "generating",
      progress: { completed: 0, total: HD_REPORT_SECTIONS.length },
      plan: HD_REPORT_SECTIONS.map((spec) => ({
        key: spec.key,
        order: spec.order,
        title: HD_REPORT_SECTION_TITLES[spec.key]?.[locale] || spec.key,
      })),
    },
    { headers: noStore },
  );
}

// ── 배달 2판 (2026-11-08) ────────────────────────────────────────────────────
// 새 /start 문서에만 deliveryPlanVersion 2 를 박는다. 진행 중인 1판 문서는 옛 동작 그대로 끝난다.
//   · 마지막 시도도 실패한 섹션은 확정값과 어긋나는 문장만 덜어 내고 degraded 로 배달한다(partial 멈춤 없음).
//   · 본문이 하나도 없는 섹션은 한 번 더(구제) 부른다. 그래도 비면 나머지를 배달한다.
//   · 분량 미달(하한 아래) 섹션만, 첫 초안이 다 나온 뒤 가장 짧은 것부터 책당 최대 4개를 한 번씩 수리한다.
//   · 섹션 사이 반복 문장은 완성을 막지 않고 덜어 낸다.
//   · 환불은 모든 섹션 본문이 비었을 때만이다.
// 되돌리기: HD_REPORT_DELIVERY_V2_ENABLED=false (새 문서만 1판으로 만든다).
const HD_DELIVERY_PLAN_VERSION = 2;
const HD_LENGTH_REPAIR_CAP = 4;
const HD_RESCUE_MAX_ATTEMPTS = HD_REPORT_MAX_SECTION_ATTEMPTS + 1;
function hdDeliveryV2Enabled(env) {
  return String(env?.HD_REPORT_DELIVERY_V2_ENABLED ?? "").trim().toLowerCase() !== "false";
}
function isHdPlan2(doc) {
  return Number(doc?.deliveryPlanVersion) === HD_DELIVERY_PLAN_VERSION;
}
function hdBodyChars(row) {
  return countPaidReportBodyChars(hdSectionBody(row));
}
/** 2판: 길이 말고 다른 이유로 아직 다시 부를 섹션(빈 섹션은 구제 1회 더). */
function hdPlan2Retryable(row) {
  if (row.status === "ok" || hdLengthOnly(row)) return false;
  const attempts = Number(row.attempts || 0);
  return attempts < HD_REPORT_MAX_SECTION_ATTEMPTS || (!hdBodyChars(row) && attempts < HD_RESCUE_MAX_ATTEMPTS);
}
/** 2판 웨이브 선택. 첫 초안·재시도가 끝난 뒤에만 분량 수리를 고른다. */
function hdPlan2Selection(doc) {
  const sections = doc.sections || [];
  const retry = sections.filter(hdPlan2Retryable)
    .sort((a, b) => Number(a.attempts || 0) - Number(b.attempts || 0) || a.order - b.order);
  if (retry.length) return { pending: retry.slice(0, HD_REPORT_SECTION_CONCURRENCY), lengthKeys: new Set(), settleLengthOnly: false };
  const left = Math.max(0, HD_LENGTH_REPAIR_CAP - Number(doc.lengthRepairsUsed || 0));
  const lengthRows = sections
    .filter(row => row.status !== "ok" && hdLengthOnly(row) && Number(row.attempts || 0) < HD_REPORT_MAX_SECTION_ATTEMPTS)
    .sort((a, b) => hdBodyChars(a) - hdBodyChars(b) || a.order - b.order)
    .slice(0, Math.min(left, HD_REPORT_SECTION_CONCURRENCY));
  return { pending: lengthRows, lengthKeys: new Set(lengthRows.map(row => row.key)), settleLengthOnly: lengthRows.length === 0 };
}
/** 2판 마지막 시도 구제: 확정값과 어긋나는 문장만 덜어 낸다. */
function scrubHdPlan2Section(section, snapshot, allowed) {
  if (!section?.body && !(section?.subsections || []).length) return section;
  const scrub = text => scrubHumanDesignFactualSentences(text, snapshot, allowed);
  const subsections = (section.subsections || []).map(row => ({ ...row, body: scrub(row.body) }));
  const body = scrub(section.body);
  return { ...section, body, subsections, chars: sectionCharCount({ body, subsections }) };
}
/** 2판 조립: 앞 섹션과 같은 문장을 뒤 섹션에서 덜어 낸다. 85% 아래로 줄면 원문을 둔다. */
function dedupeHdPlan2Sections(sections) {
  let prior = "";
  return sections.slice().sort((a, b) => a.order - b.order).map(row => {
    if (!hdBodyChars(row)) return row;
    const before = hdBodyChars(row);
    const body = dropRepeatedReportSentences(String(row.body || ""), prior);
    const subsections = [];
    let running = `${prior}\n${body}`;
    for (const sub of row.subsections || []) {
      const subBody = dropRepeatedReportSentences(String(sub.body || ""), running);
      subsections.push({ ...sub, body: subBody });
      running = `${running}\n${subBody}`;
    }
    const next = { ...row, body, subsections };
    const kept = hdBodyChars(next) >= before * 0.85 && countPaidReportBodyChars(body) > 0 ? next : row;
    prior = `${prior}\n${hdSectionBody(kept)}`;
    return kept === row ? row : { ...kept, chars: sectionCharCount(kept) };
  }).sort((a, b) => a.order - b.order);
}

/** 빠진 성향을 저장한 문장으로 채운다. 본문이 있는 장만, 검사가 모두 끝난 뒤에. 실패하면 본문을 그대로 둔다. */
function supplementHdTraits(sections, traitPack) {
  try {
    const extras = traitAdditions(traitPack, sections.filter(hdBodyChars).map(row => ({ id: row.key, text: hdSectionBody(row) })));
    return sections.map(row => {
      if (!extras[row.key]) return row;
      const next = { ...row, body: withOpeningTrait(row.body, extras[row.key]) };
      return { ...next, chars: sectionCharCount(next) };
    });
  } catch { return sections; }
}

function hdSectionBody(section) {
  return [section.body || "", ...(section.subsections || []).map(row => row.body || "")].join("\n");
}
function hdLengthOnly(section) {
  return (countPaidReportBodyChars(hdSectionBody(section)) >= 40 || completeNarrativeBody(hdSectionBody(section))) && section.issues?.length > 0
    && section.issues.every(issue => issue === "body_minimum_not_met" || issue.startsWith("too_short:"));
}
function hdValidDraft(section) {
  return (countPaidReportBodyChars(hdSectionBody(section)) >= 40 || completeNarrativeBody(hdSectionBody(section)))
    && (section.status === "ok" || hdLengthOnly(section) || section.issues?.every(issue => issue === "report_total_too_short"));
}
async function verifyStoredHdAccess(doc, env, native) {
  if (doc.accessSource === "toss") {
    if (native) await native.assertStored(doc);
    else return false;
    return true;
  }
  if (native) return false;
  if (await isPaidResultRevoked(doc.userId, FEATURE_KEY, [doc.idempotencyKey, doc.billingRequestId, doc.paymentId, executionKeyOf(doc.billingRequestId)])) return false;
  return true;
}
async function saveHdDelivery(env, filter, fields, reportId) {
  try {
    const write = await withMongoRetry(env, () => HumanDesignReport.updateOne(filter, { $set: fields }));
    if (!write?.matchedCount) throw resultStorageUnavailable(reportId);
    const confirmed = await findReport(env, filter.userId, { id: reportId });
    const matches = (expected, actual) => {
      if (expected instanceof Date) return expected.getTime() === new Date(actual).getTime();
      if (Array.isArray(expected)) return Array.isArray(actual) && expected.length === actual.length && expected.every((row, i) => matches(row, actual[i]));
      if (expected && typeof expected === "object") return Boolean(actual) && Object.keys(expected).every(key => matches(expected[key], actual[key]));
      return expected === actual;
    };
    if (!confirmed || Object.keys(fields).some(key => !matches(fields[key], confirmed[key]))) throw resultStorageUnavailable(reportId);
    return confirmed;
  } catch { throw resultStorageUnavailable(reportId); }
}
async function handleGenerate(request, env, recoveryAuth = null) {
  const native = nativeTossContext(request);
  const auth = native?.auth || recoveryAuth || await requireAuth(request, env);
  const body = await readJson(request);
  const reportId = clean(body?.reportId, 200);
  if (!reportId) return json({ ok: false, reason: "INVALID_INPUT" }, { status: 400 });
  let current = await findReport(env, auth.userId, { id: reportId });
  if (!current) return json({ ok: false, reason: "REPORT_NOT_FOUND", message: MESSAGES.notFound }, { status: 404 });
  if (native) await native.assertStored(current);
  else if (current.accessSource === "toss") return notFound();
  if (current.status === "completed") return json({ ok: true, ...publicReport(current) }, { headers: noStore });
  if (!await verifyStoredHdAccess(current, env, native)) return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED" }, { status: 402 });
  // 기존 명시적 '부족한 영역 보완'만 새 제한 실행을 연다. 자동으로 예산을 초기화하지 않는다.

  if (current.status === "partial") return json({ ok: true, ...publicReport(current), retryable: true }, { status: 202, headers: noStore });
  if (current.status === "generation_failed") return json({ ok: false, reason: "GENERATION_ALREADY_FAILED", refunded: current.generationError?.refunded === true, message: MESSAGES.failed }, { status: 409 });
  if (await deferStoredGgulDelivery(env, 'human-design-report', auth.userId, reportId, current.accessType)) return json({ ok: true, ...publicReport(current), retryable: true }, { status: 202, headers: noStore });
  const completeParts = current.sections.every(row => row.status === "ok");
  const waveBudgetExhausted = Number(current.waveCount || 0) >= HD_REPORT_MAX_WAVES;
  // 저장만 남은 회차는 생성 웨이브 예산을 소비하지 않고 같은 lease를 잡는다.
  const claimed = completeParts || waveBudgetExhausted
    ? await HumanDesignReport.findOneAndUpdate({ id: reportId, userId: auth.userId, status: { $in: ["generating", "delivery_pending"] },
      $or: [{ lock: null }, { "lock.at": { $lt: new Date(Date.now() - ggulNativeLeaseMs(env, HD_REPORT_LOCK_TTL_MS)) } }] },
      { $set: { lock: { token: crypto.randomUUID(), at: new Date() } } }, { new: true }).lean()
    : await claimWave(env, auth.userId, reportId);
  if (!claimed) return json({ ok: false, reason: "GENERATION_IN_PROGRESS", message: MESSAGES.busy }, { status: 409, headers: { ...noStore, "Retry-After": "4" } });
  current = claimed;
  const filter = { id: reportId, userId: auth.userId, "lock.token": claimed.lock.token, status: { $ne: "completed" } };
  try {
    const snapshot = current.basis?.snapshot, rawAllowed = current.basis?.allowed;
    if (!snapshot || !rawAllowed) return json({ ok: false, reason: "CALCULATION_INCOMPLETE" }, { status: 422 });
    const allowed = { ...rawAllowed, all: new Set(rawAllowed.all || []) };
    const plan2 = isHdPlan2(current);
    let plan2Selection = null;
    if (plan2) {
      plan2Selection = waveBudgetExhausted ? { pending: [], lengthKeys: new Set(), settleLengthOnly: true } : hdPlan2Selection(current);
      // 수리 차례가 끝난(예산 소진·시도 소진) 분량 미달 초안은 그대로 정상으로 둔다 — 분량은 치명이 아니다.
      const settle = row => row.status !== "ok" && hdLengthOnly(row) && !plan2Selection.lengthKeys.has(row.key)
        && (plan2Selection.settleLengthOnly || Number(row.attempts || 0) >= HD_REPORT_MAX_SECTION_ATTEMPTS);
      if (current.sections.some(settle)) {
        current = await saveHdDelivery(env, filter, { sections: current.sections.map(row => settle(row) ? { ...row, status: "ok", issues: [] } : row) }, reportId);
      }
    } else if (current.sections.some(row => hdLengthOnly(row))) {
      // Reservation survives a lost response: a saved valid draft needs no second length repair.
      current = await saveHdDelivery(env, filter, { sections: current.sections.map(row => hdLengthOnly(row) ? { ...row, status: "ok", issues: [] } : row) }, reportId);
    }
    const pending = waveBudgetExhausted ? [] : plan2 ? plan2Selection.pending
      : current.sections.filter(row => row.status !== "ok" && row.attempts < HD_REPORT_MAX_SECTION_ATTEMPTS).slice(0, HD_REPORT_SECTION_CONCURRENCY);
    if (pending.length) {
      const keys = new Set(pending.map(row => row.key));
      const lengthRepairs = plan2 ? plan2Selection.lengthKeys.size : 0;
      current = await saveHdDelivery(env, filter, { sections: current.sections.map(row => keys.has(row.key) ? { ...row, attempts: Number(row.attempts || 0) + 1, lengthRepair: row.lengthRepair || hdLengthOnly(row) } : row),
        ...(lengthRepairs ? { lengthRepairsUsed: Number(current.lengthRepairsUsed || 0) + lengthRepairs } : {}),
        llmMeta: { ...current.llmMeta, unknownAttempt: Boolean(current.llmMeta?.unknownAttempt || current.llmMeta?.waveInFlight), waveInFlight: true } }, reportId);
      const done = current.sections.filter(row => row.status === "ok"), seenSentences = new Set();
      done.forEach(row => rememberSentences(seenSentences, row));
      const context = { snapshot, allowed, locale: current.locale, inputHash: current.inputHash, seenSentences,
        priorDigests: done.slice(-6).map(row => sectionDigest(row, current.locale)), cacheStore: createLlmCacheStore(env),
        traitPack: current.llmMeta?.traitPack };
      let queue = Promise.resolve();
      const outcomes = await Promise.allSettled(pending.map(async prior => {
        const spec = HD_REPORT_SECTIONS.find(row => row.key === prior.key);
        let result;
        try { result = await generateSection(env, context, spec, { attempt: prior.attempts + 1, issues: prior.issues || [] }); }
        catch { result = { ok: false, issues: ["ai_unavailable"] }; }
        result.attempts = prior.attempts + 1;
        let section = result.payload ? toStoredSection(spec, current.locale, result)
          : { ...prior, attempts: result.attempts, status: prior.body ? "degraded" : "pending", issues: result.issues };
        // 2판: 통과하지 못한 초안도 버리지 않는다. 확정값과 어긋나는 문장만 덜어 낸다.
        if (plan2 && result.payload && !result.ok) section = scrubHdPlan2Section(section, snapshot, allowed);
        const write = queue.catch(() => {}).then(async () => {
          // Read back under the same lease before merging a sibling. A previous write
          // may have succeeded even when its confirmation was lost.
          const latest = await findReport(env, auth.userId, { id: reportId });
          if (!latest || latest.lock?.token !== claimed.lock.token) throw resultStorageUnavailable(reportId);
          current = latest;
          const stored = current.sections.find(row => row.key === section.key);
          const normalBodies = current.sections.filter(row => row.key !== section.key && hdValidDraft(row)).map(hdSectionBody);
          const valid = row => hdValidDraft(row) && !hasRepeatedReportPassage(normalBodies.concat(hdSectionBody(row)).join("\n"));
          if (valid(stored) && (!valid(section) || countPaidReportBodyChars(hdSectionBody(stored)) >= countPaidReportBodyChars(hdSectionBody(section)))) section = { ...stored };
          // 2판은 섹션 사이 반복을 조립할 때 덜어 낸다(여기서 반려하면 시도만 태운다).
          else if (!plan2 && hdValidDraft(section) && !valid(section)) section = { ...section, status: "degraded", issues: ["repeated_body"] };
          section = { ...section, attempts: result.attempts, lengthRepair: stored.lengthRepair };
          // 2판: 분량만 모자란 초안은 수리 차례를 기다린다(웨이브 선택이 정상으로 정리한다).
          if (hdLengthOnly(section) && (!plan2 || section.attempts >= HD_REPORT_MAX_SECTION_ATTEMPTS)) section = { ...section, status: "ok", issues: [] };
          if (valid(section) && section.issues?.includes("report_total_too_short")) section = { ...section, status: "ok", issues: [] };
          const sections = current.sections.map(row => row.key === section.key ? section : row);
          const totalChars = sections.filter(row => row.status === "ok" || row.status === "degraded").reduce((sum, row) => sum + countPaidReportBodyChars(hdSectionBody(row)), 0);
          current = await saveHdDelivery(env, filter, { sections, totalChars, degraded: sections.some(row => row.status === "degraded") }, reportId);
        }); queue = write; await write;
      }));
      const failure = outcomes.find(row => row.status === "rejected");
      if (failure) throw failure.reason;
      current = await saveHdDelivery(env, filter, { llmMeta: { ...current.llmMeta, waveInFlight: false } }, reportId);
    }
    if (plan2) return await finishHdPlan2({ env, auth, native, filter, reportId, current, waveBudgetExhausted });
    const normal = current.sections.filter(row => row.status === "ok");
    const reportBody = normal.map(hdSectionBody).join("\n");
    if (normal.length === HD_REPORT_SECTIONS.length && !hasRepeatedReportPassage(reportBody)) {
      current = await saveHdDelivery(env, filter, { status: "delivery_pending" }, reportId);
      if (!await verifyStoredHdAccess(current, env, native)) return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED" }, { status: 402 });
      current = await saveHdDelivery(env, filter, { status: "completed", completedAt: new Date(), lock: null }, reportId);
      if (!native) await closeExecution(env, auth.userId, current.billingRequestId, reportId).catch(error => console.warn("[human-design-report] completion record", clean(error?.message, 120)));
      return json({ ok: true, ...publicReport(current) }, { headers: noStore });
    }
    const exhausted = waveBudgetExhausted || current.sections.every(row => row.status === "ok" || row.attempts >= HD_REPORT_MAX_SECTION_ATTEMPTS);
    if (exhausted && !current.sections.some(row => countPaidReportBodyChars(hdSectionBody(row)) >= 400)) {
      if (current.llmMeta?.unknownAttempt || current.llmMeta?.waveInFlight) throw resultStorageUnavailable(reportId);
      current = await saveHdDelivery(env, filter, { status: "generation_failed", generationError: { reason: "BELOW_DELIVERY_FLOOR" } }, reportId);
      const refunded = native ? false : await refundExecution(env, auth.userId, current.billingRequestId, reportId, "delivery floor not met");
      if (refunded) current = await saveHdDelivery(env, filter, { generationError: { reason: "BELOW_DELIVERY_FLOOR", refunded: true } }, reportId);
      return json({ ok: false, reason: "REPORT_UNDELIVERABLE", refunded, message: MESSAGES.failed }, { status: 503 });
    }
    if (exhausted) current = await saveHdDelivery(env, filter, { status: "partial", generationError: { reason: "QUALITY_REPAIR_REQUIRED" } }, reportId);
    return json({ ok: true, ...publicReport(current), retryable: true }, { status: 202, headers: noStore });
  } finally { await releaseLock(env, auth.userId, reportId, claimed.lock.token); }
}

/** 2판 마무리: 더 부를 섹션이 없으면 본문이 있는 만큼 배달한다. 환불은 본문이 하나도 없을 때만. */
async function finishHdPlan2({ env, auth, native, filter, reportId, current, waveBudgetExhausted }) {
  const selection = waveBudgetExhausted ? { pending: [] } : hdPlan2Selection(current);
  const unsettled = current.sections.some(row => row.status !== "ok" && hdLengthOnly(row) && Number(row.attempts || 0) < HD_REPORT_MAX_SECTION_ATTEMPTS);
  if (selection.pending.length || (!waveBudgetExhausted && unsettled)) {
    return json({ ok: true, ...publicReport(current), retryable: true }, { status: 202, headers: noStore });
  }
  const totalBody = current.sections.reduce((sum, row) => sum + hdBodyChars(row), 0);
  if (!totalBody) {
    if (current.llmMeta?.unknownAttempt || current.llmMeta?.waveInFlight) throw resultStorageUnavailable(reportId);
    current = await saveHdDelivery(env, filter, { status: "generation_failed", generationError: { reason: "EMPTY_REPORT" } }, reportId);
    const refunded = native ? false : await refundExecution(env, auth.userId, current.billingRequestId, reportId, "report body empty");
    if (refunded) current = await saveHdDelivery(env, filter, { generationError: { reason: "EMPTY_REPORT", refunded: true } }, reportId);
    return json({ ok: false, reason: "REPORT_UNDELIVERABLE", refunded, message: MESSAGES.failed }, { status: 503 });
  }
  // 본문이 있는 섹션은 모두 보인다(빈 섹션만 pending 으로 남아 화면에서 빠진다).
  const sections = dedupeHdPlan2Sections(current.sections.map(row => (row.status !== "ok" && row.status !== "degraded" && hdBodyChars(row)) ? { ...row, status: "degraded" } : row));
  const missing = sections.filter(row => !hdBodyChars(row)).map(row => row.key);
  const qualityIssues = [
    ...missing.map(key => `section_missing:${key}`),
    ...sections.filter(row => row.status === "degraded").map(row => `section_degraded:${row.key}`),
    ...(hasRepeatedReportPassage(sections.map(hdSectionBody).join("\n")) ? ["repeated_passage"] : []),
  ].slice(0, 40);
  const delivered = supplementHdTraits(sections, current.llmMeta?.traitPack);
  const totalChars = delivered.reduce((sum, row) => sum + hdBodyChars(row), 0);
  current = await saveHdDelivery(env, filter, { sections: delivered, totalChars, qualityIssues, degraded: qualityIssues.length > 0, status: "delivery_pending" }, reportId);
  if (!await verifyStoredHdAccess(current, env, native)) return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED" }, { status: 402 });
  current = await saveHdDelivery(env, filter, { status: "completed", completedAt: new Date(), lock: null }, reportId);
  if (qualityIssues.length) console.warn("[human-design-report] plan2 degraded delivery", reportId, qualityIssues.slice(0, 8).join(","));
  if (!native) await closeExecution(env, auth.userId, current.billingRequestId, reportId).catch(error => console.warn("[human-design-report] completion record", clean(error?.message, 120)));
  return json({ ok: true, ...publicReport(current) }, { headers: noStore });
}

async function handleResult(request, env) {
  const native = nativeTossContext(request);
  const auth = native?.auth || await requireAuth(request, env);
  const url = new URL(request.url);
  const reportId = clean(url.searchParams.get("reportId"), 200);
  const inputHash = clean(url.searchParams.get("inputHash"), 80);
  const locale = HD_REPORT_LOCALES.includes(clean(url.searchParams.get("locale"), 10)) ? clean(url.searchParams.get("locale"), 10) : "";

  let doc = null;
  if (reportId) doc = await findReport(env, auth.userId, { id: reportId });
  else if (inputHash && locale) doc = await findReport(env, auth.userId, { reportKey: (native ? "toss:" : "") + reportKeyOf(inputHash, locale) });
  else {
    if (native) return notFound();
    await connectDb(env);
    const list = await withMongoRetry(env, () => HumanDesignReport
      .find({ userId: auth.userId, status: "completed", accessSource: {$ne:"toss"} })
      .sort({ createdAt: -1 })
      .limit(20)
      .select("id locale status totalChars createdAt")
      .lean());
    return json({ ok: true, reports: list || [] }, { headers: noStore });
  }

  if (!doc) return json({ ok: false, reason: "REPORT_NOT_FOUND", message: MESSAGES.notFound }, { status: 404, headers: noStore });

  if (native) await native.assertStored(doc);
  else if (doc.accessSource === "toss") return notFound();
  if (doc.status === "generation_failed") return json({ ok: false, reason: "GENERATION_ALREADY_FAILED", refunded: doc.generationError?.refunded === true, message: MESSAGES.failed }, { status: 409 });
  if (!native && doc.status === "completed" && await isStoredPaidResultRevoked(auth.userId, FEATURE_KEY, doc)) {
    return json({ ok: false, reason: "PAYMENT_REVOKED", retryable: false }, { status: 403, headers: noStore });
  }
  if (doc.status !== "completed" && !await verifyStoredHdAccess(doc, env, native)) return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED" }, { status: 402 });
  if (!doc.basis?.chart && doc.inputHash) {
    const archived = await findArchivedChart(env, auth.userId, doc.inputHash);
    if (archived?.calculation) doc = { ...doc, basis: { ...doc.basis, chart: archived.calculation } };
  }
  return json({ ok: true, ...publicReport(doc) }, { status: ["generating", "delivery_pending", "partial"].includes(doc.status) ? 202 : 200, headers: noStore });
}

export async function handleHumanDesignReportRoutes(request, env = {}) {
  const method = request.method.toUpperCase();
  const path = getRoutePath(request, "/api/human-design-report");
  try {
    if (method === "OPTIONS") return new Response(null, { status: 204 });
    if (method === "POST" && path === "/prepare") return await handlePreparedInput(request, env);
    if (method === "POST" && path === "/start") return await handleStart(request, env);
    if (method === "POST" && path === "/generate") return await handleGenerate(request, env);
    if (method === "GET" && path === "/result") return await handleResult(request, env);
    if (["GET", "POST"].includes(method)) return notFound();
    return methodNotAllowed();
  } catch (error) {
    if (error?.code === "RESULT_STORAGE_UNAVAILABLE") return json(resultStorageFailurePayload(error), { status: 503 });
    if (error instanceof HttpError) {
      const reason = error.payload?.error || (error.status === 401 ? "LOGIN_REQUIRED" : "BAD_REQUEST");
      return json(
        { ok: false, reason, message: error.status === 401 ? MESSAGES.login : error.message },
        { status: error.status },
      );
    }
    if (isTransientMongoError(error) || isAuthDbInfraError(error)) return degraded();
    console.error("[human-design-report]", clean(error?.message || error, 300));
    return json({ ok: false, reason: "SERVER_ERROR", message: MESSAGES.failed }, { status: 500 });
  }
}

export const __humanDesignReportTestUtils = {
  FEATURE_KEY,
  COIN_PRICE,
  AMOUNT_KRW,
  reportKeyOf,
  executionKeyOf,
  parseSectionPayload,
  publicReport,
};

// 복구 크론의 정체 자동 확정. 진전 없는 웹 결제 리포트를 생성 실패로 먼저 확정하고(체크포인트 가드가
// generation_failed 만 환불 대상으로 본다) 기존 즉시 환불 경로(refundExecution)를 한 번 부른다.
// 결제가 회수된 건은 상태와 무관하게 쓰지 않는다. delivery_pending 은 웹 결제가 회수되지 않았으면 경로와 같은 verifyStoredHdAccess 로 완료로 구제하고, 회수됐으면
// (이미 다른 경로로 돈이 돌아갔다) 쓰지 않고 경보만 남긴다 — 생성 실패로 바꾸면 타임아웃 스위프가 한 번 더 환불한다.
// partial 은 /generate 가 202 만 돌려주는 막다른 상태라 실패 확정 대상이다. 토스 네이티브는 경보만 남긴다.
export async function settleStuckDelivery(env, { doc, now = Date.now(), model } = {}) {
  if (!doc?.id || !doc?.userId) return { outcome: "unsupported" };
  await connectDb(env);
  const target = model || HumanDesignReport;
  const owner = { id: String(doc.id), userId: String(doc.userId) };
  const fresh = await target.findOne(owner).lean();
  if (!fresh || !["generating", "delivery_pending", "partial"].includes(fresh.status)) return { outcome: "progressed" };
  if (now - new Date(fresh.updatedAt || 0).getTime() < STUCK_LIVE_LEASE_MS
    || now - new Date(fresh.lock?.at || 0).getTime() < ggulNativeLeaseMs(env, HD_REPORT_LOCK_TTL_MS)) return { outcome: "leased" };
  if (fresh.accessSource === "toss") { logStuckUnsettled(FEATURE_KEY, fresh); return { outcome: "unsettled" }; }
  const requestId = clean(fresh.billingRequestId, 160);
  if (!requestId) return { outcome: "unsupported" };
  const stalls = Number(fresh.deliveryWatch?.stalls || 0);
  const cas = { ...owner, status: fresh.status, updatedAt: fresh.updatedAt };
  let allowed;
  try { allowed = await verifyStoredHdAccess(fresh, env, null); } catch { return { outcome: "pending" }; } // 판단 보류 — 이어쓰기로 둔다.
  if (!allowed) { logStuckUnsettled(FEATURE_KEY, fresh); return { outcome: "unsettled" }; }
  if (fresh.status === "delivery_pending") {
    const done = await target.updateOne(cas, { $set: { status: "completed", completedAt: new Date(now), lock: null } });
    if (!done?.modifiedCount) return { outcome: "progressed" };
    await closeExecution(env, owner.userId, requestId, owner.id).catch(error => console.warn("[human-design-report] completion record", clean(error?.message, 120)));
    logStuckSettled({ service: FEATURE_KEY, sessionId: owner.id, outcome: "rescued", stalls });
    return { outcome: "rescued" };
  }
  const generationError = { reason: "DELIVERY_STUCK", code: "DELIVERY_STUCK", message: "recovery made no progress", at: new Date(now).toISOString() };
  const result = await target.updateOne(cas, { $set: { status: "generation_failed", generationError, lock: null } });
  if (!result?.modifiedCount) return { outcome: "progressed" };
  let refundStatus = "pending";
  try {
    if (await refundExecution(env, owner.userId, requestId, owner.id, "delivery stuck")) {
      refundStatus = "refunded";
      await target.updateOne({ ...owner, status: "generation_failed" }, { $set: { generationError: { ...generationError, refunded: true } } })
        .catch(error => console.warn("[human-design-report] refund mark failed", clean(error?.message, 120)));
    }
  } catch { refundStatus = "pending"; }
  // 실행 기록이 pending 이면 타임아웃 스위프가 생성 실패 문서를 보고 환불한다. 실행 기록이 없는 건(월정석 장부·선차감 이용권)은
  // 재시도 경로가 없으므로 미환불 경보를 남긴다.
  if (refundStatus === "pending") logStuckUnsettled(FEATURE_KEY, fresh);
  logStuckSettled({ service: FEATURE_KEY, sessionId: owner.id, outcome: "generation_failed", refundStatus, stalls });
  return { outcome: "generation_failed", refundStatus };
}

// Internal cron continuation: only a stored owner/id is accepted, never client input.
// The normal handler rereads that owner's record and rechecks existing payment proof.
export async function resumeConsultationOnServer(env, doc) {
  if (!doc?.userId || !doc.id) throw new Error("RECOVERY_doc.id_REQUIRED");
  const request = new Request("https://internal.invalid/api/human-design-report/resume", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ reportId: String(doc.id) }) });
  if (doc.accessSource === "toss") {
    const {bindNativeHumanDesignRecovery}=await import("../toss/native-human-design.js");
    await bindNativeHumanDesignRecovery(request,env,doc);
  }
  return handleGenerate(request, env, { userId: String(doc.userId) });
}

export const nativeHumanDesignStoredState = (env,userId,requestId)=>findReport(env,userId,{billingRequestId:requestId,accessSource:"toss"});

async function handlePreparedInput(request, env) {
  const auth = await requireAuth(request, env), body = await readJson(request);
  const input = normalizeBirthBody(body);
  if (!isValidBirth(input)) return json({ ok: false, reason: 'INVALID_INPUT' }, { status: 400 });
  const requestId = clean(body.requestId || body.idempotencyKey, 180), inputHash = await computeInputHash(input);
  await registerPreparedGgulDelivery(env, { service: 'human-design-report', userId: auth.userId, featureKey: FEATURE_KEY, requestId, inputHash, body });
  return json({ ok: true, requestId });
}
export async function startPreparedConsultationOnServer(env, intent) {
  if (intent?.service !== 'human-design-report' || !intent.userId) throw new Error('PREPARED_DELIVERY_OWNER_REQUIRED');
  return handleStart(preparedGgulRequest(env, intent, '/api/human-design-report/start'), env, { userId: intent.userId, requireExisting: true });
}
