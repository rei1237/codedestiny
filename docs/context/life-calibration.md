# 인생 보정(Life Calibration) — 설계 근거와 규칙

2026-12-01 코드 기준. P1 저장·선택 동의, P2 입력 화면, P3 결정적 래퍼, P4 서버 계산과 실제 사주 상담 경로가 구현돼 있다. 인생 경험 수집·상담 반영의 기본 플래그는 OFF다.
출시 판단은 아래 개인정보 선행 조건과 각 소비자의 실제 호출·복구 검사에 따른다.

## 한 문장 원칙

엔진의 계산은 바꾸지 않는다. 사용자가 알려 준 과거 경험은 **해석 레이어에서만** 보정 신호로 쓴다.

- 원국 판정(격국·진가종·강약·조후·용신)은 읽기만 한다. 경험은 대운·세운 해석의 강조와 예시에만 쓴다.
- `calculateLocalResult()`(`app/saju/animal-destiny/lib/sajuAdapter.ts:284`, 미export)와 6개 엔진 코드는 수정하지 않는다. 연도 신호는 래퍼로만 꺼낸다.
- KASI prefetch 와 `normalizeSaju.ts` 에 timezone 을 넣지 않는다.
- 결제 실행 파일은 건드리지 않는다.

## 기존 장치와의 관계 — v1 을 확장한다 (2026-11-28 결정)

사주 한정 "과거 경험 보정 v1" 이 이미 있다. 새 기능은 이를 대체하지 않고 넓힌다.

| 항목 | 현재(v1) | 확장 |
|---|---|---|
| 정본 모듈 | `lib/saju/experience-calibration.mjs` (`CALIBRATION_VERSION='experience-calibration-v1'`) | 정책·분류의 정본으로 유지 |
| 결과 분류 | good·bad·mixed·ordinary·unsure·skip | 그대로 |
| 강도 | 1~3 | 그대로 |
| 분야 | career·business·money·relationship·study | family·relocation·social·other 를 forward-add. **건강은 만들지 않는다** |
| 정책값 | `CALIBRATION_POLICY` shrinkK 4, cap 0.15, minSignals 3, minYears 2, maxEntries 40, noteMax 80 | 그대로. 마스터 프롬프트의 k=2·valence ±3 은 채택하지 않음 |
| 저장 | 정적 셸 사주 AI: localStorage(`js/saju-engine.js` `_sajuPromptCalibStorageKey`, payload v2). 영냥이 `saju_tuna`: 주문마다 설문(`app/yeongnyangi/_components/ExperienceSurvey.tsx`) | 서버 `life_events`(동의 후). localStorage v2 는 동의 뒤 1회 업로드 경로 |
| 프롬프트 주입 | `worker/lib/saju-calibration.js` → `worker/lib/saju-ai-prompt.js` `buildSajuAIPrompt({calibration})`; 영냥이 `worker/yeongnyangi/fortune/saju/experience.ts` fact | 공통 블록 헬퍼(아래)로 다른 기능에 opt-in |

🔴 영냥이 결제 fingerprint(`worker/yeongnyangi/service.ts:231`)는 이미 `experienceKey` 를 포함한다. 서버 저장값을 자동으로 붙이면 주문 동일성이 바뀐다. 1차에서는 영냥이 결제 경로를 바꾸지 않는다(주문 설문 유지, 저장값으로 미리 채우기만 검토).

## 데이터 모델 (P1b 구현 2026-11-28, 플래그 OFF)

forward-add 만 한다. 기존 문서·필드의 의미를 바꾸지 않는다. 마이그레이션 없음.

