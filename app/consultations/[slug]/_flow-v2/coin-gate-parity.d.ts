export type CoinGateParityTextKey = 'paymentInProgress' | 'loginRequired' | 'paymentComplete' | 'singlePaymentRequired' | 'temporarilyUnavailable' | 'generatingResult';
export const COIN_GATE_PARITY_TEXT: Readonly<Record<string, Record<CoinGateParityTextKey, string>>>;
export function coinGateParityText(locale: string, key: CoinGateParityTextKey): string;
export const TRANSIENT_BILLING_CODES: readonly string[];
export const AUTH_HYDRATE_TIMEOUT_MS: number;
export function isDefinitelySignedOut(auth: { authReady?: boolean; isAuthenticated?: boolean; status?: string } | null | undefined, hasSessionHint: boolean): boolean;
export type GateFailureInput = { status?: number; message?: string; error?: { code?: string; message?: string } | null } | null | undefined;
export function normalizeGateFailure(result: GateFailureInput, locale: string): { ok: false; code: string; message: string; loginRequired: boolean };
export function classifyGateSuccess(data: unknown, requestId: string, locale: string): {
  ok: true; code: 'PASS_FREE' | 'MOONLIGHT_STONE' | 'OK'; message: string;
  pass: boolean; monthly: boolean; alreadyGranted: boolean; transactionId: string; welcome: boolean; welcomeId: string;
};
export function paidWelcomeKey(requestId: string, pathname: string): string;
