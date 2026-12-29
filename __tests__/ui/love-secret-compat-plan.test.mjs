import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {calculateLoveSecretAiSaju, normalizeLoveSecretAiInput} from '../../worker/lib/love-secret-ai-calculation.js';
import {
  LOVE_SECRET_AI_COMPAT_GROUPS, LOVE_SECRET_AI_DUAL_GROUPS, LOVE_SECRET_AI_MIN_TOTAL_BODY_CHARS, LOVE_SECRET_AI_V5_MAX_TOTAL_BODY_CHARS,
  LOVE_SECRET_AI_V5_TARGET_MAX_TOTAL_BODY_CHARS, LOVE_SECRET_AI_V5_TARGET_MIN_TOTAL_BODY_CHARS, LOVE_SPEAKER_BY_GROUP,
  buildLoveSecretGroupPrompt, buildLoveSecretGroupResponseSchema, loveSecretGroupCharRange, loveSecretGroupsForPlan, mapLoveSecretIssuesToGroups,
  assembleLoveSecretConsultation, isLoveSecretComplete, parseLoveSecretGroupResponse,
} from '../../worker/lib/love-secret-ai-prompt.js';
import {LOVE_ADVICE_TITLES, loveAdviceKey} from '../../worker/lib/love-secret-advice.js';
import {LOVE_HELP_FALLBACKS, LOVE_SECRET_COMPAT_PLAN_VERSION, LOVE_V5_HELP_POOL, finishLoveCounselGroup, loveCounselPracticeRows, loveHaeyoEndings, loveSecretCompatOn} from '../../worker/lib/love-secret-counsel.js';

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

test('새 상담의 선택 주제와 직접 쓴 질문이 조언 장을 정하고 저장된 판은 그대로 열린다', () => {
  assert.equal(loveAdviceKey({focusArea: 'pattern', userQuestion: '다시 만나도 될까요?'}), 'pattern');
  assert.equal(loveAdviceKey({focusArea: 'custom', userQuestion: '다시 만나도 될까요?'}), 'reunion');
  assert.equal(loveAdviceKey({topic: '전체 연애 흐름', userQuestion: '결혼할 수 있을까요?'}), 'longTerm');
  assert.equal(loveAdviceKey({focusArea: '__proto__', userQuestion: '마음이 복잡해요.'}), 'overall');
  assert.equal(loveSecretGroupsForPlan(1, 'pattern'), loveSecretGroupsForPlan(1));
  const prompt = scene(true);
  for (const version of [2, 3, 4, 5]) {
    const legacy = loveSecretGroupsForPlan(version);
    const fresh = loveSecretGroupsForPlan(version, 'longTerm');
    assert.equal(loveSecretGroupsForPlan(version, '__proto__'), legacy);
    assert.ok(titlesOf(legacy).includes('30일 관계 흐름 처방'));
    assert.equal(titlesOf(legacy).includes('7일 실천 가이드'), version !== 5);
    assert.deepEqual(fresh.map(loveSecretGroupCharRange), legacy.map(loveSecretGroupCharRange));
    assert.deepEqual(fresh.map(group => group.sections.length), legacy.map(group => group.sections.length));
    assert.ok(titlesOf(fresh).includes(LOVE_ADVICE_TITLES.longTerm.timing));
    assert.equal(titlesOf(fresh).includes(LOVE_ADVICE_TITLES.longTerm.action), version !== 5);
    assert.doesNotMatch(prompt(fresh, 'timing') + prompt(fresh, 'action'), /30일 관계 흐름|앞으로 30일|7일 실천|sevenDayGuide|1일차/);
    assert.ok(!schemaKeys(fresh, 'action').includes('sevenDayGuide'));
    const rows = fresh.map(({key, sections}) => ({key, ok: true, sections: sections.map(({title}) => ({title, body: title + '에 맞춘 상담입니다.'}))}));
    assert.equal(isLoveSecretComplete(rows, fresh), true);
    assert.equal(isLoveSecretComplete(rows, legacy), false);
    const repair = mapLoveSecretIssuesToGroups({issues: ['ACTION_GROUNDING_MISSING']}, rows, fresh).get('action');
    assert.doesNotMatch(repair[0], /sevenDayGuide/);
    const assembled = assembleLoveSecretConsultation(rows);
    assert.match(assembled.reading.thirtyDayFlow, /함께할 미래/);
    assert.deepEqual(assembled.reading.sevenDayGuide, []);
    const action = rows.find(row => row.key === 'action');
    const parsed = parseLoveSecretGroupResponse(JSON.stringify({...action, sevenDayGuide: ['1일차']}), fresh.find(group => group.key === 'action'), {lastChance: true});
    assert.equal(parsed.ok, true);
    assert.equal(parsed.extras.sevenDayGuide, undefined);
  }
});

