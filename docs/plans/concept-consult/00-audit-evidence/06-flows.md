# 06. 유료 상담 이용 동선 실측 (Phase 0)

- 기준: 워크트리 `concept-consult-audit-20261223-171143` (origin/main 8b4a281884), 2026-12-23
- 표기: [코드] = 코드 추적, [화면] = 운영 사이트 실제 확인(헤드리스 390x844, 비로그인), [추정] = 근거 부족
- 경로는 모두 워크트리 기준 상대 경로
- 목표: 프로필+이용권 보유자 홈→결과 첫 화면 3탭 이내 / 신규 사용자 입력 포함 6탭 이내

## 0. 전제: FLOW_V2 현재 상태

| 항목 | 값 | 근거 |
|---|---|---|
| 플래그 | 코드 상수 `FLOW_V2 = true` (환경 변수 아님) | `lib/flow-v2/flags.mjs:4` |
| 배포 | 2026-12-20 운영 배포, 문서 status `in-progress`, 다음 = STEP 8(지표) | `docs/handoff/flow-v2-payment-redesign-2026-12-19.md:16`, frontmatter |
| 적용 범위 | 웹·한국어만. 비ko·앱·토스·PG 복귀는 기존 결제창 | 같은 문서 `:170`, `app/life-book-ai/LifeBookAiClient.tsx:1777` |
| STEP 8 내부 목표 | "홈→pay_click 평균 탭 수 5 이하" (이번 목표 3/6 과 기준이 다름) | 같은 문서 `:106` |
| 이전 기준선(12-05, FLOW_V2 전) | `/`→결제 선택창 직전 합계 탭: 인생의 책 19+α, 영냥이 사주 16, 신년 14+α | `docs/ux-audit/2026-12-05-service-completion-phase0.md:187-205` |

공통 골격 [코드]: `/`(두 장 카드) → `/ggulggul/` 12카드 그리드(`#flowV2Home`) → `/consultations/<id>/` 상품 화면 → (비로그인이면 로그인 시트) → **기존 상품 페이지로 전체 이동** → 그 페이지의 제출 버튼 → 한 장 결제 시트 → PG → 결과.
즉 FLOW_V2 는 기존 페이지를 대체하지 않고 **앞에 화면 하나를 더 얹은 구조**다(`app/consultations/[slug]/_flow-v2/startCheckout.ts` 의 `location.assign`, `lib/catalog/checkout-adapters.mjs:34-47`).

## 1. 대표 상담 3개

| 구분 | 상담 | 고른 이유 |
|---|---|---|
| (a) 꿀꿀 App Router 대표 | 인생의 책 `life-golden-map` → `/life-book-ai/` (30,000원, `lib/catalog/product-catalog.mjs:60-61`) | 대표 3종 중 하나이고 STEP 6(결제 후 결과 즉시 이동)이 유일하게 적용된 기준 구현 |
| (b) 네오 | 네오 팩폭 전략실 `neo-direct-strategy` → `/neo-operation-room/` (30,000원, `product-catalog.mjs:66`) | 지정 대상. 인계 채널이 없는(navigate-only) 유일한 대표 상담 |
| (c) 기타 | 영냥이 사주 풀이 `saju-reading` → `/yeongnyangi/fortune/` → `/checkout/` (10,000원, `product-catalog.mjs:42`) | 케메트 신탁은 웹에서 무료 프로모(`lib/payment/free-fortune-policy.mjs:87`, 2027-02-12 까지)라 유료 동선이 없음. 영냥이는 별도 결제 화면(`/checkout/`)을 가진 다른 구조 |

탭 규칙: 버튼·링크·선택지 1회 = 1탭. 텍스트 입력은 "필드 n개"로 따로 센다. 로그인·PG 내부는 외부 단계(추정).

## 2. 단계 표

### (a) 인생의 책 — 시나리오 1 신규(비로그인·프로필 없음·단건)

