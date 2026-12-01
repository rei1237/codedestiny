/** @jest-environment node */
import { jest } from '@jest/globals';
import {
  createYeoniBeautyDataService,
  handleYeoniBeautyDataRequest,
} from '../../worker/yeoni-beauty/data.js';
import { deriveYeoniBeautyTheme, readYeoniBeautyProfile } from '../../worker/yeoni-beauty/profile.js';
import { createYeoniBeautyMongoStore, deleteYeoniBeautyAccountData, YEONI_BEAUTY_COLLECTION } from '../../worker/yeoni-beauty/repository.js';
import { YEONI_BEAUTY_PRODUCT } from '../../lib/lifestyle/yeoni-beauty-contract.mjs';
import { mockBeautyPlanner } from '../../worker/yeoni-beauty/generation.js';

const buyer = '000000000000000000000001';
const other = '000000000000000000000002';
const orderId = 'mock-order-1';
const inputs = { profileId: 'private-profile', goal: 'moisturizing' };
const profile = {
  name: 'private-name', gender: 'private-gender', history: 'private-health',
  birth: { year: 1992, month: 5, day: 17, hour: 12, minute: 30, timeUnknown: false, calType: 'solar' },
  location: { label: 'private-location', tz: 'Asia/Seoul', lng: 126.978 },
};

function fixture(planner = mockBeautyPlanner) {
  const rows = new Map();
  const values = (filter) => {
    const row = rows.get(filter._id);
    if (!row || row.userId !== filter.userId) return null;
    const state = filter['delivery.state'];
    if (filter['generation.runId'] && row.generation.runId !== filter['generation.runId']) return null;
    if (typeof state === 'string' && row.delivery.state !== state) return null;
    if (state?.$ne === row.delivery.state) return null;
    return row;
  };
  const collection = {
    findOne: jest.fn(filter => structuredClone(values(filter))),
    findOneAndUpdate: jest.fn(async (filter, update, options) => {
      let row = values(filter);
      if (options.upsert && !row) {
        row = { ...filter, ...structuredClone(update.$setOnInsert) };
        rows.set(row._id, row);
      }
      if (row && update.$unset) {
        for (const key of Object.keys(update.$unset)) {
          const [field, child] = key.split('.');
          if (child) delete row[field]?.[child];
          else delete row[field];
        }
        row.delivery.state = update.$set['delivery.state'];
        row.delivery.deletedAt = update.$set['delivery.deletedAt'];
      }
      if (row && update.$set && !update.$unset) Object.assign(row, structuredClone(update.$set));
      return structuredClone(row);
    }),
    updateMany: jest.fn(),
    deleteMany: jest.fn(async ({ userId }) => {
      for (const [id, row] of rows) if (row.userId === userId) rows.delete(id);
    }),
  };
  const db = { collection: jest.fn(() => collection) };
  const payment = {
    userId: buyer, orderId, featureKey: YEONI_BEAUTY_PRODUCT.key, ref: 'mock-receipt',
    productVersion: 1, inputVersion: 1, state: 'verified', amount: YEONI_BEAUTY_PRODUCT.priceKRW,
    currency: 'KRW', method: 'single_purchase', policyVersions: { terms: '2026-11-05', privacy: '2026-11-28' },
    phone: 'private-phone', email: 'private-email', address: 'private-address',
  };
  const loadProfile = jest.fn((user, id) => user === buyer && id === inputs.profileId ? profile : null);
  const readReceipt = jest.fn((user, id) => user === buyer && id === orderId ? payment : null);
  const service = createYeoniBeautyDataService({
    planner, provider: 'mock',
    store: createYeoniBeautyMongoStore(db, user => user), loadProfile, readReceipt,
    clock: () => new Date('2026-11-29T00:00:00.000Z'),
  });
  return { rows, collection, db, payment, service, loadProfile, readReceipt };
}

const request = (body, { query = '', headers = { 'content-type': 'application/json' }, method = 'POST' } = {}) =>
  new Request(`https://example.test/api/mock/yeoni-beauty${query}`, { method, headers, body });

test('uses owner-scoped birth fields and only returns the approved theme', async () => {
  const lean = jest.fn(async () => profile);
  const select = jest.fn(() => ({ lean }));
  const ProfileCard = { findOne: jest.fn(() => ({ select })) };
  expect(await readYeoniBeautyProfile(ProfileCard, buyer, inputs.profileId)).toBe(profile);
  expect(ProfileCard.findOne).toHaveBeenCalledWith({ userId: buyer, profileId: inputs.profileId });
  expect(select.mock.calls[0][0]).toContain('birth.timeUnknown');
  expect(select.mock.calls[0][0]).not.toMatch(/name|gender|email|history|location\.lat/);
  expect(deriveYeoniBeautyTheme(profile)).toStrictEqual({
    candidates: expect.arrayContaining([expect.any(String)]),
    calculationVersion: 'saju-natal-v2:local-mean-minute-shift23-v1:saju-gyeokguk-authority-v1',
  });
  expect(deriveYeoniBeautyTheme({ ...profile, birth: { ...profile.birth, timeUnknown: true } })).toBeNull();
  expect(deriveYeoniBeautyTheme({ ...profile, location: { ...profile.location, label: '' } })).toBeNull();
});

