import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {calculateLoveSecretAiSaju, normalizeLoveSecretAiInput} from '../../worker/lib/love-secret-ai-calculation.js';
import {LOVE_SECRET_AI_COUNSEL_GROUPS, LOVE_SECRET_AI_DUAL_GROUPS, LOVE_SECRET_AI_GROUPS, LOVE_SECRET_AI_GROUPS_V1, LOVE_SPEAKER_BY_GROUP, loveSecretGroupsForPlan} from '../../worker/lib/love-secret-ai-prompt.js';
import {LOVE_SECRET_DUAL_PLAN_VERSION, LOVE_SECRET_DUAL_TITLES, buildLoveCounselGroupPrompt, loveSecretDualOn} from '../../worker/lib/love-secret-counsel.js';
import {buildLoveSecretZiwei} from '../../worker/lib/love-secret-ziwei.js';

const bundle=await build({entryPoints:['app/love-secret-ai/result/love-secret-sections.ts'],bundle:true,platform:'node',format:'esm',write:false});
const ui=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);

const NOW_MS = Date.UTC(2026, 11, 25);
const person = (birthDate, gender, extra = {}) => ({name: gender === '여성' ? '가' : '나', gender, birthDate, birthTime: gender === '여성' ? '09:30' : '21:10', calendarType: 'solar', ...extra});
const input = (mine, partner, myExtra, partnerExtra) => normalizeLoveSecretAiInput({
  myInfo: person(mine, '여성', myExtra), ...(partner ? {partnerInfo: person(partner, '남성', partnerExtra)} : {}), relationshipStatus: '연애 중', topic: '전체 연애 흐름',
});
const calc = (normalized, options = {}) => calculateLoveSecretAiSaju(normalized, {nowMs: NOW_MS, ...options});
const silent = (run) => { const warn = console.warn; console.warn = () => {}; try { return run(); } finally { console.warn = warn; } };

test('(b) 두 사람 일지가 자형이면 갈등 문구가 그 관계를 말한다', () => {
  assert.match(calc(input('1990-01-03', '1991-05-22')).compatibility.conflictPattern, /자형이라 닮은 고집/);
});

test('(c) 신살 교차는 내 지지가 상대의 도화·홍염에 닿는 방향도 싣는다', () => {
  const cross = calc(input('1990-01-01', '1991-05-16')).compatibility.shinsalCross;
  assert.ok(cross.some((line) => line.startsWith('내 지지가 상대 도화')));
  assert.ok(cross.some((line) => line.startsWith('내 지지가 상대 홍염')));
});

test('(e)(f) 배우자 자리에 걸린 관계는 전부 실리고 끌리는 결은 성별 없는 이름으로 나온다', () => {
  const reference = calc(input('1990-01-01', '1991-05-17')).myChart.loveReference.compatibility;
  assert.deepEqual(reference.spousePalaceRelations, ['합', '파']);
  assert.ok(Array.isArray(reference.lifeRhythmRelations));
  assert.equal(typeof reference.appealFocus, 'string');
  assert.equal('feminineAppealFocus' in reference, false);
});

test('명반은 요청한 계산에만 붙고 명식 계산값은 그대로다', () => {
  const normalized = input('1992-03-14', '1990-11-02');
  const base = calc(normalized, {authorityEnabled: true, counselWording: true});
  const {ziwei, ...rest} = calc(normalized, {authorityEnabled: true, counselWording: true, ziwei: true, env: {}});
  assert.equal('ziwei' in base, false);
  assert.deepEqual(rest, base);
  assert.equal(ziwei.mode, 'dual');
  assert.ok(ziwei.mine.spouse.name && ziwei.partner.ming.name && ziwei.pair.themes.length);
});

test('출생 시간을 모르면 그 사람의 명반은 만들지 않는다', () => {
  const mine = calc(input('1992-03-14', '1990-11-02', {birthTime: '', birthTimeUnknown: true}), {ziwei: true, env: {}}).ziwei;
  assert.deepEqual([mine.mode, mine.reason, mine.mine, mine.partner, mine.pair], ['saju_only', 'my_birth_time_unknown', null, null, null]);
  const partner = calc(input('1992-03-14', '1990-11-02', {}, {birthTime: '', birthTimeUnknown: true}), {ziwei: true, env: {}}).ziwei;
  assert.deepEqual([partner.mode, partner.partner, partner.pair, partner.partnerReason], ['dual', null, null, 'partner_birth_time_unknown']);
  assert.ok(partner.mine.ming.name);
});

test('명반 계산이 깨져도 예외 없이 명식만 쓰는 모드로 내려간다', () => {
  const broken = silent(() => buildLoveSecretZiwei({my: {year: 'x', month: 99, day: 99, hour: 99, minute: 0}, partner: null, env: {}, nowMs: NOW_MS}));
  assert.equal(broken.mode, 'saju_only');
  assert.match(broken.reason, /^my_/);
  assert.equal(broken.mine, null);
});

