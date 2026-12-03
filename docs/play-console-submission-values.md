# Play Console 제출값 모음

> 앱 출시 시 Play Console·Google Cloud·Cloudflare에 입력할 값 전부.
> 구현·정책 배경은 [play-billing-app.md](play-billing-app.md) 참고.
>
> ⚠️ **비밀값(키스토어 비밀번호·서비스 계정 JSON·RTDN 토큰)은 이 문서에 적지 않는다.** 어디서 발급해 어디에 넣는지만 적는다.

---

## 1. 앱 정보 (Play Console → 앱 설정)

| 항목 | 값 | 출처 |
|---|---|---|
| 패키지명 (applicationId) | `com.codedestiny.app` | `apps/mobile/android/app/build.gradle:68` — **변경 불가** |
| 앱 표시 이름 기본값 | 꿀꿀운세 | `apps/mobile/capacitor.config.ts`의 appName. 스토어 등록정보의 노출명은 콘솔에서 확인한다. |
| versionCode | Play Console 전체 트랙·초안의 기존 코드보다 큰 값으로 `CODE_DESTINY_ANDROID_VERSION_CODE` 지정 | 릴리스 빌드는 1~2100000000 범위의 정수가 필요하다. 개발 빌드 기본값은 1이다. |
| versionName | 출시할 표시 버전을 `CODE_DESTINY_ANDROID_VERSION_NAME`으로 지정 | 릴리스 빌드 필수. 개발 빌드 기본값은 `1.0`이다. |
| minSdkVersion | `24` (Android 7.0) | `apps/mobile/android/variables.gradle` |
| targetSdkVersion | `36` | 동일 — Play 최신 요구 충족 |
| compileSdkVersion | `36` | 동일 |
| 앱 카테고리 | 라이프스타일 (또는 엔터테인먼트) | 심사 시 선택 |
| 앱/게임 구분 | 앱 | |
| 무료/유료 | 무료 (인앱 상품 있음) | |

**선언되는 권한** (매니페스트 병합 결과 실측)
- `android.permission.INTERNET`
- `android.permission.ACCESS_NETWORK_STATE`
- `com.android.vending.BILLING` ← Billing Library가 자동 병합. 수동 추가 불필요
- `com.codedestiny.app.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` ← AndroidX 자동

**딥링크 스킴**: `com.codedestiny.app://auth` (소셜 로그인 콜백). App Links/assetlinks.json 불필요.

---

## 2. 인앱 상품 17개 (Play Console → 수익 창출 → 인앱 상품)

**전부 유형 = 인앱 상품(one-time).** 이용권도 자동갱신이 없어 정기 결제(subs)가 **아니다**.
**상품 ID는 등록 후 변경 불가** — 아래 그대로 입력할 것.

코드 가격표에는 콘텐츠 티어 11개와 이전 세대를 포함한 이용권 SKU 16개가 있다. 실제 등록 여부는 Play Console에서 확인한다. 이번 등록 대상은 사주 묶음 티어 19와 아래 v5 이용권 3종이다.

소모성/비소모성은 Play Console에서 고르는 항목이 아니다. 앱이 `consume()` 호출 여부로 결정한다(회당 결제만 소비).

### 2-1. 콘텐츠 티어 13개 — **단건 결제**의 가격대 그릇

> **새로운 재화가 아니다.** 이 서비스의 결제 수단은 **이용권 / 단건 결제 / 월정석** 셋뿐이고,
> 이 상품들은 그중 **단건 결제**를 Play에서 받기 위한 가격대별 그릇이다. "열람권" 같은 4번째
> 상품 개념은 만들지 않는다.
>
> 앱 게이팅도 웹과 같다: **이용권이 커버하면 결제창 없이 무료 통과** → 미커버 시에만 결제창에
> **단건 결제(이 SKU)와 월정석이 동등하게** 뜬다.

> 🔴 **2026-08-29 — 앱가를 웹가와 같은 값으로 내렸다**(사용자 확정). 아래 가격·이름이 새 값이다.
> Play Console 쪽 인하는 사용자가 2026-08-29 에 먼저 완료했다(작업표:
> [pricing/PLAY_CONSOLE_PRICE_UPDATE_2026-08-29.md](pricing/PLAY_CONSOLE_PRICE_UPDATE_2026-08-29.md)).
> 🔴 다시 올릴 때도 **Play 먼저, 코드 나중** — 반대 순서면 그 사이가 "표시가 < 청구가" 위반 구간이다.

