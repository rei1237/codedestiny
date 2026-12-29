'use strict';

// Usage: node scripts/verify-consultation-detail-editor.cjs <new-year-2027.html> <saju-compatibility.html>
// Local, signed-out SSR snapshots only. Never execute scripts sent with the HTML.
// Exercise the bundled Worker and editor with a private in-memory revision store.
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const { compileFunction } = require('node:vm');
const project = path.resolve(__dirname, '..');
const { build } = require('esbuild');
const { JSDOM, VirtualConsole } = require('jsdom');
const origin = 'https://memory.invalid';
const pair = '/saju/compatibility/',
  year = '/consultations/new-year-2027/',
  other = '/saju/compatibility/premium/';
const [yearFile, pairFile] = process.argv.slice(2);
const pages = Object.create(null);
function readSnapshot(file, route) {
  assert.ok(file && !/^(?:https?:|file:|[\/\\]{2})/i.test(file) && fs.statSync(file).isFile(), '로컬 HTML 파일을 입력하세요.');
  const fragment = new JSDOM(fs.readFileSync(file, 'utf8'), {
    url: origin + route,
    virtualConsole
  });
  try {
    fragment.window.document.querySelectorAll('script,style,noscript').forEach(n => n.remove());
    return '<div id="fixture">' + fragment.window.document.body.innerHTML + '</div>';
  } finally {
    fragment.window.close();
  }
}
const tests = [],
  unexpected = [],
  errors = [],
  windows = [],
  requests = [],
  revisions = [],
  heads = new Map();
const who = {
  userId: 'local-fixture-operator'
};
const gate = msg => {
  throw Error('외부 요청을 허용하지 않음 ' + msg);
};
globalThis.fetch = () => gate('global fetch');
const headKey = q => [q.namespace, q.key, q.locale].join('/');
// Reproduce the revision compare-and-set implemented by CmsEntry.
const db = {
  connectDb: async () => {},
  CmsEntry: {
    findOne: q => ({
      lean: async () => structuredClone(heads.get(headKey(q)))
    }),
    findOneAndUpdate: (q, mutation, opts) => ({
      lean: async () => {
        const k = headKey(q),
          old = heads.get(k);
        if (!old && !opts.upsert || (old?.version ?? 0) !== q.version) return null;
        const updated = structuredClone({
          ...q,
          ...mutation.$set
        });
        heads.set(k, updated);
        return structuredClone(updated);
      }
    })
  },
  CmsRevision: {
    create: async input => {
      const doc = {
        ...structuredClone(input),
        _id: 'memory-' + (revisions.length + 1)
      };
      revisions.push(doc);
      return structuredClone(doc);
    },
    findOne: q => ({
      lean: async () => structuredClone(revisions.find(r => Object.entries(q).every(([k, v]) => r[k] === v)))
    })
  }
};
// Do not resolve the real database, model, or production cache adapters.
const offline = {
  name: 'no-io',
  setup(sb) {
    sb.onResolve({
      filter: /^\.\.\/lib\/(cms-cache|db|models)\.js$/
    }, a => ({
      path: a.path,
      namespace: 'memory'
    }));
    sb.onLoad({
      filter: /.*/,
      namespace: 'memory'
    }, a => ({
      contents: a.path.endsWith('cms-cache.js') ? 'export const purgeCmsCache=async()=>{},readCmsThroughCache=async()=>{throw Error("no shared cache")};' : a.path.endsWith('/db.js') ? 'export const connectDb=async()=>{throw Error("no DB")};' : 'export const CmsEntry={}, CmsRevision={};'
    }));
    sb.onResolve({
      filter: /^\/cd-screen-editor\.mjs\?v=\d+$/
    }, () => ({
      path: path.resolve(project, 'public/cd-screen-editor.mjs')
    }));
  }
};
async function bundle(entry, platform) {
  const b = await build({
    absWorkingDir: path.resolve(project),
    entryPoints: [entry],
    platform,
    target: 'es2022',
    format: platform === 'node' ? 'cjs' : 'iife',
    write: false,
    bundle: true,
    plugins: [offline]
  });
  return b.outputFiles[0].text;
}
let handler,
  app,
  sequence = 0;
