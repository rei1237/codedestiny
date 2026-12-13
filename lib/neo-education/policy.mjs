import { hasNeoEducationReviewEvidence, neoEducationInstant } from './launch.mjs';
// Product-specific supplement, effective 2026-12-13 by operator decision (2026-12-13 user instruction to open sales).
export const NEO_EDUCATION_POLICY_VERSION = 'neo-education-supplement-2026-12-13';
export const NEO_EDUCATION_POLICY = Object.freeze({
  version: NEO_EDUCATION_POLICY_VERSION,
  status: 'effective', effectiveAt: '2026-12-13', reviewedAt: '2026-12-13', featureKey: 'neo-education-career',
  notice: '네오의 별빛 진로 지도에만 적용되는 상품 이용·개인정보 안내입니다. 자녀 정보는 아래 동의 절차를 거친 뒤에만 처리합니다.',
  aiNotice: '생성형 AI가 계산된 명리 근거와 선택형 답변을 바탕으로 작성하는 참고용 콘텐츠입니다.',
  resultLabel: 'AI가 생성한 해석 · 전통 명리와 일반 교육정보를 구분해 읽어 주세요.',
  scopeNotice: '아이의 지능·학습장애·성적·합격 가능성이나 적성을 판정하지 않습니다. 입학·채용·선발·학생 평가 자료로 사용할 수 없습니다.',
  sections: Object.freeze([
    { id: 'purpose', title: '무엇을 제공하나요?', paragraphs: [
      '전통 명리의 상징적 해석과 일반적인 학습·진로 탐색 정보를 담은 11장 리포트입니다. 출생 시각을 알면 자미두수 명반과 사주 대운·자미두수 대한의 흐름도 함께 읽습니다. 관심과 행동을 살펴보는 대화 자료이며 교육·심리 진단이나 전문 상담을 대신하지 않습니다.',
      'AI 해석에는 오류가 있을 수 있습니다. 실제 아이의 말과 경험을 먼저 살펴보고, 진학·교육의 중요한 선택은 최신 공식 정보와 필요한 전문가의 도움으로 확인해 주세요.',
    ] },
    { id: 'age-consent', title: '구매자와 아이의 동의는 별개입니다', paragraphs: [
      '구매자는 만 19세 이상의 법정대리인(부모 또는 후견인)임을 표시하고, 자녀 정보의 수집·이용과 국외 이전에 동의합니다. 프로필 소유나 확인란 선택만으로 처리를 시작하지 않습니다.',
      '만 14세 미만 자녀는 개인정보 보호법 제22조의2와 시행령 제17조의2 제1항 제2호에 따라 법정대리인 명의 카드로 결제해 카드정보를 제공하는 방법으로 법정대리인의 동의를 확인합니다. 서버가 카드 결제를 확인한 뒤에만 리포트를 만들며, 확인되지 않으면 생성 없이 원 결제를 취소합니다.',
      '만 14세 이상 자녀는 본인이 직접 동의해야 합니다. 자녀의 이메일로 1회용 동의 링크를 보내고, 자녀가 동의한 경우에만 신청할 수 있습니다. 이메일 주소는 발송에만 쓰고 저장하지 않습니다. 동의가 확인되지 않으면 개인정보 없는 일반 예시를 볼 수 있습니다.',
    ] },
    { id: 'minimal-data', title: '필요한 정보만 사용합니다', paragraphs: [
      '기존 프로필을 별명으로 구분하고 학령, 생시의 확실성, 선택형 관심·관찰 답변을 사용합니다. 선택 질문은 건너뛸 수 있습니다. 부모 관찰, 아이의 직접 표현, 부모의 관심사는 서로 구분합니다.',
      '실명·학교명·연락처·성적표·사진·건강·소득 정보나 자유 서술을 받지 않습니다. AI 생성 입력에는 이름·별명·원 생년월일시·출생지·계정 및 자녀 식별자를 보내지 않습니다. 계산된 명식도 개인정보로 보호합니다.',
    ] },
    { id: 'providers', title: '외부 처리와 보관 안내', paragraphs: [
      '리포트 작성은 Google LLC(미국)의 Gemini API(유료 등급)가 처리합니다. 이전 항목은 계산된 명리 근거·학령·선택 응답이며, 이름·별명·생년월일시·출생지·계정 정보는 보내지 않습니다. 리포트를 작성할 때 암호화 통신으로 전송합니다. 유료 API 약관에 따라 제품 개선·모델 학습에 쓰이지 않으며, Google의 오남용 감시를 위해 제한된 기간만 보관될 수 있습니다. 서비스 운영 인프라는 Cloudflare(미국)이며 사이트 개인정보처리방침에 함께 고지합니다.',
      '자녀 입력 원문은 결과 제공 후 30일에 최소화하고, 동의 기록은 5년간 보관합니다(전자상거래 거래기록 보존 기간과 같음). 완성 리포트는 구매 결과 보존 원칙에 따라 서비스 유지 기간 동안 보관하며, 삭제·철회를 요청하면 지체 없이 처리합니다.',
    ] },
    { id: 'delivery', title: '결제와 결과 제공을 구분합니다', paragraphs: [
      '판매가 열리면 결제 확인 후 서버에서 생성·검증·저장을 진행하며, 결제 확인 당일(한국시간 자정 전)까지 완성 리포트를 제공합니다. 결과에 접근할 수 있을 때 제공 완료로 표시합니다. 생성 시작만으로 제공 완료 또는 청약철회 불가 상태가 되지 않습니다.',
      '완료된 결과는 저장된 원문으로 다시 볼 수 있습니다. 신규 판매 중단, 가격 변경 또는 이용권 만료만으로 기존 구매 결과를 숨기거나 다시 결제하도록 하지 않습니다. 정상 환급·탈퇴·적법한 삭제 요청에 따른 처리는 별도입니다.',
    ] },
    { id: 'withdrawal', title: '취소·환급과 법정 권리', paragraphs: [
      '결과 접근 가능 전에는 취소 요청을 받을 수 있도록 설계합니다. 접근 가능 후에도 미제공·오류·표시 또는 계약과 다른 이행에 대한 정당한 청약철회·환급 권리는 유지됩니다. AI 콘텐츠라는 이유로 책임을 일괄 면제하거나 환급을 일률적으로 거절하지 않습니다.',
      '청약철회 기산점과 제한은 실제 제공 사실, 사전 고지 및 관련 법령에 따라 판단합니다. 단건 결제는 원 결제수단, 이용권·월정석은 원 사용 증빙에 따라 처리하며, 복원 또는 PG 확인 전 환급 완료로 표시하지 않습니다.',
      '개인정보 동의 철회와 거래 취소는 구분해 접수합니다. 철회 후에는 추가 정보 처리와 생성을 막고 미제공 결과·거래 상태를 함께 확인합니다. 동의 철회만으로 모든 거래의 자동 환급을 약속하지 않습니다.',
    ] },
    { id: 'rights', title: '정보 열람·철회·삭제', paragraphs: [
      '적절한 본인 또는 대리권 확인 후 자녀 정보의 열람·정정·삭제·처리정지와 동의 철회를 요청할 수 있습니다. 자녀별로 구분하며 다른 자녀의 결과에 섞어 적용하지 않습니다.',
      '생성 입력·원문·공유·캐시와 거래상 법정 보존 증빙을 구분합니다. 처리 중단과 삭제 범위, 보존 사유 및 처리 결과를 안내하며 보존 필요성을 이유로 모든 상담 내용을 일괄 보관하지 않습니다.',
      '탈퇴 요청에 이 상품의 미결 결제나 환급이 남아 있으면 자녀 정보 처리와 생성을 중단하고 네오 상담 입력·원문을 먼저 삭제합니다. 정산에 필요한 원 거래 증빙을 보존하는 동안 계정 탈퇴 완료는 보류되며, 구매 내역과 고객센터에서 상태를 확인할 수 있습니다. 정산 후 다시 탈퇴할 수 있습니다.',
    ] },
    { id: 'version', title: '적용 시점과 기존 구매', paragraphs: [
      '이 안내는 2026년 12월 13일부터 네오의 별빛 진로 지도에만 적용되는 보충 정책이며 다른 서비스의 약관을 바꾸지 않습니다. 주문마다 당시의 상품·정책·동의 버전을 남깁니다.',
      '새 문구로 기존 구매자의 권리나 법정 청약철회·환급 권리를 소급하여 줄이지 않습니다. 서비스 한계 설명도 법령상 배제할 수 없는 책임을 면제하는 조항이 아닙니다.',
    ] },
  ]),
});

