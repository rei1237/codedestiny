// Exercise the real source, including the mobile collection's detached cards.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const root = path.resolve(__dirname, '../..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const art = JSON.parse(read('lib/marketing/service-introduction-art.json'));

async function boot(detach) {
  const dom = new JSDOM(read('index.html'), { url: 'https://code-destiny.com/ggulggul/', runScripts: 'outside-only', virtualConsole: new VirtualConsole() });
  const { window } = dom;
  if (detach) {
    window.document.querySelectorAll('.feat-collection[id],.tarot-collection[id]').forEach(collection => {
      collection.__cdLazyCards = Array.from(collection.querySelectorAll('.tarot-tile,.feature-card'));
      collection.__cdLazyCards.forEach(card => card.remove());
    });
  }
  window.eval(read('js/core/service-registry.js'));
  window.eval(read('js/core/home-service-finder.js'));
  if (window.document.readyState === 'loading') await new Promise(resolve => window.addEventListener('DOMContentLoaded', resolve, { once: true }));
  return dom;
}

// Independent destinations, not every payment SKU or alternate entry to the same report.
test('worry tiles narrow the Explore catalogue without losing cards and searching always escapes them', async () => {
  const { cards } = await import('../fixtures/explore-cards.mjs');
  const { WORRY_ITEMS } = await import('../../lib/marketing/explore-cards.mjs');
  const { EMPTY, WORRY_IDS, filterCards, pickScope } = await import('../../lib/marketing/explore-view.mjs');
  const { findCards, searchIndex } = await import('../../lib/marketing/explore-search.mjs');
  const json = name => JSON.parse(read(name));
  const worry = id => filterCards(cards, { ...EMPTY, ...pickScope({ worry: id }) }, { promo: true, worries: WORRY_ITEMS, matches: null });
  assert.equal(WORRY_IDS.length, 8);
  for (const id of WORRY_IDS) {
    const list = worry(id);
    assert.ok(list.length >= 3 && list.length < cards.length, id);
    assert.ok(list.every(card => cards.includes(card)), id);
  }
  assert.equal(worry('reunion')[0].id, 'tarot-reunion');
  // 검색어를 넣으면 고른 고민은 풀리고 전체에서 찾는다.
  const index = searchIndex({ registry: json('lib/marketing/yehwa-home.generated.json'), copy: json('public/i18n/ko/catalog.json'), cards });
  const found = filterCards(cards, { ...EMPTY, q: '궁합' }, { promo: true, worries: WORRY_ITEMS, matches: findCards(index, '궁합').matches });
  assert.ok(found.length > 0 && found.some(card => !worry('reunion').includes(card)));
  const page = read('app/components/explore/Explore.jsx');
  assert.match(page, /aria-pressed=\{state\.worry === id\} onClick=\{\(\) => chooseWorry\(id\)\}/);
});

test('unknown birth time keeps its explanation tied to the button', async () => {
  const dom = await boot(true);
  try {
    const { document } = dom.window;
    assert.equal(document.getElementById('birthTimeTip').getAttribute('aria-describedby'), 'birthTimeUnknownNote');
    assert.match(document.getElementById('birthTimeUnknownNote').textContent, /시주를 비워/);
  } finally { dom.window.close(); }
});

const experts = [
  ['life-fortune-ai-consultation', 'saju', 'life-fortune-ai'],
  ['sukuyo-compatibility-ai', 'sukuyo', 'sukuyo-compatibility-ai'],
  ['ziwei-ai-consultation', 'ziwei', 'ziwei-ai'],
  ['astrology-ai-consultation', 'astrology', 'astrology-ai'],
  ['vedic-ai-consultation', 'vedic', 'vedic-ai'],
  ['nakshatra-ai-consultation', 'vedic', 'nakshatra-ai'],
  ['nakshatra-vvip-codex', 'sukuyo', 'nakshatra-vvip-codex'],
  ['neo-email-consultation', 'saju', 'neo-consultation'],
];

for (const detached of [false, true]) test(`all source services retain classification and assigned art (${detached ? 'mobile detached' : 'desktop'})`, async () => {
  const dom = await boot(detached);
  try {
    const { window } = dom;
    const filter = window.CodeDestinyAllFortunes.filter;
    const all = filter({});
    assert.ok(all.length >= 86, `unexpected catalogue shrink: ${all.length}`);
    for (const item of all) {
      assert.ok(item.tagged && item.methods.length && item.purposes.length, `unclassified: ${item.name}`);
      for (const method of item.methods) assert.ok(filter({ methods: [method] }).some(entry => entry === item), `${item.name}: ${method}`);
      if (item.image) assert.ok(fs.existsSync(path.join(root, 'public', item.image)), `missing art: ${item.name}`);
    }
    for (const [featureKey, method, artId] of experts) {
      const item = filter({ methods: [method] }).find(entry => entry.featureKey === featureKey);
      assert.ok(item, `${featureKey} missing in ${method}`);
      assert.equal(item.image, art[artId].cardImage);
      assert.ok(filter({ methods: [method], query: item.name }).some(entry => entry === item));
    }
    assert.ok(filter({methods:['etc']}).some(item => item.id === 'omikuji'));
    assert.ok(filter({methods:['ziwei']}).some(item => item.id === 'master-love-codex'));
    for (const method of ['saju','ziwei','vedic','astrology']) assert.ok(filter({methods:[method]}).some(item => item.id === 'neo-operation-room'));
    for (const method of ['saju','ziwei','vedic','astrology','tarot','sukuyo']) assert.ok(filter({methods:[method]}).some(item => item.id === 'fortune-chat'));
    for (const id of ['saju-compatibility','saju-fpti']) assert.ok(filter({methods:['saju']}).some(item => item.id === id));
    assert.ok(!all.some(item => item.id === 'love-code' || /love-simulation/.test(item.href)));
  } finally { dom.window.close(); }
});