- `LifeEvent` → `life_events`, `schemaVersion: 1`
  - 모델 `worker/lib/life-calibration-models.js`, 입력 검증 정본 `lib/life-calibration/life-events.mjs` `normalizeLifeEvents`(엄격 파서: skip 거부, good/bad/mixed 는 분야 필수, 같은 (연, 월, 분야) 중복 거부, 출생 연도~KST 올해, 최대 12건).
  - 필드 `userId(문자열), profileId, year, month?, domain?, outcome, intensity, certainty, source(v1: volunteered|prompted), channel("profile_form"|"diary"|"monthly_checkin"|"legacy_local"), noteCipher?`. v1 `source` 의 뜻을 바꾸지 않으려고 입력 경로는 `channel` 로 따로 둔다.
  - 메모는 `pii-crypto` `encryptBoundSecret`(purpose `life-event-note`, binding `<userId>:<profileId>`)로만 저장. 키가 없으면 503 `NOTE_ENCRYPTION_UNAVAILABLE` — 평문 대체 없음.
  - 인덱스 `{userId, profileId}`, `{profileId, year}`. 저장은 프로필 단위 전체 교체(화면이 병합해서 보낸다).
- `LifeCalibration` → `life_calibrations`(프로필별 파생 캐시 한 건).
  - `sourceHash`는 계정·본인 프로필·동의 시각 및 버전·계산에 쓰이는 출생정보와 위치·정규화한 사건·정책 및 래퍼 버전의 SHA-256이다. 결과 안의 기존 `inputHash`는 엔진 신호까지 포함하며 별도 의미를 유지한다.
  - 경험 저장 성공 후 승인된 생성 경로에서 계산한다. GET은 일치하는 캐시만 읽고 없으면 `calibration: null`을 돌려준다.
- `LifeCalibrationConsent` → `life_calibration_consents`, `_id = userId`. `consent`(최신) + `history[]` `{granted, at, source, version, age14Attested}`. 문구 버전 `LIFE_CALIBRATION_CONSENT_VERSION`; 버전이 바뀌면 다시 동의를 받는다.
- `ProfileCard.isSelf`(선택 Boolean) forward-add. 쓰기는 `POST /api/life-calibration/self` 만 하며 계정당 한 장만 true.
- Mongo 관례: `connectDb`·`withMongoRetry`(`worker/lib/db.js`), `scopedModel`. read preference 헬퍼는 없다.
- API `worker/routes/life-calibration.js` (`/api/life-calibration`): `GET|POST /consent`, `POST /self`, `GET|PUT|DELETE /events?profileId=`. 플래그 OFF 면 전부 404, 로그인 필수, 동의 없으면 403, 본인 카드가 아니면 403. 테스트 `__tests__/worker/life-calibration.test.js`.

### 동의·철회·파기 흐름

- 인생 경험을 처음 입력하는 순간에만 선택 동의 바텀시트. 거부해도 기존 서비스 동일.
- 동의 없으면 API 403, 입력 UI 비노출.
- 철회: `life_events`·`life_calibrations` 를 즉시 hard delete 한다(soft delete·배치 없음 — 보관 기간을 따로 둘 이유가 없다). 동의 이력은 남는다.
- 연쇄 삭제 추가 지점(실측)
  - 프로필 삭제 `handleDeleteProfile`(`worker/routes/profile.js`) — 카드 삭제 뒤 best effort 로 반려 캐릭터와 `life_events`·`life_calibrations` 를 지운다(실패해도 삭제는 성공). 모델 import 대신 네이티브 컬렉션 이름으로 지운다 — 모델 동적 import 는 db mock 테스트에서 mongoose 버퍼링으로 멈춘다.
  - 회원 탈퇴 `handleWithdraw`(`worker/routes/auth.js`) — `life_events`·`life_calibrations` 는 `userId`, `life_calibration_consents` 는 `_id` 로 지운다.
- 이미 생성·구매한 상담 결과는 유지한다(보관함 보존 정책). 이후 결과에만 반영하지 않는다.
- 로그·에러 리포트에 메모 원문 금지. 관리자 화면에서도 기본 마스킹.

### 입력 대상 제한

- 1차는 본인 프로필(`isSelf`)만. 타인 프로필은 제3자 정보 동의 설계가 필요하므로 별도 결정.
- 만 14세 미만: 가입 단계에서 이미 차단(`worker/lib/validation.js:160`, `worker/routes/auth.js:2716`). 기존 `guardianConsent` 계정은 로그인 차단. 동의 API 는 `legalConsents.age14AttestedAt` 이 있거나 요청이 `age14Attested: true` 를 보낼 때만 받는다(없으면 403 `AGE14_ATTESTATION_REQUIRED`).

