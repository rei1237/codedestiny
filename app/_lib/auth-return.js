const AUTH_ROUTE_PREFIXES = ["/login", "/signup", "/auth/"];
const MAX_AUTH_RETURN_LENGTH = 1200;

/** @param {string | null | undefined} rawValue */
export function sanitizeAuthReturnPath(rawValue) {
  const raw = String(rawValue || "").trim();
  if (!raw || raw.length > MAX_AUTH_RETURN_LENGTH) return null;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\") || /[\u0000-\u001f\u007f]/.test(raw)) return null;

  try {
    const base = "https://code-destiny.invalid";
    const parsed = new URL(raw, base);
    if (parsed.origin !== base) return null;
    const normalized = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    if (AUTH_ROUTE_PREFIXES.some((prefix) => normalized === prefix || normalized.startsWith(prefix))) return null;
    return normalized;
  } catch {
    return null;
  }
}

/**
 * A PG return can reach login with the resumable order still in storage.
 * The checkout runtime runs once per document, so an SPA transition would
 * reuse the signed-out document that already tried to confirm this order.
 * This selects navigation only. The server still verifies order and owner.
 * @param {string | null | undefined} target
 */
export function isYeongnyangiCheckoutReturn(target) {
  const safe = sanitizeAuthReturnPath(target);
  if (!safe || !safe.startsWith("/checkout/?")) return false;
  const params = new URL(safe, "https://code-destiny.invalid").searchParams;
  /** @param {string} key */
  const single = key => params.getAll(key).length === 1 ? params.get(key) || "" : "";
  return single("portone_redirect") === "1"
    && /^yeongnyangi-[a-z0-9-]+$/.test(single("featureKey"))
    && /^[a-f0-9]{64}$/.test(single("requestId"))
    && Boolean(single("paymentId").trim());
}

/** @param {URLSearchParams} params */
export function resolveAuthReturnPath(params) {
  return sanitizeAuthReturnPath(params.get("returnTo"))
    || sanitizeAuthReturnPath(params.get("next"))
    || sanitizeAuthReturnPath(params.get("redirect"))
    || "/";
}