const rid = () => 'preview-run-' + ++sequence;
async function call(action, options = {}) {
  const {
    body,
    locale = 'ko',
    actor = who,
    query = new URLSearchParams({
      locale,
      page: options.page || pair
    }),
    raw
  } = options;
  const req = new Request(origin + '/mock?' + query, {
    method: body || raw ? 'POST' : 'GET',
    body: raw || body && JSON.stringify(body)
  });
  return handler(req, {}, actor, action, db);
}
async function json(action, options) {
  const r = await call(action, options);
  assert.equal(r.status, 200, action);
  return r.json();
}
const publicCopy = (options = {}) => json('/public', {
  ...options,
  actor: null
});
async function waitFor(predicate, label) {
  for (let i = 0; i < 160; i++) {
    if (predicate()) return;
    if (errors.length) throw new Error(errors[0]);
    await new Promise(r => setTimeout(r, 15));
  }
  throw Error('확인 시간 초과 ' + label);
}
function check(label, fn) {
  fn();
  tests.push(label);
}
async function verify(label, fn) {
  await fn();
  tests.push(label);
}
const status = (a, b = 200) => assert.equal(a.status, b);
const virtualConsole = new VirtualConsole();
virtualConsole.on('jsdomError', e => errors.push(e.cause?.stack || e.stack));
// Each isolated DOM gets a new session. The only fetch responses are local mocks.
function setup(pathname, edit = true, preview = false) {
  const routePath = new URL(pathname, origin).pathname;
  const outer = new JSDOM('<!doctype html><html lang="ko"><body><dialog open><iframe data-cd-workspace="preview" data-operator-id="' + who.userId + '" src="' + pathname + (preview ? '?cd-preview=1' : pathname.includes('?') ? '&edit=1' : '?edit=1') + '"></iframe></dialog></body></html>', {
    url: origin + (edit ? '/admin/' : pathname),
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole
  });
  windows.push(outer.window);
  const frame = outer.window.document.querySelector('iframe'),
    w = edit ? frame.contentWindow : outer.window;
  if (!w.document.body) {
    w.document.open();
    w.document.write('<!doctype html><html lang="ko"><body></body></html>');
    w.document.close();
  }
  if (preview) outer.window.document.documentElement.dataset.cdWorkspace = 'preview';
  const doc = w.document;
  frame.addEventListener('cd-editor-error', () => errors.push('편집기 초기화 실패 ' + routePath));
  Object.assign(w, {
    fetch: async (input, opts = {}) => {
      const target = new URL(input, origin),
        url = target.pathname;
      const method = opts.method || 'GET';
      requests.push([method, url]);
      if (target.origin !== origin) gate('foreign DOM');
      if (url === '/api/admin/session' && method === 'GET') return Response.json({
        ok: true,
        userId: who.userId,
        permissions: ['content.edit']
      });
      if (url.startsWith('/api/admin/cms/live')) return call(url.slice('/api/admin/cms/live'.length), {
        query: target.searchParams,
        raw: opts.body
      });
      if (url === '/api/cms/live' && method === 'GET') return call('/public', {
        actor: null,
        query: target.searchParams
      });
      if (url === routePath && method === 'GET') {
        // The editor checks a page response as well as the public copy API.
        const data = await publicCopy({
          page: routePath
        });
        const html = JSDOM.fragment(pages[routePath]);
        for (const el of html.querySelectorAll('[data-cd-copy]')) {
          const v = data.entries[el.dataset.cdCopy];
          if (v?.text != null) el.textContent = v.text;
        }
        const result = html.firstElementChild.outerHTML;
        const r = new Response(result + '<script type="application/json" id="cd-screen-data">' + JSON.stringify(data) + '</script>');
        Object.defineProperty(r, 'url', {
          value: target.href
        });
        return r;
      }
      unexpected.push(url);
      return gate(url);
    },
    Response,
    matchMedia: () => ({
      matches: true
    }),
    ResizeObserver: class {
      observe() {}
      disconnect() {}
    },
    visualViewport: null,
    scrollBy: () => {},
    CSS: {
      escape: s => s
    },
    AbortSignal
  });
  w.HTMLElement.prototype.scrollIntoView = () => {};
  return {
    w,
    doc,
    open: html => {
      doc.body.innerHTML = html;
      w.eval(app);
    }
  };
}
const getBtn = (node, name) => {
  const b = [...node.querySelectorAll('button')].find(el => el.textContent === name);
  assert.ok(b, '버튼 없음 ' + name);
  return b;
};
async function run() {
  assert.equal(process.argv.length, 4, 'node scripts/verify-consultation-detail-editor.cjs <new-year-2027.html> <saju-compatibility.html>');
  pages[year] = readSnapshot(yearFile, year);
  pages[pair] = readSnapshot(pairFile, pair);
  const server = await bundle('worker/routes/live-cms.js', 'node');
  const m = {
    exports: {}
  };
  compileFunction(server, ['module', 'exports', 'require'])(m, m.exports, () => gate('unexpected module'));
  handler = m.exports.liveCms;
  app = await bundle('public/cd-screen.js', 'browser');

  // Start with a shared, already published title and an untouched service.
  const legacy = 'ui.b6670948cbe32672',
    keep = 'intro.life-book-ai.title';
  const common = '연이의 두 사람 궁합',
    keepText = '우리의 시간과 나의 길';
  const revision = (await json('')).revision;
  status(await call('/draft', {
    body: {
      requestId: rid(),
      revision,
      changes: {
        [legacy]: {
          text: common
        },
        [keep]: {
          text: keepText
        }
      }
    }
  }));
  status(await call('/publish', {
    body: {
      requestId: rid(),
      revision: revision + 1,
      keys: [legacy, keep]
    }
  }));
  const { getCatalogItem } = await import('../lib/catalog/product-catalog.mjs');
  const won = amount => amount.toLocaleString('ko-KR') + '원';
  const compatibility = getCatalogItem('compatibility');
  const cases = [
    {
      id: 'pair', route: pair,
      keys: ['detail.pair.title', 'detail.pair.faq.answer', 'detail.pair.cta'],
      values: ['함께일 때 가장 편안한 순간은 언제예요?', '두 분의 대화에서 유독 마음이 놓였던 순간을 떠올려 보세요.', '두 사람 점수 확인하기']
    },
    {
      id: 'year', route: year,
      keys: ['detail.new-year-2027.title', 'detail.new-year-2027.answer', 'detail.new-year-2027.cta'],
      values: ['새해에는 어디에 힘을 실을까요?', '마음을 둔 일을 시작하기 좋은 시기부터 살펴보세요.', '새해 상담 준비하기']
    }
  ];
  const pick = (d, k) => [...d.querySelectorAll('[data-cd-copy="' + k + '"]')];
  const guest = async route => {
    const g = setup(route, false);
    let refreshed = false;
    g.w.addEventListener('cd-copy-change', () => {
      refreshed = true;
    });
    g.open(pages[route]);
    await waitFor(() => refreshed, route + ' public refresh');
    assert.equal(g.doc.querySelector('#cd-editor-host'), null);
    return g.doc;
  };
  const safety = d => ({
    protected: [...d.querySelectorAll('[data-price],[data-private],input[type=checkbox],input[type=radio],input[type=hidden],a[href*="terms"],a[href*="privacy"]')].map(e => [e.tagName, e.textContent, e.getAttribute('value'), e.getAttribute('href')]),
    urls: [...d.querySelectorAll('#fixture a[href]')].map(e => e.getAttribute('href')),
    inputs: [...d.querySelectorAll('#fixture form')].map(e => [e.getAttribute('action'), e.getAttribute('method'), ...Array.from(e.querySelectorAll('input,select,textarea'), f => f.name)]),
    policy: [...d.querySelectorAll('details,li,button,label,p,small,dt,dd')].filter(e => /결제|약관|보관함|동의|이용권|월정석/.test(e.textContent) && !e.querySelector('[data-cd-copy]')).map(e => e.textContent),
    prices: [...d.querySelector('#fixture').textContent.matchAll(/[\d,]+원/g)].map(m => m[0])
  });
  for (const {id, route, keys, values} of cases) {
    const opt = { page: route };
    const start = await json('', opt);
    const { w, doc, open } = setup(route);
    open(pages[route]);
    const host = () => doc.getElementById('cd-editor-host')?.shadowRoot;
    await waitFor(() => host()?.querySelector('nav button'), '실제 관리자 ' + id);
    const panel = host(),
      nav = panel.querySelector('nav'),
      aside = panel.querySelector('aside'),
      modal = panel.querySelector('#cover'),
      say = () => panel.querySelector('#status').textContent;
    const baseline = await guest(route),
      fixed = safety(baseline);
    const actual = (doc, k, expected) => {
      const nodes = pick(doc, k);
      assert.ok(nodes.length, k);
      for (const el of nodes) assert.equal(el.textContent, expected, k);
    };
    check(id + ' SSR 표시와 실제 편집 레지스트리 원문 일치', () => {
      for (const k of keys) {
        assert.equal(start.registry[k]?.page, route, k);
        actual(doc, k, start.registry[k].base);
        actual(baseline, k, start.registry[k].base);
      }
      if (id === 'pair') {
        for (const amount of [compatibility.price, compatibility.deep.price]) {
          assert.ok(baseline.querySelector('#pair-plans').textContent.includes(won(amount)));
        }
        assert.match(baseline.querySelector('#pair-plans').textContent, /무료.*점수와 한 줄 요약/);
      } else {
        assert.ok(fixed.prices.includes(won(getCatalogItem('new-year-2027').price)));
        assert.match(baseline.body.textContent, /2027/);
      }
    });
    const save = async (el, newText, scope = false) => {
      const details = el.closest('details');
      if (details) details.open = true;
      el.click();
      assert.equal(aside.hidden, false, '편집 영역');
      const area = aside.querySelector('textarea');
      assert.ok(area);
      if (scope) {
        const select = aside.querySelector('[aria-label="적용 범위"]');
        assert.equal(select.value, route);
        assert.match(select.selectedOptions[0].textContent, /이 화면만/);
      }
      area.value = newText;
      area.dispatchEvent(new w.Event('input', {
        bubbles: true
      }));
      assert.equal(el.textContent, newText, '화면 미리보기');
      getBtn(aside, '적용').click();
      await waitFor(() => aside.hidden && say().includes('임시 저장 완료'), id + ' save ' + newText);
    };
    for (const [i, k] of keys.entries()) {
      await verify(id + ' ' + k + ' 화면 선택·미리보기·임시저장', async () => {
        await save(pick(doc, k)[0], values[i]);
        assert.equal((await json('', opt)).draft[k].text, values[i]);
        assert.equal((await publicCopy(opt)).entries[k], undefined);
      });
    }
    const local = '연이와 읽는 우리 사이';
    if (id === 'pair') await verify('기존 공통 제목을 이 화면만 선택해 임시 저장', async () => {
      const el = doc.querySelector('#pair-topics + div header strong');
      assert.equal(el.textContent, common);
      await save(el, local, true);
      assert.equal((await json('', opt)).draft[legacy].perPage[pair].text, local);
    });
    await verify(id + ' 390px 미리보기 요청 · 격리된 프레임에 초안 반영', async () => {
      const picker = nav.querySelector('[aria-label="미리보기 너비"]');
      picker.value = '390';
      picker.dispatchEvent(new w.Event('change'));
      const frame = modal.querySelector('iframe');
      assert.equal(frame.width, '390');
      assert.equal(frame.getAttribute('sandbox'), 'allow-same-origin allow-scripts');
      const target = new URL(frame.src);
      assert.equal(target.pathname, route);
      assert.equal(target.searchParams.get('cd-preview'), '1');
      // jsdom does not load shadow-root iframes. Relay the editor’s real, page-scoped message.
      const preview = setup(route, true, true);
      preview.open(pages[route]);
      await waitFor(() => preview.w.cdScreen && preview.doc.readyState !== 'loading', 'preview frame');
      let payload;
      Object.defineProperty(frame, 'contentWindow', { value: preview.w, configurable: true });
      frame.contentWindow.postMessage = (message, targetOrigin) => {
        if (message.type === 'cd-preview' && targetOrigin === origin) payload = structuredClone(message);
      };
      w.dispatchEvent(new w.MessageEvent('message', {
        origin,
        source: frame.contentWindow,
        data: { type: 'cd-preview-ready' }
      }));
      await waitFor(() => payload, '화면별 미리보기 응답');
      preview.w.dispatchEvent(new preview.w.MessageEvent('message', {
        origin,
        source: preview.w.parent,
        data: payload
      }));
      if (id === 'pair') assert.equal(preview.doc.querySelector('#pair-topics + div header strong').textContent, local);
      for (const [i, k] of keys.entries()) actual(preview.doc, k, values[i]);
      assert.deepEqual(safety(preview.doc), fixed);
      getBtn(nav, '미리보기').click();
    });
    await verify(id + ' 발행 전 새 고객 탭에는 초안 비공개', async () => {
      const before = await guest(route);
      for (const k of keys) actual(before, k, start.registry[k].base);
      assert.deepEqual(safety(before), fixed);
    });
    await verify(id + ' 선택 발행 · 기존 SSR로 새 고객 탭 반영 · 다른 운세 및 다른 언어 비노출', async () => {
      getBtn(nav, '발행하기').click();
      await waitFor(() => modal.querySelector('ins'), id + ' 비교');
      getBtn(modal, '선택 항목 발행하기').click();
      await waitFor(() => say().includes('반영 완료 · ' + (start.release + 1) + '판'), id + ' 모의 발행');
      const after = await guest(route);
      for (const [i, k] of keys.entries()) {
        actual(after, k, values[i]);
        assert.equal((await publicCopy(opt)).entries[k].text, values[i]);
        for (const otherPage of [route === pair ? year : pair, other, '/consultations/life-golden-map/']) assert.equal((await publicCopy({
          page: otherPage
        })).entries[k], undefined);
        assert.equal((await publicCopy({
          ...opt,
          locale: 'en'
        })).entries[k], undefined);
      }
      if (id === 'pair') {
        assert.equal(after.querySelector('#pair-topics + div header strong').textContent, local);
        assert.equal((await publicCopy({
          page: other
        })).entries[legacy].text, common);
      }
      assert.deepEqual(safety(after), fixed);
      assert.deepEqual(safety(doc), fixed);
      assert.equal((await publicCopy({
        page: '/life-book-ai/'
      })).entries[keep].text, keepText);
    });
    await verify(id + ' 발행 기록에서 선택 원복 후 기존 발행값과 기본 문구, 가격·주소·입력 보존', async () => {
      getBtn(nav, '발행 기록').click();
      const item = [...modal.querySelectorAll('.box')].find(el => el.querySelector('strong').textContent.startsWith(start.release + '판'));
      getBtn(item, '현재 버전과 비교·복원').click();
      await waitFor(() => modal.querySelector('ins'), '복원 비교');
      getBtn(modal, '선택 항목 복원').click();
      await waitFor(() => say().includes('반영 완료 · ' + (start.release + 2) + '판'), '복원');
      const fresh = await guest(route);
      for (const k of keys) {
        actual(fresh, k, start.registry[k].base);
        assert.equal((await publicCopy(opt)).entries[k], undefined);
      }
      assert.equal((await publicCopy({
        page: pair
      })).entries[legacy].text, common);
      assert.deepEqual((await json('', opt)).published, start.published);
      assert.deepEqual(safety(fresh), fixed);
    });
    await verify(id + ' 금액·임의 결제 주소·미등록 정책 문구와 생성/결제 차단', async () => {
      const revision = (await json('', opt)).revision;
      for (const changes of [{
        [keys[2]]: {
          text: '가격 1,000원'
        }
      }, {
        [keys[0]]: {
          text: '링크',
          link: '/checkout/'
        }
      }, {
        [keys[0] + '.price']: {
          text: '불가'
        }
      }, {
        [keys[0] + '.consent']: {
          text: '불가'
        }
      }]) {
        status(await call('/draft', {
          ...opt,
          body: {
            revision,
            requestId: rid(),
            changes
          }
        }), 400);
      }
      for (const u of ['/checkout/', '/api/payments', '/api/generate']) status(await w.fetch(u, {
        method: 'POST'
      }), 403);
      for (const el of doc.querySelectorAll('form')) {
        const ev = new w.Event('submit', {
          bubbles: true,
          cancelable: true
        });
        el.dispatchEvent(ev);
        assert.ok(ev.defaultPrevented);
      }
    });
  }
  check('외부 요청 및 스크립트 오류 없음', () => {
    assert.deepEqual(errors, []);
    assert.deepEqual(unexpected, []);
  });
}
run().then(() => {
  console.log(JSON.stringify({
    mode: 'local SSR + jsdom + in-memory Worker',
    passed: tests.length,
    tests,
    simulatedFetches: requests.length,
    externalRequests: 0,
    mockPublications: revisions.length
  }, null, 2));
}).catch(error => {
  console.error(error.stack);
  process.exitCode = 1;
}).finally(() => {
  for (const w of windows) w.close();
});
