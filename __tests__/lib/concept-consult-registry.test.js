/** @jest-environment node */
import {
  CONCEPT_CONSULT_FLAG, buildConceptRegistry, conceptFeatureKey, getConceptProduct, isConceptConsultEnabled,
  listConceptProducts, validateConceptProduct,
} from '../../lib/concept-consult/registry.mjs';
import { CONCEPT_SAJU_EVIDENCE_FIELDS } from '../../worker/lib/concept-consult/evidence/saju.js';

// 컨셉 상담 등록소 — 상품 정의 검증은 fail-closed 다. 실제 상품은 아직 0개다.
const options = { evidenceFields: { saju: [...CONCEPT_SAJU_EVIDENCE_FIELDS] }, rules: [] };
const chapter = (index, patch = {}) => ({
  id: `c${index}`, titleKey: `concept.test.c${index}.title`, purpose: `${index}번째 장의 목적`, evidence: ['dayMaster', 'dayPillar'], ...patch,
});
const product = (patch = {}) => ({
  id: 'test-saju', brand: 'ggulggul', master: 'hanbi', nameKey: 'concept.test.name', questionKey: 'concept.test.question',
  engines: ['saju'], tier: 'bite', chapters: [1, 2, 3, 4].map((index) => chapter(index)),
  seo: { titleKey: 'concept.test.seo.title', descriptionKey: 'concept.test.seo.description' }, ...patch,
});
const errors = (patch) => validateConceptProduct(product(patch), options);

test('올바른 정의는 오류가 없다', () => {
  expect(errors()).toEqual([]);
});

test('근거가 1개인 장은 오류다', () => {
  expect(errors({ chapters: [chapter(1, { evidence: ['dayMaster'] }), chapter(2), chapter(3), chapter(4)] }).join('\n')).toContain('근거가 2개 미만');
});

test('추출기가 내지 않는 근거는 오류다', () => {
  expect(errors({ chapters: [chapter(1, { evidence: ['dayMaster', 'peachBlossom'] }), chapter(2), chapter(3), chapter(4)] }).join('\n')).toContain('peachBlossom');
});

test('장 수로 계산한 단계와 정의가 다르면 오류다', () => {
  expect(errors({ tier: 'basic' }).join('\n')).toContain('단계');
});

test('장 id 가 겹치면 오류다', () => {
  expect(errors({ chapters: [chapter(1), chapter(1), chapter(3), chapter(4)] }).join('\n')).toContain('겹친다');
});

test('등록되지 않은 판정 규칙은 오류다', () => {
  expect(errors({ chapters: [chapter(1, { rule: 'missingRule' }), chapter(2), chapter(3), chapter(4)] }).join('\n')).toContain('missingRule');
});

test('등록소는 잘못된 정의와 겹치는 상품 id 에 던진다', () => {
  expect(() => buildConceptRegistry([product({ tier: 'basic' })], options)).toThrow();
  expect(() => buildConceptRegistry([product(), product()], options)).toThrow('겹친다');
  expect(() => buildConceptRegistry([product()], options)).not.toThrow();
});

test('상품은 0개이고 플래그 기본값은 꺼짐이다', () => {
  expect(listConceptProducts()).toEqual([]);
  expect(getConceptProduct('test-saju')).toBeFalsy();
  expect(isConceptConsultEnabled({})).toBe(false);
  expect(isConceptConsultEnabled({ [CONCEPT_CONSULT_FLAG]: '1' })).toBe(true);
  expect(conceptFeatureKey('test-saju')).toBe('concept-test-saju');
});
