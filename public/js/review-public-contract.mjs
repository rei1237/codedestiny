const LEGACY_AUTHOR_VERSION = "masked-email-day-pillar-v1";
export const REVIEW_AUTHOR_CONSENT_VERSION = "masked-email-domain-day-pillar-v2";
export const ANONYMOUS_REVIEW_AUTHOR = "익명의 운세손님";
export const REVIEW_SERVICE_LABELS = Object.freeze({ggulggul: "꿀꿀 운세", yeongnyangi: "영냥이"});
// 2026-12-05 결정 2: 공개 후기가 이 수보다 적으면 평균·개수를 강조하지 않고 후기 본문만 보인다.
// 데이터가 늘어 이 수에 닿으면 원래 표시(평균·개수)로 돌아간다. 홈 후기·결정 지점 후기·/reviews/ 가 같은 기준을 쓴다.
export const REVIEW_SUMMARY_MIN_COUNT = 10;

export function maskReviewEmail(value, showDomain = true) {
  const email = String(value || "").trim();
  const match = /^([^\s@]+)@([^\s@]+\.[^\s@]+)$/.exec(email);
  if (!match || /[<>,;:"\\]/.test(email) || !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:[a-z]{2,}|xn--[a-z0-9-]+)$/i.test(match[2]) || /\.(local|invalid)$/i.test(match[2])) return "";
  const local = Array.from(match[1]);
  const prefix = local.length > 2 ? local.slice(0, 2).join("") : local.length === 2 ? local[0] : "";
  return prefix + "***@" + (showDomain ? match[2].toLowerCase() : "***");
}

export function reviewDayPillarLabel(value) {
  const chars = Array.from(String(value || ""));
  const stem = Array.from("甲乙丙丁戊己庚辛壬癸").indexOf(chars[0]);
  const branch = Array.from("子丑寅卯辰巳午未申酉戌亥").indexOf(chars[1]);
  if (chars.length !== 2 || stem < 0 || branch < 0 || stem % 2 !== branch % 2) return "";
  return "갑을병정무기경신임계"[stem] + "자축인묘진사오미신유술해"[branch] + "일주";
}

export function publicReviewAuthor(doc, accountMask) {
  const author = doc?.publicAuthor;
  const consented = doc?.publicConsent === true && author?.consentVersion === REVIEW_AUTHOR_CONSENT_VERSION;
  const eligible = doc?.publicConsent !== false && !doc?.privacyHold && !doc?.createdByAdmin;
  const pillarConsent = consented || (doc?.publicConsent === true && author?.consentVersion === LEGACY_AUTHOR_VERSION);
  const mask = accountMask === undefined ? (pillarConsent ? author.maskedEmail : "") : accountMask;
  let authorName = ANONYMOUS_REVIEW_AUTHOR;
  if (eligible && typeof mask === "string" && /^[^\s@*]{0,2}\*{3}@/u.test(mask)) {
    const legacyMask = mask.split("@")[0] + "@***";
    if (mask === legacyMask) authorName = mask;
    else if (mask === mask.trim() && maskReviewEmail(mask)) authorName = consented ? mask : legacyMask;
  }
  return {
    authorName,
    dayPillar: eligible && pillarConsent && reviewDayPillarLabel(author?.dayPillar) ? author.dayPillar : "",
  };
}

export function reviewPublicationState(doc) {
  if (doc?.privacyHold) return "privacy_hold";
  if (doc?.publicConsent === false) return "consent_required";
  return doc?.status === "approved" ? "published" : "not_published";
}

// 후기 카드 상품 그림은 3:2 소개 그림의 -320 변형이다. 같은 이름의 -640 이 있어 크게 보여 줄 때 함께 건넨다.
export function reviewImageSrcSet(value) {
  const src = reviewLocalPath(value);
  return /-320\.webp$/.test(src) ? src + " 320w, " + src.replace(/-320\.webp$/, "-640.webp") + " 640w" : "";
}

export function reviewLocalPath(value) {
  return typeof value === "string" && /^\/(?!\/)/.test(value) && !/[\\\s\x00-\x1f]/.test(value) ? value : "";
}
