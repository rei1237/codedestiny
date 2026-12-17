// 별 체계 상담(자미·점성·베다·나크샤트라·휴먼 디자인)이 성향 묶음(consultation-trait-pack.js)을 쓰는 공통 손잡이(2026-12-17 2-4b).
// 🔴 묶음이 곧 판 고정이다. 묶음이 없으면 모든 함수가 빈 값·원문을 돌려주어 예전 지시문과 본문이 그대로다.
// 🔴 던지지 않는다. 보강이 실패하면 원문을 그대로 낸다.
import { GEMINI_INPUT_TOKEN_HARD_LIMIT } from '../../lib/gemini-input-token-limit.mjs';
import { TRAIT_PACK_VOICE, buildTraitPack, missingTraitText, traitPackOf, traitPackOn } from './consultation-trait-pack.js';
import { TRAIT_FIRST_META_V2 } from './trait-profile/index.js';

const PROMPT_BUDGET = Math.floor(GEMINI_INPUT_TOKEN_HARD_LIMIT * 0.95);
/** 입력 토큰의 보수적 어림. 한글 한 글자와 숫자 하나는 1, 나머지 ASCII 는 0.5. */
export const estimatePromptTokens = (text) => { let tokens = 0; for (const char of String(text ?? '')) tokens += char > '\x7f' || (char >= '0' && char <= '9') ? 1 : 0.5; return Math.ceil(tokens); };

/** 성향 줄은 입력 상한 안에서 가장 자세한 것을 싣는다: 0 전부, 1 짧은 사본, 2 대표 성향의 이름만. @param {string} systemPrompt @param {(level:0|1|2)=>string} build */
export function traitPromptWithinBudget(systemPrompt, build) {
  const system = estimatePromptTokens(systemPrompt);
  for (const level of [0, 1]) { const prompt = build(level); if (system + estimatePromptTokens(prompt) <= PROMPT_BUDGET) return prompt; }
  return build(2);
}

/**
 * 새 상담의 llmMeta 에 함께 저장할 값. 스위치가 꺼졌거나 한국어가 아니거나 성향을 만들지 못하면 {} — 예전 방식으로 시작한다.
 * @param {Record<string, any>} env @param {string} id 상품 id(TRAIT_PROFILE_V2) @param {string} locale
 * @param {{profile:()=>(object|null|(object|null)[]), chapters:object[], speech?:'haeyo'|'hae'|'haera'|'hamnida'}} input 두 체계를 함께 읽는 상품은 profile 이 배열을 준다
 */
export function traitStartMeta(env, id, locale, { profile, chapters, speech = 'haeyo' }) {
  try {
    const own = traitPackOn(env, id, locale) ? profile() : null;
    const traitPack = own && buildTraitPack({ profiles: [own].flat(), chapters, speech });
    return traitPack ? { answerVoice: TRAIT_PACK_VOICE, traitFirst: TRAIT_FIRST_META_V2, traitPack } : {};
  } catch {
    return {};
  }
}

// 본문이 소제목(### · ● · **제목** · 마침표 없는 짧은 첫 줄)으로 시작하면 그 줄 뒤에 넣는다.
const HEADING = /^(?:#{1,6}\s[^\n]*|●[^\n]{0,60}|\*\*[^*\n]{1,60}\*\*|[^\n.!?…]{1,40})\n+/u;
export function withOpeningTrait(body, extra) {
  const text = String(body ?? ''), heading = extra ? text.match(HEADING)?.[0] || '' : '';
  return extra ? `${heading}${extra}\n\n${text.slice(heading.length)}` : text;
}

/**
 * 다 쓴 상담에 빠진 성향 문장. 검사와 교정이 모두 끝난 뒤에 부른다.
 * @param {object|null|undefined} pack @param {{id:string, text:string}[]} rows 상담에 나오는 순서대로
 * @returns {Record<string, string>} 장 id → 그 장 앞에 더할 글. 다 있으면 {}.
 */
export function traitAdditions(pack, rows) {
  const out = {};
  if (!traitPackOf(pack)) return out;
  const spoken = [];
  for (const { id, text } of rows) {
    const extra = missingTraitText(pack, id, text, spoken.join(' '));
    if (extra) out[id] = extra;
    spoken.push(extra, String(text ?? ''));
  }
  return out;
}
