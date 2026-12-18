// 3-3b(2026-12-19, docs/handoff/innate-temperament-first-2026-12-17.md): 숙요 전생 리딩·연간운 4판.
// - 1~3판은 글자까지 예전 그대로다(판 없이 부른 결과와 같다. 판 없는 결과의 해시는 reading-edition.test.mjs 가 지킨다).
// - 전생 리딩 4판: 두 사람의 타고난 결이 맨 앞, 해시 점수 7종 없음.
// - 연간운 4판: 관계는 정본 삼구표(거리 9·18 = 업태), 점수는 자리의 전통 길흉 점수와 그 평균, 분야 점수·해시 문장 없음.
// 천문 계산은 실제 엔진(월숙표)이다. 날짜는 고정이고 TZ 와 무관하다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const { sukuyoPastLifeCore: core } = await import('../../worker/routes/sukuyo.js');
const { buildCanonicalSukuyoCompatibility } = await import('../../worker/lib/sukuyo-premium.js');
const { buildSukuyoYearlyFortuneResultV2: buildYearly } = await import('../../worker/lib/sukuyo-yearly.js');
const { relationFromForwardDistance, judgeDayFortune } = await import('../../worker/lib/sukuyo-relation-core.js');

const RULE = 'lunar-table-v1';
const PAIRS = [['1990-05-15', '1992-03-16'], ['1985-11-02', '1985-11-02'], ['2001-01-01', '1978-07-30'], ['1995-02-28', '1999-09-09'], ['1969-12-24', '2004-06-11']];
const strip = ({ generatedAt, ...rest }) => rest;

async function pastLife([mine, theirs], { rule = RULE, purpose = 'love' } = {}) {
  const self = core.normalizePersonInput({ name: '지우', birthDate: mine, calendarType: 'solar', birthTime: '12:00' }, '지우');
  const partner = core.normalizePersonInput({ name: '민지', birthDate: theirs, calendarType: 'solar', birthTime: '12:00' }, '민지');
  const [selfSukuyo, partnerSukuyo] = await Promise.all([self, partner].map((one) => core.buildPersonSukuyo(one, {}, '', rule)));
  const canonical = buildCanonicalSukuyoCompatibility({ reportType: 'compatibility', personAName: '지우', personBName: '민지', personAInput: {}, personBInput: {}, personASukuyo: selfSukuyo, personBSukuyo: partnerSukuyo });
  return (edition) => core.buildSukuyoPastLifeResult({ body: { purpose }, self, partner, selfSukuyo, partnerSukuyo, canonical, edition });
}

test('past-life: editions 1–3 are the original reading, word for word', async () => {
  for (const pair of PAIRS) {
    const build = await pastLife(pair);
    const original = strip(build(undefined));
    assert.equal(Object.keys(original.scores).length, 7);
    for (const edition of [1, 2, 3]) assert.deepEqual(strip(build(edition)), original);
  }
});

test('past-life edition 4: both temperaments come first, the hashed scores are gone, the relation reading is unchanged', async () => {
  for (const pair of PAIRS) {
    const build = await pastLife(pair);
    const original = strip(build(undefined));
    const v4 = strip(build(4));
    assert.equal(v4.readingEdition, 4);
    assert.ok(!('scores' in v4));
    const keys = Object.keys(v4);
    assert.ok(keys.indexOf('temperaments') < keys.indexOf('summary'), 'temperaments precede the relation reading');
    const same = pair[0] === pair[1];
    assert.equal(v4.temperaments.same, same);
    assert.equal(v4.temperaments.people.length, same ? 1 : 2);
    for (const person of v4.temperaments.people) {
      assert.ok(person.label && person.paragraphs.length && person.evidence.length);
      assert.match(person.evidence[0], /^본명숙 .+숙\(.+宿\), 음력/);
    }
    for (const key of ['relationType', 'distance', 'direction', 'summary', 'relationNameReading', 'pastLifeStory', 'warningSigns', 'conversationScript', 'oneLine', 'disclaimer']) {
      assert.deepEqual(v4[key], original[key], key);
    }
    assert.doesNotMatch(v4.aiFollowupPrompt, /\[지표\]|\/100/);
    assert.match(v4.aiFollowupPrompt, /\[두 사람의 타고난 결\]/);
    assert.doesNotMatch(JSON.stringify(v4), /undefined|NaN/);
  }
});

test('past-life edition 4 without a lunar-table mansion still answers, just without the temperament block', async () => {
  const v4 = (await pastLife(PAIRS[0], { rule: null }))(4);
  assert.equal(v4.temperaments, null);
  assert.ok(!('scores' in v4));
  assert.ok(v4.pastLifeStory);
});

const PROFILES = [
  { year: 1990, month: 5, day: 15, hour: 12, minute: 0, gender: 'F' },
  { year: 1985, month: 11, day: 2, hour: 3, minute: 30, gender: 'M' },
  { year: 2001, month: 1, day: 1, hour: 23, minute: 59, gender: 'F' },
];
const yearly = (person, extra = {}) => buildYearly({ profile: { profileId: 'p', name: '지우', gender: person.gender, birth: { ...person, calType: 'solar' } }, targetYear: 2027, mansionRule: RULE, ...extra });

