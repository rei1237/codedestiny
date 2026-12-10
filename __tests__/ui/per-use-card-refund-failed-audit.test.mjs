import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyLedgers, hasPgRef } from '../../scripts/admin/audit-per-use-card-refund-failed.mjs';

const PID = '64b000000000000000000001';
const ledger = (over = {}) => ({ _id: 'l1', userId: 'owner', featureKey: 'heukwol-warning-consultation', status: 'failed',
  refundStatus: 'refund_failed', sourceTransactionId: PID, paymentRef: { impUid: '', merchantUid: '', paymentId: '' },
  createdAt: new Date('2026-11-20T16:00:00Z'), ...over });
const payment = (over = {}) => ({ _id: PID, userId: 'owner', status: 'paid', paymentAmount: 9900, ...over });

test('refund-stuck card ledger without a PG reference counts while the Payment is still paid', () => {
  const { report, ids } = classifyLedgers({ ledgers: [ledger()], payments: [payment()] });
  assert.equal(report.heukwol.stuckStillPaid.count, 1);
  assert.equal(report.heukwol.stuckStillPaid.amountKRW, 9900);
  assert.deepEqual(report.heukwol.stuckStillPaid.byMonth, { '2026-11': 1 });
  assert.deepEqual(ids.stuckStillPaid, ['l1']);
  assert.ok(!JSON.stringify(report).includes('owner'));
});

test('a referenced ledger, another owner, or a cancelled Payment is not counted as stuck-paid', () => {
  assert.equal(hasPgRef(ledger({ paymentRef: { merchantUid: 'cd-1' } })), true);
  const ref = classifyLedgers({ ledgers: [ledger({ paymentRef: { merchantUid: 'cd-1' } })], payments: [payment()] });
  assert.equal(ref.report.heukwol.cardFundedMissingRef, 0);
  const other = classifyLedgers({ ledgers: [ledger()], payments: [payment({ userId: 'someone' })] });
  assert.equal(other.report.heukwol.stuckStillPaid.count, 0);
  const closed = classifyLedgers({ ledgers: [ledger()], payments: [payment({ status: 'cancelled' })] });
  assert.equal(closed.report.heukwol.stuckPaymentClosed.count, 1);
  assert.equal(closed.report.heukwol.stuckStillPaid.count, 0);
});

test('pending card ledgers without a reference are at risk', () => {
  const { report } = classifyLedgers({ ledgers: [ledger({ featureKey: 'ziwei-deep-pdf', status: 'pending', refundStatus: 'none' })],
    payments: [payment()] });
  assert.equal(report['ziwei-deep-report'].inProgressAtRisk.count, 1);
});
