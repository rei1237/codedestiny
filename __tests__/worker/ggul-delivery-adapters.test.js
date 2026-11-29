import { jest } from '@jest/globals';
const find = jest.fn(() => ({ lean: async () => ({ status: 'partial' }) }));
const nativeFind = jest.fn(() => ({select(){return this;},lean:async()=>null}));
jest.unstable_mockModule('../../worker/toss/models.js', () => ({TossNativeConsultation:{findOne:nativeFind}}));
jest.unstable_mockModule('../../worker/lib/db.js', () => ({ withMongoRetry: async (_env, work) => work() }));
jest.unstable_mockModule('../../worker/lib/models.js', () => Object.fromEntries(['SukuyoCompatibilityAiConsultation','ServiceExecutionTransaction','MasterLoveCodexSession','FusionFortuneConsultation','ZiweiDeepReport'].map(key => [key, { findOne: find }])));
jest.unstable_mockModule('../../worker/lib/consultation-recovery-task.js', () => ({ loadConsultationRecoveryAdapter: jest.fn() }));
jest.unstable_mockModule('../../worker/lib/paid-narrative-adapters.js', () => ({ loadPaidNarrativeAdapter: jest.fn() }));
jest.unstable_mockModule('../../worker/lib/paid-narrative-delivery.js', () => ({ resumePaidNarrativeOnServer: jest.fn() }));
let state, readGgulDelivery, GGUL_QUEUE_SERVICES, isTossGgulDelivery;
beforeAll(async () => { ({ggulDeliveryState: state, readGgulDelivery, GGUL_QUEUE_SERVICES, isTossGgulDelivery} = await import('../../worker/lib/ggul-delivery-adapters.js')); });
const now = Date.now(), day = 86400000;
beforeEach(() => find.mockClear());

test.each([
  {accessSource:'toss'}, {accessType:'toss'}, {tossNative:true}, {deliveryMeta:{tossIntentId:'native'}},
  {result:{namingPrompt:{tossIntentId:'native'}}}, {metadata:{tossPaidNarrative:true}},
  {metadata:{paidNarrative:{input:{accessSource:'toss'}}}},
])('original Toss provenance stays outside the web outbox: %j', async row => {
  expect(await isTossGgulDelivery({}, {service:'new-year-ai'}, row)).toBe(true);
});

test('Fusion checks immutable Toss provenance by owner and original request, and fails closed on a read error', async () => {
  const job={service:'fusion-fortune',userId:'owner'}, row={idempotencyKey:'original'};
  nativeFind.mockReturnValueOnce({select(){return this;},lean:async()=>({_id:'native'})});
  expect(await isTossGgulDelivery({},job,row)).toBe(true);
  expect(nativeFind).toHaveBeenLastCalledWith({nativeService:'fusion',ownerId:'owner',requestId:'original'});
  expect(await isTossGgulDelivery({},job,row)).toBe(false);
  nativeFind.mockImplementationOnce(()=>{throw new Error('unavailable');});
  await expect(isTossGgulDelivery({},job,row)).rejects.toThrow('unavailable');
  await expect(isTossGgulDelivery({},job,{})).rejects.toThrow('DELIVERY_SOURCE_REQUEST_REQUIRED');
  expect(await isTossGgulDelivery({}, {service:'new-year-ai'}, {accessType:'pass'})).toBe(false);
});
test.each(['pending','failed','refund_failed'])('refund %s remains an operational review obligation', refundStatus => expect(state({ status:'generating', refundStatus })).toBe('review_required'));
test('only confirmed cancellation is terminal; eligible/deferred refund stays tracked', () => {
  expect(state({ status:'refunded' })).toBe('cancelled');
  expect(state({ status:'partial', llmMeta:{ deliveryRefund:{status:'refunded'} } })).toBe('cancelled');
  expect(state({ status:'partial', llmMeta:{ refundEligibleAt:new Date() } })).toBe('review_required');
  expect(state({ status:'partial', llmMeta:{ deliveryRefund:{status:'failed'} } })).toBe('review_required');
});
test('original native seven day and narrative six day windows stop automatically, manual reopen is explicit', () => {
  expect(state({status:'partial',createdAt:new Date(now-6.5*day)},now)).toBe('pending');
  expect(state({status:'partial',metadata:{paidNarrative:{}},createdAt:new Date(now-6.5*day)},now)).toBe('review_required');
  expect(state({status:'partial',createdAt:new Date(now-8*day)},now)).toBe('review_required');
  expect(state({status:'partial',createdAt:new Date(now-8*day),llmMeta:{retryable:{reopenedAt:new Date(now-day)}}},now)).toBe('pending');
  expect(state({status:'partial',createdAt:new Date(now-8*day),deliveryMeta:{retryable:{reopenedAt:new Date(now-day)}}},now)).toBe('pending');
  expect(state({status:'completed',createdAt:new Date(now-100*day)},now)).toBe('completed');
});
test('Sukuyo original lookup uses Mongo id and owner; review-only records remain readable', async () => {
  await readGgulDelivery({}, {service:'sukuyo-compatibility-ai',userId:'owner',recordId:'mongo-id'});
  expect(find).toHaveBeenCalledWith({userId:'owner',_id:'mongo-id'});
  await readGgulDelivery({}, {service:'heukwol',userId:'owner',recordId:'execution'});
  expect(find).toHaveBeenLastCalledWith({userId:'owner',executionKey:'execution',featureKey:'heukwol-warning-consultation'});
});
test.each(['master-love-codex','fusion-fortune','ziwei-deep-report'])('%s dedicated identity is owner scoped and original completion is terminal', async service => {
  expect(GGUL_QUEUE_SERVICES).toContain(service);
  await readGgulDelivery({}, {service,userId:'owner',recordId:'record'});
  expect(find).toHaveBeenCalledWith({userId:'owner',id:'record'});
  expect(state({status:'completed'})).toBe('completed');
  expect(state({status:'partial',llmMeta:{recovery:{reviewRequired:true}}})).toBe('review_required');
});
