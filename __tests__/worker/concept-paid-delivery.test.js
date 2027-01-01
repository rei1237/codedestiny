/** @jest-environment node */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { jest } from '@jest/globals';
import { EGYPT_DECK, EGYPT_POSITIONS } from '../../lib/concept-consult/egypt-deck.mjs';
import { conceptFeatureKey, conceptInputs, listConceptProducts } from '../../lib/concept-consult/registry.mjs';

// 컨셉 상담 공통 라우트(paid-narrative 엔진) — 실제 LLM·DB·결제·사주 엔진은 쓰지 않는다.
// 틀 자체는 가짜 상품을 등록소 모형으로 주입해 보고, 나머지는 실제 등록 상품으로 돈다.
let route, intentRoute, docs, serial, provider, mode, accessCalls, products, flag, intents, proof, registered;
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
    if (!doc && options.upsert) { doc = { ...clone(update.$setOnInsert), _id: `record-${++serial}` }; docs.push(doc); }
    if (doc) patch(doc, update.$set || {});
    return query(doc || null);
  },
  updateOne: async (filter, update, options = {}) => {
    let doc = docs.find((item) => matches(item, filter));
    if (!doc && options.upsert) { doc = { ...clone(update.$setOnInsert), _id: `record-${++serial}` }; docs.push(doc); }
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
  calculationMeta: { termClock: { year: 1990, month: 5, day: 17, hour: 8, minute: 30 }, civil: { year: 1990 } }, // 대운 계산에 쓰는 절기 시계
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
  jest.unstable_mockModule('../../worker/lib/auth.js', () => ({ ...auth, requireAuth: async () => ({ userId: owner }), getOptionalUserFromRequest: async () => ({ userId: owner }) }));
  jest.unstable_mockModule('../../worker/lib/security/index.js', () => ({ enforceSensitiveEndpointSecurity: async () => ({ ok: true }), enforceAiRouteSecurity: async () => ({ ok: true }) }));
  // jest 는 .ts 를 읽지 못하므로 네오 말투 원문은 파일에서 그대로 꺼내 넣는다.
  jest.unstable_mockModule('../../worker/yeongnyangi/prompts/persona/neo.ts', () => ({ persona: NEO_PERSONA }));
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
  ({ handlePaidNarrativeIntentRoutes: intentRoute } = await import('../../worker/routes/paid-narrative-intent.js'));
});

const profile = { birthDate: '1990-05-17', birthTime: '08:30', calendarType: 'solar', gender: 'female' };
const original = () => ({ profile, requestId: 'concept-request-0001', transactionId: 'paid-tx-1' });
const on = () => ({ [flag]: '1' });
const post = (payload, env = on(), id = 'test-saju') => route(new Request(`https://mock.test/api/concept-consult/${id}`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload),
}), env);
// 요청당 한 장이므로 완료될 때까지 재POST 한다(클라이언트가 하는 일).
async function drive(env = on()) {
  let response = await post(original(), env);
  for (let i = 0; i < 12 && response.status === 202; i += 1) response = await post({ resumeResultId: docs[0].executionKey }, env);
  return response;
}
// 장마다 다른 문장으로 하한(800자)을 넘기고, 이 장의 근거 값 두 개(경금·경진)를 짚는다.
const chapterBody = (seed) => Array.from({ length: 14 }, (_, p) => Array.from({ length: 3 }, (__, s) => {
  const n = seed * 100 + p * 3 + s;
  return `일간 경금과 일주 경진을 놓고 보면 ${n}번 장면에서 마음이 먼저 단단해지고 그 뒤에 말이 따라옵니다.`;
}).join(' ')).join('\n\n');

