/** @jest-environment node */
import { jest } from '@jest/globals';
import { requestBody, samplePairs, llmResponse } from '../fixtures/saju-compat-llm-fixture.mjs';
import { AI_OUTPUT_LOCALES } from '../../lib/i18n/ai-locale.js';
import { runWithAiLocale } from '../../worker/lib/ai-locale-context.js';

// 선결제 사주 궁합 LLM 라우트(paid-narrative 엔진) — 실제 LLM·DB·결제는 쓰지 않는다.
let route, normalize, recovery, docs, provider, revoked, userId, fault, lost, external, mode, accessCalls, plan;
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
// select 투영까지 흉내 낸다 — 라우트가 요청하지 않은 필드는 응답 근처에도 오지 않아야 한다.
const pick = (doc, fields) => { const out = {}; for (const key of typeof fields === 'string' ? ['_id', ...fields.split(/\s+/)] : Object.keys(fields)) { const value = get(doc, key); if (value !== undefined) patch(out, { [key]: value }); } return out; };
function query(value) {
  let fields = null;
  let max = Infinity;
  return {
    lean: async () => (value == null ? null : Array.isArray(value) ? value.slice(0, max).map((doc) => (fields ? pick(doc, fields) : clone(doc))) : fields ? pick(value, fields) : clone(value)),
    select(next) { fields = next; return this; }, sort() { return this; }, limit(next) { max = next; return this; },
  };
}
const model = {
  findOne: (filter) => { if (lost) { lost = false; return query(null); } return query(docs.find((doc) => matches(doc, filter)) || null); },
  find: (filter) => query(docs.filter((doc) => matches(doc, filter))),
  findOneAndUpdate: (filter, update, options = {}) => {
    if (fault && (fault.metadata ? Boolean(update.$set?.metadata) : update.$set?.premiumStatus === 'completed')) {
      const failure = fault; fault = null;
      if (failure.kind === 'throw') throw Error('storage');
      if (failure.kind === 'null') return query(null);
      if (failure.kind === 'confirm') lost = true;
    }
    let doc = docs.find((item) => matches(item, filter));
    if (!doc && options.upsert) { doc = { ...clone(update.$setOnInsert), _id: 'record' }; docs.push(doc); }
    if (doc) patch(doc, update.$set || {});
    return query(doc || null);
  },
  updateOne: async (filter, update) => { const doc = docs.find((item) => matches(item, filter)); if (doc) patch(doc, update.$set || {}); return { modifiedCount: doc ? 1 : 0 }; },
};

beforeAll(async () => {
  const db = await import('../../worker/lib/db.js');
  const auth = await import('../../worker/lib/auth.js');
  const models = await import('../../worker/lib/models.js');
  jest.unstable_mockModule('../../worker/lib/db.js', () => ({ ...db, connectDb: async () => {}, withMongoRetry: async (_env, fn) => fn() }));
  jest.unstable_mockModule('../../worker/lib/auth.js', () => ({ ...auth, requireAuth: async () => ({ userId }) }));
  jest.unstable_mockModule('../../worker/lib/access-control.js', () => ({
    requirePremiumReportAccess: async (_env, _owner, type, body) => { accessCalls.push({ type, body }); return { ok: mode !== 'denied', status: 402 }; },
  }));
  jest.unstable_mockModule('../../worker/lib/models.js', () => ({
    ...models,
    ServiceExecutionTransaction: model,
    PaidExecutionRecord: { findOne: () => query(revoked ? {} : null) },
    Payment: { findOne: () => query(null) }, PointHistory: { findOne: () => query(null) }, MonthlyCreditLedger: { findOne: () => query(null) },
  }));
  jest.unstable_mockModule('../../worker/lib/gemini.js', () => ({ callGeminiText: (...args) => provider(...args) }));
  ({ handleSajuCompatBasicRoutes: route } = await import('../../worker/routes/saju-compat-basic.js'));
  ({ normalizeSajuCompatInput: normalize } = await import('../../worker/lib/saju-compat-schema.js'));
  ({ runPaidNarrativeRecovery: recovery } = await import('../../worker/lib/paid-narrative-recovery-task.js'));
});

