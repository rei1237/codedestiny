# 한 질문 상담 엔진 매핑과 카카오톡 수령 지원표

2026-12-24 변경. 표 A는 최초 조사 시점의 개별 상세 화면 기준이다. 이번 릴리스는 목록에서도 직접 본인 전송을 제공한다. 신규 상담은 아래 6개 체계의 18개 조합만 지원한다. 자동 알림 및 챗봇은 외부 등록 전에는 작동하지 않는다.

## 공통 동작 (표 A 를 읽기 전에)

- 보내기 서버: `worker/lib/kakao-delivery.js:30` `openableRecord` 가 `readRecord(userId, source, recordId, env)`(`worker/lib/record-library.js:288`)로 본인 소유 기록을 읽는다. 상태가 `completed`·`saved`·`conversation` 중 하나일 때만 보낸다. 그 외는 `RESULT_NOT_READY`, 회수된 결과는 `RESULT_REVOKED`, 없으면 `RECORD_NOT_FOUND`.
- 보내는 링크는 `/records/open/?t=<불투명 토큰>` 이며 30일 유효하다. 열 때 계정 일치·만료·기록 상태를 다시 확인한 뒤 `record.href` 로 넘긴다.
- `record.href` 결정(`record-library.js:125`): `yeongnyangi` 는 `/yeongnyangi/result/?id=<id>&source=library`, `reopenHref` 가 있는 소스(`saju-bundle`)는 그 주소, 나머지는 `savedRecordPath` = `/records/view/?source=<source>&id=<id>`.
- `readRecord` 는 `RECORD_SERVICES` 29개 소스 전부에 조회 경로가 있다. 소스 단위로 상세를 막는 분기는 없다. 무료 이용 행(`accessType`·`accessSource` 가 free·free_trial)은 `sourceCondition`(145-150행)에서 빠진다.
- 한국어 보관함 목록에서 완료된 전송 가능 항목을 직접 선택할 수 있다. 아래는 개별 결과 화면의 추가 버튼이다.
  - 보관함 상세 `app/records/view/SavedRecordClient.tsx:101`: 한국어 화면이고 상태가 위 3종일 때.
  - 영냥이 결과 `app/yeongnyangi/_components/Result.tsx:268, 310`: 완료·유료·한국어일 때.
- 보관함 상세는 일부 소스를 전용 화면으로 곧바로 넘긴다(`SavedRecordClient.tsx:45-51`). `tea`(nativeHref 있을 때), `saju-bundle`, `neo-education` 이 해당한다. 이 경우 상세 화면의 버튼이 그려지지 않는다. 서버 API 는 그대로 받는다.
- 완성 알림: 알림톡이 아니라 카카오톡 '나와의 채팅' 메모로 한 번 보낸다(2026-12-25). 보관함 진행 중 행에서 신청, `saju-bundle` 제외.
- 완료 이메일
  - 꿀꿀: `worker/lib/ggul-delivery-notifications.js:22` `sendGgulCompletionMail`. 대상은 `GgulDeliveryJob`(완료 후 24시간 이내, 열람 전, 이메일 있음). 링크 대상 소스는 `worker/lib/ggul-delivery-status.js:6-16` `ggulDeliveryLink` 와 `worker/lib/consultation-recovery-registry.js:1-22` 로 정해진다. 아래 표의 "이메일 매핑 있음"은 이 링크 매핑에 소스가 있다는 뜻이다. 서비스별로 잡이 실제 생성되는지는 미확인(생성 함수는 `worker/lib/ggul-delivery-queue.js:32` `enqueueGgulDelivery`).
  - 영냥이: `worker/yeongnyangi/completion-mail.js:104` `sendCompletionMail`. 대상은 `yeongnyangi_requests`(영냥이, 연이·네오 상담실).

## A. 카카오톡 수령 지원표

출처: `lib/records/service-registry.js` `RECORD_SERVICES`(29개). 완료 알림 열의 "완성 알림 신청 가능"은 보관함 진행 중(`generating`·`partial`) 행에서 '나와의 채팅' 알림을 신청할 수 있다는 뜻이다([설계](kakao-completion-alimtalk.md)).

