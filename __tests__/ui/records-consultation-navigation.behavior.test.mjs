import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { RECORD_SERVICES } from '../../lib/records/service-registry.js';
import { exploreCards } from '../../lib/marketing/explore-cards.mjs';
import { parseExploreState, shelfCards } from '../../lib/marketing/explore-view.mjs';

function readClient(path) {
  const source = fs.readFileSync(path, 'utf8');
  const ast = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  return (predicate, context) => {
    let match;
    function visit(node) {
      if (predicate(node, ast)) match = node;
      ts.forEachChild(node, visit);
    }
    visit(ast);
    assert.ok(match, 'expected component handler');
    const code = ts.transpile('(' + match.getText(ast) + ')', { target: ts.ScriptTarget.ES2022 });
    return vm.runInNewContext(code, context);
  };
}

const records = readClient('app/records/RecordsClient.tsx');
const love = readClient('app/love-secret-ai/LoveSecretAiClient.tsx');
const named = name => node => ts.isFunctionDeclaration(node) && node.name?.text === name;

test('옛 상담 목록의 상담은 모두 둘러보기의 상담 보기에 그림과 함께 있다', () => {
  const json = path => JSON.parse(fs.readFileSync(path, 'utf8'));
  const cards = exploreCards(json('lib/marketing/yehwa-home.generated.json'), json('public/i18n/ko/catalog.json'));
  const { shelf } = parseExploreState('?view=consult');
  const initializer = name => node => node.parent?.initializer === node && node.parent.name?.getText() === name;
  const stories = readClient('app/consultations/stories.ts');
  const ids = ['signatureStoryIds', 'expertStoryIds'].flatMap(name => [...stories(initializer(name), {})]);
  assert.ok(ids.includes('fusion') && ids.includes('tea'));
  const page = href => href.split('?')[0];
  for (const promo of [true, false]) for (const id of ids) {
    // 찻집은 상품이 여럿이라 둘러보기에는 세 장 타로 상담으로 들어 있다.
    const href = id === 'tea' ? '/consultations/tarot-three/' : page(RECORD_SERVICES.find(item => item.id === id).href);
    const card = shelfCards(cards, shelf, promo).find(item => page(item.href) === href);
    assert.ok(card, id);
    for (const width of [320, 640]) assert.ok(fs.existsSync(`public/images/explore/cards/${card.id}-${width}.webp`), `${id} ${width}`);
  }
});

test('보관함은 한글 조합 중 검색을 보류하고 확정 시 이전 복원 위치를 비운다', () => {
  const composing = { current: true }, pendingScroll = { current: 300 };
  const restore = { current: { y: 300, pages: 3 } }, drafts = [], queries = [];
  const change = records(named('changeSearch'), {
    composing, pendingScroll, restore, search: '',
    setDraft: value => drafts.push(value), setSearch: value => queries.push(value),
  });
  change('ㅈ');
  change('재');
  assert.deepEqual(drafts, ['ㅈ', '재']);
  assert.deepEqual(queries, []);
  assert.equal(pendingScroll.current, 300);
  composing.current = false;
  change('재회');
  assert.deepEqual(queries, ['재회']);
  assert.equal(pendingScroll.current, 0);
  assert.equal(restore.current.pages, 1);
});

test('보관함은 스크롤 도중 쓰기를 합치고 페이지 이탈 시 최신 위치만 저장한다', () => {
  const timers = new Map(), listeners = new Map(), saved = [];
  const window = {
    scrollY: 0,
    setTimeout(callback) { timers.set(1, callback); return 1; },
    clearTimeout(id) { timers.delete(id); },
    addEventListener(name, cb) { listeners.set(name, cb); },
    removeEventListener(name, cb) { if (listeners.get(name) === cb) listeners.delete(name); },
  };
  const effect = records((node, ast) => ts.isArrowFunction(node) && node.parent?.expression?.getText(ast) === 'useEffect'
    && node.getText(ast).includes('scheduleSave'), {
    userKey: 'mock', readyUser: 'mock', window, key: 'mock', search: '', group: 'all', stage: 'active', pages: { current: 2 },
    sessionStorage: { setItem: (_key, value) => saved.push(JSON.parse(value)) },
  });
  const cleanup = effect();
  for (const y of [22, 101, 221]) { window.scrollY = y; listeners.get('scroll')(); }
  assert.equal(saved.length, 0);
  assert.equal(timers.size, 1);
  listeners.get('pagehide')();
  assert.deepEqual(saved, [{ search: '', group: 'all', stage: 'active', y: 221, pages: 2 }]);
  cleanup();
  assert.equal(timers.size, 0);
  assert.equal(listeners.size, 0);
});

test('연애 비책 시작은 현재 단계에 초점을 두고 모션 축소 설정을 따른다', () => {
  let headingFocused = false, behavior;
  const form = {
    querySelector(selector) {
      assert.equal(selector, '[data-ls-heading]');
      return { focus: () => { headingFocused = true; } };
    },
    scrollIntoView(options) { behavior = options.behavior; },
  };
  const focus = love(named('focusCurrentStep'), {
    FORM_ANCHOR_ID: 'love-secret-form', document: { getElementById: () => form },
    window: { matchMedia: () => ({ matches: true }) },
  });
  focus();
  assert.ok(headingFocused);
  assert.equal(behavior, 'instant');
});
