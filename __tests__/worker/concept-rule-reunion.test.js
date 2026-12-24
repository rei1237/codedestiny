/** @jest-environment node */
import {
  REUNION_VERDICT_RULE, REUNION_VERDICT_VERSION, reunionFit, reunionVerdictRule,
} from '../../worker/lib/concept-consult/rules/reunion-verdict.js';
import { CONTACT_WINDOWS_RULE, contactWindowsRule } from '../../worker/lib/concept-consult/rules/contact-windows.js';
import { buildSajuCharmEvidence } from '../../worker/lib/concept-consult/evidence/saju-charm.js';
import { buildSajuPairEvidence } from '../../worker/lib/concept-consult/evidence/saju-pair.js';
import { buildSukuyoPairEvidence } from '../../worker/lib/concept-consult/evidence/sukuyo-pair.js';
import { finalizeConceptEvidence } from '../../worker/lib/concept-consult/evidence/compose.js';
import { REUNION_READING_PRODUCT } from '../../lib/concept-consult/products/reunion-reading.mjs';

// 재회 판독의 두 판정 규칙 — 같은 근거는 언제나 같은 결과다. 표는 정의서 3절 초안이다.
const facts = ({ element = '생', day = [], month = [], sukuyo = '영친', me = '유', partner = '미' } = {}) => [
  { id: 'pairElementFit', detail: { relation: element } },
  { id: 'pairClash', detail: { day: { me, partner, relations: day }, month: { relations: month } } },
  { id: 'sukuyoRelation', detail: { relationType: sukuyo } },
];
// 월운은 2026-01-10 에 만든 것이라 지난 달 표시가 낡았다. 규칙은 기준일로 직접 거른다.
const MY_PILLARS = { year: '경오', month: '신사', day: '을유', hour: '경진' };
const timing = buildSajuCharmEvidence({ pillars: MY_PILLARS, timeKnown: true, year: 2026, targetDate: '2026-01-10' }).timing;
const windows = (patch = {}, targetDate = '2026-12-24') => contactWindowsRule({ facts: facts(patch), timing, input: { targetDate } }).value;

test('같은 근거는 언제나 같은 판독을 낸다', () => {
  const out = reunionVerdictRule({ facts: facts() });
  expect(out).toEqual(reunionVerdictRule({ facts: facts() }));
  expect(out).toMatchObject({ id: REUNION_VERDICT_RULE, version: REUNION_VERDICT_VERSION, from: ['pairElementFit', 'pairClash', 'sukuyoRelation'] });
  expect(out.value).toMatchObject({ verdict: 'wait', label: '기다린다', fit: { level: 'good', label: '잘 맞음', score: 2 }, flow: { level: 'approach', label: '다가옴' } });
});

test.each([
  ['생', '영친', 'wait'], ['생', '성위', 'reach'], ['생', '안괴', 'distance'],
  ['비화', '영친', 'reach'], ['비화', '우쇠', 'wait'], ['비화', '업태', 'distance'],
  ['극', '영친', 'distance'], ['극', '명', 'release'], ['극', '안괴', 'release'],
])('9칸 표: 일간 오행 %s · 숙요 %s → %s', (element, sukuyo, verdict) => {
  expect(reunionVerdictRule({ facts: facts({ element, sukuyo }) }).value.verdict).toBe(verdict);
});

test('맞음 점수는 일간 오행에 일지와 월지의 관계를 더한다', () => {
  expect(reunionFit({ facts: facts({ element: '극', day: ['육합'] }) })).toMatchObject({ score: 1, level: 'mid' });
  expect(reunionFit({ facts: facts({ element: '생', day: ['충'], month: ['충'] }) })).toMatchObject({ score: -1, level: 'clash' });
  // 자형은 점수를 주지 않는다.
  expect(reunionFit({ facts: facts({ element: '비화', day: ['자형'] }) })).toMatchObject({ score: 1, level: 'mid' });
});

