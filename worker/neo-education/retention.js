import { NEO_EDUCATION_SETTINGS } from '../../lib/neo-education/product.mjs';
import { neoEducationPolicyActivation } from '../../lib/neo-education/policy.mjs';
import { neoEducationInstant } from '../../lib/neo-education/launch.mjs';
import { createPaymentContext, withPaymentDb } from '../payments/db.js';
import { NeoEducationOrder } from './models.js';

/** Completed-order input minimization. Never deletes purchased results or unsettled recovery data.
 * The read basis remains protected personal data with the purchased report, not anonymized data.
 * Policy periods and activation are operator decisions; default execution performs no DB access.
 */
export async function minimizeNeoEducationCompletedInputs(env, deps = {}) {
  const settings = deps.settings || NEO_EDUCATION_SETTINGS, now = deps.now?.() || new Date();
  const policy = (deps.policyActivation || neoEducationPolicyActivation)({ now });
  const current = neoEducationInstant(now), days = settings.inputRetentionDays;
  const cutoff = new Date(current - days * 86400000);
  if (settings.inputRetentionCleanupEnabled !== true || !Number.isSafeInteger(days) || days <= 0
    || typeof settings.version !== 'string' || !settings.version.trim()
    || typeof policy.policyVersion !== 'string' || !policy.policyVersion.trim()
    || !policy.allowed || !Number.isFinite(current) || !Number.isFinite(cutoff.getTime())) {
    return { enabled: false, minimized: 0, skipped: 0, failed: 0 };
  }
  const generation = deps.generation || await import('./generation.ts');
  const context = createPaymentContext({ route: 'neo-education-input-retention' });
  return (deps.withDb || withPaymentDb)(env, context, async db => {
    const filter = { featureKey: 'neo-education-career', status: 'completed', 'delivery.state': 'available',
      'purchase.version': settings.version, 'purchase.policyVersions.neoEducation': policy.policyVersion,
      'delivery.availableAt': { $lte: cutoff, $ne: null }, 'generation.state': 'completed',
      'generation.savedAt': { $exists: true, $ne: null }, 'generation.token': { $exists: false },
      'generation.leaseUntil': { $exists: false }, input: { $exists: true, $ne: null }, result: { $exists: true, $ne: null } };
    const rows = await db.find(NeoEducationOrder, filter, { limit: 20, sort: { 'delivery.availableAt': 1 },
      projection: { _id: 1, input: 1, result: 1, resultSeal: 1, 'delivery.availableAt': 1, 'generation.savedAt': 1 } });
    const summary = { enabled: true, minimized: 0, skipped: 0, failed: 0 };
    for (const row of rows) {
      try {
        if (!generation.isSavedNeoEducationReport(row.result, row.input, undefined, row.resultSeal)) { summary.skipped++; continue; }
        const readBasis = generation.prepareNeoEducationReadBasis(row.input);
        if (!generation.isSavedNeoEducationReport(row.result, {}, readBasis, row.resultSeal)) { summary.skipped++; continue; }
        const result = await db.updateOne(NeoEducationOrder, { ...filter, _id: row._id,
          'delivery.availableAt': row.delivery.availableAt, 'generation.savedAt': row.generation.savedAt }, {
          $set: { readBasis, 'privacy.inputDeletedAt': now, 'privacy.inputRetentionPolicyVersion': policy.policyVersion },
          $unset: { input: '' },
        });
        if (result.modifiedCount === 1) summary.minimized++; else summary.skipped++;
      } catch { summary.failed++; } // Counts only. No input, report, identifiers or exception text in logs.
    }
    return summary;
  });
}
