import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { transform } from 'esbuild';
import { JSDOM } from 'jsdom';

const core = readFileSync('js/core/analytics.js', 'utf8');
const wrapper = (await transform(readFileSync('lib/analytics.ts', 'utf8'), { loader: 'ts', format: 'cjs' })).code;
const privatePaths = ['/neo-education/?orderId=private-order', '/neo-education/result/?orderId=private-order', '/records/view/?source=neo-education&orderId=private-order'];
function boot(path) {
  return new JSDOM('<head></head>', { url: `https://code-destiny.com${path}`, runScripts: 'outside-only' });
}
function installWrapper(w) {
  w.eval(`var module = { exports: {} }; ${wrapper}`);
  return w.module.exports;
}
test('private education direct entries install no analytics, scripts, attribution or queues', () => {
  for (const path of privatePaths) {
    const dom = boot(path), w = dom.window;
    try {
      w.eval(core);
      assert.equal(w.cdTrack, undefined);
      assert.equal(w.dataLayer, undefined);
      assert.equal(w.document.scripts.length, 0);
      assert.equal(w.localStorage.length, 0);
    } finally { w.close(); }
  }
});
test('private events are discarded before enqueue and cannot flush after leaving the page', () => {
  for (const path of privatePaths) {
    const dom = boot(path), w = dom.window;
    try {
      const api = installWrapper(w), sent = [];
      api.trackEvent('page_view', { orderId: 'private-order' });
      api.trackFortuneView({ id: 'private-order', nickname: 'private-child' }, 'neo-education');
      assert.equal(w.cdAnalyticsReady, undefined);
      w.history.replaceState({}, '', '/saju/');
      w.cdTrack = (...args) => sent.push(args);
      w.cdAnalyticsReady?.();
      api.trackEvent('page_view', { page_path: '/saju/' });
      assert.equal(sent.length, 1);
      assert.ok(!JSON.stringify(sent).includes('private-'));
    } finally { w.close(); }
  }
});
test('deferred tag injection rechecks privacy after SPA navigation', () => {
  const dom = boot('/saju/'), w = dom.window;
  try {
    let idle;
    w.requestIdleCallback = callback => { idle = callback; };
    w.eval(core);
    w.dispatchEvent(new w.Event('load'));
    assert.equal(typeof idle, 'function');
    w.history.replaceState({}, '', privatePaths[0]);
    idle();
    assert.equal(w.document.scripts.length, 0);
  } finally { w.close(); }
});
test('pending public events are discarded if readiness arrives on a private page', () => {
  const dom = boot('/saju/'), w = dom.window;
  try {
    const api = installWrapper(w), sent = [];
    api.trackEvent('page_view', { page_path: '/saju/' });
    w.history.replaceState({}, '', privatePaths[0]);
    w.cdTrack = (...args) => sent.push(args);
    w.cdAnalyticsReady();
    assert.deepEqual(sent, []);
  } finally { w.close(); }
});
test('already initialized core blocks private SPA events while preserving public page views without query data', () => {
  const dom = boot('/saju/'), w = dom.window;
  try {
    w.eval(core);
    const initial = w.dataLayer.length;
    for (const path of privatePaths) {
      w.history.replaceState({}, '', path);
      assert.equal(w.cdTrack('page_view', { orderId: 'private-order' }), false);
      assert.equal(w.dataLayer.length, initial);
    }
    w.history.replaceState({}, '', '/saju/?orderId=private-order');
    assert.equal(w.cdTrack('page_view', { page_path: '/saju/' }), true);
    assert.ok(!JSON.stringify(w.dataLayer).includes('private-order'));
  } finally { w.close(); }
});