| 상품 ID | 가격(KRW) | 이름 (≤55자) | 설명 (≤200자) |
|---|---|---|---|
| `cd_content_tier_01` | `3000` | 운세 콘텐츠 3,000원 | 선택하신 운세·타로·사주 기능 1건의 단건 결제입니다. 이용권으로 열리는 기능은 결제 없이 이용됩니다. |
| `cd_content_tier_02` | `5000` | 운세 콘텐츠 5,000원 | 선택하신 운세·타로·관상 기능 1건의 단건 결제입니다. 이용권으로 열리는 기능은 결제 없이 이용됩니다. |
| `cd_content_tier_06` | `10000` | 운세 콘텐츠 10,000원 | 선택하신 운세·상담 기능 1건의 단건 결제입니다. 이용권으로 열리는 기능은 결제 없이 이용됩니다. |
| `cd_content_tier_09` | `20000` | 운세 콘텐츠 20,000원 | 선택하신 궁합·심화 상담 1건의 단건 결제입니다. 이용권으로 열리는 기능은 결제 없이 이용됩니다. |
| `cd_content_tier_10` | `30000` | AI 상담 30,000원 | 선택하신 AI 운세 상담 1건의 단건 결제입니다. 이용권으로 열리는 기능은 결제 없이 이용됩니다. |
| `cd_content_tier_14` | `7000` | 운세 콘텐츠 7,000원 | 선택하신 심화 운세 기능 1건의 단건 결제입니다. 이용권으로 열리는 기능은 결제 없이 이용됩니다. |
| `cd_content_tier_15` | `1000` | 운세 콘텐츠 1,000원 | 선택하신 운세 콘텐츠 또는 프로필 카드 관리 1건의 단건 결제입니다. 이용권으로 열리는 기능은 결제 없이 이용됩니다. |
| `cd_content_tier_16` | `15000` | 운세 콘텐츠 15,000원 | 선택하신 심화 운세 기능 1건의 단건 결제입니다. 이용권으로 열리는 기능은 결제 없이 이용됩니다. |
| `cd_content_tier_17` | `50000` | AI 상담 50,000원 | 선택하신 AI 운세 상담 1건의 단건 결제입니다. 이용권으로 열리는 기능은 결제 없이 이용됩니다. |
| `cd_content_tier_18` | `70000` | AI 상담 70,000원 | 선택하신 AI 운세 상담 1건의 단건 결제입니다. 이용권으로 열리는 기능은 결제 없이 이용됩니다. |
| `cd_content_tier_19` | `29000` | 운세 콘텐츠 29,000원 | 선택하신 사주 전체 풀이 평생 소장 1건의 단건 결제입니다. 저장한 프로필의 출생 정보 단위로 적용됩니다. |

> **2026-08-12 가격 티어 정비로 6개 SKU(`tier_03`·`04`·`05`·`07`·`08`·`12`)가 판매 중단됐다.**
> 대응하는 코인가가 레지스트리에서 사라졌기 때문이며, 남은 SKU의 **가격은 한 건도 바뀌지 않았다.**
> 비활성화 절차와 기존 구매자 영향은 [docs/pricing/PLAY_CONSOLE_TASKS.md](pricing/PLAY_CONSOLE_TASKS.md) 참고.
> 🔴 폐기한 productId 는 **재사용 금지** — Play 는 상품 ID 를 영구 점유한다.
>
> **2026-08-27 — `cd_content_tier_14`(₩7,000 / 70코인) 1개가 새로 필요했고, 2026-09-01 Play Console 등록을 마쳤다**(사용자 확인).
> 타로 오라클 상담을 카드 수 구간 4단계로 나누며 웹 ₩7,000 가격 포인트가 생겼다.
> 같은 코인가를 쓰던 `cd_content_tier_04` 는 폐기된 ID 라 되살리지 않고 새 번호를 썼다.
> 등록 절차는 [docs/pricing/PLAY_CONSOLE_TASKS.md](pricing/PLAY_CONSOLE_TASKS.md) 3절.
>
> 🔴 **2026-09-01 — `cd_content_tier_11`(₩39,000)·`cd_content_tier_13`(₩70,000) 2개를 폐기했다.**
> 이 둘은 "전체 해금형 번들" 5종(`unlock.all_paid_saju` · `premium_astrology` · `premium_sukuyo` ·
> `premium_veda` · `premium_naming`) 전용 가격 그릇이었는데, **그 5종을 결제로 여는 화면이 하나도 없었다**
> (2026-09-01 전수 `git grep` — 클라이언트에서 이 featureKey 로 결제를 시작하는 지점 0건, `allPaidSaju` 는
> 보유자 별칭 표에만 존재). 레지스트리에서 5종을 지우면서 두 티어도 함께 지웠다.
> Play Console 쪽 처리(판매 중단, 삭제 금지)는 [docs/pricing/PLAY_CONSOLE_TASKS.md](pricing/PLAY_CONSOLE_TASKS.md) 1절.

