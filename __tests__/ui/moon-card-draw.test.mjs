import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { attachMoonCardDraw, DRAW_TIMING } from '../../lib/navigation/moon-card-draw.mjs';
import { HOME_DRAW_COPY } from '../../lib/marketing/home-draw-copy.mjs';

// 공용 홈 `/` 두 장 카드 뽑기(2026-12-12). 실제 컨트롤러를 jsdom 에서 돌리고, 이동·시계·미디어 쿼리만 대신한다.
function fixture(t, { reduced = false, fine = true, random = () => 0.9 } = {}) {
  const dom = new JSDOM(`<!doctype html><div data-draw-root data-draw-variant="hero">
    <ul data-cd-cross-sell="/">
      <li><a href="/ggulggul/" data-draw-card data-home-card data-side="ggulggul">연이</a></li>
      <li><a href="/yeongnyangi/" data-draw-card data-home-card data-side="yeongnyangi">영냥이</a></li>
    </ul>
    <button type="button" data-draw-random data-live-shuffle="섞는 중">운명</button>
    <div data-draw-reveal="ggulggul" data-live-auto="1초 뒤 꽃정원" data-live-manual="꽃정원 수동"><a href="/ggulggul/" data-draw-enter>들어가기</a><button type="button" data-draw-again>다시</button></div>
    <div data-draw-reveal="yeongnyangi" data-live-auto="1초 뒤 영냥이" data-live-manual="영냥이 수동"><a href="/yeongnyangi/" data-draw-enter>가기</a><button type="button" data-draw-again>다시</button></div>
    <p aria-live="polite" data-draw-live></p>
  </div>`);
  const win = dom.window;
  let now = 0, seq = 0;
  const queue = new Map();
  win.setTimeout = (fn, ms) => { queue.set(++seq, { fn, at: now + ms }); return seq; };
  win.clearTimeout = id => { queue.delete(id); };
  // 예약 시각 순서대로 시계를 옮기며 실행한다(타이머 안에서 잡은 다음 타이머도 제때 돈다).
  const advance = ms => {
    const end = now + ms;
    for (;;) {
      const due = [...queue].filter(([, job]) => job.at <= end).sort((x, y) => x[1].at - y[1].at)[0];
      if (!due) break;
      queue.delete(due[0]);
      now = due[1].at;
      due[1].fn();
    }
    now = end;
  };
  win.matchMedia = query => ({ matches: query.includes('reduce') ? reduced : fine, addEventListener() {}, removeEventListener() {} });
  const doc = win.document;
  const root = doc.querySelector('[data-draw-root]');
  const navigations = [], prefetched = [], events = [];
  const detach = attachMoonCardDraw(root, {
    navigate: href => navigations.push(href),
    prefetch: href => prefetched.push(href),
    track: (name, params) => events.push({ name, ...params }),
    random,
  });
  t.after(() => { detach(); win.close(); });
  const [yeoni, yn] = doc.querySelectorAll('[data-draw-card]');
  const panel = side => doc.querySelector(`[data-draw-reveal="${side}"]`);
  const click = node => node.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
  return { win, doc, root, yeoni, yn, panel, click, advance, navigations, prefetched, events, live: doc.querySelector('[data-draw-live]') };
}

test('picking a card flips it, reveals the line and moves on in under two seconds', t => {
  const f = fixture(t);
  assert.equal(f.root.hasAttribute('data-home-card-motion'), true, 'the shell hard-nav guard must leave the deck alone');
  assert.equal(f.panel('ggulggul').hasAttribute('inert'), true);
  const event = new f.win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
  f.yeoni.dispatchEvent(event);
  assert.equal(event.defaultPrevented, true);
  assert.equal(f.root.dataset.drawState, 'picking');
  assert.ok('selected' in f.yeoni.dataset);
  assert.ok('dimmed' in f.yn.dataset);
  assert.deepEqual(f.events, [{ name: 'home_card_pick', side: 'ggulggul', method: 'pick', variant: 'hero' }]);
  assert.deepEqual(f.prefetched, ['/ggulggul/']);
  f.advance(DRAW_TIMING.flip);
  assert.equal(f.root.dataset.drawState, 'revealed');
  assert.equal(f.panel('ggulggul').hasAttribute('data-open'), true);
  assert.equal(f.panel('ggulggul').hasAttribute('inert'), false);
  assert.equal(f.panel('yeongnyangi').hasAttribute('data-open'), false);
  assert.equal(f.live.textContent, '1초 뒤 꽃정원');
  assert.deepEqual(f.navigations, []);
  f.advance(DRAW_TIMING.ring);
  assert.deepEqual(f.navigations, ['/ggulggul/']);
  assert.ok(DRAW_TIMING.flip + DRAW_TIMING.ring < 2000, 'tap to navigation stays under 2s');
  f.click(f.yn);
  f.advance(5000);
  assert.deepEqual(f.navigations, ['/ggulggul/'], 'a second card cannot be drawn');
});

