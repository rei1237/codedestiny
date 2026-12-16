// 이 사람이 이 상품의 어느 문구 판을 볼지 정한다(판 설명은 lib/consultation/reading-edition.mjs).
// 읽기 전용이다. 접근 판정·가격·차감과 무관하고, 실패는 전부 옛 판(1)으로 돌린다 — 옛 글을 산 사람에게 새 글을 내보내지 않는다.
import { CURRENT_READING_EDITION, LEGACY_READING_EDITION, decideReadingEdition, isEditionedReading, readingEvidenceKeys } from "../../lib/consultation/reading-edition.mjs";
import { getOptionalUserFromRequest } from "./auth.js";
import { connectDb } from "./db.js";
import { applyReadingCopy, hasReadingCopy } from "./reading-edition-copy.js";
// 네임스페이스 import — models.js 를 부분 목으로 대역하는 테스트에서 링크가 깨지지 않게 한다.
import * as models from "./models.js";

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

async function purchaseTimes(env, userId, featureKey) {
  await connectDb(env);
  const keys = readingEvidenceKeys(featureKey);
  // 연도 접미사(sukyo_yearly_fortune_unlock:2027)가 붙은 행도 같은 상품이다.
  const inKeys = { $in: [...keys, new RegExp(`^${featureKey.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:`)] };
  const find = (Model, filter, fields) => Model.find(filter).select(fields).lean();
  const [entitlements, claims, payments, history, ledger, executions, deferred, user] = await Promise.all([
    find(models.ContentEntitlement, { userId, $or: [{ featureKey: inKeys }, { contentKey: inKeys }] }, "unlockedAt grantedAt createdAt"),
    find(models.BirthScopeLegacyClaim, { userId, $or: [{ featureKey: inKeys }, { contentKey: inKeys }] }, "paidAt createdAt"),
    find(models.Payment, { userId, status: { $nin: NOT_PURCHASED }, $or: [{ featureKey: inKeys }, { productId: inKeys }] }, "paidAt createdAt"),
    find(models.PointHistory, { userId, kind: "deduct", $or: [{ featureKey: inKeys }, { "metadata.featureKey": inKeys }] }, "createdAt"),
    find(models.MonthlyCreditLedger, { userId, type: "MONTHLY_CREDIT_SPEND", $or: [{ serviceKey: inKeys }, { "metadata.featureKey": inKeys }] }, "createdAt"),
    find(models.ServiceExecutionTransaction, { userId, featureKey: inKeys }, "createdAt"),
    // 이용권으로 연 회당 상품(숙요 전생·VVIP 통합서)은 여기에만 남는다(worker/routes/billing.js createDeferredUsageGrant).
    find(models.PaidExecutionRecord, { userId, featureId: inKeys }, "createdAt"),
    models.User.findById(userId).select("unlockedFeatures paidFeatures recentConsumeRequestIds").lean(),
  ]);
  const owned = [...(user?.unlockedFeatures || []), ...(user?.paidFeatures || [])].some((key) => keys.includes(String(key)));
  const consumed = (user?.recentConsumeRequestIds || []).some((id) => keys.some((key) => String(id).includes(key)));
  return [
    ...entitlements.map((doc) => earliest(doc, ["unlockedAt", "grantedAt", "createdAt"])),
    ...[...claims, ...payments].map((doc) => earliest(doc, ["paidAt", "createdAt"])),
    ...[...history, ...ledger, ...executions, ...deferred].map((doc) => earliest(doc, ["createdAt"])),
    ...(owned || consumed ? [null] : []),
  ];
}

/**
 * @param {Request} request
 * @param {object} env
 * @param {string} featureKey
 * @param {{ auth?: { userId?: string } | null, requirePurchase?: boolean }} [options]
 *   auth 라우트가 이미 확인한 사용자(있으면 다시 인증하지 않는다) · requirePurchase 구매 기록이 있을 때만 새 판을 준다
 * @returns {Promise<1|2>}
 */
export async function resolveReadingEdition(request, env, featureKey, { auth = null, requirePurchase = false } = {}) {
  if (!isEditionedReading(featureKey)) return LEGACY_READING_EDITION;
  if (!auth?.userId && !hasCredentials(request)) return requirePurchase ? LEGACY_READING_EDITION : CURRENT_READING_EDITION;
  let timer;
  try {
    return await Promise.race([
      (async () => {
        const user = auth?.userId ? auth : await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
        // 로그인 흔적이 있는데 누구인지 모르면 산 사람일 수 있다.
        if (!user?.userId) return LEGACY_READING_EDITION;
        const times = await purchaseTimes(env, String(user.userId), featureKey);
        return requirePurchase && !times.length ? LEGACY_READING_EDITION : decideReadingEdition(times);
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
 * 렌더러가 만든 글(1판)을 이 사람의 판으로 내보낸다. 한국어가 아니거나 2판 문구가 없는 상품은 조회 없이 그대로 돌려준다.
 * @param {{ auth?: { userId?: string } | null, lang?: string }} [options]
 */
export async function withReadingEdition(request, env, featureKey, value, { auth = null, lang = "ko" } = {}) {
  if (!/^ko\b/i.test(lang || "ko") || !hasReadingCopy(featureKey)) return value;
  if (await resolveReadingEdition(request, env, featureKey, { auth }) < CURRENT_READING_EDITION) return value;
  try {
    return applyReadingCopy(featureKey, value);
  } catch (error) {
    console.error("[reading-edition] copy failed, serving the original copy", String(error?.message || error).slice(0, 160));
    return value;
  }
}
