import { isFreeFortuneFeatureKey } from '../../lib/payment/free-fortune-policy.mjs';
// 나크샤트라 결정판 — 영구 해금 심화 리포트 2종 배달 라우트.
//
//   POST /api/nakshatra-premium/lord-report  : 지배성 심화 리포트 (₩5,000)
//   POST /api/nakshatra-premium/dasha-map    : 다샤 인생지도 (₩5,000)
//
// 이 라우트는 "이미 해금된 사용자에게 본문을 준다"만 한다.
// 🔒 이용권 선검사 → 미커버 시 결제창(단건/월정석 동등)은 공용 결제 게이트(/api/billing/coin-gate)가
//    이미 수행한다. 여기서 pass 판정을 또 하면 게이팅이 이중으로 걸려(원칙 6) 엔타이틀먼트 기록 없이
//    본문이 새거나 두 판정이 어긋난다 — 그래서 해금 상태만 읽는다.
//    같은 이유로 402 응답에 paymentMode 를 넣지 않는다(넣으면 이용권 선검사가 스킵된다).
//
// 정본 템플릿: worker/routes/ziwei-island-report.js (같은 계약의 결정론 유료 리포트).
// 무인증·무DB 계약인 무료 라우트(worker/routes/nakshatra.js)는 건드리지 않고 파일을 분리했다.

import { solarToLunar } from "../../lib/korean-calendar/index.js";
import { getRoutePath, json, methodNotAllowed, notFound, readJson, HttpError } from "../lib/http.js";
import { getOptionalUserFromRequest, isAuthDbInfraError, requireAuth } from "../lib/auth.js";
import { connectDb, isTransientMongoError, withMongoRetry } from "../lib/db.js";
import { User } from "../lib/models.js";
import { readProfileBirthUnlock } from "../lib/paid-content-read-access.js";
import { isBirthScopedUnlockFeatureKey } from "../lib/paid-feature-registry.js";
import { getSwissVedicPlanets, getSwissMoonLongitudes } from "../lib/swiss-ephemeris.js";
import { nakshatraInfo, buildVimshottariDasha } from "../lib/vedic-derived-calculations.js";
import { applyMansionRule, buildSukuyoFromMoonLongitude } from "../lib/sukuyo-astronomy.js";
import { selectNatalMansionRule } from "../lib/natal-mansion.js";
import { buildNakshatraLordReport } from "../lib/nakshatra-lord-report.js";
import { buildNakshatraDashaMap } from "../lib/nakshatra-dasha-map.js";
import { buildNakshatraMuhurta, listMuhurtaPurposes } from "../lib/nakshatra-muhurta.js";
import { buildNakshatraVvipCodex, withVvipTemperamentFirst } from "../lib/nakshatra-vvip-codex.js";
import { resolveReadingEdition } from "../lib/reading-edition.js";
import { readingInEdition } from "../lib/reading-edition-copy.js";
import { LUNAR_MANSION_EDITION, STATIC_JUDGEMENT_EDITION } from "../../lib/consultation/reading-edition.mjs";
import { nakshatraTraitProfile, vvipTemperamentSection } from "../lib/nakshatra-temperament.js";
import { verifyPerUsePayment, logPerUsePaymentProof } from "../lib/nakshatra-paid-access.js";
import { calculateLifeBookAiSaju } from "../lib/life-book-ai-saju.js";

// 레지스트리(worker/lib/paid-feature-registry.js) 등록값과 일치해야 한다.
const PRODUCTS = Object.freeze({
  "lord-report": Object.freeze({
    featureKey: "nakshatra-lord-report",
    coinPrice: 50,
    amountKRW: 5000,
    orderName: "나크샤트라 지배성 심화 리포트",
  }),
  "dasha-map": Object.freeze({
    featureKey: "nakshatra-dasha-map",
    coinPrice: 50,
    amountKRW: 5000,
    orderName: "나크샤트라 다샤 인생지도",
  }),
});

