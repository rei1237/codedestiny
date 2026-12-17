import { registerPreparedGgulDelivery, assertPreparedGgulInput, preparedGgulRequest } from '../lib/ggul-prepared-delivery.js';
import { deferStoredGgulDelivery, ggulNativeLeaseMs } from '../lib/ggul-native-delivery.js';
import { PAID_LLM_PARTS_PER_REQUEST } from "../lib/sync-llm-timeout.js";
/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  심화 자미두수 심층 리포트  (ZIWEI_DEEP_PDF)  —  워커 라우트
 * ───────────────────────────────────────────────────────────────────────────
 *  회당 결제(per-use) LLM 15챕터 심층 리포트 생성 엔드포인트.
 *   - POST /api/ziwei-deep-report/prepare   결제 게이트(접근 확인 → 결제 필요 시 payload)
 *   - POST /api/ziwei-deep-report/generate  접근 검증 후 15챕터를 4개씩 배치 생성 → 누적 저장
 *   - GET  /api/ziwei-deep-report/result    재열람(id 지정) / 내 리포트 목록(id 없음)
 *   - GET  /api/ziwei-deep-report/plan      챕터 목차/목표 분량(정적)
 *
 *  결제: featureKey `ziwei-deep-pdf`(300코인=30,000원). 명반은 로컬 결정론 계산,
 *        해석 텍스트만 LLM(Gemini→Workers AI 폴백은 callGeminiText 내부 처리).
 *  프롬프트/챕터 정의: worker/lib/ziwei-deep-report-prompt.mjs
 *
 *  🔮 통합(2026-08-13): 같은 화면에 나란히 있던 "별궁 전문가 상담"(ziwei-ai-consultation,
 *     30,000원)을 이 상품으로 흡수했다. 관심분야·자유질문을 받아 15챕터 전체 프롬프트에
 *     주입하므로, 사용자는 30,000원 한 번으로 질문 맞춤 심층 리포트를 받는다.
 *     독립 페이지 /ziwei-ai 와 worker/routes/ziwei-ai.js 는 그대로 살아 있다.
 *
 *  ▶ 접근 키워드: `ZIWEI_DEEP_PDF`, `ziwei-deep-pdf`, `handleZiweiDeepReportRoutes`
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { createHash } from "node:crypto";
import { getRoutePath, json, methodNotAllowed, notFound, readJson } from "../lib/http.js";
import { getAccessTokenSecret, getJwtAudience, getJwtIssuer, getOptionalUserFromRequest } from "../lib/auth.js";
import { signJwt, verifyJwt } from "../lib/jwt.js";
import { connectDb, withMongoRetry } from "../lib/db.js";
import { resultStorageUnavailable, resultStorageFailurePayload } from "../lib/result-storage.js";
import { isStoredPaidResultRevoked } from "../lib/paid-result-revocation.js";
import { countPaidReportBodyChars, hasRepeatedReportPassage } from "../lib/paid-report-quality.js";
import { ZiweiDeepReport, PaidExecutionRecord, Payment, PointHistory, MonthlyCreditLedger } from "../lib/models.js";
import { findMoonstoneSpendEvidence } from "../lib/moonstone-spend-proof.js";
import { settlePerUseAccessDecision, verifyPerUsePayment } from "../lib/nakshatra-paid-access.js";
import { getBillingFeaturePricing } from "../lib/billing-feature-registry.js";
import { calculateMembershipCreditCost } from "../lib/billing-policy.js";
import { canAccessPaidFeature, PAID_FEATURE_ACCESS_USER_PROJECTION } from "../lib/paid-feature-access.js";
import { ZIWEI_BIRTH_TIME_NOTICE, ZIWEI_BIRTH_TIME_REQUIRED_MESSAGE, ZIWEI_BIRTH_TIME_REQUIRED_REASON, hasZiweiBirthTimeNotice } from "../../lib/ziwei/birth-time-requirement.mjs";
import { callGeminiText } from "../lib/gemini.js";
import { createLlmCacheStore } from "../lib/llm-cache-store.js";
import { resolveAiLocaleFromRequest } from "../lib/ai-locale-context.js";
import { calculateZiweiConsumerChart } from "../lib/ziwei-consumer-chart.js";
import { ziweiBirthPlace } from "../../lib/ziwei-birth-place.js";
import { startServiceExecution, completeServiceExecution, failServiceExecution } from "../lib/service-execution-task.js";
import {
  ZIWEI_DEEP_PDF_META,
  ZIWEI_DEEP_CHAPTERS,
  ZIWEI_DEEP_TRAIT_CHAPTERS,
  buildZiweiDeepChapterPrompt,
  getZiweiDeepReportPlan,
} from "../lib/ziwei-deep-report-prompt.mjs";
import {
  ZIWEI_DEEP_DELIVERY_PLAN_VERSION,
  ziweiDeepDeliveryV2Enabled,
  isZiweiDeepPlanV2,
  isZiweiDeepChapterSettled,
  ziweiDeepSoftIssues,
  ziweiDeepRepairHint,
  scrubZiweiDeepBody,
  salvageZiweiDeepChapter,
  tidyZiweiDeepBody,
} from "../lib/ziwei-deep-delivery-v2.js";
import { traitPackOf } from "../lib/consultation-trait-lines.js";
import { traitAdditions, traitPromptWithinBudget, traitStartMeta, withOpeningTrait } from "../lib/consultation-trait-start.js";
import { ziweiTraitProfileV2 } from "../lib/trait-profile/index.js";

const SERVICE_KEY = "ziwei-deep-report";
const FEATURE_KEY = ZIWEI_DEEP_PDF_META.featureKey; // "ziwei-deep-pdf"
const REPORT_TYPE = "ziwei-deep-report";
const ACCESS_TOKEN_TYPE = "ziwei-deep-pdf-access";
const ACCESS_TOKEN_TTL = "45m";
const TITLE = ZIWEI_DEEP_PDF_META.label; // "심화 자미두수 PDF"
const CHAPTER_CONCURRENCY = 4; // Gemini 병렬 호출 상한(레이트리밋·subrequest 안전)
const CHAPTER_BATCH_SIZE = PAID_LLM_PARTS_PER_REQUEST; // 한 요청에서 생성할 챕터 수(=1 동시성 웨이브)

// 전달 하한 — 폴백 문단이 다수 섞인 리포트를 "완성"으로 배달하지 않기 위한 게이트.
// 🔴 이 게이트 없이는 15장 중 열 장이 2줄짜리 안내문이어도 30,000원이 정상 결제됐다.
// 비율 0.55 는 자매 라우트(worker/routes/ziwei-ai.js 의 minDeliverableChars)와 같은 값이다.
const MIN_DELIVERABLE_CHARS = 20000;
// 글자수만 보면 한 장이 길게 나와 나머지 실패를 가릴 수 있다. 살아남은 장 수도 함께 본다.
const MIN_DELIVERABLE_CHAPTERS = ZIWEI_DEEP_CHAPTERS.length;

// `generating` 문서를 "아직 누가 만들고 있다"고 믿어 줄 창(자매 라우트와 동일한 완충).
const GENERATING_FRESHNESS_MS = 150000;
const CHAPTER_MAX_ATTEMPTS = 2;

const MESSAGES = {
  loginRequired: "심화 자미두수 리포트를 생성하려면 로그인이 필요합니다.",
  invalidInput: "생년월일과 출생시간(또는 '출생시간 모름')을 확인해 주세요.",
  paymentRequired: "심화 자미두수 심층 리포트는 회당 결제가 필요합니다.",
  paymentVerifyFailed: "결제 확인이 완료되지 않았습니다. 결제가 끝났다면 잠시 후 다시 시도해 주세요.",
  calculationFailed: "명반 계산 중 문제가 발생했습니다. 입력값을 확인한 뒤 다시 시도해 주세요.",
  serverError: "리포트를 준비하는 중 문제가 발생했습니다. 결제나 이용권은 차감되지 않았습니다.",
  generationFailed: "리포트를 완성하지 못했습니다. 결제는 되돌렸으니 잠시 후 다시 시도해 주세요.",
  dbDegraded: "일시적인 연결 문제가 있어요. 잠시 후 다시 시도해 주세요.",
};

function clean(value, maxLength = 0) {
  const text = String(value ?? "").trim();
  return maxLength > 0 ? text.slice(0, maxLength) : text;
}
function asObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}
function sha256(value) {
  return createHash("sha256").update(String(value ?? "")).digest("hex");
}

function invalidInput(message = MESSAGES.invalidInput, status = 422) {
  return json({ ok: false, reason: "INVALID_INPUT", message }, { status });
}
function loginRequired() {
  return json({ ok: false, reason: "LOGIN_REQUIRED", message: MESSAGES.loginRequired }, { status: 401 });
}
function serverError(message = MESSAGES.serverError, status = 500) {
  return json({ ok: false, reason: "SERVER_ERROR", message }, { status });
}
function paymentVerifyFailed() {
  return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED", message: MESSAGES.paymentVerifyFailed }, { status: 402 });
}

