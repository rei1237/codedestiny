import { User, ProfileCard } from "./models.js";
import { withMongoRetry } from "./db.js";
import { calculateNatalSaju } from "../../lib/korean-calendar/index.js";
import { maskReviewEmail, REVIEW_AUTHOR_CONSENT_VERSION } from "../../js/review-public-contract.mjs";
import { createHttpError } from "./http.js";

export function reviewProfileDayPillar(profile) {
  const birth = profile?.birth;
  if (!birth?.year || !birth?.month || !birth?.day) return "";
  const pad = value => String(value).padStart(2, "0");
  try {
    return calculateNatalSaju({
      birthDate: `${birth.year}-${pad(birth.month)}-${pad(birth.day)}`,
      birthTime: `${pad(birth.hour ?? 0)}:${pad(birth.minute ?? 0)}`,
      birthTimeUnknown: birth.timeUnknown === true,
      calendarType: birth.calType || "solar",
      birthPlace: { longitude: profile.location?.lng ?? 127, latitude: profile.location?.lat ?? 37.5, timezone: profile.location?.tz || "Asia/Seoul" },
    }).pillars.day;
  } catch {
    // 확인 불가능한 일주는 만들어 내지 않는다. 후기 제출 자체는 가능하다.
    return "";
  }
}

export async function loadReviewAuthorPreview(userId, env) {
  const [user, profiles] = await Promise.all([
    withMongoRetry(env, () => User.findById(userId).select("email").lean()),
    withMongoRetry(env, () => ProfileCard.find({ userId }).select("profileId name birth location").sort({createdAt: 1}).lean()),
  ]);
  return {
    available: true,
    maskedEmail: maskReviewEmail(user?.email),
    profiles: (profiles || []).map(profile => ({ profileId: profile.profileId, label: profile.name, dayPillar: reviewProfileDayPillar(profile) })),
  };
}

export async function buildReviewPublicAuthor(userId, body, env) {
  if (body.publicConsent !== true || body.authorConsentVersion !== REVIEW_AUTHOR_CONSENT_VERSION) return undefined;
  const profileId = String(body.authorProfileId || "").trim();
  const [user, profile] = await Promise.all([
    withMongoRetry(env, () => User.findById(userId).select("email").lean()),
    profileId ? withMongoRetry(env, () => ProfileCard.findOne({ userId, profileId }).select("birth location").lean()) : null,
  ]);
  if (profileId && !profile) throw createHttpError(400, "선택한 본인 프로필을 다시 확인해 주세요.", {code:"REVIEW_PROFILE_UNAVAILABLE"});
  return {
    maskedEmail: maskReviewEmail(user?.email, false),
    dayPillar: profile ? reviewProfileDayPillar(profile) : "",
    profileId,
    consentVersion: REVIEW_AUTHOR_CONSENT_VERSION,
    consentedAt: new Date(),
  };
}
