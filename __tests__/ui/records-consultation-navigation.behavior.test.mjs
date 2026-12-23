import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { RECORD_SERVICES } from '../../lib/records/service-registry.js';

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

test('다국어 상담 목록은 각 전문 상담에 등록된 소개 썸네일을 쓴다', () => {
  const hub = readClient('app/consultations/ConsultationHub.tsx');
  const initializer = name => node => node.parent?.initializer === node && node.parent.name?.getText() === name;
  const ids = readClient('app/consultations/stories.ts')(initializer('expertStoryIds'), {});
  const artwork = hub(initializer('artwork'), {});
  const art = JSON.parse(fs.readFileSync('lib/marketing/service-introduction-art.json', 'utf8'));
  assert.ok(ids.includes('fusion'));
  for (const id of ids) {
    const service = RECORD_SERVICES.find(item => item.id === id);
    const image = hub(initializer('image'), { id, service, artwork });
    assert.equal(image, art[service.href.split('/')[1]].cardImage, id);
    assert.ok(fs.existsSync('public' + image), image);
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
