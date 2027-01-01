/** @jest-environment node */
import { buildSajuCharmEvidence, solarTermMonthPillars } from '../../worker/lib/concept-consult/evidence/saju-charm.js';
import { CONCEPT_EVIDENCE_SCHEMA, CONCEPT_SAJU_EVIDENCE_FIELDS, buildSajuConceptEvidence } from '../../worker/lib/concept-consult/evidence/saju.js';

// 컨셉 상담 사주 근거 추출기 — 어댑터 결과를 읽기만 한다. 엔진·LLM·DB 는 쓰지 않는다.
const product = { id: 'test-saju', chapters: [{ id: 'c1', evidence: ['dayMaster', 'dayPillar'] }] };
const input = (patch = {}) => ({ birthDate: '1990-05-17', birthTime: '08:30', hasBirthTime: true, calendarType: 'solar', gender: 'female', targetDate: '2026-12-23', ...patch });
const adapter = (patch = {}) => ({
  source: 'saju-natal',
  dayMaster: '경금',
  pillars: { year: '경오', month: { ganji: '신사' }, day: '경진', hour: '경진' },
  fiveElementsSummary: '금 3, 토 2, 화 2, 목 0, 수 0',
  tenGodsSummary: '비견이 가장 많습니다.',
  seasonSummary: '사월 초여름에 태어났습니다.',
  relationSummary: '일반 문구',
  currentFlow: '병오 대운이 흐르는 시기입니다.',
  evidence: ['saju.dayMaster', 'saju.fiveElements', 'saju.tenGods', 'saju.season'],
  ...patch,
});
const build = (overrides = {}) => buildSajuConceptEvidence({ product, input: input(), adapterResult: adapter(), ...overrides });
const ids = (list) => list.map((item) => item.id);

test('고정 입력에서 근거 묶음을 만든다', () => {
  const evidence = build();
  expect(evidence).toMatchObject({ schema: CONCEPT_EVIDENCE_SCHEMA, product: 'test-saju', unknown: [], derived: [], lifeHistory: null });
  // 어댑터가 계산 표시를 붙이지 않은 요약(relation)은 근거가 아니다.
  expect(ids(evidence.facts)).toEqual(['dayMaster', 'yearPillar', 'monthPillar', 'dayPillar', 'hourPillar', 'elementBalance', 'tenGods', 'season', 'dohwa', 'hongyeom']);
  expect(evidence.facts[0]).toEqual({ id: 'dayMaster', label: '일간', value: '경금', plain: expect.stringContaining('강철의 기운을 타고난 사람'), source: 'saju.dayMaster' });
  expect(evidence.facts.find((fact) => fact.id === 'monthPillar').value).toBe('신사');
  expect(evidence.timing[0]).toEqual({ id: 'luckFlow', value: '병오 대운이 흐르는 시기입니다.', from: ['saju.currentFlow'] });
  expect(ids(evidence.timing)).toEqual(['luckFlow', 'monthLuck']);
  for (const id of [...ids(evidence.facts), ...ids(evidence.timing)]) expect(CONCEPT_SAJU_EVIDENCE_FIELDS).toContain(id);
  expect(evidence.inputDigest).toEqual(expect.any(String));
  expect(evidence.engineDigest).toEqual(expect.any(String));
});

test('태어난 시간을 모르면 시주를 내지 않고 unknown 에 적는다', () => {
  const byInput = build({ input: input({ birthTime: '', hasBirthTime: false }), adapterResult: adapter({ pillars: { year: '경오', month: '신사', day: '경진', hour: null } }) });
  expect(byInput.unknown).toEqual(['birthTime']);
  expect(ids(byInput.facts)).not.toContain('hourPillar');
  // 어댑터가 시간 모름으로 표시하면 시주 값이 있어도 쓰지 않는다.
  const byFlag = build({ adapterResult: adapter({ evidence: ['saju.dayMaster', 'saju.birth_time_unknown'] }) });
  expect(byFlag.unknown).toEqual(['birthTime']);
  expect(ids(byFlag.facts)).not.toContain('hourPillar');
});

