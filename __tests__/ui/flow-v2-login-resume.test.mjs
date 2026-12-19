import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  buildResumeNextPath, createLoginResumeDraftStore, isLoginResumeToken,
  LOGIN_RESUME_PREFIX, LOGIN_RESUME_QUERY, LOGIN_RESUME_TTL_MS,
} from '../../lib/catalog/login-resume-draft.mjs';
import { decideCheckoutAuth } from '../../lib/catalog/checkout-auth-gate.mjs';
import { sanitizeAuthReturnPath } from '../../app/_lib/auth-return.js';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

class FakeStorage {
  constructor() { this.map = new Map(); }
  get length() { return this.map.size; }
  key(i) { return [...this.map.keys()][i] ?? null; }
  getItem(k) { return this.map.has(k) ? this.map.get(k) : null; }
  setItem(k, v) { this.map.set(k, String(v)); }
  removeItem(k) { this.map.delete(k); }
}
class BrokenStorage extends FakeStorage { setItem() { throw new Error('quota'); } }

const ME = { name: '가상인', birthDate: '1994-03-07', birthTime: '08:30', timeUnknown: false, calendarType: 'solar', gender: 'female' };
const DRAFT = { me: ME, partner: {}, question: '그 사람 마음이 궁금해요', cupId: '' };
const PERSONAL = [ME.name, ME.birthDate, '19940307', DRAFT.question, 'female'];

function setup(start = 1_800_000_000_000) {
  const session = new FakeStorage();
  const local = new FakeStorage();
  const clock = { now: start };
  const store = createLoginResumeDraftStore({ storages: [session, local], now: () => clock.now });
  return { session, local, clock, store };
}

test('save returns an opaque token and the return URL carries only that token', () => {
  const { store, session, local } = setup();
  const token = store.save('love-now', { depth: 'deep', draft: DRAFT });
  assert.ok(isLoginResumeToken(token));
  assert.ok(token.length >= 22, '16 bytes base64url');
  const next = buildResumeNextPath('love-now', token);
  assert.equal(next, `/consultations/love-now/?${LOGIN_RESUME_QUERY}=${token}`);
  for (const value of PERSONAL) {
    assert.ok(!token.includes(value) && !next.includes(value), `no PII in token/URL: ${value}`);
    assert.ok(!next.includes(encodeURIComponent(value)));
  }
  const key = `${LOGIN_RESUME_PREFIX}${token}`;
  assert.ok(session.getItem(key) && local.getItem(key), 'both stores hold a copy');
  const tokens = new Set(Array.from({ length: 50 }, () => store.save('love-now', { depth: 'base', draft: DRAFT })));
  assert.equal(tokens.size, 50, 'tokens are random');
});

test('take restores once, removes both copies, and validates catalogId', () => {
  const { store, session, local } = setup();
  const token = store.save('love-now', { depth: 'deep', draft: DRAFT });
  const payload = store.take(token, 'love-now');
  assert.deepEqual(payload, { depth: 'deep', draft: { me: ME, partner: {}, question: DRAFT.question, cupId: '' }, autoOpen: true });
  assert.equal(store.take(token, 'love-now'), null, 'single use');
  assert.equal(session.length + local.length, 0);

  const other = store.save('love-now', { depth: 'base', draft: DRAFT });
  assert.equal(store.take(other, 'saju-reading'), null, 'catalogId mismatch is rejected');
  assert.equal(session.length + local.length, 0, 'mismatch still discards the draft');
});

test('drafts expire after 30 minutes and expired entries are purged on the next save', () => {
  const { store, clock, session, local } = setup();
  const token = store.save('love-now', { depth: 'base', draft: DRAFT });
  clock.now += LOGIN_RESUME_TTL_MS - 1000;
  const fresh = store.save('love-now', { depth: 'base', draft: DRAFT });
  assert.ok(store.take(fresh, 'love-now'));
  clock.now += 2000;
  assert.equal(store.take(token, 'love-now'), null, 'expired');

  const stale = store.save('saju-reading', { depth: 'base', draft: DRAFT });
  clock.now += LOGIN_RESUME_TTL_MS + 1;
  store.save('love-now', { depth: 'base', draft: DRAFT });
  assert.equal(session.getItem(`${LOGIN_RESUME_PREFIX}${stale}`), null);
  assert.equal(local.getItem(`${LOGIN_RESUME_PREFIX}${stale}`), null);
});

