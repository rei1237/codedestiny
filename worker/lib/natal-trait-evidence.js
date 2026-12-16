// 초융합·연이/네오 운명 상담·인연의 서가 함께 쓰는 타고난 성향 근거(2026-12-17).
//
// 승인 판정(sajuAuthority)이 붙은 주문은 판정 규칙만 받고 성향 근거가 빠져 있었다. "규칙 또는 성향"을 "규칙과 성향"으로 바꾸는 줄을 만든다.
// 🔴 기록을 시작할 때 한 번 만들어 글자 그대로 저장한다. 생성·재시도·재개는 저장한 줄만 읽는다. 원고가 나중에 바뀌어도
//    한 상담 안에서 근거가 섞이지 않고, 줄이 없는 옛 기록은 시작한 판의 지시문 그대로 끝난다.
// 🔴 던지지 않는다. 실패하면 빈 배열이라 이 줄만 빠지고 상담은 나간다.
import { buildSignatureFacts } from './signature-counsel.js';
import { natalTraitFactsOn } from './engine-rollout.js';

export const NATAL_TRAIT_RULE = '이 성향 줄은 뜻만 쓰고 손님의 상황에 맞게 다시 쓴다. 장점과 약점을 짝으로 말하고, 약점 뒤에는 도움이 되는 일을 잇는다. 줄의 표기와 대괄호 제목은 본문에 옮기지 않는다.';
// 세 상품 모두 계산값 자리에 이미 있는 줄이라 되풀이하지 않는다(입력 토큰 상한에 가까운 주문이 있다).
const CHART_LINE = /^- (?:네 기둥|자리마다의 십성|십성표|겉으로 드러난 오행)/u;
const TEN_GOD_LINE = /^- \S{2}의 성향\(/u;

/**
 * 새 기록에 저장할 한 사람의 성향 근거 줄.
 * @param {object} env 스위치 NATAL_TRAIT_FACTS_V1 을 읽는 환경.
 * @param {string} id 소비처 id: fusion | guardian | love-codex.
 * @param {{ pillars?: object, authority?: object|null, compact?: boolean }} person pillars 는 간지 문자열이나 { stem, branch }(없으면 authority 의 기둥).
 *   생시 미상이면 hour 를 비운다. 십성 풀이와 쓰는 법을 따로 싣는 상품은 compact 로 겹치는 줄을 뺀다.
 * @returns {string[]}
 */
export function natalTraitLines(env, id, { pillars, authority = null, compact = false } = {}) {
  if (!natalTraitFactsOn(env, id)) return [];
  try {
    const { lines } = buildSignatureFacts({ pillars: pillars || authority?.pillars, authority, yearCount: 0, innate: true, seed: id });
    const kept = lines.filter((line) => !CHART_LINE.test(line) && !(compact && TEN_GOD_LINE.test(line)));
    return kept.length ? ['[타고난 성향 근거]', ...kept, ...(compact ? [] : [NATAL_TRAIT_RULE])] : [];
  } catch {
    return [];
  }
}

/** 저장된 줄만 돌려준다. 없거나 모양이 다르면 빈 배열(옛 기록). */
export const pinnedNatalTraitLines = (value) => (Array.isArray(value) ? value.filter((line) => typeof line === 'string' && line) : []);
