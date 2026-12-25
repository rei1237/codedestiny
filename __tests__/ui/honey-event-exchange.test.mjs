import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { transformSync } from 'esbuild';
import { JSDOM } from 'jsdom';

const require = createRequire(import.meta.url);
const { code } = transformSync(readFileSync('app/points/HoneyExchange.tsx', 'utf8'), {
  jsx: 'automatic', loader: 'tsx', format: 'cjs', target: 'es2022',
});
const offer = { featureKey: 'test', title: '대상 상담', href: '/test/', price: 10000, stoneCost: 1000, maxQuantity: 150, maxDiscountKRW: 1500 };
const policy = { drops: 6, stones: 100, ttlMs: 30 * 86400000, minimumPrice: 10000, maxPercent: 20, directChatDrops: 30, consultations: [], eventConsultations: [offer] };
const wallet = { balance: 18, eventBalance: 12, legacyBalance: 6, eventStoneBalance: 0 };
const pendingKey = 'cd.honey-exchange.pending.account';

async function mount(t, { catalog = policy, balance = wallet, pending, post } = {}) {
  const dom = new JSDOM('<main></main>', { url: 'https://example.test/points/' });
  const { window } = dom;
  const { document, sessionStorage } = window;
  const previous = {};
  for (const [key, value] of Object.entries({ window, document, IS_REACT_ACT_ENVIRONMENT: true })) {
    previous[key] = globalThis[key];
    globalThis[key] = value;
  }
  if (pending) sessionStorage.setItem(pendingKey, JSON.stringify(pending));
  const sent = [], grants = [];
  const authFetch = async (url, init) => {
    if (url === '/api/honey/attendance') return { ok: true, json: async () => balance };
    assert.equal(url, '/api/honey/exchange');
    sent.push(JSON.parse(init.body));
    const data = post ? await post(sent) : {
      ok: true, source: sent[0].source, honeyBalance: 12, eventBalance: 6, legacyBalance: 6,
      eventStoneBalance: 100, stoneBalance: 42, granted: 100, expiresAt: '2030-01-01T00:00:00Z',
    };
    return { ok: data.ok, json: async () => data };
  };
  const mod = {};
  function localRequire(name) {
    if (name === '@/app/_lib/auth-client') return { authFetch };
    if (name === '@/app/_lib/api-config') return { getApiUrl: path => path };
    if (name === '@/lib/i18n/useImageAlt') return { useImageAlt: () => (_key, ko) => ko };
    if (name === 'next/link') return function MockLink(props) { return React.createElement('a', props); };
    if (name.endsWith('.css')) return {};
    return require(name);
  }
  const fetchCatalog = async path => {
    assert.equal(path, '/api/honey/catalog');
    return { ok: !!catalog, json: async () => ({ exchange: catalog }) };
  };
  new Function('module', 'require', 'fetch', 'sessionStorage', 'localStorage', 'Event', code)(mod, localRequire, fetchCatalog, sessionStorage, window.localStorage, window.Event);
  const root = createRoot(document.querySelector('main'));
  t.after(async () => {
    await React.act(async () => root.unmount());
    dom.window.close();
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  });
  await React.act(async () => root.render(React.createElement(mod.exports.default, { owner: 'account', onGrant: b => grants.push(b) })));
  return {
    sent, grants, document, sessionStorage, text: () => document.body.textContent,
    click: () => React.act(async () => document.querySelector('button').click()),
    selectLegacy: () => React.act(async () => {
      const select = document.querySelector('select');
      select.value = 'legacy';
      select.dispatchEvent(new window.Event('change', { bubbles: true }));
    }),
  };
}

test('empty event catalog leaves new drops untouched and preserves the legacy route', async t => {
  const ui = await mount(t, { catalog: { ...policy, eventConsultations: [] } });
  assert.match(ui.text(), /지금은 할인 가능한 상담이 없어요/);
  assert.equal(ui.document.querySelector('button'), null);
  assert.match(ui.document.querySelector('img').src, /saju-yeoni-neo-joint/);
  await ui.selectLegacy();
  assert.match(ui.text(), /기존 꿀방울 30방울/);
  assert.equal(ui.document.querySelector('input').max, '1');
  assert.equal(ui.sent.length, 0);
});

test('preview caps usage per offer and never includes the legacy balance', async t => {
  const ui = await mount(t, { balance: { ...wallet, eventStoneBalance: 100 } });
  assert.equal(ui.document.querySelector('input').max, '2');
  assert.match(ui.text(), /8,500원/);
  assert.match(ui.text(), /남는 이벤트 월정석 50개/);
  await ui.click();
  assert.equal(ui.sent.length, 1);
  assert.equal(ui.sent[0].source, 'event');
  assert.equal(ui.sent[0].bundles, 1);
  assert.deepEqual(ui.grants, [42]);
  assert.equal(ui.sessionStorage.getItem(pendingKey), null);
  assert.match(ui.text(), /출석 이벤트 월정석 100개로 교환했어요/);
});

test('unknown outcome retries the very same source and ID even when the catalog has closed', async t => {
  const pending = { source: 'event', bundles: 1, requestId: 'request-12345678' };
  const ui = await mount(t, { pending, catalog: { ...policy, eventConsultations: [] } });
  assert.match(ui.text(), /교환 결과 다시 확인하기/);
  await ui.click();
  assert.deepEqual(ui.sent, [pending]);
});

test('a pre-transition pending exchange can only be replayed as legacy', async t => {
  const pending = { bundles: 1, requestId: 'request-12345678' };
  const ui = await mount(t, { pending });
  await ui.click();
  assert.deepEqual(ui.sent, [{ ...pending, source: 'legacy' }]);
});

test('missing catalog offers a retry without creating an exchange', async t => {
  const ui = await mount(t, { catalog: null });
  assert.equal(ui.document.querySelector('input'), null);
  assert.match(ui.document.querySelector('button').textContent, /다시 확인/);
  await ui.click();
  assert.equal(ui.sent.length, 0);
});