const MESSAGES = Object.freeze({
  login: "리포트를 열려면 로그인이 필요합니다. 로그인 후 다시 시도해 주세요.",
  paymentRequired: "이 리포트는 1회 해금이 필요합니다. 이용권이 있으면 무료로 열립니다.",
  paymentRequiredBirth: "이 생년월일은 별도 구매가 필요합니다. 이용권이 있으면 무료로 열립니다.",
  missingProfile: "프로필을 저장한 뒤 구매해 주세요.",
  invalidProfile: "저장된 내 프로필을 선택해 주세요.",
  paymentRequiredPerUse: "결제 확인이 필요합니다. 결제창에서 다시 진행해 주세요.",
  degraded: "일시적인 연결 문제가 있어요. 잠시 후 다시 시도해 주세요.",
  invalidInput: "생년월일(year/month/day)이 필요합니다.",
  invalidPurpose: "택일 목적을 골라 주세요.",
  invalidRange: "조회할 기간을 만들 수 없습니다. 시작 날짜를 확인해 주세요.",
  moonUnavailable: "달의 위치 계산에 실패했습니다. 잠시 후 다시 시도해 주세요.",
  failed: "리포트를 만드는 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.",
});

function loginRequired() {
  return json({ ok: false, reason: "LOGIN_REQUIRED", message: MESSAGES.login }, { status: 401 });
}

function degraded() {
  return json({ ok: false, retryable: true, reason: "DB_DEGRADED", message: MESSAGES.degraded }, { status: 503 });
}

/**
 * 계정 스코프 영구 해금 여부(출생 기반이 아닌 키 전용). billing.js 의 hasUserScopedPermanentUnlock 과 같은
 * 판정(User.unlockedFeatures)이다. 🔴 출생 기반 키(isBirthScopedUnlockFeatureKey)는 이 배열을 근거로 쓰지 않는다 —
 * handleProduct 가 readProfileBirthUnlock 으로 판정한다.
 */
async function isUnlockedForUser(env, userId, featureKey) {
  await connectDb(env);
  const row = await withMongoRetry(env, () => User.exists({ _id: userId, unlockedFeatures: featureKey }));
  return Boolean(row);
}

// 무료 라우트(nakshatra.js)와 같은 입력 계약 — 프론트가 같은 폼 값을 그대로 보낸다.
function normalizeBirthBody(body) {
  const src = body && typeof body === "object" ? body : {};
  const timeUnknown = Boolean(src.timeUnknown === true || src.timeUnknown === "true");
  return {
    year: Number(src.year),
    month: Number(src.month),
    day: Number(src.day),
    hour: timeUnknown ? 12 : Number(src.hour ?? 12),
    minute: timeUnknown ? 0 : Number(src.minute ?? 0),
    timezone: Number(src.timezone ?? 9),
    lat: Number(src.lat ?? src.latitude ?? 37.5665),
    lon: Number(src.lon ?? src.lng ?? src.longitude ?? 126.978),
    timeUnknown,
    gender: src.gender === "male" || src.gender === "female" ? src.gender : "",
  };
}

function birthInputFromProfile(body, birth) {
  const base = normalizeBirthBody(body);
  const timeUnknown = birth.timeKnown !== true;
  return {
    ...base,
    year: birth.year,
    month: birth.month,
    day: birth.day,
    hour: timeUnknown ? 12 : birth.hour,
    minute: timeUnknown ? 0 : birth.minute,
    timeUnknown,
    gender: birth.gender === "M" ? "male" : birth.gender === "F" ? "female" : "",
  };
}

function isValidBirth(input) {
  return (
    // 🔴 한국 음양력 코어의 지원 범위(1900~2100)다. 밖이면 음력을 못 만들므로 여기서 400 으로 끊는다.
    Number.isFinite(input.year) && input.year >= 1900 && input.year <= 2100
    && Number.isFinite(input.month)
    && Number.isFinite(input.day)
    && input.month >= 1 && input.month <= 12
    && input.day >= 1 && input.day <= 31
  );
}