/**
 * 입력 정규화: 출생 정보(명반 계산용) + 통합된 상담 입력(관심분야·자유질문).
 * 🔴 상담 입력은 inputHash 에 들어간다 — 배치 도중 질문이 바뀌면 앞뒤 장의 맥락이
 *    어긋나므로, 액세스 토큰 검증에서 그런 요청을 걸러 새 생성으로 돌린다.
 */
function normalizeInput(body = {}) {
  const src = asObject(body.birthInfo || body);
  const birthInfo = {
    name: clean(src.name, 40),
    gender: clean(src.gender, 20),
    birthDate: clean(src.birthDate, 20),
    birthTime: clean(src.birthTime, 20),
    birthTimeUnknown: src.birthTimeUnknown === true || src.birthTimeUnknown === "true",
    calendarType: clean(src.calendarType).toLowerCase() === "lunar" ? "lunar" : "solar",
    isLeapMonth: src.isLeapMonth === true || src.isLeapMonth === "true",
  };
  // 명반 시각은 출생지로 보정한다. 🔴 출생지가 있을 때만 싣는다 — 늘 실으면 해시가 바뀌어 지난 결제와 진행 중인 리포트를 못 찾는다.
  const birthPlace = birthInfo.birthTimeUnknown ? null : ziweiBirthPlace(src.birthPlace);
  if (birthPlace) birthInfo.birthPlace = birthPlace;
  if (!birthInfo.birthDate) return { ok: false, message: MESSAGES.invalidInput };
  if (!birthInfo.birthTime && !birthInfo.birthTimeUnknown) {
    return { ok: false, message: "출생시간을 입력하거나 '출생시간 모름'을 선택해 주세요." };
  }
  const consultation = {
    focusArea: clean(body.focusArea, 40),
    topic: clean(body.topic, 80),
    question: clean(body.question || body.userQuestion, 1200),
  };
  const inputHash = sha256([
    birthInfo.birthDate,
    birthInfo.birthTime,
    birthInfo.birthTimeUnknown,
    birthInfo.calendarType,
    birthInfo.isLeapMonth,
    birthInfo.gender,
    consultation.focusArea,
    consultation.topic,
    consultation.question,
    ...(birthPlace ? [birthPlace.timezone, birthPlace.longitude ?? ""] : []),
  ].join("|"));
  return { ok: true, input: { birthInfo }, birthInfo, consultation, inputHash };
}

function getPricing() {
  const result = getBillingFeaturePricing({ featureKey: FEATURE_KEY, reason: TITLE });
  const pricing = result?.ok ? result.pricing : null;
  const coinPrice = Number(pricing?.cost || pricing?.coinPrice || ZIWEI_DEEP_PDF_META.costCoins);
  const amountKRW = Number(pricing?.amountKRW || pricing?.paymentAmount || coinPrice * 100);
  return { pricing, coinPrice, amountKRW, membershipCreditCost: calculateMembershipCreditCost(coinPrice) };
}

function paymentRequired(pricing, idempotencyKey) {
  return json({
    ok: false,
    reason: "PAYMENT_REQUIRED",
    message: MESSAGES.paymentRequired,
    paymentPayload: {
      billingMode: "coin-gate",
      featureKey: FEATURE_KEY,
      serviceKey: SERVICE_KEY,
      serviceId: SERVICE_KEY,
      serviceType: FEATURE_KEY,
      categoryKey: "premium-report",
      subFeatureKey: FEATURE_KEY,
      contentId: FEATURE_KEY,
      contentType: SERVICE_KEY,
      title: TITLE,
      reason: TITLE,
      orderName: TITLE,
      cost: pricing.coinPrice,
      coinPrice: pricing.coinPrice,
      totalAmount: pricing.amountKRW,
      paymentAmount: pricing.amountKRW,
      amountKRW: pricing.amountKRW,
      amountKrw: pricing.amountKRW,
      currency: "KRW",
      membershipCreditCost: pricing.membershipCreditCost,
      requestId: idempotencyKey,
      idempotencyKey,
      checkoutEndpoint: "/api/billing/checkout",
      confirmEndpoint: "/api/billing/confirm",
      runtimeGate: {
        title: TITLE,
        reason: TITLE,
        featureKey: FEATURE_KEY,
        categoryKey: "premium-report",
        subFeatureKey: FEATURE_KEY,
        serviceKey: SERVICE_KEY,
        cost: pricing.coinPrice,
        coinPrice: pricing.coinPrice,
        totalAmount: pricing.amountKRW,
        paymentAmount: pricing.amountKRW,
        amountKRW: pricing.amountKRW,
        amountKrw: pricing.amountKRW,
        membershipCreditCost: pricing.membershipCreditCost,
        productId: SERVICE_KEY,
        productType: SERVICE_KEY,
        serviceType: FEATURE_KEY,
        allowedPaymentModes: ["direct", "monthly", "pass"],
        requestId: idempotencyKey,
        idempotencyKey,
      },
    },
  }, { status: 402 });
}

async function createAccessToken(env, payload) {
  return signJwt(
    { typ: ACCESS_TOKEN_TYPE, serviceKey: SERVICE_KEY, featureKey: FEATURE_KEY, ...payload },
    getAccessTokenSecret(env),
    { expiresIn: ACCESS_TOKEN_TTL, issuer: getJwtIssuer(env), audience: getJwtAudience(env) },
  );
}
async function verifyAccessToken(env, token) {
  const payload = await verifyJwt(token, getAccessTokenSecret(env), { issuer: getJwtIssuer(env), audience: getJwtAudience(env) });
  if (payload?.typ !== ACCESS_TOKEN_TYPE || payload?.serviceKey !== SERVICE_KEY || payload?.featureKey !== FEATURE_KEY) {
    const error = new Error("invalid access token");
    error.code = "INVALID_ACCESS_TOKEN";
    throw error;
  }
  return payload;
}

function isAdmin(auth = {}) {
  return clean(auth.role).toLowerCase() === "admin";
}

/** 병렬 실행(동시성 제한) */
async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function runner() {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await worker(items[index], index);
    }
  }
  const runners = Array.from({ length: Math.min(limit, items.length) }, () => runner());
  const settled = await Promise.allSettled(runners);
  const rejected = settled.find(row => row.status === "rejected");
  if (rejected) throw rejected.reason;
  return results;
}

async function generateChapter(env, chart, birthInfo, chapter, consultation, locale, attempt = 1, truncationRetry = false, options = {}) {
  const v2 = Number(options?.planVersion) === ZIWEI_DEEP_DELIVERY_PLAN_VERSION;
  const traitPack = v2 ? traitPackOf(options.traitPack) : null;
  const prompt = (v2 ? traitPromptWithinBudget('', (traitLevel) => buildZiweiDeepChapterPrompt(chart, birthInfo, chapter, consultation, locale, { planVersion: options.planVersion, ...(traitPack ? { traitPack, traitLevel } : {}) }))
    : buildZiweiDeepChapterPrompt(chart, birthInfo, chapter, consultation, locale)) + (attempt > 1
    ? `\n[보강] 계산 근거를 유지하고 새로운 생활 장면과 행동 조언으로 공백 제외 본문 ${Math.ceil(chapter.minChars / 0.8)}자 이상을 목표로 완결된 장을 작성하세요. 같은 문장을 반복하지 마세요.` : "")
    + (v2 ? String(options?.hint || "") : "");
  // 결정적(명반+생년월일 기반, 자유질문 없음) 챕터 해석 → LLM 응답 캐시 + in-flight dedup.
  const chapterLlmCache = {
    store: createLlmCacheStore(env),
    deterministic: true,
    ttlSeconds: 30 * 24 * 60 * 60,
    keyExtra: v2 ? "ziwei-deep-report-v2" : "ziwei-deep-report-v1",
  };
  let truncated = false;
  // 판 2: 반복·잘림으로 거절된 실제 응답도 초안으로 돌려줘, 시도를 다 쓴 장의 구제 재료로 쓴다.
  let draft = "";
  try {
    const ai = await callGeminiText(env, prompt, {
      // 이어쓰기에서는 최초 생성 언어를 명시한다. 현재 탭의 언어가 바뀌어도 한 리포트의 장이 섞이면 안 된다.
      locale,
      // 직전 시도가 MAX_TOKENS 로 잘렸으면 같은 예산 재시도는 또 잘려 환불된다 — 재시도만 2배(≤32768). 기본 예산은 그대로.
      maxOutputTokens: truncationRetry ? Math.min(32768, 9000 * 2) : 9000,
      thinkingBudget: 0,
      temperature: 0.72,
      timeoutMs: 60000,
      cache: attempt === 1 ? chapterLlmCache : undefined,
      // 제공자 폴백 이후에도 아래에서 챕터 전체 분량과 반복 여부를 검증한다.
      fallbackMinChars: Math.round((chapter.minChars || 2200) * 0.3),
    });
    const raw = typeof ai?.text === "string" ? clean(ai.text) : "";
    // 판 2만: **굵게** 별표와 맨 앞 장 제목 되풀이 줄을 걷어 낸다(판 1 저장본·출력은 그대로).
    const body = v2 ? tidyZiweiDeepBody(raw, chapter) : raw;
    truncated = Boolean(ai?.ok) && (ai.truncated === true || /^(MAX_TOKENS|length)$/i.test(clean(ai.finishReason)));
    if (v2 && ai?.ok && ai.isMock !== true && !['staging-mock', 'mock', 'fallback'].includes(clean(ai.provider).toLowerCase())
      && countPaidReportBodyChars(body) > 0) draft = body;
    if (ai?.ok && ai.isMock !== true && !['staging-mock', 'mock', 'fallback'].includes(clean(ai.provider).toLowerCase())
      && ai.truncated !== true && !/^(MAX_TOKENS|length)$/i.test(clean(ai.finishReason))
      && countPaidReportBodyChars(body) > 0 && !hasRepeatedReportPassage(body)) {
      return { id: chapter.id, title: chapter.title, body, chars: countPaidReportBodyChars(body), provider: clean(ai?.provider || "gemini"), ok: true };
    }
    throw new Error("LLM_OUTPUT_TOO_SHORT");
  } catch (error) {
    // 폴백: 짧은 안내 문단(리포트 전체 실패를 막고 재생성 유도)
    const fallback = `● ${chapter.title.replace(/^제\d+장 · /, "")}\n이 장의 상세 해석을 생성하는 중 일시적인 문제가 발생했습니다. 잠시 후 다시 시도하면 명반(${birthInfo.name || "내담자"} · 명궁 ${chart?.lifePalace || "-"}) 기준으로 이 궁의 상세 해석이 채워집니다.`;
    return { id: chapter.id, title: chapter.title, body: fallback, chars: fallback.length, provider: "fallback", ok: false, error: clean(error?.message, 120), truncated, ...(draft ? { draft } : {}) };
  }
}

