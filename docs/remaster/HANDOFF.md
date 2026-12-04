# 전달과 후속 검수

재개할 때는 최신 `origin/main`의 [상용화 완료 실행 인수인계](../handoff/grand-remaster-completion-2026-12-04.md)에서 첫 행동을 시작한다. 12월 3일 조사·보고의 [종료 기록](../handoff/grand-remaster-2026-12-03.md), [서비스 원장](SERVICE_INVENTORY.md), [문제 대장](ISSUE_REGISTER.md), [검증표](QA_MATRIX.md)에 당시 판정의 근거가 있다.

## 담당자가 확인할 자료

사용할 파일은 [최종 산출물 일람](../../.tmp/grand-remaster-evidence/release-manifest.json)에서 확인한다. 일반 웹·Worker의 소스는 `842a4a663d`, Android 앱은 `a54cf100ab`, 공식 Ubuntu 공개·비공개 AIT는 `d06c2a7523`다. 모바일 앱과 웹의 입력은 같고 서버 사전 9개 값을 동기화한 차이가 있다. `e0da6e1c8c`는 공개 파일 검증 스크립트의 기대값을 현행 등록 원장과 맞춘 커밋이다. 설치·다운로드 검증서와 운영에서 확인할 일은 [최종 결과](FINAL_REPORT.md)에 있다.

| 확인 주체 | 필요한 근거 | 연결 자료 |
|---|---|---|
| 스토어 담당자 | Google Play 운영·테스트 트랙과 초안에서 가장 큰 버전 코드, 실제 표시 버전, 라이선스 테스트 계정의 구매·취소·재설치 복원 | [Android](ANDROID_RELEASE.md) |
| 토스 워크스페이스 담당자 | 현재 콘솔 승인 SKU와 심사·정산 설정, 이번 빌드에서의 실기기 진입·재열람 | [앱인토스](APPS_IN_TOSS_RELEASE.md) |
| 서비스 운영자 | 승인한 메일 예산·비메일 경보 채널, 지급/결과/메일 상태의 비식별 기간별 집계, 실제 미지급 주문 대사 | [결제 감사](PAYMENT_AUDIT.md) |
| 보안·DB 담당자 | 승인해 반영한 Mongoose·MongoDB 드라이버의 스테이징 회귀·롤백과 운영 배포 상태, 나머지 개발 도구의 Critical 경고 2건과 빌드 노출 | [의존성 보안 알림](ISSUE_REGISTER.md#의존성-보안-알림) |
| 운명학 감수자·에디터 | 계산에 인용한 근거와 상담 해석의 일치, 고객이 이해하는 한국어와 외국어, 원화와 등장인물의 연속성 | [계산](FORTUNE_LOGIC_AUDIT.md) · [생성 품질](LLM_QUALITY_AUDIT.md) · [웹툰](WEBTOON_ASSET_AUDIT.md) |
| 마케팅·디자인 | 실제 첫 구매·재열람, 추천 의향과 현장 성능, 공개 글 주제에 맞는 연결 카드 배치와 티스토리 문서 제목 | [검색·캠페인](MARKETING_AUDIT.md) · [디자인](DESIGN_SYSTEM.md) |

기존 고객 결과는 저장 원본을 재열람한다. 문제 조사 중 구매 원본을 재생성하거나 주문 상태·월정석 잔액을 직접 수정하는 작업에는 별도 운영 승인이 필요하다.
