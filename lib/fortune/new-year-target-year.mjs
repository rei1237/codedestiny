/**
 * 신년운세 상담 연도의 기준(2026-12-15). 시작 화면(NewYearAiClient 기본 선택·올해/내년 칩)과
 * 상세 제목(/consultations/new-year/)이 이 두 함수만 쓴다. 둘이 따로 계산하면 연말 밤에 서로 다른 해를 말한다.
 *
 * - 올해는 한국 시각(KST) 기준이다. 식은 lib/life-calibration/input-state.mjs kstYearNow·
 *   lib/saju/crystal-recommendation.mjs currentKstYear 와 같다(그 모듈들은 클라이언트 번들에 무거워 가져오지 않는다).
 * - 기본 상담 연도는 그다음 해(내년)다. 시작 화면이 원래 쓰던 규칙(올해 + 1)을 그대로 옮겼다.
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
