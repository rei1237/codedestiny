import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

import { WORRY_IDS } from '../../lib/marketing/explore-view.mjs';
import { renderHomeWorries } from '../../lib/marketing/yehwa-home.mjs';
import { HOME_HUB_HREFS, renderHomeHubCards } from '../../lib/catalog/services-directory.mjs';

// 2026-12-28 홈 정리: 옛 목록 구역 여섯 개 대신 고민 타일 8개와 '전체 둘러보기', 색인 허브 그림 카드 9개만 둔다.
const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
const shells = ['index.html', 'public/ggulggul/index.html'].map(file => [file, new JSDOM(read(file)).window.document]);
const koExplore = JSON.parse(read('public/i18n/ko/explore.json')).explore;
const fileOf = src => new URL('../../public' + src.split('?')[0], import.meta.url);

test('홈에 옛 목록 구역 여섯 개와 그 코드가 남아 있지 않다', () => {
  for (const [file, doc] of shells) {
    for (const gone of ['.gk-home-cats', '.gk-home-cat', '#cdhStart', '#flowV2Home', '#flowV2HomeMore', '#cdhLightFortunes', '.yh-services-hubs']) {
      assert.equal(doc.querySelectorAll(gone).length, 0, file + ' ' + gone);
    }
    // '모든 운세' 창과 그 안의 운영진 추천 줄도 없다.
    for (const gone of ['#cdAllFortunesRoot', '#cdServiceIndex', '.cd-pop5']) assert.equal(doc.querySelectorAll(gone).length, 0, file + ' ' + gone);
    // 사라진 구역으로 뛰는 화면 안 링크도 없다.
    assert.equal(doc.querySelectorAll('a[href^="#cdhCat"], a[href="#cdhStart"], a[href="#cdhLightFortunes"], a[href^="#flowV2Home"]').length, 0, file);
    assert.equal(doc.querySelectorAll('script[src*="flow-v2-home"]').length, 0, file);
  }
  const template = read('templates/home-funnel.html');
  assert.equal(template.split('{{footerDirectory}}').length - 1, 1, '허브 카드 자리는 하나다');
  for (const slot of ['{{flowV2Home}}', '{{categorySections}}', '{{lightFortunes}}']) assert.ok(!template.includes(slot), slot);
  assert.ok(!existsSync(new URL('../../js/core/flow-v2-home.js', import.meta.url)));
});

test('운세 찾기와 고민 타일 8개가 같은 전체 화면의 기본·고민별 목록으로 간다', () => {
  assert.equal(WORRY_IDS.length, 8);
  for (const [file, doc] of shells) {
    const nav = doc.querySelector('nav#homeExplore');
    const tiles = [...nav.querySelectorAll('.gk-home-worries__tile')];
    assert.deepEqual(tiles.map(tile => tile.getAttribute('href')), WORRY_IDS.map(id => '/ggulggul/services/?worry=' + id), file);
    tiles.forEach((tile, i) => {
      const id = WORRY_IDS[i];
      // data-action 이 있으면 셸의 클릭 처리기가 가로채 옛 창을 연다.
      assert.equal(tile.hasAttribute('data-action'), false, id);
      const label = tile.querySelector('[data-catalog-key]');
      assert.equal(label.getAttribute('data-catalog-key'), 'explore.worry.' + id);
      assert.equal(label.children.length, 0, id + ': 번역은 글자만 든 요소를 바꾼다');
      assert.equal(label.textContent, koExplore.worry[id]);
      const image = tile.querySelector('img');
      for (const attr of ['width', 'height']) assert.ok(Number(image.getAttribute(attr)) > 0, id + ' ' + attr);
      assert.equal(image.getAttribute('loading'), 'lazy');
      const sources = [...tile.querySelectorAll('[srcset]')].flatMap(node => node.getAttribute('srcset').split(',').map(part => part.trim().split(' ')[0]));
      assert.equal(sources.length, 2, id);
      for (const src of sources) assert.ok(existsSync(fileOf(src)), src);
    });
    const all = nav.firstElementChild;
    assert.ok(all.matches('a.gk-home-worries__all'));
    assert.equal(all.textContent.trim(), '운세 찾기');
    assert.equal(nav.querySelectorAll('a[href="/ggulggul/services/"]').length, 1);
    assert.equal(nav.querySelector('form[role="search"]').getAttribute('action'), '/ggulggul/services/');
    assert.equal(nav.querySelector('input[type="search"]').name, 'q');
    assert.equal(all.getAttribute('href'), '/ggulggul/services/');
    assert.equal(all.querySelector('[data-cd-trans]').getAttribute('data-cd-trans'), 'home.gk.exploreAll');
    assert.equal(all.hasAttribute('data-action'), false);
    assert.ok(doc.querySelector('.yh-hero').compareDocumentPosition(nav) & 4, file + ': 히어로 다음');
    assert.ok(nav.compareDocumentPosition(doc.querySelector('#questionShelf')) & 4, file + ': 질문 진열대 앞');
  }
  assert.throws(() => renderHomeWorries({ ...koExplore, worry: { ...koExplore.worry, [WORRY_IDS[0]]: '' } }), /Missing worry label/);
});

test('색인 허브 9개는 서로 다른 그림 카드로 이야기 구역에 남아 있다', () => {
  assert.equal(HOME_HUB_HREFS.length, 9);
  const rendered = new JSDOM(renderHomeHubCards()).window.document;
  for (const [file, doc] of [['renderer', rendered], ...shells]) {
    const cards = [...doc.querySelectorAll('nav#homeServices .gk-home-hubs__card')];
    assert.deepEqual(cards.map(card => card.getAttribute('href')), [...HOME_HUB_HREFS], file);
    const images = cards.map(card => card.querySelector('img').getAttribute('src').split('?')[0]);
    assert.equal(new Set(images).size, 9, file + ': 같은 그림을 두 카드에 쓰지 않는다');
    for (const src of images) assert.ok(existsSync(fileOf(src)), src);
    for (const card of cards) {
      const label = card.querySelector('span[data-cd-trans]');
      assert.ok(label && label.textContent.trim(), card.getAttribute('href') + ' keeps its shell translation key');
      assert.equal(card.hasAttribute('data-action'), false);
    }
  }
  for (const [file, doc] of shells) assert.ok(doc.querySelector('.gk-home-stories nav#homeServices'), file);
});
