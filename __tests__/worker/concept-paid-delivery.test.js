/** @jest-environment node */
import { jest } from '@jest/globals';

// 컨셉 상담 공통 라우트(paid-narrative 엔진) — 실제 LLM·DB·결제·사주 엔진은 쓰지 않는다.
// 틀 자체는 가짜 상품을 등록소 모형으로 주입해 보고, 마지막 테스트만 실제 등록 상품(nine-charm)으로 돈다.
let route, docs, provider, mode, accessCalls, products, flag, intents, proof, registered;
const owner = '64b7f2a1c3d4e5f601234567';
const clone = (value) => structuredClone(value);
const get = (doc, key) => key.split('.').reduce((value, part) => value?.[part], doc);
function matches(doc, filter) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === '$or') return value.some((item) => matches(doc, item));
    if (key === '$and') return value.every((item) => matches(doc, item));
    const actual = get(doc, key);
    if (value && typeof value === 'object' && !(value instanceof Date)) {
      if ('$exists' in value) return Boolean(actual !== undefined) === value.$exists;
      if ('$in' in value) return value.$in.includes(actual);
      if ('$ne' in value) return JSON.stringify(actual) !== JSON.stringify(value.$ne);
      if ('$gte' in value) return actual instanceof Date ? actual >= new Date(value.$gte) : actual >= value.$gte;
      if ('$lte' in value) return actual != null && new Date(actual) <= new Date(value.$lte);
      if ('$gt' in value) return new Date(actual) > new Date(value.$gt);
    }
    return value === null ? actual == null : JSON.stringify(actual) === JSON.stringify(value);
  });
}
function patch(doc, fields) {
  for (const [key, value] of Object.entries(fields)) {
    const keys = key.split('.');
    const end = keys.pop();
    let target = doc;
    for (const part of keys) target = target[part] ??= {};
    target[end] = clone(value);
  }
}
function query(value) {
  let max = Infinity;
  return {
    lean: async () => (value == null ? null : Array.isArray(value) ? value.slice(0, max).map(clone) : clone(value)),
    select() { return this; }, sort() { return this; }, limit(next) { max = next; return this; },
  };
}
const model = {
  findOne: (filter) => query(docs.find((doc) => matches(doc, filter)) || null),
  find: (filter) => query(docs.filter((doc) => matches(doc, filter))),
  findOneAndUpdate: (filter, update, options = {}) => {
    let doc = docs.find((item) => matches(item, filter));
    if (!doc && options.upsert) { doc = { ...clone(update.$setOnInsert), _id: 'record' }; docs.push(doc); }
    if (doc) patch(doc, update.$set || {});
    return query(doc || null);
  },
  updateOne: async (filter, update, options = {}) => {
    let doc = docs.find((item) => matches(item, filter));
    if (!doc && options.upsert) { doc = { ...clone(update.$setOnInsert), _id: `record-${docs.length + 1}` }; docs.push(doc); }
    if (doc) patch(doc, update.$set || {});
    return { modifiedCount: doc ? 1 : 0 };
  },
  exists: async (filter) => docs.some((doc) => matches(doc, filter)),
  countDocuments: async (filter) => docs.filter((doc) => matches(doc, filter)).length,
  deleteOne: async (filter) => { const index = docs.findIndex((doc) => matches(doc, filter)); if (index >= 0) docs.splice(index, 1); return { deletedCount: index >= 0 ? 1 : 0 }; },
};

const PRODUCT = {
  id: 'test-saju', brand: 'ggulggul', master: 'hanbi', nameKey: 'concept.test.name', questionKey: 'concept.test.question',
  engines: ['saju'], tier: 'bite',
  chapters: [1, 2, 3, 4].map((index) => ({ id: `c${index}`, titleKey: `concept.test.c${index}.title`, purpose: `${index}번째 장의 목적`, evidence: ['dayMaster', 'dayPillar'] })),
  seo: { titleKey: 'concept.test.seo.title', descriptionKey: 'concept.test.seo.description' },
};
const ADAPTER = {
  source: 'saju-natal', dayMaster: '경금', pillars: { year: '경오', month: '신사', day: '경진', hour: '경진' },
  fiveElementsSummary: '금 3, 토 2, 화 2', tenGodsSummary: '비견이 많습니다.', seasonSummary: '초여름에 태어났습니다.', relationSummary: '',
  currentFlow: '병오 대운이 흐르는 시기입니다.', evidence: ['saju.dayMaster', 'saju.fiveElements', 'saju.tenGods', 'saju.season'],
};

