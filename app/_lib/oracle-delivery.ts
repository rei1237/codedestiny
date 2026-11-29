export type OracleDeliveryResponse = {
  ok?: boolean; status?: string; saved?: boolean; retryable?: boolean; reviewRequired?: boolean; busy?: boolean;
  resultId?: string; code?: string; reason?: string; completedParts?: string[]; totalParts?: number;
  sections?: { key: string; title: string; body: string }[];
  resumeInputs?: Record<string, unknown>; consultation?: unknown;
  reading?: unknown; deliverySections?: { key: string; title: string; body: string }[];
};

// A paid love or mindscan body whose cards are not a held server draw is refused before any payment lookup
// (worker/lib/paid-tarot-draw.js). The paid requestId stays valid, so the client asks for a redraw under it.
export const TAROT_REDRAW_REASONS = ['TAROT_DRAW_REQUIRED', 'TAROT_CARDS_FORGED', 'TAROT_DRAW_OWNER_MISMATCH'];
export const needsTarotRedraw = (data?: { reason?: string } | null) => Boolean(data && TAROT_REDRAW_REASONS.includes(String(data.reason || '')));

// Before checkout, send the exact first POST body through the same authFetch (its locale rewrite included) so
// the server keeps it as a payment intent (worker/lib/paid-narrative-intent.js): a page that dies after payment
// still leaves the server its input. A timeout or rejected save must not open checkout.
export async function registerPaidNarrativeIntent(featureKey: string, body: Record<string, unknown>): Promise<{ alreadyPaid: boolean }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const { authFetch } = await import('./auth-client');
    const response = await authFetch(`/api/paid-narrative/intent?featureKey=${encodeURIComponent(featureKey)}`, {
      method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    const data = await response.json();
    if (response.status !== 200 || data?.ok !== true || (data.registered !== true && data.reason !== 'EXECUTION_EXISTS')) {
      throw Object.assign(new Error('상담 내용을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.'), { code: data?.reason || 'INTENT_STORAGE_UNAVAILABLE' });
    }
    return { alreadyPaid: data.alreadyPaid === true };
  } catch (error) {
    throw Object.assign(new Error('상담 내용을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.'), { code: (error as { code?: string })?.code || 'INTENT_STORAGE_UNAVAILABLE' });
  } finally { clearTimeout(timer); }
}

// Each request saves one bounded part; transport retries keep the same identity.
export async function continueOracleDelivery({ body, fetcher, active, progress, endpoint = '/api/tarot/oracle-consultation', pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms)) }: {
  body: Record<string, unknown>; fetcher: (url: string, init: RequestInit) => Promise<Response>;
  active: () => boolean; progress: (data: OracleDeliveryResponse) => void; pause?: (ms: number) => Promise<void>; endpoint?: string;
}) {
  let pending = body, failures = 0;
  for (let wave = 0; wave < 40 && active(); wave += 1) {
    try {
      const response = await fetcher(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pending),
      });
      const data: OracleDeliveryResponse = await response.json();
      if (!active()) return null;
      progress(data);
      if (response.status === 200 && data.ok && data.saved && data.status === 'completed' && (data.consultation || data.reading)) return data;
      if (data.resultId) pending = { resumeResultId: data.resultId };
      if (response.status === 202 && data.ok) {
        failures = 0;
        if (data.retryable === false) return data;
        await pause(data.busy ? 5000 : 1000);
        continue;
      }
      if (data.retryable === false || response.status < 500 || ++failures >= 3) return data;
    } catch {
      if (!active()) return null;
      if (++failures >= 3) return { ok: false, retryable: true, reason: 'NETWORK_UNAVAILABLE' };
    }
    await pause(2000);
  }
  return active() ? { ok: false, retryable: true, reason: 'RESUME_REQUIRED' } : null;
}
