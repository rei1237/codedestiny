// /saju/free/ 무료 명식 계산 — 원본 폼(FreeSajuForm) 동작 고정(3c-A2 이전 기준선).
// 엔진은 가짜로 바꿔 넘겨받은 입력만 본다: 같은 입력 계약·측정 이벤트·결과 문구를 공통 스텝 판도 그대로 지켜야 한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';

const require = createRequire(import.meta.url);
// react-dom 은 불러올 때 window 유무로 input 이벤트 지원을 정한다 → 먼저 전역 DOM 을 깐다.
const boot = new JSDOM('');
globalThis.window = boot.window; globalThis.document = boot.window.document;
const React = require('react');
const { act } = React;
const { createRoot } = require('react-dom/client');

const READING = { pillars: { year: '庚午', month: '辛巳', day: '甲子', hour: '' }, elements: { wood: 1, fire: 2, earth: 0, metal: 2, water: 1 } };
const mocks = {
  link: `import React from 'react'; export default ({ prefetch, ...props }) => React.createElement('a', props);`,
  analytics: 'export const trackEvent = (name, params) => { (globalThis.__events ||= []).push([name, params]); };',
  engine: `export const preloadFreeSajuEngine = () => Promise.resolve({});
export const computeFreeSaju = async (input) => { (globalThis.__inputs ||= []).push(input); if (globalThis.__fail) throw new Error('bad'); return globalThis.__reading; };`,
};

