// Trait-First 1차(사주 6종) 공용 진입점. 순수 모듈 — DB·LLM 의존 없음.
// 🔴 플래그 OFF(기본)면 빈 배열 — 기존 프롬프트가 바이트 단위로 같다(V1 sha256 고정 테스트 유지).
// 🔴 생성 시작 때 llmMeta.traitFirst 로 고정한다. 키가 없는 기존 문서·진행 중 문서는 끝까지 OFF 로 간다
//    (재개·다시 시도 중에 플래그가 바뀌어도 장마다 근거가 섞이지 않는다).
// 🔴 전달·완성 판정·환불을 바꾸지 않는다. 검증기는 기록만 한다(게이트 B 설계 제약 4).
// 켜기: worker/lib/engine-rollout.js ENGINE_ROLLOUT_FLAGS 에 TRAIT_FIRST_SAJU:'true' 한 줄을 넣는다.
// 되돌리기: 그 줄을 지우는 revert. [vars] 에 같은 키가 있으면 그 값이 이긴다.
import { traitProfileV2On } from '../engine-rollout.js';
import { findTraitInText, leadFacts, traitProfilePromptLines } from './frame.js';
import { buildHumanDesignTraitProfileV2 } from './human-design-profile.js';
import { buildSajuTraitProfileV2 } from './saju-profile.js';
import { buildCrossTraitProfileV2 } from './cross-agreement.js';
import { buildSukuyoTraitProfileV2 } from './sukuyo-profile.js';
import { buildTarotTraitProfileV2 } from './tarot-profile.js';
import { buildVedicTraitProfileV2 } from './vedic-profile.js';
import { buildWesternTraitProfileV2 } from './western-profile.js';
import { buildZiweiTraitProfileV2 } from './ziwei-profile.js';
import { buildSajuTraitProfile, checkTraitFirstSection, sajuTraitProfilePromptLines, softenTraitDoubleHedges, TRAIT_FIRST_META } from './saju.js';

export const TRAIT_FIRST_SAJU_FLAG = 'TRAIT_FIRST_SAJU';
export { softenTraitDoubleHedges, TRAIT_FIRST_META };

/** 2판 핀. 켜는 곳은 engine-rollout.js 의 TRAIT_PROFILE_V2(상품 id CSV). 새 기록에만 저장되고 그 기록은 끝까지 2판으로 간다. */
export const TRAIT_FIRST_META_V2 = 'v2';
const PINS = [TRAIT_FIRST_META, TRAIT_FIRST_META_V2];

/** 요청 시점 선택: 'v2'(상품 id 가 2판 스위치에 있을 때) | 'v1' | null. id 를 주지 않으면 지금까지와 같다. */
export function selectTraitFirst(env, id = '') {
  if (id && traitProfileV2On(env, id)) return TRAIT_FIRST_META_V2;
  return env && typeof env === 'object' && env[TRAIT_FIRST_SAJU_FLAG] === 'true' ? TRAIT_FIRST_META : null;
}

/**
 * 생성 상태(llmMeta 등)에 저장할 값. existing 이 있으면 저장값을 따르고, 키가 없으면(도입 전 시작) null.
 * existing 이 없으면(새 세션) 요청 시점 값.
 */
export function pinTraitFirst(existing, env, id = '') {
  if (existing && typeof existing === 'object') return PINS.includes(existing.traitFirst) ? existing.traitFirst : null;
  return selectTraitFirst(env, id);
}

/** 명식 사실(chart)에서 2판 프로필을 만든다. 여러 모양의 chart.pillars 를 받는다. 계산할 수 없으면 null. */
export function sajuTraitProfileV2(chart) {
  if (!chart || typeof chart !== 'object') return null;
  const pillars = chart.pillars || Object.fromEntries(['year', 'month', 'day', 'hour'].map((pos) => [pos, chart[`${pos}Pillar`]]));
  return buildSajuTraitProfileV2({ pillars, authority: chart.sajuAuthority || null, timeUnknown: chart.timeUnknown === true || chart.birthTimeUnknown === true || chart.calculationMeta?.timeUnknown === true });
}

