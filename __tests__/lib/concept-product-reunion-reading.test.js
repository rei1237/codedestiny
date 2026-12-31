/** @jest-environment node */
import { validateConceptProduct } from '../../lib/concept-consult/registry.mjs';
import { chapterBudgets, followUpLimit, tierFor } from '../../lib/concept-consult/tiers.mjs';
import { REUNION_READING_PRODUCT } from '../../lib/concept-consult/products/reunion-reading.mjs';
import { CONCEPT_SAJU_EVIDENCE_FIELDS } from '../../worker/lib/concept-consult/evidence/saju.js';
import { CONCEPT_SAJU_DEPTH_FIELDS } from '../../worker/lib/concept-consult/evidence/saju-depth.js';
import { CONCEPT_SAJU_PAIR_FIELDS } from '../../worker/lib/concept-consult/evidence/saju-pair.js';
import { CONCEPT_SUKUYO_PAIR_FIELDS } from '../../worker/lib/concept-consult/evidence/sukuyo-pair.js';
import { REUNION_VERDICT_RULE, reunionVerdictRule } from '../../worker/lib/concept-consult/rules/reunion-verdict.js';
import { CONTACT_WINDOWS_RULE, contactWindowsRule } from '../../worker/lib/concept-consult/rules/contact-windows.js';

// 재회 판독 상품 정의 — 등록소 검증을 그대로 통과해야 한다(등록·결제 배선은 따로 한다).
const RULES = [REUNION_VERDICT_RULE, CONTACT_WINDOWS_RULE];
const options = {
  evidenceFields: { saju: [...CONCEPT_SAJU_EVIDENCE_FIELDS, ...CONCEPT_SAJU_PAIR_FIELDS, ...CONCEPT_SAJU_DEPTH_FIELDS], sukuyo: [...CONCEPT_SUKUYO_PAIR_FIELDS] },
  rules: RULES,
};
const used = new Set(REUNION_READING_PRODUCT.chapters.flatMap((chapter) => chapter.evidence));

test('정의가 등록소 검증을 오류 없이 통과한다', () => {
  expect(validateConceptProduct(REUNION_READING_PRODUCT, options)).toEqual([]);
});

test('아홉 장 · 엔진 둘이라 deep 단계이고 후속 질문은 단계 기본이다', () => {
  expect(REUNION_READING_PRODUCT.chapters).toHaveLength(9);
  expect(tierFor(REUNION_READING_PRODUCT)).toBe('deep');
  expect(REUNION_READING_PRODUCT.followUps).toBeNull();
  expect(followUpLimit(REUNION_READING_PRODUCT)).toBeGreaterThanOrEqual(1);
  expect(chapterBudgets(REUNION_READING_PRODUCT)).toHaveLength(9);
});

test('서한비가 맡고 나와 상대 두 사람의 생일을 받으며 타로는 쓰지 않는다', () => {
  expect(REUNION_READING_PRODUCT).toMatchObject({ id: 'reunion-reading', brand: 'ggulggul', master: 'hanbi', engines: ['saju', 'sukuyo'], inputs: ['me', 'partner'] });
  expect([...used].filter((id) => id.startsWith('card'))).toEqual([]);
});

test('판정 규칙은 한 장에 하나씩 걸리고 맛보기는 내 일간만 보여 준다', () => {
  expect(REUNION_READING_PRODUCT.chapters.filter((chapter) => chapter.rule).map((chapter) => chapter.rule)).toEqual(RULES);
  expect(REUNION_READING_PRODUCT.preview).toEqual({ facts: ['dayMaster'], chapters: 0 });
});

test('두 사람 근거와 판정 결과는 어느 장에서든 쓰이고, 규칙이 읽는 근거도 장에 들어 있다', () => {
  for (const id of [...CONCEPT_SAJU_PAIR_FIELDS, ...CONCEPT_SUKUYO_PAIR_FIELDS, ...RULES]) expect(used.has(id)).toBe(true);
  const sample = [
    { id: 'pairElementFit', detail: { relation: '생' } },
    { id: 'pairClash', detail: { day: { me: '유', partner: '미', relations: [] }, month: { relations: [] } } },
    { id: 'sukuyoRelation', detail: { relationType: '영친' } },
  ];
  const timing = [{ id: 'monthLuck', value: [{ month: '2027-01', pillar: '신축', from: '2027-01-05', until: '2027-02-04' }] }];
  const read = [...reunionVerdictRule({ facts: sample }).from, ...contactWindowsRule({ facts: sample, timing, input: { targetDate: '2026-12-24' } }).from];
  expect(read.filter((id) => !used.has(id))).toEqual([]);
});

test('문구 키는 concept.reunionReading 아래에만 둔다', () => {
  const keys = [REUNION_READING_PRODUCT.nameKey, REUNION_READING_PRODUCT.questionKey, REUNION_READING_PRODUCT.seo.titleKey,
    REUNION_READING_PRODUCT.seo.descriptionKey, ...REUNION_READING_PRODUCT.chapters.map((chapter) => chapter.titleKey)];
  expect(keys.every((key) => key.startsWith('concept.reunionReading.'))).toBe(true);
  expect(new Set(keys).size).toBe(keys.length);
});
