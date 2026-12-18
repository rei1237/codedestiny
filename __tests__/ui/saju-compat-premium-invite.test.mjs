import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMPAT_INVITE_STORAGE_KEY,
  buildCompatInviteUrl,
  decodeCompatInvite,
  encodeCompatInvite,
  takeReceivedCompatInvite,
} from '../../app/saju/compatibility/premium/_lib/compat-invite.ts';

const person = (over = {}) => ({
  name: '서연', gender: 'female', birthDate: '1994-03-07', birthTime: '08:35',
  birthTimeUnknown: false, calendarType: 'solar', isLeapMonth: false, ...over,
});

// js/share.js _cdB64UrlEncode 와 같은 방식(UTF-8 → base64url)으로 만든 옛 초대 값.
const legacyCp = (payload) => Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');

test('내 입력으로 만든 초대 값을 풀면 상대 칸 값이 그대로 돌아온다', () => {
  const cp = encodeCompatInvite(person());
  assert.ok(cp && /^[A-Za-z0-9_-]+$/.test(cp), 'base64url 문자만 쓴다');
  assert.deepEqual(decodeCompatInvite(cp), person());
});

test('음력 윤달·시간 모름·이름 없음도 보존된다', () => {
  const src = person({ name: '', calendarType: 'lunar', isLeapMonth: true, birthTime: '', birthTimeUnknown: true });
  assert.deepEqual(decodeCompatInvite(encodeCompatInvite(src)), src);
});

test('시간 모름에 체크하면 적어 둔 시간도 링크에 싣지 않는다', () => {
  const decoded = decodeCompatInvite(encodeCompatInvite(person({ birthTimeUnknown: true })));
  assert.equal(decoded.birthTime, '');
  assert.equal(decoded.birthTimeUnknown, true);
});

test('share.js·숙요 궁합 초대가 만든 옛 값(성별 없음, c=lunar_leap)도 읽는다', () => {
  const decoded = decodeCompatInvite(legacyCp({ n: '민준', y: 1990, m: 11, d: 2, h: 23, mi: 5, c: 'lunar_leap' }));
  assert.deepEqual(decoded, {
    name: '민준', gender: '', birthDate: '1990-11-02', birthTime: '23:05',
    birthTimeUnknown: false, calendarType: 'lunar', isLeapMonth: true,
  });
});

test('생년월일이 없거나 틀리면 초대 값을 만들지 않는다', () => {
  assert.equal(encodeCompatInvite(person({ birthDate: '' })), null);
  assert.equal(encodeCompatInvite(person({ birthDate: '1994-13-07' })), null);
  assert.equal(buildCompatInviteUrl('https://code-destiny.com', person({ birthDate: '94-3-7' })), null);
});

test('모양이 틀린 값은 조용히 null 이다', () => {
  for (const bad of ['', '!!!', legacyCp({ y: 1990 }), legacyCp({ y: 1800, m: 1, d: 1 }), legacyCp([1, 2]), 'a'.repeat(601)]) {
    assert.equal(decodeCompatInvite(bad), null, bad.slice(0, 20));
  }
  const decoded = decodeCompatInvite(legacyCp({ y: 1990, m: 1, d: 1, h: 30, mi: 0, c: 'solar', g: 'x', n: 'x'.repeat(40) }));
  assert.equal(decoded.birthTime, '', '범위를 벗어난 시간은 버린다');
  assert.equal(decoded.gender, '');
  assert.equal(decoded.name.length, 20);
});

test('초대 링크는 고급 궁합 입력 화면으로 간다', () => {
  const url = new URL(buildCompatInviteUrl('https://code-destiny.com/', person()));
  assert.equal(url.origin + url.pathname, 'https://code-destiny.com/saju/compatibility/premium/');
  assert.deepEqual(decodeCompatInvite(url.searchParams.get('cp')), person());
  for (const appOrigin of ['capacitor://localhost', 'https://localhost', 'https://evil.example']) {
    assert.ok(buildCompatInviteUrl(appOrigin, person()).startsWith('https://code-destiny.com/'), `${appOrigin} 는 공개 주소로 바꾼다`);
  }
  assert.ok(buildCompatInviteUrl('https://abc.code-destiny.pages.dev', person()).startsWith('https://abc.code-destiny.pages.dev/'), '스테이징은 그대로');
  assert.ok(buildCompatInviteUrl('http://localhost:3000', person()).startsWith('http://localhost:3000/'), '로컬 개발 서버는 그대로');
});

function stubWindow(href) {
  const store = new Map();
  const replaced = [];
  globalThis.window = {
    location: { href },
    history: { state: null, replaceState: (_s, _t, next) => replaced.push(next) },
    sessionStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
  };
  return { store, replaced };
}

test('받는 화면은 주소창의 cp 를 지우고, 로그인 왕복 뒤 한 번 더 꺼낸 다음 비운다', () => {
  const cp = encodeCompatInvite(person());
  const { store, replaced } = stubWindow(`https://code-destiny.com/saju/compatibility/premium/?cp=${cp}&utm_source=kakao#form`);
  try {
    assert.deepEqual(takeReceivedCompatInvite(1000), person());
    assert.deepEqual(replaced, ['/saju/compatibility/premium/?utm_source=kakao#form'], '개인정보가 주소창에 남지 않는다');
    assert.ok(store.has(COMPAT_INVITE_STORAGE_KEY));

    window.location.href = 'https://code-destiny.com/saju/compatibility/premium/';
    assert.deepEqual(takeReceivedCompatInvite(2000), person(), '로그인 뒤 같은 탭에서 다시 채운다');
    assert.equal(store.has(COMPAT_INVITE_STORAGE_KEY), false, '꺼내면 지운다');
    assert.equal(takeReceivedCompatInvite(3000), null);
  } finally {
    delete globalThis.window;
  }
});

test('30분이 지난 보관값은 버린다', () => {
  const { store } = stubWindow('https://code-destiny.com/saju/compatibility/premium/');
  try {
    store.set(COMPAT_INVITE_STORAGE_KEY, JSON.stringify({ v: 1, savedAt: 0, cp: encodeCompatInvite(person()) }));
    assert.equal(takeReceivedCompatInvite(31 * 60 * 1000), null);
    assert.equal(store.has(COMPAT_INVITE_STORAGE_KEY), false);
  } finally {
    delete globalThis.window;
  }
});