**각 티어가 실제로 커버하는 기능** (레지스트리 실측 — 참고용, Play Console 입력 불필요)

집계 기준(2026-10-12): `worker/lib/paid-feature-registry.js`의 `FEATURE_KEY_PRICE_TABLE`과 `UNLOCK_PRODUCT_BY_FEATURE_KEY` 합집합 182개 키를 `worker/lib/app-store-pricing.js`의 `isAppFreeFeature` → `resolveAppContentTier` 순서로 분류했다. 앱 무료 0개, 티어 미배정 0개.

| 상품 ID | 웹가 | 앱가 | 대상 기능 수 | 대표 기능 |
|---|---|---|---|---|
| `cd_content_tier_01` | 3,000 | 3,000 | 17 | daily-fortune-reading, royal-tea-oracle, ifa-oracle, stonehenge-runes-* |
| `cd_content_tier_02` | 5,000 | 5,000 | 74 | astro_basic_deep_pack, animal-totem-basic·deep, compat-ziwei-compatibility, physiognomy-* |
| `cd_content_tier_14` | 7,000 | 7,000 | 14 | destiny-compass-*, human-design-report, love-code, saju-guardian-unlock |
| `cd_content_tier_06` | 10,000 | 10,000 | 35 | fortune-tea-house-*-consultation 5종, tarot-year-fortune, cosmic-soul-meditation, life-book-ai-consultation, 영냥이 연어 |
| `cd_content_tier_09` | 20,000 | 20,000 | 1 | nakshatra-compat |
| `cd_content_tier_10` | 30,000 | 30,000 | 24 | section_daewun·section_summary(사주 대운·종합), master-love-codex(개인판), vedic-ai-consultation, 영냥이 참치 |
| `cd_content_tier_15` | 1,000 | 1,000 | 4 | profile-card-manage, fun.quantumLotto.ritualReport, rpt_skillTreeCard, rpt_specialCharmCard |
| `cd_content_tier_16` | 15,000 | 15,000 | 7 | 영냥이 광어 6종, fortune-chat-question-flounder |
| `cd_content_tier_17` | 50,000 | 50,000 | 5 | master-love-codex-compat(궁합판), fusion-fortune-consultation, 영냥이 생선 모둠 3종 |
| `cd_content_tier_18` | 70,000 | 70,000 | 1 | yeongnyangi-fusion-all(생선 오마카세) |
| `cd_content_tier_19` | 29,000 | 29,000 | 1 | saju_lifetime_bundle(사주 전체 풀이 평생 소장, 2026-11-04 신규) |

### 2-2. 이용권 v5 등록 대상

| 상품 ID | 가격(KRW) | 이름 | 건당 상한 | 상담 한도 |
|---|---:|---|---:|---:|
| `cd_pass_standard_30d_v5` | `14900` | 작은 꿀단지 | 5,000원 | 20,000원 |
| `cd_pass_premium_30d_v5` | `34900` | 중간 꿀단지 | 10,000원 | 60,000원 |
| `cd_pass_vvip_30d_v5` | `64900` | 큰 꿀단지 | 30,000원 | 120,000원 |

상담 한도가 소진된 뒤에도 라이트 운세를 계속 이용할 수 있다. v5는 등록·승인 확인 후에만 앱 판매 허용 목록을 갱신한다.

#### 이전 세대 제출 기록

아래 가격과 설명은 과거 제출값이다. v5 신규 등록에는 위 표를 사용한다.

