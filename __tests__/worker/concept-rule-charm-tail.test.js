import { charmTailRule, CHARM_TAIL_TYPES } from '../../worker/lib/concept-consult/rules/charm-tail.js';
import { buildSajuCharmEvidence, CONCEPT_SAJU_CHARM_FIELDS } from '../../worker/lib/concept-consult/evidence/saju-charm.js';
import { CONCEPT_SAJU_EVIDENCE_FIELDS } from '../../worker/lib/concept-consult/evidence/saju.js';
import { CONCEPT_SAJU_DEPTH_FIELDS } from '../../worker/lib/concept-consult/evidence/saju-depth.js';
import { buildConceptRegistry } from '../../lib/concept-consult/registry.mjs';
import { NINE_CHARM_PRODUCT } from '../../lib/concept-consult/products/nine-charm.mjs';
import { CONCEPT_RULES } from '../../worker/routes/concept-consult.js';

const factsOf = (pillars) => [
  ...Object.entries(pillars).filter(([, value]) => value).map(([key, value]) => ({ id: `${key}Pillar`, value })),
  ...buildSajuCharmEvidence({ pillars, timeKnown: Boolean(pillars.hour) }).facts,
];
const run = (pillars) => charmTailRule({ facts: factsOf(pillars) });

test('유형은 아홉 개이고 이름이 겹치지 않는다', () => {
  expect(CHARM_TAIL_TYPES).toHaveLength(9);
  expect(new Set(CHARM_TAIL_TYPES.map((type) => type.name)).size).toBe(9);
});

test('같은 명식은 언제나 같은 유형을 낸다', () => {
  const pillars = { year: '경오', month: '신사', day: '경진', hour: '경진' };
  expect(run(pillars)).toEqual(run(pillars));
  expect(run(pillars).id).toBe('charmTail');
});

test('도화가 일지와 월지에 있으면 눈길 꼬리가 주 유형이다', () => {
  // 연지 인(寅午戌) 기준 도화는 묘. 월지·일지가 묘.
  const out = run({ year: '갑인', month: '정묘', day: '계묘', hour: '무오' });
  expect(out.scores.dohwa).toBeGreaterThanOrEqual(6);
  expect(out.value.main).toBe('눈길 꼬리');
});

test('한 오행이 네 글자 이상이면 편중 점수가 붙고, 주·부 유형은 서로 다르다', () => {
  const out = run({ year: '경신', month: '신유', day: '경신', hour: '신유' });
  expect(out.scores.focus).toBe(7);
  expect(out.value.main).not.toBe(out.value.sub);
});

test('시간을 몰라도 세 기둥으로 판정하고, 기둥이 모자라면 던진다', () => {
  expect(run({ year: '경오', month: '신사', day: '경진', hour: null }).value.main).toBeTruthy();
  expect(() => charmTailRule({ facts: [{ id: 'dayPillar', value: '경진' }] })).toThrow(expect.objectContaining({ code: 'CONCEPT_RULE_INPUT' }));
});

test('상품 정의는 등록소 검증을 통과하고 규칙은 라우트에 등록돼 있다', () => {
  expect(CONCEPT_SAJU_CHARM_FIELDS.every((field) => CONCEPT_SAJU_EVIDENCE_FIELDS.includes(field))).toBe(true);
  expect(() => buildConceptRegistry([NINE_CHARM_PRODUCT], { evidenceFields: { saju: [...CONCEPT_SAJU_EVIDENCE_FIELDS, ...CONCEPT_SAJU_DEPTH_FIELDS] }, rules: Object.keys(CONCEPT_RULES) })).not.toThrow();
});
