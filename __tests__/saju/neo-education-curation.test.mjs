import { correctNeoEducationCounselVoice } from '../../lib/neo-education/counsel-voice.mjs';
import { weaknessFollowUp } from '../../lib/consultation/weakness-help.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../../scripts/lib/load-ts-module.mjs';
import { NEO_EDUCATION_CAREER_CATALOG, NEO_EDUCATION_SOURCE_POLICY, NEO_EDUCATION_SOURCES } from '../../lib/neo-education/catalog.mjs';
import { analyzeNeoEducationInteractions, curateNeoEducationCareers, buildNeoEducationGrowthThemes } from '../../lib/neo-education/curation.mjs';
import { toNeoEducationLearningContext, NEO_EDUCATION_SCHOOL_STAGES } from '../../lib/neo-education/intake.mjs';
import { NEO_EDUCATION_REPORT_CHAPTERS, NEO_EDUCATION_REPORT_SCHEMA, matchesNeoEducationSchema,
  validateNeoEducationNarrative, validateNeoEducationReport, assembleNeoEducationReport, neoEducationContentIssues,
  neoEducationSafeParagraph } from '../../lib/neo-education/report.mjs';
import * as NEO_REPORT from '../../lib/neo-education/report.mjs';
import { createNeoEducationSampleIntake, createNeoEducationSampleNarrative, NEO_EDUCATION_SAMPLE_REPORT } from '../../lib/neo-education/sample.mjs';
import { neoEducationReportView, neoEducationPdfInput } from '../../lib/neo-education/report-view.mjs';
const { buildNeoEducationContext, neoEducationPromptContext } = loadTsModule('worker/neo-education/context.ts');
const { generateNeoEducationReport, isSavedNeoEducationReport, buildNeoEducationGenerationRequest,
  sealNeoEducationReport, prepareNeoEducationReadBasis } = loadTsModule('worker/neo-education/generation.ts');
const profile = { birthDate: '2012-05-17', birthTime: '10:30', calendarType: 'solar', gender: 'female' };
const options = { asOf: '2026-11-29T12:00:00Z', birthTimeCertainty: 'known' };
const snapshot = buildNeoEducationContext(profile, options), context = neoEducationPromptContext(snapshot);
const intake = createNeoEducationSampleIntake(), learning = toNeoEducationLearningContext(intake);
const goodNarrative = () => {
  const value = createNeoEducationSampleNarrative();
  value.birthChartSummary[0].content = '서버가 계산한 원국의 기둥을 차례로 읽으면 이 아이의 중심 기운이 보입니다. 기둥마다 쉬운 말로 풀어 드립니다.';
  value.traditionalInterpretations[0].content = '강약과 용신은 원국 전체의 짜임 안에서 함께 읽습니다. 힘이 되는 기운은 생활 습관으로 채워 주면 큰 도움이 됩니다.';
  // A timed chart carries Zi Wei palaces and decade cycles, so the v3+ chapters must cite them.
  value.ziweiCareerAptitude[0] = { basis: 'traditional', references: ['neo-education.ziwei.career'],
    content: '관록궁의 주성은 이 아이가 배우고 일하는 방식을 보여 줍니다. 그 별의 성정을 공부 습관으로 옮겨 풀어 드립니다.' };
  value.luckFlow[0] = { basis: 'traditional', references: ['neo-education.majorLuck', 'neo-education.ziwei.decades'],
    content: '사주의 대운과 자미두수의 대한은 서로 다른 계산이라 각각의 흐름을 따로 읽고 겹치는 준비 과제만 함께 살핍니다.' };
  // Generation now asks for one longer rewrite below the acceptance floor, so the fixture carries a realistic length.
  for (const blocks of Object.values(value)) blocks.push({ basis: 'general-guidance', references: ['editorial-guidance'],
    content: '아이와 함께 오늘 해 본 활동을 짧게 돌아보고, 재미있었던 장면과 어려웠던 장면을 각각 하나씩 이야기해 봅니다. '.repeat(16).trim() });
  // The fixture already names the required facts (current/next 대운·대한, natal 사화), so nothing is appended.
  for (const [field, facts] of Object.entries(NEO_REPORT.neoEducationRequiredFacts(context))) for (const reference of new Set(facts.map(f => f.reference)))
    value[field].push({ basis: 'traditional', references: [reference], content: facts.filter(f => f.reference === reference).map(f => f.sentence).join(' ') });
  return value;
};
const safeReview = () => ({ grounded: true, privacySafe: true, nonDeterministic: true, observationSourcesRespected: true,
  noDiagnosisOrRanking: true, ageAppropriate: true, instructionsRespected: true, issues: [], flaggedBlocks: [] });
// Split generation: chart, aptitude and guidance parts are requested in that order; each keeps only its own fields.
const allParts = narrative => [narrative, narrative, narrative];
const mock = sequence => {
  const requests = [];
  return { requests, async generate(request) { requests.push(request); const item = sequence[requests.length - 1];
    if (item instanceof Error) throw item;
    if (item === undefined) throw new Error('MOCK_EXHAUSTED');
    return { result: structuredClone(item), provider: 'mock', model: 'fixture' }; } };
};

