import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { exploreCards } from '../../lib/marketing/explore-cards.mjs';
import { addExploreEntries } from '../../lib/marketing/explore-entries.mjs';

const data = path => JSON.parse(readFileSync(path, 'utf8'));
const cards = exploreCards(data('lib/marketing/yehwa-home.generated.json'), data('public/i18n/ko/catalog.json'));
const { items } = data('lib/marketing/feature-visual-details.generated.json');
const web = { locale: 'ko', app: false };
const enhanced = addExploreEntries(cards, items, web);
const byId = id => enhanced.find(c => c.id === id);

test('소개 링크가 추가돼도 둘러보기의 순서, 기존 href, 상품, 가격, 행사 종료 후 정책은 같다', () => {
  assert.deepEqual(enhanced.map(({ entry, ...card }) => card), cards);
  const ready = enhanced.filter(c => c.entry);
  assert.equal(ready.length, 52);
  assert.equal(ready.filter(c => c.entry.href.startsWith('/consultations/')).length, 8);
  assert.equal(ready.filter(c => c.entry.href.startsWith('/features/')).length, 44);
  for (const { id, href, entry } of ready) {
    assert.notEqual(entry.href, href, id);
    assert.ok(entry.title && entry.intro && entry.art.length, id);
    for (const variant of entry.art) assert.ok(existsSync('public' + variant.src), variant.src);
  }
});

test('신년운세와 붉은 실은 별도 상세와 원래 시작 주소가 있고 무료 도구는 무료 도구 소개로 간다', () => {
  const year = byId('new-year-2027'), red = byId('karma-destiny-ai');
  assert.equal(year.entry.href, '/consultations/new-year-2027/');
  assert.equal(year.href, '/new-year-ai-consultation/');
  assert.match(year.entry.title, /2027/);
  assert.equal(red.entry.href, '/features/karma-destiny-ai/');
  assert.equal(red.href, '/karma-destiny-ai/');
  assert.equal(red.entry.title, items[red.id].headline);
  for (const id of ['ziwei', 'vedic', 'astrology', 'saju', 'sukuyo', 'tarot']) {
    assert.equal(byId(id).entry.href, '/features/' + id + '/');
    assert.match(byId(id).href, /^\/ggulggul\/\?action=/);
  }
  for (const id of ['novel', 'music', 'famous-saju', 'compatibility']) assert.equal(byId(id).entry, undefined);
});

test('검증되지 않은 상품, 다른 결제 키, 이름만 비슷한 실행 동작에는 소개를 붙이지 않는다', () => {
  const wrong = [
    { ...byId('ziwei'), href: byId('saju').href }, { ...byId('new-year-2027'), fk: 'unknown' },
    { ...byId('karma-destiny-ai'), fk: 'unknown' }, { ...byId('tarot-reunion'), href: '/tarot/reunion/?other=1' },
  ].map(({ entry, ...card }) => card);
  assert.deepEqual(addExploreEntries(wrong, items, web), wrong);
  const original = cards.find(c => c.id === 'karma-destiny-ai');
  assert.equal(addExploreEntries([original], { [original.id]: { ...items[original.id], verification: 'draft' } }, web)[0], original);
  assert.equal(addExploreEntries(cards, items, { ...web, app: true }), cards);
  assert.equal(addExploreEntries(cards, items, { ...web, locale: 'en' }), cards);
});
