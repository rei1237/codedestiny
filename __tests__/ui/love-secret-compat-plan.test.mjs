import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {calculateLoveSecretAiSaju, normalizeLoveSecretAiInput} from '../../worker/lib/love-secret-ai-calculation.js';
import {
  LOVE_SECRET_AI_COMPAT_GROUPS, LOVE_SECRET_AI_DUAL_GROUPS, LOVE_SECRET_AI_MIN_TOTAL_BODY_CHARS, LOVE_SECRET_AI_V5_MAX_TOTAL_BODY_CHARS,
  LOVE_SECRET_AI_V5_TARGET_MAX_TOTAL_BODY_CHARS, LOVE_SECRET_AI_V5_TARGET_MIN_TOTAL_BODY_CHARS, LOVE_SPEAKER_BY_GROUP,
  buildLoveSecretGroupPrompt, buildLoveSecretGroupResponseSchema, loveSecretGroupCharRange, loveSecretGroupsForPlan,
} from '../../worker/lib/love-secret-ai-prompt.js';
import {LOVE_SECRET_COMPAT_PLAN_VERSION, finishLoveCounselGroup, loveCounselPracticeRows, loveHaeyoEndings, loveSecretCompatOn} from '../../worker/lib/love-secret-counsel.js';

const bundle = await build({entryPoints: ['app/love-secret-ai/result/love-secret-sections.ts'], bundle: true, platform: 'node', format: 'esm', write: false});
const ui = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);

const NOW_MS = Date.UTC(2026, 11, 25);
const person = (birthDate, gender, birthTime) => ({name: '가', gender, birthDate, birthTime, calendarType: 'solar'});
const scene = (withPartner) => {
  const normalized = normalizeLoveSecretAiInput({
    myInfo: person('1992-03-14', '여성', '09:30'), ...(withPartner ? {partnerInfo: person('1990-11-02', '남성', '21:10')} : {}),
    relationshipStatus: '연애 중', topic: '전체 연애 흐름', userQuestion: '이 사람과 결혼해도 될까요?',
  });
  const sajuResult = calculateLoveSecretAiSaju(normalized, {nowMs: NOW_MS, authorityEnabled: true, counselWording: true, ziwei: true, env: {}});
  return (groups, key) => buildLoveSecretGroupPrompt(normalized.input, sajuResult, groups.find((group) => group.key === key));
};
const titlesOf = (groups) => groups.flatMap((group) => group.sections.map((section) => section.title));
const schemaKeys = (groups, key) => Object.keys(buildLoveSecretGroupResponseSchema(groups.find((group) => group.key === key)).properties);

test('5판은 8부 34장이고 궁합 부를 따로 둔다. 플래그를 끄면 4판으로 돌아간다', () => {
  assert.equal(LOVE_SECRET_COMPAT_PLAN_VERSION, 5);
  assert.equal(loveSecretGroupsForPlan(5), LOVE_SECRET_AI_COMPAT_GROUPS);
  assert.equal(loveSecretGroupsForPlan(4), LOVE_SECRET_AI_DUAL_GROUPS);
  assert.deepEqual(LOVE_SECRET_AI_COMPAT_GROUPS.map((group) => [group.key, group.sections.length]),
    [['nature', 2], ['core', 3], ['self', 5], ['partner', 4], ['compat', 5], ['risk', 4], ['timing', 5], ['action', 6]]);
  const titles = titlesOf(LOVE_SECRET_AI_COMPAT_GROUPS);
  assert.equal(titles.length, 34);
  assert.equal(new Set(titles).size, 34);
  for (const title of ['상대의 타고난 성격 — 그 사람은 이런 사람', '궁합 총평 — 두 사람이 만나면 생기는 일', '성격 궁합 — 잘 맞는 점과 부딪히는 점',
    '오래가는 궁합 — 함께 지내는 생활과 미래', '사주로 찾는 나의 매력 — 색·스타일·말투·첫인상', '인연을 만나기 좋은 장소와 시간 — 방위·공간·분위기']) assert.ok(titles.includes(title), title);
  assert.equal(titles.some((title) => /7일/.test(title)), false);
  assert.ok(LOVE_SECRET_AI_COMPAT_GROUPS.every((group) => group.v5 === true && group.dual === true && group.counsel === true));
  assert.equal(LOVE_SECRET_AI_DUAL_GROUPS.some((group) => group.v5), false);
  assert.equal(LOVE_SPEAKER_BY_GROUP.compat, 'hanbi');
  assert.equal(loveSecretCompatOn({}), true);
  assert.equal(loveSecretCompatOn({LOVE_SECRET_COMPAT_PLAN_ENABLED: 'false'}), false);
});

