---
status: active
updated: 2026-12-18
---

# Trait-First(타고난 성향 우선) 운영 문서

유료 상담의 첫 성향 장이 "내 명식에서 나온 근거"로 시작하도록 사주 성향 근거를 프롬프트에 넣는 장치다. 장 구조·완성 판정·결제·전달 경로는 바꾸지 않는다(게이트 A). 작업 이력과 승인 원문은 [trait-first-upgrade.md](../handoff/trait-first-upgrade.md).

## 범위 (1차, 2026-11-22 운영 반영)

| 서비스 | 성향 장 | 주입 위치 |
|---|---|---|
| 신년운세 | `nature` | [new-year-ai.js](../../worker/routes/new-year-ai.js) `buildFirstPrompt` |
| 연애 비책 | `nature` 그룹 | [love-secret-ai-prompt.js](../../worker/lib/love-secret-ai-prompt.js) `loveSecretTraitFirstLines` |
| 카르마 | `chapter-00` 기질 장 | [karma-destiny-ai.js](../../worker/routes/karma-destiny-ai.js) |
| 흑월 | `temperament` | [heukwol-report.js](../../worker/lib/heukwol-report.js) `heukwolPrompt` |
| 인생의 책 | 타고난 사주의 원형 장 | [life-book-ai.js](../../worker/routes/life-book-ai.js) `buildSectionPrompt` |
| 마스터 인연의 서 | `gate` (ko 만) | [master-love-codex.js](../../worker/routes/master-love-codex.js) `codexTraitFacts` |

자미·서양·베다·숙요·타로·통합 기능(Compass 등)은 아직 대상이 아니다. 첫 장이 질문 답·총론인 기능에 성향 장을 새로 만드는 일은 장 계획 버전·완성 판정·클라이언트 순서를 함께 바꾸는 별도 RED 다([phase0 보고서](../handoff/trait-first-phase0-report.md) 위험 1·6).

## 구성

- 추출기·검사기: [worker/lib/trait-profile/](../../worker/lib/trait-profile/)
  - `index.js`: `selectTraitFirst`·`pinTraitFirst`·`sajuTraitFirstLines`·`traitFirstShadowCheck`
  - `saju.js`: `buildSajuTraitProfile`(버전 `trait-profile-20261122-v1`), `checkTraitFirstSection`
  - `saju-kb.js`: 해석 KB(`saju-trait-kb-20261122-v1`). 검수표는 [trait-kb-review.md](trait-kb-review.md) — 코드를 고친 뒤 표를 다시 만든다.
- 계산 사실의 정본은 기존 장치다: 십성·신강약은 [saju-temperament.js](../../worker/lib/saju-temperament.js), 오행 과다 29%·부족 16% 판정은 [saju-derived-signals.js](../../worker/lib/saju-derived-signals.js). 희신은 넣지 않는다.
- 승인 판정(`sajuAuthority`·`approvedSaju`)이 켜진 새 주문에는 판정과 맞는 성향 근거를 판정 규칙과 **함께** 싣는다(2026-12-17). `sajuTraitFirstLines`는 그 주문에 쓰지 않는다. 아래 "승인 판정 주문의 성향 근거"를 따른다.

## 승인 판정 주문의 성향 근거 (2026-12-17)

원고는 같은 KB(`saju-kb.js`)와 십성 풀이(`saju-temperament.js`)다. 승인 판정과 맞서는 말(신약에 "스스로 버티는 힘" 등)과, 태어난 시각을 모를 때 시주 하나로 뒤집히는 말(숨은 무리·격국·강약)은 싣지 않는다.

| 상품 | 실리는 장 | 만드는 곳 | 고정 방식 |
|---|---|---|---|
| 인생의 책·인생 총운·연애 비책·신년운세 새 판 | 성향을 맡은 장 하나(연애 비책은 상대 부에도 상대 것) | [signature-counsel.js](../../worker/lib/signature-counsel.js) `buildSignatureFacts({ innate: true })` | 새 판 번호 |
| 초융합 | 사주 전문가 장과 2단계 통합 장 | [natal-trait-evidence.js](../../worker/lib/natal-trait-evidence.js) `natalTraitLines` | 스냅샷 `context.traitLines` |
| 연이·네오 운명 상담(유료 사주) | 답변 | 같은 함수 | `paidNarrative.context.traitLines` |
| 마스터 인연의 서(ko 만) | 개인 `gate`, 궁합 `self`(나)·`other`(상대) | `codexSessionTraitLines` | `deliveryMeta.traitLines.self`·`.partner` |

뒤의 세 상품은 시작할 때 만든 줄을 **글자 그대로 저장**하고 생성·재시도·재개가 그 줄만 읽는다. 줄이 없는 옛 기록은 지시문이 바뀌지 않는다. 스위치는 `NATAL_TRAIT_FACTS_V1`(소비처 id CSV, 코드 기본값)이고, 비우면 새 기록부터 빠진다. 이미 저장된 줄은 그 기록이 끝날 때까지 쓴다. 줄을 만들지 못하면 그 줄만 빠지고 상담은 나간다.

## 2판: 여러 체계가 함께 쓰는 성향 프로필 (2026-12-17, 켜진 상품은 아래 "켜고 고정하기")

