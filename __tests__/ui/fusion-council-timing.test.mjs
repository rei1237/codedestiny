import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildVimshottariDasha } from '../../worker/lib/vedic-derived-calculations.js';
import { fusionEvidenceContext } from '../../lib/fusion-council/chart-facts.mjs';
import { normalizeCouncilOpinions } from '../../lib/fusion-council/opinion-schema.mjs';
import { NO_CALCULATION, buildConcordanceZones, buildTimingRows } from '../../lib/fusion-council/timing-concordance.mjs';

const sajuEvidence = {
  majorLuck: { cycles: [
    { index: 0, pillar: '', startYear: 1990, endYear: 1992 },
    { index: 1, pillar: '丁丑', startYear: 2023, endYear: 2032, stemTenGod: '정관', startDate: '2023-07-05', endDate: '2033-07-04', label: '정축 대운 · 2023년 7월 무렵부터 (만 33세, 대운수 3)' },
    { index: 2, pillar: '丙子', startYear: 2033, endYear: 2042, stemTenGod: '편관' },
  ] },
  yearlyLuck: [{ year: 2026, pillar: '丙午', stemTenGod: '편관' }, { year: 2026, pillar: '丙午' }, { year: 2027, pillar: '丁未' }],
  monthlyLuck: [
    { start: { year: 2026, month: 3, day: 5, hour: 11 }, pillar: '辛卯' },
    { start: { year: 2026, month: 4, day: 5, hour: 15 }, pillar: '壬辰' },
  ],
};
const ziweiFacts = [
  { id: 'ziwei.majorLuck', label: 'majorLuck', value: [{ palaceName: '명궁', startAge: 5, endAge: 14 }, { palaceName: '부부궁', startAge: 35, endAge: 44 }] },
  { id: 'ziwei.minorLuck', label: 'minorLuck', value: { baseYear: 1990, entries: [{ age: 37, year: 2026, palaceName: '재백궁' }] } },
  { id: 'ziwei.yearlyLuck', label: 'yearlyLuck', value: { year: 2026, palaceName: '관록궁' } },
  { id: 'ziwei.yearlyTimeline', label: 'yearlyTimeline', value: [{ year: 2026, palaceName: '관록궁' }, { year: 2027, palaceName: '전택궁' }] },
];
const dasha = buildVimshottariDasha(123.4, new Date('1990-05-15T05:30:00Z'), new Date('2026-06-15T00:00:00Z'));
const charts = {
  saju: { expertEvidence: sajuEvidence },
  ziwei: { domain: 'ziwei', facts: ziweiFacts },
  vedic: { dasha },
};

test('사주 행: 대운 무렵 표시·교운 전 생략·세운 중복 제거·월운 끝은 다음 시작', () => {
  const { rows } = buildTimingRows(charts);
  const saju = rows.filter((row) => row.system === 'saju');
  assert.deepEqual(saju.map((row) => row.id), ['saju:daeun:1', 'saju:daeun:2', 'saju:seun:2026', 'saju:seun:2027', 'saju:wolun:2026-03', 'saju:wolun:2026-04']);
  const [dated, yearOnly] = saju;
  assert.deepEqual([dated.start, dated.end, dated.precision, dated.approximation], ['2023-07-05', '2033-07-04', 'date', '무렵']);
  assert.deepEqual([yearOnly.start, yearOnly.end, yearOnly.precision, yearOnly.approximate], ['2033', '2042', 'year', true]);
  assert.equal(dated.evidenceId, 'saju.expertEvidence.majorLuck.cycles.1');
  const months = saju.filter((row) => row.kind === '월운');
  assert.equal(months[0].end, months[1].start);
  assert.equal(months[1].end, null);
});

test('자미 행: 대한 나이를 기준해로 연도로 바꾸고, 기준해가 없으면 나이로 남긴다', () => {
  const { rows } = buildTimingRows(charts);
  const daehan = rows.find((row) => row.id === 'ziwei:daehan:35');
  assert.deepEqual([daehan.start, daehan.end, daehan.precision], ['2024', '2033', 'year'], '1990 + 35 − 1 = 2024');
  assert.equal(daehan.evidenceId, 'ziwei.expertEvidence.majorLuck.1');
  assert.ok(rows.some((row) => row.id === 'ziwei:sohan:2026'));
  assert.deepEqual(rows.filter((row) => row.kind === '유년').map((row) => [row.id, row.evidenceId]),
    [['ziwei:yunyeon:2026', 'ziwei.expertEvidence.yearlyLuck'], ['ziwei:yunyeon:2027', 'ziwei.expertEvidence.yearlyTimeline.1']]);
  const fallback = buildTimingRows({ ziwei: { majorLuck: [{ startAge: 5, endAge: 14 }] } }, { ziweiBirthYear: 2000 }).rows[0];
  assert.deepEqual([fallback.start, fallback.end], ['2004', '2013']);
  const ageOnly = buildTimingRows({ ziwei: { majorLuck: [{ startAge: 5, endAge: 14 }] } }).rows[0];
  assert.deepEqual([ageOnly.precision, ageOnly.start, ageOnly.startAge], ['age', null, 5]);
});

