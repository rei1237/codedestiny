# 초융합 v3·영냥이 정확도 계층 원가표 (2026-12-03)

기준 커밋 `5db9c323e0`(워크트리 `wt/fusion-council-20261203-154056`). 과금 LLM 호출 0회 — 아래 수치는 실제 프롬프트 빌더를 mock 공급자로 돌려 잰 **프롬프트 크기 실측**과, 그 위에 얹은 **출력·가격 추정**이다.

재현: `node scripts/eval-fusion-council-mock.mjs --out=<json>` (package.json 미배선, 약 2분 20초, 네트워크 없음).

## 승인 기록

| 날짜 | 항목 | 사용자 답 |
|---|---|---|
| 2026-12-03 | 초융합 v3 원가 +약 100원/건 | "그대로 승인 (추천)" (요약 꼬리 미적용) |
| 2026-12-03 | 영냥이 입력 증가 — 오마카세 +8.2k, 모둠 1.8~3.9k 토큰/건 | "승인 (추천)" |

실호출(상품별 1회)·플래그 ON·운영 반영은 아직 승인되지 않았다.

## 상수와 출처

| 상수 | 값 | 출처 | 종류 |
|---|---|---|---|
| Gemini 2.5 Flash | 입력 $0.30 · 캐시 입력 $0.03 · 출력 $2.50 /1M | `lib/gemini-tariffs.mjs` (ai.google.dev pricing, 2026-10-16) | 공시 |
| Gemini 2.5 Pro (≤200k) | 입력 $1.25 · 캐시 입력 $0.125 · 출력 $10 /1M | 같은 파일 | 공시 |
| 입력 글자→토큰 | 0.38 | `worker/yeongnyangi/providers/input-budget.ts` `TOKENS_PER_CHAR` (2026-10-09 보정 0.371–0.375) | 실측 보정값 |
| 출력 글자→토큰 | 1.5 | 보수적 예산 계수 | **추정** |
| thinking | 초융합 호출당 4096, 영냥이 장당 1024 (예산 전량 사용 가정) | `fusion-fortune.js`, `code-destiny.ts` `CHAPTER_THINKING_BUDGET` | 상한 가정 |
| 환율 | 1,400원/USD | 문서 계산용 | 가정 |

- 입력 토큰 = (user + system + schema 글자) × 0.38. 이 글자 수는 실측이다.
- 출력 토큰 = 계획 분량(target 상한 글자) × 1.5 + thinking. 이 값은 상한 추정이다.

## 1. 초융합 v2(plan2) 대 v3 — 1건 첫 통과

호출 구성(실측)은 다음과 같다.
- 1단계: 체계 6개(saju, ziwei, vedic, sukuyo, astrology, tarot), 모두 Flash.
- 2단계: integration(Pro), verdict(Pro), action과 domain 5개(Flash).
- 합계 14회(Pro 2, Flash 12)이며 v2와 v3가 같다.
- 2단계 공통 prefix는 17,586토큰이다. 명시 컨텍스트 캐시는 대화형 주문에만 쓰이고, 큐·백그라운드 주문은 `contextCache:false`다.

| 프로필 | 판 | 입력 토큰(실측) | 그중 캐시 가능 prefix | 출력 토큰(추정 상한) | 원가(캐시 없음) | 원가(prefix 캐시) |
|---|---|---|---|---|---|---|
| seoul-1995 | v2 | 194,507 | 140,688 | 163,544 | $0.711 (995원) | $0.643 (900원) |
| seoul-1995 | v3 | 203,881 | 140,688 | 163,544 + 회의·의견 출력 | $0.718 (1,006원) + α | $0.650 (910원) + α |
| tokyo-lunar-1988 | v3 | 204,126 | 140,896 | 〃 | $0.718 | $0.650 |
| seo-example-1997 | v3 | 212,438 | 148,280 | 〃 | $0.723 | $0.651 |
| sydney-2001-jasi | v3 | 203,338 | 140,208 | 〃 | $0.718 | $0.650 |