test('같은 입력은 같은 결과를 낸다', () => {
  expect(build()).toEqual(build());
  expect(build({ input: input({ birthDate: '1990-05-18' }) }).inputDigest).not.toBe(build().inputDigest);
});

test('기준일이 없거나 일반 문구인 흐름은 시점 근거가 아니다', () => {
  // 기준일도 year 도 없으면 월운도 내지 않는다(현재 시각을 읽지 않는다).
  expect(build({ input: input({ targetDate: undefined }) }).timing).toEqual([]);
  expect(ids(build({ adapterResult: adapter({ currentFlow: '일과 관계에 에너지를 나누어 쓰는 흐름입니다.' }) }).timing)).toEqual(['monthLuck']);
});

test('판정 규칙은 등록된 것만 쓰고, 없으면 멈춘다', () => {
  const ruled = { id: 'test-saju', chapters: [{ id: 'c1', evidence: ['dayMaster', 'strength'], rule: 'strength' }] };
  expect(() => build({ product: ruled })).toThrow(expect.objectContaining({ code: 'CONCEPT_EVIDENCE_INVALID' }));
  expect(() => build({ product: ruled, rules: { strength: () => null } })).toThrow(expect.objectContaining({ code: 'CONCEPT_EVIDENCE_INVALID' }));
  const rules = { strength: ({ facts }) => ({ id: 'strength', version: 2, value: facts.length > 5 ? '강' : '약', from: ['dayMaster'] }) };
  expect(build({ product: ruled, rules }).derived).toEqual([{ id: 'strength', rule: 'strength@2', value: '강', from: ['dayMaster'] }]);
});

// ── 도화·홍염·월운(saju-charm.js). 기대값은 조견표로 손 검산한다.
const charm = (pillars, extra = {}) => buildSajuCharmEvidence({ pillars, ...extra });
const fact = (out, id) => out.facts.find((item) => item.id === id);

test('도화: 연지·일지의 삼합 도화 글자가 놓인 기둥을 낸다', () => {
  // 인오술→묘: 연지 오 → 묘가 월지에. (일지 자는 신자진→유, 원국에 없음)
  expect(fact(charm({ year: '병오', month: '신묘', day: '갑자', hour: '갑술' }), 'dohwa')).toMatchObject({
    label: '도화', value: '월지 묘', source: 'saju.shinsal.dohwa',
    detail: { found: [{ pillar: '월지', branch: '묘', basis: ['연지'] }], bases: [{ basis: '연지', branch: '오', group: '인오술', dohwa: '묘' }, { basis: '일지', branch: '자', group: '신자진', dohwa: '유' }] },
  });
  // 신자진→유: 연지 신 → 유가 월지에. (일지 인은 인오술→묘, 없음)
  expect(fact(charm({ year: '임신', month: '기유', day: '병인', hour: '무술' }), 'dohwa').detail.found).toEqual([{ pillar: '월지', branch: '유', basis: ['연지'] }]);
  // 사유축→오: 연지 유·일지 축 둘 다 오를 가리킨다. 오가 월지에.
  expect(fact(charm({ year: '계유', month: '무오', day: '정축', hour: '경자' }), 'dohwa').detail.found).toEqual([{ pillar: '월지', branch: '오', basis: ['연지', '일지'] }]);
  // 해묘미→자: 일지 미 → 자가 시지에. (연지 인은 인오술→묘, 없음)
  expect(fact(charm({ year: '갑인', month: '병인', day: '기미', hour: '갑자' }), 'dohwa')).toMatchObject({ value: '시지 자', detail: { found: [{ pillar: '시지', branch: '자', basis: ['일지'] }] } });
});