/**
 * 배치 생성: startIndex부터 CHAPTER_BATCH_SIZE개 챕터만 생성한다.
 * 챕터는 명반+상담 입력 기반 결정론이라 각 배치는 서로 독립·멱등하며, 챕터 단위 LLM
 * 캐시로 재요청 시 재사용된다. 한 요청의 wall-clock을 1 웨이브로 묶어 Cloudflare/브라우저
 * 타임아웃 위험을 제거한다.
 *
 * 예전에 있던 "전체를 한 번에 만드는" 비배치 경로는 제거했다. 호출자가 없었고(패널은 항상
 * startIndex 를 보낸다), 두 경로를 남기면 아래 전달 게이트와 누적 저장을 이중으로 구현해야
 * 해서 한쪽에만 게이트가 걸리는 구멍이 생긴다.
 */
async function generateReportBatch(env, chart, birthInfo, consultation, startIndex, locale) {
  const totalChapters = ZIWEI_DEEP_CHAPTERS.length;
  const start = Math.max(0, Math.min(Math.trunc(startIndex) || 0, totalChapters));
  const slice = ZIWEI_DEEP_CHAPTERS.slice(start, start + CHAPTER_BATCH_SIZE);
  const chapters = await runWithConcurrency(
    slice,
    CHAPTER_CONCURRENCY,
    (chapter) => generateChapter(env, chart, birthInfo, chapter, consultation, locale),
  );
  const nextIndex = start + slice.length;
  return {
    startIndex: start,
    nextIndex,
    totalChapters,
    done: nextIndex >= totalChapters,
    chapters: chapters.map(({ id, title, body, chars, provider, ok }, index) => ({
      id, title, body, chars, provider, ok, order: start + index,
    })),
  };
}

// ─── 선차감 복원(환불) ───────────────────────────────────────────
// 결제는 프론트의 공용 게이트가 이미 끝냈다. 전달 게이트에 걸리면 여기서 되돌린다.
// 🔴 세 호출 모두 실패해도 리포트 전달을 막지 않는다(로그만) — 환불 실패가 결과 유실이 되면 안 된다.

function executionKeyOf(idempotencyKey) {
  return `${FEATURE_KEY}:${idempotencyKey}`;
}

/**
 * 차감 증거는 클라이언트가 결제 게이트 응답에서 실어 보낸다(ZiweiDeepPdfPanel 의 extractPayment).
 * canAccessPaidFeature 는 matchedTransactionId 를 주지 않으므로 body 에서 찾는다 —
 * worker/routes/sukuyo.js 가 쓰는 것과 같은 폴백 순서다.
 */
function resolveSourceTransactionId(body = {}) {
  const record = asObject(body);
  return clean(
    record.transactionId
    || asObject(record.consume).transactionId
    || asObject(record.accessGrant).transactionId
    || record.ledgerId
    || record.purchaseId
    || record.paymentId,
    120,
  );
}

// paymentRef: 카드·간편결제 증빙의 PG 결제 참조(verifyPerUsePayment 가 Payment 문서에서 읽은 값). 원장에 이 값이 있어야 생성 실패 확정 때
// 공용 환불(runPaymentCancel)이 카드 결제를 찾는다. 없으면 refund_failed 로 굳고 결제는 paid 로 남는다. 새 원장에만 기록된다($setOnInsert).
async function startRefundableExecution(env, userId, sourceTransactionId, idempotencyKey, reportId, pricing, passRefund, paymentRef) {
  // 관리자·월정석 장부만 있는 통과는 되돌릴 실행 근거가 없다. 이용권 통과는 접근 판정이 찾은 사용 기록(sourceTransactionId)이나
  // passRefund(monthlySpendCoin 실제 차감)가 있으면 되돌릴 것이 있다(2026-11-24 승인 수선, human-design-report 와 같은 규칙).
  const hasPassRefund = Number(passRefund?.cost) > 0 && Boolean(passRefund?.cycleKey);
  if (!sourceTransactionId && !hasPassRefund) return false;
  const result = await startServiceExecution(env, userId, {
    executionKey: executionKeyOf(idempotencyKey),
    requestId: executionKeyOf(idempotencyKey),
    featureKey: FEATURE_KEY,
    cost: sourceTransactionId ? pricing.coinPrice : 0,
    amountKRW: pricing.amountKRW,
    sourceTransactionId: sourceTransactionId || "",
    ...(paymentRef ? { payment: paymentRef } : {}),
    reportId,
    reportType: REPORT_TYPE,
    idempotencyKey,
    metadata: { serviceKey: SERVICE_KEY, featureKey: FEATURE_KEY, reportId, ...(hasPassRefund ? { passRefund } : {}) },
  }).catch((error) => {
    console.warn("[ziwei-deep-report] execution guard start failed", clean(error?.message || error, 300));
    return null;
  });
  return Boolean(result?.execution);
}

async function completeRefundableExecution(env, userId, idempotencyKey, reportId, report) {
  const result = await completeServiceExecution(env, userId, {
    executionKey: executionKeyOf(idempotencyKey),
    requestId: executionKeyOf(idempotencyKey),
    reportId,
    result: {
      userId: clean(userId), reportId, status: 'completed',
      chapters: reusableDeepChapters(report).map(chapter => ({ id: chapter.id, title: chapter.title, content: chapter.body })),
    },
    metadata: { serviceKey: SERVICE_KEY, featureKey: FEATURE_KEY, reportId },
  }).catch((error) => {
    console.warn("[ziwei-deep-report] execution guard complete failed", clean(error?.message || error, 300));
    return null;
  });
  // Some entitlement paths never opened a refundable execution. Preserve that contract.
  return result?.ok === true || result?.status === 404;
}

async function refundExecution(env, userId, idempotencyKey, reportId, reasonMessage) {
  const result = await failServiceExecution(env, userId, {
    executionKey: executionKeyOf(idempotencyKey),
    requestId: executionKeyOf(idempotencyKey),
    reportId,
    reasonCode: "ziwei_deep_report_generation_failed",
    reasonMessage: clean(reasonMessage || MESSAGES.generationFailed, 300),
    failureStage: "generation",
    // 이 플래그가 없으면 soft-abandon 유예(202)로 빠져 즉시 환불되지 않는다.
    forceRefundOnClose: true,
  }).catch((error) => {
    console.error("[ziwei-deep-report] execution guard refund failed", clean(error?.message || error, 300));
    return null;
  });
  // ok 는 "닫기 요청을 받았다"일 뿐이다 — 정산 실패·유예(pending)도 ok 다. 실제로 되돌렸을 때만 환불됐다고 말한다
  // (이번 정산 settlement, 또는 이미 닫힌 실행을 다시 닫은 멱등 응답의 execution).
  return result?.execution?.status === "refunded" || result?.settlement?.status === "refunded";
}

// ─── 영속화 ──────────────────────────────────────────────────────
// 저장과 재조회가 확인된 배치만 전달한다. 저장 장애는 생성 실패 환불과 분리한다.

function chaptersForDb(chapters) {
  return chapters.map((ch) => ({
    id: ch.id, order: ch.order, title: ch.title,
    body: ch.body, chars: ch.chars, provider: ch.provider, ok: ch.ok !== false,
  }));
}

