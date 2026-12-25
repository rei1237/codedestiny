// 상담 완료 알림톡. 신청한 주문의 결과가 완성되면 계정 휴대폰 번호로 한 통 보낸다.
// 🔴 본문은 승인받은 템플릿과 글자 하나까지 같아야 한다. 고치려면 템플릿을 다시 심사받고 이 값과 문서를 함께 바꾼다.
// 🔴 질문·결과·주문번호·이름·서비스 이름은 싣지 않는다. 잠금 화면 미리보기로 새기 때문이다.
// 🔴 문자(SMS) 대체 발송은 끈다(disableSms). 카카오톡이 없는 번호는 받지 못하고, 비용도 추가로 나가지 않는다.
// 발송 대행은 솔라피(SOLAPI) 기준이다. 가입과 발신 프로필·템플릿 등록은 무료이고, 발송한 건수만큼만 충전금에서 빠진다.
// 켜는 순서는 docs/context/kakao-completion-alimtalk.md 에 있다.
import { createHmac, randomBytes } from 'node:crypto';
import { withMongoRetry } from './db.js';
import { User } from './models.js';
import { decryptPhoneNumber } from './pii-crypto.js';
import { getEnv } from './env.js';
import { kakaoDeliveryOn } from './kakao-delivery-flags.js';

export const ALIMTALK_ENDPOINT = 'https://api.solapi.com/messages/v4/send';

/**
 * 승인 신청한 템플릿 그대로. pfId·templateId 는 비밀값이 아니라 여기 둔다(워커 바인딩 예산이 꽉 차 있다).
 * 승인 전에는 빈 값이고, 빈 값이면 발송 어댑터가 만들어지지 않는다.
 */
export const COMPLETION_ALIMTALK = Object.freeze({
  pfId: '',
  templateId: '',
  // 대행사가 요구하면 등록한 발신번호. 문자 대체를 끄므로 문자는 나가지 않는다.
  senderNumber: '',
  text: '[꿀꿀 운세] 신청하신 상담이 준비됐어요.\n\n결제하신 계정으로 로그인하면 보관함에서 바로 확인할 수 있어요.\n\n※ 이 메시지는 상담 완료 알림을 신청하신 분께만 한 번 발송됩니다.',
  button: Object.freeze({ buttonType: 'WL', buttonName: '상담 보러 가기', linkMo: 'https://code-destiny.com/records/', linkPc: 'https://code-destiny.com/records/' }),
});

/** `apiKey:apiSecret` 한 줄. 바인딩 하나로 두 값을 싣는다. */
function solapiCredentials(env) {
  const raw = String(getEnv(env, 'ALIMTALK_SOLAPI_KEY') || '');
  const at = raw.indexOf(':');
  if (at <= 0 || at === raw.length - 1) return null;
  return { apiKey: raw.slice(0, at), apiSecret: raw.slice(at + 1) };
}

/** 솔라피 HMAC-SHA256 인증 머리말. 서명 = HMAC(secret, date + salt). */
export function solapiAuthorization({ apiKey, apiSecret }, date = new Date().toISOString(), salt = randomBytes(16).toString('hex')) {
  const signature = createHmac('sha256', apiSecret).update(date + salt).digest('hex');
  return `HMAC-SHA256 apiKey=${apiKey}, date=${date}, salt=${salt}, signature=${signature}`;
}

/** 화면의 신청 버튼과 신청 경로가 함께 보는 준비 상태. 스위치만 켜고 템플릿이 없으면 신청을 받지 않는다. */
export const completionNoticeReady = env => !!createCompletionAlimtalkSender(env);

/** 받을 번호. 결제 때 받아 암호화해 둔 계정 번호만 쓴다. 없으면 보내지 않는다. */
export async function noticePhone(env, userId) {
  const user = await withMongoRetry(env, () => User.findById(userId).select('phoneNumber').lean(), { retries: 0 });
  return decryptPhoneNumber(user?.phoneNumber || '', env);
}

/**
 * dispatchCompletionNotice 에 넘길 발송 함수. 스위치·승인 템플릿·자격 증명 중 하나라도 없으면 null 이다.
 * 결과는 { ok, reason } — 재시도하지 않는다(응답만 늦은 첫 요청이 이미 전달됐다면 두 통이 간다).
 */
export function createCompletionAlimtalkSender(env, { fetchImpl = fetch, template = COMPLETION_ALIMTALK } = {}) {
  if (!kakaoDeliveryOn(env, 'KAKAO_COMPLETION_NOTICE')) return null;
  const credentials = solapiCredentials(env);
  if (!credentials || !template.pfId || !template.templateId) return null;
  return async ({ userId }) => {
    const to = await noticePhone(env, userId);
    if (!to) return { ok: false, reason: 'no_phone' };
    const response = await fetchImpl(ALIMTALK_ENDPOINT, {
      method: 'POST', redirect: 'error',
      headers: { Authorization: solapiAuthorization(credentials), 'Content-Type': 'application/json' },
      // 본문·버튼은 대행사에 등록된 템플릿 것을 쓴다. 여기서 다시 실으면 한 글자만 달라도 거절된다.
      body: JSON.stringify({ message: { to, ...(template.senderNumber ? { from: template.senderNumber } : {}),
        kakaoOptions: { pfId: template.pfId, templateId: template.templateId, disableSms: true } } }),
    });
    const data = await response.json().catch(() => null);
    // 접수(2000)만 성공으로 본다. 실제 도착 여부는 대행사 콘솔의 발송 결과로 확인한다.
    return response.ok && String(data?.statusCode || '') === '2000' ? { ok: true } : { ok: false, reason: 'provider_rejected' };
  };
}
