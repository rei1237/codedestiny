import { GuardianFortuneSharedSnapshot } from "./models.js";
import {
  getDefaultCta,
  getTopicCtas,
  isAllowedCta,
} from "./guardian-fortune-runtime-contract.js";
import {
  base64UrlToString,
  createShareId,
  hasSensitiveText,
  isRecord,
  sanitizeShareText as asString,
  signaturesMatch,
  signShareTokenBody,
  stringToBase64Url,
  toIso,
} from "./share-snapshot-core.js";
import { getCatalogItem } from "../../lib/catalog/product-catalog.mjs";
import koCatalog from "../../public/i18n/ko/catalog.json" with { type: "json" };

export const GUARDIAN_FORTUNE_SHARE_TOKEN_VERSION = 1;
export const GUARDIAN_FORTUNE_SHARE_TOKEN_TTL_MS = 10 * 60 * 1000;
export const GUARDIAN_FORTUNE_SHARE_TTL_MS = 90 * 24 * 60 * 60 * 1000;
export const GUARDIAN_FORTUNE_SHARE_ID_PREFIX = "gf_";

const SHARE_ID_PATTERN = /^gf_[A-Za-z0-9_-]{24,80}$/;
const SHARE_RESULT_TEXT_LIMITS = Object.freeze({
  title: 160,
  openingLine: 1200,
  innerState: 2400,
  coreReading: 3200,
  topicAdvice: 3200,
  cautionPattern: 1800,
  luckyAction: 1400,
  shareText: 320,
  ctaReason: 1000,
});
const SHARE_RESULT_FIELDS = Object.freeze([
  "title",
  "openingLine",
  "innerState",
  "coreReading",
  "topicAdvice",
  "cautionPattern",
  "luckyAction",
  "premiumCta",
  "shareText",
]);
const VALID_MODES = new Set(["yeoni", "neo"]);
const VALID_TOPICS = new Set(["daily", "love", "money_work", "relationship", "mind", "decision"]);
// 서명 오류 코드는 그대로 둔다 — 라우트의 오류 매핑이 이 접두사에 붙어 있다.
const signTokenBody = (body, secret) =>
  signShareTokenBody(body, secret, { cryptoErrorCode: "GUARDIAN_FORTUNE_SHARE_CRYPTO_UNAVAILABLE" });

function getShareSecret(env = {}) {
  return String(env.GUARDIAN_FORTUNE_SHARE_SECRET || "").trim();
}

export function isGuardianFortuneShareEnabled(env = {}) {
  return String(env.ENABLE_GUARDIAN_FORTUNE_SHARE || "").toLowerCase() === "true";
}

export function isValidGuardianFortuneShareId(shareId) {
  return SHARE_ID_PATTERN.test(String(shareId || ""));
}

export function createGuardianFortuneShareId() {
  return createShareId(GUARDIAN_FORTUNE_SHARE_ID_PREFIX);
}

function projectPremiumCta(topic, cta) {
  const candidates = getTopicCtas(topic);
  const selected = isAllowedCta(topic, cta)
    ? candidates.find((candidate) => candidate.ctaKey === cta.ctaKey && candidate.targetPath === cta.targetPath)
    : getDefaultCta(topic);
  if (!selected) return undefined;
  return {
    ctaKey: String(selected.ctaKey),
    label: asString(selected.label, 120),
    targetPath: String(selected.targetPath),
    reason: asString(cta?.reason, SHARE_RESULT_TEXT_LIMITS.ctaReason),
  };
}

