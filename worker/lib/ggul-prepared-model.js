import mongoose from 'mongoose';
import { scopedModel } from './db-scope-connection.js';

// Immutable pre-checkout input. No TTL: a delayed payment confirmation must not
// lose the only copy of the paid request. It is not a payment or result ledger.
const schema = new mongoose.Schema({
  _id: String, service: String, userId: String, featureKey: String, requestId: String,
  inputHash: String, body: mongoose.Schema.Types.Mixed, locale: String, unpaidAttempts: { type: Number, default: 0 },
  state: { type: String, enum: ['awaiting_payment', 'admitted', 'review_required'], default: 'awaiting_payment' },
  createdAt: Date, updatedAt: Date, nextAttemptAt: Date, queuedUntil: Date, dispatchToken: String,
  leaseUntil: Date, leaseToken: String, code: String, admittedAt: Date, resultRecordId: String, paidConfirmedAt: Date, alertPending: Boolean, alertedAt: Date,
}, { collection: 'ggul_prepared_deliveries', versionKey: false });
schema.index({ state: 1, nextAttemptAt: 1 });
export const GgulPreparedDelivery = scopedModel(mongoose.models.GgulPreparedDelivery || mongoose.model('GgulPreparedDelivery', schema));