// 🔴 음력은 한국 음양력 코어(KST 삭 기준)가 낸다. 중국 음력(lunar-javascript)은 삭이 CST 23시대에
//    들면 그 달 전체가 하루 밀려 27수 본명숙이 통째로 다른 수가 된다(실측 3.57%).
//    생시는 음력일을 바꾸지 않으므로 코어는 날짜만 받는다. 범위 밖이면 null.
//    mansionRule 이 월숙표면 달 황경은 그대로 두고 숙만 음력 날짜로 정한다(sukuyo-coordinate.js applyMansionRule).
function sukuyoFromSolarDate(year, month, day, moonLongitude = null, mansionRule = null, birth = {}) {
  const lunar = solarToLunar(year, month, day);
  if (!lunar || !Number.isFinite(Number(moonLongitude))) return null;
  return applyMansionRule(buildSukuyoFromMoonLongitude(moonLongitude, {
    lunarMonth: lunar.lunarMonth, lunarDay: lunar.lunarDay,
    isLeapMonth: lunar.isLeapMonth, source: "swiss-ephemeris-lahiri",
  }), mansionRule, { year, month, day, hour: birth.hour, minute: birth.minute, timezoneOffsetHours: birth.timezone, birthTimeKnown: !birth.timeUnknown });
}

function birthUtcFromInput(input) {
  return new Date(
    Date.UTC(input.year, input.month - 1, input.day, 0, 0, 0, 0)
    + (input.hour + input.minute / 60 - input.timezone) * 3600000,
  );
}

async function resolveMoon(env, input, requestUrl) {
  const swiss = await getSwissVedicPlanets(env, input, { requestUrl });
  const moonLon = Number(swiss?.planets?.Moon);
  return Number.isFinite(moonLon) ? moonLon : null;
}

// 생시 미상이면 그날 0시와 23시 59분의 달 항성 황경. 하루 안에 달이 낙샤트라를 넘는지 가려 성향 근거를 고른다.
// 못 구하면 null 이고, 성향 프로필은 열두 시간 최대 움직임으로 보수적으로 판정한다(nakshatra-birth-evidence.js 와 같은 값).
async function vvipMoonRange(env, input, requestUrl) {
  try {
    const ends = await Promise.all([0, 23].map((hour) => getSwissVedicPlanets(env, { ...input, hour, minute: hour === 23 ? 59 : 0 }, { requestUrl })));
    const range = ends.map((chart) => Number(chart?.planets?.Moon));
    return range.every(Number.isFinite) ? range : null;
  } catch {
    return null;
  }
}

// 동양 대운(절기 기반)만 뽑아 온다. 성별 미상이면 majorLuck.available === false 로 돌아오고,
// 인생지도는 인도 축만으로 렌더된다(엔진이 그 분기를 안내 문장으로 처리한다).
function resolveMajorLuck(input) {
  if (!input.gender) return { available: false, reason: "성별 비공개 입력이어서 대운 순행·역행을 단정하지 않습니다." };
  try {
    const pad = (value) => String(value).padStart(2, "0");
    const saju = calculateLifeBookAiSaju({
      birthDate: `${input.year}-${pad(input.month)}-${pad(input.day)}`,
      birthTime: input.timeUnknown ? "" : `${pad(input.hour)}:${pad(input.minute)}`,
      birthTimeUnknown: input.timeUnknown,
      calendarType: "solar",
      gender: input.gender,
    });
    return saju?.majorLuck || { available: false, reason: "대운을 계산하지 못했습니다." };
  } catch {
    // 대운은 보조 축이다. 실패해도 인도 축 지도는 온전히 나가야 하므로 여기서 삼킨다.
    return { available: false, reason: "대운을 계산하지 못했습니다." };
  }
}

