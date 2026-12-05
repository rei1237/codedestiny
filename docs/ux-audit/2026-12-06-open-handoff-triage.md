# 열린 인수인계 문서 분류 (2026-12-06)

`docs/handoff/*.md` 가운데 frontmatter 가 `status: done` 이 아닌 문서를 전부 읽고, 실제로 열린 일인지 코드와 git 이력으로 대조했다. 서비스 완성 계획(`docs/handoff/service-completion-2026-12-05.md`) Phase 7 의 산출물이다. 기준 커밋은 워크트리 HEAD `e92a94d984`(2026-12-06).

기존 문서의 상태값과 본문은 하나도 바꾸지 않았다. 문서를 닫는 일은 각 문서의 소유 세션이나 소유자가 이 표를 보고 한다.

## 요약

| 구분 | 건수 |
| --- | --- |
| 전체 인수인계 문서(`_TEMPLATE.md` 제외) | 290 |
| 이미 `status: done` | 129 |
| 이번 분류 대상(`done` 아님) | 161 |
| 끝남 — 일은 끝났고 문서만 안 닫힘 | 39 |
| 유효 — 아직 열려 있음 | 96 (결제·유료 전달·구매 여정 54) |
| 무효 — 이후 결정·문서가 대체했거나 폐지된 절차 | 26 |
| 판단 불가 | 0 |

- 대상 161건의 상태값은 active 136 · blocked 12 · in-progress 13 이다.
- 판정 161건 중 144건은 코드·이력을 직접 확인한 실측이고 17건은 문서 대조만 한 추정이다.
- 닫아도 되는 문서는 끝남 39 + 무효 26 = 65건이다. 닫으면 열린 문서는 96건으로 줄어든다.
- 유효 96건 가운데 상당수는 코드 작업이 아니라 소유자 몫으로 멈춰 있다: 운영 DB 읽기·쓰기 승인, 과금 LLM 실호출 1회 승인, 운영 승격, Play Console·포트원·이니시스·카카오 콘솔 작업, 실기기 확인.

### 가장 영향이 큰 유효 항목 10개

결제·유료 전달·구매 여정을 앞에 두었다. 줄 번호는 2026-12-06 HEAD 기준이다.

1. `paid-deduct-without-delivery-2026-09-07.md` — 생성 실패 뒤 호출되는 선차감 취소(`worker/routes/billing.js:2500` `handleDeferredUsageCancel`)가 기록 상태만 `generation_failed` 로 바꾸고 이용권·월정석·카드를 되돌리지 않는다(F3, 코드 확인). 증빙 유실 시 영구 402(F4)는 미검증이다. 다음: RED 사전 보고 뒤 복원 로직을 `worker/lib` 헬퍼로 분리.
2. `paid-access-followups-20261017.md` — 결제 증빙 claim 을 생성 실패 때 풀지 않는다(P0-5, `worker/routes/fortune.js:3256`). 27개 항목은 22종 무료 전환(`dfc5732030`) 뒤 다시 판정해야 한다. 차단: RED 사전 보고, 운영 DB 조회와 회수 결정.
3. `pass-grant-recovery.md` — PG 는 결제 완료인데 `ORDER_EXPIRED` 로 남은 이용권 주문 5건의 보정(dry-run → 실행)이 승인 대기다. 재발 방지 코드는 `7dbd0d83e1` 로 들어갔다. 차단: 운영 DB 쓰기 승인.
4. `heukwol-v3-reliability-2026-12-03.md` — 흑월 3판은 main 에서 켜졌지만(`worker/wrangler.toml:126`, `b0f5786952`) production dispatch 1회가 보류 중이다. 승인 뒤 main 에 다른 세션 커밋이 올라 범위를 다시 확인해야 한다. 차단: 소유자의 범위 재확인.
5. `2026-09-19-master-love-codex-partial-chapters.md` — 9월에 미완으로 남은 유료 8세션(미생성 127장)의 현재 상태를 확인하는 운영 읽기 감사가 실행된 기록이 없다. 차단: 운영 읽기 1회 승인.
6. `fusion-v2-home-followups-20261017.md` — 강등(`domain_chapter_missing`)으로 완료 처리된 초융합 주문에 빠진 장을 다시 만드는 경로가 없다(P0-2). 차단: 크론으로 할지 수동으로 할지 소유자 결정.
7. `saju-calculation-fix-20260930.md` — 사주 계산 수정은 운영에 있지만, 수정 전에 팔린 유료 결과의 정정 발행이 0건이고 영향 건수도 조사되지 않았다. 차단: 운영 자료 조회, 실 LLM, 고객 연락 승인.
8. `paid-resume-wiring-fortune-tea-house.md` — 손금 결제 복귀용 입력 보관이 아직 sessionStorage 다(`app/palm-reading/PalmDestinyMain.tsx:268`). 외부 결제창에서 다른 탭으로 돌아오면 재개 자료가 없다. 차단: 기존 피해자 구제 방식 결정.
9. `2026-10-10-birth-scope-unlock-followups.md` — Play 환불 회수(RTDN)가 중간에 실패하면 영구 해금 행이 ACTIVE 로 남는 P1-1 을 포함해 P1~P3 가 미착수다. 차단: RED 사전 보고.
10. Play Console SKU 미등록 3건 — `2026-11-04-pass-flat-pricing-release.md`(v5 이용권, `lib/payment/pass-policy.js:11-15` 승인 목록이 v4 라 앱 판매가 닫힘) · `2026-11-04-saju-permanent-bundle.md`(`cd_content_tier_19`) · `premium-repricing-followups-20261012.md`(`cd_content_tier_15`~`18`). 차단: 소유자의 Play Console 등록.

