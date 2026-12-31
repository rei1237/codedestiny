// 질문 진열대: 못 사는 카드가 보이지 않는지, 가격이 등록소와 같은지, 두 화면의 역할이 나뉘는지를 고정한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import { mountQuestionShelf } from '../../js/core/question-shelf.mjs';
import { renderQuestionShelf, shelfText } from '../../lib/catalog/render-question-shelf.mjs';
import { searchCatalog } from '../../lib/marketing/explore-catalog.mjs';
import { renderHomeWorries, renderYehwaHome } from '../../lib/marketing/yehwa-home.mjs';
import { FEATURE_KEY_PRICE_TABLE } from '../../worker/lib/paid-feature-registry.js';
import { POPULAR_SERVICES } from '../../js/core/popular-services.mjs';

const dictionary = (locale, name) => JSON.parse(fs.readFileSync(`public/i18n/${locale}/${name}.json`, 'utf8'));
const text = shelfText(dictionary('ko', 'concept'), dictionary('ko', 'catalog'));
const FALLBACK = ['love-now', 'new-year-2027', 'compatibility', 'life-golden-map'];

/** 화면 하나를 띄운다. open 은 상태 API 응답(null 이면 실패), page 는 상품 화면 응답 코드. */
async function shelf(surface, { open = [], page = 200, app = false, before } = {}) {
  const dom = new JSDOM(renderQuestionShelf({ surface, text }), { url: 'https://example.com/' });
  const view = dom.window;
  const calls = [];
  view.fetch = async (url) => {
    calls.push(url);
    if (!url.includes('/status')) return { ok: page === 200, status: page };
    await new Promise((resolve) => setTimeout(resolve, 5));
    return { ok: open !== null, status: open ? 200 : 503, json: async () => ({ ok: true, open }) };
  };
  view.__cdAppContext = { isApp: () => app };
  before?.(view);
  const section = view.document.querySelector('[data-question-shelf]');
  const mounted = mountQuestionShelf(section, view);
  const visible = () => [...section.querySelectorAll('[data-qs-list] > li')].filter((card) => !card.hidden).map((card) => card.dataset.qsId);
  return { dom, view, section, mounted, visible, calls, known: section.dataset.qsKnown.split(' ') };
}

test('꽃정원 첫 화면 다음에 고민으로 찾기와 질문별 상담이 한 번씩 이어진다', () => {
  const worries = renderHomeWorries(dictionary('ko', 'explore').explore);
  const hero = JSDOM.fragment(renderYehwaHome({ worries }));
  assert.ok(hero.querySelector('[data-home-hero] + #homeExplore'));
  assert.equal(hero.querySelectorAll('[data-question-shelf]').length, 0);
  const root = JSDOM.fragment(fs.readFileSync('index.html','utf8'));
  assert.equal(root.querySelectorAll('#homeExplore').length, 1);
  assert.equal(root.querySelectorAll('[data-question-shelf="garden"]').length, 1);
  assert.ok(root.querySelector('#cdSignatureConsult').compareDocumentPosition(root.querySelector('#questionShelf')) & 4);
});

for (const surface of ['home', 'garden']) {
  test(`${surface}: 풍수 상담이 열리면 카드와 검색이 같은 상품 정보로 연결되고 기존 세 장이 남는다`, async () => {
    const { mounted, visible, section, calls } = await shelf(surface, { open: ['feng-shui'] });
    await mounted;
    assert.deepEqual(visible(), ['feng-shui', ...FALLBACK.slice(0, 3)]);
    assert.deepEqual(calls, ['/api/concept-consult/status', '/consultations/feng-shui/']);
    const card = section.querySelector('[data-qs-list] > [data-qs-id="feng-shui"]');
    assert.equal(card.querySelector('.cd-qshelf__need').textContent, text('concept.shelf.needBirth'));
    assert.equal(card.querySelector('img').alt, '', '질문과 상품명이 이미 읽히므로 장식 이미지를 중복해서 읽지 않는다');
    for (const term of ['풍수', '인테리어', '현관', '침대 방향', '윤달', '네오']) {
      const [result] = searchCatalog(section.cdQuestionSearchItems, term);
      assert.equal(result.href, '/consultations/feng-shui/');
      assert.equal(result.name, text('concept.fengShui.name'));
      assert.equal(result.image, '/images/posters/feng-shui-wide-720.webp');
      assert.equal(result.price, card.querySelector('.cd-qshelf__price').textContent);
      assert.equal(result.featureKey, 'concept-feng-shui');
    }
  });

  test(`${surface}: 판매가 닫혔거나, 상태를 모르거나, 상품 화면이 없거나, 앱이면 기존 상담 네 장만 보인다`, async () => {
    const known = ['feng-shui', 'money-bowl', 'nine-charm'];
    for (const state of [{ open: [] }, { open: null }, { open: known, page: 404 }, { open: known, app: true }]) {
      const { mounted, visible, section } = await shelf(surface, state);
      await mounted;
      assert.deepEqual(visible(), FALLBACK, JSON.stringify(state));
      assert.equal(section.cdQuestionSearchItems?.length ?? 0, 0);
      assert.equal(section.querySelector('[data-qs-more]')?.getAttribute('href') ?? '/ggulggul/', '/ggulggul/');
    }
  });

  test(`${surface}: 일부만 열리면 열린 질문이 앞에 오고 빈자리는 기존 상담이 채운다`, async () => {
    const { mounted, visible } = await shelf(surface, { open: ['nine-charm', 'money-bowl', 'egypt-oracle'] });
    await mounted;
    assert.deepEqual(visible(), ['money-bowl', 'nine-charm', ...FALLBACK.slice(0, 2)]);
  });
}