v2 행은 mock 응답이 유발한 수리 2회(action, saju)를 뺀 첫 통과 값이다. 수리를 포함한 v2 총액은 16회 $0.776이다.

### v3 증분 분해 (seoul-1995)

| 항목 | 증분 | 원 | 근거 |
|---|---|---|---|
| 입력 — 1단계 체계 6개 (의견 스키마·규칙) | +3,876토큰 Flash (호출당 +599~732) | 약 +1.6원 | 실측 |
| 입력 — integration (회의 근거층·초점) | +4,311토큰 Pro | 약 +7.5원 | 실측 |
| 입력 — verdict, action, domain 5개 | +1,187토큰 | 약 +1원 | 실측 |
| 출력 — 의견 6개 × 6체계 (약 700자/체계) | 약 +6.3k토큰 Flash | 약 +22원 | 추정 |
| 출력 — 회의 turns·consensus·split (약 1.8k자) | 약 +2.7k토큰 Pro | 약 +38원 | 추정 |
| **합계(현실 추정)** | | **약 +70원/건** | 입력 실측 + 출력 추정 |
| 출력 상한 증가 전량 사용 시(천장) | 1단계 maxOutputTokens +2,340 × 6, integration +4,680 | 약 +125원/건 | 상한 |

승인된 "+약 100원/건"은 현실 추정(약 70원)과 천장(약 125원) 사이에 있다. 호출 수와 모델 배치는 바뀌지 않았다.

### COUNCIL_DEBATE_THIN 수리 추가 원가

- THIN은 soft issue다. 기존 plan-2 수리 한도(`FUSION_PLAN2_REPAIR_LIMIT`, 책당 2묶음) 안에서 integration을 **Flash로 한 번 더** 부른다.
- 1회 비용은 입력 24,132토큰과 출력 14,596토큰(+회의 약 2.7k)이다.
  - 캐시 없음: 약 $0.044~0.051 (61~71원)
  - prefix 캐시: 약 55원
- 기대 추가 원가 = THIN 발생률 × 약 61~71원이다. 같은 책에서 다른 수리 후보가 이미 2개면 THIN 수리는 한도에 밀려 추가 원가가 0이 된다.
- 실제 THIN 발생률은 **미측정**이다. mock에서 깨끗한 회의는 0/40, 일부러 얇게 심은 회의는 40/40이었다. 실호출 1회가 첫 실측이 된다.
- 예: 발생률 30%면 약 +20원/건, 100%면 약 +70원/건이다.

## 2. 영냥이 모둠 ×3·오마카세 — life-20261130 대 life-consultation-20261203

`lifeConsultationManifest(..., {accuracy})`에서 accuracy를 false로 둔 것이 기존(20261130), true로 둔 것이 새 판(`LIFE_ACCURACY_VERSION` 20261203)이다.

공통 조건:
- 모든 장은 Flash다. 이 상품들의 fishId는 assorted·omakase라서 tuna Pro 합성이 적용되지 않는다.
- 명시 컨텍스트 캐시가 없다. `callGeminiText`에는 응답 캐시만 있다.
- 따라서 "캐시 prefix"는 Gemini의 암묵 캐시가 걸릴 때만 생긴다. 정확도 꼬리(`domainRules.lifeAccuracy`)는 프롬프트 맨 뒤에 붙으므로 앞부분 prefix는 바뀌지 않는다.
- 아래 원가는 암묵 캐시가 없다고 본 값이다.

