export type CheckoutAuthDecision = 'proceed' | 'login' | 'retry' | 'refresh';
export function decideCheckoutAuth(state: { authReady?: boolean; isAuthenticated?: boolean; status?: string } | null | undefined): CheckoutAuthDecision;
