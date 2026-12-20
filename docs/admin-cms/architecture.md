# 꿀꿀운세 운영 관리 구조

웹은 Next.js 정적 export와 기존 HTML·JavaScript 화면을 함께 사용한다. Cloudflare Pages가 HTML과 정적 자산을 제공하고 /api 요청은 Worker로 보낸다. MongoDB Atlas의 기존 회원, 결제, 상담, CMS 모델과 R2 이미지 저장소를 재사용한다.

## 역할별 진입점

| 경로 | 책임 |
| --- | --- |
| /admin/login/ | 기존 관리자 비밀번호 확인과 운영 세션 발급 |
| /admin/ | 운영 대시보드와 기존 메뉴 |
| /?edit=1 | 현재 홈페이지 편집 |
| /admin/screen-qa/?edit=1 | 별도 연습용 홈 제목과 설명 발행·복원 |
| /admin/cms/ | 기존 콘텐츠 관리와 빌드형 콘텐츠 |
| /admin/orders/ | 구매 및 취소 관리 |
| /admin/result-review/ | 구매 기준 검수, 완료 기록 조회 |
| /admin/result-review/recovery/ | 문제가 있는 구매 집중 확인 |
| /?edit=history | 발행 이력과 복원 |
| /admin/audit/ 및 /admin/settings/ | 운영 기록 및 현재 권한 |

## 변경의 경계

실시간 편집기는 기존 CMS에 screen-editor 네임스페이스를 추가한다. 기존 빌드형 콘텐츠를 자동으로 덮어쓰지 않는다. 기존 예약 발행·만료와 프롬프트는 원래 처리 경로에 남는다. 같은 위치에 운영자가 화면 변경을 발행한 경우 그 값이 우선한다. 기본값 복원은 해당 덮어쓰기를 제거한다.

[콘텐츠 등록](content-registry.md)과 [범위](editable-content-coverage.md), [발행 경로](publishing-and-cache.md)를 함께 읽는다. 구매 결과는 [검수 시스템](result-review-system.md)의 구매 증빙으로 조회하며 화면 편집 대상으로 등록하지 않는다.

## 배포와 복원

기존 데이터를 파괴하는 일괄 변환은 없다. 신규 쓰기는 운영 세션, CMS 화면 행, 검수 상태, 운영 기록에 한정한다. 별도 복구 요청은 [복구 절차](result-recovery-runbook.md)의 게이트를 통과할 때만 실행한다. 코드가 이전 버전으로 돌아가도 이전 구매 본문과 CMS 원본은 유지한다.

## 조회 인덱스

scripts/migrations/20261220-admin-review-indexes.mjs --check 로 결제, 이용권 사용, 월정석 정산, 앱인토스의 시간순 조회 인덱스와 운영자 세션 만료 인덱스를 대조한다. 기본 실행은 읽기 전용이다. --apply 는 없는 인덱스만 순차 추가하고 재조회한다. 날짜가 겹치는 구매는 문서 ID로 순서를 고정한다. 만료 후 정리는 admin_operator_sessions에만 적용한다. 결제와 상담 결과의 보존 기간을 바꾸지 않는다. 기존 인덱스와 속성이 충돌하면 자동 변경하지 않는다. 코드 롤백 시 추가한 조회 인덱스는 유지할 수 있다.
