# 상담별 편집 적용과 전달 점검

2026-11-30. `PAID_LLM_DELIVERY_CONTRACT`의 사용자용 서비스 38개와 실제 호출부를 대조했다. `consultation-life-editorial.js`의 분류와 등록소가 정확히 일치하는지 자동 검사한다. 분류 자체는 실제 문장 품질의 통과 판정이 아니다.

## 2026-11-30의 적용 방식과 서비스별 경로

- **공통 v2**: 이 시점의 `appendAnswerVoice` / `appendExpertPersona`는 신규 상담에 `answer-voice-v2`를 선택했다. 2026-12-01 이후의 신규 선택과 구판 읽기는 아래 검수 기록에 적었다. 각 장의 담당 질문·근거·새 결론·제외 내용·행동을 분리하고, 질문에 답한 장과 지속적인 생활 패턴을 설명하는 장의 역할을 나눈다. 저장된 v1, null, 계약 전 시작 상태는 보존한다. v1 한국어/영어 블록의 SHA-256 회귀 검사로 원문 보존을 확인한다.
- **저장 프롬프트**: 공통 v2를 쓰지 않는 서술형 전문 서비스는 신규 seed의 프롬프트에 서비스 지침을 저장한다. 재개할 때 저장된 프롬프트를 다시 구성하지 않는다.
- **고유 계약 유지**: 이미 목적별 고정 장·근거 소유·반복 방지·실천 단계를 갖춘 서비스는 그 고유 구성과 장 수를 유지한다. 목차를 억지로 인생 총운으로 바꾸지 않는다.
- 후속 대화는 새 질문의 답 + 아직 다루지 않은 관련 관점 1~2개 + 다음 행동이다. 새 정보가 없으면 새 예측을 만들지 않는다.

| 서비스 | 목적과 적용 경로 |
|---|---|
| astrology-ai | 삶 전반; routes/astrology-ai → appendExpertPersona |
| vedic-ai | 삶 전반; routes/vedic-ai → appendExpertPersona |
| ziwei-ai | 삶 전반; routes/ziwei-ai → appendExpertPersona |
| sukuyo-compatibility-ai | 관계; routes/sukuyo-compatibility-ai → appendExpertPersona |
| new-year-ai | 흐름·생활·실행; routes/new-year-ai → appendExpertPersona |
| saju-compat-premium | 관계; 사주 궁합 고유 섹션과 신년 공용 생성·전달 경로 유지 |
| life-book-ai | 기질·삶·전환; routes/life-book-ai → appendExpertPersona |
| love-secret-ai | 감정·관계·생활 균형; routes/love-secret-ai → 공통 v2 |
| neo-operation-room | 선택·제약·자원·전략·재평가; neo-operation-room-prompt → 공통 v2 |
| nakshatra-ai | 기질·생활 적용; nakshatra-ai-prompt → 공통 v2 |
| human-design-report | 기존 18장 유지. lifeRelational(연애·소통·사회), lifeWork(일·돈), lifeSelf(성장·결정), practicalGuide의 고유 역할 유지 |
| destiny-compass-ai | 체계별 근거, 기세 변화, 기회, 주의, 행동을 나누는 COMPASS_SECTIONS의 고유 guide 유지 |
| relationship-boundary-test | 감정·대화·경계·신뢰·선택; 신규 저장 framePrompt/sectionPrompts에 관계 지침 |
| naming-prompt | 소리·사용·한자 근거·후보 비교·선택; buildNamingV2Prompt에 작명 지침을 저장. 이미 시작된 작명 v1과 저장 generatedPrompt 유지 |
| heukwol | 기질·사랑·돈·관계·안전·회복·월별 변화·행동의 고유 27장 유지. 월별 장은 기질 재설명 금지, 건강은 생활 점검만 허용하는 기존 규칙 확인 |
| celestial-harmony | 카드별 의미와 비교 종합; 신규 저장 prompt에 상징 상담 지침 |
| fortune | 질문 및 생활 적용; appendBasicFortunePersona → 공통 v2 |
| karma-destiny-ai | 삶 전반; routes/karma-destiny-ai → 공통 v2 |
| fortune-tea-house | 마음·관계·생활 균형; routes/fortune-tea-house → 공통 v2 및 후속 계약 |
| feature-question | 질문의 결정과 생활 패턴 구분; appendBasicFortunePersona → 공통 v2 |
| master-love-codex | 관계; routes/master-love-codex → 공통 v2, 고유 장과 근거 계약 유지 |
| ziwei-deep-report | 고유 자미두수 장·본문 근거·생활 적용·반복 정리 계약 유지 |
| fusion-fortune | 체계별 근거·공통점·차이·실행; fusion-fortune-prompt → 공통 v2 |
| yeongnyangi | 별도 life-consultation 신규 목차. 저장 manifest와 v7 결론·사례·행동 이력 연결 |
| neo-education | 고유 8장 유지: 기질 근거·학습·흥미·부모 대화·성장 계획. 전통 근거와 아이 관찰·부모 기대 구분, 진단·우열·확정 진로 금지 유지 |
| fortune-chat-question | 영냥이 공유 생성기, 캐릭터별 질문 상담 연결 |
| fortune-chat-one-question | 연이 한 질문 상담. 같은 공유 생성기에 3·4·5장 등급을 연결 |
| tarot-oracle | 카드·현재 선택·다른 의미·생활 점검; tarot-oracle-delivery에 symbolic scope |
| love-tarot | 감정·표현·경계·일상; love-tarot-delivery에 relationship scope |
| mindscan | 관계의 선택과 확인; mindscan-delivery에 relationship scope |
| dream | 꿈의 실제 장면·대안 해석·관련 생활 점검; 신규 seed systemPrompt에 symbolic scope |
| yoga-guru | 컨디션·준비·동작·호흡·대안·중단 신호; 신규 seed input.systemPrompt에 practice scope |
| saju-compat-basic | 관계; routes/saju-compat-basic → 공통 v2 |
| pet-saju-ai | 실제 동물·보호자·환경·놀이·휴식·관찰; 신규 seed systemPrompt에 care scope |
| geomancy-oracle | 원인·흐름·선택·실천; 신규 seed prompt에 symbolic scope |
| animal-totem | 상징과 삶의 관련 조건·작은 실험; 신규 seed systemPrompt에 symbolic scope |
| guardian-fortune | 질문 및 생활 영역; guardian-fortune-prompt에 life scope, 캐릭터 말투는 보존 |
| toss-native | 상품별 기존 생성·seed 공유(반려·요가·궁합·타로·손금). 토스 결제·복구 권한은 별도 경로 그대로 유지 |
| palm | 손금의 해석 한계·생활 적용; palm-vision의 전문가 프롬프트에 life scope. 웹 저장 후 결제 순서 유지 |