export function projectGuardianFortuneShareResult(result, { topic } = {}) {
  if (!isRecord(result) || !VALID_TOPICS.has(String(topic || ""))) return null;
  const projected = {
    title: asString(result.title, SHARE_RESULT_TEXT_LIMITS.title),
    openingLine: asString(result.openingLine, SHARE_RESULT_TEXT_LIMITS.openingLine),
    innerState: asString(result.innerState, SHARE_RESULT_TEXT_LIMITS.innerState),
    coreReading: asString(result.coreReading, SHARE_RESULT_TEXT_LIMITS.coreReading),
    topicAdvice: asString(result.topicAdvice, SHARE_RESULT_TEXT_LIMITS.topicAdvice),
    cautionPattern: asString(result.cautionPattern, SHARE_RESULT_TEXT_LIMITS.cautionPattern),
    luckyAction: asString(result.luckyAction, SHARE_RESULT_TEXT_LIMITS.luckyAction),
    premiumCta: projectPremiumCta(topic, result.premiumCta),
    shareText: asString(result.shareText, SHARE_RESULT_TEXT_LIMITS.shareText),
  };
  if (hasSensitiveText(JSON.stringify(projected))) return null;
  if (SHARE_RESULT_FIELDS.some((field) => field !== "premiumCta" && !projected[field])) return null;
  return projected;
}

export async function createGuardianFortuneShareDraftToken({
  env = {},
  requestId,
  mode,
  topic,
  locale = "ko-KR",
  result,
  now = new Date(),
} = {}) {
  const secret = getShareSecret(env);
  if (!isGuardianFortuneShareEnabled(env) || !secret || !String(requestId || "").trim()) return undefined;
  if (!VALID_MODES.has(String(mode || "")) || !VALID_TOPICS.has(String(topic || ""))) return undefined;
  const shareSafeResult = projectGuardianFortuneShareResult(result, { topic });
  if (!shareSafeResult) return undefined;
  const issuedAt = new Date(now).getTime();
  const expiresAt = issuedAt + GUARDIAN_FORTUNE_SHARE_TOKEN_TTL_MS;
  const payload = {
    version: GUARDIAN_FORTUNE_SHARE_TOKEN_VERSION,
    requestId: String(requestId).slice(0, 120),
    mode: String(mode),
    topic: String(topic),
    locale: String(locale || "ko-KR"),
    result: shareSafeResult,
    issuedAt,
    expiresAt,
  };
  const body = stringToBase64Url(JSON.stringify(payload));
  const signature = await signTokenBody(body, secret);
  return `${body}.${signature}`;
}

export async function verifyGuardianFortuneShareDraftToken(token, { env = {}, now = new Date() } = {}) {
  const secret = getShareSecret(env);
  const parts = String(token || "").split(".");
  if (!secret || parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false, errorCode: "GUARDIAN_FORTUNE_SHARE_TOKEN_INVALID" };
  try {
    const expected = await signTokenBody(parts[0], secret);
    if (!(await signaturesMatch(expected, parts[1]))) return { ok: false, errorCode: "GUARDIAN_FORTUNE_SHARE_TOKEN_INVALID" };
    const payload = JSON.parse(base64UrlToString(parts[0]));
    if (payload.version !== GUARDIAN_FORTUNE_SHARE_TOKEN_VERSION) throw new Error("version");
    if (!VALID_MODES.has(payload.mode) || !VALID_TOPICS.has(payload.topic)) throw new Error("scope");
    if (!Number.isFinite(payload.expiresAt) || payload.expiresAt <= new Date(now).getTime()) {
      return { ok: false, errorCode: "GUARDIAN_FORTUNE_SHARE_TOKEN_EXPIRED" };
    }
    const result = projectGuardianFortuneShareResult(payload.result, { topic: payload.topic });
    if (!result) throw new Error("result");
    return { ok: true, payload: { version: payload.version, requestId: String(payload.requestId || "").slice(0, 120), mode: payload.mode, topic: payload.topic, locale: String(payload.locale || "ko-KR"), result, issuedAt: payload.issuedAt, expiresAt: payload.expiresAt } };
  } catch {
    return { ok: false, errorCode: "GUARDIAN_FORTUNE_SHARE_TOKEN_INVALID" };
  }
}

