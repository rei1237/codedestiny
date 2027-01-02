// 운명 서사 — 규칙 엔진(lib/destiny-story/engine/play.mjs)과 작품 팩 초안. 설계: docs/context/destiny-story.md 12장.
import test from 'node:test';
import assert from 'node:assert/strict';
import { compileDestinyProfile } from '../../lib/destiny-story/profile/compile.mjs';
import {
  validateStoryPack, createStoryState, storyPosition, applyStoryTurn, normalizeJudgment, scoreStory, resolveStoryEnding, totalTurns,
  StoryEngineError, STORY_GRADES, storyActNotes,
} from '../../lib/destiny-story/engine/play.mjs';
import { MOONLIT_GUARDIAN_PACK as pack } from '../../lib/destiny-story/packs/moonlit-guardian.mjs';
import { DESTINY_STORY_WORKS } from '../../lib/destiny-story/catalog.mjs';
import { READING_COPY_KO } from '../../app/destiny-story/reading-copy.mjs';
import fs from 'node:fs';
import { buildStoryTurnPrompt } from '../../lib/destiny-story/engine/turn-prompt.mjs';

const place = { name: '서울', longitude: 126.978, latitude: 37.5665, timezone: 'Asia/Seoul' };
const profile = compileDestinyProfile({ calendarType: 'solar', birthPlace: place, birthDate: '1992-08-15', birthTime: '14:30', gender: 'F' }, { asOf: '2027-01-02' });
const play = (judgmentOf) => {
  let state = createStoryState(profile, pack);
  while (!state.ended) state = applyStoryTurn(state, pack, judgmentOf(state));
  return state;
};

test('팩 초안은 형식을 지키고, 카탈로그 작품·실제 그림 파일과 맞는다', () => {
  assert.equal(validateStoryPack(pack), pack);
  assert.ok(DESTINY_STORY_WORKS.some((work) => work.key === pack.key));
  for (const act of pack.acts) assert.ok(fs.existsSync(`public${act.scene}`), act.scene);
  // 장면 그림과 엔딩 그림도 실제 파일이고, 그림마다 모델이 고를 때 읽을 설명이 있다.
  for (const [tag, art] of Object.entries(pack.art)) assert.ok(fs.existsSync(`public${art.src}`) && art.hint, tag);
  for (const ending of pack.endings) assert.ok(fs.existsSync(`public${ending.art}`), ending.key);
  assert.throws(() => validateStoryPack({ ...pack, endings: pack.endings.filter((e) => e.minScore > 0) }), StoryEngineError);
  assert.throws(() => validateStoryPack({ ...pack, acts: [{ ...pack.acts[0], turns: 0 }] }), StoryEngineError);
});

test('보낸 말의 판정에 따라 다음 막의 갈래가 달라진다', () => {
  const viaExpression = play(() => ({ stat: 'expression', stance: 'practice', intensity: 2 }));
  const viaDuty = play(() => ({ stat: 'duty', stance: 'practice', intensity: 2 }));
  assert.deepEqual(viaExpression.routes, pack.acts.map(() => 'expression'));
  assert.notDeepEqual(viaExpression.routes, viaDuty.routes);
  let state = createStoryState(profile, pack);
  for (let i = 0; i < pack.acts[0].turns; i += 1) state = applyStoryTurn(state, pack, { stat: 'insight', stance: 'practice', intensity: 1 });
  const position = storyPosition(state, pack);
  assert.equal(position.act.key, 'errand');
  assert.equal(position.branch, pack.acts[1].branches.insight);
  assert.equal(position.turnsLeft, totalTurns(pack) - pack.acts[0].turns);
});

test('판정은 허용 범위로 고정되고 상태는 같은 입력에 같은 결과를 낸다', () => {
  const state = createStoryState(profile, pack);
  assert.deepEqual(normalizeJudgment({ stat: 'will', stance: 'practice', intensity: 99 }, state), { stat: 'will', stance: 'practice', intensity: 3 });
  assert.deepEqual(normalizeJudgment({ stat: 'score', stance: 'win', intensity: 100 }, state), { stat: state.leadStat, stance: 'lean', intensity: 1 });
  assert.deepEqual(normalizeJudgment(null, state), { stat: state.leadStat, stance: 'lean', intensity: 1 });
  const next = applyStoryTurn(state, pack, { stat: state.growthStat, stance: 'practice', intensity: 3 });
  assert.equal(next.stats[state.growthStat], state.stats[state.growthStat] + 7);
  assert.equal(state.turn, 0);
  assert.deepEqual(next, applyStoryTurn(state, pack, { stat: state.growthStat, stance: 'practice', intensity: 3 }));
  assert.throws(() => applyStoryTurn(play(() => null), pack, null), StoryEngineError);
  assert.throws(() => resolveStoryEnding(state, pack), StoryEngineError);
});

