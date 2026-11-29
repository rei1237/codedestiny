import { jest } from '@jest/globals';
const enqueue = jest.fn();
jest.unstable_mockModule('../../worker/lib/ggul-delivery-queue.js', () => ({ enqueueGgulDelivery: enqueue }));
let deferStoredGgulDelivery, ggulNativeLeaseMs, ggulNativeBudgetMs, ggulNativeTimeoutMs, runWithGgulDeliveryWorker;
beforeAll(async () => { ({ deferStoredGgulDelivery, ggulNativeLeaseMs, ggulNativeBudgetMs, ggulNativeTimeoutMs } = await import('../../worker/lib/ggul-native-delivery.js')); ({runWithGgulDeliveryWorker} = await import('../../worker/lib/ggul-delivery-context.js')); });
beforeEach(() => enqueue.mockReset());
test('HTTP persists identifier-only work; a queue wave and admin never recursively publish', async () => {
  const env = { GGUL_DELIVERY_QUEUE: {} }; enqueue.mockResolvedValue(true);
  expect(await deferStoredGgulDelivery(env, 'new-year-ai', 'owner', 'record', 'pass')).toBe(true);
  expect(enqueue).toHaveBeenCalledWith(env, { service: 'new-year-ai', userId: 'owner', recordId: 'record' });
  enqueue.mockClear();
  expect(await runWithGgulDeliveryWorker(() => deferStoredGgulDelivery(env, 'new-year-ai', 'owner', 'record', 'pass'))).toBe(false);
  expect(await deferStoredGgulDelivery(env, 'new-year-ai', 'owner', 'record', 'admin')).toBe(false);
  expect(await deferStoredGgulDelivery({}, 'new-year-ai', 'owner', 'record', 'pass')).toBe(false);
  expect(enqueue).not.toHaveBeenCalled();
});
test('publication persistence error never falls through to provider/refund', async () => {
  enqueue.mockRejectedValue(new Error('db down'));
  await expect(deferStoredGgulDelivery({ GGUL_DELIVERY_QUEUE: {} }, 'new-year-ai', 'owner', 'record')).rejects.toMatchObject({ code: 'RESULT_STORAGE_UNAVAILABLE', resultId: 'record' });
});
test('HTTP honors the same 330 second lease; only queue gets 240 second generation budget', async () => {
  expect(ggulNativeLeaseMs({ GGUL_DELIVERY_QUEUE: {} }, 120000)).toBe(330000);
  expect(ggulNativeLeaseMs({}, 120000)).toBe(120000);
  expect(ggulNativeBudgetMs(45000)).toBe(45000);
  await runWithGgulDeliveryWorker(() => { expect(ggulNativeBudgetMs(45000)).toBe(240000); expect(ggulNativeTimeoutMs(999999,45000)).toBe(240000); expect(ggulNativeTimeoutMs(60000,45000)).toBe(60000); });
});