function buildReportId(userId, inputHash, idempotencyKey) {
  return `zwdr_${sha256(`${userId}|${inputHash}|${idempotencyKey}`).slice(0, 32)}`;
}

async function loadStoredReport(env, userId, { idempotencyKey, reportId }) {
  try {
    await connectDb(env);
    const query = reportId
      ? { id: reportId, userId: clean(userId) }
      : { userId: clean(userId), idempotencyKey };
    return await withMongoRetry(env, () => ZiweiDeepReport.findOne(query).lean());
  } catch (error) {
    console.warn("[ziwei-deep-report] report load failed", clean(error?.message || error, 200));
    throw resultStorageUnavailable(reportId || idempotencyKey);
  }
}

/** 첫 배치: 문서를 통째로 세운다(멱등 upsert). */
async function persistFirstBatch(env, userId, normalized, reportId, chart, chapters, accessType) {
  try {
    await connectDb(env);
    const saved = await ZiweiDeepReport.findOneAndUpdate(
      { userId: clean(userId), idempotencyKey: normalized.idempotencyKey, status: { $ne: "completed" } },
      {
        $set: {
          id: reportId,
          userId: clean(userId),
          idempotencyKey: normalized.idempotencyKey,
          inputHash: normalized.inputHash,
          locale: normalized.locale,
          birthInfo: normalized.birthInfo,
          focusArea: normalized.consultation.focusArea,
          topic: normalized.consultation.topic,
          userQuestion: normalized.consultation.question,
          ziweiChart: chart,
          chapters: chaptersForDb(chapters),
          status: "partial",
          accessType: clean(accessType, 40),
          generationError: null,
        },
      },
      { upsert: true, new: true },
    );
    if (!saved) throw resultStorageUnavailable(reportId);
    const confirmed = await loadStoredReport(env, userId, { reportId });
    if (!confirmed || JSON.stringify(chaptersForDb(confirmed.chapters)) !== JSON.stringify(chaptersForDb(chapters))) throw resultStorageUnavailable(reportId);
    return confirmed;
  } catch (error) {
    console.warn("[ziwei-deep-report] first batch persist failed", clean(error?.message || error, 200));
    throw resultStorageUnavailable(reportId);
  }
}

/**
 * 챕터 머지 — 같은 id 면 새 것으로 덮어쓰고 order 로 정렬한다.
 * 🔴 `$push` 를 쓰지 않는 이유 — 배치가 재시도되면 같은 챕터가 중복 적재된다.
 */
function mergeChapters(existing, incoming) {
  const byId = new Map((existing || []).map((ch) => [ch.id, ch]));
  for (const ch of chaptersForDb(incoming || [])) byId.set(ch.id, ch);
  return [...byId.values()].sort((a, b) => (a.order || 0) - (b.order || 0));
}

/** 이후 배치: 읽어서 머지한 뒤 저장한다. */
async function persistNextBatch(env, userId, reportId, chapters, complete) {
  try {
    await connectDb(env);
    const doc = await ZiweiDeepReport.findOne({ id: reportId, userId: clean(userId) }).lean();
    if (!doc) throw resultStorageUnavailable(reportId);
    if (doc.status === "completed") return doc;
    const merged = mergeChapters(doc.chapters, chapters);
    const status = complete ? "completed" : "partial";
    const saved = await ZiweiDeepReport.findOneAndUpdate(
      { id: reportId, userId: clean(userId), status: { $ne: "completed" }, updatedAt: doc.updatedAt },
      { $set: { chapters: merged, status, ...(complete && !doc.usageAppliedAt ? { usageAppliedAt: new Date() } : {}) } },
      { new: true },
    ).lean();
    const confirmed = saved && await loadStoredReport(env, userId, { reportId });
    if (!confirmed || confirmed.status !== status || JSON.stringify(chaptersForDb(confirmed.chapters)) !== JSON.stringify(chaptersForDb(merged))) throw resultStorageUnavailable(reportId);
    return confirmed;
  } catch (error) {
    console.warn("[ziwei-deep-report] next batch persist failed", clean(error?.message || error, 200));
    throw resultStorageUnavailable(reportId);
  }
}

async function markReportFailed(env, userId, normalized, reportId, reason) {
  try {
    await connectDb(env);
    await ZiweiDeepReport.findOneAndUpdate(
      { userId: clean(userId), idempotencyKey: normalized.idempotencyKey, status: { $ne: "completed" } },
      {
        $set: {
          id: reportId,
          userId: clean(userId),
          idempotencyKey: normalized.idempotencyKey,
          inputHash: normalized.inputHash,
          locale: normalized.locale,
          status: "generation_failed",
          generationError: { reason: clean(reason, 200), at: new Date().toISOString() },
        },
      },
      { upsert: true },
    );
  } catch (error) {
    console.warn("[ziwei-deep-report] fail-mark failed", clean(error?.message || error, 200));
  }
}

/** 저장본 → 응답 봉투. 재열람과 멱등 재요청이 같은 모양을 받는다. */
function publicStoredReport(doc) {
  const chapters = reusableDeepChapters(doc).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
  const v2 = isZiweiDeepPlanV2(doc);
  const attempts = doc.llmMeta?.attempts || {};
  const nextIndex = ZIWEI_DEEP_CHAPTERS.findIndex(def => !(v2 && isZiweiDeepChapterSettled(def.id, attempts))
    && !isDeepChapterComplete(chapters.find(ch => ch.id === def.id), def, attempts));
  return {
    ok: true,
    restored: true,
    reportId: doc.id,
    // locale 필드가 없던 과거 저장본은 기존 실제 출력 언어인 한국어로 명시한다.
    locale: clean(doc.locale, 10) || "ko",
    accessType: clean(doc.accessType, 40),
    status: doc.status,
    done: doc.status === "completed",
    saved: doc.status === "completed",
    resumeReportId: doc.id,
    idempotencyKey: doc.idempotencyKey,
    birthInfo: doc.birthInfo || null,
    // 결과 첫머리 생시 안내는 2026-12-17 뒤에 시작한 리포트만 단다.
    ...(hasZiweiBirthTimeNotice(doc.llmMeta?.birthTimeNotice) ? { birthTimeNotice: doc.llmMeta.birthTimeNotice } : {}),
    consultation: {
      focusArea: clean(doc.focusArea, 40),
      topic: clean(doc.topic, 80),
      question: clean(doc.userQuestion, 1200),
    },
    ziweiChart: doc.ziweiChart || null,
    reportMeta: {
      featureKey: FEATURE_KEY,
      label: TITLE,
      minTotalChars: ZIWEI_DEEP_PDF_META.minTotalChars,
      chapterCount: ZIWEI_DEEP_CHAPTERS.length,
      generatedAt: doc.updatedAt || doc.createdAt || null,
    },
    chapters,
    // 미완성 저장본이면 여기부터 이어 만들면 된다. 배치는 순차라 중간에 빠진 장이 없다.
    nextIndex: nextIndex < 0 ? ZIWEI_DEEP_CHAPTERS.length : nextIndex,
    totalChapters: ZIWEI_DEEP_CHAPTERS.length,
    totalChars: chapters.reduce((sum, ch) => sum + countPaidReportBodyChars(ch.body), 0),
    degraded: chapters.some((ch) => ch.ok === false)
      || (v2 && (chapters.some((ch) => ch.provider === 'salvaged') || ZIWEI_DEEP_CHAPTERS.some((def) => attempts[`${def.id}:skipped`]))),
    ...(v2 ? { deliveryPlanVersion: ZIWEI_DEEP_DELIVERY_PLAN_VERSION } : {}),
  };
}

/**
 * 전달 게이트 — 15장을 다 모은 시점에만 판정한다.
 * 챕터 단위 폴백 문단(generateChapter 의 catch)은 유지한다. 한 장 실패로 열네 장을 버리는
 * 것이 사용자에게 더 나쁘기 때문이다. 이 게이트는 폴백이 다수일 때만 걸린다.
 */
function judgeDeliverable(totalChars, okChapters) {
  if (okChapters < MIN_DELIVERABLE_CHAPTERS) {
    return { ok: false, reason: `usable chapters ${okChapters} < ${MIN_DELIVERABLE_CHAPTERS}` };
  }
  return { ok: true };
}

// ─── Handlers ────────────────────────────────────────────────────────────

