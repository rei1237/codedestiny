import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { SIGNATURE_SAMPLES, rehearseLifeBook, rehearseLoveSecret, rehearseNewYear, renderSignatureSample } from '../../scripts/signature-counsel-voice-rehearse.mjs';
import { scoreSample } from '../../scripts/verify-consultation-voice.mjs';
import { LIFE_BOOK_MOCK, NEW_YEAR_MOCK, SIGNATURE_MOCK_BIRTH } from '../../scripts/fixtures/signature-counsel-mock.mjs';
import { __lifeBookAiTestUtils as lifeBook } from '../../worker/routes/life-book-ai.js';
import { __newYearAiTestUtils as newYear } from '../../worker/routes/new-year-ai.js';
import { buildSignatureFacts, createSignatureFinisher, signatureCounselOn } from '../../worker/lib/signature-counsel.js';
import { SAJU_AUTHORITY_PROMPT_RULES, SAJU_COUNSEL_WORDING, approvedSajuLabels, lifeBookPillars, sajuAuthorityPromptRules } from '../../worker/lib/saju-authority-consumer.js';
import { calculateLifeBookAiSaju } from '../../worker/lib/life-book-ai-saju.js';
import { sajuTemperamentPromptLines } from '../../worker/lib/saju-temperament.js';

const products = JSON.parse(readFileSync('config/consultation-voice-manifest.json', 'utf8')).products;
const entryOf = (path) => Object.values(products).find((entry) => entry.samples?.some((row) => row.path === path));
const WORK_TERMS = /(?:용신|격국|종격) 후보|미확정|미평가|판정 보류|not-evaluated|pending|확정하지 말고/u;
const load = async (entry) => {
  const bundle = await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', write: false, packages: 'external' });
  return import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
};

test('committed samples equal a fresh run through the real prompt, correction and assembly code', () => {
  for (const path of Object.keys(SIGNATURE_SAMPLES)) {
    assert.equal(readFileSync(path, 'utf8').replace(/\r\n/g, '\n'), renderSignatureSample(path), 'run node scripts/signature-counsel-voice-rehearse.mjs --write');
    const entry = entryOf(path);
    assert.equal(entry?.status, 'enforced', path);
    assert.deepEqual(scoreSample(JSON.parse(renderSignatureSample(path)), entry), [], path);
  }
});

test('shared authority wording: the default is unchanged, the counsel wording drops the work terms', () => {
  const pillars = lifeBookPillars(calculateLifeBookAiSaju(SIGNATURE_MOCK_BIRTH, { year: 2026 }));
  const before = approvedSajuLabels(pillars), after = approvedSajuLabels(pillars, { wording: SAJU_COUNSEL_WORDING });
  assert.match(before.yongshinLabel, /^후보 /);
  assert.doesNotMatch(JSON.stringify(after), WORK_TERMS);
  assert.equal(sajuAuthorityPromptRules(), SAJU_AUTHORITY_PROMPT_RULES);
  assert.doesNotMatch(sajuAuthorityPromptRules(SAJU_COUNSEL_WORDING).join('\n'), WORK_TERMS);
});

test('unknown hour names no hour pillar, and the rollback switch only affects the choice of plan', () => {
  const saju = calculateLifeBookAiSaju({ ...SIGNATURE_MOCK_BIRTH, birthTime: '', birthTimeUnknown: true }, { year: 2026 });
  const facts = buildSignatureFacts({ pillars: { year: saju.yearPillar, month: saju.monthPillar, day: saju.dayPillar }, majorLuck: saju.majorLuck, readingYear: 2026 });
  assert.ok(facts.lines.length > 4);
  assert.doesNotMatch(facts.lines.join('\n'), /시주|미상/);
  assert.equal(signatureCounselOn({}), true);
  assert.equal(signatureCounselOn({ SIGNATURE_COUNSEL_ENABLED: 'false' }), false);
});

