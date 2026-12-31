// 스테이징은 모든 컨셉 상담을 검수한다. 운영은 공개가 결정된 상품만 정적 경로를 만든다.
// saju-tier 는 판매를 마쳤고(retired) 산 사람이 결과를 다시 여는 경로로만 남긴다. 새 구매는 success-path 가 받는다.
// 판매 플래그 CONCEPT_CONSULT_V1 과 따로 관리해, 판매가 중지돼도 구매한 결과를 다시 열 수 있다.
// 기존 4종은 2026-12-28, 신규 4종은 2026-12-30 사용자 승인으로 열었다. 상품을 더할 때는 worker/wrangler.toml 의 판매 목록과
// scripts/verify-worker-config-parity.mjs 의 승인 목록도 함께 고친다. 앱 번들에서는 이 목록의 화면을 뺀다(웹 판매만).
export const PUBLIC_CONCEPT_IDS = Object.freeze(["feng-shui", "money-bowl", "nine-charm", "reunion-reading", "marriage-secret", "success-path", "saju-tier", "crush-reading", "slump-reading", "noble-and-foe"]);

// 워커 번들과 브라우저 모듈도 이 파일을 싣는다(상품 카탈로그 경유). process 가 없는 실행 환경에서 꺼짐으로 읽는다.
function readScreenSwitch() {
  try {
    return process.env.NEXT_PUBLIC_CONCEPT_CONSULT_SCREENS === "staging";
  } catch {
    return false;
  }
}

export const CONCEPT_CONSULT_SCREENS = readScreenSwitch();