공통 v2가 읽는 언어는 기존 locale을 따른다. 한국어 외에는 영어로 작성된 편집 지침을 주되 실제 출력 언어는 기존 locale 계약이 정한다. 12개 지원 언어에서 지침 연결을 mock 검사하며, 해당 언어의 실제 의미 품질을 검증했다고 보지 않는다.

## 전달 우선 수정

`paid-narrative-candidate.js`에서 완결 본문의 40자 하한을 제거했다. 빈 본문, 작성 중 표시, 미완결 문장, 형식 오류는 계속 거절한다. `paid-narrative-delivery.js`에서는 완결된 짧은 결과와 저장 초안을 길이 보정 호출을 기다리지 않고 저장·전달한다. 같은 장의 반복은 로컬 정리한다. 앞 장과 겹치는 문장을 지우면 해당 장이 전부 비는 경우, 모델이 실제로 쓴 원문을 보존하고 개인정보 없는 경고만 남긴다. 다른 장과의 반복만으로 미제공하지 않는다. 구조/근거에 실패한 결과의 기존 재시도 상한은 그대로다. 모델·호출당 예산·소유권·차감·환불·저장 확인은 바꾸지 않았다.

일반 경로와 v2의 짧은 결과 전달, 저장 후 재열람, 실패 후 복구, 다른 사용자의 접근 차단, 잘못된 근거 hash, 빈 결과·부분 실패는 기존 mock 회귀 검사로 확인한다. 반려 상담 v2는 장당 첫 호출 전달 및 길이 전용 추가 호출 0회를 검사한다.

흑월은 필수 3개 본문과 근거가 맞는 짧은 응답을 저장 전에 버리지 않도록 v1/v2 길이 하한만 제거했다. 휴먼디자인의 40자·운명의 지도의 120자 미만 본문도 공통 완결성 검사를 통과하면 수용한다. 미완결 짧은 조각은 계속 거절한다. 두 서비스의 v2는 기존에도 마지막에 저장된 본문을 제공하므로 선택적 보강과 구제 규칙은 유지한다. 근거·구조 검사를 삭제하지 않았으며 모든 외부 제공자 장애·저장 장애가 없어졌다고 주장하지 않는다.

## 제외 대상

