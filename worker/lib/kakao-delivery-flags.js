// 카카오 수령 기능 스위치. 사용자가 직접 요청하는 '나에게 보내기'만 기본으로 켠다.
// 🔴 [vars] 에 올리지 않는다 — 워커 텍스트 바인딩 예산이 꽉 차 있다(scripts/lib/worker-binding-budget.mjs).
//    켜기는 이 표의 값을 'true' 로 바꾸는 커밋 + 운영 승격, 되돌리기는 그 커밋의 revert 다.
//    로컬·테스트는 같은 이름의 env 로 덮을 수 있다(.dev.vars).
// 켜기 전에 카카오 쪽 준비가 끝나야 한다:
//   KAKAO_MEMO_SEND         카카오 개발자 콘솔 동의항목 '카카오톡 메시지 전송(talk_message)' 선택 동의 설정
//   KAKAO_COMPLETION_NOTICE 완성 알림. 같은 talk_message 동의로 '나와의 채팅'에 보낸다(KAKAO_MEMO_SEND 도 켜져 있어야 한다).
//                           알림톡·발송 대행·비용 없음(2026-12-25 사용자 결정: "솔라피 없이", "나에게 보내기면 충분")
//   KAKAO_CHATBOT_SKILL     채널 챗봇 스킬 서버 등록
import { getEnv } from './env.js';

export const KAKAO_MEMO_SCOPE = 'talk_message';

export const KAKAO_DELIVERY_FLAGS = Object.freeze({
  KAKAO_MEMO_SEND: 'true',
  KAKAO_COMPLETION_NOTICE: 'true',
  KAKAO_CHATBOT_SKILL: 'false',
});

export function kakaoDeliveryOn(env, key) {
  if (!(key in KAKAO_DELIVERY_FLAGS)) return false;
  return (getEnv(env, key) || KAKAO_DELIVERY_FLAGS[key]) === 'true';
}
