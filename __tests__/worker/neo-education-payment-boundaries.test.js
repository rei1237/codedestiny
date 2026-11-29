/** @jest-environment node */
import { jest } from '@jest/globals';
let handlePaymentsContext, handleBillingRoutes;
const owner = '64b000000000000000000001';
const withDb = jest.fn(async () => { throw new Error('GENERIC_DEBIT_MUST_NOT_RUN'); });
beforeAll(async () => {
  const registry = await import('../../worker/lib/billing-feature-registry.js');
  const auth = await import('../../worker/lib/auth.js');
  const security = await import('../../worker/lib/security/index.js');
  jest.unstable_mockModule('../../worker/lib/billing-feature-registry.js', () => ({ ...registry,
    // Simulate future sale activation: the dedicated-order boundary must still hold.
    assertFeatureEnabled: () => ({ ok: true }),
  }));
  jest.unstable_mockModule('../../worker/lib/auth.js', () => ({ ...auth,
    resolvePaidRouteAuth: async () => ({ userId: owner }), getOptionalUserFromRequest: async () => ({ userId: owner }),
  }));
  jest.unstable_mockModule('../../worker/lib/security/index.js', () => ({ ...security,
    enforceSensitiveEndpointSecurity: async () => ({ ok: true }),
  }));
  ({ handlePaymentsContext } = await import('../../worker/payments/index.js'));
  ({ handleBillingRoutes } = await import('../../worker/routes/billing.js'));
});
beforeEach(() => withDb.mockClear());
const request = (prefix, route, extra = {}) => new Request(`https://code-destiny.com/api/${prefix}/${route}`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ featureKey: 'neo-education-career', requestId: 'ne-' + 'a'.repeat(32), ...extra }),
});

test.each(['coin-gate/moonstone', 'coin-gate/pass-check', 'moonstone/spend'])(
  'future sale activation cannot debit from generic payments/%s', async route => {
    const response = await handlePaymentsContext(request('payments', route), {}, { withDb });
    expect(response.status).toBe(400);
    expect((await response.json()).code).toBe('INVALID_REQUEST');
    expect(withDb).not.toHaveBeenCalled();
  },
);

test.each(['coin-gate', 'coin-gate/deferred/register', 'coin-gate/deferred/apply'])(
  'generic billing/%s cannot consume or finalize a neo education order', async route => {
    const response = await handleBillingRoutes(request('billing', route), {});
    expect(response.status).toBe(409);
    const body = await response.json();
    expect(body.error?.code || body.code).toBe('DEDICATED_ORDER_REQUIRED');
  },
);
