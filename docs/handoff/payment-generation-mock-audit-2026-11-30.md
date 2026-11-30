---
status: done
updated: 2026-11-30
next: 완료. 배포 근거가 필요하면 아래 GitHub 실행과 공개 버전을 확인한다.
---

# 웹·앱인토스 유료 서비스 모의 검수

## 첫 행동과 지금 상태

격리 작업트리 `D:/Development/code-destiny/.tmp/worktrees/yeoni-astra-sale-20261130-102742`, 브랜치 `wt/yeoni-astra-sale-20261130-102742`, 기준 커밋 `0d34fb4b224413d753254307e611c34af6cc5730`을 사용한다.

## 승인 상태와 작업 규칙

2026-11-30 사용자 요청 “다른 앱인토스라든지 웹 유료 서비스가 제대로 결제가 되는지 mock으로만 테스트해서 문제 있으면 고치고 … 애매한 llm 토큰 할당량이 있는 경우에는 좀 더 넉넉하게 줘서 문제없이 생성되도록해서 배포해줘”. 검수는 외부 통신을 차단한 Node와 메모리 저장소로 한다. `verify:test-account-all-paid-services`는 환경 파일의 Mongo 연결을 사용하므로 이 검수에서 제외한다. 운영 배포는 공식 Pages·Worker 릴리스를 사용한다. 결제 수단·가격과 판매 동결을 유지한다.

## 검수 설계

| 대상 | 코드에서 확인할 범위 | 검증 근거 |
|---|---|---|
| 웹 결제 카탈로그 | 175개 등록행. 라우트 전달 27, 결정형 74, 서술형 19, 과거 상품 8, 등록 전용 9, 담당자 이메일 1, 절별 체크포인트 3, 장별 체크포인트 34 | `scripts/lib/paid-delivery-inventory.mjs` 분류, `payments-v2` 모의 주문·확정·권리·환불 테스트, 비LLM 전달 fixture |
| 웹·공유 유료 LLM | `PAID_LLM_DELIVERY_CONTRACT`의 38종. 동일 엔진을 공유하는 상품이 있다. | `PAID_LLM_DELIVERY_TESTS`의 서비스별 라우트·UI 검사와 공용 환불·재열람 계약 |
| 앱인토스 | 승인 SKU 5종. 연이 사주 편지 1종, 영냥이 사주 등급 4종. 승인된 추가 네이티브·타로 SKU 0종 | 앱인토스 SDK mock, 서버 주문 원장 부여, 재개·재열람·환불 대사 및 비공개 모의 상품 검사 |
| 생성 예산 | 기본값과 낮은 CMS 오버라이드를 각각 실제 호출부에서 확인한다. | `tokensRequiredForChars`의 한국어 1자당 1.5토큰과 본문 외 여유 1,500자, 해당 호출의 thinking과 타임아웃 |

## 결제와 전달 실측

| 경로 | 모의 검수 결과 |
|---|---|
| 웹 카드 | 정본의 175개를 실제 `POST /api/payments/prepare`에 전달했다. 96개는 주문 금액에 맞춘 PG 응답으로 권리를 저장하고 동일 주문을 다시 확정해도 PG 조회 1회와 원장 행 수를 유지했다. 무료 전환 73개와 판매 중지 5개는 주문을 만들지 않았다. 남은 1개는 네오 담당자 이메일 상담으로 전용 견적을 요구한다. 별도 `payments-v2.neo-consultation.test.js`가 견적·승인·메일 작업 1건을 검증한다. |
| 결제 오류·복원 | `payments-v2.db-pg`, `pending-confirm`, `webhook-replay`, `refund-retry`가 결제 대조, 아직 승인되지 않은 주문, 중복 통지, 환불 재시도를 담당한다. `payments-v2.moonstone`, `pass-consumption.refund`, `honey-unlocks`가 월정석 원장, 이용권 복원, 꿀단지 해금 경로를 담당한다. |
| LLM 서비스 | 정본 38종이 판매 키 83개와 결제·LLM 파일 50개를 매핑한다. 서비스별 테스트와 공용 테스트로 정상·중단·재시도·기존 본문 열람·환불을 검사한다. 공용 검증기는 전달 증거 변이 38개, 재시도 증거 변이 100개, 손금 선저장 증거 변이 5개를 검출했다. 각 서비스·결제수단·실패 시나리오를 모두 교차 실행한 수치는 아니다. |
| 토스 IAP | 전체 앱 테스트 1,813개를 먼저 실행하고, 서버 승인 상품 5개 각각에 실제 클라이언트 구매 함수와 서버 권리 부여 함수를 연결했다. 모의 SDK의 같은 주문을 두 번 처리해도 권리 1건을 보존한 뒤 SDK 성공을 통지한다. 큐에는 동일 요청이 재전달될 수 있다. 상품 복원과 환불 대사는 별도 `purchase-recovery`, `routes`, `order-reconciliation` 테스트에서 검증한다. 연이 사주 편지는 연이 뷰티 주문과 다른 상품이다. |