- 질문 분류·입력 정규화·계산값 보정: 사용자 상담 본문을 생성하지 않으므로 삶의 챕터를 추가하지 않는다.
- 관리자 CMS/프롬프트 랩·운영 글쓰기·블로그/SEO 생성: 사용자 구매 상담 결과가 아니므로 제외한다. 기존 기본 프롬프트 열람에 새 계약이 보일 수 있지만 추가 LLM 호출은 없다.
- 네오 교육의 의미 안전 검토: 결과 생성이 아닌 근거·아동 보호 검토다. 상담 문체/생활 관점을 강제로 넣거나 검토를 느슨하게 하지 않는다.
- 번역·요약·제목·복구 파서: 원문 변환/구조 복구 목적을 보존한다. 새 사건·개인화 해석을 만들지 않는다.

## 검증 범위

- node 계약 검사 11개 통과: 등록소 분류, v1 원문, 버전 고정, 12개 locale 지침, 신규 seed 연결.
- Jest 8개 묶음 290개 통과: paid-narrative candidate/adapters, pet, yoga, celestial, dream, geomancy, animal-totem.
- 추가 Jest 6개 묶음 267개 통과: 관계 경계·작명·타로 오라클·연애 타로·속마음·수호신 전달. 작명 v2 엔진/서술 node 검사 12개 통과.
- 최종 고유 전달/Jest 6개 묶음 291개 통과: 흑월 근거·전달, 휴먼디자인, 운명의 지도, 반려 상담, 공통 adapters. 완결된 짧은 본문·저장 초안·다른 장과 반복되는 본문의 첫 호출 전달을 회귀 검사했다.
- 공통 반복 경고 변경 후 나머지 12개 묶음 재검사에서 458개 중 기존 중복 초안 보강 기대 1개가 새 정책과 충돌했다. 원문 보존·추가 호출 없음 기준으로 갱신한 뒤 해당 지오맨시 47개를 재실행해 모두 통과했다. 최종 관련 Jest 18개 묶음 749개와 node 23개가 통과했다.
- 실 LLM 표본·다국어 편집 점수·실제 결제·운영 DB·배포는 실행하지 않았다.

### 신규 목차 통합 회귀 보완

- fusion 품질·자미 실행 수명주기·삶의 챕터 검사 45개 통과. 새 장의 이름과 역할을 검사하면서 십성 요약, 대운×세운 계산 근거, 신궁 배분, 시기 범위, 기존 주의점 근거를 유지했다.
- 단일 체계의 새 질문 상담도 질문 장의 요청 기간과 현재 흐름 장의 기준 연도를 분리한다. 실제 prepare → 근거 선택 → provider 프롬프트까지 mock 검사했다. 구형 저장 상담의 시기 정책은 바꾸지 않았다.
- 첫 융합 장의 중복 성향·언어·장 지침을 한 번씩만 전달한다. 소절 지침과 장의 역할은 별도 필드에 원문 그대로 남는지 확인했고, 40,000 추정 입력 토큰 검사는 유지했다.
- 199개 기존 입력의 golden 갱신에서 주문 식별자와 원본 상품 목차 해시는 모두 유지됐다. prepare/요청 198개는 신규 편집 메타데이터·지침 때문에 변경됐고, 검증 본문 12개는 융합 4상품의 새 목차 때문에 변경됐다.
- 복합 golden 해시와 별개로 시작 커밋 `da1b5adf9356beb6776c16bee400abf3a62e6455`의 수정 전 worker 모듈과 현재 모듈을 각각 번들하여 동일한 고정 시간·입력·난수 및 외부 mock 경계로 비교했다. 199건 모두 원본 `snapshot.analysis.contexts` 전체(계산값과 메타데이터), 주문 ID, fingerprint, 가격이 일치했다. 실제 외부 제공자 호출은 없었다.
- 갱신 모드를 끈 `node --test __tests__/ui/yeongnyangi-reading-invariance.test.mjs` 최종 정상 실행 통과: 199개 입력의 전체 장 요청·검증·전달 회귀를 확인했다(약 138초).

## 질문 의도·컨셉 정합 계약 (2026-11-30)

기준 커밋은 1411fda2414f503ffb8eb311199d5b7592428803이다. 아래 인벤토리는 자유 입력의 실제 정규화·프롬프트 조립 경로를 기준으로 하며 관리자 랩에만 있는 질문은 제외한다. 고정 계획과 JSON 키를 변경하지 않는다. 부분 수가 상품·판에 따라 다른 서비스는 단일 숫자로 합치지 않았다. 등록소 38개와 question-service-registry.js를 자동 대조하며 미등록 서비스·제외 서비스에 질문 계약을 주입하면 실패한다.

