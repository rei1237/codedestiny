// 이 사람이 이 상품의 어느 문구 판을 볼지 정한다(판 설명은 lib/consultation/reading-edition.mjs).
// 읽기 전용이다. 접근 판정·가격·차감과 무관하고, 실패는 전부 옛 판(1)으로 돌린다 — 옛 글을 산 사람에게 새 글을 내보내지 않는다.
import { CURRENT_READING_EDITION, LEGACY_READING_EDITION, LUNAR_MANSION_EDITION, decideReadingEdition, isEditionedReading, readingEvidenceKeys } from "../../lib/consultation/reading-edition.mjs";
import { isFreeFortuneFeatureKey } from "../../lib/payment/free-fortune-policy.mjs";
import { selectNatalMansionRule } from "./natal-mansion.js";
import { getOptionalUserFromRequest } from "./auth.js";
import { connectDb } from "./db.js";
import { readingCopy, readingInEdition } from "./reading-edition-copy.js";
// 네임스페이스 import — models.js 를 부분 목으로 대역하는 테스트에서 링크가 깨지지 않게 한다.
import * as models from "./models.js";

export { readingInEdition };

const LOOKUP_TIMEOUT_MS = 6000;
const NOT_PURCHASED = ["pending", "failed"];

// worker/lib/auth.js 의 ACCESS_COOKIE_NAME·REFRESH_COOKIE_NAME 과 같은 이름(__tests__/worker/reading-edition.test.js 가 대조한다).
// 그 파일에서 가져오지 않는 까닭은 auth.js 를 부분 목으로 대역하는 라우트 테스트 때문이다.
export const AUTH_COOKIE_NAMES = Object.freeze(["fortune_auth_token", "fortune_auth_refresh"]);

// 빈 Bearer 헤더는 자격증명이 아니다.
export function hasCredentials(request) {
  const bearer = /^Bearer\s+(\S+)/i.exec(request?.headers?.get("Authorization") || "")?.[1] || "";
  if (bearer && bearer !== "null" && bearer !== "undefined") return true;
  return (request?.headers?.get("Cookie") || "").split(";").some((part) => {
    const [name, value] = part.split("=").map((text) => (text || "").trim());
    return AUTH_COOKIE_NAMES.includes(name) && Boolean(value);
  });
}

const earliest = (doc, fields) => {
  const times = fields.map((field) => doc?.[field]).filter(Boolean).map((value) => new Date(value).getTime()).filter(Number.isFinite);
  return times.length ? Math.min(...times) : null;
};

const plainKey = (key) => String(key || "").replace(/^unlock\./, "").replace(/_/g, "-");
/** 기록에 적힌 상품 키 전부(컬렉션마다 칸 이름이 다르다). */
const recordKeys = (doc) => [doc, doc.metadata, doc.pricingSnapshot]
  .flatMap((part) => ["featureKey", "contentKey", "contentId", "productId", "serviceKey", "featureId"].map((name) => part?.[name])).filter(Boolean).map(plainKey);

