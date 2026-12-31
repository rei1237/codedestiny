/** @jest-environment node */
// 컨셉 상담 조립기와 시드 배선 — 실제 명식·자미 엔진으로 돌고, 숙요만 고정 본명숙을 주입한다(LLM·DB·결제 없음).
import { jest } from '@jest/globals';
import { CONCEPT_RULES, seedConceptConsult } from '../../worker/routes/concept-consult.js';
import { CONCEPT_EVIDENCE_FIELDS, buildConceptPreviewFacts } from '../../worker/lib/concept-consult/evidence/index.js';
import { buildSajuConceptEvidence } from '../../worker/lib/concept-consult/evidence/saju.js';
import { buildSajuAdapter } from '../../worker/lib/guardian-fortune/adapters/saju.js';
import { CONCEPT_ENGINES, validateConceptProduct } from '../../lib/concept-consult/registry.mjs';
import { NINE_CHARM_PRODUCT } from '../../lib/concept-consult/products/nine-charm.mjs';
import { EGYPT_ORACLE_PRODUCT } from '../../lib/concept-consult/products/egypt-oracle.mjs';
import { MONEY_BOWL_PRODUCT } from '../../lib/concept-consult/products/money-bowl.mjs';
import { MARRIAGE_SECRET_PRODUCT } from '../../lib/concept-consult/products/marriage-secret.mjs';
import { REUNION_READING_PRODUCT } from '../../lib/concept-consult/products/reunion-reading.mjs';
import { SAJU_TIER_PRODUCT } from '../../lib/concept-consult/products/saju-tier.mjs';
import { CRUSH_READING_PRODUCT } from '../../lib/concept-consult/products/crush-reading.mjs';
import { SLUMP_READING_PRODUCT } from '../../lib/concept-consult/products/slump-reading.mjs';
import { NOBLE_AND_FOE_PRODUCT } from '../../lib/concept-consult/products/noble-and-foe.mjs';
import { EGYPT_DECK, EGYPT_POSITIONS } from '../../lib/concept-consult/egypt-deck.mjs';

// 네오 원문은 TypeScript 파일이라 jest 가 읽지 못한다. 라우트가 부를 때 불러오므로 여기서 바꿔 둔다.
jest.unstable_mockModule('../../worker/yeongnyangi/prompts/persona/neo.ts', () => ({ persona: '네오 원문' }));
const today = '2026-12-24';
const profile = { birthDate: '1990-05-17', birthTime: '08:30', calendarType: 'solar', gender: 'female' };
const partner = { birthDate: '1988-11-02', calendarType: 'solar' };
const cards = EGYPT_POSITIONS.map((position, index) => ({ position: position.id, id: EGYPT_DECK[index * 4].id }));
const question = '지금 회사를 그만두고 새 일을 시작해도 될까요?';
const mansion = (index, nameKo, nameHan) => ({ index, nameKo, nameHan, keywords: ['끈기'], strengths: [], shadows: [] });
const loaders = { sukuyo: async () => ({ me: mansion(3, '방수', '房'), partner: mansion(12, '벽수', '壁'), mansionRule: null, source: 'sukuyo-natal:test' }) };
const CASES = [
  [NINE_CHARM_PRODUCT, { profile }],
  [EGYPT_ORACLE_PRODUCT, { profile, question, cards }],
  [MONEY_BOWL_PRODUCT, { profile }],
  [MARRIAGE_SECRET_PRODUCT, { profile }],
  [REUNION_READING_PRODUCT, { profile, partner }],
  [SAJU_TIER_PRODUCT, { profile }],
  [CRUSH_READING_PRODUCT, { profile, partner }],
  [SLUMP_READING_PRODUCT, { profile, partner }],
  [NOBLE_AND_FOE_PRODUCT, { profile }],
];
const seed = (product, body) => seedConceptConsult(product, body, { today, loaders });

test('등록소 엔진 목록과 조립기의 추출기 목록이 같고, 모든 정의가 검증을 통과한다', () => {
  expect(Object.keys(CONCEPT_EVIDENCE_FIELDS).sort()).toEqual([...CONCEPT_ENGINES].sort());
  for (const [product] of CASES) {
    expect(validateConceptProduct(product, { evidenceFields: CONCEPT_EVIDENCE_FIELDS, rules: Object.keys(CONCEPT_RULES) })).toEqual([]);
  }
});

test.each(CASES.map(([product, body]) => [product.id, product, body]))('%s: 장이 가리키는 근거와 규칙 결과가 묶음에 모두 있다', async (_id, product, body) => {
  const seeded = await seed(product, body);
  const evidence = seeded.conceptEvidence;
  const ids = new Set([...evidence.facts, ...evidence.derived, ...evidence.timing].map((row) => row.id));
  for (const chapter of product.chapters) for (const id of chapter.evidence) expect([chapter.id, id, ids.has(id)]).toEqual([chapter.id, id, true]);
  expect(evidence.derived.map((row) => row.id).sort()).toEqual(product.chapters.map((chapter) => chapter.rule).filter(Boolean).sort());
  expect(seeded.tasks.map((task) => task.id)).toEqual(product.chapters.map((chapter) => chapter.id));
  expect(await seed(product, body)).toEqual(seeded);
});

