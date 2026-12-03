import mongoose from 'mongoose';
import { scopedModel } from './db-scope-connection.js';

// A delivery outbox, not a payment ledger. The existing service record remains
// the sole authority for ownership, payment, checkpoints and completed content.
// Deterministic _id is unique even before optional query indexes are installed.
const schema = new mongoose.Schema({
  _id: String, service: String, recordId: String, userId: String,
  status: { type: String, enum: ['pending', 'completed', 'review_required', 'cancelled'], default: 'pending' },
  createdAt: Date, updatedAt: Date, expiresAt: Date, nextAttemptAt: Date,
  queuedUntil: Date, dispatchToken: String, leaseUntil: Date, leaseToken: String,
  firstSavedAt: Date, lastProgressAt: Date, completedAt: Date, lastViewedAt: Date,
  alertedAt: Date, alertedCode: String,
  code: String, stalls: { type: Number, default: 0 }, qualityStalls: Number,
  mail: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
}, { collection: 'ggul_delivery_jobs', versionKey: false });
// No TTL: a processing deadline must never erase an unresolved paid obligation.
schema.index({ status: 1, nextAttemptAt: 1 });
export const GgulDeliveryJob = scopedModel(mongoose.models.GgulDeliveryJob || mongoose.model('GgulDeliveryJob', schema));
