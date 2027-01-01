# 인생 경험 보정

2026-12-01 코드 기준. 사용자가 직접 알려 준 경험을 상담의 예시와 행동 조언에만 사용한다. 원국·격국·용신·연도별 점수, `calculateLocalResult()` 및 상품별 결제 근거는 기존 계산을 따른다. 자기 보고와 계산의 일치율은 예측 정확도를 뜻하지 않는다.

## 단계별 상태

| 단계 | 실제 구현과 호출 경로 | 핀·플래그 | 검증 근거와 남은 확인 |
|---|---|---|---|
| P1 동의·저장 | `worker/routes/life-calibration.js`가 로그인·최신 동의·본인 카드 검증, 암호화 저장, 철회를 처리한다. 프로필 삭제와 회원 탈퇴도 사건·캐시를 같은 트랜잭션에서 지운다. | API ID `api`, 최신 동의 버전 | `life-calibration.test.js`, `neo-education-privacy-cleanup.test.mjs`, `auth.withdraw.test.js`. 운영 DB 이전 없음. |
| P2 입력 | 프로필 저장 화면에서 `/profile/life/`로 이동한다. 그래프 또는 목록으로 입력하고 직접 저장한다. 동의 뒤 확인한 옛 로컬 항목도 초안에만 합친다. | `LIFE_CALIBRATION_INPUT_ENABLED`, 개발 전용 `lcPreview=1` | `life-calibration-input.test.mjs`, `life-calibration.test.js`. 실제 앱 접근성 검수 범위는 P7을 따른다. |
| P3 계산 | `loadSelfLifeCalibration → buildLifeCalibrationSignals → computeLifeCalibration`. 사주·자미·베다에 실제 엔진 호출 경로가 있다. | 계산·정책·래퍼 버전, 프로필별 `sourceHash` | `life-calibration-engine.test.mjs`와 `life-calibration-compute.test.js`. 숙요·서양은 서버 보정 미지원. |
| P4 상담 | 아래 여섯 소비자의 신규 기록과 지정된 생성 경로에 연결했다. | 소비자별 `lifeCalibration` 및 `lifeHistoryRevision` | 요청 캡처와 복구 근거는 아래 표. 서비스의 모든 모드나 구매 경로가 보정 대상은 아니다. |
| P5 사주 화면 | `renderLifeGraph → showLifeMarkers → cdLoadLifeChartTimeline`. 계산 당시 카드와 현재 본인 카드가 일치하고 대운 영역이 열린 경우 기존 그래프 옆에 연도별 ◆와 텍스트 목록, 대운표의 해당 구간에 ◆를 표시한다. | 정적 셸 입력 스위치와 `api` | 계산 곡선과 대운 구간의 입력을 수정하지 않는다. 계정·프로필 전환 시 이전 응답을 폐기한다. |
| P6 다이어리 | `app/diary/page.tsx → DiaryLifeTimeline → GET /timeline`. 기존 입력 화면의 `monthly=1`로 연결한다. | 입력 스위치와 `api` | 로컬 다이어리 저장소와 분리. 한 계정의 본인 카드, KST 기준 연·월과 중복 제한을 적용한다. |
| P7 전달·출시 | 네트워크 차단 mock 회귀, 실제 요청 경계와 결제 후 복구, 화면·언어 검수, 커밋 트리 검사와 공식 CI가 각각 필요하다. | 코드 기본 OFF. 구현·상담 배포·경험 활성화는 개별 상태 | 실행한 검사·화면 환경·공식 CI 및 배포 SHA는 해당 전달 기록에서 확인한다. 실 LLM 문장 품질, 실결제 성공률, 미실행 기기 환경은 mock만으로 확인할 수 없다. |

## P1 저장·동의·조회

