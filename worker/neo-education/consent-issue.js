// Consent issuer for 네오의 별빛 진로 지도 (2026-12-13 operator decision).
// - under 14: the legal representative's consent waits as 'awaiting-card' and becomes verified only when the
//   server-confirmed payment for the bound order is a card payment (개인정보 보호법 시행령 제17조의2 제1항 제2호).
// - 14 or older: the child consents personally through a one-time email link; the address is never stored.
// No request field, checkbox or client flag can write a verified proof here.
import { ProfileCard } from '../lib/models.js';
import { paymentMethodFamily } from '../lib/payment-method-label.js';
import { toObjectId, toUserIdString } from '../payments/db.js';
import { lunarToSolar } from '../../lib/korean-calendar/index.js';
import { isNeoEducationId } from '../../lib/neo-education/intake.mjs';
import { NEO_EDUCATION_SETTINGS } from '../../lib/neo-education/product.mjs';
import { NEO_EDUCATION_CONSENT_NOTICE, NEO_EDUCATION_CONSENT_NOTICE_VERSION, NEO_EDUCATION_SUBJECT_LINK_HOURS } from '../../lib/neo-education/consent.mjs';
import { NEO_EDUCATION_CONSENT_POLICY, NEO_EDUCATION_CONSENT_SCOPES, NEO_EDUCATION_PURCHASER_DECLARATION,
  NEO_EDUCATION_SUBJECT_PROFILE_METHOD, NEO_EDUCATION_AWAITING_CARD, neoEducationAgeOn, neoEducationPrivacyDenied } from './privacy.js';
import { neoEducationProfileFingerprint } from './intake.js';
import { NeoEducationConsent, NeoEducationSubject, NeoEducationVerification } from './privacy-models.js';

export const NEO_EDUCATION_AWAITING_SUBJECT = 'awaiting-subject';
const SITE_ORIGIN = 'https://code-destiny.com';
const DAY = 86400000;
const ageBand = age => age < 14 ? 'under-14' : age < 19 ? '14-18' : 'adult';
const legalBasisFor = band => band === 'under-14' ? 'verified-legal-representative'
  : band === '14-18' ? 'verified-minor-subject-consent' : 'verified-adult-subject-consent';
const id = prefix => prefix + crypto.randomUUID().replaceAll('-', '');
const pad = n => String(n).padStart(2, '0');
const emailPattern = /^[^\s@<>"',;]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;

export async function neoEducationLinkHash(token) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`neo-education-subject-link:${token}`));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

/** Solar YYYY-MM-DD for the age band. Lunar profiles use the Korean calendar core; unknown dates fail closed. */
export function neoEducationProfileSolarDate(profile) {
  const b = profile?.birth || {};
  if (![b.year, b.month, b.day].every(Number.isInteger)) return null;
  if (b.calType === 'solar') return `${b.year}-${pad(b.month)}-${pad(b.day)}`;
  if (!['lunar', 'lunar_leap'].includes(b.calType)) return null;
  const solar = lunarToSolar(b.year, b.month, b.day, b.calType === 'lunar_leap');
  return solar ? `${solar.year}-${pad(solar.month)}-${pad(solar.day)}` : null;
}

const INPUT_KEYS = ['profileId', 'nickname', 'agreeCollection', 'agreeOverseasTransfer', 'declareLegalRepresentative', 'subjectEmail'];
export function parseNeoEducationConsentRequest(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).length !== INPUT_KEYS.length
    || !INPUT_KEYS.every(key => Object.hasOwn(input, key))) return null;
  const nickname = typeof input.nickname === 'string' ? input.nickname.trim() : '';
  const subjectEmail = typeof input.subjectEmail === 'string' ? input.subjectEmail.trim() : null;
  if (!isNeoEducationId(input.profileId) || !/^[\p{L}\p{N} ]{1,16}$/u.test(nickname) || subjectEmail == null
    || (subjectEmail && (subjectEmail.length > 254 || !emailPattern.test(subjectEmail)))
    || ![input.agreeCollection, input.agreeOverseasTransfer, input.declareLegalRepresentative].every(value => typeof value === 'boolean')) return null;
  return { profileId: input.profileId, nickname, subjectEmail, agreeCollection: input.agreeCollection,
    agreeOverseasTransfer: input.agreeOverseasTransfer, declareLegalRepresentative: input.declareLegalRepresentative };
}

