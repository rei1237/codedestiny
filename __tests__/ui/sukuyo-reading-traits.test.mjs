// 숙요 새 상담(월숙표 + 성향 2판): 시작할 때 판을 정하고, 두 사람의 성향을 먼저 말하고, 근거 없는 숙 분류를 쓰지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { __sukuyoCompatibilityAiTestUtils as ai } from '../../worker/routes/sukuyo-compatibility-ai.js';
import { buildSukuyoAiCompatibility } from '../../worker/lib/sukuyo-ai-calculation.js';
import { buildSukuyoTraits, missingSukuyoTraits, startSukuyoReading, sukuyoTraitLines } from '../../worker/lib/sukuyo-reading-traits.js';
import { traitCustomerParagraphs } from '../../worker/lib/trait-profile/frame.js';

const ID = 'sukuyo-compatibility-ai';
const ON = { NATAL_MANSION_LUNAR_TABLE_V1: 'true', TRAIT_PROFILE_V2: ID, CONSULTATION_ANSWER_VOICE_V1: 'true', TRAIT_FIRST_SAJU: 'true' };
const BODY = { consultationType: 'compatibility', personA: { name: '민지', gender: 'female', birthDate: '1990-05-15', calendarType: 'solar' }, personB: { name: '준호', gender: 'male', birthDate: '1988-03-08', calendarType: 'solar' }, relationshipType: '연인', topic: '전체 궁합', question: '오래 이어가려면 무엇을 조심해야 할까요?' };
const input = ai.normalizeInput(BODY);
const lit = await ai.calculateSukuyo(input, {}, '', 'lunar-table-v1', true);
const old = await ai.calculateSukuyo(input);

test('a new consultation fixes its mansion rule, trait edition and voice; a started one keeps what it stored', () => {
  assert.deepEqual(startSukuyoReading(null, ON, ID), { mansionRule: 'lunar-table-v1', traits: true, meta: { natalMansionRule: 'lunar-table-v1', traitFirst: 'v2', answerVoice: 'answer-voice-v6' } });
  assert.deepEqual(startSukuyoReading({}, ON, ID), { mansionRule: null, traits: false, meta: {} });
  assert.deepEqual(startSukuyoReading({ natalMansionRule: 'lunar-table-v1', traitFirst: 'v2' }, {}, ID), { mansionRule: 'lunar-table-v1', traits: true, meta: {} });
  // 성향은 월숙표 본명숙에만 붙는다. 둘 중 하나만 켜면 옛 글이 나간다.
  assert.equal(startSukuyoReading(null, { ...ON, NATAL_MANSION_LUNAR_TABLE_V1: '' }, ID).traits, false);
  assert.equal(startSukuyoReading(null, { ...ON, TRAIT_PROFILE_V2: '' }, ID).traits, false);
});

test('a consultation without the trait evidence keeps the original calculation shape', () => {
  assert.equal(old.traits, undefined);
  assert.equal(old.personASukuyo.rule, undefined);
  assert.match(ai.buildSectionGroupPrompt(input, old, ai.SUKUYO_SECTION_GROUPS[0]), /숙 그룹/);
});

test('the new prompts start from both people and carry no ungrounded mansion class', () => {
  const prompts = ['nature', 'attraction', 'flow', 'karma', 'outlook'].map((id, index) => ai.buildSectionGroupPrompt(input, lit, { ...ai.SUKUYO_SECTION_GROUPS[index], id, questionOwner: !index }, { planVersion: 2 }));
  for (const text of [...prompts, ai.buildSummaryPrompt(input, lit, { planVersion: 2 }), ai.buildFirstPrompt(input, lit)]) {
    assert.doesNotMatch(text, /안숙|위험숙|"성숙"|숙 그룹|음양|degree_strength/);
    assert.match(text, /<민지>[\s\S]*<준호>[\s\S]*두 사람의 타고난 성향을 먼저 말하고/);
  }
  const heads = [lit.traits.personA, lit.traits.personB].map((profile) => profile.headline.scene[0]);
  for (const scene of heads) {
    assert.ok(prompts[0].includes(scene));
    for (const later of prompts.slice(1)) assert.ok(!later.includes(scene), '뒤 묶음이 첫 장의 성향을 되풀이한다');
  }
});