test('choose again cancels the automatic move and restores the idle deck', t => {
  const f = fixture(t);
  f.click(f.yn);
  f.advance(DRAW_TIMING.flip);
  f.click(f.panel('yeongnyangi').querySelector('[data-draw-again]'));
  f.advance(5000);
  assert.deepEqual(f.navigations, []);
  assert.equal(f.root.dataset.drawState, 'idle');
  assert.equal('selected' in f.yn.dataset || 'dimmed' in f.yeoni.dataset, false);
  assert.equal(f.panel('yeongnyangi').hasAttribute('data-open'), false);
  assert.equal(f.doc.activeElement, f.yn, 'focus returns to the drawn card');
});

test('the destiny button shuffles, then draws one card at random', t => {
  const f = fixture(t, { random: () => 0.9 });
  f.click(f.doc.querySelector('[data-draw-random]'));
  assert.equal(f.root.dataset.drawState, 'shuffling');
  assert.equal(f.live.textContent, '섞는 중');
  f.advance(DRAW_TIMING.shuffle);
  assert.ok('selected' in f.yn.dataset);
  assert.equal(f.events.at(-1).method, 'random');
  f.advance(DRAW_TIMING.flip + DRAW_TIMING.ring);
  assert.deepEqual(f.navigations, ['/yeongnyangi/']);
});

test('reduced motion reveals the choice but never navigates by itself', t => {
  const f = fixture(t, { reduced: true });
  f.click(f.yeoni);
  f.advance(0);
  assert.equal(f.panel('ggulggul').hasAttribute('data-open'), true);
  assert.equal(f.live.textContent, '꽃정원 수동');
  f.advance(10000);
  assert.deepEqual(f.navigations, []);
});

test('Space draws, modified clicks stay native, and pageshow resets a drawn deck', t => {
  const f = fixture(t);
  const meta = new f.win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true });
  f.yeoni.dispatchEvent(meta);
  assert.equal(meta.defaultPrevented, false);
  f.yeoni.dispatchEvent(new f.win.KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
  assert.ok('selected' in f.yeoni.dataset);
  f.win.dispatchEvent(new f.win.Event('pageshow'));
  assert.equal(f.root.dataset.drawState, 'idle');
  f.advance(5000);
  assert.deepEqual(f.navigations, []);
});

test('hero copy keeps the claim, proof link and disclaimer together without new record wording', () => {
  for (const [key, text] of Object.entries(HOME_DRAW_COPY)) {
    assert.doesNotMatch(text, /적중|방식까지|맞힌|맞춘|대통령/, `${key} must not carry record claims; trust-record.mjs owns them`);
  }
  const hero = readFileSync('app/components/HomeLandingSections.tsx', 'utf8');
  const section = hero.slice(hero.indexOf('aria-labelledby="webServiceTitle"'), hero.indexOf('{/* 2. 만든 사람'));
  for (const piece of ['{RECORD_LEAD}', 'trustRecordCopy.href', 'home.hero.disclaimer', '<MoonCardDraw', 'id="home-cards"']) assert.ok(section.includes(piece), piece);
  const draw = readFileSync('app/components/MoonCardDraw.tsx', 'utf8');
  assert.match(draw, /<a href=\{card\.href\}[^>]*data-draw-card=""/, 'cards are real links before hydration');
  assert.doesNotMatch(draw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''), /[가-힣]/, 'visible strings come from lib/marketing/home-draw-copy.mjs');
});