function subjectEmail({ link, nickname }) {
  const items = NEO_EDUCATION_CONSENT_NOTICE.items.map(item => `<li><strong>${item.label}</strong> · ${item.text}</li>`).join('');
  const html = `<div style="font-family:sans-serif;line-height:1.7;color:#222;max-width:560px">
<p>안녕하세요. 꿀꿀운세입니다.</p>
<p>보호자께서 <strong>네오의 별빛 진로 지도</strong>(사주로 살펴보는 학업·진로 탐색 리포트)를 신청하려고 해요. 만 14세 이상이면 본인 정보는 본인이 직접 동의해야 해서 이 메일을 보내 드립니다. 리포트에서는 '${nickname.replace(/[<>&"']/g, '')}'(이)라는 별명으로 불러요.</p>
<ul>${items}</ul>
<p>내용을 읽고 원하면 동의해 주세요. 동의하지 않아도 불이익은 없고, 그러면 리포트는 만들어지지 않아요.</p>
<p><a href="${link}" style="display:inline-block;padding:12px 20px;background:#2b2560;color:#fff;border-radius:8px;text-decoration:none">동의 여부 선택하기</a></p>
<p style="font-size:13px;color:#666">링크는 ${NEO_EDUCATION_SUBJECT_LINK_HOURS}시간 동안 한 번만 쓸 수 있어요. 요청한 적이 없다면 이 메일을 무시해 주세요. 이 메일 주소는 저장하지 않습니다.</p>
</div>`;
  const text = `보호자께서 네오의 별빛 진로 지도를 신청하려고 해요. 만 14세 이상은 본인이 직접 동의해야 합니다.\n동의 여부 선택: ${link}\n링크는 ${NEO_EDUCATION_SUBJECT_LINK_HOURS}시간 동안 한 번만 쓸 수 있어요. 이 메일 주소는 저장하지 않습니다.`;
  return { subject: '[꿀꿀운세] 진로 리포트 개인정보 동의 요청', html, text };
}

/**
 * Records the legal representative's consent for one saved ProfileCard. Returns the next step:
 * 'awaiting-card' (under 14, pay by card), 'awaiting-subject' (14+, email sent) or 'verified'.
 */
