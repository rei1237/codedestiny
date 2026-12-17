import { createEngineFactSnapshot, SWISS_BLOCKED_SYSTEMS } from './engine-fact-snapshot.js';
import { buildAstrologyAdapter } from "./guardian-fortune/adapters/astrology.js";
import { buildSajuAdapter } from "./guardian-fortune/adapters/saju.js";
import { buildSukuyoAdapter } from "./guardian-fortune/adapters/sukuyo.js";
import { buildTarotAdapter } from "./guardian-fortune/adapters/tarot.js";
import { buildVedicAdapter } from "./guardian-fortune/adapters/vedic.js";
import { buildZiweiAdapter } from "./guardian-fortune/adapters/ziwei.js";
import {
  ADAPTER_NAMES,
  DEFAULT_TIMEZONE,
  GUARDIAN_CATEGORY_ADAPTER_PRIORITY,
  GUARDIAN_TOPIC_ADAPTER_PRIORITY,
  MAX_CONCERN_LENGTH,
  VALID_CALENDAR_TYPES,
  VALID_CATEGORIES,
  VALID_GENDERS,
  VALID_MODES,
  VALID_TOPICS,
  containsSensitiveText,
  createWarning,
  isValidBirthPlace,
  isValidDate,
  isValidTime,
  kstDateKey,
  maskGuardianFortuneInputForLog,
  runGuardianAdapterSafely,
} from "./guardian-fortune-adapter-utils.js";
import { buildIntegratedInsight } from "./guardian-fortune-insight.js";

const DEFAULT_LOCALE = "ko-KR";

const DEFAULT_ADAPTERS = Object.freeze({
  saju: buildSajuAdapter,
  ziwei: buildZiweiAdapter,
  vedic: buildVedicAdapter,
  sukuyo: buildSukuyoAdapter,
  astrology: buildAstrologyAdapter,
  tarot: buildTarotAdapter,
});

function invalidInput(message = "운세 입력을 확인해 주세요.") {
  const error = new Error(message);
  error.code = "GUARDIAN_CONTEXT_INVALID_INPUT";
  return error;
}

function normalizeBirthPlace(value) {
  if (value === undefined || value === null || value === "") return undefined;
  if (!isValidBirthPlace(value)) throw invalidInput("출생지 정보를 확인해 주세요.");
  return {
    city: typeof value.city === "string" ? value.city.trim().slice(0, 80) || undefined : undefined,
    country: typeof value.country === "string" ? value.country.trim().slice(0, 80) || undefined : undefined,
    latitude: Math.round(Number(value.latitude) * 10000) / 10000,
    longitude: Math.round(Number(value.longitude) * 10000) / 10000,
    timezone: String(value.timezone).trim(),
  };
}

/** 최근 대화 6턴. 클라이언트가 보내는 값이라 개수·길이·민감정보를 서버에서 다시 조인다. */
const MAX_RECENT_TURNS = 6;
const MAX_TURN_LENGTH = 160;

function normalizeRecentTurns(value) {
  if (!Array.isArray(value)) return [];
  const turns = [];
  for (const entry of value.slice(-MAX_RECENT_TURNS)) {
    // 제어문자 제거는 프롬프트의 safeText 가 이미 한다. 여기서는 공백 정리와 길이만 본다.
    const text = String(entry?.text || "").replace(/\s+/g, " ").trim().slice(0, MAX_TURN_LENGTH);
    // 민감정보가 섞인 턴은 통째로 버린다 — 맥락 한 줄 때문에 프롬프트로 흘려보낼 이유가 없다.
    if (!text || containsSensitiveText(text)) continue;
    turns.push({ speaker: entry?.speaker === "assistant" ? "assistant" : "user", text });
  }
  return turns;
}