| # | 화면 | 행동 | 누적 탭 | 전환 | 근거 |
|---|---|---|---|---|---|
| 1 | `/` | 꿀꿀 카드 탭 | 1 | 전체 이동(연출 0.7초 이내) | `app/page.js:87-90`, `app/components/MoonCardDraw.tsx:147-159`, `lib/navigation/moon-card-draw.mjs:1-6` |
| 2 | `/ggulggul/` 그리드 | "인생의 책" 카드 탭 | 2 | 전체 이동 | `lib/catalog/render-flow-v2-home.mjs:47`, `templates/home-funnel.html:180` |
| 3 | `/consultations/life-golden-map/` | 이름·생년월일 입력(필드 2), 성별 1탭, 태어난 시간 "모름" 1탭(또는 필드 1) | 4 | - | `FlowV2ProductScreen.tsx:88-124` |
| 4 | 같은 화면 | 하단 고정 CTA(가격 표시) | 5 | 로그인 시트(모달) | `FlowV2ProductScreen.tsx:175-195, 283-293` |
| 5 | 로그인 시트 | 제공자 버튼(카카오·네이버·구글) | 6 | 외부 OAuth [추정 최소 2단계] | `app/components/auth/LoginSheet.tsx:111-113` |
| 6 | `/consultations/life-golden-map/?lw=…` | 초안 복원됨. CTA **다시** 탭 | 7 | 전체 이동 | `FlowV2ProductScreen.tsx:154-166`, `startCheckout.ts` |
| 7 | `/life-book-ai/` | 폼이 채워져 있음. 제출 버튼 | 8 | 결제 시트(모달) | `LifeBookAiClient.tsx:1495-1503, 2068, 1776-1778` |
| 8 | 결제 시트 | [결제하기](수단 기본 선택) | 9 | 외부 PG 창 [추정 최소 2~3단계] | `PaymentSheet.tsx:281-299` |
| 9 | `/life-book-ai/result/?…pending=1` | 자동 이동, 생성 중 화면 | 9 | 전체 이동(자동) | `LifeBookAiClient.tsx:1558-1562, 1612-1617` |

합계: **9탭 / 화면 5개 + 모달 2 / 입력 필드 2(시간 입력 시 3) / 외부 2단(로그인, PG)**. 목표 6탭 대비 **+3**.

### (a) 인생의 책 — 시나리오 2 재방문(로그인·저장 프로필·이용권)

| # | 화면 | 행동 | 누적 탭 | 전환 | 근거 |
|---|---|---|---|---|---|
| 1 | `/` | 꿀꿀 카드 | 1 | 전체 이동 | 위와 같음 |
| 2 | `/ggulggul/` | 카드 | 2 | 전체 이동 | 위와 같음 |
| 3 | `/consultations/life-golden-map/` | CTA("이용권 …" 표시). 입력은 강제하지 않음(차단은 찻잔 선택뿐) | 3 | 전체 이동 | `FlowV2ProductScreen.tsx:149, 283-293` |
| 4 | `/life-book-ai/` | 저장 프로필이 폼에 자동 반영. 제출 | 4 | 시트 없이 바로 생성 | `LifeBookAiClient.tsx:1498-1503`(자동 반영), `:1728-1740`(access.ok → runGeneration) |
| 5 | `/life-book-ai/result/?pending=1` | 자동 이동 | 4 | 전체 이동(자동) | `:1612-1617` |

합계: **4탭 / 화면 5개 / 입력 0 / 외부 0**. 목표 3탭 대비 **+1**. (상품 화면에서 저장 프로필을 직접 고르면 5탭 — 피커는 자동 선택하지 않음 `app/components/SavedBirthProfilePicker.tsx:45`)

### (b) 네오 팩폭 전략실 — 시나리오 1 신규