## 엔진별 연도 신호 (P3)

모든 래퍼는 순수·결정적 함수. 기준 연도는 인자로 받는다(시간·랜덤 의존 금지). 위치는 `lib/life-calibration/`(서버 전용 엔진은 `worker/lib/life-calibration-signals.js`). 🔴 `lib/calibration/` 은 `.gitignore` 의 `calibration/`(관상 측정용 사용자 사진 커밋 금지 규칙)에 걸려 커밋되지 않으므로 쓰지 않는다.

| 엔진 | 쓸 함수 | 비고 |
|---|---|---|
| 사주 | `daeun()` `lib/korean-calendar/daeun.js:204`, `sexagenaryPillar` `lib/saju/experience-calibration.mjs`, `tenGodForStem` `app/saju/animal-destiny/engine/localSajuCalculator.ts:1138`, `buildLuckNatalInteractions` `worker/lib/life-book-ai-saju.js:480`, `evaluateLuckDynamics` `lib/saju/luck-dynamics.mjs:53`, 용신 `analyzeNatalCore().yongsinMethods` | `calculateNewYearFortuneData`(new-year-ai.js)는 테스트 export 뿐이고 DB 를 import 하므로 쓰지 않는다 |
| 자미두수 | `yearFlowTheory(chart, year)` `app/_lib/ziwei-year-flow.ts:158` | 유년 명궁 + 사화. 월 단위 함수 미확인 |
| 서양점성술 | `AstroTransits.period` `js/core/astro/transits.js:398` + 서버 `createSwissTransitLonsAt` `worker/lib/swiss-ephemeris.js:1195` | 일식표가 2036-08 까지 — 그 뒤 연도는 일식 신호 제외 |
| 베다 | `buildVimshottariDasha(moonLon, birthUtc, now)` `worker/lib/vedic-derived-calculations.js:172` | 서버 Swiss 차트 필요 |
| 숙요 | `calculateSukuyoForMoment`(`worker/lib/sukuyo-astronomy.js`) + 출생 수 거리 | `buildSukuyoYearlyFortuneResultV2` 점수는 출생 정보 시드 해시(천문 근거 없음, 2026-11-28 userId 시드 제거)라 보정에 쓰지 않는다 |
| 타로 | — | 연도 신호 없음. LLM 블록에는 과거 경험·패턴 요약만 |

### P3 래퍼와 P4 서버의 연결

