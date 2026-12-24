/** @jest-environment node */
import {
  ORACLE_VERDICT_RULE, ORACLE_VERDICT_VERSION, ORACLE_VERDICTS, oracleVerdictRule,
} from '../../worker/lib/concept-consult/rules/oracle-verdict.js';
import { buildEgyptEvidence } from '../../worker/lib/concept-consult/evidence/egypt.js';
import { finalizeConceptEvidence } from '../../worker/lib/concept-consult/evidence/compose.js';
import { EGYPT_DECK } from '../../lib/concept-consult/egypt-deck.mjs';
import { EGYPT_ORACLE_PRODUCT } from '../../lib/concept-consult/products/egypt-oracle.mjs';

// 신탁의 답 — 세 자리 카드의 기울기 합으로만 정한다. 나아감: 라·호루스·하토르·세크메트 / 머묾: 이시스·토트·바스테트·마아트 / 물러섬: 나머지.
const inputOf = (past, scale, door) => ({
  birthDate: '1990-06-15', calendarType: 'solar', question: '가게를 열어도 될까요?',
  cards: [{ position: 'past', id: past }, { position: 'scale', id: scale }, { position: 'door', id: door }],
});
const run = (...ids) => oracleVerdictRule({ facts: buildEgyptEvidence({ input: inputOf(...ids) }).facts });

test('같은 카드 세 장은 언제나 같은 답을 낸다', () => {
  expect(run('ra', 'thoth', 'set')).toEqual(run('ra', 'thoth', 'set'));
  expect(run('ra', 'thoth', 'set')).toMatchObject({ id: 'verdict', version: ORACLE_VERDICT_VERSION, from: ['cardPast', 'cardPresent', 'cardFuture'] });
});

test.each([
  ['간다', ['ra', 'horus', 'thoth'], 2],
  ['간다', ['hathor', 'sekhmet', 'set'], 1],
  ['조건을 채우고 간다', ['ra', 'thoth', 'set'], 0],
  ['조건을 채우고 간다', ['isis', 'bastet', 'maat'], 0],
  ['지금은 멈춘다', ['osiris', 'thoth', 'anubis'], -2],
  ['지금은 멈춘다', ['amun', 'set', 'ra'], -1],
])('%s: %j', (answer, ids, sum) => {
  const out = run(...ids);
  expect(out.value.answer).toBe(answer);
  expect(out.scores.sum).toBe(sum);
});

test('값에는 자리마다의 기울기와 장 수가 함께 실린다', () => {
  expect(run('ra', 'thoth', 'set').value).toEqual({
    answer: '조건을 채우고 간다', past: '나아감', scale: '머묾', door: '물러섬', basis: '나아감 1장 · 머묾 1장 · 물러섬 1장',
  });
});

// 덱의 기울기나 문턱을 바꾸면 이 분포가 달라진다 — 그때는 VERSION 을 올리고 숫자를 고친다.
test('열두 장에서 뽑는 모든 조합의 답 분포(초안 표 고정)', () => {
  const ids = EGYPT_DECK.map((card) => card.id);
  const tally = Object.fromEntries(ORACLE_VERDICTS.map((verdict) => [verdict.name, 0]));
  for (let a = 0; a < ids.length; a += 1) for (let b = a + 1; b < ids.length; b += 1) for (let c = b + 1; c < ids.length; c += 1) {
    tally[run(ids[a], ids[b], ids[c]).value.answer] += 1;
  }
  expect(tally).toEqual({ 간다: 76, '조건을 채우고 간다': 68, '지금은 멈춘다': 76 });
});

test('카드 근거가 모자라거나 기울기를 모르면 던진다', () => {
  const facts = buildEgyptEvidence({ input: inputOf('ra', 'thoth', 'set') }).facts;
  const rejects = (rows) => expect(() => oracleVerdictRule({ facts: rows })).toThrow(expect.objectContaining({ code: 'CONCEPT_RULE_INPUT' }));
  rejects(facts.filter((row) => row.id !== 'cardFuture'));
  rejects(facts.map((row) => (row.id === 'cardPast' ? { ...row, detail: { lean: 'sideways' } } : row)));
  rejects([]);
});

test('근거 묶음에 꽂으면 답이 derived 로 고정되고, 읽은 근거는 모두 상품의 장에 있다', () => {
  const input = inputOf('ra', 'horus', 'thoth');
  const evidence = finalizeConceptEvidence({
    product: EGYPT_ORACLE_PRODUCT, input, parts: [buildEgyptEvidence({ input })], rules: { [ORACLE_VERDICT_RULE]: oracleVerdictRule },
  });
  expect(evidence.derived).toEqual([expect.objectContaining({ id: 'verdict', rule: 'verdict@1', value: expect.objectContaining({ answer: '간다' }) })]);
  const cited = new Set(EGYPT_ORACLE_PRODUCT.chapters.flatMap((chapter) => chapter.evidence));
  expect(evidence.derived[0].from.every((id) => cited.has(id))).toBe(true);
});