test('도화·홍염이 없으면 없음으로 내고, 시간을 모르면 시지를 보지 않는다', () => {
  // 경오·신사·경진·경진: 도화는 묘(연지 오)·유(일지 진), 홍염은 술(일간 경). 지지 오·사·진·진 어디에도 없다.
  const none = charm({ year: '경오', month: '신사', day: '경진', hour: '경진' });
  expect(fact(none, 'dohwa')).toMatchObject({ value: '없음', detail: { found: [] } });
  expect(fact(none, 'hongyeom')).toMatchObject({ value: '없음', detail: { found: [], dayStem: '경', branch: '술' } });
  expect(none.timing).toEqual([]);
  // 위 해묘미 사주에서 시간을 모르면 시지 자를 쓰지 않는다.
  const unknown = charm({ year: '갑인', month: '병인', day: '기미', hour: '갑자' }, { timeKnown: false });
  expect(fact(unknown, 'dohwa').value).toBe('없음');
  expect(fact(unknown, 'dohwa').plain).toContain('시지는 보지 않았습니다');
  // 읽을 수 없는 명식은 아무것도 내지 않는다(없음도 지어내지 않는다).
  expect(charm({ year: '경오' })).toEqual({ facts: [], timing: [] });
});

test('홍염: 일간 열 글자 전수(레포 정본 표)', () => {
  // 甲午·乙午·丙寅·丁未·戊辰·己辰·庚戌·辛酉·壬子·癸申. 홍염 글자를 월지에만 둔다(연지·일지·시지 해는 어느 일간의 홍염도 아니다).
  const table = { 갑: '오', 을: '오', 병: '인', 정: '미', 무: '진', 기: '진', 경: '술', 신: '유', 임: '자', 계: '신' };
  for (const [stem, branch] of Object.entries(table)) {
    const out = fact(charm({ year: '갑해', month: `갑${branch}`, day: `${stem}해`, hour: '갑해' }), 'hongyeom');
    expect(out).toMatchObject({ label: '홍염', value: `월지 ${branch}`, source: 'saju.shinsal.hongyeom', detail: { dayStem: stem, branch } });
  }
});

test('월운: 고정 연도의 절기 월건과 도화·홍염·식상·재성 표시', () => {
  // 2027 정미년. 오호둔: 정·임년 인월은 임인 → 묘월 계묘 … 자월 임자. 입춘 전 소한 달은 병오년 축월 = 신축.
  const months = solarTermMonthPillars([2027]);
  expect(months.map((row) => row.stem + row.branch).join(' ')).toBe('辛丑 壬寅 癸卯 甲辰 乙巳 丙午 丁未 戊申 己酉 庚戌 辛亥 壬子');
  expect(months[1]).toMatchObject({ month: '2027-02', term: '입춘', from: '2027-02-04', until: '2027-03-06' });
  expect(solarTermMonthPillars([1000])).toBeNull();

  // 경오·신사·경진·경진(일간 경): 도화 묘·유, 홍염 술. 2026~2027 24달.
  const luck = build().timing.find((item) => item.id === 'monthLuck');
  expect(luck).toMatchObject({ label: '월운', from: ['saju.monthPillars', 'saju.shinsal', 'saju.dayMaster'] });
  expect(luck.value).toHaveLength(24);
  expect(luck.value.filter((row) => row.dohwa).map((row) => `${row.month} ${row.pillar}`)).toEqual(['2026-03 신묘', '2026-09 정유', '2027-03 계묘', '2027-09 기유']);
  expect(luck.value.filter((row) => row.hongyeom).map((row) => `${row.month} ${row.pillar}`)).toEqual(['2026-10 무술', '2027-10 경술']);
  // 계묘월: 계는 경이 생하는 수(음양 다름) = 상관(식상), 묘 본기 을은 경이 극하는 목(음양 다름) = 정재(재성).
  expect(luck.value.find((row) => row.month === '2027-03')).toEqual({
    month: '2027-03', term: '경칩', from: '2027-03-06', until: '2027-04-05', pillar: '계묘',
    stemTenGod: '상관', branchTenGod: '정재', dohwa: true, hongyeom: false, output: true, wealth: true,
  });
  // 기준일 2026-12-23 이전에 끝난 달만 past. 대설 달(12-07~01-05)은 진행 중이다.
  expect(luck.value.filter((row) => row.past).map((row) => row.month).pop()).toBe('2026-11');
  // year 주입이 기준일보다 앞선다.
  expect(build({ year: 2027 }).timing.find((item) => item.id === 'monthLuck').value[0].month).toBe('2027-01');
});
