// 본명숙과 오늘의 숙은 같은 방식(options.mansionRule)으로 정한다. 고른 숙은 컨텍스트에 남아 재개가 같은 값을 읽는다.
import { calculateSukuyoForMoment } from "../../sukuyo-astronomy.js";
import { selectNatalMansionRule } from "../../natal-mansion.js";
import { judgeDayFortune } from "../../sukuyo-relation-core.js";
import { buildSukuyoTraits, startSukuyoReading } from "../../sukuyo-reading-traits.js";
import { pickExpertFields } from "../expert-evidence.js";
import { nonEmptyText, text } from "../../guardian-fortune-adapter-utils.js";

const MANSION_EXPERT_FIELDS = ["nameKo", "nameHan", "index", "direction", "element", "keywords", "strengths", "shadows", "calculationBasis", "moonSiderealLongitude"];

function dateParts(date) {
  const [year, month, day] = String(date).split("-").map(Number);
  if (![year, month, day].every(Number.isInteger)) throw new Error("SUKUYO_DATE_INVALID");
  return { year, month, day };
}

function mansionLabel(mansion) {
  return nonEmptyText(mansion?.nameKo || mansion?.name || mansion?.nameHan, 80);
}

function timeParts(value, fallbackHour = 12) {
  const [hour, minute] = String(value || `${String(fallbackHour).padStart(2, "0")}:00`).split(":").map(Number);
  return { hour: Number.isInteger(hour) ? hour : fallbackHour, minute: Number.isInteger(minute) ? minute : 0 };
}

function placeParts(input, options) {
  const place = input.birthPlace || {};
  return {
    latitude: place.latitude,
    longitude: place.longitude,
    timezone: place.timezone || options.timezone || "Asia/Seoul",
    birthPlace: place.city || place.name || undefined,
  };
}

export async function buildSukuyoAdapter(input, options = {}) {
  // calculator 는 테스트 주입용으로 코어와 같은 (env, moment, options) 시그니처를 받는다.
  // 실제 서비스 경로는 항상 KST/현지시각 → UTC/JD → Swiss 항성 달 황경 코어를 탄다.
  const calculate = options.calculator || calculateSukuyoForMoment;
  const env = options.env || {};
  const calcOptions = {
    timeCorrectionPolicy: options.timeCorrectionPolicy,
    mansionRule: options.mansionRule === undefined ? selectNatalMansionRule(options.env, "guardian") : options.mansionRule,
  };
  const place = placeParts(input, options);
  const birthMansion = await calculate(env, {
    ...dateParts(input.birthDate),
    ...timeParts(input.birthTime, 12),
    ...place,
    calendarType: input.calendarType,
    birthTimeKnown: input.hasBirthTime,
  }, calcOptions);
  const todayMansion = await calculate(env, {
    ...dateParts(input.targetDate),
    hour: 12,
    minute: 0,
    ...place,
    calendarType: "solar",
    birthTimeKnown: false,
  }, calcOptions);

  const birthLabel = mansionLabel(birthMansion);
  const todayLabel = mansionLabel(todayMansion);
  if (!birthLabel && !todayLabel) {
    const error = new Error("SUKUYO_PROJECTION_EMPTY");
    error.code = "SUKUYO_PROJECTION_EMPTY";
    throw error;
  }

  // 새 상담의 타고난 성향 근거(2판). 컨텍스트와 함께 저장돼 재시도와 재개가 같은 근거를 읽는다. 초융합은 자기 근거를 따로 쓴다.
  const traits = !options.fusionExpert && /^ko/i.test(String(input.locale || "ko")) && startSukuyoReading(null, options.env, "guardian-sukuyo").traits
    ? buildSukuyoTraits(birthMansion) : null;
  if (options.fusionExpert) options.onTraitSource?.('sukuyo', birthMansion);

  const keywords = [
    ...(Array.isArray(birthMansion?.keywords) ? birthMansion.keywords : []),
    ...(Array.isArray(todayMansion?.keywords) ? todayMansion.keywords : []),
  ].map((item) => text(item, 40)).filter(Boolean).slice(0, 4);
  const keywordHint = keywords.length ? ` ${keywords.join(", ")}의 결이 함께 보입니다.` : "";

  return {
    ...(options.fusionExpert ? { expertEvidence: {
      birth: pickExpertFields(birthMansion, MANSION_EXPERT_FIELDS),
      target: pickExpertFields(todayMansion, MANSION_EXPERT_FIELDS),
      targetDate: input.targetDate,
      dayFortune: pickExpertFields(judgeDayFortune(birthMansion?.index, todayMansion?.index), ["relationType", "aRole", "bRole", "forwardDistance", "tier", "tierLabel", "advice"]),
    } } : {}),
    ...(traits?.personA ? { traits } : {}),
    birthMansion: birthLabel,
    todayMansion: todayLabel,
    emotionalPattern: `감정이 움직일 때 표정이나 말투로 분위기를 먼저 조절하려는 흐름${keywordHint}`,
    relationshipPattern: input.topic === "love" || input.topic === "relationship"
      ? "가까워지고 싶은 마음과 안전한 거리를 남겨두려는 마음이 함께 작동할 수 있습니다."
      : "관계에서는 상대의 반응을 살피면서 자신의 속도를 조절하는 패턴이 나타납니다.",
    distancePattern: todayLabel
      ? `오늘의 숙 ${todayLabel} 흐름에서는 빠른 결론보다 서로의 간격을 확인하는 방식이 어울립니다.`
      : "확신을 재촉하기보다 관계의 간격을 관찰하는 편이 좋습니다.",
    evidence: [
      birthLabel ? "sukuyo.birthMansion" : null,
      todayLabel ? "sukuyo.todayMansion" : null,
      "sukuyo.relationshipPattern",
    ].filter(Boolean),
  };
}
