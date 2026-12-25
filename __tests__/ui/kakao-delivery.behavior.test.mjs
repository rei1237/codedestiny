import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

const require = createRequire(import.meta.url);
const { outputFiles } = await build({
  stdin: { contents: `
    import Send, { useKakaoMemo } from './app/components/KakaoSendToMe';
    export { default as Open } from './app/records/open/OpenSavedResultClient';
    export { KakaoCompletionNotice as Notice } from './app/components/KakaoSendToMe';
    export { default as ReaderActions } from './components/fortune/SavedRecordLink';
    export function Shelf() {
      const { state, outcome } = useKakaoMemo(true);
      if (!state) return null;
      return <>{outcome}<Send availability={state} source="tea" id="a" />
        <Send availability={state} source="neo-education" id="b" /></>;
    }`, loader: 'tsx', resolveDir: process.cwd() },
  bundle: true, write: false, platform: 'node', format: 'cjs', jsx: 'automatic', external: ['react', 'react/jsx-runtime'],
  plugins: [{ name: 'local-fixtures', setup(b) {
    const mocks = {
      'auth-store': 'export const useAuthStore = () => fixture.auth, getAuthState = useAuthStore, refreshAuth = async () => {}',
      'auth-client': 'export const authFetch = (...args) => fixture.fetch(...args), isMobileAppRuntime = () => fixture.native === true',
      'api-config': 'export const getApiBaseUrl = () => ""',
      'useT': 'export const useLocale = () => fixture.locale || "ko"',
      'copy': 'export const recordsCopy = () => ({title:"보관함",open:"다시 보기"})',
      'navigation': 'export const useSearchParams = () => new URLSearchParams(window.location.search)',
      'RecordFrame': 'export default ({children}) => children; export const recordButton = "button"',
      'css': 'export default {}',
    };
    b.onResolve({ filter: /(auth-store|auth-client|api-config|next\/navigation|RecordFrame|i18n\/useT|records\/copy|\.css)$/ }, args => ({
      path: args.path.endsWith('.css') ? 'css' : args.path.split('/').pop(), namespace: 'mock',
    }));
    b.onLoad({ filter: /.*/, namespace: 'mock' }, args => ({ contents: mocks[args.path] }));
  } }],
});

function setup(t, search) {
  const dom = new JSDOM('<main></main>', { url: 'https://code-destiny.com/records/' + search });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const root = createRoot(document.querySelector('main')), calls = [], jumps = [];
  const fake = {
    history: dom.window.history, location: { search, href: dom.window.location.href, origin: dom.window.location.origin, assign: value => jumps.push(value), replace: value => jumps.push(value) },
    addEventListener: () => {}, removeEventListener: () => {},
  };
  const fixture = {
    auth: { user: { id: 'owner' }, authReady: true, isAuthenticated: true },
    fetch: async (path, init) => {
      calls.push([path, init]);
      const reply = path.endsWith('status') ? { memo: true, kakaoLinked: true }
        : path.endsWith('resolve') ? { href: '/yeongnyangi/result/?id=saved' } : { requestId: '1'.repeat(32) };
      return { ok: true, json: async () => reply };
    },
  };
  const compiledModule = { exports: {} };
  new Function('module', 'require', 'window', 'sessionStorage', 'fixture', outputFiles[0].text)(compiledModule, require, fake, dom.window.sessionStorage, fixture);
  t.after(async () => {
    await act(() => root.unmount());
    dom.window.close();
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  });
  return { calls, jumps, fixture, fake, render: (name, props) => act(async () => root.render(React.createElement(compiledModule.exports[name], props))) };
}

test('전용 결과는 명시적으로 허용한 한국어 웹 화면에서만 본인 발송을 노출한다', async t => {
  const { render, calls, fixture } = setup(t, '');
  const props = { source: 'tea', id: 'saved' };
  await render('ReaderActions', props);
  assert.equal(document.querySelectorAll('nav a').length, 2);
  await render('ReaderActions', { ...props, allowKakaoMemo: true, id: '' });
  assert.equal(document.body.textContent, '');
  fixture.locale = 'en';
  await render('ReaderActions', { ...props, allowKakaoMemo: true });
  fixture.locale = 'ko';
  fixture.auth.isAuthenticated = false;
  await render('ReaderActions', { ...props, allowKakaoMemo: true });
  assert.equal(calls.length, 0);
  assert.equal(document.querySelector('button'), null);
});

for (const source of ['tea', 'neo', 'fusion', 'codex']) {
  test(`${source} 전용 결과의 발송과 보관함 이동이 분리되고 인증 복귀에는 결과 ID를 남기지 않는다`, async t => {
    const { render, calls, jumps } = setup(t, '?question=private&payment=private');
    const id = 'private-id&section=2';
    await render('ReaderActions', { source, id, allowKakaoMemo: true });
    assert.equal(calls.length, 1);
    assert.equal(document.querySelector('nav button'), null);
    assert.equal(document.querySelector('nav a').getAttribute('href'), `/records/view/?source=${source}&id=${encodeURIComponent(id)}`);
    await act(async () => document.querySelector('nav + section button').click());
    assert.equal(calls.length, 1);
    await act(async () => document.querySelector('section div button').click());
    assert.deepEqual(JSON.parse(calls[1][1].body), { source, id, sendToMe: true });
    assert.equal(jumps.length, 1);
    assert.equal(new URL(jumps[0], 'https://code-destiny.com').searchParams.get('next'), '/records/');
    assert.doesNotMatch(jumps[0], /private/);
  });
}

