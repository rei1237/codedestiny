/** @jest-environment node */
import { buildSajuLifeEvidence } from '../../worker/lib/concept-consult/evidence/saju-life.js';
import { buildSajuNobleEvidence } from '../../worker/lib/concept-consult/evidence/saju-noble.js';
import { FOES, HELPERS, MISSES, PLACES, nobleTypeRule } from '../../worker/lib/concept-consult/rules/noble-type.js';
import { nobleWindowsRule } from '../../worker/lib/concept-consult/rules/noble-windows.js';

// 귀인과 악연의 규칙 둘과 귀인 신살 근거. 고정 명식: 일간 임(수) — 천을귀인 글자는 묘·사, 필요한 기운은 비겁·인성.
const PILLARS = { year: '경오', month: '신사', day: '임오', hour: '갑진' };
const BIRTH = { termClock: { year: 1990, month: 5, day: 17, hour: 8, minute: 30 }, civilYear: 1990 };
const TARGET = '2026-12-23';
const facts = (patch = {}) => {
  const pillars = { ...PILLARS, ...patch };
  return [
    ...Object.entries(pillars).filter(([, value]) => value).map(([key, value]) => ({ id: `${key}Pillar`, value })),
    ...buildSajuNobleEvidence({ pillars, timeKnown: Boolean(pillars.hour) }).facts,
  ];
};
const type = (patch) => nobleTypeRule({ facts: facts(patch) });
const timing = buildSajuLifeEvidence({ pillars: PILLARS, gender: 'female', birth: BIRTH, targetDate: TARGET }).timing;
const windows = (patch = {}) => nobleWindowsRule({ facts: facts(), timing, input: { targetDate: TARGET }, ...patch });

test('귀인 신살은 정본 계산을 읽고, 원국에 없어도 천을귀인 글자는 낸다', () => {
  const [star] = buildSajuNobleEvidence({ pillars: PILLARS }).facts;
  expect(star).toMatchObject({ id: 'nobleStars', value: '월지 사 천을귀인, 월간 신 천덕귀인, 연간 경 월덕귀인, 월지 사 태극귀인 · 천을귀인 글자 묘·사', detail: { letters: ['묘', '사'] } });
  expect(buildSajuNobleEvidence({ pillars: { ...PILLARS, month: '임오', day: '임자' } }).facts[0]).toMatchObject({ value: '원국에는 없음 · 천을귀인 글자 묘·사', detail: { found: [] } });
  expect(buildSajuNobleEvidence({ pillars: { year: '경오' } })).toEqual({ facts: [] });
});

test('돕는 사람·자리·지치게 하는 사람·버릇을 하나씩 정하고, 같은 명식은 언제나 같은 판정이다', () => {
  const out = type();
  expect(type()).toEqual(out);
  expect(out).toMatchObject({ id: 'nobleType', version: 1, from: ['yearPillar', 'monthPillar', 'dayPillar', 'hourPillar', 'nobleStars'] });
  expect(out.value).toMatchObject({
    label: '먼저 알려 주는 사람',
    line: '나를 지치게 하는 쪽은 만날 때마다 셈이 먼저인 사람이다',
    helper: { basis: '필요한 기운은 비겁·인성(나를 돕는 기운)이고, 그 가운데 인성이 명식에 2개 있다' },
    place: { name: PLACES.month.name, basis: '월지 사 천을귀인, 월간 신 천덕귀인, 월지 사 태극귀인' },
    foe: { name: FOES.wealth.name },
    habit: { name: MISSES.wealth.name, basis: '재성 3개로 가장 많다' },
  });
  expect(type({ hour: null }).from).not.toContain('hourPillar');
});

test('귀인 신살이 없으면 돕는 기운이 있는 기둥으로, 월지와 일지의 충은 버릇에서 먼저 본다', () => {
  expect(type({ month: '임오', day: '임자' }).value).toMatchObject({
    label: HELPERS.self.name,
    place: { name: PLACES.day.name, basis: '원국에 귀인 신살은 없고 비겁이 일주에 있다' },
    habit: { name: MISSES.clash.name, basis: '월지 오·일지 자 충' },
  });
  // 명식에 없는 기운이 필요하면 0개라고 세지 않고, 곁의 사람이 채워 준다고 적는다.
  expect(type({ year: '갑인', month: '병인', day: '임인', hour: '갑인' }).value.helper.basis).toBe('필요한 기운은 비겁·인성(나를 돕는 기운)이고, 인성이 명식에 없어 곁의 사람이 채워 준다');
});

test('띠·생일·직업으로 사람을 가르거나 확률을 말하지 않는다', () => {
  const text = JSON.stringify([HELPERS, FOES, MISSES, PLACES]);
  expect(text).not.toMatch(/띠|생일|혈액형|직업|확률|%|악연|원수/);
});

test('귀인이 들어오는 해는 천을귀인 글자나 필요한 기운으로 정하고, 지난 해는 내지 않는다', () => {
  const out = windows();
  expect(windows()).toEqual(out);
  expect(out).toMatchObject({ id: 'nobleWindows', version: 1, from: ['nobleStars', 'yearFlow', 'luckCycle'] });
  expect(out.value.years).toEqual([
    { year: 2031, pillar: '신해', strength: '보통', basis: '세운 신해: 천간 정인(인성), 지지 비견(비겁)' },
    { year: 2032, pillar: '임자', strength: '보통', basis: '세운 임자: 천간 비견(비겁), 지지 겁재(비겁)' },
    { year: 2035, pillar: '을묘', strength: '보통', basis: '세운 을묘: 지지 묘 천을귀인' },
  ]);
  expect(out.value.summary).toBe('2026~2035년 가운데 귀인이 들어오는 해: 2031년(보통), 2032년(보통), 2035년(보통)');
  // 그때의 대운 지지도 천을귀인 글자면 "강"이다.
  const strong = windows({ timing: timing.map((row) => (row.id === 'luckCycle' ? { ...row, value: row.value.map((item) => ({ ...item, pillar: item.pillar === '병자' ? '을묘' : item.pillar })) } : { ...row, value: row.value.map((item) => ({ ...item, luck: item.luck === '병자' ? '을묘' : item.luck })) })) });
  expect(strong.value.years.at(-1)).toMatchObject({ year: 2035, strength: '강', basis: '세운 을묘: 지지 묘 천을귀인 / 대운 을묘: 지지 묘 천을귀인' });
  expect(strong.value.luck).toEqual([expect.objectContaining({ pillar: '을묘', basis: '대운 지지 묘 천을귀인' })]);
});

test('근거가 모자라면 지어내지 않고 실패한다', () => {
  const missing = expect.objectContaining({ code: 'CONCEPT_RULE_INPUT' });
  expect(() => nobleTypeRule({ facts: facts().filter((row) => row.id !== 'nobleStars') })).toThrow(missing);
  expect(() => nobleTypeRule({ facts: facts().filter((row) => row.id !== 'dayPillar') })).toThrow(missing);
  expect(() => windows({ timing: [] })).toThrow(missing);
  expect(() => windows({ input: {} })).toThrow(missing);
});
