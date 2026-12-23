import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { exploreTopics } from '../../lib/marketing/explore-topics.mjs';
import { catalogEntries, searchCatalog } from '../../lib/marketing/explore-catalog.mjs';

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
const catalog = catalogEntries(JSON.parse(read('lib/marketing/yehwa-home.generated.json')), JSON.parse(read('public/i18n/ko/catalog.json')));

test('every browse entry has a small set of distinct, searchable reading topics', () => {
  for (const entry of catalog) {
    const topics = exploreTopics[entry.id];
    assert.ok(topics?.length >= 2 && new Set(topics).size === topics.length, entry.id);
    for (const text of topics) {
      assert.ok(text.trim() && text.length <= 22 && !/무조건|100%|자동 지급/.test(text), text);
      assert.ok(searchCatalog(catalog, text).some(hit => hit.id === entry.id), text);
    }
  }
});

test('compact illustrations preserve the original, including all work and wealth products', () => {
  const variants = JSON.parse(read('app/components/explore-images.json'));
  for (const id of ['tarot-ijik','neo-direct-strategy','life-golden-map','saju-sibyl']) {
    const item = catalog.find(entry => entry.id === id);
    // 3:4 탐색 포스터(discovery-ux stage 4)는 360px 원본이 곧 작은 그림이라 변형본을 따로 두지 않는다.
    if (item) assert.ok(variants[item.image] || /^\/images\/posters\/[a-z0-9-]+-360\.webp$/.test(item.image), id);
  }
  for (const [src, variant] of Object.entries(variants)) {
    assert.ok(existsSync('public' + src), src);
    assert.ok(statSync('public' + variant).size > 1024, variant);
  }
  assert.ok(statSync('public/images/home/explore-v1/moon-book.webp').size < statSync('public/images/home/illustrated/moon-book.webp').size);
});
