'use client';

// FLOW_V2 STEP 4 결제 직전 로그인 초안 — 브라우저 바인딩. 규칙·형식의 정본은 lib/catalog/login-resume-draft.mjs.
// sessionStorage + localStorage(같은 30분 TTL) 두 벌에 두고, 복귀한 상품 화면이 한 번만 꺼낸다.
import {
  buildResumeNextPath,
  createLoginResumeDraftStore,
  isLoginResumeToken,
  LOGIN_RESUME_QUERY,
  LOGIN_RESUME_TTL_MS,
  type LoginResumePayload,
  type LoginResumeStorage,
} from '@/lib/catalog/login-resume-draft';

export { buildResumeNextPath, createLoginResumeDraftStore, isLoginResumeToken, LOGIN_RESUME_QUERY, LOGIN_RESUME_TTL_MS };
export type { LoginResumePayload };

function storage(kind: 'sessionStorage' | 'localStorage'): LoginResumeStorage | null {
  try { return window[kind]; } catch { return null; }
}

function browserStore() {
  return createLoginResumeDraftStore({ storages: [storage('sessionStorage'), storage('localStorage')] });
}

export function saveLoginResumeDraft(catalogId: string, payload: Pick<LoginResumePayload, 'depth' | 'draft'>) {
  if (typeof window === 'undefined') return null;
  return browserStore().save(catalogId, payload);
}

export function takeLoginResumeDraft(token: string | null | undefined, catalogId: string) {
  if (typeof window === 'undefined') return null;
  return browserStore().take(token, catalogId);
}
