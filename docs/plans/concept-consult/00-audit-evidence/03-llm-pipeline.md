# 03. 유료 상담 LLM 생성 파이프라인 진단

- 기준: 워크트리 `concept-consult-audit-20261223-171143` (origin/main `8b4a281884`), 읽기 전용.
- 실행한 것: `git grep`·`git ls-files`·`wc`·줄 범위 읽기뿐. 테스트·빌드·검증기·LLM 호출은 실행하지 않았다.
- 표기: **[실측]** = 내가 코드·문서를 직접 확인. **[위임 실측]** = 하위 조사 에이전트가 코드를 읽고 보고한 것(내가 표본 재확인하지 않음). **[추정]** = 미루어 판단.
- 경로는 모두 레포 상대 경로다.

## 0. 한 줄 결론

호출 계층과 품질·정산 부품은 공통이지만, **대표 상담의 생성 루프·체크포인트·저장 모델·환불은 상품마다 2,000~7,500줄 라우트에 복제**돼 있다. "설정 파일 1개로 상품 추가"에 가장 가까운 기존 틀은 `runPaidNarrativeDelivery`(서술형 공용 엔진)와 영냥이 큐 파이프라인 두 개이며, 둘 다 그대로는 설정 1개로 끝나지 않는다(등록 목록이 여러 파일에 하드코딩).

## 1. 단계별 지도

### a. 프롬프트 조립
- 공용 조립기는 없다. 상품마다 자체 빌더를 둔다. [실측] 예: `worker/lib/fusion-fortune-prompt.js:26`(`FUSION_FORTUNE_LENGTH`), `worker/lib/saju-ai-prompt.js:104-172`[위임 실측], `worker/lib/neo-operation-room-prompt.js:1408-1495`[위임 실측], 찻집은 라우트 안 `worker/routes/fortune-tea-house.js:159, :3876-3937, :4310`[위임 실측].
- 공용으로 끼워 넣는 조각만 공통이다: 출력 로케일 지시 `lib/llm-client.ts:1436`(`applyOutputLocale`) [실측], Trait-First 줄(6절), 인생 보정 블록(6절), 후속 질문 조언 줄 `worker/lib/followup-solution-prompt.js`[위임 실측].
- 서술형 엔진에서는 `seed` 가 `{prompt, systemPrompt, tasks:[{id, prompt, minChars}]}` 를 돌려주는 계약이 사실상의 "프롬프트 설정" 형태다. `worker/lib/paid-narrative-delivery.js:115` [위임 실측].

### b. 모델 호출
- 정본 클라이언트 `lib/llm-client.ts`(1,472줄) [실측]: 기본 모델 `gemini-2.5-flash` `:165`, Workers AI 폴백 목록 `:687`, 입력 토큰 검사 `:1328-1333`, `callLLM` `:1454`, `withLLMCache` `:1466`, 컨텍스트 캐시 `:770`.
- 워커 래퍼 `worker/lib/gemini.js`(198줄) [실측]: `callGeminiText` `:114`, `maxTokens` `:129`, `timeoutMs` `:134`, `thinkingBudget` `:140`, `finalProviderAttempt` `:151`, 짧은 폴백 거부 `:71, :165`.
- JSON 래퍼 `worker/lib/structured-consultation.js:51`(`callGeminiJsonWithRetry`, 기본 2회 `:53`, 유료 생성 컨텍스트면 1회 `:61`) [실측].
- Pro 모델은 3개 task 만: `lib/gemini-model-policy.js:2-20`(`fusion-integration`, `fusion-verdict`, `tuna-synthesis`) [실측].
- thinking 은 `maxOutputTokens` 를 잠식하므로 옵트인이다. `lib/llm-client.ts:954-957` 주석 [실측]. 영냥이만 thinking 1024 [위임 실측].
- 토큰 예산 계산 `worker/lib/llm-budget.js:11`(`TOKENS_PER_KOREAN_CHAR=1.5`), `:17`(여유 1,500자), `:34`(`tokensRequiredForChars`) [실측].

