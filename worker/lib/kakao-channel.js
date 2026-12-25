// 카카오톡 채널 챗봇 안내와 완료 알림(알림톡) 상태 관리.
// 챗봇은 개인 내용을 말하지 않는다. 채팅 사용자와 회원을 잇지 않고, 로그인한 웹 화면으로 안내만 한다.
// 완료 알림은 승인된 템플릿과 발송 계약이 있어야 나간다. 발송 어댑터는 kakao-alimtalk.js, 크론은 runCompletionNoticeSweep.
import { createHash, randomBytes } from 'node:crypto';
import { withMongoRetry } from './db.js';
import { KakaoChannelHandoff, KakaoCompletionNotice } from './kakao-channel-model.js';
import { readRecord } from './record-library.js';
import { kakaoDeliveryOn } from './kakao-delivery-flags.js';
import { isCompleteRecord } from '../../lib/records/saved-record-next.mjs';
import { ONE_QUESTION_HREF } from '../../lib/marketing/one-question-entry.mjs';

export const HANDOFF_TTL_MS = 10 * 60 * 1000;
export const HANDOFF_OPEN_PATH = '/channel/open/';
/** 챗봇이 안내하는 네 갈래. 목적지는 모두 로그인 뒤 본인만 보는 화면이거나 공개 안내 화면이다. */
export const CHANNEL_INTENTS = Object.freeze({
  start: { label: '상담 시작', href: ONE_QUESTION_HREF, text: '궁금한 질문 하나를 들려주세요. 생년월일과 상담 내용은 꿀꿀운세에서 입력해 주세요.', button: '한 질문 상담하기' },
  answers: { label: '내 답변', href: '/records/', text: '받은 상담은 로그인한 보관함에서 다시 볼 수 있어요. 채팅에는 상담 내용을 보내지 않아요.', button: '내 상담 이어보기' },
  payment: { label: '결제 확인', href: '/records/', text: '결제한 상담은 보관함에 주문별로 모여 있어요. 결제 내역은 로그인한 화면에서 확인해 주세요.', button: '결제한 상담 확인하기' },
  support: { label: '문의', href: '/contact/', text: '문의는 고객센터 화면에서 남겨 주세요. 주문번호나 연락처를 채팅에 적지 않아도 돼요.', button: '문의 남기기' },
});
const sha256 = value => createHash('sha256').update(String(value)).digest('hex');
const codePattern = /^[0-9a-f]{32}$/;
/** 스킬 헤더 값 비교. 해시끼리 견주어 길이와 내용이 걸리는 시간으로 새지 않게 한다. */
export function sameSecret(given, expected) {
  const a = sha256(given || ''), b = sha256(expected || '');
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** 발화나 블록 이름에서 갈래를 고른다. 모르는 말은 갈래 없이 네 가지 버튼만 보여 준다. */
export function channelIntent(text) {
  const value = String(text || '').replace(/\s+/g, '');
  if (!value || value.length > 40) return '';
  if (/^(내상담이어보기|내결과보기|모든운세보기|보관함|카카오톡으로받기)$/.test(value)) return 'answers';
  if (/^(한질문상담(?:하기)?|질문하기|상담하기)$/.test(value)) return 'start';
  return Object.keys(CHANNEL_INTENTS).find(key => value === key || value.includes(CHANNEL_INTENTS[key].label.replace(/\s+/g, ''))) || '';
}

export async function createChannelHandoff(env, intent, now = Date.now()) {
  if (!Object.hasOwn(CHANNEL_INTENTS, intent)) return '';
  const code = randomBytes(16).toString('hex');
  await withMongoRetry(env, () => KakaoChannelHandoff.create({ _id: sha256(code), intent, expiresAt: new Date(now + HANDOFF_TTL_MS) }), { retries: 0 });
  return code;
}

/** 한 번만 쓸 수 있다. 쓰인 코드·지난 코드·모르는 코드는 같은 답(홈 안내)을 받는다. */
export async function consumeChannelHandoff(env, code, now = Date.now()) {
  if (!codePattern.test(String(code || ''))) return { code: 'HANDOFF_UNAVAILABLE' };
  const row = await withMongoRetry(env, () => KakaoChannelHandoff.findOneAndUpdate(
    { _id: sha256(code), usedAt: { $exists: false }, expiresAt: { $gt: new Date(now) } },
    { $set: { usedAt: new Date(now) } }, { new: true }).lean(), { retries: 0 });
  const intent = row && CHANNEL_INTENTS[row.intent];
  return intent ? { code: 'OK', href: intent.href } : { code: 'HANDOFF_UNAVAILABLE' };
}

/** 카카오 스킬 응답(2.0). 버튼은 웹 링크뿐이고 본문에 개인 내용이 없다. */
export function skillResponse(frontendBase, intent, code) {
  const base = String(frontendBase || '').replace(/\/+$/, '');
  const chosen = CHANNEL_INTENTS[intent];
  if (chosen && code) {
    return { version: '2.0', template: { outputs: [{ basicCard: { description: chosen.text,
      buttons: [{ action: 'webLink', label: chosen.button, webLinkUrl: `${base}${HANDOFF_OPEN_PATH}?c=${code}` }] } }] } };
  }
  return { version: '2.0', template: { outputs: [{ simpleText: { text: '무엇을 도와드릴까요? 아래에서 골라 주세요.' } }],
    quickReplies: Object.values(CHANNEL_INTENTS).map(item => ({ action: 'message', label: item.label, messageText: item.label })) } };
}

const noticeId = (source, recordId) => `${source}:${recordId}`;

/** 새로 신청한 주문만 받는다. 이미 끝난 결과에는 소급해서 보내지 않으므로 신청도 받지 않는다. */
export async function requestCompletionNotice(env, userId, source, recordId) {
  const found = await readRecord(String(userId), String(source), String(recordId), env);
  if (!found?.record) return { code: 'RECORD_NOT_FOUND' };
  if (['completed', 'saved', 'conversation', 'revoked'].includes(found.record.status)) return { code: 'ALREADY_DELIVERED' };
  await withMongoRetry(env, () => KakaoCompletionNotice.updateOne({ _id: noticeId(source, recordId) },
    { $setOnInsert: { userId: String(userId), source: String(source), recordId: String(recordId), status: 'requested' } }, { upsert: true }), { retries: 0 });
  return { code: 'OK' };
}

/**
 * 결과가 완성된 뒤 한 번 부른다. 신청이 없으면 아무 일도 하지 않는다.
 * `send` 는 승인된 알림톡 공급자 어댑터다. 없으면 보내지 않고 skipped 로 닫는다(나중에 몰아서 보내지 않는다).
 * 여러 번 불려도 requested → sending 전환은 한 번만 성공하므로 주문당 한 통을 넘지 않는다.
 */
export async function dispatchCompletionNotice(env, { source, recordId }, { send } = {}) {
  const _id = noticeId(source, recordId);
  const row = await withMongoRetry(env, () => KakaoCompletionNotice.findOneAndUpdate({ _id, status: 'requested' }, { $set: { status: 'sending' } }, { new: true }).lean(), { retries: 0 });
  if (!row) return 'none';
  const close = (status, reason) => withMongoRetry(env, () => KakaoCompletionNotice.updateOne({ _id, status: 'sending' },
    { $set: { status, ...(reason ? { reason } : {}), ...(status === 'sent' ? { sentAt: new Date() } : {}) } }), { retries: 0 });
  if (typeof send !== 'function') { await close('skipped', 'provider_unavailable'); return 'skipped'; }
  try {
    // 어댑터에는 누구의 어느 주문인지만 넘긴다. 질문·결과 본문은 넘기지 않는다.
    // 어댑터는 true/false 나 { ok, reason } 를 돌려준다. 번호가 없으면 no_phone 처럼 사유를 남긴다.
    const out = await send({ userId: row.userId, source: row.source, recordId: row.recordId });
    const ok = out === true || out?.ok === true;
    await close(ok ? 'sent' : 'failed', ok ? '' : String(out?.reason || 'provider_rejected').slice(0, 40));
    return ok ? 'sent' : 'failed';
  } catch {
    // 재시도하면 같은 알림이 두 번 갈 수 있다. 실패로 닫고 다시 보내지 않는다.
    await close('failed', 'provider_error');
    return 'failed';
  }
}

export const COMPLETION_NOTICE_MAX_AGE_MS = 72 * 3600 * 1000;
const COMPLETION_NOTICE_BATCH = 20;

/**
 * 크론이 부른다. 신청된 알림 중 결과가 완성된 것만 한 통씩 보낸다. 스위치가 꺼져 있으면 DB 도 보지 않는다.
 * 72시간 안에 완성되지 않은 신청은 보내지 않고 닫는다(늦게 몰아서 보내지 않는다).
 * 환불·회수된 결과는 readRecord 가 막으므로 보내지 않고 닫는다.
 */
export async function runCompletionNoticeSweep(env, { send, now = Date.now(), limit = COMPLETION_NOTICE_BATCH } = {}) {
  if (!kakaoDeliveryOn(env, 'KAKAO_COMPLETION_NOTICE')) return { scanned: 0, outcomes: [] };
  const rows = await withMongoRetry(env, () => KakaoCompletionNotice.find({ status: 'requested' })
    .select('_id userId source recordId createdAt').sort({ createdAt: 1 }).limit(limit).lean(), { retries: 0 });
  const outcomes = [];
  for (const row of rows) {
    const closeAs = reason => withMongoRetry(env, () => KakaoCompletionNotice.updateOne({ _id: row._id, status: 'requested' },
      { $set: { status: 'skipped', reason } }), { retries: 0 });
    if (now - new Date(row.createdAt).getTime() > COMPLETION_NOTICE_MAX_AGE_MS) { await closeAs('expired'); outcomes.push('expired'); continue; }
    let found = null;
    try { found = await readRecord(String(row.userId), String(row.source), String(row.recordId), env); }
    catch (error) { if (error?.code === 'RESULT_REVOKED') { await closeAs('revoked'); outcomes.push('revoked'); continue; } outcomes.push('error'); continue; }
    if (!found?.record) { await closeAs('not_found'); outcomes.push('not_found'); continue; }
    if (found.record.status === 'revoked') { await closeAs('revoked'); outcomes.push('revoked'); continue; }
    if (!isCompleteRecord(found.record)) { outcomes.push('waiting'); continue; }
    outcomes.push(await dispatchCompletionNotice(env, { source: row.source, recordId: row.recordId }, { send }));
  }
  return { scanned: rows.length, outcomes };
}