- `worker/lib/life-calibration-models.js`의 `life_events`는 문자열 계정 ID·프로필 ID별 구조화 사건을 저장한다. `normalizeLifeEvents`가 출생연도~KST 올해, 최대 12건, 연·월·분야 중복 및 월간 체크인 중복을 검사한다. 좋음·힘듦·혼합 결과에는 분야가 필요하다. 건강 분야와 `skip` 저장은 지원하지 않는다. 강도·확실도·입력 경로는 별도 필드다.
- 메모는 최대 80자, `encryptBoundSecret`의 `life-event-note` 및 계정·프로필 바인딩으로 암호화한다. 키가 없으면 `NOTE_ENCRYPTION_UNAVAILABLE`이다. 본인 입력 편집용 조회와 저장 후 같은 편집 목록을 반환하는 응답에서 메모를 복호화한다. 타임라인 및 계산 읽기는 DB projection으로 `noteCipher` 자체를 제외한다.
- `GET|POST /consent`가 만 14세 확인과 선택 동의를 처리한다. 거부하거나 최신 동의가 없으면 본인 카드 지정·입력·조회가 불가능하다. `POST /self`는 로그인 계정에서 본인 카드를 한 장 지정한다. `GET|PUT|DELETE /events`는 해당 본인 카드의 사건만 처리한다. `PUT`은 정규화한 전체 입력의 교체다.
- `GET /calibration?profileId=`는 일치하는 캐시가 없으면 `calibration: null`을 반환한다. 조회에서 엔진을 호출하거나 캐시를 쓰지 않는다. `GET /timeline`은 같은 계정의 `isSelf: true` 카드만 선택하고 선택적 `profileId`도 검증한다. 반환 필드는 `year, month, domain, outcome, channel`이다. 인증·동의가 필요한 응답은 `no-store`다.
- `life_calibrations`는 프로필당 캐시 한 건이다. 저장 또는 신규 생성에서 `sourceHash`를 먼저 비교하므로 캐시 적중 시 엔진 추가 호출은 0회다. SHA-256 입력은 계정, 프로필 ID·카드 문서 ID, 동의 버전·일시·회차 ID, 계산에 쓰는 출생정보·위치·사건·엔진·래퍼·정책 버전이다. 기존 `inputHash`는 엔진 신호까지 포함하는 집계 결과 식별자로 별도 유지한다. `engine-error`가 하나라도 있는 계산은 캐시하지 않는다.
- `life_calibration_consents`에는 최신 동의와 이력을 둔다. 동의 회차와 사건·파생 캐시 변경은 세션 트랜잭션에서 확인한다. 입력은 처음 확인한 카드와 동의 문서에 조건부 쓰기한다. 철회는 즉시 사건과 파생 캐시를 지우고 동의 이력을 남긴다. 동일 밀리초에 다시 동의하거나 같은 `profileId`로 새 카드를 만들어도 이전 핀과 지연된 저장을 쓸 수 없다.
- `deleteNeoEducationProfileWithConsent`는 권한을 확인한 카드의 문서 ID를 고정하고 카드·경험·캐시를 함께 지운다. 회원 탈퇴는 정산 보류 상태에서 카드·경험·캐시를 정리하며 최종 익명화 트랜잭션에서 동의 이력까지 지운다. 동의 변경은 활성 회원 문서에 조건부 쓰기하므로 탈퇴 전에 인증된 요청으로 동의를 되살릴 수 없다. 경험 철회는 기존 구매 상담 결과의 보관함 삭제를 수행하지 않는다.

## P2 입력·옛 사주 자료

`app/profile/life/LifeCalibrationScreen.tsx`가 로그인, 동의, 본인 지정, 입력 편집과 철회를 처리한다. API ID가 없으면 서버 라우트는 404이고 입력 스위치가 꺼진 프로덕션 화면은 API를 호출하지 않는다. 그래프·목록, 시트, 작성형 템플릿 피드백을 제공한다. 민감한 메모 안내와 확인창은 `note-sensitive-keywords.mjs`의 로컬 검사다. 사용자 문구는 `i18n/authored/lifeCalibration-01.json`과 배포용 5개 언어 미러에 둔다.

