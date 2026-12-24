'use client';

import { useEffect, useState } from 'react';
import { authFetch } from '@/app/_lib/auth-client';
import { getApiUrl } from '@/app/_lib/api-config';
import type { ServerFeaturePricing } from '@/lib/payment/server-feature-pricing';
import { eventMoonstonesFor, type EventMoonstones } from '../consultations/[slug]/_flow-v2/payment-sheet-state';

// Read-only. Never merge these credits into the ordinary subscription snapshot.
export function useEventMoonstones(pricing: ServerFeaturePricing | null, owner: string, enabled: boolean) {
  const [state, setState] = useState<{ key: string; stones: EventMoonstones | null } | null>(null);
  const featureKey = pricing?.featureKey;
  const key = enabled && owner && pricing && !pricing.monthlyExcluded && pricing.monthlyCreditMultiplier === 1
    ? [owner, featureKey, pricing.amountKRW, pricing.membershipCreditCost].join(':') : '';
  useEffect(() => {
    setState(null);
    if (!key || !pricing) return;
    const controller = new AbortController();
    const signal = controller.signal;
    void Promise.all([
      fetch(getApiUrl('/api/honey/catalog'), { cache: 'no-store', signal }),
      authFetch(getApiUrl('/api/honey/attendance'), { credentials: 'include', cache: 'no-store', signal }),
    ]).then(async ([catalog, wallet]) => {
      if (!catalog.ok || !wallet.ok) throw new Error('HONEY_DISCOUNT_UNAVAILABLE');
      const [rules, balance] = await Promise.all([catalog.json(), wallet.json()]);
      const stones = eventMoonstonesFor({
        pricing,
        wallet: balance, exchange: rules.exchange,
      });
      if (!signal.aborted) setState({ key, stones });
    }).catch(() => { if (!signal.aborted) setState({ key, stones: null }); });
    return () => controller.abort();
  }, [key, pricing]);
  return key && state?.key === key ? state.stones : null;
}
