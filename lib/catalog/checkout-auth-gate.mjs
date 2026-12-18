// FLOW_V2 STEP 4: 상품 화면 CTA 를 눌렀을 때 로그인 상태로 다음 행동을 고른다(순수 함수).
// 'proceed' = 기존 인계(startCheckout) / 'login' = 초안을 맡기고 로그인 시트 / 'retry' = 연결 문제 안내(시트 금지)
// / 'refresh' = 아직 판정 전이니 /api/auth/me 를 먼저 확인.
// 🔴 503·네트워크 실패(temporarilyOffline)와 error 는 로그아웃이 아니다(app/_lib/auth-store.ts refreshAuth 의
//    temporarilyOffline 처리). 그때 로그인 시트를 띄우면 로그인된 사람에게 다시 로그인을 요구하게 된다.
// 🔴 모르는 상태는 시트도 진행도 아닌 쪽으로 닫는다(fail-closed).

const LOGIN_STATUSES = new Set(['guest', 'expired']);
const RETRY_STATUSES = new Set(['temporarilyOffline', 'error']);
const PENDING_STATUSES = new Set(['unknown', 'authenticating', 'refreshing']);

/** @param {{ authReady?: boolean, isAuthenticated?: boolean, status?: string }} state */
export function decideCheckoutAuth(state) {
  const { authReady = false, isAuthenticated = false, status = 'unknown' } = state || {};
  if (authReady && isAuthenticated) return 'proceed';
  if (!authReady || PENDING_STATUSES.has(status)) return 'refresh';
  if (RETRY_STATUSES.has(status)) return 'retry';
  if (LOGIN_STATUSES.has(status)) return 'login';
  return 'retry';
}