사주의 이전 `experience-calibration-v1` 분류와 정책은 유지한다. `SAJU_GYEOKGUK_AUTHORITY_V2`를 사용하는 새 사주 실행은 원국 권위 입력을 사용하므로 옛 클라이언트 `calibration` 필드를 적용하지 않는다. 서버에 사건이 없는 경우 로그인 계정 범위의 v2 카드에 남은 `sajuCalibration`을 본인 프로필 ID와 대조한 뒤 초안으로 제안한다. 사용자가 확인하고 저장할 때 전송한다. 소유자를 확인할 수 없는 단독 localStorage 캐시와 기존 구매 결과는 보존한다. 해당 캐시는 자동 제안·업로드 대상에서 제외한다. 건너뛰기를 선택하거나 서버 저장이 성공해야 해당 계정의 가져오기 확인 표시를 기록한다. 월간 체크인 진입 시 옛 자료 가져오기를 겹쳐 열지 않는다.

## P3 엔진별 신호와 한계

| 체계 | 계산과 해석 규칙 | 경계와 제외 |
|---|---|---|
| 사주 | 기존 원국·대운의 `sajuYearSignals`가 사주 v1 `analyzePeriods`·`resolveTones` 판정을 소비한다. | 입춘·교운의 교차 구간을 처리한다. 성별 없으면 `gender-required`. 경도 누락 시 확인된 민간 시간대를 사용한다. |
| 자미두수 | 실제 명반의 `yearFlowTheory` 결과에 expand→유리, guard→불리, mixed·calm→중립을 적용한다. 이 대응은 개발 정책이다. | 한국 달력 코어의 음력 1월 1일 날짜를 사용한다. 설을 포함한 월 또는 월 미상인 해에서 전후 판단이 다르면 모호한 신호다. 성별·출생 시각이 필요하다. |
| 베다 | 로컬 Swiss의 사이드리얼 달·상승점과 출생 UTC, 기존 마하·안타르 다샤 기간을 쓴다. 상승궁 기준 1·5·9궁 +1, 6·8·12궁 −1은 개발 해석값이다. | 월내 다샤 전환은 ambiguous, 연 신호는 12개월 판단이 모두 같을 때만 사용한다. 시각·위경도·시간대 누락 또는 계산 기간 밖은 제외한다. |
| 숙요 | 순수 래퍼는 27수 거리와 명시적 `anchor`·`yearMoonLongitudes`가 주어져야 계산한다. | 서버는 `year-mansion-anchor-undecided`. 옛 `buildSukuyoYearlyFortuneResult`의 userId 시드는 별도 결함으로, 이 보정 경로에서 호출하지 않는다. |
| 서양점성술 | 정적 셸 `AstroTransits`와 비동기 Swiss 경로가 있지만 보정에서 그대로 쓸 서버용 순수 경로는 없다. | `no-server-safe-pure-transit-path`. 2036-08 이후 일식 자료를 외삽하지 않는다. |
| 타로 | 연도별 비교 대상이 없다. 상담에서 허용된 자기 보고 경험만 생활 맥락으로 참고한다. | 카드나 카드 점수를 경험에 따라 변경하지 않는다. |

`computeLifeCalibration`은 기존 `CALIBRATION_POLICY`의 shrinkK 4, cap 0.15, minSignals 3, minYears 2를 사용한다. 분야별 분류와 `overall`은 `n, agree, disagree, years, direction, confidence, status, factor`를 담는다. `conflictFlag`는 불일치 방향, 불일치 3회 이상, 서로 다른 해 2개 이상, 일관성 0.7 이상에서 선다. 불확실한 기억, 혼합 결과, 연·월 충돌, 표본 부족과 미지원은 약한 근거를 강하게 만들기 위해 채우지 않는다. 한 엔진의 예외는 다른 엔진의 계산을 유지한다.

## P4 상담 반영과 복구

핀은 `lifeCalibration: 'life-calibration-v1'`과 `lifeHistoryRevision: sourceHash`다. `worker/lib/consultation-life-history.js`와 사주 전용 `attachSajuAILifeHistoryBlock`은 전송 대상 그룹에서 최신 동의, 본인 프로필, 유효 캐시, 고정한 해시, 적용 가능한 엔진을 확인한다. 기존 질문 의도의 분야 매핑을 사용하는 소비자는 같은 분야 사건만 선택한다. 장마다 같은 경험을 넣지 않는다.