| 서비스 | 실제 자유 입력 | scope | 조립 파일 · 함수 | 답 담당 위치 | 기존 장/부분 계획 | 후속 |
|---|---|---|---|---|---|---|
| astrology-ai | userQuestion, question | life | worker/routes/astrology-ai.js · buildSectionPrompt | opening_core | 6 | 없음/하위 상품 위임 |
| vedic-ai | question, userQuestion, message | life | worker/routes/vedic-ai.js · buildGroupPrompt | karma_origin: first paragraph | 4 | 없음/하위 상품 위임 |
| ziwei-ai | userQuestion, question, message | life | worker/routes/ziwei-ai.js · buildSectionGroupPrompt | nature.core_answer (v2); reading_guide first paragraph (v1) | stored group plan: v2 6 groups | 없음/하위 상품 위임 |
| sukuyo-compatibility-ai | question, message, consultationQuestion | relationship | worker/routes/sukuyo-compatibility-ai.js · buildSectionGroupPrompt | nature.overview (v2); overview (v1) | 5 groups + summary | 있음 |
| new-year-ai | question, topic, consultationTopic | life | worker/routes/new-year-ai.js · buildSectionPrompt | overview (v2); opening (v1) | v1 6 / v2 7 | 없음/하위 상품 위임 |
| saju-compat-premium | 없음 — compatibility normalizer accepts self, partner, relationType; no free question | relationship | worker/routes/new-year-ai.js · 제외 | — | 4 groups | 없음/하위 상품 위임 |
| life-book-ai | topic, consultationTopic | life | worker/routes/life-book-ai.js · buildSectionPrompt | first chapter questionOwner: first paragraph | 10 chapters; existing half-section plan | 없음/하위 상품 위임 |
| love-secret-ai | question, userQuestion, message | relationship | worker/routes/love-secret-ai.js · generateLoveSecretGroup | core.relationshipCore | v1 6 / v2 7 groups | 있음 |
| neo-operation-room | question, userQuestion | strategy | worker/lib/neo-operation-room-prompt.js · buildNeoInitialSectionPrompt | opening: neoOpening | 14 initial / 8 refined | 있음 |
| nakshatra-ai | question, userQuestion | life | worker/lib/nakshatra-ai-prompt.js · buildSectionPrompt | dualStarSummary | 9 | 없음/하위 상품 위임 |
| human-design-report | 없음 — normalizeBirthBody has no free question; admin prompt is not a customer input | life | worker/lib/human-design-birth-input.js · 제외 | — | 18 | 없음/하위 상품 위임 |
| destiny-compass-ai | question | strategy | worker/lib/destiny-compass-report-contract.js · buildCompassSectionPrompt | opening | 10 | 없음/하위 상품 위임 |
| relationship-boundary-test | 없음 — question is generated from fixed choices | relationship | worker/routes/relationship-boundary-test.js · 제외 | — | 5 + frame | 없음/하위 상품 위임 |
| naming-prompt | memo, requestMemo, extraRequest | naming | worker/routes/naming-prompt.js · new generatedPrompt | chapter 1 body: 작명가의 총평 | 8 | 없음/하위 상품 위임 |
| heukwol | question | strategy | worker/lib/heukwol-report.js · heukwolPrompt | opening | 27 | 없음/하위 상품 위임 |
| celestial-harmony | 없음 — prompt uses calculated reading and goldenCard, no free customer question | symbolic | worker/lib/celestial-delivery-store.js · 제외 | — | 11 cards + summary | 없음/하위 상품 위임 |
| fortune | question | life | worker/lib/fortune-question-prompt.js · buildFortuneQuestionPromptPackage | answer_core | SAJU_AI_SECTION_GROUPS unchanged | 없음/하위 상품 위임 |
| karma-destiny-ai | question, userQuestion | life | worker/routes/karma-destiny-ai.js · buildChapterPrompt | chapter-01: first paragraph | v1 15 / v2 16 | 있음 |
| fortune-tea-house | question | relationship | worker/routes/fortune-tea-house.js · buildUserPrompt / initial systemPrompt | yeoniReading.intro (brief); yeoniReading.main (detail); actionPrescription (actions) | saju 4 / tarot 3 / sukuyo 3 groups; specialist stored plan | 있음 |
| feature-question | question | life | worker/lib/fortune-question-prompt.js · buildFortuneQuestionPromptPackage | part-1 | 10 | 없음/하위 상품 위임 |
| master-love-codex | consultation.questions, consultation.situation | relationship | worker/routes/master-love-codex.js · codexChapterPrompt | questionAnswers only at each assigned chapterOrder | existing mode plan and assigned chapterOrder | 없음/하위 상품 위임 |
| ziwei-deep-report | question, userQuestion | life | worker/lib/ziwei-deep-report-prompt.mjs · buildZiweiDeepChapterPrompt | overview | 15 | 없음/하위 상품 위임 |
| fusion-fortune | concern | life | worker/lib/fusion-fortune.js · generateFusionFortuneWithRealLLM | integration and verdict: final synthesis; existing consultationPlan question assignments remain | 9 groups; existing subchapter plan | 없음/하위 상품 위임 |
| yeongnyangi | question, consultation.questions | life | worker/yeongnyangi/providers/chapter.ts · StructuredChapterProvider.generateChapter | assigned questionAnswers: short answer; life-answer blocks (or compact meaning section): detailed answer | stored manifest: 8/14/19/30, fusion 35/45, compact 1 | 있음 |
| neo-education | 없음 — finite intake choices; no free text | learning | lib/neo-education/intake.mjs · 제외 | — | 8 | 없음/하위 상품 위임 |
| fortune-chat-question | question | life | worker/yeongnyangi/providers/chapter.ts · StructuredChapterProvider.generateChapter | assigned questionAnswers: short answer; compact meaning section: detailed answer | 1 | 있음 |
| fortune-chat-one-question | question | life | worker/yeongnyangi/providers/chapter.ts · StructuredChapterProvider.generateChapter | assigned questionAnswers: short answer; compact meaning section: detailed answer | 3 / 5 / 7 (등급별) | 있음 |
| tarot-oracle | question | symbolic | worker/lib/tarot-oracle-delivery.js · seedTarotOracleNarrative | coreQuestion | 12 + card segments + up to 3 synergy parts | 없음/하위 상품 위임 |
| love-tarot | userQuestion | relationship | worker/lib/love-tarot-delivery.js · seedLoveTarot | overview | 9 tasks | 없음/하위 상품 위임 |
| mindscan | question | relationship | worker/lib/mindscan-delivery.js · seedMindscanNarrative | closing | 9 tasks | 없음/하위 상품 위임 |
| dream | recurringConcern, desiredOutcome, intake.recurringConcern, intake.desiredOutcome | symbolic | worker/routes/dream.js · seedDreamPsychoNarrative | chapter-5-b: realistic advice | 5 chapters, 2 parts each | 없음/하위 상품 위임 |
| yoga-guru | userPrompt (framed mood) | practice | worker/routes/yoga-guru.js · seedYogaCourse | course_metadata.focus_area; practice in existing sequence only | 1 course, existing 4–16 steps | 없음/하위 상품 위임 |
| saju-compat-basic | 없음 — normalizer accepts partners and calculated facts, no free question | relationship | worker/lib/saju-compat-schema.js · 제외 | — | existing required field groups | 없음/하위 상품 위임 |
| pet-saju-ai | 없음 — pet and owner facts; no free question in blueprint prompt | care | worker/routes/pet-saju-ai.js · 제외 | — | existing report/compatibility chapter plan | 없음/하위 상품 위임 |
| geomancy-oracle | question | symbolic | worker/routes/oracle.js · seedGeomancyNarrative | answer | 7 | 없음/하위 상품 위임 |
| animal-totem | question | symbolic | worker/routes/animal-totem.js · seedAnimalTotemNarrative | question_answer | 1 narrative, 6 JSON fields | 없음/하위 상품 위임 |
| guardian-fortune | concern | life | worker/lib/guardian-fortune-prompt.js · buildGuardianFortunePrompt | openingLine (brief); topicAdvice (detail) | 1 report, existing result fields | 있음 |
| toss-native | input.question, input.userQuestion, input.userPrompt | life | worker/toss · shared subtype seed builders | delegated subtype answer owner | delegated subtype plan | 없음/하위 상품 위임 |
| palm | 없음 — image-only input; no free question | life | worker/lib/palm-vision.js · 제외 | — | existing stored vision report | 없음/하위 상품 위임 |

