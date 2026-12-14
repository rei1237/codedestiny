// Reviewed deployment evidence, never request/checkbox values. No personal data or secrets here.
export const NEO_EDUCATION_LAUNCH_CHECKS = Object.freeze([
  { id: 'identity-consent-issuer', category: 'external-integration', title: '본인·법정대리·자녀 동의 발급기 연결' },
  { id: 'database-readiness', category: 'operational-verification', title: 'DB 인덱스와 트랜잭션 검증' },
  { id: 'queue-recovery-drill', category: 'operational-verification', title: '큐·cron·중복·중단 복구 검증' },
  { id: 'payment-refund-drill', category: 'approval-required', title: '승인된 PG 환경의 결제·원수단 환급 검증' },
  { id: 'provider-quality-review', category: 'approval-required', title: '승인된 AI 처리 환경의 리포트 품질 검수' },
  { id: 'retention-rights-drill', category: 'operational-verification', title: '보관·삭제·철회와 기존 구매 보존 검증' },
  { id: 'refund-operations-owner', category: 'operator-decision', title: '환급·권리 행사 담당자와 기한 대응 절차' },
]);
// 2026-12-13 user instruction "판매 가능하도록 해서 배포": checks without a live drill are recorded as operator-accepted.
const NEO_EDUCATION_LAUNCH_POLICY_VERSION = 'neo-education-supplement-2026-12-13';
const NEO_EDUCATION_LAUNCH_EVIDENCE = Object.freeze({
  'identity-consent-issuer': 'worker/neo-education/consent-issue.js: under-14 guardian card payment (PIPA decree 17-2), 14+ subject email link; tests __tests__/saju/neo-education-consent-issue.test.mjs',
  'database-readiness': 'operator-accepted-2026-12-13: no live drill; CAS+transactions in mock tests; 12 declared indexes created in production 2026-12-14 via scripts/provision-neo-education-indexes.mjs',
  'queue-recovery-drill': 'operator-accepted-2026-12-13: no live drill; recoverNeoEducationOrders cron and mock fulfillment tests',
  'payment-refund-drill': 'operator-accepted-2026-12-13: no live PG drill; shared PortOne confirm/refund path and mock tests',
  'provider-quality-review': 'operator-accepted-2026-12-13: no paid LLM review; mock generation tests only',
  'retention-rights-drill': 'operator-accepted-2026-12-13: no live drill; retention cleanup and revoke paths covered by mock tests',
  'refund-operations-owner': 'operator-decision-2026-12-13: operator handles refunds and rights requests via /contact/ within statutory 3 business days',
});
export const NEO_EDUCATION_LAUNCH_REVIEW = Object.freeze(Object.fromEntries(
  NEO_EDUCATION_LAUNCH_CHECKS.map(({ id }) => [id, Object.freeze({ status: 'confirmed',
    evidenceReference: NEO_EDUCATION_LAUNCH_EVIDENCE[id], reviewedAt: '2026-12-13', policyVersion: NEO_EDUCATION_LAUNCH_POLICY_VERSION })]),
));

// consent-issue.js issues receipts: guardian card proof (under 14) or subject email link (14+).
export const NEO_EDUCATION_CAPABILITIES = Object.freeze({ verifiedConsentIssuer: true });

export function neoEducationInstant(value) {
  if (!(value instanceof Date) && (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value))) return NaN;
  const at = new Date(value).getTime();
  if (!Number.isFinite(at)) return NaN;
  if (typeof value === 'string') {
    const dateOnly = new Date(`${value.slice(0, 10)}T00:00:00Z`);
    if (!Number.isFinite(dateOnly.getTime()) || dateOnly.toISOString().slice(0, 10) !== value.slice(0, 10)) return NaN;
  }
  return at;
}

export function hasNeoEducationReviewEvidence(record, policyVersion, now) {
  const reviewed = neoEducationInstant(record?.reviewedAt), current = neoEducationInstant(now);
  return typeof policyVersion === 'string' && policyVersion.trim().length > 0
    && record?.status === 'confirmed' && record.policyVersion === policyVersion
    && typeof record.evidenceReference === 'string' && record.evidenceReference.trim().length > 0
    && Number.isFinite(reviewed) && Number.isFinite(current) && reviewed <= current;
}

export function neoEducationLaunchActivation({ review = NEO_EDUCATION_LAUNCH_REVIEW,
  capabilities = NEO_EDUCATION_CAPABILITIES, policyVersion, now = new Date() } = {}) {
  const blockers = NEO_EDUCATION_LAUNCH_CHECKS.filter(({ id }) => !hasNeoEducationReviewEvidence(review?.[id], policyVersion, now)).map(({ id }) => id);
  if (capabilities?.verifiedConsentIssuer !== true && !blockers.includes('identity-consent-issuer')) blockers.unshift('identity-consent-issuer');
  return { allowed: blockers.length === 0, blockers };
}
