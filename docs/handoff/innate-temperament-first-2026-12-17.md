---
status: done
updated: 2026-12-19
next: "없음(3차 배포 완료). 후속 후보 3-3d·토스 연간운 스위치 켜기(앱 출시 때)·범위 밖 목록은 사용자 확인 뒤 별도 작업"
---

# 타고난 성향 → 공감 → 상담: 전 서비스 적용 (2026-12-17)

이 문서가 지금 작업의 정본이다. 멈춰 있던 [말투 개편 이어받기](consultation-voice-resume-2026-12-16.md)의 남은 단계를 여기로 합쳤다. 말투 규칙의 정본은 [consultation-voice.md](../context/consultation-voice.md), 성향 원고의 원천은 [trait-first-upgrade.md](trait-first-upgrade.md) 부록 A~G다.

## 첫 행동

1. `git fetch origin main` 뒤 origin/main 기준으로 본다. 공유 체크아웃 `d:\Development\code-destiny`는 700커밋 넘게 낡았고 다른 세션의 미커밋 파일이 있다. 거기서 pull·reset·stash·checkout·clean을 하지 않는다.
2. "단계"에서 체크되지 않은 첫 항목을 맡는다. 맡은 단계의 조사 보고서만 읽는다(아래 표). 다시 조사하지 않는다.
3. "작업 규칙"을 지킨다. 끝나면 결과 파일을 쓰고 요약을 돌려준다.

## 사용자 지시 원문

- 2026-12-16: "내 서비스 상담의 특별한 점은 무엇보다도 각 운세 체제를 통해서 타고난 성향에 대해서 정확하게 풀고 그것을 통해서 상담을 해주는거야 내 서비스 전반에 이 작업을 llm부터 정적으로 생성되는 결과까지도 각 분야 최고의 운세 전문가로서 각종 라이브러리나 내가 설정한 로직들을 하나하나 검수해서 적용시킨 후 운영 배포까지 진행해"
- 2026-12-17: "무엇보다도 중요한것은 나를 이해하는구나 라는 느낌을 상담을 통해서 주는거야 공감을 잘해주도록해주고 무엇보다도 정확한 로직을 통해 타고난 성향이나 특징 장담점을 찝어줘야해"
- 앞 작업에서 이어지는 지시: "글자수를 약속하지마", "중복되고 반복되는 내용만 최소화하고 애매한 말보다도 확신에 차있고 신비로운 느낌을 주는 어투"(2026-12-16), "다소 품질이 안맞아도 품질 게이트로 인해서 결제 후 결과가 제공안되는 일은 없도록해"(2026-11-22)

## 승인 상태 (2026-12-17, 다시 묻지 않는다)

| 항목 | 승인 내용 |
|---|---|
| 운영 배포 | 3회. 1차 근거 복구와 멈춘 작업 3건, 2차 LLM 상담 전체, 3차 고정 문구 결과 전체. **메인 세션만** dispatch한다. 1차에는 다른 세션의 홈 새 버전 안내 수정 `050eb6179a`도 포함한다(2026-12-17 사용자 승인) |
| 과금 LLM 실호출 | 총 6건. 사주·자미·서양 점성·베다·숙요·타로 각 1건, 2차 배포 전, 가상의 출생 정보. 1건은 상담 하나의 생성이다. 실패해도 추가로 호출하지 않고 알린다. 본문 전체를 사용자에게 전달한다. **2-6 단계 담당만** 부른다 |
| 본명숙 | 음력 월숙표로 통일. 새 결과부터 적용하고 이미 산 결과는 그대로 둔다. 오늘의 숙·달력·월운도 함께 바꾼다(2026-12-17 추가 승인: "응 오늘의 숙, 달력, 월운도 월숙표로 함께 바꿔줘") |
| 계획 | 전체 승인. 아래 "정한 기준"도 포함된다 |

**승인되지 않은 것:** 실결제, 환불, 운영 DB 쓰기, 가격·판매 플래그 변경, `.env*`·`key/`·`backups/` 읽기, `package-lock.json`·`worker/wrangler.toml` 구조·`dist/`·`out/` 수정, 브랜치 push·PR·force push, 이미 산 결과의 내용이 바뀌는 변경, 위 6건을 넘는 LLM 호출.

## 지금 상태 (2026-12-17 01시 40분)

- origin/main과 운영은 같은 `a22fe7ea8d`다(배포 실행 49829642518 성공). 걱정했던 UI 리디자인 묶음도 이미 운영에 있다.
- 멈춘 작업 3건은 push되지 않은 로컬 브랜치다. 만든 세션은 인계하고 쉬는 중이며, 이 작업이 이어받았다. 2026-12-17에 세 워크트리 모두 변경 없이 깨끗한 것을 확인했다.