### c. 스트리밍·큐·백그라운드
- **스트리밍은 두 곳뿐이다.** 초융합 `worker/routes/fusion-fortune.js:91-94, :494`, 수호 운세 채팅 `worker/routes/fortune.js:6845-6849, :7195` [실측]. 검색: `git grep -nE "text/event-stream|streamGenerateContent|ReadableStream\(|EventSource" -- worker lib app src components js ':(exclude)public'` → 이 4건과 클라이언트 `app/fusion-fortune/FusionFortuneClient.tsx:223, :2916` 뿐. 공급자 스트리밍 API(`streamGenerateContent`)는 0건.
- 나머지 유료 상담은 **요청 1회 = 파트 1개 생성 → 202 → 클라이언트 폴링·재요청**이다. `worker/lib/sync-llm-timeout.js:19`(엣지 100초), `:22`(동기 상한 85초), `:26`(`PAID_LLM_PARTS_PER_REQUEST=1`) [실측]. 소비 예: `worker/routes/life-book-ai.js:138`, `worker/routes/master-love-codex.js:154` [실측].
- 큐 2종 `worker/wrangler.toml:322-332`(`YEONGNYANGI_QUEUE`), `:335-349`(`GGUL_DELIVERY_QUEUE` + DLQ) [실측]. cron `:305`(`0 22 * * *`, `*/10 * * * *`) [실측]. Durable Object 는 wrangler.toml 에 0건 [실측].
- 결제 후 분배 `worker/payments/consultation-products.js:44-55`(`consultationChannel`: fortune / narrative / prepared / beauty / education), 목록 `:4-21`(`PREPARED_PRODUCTS`), `:22-41`(`INTENT_PRODUCTS`) [실측].
- 큐 소비 `worker/lib/ggul-delivery-queue.js:32, :95, :200, :238`(공급자 재시도 지연 180초 `:12`), 상품별 로더 `worker/lib/ggul-prepared-delivery.js:11, :92`, 대상 서비스 `worker/lib/ggul-delivery-adapters.js:14` [실측].

### d. 품질 검사·결정적 교정
- 공용 부품: `worker/lib/paid-report-quality.js`, `worker/lib/llm-leak-guard.js`(`resolveForbiddenPatterns`) [위임 실측].
- 영냥이: `worker/yeongnyangi/providers/delivery.ts`(엄격 실패 → 관대 경로의 결정적 교정), `reading-quality.ts:49`(`splitSectionParagraph`, 문단 분할) [위임 실측].
- 상품별 자체 검사가 섞여 있다. 예: 신년운세 초과 시 압축 호출 `worker/routes/new-year-ai.js:2462` [실측].

### e. 재시도·폴백
- 공급자 수준: Gemini 재시도 `lib/llm-client.ts:1243`, 예산·기한 `:1308, :1312`; 폴백 체인 전체가 호출자 `timeoutMs` 하나를 나눠 쓴다 `:1111-1120` [실측].
- 짧은 폴백 거부 관례 `fallbackMinChars = 최소 분량 × 0.3`: `worker/routes/love-secret-ai.js:859`, `new-year-ai.js:2318`, `life-book-ai.js:1861`, `master-love-codex.js:884` [실측] — 같은 식이 라우트마다 복제.
- 상품 수준 재시도 횟수는 제각각이다 [위임 실측]: 서술형 엔진 파트당 v1 2회 / v2 4회, 영냥이 자동 3 + 시스템 2 + 수동 3(`worker/yeongnyangi/chapter-retry-policy.js:2-4`), 찻집 3×3, 네오 보강 라운드당 4회 총 8회, 사주 AI 2-스트라이크 환불.

