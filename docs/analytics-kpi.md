---
status: active
updated: 2026-10-07
next: "S00 기준선의 동일 KST 기간·동의/테스트 제외·승인일 코호트로 운영 집계를 확보한다. 과거 GA4 관찰값을 현재 전환율로 쓰지 않는다"
---

# 애널리틱스 KPI 정의

## 2026-10-07 S00 기준선 점검 (아래 과거 정의보다 우선)

현재 분모·분자와 이벤트 사전, S05/S06 전달 계약은 [S00 기준선](strategy/conversion-s00-baseline-2026-10-07.md)에 기록한다. 대표 서비스는 영냥이 사주 고등어이며 현재 완료된 28일은 2026-09-09 00:00~10-07 00:00 KST(끝 제외)다. 운영 수치는 **미확보**다. 기존 8/29~9/25 GA4 조회 121·구매 상품 1(사주 고등어 43·1)은 과거 관찰값이며 테스트·환불 대조와 세션 분모가 없어 고객 구매율이 아니다.

- `report-revenue-funnel.mjs`는 읽기 전용이지만 payments의 **createdAt** 코호트와 일부 오늘을 포함하는 기간을 사용한다. paidAt 기준 승인 매출·완료된 동일 28일 비교값으로 그대로 쓰지 않는다. requests에는 payments와 같은 테스트 제외가 없고 이용권 증거도 paid로 묶는다. 상세 제한은 S00 §6을 따른다.
- 후기 배너·작성 UI의 단계 이벤트는 아직 미연결이다. 제출 성공 pending과 공개 승인 approved를 구분한다. S05의 제안 이벤트 사전을 현행 발화 목록으로 오인하지 않는다.
- `yeongnyangi_result`·`yeongnyangi_daily`는 page_location에 UTM이 남지만 일반 `share_receive` 및 insight 세션 귀속 대상이 아니다. `insight_*`는 유효 카드 조회 뒤 별도 `insight_share_receive`를 보내므로 이를 일반 수신에 더하지 않는다.
- 동의 GA4 세션과 서버 전체 구매를 같은 모수로 나누지 않는다. 이용권 구매/사용·월정석 사용은 별도다. 분모 0은 N/A, 미조회는 미확보다. 아래 과거 `purchase_complete` 북극성/전환율·전체 공유 완료 대비 수신 비율은 현재 성과 판정에 사용하지 않는다.
- React 고정 버전 `20260814-ga4-v1`과 셸 `build-79885c7c9c24` 참조를 현재 소스에서 확인했다. 과거 7일 캐시 헤더는 역사적 관찰이며 현재 운영 지연 증거가 아니다.

## 2026-10-02 매출 퍼널 단계 정의 (아래 절들보다 우선)

12단계 퍼널은 새 SDK 없이 기존 GA4 이벤트와 서버 원장으로 잇는다. **결제·결과 단계는 서버 원장이 정본이다** — 클라이언트 이벤트는 동의 거부·광고 차단·탭 닫기로 빠지므로 하한으로만 쓴다.

| 단계 | 꿀꿀 운세 | 영냥이 | 정본 | 분모 |
|---|---|---|---|---|
| landing_view | `page_view` | `page_view` · `yeongnyangi_portal_arrival` | GA4(동의 하한) | 세션 |
| concern_selected | `home_section_click` section=`concern_pick` | `concern_selected`(topic_id·domain) · `home_business_entry` destination=`question` | GA4 | landing_view 세션 |
| product_view | `checkout_opened` | `view_item` | GA4 | concern_selected |
| sample_view | — | `sample_view` | GA4 | product_view |
| checkout_start | `checkout_option_click` | `purchase_attempt` | GA4 + `checkout_funnel_events` | product_view |
| login_completed | `login` · `signup` | 같음 | GA4 | checkout_start 중 비로그인 |
| payment_window_opened | `checkout_pg_opened` | 같음 | `checkout_funnel_events` | checkout_start |
| payment_verified | 서버 `payments` paid(PG 검증) | 같음 | **DB** (GA4 `purchase` 는 귀속용 하한) | payment_window_opened |
| payment_failed | `payments` failed·cancelled, failureCode 별 | 같음 | **DB** | 결제 시도 행 |
| reading_started | — | `consultation_start` / 결제된 `yeongnyangi_requests` | **DB** | payment_verified |
| reading_completed | — | 요청 state=COMPLETED | **DB** | reading_started |
| reading_failed | — | state=FORTUNE_FAILED(환불은 REFUNDED 따로) | **DB** | reading_started |
| result_viewed | `fortune_result_view` | 같음 | GA4(브라우저 관찰) | reading_completed |
| refund | `payments` refunded | 같음 | **DB** | payment_verified |
| repeat_purchase | 기간 내 2회 이상 결제 + 이전 기간 결제자 (사람 단위 중복 제거) | 같음 | **DB** | 구매자 |

