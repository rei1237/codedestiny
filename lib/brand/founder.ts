// Career supplied by the founder.
// This describes the service creator, not a human review of each AI result.
export const founder = {
  credential: '10년 경력 운세 상담사·명리학자가 만든 서비스',
  // 첫 화면·푸터 한 줄. "설계"만 쓴다 — 결과마다 사람이 검토한다는 뜻의 "감수"는 쓰지 않는다.
  byline: '10년 경력 명리학자 박병하가 설계한 사주 상담',
  // 근거: 네오 1:1 상담의 실제 판매가(1회 30만원). 1:1 상담과 천원 상담(계산 엔진+AI 해설)은 다른 상품이라 노출처마다 고지를 함께 둔다.
  offerHeadline: (price: string) => `1회 30만원 1:1 상담으로 풀던 사주를, 이제 ${price}에`,
  method: '현장 상담 경험을 서비스에 담았습니다. 각 체계의 계산 결과를 바탕으로 AI가 해설하며, 상담사가 결과마다 직접 답하는 방식은 아닙니다.',
  // 유료 상세의 고지 한 묶음 첫 줄(2026-12-07 Phase 4, 결정 1). byline·method 와 같은 사실만 쓴다 — 설계는 사람, 글은 AI.
  detailTrust: '풀이 방식은 10년 경력 명리학자 박병하가 설계했고, 글은 AI가 내 정보로 계산한 결과를 바탕으로 써요.',
} as const;