async function purchaseTimes(env, userId, featureKey) {
  await connectDb(env);
  const keys = readingEvidenceKeys(featureKey);
  // 연도 접미사(sukyo_yearly_fortune_unlock:2027)가 붙은 행도 같은 상품이다.
  const inKeys = { $in: [...keys, new RegExp(`^${featureKey.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:`)] };
  const find = (Model, filter, fields) => Model.find(filter).select(fields).lean();
  const [entitlements, claims, payments, history, ledger, executions, deferred, user] = await Promise.all([
    find(models.ContentEntitlement, { userId, $or: [{ featureKey: inKeys }, { contentKey: inKeys }] }, "featureKey contentKey unlockedAt grantedAt createdAt"),
    find(models.BirthScopeLegacyClaim, { userId, $or: [{ featureKey: inKeys }, { contentKey: inKeys }] }, "featureKey contentKey"),
    // 결제창만 열었다 닫은 주문(cancelled, paidAt 없음)은 구매가 아니다. 환불한 구매는 paidAt 이 남는다.
    // 아주 옛 주문은 상품 키가 가격 스냅샷에만 있다(worker/routes/access.js 가 그 주문으로 해금 행을 되살린다).
    find(models.Payment, { userId, status: { $nin: NOT_PURCHASED }, $nor: [{ status: "cancelled", paidAt: null }], $or: ["featureKey", "productId", "pricingSnapshot.featureKey", "pricingSnapshot.contentKey", "pricingSnapshot.contentId"].map((path) => ({ [path]: inKeys })) },
      "featureKey productId pricingSnapshot.featureKey pricingSnapshot.contentKey pricingSnapshot.contentId paidAt createdAt"),
    find(models.PointHistory, { userId, kind: "deduct", $or: [{ featureKey: inKeys }, { "metadata.featureKey": inKeys }] }, "featureKey metadata.featureKey createdAt"),
    find(models.MonthlyCreditLedger, { userId, type: "MONTHLY_CREDIT_SPEND", $or: [{ serviceKey: inKeys }, { "metadata.featureKey": inKeys }] }, "serviceKey metadata.featureKey createdAt"),
    find(models.ServiceExecutionTransaction, { userId, featureKey: inKeys }, "featureKey createdAt"),
    // 이용권으로 연 회당 상품(숙요 전생·VVIP 통합서)은 여기에만 남는다(worker/routes/billing.js createDeferredUsageGrant).
    find(models.PaidExecutionRecord, { userId, featureId: inKeys }, "featureId createdAt"),
    models.User.findById(userId).select("unlockedFeatures paidFeatures recentConsumeRequestIds").lean(),
  ]);
  // 계정 배열과 최근 소비 표식에는 시각이 없는데, 새 구매도 여기에 함께 적힌다(worker/payments/entitlements.js markUserFeatureUnlocked,
  // worker/payments/passes.js consumePassCoverage). 같은 키의 시각 있는 구매 기록이 있으면 그 시각을 따르고, 없을 때만 언제 샀는지 모르는 구매로 본다.
  // 실행 기록(executions)은 사지 않고 무료로 열어도 남으므로 구매 시각의 근거로 쓰지 않는다.
  const dated = new Set([entitlements, claims, payments, history, ledger, deferred].flat().flatMap(recordKeys));
  const marks = [...(user?.unlockedFeatures || []), ...(user?.paidFeatures || [])].map(String).filter((key) => keys.includes(key));
  for (const id of user?.recentConsumeRequestIds || []) marks.push(...keys.filter((key) => String(id).includes(key)).sort((a, b) => b.length - a.length).slice(0, 1));
  return [
    ...entitlements.map((doc) => earliest(doc, ["unlockedAt", "grantedAt", "createdAt"])),
    // 출생 기반 전환(2026-10) 전의 구매만 이 컬렉션에 있다(scripts/migrations/20261010-birth-scope-unlocks.mjs). 행의 시각과 무관하게 옛 구매다.
    ...claims.map(() => null),
    ...payments.map((doc) => earliest(doc, doc.paidAt ? ["paidAt"] : ["createdAt"])),
    ...[...history, ...ledger, ...executions, ...deferred].map((doc) => earliest(doc, ["createdAt"])),
    ...marks.filter((key) => !dated.has(plainKey(key))).map(() => null),
  ];
}

/**
 * 이 사람이 볼 판 번호. 계산을 새로 바꾼 상품은 이 값으로 새 계산과 옛 계산을 가른다(예: edition >= 2 이면 새 계산).
 * 구매 기록이 하나도 없을 때: 지금 무료로 여는 상품이면 산 적이 없는 사람이라 가장 새 판, 파는 상품이면 산 기록을 못 찾은 것이라 1판.
 * @param {Request} request
 * @param {object} env
 * @param {string} featureKey
 * @param {{ auth?: { userId?: string } | null }} [options] auth 라우트가 이미 확인한 사용자(있으면 다시 인증하지 않는다)
 * @returns {Promise<number>}
 */