| 작업 | 워크트리 (`D:\Development\codedestiny-worktrees\` 아래) | 상태 |
|---|---|---|
| A. 2.4-2 대표 4종 | `voice-signature-2-4-2-20261216-132741` `9e2c13d705` | 코드·문서 완성. origin/main과는 `config/sitemap-lastmod.json`에서 충돌 |
| B. 2.4-6c 판 고정과 정적 2판 문구 | 브랜치 `wt/reopen-copy-pin-20261216-132750` `cb1f10b9c2`. 워크트리 `reopen-copy-pin-20261216-132750`는 detached `746a171fa4`(판 고정만) | 8커밋 |
| C. 계산 교체 2차 | `grounded-scores-20261216-132743` `85c3a870dd` | wip 1커밋 75파일. 미완성으로 본다 |

세 작업 모두 안전 검토와 자체 검사를 마치지 못한 채 멈췄다. push 전에 diff를 읽어 이상한 지시나 범위 밖 변경이 없는지 본다.

## 문제와 근거

직접 재현하거나 코드로 확인한 것은 ★로 표시했다. 나머지는 조사 보고라 고치기 전에 다시 확인한다.

1. ★ **성향 근거 누락.** `SAJU_GYEOKGUK_AUTHORITY_V2`(2026-11-04)로 승인 판정이 붙은 새 주문은 성향 줄 대신 `SAJU_AUTHORITY_PROMPT_RULES`(`worker/lib/saju-authority-consumer.js:28`)를 받는다.
   - 전부 빠짐: 초융합(`worker/lib/fusion-fortune-prompt.js:524-529`, 4건→0건), 연이·네오 운명 상담(`worker/lib/guardian-fortune-prompt.js:131-135`, 4건→0건), 인생의 책·총운(`worker/routes/life-book-ai.js:1489`, `:1535`)
   - 핵심 성향 블록만 빠짐: 연애 비책(`worker/lib/love-secret-ai-prompt.js:482`, 12줄→0줄), 인연의 서(`worker/routes/master-love-codex.js:719-722`, 10줄→0줄)
   - `__tests__/ui/saju-temperament-prompts.test.mjs:140`은 승인 판정 없는 입력만 봐서 놓쳤다. 누락을 고정한 테스트도 있다: `love-secret-ai-prompt.gate.test.js:347`, `life-book-ai.sections.test.js:807`, `master-love-codex-paid-delivery.test.js:702`
2. ★ **성향이 얕다.** 사주 대표 성향은 일간 10가지뿐이다. 일간×월지×격국×강약이면 표본 1,500건에서 336가지로 갈린다. 인생의 책 계열 명식은 오행이 개수로만 와서 오행 성향이 0건이다(`worker/lib/trait-profile/saju.js` `hasRatios`).
3. ★ **틀린 계산.** 자미 주제 궁 이름 불일치, "핵심 주성"이 궁 순서상 앞의 네 별, 베다 음력 미변환, 점성 유료 본문에 생시 미상 미전달, 연이 점성 출생지 미수집, 본명숙 33.1%만 월숙표와 일치, 지오맨시 형상 13/16 오류, 마인드스캔 고정 신호, 별자리 운세 날짜 순번, 건강 카드 기준 30%.
4. ★ **공감 규칙이 흩어졌다.** 영냥이 `prompts/domain/recognition.ts`에만 있고 조건문으로 흐려진다. 공통 계약 `worker/lib/consultation-answer-contract.js` `RULES_KO[2]`는 "첫 문단은 고객의 질문에 대한 답으로 시작한다"라 성향 먼저와 부딪힌다.
5. 같은 명식이 상품마다 "공감형", "극한 냉정형", "승부욕의 화신"을 함께 받는다(보고서 02 A절).
6. ★ 채점기는 첫 장의 꼬리표만 본다(`scripts/verify-consultation-voice.mjs`).

### 조사 보고서 (원문, `innate-temperament-2026-12-17/`)

| 파일 | 내용 | 쓰는 단계 |
|---|---|---|
| [01-saju-engine-and-traits](innate-temperament-2026-12-17/01-saju-engine-and-traits.md) | 사주 규칙·성향 지식, 프로필 2판 순서 | 1-2, 2-1, 2-3, 3-1 |
| [02-saju-static-products](innate-temperament-2026-12-17/02-saju-static-products.md) | 사주 정적 상품 표, 먼저 손댈 10개 | 3-1 |
| [03-ziwei](innate-temperament-2026-12-17/03-ziwei.md) | 자미 계산·해석·상품, 프로필 제안 | 1-3, 2-1, 2-4, 3-2 |
| [04-western-astrology-human-design](innate-temperament-2026-12-17/04-western-astrology-human-design.md) | 점성·휴먼디자인 | 1-3, 2-1, 2-4, 3-2 |
| [05-vedic-nakshatra-sukuyo](innate-temperament-2026-12-17/05-vedic-nakshatra-sukuyo.md) | 베다·나크샤트라·숙요 | 1-3, 2-1, 2-4, 3-3 |
| [06-tarot-and-divination](innate-temperament-2026-12-17/06-tarot-and-divination.md) | 타로·룬·주역·이파·지오맨시·관상 등 | 1-3, 2-5, 3-4 |
| [07-yeongnyangi](innate-temperament-2026-12-17/07-yeongnyangi.md) | 영냥이 성향 경로, 충돌 지시, 고칠 것 10개 | 2-2 |
| [08-llm-matrix](innate-temperament-2026-12-17/08-llm-matrix.md) | 영냥이 외 LLM 상품별 첫 장·근거·핀·변경 크기 | 1-2, 2-3, 2-4 |

## 목표 글: "알아봐 주기"

규칙 전문은 [consultation-voice.md](../context/consultation-voice.md) 규칙 13이다. 장면 → 남들이 오해하는 점 → 지키려던 속마음 → 장점 → 약점과 도움 되는 행동 → 이번 질문의 답. 승인된 예시(1990-05-15 10:30 여성, 경금 일간·巳월·신약, "이직해도 될까요?", 연이):

> "맡은 일이 생기면 힘들다는 말보다 손이 먼저 나가는 분이에요. 그래서 다들 강한 사람으로 보지만, 속에서는 '내가 놓으면 무너진다'는 마음이 먼저 움직여요. 초여름 불 앞에 놓인 쇠로 태어나서, 버티는 힘은 남다른데 식힐 틈은 스스로 챙기지 않거든요. 약속을 끝까지 지키는 것이 가장 큰 장점이고, 지친 뒤에야 도움을 청하는 것이 약점이에요. 그러니 이번 이직은 '버틸 수 있는가'가 아니라 '짐을 나눠 질 수 있는 자리인가'로 고르세요."

## 설계 (2-1에서 만들고 그 뒤 단계가 쓴다)

1. **성향 프로필 2판** `worker/lib/trait-profile/`. 체계마다 파일 하나와 원고(KB) 하나. 모양을 하나로 맞춘다.

   ```js
   fact    = { key, layer, label, evidence, scene:[], misread:[], need:[], strength:[], weakness:[], help:[], topics:{}, weight }
   profile = { version:'trait-profile-v2', kbVersion, system, headline, facts /* 최대 8 */, tensions:[{a,b,synthesis}], dataQuality, timeUnknown }
   ```

   `label`은 고객에게 보여도 되는 쉬운 이름, `evidence`는 계산 사실이다. `topics`는 사랑·일·돈·관계·마음·결정에서 이 성향이 어떻게 나타나는지 한 줄씩이다. 우선순위는 계획의 표와 각 보고서의 프로필 제안 절을 따른다.

   | 체계 | 대표 성향 | 이어지는 근거 | 재사용할 계산·원고 |
   |---|---|---|---|
   | 사주 | 일간 × 태어난 달 | 격국, 일주·일지, 정·편을 나눈 십성, 성립한 십성 조합, 강약의 원인, 오행, 합충 | `lib/saju/reading-depth.mjs`, `lib/saju/natal-core/climate.mjs`, `approvedSajuLabels`, `gradePatterns`(`worker/yeongnyangi/fortune/saju/judgement.ts`) |
   | 자미 | 명궁 주성(쌍성은 조합, 빈 궁은 맞은편 별) | 생년 사화, 격국, 신궁, 복덕궁(속마음), 천이궁(겉모습) | `ZW_STAR_CORE_PROFILE`, `sihuaLandings`, `starStrength` |
   | 서양 | 태양·달·상승 | 상승 주인 별, 긴장각, 원소 치우침, 수·금·화 | `worker/lib/astro-natal-reading.cjs`, `js/core/astro/natal-reading.js` |
   | 베다 | 달 낙샤트라·파다 | 라그나와 주인 별, 달 라시, 아트마카라카, 요가 | `worker/lib/nakshatra-lord-report.js`, `worker/yeongnyangi/fortune/vedic/derived.ts` |
   | 숙요 | 본명숙(월숙표, 한자 병기) | 숙 7분류, 칠요 | `worker/lib/nakshatra-japanese-calendar.js`, `constants/nakshatra-expert-prose.js` |
   | 타로 | '나' 자리 카드 | 수트 치우침(우연 기준 보정), 정·역, 코트 카드 | 찻집 `buildTarotSpreadDigest` |

2. **알아봐 주기 계약** `answer-voice-v6`(`worker/lib/consultation-answer-contract.js`)와 영냥이 recognition 새 판. v1~v5는 글자 그대로 둔다.
3. **성향 → 주제 배정.** 장마다 쓸 성향 사실을 코드가 나눠 준다. 빠지면 거부하지 않고 원고 문장으로 보강한다. 2.4-2의 `createSignatureFinisher`를 넓혀 쓴다.
4. **교차 일치.** 초융합·영냥이 융합·나침반은 두 체계 이상이 함께 가리키는 성향을 먼저 말한다. 숙요와 베다는 한 근거다. 부록 G의 7축을 쓴다.
5. **정적 공용 요약** `lib/saju/temperament-summary.mjs`(3-1).
6. **스위치와 판 고정.** `worker/lib/engine-rollout.js`에 상품 id를 쉼표로 적는 스위치 하나(`SAJU_SHINSAL_FACTS_V1`과 같은 방식). 새 기록을 만들 때만 판을 저장하고, 표식이 없는 기록은 옛 경로로 끝낸다. `pinTraitFirst`는 'v1'만 인정하므로 상수를 바꾸지 말고 두 값을 모두 받게 한다.

## 정한 기준 (계획 승인에 포함)

- 이미 산 결과는 글과 계산을 바꾸지 않는다. 판정이 틀렸던 카드도 같다.
- 강약·용신은 승인 엔진 한 벌을 쓴다. 서양 하우스는 검증을 마친 Placidus, 상승 주인 별은 전통 방식(현대 행성은 보조)으로 통일한다.
- 새 고정 문구는 한국어부터 넣고 다른 언어는 지금 글을 유지한다. LLM 상담은 고객이 고른 언어로 나온다.
- 본명숙 산출법은 2차 배포에서 LLM·무료·정적 상품에 **한꺼번에** 켠다. 중간에 상품끼리 어긋나지 않게 하려는 순서다. 27숙 원고 통합은 3-3에서 한다.
- 룬·주역·이파·지오맨시·이집트·홍차·해몽·요가에는 타고난 성향 장을 만들지 않는다. 타로는 "지금 취하고 있는 태도"로 쓴다.
- 휴먼디자인 계산은 외부 검증이 끝났다. 손대지 않고 뜻만 연결한다.
- 오행 과다 29%·부족 16% 임계는 유지하고 희신은 넣지 않는다(2026-11-22 확정).

## 단계

### 1차 배포 — 근거 복구와 멈춘 작업
- [x] **1-1A.** 2.4-2 대표 4종(인생의 책·인생 총운·연애 비책·신년운세)을 main에 반영
- [x] **1-1B.** 2.4-6c 판 고정과 정적 2판 문구를 main에 반영. `READING_EDITION_CUTOFF`(`lib/consultation/reading-edition.mjs:13`, 지금 `2027-02-13`)는 1차 배포 직후 시각으로 당긴다. 지금 값이면 계속 팔리는 `saju-guardian-unlock`과 사주 묶음의 새 구매자만 옛 글을 본다. 정확한 시각은 배포 직전에 메인 세션이 정한다. 3차에서 판이 하나 더 생기므로 판 목록을 늘릴 수 있게 둔다
- [x] **1-1C.** 계산 교체 2차: vedic-compatibility-per-use, openKemetModal, royal-tea-oracle, physiognomy-pastlife-compatibility, destiny_meeting_place, physiognomy-ogwan-mole-deep, destiny-bias-analyze, daily-fortune-reading
- [x] **1-2.** 성향 근거 복구: 초융합, 연이·네오 운명 상담, 인연의 서(궁합 포함). "규칙 **또는** 성향"을 "규칙 **과** 성향"으로 바꾸고, 1-1A의 `buildSignatureFacts`를 쓴다. 승인 판정을 켠 입력의 테스트를 더한다
- [x] **1-3.** 계산 정정(새 상담부터): 자미 주제 궁·핵심 주성·신궁 중복 집계·출생지, 베다 음력·윤달과 다샤 종료일, 점성 생시 미상 하우스 제거, 연이 점성 출생지 입력, 지오맨시 형상표와 서버 재계산. 저장본 없이 다시 그리는 상품은 1-1B의 새 판에만 적용
- [x] **1-4.** 검증과 배포(메인 세션). 2026-12-17 08:39 KST 완료, 실행 49929919563, 운영 `48bc7326c6`. 배포 전에 한 일:
  - `lib/consultation/reading-edition.mjs`의 2판 `startsAt`(임시 `2026-12-18T00:00:00+09:00`)을 최종 시각으로 바꾼다. 배포가 끝나는 시각보다 앞서면 옛 구매자의 글이 바뀐다
  - 합쳐진 main에서 전체 검사를 한 번 끝까지 돌린다(1-1B와 1-2는 중간에 고친 뒤 남은 단계만 이어 돌렸다)
  - (고침) 연이·네오 운명 상담의 보완 호출이 추정 입력 50,000을 넘으면 성향 줄을 뺀다. 주 모델(Gemini)과 예비 모델 모두에 걸리는 한도다
  - (고침) 생시 미상 점성 화면의 장 제목에서 달·하우스 이름을 빼, 옛 구매자(1판 본문)와 새 구매자(2판 본문) 모두에게 맞게 했다

### 2차 배포 — LLM 상담 전체
- [x] **2-1.** (2-1a 공용 틀·사주 원고·v6·채점기, 2-1b 자미·서양, 2-1c 베다·숙요·타로와 본명숙 핀. 1차 배포 전에는 push하지 않는다) 공용 장치: 프로필 2판과 원고, 검수표 `docs/context/trait-kb-review.md`, `answer-voice-v6`, 채점기 확장, 본명숙 산출법 함수와 핀
- [x] **2-2.** 영냥이 28종과 무료 운세(최우선). main `b4a46ba2e1`, 결과 `results/2-2.md`. 숙요 원고는 2-4a에서 잇는다
- [x] **2-3.** (2-3b도 완료, main `a047540143`, 결과 `results/2-3b.md`. 2-3a 초융합~찻집 사주는 완료, main `6f5835ca93`, 결과 `results/2-3a.md`. 2-3b = 작명~나침반) 사주 계열: 초융합, 운명 상담, 인연의 서, 네오 작전실, 카르마, 찻집 사주, 작명, 고급 궁합(두 사람 성향 장 신설), 라이트 궁합, 시빌라, 바람끼, 나침반
- [x] **2-4.** (2-4a 결과 `results/2-4a.md`. 2-4b main `f2cfe6ed4a`, 결과 `results/2-4b.md`. 2-5b에 함께: 자미 질문 화면 자시(0시) 출생이 `0 || undefined`로 생시 미상이 되는 오류) 별 계열: 자미 상담·심화(대한·유년 근거 추가), 점성, 베다, 나크샤트라, 숙요 궁합(임의 분류 제거), 찻집 숙요, 질문 AI 4종, 휴먼 디자인. 본명숙 통일
- [x] **2-5.** (2-5b 완료: main `15a734e09c`, 결과 `results/2-5b.md`. 2-5a 완료: main `20698c005a`, 결과 `results/2-5a.md`. 2-6에서 오라클 14장 호출(전 71,394자)도 실제 토큰을 잰다. 2-5a = 타로 상담. 2-5b = 토템·손금·반려동물·해몽·요가, 그리고 본명숙 시간대 오류: `worker/lib/sukuyo-astronomy.js`의 `parseTimezoneOffset("")`가 0을 돌려줘 시간대를 넘기지 않은 화면에서 한국 시각 15시 이후 출생의 숙이 하루 밀린다. 새 결과만 고친다) 타로·기타: 오라클 4종, 연애, 마인드스캔(고정값 제거), 셀레스티얼, 찻집 타로, 토템, 손금, 반려동물, 해몽, 요가. 함께 처리: `love-secret-ai.js:1891`의 핀 덮어쓰기(연애 비책 2판), 카르마·찻집 후속 질문의 옛 말투
- [x] **2-5c.** (main `83c73eb3ab`, 결과 `results/2-5c.md`. 남은 것 → 3-2: 정적 자미 4장·셸 기본 명반·무료 `/ziwei/chart/`·토스 무료 명반의 정오 명반, `fortune.js` handleZiweiAIPrompt 직접 경로 서버 규칙, 비한국어 차단 안내) 생시 미상 자미. 사용자 지시(2026-12-17): "생시 미상 자미 정오 명반 문제도 같이 고쳐줘야할것 같고 자미두수는 태어난 시간이 정확해야하며, 다르면 명반 자체가 다 달라진다. 라는 부분을 명시해줘". AskUserQuestion 답: "자미 단독 상품은 생시 필수 (추천)".
  - 자미 단독 상품(상담·심화·궁합·질문 AI 등)은 결제 전 입력 단계에서 태어난 시간을 받아야 진행한다. 모르면 이유를 안내하고 시간 없이도 되는 사주·점성 등으로 안내한다.
  - 여러 체계를 섞는 상품(초융합·영냥이 융합 등)은 생시 미상이면 자미만 빼고 나머지로 푼다. 정오 명반 사용 금지.
  - 문구 "자미두수는 태어난 시간이 정확해야 하며, 시간이 다르면 명반 자체가 모두 달라집니다"를 입력 화면과 결과 첫머리에 넣는다.
  - 이미 산 결과는 그대로. 결제 후 생성 단계에 새 거부 조건을 넣지 않는다(이미 결제된 생시 미상 진행 기록은 시작한 판대로 끝까지).
- [x] **2-7.** (운영 반영은 아래 "2-7 운영 반영" 줄. 2026-12-18 결정: 결과 화면은 배치만, 흐름은 질문·확인·대기 화면만, 추천 버튼은 누르면 바로 보냄+"추가 질문 1회를 써요" 표시, 1차 대상 영냥이 질문 상담+토스 연이 편지, 웹 연이 추가 질문은 범위 밖. 2차 배포 뒤 별도 배포 — 2차 dispatch 전 push 금지. 목업 scratchpad/2-7/) 후속 질문 추천. 사용자(2026-12-18): "이어서 하는 질문에 대해서는 쉽게 이해하기 좋도록해줘 현재 방식이 질문을 추가로 받아서 진행하는것인데 다소 어려운것 같다". 질문 답 "무엇을 물어야 할지 모름 (추천)" → 상담 내용에 맞춘 추천 질문 2~3개를 눌러 바로 묻게 한다. 후속 질문이 있는 모든 상품 조사 후 적용, 화면 360·390px 확인
- [x] **2-6.** (결과: [2-6a 토큰 실측·실호출 준비](innate-temperament-2026-12-17/results/2-6a.md), [2-6b 영냥이 입력 상한 안전망](innate-temperament-2026-12-17/results/2-6b.md), [2-6c 실호출 6건 검수](innate-temperament-2026-12-17/results/2-6c.md), [2-6d 승인 제안 적용](innate-temperament-2026-12-17/results/2-6d.md), 실호출 원문 [2-6-live/](innate-temperament-2026-12-17/results/2-6-live/README.md). 3판 startsAt은 2026-12-18 15:00 KST로 고정했다) (초융합 2단계 입력이 추정 61,780토큰이다. 상한 50,000은 실제 countTokens로 판정하므로 배포 전에 실제 값을 잰다) 실호출 6건(영냥이 경로 3건, 공용 계약 경로 3건) → 본문 전체 전달 → 보정 → 배포
- [x] **2-8.** 2차 운영 배포 완료(2026-12-18 10:21 KST, run 50196644564, 운영 SHA `59a37259e9`). 사용자 승인 원문(2026-12-18): "응 함께 내보내고 운영 배포 진행해줘" — 1차 뒤 main 에 오른 다른 세션 커밋(Mayi 결제·관상, 화면 개선, 규칙 문서) 포함. 배포 확인: /api/version SHA 일치, 공개 화면 5곳 200, 숙요 달력 2026-12·2027-02 전통 월숙표와 날짜마다 일치, 영냥이 "상담하기" → /yeongnyangi/fortune/ 이동·pageerror 0. 다음: 2-7 push 허용 → 3차. 3판 `startsAt`(`lib/consultation/reading-edition.mjs:13`)은 `2026-12-18T15:00:00+09:00`이다. 배포가 그 시각 뒤에 끝날 것 같으면 시각을 더 뒤로 미룬 뒤 배포한다
- [x] **2-7 운영 반영.** 2026-12-18 사용자 승인 "운영에 내보내는것까지 진행해줘", "응 그림 재압축하고 운영 배포까지 진행해줘". 토스 펼친 크기 초과(main 100,155,416, 원인 d713c2faac 관상 그림 27장)를 재압축(4c33f5eb59, 745,300→357,686바이트, 384px q62)으로 해소 → 2-7 push 03dace935a → 다른 세션 배포 run 50224630982 로 운영 28337a787a 에 포함. 운영 확인: 그림 바이트 일치, 영냥이 질문 화면 예시 3개·버튼 첫 화면 안·pageerror 0

- [x] **2-9.** (main push 완료, 결과 `results/2-9.md`. 운영 반영은 별도 승인) 영냥이 질문 상담 장 구성(2-6c 제안 13). 사용자 선택(2026-12-18, AskUserQuestion 직접 답): "질문 중심 7장 (추천)", "고등어 먼저 (추천)". 다시 묻지 않는다.
  - 상태: 워크트리 `D:\Development\codedestiny-worktrees\yn-question-chapters-20261218-142217`(브랜치 `wt/yn-question-chapters-20261218-142217`, 기준 3704567362), **로컬 커밋 67c94a9d9a, push 안 함.**
  - 바꾼 것: `worker/yeongnyangi/fortune/life-consultation.ts` 질문 갈래(BRANCH_TITLES 16종 × 3장: life-scene·life-hinge·life-moves가 일·돈·사랑 장 자리), 장마다 소절 2개(본문 + 접히는 'evidence' "이 장을 읽은 근거"), 장마다 있던 실천 소절은 7장(evidence "이렇게 읽은 근거" + action "먼저 할 일과 확인 기준")으로 모음. 장 수 7(타로 6)·총 분량·가격 그대로. 스위치 `YEONGNYANGI_QUESTION_BRANCHES_V1: 'mackerel'`(worker/lib/engine-rollout.js), 한국어 새 주문만(service.ts), 저장된 manifest 는 그대로라 판 고정은 자연히 된다. 장 표식 `questionBranches: 'question-branches-20261218'`. base-chapters.ts 에 `baseHint`(lens 를 갈래 1장이 맡음). 공개 문구: YeongnyangiGuide.tsx 예시 장 목록·설명, reading-depth-copy.ts ko, LIFE_TIER_SCOPES.mackerel.
  - 🔴 함정(실측): 장마다 블록 2개 이상(reading-quality.ts:87 block_count)과 출처 달린 'evidence' 블록(providers/chapter.ts:388 CHAPTER_EVIDENCE_INCOMPLETE)이 필수다. 소절 1개 장은 mock 주문이 GENERATION_REVIEW_REQUIRED 로 끝났다. 그래서 장마다 짧은 근거 소절을 남겼다(가드는 완화하지 않음).
  - 검증: yeongnyangi-*.test.mjs 1001 통과(billed-input 고정 해시 시험은 옛 구성 기준이라 unpinnedFlags 에 새 스위치 '' 추가), life-consultation 새 시험 3건, consultation-budget·consultation-live-run-gate(mock 7/7·rehearse-live) 통과. 첫 check:fast(--base=origin/main)는 위 두 시험만 실패 → 고친 뒤 **전체 check:fast 미재실행**.
  - 다음: gate.lock 잡고 origin/main 머지 → `npm run sitemap:generate`·`node scripts/audit-ai-locale-calls.mjs --write` → `npm run check:fast -- --base=origin/main` → `npm run check:pre-push` → `git push origin HEAD:main`. 화면 360·390px: /yeongnyangi/ "결제 전에 알아두기" 장 목록, mock 결과 화면(7장 근거·실천). 운영 배포는 별도 승인. 결과는 results/2-9.md.
  - 범위 밖 보고: 연어 이상 등급은 같은 반복 문제가 남음(사용자가 고등어 먼저 선택). 다른 언어 tierScopes 는 옛 문구 유지(새 구성은 한국어 주문만).

### 3차 배포 — 고정 문구 결과 전체 (상품마다 계산 → 판 고정 → 성향 먼저)
- [x] **3-1a.** (main `5fe93a39f3`, 결과 `results/3-1.md`: 공용 성향 요약 `lib/saju/temperament-summary.mjs`, /saju/free 성향 문단, 4판 판 고정(`STATIC_JUDGEMENT_EDITION`) 위 헬스·퀀텀·매력·에너지·동물점 판정 정정, 무료 원국 해석 이름표. 🔴 4판 `startsAt` 은 임시 `2026-12-24T15:00:00+09:00` — 3차 배포 직전에 메인 세션이 배포 완료 뒤 시각으로 정한다)
- [x] **3-1b.** (main `2dc88d76fb`, 결과 `results/3-1b.md`: 종합 사주 section_summary 판 고정·4판 정정, 수호령 4판 서버 규칙 재작성, 오늘의 사주·인연 장소 성향 한 줄. 🔴 화면 미검증 — 4판 startsAt 확정 뒤 오늘의 사주 개인 카드 "타고난 결"·인연 장소 요약·수호령 인장/흐름 패널 360·390 확인. 범위 밖 보고: TS_DEEP 겁재 "승부욕의 화신", paid-renderers guiinByDom.earth "금融" 오타, tsInfo.desc "!" 뒤 조사, 수호령 월령 카드가 월간 오행을 씀)
- [x] **3-1c.** (main `3920002e81`, 결과 `results/3-1c.md`: 극T·사주 네컷·테토/에겐 무료 카드가 4판부터 대표 성향 먼저, 일치 0→3000/3000. 번들 `js/core/saju/temperament.generated.js` 지연 로드. 🔴 실제 셸 360·390 은 4판 startsAt 확정 뒤 확인. 범위 밖: fortune-ui.css `.t-copy-paragraph`·`.t-info-text` keep-all 없음, 네컷 행운 아이템·희귀 카드 무작위, 레이더 일간 고정표) 셸 극T·테토/에겐 카드 성향 말 맞추기(운명 구조도 1위 일치 7%). `js/core/saju/extremeTResult.js`·`reportDashboard.js`·`js/entertain-engine.js`. tetogen 은 1판 해시 고정이라 셸 4판 분기·판 고정부터, sync:public 미러 동반
- 원래 3-1b 범위: 종합 사주 `section_summary`(EDITIONED_READINGS 에 넣어 판 고정부터; 주 십성 월지 우선·재물/귀인 오행 용신 기준·정본 신살·조사 오류), 수호령 재작성(브라우저 렌더 → `/api/reading-edition` 4판 규칙), 오늘의 사주·인연 장소 성향 한 줄, 셸 극T·테토/에겐 카드 말 맞추기(운명 구조도 1위 일치 7%)
- 원래 3-1 범위: 사주: 운명 구조도를 기준으로 셸 카드·`/saju/free`·종합 사주의 말을 맞춘다. 건강 카드·인연 장소·오늘의 사주·매력·퀀텀·에너지 카드는 판정을 고친다. 수호령은 글을 새로 쓰고, 동물점은 공용 성향 요약을 먼저 보인다
- [x] **3-2a.** main `4f479f141c`(2026-12-19 push, check:fast·pre-push 통과, 결과 `results/3-2.md`). 점성 심화·별의 방 4판 Placidus+성향, 자미 정적 4장 4판 성향·생시 미상 안내, handleZiweiAIPrompt 생시 미상 새 요청 결제 전 422. 🔴 화면은 시험 페이지만 확인 — 4판 startsAt 확정 뒤 실제 셸에서 한 번 더 본다
- [x] **3-2b.** (2026-12-19 완료. **3-2b3 main 반영 완료**: 로컬 커밋 4개(`19a4fb2669`~`94b3e1e2b4`)는 다른 세션(garden-1219)의 머지 `f0fa34a113`으로 main 에 올라갔다. 세션 6b830d55 가 확인하고 토스 타입 검사 통과 뒤 워크트리를 배수했다. 그 전 기록: **3-2b1 완료** main `de2a125bc8`, 결과 `results/3-2b1.md`, 워크트리 배수함. **3-2b2 완료** main `e1434f4b30`, 결과 `results/3-2b2.md`, 워크트리 배수함. **3-2b3 🔴 push 안 됨**: 워크트리 `D:\Development\codedestiny-worktrees\ziwei-chart-3-2b3-20261219-015202`(브랜치 `wt/ziwei-chart-3-2b3-20261219-015202`) 로컬 커밋 `19a4fb2669`(/ziwei/chart/) `f02b2fa779`(토스 무료 명반) `bb75cc52e0`(셸 renderZiwei+미러) `94b3e1e2b4`(results/3-2b3.md). 대상 시험·화면 visual-checker 통과, **check:fast·pre-push 미실행**(잠금 대기). 할 일: 잠금 → fetch·origin/main 머지 → `npm run sync:public` 두 번 같은 해시까지 → `npm run sitemap:generate` → 결과물 커밋 → app/ 타입이 바뀌었으니 apps/toss/node_modules 정션을 루트 것으로 걸고 토스 타입 검사 → `npm run check:fast -- --base=origin/main` → `npm run check:pre-push` → `git push origin HEAD:main` → 토스 정션 rmdir → 배수. 처음 지시:  세 갈래로 나눠 하위 에이전트에 맡김: **3-2b1** 시나스트리 2종·자미 궁합(판 고정 먼저, 두 사람 성향), **3-2b2** 별자리 운세 실제 해·달 위치, **3-2b3** 셸 기본 명반·무료 /ziwei/chart/·토스 무료 명반 생시 미상 정오 명반 제거. 결과 `results/3-2b1.md`·`3-2b2.md`·`3-2b3.md`) results/3-2.md "남은 일": 별자리 운세 실제 해·달 위치(gen-daily mkZodiacs·day-relation, 공개 SEO 페이지), 시나스트리 2종 판 고정 먼저(astro-synastry.js, 상대 생시 12:00 문구), 자미 궁합 두 사람 성향+판 고정, 셸 기본 명반·무료 /ziwei/chart/·토스 무료 명반 생시 미상 정오 명반 제거(산 사람 잠금 패널은 남기고 결제 전 게이트)
- 원래 3-2 범위: 자미 12궁·심화·궁합, 점성 상담·별의 방·시나스트리, 별자리 운세(실제 해·달 위치로)
- [x] **3-3.** (1차분 완료: main `a0d052e47c`·`70ea28d789`, 결과 `results/3-3.md`, 워크트리 `sukuyo-vedic-3-3-20261219-035738` 2026-12-19 배수함. 남은 일은 3-3b. 처음 기록: 2026-12-19 03:58 하위 에이전트 시작, 워크트리 `sukuyo-vedic-3-3-20261219-035738`. 에이전트가 직접 push·`results/3-3.md` 기록. 이어받는 세션은 그 문서와 `git log origin/main` 으로 push 여부를 보고, 안 됐으면 워크트리에서 이어 한다) 숙요·베다·나크샤트라: 27숙 원고 통합, 궁합은 두 사람 성향 먼저, 계산법 안내 글(`app/sukuyo/*`) 수정
- [x] **3-3b.** (2026-12-19 완료, 세 갈래 하위 에이전트. **3-3b1** 전생 리딩·연간운 main `a9418101a1`, 결과 `results/3-3b1.md`. **3-3b2** 나크샤트라 궁합·VVIP 1장 main `08927e6e7f`, 결과 `results/3-3b2.md`(베다 기본 풀이는 미수정 → 3-3c). **3-3b3** 셸 무료 숙요 원고(4판 KB 지연 번들, 옛 표 불변) main `663c294fa4`, 결과 `results/3-3b3.md`. 🔴 세 화면 모두 실제 셸은 4판 startsAt 확정 뒤 360·390 재확인. 처음 기록: `results/3-3.md` "남은 일 (3-3b)"이 정본, 다시 조사하지 않는다) 숙요 전생 리딩(`sukuyo-past-life-reading`: 두 사람 성향 칸+화면 렌더러, 해시 점수 7종 제거, 판 고정), 나크샤트라 궁합(`nakshatra-compat`, 저장형: 두 사람 달 낙샤트라 성향을 첫 장으로), 셸 무료 숙요 화면 원고(`js/saju-engine-tarot-sukuyo-quantum.js` 昴·軫·危·胃·室 오독 — 유료 본성 심화 1판과 묶여 있어 셸 전용 사본을 나누거나 4판 KB를 읽게 한 뒤 고친다, `sync:public`), 연간운(`sukyo_yearly_fortune_unlock`: 거리 9·18 성위 판정·테마·점수·귀인 해시, 4판 계산 정정), VVIP 통합서(`nakshatra-vvip-codex`: 성향을 1장으로), 베다 기본 풀이(`vedic_basic_reading`: 나디 표·친적 6칸·요가 조건, 3-2/1-3 범위 확인 후). 결과 `results/3-3b.md`
- [x] **3-3c.** (2026-12-19 완료, 세 갈래 하위 에이전트. 사용자 결정 원문(2026-12-19): "3-3c 이어서 진행해줘, 안내 문구는 정정하고 토스 연간운도 4판으로". **3-3c1** 베다 기본 풀이 그리기 전 판 조회(실패 1판)·4판 나디 8·친적 6·요가(가자케사리 달 기준·샤샤·다나 2=11 주인)·카라캄샤 정정 main `d80ceb5519`, 결과 `results/3-3c1.md`. **3-3c2** 4판 인연 도감 상대 칸 오독 제거(서버 `sukuyoCompatPartnerText`)·인연 레이더 상세 안내 정정(9축·10지표·30일 계획 삭제, 패널 02·04·05·08 글 카드) main `e59309eb65`, 결과 `results/3-3c2.md`. **3-3c3** 토스 연간운 4판(웹과 같은 판 조회·계산, 화면 null 점수 숨김) main `53506d9d28`, 결과 `results/3-3c3.md`. 🔴 토스 화면은 앱 출시 필요 — 출시 전 운영 배포 시 옛 앱에 숫자 없는 "흐름 지수 / 100" 4줄. 사용자 결정(2026-12-19): "토스는 일단 빼고 진행해" → `worker/toss/sukuyo-yearly.js` `TOSS_SUKUYO_YEARLY_EDITION4=false`(main `4544fe1619`, 꺼짐 출력이 fc0daa10e4 이전과 10/10 동일). 토스 앱 출시 때 true 로 바꿔 배포(`results/3-3c3.md` "토스 4판 스위치"). 🔴 실제 셸·토스 화면은 4판 startsAt 확정 뒤 360·390 재확인. 처음 기록: 3-3b 남은 일. 정본은 `results/3-3b1.md`·`3-3b2.md`·`3-3b3.md`, 다시 조사하지 않는다) ① 베다 기본 풀이(`vedic-astrology.html`): 나디 표 8개(`NKNADI` :1343)·친적 6칸(`PFRIEND` :1986-1996)·요가 조건 — 그리기 전에 `/api/reading-edition`으로 판을 받아(실패 1판) 렌더에 넘기는 구조 먼저, `sync:public`. ② 셸 궁합·인연 화면 `SY_MANSION_PROFILE_OVERRIDES`·`SY_MANSION_COMPAT_OVERRIDES`의 昴·軫·危·胃 오독(3-3b3 범위 밖 보고). ③ 사용자 결정 필요: 인연 레이더 상세 안내(`content/product-details/sukuyo-bond-radar/panels.cjs`)가 4판에 없는 9축 레이더·10지표·30일 계획을 약속 — 문구 정정 여부. 토스 연간운(`worker/toss/sukuyo-yearly.js`+`apps/toss/src/SukuyoYearly.tsx`) 4판 전환 여부
- [ ] **3-3d.** (이 문서 범위 밖 후속 후보, 사용자 확인 뒤 별도 작업. 근거 `results/3-3c1.md`·`3-3c2.md` 범위 밖) 인연 도감 상대별 점수·분류·정렬 해시(규칙 5, 4판에도 "끌림 73" 노출), 토스 전생 리딩(`worker/toss/sukuyo-past-life.js`) 옛 엔진의 오독·해시 지수, 토스 베다 기본 풀이 1판 고정, 베다 우파파다 라그나 계산식·조사 오류("재물를")·에너지 처방 색상 코드 노출
- [x] **3-4.** (2026-12-19 완료: main `5e72ab79cb`, 결과 `results/3-4.md`. 원 세션이 main 빨강(4d2904e481)으로 push 보류 후 멈춰, 세션 6b830d55 가 main 녹색 확인 뒤 머지·check:fast·pre-push 로 이어서 push, 워크트리 배수. 처음 기록: 2026-12-19 03:58 하위 에이전트 시작, 워크트리 `divination-3-4-20261219-035801`. 3-3과 같은 방식, 결과 `results/3-4.md`) 룬·이파·주역·홍차·이집트·관상: 무늬표·변효·고정값 정정
- [x] **3-5.** (2026-12-19 완료. 사용자 승인 원문: "같이 배포해"(다른 세션 FLOW_V2 결제 시트 5커밋·연꽃 정원 96a9089a44 포함). 4판 startsAt `2026-12-19T19:00:00+09:00` 확정(main `ec1cbb7194`·`2e74afda4a`·`d9b1f186ac`, 셸 화면 4/6 시계 이동 확인, 2개는 테스트 대체). production dispatch run 50455079186 @ `d9b1f186ac`, 16:03 KST 성공, /api/version gitSha 일치, 공개 화면 200, 운영 번들 startsAt 19:00 확인. 토스 연간운 4판은 스위치 꺼짐. 범위 밖: 베다 에너지 탭 어절 끊김·색상 코드 노출·reading-edition 16회 호출) 검증과 배포, 문서 `done`, 워크트리·임시 파일 정리

## 작업 규칙 (모든 단계 담당)

1. **워크트리.** 1-1은 위 표의 워크트리를 이어 쓴다. 다른 단계는 `powershell -File scripts/create-safe-worktree.ps1 -Slug <단계>`로 새로 만든다. 맡은 워크트리 밖의 파일과 다른 세션의 워크트리는 건드리지 않는다.
2. **판 고정.** 새 기록만 새 판으로 시작하고, 진행 중인 기록은 시작한 판으로 끝내며, 산 결과는 저장된 원본을 연다. 저장본이 없는 상품은 판 고정을 먼저 둔다.
3. **결과 미전달 금지.** 새 거부 조건을 만들지 않는다. 빠지면 보강하고 형식은 교정한다.
4. **LLM 호출 0회.** mock과 순수 함수 실행으로만 확인한다(2-6만 예외).
5. **지어내지 않는다.** 해시·난수로 만든 값을 계산 결과처럼 쓰지 않는다. 점수마다 근거 사실을 댈 수 있어야 한다.
6. **함정 메모를 먼저 본다.** `C:\Users\user\.claude\projects\d--Development-code-destiny\memory\`의 `worktree-mechanics.md`, `windows-shell-crlf-pitfalls.md`, `guard-and-test-pitfalls.md`, 정적 셸을 고치면 `static-shell-pitfalls.md`.
   - CRLF 파일은 node로 고친다. 새 워크트리에서 전체 게이트를 돌리기 전에 `npm run fortune:build-data`.
   - 프롬프트나 LLM 호출이 바뀌면 `node scripts/audit-ai-locale-calls.mjs --write`. `paid-*.src.js`를 고치면 `node scripts/extract-saju-section-runtime.mjs --write`. 셸·미러를 고치면 `npm run sync:public`, 공개 페이지를 고치면 `npm run sitemap:generate`.
   - `app/`·`lib/` 타입을 바꾸면 CI의 Toss 타입 검사도 로컬에서 돌린다.
   - `__tests__/worker`는 `node scripts/run-mock-tests.mjs jest <경로>`, `__tests__/ui/*.test.mjs`는 `node --test`. 표본은 날짜를 고정하고 `TZ=UTC`에서도 통과시킨다.
7. **무거운 검사는 한 번에 하나.** `check:fast`·`check:pre-push`·전체 테스트를 동시에 돌리면 헛실패가 난다. `mkdir D:/Development/Temp/claude/s/632997661524/scratchpad/gate.lock`이 성공했을 때만 돌리고, 끝나면 그 폴더를 지운다. 이미 있으면 기다린다. 45분 넘게 남아 있으면 지우지 말고 보고한다.
8. **push.** 잠금을 잡은 채로 origin/main을 머지 → `npm run check:fast -- --base=origin/main` → `npm run check:pre-push` → `git push origin HEAD:main`(단독 명령) 순서로 한다. 커밋은 상품별로 나누고 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`를 붙인다. push 전에 main의 마지막 CI가 빨갛지 않은지 한 번 본다.
9. **화면이 바뀌면** 360·390px 실제 화면을 캡처해 visual-checker로 본다. 공개 화면이면 제목·설명·본문·내부 링크·sitemap 영향도 확인한다.
10. **결과 기록.** `docs/handoff/innate-temperament-2026-12-17/results/<단계>.md`에 바꾼 파일, 판 고정 방식, 실행한 명령과 결과, 남은 위험을 적고 함께 커밋한다. 맨 위에 머리말 세 줄(`status: done`, `updated: YYYY-MM-DD`, `next: "…"`)이 없으면 CI의 `verify:handoff-contract`가 빨개진다(2026-12-17 11a5e31a61에서 실제로 났다). 이 문서의 체크박스는 메인 세션이 고친다(동시 편집 충돌 방지).
11. **운영 배포는 하지 않는다.** 메인 세션만 한다.

## 배포 절차 (메인 세션)

1. 배포할 SHA의 push 워크플로가 모두 녹색인지 확인한다.
2. `git log a22fe7ea8d..origin/main`에서 이 작업과 무관한 커밋을 찾는다. 있으면 멈추고 사용자에게 묻는다.
3. SHA 확인과 `gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production`을 한 명령으로 묶는다.
4. 끝나면 실행 결과, 배포된 SHA, 공개 화면을 확인하고 이 문서에 적는다. 2판 `startsAt`은 2026-12-17 15:00으로 나갔으니 더 고치지 않는다. 되돌릴 때는 `git revert` 뒤 다시 배포하거나 스위치에서 해당 상품을 뺀다.

## 범위 밖 후속 (고치지 않고 보고만)

- 만남의 장소: 상세 안내는 5개국과 준비물을 약속하지만 화면은 2개국만 보인다(results/1-1C.md).
- 요가 상담이 브라우저가 보낸 지시문을 그대로 LLM에 쓴다(`worker/routes/yoga-guru.js:13-19`, 조사 보고).
- 자미 연애 심화 화면의 "무료" 표기와 실제 결제가 어긋나 보인다(`js/saju-engine.js:22184` 부근, 미확인).
- 운영 CMS에 저장된 페르소나 덮어쓰기가 있으면 새 어투가 가려질 수 있다(미확인).
- Toss `native-heukwol.js`는 아직 1·2판이다. `fortune-question-focus.js`의 side_income 정규식에 오타가 있다.
- 크리스탈 응답이 `promptApplied`로 내부 프롬프트를 돌려준다(`crystal-soul-reading.mjs:545`).