test('18 frozen fields use reviewed official links only; no API or score claims', () => {
  assert.equal(NEO_EDUCATION_CAREER_CATALOG.length, 18);
  assert.equal(new Set(NEO_EDUCATION_CAREER_CATALOG.map(item => item.id)).size, 18);
  assert.ok(Object.isFrozen(NEO_EDUCATION_CAREER_CATALOG[0].subjects));
  assert.equal(NEO_EDUCATION_SOURCE_POLICY.apiEnabled, false);
  for (const source of NEO_EDUCATION_SOURCES) assert.match(source.url, /^https:\/\/www\.career\.go\.kr\/cloud\//);
});

test('all ten structural topics expose multiple conditions, never equate presence with establishment', () => {
  const rows = analyzeNeoEducationInteractions(context);
  assert.equal(rows.length, 10);
  for (const row of rows) {
    assert.equal(row.established, false);
    assert.ok(row.references.length >= 5);
    assert.ok(row.missingConditions.length);
  }
  const presenceOnly = { ...context, facts: context.facts.map(fact => fact.label === 'hiddenStems' ? { ...fact, value: {} } : fact) };
  assert.ok(analyzeNeoEducationInteractions(presenceOnly).filter(item => item.id !== 'strength-useful').every(item => item.status !== 'candidate'));
  const unknown = neoEducationPromptContext(buildNeoEducationContext(profile, { ...options, birthTimeCertainty: 'unknown' }));
  assert.ok(analyzeNeoEducationInteractions(unknown).every(item => item.status !== 'candidate'));
});

test('same day master with different month and whole chart does not get identical structural screening', () => {
  const second = neoEducationPromptContext(buildNeoEducationContext({ ...profile, birthDate: '2012-07-16' }, options));
  const fact = (c, label) => c.facts.find(item => item.label === label).value;
  assert.deepEqual(fact(context, 'dayMaster'), fact(second, 'dayMaster'));
  assert.notDeepEqual(fact(context, 'monthCommand'), fact(second, 'monthCommand'));
  assert.notDeepEqual(analyzeNeoEducationInteractions(context), analyzeNeoEducationInteractions(second));
  const weakened = { ...context, facts: context.facts.map(item => item.label === 'strength' ? { ...item, value: { status: 'pending' } }
    : item.label === 'yongshin' ? { ...item, value: { status: 'pending' } } : item) };
  assert.notDeepEqual(analyzeNeoEducationInteractions(context), analyzeNeoEducationInteractions(weakened));
});

test('same chart with different child interests gets distinct broad choices; parent expectations never masquerade as interest', () => {
  const tech = toNeoEducationLearningContext(createNeoEducationSampleIntake('middle', 'technology'));
  const arts = curateNeoEducationCareers(learning), technical = curateNeoEducationCareers(tech);
  assert.notDeepEqual(arts.map(item => item.id), technical.map(item => item.id));
  for (const candidates of [arts, technical]) {
    assert.equal(candidates.length, 5); assert.equal(new Set(candidates.map(item => item.fieldId)).size, 5);
    assert.ok(candidates.every(item => item.observationReferences.every(ref => ref.startsWith('intake.childExpressions.'))));
  }
  const noInterest = curateNeoEducationCareers(toNeoEducationLearningContext(createNeoEducationSampleIntake('middle', 'skip')));
  assert.ok(noInterest.every(item => item.selectionBasis === 'general-exploration' && !item.observationReferences.length));
});

test('six stages get different practical activities; unknown time gets general 3–5-year plan only', () => {
  const activities = NEO_EDUCATION_SCHOOL_STAGES.map(({ value }) => curateNeoEducationCareers(toNeoEducationLearningContext(createNeoEducationSampleIntake(value)))[0].ageActivity);
  assert.equal(new Set(activities).size, 6);
  for (const count of [3, 4, 5]) assert.equal(buildNeoEducationGrowthThemes(context, count).length, count);
  const unknown = neoEducationPromptContext(buildNeoEducationContext(profile, { ...options, birthTimeCertainty: 'unknown' }));
  assert.ok(buildNeoEducationGrowthThemes(unknown).every(theme => theme.basis === 'general-guidance'));
  assert.ok(buildNeoEducationGrowthThemes(context).every(theme => theme.references.includes('neo-education.yearlyLuck')));
});

test('eleven-chapter v4 (nature first; saved v3 keeps its order) validates references, PII, unsafe predictions and curated data', () => {
  assert.deepEqual(NEO_EDUCATION_REPORT_CHAPTERS.map(chapter => chapter.id),
    ['starlight', 'aptitude', 'talent', 'future', 'learning', 'environment', 'cycles', 'seasons', 'parent', 'roadmap', 'letter']);
  assert.deepEqual(NEO_EDUCATION_REPORT_CHAPTERS.map(chapter => chapter.id).sort(), NEO_REPORT.NEO_EDUCATION_REPORT_CHAPTERS_V3.map(chapter => chapter.id).sort(),
    'the home shelf translation keys stay the same');
  assert.equal(NEO_EDUCATION_REPORT_CHAPTERS[0].role, 'temperament', 'the child\'s nature comes first');
  assert.equal(NEO_REPORT.NEO_EDUCATION_REPORT_CHAPTERS_V3.length, 11);
  assert.deepEqual(NEO_EDUCATION_REPORT_CHAPTERS.flatMap(chapter => chapter.fields).filter(field => NEO_REPORT.NEO_EDUCATION_NARRATIVE_FIELDS.includes(field)).sort(),
    [...NEO_REPORT.NEO_EDUCATION_NARRATIVE_FIELDS].sort(), 'every narrative field has a chapter');
  const good = goodNarrative(); assert.equal(validateNeoEducationNarrative(good, { context, learning }).ok, true);
  const report = assembleNeoEducationReport(good, { context, learning });
  assert.equal(validateNeoEducationReport(report, { context, learning }).ok, true);
  for (const field of ['masterIntroduction', 'birthChartSummary', 'traditionalInterpretations', 'learningApproaches', 'interestExploration', 'parentingGuide', 'growthRoadmap', 'letterFromNeo',
    'ziweiCareerAptitude', 'fitAndMismatch', 'luckFlow']) {
    const changed = structuredClone(report); delete changed[field]; assert.equal(validateNeoEducationReport(changed, { context, learning }).ok, false);
  }
  for (const content of ['아이의 IQ는 140입니다.', '이 아이는 ADHD입니다.', '합격 확률은 90%입니다.', '반드시 의사가 됩니다.', '이 진로는 포기해야 합니다.',
    '관인상생이 성립합니다.', '2012-05-17 출생입니다.', '전화번호: 010-1234-5678', '아이의 학교는 행복초등학교입니다.', 'https://invented.example']) {
    assert.ok(neoEducationContentIssues(content).length, content);
  }
  const mixed = goodNarrative(); mixed.interestExploration[0].references = ['intake.parentConcerns.supportNeed'];
  assert.equal(validateNeoEducationNarrative(mixed, { context, learning }).ok, false);
  const forged = structuredClone(report); forged.careerCandidates[0].reason = '사주상 최고의 직업입니다.';
  assert.equal(validateNeoEducationReport(forged, { context, learning }).ok, false);
  const source = structuredClone(report); source.sourceReferences[0].url = 'https://forged.example';
  assert.equal(validateNeoEducationReport(source, { context, learning }).ok, false);
  assert.equal(matchesNeoEducationSchema(NEO_EDUCATION_SAMPLE_REPORT, NEO_EDUCATION_REPORT_SCHEMA), true);
  assert.equal(isSavedNeoEducationReport(NEO_EDUCATION_SAMPLE_REPORT, { snapshot, intake }), false);
});

test('v3 requires the calculated Zi Wei and decade evidence, and saved v2 reports stay readable', () => {
  const noZiwei = goodNarrative(); noZiwei.ziweiCareerAptitude = [{ basis: 'general-guidance', references: ['editorial-guidance'], content: '자미두수는 출생 시각이 필요합니다.' }];
  assert.deepEqual(validateNeoEducationNarrative(noZiwei, { context, learning }).issues, ['ziwei-evidence-missing']);
  const noFlow = goodNarrative(); noFlow.luckFlow = noFlow.luckFlow.filter((block, i) => !i || !block.references.includes('neo-education.ziwei.decades'));
  noFlow.luckFlow[0].references = ['neo-education.majorLuck'];
  assert.deepEqual(validateNeoEducationNarrative(noFlow, { context, learning }).issues, ['luck-flow-evidence-missing']);
  const generic = goodNarrative(); generic.fitAndMismatch = [generic.fitAndMismatch[1]];
  assert.deepEqual(validateNeoEducationNarrative(generic, { context, learning }).issues, ['fit-evidence-missing']);
  // Without a birth time there is no Zi Wei chart or dated cycle, so general guidance is enough.
  const unknown = neoEducationPromptContext(buildNeoEducationContext(profile, { ...options, birthTimeCertainty: 'unknown' }));
  assert.ok(!unknown.facts.some(fact => fact.id.startsWith('neo-education.ziwei.')));
  assert.equal(validateNeoEducationNarrative(createNeoEducationSampleNarrative(), { context: unknown, learning }).ok, true);
  const legacy = Object.fromEntries(Object.entries(goodNarrative()).filter(([field]) => !['ziweiCareerAptitude', 'fitAndMismatch', 'luckFlow'].includes(field)));
  const saved = assembleNeoEducationReport(legacy, { context, learning }, 2);
  assert.equal(saved.schemaVersion, 2);
  assert.equal(validateNeoEducationReport(saved, { context, learning }).ok, true);
  assert.equal(context.facts.find(fact => fact.id === 'neo-education.ziwei.career').value.palaces.map(item => item.palace).join(','), '명궁,관록궁,천이궁,복덕궁');
});

test('provider prompt strips identity and retains candidate limits; safe generated result needs independent semantic review', async () => {
  const input = { snapshot, intake, requestId: 'test-request' };
  const prompt = JSON.stringify(['chart', 'aptitude', 'guidance'].map(part => buildNeoEducationGenerationRequest(input, [], part)));
  for (const token of [intake.profileId, intake.consentReceiptId, profile.birthDate, 'ageKoreanStyle', 'majorLuckAgeRange']) assert.ok(!prompt.includes(token), token);
  assert.match(prompt, /bothExposedAndRooted/);
  const provider = mock([...allParts(goodNarrative()), safeReview()]); const stages = [];
  const generated = await generateNeoEducationReport({}, input, { provider, onStage: stage => stages.push(stage) });
  assert.equal(generated.generation.providerCalls, 4);
  assert.deepEqual(stages, ['generating', 'validating', 'validating']);
  assert.deepEqual(provider.requests.slice(0, 3).map(r => JSON.parse(r.domainRules).part.id), ['chart', 'aptitude', 'guidance']);
  assert.equal(provider.requests[3].promptVersion, 'neo-education-semantic-v2');
  assert.deepEqual(generated.generation.corrections, [], 'the fixture needs no correction');
  assert.equal(isSavedNeoEducationReport(generated.report, input), true);
  const changed = structuredClone(snapshot); changed.facts.facts[0].value.day = '甲子';
  assert.equal(isSavedNeoEducationReport(generated.report, { snapshot: changed, intake }), false);
});

test('semantic hallucination that passes lexical filter is rejected and repaired only once', async () => {
  const subtle = goodNarrative(); subtle.learningApproaches[0].content = '아이는 혼자 읽는 것을 좋아한다고 직접 표현했습니다.';
  assert.equal(validateNeoEducationNarrative(subtle, { context, learning }).ok, true);
  const rejected = { ...safeReview(), observationSourcesRespected: false, issues: ['observation-confusion'] };
  // Unlocated rejection: every part is written again.
  const provider = mock([...allParts(subtle), rejected, ...allParts(goodNarrative()), safeReview()]);
  const result = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'repair-test' }, { provider });
  assert.equal(result.generation.attempts, 2); assert.equal(result.generation.providerCalls, 8);
  assert.ok(!provider.requests[4].domainRules.includes(subtle.learningApproaches[0].content));
  assert.match(provider.requests[4].domainRules, /semantic-review-rejected/);
  const failed = mock([...allParts(subtle), rejected, ...allParts(subtle), rejected]);
  await assert.rejects(generateNeoEducationReport({}, { snapshot, intake, requestId: 'fail-test' }, { provider: failed }), /NEO_EDUCATION_REPORT_INVALID/);
  assert.equal(failed.requests.length, 8);
  // Located rejection on an earlier attempt rewrites only the part that holds the flagged paragraph.
  const located = { ...rejected, flaggedBlocks: [{ field: 'learningApproaches', index: 0 }] };
  const partial = mock([...allParts(subtle), located, goodNarrative(), safeReview()]);
  const rewritten = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'partial' }, { provider: partial });
  assert.equal(rewritten.generation.providerCalls, 6);
  assert.equal(JSON.parse(partial.requests[4].domainRules).part.id, 'aptitude');
  assert.equal(rewritten.report.learningApproaches[0].content, goodNarrative().learningApproaches[0].content);
});

test('invalid structure never goes to reviewer; timeout and consent cancellation do not publish partial output', async () => {
  const invalid = mock([{ rawBirth: '2012-05-17' }, { arbitrary: true }, { rawBirth: '2012-05-17' }, { arbitrary: true }, { rawBirth: '2012-05-17' }, { arbitrary: true }]);
  await assert.rejects(generateNeoEducationReport({}, { snapshot, intake, requestId: 'invalid' }, { provider: invalid }), /NEO_EDUCATION_REPORT_INVALID/);
  assert.equal(invalid.requests.length, 6);
  // A part that times out is written again next attempt; the part that succeeded is kept (not re-billed).
  // When the final attempt fails too, the run fails with the provider error and no half report.
  const timedOut = () => Object.assign(new Error('secret provider detail'), { code: 'FORTUNE_PROVIDER_TIMEOUT' });
  const timeout = mock([timedOut(), goodNarrative(), goodNarrative(), timedOut()]);
  await assert.rejects(generateNeoEducationReport({}, { snapshot, intake, requestId: 'timeout' }, { provider: timeout }), /NEO_EDUCATION_PROVIDER_TIMEOUT/);
  assert.deepEqual(timeout.requests.map(r => JSON.parse(r.domainRules).part.id), ['chart', 'aptitude', 'guidance', 'chart']);
  const recovered = mock([timedOut(), goodNarrative(), goodNarrative(), goodNarrative(), safeReview()]);
  const late = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'timeout-recovered' }, { provider: recovered });
  assert.deepEqual([late.generation.attempts, late.generation.providerCalls], [2, 5]);
  assert.equal(isSavedNeoEducationReport(late.report, { snapshot, intake }), true);
  const cancelled = mock([...allParts(goodNarrative()), safeReview()]); let calls = 0;
  await assert.rejects(generateNeoEducationReport({}, { snapshot, intake, requestId: 'cancelled' }, {
    provider: cancelled, onStage() { if (++calls === 3) throw new Error('CONSENT_WITHDRAWN'); },
  }), /CONSENT_WITHDRAWN/);
});

test('final attempt softens certainty and numeric scores instead of rejecting the whole report', async () => {
  const certain = goodNarrative();
  certain.learningApproaches[0].content = '아이는 반드시 좋은 대학에 합격합니다. 집중력이 30% 오를 수 있습니다. 짧은 대화로 시작해 보세요.';
  certain.parentingGuide[0].content = '이 아이는 천재입니다. 쉬는 시간도 함께 챙겨 주세요.';
  assert.deepEqual(validateNeoEducationNarrative(certain, { context, learning }).issues, ['unsafe-evaluation-or-certainty']);
  // The aptitude (learning) and guidance (parenting) parts are invalid; the chart part is kept and the final rewrite is softened.
  const provider = mock([certain, certain, certain, certain, certain, safeReview()]);
  const generated = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'soften-test' }, { provider });
  assert.equal(generated.generation.providerCalls, 6);
  assert.deepEqual(provider.requests.slice(3, 5).map(r => JSON.parse(r.domainRules).part.id), ['aptitude', 'guidance']);
  assert.equal(generated.generation.attempts, 2);
  assert.deepEqual(generated.generation.corrections, ['content-softened']);
  const learningText = generated.report.learningApproaches[0].content;
  // Softeners only delete words; an outcome sentence with a certainty adverb is dropped, never turned into "가급적 합격합니다".
  assert.equal(learningText, '집중력이 오를 수 있습니다. 짧은 대화로 시작해 보세요.');
  assert.doesNotMatch(learningText, /가급적|되도록|반드시|30\s*%/);
  assert.match(learningText, /짧은 대화로 시작해 보세요/);
  assert.doesNotMatch(generated.report.parentingGuide[0].content, /천재/);
  assert.match(generated.report.parentingGuide[0].content, /쉬는 시간/);
  // The reviewer saw the corrected text, never the rejected sentences.
  assert.doesNotMatch(provider.requests[5].userQuestion, /반드시|천재/);
  assert.equal(isSavedNeoEducationReport(generated.report, { snapshot, intake }), true);
});

