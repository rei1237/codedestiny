import { WORRY_ITEMS as comparisonItems } from '../../lib/marketing/explore-cards.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { exploreCards } from '../../lib/marketing/explore-cards.mjs';
import { WORRY_IDS } from '../../lib/marketing/explore-view.mjs';
import { guideChoices, guideLines } from '../../lib/marketing/garden-guide.mjs';
import { renderHomeWorries } from '../../lib/marketing/yehwa-home.mjs';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const copy = read('public/i18n/ko/explore.json').explore;
const cards = exploreCards(read('lib/marketing/yehwa-home.generated.json'), read('public/i18n/ko/catalog.json'));

test('정원 입구는 하나이고 여덟 고민이 전체 화면의 같은 주제로 바로 연결된다', () => {
  const nav = JSDOM.fragment(renderHomeWorries(copy)).querySelector('#homeExplore');
  assert.equal(nav.querySelectorAll('a[href="/ggulggul/services/"]').length, 1);
  assert.ok(nav.firstElementChild.matches('a.gk-home-worries__all'));
  assert.equal(nav.firstElementChild.textContent.trim(), '운세 찾기');
  assert.ok(nav.firstElementChild.querySelector('.yh-deck'));
  assert.equal(nav.querySelector('dialog, .yh-guide, [data-guide-for]'), null);
  assert.deepEqual([...nav.querySelectorAll('.gk-home-worries__tile')].map(a => a.getAttribute('href')), WORRY_IDS.map(id => '/ggulggul/services/?worry=' + id));
});

test('연이의 추천은 공개 카탈로그에 있는 상담과 고민별 설명을 쓴다', () => {
  for (const id of WORRY_IDS) {
    assert.ok(guideLines[id].trim(), id);
    const entries = guideChoices[id];
    assert.ok(entries.length >= 2 && entries.length <= 3);
    for (const [key, reason] of entries) {
      assert.ok(cards.some(card => card.id === key && card.href && card.n), key);
      assert.ok(reason.trim());
      assert.ok(comparisonItems[id].includes(key), key);
    }
  }
  assert.deepEqual(guideChoices.year.map(([key]) => key), ['new-year-2027', 'year-caution', 'six-arts-fusion']);
});