- 집계 `computeLifeCalibration({events, signals})` `lib/life-calibration/life-calibration.mjs` — 버전 `life-calibration-v1`, 정책 id `life-calibration-policy-v1`. 정책값은 v1 `CALIBRATION_POLICY` 를 그대로 읽는다(shrinkK 4, cap 0.15, minSignals 3, minYears 2). 식도 v1 과 같다: factor = clamp(raw × n/(n+4)) × 0.15, raw = (일치−불일치)/n. 강도 가중 없음. 마스터 프롬프트의 k=2·valence ±3 은 채택하지 않았다.
- 결과: 엔진별 `overall`·`byDomain`(확장 분야 family·relocation·social·other 포함) + 분야별 엔진 나열 `domains`. 각 요약은 n·agree·disagree·years·direction·confidence(같은 방향 비율, 정확도 아님)·status(insufficient|applied)·factor·conflictFlag. 신호가 아닌 사건은 `unused` + 이유 코드(mixed-signal·not-a-signal:*·uncertain-memory·year-unavailable·boundary-ambiguous·neutral-period). 사용자 문구는 만들지 않는다.
- `conflictFlag` = 불일치 방향 + 불일치 ≥ 3 + confidence ≥ 0.7 + 서로 다른 해 ≥ 2(`LIFE_CALIBRATION_POLICY` 에서만 조정).
- 캐시: `lifeCalibrationInputHash`(`lc1-` + stableHash, 이벤트·키 순서 무관, 메모·channel 제외, 엔진 래퍼 버전·신호 포함) → `lifeCalibrationCacheFields` 가 LifeCalibration 모델의 inputHash·engineVersions(+aggregate)·result 를 만든다. computedAt 은 호출자가 넣는다(모듈은 시계를 읽지 않음).
- 엔진 래퍼 상태 (신호 모양 `{engine, version, status, reason?, years:{y:{tone}}, months:{'y-m':{tone, periodYear}}}`):
  - 사주 `sajuYearSignals` `lib/life-calibration/saju-signals.mjs` — 가능. v1 `analyzePeriods`·`resolveTones` 의 reading 판단을 그대로 쓴다(입춘·교운 경계 포함). 동결된 `analyzeNatalCore` 결과 + `cyclesFromDaeun(daeun())` 필요. 위 표의 `tenGodForStem`·`buildLuckNatalInteractions`·`evaluateLuckDynamics` 는 쓰지 않았다(v1 판단이 정본).
  - 자미두수는 실제 명반의 `yearFlowTheory` 결과를 사용한다. expand→유리, guard→불리, mixed·calm→중립은 개발 정책이다. 한국 달력 코어의 음력 1월 1일 양력 날짜로 설을 찾는다. 설을 포함한 달 또는 월을 모르는 해는 전년과 당년의 판단이 다르면 ambiguous다.
  - 베다는 로컬 Swiss의 사이드리얼 달·상승점 황경, 출생 UTC와 기존 마하·안타르 다샤 기간을 사용한다. 사건 월은 UTC 기준으로 범위를 잡고, 월 안에서 다샤가 바뀌면 ambiguous로 둔다. 열두 달 판단이 모두 같을 때만 연 신호를 쓴다. 상승궁 기준 1·5·9궁 +1, 6·8·12궁 −1은 해석용 개발 정책값이며 통계적 정확도를 나타내지 않는다. 누락 좌표와 계산 기간 밖은 unavailable이다.
  - 숙요 `sukuyoYearSignals` — 조건부. 27수 순행 거리(`judgeDayFortune` 자리 등급)만 쓴다. 🔶 해마다 어느 시각의 달을 볼지(anchor) 미결정이라 호출자가 `yearMoonLongitudes`+`anchor` 를 넘기지 않으면 unavailable(`year-mansion-anchor-undecided`).
  - 서양 `westernYearSignals` `lib/life-calibration/western-signals.mjs` — unavailable(`no-server-safe-pure-transit-path`). `AstroTransits` 는 정적 셸 전역, Swiss 는 비동기 WASM·env 의존. 붙일 때도 일식표 끝(2036-08) 뒤는 외삽하지 않는다.
  - 타로 — 제외. 신호가 없는 엔진은 `no-adapter-input` 으로 채운다.
- 테스트 `__tests__/ui/life-calibration-engine.test.mjs`: v1 집계와 수치 일치, 결정성·해시, 수축·상한, minSignals·minYears, 충돌 임계값, unavailable 처리, 래퍼가 입력을 바꾸지 않음, import 허용 가드(DB·env·http·swiss·LLM·`calculateLocalResult`·시계·난수 금지), 플래그 OFF 동일성(`lifeCalibrationOn` 기본 OFF + 런타임 코드가 보정 모듈을 import 하지 않음 — P4 에서 소비자를 붙일 때 이 허용 목록을 함께 갱신).
- P4가 프로필의 원국·대운·명반·차트를 먼저 읽어 위 래퍼에 전달한다. 사주는 실제 시간대가 있으면 경도 미입력 시에도 그 시간대의 민간시를 유지하고, 베다는 출생 시각·위경도·시간대를 모두 요구한다.

## 충돌 처리 규칙

- 보정값은 별도 층이다. 결과는 "기본 해석" + "당신의 경험 반영" 두 층으로 보이고, 기본 점수를 덮어쓰지 않는다.
- 경험이 기본 판정과 반대로 강하게 일관되면 `conflictFlag`. LLM 은 조후·통관·대운 배경으로 재해석하고, 어느 쪽도 "틀렸다"고 하지 않는다.
- 활성 임계값은 `LIFE_CALIBRATION_POLICY`의 불일치 3회·서로 다른 해 2개·일관성 0.7이다.