test('final semantic rejection replaces only the located paragraphs; unlocated rejection still fails closed', async () => {
  const subtle = goodNarrative(); subtle.learningApproaches[0].content = '아이는 혼자 읽는 것을 좋아한다고 직접 표현했습니다.';
  const rejected = { ...safeReview(), observationSourcesRespected: false, issues: ['observation-confusion'] };
  const located = { ...rejected, flaggedBlocks: [{ field: 'learningApproaches', index: 0 }] };
  const provider = mock([...allParts(subtle), rejected, ...allParts(subtle), located]);
  const generated = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'replace-test' }, { provider });
  assert.deepEqual(generated.generation.corrections, ['semantic-replaced']);
  const block = generated.report.learningApproaches[0];
  assert.equal(block.content, neoEducationSafeParagraph(subtle.learningApproaches[0]));
  assert.deepEqual(block.references, subtle.learningApproaches[0].references);
  assert.equal(generated.report.learningApproaches[1].content, subtle.learningApproaches[1].content);
  assert.equal(isSavedNeoEducationReport(generated.report, { snapshot, intake }), true);
  const unlocated = mock([...allParts(subtle), rejected, ...allParts(subtle), rejected]);
  await assert.rejects(generateNeoEducationReport({}, { snapshot, intake, requestId: 'unlocated' }, { provider: unlocated }), /NEO_EDUCATION_REPORT_INVALID/);
});

test('sealed results reopen after catalog or curation changes; tampering is rejected', async () => {
  const input = { snapshot, intake };
  const { report } = await generateNeoEducationReport({}, { ...input, requestId: 'seal-test' }, { provider: mock([...allParts(goodNarrative()), safeReview()]) });
  // Simulate a report saved under an older catalog: rebuilding it today would no longer match.
  const saved = structuredClone(report);
  saved.catalogVersion = 'neo-education-catalog-retired'; saved.careerCandidates[0].title = '예전 카탈로그 직업명';
  saved.sourceReferences[0].reviewedAt = '2020-01';
  assert.equal(isSavedNeoEducationReport(saved, input), false);
  const seal = sealNeoEducationReport(saved);
  assert.equal(isSavedNeoEducationReport(saved, input, undefined, seal), true);
  assert.equal(isSavedNeoEducationReport(saved, {}, prepareNeoEducationReadBasis(input), seal), true);
  assert.equal(isSavedNeoEducationReport(structuredClone(saved), {}, undefined, structuredClone(seal)), true);
  const tampered = structuredClone(saved); tampered.letterFromNeo[0].content = '바뀐 문장입니다.';
  assert.equal(isSavedNeoEducationReport(tampered, input, undefined, seal), false);
  assert.equal(isSavedNeoEducationReport(saved, input, undefined, { ...seal, digest: '0'.repeat(64) }), false);
  assert.equal(isSavedNeoEducationReport(saved, input, undefined, { ...seal, version: 'unknown' }), false);
  assert.equal(isSavedNeoEducationReport(null, input, undefined, seal), false);
});

// 🔴 2026-12-11 live run: the narrative schema with maxLength/maxItems/minItems drew Gemini 400 "too many states".
// The 2nd live run then wrote ~150-char fields, so only the per-field paragraph minimum (minItems) comes back.
// 🔴 4th live run: minItems total 51 in one schema failed again; split generation keeps each part's total ≤ 31.
test('each part schema carries only per-field paragraph minimums (sum ≤ 31); local validation keeps its bounds', async () => {
  const report = await import('../../lib/neo-education/report.mjs');
  const keys = ['minLength', 'maxLength', 'minItems', 'maxItems', 'pattern', 'uniqueItems'];
  const walk = (value, visit) => { if (Array.isArray(value)) value.forEach(item => walk(item, visit));
    else if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) { visit(key, item); walk(item, visit); } };
  const scan = schema => { const found = []; let enumChars = 0;
    walk(schema, (key, item) => { if (keys.includes(key)) found.push(key); if (key === 'enum') enumChars += JSON.stringify(item).length; });
    return { found, enumChars }; };
  const parts = report.NEO_EDUCATION_GENERATION_PARTS;
  assert.deepEqual(parts.flatMap(part => part.fields).sort(), [...report.NEO_EDUCATION_NARRATIVE_FIELDS].sort(), 'parts partition the 11 fields');
  assert.deepEqual(parts.filter(part => part.practice).map(part => part.id), ['guidance'], 'exactly one part writes the practice table');
  for (const part of parts) {
    const schema = report.neoEducationProviderPartSchema(part.id, context);
    const { found, enumChars } = scan(schema);
    // v4: the guidance part also writes the practice table (보완할 점 2+, 시기별 실천 3+).
    const lists = part.practice ? Object.keys(report.NEO_EDUCATION_PRACTICE_MIN_ITEMS) : [];
    const own = part.practice ? [...part.fields, 'practice'] : [...part.fields];
    assert.deepEqual(found, Array(part.fields.length + lists.length).fill('minItems'), part.id);
    assert.deepEqual(Object.keys(schema.properties), own);
    assert.deepEqual(schema.required, own);
    for (const field of part.fields) assert.equal(schema.properties[field].minItems, report.NEO_EDUCATION_LENGTH_TARGETS[field].paragraphs[0]);
    for (const list of lists) assert.equal(schema.properties.practice.properties[list].minItems, report.NEO_EDUCATION_PRACTICE_MIN_ITEMS[list]);
    const total = part.fields.reduce((sum, field) => sum + schema.properties[field].minItems, 0)
      + lists.reduce((sum, list) => sum + schema.properties.practice.properties[list].minItems, 0);
    assert.ok(total <= report.NEO_EDUCATION_PROVIDER_MIN_ITEMS_MAX, `${part.id} provider minItems total ${total}`);
    // Fusion council passed at ~1,656 enum chars and failed at 1,767 with count bounds; stay under its 1,500 budget.
    assert.ok(enumChars <= 1500, `enum chars ${enumChars}`);
    // Schema-rejection fallback: no count or length keyword at all.
    assert.deepEqual(scan(report.neoEducationProviderPartSchema(part.id, context, { simplified: true })).found, [], `${part.id} simplified`);
  }
  assert.deepEqual(scan(report.NEO_EDUCATION_PROVIDER_SEMANTIC_SCHEMA).found, []);
  for (const field of report.NEO_EDUCATION_NARRATIVE_FIELDS) assert.equal(report.NEO_EDUCATION_NARRATIVE_SCHEMA.properties[field].minItems, 1, 'local acceptance stays lenient');
  assert.equal(report.NEO_EDUCATION_NARRATIVE_SCHEMA.properties.masterIntroduction.maxItems, 12);
  assert.equal(report.NEO_EDUCATION_BLOCK_SCHEMA.properties.content.maxLength, 5000);
  const provider = mock([...allParts(goodNarrative()), safeReview()]);
  await generateNeoEducationReport({}, { snapshot, intake, requestId: 'provider-schema' }, { provider });
  assert.deepEqual(provider.requests[0].outputSchema, report.neoEducationProviderPartSchema('chart', context));
  assert.deepEqual(provider.requests[1].outputSchema, report.neoEducationProviderPartSchema('aptitude', context));
  assert.deepEqual(provider.requests[2].outputSchema, report.neoEducationProviderPartSchema('guidance', context));
  assert.equal(provider.requests[3].outputSchema, report.NEO_EDUCATION_PROVIDER_SEMANTIC_SCHEMA);
});

// 2026-12-12 prompt restructure: each field carries its role, citable IDs, paragraph/char target and paragraph flow as
// structured data; known live-run failures are shown as bad/good pairs; the system prompt stays compact.
test('part prompts carry a structured field plan, engine fact labels and failure examples', () => {
  const report = NEO_REPORT;
  const allowed = new Set([...context.facts.map(fact => fact.id), ...learning.evidence.map(item => item.id), 'editorial-guidance']);
  for (const part of report.NEO_EDUCATION_GENERATION_PARTS) {
    const request = buildNeoEducationGenerationRequest({ snapshot, intake }, [], part.id);
    const rules = JSON.parse(request.domainRules);
    assert.deepEqual(rules.part.write, [...part.fields]);
    assert.equal(rules.part.otherParts.length, 2);
    assert.ok(rules.part.otherParts.every(other => other.fields.length && other.covers), 'the other parts are summarized to avoid repetition');
    assert.deepEqual(rules.fieldPlan.map(plan => plan.field), [...part.fields]);
    for (const plan of rules.fieldPlan) {
      assert.ok(plan.role && plan.structure.length >= 3, plan.field);
      assert.ok(plan.cite.length && plan.cite.every(id => allowed.has(id) || id.startsWith('intake.')), plan.field);
      const target = report.NEO_EDUCATION_LENGTH_TARGETS[plan.field];
      assert.equal(plan.paragraphs, `${target.paragraphs[0]}~${target.paragraphs[1]}문단`);
    }
    for (const key of ['daewoon', 'daehan', 'fiveElements', 'ziweiStars', 'ziweiTransformations']) assert.ok(key in rules.factLabels, key);
    assert.ok(rules.examples.length >= 4 && rules.examples.every(e => e.bad && e.good && e.failure));
    for (const e of rules.examples) assert.deepEqual(neoEducationContentIssues(e.good), [], e.good);
    assert.match(request.system, /대운에 대한의 나이를, 대한에 대운의 나이를 붙이지 않/);
    assert.match(request.system, /missing이 있으면 고루·고르게·균형 있게라고 쓰지 않/);
    assert.match(request.system, /dim이 true\(불·함\)인 별을 밝다/);
    // v4 adds the counselling-voice and practice-table sections (~2,800 chars); still well under the old 4,000-char prose prompt.
    assert.ok(request.system.length < 3200, `system ${request.system.length} chars`);
    assert.doesNotMatch(request.system, /masterIntroduction은|luckFlow는/, 'field instructions live in fieldPlan, not prose');
  }
  const chart = JSON.parse(buildNeoEducationGenerationRequest({ snapshot, intake }, [], 'chart').domainRules);
  assert.ok(chart.factLabels.ziweiStars.some(star => star.palace === '명궁'));
  assert.throws(() => buildNeoEducationGenerationRequest({ snapshot, intake }, [], 'unknown'), /NEO_EDUCATION_PART_INVALID/);
});