이전 실행·결과에는 핀을 소급하지 않는다. 생성 중 입력·프로필·동의가 변하거나 스위치를 끄면 이후 대상 호출에서는 경험만 빠진다. 경험 블록을 실제로 선택한 요청만 서버 함수 `optionalPrompt`를 공통 전송기에 전달한다. Gemini 토큰 계수(일시 오류 재시도 포함)와 생성 HTTP 요청 직전에 각각 같은 핀을 확인한다. 계수 뒤 권한·입력이 달라졌으면 경험을 뺀 원래 요청과 언어 지시로 다시 계수한 뒤 같은 생성 시도에서 전달한다. Workers AI를 먼저 사용하거나 Gemini에서 Workers AI로 넘어갈 때에는 원래 입력만 전송한다. 개인화 요청은 공통 전송기에서도 응답 캐시·Gemini 접두사 핸들·별도 입력 파트를 제외한다. 이미 저장한 장은 기존 체크포인트로 재개한다. `personal-history-block.mjs`에는 대조에 쓰인 확실한 자기 보고의 연·분야·체감만 들어간다. 같은 연·분야에 상반된 결과가 있으면 제외한다. 전체 한도는 600 추정 토큰이며 초과하면 오래된 사건 줄을 빼고, 그래도 초과하면 블록을 생략한다. 추가 분류·재생성 호출은 없다.

