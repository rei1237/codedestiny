/**
 * 신년운세 상담 연도의 기준(2026-12-15). 시작 화면(NewYearAiClient 기본 선택·올해/내년 칩)과
 * 상세 제목(/consultations/new-year/)이 이 두 함수만 쓴다. 둘이 따로 계산하면 연말 밤에 서로 다른 해를 말한다.
 *
 * - 올해는 한국 시각(KST) 기준이다. 식은 lib/life-calibration/input-state.mjs kstYearNow·
 *   lib/saju/crystal-recommendation.mjs currentKstYear 와 같다(그 모듈들은 클라이언트 번들에 무거워 가져오지 않는다).
 * - 기본 상담 연도는 그다음 해(내년)다. 시작 화면이 원래 쓰던 규칙(올해 + 1)을 그대로 옮겼다.
 * - 시즌별 링크/광고의 명시 연도는 웹 첫 진입에서만 미리 선택한다. 일반 진입의 기본값은 유지한다.
 * - 서버(worker/routes/new-year-ai.js normalizeConsultationInput)는 기본값 없이 받은 연도만 쓴다.
 */
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** @param {number|Date} [now] */
export function newYearCurrentYear(now = Date.now()) {
  return new Date(Number(now) + KST_OFFSET_MS).getUTCFullYear();
}

/** @param {number|Date} [now] */
export function defaultNewYearTargetYear(now = Date.now()) {
  return newYearCurrentYear(now) + 1;
}

/** @param {string} search URL의 query string. 사용자 선택을 덮지 않는 첫 진입용 값. */
export function requestedNewYearTargetYear(search) {
  const params = new URLSearchParams(search);
  const years = params.getAll("year");
  if (years.length === 0) {
    // 기존 2027년 네이버 광고 URL도 연도 없이 유입될 때 시즌을 유지한다.
    const campaigns = params.getAll("utm_campaign");
    return campaigns.length === 1 && campaigns[0] === "ggulggul_2027_test" ? 2027 : null;
  }
  if (years.length !== 1 || !/^\d{4}$/.test(years[0])) return null;
  const year = Number(years[0]);
  return year >= 1900 && year <= 2100 ? year : null;
}