test('4판 계획은 다섯 장의 이름만 바꾸고 예전 계획은 그대로 둔다', () => {
  assert.equal(LOVE_SECRET_DUAL_PLAN_VERSION, 4);
  assert.equal(loveSecretGroupsForPlan(1), LOVE_SECRET_AI_GROUPS_V1);
  assert.equal(loveSecretGroupsForPlan(2), LOVE_SECRET_AI_GROUPS);
  assert.equal(loveSecretGroupsForPlan(3), LOVE_SECRET_AI_COUNSEL_GROUPS);
  assert.equal(loveSecretGroupsForPlan(4), LOVE_SECRET_AI_DUAL_GROUPS);
  const titles = (groups) => groups.flatMap((group) => group.sections.map((section) => section.title));
  assert.deepEqual(titles(LOVE_SECRET_AI_DUAL_GROUPS), titles(LOVE_SECRET_AI_COUNSEL_GROUPS).map((title) => LOVE_SECRET_DUAL_TITLES[title] || title));
  assert.deepEqual(titles(LOVE_SECRET_AI_COUNSEL_GROUPS), titles(LOVE_SECRET_AI_GROUPS));
  assert.equal(titles(LOVE_SECRET_AI_DUAL_GROUPS).length, 30);
  assert.deepEqual(LOVE_SECRET_AI_DUAL_GROUPS.map((group) => group.key), LOVE_SECRET_AI_COUNSEL_GROUPS.map((group) => group.key));
  assert.ok(LOVE_SECRET_AI_DUAL_GROUPS.every((group) => group.dual === true && group.counsel === true));
  assert.equal(loveSecretDualOn({}), true);
  assert.equal(loveSecretDualOn({LOVE_SECRET_DUAL_PLAN_ENABLED: 'false'}), false);
});

test('4판 지시문은 상대·궁합 부에 명반과 궁합의 결을 싣고 무관한 부에는 싣지 않는다', () => {
  const normalized = input('1992-03-14', '1990-11-02');
  const sajuResult = calc(normalized, {authorityEnabled: true, counselWording: true, ziwei: true, env: {}});
  const prompt = (key, result = sajuResult) => buildLoveCounselGroupPrompt({input: normalized.input, sajuResult: result, group: LOVE_SECRET_AI_DUAL_GROUPS.find((group) => group.key === key), charRange: [3000, 4000], skeleton: '{}'});
  const partner = prompt('partner');
  assert.match(partner, /\[상대의 자미두수 명반/);
  assert.match(partner, /\[두 명반을 겹쳐 본 자리\]/);
  assert.match(partner, /"궁합의결":\{"끌림":"(강함|보통|약함)"/);
  assert.match(prompt('nature'), /\[손님의 자미두수 명반/);
  assert.doesNotMatch(prompt('nature'), /궁합의결|상대의 자미두수/);
  for (const key of ['core', 'timing', 'action']) assert.doesNotMatch(prompt(key), /자미두수 명반|궁합의결/, key);
  const sajuOnly = calc(input('1992-03-14', '1990-11-02', {birthTime: '', birthTimeUnknown: true}), {authorityEnabled: true, counselWording: true, ziwei: true, env: {}});
  assert.match(prompt('partner', sajuOnly), /이 상담은 명식으로만 풉니다/);
  assert.doesNotMatch(prompt('partner', sajuOnly), /자미두수 명반/);
});

test('결과 화면은 4판 제목도 같은 부·화자·카드로 읽고 저장 본문을 다시 나눈다', () => {
  assert.deepEqual({...ui.LOVE_SECRET_DUAL_TITLES}, {...LOVE_SECRET_DUAL_TITLES});
  for (const group of LOVE_SECRET_AI_DUAL_GROUPS) for (const {title} of group.sections) {
    assert.equal(ui.resolveLoveSpeaker(title), LOVE_SPEAKER_BY_GROUP[group.key], title);
    assert.equal(ui.loveChapterKicker(title), group.label, title);
  }
  for (const [before, after] of Object.entries(LOVE_SECRET_DUAL_TITLES)) {
    const card = (title) => ui.groupLoveSections([{title, body: '본문'}])[0].spec.id;
    assert.equal(card(after), card(before), after);
  }
  const titles = [...ui.LOVE_SECRET_SECTION_TITLES_DUAL];
  const split = ui.splitLoveSecretAnswerByTitles(titles.map((title) => `${title}\n본문입니다.`).join('\n\n'));
  assert.deepEqual(split.map((section) => section.title), titles);
});
