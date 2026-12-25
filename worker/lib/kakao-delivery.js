// 카카오톡 '나에게 보내기': 보관함에 저장된 내 결과로 가는 링크 한 줄을 내 카카오톡 '나와의 채팅'에 보낸다.
// 🔴 메시지에는 서비스 이름과 버튼만 싣는다. 질문·제목·본문·주문번호는 알림 미리보기로 새므로 넣지 않는다.
// 🔴 바로 보내기의 카카오 토큰은 이 한 번의 발송에만 쓰고 저장하지 않는다. 타인 전송·광고에 이 경로를 쓰지 않는다.
//    완성 알림(sendCompletionMemo)만 예외로, 본인이 신청한 주문 한 건이 완성될 때까지 암호화해 두고 보낸 뒤 지운다(kakao-channel.js).
// 🔴 링크는 불투명 참조다. 열 때마다 로그인한 계정의 소유권과 환불·회수 여부를 서버가 다시 확인한다.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { withMongoRetry } from './db.js';
import { User } from './models.js';
import { KakaoDeliveryRequest } from './kakao-delivery-model.js';
import { readRecord } from './record-library.js';
import { kakaoDeliveryOn } from './kakao-delivery-flags.js';
import { isCompleteRecord } from '../../lib/records/saved-record-next.mjs';

export const KAKAO_MEMO_ENDPOINT = 'https://kapi.kakao.com/v2/api/talk/memo/default/send';
export const KAKAO_MEMO_TEXT = '꿀꿀운세 · 저장해 둔 결과';
export const KAKAO_MEMO_BUTTON = '내 결과 보기';
export const KAKAO_NOTICE_TEXT = '꿀꿀운세 · 신청하신 상담이 완성됐어요';
export const KAKAO_NOTICE_BUTTON = '보관함에서 보기';
export const KAKAO_DELIVERY_OPEN_PATH = '/records/open/';
const AUTHORIZE_WINDOW_MS = 10 * 60 * 1000;
const LINK_TTL_MS = 30 * 86400000;
const requestIdPattern = /^[a-f0-9]{32}$/;
const tokenPattern = /^[a-f0-9]{96}$/;

export const isKakaoDeliveryRequestId = value => requestIdPattern.test(String(value || ''));
const sha256 = value => createHash('sha256').update(String(value)).digest('hex');

export async function kakaoLinkedId(env, userId) {
  const user = await withMongoRetry(env, () => User.findById(userId).select('socialAccounts.kakao.id').lean(), { retries: 0 });
  return String(user?.socialAccounts?.kakao?.id || '');
}

// 보관함과 같은 소유권·환불 검사를 거친 뒤 상태와 여는 길만 돌려준다.
async function openableRecord(env, userId, source, recordId) {
  // A bundle receipt only links to a fresh calculation, never the purchased snapshot.
  if (source === 'saju-bundle') return { code: 'RESULT_NOT_READY' };
  let found = null;
  try { found = await readRecord(userId, source, recordId, env); }
  catch (error) { if (error?.code === 'RESULT_REVOKED') return { code: 'RESULT_REVOKED' }; throw error; }
  if (!found?.record) return { code: 'RECORD_NOT_FOUND' };
  if (!isCompleteRecord(found.record)) return { code: found.record.status === 'revoked' ? 'RESULT_REVOKED' : 'RESULT_NOT_READY' };
  const href = String(found.record.href || '');
  if (!href.startsWith('/') || href.startsWith('//') || href.includes('\\') || /[\u0000-\u001f]/.test(href)) return { code: 'RECORD_NOT_FOUND' };
  return { code: 'OK', href };
}

