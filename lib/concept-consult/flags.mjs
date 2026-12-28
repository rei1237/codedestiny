// 컨셉 상담 화면 목록. 카탈로그에 오른 상품만 /consultations/<id>/ 화면이 생긴다.
// 판매를 열어도 검색에는 싣지 않는다: /consultations/* 는 색인 원장·_headers·페이지 메타가 함께 noindex 다.
// 운영에는 아래 CONCEPT_LIVE_PRODUCT_IDS 만 나오고, 나머지는 스테이징 빌드에서만 본다. 배포 워크플로의
// staging 잡만 이 변수를 넘긴다(.github/workflows/cloudflare-pages-deploy.yml).
// 판매 자체는 서버 변수 CONCEPT_CONSULT_V1(worker/wrangler.toml)이 연다. 상품을 더 열 때는 두 목록을 함께 고친다.
// 설계: docs/plans/concept-consult/02-framework.md 10절.
// 워커 번들과 브라우저 모듈도 이 파일을 싣는다(상품 카탈로그 경유). process 가 없는 실행 환경에서 꺼짐으로 읽는다.
function readScreenSwitch() {
  try {
    return process.env.NEXT_PUBLIC_CONCEPT_CONSULT_SCREENS === "staging";
  } catch {
    return false;
  }
}

export const CONCEPT_CONSULT_SCREENS = readScreenSwitch();

/** 운영에서 파는 상품. 2026-12-28 사용자 승인: 기존 4종만 연다. */
export const CONCEPT_LIVE_PRODUCT_IDS = Object.freeze(['money-bowl', 'nine-charm', 'reunion-reading', 'marriage-secret']);
