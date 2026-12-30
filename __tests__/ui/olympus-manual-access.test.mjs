import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreManualInput, unlockManualReading } from '../../app/olympus/manual-access.mjs';

function setup({ answers = [{ ok: true }], owned = false, signedIn = true } = {}) {
  const log = [];
  const store = {
    ensureLoaded: async (options) => { log.push(options); const next = answers.shift(); if (next instanceof Error) throw next; return next; },
    isUnlocked: (key) => key === 'olympus-fc' && owned,
  };
  let paid = 0;
  const run = (over = {}) => unlockManualReading({
    featureKey: 'olympus-fc', store, isSignedIn: async () => signedIn,
    checkout: async () => { paid += 1; return { ok: true }; }, ...over,
  });
  return { run, log, paid: () => paid };
}

test('a buyer opens Olympus again without checkout, using a fresh account-wide read', async () => {
  const h = setup({ owned: true });
  assert.deepEqual(await h.run(), { ok: true });
  assert.equal(h.paid(), 0);
  assert.equal(h.log[0].force, true);
  assert.equal(h.log[0].accountScope, true);
});

test('checkout never opens while ownership is unknown', async () => {
  for (const answer of [{ ok: false, status: 503 }, { ok: false, stale: true }, new Error('offline'), undefined]) {
    const h = setup({ answers: [answer] });
    assert.equal((await h.run()).code, 'OWNERSHIP_UNKNOWN');
    assert.equal(h.paid(), 0);
  }
  const h = setup();
  assert.equal((await h.run({ store: null })).code, 'OWNERSHIP_UNKNOWN');
  assert.equal(h.paid(), 0);
});

test('a skipped read asks for login, or is read again once the session is confirmed', async () => {
  const guest = setup({ answers: [{ ok: true, skipped: true }], signedIn: false });
  assert.equal((await guest.run()).code, 'AUTH_REQUIRED');
  assert.equal(guest.paid(), 0);
  const cookieOnly = setup({ answers: [{ ok: true, skipped: true }, { ok: true }], owned: true });
  assert.deepEqual(await cookieOnly.run(), { ok: true });
  assert.equal(cookieOnly.log[1].authenticated, true);
  const stillSkipped = setup({ answers: [{ ok: true, skipped: true }, { ok: true, skipped: true }] });
  assert.equal((await stillSkipped.run()).code, 'OWNERSHIP_UNKNOWN');
});

test('a signed-in visitor who does not own it goes to the existing checkout once', async () => {
  const h = setup();
  assert.deepEqual(await h.run(), { ok: true });
  assert.equal(h.paid(), 1);
});

test('only a calculable input is restored after a mobile checkout', () => {
  assert.deepEqual(restoreManualInput({ name: '연이', date: '1990-05-15', time: '12:00' }), { name: '연이', date: '1990-05-15', time: '12:00' });
  assert.equal(restoreManualInput({ date: '1990-05-15', time: 'x' }).time, '');
  for (const bad of [null, 'x', {}, { date: '90-5-1' }]) assert.equal(restoreManualInput(bad), null);
});