async function handlePrepare(request, env) {
  const body = await readJson(request);
  const idempotencyKey = clean(body?.idempotencyKey || body?.requestId, 120) || sha256(String(Date.now()));
  const normalized = normalizeInput(body);
  if (!normalized.ok) return invalidInput(normalized.message);
  normalized.locale = resolveAiLocaleFromRequest(request, body);

  // 명반 계산 가능 여부 사전 검증
  try {
    calculateZiweiConsumerChart(normalized.input, { env, year: new Date().getFullYear() });
  } catch (_) {
    return json({ ok: false, reason: "CALCULATION_FAILED", message: MESSAGES.calculationFailed }, { status: 422 });
  }

  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true, userProjection: PAID_FEATURE_ACCESS_USER_PROJECTION });
  if (!auth) return loginRequired();
  await registerPreparedGgulDelivery(env, { service: 'ziwei-deep-report', userId: auth.userId, featureKey: FEATURE_KEY, requestId: idempotencyKey, inputHash: normalized.inputHash, body });
  const pricing = getPricing();

  if (isAdmin(auth)) {
    return json({
      ok: true,
      accessType: "admin",
      accessToken: await createAccessToken(env, { userId: auth.userId, accessType: "admin", idempotencyKey, inputHash: normalized.inputHash, locale: normalized.locale }),
    });
  }

  await connectDb(env);
  // 회당 결제라 이번 주문(idempotencyKey)의 결제만 근거가 된다. 402 응답이 그 키로 결제하라고
  // 지시하므로(paymentRequired), 결제 후 같은 키로 돌아오면 여기서 통과한다.
  const decision = await canAccessPaidFeature(auth.userId, FEATURE_KEY, { env, reason: TITLE, userDoc: auth.authUserDoc, requestId: idempotencyKey });
  if (decision?.allowed) {
    return json({
      ok: true,
      accessType: "paid",
      accessToken: await createAccessToken(env, { userId: auth.userId, accessType: "paid", idempotencyKey, inputHash: normalized.inputHash, locale: normalized.locale }),
    });
  }
  // 2026-12-17 자미 단독 상품은 생시 필수. 결제를 새로 요구할 때만 돌려보낸다. 이미 결제한 키는 위에서 통과한다.
  if (normalized.birthInfo.birthTimeUnknown) return json({ ok: false, reason: ZIWEI_BIRTH_TIME_REQUIRED_REASON, message: ZIWEI_BIRTH_TIME_REQUIRED_MESSAGE }, { status: 422 });
  return paymentRequired(pricing, idempotencyKey);
}

async function resolveGenerateAccess(request, env, auth, body, normalized, idempotencyKey) {
  const token = clean(asObject(body).accessToken || request.headers.get("x-ziwei-deep-access-token"));
  if (token) {
    try {
      const payload = await verifyAccessToken(env, token);
      if (clean(payload.userId) !== clean(auth.userId) || clean(payload.idempotencyKey) !== idempotencyKey || clean(payload.inputHash) !== normalized.inputHash) return { ok: false };
    } catch { /* 만료된 토큰 대신 원래 결제 증빙을 다시 확인한다. */ }
  }
  await connectDb(env);
  const ids = [...new Set([idempotencyKey, resolveSourceTransactionId(body)].filter(Boolean))];
  const revoked = ["cancelled", "canceled", "refunded", "CANCELLED", "REFUNDED"];
  const clauses = ids.flatMap(id => [{ requestId: id }, { executionId: id }, { idempotencyKey: id }, { paymentId: id }, { merchantUid: id }, { impUid: id }, { "metadata.requestId": id }, { "metadata.idempotencyKey": id }]);
  const sourceIds = ids.filter(id => /^[a-f0-9]{24}$/i.test(id)).map(id => ({ _id: id }));
  const refundMarkers = ["refundedForServiceExecution", "monthlyCreditRefundedForServiceExecution", "refundedForUnlockFailure", "monthlyCreditRefundedForUnlockFailure", "monthlyCreditRefundedForLedgerFailure"];
  const blocked = await Promise.all([
    withMongoRetry(env, () => PaidExecutionRecord.findOne({ userId: clean(auth.userId), featureId: FEATURE_KEY, status: { $in: revoked }, $or: clauses }).lean()),
    withMongoRetry(env, () => Payment.findOne({ userId: auth.userId, status: { $in: revoked }, $or: clauses }).lean()),
    withMongoRetry(env, () => PointHistory.findOne({ userId: auth.userId, featureKey: FEATURE_KEY, $and: [{ $or: [...clauses, ...sourceIds] }, { $or: refundMarkers.map(key => ({ [`metadata.${key}`]: true })) }] }).lean()),
    withMongoRetry(env, () => MonthlyCreditLedger.findOne({ userId: auth.userId, $and: [{ $or: [{ serviceKey: FEATURE_KEY }, { "metadata.featureKey": FEATURE_KEY }] }, { $or: [...clauses, ...sourceIds, ...ids.map(id => ({ sourceId: id }))] }, { $or: refundMarkers.map(key => ({ [`metadata.${key}`]: true })) }] }).lean()),
  ]);
  if (blocked.some(Boolean)) return { ok: false };
  if (isAdmin(auth)) return { ok: true, accessType: "admin", locale: normalized.locale };
  const monthlyEvidence = await withMongoRetry(env, () => findMoonstoneSpendEvidence(env, { userId: auth.userId, featureKeys: [FEATURE_KEY], tokens: ids }));
  if (monthlyEvidence) return { ok: true, accessType: "subscription", locale: normalized.locale };
  const decision = await canAccessPaidFeature(auth.userId, FEATURE_KEY, { env, reason: TITLE, userDoc: auth.authUserDoc, requestId: idempotencyKey });
  // 🔴 이용권·라이선스·월구독 허용은 읽기 전용이다(2026-10-16). 이번 주문의 결제를 찾거나 이용권을 실제로 차감해야 연다.
  //    재개·결과 조회처럼 같은 주문을 다시 확인할 때는 이미 차감한 기록을 인정한다(acceptSettled).
  const settled = await settlePerUseAccessDecision(env, { decision, userId: auth.userId, featureKey: FEATURE_KEY,
    coinPrice: getPricing().coinPrice, requestId: idempotencyKey, acceptSettled: true });
  if (settled.allowed === null) throw resultStorageUnavailable(idempotencyKey);
  // 되돌릴 근거(사용 기록 transactionId·이용권 passRefund)를 함께 넘긴다 — 결제 화면 영수증이 없는 이용권 결제도 실패 때 환불된다.
  return settled.allowed ? { ok: true, accessType: "paid", locale: normalized.locale,
    ...(settled.transactionId ? { transactionId: clean(settled.transactionId, 120) } : {}),
    ...(settled.passRefund ? { passRefund: settled.passRefund } : {}),
    // 카드·간편결제만 PG 참조를 넘긴다. 이용권·월정석·코인 통과의 원장 모양은 그대로다.
    ...(settled.source === "payment" && settled.paymentRef ? { paymentRef: settled.paymentRef } : {}) } : { ok: false, reason: settled.reason || "PAYMENT_REQUIRED" };
}

/**
 * 토큰이 누적을 못 실어 온 경우(엔타이틀먼트 경로로 이어붙은 요청)의 보조 소스.
 * 저장본이 정본이므로 거기서 다시 센다.
 */
function accumulatedFromStored(stored) {
  const chapters = Array.isArray(stored?.chapters) ? stored.chapters : [];
  return {
    chars: chapters.reduce((sum, ch) => sum + countPaidReportBodyChars(ch.body), 0),
    okChapters: chapters.filter((ch) => ch.ok !== false).length,
  };
}

function reusableDeepChapters(doc) {
  return mergeChapters(doc?.chapters || [], Object.values(doc?.llmMeta?.checkpoints || {}));
}
function isDeepChapterComplete(chapter, definition, attempts = {}, allowShort = false) {
  return chapter?.ok === true && countPaidReportBodyChars(chapter.body) > 0
    && (chapter.provider === 'salvaged' || !hasRepeatedReportPassage(chapter.body));
}
async function saveDeepCheckpoint({ env, id, userId, lockToken, status = 'generating', values }) {
  try {
    const saved = await withMongoRetry(env, () => ZiweiDeepReport.findOneAndUpdate({ id, userId: clean(userId), status, 'llmMeta.lockToken': lockToken }, { $set: values }, { new: true }).lean(), { retries: 0 });
    const confirmed = saved && await withMongoRetry(env, () => ZiweiDeepReport.findOne({ id, userId: clean(userId) }).lean());
    if (!confirmed || Object.entries(values).some(([key, value]) => JSON.stringify(key.split('.').reduce((at, part) => at?.[part], confirmed)) !== JSON.stringify(value))) throw resultStorageUnavailable(id);
    return confirmed;
  } catch { throw resultStorageUnavailable(id); }
}
// 다 쓴 리포트에 성향이 빠졌으면 저장한 문장을 그 장의 첫 소제목 뒤에 더한다. 실패하면 원문 그대로 낸다.
function supplementDeepTraits(chapters, traitPack) {
  try {
    const extras = traitAdditions(traitPack, chapters.map(({ id, body }) => ({ id, text: body })));
    return chapters.map((chapter) => {
      if (!extras[chapter.id]) return chapter;
      const body = withOpeningTrait(chapter.body, extras[chapter.id]);
      return { ...chapter, body, chars: countPaidReportBodyChars(body) };
    });
  } catch { return chapters; }
}
async function finishDeepDelivery(env, auth, pending) {
  if(auth.assertTossReport)await auth.assertTossReport(pending);
  const completed = await saveDeepCheckpoint({ env, id: pending.id, userId: auth.userId, lockToken: pending.llmMeta?.lockToken || '', status: 'delivery_pending', values: { status: 'completed', usageAppliedAt: new Date(), 'llmMeta.executionSyncPending': !auth.assertTossReport } });
  return syncDeepExecution(env, auth, completed);
}