## LLM 주입 패턴 (P4)

- 공통 주입 지점(`lib/llm-client.ts` `applyOutputLocale`)에는 넣지 않는다. 모든 기능의 캐시 키가 바뀌고 프롬프트 바이트 고정 테스트가 깨진다.
- 기존 패턴을 따른다: 기능별 opt-in 블록 헬퍼(예 `buildShinsalFactsBlock` `lib/saju/shinsal-facts-block.mjs`) + 소비자 CSV 롤아웃(`ENGINE_ROLLOUT_FLAGS`, `worker/lib/engine-rollout.js`). 이 기능의 키는 `LIFE_CALIBRATION_V1` — `lifeCalibrationOn(env, id)`(`worker/lib/engine-rollout.js`). `ENGINE_ROLLOUT_FLAGS` 에 넣지 않았으므로 기본 OFF. 소비자 id: `api`(P1b), 이후 LLM 소비자별 id.
- 블록 ≤ 600 토큰. 동의·데이터가 없으면 블록 자체를 넣지 않는다(빈 블록 금지). 플래그 OFF 면 프롬프트 바이트 동일.
- 모순 가드: 규칙 기반으로 연도+긍부정 표현 추출 → 위반 문장만 결정적 중립 치환(재생성 계층은 만들지 않는다 — 코딩 원칙 6, P4 결정). 결제 결과 보장 계약(`docs/context/ai-and-db.md`)을 따르며 결과를 막지 않는다.
- 통과해야 할 가드: `config/ai-locale-call-inventory.json`(`scripts/audit-ai-locale-calls.mjs`), `verify:paid-llm-delivery`, 프롬프트 바이트 고정 테스트, CMS 카탈로그 커버리지, `verify-i18n-no-hardcoded-korean`.

### P4 구현 (2026-11-28, 플래그 OFF)

- 서버 계산 `loadSelfLifeCalibration`은 동의와 소유권을 확인한 뒤 메모를 제외한 사건 projection으로 sourceHash를 구한다. 같은 해시로 캐시가 적중하면 원국과 엔진을 호출하지 않는다. 미스일 때만 계산하며 저장 직전에 동의 회차와 입력을 다시 읽는다. 동의 철회·입력 교체·본인 카드 전환과 캐시 쓰기는 동의 문서의 조건부 갱신을 포함한 트랜잭션으로 직렬화한다. 엔진 예외가 들어간 결과는 재사용할 캐시에 저장하지 않는다.
  - 엔진 하나가 던지면 그 엔진만 `unavailable: engine-error`(로그에는 엔진 이름·오류 코드만). 성별 없음 → 사주·자미 `gender-required`, 시각 모름 → 자미·베다 `birth-time-required`, 장소(위경도·tz) 없음 → 베다 `birth-place-required`.
  - **숙요는 계속 unavailable**(연도 anchor 미결정), **서양은 계속 unavailable**(서버 경로 없음). 결정 전까지 대조에 쓰이지 않는다.
  - `GET /api/life-calibration/calibration?profileId=`는 유효 캐시만 반환한다. `GET /api/life-calibration/timeline`은 로그인 계정의 본인 카드에서 연·월·분야·체감·입력 경로만 projection으로 읽으며 선택적 profileId를 검증한다. 둘 다 최신 동의가 필요하고 no-store다.