### f. 결과 저장·멱등 키
- 저장소가 상품마다 다르다 [위임 실측]: 서술형 엔진 `ServiceExecutionTransaction.metadata.paidNarrative`, 영냥이 `yeongnyangi_requests`(`worker/lib/yeongnyangi-models.js:7-74`), 네오 `NeoOperationRoomConsultation`(`worker/lib/models.js:1622-1672`), 찻집 원시 컬렉션 `fortune_tea_house_results`, 사주 AI `PaidExecutionRecord`, 서양·베다 `AstrologyAiConsultation`·`VedicAiConsultation`.
- 멱등 방식도 다르다 [위임 실측]: 영냥이는 결정적 `_id` + fingerprint(`worker/yeongnyangi/repository.js:182-199`, 409 `IDEMPOTENCY_CONFLICT`), 네오 후속은 `answerHash`(sha256) + `refineLockToken` CAS, 서술형 엔진은 lease 120초.

### g. 결제 후 잠금 해제·실패 복구
- 정체 정산 `worker/lib/paid-delivery-stuck.js`, `late-usage-settlement.js`, `pass-consumption.js` 는 공용 [위임 실측].
- 복구·등록 레지스트리 `worker/lib/consultation-recovery-registry.js:1-22`(`CONSULTATION_RECOVERY_ADAPTERS`), `:39-87`(`PAID_LLM_DELIVERY_CONTRACT`), `:91-130`(`PAID_LLM_DELIVERY_TESTS`) [위임 실측].
- 영냥이는 cron `*/10` 의 `runYeongnyangiRecovery` 와 `terminal-refund.js`, 찻집은 자체 `settleStuckDelivery`(`worker/routes/fortune-tea-house.js:7390`) [위임 실측].

## 2. 생성 단위 (기능별)

| 기능 | 정본 | 생성 단위 | 분량 상수(자) | 호출 헬퍼 | 근거 |
|---|---|---|---|---|---|
| 연애 비책 | `worker/routes/love-secret-ai.js`(2,471줄) | 그룹(JSON) | 그룹 출력 토큰 12,500 | `callGeminiJsonWithRetry` | `:67, :74, :848, :859` [실측] |
| 신년운세 | `worker/routes/new-year-ai.js`(3,527줄) | 섹션 | 전체 20,000~33,000, 섹션 하한 300 | `callGeminiText` | `:84, :85, :319, :339, :2308` [실측] |
| 인생의 책 / 인생 총운 | `worker/routes/life-book-ai.js`(4,084줄) | 장 1개/요청 | 장 2,000·전체 20,000~46,000 / 장 2,400·최대 60,000 | `callGeminiText` | `:125-132, :138, :1849` [실측] |
| 인연의 서 | `worker/routes/master-love-codex.js`(2,289줄) | 장 1개/요청 | 장 기본 2,400 | JSON + Text 병용 | `:154, :884, :905, :939` [실측] |
| 네오 작전실 | `worker/routes/neo-operation-room.js` | 1차 14챕터, 보강 8챕터, 1챕터/요청 | `minChars` 는 목표일 뿐(전부 allowShort) | `callGeminiText` 직접 | `:1147-1218, :1895, :2179` [위임 실측] |
| 찻집 | `worker/routes/fortune-tea-house.js`(7,484줄) | 그룹 + 체크포인트 | 사주 18,000 / 타로 10,000 / 숙요 14,000 | `callGeminiText` | `:107, :119, :123, :4673-4757, :4961` [위임 실측] |
| 사주 AI(정적 셸) | `worker/routes/fortune.js:5065` | 묶음 5개(12장), 1묶음/요청 | 묶음 1,920 / 2,400 / 2,800 | 자체 엔진 | [위임 실측] |
| 초융합 | `worker/routes/fusion-fortune.js`(625줄) | 그룹, SSE | `worker/lib/fusion-fortune-prompt.js:248-270` | Pro 2 task 포함 | [실측] |
| 영냥이 | `worker/yeongnyangi/` | 큐 메시지 1개 = 장 1개 | 5장 5,500 / 8장 10,000 / 11장 18,000 / 15장 40,000 | `providers/code-destiny.ts` → `callGeminiText` | `queue.js:118-123`, `fortune/reading-policy.ts` [위임 실측] |
| 서술형 엔진 상품(타로 유료 3종·요가 등 17곳) | `worker/lib/paid-narrative-delivery.js`(353줄) | `tasks[]` 의 파트 | task 별 `minChars` | 엔진 기본 또는 자체 `produce` | `:115` [위임 실측] |
| 흑월 | `worker/routes/heukwol.js`(455줄) + `worker/lib/heukwol-report.js` | 미확인 | 미확인 | 라우트에 직접 호출 없음 | [실측: 파일 존재만] |