공용 틀은 [frame.js](../../worker/lib/trait-profile/frame.js), 사주는 [saju-profile.js](../../worker/lib/trait-profile/saju-profile.js)와 `kb/saju-*.js`, 자미는 [ziwei-profile.js](../../worker/lib/trait-profile/ziwei-profile.js)와 `kb/ziwei-*.js`, 서양은 [western-profile.js](../../worker/lib/trait-profile/western-profile.js)와 `kb/western-*.js`다. 원고 검수표는 [trait-kb-review.md](trait-kb-review.md).

**체계 하나를 더하는 법**

1. `kb/<체계>.js`에 원고를 쓴다. 한 칸은 장면, 오해, 속마음, 장점, 약점, 도움이다. 해요체로 쓰고 도움 문장은 "…세요"로 맺는다. 오해 문장에 보는 사람이 빠져 있으면 고객 문장에서 "다들"·"사람들은"이 붙는다.
2. `<체계>-profile.js`에서 계산된 배치마다 `traitFact({ key, layer, label, evidence, weight, scene, misread, need, strength, weakness, help, topics, axes, place })`를 만들고 `assembleTraitProfile({ system, kbVersion, candidates, timeUnknown, dataQuality })`에 넘긴다. 고르기(최대 8개), 같은 자리에서 반대되는 말 빼기, 다른 자리의 반대를 "언제는 이렇고 언제는 저렇다"로 잇기는 틀이 한다.
3. `weight`가 가장 큰 사실이 대표 성향이 된다. `evidence`에는 계산 근거를 전문 용어 그대로 적는다(프롬프트에만 들어간다). `axes`는 방향 꼬리표(`v` 말, `p` 속도, `s` 사람, `r` 기준, `b` 씀씀이에 +/-), `topics`의 첫 이름이 그 사실의 본업 주제다.
4. 태어난 시각을 모르면 시각에 따라 달라지는 사실을 **후보에서 뺀다**. 틀은 이것을 대신해 주지 않는다. 사주는 가능한 12시주에 모두 남는 사실만 쓴다.
5. 타로처럼 타고난 성격을 말할 수 없는 체계는 장면을 "지금 취하고 있는 태도"로 쓴다.

**꺼내 쓰는 함수**

| 하려는 일 | 함수 |
|---|---|
| 사주 프로필 만들기 | `sajuTraitProfileV2({ pillars, sajuAuthority, timeUnknown })` (index.js). 만들 수 없으면 null이고 상담은 그대로 나간다 |
| 자미 프로필 만들기 | `ziweiTraitProfileV2(chart)` (index.js). `calculateZiweiAiChart` 결과를 그대로 준다. 🔴 생시를 모르면 태어난 해의 사화 하나만 남아 열 가지뿐이다(`dataQuality.partial`). 이때는 사주 프로필을 앞에 세운다 |
| 서양 프로필 만들기 | `westernTraitProfileV2({ chart, timeUnknown, daySigns })` (index.js). `chart`는 `toNatalReadingChart(swissChart, timeKnown)` 결과. 생시를 모르면 정오 차트와 그날 처음·끝 별자리(`daySigns: { Moon: [5, 6] }`)를 준다. 상승·하우스·달의 각은 자동으로 빠진다 |
| 베다 프로필 만들기 | `vedicTraitProfileV2(chart, { moonRange })` (index.js). `calculateVedicAiChart` 결과를 그대로 준다. 생시 미상은 차트가 알려 준다. 🔴 생시를 모르면 쓸 사실이 하나뿐인 사람이 많고(무작위 1,000명 가운데 43%) 2%는 null 이다. 이때는 사주나 교차 일치를 앞에 세운다 |
| 숙요 프로필 만들기 | `sukuyoTraitProfileV2(natalMansionFromBirth({ birthDate, birthTime, birthTimeUnknown, calendarType, isLeapMonth, timezoneOffset }))`. 월숙표 본명숙만 받고 옛 산출법의 숙에는 null 을 준다([natal-mansion.js](../../worker/lib/natal-mansion.js)) |
| 휴먼 디자인 프로필 만들기 | `humanDesignTraitProfileV2(chart)`(index.js). 저장된 차트 계산 결과를 그대로 준다. 타입·내적 권위·프로파일 가운데 하나라도 없으면 null |
| 타로 태도 프로필 만들기 | `tarotTraitProfileV2({ cards: [{ code, orientation, position }], selfIndex, reversedRate })`. 타고난 성격이 아니라 지금의 태도다. `selfIndex`를 안 주면 자리 이름에서 '나'를 찾고 상대 자리는 건너뛴다. `reversedRate`는 그 상품이 카드를 뒤집는 비율이다 |
| 여러 체계가 함께 가리키는 성향 | `crossTraitProfileV2([사주, 자미, 서양, 베다, 숙요, 타로])`. 있는 프로필만 넣는다. 부록 G의 일곱 축에서 가장 크게 일치한 성향을 먼저 말하고, 체계끼리 반대면 두 얼굴로 잇는다. 숙요와 베다는 한 근거다. 같은 모양의 프로필이라 아래 함수를 그대로 쓴다. 무엇이 일치했는지는 `agreed`에 있다 |
| 결과 하나의 모든 장을 한 번에 | `traitResultParagraphs(profile, [{ id, topic }], { speech })`. 장 나누기와 이음말 돌려쓰기를 함께 맡는다. 정적 화면은 이것을 쓴다 |
| 장마다 사실 나누기 | `assignTraitFacts(profile, [{ id, topic }])`. 첫 장은 대표와 둘째 사실, 뒤 장은 주제가 맞는 안 쓴 사실 하나. 다 쓰면 `role: 'none'` |
| 프롬프트 줄 | `traitProfilePromptLines(profile, { facts, topicLine })` |
| 고객 문장(정적 화면·보충 문단) | `traitChapterParagraphs(profile, assignment, { speech: 'haeyo' \| 'hae', used })`. `used`는 결과 하나에 하나만 만드는 `new Set()`이고, 모든 장에 같은 것을 넘겨야 "대신"·"사실은"·"장점이에요" 같은 이음말이 되풀이되지 않는다. 해라체는 아직 없다 |
| 생성된 글에 성향이 빠졌는지 | `findTraitInText(fact, text)`, 빠진 문단은 `missingTraitParagraphs(...)`. 채우는 데만 쓰고 결과를 막는 조건으로 쓰지 않는다 |