질문의 원문은 기존 담당 장에 남기고 새 블록에는 이스케이프한 분석 데이터·서비스·답 담당 위치만 싣는다. 원문이 다른 곳에 없는 수호신 프롬프트는 질문도 escapeAskData로 싣는다. 동일 질문을 모든 장에 다시 인용하지 않는다. 질문이 비어 있으면 appendQuestionFit은 원본 바이트를 그대로 반환한다. life-book은 신규 llmMeta.questionFitVersion과 실제 입력 questionFitQuestion을 고정하고 구형 판 1·2 프롬프트 바이트를 보존한다. 자미 v1도 기존 바이트를 보존하고 현재 v2 계획에 연결한다. 저장 seed형은 신규 seed에만 적용하며 재개 시 저장 프롬프트를 재조립하지 않는다. 토스는 하위 상품의 동일 seed를 재사용한다.

question-fit-v1은 컨셉 안/인접/밖을 로컬로 판정한다. 컨셉 밖이어도 해당 서비스의 실제 근거로 답하고, 근거가 없는 부분만 한 문장으로 한계를 밝힌다. 모호한 최초 질문은 두드러진 흐름 하나와 작은 실험으로 완결한다. 질문을 되묻거나 다른 유료 상품으로 대체하지 않는다. 위로는 사용자가 말한 판단 부담을 구체적으로 이해하는 문장이며, 명확한 솔루션은 우선 권고·쉬운 근거·조건형 장면·선택 비용·첫 행동·재평가 신호다. 결과 보장이나 정확한 사건 예측을 뜻하지 않는다.