async function syncDeepExecution(env, auth, completed) {
  if (completed.llmMeta?.executionSyncPending !== true) return completed;
  if (!(await completeRefundableExecution(env, auth.userId, completed.idempotencyKey, completed.id, completed))) throw resultStorageUnavailable(completed.id);
  return saveDeepCheckpoint({ env, id: completed.id, userId: auth.userId, lockToken: completed.llmMeta?.lockToken || '', status: 'completed', values: { 'llmMeta.executionSyncPending': false } });
}

async function replayCompletedDeepReport(env, auth, completed) {
  if (completed.accessType==='toss' || auth.assertTossReport) {
    if(completed.accessType!=='toss'||!auth.assertTossReport)return notFound();
    await auth.assertTossReport(completed);
    return json(publicStoredReport(completed));
  }
  if (await withMongoRetry(env, () => isStoredPaidResultRevoked(auth.userId, FEATURE_KEY, completed))) return json({ ok: false, reason: 'PAYMENT_REVOKED', retryable: false }, { status: 403 });
  return json(publicStoredReport(await syncDeepExecution(env, auth, completed)));
}

async function handleGenerate(request, env) {
  const body = await readJson(request);
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true, userProjection: PAID_FEATURE_ACCESS_USER_PROJECTION });
  if (!auth) return loginRequired();
  return runZiweiDeepReportDeliveryBatch(request, env, body, auth);
}