beforeAll(async () => {
  const db = await import('../../worker/lib/db.js');
  const auth = await import('../../worker/lib/auth.js');
  const models = await import('../../worker/lib/models.js');
  const registry = await import('../../lib/concept-consult/registry.mjs');
  flag = registry.CONCEPT_CONSULT_FLAG;
  registered = registry.listConceptProducts();
  jest.unstable_mockModule('../../worker/lib/db.js', () => ({ ...db, connectDb: async () => {}, withMongoRetry: async (_env, fn) => fn() }));
  jest.unstable_mockModule('../../worker/lib/auth.js', () => ({ ...auth, requireAuth: async () => ({ userId: owner }) }));
  jest.unstable_mockModule('../../worker/lib/access-control.js', () => ({
    requirePremiumReportAccess: async (_env, _owner, type, body) => { accessCalls.push({ type, body }); return { ok: mode !== 'denied', status: 402, matchedTransactionId: 'paid-tx-1' }; },
  }));
  jest.unstable_mockModule('../../worker/lib/models.js', () => ({
    ...models,
    ServiceExecutionTransaction: model,
    PaidExecutionRecord: { findOne: () => query(null) },
    Payment: { findOne: () => query(null) }, PointHistory: { findOne: () => query(null) }, MonthlyCreditLedger: { findOne: () => query(null) },
  }));
  jest.unstable_mockModule('../../worker/lib/gemini.js', () => ({ callGeminiText: (...args) => provider(...args) }));
  jest.unstable_mockModule('../../worker/lib/guardian-fortune/adapters/saju.js', () => ({ buildSajuAdapter: async () => clone(ADAPTER) }));
  jest.unstable_mockModule('../../lib/concept-consult/registry.mjs', () => ({
    ...registry,
    getConceptProduct: (id) => products.find((item) => item.id === id) || null,
    listConceptProducts: () => products,
  }));
  // 결제 증빙 조회(결제 확인)만 모형이다. 소비·차감은 하지 않는다.
  jest.unstable_mockModule('../../worker/lib/nakshatra-paid-access.js', () => ({ verifyPerUsePayment: async (_env, query) => ({ ...proof, query }) }));
  jest.unstable_mockModule('../../worker/lib/paid-result-revocation.js', () => ({ isPaidResultRevoked: async () => false, isStoredPaidResultRevoked: async () => false }));
  ({ handleConceptConsultRoutes: route } = await import('../../worker/routes/concept-consult.js'));
  intents = await import('../../worker/lib/paid-narrative-intent.js');
});

const profile = { birthDate: '1990-05-17', birthTime: '08:30', calendarType: 'solar', gender: 'female' };
const original = () => ({ profile, requestId: 'concept-request-0001', transactionId: 'paid-tx-1' });
const on = () => ({ [flag]: '1' });
const post = (payload, env = on(), id = 'test-saju') => route(new Request(`https://mock.test/api/concept-consult/${id}`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload),
}), env);
// 요청당 한 장이므로 완료될 때까지 재POST 한다(클라이언트가 하는 일).
async function drive() {
  let response = await post(original());
  for (let i = 0; i < 12 && response.status === 202; i += 1) response = await post({ resumeResultId: docs[0].executionKey });
  return response;
}
// 장마다 다른 문장으로 하한(800자)을 넘기고, 이 장의 근거 값 두 개(경금·경진)를 짚는다.
const chapterBody = (seed) => Array.from({ length: 14 }, (_, p) => Array.from({ length: 3 }, (__, s) => {
  const n = seed * 100 + p * 3 + s;
  return `일간 경금과 일주 경진을 놓고 보면 ${n}번 장면에서 마음이 먼저 단단해지고 그 뒤에 말이 따라옵니다.`;
}).join(' ')).join('\n\n');