## 3. 공통부 vs 복제부

| 층 | 대표 상담(연애·신년·인생의 책·인연의 서) | 네오 | 찻집 | 영냥이 | 타로 유료 | 정적 셸 사주 AI |
|---|---|---|---|---|---|---|
| 공급자 호출 | 공통 | 공통 | 공통 | 공통(전용 provider 경유) | 공통 | 공통 |
| 로케일·입력 상한·mock·폴백 | 공통 | 공통 | 공통 | 공통(폴백 없음) | 공통 | 공통 |
| 프롬프트 조립 | 복제 | 복제 | 복제 | 전용(매니페스트 빌더) | 상품별 seed | 복제 |
| 생성 루프·체크포인트 | 복제 | 복제 | 복제 | 공용 큐 파이프라인 | 공용 엔진 | 복제 |
| 품질 검사 | 부품 공통 + 자체 규칙 | 자체 | 자체 | 전용 | 엔진 + verify 훅 | 자체 |
| 저장 모델 | 전용 모델 | 전용 모델 | 원시 컬렉션 | 전용 컬렉션 | 공용 트랜잭션 | 공용 실행 기록 |
| 재시도 횟수 | 제각각 | 제각각 | 제각각 | 정책 파일 1개 | 엔진 고정 | 2-스트라이크 |
| 환불·정체 정산 | 부품 공통 + 자체 분기 | 자체 | 자체 | 전용 | 공용 | 자체 |
| 큐 연동 | `GGUL_DELIVERY_QUEUE`(prepared) | 동일 | 동일 | `YEONGNYANGI_QUEUE` | `GGUL_DELIVERY_QUEUE`(narrative) | fortune 채널 |

판단: **공통은 "모델에 한 번 말 거는 층"과 정산 부품까지**이고, 그 위의 오케스트레이션은 대표 상담·네오·찻집·사주 AI 가 모두 따로 갖고 있다. 줄 수로 보면 복제 쪽이 압도적이다(대표 라우트 5개만 약 19,800줄, 공용 엔진 353줄) [실측: `wc -l`]. 서양·베다 점성 상담은 저장·잠금·재시도·환불이 거의 복제이고 호출 헬퍼만 다르다 [위임 실측].

## 4. 후속 질문

### 네오(지시서의 기준 구현) [위임 실측]
- 경로: `worker/routes/neo-operation-room.js` 라우터 `:2381`, `/start` `:1895`, `/refine` `:2179`, `/retry` `:2297`.
- 횟수: `NEO_REFINEMENT_LIMIT=2`(`worker/lib/neo-refinement-contract.js`). 저장 성공 시에만 `refinementHistory` push 로 소비, 실패는 503 `LLM_ERROR` 로 횟수 보존.
- 과금: 별도 결제 없음(가격 포함). `resolveStartAccess` 로 접근만 재검증.
- 잠금: `llmMeta.refineLockToken` CAS `:2203-2205`, 진행 중이면 202 + Retry-After 3.
- 입력: 선택 항목 12개 × 220자 + 자유 입력 1,800자. 멱등 키는 `answerHash`.
- 출력: **8챕터짜리 "수정 명령서"**(`NEO_REFINED_SECTIONS`), 요청당 1챕터, 202 폴링.
- 컨텍스트: 1차 결과의 **요약** + 이전 답변 + 이미 한 조언 로그 + 공용 `followupSolutionPromptLines`.
- 죽은 코드: `generateRefinedOrder` `:1318-1349` 는 호출부가 없다.