그다음 순위: `home-finder-disclosure-music-2026-09-11.md`(#1835 가 되돌린 결제 복귀 커밋 2개가 다시 구현됐는지 감사), `yeongnyangi-paid-result-attach-503.md`(승격 뒤 tail 판정 기록 없음), `fortune-tea-pass-billing-holes-20261016.md`(자미두수 연간 흐름 유료 본문이 브라우저 계산 — 2027-02-13 유료 복귀 전에 서버로 이전), `toss-paid-launch-2026-11-13.md`(신규 판매 꺼짐, 실결제 1회 검증 대기), `grand-remaster-completion-2026-12-04.md`(다른 세션이 진행 중, 20단계 중 2~19 남음).

### 판정에 남은 불확실성

판단 불가로 둔 문서는 없다. 다만 아래는 버킷은 정했어도 한 조각을 확인하지 못했다.

- 네트워크 호출을 하지 않아 CI 런 결과, Play 심사·게시 상태, 외부 콘솔(포트원·이니시스·카카오·네이버) 상태는 조회하지 않았다. 해당 행은 커밋 조상 관계와 후속 문서 기록으로 판정했다.
- `yeongnyangi-latency-abandon-fix.md`(끝남) — 문서의 본 작업은 끝났지만 "보고만" 한 결제 결함 B-2(Family 이용권이 미결제 결과를 열기만 해도 유료 처리될 수 있음)·B-3(중복 결제 주문 미소비)의 해소 여부를 확인하지 못했다. 추적 문서가 없으니 닫기 전에 한 번 확인한다.
- `support-center-s9-2026-11-28.md`(무효) — 미전달 6건은 2026-12-06 사용자 결정(`28336d6208`)으로 종결됐지만 같은 단계의 "멈춘 4건" 처리 기록은 찾지 못했다.
- `home-ia-world-page-2026-09-06.md`(무효) — 보고만 된 이용권 문구 `index.html:14084` "다음 갱신 전까지 이용 가능"이 아직 남아 있다. 결함인지는 판정하지 않았다.
- `seo-search-intent-20261012.md` · `threads-editorial-20261004.md`(끝남) — 운영 승격은 커밋으로 확인했지만 승격 뒤 관측(D+14/28, 24h/72h/7d) 기록은 저장소에 없다. 기한이 지나 끝남으로 두었다.
- `og-share-cache-refresh-2026-10-03.md`(무효) — 공유 카드가 다시 렌더돼 문서의 기대값이 깨졌다. 카카오·페이스북 캐시가 실제로 갱신됐는지는 모른다.
- `detail-sheet-copy-rewrite.md`(유효) — 공개 표기 "회당 3,000~5,000원"과 레지스트리 4구간 5,000원의 차이가 실제 불일치인지 끝까지 추적하지 않았다.
- `heukwol-v3-reliability-2026-12-03.md`(유효) — 운영에 반영됐는지는 git 으로 확인할 수 없다. 문서의 `next` 를 그대로 따랐다.
- 정리 잔여: `yehwa-buttons-local-sync-20261005.md` 를 닫는 커밋 `edbfc35e76` 이 미머지 로컬 브랜치 `wt/yehwa-buttons-20261004-225636` 에만 있다. `yeoni-beauty-long-report-2026-12-01.md` 의 워크트리 `yeoni-beauty-report-20261201-125307` 은 배수되지 않았다. 둘 다 다른 세션 소유라 건드리지 않았다.

## 끝남 (39건)

일은 코드·이력에 있고 문서의 상태값만 남았다. 소유 세션이 `status: done` 으로 닫으면 된다.

| 파일 | 상태값 | updated | 판정 근거 | 실측/추정 |
| --- | --- | --- | --- | --- |
| `2026-09-30-fortune-report-external-ai-astra-handoff.md` | active | 2026-09-30 | `2613d735ea`(PNG 내보내기를 외부 AI 안내로 전환)가 main과 운영 배포 SHA `453952ccf6`에 포함·`components/fortune/ExternalImageGuide.tsx` 존재 — next의 push·CI 확인 단계 소멸 | 실측 |
| `2026-09-30-yeongnyangi-concerns-fusion-release-handoff.md` | active | 2026-09-30 | `acbb8ae468`(고민 100개·초융합 검증)·`49f123bda0`(main 통합)이 운영 배포 SHA `453952ccf6`에 포함 — 남은 단계였던 push·운영 승격이 이력에 반영됨 | 실측 |
| `2026-10-01-ziwei-strength-brief.md` | active | 2026-10-01 | 요구 원문 보존용 문서·진행 문서 `2026-10-01-ziwei-strength-consultation.md`가 status done(S0~S5 완료)이고 강약 근거 `worker/yeongnyangi/fortune/ziwei/reading-facts.ts:4` 존재 — 실 LLM 품질 검수는 별도 1회 승인 사항 | 실측 |
| `2026-10-02-palm-reading-logic-and-token-cap.md` | active | 2026-10-02 | 0~5번 전부 체크됨·커밋 `9ddd2ea180`·`4934e352e9`·`f5ef36d228`·`37641b4d63`·`e35dc80391`(10-03)이 main에 있음 — frontmatter next 문구만 착수 전 상태로 남음 | 실측 |
| `2026-10-02-saju-rich-reading-premium-design.md` | active | 2026-10-02 | `b8baea59de`(고급 디자인)·`d9ff931ad0`·`c24468814c`가 main에 있고 후속 문서 `2026-10-02-saju-rich-reading-followups.md`가 이 문서를 완료로 기록 | 실측 |
| `2026-10-03-fusion-premium-report-ui.md` | active | 2026-10-03 | `4b6604675f`(10-08 premium reading design·`app/fusion-fortune/FusionChapterArt.tsx` 추가)·`96b85777fe`(10-27 expert result designs)·`159c40eefb`(v2)로 초융합 결과 UI 개편이 main에 반영됨 | 실측 |
| `2026-10-03-ggulggul-home-release.md` | blocked | 2026-10-03 | 차단 사유였던 미사용 시크릿은 `4eb03f9cfe`(10-03 승인 후 제거)로 해소·홈 커밋 `76c3eead11`은 운영 배포 SHA `453952ccf6`에 포함 | 실측 |
| `2026-10-03-my-moon-garden.md` | active | 2026-10-03 | `09e4241359`(마이 달빛 정원)·`bd2b7df5c7`·`4eb03f9cfe`(시크릿 정리)가 main에 있고 앞 둘은 운영 배포 SHA `453952ccf6`에 포함 — 남은 단계였던 운영 승격이 이력에 반영됨 | 실측 |
| `2026-10-03-paypal-portone-v2.md` | active | 2026-10-03 | `c06e027de6`·`65e7e8dfc2`가 운영 배포 SHA `453952ccf6`에 포함·`cf33d53c44`(12-05)가 PayPal 실주문의 지급·생성 복구 추적을 기록 — 정산용 은행 연결은 사용자 몫 | 실측 |
| `2026-10-05-trust-monetization-android-release.md` | active | 2026-10-06 | 콘텐츠 `00479d172e`·기본 점성술 서버 상세 `724b7e9dfe`가 main에 있음·보류였던 Android 출시는 `android-play-internal-2026-11-22.md`(done)와 `d7ef4f5187`(12-04 최종 패키지 검증)이 이어받아 완료 | 실측 |
| `2026-10-10-expert-consult-generator-defects.md` | active | 2026-10-11 | 1~8단계 커밋(`f756f7125b`~`37e49fcdd8`)과 next의 남은 결함 수정 `fe98182e5a`(영문 병기 제거·나크샤트라 한국어·맺음 1회)·`c5cf88c65e`(이름 미입력 제거)가 main에 병합됨 | 실측 |
| `2026-10-14-consultation-followup-progress.md` | active | 2026-10-14 | 기능 커밋 `04cf75a203`(chore: regenerate sitemap ledger for consultation updates)·문서 `9091bb7dc6`가 HEAD 조상; 남은 일은 10-14 CI 1회 확인뿐이고 이후 운영 승격이 여러 번 지나감(CI 런 자체는 미조회) | 실측 |
| `2026-10-14-llm-pdf-auth-signup-followup.md` | active | 2026-10-14 | 남은 작업 4개 모두 체크, 구현은 `04cf75a203`까지 main 포함; 남은 CI 확인은 `2026-10-14-consultation-followup-progress.md`와 동일 건 | 실측 |
| `android-locale-acceptance-2026-10-07.md` | active | 2026-10-07 | 언어 연동은 main에 있음(`apps/mobile/android/app/src/main/res/xml/locales_config.xml`·`AppLocalePolicy.java`); 남았던 최종 빌드·업로드·계정 인수는 이후 릴리스 문서 `android-play-internal-2026-11-22.md`(done)에서 수행 | 실측 |
| `android-size-widget-2026-11-07.md` | blocked | 2026-11-08 | 브랜치는 `70eaf737b`로 main 반영·운영 승격; 보류였던 Play 빌드는 1.0.59 제출(`android-talisman-ios-launch-2026-11-13.md`)과 1.0.61 공개 확인 기록(`adc6009930`)으로 수행됨 | 실측 |
| `app-global-locale-release-20261029.md` | active | 2026-10-30 | 남은 일은 Play 1.0.56 심사·자동 게시 확인뿐이었고 이후 1.0.59 제출·1.0.61 공개가 `adc6009930`(Close handoff docs whose work is already in production)에 기록됨 — 문서 근거만 있음 | 추정 |
| `consultation-choice-home-ux-20261031.md` | active | 2026-10-31 | 복구 커밋 `843499c49d`(fix(ui): restore translated consultation contracts)가 11-02 운영 SHA `6d514ecaf`의 조상 — CI 복구·운영 반영 완료; 운영 실화면 검증 기록은 없음 | 실측 |
| `daily-home-claude-20261105.md` | active | 2026-11-06 | 숲길 병합 `669bb76f5`가 11-08 운영 SHA `1a9f0fb18`의 조상, 진입화면 배치는 `62ddba91dc`(내 캐릭터 출석부)와 `app/page.js:156`로 구현됨; 워크트리 정리 여부는 미확인 | 실측 |
| `daily-webtoon-release-2026-11-08.md` | blocked | 2026-11-08 | 웹툰은 `1a9f0fb18`로 main·운영 반영(`lib/fortune/daily-webtoon.ts`, 네오 대사 `0e652ef25c`); 보류였던 Play 59 업로드는 `android-talisman-ios-launch-2026-11-13.md`의 1.0.59 제출로 수행됨 | 실측 |
| `dest1nova-profiles-20261025.md` | active | 2026-10-25 | 남은 단계는 PR 1962 머지 판단뿐인데 `318eecdc50`(2026-10-25 feat(music): 데스티노바 멤버와 가수 프로필 소개)로 main에 들어가 있고 `app/music/_data/dest1nova-profiles.js`가 존재한다 | 실측 |
| `followups-and-key-rotation-2026-10-13.md` | active | 2026-10-13 | next 전 항목 반영: 키 판정 `143954347`(security: close historical secret findings), F 커밋 `d54ce9591` · `a4d784c0c` main 포함, Secret Scan 성공 기록 `fdea97b2f3`; 남은 사람 몫은 `security-followups-codex-2026-10-13`이 보유 | 실측 |
| `honey-guide-ui.md` | active | 2026-10-21 | `0b271e17bc` fix(honey): clarify rewards and dark guide + main 통합 `4b791bb3f9`(HEAD 조상 확인), `__tests__/ui/honey-ui.test.mjs`·`public/assets/yeoni/honey-guide/` 존재. 남은 것은 CI 확인·문서 닫기뿐(CI 결과는 네트워크 금지로 미조회) | 실측 |
| `llm-duplicate-cost-audit-2026-09-30.md` | active | 2026-09-30 | `62b0eb680f` fix: stop duplicate generations after timeout and deduplicate fusion schemas(2026-09-30) — `lib/llm-client.ts:1191` LLM_GENERATION_TIMEOUT 존재. next는 커밋·CI뿐 | 실측 |
| `organic-acquisition-20261110.md` | active | 2026-11-10 | `64388836e8`·`859f4c377a`·`9d8ffd2d8e` 모두 HEAD 조상이고, 11-12 운영 승격 SHA `37258e3e9`(`docs/handoff/release-closeout-2026-11-12.md:61`)의 조상임을 확인 | 실측 |
| `organic-marketing-wordpress-20261104.md` | blocked | 2026-11-04 | 구현 커밋 `09f8d33295` feat: connect wordpress newspaper to organic discovery 가 HEAD 조상 · 후속 `6421bfe460`(11-09) Integrate WordPress publication index · 남은 것은 폐지된 브랜치 정리뿐 | 실측 |
| `paid-return-view-2026-11-05.md` | active | 2026-11-06 | `bbd0a5088c` 복귀 후 대운 위치·`010f674512` 복귀 문서 팝업 차단·`b7695c0158` 복귀 문구 한글 제거가 HEAD 에 있고 문서 말미가 11-06 운영 반영을 기록 · 워크트리도 없음 · 체크박스만 미갱신 | 실측 |
| `per-use-enforce-stage2-2026-09-13.md` | blocked | 2026-10-02 | `e205a34065`(10-16) fix(nakshatra): enforce per-use payment for muhurta and VVIP codex → `worker/routes/nakshatra-premium.js:301` 이 `true` · compat 은 무료 전환(`lib/payment/free-fortune-policy.mjs:67`) | 실측 |
| `saju-manse-yeoni-2026-11-12.md` | active | 2026-11-12 | S1~S4 `5003927720`·`93e6dfb88f`·`1375f1b67e`·`d2fb5f7ec6` 모두 main 이고 2026-11-23 운영 SHA `6e951894a6`에 포함(`docs/ux-audit/2026-11-23-result-release.md:77`), 해당 워크트리는 목록에 없음 | 실측 |
| `saju-summary-letter-white-bg-20261005.md` | blocked | 2026-10-05 | 구현 `61a92c08a`(feat(saju): illustrate summary chapters…)와 문서 커밋 `a13ee2a647`이 모두 main 에 있어 남은 동기화·push 가 끝남, 운영 SHA `6e951894a6`에도 포함 | 실측 |
| `seo-channel-release-20261021.md` | active | 2026-10-21 | `6c404b03d`(fix(seo): connect relationship guides to public consultation details)가 이후 운영 릴리스 SHA `6e951894a6`에 포함 — 남은 1회 운영 승격은 후속 릴리스로 충족 | 실측 |
| `seo-search-intent-20261012.md` | blocked | 2026-10-12 | `949be171c`가 운영 SHA `6e951894a6`에 포함돼 승격은 끝남. D0·D+14/28 기록은 저장소에 없고(기한 경과) 측정은 `seo-followups-20261029.md`·`naver-intent-seo-2026-11-22.md`로 이어짐 | 실측 |
| `threads-editorial-20261004.md` | active | 2026-10-04 | v3 코드 `d3f819ee98`가 운영 SHA `6e951894a6`에 포함돼 승격은 끝남. 게시 확인·24h/72h/7d 지표 기록은 저장소에 없고(기한 경과) 편성은 `3330b60e00`(10-06 프로모 로테이션)으로 바뀜 | 실측 |
| `threads-moonstone-20261005.md` | active | 2026-10-04 | `bc718ea6ec` docs(marketing): record corrected price release and published campaign — 공식 Threads 게시 URL 3건 기록, 가격 전환은 `yeongnyangi-price-20261005.md`(done, 운영 `d4a2c8a19`) | 실측 |
| `today-yeoni-ui-20260930.md` | active | 2026-09-30 | UI `9a767faa1`는 main·운영 포함, 남은 CI 차단은 `2de203e9b6` test(saju): compare natal guard with shared regional contract 로 해소(실패 SHA `9be4899733` 이후 커밋) | 실측 |
| `yehwa-buttons-local-sync-20261005.md` | blocked | 2026-10-05 | 코드 `7ed8aa715a`(fix(ui): sync Neo display prices from billing registry)가 main 조상이고 워크트리는 제거됨; 문서를 닫는 커밋 `edbfc35e76`만 미머지 로컬 브랜치 `wt/yehwa-buttons-20261004-225636`에 남아 있음 | 실측 |
| `yeongnyangi-checkout-steps-2026-09-24.md` | active | 2026-10-02 | `c1e965c36f`(feat(consultation): simplify purchases…)·`216a5665a8`로 버튼별 명시 결제 모드 구현 — `app/checkout/CheckoutClient.tsx:297-323`·`:401-402`(단건/보유 꿀단지 버튼, 이용권·단건 선택 모달 없음) | 실측 |
| `yeongnyangi-latency-abandon-fix.md` | active | 2026-10-02 | next의 두 항목 모두 반영 — 운영 배치 `edcb396e3b`(`worker/wrangler.toml:54-55` targeted), 구 셀렉터는 `54ab905084` 후 파일 자체가 `1ffce8b0ba`로 삭제; 보류 최적화 목록과 범위 밖 보고 B-2·B-3은 추적 문서 없이 기록만 남음 | 실측 |
| `yeongnyangi-room-story-20260930.md` | blocked | 2026-09-30 | 구현 `c5bbf9f0d3`·`96fd60feea`가 main 조상(`app/yeongnyangi/_components/YeongnyangiRoomScene.tsx`); 차단 사유였던 통합 CI는 후손 `5c5fbacb82`의 CI required 성공 기록(service-packs 문서)으로 해소 | 실측 |
| `yeoni-beauty-long-report-2026-12-01.md` | in-progress | 2026-12-01 | `07cbf3db36`(feat(yeoni-beauty): add illustrated cosmetic recipes…)가 main과 12-02 운영 릴리스 SHA `36d584bf96ed`의 조상, 가격 `lib/lifestyle/yeoni-beauty-contract.mjs:11` 10000원; 워크트리 `yeoni-beauty-report-20261201-125307`만 미배수 | 실측 |

## 유효 — 결제·유료 전달·구매 여정 (54건)

영향이 큰 순서다(고객이 돈을 잃거나 유료 결과를 못 받는 것 → 구매 여정·매출·보안 → 품질 → 내부 후속).

| 파일 | 상태값 | updated | 다음 행동 · 차단 요인 | 실측/추정 |
| --- | --- | --- | --- | --- |
| `2026-09-19-master-love-codex-partial-chapters.md` | active | 2026-10-02 | 9월 미완 8세션(미생성 127장) 잔여 확인용 `scripts/audit-master-love-codex-incomplete.mjs` 운영 읽기 1회 — 사용자 승인 필요·실행 기록 없음(이후 `5a8784bbbb`·`d16920bf39`로 부분 전달 금지·보류 후 환불 정책으로 전환됨) | 실측 |
| `grand-remaster-completion-2026-12-04.md` | in-progress | 2026-12-05 | 20단계 중 2~19 미완: 다음은 `42e2890743`(main 포함 확인) CI 확인 뒤 2·6단계 이용권 합성 상담의 사용 내역·보관함 원문 대조, 이어 토스·Play 표본 — 외부 샌드박스 · 실단말 · 스토어 심사 · 운영 승인 대기 | 실측 |
| `heukwol-v3-reliability-2026-12-03.md` | in-progress | 2026-12-05 | 구현과 v3 플래그 ON(`b0f5786952` · `worker/wrangler.toml:126`)까지 main 반영, 남은 것은 production dispatch 1회 — 승인 시점(`5e288d9298`) 뒤 다른 세션 커밋이 올라 범위 재확인 필요(운영 승격 승인 대기), 이후 워크트리 배수와 문서 done | 실측 |
| `paid-access-followups-20261017.md` | active | 2026-10-17 | P0-5 그대로(`worker/routes/fortune.js:3256` claim 해제 없음)·P0-2 는 dream·ziwei-deep 만 반영 — 22종 무료 전환(`dfc5732030`) 뒤 27항목 재판정 후 P0 부터 수정 · 차단: RED 사전보고·운영 DB 조회와 회수 결정은 소유자 승인 | 실측 |
| `paid-deduct-without-delivery-2026-09-07.md` | active | 2026-10-02 | F3 미수정(`worker/routes/billing.js:2500` cancel 이 상태만 바꾸고 복원 없음)·F4 미검증 — F2 잔여(`worker/lib/service-execution-task.js:17`)·F5 찻집 환불(`worker/routes/fortune-tea-house.js:5241`)은 반영됨 · 차단: RED 사전보고 | 실측 |
| `paid-resume-wiring-fortune-tea-house.md` | active | 2026-10-02 | 손금 재개 스태시가 아직 sessionStorage(`app/palm-reading/PalmDestinyMain.tsx:268`) — localStorage+TTL 이전 필요(나침반은 `app/destiny-compass/_hooks/useCompassReport.ts:96` 로 반영) · 차단: 기존 피해자 구제 방식은 소유자 결정 | 실측 |
| `pass-grant-recovery.md` | active | 2026-10-02 | B-2 는 `7dbd0d83e1`(11-26) Keep checking a pass purchase until it is granted 로 반영 · 남은 것은 PG paid 인데 ORDER_EXPIRED 로 남은 이용권 주문 5건 backfill(dry-run→실행) · 차단: 운영 DB 쓰기 승인 | 실측 |
| `2026-10-10-birth-scope-unlock-followups.md` | active | 2026-10-12 | P0-1·P0-2만 완료 표기·P1-1(RTDN 환불 회수 중간 실패 시 BIRTH 행 ACTIVE 잔존)~P3-5 미착수 — 10-12 이후 커밋 메시지 검색에 증거 없음·RED 사전 보고 뒤 구현, P3-1은 Play Console 사용자 작업 | 실측 |
| `2026-11-04-pass-flat-pricing-release.md` | active | 2026-11-06 | v5 코드는 main·운영(`fcb82a1e6`) 반영; `lib/payment/pass-policy.js:11-15` Play 승인 목록이 아직 v4라 앱 이용권 판매가 409로 닫힌 상태; 차단: 사용자 Play v5 SKU 등록·법무(약관) 결정·실제 생성 비용 측정 | 실측 |
| `2026-11-04-saju-permanent-bundle.md` | active | 2026-11-06 | 묶음 코드는 main(`d55298499` 조상)·운영 판매 중; 남음 — Play `cd_content_tier_19` 수동 등록(`docs/pricing/PLAY_CONSOLE_TASKS.md:15`, 앱 결제 503), 약관 제외 조항(법무), 승격 후 2주 지표·패밀리 기존 구매자 적용 결정 | 실측 |
| `fortune-tea-pass-billing-holes-20261016.md` | active | 2026-10-17 | `ziwei_life_yearly_flow` 유료 본문이 아직 브라우저 계산(`js/saju-engine.js:22163`)이고 지금은 무료 행사 중(2027-02-13 유료 복귀, `lib/payment/free-fortune-policy.mjs:41`) — 복귀 전 서버 이전 필요, 가드 확장 수정은 사용자 직접 처리 대기 | 실측 |
| `fusion-v2-home-followups-20261017.md` | active | 2026-10-17 | P1-3 해소(`scripts/verify-mobile-journeys.mjs:121`), P0-1은 v3 검증기(`49a4ad18e8`)로 대체, 남음: P0-2 강등(domain_chapter_missing) 완료 주문의 빠진 장 재생성 경로 없음(크론/수동 사용자 결정) · P2-5 PDF v2 검사 · P3-6 고아 키 | 실측 |
| `home-finder-disclosure-music-2026-09-11.md` | active | 2026-10-02 | next(하단 내비 가드)는 `7099a875ed`·`e9a4e6d836`로 해소, 이용권 한도는 `60c096fe3f` 복원. 남은 것: #1835가 되돌린 `0c453d8c0d`·`69b1ed5c3e`(결제 복귀) 재구현 여부 감사 — `attachPremiumAccessToConfirmedOrder`·`RECOVERY_*` HEAD 부재. 차단: 없음(감사 미착수) | 실측 |
| `inicis-security-advisory-2026-09.md` | active | 2026-10-13 | 사람 몫 잔여: 포트원 웹 문의·이니시스 MID 분류·Atlas Network Access 제한·포트원 콘솔 채널·9ⓐ~ⓓ 운영 읽기 조회·확정 20건 뒤 channelCheck 재집계·W10 결정. 키 교체·기준선은 `security-followups-codex-2026-10-13`로 이관. 차단: 외부 콘솔·운영 DB 읽기 승인·실결제 표본 | 실측 |
| `premium-repricing-followups-20261012.md` | active | 2026-10-12 | F1~F7 은 문서상 완료 · 남은 것은 Play Console `cd_content_tier_15`~`18` 등록(`docs/pricing/PLAY_CONSOLE_TASKS.md:28` 수동 필요)·실계정 확인 3건·개인정보 백업 삭제 · 차단: 소유자 수작업 | 추정 |
| `relationship-boundary-test-followups-2026-09-12.md` | active | 2026-10-02 | 2번은 `be008c6a91`(10-16 pass 실차감)로 passRefund 가 생겼으나 `fusion-fortune.js`·`nakshatra-premium.js` 등 미사용 호출부 전수 판정이 남음, 5번 `scripts/build-worker-dry-run.mjs:6` cwd 해석·6번 `worker/routes/love-secret-ai.js:1910` 주석 잔존. 차단 없음(4번 게이트 승격만 사용자 승인) | 실측 |
| `saju-calculation-fix-20260930.md` | active | 2026-09-30 | 엔진 수정은 main·운영 포함(`0c0601cd1f`·`c1fa9de844`), 남은 것은 기존 유료 결과 정정 발행과 보관함 연결 — `worker/lib/saju-correction.js` 는 09-30 이후 변경 없고 문서상 발행 0건·영향 건수 미조사. 차단: 운영 자료 조회·실 LLM·고객 연락 승인 | 실측 |
| `security-followups-codex-2026-10-13.md` | active | 2026-10-13 | 코드·gitleaks 기준선은 main 반영(`143954347`·`d73f327c4`), 남은 것은 사람 몫 A-4 포트원 문의·A-5 Atlas 접근 범위·A-6 유니크 인덱스 조회·A-7 이니시스 시크릿 정책·Gemini 키 순환. 차단: 소유자 콘솔 작업(저장소로는 완료 여부 확인 불가) | 추정 |
| `toss-paid-launch-2026-11-13.md` | active | 2026-11-13 | 코드·콘솔 상품 5개는 끝났고 무료·기존 기록 범위 QR21만 출시 준비됨. 실결제 4,950원 1회 검증·운영 비밀값/콜백 등록·신규 판매 활성화가 남음 — `lib/toss-release.mjs:3` NEW_PURCHASES_AVAILABLE=false. 차단: 2026-11-22 공개 출시 보류·새 최종 승인 | 실측 |
| `yeongnyangi-library-recovery-20261006.md` | blocked | 2026-10-06 | 코드 `4e19c6338b`·TTL 수선·운영 승격 1회는 완료, 워크트리·브랜치도 정리됨; 남은 건 고객이 구매 카카오 계정으로 `/yeongnyangi/library/` 완료 4건을 재열람했는지 확인 — 고객 회신 대기(레포에 기록 없음) | 추정 |
| `yeongnyangi-paid-result-attach-503.md` | active | 2026-10-02 | C3는 `84e365d97`로 반영되고 `625e9430b7` 운영 승격에 포함됐으나 승격 뒤 tail 판정 기록 없음; C5 미착수(`worker/lib/security/index.js:263` 1000ms 그대로)·스테이징 고아 fixture 정리 남음 — 보안 동작 변경 승인과 DB 삭제 승인 필요 | 실측 |
| `yeongnyangi-payment-validation-20260930.md` | active | 2026-09-30 | 수정 `048bdd359`·`09c5ecb2a`·`72ee4d30b`는 main 반영; 테스트 전용 카카오페이 채널 확인과 Android·iOS·카카오 인앱 실기기 결제 복귀 검증은 이력에 기록 없음 — PG 콘솔 확인과 실기기 필요 | 실측 |
| `2026-09-27-paid-delivery-reliability.md` | active | 2026-10-02 | 전달·복구 축은 `paid-llm-delivery-2026-11-29.md`·`paid-consultation-delivery-2026-12-03.md`(둘 다 done)가 대체·남은 것은 3단계 주문 상관·p50/p95·주문당 비용 계측(사용자 우선순위 결정 대기)과 5절 가격표시·청구 불일치 목록 재실측 | 추정 |
| `2026-10-11-paid-product-details-high-quality-continuation.md` | active | 2026-10-11 | 보류 11행 재대조 필요 — `openJuyukModal`은 `dfc5732030`로 무료 전환(제외), 생선 질문 4키는 `lib/fortune/chat-products.js:8`에 생겼으나 `content/product-details/catalog.json`에 없음; 차단 없음(제작·모바일 검수 세션 필요) | 실측 |
| `2026-10-18-honey-followups.md` | active | 2026-10-18 | P1-A·P1-B는 `d6eea625f3`로 완료; P2 남음 — 낡은 주석(`.github/workflows/paid-flow-gates.yml:320`·`worker/lib/paid-feature-registry.js:397`), `worker/routes/neo-operation-room.js:512` 금액 미대조(결제 승인 범위 확인), 찻집 토큰(사용자 결정) | 실측 |
| `competitiveness-roadmap-20260923.md` | active | 2026-09-24 | `docs/CURRENT_DEV_BASELINE.md:18`이 여전히 순서 정본으로 지정; S2·S5~S20 '대기' 표기가 09-24 이후 미갱신(S19 일부는 `85f8d7a8c6`로 해소) — 다음: 행별 재판정 후 유지·폐기 결정(소유자) | 실측 |
| `detail-sheet-copy-rewrite.md` | active | 2026-10-02 | 결제 결함 1·3·4는 해소(`f81feb15aa` 영속 해금 키 레지스트리 유도 · `13c9e8e871`), 결함 2 잔존 의심: `app/_lib/serviceSections.js:35` 회당 3,000~5,000원 vs `worker/lib/paid-feature-registry.js:260` 4구간 5,000 — 가격 표기 사용자 결정 대기 | 실측 |
| `home-perf-cwv-2026-09-07.md` | active | 2026-10-02 | `#iljuCard`가 아직 `display:none` 시작(`index.html:18433`)이라 CLS 구조 수정 미착수, `/points` 죽은 블록도 잔존(`app/points/PointsClient.tsx:4964`). 차단: RED 사전 보고 뒤 사용자 진행 승인·운영 승격 24시간 뒤 필드 재측정 | 실측 |
| `locale-service-optimization-2026-08-25.md` | active | 2026-10-02 | `app/_lib/moonlight-store-snapshot.ts:130`·`:142`·`:243`·`:258` 한국어 상점 요약 오류 문구 4개 그대로 — 다음: 4개 로케일화 후 animal-destiny 컴포넌트 카피 키 이전, 차단 없음(AI 지시 준수 실측만 과금 LLM 승인 필요) | 실측 |
| `locale-text-fit.md` | active | 2026-10-02 | 계측기·가드는 `c237b546b7`(#1511)로 main 반영됐으나 `index.html:24368` `normalizePaymentOverlayBody` 는 여전히 한글 정규식 판정 — 다음: i18n 키 동일성 판정으로 교체, 차단: 결제 셸이라 payment-freeze 절차·승인 | 실측 |
| `paid-resume-adjacent-defects-2026-09-07.md` | active | 2026-10-02 | ①음원 이용권 카드 정책·③인증 예열 이중·⑤dp deepRequired 는 소유자 결정 대기 · ④`cd_checkout_return_v1` 이중 기전이 `js/core/checkout-entry.js` 에 잔존 · PR #1740 머지 단계는 폐지된 절차 | 실측 |
| `payment-auth-p0-fixes.md` | active | 2026-10-02 | P0-4c 미반영(`app/_lib/auth-client.ts:422` `sessionStorage.clear()`) — PRIV-009(`b4ae3dbb97`) 로그아웃 정리와 충돌 여부 확인 후 수정 · 차단: withMongoRetry·P1-1/3/4·`[vars]` 는 소유자 결정 | 실측 |
| `pdf-and-consult-ux-plan.md` | active | 2026-10-02 | E5 는 반영(`app/components/PaidValueSection.tsx`) · 남은 것은 W4 PR-5 셸 사주 AI PDF(`js/saju-engine.js` 에 PDF 없음)·E6 섬 상담 카피·PDF 스테이징 실측 6건 · 차단: 카피 저작과 스테이징·실기기 확인 | 실측 |
| `pg-window-latency-2026-08-16.md` | active | 2026-10-02 | `scripts/report-pg-window-latency.mjs --days 30` 재측정 미실행 · `/points` preconnect 가 아직 `crossOrigin="anonymous"`(`app/points/PointsClient.tsx:3027`) · 차단: 운영 읽기 조회 승인 | 실측 |
| `premium-llm-chapter-upgrade-2026-11-08.md` | active | 2026-11-08 | 9~13단계(점성술·베다/나크샤트라·네오·작명·영냥이)와 F1~F22 미완(F1 "6부 28개" 문구가 `index.html` 에 잔존) — 이후 전달 개편(`cd8af59b57`·`e0efc72d74`) 기준 재조사 후 9단계 · 차단: push·배포는 소유자 요청 시 | 실측 |
| `saju-guardian-followups-2026-11-12.md` | active | 2026-11-12 | 1번은 `cecf52fd78`로 해결, 2번 `public/i18n/en.json:6332` "Permanently unlock for 10,000 KRW"(실가 3,000원) 등 11개 언어 CTA·4번 `app/saju-guardian/SajuGuardianClient.tsx:1192` transform-origin 잔존. 차단: 8번 NVIDIA 비밀값 삭제만 사용자 승인 | 실측 |
| `service-completion-2026-12-05.md` | in-progress | 2026-12-06 | 이 분류를 만든 세션의 문서 — Phase 0~7 진행 중(전달 재발 방지 `99a9f67890`·`e92a94d984` 는 워크트리 커밋), 남은 것은 Phase 마감·main 반영·워크트리 배수 · 차단: 운영 승격은 명시적 1회 요청 때만 | 실측 |
| `toss-music-download-2026-11-14.md` | in-progress | 2026-11-14 | 코드·모의 AIT 는 반영(`213c673090`·`be3976362f`), 남은 것은 곡별 콘솔 SKU·가격과 Android/iOS 실기기 저장·32MiB 초과 원본 검증(`docs/toss/launch-candidate-20261116.md`에 미해결로 기록). 차단: 토스 판매 활성화 승인·실기기 | 실측 |
| `yeongnyangi-ask-20260926.md` | active | 2026-10-02 | Phase 1~6 mock과 운영 승격(`625e9430b7`)까지 반영됨; 실 LLM 1회 평가와 외부 사주 전문가 20건 검수는 이력·문서에 실행 기록 없음 — 과금 LLM 1회 승인과 외부 검수자 섭외 필요 | 실측 |
| `2026-09-12-pass-quota-refund-followups.md` | active | 2026-10-02 | 대부분 끝남(`9822de5a6a` 자미·`0354cd91c7`/`85f8d7a8c6` 선차감 증빙 환불·`worker/lib/consultation-recovery-registry.js:62` 이하 등록)·남은 것은 `worker/routes/nakshatra-premium.js:309` 결정론 유료(무후르타·VVIP) 환급 배선 필요 여부 — 사용자 범위 결정 | 실측 |
| `2026-10-10-basic-fortune-llm-samples.md` | active | 2026-10-11 | 9개 중 8개 완료·남은 B1c 속마음 타로 실호출(부분당 1회)은 과금 LLM 1회 승인과 선행 문서 `2026-10-10-love-tarot-call-optimization.md` 종결 대기 | 추정 |
| `2026-10-10-love-tarot-call-optimization.md` | active | 2026-10-10 | 1~3은 `33e72b6850`·5는 `11eeab8552`·`d3c7931fdb`로 반영·남은 것은 4(비용 계획 보고서 JSON 재생성 보류)와 6(B1c 재실호출 1회 — 과금 LLM 승인 대기) | 실측 |
| `2026-10-10-saju-llm-services-result-review.md` | active | 2026-10-10 | NY1 신년운세 결함은 `49c9f17eca`·`250e58f719`로 수정됨·남은 것은 운명의 업·운명 찻집·반려동물 사주 등 미실행 서비스의 실호출 원문 전달 — 서비스마다 과금 LLM 1회 승인 필요 | 실측 |
| `app-vc43-pass-purchase-rebuild.md` | active | 2026-10-02 | 다음: Zero-Tap 재설치 자동 로그인 실기기 확인·`assetlinks.json` 필요 여부 결정(저장소에 파일 없음, 10-02 이후 관련 커밋 0건); 차단: 실기기·사용자 결정; 구매 실기기 검증은 `android-play-internal-2026-11-22.md`가 수행 | 실측 |
| `conversion-sharing-20260922.md` | active | 2026-10-02 | 다음: 로드맵 S8 정적 셸 결과 공유 묶음 — `js/share.js` 10-02 이후 해당 기능 커밋 없음, 운영 `ENABLE_RESULT_SHARE` 꺼짐(`worker/wrangler.toml:105`); 차단: 카카오 공유 키(U3) 결정; 순서 정본은 `competitiveness-roadmap-20260923.md` | 실측 |
| `fortune-chat-engine-unification-2026-10-01.md` | active | 2026-10-01 | next(운영 플래그 ON)는 완료(`worker/wrangler.toml:103` · `7ef0406532`), 남은 것은 은퇴 판단 5번 — 구 guardian 생성·대화 경로를 지울지 유지할지(11-27 `3e9b5c65f5`로 여전히 기능 추가 중) 사용자 결정과 별도 삭제 승인 | 실측 |
| `fortune-chat-question-2026-10-07.md` | active | 2026-10-07 | 서버 4등급 계약은 main(`eb9466be73`), 토스 이식(`4ce9da961a`)까지 됐으나 웹 `app/fortune-chat`은 fishId·questionDecision을 보내지 않고 원 UI WIP 워크트리는 사라짐 — 웹 4등급 질문 UI를 다시 만들지 사용자 결정 필요 | 실측 |
| `ga4-csp-purchase-followup-20261030.md` | active | 2026-10-30 | CSP는 반영됨(`68d680c931` fix(analytics): allow Google tag connections · `_headers`), 남은 것은 Tag Assistant 재확인 · 자연 발생 주문으로 구매 수신 대사 · 네이버 심사 승인 확인 — 외부 콘솔과 실주문 발생 대기(이후 기록 없음) | 실측 |
| `global-localization-2026-10-05.md` | active | 2026-10-05 | 10-06에 일부 개방(`82956d2c85` · `a619966d6a`)했으나 `worker/yeongnyangi/service.ts:176`이 koOnly 상담을 비한국어에서 여전히 거절 — 남은 한국어 전용 상담과 검증기 현지화, 차단 없음(우선순위) · `grand-remaster-completion-2026-12-04` 15단계와 겹침 | 실측 |
| `naver-seo-geo-2026-11-13.md` | in-progress | 2026-11-15 | 코드·운영 승격(`f8a4ec2afa`)·IndexNow 수정(`f03d8add03`)은 끝·후속 `naver-intent-seo-2026-11-22.md` 도 done — 남은 것: 네이버 서치어드바이저 수동 제출·검수 원장 입력(사용자 작업), 결제 변경 제안서 F3 승인 대기, LCP 후속 | 실측 |
| `pass-tier-normalizer-duplication.md` | active | 2026-10-02 | 정규화기 4벌 그대로(`profile-limits.js:560`·`billing-client.ts:3558`·`pass-verdict.js:245`·`pass-eligibility.ts:69`)이고 `scripts/verify-pass-tier-policy.mjs` 에 대조 검사 없음 — 입력 표 작성부터 · 차단 없음(위생) | 실측 |
| `trait-first-upgrade.md` | in-progress | 2026-11-22 | Phase 0~6 은 운영 반영(문서상 run 44958063343), 남은 것은 D+7(11-29) 운영 지표 재측정 — 기록 없음(기한 경과). `12f774ccb0`(12-06 읽기 전용 전달 재감사)이 일부 대체 가능. 차단: 운영 DB 읽기 전용 1회 승인 | 실측 |
| `yeoni-portone-audit-2026-11-30.md` | in-progress | 2026-11-30 | 판매 전 조건·제공 시간 계측은 12-03 판매 개시(`fd45ac15ac`, 당일 제공·외부 AI 없음)로 의미 상실; 격리 복원본에서 삭제·탈퇴·환급 반영 확인만 남음(`docs/yeoni-beauty/DATA_PRIVACY.md:48`) — 담당자의 Atlas 복원본 준비 필요 | 실측 |
| `pass-per-item-limit-field-triplication.md` | active | 2026-10-02 | `passLimit`·`freeLimit` 읽기 지점 잔존(`app/_lib/billing-client.ts:1174`·`app/points/PointsClient.tsx:1553`) — 전수 수집 후 읽기 차단과 가드 고정 · 차단 없음(위생 작업) · 스키마 제거는 운영 DB 승인 별건 | 실측 |

## 유효 — 그 밖 (42건)

| 파일 | 상태값 | updated | 다음 행동 · 차단 요인 | 실측/추정 |
| --- | --- | --- | --- | --- |
| `2026-10-11-destiny-flower-followups.md` | active | 2026-10-11 | 트랙 A·B는 `1ee04d93d2`로 반영·남은 트랙 C는 OG 카드에 hi·zh-CN 글리프 폰트 추가 — `worker/lib/og-card.js:132`가 여전히 Noto Sans KR만 로드·워커 크기 예산 확인 필요 | 실측 |
| `2026-11-04-dependency-security.md` | active | 2026-11-04 | mongoose는 `a86699f922`(12-04)로 9.11.4 완료; `package-lock.json`에 sharp 0.34.5·satori 0.15.2·proxy-addr 2.0.7 잔존, iOS 스토어 재배포 미실행; 차단: OG 렌더 회귀 검증·사용자 일정 | 실측 |
| `global-i18n-audit-remaining.md` | active | 2026-10-02 | next 미완: JSX 본문 한글 리터럴이 `app/sukuyo-compatibility-ai/SukuyoCompatibilityAiClient.tsx:906` 등 46줄 · `app/new-year-ai-consultation/NewYearAiClient.tsx:719` 등 17줄 남음, no-fallback 기준선 181 그대로 — 차단 없음(우선순위 결정), 문서의 PR 머지 절은 폐기된 흐름 | 실측 |
| `inp-round3-2026-08-16.md` | active | 2026-10-02 | '최근 이용'(`index.html:12552` `cd.fortuneRecent.v1`) 기록이 끊기는 단계를 3단계 프로브로 특정(§6-4) — 2026-10-02 이후 관련 커밋 없음. 차단: 없음(미착수), 필드 INP 재측정(§6-12)은 소유자 필드 데이터 필요 | 실측 |
| `kakao-share-viral-loop-2026-09-13.md` | active | 2026-10-02 | Phase 5 미착수 — `js/share-bridge.mjs` 없음·`kakao-share-key` 라우트 git grep 0건·`worker/wrangler.toml:105` ENABLE_RESULT_SHARE 비움. 차단: 사용자 U3 결정(A/B/C)과 새 공개 라우트 RED 승인, 운영 바인딩 128개 한도 | 실측 |
| `locale-sweep-2026-08-24.md` | active | 2026-10-02 | 대체 문서 없음(`global-localization-2026-10-05.md` 는 다른 축)·§7-E 결정 4건 미해소(`scripts/audit-tarot-prompt-maker-purchasers.mjs` 잔존) — 다음: §7-A `/naming-ai` 재측정 후 저작, 차단: 착수·웹소설 범위·유료 폴백 로케일화 사용자 결정 | 실측 |
| `mobile-fling-catch-arbiter.md` | active | 2026-10-02 | `js/inline/gesture-arbiter.js:43` 이 관성 캐치를 여전히 의도적으로 안 잡음(마지막 커밋 `8276c609ff` 2026-08-15) — 다음: CDP 스모크에 스크롤 단언 추가 후 fling-catch 신호 구현, 차단: 합성 스크롤 재현 불가(실기기 확인 필요) | 실측 |
| `seo-followups-20261029.md` | active | 2026-11-21 | A(서치어드바이저·GSC 재제출)는 사용자 작업, C1 `app/new-year-ai-consultation/page.tsx` '전문가 상담' 문자열 7건·C4 `lib/psychotest-catalog.ts:40` PCL-R 표기 잔존, T1·T2·E·F·I 미착수. 차단: 소유자 콘솔 제출·이름 결정 | 실측 |
| `worker-cpu-atlas-search-2026-09-08.md` | active | 2026-10-02 | 코드는 `66896fe9d4`로 main 반영(`worker/routes/insights.js:453` $search·폴백 없음)이나 인덱스 apply 기록이 이력에 없음 — 스테이징·운영 Atlas에서 `verify:insight-public-read-indexes` 확인 후 필요 시 `--apply`, DB 쓰기 승인 필요 | 실측 |
| `yeongnyangi-chapter-followups-20261005.md` | active | 2026-10-05 | 1~5번은 `2521ebc10`·`bdc69c62b`·`e34842876`·`9a7d52874`·`c3a1f662c`로 끝남; 6번 사주 엔진 의심(도충 상시 성립·비견에 일간 포함) 다명식 실측과 7번 테스트 부채는 미착수 — 외부 만세력 대조가 필요 | 실측 |
| `2026-09-28-insight-sharing-seo.md` | active | 2026-10-02 | `456ea72d68`는 운영 배포 SHA `453952ccf6`에 포함 확인·남은 것은 공유 링크 생성→수신→무료 시작 지표 집계와 실제 카카오톡·인스타 미리보기 확인(시간 경과 관측·실기기 필요) | 실측 |
| `2026-10-02-saju-rich-reading-followups.md` | active | 2026-10-03 | A1~A3·B2·B3·C1·D1·E1 완료 표기·남은 것은 C2(비한국어 로케일 풍부한 판 — i18n 대량이라 RED 가능)와 B1(iljuCard 상단 — `1acf132784`·`13e17091bd` 재디자인에 흡수됐는지 화면 확인 필요) | 실측 |
| `2026-10-10-result-text-leak-defects.md` | active | 2026-10-10 | 코드 수정 `7f1232ca17`·`9b0d383a48`·`15aed828f4`·`7d6dc7ad75`는 main에 있음·남은 것은 R9 인생의 책 재실호출 1회로 본문 출생값 0건 확인 — Gemini 지출 한도(429) 해소와 과금 호출 승인 재확인 필요 | 실측 |
| `2026-10-10-yeongnyangi-fusion-quality-defects.md` | active | 2026-10-11 | 단계 A·B·C 코드(`d361f09b68`·`171df2adea`·`a208bea08d`)는 main에 있음·남은 것은 MA·MO 재실호출 각 1회(약 $0.92 — 과금 LLM 승인 필요)와 fallback 로그 code별 집계 | 실측 |
| `2026-11-01-seo-architecture-rebuild.md` | active | 2026-11-09 | `b58fcf669` main 포함·묶음 ④는 운영 반영(`docs/handoff/naver-seo-geo-2026-11-13.md:79`); 남음 — ⑤ 운영 승인·최종 산출물 6종·7/28/90일 KPI 미측정(`docs/seo/SEO_STATE.json:199`); 차단: 승격 승인·시간 경과 측정 | 실측 |
| `2026-11-02-seo-post-promotion-followups.md` | active | 2026-11-02 | P1~P7 전부 미체크 — `app/insights/famous-saju/[slug]/page.tsx:910-916` 여전히 `JSON.stringify`, og `?v=aa88d371b4` 잔존(`app/tarot/prompt-maker/layout.tsx:45`); 차단 없음(P6 `/fusion-fortune`만 소유자 판단) | 실측 |
| `2026-11-03-yeongnyangi-aeo.md` | active | 2026-11-04 | Q17~Q24 재측정 시점(승격 28일 뒤·12-01 이후)이 도래했으나 `docs/seo/SEO_STATE.json`에 기준선 `yeongnyangiAeo20261103`만 있음; GA4 `ai_source` 측정기준 등록·Bing 로그인 조회는 소유자 작업 | 실측 |
| `android-talisman-ios-launch-2026-11-13.md` | active | 2026-11-13 | Android 1.0.59는 Play 제출 완료; iOS는 `0d9bffb97`로 1.0.59 준비만(`apps/mobile/ios/App/App.xcodeproj/project.pbxproj:334`) — 다음: Mac·Xcode Archive와 App Store Connect 업로드; 차단: Apple 계정 로그인·Mac 장비(소유자) | 실측 |
| `content-translation-2026-08-25.md` | active | 2026-10-02 | 3b(`loveCharacterStories.ts` 26,723자)·4(105,015자) 미착수 — `i18n/authored/`에 `loveSimulation-04.json` 없음, 10-02 이후 저작 커밋 0건; 차단 없음(직접 번역 분량 세션 필요) | 실측 |
| `desktop-perf-2026-08-16.md` | active | 2026-10-02 | 다음: §7-1 ① `cosmic-main.css` 렌더블로킹 분리 — `index.html:1919`에 동기 stylesheet 그대로, 10-02 이후 관련 커밋 0건; 차단 없음(`8fc05dd53` CLS 기각 재현 선행) | 실측 |
| `engine-hold-products-verified-provider-2026-11-07.md` | active | 2026-11-07 | 1단계 미착수: `worker/yeongnyangi/fortune/sukuyo/provider.ts:10`이 범위 밖 입력에 여전히 503을 던지고 `worker/lib/engine-rollout.js`에서 SUKUYO_IMD_NEW_ORDERS_V1이 꺼져 있다 — 기존 계산 fallback 구현 후 재활성(차단 없음 · 작업 대기, 운영 반영은 기승인) | 실측 |
| `home-cls-and-brand-seo-2026-08-29.md` | active | 2026-10-02 | 브랜드 SEO 축은 반영됨(`index.html:539` application-name·`:971` title 접미사). 남은 CLS 5건은 수정 커밋 없음 — CF Web Analytics 필드 재측정 뒤 `home-perf-cwv-2026-09-07`로 이관. 차단: 운영 필드 데이터(소유자 대시보드) | 실측 |
| `home-existing-assets-reassembly.md` | active | 2026-10-02 | `/ggulggul/` 홈 360·390·1280px·DPR 1·2 냉시작 이미지 전송량 기준선 측정(기준선 기록 커밋 없음 — `f4afd98fe7`는 개별 이미지 크기 조정뿐). 차단: 스테이징 측정 실행·로드맵 S10 대기(`mobile-home-perf`와 같은 기준선 묶음) | 실측 |
| `home-lcp-inp-2026-08-28.md` | active | 2026-10-02 | `activateNavItem`(`index.html:13602`) 2회 실행 비용을 `perf:recalc-origin --url=/ggulggul/`로 측정. 차단: 로드맵 S11이 S10(속도 기준선) 대기 상태(`competitiveness-roadmap-20260923.md:85`), 측정 실행 필요 | 실측 |
| `kakao-crm-20260928.md` | active | 2026-10-02 | 카카오 비즈니스 plusfriends 권한·고객관리 API 정책 심사 뒤 시크릿을 `--only-key`로 반영하고 첫 정기 발송 승인(관계 플래그 기본 비활성 `config/env.contract.json:2543`). 차단: 외부 심사(사용자 작업)·시크릿 반영 승인·유료 발송 승인 | 실측 |
| `llm-prompt-json-slicing.md` | blocked | 2026-10-02 | 사주는 캐싱(#659)으로 대상 제외·나머지는 `worker/routes/astrology-ai.js:1066`·`worker/routes/new-year-ai.js:1788` 전량 JSON 덤프 그대로 — 다음: vedic·astrology·신년 프롬프트 크기 실측, 차단: 계속할지 사용자 결정 | 실측 |
| `mobile-feature-sweep.md` | active | 2026-10-02 | 순회·수정은 끝났으나 09-06 스캐너 수정 이전 수치는 미검증이고 10-02 이후 `scripts/measure-mobile-routes.mjs` 커밋 없음 — 다음: 루트 정적 셸 재측정(로컬 빌드 필요), 차단: 가드 CI 이식은 사용자 지시 필요 | 실측 |
| `mobile-home-perf.md` | active | 2026-10-02 | 인라인 CSS 외부화는 `fe4eb3b748`(#1788)로 반영됐으나 로드맵 S10 기준선은 `대기`(`docs/handoff/competitiveness-roadmap-20260923.md:84`) — 다음: `/ggulggul/` 재측정, 차단: N3(매칭 규칙·요소 축소) 위험 합의는 사용자 결정 | 실측 |
| `mongo-m10-phase2-2026-09-06.md` | active | 2026-10-02 | `worker/routes/insights.js` 에 `withMongoRetry` 0건(`:458` connectDb 뒤 무재시도)·`scripts/migrations/20260906-reconcile-index-drift.mjs:113` TTL 예외 없음 — 다음: 두 곳 수정, 차단: TTL 감소 확인·After 실측은 운영 DB 조회 승인 | 실측 |
| `paid-media-brand-50k-20261029.md` | active | 2026-10-29 | 네이버 비즈채널·소재 심사 결과와 캠페인 상태 확인 후 일정 재설정(설정 기간 10/29~11/07 경과) · 차단: 외부 심사와 소유자의 광고 ON 결정 · 10-29 이후 저장소 기록 없음 | 추정 |
| `prompt-hub-computed-facts.md` | active | 2026-10-02 | 수비학·육효 빌더와 가드 규칙 (ii)·(iii) 미착수 — `app/fortune/prompt-hub/`에 `numerology-prompt-facts.ts`·`yukhyo-prompt-facts.ts` 없음, `comprehensive-prompt-facts.ts:40`에 numerology 가 비산출 표에 잔존. 차단 없음(육효 동전면 규칙만 사용자 확인) | 실측 |
| `result-ui-account-release-2026-11-23.md` | in-progress | 2026-11-23 | 웹은 운영 반영(`6e951894a6`), Google Play 프로덕션 업로드·심사 제출만 남음. 내부 테스트가 코드 63을 먼저 사용(`android-play-result-resume-2026-11-23.md`)해 운영 후보는 새 코드로 재빌드 필요. 차단: 버전 순서 사용자 답·Play 심사 | 실측 |
| `ziwei-chart-customer-copy-2026-09-05.md` | active | 2026-10-02 | #1590은 `5110d7dd66`로 머지, 이후 `bcd8e9eaba`가 구역 바를 topbar로 교체(가드 4는 `.github/workflows/pr-ci.yml:469`에서 가동); `/ziwei/chart` 375px 결과 화면 실측(칩 탭·2줄 궁 잘림·뒤 비침)은 미실시 — 폼 제출이 필요한 실화면 확인 | 실측 |
| `ziwei-deep-adjacent-defects-2026-09-06.md` | active | 2026-10-02 | 1번 필러는 `bcd8e9eaba`로 제거(캐시 v4 `app/_lib/ziwei-deep-runtime.ts:5`); 2번 `transformationTypeToLabel` 화기 폴백 그대로(`app/_lib/ziwei-advanced-normalization.ts:221`) — 바로 수정 가능, 3번 밝기 가드 19건 실패·미배선은 정본 사용자 결정 대기 | 실측 |
| `2026-11-04-storage-and-code-cleanup.md` | active | 2026-11-04 | 남은 1·3·4·6(C 드라이브 항목·워크트리 4개·보관물·미참조 스크립트 118개 삭제)은 사용자 선택 대기; 디스크 상태는 읽기 전용이라 미확인, 이후 `a98718bad2`만 일부 스크립트 삭제 | 추정 |
| `운기 다이어리 앱.md` | active | 2026-10-02 | 계획 PR-A~K는 `d97dc2eb4`(PR-K)까지 전부 main 반영, `/diary`는 이후 `66aa7c5146` 등으로 계속 개편됨; 남은 건 후속 백로그(반복 규칙·퀵캡처 할 일·관계 오버레이) 중 1건 선정 — 사용자 결정 대기, PR별 목업 승인 항목은 폐지된 절차 | 실측 |
| `app-optimization-remaining-2026-09-02.md` | active | 2026-09-03 | 유일한 코드 레버 N3는 `fe4eb3b748`(#1788)로 완료, vc41 릴리스는 후속 빌드로 대체; 남은 것은 실기기 IME·OS 다크 플래시 확인 1건뿐(실기기 필요) | 실측 |
| `llm-optimization-leftovers.md` | active | 2026-10-02 | 남은 F: `worker/lib/palm-vision.js`·`worker/routes/animal-totem.js` LLM 캐시 미배선(git grep 0건) — 운영 로그로 적중률을 잰 뒤 배선 여부 결정. 차단: 운영 tail 로그 측정(실 트래픽), 손금 capTokens는 `2026-10-02-palm-reading-logic-and-token-cap.md`로 이관 | 실측 |
| `mobile-fortune-modals-css.md` | active | 2026-10-02 | 본 작업은 `f677338232`·`861dbd68b2` 로 반영·잔여 `.tc-question-inp`(`styles/fortune-ui.css:13359`)에 말줄임 처리 없음 — 다음: 플레이스홀더 잘림 수정 후 크리티컬 CSS 재생성, 차단 없음(유료 게이트 버튼 크기는 결제 절차로 별도) | 실측 |
| `pr-ci-optimization-2026-09-06.md` | active | 2026-10-02 | split-dist 는 `3c6e3b594e`(11-04)로 축소·cron 트리거는 11-21 제거·PR 캐시 실측은 폐기 — 남은 것은 `check:critical`/`deploy:critical` 중복(`package.json:514`·`:517`) 통합과 paths 가드 추가 여부 · 차단: 소유자 결정 | 실측 |
| `repo-cleanup-2026-09-12.md` | active | 2026-10-02 | `public/i18n/*/loveSimulationScenes.json` 12개 그대로(동일 사본 8개 미삭제, en 폴백 규약 선행 필요), 6번 `app/_lib/fortune/ganjiGuardianSprite.ts:102` 레포에 없는 자산 참조 잔존. 7번(머지된 브랜치 정리)은 PR 폐지로 무효. 차단: ai-locale shadow 원장은 사용자 결정 | 실측 |
| `service-exposure-audit-2026-08-24.md` | active | 2026-10-02 | 남은 3건 중 §3은 `app/components/LocaleFooterHub.jsx`에 환불 섹션이 없어 해소, §5-2는 `952a762085`(10-18)로 별칭 파일 갱신돼 해소. §5-4 `geomancy-oracle-v4.html` 인라인 스크립트만 빌드 로그로 확인하면 닫힘. 차단 없음 | 실측 |

## 무효 (26건)

이후 결정이나 문서가 대체했거나, 남은 단계가 2026-09-12 에 폐지된 브랜치·PR 절차뿐이다.

| 파일 | 상태값 | updated | 판정 근거 · 대체 문서 | 실측/추정 |
| --- | --- | --- | --- | --- |
| `2026-09-11-staging-misc-collection-empty-and-myeongri-tarot-image.md` | active | 2026-10-02 | 문제1은 `5760c31092`(기타 운세 컬렉션 이동)로 해결·문제2 대상 화면은 `4ff37b8d4b`·`e178bee442`(11-21 /tarot/mingri/ 재구축)와 `a1d38dafa9`(홈 재구축)로 교체됨 — 이미지 404 실측은 미수행 | 추정 |
| `2026-09-15-remaining-ui-i18n-marketing.md` | active | 2026-10-02 | 소설 번역은 `6c06210038`(11-09 네 언어 번역 게시 복구)로 끝남·UI 실화면 검수는 `grand-remaster-completion-2026-12-04.md`(진행 중) 전면 검수가 대체·마케팅 검수는 자동 재개 금지인 이력 항목 | 추정 |
| `2026-10-03-library-profile-level-ui.md` | active | 2026-10-03 | 계획만 요청한 문서·같은 날 `2026-10-03-my-moon-garden.md`(`09e4241359` 프로필·레벨 구현)와 10-06 보관함 분리 결정(`docs/context/library-preservation.md`·`a7513f5f93`)이 대체 — 계획 보고서 산출 기록은 없음 | 추정 |
| `2026-10-07-local-main-parity-after-yeongnyangi.md` | active | 2026-10-07 | 10-07 시점 공유 체크아웃과 origin/main 차이 진단용(사용자 보류)·기준 `d05aec7d65`는 운영 배포 SHA `453952ccf6`에 포함·두 달간 main 직접 커밋이 누적돼 대상 상태가 소멸 — 공유 체크아웃은 미열람 | 추정 |
| `2026-11-07-astra-handoff.md` | active | 2026-11-08 | 토스 출시 흐름은 후속 `toss-full-parity-2026-11-22.md`(done)·`toss-console-release-2026-11-22.md`(done)·`toss-bundle-repair-2026-11-30.md`(done, 운영 배포·신규 판매 비활성 유지)로 대체됨 | 추정 |
| `business-refactor.md` | active | 2026-10-02 | v3 이용권 전제가 v4 Play 개방(`eea3819440`)·v5(`e0e4fb0059`)로 대체됨; 남은 실비용 관찰(U5)은 `2026-11-04-pass-flat-pricing-release.md`의 '실제 생성 비용 측정 전' 항목과 중복 | 실측 |
| `daily-home-20261104.md` | blocked | 2026-11-05 | 문서 스스로 과거 경과 기록이라 선언하고 `daily-home-claude-20261105.md`로 대체; 구현 커밋 `f3ad4819e3`는 main에 있음 | 실측 |
| `expert-consulting-premium-ux-2026-09-08.md` | active | 2026-10-02 | 공통 프레임은 main에 있음(`app/components/expert-consulting/ExpertConsultationFrame.tsx`), 실측 대상 화면은 `591c651138`(11-24 일러스트 상담실) 등으로 교체됨 — 남은 12화면 폭별 실측은 `grand-remaster-completion-2026-12-04` 8단계가 대체 | 추정 |
| `fortune-consultation-ux.md` | active | 2026-10-02 | 유일한 남은 일(iPhone 실기기 점검)의 점검표 `chrome-iphone-review.md`가 `098a4ab527`로, 진입 검증기가 `1ffce8b0ba`로 삭제됐고 화면은 `5ab5023ec5`로 개편됨 — 실기기 확인은 `grand-remaster-completion-2026-12-04` 8·18단계가 대체 | 실측 |
| `global-css-render-blocking-2026-09-17.md` | active | 2026-10-02 | 남은 선택지(ko.json 요청 제거 조사)는 `competitiveness-roadmap-20260923` S11 행(85·198줄)이 흡수했고 ko 사전 건너뜀은 `c8fec77866`(perf(i18n): reuse authored Korean copy)로 일부 반영, 나머지 수단은 문서 스스로 기각·보류 | 실측 |
| `home-ia-world-page-2026-09-06.md` | active | 2026-10-02 | `/world/`는 `401508f4c8`로 출시, 남은 Phase 4·5는 옛 홈 전제 — `f5eb54c0c6`(2026-10-16 루트 홈 재설계)·`70dac04983`(브랜드 단일 출처 `lib/brand/brand-facts.mjs`)가 대체. 보고만 된 잔재 `index.html:14084` '다음 갱신 전까지' 이용권 문구는 별도 확인 필요 | 실측 |
| `llm-consultation-length-headroom-2026-09-25.md` | active | 2026-10-02 | 남은 세션 3·4(라우트별 목표 상향)는 이후 결정이 대체 — `36efa36b30`(10-30 유료 상담 전반 분량 실패 경로 제거)·`ddd1644815`(11-05 5천 원 상담 12,000자 재조정)·`premium-llm-chapter-upgrade-2026-11-08.md`(상품별 분량 정본) | 실측 |
| `monetization-free-paid-boundary.md` | active | 2026-10-02 | 무료 축소(Tier A·B 신규 잠금) 계획은 `docs/context/payment-gating.md:13` 2026-11-11 계산형 무료화와 `dfc5732030` feat(payment): free the remaining 22 non-LLM readings 로 뒤집힘·신규 키와 `worker/lib/free-quota.js` 부재 | 실측 |
| `og-share-cache-refresh-2026-10-03.md` | active | 2026-10-03 | 공유 카드가 `aff6cbe589`(10-10)·`b1aec3eed9`(10-13)로 다시 렌더돼 1단계 기대값(`?v=c0dc91b4a3`)이 깨졌고 코드 작업은 없음 · 카카오·페북 캐시는 2개월 경과로 자연 만료(만료는 추정) | 실측 |
| `paid-llm-service-delivery-20260916.md` | active | 2026-10-02 | 행별 mock A~F(33행 이후) 방식은 38종 계약 가드 `scripts/verify-paid-llm-delivery-contract.mjs` 와 done 문서 `paid-llm-delivery-2026-11-29`·`payment-generation-mock-audit-2026-11-30` 으로 대체됨 | 실측 |
| `pass-tier-price-cap-leak.md` | active | 2026-10-02 | `docs/handoff/fortune-tea-pass-billing-holes-20261016.md:236` 이 같은 제보를 운영 실측해 정상 차감으로 판정했고 `be008c6a91`(10-16) settle pass access with a real deduction 이 무차감 개방과 라이선스 건당 상한 누락을 막음 | 실측 |
| `payment-stabilization.md` | active | 2026-10-02 | `next` 의 `scripts/payment-inventory.mjs` 가 HEAD 에 없고(`60d7c42c28` 에서 삭제) 전수 검토는 done 문서 `payment-generation-mock-audit-2026-11-30`(`scripts/lib/paid-delivery-inventory.mjs` 175행)로 대체 · 잔여는 폐지된 PR 브랜치 단계 | 실측 |
| `signup-result-gate-2026-09-29.md` | active | 2026-10-02 | 로그인 게이트 자체가 `4baa6bdbb6`(11-21 W2 비회원 무료 결과)로 꺼짐 — `js/saju-engine.js:4429` FREE_RESULT_GUEST_ENABLED = true. 구현 `932a22824`는 운영 SHA 에 포함돼 있었음 | 실측 |
| `support-center-s9-2026-11-28.md` | in-progress | 2026-11-28 | 남은 단계 2(미전달 6건 dry-run·복구)는 2026-12-06 사용자 결정으로 종결 — `28336d6208` docs(operations): close the six undelivered leads…, 재발 방지는 `service-completion-2026-12-05.md`로 이관. 멈춘 4건의 개별 처리 기록은 미확인 | 실측 |
| `toss-launch-completion-2026-11-14.md` | in-progress | 2026-11-14 | `toss-full-parity-2026-11-22.md`(done, 원장 116행·Linux AIT·QR22)가 대체 — 남았던 시너스트리·베다 Prashna 는 `apps/toss/src/AstroSynastry.tsx`·`apps/toss/src/VedicPrashna.tsx`로 존재 | 실측 |
| `toss-private-extended-native-2026-11-14.md` | in-progress | 2026-11-14 | `toss-full-parity-2026-11-22.md`(done)가 대체 — private AIT 빌드·검증은 Linux 일반·모의 AIT run 45068746945·QR22 로 수행됐고 이후 `toss-bundle-repair-2026-11-30.md`도 done. 항목별 코드 대조는 하지 않음 | 추정 |
| `toss-release-20261103.md` | active | 2026-11-04 | 이후 `toss-paid-launch-2026-11-13.md`(결제·SKU), `toss-full-parity-2026-11-22.md`(미이식 서비스 전체 이식, done), `docs/toss/launch-candidate-20261116.md`(콘솔 제출)가 대체 | 추정 |
| `toss-remaining-audit-animal-2026-11-14.md` | in-progress | 2026-11-14 | AnimalDestiny 이식은 `apps/toss/src/AnimalDestiny.tsx`·`apps/toss/test/animal-destiny.test.mjs`로 존재, 남은 실제 AIT 검증·전달은 `toss-full-parity-2026-11-22.md`(done)가 대체 | 실측 |
| `wordpress-ga4-measurement.md` | active | 2026-10-21 | 관리자 길드·단건 구매 추적은 `248c78801be8` 운영 반영, 동의 UI는 `f2618bbc61` main 반영; 남은 원장 대조는 `ga4-csp-purchase-followup-20261030.md`, 원고 공개는 `organic-marketing-wordpress-20261104.md`가 이어받음(분리 브랜치 단계는 폐지) | 실측 |
| `yeongnyangi-seo-conversion-20260926.md` | active | 2026-10-02 | 1번은 `ee8e0a283`로 반영; 2~5번(운영 export·GA4 연결·관측)은 `docs/strategy/conversion-sessions-2026-10-07.md`(S00 기준선 done)와 `ga4-csp-purchase-followup-20261030.md`로 이관, 주문 관측은 `83622ef199` | 추정 |
| `yeongnyangi-service-packs-2026-09-30.md` | active | 2026-09-30 | 생선 세트 이용권은 `9ea0c8c1e7`(feat(yeongnyangi): stop selling fish service packs)로 판매 종료 — `worker/payments/service-pack-policy.js:58` 판매 목록 빈 배열, 꿀단지 통합(`docs/context/payment-gating.md:23`); 보유분 권리는 유지 | 실측 |

## frontmatter 위생 (고치지 않고 기록만)

- frontmatter 가 없는 문서는 0건이고 `status`·`updated`·`next` 누락도 없다.
- 열린 상태를 가리키는 값이 셋이다: `active` 136 · `blocked` 12 · `in-progress` 13. `scripts/verify-handoff-contract.mjs:33` 은 넷(`in-progress`·`active`·`blocked`·`done`)을 모두 받지만 템플릿과 전역 지침은 `in-progress`·`done` 만 적는다. `active` 와 `in-progress` 는 같은 뜻으로 섞여 있다.
- 본문에 frontmatter 와 다른 상태 줄이 따로 있다: `fortune-chat-question-2026-10-07.md`(본문 `status: in_progress`), `organic-acquisition-20261110.md`(본문 `status: release-in-progress`). 검증기는 frontmatter 만 본다.
- `blocked` 인데 실제로는 끝난 문서: `android-size-widget-2026-11-07.md`·`daily-webtoon-release-2026-11-08.md`(두 문서의 `next` 가 글자까지 같다), `per-use-enforce-stage2-2026-09-13.md`, `2026-10-03-ggulggul-home-release.md`, `organic-marketing-wordpress-20261104.md`. `daily-home-20261104.md` 는 `next` 가 스스로 과거 기록이라 적으면서 `blocked` 다.
- `next` 가 현재와 어긋난 문서: `2026-10-02-palm-reading-logic-and-token-cap.md`(본문은 전부 체크, `next` 는 착수 전 문구), `fortune-chat-engine-unification-2026-10-01.md`(운영 플래그 ON 은 이미 됨), `yeoni-portone-audit-2026-11-30.md`("판매 대기 유지"인데 `fd45ac15ac` 로 12-03 판매 개시), `payment-stabilization.md`(삭제된 `scripts/payment-inventory.mjs` 를 가리킴), `yeongnyangi-chapter-followups-20261005.md`(삭제된 문서를 가리킴), `paid-return-view-2026-11-05.md`(수정 3건이 운영에 있는데 체크박스는 전부 비어 있음).
- `updated` 가 본문 편집보다 낡은 문서: `competitiveness-roadmap-20260923.md`(`docs/CURRENT_DEV_BASELINE.md` 가 순서 정본으로 지정한 문서인데 09-24 이후 행 상태 미갱신), `app-optimization-remaining-2026-09-02.md`, `llm-duplicate-cost-audit-2026-09-30.md`. `updated: 2026-10-02` 인 문서 대부분은 일괄 재판정 커밋 `4e5a5aac25` 가 붙인 날짜다.
- 규격 밖 필드: `implementationStatus`(`fortune-chat-engine-unification-2026-10-01.md`·`yeongnyangi-service-packs-2026-09-30.md`), `updated_note`, `deferred_by_user`·`owner`·`priority`, `created`·`owner`, 매우 긴 `previous_next`(`paid-llm-service-delivery-20260916.md`).
- 본문에 폐지된 PR·브랜치 머지 단계가 남은 문서가 여럿이다(예: `home-cls-and-brand-seo-2026-08-29.md`·`home-perf-cwv-2026-09-07.md`·`llm-optimization-leftovers.md`·`locale-text-fit.md`·`mobile-fling-catch-arbiter.md`·`paid-resume-adjacent-defects-2026-09-07.md`).
- `home-finder-disclosure-music-2026-09-11.md`·`kakao-crm-20260928.md` 는 "첫 행동·지금 상태·단계" 절이 없다. 분류 대상 중 파일명에 날짜가 없는 문서가 30건이고 날짜 표기도 `YYYY-MM-DD` 와 `YYYYMMDD` 가 섞여 있다.

## 방법

- 대상 목록은 frontmatter 를 기계로 읽어 만들었고(161건), 문서 8묶음을 나눠 각각 문서의 남은 항목 → `git log --grep`·`-S`·`git grep`·해당 `path:line` 순으로 대조했다. 결제 축 상위 항목 5건(`worker/routes/billing.js:2500`·`worker/routes/fortune.js:3256`·`app/palm-reading/PalmDestinyMain.tsx:268`·`lib/payment/pass-policy.js:11`·`lib/toss-release.mjs:3`)은 한 번 더 직접 읽었다.
- 끝남은 남은 항목 전부에 커밋이나 코드 위치 근거가 있을 때만 썼다. 일부만 끝났으면 유효로 두고 남은 항목을 적었다.
- 읽기 전용이다. 운영·스테이징·외부 서비스는 조회하지 않았고 테스트와 과금 LLM 호출도 하지 않았다.