beforeEach(() => {
  docs = []; mode = 'pass'; accessCalls = []; products = [PRODUCT]; proof = { proven: false };
  provider = jest.fn(async (_env, prompt, options) => {
    expect(options).toMatchObject({ taskType: 'concept-consult', fallbackToWorkersAI: false, responseMimeType: 'application/json', thinkingBudget: 0 });
    expect(prompt).toContain('경금');
    return { ok: true, provider: 'gemini', model: 'gemini-2.5-flash', text: JSON.stringify({ body: chapterBody(provider.mock.calls.length) }) };
  });
});

test('플래그가 꺼져 있으면 404 이고 아무것도 하지 않는다', async () => {
  expect((await post(original(), {})).status).toBe(404);
  expect((await post(original(), { [flag]: '0' })).status).toBe(404);
  expect(accessCalls).toHaveLength(0);
  expect(provider).not.toHaveBeenCalled();
  expect(docs).toHaveLength(0);
});

test('등록되지 않은 상품은 플래그가 켜져도 404 다', async () => {
  expect((await post(original(), on(), 'unknown-product')).status).toBe(404);
  products = [];
  expect((await post(original())).status).toBe(404);
  expect(accessCalls).toHaveLength(0);
  expect(provider).not.toHaveBeenCalled();
});

test('결제 확인이 실패하면 LLM 을 부르지 않고 기록도 남기지 않는다', async () => {
  mode = 'denied';
  const response = await post(original());
  expect(response.status).toBe(402);
  expect(accessCalls).toHaveLength(1);
  expect(accessCalls[0]).toMatchObject({ type: 'conceptConsult', body: { featureKey: 'concept-test-saju', reportType: 'conceptConsult' } });
  expect(provider).not.toHaveBeenCalled();
  expect(docs).toHaveLength(0);
});

test('입력이 틀리면 결제 확인 전에 멈춘다', async () => {
  const response = await post({ ...original(), profile: { ...profile, birthDate: '1990-13-40' } });
  expect(response.status).toBe(400);
  expect(accessCalls).toHaveLength(0);
  expect(provider).not.toHaveBeenCalled();
});

test('맛보기는 정의가 고른 사실만 돌려주고 결제 확인·LLM·저장이 없다', async () => {
  products = [{ ...PRODUCT, preview: { facts: ['dayMaster'], chapters: 0 } }];
  const response = await post({ profile }, on(), 'test-saju/preview');
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ok: true, facts: [{ id: 'dayMaster', label: '일간', value: '경금' }] });
  expect((await post({ profile }, {}, 'test-saju/preview')).status).toBe(404);
  expect(accessCalls).toHaveLength(0);
  expect(provider).not.toHaveBeenCalled();
  expect(docs).toHaveLength(0);
});

test('같은 requestId 로 두 번 요청해도 한 번만 생성한다', async () => {
  const first = await drive();
  expect(first.status).toBe(200);
  const result = await first.json();
  expect(result).toMatchObject({ ok: true, status: 'completed', schema: 'concept-result-v1', product: { id: 'test-saju', tier: 'bite' }, followUps: { limit: 0 } });
  expect(result.chapters.map((chapter) => chapter.id)).toEqual(['c1', 'c2', 'c3', 'c4']);
  for (const chapter of result.chapters) expect(chapter.body).toContain('경금');
  expect(result.evidence.facts.map((fact) => fact.id)).toContain('dayMaster');
  expect(provider).toHaveBeenCalledTimes(4);
  expect(docs).toHaveLength(1);

  const again = await post(original());
  expect(again.status).toBe(200);
  const replay = await again.json();
  expect(replay.resultId).toBe(result.resultId);
  expect(replay.chapters).toEqual(result.chapters);
  expect(provider).toHaveBeenCalledTimes(4);
  expect(docs).toHaveLength(1);
});

