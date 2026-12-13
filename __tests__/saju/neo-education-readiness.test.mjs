import test from 'node:test';
import assert from 'node:assert/strict';
import { NEO_EDUCATION_POLICY, NEO_EDUCATION_POLICY_ACTIVATION_REQUIREMENTS, neoEducationPolicyActivation } from '../../lib/neo-education/policy.mjs';
import { NEO_EDUCATION_LAUNCH_CHECKS, neoEducationLaunchActivation, hasNeoEducationReviewEvidence } from '../../lib/neo-education/launch.mjs';
import { getNeoEducationSaleReadiness, resolveNeoEducationOrderAccess } from '../../lib/neo-education/product.mjs';
import { inspectNeoEducationReadiness } from '../../scripts/neo-education-readiness.mjs';

const now = new Date('2026-11-30T00:00:00Z'), version = NEO_EDUCATION_POLICY.version;
const confirmed = () => ({ status: 'confirmed', evidenceReference: 'internal-review-fixture', reviewedAt: '2026-11-29', policyVersion: version });
const review = Object.fromEntries(NEO_EDUCATION_POLICY_ACTIVATION_REQUIREMENTS.map(key => [key, confirmed()]));
const policy = { ...NEO_EDUCATION_POLICY, status: 'effective', effectiveAt: '2026-11-29' };

test('policy activation requires a real, reached effective date and matching reviewed evidence', () => {
  assert.equal(neoEducationPolicyActivation({ policy, review, now }).allowed, true);
  for (const effectiveAt of [null, 'invalid', '2026-02-30', '2026-12-01', '2026-11-30T00:00:01Z']) {
    assert.equal(neoEducationPolicyActivation({ policy: { ...policy, effectiveAt }, review, now }).allowed, false);
  }
  assert.equal(neoEducationPolicyActivation({ policy: { ...policy, version: 'old' }, review, now }).allowed, false);
  for (const change of [{ evidenceReference: ' ' }, { reviewedAt: '2026-12-01' }, { reviewedAt: null }, { policyVersion: 'old' }, { status: 'unconfirmed' }]) {
    const broken = { ...review, [Object.keys(review)[0]]: { ...confirmed(), ...change } };
    assert.equal(neoEducationPolicyActivation({ policy, review: broken, now }).allowed, false);
  }
  assert.equal(hasNeoEducationReviewEvidence({ ...confirmed(), policyVersion: undefined }, undefined, now), false);
});

test('review flags alone cannot stand in for a working consent issuer', () => {
  const launchReview = Object.fromEntries(NEO_EDUCATION_LAUNCH_CHECKS.map(({ id }) => [id, confirmed()]));
  assert.deepEqual(neoEducationLaunchActivation({ review: launchReview, policyVersion: version, now, capabilities: { verifiedConsentIssuer: false } }).blockers, ['identity-consent-issuer']);
  assert.equal(neoEducationLaunchActivation({ review: launchReview, policyVersion: version, now, capabilities: { verifiedConsentIssuer: true } }).allowed, true);
  delete launchReview['payment-refund-drill'];
  assert.equal(neoEducationLaunchActivation({ review: launchReview, policyVersion: version, now, capabilities: { verifiedConsentIssuer: true } }).allowed, false);
});

test('sales open only from the effective date with reviewed evidence; old purchases are independent', () => {
  const value = getNeoEducationSaleReadiness({ newSalesEnabled: true, priceKRW: 30000,
    inputRetentionDays: 30, consentRetentionDays: 30, inputRetentionCleanupEnabled: true }, { now });
  assert.equal(value.allowed, false);
  assert.ok(value.blockers.includes('policy-not-effective'));
  assert.ok(value.blockers.includes('processor-contracts'));
  assert.equal(getNeoEducationSaleReadiness({ newSalesEnabled: false, priceKRW: 30000, inputRetentionDays: 30,
    consentRetentionDays: 30, inputRetentionCleanupEnabled: true }).allowed, false);
  const order = { userId: 'owner', featureKey: 'neo-education-career', hasVerifiedAccess: true, state: 'completed' };
  assert.equal(resolveNeoEducationOrderAccess(order, 'owner').readResult, true);
  assert.equal(resolveNeoEducationOrderAccess(order, 'other').readResult, false);
  assert.equal(inspectNeoEducationReadiness(now).verificationScope, 'local-configuration-only');
  // 2026-12-03 operator decision; retention values alone never open sales.
  assert.equal(inspectNeoEducationReadiness(now).inputRetentionDays, 30);
  assert.equal(inspectNeoEducationReadiness(now).consentRetentionDays, 1825);
  // 2026-12-14 user instruction opened sales (operator-accepted launch checks).
  assert.deepEqual(getNeoEducationSaleReadiness().blockers, []);
  for (const id of ['input-retention-unconfirmed', 'consent-retention-unconfirmed', 'input-retention-cleanup-disabled']) assert.ok(!getNeoEducationSaleReadiness().blockers.includes(id));
});
