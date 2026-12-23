/** @jest-environment node */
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
  expect(ids(evidence.facts)).toEqual(['dayMaster', 'yearPillar', 'monthPillar', 'dayPillar', 'hourPillar', 'elementBalance', 'tenGods', 'season']);
  expect(evidence.facts[0]).toEqual({ id: 'dayMaster', label: '일간', value: '경금', source: 'saju.dayMaster' });
  expect(evidence.facts.find((fact) => fact.id === 'monthPillar').value).toBe('신사');
  expect(evidence.timing).toEqual([{ id: 'luckFlow', value: '병오 대운이 흐르는 시기입니다.', from: ['saju.currentFlow'] }]);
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
  expect(build({ input: input({ targetDate: undefined }) }).timing).toEqual([]);
  expect(build({ adapterResult: adapter({ currentFlow: '일과 관계에 에너지를 나누어 쓰는 흐름입니다.' }) }).timing).toEqual([]);
});

test('판정 규칙은 등록된 것만 쓰고, 없으면 멈춘다', () => {
  const ruled = { id: 'test-saju', chapters: [{ id: 'c1', evidence: ['dayMaster', 'strength'], rule: 'strength' }] };
  expect(() => build({ product: ruled })).toThrow(expect.objectContaining({ code: 'CONCEPT_EVIDENCE_INVALID' }));
  expect(() => build({ product: ruled, rules: { strength: () => null } })).toThrow(expect.objectContaining({ code: 'CONCEPT_EVIDENCE_INVALID' }));
  const rules = { strength: ({ facts }) => ({ id: 'strength', version: 2, value: facts.length > 5 ? '강' : '약', from: ['dayMaster'] }) };
  expect(build({ product: ruled, rules }).derived).toEqual([{ id: 'strength', rule: 'strength@2', value: '강', from: ['dayMaster'] }]);
});
