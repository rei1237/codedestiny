import assert from 'node:assert/strict';
import { test } from 'node:test';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { setTimeout as delay } from 'node:timers/promises';
import { createMockApiServer } from '../../scripts/mock-dev-api.mjs';

const path = '/api/mock/yeoni-beauty';
const choices = {
  profileId: 'mock-beauty-ready', goal: 'moisturizing', texturePreference: 'rich',
  fragrancePreference: 'fragrance_free', budgetKRW: null, routineMinutes: 10,
};

async function preview(t) {
  const server = createMockApiServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  });
  const base = `http://127.0.0.1:${server.address().port}${path}`;
  return async (operation, body, cookie, scenario) => {
    const response = await fetch(`${base}/${operation}`, body ? {
      method: 'POST', body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}),
        ...(scenario ? { 'x-mock-scenario': scenario } : {}) },
    } : undefined);
    assert.equal(response.headers.get('x-code-destiny-mock'), '1');
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
    return { status: response.status, data: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] };
  };
}

async function poll(request, order, cookie, state) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const current = await request('status', order, cookie);
    if (current.data.state === state) return current.data;
    await delay(25);
  }
  assert.fail(`Order did not reach ${state}`);
}

test('a mock order confirms once, displays real steps and reloads a saved v2 result for its owner', async t => {
  const request = await preview(t);
  assert.equal((await request('entry')).data.mock, true);
  const checkout = await request('checkout', choices);
  assert.equal(checkout.status, 201);
  assert.equal(checkout.data.amount, 20000);
  assert.equal(checkout.data.payment, 'unconfirmed');
  assert.equal(checkout.data.state, 'review');
  const order = { orderId: checkout.data.orderId };
  assert.equal((await request('read', order, checkout.cookie)).status, 404);
  assert.equal((await request('confirm', order)).status, 404);
  const confirmation = await request('confirm', order, checkout.cookie);
  assert.equal(confirmation.status, 202);
  assert.equal(confirmation.data.state, 'paymentChecking');
  await request('confirm', order, checkout.cookie);
  const saved = await poll(request, order, checkout.cookie, 'delivered');
  assert.equal(saved.payment, 'verified');
  assert.deepEqual(saved.phases, ['paymentChecking', 'checkingInput', 'generating', 'saving', 'delivered']);
  assert.equal(saved.result.version, 2);
  assert.equal(saved.result.priorities[0].candidateId, 'familiar-moisturizer');
  assert.equal(saved.result.finishedProducts[0].candidateId, 'cerave-us-moisturizing-cream');
  assert.deepEqual((await request('latest', {}, checkout.cookie)).data.result, saved.result);
  assert.equal((await request('status', order)).status, 404);
  assert.equal((await request('cancel', order, checkout.cookie)).status, 409);
  assert.equal((await request('delete', order, checkout.cookie)).data.state, 'deleted');
  assert.equal((await request('status', order, checkout.cookie)).data.result, undefined);
});

test('failed results stay undelivered and owner cancellation clears the verified mock proof', async t => {
  const request = await preview(t);
  assert.equal((await request('checkout', { ...choices, healthHistory: 'excluded' })).status, 400);
  assert.equal((await request('checkout', { ...choices, profileId: 'mock-beauty-pending' })).data.code, 'THEME_PENDING');
  const checkout = await request('checkout', choices, null, 'beauty-generation-failure');
  const unrelated = await request('checkout', choices);
  const order = { orderId: checkout.data.orderId };
  assert.equal((await request('cancel', order, unrelated.cookie)).status, 404);
  await request('confirm', order, checkout.cookie);
  const failure = await poll(request, order, checkout.cookie, 'failed');
  assert.equal(failure.payment, 'verified');
  assert.equal(failure.result, undefined);
  assert.deepEqual(failure.phases, ['paymentChecking', 'checkingInput', 'generating', 'failed']);
  assert.equal((await request('confirm', order, checkout.cookie)).data.state, 'failed');
  const cancelled = await request('cancel', order, checkout.cookie);
  assert.equal(cancelled.data.state, 'cancelled');
  assert.equal(cancelled.data.payment, 'restored');
  assert.equal((await request('status', order, checkout.cookie)).data.result, undefined);
});

test('signature tile remains inert in the production shell and opens the direct route on the mock server', async () => {
  const document = await readFile(new URL('../../public/ggulggul/index.html', import.meta.url), 'utf8');
  const template = document.match(/<template id="yeoniBeautyMockCard">([\s\S]*?)<\/template>\s*<script>([\s\S]*?)<\/script>/);
  assert.match(template?.[1] ?? '', /href="\/yeoni-beauty\//);
  assert.match(template[1], /loading="lazy"/);
  let reveal = 0;
  let requests = 0;
  const card = { content: {}, replaceWith() { reveal++; } };
  const run = (hostname, mock) => runInNewContext(template[2], {
    location: { hostname },
    document: { getElementById: () => card },
    fetch: async url => {
      requests++;
      assert.equal(url, '/api/mock/yeoni-beauty/entry');
      return { ok: true, headers: { get: () => mock ? '1' : null } };
    },
  });
  run('code-destiny.com', false);
  assert.equal(requests, 0);
  run('127.0.0.1', false);
  await delay(0);
  assert.equal(reveal, 0);
  run('127.0.0.1', true);
  await delay(0);
  assert.equal(reveal, 1);
});