**켜고 고정하기.** [engine-rollout.js](../../worker/lib/engine-rollout.js)의 `TRAIT_PROFILE_V2`에 상품 id를 쉼표로 적으면 그 상품의 새 기록만 2판으로 시작한다. 지금은 영냥이 28종(`yeongnyangi-…`)과 무료 운세(`yeongnyangi-free`), 초융합·운명 상담·인연의 서·네오 작전실·카르마·찻집 사주(`fusion`·`guardian`·`love-codex`·`neo`·`karma`·`tea-house`), 숙요 상담 셋(`sukuyo-compatibility-ai`·`tea-house-sukuyo`·`guardian-sukuyo`)이 켜져 있다. 상품 코드는 `pinTraitFirst(existing, env, id)`로 판을 저장하고 이후에는 저장된 값(`'v1'` 또는 `'v2'`)만 읽는다. id를 넘기지 않는 기존 호출은 1판 그대로다. `love-secret-ai.js`는 `loveSecretTraitPin`으로 시작한 판을 그대로 이어 쓴다(2-5b에서 덮어쓰기를 고침). 2판 지시문 자체는 아직 없다.

**검사.** `node --test __tests__/ui/trait-profile-v2.test.mjs __tests__/ui/trait-profile-v2-systems.test.mjs __tests__/ui/trait-profile-v2-sky-cards.test.mjs __tests__/ui/natal-mansion.test.mjs`. 표본은 `node scripts/build-trait-samples.mjs`로 다시 만든다. 무작위 1,500명에서 첫 성향 조합 300가지 이상·한 조합 3% 이하, 같은 자리에서 반대되는 말 0건, 생시를 알 때와 모를 때의 모순 0건을 본다.

### 영냥이 연결 (2026-12-17 2-2)

- 코드: `worker/yeongnyangi/fortune/trait-reading.ts`. 새 주문을 준비할 때 장마다 쓸 성향 줄과 보충 문장을 **글자 그대로** `snapshot.analysis.traitReading`에 저장하고, 생성·후속 질문·보충은 저장본만 읽는다. 저장본이 없는 주문은 옛 프롬프트 그대로다. 타로는 카드를 뽑는 순간 저장한다.
- 저장본이 있으면 말투는 `answer-voice-v6`, 인식 지시는 `trait-recognition-20261217`, 독자 지시는 `reader-counsel-20261217`을 쓰고 1판 `natalProfile`은 프롬프트에서 뺀다. 부딪히는 공통 문장은 `RECOGNITION_SETTLEMENTS`가 호출 직전에 바꾼다.
- 성향·질문 연결·약점 뒤 행동이 빠지면 검사가 모두 끝난 뒤 저장된 문장으로 더한다. 거부 조건은 없고, 실패하면 본문을 그대로 낸다.
- 입력이 40,000토큰 목표를 넘으면 성향 줄을 먼저 짧은 것으로 바꾸고, 그래도 넘으면 이름만 남긴다.
- 켜지지 않는 경우: 한국어가 아닌 주문, 연이·네오 채팅, 도깨비·호라리 모드. 상품 하나를 끄려면 `TRAIT_PROFILE_V2`에서 그 id만 지운다.
- 타로만 쓰는 새 주문(2-6d, 2026-12-18)은 준비할 때 `stance: tarot-stance-20261218`을 함께 저장하고 카드를 뽑을 때 그대로 옮긴다. 이 값이 있으면 인식 지시에 "카드를 성향·기질·성격이라 부르지 않고 지금의 태도로 말한다" 한 줄이 붙는다. 값이 없는 주문은 카드를 나중에 뽑아도 줄이 붙지 않는다(`yeongnyangi-trait-reading.test.mjs`).
- 숙요는 저장된 본명숙에 월숙표 표식(`rule: lunar-table-v1`)이 있을 때만 원고가 붙는다. 표식이 없는 옛 주문은 저장된 본명숙의 핵심어만 쓴다. 궁합은 질문한 손님 한 사람의 성향만 쓴다.
- 무료 운세: `fortune/free/trait-free.ts`(`anchovy-natal-v2`·`anchovy-free-v3`). 이미 연 결과는 저장본을 연다.
- 검사: `node --test __tests__/ui/yeongnyangi-trait-reading.test.mjs`, 옛 판 보존은 `yeongnyangi-reading-invariance.test.mjs`(`EXPECTED`는 스위치 없이, `EXPECTED_TRAITS`는 켜고 돈다).

