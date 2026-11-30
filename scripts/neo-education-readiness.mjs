import { pathToFileURL } from 'node:url';
import { NEO_EDUCATION_SETTINGS, getNeoEducationSaleReadiness } from '../lib/neo-education/product.mjs';
import { NEO_EDUCATION_LAUNCH_CHECKS } from '../lib/neo-education/launch.mjs';

// Offline configuration inspection only: no environment files, DB, PG, AI or deployment API.
export function inspectNeoEducationReadiness(now = new Date()) {
  return { ...getNeoEducationSaleReadiness(undefined, { now }), inspectedAt: now.toISOString(),
    verificationScope: 'local-configuration-only', priceKRW: NEO_EDUCATION_SETTINGS.priceKRW,
    inputRetentionDays: NEO_EDUCATION_SETTINGS.inputRetentionDays,
    consentRetentionDays: NEO_EDUCATION_SETTINGS.consentRetentionDays,
    inputRetentionCleanupEnabled: NEO_EDUCATION_SETTINGS.inputRetentionCleanupEnabled,
    resultRetentionPolicy: NEO_EDUCATION_SETTINGS.resultRetentionPolicy,
    operationalChecks: NEO_EDUCATION_LAUNCH_CHECKS };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = inspectNeoEducationReadiness();
  console.log(JSON.stringify(report, null, 2));
  if (process.argv.includes('--require-ready') && !report.allowed) process.exitCode = 1;
}