test('5판은 7일 실천 표를 받지 않고, 4판은 그대로 받는다', () => {
  assert.deepEqual(schemaKeys(LOVE_SECRET_AI_COMPAT_GROUPS, 'action').sort(), ['actionSecrets', 'finalLine', 'finalMessage', 'sections']);
  assert.ok(schemaKeys(LOVE_SECRET_AI_DUAL_GROUPS, 'action').includes('sevenDayGuide'));
  assert.deepEqual(schemaKeys(LOVE_SECRET_AI_COMPAT_GROUPS, 'compat'), ['sections']);
  const prompt = scene(true);
  assert.doesNotMatch(prompt(LOVE_SECRET_AI_COMPAT_GROUPS, 'action'), /sevenDayGuide/);
  assert.match(prompt(LOVE_SECRET_AI_DUAL_GROUPS, 'action'), /sevenDayGuide/);
  assert.deepEqual(loveCounselPracticeRows(undefined), []);
});

test('분량은 궁합 부만 올리고, 전달 하한은 목표 하한의 80% 아래에 둔다', () => {
  const ranges = LOVE_SECRET_AI_COMPAT_GROUPS.map((group) => loveSecretGroupCharRange(group));
  assert.deepEqual(loveSecretGroupCharRange(LOVE_SECRET_AI_COMPAT_GROUPS.find((group) => group.key === 'compat')), [6000, 7500]);
  assert.deepEqual(loveSecretGroupCharRange(LOVE_SECRET_AI_DUAL_GROUPS.find((group) => group.key === 'partner')), [4800, 6300]);
  assert.equal(ranges.reduce((sum, [min]) => sum + min, 0), LOVE_SECRET_AI_V5_TARGET_MIN_TOTAL_BODY_CHARS);
  assert.equal(ranges.reduce((sum, [, max]) => sum + max, 0), LOVE_SECRET_AI_V5_TARGET_MAX_TOTAL_BODY_CHARS);
  assert.ok(LOVE_SECRET_AI_MIN_TOTAL_BODY_CHARS <= LOVE_SECRET_AI_V5_TARGET_MIN_TOTAL_BODY_CHARS * 0.8);
  assert.ok(LOVE_SECRET_AI_V5_MAX_TOTAL_BODY_CHARS > LOVE_SECRET_AI_V5_TARGET_MAX_TOTAL_BODY_CHARS);
});