### 다른 상담의 후속 질문 [위임 실측]
| 상담 | 횟수 | 구현 |
|---|---|---|
| 영냥이 | 등급별 0/1/2/6/5/7 | `worker/yeongnyangi/question-followup.ts`. 정의가 `consultation-budget.ts:13`, `question-policy.ts:16` 두 곳 |
| 찻집 | 1회 | `worker/lib/fortune-tea-follow-up-contract.js`, 라우트 `:6671` |
| 초융합 | 3회 | `worker/lib/fusion-followup.js`, 큐 비동기 |
| 연애 비책·인생의 책·카르마 | 상한 미확인 | `worker/lib/expert-follow-up-delivery.js` [실측: 파일 존재] |
| 타로·흑월·인연의 서 | 없음 | - |

전부 가격 포함이며 후속 질문만 따로 과금하는 곳은 없다.

### 공통화 결합 지점
- 네오는 "8챕터 재작성"이라 **후속 질문의 일반형이 아니다.** 일반형은 찻집·영냥이·초융합의 단일 응답형에 가깝다. 네오에서 가져올 것은 횟수 계산, 잠금, 실패 시 횟수 보존, 요약 컨텍스트 원칙이다 [추정].
- `worker/lib/followup-feature-registry.js` 의 `FOLLOWUP_FEATURE_REGISTRY`(6항목)는 **런타임에서 쓰이지 않고 테스트만 소비**한다. 횟수 정본으로 승격할 후보이자, 지금 믿고 쓰면 안 되는 표다.
- `worker/lib/followup-context.js` 는 공용이지만 네오는 쓰지 않는다.

## 5. 분량 규칙과 지시서 충돌

레포 규칙 [실측: `docs/context/ai-and-db.md:122-129`, `CLAUDE.md` 코딩 원칙 17]:
- 하한 ≤ 목표 × 0.8. 영냥이 요청 하한은 0.73~0.81, 거부선은 장·소절 하한 × 0.7.
- **분량 미달은 단독 실패 사유가 아니다.** 보강 1회, 보강본과 마지막 시도는 분량으로 다시 거부하지 않는다. 상한 초과는 결정적으로 자른다.
- 코드 실태: `allowShort` 가 넓게 켜져 있다. `worker/routes/master-love-codex.js:589, :907, :955, :1916`, `new-year-ai.js:2328, :2893`(allowShortDraft), 네오는 전 호출 allowShort [실측/위임 실측].

지시서의 "합계가 목표의 90% 미만이면 부족한 챕터 재생성"은 위 규칙과 **정면 충돌**한다.
- 재생성 횟수 상한이 없으면 "결과가 안 나오는 것이 최악"이라는 원칙을 깬다.
- 90% 는 레포 하한(목표 × 0.8 이하)보다 엄격하다.
- 추천 해석: "90% 미만이면 부족한 챕터를 **1회 보강**하고, 그래도 모자라면 그대로 전달한다. 거부선은 목표 × 0.7 부근의 기존 값을 쓴다." 결제·환불 판정에 닿으므로 사용자 결정 사항이다.

부수 충돌:
- 지시서 최고 단계(26,000자 이상, 14~16장)는 `PAID_LLM_PARTS_PER_REQUEST=1` 때문에 최소 14~16회 왕복이다. 스트리밍이 아니라 폴링·큐 전제로 설계해야 한다.
- 지시서 가격 단계(5,900~29,900원)는 영냥이 단계(10,000~70,000원, `worker/lib/paid-feature-registry.js:207-233` [위임 실측])와 다르다. 영냥이 장 수·분량 표를 그대로 빌릴 수 없다.