| 상품 | 호출(장) | 입력 off → on (실측, 토큰) | 증분 | 출력(추정 상한) | 원가 off → on | 증분 원 |
|---|---|---|---|---|---|---|
| fusion_saju_ziwei (모둠) | 35 | 501,137 → 505,419 | +4,282 | 225,725 | $0.715 → $0.716 (약 1,002원) | +1.8원 |
| fusion_sukuyo_vedic (모둠) | 35 | 386,236 → 388,717 | +2,481 | 225,725 | $0.680 → $0.681 (약 953원) | +1.0원 |
| fusion_astrology_tarot (모둠) | 35 | 591,661 → 593,427 | +1,766 | 225,725 | $0.742 → $0.742 (약 1,039원) | +0.7원 |
| fusion_all (오마카세) | 45 | 1,041,912 → 1,049,884 | +7,972 | 290,833 | $1.040 → $1.042 (약 1,459원) | +3.3원 |

- 표는 seo-example-1997 기준이다.
- seoul-1995에서는 증분이 오마카세 +6,858, 모둠 +4,279 / +2,475 / +1,767이었다. 해외 출생 프로필의 모둠 2종도 ±15토큰 안이었다.
- 승인 범위(오마카세 +8.2k, 모둠 1.8~3.9k)와 비교하면 다음과 같다.
  - 오마카세와 astrology_tarot는 범위 안이다.
  - **saju_ziwei 모둠은 +4.28k로 승인 상한 3.9k를 약 0.4k 넘는다.** 원화로는 +0.1원 수준이다.
- 출력 토큰은 바뀌지 않는다. 장 수, target, maxOutputTokens가 off와 on에서 같다(실측).
- 오마카세의 출력은 163,168자 × 1.5 + 45 × 1024로 계산했다.
- 일일 교차표(computeCrossDaily)는 하니스에서 재현하지 않았다. off와 on 모두에 똑같이 들어가므로 증분에는 영향이 없다.

## 3. 점성 트랜짓 — 현재 "해당 계산 없음" (권고만)

현재 상태:
- `lib/fusion-council/timing-concordance.mjs`는 호출자가 `astrology.expertEvidence.transitPeriod.events`를 미리 넣을 때만 점성 행을 만든다.
- 초융합과 영냥이 모두 이 값을 넣지 않는다. 그래서 점성 체계의 시기표는 늘 `해당 계산 없음 (미리 계산한 transitPeriod 없음)`이고, 동조 구간이 사주·자미·베다 셋 사이에서만 생긴다.

재료는 이미 있다:
- `js/core/astro/transits.js:398` `AstroTransits.period(natal, {today, tz, lonsAt, months})`
- `worker/lib/swiss-ephemeris.js` `createSwissTransitLonsAt`
- 둘 다 `worker/lib/astro-section/yearly.js`(유료 점성 연간 섹션)가 워커 안에서 이미 쓰고 있다.

번들 영향:
- 같은 워커에 이미 포함되어 있으므로 증분은 약 0으로 추정한다. **미측정**이며, `worker-size` 가드로 확인해야 한다.

CPU 영향:
- **미측정**이다. 이번 단계에서 재려 했으나 초융합 컨텍스트에 natal 차트 원형이 없어 `toNatalReadingChart` 변환이 필요했고, 그래서 계측하지 않았다.
- `period()`는 기준일 ±400일을 하루 간격으로 샘플링하고, 정류·이행·월상·식을 계산한다(약 1,200일 × 이동 천체).
- 연간 섹션이 같은 경로를 이미 운영에서 돌리고 있으므로 워커 CPU 한도 안이라고 추정한다.
- 차트 1건당 1회만 계산하고 컨텍스트에 저장해야 한다. 체계마다 다시 계산하면 안 된다.

권고(추천):
1. 별도 변경으로 다룬다. 초융합 `buildFusionFortuneContext`에서 `AstroTransits.period(…, {months: 24})`의 `events` 가운데 rank 상위 이벤트만 골라 `transitPeriod.events`로 붙인다.
2. 영냥이는 그 다음 단계로 미룬다. 영냥이 점성 엔진은 별도 계산 경로라서 같은 어댑터를 따로 만들어야 한다.
3. 붙이기 전에 다음을 확인한다:
   - (a) 대표 프로필 5개로 `period` CPU를 실측하고 `worker-size`를 확인한다.
   - (b) 플래그 OFF일 때 해시가 고정되는지 확인한다.
   - (c) 트랜짓 행이 기간이 짧은 date 정밀도라서, 아래 §4의 연도 허용 범위를 넓히지 않는지 확인한다.

