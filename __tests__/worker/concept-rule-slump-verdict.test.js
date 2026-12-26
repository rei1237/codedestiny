/** @jest-environment node */
import {
  SLUMP_COOLED, SLUMP_VERDICTS, SLUMP_VERDICT_LINES, SLUMP_VERDICT_RULE, SLUMP_VERDICT_VERSION, slumpCooled, slumpFlow, slumpVerdictRule,
} from '../../worker/lib/concept-consult/rules/slump-verdict.js';

// 권태기 판독 판정. 표는 정의서 docs/plans/concept-consult/03-products/slump-reading.md 3절 초안이다.
// 나는 자(子), 상대는 묘(卯) 일지. 축은 자와 육합, 해는 묘와 삼합, 오는 자와 충, 유는 묘와 충이다.
const facts = ({ element = '비화', day = [], month = [] } = {}) => [
  { id: 'pairElementFit', detail: { relation: element } },
  { id: 'pairClash', detail: { day: { me: '자', partner: '묘', relations: day }, month: { relations: month } } },
];
const years = (...branches) => [{ id: 'yearFlow', value: branches.map((branch, i) => ({ year: 2026 + i, pillar: `병${branch}`, until: `${2027 + i}-02-04` })) }];
const input = { targetDate: '2026-12-27' };
const FLOW = { easing: years('인', '축'), steady: years('인', '사'), tightening: years('인', '오') };
const run = (patch, flow = 'steady') => slumpVerdictRule({ facts: facts(patch), timing: FLOW[flow], input });

test('같은 근거는 언제나 같은 판정을 낸다', () => {
  const out = run();
  expect(out).toEqual(run());
  expect(out).toMatchObject({ id: SLUMP_VERDICT_RULE, version: SLUMP_VERDICT_VERSION, from: ['pairElementFit', 'pairClash', 'yearFlow'] });
  expect(out.value).toMatchObject({ verdict: 'adjust', label: '다시 맞춘다', fit: { level: 'mid' }, flow: { level: 'steady' }, cooled: { id: 'season' } });
});

test.each([
  ['생', 'easing', 'rest'], ['생', 'steady', 'rest'], ['생', 'tightening', 'adjust'],
  ['비화', 'easing', 'rest'], ['비화', 'steady', 'adjust'], ['비화', 'tightening', 'distance'],
  ['극', 'easing', 'adjust'], ['극', 'steady', 'distance'], ['극', 'tightening', 'close'],
])('9칸 표: 일간 오행 %s · 흐름 %s → %s', (element, flow, verdict) => {
  expect(run({ element }, flow).value).toMatchObject({ verdict, label: SLUMP_VERDICTS[verdict], line: SLUMP_VERDICT_LINES[verdict] });
});

test('흐름은 다음 해가 배우자 자리를 붙잡는지 흔드는지로 정하고, 뚜렷하지 않으면 올해와 견준다', () => {
  const flow = (...branches) => slumpFlow({ facts: facts(), timing: years(...branches), input });
  expect(flow('인', '축')).toMatchObject({ level: 'easing', years: [{ year: 2026, score: 0 }, { year: 2027, score: 2, basis: ['해의 지지(축)와 내 일지(자) 육합'] }] });
  expect(flow('축', '해').level).toBe('tightening');
  expect(flow('오', '사').level).toBe('easing');
  expect(flow('인', '유').years[1]).toMatchObject({ score: -2, basis: ['해의 지지(유)와 상대 일지(묘) 충'] });
});

test('이미 끝난 해는 올해로 세지 않는다', () => {
  const at = (targetDate) => slumpFlow({ facts: facts(), timing: years('인', '축', '오'), input: { targetDate } }).years.map((row) => row.year);
  expect(at('2027-02-03')).toEqual([2026, 2027]);
  expect(at('2027-02-04')).toEqual([2027, 2028]);
});

test.each([
  [{ element: '극' }, 'heart'], [{ day: ['충'] }, 'life'], [{ month: ['충'] }, 'life'], [{ element: '극', day: ['형'] }, 'both'], [{ day: ['육합'] }, 'season'],
])('식은 쪽: %j → %s', (patch, id) => {
  expect(slumpCooled({ facts: facts(patch) })).toEqual({ id, label: SLUMP_COOLED[id] });
});

test('판정 문장은 상대의 마음을 사실처럼 말하거나 겁을 주지 않는다', () => {
  for (const line of Object.values(SLUMP_VERDICT_LINES)) expect(line).not.toMatch(/사랑하지|마음이 (식|떠)|헤어진다|이별|확률|%/);
  expect(run({ element: '극' }, 'tightening').value.note).toContain('안전이 먼저다');
});

test('근거가 모자라면 판정하지 않는다', () => {
  const thrown = expect.objectContaining({ code: 'CONCEPT_RULE_INPUT' });
  expect(() => slumpVerdictRule({ facts: facts(), timing: [], input })).toThrow(thrown);
  expect(() => slumpVerdictRule({ facts: facts(), timing: FLOW.steady, input: {} })).toThrow(thrown);
  expect(() => slumpVerdictRule({ facts: facts().slice(0, 1), timing: FLOW.steady, input })).toThrow(thrown);
  expect(() => slumpVerdictRule({ facts: [], timing: FLOW.steady, input })).toThrow(thrown);
});
