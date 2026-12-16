// POST /api/reading-edition — 브라우저가 그리는 영구 해제 상품(사주 수호령·테토에겐·자미 생애 연간·베다 기본)의 글을 이 사람의 판으로 돌려준다.
// 글을 여는 길이 아니다: 화면이 이미 그린 글만 받아 같은 개수로 돌려주고, 접근·가격·차감은 건드리지 않는다.
// 실패하면 화면은 그려 둔 옛 글을 그대로 쓴다(js/core/reading-edition.mjs).
import { CURRENT_READING_EDITION, LEGACY_READING_EDITION } from "../../lib/consultation/reading-edition.mjs";
import { isFreeFortuneFeatureKey } from "../../lib/payment/free-fortune-policy.mjs";
import { applyReadingCopy, hasReadingCopy } from "../lib/reading-edition-copy.js";
import { resolveReadingEdition } from "../lib/reading-edition.js";
import { HttpError, json, methodNotAllowed, readJson } from "../lib/http.js";

export const BROWSER_READINGS = Object.freeze(["saju-guardian-unlock", "tetogen_deep_report", "ziwei_life_yearly_flow", "vedic_basic_reading"]);
const MAX_TEXTS = 1500;
const MAX_CHARS = 60_000;
// 문장 정규식은 글 길이에 따라 크게 느려진다. 화면의 글 한 칸은 수백 자다.
const MAX_TEXT_CHARS = 2_000;
const reply = (body, status = 200) => json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function handleReadingEdition(request, env = {}) {
  if (request.method !== "POST") return methodNotAllowed();
  try {
    const body = await readJson(request);
    const featureKey = String(body?.featureKey || "");
    const texts = Array.isArray(body?.texts) ? body.texts : [];
    if (!BROWSER_READINGS.includes(featureKey)) return reply({ ok: false, code: "READING_EDITION_INVALID_FEATURE" }, 400);
    if (!texts.length || texts.length > MAX_TEXTS || texts.some((text) => typeof text !== "string" || text.length > MAX_TEXT_CHARS) || texts.join("").length > MAX_CHARS) {
      return reply({ ok: false, code: "READING_EDITION_INVALID_TEXTS" }, 400);
    }
    // 무료 공개가 끝난 상품은 구매 기록이 있어야 새 문구를 준다 — 옛 글은 공개 스크립트에 있으므로 확인 없이 바꿔 주면 새 문구가 샌다.
    const edition = hasReadingCopy(featureKey)
      ? await resolveReadingEdition(request, env, featureKey, { requirePurchase: !isFreeFortuneFeatureKey(featureKey) }) : LEGACY_READING_EDITION;
    if (edition < CURRENT_READING_EDITION) return reply({ ok: true, featureKey, edition });
    return reply({ ok: true, featureKey, edition, texts: applyReadingCopy(featureKey, texts) });
  } catch (error) {
    if (error instanceof HttpError) return reply({ ok: false, code: error.payload?.code || "BAD_REQUEST" }, error.status);
    console.error("[reading-edition]", String(error?.message || error).slice(0, 200));
    return reply({ ok: false, code: "TEMPORARY_UNAVAILABLE", retryable: true }, 503);
  }
}
