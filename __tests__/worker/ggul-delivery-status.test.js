import { jest } from '@jest/globals';
jest.unstable_mockModule('../../worker/lib/db.js', () => ({ connectDb: async () => {}, withMongoRetry: async (_env, fn) => fn() }));
const updateOne = jest.fn().mockResolvedValue({ matchedCount: 0 });
jest.unstable_mockModule('../../worker/lib/ggul-delivery-model.js', () => ({ GgulDeliveryJob: { updateOne } }));
jest.unstable_mockModule('../../worker/lib/record-library.js', () => ({ listRecords: jest.fn(), readRecord: jest.fn() }));
jest.unstable_mockModule('../../worker/lib/auth.js', () => ({ requireUserFromRequest: async () => ({ userId: 'signed-in-owner' }) }));
jest.unstable_mockModule('../../worker/lib/security/index.js', () => ({ enforceSensitiveEndpointSecurity: async () => ({ ok: true }) }));
let list, route, remove;
beforeAll(async () => {
  ({ listGgulDeliveryStatuses: list } = await import('../../worker/lib/ggul-delivery-status.js'));
  ({ handleRecordRoutes: route } = await import('../../worker/routes/records.js'));
  ({ deleteGgulDeliveryAccountData: remove } = await import('../../worker/lib/ggul-delivery-privacy.js'));
});
test('read-only status filters by owner and returns no private inputs or lease tokens', async () => {
  const find = jest.fn(() => ({ sort: () => ({ limit: () => ({ lean: async () => [
    { _id: 'saved-job', service: 'new-year-ai', recordId: 'r', status: 'pending', createdAt: new Date(), body: 'private', leaseToken: 'private-token' },
  ] }) }) }));
  const listPrepared = jest.fn().mockResolvedValue([{id:'intent', service:'life-book-ai',status:'pending',createdAt:new Date()}]);
  const rows = await list({}, 'owner', { model: { find }, listPrepared, listOrders: async () => [] });
  expect(find.mock.calls[0][0].userId).toBe('owner');
  expect(listPrepared).toHaveBeenCalledWith({}, 'owner');
  expect(JSON.stringify(rows)).not.toContain('private');
  expect(rows.find(row => row.id === 'intent').href).toBe('/records/');
});
test('view receipt updates only the authenticated owner and does not expose existence', async () => {
  updateOne.mockClear();
  const id = 'a'.repeat(64);
  const response = await route(new Request('https://example.com/api/records/delivery/viewed', {method:'POST',
    headers:{'Content-Type':'application/json'}, body:JSON.stringify({id,userId:'another-owner'})}), {});
  expect(response.status).toBe(200);
  expect(response.headers.get('Cache-Control')).toContain('no-store');
  expect(updateOne.mock.calls[0][0]).toEqual({_id:id,userId:'signed-in-owner',status:'completed'});
  expect(Object.keys(updateOne.mock.calls[0][1].$set)).toEqual(['lastViewedAt']);
});
test('invalid view receipt cannot modify storage', async () => {
  updateOne.mockClear();
  const response = await route(new Request('https://example.com/api/records/delivery/viewed',{method:'POST',
    headers:{'Content-Type':'application/json'},body:'{"id":{"$ne":null}}'}),{});
  expect(response.status).toBe(400); expect(updateOne).not.toHaveBeenCalled();
});
test('withdrawal deletes only this owner from the new outboxes', async () => {
  const calls = [];
  const deleteMany = jest.fn().mockResolvedValue({});
  await remove({collection:name=>({deleteMany:async query=>calls.push({name,query})})},'owner',{intents:{deleteMany}});
  expect(calls.map(item=>item.name)).toEqual(['ggul_delivery_jobs','ggul_prepared_deliveries']);
  expect(calls.every(item=>item.query.userId==='owner')).toBe(true);
  expect(deleteMany).toHaveBeenCalledWith({userId:'owner',status:'awaiting_payment',executionKey:/^paid-intent:/,'metadata.paidIntent':{$exists:true}});
});
