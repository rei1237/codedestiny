// FLOW_V2 STEP 4: 결제 직전 로그인 → 같은 상품 화면으로 복귀할 때 입력 초안을 잠깐 맡겨 두는 저장소.
// 순수 모듈이다(저장소·시계·난수를 주입받는다). 브라우저 바인딩은 app/_lib/login-resume-draft.ts.
// 🔴 URL 에는 무작위 토큰(`?lw=<token>`)만 싣는다. 이름·생년월일·질문은 저장소에만 두고, 30분 뒤 버린다.
// 🔴 쿼리 키는 `resume` 이 아니라 `lw` 다 — `resume` 은 app/consultations/story-start.ts resumeKeys·
//    InputLogin useRestoreInput 이 이미 쓴다.
// 저장은 sessionStorage + localStorage 두 벌(같은 TTL). 앱 WebView 가 커스텀탭 복귀 뒤 세션 저장소를
// 잃는 경우를 대비한 폴백이며, 꺼낼 때(take) 두 벌을 함께 지워 한 번만 쓰이게 한다.

export const LOGIN_RESUME_QUERY = 'lw';
export const LOGIN_RESUME_PREFIX = 'cd:flowv2:lw:';
export const LOGIN_RESUME_TTL_MS = 30 * 60 * 1000;
const TOKEN_BYTES = 16;
const TOKEN = /^[A-Za-z0-9_-]{22,64}$/;
const CATALOG_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const QUESTION_LIMIT = 1000;

export const isLoginResumeToken = (value) => typeof value === 'string' && TOKEN.test(value);

function base64url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** 복귀 경로. auth-return.js sanitizeAuthReturnPath·워커 sanitizeOAuthNextPath 를 통과하는 모양만 만든다. */
export function buildResumeNextPath(catalogId, token) {
  if (typeof catalogId !== 'string' || !CATALOG_ID.test(catalogId) || !isLoginResumeToken(token)) return null;
  return `/consultations/${catalogId}/?${LOGIN_RESUME_QUERY}=${token}`;
}

function person(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const key of ['name', 'birthDate', 'birthTime', 'calendarType', 'gender', 'profileId']) {
    if (typeof raw[key] === 'string') out[key] = raw[key].slice(0, 64);
  }
  if (typeof raw.timeUnknown === 'boolean') out.timeUnknown = raw.timeUnknown;
  return out;
}

function normalizeDraft(raw) {
  const draft = raw && typeof raw === 'object' ? raw : {};
  return {
    me: person(draft.me),
    partner: person(draft.partner),
    question: typeof draft.question === 'string' ? draft.question.slice(0, QUESTION_LIMIT) : '',
    cupId: typeof draft.cupId === 'string' ? draft.cupId.slice(0, 64) : '',
  };
}

/**
 * @param {{ storages: Array<Storage | null | undefined>, now?: () => number, randomBytes?: (n: number) => Uint8Array }} deps
 */
export function createLoginResumeDraftStore({ storages, now = () => Date.now(), randomBytes }) {
  const stores = (storages || []).filter(Boolean);
  const random = randomBytes || ((n) => globalThis.crypto.getRandomValues(new Uint8Array(n)));

  const purgeExpired = () => {
    const at = now();
    for (const store of stores) {
      try {
        const stale = [];
        for (let i = 0; i < store.length; i += 1) {
          const key = store.key(i);
          if (!key || !key.startsWith(LOGIN_RESUME_PREFIX)) continue;
          let savedAt = NaN;
          try { savedAt = Number(JSON.parse(store.getItem(key) || 'null')?.savedAt); } catch { /* 깨진 값도 버린다 */ }
          if (!Number.isFinite(savedAt) || at - savedAt > LOGIN_RESUME_TTL_MS || savedAt > at + 60_000) stale.push(key);
        }
        for (const key of stale) store.removeItem(key);
      } catch { /* 저장소가 막히면 건너뛴다 */ }
    }
  };

  /** 초안을 맡기고 불투명 토큰을 돌려준다. 어느 저장소에도 못 쓰면 null. */
  const save = (catalogId, payload) => {
    if (typeof catalogId !== 'string' || !CATALOG_ID.test(catalogId)) return null;
    purgeExpired();
    const token = base64url(random(TOKEN_BYTES));
    const record = JSON.stringify({
      v: 1, catalogId, depth: payload?.depth === 'deep' ? 'deep' : 'base',
      draft: normalizeDraft(payload?.draft), autoOpen: true, savedAt: now(),
    });
    let stored = false;
    for (const store of stores) {
      try { store.setItem(LOGIN_RESUME_PREFIX + token, record); stored = true; } catch { /* 다른 저장소로 */ }
    }
    return stored ? token : null;
  };

  /** 한 번만 꺼낸다. 만료·상품 불일치·손상이면 null(그 경우에도 두 벌을 지운다). */
  const take = (token, catalogId) => {
    if (!isLoginResumeToken(token)) { purgeExpired(); return null; }
    const key = LOGIN_RESUME_PREFIX + token;
    let found = null;
    for (const store of stores) {
      try {
        const raw = store.getItem(key);
        if (raw && !found) found = JSON.parse(raw);
      } catch { /* 손상 */ }
      try { store.removeItem(key); } catch { /* optional */ }
    }
    purgeExpired();
    if (!found || found.v !== 1 || found.catalogId !== catalogId) return null;
    const savedAt = Number(found.savedAt);
    const at = now();
    if (!Number.isFinite(savedAt) || at - savedAt > LOGIN_RESUME_TTL_MS || savedAt > at + 60_000) return null;
    return { depth: found.depth === 'deep' ? 'deep' : 'base', draft: normalizeDraft(found.draft), autoOpen: found.autoOpen === true };
  };

  return { save, take, purgeExpired };
}
