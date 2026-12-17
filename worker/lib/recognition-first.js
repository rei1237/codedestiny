// 출생 판 없이 계산된 입력으로 읽는 상담(토템·손금·반려동물·해몽·요가)의 "알아봐 주기 먼저"(2026-12-17 2-5b, docs/context/trait-first.md).
// 새 한국어 상담이 시작할 때 스위치(TRAIT_PROFILE_V2)를 한 번 읽어 answer-voice-v6 을 기록에 저장한다. 생성·재시도·재개는 저장값만 읽는다.
// 🔴 알아보는 말의 근거는 계산된 입력(뽑힌 카드·판독된 선·기질 계산·꿈 장면·적어 준 몸 상태)뿐이다. 지나간 일을 지어내지 않는다.
// 🔴 저장값이 없는 기록은 예전 지시문을 글자 그대로 쓴다.
import { TRAIT_PACK_VOICE, traitPackOn } from './consultation-trait-pack.js';

/** 새 상담이 알아봐 주기 판으로 시작하면 'answer-voice-v6', 아니면 null. 한국어이고 상품 id 가 스위치에 있을 때만. */
export const recognitionVoice = (env, id, locale = 'ko') => (traitPackOn(env, id, locale) ? TRAIT_PACK_VOICE : null);

const NO_INVENTION = '지나간 일·가족사·직업·연애 상태·다른 사람의 속마음은 지어내지 않고, 다른 입력에 넣어도 맞는 말은 쓰지 않는다.';

/**
 * 계산된 입력에서 뽑은 알아보는 근거 블록. 근거가 없으면 ''.
 * @param {string} title 무엇을 알아보는지 @param {string[]} facts 근거 줄 @param {string} how 어디서 어떻게 쓰는지
 */
export function recognitionBlock(title, facts, how) {
  const rows = facts.map((fact) => String(fact ?? '').replace(/\s+/gu, ' ').trim()).filter(Boolean);
  return rows.length ? [`[알아봐 주기 근거 — ${title}]`, ...rows.map((row) => `- ${row}`), `- 쓰는 법: ${how} ${NO_INVENTION}`].join('\n') : '';
}
