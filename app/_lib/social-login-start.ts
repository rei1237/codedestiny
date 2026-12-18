'use client';

// 소셜 로그인 시작 — 로그인 화면(AuthShell)과 결제 직전 로그인 시트(LoginSheet)가 함께 쓴다.
// 🔴 앱(Capacitor)에서는 네이티브 브릿지(CodeDestinyNative.openAuth → 커스텀탭)를 절대 URL 이동보다
//    먼저 시도해야 한다. 순서가 바뀌면 앱 사용자가 외부 Chrome 으로 튕겨 나간다
//    (scripts/verify-app-no-portone.mjs [2-e] 가 이 파일의 순서를 검사한다).
import { sanitizeAuthReturnPath } from './auth-return';

export type SocialProvider = 'google' | 'naver' | 'kakao' | 'apple';
export type SocialFlow = 'login' | 'signup';

type NativeOpenAuth = (input: { provider: SocialProvider; nextPath?: string; flow?: SocialFlow }) => Promise<{ ok?: boolean; code?: string; message?: string }>;

/** 웹 OAuth 시작 주소. 현재 주소의 추천 키(ref·rs·via)는 그대로 넘긴다. */
export function buildSocialStartUrl(apiBase: string, provider: SocialProvider, flow: SocialFlow, nextPath: string, search = '') {
  const params = new URLSearchParams({ flow, next: nextPath });
  const current = new URLSearchParams(search);
  for (const key of ['ref', 'rs', 'via']) { const value = current.get(key); if (value) params.set(key, value); }
  return `${apiBase}/api/auth/oauth/${provider}/start?${params.toString()}`;
}

export function startSocialLogin(input: {
  provider: SocialProvider;
  flow: SocialFlow;
  nextPath: string;
  apiBase: string;
  /** 브릿지가 커스텀탭을 못 열어 웹 시작 주소로 넘기기 직전(잠금 해제용). */
  onRelease: () => void;
  /** 네이티브 시작 실패. network 는 브릿지 호출 자체가 throw 한 경우. */
  onError: (reason: 'unavailable' | 'network', message?: string) => void;
}) {
  const nextPath = sanitizeAuthReturnPath(input.nextPath) || '/';
  const webStartUrl = buildSocialStartUrl(input.apiBase, input.provider, input.flow, nextPath, window.location.search);
  const native = (window as unknown as { CodeDestinyNative?: { openAuth?: NativeOpenAuth } }).CodeDestinyNative;
  if (input.provider !== 'apple' && typeof native?.openAuth === 'function') {
    void native.openAuth({ provider: input.provider, nextPath, flow: input.flow }).then((result) => {
      if (result?.ok !== false) return;
      // 커스텀탭 플러그인이 없다고 여기서 멈추면 앱에서 소셜 로그인이 통째로 막힌다.
      // 이 이동은 네이티브가 마지막에 받아 준다 — CodeDestinyNavigationPlugin.shouldOverrideLoad
      // 이 /api/auth/oauth/ 최상위 이동을 잡아 appRedirect 를 붙인 커스텀탭으로 대신 연다.
      // 커스텀탭을 못 열면 웹 시작 URL 로 넘긴다. 🔴 넘기기 전에 잠금을 푼다 —
      // 네이티브 네비게이션 가드가 이 이동을 막으면 화면은 그대로인데 버튼만 영영 잠긴다.
      if (result?.code === 'NATIVE_BROWSER_UNAVAILABLE') { input.onRelease(); window.location.assign(webStartUrl); return; }
      input.onError('unavailable', result.message);
    }).catch(() => { input.onError('network'); });
    return;
  }
  window.location.assign(webStartUrl);
}