const PAIR = samplePairs(31, 1)[0];
const GROUP_MARKS = { reasons: '"reasonDetails"', practice: '"repeatScene"', pastLife: '"crossReadings"', core: '"overview"' };
const groupOf = (prompt) => Object.entries(GROUP_MARKS).find(([, mark]) => prompt.includes(mark))[0];
let body;
const input = () => normalize(body);
const original = () => ({ ...body, requestId: 'compat-request-0001', transactionId: `paid-${mode}` });
const call = (path, init) => route(new Request(`https://mock.test/api/saju-compat-basic${path}`, init), {});
const post = (payload) => call('/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
const start = () => post(original());
const resume = () => post({ resumeResultId: docs[0].executionKey });
// 요청당 한 그룹이므로 완료될 때까지 재POST 한다(클라이언트가 하는 일).
async function drive(first = start) {
  let response = await first();
  for (let i = 0; i < 12 && response.status === 202; i += 1) response = await resume();
  return response;
}
const reply = (group, options) => ({ ok: true, provider: 'gemini', model: 'gemini-2.5-flash', text: JSON.stringify(llmResponse(group, input(), options)) });

beforeEach(() => {
  docs = []; revoked = false; userId = owner; fault = null; lost = false; mode = 'pass'; accessCalls = []; plan = {};
  body = requestBody(...PAIR, 'love', '하늘');
  provider = jest.fn(async (_env, prompt, options) => {
    expect(options.timeoutMs).toBeLessThanOrEqual(85000);
    expect(options.fallbackToWorkersAI).toBe(false);
    expect(options).toMatchObject({ locale: 'ko', responseMimeType: 'application/json', responseSchema: { type: 'OBJECT' }, thinkingBudget: 0 });
    const group = groupOf(prompt);
    return plan[group] ? plan[group](prompt) : reply(group);
  });
  external = jest.spyOn(globalThis, 'fetch').mockImplementation(() => { throw Error('external network'); });
});
afterEach(() => { expect(external).not.toHaveBeenCalled(); external.mockRestore(); });

const localeProse = {
  en: 'You can compare your daily routines and agree on a small practical next step together',
  ja: 'ふたりの日常の習慣を比べながら、無理なく続けられる小さな行動を一緒に考えてみましょう',
  'zh-CN': '可以先比较彼此日常的习惯，再一起商量一个能够坚持的小行动，让沟通逐渐清晰',
  'zh-TW': '可以先比較彼此日常的習慣，再一起商量一個能夠持續的小行動，讓溝通逐漸清晰',
  vi: 'Bạn có thể so sánh thói quen hằng ngày và cùng thống nhất một bước nhỏ phù hợp với cả hai',
  hi: 'आप दोनों अपनी दैनिक आदतों की तुलना करके साथ मिलकर एक छोटा व्यावहारिक कदम तय कर सकते हैं',
  es: 'Pueden comparar sus hábitos cotidianos y acordar juntos un pequeño paso práctico para comunicarse',
  fr: 'Vous pouvez comparer vos habitudes et convenir ensemble d’une petite action concrète pour mieux communiquer',
  de: 'Ihr könnt eure täglichen Gewohnheiten vergleichen und gemeinsam einen kleinen praktischen Schritt vereinbaren',
  nl: 'Jullie kunnen dagelijkse gewoonten vergelijken en samen een kleine praktische stap afspreken',
  ms: 'Anda boleh membandingkan rutin harian dan bersama-sama memilih langkah kecil yang praktikal untuk berkomunikasi',
};

test.each(AI_OUTPUT_LOCALES.filter(locale => locale !== 'ko'))('purchase language %s survives resume and archive without another generation', async (locale) => {
  let serial = 0;
  const translateFixture = value => typeof value === 'string' ? `${localeProse[locale]} (${++serial})`
    : Array.isArray(value) ? value.map(translateFixture)
    : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, translateFixture(item)])) : value;
  provider.mockImplementation(async (_env, prompt, options) => {
    expect(options.locale).toBe(locale);
    return { ok: true, provider: 'gemini', model: 'gemini-2.5-flash', text: JSON.stringify(translateFixture(llmResponse(groupOf(prompt), input()))) };
  });
  // A subsequent request is in Korean; the stored purchase language remains authoritative.
  await runWithAiLocale(locale, start);
  const response = await runWithAiLocale('ko', () => drive(resume));
  expect(response.status).toBe(200);
  const result = await response.json();
  expect(result.locale).toBe(locale);
  expect(result.meta.missing).toEqual([]);
  expect(docs[0].metadata.result.locale).toBe(locale);
  expect(docs[0].metadata.result.facts).toEqual(input().facts);
  provider.mockClear();
  const saved = await call(`/archive/${docs[0].executionKey}`);
  expect(saved.status).toBe(200);
  expect((await saved.json()).result).toEqual(docs[0].metadata.result);
  expect(provider).not.toHaveBeenCalled();
});