test('5판 지시문은 궁합 근거를 궁합 부에, 매력·장소 근거를 실천 부에 싣는다', () => {
  const prompt = scene(true);
  const compat = prompt(LOVE_SECRET_AI_COMPAT_GROUPS, 'compat');
  for (const pattern of [/"궁합의결":\{/, /"궁합총평"/, /"손잡는자리"/, /"부딪히는자리"/, /"손님의대운"/, /"상대의대운"/, /\[상대의 자미두수 명반/, /\[두 명반을 겹쳐 본 자리\]/, /6000자에서 7500자/]) assert.match(compat, pattern);
  const partner = prompt(LOVE_SECRET_AI_COMPAT_GROUPS, 'partner');
  assert.match(partner, /"상대의성격근거"/);
  assert.match(partner, /\[상대의 자미두수 명반/);
  assert.doesNotMatch(partner, /궁합의결|두 명반을 겹쳐 본 자리/);
  const action = prompt(LOVE_SECRET_AI_COMPAT_GROUPS, 'action');
  for (const pattern of [/"힘이되는기운"/, /"매력근거"/, /"만남장소근거"/]) assert.match(action, pattern);
  assert.doesNotMatch(action, /궁합의결|자미두수 명반/);
  for (const key of ['nature', 'core', 'self', 'risk', 'timing']) assert.doesNotMatch(prompt(LOVE_SECRET_AI_COMPAT_GROUPS, key), /궁합의결|만남장소근거/, key);
  for (const key of ['core', 'compat', 'action']) assert.match(prompt(LOVE_SECRET_AI_COMPAT_GROUPS, key), /손님/, key);
  // 4판은 궁합의 결을 상대·궁합 부 하나에만 싣는다.
  assert.match(prompt(LOVE_SECRET_AI_DUAL_GROUPS, 'partner'), /궁합의결/);
  assert.doesNotMatch(prompt(LOVE_SECRET_AI_DUAL_GROUPS, 'action'), /만남장소근거|매력근거/);
});

test('상대 정보가 없어도 궁합 부 다섯 장은 남고, 내 명식으로 대신 풀라고 알린다', () => {
  const solo = scene(false)(LOVE_SECRET_AI_COMPAT_GROUPS, 'compat');
  for (const {title} of LOVE_SECRET_AI_COMPAT_GROUPS.find((group) => group.key === 'compat').sections) assert.ok(solo.includes(title), title);
  assert.match(solo, /상대 명식이 없으면 장을 건너뛰지 않고/);
  assert.doesNotMatch(solo, /"궁합의결"|"상대의대운"/);
  assert.match(solo, /"지금대운기간":"\d+세~\d+세\(\d{4}~\d{4}\)/);
});

test('말투 교정은 문장 끝의 확실한 어미만 해요체로 바꾼다', () => {
  assert.equal(loveHaeyoEndings('그런 것이 아닙니다. 곧 풀릴 겁니다! 이건 좋은 인연입니다. 서로 때문입니다.'), '그런 것이 아니에요. 곧 풀릴 거예요! 이건 좋은 인연이에요. 서로 때문이에요.');
  assert.equal(loveHaeyoEndings('마음이 있습니다. 잘 맞습니다. 그렇게 합니다. 그러면 됩니다.'), '마음이 있어요. 잘 맞아요. 그렇게 해요. 그러면 돼요.');
  assert.equal(loveHaeyoEndings('"사랑합니다"라고 말해 보세요. 그렇게 보입니다. 마음이 갑니다.'), '"사랑합니다"라고 말해 보세요. 그렇게 보입니다. 마음이 갑니다.');
  const row = {ok: true, sections: [{title: '궁합 총평 — 두 사람이 만나면 생기는 일', body: '두 사람은 잘 맞습니다.'}], extras: {}};
  const compat = LOVE_SECRET_AI_COMPAT_GROUPS.find((group) => group.key === 'compat');
  assert.match(finishLoveCounselGroup(compat, row, {groups: LOVE_SECRET_AI_COMPAT_GROUPS}).sections[0].body, /맞아요\./);
  const dual = LOVE_SECRET_AI_DUAL_GROUPS.find((group) => group.key === 'partner');
  assert.match(finishLoveCounselGroup(dual, row, {groups: LOVE_SECRET_AI_DUAL_GROUPS}).sections[0].body, /맞습니다\./);
});

test('결과 화면 표는 워커 5판과 같고, 부 이름은 판에 맞춰 붙는다', () => {
  assert.deepEqual(
    ui.LOVE_SECRET_CHAPTER_GROUPS_COMPAT.map((group) => ({key: group.key, label: group.label, speaker: group.speaker, titles: [...group.titles]})),
    LOVE_SECRET_AI_COMPAT_GROUPS.map((group) => ({key: group.key, label: group.label, speaker: LOVE_SPEAKER_BY_GROUP[group.key], titles: group.sections.map((section) => section.title)})),
  );
  const titles = [...ui.LOVE_SECRET_SECTION_TITLES_COMPAT];
  assert.equal(ui.isLoveCompatPlan(titles), true);
  assert.equal(ui.isLoveCompatPlan([...ui.LOVE_SECRET_SECTION_TITLES_DUAL]), false);
  for (const group of LOVE_SECRET_AI_COMPAT_GROUPS) for (const {title} of group.sections) {
    assert.equal(ui.resolveLoveSpeaker(title), LOVE_SPEAKER_BY_GROUP[group.key], title);
    assert.equal(ui.loveChapterKicker(title, titles), group.label, title);
  }
  const dualTitles = [...ui.LOVE_SECRET_SECTION_TITLES_DUAL];
  for (const group of LOVE_SECRET_AI_DUAL_GROUPS) for (const {title} of group.sections) assert.equal(ui.loveChapterKicker(title, dualTitles), group.label, title);
  const grouped = ui.groupLoveSections(titles.map((title) => ({title, body: '본문'})));
  assert.equal(grouped.reduce((sum, group) => sum + group.sections.length, 0), 34);
  const split = ui.splitLoveSecretAnswerByTitles(titles.map((title) => `${title}\n본문이에요.`).join('\n\n'));
  assert.deepEqual(split.map((section) => section.title), titles);
});

test('mock 리허설은 5판을 파서·교정·조립까지 지나고 7일 실천 표를 만들지 않는다', async () => {
  const {rehearseLoveSecret} = await import('../../scripts/signature-counsel-voice-rehearse.mjs');
  const {LOVE_MOCK} = await import('../../scripts/fixtures/signature-counsel-mock.mjs');
  const warn = console.warn; console.warn = () => {};
  let run; try { run = rehearseLoveSecret(LOVE_MOCK, {plan: 5}); } finally { console.warn = warn; }
  assert.ok(run.rows.every((row) => row.ok));
  assert.deepEqual(run.assembled.sections.map((section) => section.title), [...ui.LOVE_SECRET_SECTION_TITLES_COMPAT]);
  assert.deepEqual(run.assembled.reading.actionPlan, []);
  assert.deepEqual(run.assembled.reading.sevenDayGuide || [], []);
  assert.equal(run.assembled.reading.actionSecrets.length, 3);
  // mock 원문은 짧게 썼다. 길이 말고는 걸리는 것이 없어야 한다.
  assert.deepEqual(run.quality.issues.filter((issue) => !/^(?:TOTAL_BELOW_TARGET|SECTION_MIN_CHARS)/.test(issue)), []);
});