실제 장 수·출력 키·제공자 호출 수·가격·차감·환불 경로는 변경하지 않았다. 결제 후 전달 검증기는 38개 계약/83개 판매 키 및 변이 검사를 통과했다. 기존 자동 환불 공백(fortune-chat-question, toss-native)은 이번 변경으로 고치거나 해결됐다고 주장하지 않는다. 비공개 결과·결제 화면의 SEO/색인 정책에는 영향이 없다.

입력 예산은 새 계약까지 포함해 검사한다. 네오는 기존 신살 선택 블록 예산 검사 안에서 조립하고, 흑월은 실제 직답 담당 opening 장에 계약을 넣어 다른 26장에 반복하지 않는다. 공통 지침은 primary/secondary에 해당하는 구체 요소만 선택한다. 계산 근거·상담 출력 목표·제공자 상한을 줄이거나 올려 검사를 우회하지 않았다. 긴 질문·보완 요청·기존 선택 블록을 함께 넣은 흑월/네오 85개 회귀를 통과했다. 사용자 지시에 따라 품질을 비용보다 우선하며, 입력 지시의 중복 제거를 상담 분량 축소와 혼동하지 않는다.

## 2026-12-01 쉬운 설명과 유료 전달 검수

일반 단일 상담은 신규 준비 시 기존 장에 편집 과제를 붙이고, 질문 상담과 융합 상담은 각 상품에 배정된 목차를 저장한다. 신규 선택값 `answer-voice-v3`는 질문이 없는 장에도 독자가 궁금해할 주제 하나, 실제 근거의 이름과 쉬운 풀이, 조건형 생활 장면을 요청한다. 질문을 맡은 장의 첫 문단은 현재 질문에 답한다. 후속 질문은 기존 질문 정책을 따른다. 기존 v1·v2 선택값은 각각 당시 지침으로 복원한다. 신규 저장 프롬프트형은 seed에 새 `life-editorial-20261201` 문장을 기록한다. 생성 호출·복구 횟수는 기존 계약을 따른다.

- 유료 전달 검증기는 계약 38개, 판매 키 83개, 결제와 생성이 연결된 파일 50개를 확인한다. 실행 후 전달·복구·환불 경계를 확인하는 기존 mock Jest 검사 24묶음 1,085개 통과. 별도 주문을 쓰는 연이 뷰티는 Gemini가 허용 코드만 고르고 저장 본문은 편집 원고에서 조립하므로 공통 산문 지침 대상에서 제외했다. 전용 주문·생성·통합 mock 25개가 통과했다.
- 구형 입력 호환성은 질문이 없는 사주 고등어 준비 요청에서 준비 → 전 장 provider 요청 → 전달을 검사한다. 각 요청에 v3 쉬운 해설, 서로 다른 담당 과제, 실제 계산 자료가 있고 각 장이 한 번의 생성으로 완성되는지 확인한다. 독자 수준에서 완성 산문의 자연스러움을 평가하려면 실제 문장 표본이 필요하다.
- 골든 갱신 없이 199개 회귀 통과. 별도 고정 시각·난수 mock으로 기준 `73780fb186`와 현재 코드에서 같은 199개 입력을 준비해 전체 계산 contexts, 주문 ID, fingerprint, 가격, 저장 목차를 직접 비교했다. 전부 일치했다. 구형 입력 회귀와 신규 질문 주문의 장별 검사는 별도 사례로 실행한다.
- 전달 등록소의 Jest 32묶음과 node:test 5묶음을 추가로 실행해, 원래 mock 제공자에게 전달되는 요청에서 프롬프트 해시·길이·출력 예산·편집 버전만 수집했다. 구조화 JSON 호출까지 포함한 실행은 Jest 1,626건, node:test 326건 통과. 27개 호출 파일/fixture에서 경로·본문 해시가 서로 다른 요청 1,674개를 관찰했다. 새 seed를 쓰는 서술형 경로, 저장 프롬프트 재개, 구형/무핀 사례가 함께 있다. 공유 생성기는 여러 판매 키가 같은 파일을 쓰므로 이 수치는 상품 수가 아니다. 합성 문장의 자연스러움이나 실제 결제 성공률을 측정하는 검사는 아니다.
- 별도 mock으로 인생의 책의 실제 `generateSectionOnce` 15장 모두, 러브비책의 `generateLoveSecretGroup` 7개 그룹 모두에서 서로 다른 요청, 시스템 지시, JSON 스키마 및 쉬운 해설 지침을 확인했다. 입력 문자열은 각각 3,259~18,112자와 5,290~9,517자였다. 이 검사는 제공자 요청까지만 읽었다. 흑월·숙요·신년·사주 궁합의 실제 생성 경계 mock 158건 및 네오 교육의 생성·의미 검수 2건을 추가로 확인했다.
- 비LLM 라이트 카탈로그 67키의 판매 목록 정합성과 별도 전달 검사를 확인했다. 사주·자미두수·숙요·서양점성·베다·타로의 공통 결과 가이드는 직접 확인하고 한국어 용어 풀이를 보완했다. 12개 언어×6개 체계에서 가이드가 있으며 타 언어 가이드에 한국어 혼입이 없었다. 67개 개별 상품의 모든 결과 조합을 사람이 읽은 검사는 아니다.
- 검증기가 기존 예외로 명시하는 자동 환불 공백은 `fortune-chat-question`과 `toss-native`다. 기존 주문의 접근·복구·차감·환불 정책은 유지한다. 실결제, 실 LLM 문장 품질과 운영 성공률은 mock 결과로 입증되지 않는다.