async function handleProduct(request, env, product, kind) {
  let auth = null;
  try {
    auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  } catch (error) {
    // 🔴 DB 인프라 장애를 401로 세탁하지 않는다 — 로그인한 사용자가 게스트로 강등되는 회귀의 원인.
    if (isTransientMongoError(error) || isAuthDbInfraError(error)) return degraded();
    throw error;
  }
  if (!auth?.userId) return loginRequired();

  const body = await readJson(request);
  const birthScoped = isBirthScopedUnlockFeatureKey(product.featureKey);
  let unlocked = false;
  let profileBirth = null;
  if (birthScoped) {
    let access;
    try {
      access = await readProfileBirthUnlock(env, { userId: auth.userId, profileId: body?.profileId, featureKey: product.featureKey });
    } catch {
      // 권한 조회 실패는 미구매(402)가 아니다 — 재시도 가능한 503.
      return degraded();
    }
    if (!access.ok) {
      if (access.reason === "LOGIN_REQUIRED") return loginRequired();
      const missing = access.reason === "MISSING_PROFILE_ID";
      return json({
        ok: false,
        reason: access.reason,
        code: access.reason,
        featureKey: product.featureKey,
        requiresProfile: true,
        message: missing ? MESSAGES.missingProfile : MESSAGES.invalidProfile,
      }, { status: missing ? 400 : 403 });
    }
    unlocked = isFreeFortuneFeatureKey(product.featureKey) || access.unlocked;
    profileBirth = access.birth;
  } else {
    try {
      unlocked = isFreeFortuneFeatureKey(product.featureKey) || await isUnlockedForUser(env, auth.userId, product.featureKey);
    } catch (error) {
      if (isTransientMongoError(error) || isAuthDbInfraError(error)) return degraded();
      throw error;
    }
  }

  if (!unlocked) {
    // 결제수단 판정(단건/월정석 동등, 이용권 선검사)은 클라이언트 공용 게이트가 서버 결정으로 수행한다.
    // 여기서 paymentMode 를 지정하면 이용권 선검사를 건너뛰게 되므로 절대 넣지 않는다.
    return json({
      ok: false,
      reason: "PAYMENT_REQUIRED",
      message: birthScoped ? MESSAGES.paymentRequiredBirth : MESSAGES.paymentRequired,
      featureKey: product.featureKey,
      title: product.orderName,
      coinPrice: product.coinPrice,
      amountKRW: product.amountKRW,
    }, { status: 402 });
  }

  if (birthScoped && !profileBirth) {
    return json({ ok: false, reason: "INVALID_INPUT", message: MESSAGES.invalidInput }, { status: 400 });
  }
  // 🔴 출생 기반 해금은 저장 프로필의 출생 정보 단위다 — 계산도 그 프로필의 저장된 생년월일·시각·성별로만 한다
  //    (본문 값으로 계산하면 한 번의 구매로 아무 사람의 리포트나 열린다). 시간대·출생지는 신원이 아니므로 요청 값을 쓴다.
  const input = birthScoped ? birthInputFromProfile(body, profileBirth) : normalizeBirthBody(body);
  if (!isValidBirth(input)) {
    return json({ ok: false, reason: "INVALID_INPUT", message: MESSAGES.invalidInput }, { status: 400 });
  }

  return await buildMansionProfileReport(request, env, kind, input);
}

export async function buildMansionProfileReport(request, env, kind, input) {
  const product = PRODUCTS[kind];
  if (!product || !isValidBirth(input)) return json({ok:false,reason:"INVALID_INPUT"},{status:400});
  const moonLon = await resolveMoon(env, input, request.url);
  if (moonLon == null) {
    return json({ ok: false, retryable: true, reason: "SWISS_MOON_UNAVAILABLE", message: MESSAGES.moonUnavailable }, { status: 502 });
  }

  const birthUtc = birthUtcFromInput(input);
  const now = new Date();
  const nak = nakshatraInfo(moonLon);
  const dasha = buildVimshottariDasha(moonLon, birthUtc, now);

  const report = kind === "lord-report"
    ? buildNakshatraLordReport({
      nakIndex: nak.index,
      pada: nak.pada,
      dasha,
      timeUnknown: input.timeUnknown,
    })
    : buildNakshatraDashaMap({
      dasha,
      majorLuck: resolveMajorLuck(input),
      nakIndex: nak.index,
      birthUtc,
      now,
    });

  if (!report) {
    return json({ ok: false, reason: "SERVER_ERROR", message: MESSAGES.failed }, { status: 500 });
  }

  return json(
    { ok: true, unlocked: true, featureKey: product.featureKey, report },
    { headers: { "Cache-Control": "no-store" } },
  );
}