| 서비스 id | 표시명 | 보관 가능(readRecord 상세) | 결과 화면에서 보내기 | 보관함 상세에서 보내기 | 완료 알림 | 링크가 실제로 여는 화면 | 미지원·조건 사유 |
|---|---|---|---|---|---|---|---|
| tea | 연이의 운명 찻집 | 가능 | 보관함 상세에서 | 서버 지원. 완료 결과는 상세가 찻집 화면으로 넘어가 버튼이 그려지지 않음 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=tea&id=` → nativeHref 있으면 `/fortune-tea-house/?resultId=…&fromRecords=1&readOnly=1` 로 이동 | 상세 화면 자동 이동으로 버튼 노출 없음 |
| neo | 네오의 팩폭 전략실 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=neo&id=` | 없음 |
| fusion | 초융합 운세 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=fusion&id=` | 없음 |
| codex | 마스터 인연의 서 | 가능 | 보관함 상세에서 | 지원(장이 모자라면 상태 partial 로 불가) | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=codex&id=` | 일부 완료 상태는 보낼 수 없음 |
| new-year | 신년운세 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=new-year&id=` | 없음 |
| karma | 운명의 업 리포트 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=karma&id=` | 없음 |
| ziwei | 자미두수 상담 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=ziwei&id=` | 없음 |
| ziwei-deep | 자미두수 심층 리포트 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=ziwei-deep&id=` | 없음 |
| love-secret | 연애 비책 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=love-secret&id=` | 없음 |
| life-book | 인생의 책 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=life-book&id=` | 없음 |
| sukuyo-compat | 숙요점 궁합 상담 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=sukuyo-compat&id=` | 없음 |
| saju-compat-premium | 사주 고급 궁합 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=saju-compat-premium&id=` | 없음 |
| vedic | 베다점 상담 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=vedic&id=` | 없음 |
| astrology | 서양 점성술 상담 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=astrology&id=` | 없음 |
| nakshatra | 나크샤트라 상담 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=nakshatra&id=` | 없음 |
| compass | 운명의 나침반 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=compass&id=` | 없음 |
| human-design | 휴먼디자인 리포트 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=human-design&id=` | 없음 |
| human-design-chart | 휴먼디자인 차트 | 가능(유료 접근 행만) | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 없음 | `/records/view/?source=human-design-chart&id=` | 무료 차트 행은 보관함에 없음 |
| human-design-reading | 휴먼디자인 해석 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 없음 | `/records/view/?source=human-design-reading&id=` | 없음 |
| relationship | 그 사람의 바람기 테스트 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음 | `/records/view/?source=relationship&id=` | 없음 |
| chat | 연이·네오 대화 상담 | 가능 | 보관함 상세에서 | 지원(상태 conversation) | 완성 알림 신청 가능. 이메일 매핑 없음 | `/records/view/?source=chat&id=` | 없음 |
| chat-consultation | 연이·네오 상담실 | 가능 | 보관함 상세에서 | 지원(장이 남았으면 partial·retry_available 로 불가) | 완성 알림 신청 가능. 이메일 있음(`completion-mail.js`) | `/records/view/?source=chat-consultation&id=` | 일부 완료 상태는 보낼 수 없음 |
| yeongnyangi | 영냥이 상담 | 가능(본문 없이 기록 정보만 돌려주고 원 결과 화면으로 연결) | 지원(완료·유료·한국어) | 지원(상세가 열릴 때) | 완성 알림 신청 가능. 이메일 있음(`completion-mail.js`) | `/yeongnyangi/result/?id=<id>&source=library` | 뽑기 대기(AWAITING_DRAW) 기록은 보관함에 없음 |
| neo-education | 네오의 별빛 진로 지도 | 가능 | 보관함 상세에서 | 서버 지원. 상세가 `/neo-education/?orderId=` 로 넘어가 버튼이 그려지지 않음 | 완성 알림 신청 가능. 이메일 매핑 없음 | `/records/view/?source=neo-education&id=` → nativeHref 있으면 `/neo-education/?orderId=` 로 이동 | 상세 화면 자동 이동으로 버튼 노출 없음 |
| yeoni-beauty | 연이의 아우라 사진관 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 없음 | `/records/view/?source=yeoni-beauty&id=` | 완료 전에는 본문 없음 |
| executions | 저장된 운세 | 가능(유료 기능 키만) | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음(paid-narrative, heukwol, celestial-harmony) | `/records/view/?source=executions&id=` | 없음 |
| paid-results | 저장된 상담 결과 | 가능(유료 기능 키만) | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 있음(메일 링크는 `/records/` 목록) | `/records/view/?source=paid-results&id=` | 없음 |
| saju-bundle | 라이트 사주 풀이 | 가능(저장 본문 없음, 이용권 기록만) | 보관함 상세에서 | 서버 지원. 상세가 사주 화면으로 넘어가 버튼이 그려지지 않음 | 완성 알림 미지원(보관함 행에서 제외). 이메일 매핑 없음 | `/ggulggul/?action=cdOneStepFreeSajuEntry&section=summaryCard`(프로필 카드 id 가 있으면 `&profile=` 추가) | 상세 화면 자동 이동으로 버튼 노출 없음. 링크는 저장 결과가 아니라 사주 결과 화면을 다시 엶 |
| legacy-naming | 작명 상담 | 가능 | 보관함 상세에서 | 지원 | 완성 알림 신청 가능. 이메일 매핑 없음 | `/records/view/?source=legacy-naming&id=` | 없음 |

표 A 요약

- 서버(`readRecord`) 기준으로 소스 단위 미지원은 없다.
- 화면 기준으로 보관함 상세에 버튼이 그려지지 않는 소스는 `tea`(완료 결과), `saju-bundle`, `neo-education` 세 개다. 상세 화면이 전용 화면으로 자동 이동하기 때문이다.
- 모든 소스 공통 불가 조건: 상태가 completed·saved·conversation 이 아님(생성 중, 일부 완료, 실패, 환불), 한국어 화면이 아님, 카카오 계정 연결이 다름, 무료 이용 행.

## B. 운세 체계 매핑표

### 한 질문 상담 공통

- 상품 정의: `worker/yeongnyangi/fortune/ask/one-question.ts`. `ONE_QUESTION_VERSION`(8행) = `one-question-20261228`, `ONE_QUESTION_PLANS`(9-13행), `oneQuestionFeatureKey`(17행) = `yeongnyangi-one-question-<plan>`, `oneQuestionManifest`(28행).
- 가격: 핵심 3,000원(3장, 이어 묻기 0), 흐름 5,000원(4장, 이어 묻기 1), 심층 10,000원(5장, 이어 묻기 2). 6체계 공통이다.
- 웹 단건 판매를 활성화했다. 실제 판매 상태는 등록소와 서버 상품 목록에서 확인한다.
- 체계 판정: `ask/categories.ts:4` `canonicalAskEngine`(saju·ziwei·astrology·sukuyo·vedic·tarot, `western` 은 astrology 로 받음).
- 주제 id: `worker/lib/question-intent.js:3-7` `ASK_CATEGORIES` 16개 — love, reunion, marriage, compatibility, career, job_change, business, money, study, health, relationships, family, move, timing, self, other. 화면 주제 목록은 `ask/question-policy.ts:23` `questionTopics` 15개(relationships 는 family 항목 "가족·대인관계"로 묶임).
- 제한: 장기 시기 전환 질문은 saju·ziwei·vedic 만 받는다(`question-policy.ts` `recommendQuestion`).
- 근거 묶음: `ask/packet.ts:105` `buildEvidencePacket`, `:206` `sliceEvidencePacket`. 체계별 근거 항목은 12-22행 `fields`.
- 입력 검증: `worker/yeongnyangi/fortune/shared/input.ts:92` `validateInput`. 질문은 1,000자 이하.
- 보관: 컬렉션 `yeongnyangi_requests` → 보관 소스 `yeongnyangi` → `/yeongnyangi/result/?id=`, 목록은 `/yeongnyangi/library/`.
- 공통 테스트: `__tests__/ui/yeongnyangi-one-question.test.mjs`, `yeongnyangi-ask-evidence.test.mjs`, `yeongnyangi-ask-analysis.test.mjs`, `yeongnyangi-ask-validation.test.mjs`, `yeongnyangi-question-policy.test.mjs`.

### B-1. 연결된 6체계

상태는 모두 "연결됨 — 한 질문 상담 대상, 웹 단건". 지원 주제·가격·보관 경로는 위 공통 절과 같다. 경로는 `worker/yeongnyangi/fortune/` 기준.

| 서비스 키 | 표시명 | 엔진·함수(파일:줄) | 필요한 입력 | 답변 근거로 쓰는 항목(packet.ts fields) | 지원 질문·가격 | 검증 사례(`__tests__/ui/`) | 보관 경로 | 상태 |
|---|---|---|---|---|---|---|---|---|
| saju | 사주 | `saju/index.ts:7` `saju`, 계산 `saju/runtime.ts:28` `calculateScreenSaju` | 질문, 주제, 출생일, 성별(필수), 출생 시간(선택). 궁합이면 상대 정보 | pillars, dayMaster, pillarDetails, fiveElements, tenGods, tenGodsByPillar, seasonalBalance, natalInteractions, strengthHeuristic, usefulGod, jong, shinsal, yearlyLuck, monthlyLuck, elementProfile, tenGodProfile, movementSignals, romanceTiming, healthBasis, partnerChart, relationshipComparison, compatibility | 공통 16개 주제. 장기 전환 가능. 3,000/5,000/10,000원 | `yeongnyangi-saju-judgement.test.mjs`, `yeongnyangi-saju-approved-facts.test.mjs` | 공통 | 연결됨 — 한 질문 상담 대상, 웹 단건 |
| ziwei | 자미두수 | `ziwei/index.ts:55` `ziwei`, 계산 `worker/lib/ziwei-consumer-chart.js` `calculateZiweiConsumerChart`, 근거 보강 `ziwei/reading-facts` `enrichZiweiContext` | 질문, 주제, 출생일, 출생 시간(필수), 성별(필수) | lifePalace, bodyPalace, palaces, fourTransformations, yearlyLuck, yearlyTimeline, sanFangSiZheng, businessBasis, healthBasis, bureau, compatibility | 공통 16개 주제. 장기 전환 가능. 가격 동일 | `yeongnyangi-ziwei-claims.test.mjs`, `yeongnyangi-ziwei-derived.test.mjs`, `yeongnyangi-ziwei-palace-strength.test.mjs` | 공통 | 연결됨 — 한 질문 상담 대상, 웹 단건 |
| astrology | 서양 점성술 | `astrology/index.ts:6` `astrology`, 계산 `worker/lib/swiss-ephemeris.js:942` `getSwissWesternChart` | 질문, 주제, 출생일, 출생 시간(필수), 출생지 위도·경도·시간대(필수). 위도 절댓값 66 이상은 `HOUSE_SYSTEM_UNAVAILABLE` | planets, ascendant, midheaven, northNode, southNode, houseCusps, houseRulers, chartSect, elementBalance, healthBasis, aspects, transits, synastry | 공통 16개 주제. 장기 전환 불가. 가격 동일 | `yeongnyangi-astrology-derived.test.mjs` | 공통 | 연결됨 — 한 질문 상담 대상, 웹 단건 |
| sukuyo | 숙요점 | `sukuyo/index.ts:7` `sukuyo`, 계산 `sukuyo/provider.ts:10` `sukuyoForReading` | 질문, 주제, 출생일, 출생 시간(필수), 출생지(필수). 기본은 궁합이라 상대 정보 필수(`PARTNER_REQUIRED`), `readingMode:'personal'` 이면 본인만 | personA, personB, forwardDistance, reverseDistance, distanceLabel, relation | 공통 16개 주제. 장기 전환 불가. 가격 동일 | `sukuyo-verified-order.test.mjs`, `sukuyo-lunar-table.test.mjs`, `sukuyo-reading-traits.test.mjs`(영냥이 도메인 전용 테스트는 미확인) | 공통 | 연결됨 — 한 질문 상담 대상, 웹 단건 |
| vedic | 베다 점성술 | `vedic/index.ts:6` `vedic`, 계산 `worker/lib/vedic-ai-chart.js:613` `calculateVedicAiChart` | 질문, 주제, 출생일, 출생 시간(필수), 출생지 위도·경도·시간대(필수) | lagna, moon, sun, planets, houses, grahas, bhavas, moonNakshatra, rahuKetu, divisionalCharts, yogas, healthBasis, vimshottariDasha, dashaPeriods, transits, ashtakuta | 공통 16개 주제. 장기 전환 가능. 가격 동일 | `yeongnyangi-vedic-derived.test.mjs` | 공통 | 연결됨 — 한 질문 상담 대상, 웹 단건 |
| tarot | 타로 | `tarot/index.ts:3` `tarot`, 질문 상담용 뽑기 `ask/tarot.ts:13` `calculateAskTarot` | 질문, 주제, 스프레드 id(없으면 `three_card_cause_process_outcome`). 출생 정보 불필요 | spreadId, cards | 공통 16개 주제. 장기 전환 불가. 가격 동일 | `yeongnyangi-tarot-spread-v3.test.mjs`, `yeongnyangi-tarot-master.test.mjs`, `yeongnyangi-tarot-consultation-v2.test.mjs` | 공통 | 연결됨 — 한 질문 상담 대상, 웹 단건 |

참고: usefulGod·jong·divisionalCharts·yogas·dasha·fourTransformations·sanFangSiZheng 같은 전문 근거는 `packet.ts` 에서 tuna·assorted·omakase 등급에만 실린다. 한 질문 상담은 `oneQuestionManifest` 가 mackerel 장 구성을 쓰므로 이 항목이 실제로 실리는지는 미확인.

### B-2. 미연결 체계

상태는 모두 "미연결 — 질문 상담 어댑터 없음, 한 질문 상담 판매 대상 아님, 기존 서비스는 그대로 이용 가능". 지원 질문 열은 한 질문 상담 기준 "해당 없음"이며, 기존 서비스 가격은 따로 적은 것 외에는 미확인이다. 서비스 키는 `js/core/service-registry.js`(줄 번호), 표시명은 `lib/catalog/service-discovery.mjs` 기준.

| 서비스 키 | 표시명 | 엔진·함수(파일:줄) | 필요한 입력 | 답변 근거 | 지원 질문·가격 | 검증 사례 | 보관 경로 | 상태 |
|---|---|---|---|---|---|---|---|---|
| human-design (506행) | 휴먼 디자인 | `worker/lib/human-design-ephemeris.js:197` `calculateHumanDesignChart`, `lib/human-design/chart.js:92` `assembleChart` | 미확인 | 미확인 | 해당 없음 | `__tests__/ui/human-design-*.test.*`(예: `human-design-living-guide.test.mjs`) | 보관 소스 human-design, human-design-chart, human-design-reading | 미연결 |
| tarot-numerology (769행) | 숫자 타로(수비학) | `lib/numerology/personal-day.mjs:62` `calculatePersonalNumbers`, `:45` `calculateUniversalNumbers`. `lib/tarot/numerology-tarot.mjs` 는 export 이름 미확인 | 미확인 | 미확인 | 해당 없음 | `__tests__/fortune/numerology-personal-day.test.js`, `__tests__/worker/numerology-tarot.route.test.js` | 미확인 | 미연결 |
| (레지스트리 id 없음) | 매화역수 | `app/fortune/prompt-hub/meihua-calc.ts:275` `calculateBasicMeihua`, `:309` `calculateTargetDateMeihua`, `:353` `calculateCompatibilityMeihua`, `:439` `buildMeihuaPrompt` | 미확인 | 미확인 | 해당 없음 | `__tests__/fortune/prompt-hub/meihua-calc.test.js` | 미확인 | 미연결 |
| (레지스트리 id 없음) | 호라리 | `worker/yeongnyangi/fortune/free/horary.ts:10` `prepareHoraryPrompt`, `app/fortune/prompt-hub/horary-prompt.ts:3` `buildHoraryRequest` | 미확인 | 미확인 | 해당 없음 | 미확인(파일명 horary 검색 0건) | 미확인 | 미연결 |
| (레지스트리 id 없음) | 프라슈나 | `worker/lib/vedic-prashna-prompt.js:396` `calculatePrashnaChart`, `:525` `buildPrashnaPrompt`, `:818` `generatePrashnaPromptResult` | 미확인 | 미확인 | 해당 없음. 기존 서비스 5,000원(`VEDIC_PRASHNA_PROMPT_AMOUNT_KRW`, 기능 키 `vedic_prashna_prompt`) | `__tests__/worker/vedic-prashna-paid-delivery.test.js` | 보관 소스 paid-results | 미연결 |
| nakshatra-muhurta (386행) | 좋은 날 고르기(택일) | `worker/lib/nakshatra-muhurta.js:360` `buildNakshatraMuhurta`, `:415` `listMuhurtaPurposes` | 미확인 | 미확인 | 해당 없음 | 미확인(파일명 muhurta 검색 0건) | 미확인 | 미연결 |
| nakshatra (525행) | 인도 27별자리 | `worker/lib/nakshatra-life-reading.js:79` `buildLifeReading`, `worker/lib/nakshatra-compat.js:88` `assembleNakshatraCompat` | 미확인 | 미확인 | 해당 없음 | `__tests__/worker/nakshatra-compat-delivery.test.js` | 보관 소스 nakshatra(상담), executions(궁합) | 미연결 |
| palm-reading (588행) | 손금 | `lib/palm/interpretation-engine.ts:134` `buildPalmInterpretationReport`, 사진 판독 `worker/lib/palm-vision.js` | 손 사진(세부 미확인) | 미확인 | 해당 없음 | `__tests__/palm/both-hands-comparison.test.js`, `__tests__/palm/palm-map-engine-requirements.test.js` | 보관 소스 executions | 미연결 |
| physiognomy (601행) | 관상 | `PhysiognomyUI.js`(전역 함수 `window.openPhysiognomyApp`). 계산 엔진 위치 미확인 | 미확인 | 미확인 | 해당 없음 | 테스트 미확인. 검사 스크립트 `scripts/verify-physiognomy-scoring.mjs` | 미확인 | 미연결 |
| naming-ai (324행) | 아이 이름 짓기(작명) | `worker/naming-engine/engine.ts:218` `runNamingEngine` | 미확인 | 미확인 | 해당 없음 | `__tests__/ui/naming-engine.test.mjs`, `__tests__/ui/naming-engine-v2-report.test.mjs` | 보관 소스 paid-results, legacy-naming | 미연결 |
| dream (615행), dream-psycho-analysis (783행) | 꿈해몽 | 계산 엔진 없음. 생성 라우트 `worker/routes/dream.js`, 프롬프트 `lib/tarot/dream-prompt.mjs` | 꿈 내용(세부 미확인) | 미확인 | 해당 없음 | `__tests__/worker/dream-psycho-analysis.route.test.js`, `__tests__/ui/psycho-dream-paid-delivery.test.js` | 미확인 | 미연결 |
| juyuk-turtle (726행) | 주역 | `js/iching-engine.js`(브라우저 전역 함수, 모듈 export 없음), 화면 `app/oracle/juyuk/page.tsx` | 미확인 | 미확인 | 해당 없음 | `__tests__/ui/iching-hexagram.test.mjs` | 미확인 | 미연결 |
| kemet-oracle (697행) | 이집트 신탁 | `apps/toss/canonical/kemet-oracle.mjs:4` `kemetModule`. 웹 본체 엔진 위치 미확인 | 미확인 | 미확인 | 해당 없음 | `apps/toss/test/studio-kemet-browser.mjs` | 미확인 | 미연결 |
| ifa-oracle (712행) | 서아프리카 신탁(이파) | `apps/toss/service/ifa-engine-loader.mjs:2` `extractIfaEngine`(html 에서 엔진을 꺼냄). 본체 엔진 위치 미확인 | 미확인 | 미확인 | 해당 없음 | `__tests__/ui/ifa-odu-table.static.test.js`, `apps/toss/test/ifa-reading.test.mjs` | 미확인 | 미연결 |
| geomancy-oracle (858행) | 흙점(지오맨시) | `worker/toss/native-geomancy.js:26` `prepareGeomancy`·`readGeomancy`, `js/services/geomancy-chart.js`(export 이름 미확인) | 미확인 | 미확인 | 해당 없음 | `__tests__/worker/geomancy-server-chart.test.js`, `__tests__/worker/geomancy-paid-delivery.test.js` | 보관 소스 executions | 미연결 |
| stonehenge-runes (873행) | 룬 문자 | 문구 `lib/stonehenge-rune-copy.ts:374` `getStonehengeRuneCopy`, 화면 `StonehengeRune.jsx`. 계산 엔진 위치 미확인 | 미확인 | 미확인 | 해당 없음 | 미확인(파일명 rune 검색 0건) | 미확인 | 미연결 |
| omikuji (927행) | 오미쿠지 | `apps/toss/service/omikuji-engine-loader.mjs:3` `extractOmikujiEngine`, 본체 `emoi_omikuji_v2.html` | 미확인 | 미확인 | 해당 없음 | `apps/toss/test/omikuji.test.mjs` | 미확인 | 미연결 |
| (레지스트리 id 없음) | 화투 | `HwatuFortune.js`(전역 함수 `window.openHwatuModal`). 모듈 export 없음 | 미확인 | 미확인 | 해당 없음 | 미확인(검색 0건) | 미확인 | 미연결 |
| maya (540행) | 마야 달력 | `src/lib/maya-calendar.ts:196` `calculateMayaCalendar`(`:165` `calculateTzolkin`, `:180` `calculateHaab`, `:141` `calculateLongCount`) | 미확인 | 미확인 | 해당 없음 | `__tests__/fortune/maya-calendar.test.js` | 미확인 | 미연결 |
| royal-tea-oracle (843행) | 찻잎점 | `apps/toss/canonical/royal-tea.mjs:4` `royalTeaModule`. 웹 본체 엔진 위치 미확인 | 미확인 | 미확인 | 해당 없음 | `__tests__/ui/royal-tea-cup-narrative.test.mjs` | 미확인 | 미연결 |
| animal-totem (798행) | 수호 동물 | `worker/lib/animal-totem-traits.js:11` `totemTraitPack`, `js/services/animal-totem-content-engine.js` | 미확인 | 미확인 | 해당 없음 | `__tests__/worker/animal-totem-paid-delivery.test.js` | 미확인 | 미연결 |

표에 넣지 않은 것

- 구성(구성기학): 파일명 nine-star·kyusei·gusung 검색 0건. 존재 여부 미확인이라 행을 만들지 않았다.

## 확인하지 못한 항목

- 꿀꿀 완료 이메일 잡(`GgulDeliveryJob`)이 서비스별로 실제 생성되는지.
- 한 질문 상담 장 구성에서 전문 근거 항목이 실리는지.
- 미연결 체계의 필요한 입력, 답변 근거 항목, 기존 서비스 가격(프라슈나 제외), 다수의 보관 경로.
- 호라리·택일·룬·화투·관상의 테스트, 영냥이 숙요 도메인 전용 테스트.
- `lib/tarot/numerology-tarot.mjs`, `js/services/geomancy-chart.js` 의 export 이름.
- 이집트·이파·찻잎점·룬·관상의 웹 본체 계산 엔진 위치.
- 구성기학 존재 여부.

## 한 질문 상담 등급·판매 스위치 (2026-12-28 연이로 이동)

판매 스위치는 `worker/lib/paid-feature-registry.js` 의 `ONE_QUESTION_PRICES` 각 키에 있는 `saleEnabled` 다. 연이 세 키(`fortune-chat-one-question-*`)만 켜 두었다. 신규 판매를 중지하려면 해당 키의 `saleEnabled`를 `false`로 바꾸고 배포한다. 기존 주문과 보관함은 유지한다. `GET /api/fortune-chat/consultations/catalog` 응답의 `oneQuestion`에서 노출 상태와 가격을 대조한다.

영냥이 세 키(`yeongnyangi-one-question-*`, 상품 id `oneq_<체계>_<등급>`)는 2026-12-28 에 신규 판매만 닫았다. 이미 산 상담의 생성·이어 묻기·재열람·환불은 그대로다. 옛 주소 `/yeongnyangi/fortune/?flow=question&oneQuestion=1` 은 `domain` 을 지닌 채 `/fortune-chat/question/` 으로 옮겨 간다.

| 등급 | 상품 id | 결제 키 | 가격 | 장 | 총 질문 | 결제 수단 |
|---|---|---|---|---|---|---|
| 핵심 상담 | `yeoniq_<체계>_core` | `fortune-chat-one-question-core` | 3,000원 | 3 | 1회 | 단건만 |
| 흐름 상담 | `yeoniq_<체계>_flow` | `fortune-chat-one-question-flow` | 5,000원 | 4 | 2회(이어 묻기 1) | 단건만 |
| 심층 상담 | `yeoniq_<체계>_deep` | `fortune-chat-one-question-deep` | 10,000원 | 5 | 3회(이어 묻기 2) | 단건만 |

`<체계>` 는 표 B 에서 연결됨으로 적은 6개(saju·ziwei·astrology·sukuyo·vedic·tarot)다. 이용권·월정석·꿀방울은 받지 않는다(`paymentScope: direct_only`). 자동 결제·자동 갱신은 없다.

장 순서(`worker/yeongnyangi/fortune/ask/one-question.ts`). 고등어 질문 상담의 장을 골라 쓰므로 근거 선택과 검증은 기존 계약을 따른다.

| 순서 | 내용 | 핵심 | 흐름 | 심층 |
|---|---|---|---|---|
| 1 | 타고난 성향 | ○ | ○ | ○ |
| 2 | 이번 질문에서 걸리는 지점 | ○ | ○ | ○ |
| 3 | 답과 오늘 할 행동 하나(보낼 말을 물으면 한 문장 예시) | ○ | ○ | ○ |
| 4 | 상황이 달라질 때 |  | ○ | ○ |
| 5 | 내게 맞는 다음 순서 |  |  | ○ |

2026-12-28 사용자 결정으로 장 수와 분량은 언제나 영냥이가 더 많다. 영냥이에서 가장 작은 고등어(10,000원)가 7장, 타로는 6장이므로 연이의 상한은 5장이다. 이어 묻기 답에는 `ONE_QUESTION_FOLLOWUP_TARGET` 700~1,000자를 안내해, 이어 묻기를 모두 써도 고등어의 목표 분량을 넘지 않는다. 이 관계는 `yeongnyangi-one-question.test.mjs` 가 여섯 체계에서 검사한다. 이미 산 상담은 주문에 고정된 장 구성을 그대로 쓴다.

검산: `node --test __tests__/ui/yeoni-one-question-order.test.mjs __tests__/ui/yeongnyangi-one-question.test.mjs __tests__/ui/yeongnyangi-one-question-order.test.mjs`. 주문 스냅샷의 `questionContract.oneQuestion={version,plan,chapters}` 와 `questionContract.followups` 가 등급 값과 같은지, 장 수가 3·4·5 인지, 판매가 꺼지면 세 등급 모두 막히는지를 본다.

## 연이 한 질문의 답 장 근거 (2026-12-28)

연이의 한 질문 상담은 장 구성이 같고, 세 번째 장(답)만 다르다(`one-question.ts` 의 `yeoniQuestionManifest`). 답 장은 아래 근거를 읽는다. 표는 mock 주문의 `selectChapterFacts` 결과이고 모델은 부르지 않았다. "연이만"은 영냥이 한 질문의 답 장에는 없는 근거다.

| 체계 | 바탕 근거 | 할까 말까·언제·왜·어떻게(지금의 질문) | 옮겨 가는 시기를 묻는 질문 |
|---|---|---|---|
| 사주 | 사주팔자, 일간, 오행, 십신, 계절, 합충, 강약, 용신, 종격 여부 | 올해 세운 `yearlyLuck`, 월운 `monthlyLuck`, 지금 대운 `majorLuck.currentCycle`(연이만) | `questionTiming`, `advancedFactors` |
| 자미두수 | 명궁, 신궁, 십이궁, 사화, 삼방사정, 질액궁, 재물·일의 바탕(이직 질문에서는 빠짐) | `yearlyTimeline`, 대한 `majorLuck`(연이만) | `questionTiming` |
| 베다 | 라그나, 달, 나크샤트라, 행성, 하우스, 요가 | `vimshottariDasha` | `questionTiming` |
| 점성술 | 행성, 상승점, 하우스, 각 | 계산된 시기 값 없음 | 지원하지 않음 |
| 숙요 | 본명숙 | 계산된 시기 값 없음 | 지원하지 않음 |
| 타로 | 뽑은 카드와 배열 | 계산된 시기 값 없음 | 지원하지 않음 |

- 시기 값이 없는 체계는 답 장 지시가 "날짜나 달을 지어내지 않고, 움직여도 좋은 조건과 기다려야 할 신호로 답한다"로 바뀐다. 때를 묻는 질문에는 화면이 사주를 권한다.
- `majorLuck.currentCycle` 은 지금 대운의 이름·기간·원국과의 관계만 싣는다. 대운 안의 해마다 세부 행은 뺀다(약 28,000자). 올해는 세운과 월운이 맡는다.
- 답 장 지시의 순서는 답 → 이유가 되는 근거 두세 가지 → 결론이 달라지는 조건 → 오늘 할 행동 하나다.

검산: `node --test __tests__/ui/yeoni-one-question-evidence.test.mjs`.

## 카카오 설정 자료 (운영 변경은 별도 승인 뒤)

스위치는 `worker/lib/kakao-delivery-flags.js` 의 세 값이다. 사용자가 직접 요청하는 나에게 보내기만 활성화했다. 처리 상태와 계정 일치, 동의가 확인된 경우에만 API를 호출한다. 카카오로 가입하지 않은 계정도 받을 수 있다(2026-12-24 사용자 결정): 그때는 동의 화면에서 로그인한 카카오 계정으로 보내며 계정을 연결하거나 카카오 식별자를 저장하지 않는다. 카카오가 연결된 계정은 연결된 그 카카오 계정으로만 보낸다. 받은 링크는 어느 경우든 요청한 서비스 계정으로 로그인해야 열린다. 직접 발송을 끄려면 KAKAO_MEMO_SEND를 false로 변경한다.

| 스위치 | 켜기 전에 카카오 쪽에서 끝낼 일 | 켜면 열리는 것 |
|---|---|---|
| `KAKAO_MEMO_SEND` | 개발자 콘솔 동의항목에 `talk_message` 를 선택 동의로 추가 | 결과 화면의 "카카오톡으로 받기" |
| `KAKAO_CHATBOT_SKILL` | 관리자센터 챗봇에 스킬 서버 등록 | `POST /api/kakao-delivery/skill`, `/channel/open/` |
| `KAKAO_COMPLETION_NOTICE` | `KAKAO_MEMO_SEND` 와 같은 talk_message 동의, 추가 비용 없음([설계](kakao-completion-alimtalk.md)) | 보관함 진행 중 행의 "완성되면 카카오톡 알림 받기", `POST /api/kakao-delivery/completion-notice`, 크론 발송 |

챗봇 스킬 등록 값
- URL: `<운영 API 주소>/api/kakao-delivery/skill`. API 주소는 채널 웹훅에 등록해 둔 호스트와 같다.
- 스킬 전용 헤더 `Authorization: Bearer <스킬 전용 비밀값>`을 설정하고 서버의 `KAKAO_CHATBOT_SKILL_SECRET`과 일치시킨다. 관리자 키를 스킬에 넣지 않는다.
- 블록 네 개의 발화 또는 `intent` 파라미터: `상담 시작`(start), `내 답변`(answers), `결제 확인`(payment), `문의`(support).
- 응답은 안내 한 문장과 웹 링크 버튼 하나다. 링크의 코드는 10분 동안 한 번만 쓸 수 있고 어느 안내로 갈지만 뜻한다. 채팅 사용자 식별자·발화는 저장하지 않으며 회원과 잇지 않는다.
- `plusfriends` 권한과 채널 친구 여부 조회는 이 구현에서 쓰지 않는다(미확인으로 둔다).

웰컴 메시지 갱신안(기존 1건 17583152 을 고쳐 쓴다. 새 메시지를 추가하지 않는다)

> 꿀꿀 운세 채널에 오신 걸 환영해요.
> 궁금한 질문 하나를 남기면 내 사주를 바탕으로 답해 드려요. 받은 상담은 로그인한 보관함에서 언제든 다시 볼 수 있어요.
> 생년월일 같은 정보는 채팅이 아니라 로그인한 화면에서만 받아요.

- 버튼 1 `내 상담 이어보기` → `https://code-destiny.com/records/`
- 버튼 2 `한 질문 상담하기` → `https://code-destiny.com/fortune-chat/question/`
- 20:55~08:00 에는 광고성 메시지를 보내지 않는다. 그 시간에 밀린 발송을 다른 경로로 대신 보내지 않는다.
- 친구 전용 혜택·할인은 걸지 않는다. 친구 추가 제안은 상담을 읽은 직후 화면 안에서 한 번만 하고, 팝업이나 자동 앱 전환은 쓰지 않는다.

완성 알림(주문당 1회)은 '나와의 채팅' 메모로 보내며 동의 토큰은 암호화해 최대 6시간만 보관한다. 흐름·계약·롤백은 [kakao-completion-alimtalk](kakao-completion-alimtalk.md) 이 정본이다. 이메일 완료 안내는 그대로 간다.
