// 컨셉 상담 화면 스위치. false 면 카탈로그·정적 경로·사이트맵 어디에도 컨셉 상담이 나오지 않는다.
// true 로 바꾸면 /consultations/<id>/ 화면이 생긴다. 판매 자체는 서버 플래그 CONCEPT_CONSULT_V1 이 따로 막는다.
// 설계: docs/plans/concept-consult/02-framework.md 10절.
export const CONCEPT_CONSULT_SCREENS = false;
