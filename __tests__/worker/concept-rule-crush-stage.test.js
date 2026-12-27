/** @jest-environment node */
import {
  CRUSH_STAGE_RULE, CRUSH_STAGE_VERSION, CRUSH_STAGE_LINES, CRUSH_STAGES, crushPace, crushStageRule,
} from '../../worker/lib/concept-consult/rules/crush-stage.js';
import { CONCEPT_SAJU_PARTNER_FIELDS, buildSajuPartnerEvidence } from '../../worker/lib/concept-consult/evidence/saju-partner.js';

// 썸 판독 판정과 상대 명식 근거. 표는 정의서 docs/plans/concept-consult/03-products/crush-reading.md 3절 초안이다.
const facts = ({ element = '비화', day = [], month = [], show = 2, keep = 2, monthGroup = '비겁' } = {}) => [
  { id: 'pairElementFit', detail: { relation: element } },
  { id: 'pairClash', detail: { day: { relations: day }, month: { relations: month } } },
  { id: 'partnerPace', detail: { show, keep, monthGroup } },
];
const PACE = { quick: { show: 4, keep: 1 }, even: { show: 2, keep: 2 }, slow: { show: 1, keep: 4 } };
const me = { pillars: { year: '경오', month: { ganji: '신사' }, day: '임오', hour: '갑진' } };
const partner = { pillars: { year: '임신', month: '계해', day: '을유', hour: '병술' } };
const factOf = (part, id) => part.facts.find((row) => row.id === id);

test('같은 근거는 언제나 같은 판정을 낸다', () => {
  const out = crushStageRule({ facts: facts() });
  expect(out).toEqual(crushStageRule({ facts: facts() }));
  expect(out).toMatchObject({ id: CRUSH_STAGE_RULE, version: CRUSH_STAGE_VERSION, from: ['pairElementFit', 'pairClash', 'partnerPace'] });
  expect(out.value).toMatchObject({ stage: 'slow', label: '천천히 간다', fit: { level: 'mid' }, pace: { level: 'even', score: 0 } });
});

test.each([
  ['생', 'quick', 'approach'], ['생', 'even', 'approach'], ['생', 'slow', 'slow'],
  ['비화', 'quick', 'approach'], ['비화', 'even', 'slow'], ['비화', 'slow', 'wait'],
  ['극', 'quick', 'wait'], ['극', 'even', 'save'], ['극', 'slow', 'save'],
])('9칸 표: 일간 오행 %s · 상대 속도 %s → %s', (element, pace, stage) => {
  const { value } = crushStageRule({ facts: facts({ element, ...PACE[pace] }) });
  expect(value).toMatchObject({ stage, label: CRUSH_STAGES[stage], line: CRUSH_STAGE_LINES[stage] });
});

test('속도는 꺼내는 글자에서 담는 글자를 빼고 태어난 달을 한 번 더 센다', () => {
  const pace = (patch) => crushPace({ facts: facts(patch) });
  expect(pace({ show: 3, keep: 2 })).toMatchObject({ score: 1, level: 'even' });
  expect(pace({ show: 3, keep: 2, monthGroup: '식상' })).toMatchObject({ score: 2, level: 'quick' });
  expect(pace({ show: 2, keep: 3, monthGroup: '인성' })).toMatchObject({ score: -2, level: 'slow' });
});

test('판정 문장은 상대의 마음을 사실처럼 말하지 않는다', () => {
  for (const line of Object.values(CRUSH_STAGE_LINES)) expect(line).not.toMatch(/좋아한다|좋아하지|마음이 (있|없)|확률|%/);
});

test('근거가 모자라면 판정하지 않는다', () => {
  const thrown = expect.objectContaining({ code: 'CONCEPT_RULE_INPUT' });
  expect(() => crushStageRule({ facts: facts().slice(0, 2) })).toThrow(thrown);
  expect(() => crushStageRule({ facts: facts().slice(1) })).toThrow(thrown);
  expect(() => crushStageRule({ facts: [] })).toThrow(thrown);
});

test('상대 명식에서 배우자 자리·속도·오행·매력을 읽는다', () => {
  const part = buildSajuPartnerEvidence({ me, partner });
  expect(part).toEqual(buildSajuPartnerEvidence({ me, partner }));
  expect(part.facts.map((row) => row.id)).toEqual([...CONCEPT_SAJU_PARTNER_FIELDS]);
  // 을목 일간: 일지 유의 본기 신금은 편관, 임·계·해는 인성, 병·술은 식상과 재성, 신은 관성.
  expect(factOf(part, 'partnerSeat').detail).toEqual({ branch: '유', mainStem: '신', tenGod: '편관', group: '관성' });
  expect(factOf(part, 'partnerPace').detail).toEqual({ show: 2, keep: 5, monthGroup: '인성', counts: { 비겁: 0, 식상: 1, 재성: 1, 관성: 2, 인성: 3 } });
  expect(factOf(part, 'partnerElements').detail).toMatchObject({ strong: ['수'], missing: [], myElement: '수', myElementCount: 3 });
});

test('상대가 태어난 시간을 모르면 시주를 세지 않고 그 사실을 남긴다', () => {
  const part = buildSajuPartnerEvidence({ me, partner, partnerTimeKnown: false });
  expect(factOf(part, 'partnerPace').detail).toMatchObject({ show: 0, keep: 5 });
  expect(factOf(part, 'partnerPace').plain).toContain('태어난 시간을 몰라 시주는 세지 않았습니다');
  expect(factOf(part, 'partnerElements').detail.missing).toEqual(['화', '토']);
});

test('명식을 읽지 못하면 빈 묶음을 낸다', () => {
  expect(buildSajuPartnerEvidence({ me, partner: { pillars: {} } })).toEqual({ facts: [] });
  expect(buildSajuPartnerEvidence({})).toEqual({ facts: [] });
});
