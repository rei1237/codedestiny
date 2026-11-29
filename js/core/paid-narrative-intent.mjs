// A paid gate can open only after the server confirms its exact input is saved.
// Both preparation and generation must use the same requestId and body snapshot.
export async function preparePaidNarrativeIntent(featureKey, body, { headers = {}, baseUrl = '', fetcher = globalThis.fetch } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetcher(String(baseUrl || '').replace(/\/+$/, '') + '/api/paid-narrative/intent?featureKey=' + encodeURIComponent(featureKey), {
      method: 'POST', credentials: 'include', cache: 'no-store', signal: controller.signal,
      headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.ok !== true || (result.registered !== true && result.reason !== 'EXECUTION_EXISTS')) {
      throw Object.assign(new Error('상담 입력을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.'), { code: result.reason || 'INTENT_STORAGE_UNAVAILABLE' });
    }
    return result;
  } finally { clearTimeout(timeout); }
}
