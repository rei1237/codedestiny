import { User } from '../lib/models.js';
import { deductLotsFIFO, normalizeLots } from '../lib/monthly-credit-lots.js';
import { paymentError } from './errors.js';

// Only inside the same Mongo transaction as the payment and ledger writes.
// No balance fallback: a missing event lot must never spend general credit.
function conflict() {
  return paymentError('MOONSTONE_IN_PROGRESS', '출석 이벤트 월정석 내역을 다시 확인해 주세요.');
}

async function readLots(tx, userId, now) {
  const user = await tx.findOne(User, { _id: userId }, { projection: { honeyEventLots: 1 } });
  if (!user) throw conflict();
  const { activeLots, activeBalance } = normalizeLots(user.honeyEventLots, now);
  if (activeLots.some(lot => !lot.lotId || !lot.expiresAt || !lot.grantedAt)) throw conflict();
  return { activeLots, activeBalance };
}

async function saveLots(tx, userId, lots) {
  const result = await tx.updateOne(User, { _id: userId }, { $set: { honeyEventLots: lots } });
  if (result.matchedCount !== 1) throw conflict();
}

export async function reserveEventLots(tx, userId, quantity) {
  const now = new Date();
  const { activeLots, activeBalance } = await readLots(tx, userId, now);
  const debit = deductLotsFIFO(activeLots, quantity, now);
  if (!debit.ok) return { ok: false, reason: 'INSUFFICIENT', balance: activeBalance };
  const originals = new Map(activeLots.map(lot => [lot.lotId, lot]));
  const eventAllocation = debit.allocation.map(({ lotId, taken }) => {
    const { amount, grantedAt, expiresAt } = originals.get(lotId);
    return { lotId, amount, grantedAt, expiresAt, taken };
  });
  await saveLots(tx, userId, debit.lots);
  return { ok: true, balance: debit.balance, eventAllocation };
}

export async function restoreEventLots(tx, spend) {
  const now = new Date();
  const allocation = spend.metadata?.eventAllocation;
  if (!Array.isArray(allocation) || allocation.reduce((sum, part) => sum + part.taken, 0) !== spend.amount)
    throw conflict();
  const { activeLots, activeBalance } = await readLots(tx, spend.userId, now);
  const byId = new Map(activeLots.map(lot => [lot.lotId, lot]));
  let restored = 0;
  for (const { lotId, amount, grantedAt, expiresAt, taken } of allocation) {
    const expiry = new Date(expiresAt);
    if (!lotId || !Number.isSafeInteger(amount) || !Number.isSafeInteger(taken) || taken < 1
      || !Number.isFinite(expiry.getTime()) || !Number.isFinite(new Date(grantedAt).getTime())) throw conflict();
    // An expired reservation is released once, without extending its lifetime.
    if (expiry <= now) continue;
    const lot = byId.get(lotId) ?? { lotId, amount, grantedAt: new Date(grantedAt), expiresAt: expiry, remaining: 0 };
    if (lot.amount !== amount || lot.expiresAt.getTime() !== expiry.getTime() || lot.remaining + taken > amount)
      throw conflict();
    lot.remaining += taken;
    restored += taken;
    byId.set(lotId, lot);
  }
  if (restored) await saveLots(tx, spend.userId, [...byId.values()]);
  return { added: true, beforeBalance: activeBalance, afterBalance: activeBalance + restored, expired: spend.amount - restored };
}