- **리포트:** `node scripts/report-revenue-funnel.mjs --db=code_destiny --exclude-emails=<운영자·테스트 계정>` — KST 최근 28일 대 직전 28일(`--days=1..45`). 읽기 전용이다(쓰기·HTTP 금지). 출력은 건수·원화 합계뿐이고 사용자 ID·이메일·생년월일·질문은 내지 않는다. `serverEvents` 가 위 표의 DB 단계를, `byFailureCode` 가 결제 실패 사유를 준다.
- **결제 성공 중복 방지:** payment_verified 는 결제 행 하나당 1이다(PG 검증으로 paid 가 된 행, 이후 환불된 행 포함). 클라이언트 클릭이나 `purchase` 이벤트로 세지 않는다.
- **운영자·테스트 제외:** `users.role=admin` 과 `--exclude-emails` 계정. 제외 건수는 `excluded` 에 따로 보인다(조용히 버리지 않는다). 2026-10-02 실측으로 운영 DB 의 admin 계정은 0개라 이메일 지정이 실질 필터다. 한 사람이 결제·환불을 몰아 낸 경우(`concentration`)는 테스트 의심으로 표시만 하고 자동 제외하지 않는다.
- **봇:** `checkout_funnel_events` 는 결제창을 연 클릭에서만 나가고(sendBeacon), 서버 원장은 로그인·PG 승인이 필요해 봇이 만들기 어렵다. GA4 는 알려진 봇·스파이더를 자동 제외한다. 수집구(`worker/routes/billing.js` `handleCheckoutFunnelEvent`)는 결제 동결 파일이라 UA 필터를 넣지 않았다 — 이상 급증이 보이면 동결 절차로 다룬다.
- **동의 거부:** GA4 단계(landing~sample, result_viewed)가 0이거나 적어도 무방문·무매출로 읽지 않는다. 같은 기간 DB 단계가 있으면 GA4 쪽이 하한이다(S1 절 참고).
- **PII:** 어떤 단계도 이름·생년월일·질문 원문·상담 내용·인증 정보를 싣지 않는다. `concern_selected` 는 주제 카탈로그 키(topic_id)만 보낸다.

## 2026-09-24 측정 정합(S1) (아래 절들보다 우선)

**GA4 구매 0 vs DB paid 5(8/24~9/20)의 원인은 전송 부재다.** 그 기간 운영에는 표준 `purchase`·`view_item` 이벤트가 없었다 — `purchase`는 2026-09-21 00:46 KST 운영 승격(`f0ffba34e`, release run 35520552743), `view_item`은 09-22 23:54 KST 승격(`209816684`)부터 나간다. 시간대·내부 필터·테스트 주문으로는 0↔5를 설명할 수 없고, 아래 대조에서만 쓴다.