test('rejects unsupported fields before touching payment/profile/storage and never logs the payload', async () => {
  const f = fixture();
  const errorLog = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const rejected = await handleYeoniBeautyDataRequest(request(JSON.stringify({ ...inputs,
      allergies: ['private-allergy'], facePhoto: 'private-image',
    })), { ...f, userId: buyer, orderId, operation: 'submit' });
    expect(rejected.status).toBe(400);
    expect(await rejected.json()).toStrictEqual({ ok: false, code: 'INVALID_INPUT' });
    expect(rejected.headers.get('cache-control')).toBe('private, no-store');
    expect(rejected.headers.get('x-robots-tag')).toBe('noindex, nofollow, noarchive');
    expect(f.loadProfile).not.toHaveBeenCalled();
    expect(f.readReceipt).not.toHaveBeenCalled();
    expect(f.collection.findOne).not.toHaveBeenCalled();
    expect(errorLog).not.toHaveBeenCalled();
  } finally {
    errorLog.mockRestore();
  }
});

test('rejects URL input, unauthenticated reads, non-JSON data and oversized streams', async () => {
  const f = fixture();
  const context = { ...f, userId: buyer, orderId, operation: 'submit' };
  expect((await handleYeoniBeautyDataRequest(request('{}', { query: '?input=private' }), context)).status).toBe(400);
  expect((await handleYeoniBeautyDataRequest(request('{}'), { ...context, userId: null, operation: 'read' })).status).toBe(401);
  expect((await handleYeoniBeautyDataRequest(request('x', { headers: { 'content-type': 'text/plain' } }), context)).status).toBe(415);
  expect((await handleYeoniBeautyDataRequest(request(JSON.stringify({ junk: '가'.repeat(2000) })), context)).status).toBe(413);
  expect((await handleYeoniBeautyDataRequest(request('{broken'), context)).status).toBe(400);
  expect(f.loadProfile).not.toHaveBeenCalled();
  expect(f.collection.findOne).not.toHaveBeenCalled();
});

test('stores only the pinned order and minimum content, and never returns the private input', async () => {
  const f = fixture();
  const first = await f.service.submit(buyer, orderId, inputs);
  expect(first).toMatchObject({ status: 200, data: { ok: true, state: 'delivered', orderId } });
  expect(Object.keys(first.data).sort()).toEqual(['ok', 'orderId', 'result', 'state']);
  const stored = f.rows.get(`${buyer}:${orderId}`);
  expect(stored).toMatchObject({
    purchase: { orderId, featureKey: YEONI_BEAUTY_PRODUCT.key, productVersion: 1, inputVersion: 1,
      amount: YEONI_BEAUTY_PRODUCT.priceKRW, currency: 'KRW', method: 'single_purchase', policyVersions: f.payment.policyVersions },
    input: { version: 1, preferences: { goal: 'moisturizing', texturePreference: 'unknown', routineMinutes: 'unknown' } },
    payment: { receiptRef: 'mock-receipt', stateAtPurchase: 'verified' },
    generation: { state: 'completed', provider: 'mock', attempts: [{ number: 1, state: 'completed' }] },
    delivery: { state: 'delivered' },
    settlement: { historyRef: 'mock-receipt' },
  });
  expect(JSON.stringify(stored)).not.toMatch(/private-|1992|location|birth|profileId|historyText/);
  expect((await f.service.submit(buyer, orderId, { profileId: 'gone-profile', goal: 'daytime' })).data).toEqual(first.data);
  expect(f.loadProfile).toHaveBeenCalledTimes(1);
  expect(f.collection.findOneAndUpdate).toHaveBeenCalledTimes(2);
});

test('requires a verified purchase, rejects a foreign profile, and leaves pending analysis unsaved', async () => {
  const f = fixture();
  expect((await f.service.submit(other, orderId, inputs)).status).toBe(404);
  expect((await f.service.submit(buyer, orderId, { profileId: 'foreign-profile' })).data.code).toBe('PROFILE_NOT_FOUND');
  f.loadProfile.mockReturnValueOnce({ ...profile, birth: { ...profile.birth, timeUnknown: true } });
  expect((await f.service.submit(buyer, orderId, inputs)).data.code).toBe('THEME_PENDING');
  expect(f.collection.findOneAndUpdate).not.toHaveBeenCalled();
});