// These are deployment review prerequisites, never browser-supplied consent flags.
export const NEO_EDUCATION_POLICY_ACTIVATION_REQUIREMENTS = Object.freeze([
  'site-terms-child-scope', 'child-privacy-notice', 'adult-and-subject-verification',
  'processor-contracts', 'overseas-transfer-basis', 'provider-retention-and-training',
  'input-and-consent-retention', 'withdrawal-and-delivery-notice', 'ai-impact-review',
  'rights-and-deletion-operations',
]);
export const NEO_EDUCATION_POLICY_REVIEW = Object.freeze(Object.fromEntries(
  NEO_EDUCATION_POLICY_ACTIVATION_REQUIREMENTS.map(key => [key, Object.freeze({ status: 'confirmed',
    // Operator-accepted 2026-12-13 (user instruction to open sales); no external legal review on file.
    evidenceReference: `operator-accepted-2026-12-13:${key}:docs/handoff/sales-open-all-services-2026-12-13.md`,
    reviewedAt: '2026-12-13', policyVersion: NEO_EDUCATION_POLICY_VERSION })]),
));
export function neoEducationPolicyActivation({ policy = NEO_EDUCATION_POLICY, review = NEO_EDUCATION_POLICY_REVIEW, now = new Date() } = {}) {
  const blockers = NEO_EDUCATION_POLICY_ACTIVATION_REQUIREMENTS.filter(key =>
    !hasNeoEducationReviewEvidence(review?.[key], policy?.version, now));
  const effective = neoEducationInstant(policy?.effectiveAt), current = neoEducationInstant(now);
  if (policy?.version !== NEO_EDUCATION_POLICY_VERSION || policy?.status !== 'effective'
    || !Number.isFinite(effective) || !Number.isFinite(current) || effective > current) blockers.unshift('policy-not-effective');
  return { allowed: blockers.length === 0, policyVersion: NEO_EDUCATION_POLICY_VERSION, blockers };
}