## 6. 삽입 지점

**Trait-First** [실측: `docs/context/trait-first.md:1-60`]
- 프롬프트에 사주 성향 근거 줄을 주입하는 장치다. 장 구조·완성 판정·결제·전달 경로는 바꾸지 않는다.
- 정본 `worker/lib/trait-profile/`(`assembleTraitProfile`, `traitFact`), `signature-counsel.js`, `natal-trait-evidence.js`. 스위치 `NATAL_TRAIT_FACTS_V1`.
- 시작 시 만든 줄을 글자 그대로 저장한다(`context.traitLines`, `deliveryMeta.traitLines`). 줄 생성이 실패하면 그 줄만 빠지고 상담은 나간다.
- 공통 틀에서는 "seed 단계에서 traitLines 를 만들어 저장하고 프롬프트에 붙이는 훅" 하나로 수렴시킬 수 있다 [추정]. 체계 추가 절차는 문서 `:41-50`.

**life-calibration** [실측: `docs/context/life-calibration.md:46-70`]
- `worker/lib/consultation-life-history.js` 가 동의·본인 프로필·캐시·해시를 확인한 뒤 **특정 그룹/장 한 곳에만** 경험 블록(`optionalPrompt`, 약 600 토큰 한도)을 넣는다.
- 개인화 요청은 응답 캐시·컨텍스트 캐시·Workers AI 폴백에서 제외된다. 생성 후 모순 가드가 있다.
- 소비자 6종(사주 AI, 네오, 찻집, 인연의 서, 초융합, 영냥이)이 각자 다른 함수에서 호출한다. 공통 틀에는 "어느 파트에 넣을지"를 설정 값으로 받는 자리가 필요하다 [추정].
- 추가 분류·재생성 호출은 없으므로 비용 구조는 그대로다.

**화자 웹툰 레이어** [실측: `docs/context/narrator-webtoon-result-spec.md:120-135, :185-195`]
- LLM 파이프라인 밖, 프런트·저장 템플릿 계층이다. 엔진 원문은 바꾸지 않는다.
- "유료 LLM 본문에는 화자 레이어를 덧대지 않는다. 챕터 머리 인사 1줄만 템플릿(N5)".
- 구현은 app 쪽뿐이다(`app/components/webtoon/NarratorWebtoon.tsx`, `PageReaderChrome.tsx`). worker 쪽 narrator 파일은 없다 [실측: grep 0건].
- 공통 틀에서는 결과 렌더 단계에 챕터 머리 1줄을 붙이는 정도로만 결합한다.

## 7. 가드·인벤토리 [위임 실측]

| 가드 | 무엇을 막는가 | 주의 |
|---|---|---|
| `scripts/audit-ai-locale-calls.mjs --check` + `config/ai-locale-call-inventory.json` | 미등록 LLM 호출 | CI(`ai-locale-gate.yml:82`)와 `check:payment-preflight` 에서만 돈다. **로컬 `check:fast` 에는 없다** |
| `verify:ai-locale-pipeline`, `verify-ai-locale-provider-contract.mjs` | 로케일 지시·금칙어 누락 | 금칙어는 `llm-leak-guard.js` 경유 |
| `verify:paid-llm-delivery` | 결제+LLM 을 함께 쓰는 워커 파일이 `PAID_LLM_DELIVERY_CONTRACT` 에 없으면 실패 | `RETRY_FIRST_POLICY`·`KNOWN_*` 목록은 레지스트리가 아니라 **검증기 안**에 있다 |
| `verify:paid-llm-queue-coverage` | PREPARED/INTENT·큐 서비스·로더 누락 | - |
| `scripts/lib/paid-delivery-inventory.mjs:15-54` | 전달 어댑터 인벤토리 | - |
| `verify:llm-generation-resilience`(1,343줄), `verify:llm-token-usage`, `verify:llm-client-timeout-budget` | 분량·토큰·타임아웃 예산 회귀 | - |
| `__tests__/ui/gemini-input-token-limit.test.mjs:86-97` | 입력 50,000 토큰 상한 | - |
| `verify:ai-prompt-billing-policy`, payment-freeze, paid-gate-price-coverage | 결제 정책 | 동결 매니페스트 절차 |
| `verify:worker-size`(10 MiB), `verify:worker-no-undef` | 워커 크기·미정의 심볼 | 새 상품이 워커를 키운다 |
| mock 정본 `__tests__/__mocks__/llm-client.js`, `scripts/lib/mock-network-guard.cjs` | 테스트 중 실호출 | - |

