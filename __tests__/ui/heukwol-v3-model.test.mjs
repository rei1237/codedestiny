import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHeukwolMockV3Report, buildHeukwolMockV4Report } from '../../scripts/fixtures/mock-heukwol-v3.mjs';
import { HEUKWOL_MOCK_PROFILE } from '../../scripts/fixtures/mock-heukwol.mjs';
import {
  cleanTerms, isHeukwolV3Report, isHeukwolV4Report, PRACTICE_LABELS, verdictModel, heatmapRows, monthHeader, decadeTimeline, monthEvidenceCards, relationLabels,
} from '../../app/heukwol/v3/model.ts';

const report = buildHeukwolMockV3Report({ id: 'model-test', profile: HEUKWOL_MOCK_PROFILE, year: 2027, question: '검증용 질문' });
const INTERNAL = /시빌라|annual-v1|점검 우선순위|(?<!·)자미해/u;

test('흑월 3판 표시 모델은 내부 용어를 지우고 지지 관계를 자·미 해(子未害) 형식으로 쓴다', () => {
  assert.equal(cleanTerms('원국의 자미해가 시빌라 annual-v1 점검 우선순위로 보여요'), '원국의 자·미 해(子未害)가 살펴볼 순서로 보여요');
  const shown = JSON.stringify([verdictModel(report), monthEvidenceCards(report.analysis), relationLabels(report.analysis)]);
  assert.doesNotMatch(shown, INTERNAL);
});

test('(h) 먼저 대비할 영역은 연간 등급과 가장 높은 달 등급을 나눠 보여 준다(표지 "위험(6월)" ↔ 26장 "경계" 어긋남)', () => {
  const live = structuredClone(report);
  const year = live.analysis.riskScan10.years.find(y => y.year === 2027);
  for (const d of year.domains) { d.saju.level = 2; d.saju.grade = '경계'; d.ziwei.level = 0; d.ziwei.grade = '평이'; }
  for (const m of live.analysis.monthsV3) for (const d of m.domains) { d.saju.level = m.month === 6 ? 3 : 1; d.ziwei.level = 0; d.crossAlert = false; }
  const [first] = verdictModel(live).areas;
  assert.equal(first.yearGrade, '경계');
  assert.equal(first.peakGrade, '위험');
  assert.equal(first.peakMonth, 6);
  assert.equal(first.grade, '경계');
  assert.equal(first.note, '연간 경계 · 가장 높은 달 위험(6월)');
  assert.equal(cleanTerms('이달의 주경보와 12월 절입 구간'), '이달의 핵심 경보와 12월 절기 구간');
});

test('3판 판정은 저장본 판 번호로만 하고 2판·1판은 이전 화면으로 남긴다', () => {
  assert.equal(isHeukwolV3Report(report), true);
  assert.equal(isHeukwolV3Report({ deliveryPlanVersion: 2, analysis: { version: 'heukwol-monthly-v2' }, chapters: [] }), false);
  assert.equal(isHeukwolV3Report({ analysis: {}, chapters: [] }), false);
  assert.equal(isHeukwolV3Report(null), false);
  // 4판(2026-12-15)은 같은 화면을 쓰고, 'AI 생성' 한 줄·실천표 여부만 판 번호로 가른다. 3판 저장본은 4판으로 보지 않는다.
  const v4 = buildHeukwolMockV4Report({ id: 'model-test-v4', profile: HEUKWOL_MOCK_PROFILE, year: 2027, question: '검증용 질문' });
  assert.equal(isHeukwolV3Report(v4), true);
  assert.equal(isHeukwolV3Report({ deliveryPlanVersion: 4, analysis: {}, chapters: [] }), true);
  assert.equal(isHeukwolV4Report(v4), true);
  assert.equal(isHeukwolV4Report(report), false);
  assert.equal(v4.chapters[1].part, 'temperament');
  assert.deepEqual(v4.chapters.filter(c => c.practice).map(c => [c.key, c.practice.actionPlan.length]), [['weakness', 3], ['action-plan', 12]]);
  assert.ok(PRACTICE_LABELS.weakness && PRACTICE_LABELS['action-plan']);
});

test('표지·경보표·달 머리말·10년 흐름이 저장된 분석에서 결정적으로 나온다', () => {
  const verdict = verdictModel(report);
  assert.ok(verdict.areas.length > 0 && verdict.areas.length <= 3);
  assert.ok(verdict.months.length > 0 && verdict.months.length <= 3);
  assert.match(verdict.conclusion, /^2027년/);
  assert.deepEqual(verdictModel(report), verdict);

  const rows = heatmapRows(report.analysis);
  assert.equal(rows.length, 12);
  for (const row of rows) {
    assert.equal(row.cells.length, 5);
    for (const cell of row.cells) assert.ok(['평이', '주의', '경계', '위험'].includes(cell.grade));
  }

  const header = monthHeader(report.analysis.monthsV3[0]);
  assert.equal(header.month, report.analysis.monthsV3[0].month);
  assert.ok(header.period.length > 0);
  for (const alert of header.alerts) if (alert.span) assert.ok(alert.span.left >= 0 && alert.span.left + alert.span.width <= 100.001);
  assert.equal(monthHeader(undefined), null);

  const decade = decadeTimeline(report.analysis);
  assert.ok(decade.years.length >= 1 && decade.years.length <= 11);
  for (const band of decade.bands) assert.ok(band.from >= decade.from && band.to <= decade.to);
});
