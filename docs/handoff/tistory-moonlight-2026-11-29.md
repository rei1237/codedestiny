---
status: done
updated: 2026-11-29
next: 운영 적용과 검수 완료. 후속 수정 시 현재 스킨부터 다시 백업한다.
---

# 첫 행동
2026-11-29 사용자 “응 진행시켜”로 최종 승인. 운영 적용과 검수 완료. 아래 준비 단계 기록은 과거 이력이다.

## 운영 적용 결과
- 적용 직전 전체 ZIP과 `달빛예화 적용 전 2026-11-29` 티스토리 보관본 생성. 원본 HTML/CSS 해시 일치.
- 새 자산 11개 업로드, 기존 CSS 유지, 승인된 HTML 적용. 첫 업로드 탭의 렌더러가 멈췄지만 새 탭에서 11개가 모두 저장된 것을 확인했다. 중복 업로드하지 않았다.
- 실제 운영 1440/390/320px 검수 통과. 검색/더보기/목차/표/목록 복귀/영상 재생 성공.
- RSS 200/10개, 댓글 입력 영역, Google·네이버 확인 태그, 광고 스크립트 보존.
- 기존 모바일 자동 연결 때문에 iPhone UA가 `/m/`으로 이동하는 것을 재현했다. 승인된 반응형 디자인 제공에 필요한 자동 전환만 해제하고 실제 휴대폰 UA의 `/` 새 디자인 확인. 원래 설정은 사용함, 복구 방법은 README에 기록.
- 백업: D:/Development/code-destiny/.tmp/tistory-moonlight-approved-backup/poster-before-apply-2026-11-29.zip (복구 자료이므로 보존).
- 운영 캡처와 체크 결과: templates/tistory/moonlight/live-verification/.
- 글·가격·결제·인증·API·DB·애드센스 설정 변경 없음.

## 지금 상태
- 작업 산출물은 주 체크아웃 D:/Development/code-destiny/templates/tistory/moonlight에도 보존했다.
- 격리 브랜치 wt/tistory-moonlight-20261129-185512는 원격 main 전달 후 배수한다.
- 구현 커밋: 144f57d285. 자막 검사 분류 수정: 626a15cf77.
- 산출물: templates/tistory/moonlight/ (skin.html, additive CSS/JS, 원화/WebP, 실제 화면 캡처, 적용 ZIP, README).
- 관리자 읽기와 원본 다운로드만 수행했다. 운영 변경 없음.

## 승인 상태
- 2026-11-29 사용자: "Please implement the plan." 준비 구현 승인.
- 사용자: "내 승인 전에는 운영 티스토리를 변경하지 마." 최종 화면의 운영 적용 승인은 아직 없음.
- 사용자 로그인 완료. Ego taskSpace 19, 관리자 p2, 미리보기 p3.
- 사용자: 메인 영냥이/연이 이미지는 좋음. 가독성·버튼 개선과 목화토금수·자미두수 콘셉트 요청. 모두 반영.

## 작업 규칙과 함정
- 기존 Poster 사용자 수정 스킨 기반. 정적 미리보기 HTML을 운영 스킨으로 덮어쓰지 않는다.
- 원본: D:/Development/code-destiny/.tmp/tistory-moonlight-original/ (skin.html, style.css, 전체 ZIP, archive).
- 승인 이후 새 전체 다운로드와 스킨 보관을 먼저 수행하고 준비 시점 원본과 비교한다.
- 기존 토큰 111개, 조건/반복 태그 112개, 원본 CSS·검색·댓글·RSS·확인 태그·광고 설정 보존.
- 결제/가격/인증/API/DB 변경 없음. 다른 세션의 main 변경을 보존한다.
- 실제 적용/복구 순서는 templates/tistory/moonlight/README.md가 정본이다.
- Ego 관리자 DOM evaluate로 Monaco 모델 읽기 가능. p1은 멈췄으므로 사용하지 않는다.
- 영상 실패 재시도에서 video.load()가 필요했다. 수정 후 readyState 4, paused false, error null 확인.
- 공개 글 15개 경로의 로컬 캐시는 .tmp/tistory-moonlight-preview. 프리뷰 서버는 127.0.0.1:4178에만 바인딩한다.

## 설계
- 승인된 새 원화 유지. 한지색 본문, 명확한 글자 대비와 큰 버튼.
- 목화토금수의 절제된 색과 실제 글 링크, 자미두수 12궁 장식과 무성 연결.
- 서양 점성술·베다점은 별도 링크로 체계 구분. 기존 영상을 클릭한 후에만 요청한다.
- 모바일 목차 접기, 표 영역만 가로 스크롤, 목록 복귀와 원래 검색/더보기 유지.

## 검증
- 1440/390/320px 실제 브라우저 캡처 및 가로 넘침 없음.
- 글 진입, 목차 9개, 표 840px 내부 스크롤, 목록 복귀, 검색, 8→10 더보기 통과.
- 이미지 요청 실패 시 제목·버튼·메뉴 유지, 영상 재시도 성공.
- verify.mjs: PASS (원본 토큰/CSS/태그/자산 용량).
- check:fast는 새 경로 미분류로 critical 자동 승격. elevated 실행에서 paid gate 78/78, lint/typecheck 통과. Node 6048개 중 6047 통과, VTT 미분류 1개 실패.
- 자막 .vtt와 확장자 없는 라이선스를 TEXT, ZIP을 BINARY로 분류. 실패한 no-political-trust-copy.static.test.mjs 단독 재검사 1/1 통과. 전체 check:fast 재완주로 보고하지 않는다.
- 운영 적용 후 댓글/광고/RSS/태그 검수는 미실행.
- 격리 체크아웃 check:pre-push 통과. 공유 main에서는 다른 세션의 미커밋 변경으로 미러 판정이 차단됐다. 이 변경을 stash/reset하지 않았다.
- 공유 main은 원격보다 크게 뒤처져 일반 병합이 다른 세션 파일과 충돌하므로 이번 세 커밋만 cherry-pick했다(5a86ed08c8, 172ebcb6da, 2ac7162f66). 원격 전달은 최신 origin/main을 병합한 깨끗한 격리 체크아웃에서 수행한다.

## 단계
- [x] 공식 캐릭터 확인과 새 원화 제작
- [x] 실제 기존 스킨 읽기와 전체 ZIP 다운로드
- [x] 사용자 피드백 반영, 적용 코드/패키지/복구 안내 준비
- [x] 반응형·상호작용·장애 상태 검수
- [x] 사용자 최종 미리보기 승인
- [x] 새 백업·보관 후 운영 적용과 운영 검수
- [x] 완료 기록. 복구용 백업과 전달할 캡처를 보존하고 나머지 작업 임시 파일 정리
