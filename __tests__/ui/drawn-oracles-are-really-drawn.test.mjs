// 찻잎은 뽑기다. 이름·날짜 해시로 답이 정해지면 안 된다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const cut = (source, from, to) => {
  const start = source.indexOf(from); const end = source.indexOf(to, start + from.length);
  assert.ok(start >= 0 && end > start, from);
  return source.slice(start, end);
};
const storage = (seed = {}) => { const map = new Map(Object.entries(seed)); return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, String(value)), map }; };
const numbers = (list) => { let at = 0; return { getRandomValues(box) { box[0] = list[at++ % list.length]; return box; } }; };

const tea = read('royal-tea-oracle.html');
const cups = (localStorage, crypto) => vm.runInNewContext([
  cut(tea, 'const SYMBOLS =', 'const canvas ='), cut(tea, 'function getSymbolKeywords', 'function getDrinkerKey'),
  cut(tea, 'function getKstDateKey', 'function setRoyalTeaPaymentPending'), '({ buildCupMap })',
].join('\n'), { Date, localStorage, crypto, getDrinkerKey: () => 'same-person' });

test('찻잔은 난수로 뽑고, 뽑은 잔은 저장해 다시 연다', () => {
  const shelf = storage();
  const first = cups(shelf, numbers([11])).buildCupMap('love');
  assert.equal(cups(shelf, numbers([99999])).buildCupMap('love').serial, first.serial, '같은 날 같은 물음은 뽑아 둔 잔');
  const other = new Set([7, 5000, 123456789, 4000000000].map((drawn) => cups(storage(), numbers([drawn])).buildCupMap('love').serial));
  assert.equal(other.size, 4, '같은 사람·같은 날이라도 뽑은 값이 다르면 다른 잔');
  assert.doesNotMatch(tea, /cyrb|fnv|hashString|hashCode|Math\.imul\([^)]*charCodeAt/u);
});