### 상담 묶음: 초융합·운명 상담·인연의 서·네오 작전실·카르마·찻집 사주 (2026-12-17 2-3a)

새 한국어 상담을 시작할 때 장마다 쓸 성향 줄과 보충 문장을 한 덩어리(묶음)로 만들어 **글자 그대로 저장**한다. 묶음이 저장돼 있으면 그 상담은 끝까지 2판과 `answer-voice-v6`를 쓴다. 묶음이 없는 기록은 지시문이 예전과 글자까지 같다.

- 만드는 쪽: [consultation-trait-pack.js](../../worker/lib/consultation-trait-pack.js) `buildTraitPack({ profiles, chapters, speech, subject })`. 프로필이 둘 이상이면 교차 일치가 첫 장에 온다. 계산에서 프로필을 모으는 일은 [consultation-trait-source.js](../../worker/lib/consultation-trait-source.js)가 한다. 만들지 못하면 묶음 없이 시작한다. 초융합과 카르마는 숙요 성향도 넣는다. 월숙표로 정한 본명숙만 받고, 교차 일치에서는 베다와 한 근거로 센다.
- 읽는 쪽: [consultation-trait-lines.js](../../worker/lib/consultation-trait-lines.js) `traitPackLines`(한 사람)·`traitPairLines`(두 사람)·`missingTraitText`(빠진 성향 문장). 🔴 지시문 파일은 이쪽만 import 한다. 만드는 쪽은 원고까지 끌고 온다.
- 사주가 든 묶음의 첫 장에는 일간을 자연 모습으로, 십성을 쉬운 뜻으로 한 번 풀라는 줄이 붙는다(2027-01-01, `SAJU_TERMS_RULE`, [plain-terms.mjs](../../lib/saju/plain-terms.mjs)). 묶음에 `terms: SAJU_TERMS_VERSION` 표시가 저장된 새 상담에만 붙고, 표시가 없는 기록(묶음이 있어도)의 지시문은 글자까지 그대로다. 영냥이 `traitReading.terms`도 같다.

| 상품 | 저장 위치 | 첫 장 | 궁합에서 상대 |
|---|---|---|---|
| 초융합 | 스냅샷 `context.traitPack` | `openingMessage` | 없음 |
| 운명 상담(유료) | `paidNarrative.context.traitPack` | `innerState` | 없음 |
| 인연의 서 | `deliveryMeta.traitPacks.self`·`.partner` | `gate`, 궁합은 `facing` | `other` 장 |
| 네오 작전실 | `llmMeta.traitPacks.self`·`.partner` | `opening` | `compatMutualRead` 장 |
| 카르마 | `llmMeta.traitPack` | `chapter-00` | 없음 |
| 찻집 사주·사주 궁합 | 체크포인트 `traitPacks.self`·`.partner` | 첫 묶음 장 | '상대방의 사주' 장 |
| 작명 (2-3b) | 결과 `namingPrompt.traitReading` | 1장. 이름을 받을 사람의 성향이고 19세 미만은 부모에게 말한다 | 없음 |
| 고급 궁합 (2-3b) | 전달본 `traitReading` | `overview`의 첫 절. 본인 → 상대 → 만나는 자리 | 네 장 모두 |
| 라이트 궁합 (2-3b) | 기록의 `traitReading` | `core` 묶음의 개요. 본인 → 상대 → 만나는 자리 | 첫 묶음과 실천 묶음 |
| 시빌라 (2-3b) | `metadata.traitReading` | `coreMatrix`. 본문 금지어 때문에 근거 이름을 뗀 줄을 쓴다 | 없음 |
| 바람끼 (2-3b) | `meta.traitReading` | 첫 파트. `target`은 대상자 한 사람, `couple`은 본인 → 상대 | 파트마다 |
| 나침반 (2-3b) | `llmMeta.traitReading`(배달 2판만) | `opening`. 사주·자미·숙요가 함께 가리키는 성향 | 없음 |

