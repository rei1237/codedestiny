// 고급 궁합의 새 상담: 두 사람의 타고난 성향으로 첫 장을 연다(2026-12-17 2-3b).
// 장 수(네 장)와 분량은 판매 화면의 약속이라 그대로 두고, 첫 장의 첫 절과 지시 문구만 바꾼다.
// 🔴 저장한 사실에 traitReading 이 없는 상담은 예전 장 구성과 지시문을 글자 그대로 쓴다.
import { appendAnswerVoice } from './consultation-answer-contract.js';
import { calculateSajuCompatPremiumFacts } from './saju-compat-premium-facts.js';
import { SAJU_COMPAT_PREMIUM_SYSTEM_PROMPT, SAJU_COMPAT_PREMIUM_TRAIT_GROUPS, buildSajuCompatPremiumGroupPrompt } from './saju-compat-premium-prompt.js';
import { missingSajuPairTraits, sajuPairLines, sajuPairReadingOf, startSajuPairReading } from './saju-pair-traits.js';

const SERVICE = 'saju-compat-premium';
// 첫 장에서 두 사람을 깊게 알아보고, 뒤 장은 그 주제에 맞는 다른 성향 하나로 연다.
const PLAN = [{ id: 'overview' }, { id: 'temperament', topic: 'people' }, { id: 'trust', topic: 'love' }, { id: 'timing', topic: 'decision' }];
// 성향을 넣는 절의 자리. 신뢰 장의 첫 절은 상대를, 둘째 절은 두 사람의 약속을 다룬다.
const PLACE = { overview: { self: 0, partner: 0 }, temperament: { self: 1, partner: 1 }, trust: { self: 1, partner: 0 }, timing: { self: 1, partner: 1 } };

/** 새 상담의 사실. 성향을 실을 수 있으면 함께 저장하고, 그때만 보류·후보 표기를 뺀 판정 문구를 쓴다. */
export function startSajuCompatPremiumFacts(env, input, { locale = 'ko', ...options } = {}) {
  const facts = calculateSajuCompatPremiumFacts(input, options);
  const source = (row) => ({ pillars: row.pillars, timeUnknown: row.timeUnknown });
  const reading = startSajuPairReading(env, SERVICE, { locale, self: source(facts.self), partner: source(facts.partner), chapters: PLAN, partnerChapters: PLAN });
  if (!reading) return facts;
  const next = calculateSajuCompatPremiumFacts(input, { ...options, counselWording: true });
  // 결과 화면의 면책 줄도 새 상담에는 싣지 않는다.
  return { ...next, partnerTemperament: { ...next.partnerTemperament, caution: '' }, traitReading: reading };
}

/** 이 상담이 쓸 장 계획과 지시문. */
export function sajuCompatPremiumRequest(facts, group, { repairLines } = {}) {
  const reading = sajuPairReadingOf(facts?.traitReading);
  if (!reading) return { group, systemPrompt: SAJU_COMPAT_PREMIUM_SYSTEM_PROMPT, prompt: buildSajuCompatPremiumGroupPrompt(facts, group, { repairLines }) };
  const plan = SAJU_COMPAT_PREMIUM_TRAIT_GROUPS.find((row) => row.key === group.key) || group;
  const place = PLACE[plan.key] || {}, at = (who) => `"${plan.sections[place[who]]?.title}"`;
  const traitLines = [...sajuPairLines(reading, plan.key),
    ...(plan.key === PLAN[0].id ? [] : [place.self === place.partner ? `- 두 사람의 성향은 ${at('self')}에서 쓴다.` : `- 본인의 성향은 ${at('self')}, 상대의 성향은 ${at('partner')}에서 쓴다.`])];
  return { group: plan, prompt: buildSajuCompatPremiumGroupPrompt(facts, plan, { repairLines, traitLines }),
    systemPrompt: appendAnswerVoice(TRAIT_SYSTEM_PROMPT, reading.answerVoice, { master: 'yeoni', service: SERVICE, domains: ['saju'] }) };
}
const TRAIT_SYSTEM_PROMPT = [
  ['말투는 따뜻하고 단정한 존댓말입니다. 겁주거나 단정하지 않고, 상대를 비난하지 않습니다.', '말투는 확신에 차고 신비로우면서 따뜻한 존댓말입니다. 겁주지 않고, 상대를 비난하지 않습니다.'],
  ['상대의 실제 행동(외도·배신 등)을 판정하거나 예언하지 않습니다. 명식은 경향일 뿐이며 대화와 신뢰가 더 중요한 근거라고 안내합니다.', '상대의 실제 행동(외도·배신 등)은 꺼내지 않습니다. 타고난 성향은 현재형으로 분명히 말하고, 면책 문장은 쓰지 않습니다.'],
  ['출생 시각을 모르는 사람이 있으면 시주를 쓰지 않고, 그 한계를 한 번만 짧게 밝힙니다.', '시주가 적히지 않은 사람의 시주는 꺼내지 않고, 그 사실을 해명하지도 않습니다.'],
].reduce((text, [from, to]) => text.replace(from, to), SAJU_COMPAT_PREMIUM_SYSTEM_PROMPT);

/** 받은 장에 성향이 빠졌으면 저장한 문장을 그 절의 첫머리에 더한다. 판정이 모두 끝난 뒤라 분량·반복 판정에 들어가지 않고, 실패하면 장은 그대로다. */
export function supplementSajuCompatPremiumTraits(row, facts, spoken = '') {
  if (!row?.ok || !sajuPairReadingOf(facts?.traitReading)) return row;
  try {
    const sections = row.sections.map((item) => ({ ...item }));
    const missing = missingSajuPairTraits(facts.traitReading, row.key, sections.map((item) => item.body).join('\n'), spoken);
    for (const { who, text } of [...missing].reverse()) {
      const target = sections[PLACE[row.key]?.[who] ?? 0] || sections[0];
      target.body = `${text}\n\n${target.body}`;
    }
    return missing.length ? { ...row, sections, traitAdded: missing.map((item) => item.who) } : row;
  } catch {
    return row;
  }
}
