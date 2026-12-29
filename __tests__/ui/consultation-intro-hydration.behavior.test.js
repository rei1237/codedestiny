const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { renderToString } = require('react-dom/server');
const { JSDOM } = require('jsdom');
const karmaScreen = 'app/karma-destiny-ai/KarmaDestinyAiClient.tsx';

// Execute the actual screen and locale hook. Leaf UI and I/O are fixture-only;
// payment, generation and profile network requests cannot escape this fixture.
function screenFixture(file) {
  const source = fs.readFileSync(file, 'utf8');
  // Next compiles stylesheet leaves with its own React renderer. This
  // transpile-only fixture omits CSS; compiled-browser checks verify CSS/HTML.
  const stripStyledJsx = context => root => {
    const visit = node => ts.isJsxElement(node) && node.openingElement.tagName.getText() === 'style'
      ? context.factory.createJsxExpression(undefined, context.factory.createNull()) : ts.visitEachChild(node, visit, context);
    return ts.visitNode(root, visit);
  };
  const compile = code => ts.transpileModule(code, { transformers: { before: [stripStyledJsx] }, compilerOptions: {
    jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022, esModuleInterop: true,
  } }).outputText;
  const state = { locale: 'ko', seed: {}, requests: [], engineOptIn:true };
  const compiledModule = { exports: {} };
  const leaf = ({ children } = {}) => children || null;
  // Match usePaidDeliveryScope's useCallback identity. A new function on each render
  // would repeatedly re-run the foreground lookup whenever its loading state changes.
  const captureOwner = () => () => true;
  const captureLocaleScope = () => ({ isCurrent: () => true });
  const forbidden = () => { throw new Error('Paid operation is forbidden in an introduction fixture'); };
  const mocks = {
    '@/constants/loadingMessages': { getCurrentLoadingLocale: () => state.locale, INTL_LOCALE_BY_LOADING_LOCALE: { ko:'ko-KR', en:'en-US', ja:'ja-JP' } },
    '@/app/_lib/ai-prefill-seed': { readAiProfileSeed: () => state.seed },
    '@/app/hooks/useAiProfileSeed': { useAiProfileSeed: () => ({ seed: state.seed, seedVersion: 0, reload() {} }) },
    '@/app/hooks/usePaidDeliveryScope': { usePaidDeliveryScope: () => captureOwner },
    '@/app/hooks/useLocaleRequestScope': { useLocaleRequestScope: () => captureLocaleScope },
    '@/app/hooks/usePaidResume': { usePaidResume() {} },
    '@/app/_lib/login-wall-draft': { takeLoginWallDraft: () => null },
    '@/app/_lib/toss-consultation-copy': { useTossConsultationCopy: () => ({ locale: 'ko', copy: {} }), tossConsultationCopy: () => ({}) },
    '@/app/_lib/auth-client': { authFetch: async (url, init) => {
      state.requests.push({ url, method: init?.method || 'GET' });
      return { ok: false, status: 401, json: async () => ({ ok: false }) };
    } },
    '@/app/_lib/use-toss-expert-price': { useTossExpertPrice(_key, enabled) {
      assert.equal(enabled, false, 'public web introductions do not start Toss purchases');
      return { canStart: true, onPrice: forbidden, confirm: forbidden };
    } },
    '@/app/_lib/billing-client': new Proxy({}, { get: () => forbidden }),
    // FLOW_V2 결제 시트(꺼짐). 소개 화면 하이드레이션만 보므로 시트는 열리지 않는다.
    '@/lib/flow-v2/flags.mjs': { FLOW_V2: false },
    '@/app/consultations/[slug]/_flow-v2/PaymentSheet': { default: leaf, usePaymentSheetGate: () => ({ openPaymentSheet: forbidden, paymentSheet: null }) },
    '@/lib/birthDateInputProps': { birthDateTextInputProps: value => ({ value, readOnly: true }) },
    '@/components/fortune/master-profiles': { masterProfiles: { yun: {}, hanbi: {}, neoNewYear: {} }, productMasters: { newYear: [] } },
    '@/lib/marketing/service-introduction-art.json': { default: require('../../lib/marketing/service-introduction-art.json') },
    // 입장 영상 부품은 서버 렌더에서 포스터 그림을 먼저 내보낸다(ConsultationScene). 픽스처는 그 포스터 경로만 남긴다.
    '@/app/components/expert-consulting/MasterRoomScene': { default: ({ master }) => React.createElement('img', { src: `/images/consultation-rooms/${master}.webp`, alt: '' }) },
    './namingRecommendations': { STYLE_PRESETS: [], buildNamingRecommendation: () => null },
    '@/app/_lib/auth-store': { useAuthStore: () => ({user:null,isAuthenticated:false}), refreshAuth: async () => {}, handleSessionInvalidated() {} },
    './v2/NamingEngineFields': { default: leaf, INITIAL_ENGINE_FIELDS:{}, readNamingEngineOptIn: () => state.engineOptIn },
    '@/lib/dev-preview/core': { readDevPreviewState: () => null },
    '@/lib/ziwei/ziwei-ai-chapters': { ZIWEI_AI_SPEAKER: '무성', isZiweiAiPlanV2: () => false, orderZiweiAiSections: () => [], buildZiweiAiPdfChapters: () => [] },
    '@/components/fortune/PagedResultViewer': { default: leaf, usePagedViewerMode: () => [false, () => {}] },
    'framer-motion': { m: new Proxy({}, { get: () => leaf }), useReducedMotion: () => false },
    '@/src/features/expert-characters': {
      isExpertCharacterEnabled: () => true,
      getExpertCharacter: () => ({ hero: {} }),
      getExpertCharacterName: () => 'Yun-dal', getExpertCharacterTitle: () => 'Astrology',
      getExpertLine: () => ({ text: 'Fixture introduction', mood: 'idle' }),
    },
    'next/dynamic': { default: () => leaf },
    '@/lib/i18n/dictionary': { detectLocale: () => state.locale },
    '@/app/components/ConsultationMasterIntro': { default: ({label, children}) => React.createElement('section', null, React.createElement('h2', null, label), children), masterPreparationLabel: () => 'Prepare' },
    'next/image': { default: ({ src, alt }) => React.createElement('img', { src, alt }) },
  };
  const scope = { module: compiledModule, exports: compiledModule.exports, console, crypto: global.crypto, URLSearchParams,
    require(name) {
      if (name === 'react' || name === 'react/jsx-runtime') return require(name);
      if (name.endsWith('.module.css')) return { __esModule: true, default: new Proxy({}, { get: (_, key) => String(key) }) };
      if (mocks[name]) return new Proxy(mocks[name], { get: (target, key) => key === '__esModule' || target[key] });
      return new Proxy({ __esModule: true, default: leaf }, { get: (target, key) => target[key] || leaf });
    },
  };
  if (file === karmaScreen) {
    // The parent reads the real mode labels and initial context from this module.
    // Model the owner becoming available after SSR without touching the auth store.
    mocks['@/app/_lib/auth-store'] = { getAuthState: () => ({ user: state.seed.name ? { id: 'cached-owner' } : null }) };
    const guide = {};
    vm.runInNewContext('(function(exports){' + compile(fs.readFileSync('app/karma-destiny-ai/KarmaRelationshipGuide.tsx', 'utf8')) + '})', scope)(guide);
    mocks['./KarmaRelationshipGuide'] = guide;
  }
  // A ref receives an element on mount and null on detach, so it cannot use the leaf-component stub.
  // Run the same hash and login-return guards as the screen, with an empty same-tab draft.
  for (const [name, path] of [
    ['@/lib/records/delivery-promise', 'js/core/delivery-promise.mjs'],
    ['@/app/consultations/story-start', 'app/consultations/story-start.ts'],
    ['@/app/components/purchase-flow/InputLogin', 'app/components/purchase-flow/InputLogin.tsx'],
  ]) {
    const exports = {};
    vm.runInNewContext('(function(exports){' + compile(fs.readFileSync(path, 'utf8')) + '})', scope)(exports);
    mocks[name] = exports;
  }
  vm.runInNewContext(compile(source), scope);
  return { state, scope, Screen: compiledModule.exports.default };
}

