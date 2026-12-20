import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';

const require = createRequire(import.meta.url);
const React = require('react');
const {act} = React;

// 계정별 임시 입력과 결제 복귀 자료의 경계를 실제 hook의 리렌더로 검사한다.
test('동일 계정의 새로고침은 초안을 보존하고, 계정 변경은 다른 서비스·로그인 복귀 키를 지우지 않는다', async () => {
  const bundle = await build({
    entryPoints: ['app/consultations/[slug]/_flow-v2/useCatalogDraft.ts'],
    bundle: true, platform: 'node', format: 'cjs', write: false, external: ['react', '@/app/*'],
  });
  const dom = new JSDOM('<main></main>', {url: 'http://localhost/consultations/saju-question/'});
  const {window} = dom;
  const previous = {window: globalThis.window, document: globalThis.document, IS_REACT_ACT_ENVIRONMENT: globalThis.IS_REACT_ACT_ENVIRONMENT};
  Object.assign(globalThis, {window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true});
  let account = 'a', state;
  const mocks = {
    '@/app/_lib/profile-card-storage': {readDestinyProfileAccountId: () => account},
    '@/app/_lib/auth-store': {useAuthStore: () => ({authReady: true, user: null})},
    '@/app/_lib/login-resume-draft': {LOGIN_RESUME_QUERY: 'lw'},
  };
  const mod = {exports: {}};
  new Function('require','module','exports',bundle.outputFiles[0].text)(id => mocks[id] ?? require(id), mod, mod.exports);
  const {useCatalogDraft, catalogDraftKey} = mod.exports;
  function Probe() {
    state = useCatalogDraft('saju-question');
    return null;
  }
  const root = require('react-dom/client').createRoot(window.document.querySelector('main'));
  const store = window.sessionStorage;
  const draftKey = catalogDraftKey('saju-question');
  try {
    store.setItem(draftKey, JSON.stringify({question:'unscoped'}));
    store.setItem('cd:flowv2:lw:pending', 'login-resume');
    store.setItem('existing-order', 'order');
    await act(() => root.render(React.createElement(Probe)));
    assert.equal(state.draft.question, '');
    await act(() => state.update({question: 'synthetic A', depth: 'deep'}));
    await act(() => root.render(null));
    await act(() => root.render(React.createElement(Probe)));
    assert.equal(state.draft.question, 'synthetic A');
    await act(() => window.dispatchEvent(new window.Event('cd:auth-changed')));
    assert.equal(state.draft.question, 'synthetic A');
    account = 'b';
    await act(() => window.dispatchEvent(new window.StorageEvent('storage', {key: 'fortune_auth_user'})));
    assert.equal(state.draft.question, '');
    assert.equal(state.draft.depth, 'base');
    await act(() => state.update({question: 'synthetic B'}));
    account = '';
    await act(() => window.dispatchEvent(new window.Event('cd:auth-changed')));
    assert.equal(state.draft.question, '');
    assert.equal(JSON.parse(store.getItem(draftKey)).question, '');
    assert.equal(store.getItem('cd:flowv2:lw:pending'), 'login-resume');
    assert.equal(store.getItem('existing-order'), 'order');
  } finally {
    await act(() => root.unmount());
    dom.window.close();
    Object.assign(globalThis, previous);
  }
});