export function normalizeGuardianFortuneInput(input = {}, options = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw invalidInput();
  const now = options.now instanceof Date ? options.now : new Date();
  const birthDate = String(input.birthDate || "").trim();
  const birthTime = input.birthTime ? String(input.birthTime).trim() : undefined;
  const calendarType = input.calendarType === undefined ? "solar" : input.calendarType;
  const gender = input.gender === undefined ? "unknown" : input.gender;
  const mode = input.mode === undefined ? "yeoni" : input.mode;
  const topic = input.topic === undefined ? "daily" : input.topic;
  const category = typeof input.category === "string" ? input.category.trim() : "";
  const locale = input.locale === undefined ? DEFAULT_LOCALE : String(input.locale).trim();
  const targetDate = input.targetDate ? String(input.targetDate).trim() : kstDateKey(now);
  const concern = input.concern ? String(input.concern).trim() : undefined;
  const birthPlace = normalizeBirthPlace(input.birthPlace);
  if (options.requireBirthTime === true && !birthTime) throw invalidInput("생시를 입력해 주세요. 생시를 기준으로 상담 체계별 해석을 정교하게 맞춥니다.");

  if (!isValidDate(birthDate)) throw invalidInput("생년월일을 확인해 주세요.");
  if (birthDate > kstDateKey(now)) throw invalidInput("미래의 생년월일은 입력할 수 없어요.");
  if (birthTime && !isValidTime(birthTime)) throw invalidInput("생시 형식을 확인해 주세요.");
  if (!VALID_CALENDAR_TYPES.has(calendarType)) throw invalidInput("양력 또는 음력을 선택해 주세요.");
  if (!VALID_GENDERS.has(gender)) throw invalidInput("성별 선택값을 확인해 주세요.");
  if (!VALID_MODES.has(mode)) throw invalidInput("상담 모드를 확인해 주세요.");
  if (!VALID_TOPICS.has(topic)) throw invalidInput("관심 분야를 선택해 주세요.");
  if (!VALID_CATEGORIES.has(category)) throw invalidInput("상담 체계를 선택해 주세요.");
  if (!isValidDate(targetDate)) throw invalidInput("기준 날짜를 확인해 주세요.");
  if (typeof locale !== "string" || locale.length < 2 || locale.length > 20) throw invalidInput("언어 설정을 확인해 주세요.");
  if (concern && concern.length > MAX_CONCERN_LENGTH) throw invalidInput("고민을 120자 이내로 적어 주세요.");
  if (containsSensitiveText(concern)) throw invalidInput("민감한 개인정보는 적지 말아 주세요.");

  return {
    birthDate,
    birthTime,
    hasBirthTime: Boolean(birthTime),
    calendarType,
    // 윤달은 음력일 때만 뜻이 있다. 사주 어댑터는 이미 읽는데 여기서 버려 평달로 계산됐다.
    isLeapMonth: calendarType === "lunar" && (input.isLeapMonth === true || input.leapMonth === true),
    gender,
    birthPlace,
    hasBirthPlace: Boolean(birthPlace),
    topic,
    category,
    mode,
    locale,
    targetDate,
    timezone: DEFAULT_TIMEZONE,
    hasConcern: Boolean(concern),
    concernForLLM: concern,
    recentTurns: normalizeRecentTurns(input.recentTurns),
  };
}

function projectSaju(data) {
  return {
    ...(data.sajuAuthority ? { sajuAuthority: data.sajuAuthority } : {}),
    ...(data.sajuAuthority && data.timingFacts ? { timingFacts: data.timingFacts } : {}),
    dayMaster: data.dayMaster,
    tenGodsSummary: data.tenGodsSummary,
    fiveElementsSummary: data.fiveElementsSummary,
    currentFlowSummary: data.currentFlowSummary || data.currentFlow,
    seasonSummary: data.seasonSummary,
    relationSummary: data.relationSummary,
    personalityHook: data.personalityHook,
    cautions: Array.isArray(data.cautions) ? data.cautions.slice(0, 3) : [],
    evidence: Array.isArray(data.evidence) ? data.evidence.slice(0, 8) : [],
  };
}

function projectZiwei(data) {
  return {
    lifePalaceSummary: data.lifePalaceSummary,
    topicPalaceSummary: data.topicPalaceSummary,
    keyStarsSummary: data.keyStarsSummary,
    strengths: Array.isArray(data.strengths) ? data.strengths.slice(0, 3) : [],
    cautions: Array.isArray(data.cautions) ? data.cautions.slice(0, 3) : [],
    evidence: Array.isArray(data.evidence) ? data.evidence.slice(0, 8) : [],
  };
}