test('모든 조언 제목이 보관함 본문에서도 같은 장·실천 카드·화자로 돌아온다', () => {
  for (const [key, titles] of Object.entries(LOVE_ADVICE_TITLES)) {
    const groups = loveSecretGroupsForPlan(4, key);
    const sections = titlesOf(groups).map(title => ({ title, body: '상담 본문입니다.' }));
    assert.deepEqual(ui.splitLoveSecretAnswerByTitles(sections.map(({title, body}) => title + '\n' + body).join('\n\n')), sections);
    assert.deepEqual(ui.groupLoveSections(sections).find(group => group.spec.id === 'practice').sections.map(section => section.title), [titles.timing, titles.action]);
    for (const [part, title] of Object.entries(titles)) {
      assert.equal(ui.resolveLoveSpeaker(title), LOVE_SPEAKER_BY_GROUP[part]);
      assert.equal(ui.loveChapterKicker(title), groups.find(group => group.key === part).label);
    }
  }
});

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

// 약점은 짚었지만 도움 말도 행동 권유도 없는 본문(세 문단).
const WEAK_ONLY = '두 사람은 가까워지는 속도가 달라 부딪히기 쉬워요.\n\n손을 잡는 박자는 잘 맞는 편이에요.\n\n주말의 느린 오후가 두 사람을 묶어 줘요.';
const finishV5 = (key, bodyOf) => {
  const group = LOVE_SECRET_AI_COMPAT_GROUPS.find((item) => item.key === key);
  const row = {ok: true, sections: group.sections.map((section) => ({title: section.title, body: bodyOf(section)})), extras: {}};
  const done = finishLoveCounselGroup(group, row, {groups: LOVE_SECRET_AI_COMPAT_GROUPS});
  return Object.fromEntries(group.sections.map((section, index) => [section.field, done.sections[index].body]));
};

test('5판 처방은 장의 마지막 문단 끝에만 붙고, 문장 사이에 이음말을 끼우지 않는다', () => {
  const body = finishV5('compat', () => WEAK_ONLY).johuIntimacyRhythm;
  const [first, second, last] = body.split('\n\n');
  assert.deepEqual([first, second], WEAK_ONLY.split('\n\n').slice(0, 2));
  assert.equal(last, `주말의 느린 오후가 두 사람을 묶어 줘요. ${LOVE_V5_HELP_POOL.johuIntimacyRhythm} 도움이 돼요.`);
  assert.doesNotMatch(body, /이렇게 [가-힣 ]*면 도움이/);
});

test('5판 처방은 한 결과 안에서 같은 문장이 두 번 나오지 않는다', () => {
  const pool = Object.values(LOVE_V5_HELP_POOL);
  assert.equal(new Set(pool).size, pool.length);
  assert.equal(pool.some((clause) => LOVE_HELP_FALLBACKS.includes(clause)), false);
  const added = [];
  for (const group of LOVE_SECRET_AI_COMPAT_GROUPS) {
    const bodies = finishV5(group.key, () => WEAK_ONLY);
    for (const [field, body] of Object.entries(bodies)) {
      if (body === WEAK_ONLY) continue;
      assert.equal(body, `${WEAK_ONLY} ${LOVE_V5_HELP_POOL[field]} 도움이 돼요.`, field);
      added.push(LOVE_V5_HELP_POOL[field]);
    }
    // 수선으로 같은 부를 다시 다듬어도 한 번 더 붙지 않는다.
    assert.deepEqual(finishV5(group.key, (section) => bodies[section.field]), bodies);
  }
  assert.equal(added.length, pool.length);
  assert.equal(new Set(added).size, added.length);
});

