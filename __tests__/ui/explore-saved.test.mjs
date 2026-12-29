import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { exploreCards } from '../../lib/marketing/explore-cards.mjs';
import { OLD_IDS, noteRecent, readSaved, savedCards, toggleKept } from '../../lib/marketing/explore-saved.mjs';

const json = file => JSON.parse(fs.readFileSync(new URL('../../' + file, import.meta.url), 'utf8'));
const cards = exploreCards(json('lib/marketing/yehwa-home.generated.json'), json('public/i18n/ko/catalog.json'));

function storage(initial = {}) {
  const data = new Map(Object.entries(initial));
  globalThis.localStorage = { getItem:key => data.get(key) ?? null, setItem:(key, value) => data.set(key, value) };
}

test('옛 창에서 남긴 기록이 새 카드로 이어지고 모르는 이름은 건너뛴다', () => {
  for (const id of Object.values(OLD_IDS)) assert.ok(cards.some(card => card.id === id), id);
  storage({ 'cd.fortuneFavorites.v1':'["love-secret-ai","points"]', 'cd.fortuneRecent.v1':'["tarot-reunion","love-secret-ai"]' });
  const { kept, ids } = readSaved();
  assert.ok(kept.includes('love-now'));
  assert.deepEqual(savedCards(cards, ids).map(card => card.id), ['love-now', 'tarot-reunion']);
});

test('최근 본 운세는 새것부터 여덟 개만 남고 즐겨찾기는 켜고 끌 수 있다', () => {
  storage();
  cards.slice(0, 10).forEach(card => noteRecent(card.id));
  noteRecent(cards[5].id);
  assert.deepEqual(readSaved().ids, [5, 9, 8, 7, 6, 4, 3, 2].map(index => cards[index].id));
  assert.deepEqual(toggleKept(cards[2].id), [cards[2].id]);
  assert.equal(readSaved().ids[0], cards[2].id);
  assert.deepEqual(toggleKept(cards[2].id), []);
});

test('저장이 막히거나 깨져 있어도 빈 목록으로 시작한다', () => {
  storage({ 'cd.fortuneRecent.v1':'{', 'cd.fortuneFavorites.v1':'{"a":1}' });
  assert.deepEqual(readSaved(), { kept:[], ids:[] });
  globalThis.localStorage = { getItem() { throw new Error('막힘'); }, setItem() { throw new Error('막힘'); } };
  assert.deepEqual(readSaved(), { kept:[], ids:[] });
  assert.doesNotThrow(() => { noteRecent('a'); toggleKept('a'); });
});