- 나침반은 화면이 계산해 보낸 확정값에서 프로필을 만든다([destiny-compass-traits.js](../../worker/lib/destiny-compass-traits.js)). 자미 명궁 주성과 본명숙을 다시 세워 화면 값과 다르면 그 체계의 성향만 뺀다. 생년월일시는 저장하지 않는다.
- 2-3b 검사: `node scripts/run-mock-tests.mjs jest __tests__/worker/{saju-compat-premium-prompt,saju-compat-basic-delivery,relationship-paid-delivery,naming-paid-delivery,sibyl-report-store-v2,destiny-compass-paid-delivery}.test.js`.
- 보강은 모든 검사와 교정이 끝난 뒤 첫 문단 앞에 저장된 문장을 더한다. 거부 조건은 없고 실패하면 본문을 그대로 낸다.
- 입력이 상한을 넘으면 성향 줄만 줄인다(0 전부, 1 짧은 사본, 2 이름만). 성향 줄을 다 빼도 넘는 호출은 줄이지 않는다.
- 부딪히는 예전 지시는 `RECOGNITION_SETTLEMENTS`([consultation-counsel.mjs](../../lib/fortune/consultation-counsel.mjs))에서 v6 표식이 있을 때만 바꾼다. 원문이 바뀌면 `answer-voice-v6.test.mjs`가 잡는다.
- 후속 질문(2-5b): 카르마와 찻집은 성향 묶음이 저장된 상담에서만 v6로 답하고, 처음 상담에서 알아본 대표 성향 한 줄을 다시 싣는다(`followUpTraitLines`). 묶음이 없는 상담의 후속 질문은 예전 말투 그대로다(`__tests__/ui/follow-up-voice-v6.test.mjs`가 옛 지시문 해시를 들고 있다).
- 운명 상담 지시문 판(2-6c·2-6d, 2026-12-18): 새 묶음에 `counsel: guardian-counsel-20261218`을 저장한다([guardian-fortune-prompt.js](../../worker/lib/guardian-fortune-prompt.js) `GUARDIAN_COUNSEL_VERSION`). 이 값이 있을 때만 대표 장면을 innerState에서 한 번만 쓰고, "해도 될까요?" 꼴에는 openingLine 앞머리에서 판단부터 말하며 상담자가 말하지 않은 상대·사건을 세우지 않고, 사주 시기 질문은 대운·세운이 일주·월주 지지와 맺는 충·합(`natalInteractions`)을 첫 근거로 쓴다. 네오 묶음은 합니다체다. 값이 없는 저장본은 지시문이 origin/main 1b73d0ec38과 같다(`guardian-trait-pack.test.js` 해시).
- 켜지지 않는 경우: 한국어가 아닌 상담. 찻집 타로(2-5a)와 찻집 숙요(2-4a)는 아래 절이 맡는다. 생시를 모르면 자미 명반은 근거로 쓰지 않는다. 상품 하나를 끄려면 `TRAIT_PROFILE_V2`에서 그 id만 지운다. 이미 시작한 상담은 저장본으로 끝까지 간다.
- 검사: `node --test __tests__/ui/consultation-trait-pack.test.mjs __tests__/ui/answer-voice-v6.test.mjs`, `node scripts/run-mock-tests.mjs jest __tests__/worker/{fusion-trait-pack,guardian-trait-pack,master-love-codex-paid-delivery,neo-paid-delivery,karma-chapter-plan-v2,fortune-tea-house-saju-timing}.test.js`. 옛 지시문은 2-3a 직전 소스로 잰 해시를 이 시험들이 들고 있다.

### 타로 상담의 "지금의 태도" 묶음 (2026-12-17 2-5a)

타로는 타고난 성격을 말하지 않는다. '나' 자리 카드가 비추는 지금의 태도로 같은 걸음을 밟는다. 만드는 쪽과 읽는 쪽은 [tarot-trait-reading.js](../../worker/lib/tarot-trait-reading.js) 하나다.

| 상품(스위치 id) | 저장 위치 | 첫 글 |
|---|---|---|
| 연애 타로 `love-tarot` | 기록의 `traitPack` | `overview`. 1번 카드가 손님의 자리 |
| 마인드스캔 `mindscan` | 기록의 `traitPack` | `intro`. 5번 카드가 손님의 자리 |
| 오라클 4종 `tarot-oracle` | 기록의 `traitPack` | `coreQuestion`. 자리 이름에서 손님의 자리를 찾는다 |
| 천체의 선율 `celestial-harmony` (웹·토스) | snapshot `traitPack` | `summary` |
| 찻집 타로 `tea-house-tarot` | 체크포인트 `traitPack` | `reading-main`의 `yeoniReading.intro` |

- 카드 장은 그 카드의 태도를 자리의 뜻(상대·장애·미래·조언)으로 쓴다. 상대 자리는 "카드에 비친 상대"로만 말한다. 상대 자리만 있는 배열은 묶음을 만들지 않고 예전 방식으로 시작한다.
- 수트·메이저·정역의 치우침은 우연 기준으로 보정한 값(`pack.balance`)만 말한다.
- 마인드스캔의 애정 신호와 온도는 새 기록부터 뽑은 카드에서 나온다([mindscan-signals.mjs](../../lib/tarot/mindscan-signals.mjs)). 스위치가 꺼졌을 때 시작한 기록은 자리 번호로 정한 옛 값을 그대로 보여 준다.
- 보강은 화면에 그릴 때(찻집은 완성할 때) 저장한 문장을 앞에 더한다. 거부 조건은 없다.
- 검사: `node scripts/run-mock-tests.mjs jest __tests__/worker/tarot-consultation-traits.test.js`. 고치기 전 소스(a047540143)로 잰 해시가 들어 있다.

### 별 체계 상담: 자미·점성·베다·나크샤트라·질문 AI·휴먼 디자인 (2026-12-17 2-4b)

공통 손잡이는 [consultation-trait-start.js](../../worker/lib/consultation-trait-start.js)다. 시작할 때 `traitStartMeta`로 묶음을 만들어 저장하고, 생성할 때 `traitPromptWithinBudget`으로 길이를 맞추고, 다 쓴 뒤 `traitAdditions`·`withOpeningTrait`로 빠진 성향을 채운다.

