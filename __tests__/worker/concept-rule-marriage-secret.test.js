/** @jest-environment node */
import { spouseTypeRule, SPOUSE_TYPES } from '../../worker/lib/concept-consult/rules/spouse-type.js';
import { marriageWindowsRule } from '../../worker/lib/concept-consult/rules/marriage-windows.js';
import { marriageCautionYearsRule } from '../../worker/lib/concept-consult/rules/marriage-caution-years.js';
import { buildSajuLifeEvidence } from '../../worker/lib/concept-consult/evidence/saju-life.js';

// 결혼 비책 판정 규칙 셋. 고정 명식: 일간 임(수), 일지 오 — 여성의 배우자 별은 관성(토), 남성은 재성(화).
const PILLARS = { year: '경오', month: '신사', day: '임오', hour: '갑진' };
const BIRTH = { termClock: { year: 1990, month: 5, day: 17, hour: 8, minute: 30 }, civilYear: 1990 };
const TARGET = '2026-12-23';
const life = (patch = {}) => buildSajuLifeEvidence({ pillars: PILLARS, gender: 'female', birth: BIRTH, targetDate: TARGET, ...patch });
const spouse = (pillars) => spouseTypeRule({ facts: buildSajuLifeEvidence({ pillars }).facts });
const windows = (bundle, input = {}) => marriageWindowsRule({ ...bundle, input: { targetDate: TARGET, ...input } });
const yearsOf = (out) => out.value.years.map((row) => `${row.year} ${row.strength || row.kind}`);

test('배우자 유형은 일지 본기의 십성군으로 정하고, 같은 명식은 같은 유형이다', () => {
  expect(SPOUSE_TYPES).toHaveLength(5);
  expect(spouse(PILLARS)).toEqual(spouse(PILLARS));
  expect(spouse(PILLARS)).toMatchObject({ id: 'spouseType', version: 1, from: ['spouseSeat'] });
  expect(spouse(PILLARS).value).toEqual({ main: '생활력이 있는 사람', mainBasis: '일지 오의 본기 정이 정재(재성)', sub: '없음', subBasis: '' });
  const table = { 임자: '친구 같은 사람', 임인: '표현이 많은 사람', 임술: '기준이 분명한 사람', 임신: '돌봐 주는 사람' };
  for (const [day, name] of Object.entries(table)) expect(spouse({ ...PILLARS, day }).value.main).toBe(name);
});

test('일지가 충을 받을 때만 거리 두는 사람이 부 유형으로 붙는다', () => {
  // 고정 명식의 오오 자형은 충이 아니다. 연지·시지 자가 일지 오를 충하면 붙는다.
  expect(spouse({ year: '갑자', month: '병인', day: '임오', hour: '경자' }).value).toMatchObject({ sub: '거리 두는 사람', subBasis: '원국의 연지·시지가 일지를 충' });
  expect(() => spouseTypeRule({ facts: [] })).toThrow(expect.objectContaining({ code: 'CONCEPT_RULE_INPUT' }));
});

test('인연이 들어오는 해는 배우자 별이 오거나 일지와 합하는 해이고, 둘 다면 강이다', () => {
  const out = windows(life());
  expect(out).toEqual(windows(life()));
  expect(yearsOf(out)).toEqual(['2027 강', '2028 보통', '2029 보통', '2030 강', '2033 보통', '2034 보통']);
  expect(out.value.years[0].basis).toBe('세운 정미: 배우자 별 관성(지지 정관) + 지지가 일지와 육합');
  expect(out.value.luck.map((row) => row.pillar)).toEqual(['정축', '갑술']);
  expect(out.from).toEqual(['yearFlow', 'luckCycle', 'spouseStar']);
  // 남성은 재성이 배우자 별이다: 병오년은 별만(보통), 정미년은 별과 합이 함께(강).
  expect(yearsOf(windows(life({ gender: 'male' }))).slice(0, 2)).toEqual(['2026 보통', '2027 강']);
});

test('배우자 별 근거가 없으면 성별로 보고, 성별도 없으면 합만 본다. 지난 해는 내지 않는다', () => {
  const timing = life().timing;
  expect(yearsOf(windows({ facts: [], timing }, { gender: 'female' }))).toEqual(yearsOf(windows(life())));
  const blind = windows({ facts: [], timing });
  expect(yearsOf(blind)).toEqual(['2027 보통', '2030 보통', '2034 보통']);
  expect(blind.value.note).toBe('성별을 알 수 없어 일지와 합하는 해만 봤다');
  expect(yearsOf(windows(life(), { targetDate: '2028-03-01' }))[0]).toBe('2028 보통');
  expect(() => windows({ facts: [], timing: [] })).toThrow(expect.objectContaining({ code: 'CONCEPT_RULE_INPUT' }));
});

test('서두르면 안 되는 해는 세운 지지가 일지를 충하거나 형하는 해다', () => {
  const run = (timing, targetDate = TARGET) => marriageCautionYearsRule({ timing, input: { targetDate } });
  // 2026 병오: 오오 자형. 2032 임자: 자오충.
  expect(yearsOf(run(life().timing))).toEqual(['2026 형', '2032 충']);
  expect(run(life().timing)).toEqual(run(life().timing));
  expect(yearsOf(run(life().timing, '2027-03-01'))).toEqual(['2032 충']);
  const calm = [{ id: 'yearFlow', value: [{ year: 2027, until: '2028-02-04', pillar: '정미', clash: ['월지'] }] }];
  expect(run(calm).value).toEqual({ years: [], summary: '2027~2027년 사이에는 일지를 충하거나 형하는 해가 없다' });
  expect(() => run(life().timing, '')).toThrow(expect.objectContaining({ code: 'CONCEPT_RULE_INPUT' }));
});
