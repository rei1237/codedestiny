import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORRY_ITEMS, exploreCards, exploreConceptCards, localizeCards, localizedShellHref } from '../../lib/marketing/explore-cards.mjs';
import { findCards, searchIndex } from '../../lib/marketing/explore-search.mjs';
import { matchesOneQuestion } from '../../lib/marketing/one-question-entry.mjs';
import { readOpenConcepts } from '../../js/core/question-shelf.mjs';
import { pickCandidates } from '../../lib/marketing/explore-picks.mjs';
import { CARD_ART, SETS, WORRY_ART } from '../../scripts/images/build-explore-art.mjs';
import { EMPTY, SHELF_IDS, SHELF_SIZE, TOPIC_IDS, WORRY_IDS, WORRY_SIZE, exploreQuery, filterCards, isFree, parseExploreState, pickScope, shelfCards } from '../../lib/marketing/explore-view.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const json = file => JSON.parse(read(file));
const registry = json('lib/marketing/yehwa-home.generated.json');
const catalog = json('public/i18n/ko/catalog.json');
const cards = exploreCards(registry, catalog);
const ids = list => list.map(card => card.id);

test('카드는 서비스 하나에 하나이고 그림 파일이 실제로 있다', () => {
  assert.equal(cards.length, 105);
  for (const key of ['id', 'q', 'href']) assert.equal(new Set(cards.map(card => card[key])).size, cards.length, key);
  const keyed = cards.filter(card => card.fk);
  assert.equal(new Set(keyed.map(card => card.fk)).size, keyed.length, '상품 키');
});