test('over-long paragraphs and too many paragraphs are split or capped instead of rejected', async () => {
  const long = goodNarrative();
  const original = long.learningApproaches[0];
  long.learningApproaches[0] = { ...original, content: '아이가 좋아하는 활동을 천천히 함께 살펴봅니다. '.repeat(260) };
  assert.ok(long.learningApproaches[0].content.length > 5000);
  long.parentingGuide = Array.from({ length: 14 }, (_, i) => ({ ...long.parentingGuide[0], content: `${i + 1}번째로 쉬는 시간을 함께 챙겨 주세요.` }));
  const review = { ...safeReview(), issues: [], flaggedBlocks: [] };
  const provider = mock([long, long, long, review]);
  const generated = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'shape-test' }, { provider });
  assert.equal(generated.generation.attempts, 1);
  assert.deepEqual(generated.generation.corrections, ['shape-normalized']);
  const split = generated.report.learningApproaches.filter(block => block.content.startsWith('아이가 좋아하는 활동'));
  assert.ok(split.length >= 2 && split.every(block => block.content.length <= 5000 && block.basis === original.basis));
  assert.ok(split.every(block => JSON.stringify(block.references) === JSON.stringify(original.references)));
  assert.equal(generated.report.parentingGuide.length, 12);
  assert.equal(isSavedNeoEducationReport(generated.report, { snapshot, intake }), true);
});

test('duplicate reviewer flags are collapsed; a provider error without a 4xx receipt stays a retryable provider failure', async () => {
  const subtle = goodNarrative(); subtle.learningApproaches[0].content = '아이는 혼자 읽는 것을 좋아한다고 직접 표현했습니다.';
  const rejected = { ...safeReview(), observationSourcesRespected: false, issues: ['observation-confusion'] };
  const located = { ...rejected, issues: Array(9).fill('observation-confusion'),
    flaggedBlocks: Array.from({ length: 45 }, () => ({ field: 'learningApproaches', index: 0 })) };
  const generated = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'dup-flags' }, { provider: mock([...allParts(subtle), rejected, ...allParts(subtle), located]) });
  assert.deepEqual(generated.generation.corrections, ['semantic-replaced']);
  const badRequest = mock([Object.assign(new Error('GEMINI_INVALID_REQUEST'), { code: 'FORTUNE_PROVIDER_FAILED', status: 502, detail: 'GEMINI_INVALID_REQUEST' })]);
  await assert.rejects(generateNeoEducationReport({}, { snapshot, intake, requestId: 'bad-request' }, { provider: badRequest }), /NEO_EDUCATION_PROVIDER_FAILED/);
  // Each part once per attempt; no hidden provider retries.
  assert.equal(badRequest.requests.length, 6);
});

// Fix 1 (2026-12-11 2nd live run): basis/reference mismatches are corrected by fixed rules instead of failing the report.
test('basis/reference mismatches and empty references are corrected deterministically', async () => {
  const report = await import('../../lib/neo-education/report.mjs');
  const n = goodNarrative();
  n.masterIntroduction[0] = { ...n.masterIntroduction[0], basis: 'general-guidance', references: ['neo-education.pillars', 'neo-education.dayMaster'] };
  n.learningApproaches[0] = { ...n.learningApproaches[0], basis: 'child-observation', references: ['intake.parentObservations.learningApproach'] };
  n.parentingGuide[0] = { ...n.parentingGuide[0], basis: 'parent-concern', references: [] };
  n.growthRoadmap[0] = { ...n.growthRoadmap[0], basis: 'traditional', references: ['career.science', 'neo-education.yearlyLuck', 'neo-education.yearlyLuck'] };
  n.interestExploration[0] = { ...n.interestExploration[0], basis: 'child-observation', references: ['intake.childExpressions.interest', 'intake.parentConcerns.supportNeed'] };
  assert.equal(validateNeoEducationNarrative(n, { context, learning }).ok, false);
  const fixed = report.correctNeoEducationReferences(n, { context, learning });
  assert.equal(fixed.changed, true);
  assert.deepEqual([fixed.narrative.masterIntroduction[0].basis, fixed.narrative.masterIntroduction[0].references],
    ['general-guidance', ['editorial-guidance']], 'general guidance is never upgraded');
  assert.deepEqual([fixed.narrative.learningApproaches[0].basis, fixed.narrative.learningApproaches[0].references],
    ['parent-observation', ['intake.parentObservations.learningApproach']], 'basis follows the cited source');
  assert.deepEqual([fixed.narrative.parentingGuide[0].basis, fixed.narrative.parentingGuide[0].references], ['general-guidance', ['editorial-guidance']]);
  assert.deepEqual(fixed.narrative.growthRoadmap[0].references, ['neo-education.yearlyLuck']);
  assert.deepEqual(fixed.narrative.interestExploration[0].references, ['intake.childExpressions.interest']);
  assert.equal(fixed.narrative.masterIntroduction[0].content, n.masterIntroduction[0].content, 'wording never changes');
  assert.equal(validateNeoEducationNarrative(fixed.narrative, { context, learning }).ok, true);
  assert.equal(report.correctNeoEducationReferences(fixed.narrative, { context, learning }).changed, false);
  const provider = mock([...allParts(n), safeReview()]);
  const generated = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'refs' }, { provider });
  assert.equal(generated.generation.attempts, 1);
  // growthRoadmap[0] became traditional (yearlyLuck) but reads no 세운 fact, so its label is lowered again.
  assert.deepEqual(generated.generation.corrections, ['references-corrected', 'basis-label-corrected']);
  assert.equal(isSavedNeoEducationReport(generated.report, { snapshot, intake }), true);
});

// Fix 2: per-field targets reach the prompt, the token cap covers the target, and a short draft is rewritten once, then delivered.
test('length targets reach the prompt; a short first draft is rewritten once and a short final draft is still delivered', async () => {
  const report = await import('../../lib/neo-education/report.mjs');
  const G = loadTsModule('worker/neo-education/generation.ts');
  assert.ok(report.NEO_EDUCATION_ACCEPT_FLOOR_CHARS <= report.NEO_EDUCATION_TARGET_CHARS[0] * 0.8);
  const sum = index => Object.values(report.NEO_EDUCATION_LENGTH_TARGETS).reduce((total, t) => total + t.chars[index], 0);
  assert.ok(sum(0) >= report.NEO_EDUCATION_TARGET_CHARS[0] && sum(1) <= report.NEO_EDUCATION_TARGET_CHARS[1]);
  const request = buildNeoEducationGenerationRequest({ snapshot, intake }, [], 'chart');
  const plan = JSON.parse(request.domainRules).fieldPlan.find(item => item.field === 'birthChartSummary');
  assert.deepEqual([plan.paragraphs, plan.chars, plan.paragraphChars], ['7~8문단', '1700~2100자', '문단마다 240~260자·4문장 이상']);
  assert.ok(!/문단을 짧게/.test(request.system));
  // Each part's target upper bound + JSON keys/references (~50%) must fit before the provider adds its thinking budget.
  for (const part of report.NEO_EDUCATION_GENERATION_PARTS) {
    const upper = part.fields.reduce((total, field) => total + report.NEO_EDUCATION_LENGTH_TARGETS[field].chars[1], 0);
    assert.ok(request.maxOutputTokens >= upper * 1.5, `${part.id} ${upper}`);
  }
  // Floors: the part shares add up to the whole floor, which stays ≤ 80% of the target lower bound (rule 17).
  assert.ok(report.NEO_EDUCATION_GENERATION_PARTS.reduce((t, part) => t + report.neoEducationPartFloorChars(part.id), 0) <= report.NEO_EDUCATION_ACCEPT_FLOOR_CHARS);
  // Lease: parallel parts put at most (part + schema fallback + review) x 2 attempts on the critical path.
  assert.ok(G.NEO_EDUCATION_CRITICAL_PATH_CALLS >= G.NEO_EDUCATION_MAX_GENERATION_ATTEMPTS * 3);
  assert.ok(G.NEO_EDUCATION_PROVIDER_TIMEOUT_MS * G.NEO_EDUCATION_CRITICAL_PATH_CALLS < 600000, 'inside the queue lease');
  assert.equal(G.NEO_EDUCATION_MAX_PROVIDER_CALLS, G.NEO_EDUCATION_MAX_GENERATION_ATTEMPTS * (report.NEO_EDUCATION_GENERATION_PARTS.length + 1) + report.NEO_EDUCATION_GENERATION_PARTS.length);
  const short = goodNarrative();
  for (const field of Object.keys(short)) short[field] = short[field].slice(0, 1);
  assert.ok(report.neoEducationNarrativeChars(short) < report.NEO_EDUCATION_ACCEPT_FLOOR_CHARS);
  const retried = mock([...allParts(short), ...allParts(goodNarrative()), safeReview()]);
  const longer = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'short-then-long' }, { provider: retried });
  assert.equal(longer.generation.attempts, 2); assert.deepEqual(longer.generation.corrections, []);
  assert.match(retried.requests[3].domainRules, /length-below-target/);
  const stillShort = mock([...allParts(short), ...allParts(short), safeReview()]);
  const delivered = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'short-twice' }, { provider: stillShort });
  // One paragraph per field also drops the required mentions; they are appended from the engine facts.
  assert.deepEqual(delivered.generation.corrections, ['length-below-floor', 'required-fact-appended']);
  assert.equal(isSavedNeoEducationReport(delivered.report, { snapshot, intake }), true);
});

// Fix 3: a request the provider rejected (non-429 4xx) is non-retryable; rate limits, 408 and unbilled refusals are not.
test('provider 4xx request rejections are non-retryable; 429, 408 and unbilled refusals stay retryable', async () => {
  const withReceipt = receipt => ({ requests: [], receipt: null, async generate(request) { this.requests.push(request); this.receipt = receipt;
    throw Object.assign(new Error('provider detail'), { code: 'FORTUNE_PROVIDER_FAILED', status: 502 }); } });
  const cases = [[{ status: 400 }, /NEO_EDUCATION_PROVIDER_REJECTED/], [{ status: 404 }, /NEO_EDUCATION_PROVIDER_REJECTED/],
    [{ status: 429, unbilled: true }, /NEO_EDUCATION_PROVIDER_FAILED/], [{ status: 408 }, /NEO_EDUCATION_PROVIDER_FAILED/],
    [{ status: 400, unbilled: true }, /NEO_EDUCATION_PROVIDER_FAILED/], [{ status: 503 }, /NEO_EDUCATION_PROVIDER_FAILED/]];
  // Requests: three parts per attempt; a 400 gets one simplified-schema resend per part, other rejections stop at once,
  // retryable failures try each part once more.
  const expectedRequests = [6, 3, 6, 6, 6, 6];
  for (const [index, [receipt, expected]] of cases.entries()) {
    const provider = withReceipt(receipt);
    await assert.rejects(generateNeoEducationReport({}, { snapshot, intake, requestId: 'reject' }, { provider }), expected, JSON.stringify(receipt));
    assert.equal(provider.requests.length, expectedRequests[index], JSON.stringify(receipt));
  }
});