// ── 택일(무후르타) — 회당 결제 ───────────────────────────────────────────────
//
// 앞의 두 리포트와 달리 영구 해금이 아니라 매번 결제하는 기능이라 해금 상태를 읽지 않는다.
// 결제창(이용권 선검사 → 단건/월정석 동등 노출)은 프론트 공용 게이트(useCoinGate)가 처리하고,
// 서버는 **그 결제가 실제로 일어났는지**만 DB 기록으로 확인한다(worker/lib/nakshatra-paid-access.js).
// 🔴 canAccessPaidFeature 로 관문을 세우지 않는다 — 그 함수는 엔티틀먼트 전용이라 회당결제
//    키에는 언제나 PAYMENT_REQUIRED 를 돌려주고, 이미 차감된 사용자가 402 를 맞아 돈만 나간다.
const MUHURTA_MAX_DAYS = 60;

// 회당 결제 상품 — 레지스트리 등록값과 일치해야 한다(이용권 커버 판정에 코인가가 필요).
const PER_USE_PRODUCTS = Object.freeze({
  muhurta: Object.freeze({ featureKey: "nakshatra-muhurta", coinPrice: 50 }),
  "vvip-codex": Object.freeze({ featureKey: "nakshatra-vvip-codex", coinPrice: 300 }),
});

// 🔴 차단 켜짐(2026-10-16) — 결제 증빙이 없으면 402, 확인 불가면 503. 관측 전용으로 두는 동안
//    무후르타·VVIP 코덱스가 결제 없이 열렸다. 클라이언트는 결제에 쓴 requestId 를 그대로 보내므로
//    정상 결제자는 proven:true 로 통과한다. false 로 되돌리지 않는다(verify:paid-access-integrity 가 막는다).
const PER_USE_ENFORCE = true;

