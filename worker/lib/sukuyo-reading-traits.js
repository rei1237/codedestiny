// 숙요 상담이 함께 쓰는 성향 근거와 전통 관계(2026-12-17). 새 상담에만 쓴다 — 저장된 상담은 llmMeta 에 남은 판으로 끝난다.
// 켜기: engine-rollout.js 의 NATAL_MANSION_LUNAR_TABLE_V1(본명숙)과 TRAIT_PROFILE_V2(상품 id). 둘 다 켜진 상품의 새 상담만 이 근거를 받는다.
// 🔴 숙을 안숙·위험숙·성숙으로 가르던 옛 분류는 근거가 없어 새 상담에 쓰지 않는다. 숙 분류는 전통 일곱 분류, 두 사람 사이는 여섯 관계와 자리·거리로만 말한다.
// 🔴 프로필이 없거나 본문에서 빠져도 결과를 막지 않는다. 빠진 성향은 덧붙이기만 한다.
import { natalMansionFromSukuyo, pinNatalMansionRule } from './natal-mansion.js';
import { pinTraitFirst, sukuyoTraitProfileV2, TRAIT_FIRST_META_V2 } from './trait-profile/index.js';
import { assignTraitFacts, missingTraitParagraphs, traitProfilePromptLines } from './trait-profile/frame.js';
import { RECOGNITION_VOICE } from './consultation-chart-reading.js';
import { getAmbientAiLocale } from './ai-locale-context.js';

/**
 * 상담을 시작할 때 정하는 판. existing 은 저장된 llmMeta(있으면 그 값을 따른다)이고, 새 상담이면 null 이다.
 * meta 는 새 상담의 llmMeta 에 넣을 값이다. 이미 있는 상담에는 빈 객체라 저장된 값을 건드리지 않는다.
 * @returns {{ mansionRule: string|null, traits: boolean, meta: object }}
 */
export function startSukuyoReading(existing, env, id) {
  const mansionRule = pinNatalMansionRule(existing, env, id);
  // 원고가 한국어라 다른 언어로 시작하는 새 상담에는 싣지 않는다(영냥이와 같은 기준). 시작한 상담은 저장된 판을 따른다.
  const readable = Boolean(existing) || /^ko/i.test(getAmbientAiLocale() || 'ko');
  const traits = Boolean(mansionRule) && readable && pinTraitFirst(existing, env, id) === TRAIT_FIRST_META_V2;
  return {
    mansionRule, traits,
    meta: existing ? {} : { ...(mansionRule ? { natalMansionRule: mansionRule } : {}), ...(traits ? { traitFirst: TRAIT_FIRST_META_V2, answerVoice: RECOGNITION_VOICE } : {}) },
  };
}

/** 계산 결과와 함께 저장할 성향 근거. 한 사람의 프로필을 못 만들면 그 자리는 null 이고 상담은 나간다. */
export function buildSukuyoTraits(personA, personB = null) {
  const profile = (sukuyo) => sukuyo && sukuyoTraitProfileV2(natalMansionFromSukuyo(sukuyo));
  return JSON.parse(JSON.stringify({ version: TRAIT_FIRST_META_V2, personA: profile(personA) || null, personB: profile(personB) || null }));
}

const PAIR_RULE = [
  '[두 사람을 말하는 순서]',
  '- 두 사람의 타고난 성향을 먼저 말하고, 그 두 성향이 만났을 때 생기는 장면으로 관계를 풀이한다. 관계 이름부터 꺼내지 않는다.',
  '- 두 사람에게 같은 분량과 같은 온도를 준다. 상대의 성향도 장면, 오해받는 점, 지키려는 마음, 장점, 약점, 도움이 되는 행동을 갖춰 말한다. 상대가 지금 무엇을 느끼는지는 지어내지 않는다.',
  '- 관계는 제공된 여섯 관계 이름(명·업태·영친·우쇠·안괴·성위)과 각자의 자리, 두 숙의 거리로만 말한다. 제공되지 않은 숙 분류나 길흉 등급을 만들지 않는다.',
];

/**
 * 프롬프트에 붙일 성향 줄. chapter 를 주면 그 묶음에 배정된 성향만 싣고, 첫 묶음이 아니면 앞에서 한 말을 되풀이하지 않게 한다.
 * @param {object|null|undefined} traits buildSukuyoTraits 결과(없으면 [])
 * @param {{ names?: string[], chapters?: {id:string, topic?:string}[], chapter?: string }} [options]
 */
export function sukuyoTraitLines(traits, { names = ['나', '상대'], chapters = null, chapter = '' } = {}) {
  if (!traits) return [];
  const people = [[traits.personA, names[0] || '나'], [traits.personB, names[1] || '상대']].filter(([profile]) => profile);
  if (!people.length) return [];
  const blocks = people.flatMap(([profile, name], index) => {
    const row = chapters ? assignTraitFacts(profile, chapters).find(({ id }) => id === chapter) : null;
    const lines = traitProfilePromptLines(profile, { ...(row ? { facts: row.facts, topicLine: row.topicLine } : {}), rule: index === people.length - 1 });
    const label = profile.headline.label;
    return lines.length ? [`<${name}>`, ...lines, ...(row && row.role !== 'lead' ? [`- 대표 성향 "${label}"은 첫 장에서 이미 말했다. 되풀이하지 말고 이 장의 주제로 이어 받는다.`] : [])]
      : [`<${name}>`, `- 대표 성향 "${label}"은 첫 장에서 이미 말했다. 이 장에서는 그 성향이 주제 안에서 드러나는 새 장면만 쓴다.`];
  });
  return [...blocks, ...(traits.personB ? PAIR_RULE : [])];
}

const WHO = { 나: '질문하신 분', 상대: '상대분' };
/** 본문에 빠진 대표 성향 문단. 다 있으면 "". 본문을 거절하거나 지우는 데 쓰지 않는다. */
export function missingSukuyoTraits(text, traits, names = ['나', '상대'], heading = (who) => `**${who}의 타고난 성향**\n\n`) {
  if (!traits) return '';
  const pair = Boolean(traits.personA && traits.personB);
  return [[traits.personA, names[0] || '나'], [traits.personB, names[1] || '상대']].flatMap(([profile, name]) => {
    const paragraphs = profile ? missingTraitParagraphs(profile, text) : [];
    return paragraphs.length ? [`${pair ? heading(WHO[name] || `${name}님`) : ''}${paragraphs.join('\n\n')}`] : [];
  }).join('\n\n');
}
