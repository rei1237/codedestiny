import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHeukwolMockV3Report } from '../../scripts/fixtures/mock-heukwol-v3.mjs';
import { HEUKWOL_MOCK_PROFILE } from '../../scripts/fixtures/mock-heukwol.mjs';
import {
  cleanTerms, isHeukwolV3Report, verdictModel, heatmapRows, monthHeader, decadeTimeline, monthEvidenceCards, relationLabels,
} from '../../app/heukwol/v3/model.ts';

const report = buildHeukwolMockV3Report({ id: 'model-test', profile: HEUKWOL_MOCK_PROFILE, year: 2027, question: '검증용 질문' });
const INTERNAL = /시빌라|annual-v1|점검 우선순위|(?<!·)자미해/u;

test('흑월 3판 표시 모델은 내부 용어를 지우고 지지 관계를 자·미 해(子未害) 형식으로 쓴다', () => {
  assert.equal(cleanTerms('원국의 자미해가 시빌라 annual-v1 점검 우선순위로 보여요'), '원국의 자·미 해(子未害)가 살펴볼 순서로 보여요');
  const shown = JSON.stringify([verdictModel(report), monthEvidenceCards(report.analysis), relationLabels(report.analysis)]);
  assert.doesNotMatch(shown, INTERNAL);
});

test('3판 판정은 저장본 판 번호로만 하고 2판·1판은 이전 화면으로 남긴다', () => {
  assert.equal(isHeukwolV3Report(report), true);
  assert.equal(isHeukwolV3Report({ deliveryPlanVersion: 2, analysis: { version: 'heukwol-monthly-v2' }, chapters: [] }), false);
  assert.equal(isHeukwolV3Report({ analysis: {}, chapters: [] }), false);
  assert.equal(isHeukwolV3Report(null), false);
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