| # | 화면 | 행동 | 누적 탭 | 전환 | 근거 |
|---|---|---|---|---|---|
| 1 | `/` | 꿀꿀 카드 | 1 | 전체 이동 | (a)와 같음 |
| 2 | `/ggulggul/` | "네오 전략실" 카드 | 2 | 전체 이동 | `render-flow-v2-home.mjs:47` |
| 3 | `/consultations/neo-direct-strategy/` | 입력 없음("다음 화면에서 입력" 안내만). CTA | 3 | 로그인 시트 | `FlowV2ProductScreen.tsx:138-140, 246`, `_flow-v2/copy.ts:52` |
| 4 | 로그인 시트 | 제공자 | 4 | 외부 OAuth [추정 2단계] | `LoginSheet.tsx:111-113` |
| 5 | 상품 화면 복귀 | CTA 다시 | 5 | 전체 이동 | `FlowV2ProductScreen.tsx:154-166` |
| 6 | `/neo-operation-room/` | 도착하면 폼이 접혀 있음. "고민부터 적어보기" 1탭 [화면+코드] 뒤 고민(필드 1, 12자 이상), 주제 1탭, 상담 방식 1탭, 생년월일(필드 1), 성별 선택 1탭, 시간 모름 1탭(또는 필드 1). 강도는 기본값 | 10 | - | `NeoOperationRoomPage.tsx:1310, 2356-2359`(입장 버튼), `:1097-1100, 2439-2665`, `data/input-flow.ts:200, 315-350`, `data/welcome.ts:5` |
| 7 | 같은 화면 | 제출 | 11 | 결제 시트 | `NeoOperationRoomPage.tsx:1985-1988, 2879, 2081` |
| 8 | 결제 시트 | [결제하기] | 12 | 외부 PG [추정 2~3단계] | `PaymentSheet.tsx:299` |
| 9 | `/neo-operation-room/`(같은 페이지) | 브리핑이 폼 아래 패널로 표시. 지연 시 `/neo-operation-room/result?attemptId=` 로 교체 | 12 | 인라인(이동 없음) | `NeoOperationRoomPage.tsx:2915-2928, 1130` |

합계: **12탭 / 화면 4개 + 모달 2 / 입력 필드 2(시간 입력 시 3) / 외부 2단**. 목표 6탭 대비 **+6**.

### (b) 네오 팩폭 전략실 — 시나리오 2 재방문

| # | 화면 | 행동 | 누적 탭 | 전환 | 근거 |
|---|---|---|---|---|---|
| 1-2 | `/` → `/ggulggul/` | 카드 2회 | 2 | 전체 이동 | 위와 같음 |
| 3 | 상품 화면 | CTA | 3 | 전체 이동 | 위와 같음 |
| 4 | `/neo-operation-room/` | 저장 프로필 선택 1탭(자동 채움 없음: 이 파일에 `useAiProfileSeed` 0건), 고민(필드 1), 주제 1탭, 방식 1탭 | 6 | - | `NeoOperationRoomPage.tsx:1090, 1097-1098` |
| 5 | 같은 화면 | 제출 → ensure-access 가 이용권을 인정하면 시트 없이 브리핑 시작 | 7 | 인라인 | `NeoOperationRoomPage.tsx:2052-2062` |

합계: **7탭(입장 상태가 남아 있지 않으면 "고민부터 적어보기" 포함 8탭. 입장 상태 저장 범위는 미확인 `NeoOperationRoomPage.tsx:1310`) / 화면 4개 / 입력 필드 1 / 외부 0**. 목표 3탭 대비 **+4~5**. 고민·주제·방식은 인계 채널이 없어(`checkout-adapters.mjs` neo `self: null`) 줄일 수 없는 구조다.

### (c) 영냥이 사주 풀이 — 시나리오 1 신규

| # | 화면 | 행동 | 누적 탭 | 전환 | 근거 |
|---|---|---|---|---|---|
| 1-2 | `/` → `/ggulggul/` | 카드 2회 (영냥이 카드로 `/yeongnyangi/` 를 거치는 다른 길도 있음, 미계측) | 2 | 전체 이동 | `render-flow-v2-home.mjs:47`, `app/page.js:87-90` |
| 3 | `/consultations/saju-reading/` | 저장 프로필 피커만 있음(신규는 고를 것이 없음). CTA | 3 | 로그인 시트 | `FlowV2ProductScreen.tsx:141, 266-269`, `copy.ts:51` |
| 4 | 로그인 시트 | 제공자 | 4 | 외부 OAuth [추정 2단계] | `LoginSheet.tsx:111-113` |
| 5 | 상품 화면 복귀 | CTA 다시 | 5 | 전체 이동 | `FlowV2ProductScreen.tsx:154-166` |
| 6 | `/yeongnyangi/fortune/?flow=legacy&domain=saju&fish=…` | 프로필 만들기: 이름(필드 1), 성별 칩 1탭, 생년월일(필드 1), 시각(필드 1 또는 모름 1탭), 태어난 곳(필드 1) → 저장 1탭 [추정: 단계형 대화 폼이라 "다음" 탭이 더 있을 수 있음] | 8 | - | `app/yeongnyangi/_components/ProfileForm.tsx:118-133`, `ProfilePicker.tsx:47-59` |
| 7 | 같은 화면 | 질문 입력(필드 1, 로그인 사용자에게 필수), 하단 "결제 내용 확인하기" 버튼 → 서버에 주문 생성 | 9 | 전체 이동 | `Consultation.tsx:156, 380, 397-401, 256-281` |
| 8 | `/checkout/` | "결제 진행하기" | 10 | 결제 시트 | `app/checkout/YeongnyangiCheckout.tsx:184` |
| 9 | 결제 시트 | [결제하기] | 11 | 외부 PG [추정 2~3단계] | `YeongnyangiCheckout.tsx:185`, `PaymentSheet.tsx:299` |
| 10 | `/yeongnyangi/result/…` | 자동 교체 이동, 생성 대기 | 11 | 전체 이동(자동) | `YeongnyangiCheckout.tsx:120-122` |

