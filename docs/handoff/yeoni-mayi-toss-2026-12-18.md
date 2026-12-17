---
status: in-progress
updated: 2026-12-18
next: 원격 main의 기존 TodayHubClient CI 실패가 복구됐는지 확인하고 복구 후 관상 변경만 검증하여 main에 올린다. 운영은 보류한다.
---

# 꽃돼지 탐정 연이와 마의상법 상담

## 첫 행동

작업 폴더 `C:/Users/user/.codex/worktrees/yeoni-face-1218/code-destiny`에서 `git fetch origin main` 및 `gh run list -R rei1237/codedestiny --workflow pr-ci.yml --branch main -L 1 --json status,conclusion,headSha,url` 실행. 원격 main bdc89c1f6f [CI 실패](https://github.com/rei1237/codedestiny/actions/runs/50138013255)는 다른 작업 6edb66ab98의 app/today/TodayHubClient.tsx 94·97행 dynamic 호출 두 건을 hydrated-h1 검사가 해석하지 못한 탓이다. 관상 작업은 main 미반영, 운영 미배포. 기존 실패가 해결되기 전 main 위에 새 push를 쌓지 않는다. 이 세션은 인수인계용 wt/yeoni-face-1218 백업만 대상으로 한다.

마지막 로컬 병합 39b3cbe221dccffd3645b34c5f725faf174d0478 이후 이 문서 커밋. 문서 경로 `C:/Users/user/.codex/worktrees/yeoni-face-1218/code-destiny/docs/handoff/yeoni-mayi-toss-2026-12-18.md`. 병합 직전 9a0d6243aa에서 npm run check:payment-preflight, check:payment, check:pre-push 모두 종료 코드 0. Node 6969 통과 1 건너뜀, Jest 9942 통과 1 건너뜀. bdc89c1f6f를 로컬 병합하고 공개 셸과 사이트맵 원장을 재생성했으며 셸 사전 4건 재통과. 최신 main과 통합 후 최종 SHA에서 결제 검사 및 pre-push를 다시 실행하고 결과가 정상이면 git push origin HEAD:main 후 CI 1회 확인. 앱인토스 상품은 아래 절차를 따른다.

사용자가 앱인토스 콘솔에 직접 로그인했는지 확인한다. 로그인 화면에서 ego-browser taskSpace 10을 사용자에게 넘겼다. 세션이 유효하면 ego-browser 스킬 안내에 따라 takeOverTaskSpace(10)으로 복귀하고 [상품 목록](https://apps-in-toss.toss.im/workspace/21957/mini-app/ai-saju-studio/in-app-purchase/list?tab=products)을 읽는다. 비밀번호나 인증 코드를 수집하지 않는다. 상품이 없으면 등록에 필요한 정보와 승인 범위를 확인한다. 외부 등록이나 실결제, 앱 출시, 운영 배포를 임의로 진행하지 않는다.

## 지금 상태

- 워크트리 `C:/Users/user/.codex/worktrees/yeoni-face-1218/code-destiny` 브랜치 `wt/yeoni-face-1218`. 작업 시작 전에 git fetch origin main 후 상태 비교. 별도 D 드라이브의 기존 main과 다른 세션 변경은 건드리지 않는다.
- 마지막 테스트 커밋 155cb44ae9390d40232dbbb52e380c329d6cd2e9. 관상 d713c2faac, 앱인토스 a345625bf7, 원격 main 병합 및 공개 셸 동기화 ad75721fcb, 12개 언어 홈 소개 동기화 8b077b34f4. 모의 금액을 실제 판매 문구로 인식하던 문제는 테스트가 가격 상수를 읽도록 수정했다. 주문 복구 테스트 115건과 결제 가드 80건 통과. 그 다음 커밋에는 변경된 홈 소개의 사이트맵 서명과 이 문서가 있다.
- 디자인 기획, 크기별 화면 캡처, 검사 로그 위치 `C:/Users/user/.codex/visualizations/2026/12/17/01a28541-272a-7c90-9462-fe366dfd992e`. 로컬 check:fast는 병합 전에 시작해 fast.log에 기록했다. 후속 질문 지시문은 최신 main 병합 후 3건, 홈 번역 불일치는 사전 수정 후 4건 통과했다. 전체 실행의 성공으로 간주하지 않는다.

## 승인 상태

2026-12-18 KST 사용자 결정

- “관상 변경을 main에만 반영하고 운영 배포는 보류”
- “앱인토스에서도 유료 상담 결제가 가능하도록해줘”
- “9,999원 (공급가 9,090원)”
- “탐정같은 느낌으로 꽃돼지를 그려주면 좋겠다”

## 작업 규칙과 함정

- 웹 심층 단건 10,000원과 앱인토스 공급가 9,090원을 구별한다. 기존 오관·점, 이용권, 월정석, 다른 상품의 판매 설정은 유지한다.
- lib/toss-mayi-sale.mjs에서 승인 사실, 실제 SKU와 상품 상세 URL, 금액이 모두 일치할 때만 해당 상품을 열 수 있다. 콘솔을 못 읽어서 approved는 false로 두었다. 임의 SKU나 일괄 판매 허용 금지. lib/toss-release.mjs의 전체 판매 제한을 유지한다.
- 운영은 보류다. main CI와 배포를 구별한다. 커밋 후 npm run check:payment-preflight, npm run check:payment, npm run check:pre-push를 실행하고 CI를 한 번 확인한다. 미러나 사이트맵은 원본으로부터 재생성한다.

## 설계

한지와 수묵 채색의 탐정 연이가 동물상 27종과 심층 상담을 나눠 안내한다. 이전 그림은 관상에서 제거했으며 다른 사주 공유 카드가 쓰는 공용 원본은 유지했다. 브라우저에서 MediaPipe로 얼굴 비율을 관찰하고 마의상법 문헌에서 정리한 규칙으로 관찰과 전통적 상징, 행동 제안을 분리했다. 모델 추가 훈련은 없다. 심층 항목은 기질·직업·재물·인연·시기다. 사진 품질 검사 후 결제하며 원본 사진은 보고서에 저장하지 않는다. 결제 복귀와 재열람 시 서버에서 권한을 확인한다.

## 단계

- [x] 관상 개편, 탐정 연이 및 동물 그림, 웹 단건 결제와 앱인토스 주문 검증 및 복구 경로 구현
- [x] 360·390·430·1280px 모의 입력 화면 검수, 관상 검사와 Worker 빌드, 앱인토스 모의 검증
- [ ] 콘솔 승인 상품과 가격 확인 후 근거가 있는 값만 설정한다. 미승인 상태에서는 판매 차단을 유지한다.
- [ ] 앱인토스 테스트 환경에서 구매, 취소, 미결 주문 복구, 중복 지급 방지와 재열람을 확인한다. 실제 사용자 사진으로 기기별 품질도 별도 검수한다.
- [ ] 사용자 배포 보류가 해제된 경우에만 운영 반영을 검토한다.