export function toPublicGuardianFortuneSnapshot(record) {
  if (!record) return null;
  const value = typeof record.toObject === "function" ? record.toObject() : record;
  if (value.kind === PAID_RESULT_SHARE_KIND) return toPublicPaidResultSnapshot(value);
  return {
    shareId: String(value.shareId),
    mode: String(value.mode),
    topic: String(value.topic),
    title: String(value.title),
    openingLine: String(value.openingLine),
    innerState: String(value.innerState),
    coreReading: String(value.coreReading),
    topicAdvice: String(value.topicAdvice),
    cautionPattern: String(value.cautionPattern),
    luckyAction: String(value.luckyAction),
    ...(value.premiumCta ? { premiumCta: { ...value.premiumCta } } : {}),
    shareText: String(value.shareText),
    createdAt: toIso(value.createdAt),
    ...(value.expiresAt ? { expiresAt: toIso(value.expiresAt) } : {}),
    locale: String(value.locale || "ko-KR"),
  };
}

export function buildGuardianFortuneShareUrl({ shareId, requestUrl, env = {} } = {}) {
  const configuredOrigin = String(env.PUBLIC_SITE_URL || env.SITE_URL || "").trim().replace(/\/+$/, "");
  const origin = configuredOrigin || new URL(requestUrl).origin;
  return `${origin}/fortune/share/?shareId=${encodeURIComponent(String(shareId))}`;
}

export async function createGuardianFortuneShareSnapshot({ draft, requestUrl, env = {}, now = new Date(), model = GuardianFortuneSharedSnapshot } = {}) {
  if (!draft?.requestId || !model) throw new Error("GUARDIAN_FORTUNE_SHARE_STORAGE_UNAVAILABLE");
  const existing = await model.findOne({ sourceRequestId: draft.requestId, status: "active" }).lean();
  const existingExpiry = existing?.expiresAt ? new Date(existing.expiresAt).getTime() : 0;
  if (existing && existingExpiry > new Date(now).getTime()) {
    return { snapshot: toPublicGuardianFortuneSnapshot(existing), shareUrl: buildGuardianFortuneShareUrl({ shareId: existing.shareId, requestUrl, env }), reused: true };
  }

  const createdAt = new Date(now);
  const expiresAt = new Date(createdAt.getTime() + GUARDIAN_FORTUNE_SHARE_TTL_MS);
  const safeResult = projectGuardianFortuneShareResult(draft.result, { topic: draft.topic });
  if (!safeResult) throw new Error("GUARDIAN_FORTUNE_SHARE_RESULT_INVALID");
  const base = { mode: draft.mode, topic: draft.topic, ...safeResult, locale: draft.locale || "ko-KR", createdAt, expiresAt, status: "active", sourceRequestId: draft.requestId };

  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const record = await model.create({ shareId: createGuardianFortuneShareId(), ...base });
      const snapshot = toPublicGuardianFortuneSnapshot(record);
      return { snapshot, shareUrl: buildGuardianFortuneShareUrl({ shareId: snapshot.shareId, requestUrl, env }), reused: false };
    } catch (error) {
      lastError = error;
      if (error?.code !== 11000) throw error;
    }
  }
  throw lastError || new Error("GUARDIAN_FORTUNE_SHARE_ID_COLLISION");
}

export async function findPublicGuardianFortuneSnapshot({ shareId, now = new Date(), model = GuardianFortuneSharedSnapshot } = {}) {
  if (!isValidGuardianFortuneShareId(shareId) || !model) return null;
  const record = await model.findOne({ shareId: String(shareId), status: "active" }).lean();
  if (!record || (record.expiresAt && new Date(record.expiresAt).getTime() <= new Date(now).getTime())) return null;
  return toPublicGuardianFortuneSnapshot(record);
}

export const GUARDIAN_FORTUNE_SHARE_RESULT_FIELDS = SHARE_RESULT_FIELDS;