합계: **11탭 이상 / 화면 6개 + 모달 2 / 입력 필드 4~5 / 외부 2단**. 목표 6탭 대비 **+5 이상**.

### (c) 영냥이 사주 풀이 — 시나리오 2 재방문

| # | 화면 | 행동 | 누적 탭 | 전환 | 근거 |
|---|---|---|---|---|---|
| 1-2 | `/` → `/ggulggul/` | 카드 2회 | 2 | 전체 이동 | 위와 같음 |
| 3 | 상품 화면 | CTA 1탭(프로필을 고르지 않아도 다음 화면이 첫 프로필을 자동 선택. 다른 사람을 고르면 +1) | 3 | 전체 이동(프로필 id 만 인계) | `FlowV2ProductScreen.tsx:266-269`, `checkout-adapters.mjs:140-152`, `app/yeongnyangi/_lib/use-profiles.ts:38` |
| 4 | `/yeongnyangi/fortune/…` | 질문 입력(필드 1, 필수 `Consultation.tsx:156`), 결제 버튼 | 4 | 전체 이동 | `Consultation.tsx:401, 281` |
| 5 | `/checkout/` | "결제 진행하기" | 5 | 결제 시트 | `YeongnyangiCheckout.tsx:184` |
| 6 | 결제 시트 | [결제하기](이용권이 기본 선택됨) | 6 | - | `YeongnyangiCheckout.tsx:190`, `PaymentSheet.tsx:299` |
| 7 | `/yeongnyangi/result/…` | 자동 이동 | 6 | 전체 이동(자동) | `YeongnyangiCheckout.tsx:122` |

합계: **6탭 / 화면 6개 + 모달 1 / 입력 필드 1 / 외부 0**. 목표 3탭 대비 **+3**. 카탈로그는 이 상품 입력을 `me`(질문 없음)로 적지만(`product-catalog.mjs:42`) 도착 화면은 질문을 요구한다. 이용권이 있어도 확인 화면 2장(`/checkout/` + 시트)을 지난다.

## 3. 목표 대비 요약

| 상담 | 신규: 탭 / 화면 / 필드 | 목표 6 대비 | 재방문: 탭 / 화면 / 필드 | 목표 3 대비 |
|---|---|---|---|---|
| (a) 인생의 책 | 9 / 5(+모달 2) / 2 | +3 | 4 / 5 / 0 | +1 |
| (b) 네오 전략실 | 12 / 4(+모달 2) / 2 | +6 | 7~8 / 4 / 1 | +4~5 |
| (c) 영냥이 사주 풀이 | 11 이상 / 6(+모달 2) / 4~5 | +5 이상 | 6 / 6(+모달 1) / 1 | +3 |

구조적 하한 [코드]: 지금 골격은 "홈 카드 1 + 그리드 카드 1 + 상품 화면 CTA 1 + 기존 페이지 제출 1"이 고정이라 재방문자 최소가 4탭이다. 3탭을 맞추려면 이 네 번 가운데 하나(상품 화면 CTA 또는 기존 페이지 제출)를 없애야 한다. 신규는 여기에 로그인 2탭(제공자 + 복귀 후 CTA 재탭)과 결제 1탭이 붙어 입력 선택 탭이 0 이어도 7탭이다.

## 4. 막히는 지점