- **UTM 손실(09-21 00:46 KST ~ S1 운영 승격 전):** config·page_view 가 `page_location` 의 쿼리를 통째로 떼어 모든 캠페인 유입이 귀속을 잃었다(로컬 프로브에서 실제 gtag.js 요청의 `dl` 에 쿼리 없음 실측). S1부터 경로 + `utm_*` 만 보낸다(`js/core/analytics.js` `pageLocation()`). 이 기간의 캠페인·소셜 유입 보고는 쓰지 않는다.
- **`item_id` 보정:** 지급 완료 봉투(`worker/payments/compat.js` `legacyConfirmEnvelope`)는 featureKey 를 `accessGrant` 안에만 실어 `item_id` 가 `fortune` 으로 떨어졌다. S1부터 `accessGrant.featureKey` 를 읽는다. 그 전의 `item_id=fortune` 구매는 상품 미상으로 본다.
- **GA4 `purchase` 는 하한이다.** 동의하지 않은 방문(`analytics_storage=denied`, 배너 미선택 포함)은 쿠키 없는 핑만 보내고, 블렌디드 보고 ID가 아니면 보고서에는 식별자 사용에 동의한 사용자의 데이터만 들어간다. 모델링 자격(거부 이벤트 하루 1,000건 7일 + 동의 사용자 하루 1,000명)도 현재 규모로는 멀다([GA4 도움말](https://support.google.com/analytics/answer/11161109)). 건수·매출 정본은 서버 원장이고, GA4 `purchase` 는 동의 구매자의 유입 귀속에만 쓴다.
- **대조 규칙(GA4 ↔ DB):** 기간은 09-21 00:46 KST 이후만. DB 쪽은 승인 시각(`paidAt`) 기준 KST 일 단위의 웹 PG 결제 완료 주문(이용권·단건)에서 선물·Play 결제·테스트 주문을 뺀다(월정석 사용은 결제가 아니다). GA4 쪽은 보고 시간대가 Asia/Seoul 인지 먼저 확인하고 `purchase` 거래 수를 센다. GA4 ≤ DB 가 정상(동의·광고 차단·gtag 로드 전 이탈)이고, GA4 > DB 면 중복 전송을 먼저 의심한다.
- **중복 제거의 한계(정책 유지):** 같은 문서에서는 메모리로, 동의 사용자는 `localStorage` 로 거래당 1회다. 미동의 사용자의 새로고침·결제 복귀 재전송은 막지 않는다(동의 없이 저장하지 않는 기존 정책). 같은 `transaction_id` 의 웹 구매는 GA4가 중복 제거한다([GA4 도움말](https://support.google.com/analytics/answer/12313109)).
- **아직 `purchase` 가 없는 경로:** Play 결제(앱 내부 테스트 단계), 선물(`/gift` 계측 제외·응답에 금액 없음), 마스터 연애·영냥이 활성화 복구 경로, `analytics.js` 를 싣지 않는 독립 정적 페이지 12개(유료 게이트가 있는 `vedic-astrology`·`pet-saju`·`celestial-harmony` 포함). DB 와 어긋나면 이 목록부터 본다.
- **반영 지연:** 셸 8벌은 `?v=build-<내용 해시>` 라 승격 즉시 새 파일을 받는다. React 경로는 `app/layout.js:198` 의 고정 `?v=20260814-ga4-v1` 이고 `/js/*.js` 가 브라우저·엣지 7일 캐시다(2026-09-24 운영 헤더 실측: `max-age=604800`·`cdn-cache-control` 7일·`cf-cache-status: HIT`). 그래서 React 경로의 analytics.js 변경은 최대 7일 늦게 닿는다(엣지가 배포 때 비워지는지는 미확인). 09-21 `purchase` 도입도 같은 조건이었다.
- **검증:** `node --test __tests__/ui/purchase-analytics.test.mjs` — 실제 `legacyConfirmEnvelope` 봉투로 대기→지급→재응답 = `purchase` 1·`entitlement_granted` 1·`item_id`=featureKey, `utm_*` 유지·그 외 쿼리 제거.

### 소셜 링크 UTM 규칙

- 값은 소문자 snake_case(`[a-z0-9_]`)만 쓴다. 개인정보·토큰·사용자 ID는 넣지 않는다.
- `utm_source` = 플랫폼: `instagram` · `threads` · `kakao` · `youtube` · `naver_blog` · `x`.
- `utm_medium` = 오가닉(게시물·프로필 링크·채널 메뉴)은 `social` — GA4 Organic Social 은 이 매체 값만으로 판정된다. 광고는 `paid_social`(출처가 GA4 소셜 목록에 있으면 Paid Social, 없으면 Paid Other). `channel`·`share`·`post` 는 어떤 기본 채널 규칙에도 맞지 않아 출처에 따라 Unassigned 가 된다([GA4 기본 채널 그룹](https://support.google.com/analytics/answer/9756891)).
- `utm_campaign` = 시리즈·장치(예: `fortune_month01`, `channel_menu`, `profile_link`), `utm_content` = 게시물·소재(예: `f01_20260924`).
- 사이트 내부 링크에는 UTM을 달지 않는다(세션 출처를 덮는다). 내부 이동은 `cross_sell_click`·`home_section_click` 으로 보고, 꿀꿀 운세 첫 화면의 영냥이 포털은 `yeongnyangi_portal_*` 이벤트로 별도 측정한다.
- 공개 공유 링크의 `utm_medium=share&utm_campaign=public_share` 는 `share_receive` 계약이라 이 규칙으로 바꾸지 않는다.
- 예: `https://code-destiny.com/today/?utm_source=instagram&utm_medium=social&utm_campaign=fortune_month01&utm_content=f01_20260924`

## 2026-09-21 사업 리팩토링 기준 (아래 과거 정의보다 우선)

- 구매 원장은 서버 주문이다. 브라우저 `purchase`는 승인 응답 관찰이며 PG 콜백만으로 전송하지 않는다. `purchase_complete` 과거 건수와 더하지 않는다.
- 영냥이 상품 선택 확정 `view_item`, 버튼 클릭 `purchase_attempt`, 요청 생성 성공 `consultation_start`를 구분한다. item_id는 canonical 구매 키다.
- `fortune_completed`와 `fortune_first_open`은 호환용 **브라우저 최초 관찰**이다. 계정 전체의 최초 열람이나 실제 저장 완료의 원장이 아니다. v2부터 `metric_version:2`로 분리한다.
- `fortune_result_view`: 실제 렌더된 paid 챕터에만 발생. result_state=partial/complete, entry_source=direct/library, observation=browser_render. 각 상태를 문서 생명주기 내 중복 제거한다. 보관함 링크 클릭 자체를 열람으로 세지 않는다. 꿀꿀운세 보관함 상세 `/records/view/`(`app/records/view/SavedRecordClient.tsx`)도 기록을 렌더한 뒤 기록 1건당 1회 entry_source=library 로 보낸다(완료=complete, 부분 저장=partial, 생성 중·실패·환불은 보내지 않음). item_id 는 공개 상품 키만, 본문·질문·기록 ID 는 싣지 않는다.
- 질문형 상담(`concept-…`) 한 상품의 흐름은 `question_shelf_click` → `view_item`(`item_list_id=landing`) → `concept_input_complete` → `checkout_opened` → `purchase` → `fortune_result_view` 순서로 본다. 진열대만 접두사 없는 id 이고 나머지는 가격 키다. 결제 시작·완료는 공용 경로가 보내므로 상품 화면에서 따로 보내지 않는다. 이용권이 바로 적용되면 결제창이 열리지 않아 `checkout_opened` 없이 `fortune_result_view` 로 이어지고, 결제창 안에서 이용권을 고른 경우에만 `pass_verified_free` 가 남는다.
- 실제 전달률은 동일 승인 코호트의 주문→요청 연결, COMPLETED·manifest 전체 저장·completedAt을 대조한다. 미연결·부분·환불·테스트·미분류를 별도 집계한다. 0개 분모는 0%가 아니라 N/A다.
- 공개 이벤트에는 프로필·생년월일·질문·결과 본문·상담 ID를 보내지 않는다. 인증 토큰을 URL/이벤트에 넣지 않는다. 기존 동의 정책과 브라우저 중복 제거의 기기별 한계를 유지한다.
- 8/24~9/20 생성 주문 중 현재 paid 5건과 GA4 구매 0은 승인일 코호트나 적격 고객 매출이 아니다. 테스트 제외·PG 대조·보고 시간대 대조 전 숫자를 전환율로 만들지 않는다.

실측과 미확인 항목은 [사업 마스터](business-refactor.md)에 기록한다.

작성 2026-08-30 · 근거 브랜치 `worktree-analytics-kpi-0830`

감사 [code-destiny-audit.md](code-destiny-audit.md) 요청 18 의 나머지 절반이다. **이벤트는 갖춰져 있었는데
"무엇을 성공으로 볼지"가 어디에도 없었다** — 그래서 계측은 늘어나는데 판정은 매번 직관으로 했다.

이 문서가 담는 것은 **정의와 그것을 볼 수 있는 화면 구성까지**다. 수치는 없다 — 홈 섹션 귀속이
2026-08-30 에야 나갔고(PR #1307), 그전 데이터로는 §3 의 분모·분자가 성립하지 않는다.
🔴 **목표치를 지금 정하지 않는다.** 베이스라인 없이 정한 목표는 나중에 "달성"의 근거가 못 된다.

## 1. 이벤트 인벤토리 (2026-08-30 `git grep` 실측 · `analytics.js`·결제 행은 2026-09-24 재실측)

범위: `js/ app/ lib/ index.html worker/`, 미러(`public/**`)·`dist/`·`out/` 제외.

| 이벤트 | 발화 지점 | 채널 | 분해에 쓸 파라미터 |
|---|---|---|---|
| `page_view` | `gtag("config")` 자동 (`js/core/analytics.js:125`) + 라우트 전환 (`app/providers/NavigationProvider.tsx:175`) | GA4 | `page_path` · `page_location`(경로 + `utm_*` 만) |
| `home_section_click` | `js/core/analytics.js:272` (앵커 위임) | GA4 | `section`(10종) · `destination` · `question_id`(질문 카드 앵커만, 2026-10-02) |
| `question_select` (홈, 2026-12-29 이후 발화 없음) | 홈의 고민별 질문 목록을 둘러보기로 합치며 사라졌다. 과거 데이터를 읽을 때만 쓴다 | GA4 | `surface=home_concern_pick` · `topic_id`·`question_id`(타일 키 8종: love·reunion·marriage·money·career·future·self·people) · `content_version=question-first-v1` |
| `question_select` (영냥이) | `app/components/QuestionJourney.tsx` | GA4 | `surface` · `topic_id` · `question_id`(guide id) · `item_id` · `content_version=question-journey-v3` — 홈과는 `surface`로 나눈다 |
| `yeongnyangi_portal_impression` · `yeongnyangi_portal_click` · `yeongnyangi_portal_arrival` | `js/core/analytics.js` + `js/core/home-funnel.js` | GA4 | `from_service` · `to_service` · `placement` · `destination` · `metric_version` |
| `home_mv_play` · `home_mv_chapter` · `home_card_impression`(card=`moonlight_mv`) | `js/core/home-mv.js` (홈 「달빛 운명여행」 뮤직비디오, 2026-10-15) | GA4 | `home_mv_play`: `quality`(`1080p`·`720p`) · `source`(`poster`·`chapter`), 페이지당 1회 / `home_mv_chapter`: `chapter`(1~5) / 노출: `placement=home_mid`, 화면 절반이 보일 때 1회 |
| `yeongnyangi_mv_impression` · `yeongnyangi_mv_open` · `yeongnyangi_mv_play` · `yeongnyangi_mv_chapter` · `yeongnyangi_mv_complete` · `yeongnyangi_mv_cta` | `app/yeongnyangi/_components/HeavenLightCinema.tsx` (영냥이 홈 「HEAVEN LIGHT」 뮤직비디오 타로 카드·극장, 2026-10-21) | GA4 | 노출: `placement=home_journey`, 카드가 절반 보일 때 1회 / `yeongnyangi_mv_open`: 카드 클릭 / `yeongnyangi_mv_play`: `quality`(`1080p`·`720p`) · `source`(`card`·`chapter`), 극장당 첫 재생 1회 / `yeongnyangi_mv_chapter`: `chapter`(1~6) / `yeongnyangi_mv_complete`: 끝까지 재생, 1회 / `yeongnyangi_mv_cta`: `placement`(`theatre_end` 영상 끝 패널 · `theatre_footer` 극장 하단 링크), 누를 때마다 |
| `popular_top5_click` | `js/core/popular-top5.mjs` (`/`·`/ggulggul/` 「지금 많이 찾는 상담 TOP5」, 2026-11-21) | GA4 | `rank`(1~5) · `source`(`sales` 최근 30일 구매 순위 · `curated` 표본 부족 자리의 추천) · `service_id`(서비스 레지스트리 id) · `surface`(`home`=`/` · `ggulggul-home`=`/ggulggul/` 본문 · `ggulggul`=`/ggulggul/` '모든 운세' 시트 — 2026-12-29 시트를 없애 이후 발화 없음) — 구매 건수는 싣지 않는다 |
| `question_shelf_click` (2026-12-27) | `js/core/question-shelf.mjs` 한 곳(`/`·`/ggulggul/` 질문 진열대 카드) | GA4 | `service_id`(상담 id, 접두사 없음) · `surface`(`home`·`garden`) |
| `concept_input_complete` (2026-12-27) | `app/consultations/[slug]/_concept/ConceptProductScreen.tsx` 한 곳 — 필요한 입력이 처음 다 찬 순간 1회(로그인·결제창에서 돌아와 되살린 입력은 제외) | GA4 | `item_id`(가격 키 `concept-…`). 생일·고민은 보내지 않는다 |
| `cross_sell_click` | `js/core/analytics.js:251` | GA4 | `from_service` · `to_service` · 검색 CTA는 `placement`(`primary`·`related`·`directory`·`next_step`·`free_result`) · `target_service`. `free_result`는 2026-11-16부터 완료 결과 화면의 무료 기능 링크 1개가 쓴다(`/records/view/`·`/yeongnyangi/result/` → 무료 진입점). 두 결과 경로는 출발점으로만 허용하고 목적지로는 받지 않는다 |
| `share_receive` | `js/core/analytics.js:294` | GA4 | `referral_channel` |
| `retention_visit` | `js/core/analytics.js:315` | GA4 | `days_since_last_visit` |
| `free_saju_started` / `free_saju_completed` | `js/saju-engine.js:4787` / `:5307` | GA4 | `signed_in` |
| `free_saju_submitted` (2026-11-14) | `js/saju-engine.js:4775` — 로그인 확인 **앞** | GA4 | `signed_in`(불리언). 로그인하지 않은 제출까지 센다. `free_saju_started`(로그인 통과 뒤)는 그대로 둔다. **2026-11-21 W2**(`FREE_RESULT_GUEST_ENABLED` 켬): 비회원도 결과까지 가므로 `free_saju_started`·`free_saju_completed` 에 `signed_in=false` 가 들어온다(전에는 started 가 늘 true 였다 — 이제 실제 세션 상태). 무료 사주에서 `fortune_login_required` 는 거의 발생하지 않는다(저장·유료 풀이 로그인 모달만). 비회원 비율은 `signed_in` 으로 나눠 본다. 플래그 끔이면 이전과 같다 |
| `free_saju_chart_started` / `free_saju_chart_completed` (2026-11-14) | `app/saju/free/FreeSajuForm.tsx:20` / `:22`(원본) · `app/saju/free/FreeSajuGuided.tsx`(3c-A2 공통 스텝판, 계산 단계 진입 / 계산 성공 뒤). 두 판이 같은 이름·파라미터를 쏜다. 공통 스텝판의 새로고침 결과 복원은 재계산만 하고 다시 쏘지 않는다 | GA4 | `surface=saju_free` · `time_known` |
| `free_ziwei_chart_started` / `free_ziwei_chart_completed` (2026-11-14) | `app/components/AdvancedZiweiSectionV2.tsx:508` / `:576` (캐시 복원에서는 쏘지 않음) | GA4 | `surface=ziwei_chart` · `time_known` |
| `landing_form_submit` (2026-11-14) | `app/components/SeoLandingBirthForm.tsx:227` — 셸로 이동 직전 | GA4 | `from_service`(랜딩 경로) · `to_action`(공개 액션 이름, 없으면 도착 경로) |
| `checkout_opened` · `checkout_option_click` · `pass_verified_free` · `pass_store_entered` · `checkout_dismissed` · `checkout_pg_opened` | `js/core/checkout-entry.js:131` 의 `FUNNEL_EVENTS` | GA4 **+** 1st-party | GA4: `feature_key` · `option` · `coin_price` **뿐** (`:928`) / 1st-party: 여기에 `renderer` · `runtime` · `hasPassHint` · `dwellMs` · `steps` 추가 (`:911`) |
| `purchase_complete` | 셸 `index.html:26293` / React `app/components/PaymentProcessingContext.tsx:893` | GA4 | `feature_key` · `payment_mode` · `coin_price` |
| `purchase` · `entitlement_granted` | `js/core/analytics.js:192` `cdTrackConfirmedPurchase` ← 셸 `index.html:23672` · dp `js/destiny-profile.js:5803`(결제)·`:4666`(복귀) · 이용권 `app/points/PointsClient.tsx:3885` | GA4 | `transaction_id` · `value` · `items[0].item_id` |
| `login` · `signup` | `app/components/auth/AuthShell.tsx:590,617,646` · 소셜 로그인(기존 회원)은 `app/auth/_components/StaticOAuthCallbackRedirect.tsx:424`(2026-11-14) | GA4 | `method`(`password`·`social`). 소셜 `login`은 콜백 페이지가 곧바로 이동해 분석 스크립트가 늦으면 빠지므로 하한값이다 |
| `share_clicked` · `copy_link_clicked` · `native_share_opened` · `social_share_clicked` · `share_completed` · `share_failed` | `app/components/ShareWidget.tsx:128~158` (`lib/share.v2.ts:52`) | GA4 | `shareChannel` |
| `guided_step_view` · `guided_step_complete` · `guided_flow_complete` · `guided_flow_abandon` (2026-11-20) | `app/components/guided-flow/guided-flow-analytics.ts` 한 곳(공통 스텝 플로우, [명세](context/guided-step-flow-spec.md) §7). 개발 데모(`/dev/guided-flow/`, `feature_id=guided_flow_demo`)와 3c-A1(2026-11-20)부터 `/today/` 연이 오늘의 세 장(`feature_id=daily_tarot`, `flow_id=yeoni-daily-three`)·`/tarot/healing/`(`feature_id=healing_tarot`, `surface=tarot_healing`, `flow_id=sun-healing-four`), 3c-A2(2026-11-20)부터 `/saju/free/`(`feature_id=free_saju`, `surface=saju_free`, `flow_id=free-saju-chart`), 3c-A3(2026-11-21)부터 `/saju/animal-destiny/`(`feature_id=animal_destiny`, `surface=saju_animal_destiny`, `flow_id=animal-destiny-twelve`), 3c-A4(2026-11-21)부터 `/yeon-star-hug/`(`feature_id=yeon_star_hug`, `surface=yeon_star_hug`, `flow_id=yeon-star-hug`), 3c-A5(2026-11-21)부터 `/yeongnyangi/room/` 영냥이 출석 운세 16종(`feature_id=yn_free_fortune`, `surface=yeongnyangi_free`, `flow_id=yn-free-fortune`, 16종이 열린 로그인 사용자만), 5단계 ①(2026-11-21)부터 `/tarot/mingri/` 랜딩 안 무료 세 장(`feature_id=mingri_tarot`, `surface=tarot_mingri`, `flow_id=mingri-free-three`)이 쏜다. 롤백 플래그 `lib/guided-flow/flags.mjs` 를 끄면 해당 흐름의 `guided_*` 는 멈추고 기존 이벤트만 남는다 | GA4 | 공통 `feature_id` · `surface` · `flow_id` · `step_id` · `step_index`(1부터) / `guided_step_view`: 새로고침 복원이면 `restored=true`, 랜딩은 쏘지 않음(`free_feature_start` 담당) / `guided_step_complete`: `advance`(`auto`·`cta`·`skip`), 정방향만 / `guided_flow_complete`: 결과 첫 표시 1회 / `guided_flow_abandon`: 결과 전 `pagehide` 1회 |
| `daily_tarot_start` · `daily_tarot_complete` · `daily_tarot_reopen` · `daily_tarot_return` · `daily_tarot_share_receive` (2026-11-20 문서화, 기존 이벤트) | `app/today/DailyTarot.tsx`(원본) · `app/today/DailyTarotGuided.tsx`(3c-A1 공통 스텝판). 두 판 모두 같은 이름·파라미터를 쏘며 공통 스텝판은 여기에 `guided_*` 를 더한다. 토스 주인(`toss:daily-three:<owner>`)일 때는 쏘지 않는다 | GA4 | 공통 `service=yeoni_daily` / `daily_tarot_start`: 카드 고르기 시작 / `daily_tarot_complete`: 세 장 모두 공개 / `daily_tarot_reopen`: 같은 날 재방문, `complete`(boolean) / `daily_tarot_return`: 지난 날짜 기록이 있는 재방문, `days_since` / `daily_tarot_share_receive`: 공유 링크로 받은 카드 열람 |
| `home_card_pick` (2026-12-12) | `lib/navigation/moon-card-draw.mjs` 한 곳(공용 홈 `/` 두 장 카드 뽑기, `app/components/MoonCardDraw.tsx` 가 `trackEvent` 로 연결). 카드를 고른 순간 1회. 카드 클릭은 기존 `cross_sell_click` 도 함께 남기고, 운명에 맡기기는 `home_card_pick` 만 남긴다 | GA4 | `side`(`ggulggul`·`yeongnyangi`) · `method`(`pick`·`random`) · `variant`(`hero`·`compact`) |
| `result_next_view` (2026-12-24) | `components/fortune/ResultNextSteps.tsx` 한 곳(완료된 결과 아래 「이어서 보면 좋은 상담」 카드). 기기 정보(홈에서 고른 고민·닫은 상품)로 카드를 확정한 뒤 화면당 1회. 카드 클릭은 묶음의 `data-cd-cross-sell="/result/<상품 id>/"` 표식으로 기존 `cross_sell_click` 이 남긴다(`from_service=/result/<상품 id>/`). 닫기 버튼은 세지 않는다 | GA4 | `from_item`·`to_item`(카탈로그 상품 id) · `reason`(규칙 표의 이유 키, `lib/catalog/result-next-step.mjs`) |
| `result_cut_view` · `result_text_only_toggle` (2026-11-20) | `app/components/webtoon/NarratorWebtoon.tsx` 한 곳(캐릭터 웹툰 결과, [명세](context/narrator-webtoon-result-spec.md)·[스텝 명세](context/guided-step-flow-spec.md) §7). 4단계(2026-11-20)부터 `/today/` 연이 오늘의 세 장 결과(`flow_id=yeoni-daily-three`)와 개발 데모(`/dev/webtoon-result/`, `flow_id=dev-webtoon-result`)가 쏜다. 롤백 플래그 `GUIDED_WEBTOON_RESULT_ENABLED`(`lib/guided-flow/flags.mjs`)를 끄면 멈춘다 | GA4 | 공통 `flow_id` / `result_cut_view`: 컷마다 화면 50% 이상(컷이 화면보다 길면 화면 절반을 채울 때) 노출 1회, `cut_index`(0부터) · `cut_kind`(`opening`·`card`·`synthesis`·`step`·`closing`) / `result_text_only_toggle`: 글로만 보기 토글, `on`(boolean) |

`section` 10종(`index.html` 의 `data-cd-funnel-section`): `hero` · `concern_pick` · `today_hub` ·
`today_pick` · `quick_services` · `signature_consult` · `service_index` · `finder` · `why_us` ·
`secondary_panel`. 2026-10-15 에 `moonlight_mv`(홈 뮤직비디오의 `/music/` 링크)가 더해졌다. 2026-11-16 에 `situation_pick`(/ggulggul/ 히어로 아래 상황형 카드 3장)이 더해졌다.

## 2. 채널이 둘이고, 담는 것이 다르다

| | GA4 (`G-FMHV4ZHY3G`) | `checkout_funnel_events` (MongoDB) |
|---|---|---|
| 범위 | 위 표 전부 | 결제 퍼널 6종만 |
| 보존 | GA4 기본 보존 | **90일 TTL** (`worker/lib/models.js:563`) |
| 고유값 | 사용자·세션 단위 결합, 획득 채널 | `renderer` · `runtime` · `hasPassHint` · `dwellMs` · `steps` — **GA4 에는 안 실린다**(`js/core/checkout-entry.js:928` 이 3개만 싣는다) |
| 동의 영향 | 거부 시 쿠키 없는 핑만 — 보고서에는 동의 사용자만 잡힌다(위 S1 절) | 없음 (익명 이벤트라 동의와 무관) |
| 읽는 법 | GA4 UI | `node scripts/report-pg-window-latency.mjs --days 7` |

적재 경로는 `worker/routes/billing.js:7140` (`POST /api/billing/funnel-event`), 스키마는
`worker/lib/models.js:548`. 🔴 개인식별자를 담지 않는 컬렉션이므로 사용자 단위 퍼널은 GA4 에서만 된다.

## 3. KPI 정의

### 3-1. 북극성 — 주간 `purchase_complete` **건수**

비율이 아니라 건수다. 이 레포의 병목은 전환율이 아니라 모수라는 것이 기록된 판단이고
([code-destiny-audit.md](code-destiny-audit.md) §3-1), 건수는 모수 × 전환율이라 어느 쪽이 움직여도 잡힌다.
전환율만 북극성으로 두면 트래픽이 줄어도 지표가 좋아지는 함정이 생긴다.

### 3-2. 단계 KPI

| KPI | 계산식 | 분해축 | 무엇을 판정하나 |
|---|---|---|---|
| 홈 섹션 클릭률 | `home_section_click` ÷ 홈 `page_view` | `section` 10종 | 어느 면이 실제로 이동을 만드는가 — A/B 의 판정 지표 |
| 섹션 점유 | 섹션별 `home_section_click` ÷ 전체 `home_section_click` | `section` | 홈 구조를 바꿨을 때 클릭이 어디로 옮겨갔나 |
| 영냥이 포털 클릭률 | `yeongnyangi_portal_click` ÷ `yeongnyangi_portal_impression` | `placement` · 기기 | 꿀꿀 운세 첫 화면의 영냥이 연결이 실제로 발견되고 눌리는가 |
| 영냥이 포털 도착률 | `yeongnyangi_portal_arrival` ÷ `yeongnyangi_portal_click` | `placement` · 기기 | 포털 전환·라우팅이 사용자를 잃지 않는가 |
| 홈 뮤직비디오 재생률 | `home_mv_play` ÷ `home_card_impression`(card=`moonlight_mv`) | `quality` · `source` · 기기 | 홈 중간의 뮤직비디오가 보인 뒤 실제로 재생되는가 |
| 영냥이 뮤직비디오 열기율 | `yeongnyangi_mv_open` ÷ `yeongnyangi_mv_impression` | 기기 | 영냥이 홈의 타로 카드가 보인 뒤 실제로 눌리는가 |
| 영냥이 뮤직비디오 재생 성공률 | `yeongnyangi_mv_play` ÷ `yeongnyangi_mv_open` | `quality` · `source` · 기기 | 극장을 연 사람이 영상을 실제로 보기 시작하는가(로딩·자동재생 차단 손실) |
| 영냥이 뮤직비디오 완주율 | `yeongnyangi_mv_complete` ÷ `yeongnyangi_mv_play` | `quality` · 기기 | 4분 44초를 끝까지 보는가 |
| 영냥이 뮤직비디오→운세 전환율 | `yeongnyangi_mv_cta` ÷ `yeongnyangi_mv_play` | `placement` · 기기 | 영상을 본 사람이 영냥이에게 운세를 물으러 가는가 |
| 무료 체험 완주율 | `free_saju_completed` ÷ `free_saju_started` | `signed_in` | 무료 경로에서 이탈이 나는지 |
| 결제창 도달률 | `checkout_opened` ÷ `free_saju_completed` | `feature_key` | 무료→유료 다리가 작동하는지 |
| 결제창 전환율 | `purchase_complete` ÷ `checkout_opened` | `feature_key` · `payment_mode` | 결제창 자체의 설득력 |
| 결제창 이탈률 | `checkout_dismissed` ÷ `checkout_opened` | `feature_key` / `dwellMs`(1st-party) | 위 지표의 반대편 — 얼마나 보고 나가나 |
| 이용권 경로 비중 | (`pass_verified_free` + `pass_store_entered`) ÷ `checkout_opened` | `hasPassHint`(1st-party) | 이용권이 단건을 잠식하는지 / 스냅샷 없는 보유자 구제가 작동하는지 |
| 재방문 | `retention_visit` ÷ 전체 세션 | `days_since_last_visit` | 리텐션 |
| 공유 유입 | `share_receive` ÷ `share_completed` | `referral_channel` | 공유가 실제 방문을 데려오는지 |

### 3-3. 품질 KPI (위 지표의 원인 변수)

| KPI | 출처 | 왜 |
|---|---|---|
| 클릭→PG창 소요 p50/p95 | `checkout_pg_opened.steps` — **1st-party 에만 있다** | "결제창이 느리다"를 추측 없이 판정. 결제창 전환율이 떨어졌을 때 첫 용의자 |
| 결제창 체류 시간 | `checkout_dismissed.dwellMs` | 즉시 이탈(=오폭)과 고민 후 이탈을 가른다 |

## 4. 베이스라인 — 미측정 (채울 자리)

배포 4주 뒤 GA4 에서 채운다. **빈칸을 추정으로 메우지 않는다.**

| KPI | 4주 베이스라인 | 측정일 |
|---|---|---|
| 주간 `purchase_complete` 건수 | — | — |
| 홈 섹션 클릭률(전체) | — | — |
| 무료 체험 완주율 | — | — |
| 결제창 전환율 | — | — |
| 클릭→PG창 p95 | — | — |

## 5. 이 위에 KPI 를 세우면 안 되는 것 (함정)

- 🔴 **`app/hooks/useAnalytics.ts` 의 이벤트는 존재하지 않는다.** `cta_click` · `payment_attempt` ·
  `share_click` · `funnel_step` 은 호출자가 0이라(2026-08-30 `git grep` 실측: `useAnalytics` 참조는 정의부
  1건뿐) GA4 에 한 건도 없다. 이름만 보고 KPI 를 세우면 영원히 0 인 지표가 된다.
- 🔴 **홈 `page_view` 는 셸 내부 전환을 세지 않는다.** 홈은 정적 셸 하나라 탭 전환·펼치기는 새 `page_view`
  를 만들지 않는다. 그래서 "홈 `page_view`"는 **홈 로드 수**이지 화면 조회 수가 아니다.
- 🔴 **`home_section_click` 은 앵커만 센다.** 탭 전환·펼치기 버튼은 화면을 떠나지 않아 제외돼 있다
  (`js/core/analytics.js:158` 주석, 가드가 음성 테스트로 고정). 섹션 클릭률의 분자는 "이 섹션이 만든 이탈"이다.
- 🔴 **`purchase_complete` 을 결제 시도와 섞지 말 것.** 시도 축은 `checkout_option_click` 하나이고,
  같은 행동에 두 번째 발화를 붙이면 분해가 불가능해진다.
- **동의 거부분은 사라지지 않지만 얇아진다.** `analytics_storage: denied` 에서도 익명 집계는 되므로
  총량은 남고, 사용자·세션 단위 결합이 성기어진다. 섹션별 분해가 얼마나 성길지는 실데이터를 봐야 안다.

## 6. 볼 수 있게 만드는 법

GA4 UI 작업이라 레포에서 커밋할 것이 없다. 탐색(자유 형식) 3개면 §3 이 다 덮인다.

1. **홈 귀속** — 측정기준 `section`, 측정항목 이벤트 수. 비교: 이벤트 이름 = `home_section_click`.
2. **결제 퍼널** — 유입경로 탐색. 단계: `checkout_opened` → `checkout_option_click` → `purchase_complete`.
   분류: `feature_key`.
3. **무료→유료** — 단계: `free_saju_started` → `free_saju_completed` → `checkout_opened`.

품질 KPI(§3-3)는 GA4 에 없다. `node scripts/report-pg-window-latency.mjs --days 7` 로 본다 —
읽기 전용이고 `.env.local` 의 MongoDB URI 를 쓴다.

### 아직 읽는 경로가 없는 것

`checkout_funnel_events` 중 **`hasPassHint` · `renderer` · `runtime` 별 집계는 어디서도 볼 수 없다.**
GA4 에 안 실리고(위 §2), 유일한 조회기인 `report-pg-window-latency.mjs` 는 `checkout_pg_opened` 의
`steps`·`dwellMs` 만 본다. §3-2 의 "이용권 경로 비중"을 실제로 재려면 그 조회기를 하나 더 만들어야 한다
— 이 문서를 쓴 시점에 **미착수**다.

## 7. 질문 우선 전환(2026-10-02) 이벤트 대응

요청서의 이벤트 이름은 새로 만들지 않고 기존 이벤트에 대응시킨다. 같은 행동을 두 이름으로 쏘면 분해가 불가능해지기 때문이다(§5).

| 요청 이름 | 실제 이벤트 | 분해 |
|---|---|---|
| question_view | `question_topics_view`(영냥이) · 홈은 `page_view` | `surface` |
| question_select | `question_select` | `surface` · `question_id` |
| 질문 카드 클릭 | `home_section_click` section=`concern_pick`(2026-12-29 이후 홈에는 없음) | `question_id` · `destination` |
| product_view | `product_detail_view` / `view_item` | `item_id` |
| product_start | `product_start_click` / `consultation_start` | `item_id` |
| checkout_start | `checkout_option_click` / `purchase_attempt` | `feature_key` |
| payment_success | `purchase` | `item_id` |
| result_complete | `fortune_result_view` | — |
| share | `fortune_share_action` | — |

전후 비교는 분할 A/B 가 아니라 순차 비교다(모수 부족). 기준선과 판정 방법은 `docs/design/question-first-catalog-2026-10-02.md`.
