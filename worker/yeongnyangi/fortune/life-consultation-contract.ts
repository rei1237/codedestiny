// Pure public metadata; generation and purchase descriptions share this contract.
export const LIFE_CONSULTATION_VERSION='life-consultation-20261130';
// Fusion (모둠·오마카세) accuracy layer, chosen at preparation only behind a default-off flag. editorialVersion stays
// LIFE_CONSULTATION_VERSION so every existing life-chapter branch keeps working; stored chapters never gain this field.
export const LIFE_ACCURACY_VERSION='life-consultation-20261203';
export const LIFE_ACCURACY_FLAG='YEONGNYANGI_LIFE_ACCURACY_V2_ENABLED';
export const lifeAccuracyEnabled=(env?:object|null)=>String((env as Record<string,unknown>|null|undefined)?.[LIFE_ACCURACY_FLAG]??'').toLowerCase()==='true';
export const LIFE_CHAPTER_COUNTS={mackerel:8,salmon:14,flounder:19,tuna:30,assorted:35,omakase:45} as const;
export const LIFE_TIER_SCOPES={
 mackerel:'질문의 답과 기질·일·돈·관계·회복·현재 흐름·첫 행동',
 salmon:'기본 상담에 감정·가족·협력의 경계·배움·생활환경·선택지 비교 추가',
 flounder:'연어 상담에 영역 간 충돌·실제 대화·감수할 부담·상황별 대응·판단 변경 신호 추가',
 tuna:'광어 상담에 장기 성장·자원 관리·관계 합의·도움 요청·회복 습관·전환과 생활 계획 심화',
 assorted:'참치의 삶의 영역에 두 체계별 전문 해석과 공통점·차이 비교 추가',
 omakase:'참치의 삶의 영역에 여섯 체계별 전문 해석·공통점·상충 이유·통합 실행 추가',
} as const;
