---
status: done
updated: 2026-12-18
next: 승인 상태 조회 완료. 미등록 상태를 유지하며 별도 등록 요청 전까지 추가 작업은 없다.
---

# 꽃돼지 탐정 연이와 마의상법 상담

## 첫 행동

2026-12-18 KST에 사용자 인증 후 [꿀꿀운세 인앱 상품 목록](https://apps-in-toss.toss.im/workspace/21957/mini-app/ai-saju-studio/in-app-purchase/list?tab=products)을 조회했다. 인수인계 기준 커밋은 ed85fe5d6a582851fc533b0ff13c05d82817ab36이다.

- 검색과 필터 제한이 없는 전체 목록은 1페이지, 5건이었다. 영냥이 사주 상담 4종과 연이 사주 상담 편지 1종만 있었다. ‘관상’, ‘마의’, ‘심층’을 각각 검색해 모두 0건임을 확인하고 검색란을 비웠다.
- 연이의 마의상법 심층 관상은 미등록이다. 승인 상태와 SKU, 상품 상세 URL이 없으며 소모성 여부와 가격도 콘솔에서 확인할 대상이 없다. 공급가 9,090원과 판매가 9,999원은 코드에 설정한 예정 가격이다.
- 상품을 새로 등록하거나 다른 상품의 SKU를 연결하지 않았다. 판매 설정, 운영 및 스테이징은 변경하지 않았다.

## 지금 상태

- 작업 폴더 `C:/Users/user/.codex/worktrees/yeoni-face-1218/code-destiny`, 브랜치 `wt/yeoni-face-1218`. 재개 문서는 `C:/Users/user/.codex/worktrees/yeoni-face-1218/code-destiny/docs/handoff/yeoni-mayi-toss-2026-12-18.md`. 시작점 3492ef8d6e49066fd1d9941ee8e1c4791ab549c0. 재개 시 git fetch origin main 후 상태를 대조한다. 공유 체크아웃과 다른 세션 변경은 유지한다.
- 원격 main의 기존 H1 검사 실패는 [333d86f23e](https://github.com/rei1237/codedestiny/commit/333d86f23e8e8a8766d76780f0d15781343aa430)로 복구했다. 검사기와 테스트만 변경했다. TypeScript 파서가 then과 catch를 거쳐 동적으로 가져오는 모듈을 추적한다. [복구 CI](https://github.com/rei1237/codedestiny/actions/runs/50146636482)는 성공했다.
- 관상 서비스 변경 115개 파일을 [e8f8d546c14132bad5fba212db09daf1b21ca42a](https://github.com/rei1237/codedestiny/commit/e8f8d546c14132bad5fba212db09daf1b21ca42a)로 main에 푸시하고 원격 SHA 일치를 확인했다. [관상 CI](https://github.com/rei1237/codedestiny/actions/runs/50169501023)와 [결제 CI](https://github.com/rei1237/codedestiny/actions/runs/50169500839)를 확인했다. 결제 CI는 성공했다. 관상 CI에서 오프라인 세션 테스트가 관상 설정 모듈을 빈 모의 모듈로 대체해 실패했다. 테스트에서 해당 모듈을 직접 불러오도록 수정했다. 앱인토스 전용 의존성을 연결한 후 npm test --prefix apps/toss 1,832건과 npm run typecheck --prefix apps/toss가 통과했다.
- 관상 최종 SHA에서 npm run check:payment-preflight, npm run check:payment, npm run check:pre-push 모두 종료 코드 0. 결제 검사 80건, Node 6,986건과 Jest 9,950건 통과, 각각 1건 건너뜀. 앞서 관상 보고서·채점, 앱인토스 모의 테스트 122건, 홈 검색·H1·번역 66건 통과. 테스트 데이터는 실제 결제나 승인 증빙이 아니다.
- 검증 로그와 화면 캡처는 `C:/Users/user/.codex/visualizations/2026/12/17/01a28541-272a-7c90-9462-fe366dfd992e`에 있다. 최종 로그는 review-check-*.log이며 실제 변경 목록은 compared-mayi.txt다.
- 운영과 스테이징에 배포하지 않았다. 상품이 미등록이므로 관상 상품 판매 차단을 유지했다. 앱인토스 상품 등록, 판매 활성화, 실결제는 하지 않는다.

## 승인 상태

2026-12-18 KST 사용자 결정

- “관상 변경을 main에만 반영하고 운영 배포는 보류”
- “앱인토스에서도 유료 상담 결제가 가능하도록해줘”
- “9,999원 (공급가 9,090원)”
- “탐정같은 느낌으로 꽃돼지를 그려주면 좋겠다”

- “H1 검사기와 회귀 테스트만 별도 커밋으로 먼저 복구한 뒤 관상 반영”
- “앱인토스 신규 상품 등록, 실제 판매 활성화, 실결제는 진행하지 않습니다.”
- “운영 배포와 스테이징 배포는 모두 보류합니다.”

## 작업 규칙과 함정

- 웹 심층 단건 10,000원과 앱인토스 공급가 9,090원을 구별한다. 기존 오관·점, 이용권, 월정석, 다른 상품의 판매 설정은 유지한다.
- lib/toss-mayi-sale.mjs에서 승인 사실, 실제 SKU와 상품 상세 URL, 금액이 모두 일치할 때만 해당 상품을 열 수 있다. 콘솔에 관상 상품이 없어서 approved는 false로 두었다. 임의 SKU나 일괄 판매 허용 금지. lib/toss-release.mjs의 전체 판매 제한을 유지한다.
- 운영은 보류다. main CI와 배포를 구별한다. 커밋 후 npm run check:payment-preflight, npm run check:payment, npm run check:pre-push를 실행하고 CI를 한 번 확인한다. 미러나 사이트맵은 원본으로부터 재생성한다.

## 설계

한지와 수묵 채색의 탐정 연이가 동물상 27종과 심층 상담을 나눠 안내한다. 이전 그림은 관상에서 제거했으며 다른 사주 공유 카드가 쓰는 공용 원본은 유지했다. 브라우저에서 MediaPipe로 얼굴 비율을 관찰하고 마의상법 문헌에서 정리한 규칙으로 관찰과 전통적 상징, 행동 제안을 분리했다. 모델 추가 훈련은 없다. 심층 항목은 기질·직업·재물·인연·시기다. 사진 품질 검사 후 결제하며 원본 사진은 보고서에 저장하지 않는다. 결제 복귀와 재열람 시 서버에서 권한을 확인한다.

## 단계

- [x] 관상 개편, 탐정 연이 및 동물 그림, 웹 단건 결제와 앱인토스 주문 검증 및 복구 경로 구현
- [x] 360·390·430·1280px 모의 입력 화면 검수, 관상 검사와 Worker 빌드, 앱인토스 모의 검증
- [x] H1 회귀 복구와 CI 성공 확인 후 관상 및 결제 변경을 main에 반영
- [x] 모의 환경에서 취소·미결 주문 복구·중복 지급 방지·재열람 검증
- [x] 앱인토스 콘솔 조회 완료. 미등록으로 확인했으며 승인된 SKU는 없다.
