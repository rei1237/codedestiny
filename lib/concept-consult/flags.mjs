// 스테이징은 모든 컨셉 상담을 검수한다. 운영은 공개가 결정된 상품만 정적 경로를 만든다.
// 판매 플래그 CONCEPT_CONSULT_V1 과 따로 관리해, 판매가 중지돼도 구매한 결과를 다시 열 수 있다.
export const PUBLIC_CONCEPT_IDS = Object.freeze(["feng-shui"]);

// 워커 번들과 브라우저 모듈도 이 파일을 싣는다(상품 카탈로그 경유). process 가 없는 실행 환경에서 꺼짐으로 읽는다.
function readScreenSwitch() {
  try {
    return process.env.NEXT_PUBLIC_CONCEPT_CONSULT_SCREENS === "staging";
  } catch {
    return false;
  }
}

export const CONCEPT_CONSULT_SCREENS = readScreenSwitch();