export async function resolveReadingEdition(request, env, featureKey, { auth = null } = {}) {
  if (!isEditionedReading(featureKey)) return LEGACY_READING_EDITION;
  const neverBought = isFreeFortuneFeatureKey(featureKey) ? CURRENT_READING_EDITION : LEGACY_READING_EDITION;
  if (!auth?.userId && !hasCredentials(request)) return neverBought;
  let timer;
  try {
    return await Promise.race([
      (async () => {
        const user = auth?.userId ? auth : await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
        // 로그인 흔적이 있는데 누구인지 모르면 산 사람일 수 있다.
        if (!user?.userId) return LEGACY_READING_EDITION;
        const times = await purchaseTimes(env, String(user.userId), featureKey);
        return times.length ? decideReadingEdition(times) : neverBought;
      })(),
      new Promise((resolve) => { timer = setTimeout(() => resolve(LEGACY_READING_EDITION), LOOKUP_TIMEOUT_MS); }),
    ]);
  } catch (error) {
    console.warn("[reading-edition] lookup failed, serving the original copy", String(error?.message || error).slice(0, 160));
    return LEGACY_READING_EDITION;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 저장본 없이 다시 그리는 숙요 상품의 본명숙 산출법. 월숙표를 켠 뒤 그 판(3판)부터 산 사람에게만 월숙표를 주고,
 * 그 전에 산 사람의 숙은 산 때의 방식(달 황경)으로 남긴다.
 * @returns {Promise<string|null>} calculateSukuyoForMoment 의 options.mansionRule 값
 */
export async function editionMansionRule(request, env, featureKey, { auth = null } = {}) {
  const rule = selectNatalMansionRule(env, featureKey);
  return rule && (await resolveReadingEdition(request, env, featureKey, { auth })) >= LUNAR_MANSION_EDITION ? rule : null;
}

/**
 * 판과 본명숙 산출법을 한 번의 조회로 함께 정한다. 판으로 계산까지 가르는 숙요 상품(전생 리딩·연간운 4판)이
 * 같은 판으로 숙을 세고 글을 고르게 한다. 산출법 규칙은 editionMansionRule 과 같다.
 * @returns {Promise<{ edition: number, mansionRule: string|null }>}
 */
export async function editionWithMansionRule(request, env, featureKey, { auth = null } = {}) {
  const edition = await resolveReadingEdition(request, env, featureKey, { auth });
  const rule = selectNatalMansionRule(env, featureKey);
  return { edition, mansionRule: rule && edition >= LUNAR_MANSION_EDITION ? rule : null };
}

/**
 * 계산까지 판으로 가르는 상품. 판을 한 번 정해 render(판)에 넘기고, 한국어면 그 판의 문구도 입힌다.
 * 조회가 실패하면 판은 1이라 옛 계산·옛 글이다(resolveReadingEdition).
 * @param {(edition: number) => any} render
 * @param {{ auth?: { userId?: string } | null, lang?: string }} [options]
 */
export async function renderInEdition(request, env, featureKey, render, { auth = null, lang = "ko" } = {}) {
  const edition = await resolveReadingEdition(request, env, featureKey, { auth });
  const value = render(edition);
  return /^ko\b/i.test(lang || "ko") ? readingInEdition(featureKey, value, edition) : value;
}

/**
 * 렌더러가 만든 글(1판)을 이 사람의 판으로 내보낸다. 한국어가 아니거나 새 문구가 없는 상품은 조회 없이 그대로 돌려준다.
 * @param {{ auth?: { userId?: string } | null, lang?: string }} [options]
 */
export async function withReadingEdition(request, env, featureKey, value, { auth = null, lang = "ko" } = {}) {
  if (!/^ko\b/i.test(lang || "ko") || !readingCopy(featureKey)) return value;
  return readingInEdition(featureKey, value, await resolveReadingEdition(request, env, featureKey, { auth }));
}