**이용권은 기간이 없고(2026-10-11), 자동 갱신이 없으며, 등급별 이용 한도가 있다.** 한도를 다 쓰면 종료된다. 커버 범위 안의 기능은
그 한도(작은 꿀단지 3만·중간 꿀단지 10만·큰 꿀단지 20만·패밀리 꿀단지 50만원)까지 추가 결제 없이 열린다.
🔴 **"횟수 제한 없음"·"무제한"으로 쓰지 말 것**(2026-08-24) — 모든 등급에 월 이용 한도가 있어 그 표현은
실제 정책과 모순이고, 한도를 다 쓴 사용자가 "제한이 없다더니"를 겪는다.
🔴 **한도를 다 쓰면 이용권이 그 자리에서 끝난다**(2026-09-04, 2026-10-11 부터 유일한 종료 조건) — 새로 구매하면
새 한도로 다시 시작된다. 서비스가 막히지는 않고 이후 이용은 단건 결제·월정석으로 넘어간다.
"리셋"·"다음 달에 다시 열림"으로 쓰지 말 것 — 한도 사이클 키가 이용권 자신의 만료일(활성화 + 100년 센티널)이라
리셋되는 일 자체가 없다(`worker/lib/profile-limits.js` `resolvePremiumQuotaCycleKey`).

**커버 금액은 앱 기준으로 표기한다.** 2026-08-29 부터 앱가 = 웹가라 두 표기가 같은 값이지만, 파생
경로는 앱 티어가(`resolveAppPassCoverageKRW`)로 유지한다 — 다시 인상할 때 이 표기만 조용히 웹가로
남으면 결제창 금액과 어긋난다. 커버하는 기능 집합 자체는 앱·웹이 동일하다(코인으로 판정하므로).

🔴 아래 표는 손으로 쓴 값이 아니라 `scripts/create-play-console-products.mjs` 가 **실제로 등록하는 것**의
전사(轉寫)다. 가격은 `worker/lib/app-store-pricing.js` 의 `PASS_TIER_TABLE`, 설명은 `passDescription()` 이
`MONTHLY_PASS_LIMITS_KRW` 에서 파생시킨다. 값을 이 문서에서 고치지 말고 정본을 고친 뒤 다시 전사한다
(`npm run verify:play-console-products` 가 SKU·가격 일치를 대조한다).

| 상품 ID | 가격(KRW) | 이름 | 설명 |
|---|---|---|---|
| `cd_pass_standard_30d` | `9900` | 작은 꿀단지 | 5,000원 이하 유료 기능을 최대 30,000원 상당까지 이용합니다. 기간 제한이 없으며, 최대 금액을 모두 사용하면 이용권이 종료됩니다. 자동 갱신되지 않습니다. |
| `cd_pass_premium_30d` | `29900` | 중간 꿀단지 | 10,000원 이하 유료 기능을 최대 100,000원 상당까지 이용합니다. 기간 제한이 없으며, 최대 금액을 모두 사용하면 이용권이 종료됩니다. 자동 갱신되지 않습니다. |
| `cd_pass_vvip_30d` | `59000` | 큰 꿀단지 | 20,000원 이하 유료 기능을 최대 200,000원 상당까지 이용합니다. 기간 제한이 없으며, 최대 금액을 모두 사용하면 이용권이 종료됩니다. 자동 갱신되지 않습니다. |
| `cd_pass_family_30d` | `149000` | 패밀리 꿀단지 | 이용권 대상 유료 기능 전체를 최대 500,000원 상당까지 이용합니다. 기간 제한이 없으며, 최대 금액을 모두 사용하면 이용권이 종료됩니다. 자동 갱신되지 않습니다. |
| `cd_pass_standard_30d_v2` | `9900` | 작은 꿀단지 | 5,000원 이하 유료 기능을 이용하는 이전 정책 상품입니다. 자동 갱신되지 않습니다. |
| `cd_pass_premium_30d_v2` | `29900` | 중간 꿀단지 | 10,000원 이하 유료 기능을 이용하는 이전 정책 상품입니다. 자동 갱신되지 않습니다. |
| `cd_pass_vvip_30d_v2` | `59900` | 큰 꿀단지 | 30,000원 이하 유료 기능을 이용하는 이전 정책 상품입니다. 자동 갱신되지 않습니다. |
| `cd_pass_standard_30d_v3` | `14900` | 작은 꿀단지 | 5,000원 이하 유료 기능을 이용하는 이전 정책 상품입니다. 자동 갱신되지 않습니다. |
| `cd_pass_premium_30d_v3` | `39900` | 중간 꿀단지 | 10,000원 이하 유료 기능을 이용하는 이전 정책 상품입니다. 자동 갱신되지 않습니다. |
| `cd_pass_vvip_30d_v3` | `79900` | 큰 꿀단지 | 30,000원 이하 유료 기능을 이용하는 이전 정책 상품입니다. 자동 갱신되지 않습니다. |
| `cd_pass_standard_30d_v4` | `9900` | 작은 꿀단지 | 5,000원 이하 유료 기능을 최대 20,000원 상당까지 이용합니다. 자동 갱신되지 않습니다. |
| `cd_pass_premium_30d_v4` | `29900` | 중간 꿀단지 | 10,000원 이하 유료 기능을 최대 60,000원 상당까지 이용합니다. 자동 갱신되지 않습니다. |
| `cd_pass_vvip_30d_v4` | `59900` | 큰 꿀단지 | 30,000원 이하 유료 기능을 최대 120,000원 상당까지 이용합니다. 자동 갱신되지 않습니다. |