test('홀림 사주: 플래그가 켜진 요청만 결제 전 의도 → 결제 확인 → 장별 생성 → 저장까지 간다', async () => {
  products = registered;
  expect(products.map((item) => item.id)).toEqual(['nine-charm', 'money-bowl', 'marriage-secret', 'reunion-reading', 'egypt-oracle']);
  const featureKey = 'concept-nine-charm';
  const body = original();

  // 플래그 OFF: 결제 전 의도부터 받지 않는다(저장 0건).
  expect(await intents.registerPaidNarrativeIntent({}, { userId: owner, featureKey, body })).toMatchObject({ status: 400, body: { reason: 'INVALID_INPUT' } });
  expect(docs).toHaveLength(0);

  // 플래그 ON: 의도가 결제 대기로 저장되고, 결제 증빙이 없으면 승격되지 않는다.
  expect(await intents.registerPaidNarrativeIntent(on(), { userId: owner, featureKey, body })).toMatchObject({ status: 200, body: { ok: true, registered: true } });
  expect(docs).toHaveLength(1);
  expect(docs[0]).toMatchObject({ featureKey, status: 'awaiting_payment' });
  expect((await intents.promotePaidIntentForPurchase(on(), { userId: owner, featureKey, requestId: body.requestId })).outcome).toBe('unpaid');
  expect(provider).not.toHaveBeenCalled();

  // 결제 확인(모형 증빙) 뒤에만 실행 기록으로 승격된다.
  proof = { proven: true, source: 'payment', transactionId: 'paid-tx-1' };
  expect((await intents.promotePaidIntentForPurchase(on(), { userId: owner, featureKey, requestId: body.requestId })).outcome).toBe('promoted');
  expect(docs).toHaveLength(1);
  expect(docs[0]).toMatchObject({ featureKey, reportType: 'conceptConsult', status: 'pending' });
  const tasks = docs[0].metadata.paidNarrative.tasks;
  expect(tasks.map((task) => task.id)).toEqual(registered[0].chapters.map((chapter) => chapter.id));

  // 장별 생성(모형 LLM): 그 장의 근거 값을 본문에 짚는다.
  const values = [...docs[0].metadata.paidNarrative.conceptEvidence.facts, ...docs[0].metadata.paidNarrative.conceptEvidence.timing,
    ...docs[0].metadata.paidNarrative.conceptEvidence.derived].flatMap((item) => [item.label, typeof item.value === 'string' ? item.value : JSON.stringify(item.value)]).join(' ');
  provider = jest.fn(async () => ({ ok: true, provider: 'gemini', model: 'gemini-2.5-flash',
    text: JSON.stringify({ body: `${chapterBody(provider.mock.calls.length)}\n\n${values}` }) }));
  let response = await post({ resumeResultId: docs[0].executionKey }, on(), 'nine-charm');
  for (let i = 0; i < 20 && response.status === 202; i += 1) response = await post({ resumeResultId: docs[0].executionKey }, on(), 'nine-charm');
  expect(response.status).toBe(200);
  const result = await response.json();
  expect(result).toMatchObject({ ok: true, status: 'completed', schema: 'concept-result-v1', product: { id: 'nine-charm', tier: 'basic' }, followUps: { limit: 1 } });
  expect(result.chapters.map((chapter) => chapter.id)).toEqual(tasks.map((task) => task.id));
  expect(docs[0].metadata.paidNarrative.conceptIssues || {}).toEqual({});
  expect(provider).toHaveBeenCalledTimes(7);
  expect(docs).toHaveLength(1);
  expect(docs[0]).toMatchObject({ status: 'success', featureKey });
  // 플래그를 끄면 저장된 결과가 있어도 이 라우트는 닫힌다.
  expect((await post({ resumeResultId: docs[0].executionKey }, {}, 'nine-charm')).status).toBe(404);
});