// 승인 판정이 켜진 새 주문에서 성향 줄이 빠지는 것을 옛 테스트가 놓쳤다(2026-12-17). 네 상품의 첫 장을 실제 지시문으로 본다.
test('with the approved judgment on, the first chapter of all four products carries every trait line the older plans carried', () => {
  const traits = (text) => [...text.matchAll(/^- (\S{2})의 성향\(/gmu)].map((match) => match[1]);
  for (const birth of [SIGNATURE_MOCK_BIRTH, { ...SIGNATURE_MOCK_BIRTH, birthTime: '', birthTimeUnknown: true }, { ...SIGNATURE_MOCK_BIRTH, birthDate: '1990-05-15', birthTime: '10:30' }]) {
    const saju = calculateLifeBookAiSaju(birth, { year: 2026 });
    const pillars = { year: saju.yearPillar, month: saju.monthPillar, day: saju.dayPillar, ...(birth.birthTimeUnknown ? {} : { hour: saju.hourPillar }) };
    const older = sajuTemperamentPromptLines({ pillars }).flatMap((line) => /^(\S{2})\[[^\]]+\]: 욕구=/u.exec(line)?.[1] || []);
    const now = traits(buildSignatureFacts({ pillars }).lines.join('\n'));
    assert.ok(older.length > 0);
    for (const god of older) assert.ok(now.includes(god), `${god} is missing from ${now.join('·')}`);
  }
  const expected = traits(buildSignatureFacts({ pillars: lifeBookPillars(calculateLifeBookAiSaju(SIGNATURE_MOCK_BIRTH, { year: 2026 })) }).lines.join('\n'));
  for (const prompt of [rehearseLifeBook().prompts['chapter-1'], rehearseLifeBook('lifeFortune').prompts['chapter-1-a'], rehearseLoveSecret().prompts.nature]) assert.deepEqual(traits(prompt).slice(0, expected.length), expected);
  assert.ok(traits(rehearseNewYear().prompts.nature).length > 1);
});

// 성향을 여는 줄(일간의 대표 성향, 많거나 숨은 무리, 함께 있는 두 마음)은 성향을 맡은 장에만 한 번 실린다.
test('the opening trait lines reach only the chapter that owns the nature, and unknown hour drops what the hour could overturn', () => {
  const opens = (text) => (text.match(/^- 가장 먼저 짚을 성향: /gmu) || []).length;
  const full = rehearseLifeBook().prompts, half = rehearseLifeBook('lifeFortune').prompts, love = rehearseLoveSecret().prompts, year = rehearseNewYear().prompts;
  const owned = new Map([[full, ['chapter-1']], [half, ['chapter-1-a']], [love, ['nature', 'partner']], [year, ['nature']]]);
  for (const [prompts, keys] of owned) assert.deepEqual(Object.keys(prompts).filter((key) => opens(prompts[key])).sort(), keys);
  const pillars = { year: '庚午', month: '辛巳', day: '庚辰', hour: '辛巳' };
  const known = buildSignatureFacts({ pillars, innate: true, seed: 'x' }).lines.join('\n');
  assert.match(known, /가장 먼저 짚을 성향: 경금 일간, .*결은 .*장점은 .*약점은 .*드러나는 때: /);
  assert.match(known, /관성\(책임과 기준의 힘\) — 겉에 3자리로 많다, 태어난 달의 주인/);
  assert.match(known, /함께 있는 두 마음\(관성과 인성\)/);
  assert.doesNotMatch(known, /스스로 버티는 힘|확인한다\.$/mu);
  const unknown = buildSignatureFacts({ pillars: { ...pillars, hour: '' }, innate: true, seed: 'x' }).lines.join('\n');
  assert.equal(opens(unknown), 1);
  assert.doesNotMatch(unknown, /격국|겉에 없고 지지|겉에도 속에도|시주/);
  assert.match(known, /격국: 편관격/);
});

test('finisher is deterministic and keeps the speech level of each master', () => {
  const raw = '당신은 말보다 손이 먼저 움직이는 사람이에요. 말을 아끼다가 서운함이 쌓여서 혼자 지쳐요. 이 풀이는 참고일 뿐입니다. 손이 움직이는 동안 마음도 자리를 찾아요.';
  const haeyo = createSignatureFinisher({ register: 'haeyo', no: 3 }).body(raw), haera = createSignatureFinisher({ register: 'haera', no: 3 }).body('말을 아끼다가 서운함이 쌓여서 혼자 지친다.');
  assert.equal(haeyo, createSignatureFinisher({ register: 'haeyo', no: 3 }).body(raw));
  assert.match(haeyo, /도움이 돼요/);
  assert.doesNotMatch(haeyo, /참고일 뿐/);
  assert.match(haera, /도움이 된다/);
});