for (const config of [
  {file:'app/astrology-ai/AstrologyAiClient.tsx', anchor:'astrology-ai-form', heading:'h1', title:/Astrology/i},
  {file:'app/vedic-ai/VedicAiClient.tsx', anchor:'vedic-consultation-form', heading:'h2', title:/Vedic/i},
  {file:'app/karma-destiny-ai/KarmaDestinyAiClient.tsx', anchor:'karma-destiny-consultation', heading:'h2', title:/Karma/i},
  {file:'app/sukuyo-compatibility-ai/SukuyoCompatibilityAiClient.tsx', anchor:'sukuyo-consultation-form', heading:'h2'},
  {file:'app/new-year-ai-consultation/NewYearAiClient.tsx', anchor:'new-year-form', heading:'h2'},
  {file:'app/ziwei-ai/ZiweiAiClient.tsx', anchor:'ziwei-consultation-form', heading:'h2'},
  {file:'app/naming-ai/NamingAiClient.tsx', anchor:'naming-form', heading:'h2', profileName:false},
  {file:'app/naming-ai/NamingAiClient.tsx', anchor:'naming-form', heading:'h2', profileName:false, engineOptIn:true},
]) test(`${config.file}: real introduction hydrates with another language and cached birth profile`, async () => {
  const fixture = screenFixture(config.file);
  const html = renderToString(React.createElement(fixture.Screen));
  assert.ok(html.includes('<'+config.heading));
  if (config.heading === 'h1') assert.match(html, /consultation-rooms.yun.webp/);
  assert.doesNotMatch(html, /<form\b|<textarea\b|<input\b/);
  assert.equal(fixture.state.requests.length, 0, 'SSR cannot query private state');
  const dom = new JSDOM(`<div id="root">${html}</div>`, {
    url: `https://example.test/${config.file.split('/')[1]}/?lang=en#${config.anchor}`,
    pretendToBeVisual: true,
  });
  const scrolled = [];
  dom.window.HTMLElement.prototype.scrollIntoView = function() { scrolled.push(this.id); };
  const saved = { window: global.window, document: global.document, act: global.IS_REACT_ACT_ENVIRONMENT };
  global.window = fixture.scope.window = dom.window;
  global.document = fixture.scope.document = dom.window.document;
  global.IS_REACT_ACT_ENVIRONMENT = true;
  fixture.state.locale = 'en';
  fixture.state.engineOptIn = Boolean(config.engineOptIn);
  fixture.state.seed = { name: 'Cached owner', gender: 'female', birthDate: '1993-02-04', birthTime: '11:25' };
  const errors = [];
  const firstClientHtml = renderToString(React.createElement(fixture.Screen));
  assert.equal(firstClientHtml, html, 'the first browser render must match the public server markup');
  let root;
  try {
    const { hydrateRoot } = require('react-dom/client');
    await React.act(async () => {
      root = hydrateRoot(dom.window.document.getElementById('root'), React.createElement(fixture.Screen), {
        onRecoverableError: error => errors.push(error.message),
      });
    });
    assert.deepEqual(errors, []);
    await new Promise(resolve => dom.window.requestAnimationFrame(resolve));
    assert.equal(dom.window.document.activeElement.id, config.anchor);
    assert.ok(scrolled.includes(config.anchor));
    assert.ok(dom.window.document.querySelector('input'));
    const values = [...dom.window.document.querySelectorAll('input')].map(input => input.value);
    if (config.profileName !== false) assert.ok(values.includes('Cached owner'));
    assert.ok(values.includes('1993-02-04'));
    if (config.title) assert.match(dom.window.document.querySelector(config.heading).textContent, config.title);
    if (config.file === karmaScreen) {
      const modes = [...dom.window.document.querySelectorAll('#karma-destiny-consultation button[aria-pressed]')];
      assert.deepEqual(modes.map(button => button.textContent), ['My habits', 'Compatibility']);
      assert.deepEqual(modes.map(button => button.getAttribute('aria-pressed')), ['true', 'false']);
      await React.act(async () => modes[1].click());
      assert.deepEqual(modes.map(button => button.getAttribute('aria-pressed')), ['false', 'true']);
      assert.match(dom.window.document.getElementById(config.anchor).textContent, /Their birth details/);
    }
    fixture.state.locale = 'ja';
    await React.act(async () => dom.window.dispatchEvent(new dom.window.Event('cd:locale-ready')));
    if (config.title) assert.doesNotMatch(dom.window.document.querySelector(config.heading).textContent, config.title);
    if (config.file === karmaScreen) {
      const modes = [...dom.window.document.querySelectorAll('#karma-destiny-consultation button[aria-pressed]')];
      assert.deepEqual(modes.map(button => button.textContent), ['自分の習慣', '二人の相性']);
      assert.deepEqual(modes.map(button => button.getAttribute('aria-pressed')), ['false', 'true']);
      assert.match(dom.window.document.getElementById(config.anchor).textContent, /お相手の出生情報/);
      assert.ok([...dom.window.document.querySelectorAll('input')].some(input => input.value === '1993-02-04'));
      assert.deepEqual(errors, []);
    }
    if (config.profileName !== false) assert.ok([...dom.window.document.querySelectorAll('input')].some(input => input.value === 'Cached owner'));
    assert.ok(fixture.state.requests.every(request => request.method === 'GET'));
  } finally {
    if (root) await React.act(async () => root.unmount());
    global.window = saved.window; global.document = saved.document; global.IS_REACT_ACT_ENVIRONMENT = saved.act;
    dom.window.close();
  }
});