| 상품 (스위치 id) | 저장 위치 | 첫 장 | 뒤 장의 성향 | 생시를 모르면 |
|---|---|---|---|---|
| 자미두수 상담 (`ziwei-ai`) | `llmMeta.traitPack` | `nature` 묶음의 `personality_profile` | 묶음마다 하나 | 태어난 해의 사화만 |
| 자미 심화 (`ziwei-deep`) | `llmMeta.traitPack` | `overview` | 사화 장을 뺀 장마다 하나 | 태어난 해의 사화만 |
| 점성 상담 (`astrology-ai`) | `llmMeta.traitPack`(차트를 처음 계산한 때) | `opening_core` | 묶음마다 하나 | 하루 내내 같은 별자리만. 상승·하우스는 쓰지 않는다 |
| 베다 상담 (`vedic-ai`) | `llmMeta.traitPack`(차트를 처음 계산한 때) | `karma_origin` | 묶음마다 하나 | 하루 안에 바뀌지 않는 달·태양 자리만. 없으면 예전 판 |
| 나크샤트라 (`nakshatra-ai`) | `llmMeta.traitPack` | `dualStarSummary` | 장마다 하나, 두 체계 비교 장은 숙요 | 달의 별이 바뀔 수 있는 날은 본명숙으로 연다 |
| 질문 AI 4종 (`ziwei`·`sukuyo`·`astrology`·`vedic_ai_prompt_generator`) | 상담 상태의 `traitPack` | 1부 | 2부 마음, 5부 사람, 6부 일, 7부 결정 | 위 체계와 같다 |
| 휴먼 디자인 리포트 (`human-design-report`) | `llmMeta.traitPack` | `executiveSummary` | 타입·전략·권위·관계·일·성장 장 | 생시가 있어야만 계산한다 |

- 자미의 시기 근거는 [ziwei-time-facts.js](../../worker/lib/ziwei-time-facts.js)가 명반에 이미 있는 대한·유년 사화를 글로 옮긴다. 새로 계산하지 않는다. 묶음이 있는 상담에만 실린다.
- 질문 AI는 서버가 같은 출생 정보로 차트를 다시 세우고, 손님이 화면에서 본 차트와 맞을 때만 성향을 쓴다([feature-question-traits.js](../../worker/lib/feature-question-traits.js)). 숙요는 화면이 보낸 `basicResult.natal`로 본명숙의 산출법을 확인한다.
- 나크샤트라는 베다와 숙요를 함께 쓰지만 둘 다 달에서 나오므로 한 근거로 센다. "드문 일치"라고 말하지 않는다.
- 휴먼 디자인은 계산된 타입·내적 권위·프로파일의 뜻만 쓴다([human-design-profile.js](../../worker/lib/trait-profile/human-design-profile.js), `humanDesignTraitProfileV2(chart)`). 센터·채널·게이트는 원고가 없어 성향으로 쓰지 않는다. 🔴 차트 계산(`lib/human-design/`)은 고치지 않는다.
- 검사: `node scripts/run-mock-tests.mjs jest __tests__/worker/{ziwei-paid-delivery,ziwei-ai-v1-prompt-bytes,ziwei-deep-v1-prompt-bytes,astrology-paid-delivery,vedic-paid-delivery,nakshatra-paid-delivery,feature-question-paid-delivery,human-design-fixtures,human-design-paid-delivery,human-design-report.start-revive}.test.js`. 옛 지시문의 해시는 2-4b 직전 소스(6f5835ca93)에서 쟀다.

### 숙요 상담 연결과 본명숙 산출법 (2026-12-17 2-4a)

- 본명숙·오늘의 숙·달력·월운은 모두 음력 월숙표로 센다. 서버 입구는 [natal-mansion.js](../../worker/lib/natal-mansion.js)와 [sukuyo-lunar-table.js](../../worker/lib/sukuyo-lunar-table.js), 브라우저는 [sukuyo-astronomy.js](../../js/core/sukuyo-astronomy.js)다. 🔴 `NATAL_MANSION_LUNAR_TABLE_V1`과 브라우저의 `LUNAR_TABLE_ON`은 함께 바꾼다.
- 날짜를 표에서 찾지 못하면(1900년 이전·2101년 이후) `rule` 표식 없이 달 황경 숙으로 나간다. 상담은 막히지 않고 성향 원고만 붙지 않는다.
- 새 상담은 시작할 때 `llmMeta.natalMansionRule`·`traitFirst: 'v2'`·`answerVoice: 'answer-voice-v6'`를 저장한다([sukuyo-reading-traits.js](../../worker/lib/sukuyo-reading-traits.js) `startSukuyoReading`). 표식이 없는 상담은 옛 산출법과 옛 지시로 끝난다.
- 유료 정적 상품은 [reading-edition.mjs](../../lib/consultation/reading-edition.mjs) 3판부터 월숙표를 쓴다.
- 새 상담은 안숙·위험숙·성숙 분류를 쓰지 않는다. 관계는 명·업태·영친·우쇠·안괴·성위와 전통 거리(근 1~4, 중 5~9, 원 10~13)로만 말하고 두 사람의 성향을 먼저 말한다.
- 검사: `node --test __tests__/ui/sukuyo-lunar-table.test.mjs __tests__/ui/sukuyo-mansion-rule-wiring.test.mjs __tests__/ui/sukuyo-reading-traits.test.mjs __tests__/ui/natal-mansion.test.mjs`. 숙을 계산하는 코드가 산출법을 넘기지 않으면 배선 시험이 잡는다.
- 시간대가 빈 출생(2-5b): 월숙표 판(`mansionRule: lunar-table-v1`)에서만 빈 시간대를 한국 시각으로 읽는다(`localMomentToUtc(..., {blankAsKst})`). 숫자 0·`'UTC'`처럼 적어 준 UTC 는 그대로 UTC 다. 판이 없는 예전 계산은 바뀌지 않는다(`__tests__/ui/sukuyo-blank-timezone.test.mjs`).

