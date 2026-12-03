# 연이의 오행 뷰티 레시피 구현 상태

기준일 2026-11-29 · 공통 결제·복구 구현과 모의 검수 기록

2026-12-03 판매 개시. 운영자 결정으로 v5(`yeoni-aura-v5`)를 열었다. 열 장 구성에 오행별 분위기·성격 매력 연출과 물 없는 천연 화장품 두 가지(밀랍 립밤·코코아버터 바디 바)를 더했다. 외부 AI 전송은 없다. 판매 조건은 정책 `2026-12-03-aura-v5.1`(게시), 처리자 고지 `privacy-policy-2026-11-28`, 결제 확인 당일 제공, 단건·이용권·월정석이다. 저장된 v4 결과는 원래 edition 해시로 계속 검증한다. 운영 배포는 별도 승인으로 진행한다.

2026-12-03 업데이트. 새 주문용 아우라 리포트(v4)는 명식의 오행 분포와 신살, 사용자가 고른 취향으로 퍼스널 컬러와 색조 화장품, 첫인상과 대화 제안을 여덟 장에 담는다. 소개 화면의 가상 예시도 같은 계산을 사용한다. 신규 판매 설정은 아직 닫혀 있다.

2026-12-01 기록. 신규 단건 정본을 10,000원으로 조정하고 새 결과를 8장 장문 편지로 확장했다. 오행별 색, 피부 느낌에 따른 관리와 천연 화장품 제조법을 모의 결과에서 검토한다. 과거 금액과 결과는 원 거래와 저장본으로 읽는다. 판매 시작과 운영 AI 설정은 별도입니다. [장문 결과 계약](CATALOG_AND_GENERATION.md#8장-장문-결과)

**다음 작업**은 이 문서와 [결제·복구 및 운영 점검표](PAYMENT_AND_RECOVERY.md), [정책 검토안](POLICY_DRAFT.md)을 읽고 출시 전 미확정 계약과 설정을 확인하는 것이다. 공개 진입과 신규 판매를 닫은 배포와 판매 개시는 별도 단계다.

| 단계 | 상태 | 산출물 |
| --- | --- | --- |
| 1. 구조 조사·상품 계약·기본 골격 | 구현 | 공용 계약 모듈, 가상 데이터 개발 미리보기, 계약 회귀 테스트, 이 문서 |
| 2. 데이터 구조와 최소 수집 | 구현 | 최소 입력·사주 투영, 가상 구매·생성·재열람·삭제, 전용 저장·탈퇴 정리, 외부 처리자 확인표 |
| 3. 출처 카탈로그와 생성·검증 | 구현 | 5개 유형과 출처·검토 메타데이터, 허용 계획과 서버 조립, 실패 기록, 가상 결과 |
| 4. 소개·대표 상담·레시피 진입·입력·결과 | 구현 · 모의 | 공통 상세 경로, 가상 예시, 선택 입력, 모의 주문 확인·생성·재열람 |
| 5. 공통 주문·큐·보관함·복구 | 구현 · 모의 검증 | 공통 서명·결제 검증, 증빙, 영속 작업, 구매자 접근과 결과 삭제 |
| 6. 취소·환급·고지 | 구현 · 문서 검토안 | 제공 전 취소, 원 결제수단 복원, 개발 구매 안내, 공개 전 정책 초안 |
| 7. 통합 검증·미리보기 | 모의 검증 | 실제 코드와 가짜 PG·DB·공급자, 가상 브라우저 주문, 실패·교차 계정 회귀 |

## 실제 코드 연결

| 영역 | 확인한 파일·함수 | 재사용과 확장 |
| --- | --- | --- |
| 사주 프로필 | `worker/routes/profile.js`의 `handleProfileRoutes`, `handleGetProfileDetail`. `worker/yeongnyangi/service.ts`의 `prepareFortune`은 `ProfileCard`를 소유자와 `profileId`로 조회해 `birthFromProfile`로 변환한다. | 기존 조회·선택을 사용하고 프로필 변환을 공유한다. 저장된 자료를 바탕으로 계산한다. |
| 유리한 오행 | `lib/korean-calendar/natal.js`의 `calculateNatalSaju`, `lib/saju/gyeokguk-authority.mjs`의 `projectApprovedGyeokguk`. `worker/yeongnyangi/fortune/saju/index.ts`는 `approvedSajuLabels`를 사용하는 분기가 있다. | 승인 판정의 `yongshinAnalysis`만 좁혀서 `resolveYeoniBeautyTheme`으로 투영한다. |
| 대표 상담·무료 요리 | `index.html`의 `#cdSignatureConsult`, `app/recipes/page.jsx`의 `RecipesPage`, `lib/lifestyle/recipes.mjs`의 `RECIPES`. | 홈과 요리 목록에서 동일 상품으로 연결한다. 요리 `ItemList`와 `Recipe` 구조화 데이터는 요리에만 사용한다. 정적 셸의 public 미러는 원본 변경 시 기존 생성 절차를 따른다. |
| 마스터·공용 화면 | `src/features/expert-characters/index.ts`의 `getExpertCharacter('yeoni')`, `yeoni.ts`의 `moods.idle`. `app/components/expert-consulting/ExpertConsultationFrame.tsx`의 `ExpertHero`, `GuidedFlowShell`, `app/yeongnyangi/_lib/use-profiles.ts`의 `useProfiles`. | 개발 화면에 승인된 인간형 기본 인물 컷을 썼다. 실제 입력은 공용 단계형 셸·프로필 선택으로 연결하고 결과는 뷰티 구조에 맞춰 렌더링한다. |
| 상품·가격 | `worker/lib/paid-feature-registry.js`가 가격 정본. `worker/payments/catalog.js`의 `resolveProduct`, `assertProductSaleOpen`, `assertProductSaleNotPaused`. | 기능 정본 `yeoni-beauty-recipe`의 단건 가격은 `20000 KRW`. 새 모의 구매 증빙에 적용한다. 이행에는 구매 당시 확인된 금액을 사용한다. 운영 판매 정본 등록과 신규 주문 검사는 후속 단계다. |
| 결제수단 | `worker/lib/portone.js`의 `getPortOneConfig`에서 PortOne V2 KG이니시스·카카오페이 채널 확인. `worker/payments/passes.js`, `worker/payments/moonstone.js`와 `worker/yeongnyangi/per-use-access.js`에 이용권·월정석 관련 경로가 있다. | 이 상품에서 실제 이용할 수단과 한도 적용은 미확정. 승인된 수단만 공통 체크아웃에 연결한다. |
| 요청·결제 확인 | `worker/routes/yeongnyangi.js`의 `handleYeongnyangiRoutes` → `prepareFortune` → `worker/yeongnyangi/payment-intent.js`의 `assertFortunePaymentIntent` → `worker/payments/orders.js`의 `createOrder` → `worker/payments/index.js`의 `confirmOrder`·`settleVerifiedOrder` → `claimFortunePayment`·회차 권한 지급. | 주문 발급·공급자 재조회·권한 증빙·중복 처리 원리를 재사용한다. 현재 영냥이 전용 상품 접두사와 요청 ID 계약은 새 상품에 맞는 분기가 필요하다. |
| 큐·결과 저장 | `worker/yeongnyangi/queue.js`의 `enqueuePaidConsultation` → `consumeConsultationQueue` → `activateFortune`·`generateNextChapter` → `repository.js`의 `claimChapter`·`finishChapter`. | 기존 큐와 주문 증빙을 바탕으로 한 생성 잠금·검증 결과 저장을 재사용한다. 뷰티 분기에는 선호와 허용 후보만 넘기고, 검증된 결과만 보관한다. |
| 복구·취소 | `worker/yeongnyangi/retry.js`의 `retryFortune`, `recovery.js`의 `runYeongnyangiRecovery`, `runPaymentsV2Reconcile`, `orders.js`의 `markOrderCancelled`. | 결제 확인 지연이나 큐 발행 실패 시 기존 주문을 대사해 이어간다. 제공 전 고객 취소는 신규 어댑터에서 완료 저장과 경합하지 않게 예약한다. |
| 환급·복원 | `worker/yeongnyangi/terminal-refund.js`의 `reserveDeliveryRefund`·`settlePendingDeliveryRefund`, `worker/lib/payment-refund.js`의 `refundPaymentAsOperator`, `repository.js`의 `refundReservedDelivery`, `moonstone-refund.js`의 `refundTerminalMoonstone`. | 원 결제 취소와 이용권 한도·월정석 원장 복원을 원 거래 증빙별로 처리한다. 취소 대기와 최종 성공을 구분한다. |
| 보관함 | 영냥이 목록은 `worker/routes/yeongnyangi.js`에서 `persona:null`로 제한한다. 꿀꿀운세 `/records/`는 `worker/routes/records.js` → `worker/lib/record-library.js`의 `listRecords`·`readRecord`로 읽고, `lib/records/service-registry.js`에서 서비스별 조회를 정한다. | 공유 컬렉션을 쓰는 경우에도 전용 `featureKey`와 `persona: 'yeoni'`를 함께 제한한다. 완료 결과는 저장본으로 열어준다. |
| 인프라·관측 | Next.js 정적 내보내기, Cloudflare Pages·Workers·Queues, `worker/lib/db.js`의 MongoDB Atlas 연결, `providers/code-destiny.ts`·`lib/llm-client.ts`의 Gemini와 Workers AI 폴백. Worker 로그, `llm-usage-meter.js`·`provider-outage-alert.js`, `js/core/analytics.js`의 GA4. | 상태·소요 시간·오류·재시도·환급만 관측한다. 실제 운영에 배포된 채널, 모델, 지역, 공급자 계약과 로그 보관 조건은 미확인이다. |

## 상품 계약

- 무료 소개는 로그인 없이 열리는 설명과 가상 결과 예시, AI 사용과 거래조건 안내로 구성한다. 유료 결과는 요약, 사주 후보의 문화 해설, 관리 순서, 제품 선택 기준, 주의점과 대안을 제공한다. 1단계 예시는 개발 전용이며 공개 진입과 신규 판매 상태는 모두 비활성이다.
- 사주 프로필이 없으면 기존 등록 동선으로, 필수 출생정보가 불충분하거나 시각이 모호하면 기존 프로필 확인 동선으로 안내한다. 승인 엔진이 후보를 보류하거나 빈 후보를 반환하면 계속 미리보기만 제공한다. 복수 후보는 그대로 보여준다. 저장한 결과는 프로필 수정과 엔진 갱신 후에도 현재 주문의 승인 근거와 본문을 사용한다.
- 후보를 고를 때 제품 용도·사용 조건·선호·예산·시간을 적용한다. 오행은 선택된 결과를 풀어주는 문화적 테마다. 구체적인 얼굴 사용 안내는 출처와 검토 상태가 확인된 공용 콘텐츠만 사용한다. 적합한 팩 안내가 없으면 제품 표시에서 확인할 수 있는 완제품 정보나 기본 홈케어로 대체한다. 일반 피부 관리 정보와 화장품 선택을 다루며, 질환 평가·치료, 개별 팩 배합, 실물 판매는 범위 밖이다.
- 단건 가격은 20,000원이다. 운영 채널과 이용권·월정석 적용은 미확정이다. 제공 시간은 모의 흐름의 동작 확인에 이어 승인된 측정에서 결제 확인부터 검증된 결과 저장까지 성공·복구 구간을 실측한 뒤 정한다. 1단계에는 약속 시간을 표시하지 않는다. 지원 언어는 한국어다.
- 구매자의 정상 결과는 보관함에서 읽을 수 있다. 가격 변경·이용권 한도 변화와 독립적으로 저장본을 읽고 정상 탈퇴·환급의 접근 회수를 적용한다. 제공 시간과 재열람 기간, 미결제 주문·로그·공급자 기록의 상품별 보관 기간은 미확정이다.
- 취소 운영안은 전체 결과가 검증·저장되어 열람 가능해지기 전까지다. 생성 완료와 취소 예약 중 하나만 성공하게 한다. 단건 결제는 원 결제수단 취소가 확인된 후 환급 완료로 표시한다. 이용권은 원 차감 한도, 월정석은 원 차감 원장에 각각 한 번 복원한다. 재시도는 같은 주문의 증빙과 고정 입력을 사용한다. 정상 결과 제공 후에는 기존 약관과 고객지원 절차로 연결한다. 고객 취소의 운영 적용과 적용 결제수단별 문구는 검토 대기다.

## 최소 입력·외부 전송

2단계는 가상 데이터로 계정 범위 입력 → 사주 계산·후보 투영 → 최소 AI 객체 구성 → 모의 결과 조립 → 저장·재열람·삭제 흐름을 검증한다. 운영 연결과 외부 처리자 조건은 [데이터·개인정보 명세](DATA_PRIVACY.md)를 따른다.

| 필드 | 수집·이용 목적 | 저장 위치 | 외부 AI 전송 | 보관·삭제 | 고지·동의 근거 |
| --- | --- | --- | --- | --- | --- |
| `profileId` | 기존 프로필 선택 및 소유 확인 | 요청 중에만 사용 | 없음 | 저장 제외 | 프로필 재사용 목적과 조회 안내 |
| 출생정보 | 기존 프로필에서 명식 산출에 필요한 항목만 읽음 | 원본 `ProfileCard` | 없음 | 기존 프로필 정책 | 출생정보 조회 목적 안내 |
| `goal` | 기본 관리·보습·낮 관리 목표 | 주문 확정에 사용한 고정 서버 입력 | 열거값 | 입력 보관 기간 미확정 | 개인화와 복구 목적·전송 항목 사전 고지 |
| `texturePreference` | 사용감 반영 | 동일 | 열거값 | 동일 | 동일 |
| `fragrancePreference` | 향 선호 반영 | 동일 | 열거값 | 동일 | 동일 |
| `budgetKRW` | 화장품 예산 반영 | 동일 | 예산 구간 | 동일 | 동일 |
| `routineMinutes` | 관리 시간 반영 | 동일 | 열거값 | 동일 | 동일 |
| 사주 후보·계산 버전 | 문화적 테마와 주문 재현 | 고정 서버 파생값 | 승인된 오행 코드만 예정 | 입력과 결과 보관 기준을 구분해 확정 | 사주 활용 목적 안내 |
| 검토 후보·결과 | 후보 설명 정리, 계정의 결과 열람 | 요청의 후보 참조와 검증된 결과 | 후보 ID·유형과 허용된 순서·문구 코드만 입력 | 결과는 보관함 정책 적용. 공급자 처리 기간 미확인 | 생성형 AI 사용 및 공급자 처리 안내 |
| 피부 타입, 상세 건강, 알레르기·병력·복용약·치료·시술·사진, 기존 상담 | 수집 제외 | 없음 | 없음 | 해당 없음 | 피부 타입은 질문·목적·근거·고지 확인 전 비활성 |

외부 AI 요청 객체에는 이름, 계정·주문·프로필 식별자, 생년월일·출생 시각·위치, 명식, 건강운·기존 대화, 사용자 자유 입력이 들어가지 않는다. 테마로 사용할 오행 코드는 별도로 투영한다. 운영 호출은 비활성이다. 입력·프롬프트·결과·원본 공급자 응답은 분석 이벤트와 로그에 넣지 않는다.

## 정책 버전과 출시 조건

- 상품과 입력은 버전 `1`, 새 결과는 버전 `2`, 콘텐츠는 `yeoni-beauty-catalog-v1`이다. 기존 모의 주문의 결과 버전 `1` 읽기를 지원한다.
- 기준 커밋 `worker/payments/policy-versions.js`의 주문 증빙은 약관 `2026-11-05`, 개인정보처리방침 `2026-11-28`이다. 주문 당시 게시 버전과 고지·동의 기록은 별개다. 실제 출시 직전 현행 문서와 상품의 절차를 대조한다.
- 적용 결제수단, 취소 운영안, 실측 제공 시간, 개인정보 처리 근거·고지·국외 이전, 세부 보관 기간과 공급자 조건을 출시 전에 확인한다. 생성형 AI 사용은 입력·결제 전 안내와 결과 화면에 반영한다. [전자상거래법 제17조·제18조](https://www.law.go.kr/법령/전자상거래법/제17조) · [개인정보 보호법 제15조·제16조](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1029334879) · [개인정보 보호법 제28조의8](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1029334743) · [인공지능기본법 제31조](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1031810717)

## 1단계 골격과 검증

- `lib/lifestyle/yeoni-beauty-contract.mjs`에 상품 키, 승인 마스터, 예정 상세 경로, 입력·결과 검증, 최소 AI 입력 투영, 신규 판매 조건과 서버가 확인한 기존 주문 상태의 접근 규칙을 둔다. 이 모듈은 운영 경로에 연결하지 않았다.
- `app/dev/yeoni-beauty/page.dev.tsx`와 `preview.module.css`는 기존 인간형 연이 기본 컷을 쓰는 개발 전용 예시다. `next.config.mjs`의 개발 전용 페이지 확장자, `noindex`, 고정 가상 자료를 사용한다. 운영 공개 URL, 사이트맵, 구조화 데이터에는 추가하지 않았다.
- `npm run test:jest -- --runInBand --runTestsByPath ...`로 계약·영냥이 결제 의도·큐·이행·복구·환급·보관함 7개 스위트, 134개 테스트가 통과했다. 실제 결제, 실 LLM, 운영 DB 쓰기와 배포는 실행하지 않았다.
- `npm run dev`의 모의 서버에서 개발 경로 200과 예정 공개 경로 404를 확인했다. 360·390·430·1280px에서 가로 넘침과 이미지·제목 겹침이 없었으며, 44px 버튼과 `noindex`를 확인했다. 결과 예시 링크와 두 프로필 상태 안내는 키보드와 클릭으로 검수했다.
- `npm run check:fast -- --plan`은 구현 변경 5개를 `critical`로 분류했다. 로컬 Git 전송과 파일 읽기 권한을 확보해 다시 실행한 `npm run check:fast`는 통과했다. Node 6,046개 및 Jest 8,914개가 통과했고 Jest 1개가 건너뛰어졌다. 린트·타입 검사·결제 정책 검사·Worker 드라이런도 통과했다. 첫 제한 환경의 실행은 기존 임시 Git 전송과 역서 데이터 로딩 단계에서 실패했다.
- 커밋된 트리에서 `npm run check:pre-push`를 통과했다. 홈 레지스트리, public 미러, 사이트맵 1,115개, SEO 레지스트리와 저장소 위생 검사를 확인했다.
- 공유 `main`의 기존 변경을 보존했다. Git 건식 병합은 기존 미추적 파일의 덮어쓰기 가능성을 반환했다. 전달 재개 정보는 [인수인계](../handoff/yeoni-beauty-2026-11-29.md)에 있다.

## 2단계 구현과 검증

- `worker/yeoni-beauty/`에 프로필 투영, 요청·응답 검증, 구매 증빙과 콘텐츠 저장 분리, 구매자 범위 저장·조회·삭제를 구현했다. 기존 탈퇴 절차에 전용 컬렉션 정리를 연결했다. 거래 원장 쓰기와 실제 공급자 호출은 모의 경로에 없다.
- `npm run test:jest -- --runInBand --runTestsByPath`로 계약·사주 투영·저장·탈퇴 3개 스위트, 43개 테스트가 통과했다. 모의 HTTP 요청에서는 두 세션의 교차 열람·삭제 차단, 본문 외 입력 거절, 삭제 뒤 본문 미반환을 확인했다.
- `npm run dev`의 개발 서버에서 360·390·430·1280px 가로 넘침, 44px 입력 조작, 한국어 선택, 생성·열람·삭제·판정 보류를 확인했다. 외부 연동이 차단된 브라우저에서 데이터 요청은 고정 URL 4건만 있었으며 이 기능의 브라우저 저장 키가 없었다. 어두운 공용 배경에서 표면색을 적용한 뒤 입력 라벨 대비를 약 14.08:1로 확인했다.
- `npm run check:fast`는 린트·타입 검사·Node 6,046개를 통과한 뒤 미등록 모의 환경 키를 감지했다. 서버 페이지에서 기존 `CD_MOCK_DEV`를 사용하도록 수정하고 개발 폼·CSP와 변경 페이지 린트를 확인했다. 같은 검증 계획에서 `verify:env-parity`부터 이어 실행해 결제·권한 검사, Worker 드라이런과 Jest 8,922개를 통과했다. Jest 1개는 건너뛰었다.
- 커밋 트리 `npm run check:pre-push`가 통과했다. 공유 `main`에서는 건식 병합이 기존 미추적 파일을 덮어쓸 가능성을 반환해 병합·푸시를 보류했다.
- 운영 백업과 복원, 외부 생성·폴백 계약, 회사별 보관·학습 조건은 미확인이다. [외부 처리자 확인표](DATA_PRIVACY.md)에 코드와 공개 고지에서 확인한 값, 운영에서 확인할 값을 구분했다.

## 3단계 구현과 검증

- `lib/lifestyle/yeoni-beauty-catalog.mjs`에는 5가지 유형 18개 항목과 출처·확인 범위가 있다. 공용 팩은 전 조건의 근거가 확인되지 않아 후보 0개이며 기본 홈케어를 제공한다. 식사용 연결은 조리 콘텐츠로만 유지한다.
- `worker/yeoni-beauty/generation.js`에서 후보 선정, 허용 계획 검증, 서버 원문 결합을 처리한다. `data.js`와 `repository.js`는 같은 구매의 실행을 한 번 예약한다. 최대 두 시도 뒤에도 결과가 잘못되면 실패로 저장하며, 진행 중 결과 삭제는 뒤늦은 완료를 차단한다.
- 기능 정의와 모의 단건 증빙의 금액은 20,000원이다. 이전 주문의 거래 금액과 저장본은 보존한다. 공개 진입·운영 신규 판매·외부 AI 호출은 비활성이다.
- 대상 Jest 4개 스위트 53개가 통과했다. 관리 목표·시간·사용감·향·예산 반영, 다섯 오행의 피부 관리 후보 분리, 미등록 참조 ID와 금지 텍스트 거절, DIY 대안, 두 차례 실패와 동시 생성·삭제, 기존 결과를 검증했다.
- 모의 개발 경로에서 두 결과의 차이, 360·390·430·1280px 가로 넘침 없음, 저장본 재열람 및 삭제, 390px 참고 자료 연결, 3단계 당시 예정 공개 경로 404와 개발 페이지 `noindex`를 확인했다. [카탈로그와 생성 샘플](CATALOG_AND_GENERATION.md)
- 운영자·전문가 검토, 공급자 계약·개인정보 고지, 실제 제공 시간, 생성 작업 대사·재개와 원거래 환급은 후속 단계에 남아 있다.

- 3단계 전체 `npm run check:fast`가 통과했다. Node 6,046개, Jest 8,932개가 통과하고 Jest 1개는 건너뛰었다. Worker 드라이런과 프리푸시 검사도 통과했다.

## 4단계 대표 상담·레시피·모의 주문 미리보기

- 정식 상품 경로 구조는 `/yeoni-beauty/`다. `app/yeoni-beauty/page.dev.tsx`에서 로컬 모의 서버일 때만 열며 이전 개발 URL도 같은 화면을 렌더링한다. 소개, 가상 요약 카드, 제공 항목·AI·시간·재열람·취소 안내, 선택 입력, 20,000원 주문 확인, 저장 결과 순으로 구성했다.
- 홈 대표 상담의 소스는 `lib/marketing/home-consultation-picker.mjs`다. 루프백과 모의 응답 헤더가 모두 맞을 때만 템플릿 카드를 표시한다. 운영 호스트에서는 요청과 카드 이미지 로드가 발생하지 않는다. 레시피 페이지도 모의 환경에서만 해당 상품을 연결하며 기존 무료 요리 40개와 `ItemList`를 유지한다.
- 대표 초상은 승인된 인간형 한복 연이 원본 `public/images/master-profiles/yeoni-love-portrait.webp` 600×720이다. 현행 승인 원본은 아이보리 꽃무늬 한복과 장밋빛 치마다. 홈·레시피에는 360×432 기존 변형을 지연 로딩한다.
- 보조 삽화 `public/images/yeoni-beauty/moonlit-vanity-v1-900.webp`는 공식 한복 초상과 꽃돼지 공식 프로필 시트를 참조해 만든 900×600 WebP 120,316바이트다. 소개 예시 위치에 지연 로딩한다. 코드 기준과 에셋 출처는 [인간형 참고](../design/consultation-room-media.md)와 [꽃돼지 공식 시트](../design/character-references/yeoni-profile-v1.png)다.
- `scripts/fixtures/mock-yeoni-beauty.mjs`의 준비·모의 승인·상태·재열람·취소는 전용 세션과 기존 최소 입력, 주문 정본, 후보 선정 및 결과 검증을 사용한다. 테스트 주문에도 20,000원을 표시하며 실제 청구는 없다. 승인, 입력 확인, 생성, 저장, 완료는 모의 서버가 기록한 사건을 사용한다.
- 잘못된 분석 입력은 주문 확인 전에 안내한다. 검증 후 결과가 없으면 확인된 모의 구매 상태, 주문 상태 확인, 모의 취소, 문의 링크를 표시한다. 같은 주문은 한 번만 승인하며, 정상 제공 전 모의 주문을 취소하면 증빙을 회수하고 뒤늦은 저장을 차단한다. 운영 결제·생성 큐·환급·보관함은 후속 연결 대상이다.
- 모의 흐름과 기존 개발 서버 대상 Node 8개를 통과했다. 제품 경계, 소유자, 진행 이력, 검증 실패, 미제공 취소, 저장·재열람·삭제를 확인했다. Impeccable 검사에서 변경 경로의 검출 항목이 없었다.
- 로컬 브라우저에서 대표 상담·요리 목록의 직접 진입, 360·390·430·1366px 가로 넘침, 46px 조작 크기, 포커스 전환, 접근성 트리의 상태 이름, 동작 줄이기, 재열람과 실패 후 취소를 확인했다. 측정한 탐색 링크·시작 버튼 대비 11.72:1, 입력 대비 14.74:1이다. 실제 스크린리더 음성 출력은 측정하지 않았다.
- 사이트맵에는 미리보기 경로가 없으며 기존 URL 1,115개를 유지한다. 홈 미러와 레시피 목록의 변경으로 기존 URL 날짜 6개를 갱신했다.
- 첫 `npm run check:fast`에서 기존 홈·레시피의 사이트맵 날짜 원장 차이를 확인했다. 모의 카드 스타일을 목록에만 적용하도록 분리한 뒤 날짜 원장을 재생성했다. 재실행한 전체 검사는 Node 6,049개, Jest 8,932개 통과 및 Jest 1개 건너뜀으로 끝났다. 결제 가드 78개, 타입·린트, Worker 드라이런과 `npm run check:pre-push`도 통과했다.
- 화면·모의 주문 기준 커밋은 `016cee718a`다. 공유 `main`의 미추적 `__tests__/ui/legacy-home-head.test.mjs`로 인해 건식 병합이 멈췄다. 작업트리와 로컬 미리보기를 남겼으며 푸시·원격 CI·운영 배포는 미실행이다.

## 5~7단계 검증과 운영 준비

- 신규 서버 코드는 `worker/yeoni-beauty/{billing,work,refund}.js`와 `worker/routes/yeoni-beauty.js`에 있다. 공통 결제 승인에서 영냥이 큐를 거쳐 중복 차감 없이 검증된 결과를 저장한다. 주문 상태·제공 가능·최초 열람·환급을 각각 기록하고 구매자가 결과를 삭제하면 본문과 선택값을 지운다. [재사용 코드와 재현 절차](PAYMENT_AND_RECOVERY.md)
- 테스트에서 공통 결제·영냥이 회귀와 함께 Jest 14개 스위트 300개, 홈·레시피·모의 주문·보관함·색인 대상 Node 28개를 통과했다. 결제 게이트 78개와 타입도 통과했다. 최초 전체 검사의 Node 단계가 잡아낸 색인 및 보관함 레지스트리 누락 두 건은 수정했고 대상 테스트에서 재확인했다.
- 로컬 미리보기의 가상 거래는 실제 네트워크로 결제를 요청하지 않는다. 공개 진입·신규 판매·운영 AI 플래그의 기본값은 모두 꺼져 있다. 계약 시행일, 제공 시간, 재열람 기간, 외부 처리·백업과 운영 결제/환급 옵션은 아직 미확정이다. [공개 정책 대조와 변경안](POLICY_DRAFT.md)
- 2026-11-29 운영 배포 지시로 판매를 닫은 코드 승격만 진행할 수 있다. 운영 배포 후보는 원격 main의 발효주 요리 출판물 세 편과 기존 무료 요리 40편을 포함하며, 사이트맵은 1,118개 URL이다. 운영 실결제·실환급 및 과금 LLM 사용은 승인 범위 밖이다.

## 화장법·어울리는 음식 안내 보완

- 같은 날 추가 요청으로 결과의 첫 오행에서 화장품 유형과 색, 바르는 위치와 방법, 테마 설명을 결합했다. 음식 추천은 기존 조리 목록에서 맛이 어울리는 메뉴 두 가지를 제시한다. 피부 관리 후보는 사용감·용도·예산·시간을 고려하며 화장법·음식 설명을 담은 데이터는 외부 AI로 보내지 않는다.
- 세 가지 Jest 스위트에서 다섯 오행, 짧은 시간의 한 단계 화장, 변조 차단, 이전 저장본 열람을 확인했다. 390px 모의 결과에서 수(水) 테마의 장밋빛 립스틱과 음식 두 가지, 실제 조리 경로를 확인했다.
- 공개 판매를 닫은 첫 운영 릴리스 커밋 `53ec3c3977`은 공통 결제 상세의 `consultationHref` 호환 검사에서 멈췄다. Pages와 Worker는 직전 버전 `9e6352e9ef`을 그대로 제공했다. 일반 주문에는 빈 링크 값을 반환하도록 호환 계약을 바로잡고, 유효한 연이 주문에만 전용 링크를 보이는 테스트를 추가했다. [첫 운영 릴리스](https://github.com/rei1237/codedestiny/actions/runs/46250626278)
- 수정한 후보 `81b25f7754`는 운영 승격을 요청했으나, 전체 Jest의 공개 후기 카탈로그 미분류를 확인하고 이전 Pages·Worker 버전이 제공되는 상태에서 취소했다. 판매 전 상품을 공개 후기 목록에서 명시적으로 제외했다. [운영 재시도](https://github.com/rei1237/codedestiny/actions/runs/46252175456)

## 음식 결과 이미지

- 새 삽화는 `public/images/yeoni-beauty/moonlit-table-v1.webp`다. 내장 ImageGen으로 제작했다. 사용 프롬프트는 “Use case: stylized-concept. Create a wide landscape editorial illustration for the food-recommendation chapter of a refined Korean moonlit beauty guide. A pale ivory porcelain bowl with a delicately scalloped rim (empty), celadon saucer, slender dark walnut chopsticks on a ceramic rest and tea on an ivory linen table, with a tiny lotus sprig and a quietly textured deep-indigo window behind. Warm low gold lantern light meets soft cool moonlight. Subtle brushwork like a contemporary Korean illustrated food magazine, crisp tactile materials, sophisticated, calm, believable still life. Wide horizontal composition for a short mobile banner with the still life in the central horizontal band, calm side margins, subject readable in a 2.6:1 crop. No people, no text, no letters, no logo, no watermark, no specific meal or plated dish, no props that look like cosmetics or medicine.”
- 각 음식은 해당 요리 웹툰의 표지를 384×256 WebP로 변환해 `public/images/yeoni-beauty/food/`에 둔다. 삽화 1장과 음식 표지 10장은 모두 272,274바이트다. 실제 결과에는 해당 음식 두 장과 삽화만 지연 로딩한다. 구매자 ID나 선택값은 이미지 URL에 넣지 않는다.
- 360px·390px에서는 그림과 내용을 한 줄에 배치하고 1366px에서는 카드를 두 열로 놓았다. 세 화면에서 이미지 세 장의 로딩, 가로 넘침 없음, 두 요리 링크의 이름과 높이 44px를 확인했다. 모의 브라우저에는 가상 주문만 사용했다.
- 이 결과를 포함한 후보 `2b1547ccc5`에서 Jest 8,948개가 통과하고 1개가 건너뛰어졌다. 운영 정적 빌드 검사가 비공개 상품 페이지의 고유 메타 설명 누락으로 승격 전에 중단되어, 주문 상태와 결과 조회를 설명하는 전용 문구를 추가했다. [빌드 검사 기록](https://github.com/rei1237/codedestiny/actions/runs/46253131098)
- 영냥이 마스코트 변경이 포함된 원격 main을 기준으로 로컬 `npm run build:cf`가 통과했다. 정적 산출물의 고유 설명, `noindex, nofollow, noarchive`, 새 주문 비활성 문구, 식탁 이미지를 직접 확인했다. 이 검증에는 실제 외부 호출과 운영 업로드를 사용하지 않았다.

## 운영 반영과 무과금 점검

- 2026-11-29 20:37 KST에 Pages `/version.json`과 Worker `/api/version`이 모두 릴리스 커밋 `ef4863a763fbecfcb9604b562cb9ec1dfa8ed173`을 제공하는 것을 확인했다. [운영 릴리스](https://github.com/rei1237/codedestiny/actions/runs/46255929849) · [커밋의 GitHub CI](https://github.com/rei1237/codedestiny/actions/runs/46255910910)
- 운영 상품 페이지는 200, 판매 대기, 가상 안내자, 보관함 링크, 검색 제외로 확인했다. 메인과 요리 목록에 신규 카드가 표시되지 않는다. 운영 가격 조회는 20,000원이다. 식탁과 음식 표지 WebP, 무료 요리 40편과 발효주 연결, 영냥이 상품 28개, 이용권 목록, 보관함과 구매 내역이 열렸다. 공개 후기 목록에서 뷰티 상품이 제외됐다.
- 비로그인 `POST /api/yeoni-beauty/read`는 `401 LOGIN_REQUIRED`와 `private, no-store` 및 `noindex`를 반환했다. 서비스 상태 확인은 정상이고 공개 응답의 경로 메트릭은 비활성이다. 기존 소비자의 인증된 구매 내역, 실제 PG 승인·환급, 운영 LLM·로그·세션 리플레이 계약은 검증하지 않았다.
- 운영 공개 진입·신규 판매·이 기능의 외부 AI 호출은 비활성이다. 판매 전에 제공 시간과 재열람 기간을 측정·확정하고, 구매 고지와 외부 처리·백업 삭제 계약을 검토하고, 공통 결제 SDK를 사용할 공개 체크아웃을 연결·검수한다. 문제 시 신규 판매만 중단하고 기존 구매 처리의 권한·큐·열람·환급을 보존한다. [운영 단계와 롤백](PAYMENT_AND_RECOVERY.md)

## 판매 전 무과금 재점검 · 2026-11-29 KST

| 단계 | 운영에서 확인한 결과 | 격리 모의에서 확인한 결과 |
| --- | --- | --- |
| 구매 화면 | Pages·Worker 모두 `ef4863a763`. 390px 상품 화면에 판매 대기 문구·보관함 링크가 있고 구매 버튼은 0개다. 홈과 요리 목록의 공개 카드도 없다. 가격 API는 20,000원이며 모의 진입 API는 404다. | 브라우저의 가상 주문 확인 화면에 20,000원과 무과금 안내가 표시된다. |
| 생성·저장·재열람 | 비로그인 주문 준비·결과·최근 주문 요청은 `401 LOGIN_REQUIRED`와 `private, no-store`를 반환한다. 운영의 구매자 권한으로 생성하고 저장본을 열 수 있는 무과금 경로는 확인되지 않았다. | 브라우저 새로고침 후 처음 저장된 원문과 일치한다. Worker 통합 테스트에서 보관함 반환 내용과 주문의 저장 결과가 같고 다른 계정 조회가 거절된다. |
| 취소 | 비로그인 취소 요청은 `401 LOGIN_REQUIRED`다. 운영 주문 등록과 취소 처리는 실행하지 않았다. | 생성 실패 주문을 화면에서 취소했다. Worker 통합 테스트에서 제공 전 취소·중복 환급 복원과 제공 완료 건 취소 거절을 확인했다. |

- `npm run test:jest -- --runInBand --runTestsByPath __tests__/worker/yeoni-beauty-checkout.test.js __tests__/worker/yeoni-beauty-integration.test.js` 14개와 `node --test __tests__/ui/yeoni-beauty-flow.test.mjs` 3개가 통과했다. 실제 PG 요청, 이용권·월정석 차감, 외부 LLM 호출, 운영 DB 쓰기는 없었다.
- **제공 시간 미확정.** 배포된 주문 정본의 `providedWithinMinutes`가 `null`이다. 결제 확인부터 `delivery.availableAt`까지 운영 실측값이 없어 생성 호출 제한과 모의 시간은 약속 시간에 사용하지 않는다.
- **보관·재열람 기간 미확정.** 주문 정본의 `contentRetentionDays`가 `null`이다. 운영 연결 설정으로 `code_destiny.yeoni_beauty_deliveries` 한 컬렉션의 인덱스 메타데이터만 읽었으며 DB는 컬렉션 없음(`NamespaceNotFound`, 26)을 반환했다. 구매 결과와 거래 원장의 보존 기준을 분리한다. 제품별 기간과 백업 삭제 적용은 미확인이다. [공개 개인정보처리방침](https://code-destiny.com/privacy/)
- 공개 진입·신규 판매·외부 AI 기본값은 꺼져 있다. 공통 SDK를 연결한 뒤 분리된 무과금 검수 경로에서 승인·저장·소유자 재열람·미제공 취소를 검증하고 운영에 적용할 제공 시간·보관 조건과 구매 전 고지를 확정한다.

## 격리 구매 검수와 활성화 준비

- `npm run qa:yeoni-beauty`로 새 주문의 공통 결제 HTTP 처리, 영냥이 큐, 구매자만 읽는 저장 결과와 통합 보관함, 다음 주문의 제공 전 취소·가상 원거래 환급을 실행한다. 판매 중지를 넣은 뒤 기존 결과의 재열람과 취소·환급이 유지됨을 확인했다. 모의 테스트의 외부 전송 차단과 브라우저 화면 검수는 [무과금 검수 환경](PAYMENT_AND_RECOVERY.md#무과금-검수-환경)에 기록했다.
- Jest 40개와 로컬 HTTP·격리 테스트 8개가 통과했다. 390px·1920px 루프백 화면에서 20,000원·무과금 표시, 가로 넘침 없음, 저장한 본문의 새로고침 뒤 재열람, 생성 실패 주문의 취소를 확인했다. 모의 결제 버튼부터 결과 표시까지 각 한 번 측정했으며 390px에서 1.89초, 1920px에서 1.74초였다. 이 값에는 브라우저 표시 시간이 포함되며 운영 제공 시간으로 사용하지 않는다.
- `BeautyCheckout.tsx`가 최소 입력·서버 견적·카드 결제 창을 연결한다. 공통 PG 복귀 후 서버 확인과 결제·생성 상태를 조회하며, 실제 본문 열기는 별도로 기록한다. 이름과 프로필 선택 식별자만 목록에 반환하며, 주문에 프로필 전체를 저장하지 않는다.
- `yeoni-beauty-sale.mjs`가 판매 승인 조건을 정의한다. 가격은 기존 20,000원이다. 제공 시간·재열람 조건·처리자 고지 버전·정책 버전·결제수단이 확정되어야 새 주문을 준비하고 기존 이용권 및 월정석을 차감할 수 있다. 현재 `saleTerms`는 미설정이고 정책은 초안이며 공개 진입·신규 판매·외부 AI는 비활성이다.
- 실측 기준은 카드 승인 또는 차감 확정부터 검증 결과를 열 수 있는 시점까지다. 실제 PortOne 테스트 채널·운영 LLM·운영 DB·백업과 운영 제공 시간 및 상품별 재열람 고지는 미확정이다. [출시 전 확인 목록](PAYMENT_AND_RECOVERY.md#출시-전에-확정할-항목)

## 무과금 채널·큐·운영 보관 확인 · 2026-11-30 KST

- 포트원 테스트 이력에서 현재 스테이징 기본 채널이 KG이니시스 V2임을 확인했다. 해당 채널은 테스트에서도 실제 출금이 가능하므로 연이 신규 승인·취소는 보류했다. 출금 없는 카드 테스트 채널과 격리된 검수 경로가 필요하다. 운영 페이지는 판매 대기였으며 운영·스테이징 배포는 실행하지 않았다.
- 실제 시간으로 큐 대기 5초와 실패 후 60초 재시도를 실행했다. 가상 승인부터 구매자 읽기까지 각각 5.08초와 61.37초였다. [측정표와 재현 조건](PAYMENT_AND_RECOVERY.md#포트원-채널과-제공-시간-점검--2026-11-30-kst)
- 운영 DB에서 공통 미결제 TTL과 결제 원장의 TTL 부재를 확인했다. 상품 컬렉션은 미생성이며 Atlas 백업은 403으로 확인하지 못했다. 재열람·삭제의 기존 보호 기준과 미확정 백업 검증을 분리해 기록했다. [인덱스와 재열람 기준](DATA_PRIVACY.md#운영-인덱스와-재열람-기준--2026-11-30-kst)
- 문서 `npm run check:fast`와 `npm run qa:yeoni-beauty`가 통과했다. 연이 Jest 40개와 브라우저용 로컬 HTTP·격리 테스트 8개를 다시 확인했다.
- 판매 준비 커밋 `f84d74f960`의 로컬 검사는 통과했다. 공식 main CI는 Toss 앱 확장 번들 크기 110,116,205바이트가 한도 100,000,000바이트를 초과해 실패했다. [공식 CI 결과](https://github.com/rei1237/codedestiny/actions/runs/46263478647)

## 판매 직전 검수 재개

- `01124de4db`의 CI에서 이전 Toss 번들 문제가 해소됐다. 기존 문서를 최신 main에 맞춰 갱신했다. 운영 Pages·Worker는 `29c6779a4d`였고 판매 대기 화면과 결제 버튼 부재를 다시 확인했다. [main CI](https://github.com/rei1237/codedestiny/actions/runs/46321579657)
- 스테이징 카드 채널은 여전히 실제 출금이 가능한 KG이니시스 `TEST`였고, PortOne과 Atlas 브라우저 세션은 로그인 화면을 표시했다. 실제 승인·취소는 새로 실행하지 않았다. Atlas 백업 조회는 `IP_ADDRESS_NOT_ON_ACCESS_LIST`로 막혔다. [결제 검수 순서](PAYMENT_AND_RECOVERY.md#재확인과-실제-무과금-검수-순서)
- 격리된 복원 모의에서 삭제 전 사본의 원문이 삭제 이력 적용 후 제거되고, 최신 환급 증빙과 탈퇴 이력이 각각 접근을 막는 것을 확인했다. 실제 복원본 검수에 필요한 읽기 권한과 확인 항목을 기록했다. 보관 기한, 운영 제공 시간, 판매 활성화는 보류 상태다. [복원 뒤 삭제 반영 확인](DATA_PRIVACY.md#복원-뒤-삭제-반영-확인)
- 이후 로그인한 Atlas 콘솔에서 Neo의 백업 정책과 최근 스냅샷 만료 예정 시각을 확인했다. 시점 복구 기간은 7일이며 월말 스냅샷은 12개월, 연간 스냅샷은 1년 보관한다. 복원 이력은 비어 있어 실제 삭제·탈퇴·환급 반영 검수는 대기 중이다. [백업 정책 실측](DATA_PRIVACY.md#atlas-백업-정책-실측)