test('a missing trait is added in front and never blocks the answer', () => {
  const said = [lit.traits.personA, lit.traits.personB].flatMap((profile) => traitCustomerParagraphs(profile)).join('\n\n');
  assert.equal(missingSukuyoTraits(said, lit.traits, ['민지', '준호']), '');
  const added = missingSukuyoTraits('두 분은 우쇠 관계입니다.', lit.traits, ['민지', '상대']);
  assert.match(added, /\*\*민지님의 타고난 성향\*\*[\s\S]*\*\*상대분의 타고난 성향\*\*/);
  assert.equal(missingSukuyoTraits('본문', null), '');
  // 표 밖의 날짜면 프로필이 없고, 프롬프트 줄만 빠진다.
  assert.deepEqual(sukuyoTraitLines(buildSukuyoTraits(old.personASukuyo, old.personBSukuyo)), []);
});

test('ten steps apart is a far pair in the traditional ring, and only new consultations say so', () => {
  const pair = [{ index: 0 }, { index: 10 }];
  assert.deepEqual([buildSukuyoAiCompatibility(...pair).distanceLabel, buildSukuyoAiCompatibility(...pair, { traditional: true }).distanceLabel], ['중거리', '원거리']);
  for (let forward = 0; forward < 27; forward += 1) {
    const { relationType, distanceMetrics, shortestDistance } = buildSukuyoAiCompatibility({ index: 0 }, { index: forward }, { traditional: true });
    if (['명', '업태'].includes(relationType)) continue;
    // 네 관계는 근·중·원 한 쌍씩을 갖는다(근 1~4, 중 5~8, 원 10~13).
    assert.equal(distanceMetrics.tier, shortestDistance <= 4 ? 'near' : shortestDistance <= 8 ? 'middle' : 'far', String(forward));
  }
});

test('a new 연이 sukuyo talk stores the trait evidence in its context and reads it in the recognition voice', async () => {
  const { buildGuardianFortuneContext } = await import('../../worker/lib/guardian-fortune-context.js');
  const { generateGuardianFortuneWithRealLLM } = await import('../../worker/lib/guardian-fortune-llm.js');
  const guardianInput = { mode: 'yeoni', topic: 'relationship', category: 'sukuyo', locale: 'ko-KR', birthDate: '1990-05-15', hasBirthTime: false, calendarType: 'solar', gender: 'female', targetDate: '2026-12-17', concern: '친구와 멀어진 것 같아요' };
  const env = { ...ON, TRAIT_PROFILE_V2: 'guardian-sukuyo', ENABLE_GUARDIAN_FORTUNE_REAL_LLM: 'true', ALLOW_REAL_GUARDIAN_FORTUNE_LLM: 'true', ENABLE_GUARDIAN_FORTUNE_API: 'true', GUARDIAN_FORTUNE_LLM_PROVIDER: 'gemini' };
  const build = async (flags, input = guardianInput) => (await buildGuardianFortuneContext(input, { env: flags })).context;
  const context = JSON.parse(JSON.stringify(await build(env)));
  assert.equal(context.sukuyo.birthMansion, '위');
  const traits = context.sukuyo.traits, scene = traits.personA.headline.scene[0];
  const said = '이 사람은 새로운 자리에서 먼저 움직이는 힘이 있어요. '.repeat(8).trim();
  const answer = { title: '친구와의 거리', openingLine: said, innerState: [said, said, said], coreReading: [said, said, said, said], topicAdvice: [said, said, said], cautionPattern: [said], luckyAction: said, evidenceLines: ['본명숙 위숙', '오늘의 숙'], followUpQuestions: ['먼저 연락해도 될까요?', '언제가 좋을까요?', '무슨 말을 할까요?'], premiumCta: { ctaKey: 'relationship', label: '더 보기', reason: '더 깊이 봐요' }, shareText: '오늘의 이야기' };
  const ask = async (ctx) => {
    let seen;
    const out = await generateGuardianFortuneWithRealLLM({ input: guardianInput, context: ctx, env, singleAttempt: true, acceptShortDraft: true, providerCall: async (_env, prompt, options) => { seen = `${options.systemPrompt}\n${prompt}`; return { ok: true, text: JSON.stringify(answer), provider: 'stub', model: 'stub' }; } });
    return { seen, innerState: out.result.innerState };
  };
  const lead = await ask(context);
  assert.ok(lead.seen.includes(JSON.stringify(scene).slice(1, -1)));
  assert.ok(lead.innerState.startsWith(scene), '빠진 대표 성향을 덧붙인다');
  const later = await ask({ ...context, recentTurns: [{ speaker: 'assistant', text: '앞에서 말했어요.' }] });
  assert.ok(!later.innerState.includes(scene), '이어지는 대화에서 되풀이하지 않는다');
  // 스위치가 꺼졌거나 한국어가 아니면 예전 모양 그대로다.
  assert.equal((await build({ ...env, TRAIT_PROFILE_V2: '' })).sukuyo.traits, undefined);
  assert.equal((await build(env, { ...guardianInput, locale: 'en-US' })).sukuyo.traits, undefined);
});