// 플래그 고정: 실제 flags.mjs 를 그대로 내보내되 넘긴 값만 덮어쓴다(W1 플래그 끔 = 이전 동작 확인용).
const FLAGS_PATH = require('node:path').resolve('lib/guided-flow/flags.mjs').replace(/\\/g, '/');
async function load(entry, flags = {}) {
  const output = await build({
    entryPoints: [entry], bundle: true, write: false, format: 'cjs', platform: 'node',
    jsx: 'automatic', alias: { '@': process.cwd() }, logLevel: 'silent', loader: { '.json': 'json' },
    external: ['react', 'react/jsx-runtime', 'react-dom'],
    plugins: [{ name: 'free-saju-mocks', setup(b) {
      b.onResolve({ filter: /(\/analytics|free-saju\/engine)$/ }, (args) => ({ path: args.path.endsWith('engine') ? 'engine' : 'analytics', namespace: 'mock' }));
      b.onResolve({ filter: /^next\/link$/ }, () => ({ path: 'link', namespace: 'mock' }));
      b.onResolve({ filter: /guided-flow\/flags\.mjs$/ }, (args) => (args.namespace === 'mock' ? undefined : { path: 'flags', namespace: 'mock' }));
      b.onLoad({ filter: /.*/, namespace: 'mock' }, (args) => ({
        contents: args.path === 'flags'
          ? `export * from '${FLAGS_PATH}';\n${Object.entries(flags).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};`).join('\n')}`
          : mocks[args.path],
        loader: 'js', resolveDir: process.cwd(),
      }));
      b.onLoad({ filter: /\.css$/ }, () => ({ contents: 'export default new Proxy({}, { get: (_, k) => String(k) });', loader: 'js' }));
    } }],
  });
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', output.outputFiles[0].text)(require, mod, mod.exports);
  return mod.exports.default;
}

const flush = async (rounds = 20) => { for (let i = 0; i < rounds; i += 1) await act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };

async function mount(Component, url = 'http://localhost/saju/free/') {
  const dom = new JSDOM('<div id="root"></div>', { url });
  const w = dom.window;
  w.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
  globalThis.window = w; globalThis.document = w.document; globalThis.localStorage = w.localStorage;
  Object.defineProperty(globalThis, 'navigator', { value: w.navigator, configurable: true, writable: true });
  globalThis.HTMLElement = w.HTMLElement; globalThis.FormData = w.FormData; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.__events = []; globalThis.__inputs = []; globalThis.__fail = false; globalThis.__reading = READING;
  const root = createRoot(w.document.getElementById('root'));
  await act(async () => root.render(React.createElement(Component)));
  await flush();
  const setValue = async (el, value, type = 'input') => {
    const proto = el.tagName === 'SELECT' ? w.HTMLSelectElement.prototype : w.HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    await act(async () => { el.dispatchEvent(new w.Event(type, { bubbles: true })); });
  };
  return {
    w, setValue,
    q: (sel) => w.document.querySelector(sel),
    byText: (text) => [...w.document.querySelectorAll('button')].find((b) => b.textContent.includes(text)),
    // 단계가 바뀐 직후의 '다음'·'확인'은 중복 클릭으로 보고 무시된다(CTA_GUARD_TIMING). 사람처럼 잠깐 뒤에 누른다.
    click: async (el) => {
      if (/^(다음|확인)/.test(el.textContent.trim())) await act(async () => { await new Promise((r) => setTimeout(r, 380)); });
      await act(async () => { el.click(); }); await flush(5);
    },
    text: () => w.document.body.textContent,
    close: async () => { await act(async () => root.unmount()); w.close(); },
  };
}

const RESULT_LINE = '년주 庚午 · 월주 辛巳 · 일주 甲子 · 시주 미상';
const ELEMENT_LINE = '여섯 글자에서 불(火)·쇠(金)가 각각 2글자로 가장 많아요.';

{
  const FreeSajuForm = await load('app/saju/free/FreeSajuForm.tsx');

  test('원본 폼: 날짜·달력·시각 → 엔진 입력, 측정 2건, 결과 한 줄', async () => {
    const v = await mount(FreeSajuForm);
    assert.equal(v.q('h2')?.textContent, '생년월일로 내 명식 보기');
    await v.setValue(v.q('input[name="date"]'), '19900515');
    assert.equal(v.q('input[name="date"]').value, '1990-05-15', '숫자만 쳐도 하이픈 마스크');
    await v.setValue(v.q('select[name="calendar"]'), 'leap', 'change');
    await v.click(v.byText('명식 보기')); await flush();
    assert.deepEqual(globalThis.__inputs, [{ birthDate: '1990-05-15', birthTime: null, calendarType: 'lunar', leapMonth: true }]);
    assert.deepEqual(globalThis.__events, [
      ['free_saju_chart_started', { surface: 'saju_free', time_known: false }],
      ['free_saju_chart_completed', { surface: 'saju_free', time_known: false }],
    ]);
    assert.ok(v.text().includes(RESULT_LINE));
    assert.ok(v.text().includes(ELEMENT_LINE));
    await v.close();
  });

  test('원본 폼: 출생시각이 있으면 time_known=true·HH:MM 전달, 실패하면 안내 문구만', async () => {
    const v = await mount(FreeSajuForm);
    await v.setValue(v.q('input[name="date"]'), '1990-05-15');
    await v.setValue(v.q('input[name="time"]'), '07:30');
    await v.click(v.byText('명식 보기')); await flush();
    assert.deepEqual(globalThis.__inputs[0], { birthDate: '1990-05-15', birthTime: '07:30', calendarType: 'solar', leapMonth: false });
    assert.equal(globalThis.__events[0][1].time_known, true);
    globalThis.__fail = true; globalThis.__events = [];
    await v.click(v.byText('명식 보기')); await flush();
    assert.ok(v.text().includes('입력한 날짜와 달력 구분을 확인해 주세요.'));
    assert.deepEqual(globalThis.__events.map(([n]) => n), ['free_saju_chart_started'], '실패하면 completed 는 나가지 않는다');
    await v.close();
  });
}

// ── 공통 스텝 플로우 판(FreeSajuGuided, 3c-A2): 원본과 같은 엔진 입력·측정·결과 문구 ──
{
  const FreeSajuGuided = await load('app/saju/free/FreeSajuGuided.tsx', { GUIDED_BIRTH_FREE_SAJU_ENABLED: false });
  const heading = (v) => v.q('[id^="gf-title-"]')?.textContent;
  async function walk(v, { date = '19900515', calendar = '음력 윤달', time = '' } = {}) {
    await v.click(v.byText('명식 보기 시작'));
    assert.equal(heading(v), '생년월일을 알려 주세요');
    assert.equal(v.byText('다음').disabled, true, '날짜 없이 못 넘어간다');
    await v.setValue(v.q('input[name="date"]'), date);
    await v.click(v.byText('다음'));
    assert.equal(heading(v), '어떤 달력 기준인가요?');
    await v.click(v.byText(calendar)); await v.click(v.byText('다음'));
    assert.equal(heading(v), '태어난 시각을 아세요?');
    assert.equal(v.byText('다음').disabled, false, '출생시각은 비워도 넘어간다');
    if (time) await v.setValue(v.q('input[name="time"]'), time);
    await v.click(v.byText('다음')); await flush();
  }

  test('공통 플로우판: 랜딩 → 날짜 → 달력 → 시각(선택) → 결과, 원본과 같은 엔진 입력·측정·결과', async () => {
    const v = await mount(FreeSajuGuided);
    assert.equal(v.q('h1'), null, 'SEO 랜딩의 h1 과 겹치지 않게 랜딩 제목은 h2');
    assert.equal(v.q('h2')?.textContent, '생년월일로 내 명식 보기');
    await walk(v);
    assert.equal(heading(v), '내 명식');
    assert.deepEqual(globalThis.__inputs, [{ birthDate: '1990-05-15', birthTime: null, calendarType: 'lunar', leapMonth: true }]);
    const chart = globalThis.__events.filter(([n]) => n.startsWith('free_saju_chart_'));
    assert.deepEqual(chart, [
      ['free_saju_chart_started', { surface: 'saju_free', time_known: false }],
      ['free_saju_chart_completed', { surface: 'saju_free', time_known: false }],
    ]);
    assert.ok(v.text().includes(RESULT_LINE));
    assert.ok(v.text().includes(ELEMENT_LINE));
    assert.match(v.w.location.search, /step=result/);
    assert.ok(!JSON.stringify(globalThis.__events).includes('1990'), '측정에 생년월일을 싣지 않는다');
    await v.close();
  });

  test('공통 플로우판: 시각을 넣으면 time_known=true, 계산 실패면 날짜 단계로 돌아가 원본 문구', async () => {
    const v = await mount(FreeSajuGuided);
    await walk(v, { calendar: '양력', time: '07:30' });
    assert.deepEqual(globalThis.__inputs[0], { birthDate: '1990-05-15', birthTime: '07:30', calendarType: 'solar', leapMonth: false });
    assert.equal(globalThis.__events.find(([n]) => n === 'free_saju_chart_started')[1].time_known, true);
    await v.close();

    const f = await mount(FreeSajuGuided);
    globalThis.__fail = true;
    await walk(f);
    assert.equal(heading(f), '생년월일을 알려 주세요');
    assert.ok(f.text().includes('입력한 날짜와 달력 구분을 확인해 주세요.'));
    assert.deepEqual(globalThis.__events.filter(([n]) => n.startsWith('free_saju_chart_')).map(([n]) => n), ['free_saju_chart_started']);
    await f.close();
  });
}

// 현재 보이는 도움말 또는 오류만 참조하고, 단계 이동·수정 뒤에는 끊어진 참조가 없어야 한다.
function description(control) {
  const id = control.getAttribute('aria-describedby');
  const target = control.ownerDocument.getElementById(id);
  assert.ok(target && target.textContent.trim(), control.outerHTML);
  return target;
}

// ── W1 공용 출생 입력(GUIDED_BIRTH_FREE_SAJU_ENABLED): 년·월·일 칸 → 달력 → 시진 칩 → 확인 요약, 엔진 입력은 같다 ──
{
  const FreeSajuGuided = await load('app/saju/free/FreeSajuGuided.tsx', { GUIDED_BIRTH_FREE_SAJU_ENABLED: true, GUIDED_BIRTH_INPUT_V2_ENABLED: false });
  const heading = (v) => v.q('[id^="gf-title-"]')?.textContent;

  test('W1 출생 입력: 칸 자동 이동·즉시 검증 → 시진 칩 → 확인 요약(수정하기) → 같은 엔진 입력·결과', async () => {
    const v = await mount(FreeSajuGuided);
    await v.click(v.byText('명식 보기 시작'));
    assert.equal(heading(v), '생년월일을 알려 주세요');
    const year = v.q('input[name="birth-year"]');
    assert.equal(year.getAttribute('inputmode'), 'numeric');
    const group = year.closest('[role="group"]');
    assert.match(description(group).textContent, /연도/);
    await v.setValue(year, '1990');
    assert.equal(v.w.document.activeElement, v.q('input[name="birth-month"]'), '연도 네 자리 뒤 월 칸으로');
    await v.setValue(v.q('input[name="birth-month"]'), '02');
    await v.setValue(v.q('input[name="birth-day"]'), '30');
    assert.ok(v.text().includes('날짜를 다시 확인해 주세요'), '없는 날짜는 바로 알려 준다');
    assert.equal(v.byText('다음').disabled, true);
    assert.equal(group.hasAttribute('aria-describedby'), false);
    for (const field of group.querySelectorAll('input')) {
      assert.equal(field.getAttribute('aria-invalid'), 'true');
      assert.equal(description(field), v.q('[role="alert"]'));
    }
    await v.setValue(v.q('input[name="birth-month"]'), '05');
    await v.setValue(v.q('input[name="birth-day"]'), '15');
    assert.match(description(group).textContent, /연도/);
    assert.equal(group.querySelector('[aria-invalid="true"]'), null);
    await v.click(v.byText('다음'));
    assert.equal(heading(v), '어떤 달력 기준인가요?');
    await v.click(v.byText('음력 윤달')); await v.click(v.byText('다음'));
    assert.equal(heading(v), '태어난 시각을 아세요?');
    await v.click(v.byText('묘시'));
    await v.click(v.byText('다음'));
    assert.equal(heading(v), '입력한 정보가 맞나요?');
    assert.ok(v.text().includes('1990년 5월 15일') && v.text().includes('묘시 (05:30~07:29)'));
    assert.equal(v.q('input[name="birth-place"]'), null, '태어난 장소는 이 흐름에서 묻지 않는다');
    await v.click(v.q('button[aria-label="태어난 시각 수정하기"]'));
    assert.equal(heading(v), '태어난 시각을 아세요?');
    await v.click(v.byText('시간을 몰라요'));
    assert.equal(heading(v), '입력한 정보가 맞나요?');
    assert.ok(v.text().includes('모름'));
    await v.click(v.byText('확인')); await flush();
    assert.equal(heading(v), '내 명식');
    assert.deepEqual(globalThis.__inputs, [{ birthDate: '1990-05-15', birthTime: null, calendarType: 'lunar', leapMonth: true }]);
    assert.ok(v.text().includes(RESULT_LINE));
    await v.close();
  });

  test('W1 출생 입력: 직접 입력 시각은 HH:mm 로 엔진에 간다(time_known=true)', async () => {
    const v = await mount(FreeSajuGuided);
    await v.click(v.byText('명식 보기 시작'));
    await v.setValue(v.q('input[name="birth-year"]'), '19900515');
    await v.click(v.byText('다음'));
    await v.click(v.byText('양력')); await v.click(v.byText('다음'));
    const time = v.q('input[name="time"]');
    assert.match(description(v.byText('자시').closest('[role="group"]')).textContent, /23:30.*23:59/);
    assert.match(description(time).textContent, /시주/);
    await v.setValue(time, '2460');
    assert.equal(time.getAttribute('aria-invalid'), 'true');
    assert.equal(description(time).getAttribute('role'), 'alert');
    assert.match(description(time).textContent, /14:00/);
    await v.setValue(time, '2330');
    assert.equal(time.hasAttribute('aria-invalid'), false);
    assert.match(description(time).textContent, /시주/);
    await v.setValue(v.q('input[name="time"]'), '0730');
    assert.equal(v.q('input[name="time"]').value, '07:30');
    await v.click(v.byText('다음'));
    await v.click(v.byText('확인')); await flush();
    assert.deepEqual(globalThis.__inputs[0], { birthDate: '1990-05-15', birthTime: '07:30', calendarType: 'solar', leapMonth: false });
    assert.equal(globalThis.__events.find(([n]) => n === 'free_saju_chart_started')[1].time_known, true);
    await v.close();
  });
}

// ── 출생 입력 확대(GUIDED_BIRTH_INPUT_V2_ENABLED): 생년월일 한 칸(0000.00.00)과 달력을 한 화면에 → 시각 → 결과(2026-12-27). 확인 단계 대신 결과 맨 위에서 고친다. 장소는 계산에 쓰지 않아 묻지 않는다 ──
{
  const FreeSajuV2 = await load('app/saju/free/FreeSajuGuided.tsx', { GUIDED_BIRTH_FREE_SAJU_ENABLED: true, GUIDED_BIRTH_INPUT_V2_ENABLED: true });
  const heading = (v) => v.q('[id^="gf-title-"]')?.textContent;

  test('출생 입력 확대: 한 칸 날짜 자동 형식·1900~오늘 검증 → 같은 화면의 달력 → 시각 → 바로 결과, 장소는 묻지 않는다', async () => {
    const calls = []; const realFetch = globalThis.fetch;
    globalThis.fetch = (...args) => { calls.push(args); return Promise.reject(new Error('no network')); };
    const v = await mount(FreeSajuV2);
    await v.click(v.byText('명식 보기 시작'));
    assert.equal(heading(v), '생년월일을 알려 주세요');
    assert.equal(v.q('input[name="birth-year"]'), null, '년·월·일 세 칸 대신 한 칸');
    const date = v.q('input[name="birth-date"]');
    assert.equal(date.getAttribute('inputmode'), 'numeric');
    assert.equal(date.getAttribute('placeholder'), '0000.00.00');
    assert.match(description(date).textContent, /8자리/);
    await v.setValue(date, '199005');
    assert.equal(date.value, '1990.05', '숫자만 쳐도 점이 들어간다');
    await v.setValue(date, '19900230');
    assert.ok(v.text().includes('날짜를 다시 확인해 주세요'), '없는 날짜는 바로 알려 준다');
    assert.equal(v.byText('다음').disabled, true);
    assert.equal(description(date).getAttribute('role'), 'alert');
    await v.setValue(date, '18991231');
    assert.equal(v.byText('다음').disabled, true, '1900년 전은 받지 않는다');
    await v.setValue(date, '1990.5.15');
    assert.match(description(date).textContent, /8자리/);
    assert.equal(date.value, '1990.05.15');
    assert.equal(v.byText('양력').getAttribute('aria-pressed'), 'true', '양력이 기본');
    await v.click(v.byText('음력 윤달'));
    assert.equal(heading(v), '생년월일을 알려 주세요', '달력을 골라도 같은 화면이다');
    assert.equal(v.byText('음력 윤달').getAttribute('aria-pressed'), 'true');
    await v.click(v.byText('다음'));
    await v.click(v.byText('묘시')); await v.click(v.byText('다음')); await flush();
    assert.equal(heading(v), '내 명식', '시각 다음은 바로 결과다');
    assert.equal(v.q('input[name="birth-place"]'), null);
    assert.doesNotMatch(v.text(), /태어난 곳|서울 기준/);
    assert.ok(v.text().includes('입력한 정보는 브라우저에서만 계산돼요'));
    assert.deepEqual(globalThis.__inputs, [{ birthDate: '1990-05-15', birthTime: '06:30', calendarType: 'lunar', leapMonth: true }], '고른 값이 그대로 엔진에 간다');
    assert.match(v.text(), /1990년 5월 15일 · 음력 윤달/);
    assert.match(v.text(), /묘시 \(05:30~07:29\)/);
    assert.deepEqual(calls.map(([u]) => String(u)).filter((u) => !u.startsWith('/i18n/')), [], '문구 사전 말고는 네트워크 호출(/api/geocode 등)이 없다');
    const events = JSON.stringify(globalThis.__events);
    assert.ok(!events.includes('1990'), '측정에 출생 정보를 싣지 않는다');
    globalThis.fetch = realFetch;
    await v.close();
  });

  // 2026-12-27 재현: 달력을 고르고 '다음'을 500ms 뒤에 누르거나 두 번 누르면 시각 단계를 건너뛰었다.
  test('출생 입력 확대: 달력을 고른 뒤 언제·몇 번을 눌러도 시각 단계에서 멈추고, 시각은 골라야 넘어간다', async () => {
    const toCalendar = async () => {
      const v = await mount(FreeSajuV2);
      await v.click(v.byText('명식 보기 시작'));
      await v.setValue(v.q('input[name="birth-date"]'), '19900515');
      await v.click(v.byText('양력'));
      return v;
    };
    const press = (el) => act(async () => { el.click(); });
    for (const delay of [100, 300, 500, 650, 900]) {
      const v = await toCalendar();
      await act(async () => { await new Promise((r) => setTimeout(r, delay)); });
      assert.equal(heading(v), '생년월일을 알려 주세요', `${delay}ms: 저절로 넘어가지 않는다`);
      await press(v.byText('다음'));
      assert.equal(heading(v), '태어난 시각을 아세요?', `${delay}ms`);
      await v.close();
    }
    const v = await toCalendar();
    await press(v.byText('다음')); await press(v.byText('다음'));
    assert.equal(heading(v), '태어난 시각을 아세요?', '두 번 눌러도 한 단계만');
    assert.equal(v.byText('다음').disabled, true, '고르지 않으면 못 넘어간다');
    await v.click(v.byText('시간을 몰라요')); await flush();
    assert.equal(heading(v), '내 명식');
    await v.close();
  });

  test('출생 입력 확대: 시간을 몰라도 엔진 입력은 W1 과 같다', async () => {
    const v = await mount(FreeSajuV2);
    await v.click(v.byText('명식 보기 시작'));
    await v.setValue(v.q('input[name="birth-date"]'), '19900515');
    await v.click(v.byText('다음'));
    await v.click(v.byText('시간을 몰라요')); await flush();
    assert.ok(v.text().includes('시각 모름'));
    const inputsV2 = globalThis.__inputs;
    await v.close();
    const W1 = await load('app/saju/free/FreeSajuGuided.tsx', { GUIDED_BIRTH_FREE_SAJU_ENABLED: true, GUIDED_BIRTH_INPUT_V2_ENABLED: false });
    const o = await mount(W1);
    await o.click(o.byText('명식 보기 시작'));
    await o.setValue(o.q('input[name="birth-year"]'), '19900515');
    await o.click(o.byText('다음'));
    await o.click(o.byText('양력')); await o.click(o.byText('다음'));
    await o.click(o.byText('시간을 몰라요'));
    await o.click(o.byText('확인')); await flush();
    assert.deepEqual(globalThis.__inputs, inputsV2, '엔진 입력이 같다');
    assert.deepEqual(inputsV2, [{ birthDate: '1990-05-15', birthTime: null, calendarType: 'solar', leapMonth: false }]);
    await o.close();
  });

  test('새 결과: 정한 순서로 보이고, 신살은 모두 나오며, 상품은 하나만 권한다', async () => {
    const v = await mount(FreeSajuV2);
    const names = ['학당귀인', '천덕귀인', '월덕귀인', '암록', '천의성', '괴강살', '천라지망', '현침살'];
    globalThis.__reading = {
      pillars: { year: '庚午', month: '辛巳', day: '庚辰', hour: null }, dayStem: '庚', yearTenGod: '편관', timeUnknown: true,
      elements: { wood: 0, fire: 2, earth: 1, metal: 3, water: 0 },
      shinsal: names.map((name, i) => ({ id: name, name, category: i > 4 ? 'hyung' : 'gwiin', places: ['일지'] })),
    };
    await v.click(v.byText('명식 보기 시작'));
    await v.setValue(v.q('input[name="birth-date"]'), '19900515');
    await v.click(v.byText('다음'));
    await v.click(v.byText('시간을 몰라요')); await flush();
    const text = v.text();
    const order = ['1990년 5월 15일 · 양력', '결단의 칼', '태어난 날의 네 기둥', '다섯 기운의 균형', '내 사주에 붙은 이름 8개', '올해 나에게 온 흐름', '내가 조심할 분야 알아보기'].map((s) => text.indexOf(s));
    assert.ok(order.every((at, i) => at >= 0 && (i === 0 || at > order[i - 1])), JSON.stringify(order));
    for (const name of names) assert.ok(text.includes(name), name);
    assert.doesNotMatch(text, /외 \d+가지|시빌라/);
    // 열은 시·일·월·년. 일간 庚 기준 십성: 월간 辛 겁재, 년간 庚 비견 / 지지 본기 辰 편인, 巳 편관, 午 정관.
    const rows = [...v.q('table').querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent));
    assert.deepEqual(rows[0], ['모름', '나', '겁재', '비견']);
    assert.deepEqual(rows[1].map((c) => c[0]), ['?', '庚', '辛', '庚']);
    assert.deepEqual(rows[2].map((c) => c[0]), ['?', '辰', '巳', '午']);
    assert.deepEqual(rows[3], ['모름', '편인', '편관', '정관']);
    const links = [...v.q('table').closest('[class="result"]').querySelectorAll('a')];
    assert.deepEqual(links.map((a) => a.getAttribute('href').replace(/\/$/, '')), ['/saju/sibyl']);
    const { getCatalogItem } = await import('../../lib/catalog/product-catalog.mjs');
    assert.ok(text.includes(`${getCatalogItem('sibyl-dominator').price.toLocaleString('ko-KR')}원`), '가격은 카탈로그 값');
    await v.close();
  });

  test('새 결과: 입력 줄에서 생일과 시각을 고치면 다시 계산한다', async () => {
    const v = await mount(FreeSajuV2);
    await v.click(v.byText('명식 보기 시작'));
    await v.setValue(v.q('input[name="birth-date"]'), '19900515');
    await v.click(v.byText('음력')); await v.click(v.byText('다음'));
    await v.click(v.byText('시간을 몰라요')); await flush();
    await v.click(v.byText('생일 수정'));
    assert.equal(v.q('input[name="birth-date"]').value, '1990.05.15', '적은 값이 남아 있다');
    assert.equal(v.byText('음력').getAttribute('aria-pressed'), 'true');
    await v.setValue(v.q('input[name="birth-date"]'), '19910616');
    await v.click(v.byText('다음'));
    await v.click(v.byText('묘시')); await v.click(v.byText('다음')); await flush();
    assert.match(v.text(), /1991년 6월 16일 · 음력/);
    await v.click(v.byText('시각 수정'));
    await v.click(v.byText('시간을 몰라요')); await flush();
    assert.deepEqual(globalThis.__inputs, [
      { birthDate: '1990-05-15', birthTime: null, calendarType: 'lunar', leapMonth: false },
      { birthDate: '1991-06-16', birthTime: '06:30', calendarType: 'lunar', leapMonth: false },
      { birthDate: '1991-06-16', birthTime: null, calendarType: 'lunar', leapMonth: false },
    ]);
    await v.close();
  });
}

// ── 신살 요약(선택 필드, SAJU_SHINSAL_FACTS_V1 의 'free-saju'): 꺼지면 필드가 없고 결과 화면은 옛 그대로 ──
async function loadModule(entry, rollout, flags = {}) {
  const ROLLOUT_PATH = require('node:path').resolve('worker/lib/engine-rollout.js').replace(/\\/g, '/');
  const output = await build({
    entryPoints: [entry], bundle: true, write: false, format: 'cjs', platform: 'node',
    alias: { '@': process.cwd() }, logLevel: 'silent', loader: { '.json': 'json' },
    plugins: rollout === undefined ? [] : [{ name: 'rollout', setup(b) {
      b.onResolve({ filter: /engine-rollout\.js$/ }, (args) => (args.namespace === 'mock' ? undefined : { path: 'rollout', namespace: 'mock' }));
      if (Object.keys(flags).length) b.onResolve({ filter: /guided-flow\/flags\.mjs$/ }, (args) => (args.namespace === 'flags' ? undefined : { path: 'flags', namespace: 'flags' }));
      b.onLoad({ filter: /.*/, namespace: 'flags' }, () => ({
        contents: `export * from '${FLAGS_PATH}';\n${Object.entries(flags).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};`).join('\n')}`,
        loader: 'js', resolveDir: process.cwd(),
      }));
      b.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({
        contents: `export * from '${ROLLOUT_PATH}';\nexport const ENGINE_ROLLOUT_FLAGS = ${JSON.stringify({ SAJU_SHINSAL_FACTS_V1: rollout })};`,
        loader: 'js', resolveDir: process.cwd(),
      }));
    } }],
  });
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', output.outputFiles[0].text)(require, mod, mod.exports);
  return mod.exports;
}
{
  const { summarizeFreeSajuShinsal } = await loadModule('lib/free-saju/shinsal.ts');
  const { elementBalanceLine, shinsalSummaryLine, FREE_SAJU_SHINSAL_MAX } = await loadModule('lib/free-saju/copy.ts');

  test('오행 동률과 시주 공란을 실제 계산 결과의 개수대로 읽는다', async () => {
    const { computeFreeSaju } = await loadModule('lib/free-saju/engine.ts', '');
    const fixedDate = new Date('2026-03-01T03:00:00Z');
    const read = (birthDate, birthTime) => computeFreeSaju({ birthDate, birthTime, calendarType: 'solar', leapMonth: false }, fixedDate);
    const known = await read('2000-03-03', '14:30');
    assert.deepEqual(known.elements, { wood: 1, fire: 0, earth: 3, metal: 3, water: 1 });
    assert.match(elementBalanceLine(known.elements), /여덟 글자에서 흙\(土\)·쇠\(金\)가 각각 3글자/);
    const unknown = await read('2000-03-27', null);
    assert.equal(unknown.pillars.hour, null);
    assert.deepEqual(unknown.elements, { wood: 2, fire: 0, earth: 2, metal: 2, water: 0 });
    const partial = elementBalanceLine(unknown.elements);
    assert.match(partial, /여섯 글자에서 나무\(木\)·흙\(土\)·쇠\(金\)가 각각 2글자/);
    assert.match(partial, /불·물은 이 글자들에 보이지 않아요/);
    const full = elementBalanceLine((await read('2000-03-05', '14:30')).elements);
    assert.match(full, /흙\(土\)이 4글자/);
    assert.match(full, /다섯 기운이 모두 한 번 이상/);
    assert.doesNotMatch(partial + full, /그 기운을 가진 사람|적응이 빨라/);
    assert.match(elementBalanceLine({ wood: 0, fire: 0, earth: 0, metal: 0, water: 0 }), /아직 완성되지/);
  });

  test('신살 요약: 귀인·길신·주의만, 원국 자리만, 정본 이름 그대로 — 실패하면 빈 배열', () => {
    const items = summarizeFreeSajuShinsal({ year: '甲子', month: '丁卯', day: '甲午', hour: '丙寅' });
    assert.ok(items.length > 0);
    assert.ok(items.every((it) => ['gwiin', 'gil', 'hyung'].includes(it.category)), '12신살·관계는 만세력 표가 맡는다');
    assert.ok(items.every((it) => it.places.length > 0 && it.places.every((pl) => /^(년|월|일|시)(간|지|주)(·(년|월|일|시)지)*$/.test(pl))));
    const noHour = summarizeFreeSajuShinsal({ year: '甲子', month: '丁卯', day: '甲午', hour: null });
    assert.ok(noHour.every((it) => it.places.every((pl) => !pl.includes('시'))), '시간 미상이면 시주 자리는 없다');
    assert.deepEqual(summarizeFreeSajuShinsal({ year: '??', month: '', day: '甲午', hour: null }), []);
    assert.deepEqual(summarizeFreeSajuShinsal(null), []);
  });

  test('신살 한 줄: 없으면 없다고만, 많으면 앞 몇 개와 남은 수', () => {
    assert.match(shinsalSummaryLine([]), /없어요/);
    const many = Array.from({ length: FREE_SAJU_SHINSAL_MAX + 2 }, (_, i) => ({ id: `r${i}`, name: `신살${i}`, category: 'gwiin', places: ['일지', '시지'] }));
    const line = shinsalSummaryLine(many);
    assert.ok(line.includes(`신살 ${many.length}가지`) && line.includes('신살0(일지·시지)') && line.includes('외 2가지'));
    assert.ok(!line.includes(`신살${FREE_SAJU_SHINSAL_MAX}(`), '상한 밖 이름은 적지 않는다');
    assert.ok(!/[\u{1F300}-\u{1FAFF}]/u.test(line), '이모지 없음');
  });

  test('엔진: 플래그가 꺼지면 shinsal 필드가 없고, free-saju 가 켜지면 원국 신살 요약이 붙는다', async () => {
    const input = { birthDate: '1990-05-15', birthTime: '14:30', calendarType: 'solar', leapMonth: false };
    const off = await (await loadModule('lib/free-saju/engine.ts', '')).computeFreeSaju(input);
    assert.equal('shinsal' in off, false);
    const other = await (await loadModule('lib/free-saju/engine.ts', 'prompt-hub')).computeFreeSaju(input);
    assert.equal('shinsal' in other, false, '다른 소비처 id 로는 켜지지 않는다');
    const on = await (await loadModule('lib/free-saju/engine.ts', 'free-saju')).computeFreeSaju(input);
    assert.deepEqual({ ...on, shinsal: undefined }, { ...off, shinsal: undefined }, '명식 결과는 그대로다');
    assert.ok(Array.isArray(on.shinsal));
    assert.deepEqual(on.shinsal, summarizeFreeSajuShinsal(on.pillars));
  });
}
{
  const FreeSajuForm = await load('app/saju/free/FreeSajuForm.tsx');
  const FreeSajuGuided = await load('app/saju/free/FreeSajuGuided.tsx', { GUIDED_BIRTH_FREE_SAJU_ENABLED: false });
  const SHINSAL = [{ id: 'cheoneul', name: '천을귀인', category: 'gwiin', places: ['일지'] }];

  test('신살 한 줄: 원본 폼과 공통 플로우판 모두 필드가 있을 때만 보인다', async () => {
    for (const [Component, run] of [
      [FreeSajuForm, async (v) => { await v.setValue(v.q('input[name="date"]'), '1990-05-15'); await v.click(v.byText('명식 보기')); await flush(); }],
      [FreeSajuGuided, async (v) => {
        await v.click(v.byText('명식 보기 시작')); await v.setValue(v.q('input[name="date"]'), '19900515'); await v.click(v.byText('다음'));
        await v.click(v.byText('양력')); await v.click(v.byText('다음')); await v.click(v.byText('다음')); await flush();
      }],
    ]) {
      const off = await mount(Component); await run(off);
      assert.ok(off.text().includes(RESULT_LINE) && !/신살 \d+가지를 찾았어요|신살은 없어요/.test(off.text()), '필드가 없으면 옛 결과 그대로');
      await off.close();
      const on = await mount(Component); globalThis.__reading = { ...READING, shinsal: SHINSAL }; await run(on);
      assert.ok(on.text().includes('원국에서 신살 1가지를 찾았어요') && on.text().includes('천을귀인(일지)'));
      await on.close();
    }
  });
}

