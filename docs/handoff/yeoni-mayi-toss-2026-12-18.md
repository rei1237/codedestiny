---
status: in-progress
updated: 2026-12-18
next: 토스 20261218-24 실기기 테스트 상태를 확인해 검토 요청하고, 추가 웹 운영 범위 승인과 실제 배포 SHA를 확인한다.
---

# 꽃돼지 탐정 연이와 마의상법 상담

## 첫 행동

[앱 출시](https://apps-in-toss.toss.im/workspace/21957/mini-app/ai-saju-studio/app-build)에서 20261218-24 행만 확인한다. ego-browser 공간 13 p1에 테스트 QR이 있고 p2는 상품 상세다. 콘솔에서 ‘테스트를 먼저 진행한 후 검토를 요청해 주세요.’가 표시되어 제출할 수 없었다. 사용자가 토스 앱에서 기기 테스트를 해야 한다. QR은 C:/Users/user/.codex/visualizations/2026/12/17/01a28541-272a-7c90-9462-fe366dfd992e/mayi-register-1218/version24-qr.png 이다. 같은 버전을 재등록하지 않는다. 테스트 후 검토 요청을 제출하고 실제 접수 상태를 확인한다. 승인된 새 버전만 출시하고 가격·노출과 실제 가동 여부를 구분해 보고한다. 실결제 금지.

2026-12-18 KST에 꿀꿀운세 ai-saju-studio의 [연이의 마의상법 심층 관상](https://apps-in-toss.toss.im/workspace/21957/mini-app/ai-saju-studio/in-app-purchase/list?tab=products&inAppProductId=ait.0000019957.1e361df5.76910b6d05.7555220693)을 등록했다. 기존 5개 상품과 중복이 없는지 먼저 확인했다.

- 상품 ID(SKU) `ait.0000019957.1e361df5.76910b6d05.7555220693` · 소모품 · 공급가 9,090원 · 판매가 9,999원 · 최소 지원 버전 20261213-23
- 상품 설명은 “얼굴 사진으로 기질·직업·재물·인연·시기를 풀이하는 심층 관상 상담 1건이에요.”이다. 상품 이미지는 탐정 연이의 1024×1024 PNG(sha256 6467262c0daeb77a17b60a639870a4c84105f5f7401ad485ee9b43ec36f4255e)다.
- 등록 직후와 새로고침 후 상품 ID, 가격과 미노출 상태를 확인했다. 상세에는 수정과 노출 스위치가 있고 별도 상품 검수 요청이나 승인 상태 표시는 없다. 승인 완료 또는 심사 중으로 간주하지 않는다.
- 앱 버전 검수 신청과 출시는 상품 등록과 구분한다. 이후 사용자가 심층 관상 판매, 앱 심사 및 운영 반영을 요청했다. 같은 상품을 중복 등록하지 않는다.

## 지금 상태

- wt/yeoni-mayi-review-1218 · C:/Users/user/.codex/worktrees/yeoni-mayi-review-1218/code-destiny · 결제 커밋 b53ea89ce6882f6ea15a2dd18f49fc676f44b372
- 앱인토스 모의 테스트 1,833건 및 타입 검사 통과. 일반 판매 제한을 유지하며 서버와 앱에서 실제 등록 SKU의 9,999원 상품만 허용한다.
- main에 8d22c61d200378f7f98f75078cbac67825161b82까지 반영했다. 첫 배포 https://github.com/rei1237/codedestiny/actions/runs/50213285091 성공. Pages /version.json과 Worker /api/version에서 모두 b53ea89ce6882f6ea15a2dd18f49fc676f44b372를 확인했다. 운영 포함 내역은 d7fe73f5c7, 96e7ec3468, e545481661, b53ea89ce6이다. 결제 사전 검사와 결제 검사, pre-push 통과. 결제 80건, Node 6,986건과 Jest 9,950건 통과, 각각 1건 건너뜀.
- 토스 상품 하나만 노출 시작 후 새로고침해 9,999원, 실제 SKU와 노출 상태를 재확인했다. 다른 5개는 미노출. 출시본 20261213-23에는 신규 경로가 없다. 등록한 20261218-24는 SDK 3.7.0, 검토 필요. 콘솔에서 테스트를 요구해 요청 미접수. 푸시 발송 안 함.
- 최초 Linux 제출용 빌드 50213252134는 100,150,139바이트로 실패. 동물 이미지 27개를 같은 해상도로 재압축한 4c33f5eb59에서 50218843099의 번들 검증 및 파일 보관 성공. 앱은 웹 홈 로더 대신 TossFace를 사용한다. 파일 C:/Users/user/.codex/visualizations/2026/12/17/01a28541-272a-7c90-9462-fe366dfd992e/mayi-register-1218/build-4c33/ai-saju-studio.ait 의 SHA256은 45AF2998B264E713D94A974DAB31DF62BD1B8B1C6591C548AAC87364E7661F34. 파일 86,396,625바이트, 확장 99,762,524바이트. 새로 빌드할 때는 Windows 경로가 들어간 파일을 제출하지 않는다.
- 웹 운영 390px에서 /physiognomy/ → 관상 테스트 선택하기가 홈에 멈췄다. 첫 터치 전 js/core/index-inline-runtime.js에서 openPhysiognomyApp 로더가 빠져 있었다. 2eb6f50e36에서 기존 잠금 검사를 유지해 분석 엔진, 관상 UI 순서로 로드한다. node --test __tests__/ui/action-entry-dispatch.static.test.js 11건, npm run check:fast -- --committed-head 통과. 격리 브라우저에 이 로더만 적용한 뒤 두 메뉴 전환과 10,000원 표시 확인. 40129466d8 병합, 8d22c61d20 캐시 키 재동기화 후 진입 11건 및 check:pre-push 통과. 운영 재검증은 C:/Users/user/.codex/visualizations/2026/12/17/01a28541-272a-7c90-9462-fe366dfd992e/mayi-register-1218/smoke.cjs https://code-destiny.com/physiognomy/ 를 작업 폴더에서 node로 실행한다. patched 인자는 쓰지 않는다.
- 추가 승인 2026-12-18 “두 변경 함께 반영하고 검수 진행”은 이미지 압축 4c33f5eb59와 모바일 관상 진입 수정이다. 이후 함께 들어온 영냥이 세션 ca8c8ccc17, 9bd0474299, 6238614761, c057d66154, 13407da0e8, d2324c09aa, af0c34e235, fbf5b3b8c7, 2b2c95a666, 03dace935a는 별도 확인을 요청했다. 운영 전 현재 /api/version과 origin/main 사이 전체 목록 및 사용자의 후속 답변을 확인한다. 다른 미승인 작업이 있으면 CLAUDE.md의 다중 세션 규칙을 따른다. 추가 배포 시 gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production 실행 후 두 SHA 및 실제 진입을 확인한다.

### 이전 작업 기록

- SKU 연동 시작점 ed85fe5d6a582851fc533b0ff13c05d82817ab36. 등록 정보는 lib/toss-mayi-sale.mjs의 MAYI_LISTING에서 앱과 Worker가 공유한다.
- 원격 main의 기존 H1 검사 실패는 [333d86f23e](https://github.com/rei1237/codedestiny/commit/333d86f23e8e8a8766d76780f0d15781343aa430)로 복구했다. 검사기와 테스트만 변경했다. TypeScript 파서가 then과 catch를 거쳐 동적으로 가져오는 모듈을 추적한다. [복구 CI](https://github.com/rei1237/codedestiny/actions/runs/50146636482)는 성공했다.
- 관상 서비스 변경 115개 파일을 [e8f8d546c14132bad5fba212db09daf1b21ca42a](https://github.com/rei1237/codedestiny/commit/e8f8d546c14132bad5fba212db09daf1b21ca42a)로 main에 푸시하고 원격 SHA 일치를 확인했다. [관상 CI](https://github.com/rei1237/codedestiny/actions/runs/50169501023)와 [결제 CI](https://github.com/rei1237/codedestiny/actions/runs/50169500839)를 확인했다. 결제 CI는 성공했다. 관상 CI에서 오프라인 세션 테스트가 관상 설정 모듈을 빈 모의 모듈로 대체해 실패했다. 테스트에서 해당 모듈을 직접 불러오도록 수정했다. 앱인토스 전용 의존성을 연결한 후 npm test --prefix apps/toss 1,832건과 npm run typecheck --prefix apps/toss가 통과했다.
- 관상 최종 SHA에서 npm run check:payment-preflight, npm run check:payment, npm run check:pre-push 모두 종료 코드 0. 결제 검사 80건, Node 6,986건과 Jest 9,950건 통과, 각각 1건 건너뜀. 앞서 관상 보고서·채점, 앱인토스 모의 테스트 122건, 홈 검색·H1·번역 66건 통과. 테스트 데이터는 실제 결제나 승인 증빙이 아니다.
- 검증 로그와 화면 캡처는 `C:/Users/user/.codex/visualizations/2026/12/17/01a28541-272a-7c90-9462-fe366dfd992e`에 있다. 최종 로그는 review-check-*.log이며 실제 변경 목록은 compared-mayi.txt다.
- 운영과 스테이징에 배포하지 않았다. 상품 등록 후에도 미노출과 신규 판매 차단을 유지했다. 실결제는 하지 않았다.

## 승인 상태

2026-12-18 사용자 후속 승인으로 이전 운영 보류를 해제했다.

- “그럼 앱인토스에서 심층 관상 결제가 가능하도록 앱 버전 검수가 필요한지 확인하고 필요하면 검수 신청까지 해줘. 운영 배포까지해서 실제로 개선된 관상 기능이 가능하도록해줘”
- “함께 운영 반영하고 앱인토스 검수 진행” 대상은 d7fe73f5c7, 96e7ec3468, e545481661과 이번 관상 결제 변경이다. 스테이징, 실제 결제나 타 상품 판매 변경은 요청받지 않았다.

### 앞선 결정

2026-12-18 KST 사용자 결정

- “관상 변경을 main에만 반영하고 운영 배포는 보류”
- “앱인토스에서도 유료 상담 결제가 가능하도록해줘”
- “9,999원 (공급가 9,090원)”
- “탐정같은 느낌으로 꽃돼지를 그려주면 좋겠다”

- “H1 검사기와 회귀 테스트만 별도 커밋으로 먼저 복구한 뒤 관상 반영”
- “앱인토스 신규 상품 등록, 실제 판매 활성화, 실결제는 진행하지 않습니다.”
- “운영 배포와 스테이징 배포는 모두 보류합니다.”

- 후속 요청 “그럼 앱인토스에 연이의 마의상법 심층 관상 상품을 9,999원으로 등록하고 승인 신청까지 해줘. SKU도 연동해주고 운영 배포는 계속 보류해줘.”

## 작업 규칙과 함정

- 웹 심층 단건 10,000원과 앱인토스 공급가 9,090원을 구별한다. 기존 오관·점, 이용권, 월정석, 다른 상품의 판매 설정은 유지한다.
- lib/toss-mayi-sale.mjs에서 승인 사실, 실제 SKU와 상품 상세 URL, 금액이 모두 일치할 때만 해당 상품을 열 수 있다. 내부 판매 허용값 approved는 true다. 앱 버전 검수 승인과 구분한다. SDK의 소모품 SKU와 표시 금액을 대조하고 서버 주문과 구매자를 검증한다. 임의 SKU나 일괄 판매 허용 금지. lib/toss-release.mjs의 전체 판매 제한을 유지한다.
- 출시 전 20261213-23은 심층 관상 결제를 지원하지 않는다. 새 Linux .ait만 검토 요청하고, 오래된 승인본은 출시하지 않는다. 기기 테스트를 임의로 완료 처리하지 않는다. main CI와 배포를 구별한다. 커밋 후 npm run check:payment-preflight, npm run check:payment, npm run check:pre-push를 실행하고 CI를 한 번 확인한다. 미러나 사이트맵은 원본으로부터 재생성한다.

## 설계

한지와 수묵 채색의 탐정 연이가 동물상 27종과 심층 상담을 나눠 안내한다. 이전 그림은 관상에서 제거했으며 다른 사주 공유 카드가 쓰는 공용 원본은 유지했다. 브라우저에서 MediaPipe로 얼굴 비율을 관찰하고 마의상법 문헌에서 정리한 규칙으로 관찰과 전통적 상징, 행동 제안을 분리했다. 모델 추가 훈련은 없다. 심층 항목은 기질·직업·재물·인연·시기다. 사진 품질 검사 후 결제하며 원본 사진은 보고서에 저장하지 않는다. 결제 복귀와 재열람 시 서버에서 권한을 확인한다.

## 단계

- [x] 관상 개편, 탐정 연이 및 동물 그림, 웹 단건 결제와 앱인토스 주문 검증 및 복구 경로 구현
- [x] 360·390·430·1280px 모의 입력 화면 검수, 관상 검사와 Worker 빌드, 앱인토스 모의 검증
- [x] H1 회귀 복구와 CI 성공 확인 후 관상 및 결제 변경을 main에 반영
- [x] 모의 환경에서 취소·미결 주문 복구·중복 지급 방지·재열람 검증
- [x] 미등록 확인 후 추가 요청에 따라 상품 등록 및 SKU 연결 완료. 콘솔에 별도 상품 승인 신청 단계가 없음을 확인했다.
- [x] 심층 관상 1종만 신규 결제 허용, 1차 운영 배포, 상품 노출 확인
- [x] 20261218-24 콘솔 등록, 모바일 관상 첫 진입 보완 main 반영
- [ ] 토스 앱 실기기 테스트 뒤 검토 요청 접수 확인
- [ ] 웹 운영 추가 반영 및 실제 모바일 진입 재검사
- [ ] 토스 버전 승인 후 출시·가동 상태 확인 및 문서 종료
