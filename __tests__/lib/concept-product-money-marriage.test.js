/** @jest-environment node */
import { validateConceptProduct } from '../../lib/concept-consult/registry.mjs';
import { tierFor } from '../../lib/concept-consult/tiers.mjs';
import { MONEY_BOWL_PRODUCT } from '../../lib/concept-consult/products/money-bowl.mjs';
import { MARRIAGE_SECRET_PRODUCT } from '../../lib/concept-consult/products/marriage-secret.mjs';
import { CONCEPT_SAJU_EVIDENCE_FIELDS } from '../../worker/lib/concept-consult/evidence/saju.js';
import { CONCEPT_SAJU_DEPTH_FIELDS } from '../../worker/lib/concept-consult/evidence/saju-depth.js';
import { buildSajuLifeEvidence, CONCEPT_SAJU_LIFE_FIELDS } from '../../worker/lib/concept-consult/evidence/saju-life.js';
import { buildZiweiEvidence, CONCEPT_ZIWEI_FIELDS, CONCEPT_ZIWEI_TRIAD_FIELDS } from '../../worker/lib/concept-consult/evidence/ziwei.js';
import { finalizeConceptEvidence } from '../../worker/lib/concept-consult/evidence/compose.js';
import { BOWL_TYPE_RULE, bowlTypeRule } from '../../worker/lib/concept-consult/rules/bowl-type.js';
import { WEALTH_WINDOWS_RULE, wealthWindowsRule } from '../../worker/lib/concept-consult/rules/wealth-windows.js';
import { WEALTH_CAUTION_YEARS_RULE, wealthCautionYearsRule } from '../../worker/lib/concept-consult/rules/wealth-caution-years.js';
import { SPOUSE_TYPE_RULE, spouseTypeRule } from '../../worker/lib/concept-consult/rules/spouse-type.js';
import { MARRIAGE_WINDOWS_RULE, marriageWindowsRule } from '../../worker/lib/concept-consult/rules/marriage-windows.js';
import { MARRIAGE_CAUTION_YEARS_RULE, marriageCautionYearsRule } from '../../worker/lib/concept-consult/rules/marriage-caution-years.js';

// 돈그릇 · 결혼 비책 상품 정의 — 등록소 검증을 그대로 통과해야 한다(등록·결제 배선은 따로 한다).
const RULES = {
  [BOWL_TYPE_RULE]: bowlTypeRule, [WEALTH_WINDOWS_RULE]: wealthWindowsRule, [WEALTH_CAUTION_YEARS_RULE]: wealthCautionYearsRule,
  [SPOUSE_TYPE_RULE]: spouseTypeRule, [MARRIAGE_WINDOWS_RULE]: marriageWindowsRule, [MARRIAGE_CAUTION_YEARS_RULE]: marriageCautionYearsRule,
};
const options = {
  evidenceFields: { saju: [...CONCEPT_SAJU_EVIDENCE_FIELDS, ...CONCEPT_SAJU_LIFE_FIELDS, ...CONCEPT_SAJU_DEPTH_FIELDS], ziwei: [...CONCEPT_ZIWEI_FIELDS, ...CONCEPT_ZIWEI_TRIAD_FIELDS] },
  rules: Object.keys(RULES),
};
const CASES = [
  [MONEY_BOWL_PRODUCT, { id: 'money-bowl', master: 'neo', tier: 'deep', chapters: 9, prefix: 'concept.moneyBowl.', rules: [BOWL_TYPE_RULE, WEALTH_WINDOWS_RULE, WEALTH_CAUTION_YEARS_RULE] }],
  [MARRIAGE_SECRET_PRODUCT, { id: 'marriage-secret', master: 'yeoni', tier: 'fine', chapters: 12, prefix: 'concept.marriageSecret.', rules: [SPOUSE_TYPE_RULE, MARRIAGE_WINDOWS_RULE, MARRIAGE_CAUTION_YEARS_RULE] }],
];
const input = { birthDate: '1990-05-17', birthTime: '08:30', gender: 'female', targetDate: '2026-12-23' };
const pillars = { year: '경오', month: '신사', day: '임오', hour: '갑진' };
const sajuPart = () => {
  const life = buildSajuLifeEvidence({ pillars, gender: input.gender, birth: { ...input, calendarType: 'solar' }, targetDate: input.targetDate });
  return { engine: 'saju', source: 'test', facts: [...Object.entries(pillars).map(([key, value]) => ({ id: `${key}Pillar`, value })), ...life.facts], timing: life.timing };
};

test.each(CASES)('%#. 정의가 등록소 검증을 오류 없이 통과하고 단계가 계산값과 같다', (product, expected) => {
  expect(validateConceptProduct(product, options)).toEqual([]);
  expect(product).toMatchObject({ id: expected.id, brand: 'ggulggul', master: expected.master, tier: expected.tier, engines: ['saju', 'ziwei'], followUps: null });
  expect(product.chapters).toHaveLength(expected.chapters);
  expect(tierFor(product)).toBe(product.tier);
  expect(product.preview).toEqual({ facts: ['dayMaster'], chapters: 0 });
});

test.each(CASES)('%#. 문구 키는 상품 이름 아래에만 두고 장 id 는 겹치지 않는다', (product, expected) => {
  const keys = [product.nameKey, product.questionKey, product.seo.titleKey, product.seo.descriptionKey, ...product.chapters.map((chapter) => chapter.titleKey)];
  expect(keys.every((key) => key.startsWith(expected.prefix))).toBe(true);
  expect(new Set(keys).size).toBe(keys.length);
  expect(new Set(product.chapters.map((chapter) => chapter.id)).size).toBe(product.chapters.length);
});

test.each(CASES)('%#. 판정 규칙은 장 하나에 하나씩 걸리고, 규칙이 읽은 근거는 어느 장에든 실려 있다', (product, expected) => {
  expect(product.chapters.filter((chapter) => chapter.rule).map((chapter) => chapter.rule)).toEqual(expected.rules);
  const evidence = finalizeConceptEvidence({ product, input, parts: [sajuPart(), { engine: 'ziwei', source: 'test', ...buildZiweiEvidence({ timeKnown: false }) }], rules: RULES });
  expect(evidence.derived.map((row) => row.id)).toEqual(expected.rules);
  expect(evidence.unknown).toEqual(['birthTime']);
  const used = new Set(product.chapters.flatMap((chapter) => chapter.evidence));
  for (const row of evidence.derived) for (const id of row.from) expect(used).toContain(id);
});