**가격 근거 — 이용권가는 앱·웹이 같다**(2026-08-24 개정). 2026-08-29 에 콘텐츠 티어까지 같아지면서
이제 앱의 모든 SKU 가 웹가와 동일하다 — Play 수수료 15%를 그대로 부담한다는 뜻이고, 의도된 선택이다.

| 등급 | 커버(웹=앱 표시) | 월 이용 한도 | 이용권가(웹=앱) |
|---|---|---|---|
| standard | 5,000 | 30,000 | 9,900 |
| premium | 10,000 | 100,000 | 29,900 |
| vvip | 20,000 | 200,000 | 59,000 |
| family | 상한 없음 | 500,000 | 149,000 |

> 커버 금액은 상수가 아니라 웹 정본(`PASS_LIMITS` 코인)에서 앱 티어가로 파생된다
> (`resolveAppPassCoverageKRW`) — 웹 한도가 바뀌면 앱 표기도 자동으로 따라간다.
> `cd_pass_family_30d`은 고액 상품이라 심사에서 환불 정책 고지를 엄격히 본다.
> 🔴 **Play Console 의 실제 등록가가 아직 옛 값(13,000/36,000/75,900/185,000)일 수 있다** — 이 표는 코드
> 정본이며, Play Console 쪽 수정은 사람이 해야 한다.

### 2-3. 등록 절차 (17개)

#### 0) AAB 업로드가 **먼저** — 이걸 안 하면 인앱 상품 메뉴가 잠긴다

Play는 **BILLING 권한이 든 AAB가 트랙에 올라와 있어야** 인앱 상품 생성을 허용한다.
우리 앱은 `com.android.vending.BILLING`이 Billing 라이브러리에서 자동 병합되므로 매니페스트 손댈 것은 없다.

```bash
npm run mobile:android:sync      # 가드 주입·/points 제거·PortOne 부재 검증 → cap sync
npm run mobile:android:open      # Android Studio → Build > Generate Signed Bundle (release)
```
→ Play Console → 테스트 → **내부 테스트** 트랙에 `.aab` 업로드.