새 유료 LLM 상품 1개를 넣을 때 손대는 곳은 약 17군데다(라우트 등록 `worker/index.js:398, :434-455, :1745` → 공용 클라이언트 → 인벤토리 갱신 → leak-guard → 레지스트리 3종 → retry-first → 전달 인벤토리 → 큐 등록 → 카탈로그·가격). 서술형 엔진을 써도 하드코딩 목록이 남는다: `worker/routes/paid-narrative-retry.js:31-35`, `paid-narrative-adapters.js:6-20, :37-113`, `checkpoint-refund-guard.js:34`, `consultation-recovery-registry.js`.

## 8. Phase 2 결론

| 그대로 재사용 | 추출 필요 | 새로 만들어야 함 |
|---|---|---|
| `callGeminiText`·`callGeminiJsonWithRetry`·`callLLM`(로케일, 입력 상한, mock, 폴백, 타임아웃 예산) | 프롬프트 seed 계약(`tasks[]`)을 상품 설정에서 읽는 계층 | 상품 설정 1개 → 위 17개 등록 지점을 채우는 단일 원장(또는 원장에서 목록을 파생시키는 생성기) |
| `PAID_LLM_PARTS_PER_REQUEST`, `llm-budget.js` | `fallbackMinChars × 0.3`, allowShort, 보강 1회 규칙(지금은 라우트마다 복제) | 가격 단계별 장 수·분량·후속 횟수 표(5단계) |
| `paid-report-quality.js`, `llm-leak-guard.js` | 후속 질문 공통형(횟수·잠금·실패 시 횟수 보존·요약 컨텍스트) | 스트리밍 표시(원한다면). 지금은 초융합·수호 채팅에만 있다 |
| `paid-delivery-stuck.js`, `late-usage-settlement.js`, `pass-consumption.js` | Trait-First·인생 보정 삽입 훅을 seed 단계 공통 자리로 | 설정 누락을 fail-closed 로 잡는 검증기 |
| 큐 2종, `consultationChannel`, DLQ | 영냥이 파이프라인의 범용 부분(이름·매니페스트 빌더가 영냥이에 결합) | - |
| `runPaidNarrativeDelivery` 본체 | 엔진 주변 하드코딩 목록 4곳 | - |

위험:
1. **엔진 선택.** 서술형 엔진은 가볍고 `tasks[]` 구조가 설정에 맞지만 파트당 시도 수가 고정이고 장 단위 재시도·환불이 영냥이만큼 정교하지 않다. 영냥이 파이프라인은 완비됐고 이미 3개 서비스가 재사용하지만 이름·컬렉션·매니페스트가 영냥이에 묶여 있다. 둘을 섞으면 세 번째 엔진이 생긴다.
2. **가드가 로컬에서 안 문다.** 인벤토리 가드는 CI 에서만 돈다. 새 호출을 넣고 `check:fast` 만 통과시키면 push 뒤에 깨진다.
3. **결제 동결.** 카탈로그·가격·레지스트리 변경은 payment-freeze 절차와 RED 등급이다.
4. **기존 상품 이전 금지.** 대표 상담을 공통 틀로 옮기는 것은 Phase 2 범위 밖으로 두는 편이 안전하다. 저장 모델이 달라 구매 기록 보존 규칙에 닿는다.
5. **문서가 낡았다.** `docs/LLM_AND_AI_POLICY.md:51, :87` 이 가리키는 `saju-premium-chapters.js`, `worker/lib/premium-chapter-json-contract.js` 는 없다 [실측: `wc` 실패, `git ls-files` 미존재]. 문서를 설계 근거로 쓰면 안 된다.
6. **워커 크기.** 상품을 라우트로 계속 추가하면 10 MiB 한도에 닿는다. 설정 기반이면 이 압력이 줄어든다 [추정].

