import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as flush } from 'node:timers/promises';
import { JSDOM } from 'jsdom';
import '../../js/core/home-yeoni-motion.mjs';

test('연이가 보일 때만 첫 동작을 준비하고 화면을 떠나면 자원을 해제한다', async t => {
  const { window } = new JSDOM(`<section data-home-hero>
    <button data-home-yeoni data-form="human"><img><span data-face></span><span class="yh-reaction-art"></span></button>
    <button data-yeoni-greet><span data-yeoni-speech></span></button></section>`,
    { pretendToBeVisual: true, url: 'https://example.test/ggulggul/' });
  const { document } = window;
  t.after(() => window.close());
  const media = Object.assign(new window.EventTarget(), { matches: false });
  const connection = Object.assign(new window.EventTarget(), { saveData: true });
  const idle = new Map();
  let observe, next = 0, draws = 0, contexts = 0, released = 0;
  window.requestIdleCallback = cb => { idle.set(++next, cb); return next; };
  window.cancelIdleCallback = id => idle.delete(id);
  async function runIdle() {
    assert.equal(idle.size, 1);
    const [id, cb] = idle.entries().next().value;
    idle.delete(id);
    await cb();
  }
  window.HTMLImageElement.prototype.decode = async () => {};
  window.HTMLCanvasElement.prototype.getContext = () => {
    contexts++;
    return new Proxy({
      getShaderParameter: () => true, getProgramParameter: () => true,
      drawElements() { draws++; }, deleteProgram() { released++; },
    }, { get: (target, name) => target[name] ?? (() => ({})) });
  };
  const globals = {
    window, document, navigator: { connection }, matchMedia: () => media,
    IntersectionObserver: class { constructor(callback) { observe = callback; } observe() {} },
    fetch: async () => ({ ok: true, json: async () => ({ face: {}, states: [], canvas: [600, 720] }) }),
    requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  };
  for (const name of ['location','localStorage','Image','customElements','HTMLElement']) globals[name] = window[name];
  for (const [key, value] of Object.entries(globals)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => before ? Object.defineProperty(globalThis, key, before) : delete globalThis[key]);
  }
  await import('../../js/core/home-yeoni.mjs');
  const art = document.querySelector('[data-home-yeoni]');
  const visible = isIntersecting => observe([{ isIntersecting }]);
  const pagehide = () => window.dispatchEvent(new window.Event('pagehide'));
  visible(true);
  assert.equal(idle.size, 0);
  connection.saveData = false;
  connection.dispatchEvent(new window.Event('change'));
  assert.equal(idle.size, 1);
  visible(false);
  assert.equal(idle.size, 0);
  media.matches = true;
  visible(true);
  assert.equal(idle.size, 0);
  media.matches = false;
  media.dispatchEvent(new window.Event('change'));
  await runIdle();
  assert.equal(draws, 1);
  assert.equal(art.querySelector('canvas'), null);
  art.click();
  await flush();
  assert.equal(contexts, 1);
  assert.equal(draws, 2);
  assert.equal(art.querySelectorAll('canvas').length, 1);
  pagehide();
  await flush();
  assert.equal(released, 1);
  assert.equal(art.querySelector('canvas'), null);

  window.dispatchEvent(new window.Event('pageshow'));
  const starting = runIdle();
  art.click();
  await starting;
  await flush();
  assert.equal(contexts, 2);
  assert.equal(draws, 3);
  assert.equal(art.querySelectorAll('canvas').length, 1);
  pagehide();
  await flush();
  assert.equal(released, 2);
});