test('홀림 사주의 입력과 기본 근거는 조립기를 거쳐도 처음과 같고, 보강 근거 두 개만 더해진다', async () => {
  const seeded = await seed(NINE_CHARM_PRODUCT, { profile });
  expect(Object.keys(seeded.input)).toEqual(['birthDate', 'birthTime', 'hasBirthTime', 'calendarType', 'gender', 'birthPlace', 'isLeapMonth', 'targetDate']);
  const adapterResult = await buildSajuAdapter({ ...seeded.input, topic: 'daily' });
  const base = buildSajuConceptEvidence({ product: NINE_CHARM_PRODUCT, input: seeded.input, adapterResult, rules: CONCEPT_RULES });
  const added = ['dayPower', 'starPlaces'];
  const { facts, derived, timing, unknown } = seeded.conceptEvidence;
  expect(facts.filter((row) => added.includes(row.id)).map((row) => row.id)).toEqual(added);
  expect({ facts: facts.filter((row) => !added.includes(row.id)), derived, timing, unknown }).toEqual({ facts: base.facts, derived: base.derived, timing: base.timing, unknown: base.unknown });
  expect(seeded.tasks.some((task) => task.prompt.includes('question-fit-v1'))).toBe(false);
});

test('자미두수를 쓰는 상품은 태어난 시간이 없으면 결제 전에 400 으로 멈춘다', async () => {
  for (const product of [MONEY_BOWL_PRODUCT, MARRIAGE_SECRET_PRODUCT]) {
    await expect(seed(product, { profile: { ...profile, birthTime: '' } })).rejects.toMatchObject({ status: 400, payload: { code: 'PROFILE_INVALID' } });
  }
  // 사주만 쓰는 상품은 시간을 몰라도 진행한다.
  expect((await seed(NINE_CHARM_PRODUCT, { profile: { ...profile, birthTime: '' } })).conceptEvidence.unknown).toContain('birthTime');
});

test('재회 판독은 상대 생년월일이 없으면 멈추고, 상대 성별·시간은 없어도 된다', async () => {
  await expect(seed(REUNION_READING_PRODUCT, { profile })).rejects.toMatchObject({ status: 400, message: expect.stringContaining('상대'), payload: { code: 'PROFILE_INVALID' } });
  const seeded = await seed(REUNION_READING_PRODUCT, { profile, partner });
  expect(seeded.input.partner).toMatchObject({ birthDate: partner.birthDate, hasBirthTime: false, gender: '' });
  expect(seeded.conceptEvidence.unknown).toContain('partnerBirthTime');
});

test('이집트 신탁: 고민은 직답 장을 지목한 정합 계약으로 장마다 붙고, 빈 고민·모자란 카드·위기 신호는 결제 전에 멈춘다', async () => {
  const seeded = await seed(EGYPT_ORACLE_PRODUCT, { profile: { ...profile, gender: '' }, question, cards });
  expect(seeded.input.gender).toBe('');
  const owners = seeded.tasks.map((task) => JSON.parse(task.prompt.match(/<QUESTION_FIT_DATA>(.*?)<\/QUESTION_FIT_DATA>/s)[1]));
  expect(owners.every((data) => data.service === 'concept-consult' && data.question === question)).toBe(true);
  expect(seeded.tasks.filter((_task, index) => owners[index].owner === '이번 장').map((task) => task.id)).toEqual([EGYPT_ORACLE_PRODUCT.questionOwner]);
  await expect(seed(EGYPT_ORACLE_PRODUCT, { profile, question: ' ', cards })).rejects.toMatchObject({ status: 400, payload: { code: 'CONCEPT_INPUT_INVALID' } });
  await expect(seed(EGYPT_ORACLE_PRODUCT, { profile, question, cards: cards.slice(0, 2) })).rejects.toMatchObject({ status: 400, payload: { code: 'CONCEPT_INPUT_INVALID' } });
  await expect(seed(EGYPT_ORACLE_PRODUCT, { profile, question: '요즘 너무 힘들어서 죽고 싶어요', cards })).rejects.toMatchObject({ status: 400, payload: { code: 'CONCEPT_QUESTION_SAFETY' } });
});

test('맛보기는 고민·카드·상대 없이 정의가 고른 사실만 낸다', async () => {
  const input = { ...profile, hasBirthTime: true, targetDate: today };
  expect((await buildConceptPreviewFacts({ product: EGYPT_ORACLE_PRODUCT, input })).map((fact) => fact.id)).toEqual(['guardianDeity']);
  expect((await buildConceptPreviewFacts({ product: REUNION_READING_PRODUCT, input, loaders })).map((fact) => fact.id)).toEqual(['dayMaster']);
});