function misplacedPastLife() {
  const raw = llmResponse('pastLife', input());
  for (const key of ['story', 'prescription', 'questions']) {
    raw.pastLife.crossReadings[key] = raw.pastLife[key];
    delete raw.pastLife[key];
  }
  return raw;
}

async function legacyThreeOfFour() {
  await start(); await resume(); await resume();
  const state = docs[0].metadata.paidNarrative;
  state.attempts.pastLife = 2;
  state.rawResponses = { pastLife: JSON.stringify(misplacedPastLife()) };
  docs[0].timeoutAt = new Date();
  docs[0].metadata.paidNarrativeRecovery = { reviewRequired: true, code: 'DELIVERY_REVIEW_REQUIRED' };
  provider.mockClear();
  return clone(state);
}

test('misnested final group completes on its first attempt without regenerating earlier parts', async () => {
  plan.pastLife = () => ({ ok: true, provider: 'gemini', text: JSON.stringify(misplacedPastLife()) });
  const response = await drive();
  expect(response.status).toBe(200);
  expect((await response.json()).meta.missing).toEqual([]);
  expect(provider).toHaveBeenCalledTimes(4);
});

test('exhausted saved 3/4 response recovers locally and preserves previous parts and attempts', async () => {
  const before = await legacyThreeOfFour();
  expect((await resume()).status).toBe(200);
  const state = docs[0].metadata.paidNarrative;
  expect(state.attempts).toEqual(before.attempts);
  for (const [id, part] of Object.entries(before.parts)) expect(state.parts[id]).toBe(part);
  expect(state.rawResponses).toEqual(before.rawResponses);
  expect(docs[0].metadata.result.meta.missing).toEqual([]);
  expect(provider).not.toHaveBeenCalled();
});

test('cron locally repairs a compatibility review once without spending another attempt', async () => {
  const before = await legacyThreeOfFour();
  const writes = jest.spyOn(model, 'findOneAndUpdate');
  try {
    expect((await recovery({})).outcomes[0].outcome).toBe('completed');
    // Every durable progress checkpoint is still saved-only, even if the process
    // stops before the final completion write or the cron's next marker update.
    const checkpoints = writes.mock.calls.filter(([, update]) => update.$set?.status !== 'success').map(([, update]) => update.$set?.metadata).filter(Boolean);
    expect(checkpoints.length).toBeGreaterThan(0);
    for (const metadata of checkpoints) expect(metadata.paidNarrativeRecovery).toMatchObject({ reviewRequired: true, code: 'DELIVERY_REVIEW_REQUIRED' });
    expect(docs[0].metadata.paidNarrativeRecovery).toBeNull();
  } finally { writes.mockRestore(); }
  expect(docs[0].metadata.paidNarrative.attempts).toEqual(before.attempts);
  expect(provider).not.toHaveBeenCalled();
});

test('invalid saved content remains in review without repeated cron scans or generation', async () => {
  await legacyThreeOfFour();
  const state = docs[0].metadata.paidNarrative;
  state.rawResponses.pastLife = JSON.stringify({ pastLife: { crossReadings: { story: { text: 'invalid' } } } });
  // Even another unattempted group cannot cause a provider call in the review repair.
  delete state.parts.practice;
  state.attempts.practice = 0;
  const before = clone(state);
  expect((await recovery({})).outcomes[0].outcome).toBe('review_required');
  expect(docs[0].metadata.paidNarrative).toEqual(before);
  expect((await recovery({})).scanned).toBe(0);
  expect(provider).not.toHaveBeenCalled();
});