test('카카오로 가입하지 않은 계정도 안내를 보고 나에게 보내기를 시작한다', async t => {
  const { render, calls, jumps, fixture } = setup(t, '');
  const base = fixture.fetch;
  fixture.fetch = async (path, init) => path.endsWith('status')
    ? (calls.push([path, init]), { ok: true, json: async () => ({ memo: true, kakaoLinked: false }) }) : base(path, init);
  await render('ReaderActions', { source: 'tea', id: 'saved', allowKakaoMemo: true });
  await act(async () => document.querySelector('nav + section button').click());
  assert.match(document.querySelector('section div').textContent, /카카오로 가입하지 않았어도 받을 수 있어요/);
  await act(async () => document.querySelector('section div button').click());
  assert.deepEqual(JSON.parse(calls[1][1].body), { source: 'tea', id: 'saved', sendToMe: true });
  assert.match(jumps[0], /mode=talk-memo/);
});

test('웹 인증 쿠키가 없는 앱에서는 카카오 발송을 시작하지 않는다', async t => {
  const { render, calls, fixture } = setup(t, '');
  fixture.native = true;
  await render('Shelf');
  assert.equal(calls.length, 0);
  assert.doesNotMatch(document.body.textContent, /카카오톡으로 받기/);
});

test('두 결과가 상태를 한 번만 조회하고 선택한 전용 리더 한 건만 동의 후 보낸다', async t => {
  const { render, calls, jumps } = setup(t, '?kakaoSend=cancelled&private=secret');
  await render('Shelf');
  assert.match(document.body.textContent, /취소했어요/);
  assert.equal(calls.length, 1);
  await act(async () => document.querySelectorAll('button')[1].click());
  assert.equal(calls.length, 1);
  const send = Array.from(document.querySelectorAll('button')).find(button => button.textContent === '나에게 보내기');
  await act(async () => { send.click(); send.click(); });
  assert.equal(calls.length, 2);
  assert.deepEqual(JSON.parse(calls[1][1].body), { source: 'neo-education', id: 'b', sendToMe: true });
  assert.equal(jumps.length, 1);
  assert.match(jumps[0], /mode=talk-memo/);
  assert.doesNotMatch(jumps[0], /secret|neo-education/);
});

test('로그인 후 같은 탭에서 원래 결과를 복구하고 인증 링크는 OAuth next와 API 검색 문자열에 남기지 않는다', async t => {
  const token = 'a'.repeat(32) + 'b'.repeat(64);
  const { render, calls, jumps, fixture, fake } = setup(t, '?t=' + token);
  fixture.auth.isAuthenticated = false;
  await render('Open');
  assert.equal(calls.length, 0);
  await act(async () => document.querySelector('button').click());
  assert.ok(!jumps[0].includes(token));
  const next = new URL(jumps[0], fake.location.origin).searchParams.get('next');
  fake.location.search = new URL(next, fake.location.origin).search;
  fixture.auth.isAuthenticated = true;
  await render('Open');
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], '/api/kakao-delivery/resolve');
  assert.deepEqual(JSON.parse(calls[0][1].body), { token });
  assert.equal(jumps[1], '/yeongnyangi/result/?id=saved');
  assert.equal(window.sessionStorage.length, 0);
});

test('완료 알림 신청은 서버가 준비됐을 때만 보이고, 주문 키만 보낸 뒤 카카오 동의 화면으로 넘어간다', async t => {
  const { render, calls, jumps, fixture } = setup(t, '');
  const availability = { owner: 'owner', memo: true, kakaoLinked: true, completionNotice: false };
  await render('Notice', { source: 'tea', id: 'wait', availability });
  assert.equal(document.querySelector('button'), null);
  await render('Notice', { source: 'tea', id: 'wait', availability: { ...availability, completionNotice: true } });
  await act(async () => document.querySelector('section button').click());
  const text = document.querySelector('section div').textContent;
  assert.match(text, /‘나와의 채팅’으로 알림을 한 번/);
  assert.match(text, /보낸 뒤 바로 지워요/);
  assert.doesNotMatch(text, /알림톡|솔라피|휴대폰/);
  fixture.fetch = async (path, init) => (calls.push([path, init]), { ok: false, status: 409, json: async () => ({ ok: false, code: 'ALREADY_REQUESTED' }) });
  await act(async () => document.querySelector('section div button').click());
  assert.deepEqual([calls[0][0], JSON.parse(calls[0][1].body)], ['/api/kakao-delivery/completion-notice', { source: 'tea', id: 'wait' }]);
  assert.match(document.querySelector('[role=status]').textContent, /이미 알림을 신청한/);
  assert.equal(jumps.length, 0);
  const requestId = 'a'.repeat(32);
  fixture.fetch = async (path, init) => (calls.push([path, init]), { ok: true, status: 201, json: async () => ({ ok: true, requestId }) });
  await act(async () => document.querySelector('section div button').click());
  assert.equal(jumps.length, 1);
  const jump = new URL(jumps[0], 'https://code-destiny.com');
  assert.equal(jump.pathname, '/api/auth/oauth/kakao/start');
  assert.deepEqual([jump.searchParams.get('mode'), jump.searchParams.get('notice'), jump.searchParams.get('next')], ['talk-memo', requestId, '/records/']);
  assert.equal(jump.searchParams.get('delivery'), null);
});