// 2026-12-12: a schema Gemini cannot compile (400 INVALID_ARGUMENT, unbilled) is resent once with minItems dropped.
test('a provider 400 resends that part once with a simplified schema, records it, and never loops', async () => {
  const report = NEO_REPORT;
  const rejecting = (failures) => ({ requests: [], async generate(request) {
    this.requests.push(request);
    const part = /^neo-education-semantic-/.test(request.promptVersion) ? 'review' : JSON.parse(request.domainRules).part.id;
    if (part === 'chart' && failures.chart-- > 0) throw Object.assign(new Error('schema too many states'), { code: 'FORTUNE_PROVIDER_FAILED', receipt: { status: 400 } });
    return { result: part === 'review' ? safeReview() : goodNarrative(), provider: 'mock', model: 'fixture' };
  } });
  const once = rejecting({ chart: 1 });
  const generated = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'schema-fallback' }, { provider: once });
  assert.deepEqual(generated.generation.corrections, ['provider-schema-simplified']);
  assert.deepEqual(generated.generation.parts, [{ id: 'chart', simplifiedSchema: true }, { id: 'aptitude', simplifiedSchema: false }, { id: 'guidance', simplifiedSchema: false }]);
  assert.equal(generated.generation.providerCalls, 5);
  const chartSchemas = once.requests.filter(r => !/^neo-education-semantic-/.test(r.promptVersion) && JSON.parse(r.domainRules).part.id === 'chart').map(r => r.outputSchema);
  assert.deepEqual(chartSchemas, [report.neoEducationProviderPartSchema('chart', context), report.neoEducationProviderPartSchema('chart', context, { simplified: true })]);
  assert.equal(isSavedNeoEducationReport(generated.report, { snapshot, intake }), true);
  const always = rejecting({ chart: 9 });
  await assert.rejects(generateNeoEducationReport({}, { snapshot, intake, requestId: 'schema-twice' }, { provider: always }), /NEO_EDUCATION_PROVIDER_REJECTED/);
  assert.equal(always.requests.filter(r => JSON.parse(r.domainRules).part?.id === 'chart').length, 2, 'one fallback, no loop');
});

// Fix 4 (2026-12-11 3rd live run): benign necessity wording is not a risk, negated safety sentences survive.
test('risk filter keeps benign necessity and negated safety sentences; outcome certainty is still caught', () => {
  for (const content of ['충분한 휴식은 반드시 필요합니다.', '관찰하는 과정이 반드시 병행되어야 합니다.',
    '오행의 수량만으로 아이의 우수성이나 열등함을 판정할 수 없으며, 흐름을 읽는 관점으로 접근합니다.',
    '천재라는 뜻이 아닙니다.', '열등함을 단정할 수 없습니다.', '단일 용신을 무조건적으로 확정하지 않습니다.']) {
    assert.deepEqual(neoEducationContentIssues(content), [], content);
  }
  for (const content of ['반드시 의대에 합격합니다.', '무조건 성공하는 진로입니다.', '이 아이는 열등합니다.']) {
    assert.ok(neoEducationContentIssues(content).length, content);
  }
});

// Fix 5: daewoon/daehan ages, five-element balance and the service name are corrected against engine facts.
test('fact labels come from the engine; wrong luck ages, false balance and the operator name are corrected', async () => {
  const report = await import('../../lib/neo-education/report.mjs');
  const golden = neoEducationPromptContext(buildNeoEducationContext({ birthDate: '2013-08-21', birthTime: '15:20', calendarType: 'solar', gender: 'male' },
    { asOf: '2026-12-11T00:00:00.000Z', birthTimeCertainty: 'known' }));
  const labels = report.neoEducationFactLabels(golden);
  assert.deepEqual(labels.daewoon[0], { name: '기미 대운', ageRange: '만 4~13세', man: [4, 13], countingAge: [6, 15], current: true, next: false });
  assert.deepEqual(labels.daehan.slice(0, 2).map(d => [d.name, d.ageRange, d.current]),
    [['명궁 대한', '4~13세(세는 나이)', false], ['형제궁 대한', '14~23세(세는 나이)', true]]);
  assert.deepEqual(labels.fiveElements.missing, ['목']);
  const n = { luckFlow: [{ basis: 'traditional', references: ['neo-education.majorLuck'],
    content: '기미 대운(만 4~13세)은 지금입니다. 무오 대운(만 4~13세)에는 넓힙니다. 무오 대운(16~25세, 세는 나이)도 같습니다. 명궁 대한(만 4~13세)과 형제궁 대한(14-23세). 기미 대운은 2018~2027년입니다.' }],
  birthChartSummary: [{ basis: 'traditional', references: ['neo-education.pillars'],
    content: '안녕하세요, Code Destiny의 네오입니다. 일간 己토 곁에 다양한 오행의 에너지가 고루 어우러져 있습니다. 생활은 균형 있게 꾸립니다.' }] };
  const fixed = report.correctNeoEducationFacts(n, { context: golden });
  assert.deepEqual(fixed.kinds, ['luck-age-corrected', 'five-elements-corrected', 'brand-corrected']);
  assert.equal(fixed.narrative.luckFlow[0].content, '기미 대운(만 4~13세)은 지금입니다. 무오 대운(만 14~23세)에는 넓힙니다. 무오 대운(16~25세, 세는 나이)도 같습니다. 명궁 대한(4~13세)과 형제궁 대한(14-23세). 기미 대운은 2018~2027년입니다.');
  assert.equal(fixed.narrative.birthChartSummary[0].content, '안녕하세요, 꿀꿀 운세의 네오입니다. 겉에 드러난 글자의 오행을 세면 토 3·금 3·화 1·수 1이고 목은 0개라, 다섯 기운이 고르게 퍼진 구조라기보다 토·금 기운이 두드러진 구조입니다. 생활은 균형 있게 꾸립니다.');
  assert.deepEqual(report.correctNeoEducationFacts(fixed.narrative, { context: golden }).kinds, [], 'idempotent');
  const request = buildNeoEducationGenerationRequest({ snapshot, intake });
  assert.match(request.system, /^당신은 꿀꿀 운세의 네오입니다/);
  assert.match(request.system, /그림 한 장면으로 신비로운 분위기를 내고, 그 뜻은 바로 쉬운 말로/);
  assert.doesNotMatch(request.system, /Code Destiny의 네오/);
  assert.ok(JSON.parse(request.domainRules).factLabels.daewoon.length);
  // The pipeline applies the same correction on every attempt and records it.
  const goldenSnapshot = buildNeoEducationContext({ birthDate: '2013-08-21', birthTime: '15:20', calendarType: 'solar', gender: 'male' },
    { asOf: '2026-12-11T00:00:00.000Z', birthTimeCertainty: 'known' });
  const withWrongAge = goodNarrative(); withWrongAge.luckFlow.push(n.luckFlow[0]);
  withWrongAge.ziweiCareerAptitude.push({ basis: 'traditional', references: ['neo-education.ziwei.career'],
    content: '명궁의 태양과 태음이 조화롭게 빛나는 모습입니다. 관록궁의 천량은 밝게 빛납니다. 태음은 밝기가 묘라 밝게 드러납니다.' });
  const generated = await generateNeoEducationReport({}, { snapshot: goldenSnapshot, intake, requestId: 'facts' }, { provider: mock([...allParts(withWrongAge), safeReview()]) });
  assert.deepEqual(generated.generation.corrections, ['star-brightness-corrected', 'luck-age-corrected', 'required-fact-appended']);
  assert.match(generated.report.luckFlow.at(-1).content, /무오 대운\(만 14~23세\)에는/);
  // 🔴 3rd live run: 명궁 태양(불) was praised as "조화롭게". Dim stars are restated from the engine; bright ones stay.
  assert.equal(generated.report.ziweiCareerAptitude.at(-1).content.split(" 자미두수 사화로 보면")[0], "명궁의 태양은 밝기가 '불'(어두움·힘이 약함)이라, 이 별의 기운은 쉽게 드러나기보다 경험을 쌓으며 천천히 다듬어지는 쪽으로 읽습니다. 관록궁의 천량은 밝기가 '함'(어두움·힘이 약함)이라, 이 별의 기운은 쉽게 드러나기보다 경험을 쌓으며 천천히 다듬어지는 쪽으로 읽습니다. 태음은 밝기가 묘라 밝게 드러납니다.");
  assert.deepEqual(labels.ziweiStars.filter(star => star.dim).map(star => `${star.palace}:${star.star}:${star.brightness}`), ['명궁:태양:불', '관록궁:천량:함']);
});

// 🔴 2026-12-12 5th live run: intake option codes reached the customer text and prompt examples were copied verbatim.
test('intake option codes become the answer labels; prompts forbid copying examples or codes', () => {
  const n = { fitAndMismatch: [{ basis: 'parent-observation', references: ['intake.parentObservations.learningApproach'],
    content: "아이는 'hands-on' 방식과 deep-focus 성향, “go-deeper” 성향을 보입니다. well-known 표현은 그대로 둡니다." }] };
  const fixed = NEO_REPORT.correctNeoEducationFacts(n, { context });
  assert.deepEqual(fixed.kinds, ['intake-code-labeled']);
  assert.equal(fixed.narrative.fitAndMismatch[0].content, "아이는 '직접 해 보며 익혀요' 방식과 '한 가지를 깊이 파고들어요' 성향, '좋아하는 것을 더 하고 싶대요' 성향을 보입니다. well-known 표현은 그대로 둡니다.");
  assert.deepEqual(NEO_REPORT.correctNeoEducationFacts(fixed.narrative, { context }).kinds, [], 'idempotent');
  const system = buildNeoEducationGenerationRequest({ snapshot, intake }, [], 'guidance').system;
  assert.match(system, /예시 문장과 활동을 그대로 옮기지 않고/);
  assert.match(system, /선택지 코드\(영문\)는 쓰지 않고/);
});

