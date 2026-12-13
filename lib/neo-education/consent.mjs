// Shared consent notice for 네오의 별빛 진로 지도. Server and UI show the same versioned text.
// Legal basis (2026-12-13 operator decision, 개인정보 보호법 제22조의2·시행령 제17조의2):
// - under 14: the legal representative consents on this page and is confirmed by providing card
//   information (card single payment, 시행령 제17조의2 제1항 제2호). Generation starts only after
//   the server confirms that card payment.
// - 14 or older: the child (data subject) consents personally through a one-time email link.
export const NEO_EDUCATION_CONSENT_NOTICE_VERSION = 'neo-education-child-notice-2026-12-13';
export const NEO_EDUCATION_SUBJECT_LINK_HOURS = 72;

export const NEO_EDUCATION_CONSENT_NOTICE = Object.freeze({
  version: NEO_EDUCATION_CONSENT_NOTICE_VERSION,
  title: '자녀 개인정보 수집·이용 및 국외 이전 동의',
  items: Object.freeze([
    Object.freeze({ label: '수집 항목', text: '자녀 별명, 이미 저장된 프로필의 생년월일·출생 시각·성별·출생지(계산용), 학령, 선택형 관심·관찰 응답' }),
    Object.freeze({ label: '이용 목적', text: '사주·자미두수 계산과 학습·진로 탐색 리포트 작성, 결과 저장과 재열람, 취소·환급 처리' }),
    Object.freeze({ label: '보유 기간', text: '입력 원문은 결과 제공 후 30일에 최소화하고, 완성 리포트는 서비스 유지 기간 동안 보관합니다. 동의 기록은 5년간 보관합니다. 삭제·철회를 요청하면 지체 없이 처리합니다.' }),
    Object.freeze({ label: '국외 이전', text: 'Google LLC(미국)의 Gemini API에 리포트 작성 시 계산된 명리 근거와 선택 응답만 암호화 통신으로 전송합니다. 이름·별명·생년월일시·출생지·계정 정보는 보내지 않습니다. 유료 API 약관에 따라 제품 개선·모델 학습에 쓰이지 않으며, Google의 오남용 감시를 위해 제한된 기간만 보관될 수 있습니다.' }),
    Object.freeze({ label: '거부 권리', text: '동의를 거부할 수 있습니다. 거부하면 개인화 리포트를 만들 수 없고, 개인정보 없이 일반 예시만 볼 수 있습니다.' }),
  ]),
  guardian: Object.freeze([
    '저는 이 자녀의 법정대리인(부모 또는 후견인)이며 만 19세 이상입니다.',
    '만 14세 미만 자녀는 법정대리인 확인을 위해 법정대리인 명의 카드로만 결제합니다(개인정보 보호법 시행령 제17조의2).',
  ]),
  subject: '만 14세 이상 자녀는 본인이 직접 동의해야 합니다. 자녀의 이메일로 동의 링크를 보내고, 자녀가 동의한 뒤에 상담을 신청할 수 있습니다.',
});

export const neoEducationAgeBandLabel = band => band === 'under-14' ? '만 14세 미만' : band === '14-18' ? '만 14~18세' : band === 'adult' ? '성인' : '';