test('life book plan 4 keeps the sections and length targets of the older plans', () => {
  for (const [consultationType, older] of [['lifeBook', 2], ['lifeFortune', 3]]) {
    const pick = (version) => lifeBook.buildSectionPlan({ consultationType }, { version }).map(({ id, title, minChars, targetChars }) => ({ id, title, minChars, targetChars }));
    assert.deepEqual(pick(4), pick(older));
    const { prompts } = rehearseLifeBook(consultationType);
    for (const prompt of Object.values(prompts)) assert.doesNotMatch(prompt, WORK_TERMS);
    assert.match(prompts[Object.keys(prompts).find((id) => /8/.test(id))] || '', /대운/);
  }
});

test('life book practice table: model rows win, missing rows come from the chapters, older plans get no table', () => {
  assert.equal(rehearseLifeBook().report.actionPlan.length, LIFE_BOOK_MOCK.frame.actionPlan.length);
  const { actionPlan } = rehearseLifeBook('lifeBook', { ...LIFE_BOOK_MOCK, frame: { ...LIFE_BOOK_MOCK.frame, actionPlan: [] } }).report;
  assert.equal(actionPlan.length, 4);
  assert.ok(actionPlan.every((row) => row.period && row.action && row.why));
  const plan = lifeBook.buildSectionPlan({ consultationType: 'lifeBook' }, { version: 2 });
  assert.equal('actionPlan' in lifeBook.assembleReport({ consultationType: 'lifeBook' }, plan, {}), false);
});

test('life book PDF puts the practice table before the closing words and leaves older records alone', async () => {
  const { buildLifeBookPdfChapters } = await load('app/life-book-ai/result/life-book-pdf-chapters.ts');
  const { report } = rehearseLifeBook();
  const chapters = buildLifeBookPdfChapters({ reportJson: report });
  assert.equal(chapters.at(-2).title, '실천 계획');
  assert.deepEqual(chapters.at(-2).figures[0].table.headers, ['시기', '실천', '이유']);
  assert.equal(chapters.at(-2).figures[0].table.rows.length, report.actionPlan.length);
  const { actionPlan, ...older } = report;
  assert.ok(buildLifeBookPdfChapters({ reportJson: older }).every((chapter) => chapter.title !== '실천 계획' && !chapter.figures));
});

test('love secret plan 3 keeps the 30 chapters, hides work terms from the prompt and turns the seven days into a table', async () => {
  const { loveSecretGroupsForPlan } = await import('../../worker/lib/love-secret-ai-prompt.js');
  const { loveCounselPracticeRows } = await import('../../worker/lib/love-secret-counsel.js');
  const shape = (version) => loveSecretGroupsForPlan(version).map((group) => ({ key: group.key, emits: group.emits, titles: group.sections.map((section) => section.title) }));
  assert.deepEqual(shape(3), shape(2));
  assert.equal(shape(3).flatMap((group) => group.titles).length, 30);
  assert.ok(loveSecretGroupsForPlan(2).every((group) => !group.counsel) && loveSecretGroupsForPlan(undefined).every((group) => !group.counsel));
  const { prompts, assembled, quality } = rehearseLoveSecret();
  for (const prompt of Object.values(prompts)) assert.doesNotMatch(prompt, WORK_TERMS);
  // mock 원문은 짧게 썼다. 길이 말고는 걸리는 것이 없어야 한다.
  assert.deepEqual(quality.issues.filter((issue) => !/^(?:TOTAL_BELOW_TARGET|SECTION_MIN_CHARS)/.test(issue)), []);
  assert.equal(assembled.reading.actionPlan.length, 7);
  assert.deepEqual(loveCounselPracticeRows(['1일차 저녁에 편지를 쓴다. (근거: 일지 묘목)'])[0], { period: '1일차', action: '저녁에 편지를 쓴다.', why: '일지 묘목' });
  const { buildLoveSecretPdfChapters } = await load('app/love-secret-ai/result/love-secret-pdf-chapters.ts');
  const tables = (reading) => buildLoveSecretPdfChapters({ ...assembled, reading }).filter((chapter) => chapter.figures?.length);
  assert.equal(tables(assembled.reading).length, 1);
  assert.equal(tables({ ...assembled.reading, actionPlan: undefined }).length, 0);
  assert.equal(buildLoveSecretPdfChapters({ ...assembled, reading: undefined, actionPlan: assembled.reading.actionPlan }).filter((chapter) => chapter.figures).length, 1);
});