## 2026-12-01 비LLM 결과 원고 검수

판매 화면 정본 `light-fortunes.generated.json`의 67키를 기준으로 삼았다. `buildPaidDeliveryInventory`의 생성·표시 경로와 직접 대응하는 상품이 63개다. 꽃·올림포스·나크샤트라 지배성·다샤 지도 4개는 별도 해금 경로를 따라갔다. 아래 수는 판매 키 수이며, 공통 원고를 쓰는 상품도 포함한다. 원고와 근거 표시를 읽은 범위와 생성 결과를 직접 검사한 범위를 구분한다.

| 서비스별 판매 키 | 수 | 본문·표시 원본과 확인한 내용 |
|---|---:|---|
| 관상 궁합·전생 관상 궁합·오관과 점 | 3 | `PhysiognomyUI.js`와 `PastLifeFaceUI.js`의 관찰 부위, 인상 해설, 과거 생의 이야기. 전생 서사는 입력자가 겪은 사실의 증빙으로 쓰지 않는다. |
| 숙요 관계 회로·관계 백과·본성·전생·연운·숙요 궁합·궁합 정밀 | 7 | `js/saju-engine-tarot-sukuyo-quantum.js`의 주제별 계약, `worker/lib/sukuyo-yearly.js`의 연운 설명. 연운 점수와 인생 보정의 연도 신호를 별도로 취급했다. |
| 나크샤트라 기본·궁합·길일·VVIP·지배성·다샤 | 6 | `worker/lib/nakshatra-{codex,compat,muhurta,vvip-codex,lord-report,dasha-map}.js`. 지배성 원고에서 파다와 보조 차트를 실제 계산된 별자리로 설명한다. 태양 다샤에서 승진·가족 갈등을 미리 일어난 일처럼 서술하던 문구, VVIP에서 같은 별의 두 사람이 서로 보완할 수 없다는 단정을 수정했다. |
| 베다 기본·궁합·프라슈나 질문 프롬프트 | 3 | `vedic-astrology.html`의 성향·궁합 해석과 `worker/lib/vedic-prashna-prompt.js`의 사용자가 가져갈 질문 지시문을 구분했다. |
| 타로 연운·재회·크리스탈 소울·수비학·이직 | 5 | `lib/tarot`의 `tarot-year-premium`, `tarot-interpretation-engine`, `crystal-soul-reading`, `numerology-tarot`, `ijik-reading`에서 카드·자리·방향·질문에 따른 조립을 대조했다. 기존 원시 신호와 카드 해석 결과는 보존한다. |
| 마야·운세 프롬프트 허브·꿈 프롬프트 | 3 | `src/lib/maya-prompt-generator.ts`, `PromptHubClient.tsx`, `js/dream-ledger.js`. 이들 경로의 전달물은 사용자가 복사하는 질문·해석 지시문이다. |
| 운명의 나침반 갈림길·인생 항로·미래 시뮬레이션 | 3 | `app/destiny-compass`의 `Crossroads`, `LifeVoyage`, `FutureSim`, 공통 `_lib/copy.ts`를 확인했다. 선택지, 시점별 흐름, 지도 마커가 같은 계산 결과의 서로 다른 설명을 보여 준다. |
| 서양점성 직업·재능·관계·성장 심화, 같은 4개 상담실, 연간 트랜짓, 두 궁합 | 11 | `js/saju-engine.js` 진입, `worker/lib/astro-section`의 주제별 심화·상담실·궁합 렌더러. 전문용어가 밀집한 직업 장에는 기존 계산 결과와 공통 읽기 가이드가 함께 있다. 기존 원문 동결은 아래 검증 기록을 따른다. |
| 자미두수 십이궁·대한·연애·상징·연운·궁합 | 6 | `worker/lib/saju-section/paid-ziwei.src.js`, `buildZwYearlyFlowDeepHtml`, 자미 궁합 경로를 대조했다. 원문 해시가 고정된 옛 본문은 보존한다. |
| 스톤헨지 룬 단일·3개·5개·12개월 | 4 | `StonehengeRune.jsx`의 룬별 뜻·생활 주제·스프레드 종합. 하갈라즈의 우박 상징을 설명하고, 시련이 닥치고 반드시 재건된다는 문장을 계획이 바뀔 때의 선택으로 바꿨다. 역할과 보상이 불명확하면 분쟁이 필연적이라는 문구도 수정했다. |
| 주역·케메트·이파·로열 티 오라클 | 4 | `js/iching-engine.js`의 괘별 표시 원고, `js/oracle-kcg.js`의 신별 원고, `ifa_oracle_v2_full.html`·`royal-tea-oracle.html`의 상징과 결과 표시. 주역의 수뢰둔·지뢰복·택수곤·손위풍에서 좋은 결과를 보장하던 문구를 각 괘의 비유와 구체적인 행동으로 바꿨다. 케메트는 죽음·부활, 기록, 저울의 신화와 실제 사용자의 상황을 구분한다. |
| 네빌 명상·우주 영혼 명상 | 2 | `neville-meditation.html`, `cosmic-soul-meditation.html`의 코스·마무리 안내. 세션 상태 안내와 사용자가 떠올리는 장면을 확인했다. |
| 사주 수호신·사주 라이트 궁합·러브코드·인연 장소·최애 궁합·오늘 운세·올림포스·꽃·FPTI·동물 MBTI 궁합 | 10 | 수호신 설명문, `runCompatCore`, 사랑 시뮬레이션·만남 장소, `lib/idol-chemi/copy`, `TodayHubClient`, 올림포스 정적 해금과 `destiny-flower-engine`, `fpti.buildLocalReport`, `js/astral-soul.js`의 결과 경로를 확인했다. 수호신은 현재 그림 설명문 상품으로 분류한다. |