export async function createKakaoDeliveryRequest(env, userId, source, recordId) {
  if (!kakaoDeliveryOn(env, 'KAKAO_MEMO_SEND')) return { code: 'KAKAO_SEND_DISABLED' };
  // 카카오로 가입하지 않은 계정도 받을 수 있다(2026-12-24 사용자 결정). 그때는 동의 화면에서 로그인한 카카오톡으로 간다.
  const linked = await kakaoLinkedId(env, userId);
  const record = await openableRecord(env, userId, String(source || ''), String(recordId || ''));
  if (record.code !== 'OK') return record;
  const requestId = randomBytes(16).toString('hex');
  await withMongoRetry(env, () => KakaoDeliveryRequest.create({
    _id: requestId, userId: String(userId), source: String(source), recordId: String(recordId), status: 'pending',
    recipientHash: sha256(requestId + linked),
    expiresAt: new Date(Date.now() + AUTHORIZE_WINDOW_MS),
  }), { retries: 0 });
  return { code: 'OK', requestId };
}

/** 인가 시작 전에 요청이 이 계정의 것이고 아직 살아 있는지 본다. */
export async function isPendingKakaoDelivery(env, userId, requestId) {
  if (!isKakaoDeliveryRequestId(requestId)) return false;
  const row = await withMongoRetry(env, () => KakaoDeliveryRequest.findOne({ _id: requestId, userId: String(userId), status: 'pending', expiresAt: { $gt: new Date() } }).select('_id').lean(), { retries: 0 });
  return !!row;
}

async function settle(env, requestId, status, extra = {}, unset) {
  await withMongoRetry(env, () => KakaoDeliveryRequest.updateOne({ _id: requestId, status: 'sending' }, { $set: { status, ...extra }, ...(unset ? { $unset: unset } : {}) }), { retries: 0 });
}

/**
 * 인가 콜백에서 한 번 부른다. 결과 코드만 돌려주고 토큰은 어디에도 남기지 않는다.
 * sent | expired | account_mismatch | unavailable | declined | provider_error
 */
export async function sendKakaoMemoDelivery({ env, userId, requestId, accessToken, kakaoId, frontendBase, fetchImpl = fetch }) {
  if (!kakaoDeliveryOn(env, 'KAKAO_MEMO_SEND')) return 'disabled';
  if (!isKakaoDeliveryRequestId(requestId) || !accessToken) return 'expired';
  // pending → sending 전환이 한 번만 성공하므로 콜백이 겹쳐도 메시지는 한 통이다.
  const claimed = await withMongoRetry(env, () => KakaoDeliveryRequest.findOneAndUpdate(
    { _id: requestId, userId: String(userId), status: 'pending', expiresAt: { $gt: new Date() } },
    { $set: { status: 'sending' } }, { new: true }).lean(), { retries: 0 });
  if (!claimed) return 'expired';
  // 🔴 카카오가 연결된 계정은 그 카카오 계정으로만 보낸다. 요청 뒤에 연결 상태가 바뀌었어도 보내지 않는다.
  //    연결이 없는 계정은 방금 본인이 동의한 카카오 계정으로 보낸다. 계정을 잇거나 카카오 id 를 저장하지 않으며,
  //    받은 링크는 요청한 꿀꿀 운세 계정으로 로그인해야만 열린다.
  const linked = await kakaoLinkedId(env, userId), consented = String(kakaoId || '');
  if (!consented || (linked && linked !== consented) || claimed.recipientHash !== sha256(requestId + linked)) { await settle(env, requestId, 'failed', { failReason: 'account_mismatch' }); return 'account_mismatch'; }
  const record = await openableRecord(env, userId, claimed.source, claimed.recordId);
  if (record.code !== 'OK') { await settle(env, requestId, 'failed', { failReason: 'unavailable' }); return 'unavailable'; }

  const secret = randomBytes(32).toString('hex');
  const base = String(frontendBase || 'https://code-destiny.com').replace(/\/+$/, '');
  const link = `${base}${KAKAO_DELIVERY_OPEN_PATH}?t=${requestId}${secret}`;
  // 링크가 도착한 뒤 바로 열려도 되도록 해시를 먼저 적는다. 실패하면 아래에서 지운다.
  await withMongoRetry(env, () => KakaoDeliveryRequest.updateOne({ _id: requestId, status: 'sending' }, { $set: { linkHash: sha256(secret), expiresAt: new Date(Date.now() + LINK_TTL_MS) } }), { retries: 0 });
  let outcome = 'provider_error';
  try {
    const response = await fetchImpl(KAKAO_MEMO_ENDPOINT, {
      method: 'POST', redirect: 'error',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
      body: new URLSearchParams({ template_object: JSON.stringify({
        object_type: 'text', text: KAKAO_MEMO_TEXT, link: { web_url: link, mobile_web_url: link }, button_title: KAKAO_MEMO_BUTTON,
      }) }),
    });
    const data = await response.json().catch(() => null);
    if (response.ok && data?.result_code === 0) outcome = 'sent';
    // -402만 동의 부족이다. 앱 권한 등의 다른 403을 사용자의 거절로 표시하지 않는다.
    else if (data?.code === -402) outcome = 'declined';
  } catch { outcome = 'provider_error'; }
  if (outcome === 'sent') await settle(env, requestId, 'sent', { sentAt: new Date() });
  else await settle(env, requestId, 'failed', { failReason: outcome }, { linkHash: 1 });
  return outcome;
}

