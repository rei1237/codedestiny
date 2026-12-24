/** @jest-environment node */
import {
  CONCEPT_EGYPT_FIELDS, EGYPT_QUESTION_MAX, buildEgyptEvidence, normalizeEgyptDraw,
} from '../../worker/lib/concept-consult/evidence/egypt.js';
import { EGYPT_DECK, EGYPT_GUARDIAN_BY_MONTH, EGYPT_POSITIONS } from '../../lib/concept-consult/egypt-deck.mjs';

// 이집트 신탁 근거 — 수호신은 생일에서, 카드는 사용자가 뽑은 그대로, 고민은 정리해서 싣는다.
const cards = [{ position: 'past', id: 'osiris' }, { position: 'scale', id: 'ra' }, { position: 'door', id: 'thoth' }];
const input = (patch = {}) => ({
  birthDate: '1990-06-15', calendarType: 'solar', targetDate: '2026-12-24', question: '이직 제안을 받아도 될까요?', cards, ...patch,
});
const factOf = (part, id) => part.facts.find((row) => row.id === id);

test('덱은 열두 장이고 생일 달마다 수호신이 하나씩 있다', () => {
  expect(new Set(EGYPT_DECK.map((card) => card.id)).size).toBe(12);
  expect([...EGYPT_GUARDIAN_BY_MONTH].sort()).toEqual(EGYPT_DECK.map((card) => card.id).sort());
  expect(EGYPT_POSITIONS.map((position) => position.name)).toEqual(['지나온 무게', '지금의 저울', '앞의 문']);
});

test('같은 입력은 언제나 같은 근거를 내고 필드 목록과 맞는다', () => {
  const part = buildEgyptEvidence({ input: input() });
  expect(part).toEqual(buildEgyptEvidence({ input: input() }));
  expect(part.facts.map((row) => row.id)).toEqual([...CONCEPT_EGYPT_FIELDS]);
  expect(part).toMatchObject({ engine: 'egypt', timing: [], unknown: [] });
});

test('수호신은 양력 생일의 달로 정하고 음력 생일은 양력으로 바꿔서 본다', () => {
  expect(factOf(buildEgyptEvidence({ input: input() }), 'guardianDeity')).toMatchObject({ label: '수호신', value: '라' });
  // 음력 1990-04-23 은 양력 1990-05-17 이다.
  const lunar = factOf(buildEgyptEvidence({ input: input({ birthDate: '1990-04-23', calendarType: 'lunar' }) }), 'guardianDeity');
  expect(lunar).toMatchObject({ value: '호루스', detail: { month: 5, solarDate: '1990-05-17' } });
});

test('뽑은 카드는 자리 이름으로 실리고 서버가 바꾸지 않는다', () => {
  const part = buildEgyptEvidence({ input: input({ cards: [cards[2], cards[0], cards[1]] }) });
  expect(factOf(part, 'cardPast')).toMatchObject({ label: '지나온 무게', value: '오시리스', detail: { cardId: 'osiris', lean: 'back' } });
  expect(factOf(part, 'cardPresent')).toMatchObject({ label: '지금의 저울', value: '라', detail: { cardId: 'ra', lean: 'forward' } });
  expect(factOf(part, 'cardFuture')).toMatchObject({ label: '앞의 문', value: '토트', detail: { cardId: 'thoth', lean: 'stay' } });
});

test.each([
  ['자리가 겹친다', [cards[0], { position: 'past', id: 'ra' }, cards[2]], 'position'],
  ['덱에 없는 카드다', [cards[0], { position: 'scale', id: 'zeus' }, cards[2]], 'unknown_card'],
  ['같은 카드를 두 번 뽑았다', [cards[0], { position: 'scale', id: 'osiris' }, cards[2]], 'duplicate_card'],
  ['세 장이 아니다', cards.slice(0, 2), 'cards_count'],
])('카드 검증 실패: %s', (_name, drawn, reason) => {
  expect(() => normalizeEgyptDraw(drawn)).toThrow(expect.objectContaining({ code: 'CONCEPT_INPUT_INVALID', status: 400, reason }));
  expect(() => buildEgyptEvidence({ input: input({ cards: drawn }) })).toThrow(expect.objectContaining({ reason }));
});

test('고민은 한 줄로 정리하고 길이를 자른다', () => {
  const long = `첫 줄\n\n둘째 줄\t${'가'.repeat(300)}`;
  const fact = factOf(buildEgyptEvidence({ input: input({ question: long }) }), 'question');
  expect(fact.value.startsWith('첫 줄 둘째 줄 가')).toBe(true);
  expect([...fact.value]).toHaveLength(EGYPT_QUESTION_MAX);
  expect(fact.detail).toEqual({ userText: true, truncated: true });
});

test('생일이나 고민이 틀리면 근거를 만들지 않는다', () => {
  const bad = (patch, reason) => expect(() => buildEgyptEvidence({ input: input(patch) }))
    .toThrow(expect.objectContaining({ code: 'CONCEPT_INPUT_INVALID', reason }));
  bad({ birthDate: '1990-02-30' }, 'birthDate');
  bad({ birthDate: '90-6-15' }, 'birthDate');
  bad({ question: ' \n ' }, 'question');
});

test('맛보기는 생일만으로 수호신 하나를 낸다', () => {
  const part = buildEgyptEvidence({ input: { birthDate: '1990-12-01' }, preview: true });
  expect(part.facts.map((row) => [row.id, row.value])).toEqual([['guardianDeity', '세트']]);
  expect(part.unknown).toEqual(['question', 'cardPast', 'cardPresent', 'cardFuture']);
});