라이트 외에도 결정형 카탈로그의 동물 운명, 테토젠, 특별한 매력, 퀀텀, 건강, 스킬, 에너지, 빌런, 비밀의 집, 로또 의식 리포트 10키를 별도로 대조했다. 두 범위에서 읽은 생성·표시 경계 또는 원고는 공통 파일을 한 번만 세어 52개다. 시빌 도미네이터는 판매 인벤토리의 전달 분류와 별개로 생성 단계에서 Gemini를 호출하므로 비LLM 원고 수에서 제외했다.

- **실제 결과 조립 검사**. 주역의 64괘는 기존 시드 mock으로 괘명·위아래 괘·지혜문 매핑을 확인한다. 케메트는 선택한 세 신으로 `showKemetSpread`의 결과 HTML을 확인한다. 룬은 1·3·5·12 자리에서 같은 우박 룬을 포함해 표시 뜻과 배열별 종합문을 검사한다. 나크샤트라는 27개 별자리×4파다에서 계산된 별자리와 보조 차트 해설의 일치를 검사한다. 지배성·다샤·VVIP는 기존 모양과 배송을 사용하는 결정형 상품이다.
- **보존 경계**. 서양 직업 심화와 자미 연애 심화에서 원고 수정 실험이 기존 장별 HTML 해시 검사를 실패시켰다. 두 변경을 원복하고 기대 해시를 유지했다. 해당 옛 본문의 개별 해설을 바꾸려면 신규 기록에 고정하는 별도 원고 버전이 필요하다. 원고 검수는 모든 조합의 실제 독서 평가, 모든 언어 문장 평가, 실제 결제 시험과 구분한다.
- 최종 변경은 주역 1·케메트 1·룬 4·나크샤트라 3의 **9개 판매 키**가 공유하는 원고에 적용됐다. 절대경로 mock guard를 사용한 Node 17개, Jest 7개 묶음 622개 통과. 자미·서양 기존 본문의 해시는 갱신하지 않았다.