async function observePerUsePayment(env, auth, kind, body) {
  const product = PER_USE_PRODUCTS[kind];
  if (!product) return null;
  // Auth and validated explicit input remain required; deterministic readings do not consume payment.
  if (isFreeFortuneFeatureKey(product.featureKey)) return null;
  try {
    const proof = await verifyPerUsePayment(env, {
      userId: auth?.userId,
      featureKey: product.featureKey,
      coinPrice: product.coinPrice,
      requestId: body?.requestId || body?.idempotencyKey || "",
    });
    logPerUsePaymentProof(product.featureKey, proof);
    return proof;
  } catch (error) {
    // 🔴 증빙 확인이 터져도 결제한 사용자의 본문을 막지 않는다 — 관측 단계에서 500 을 새로 만드는 것은
    //    고치려던 문제보다 나쁘다. 차단을 켤 때도 이 경로는 "판단 보류"로 남아 503 이 된다.
    logPerUsePaymentProof(product.featureKey, { proven: null, source: "", reason: "VERIFY_THREW" });
    console.error("[nakshatra-paid-access] verify failed", String(error?.message || error).slice(0, 200));
    return { proven: null, source: "", reason: "VERIFY_THREW" };
  }
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

// KST 벽시계 기준으로 하루씩 전진하며 날짜·요일·숙요를 만든다.
function buildScanDays(startDate, dayCount) {
  const base = new Date(`${startDate}T00:00:00Z`);
  if (!Number.isFinite(base.getTime())) return [];
  const out = [];
  for (let offset = 0; offset < dayCount; offset += 1) {
    const cursor = new Date(base.getTime() + offset * 86400000);
    const year = cursor.getUTCFullYear();
    const month = cursor.getUTCMonth() + 1;
    const day = cursor.getUTCDate();
    out.push({
      date: `${year}-${pad2(month)}-${pad2(day)}`,
      weekdayIndex: cursor.getUTCDay(),
      sukuyoIndex: null,
      moment: { year, month, day, hour: 12, minute: 0, timezone: 9 },
    });
  }
  return out;
}

export async function handleMuhurta(request, env, auth, body) {
  const input = normalizeBirthBody(body);
  if (!isValidBirth(input)) {
    return json({ ok: false, reason: "INVALID_INPUT", message: MESSAGES.invalidInput }, { status: 400 });
  }

  const proof = await observePerUsePayment(env, auth, "muhurta", body);
  if (PER_USE_ENFORCE && proof) {
    if (proof.proven === null) return degraded();
    if (proof.proven === false) return json({ ok: false, reason: "PAYMENT_REQUIRED", message: MESSAGES.paymentRequiredPerUse }, { status: 402 });
  }

  const purposeKey = String(body?.purpose || "").trim();
  if (!listMuhurtaPurposes().some((item) => item.key === purposeKey)) {
    return json({ ok: false, reason: "INVALID_PURPOSE", message: MESSAGES.invalidPurpose, purposes: listMuhurtaPurposes() }, { status: 400 });
  }

  const startDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body?.startDate || ""))
    ? String(body.startDate)
    : new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
  const dayCount = Math.min(MUHURTA_MAX_DAYS, Math.max(14, Number(body?.days) || MUHURTA_MAX_DAYS));

  // 본인 명식 — 본명수(숙요)와 본명 나크샤트라. Swiss 호출 1회.
  const moonLon = await resolveMoon(env, input, request.url);
  if (moonLon == null) {
    return json({ ok: false, retryable: true, reason: "SWISS_MOON_UNAVAILABLE", message: MESSAGES.moonUnavailable }, { status: 502 });
  }
  const mansionRule = selectNatalMansionRule(env, "nakshatra-muhurta");
  const mySuk = sukuyoFromSolarDate(input.year, input.month, input.day, moonLon, mansionRule, input);
  if (!mySuk) {
    return json({ ok: false, reason: "INVALID_INPUT", message: MESSAGES.invalidInput }, { status: 400 });
  }

  const scan = buildScanDays(startDate, dayCount);
  if (!scan.length) {
    return json({ ok: false, reason: "INVALID_INPUT", message: MESSAGES.invalidRange }, { status: 400 });
  }

  // 🔴 날짜별 나크샤트라는 그날 달의 실제 황경에서 나와야 한다. 숙요에서 크로스워크로
  //    유도하면 타라발라가 격각과 같은 값의 함수가 되어 "두 체계의 교집합"이 가짜가 된다.
  const longitudes = await getSwissMoonLongitudes(env, scan.map((day) => day.moment), { requestUrl: request.url });

  const report = buildNakshatraMuhurta({
    purposeKey,
    myMansionIndex: mySuk.index,
    myNakIndex: nakshatraInfo(moonLon).index,
    days: scan.map((day, index) => ({
      date: day.date,
      weekdayIndex: day.weekdayIndex,
      sukuyoIndex: applyMansionRule(buildSukuyoFromMoonLongitude(longitudes[index]), mansionRule, { ...day.moment, birthTimeKnown: false })?.index ?? null,
      moonLongitude: longitudes[index],
    })),
  });
  if (!report) {
    return json({ ok: false, reason: "SERVER_ERROR", message: MESSAGES.failed }, { status: 500 });
  }

  return json(
    { ok: true, featureKey: "nakshatra-muhurta", report },
    { headers: { "Cache-Control": "no-store" } },
  );
}

