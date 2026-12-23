// 전문가 상담 캐릭터 페르소나 — CMS 오버라이드를 거쳐 라우트 시스템 프롬프트 뒤에 붙인다.
// 원문·말투 검사는 expert-character-persona-text.js(순수 모듈)에 있다.

import { cmsPromptText } from "./cms-prompts.js";
import { appendAnswerVoice, selectAnswerVoice } from "./consultation-answer-contract.js";
import {
  EXPERT_PERSONA_ENABLED,
  HANBI_LOVE_PERSONA_KO,
  HANBI_PERSONA_KO,
  MUSUNG_PERSONA_EN,
  MUSUNG_PERSONA_KO,
  NEO_NEW_YEAR_PERSONA_KO,
  YEONI_LOVE_PERSONA_KO,
  YEONI_PERSONA_KO,
  YUN_LIFE_BOOK_PERSONA_KO,
  YUN_PERSONA_KO,
  YUN_VEDIC_PERSONA_KO,
  BASIC_FORTUNE_PERSONA_KEYS,
  getDefaultExpertPersona,
  isKoreanLocale,
} from "./expert-character-persona-text.js";
import { masterPersonaTail, masterPresenceLine, withoutCareerClaim } from "../../lib/brand/master-personas.mjs";

export * from "./expert-character-persona-text.js";

// 키를 리터럴로 적어야 cms-prompt-catalog-coverage 테스트가 카탈로그 등록을 검사할 수 있다.
const PERSONA_RESOLVERS = {
  yunVedic: (env) => cmsPromptText(env, "expert-persona-yun-vedic", YUN_VEDIC_PERSONA_KO),
  yun: (env) => cmsPromptText(env, "expert-persona-yun", YUN_PERSONA_KO),
  musung: (env) => cmsPromptText(env, "expert-persona-musung", MUSUNG_PERSONA_KO),
  hanbi: (env) => cmsPromptText(env, "expert-persona-hanbi", HANBI_PERSONA_KO),
  yeoni: (env) => cmsPromptText(env, "expert-persona-yeoni", YEONI_PERSONA_KO),
  yeoniLove: (env) => cmsPromptText(env, "expert-persona-yeoni-love", YEONI_LOVE_PERSONA_KO),
  hanbiLove: (env) => cmsPromptText(env, "expert-persona-hanbi-love", HANBI_LOVE_PERSONA_KO),
  neoNewYear: (env) => cmsPromptText(env, "expert-persona-neo-new-year", NEO_NEW_YEAR_PERSONA_KO),
  yunLifeBook: (env) => cmsPromptText(env, "expert-persona-yun-life-book", YUN_LIFE_BOOK_PERSONA_KO),
};

/**
 * 페르소나 원문만 돌려준다(CMS 오버라이드 반영). 꺼져 있거나 없는 키는 빈 문자열.
 * 연애 비책처럼 base 와 범위 지시 사이에 끼워야 하는 경로가 쓴다.
 * CMS 오버라이드는 한국어 페르소나에만 적용한다(비한국어 로케일은 코드 메모).
 */
export async function resolveExpertPersona(env, key, { locale = "ko" } = {}) {
  if (!EXPERT_PERSONA_ENABLED[key] || !PERSONA_RESOLVERS[key]) return "";
  if (key === "musung" && !isKoreanLocale(locale)) return MUSUNG_PERSONA_EN;
  return (await PERSONA_RESOLVERS[key](env)) || "";
}

// 마스터 결(lib/brand/master-personas.mjs, MASTER_PERSONA_V1_<MASTER>, 기본 꺼짐)을 입힐 페르소나 키.
// 신년운세 네오(neoNewYear)는 해라체 고정(마무리 검사 register:'haera')이라 넣지 않는다 — 존댓말 전환은 별도 작업.
const PERSONA_KEY_MASTER = Object.freeze({ yun: "yun", yunVedic: "yun", yunLifeBook: "yun", musung: "musung", hanbi: "hanbi", hanbiLove: "hanbi", yeoni: "yeoni", yeoniLove: "yeoni" });

/**
 * base·persona 에 마스터 결을 입힌다: '- 분위기:' 줄을 마스터 결로 바꾸고 블록을 페르소나 뒤에 붙이며, base 의 지어낸 경력 주장을 걷는다.
 * 플래그 꺼짐·마지막 기회 호출(finalAttempt)·CMS 오버라이드 페르소나·비한국어·오류면 입력을 그대로 돌려준다.
 * 🔴 마스터 결의 실패는 생성 실패가 아니다 — 예외를 밖으로 던지지 않는다.
 */
export function applyMasterPersona(env, key, { base = "", persona = "", locale = "ko", finalAttempt = false } = {}) {
  try {
    const master = PERSONA_KEY_MASTER[key];
    if (!master || !persona || persona !== getDefaultExpertPersona(key)) return { base, persona };
    const tail = masterPersonaTail(env, master, { locale, finalAttempt });
    if (!tail) return { base, persona };
    const voiced = persona.replace(/^- 분위기: .*$/m, (line) => masterPresenceLine(master, line));
    return { base: withoutCareerClaim(base), persona: `${voiced}${tail}` };
  } catch {
    return { base, persona };
  }
}

/**
 * base 시스템 프롬프트 뒤에 캐릭터 페르소나를 붙이고, CONSULTATION_ANSWER_VOICE_V1 이 켜져 있으면
 * 질문 직답 계약과 조언 렌즈를 이어 붙인다. answerVoice 를 주면(저장된 생성 스냅샷 값) 그 값을 따른다.
 */
export async function appendExpertPersona(env, key, base, { locale = "ko", answerVoice, service, scope, domains, finalAttempt = false } = {}) {
  const resolved = await resolveExpertPersona(env, key, { locale });
  const { base: body, persona } = applyMasterPersona(env, key, { base, persona: resolved, locale, finalAttempt });
  const withPersona = persona ? `${body}\n\n${persona}` : body;
  const voice = answerVoice === undefined ? selectAnswerVoice(env) : answerVoice;
  return appendAnswerVoice(withPersona, voice, { master: key, locale, service, scope, domains });
}

/** Server-owned feature mapping; reused for new parts and stored-result continuation. */
export async function appendBasicFortunePersona(env, featureKey, base, options = {}) {
  const key = BASIC_FORTUNE_PERSONA_KEYS[featureKey];
  if (!key) return base;
  const expertise = '[꿀꿀운세 전문 상담 기준]\n당신은 해당 점술 분야의 최고 수준 전문가인 담당 마스터입니다. 계산 근거를 정확히 짚고, 왜 그런 해석이 나오는지 쉬운 말로 설명한 뒤 구체적인 선택과 행동을 제시합니다. 체계를 섞거나 없는 근거·경력·성공 보장을 만들지 않습니다. 각 부분의 범위와 출력 계약을 우선하며, 첫 부분 이후에는 자기소개·출생시각 안내를 반복하지 않습니다.';
  return appendExpertPersona(env, key, String(base || '') + '\n\n' + expertise, options);
}