/** The HTTP route and abandoned-purchase task share checkpoints, leases and attempts. */
export async function runZiweiDeepReportDeliveryBatch(request, env, body, auth, { requireExisting = false } = {}) {
  await connectDb(env);
  if (body.resumeReportId) {
    const saved = await loadStoredReport(env, auth.userId, { reportId: clean(body.resumeReportId) });
    if (!saved || (saved.accessType==='toss')!==Boolean(auth.assertTossReport)) return notFound();
    if (auth.assertTossReport) await auth.assertTossReport(saved);
    if (saved.status === 'completed') return replayCompletedDeepReport(env, auth, saved);
    if (!saved.llmMeta?.resumeBody) return invalidInput('원래 상담 정보를 확인하지 못했습니다.', 409);
    body = { ...saved.llmMeta.resumeBody, idempotencyKey: saved.idempotencyKey, requestId: saved.idempotencyKey };
    delete body.accessToken;
    const headers = new Headers(request.headers);
    headers.delete("x-ziwei-deep-access-token");
    request = new Request(request.url, { method: request.method, headers });
  }
  const idempotencyKey = clean(body?.idempotencyKey || body?.requestId, 120);
  if (idempotencyKey.length < 12) return invalidInput();
  const normalized = normalizeInput(body);
  if (!normalized.ok) return invalidInput(normalized.message);
  if (!auth.assertTossReport) await assertPreparedGgulInput(env, { service: 'ziwei-deep-report', userId: auth.userId, featureKey: FEATURE_KEY, requestId: idempotencyKey, inputHash: normalized.inputHash });
  normalized.idempotencyKey = idempotencyKey;
  normalized.locale = resolveAiLocaleFromRequest(request, body);
  let stored = await loadStoredReport(env, auth.userId, { idempotencyKey });
  if (stored && (stored.accessType==='toss')!==Boolean(auth.assertTossReport)) return notFound();
  if (stored && auth.assertTossReport) await auth.assertTossReport(stored);
  if (stored && stored.inputHash !== normalized.inputHash) return invalidInput(MESSAGES.invalidInput, 409);
  if (stored?.status === 'completed') return replayCompletedDeepReport(env, auth, stored);
  if (stored?.status === 'generation_failed') return json({ ok: false, reason: 'GENERATION_FAILED', message: MESSAGES.generationFailed }, { status: 409 });
  const resolveAccess = async () => {
    if(auth.assertTossReport){await auth.verify();return {ok:true,accessType:"toss"};}
    if (!requireExisting) return resolveGenerateAccess(request, env, auth, body, normalized, idempotencyKey);
    if (await withMongoRetry(env, () => isStoredPaidResultRevoked(auth.userId, FEATURE_KEY, { ...body, idempotencyKey }))) return { ok: false };
    const proof = await verifyPerUsePayment(env, { userId: auth.userId, featureKey: FEATURE_KEY, requestId: idempotencyKey, coinPrice: getPricing().coinPrice, requireExisting: true });
    if (proof?.proven === null) throw resultStorageUnavailable(idempotencyKey);
    return { ok: proof?.proven === true, accessType: stored?.accessType || 'paid' };
  };
  const access = await resolveAccess();
  if (!access.ok) return paymentVerifyFailed();
  const reportId = stored?.id || buildReportId(auth.userId, normalized.inputHash, idempotencyKey);
  normalized.locale = stored?.locale || normalized.locale;
  if (stored?.status === 'delivery_pending') return json(publicStoredReport(await finishDeepDelivery(env, auth, stored)));
  if (stored?.llmMeta?.lockedAt && Date.now() - new Date(stored.llmMeta.lockedAt).getTime() < ggulNativeLeaseMs(env,GENERATING_FRESHNESS_MS)) return json({ ...publicStoredReport(stored), status: 'generating' }, { status: 202 });
  let chart;
  try { chart = calculateZiweiConsumerChart(normalized.input, { env, existing: stored, year: new Date().getFullYear() }); }
  catch (error) {
    // 결제 확인 뒤에는 같은 입력으로 다시 해도 계산이 똑같이 실패한다. 원래 결제를 되돌린다(토스는 주문 쪽 정본).
    let refunded = false;
    if (!auth.assertTossReport) {
      if (!stored) await startRefundableExecution(env, auth.userId, resolveSourceTransactionId(body) || access.transactionId, idempotencyKey, reportId, getPricing(), access.passRefund, access.paymentRef);
      refunded = await refundExecution(env, auth.userId, idempotencyKey, reportId, clean(error?.message || 'chart calculation failed', 300));
    }
    return json({ ok: false, reason: 'CALCULATION_FAILED', refunded, message: MESSAGES.calculationFailed }, { status: 422 });
  }
  if (!stored) {
    try {
      await withMongoRetry(env, () => ZiweiDeepReport.create({ id: reportId, userId: clean(auth.userId), idempotencyKey, inputHash: normalized.inputHash,
        locale: normalized.locale, birthInfo: normalized.birthInfo, focusArea: normalized.consultation.focusArea, topic: normalized.consultation.topic,
        userQuestion: normalized.consultation.question, ziweiChart: chart, chapters: [], status: 'partial', accessType: access.accessType,
        llmMeta: { ...(auth.assertTossReport?{tossInputHash:auth.inputHash,tossOrderId:auth.orderId}:{}),chartSnapshot: chart, resumeBody: { ...body, accessToken: undefined }, checkpoints: {}, attempts: {}, lockedAt: null, lockToken: '',
          // 성향 묶음(TRAIT_PROFILE_V2 'ziwei-deep'): 새 한국어 리포트만 시작할 때 한 번 저장한다.
          ...(ziweiDeepDeliveryV2Enabled(env) ? { deliveryPlanVersion: ZIWEI_DEEP_DELIVERY_PLAN_VERSION, birthTimeNotice: ZIWEI_BIRTH_TIME_NOTICE, ...traitStartMeta(env, 'ziwei-deep', normalized.locale, { profile: () => ziweiTraitProfileV2(chart), chapters: ZIWEI_DEEP_TRAIT_CHAPTERS }) } : {}) } }), { retries: 0 });
    } catch (error) {
      if (error?.code !== 11000) throw resultStorageUnavailable(reportId);
      const duplicate = await loadStoredReport(env, auth.userId, { idempotencyKey });
      if (!duplicate) throw resultStorageUnavailable(reportId);
      if((duplicate.accessType==='toss')!==Boolean(auth.assertTossReport))return notFound();
      if(auth.assertTossReport)await auth.assertTossReport(duplicate);
      return duplicate.status === 'completed' ? replayCompletedDeepReport(env, auth, duplicate) : json(publicStoredReport(duplicate), { status: 202 });
    }
    if(!auth.assertTossReport)await startRefundableExecution(env, auth.userId, resolveSourceTransactionId(body) || access.transactionId, idempotencyKey, reportId, getPricing(), access.passRefund, access.paymentRef);
  }
  if (await deferStoredGgulDelivery(env, 'ziwei-deep-report', auth.userId, reportId, access.accessType)) {
    const pending = stored || await loadStoredReport(env, auth.userId, { reportId });
    if (!pending) throw resultStorageUnavailable(reportId);
    return json(publicStoredReport(pending), { status: 202 });
  }
  const lockToken = sha256(`${reportId}|${Date.now()}|${Math.random()}`);
  const claimed = await withMongoRetry(env, () => ZiweiDeepReport.findOneAndUpdate({ id: reportId, userId: clean(auth.userId), status: { $in: ['partial', 'generating'] },
    $or: [{ 'llmMeta.lockedAt': null }, { 'llmMeta.lockedAt': { $exists: false } }, { 'llmMeta.lockedAt': { $lt: new Date(Date.now() - ggulNativeLeaseMs(env,GENERATING_FRESHNESS_MS)).toISOString() } }] },
    { $set: { status: 'generating', 'llmMeta.lockToken': lockToken, 'llmMeta.lockedAt': new Date().toISOString(),
      'llmMeta.resumeBody': stored?.llmMeta?.resumeBody || { ...body, accessToken: undefined }, 'llmMeta.chartSnapshot': chart } }, { new: true }).lean(), { retries: 0 }).catch(() => { throw resultStorageUnavailable(reportId); });
  if (!claimed) {
    const current = await loadStoredReport(env, auth.userId, { reportId });
    if (!current) throw resultStorageUnavailable(reportId);
    return current.status === 'completed' ? replayCompletedDeepReport(env, auth, current) : json(publicStoredReport(current), { status: 202 });
  }
  try {
    const chapters = reusableDeepChapters(claimed);
    const attempts = { ...(claimed.llmMeta?.attempts || {}) };
    // 판 2(P1·P4·P5): 시도를 다 쓴 장은 환불 대신 초안 구제·건너뛰기, 말투 이탈·질문 재인용은 1회 힌트 수리.
    const v2 = isZiweiDeepPlanV2(claimed);
    const softContext = (definition) => ({ questionOwner: definition.id === 'overview', question: normalized.consultation.question, locale: normalized.locale });
    const settleExhausted = async (doc, localChapters, localAttempts) => {
      for (const definition of ZIWEI_DEEP_CHAPTERS) {
        if (isZiweiDeepChapterSettled(definition.id, localAttempts) || Number(localAttempts[definition.id] || 0) < CHAPTER_MAX_ATTEMPTS
          || isDeepChapterComplete(localChapters.find(ch => ch.id === definition.id), definition, localAttempts)) continue;
        const prior = localChapters.filter(ch => ch.id !== definition.id && ch.ok === true).map(ch => ch.body).join('\n');
        const draftEntry = doc?.llmMeta?.drafts?.[definition.id];
        let salvaged = salvageZiweiDeepChapter(draftEntry ? [draftEntry] : [], prior);
        if (salvaged) salvaged = scrubZiweiDeepBody(salvaged, ziweiDeepSoftIssues(salvaged, softContext(definition)));
        if (salvaged && countPaidReportBodyChars(salvaged) > 0) {
          const checkpoint = chaptersForDb([{ id: definition.id, title: definition.title, body: salvaged, chars: countPaidReportBodyChars(salvaged), provider: 'salvaged', ok: true,
            order: ZIWEI_DEEP_CHAPTERS.findIndex(def => def.id === definition.id) }])[0];
          await saveDeepCheckpoint({ env, id: reportId, userId: auth.userId, lockToken, values: { [`llmMeta.checkpoints.${definition.id}`]: checkpoint, [`llmMeta.attempts.${definition.id}:salvaged`]: 1 } });
          localChapters.push(checkpoint);
          localAttempts[`${definition.id}:salvaged`] = 1;
        } else if (Number(localAttempts[`${definition.id}:emptyRescue`] || 0) >= 1) {
          await saveDeepCheckpoint({ env, id: reportId, userId: auth.userId, lockToken, values: { [`llmMeta.attempts.${definition.id}:skipped`]: 1 } });
          localAttempts[`${definition.id}:skipped`] = 1;
        }
      }
    };
    if (v2) await settleExhausted(claimed, chapters, attempts);
    const pending = ZIWEI_DEEP_CHAPTERS.filter(def => !(v2 && isZiweiDeepChapterSettled(def.id, attempts))
      && !isDeepChapterComplete(chapters.find(ch => ch.id === def.id), def, attempts));
    if (!v2 && pending.some(def => Number(attempts[def.id] || 0) >= CHAPTER_MAX_ATTEMPTS)) throw Object.assign(new Error('챕터 생성 한도 안에서 필수 본문을 완성하지 못했습니다.'), { code: 'LLM_QUALITY_CHECK_FAILED' });
    const batch = pending.slice(0, CHAPTER_BATCH_SIZE);
    await runWithConcurrency(batch, CHAPTER_CONCURRENCY, async definition => {
      const attempt = Number(attempts[definition.id] || 0) + 1;
      const emptyRescue = v2 && attempt > CHAPTER_MAX_ATTEMPTS;
      const previous = chapters.find(ch => ch.id === definition.id);
      const repairing = isDeepChapterComplete(previous, definition, {}, true);
      await saveDeepCheckpoint({ env, id: reportId, userId: auth.userId, lockToken, values: {
        // 빈 장만 별도 1회 구제한다. 예약을 먼저 저장하여 중단·재개 때 무한 호출하지 않는다.
        ...(emptyRescue ? { [`llmMeta.attempts.${definition.id}:emptyRescue`]: 1 }
          : { [`llmMeta.attempts.${definition.id}`]: attempt }),
        ...(repairing ? { [`llmMeta.attempts.${definition.id}:lengthRepair`]: 1 } : {}),
      } });
      const storedDraft = claimed.llmMeta?.drafts?.[definition.id];
      const hint = v2 && attempts[`${definition.id}:softRepair`] && storedDraft
        ? ziweiDeepRepairHint(ziweiDeepSoftIssues(storedDraft.body, softContext(definition))) : '';
      const result = v2
        ? await generateChapter(env, chart, normalized.birthInfo, definition, normalized.consultation, normalized.locale, attempt, Boolean(attempts[`${definition.id}:truncated`]), { planVersion: ZIWEI_DEEP_DELIVERY_PLAN_VERSION, hint, traitPack: claimed.llmMeta?.traitPack })
        : await generateChapter(env, chart, normalized.birthInfo, definition, normalized.consultation, normalized.locale, attempt, Boolean(attempts[`${definition.id}:truncated`]));
      if (result.truncated) await saveDeepCheckpoint({ env, id: reportId, userId: auth.userId, lockToken, values: { [`llmMeta.attempts.${definition.id}:truncated`]: 1 } });
      if (v2) {
        const keepDraft = async (body) => {
          if (countPaidReportBodyChars(body) <= countPaidReportBodyChars(storedDraft?.body || '')) return;
          await saveDeepCheckpoint({ env, id: reportId, userId: auth.userId, lockToken, values: { [`llmMeta.drafts.${definition.id}`]: { body, chars: countPaidReportBodyChars(body) } } });
        };
        if (!isDeepChapterComplete(result, definition, {}, true)) {
          if (result.draft) await keepDraft(result.draft);
          return;
        }
        const issues = ziweiDeepSoftIssues(result.body, softContext(definition));
        if (issues.length && attempt < CHAPTER_MAX_ATTEMPTS) {
          // 말투 이탈·질문 재인용: 초안으로 남기고 다음 시도에 [보정] 힌트를 붙인다(시도가 끝나면 구제 재료).
          await saveDeepCheckpoint({ env, id: reportId, userId: auth.userId, lockToken, values: {
            [`llmMeta.drafts.${definition.id}`]: { body: result.body, chars: countPaidReportBodyChars(result.body) },
            [`llmMeta.attempts.${definition.id}:softRepair`]: 1,
          } });
          return;
        }
        const body = issues.length ? scrubZiweiDeepBody(result.body, issues) : result.body;
        const checkpoint = chaptersForDb([{ ...result, body, chars: countPaidReportBodyChars(body), order: ZIWEI_DEEP_CHAPTERS.findIndex(def => def.id === definition.id) }])[0];
        await saveDeepCheckpoint({ env, id: reportId, userId: auth.userId, lockToken, values: { [`llmMeta.checkpoints.${definition.id}`]: checkpoint } });
        return;
      }
      if (!isDeepChapterComplete(result, definition, {}, true)
        || (repairing && countPaidReportBodyChars(previous.body) >= countPaidReportBodyChars(result.body))) return;
      const checkpoint = chaptersForDb([{ ...result, order: ZIWEI_DEEP_CHAPTERS.findIndex(def => def.id === definition.id) }])[0];
      await saveDeepCheckpoint({ env, id: reportId, userId: auth.userId, lockToken, values: { [`llmMeta.checkpoints.${definition.id}`]: checkpoint } });
    });
    stored = await loadStoredReport(env, auth.userId, { reportId });
    if (!stored) throw resultStorageUnavailable(reportId);
    if (v2) {
      const settledAttempts = { ...(stored.llmMeta?.attempts || {}) };
      const before = Object.keys(settledAttempts).length;
      await settleExhausted(stored, reusableDeepChapters(stored), settledAttempts);
      if (Object.keys(settledAttempts).length !== before) {
        stored = await loadStoredReport(env, auth.userId, { reportId });
        if (!stored) throw resultStorageUnavailable(reportId);
      }
    }
    const merged = reusableDeepChapters(stored);
    const valid = ZIWEI_DEEP_CHAPTERS.filter(def => isDeepChapterComplete(merged.find(ch => ch.id === def.id), def, stored.llmMeta?.attempts));
    const counts = accumulatedFromStored({ chapters: merged });
    let verdict = judgeDeliverable(counts.chars, valid.length);
    if (v2) {
      const storedAttempts = stored.llmMeta?.attempts || {};
      const unsettled = ZIWEI_DEEP_CHAPTERS.filter(def => !valid.includes(def) && !isZiweiDeepChapterSettled(def.id, storedAttempts));
      if (!unsettled.length && !valid.length) throw Object.assign(new Error('모든 장이 비어 배달할 본문이 없습니다.'), { code: 'LLM_QUALITY_CHECK_FAILED' });
      verdict = unsettled.length ? { ok: false, reason: `unsettled chapters ${unsettled.length}` } : { ok: true };
    }
    const saved = await saveDeepCheckpoint({ env, id: reportId, userId: auth.userId, lockToken, values: { chapters: chaptersForDb(verdict.ok ? supplementDeepTraits(merged, stored.llmMeta?.traitPack) : merged), status: verdict.ok ? 'delivery_pending' : 'partial' } });
    if (!verdict.ok) return json(publicStoredReport(saved), { status: 202 });
    const freshAccess = await resolveAccess().catch(() => { throw resultStorageUnavailable(reportId); });
    if (!freshAccess.ok) return paymentVerifyFailed();
    return json(publicStoredReport(await finishDeepDelivery(env, auth, saved)));
  } catch (error) {
    if (error?.code === 'RESULT_STORAGE_UNAVAILABLE') throw error;
    await saveDeepCheckpoint({ env, id: reportId, userId: auth.userId, lockToken, values: { status: 'generation_failed', generationError: { code: clean(error.code || 'GENERATION_FAILED'), message: clean(error.message, 500) } } });
    const refunded = !auth.assertTossReport && await refundExecution(env, auth.userId, idempotencyKey, reportId, clean(error.message, 500));
    return json({ ok: false, reason: 'GENERATION_FAILED', refunded, message: refunded ? MESSAGES.generationFailed : '리포트를 완성하지 못했습니다. 저장된 내용은 보존됩니다.' }, { status: 503 });
  } finally {
    await withMongoRetry(env, () => ZiweiDeepReport.updateOne({ id: reportId, userId: clean(auth.userId), 'llmMeta.lockToken': lockToken }, { $set: { 'llmMeta.lockedAt': null, 'llmMeta.lockToken': '' } }), { retries: 0 }).catch(() => {});
  }
}

