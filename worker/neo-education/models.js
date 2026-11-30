import { mongoose } from '../lib/db.js';
import { scopedModel } from '../lib/db-scope-connection.js';
import { toObjectId } from '../payments/db.js';

export const NEO_EDUCATION_COLLECTION = 'neo_education_orders';
export const neoEducationOrderId = /^ne-[a-f0-9]{32}$/;
export const neoEducationPaidStatuses = ['paid', 'success', 'fulfilled'];
const schema = new mongoose.Schema({ _id: String }, { collection: NEO_EDUCATION_COLLECTION, strict: false });
schema.index({ featureKey: 1, status: 1, updatedAt: 1 });
schema.index({ featureKey: 1, status: 1, 'delivery.availableAt': 1 });
schema.index({ userId: 1, featureKey: 1, createdAt: -1 });
schema.index({ userId: 1, 'consent.receiptId': 1, status: 1 });
// No TTL: confirmed purchases and results remain recoverable after sale closure.
export const NeoEducationOrder = scopedModel(mongoose.models.NeoEducationOrder || mongoose.model('NeoEducationOrder', schema));
export const neoEducationIdentity = (owner, id) => ({ _id: `${owner}:${id}`, userId: toObjectId(owner) });