| 서비스·rollout ID | 신규 기록의 핀·소유권 | 실제 주입 위치와 본문 가드 | 저장 프롬프트·재개·입력 예산 |
|---|---|---|---|
| 사주 AI `saju-ai` | `worker/routes/fortune.js`에서 신규 실행 선점 전에 로그인 사용자와 `profileId`로 계산한다. `result`에 핀을 넣고 `payloadHash`·`promptDigest`는 원본을 사용한다. | 첫 그룹 시도의 `life_domains`에만 붙이고 해당 그룹 본문에서 명확한 반대 단정을 교정한다. | `buildSajuAISectionPrompt`에 보완문·시스템 지시까지 합쳐 `SAJU_AI_SHINSAL_PROMPT_BUDGET`을 확인한다. 개인화 요청은 응답·접두사 캐시와 Workers AI 폴백을 건너뛴다. |
| 네오의 팩폭 전략실 `neo-operation-room → neo` | 신규 `llmMeta`에 선택한 `historyProfileId`와 핀을 저장한다. 사주 방식, 본인, 파트너 미입력, 비네이티브 요청이 대상이다. | `neoHistoryReader → generateNeoSectionOnce`. 처음에는 반복 선택, 정제 시 이번 주 첫 행동으로 제한한다. 가드는 `repeatedChoice.description`, `thisWeekFirstStep`, `forbiddenAction.reason`에 적용한다. | 원본 `resumeBody`·섹션 prompt를 사용한다. 정제 입력은 채택된 섹션의 내부 사용 표지를 읽어 실제 개인화한 반복 선택·이전 첫 행동만 제외한다. 마지막 폴백 시도는 경험 제외, 개인화 호출 캐시 제외, 스키마 포함 `NEO_SHINSAL_PROMPT_BUDGET`. |
| 운명의 찻집 `fortune-tea-house → tea-house` | 신규 사주 상담의 첫 `generationCheckpoint`에서 세션 계정과 `request.profileId`로 선택한다. | `generateFortuneTeaGroup`의 기본 상담은 `emotion`, 전문 상담은 직업·재정·연애 질문의 `specialist-life`, 가족의 `specialist-recovery`, 학업의 `specialist-patterns`에 JSON `personalHistory`를 붙인다. 건강·연간·시기·분야 미확정 질문에서는 생략한다. `mapTeaPartStrings`가 선택 그룹 서술 필드를 교정하고 제목·이름·식별자·점수는 보존한다. | 체크포인트의 원본 `request`·`fallback`·그룹·보완문을 이용한다. 마지막 폴백·공유 캐시에는 개인화 입력을 보내지 않는다. 시스템·응답 스키마 포함 `FORTUNE_TEA_SHINSAL_PROMPT_BUDGET`. 채택된 `historyGroup`의 개인화 장만 후속 해설 요약에서 제외한다. |
| 인연의 서 `master-love-codex → love-codex` | 신규 `solo` 세션, 질문·선택 프로필이 있고 비네이티브일 때 `deliveryMeta`에 핀·`historyProfileId`·첫 질문 담당 `historyChapterOrder`를 고정한다. | 담당 장의 `generateCodexChapterResponse` 직전, 해당 질문 예시에만 붙인다. `questionAnswers[].answer, reasoning, outlook, reassess`를 교정한다. | 저장된 담당 장·근거·나머지 장의 기억을 사용한다. 실제 개인화 결과가 채택된 장만 뒤 장의 기억에서 제외한다. 개인화 응답 캐시·보조 provider 제외, 시스템·스키마를 포함한 `CODEX_SHINSAL_PROMPT_BUDGET`. |
| 초융합 `fusion-fortune → fusion` | 새 생성에서 기존 결과·스냅샷이 없고 선택 카드가 있을 때 `snapshot.history`에 핀과 `profileId`를 붙인다. 저장된 `context`는 계산 당시 값이다. | `worker/lib/fusion-fortune.js`의 `send`가 `finalVerdict` 그룹, 첫 시도에만 추가한다. `finalVerdict.rationale`를 교정한다. | 복구 시 저장된 `snapshot.history`만 읽는다. 종전 단계·장·프롬프트를 재사용하고 개인화 요청에는 접두사 캐시를 쓰지 않는다. 시스템·스키마 포함 `FUSION_SHINSAL_PROMPT_BUDGET`. |
| 신년운세 `new-year-ai → new-year` | 웹에서 저장 프로필을 골라 그대로 상담할 때만 클라이언트가 `historyProfileId`를 보낸다. 새 세션의 `llmMeta`에 핀과 `historyProfileId`를 저장하고 `resumeBody`에는 남기지 않는다. 토스 미니앱은 제외한다. | `newYearHistoryReader → generateConsultationSection`. 총운(`overview`) 장을 처음 쓸 때만 붙이고 보완·분량 보강·지원 복구에는 붙이지 않는다. 장 본문에 모순 가드를 적용한다. | 시스템 지시를 포함해 `NEW_YEAR_REMEDY_PROMPT_BUDGET`을 넘으면 생략한다. 호출 직전에 다시 확인하고(`optionalPrompt`), 개인화 호출은 응답 캐시를 쓰지 않는다. |
| 영냥이 `yeongnyangi` | `prepareFortune`에서 주문 ID·가격·fingerprint를 계산한 **뒤** 자기 카드·일반 모드에서 신규 `snapshot`에 핀을 고정한다. 주문별 경험 설문이 있으면 서버 경험은 붙이지 않는다. 파트너·참여자·별도 모드를 제외한다. 연이·네오 한 질문 상담(페르소나 주문)은 같은 경로를 쓰되 소비처 id 가 `fortune-chat`이라(`lifeHistoryConsumer`) 영냥이와 따로 켜고 끈다. | 큐의 `generateNextChapter`가 저장 manifest의 마지막 장에서만 `CodeDestiny` provider로 reader를 전달한다. `blocks[].paragraphs[]`·`advice`를 교정한다. 후속은 현재 본인 질문과 같은 분야만 읽고 `reply.text`에 가드를 적용한다. | 주요 장과 가격·`experienceKey`·고정 manifest·analysis를 재사용한다. 모델을 다시 선택하는 기존 전송도 핀을 다시 읽는다. 저장 응답 캐시에는 개인화 입력을 넣지 않는다. 본문은 시스템·스키마 포함 40,000 추정 토큰, 후속은 기존 continuation/tooLarge와 전체 40,000 검사를 통과해야 한다. |

