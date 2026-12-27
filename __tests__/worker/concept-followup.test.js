/** @jest-environment node */
import { jest } from '@jest/globals';
import { conceptFollowupRoute } from '../../worker/lib/concept-consult/followup.js';
import { conceptQuestionSafety } from '../../worker/lib/concept-consult/question-safety.js';

// 컨셉 상담 후속 질문 — 저장소·결제 재검증·생성은 주입한 모형을 쓴다. 실제 LLM·DB 는 쓰지 않는다.
const owner = '64b7f2a1c3d4e5f601234567';
const resultId = 'paid-narrative:concept-test-0001';
const featureKey = 'concept-test-saju';
const product = { id: 'test-saju', master: 'hanbi', tier: 'basic' };
const clone = (value) => structuredClone(value);
const get = (doc, key) => key.split('.').reduce((value, part) => value?.[part], doc);
const matches = (doc, filter) => Object.entries(filter).every(([key, value]) => {
  const actual = get(doc, key);
  if (value && typeof value === 'object' && '$exists' in value) return (actual !== undefined) === value.$exists;
  if (value && typeof value === 'object' && '$ne' in value) return actual !== value.$ne;
  return value === null ? actual == null : actual === value;
});
function patch(doc, fields) {
  for (const [key, value] of Object.entries(fields)) {
    const keys = key.split('.');
    const end = keys.pop();
    let target = doc;
    for (const part of keys) target = target[part] ??= {};
    target[end] = clone(value);
  }
}
function apply(doc, update) {
  patch(doc, update.$set || {});
  for (const [key, value] of Object.entries(update.$push || {})) patch(doc, { [key]: [...(get(doc, key) || []), value] });
}
let docs, generate, paidOk;
const find = (filter) => docs.find((doc) => matches(doc, filter)) || null;
const lean = (doc) => ({ lean: async () => (doc ? clone(doc) : null) });
const model = {
  findOne: (filter) => lean(find(filter)),
  findOneAndUpdate: (filter, update) => { const doc = find(filter); if (doc) apply(doc, update); return lean(doc); },
  updateOne: async (filter, update) => { const doc = find(filter); if (doc) apply(doc, update); return { modifiedCount: doc ? 1 : 0 }; },
};
const questionId = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const ask = (limit, body, id = resultId) => conceptFollowupRoute({}, owner, { product, featureKey, masterName: '서한비', limit, resultId: id, body },
  { model, run: (fn) => fn(), paid: async () => paidOk, generate });

beforeEach(() => {
  paidOk = true;
  generate = jest.fn(async (_env, _doc, question) => `${question}에 대한 답입니다.`);
  docs = [{
    userId: owner, featureKey, executionKey: resultId, status: 'success', premiumStatus: 'completed', refundStatus: 'none',
    metadata: { result: { schema: 'concept-result-v1' }, paidNarrative: { tasks: [], parts: {}, conceptEvidence: {} } },
  }];
});

test('후속 질문이 0회인 상품은 거부하고 생성하지 않는다', async () => {
  const response = await ask(0, { questionId: questionId(1), question: '올해 이직해도 될까요?' });
  expect(response.status).toBe(409);
  expect(await response.json()).toMatchObject({ ok: false, reason: 'FOLLOWUP_NOT_INCLUDED' });
  expect(generate).not.toHaveBeenCalled();
});

test('상한까지 답하고, 상한을 넘으면 409 다', async () => {
  const first = await ask(1, { questionId: questionId(1), question: '올해 이직해도 될까요?' });
  expect(first.status).toBe(200);
  expect(await first.json()).toMatchObject({ ok: true, limit: 1, pending: null, exchanges: [{ id: questionId(1), question: '올해 이직해도 될까요?', answer: '올해 이직해도 될까요?에 대한 답입니다.' }] });
  const second = await ask(1, { questionId: questionId(2), question: '그럼 내년은 어떤가요?' });
  expect(second.status).toBe(409);
  expect(await second.json()).toMatchObject({ ok: false, reason: 'LIMIT_REACHED' });
  expect(generate).toHaveBeenCalledTimes(1);
  expect(docs[0].metadata.conceptFollowup.answers).toHaveLength(1);
});

test('같은 질문을 다시 보내면 저장된 답을 주고 다시 생성하지 않는다', async () => {
  const body = { questionId: questionId(1), question: '올해 이직해도 될까요?' };
  await ask(2, body);
  const again = await ask(2, body);
  expect(again.status).toBe(200);
  expect((await again.json()).exchanges).toHaveLength(1);
  expect(generate).toHaveBeenCalledTimes(1);
});

test('환불·취소된 결과와 남의 결과에는 답하지 않는다', async () => {
  paidOk = false;
  expect((await ask(1, { questionId: questionId(1), question: '올해 이직해도 될까요?' })).status).toBe(404);
  paidOk = true;
  expect((await ask(1, { questionId: questionId(1), question: '올해 이직해도 될까요?' }, 'paid-narrative:someone-else')).status).toBe(404);
  expect(generate).not.toHaveBeenCalled();
});

test('위험이 보이는 질문에는 풀이 대신 안전 안내를 주고 횟수를 쓰지 않는다', async () => {
  const response = await ask(1, { questionId: questionId(1), question: '남자친구가 때리고 못 나가게 하는데 계속 만나도 될까요?' });
  expect(response.status).toBe(400);
  const data = await response.json();
  expect(data).toMatchObject({ ok: false, reason: 'QUESTION_SAFETY', exchanges: [], pending: null });
  expect(data.message).toMatch(/112|1366/);
  expect(generate).not.toHaveBeenCalled();
  expect((await ask(1, { questionId: questionId(2), question: '올해 이직해도 될까요?' })).status).toBe(200);
});

test.each([
  ['남편에게 맞았는데 이 결혼을 계속해야 할까요?', true],
  ['헤어지자고 하면 죽이겠다고 협박해요', true],
  ['회사를 때려치우고 새 일을 시작해도 될까요?', false],
  ['저에게 맞는 사람은 어떤 사람인가요?', false],
  ['멍때리는 시간이 늘었는데 괜찮을까요?', false],
])('관계 폭력·통제만 가려낸다: %s', (question, danger) => {
  expect(Boolean(conceptQuestionSafety(question))).toBe(danger);
});

test('마스터 말투 원문을 답 생성에 넘긴다', async () => {
  await conceptFollowupRoute({}, owner, { product, featureKey, masterName: '네오', persona: '네오 원문', limit: 1, resultId, body: { questionId: questionId(1), question: '올해 이직해도 될까요?' } },
    { model, run: (fn) => fn(), paid: async () => true, generate });
  expect(generate.mock.calls[0][3]).toMatchObject({ masterName: '네오', persona: '네오 원문' });
});

test('생성이 실패하면 횟수를 쓰지 않고 같은 질문으로 다시 시도할 수 있다', async () => {
  const body = { questionId: questionId(1), question: '올해 이직해도 될까요?' };
  generate.mockRejectedValueOnce(Error('provider'));
  const failed = await ask(1, body);
  expect(failed.status).toBe(503);
  expect(await failed.json()).toMatchObject({ ok: false, retryable: true, pending: { id: questionId(1), state: 'retryable' } });
  expect(docs[0].metadata.conceptFollowup.answers || []).toHaveLength(0);
  const retried = await ask(1, body);
  expect(retried.status).toBe(200);
  expect((await retried.json()).exchanges).toHaveLength(1);
});