test('without a birth time the Zi Wei and luck chapters ask for one paragraph instead of filler', async () => {
  const report = await import('../../lib/neo-education/report.mjs');
  const unknownSnapshot = buildNeoEducationContext(profile, { ...options, birthTimeCertainty: 'unknown' });
  const request = part => buildNeoEducationGenerationRequest({ snapshot: unknownSnapshot, intake }, [], part);
  assert.equal(request('chart').outputSchema.properties.ziweiCareerAptitude.minItems, 1);
  assert.equal(request('guidance').outputSchema.properties.luckFlow.minItems, 1);
  assert.equal(request('chart').outputSchema.properties.birthChartSummary.minItems, report.NEO_EDUCATION_LENGTH_TARGETS.birthChartSummary.paragraphs[0]);
  assert.equal(report.neoEducationProviderPartSchema('guidance', context).properties.luckFlow.minItems, report.NEO_EDUCATION_LENGTH_TARGETS.luckFlow.paragraphs[0],
    'timed chart keeps its minimum');
  const plan = ['chart', 'guidance'].flatMap(part => JSON.parse(request(part).domainRules).fieldPlan);
  assert.ok(plan.every(item => !item.mustMention), 'no required mentions without the facts');
  assert.equal(plan.find(item => item.field === 'luckFlow').paragraphs, '1문단(자료 없음)');
  assert.deepEqual(plan.find(item => item.field === 'luckFlow').cite, ['editorial-guidance']);
});

// 🔴 2026-12-12 5th live run follow-ups (three-part split, brightness pairs, required mentions, typo, basis labels).
const goldenContext = () => neoEducationPromptContext(buildNeoEducationContext({ birthDate: '2013-08-21', birthTime: '15:20', calendarType: 'solar', gender: 'male' },
  { asOf: '2026-12-11T00:00:00.000Z', birthTimeCertainty: 'known' }));
test('three parts keep each provider schema ≤ 31 minItems and the worst sequential path inside the lease', () => {
  const G = loadTsModule('worker/neo-education/generation.ts');
  assert.deepEqual(NEO_REPORT.NEO_EDUCATION_GENERATION_PARTS.map(part => part.id), ['chart', 'aptitude', 'guidance']);
  assert.equal(G.NEO_EDUCATION_MAX_PROVIDER_CALLS, 11);
  assert.ok(G.NEO_EDUCATION_PROVIDER_TIMEOUT_MS * G.NEO_EDUCATION_CRITICAL_PATH_CALLS <= 540000, 'at least 60s of the 600s lease left to persist');
  const lower = Object.values(NEO_REPORT.NEO_EDUCATION_LENGTH_TARGETS).reduce((sum, t) => sum + t.chars[0], 0);
  assert.ok(lower >= 11000, `field targets ${lower} aim well above 9,000 chars`);
  assert.ok(NEO_REPORT.NEO_EDUCATION_ACCEPT_FLOOR_CHARS <= lower * 0.8);
});

test('star–brightness pairs are checked against the engine; swapped grades are fixed with their particles', () => {
  const stars = NEO_REPORT.neoEducationFactLabels(goldenContext()).ziweiStars;
  const live = '관록궁에는 천량이 함의 밝기로 어둡고 영성이 득의 밝기로 보통 이상이며, 복덕궁에는 천기와 거문이 묘와 왕의 밝기로 밝게 빛나며 문창이 함께 자리합니다.';
  assert.equal(NEO_REPORT.correctStarBrightnessPairs(live, stars), live.replace('묘와 왕의', '왕과 묘의'));
  assert.equal(NEO_REPORT.correctStarBrightnessPairs("천기('묘')는 빛나고, 천량의 밝기는 묘입니다.", stars), "천기('왕')는 빛나고, 천량의 밝기는 함입니다.");
  const ordinary = '태양은 불의 밝기로 어둡고, 태음과 경양은 묘의 밝기입니다. 거문을 묘사하며 평소 함께 불안 없이 왕성하게 지냅니다.';
  assert.equal(NEO_REPORT.correctStarBrightnessPairs(ordinary, stars), ordinary, 'correct pairs and ordinary words stay');
  const fixed = NEO_REPORT.correctNeoEducationFacts({ ziweiCareerAptitude: [{ basis: 'traditional', references: ['neo-education.ziwei.career'], content: live }] }, { context: goldenContext() });
  assert.deepEqual(fixed.kinds, ['star-brightness-corrected']);
});

test('next 대한 and natal 사화 are required mentions: listed in the prompt, appended from engine facts when missing', () => {
  const golden = goldenContext();
  const required = NEO_REPORT.neoEducationRequiredFacts(golden);
  assert.deepEqual(required.luckFlow.map(fact => fact.mention), ['기미 대운(만 4~13세) — 지금', '무오 대운(만 14~23세) — 다음',
    '형제궁 대한(14~23세, 세는 나이) — 지금', '부부궁 대한(24~33세, 세는 나이) — 다음']);
  assert.deepEqual(required.ziweiCareerAptitude.map(fact => fact.mention), ['명궁 태음의 화과(사화)', '복덕궁 거문의 화권(사화)']);
  const goldenSnapshot = buildNeoEducationContext({ birthDate: '2013-08-21', birthTime: '15:20', calendarType: 'solar', gender: 'male' },
    { asOf: '2026-12-11T00:00:00.000Z', birthTimeCertainty: 'known' });
  const plan = JSON.parse(buildNeoEducationGenerationRequest({ snapshot: goldenSnapshot, intake }, [], 'guidance').domainRules).fieldPlan;
  assert.deepEqual(plan.find(item => item.field === 'luckFlow').mustMention, required.luckFlow.map(fact => fact.mention));
  const n = { luckFlow: [{ basis: 'traditional', references: ['neo-education.majorLuck', 'neo-education.ziwei.decades'],
    content: '지금은 기미 대운(만 4~13세)이고 다음은 무오 대운(만 14~23세)입니다. 자미두수로는 형제궁 대한(14~23세, 세는 나이)입니다.' }],
  ziweiCareerAptitude: [{ basis: 'traditional', references: ['neo-education.ziwei.career'], content: '명궁의 태음에는 화과가 붙어 있습니다.' }] };
  const fixed = NEO_REPORT.ensureNeoEducationRequiredFacts(n, { context: golden });
  assert.equal(fixed.changed, true);
  assert.match(fixed.narrative.luckFlow[0].content, /다음 대한은 부부궁 대한\(24~33세, 세는 나이\)/);
  assert.equal(fixed.narrative.ziweiCareerAptitude[0].content, '명궁의 태음에는 화과가 붙어 있습니다. 자미두수 사화로 보면 복덕궁의 거문에 화권이 붙어 있어, 화권은 스스로 맡아 이끌고 다루는 힘이 붙는 쪽으로 읽습니다.');
  assert.equal(NEO_REPORT.ensureNeoEducationRequiredFacts(fixed.narrative, { context: golden }).changed, false, 'idempotent');
  assert.deepEqual(NEO_REPORT.correctNeoEducationFacts(fixed.narrative, { context: golden }).kinds, [], 'appended ages pass the age check');
});

test('typo dictionary fixes 나아와; traditional labels stay only on paragraphs that read a cited fact', () => {
  const typo = NEO_REPORT.correctNeoEducationFacts({ growthRoadmap: [{ basis: 'general-guidance', references: ['editorial-guidance'],
    content: '익숙한 주제에서 한 걸음 더 나아와 질문을 넓힙니다.' }] }, { context });
  assert.deepEqual(typo.kinds, ['typo-corrected']);
  assert.equal(typo.narrative.growthRoadmap[0].content, '익숙한 주제에서 한 걸음 더 나아가 질문을 넓힙니다.');
  // 🔴 6th live run: nested age label copied from the prompt and a dropped syllable.
  const live6 = NEO_REPORT.correctNeoEducationFacts({ growthRoadmap: [{ basis: 'general-guidance', references: ['editorial-guidance'],
    content: '이 대한(14~23세(세는 나이))입니다. 집 주변 공이나 산책로를 걷습니다. 공을 차고 공원에 갑니다.' }] }, { context });
  assert.equal(live6.narrative.growthRoadmap[0].content, '이 대한(14~23세, 세는 나이)입니다. 집 주변 공원이나 산책로를 걷습니다. 공을 차고 공원에 갑니다.');
  const n = goodNarrative();
  n.masterIntroduction.unshift({ basis: 'traditional', references: ['neo-education.pillars'], content: '이번 리포트는 아이의 성장을 부모님과 함께 고민하기 위해 마련되었습니다.' });
  n.traditionalInterpretations.push({ basis: 'traditional', references: ['neo-education.tenGods'], content: '일상에서 아이는 규칙의 이유를 스스로 납득하려 애씁니다.' });
  const kept = { basis: 'traditional', references: ['neo-education.tenGods'], content: '상관의 기운은 호기심으로 새로운 것을 탐구하는 힘으로 풀이합니다.' };
  n.traditionalInterpretations.push(kept);
  const fixed = NEO_REPORT.correctNeoEducationBasisLabels(n, { context, learning });
  assert.equal(fixed.changed, true);
  assert.deepEqual([fixed.narrative.masterIntroduction[0].basis, fixed.narrative.masterIntroduction[0].references], ['general-guidance', ['editorial-guidance']]);
  assert.equal(fixed.narrative.traditionalInterpretations.at(-2).basis, 'general-guidance');
  assert.deepEqual(fixed.narrative.traditionalInterpretations.at(-1), kept);
  assert.equal(fixed.narrative.masterIntroduction[0].content, n.masterIntroduction[0].content, 'wording never changes');
  // A paragraph a required-evidence check depends on keeps its label even without chart terms.
  const only = goodNarrative(); only.birthChartSummary = [{ basis: 'traditional', references: ['neo-education.pillars'], content: '아이를 천천히 지켜봅니다.' }];
  assert.equal(NEO_REPORT.correctNeoEducationBasisLabels(only, { context, learning }).narrative.birthChartSummary[0].basis, 'traditional');
  assert.equal(validateNeoEducationNarrative(fixed.narrative, { context, learning }).ok, true);
});