- 블록 `lib/life-calibration/personal-history-block.mjs` `buildPersonalHistoryBlock(calibration)`: 결정적·≤600 토큰(넘으면 오래된 사건 줄부터 빼고, 그래도 넘으면 블록 없음). 엔진이 대조에 쓴(`used`) 사건만 (연도, 분야)로 모으고 같은 칸에 좋음·힘듦이 섞이면 버린다. 건강 분야는 받지 않는다. "직접 적은 기억·약한 참고 가중치"로만 설명하고 정확도·적중·운명 표현과 수치 노출을 금지한다.
- 첫 소비자 = **사주 AI 상담(`saju-ai`)만.** 신살 블록과 같은 계약:
  - 핀 `result.lifeCalibration = 'life-calibration-v1'`은 새 기록에만(`selectLifeCalibration`), 생성·재시도·재개는 `lifeCalibrationPinned`. 키 없는 기존 기록은 영구 off, 플래그를 비우면 핀이 있어도 off(킬 스위치).
  - 블록은 payloadHash·promptDigest·기록 선점 **뒤**에 `attachSajuAILifeHistoryBlock` 이 붙이고 접두사(`buildSajuAISectionPromptPrefix`)에 들어간다. 해시·저장 결과·캐시 접미에 넣지 않아 플래그를 바꿔도 409 가 나지 않는다. 계산 모듈은 동적 import 라 OFF 경로는 읽지 않는다. 동의 없음·계산 실패·예산(`SAJU_AI_SHINSAL_PROMPT_BUDGET`) 초과는 블록만 뺀다.
  - 🔴 클라이언트 v1 보정(`calibration` 본문 필드)은 건드리지 않았다. 다만 `SAJU_GYEOKGUK_AUTHORITY_V2:'true'` 에서 새 실행은 `buildPinnedSajuPrompt` 로 다시 빌드되어 클라이언트 `calibration` 을 쓰지 않는다(실측: calibrationApplied 0) — v1 클라이언트 경로는 새 실행에서 사실상 죽어 있다. 서버 경로가 `calibration` 필드를 거치지 않는 이유이기도 하다(그 필드는 payloadHash 에 들어가 플래그 전환 때 409).
- 모순 가드는 같은 연도와 분야를 명시한 단일 과거 단정이 자기 보고와 충돌할 때만 그 문장을 고친다. 인용·부정·가정·다중 연도·다른 분야·복합 감정은 그대로 두며, 같은 그룹 안에서 같은 경험을 중복 교정할 때만 짧은 교정문의 반복을 정리한다.
  - 🔴 중립 문장은 공백 뺀 24자 미만으로 둔다: `hasRepeatedReportPassage` 가 24자 이상 문장이 챕터 사이에 되풀이되면 결과를 버리기 때문이다(처음 쓴 긴 문장이 mock 에서 실제로 503 을 냈다). 테스트가 모든 분야에서 길이를 잰다.
- 테스트: `__tests__/worker/life-calibration-compute.test.js`(동의·본인·사건 없음, 캐시 miss/hit/입력 변경, 엔진 실패 격리, 실제 사주 엔진 경로, 블록 결정성·토큰 상한·메모 미포함·금지어, 가드 치환·무해 입력), `__tests__/worker/life-calibration.test.js`(GET /calibration), `__tests__/worker/saju-paid-delivery-recovery.test.js`("life history block": OFF·다른 id 바이트 동일, ON 그룹마다 한 번·해시 동일·저장 안 함, 동의 없음·실패·킬 스위치, 가드 치환은 핀 기록만), 허용 목록 `__tests__/ui/life-calibration-engine.test.mjs`.
- 남은 소비자(TODO, 각자 별도 작업): `neo`, `tea-house`, `love-codex`, `fusion`, `yeongnyangi`. 영냥이는 결제 지문(`service.ts` 231행 부근)에 닿지 않는 지점에 붙여야 한다.

## 플래그

- 서버는 `env.LIFE_CALIBRATION_V1`의 쉼표 구분 소비자 ID를 읽는다. 미지정 또는 빈 값은 OFF다. 클라이언트 입력은 `lib/life-calibration/flags.mjs`와 정적 셸 미러에서 제어한다. 단계적 출시에는 해당 소비자 ID만 사용하고 철회 시 서버 ID를 제거한다.

## 화면 (P2·P5·P6)