export async function requestNeoEducationConsent({ userId, input, db, env, now = new Date(), settings = NEO_EDUCATION_SETTINGS,
  sendEmail, origin = SITE_ORIGIN }) {
  const request = parseNeoEducationConsentRequest(input);
  if (!userId) return neoEducationPrivacyDenied('AUTH_REQUIRED');
  if (!request) return neoEducationPrivacyDenied('CONSENT_INPUT_INVALID');
  if (!request.agreeCollection || !request.agreeOverseasTransfer || !request.declareLegalRepresentative)
    return neoEducationPrivacyDenied('CONSENT_AGREEMENT_REQUIRED');
  if (![settings.consentRetentionDays, settings.inputRetentionDays].every(value => Number.isSafeInteger(value) && value > 0))
    return neoEducationPrivacyDenied('RETENTION_POLICY_UNCONFIRMED');
  const owner = toUserIdString(userId);
  const profile = await db.findOne(ProfileCard, { userId: toObjectId(userId), profileId: request.profileId });
  if (!profile) return neoEducationPrivacyDenied('PROFILE_NOT_FOUND');
  const solarBirthDate = neoEducationProfileSolarDate(profile);
  const age = neoEducationAgeOn(solarBirthDate, now);
  if (age == null) return neoEducationPrivacyDenied('PROFILE_BIRTH_INVALID');
  const band = ageBand(age);
  if (band !== 'under-14' && !request.subjectEmail) return neoEducationPrivacyDenied('SUBJECT_EMAIL_REQUIRED');
  const fingerprint = await neoEducationProfileFingerprint(profile);
  const expiresAt = new Date(now.getTime() + settings.consentRetentionDays * DAY);
  const token = band === 'under-14' ? '' : `${crypto.randomUUID()}${crypto.randomUUID()}`.replaceAll('-', '');
  const linkHash = token ? await neoEducationLinkHash(token) : '';

  const issued = await db.transaction(async tx => {
    let subject = await tx.findOne(NeoEducationSubject, { userId: owner, profileId: request.profileId });
    const reuse = subject?.status === 'active' && subject.profileFingerprint === fingerprint;
    if (reuse) {
      const active = await tx.findOne(NeoEducationConsent, { userId: owner, subjectId: subject.subjectId, status: 'verified',
        ageBand: band, revokedAt: null, deletedAt: null, expiresAt: { $gt: now } }, { sort: { verifiedAt: -1 } });
      if (active) {
        await tx.updateOne(NeoEducationSubject, { userId: owner, subjectId: subject.subjectId }, { $set: { nickname: request.nickname } });
        return { state: 'verified', receiptId: active.receiptId };
      }
    }
    const subjectId = reuse ? subject.subjectId : id('nes-');
    const verificationId = id('nev-');
    if (subject) {
      await tx.updateOne(NeoEducationSubject, { userId: owner, profileId: request.profileId }, { $set: { subjectId, nickname: request.nickname,
        verificationId, profileFingerprint: fingerprint, status: 'active' }, $unset: { deletedAt: '' } });
    } else {
      await tx.insertOne(NeoEducationSubject, { userId: owner, subjectId, profileId: request.profileId, nickname: request.nickname,
        verificationId, profileFingerprint: fingerprint, status: 'active' });
    }
    // Earlier unfinished requests for this child stop here; only the newest request can complete.
    await tx.updateMany(NeoEducationConsent, { userId: owner, subjectId, status: { $in: [NEO_EDUCATION_AWAITING_CARD, NEO_EDUCATION_AWAITING_SUBJECT] } },
      { $set: { status: 'superseded' }, $unset: { subjectLinkHash: '', subjectLinkExpiresAt: '' }, $inc: { revision: 1, processingFence: 1 } });
    await tx.insertOne(NeoEducationVerification, { userId: owner, verificationId, kind: 'subject', subjectId, solarBirthDate,
      status: 'verified', method: NEO_EDUCATION_SUBJECT_PROFILE_METHOD, evidenceReference: `profile:${fingerprint.slice(0, 24)}`,
      verifiedAt: now, expiresAt, noticeVersion: NEO_EDUCATION_CONSENT_NOTICE_VERSION });
    // One declaration per account; reusing it keeps the purchaser reference stable for every child's receipt.
    let purchaser = await tx.findOne(NeoEducationVerification, { userId: owner, kind: 'purchaser', status: 'declared',
      method: NEO_EDUCATION_PURCHASER_DECLARATION, revokedAt: null, expiresAt: { $gt: now } }, { sort: { verifiedAt: -1 } });
    if (!purchaser) {
      purchaser = { userId: owner, verificationId: id('nep-'), kind: 'purchaser', status: 'declared',
        method: NEO_EDUCATION_PURCHASER_DECLARATION, evidenceReference: `declaration:${NEO_EDUCATION_CONSENT_NOTICE_VERSION}`,
        declaredAdult: true, declaredLegalRepresentative: true, verifiedAt: now, expiresAt, noticeVersion: NEO_EDUCATION_CONSENT_NOTICE_VERSION };
      await tx.insertOne(NeoEducationVerification, purchaser);
    }
    const receiptId = id('ner-');
    await tx.insertOne(NeoEducationConsent, { userId: owner, receiptId, subjectId, profileId: request.profileId,
      subjectVerificationId: verificationId, purchaserVerificationId: purchaser.verificationId,
      status: band === 'under-14' ? NEO_EDUCATION_AWAITING_CARD : NEO_EDUCATION_AWAITING_SUBJECT,
      revision: 1, policyVersion: NEO_EDUCATION_CONSENT_POLICY, ageBand: band, scopes: [...NEO_EDUCATION_CONSENT_SCOPES],
      legalBasis: legalBasisFor(band), noticeVersion: NEO_EDUCATION_CONSENT_NOTICE_VERSION, requestedAt: now, expiresAt,
      processingFence: 0, ...(linkHash ? { subjectLinkHash: linkHash,
        subjectLinkExpiresAt: new Date(now.getTime() + NEO_EDUCATION_SUBJECT_LINK_HOURS * 3600000) } : {}) });
    return { state: band === 'under-14' ? NEO_EDUCATION_AWAITING_CARD : NEO_EDUCATION_AWAITING_SUBJECT, receiptId };
  });

  if (issued.state === NEO_EDUCATION_AWAITING_SUBJECT) {
    const send = sendEmail || (async (environment, message) => (await import('../lib/resend.js')).sendEmail(environment, message));
    const link = `${origin}/neo-education/consent/#t=${token}`;
    const sent = await send(env, { to: request.subjectEmail, ...subjectEmail({ link, nickname: request.nickname }),
      idempotencyKey: `neo-education-consent-${issued.receiptId}`, privateErrors: true }).catch(() => ({ ok: false }));
    if (!sent?.ok) return neoEducationPrivacyDenied('SUBJECT_EMAIL_UNAVAILABLE');
  }
  return { ok: true, state: issued.state, profileId: request.profileId, nickname: request.nickname, ageBand: band,
    consentReceiptId: issued.state === NEO_EDUCATION_AWAITING_SUBJECT ? '' : issued.receiptId };
}