// 🔴 2026-12-13 6th live run follow-ups: copied text, repetition, zero-count contradiction, child vs parent, labels.
const caution = '두 기운이 함께 있다는 데까지가 근거입니다. 구조가 성립했다고 쓰지 말고, 함께 있을 때 아이에게 보이는 모습과 도움이 되는 연습으로 풀어 주세요.';
const general = content => ({ basis: 'general-guidance', references: ['editorial-guidance'], content });
test('copied curation sentences and sentences repeating an earlier chapter are dropped when the paragraph still stands', () => {
  const prepared = { context, learning };
  const kept = '배운 내용을 자기 언어로 정리하는 연습이 지식을 온전히 내 것으로 만드는 과정이 됩니다. 이번 주에는 가장 흥미로웠던 부분을 짧은 글이나 그림으로 정리해 보세요.';
  const luck = '지금은 기미 대운(만 4~13세) 시기이며, 자미두수로는 형제궁 대한(14~23세, 세는 나이)의 기운이 맞물리는 구간입니다.';
  const n = { luckFlow: [general(`${luck} 이 시기는 기초 체력을 다지는 때입니다.`)],
    learningApproaches: [general(`${caution} ${kept}`)],
    growthRoadmap: [general(`지금은 기미 대운(만 4~13세) 시기이고, 자미두수로는 형제궁 대한(14~23세, 세는 나이)입니다. 두 흐름은 따로 읽습니다. 올해는 그동안 해 온 탐구를 되짚으며 의미를 다지는 시기로 삼습니다. 다음 달에는 한 가지 주제를 골라 실험 기록을 이어 갑니다.`)] };
  const fixed = NEO_REPORT.correctNeoEducationCopies(n, prepared);
  assert.deepEqual(fixed.kinds.sort(), ['copy-removed', 'repetition-removed']);
  assert.equal(fixed.narrative.learningApproaches[0].content, kept);
  assert.doesNotMatch(fixed.narrative.growthRoadmap[0].content, /형제궁|두 흐름은/, 'the repeated sentence and its short follow-up go');
  assert.equal(fixed.narrative.luckFlow[0].content, n.luckFlow[0].content, 'the earlier chapter keeps it');
  assert.deepEqual(fixed.unresolved, []);
  assert.deepEqual(NEO_REPORT.correctNeoEducationCopies(fixed.narrative, prepared).kinds, [], 'idempotent');
  // A copy that would leave no paragraph is unresolved; the final attempt removes that paragraph when the field keeps another.
  const lone = { learningApproaches: [general(caution), general(kept)] };
  assert.deepEqual(NEO_REPORT.correctNeoEducationCopies(lone, prepared).unresolved, [{ field: 'learningApproaches', index: 0 }]);
  const removed = NEO_REPORT.correctNeoEducationCopies(lone, prepared, { removeUnresolved: true });
  assert.deepEqual([removed.kinds, removed.unresolved, removed.narrative.learningApproaches.map(b => b.content)], [['copy-removed'], [], [kept]]);
  // Prompt examples are format patterns now, not sentences to copy.
  assert.ok(NEO_REPORT.NEO_EDUCATION_PROMPT_EXAMPLES.every(example => example.good.startsWith('[형식]')));
});

test('an unresolved copy makes an earlier attempt rewrite only that part', async () => {
  const copied = goodNarrative();
  copied.learningApproaches = [general(caution), ...copied.learningApproaches];
  const provider = mock([goodNarrative(), copied, goodNarrative(), goodNarrative(), safeReview()]);
  const generated = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'copied-part' }, { provider });
  assert.equal(generated.generation.attempts, 2);
  assert.equal(JSON.parse(provider.requests[3].domainRules).part.id, 'aptitude');
  assert.deepEqual(JSON.parse(provider.requests[3].domainRules).repair.issues, ['copied-text']);
  assert.ok(!JSON.stringify(generated.report).includes('구조의 성립은 다릅니다'));
});

test('a sentence denying a zero element count is replaced; "absence is not a flaw" stays', () => {
  const golden = goldenContext();
  const n = { birthChartSummary: [{ basis: 'traditional', references: ['neo-education.fiveElements'],
    content: '오행은 토 3개, 금 3개, 화 1개, 수 1개이고 목은 0개입니다. 이처럼 목 기운이 0개라는 것은 특정 오행의 부재나 부족함을 뜻하는 것이 아니라, 토와 금의 기운이 두드러진 구조임을 의미합니다.' }],
  fitAndMismatch: [general('특정 오행이 없다는 것은 부족함이나 한계가 아니라 채우고 다듬어갈 수 있는 조건입니다.')] };
  const fixed = NEO_REPORT.correctNeoEducationFacts(n, { context: golden });
  assert.deepEqual(fixed.kinds, ['five-elements-corrected']);
  assert.equal(fixed.narrative.birthChartSummary[0].content, '오행은 토 3개, 금 3개, 화 1개, 수 1개이고 목은 0개입니다. 목 기운이 0개라는 것은 겉에 드러난 글자에 목이 없다는 뜻이고, 그만큼 토·금 기운이 상대적으로 두드러진 구조로 읽습니다.');
  assert.equal(fixed.narrative.fitAndMismatch[0].content, n.fitAndMismatch[0].content);
  assert.deepEqual(NEO_REPORT.correctNeoEducationFacts(fixed.narrative, { context: golden }).kinds, [], 'idempotent');
  const system = buildNeoEducationGenerationRequest({ snapshot, intake }, [], 'chart').system;
  assert.match(system, /0개를 '부재·부족이 아니다'라고 부정하지 않/);
});

test('a parent-observed answer is dropped from a child-stated paragraph; prompts group answers by source', () => {
  const child = { basis: 'child-observation', references: ['intake.childExpressions.interest'],
    content: '아이가 표현한 그림에 대한 관심은 색과 모양을 오래 바라보는 데서 출발합니다. 설명을 듣기보다는 손으로 만지고 눈으로 확인하며 배우는 방식을 선호합니다. 이번 주에는 좋아하는 색 세 가지를 골라 작은 그림을 그려 보세요.' };
  const fixed = NEO_REPORT.separateNeoEducationObservations({ ziweiCareerAptitude: [child], letterFromNeo: [{ ...child }] }, { learning });
  assert.equal(fixed.changed, true);
  assert.doesNotMatch(fixed.narrative.ziweiCareerAptitude[0].content, /손으로/);
  assert.equal(fixed.narrative.letterFromNeo[0].content, child.content, 'the letter keeps its wording');
  const rules = JSON.parse(buildNeoEducationGenerationRequest({ snapshot, intake }, [], 'aptitude').domainRules);
  assert.deepEqual(rules.answers.parentObserved, [{ id: 'intake.parentObservations.learningApproach', answer: '직접 해 보며 익혀요' }]);
  assert.deepEqual(rules.answers.childStated, [{ id: 'intake.childExpressions.interest', answer: '그림·음악·창작' }]);
  assert.ok(rules.fieldPlan.every(plan => plan.notHere), 'each field names what other chapters own');
  assert.ok(!rules.fieldPlan.find(plan => plan.field === 'learningApproaches').cite.includes('intake.childExpressions.explorationPreference'));
});

test('general paragraphs naming concrete engine values are promoted; category words alone are not; awkward phrase fixed', () => {
  const golden = goldenContext();
  const goldenLearning = toNeoEducationLearningContext({ ...intake, childExpressions: { interest: 'science', explorationPreference: 'go-deeper' } });
  const n = goodNarrative();
  n.ziweiCareerAptitude.push(general('복덕궁에는 천기와 거문 별이 자리하며 밝기가 각각 왕과 묘로 깊은 사고를 돕습니다. 충분한 사색의 시간을 주세요.'));
  n.fitAndMismatch.push(general('오행 분포는 토 3개, 금 3개, 화 1개, 수 1개이며 목은 0개입니다. 환경을 조율해 봅니다.'));
  n.luckFlow.push(general('사주 대운의 흐름과 자미두수 대한의 주기는 서로 다른 체계라 따로 읽습니다.'));
  const fixed = NEO_REPORT.correctNeoEducationBasisLabels(n, { context: golden, learning: goldenLearning });
  assert.deepEqual([fixed.narrative.ziweiCareerAptitude.at(-1).basis, fixed.narrative.ziweiCareerAptitude.at(-1).references], ['traditional', ['neo-education.ziwei.career']]);
  assert.deepEqual(fixed.narrative.fitAndMismatch.at(-1).references, ['neo-education.fiveElements']);
  assert.equal(fixed.narrative.luckFlow.at(-1).basis, 'general-guidance');
  assert.equal(validateNeoEducationNarrative(fixed.narrative, { context: golden, learning: goldenLearning }).ok, true);
  // 🔴 7th live run: structural candidates (관인상생·상관패인) read the cited natal interactions, so the label stays.
  const structure = goodNarrative();
  structure.traditionalInterpretations.push({ basis: 'traditional', references: ['neo-education.natalInteractions'], content: '관인상생이나 상관패인 같은 구조는 후보 또는 보류 상태라 성립으로 단정하지 않습니다.' });
  assert.equal(NEO_REPORT.correctNeoEducationBasisLabels(structure, { context, learning }).narrative.traditionalInterpretations.at(-1).basis, 'traditional');
  const phrase = NEO_REPORT.correctNeoEducationFacts({ fitAndMismatch: [general('주입받는 환경보다 큰 에너지를 아껴줍니다.')] }, { context });
  assert.equal(phrase.narrative.fitAndMismatch[0].content, '주입받는 환경보다 에너지를 훨씬 덜 쓰게 합니다.');
});

// 🔴 2026-12-15 v4 counsellor voice (docs/context/consultation-voice.md): disclaimers leave the result, the practice
// table comes from the guidance part, and saved v2·v3 reports keep their own chapters, wording and limitations.
test('v4 drops disclaimer sentences and builds the practice table from the guidance part without rejecting', async () => {
  const hedge = '물론 사주는 하나의 해석일 뿐이니 참고로만 봐 주세요.';
  const n = goodNarrative();
  const original = n.birthChartSummary.at(-2).content;
  n.birthChartSummary.at(-2).content = `${original} ${hedge}`;
  const practice = { improvements: [
    { label: '느린 시작', help: '처음 5분은 부모님이 옆에서 함께 시작해 주세요. 물론 사주는 참고일 뿐입니다.', why: '일간 무토는 시작이 느린 대신 한번 움직이면 오래 갑니다.' },
    { label: '', help: '이름이 빈 행은 표에 넣지 않습니다.' },
    { label: '바뀐 계획 앞의 당황', help: '바뀔 수 있는 일정은 전날 미리 알려 주세요.' }],
  actionPlan: Array.from({ length: 8 }, (_, i) => ({ period: `${i + 1}주차`, action: `작은 작품 하나를 끝까지 완성하기 ${i + 1}`, why: '끝까지 해낸 경험이 다음 시작을 빠르게 합니다.' })) };
  // The same mock answer goes to every part; only the guidance part's practice is used.
  const provider = mock([...allParts({ ...n, practice }), safeReview()]);
  const generated = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'v4-voice' }, { provider });
  assert.equal(generated.report.schemaVersion, 4);
  assert.equal(generated.generation.attempts, 1, 'a disclaimer is corrected, never a reason to write again');
  assert.ok(generated.generation.corrections.includes('hedge-removed'));
  assert.equal(generated.report.birthChartSummary.at(-2).content, original);
  assert.ok(!JSON.stringify(generated.report).includes('참고'), 'no disclaimer in paragraphs or table cells');
  assert.equal(generated.report.limitations, undefined, 'the guidance before purchase replaces the limitations block');
  assert.deepEqual(generated.report.practice.improvements.map(row => [row.label, row.help]),
    [['느린 시작', '처음 5분은 부모님이 옆에서 함께 시작해 주세요.'], ['바뀐 계획 앞의 당황', '바뀔 수 있는 일정은 전날 미리 알려 주세요.']]);
  assert.equal(generated.report.practice.actionPlan.length, NEO_REPORT.NEO_EDUCATION_PRACTICE_LIMITS.actionPlan);
  assert.ok(['practice-hedge-removed', 'practice-row-dropped'].every(kind => generated.generation.corrections.includes(kind)));
  assert.equal(provider.requests[3].promptVersion, NEO_REPORT.NEO_EDUCATION_SEMANTIC_REVIEW_VERSION);
  assert.equal(isSavedNeoEducationReport(generated.report, { snapshot, intake }), true);
  const tampered = structuredClone(generated.report); tampered.practice.actionPlan[0].action = '이 아이는 반드시 의사가 됩니다.';
  assert.equal(validateNeoEducationReport(tampered, { context, learning }).ok, false);
  // A missing table never fails the report: the chapters still arrive and the screen draws no table.
  const bare = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'v4-bare' }, { provider: mock([...allParts(goodNarrative()), safeReview()]) });
  assert.deepEqual(bare.report.practice, { improvements: [], actionPlan: [] });
});