> 서명 키가 없으면 `bundleRelease`가 실패한다 → [4절](#4-앱-서명-키-로컬--커밋-금지) 참고.

#### 1) CSV 일괄 등록은 폐지됐다

Play Console의 인앱 상품 **Import/Export(CSV)는 2025-05-19부로 없어졌다**
([공식 문서](https://support.google.com/googleplay/android-developer/answer/1153481)).
남은 길은 **API 등록**(권장) 또는 **수동 17회 입력**뿐이다.

#### 2) 권장 — API 일괄 등록

가격을 손으로 옮기면 Play 등록가와 서버 정산 기준(`worker/lib/app-store-pricing.js`)이 조용히 어긋난다.
`purchases.products.get`은 가격을 돌려주지 않아 **런타임에 불일치를 잡을 방법이 없다.**
아래 스크립트는 정본에서 바로 등록하므로 애초에 어긋날 수 없다.

```bash
# 서비스 계정 없이도 등록 예정 목록을 볼 수 있다
npm run play:products:dry

# 서비스 계정 JSON을 .env.local 에 넣은 뒤 (GOOGLE_PLAY_SERVICE_ACCOUNT_JSON='{...}')
npm run play:products:dry        # 기존 상품과 대조 — 무엇이 생성/변경되는지 표시
npm run play:products:apply      # 실제 등록
npm run play:products:dry        # 재실행 → '변경 없음'만 나오면 Play ↔ 코드 일치 증명
```

- 서비스 계정에 **'상품 관리' 권한**이 필요하다. 결제 검증용 '재무 데이터 보기'만으로는 403이 난다
  (Play Console → 사용자 및 권한 → 해당 서비스 계정 → 권한 편집).
- 재실행해도 안전하다(upsert). 가격을 바꾸면 다시 돌려 동기화한다.
- **주의**: 이미 수동으로 만든 상품이 있으면 스크립트 값으로 덮어쓴다.

#### 3) 대안 — 수동 등록

Play Console → **수익 창출 → 제품 → 인앱 상품 → 상품 만들기**, [2-1](#2-1-콘텐츠-티어-13개--단건-결제의-가격대-그릇)·[2-2](#2-2-이용권-4개)의 표를 그대로 17회 입력.

| 입력란 | 값 |
|---|---|
| 상품 ID | 표의 `cd_*` — **생성 후 변경 불가**. 오타 시 삭제 후 재생성 |
| 이름 | 표의 이름 (≤55자) |
| 설명 | 표의 설명 (≤200자) |
| 가격 | 표의 KRW. 기본 통화 KRW, 나머지 국가는 자동 환산 허용 |
| 상태 | **활성** (활성화하지 않으면 앱에서 조회되지 않는다) |

전부 **인앱 상품(one-time)** 이다 — 이용권도 자동 갱신이 없어 정기 결제가 아니다.
소모성/비소모성은 Console 선택 항목이 아니며 앱이 `consume()` 호출로 정한다.

> 수동으로 넣었다면 마지막에 `npm run play:products:dry`를 돌려 **'변경 없음'**만 나오는지 확인할 것.
> 하나라도 다르면 오타이거나 가격이 어긋난 것이다.

### 2-4. SKU를 만들지 않는 것

| 대상 | 처리 | 이유 |
|---|---|---|
| `fortune-fish-gacha` (웹 ₩500) | **앱에서만 무료** | 앱가 = 웹가 ₩500 이라 Play KRW 최저 판매가를 밑돌 수 있음. 웹은 ₩500 유료 유지 |
| 월정석 | 상품 없음 | 이벤트 지급 재화라 구매 불가. 앱에서의 차감은 결제가 아니라 Play Billing 대상 아님 |

> 등록 후 **Play Console 가격 ↔ `worker/lib/app-store-pricing.js` 상수를 육안 대조할 것.**
> `purchases.products.get`은 가격을 돌려주지 않아 서버는 이 상수를 정산 기준으로 쓴다. 어긋나면 조용히 틀어진다.

---

## 3. Google Cloud — 서비스 계정 & RTDN

### 3-1. Play Developer API 서비스 계정

1. Play Console → 설정 → API 액세스 → Google Cloud 프로젝트 연결
2. 서비스 계정 생성 → JSON 키 발급
3. Play Console에서 해당 서비스 계정에 **재무 데이터 보기 / 주문 관리** 권한 부여
4. 필요한 OAuth 스코프: `https://www.googleapis.com/auth/androidpublisher` (코드가 자동 요청)

발급한 JSON → 워커 시크릿 `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` (5절)

### 3-2. RTDN (실시간 개발자 알림)

| 항목 | 값 |
|---|---|
| Pub/Sub 토픽 | 새로 생성 (예: `projects/<PROJECT_ID>/topics/play-rtdn`) |
| 구독 유형 | **푸시(Push)** |
| 푸시 엔드포인트 | `https://code-destiny.com/api/app-store/google/rtdn` |
| 인증 | 엔드포인트 URL에 `?token=...`가 아니라 **`Authorization: Bearer <토큰>`** 또는 `X-Goog-Channel-Token` 헤더 |
| 토큰 값 | 임의 난수 생성 → 워커 시크릿 `GOOGLE_PLAY_RTDN_TOKEN`과 동일하게 |
| 토픽 권한 | `google-play-developer-notifications@system.gserviceaccount.com`에 **Pub/Sub 게시자** 역할 부여 |
| Play Console 연결 | 수익 창출 설정 → 실시간 개발자 알림 → 토픽 이름 입력 → **테스트 알림 보내기**로 200 확인 |

> ⚠️ `GOOGLE_PLAY_RTDN_TOKEN` 미설정 시 엔드포인트가 503으로 비활성 → **환불 시 콘텐츠 회수가 동작하지 않는다.**
> 워커 라우트 실측: `code-destiny.com/api/*` → `worker/wrangler.toml:13`. 대체 도메인 `api.code-destiny.com`도 가능.

---

## 4. 앱 서명 키 (로컬 — 커밋 금지)

`apps/mobile/android/release-signing.properties`에 작성 (`release-signing.example.properties` 복사).

| 키 | 값 |
|---|---|
| `CODE_DESTINY_ANDROID_KEYSTORE_FILE` | keystore `.jks` 절대경로 (레포 밖 권장) |
| `CODE_DESTINY_ANDROID_KEYSTORE_PASSWORD` | keytool로 만든 스토어 비밀번호 |
| `CODE_DESTINY_ANDROID_KEY_ALIAS` | 예: `upload` |
| `CODE_DESTINY_ANDROID_KEY_PASSWORD` | 키 비밀번호 |
| `CODE_DESTINY_ANDROID_VERSION_CODE` | 업로드마다 +1 |
| `CODE_DESTINY_ANDROID_VERSION_NAME` | 예: `1.0.0` |

없으면 `bundleRelease`가 실패한다(디버그 빌드는 무관). 발급 절차는 [android-release.md](android-release.md).

---

## 5. Cloudflare 워커 시크릿

주입: `npm run secrets:cf:worker` (dry-run: `npm run secrets:cf:worker:dry`)

| 키 | 필수 | 값 |
|---|---|---|
| `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` | **필수** | 3-1에서 발급한 JSON 전문 |
| `GOOGLE_PLAY_RTDN_TOKEN` | **필수** | 3-2의 토큰과 동일 문자열 |
| `GOOGLE_PLAY_PACKAGE_NAME` | 선택 | `com.codedestiny.app` (미설정 시 기본값 동일) |
| `GOOGLE_PLAY_PRODUCT_MAP` | 불필요 | 티어 표를 덮어쓰는 오버라이드. 비워둘 것 |
| `GOOGLE_PLAY_PRODUCT_PREFIX` | 불필요 | 동일 |

> `GOOGLE_PLAY_SERVICE_ACCOUNT_EMAIL` + `GOOGLE_PLAY_PRIVATE_KEY` 조합도 지원하지만, JSON 하나가 단순하다.

---

## 6. Data Safety (데이터 보안) 신고

**수집 항목** (`worker/lib/models.js` userSchema 실측)

| 카테고리 | 항목 | 필수 여부 | 목적 |
|---|---|---|---|
| 개인 정보 | 이름 | 필수 | 계정 관리 |
| 개인 정보 | 이메일 주소 | 필수 | 계정 관리, 로그인 |
| 개인 정보 | 전화번호 | 필수 | 계정 관리, 결제 진행 |
| 개인 정보 | 생년월일·출생시각 | 선택 | **앱 기능(사주·운세 계산의 입력값)** |
| 개인 정보 | 성별 | 선택 | 앱 기능 |
| 사진 | 프로필 이미지 | 선택 | 계정 관리 |
| 사진 | 얼굴 사진(관상) | 선택 | 앱 기능 — **기기 내 처리, 서버 미전송** (`AnalysisEngine.js` 로컬 규칙 엔진) |
| 금융 정보 | 구매 내역 | 필수 | 앱 기능(이용권·콘텐츠 권한) |

> 🔴 2026-08-19 갱신 — 전화번호가 **회원가입 필수**로 바뀌었다(카카오 개인정보 동의항목 심사 대응,
> [docs/kakao-phone-consent-review.md](kakao-phone-consent-review.md)). 목적에서 "본인확인"을 뺀 이유는
> 이 서비스에 SMS/OTP·본인확인 절차가 실제로 없기 때문이다 — 하지 않는 목적을 신고하면 그 자체가
> 허위 신고가 된다. 생년월일·성별은 가입이 아니라 운세 기능을 쓸 때 받으므로 "선택"이 실측에 맞다
> (개인정보처리방침 2항의 서술과 같다).

**답변 가이드**
- 데이터 전송 중 암호화: **예** (HTTPS)
- 데이터 삭제 요청 가능: **예** → URL `https://code-destiny.com/account/delete/`
- 데이터가 제3자와 공유됨: **아니오**
- **광고 ID / 광고 목적 수집: 아니오** ← 앱에서는 AdSense가 로드되지 않는다. `canLoadAdsenseForCanonicalUrl`이 오리진을 `https://code-destiny.com`으로 못박아 두어, WebView 오리진(`https://localhost`)에서는 무조건 차단된다(실측 확인).
- 위치 정보: **아니오** (출생지는 사용자가 직접 입력하는 텍스트이지 기기 위치가 아님)

---

## 7. 스토어 등재 URL

`next.config.mjs`에 `trailingSlash: true`라 **끝 슬래시 포함**.

| 항목 | URL |
|---|---|
| 개인정보처리방침 | `https://code-destiny.com/privacy-policy/` |
| 이용약관 | `https://code-destiny.com/terms-of-service/` |
| 지원/문의 | `https://code-destiny.com/contact-us/` |
| 계정 삭제 요청 | `https://code-destiny.com/account/delete/` |
| 웹사이트 | `https://code-destiny.com/` |

---

## 8. 콘텐츠 등급 설문 유의

- 사주·타로·운세 = **점술/오컬트 소재**. 설문에서 관련 항목을 정직하게 답할 것.
- 실제 도박 요소 없음(`fortune-fish-gacha`는 무료 가챠 연출이며 현금 보상 없음) → 도박 항목 "아니오".
- 앱 내 구매 있음 → **예**.
- 사용자 간 상호작용/UGC 없음 → 해당 없음.

---

## 9. 제출 전 실행 (코드 쪽)

```bash
npm run typecheck
npm run verify:app-store-pricing            # 티어 ↔ 레지스트리 전수 일치
npm run verify:app-store-billing-policy     # PER_USE 재구매·이용권·앱가·환불 해석
npm run verify:billing-pass-policy          # 웹 결제 무회귀
npm run verify:portone-single-payment
npm run verify:paid-gate-ui

npm run migrate:app-purchase-intent-indexes # DB 1회 (autoIndex:false라 필수)
npm run deploy:cf:worker                    # app-store.js 배포

npm run mobile:android:sync                 # 가드 주입·/points 제거·검증 → cap sync
npm run mobile:android:open                 # Android Studio → bundleRelease → .aab 업로드
```

테스트 시나리오 12종은 [play-billing-app.md](play-billing-app.md#테스트-시나리오-라이선스-테스터-internal-testing-트랙).

---

## 10. 특수 용도 포그라운드 서비스(FGS) 신고

앱 콘텐츠(App content) → **포그라운드 서비스 권한** 신고에서 `FOREGROUND_SERVICE_SPECIAL_USE` 를 선택해 제출한다. 매니페스트의 `PROPERTY_SPECIAL_USE_FGS_SUBTYPE` 값은 `lockscreen_overlay`.

- 대상: `LockScreenForegroundService` — 사용자가 동의 모달 또는 `/lock-screen-fortune` 설정에서 **옵트인**한 잠금화면 운세 표시.
- 정당화 요지: 화면 켜짐(`ACTION_SCREEN_ON`)은 Android 8+ 에서 매니페스트 리시버로 받을 수 없어 실행 중 서비스의 런타임 리시버가 유일한 수단이고, 표준 FGS 타입 중 잠금화면 콘텐츠 오버레이에 해당하는 것이 없다. 기능은 완전 옵트인이며 설정 OFF 즉시 서비스가 중지된다.
- 시연 영상: 동의 모달 → 기능 ON → 화면 끔/켬 → 잠금화면 운세 표시 → 설정 OFF 흐름을 30초 내외로 녹화해 신고 양식에 링크로 첨부한다.
- 참고: `USE_FULL_SCREEN_INTENT`·`USE_EXACT_ALARM` 은 2026-09-01 매니페스트에서 제거했으므로 해당 신고 항목은 뜨지 않아야 정상이다.

영문 제출 문안:

> Code Destiny offers an opt-in lock-screen fortune feature. When the user explicitly enables it (via a consent dialog or the in-app settings page), the app shows today's fortune sentence over the lock screen each time the screen turns on. Android 8+ delivers ACTION_SCREEN_ON only to receivers registered at runtime by a running service, so a foreground service is the only way to provide this user-visible, continuously available feature. No standard foreground service type covers a lock-screen content overlay, hence FOREGROUND_SERVICE_SPECIAL_USE (subtype: lockscreen_overlay). The service runs only while the feature is enabled, and turning the feature off in settings stops the service immediately.