// ─── 유료 결과 공유(FLOW_V2 STEP 7c) ─────────────────────────────────────────────
// 같은 gf_ 컬렉션·공개 페이지(/fortune/share/?shareId=)·OG 카드를 쓴다. 가디언과 달리 결과가 이 요청에서
// 서버 생성되지 않으므로 서명 초안 토큰이 없다. 대신 (1) 로그인한 생성자만, (2) 상품명은 서버 카탈로그에서,
// (3) 요약 한 줄 + 부분 발췌 한 개만, (4) 이름·생년월일 문자열 제거 뒤 민감 문자열 검사를 통과해야 저장한다.
// 생성자는 ownerUserId 로 남겨 본인만 해제(revoke)할 수 있다. 공개 읽기로는 ownerUserId 를 내보내지 않는다.
export const PAID_RESULT_SHARE_KIND = "paid_result";
const PAID_SHARE_LINK_PATTERN = /(?:https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|kr|co|io|me|ly|link|xyz|site|shop)\b)/i;
const PAID_SHARE_LIMITS = Object.freeze({ summary: 160, excerptHeading: 40, excerptBody: 300, redactTerms: 6 });
const CATALOG_TITLES = koCatalog?.catalog?.items || {};
// 생년월일·태어난 시각처럼 보이는 문자열. 지우고 공백만 정리한다(추측해 바꾸지 않는다).
const BIRTH_PATTERNS = Object.freeze([
  /(?:19|20)\d{2}\s*(?:년|[./-])\s*\d{1,2}\s*(?:월|[./-])\s*\d{1,2}\s*일?(?:\s*생)?/g,
  /(?:오전|오후)?\s*\d{1,2}\s*시\s*\d{1,2}\s*분(?:\s*생)?/g,
  /(?:19|20)\d{2}\s*년\s*생/g,
]);

function truncateShareText(value, limit) {
  const text = asString(value, 4000).replace(/\s+/g, " ").trim();
  const chars = Array.from(text);
  if (chars.length <= limit) return text;
  return `${chars.slice(0, limit - 1).join("").replace(/\s+$/, "")}…`;
}

function redactShareText(value, terms) {
  let text = asString(value, 4000);
  for (const term of terms) text = text.split(term).join("○○");
  for (const pattern of BIRTH_PATTERNS) text = text.replace(pattern, " ");
  return text.replace(/[ \t]{2,}/g, " ").trim();
}

function normalizeRedactTerms(terms) {
  if (!Array.isArray(terms)) return [];
  const seen = new Set();
  for (const term of terms.slice(0, PAID_SHARE_LIMITS.redactTerms)) {
    const value = asString(term, 40).trim();
    // 한 글자 이름은 본문 단어를 망가뜨리므로 지우지 않는다(2~20자만).
    if (Array.from(value).length >= 2 && Array.from(value).length <= 20) seen.add(value);
  }
  return [...seen].sort((a, b) => b.length - a.length);
}

export function paidResultProductName(catalogId) {
  const item = getCatalogItem(catalogId);
  if (!item) return "";
  return asString(CATALOG_TITLES[item.id]?.title || "", 80);
}

/** 클라이언트가 올린 요약·발췌를 공개 가능한 모양으로 줄인다. 저장할 수 없으면 null. */
export function projectPaidResultShare(input) {
  if (!isRecord(input)) return null;
  const catalogId = String(input.catalogId || "");
  const productName = paidResultProductName(catalogId);
  if (!productName) return null;
  const terms = normalizeRedactTerms(input.redactTerms);
  const summary = truncateShareText(redactShareText(input.summary, terms), PAID_SHARE_LIMITS.summary);
  if (!summary) return null;
  const excerptInput = isRecord(input.excerpt) ? input.excerpt : null;
  const excerptBody = excerptInput ? truncateShareText(redactShareText(excerptInput.body, terms), PAID_SHARE_LIMITS.excerptBody) : "";
  const excerptHeading = excerptBody ? truncateShareText(redactShareText(excerptInput.heading, terms), PAID_SHARE_LIMITS.excerptHeading) : "";
  const projected = { catalogId, productName, title: productName, summary, excerptHeading, excerptBody, shareText: summary };
  if (hasSensitiveText(JSON.stringify(projected))) return null;
  // 유료 결과 공유는 사용자가 보낸 글을 우리 도메인에 싣는다. 링크가 섞이면 피싱 발판이 되므로 거부한다(fail-closed).
  if (PAID_SHARE_LINK_PATTERN.test(JSON.stringify(projected))) return null;
  return projected;
}

