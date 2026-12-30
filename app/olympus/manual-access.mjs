/**
 * 올림푸스 직접 입력의 이용 확인. 무료 기간에는 부르지 않는다(화면이 바로 계산한다).
 *
 * 🔴 결제창보다 보유 확인이 먼저다. 이 상품은 계정 단위로 한 번만 사면 되는데 서버는 같은 상품의
 * 새 주문을 막지 않으므로, 보유 여부를 모르는 채 결제창을 열면 이미 산 사람이 다시 결제한다.
 *
 * @param {{
 *   featureKey: string,
 *   store: null | { ensureLoaded: (options: Record<string, unknown>) => Promise<unknown>, isUnlocked: (key: string) => boolean },
 *   isSignedIn: () => Promise<boolean>,
 *   checkout: () => Promise<{ ok: boolean, code?: string, message?: string }>,
 * }} deps
 * @returns {Promise<{ ok: boolean, code?: string, message?: string }>}
 */
export async function unlockManualReading({ featureKey, store, isSignedIn, checkout }) {
  const unknown = { ok: false, code: 'OWNERSHIP_UNKNOWN' };
  if (!store) return unknown;
  // force: 60초 캐시로 "없음"을 읽으면 방금 산 사람에게 결제창이 다시 뜬다.
  const load = (options = {}) => store
    .ensureLoaded({ accountScope: true, force: true, reason: 'olympus-manual', ...options })
    .catch(() => null);
  let asked = /** @type {{ ok?: boolean, skipped?: boolean } | null} */ (await load());
  if (asked?.skipped) {
    // 브라우저에 로그인 흔적이 없어 묻지 않은 경우. "없음"이 아니라 "아직 모름"이다.
    if (!await isSignedIn().catch(() => false)) return { ok: false, code: 'AUTH_REQUIRED' };
    asked = /** @type {{ ok?: boolean, skipped?: boolean } | null} */ (await load({ authenticated: true }));
  }
  if (!asked?.ok || asked.skipped) return unknown;
  if (store.isUnlocked(featureKey)) return { ok: true };
  return checkout();
}

/** 결제하고 돌아온 화면이 되살린 입력값. 계산할 수 없는 값이면 null. */
export function restoreManualInput(value) {
  if (!value || typeof value !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(String(value.date))) return null;
  const time = /^\d{2}:\d{2}$/.test(String(value.time)) ? value.time : '';
  return { name: String(value.name || '').slice(0, 40), date: value.date, time };
}