test('마지막 점수는 태도를 세고, 어떤 진행이든 엔딩과 등급 문구가 나온다', () => {
  const start = createStoryState(profile, pack);
  const best = play((state) => ({ stat: state.turn % 2 ? state.leadStat : state.growthStat, stance: 'practice', intensity: 3 }));
  const avoided = play(() => ({ stat: 'will', stance: 'avoid', intensity: 3 }));
  const leaned = play(() => ({ stat: 'will', stance: 'lean', intensity: 1 }));
  const top = resolveStoryEnding(best, pack);
  assert.equal(top.score.total, 100);
  assert.equal(top.ending.key, 'bonded');
  assert.equal(top.score.growth[start.growthStat] > 0, true);
  assert.equal(resolveStoryEnding(avoided, pack).score.total, 0);
  assert.equal(resolveStoryEnding(avoided, pack).ending.key, 'waiting');
  const middle = scoreStory(leaned, pack);
  assert.deepEqual(middle.parts, { strength: 0, balance: 0, steadiness: 15 });
  assert.equal(middle.total, middle.parts.strength + middle.parts.balance + middle.parts.steadiness);
  for (const grade of STORY_GRADES) assert.ok(READING_COPY_KO[grade.key], grade.key);
  for (const key of ['score.title', 'score.strength', 'score.balance', 'score.steadiness', 'score.note']) assert.ok(READING_COPY_KO[key], key);
});