// ── VVIP 결정판 통합서 — 회당 결제 ──────────────────────────────────────────
// 택일과 같은 계약(회당 결제). 위 handleMuhurta 주석 참고.
export async function handleVvipCodex(request, env, auth, body) {
  const input = normalizeBirthBody(body);
  if (!isValidBirth(input)) {
    return json({ ok: false, reason: "INVALID_INPUT", message: MESSAGES.invalidInput }, { status: 400 });
  }

  const proof = await observePerUsePayment(env, auth, "vvip-codex", body);
  if (PER_USE_ENFORCE && proof) {
    if (proof.proven === null) return degraded();
    if (proof.proven === false) return json({ ok: false, reason: "PAYMENT_REQUIRED", message: MESSAGES.paymentRequiredPerUse }, { status: 402 });
  }

  const swiss = await getSwissVedicPlanets(env, input, { requestUrl: request.url });
  const moonLon = Number.isFinite(Number(swiss?.planets?.Moon)) ? Number(swiss.planets.Moon) : null;
  if (moonLon == null) {
    return json({ ok: false, retryable: true, reason: "SWISS_MOON_UNAVAILABLE", message: MESSAGES.moonUnavailable }, { status: 502 });
  }

  // 판은 한 번만 정한다. 본명숙 산출법(3판)과 문구·장 구성(2·4판)이 같은 판을 따른다(editionMansionRule 과 같은 판정).
  const edition = await resolveReadingEdition(request, env, "nakshatra-vvip-codex", { auth });
  const natalRule = selectNatalMansionRule(env, "nakshatra-vvip-codex");
  const mansionRule = natalRule && edition >= LUNAR_MANSION_EDITION ? natalRule : null;
  const sukuyo = sukuyoFromSolarDate(input.year, input.month, input.day, moonLon, mansionRule, input);
  if (!sukuyo) {
    return json({ ok: false, reason: "INVALID_INPUT", message: MESSAGES.invalidInput }, { status: 400 });
  }

  const birthUtc = birthUtcFromInput(input);
  const now = new Date();
  const nak = nakshatraInfo(moonLon);
  const report = buildNakshatraVvipCodex({
    nak,
    sukuyo,
    pada: nak.pada,
    dasha: buildVimshottariDasha(moonLon, birthUtc, now),
    majorLuck: resolveMajorLuck(input),
    birthUtc,
    now,
    timeUnknown: input.timeUnknown,
  });
  if (!report) {
    return json({ ok: false, reason: "SERVER_ERROR", message: MESSAGES.failed }, { status: 500 });
  }

  let copy = readingInEdition("nakshatra-vvip-codex", report, edition);
  // 4판: 타고난 결(베다 성향 프로필 2판)을 제1장 맨 앞에. 만들지 못하면 옛 다섯 장 그대로 나간다.
  if (edition >= STATIC_JUDGEMENT_EDITION) {
    copy = withVvipTemperamentFirst(copy, vvipTemperamentSection(nakshatraTraitProfile(swiss, {
      timeUnknown: input.timeUnknown,
      moonRange: input.timeUnknown ? await vvipMoonRange(env, input, request.url) : null,
    })));
  }
  return json(
    { ok: true, featureKey: "nakshatra-vvip-codex", report: copy },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function handleNakshatraPremiumRoutes(request, env = {}) {
  const method = request.method.toUpperCase();
  const path = getRoutePath(request, "/api/nakshatra-premium");
  try {
    if (method === "OPTIONS") return new Response(null, { status: 204 });
    if (method === "GET" && path === "/muhurta/purposes") {
      return json({ ok: true, purposes: listMuhurtaPurposes() }, { headers: { "Cache-Control": "public, max-age=3600" } });
    }
    if (method === "POST") {
      const kind = path.replace(/^\/+/, "");
      if (kind === "muhurta") return await handleMuhurta(request, env, await requireAuth(request, env), await readJson(request));
      if (kind === "vvip-codex") return await handleVvipCodex(request, env, await requireAuth(request, env), await readJson(request));
      const product = PRODUCTS[kind];
      if (product) return await handleProduct(request, env, product, kind);
    }
    if (["GET", "POST"].includes(method)) return notFound();
    return methodNotAllowed();
  } catch (error) {
    if (error instanceof HttpError) {
      // 401 을 BAD_REQUEST 로 세탁하지 않는다 — requireAuth 는 payload.error 를 싣지 않아
      // 그대로 두면 인증 실패가 "잘못된 요청"으로 보고된다(과거 오진의 원인).
      const reason = error.payload?.error || (error.status === 401 ? "LOGIN_REQUIRED" : "BAD_REQUEST");
      return json({ ok: false, reason, message: error.status === 401 ? MESSAGES.login : error.message }, { status: error.status });
    }
    if (isTransientMongoError(error) || isAuthDbInfraError(error)) return degraded();
    console.error("[nakshatra-premium]", String(error?.message || error).slice(0, 300));
    return json({ ok: false, reason: "SERVER_ERROR", message: MESSAGES.failed }, { status: 500 });
  }
}

export const __nakshatraPremiumTestUtils = { PRODUCTS, normalizeBirthBody, isValidBirth, birthUtcFromInput, sukuyoFromSolarDate, buildScanDays };