test('yearly: editions 1–3 are the original reading', async () => {
  for (const person of PROFILES) {
    const original = await yearly(person);
    for (const edition of [1, 2, 3]) assert.deepEqual(await yearly(person, { edition }), original);
  }
});

test('yearly edition 4: canonical relations (9·18 = 업태), traditional role scores and their means, no hashed fields', async () => {
  const distances = new Set();
  for (const person of PROFILES) {
    const v4 = await yearly(person, { edition: 4 });
    assert.equal(v4.calculationBasis.readingEdition, 4);
    const natal = v4.calculationBasis.natalSukuyo.index;
    for (const month of v4.monthlyFlow) {
      distances.add(month.distance);
      assert.equal(month.distance, (month.monthSukuyo.index - natal + 27) % 27);
      assert.equal(month.relation.label, relationFromForwardDistance(month.distance).relationType);
      assert.equal(month.relation.role, relationFromForwardDistance(month.distance).bRole);
      assert.equal(month.score, judgeDayFortune(natal, month.monthSukuyo.index).score);
      if (month.distance === 9 || month.distance === 18) assert.equal(month.relation.label, '업태');
    }
    const mean = (items) => Math.round(items.reduce((sum, item) => sum + item.score, 0) / items.length);
    assert.equal(v4.totalFortune.score, mean(v4.monthlyFlow));
    assert.equal(v4.firstHalf.score, mean(v4.monthlyFlow.slice(0, 6)));
    assert.equal(v4.secondHalf.score, mean(v4.monthlyFlow.slice(6)));
    for (const key of ['loveAndRelationship', 'workAndBusiness', 'money', 'healthAndMind']) assert.equal(v4[key].score, null, key);
    assert.match(v4.noblePersonAndCaution.noblePerson, /영\(榮\) 자리인 .+친\(親\) 자리인/);
    assert.doesNotMatch(JSON.stringify(v4), /undefined|NaN|달빛 정렬|인연 개화|기반 축성|경계 재편|성과 점등/);
    // 해시 시드에 들어가던 값(시각·성별)을 바꿔도 4판 계산은 그대로다(성별 표기만 다르다).
    const moved = await yearly({ ...person, hour: (person.hour + 1) % 24, gender: person.gender === 'F' ? 'M' : 'F' }, { edition: 4 });
    assert.deepEqual({ ...moved, profileSummary: null }, { ...v4, profileSummary: null });
  }
  assert.ok(distances.size >= 10, `distances seen: ${distances.size}`);
  assert.ok(distances.has(9) || distances.has(18), "a 業·胎 month is among the samples");
});

// 화면: 4판 결과는 서버 결과를 그대로 그리고, 잠긴 미리보기는 레이더·지수를 그리지 않는다.
const SHELL = fs.readFileSync(new URL('../../js/saju-engine-tarot-sukuyo-quantum.js', import.meta.url), 'utf8');
function edition4Renderer() {
  const start = SHELL.indexOf('  var SY_BOND_PURPOSE_LABELS_V4');
  const end = SHELL.indexOf('  function syBindSukuyoPastLifeAiPrompt(');
  assert.ok(start > 0 && end > start);
  const sandbox = { syCanonicalEsc: (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), _sajuQuantumText: () => '질문문', SY_AI_TARGETS: [{ url: 'https://example.test', label: 'AI' }] };
  vm.runInNewContext(SHELL.slice(start, end), sandbox);
  return sandbox;
}

test('shell: edition 4 is drawn from the server result — temperaments first, no radar or index', async () => {
  const { syRenderSukuyoBondEdition4: render, syIsSukuyoBondEdition4: isV4 } = edition4Renderer();
  const v4 = (await pastLife(PAIRS[0]))(4);
  assert.equal(isV4(v4), true);
  assert.equal(isV4((await pastLife(PAIRS[0]))(3)), false);
  assert.equal(isV4(null), false);
  const html = render(v4);
  assert.ok(html.indexOf('data-sy-past-life-temperament="v4"') < html.indexOf('핵심 판정'));
  for (const person of v4.temperaments.people) assert.ok(html.includes(person.label));
  assert.doesNotMatch(html, /sy-radar|sy-past-life-score|지수|undefined|NaN/);
  assert.match(html, /data-sy-past-life-ai-output/);
});

test('shell: only the locked preview loses the radar; the opened legacy report keeps it, and the flow passes the server result on', () => {
  assert.match(SHELL, /\+ \(unlocked \? '<div class="sy-radar-chart-row">/);
  assert.match(SHELL, /unlocked && syIsSukuyoBondEdition4\(serverData\)/);
  assert.match(SHELL, /reveal\(true, archived\)/);
  assert.match(SHELL, /serverData = await syRequestSukuyoPastLifeReading\(inputPayload, gateResult\)/);
  assert.match(SHELL, /item\.score === null \? '' : '<span>'/);
});