test('storage failure during saved-only recovery retains review and never enables generation', async () => {
  const before = await legacyThreeOfFour();
  fault = { kind: 'throw', metadata: true };
  expect((await recovery({})).outcomes[0].outcome).toBe('RESULT_STORAGE_UNAVAILABLE');
  expect(docs[0].metadata.paidNarrativeRecovery).toMatchObject({ reviewRequired: true, code: 'DELIVERY_REVIEW_REQUIRED', lastError: 'RESULT_STORAGE_UNAVAILABLE' });
  docs[0].timeoutAt = new Date();
  docs[0].metadata.paidNarrativeRecovery.nextAttemptAt = new Date();
  expect((await recovery({})).outcomes[0].outcome).toBe('completed');
  expect(docs[0].metadata.paidNarrative.attempts).toEqual(before.attempts);
  expect(provider).not.toHaveBeenCalled();
});

test('saved repair still rejects revoked purchases and active leases', async () => {
  await legacyThreeOfFour();
  docs[0].lock = { token: 'other', until: new Date(Date.now() + 60000) };
  expect((await recovery({})).scanned).toBe(0);
  docs[0].lock = { token: '', until: null };
  revoked = true;
  expect((await recovery({})).outcomes[0].outcome).toBe('PAYMENT_REVOKED');
  expect((await recovery({})).scanned).toBe(0);
  expect(docs[0].premiumStatus).toBe('generating');
  expect(provider).not.toHaveBeenCalled();
});

test.each(['pass', 'monthly', 'single'])('%s 결제 확인 뒤 네 그룹을 한 번씩 만들어 완료·저장하고 재열람은 LLM 을 부르지 않는다', async (pay) => {
  mode = pay;
  const response = await drive();
  expect(response.status).toBe(200);
  const data = await response.json();
  expect(data).toMatchObject({ ok: true, status: 'completed', saved: true, schemaVersion: 2, type: 'saju-compat-basic', locale: 'ko' });
  expect(data.facts.score).toEqual(body.facts.score);
  expect(data.narrative.overview.length).toBeGreaterThan(30);
  expect(provider).toHaveBeenCalledTimes(4);
  expect(accessCalls[0]).toMatchObject({ type: 'sajuCompatBasic', body: { featureKey: 'compat-saju-compatibility', _accessRoute: '/api/saju-compat-basic' } });
  expect(docs).toHaveLength(1);
  expect(docs[0]).toMatchObject({ status: 'success', premiumStatus: 'completed', deliveryStatus: 'delivered', featureKey: 'compat-saju-compatibility' });
  expect((await resume()).status).toBe(200);
  expect((await start()).status).toBe(200);
  expect(provider).toHaveBeenCalledTimes(4);
  expect(docs[0].metadata.result).not.toHaveProperty('approvedSaju');
});

