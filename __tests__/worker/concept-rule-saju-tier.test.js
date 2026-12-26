/** @jest-environment node */
import { SAJU_TIERS, sajuTierRule, tierOf } from '../../worker/lib/concept-consult/rules/saju-tier.js';
import { tierWindowsRule } from '../../worker/lib/concept-consult/rules/tier-windows.js';
import { buildSajuLifeEvidence } from '../../worker/lib/concept-consult/evidence/saju-life.js';
import { buildSajuLuckPathEvidence } from '../../worker/lib/concept-consult/evidence/saju-luck-path.js';

// 사주 티어 판정 규칙 둘과 평생 대운 근거. 고정 명식: 일간 임(수) — 비겁은 수, 인성은 금.
const PILLARS = { year: '경오', month: '신사', day: '임오', hour: '갑진' };
const BIRTH = { termClock: { year: 1990, month: 5, day: 17, hour: 8, minute: 30 }, civilYear: 1990 };
const TARGET = '2026-12-23';
const PATH = '경진 기묘 무인 정축 병자 을해 갑술 계유';
const pillarFacts = (pillars) => Object.entries(pillars).filter(([, value]) => value).map(([key, value]) => ({ id: `${key}Pillar`, value }));
const tier = (pillars, luckPath = PATH) => sajuTierRule({ facts: [...pillarFacts(pillars), { id: 'luckPath', value: luckPath }] });
const scores = (out) => out.value.parts.map((part) => part.score);

test('평생 대운은 월주에서 여덟 칸을 읽고, 태어난 시간을 몰라도 같은 순서다', () => {
  const path = (patch) => buildSajuLuckPathEvidence({ pillars: PILLARS, gender: 'female', birth: BIRTH, ...patch }).facts;
  expect(path()[0]).toMatchObject({ id: 'luckPath', value: PATH, detail: { forward: false } });
  expect(path({ timeKnown: false })[0].value).toBe(PATH);
  expect(path({ gender: 'male' })[0]).toMatchObject({ value: '임오 계미 갑신 을유 병술 정해 무자 기축', detail: { forward: true } });
  // 성별을 모르거나 절기 시계가 명식과 다르면 내지 않는다.
  expect(path({ gender: '' })).toEqual([]);
  expect(path({ birth: { ...BIRTH, termClock: { ...BIRTH.termClock, month: 7 } } })).toEqual([]);
});

test('티어는 네 칸 점수의 합이고, 같은 명식은 언제나 같은 티어다', () => {
  const out = tier(PILLARS);
  expect(tier(PILLARS)).toEqual(out);
  expect(out).toMatchObject({ id: 'sajuTier', version: 1, from: ['yearPillar', 'monthPillar', 'dayPillar', 'hourPillar', 'luckPath'] });
  expect(out.value).toMatchObject({ type: 'B 티어', need: '비겁·인성(나를 돕는 기운)', weapon: { name: '기회를 쥐는 힘', basis: '재성 3개로 가장 많다' } });
  expect(out.value.parts.map((part) => part.name)).toEqual(['오행의 균형', '십성의 쏠림', '합과 충', '대운의 도움']);
  expect(scores(out)).toEqual([4, 2, 2, 2]);
  expect(out.value.parts[3].basis).toBe('대운 8칸 가운데 3칸의 지지에 필요한 기운이 온다(병자, 을해, 계유)');
  // 사람의 가치나 비율로 읽히는 말을 넣지 않는다.
  expect(JSON.stringify(out.value)).not.toMatch(/%|상위|타고난 등급/);
});

test('다섯 단계의 경계: 네 기둥과 세 기둥은 따로 센다', () => {
  const at = (total, timeKnown = true) => tierOf({ balance: total, lean: 0, meet: 0, luck: 0 }, timeKnown).name;
  expect(SAJU_TIERS.map((row) => row.name)).toEqual(['SS 티어', 'S 티어', 'A 티어', 'B 티어', 'C 티어']);
  expect([13, 12, 11, 10, 9, 8, 0].map((total) => at(total))).toEqual(['SS 티어', 'S 티어', 'A 티어', 'B 티어', 'B 티어', 'C 티어', 'C 티어']);
  expect([12, 11, 10, 8, 7].map((total) => at(total, false))).toEqual(['SS 티어', 'S 티어', 'A 티어', 'B 티어', 'C 티어']);
  const noTime = tier({ ...PILLARS, hour: null });
  expect(noTime.value.note).toBe('태어난 시간을 몰라 연·월·일 세 기둥으로 셌다');
  expect(noTime.from).not.toContain('hourPillar');
});

