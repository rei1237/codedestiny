import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HOME_SEARCH_COPY, HOME_SEARCH_LINES, homeSearchDescription } from '../../lib/marketing/home-search-copy.mjs';
import { catalogEntries, searchCatalog } from '../../lib/marketing/explore-catalog.mjs';

const read = path => JSON.parse(readFileSync(new URL('../../' + path, import.meta.url), 'utf8'));
const entries = catalogEntries(read('lib/marketing/yehwa-home.generated.json'), read('public/i18n/ko/catalog.json'));

test('홈의 한 줄은 현재 항목에 대응하고 화면에 표시할 때만 사용한다', () => {
  const before = structuredClone(entries);
  const lines = entries.map(homeSearchDescription);
  assert.equal(new Set(lines).size, entries.length);
  for (const item of entries) {
    assert.ok(Object.hasOwn(HOME_SEARCH_LINES, item.id), item.id);
    const line = homeSearchDescription(item);
    assert.ok(line.length > 0 && line.length <= 30, item.id);
    assert.doesNotMatch(line, /100%|무조건|반드시|절대|보장|무료 제공|무제한|평생 이용|자동 지급|코인|[0-9]원/);
  }
  assert.deepEqual(entries, before);
});

test('재회의 배경과 이직의 판단 기준을 보여 주고 기존 검색과 새 항목의 설명을 보존한다', () => {
  const find = (query, id) => searchCatalog(entries, query).find(item => item.id === id);
  assert.match(homeSearchDescription(find('재회', 'tarot-reunion')), /멈춘 이유/);
  assert.match(homeSearchDescription(find('이직', 'tarot-ijik')), /일일까, 회사일까/);
  assert.equal(homeSearchDescription({ id:'future-service', desc:'기존 안내' }), '기존 안내');
  assert.match(HOME_SEARCH_COPY.empty, /입력/);
});
