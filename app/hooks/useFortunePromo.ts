"use client";

import { useSyncExternalStore } from "react";
import { FREE_FORTUNE_PROMO_EXPIRES_AT, isFreeFortuneFeatureKey, isFreeFortunePromoActive } from "../../lib/payment/free-fortune-policy.mjs";

const expires = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT);
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;

function refresh() {
  clearTimeout(timer);
  for (const notify of listeners) notify();
  const remaining = expires - Date.now();
  if (remaining > 0) timer = setTimeout(refresh, Math.min(remaining, 2_147_483_647));
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  if (listeners.size === 1) {
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    refresh();
  }
  return () => {
    listeners.delete(notify);
    if (listeners.size === 0) {
      clearTimeout(timer);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    }
  };
}

// Static exports may be served for months. Render evergreen copy until the browser has a clock.
export function useFortunePromoActive(): boolean | null {
  return useSyncExternalStore(subscribe, () => isFreeFortunePromoActive(), () => null);
}

export function useFreeFortuneStatus(key: string | null | undefined): boolean | null {
  const active = useFortunePromoActive();
  if (active === null && isFreeFortuneFeatureKey(key, expires - 1) !== isFreeFortuneFeatureKey(key, expires)) return null;
  return isFreeFortuneFeatureKey(key, active ? expires - 1 : expires);
}

export function useFreeFortuneFeature(key: string | null | undefined) {
  return useFreeFortuneStatus(key) === true;
}