## 4. 원가와 함께 본 위험 (mock 평가에서 발견, 상세는 mock-eval 문서)

- 시기 교정의 연도 허용 범위가 평생 행의 합집합이다(초융합). 영냥이에서는 사주·자미·베다 장이 같은 문제를 가진다. 그래서 2028~2099년 사이 어떤 연도도 "표 밖 미래 연도"로 잡히지 않는다. 원가와는 무관하고, 품질 가드의 빈틈이다.

## 5. 실호출 1회씩 — 명령·환경·예상 원가 (승인 후에만)

절대 규칙 1에 따라 각 1회, 사용자의 정확한 1회 승인이 필요하다. 이 단계에서는 실행하지 않았다.

### 초융합 v3 (1건)

- 기존 `scripts/verify-fusion-fortune-live.mjs --live`에는 다음 한계가 있다.
  - `reportVersion v2`, `contextVersion 2`, `groupPlanVersion 2`, `councilVersion`을 넣지 않아 **v3를 타지 않는다**.
  - 최종 결과 본문 파일을 남기지 않는다. `--dump`는 호출 단위 원문만 남긴다.
- 그래서 실호출 전에 별도 변경으로 `--council-v3 --out=<절대경로>` 옵션을 추가해야 한다. 이 옵션은 컨텍스트에 `groupPlanVersion:2`와 `councilVersion: FUSION_PREMIUM_V3`를 넣고, 최종 `result` JSON과 사람이 읽을 본문 `.md`를 저장한다.
- 그 뒤 실행할 명령:
  ```
  node --env-file=.env.local scripts/verify-fusion-fortune-live.mjs --live --samples=1 --council-v3 --dump --out=D:\Development\Temp\claude\<세션>\scratchpad\live\fusion-v3
  ```
- 환경: `.env.local`의 Gemini 키(이름만 참조), `NODE_ENV=staging`(스크립트 내부), 명시 캐시 사용.
- 예상 원가:
  - 첫 통과: 약 $0.65~0.72 (910~1,010원)
  - THIN 등 수리 2회 상한 포함: 약 $0.78 (1,100원)
  - 천장: 약 1,150원
- 전체 결과 저장 위치: 위 `--out` 디렉터리의 `result.json`과 `book.md`. 채팅에는 본문 원문을 전달한다(절대 규칙 1).

### 영냥이 오마카세 life-consultation-20261203 (1건)

- 오마카세 실호출 스크립트는 **없다**. `scripts/yeongnyangi-v7-golden.mjs --live`는 v7 사주 단일 상품만 다룬다.
- 그래서 별도 변경으로 `scripts/yeongnyangi-life-live.mjs`(가칭)를 먼저 만들어야 한다. 이 스크립트는 다음 순서로 돈다.
  1. `service.ts`의 prepare 경로와 같은 순서로 manifest와 analysis를 만든다. `YEONGNYANGI_LIFE_ACCURACY_V2_ENABLED=true`는 해당 프로세스에만 적용한다.
  2. 장마다 `CodeDestinyProvider`를 부른다.
  3. 전체 본문을 `--out`에 저장한다.
- 그 뒤 실행할 명령:
  ```
  node --env-file=.env.local scripts/yeongnyangi-life-live.mjs --live --product=fusion_all --profile=seo-example-1997 --out=<절대경로>
  ```
- 예상 원가:
  - 45장 Flash 기준 약 $1.04 (약 1,460원, 출력 상한 추정)
  - 장 재시도 1회씩을 상한으로 보면 약 2,900원
- 전체 결과 저장 위치: `--out` 디렉터리의 `chapters/*.json`과 `book.md`. 채팅에는 본문 원문을 전달한다.
