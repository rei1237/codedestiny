export const REVIEW_AUTHOR_CONSENT_VERSION = "masked-email-day-pillar-v1";
export const ANONYMOUS_REVIEW_AUTHOR = "익명의 운세손님";
export const REVIEW_SERVICE_LABELS = Object.freeze({ggulggul: "꿀꿀 운세", yeongnyangi: "영냥이"});

export function maskReviewEmail(value) {
  const email = String(value || "").trim();
  const match = /^([^\s@]+)@([^\s@]+\.[^\s@]+)$/.exec(email);
  if (!match || /[<>,;:"\\]/.test(email) || !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:[a-z]{2,}|xn--[a-z0-9-]+)$/i.test(match[2]) || /\.(local|invalid)$/i.test(match[2])) return "";
  const local = Array.from(match[1]);
  const prefix = local.length > 2 ? local.slice(0, 2).join("") : local.length === 2 ? local[0] : "";
  return prefix + "***@***";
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
  const mask = accountMask === undefined ? (consented ? author.maskedEmail : "") : accountMask;
  return {
    authorName: eligible && /^[^\s@*]{0,2}\*{3}@\*{3}$/u.test(mask) ? mask : ANONYMOUS_REVIEW_AUTHOR,
    dayPillar: eligible && consented && reviewDayPillarLabel(author?.dayPillar) ? author.dayPillar : "",
  };
}

export function reviewPublicationState(doc) {
  if (doc?.privacyHold) return "privacy_hold";
  if (doc?.publicConsent === false) return "consent_required";
  return doc?.status === "approved" ? "published" : "not_published";
}

export function reviewLocalPath(value) {
  return typeof value === "string" && /^\/(?!\/)/.test(value) && !/[\\\s\x00-\x1f]/.test(value) ? value : "";
}
