import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as flush } from 'node:timers/promises';
import { JSDOM } from 'jsdom';
import { prepareHumanAct } from '../../js/core/home-yeoni-motion.mjs';

test('연이가 보일 때만 첫 동작을 준비하고 화면을 떠나면 자원을 해제한다', async t => {
  const { window } = new JSDOM(`<section data-home-hero>
    <button data-home-yeoni data-form="human"><img><span data-face></span><span class="yh-reaction-art"></span></button>
    <button data-yeoni-greet><span data-yeoni-speech>연이에게 인사하기</span></button></section>`,
    { pretendToBeVisual: true, url: 'https://example.test/ggulggul/' });
  const { document } = window;
  t.after(() => {
    window.dispatchEvent(new window.Event('pagehide'));
    window.close();
  });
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
  const greet = document.querySelector('[data-yeoni-greet]');
  const label = document.querySelector('[data-yeoni-speech]').firstChild;
  function mouseDown(target, touch) {
    const down = new window.MouseEvent('mousedown', { bubbles: true, cancelable: true });
    Object.defineProperty(down, 'sourceCapabilities', { value: { firesTouchEvents: touch } });
    target.dispatchEvent(down);
    return down.defaultPrevented;
  }
  assert.equal(mouseDown(art, false), false);
  assert.equal(mouseDown(art, true), true);
  assert.equal(mouseDown(greet, true), true);
  greet.focus();
  assert.equal(document.activeElement, greet);
  assert.equal(mouseDown(art, true), false);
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
  const preparing = runIdle();
  window.dispatchEvent(new window.Event('pageshow'));
  await preparing;
  await flush();
  assert.equal(draws, 1);
  const canvas = art.querySelector('canvas');
  assert.ok(canvas, 'a refresh during preparation still mounts the canvas before greeting');
  assert.equal(canvas.getAttribute('aria-hidden'), 'true');
  assert.equal(art.hasAttribute('data-yeoni-playing'), false);
  art.click();
  await flush();
  assert.equal(contexts, 1);
  assert.equal(draws, 2);
  assert.equal(art.querySelector('canvas'), canvas);
  assert.equal(art.hasAttribute('data-yeoni-playing'), true);
  assert.equal(document.querySelector('[data-yeoni-speech]').firstChild, label);
  assert.match(label.data, /먼 길/);
  connection.effectiveType = '4g';
  connection.dispatchEvent(new window.Event('change'));
  assert.equal(art.hasAttribute('data-yeoni-playing'), true);
  assert.equal(art.querySelector('canvas'), canvas);
  visible(false);
  assert.equal(art.hasAttribute('data-yeoni-playing'), false);
  visible(true);
  greet.click();
  await flush();
  assert.equal(art.querySelector('canvas'), canvas);
  assert.equal(contexts, 1);
  assert.equal(draws, 3);
  assert.match(label.data, /천천히/);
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
  assert.equal(draws, 5);
  assert.equal(art.querySelectorAll('canvas').length, 1);
  connection.effectiveType = '2g';
  connection.dispatchEvent(new window.Event('change'));
  await flush();
  assert.equal(art.hasAttribute('data-yeoni-playing'), false);
  assert.equal(art.querySelector('canvas'), null);
  connection.effectiveType = '4g';
  connection.dispatchEvent(new window.Event('change'));
  pagehide();
  await flush();
  assert.equal(released, 2);

  const sent = [];
  const replies = [];
  let rejectInit = false, retired = 0;
  class PortraitWorker {
    postMessage(message) {
      sent.push(message);
      if (message.surface) this.onmessage({ data: rejectInit ? 'lost' : 'ready' });
      if (message.action) replies.push(() => this.onmessage({ data: message.serial }));
    }
    terminate() { retired++; }
  }
  const canvasType = window.HTMLCanvasElement;
  canvasType.prototype.transferControlToOffscreen = () => ({});
  for (const [key, value] of Object.entries({
    Worker: PortraitWorker, HTMLCanvasElement: canvasType, createImageBitmap: async () => ({ close() {} })
  })) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => before ? Object.defineProperty(globalThis, key, before) : delete globalThis[key]);
  }
  let finished = 0;
  const workerUrl = new URL('../../js/core/home-yeoni-worker.mjs', import.meta.url);
  const player = await prepareHumanAct('/', assert.fail, workerUrl);
  assert.equal(sent[0].images.length, 2);
  player.play('welcome', assert.fail);
  player.stop();
  player.play('listen', () => finished++);
  replies[0]();
  assert.equal(finished, 0);
  replies[1]();
  assert.equal(finished, 1);
  player.destroy();
  assert.equal(retired, 1);
  rejectInit = true;
  const fallback = await prepareHumanAct('/', assert.fail, workerUrl);
  assert.equal(retired, 2);
  assert.equal(contexts, 3);
  fallback.destroy();
  assert.equal(released, 3);
});
