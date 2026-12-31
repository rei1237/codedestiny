import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as flush } from 'node:timers/promises';
import { JSDOM } from 'jsdom';

test('꽃정원은 인라인 연이 한 명만 그리고 장면과 쓰다듬기를 유지한다', async (t) => {
  const { window } = new JSDOM(`<section data-home-hero><div class="yh-character">
    <button data-home-yeoni data-form="pig"><img><span data-face></span><span class="yh-reaction-art"></span></button>
    <button data-yeoni-greet><span data-yeoni-speech></span></button>
    </div></section>`, { url: 'https://example.test/ggulggul/', pretendToBeVisual: true });
  const { document } = window;
  Object.defineProperty(window, 'devicePixelRatio', { value: 3 });
  const media = Object.assign(new window.EventTarget(), { matches: false });
  const observers = new Map(), frames = new Map(), surfaces = new Set();
  let id = 0, now = 100, paints = 0, closedEyes = 0;
  class IntersectionObserver {
    constructor(callback) { this.callback = callback; }
    observe(node) { this.node = node; observers.set(node, this.callback); }
    disconnect() { observers.delete(this.node); }
  }
  window.IntersectionObserver = IntersectionObserver;
  window.Path2D = class { moveTo() {} lineTo() {} quadraticCurveTo() {} closePath() {} };
  window.HTMLImageElement.prototype.decode = async () => {};
  Object.defineProperty(window.HTMLElement.prototype, 'clientWidth', { get: () => 390 });
  // Stub raster operations only. The real renderer creates and releases all its own layers.
  const gradient = () => ({ addColorStop() {} });
  window.HTMLCanvasElement.prototype.getContext = function () {
    surfaces.add(this);
    return new Proxy({
      createLinearGradient: gradient, createRadialGradient: gradient,
      clearRect: () => { if (this.isConnected) paints++; },
      drawImage(image, x, _y, width) {
        // The second cell of the expression atlas is the closed eye.
        if (image.src?.endsWith('/pig.webp') && x === width) closedEyes++;
      },
    }, { get: (target, key) => target[key] ?? (() => {}) });
  };
  const globals = {
    window, document, IntersectionObserver, matchMedia: () => media,
    requestAnimationFrame(fn) { frames.set(++id, fn); return id; },
    cancelAnimationFrame(key) { frames.delete(key); },
  };
  for (const name of ['location', 'localStorage', 'navigator', 'customElements', 'HTMLElement',
    'HTMLDialogElement', 'Image', 'AbortController', 'devicePixelRatio']) globals[name] = window[name];
  for (const [key, value] of Object.entries(globals)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => before ? Object.defineProperty(globalThis, key, before) : delete globalThis[key]);
  }
  t.after(() => window.close());
  const visible = async (node, isIntersecting) => {
    for (const [target, notify] of [...observers]) if (target === node) notify([{ target, isIntersecting }]);
    await flush();
  };
  function advance(ms, interval = 50) {
    const start = now, before = paints;
    for (let tick = 1; now < start + ms; tick++) {
      now = start + Math.min(ms, tick * interval);
      assert.equal(frames.size, 1, 'only one active animation loop');
      const [key, paint] = frames.entries().next().value;
      frames.delete(key);
      paint(now);
    }
    return paints - before;
  }

  const { mountYeoni } = await import('../../js/core/yeoni-stage.mjs');
  await import('../../js/core/home-yeoni.mjs');
  const portrait = document.querySelector('[data-home-yeoni]');
  await visible(portrait, true);
  await visible(portrait, true); // the lazy compact stage now observes the same button
  assert.equal(portrait.dataset.yeoniPlaying, 'true');
  assert.ok(portrait.querySelector('canvas').width <= 512, '홈 그림은 최대 512px');
  assert.equal(document.querySelector('.yh-garden-invite, dialog'), null);
  await visible(portrait, false);
  assert.equal(frames.size, 0);
  assert.equal(portrait.querySelector('canvas').width, 1);
  // Exercise the same compact renderer independently to check scene timing and resource ownership.
  const tap = document.createElement('button');
  const poster = document.createElement('img');
  tap.append(poster);
  document.body.append(tap);
  let state;
  const stage = mountYeoni({ tap, poster, compact:true, onChange: next => { state = next; } });
  const board = tap.querySelector('canvas');
  const scene = () => ['인사하기','이야기하기','차 한 잔','책 펼치기'][state.scene];
  await visible(tap, true);
  assert.ok(board.width >= tap.clientWidth && board.width <= tap.clientWidth * 2, '3배율에서도 최대 2배로 그린다');

  await t.test('기본 12초, 느리게 16초 후 다음 장면을 연다', () => {
    advance(11900);
    assert.equal(scene(), '인사하기');
    advance(300);
    assert.equal(scene(), '이야기하기');
    stage.changeSpeed();
    advance(15600);
    assert.equal(scene(), '이야기하기');
    advance(400);
    assert.equal(scene(), '차 한 잔');
    stage.changeSpeed();
  });

  await t.test('쓰다듬기와 정지 중에 장면을 넘기지 않고 이어 본다', () => {
    advance(11200);
    for (const [type, clientX] of [['pointerdown', 20], ['pointermove', 55]]) {
      tap.dispatchEvent(Object.assign(new window.MouseEvent(type, { clientX }), { isPrimary: true }));
    }
    assert.ok(state.petting);
    advance(1100);
    assert.equal(scene(), '차 한 잔');
    stage.pause(!state.paused);
    assert.equal(frames.size, 0);
    now += 60000;
    stage.pause(!state.paused);
    advance(300);
    assert.equal(scene(), '차 한 잔');
    advance(1300);
    assert.equal(scene(), '책 펼치기');
    assert.ok(!state.petting);
  });

  await t.test('같은 화면에서 동작을 다시 켜면 버튼과 쓰다듬기도 즉시 복구된다', () => {
    const width = board.width;
    stage.pause(true);
    assert.equal(frames.size, 0);
    assert.equal(state.paused, true);
    stage.pause(false);
    assert.equal(frames.size, 1);
    assert.equal(board.width, width);
    assert.equal(state.paused, false);
    stage.stroke();
    assert.ok(state.petting);
    advance(2500);
    assert.ok(!state.petting);
  });

  await t.test('120Hz 화면에서 대사와 쓰다듬기는 초당 30회, 대기는 15회까지만 그린다', () => {
    const hz120 = 1000 / 120;
    const layers = surfaces.size;
    stage.select(0);
    const speaking = advance(1000, hz120);
    assert.ok(speaking >= 29 && speaking <= 30, '대사 ' + speaking);
    advance(9000);
    const idle = advance(1000, hz120);
    assert.ok(idle >= 12 && idle <= 15, '대기 ' + idle);
    const before = closedEyes;
    stage.stroke();
    const petting = advance(1000, hz120);
    assert.ok(petting >= 29 && petting <= 30, '터치 ' + petting);
    assert.ok(closedEyes > before, '쓰다듬으면 눈웃음을 그린다');
    assert.equal(surfaces.size, layers, '동작마다 그림 레이어를 새로 만들지 않는다');
    advance(1500);
  });

  await t.test('그리기가 늦어져도 여러 장면의 12초 및 16초 기준이 밀리지 않는다', () => {
    const scenes = ['인사하기', '이야기하기', '차 한 잔', '책 펼치기'];
    for (const duration of [12000, 16000]) {
      stage.select(0);
      if (duration === 16000) stage.changeSpeed();
      stage.changeAuto();
      advance(1);
      const start = now;
      for (let i = 0; i < scenes.length; i++) {
        const boundary = start + duration * (i + 1);
        advance(350, 350); // A blocked main thread must not stretch the scene.
        advance(boundary - now - 100, 73);
        assert.equal(scene(), scenes[i]);
        advance(200, 73);
        assert.equal(scene(), scenes[(i + 1) % scenes.length]);
      }
    }
    stage.changeSpeed();
  });

  await t.test('화면 밖에서 레이어 해제, 돌아오면 선택한 장면 복구, 닫으면 홈 재개', async () => {
    stage.select(1);
    await visible(tap, false);
    assert.equal(frames.size, 0);
    assert.ok(surfaces.size > 2 && [...surfaces].every(c => c.width === 1 && c.height === 1));
    now += 60000;
    await visible(tap, true);
    advance(13000);
    assert.equal(scene(), '이야기하기');
    assert.ok(board.width > 1);
    stage.dispose();
    assert.ok(!board.isConnected && !observers.has(tap));
    assert.equal(board.width, 1);
    await visible(portrait, true);
    await visible(portrait, true);
    assert.equal(portrait.dataset.yeoniPlaying, 'true');
    advance(100);
  });
});
