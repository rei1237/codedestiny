// Pure public metadata; generation and purchase descriptions share this contract.
export const LIFE_CONSULTATION_VERSION='life-consultation-20261130';
// Fusion (모둠·오마카세) accuracy layer, chosen at preparation only behind a default-off flag. editorialVersion stays
// LIFE_CONSULTATION_VERSION so every existing life-chapter branch keeps working; stored chapters never gain this field.
export const LIFE_ACCURACY_VERSION='life-consultation-20261203';
export const LIFE_ACCURACY_FLAG='YEONGNYANGI_LIFE_ACCURACY_V2_ENABLED';
// 질문 갈래 구성(2026-12-18 사용자 선택 "질문 중심 7장", "고등어 먼저"). 단일 체계 질문 상담의 일·돈·사랑 장을 질문 종류별 세 갈래
// 장으로 바꾸고, 장마다 되풀이되던 근거·실천 소절은 마지막 장에서 한 번만 쓴다. 장 수·총 분량·가격은 그대로다.
// 값은 등급 id CSV(mackerel 등), 'true' 는 전부. 새 주문을 준비할 때만 읽고 장 구성은 주문에 저장되므로, 끄면 새 주문부터 옛 구성이다.
export const QUESTION_BRANCHES_VERSION='question-branches-20261218';
export const QUESTION_BRANCHES_FLAG='YEONGNYANGI_QUESTION_BRANCHES_V1';
export const questionBranchesOn=(value:unknown,fishId:string)=>{const raw=String(value??'').trim();return raw==='true'||raw.split(',').map(part=>part.trim()).includes(fishId);};
export const lifeAccuracyEnabled=(env?:object|null)=>String((env as Record<string,unknown>|null|undefined)?.[LIFE_ACCURACY_FLAG]??'').toLowerCase()==='true';
// D6 (2026-12-15 "일반 확장 장만 줄이기"): single-system question books no longer carry the generic health, living-environment,
// smooth/blocked scenario, unused-strength, asking-for-help and (single tuna) long-growth chapters, and tarot also drops the
// current-flow chapter. These lines are shared by every system (checkout picker, FAQ, fish chooser), so they name only chapters
// every system still delivers. Chapter counts come from questionChapterCount in consultation-expansion, not from a table here.
export const LIFE_TIER_SCOPES={
 mackerel:'기질과 질문의 답, 질문을 세 갈래로 깊게 읽기, 근거 정리와 첫 행동',
 salmon:'기본 상담에 감정·가족·협력의 경계·배움·선택지 비교 추가',
 flounder:'연어 상담에 영역 간 충돌·실제 대화·감수할 부담·판단 변경 신호 추가',
 tuna:'광어 상담에 자원 관리·관계 합의·회복 습관·전환과 생활 계획 심화',
 assorted:'참치의 삶의 영역에 두 체계별 전문 해석과 공통점·차이 비교 추가',
 omakase:'참치의 삶의 영역에 여섯 체계별 전문 해석·공통점·상충 이유·통합 실행 추가',
} as const;
