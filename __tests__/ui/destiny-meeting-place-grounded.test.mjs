// 인연의 장소는 승인 엔진의 용신·십성·신살로만 고른다(2026-12-17). 해시로 섞거나 모두에게 같은 유형이 나오면 실패한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { favouredElements } from '../../lib/saju/favoured-elements.mjs';
import { computeShinsal, normalizeShinsalChart } from '../../lib/saju/natal-core/shinsal/index.mjs';
import { classifyHedgedPrediction } from '../../lib/consultation/hedged-prediction.mjs';
import { meetingRuntime } from '../../scripts/lib/static-voice-families.mjs';

const m = await meetingRuntime();
const saju = (birthDate, birthTime) => { const { dayStem, pillars, timeUnknown } = m.computeNatalFromInput({ birthDate, birthTime, calendarType: 'solar', gender: 'female' }); return { dayStem, pillars, timeUnknown }; };
const two = (n) => String(n).padStart(2, '0');
// 1951~2010년에 고르게 흩어진 생일 240건. 넷 중 하나는 시각을 모른다.
const charts = Array.from({ length: 240 }, (_, i) => saju(`${1951 + (i * 7) % 60}-${two(1 + (i * 5) % 12)}-${two(1 + (i * 11) % 28)}`, i % 4 ? `${two((i * 13) % 24)}:${two((i * 17) % 60)}` : ''));
const rows = charts.map((chart) => ({ chart, result: m.generateDestinyMeetingPlaceResult(chart) }));
const SIGNALS = { 도화: 'nyeonsal', 홍염: 'hongyeom', 화개: 'hwagaesal', 역마: 'yeokmasal' };

test('힘이 되는 오행·덜어낼 오행·신살이 승인 엔진과 같고, 점수는 적힌 근거의 합이다', () => {
  for (const { chart, result } of rows) {
    const { natal } = normalizeShinsalChart(chart);
    const core = (p) => p && { g: p.stem, j: p.branch };
    const favoured = favouredElements({ y: core(natal.year), m: core(natal.month), d: core(natal.day), h: core(natal.hour) });
    const { usefulElements: useful, avoidElements: avoid } = result.energyProfile;
    if (favoured.useful.length) assert.deepEqual(useful, favoured.useful);
    assert.deepEqual([...avoid].sort(), [...favoured.avoid].sort());
    const hits = new Set(computeShinsal(chart).hits.map((hit) => hit.ruleId));
    for (const [index, place] of result.recommendedPlaces.entries()) {
      const points = [...place.scoreNote.matchAll(/([+−]?)(\d+)(?= ·| =)/g)].reduce((sum, [, sign, n]) => sum + (sign === '−' ? -n : +n), 0);
      assert.equal(points, place.romancePotential, place.scoreNote);
      for (const [name, rule] of Object.entries(SIGNALS)) if (place.scoreNote.includes(`${name} +`)) assert.ok(hits.has(rule), `${name} 없는 사주`);
      if (index) assert.ok(place.romancePotential <= result.recommendedPlaces[index - 1].romancePotential);
      else assert.ok(!avoid.includes(place.element) && [place.element, place.secondaryElement].includes(useful[0]), `${place.name}: ${place.scoreNote}`);
    }
  }
});

test('만남 유형·첫 장소·주의할 버릇이 한쪽으로 쏠리지 않는다', () => {
  const most = (key) => { const count = new Map(); for (const { result } of rows) count.set(key(result), (count.get(key(result)) || 0) + 1); return [count.size, Math.max(...count.values()) / rows.length]; };
  for (const [name, key, kinds, share] of [['만남 유형', (r) => r.meetingPlaceTypes[0].title, 5, 0.35], ['첫 장소', (r) => r.recommendedPlaces[0].name, 18, 0.25], ['주의할 버릇', (r) => r.avoidGuide.avoidPatterns.join(), 5, 0.35]]) {
    const got = most(key);
    assert.ok(got[0] >= kinds && got[1] <= share, `${name} ${got[0]}종, 가장 많은 쪽 ${got[1]}`);
  }
});

test('같은 명식은 늘 같은 결과이고, 시각을 모르면 시주를 지어내지 않는다', () => {
  const chart = saju('1985-10-21', '');
  const result = m.generateDestinyMeetingPlaceResult(chart);
  assert.equal(chart.timeUnknown, true);
  assert.deepEqual(m.generateDestinyMeetingPlaceResult({ ...chart, pillars: { ...chart.pillars, hour: { stem: '갑', branch: '자' } } }), result);
  const source = readFileSync(new URL('../../components/fortune/destiny-meeting-place/destinyMeetingPlaceEngine.ts', import.meta.url), 'utf8').replace(/\/\/[^\n]*/g, '');
  assert.doesNotMatch(source, /seed|shuffle|hash|charCodeAt|Math\.random|new Date|Date\.now/i);
});

test('결과 글은 흐리지 않고, 한 사람에게 같은 근거를 두 번 말하지 않는다', () => {
  for (const { result } of rows) {
    const { promptPack, destinyItems, ...shown } = result;
    const text = JSON.stringify(shown);
    assert.doesNotMatch(text, /undefined|NaN|null|확률|가능성/);
    for (const line of text.split(/(?<=[.!?])\s+|"/)) assert.ok(!classifyHedgedPrediction(line), line);
    const said = [...shown.recommendedPlaces.map((place) => place.baziInsight), shown.avoidGuide.reason, shown.practicalPlan.toneReminder, shown.luckyTiming.explanation].join(' ').split(/(?<=[.!?])\s+/).filter((line) => line.length > 15);
    assert.equal(new Set(said).size, said.length, said.join('\n'));
  }
});

test('타고난 결 한 줄은 장소 엔진이 읽은 일간·월지로 만들고, 못 읽으면 결과만 나간다(3-1b)', async () => {
  const { buildTemperamentParts } = await import('../../lib/saju/temperament-headline.mjs');
  for (const { chart } of rows) {
    const { natal } = normalizeShinsalChart(chart);
    const stems = m.meetingChartStems(chart);
    assert.deepEqual(stems, { dayStem: natal.day.stem, monthBranch: natal.month.branch });
    assert.ok(buildTemperamentParts(stems)?.scene, JSON.stringify(stems));
  }
  assert.equal(m.meetingChartStems({ pillars: {} }), null);
});