function toPublicPaidResultSnapshot(value) {
  return {
    shareId: String(value.shareId),
    kind: PAID_RESULT_SHARE_KIND,
    catalogId: String(value.catalogId || ""),
    productName: String(value.productName || ""),
    title: String(value.title || ""),
    summary: String(value.summary || ""),
    ...(value.excerptBody ? { excerpt: { heading: String(value.excerptHeading || ""), body: String(value.excerptBody) } } : {}),
    shareText: String(value.shareText || ""),
    createdAt: toIso(value.createdAt),
    ...(value.expiresAt ? { expiresAt: toIso(value.expiresAt) } : {}),
    locale: String(value.locale || "ko-KR"),
  };
}

async function paidShareSourceKey(userId, projected) {
  const bytes = new TextEncoder().encode(JSON.stringify([String(userId), projected.catalogId, projected.summary, projected.excerptHeading, projected.excerptBody]));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return `pr_${Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

export async function createPaidResultShareSnapshot({ userId, input, requestUrl, env = {}, now = new Date(), model = GuardianFortuneSharedSnapshot } = {}) {
  if (!String(userId || "").trim() || !model) throw new Error("GUARDIAN_FORTUNE_SHARE_STORAGE_UNAVAILABLE");
  const projected = projectPaidResultShare(input);
  if (!projected) throw new Error("PAID_RESULT_SHARE_INVALID");
  const ownerUserId = String(userId);
  const sourceRequestId = await paidShareSourceKey(ownerUserId, projected);
  const existing = await model.findOne({ sourceRequestId, status: "active" }).lean();
  if (existing && existing.ownerUserId === ownerUserId && new Date(existing.expiresAt).getTime() > new Date(now).getTime()) {
    return { snapshot: toPublicGuardianFortuneSnapshot(existing), shareUrl: buildGuardianFortuneShareUrl({ shareId: existing.shareId, requestUrl, env }), reused: true };
  }
  const createdAt = new Date(now);
  const expiresAt = new Date(createdAt.getTime() + GUARDIAN_FORTUNE_SHARE_TTL_MS);
  const base = { kind: PAID_RESULT_SHARE_KIND, ...projected, ownerUserId, locale: "ko-KR", createdAt, expiresAt, status: "active", sourceRequestId };
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const record = await model.create({ shareId: createGuardianFortuneShareId(), ...base });
      const snapshot = toPublicGuardianFortuneSnapshot(record);
      return { snapshot, shareUrl: buildGuardianFortuneShareUrl({ shareId: snapshot.shareId, requestUrl, env }), reused: false };
    } catch (error) {
      lastError = error;
      if (error?.code !== 11000) throw error;
    }
  }
  throw lastError || new Error("GUARDIAN_FORTUNE_SHARE_ID_COLLISION");
}

/**
 * 생성자 본인만 해제한다. 다른 사람·없는 링크는 같은 false(존재 여부를 흘리지 않는다).
 * sourceRequestId 를 지워 같은 내용을 다시 공유하면 새 링크가 생기게 한다.
 */
export async function revokeGuardianFortuneShare({ shareId, userId, now = new Date(), model = GuardianFortuneSharedSnapshot } = {}) {
  if (!isValidGuardianFortuneShareId(shareId) || !String(userId || "").trim() || !model) return false;
  const result = await model.updateOne(
    { shareId: String(shareId), ownerUserId: String(userId) },
    { $set: { status: "revoked", revokedAt: new Date(now) }, $unset: { sourceRequestId: 1 } },
  );
  return Number(result?.matchedCount || 0) > 0;
}

/** 공개 읽기가 null 일 때만 부른다 — 해제된 링크면 "공유가 해제됐어요" 상태(410)를 돌려주기 위해. */
export async function isRevokedGuardianFortuneShare({ shareId, model = GuardianFortuneSharedSnapshot } = {}) {
  if (!isValidGuardianFortuneShareId(shareId) || !model) return false;
  const record = await model.findOne({ shareId: String(shareId), status: "revoked" }).lean();
  return Boolean(record);
}
