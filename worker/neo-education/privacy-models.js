import { mongoose } from '../lib/db.js';
import { scopedModel } from '../lib/db-scope-connection.js';

// Proofs are written only by consent-issue.js: a server-confirmed card payment (under 14) or the
// child's own one-time email link (14+). No request field or checkbox writes a verified proof.
// No TTL: retention policy must be reviewed; revoked records fence delayed queue messages.
const { Schema } = mongoose;
const subjectSchema = new Schema({ userId: { type: String, required: true }, subjectId: { type: String, required: true },
  profileId: String, nickname: String, verificationId: String, profileFingerprint: String,
  status: { type: String, enum: ['active', 'deleted'], required: true }, deletedAt: Date }, { timestamps: true });
subjectSchema.index({ userId: 1, subjectId: 1 }, { unique: true });
subjectSchema.index({ userId: 1, profileId: 1 }, { unique: true });
const verificationSchema = new Schema({ userId: { type: String, required: true }, verificationId: { type: String, required: true },
  kind: { type: String, enum: ['purchaser', 'subject'] }, subjectId: String, solarBirthDate: String,
  status: String, evidenceReference: String, method: String, verifiedAt: Date, expiresAt: Date, revokedAt: Date,
  declaredAdult: Boolean, declaredLegalRepresentative: Boolean, noticeVersion: String }, { timestamps: true });
verificationSchema.index({ userId: 1, verificationId: 1 }, { unique: true });
verificationSchema.index({ userId: 1, kind: 1 });
const receiptSchema = new Schema({ userId: { type: String, required: true }, receiptId: { type: String, required: true },
  subjectId: String, profileId: String, subjectVerificationId: String, purchaserVerificationId: String,
  status: String, revision: Number, policyVersion: String, ageBand: String, scopes: [String], legalBasis: String,
  evidence: { reference: String, method: String, confirmedAt: Date, legalRepresentativeVerified: Boolean, subjectConsentVerified: Boolean },
  verifiedAt: Date, expiresAt: Date, revokedAt: Date, deletedAt: Date, declinedAt: Date,
  noticeVersion: String, requestedAt: Date, subjectLinkHash: String, subjectLinkExpiresAt: Date,
  processingFence: { type: Number, default: 0 }, cleanupState: String }, { timestamps: true });
receiptSchema.index({ userId: 1, receiptId: 1 }, { unique: true });
receiptSchema.index({ userId: 1, subjectId: 1, status: 1 });
receiptSchema.index({ status: 1, cleanupState: 1 });
receiptSchema.index({ subjectLinkHash: 1 }, { sparse: true });
export const NeoEducationSubject = scopedModel(mongoose.models.NeoEducationSubject || mongoose.model('NeoEducationSubject', subjectSchema));
export const NeoEducationVerification = scopedModel(mongoose.models.NeoEducationVerification || mongoose.model('NeoEducationVerification', verificationSchema));
export const NeoEducationConsent = scopedModel(mongoose.models.NeoEducationConsent || mongoose.model('NeoEducationConsent', receiptSchema));
