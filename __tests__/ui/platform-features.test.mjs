/**
 * 플랫폼별 기능 스위치(lib/platform/features.mjs) — 표가 옮기기 전 동작과 같은지, 모르는 이름이 꺼지는지.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { PLATFORMS, PLATFORM_FEATURES, detectPlatform, isFeatureEnabled } from '../../lib/platform/features.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const contextSource = read('js/core/app-context.js');

/** 문서마다 새 app-context 인스턴스(판정 캐시가 인스턴스에 남기 때문). */
function loadContext({ capacitor, runtimeTarget } = {}) {
  const window = {
    document: { documentElement: { getAttribute: () => null } },
    Capacitor: capacitor,
    __CODE_DESTINY_RUNTIME_TARGET: runtimeTarget,
  };
  const sandbox = { window, document: window.document, globalThis: {} };
  vm.runInNewContext(contextSource, sandbox);
  return sandbox.globalThis.__cdAppContext;
}

const native = (platform) => ({ isNativePlatform: () => true, getPlatform: () => platform });
const DOCUMENTS = [
  ['web', () => loadContext()],
  // Capacitor JS 만 실린 브라우저는 앱이 아니다(과대판정 금지).
  ['web', () => loadContext({ capacitor: { isNativePlatform: () => false, getPlatform: () => 'web' } })],
  ['android', () => loadContext({ capacitor: native('android') })],
  ['ios', () => loadContext({ capacitor: native('ios') })],
];

// 옮기기 전 호출부의 식. 표가 이 식과 달라지면 동작이 바뀐 것이다.
const LEGACY = {
  analyticsConsentBanner: (context) => !context.isApp(),
  moonriseCutscene: (context) => !context.isApp(),
  dailyCompanionEntry: (context) => context.isApp(),
  lockScreenFortune: (context) => context.isApp(),
  // 새로 만든 안내(옮긴 분기가 아니라 처음부터 표를 읽는다): 결과 읽는 법은 웹·앱, 이용권 안내는 웹만.
  resultReadingTutorial: () => true,
  passPaymentTutorial: (context) => !context.isApp(),
};

test('호출부가 읽는 기능의 현재 값(web · android · ios · toss)', () => {
  const wired = Object.fromEntries(Object.entries(PLATFORM_FEATURES)
    .filter(([, row]) => row.wired)
    .map(([name, row]) => [name, PLATFORMS.map((platform) => row[platform])]));
  assert.deepEqual(PLATFORMS, ['web', 'android', 'ios', 'toss']);
  assert.deepEqual(wired, {
    analyticsConsentBanner: [true, false, false, false],
    moonriseCutscene: [true, false, false, false],
    dailyCompanionEntry: [false, true, true, false],
    lockScreenFortune: [false, true, true, false],
    resultReadingTutorial: [true, true, true, false],
    passPaymentTutorial: [true, false, false, false],
  });
});

test('플랫폼별로 표의 값이 옮기기 전 호출부의 식과 같다', () => {
  assert.deepEqual(Object.keys(LEGACY).sort(), Object.keys(PLATFORM_FEATURES).filter((name) => PLATFORM_FEATURES[name].wired).sort());
  for (const [expected, open] of DOCUMENTS) {
    const context = open();
    assert.equal(detectPlatform({ context }), expected);
    for (const [name, legacy] of Object.entries(LEGACY)) {
      assert.equal(isFeatureEnabled(name, detectPlatform({ context })), legacy(context), `${name} @ ${expected}`);
    }
  }
  // 브릿지가 심은 런타임 표식만 있고 Capacitor 가 아직 없으면 기존 가정대로 android.
  assert.equal(detectPlatform({ context: loadContext({ runtimeTarget: 'mobile-app' }) }), 'android');
});