기존 환불 계약에서 토스 네이티브 주문은 토스에 접수된 환불을 대사로 반영한다. 웹 후속 질문의 회당 카드 결제는 운영 검토 대상이다. mock으로 실제 공급자 환불, 카드 인증, 기기 SDK, 생성 속도·품질을 측정할 수 없다.

스톤헨지 기본 룬의 두 별칭은 결제 분류상 무료 3룬 펼침과 같은 상품이다. 기본 주문 공통 차단기에 두 별칭을 연결했다. 룬 AI 프롬프트는 별도 유료 상품으로 모의 결제와 권리 확인을 통과했다.

## 출력 토큰

CMS 모델 설정을 사용하는 실제 유료 라우트는 점성술·베다·자미두수다. 점성술의 5,000자 목표와 베다의 6,000자 목표에 낮은 CMS 값을 적용하면 각각 7,350·8,850토큰까지 내려갔다. 공통 여유분을 적용해 각 최저 예산을 9,750·11,250으로 올렸다. 베다의 근거 설명 그룹은 자체 목표 4,200자에 맞춰 8,550토큰을 확보한다. 기본 12,000·13,000, thinking 0과 45초 시한은 유지한다. 자미의 현행 체크포인트는 그룹별 12,000토큰을 따로 확보한다. 영냥이는 장별 예산에 thinking을 더하며 인생의 책은 절별 목표로 예산을 산출한다. 생성 복원력 mock 검사 1,397개가 통과했다.

38종 정본의 라우트와 공유 생성기를 대조했다. `verify-llm-generation-resilience.mjs`는 사주·숙요·점성술·베다·자미두수·신년운세·인생나침반·연애비서의 그룹 목표와 토큰을 검사한다. 같은 파일의 `PAID_PART_TARGETS`는 질문·꿈·오라클·작명·천상의 조화·관계 리포트를 부분별로 검사한다. 수호신과 융합은 낮은 환경 설정에서도 본문 목표를 충족하는지 검사한다.

다른 경로는 각 생성기의 분할 단위를 읽었다. 인생의 책·휴먼디자인·손금은 절별 목표, 마스터 연애 비서와 영냥이는 질문 추가 분량까지 포함한다. 융합 프리미엄과 영냥이는 별도 추론분을 더한다. 연애 타로와 마음 검사는 부분별 9,500, 추론 0을 사용한다. 흑월은 장당 1,900~2,200자에 16,000을 사용한다. 숙요의 4,096은 개인 첫 답변용이며 장문 궁합은 그룹별 상한을 따로 계산한다. 토스 네이티브의 일부 상품도 웹 생성기를 공유한다. 1,397은 검사 전체의 단언 수다. 서비스 38종 각각의 모든 설정과 공급자 조합에서 응답 상한을 실측한 수치는 아니다.

찻집 꿀편지의 2,200토큰 생성 함수는 현재 카탈로그에서 신규 생성 대상이 아니다. 과거 차감분의 저장된 편지는 초안에서 전달한다. 이번 점검은 신규 생성으로 진입하지 않는 조건과 과거 초안의 전달·복원 테스트를 확인했다.