test('홈은 네 장까지만, 꽃정원은 열린 질문을 모두 보인다', async () => {
  const home = await shelf('home', { open: ['money-bowl', 'nine-charm', 'reunion-reading', 'marriage-secret'] });
  await home.mounted;
  assert.deepEqual(home.visible(), ['money-bowl', 'nine-charm', 'reunion-reading', 'marriage-secret']);
  const garden = await shelf('garden', { open: home.known });
  await garden.mounted;
  assert.deepEqual(garden.visible(), garden.known);
  assert.equal(garden.section.querySelector('[data-qs-more]'), null);
  assert.equal(home.section.querySelector('[data-qs-filters]'), null);
});

test('신규 상품이 열리면 홈은 성공 스킬트리를 결혼 비책 자리에 두고, 꽃정원은 고민 버튼으로 거른다', async () => {
  const open = ['money-bowl', 'nine-charm', 'reunion-reading', 'marriage-secret', 'success-path'];
  const home = await shelf('home', { open });
  await home.mounted;
  assert.deepEqual(home.visible(), ['money-bowl', 'nine-charm', 'reunion-reading', 'success-path']);
  for (const card of home.section.querySelectorAll('[data-qs-list] > li')) {
    assert.equal(card.querySelector('a').getAttribute('href'), `/consultations/${card.dataset.qsId}/`);
  }
  const garden = await shelf('garden', { open });
  await garden.mounted;
  assert.equal(garden.section.querySelector('[data-qs-filters]').hidden, false, '카드가 네 장보다 많으면 고민 버튼이 보인다');
  const press = (value) => garden.section.querySelector(`[data-qs-filter="${value}"]`).click();
  press('me');
  assert.deepEqual(garden.visible(), ['success-path']);
  press('love');
  assert.deepEqual(garden.visible(), ['nine-charm', 'reunion-reading']);
  press('all');
  assert.deepEqual(garden.visible().toSorted(), open.toSorted());
});

test('고르기 시작한 뒤에는 카드를 바꾸지 않는다', async () => {
  const { mounted, visible, section, view } = await shelf('garden', { open: ['money-bowl'] });
  section.querySelector('[data-qs-list]').dispatchEvent(new view.Event('pointerdown', { bubbles: true }));
  await mounted;
  assert.deepEqual(visible(), FALLBACK);
});

test('지난 방문에서 열려 있던 카드는 바로 보이고, 판매가 닫히면 되돌린다', async () => {
  const { mounted, visible, view } = await shelf('garden', {
    open: [],
    before: (win) => win.localStorage.setItem('cd-question-shelf-v1', JSON.stringify({ at: Date.now(), open: ['money-bowl'] })),
  });
  assert.equal(visible()[0], 'money-bowl');
  await mounted;
  assert.deepEqual(visible(), FALLBACK);
  assert.equal(view.localStorage.getItem('cd-question-shelf-v1'), null);
});

test('카드를 누르면 상품과 화면 이름만 기록한다', async () => {
  const { section, view, mounted } = await shelf('home');
  await mounted;
  const events = [];
  view.cdTrack = (...args) => events.push(args);
  const link = section.querySelector('[data-qs-id="love-now"] a');
  link.addEventListener('click', (event) => event.preventDefault());
  link.click();
  assert.deepEqual(events, [['question_shelf_click', { service_id: 'love-now', surface: 'home' }]]);
});

test('번역 스크립트는 정적 셸인 꽃정원에만 붙는다(홈은 React 가 번역한다)', () => {
  const src = (surface) => (renderQuestionShelf({ surface, text }).match(/<script src="\/js\/core\/question-shelf-locale\.js[^"]*" defer>/g) || []).length;
  assert.equal(src('garden'), 1);
  assert.equal(src('home'), 0);
});
test('카드 하나는 링크 하나이고 그림 크기와 상품 화면 주소가 있다', () => {
  const root = new JSDOM(renderQuestionShelf({ surface: 'garden', text })).window.document;
  const questions = [...root.querySelector('template').content.children];
  const cards = [...root.querySelectorAll('[data-qs-list] > li'), ...questions];
  for (const card of cards) {
    const id = card.dataset.qsId;
    assert.equal(card.querySelectorAll('a,button').length, 1, id);
    // 화면이 없는 배포에도 실리는 카드라 열리기 전에는 href 가 없어야 한다(CI verify-dist internal-404).
    assert.equal(card.querySelector('a').getAttribute('href'), questions.includes(card) ? null : `/consultations/${id}/`);
    const image = card.querySelector('img');
    assert.equal(image.getAttribute('src'), `/images/home/garden-v1/${id}.webp`);
    assert.deepEqual([image.width, image.height], [480, 600], id);
    assert.ok(fs.existsSync(`public${image.getAttribute('src').split('?')[0]}`), image.getAttribute('src'));
    const price = card.querySelector('.cd-qshelf__price');
    const { amountKRW } = FEATURE_KEY_PRICE_TABLE[price.dataset.cdPlayFeature];
    assert.equal(price.textContent, `${amountKRW.toLocaleString('ko-KR')}원`, id);
  }
});

test('"운영진이 고른 상담"의 가격은 등록소의 가장 낮은 가격이고, 가격이 갈릴 때만 "부터"를 붙인다', () => {
  for (const service of POPULAR_SERVICES) {
    const prices = service.paymentKeys.map((key) => FEATURE_KEY_PRICE_TABLE[key]?.amountKRW).filter(Boolean);
    assert.equal(service.price, Math.min(...prices), service.id);
    assert.equal(Boolean(service.priceFrom), new Set(prices).size > 1, service.id);
  }
});