- 모순 가드는 한국어 단일 과거 단정의 **연도·분야·반대 체감**이 모두 맞을 때만 교정한다. 인용·부정·가정·계획·복합 감정·여러 연도·다른 분야·제목은 보존한다. 서비스가 쓰는 반복 판정 `hasRepeatedReportPassage`의 공백 제외 24자 기준은 유지한다.
- 영냥이 `withLifeEditorial`은 질문 없는 일반 단일 상담의 기존 목차에 장별 근거·쉬운 뜻·생활 예시·행동 기준을 부여한다. 질문형·융합형 대상은 `lifeConsultationManifest`를 사용한다. 저장된 분석·manifest가 생성 기준이다. 최종 저장한 장의 provider 영수증에 경험 사용 표시가 있을 때 그 장 순번만 내부 체크포인트에 남긴다. 해당 장과 개인화한 이전 후속 답변 본문은 새 후속 요청의 대화 맥락에서 제외한다. `permitted` 근거, 새 질문의 우선순위, `finishConversation`의 `answer`에만 적용되는 `used` 증가와 호출 예약 시 `calls` 증가는 기존 정책을 따른다.

| 소비자 | mock에서 관측하는 요청·복구 경계 |
|---|---|
| 사주 AI | `saju-paid-delivery-recovery.test.js`에서 OFF·다른 ID일 때의 프롬프트, ON일 때 지정 그룹 한 곳, 기존 해시와 완료 결과·재개를 검사한다. |
| 네오 | `neo-paid-delivery.test.js`의 초기·정제 실제 라우트가 이직/재정 질문에 맞는 경험을 한 곳에 보내고, 철회한 다음 정제는 경험 없이 완료하는지 검사한다. 철회·타인·자료 부족·엔진 오류·입력 변경·OFF에서는 결제된 14개 섹션의 provider 프롬프트 바이트가 기본 요청과 같은지, 완료 뒤 열 때 호출 횟수가 그대로인지 확인한다. |
| 운명의 찻집 | `paid-report-length-recovery.test.js`에서 실제 체크포인트 함수부터 그룹 생성기와 mock provider까지 ON·OFF·철회·타인·불충분·입력 변경·엔진 오류·예산 초과의 요청과 결과·채택 표지를 비교한다. 결제 적용 응답 유실은 `fortune-tea-house-delivery-billing.test.js`에서 별도로 검사한다. |
| 인연의 서 | `master-love-codex-paid-delivery.test.js`가 담당 장에 같은 분야를 한 번 보내고 다른 분야를 제외하는지, 재시도 때 revision이 달라지면 원본 요청으로 복구하는지 검사한다. |
| 초융합 | `fusion-fortune.test.js`에서 유료 접근 후 신규 스냅샷 핀과 구형 무핀 재개를 비교하고, 그룹 generator의 provider 요청 중 최종 판정 한 곳만 경험을 받는지 확인한다. |
| 영냥이 | `yeongnyangi-fusion-delivery.test.mjs`의 주문 동일성, `yeongnyangi-model-recovery.test.mjs`의 첫 모델→Flash 전환 때 철회·계산 근거 유지, `yeongnyangi-question-followup-storage.test.mjs`의 후속 분야·철회·기존 대화 재전송 범위를 검사한다. |

## P5·P6 사용자 흐름

사주 그래프는 기존 계산 곡선 아래 별도 레일과 연·월·분야·체감 목록을 그린다. 대운표는 해당 연도가 포함된 기존 구간에 ◆ 배지만 더한다. 계정·카드·계산 입력이 다르거나 오프라인에서 확인할 수 없으면 마커를 그리지 않는다. 다이어리는 서버 본인 타임라인을 읽고 `/profile/life/?profileId=…&monthly=1`을 연다. 같은 달의 체크인은 기존 항목을 다시 편집한다. 새 항목은 체감 미선택 상태로 열고 편집 취소는 서버에 쓰지 않는다. 로컬 다이어리의 본문과 날짜, 유료 다이어리·보상·알림 정책은 그대로다.

## P7 검증 기록