test('카드와 고민 타일은 서비스에 있던 그림을 카드마다 하나씩 쓴다', () => {
  // 표에는 카드 전부와, 카드가 아닌 읽을거리 '길잡이' 한 장만 있다.
  assert.deepEqual(Object.keys(CARD_ART).sort(), [...ids(cards), 'guides'].sort());
  assert.deepEqual(Object.keys(WORRY_ART), WORRY_IDS);
  const sources = Object.values(CARD_ART).map(row => row[0]);
  assert.equal(new Set(sources).size, sources.length, '같은 원본을 두 카드가 쓴다');
  const [cardSet, worrySet] = SETS;
  const files = new Set();
  const add = file => { assert.ok(fs.existsSync(path.join(root, file)), file); files.add(createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex')); };
  for (const id of Object.keys(CARD_ART)) for (const width of cardSet.widths) add(`public/images/explore/cards/${id}-${width}.webp`);
  assert.equal(files.size, sources.length * cardSet.widths.length, '내용이 같은 카드 그림');
  for (const id of WORRY_IDS) for (const width of worrySet.widths) add(`public/images/explore/worries/${id}-${width}.webp`);
  for (const source of sources) assert.ok(fs.existsSync(path.join(root, 'public', source + '.webp')), source);
});

test('고른 조건은 주소에 남고 그대로 되살아난다', () => {
  const states = [{}, { topic:'love', free:true }, { worry:'reunion' }, { shelf:'deep' }, { q:'이사 날짜' }, { method:'tarot', price:'low', sort:'price' }];
  for (const part of states) {
    const state = { ...EMPTY, ...part };
    assert.deepEqual(parseExploreState(exploreQuery(state)), state);
  }
  assert.equal(exploreQuery(EMPTY), '');
  assert.equal(parseExploreState('?view=consult').shelf, 'deep');
  assert.deepEqual(parseExploreState('?topic=nope&worry=nope&method=nope&price=nope&sort=nope'), EMPTY);
  assert.deepEqual({ ...EMPTY, ...pickScope({ worry:'money' }) }, { ...EMPTY, worry:'money' });
});

test('선반은 언제나 가득 차고, 무료 행사가 끝나면 유료 카드가 무료 선반과 무료만에서 빠진다', () => {
  for (const promo of [true, false]) {
    for (const shelf of SHELF_IDS) assert.ok(shelfCards(cards, shelf, promo).length >= SHELF_SIZE, `${shelf} ${promo}`);
    const free = filterCards(cards, { ...EMPTY, free:true }, { promo, worries:WORRY_ITEMS });
    assert.ok(free.length && free.every(card => isFree(card, promo)));
    assert.ok(shelfCards(cards, 'free', promo).every(card => isFree(card, promo)));
    assert.equal(ids(free).includes('tarot-reunion'), promo);
  }
});

test('주제와 고민은 모두 카드로 이어지고 고민은 정한 순서를 지킨다', () => {
  const options = { promo:true, worries:WORRY_ITEMS };
  for (const topic of TOPIC_IDS) assert.ok(filterCards(cards, { ...EMPTY, topic }, options).length >= 4, topic);
  for (const worry of WORRY_IDS) {
    const found = ids(filterCards(cards, { ...EMPTY, worry }, options));
    assert.ok(found.length >= 3, worry);
    assert.deepEqual(found, WORRY_ITEMS[worry].filter(id => found.includes(id)), worry);
  }
});

test('검색은 생활 속 말로 찾고, 없는 말에는 가까운 서비스 세 개를 준다', () => {
  const index = searchIndex({ registry, copy:catalog, cards, now:Date.parse('2026-12-28T00:00:00+09:00') });
  for (const [query, id] of [['남친', 'tarot-love-relationship'], ['남친', 'love-now'], ['퇴사', 'tarot-ijik'], ['이사', 'son-eomneun-nal'], ['태몽', 'dream'], ['로또', 'saju-lotto'], ['미니게임', 'mini-games'], ['뇌구조', 'destiny-anatomy']]) {
    assert.ok(findCards(index, query).matches.includes(id), query);
  }
  const none = findCards(index, '우주여행');
  assert.equal(none.matches.length, 0);
  assert.equal(new Set(none.suggestions).size, 3);
});

test('한 질문 상담은 홈 검색이 알아듣는 말로 모두 찾히고, 웹에서만 되는 상담은 앱에 카드가 없다', () => {
  const id = 'yeoni-one-question';
  const index = searchIndex({ registry, copy:catalog, cards, now:Date.parse('2026-12-28T00:00:00+09:00') });
  for (const query of ['한질문', '한 질문', '한 질문 상담', '질문', '질문하기', '질문 상담', '고민상담', '짧은 상담', '카톡', '카톡 상담', '카카오톡', '카카오톡 상담', '카카오톡으로 받기']) {
    assert.ok(matchesOneQuestion(query), query);
    assert.ok(findCards(index, query).matches.includes(id), query);
  }
  assert.ok(findCards(index, '질문 하나').matches.includes(id));
  for (const query of ['한 질문', '한 질문 상담']) assert.equal(findCards(index, query).matches[0], id, query);
  assert.deepEqual(ids(cards).filter(item => !ids(exploreCards(registry, catalog, { app:true })).includes(item)).sort(), ['life-fortune-ai', id]);
  assert.match(read('app/components/explore/ExplorePage.jsx'), /exploreCards\(registry, catalog, \{ app:IS_APP_BUILD \}\)/);
});

test('외국어 화면은 같은 카드를 빠짐없이 옮긴다', () => {
  const shape = (value, at = '') => (value && typeof value === 'object' ? Object.entries(value).flatMap(([key, next]) => shape(next, `${at}.${key}`)) : [at]);
  const { explore } = json('public/i18n/ko/explore.json');
  for (const locale of ['en', 'ja', 'zh-cn', 'zh-tw']) {
    const { cards:texts, ...words } = json(`public/i18n/${locale}/explore.json`).explore;
    assert.deepEqual(shape(words).sort(), shape(explore).sort(), locale);
    assert.deepEqual(Object.keys(texts).sort(), ids(cards).sort(), locale);
    assert.doesNotMatch(JSON.stringify([words, localizeCards(cards, texts, href => href)]), /[가-힣]/, locale);
  }
});

test('셸에서 여는 카드는 외국어 화면에서 그 언어 셸로 간다', () => {
  const shell = cards.map(card => localizedShellHref(card.href, 'en')).filter(Boolean);
  assert.equal(shell.length, 9);
  for (const href of shell) assert.match(href, /^\/en\/\?action=\w+/);
  assert.equal(localizedShellHref('/today/', 'en'), null);
});

test('질문형 상담은 목록에 섞이지 않고, 서버가 판매 중이라고 답한 것만 화면에 붙는다', () => {
  const concepts = exploreConceptCards(json('public/i18n/ko/concept.json'));
  assert.ok(concepts.length && concepts.every(card => card.concept && card.keys.length === 2 && !ids(cards).includes(card.id)));
  const view = read('app/components/explore/Explore.jsx');
  assert.match(view, /readOpenConcepts\(/);
});

test('문구 묶음은 렌더마다 새로 만들지 않는다(새로 만들면 검색 중 렌더가 끝없이 돈다)', () => {
  const words = read('app/components/explore/Explore.jsx').match(/function useWords\([\s\S]*?\r?\n}/)[0];
  assert.match(words, /const own = useMemo\(/);
  assert.match(words, /return wanted && other\?\.lang === wanted \? other : own;/);
});

test('판매가 열린 질문형 상담은 고민·주제·검색·추천에 나오고, 닫히거나 앱이면 어디에도 없다', async () => {
  const LIVE = { 'money-bowl':['money', 'work', '돈'], 'nine-charm':['self', 'love', '매력'], 'marriage-secret':['compat', 'love', '결혼'], 'reunion-reading':['reunion', 'love', '재회'],
    'crush-reading':['heart', 'love', '썸'], 'slump-reading':[null, 'love', '권태기'], 'success-path':[null, 'self', '성공'], 'noble-and-foe':[null, 'self', '귀인'] };
  const NOT_FOR_SALE = ['egypt-oracle'];
  const concepts = exploreConceptCards(json('public/i18n/ko/concept.json'));
  const server = (open, app = false) => ({ AbortController, setTimeout, clearTimeout, __cdAppContext:{ isApp:() => app }, fetch:async () => ({ ok:true, json:async () => ({ open }) }) });
  const shown = await readOpenConcepts(ids(concepts), server([...Object.keys(LIVE), ...NOT_FOR_SALE]));
  assert.deepEqual([...shown].sort(), Object.keys(LIVE).sort());
  const open = [...cards, ...concepts.filter(card => shown.includes(card.id))];
  assert.equal(open.length, 113);
  const keys = open.map(card => card.fk).filter(Boolean);
  assert.equal(new Set(keys).size, keys.length, '상품 키');
  const index = searchIndex({ registry, copy:catalog, cards:open, now:Date.parse('2026-12-28T00:00:00+09:00') });
  const options = { promo:true, worries:WORRY_ITEMS };
  const deep = ['people', 'work', 'year', 'self'].flatMap(concern => pickCandidates(open, concern, 'deep', true).map(({ card }) => card.id));
  for (const [id, [worry, topic, query]] of Object.entries(LIVE)) {
    if (worry) {
      const found = ids(filterCards(open, { ...EMPTY, worry }, options));
      assert.equal(found[1], id, worry);
      assert.ok(found.length >= 3 && found.length <= WORRY_SIZE, worry);
    }
    assert.ok(ids(filterCards(open, { ...EMPTY, topic }, options)).includes(id), topic);
    assert.ok(findCards(index, query).matches.includes(id), query);
    assert.ok(deep.includes(id), id);
  }
  for (const id of NOT_FOR_SALE) assert.ok(!ids(concepts).includes(id) && !ids(cards).includes(id) && !Object.values(WORRY_ITEMS).flat().includes(id), id);
  for (const view of [server([]), server(Object.keys(LIVE), true), { ...server([]), fetch:async () => { throw new Error('offline'); } }]) {
    assert.deepEqual(await readOpenConcepts(ids(concepts), view), []);
  }
});
