// 공통 프롬프트 레이어가 결과에 면책·유보를 끌어내는 지시를 다시 품지 않는지 본다(docs/context/consultation-voice.md 6항, 2.4-0).
// LLM·DB·CMS 를 부르지 않는다. 문구가 아니라 조립된 지시문을 검사한다.
import '../../scripts/lib/mock-network-guard.cjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as personas from '../../worker/lib/expert-character-persona-text.js';
import { ANSWER_VOICE_VERSION, answerVoiceBlock } from '../../worker/lib/consultation-answer-contract.js';
import { CONSULTATION_SERVICE_SCOPES } from '../../worker/lib/consultation-life-editorial.js';
import { questionFitBlock } from '../../worker/lib/question-fit.js';
import { expertSubchapterPromptText } from '../../worker/lib/expert-subchapter-prompt.js';
import { followupSolutionPromptText } from '../../worker/lib/followup-solution-prompt.js';
import { REASONING_OUTPUT_RULE_LINES, buildEvidenceRuleLines, buildReasoningFormatLines, buildReasoningSectionRuleLines } from '../../worker/lib/fortune-reasoning-contract.js';
import { buildZiweiPersonalityContextLines } from '../../worker/lib/ziwei-personality-context.js';
import { CONSULTATION_COUNSEL_GUIDE } from '../../lib/fortune/consultation-counsel.mjs';

// 모델에게 유보를 쓰라고 시키는 꼴. 쓰지 말라는 지시("…을 쓰지 않는다")에 인용된 말은 걸리지 않는다.
const ASKS_FOR_HEDGE = [
  /한계(?:를|가|만|와|도)?[^.\n]{0,24}(?:밝|알려|덧붙|설명|말한다|문장)/u,
  /경향으로(?:만)?\s*(?:표현|서술|말|다루)/u,
  /가능성(?:으로|이\s*높습니다)/u,
  /(?:단정|확정)하지\s*말고/u,
  /운명을\s*(?:단정|확정)/u,
  /(?:라고|임을|다고)\s*밝힌다/u,
  /나타날\s*수\s*있습니다/u,
  /one limit|state (?:only )?the (?:unsupported|comparison)|State unsupported limits/iu,
];
const KEPT_SAFETY = '- 건강은 질병을 단정하지 말고 생활 리듬과 회복 습관의 취약 경향으로만 다룬다.';
const chart = { bodyPalace: '부부궁', palaces: [{ name: '명궁', mainStars: ['자미'] }, { name: '부부궁', mainStars: ['태양'] }] };

const layer = () => {
  const out = {
    reasoning: [...REASONING_OUTPUT_RULE_LINES, ...buildEvidenceRuleLines({ groups: [] }), ...buildReasoningSectionRuleLines(), ...buildReasoningFormatLines()].join('\n'),
    ziwei: buildZiweiPersonalityContextLines(chart).join('\n'),
    subchapter: `${expertSubchapterPromptText()}\n${expertSubchapterPromptText({ compact: true })}`,
    followup: followupSolutionPromptText(),
    counsel: CONSULTATION_COUNSEL_GUIDE,
    fitKo: questionFitBlock({ service: 'love-tarot', question: '강아지 이름을 무엇으로 지을까요?' }),
    fitEn: questionFitBlock({ service: 'love-tarot', question: 'Should I change jobs this year?', locale: 'en' }),
  };
  for (const locale of ['ko', 'en']) for (const service of Object.keys(CONSULTATION_SERVICE_SCOPES)) {
    out[`voice:${locale}:${service}`] = answerVoiceBlock(ANSWER_VOICE_VERSION, { service, locale, master: 'yeoni', domains: ['saju', 'ziwei', 'vedic', 'sukuyo'] });
  }
  for (const [name, value] of Object.entries(personas)) {
    if (/_PERSONA_(?:KO|EN)$/.test(name)) out[name] = value;
    if (/^FUSION_VOICE_KO/.test(name)) for (const [key, text] of Object.entries(value)) out[`${name}.${key}`] = text;
  }
  return out;
};

test('no shared prompt block asks the model for a disclaimer, limit note or hedge', () => {
  const blocks = layer();
  assert.ok(Object.keys(blocks).length > 80, 'the shared layer must actually be assembled');
  for (const [name, text] of Object.entries(blocks)) {
    assert.ok(text, name);
    const body = text.split(KEPT_SAFETY).join('');
    for (const pattern of ASKS_FOR_HEDGE) assert.doesNotMatch(body, pattern, `${name} ${pattern}`);
  }
});

test('every master speaks with certainty and an evidence-based sense of mystery, and says each point once', () => {
  const blocks = layer();
  for (const [name, text] of Object.entries(blocks)) {
    if (name === 'ziwei' || name.startsWith('fit') || ['subchapter', 'followup'].includes(name)) continue;
    const korean = !/^voice:en:|_EN$/.test(name);
    assert.match(text, korean ? /신비/ : /myster/i, name);
    assert.match(text, korean ? /쉬운 말|한 번에 알아듣/ : /plain words/, name);
    assert.match(text, korean ? /같은 (?:뜻의 )?해석과 조언은/ : /each piece of advice once/, name);
  }
});

test('the current voice states temperament, joins weakness to help and keeps one safety line', () => {
  const ko = answerVoiceBlock(ANSWER_VOICE_VERSION, { master: 'neo' });
  assert.match(ko, /타고난 성향은 근거를 들어 분명하게 말한다/);
  assert.match(ko, /약점을 짚은 뒤에는 이렇게 하면 도움이 된다고 실제 행동을 바로 잇는다/);
  assert.equal(ko.split('사망·질병 예언, 의료·법률·투자 지시, 합격·수익 보장은').length, 2);
  const en = answerVoiceBlock(ANSWER_VOICE_VERSION, { master: 'neo', locale: 'en' });
  assert.match(en, /Do not write disclaimers or hedges/);
  assert.match(en, /Never foretell death or illness/);
});