test('승인 판정 플래그로 시작한 납품은 프롬프트가 읽은 approvedSaju 를 저장하고 보관함도 같은 값을 돌려준다', async () => {
  const { buildSajuCompatFactsBlock, withApprovedSajuCompat } = await import('../../worker/lib/saju-compat-prompts.js');
  const flagged = (payload) => route(new Request('https://mock.test/api/saju-compat-basic/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }), { SAJU_GYEOKGUK_AUTHORITY_V2: 'true' });
  const expected = withApprovedSajuCompat(input()).approvedSaju;
  const factsBlock = buildSajuCompatFactsBlock({ ...input(), approvedSaju: expected });
  const prompts = [];
  provider.mockImplementation(async (_env, prompt) => { prompts.push(prompt); return reply(groupOf(prompt)); });
  let response = await flagged(original());
  for (let i = 0; i < 12 && response.status === 202; i += 1) response = await flagged({ resumeResultId: docs[0].executionKey });
  expect(response.status).toBe(200);
  expect(prompts).toHaveLength(4);
  for (const prompt of prompts) expect(prompt).toContain(factsBlock);
  expect((await response.json()).approvedSaju).toEqual(expected);
  expect(docs[0].metadata.result.approvedSaju).toEqual(expected);
  provider.mockClear();
  const detail = await call(`/archive/${encodeURIComponent(docs[0].executionKey)}`, { method: 'GET' });
  expect((await detail.json()).result.approvedSaju).toEqual(expected);
  expect(provider).not.toHaveBeenCalled();
});

describe('신살 사실 블록 SAJU_SHINSAL_FACTS_V1 (saju-compat)', () => {
  const ON = { SAJU_SHINSAL_FACTS_V1: 'saju-compat' };
  const HEADER = '[신살 계산값 — 서버 계산.';
  const count = (text, part) => text.split(part).length - 1;
  const postAt = (env, payload) => route(new Request('https://mock.test/api/saju-compat-basic/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }), env);
  // 시작 env 와 재개 env 를 따로 받는다(핀 이후 플래그를 바꾸는 경우). 모든 응답 상태를 모은다.
  async function run(startEnv, resumeEnv = startEnv) {
    const statuses = [];
    let response = await postAt(startEnv, original());
    statuses.push(response.status);
    for (let i = 0; i < 12 && response.status === 202; i += 1) { response = await postAt(resumeEnv, { resumeResultId: docs[0].executionKey }); statuses.push(response.status); }
    return { response, statuses, text: await response.clone().text() };
  }
  const promptsOf = (group) => provider.mock.calls.map((args) => args[1]).filter((prompt) => groupOf(prompt) === group);
  const once = (first) => { let used = false; return (prompt) => (used ? reply(groupOf(prompt)) : (used = true, first(prompt))); };
  let lib, k, block;
  beforeEach(async () => {
    lib = await import('../../worker/lib/saju-compat-prompts.js');
    k = { ...input(), locale: 'ko' };
    block = lib.buildSajuCompatShinsalBlock(k);
  });

  test('끄면 프롬프트가 바이트 단위로 같고, 켜면 core 에만 블록이 한 번 붙으며 핀은 evidenceHash 밖에 남는다', async () => {
    expect(block.startsWith(HEADER)).toBe(true);
    expect(block.length).toBeLessThanOrEqual(lib.SAJU_COMPAT_SHINSAL_MAX_CHARS);
    for (const env of [{}, { SAJU_SHINSAL_FACTS_V1: 'fusion' }]) {
      docs = []; provider.mockClear();
      expect((await run(env)).response.status).toBe(200);
      for (const group of ['core', 'reasons', 'practice', 'pastLife']) expect(promptsOf(group)).toEqual([lib.buildSajuCompatPrompt(group, k)]);
      expect(docs[0].metadata.paidNarrative).not.toHaveProperty('shinsalFacts');
    }
    const offHash = docs[0].metadata.paidNarrative.evidenceHash;
    docs = []; provider.mockClear();
    expect((await run(ON)).response.status).toBe(200);
    const [core] = promptsOf('core');
    expect(count(core, HEADER)).toBe(1);
    expect(core).toBe(lib.buildSajuCompatPrompt('core', k, { shinsalFacts: block }));
    expect(core.length - lib.buildSajuCompatPrompt('core', k).length).toBe(2 + block.length + 1 + lib.SAJU_COMPAT_SHINSAL_GUIDE.length);
    for (const group of ['reasons', 'practice', 'pastLife']) expect(promptsOf(group)).toEqual([lib.buildSajuCompatPrompt(group, k)]);
    expect(docs[0].metadata.paidNarrative.shinsalFacts).toBe('shinsal-facts-v1');
    expect(docs[0].metadata.paidNarrative.evidenceHash).toBe(offHash);
    expect(JSON.stringify(docs[0])).not.toContain(HEADER);
  });

  test('블록에 실린 신살 이름은 core 정제에서 살아남고, 목록 밖 신살과 꺼진 기록은 여전히 걷어낸다', async () => {
    const { sajuCompatShinsalTerms } = await import('../../worker/lib/saju-compat-schema.js');
    const terms = sajuCompatShinsalTerms(block).filter((term) => term !== '신살');
    const outside = ['도화', '역마', '화개', '천을귀인', '양인', '괴강', '백호', '공망', '귀문', '원진'].find((term) => !terms.includes(term));
    expect(terms.length).toBeGreaterThan(0);
    const kept = `당신의 원국에 있는 ${terms[0]} 기운은 새로운 취향을 함께 나누려는 마음으로 자주 드러나는 편입니다.`;
    const dropped = `상대에게는 ${outside} 기운도 함께 들어와 있어서 관계의 속도가 빨라질 수 있습니다.`;
    plan.core = () => { const raw = llmResponse('core', input()); raw.overview = `${kept} ${dropped} ${raw.overview}`; return { ok: true, provider: 'gemini', model: 'gemini-2.5-flash', text: JSON.stringify(raw) }; };
    expect((await run(ON)).response.status).toBe(200);
    expect(JSON.stringify(docs[0].metadata.result)).toContain(kept);
    expect(JSON.stringify(docs[0].metadata.result)).not.toContain(dropped);
    docs = [];
    expect((await run({})).response.status).toBe(200);
    expect(JSON.stringify(docs[0].metadata.result)).not.toContain(kept);
  });

  test('핀 없는 기존 기록은 켜도 off, 핀 뒤 플래그를 비우면 off, 블록을 단 재시도·재개는 409 없이 끝난다', async () => {
    plan.core = once(() => ({ ok: false }));
    const legacy = await run({}, ON);
    expect(legacy.response.status).toBe(200);
    expect(promptsOf('core')).toHaveLength(2);
    for (const prompt of promptsOf('core')) expect(prompt).not.toContain(HEADER);
    expect(docs[0].metadata.paidNarrative).not.toHaveProperty('shinsalFacts');

    docs = []; provider.mockClear(); plan.core = once(() => ({ ok: false }));
    const killed = await run(ON, {});
    expect(killed.response.status).toBe(200);
    expect(docs[0].metadata.paidNarrative.shinsalFacts).toBe('shinsal-facts-v1');
    const [pinnedCore, killedCore] = promptsOf('core');
    expect(count(pinnedCore, HEADER)).toBe(1);
    expect(killedCore).not.toContain(HEADER);
    expect(killedCore).toBe(lib.buildSajuCompatPrompt('core', k));

    docs = []; provider.mockClear(); plan.core = once(() => reply('core', { scale: 0.3 }));
    const retried = await run(ON);
    expect(retried.response.status).toBe(200);
    expect(promptsOf('core')).toHaveLength(2);
    for (const prompt of promptsOf('core')) expect(count(prompt, HEADER)).toBe(1);
    expect(promptsOf('core')[1]).toContain('[보강 요청]');
    for (const outcome of [legacy, killed, retried]) {
      expect(outcome.statuses).not.toContain(409);
      expect(outcome.text).not.toContain('REPRESENTATIVE_FACTS_MISMATCH');
    }
  });

  test('입력 상한 95%를 넘으면 블록만 빼고 같은 프롬프트로 부른다', async () => {
    const { __sajuCompatShinsalTestUtils: utils } = await import('../../worker/routes/saju-compat-basic.js');
    const { sajuCompatResponseSchema } = await import('../../worker/lib/saju-compat-schema.js');
    const schema = sajuCompatResponseSchema('core', k);
    const options = { issues: ['overview'], shinsalFacts: block };
    const base = lib.buildSajuCompatPrompt('core', k, { issues: ['overview'] });
    expect(utils.groupPrompt('core', k, options, 'system', schema)).toBe(lib.buildSajuCompatPrompt('core', k, options));
    const room = utils.budget - utils.estimatePromptTokens(base) - utils.estimatePromptTokens(JSON.stringify(schema));
    expect(utils.groupPrompt('core', k, options, '가'.repeat(room), schema)).toBe(base);
    expect(utils.groupPrompt('core', k, { issues: ['overview'] }, 'system', schema)).toBe(base);
  });
});

test('결제 확인이 안 되면 402 이고 LLM 도 DB 행도 없다', async () => {
  mode = 'denied';
  expect((await start()).status).toBe(402);
  expect(provider).not.toHaveBeenCalled();
  expect(docs).toHaveLength(0);
});

test('엔진 계약을 벗어난 facts·requestId 없는 요청은 결제 확인 전에 422/400 으로 막는다', async () => {
  const tampered = clone(original());
  tampered.facts.score.display += 1;
  const bad = await post(tampered);
  expect(bad.status).toBe(422);
  expect((await bad.json()).code).toBe('SAJU_COMPAT_INPUT_INVALID');
  expect([400, 422]).toContain((await post({ ...original(), requestId: '' })).status);
  expect(accessCalls).toHaveLength(0);
  expect(provider).not.toHaveBeenCalled();
});

test('같은 requestId 는 한 건만 만들고, 다른 입력으로 재사용하면 409, 다른 계정·환불은 재개를 막는다', async () => {
  expect((await drive()).status).toBe(200);
  const other = requestBody(...samplePairs(32, 1)[0], 'friend', '바다');
  expect((await post({ ...other, requestId: 'compat-request-0001', transactionId: 'paid-pass' })).status).toBe(409);
  expect(docs).toHaveLength(1);
  userId = 'other-user';
  expect((await resume()).status).toBe(404);
  userId = owner;
  revoked = true;
  expect((await resume()).status).toBe(403);
});

test.each(['isMock', 'notJson', 'throws', 'notOk'])('%s 응답은 가짜 완료 없이 그룹당 두 번만 시도하고 검수 대기로 남는다', async (kind) => {
  let coreCalls = 0;
  plan.core = async () => {
    coreCalls += 1;
    if (kind === 'throws') throw Error('timeout');
    if (kind === 'notOk') return { ok: false };
    if (kind === 'notJson') return { ok: true, provider: 'gemini', model: 'gemini-2.5-flash', text: '죄송합니다. 답변을 만들 수 없습니다.' };
    return { ...reply('core'), isMock: true, provider: 'mock' };
  };
  let response = await start();
  for (let i = 0; i < 12 && response.status === 202 && !(await response.clone().json()).reviewRequired; i += 1) response = await resume();
  expect(response.status).toBe(202);
  expect(await response.json()).toMatchObject({ reviewRequired: true, retryable: false });
  expect(coreCalls).toBe(2);
  expect(provider).toHaveBeenCalledTimes(2); // 첫 그룹이 소진되면 바로 검수 대기 — 더 호출하지 않는다.
  expect(docs[0].premiumStatus).not.toBe('completed');
  expect(docs[0].metadata?.result).toBeUndefined();
});

test('분량이 짧으면 한 번 보강을 요청해 받아들이고, 보강본도 분량으로 거부하지 않는다', async () => {
  const prompts = [];
  let calls = 0;
  plan.core = async (prompt) => { prompts.push(prompt); calls += 1; return reply('core', { scale: 0.25 }); };
  const response = await drive();
  expect(response.status).toBe(200);
  expect(calls).toBe(2);
  expect(prompts[0]).not.toContain('[보강 요청]');
  expect(prompts[1]).toContain('[보강 요청]');
  const data = await response.json();
  expect(data.narrative.overview.length).toBeGreaterThan(30);
  expect(data.meta.missing).toEqual([]);
});

test('1차에서 빠진 항목은 2차가 실패해도 1차 부분 결과로 완료하고 결손을 기록한다', async () => {
  let calls = 0;
  plan.core = async () => { calls += 1; if (calls === 1) return reply('core', { skip: ['detailCards.longTerm'] }); throw Error('lost'); };
  const response = await drive();
  expect(response.status).toBe(200);
  const data = await response.json();
  expect(calls).toBe(2);
  expect(data.meta.missing).toEqual(['detailCards.longTerm']);
  expect(data.narrative.detailCards.emotionRhythm.length).toBeGreaterThan(30);
});

test('최종 저장이 실패해도 재개하면 같은 결과를 되살리고 LLM 을 다시 부르지 않는다', async () => {
  for (const kind of ['throw', 'null', 'confirm']) {
    docs = []; fault = null; provider.mockClear();
    await start(); await resume(); await resume(); // 3그룹까지 만들고 마지막 그룹의 최종 저장에서 실패시킨다.
    fault = { kind };
    const response = await resume();
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ ok: false, retryable: true, reason: 'RESULT_STORAGE_UNAVAILABLE' });
    expect((await resume()).status).toBe(200);
    expect(provider).toHaveBeenCalledTimes(4);
  }
});

describe('보관함', () => {
  const completed = async () => { const response = await drive(); expect(response.status).toBe(200); provider.mockClear(); return docs[0].executionKey; };

  test('목록은 요약만, 상세는 스냅샷 전체이며 둘 다 LLM 을 부르지 않고 원본 요청·원문 응답을 싣지 않는다', async () => {
    const id = await completed();
    const list = await call('/archive', { method: 'GET' });
    expect(list.status).toBe(200);
    const items = (await list.json()).items;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ resultId: id, compatType: 'love', partnerName: '하늘', schemaVersion: 2, score: body.facts.score.display, grade: body.facts.grade.code });
    expect(Object.keys(items[0]).sort()).toEqual(['compatType', 'createdAt', 'generatedAt', 'grade', 'partnerName', 'partnerKey', 'pastLifeGrade', 'resultId', 'schemaVersion', 'score', 'selfKey'].sort());
    const detail = await call(`/archive/${encodeURIComponent(id)}`, { method: 'GET' });
    expect(detail.status).toBe(200);
    const text = await detail.text();
    const data = JSON.parse(text);
    expect(data).toMatchObject({ ok: true, resultId: id, result: { type: 'saju-compat-basic', schemaVersion: 2 } });
    expect(data.result.narrative.overview.length).toBeGreaterThan(30);
    expect(text).not.toMatch(/paidNarrative|rawResponses|compat-request-0001|paid-pass/);
    expect(provider).not.toHaveBeenCalled();
  });

  test('다른 계정은 목록이 비고 상세는 404, 형식이 틀린 id 도 404, 환불·취소는 403, 미완료는 안 보인다', async () => {
    const id = await completed();
    userId = 'other-user';
    expect((await (await call('/archive', { method: 'GET' })).json()).items).toEqual([]);
    expect((await call(`/archive/${id}`, { method: 'GET' })).status).toBe(404);
    userId = owner;
    expect((await call('/archive/short', { method: 'GET' })).status).toBe(404);
    expect((await call(`/archive/${'x'.repeat(30)}`, { method: 'GET' })).status).toBe(404);
    revoked = true;
    const blocked = await call(`/archive/${id}`, { method: 'GET' });
    expect(blocked.status).toBe(403);
    expect(await blocked.json()).toMatchObject({ ok: false, reason: 'PAYMENT_REVOKED' });
    revoked = false;
    docs[0].premiumStatus = 'pending';
    expect((await (await call('/archive', { method: 'GET' })).json()).items).toEqual([]);
    expect((await call(`/archive/${id}`, { method: 'GET' })).status).toBe(404);
  });

  test('쓰기 메서드와 모르는 경로는 막는다', async () => {
    expect((await call('/archive', { method: 'POST' })).status).toBe(405);
    expect((await call('/archive/abcdefgh12', { method: 'DELETE' })).status).toBe(405);
    expect((await call('/nothing', { method: 'GET' })).status).toBe(404);
  });
});