function projectVedic(data) {
  return {
    lagnaSummary: data.lagnaSummary,
    moonSignSummary: data.moonSignSummary,
    nakshatraSummary: data.nakshatraSummary,
    dashaSummary: data.dashaSummary,
    padaSummary: data.padaSummary,
    innerRhythm: data.innerRhythm,
    evidence: Array.isArray(data.evidence) ? data.evidence.slice(0, 8) : [],
  };
}

function projectSukuyo(data) {
  return {
    ...(data.traits ? { traits: data.traits } : {}),
    birthMansion: data.birthMansion,
    todayMansion: data.todayMansion,
    emotionalPattern: data.emotionalPattern,
    relationshipPattern: data.relationshipPattern,
    distancePattern: data.distancePattern,
    evidence: Array.isArray(data.evidence) ? data.evidence.slice(0, 8) : [],
  };
}

function projectAstrology(data) {
  return {
    sunSummary: data.sunSummary,
    moonSummary: data.moonSummary,
    ascendantSummary: data.ascendantSummary,
    venusSummary: data.venusSummary,
    marsSummary: data.marsSummary,
    saturnSummary: data.saturnSummary,
    currentMoodSummary: data.currentMoodSummary,
    evidence: Array.isArray(data.evidence) ? data.evidence.slice(0, 8) : [],
  };
}

function projectTarot(data) {
  return {
    spreadType: data.spreadType === "fusion_six_system_bridge" ? "fusion_six_system_bridge" : data.spreadType === "three_card" ? "three_card" : "one_card",
    spreadId: String(data.spreadId || "").slice(0, 80),
    questionType: String(data.questionType || "").slice(0, 80),
    cards: Array.isArray(data.cards)
      ? data.cards.map((card) => ({
          cardId: String(card.cardId || "").slice(0, 100),
          name: String(card.name || "타로 카드").slice(0, 100),
          orientation: card.orientation === "reversed" ? "reversed" : "upright",
          positionKey: String(card.positionKey || "").slice(0, 80),
          meaningSummary: String(card.meaningSummary || "오늘의 상징을 차분히 살펴봅니다.").slice(0, 300),
        })).slice(0, data.spreadType === "fusion_six_system_bridge" ? 6 : 3)
      : [],
    symbolicMessage: String(data.symbolicMessage || "오늘의 상징을 행동의 기준으로 삼아보세요.").slice(0, 320),
    evidence: Array.isArray(data.evidence) ? data.evidence.slice(0, 8) : [],
  };
}

const PROJECTION_BY_ADAPTER = {
  saju: projectSaju,
  ziwei: projectZiwei,
  vedic: projectVedic,
  sukuyo: projectSukuyo,
  astrology: projectAstrology,
  tarot: projectTarot,
};

function projectionHasValue(value) {
  return value && Object.values(value).some((item) => Array.isArray(item) ? item.length > 0 : Boolean(item));
}

// 계산하지 못한 체계의 자리. 이 문장은 결정적 fallback 결과에도 그대로 들어가므로 해명·면책 대신
// 읽는 방법만 적고, 계산되지 않은 자리 이름(신궁·상승궁·하우스 등)을 쓰지 않는다(2026-12-15 2.1d).
function buildLimitedProjection(adapterName, reason) {
  if (adapterName === "ziwei" && reason === "birth_time_unknown") {
    return {
      lifePalaceSummary: "궁위별 명반 대신, 지금 고민에서 맡고 있는 역할과 책임의 구조를 중심으로 읽습니다.",
      topicPalaceSummary: "지금 고민이 어떤 질문 구조로 놓여 있는지, 내가 맡을 몫과 나눌 몫이 어디서 갈리는지를 살핍니다.",
      keyStarsSummary: undefined,
      strengths: [],
      cautions: ["생시를 확인하면 명궁과 주제별 궁위 해석을 다시 정교하게 볼 수 있습니다."],
      evidence: ["ziwei.limited.birth_time_unknown"],
    };
  }
  if (adapterName === "vedic" && reason === "birth_place_unknown") {
    return {
      lagnaSummary: undefined,
      moonSignSummary: "출생지를 몰라 라그나·문사인·나크샤트라의 정밀 위치를 계산하지 않았습니다.",
      nakshatraSummary: undefined,
      dashaSummary: undefined,
      padaSummary: undefined,
      innerRhythm: "지금 관심 있는 주제에서 감정이 차오르고 가라앉는 리듬을 중심으로 살핍니다.",
      evidence: ["vedic.limited.birth_place_unknown"],
    };
  }
  if (adapterName === "astrology" && reason === "birth_place_unknown") {
    return {
      sunSummary: "행성의 정밀 배치 대신, 원하는 것과 실제로 움직이는 방식 사이의 간격을 중심으로 읽습니다.",
      moonSummary: undefined,
      ascendantSummary: undefined,
      venusSummary: undefined,
      marsSummary: undefined,
      saturnSummary: undefined,
      currentMoodSummary: "지금 질문 앞에서 반복되는 선택 패턴과 그때의 감정 반응을 중심으로 살핍니다.",
      evidence: ["astrology.limited.birth_place_unknown"],
    };
  }
  return undefined;
}