- 입력: 프로필 저장 직후 "한 걸음 더"(건너뛰기 가능), 인생 그래프 SVG + 목록 입력 대안 모드. 터치 타깃 44px 이상, 색만으로 좋음/힘듦을 구분하지 않음, `prefers-reduced-motion` 존중, transform·opacity 애니메이션만.
- 즉시 피드백 "당신의 패턴" 한 줄은 템플릿 문장(LLM 호출 없음).
- 정적 결과 오버레이: `js/saju-engine.js` `renderLifeGraph`(canvas)·`renderDaewun` 위에 ★/☾ 마커. 그래프와 대운표는 모두 `attachKasiDaewunBridge` 를 거친 KASI `daeun()` 값을 쓴다(2026-11-28 재확인, lunar-javascript 로더는 이미 제거됨).
- 다이어리 "나의 흐름": 다이어리는 localStorage 전용이고 프로필 구분이 없다(`lib/diary/diary-store.js`, `lib/diary/diary-ext-store.js`). 서버 타임라인을 읽어 보여 주는 읽기 전용 탭부터. 확장 지점 `app/diary/page.tsx`, `DiaryDayView.tsx`. 큐레이션은 i18n authored 템플릿 라이브러리.
- 캐릭터: 꿀꿀 운세는 연이, 영냥이 브랜드는 영냥이. 브랜드는 라우트 prefix 와 `'ggulggul'|'yeongnyangi'` prop 으로 구분(중앙 헬퍼 없음). 사용자 문자열은 전부 i18n 키(`i18n/authored/<ns>-NN.json`, `useTPick`).

## P2 입력 UX (구현 2026-11-28, 플래그 OFF)

- 라우트 `/profile/life/?profileId=<id>` (`app/profile/life/`). `layout.tsx` 가 noindex·canonical `/profile/life/` 를 걸고, `/profile` 비공개 prefix 라 sitemap 에 들어가지 않는다.
- 흐름: 로그인 확인 → 동의 시트(처리방침 초안 문구, 만 14세 확인) → "본인 카드" 선택(`isSelf`) → 인생 그래프 SVG(연도 탭) / 목록 보기 전환 → 항목 편집 시트(영역·좋았어요/힘들었어요/둘 다·강도·확실도·메모 80자 이하) → 저장(`/api/life-calibration/events`). 상태 문자열: loading·signin·consent·self·edit·error.
- 클라이언트: `app/_lib/life-calibration-client.ts`(API, 오류 코드별 안내), `lib/life-calibration/input-state.mjs`(순수 상태·검증), `note-sensitive-keywords.mjs`(메모에 질병·종교·정치·범죄 낱말이 있으면 확인 창만, 저장을 막지 않음). 메모 본문은 로그에 남기지 않는다.
- 사주 v2 localStorage 보정값은 자동 업로드하지 않는다. 첫 진입 때 한 번 "불러오기" 제안 → 사용자가 확인한 항목만 편집 목록에 채워지고 저장은 사용자가 누를 때만.
- 문구는 `i18n/authored/lifeCalibration-01.json`(ko·en·ja·zh-CN·zh-TW) → `public/i18n/*/lifeCalibration.json`. "학습 미사용"·정확도 단언·건강 태그·공포 문구 금지는 `__tests__/ui/life-calibration-input.test.mjs` 가 검사한다.
- 진입점: 프로필 저장 성공 직후 "한 걸음 더" 링크(`js/destiny-profile.js` `_dpShowLifeCalibrationNudge`). 플래그 OFF 면 아무것도 그리지 않는다.
- 플래그: `LIFE_CALIBRATION_INPUT_ENABLED` — `lib/life-calibration/flags.mjs` 와 정적 셸 미러 상수 `js/destiny-profile.js` 두 곳(테스트가 두 값의 일치를 강제). 켜는 법: 두 상수를 `true` 로 바꾸고 `npm run sync:public` → 배포. OFF 면 `/profile/life/` 는 안내 화면만 보이고 API 를 부르지 않는다.
- 로컬 미리보기: `next dev` 에서만 `?lcPreview=1` 로 화면을 켠다(`NODE_ENV==='development'` 조건, 프로덕션 빌드에서는 무시 — 테스트로 고정).
- 레이어: 시트·대화상자는 앱 크롬(헤더 z70·하단 내비 z960) 위(z1000~1030). 저장 바는 하단 내비 위로 오프셋(`.cd-activation-guide` 와 같은 계산).

## 금지 사항

