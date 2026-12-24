import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { transformSync } from 'esbuild';

const source = readFileSync(new URL('../../app/_lib/chunk-reload.ts', import.meta.url), 'utf8');
const { code } = transformSync(source, { loader: 'ts', format: 'cjs' });
const chunkError = Object.assign(new Error('Loading chunk 20940 failed.'), { name: 'ChunkLoadError' });

// Each case loads a fresh module against its own fake window, so listener state never leaks between cases.
function load({ navigationApi = true } = {}) {
  const store = new Map();
  const win = new EventTarget();
  win.location = { pathname: '/login/', reloads: 0, reload() { this.reloads += 1; } };
  win.sessionStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
  if (navigationApi) win.navigation = new EventTarget();
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', 'window', code)(mod, mod.exports, createRequire(import.meta.url), win);
  const navigate = (sameDocument, extra = {}) =>
    win.navigation.dispatchEvent(Object.assign(new Event('navigate'), { destination: { sameDocument }, downloadRequest: null, ...extra }));
  return { win, navigate, ...mod.exports };
}

test('a chunk error reloads once per path and ignores other errors', () => {
  const { win, scheduleChunkErrorReload } = load();
  scheduleChunkErrorReload(new TypeError('Unable to render result'));
  assert.equal(win.location.reloads, 0);
  scheduleChunkErrorReload(chunkError);
  scheduleChunkErrorReload(chunkError);
  assert.equal(win.location.reloads, 1);
});

test('a chunk error during a cross-document navigation waits instead of cancelling it', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  const { win, navigate, scheduleChunkErrorReload } = load();
  navigate(false);
  scheduleChunkErrorReload(chunkError);
  t.mock.timers.tick(9_999);
  assert.equal(win.location.reloads, 0, 'the pending navigation must not be superseded');
  // The document is still here after the grace period, so the navigation was abandoned: recover as before.
  t.mock.timers.tick(1);
  assert.equal(win.location.reloads, 1);
});

test('the deferred reload is cancelled when the boundary unmounts', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  const { win, navigate, scheduleChunkErrorReload } = load();
  navigate(false);
  const cancel = scheduleChunkErrorReload(chunkError);
  cancel();
  t.mock.timers.tick(20_000);
  assert.equal(win.location.reloads, 0);
});

test('same-document updates, downloads and bfcache restores do not defer the reload', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  const { win, navigate, scheduleChunkErrorReload } = load();
  navigate(true);
  navigate(false, { downloadRequest: 'report.pdf' });
  scheduleChunkErrorReload(chunkError);
  assert.equal(win.location.reloads, 1);

  const restored = load();
  restored.navigate(false);
  restored.win.dispatchEvent(new Event('pageshow'));
  restored.scheduleChunkErrorReload(chunkError);
  assert.equal(restored.win.location.reloads, 1);
});

// Browser-UI navigations (address bar, back button, automation goto) fire no navigate event, and older
// Safari has no Navigation API at all: beforeunload is the shared signal in both cases.
for (const navigationApi of [true, false]) {
  test(`beforeunload marks the page as leaving (Navigation API ${navigationApi ? 'present' : 'absent'})`, (t) => {
    t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
    const { win, scheduleChunkErrorReload } = load({ navigationApi });
    win.dispatchEvent(new Event('beforeunload'));
    scheduleChunkErrorReload(chunkError);
    assert.equal(win.location.reloads, 0);
    t.mock.timers.tick(10_000);
    assert.equal(win.location.reloads, 1);
  });
}
