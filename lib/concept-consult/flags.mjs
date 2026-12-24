// 컨셉 상담 화면 스위치. false 면 카탈로그·정적 경로·사이트맵 어디에도 컨셉 상담이 나오지 않는다.
// 켜지면 /consultations/<id>/ 화면이 생긴다. 판매 자체는 서버 플래그 CONCEPT_CONSULT_V1 이 따로 막는다.
// 2026-12-24 사용자 승인: 스테이징 빌드에서만 켠다. 배포 워크플로의 staging 잡만 이 변수를 넘기고
// (.github/workflows/cloudflare-pages-deploy.yml), 운영 빌드에는 값이 없어 꺼진 채로 남는다.
// 운영에서 열 때는 이 줄을 true 로 바꾸는 별도 결정이 필요하다.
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
