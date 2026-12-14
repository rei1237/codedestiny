// 2026-12-15 consultation-voice, 사용자 결정 D1 "지금 방식 그대로 명시": 상담 뒤 리포트를 지금 동작 그대로 적는다.
// 근거(코드 확인): 이미지 리포트는 COMPLETED 결과 화면에서 저장된 장의 하이라이트·처방으로 브라우저가 그린다(LLM 호출 없음,
// _lib/image-report.ts). 보관함 "이미지 리포트 만들기"는 결과의 #image-report 로 간다(Library.tsx). 요약 리포트 공유 링크는
// 동의한 뒤에만 만들고 30일 뒤 닫힌다(worker/yeongnyangi/report-share.js). 동작이 바뀌면 이 문구도 같이 고친다.
export const YEONGNYANGI_REPORT_PROMISE='상담이 끝나면 AI 상담사 영냥이가 쓴 상담 내용에서 장별 하이라이트와 처방을 골라 정리한 이미지 리포트를 결과 화면에서 바로 받아요. 보관함에서도 언제든 다시 만들 수 있고, 원하면 30일 동안 열리는 요약 리포트 공유 링크도 만들 수 있어요.';
/** 상세 이미지 manifest 의 notice(상담 전 안내, 합니다체)에 붙이는 같은 약속. */
export const YEONGNYANGI_REPORT_NOTICE='상담이 끝나면 AI 상담사 영냥이가 쓴 상담 내용에서 장별 하이라이트와 처방을 골라 정리한 이미지 리포트를 결과 화면에서 바로 받고, 보관함에서도 다시 만들 수 있습니다.';
/** 결과 화면의 AI 생성 표기 한 줄(정본 6항). 웹 한국어 결과와 toss 결과에 같은 문장을 쓴다. */
export const YEONGNYANGI_AI_RESULT_NOTE='AI가 작성한 상담 결과예요.';