test('new year plan 3 keeps the seven chapters, hides work terms from the prompt and answers with the calendar', async () => {
  const { finishNewYearCounselText, newYearPracticeRows } = await import('../../worker/lib/new-year-counsel.js');
  const shape = (version) => newYear.newYearSectionsForPlan(version).map(({ key, minChars, maxChars }) => ({ key, minChars, maxChars }));
  assert.deepEqual(shape(3), shape(2));
  assert.equal(shape(3).length, 7);
  assert.equal(newYear.newYearSectionsForPlan(undefined), newYear.NEW_YEAR_AI_SECTIONS_V1);
  assert.equal(newYear.newYearSectionsForPlan(2), newYear.NEW_YEAR_AI_SECTIONS_V2);
  const { prompts, quality, actionPlan, fortuneData } = rehearseNewYear();
  for (const prompt of Object.values(prompts)) assert.doesNotMatch(prompt, WORK_TERMS);
  // mock 원문은 짧게 썼다. 길이 말고는 걸리는 것이 없어야 한다.
  assert.deepEqual(quality.issues.filter((issue) => !/^MIN_TOTAL_CHARS/.test(issue)), []);
  assert.ok(actionPlan.length >= 4);
  // 모델이 실천 줄을 빠뜨려도 계산된 달로 채운다. 외국어 상담에는 한국어 줄을 섞지 않는다.
  const filled = newYearPracticeRows([], fortuneData);
  assert.ok(filled.length >= 1 && filled.every((row) => /^\d+월 [가-힣]{2}월$/.test(row.period) && row.action && row.why));
  assert.deepEqual(newYearPracticeRows([], fortuneData, 'en'), []);
  const parsed = finishNewYearCounselText('몸을 먼저 챙겨라.\n\n[[PRACTICE]]\n3월 | 산책한다. | 목이 살아난다.');
  assert.doesNotMatch(parsed.text, /PRACTICE|\|/);
  assert.equal(parsed.actionPlan[0].period, '3월');
});

test('new year unknown hour shows no placeholder, and older plans still calculate with the old labels', () => {
  const { session } = rehearseNewYear();
  assert.doesNotMatch(JSON.stringify(session), /미산출/);
  assert.ok(session.actionPlan.length);
  const { input } = newYear.normalizeConsultationInput(NEW_YEAR_MOCK.body);
  assert.equal('wording' in newYear.calculateNewYearFortuneData(input, { authorityEnabled: true }), false);
});

test('new year PDF opens with the nature chapter and closes with the practice table; older records keep the old order', async () => {
  const { buildNewYearPdfChapters } = await load('app/new-year-ai-consultation/_lib/new-year-pdf-chapters.ts');
  const { session, actionPlan } = rehearseNewYear();
  const fresh = buildNewYearPdfChapters({ messages: session.messages, actionPlan }), older = buildNewYearPdfChapters({ messages: session.messages });
  assert.equal(fresh[1].title, '질문에 대한 답변');
  assert.equal(fresh.at(-1).figures[0].table.rows.length, actionPlan.length);
  assert.equal(older[0].title, '질문에 대한 답변');
  assert.ok(older.every((chapter) => !chapter.figures));
  assert.deepEqual(fresh.map((chapter) => chapter.title).sort(), older.map((chapter) => chapter.title).sort());
});

test('love secret help fallbacks stay on love, follow the written register and skip the closing chapter', async () => {
  const { finishLoveCounselGroup, LOVE_HELP_FALLBACKS } = await import('../../worker/lib/love-secret-counsel.js');
  const weak = '상대의 작은 말에도 예민해져 혼자 서운함을 쌓는 약점이 있습니다. 그래서 관계가 쉽게 지칩니다.';
  const group = { key: 'action', counsel: true };
  const row = { ok: true, extras: {}, sections: [{ title: '관계 단계별 실행 비책', body: weak }, { title: '마지막 상담사의 한마디', body: weak }] };
  const out = finishLoveCounselGroup(group, row, { groups: [group] });
  assert.ok(LOVE_HELP_FALLBACKS.some((clause) => out.sections[0].body.endsWith(`${clause} 도움이 됩니다.`)), out.sections[0].body);
  assert.equal(out.sections[1].body, weak);
  const haeyo = finishLoveCounselGroup(group, { ...row, sections: [{ title: '관계 단계별 실행 비책', body: '상대의 작은 말에도 예민해져 혼자 서운함을 쌓는 약점이 있어요. 그래서 관계가 쉽게 지쳐요.' }] }, { groups: [group] });
  assert.ok(LOVE_HELP_FALLBACKS.some((clause) => haeyo.sections[0].body.endsWith(`${clause} 도움이 돼요.`)), haeyo.sections[0].body);
});