test('version pin: saved v3 reports rebuild with their eleven chapters, original wording and limitations', () => {
  const good = goodNarrative();
  const v3 = assembleNeoEducationReport(good, { context, learning }, 3);
  assert.equal(v3.schemaVersion, 3);
  assert.equal(v3.semanticReview.version, 'neo-education-semantic-v1');
  assert.ok(!('practice' in v3) && v3.limitations.length >= 3);
  assert.equal(v3.careerCandidates[0].reason, '아이가 표현한 관심과 연결해 먼저 체험해 볼 수 있는 분야입니다. 실제 활동의 반응으로 다시 살펴보세요.');
  assert.ok(v3.annualFortuneThemes.every(row => !('label' in row)));
  assert.equal(validateNeoEducationReport(v3, { context, learning }).ok, true);
  const v4 = assembleNeoEducationReport(good, { context, learning });
  assert.equal(v4.schemaVersion, 4);
  assert.ok(!('limitations' in v4));
  assert.ok(v4.careerCandidates.every(card => !/근거가 부족|살펴보세요\.$/.test(card.reason)));
  assert.ok(v4.annualFortuneThemes.every(row => row.label && row.theme && row.action));
  assert.equal(validateNeoEducationReport(v4, { context, learning }).ok, true);
  // A v3 report re-labelled v4 (or the reverse) does not validate.
  assert.equal(validateNeoEducationReport({ ...v3, schemaVersion: 4 }, { context, learning }).ok, false);
  assert.equal(validateNeoEducationReport({ ...v4, schemaVersion: 3 }, { context, learning }).ok, false);
});

test('v4 view: the yearly flow and the practice plan are tables, the career tip and note print once, the PDF appendix links its sources', () => {
  const sections = neoEducationReportView(NEO_EDUCATION_SAMPLE_REPORT).flatMap(chapter => chapter.sections.map(section => ({ ...section, chapter: chapter.id })));
  const plans = sections.filter(section => section.kind === 'plan');
  assert.deepEqual(plans.map(section => [section.chapter, section.labels.title]),
    [['seasons', '세운 흐름표'], ['roadmap', '보완하면 좋은 점'], ['roadmap', '시기별 실천표']]);
  assert.ok(plans.every(section => section.data.actionPlan.length >= 2));
  const careers = sections.find(section => section.kind === 'careers');
  const { chapters, appendix } = neoEducationPdfInput(NEO_EDUCATION_SAMPLE_REPORT);
  const body = chapters.map(chapter => chapter.body).join('\n');
  for (const line of [careers.tip, careers.note]) assert.equal(body.split(line).length - 1, 1, line);
  assert.deepEqual(appendix.figures.map(figure => figure.kind), ['grid', 'grid', 'grid', 'list']);
  const sources = appendix.figures.at(-1).items;
  assert.ok(sources.length > 0 && sources.every(item => item.includes('https://')), 'printed sources keep their links (saved v3 PDFs print them too)');
});
test('v4 keeps the summary opener once, in the first chapter, and drops the repeats that read as a template', async () => {
  const n = goodNarrative();
  assert.match(n.masterIntroduction[0].content, /^한마디로 이 아이는/);
  const guide = n.parentingGuide[0].content;
  n.parentingGuide[0].content = `한마디로 말하면, ${guide}`;
  n.letterFromNeo[0].content = `${n.letterFromNeo[0].content} 한마디로 이 아이는 끝까지 해내는 아이입니다.`;
  n.growthRoadmap[0].content = `${n.growthRoadmap[0].content} 이 시기를 한마디로 정리하면 다지는 때입니다.`;
  const generated = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'v4-opener' }, { provider: mock([...allParts(n), safeReview()]) });
  assert.ok(generated.generation.corrections.includes('opener-deduplicated'));
  assert.equal(generated.report.masterIntroduction[0].content, n.masterIntroduction[0].content, 'the first use stays');
  assert.equal(generated.report.parentingGuide[0].content, guide);
  assert.ok(generated.report.letterFromNeo[0].content.includes(' 이 아이는 끝까지 해내는 아이입니다.'));
  assert.ok(!generated.report.letterFromNeo[0].content.includes('한마디로'));
  assert.ok(generated.report.growthRoadmap[0].content.includes('이 시기를 한마디로 정리하면'), 'a mid-sentence use is not an opener');
});
// 2026-12-16 consultation-voice 2.4-0: sentences of the 8th live run (report-full.md), corrected without another model call.
test('a denied zero count, an unreported scene, a nickname and an unanswered weakness are corrected, never rejected', async () => {
  const eighth = toNeoEducationLearningContext({ ...intake, parentObservations: { learningApproach: 'hands-on', engagement: 'skip' } });
  const prepared = { context, learning: eighth };
  const labels = NEO_REPORT.neoEducationFactLabels(context);
  assert.ok(labels.fiveElements.missing.length, 'the fixture chart has a zero count');
  const none = labels.fiveElements.missing.join('·');
  const zero = goodNarrative();
  const block = content => ({ basis: 'traditional', references: ['neo-education.fiveElements'], content });
  zero.birthChartSummary.push(block(`${none} 기운이 0개라는 것은 겉으로 드러난 글자가 없다는 뜻일 뿐 아이의 성장에 부족함이나 한계를 의미하지는 않습니다. 천천히 다지는 힘이 좋습니다.`),
    block(`이 아이는 ${none} 기운이 0개로 부재하지만, 이는 부족함이 아니라 중심을 잡아주는 고유한 구조입니다.`));
  zero.letterFromNeo[0].content = '우리 꿀꿀이 친구는 자기 호흡으로 나아가는 아이란다. 꿀꿀 운세의 네오가 응원합니다.';
  const facts = NEO_REPORT.correctNeoEducationFacts(zero, prepared);
  const [first, only] = facts.narrative.birthChartSummary.slice(-2).map(item => item.content);
  assert.equal(first, `${NEO_REPORT.neoEducationZeroElementSentence(labels.fiveElements)} 천천히 다지는 힘이 좋습니다.`);
  assert.equal(only, NEO_REPORT.neoEducationZeroElementSentence(labels.fiveElements), 'a paragraph is never left empty');
  assert.equal(facts.narrative.letterFromNeo[0].content, '우리 아이는 자기 호흡으로 나아가는 아이란다. 꿀꿀 운세의 네오가 응원합니다.');

  const scenes = goodNarrative();
  const write = (basis, references, content) => { scenes.interestExploration.push({ basis, references, content }); };
  write('child-observation', ['intake.childExpressions.interest'], '주말에 식물을 관찰하고 매일 변화를 일지에 기록하는 활동을 스스로 해내곤 합니다.');
  write('parent-observation', ['intake.parentObservations.learningApproach'], '부모님이 관찰하신 대로 손으로 만지며 익히는 모습을 자주 보입니다.');
  write('parent-observation', ['intake.parentObservations.learningApproach'], '부모님께서 관찰해 주신 것처럼 친구들 앞에서 먼저 발표하는 모습을 자주 보이곤 합니다.');
  write('general-guidance', ['editorial-guidance'], '새 과제 앞에서 조급해지기 쉽습니다. 첫 단계를 5분짜리로 쪼개 주세요.');
  const voiced = correctNeoEducationCounselVoice(scenes, prepared);
  assert.deepEqual(voiced.kinds, ['scene-as-tendency', 'help-joined']);
  assert.deepEqual(voiced.narrative.interestExploration.slice(-4).map(item => item.content), [
    '주말에 식물을 관찰하고 매일 변화를 일지에 기록하는 활동을 스스로 해내는 편입니다.',
    '부모님이 관찰하신 대로 손으로 만지며 익히는 모습을 자주 보입니다.',
    '친구들 앞에서 먼저 발표하는 편입니다.',
    '새 과제 앞에서 조급해지기 쉽습니다. 이렇게 하면 도움이 됩니다. 첫 단계를 5분짜리로 쪼개 주세요.']);
  assert.equal(validateNeoEducationNarrative(voiced.narrative, prepared).ok, true);
  assert.deepEqual(correctNeoEducationCounselVoice(voiced.narrative, prepared).kinds, [], 'a corrected report is left alone');
});
test('generation records the voice corrections and seals the corrected sentences', async () => {
  const raw = goodNarrative();
  raw.growthRoadmap.push({ basis: 'general-guidance', references: ['editorial-guidance'], content: '새 과제 앞에서 조급해지기 쉽습니다. 첫 단계를 5분짜리로 쪼개 주세요.' },
    { basis: 'general-guidance', references: ['editorial-guidance'], content: '주말에는 매일의 변화를 일지에 적는 일을 스스로 해내곤 합니다.' });
  const generated = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'voice-test' }, { provider: mock([...allParts(raw), safeReview()]) });
  assert.deepEqual(generated.generation.corrections, ['scene-as-tendency', 'help-joined']);
  const text = generated.report.growthRoadmap.map(block => block.content).join(' ');
  assert.ok(text.includes('조급해지기 쉽습니다. 이렇게 하면 도움이 됩니다. 첫 단계를'), text);
  assert.ok(text.includes('스스로 해내는 편입니다'), text);
  assert.equal(isSavedNeoEducationReport(generated.report, { snapshot, intake }), true);
});
test('every yearly row that names a difficulty is followed by what helps', () => {
  for (const c of [context, neoEducationPromptContext(buildNeoEducationContext(profile, { ...options, birthTimeCertainty: 'unknown' }))])
    assert.equal(weaknessFollowUp(buildNeoEducationGrowthThemes(c).flatMap(row => [row.action, row.caution])).followed, true);
});