test('서사 생성기 출력은 고쳐 쓰고, 본문이 비었을 때만 다시 요청하게 한다', async () => {
  const { normalizeTurnOutput, clipUserMessage, STORY_TURN_LIMITS, STORY_TURN_RESPONSE_SCHEMA } = await import('../../lib/destiny-story/engine/turn-output.mjs');
  const state = createStoryState(profile, pack);
  const raw = {
    judgment: { stat: 'insight', stance: 'practice', intensity: 9 },
    narration: '가'.repeat(3000),
    choices: [
      { label: '먼저 인사한다', stat: 'expression', stance: 'practice', intensity: 2 },
      { label: '먼저 인사한다', stat: 'will', stance: 'lean', intensity: 1 },
      { label: '', stat: 'will', stance: 'lean', intensity: 1 },
      { label: '가만히 지켜본다', stat: 'nope', stance: 'practice', intensity: 3 },
      { label: '자리를 피한다', stat: 'momentum', stance: 'avoid', intensity: 1 },
      { label: '넷째', stat: 'duty', stance: 'lean', intensity: 1 },
    ],
  };
  const out = normalizeTurnOutput(raw, state);
  assert.equal(out.ok, true);
  assert.equal(out.narration.length, STORY_TURN_LIMITS.narration);
  assert.deepEqual(out.judgment, { stat: 'insight', stance: 'practice', intensity: 3 });
  assert.deepEqual(out.choices.map((c) => c.label), ['먼저 인사한다', '가만히 지켜본다', '자리를 피한다']);
  assert.deepEqual(out.choices[1], { label: '가만히 지켜본다', stat: state.leadStat, stance: 'lean', intensity: 1 });
  // 선택지를 눌렀으면 서버가 보관한 판정이 이긴다.
  assert.deepEqual(normalizeTurnOutput(raw, state, { pickedChoice: out.choices[2] }).judgment, { stat: 'momentum', stance: 'avoid', intensity: 1 });
  assert.deepEqual(normalizeTurnOutput(raw, state, { lastTurn: true }).choices, []);
  assert.deepEqual(normalizeTurnOutput({ ...raw, narration: '  ' }, state), { ok: false, code: 'EMPTY_NARRATION' });
  assert.equal(normalizeTurnOutput({ narration: '본문', choices: 'x' }, state).ok, true);
  // 문단 없이 한 덩어리로 온 본문만 문장 경계에서 나눈다. 따옴표 안에서는 끊지 않고, 이미 나뉜 본문은 그대로 둔다.
  const lump = '문을 열자 은빛 향이 감돌아요. 바닥에는 푸른 모래가 깔려 있어요. '.repeat(4) + '"어서 와요. 오래 기다렸어요. 천천히 들어와요." 영냥이가 말해요. ' + '수호령이 곁에서 빛나요. 당신은 숨을 골라요. '.repeat(8);
  const split = normalizeTurnOutput({ ...raw, narration: lump }, state).narration;
  assert.ok(split.split('\n\n').length >= 3);
  assert.equal(split.replace(/\n\n/g, ' '), lump.trim());
  assert.ok(split.split('\n\n').every((p) => (p.match(/"/g) || []).length % 2 === 0));
  assert.equal(normalizeTurnOutput({ ...raw, narration: '첫 문단이에요.\n\n둘째 문단이에요.' }, state).narration, '첫 문단이에요.\n\n둘째 문단이에요.');
  assert.equal(clipUserMessage('  '), null);
  assert.equal(clipUserMessage('a'.repeat(999)).length, STORY_TURN_LIMITS.userMessage);
  assert.deepEqual(STORY_TURN_RESPONSE_SCHEMA.required, ['judgment', 'narration', 'choices']);
});

test('장면 그림은 팩의 목록에서만 고르게 하고, 목록 밖의 값은 거절하지 않고 비운다', async () => {
  const { normalizeTurnOutput, storyTurnResponseSchema, STORY_TURN_RESPONSE_SCHEMA } = await import('../../lib/destiny-story/engine/turn-output.mjs');
  const work = DESTINY_STORY_WORKS.find((item) => item.key === pack.key);
  const state = createStoryState(profile, pack);
  const tags = Object.keys(pack.art);
  const prompt = buildStoryTurnPrompt({ pack, work, state, brief: { nature: '결', growStat: 'will', grow: '장점', mend: '', help: '' }, statNames: {}, scenes: [{ narration: '앞 장면', tag: 'tea' }] });
  assert.deepEqual(prompt.sceneTags, tags);
  assert.deepEqual(prompt.schema.properties.scene.enum, tags);
  assert.ok(prompt.schema.required.includes('scene'));
  for (const tag of tags) assert.ok(prompt.user.includes(`${tag}: ${pack.art[tag].hint}`), tag);
  assert.match(prompt.user, /직전 장면의 그림: tea/);
  assert.equal(storyTurnResponseSchema([]), STORY_TURN_RESPONSE_SCHEMA);
  const raw = { judgment: { stat: 'will', stance: 'practice', intensity: 2 }, narration: '본문이에요.', choices: [] };
  assert.equal(normalizeTurnOutput({ ...raw, scene: 'tea' }, state, { sceneTags: tags }).scene, 'tea');
  for (const bad of ['attic', '', null, 3, undefined]) {
    const out = normalizeTurnOutput({ ...raw, scene: bad }, state, { sceneTags: tags });
    assert.equal(out.ok, true);
    assert.equal(out.scene, null);
  }
  assert.equal(normalizeTurnOutput({ ...raw, scene: 'tea' }, state).scene, null);
});

test('막 끝 집계는 그 막에서 가장 자주 고른 태도와, 장점·채울 힘을 직접 쓴 횟수를 센다', () => {
  const lead = createStoryState(profile, pack).leadStat;
  const growth = createStoryState(profile, pack).growthStat;
  let state = createStoryState(profile, pack);
  assert.deepEqual(storyActNotes(state, pack), []);
  const first = pack.acts[0];
  for (let index = 0; index < first.turns; index += 1) {
    state = applyStoryTurn(state, pack, index < 2 ? { stat: 'insight', stance: 'avoid', intensity: 1 } : { stat: lead, stance: 'practice', intensity: 2 });
  }
  assert.deepEqual(storyActNotes(state, pack), [{ act: first.key, stat: lead, how: 'practice', grew: first.turns - 2, filled: growth ? (growth === lead ? first.turns - 2 : 0) : null }]);
  const done = play(() => ({ stat: 'insight', stance: 'lean', intensity: 1 }));
  const notes = storyActNotes(done, pack);
  assert.deepEqual(notes.map((note) => note.act), pack.acts.map((act) => act.key));
  assert.ok(notes.every((note) => note.how === 'lean' && note.stat === 'insight' && note.grew === 0));
});

test('턴 프롬프트는 뒤 막의 사건을 따로 알려 이 막에서 앞당겨 쓰지 않게 한다', () => {
  const work = DESTINY_STORY_WORKS.find((item) => item.key === pack.key);
  const brief = { nature: '결', growStat: 'will', grow: '장점', mend: '', help: '' };
  const build = (state) => buildStoryTurnPrompt({ pack, work, state, brief, statNames: {}, scenes: [] });
  const first = build(createStoryState(profile, pack));
  assert.match(first.user, /\[뒤 막의 사건\][\s\S]*5막 「이름에 뜻을 담는 새벽」/);
  assert.match(first.system, /\[뒤 막의 사건\]에 적힌 일은 이 막에서 일어나지 않는다/);
  let state = createStoryState(profile, pack);
  while (storyPosition(state, pack).actIndex < pack.acts.length - 1) state = applyStoryTurn(state, pack, { stat: 'will', stance: 'lean', intensity: 1 });
  assert.doesNotMatch(build(state).user, /\[뒤 막의 사건\]/);
});