### 출생 판 없이 읽는 상담: 토템·손금·반려동물·해몽·요가 (2026-12-17 2-5b)

공통 손잡이는 [recognition-first.js](../../worker/lib/recognition-first.js)다. 새 한국어 상담이 시작할 때 `recognitionVoice(env, id, locale)`로 스위치를 한 번 읽고 `answerVoice: 'answer-voice-v6'`을 기록에 저장한다. 알아보는 근거는 계산된 입력뿐이며 지나간 일을 지어내지 않는다.

| 상품 (스위치 id) | 알아보는 근거 | 어디서 | 판 고정 |
|---|---|---|---|
| 애니멀 토템 (`animal-totem`) | 출생 정보를 주면 사주 2판 대표 성향(근거 이름은 뗀다), 없으면 뽑힌 동물 한 마리 | `opening`. 대표 성향이 빠지면 화면에 보일 때 저장한 문장을 앞에 더한다 | 서술 엔진 상태(`answerVoice`·`traitPack`) |
| 손금 (`palm`) | 이번 사진에서 읽힌 주요 선(detected) | ■ 한 문장 요약·타고난 성향 첫 문장 | 결제 전 한 번 생성해 저장. `interpretation.policy.answerVoice` |
| 반려동물 사주 (`pet-saju-ai`) | 종·품종·명식의 강한 기운과 부족한 기운(8지표·오늘 운세는 쓰지 않는다) | 리포트 `personality:0`, 궁합 `overview:0` | 서술 엔진 상태 |
| 정신분석 해몽 (`dream`) | 꿈의 정서(tone)·표지·손님이 적은 마음 | `chapter-1-a` | 서술 엔진 상태 |
| 요가 코스 (`yoga-guru`) | 손님이 적은 몸 상태. 없으면 예전 지시문 | 첫 Warmup instructions 첫 줄. 코스 JSON 검사 때문에 v6 블록 대신 짧은 규칙만 붙인다 | 서술 엔진 상태 |

- 옛 판 보존: 각 상품 시험의 `성향 먼저(2026-12-17 2-5b)` 묶음이 2-5b 직전 소스로 잰 지시문 해시를 들고 있다. `node scripts/run-mock-tests.mjs jest __tests__/worker/{animal-totem-paid-delivery,palm-paid-delivery,pet-paid-delivery,dream-psycho-analysis.route,yoga-paid-delivery}.test.js`.

### 자미두수 생시 필수 (2026-12-17 2-5c, 사용자 결정)

자미두수는 태어난 시간이 정확해야 하며, 시간이 다르면 명반 자체가 모두 달라진다. 문장 정본은 `lib/ziwei/birth-time-requirement.mjs`(셸 `js/saju-engine.js` 는 복사본, 시험이 일치를 본다).

- 자미 단독(AI 상담·심화·질문 AI·궁합·네오 자미 방식): 결제 전 입력·prepare 에서만 생시를 받는다(422 `BIRTH_TIME_REQUIRED`). 결제 뒤 생성·이어받기·결제 복귀·토스 주문은 막지 않는다.
- 다체계: 교차 일치는 생시 미상 자미를 세지 않는다. 카르마는 새 상담만(`omitUnknownZiwei`) 자미 렌즈를 뺀다. 나침반은 시간이 없으면 자미 어댑터를 쓰지 않는다.
- 결과 머리 문장은 새 기록의 `birthTimeNotice: ziwei-birth-time-v1`(배달 2판 분기 안) 표식이 있을 때만. 옛 기록은 그대로.
- 남은 것: 정적 자미 4장·셸 기본 명반·무료 명반의 정오 명반(3-2 reading-edition), 인연의 서. 상세는 handoff results/2-5c.md.

## 플래그와 고정

- 플래그 `TRAIT_FIRST_SAJU` 는 [engine-rollout.js](../../worker/lib/engine-rollout.js) 의 코드 기본값으로 켠다. `[vars]` 는 텍스트 바인딩 예산이 차서 쓰지 않는다. 같은 이름의 `[vars]` 가 있으면 그 값이 이긴다.
- 새 세션만 생성 시작 때 `llmMeta.traitFirst = 'v1'` 로 고정한다(`pinTraitFirst`). 키가 없는 옛 세션·진행 중 세션은 끝까지 OFF 로 이어 쓴다. 그래서 플래그를 바꿔도 이어쓰기 중인 결과의 장 구성이 섞이지 않는다.
- 저장된 결과 재열람은 저장 원본이라 플래그와 무관하다.