1. **상품 화면과 기존 페이지가 겹친다(전 상담).** 상품 화면에서 CTA 를 눌러도 결제가 아니라 기존 입력 페이지로 가고, 거기서 제출을 한 번 더 누른다. 네오와 영냥이 신규는 상품 화면에서 아무것도 입력하지 못하고 다음 화면에서 처음부터 입력한다(`FlowV2ProductScreen.tsx:138-141`, `checkout-adapters.mjs:34-47, 191-196`, handoff `:129-142`).
2. **로그인 뒤 자동으로 이어지지 않는다.** 복귀하면 초안은 살아 있지만 CTA 를 다시 눌러야 한다(`FlowV2ProductScreen.tsx:154-166`). 로그인은 상품 화면 CTA 시점에 강제된다(입력 뒤, 결제 전).
3. **영냥이는 결제 확인이 두 장이다.** `/yeongnyangi/fortune/` 결제 버튼 → `/checkout/` "결제 진행하기" → 시트 [결제하기](`Consultation.tsx:401`, `YeongnyangiCheckout.tsx:184-185`). 이용권 보유자도 같다. 반대로 인생의 책·네오는 이용권이 있으면 시트 없이 제출 즉시 차감·생성된다(`LifeBookAiClient.tsx:1728-1740`, `NeoOperationRoomPage.tsx:2055-2062`) — 같은 이용권인데 확인 단계 수가 0장과 2장으로 갈린다.
4. **무료 맛보기가 없다.** 상품 화면의 "결과 예시 읽기"와 인생의 책 장 목록은 고정 예시다(`FlowV2ProductScreen.tsx:221-232`, `LifeBookAiClient.tsx:2144`). 하루 1회 무료 상담은 꺼져 있다(`worker/lib/guardian-fortune-usage.js:15`, handoff `:113`). 표준 동선의 "무료 맛보기" 단계에 해당하는 개인화 미리보기는 세 상담 모두 없음(검색 범위: 위 파일과 `preview|맛보기|미리보기` grep).
5. **결과 첫 화면의 위치가 상담마다 다르다.** 인생의 책은 결과 전용 페이지로 즉시 이동(STEP 6), 네오는 입력 페이지 안 패널, 영냥이는 결과 페이지에서 대기. 네오는 생성 중 새로고침·이탈 시 `resultUrl`/전략서 서가로만 돌아온다(`NeoOperationRoomPage.tsx:2374, 2928`).
6. **재질문.** 네오는 본인 정보·고민 인계가 없어 재입력(handoff `:129-142`). 영냥이는 프로필 id 만 인계되고 신규는 `/yeongnyangi/fortune/` 에서 프로필을 새로 만든다. 영냥이 report 모드에서 ProfilePicker 로 로그인하면 초안이 저장되지 않는다(handoff `:111`).
7. **금액·조건 표시**는 양호: 상품 화면 CTA 에 가격/이용권 문구(`FlowV2ProductScreen.tsx:283-293`), 시트에 수단과 환불 문구(`PaymentSheet.tsx:281-293`). 다만 인생의 책·네오의 이용권 보유자는 차감 직전 확인 화면이 없다(3번).
8. **대기 중 이탈 복귀**: 인생의 책은 "닫아도 보관함에서 이어진다" 문구 상시(`LifeBookAiResultClient.tsx:1858`), 영냥이는 `/records/?source=yeongnyangi`(`YeongnyangiCheckout.tsx:181, 205`). 네오는 입력 페이지 내 저장 알림 한 줄(`NeoOperationRoomPage.tsx:2928`).
9. **모바일 비로그인에 계정 시트를 여는 보이는 버튼이 없다**(handoff `:179`, 기존 후속 과제).
10. **화면을 넘어가면 상담 이름이 바뀐다** [화면]. "인생 황금기 지도" → "인생의 책", "지금 해야 할 일, 직설 전략" → "네오의 팩폭 작전실". 같은 상품인지 다시 확인하게 만든다.
11. **네오는 도착 후 입장 버튼을 한 번 더 누른다** [화면+코드]. 상품 화면 CTA 가 `/neo-operation-room/` 맨 위로 보내고 폼은 "고민부터 적어보기" 뒤에 열린다(`NeoOperationRoomPage.tsx:2356-2359`).
12. **영냥이 풀이형도 질문을 요구한다**(`Consultation.tsx:156`). 상품 화면은 질문을 받지 않아 도착 뒤 처음 묻는다.

## 5. 세 상담 비교