describe('두 사람의 타고난 성향으로 여는 새 납품(2-3b)', () => {
  const ON = { TRAIT_PROFILE_V2: 'saju-compat' };
  const postAt = (env, payload) => route(new Request('https://mock.test/api/saju-compat-basic/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }), env);
  async function run(startEnv, resumeEnv) {
    let response = await postAt(startEnv, original());
    for (let i = 0; i < 12 && response.status === 202; i += 1) response = await postAt(resumeEnv, { resumeResultId: docs[0].executionKey });
    return response;
  }
  test('스위치를 중간에 꺼도 저장한 성향으로 끝나고, 빠진 성향은 총평 첫 문장 뒤에 들어가며, 결과에는 묶음이 남지 않는다', async () => {
    const response = await run(ON, {});
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.narrative.overview).toMatch(/^[^\n]+\n\n먼저 어떤 분인지부터 말할게요\.[\s\S]*상대는 이런 사람이에요\./u);
    expect(result).not.toHaveProperty('traitReading');
    expect(JSON.stringify(docs[0].metadata.result)).not.toMatch(/trait-pack/u);
    expect(docs[0].metadata.paidNarrative.traitReading.traitFirst).toBe('v2');
    expect(provider.mock.calls.every(([, , options]) => options.systemPrompt.includes('answer-voice-v6'))).toBe(true);
  });
  test('이미 시작한 납품은 스위치를 켜도 예전 방식으로 끝난다', async () => {
    expect((await run({}, ON)).status).toBe(200);
    expect(docs[0].metadata.paidNarrative).not.toHaveProperty('traitReading');
    expect(docs[0].metadata.result.narrative.overview).not.toMatch(/먼저 어떤 분인지부터/u);
    expect(provider.mock.calls.some(([, prompt]) => prompt.includes('[타고난 성향'))).toBe(false);
  });
});