- 건강 분야 태그. 메모 입력은 질병·종교·정치·범죄·타인 실명 안내 + 키워드 감지 시 저장 전 확인 모달(차단 아님). 키워드 목록은 i18n 과 분리된 설정 파일.
- 메모 원문을 로그·지표·상담 프롬프트에 전달하지 않는다.
- "정확도 ○○% 보장", "100% 적중" 같은 표현. "당신의 경험을 반영한 맞춤 해석" 수준으로만.
- 주의 시기를 피할 수 없는 불행으로 단정하거나 공포를 조장하는 문장. 의료·법률·투자 판단.
- 동의 문구의 "AI 학습에 사용되지 않음" 표기 — Gemini 데이터 보존·학습 설정을 확인하기 전까지 금지(레포에 근거 없음).

## 출시 선행 조건

- 처리방침 소스에는 시행일 2026-11-28과 Google LLC의 Gemini API(미국) 국외 이전이 기재돼 있다. 인생 경험 항목의 선택 수집·전송 범위·보유 기간에 대한 검토 및 고지 시행, 별도 운영 활성화 승인은 확인이 필요하다.
- 인생 보정 법무 문구 초안: [life-calibration-legal-draft-2026-11-28](../security/life-calibration-legal-draft-2026-11-28.md). 게시 전 개인정보 전문가 검토.

## Phase 계획

- [x] P0 진단(읽기 전용) — 2026-11-28
- [x] P1a 설계 문서·법무 초안(이 문서)
- [x] P1b 데이터 모델·API·연쇄 삭제 (RED: DB, 2026-11-28 승인, 플래그 OFF)
- [x] P2 입력 UX (2026-11-28, 플래그 OFF — 위 "P2 입력 UX" 절)
- [x] P3 보정 엔진(래퍼·순수 함수·테스트: 결정성, 수축, 플래그 OFF 동일성, `calculateLocalResult` 불변) — 2026-11-28, 위 "P3 구현" 절
- [x] P4 서버 계산·캐시·LLM 블록·모순 가드 — 2026-11-28, 플래그 OFF, 첫 소비자 saju-ai 만(위 "P4 구현" 절). 남은 소비자: neo·tea-house·love-codex·fusion·yeongnyangi
- [ ] P5 사주 정적 결과 오버레이
- [ ] P6 다이어리 "나의 흐름"·월간 체크인
- [ ] P7 검증(360px·960px·Android WebView·앱인토스 실화면)·출시

전달 흐름은 저장소 규칙을 따른다(2026-11-28 결정): main 직접 작은 커밋, 플래그 OFF 로 숨김, 브랜치·PR 없음, 스테이징 검증은 출시 전에만.

## 🔶 미결정 항목 (기본값)

1. 충돌 임계값 — 같은 방향 3회 이상 + confidence 0.7
2. 타인 프로필 입력 — 1차 제외
3. 다이어리 LLM 확장판 — 1차는 무료 템플릿만(과금 연결 시 결제 문서 절차)
4. 입력 보상 월정석 — 1차 없음. 제공하더라도 동의 거부 불이익 없음 원칙과 충돌하지 않게 '입력 보상'으로만
5. 연도 입력 상한 12개(v1 maxEntries 40, 사주 AI 8 사이), 월간 체크인 월 1회

## 범위 밖 기존 결함 (보고만)

- 인생 경험 선택 수집·이용 및 국외 이전 범위의 법무·운영 확인은 위 출시 선행 조건을 따른다.
- ~~프로필 삭제 때 `profile_pets` 가 지워지지 않는다~~ — 2026-11-28 수정(`deleteProfilePetData`).
- ~~인생 그래프 대운이 lunar-javascript 계산~~ — 이미 KASI 브리지로 고쳐져 있음(2026-11-28 확인).
- `worker/routes/sukuyo.js`의 옛 `buildSukuyoYearlyFortuneResult` 시드는 auth.userId와 profileId를 포함한다. 별도 `worker/lib/sukuyo-yearly.js`의 V2 구현과 구분한다. 인생 보정은 두 연운 점수 함수를 호출하지 않는다. 기존 숙요 상품의 읽기·점수 정책은 별도 과제다.