| 항목 | (a) 인생의 책 | (b) 네오 전략실 | (c) 영냥이 사주 풀이 |
|---|---|---|---|
| 진입 화면 | 상품 화면(입력 포함) + 기존 랜딩 폼 | 상품 화면(안내만) + 기존 작전실 폼 | 상품 화면(프로필 피커만) + 영냥이 상담 화면 |
| 입력 폼 | 한 장 폼: 모드, 이름, 성별, 생일, 시간, 관심 영역(`LifeBookAiClient.tsx:1955-2068`) | 한 장 긴 폼: 고민, 주제, 방식, 생일, 상대(선택), 강도(`NeoOperationRoomPage.tsx:2401-2879`) | 대화형 프로필 폼 + 생선(깊이) 선택(`ProfileForm.tsx:118-133`, `Consultation.tsx:386`) |
| 저장 프로필 | 자동 반영 | 피커에서 직접 선택(자동 없음) | 첫 프로필 자동 선택 |
| 결제 진입 | 제출 → 서버 prepare → 시트 | 제출 → ensure-access → 시트 | 주문 생성 → `/checkout/` → 버튼 → 시트 |
| 이용권 보유 시 | 시트 생략, 즉시 생성 | 시트 생략, 즉시 생성 | `/checkout/` + 시트 모두 거침 |
| 대기 화면 | 결과 페이지(pending), 보관함 약속 문구 | 입력 페이지 안 진행 문구·패널 | 결과 페이지 폴링(`Result.tsx:191`) |
| 결과 화면 | `/life-book-ai/result/` | 같은 페이지 패널, 재열람은 `/neo-operation-room/result` | `/yeongnyangi/result/` |
| 후속 질문 | 없음(`LifeBookAiResultClient.tsx` 에서 `follow|후속|추가 질문` 0건). 다음 상담 추천만(`:2209`) | 현실 점검 재질문 2회(`NeoOperationRoomResultPage.tsx:118, 591`) | 질문형 상품만 생선별 0/1/2/6회(`worker/yeongnyangi/fortune/ask/question-policy.ts:16`), 풀이형은 미확인 |
| 보관함 | `/records/` | `/neo-operation-room/strategy-books/` + `/records/` | `/records/?source=yeongnyangi`(`/yeongnyangi/library/` 는 리다이렉트) |

## 6. 실제 화면 확인

확인 방법: 운영 사이트 https://code-destiny.com 을 헤드리스 Chromium 390x844, 비로그인으로 열었다. GET/HEAD 가 아닌 요청 40건과 분석·광고 요청 14건을 모두 차단했고 로그인·결제는 하지 않았다. 판정은 DOM 으로만 했다(이미지 미열람). 스크립트와 원자료: `D:\Development\Temp\claude\s\045311841507\scratchpad\audit\flows\probe.mjs`, `D:\Development\Temp\claude\s\045311841507\scratchpad\audit\flows\probe.json`.

| 구간 | 화면에서 본 것 [화면] | 코드 추적과의 차이 |
|---|---|---|
| `/` | 카드 링크 2개(`/ggulggul/`, `/yeongnyangi/`), 가로막는 대화상자 없음. 카드 1탭으로 `/ggulggul/` 도착 | 일치 |
| `/ggulggul/` | `#flowV2Home` 있음, 그리드 카드 12개, 대화상자 없음. 세 상담 카드 모두 필터를 누르지 않아도 DOM 에 보임(첫 화면 안에 들어오는지는 미측정) | 일치. 첫 방문 동의·안내 층 없음 |
| 상품 화면 (a) | 제목 "인생 황금기 지도", 텍스트 입력 3개(이름·날짜·시간), 체크 1, CTA "30,000원 · 다음 단계로" | 일치. 다만 그리드·상품 화면 이름은 "인생 황금기 지도", 도착 페이지 제출 버튼은 "인생의 책 펼치기"로 **이름이 바뀐다** |
| 상품 화면 (b) | 제목 "지금 해야 할 일, 직설 전략", 텍스트 입력 0개, CTA "30,000원 · 다음 단계로" | 일치(입력 없음). 도착 페이지 제목은 "네오의 팩폭 작전실"로 이름이 다르다 |
| 상품 화면 (c) | 제목 "내 사주 풀이", 텍스트 입력 0개, CTA "10,000원 · 다음 단계로" | 일치 |
| CTA(비로그인) | 세 상담 모두 3탭째에 로그인 시트: "… 이어서 볼게요", 카카오·네이버·Google·이메일 4개 선택지 | 일치(누적 탭 3 = 코드 추적의 입력 선택 탭 제외 값) |
| `/life-book-ai/` 직접 | 텍스트 입력 3개, 제출 "인생의 책 펼치기", 가격 30,000원 표시 | 일치 |
| `/neo-operation-room/` 직접 | **입력 필드가 하나도 안 보이고** "고민부터 적어보기" 버튼만 있음 | 코드 추적 초안에 없던 1탭. 표에 반영(신규 11 → 12탭) |
| `/yeongnyangi/fortune/?flow=legacy&domain=saju` 직접 | 질문 입력란 1개, 선택 상자 1개, 버튼 "결제 내용 확인하기", 가격 10,000~30,000원 | 풀이형인데 질문란이 있음. 표에 반영(필드 +1) |
| `/records/` | "꿀꿀운세 보관함" 표시, 비로그인이라 목록 없음 | 일치 |

