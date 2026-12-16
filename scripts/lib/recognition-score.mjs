// 채점기 규칙 8 "알아봐 주기"(docs/context/consultation-voice.md 규칙 13). answer-voice-v6 표본에만 건다.
// 🔴 개발 중 검사다. 판정이 낱말 겹침이라 뜻이 같은 다른 말을 다 알아보지 못한다. 생성 결과를 거절하거나 막는 데 쓰지 않는다.
import { isActionSentence, sentencesOf, weaknessFollowUp } from '../../lib/consultation/weakness-help.mjs';
import { classifyUniversalTrait } from '../../lib/consultation/universal-traits.mjs';
import { findTraitInText, traitStepIndex, TRAIT_STEPS } from '../../worker/lib/trait-profile/frame.js';

export const RECOGNITION_SAMPLE_VOICE = 'answer-voice-v6';
const READINGS = ['natal', 'tarot', 'oracle'];
const OPEN_WITHIN = 3; // 그림 한 문장이 앞에 올 수 있어 첫 네 문장까지 본다.
const QUESTION_STOP = new Set(['될까', '할까', '좋을', '언제', '어떻', '무엇', '어떤', '지금', '올해', '내년', '제가', '저는', '나는', '내가', '이번', '앞으', '하면', '해도', '있을', '괜찮']);
const list = (value) => (Array.isArray(value) ? value : []).filter((item) => typeof item === 'string' && item.trim());
const topicStems = (question) => [...new Set((String(question || '').match(/[가-힣]{2,}/g) || []).map((word) => word.slice(0, 2)).filter((stem) => !QUESTION_STOP.has(stem)))];

/**
 * v6 표본의 "약점 → 도움". 약점 뒤에 따라 할 행동 문장이 오면 된다("이렇게 하면 도움이 돼요" 같은 표지는 없어도 된다).
 * 표지를 요구하면 장마다 같은 이음말이 되풀이된다. 옛 판 표본은 weaknessFollowUp 그대로다.
 */
export function weaknessThenAction(paragraphs) {
  const { weakness, followed } = weaknessFollowUp(paragraphs);
  if (!weakness || followed) return { weakness, followed: true };
  const sentences = sentencesOf(paragraphs);
  return { weakness, followed: sentences.slice(sentences.indexOf(weakness) + 1).some(isActionSentence) };
}

/** 표본의 recognition 블록 모양. 모르는 값은 조용히 넘기지 않는다. */
function shapeIssues(recognition) {
  if (!recognition || typeof recognition !== 'object') return ['recognition: a v6 sample needs a recognition block {reading, question, facts}'];
  const issues = [];
  if (!READINGS.includes(recognition.reading)) issues.push(`recognition: reading must be ${READINGS.join('|')}`);
  if (!topicStems(recognition.question).length) issues.push('recognition: question is missing or has no topic word');
  const facts = Array.isArray(recognition.facts) ? recognition.facts : [];
  if (!facts.length) issues.push('recognition: facts from the calculation are missing');
  const needed = recognition.reading === 'oracle' ? ['scene'] : ['scene', 'need', 'strength', 'weakness', 'help'];
  facts.forEach((fact, index) => {
    if (!fact?.key || !fact?.evidence) issues.push(`recognition: facts[${index}] needs key and evidence`);
    for (const step of needed) if (!list(fact?.[step]).length) issues.push(`recognition: facts[${index}] needs ${step}`);
  });
  return issues;
}

/**
 * @param {object} sample answerVoice 가 answer-voice-v6 인 표본
 * @param {{leadRoles?:string[]}} entry
 * @returns {string[]}
 */
export function scoreRecognition(sample, entry = {}) {
  const shape = shapeIssues(sample.recognition);
  if (shape.length) return shape;
  const { reading, question } = sample.recognition;
  const facts = sample.recognition.facts.map((fact) => ({ ...fact, ...Object.fromEntries(TRAIT_STEPS.map((step) => [step, list(fact[step])])) }));
  const issues = [];
  const chapters = (sample.chapters || []).filter((chapter) => Array.isArray(chapter?.paragraphs));
  for (const [index, chapter] of chapters.entries()) for (const sentence of sentencesOf(chapter.paragraphs)) {
    const hit = classifyUniversalTrait(sentence);
    if (hit) issues.push(`recognition: chapters[${index}] fits anyone (${hit.category}): "${sentence}"`);
  }
  const at = chapters.findIndex((chapter) => !(entry.leadRoles || []).includes(chapter.role));
  if (at < 0) return [...issues, 'recognition: no opening chapter'];
  const paragraphs = chapters[at].paragraphs;
  const sentences = sentencesOf(paragraphs);
  // 첫 장에서 알아본 사실. 대표 성향이 아니어도 계산에서 나온 사실이면 된다.
  const openings = facts.map((fact) => ({ fact, index: traitStepIndex(fact, 'scene', sentences) })).filter((row) => row.index >= 0).sort((a, b) => a.index - b.index);
  const lead = openings[0];
  if (!lead) issues.push('recognition: the opening shows no everyday scene from the calculated facts');
  else if (lead.index > OPEN_WITHIN) issues.push(`recognition: the first scene comes only at sentence ${lead.index + 1}`);
  const stems = topicStems(question);
  const answer = sentences.findLastIndex((sentence) => stems.some((stem) => sentence.includes(stem)));
  if (answer < 0) issues.push(`recognition: the opening never answers the question "${question}"`);
  else if (lead && answer < lead.index) issues.push('recognition: the opening answers before it recognises the person');
  if (reading === 'oracle') return issues;
  if (lead) {
    const { steps } = findTraitInText(lead.fact, paragraphs);
    for (const [step, name] of [['need', 'the inner motive'], ['strength', 'the strength'], ['weakness', 'the weakness'], ['help', 'the helpful action']]) {
      if (!steps.includes(step)) issues.push(`recognition: the opening names ${lead.fact.key} without ${name}`);
    }
    const weak = traitStepIndex(lead.fact, 'weakness', sentences), help = traitStepIndex(lead.fact, 'help', sentences);
    if (weak >= 0 && help >= 0 && help < weak) issues.push(`recognition: help for ${lead.fact.key} comes before its weakness`);
    if (weak >= 0 && answer >= 0 && answer < weak) issues.push('recognition: the answer comes before the strength and weakness it should rest on');
    chapters.forEach((chapter, index) => {
      if (index > at && traitStepIndex(lead.fact, 'scene', sentencesOf(chapter.paragraphs)) >= 0) issues.push(`recognition: chapters[${index}] repeats the opening trait ${lead.fact.key}`);
    });
  }
  if (!weaknessThenAction(paragraphs).followed) issues.push('recognition: the opening names a weakness and never says what helps');
  return issues;
}