Google은 Gemini 2.5 Flash 출력 한도를 65,536으로 명시하며 2026-12-01부터 모델 ID를 3.5 Flash-Lite로 자동 연결한다고 공지했다. 저장소의 Worker 설정은 `gemini-2.5-flash`, 공용 클라이언트의 기본 주소는 Google Gemini API다. 이 공지는 그 기본 경로에 해당한다. 별도 모델·주소 지정 또는 Workers AI 사용 시 실제 공급 경로가 달라진다. 후속 모델도 약 64k 출력을 지원하며 전환 후 추론 설정의 호환성, 품질과 지연은 mock 범위에서 확인할 수 없다. [모델 사양](https://ai.google.dev/gemini-api/docs/models/gemini-2.5-flash) · [공급자 전환 안내](https://aistudio.google.com/docs/whats-new-gemini-3.6#migrate-to-gemini-3-5-flash-lite)

첫 전체 토스 실행에서 Windows sandbox가 로컬 천문력 파일 서버 접속을 거절했다. 외부 통신 차단 가드를 유지하고 루프백 접속을 허용한 실행에서 1,813개 모두 통과했다. 토스 클라이언트 변경 파일은 테스트뿐이다. 운영 반영 대상은 웹 및 공용 Worker다.

로컬 `check:fast`의 critical 계획에서 결제 게이트 78개, lint, typecheck를 통과했다. 전체 Node 6,198개 중 6,197개가 통과했고 실패한 브라우저 정책 사본을 공식 생성기로 동기화한 뒤 해당 파일의 10개 검사가 모두 통과했다. 생성물 반영 후 사이트맵 원장을 갱신했으며 1,118개 URL 드리프트 검사와 후속 정책 검사, Worker 빌드, strict 인코딩 검사도 통과했다. 전체 Jest는 525개 모음과 9,376개 테스트 통과, 기존 1개 모음과 1개 테스트 건너뜀이다.

## 단계

코드 커밋 `ef0ad87992036cdbdd2aa23ce5de62cea8e9ac9e`은 26개 파일을 포함한다.

| 용도 | 파일 |
|---|---|
| 본문 생성 예산 | `worker/routes/astrology-ai.js`, `worker/routes/vedic-ai.js` |
| 무료 룬 별칭 정본과 브라우저 사본 | `lib/payment/free-fortune-policy.mjs`, `js/core/free-fortune-policy.js`, `js/core/free-fortune-policy.mjs`, `public/js/core/free-fortune-policy.js`, `public/js/core/free-fortune-policy.mjs` |
| 웹 결제 및 생성 회귀 검사 | `__tests__/worker/astrology-paid-delivery.test.js`, `__tests__/worker/vedic-paid-delivery.test.js`, `__tests__/worker/free-fortune-no-new-charge.test.js`, `__tests__/worker/payments-v2.prepare-compat.test.js` |
| 토스 SDK 구매·서버 권리 부여 검사 | `apps/toss/test/consultation-grant-fixture.mjs`, `apps/toss/test/grant.test.mjs`, `apps/toss/test/purchase-callbacks.test.mjs` |
| 정적 자산 캐시 키 재생성 | `index.html`, `vedic-astrology.html`, `public/index.html`, `public/static/index.html`, `public/ggulggul/index.html`, `public/en/index.html`, `public/ja/index.html`, `public/zh/index.html`, `public/zh-tw/index.html`, `public/vedic-astrology.html` |
| 생성 서명 원장과 검수 기록 | `config/sitemap-lastmod.json`, `docs/handoff/payment-generation-mock-audit-2026-11-30.md` |

- [x] 정본·카탈로그·기존 결제 및 생성 검수 목록 대조
- [x] 격리 mock 결제·권리·서비스별 전달 검사 및 필요한 회귀 수정
- [x] 목표 분량 대비 토큰 예산과 공급자 상한 검증
- [x] 검증·커밋·공식 운영 배포 및 전달 결과 확인

## 운영 반영

운영 [연이 뷰티 상품 화면](https://code-destiny.com/yeoni-beauty/)은 HTTP 200과 “새 주문은 준비 중이에요”를 반환했다. [운영 헬스](https://code-destiny.com/api/health)는 HTTP 200을 반환했다.

2026-11-30 [main CI](https://github.com/rei1237/codedestiny/actions/runs/46372921867)가 통과했다. 같은 SHA의 [공식 운영 릴리스](https://github.com/rei1237/codedestiny/actions/runs/46375724758)가 17:06:50 KST에 성공했다. 17:07:22 KST에 [Pages 버전](https://code-destiny.com/version.json)과 [Worker 버전](https://code-destiny.com/api/version)을 각각 읽어 모두 `ef0ad87992036cdbdd2aa23ce5de62cea8e9ac9e`임을 확인했다. 토스에서 쓰는 공용 서버 수정은 이 Worker에 반영됐다. 토스 앱 클라이언트의 변경은 테스트 파일뿐이어서 별도 번들 배포 대상이 없었다. 연이 뷰티 신규 판매와 토스의 신규 구매 비활성 설정을 유지했다.