const tokenPattern = /^[a-f0-9]{64}$/;
async function linkedReceipt(db, token, now) {
  if (!tokenPattern.test(String(token || ''))) return null;
  const receipt = await db.findOne(NeoEducationConsent, { subjectLinkHash: await neoEducationLinkHash(token), status: NEO_EDUCATION_AWAITING_SUBJECT });
  return receipt && new Date(receipt.subjectLinkExpiresAt) > now && !receipt.revokedAt && !receipt.deletedAt ? receipt : null;
}

/** Public, token-only view for the child. Shows no account, profile or birth data. */
export async function readNeoEducationSubjectConsent({ token, db, now = new Date() }) {
  const receipt = await linkedReceipt(db, token, now);
  if (!receipt) return { ok: false, code: 'LINK_INVALID' };
  return { ok: true, ageBand: receipt.ageBand, notice: NEO_EDUCATION_CONSENT_NOTICE };
}

/** The child's own decision. Agreement verifies the receipt; refusal closes it. The link works once. */
export async function decideNeoEducationSubjectConsent({ token, decision, db, now = new Date() }) {
  if (!['agree', 'decline'].includes(decision)) return { ok: false, code: 'INVALID_REQUEST' };
  const receipt = await linkedReceipt(db, token, now);
  if (!receipt || !['14-18', 'adult'].includes(receipt.ageBand)) return { ok: false, code: 'LINK_INVALID' };
  const filter = { userId: receipt.userId, receiptId: receipt.receiptId, status: NEO_EDUCATION_AWAITING_SUBJECT, revision: receipt.revision };
  const update = decision === 'agree'
    ? { $set: { status: 'verified', verifiedAt: now, legalBasis: legalBasisFor(receipt.ageBand),
      evidence: { reference: `subject-link:${receipt.receiptId}`, method: 'subject-email-link', confirmedAt: now, subjectConsentVerified: true } },
    $unset: { subjectLinkHash: '', subjectLinkExpiresAt: '' } }
    : { $set: { status: 'declined', declinedAt: now }, $unset: { subjectLinkHash: '', subjectLinkExpiresAt: '' }, $inc: { revision: 1, processingFence: 1 } };
  const result = await db.updateOne(NeoEducationConsent, filter, update);
  return result.matchedCount === 1 ? { ok: true, state: decision === 'agree' ? 'verified' : 'declined' } : { ok: false, code: 'LINK_INVALID' };
}

/** A card payment confirmed by the server for this exact order. EasyPay/transfer/pass/moonstone never qualify. */
export function isNeoEducationCardProof(proof) {
  const payment = proof?.payment;
  if (!payment || paymentMethodFamily(payment.paymentMethod) !== 'card') return false;
  // The PG's own method is required; the stored checkout choice alone is never evidence.
  const pgMethod = payment.rawPortOne?.payMethod;
  return Boolean(pgMethod) && paymentMethodFamily(pgMethod) === 'card';
}

/**
 * Called inside the funding transaction. Promotes the order's awaiting-card receipt to verified with the
 * card payment as legal-representative evidence. Returns false when the receipt cannot be verified.
 */
export async function issueNeoEducationCardConsent(tx, row, proof, now) {
  const receiptId = row?.consent?.receiptId;
  if (!isNeoEducationId(receiptId)) return false;
  const owner = toUserIdString(row.userId);
  const receipt = await tx.findOne(NeoEducationConsent, { userId: owner, receiptId });
  if (!receipt || receipt.revokedAt || receipt.deletedAt || receipt.subjectId !== row.subject?.subjectId) return false;
  if (receipt.status === 'verified') return receipt.evidence?.legalRepresentativeVerified === true || receipt.ageBand !== 'under-14';
  if (receipt.status !== NEO_EDUCATION_AWAITING_CARD || receipt.ageBand !== 'under-14' || !isNeoEducationCardProof(proof)
    || !isNeoEducationId(proof.ref)) return false;
  const result = await tx.updateOne(NeoEducationConsent, { userId: owner, receiptId, status: NEO_EDUCATION_AWAITING_CARD,
    revision: row.consent.revision, revokedAt: null, deletedAt: null },
  { $set: { status: 'verified', verifiedAt: now, evidence: { reference: proof.ref, method: 'card-payment', confirmedAt: now,
    legalRepresentativeVerified: true } } });
  return result.matchedCount === 1;
}
