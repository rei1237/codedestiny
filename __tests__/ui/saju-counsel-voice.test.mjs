import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SAJU_COUNSEL_SAMPLE_PATH, rehearseSajuCounsel, renderSajuCounselSample } from '../../scripts/saju-counsel-voice-rehearse.mjs';
import { scoreSample } from '../../scripts/verify-consultation-voice.mjs';
import { SAJU_COUNSEL_MOCK_RESULT, SAJU_COUNSEL_MOCK_SECTIONS } from '../../scripts/fixtures/saju-counsel-mock.mjs';
import { SAJU_COUNSEL_SECTION_GROUPS, SAJU_COUNSEL_SYSTEM_PROMPT, buildSajuCounselFacts, buildSajuCounselPromptSuffix, finishSajuCounselSection, readSajuCounselPractice } from '../../worker/lib/saju-ai-counsel.js';
import { SAJU_AI_SECTION_GROUPS, buildSajuAIPromptWithDomain, getTenGodFromDayMaster, selectSajuPromptAuthority } from '../../worker/lib/saju-ai-prompt.js';

const entry = JSON.parse(readFileSync('config/consultation-voice-manifest.json', 'utf8')).products.saju_ai_question_prompt;
const factsFor = (sajuResult, readingYear = 2026) => buildSajuCounselFacts({
  factSnapshot: buildSajuAIPromptWithDomain({ question: '이직을 할까요?', sajuResult, domain: 'career', sajuAuthority: selectSajuPromptAuthority(sajuResult, { enabled: true }) }).factSnapshot,
  sajuResult, readingYear,
});

test('the committed sample equals a fresh run through the real correction code', () => {
  assert.equal(readFileSync(SAJU_COUNSEL_SAMPLE_PATH, 'utf8').replace(/\r\n/g, '\n'), renderSajuCounselSample(), 'run node scripts/saju-counsel-voice-rehearse.mjs --write');
  assert.equal(entry.status, 'enforced');
  assert.deepEqual(scoreSample(JSON.parse(renderSajuCounselSample()), entry), []);
});

test('mutation: the scorer fails when temperament is not first or the corrections are bypassed', () => {
  const { sample } = rehearseSajuCounsel();
  const swapped = { ...sample, chapters: [sample.chapters[1], sample.chapters[0], ...sample.chapters.slice(2)] };
  assert.match(scoreSample(swapped, entry).join('\n'), /temperament-first/);
  const raw = { ...sample, chapters: sample.chapters.map((chapter, index) => (index === 1 ? { ...chapter, paragraphs: SAJU_COUNSEL_MOCK_SECTIONS.answer_core.split('2. 질문에 대한 핵심 답변\n')[1].split('\n') } : chapter)) };
  assert.match(scoreSample(raw, entry).join('\n'), /hedge\(/);
});

test('version 3 keeps the chapters, calls and length targets of version 2 and swaps only the first two', () => {
  const titles = (groups) => groups.flatMap((group) => group.chapters.map((chapter) => chapter.title));
  const before = titles(SAJU_AI_SECTION_GROUPS), after = titles(SAJU_COUNSEL_SECTION_GROUPS);
  assert.deepEqual(after, [before[1], before[0], ...before.slice(2)]);
  SAJU_COUNSEL_SECTION_GROUPS.forEach((group, index) => {
    const old = SAJU_AI_SECTION_GROUPS[index];
    assert.deepEqual([group.key, group.targetMinChars, group.maxChars], [old.key, old.targetMinChars, old.maxChars]);
  });
});

test('the prompt names 대운·세운 with 간지 and period and carries no disclaimer orders', () => {
  const { prompt } = rehearseSajuCounsel();
  assert.match(prompt, /지금 대운: 34세부터\(2023~2032년\) 임진\(壬辰\) 대운/);
  assert.match(prompt, /올해: 2026년 병오\(丙午\)/);
  assert.doesNotMatch(prompt, /(?:용신|격국|종격) 후보|보류|미평가|pending|not-evaluated|불확실성|확정하지 말고/);
  assert.match(SAJU_COUNSEL_SYSTEM_PROMPT, /합격·수익·결혼을 보장하지 않습니다/);
  assert.match(buildSajuCounselPromptSuffix(SAJU_COUNSEL_SECTION_GROUPS.at(-1)), /\[\[CD_ACTION_PLAN_V1\]\]/);
});

test('every ten-god row equals the engine table', () => {
  const stems = [...'甲乙丙丁戊己庚辛壬癸'];
  const line = factsFor(SAJU_COUNSEL_MOCK_RESULT).lines.find((row) => row.startsWith('- 십성표'));
  for (const stem of stems) assert.ok(line.includes(`${stem} ${getTenGodFromDayMaster('己', stem)}`), `${stem}: ${line}`);
});

test('a 대운 list that does not follow the month pillar is left out; an unknown hour names no hour pillar', () => {
  const quantumMyeongli = { ...SAJU_COUNSEL_MOCK_RESULT.engineContext.quantumMyeongli };
  const broken = { ...SAJU_COUNSEL_MOCK_RESULT, engineContext: { quantumMyeongli: { ...quantumMyeongli, daewun: quantumMyeongli.daewun.map((row, index) => (index === 3 ? { ...row, gan: '甲', zhi: '子' } : row)) } } };
  assert.ok(!factsFor(broken).lines.some((line) => /대운:/.test(line)));
  const { h, ...pillars } = SAJU_COUNSEL_MOCK_RESULT.pillars;
  const lines = factsFor({ ...SAJU_COUNSEL_MOCK_RESULT, pillars }).lines.join('\n');
  assert.doesNotMatch(lines, /시주|미상/);
});

test('the practice block becomes readable rows in chapter 11, also when the closing tag was cut off', () => {
  const group = SAJU_COUNSEL_SECTION_GROUPS.at(-1);
  for (const raw of [SAJU_COUNSEL_MOCK_SECTIONS.strategy_action, SAJU_COUNSEL_MOCK_SECTIONS.strategy_action.replace('[[/CD_ACTION_PLAN_V1]]\n', '')]) {
    const { text } = finishSajuCounselSection(raw, group);
    assert.doesNotMatch(text, /CD_ACTION_PLAN_V1/);
    assert.equal(readSajuCounselPractice(text).actionPlan.length, 4);
    assert.ok(text.indexOf('4주 차 |') < text.indexOf('12. 마지막 한마디'));
    assert.match(text, /\[\[CD_PERSONA_SUMMARIES_V1\]\]/);
  }
});