test('베딕 행: 마하다샤 기간과 현재 안타르다샤', () => {
  const { rows } = buildTimingRows(charts);
  const vedic = rows.filter((row) => row.system === 'vedic');
  assert.equal(vedic.filter((row) => row.kind === '마하다샤').length, dasha.periods.length);
  const antar = vedic.find((row) => row.id === 'vedic:antar:current');
  assert.equal(antar.lord, dasha.currentAntardashaPeriod.lord);
  assert.ok(antar.start <= '2026-06-15' && '2026-06-15' <= antar.end);
  assert.equal(antar.evidenceId, 'vedic.expertEvidence.dasha.currentAntardashaPeriod');
});

test('없는 체계는 해당 계산 없음: 숙요·타로·미리 계산한 운행이 없는 점성', () => {
  const { status } = buildTimingRows({ saju: charts.saju, astrology: { expertEvidence: { transits: { date: '2026-06-15', aspects: [] } } } });
  assert.equal(status.saju.status, 'ok');
  for (const system of ['ziwei', 'vedic', 'sukuyo', 'astrology', 'tarot']) assert.equal(status[system].status, NO_CALCULATION, system);
  assert.equal(status.astrology.reason, '미리 계산한 transitPeriod 없음');
  const withTransit = buildTimingRows({ astrology: { expertEvidence: { transitPeriod: { events: [
    { transit: 'Jupiter', type: 'trine', natal: 'Sun', tone: 'flow', start: { date: '2026-05-01' }, end: { date: '2026-08-01' } },
  ] } } } });
  assert.equal(withTransit.status.astrology.status, 'ok');
  assert.equal(withTransit.rows[0].evidenceId, 'astrology.expertEvidence.transitPeriod.events.0');
});

test('동조·엇갈림 구간: 같은 영역에서 겹치는 window 의 입장을 비교한다', () => {
  const timing = buildTimingRows(charts);
  const context = fusionEvidenceContext(charts);
  const antarId = 'vedic.expertEvidence.dasha.currentAntardashaPeriod';
  const { opinions, issues } = normalizeCouncilOpinions([
    { system: 'saju', domain: '시기', claim: '정관 대운', strength: '강', stance: 'advance', window: 'saju:daeun:1', evidenceIds: ['saju.expertEvidence.majorLuck.cycles.1'] },
    { system: 'vedic', domain: '시기', claim: '안타르다샤', strength: '중', stance: 'advance', window: 'vedic:antar:current', evidenceIds: [antarId] },
    { system: 'ziwei', domain: '시기', claim: '부부궁 대한', strength: '중', stance: 'advance', window: 'ziwei:daehan:35', evidenceIds: ['ziwei.expertEvidence.majorLuck.1'] },
    { system: 'saju', domain: '일', claim: '편관 세운', strength: '중', stance: 'pause', window: 'saju:seun:2026', evidenceIds: ['saju.expertEvidence.yearlyLuck.0'] },
    { system: 'ziwei', domain: '일', claim: '관록궁 유년', strength: '중', stance: 'advance', window: 'ziwei:yunyeon:2026', evidenceIds: ['ziwei.expertEvidence.yearlyLuck'] },
    { system: 'vedic', domain: '일', claim: '먼 다샤', strength: '중', stance: 'advance', window: 'vedic:maha:0', evidenceIds: [`vedic.expertEvidence.dasha.periods.0`] },
  ], { context, timing });
  assert.deepEqual(issues, []);
  const zones = buildConcordanceZones(opinions, timing);
  const agree = zones.filter((zone) => zone.kind === '동조');
  assert.equal(agree.length, 1, '시기 영역의 겹치는 advance 셋은 한 구간으로 합친다');
  assert.deepEqual(agree[0].systems, ['saju', 'vedic', 'ziwei']);
  assert.equal(agree[0].domain, 'timing');
  const split = zones.filter((zone) => zone.kind === '엇갈림');
  assert.equal(split.length, 1);
  assert.deepEqual(split[0].systems, ['saju', 'ziwei']);
  assert.deepEqual([split[0].start, split[0].end], ['2026-01-01', '2026-12-31']);
  assert.ok(!zones.some((zone) => zone.systems.includes('vedic') && zone.domain === 'work'), '기간이 겹치지 않으면 구간이 없다');
});