// ── 신살 풀이(FREE_SAJU_SHINSAL_READING_ENABLED): 네오 검수 전이라 꺼 둔다. 켠 상태의 동작을 여기서 고정한다 ──
{
  const READING_FLAG = { FREE_SAJU_SHINSAL_READING_ENABLED: true };
  const { FREE_SAJU_SHINSAL_READING_ENABLED } = await import('../../lib/guided-flow/flags.mjs');
  const { readFreeSajuShinsal } = await loadModule('lib/free-saju/shinsal-reading.ts');
  const { summarizeFreeSajuShinsal } = await loadModule('lib/free-saju/shinsal.ts');
  const { computeFreeSaju } = await loadModule('lib/free-saju/engine.ts', 'free-saju', READING_FLAG);
  const FreeSajuV2 = await load('app/saju/free/FreeSajuGuided.tsx', { GUIDED_BIRTH_FREE_SAJU_ENABLED: true, GUIDED_BIRTH_INPUT_V2_ENABLED: true });
  const FIXTURE = { birthDate: '1990-05-15', birthTime: null, calendarType: 'solar', leapMonth: false };
  const NAMES = ['학당귀인', '천덕귀인', '월덕귀인', '암록', '천의성', '괴강살', '천라지망', '현침살'];
  const SAMPLES = [
    { year: '庚午', month: '辛巳', day: '庚辰', hour: null },
    { year: '壬申', month: '壬寅', day: '庚辰', hour: '丁亥' },
    { year: '甲子', month: '丙子', day: '庚辰', hour: '戊寅' },
    { year: '丙寅', month: '庚子', day: '甲午', hour: '辛未' },
    { year: '癸酉', month: '乙卯', day: '丁丑', hour: '丙午' },
  ];
  const linesOf = (item) => [item.oneLiner, item.where, item.why, item.pillarMeaning, ...item.modifiers.map((m) => m.text), item.useIt, item.watchOut];

  test('신살 풀이는 검수 전까지 꺼져 있고, 꺼지면 이름 목록만 붙는다', async () => {
    assert.equal(FREE_SAJU_SHINSAL_READING_ENABLED, false, '네오 검수 완료를 사용자가 확인하기 전에는 켜지 않는다');
    const off = await (await loadModule('lib/free-saju/engine.ts', 'free-saju')).computeFreeSaju(FIXTURE);
    assert.equal('shinsalReading' in off, false);
    const noRollout = await (await loadModule('lib/free-saju/engine.ts', '', READING_FLAG)).computeFreeSaju(FIXTURE);
    assert.equal('shinsal' in noRollout || 'shinsalReading' in noRollout, false, '신살 자체가 꺼지면 풀이도 없다');
  });

  test('1990-05-15 시각 모름: 원국과 신살 8개가 그대로이고 일주의 괴강살이 대표다', async () => {
    const on = await computeFreeSaju(FIXTURE);
    assert.deepEqual([on.pillars.year, on.pillars.month, on.pillars.day, on.pillars.hour || null], ['庚午', '辛巳', '庚辰', null]);
    assert.deepEqual(on.shinsalReading.items.map((i) => i.name).sort(), [...NAMES].sort());
    assert.equal(on.shinsalReading.items[0].name, '괴강살');
    assert.deepEqual([...on.shinsalReading.items[0].cells].sort(), ['day:branch', 'day:stem']);
  });

  test('풀이는 요약 목록과 같은 이름만 다루고, 여섯 답을 빠짐없이 단정 없는 말로 채운다', () => {
    for (const pillars of SAMPLES) {
      const readings = readFreeSajuShinsal(pillars);
      assert.deepEqual(readings.items.map((i) => i.id).sort(), summarizeFreeSajuShinsal(pillars).map((i) => i.id).sort());
      for (const item of readings.items) {
        assert.ok(item.cells.length && item.modifiers.length, item.id);
        for (const cell of item.cells) assert.ok(pillars[cell.split(':')[0]], `${item.id} ${cell}: 없는 기둥을 강조하지 않는다`);
        for (const line of linesOf(item)) {
          assert.ok(line && !/undefined|NaN|\(\)/.test(line), item.id);
          assert.doesNotMatch(line, /반드시|무조건|확실히|사고|질병|병원|수술|사망|죽음|이혼|파산|재앙|불행|길신|흉신|수도 있/, item.id);
        }
      }
      assert.equal(readings.twelve.year.length, pillars.hour ? 4 : 3); assert.equal(readings.twelve.day.length, pillars.hour ? 4 : 3);
    }
  });

  test('같은 괴강살이라도 사주가 다르면 "내 사주에서는" 문장이 다르다', () => {
    const mine = SAMPLES.slice(0, 3).map((p) => readFreeSajuShinsal(p).items.find((i) => i.name === '괴강살').modifiers.map((m) => m.text).join(' '));
    assert.equal(new Set(mine).size, 3, mine.join('\n'));
  });

  test('화면: 대표는 펼쳐 있고, 나머지를 누르면 풀이가 열리며 원국표의 근거 글자가 바뀐다', async () => {
    const v = await mount(FreeSajuV2);
    globalThis.__reading = await computeFreeSaju(FIXTURE);
    await v.click(v.byText('명식 보기 시작'));
    await v.setValue(v.q('input[name="birth-date"]'), '19900515'); await v.click(v.byText('다음'));
    await v.click(v.byText('시간을 몰라요')); await flush();
    const hits = () => [...v.q('table').querySelectorAll('[data-hit]')].map((td) => td.textContent[0]);
    assert.ok(v.text().includes('내 사주에 붙은 이름 8개'));
    for (const name of NAMES) assert.ok(v.text().includes(name), name);
    assert.equal(v.q('article h4').textContent, '괴강살');
    assert.deepEqual([...v.q('article').querySelectorAll('dt')].map((dt) => dt.textContent), ['어디에 있나', '왜 붙었나', '내 사주에서는', '힘이 되게 쓰려면', '이럴 때 조심']);
    assert.deepEqual(hits(), ['庚', '辰']);
    assert.equal(v.text().split('태어난 시간을 알면 시주의 신살까지').length, 2, '시각 안내는 한 번만');
    const button = v.byText('암록');
    const panel = v.w.document.getElementById(button.getAttribute('aria-controls'));
    assert.equal(button.getAttribute('aria-expanded'), 'false'); assert.equal(panel.hidden, true);
    await v.click(button);
    assert.equal(button.getAttribute('aria-expanded'), 'true'); assert.equal(panel.hidden, false);
    assert.equal(panel.querySelectorAll('dt').length, 5);
    const cells = globalThis.__reading.shinsalReading.items.find((i) => i.name === '암록').cells;
    assert.equal(hits().length, cells.length);
    assert.match(v.q('[class="marked"]').textContent, /암록의 근거/);
    await v.click(button);
    assert.deepEqual(hits(), ['庚', '辰'], '닫으면 대표로 돌아간다');
    assert.equal(v.q('details').open, false, '12신살은 접어 둔다');
    assert.ok(/년지\) 기준/.test(v.text()) && /일지\) 기준/.test(v.text()));
    assert.doesNotMatch(v.text(), /길신|흉신/);
    await v.close();
  });
}