/**
 * 완성 알림 한 통. 보관함 주소만 싣는다 — 로그인해야 열리고, 주문을 가리키는 값이 없다.
 * { ok, reason } 을 돌려준다. 재시도하지 않는다(응답만 늦은 첫 요청이 전달됐다면 두 통이 간다).
 */
export async function sendCompletionMemo({ accessToken, frontendBase, fetchImpl = fetch }) {
  if (!accessToken) return { ok: false, reason: 'token_missing' };
  const link = `${String(frontendBase || 'https://code-destiny.com').replace(/\/+$/, '')}/records/`;
  const response = await fetchImpl(KAKAO_MEMO_ENDPOINT, {
    method: 'POST', redirect: 'error',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
    body: new URLSearchParams({ template_object: JSON.stringify({
      object_type: 'text', text: KAKAO_NOTICE_TEXT, link: { web_url: link, mobile_web_url: link }, button_title: KAKAO_NOTICE_BUTTON,
    }) }),
  });
  const data = await response.json().catch(() => null);
  if (response.ok && data?.result_code === 0) return { ok: true };
  if (data?.code === -402) return { ok: false, reason: 'declined' };
  if (data?.code === -401 || response.status === 401) return { ok: false, reason: 'token_expired' };
  return { ok: false, reason: 'provider_rejected' };
}

/** 받은 링크를 여는 계정이 보낸 계정과 같고 결과를 아직 열 수 있으면 원래 결과 화면 주소를 돌려준다. */
export async function resolveKakaoDeliveryLink(env, userId, token) {
  const value = String(token || '');
  if (!tokenPattern.test(value)) return { code: 'LINK_UNAVAILABLE' };
  const requestId = value.slice(0, 32), secret = value.slice(32);
  const row = await withMongoRetry(env, () => KakaoDeliveryRequest.findOne({ _id: requestId, status: 'sent' }).select('userId source recordId linkHash expiresAt').lean(), { retries: 0 });
  const expected = Buffer.from(String(row?.linkHash || ''), 'hex'), given = Buffer.from(sha256(secret), 'hex');
  if (!row || expected.length !== given.length || !timingSafeEqual(expected, given)) return { code: 'LINK_UNAVAILABLE' };
  if (String(row.userId) !== String(userId)) return { code: 'WRONG_ACCOUNT' };
  if (!(new Date(row.expiresAt) > new Date())) return { code: 'LINK_EXPIRED' };
  const record = await openableRecord(env, userId, row.source, row.recordId);
  if (record.code !== 'OK') return { code: record.code };
  await withMongoRetry(env, () => KakaoDeliveryRequest.updateOne({ _id: requestId }, { $set: { openedAt: new Date() } }), { retries: 0 }).catch(() => {});
  return { code: 'OK', href: record.href };
}