## 예상과 달랐던 점

- 지시서가 전제한 "스트리밍 표시"는 유료 상담 대부분에 없다. 202 폴링이 표준이다.
- 후속 질문 레지스트리가 있지만 런타임에서 쓰이지 않는다.
- 문서가 가리키는 공용 챕터 계약 파일 2개가 존재하지 않는다.
- 재시도 횟수가 문서("자동 3 + 수동 2")와 코드(자동 3 + 시스템 2 + 수동 3)에서 다르다.
- 네오 후속 질문은 단일 답변이 아니라 8챕터 재작성이다.
- 이름이 영냥이인 큐·컬렉션을 이미 꿀꿀운세 쪽 서비스 3개가 쓰고 있다.

## 확인하지 못한 것

- 하위 에이전트 4건의 줄 번호·수치 전부(위 [위임 실측] 표기분). 결정에 쓰기 전에 표본 재확인이 필요하다.
- `worker/lib/consultation-recovery-registry.js` 본문(읽기 명령이 앞선 오류로 출력되지 않았다).
- 흑월(`worker/lib/heukwol-report.js`)의 호출 헬퍼와 생성 단위.
- 관문 완화(2번째 × 0.6, 마지막 × 0.3) 규칙의 코드 위치. `paid-report-quality.js`·`premium-length-gate.js` 에서 찾지 못했다.
- `worker/lib/expert-follow-up-delivery.js` 의 후속 질문 상한. 상수 이름 grep(`MAX_FOLLOW_?UPS?|FOLLOW_UP_LIMIT|followUpLimit`) 0건.
- App Router 유료 상담의 "dp 코어" 위치(`app/_dp`, `lib/dp` 0건).
- 가드·테스트를 실제로 실행한 결과. 하나도 돌리지 않았다.
- 실제 생성 품질·분량 분포. 과금 호출 금지라 측정하지 않았다.

## 사용자 결정이 필요한 질문 후보

1. 공통 틀의 기반: 서술형 엔진 확장(추천, 변경 폭이 작고 `tasks[]` 가 설정에 맞음) / 영냥이 큐 파이프라인 일반화 / 새 엔진.
2. 분량 규칙: "90% 미만 재생성"을 레포 규칙대로 "보강 1회 후 그대로 전달"로 낮출지(추천), 지시서대로 둘지. 후자면 재생성 상한과 환불 기준이 필요하다.
3. 진행 표시: 202 폴링 유지(추천) / 스트리밍 신설.
4. 후속 질문: 가격 포함 유지와 단계별 0·1·2·3·5회 확정 여부. 형태는 단일 응답형(추천)인지 네오식 재작성형인지.
5. 신규 상품의 실패 정책: retry-first(7일) 그룹에 넣을지, 즉시 환불 그룹에 넣을지.
6. 가격 단계: 지시서 5단계(5,900~29,900원)와 기존 영냥이 단계(10,000~70,000원)의 관계.
7. 기존 대표 상담을 공통 틀로 이전할지. 추천은 신규 상품만 적용하고 이전은 별도 과제로 두는 것.
8. 런타임 미사용 `FOLLOWUP_FEATURE_REGISTRY` 와 죽은 `generateRefinedOrder` 정리 여부(삭제는 별도 변경).