test('합은 올리고 충은 내리며, 월지와 일지의 충은 두 배로 센다', () => {
  // 연지 진·월지 축·일지 자·시지 인: 자축 육합과 자진 반합.
  expect(tier({ year: '무진', month: '을축', day: '병자', hour: '경인' }).value.parts[2]).toMatchObject({ score: 4 });
  // 월지 사와 일지 해의 충.
  const clash = tier({ year: '병술', month: '계사', day: '신해', hour: '신묘' });
  expect(clash.value.habit).toMatchObject({ name: '자리 잡을 만하면 판을 바꾸는 버릇', basis: '월지 사·일지 해 충' });
});

test('버릇은 넘치는 것, 월지와 일지의 충, 비어 있는 것 순서로 하나만 정한다', () => {
  const habit = (pillars) => tier(pillars).value.habit;
  expect(habit({ year: '갑진', month: '임신', day: '병진', hour: '무술' })).toMatchObject({ name: '벌여 놓고 마무리를 미루는 버릇', basis: '식상 4개로 한쪽에 몰렸다' });
  expect(habit(PILLARS)).toMatchObject({ name: '도움을 청하지 않고 버티는 버릇', basis: '비겁이 원국의 천간과 지지 본기에 없다' });
  expect(habit({ year: '무신', month: '갑인', day: '신축', hour: '계사' })).toMatchObject({ name: '잘되던 방식만 되풀이하는 버릇' });
});

test('기둥이나 대운이 모자라면 판정하지 않는다', () => {
  const missing = expect.objectContaining({ code: 'CONCEPT_RULE_INPUT' });
  expect(() => tier({ year: '경오', month: '신사' })).toThrow(missing);
  expect(() => tier(PILLARS, '')).toThrow(missing);
  expect(() => sajuTierRule()).toThrow(missing);
});

test('티어가 오르는 해는 필요한 기운이 지지로 오는 해이고, 지난 해는 내지 않는다', () => {
  const facts = [...pillarFacts(PILLARS), { id: 'luckPath', value: PATH }];
  const { timing } = buildSajuLifeEvidence({ pillars: PILLARS, gender: 'female', birth: BIRTH, targetDate: TARGET });
  const run = (rows = timing, targetDate = TARGET) => tierWindowsRule({ facts, timing: rows, input: { targetDate } });
  expect(run()).toEqual(run());
  expect(run().value.need).toBe('비겁·인성');
  const rows = timing.find((row) => row.id === 'yearFlow').value;
  const years = run().value.years;
  expect(years.map((row) => row.year)).toEqual(rows.filter((row) => row.until > TARGET && ['비겁', '인성'].includes(row.branchGroup)).map((row) => row.year));
  expect(years.length).toBeGreaterThan(0);
  expect(run(timing, '2031-06-01').value.years.every((row) => row.year >= 2031)).toBe(true);

  const year = (patch) => ({ id: 'yearFlow', value: [{ year: 2027, until: '2028-02-04', pillar: '정미', stemGroup: '재성', branchGroup: '관성', stemTenGod: '정재', branchTenGod: '정관', ...patch }] });
  expect(run([year({ branchGroup: '비겁' })]).value.years).toMatchObject([{ year: 2027, strength: '보통' }]);
  expect(run([year({ branchGroup: '비겁', stemGroup: '인성' })]).value.years).toMatchObject([{ year: 2027, strength: '강' }]);
  expect(run([year({ stemGroup: '인성' })]).value).toMatchObject({ years: [], summary: '2027~2027년 사이에는 필요한 기운이 지지로 오는 해가 없다' });
  expect(() => run([])).toThrow(expect.objectContaining({ code: 'CONCEPT_RULE_INPUT' }));
});