test('localStorage copy survives a lost sessionStorage (app WebView fallback); invalid tokens are inert', () => {
  const local = new FakeStorage();
  const store = createLoginResumeDraftStore({ storages: [new BrokenStorage(), local], now: () => 1 });
  const token = store.save('love-now', { depth: 'base', draft: DRAFT });
  assert.ok(token);
  const afterReturn = createLoginResumeDraftStore({ storages: [new FakeStorage(), local], now: () => 2 });
  assert.equal(afterReturn.take(token, 'love-now')?.draft.me.name, ME.name);

  assert.equal(createLoginResumeDraftStore({ storages: [new BrokenStorage()] }).save('love-now', { depth: 'base', draft: DRAFT }), null);
  for (const bad of [null, '', 'short', '../../etc', 'a'.repeat(200), `${'a'.repeat(22)}?x=1`]) {
    assert.equal(store.take(bad, 'love-now'), null);
  }
});

test('return path passes the client and worker sanitizers; hostile inputs are rejected', () => {
  const { store } = setup();
  const token = store.save('love-now', { depth: 'base', draft: DRAFT });
  const next = buildResumeNextPath('love-now', token);
  assert.equal(sanitizeAuthReturnPath(next), next);
  const params = new URLSearchParams({ flow: 'login', next });
  assert.equal(new URLSearchParams(params.toString()).get('next'), next, 'survives the ?next= round trip');

  for (const id of ['//evil.com', '/\\evil.com', 'https://evil.com', '../login', 'LOVE', '']) {
    assert.equal(buildResumeNextPath(id, token), null, `catalogId ${id}`);
  }
  assert.equal(buildResumeNextPath('love-now', '//evil.com'), null);
  for (const raw of ['//evil.com/consultations/love-now/?lw=x', 'https://evil.com/', '/\\evil.com', '/login/?next=/']) {
    assert.equal(sanitizeAuthReturnPath(raw), null, raw);
  }
  // 워커 sanitizeNextPath 와 클라이언트 sanitizer 는 같은 규칙이어야 한다(복귀 경로가 한쪽에서만 잘리지 않게).
  const worker = read('worker/routes/auth.js');
  assert.match(worker, /rawNext\.startsWith\("\/\/"\)/);
  assert.match(worker, /function sanitizeOAuthNextPath/);
});

test('auth gate: login sheet only for guest/expired, never for 503/offline', () => {
  assert.equal(decideCheckoutAuth({ authReady: true, isAuthenticated: true, status: 'authenticated' }), 'proceed');
  assert.equal(decideCheckoutAuth({ authReady: true, isAuthenticated: true, status: 'temporarilyOffline' }), 'proceed', 'cached user on 5xx keeps going');
  assert.equal(decideCheckoutAuth({ authReady: true, isAuthenticated: false, status: 'guest' }), 'login');
  assert.equal(decideCheckoutAuth({ authReady: true, isAuthenticated: false, status: 'expired' }), 'login');
  assert.equal(decideCheckoutAuth({ authReady: true, isAuthenticated: false, status: 'temporarilyOffline' }), 'retry', '503 is not logout');
  assert.equal(decideCheckoutAuth({ authReady: true, isAuthenticated: false, status: 'error' }), 'retry');
  assert.equal(decideCheckoutAuth({ authReady: false, isAuthenticated: false, status: 'unknown' }), 'refresh');
  assert.equal(decideCheckoutAuth({ authReady: true, isAuthenticated: false, status: 'refreshing' }), 'refresh');
  assert.equal(decideCheckoutAuth({ authReady: true, isAuthenticated: false, status: 'mystery' }), 'retry', 'unknown status fails closed');
  assert.equal(decideCheckoutAuth(null), 'refresh');
});

test('product screen wiring: gate before handoff, lw removed by replaceState, no auto navigation on return', () => {
  const screen = read('app/consultations/[slug]/_flow-v2/FlowV2ProductScreen.tsx');
  assert.match(screen, /decideCheckoutAuth\(getAuthState\(\)\)/);
  assert.match(screen, /searchParams\.delete\(LOGIN_RESUME_QUERY\)/);
  assert.match(screen, /history\.replaceState/);
  const restore = screen.slice(screen.indexOf('url.searchParams.has(LOGIN_RESUME_QUERY)'), screen.indexOf('const closeSheet'));
  assert.ok(restore.length > 0);
  assert.ok(!/startCheckout|location\.assign|requestPayment/.test(restore), 'restore effect must not navigate or pay');
  assert.ok(!/['"`]resume['"`]/.test(screen), 'the resume query key belongs to story-start/InputLogin');
  const sheet = read('app/components/auth/LoginSheet.tsx');
  assert.match(sheet, /role="dialog"/);
  assert.match(sheet, /aria-modal="true"/);
  assert.match(sheet, /\['kakao', 'naver', 'google'\]/);
});
