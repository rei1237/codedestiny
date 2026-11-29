import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../../scripts/lib/load-ts-module.mjs';
import { NEO_EDUCATION_CAREER_CATALOG, NEO_EDUCATION_SOURCE_POLICY, NEO_EDUCATION_SOURCES } from '../../lib/neo-education/catalog.mjs';
import { analyzeNeoEducationInteractions, curateNeoEducationCareers, buildNeoEducationGrowthThemes } from '../../lib/neo-education/curation.mjs';
import { toNeoEducationLearningContext, NEO_EDUCATION_SCHOOL_STAGES } from '../../lib/neo-education/intake.mjs';
import { NEO_EDUCATION_REPORT_CHAPTERS, NEO_EDUCATION_REPORT_SCHEMA, matchesNeoEducationSchema,
  validateNeoEducationNarrative, validateNeoEducationReport, assembleNeoEducationReport, neoEducationContentIssues } from '../../lib/neo-education/report.mjs';
import { createNeoEducationSampleIntake, createNeoEducationSampleNarrative, NEO_EDUCATION_SAMPLE_REPORT } from '../../lib/neo-education/sample.mjs';
const { buildNeoEducationContext, neoEducationPromptContext } = loadTsModule('worker/neo-education/context.ts');
const { generateNeoEducationReport, isSavedNeoEducationReport, buildNeoEducationGenerationRequest } = loadTsModule('worker/neo-education/generation.ts');
const profile = { birthDate: '2012-05-17', birthTime: '10:30', calendarType: 'solar', gender: 'female' };
const options = { asOf: '2026-11-29T12:00:00Z', birthTimeCertainty: 'known' };
const snapshot = buildNeoEducationContext(profile, options), context = neoEducationPromptContext(snapshot);
const intake = createNeoEducationSampleIntake(), learning = toNeoEducationLearningContext(intake);
const goodNarrative = () => {
  const value = createNeoEducationSampleNarrative();
  value.birthChartSummary[0].content = '서버가 계산한 원국을 기준으로 읽습니다. 기둥의 배치 자체가 학업 능력을 뜻하지는 않습니다.';
  value.traditionalInterpretations[0].content = '강약과 용신 후보는 전체 구조 안에서 살펴보는 전통적 관점입니다. 단일 용신이나 희신 판정은 제공하지 않습니다.';
  return value;
};
const safeReview = () => ({ grounded: true, privacySafe: true, nonDeterministic: true, observationSourcesRespected: true,
  noDiagnosisOrRanking: true, ageAppropriate: true, instructionsRespected: true, issues: [] });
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

test('eight-chapter v2 validates references, PII, unsafe predictions and immutable curated data', () => {
  assert.equal(NEO_EDUCATION_REPORT_CHAPTERS.length, 8);
  const good = goodNarrative(); assert.equal(validateNeoEducationNarrative(good, { context, learning }).ok, true);
  const report = assembleNeoEducationReport(good, { context, learning });
  assert.equal(validateNeoEducationReport(report, { context, learning }).ok, true);
  for (const field of ['masterIntroduction', 'birthChartSummary', 'traditionalInterpretations', 'learningApproaches', 'interestExploration', 'parentingGuide', 'growthRoadmap', 'letterFromNeo']) {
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

test('provider prompt strips identity and retains candidate limits; safe generated result needs independent semantic review', async () => {
  const input = { snapshot, intake, requestId: 'test-request' };
  const prompt = JSON.stringify(buildNeoEducationGenerationRequest(input));
  for (const token of [intake.profileId, intake.consentReceiptId, profile.birthDate, 'ageKoreanStyle', 'majorLuckAgeRange']) assert.ok(!prompt.includes(token), token);
  assert.match(prompt, /bothExposedAndRooted/);
  const provider = mock([goodNarrative(), safeReview()]); const stages = [];
  const generated = await generateNeoEducationReport({}, input, { provider, onStage: stage => stages.push(stage) });
  assert.equal(generated.generation.providerCalls, 2);
  assert.deepEqual(stages, ['generating', 'validating', 'validating']);
  assert.equal(provider.requests[1].promptVersion, 'neo-education-semantic-v1');
  assert.equal(isSavedNeoEducationReport(generated.report, input), true);
  const changed = structuredClone(snapshot); changed.facts.facts[0].value.day = '甲子';
  assert.equal(isSavedNeoEducationReport(generated.report, { snapshot: changed, intake }), false);
});

test('semantic hallucination that passes lexical filter is rejected and repaired only once', async () => {
  const subtle = goodNarrative(); subtle.learningApproaches[0].content = '아이는 혼자 읽는 것을 좋아한다고 직접 표현했습니다.';
  assert.equal(validateNeoEducationNarrative(subtle, { context, learning }).ok, true);
  const rejected = { ...safeReview(), observationSourcesRespected: false, issues: ['observation-confusion'] };
  const provider = mock([subtle, rejected, goodNarrative(), safeReview()]);
  const result = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'repair-test' }, { provider });
  assert.equal(result.generation.attempts, 2); assert.equal(result.generation.providerCalls, 4);
  assert.ok(!provider.requests[2].domainRules.includes(subtle.learningApproaches[0].content));
  assert.match(provider.requests[2].domainRules, /semantic-review-rejected/);
  const failed = mock([subtle, rejected, subtle, rejected]);
  await assert.rejects(generateNeoEducationReport({}, { snapshot, intake, requestId: 'fail-test' }, { provider: failed }), /NEO_EDUCATION_REPORT_INVALID/);
  assert.equal(failed.requests.length, 4);
});

test('invalid structure never goes to reviewer; timeout and consent cancellation do not publish partial output', async () => {
  const invalid = mock([{ rawBirth: '2012-05-17' }, { arbitrary: true }]);
  await assert.rejects(generateNeoEducationReport({}, { snapshot, intake, requestId: 'invalid' }, { provider: invalid }), /NEO_EDUCATION_REPORT_INVALID/);
  assert.equal(invalid.requests.length, 2);
  const timeout = mock([Object.assign(new Error('secret provider detail'), { code: 'FORTUNE_PROVIDER_TIMEOUT' })]);
  await assert.rejects(generateNeoEducationReport({}, { snapshot, intake, requestId: 'timeout' }, { provider: timeout }), /NEO_EDUCATION_PROVIDER_TIMEOUT/);
  const cancelled = mock([goodNarrative(), safeReview()]); let calls = 0;
  await assert.rejects(generateNeoEducationReport({}, { snapshot, intake, requestId: 'cancelled' }, {
    provider: cancelled, onStage() { if (++calls === 3) throw new Error('CONSENT_WITHDRAWN'); },
  }), /CONSENT_WITHDRAWN/);
});
