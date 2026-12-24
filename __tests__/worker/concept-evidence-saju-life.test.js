/** @jest-environment node */
import { buildSajuLifeEvidence, CONCEPT_SAJU_LIFE_FIELDS } from '../../worker/lib/concept-consult/evidence/saju-life.js';
import { CONCEPT_SAJU_EVIDENCE_FIELDS } from '../../worker/lib/concept-consult/evidence/saju.js';

// 컨셉 상담 사주 추가 근거(대운·세운·재성·식상·배우자 자리·배우자 별). 고정 명식: 1990-05-17 08:30 양력 여성, 일간 임(수).
const PILLARS = { year: '庚午', month: '辛巳', day: '壬午', hour: '甲辰' };
const BIRTH = { termClock: { year: 1990, month: 5, day: 17, hour: 8, minute: 30 }, civilYear: 1990 };
const build = (patch = {}) => buildSajuLifeEvidence({ pillars: PILLARS, timeKnown: true, gender: 'female', birth: BIRTH, targetDate: '2026-12-23', ...patch });
const row = (out, id) => [...out.facts, ...out.timing].find((item) => item.id === id);
const ids = (out) => [...out.facts, ...out.timing].map((item) => item.id);

test('여섯 근거를 내고 기존 사주 근거와 id 가 겹치지 않으며, 같은 입력은 같은 결과다', () => {
  expect(ids(build()).sort()).toEqual([...CONCEPT_SAJU_LIFE_FIELDS].sort());
  expect(CONCEPT_SAJU_LIFE_FIELDS.filter((id) => CONCEPT_SAJU_EVIDENCE_FIELDS.includes(id))).toEqual([]);
  expect(build()).toEqual(build());
});

test('재성·식상은 일간을 뺀 천간과 지지 본기에서 센다', () => {
  const out = build();
  expect(row(out, 'wealthStar').detail).toMatchObject({ element: '화', count: 3 });
  expect(row(out, 'wealthStar').detail.found.map((hit) => `${hit.pillar} ${hit.tenGod}`)).toEqual(['연지 정재', '월지 편재', '일지 정재']);
  expect(row(out, 'outputStar').value).toBe('1개 (시간 갑 식신)');
  // 시간을 모르면 시주를 세지 않는다.
  expect(row(build({ timeKnown: false }), 'outputStar')).toMatchObject({ value: '없음', detail: { count: 0 } });
});

test('배우자 자리는 일지 본기의 십성과 충·형·합을, 배우자 별은 성별에 맞는 별을 낸다', () => {
  const out = build();
  expect(row(out, 'spouseSeat').detail).toEqual({ branch: '오', element: '화', mainStem: '정', tenGod: '정재', group: '재성', punish: ['연지'] });
  expect(row(out, 'spouseStar').detail).toMatchObject({ gender: 'female', group: '관성', primary: '편관', count: 1 });
  expect(row(build({ gender: 'male' }), 'spouseStar').detail).toMatchObject({ group: '재성', primary: '정재', count: 3 });
});

test('대운은 정본 계산기의 칸을 읽고, 지난 대운은 내지 않는다', () => {
  const cycle = row(build(), 'luckCycle');
  expect(cycle.plain).toContain('역행');
  expect(cycle.value.map((item) => item.pillar)).toEqual(['정축', '병자', '을해', '갑술']);
  expect(cycle.value[0]).toMatchObject({ startYear: 2024, endYear: 2033, startAge: 35, current: true, stemGroup: '재성', branchGroup: '관성' });
  expect(cycle.value[1]).toMatchObject({ clash: ['연지', '일지'], combine: [{ with: '시지', kind: '반합' }] });
  // 절기 시계 대신 생년월일을 넘겨도 같은 대운이다.
  expect(build({ birth: { birthDate: '1990-05-17', birthTime: '08:30', calendarType: 'solar' } })).toEqual(build());
});

test('세운은 입춘에 바뀌고, 기준일에 이미 지난 해는 내지 않는다', () => {
  const flow = row(build(), 'yearFlow').value;
  expect(flow).toHaveLength(10);
  expect(flow[0]).toMatchObject({ year: 2026, from: '2026-02-04', until: '2027-02-04', scope: '올해', pillar: '병오', stemTenGod: '편재', luck: '정축' });
  expect(flow[1]).toMatchObject({ year: 2027, scope: '앞으로 3년', combine: [{ with: '연지', kind: '육합' }, { with: '일지', kind: '육합' }] });
  expect(flow[4].scope).toBe('그 뒤');
  // 입춘 전인 1월은 아직 병오년이고, 입춘이 지나면 정미년부터 낸다.
  expect(row(build({ targetDate: '2027-01-10' }), 'yearFlow').value[0].year).toBe(2026);
  expect(row(build({ targetDate: '2027-02-04' }), 'yearFlow').value[0]).toMatchObject({ year: 2027, pillar: '정미', scope: '올해' });
});

test('모르는 것은 채우지 않는다 — 시간·성별·기준일·남의 출생 정보', () => {
  expect(ids(build({ timeKnown: false }))).toEqual(['wealthStar', 'outputStar', 'spouseSeat', 'spouseStar', 'yearFlow']);
  expect(ids(build({ gender: undefined }))).toEqual(['wealthStar', 'outputStar', 'spouseSeat', 'yearFlow']);
  expect(build({ targetDate: undefined }).timing).toEqual([]);
  // 출생 정보의 월주가 명식과 다르면 대운을 내지 않는다.
  expect(ids(build({ birth: { termClock: { ...BIRTH.termClock, year: 1991 }, civilYear: 1991 } }))).not.toContain('luckCycle');
  expect(buildSajuLifeEvidence({ pillars: { year: '경오' }, targetDate: '2026-12-23' })).toEqual({ facts: [], timing: [] });
});
