import { jest } from '@jest/globals';
let assertPrepared, dispatch;
beforeAll(async () => ({ assertGgulDeliveryPrepared: assertPrepared, dispatchPaidGgulPurchase: dispatch } = await import('../../worker/payments/ggul-delivery.js')));
const env = { GGUL_DELIVERY_QUEUE: {} }, purchase = { userId: 'owner', featureKey: 'tarot-mindscan', requestId: 'same-purchase' };
function dependencies(ready = true) {
  return {
    narrative: { isPaidNarrativeIntentFeature: key => key === 'tarot-mindscan', hasPaidNarrativeIntent: jest.fn().mockResolvedValue(ready), promotePaidIntentForPurchase: jest.fn().mockResolvedValue({ outcome: 'promoted' }) },
    prepared: { supportedPreparedGgulFeature: key => key === 'new-year-ai-consultation', hasPreparedGgulPurchase: jest.fn().mockResolvedValue(ready), enqueuePreparedGgulPurchase: jest.fn().mockResolvedValue(true) },
  };
}
test.each(['tarot-mindscan', 'new-year-ai-consultation'])('missing durable %s input blocks a new checkout', async featureKey => {
  await expect(assertPrepared(env, { ...purchase, featureKey }, dependencies(false))).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
});
test('storage outage also fails closed instead of assuming a saved input', async () => {
  const deps = dependencies(); deps.narrative.hasPaidNarrativeIntent.mockRejectedValue(new Error('db'));
  await expect(assertPrepared(env, purchase, deps)).rejects.toThrow('db');
});
test('saved input allows checkout and preserves its purchase identity', async () => {
  const deps = dependencies(); await assertPrepared(env, purchase, deps);
  expect(deps.narrative.hasPaidNarrativeIntent).toHaveBeenCalledWith(env, purchase);
});
test('card/pass/monthly triggers use the same owner-bound admission without charging', async () => {
  for (const status of ['paid', undefined]) {
    const deps = dependencies(); await dispatch(env, { ...purchase, status }, deps);
    expect(deps.narrative.promotePaidIntentForPurchase).toHaveBeenCalledWith(env, purchase);
    expect(deps.prepared.enqueuePreparedGgulPurchase).toHaveBeenCalledWith(env, purchase);
  }
});
test.each(['pending', 'cancelled', 'refunded'])('%s order never starts delivery', async status => {
  const deps = dependencies(); await dispatch(env, { ...purchase, status }, deps);
  expect(deps.narrative.promotePaidIntentForPurchase).not.toHaveBeenCalled();
});
test('an admission outage cannot turn an already-paid order into checkout failure', async () => {
  const deps = dependencies(); deps.narrative.promotePaidIntentForPurchase.mockRejectedValue(new Error('db'));
  await expect(dispatch(env, purchase, deps)).resolves.toBeUndefined();
  expect(deps.prepared.enqueuePreparedGgulPurchase).toHaveBeenCalled();
});
test('gift and unbound legacy environments keep their existing contract', async () => {
  const deps = dependencies(false);
  await assertPrepared({}, purchase, deps); await dispatch({}, purchase, deps);
  await assertPrepared(env, { ...purchase, purchaseType: 'GIFT' }, deps);
  await dispatch(env, { ...purchase, purchaseType: 'GIFT' }, deps);
  expect(deps.narrative.hasPaidNarrativeIntent).not.toHaveBeenCalled();
  expect(deps.narrative.promotePaidIntentForPurchase).not.toHaveBeenCalled();
});