beforeEach(() => {
  docs = []; serial = 0; mode = 'pass'; accessCalls = []; products = [PRODUCT]; proof = { proven: false };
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
  expect(await response.json()).toEqual({ ok: true, facts: [{ id: 'dayMaster', label: '일간', value: '경금', plain: expect.stringContaining('강철의 기운을 타고난 사람') }] });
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

test('분량만 모자란 글에는 새 문단만 받아 잇고, 잘린 글은 처음부터 다시 받는다', async () => {
  const answers = [
    JSON.stringify({ body: ['일간 경금과 일주 경진이 답입니다.', '오늘 할 행동입니다.'] }),
    JSON.stringify({ body: chapterBody(1).split('\n\n') }),
    '{"body":["일간 경금과 일주 경진이 답입니다.",",",",",',
  ];
  provider = jest.fn(async () => ({ ok: true, provider: 'gemini', model: 'gemini-2.5-flash',
    text: answers[provider.mock.calls.length - 1] || JSON.stringify({ body: chapterBody(provider.mock.calls.length).split('\n\n') }) }));
  const response = await drive();
  expect(response.status).toBe(200);
  const [first, second] = (await response.json()).chapters;
  const prompts = provider.mock.calls.map(([, prompt]) => prompt);
  expect(prompts).toHaveLength(6);
  expect(prompts[1]).toContain('[이미 쓴 본문]\n일간 경금과 일주 경진이 답입니다.');
  expect(first.body.startsWith('일간 경금과 일주 경진이 답입니다.\n\n')).toBe(true);
  expect(first.body.endsWith('\n\n오늘 할 행동입니다.')).toBe(true);
  expect(first.body).toContain(chapterBody(1).split('\n\n')[0]);
  expect(prompts[3]).not.toMatch(/\[이미 쓴 본문\]|\[저장된 초안 보완\]/);
  expect(second.body.startsWith(chapterBody(4).split('\n\n')[0])).toBe(true);
});

test('연습용 글은 스테이징에서만 받는다', async () => {
  const staging = { ...on(), APP_ENV: 'staging', STAGING_LLM_MOCK_ENABLED: 'true', WORKERS_AI_ENABLED: 'false' };
  provider.mockImplementation(async () => ({ ok: true, isMock: true, provider: 'staging-mock', model: 'staging-llm-mock', text: JSON.stringify({ label: '연습용 응답에는 body 가 없다' }) }));
  expect((await drive(staging)).status).toBe(200);
  const parts = Object.values(docs[0].metadata.paidNarrative.parts);
  expect(parts).toHaveLength(PRODUCT.chapters.length);
  expect(new Set(parts).size).toBe(parts.length);
  for (const body of parts) expect(body).toContain('실제 풀이가 아닙니다.');
  // 운영에서는 같은 스위치가 복사돼 있어도 연습용 글을 본문으로 쓰지 않는다.
  docs = [];
  await drive({ ...staging, APP_ENV: 'production' });
  expect(Object.values(docs[0].metadata.paidNarrative.parts || {}).filter(Boolean)).toHaveLength(0);
});

test('홀림 사주: 플래그가 켜진 요청만 결제 전 의도 → 결제 확인 → 장별 생성 → 저장까지 간다', async () => {
  products = registered;
  expect(products.map((item) => item.id)).toEqual(['nine-charm', 'money-bowl', 'marriage-secret', 'reunion-reading', 'success-path', 'saju-tier', 'crush-reading', 'slump-reading', 'noble-and-foe', 'egypt-oracle', 'feng-shui']);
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

  // 지시문의 질문은 손님이 화면에서 보는 장 제목이다.
  expect(tasks[1].prompt).toContain('질문(제목): 아홉 꼬리 중 내 꼬리\n');

  // 장별 생성(모형 LLM): 그 장의 근거 값을 본문에 짚는다.
  const values = [...docs[0].metadata.paidNarrative.conceptEvidence.facts, ...docs[0].metadata.paidNarrative.conceptEvidence.timing,
    ...docs[0].metadata.paidNarrative.conceptEvidence.derived].flatMap((item) => [item.label, typeof item.value === 'string' ? item.value : JSON.stringify(item.value)]).join(' ');
  provider = jest.fn(async () => ({ ok: true, provider: 'gemini', model: 'gemini-2.5-flash',
    text: JSON.stringify({ body: [...chapterBody(provider.mock.calls.length).split('\n\n'), values] }) }));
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
  // 플래그를 꺼도 이미 산 결과는 계속 열린다.
  expect((await post({ resumeResultId: docs[0].executionKey }, {}, 'nine-charm')).status).toBe(200);
});

// 지시서 6절의 전달 시나리오 9개. 등록된 상품이면 자동으로 전부 돈다(신규 상품을 등록하면 표가 늘어난다).
const NEO_PERSONA = /`([\s\S]+)`/.exec(readFileSync(join(process.cwd(), 'worker/yeongnyangi/prompts/persona/neo.ts'), 'utf8'))[1];
const PARTNER = { birthDate: '1992-10-08', birthTime: '21:10', calendarType: 'solar' };
const payloadFor = (product, requestId = 'concept-request-0001') => {
  const inputs = conceptInputs(product);
  return {
    profile, requestId,
    ...(inputs.includes('partner') ? { partner: PARTNER } : {}),
    ...(inputs.includes('question') ? { question: '올해 하던 일을 계속해도 될까요?' } : {}),
    ...(inputs.includes('cards') ? { cards: EGYPT_POSITIONS.map((position, index) => ({ position: position.id, id: EGYPT_DECK[index].id })) } : {}),
  };
};
describe.each(listConceptProducts().filter((product) => !product.retired).map((product) => [product.id, product]))('전달 시나리오: %s', (id, product) => {
  const featureKey = conceptFeatureKey(id);
  const chapterIds = product.chapters.map((chapter) => chapter.id);
  const register = (requestId, env = on()) => intents.registerPaidNarrativeIntent(env, { userId: owner, featureKey, body: payloadFor(product, requestId) });
  const promote = (requestId = 'concept-request-0001', env = on()) => intents.promotePaidIntentForPurchase(env, { userId: owner, featureKey, requestId });
  // 의도 등록 → 결제 확인 → 실행 기록. 돌려주는 값은 결과 id 다.
  const buy = async (requestId = 'concept-request-0001', source = 'payment') => {
    proof = { proven: false }; // 결제 증빙은 주문마다 따로 조회된다.
    expect((await register(requestId)).status).toBe(200);
    proof = { proven: true, source, transactionId: `tx-${requestId}` };
    expect((await promote(requestId)).outcome).toBe('promoted');
    return docs.at(-1).executionKey;
  };
  const read = (search = '', env = on(), path = id) => route(new Request(`https://mock.test/api/concept-consult/${path}${search}`), env);
  const resume = (resultId, env = on()) => post({ resumeResultId: resultId }, env, id);
  const finish = async (resultId, env = on()) => {
    let response = await resume(resultId, env);
    for (let i = 0; i < 40 && response.status === 202 && !(await response.clone().json()).reviewRequired; i += 1) response = await resume(resultId, env);
    return response;
  };
  // 장마다 다른 본문을 내고, 근거 값을 끝에 짚는다.
  const writer = (fails = () => false) => jest.fn(async (_env, prompt) => {
    if (fails(prompt)) return { ok: false, error: 'provider down' };
    const { facts, timing, derived } = docs[0].metadata.paidNarrative.conceptEvidence;
    const values = [...facts, ...timing, ...derived].flatMap((item) => [item.label, typeof item.value === 'string' ? item.value : JSON.stringify(item.value)]).join(' ');
    return { ok: true, provider: 'gemini', model: 'gemini-2.5-flash', text: JSON.stringify({ body: `${chapterBody(provider.mock.calls.length)}\n\n${values}` }) };
  });

  beforeEach(() => { products = registered; provider = writer(); });

  test('1 결제 확인 전에는 LLM 을 부르지 않는다', async () => {
    mode = 'denied';
    expect((await post(payloadFor(product), on(), id)).status).toBe(402);
    expect((await register()).status).toBe(200);
    expect((await promote()).outcome).toBe('unpaid');
    expect(docs).toHaveLength(1);
    expect(docs[0].status).toBe('awaiting_payment');
    expect(provider).not.toHaveBeenCalled();
  });

  test('2 결제 → 장별 저장 → 완성 → 다시 열기까지 이어지고, 다시 열 때는 생성하지 않는다', async () => {
    const resultId = await buy();
    const started = await resume(resultId);
    expect(started.status).toBe(202);
    expect(Object.keys(docs[0].metadata.paidNarrative.parts)).toEqual(chapterIds.slice(0, 1));
    const done = await finish(resultId);
    expect(done.status).toBe(200);
    const result = await done.json();
    expect(result).toMatchObject({ ok: true, status: 'completed', saved: true, schema: 'concept-result-v1', resultId, product: { id } });
    expect(result.chapters.map((chapter) => chapter.id)).toEqual(chapterIds);
    if (id === 'feng-shui') {
      expect(result.chapters).toHaveLength(12);
      expect(result.followUps.limit).toBe(0);
    }
    expect(docs[0]).toMatchObject({ status: 'success', featureKey });
    const reopened = await read(`?resultId=${encodeURIComponent(resultId)}`);
    expect(reopened.status).toBe(200);
    expect((await reopened.json()).chapters).toEqual(result.chapters);
    expect(provider).toHaveBeenCalledTimes(chapterIds.length);
    // 네오 상품은 네오 원문 말투로 쓴다.
    const system = docs[0].metadata.paidNarrative.systemPrompt;
    expect(system.includes(NEO_PERSONA)).toBe(product.master === 'neo');
  });

  test('3 결제 직후 창을 닫아도, 결과 번호 없이 다시 들어오면 이어진다', async () => {
    const resultId = await buy();
    const found = await read();
    expect(found.status).toBe(202);
    expect((await found.json()).resultId).toBe(resultId);
    expect((await finish(resultId)).status).toBe(200);
  });

  test('4 같은 요청이 겹쳐도 기록과 생성은 한 번이다', async () => {
    const resultId = await buy();
    await register();
    await promote();
    await Promise.all([resume(resultId), resume(resultId)]);
    expect((await finish(resultId)).status).toBe(200);
    expect((await post(payloadFor(product), on(), id)).status).toBe(200);
    expect(docs).toHaveLength(1);
    expect(provider).toHaveBeenCalledTimes(chapterIds.length);
  });

  test('5 한 장이 실패하면 그 장만 다시 만들고, 끝내 실패하면 멈춘 사실을 알린다', async () => {
    let failures = 1;
    const second = `이 장의 목적: ${product.chapters[1].purpose}`;
    provider = writer((prompt) => prompt.includes(second) && failures-- > 0);
    const resultId = await buy();
    expect((await finish(resultId)).status).toBe(200);
    expect(provider).toHaveBeenCalledTimes(chapterIds.length + 1);
    expect(provider.mock.calls.filter(([, prompt]) => prompt.includes(second))).toHaveLength(2);

    docs = [];
    provider = writer((prompt) => prompt.includes(second));
    const stopped = await finish(await buy());
    expect(stopped.status).toBe(202);
    const state = await stopped.json();
    expect(state).toMatchObject({ reviewRequired: true, retryable: false });
    expect(state.chapters[0].body).not.toBe('');
    expect(state.chapters[1].body).toBe('');
  });

  test('6 다시 사면 옛 결과 대신 새 상담이 시작되고, 옛 결과도 계속 열린다', async () => {
    const first = await buy('concept-request-0001');
    expect((await finish(first)).status).toBe(200);
    const second = await buy('concept-request-0002');
    expect(second).not.toBe(first);
    expect((await finish(second)).status).toBe(200);
    expect(docs).toHaveLength(2);
    expect(provider).toHaveBeenCalledTimes(chapterIds.length * 2);
    expect((await read(`?resultId=${encodeURIComponent(first)}`)).status).toBe(200);
  });

  test('7 이용권으로 사도 단건과 같은 상담을 받는다', async () => {
    const shape = async (source) => {
      docs = [];
      provider = writer();
      const { chapters, evidence, followUps, schema } = await (await finish(await buy('concept-request-0001', source))).json();
      return { chapters, evidence, followUps, schema };
    };
    expect(await shape('pass')).toEqual(await shape('payment'));
  });

  test('8 판매를 닫으면 새 구매만 막히고, 이미 산 상담은 이어지고 열린다', async () => {
    expect((await register('concept-request-0009', {})).status).toBe(400);
    expect((await post(payloadFor(product), {}, id)).status).toBe(404);
    expect((await post({ profile }, {}, `${id}/preview`)).status).toBe(404);
    expect(accessCalls).toHaveLength(0);
    expect(docs).toHaveLength(0);
    // 결제창이 떠 있는 동안 닫혀도, 낸 돈만큼은 전달한다.
    expect((await register()).status).toBe(200);
    proof = { proven: true, source: 'payment', transactionId: 'paid-tx-1' };
    expect((await promote('concept-request-0001', {})).outcome).toBe('promoted');
    const resultId = docs[0].executionKey;
    expect((await finish(resultId, {})).status).toBe(200);
    expect((await read(`?resultId=${encodeURIComponent(resultId)}`, {})).status).toBe(200);
    expect((await read(`/followup?resultId=${encodeURIComponent(resultId)}`, {})).status).toBe(200);
  });

  test('장 지시문에 코드용 근거 이름이 새지 않는다', async () => {
    await buy();
    const { tasks, conceptEvidence } = docs[0].metadata.paidNarrative;
    const codeNames = [...conceptEvidence.facts, ...conceptEvidence.derived, ...conceptEvidence.timing].map((item) => item.id).filter((name) => /[A-Z]/.test(name));
    expect(codeNames.length).toBeGreaterThan(0);
    for (const task of tasks) expect(codeNames.filter((name) => task.prompt.includes(name))).toEqual([]);
  });

  test('9 결제 전 의도 주소가 404 가 아니라 등록으로 답한다', async () => {
    const response = await intentRoute(new Request(`https://mock.test/api/paid-narrative/intent?featureKey=${featureKey}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payloadFor(product)),
    }), on());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, registered: true });
  });
});

test('판매를 마친 사주 티어는 새로 살 수 없고, 이미 산 결과는 생성 없이 그대로 열린다', async () => {
  products = registered;
  const product = registered.find((item) => item.id === 'saju-tier');
  expect(await intents.registerPaidNarrativeIntent(on(), { userId: owner, featureKey: 'concept-saju-tier', body: payloadFor(product) })).toMatchObject({ status: 400 });
  expect((await post(payloadFor(product), on(), 'saju-tier')).status).toBe(404);
  expect((await post({ profile }, on(), 'saju-tier/preview')).status).toBe(404);
  expect(docs).toHaveLength(0);
  // 판매하던 때 완성된 기록: 다른 상품으로 만든 완성본의 상품 표시만 바꿔 옛 기록처럼 둔다.
  const bought = { ...payloadFor(registered[0]) };
  let response = await post(bought, on(), 'nine-charm');
  const madeId = docs[0].executionKey;
  for (let i = 0; i < 40 && response.status === 202; i += 1) response = await post({ resumeResultId: madeId }, on(), 'nine-charm');
  expect(response.status).toBe(200);
  Object.assign(docs[0], { featureKey: 'concept-saju-tier' });
  docs[0].metadata.paidNarrative.product.id = 'saju-tier';
  const calls = provider.mock.calls.length;
  const opened = await route(new Request(`https://mock.test/api/concept-consult/saju-tier?resultId=${encodeURIComponent(madeId)}`), on());
  expect(opened.status).toBe(200);
  expect(provider.mock.calls).toHaveLength(calls);
});

test('판매 상태는 로그인·저장 없이 지금 살 수 있는 상품만 알려 준다', async () => {
  products = registered;
  const open = async (value) => {
    const response = await route(new Request('https://mock.test/api/concept-consult/status'), value === undefined ? {} : { [flag]: value });
    expect(response.status).toBe(200);
    return (await response.json()).open;
  };
  expect(await open()).toEqual([]);
  expect(await open('false')).toEqual([]);
  expect(await open('1')).toEqual(registered.filter((product) => !product.retired).map((product) => product.id));
  expect(await open('concept-money-bowl, concept-nine-charm')).toEqual(['nine-charm', 'money-bowl']);
  expect(await open('concept-feng-shui')).toEqual(['feng-shui']);
  expect(docs).toHaveLength(0);
});