export async function buildGuardianFortuneContext(input, options = {}) {
  if (['ziwei', 'tarot'].includes(input?.category) &&
      (options.env?.[input.category.toUpperCase() + '_CONSUMER_FACTS_V1'] === 'true'
       || (input.category === 'ziwei' && options.env?.ZIWEI_CALENDAR_AUTHORITY_V2 === 'true'))) {
    options = { ...options, captureEngineFacts: true };
  }
  let normalized;
  try {
    normalized = normalizeGuardianFortuneInput(input, options);
  } catch (error) {
    return {
      ok: false,
      errorCode: error?.code === "GUARDIAN_CONTEXT_INVALID_INPUT" ? error.code : "GUARDIAN_CONTEXT_INTERNAL_ERROR",
      message: error?.code === "GUARDIAN_CONTEXT_INVALID_INPUT" ? error.message : "운세 입력을 처리하지 못했습니다.",
      warnings: [],
    };
  }

  const warnings = [];
  const results = {};
  const unavailableClaims = [];
  const adapters = options.adapters || DEFAULT_ADAPTERS;
  const priority = GUARDIAN_CATEGORY_ADAPTER_PRIORITY[normalized.category];
  const adapterOptions = {
    ...options,
    calendarAuthorityV2: options.calendarAuthorityV2 === true || options.env?.ZIWEI_CALENDAR_AUTHORITY_V2 === 'true',
    now: options.now instanceof Date ? options.now : new Date(),
  };

  for (const adapterName of priority) {
    if (adapterName === "saju" && !normalized.hasBirthTime) {
      warnings.push(createWarning("saju", "birth_time_unknown", "생시가 없어 시주 기반 사주 해석을 생략했습니다."));
    }
    if (adapterName === "ziwei" && !normalized.hasBirthTime) {
      const warning = createWarning("ziwei", "birth_time_unknown", "생시가 없어 자미두수의 시간 의존 해석을 생략했습니다.");
      warnings.push(warning);
      unavailableClaims.push("ziwei.birth_time_required");
      results.ziwei = buildLimitedProjection("ziwei", "birth_time_unknown");
      continue;
    }
    // 연이 점성 상담은 출생지를 몰라도 태양과 행성은 계산한다. 초융합은 기존 계약을 그대로 쓴다.
    const placeFreeAstrology = adapterName === "astrology" && options.fusionExpert === undefined;
    if ((adapterName === "vedic" || adapterName === "astrology") && !normalized.hasBirthPlace) {
      const warning = createWarning(adapterName, "birth_place_required", "출생지가 없어 위치 의존 해석을 생략했습니다.");
      warnings.push(warning);
      unavailableClaims.push(`${adapterName}.birth_place_required`);
    }
    if ((adapterName === "vedic" || adapterName === "astrology") && !normalized.hasBirthPlace && !placeFreeAstrology) {
      results[adapterName] = buildLimitedProjection(adapterName, "birth_place_unknown");
      continue;
    }

    // A test-only injected provider is required for blocked astronomy paths.
    if (options.captureEngineFacts === true && SWISS_BLOCKED_SYSTEMS.includes(adapterName)
      && (options.env?.NODE_ENV !== 'test' || !options.adapters?.[adapterName])) {
      return { ok: false, errorCode: 'ENGINE_PROVIDER_BLOCKED', warnings };
    }
    const adapter = adapters[adapterName];
    if (typeof adapter !== "function") {
      const warning = createWarning(adapterName, "adapter_unavailable");
      warnings.push(warning);
      unavailableClaims.push(`${adapterName}.adapter_unavailable`);
      continue;
    }
    const result = await runGuardianAdapterSafely({
      adapterName,
      run: () => adapter(normalized, {
        ...adapterOptions,
        calculator: options.calculators?.[adapterName],
        tarotSeed: options.tarotSeed,
      }),
      // 계산이 실패해도 이미 있는 제한 근거로 상담은 나간다.
      fallback: placeFreeAstrology ? () => buildLimitedProjection("astrology", "birth_place_unknown") : undefined,
      logger: options.logger,
    });
    if (Array.isArray(result.warnings)) warnings.push(...result.warnings);
    if (result.ok) {
      results[adapterName] = result.data;
    } else {
      unavailableClaims.push(`${adapterName}.${result.errorCode}`);
    }
  }

  const availableSystems = ADAPTER_NAMES.filter((name) => results[name] && projectionHasValue(results[name]));
  if (availableSystems.length === 0) {
    return {
      ok: false,
      errorCode: "GUARDIAN_CONTEXT_ALL_ADAPTERS_FAILED",
      message: "운세 계산 결과를 준비하지 못했습니다.",
      warnings,
    };
  }

  const integratedInsight = buildIntegratedInsight({
    topic: normalized.topic,
    results,
    hasConcern: normalized.hasConcern,
  });
  if (!integratedInsight.openingHook) warnings.push(createWarning("integrated", "insight_empty"));

  const context = {
    version: "guardian-fortune.v1",
    ...(options.captureEngineFacts === true ? { factSnapshotProtocol: "engine-facts-v1" } : {}),
    inputSummary: {
      hasBirthTime: normalized.hasBirthTime,
      hasBirthPlace: normalized.hasBirthPlace,
      calendarType: normalized.calendarType,
      topic: normalized.topic,
      category: normalized.category,
      mode: normalized.mode,
      targetDate: normalized.targetDate,
      locale: normalized.locale,
      hasConcern: normalized.hasConcern,
    },
    availableSystems,
    unavailableClaims: [...new Set(unavailableClaims)],
    integratedInsight,
    // 서버가 정규화한 대화 맥락만 프롬프트로 나간다. 원본 body 의 recentTurns 를 그대로
    // 쓰면 개수·길이·민감정보 필터를 우회한 값이 프롬프트에 실린다.
    recentTurns: normalized.recentTurns,
    safetyConstraints: [
      "birth_time_dependent_claims_require_birth_time",
      "location_dependent_claims_require_birth_place",
      "no_partner_mind_reading_without_partner_input",
      "no_medical_legal_or_investment_certainty",
    ],
  };

  for (const adapterName of ADAPTER_NAMES) {
    if (!results[adapterName]) continue;
    const projection = PROJECTION_BY_ADAPTER[adapterName](results[adapterName]);
    if (options.fusionExpert && results[adapterName].expertEvidence) projection.expertEvidence = results[adapterName].expertEvidence;
    if (options.captureEngineFacts === true) {
      projection.engineFacts = createEngineFactSnapshot(adapterName, results[adapterName], normalized, {
        support: unavailableClaims.some(claim => claim.startsWith(adapterName + '.')) ? 'pending'
          : ['pending', 'unsupported', 'not-evaluated'].includes(results[adapterName].support) ? results[adapterName].support : 'candidate',
        options: { targetDate: normalized.targetDate, locale: normalized.locale, topic: normalized.topic,
          calendarType: normalized.calendarType, isLeapMonth: normalized.isLeapMonth === true,
          hasBirthTime: normalized.hasBirthTime, hasBirthPlace: normalized.hasBirthPlace },
      });
    }
    if (projectionHasValue(projection)) context[adapterName] = projection;
  }

  return { ok: true, context, warnings };
}

export {
  DEFAULT_ADAPTERS,
  GUARDIAN_TOPIC_ADAPTER_PRIORITY,
  maskGuardianFortuneInputForLog,
};