test('근거가 모자라면 판독하지 않는다', () => {
  const thrown = expect.objectContaining({ code: 'CONCEPT_RULE_INPUT' });
  expect(() => reunionVerdictRule({ facts: facts().slice(0, 2) })).toThrow(thrown);
  expect(() => reunionVerdictRule({ facts: [] })).toThrow(thrown);
  expect(() => contactWindowsRule({ facts: facts(), timing, input: {} })).toThrow(thrown);
  expect(() => contactWindowsRule({ facts: facts(), timing: [], input: { targetDate: '2026-12-24' } })).toThrow(thrown);
});

test('앞으로 여섯 달에서 내 일지와 합인 달을 고르고 상대 일지를 충하는 달은 뺀다', () => {
  const value = windows();
  expect(value.months.map((row) => [row.month, row.pillar, row.reason])).toEqual([
    ['2027-04', '갑진', '월지 진·내 일지 유 육합'], ['2027-05', '을사', '월지 사·내 일지 유 삼합'],
  ]);
  expect(value.excluded).toEqual([{ month: '2027-01', pillar: '신축', reason: '월지 축·내 일지 유 삼합, 월지 축·상대 일지 미 충' }]);
  expect(value.window).toEqual({ from: '2026-12-24', months: 6 });
  // 상대 일지가 달라지면 같은 달이 살아난다.
  expect(windows({ partner: '묘' }).months.map((row) => row.month)).toEqual(['2027-01', '2027-04', '2027-05']);
});

test('이미 끝난 달은 권하지 않고, 지나가는 달은 기준일부터 센다', () => {
  // 기준일이 진월 한가운데면 축월(2027-01)은 창에 없고 진월은 기준일부터다.
  const value = windows({ partner: '묘' }, '2027-04-20');
  expect(value.months.map((row) => [row.month, row.from])).toEqual([['2027-04', '2027-04-20'], ['2027-05', '2027-05-06']]);
  expect(value.months.every((row) => row.until > '2027-04-20')).toBe(true);
  // 고를 달이 없어도 값은 비지 않는다.
  expect(windows({}, '2027-08-10')).toMatchObject({ months: [], note: expect.stringContaining('억지로 잡지 않는다') });
});

test('상대가 태어난 시간을 몰라도 두 규칙이 돌고 판독은 같다', () => {
  const me = { source: 'saju-natal', pillars: MY_PILLARS, evidence: [] };
  const partner = { source: 'saju-natal', pillars: { year: '임신', month: '계묘', day: '정미', hour: '병술' }, evidence: [] };
  const sukuyo = buildSukuyoPairEvidence({ me: { index: 0, nameKo: '각' }, partner: { index: 4, nameKo: '심' }, mansionRule: 'lunar-table-v1' });
  const run = (partnerTimeKnown) => finalizeConceptEvidence({
    product: REUNION_READING_PRODUCT,
    input: { targetDate: '2026-12-24' },
    parts: [{ engine: 'saju', source: 'saju-natal', facts: [], timing }, buildSajuPairEvidence({ me, partner, partnerTimeKnown }), sukuyo],
    rules: { [REUNION_VERDICT_RULE]: reunionVerdictRule, [CONTACT_WINDOWS_RULE]: contactWindowsRule },
  });
  const [known, unknown] = [run(true), run(false)];
  expect(unknown.unknown).toEqual(['partnerBirthTime']);
  expect(unknown.derived).toEqual(known.derived);
  expect(unknown.derived.map((row) => row.rule)).toEqual(['reunionVerdict@1', 'contactWindows@1']);
  // 을목·정화는 생(+2), 일지 유·미는 관계 없음, 각→심 순행 4칸은 성위(머묾) → 먼저 다가간다.
  expect(unknown.derived[0].value).toMatchObject({ verdict: 'reach', fit: { score: 2 }, flow: { relationType: '성위' } });
  expect(unknown.derived[1].value.excluded.map((row) => row.month)).toEqual(['2027-01']);
});
