import { exchangeHoneyBundles, honeyExchangeCatalog } from '../../worker/lib/honey-exchange.js';
import { createHoneyExchangeFixture } from '../../scripts/fixtures/mock-honey-exchange.mjs';
import { sumActiveBalance } from '../../worker/lib/monthly-credit-lots.js';

const owner = '0123456789abcdef01234567';
const exchange = (fixture, bundles, requestId = 'first-request') => exchangeHoneyBundles(owner, { bundles, requestId }, fixture.store);

test.each([[6, 1, 0, 100], [13, 2, 1, 200]])('exchanges %i drops atomically including a legacy stone balance', async (balance, bundles, remaining, granted) => {
  const fixture = createHoneyExchangeFixture(balance, 37);
  const receipt = await exchange(fixture, bundles);
  expect(receipt).toMatchObject({ granted, honeyBalance: remaining, stoneBalance: granted + 37 });
  const data = fixture.state();
  expect(data.spends).toHaveLength(1);
  expect(data.grants[0]).toMatchObject({ sourceId: data.spends[0]._id, amount: granted, reason: '꿀방울 교환' });
  const lots = data.profileSubscription.membershipCreditLots;
  const lot = lots.find(row => row.lotId === data.grants[0].sourceId);
  expect(+lot.expiresAt - +lot.grantedAt).toBe(honeyExchangeCatalog().ttlMs);
  expect(sumActiveBalance(lots, +lot.expiresAt)).toBe(0);
});

test('concurrent retries and a lost response settle once, even after spending the remaining honey', async () => {
  const f = createHoneyExchangeFixture(12);
  const first = await Promise.all([exchange(f, 1), exchange(f, 1)]);
  expect(first.map(r => r.replayed).sort()).toEqual([false, true]);
  await exchange(f, 1, 'other-request');
  expect(await exchange(f, 1)).toMatchObject({ replayed: true, honeyBalance: 0, stoneBalance: 200 });
  await expect(exchange(f, 2)).rejects.toThrow('다른 수량');
  expect(f.state().grants).toHaveLength(2);
});

test('two separate requests cannot overspend, and insufficient or invalid amounts leave both wallets intact', async () => {
  const f = createHoneyExchangeFixture(5);
  const original = f.state();
  for (const bundles of [1, 0, -1, 1.5, '1', Number.MAX_SAFE_INTEGER]) await expect(exchange(f, bundles)).rejects.toThrow();
  expect(f.state()).toEqual(original);
  const last = createHoneyExchangeFixture(6);
  const attempts = await Promise.allSettled([exchange(last, 1), exchange(last, 1, 'second-request')]);
  expect(attempts.filter(r => r.status === 'fulfilled')).toHaveLength(1);
  expect(last.state().balance).toBe(0);
});

test('failure writing the final grant ledger rolls back the debit, credit and receipt', async () => {
  const f = createHoneyExchangeFixture(6);
  const original = f.state();
  const insert = f.store.creditLedgers.insertOne;
  f.store.creditLedgers.insertOne = async () => { throw Error('simulated failure'); };
  await expect(exchange(f, 1)).rejects.toThrow('simulated failure');
  expect(f.state()).toEqual(original);
  f.store.creditLedgers.insertOne = insert;
  expect((await exchange(f, 1)).granted).toBe(100);
});

test('catalog prices, full stone cost and discount example agree', () => {
  const policy = honeyExchangeCatalog();
  expect(policy).toMatchObject({ drops:6, stones:100, discountKRW:1000 });
  expect(policy.consultations.length).toBeGreaterThan(0);
  for (const item of policy.consultations) {
    expect(item.price).toBeGreaterThanOrEqual(policy.minimumPrice);
    expect(item.price / item.stoneCost * policy.stones).toBe(policy.discountKRW);
  }
});