## 섀도 검사 (전달을 막지 않는다)

성향 장이 생성된 뒤 `traitFirstShadowCheck` 가 헤드라인 누락·얼버무림 표현 등을 검사하고 **로그만** 남긴다. 검사 실패로 재시도·거부·환불이 일어나지 않는다 — 결제 후 미제공을 늘리는 새 거부 조건을 만들지 않는다는 게이트 B 결정이다. 검사 자체가 예외를 내도 `shadow_check_error` 로 기록하고 넘어간다.

로그 태그(워커 로그에서 `Trait First Shadow` 로 찾는다): `ok:false` 는 warn, `ok:true` 는 info. 필드는 `ok`·`issues`·`headline`.

## 롤백

1. `engine-rollout.js` 의 `TRAIT_FIRST_SAJU: 'true'` 줄을 지우는 revert 커밋(켠 커밋 0469561a0).
2. main push → 운영 배포 dispatch(`gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production`).
3. 이미 `v1` 로 고정된 진행 중 세션은 고정값대로 끝까지 간다. 즉시 끊어야 하면 각 라우트가 세션에 고정된 `traitFirst` 를 읽는 곳(`pinTraitFirst`, 카르마의 `llmMeta.traitFirst` 직접 읽기)을 무시하게 하는 별도 변경이 필요하다(장 구조는 같아서 이어쓰기는 깨지지 않는다).

## 검증

- mock 테스트: `__tests__/worker/{heukwol,heukwol-basis-quality,karma-chapter-plan-v2,life-book-ai.sections,love-secret-ai-prompt.gate,master-love-codex-paid-delivery,new-year-section-plan-v2}.test.js`, `__tests__/ui/love-secret-paid-delivery.behavior.test.js`, `__tests__/ui/engine-rollout.test.mjs`.
- 골든셋(과금 실호출 12회, 2026-11-22 1회 승인): [trait-first-phase5-verification.md](../handoff/trait-first-phase5-verification.md). 프롬프트 수준 비교이며 E2E 가 아니다. 스테이징 E2E 는 실행하지 않았다.

## 운영 확인 (Phase 6, 미측정)

켠 뒤 볼 지표: 결제 후 결과 전달률(목표 100%), 폴백률, 생성 실패율, p95 지연, 고아 주문 0건, 섀도 `ok:false` 비율. 운영 DB 조회는 읽기 전용이라도 1회 승인 후 [audit-paid-orphans](../handoff/trait-first-phase1-integrity.md) 방식으로 한다. 이상이 보이면 위 롤백 후 원인을 보고한다.

## 남은 과제

- 인연의 서 골든셋 OFF 쪽 빈 응답(0자, 오류 코드 없음): 원인은 미기록이지만 운영 전달 구멍은 아니다(2026-11-22 코드 확인). 운영 경로에서 빈 응답은 `generateCodexChapterResponse` 가 `LLM_OUTPUT_EMPTY` 로 던지고([master-love-codex-quality.js](../../worker/lib/master-love-codex-quality.js)), `generateChapter` 가 `ok:false` 실패 장으로 돌려 웨이브가 다시 시도한다 — 빈 본문이 완료로 저장되지 않는다(`__tests__/worker/master-love-codex-quality.test.js` 의 LLM_OUTPUT_EMPTY 3건). 0자는 골든 하니스가 실패 응답의 오류를 기록하지 않은 탓으로 본다(추정).
- 인생의 책 겹친 완곡("경향이 있을 수 있습니다"): 2026-11-22 두 겹으로 막았다(ON 세션만). ① 근거 블록 `사용 규칙` 줄에 겹친 완곡 금지 문장. ② 1장이 유효 판정을 받은 **뒤** `softenTraitDoubleHedges` 가 "경향이 있을 수(도) 있습니다/있어요"만 "경향이 있습니다/있어요"로 바꾼다. 결정적 교정이라 거부·재시도·전달 판정을 건드리지 않고, 예외가 나도 원문 그대로 간다(네오 2026-11-22 "다소 품질이 안맞아도 품질 게이트로 인해서 결제 후 결과가 제공안되는 일은 없도록해"). 다른 완곡은 문맥 없이 고치면 뜻이 바뀌어 손대지 않는다.
- 인연의 서 ON `label_leak` 은 과대 판정이다(2026-11-22 확인): 골든 원문의 걸린 곳은 JSON `evidence[].evidenceId`("self.saju.dayMaster") 두 곳뿐이고 본문 산문 3,706자에는 없다. 섀도 검사는 로그 전용이라 코드는 고치지 않았다.
- 2판 프로필은 일곱 체계(사주·자미·서양·베다·숙요·타로·휴먼 디자인)와 교차 일치까지 있다. 영냥이와 상담 6종(초융합·운명 상담·인연의 서·네오 작전실·카르마·찻집 사주)에 연결했고(위), 숙요 상담에도 연결했다. 나머지 사주 계열은 2-3b, 별 체계 상담은 2-4b에서 이었다. 정적 화면은 아직 잇지 않았다.
