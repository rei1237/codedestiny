/** @jest-environment node */
import { validateConceptProduct } from '../../lib/concept-consult/registry.mjs';
import { chapterBudgets, followUpLimit, tierFor } from '../../lib/concept-consult/tiers.mjs';
import { EGYPT_ORACLE_PRODUCT } from '../../lib/concept-consult/products/egypt-oracle.mjs';
import { CONCEPT_EGYPT_FIELDS } from '../../worker/lib/concept-consult/evidence/egypt.js';
import { ORACLE_VERDICT_RULE } from '../../worker/lib/concept-consult/rules/oracle-verdict.js';

// 이집트 신탁 상품 정의 — 등록소 검증을 그대로 통과해야 한다(등록·결제 배선은 따로 한다).
const options = { evidenceFields: { egypt: [...CONCEPT_EGYPT_FIELDS] }, rules: [ORACLE_VERDICT_RULE] };

test('정의가 등록소 검증을 오류 없이 통과한다', () => {
  expect(validateConceptProduct(EGYPT_ORACLE_PRODUCT, options)).toEqual([]);
});

test('여섯 장 · 엔진 하나라 basic 단계이고 후속 질문은 단계 기본이다', () => {
  expect(EGYPT_ORACLE_PRODUCT.chapters).toHaveLength(6);
  expect(tierFor(EGYPT_ORACLE_PRODUCT)).toBe('basic');
  expect(EGYPT_ORACLE_PRODUCT.followUps).toBeNull();
  expect(followUpLimit(EGYPT_ORACLE_PRODUCT)).toBe(1);
  expect(chapterBudgets(EGYPT_ORACLE_PRODUCT)).toHaveLength(6);
});

test('연이가 맡고 본인 생일 · 고민 · 카드를 받는다', () => {
  expect(EGYPT_ORACLE_PRODUCT).toMatchObject({ id: 'egypt-oracle', brand: 'ggulggul', master: 'yeoni', engines: ['egypt'], inputs: ['me', 'question', 'cards'] });
});

test('판정 규칙은 한 장에만 걸리고 맛보기는 수호신 하나만 보여 준다', () => {
  expect(EGYPT_ORACLE_PRODUCT.chapters.filter((chapter) => chapter.rule).map((chapter) => chapter.rule)).toEqual([ORACLE_VERDICT_RULE]);
  expect(EGYPT_ORACLE_PRODUCT.preview).toEqual({ facts: ['guardianDeity'], chapters: 0 });
});

test('장이 쓰는 근거는 추출기 필드나 판정 결과뿐이고, 추출기 필드는 어느 장에서든 한 번은 쓰인다', () => {
  const used = new Set(EGYPT_ORACLE_PRODUCT.chapters.flatMap((chapter) => chapter.evidence));
  expect([...used].sort()).toEqual([...CONCEPT_EGYPT_FIELDS, ORACLE_VERDICT_RULE].sort());
});

test('문구 키는 concept.egyptOracle 아래에만 둔다', () => {
  const keys = [EGYPT_ORACLE_PRODUCT.nameKey, EGYPT_ORACLE_PRODUCT.questionKey, EGYPT_ORACLE_PRODUCT.seo.titleKey,
    EGYPT_ORACLE_PRODUCT.seo.descriptionKey, ...EGYPT_ORACLE_PRODUCT.chapters.map((chapter) => chapter.titleKey)];
  expect(keys.every((key) => key.startsWith('concept.egyptOracle.'))).toBe(true);
  expect(new Set(keys).size).toBe(keys.length);
});