test('saju compatibility and the FPTI test keep their own Explore artwork', async () => {
  const { exploreCard } = await import('../fixtures/explore-cards.mjs');
  const { CARD_ART } = await import('../../scripts/images/build-explore-art.mjs');
  const seen = [];
  for (const [id, href] of [['compatibility', '/saju/compatibility/'], ['saju-fpti', '/saju-fpti/']]) {
    assert.equal(exploreCard(id).href, href);
    seen.push(CARD_ART[id][0]);
    for (const width of [320, 640]) assert.ok(fs.existsSync(path.join(root, 'public/images/explore/cards', `${id}-${width}.webp`)), id);
  }
  for (const source of seen) assert.equal(Object.values(CARD_ART).filter(row => row[0] === source).length, 1, source + ' is not another service illustration');
});

test('source taxonomy rejects misspelled tags rather than silently losing services', async () => {
  const dom = await boot(false);
  try {
    const meta = dom.window.__cdServiceRegistryMeta;
    for (const tile of dom.window.document.querySelectorAll('[data-cd-methods]')) {
      for (const [attr, allowed] of [['data-cd-methods', meta.methods], ['data-cd-purposes', meta.purposes]]) {
        const tags = tile.getAttribute(attr).split(/\s+/);
        assert.ok(tags.length);
        for (const tag of tags) assert.ok(allowed.includes(tag), `${tile.textContent.trim()}: ${attr}=${tag}`);
      }
    }
  } finally { dom.window.close(); }
});

// 2026-12-11 category source of truth: lib/marketing/home-categories.mjs must name every runtime catalogue key.
async function catalogueKeys(detached) {
  const dom = await boot(detached);
  try {
    const { keyOf, filter } = dom.window.CodeDestinyAllFortunes;
    const { mountQuestionShelf } = await import('../../js/core/question-shelf.mjs');
    const shelf = dom.window.document.querySelector('[data-question-shelf="garden"]');
    assert.equal(filter({ query: '풍수 인테리어' }).some(item => item.id === 'feng-shui'), false);
    dom.window.fetch = async () => ({ ok: true, json: async () => ({ open: ['feng-shui'] }) });
    await mountQuestionShelf(shelf, dom.window);
    for (const region of ['sky', 'strategy']) {
      const found = filter({ category: 'family', methods: ['ziwei'], region, query: '풍수 인테리어' });
      assert.equal(found.length, 1);
      assert.equal(found[0].href, '/consultations/feng-shui/');
      assert.equal(found[0].paid, true);
    }
    const keys = filter({}).map(item => keyOf(item));
    for (const key of keys) assert.ok(key, 'catalogue item without a stable key');
    assert.equal(new Set(keys).size, keys.length, `duplicate catalogue keys: ${keys.filter((key, index) => keys.indexOf(key) !== index)}`);
    return { keys, purposes: dom.window.__cdServiceRegistryMeta.purposes.slice() };
  } finally { dom.window.close(); }
}

test('every catalogue key sits in exactly one of CATEGORY_BY_SERVICE or NON_FORTUNE_KEYS', async () => {
  const { CATEGORY_BY_SERVICE, NON_FORTUNE_KEYS } = await import('../../lib/marketing/home-categories.mjs');
  for (const detached of [false, true]) {
    const { keys } = await catalogueKeys(detached);
    for (const key of keys) {
      const mapped = Object.prototype.hasOwnProperty.call(CATEGORY_BY_SERVICE, key);
      const excluded = NON_FORTUNE_KEYS.includes(key);
      assert.ok(mapped !== excluded, `${key}: ${mapped ? 'both mapped and excluded' : 'missing from home-categories.mjs'} (${detached ? 'detached' : 'desktop'})`);
    }
  }
});

test('category mapping names only real categories and live catalogue keys', async () => {
  const { HOME_CATEGORIES, CATEGORY_BY_SERVICE, NON_FORTUNE_KEYS } = await import('../../lib/marketing/home-categories.mjs');
  const ids = HOME_CATEGORIES.map(category => category.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const [key, id] of Object.entries(CATEGORY_BY_SERVICE)) assert.ok(ids.includes(id), `${key}: unknown category ${id}`);
  const { keys } = await catalogueKeys(false);
  for (const key of [...Object.keys(CATEGORY_BY_SERVICE), ...NON_FORTUNE_KEYS]) assert.ok(keys.includes(key), `stale key not in catalogue: ${key}`);
});

test('legacy purpose hashes all resolve to a category', async () => {
  const { HOME_CATEGORIES } = await import('../../lib/marketing/home-categories.mjs');
  const { purposes } = await catalogueKeys(false);
  assert.ok(purposes.length);
  const covered = HOME_CATEGORIES.flatMap(category => category.legacyPurposes);
  for (const purpose of purposes) assert.equal(covered.filter(entry => entry === purpose).length, 1, `legacy purpose ${purpose} must map to exactly one category`);
});
