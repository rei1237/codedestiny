import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNeoEducationMock, NEO_EDUCATION_MOCK_ORDER_IDS as ids } from '../../scripts/lib/mock-neo-education.mjs';
const call = (handler, route, body = {}, owner = 'mock-user') => {
  let result;
  assert.equal(handler(route, body, owner, (status, data) => { result = { status, data: structuredClone(data) }; }), true);
  return result;
};
test('mock surface is opt-in, requires mock login, never authenticates a real child or payment', () => {
  const off = createNeoEducationMock({ enabled: false });
  assert.equal(call(off, 'GET /api/neo-education/intake/profiles').status, 404);
  const handle = createNeoEducationMock({ enabled: true });
  assert.equal(call(handle, 'GET /api/neo-education/intake/profiles', {}, null).status, 401);
  const profiles = call(handle, 'GET /api/neo-education/intake/profiles').data;
  assert.equal(profiles.personalizationVerified, false); assert.equal(profiles.mockOnly, true);
  assert.equal(profiles.profiles.length, 2);
  for (const route of ['intake/prepare', 'prepare', 'fund']) assert.equal(call(handle, `POST /api/neo-education/${route}`).data.code, 'PRODUCT_SALE_DISABLED');
});
test('two aliases and eight-chapter example are process-local, read rejects wrong JSON body', () => {
  const handle = createNeoEducationMock({ enabled: true });
  const list = call(handle, 'POST /api/neo-education/list'); assert.equal(list.data.orders.length, 2);
  const result = call(handle, 'POST /api/neo-education/read', { orderId: ids[0] });
  assert.equal(result.data.result.isExample, true); assert.equal(result.data.paymentConfirmed, false);
  assert.equal(result.data.result.semanticReview.status, 'example-not-reviewed');
  assert.equal(call(handle, 'POST /api/neo-education/read', ids[0]).status, 400);
  assert.equal(call(handle, 'POST /api/neo-education/read', { orderId: 'other' }).status, 404);
});
test('controlled scenarios cover failure, retry, cancel, and consent withdrawal without producing a paid result', () => {
  const handle = createNeoEducationMock({ enabled: true });
  call(handle, 'POST /api/mock/neo-education', { state: 'failed' });
  assert.equal(call(handle, 'POST /api/neo-education/status', { orderId: ids[0] }).data.retryAllowed, true);
  assert.equal(call(handle, 'POST /api/neo-education/retry', { orderId: ids[0] }).data.state, 'queued');
  assert.equal(call(handle, 'POST /api/neo-education/cancel', { orderId: ids[0] }).data.state, 'cancelled');
  assert.equal(call(handle, 'POST /api/neo-education/read', { orderId: ids[0] }).status, 409);
  const profile = call(handle, 'GET /api/neo-education/intake/profiles').data.profiles[1];
  assert.equal(call(handle, 'POST /api/neo-education/intake/consent/revoke', { receiptId: profile.consentReceiptId }).status, 200);
  assert.equal(call(handle, 'POST /api/neo-education/read', { orderId: ids[1] }).status, 409);
  assert.equal(call(createNeoEducationMock({ enabled: true }), 'POST /api/neo-education/read', { orderId: ids[0] }).status, 200);
});
test('shared mock server retains loopback binding and explicit mock response headers', () => {
  const source = fs.readFileSync(new URL('../../scripts/mock-dev-api.mjs', import.meta.url), 'utf8');
  assert.match(source, /'X-Code-Destiny-Mock': '1'/);
  assert.match(source, /server\.listen\(port, '127\.0\.0\.1'/);
  assert.match(source, /neoEducationMock\(route, body, loggedIn/);
});