/** 자미 명반(calculateZiweiAiChart 결과나 그 저장본)에서 2판 프로필을 만든다. 계산할 수 없으면 null. 아직 어떤 상품도 부르지 않는다. */
export const ziweiTraitProfileV2 = (chart, options) => buildZiweiTraitProfileV2(chart, options);
/** 출생 차트(toNatalReadingChart 모양)에서 서양 점성 2판 프로필을 만든다. 생시 미상은 정오 차트와 timeUnknown:true 를 준다. 아직 어떤 상품도 부르지 않는다. */
export const westernTraitProfileV2 = (input) => buildWesternTraitProfileV2(input);
/** 베다 차트(calculateVedicAiChart 결과나 그 저장본)에서 2판 프로필을 만든다. 생시 미상이면 차트가 스스로 알려 준다. 아직 어떤 상품도 부르지 않는다. */
export const vedicTraitProfileV2 = (chart, options) => buildVedicTraitProfileV2(chart, options);
/** 월숙표 본명숙(worker/lib/natal-mansion.js natalMansionFromBirth 결과)에서 숙요 2판 프로필을 만든다. 옛 산출법의 숙은 받지 않는다. 아직 어떤 상품도 부르지 않는다. */
export const sukuyoTraitProfileV2 = (mansion) => buildSukuyoTraitProfileV2(mansion);
/** 뽑은 카드에서 "지금 취하고 있는 태도" 프로필을 만든다. 타고난 성격이 아니다. 아직 어떤 상품도 부르지 않는다. */
export const tarotTraitProfileV2 = (input) => buildTarotTraitProfileV2(input);
/** 휴먼 디자인 차트 계산 결과(HumanDesignCalculation 의 calculation)에서 2판 프로필을 만든다. 타입·내적 권위·프로파일의 뜻만 쓴다. */
export const humanDesignTraitProfileV2 = (chart) => buildHumanDesignTraitProfileV2(chart);
/** 체계별 프로필 여럿에서 함께 가리키는 성향을 먼저 말하는 프로필을 만든다. 아직 어떤 상품도 부르지 않는다. */
export const crossTraitProfileV2 = (profiles) => buildCrossTraitProfileV2(profiles);

/**
 * 성향 장 프롬프트에 덧붙일 근거 줄. traitFirst 가 'v1'·'v2' 가 아니면 [].
 * @param {object} chart buildSajuTemperamentProfile 이 받는 계산 사실
 * @param {{traitFirst?:string|null, seed?:string, fiveElements?:object}} options
 */
export function sajuTraitFirstLines(chart, { traitFirst = null, seed = '', fiveElements } = {}) {
  if (traitFirst === TRAIT_FIRST_META_V2) return traitProfilePromptLines(sajuTraitProfileV2(chart));
  if (traitFirst !== TRAIT_FIRST_META || !chart || typeof chart !== 'object') return [];
  try {
    return sajuTraitProfilePromptLines(buildSajuTraitProfile(chart, { seed, fiveElements }));
  } catch {
    // 근거 블록 실패가 생성 실패가 되면 안 된다 — 결과 미제공이 최악이다. 기존 프롬프트로 간다.
    return [];
  }
}

/**
 * Shadow 검증 — 로그용 값만 돌려준다. 결과 본문·전달·완성 판정에 쓰지 않는다. 절대 throw 하지 않는다.
 * @returns {null|{traitFirst:string, ok:boolean, issues:string[], headline:string}}
 */
export function traitFirstShadowCheck(chart, text, { traitFirst = null, seed = '', fiveElements } = {}) {
  if (traitFirst === TRAIT_FIRST_META_V2) {
    const profile = sajuTraitProfileV2(chart);
    if (!profile) return { traitFirst, ok: false, issues: ['profile_unavailable'], headline: '' };
    const { present } = findTraitInText(leadFacts(profile)[0], text);
    return { traitFirst, ok: present, issues: present ? [] : ['headline_missing'], headline: profile.headline.key };
  }
  if (traitFirst !== TRAIT_FIRST_META) return null;
  try {
    const profile = buildSajuTraitProfile(chart || {}, { seed, fiveElements });
    if (!profile) return { traitFirst, ok: false, issues: ['profile_unavailable'], headline: '' };
    return { traitFirst, ...checkTraitFirstSection(text, profile), headline: profile.headline.key };
  } catch {
    return { traitFirst, ok: false, issues: ['shadow_check_error'], headline: '' };
  }
}