확인하지 못한 범위: 로그인 뒤 화면 전부(복귀 후 CTA 재탭, 기존 페이지 자동 채움, 결제 시트, PG, 결과·대기·후속 질문·보관함 재열람). 결제 버튼은 시트가 비로그인에서 열리지 않아 누르지 않았다. 운영 빌드는 워크트리 HEAD 보다 뒤처져 있을 수 있다(discovery-ux 3단계 미배포, `docs/handoff/discovery-ux-2026-12.md`).

## 7. 확인하지 못한 것

- 로그인 상태·결제 완료 이후 화면은 실제로 열지 않았다(로그인·결제 금지). 재방문 시나리오와 결제 후 구간은 전부 코드 추적이다.
- OAuth·PG 내부 단계 수는 추정이다(실 PG 는 FLOW_V2 문서에서도 미검증, handoff `:170`).
- 영냥이 프로필 대화 폼의 정확한 탭 수("다음" 버튼 유무)와 `/` 영냥이 카드 → `/yeongnyangi/` 경유 경로의 탭 수.
- 그리드의 세 카드가 390x844 첫 화면 안에 들어오는지(스크롤 필요 여부)는 재지 않았다.
- 네오 작전실의 "입장" 상태가 재방문 때 유지되는 범위.
- 연애 비책·신년운세 등 나머지 seo-landing 계열은 (a)와 같은 구조로 보았고 따로 세지 않았다.
- `docs/PAYMENT_AND_ACCESS.md`, `docs/FEATURE_MAP.md`, `ARCHITECTURE.md` 는 이번 판단에 쓰지 않았다(코드와 FLOW_V2 인수인계 문서로 대체).

## 8. 사용자 결정이 필요한 질문 후보

1. 3탭 목표를 위해 무엇을 없앨지: (가) 상품 화면에서 바로 결제·생성하고 기존 입력 페이지를 건너뛴다, (나) 그리드 카드가 기존 페이지로 직행하고 상품 화면을 없앤다. 추천은 (가) — 상품 화면이 이미 입력·가격·로그인 복원을 갖고 있고 인계 채널만 넓히면 된다. 결제 경로 변경이라 RED.
2. 홈(`/`) 두 장 카드를 탭 수에 넣을지. 넣으면 재방문 하한이 4, `/ggulggul/` 을 시작점으로 보면 3이 가능하다. 또는 `/` 에 "최근 본 상담 이어 보기" 직행을 둘지.
3. 이용권 차감 전 확인 단계를 통일할지: 0장(인생의 책·네오)과 2장(영냥이) 중 어느 쪽으로. 결제 정책 사안.
4. 로그인 복귀 뒤 자동으로 다음 화면으로 넘길지(현재는 의도적으로 재탭 요구).
5. 무료 맛보기를 표준 단계로 넣을지, 넣는다면 과금 LLM 없이 계산값만으로 만들지.
6. 네오 결과 첫 화면을 전용 결과 페이지로 옮겨 인생의 책과 맞출지.
7. 후속 질문을 모든 상담의 표준으로 둘지(인생의 책에는 지금 없음), 횟수·가격 정책.
8. STEP 8 지표 "홈→pay_click 5탭 이하"를 이번 목표(3/6탭, 결과 첫 화면 기준)로 바꿀지.