test('5판 처방은 약점을 푸는 장에만 붙는다. 상대 성격·이상형·매력·장소·맺음말 장은 그대로다', () => {
  const partner = finishV5('partner', () => WEAK_ONLY);
  const action = finishV5('action', () => WEAK_ONLY);
  for (const body of [partner.partnerCharacter, partner.partnerLovePattern, partner.idealPartnerReading, action.charmPresentation, action.meetingPlaces, action.finalMessage]) assert.equal(body, WEAK_ONLY);
  assert.notEqual(finishV5('risk', () => WEAK_ONLY).conflictPattern, WEAK_ONLY);
});

test('5판은 모델이 약점 뒤에 도움 말이나 행동 권유를 이미 썼으면 아무것도 덧붙이지 않는다', () => {
  const helped = '두 사람은 가까워지는 속도가 달라 부딪히기 쉬워요. 그럴 때는 하루에 한 번만 안부를 물으면 도움이 돼요.\n\n손을 잡는 박자는 잘 맞는 편이에요.';
  const advised = '두 사람은 가까워지는 속도가 달라 부딪히기 쉬워요. 오늘 편한 거리를 먼저 말해 보세요.\n\n손을 잡는 박자는 잘 맞는 편이에요.';
  assert.equal(finishV5('compat', () => helped).johuIntimacyRhythm, helped);
  assert.equal(finishV5('compat', () => advised).johuIntimacyRhythm, advised);
});

test('5판 지시문만 행동이 빠진 이음말을 따로 쓰지 말라고 알린다', () => {
  const line = '행동이 빠진 "이렇게 하면 도움이 돼요"만 따로 쓰지 않습니다.';
  const prompt = scene(true);
  for (const group of LOVE_SECRET_AI_COMPAT_GROUPS) assert.ok(prompt(LOVE_SECRET_AI_COMPAT_GROUPS, group.key).includes(line), group.key);
  for (const group of LOVE_SECRET_AI_DUAL_GROUPS) assert.equal(prompt(LOVE_SECRET_AI_DUAL_GROUPS, group.key).includes(line), false, group.key);
});

test('5판 말투 교정은 받침 없는 낱말 뒤의 "에요"를 "예요"로 고치고 "아니에요"와 곳을 가리키는 말은 둔다', () => {
  assert.equal(loveHaeyoEndings('지금이 그 시기에요. 그럴 거에요! 좋은 관계에요? 그런 건 아니에요. 약속한 그 자리에요. 좋은 사람이에요.'),
    '지금이 그 시기예요. 그럴 거예요! 좋은 관계예요? 그런 건 아니에요. 약속한 그 자리에요. 좋은 사람이에요.');
});

test('5판 품질 검사는 한글 낱말에 끼어든 영문 조각을 찾아 그 부만 다시 쓰게 한다', async () => {
  const {rehearseLoveSecret} = await import('../../scripts/signature-counsel-voice-rehearse.mjs');
  const {LOVE_MOCK} = await import('../../scripts/fixtures/signature-counsel-mock.mjs');
  const withText = (extra) => ({...LOVE_MOCK, groups: {...LOVE_MOCK.groups, self: {...LOVE_MOCK.groups.self, sections: LOVE_MOCK.groups.self.sections.map((body, index) => (index ? body : `${body} ${extra}`))}}});
  const run = (raw, plan) => { const warn = console.warn; console.warn = () => {}; try { return rehearseLoveSecret(raw, {plan}); } finally { console.warn = warn; } };
  const typo = run(withText('큰 사건이 없id도 마음은 이어져요.'), 5);
  assert.ok(typo.quality.issues.includes('STRAY_LATIN'));
  const targets = mapLoveSecretIssuesToGroups({issues: ['STRAY_LATIN']}, typo.rows);
  assert.deepEqual([...targets.keys()], ['self']);
  assert.match(targets.get('self')[0], /"없id도"/);
  assert.equal(run(withText('MBTI는 달라도 5km를 함께 걷고 SNS에 올려요. 甲木과 丙火가 만나요. "ok"라고 답해요.'), 5).quality.issues.includes('STRAY_LATIN'), false);
  assert.equal(run(withText('큰 사건이 없id도 마음은 이어져요.'), 4).quality.issues.includes('STRAY_LATIN'), false);
});
