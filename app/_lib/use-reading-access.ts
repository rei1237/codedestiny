"use client";

import { useCallback } from "react";
import { useCoinGate } from "@/app/hooks/useCoinGate";
import { useFreeFortuneFeature } from "@/app/hooks/useFortunePromo";
import type { PaidResumeDescriptor } from "@/app/hooks/usePaidResume";
import { useServerPrice } from "@/app/hooks/useServerPrice";
import { isFreeFortuneFeatureKey } from "@/lib/payment/free-fortune-policy.mjs";
import { resolveServerFeaturePricing } from "@/lib/payment/server-feature-pricing";
import { hasFreeReadingSession } from "./free-reading-access";

type ReadingAccess =
  | { ok: true; receipt: { requestId: string; accessMethod?: string } | null; chargedCoins: number }
  | { ok: false; code: string; message?: string };

type ReadingStart = {
  reason: string;
  resume?: () => PaidResumeDescriptor | undefined;
  guest?: boolean;
};

/** A new calculation can be public, or use the existing checkout and its resume descriptor. */
export function useReadingAccess(featureKey: string) {
  const free = useFreeFortuneFeature(featureKey);
  const { label } = useServerPrice({ featureKey });
  const { ensurePaidAccess } = useCoinGate();
  const start = useCallback(async ({ reason, resume, guest = false }: ReadingStart): Promise<ReadingAccess> => {
    if (isFreeFortuneFeatureKey(featureKey)) {
      const signedIn = guest || await hasFreeReadingSession().catch(() => false);
      if (!signedIn) return { ok: false, code: "AUTH_REQUIRED" };
      if (isFreeFortuneFeatureKey(featureKey)) return { ok: true, receipt: null, chargedCoins: 0 };
      return { ok: false, code: "PRICE_CHANGED" };
    }
    // A click on a stale free button must not open checkout just because the clock advanced.
    if (free) return { ok: false, code: "PRICE_CHANGED" };
    const price = resolveServerFeaturePricing({ featureKey });
    if (!price) return { ok: false, code: "PRICE_UNAVAILABLE" };
    const requestId = `${featureKey}:${crypto.randomUUID()}`;
    let proofId = requestId;
    const result = await ensurePaidAccess({
      featureKey, requestId, reason, cost: price.cost, coinPrice: price.cost, amountKRW: price.amountKRW, resume: resume?.(),
      onPaid(context) {
        // A returned card payment carries the original merchant ID used by the archive's server proof.
        if (context.accessType === "redirect_receipt" && context.transactionId) proofId = context.transactionId;
      },
    });
    if (!result.ok) return { ok: false, code: result.code, message: result.message };
    if (result.code === "PUBLIC_READING") return { ok: true, receipt: null, chargedCoins: 0 };
    return { ok: true, chargedCoins: result.chargedCoins, receipt: { requestId: proofId, ...(result.code === "PASS_FREE" ? { accessMethod: "pass" } : {}) } };
  }, [featureKey, free, ensurePaidAccess]);
  return { free, label, start };
}
