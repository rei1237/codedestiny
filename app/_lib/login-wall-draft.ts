import {
  clearFeatureSessionDraft,
  readFeatureSessionDraft,
  writeFeatureSessionDraft,
} from "./feature-session-draft";

/**
 * 로그인 벽 왕복 동안만 입력을 지킨다(2026-12-07 서비스 완성 Phase 3).
 *
 * 비로그인으로 유료 상담을 제출하면 서버가 로그인을 요구한다. 그때 입력이 사라지면 로그인하고
 * 돌아온 사람이 처음부터 다시 적어야 했다(꿀꿀 5개 모두 실측). 제출 직전에 이 탭의 sessionStorage
 * 에만 입력을 맡기고, 같은 주소로 돌아와 마운트될 때 되살린다. 결과·결제 증빙·이용권 판정은 담지 않는다.
 * 로그인 전에는 계정 id 가 없으므로 profileId 는 고정 값이고, 범위는 기능 키 + 이 탭 + 이 경로다.
 */
const LOGIN_WALL_PROFILE = "login-wall";
const LOGIN_WALL_MAX_AGE_MS = 60 * 60 * 1000;
const LOGIN_REDIRECT_DELAY_MS = 900;

function scope(featureKey: string) {
  return { featureKey, profileId: LOGIN_WALL_PROFILE, route: window.location.pathname || "/" };
}

export function keepLoginWallDraft<T>(featureKey: string, value: T) {
  if (typeof window === "undefined") return false;
  return writeFeatureSessionDraft(scope(featureKey), value);
}

/** 1시간 안에 같은 탭·같은 주소에서 맡긴 입력만 돌려준다. 오래된 것은 지운다. */
export function takeLoginWallDraft<T>(featureKey: string): T | null {
  if (typeof window === "undefined") return null;
  const draft = readFeatureSessionDraft<T>(scope(featureKey));
  if (!draft) return null;
  if (Date.now() - draft.savedAt > LOGIN_WALL_MAX_AGE_MS) {
    clearFeatureSessionDraft(scope(featureKey));
    return null;
  }
  return draft.value;
}

export function clearLoginWallDraft(featureKey: string) {
  if (typeof window === "undefined") return false;
  return clearFeatureSessionDraft(scope(featureKey));
}

/** 로그인 뒤 지금 주소로 돌아오게 한다(app/_lib/auth-return.js 가 next·returnTo 를 읽는다). */
export function loginHrefForCurrentPage() {
  const next = `${window.location.pathname}${window.location.search}`;
  return `/login/?${new URLSearchParams({ next, returnTo: next })}`;
}

/** 입력을 맡기고, 로그인이 필요하다는 안내를 잠깐 보인 뒤 로그인 화면으로 보낸다. */
export function goToLoginKeepingDraft<T>(featureKey: string, value: T, delayMs = LOGIN_REDIRECT_DELAY_MS) {
  if (typeof window === "undefined") return;
  keepLoginWallDraft(featureKey, value);
  const href = loginHrefForCurrentPage();
  window.setTimeout(() => window.location.assign(href), Math.max(0, delayMs));
}

/** 되살린 입력을 들고 제출하던 자리로 데려간다(로그인 뒤 같은 자리). 첫 그림이 자리 잡은 뒤 한 번만 움직인다. */
export function revealLoginWallResume(selector: string, delayMs = 450) {
  if (typeof window === "undefined") return;
  window.setTimeout(() => document.querySelector(selector)?.scrollIntoView({ block: "center" }), Math.max(0, delayMs));
}

/**
 * 저장본에서 base 와 같은 모양(같은 키 · 같은 원시 타입, 중첩 객체는 재귀, 배열은 원시값 배열만)만 골라 덮는다.
 * 모양이 다른 값은 버린다 — 손상되거나 옛 버전인 저장본이 폼 상태를 깨지 않게.
 */
export function mergeDraftShape<T>(base: T, kept: unknown): T {
  if (!kept || typeof kept !== "object" || Array.isArray(kept) || !base || typeof base !== "object") return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(base as Record<string, unknown>)) {
    const next = (kept as Record<string, unknown>)[key];
    if (next === undefined || next === null) continue;
    if (Array.isArray(value)) {
      if (Array.isArray(next) && next.every((item) => ["string", "number", "boolean"].includes(typeof item))) out[key] = next;
    } else if (value && typeof value === "object") out[key] = mergeDraftShape(value, next);
    else if (value !== null && typeof next === typeof value) out[key] = next;
  }
  return out as T;
}