/**
 * GET /result       → 내 리포트 목록(최근 20개, 본문 제외)
 * GET /result?id=…  → 저장본 재열람
 * 여기서는 DB 실패를 삼키지 않는다 — 읽기 전용이라 재시도가 안전하고,
 * 조용히 "없음"을 돌려주면 사용자가 결제한 리포트가 사라진 것처럼 보인다.
 */
async function handleResult(request, env) {
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();
  const reportId = clean(new URL(request.url).searchParams.get("id"), 120);

  try {
    await connectDb(env);
    if (!reportId) {
      const pendingOnly = new URL(request.url).searchParams.get("pending") === "1";
      const rows = await ZiweiDeepReport
        .find({ userId: clean(auth.userId), accessType:{$ne:'toss'}, status: pendingOnly ? { $in: ["generating", "partial", "delivery_pending"] } : "completed" }, { id: 1, birthInfo: 1, topic: 1, userQuestion: 1, locale: 1, status: 1, createdAt: 1, updatedAt: 1 })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean();
      return json({
        ok: true,
        reports: rows.map((row) => ({
          id: clean(row.id),
          name: clean(row.birthInfo?.name, 80),
          topic: clean(row.topic, 80),
          question: clean(row.userQuestion, 200),
          locale: clean(row.locale, 10) || "ko",
          status: clean(row.status, 30),
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
        })),
      });
    }

    const doc = await ZiweiDeepReport.findOne({ id: reportId, userId: clean(auth.userId) }).lean();
    if (!doc||doc.accessType==='toss') return notFound();
    if (doc.status === "generation_failed") {
      return json({ ok: false, reason: "GENERATION_FAILED", message: MESSAGES.generationFailed }, { status: 409 });
    }
    if (["generating", "partial", "delivery_pending"].includes(doc.status)) {
      if (doc.llmMeta?.resumeBody) {
        const body = doc.llmMeta.resumeBody;
        const normalized = normalizeInput(body); normalized.locale = doc.locale || "ko";
        if (!normalized.ok || !(await resolveGenerateAccess(request, env, auth, body, normalized, doc.idempotencyKey)).ok) return paymentVerifyFailed();
      }
      const busy = doc.llmMeta?.lockedAt && Date.now() - new Date(doc.llmMeta.lockedAt).getTime() < ggulNativeLeaseMs(env,GENERATING_FRESHNESS_MS);
      return json({ ...publicStoredReport(doc), status: busy ? "generating" : doc.status === "delivery_pending" ? "delivery_pending" : "partial" }, { status: 202 });
    }
    return replayCompletedDeepReport(env, auth, doc);
  } catch (error) {
    console.warn("[ziwei-deep-report] result", clean(error?.message || error, 200));
    return json({ ok: false, retryable: true, reason: "DB_DEGRADED", message: MESSAGES.dbDegraded }, { status: 503 });
  }
}

function handlePlan() {
  return json({ ok: true, plan: getZiweiDeepReportPlan() });
}

// GET /access 는 제거했다(2026-08-13). 잠금 상품 `premium-ziwei` 의 엔타이틀먼트를 조회하던
// 엔드포인트인데, 심화 화면이 "명반 무료 열람"으로 바뀌면서 호출자가 0이 됐다.
// 2026-09-12: `premium-ziwei` 잠금 자체도 paid-feature-registry.js 에서 지웠다 —
// 게이팅 정본이 살아 있다던 위 문장은 실측과 달랐다(access-control.js 의 ziweiPremium 을
// 소비하는 호출부가 0건이었다). worker/routes/fortune.js 의 PERSISTENT_UNLOCK_KEY_SET 키는
// 과거 결제 조회용으로만 남긴다.

export async function handleZiweiDeepReportRoutes(request, env = {}) {
  const method = request.method.toUpperCase();
  const path = getRoutePath(request, "/api/ziwei-deep-report");
  try {
    if (method === "GET" && (path === "/plan" || path === "")) return handlePlan();
    if (method === "GET" && path === "/result") return await handleResult(request, env);
    if (method === "POST" && path === "/prepare") return await handlePrepare(request, env);
    if (method === "POST" && path === "/generate") return await handleGenerate(request, env);
    if (["GET", "POST"].includes(method)) return notFound();
    return methodNotAllowed();
  } catch (error) {
    if (error?.code === "RESULT_STORAGE_UNAVAILABLE") return json(resultStorageFailurePayload(error), { status: 503 });
    console.error("[ziwei-deep-report]", clean(error?.code || error?.message || error, 300));
    return serverError();
  }
}

export const __ziweiDeepReportTestUtils = {
  FEATURE_KEY,
  SERVICE_KEY,
  MIN_DELIVERABLE_CHARS,
  MIN_DELIVERABLE_CHAPTERS,
  GENERATING_FRESHNESS_MS,
  CHAPTER_MAX_ATTEMPTS,
  normalizeInput,
  getPricing,
  judgeDeliverable,
  buildReportId,
  chaptersForDb,
  mergeChapters,
  publicStoredReport,
  accumulatedFromStored,
  reusableDeepChapters,
  isDeepChapterComplete,
  resolveSourceTransactionId,
};

export async function readStoredNativeZiweiDeep(env,auth,requestId) {
  const stored=await loadStoredReport(env,auth.userId,{idempotencyKey:requestId});
  if(!stored)return json({ok:true,status:'pending',chapters:[],totalChapters:ZIWEI_DEEP_CHAPTERS.length},{status:202});
  await auth.assertTossReport(stored);
  return json(publicStoredReport(stored));
}

export function validateNativeZiweiDeepBirth(env,normalized){
  calculateZiweiConsumerChart(normalized.input,{env,year:new Date().getFullYear()});
}

export {normalizeInput as normalizeZiweiDeepInput};

export async function resumeConsultationOnServer(env, row) {
  if (row.accessType === 'toss') return (await import('../toss/native-ziwei-deep.js')).resumeNativeZiweiDeep(env, row);
  return runZiweiDeepReportDeliveryBatch(new Request('https://internal.invalid/api/ziwei-deep-report/generate'), env,
    { resumeReportId: String(row.id) }, { userId: String(row.userId) }, { requireExisting: true });
}

export async function startPreparedConsultationOnServer(env, intent) {
  if (intent.service !== 'ziwei-deep-report' || !intent.userId) throw new Error('PREPARED_OWNER_REQUIRED');
  const request = preparedGgulRequest(env, intent, '/api/ziwei-deep-report/generate');
  return runZiweiDeepReportDeliveryBatch(request, env, await request.json(), { userId: intent.userId }, { requireExisting: true });
}
