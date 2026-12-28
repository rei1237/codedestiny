/** @jest-environment node */
import { bowlTypeRule, BOWL_TYPES } from '../../worker/lib/concept-consult/rules/bowl-type.js';
import { wealthWindowsRule } from '../../worker/lib/concept-consult/rules/wealth-windows.js';
import { wealthCautionYearsRule } from '../../worker/lib/concept-consult/rules/wealth-caution-years.js';
import { buildSajuLifeEvidence } from '../../worker/lib/concept-consult/evidence/saju-life.js';

// 돈그릇 판정 규칙 셋. 고정 명식: 일간 임(수) — 재성은 화, 식상은 목, 비겁은 수, 인성은 금.
const PILLARS = { year: '경오', month: '신사', day: '임오', hour: '갑진' };
const BIRTH = { termClock: { year: 1990, month: 5, day: 17, hour: 8, minute: 30 }, civilYear: 1990 };
const TARGET = '2026-12-23';
const life = (patch = {}) => buildSajuLifeEvidence({ pillars: PILLARS, gender: 'female', birth: BIRTH, targetDate: TARGET, ...patch });
const factsOf = (pillars) => Object.entries(pillars).filter(([, value]) => value).map(([key, value]) => ({ id: `${key}Pillar`, value }));
const bowl = (pillars) => bowlTypeRule({ facts: factsOf(pillars) });
const year = (patch) => ({ year: 2027, until: '2028-02-04', pillar: '정미', stemGroup: '관성', branchGroup: '인성', stemTenGod: '정관', branchTenGod: '정인', ...patch });
const yearsOf = (out) => out.value.years.map((row) => `${row.year} ${row.strength || ''}`.trim());

test('그릇 모양은 다섯 가지이고, 같은 명식은 언제나 같은 모양이다', () => {
  expect(new Set(BOWL_TYPES.map((type) => type.name)).size).toBe(5);
  expect(bowl(PILLARS)).toEqual(bowl(PILLARS));
  expect(bowl(PILLARS)).toMatchObject({ id: 'bowlType', version: 1, from: ['yearPillar', 'monthPillar', 'dayPillar', 'hourPillar'] });
  // 규칙이 센 재성·식상 개수는 추출기 근거와 같다.
  const facts = life().facts;
  expect(bowl(PILLARS).counts).toMatchObject({ wealth: facts[0].detail.count, output: facts[1].detail.count });
});

test('표의 위에서부터 먼저 맞는 모양으로 정한다', () => {
  // 재성 3 · 힘 2 → 넘치는 그릇. 힘이 3이 되는 경계에서 넓은 그릇으로 바뀐다.
  expect(bowl(PILLARS).value).toMatchObject({ type: '넘치는 그릇', line: '기회는 많은데 감당이 먼저다', when: '재성 3개 이상, 일간의 힘 2 이하' });
  expect(bowl(PILLARS).value.basis).toBe('재성 3개 · 식상 1개 · 일간의 힘 2(비겁 0 + 인성 2)');
  expect(bowl({ year: '병오', month: '경신', day: '임오', hour: '무신' }).value.type).toBe('넓은 그릇');
  expect(bowl({ year: '갑인', month: '병인', day: '임술', hour: '경자' }).value.type).toBe('샘이 있는 그릇');
  expect(bowl({ year: '경신', month: '정해', day: '임술', hour: '무신' }).value.type).toBe('깊은 그릇');
  expect(bowl({ year: '경신', month: '무자', day: '임술', hour: '경자' }).value.type).toBe('때를 기다리는 그릇');
});

test('어디에도 안 맞으면 깊은 그릇이고, 기둥이 모자라면 판정하지 않는다', () => {
  // 재성 2 · 식상 0 · 인성 1: 어느 조건에도 들지 않는다.
  expect(bowl({ year: '무술', month: '정사', day: '임술', hour: '무신' }).value).toMatchObject({ type: '깊은 그릇', when: '맞는 조건이 없어 기본 유형으로 정했다' });
  expect(bowl({ year: '경오', month: '신사', day: '임오' }).value.basis).toContain('태어난 시간을 몰라 세 기둥으로 셌다');
  expect(() => bowl({ year: '경오', month: '신사' })).toThrow(expect.objectContaining({ code: 'CONCEPT_RULE_INPUT' }));
});

test('그릇이 차는 해는 재성·식상 세운이고, 그 해의 대운도 해당하면 강이다', () => {
  const run = (timing, targetDate = TARGET) => wealthWindowsRule({ timing, input: { targetDate } });
  expect(run(life().timing)).toEqual(run(life().timing));
  expect(yearsOf(run(life().timing))).toEqual(['2026 강', '2027 강', '2034 강', '2035 강']);
  expect(run(life().timing).value.years[0].basis).toBe('세운 병오: 천간 편재(재성), 지지 정재(재성) / 대운 정축: 천간 정재(재성)');
  expect(run(life().timing).from).toEqual(['yearFlow', 'luckCycle']);
  // 대운을 모르면(성별 없음) 세운만으로 보통이다.
  const alone = run(life({ gender: undefined }).timing);
  expect(yearsOf(alone)).toEqual(['2026 보통', '2027 보통', '2034 보통', '2035 보통']);
  expect(alone.value).toMatchObject({ luck: [], note: '대운을 알 수 없어 세운만으로 봤다' });
});

test('지난 해는 권하지 않고, 해당하는 해가 없으면 없다고 말한다', () => {
  const run = (timing, targetDate) => wealthWindowsRule({ timing, input: { targetDate } });
  expect(yearsOf(run(life().timing, '2028-03-01'))).toEqual(['2034 강', '2035 강']);
  expect(run([{ id: 'yearFlow', value: [year()] }], TARGET).value).toMatchObject({ years: [], summary: '2027~2027년 사이에는 재성·식상이 들어오는 해가 없다' });
  expect(() => run([], TARGET)).toThrow(expect.objectContaining({ code: 'CONCEPT_RULE_INPUT' }));
  expect(() => run(life().timing, undefined)).toThrow(expect.objectContaining({ code: 'CONCEPT_RULE_INPUT' }));
});

test('지켜야 할 해는 비겁 세운이 월지를 충하는 해뿐이다', () => {
  const run = (timing, targetDate = TARGET) => wealthCautionYearsRule({ timing, input: { targetDate } });
  // 2031 신해: 지지 비견 + 사해충(월지). 2032 임자는 비겁이지만 월지를 충하지 않는다.
  expect(run(life().timing).value.years).toEqual([{ year: 2031, pillar: '신해', basis: '세운 신해: 지지 비견(비겁), 지지가 월지를 충' }]);
  expect(run(life().timing)).toEqual(run(life().timing));
  expect(run(life().timing, '2032-03-01').value.years).toEqual([]);
  // 둘 가운데 하나만 맞으면 해당하지 않는다.
  const half = [year({ stemGroup: '비겁' }), year({ year: 2028, until: '2029-02-03', clash: ['월지'] })];
  expect(run([{ id: 'yearFlow', value: half }]).value).toMatchObject({ years: [], summary: '2027~2028년 사이에는 비겁이 들어오면서 월지를 충하는 해가 없다' });
  expect(() => run([])).toThrow(expect.objectContaining({ code: 'CONCEPT_RULE_INPUT' }));
});