test('기본 판별은 js/core/app-context.js 에 맡긴다(window 없는 환경은 빌드 대상만 본다)', () => {
  const before = process.env.NEXT_PUBLIC_RUNTIME_TARGET;
  try {
    delete process.env.NEXT_PUBLIC_RUNTIME_TARGET;
    assert.equal(detectPlatform(), 'web');
    process.env.NEXT_PUBLIC_RUNTIME_TARGET = 'mobile-app';
    assert.equal(detectPlatform(), 'android');
  } finally {
    if (before === undefined) delete process.env.NEXT_PUBLIC_RUNTIME_TARGET;
    else process.env.NEXT_PUBLIC_RUNTIME_TARGET = before;
  }
});

test('앱인토스는 호출부가 알려 줄 때만 toss 다', () => {
  const context = loadContext();
  assert.equal(detectPlatform({ surface: 'toss', context }), 'toss');
  assert.equal(detectPlatform({ surface: 'web', context }), 'web');
  assert.equal(detectPlatform({ context: { getPlatform: () => 'toss' } }), 'web');
  for (const name of Object.keys(LEGACY)) assert.equal(isFeatureEnabled(name, 'toss'), false, name);
});

test('모르는 기능·플랫폼·미확인 값은 꺼진다(개발 모드에서는 경고)', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  for (const name of ['pushNotifications', '', 'constructor', 'toString', '__proto__', undefined, null]) {
    for (const platform of PLATFORMS) assert.equal(isFeatureEnabled(name, platform), false, `${String(name)} @ ${platform}`);
  }
  for (const platform of ['desktop', '', 'wired', 'sources', 'note', undefined]) {
    assert.equal(isFeatureEnabled('dailyCompanionEntry', platform), false, String(platform));
  }
  assert.equal(PLATFORM_FEATURES.kakaoSendToMe.toss, null);
  assert.equal(isFeatureEnabled('kakaoSendToMe', 'toss'), false);
  const messages = warn.mock.calls.map((call) => String(call.arguments[0]));
  assert.ok(messages.some((message) => message.includes('pushNotifications')));
  assert.ok(messages.some((message) => message.includes('desktop')));
});

test('표의 모양: 값은 true·false·null, 결제·로그인은 기록 전용, 출처는 실제 파일:줄', () => {
  for (const [name, row] of Object.entries(PLATFORM_FEATURES)) {
    for (const platform of PLATFORMS) assert.ok([true, false, null].includes(row[platform]), `${name}.${platform}`);
    assert.ok(['ui', 'payment', 'auth'].includes(row.group), `${name}.group`);
    assert.ok(['runtime', 'build', 'prop'].includes(row.axis), `${name}.axis`);
    if (row.group !== 'ui') assert.equal(row.wired, false, `${name} — 결제·로그인 분기는 이 표로 옮기지 않는다`);
    if (row.wired) assert.equal(row.axis, 'runtime', `${name} — 런타임 축만 호출부를 이 표로 옮긴다`);
    assert.ok(row.sources.length > 0, `${name}.sources`);
    for (const source of row.sources) {
      const [, file, line] = /^(.+):(\d+)$/.exec(source) || [];
      assert.ok(file && fs.existsSync(path.join(root, file)), `${name}: ${source} 파일이 없다`);
      assert.ok(Number(line) <= read(file).split('\n').length, `${name}: ${source} 줄이 파일보다 길다`);
    }
  }
});

test('호출부를 옮긴 기능은 첫 출처 파일이 실제로 이 표를 읽는다', () => {
  for (const [name, row] of Object.entries(PLATFORM_FEATURES)) {
    if (!row.wired) continue;
    const file = row.sources[0].replace(/:\d+$/, '');
    const source = read(file);
    assert.match(source, /from ['"]@\/lib\/platform\/features\.mjs['"]/, `${file} import`);
    assert.ok(new RegExp(`isFeatureEnabled\\(\\s*['"]${name}['"]\\s*,\\s*detectPlatform\\(`).test(source), `${file} 가 ${name} 을 읽지 않는다`);
  }
});