test('protects access by owner and current purchase proof, and erases content without replacing the order', async () => {
  const f = fixture();
  await f.service.submit(buyer, orderId, inputs);
  expect((await f.service.read(other, orderId)).status).toBe(404);
  expect((await f.service.delete(other, orderId)).status).toBe(404);
  f.payment.state = 'refunded';
  expect((await f.service.read(buyer, orderId)).data).toStrictEqual({ ok: true, orderId, state: 'unavailable' });
  expect((await f.service.delete(buyer, orderId)).data.state).toBe('deleted');
  expect((await f.service.delete(buyer, orderId)).data.state).toBe('deleted');
  f.payment.state = 'verified';
  expect((await f.service.submit(buyer, orderId, inputs)).data.state).toBe('deleted');
  const stored = f.rows.get(`${buyer}:${orderId}`);
  expect(stored).not.toHaveProperty('input');
  expect(stored).not.toHaveProperty('result');
  expect(stored.generation).not.toHaveProperty('plan');
  expect(stored.purchase.orderId).toBe(orderId);
  expect(stored.settlement.historyRef).toBe(f.payment.ref);
  expect(f.loadProfile).toHaveBeenCalledTimes(1);
});

test('withdrawal removes only the owner’s delivery data and never writes the payment ledger', async () => {
  const f = fixture();
  await f.service.submit(buyer, orderId, inputs);
  f.rows.set(`${other}:${orderId}`, { userId: other });
  const originalPayment = structuredClone(f.payment);
  await deleteYeoniBeautyAccountData(f.db, buyer);
  expect(f.db.collection).toHaveBeenLastCalledWith(YEONI_BEAUTY_COLLECTION);
  expect(f.collection.deleteMany).toHaveBeenCalledWith({
    userId: buyer, _id: { $gte: `${buyer}:`, $lt: `${buyer};` }, featureKey: { $exists: false },
  }, { maxTimeMS: 8000 });
  expect(f.rows.has(`${other}:${orderId}`)).toBe(true);
  expect((await f.service.read(buyer, orderId)).status).toBe(404);
  expect(f.payment).toEqual(originalPayment);
});

test('failed validation records two attempts without a result and does not restart that order', async () => {
  const planner = jest.fn(() => '{"summary":"무조건 안전"}');
  const f = fixture(planner);
  expect((await f.service.submit(buyer, orderId, inputs)).data).toEqual({
    ok: false, orderId, state: 'failed', code: 'RESULT_UNAVAILABLE',
  });
  expect((await f.service.read(buyer, orderId)).status).toBe(503);
  expect((await f.service.submit(buyer, orderId, inputs)).status).toBe(503);
  expect(planner).toHaveBeenCalledTimes(2);
  expect(f.rows.get(`${buyer}:${orderId}`)).toMatchObject({
    delivery: { state: 'failed' }, generation: { state: 'failed', attempts: [{ state: 'failed' }, { state: 'failed' }] },
  });
  expect(f.rows.get(`${buyer}:${orderId}`)).not.toHaveProperty('result');
});

test('competing submits share one generation, and deletion prevents a late result write', async () => {
  let release;
  let started;
  const ready = new Promise(resolve => { started = resolve; });
  const wait = new Promise(resolve => { release = resolve; });
  const planner = jest.fn(async wire => {
    started();
    await wait;
    return mockBeautyPlanner(wire);
  });
  const f = fixture(planner);
  const first = f.service.submit(buyer, orderId, inputs);
  await ready;
  expect((await f.service.submit(buyer, orderId, inputs)).data.state).toBe('generating');
  await f.service.delete(buyer, orderId);
  release();
  expect((await first).data.state).toBe('deleted');
  expect(planner).toHaveBeenCalledTimes(1);
  expect(f.rows.get(`${buyer}:${orderId}`)).not.toHaveProperty('result');
});

test('preserves the verified price of existing purchases and continues to read stored v1 results', async () => {
  const f = fixture();
  f.payment.amount = 20000;
  const previousOrder = await f.service.submit(buyer, orderId, inputs);
  expect(previousOrder.data.state).toBe('delivered');
  expect(f.rows.get(`${buyer}:${orderId}`).purchase.amount).toBe(20000);
  f.payment.amount = YEONI_BEAUTY_PRODUCT.priceKRW;
  expect((await f.service.read(buyer, orderId)).data.state).toBe('unavailable');
  f.payment.amount = 20000;
  const theme = { candidates: ['wood'], calculationVersion: 'mock-v1' };
  const guidance = { candidateId: 'mock-product-label', guidance: '가상 예시' };
  const legacy = {
    version: 1, summary: '이전 버전', theme: { ...theme, explanation: '전통 테마' },
    routine: [guidance], selectionCriteria: ['기준'], precautions: ['주의'], alternative: guidance,
    contentVersion: 'mock-beauty-content-v1',
  };
  f.rows.set(`${buyer}:${orderId}`, {
    userId: buyer, purchase: { productVersion: 1, inputVersion: 1, amount: 20000, currency: 'KRW', method: 'single_purchase' },
    payment: { receiptRef: f.payment.ref },
    delivery: { state: 'delivered' }, input: { theme }, result: legacy,
  });
  expect((await f.service.read(buyer, orderId)).data.result).toEqual(legacy);
});
