import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogEntries, searchCatalog, searchExplore } from '../../lib/marketing/explore-catalog.mjs';
import { FREE_FORTUNE_PROMO_EXPIRES_AT } from '../../lib/payment/free-fortune-policy.mjs';
import { CONCERNS, FALLBACK_SUGGESTIONS } from '../../lib/catalog/service-discovery.mjs';
import { FLOW_V2 } from '../../lib/flow-v2/flags.mjs';

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
const catalog = catalogEntries(
  JSON.parse(read('lib/marketing/yehwa-home.generated.json')),
  JSON.parse(read('public/i18n/ko/catalog.json')),
  Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT) - 1,
);
const ids = query => searchCatalog(catalog, query).map(item => item.id);
const love = FLOW_V2 ? 'love-pattern' : 'master-love-codex';
const naming = FLOW_V2 ? 'baby-naming' : 'naming-ai';
const newYear = FLOW_V2 ? 'new-year-2027' : 'new-year-ai';

// 지시서 5-3 검색 테스트 표
const FIRST = [
  [['전남친', '전여친', '재회'], 'tarot-reunion'],
  [['이사', '결혼 날짜', '택일', '이사 날짜'], 'nakshatra-muhurta'],
  [['애기 이름', '아기이름', '개명', '작명'], naming],
  [['삼재'], 'samjae'],
  [['내년', '2027'], newYear],
  [['별자리'], 'astrology'],
  [['손금'], 'palm-reading'],
  [['관상'], 'physiognomy'],
  [['꿈'], 'dream'],
];
for (const [queries, id] of FIRST) {
  test(`${queries.join('·')} → ${id} 가 1위`, () => {
    for (const query of queries) assert.equal(ids(query)[0], id, `${query}: ${ids(query).slice(0, 5)}`);
  });
}

test('속마음·썸·짝사랑 → 말과 행동 사이와 우리는 무슨 사이가 3위 안', () => {
  for (const query of ['속마음', '썸', '짝사랑']) {
    const top = ids(query).slice(0, 3);
    for (const id of ['tarot-mindscan', 'tarot-love-relationship']) assert.ok(top.includes(id), `${query}: ${top}`);
  }
});

test('퇴사·이직·취업 → 이직 타로와 직업 적성이 3위 안', () => {
  for (const query of ['퇴사', '이직', '취업']) {
    const top = ids(query).slice(0, 3);
    for (const id of ['tarot-ijik', 'career-style']) assert.ok(top.includes(id), `${query}: ${top}`);
  }
});

test('돈·재물 → 상위 3개가 모두 재물 주제', () => {
  const money = new Set(['ziwei', 'neo-direct-strategy', 'neo-operation-room', 'saju-sibyl', 'life-golden-map', 'life-book-ai', 'destiny-compass']);
  for (const query of ['돈', '재물']) {
    const top = ids(query).slice(0, 3);
    assert.equal(top.length, 3, query);
    for (const id of top) assert.ok(money.has(id), `${query}: ${top}`);
  }
});

test('이사 결과에 연애 패턴 풀이가 없다(두 글자는 낱말 시작만)', () => {
  assert.ok(!ids('이사').includes(love), ids('이사').join(','));
  assert.ok(!ids('결혼 날짜').includes(love));
});

test('띄어쓰기·초성·가벼운 오타를 견딘다', () => {
  assert.equal(ids('재 회')[0], 'tarot-reunion');
  assert.ok(ids('ㅅㅈ').includes('saju'));
  assert.ok(ids('연예운').length > 0);
  assert.equal(ids('흑 월 의 경 고')[0], FLOW_V2 ? 'year-caution' : 'heukwol');
});

test('무료 도구는 검색되고 무료로 분류된다', () => {
  for (const [query, id] of [['삼재띠', 'samjae'], ['손 없는 날', 'son-eomneun-nal'], ['띠궁합', 'tti-compat']]) {
    assert.equal(ids(query)[0], id, query);
    assert.equal(catalog.find(item => item.id === id).free, true);
  }
});

test('속궁합은 그 내용을 다루는 연애운에만 연결된다', () => {
  if (!FLOW_V2) return;
  assert.deepEqual(ids('속궁합'), ['love-now']);
});

test('결과가 없으면 일치 결과 대신 따로 표시할 제안 3개를 준다', () => {
  const { matches, suggestions } = searchExplore(catalog, 'zzqqxx');
  assert.equal(matches.length, 0);
  assert.deepEqual(suggestions.map(item => item.id), FALLBACK_SUGGESTIONS.filter(id => catalog.some(item => item.id === id)));
  assert.deepEqual(searchExplore(catalog, '재회').suggestions, []);
});

test('고민 버튼 8개는 각각 3~5개의 실제 카드로 펼쳐진다', () => {
  assert.equal(CONCERNS.length, 8);
  for (const concern of CONCERNS) {
    const found = concern.items.filter(id => catalog.some(item => item.id === id));
    assert.ok(found.length >= 3 && found.length <= 5, concern.id + ':' + found);
  }
});