- 360px·960px에서 mock을 사용하는 Chromium으로 사주 정적 셸의 P5 마커·목록과 실제 React·CSS 다이어리/편집 화면을 검수했다. P6는 키보드·터치를 확인했다. Android API 36 AVD의 System WebView 133.0.6943.137에서도 로컬 mock 사주 셸의 OFF/ON, 계산 점수 일치, 목록·대운 배지, 계정 전환을 360px·960px CSS 뷰포트에서 확인했다. 960px 전체 레이아웃 시각 평가는 데스크톱 Chromium 캡처를 사용했다. Android에서는 언어 알림이 그래프 일부를 가렸다. 앱인토스 결제 복귀·사용권·기본 사주 mock 36건 통과. 토스 앱이 설치된 실기기와 실결제는 미검증이다.
- 고정 시각·난수와 mock을 사용해 기준 커밋 `73780fb186`와 같은 199개 입력을 준비했다. 기존 기대값을 갱신하지 않고 계산 contexts, 주문 ID, fingerprint, 가격, 저장 목차를 직접 비교해 모두 일치했다. 상담 편집·결제 복구 검사 범위는 [유료 LLM 상담 검수 기록](llm-service-editorial-coverage.md)을 따른다.
- 캐시 적중 때 사주·자미·베다 추가 호출 0회, 철회/카드 재사용 뒤 늦은 저장 거부, 회원 탈퇴 전후 개인정보 정리와 실패 롤백을 네트워크 가드 아래 검증했다. 출생정보·메모 원문을 사용한 운영 검증은 수행하지 않았다.

## 출시 선행 조건과 롤백

**2027-01-01 활성화(네오 지시).** `worker/lib/engine-rollout.js`의 `ENGINE_ROLLOUT_FLAGS.LIFE_CALIBRATION_V1`은 `api,yeongnyangi,fortune-chat,new-year,tea-house,saju-ai`다. 네오가 정한 범위는 "신년운세나 영냥이나 연이 상담, 라이트 사주 등 직접적으로 운의 길흉을 묻는 서비스에만"이므로 배선이 있는 `neo`·`love-codex`·`fusion`은 넣지 않았다. `true`는 전체 허용이므로 쓰지 않는다. 입력 화면은 `lib/life-calibration/flags.mjs`와 `js/destiny-profile.js`의 `LIFE_CALIBRATION_INPUT_ENABLED=true`다. 이 값들은 코드 표에 있어 배포될 때 스테이징과 운영에 함께 적용된다. 운영 환경변수에 같은 이름이 있으면 그 값이 표를 덮는다.

처리방침은 2027-01-01 시행본에 인생 경험의 선택 수집, Gemini 전송 항목(선택 메모 제외), 보유·철회를 넣었다(`app/privacy-policy/PrivacyPolicyContent.jsx`). 네오가 시행일을 정했고 전문가 법무 검토는 받지 않은 상태다. 다국어 처리방침(`lib/legal/legalContent.ts`)에는 아직 없다. 초안과 기존 고지의 범위는 [선행 검토 문서](../security/privacy-drafts-2026-11-26.md)와 [인생 경험 문구 초안](../security/life-calibration-legal-draft-2026-11-28.md)을 따른다.

1. 활성화 승인이 있을 때 `api`와 해당 소비자만 선택하고 입력·동의·철회·기존 구매 복구를 확인한다. 입력 화면의 정적 미러도 함께 검증한다.
2. 소비자 롤백은 해당 ID를 제거한다. 이후 새 선택과 기존 핀의 추가 전송이 중단된다. 사용자가 철회·삭제할 수 있도록 API 운영 상태는 별도로 관리한다.
3. 코드 롤백은 문제 변경 단위만 역순으로 되돌린다. 이미 저장한 목차·분석 버전·결과·구형 키 없는 체크포인트의 읽기 경로, 카드 삭제와 탈퇴 시 개인정보 파기, 기존 결제·환불·재시도 권한은 보존한다. 기능을 끄기 위해 사용자 데이터나 완료 결과를 일괄 변경할 필요가 없다.
