# 서비스·상품·실행 경로 원장

저장소 루트에서 `node docs/remaster/build-service-inventory.mjs`로 갱신한다. 웹 홈과 React, 셸의 실제 정본을 기존 토스 별칭 및 제품별 계약과 연결했다. 이 표는 결제 정책을 설정하지 않는다.

## 집계

- 홈 카드 64개, React 카드 18개, 셸 소개 85개다. 토스 원장의 이전 서비스 후보 127개와 대조한 탐색·추가 기능 행은 133개다. 카드에 명시적으로 무료라고 적힌 항목 24개와 무료 시작 11개를 별도로 센다. 사이트 전체의 무료·유료 수는 한 기능 안의 유료 확장·할인·역사적 상품을 정리해야 확정할 수 있다.

- 서버 상품 키 176개. 분류는 route-delivery 27개, deterministic 75개, paid-narrative 19개, historical 8개, registry-only 9개, human-reviewed-email 1개, section-checkpoint 3개, chapter-checkpoint 34개다. 판매 종료·등록 전용 키도 포함한다. 동적 음악 다운로드와 스토어 SKU의 별도 집계는 [결제 자산 원장](../payments/payment-inventory.md)에서 다룬다.

- Next 화면 패턴 319개, Next API·리소스 핸들러 0개, Worker 라우트 파일 115개다. 동적 세그먼트는 패턴 하나로 센다. 운영 DB 인덱스 및 사용자별 접근은 이 소스 추출로 판정할 수 없다.

## 서비스 찾기

입구·상세·홈 액션을 같은 행에서 찾을 수 있다. 정책 열에는 홈 표시와 React 분류 원문을 표시한다. 기존 토스 원장의 입력·장·결과 렌더러·소유 보관함은 ID별 [전체 계약](../toss/full-service-inventory.json)에서 확인한다. Android 실기기·언어별 렌더링·모델별 산출물 실행 여부는 [검증표](QA_MATRIX.md)에 증거가 있는 범위에서만 인정한다.

| 서비스 ID | 표시명 | 웹 진입·상세 또는 액션 | 표시 정책 | 상품 키 | 결과 또는 입력 계약 | 토스 경로(기존 원장) | 대표 그림 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| animal-destiny | 십이운성 동물점 | /saju/animal-destiny/ | 무료 | animal-destiny-unlock | 원본 사주·십이운성, solar/lunar/leap/unknown 및 직접 상대 입력 | /saju/animal-destiny | /images/service-introductions/animal-destiny-320.webp |
| animal-totem | 애니멀 토템 | /index.html?action=openAnimalTotemModal · /services/animal-totem · openAnimalTotemModal | paid · 5,000원 | animal-totem-basic | 수호 동물 메시지를 읽는 카드형 리딩 | /animal-totem/ | /images/service-introductions/animal-totem-320.webp |
| astrology | 점성술 | /index.html?action=openAstroModal · /services/astrology · /?action=cdHomeAstroEntry | free · 무료 시작 | 미확인 | 태양, 달, 상승궁과 하우스 기반의 코즈믹 리딩 | /astrology | /images/service-introductions/astrology-320.webp |
| astrology-ai | 점성술 전문가 상담 | /astrology-ai | 미확인 | astrology-ai-consultation | worker/toss/native-astrology.js + nativeAstrologyContract | /astrology-ai/ | /images/service-introductions/astrology-ai-320.webp |
| bias-destiny | 최애운명 | /saju/destiny-bias · /services/bias-destiny | paid | destiny-bias-analyze | 내 최애와 나의 케미를 포토카드 한 장으로 보는 K-POP 팬 콘텐츠 | /bias | /images/service-introductions/bias-destiny.webp |
| blood-type | 혈액형 테스트 | /blood-type-app | 미확인 | 미확인 | 혈액형·각 탭·궁합/게임 선택 | /mini-games/?play=blood-type | 미확인 |
| business-api | 기업용 운세 API | /business/api/ | 미확인 | 미확인 | 미확인 | 미확인 | 미확인 |
| career-style | 나의 일 스타일 | /saju/career-style/ | 무료 | saju-career-style | worker/routes/career-style.js:readOwnedCareerStyle | /saju/career-style/ | /fuctionassets/career-style-yeoni.webp |
| consultation-webtoons | 상담 세계관 웹툰 | /ggulggul/#homeStoryTitle | 미확인 | 미확인 | lib/brand/home-stories.mjs + lib/brand/consultation-webtoons.mjs | /consultations/stories | 미확인 |
| cosmic-soul-meditation | 코스믹 소울 명상 | /cosmic-soul-meditation.html | 미확인 | cosmic-soul-meditation | cosmic-soul-meditation.html 의도 4개, 30·60분 PHASES, 웹의 _composePhaseLines·_scheduleLines·_buildSchedule 원본 함수와 행동·저널 | /meditation/cosmic | /images/service-introductions/cosmic-soul-meditation-320.webp |
| destiny-compass | 운명의 나침반 | /destiny-compass/ | 무료 | destiny-compass-life-voyage | 양·음력, 윤달, 출생시각·성별과 고민 → computeDirectionField | /destiny-compass | /images/service-introductions/destiny-compass-320.webp |
| destiny-compass-crossroads | 운명의 갈림길 | /destiny-compass/ | 미확인 | destiny-compass-crossroads | 차트와 두 선택지 A·B | /destiny-compass | 미확인 |
| destiny-compass-deep-report | 운명의 지도 심층 리포트 | /destiny-compass/ | 미확인 | destiny-compass-deep-report | collectDeepEvidence와 원본 워커 10장 프롬프트 | /destiny-compass | 미확인 |
| destiny-compass-future-sim | 미래 시뮬레이션 | /destiny-compass/ | 미확인 | destiny-compass-future-sim | 차트와 30일·90일·1년·3년 시점 선택 | /destiny-compass | 미확인 |
| destiny-compass-life-voyage | 삶의 항로 | /destiny-compass/ | 미확인 | destiny-compass-life-voyage | 차트의 방향장과 장기 시간선 | /destiny-compass | 미확인 |
| destiny-meeting-place | 사주로 보는 인연의 장소 | /saju/destiny-meeting-place · /services/destiny-meeting-place | paid | destiny_meeting_place | 사주 에너지로 만남 장소·도시·시기를 추천하는 독립 리포트 | /saju/destiny-meeting-place/ | /images/service-introductions/destiny-meeting-place.webp |
| destiny-poker | 데스티니 포커 | /destiny-poker | 미확인 | 미확인 | 이름·마스터·체크/레이즈/폴드. 또는 왕 카드 선택 | /mini-games/?play=destiny-poker | 미확인 |
| dream | 꿈해몽 | /dream/ | 무료 | dream-prompt-generator | index.html:openDreamModal + js/dream-ledger.js → worker/routes/dream.js → lib/tarot/dream-prompt.mjs | /dream/tarot | /images/service-introductions/dream-320.webp |
| dream-psycho-analysis | 정신분석 해몽 | openPsychoDreamModal | 5,000원 | dream-psycho-analysis | 꿈 기록 8~6000자와 원본 자동 말투, 로그인 뒤 원래 주문으로 복귀 | /dream/psycho/ | /images/service-introductions/dream-psycho-analysis-320.webp |
| energy-travel | 사주로 보는 여행지 | js/core/saju/reportDashboard.js:trip -> energyCoordCard · index.html:energy-travel.inlineAliases -> rpt_energyCoordCard | 미확인 | rpt_energyCoordCard | 출생 날짜·시각·달력·성별·국내 출생 도시 | /saju/sections | 미확인 |
| face-reading | 전문가 관상 분석 | /animal/physio · /features/face-reading | free | 미확인 | 얼굴 이미지 기반 인상/기질/관계 성향 리딩 | /animal/physio/ | /images/service-introductions/face-reading.webp |
| famous-saju | 유명인 사주 | /insights/famous-saju/ | 읽을거리 | 미확인 | 웹 getFamousArchive의 공개 인물·분야·국가·일간·일주·정렬·페이지, 60일주와 원본 상세 | /insights/famous-saju | /images/service-introductions/famous-saju-320.webp |
| flower | 숙요 꽃 | /index.html?action=openDestinyFlowerStudio · /index.html?action=openAstrologyFlowerStudio · /index.html?action=openJamidusuFlowerStudio · /index.html?action=openSukuyoFlowerStudio · /flower/ | 미확인 | 미확인 | worker/toss/flower.js | /flower | 미확인 |
| fortune-chat | 대화형 운명 상담 | /fortune-chat/ | 5,000원 | fortune-chat-consultation | worker/toss/letter.js + worker/toss/services.js | /fortune-tea-house/?counsel=letter | /images/service-introductions/fortune-chat-320.webp |
| fortune-fish | 포춘 피쉬 | /fortune-teller-fish | 미확인 | 미확인 | 코랄색 금붕어 바라보기 | /mini-games/?play=fortune-fish | 미확인 |
| fortune-prompt-hub | 운세 프롬프트 생성기 | /fortune/prompt-hub/ | 미확인 | fortune-prompt-hub-generate | 도구별 질문·출생정보·선택과 계산값을 웹 PromptHubClient에서 수집. 호라리는 원본 prepareHoraryPrompt 경유 | /fortune/prompt-hub/ | /images/service-introductions/fortune-prompt-hub-320.webp |
| fortune-tea-house | 운명의 찻집 | /fortune-tea-house/ | 5,000원~15,000원 | fortune-tea-house-tarot-consultation · fortune-tea-house-saju-joint-consultation · fortune-tea-house-tarot-five-consultation · fortune-tea-house-saju-consultation · fortune-tea-house-saju-compatibility-consultation · fortune-tea-house-sukuyo-compatibility-consultation | 질문에 맞춘 상담 해설 | /fortune-tea-house/ | /images/service-introductions/fortune-tea-house-320.webp |
| free-fortune-index | 무료 운세 전체 목록 | /free/ | 미확인 | 미확인 | FREE_PROMO_GROUPS에서 주제 선택 | /free/ | 미확인 |
| fusion-fortune | 초융합 심층 리딩 | /fusion-fortune/ | 50,000원 | fusion-fortune-consultation | worker/toss/native-fusion.js | /fusion-fortune/ | /images/service-introductions/fusion-fortune-masters-v3-320.webp |
| geomancy-oracle | 지오맨시 흙점 | openGeomancyOracle | 5,000원 | openGeomancyOracle | 연금술사/술탄·질문·16줄 흙점, 웹과 공유하는 방패 차트·증인 둘·재판관 계산 | /geomancy/ | /images/service-introductions/geomancy-oracle-320.webp |
| health-rhythm | 명리 헬스 리포트 | js/core/saju/reportDashboard.js healthReportCard · index.html FEATURE_VISUAL_DETAILS health-rhythm · js/core/saju/reportDashboard.js:sajuhealth -> healthReportCard · index.html:health-rhythm.inlineAliases -> rpt_healthReportCard | 미확인 | rpt_healthReportCard | 출생 날짜·시각·달력·성별·국내 출생 도시 | /saju/sections | 미확인 |
| heukwol-consult | 흑월의 경고 | /heukwol/ | 50,000원 | heukwol-warning-consultation | 사주 × 자미두수 · 월별 흐름과 대응 조언 | /heukwol/?consult=1 | /images/service-introductions/heukwol-320.webp |
| heukwol-story | 흑월 이야기 | /heukwol/#heukwol-story | 미확인 | 미확인 | app/heukwol/FateWarningEpisode.tsx 및 원본 12컷 | /consultations/stories?story=heukwol | 미확인 |
| home-widget | 홈 화면 꾸미기 | /app/home-widget/ | 미확인 | 미확인 | 캐릭터 둘, 그림·꽃말·오늘 운세 위젯 선택 | /app/home-widget | 미확인 |
| human-design | 휴먼 디자인 | /human-design/ | 무료 시작 | human-design-chart | 소유 출생 프로필과 원본 human-design 천문 계산. 프리미엄은 원본 질문·이름·출생 입력과 전용 주문 | /human-design | /images/service-introductions/human-design-320.webp |
| hwatu-life | 화투 인생 패 | /oracle/hwatu-life/ | 미확인 | 미확인 | 돈·사랑·위기 속 선택. 화투점 모드와 48장 덱 | /mini-games/?play=hwatu-life | 미확인 |
| ifa-oracle | IFÀ 오라클 | /ifa-oracle.html | 무료 | ifa-oracle | public/ifa-oracle.html 여덟 표식, 오두 256개, 네 주제 | /oracle/ifa | /images/service-introductions/ifa-oracle-320.webp |
| island-consult | 자미두수 섬 해설·궁별 상담 | /island-consult/ | 미확인 | ziwei-island-palace-consult · ziwei-island-deep-report | 궁별 상담은 원래 웹 계정의 저장 세션 id 또는 pending=1, 고정 리포트는 동일 웹 계정에서 구매한 출생정보의 profileId | /ziwei/sections#island-history | 미확인 |
| juyuk-turtle | 주역 거북점 | /ggulggul/?action=openJuyukModal · /oracle/juyuk/ | 무료 | openJuyukModal | js/iching-engine.js 원본 질문·2.2초 길게 누르기·seed·상하괘·64괘, 7장과 전문가 프롬프트. 무료 키 openJuyukModal | /oracle/turtle | /images/service-introductions/juyuk-turtle-320.webp |
| karma-destiny-ai | 네오와 서한비의 붉은 실 | /karma-destiny-ai/ | 30,000원 | karma-destiny-ai-consultation | worker/toss/native-karma.js + nativeKarmaContract | /karma-destiny-ai/ | /images/service-introductions/karma-destiny-ai-320.webp |
| kemet-oracle | 이집트 신탁 | openKemetModal | 무료 | openKemetModal | js/oracle-kcg.js 원본 12신 중 3장 선택, 질문의 사랑·재물·성취 분류, 카드별 과거/현재/미래, 합독·헤카·파피루스·전문가 프롬프트 | /oracle/kemet | /images/service-introductions/kemet-oracle-320.webp |
| lenormand-six | lenormand-six | /tarot/prompt-maker/ | 미확인 | 미확인 | 원본 36장에서 6장을 고른 뒤 로컬 프롬프트 작성 | /tarot-library | 미확인 |
| life-book-ai | 인생의 책 | /life-book-ai/ · /life-book-ai · /services/saju-lifebook | paid · 30,000원 | life-book-ai-consultation | 명식과 지금의 질문으로 읽는 나의 인생 서사 · 챕터별 인생 리포트 | /life-book-ai/ | /images/service-introductions/life-book-ai-320.webp |
| life-fortune-report | 인생 총운 전문가 상담 | /premium-unlock/ · /life-book-ai/ 내 인생 총운 선택 | 미확인 | life-fortune-ai-consultation | worker/routes/life-book-ai.js:nativeLifeBookContract (lifeFortune mode) | /life-book-ai/?mode=lifeFortune | 미확인 |
| life-skill-tree | 인생 스킬 트리 | /ggulggul/ 사주결과 인생스킬트리 타일 · js/core/saju/reportDashboard.js:sajurpg -> skillTreeCard · index.html:life-skill-tree.inlineAliases -> rpt_skillTreeCard | 미확인 | rpt_skillTreeCard | 출생 날짜·시각·달력·성별·국내 출생 도시 | /saju/sections | 미확인 |
| love-code | 러브 코드 | /saju/love-simulation/ · /index.html?action=openLoveSimulation · /services/love-code | paid | love-code | 상대 사주 기반 연애 시뮬레이션과 궁합 흐름 분석 | /saju/love-simulation/ | /images/service-introductions/love-code.webp |
| love-secret-ai | 연애 비책 | /love-secret-ai/ | 30,000원 | love-secret-ai-consultation | 개인 연애 리포트 | /love-secret-ai/ | /images/service-introductions/love-secret-ai-320.webp |
| luck-sync-diary | 운기 다이어리와 플래너 | /diary/ | 기록 도구 | 미확인 | 오늘과 과거 날짜·기분·한 줄·메모·태그·일정·할 일·루틴 | /diary | /images/service-introductions/luck-sync-diary-320.webp |
| manse | 만세력 | /manse/ | 차트 공개 | 미확인 | worker/toss/manse.js (canonical screen saju engine) | /manse | /images/service-introductions/manse-320.webp |
| master-love-codex | 마스터 인연의 서 | /master-love-codex/ | 30,000원~50,000원 | master-love-codex · master-love-codex-compat | 사주·자미두수 관계 리포트 | /master-love-codex/ | /images/service-introductions/master-love-codex-320.webp |
| master-love-codex-compat | 마스터 인연의 서 · 궁합편 | /master-love-codex/ | 미확인 | master-love-codex-compat | 궁합판 두 사람 출생·질문과 별도 원장 | /master-love-codex/ | 미확인 |
| maya | 마야점 | /maya/ | 무료 시작 | 미확인 | 일반 진입은 웹 원본 MayaPromptGeneratorCard의 날짜·이름·출생일·주제·질문. maya-prompt-generator 무료 정책 | /maya/ | /images/service-introductions/maya-320.webp |
| mbti-animal-compat | MBTI 동물 궁합 | openMbtiModal | 무료 | mbti-animal-compat | js/astral-soul.js:ASTRAL_DATA / getPairScore / getSynergyText | /mbti/animals | /images/service-introductions/mbti-animal-compat-320.webp |
| mini-games | 미니 운세 게임 | /mini-games/ | 미확인 | 미확인 | 원본 9개 항목의 카드를 선택 | /mini-games/ | 미확인 |
| moonlit-lotus | 달빛 연화당 | /moonlit-lotus/ | 미확인 | 미확인 | 참배·동행자·공간·기도·다짐 및 선택 사진 | /moonlit-lotus/ | 미확인 |
| music | 달빛 음악 플레이어 | /music/ | 스트리밍 · 다운로드 1,000원 | 미확인 | 원본 allTracks/free_full 무료 재생. MP3는 곡별 독립 featureKey·토스 승인 SKU의 소유 다운로드 | /music | 미확인 |
| nakshatra | 나크샤트라 결정판 | /nakshatra/ | 무료 | nakshatra-basic-reading | 웹 /nakshatra/calc/ 양력·출생시각/미상·도시와 국가. 원본 resolveNatal과 일본 구력, Lahiri | /nakshatra/resolve | /images/service-introductions/nakshatra-320.webp |
| nakshatra-ai | 숙요·나크샤트라 통합 상담 | /nakshatra/ai · /nakshatra/ai/ | 30,000원 | nakshatra-ai-consultation | app/nakshatra/ai/NakshatraAiClient.tsx. 양력 출생 일시·시간 미상·도시(11개 프리셋)·성별과 선택 질문 1200자. 웹 상품 30000원·이용권·월정석은 웹 원장에 유지, 토스 SKU 미등록 | /nakshatra/ai | /images/service-introductions/nakshatra-ai-320.webp |
| nakshatra-compat | 동서 통합 궁합 | /nakshatra/compat/ | 무료 | nakshatra-compat | app/nakshatra/compat/NakshatraCompatClient.tsx의 각자 출생 날짜·시각·나라·성별. 원본 resolveCompat와 일본 숙요, Lahiri 아쉬타쿠타 8항목 | /nakshatra/compat | /images/service-introductions/nakshatra-compat-320.webp |
| nakshatra-dasha-map | 나크샤트라 다샤 인생지도 | /nakshatra/dasha-map/ | 미확인 | nakshatra-dasha-map | 소유 프로필·음력/시간미상. 원본 buildNakshatraDashaMap, 비쇼타리 + 동양 대운 | /nakshatra/dasha-map | 미확인 |
| nakshatra-lord-report | 나크샤트라 지배성 심화 리포트 | /nakshatra/lord-report/ | 미확인 | nakshatra-lord-report | 소유 프로필·음력/시간미상. worker/routes/nakshatra-premium.js와 원본 buildNakshatraLordReport | /nakshatra/lord-report | 미확인 |
| nakshatra-muhurta | 택일 무후르타 | /nakshatra/muhurta/ | 무료 | nakshatra-muhurta | app/nakshatra/muhurta/MuhurtaClient.tsx. 소유 출생 프로필·목적 6가지·시작일. 원본 handleMuhurta가 Swiss 달 황경으로 60일 계산 | /nakshatra/muhurta | /images/service-introductions/nakshatra-muhurta-320.webp |
| nakshatra-vvip-codex | 나크샤트라 VVIP 코덱스 | /nakshatra/vvip · /nakshatra/vvip/ | 무료 | nakshatra-vvip-codex | app/nakshatra/vvip/VvipClient.tsx. 소유 출생 프로필·장소·시각; 원본 handleVvipCodex 기준 달, 지배성·다샤·동양 대운 | /nakshatra/vvip-codex | /images/service-introductions/nakshatra-vvip-codex-320.webp |
| naming-ai | 전문가 작명소 | /naming-ai/ | 30,000원 | premium-naming-prompt | 원본 성 한자·양/음력·출생과 선호, v2 무료 후보 5·유료 후보 12 | /naming-ai/ | /images/service-introductions/naming-ai-320.webp |
| neo-consultation | 네오에게 물어봐 | /neo-consultation/ | 30,000원 | neo-email-consultation | 질문 1~10개, 본인·상대 출생, 사주·자미, 이메일 및 동의. 원본 NeoConsultationClient | /neo-consultation/ | /images/service-introductions/neo-consultation-320.webp |
| neo-education | 네오의 별빛 진로 지도 | /neo-education/ | 미확인 | 미확인 | 미확인 | 미확인 | 미확인 |
| neo-letter | 네오 상담 편지 | /fortune-chat/?character=neo | 미확인 | 미확인 | app/fortune-chat/ConsultationIntake.tsx + worker/toss/letter.js | /fortune-tea-house/?counsel=letter&persona=neo | 미확인 |
| neo-operation-room | 팩폭 전략소 | /neo-operation-room/ | 30,000원 | neo-operation-room-consultation | worker/toss/native-neo.js | /neo-operation-room/ | /images/service-introductions/neo-operation-room-320.webp |
| neville-meditation | 네빌 명상 실습 | /neville-meditation.html | 무료 | neville-meditation | neville-meditation.html COURSES 30·60분, 시간별 단계·안내와 THETA_PRESETS 세 음악 세트, 웹 로그인 및 무료 기능 키 neville-meditation | /meditation/neville | /images/service-introductions/neville-meditation-320.webp |
| new-year-ai | 신년운세 | /new-year-ai-consultation/ | 30,000원 | new-year-ai-consultation | 선택한 해의 흐름 · 시기별 조언 | /new-year-ai-consultation/ | /images/service-introductions/new-year-ai-320.webp |
| novel | 라이트 노벨 | /codedestiny-novel.html | 연재 읽을거리 | 미확인 | 원본 한국어 공개 텍스트판의 회차·인물·현실/운명 선택 | /novel | 미확인 |
| olympus-oracle | 올림푸스 신탁 | /index.html?action=openOlympusOracleModal | 미확인 | olympus-fc | 게스트의 오늘 생일 신탁, 소유 프로필 원본 7행성·ASC, 상대의 생일과 선택 시각 | /olympus | /images/service-introductions/olympus-oracle-320.webp |
| omikuji | 이모이 오미쿠지 | /emoi_omikuji_v2.html · /services/omikuji | free · 무료 | 미확인 | 일본 신사 감성의 라이트 운세 뽑기 | /omikuji/ | /images/service-introductions/omikuji-320.webp |
| palm-reading | 손금 | /palm-reading · /services/palm-reading · /palm-reading/ | paid · 무료 시작 | palm-reading-general | 생명선, 감정선, 두뇌선, 운명선 기반 이미지 리딩 | /palm-reading/ | /images/service-introductions/palm-reading-320.webp |
| past-life-face | 전생 관상·전생 궁합 | /ggulggul/?action=openPastLifeFaceApp | 무료 | physiognomy-pastlife-compatibility | 원본 얼굴 한 장의 전생 및 두 얼굴의 전생 궁합 | /past-life-face/ | 미확인 |
| personal-charm | 나의 매력 클래스 | js/core/saju/reportDashboard.js:meryok -> specialCharmCard · index.html:personal-charm.inlineAliases -> rpt_specialCharmCard | 미확인 | rpt_specialCharmCard | 출생 날짜·시각·달력·성별·국내 출생 도시 | /saju/sections | 미확인 |
| pet-saju | pet-saju | /pet-saju.html | 미확인 | 미확인 | worker/toss/pet-saju.js deterministic blueprint + worker/toss/pet-paid-contract.js paid inputs | /pet-saju/ | /images/service-introductions/pet-saju-320.webp |
| physiognomy | 관상 | /physiognomy/ | 무료 시작 | 미확인 | 웹 SEO /physiognomy/의 openPhysiognomyApp. 오관·점 위치 입력과 해설 | /animal/physio/ | /images/service-introductions/physiognomy-320.webp |
| points | 꿀단지 이용권 | /points/ | 이용권 | 미확인 | 토스 내 정보 → 웹 이용 내역 → 기존 웹 계정 인증 | /settings#web-history | 미확인 |
| psychotest | 심리테스트 | /psychotest/ | 무료 | 미확인 | 22 original tests in src/features/psychotest/data/testData.ts | /psychotest/ | /images/service-introductions/psychotest-320.webp |
| quantum-saju | 퀀텀 명리 엔진 | js/core/saju/reportDashboard.js:quantum -> quantumCard · index.html:quantum-saju.inlineAliases -> rpt_quantumCard | 미확인 | rpt_quantumCard | 출생 날짜·시각·달력·성별·국내 출생 도시 | /saju/sections | 미확인 |
| records | 꿀꿀운세 구매 기록 | /records/ | 미확인 | 미확인 | 미확인 | 미확인 | 미확인 |
| relationship-boundaries | 빌런 블랙리스트 | js/core/saju/reportDashboard.js:vilun -> villainCard · index.html:relationship-boundaries.inlineAliases -> rpt_villainCard | 미확인 | rpt_villainCard | 출생 날짜·시각·달력·성별·국내 출생 도시 | /saju/sections | 미확인 |
| relationship-boundary-test | relationship-boundary-test | /relationship-boundary-test/ | 미확인 | relationship-boundary-test | worker/routes/relationship-boundary-test.js:nativeRelationshipContract + worker/toss/native-relationship.js | /relationship-boundary-test/ | 미확인 |
| royal-tea-oracle | 영국 홍차점 | openRoyalTeaOracle | 무료 | royal-tea-oracle | royal-tea-oracle.html INTENTS 5개·buildCupMap·buildCertificateHtml. 게스트 기기 또는 소유자 기초시드와 KST 날짜 | /oracle/royal-tea | /images/service-introductions/royal-tea-oracle-v3-320.webp |
| saju | 사주 | /saju/basic/play · /?action=cdOneStepFreeSajuEntry · /services/saju | free · 무료 시작 | 미확인 | 오행, 십성, 대운/세운 흐름까지 한 번에 읽는 핵심 명식 리딩 · 사주 원국 · 한 줄 성향 | /saju/basic/play | /images/service-introductions/saju-320.webp |
| saju-brain | 나의 뇌구조 | /ggulggul/?action=cdOneStepFreeSajuEntry&section=destinyAnatomyCard | 미확인 | saju_brain_reading | 생일·달력·출생 시각 또는 시간 모름·도시로 만든 원본 명식의 오행·십신·조후·종격 | /saju/basic/play/?reading=brain | 미확인 |
| saju-compat-basic-free | 무료 기본 사주 궁합 | /ggulggul/?action=cdOneStepFreeSajuEntry&section=compatCard | 미확인 | section_compat | 본인과 상대 출생정보·시간 모름·관계 유형. 원본 명식과 analyzeCompat 및 analyzePastLifeCompat | /saju/compatibility/ | 미확인 |
| saju-compat-premium | 사주 고급 궁합 | /saju/compatibility/ · /saju/compatibility/premium/ | 10,000원 | saju-compat-premium | 두 사람의 출생정보·성별·관계 유형. normalizeSajuCompatPremiumInput 및 calculateSajuCompatPremiumFacts | /saju/compatibility/premium/ | 미확인 |
| saju-compatibility | 기존 구매 · 기본 사주 궁합 상담 | js/saju-compat-archive.js:openSajuCompatArchive | 미확인 | compat-saju-compatibility | 두 출생정보·시간 미상·달력·상대 호칭·연인/친구/사업. 웹 정본 명식과 analyzeCompat·analyzePastLifeCompat facts | /saju/compatibility/?orderId=<소유 주문 ID> | 미확인 |
| saju-crystals | 사주 원석 큐레이션 | /saju/crystals/ | 미확인 | 미확인 | 미확인 | 미확인 | 미확인 |
| saju-fpti | 사주 FPTI | /saju-fpti/ | 무료 시작 | premium-fpti-report | 기본은 직접 입력 또는 저장 프로필, 무료 심층은 로그인한 소유 프로필 및 출생정보 일치. lib/fpti/fpti-adapter.ts, worker/lib/fpti-free-access.js | /saju-fpti/ | 미확인 |
| saju-guardian | 사주 가디언 소환진 | /saju-guardian · /services/saju-animal · openSajuGuardianPage | free · 3,000원 | saju-guardian-unlock | 일주가 부르는 60갑자 가디언 카드 | /saju-guardian/ | /images/service-introductions/saju-guardian-320.webp |
| saju-image-prompts | saju-image-prompts | index.html:사주 리포트 | 미확인 | 미확인 | 일간 오행에 따른 그림 13종 및 10개 하위 분류 | /saju/sections | 미확인 |
| saju-recipe-comics | 연이의 오행 레시피 | /recipes/ | 미확인 | 미확인 | 오행·맛·요리 선택 | /recipes/ | 미확인 |
| saju-sibyl | 시빌라 연간 대비 리포트 | /saju/sibyl/ | 20,000원 | premium-sibyl-dominator | 양력·음력·윤달 출생 정보와 한국 시간 기준 현재부터 10개 연도 | /saju/sibyl/ | /images/service-introductions/saju-sibyl-320.webp |
| secret-house | 시크릿 하우스 | js/core/saju/reportDashboard.js secretHouseEntryCard → openSecretHouseRoute · /secret-house_real.html · js/core/saju/reportDashboard.js -> /secret-house_real.html -> POST /api/saju/section (rpt_secretHouseEntryCard) | 미확인 | rpt_secretHouseEntryCard | 일간 선택 → 5인 합숙 선택 이력 → 최종 상대 | /saju/sections | 미확인 |
| stonehenge-runes | 스톤헨지 룬 | /index.html?action=openRuneOracle · /services/stonehenge-rune · openRuneOracle | paid · 무료 | stonehengeRunes · stonehenge-runes-single | 고대 룬 상징으로 읽는 선택/시기 신탁 | /oracle/rune | /images/service-introductions/stonehenge-runes-320.webp |
| sukuyo | 숙요점 | /index.html?action=openSukuyoModal · /services/sukyo · /?action=cdHomeSukuyoEntry | free · 무료 시작 | compat-sukuyo-compatibility | 27숙 관계법으로 끌림, 안정감, 소모도, 장기 인연 가능성을 비추는 관계 리딩 | /sukuyo | /images/service-introductions/sukuyo-320.webp |
| sukuyo-compatibility-ai | 숙요점 궁합 전문가 상담 | /sukuyo-compatibility-ai/ | 미확인 | sukuyo-compatibility-ai | worker/toss/native-sukuyo.js + nativeSukuyoContract | /sukuyo-compatibility-ai/ | /images/service-introductions/sukuyo-compatibility-ai-320.webp |
| tarot | 타로 | /index.html?action=openTarotModal · /services/tarot · /?action=cdHomeTarotEntry | free · 무료 시작 | 미확인 | 연애, 선택, 감정 흐름을 카드 상징으로 읽는 핵심 리딩 | /tarot-library | /images/service-introductions/tarot-320.webp |
| tarot-celestial-harmony | 천체의 선율 | /celestial-harmony.html | 5,000원 | tarot-celestial-harmony | lib/tarot/toss-library-flows.mjs | /tarot-library | /images/service-introductions/tarot-celestial-harmony-320.webp |
| tarot-crystal-soul | 원석 소울 타로 | /tarot/crystal-soul/ | 무료 | tarot-crystal-soul-reading | lib/tarot/toss-library-flows.mjs | /tarot-library | /images/service-introductions/tarot-crystal-soul-320.webp |
| tarot-healing | tarot-healing | /tarot/healing/ | 미확인 | 미확인 | lib/tarot/toss-library-flows.mjs | /tarot-library | /images/service-introductions/tarot-healing-320.webp |
| tarot-ijik | 이직 운명의 카드 | /tarot-ijik.html | 무료 | tarot-ijik | lib/tarot/toss-library-flows.mjs | /tarot-library | /images/service-introductions/tarot-ijik-320.webp |
| tarot-love-relationship | 우리는 무슨 사이? | /index.html?action=openTarotLoveModal · openTarotLoveModal | 5,000원 | tarot-love-relationship | lib/tarot/toss-library-flows.mjs | /tarot-library | /images/service-introductions/tarot-love-relationship-320.webp |
| tarot-mindscan | 말과 행동 사이 타로 | /tarot/mindscan/ | 5,000원 | tarot-mindscan | lib/tarot/toss-library-flows.mjs | /tarot-library | /images/service-introductions/tarot-mindscan-320.webp |
| tarot-numerology | 수비학 타로 | /tarot/numerology/ | 무료 | tarot-numerology-reading | lib/tarot/toss-library-flows.mjs | /tarot-library | /images/service-introductions/tarot-numerology-320.webp |
| tarot-prompt-maker | 타로 오라클 상담 | /tarot/prompt-maker · /services/tarot-prompt-maker | paid | tarot-prompt-maker | 질문과 스프레드, 카드 드로우를 실제 AI 타로 상담으로 완성 | /tarot-library | /images/service-introductions/tarot-prompt-maker.webp |
| tarot-reunion | 재회운 타로 | /index.html?action=openTarotReunionModal · openTarotReunionModal | 무료 | tarot-reunion-reading | lib/tarot/toss-library-flows.mjs | /tarot-library | /images/service-introductions/tarot-reunion-320.webp |
| tarot-self-esteem | tarot-self-esteem | /tarot/self-esteem/ | 미확인 | 미확인 | lib/tarot/toss-library-flows.mjs | /tarot-library | /images/service-introductions/tarot-self-esteem-320.webp |
| tarot-year-fortune | 십이지신 천운 타로 | openTarotYearFortuneModal | 무료 | tarot-year-fortune | lib/tarot/toss-library-flows.mjs | /tarot-library | /images/service-introductions/tarot-year-fortune-320.webp |
| tin-oracle | tin-oracle | /oracle/sikojen-povailu/ | 미확인 | 미확인 | 원본 20형상·세 주머니·핀란드어·행운수 | /oracle/sikojen-povailu | 미확인 |
| today-hub | 오늘의 운세 허브 | /today/ | 무료 | daily-fortune-reading | 24개 별자리·띠와 오늘·내일·이번 주·이번 달 선택. 원본 loadWeekRange·loadMonthRange·computeSignScore·getPeriodReading. 오늘·내일 네 체계는 날짜 또는 소유 프로필 선택 | /today | /images/service-introductions/today-hub-320.webp |
| vedic | 베다점 | /index.html?action=navigateToVedic · /services/vedic · /?action=cdHomeVedicEntry | free · 무료 시작 | 미확인 | 라그나, 다샤, 행성 배치로 읽는 인생 흐름 | /vedic | /images/service-introductions/vedic-320.webp |
| vedic-ai | 윤달의 베다점 상담 | /vedic-ai | 미확인 | vedic-ai-consultation | worker/toss/native-vedic.js + nativeVedicContract | /vedic-ai/ | /images/service-introductions/vedic-ai-320.webp |
| yeon-star-hug | 연이의 마음 별자리 | /yeon-star-hug/ | 미확인 | 미확인 | 감정·별자리·고민. 선택 프로필·출생차트 | /yeon-star-hug/ | /images/service-introductions/yeon-star-hug-320.webp |
| yeongnyangi | yeongnyangi | /yeongnyangi/ | 미확인 | 미확인 | worker/toss/routes.js | /yeongnyangi/fortune/ | 미확인 |
| yeongnyangi-daily | 영냥이 출석과 오늘의 운세 | /yeongnyangi/room/#daily | 미확인 | 미확인 | worker/toss/daily.js | /daily | 미확인 |
| yeongnyangi-faq | 영냥이 상담 전 자주 묻는 질문 | /yeongnyangi/faq/ | 미확인 | 미확인 | 영냥이 상담 안내와 질문 선택. 출생정보 없음 | /yeongnyangi/faq/ | 미확인 |
| yeongnyangi-horary | 호라리 질문 차트 | /yeongnyangi/fortune/?mode=horary | 미확인 | 미확인 | worker/yeongnyangi/fortune/free/horary.ts | /yeongnyangi/fortune/?mode=horary | 미확인 |
| yeongnyangi-library | 영냥이 보관함 | /yeongnyangi/library/ | 미확인 | 미확인 | 미확인 | 미확인 | 미확인 |
| yeongnyangi-prashna | 프라쉬나 질문 상담 | /yeongnyangi/fortune/?mode=prashna | 미확인 | yeongnyangi-prashna | worker/yeongnyangi/fortune/question-sky.ts | /yeongnyangi/fortune/?mode=spirit | 미확인 |
| yeongnyangi-room | 영냥이의 방 | /yeongnyangi/room/ | 미확인 | 미확인 | 펫·대화 사물·행동 쪽지·프롤로그 선택지·음량 | /yeongnyangi/room/ | 미확인 |
| yeongnyangi-room-daily-tarot | 영냥이의 오늘·내일 타로 | /yeongnyangi/room/#daily-tarot | 미확인 | 미확인 | 당일권과 기기의 원본 식별 키·한국 날짜·카드 펼침 순서 | /yeongnyangi/room/#daily-tarot | 미확인 |
| yeongnyangi-season | 영냥이 시즌 연재 | /yeongnyangi/season-1/ | 미확인 | 미확인 | 영냥이의 점술방 시즌 1 → 공개 회차 → 다음/이전 쪽. 웹 serial.mjs 게이트가 빌드 때 공개한 회차만 열람 | /moonlight/season-1 | 미확인 |
| yeongnyangi-sorting-hat | 영냥이의 모자 | /yeongnyangi/room/#sorting-hat | 미확인 | 미확인 | 현재 계정의 출생 프로필로 모자 판정 | /yeongnyangi/hat/ | 미확인 |
| yeoni-beauty | 연이의 아우라 사진관 | /yeoni-beauty/ | 미확인 | 미확인 | 미확인 | 미확인 | 미확인 |
| yoga-guru | Divya Yoga | /yoga-guru.html | 5,000원 | yoga-guru-per-use | yoga-guru.html에서 현재 몸·마음 자유서술 및 30분 가네샤 또는 60분 시바 코스 선택. 웹의 두 openYogaGuru 사유와 같은 상품 yoga-guru-per-use, 각 5,000원. 출생정보를 요구하지 않는다 | /yoga-guru | /images/service-introductions/yoga-guru-320.webp |
| ziwei | 자미두수 | /ziwei/chart · /services/ziwei · /?action=cdHomeZiweiEntry | free · 무료 시작 | 미확인 | 명궁, 신궁, 사화와 12궁 구조를 해석하는 동양 운명 지도 | /ziwei/chart | /images/service-introductions/ziwei-320.webp |
| ziwei-ai | 자미두수 전문가 상담 | /ziwei-ai · /services/ziwei | paid | ziwei-ai-consultation | 명궁과 12궁으로 여는 운명의 궁위 | /ziwei-ai/ | /images/service-introductions/ziwei-ai.webp |
| ziwei-deep-report | 자미두수 심층 리포트 | /ziwei/chart/ → 명반계산 → #ziwei-result-pdf | 미확인 | ziwei-deep-pdf | 명반 출생(음력·윤달·시각) + 원본 8개 관심 분야·질문 → worker/toss/native-ziwei-deep.js → runZiweiDeepReportDeliveryBatch | /ziwei/chart | 미확인 |
| ziwei-island | ziwei-island | /destiny-island.html | 미확인 | 미확인 | 원본 양력·음력·윤달, 생일·성별·시각 미상, 연도 선택 | /ziwei/sections?reading=island | 미확인 |

<details><summary>서비스 소개 문구와 URL·액션 별칭 98개 기능</summary>

| 기능 ID | 분류 | 소개 제목 | 별칭 | 표시 | 진입 버튼 |
| --- | --- | --- | --- | --- | --- |
| astrology-ai-consultation | 점성술 | 마음과 상황이 엇갈릴 때, 출생 차트의 배치와 나의 질문을 함께 읽어보세요. | /astrology-ai · astrology-ai-consultation · gotoAstrologyPremium | AI 해석 상담 | 점성술 상담 열기 |
| astrology | 점성술 | 태양·달·상승궁 세 자리만 알아도 나를 설명하는 말이 늘어납니다. | /astrology/ | 무료 시작 | 무료로 출생 차트 보기 |
| tarot-celestial-harmony | 타로 | 행성의 상징과 카드의 이야기를 따라, 지금 마음이 향하는 주제를 살펴보세요. | /celestial-harmony.html · openCelestialHarmony · tarot-celestial-harmony | 행성 리딩 | 천체의 선율 시작하기 |
| novel | 읽을거리 | 운명의 서재에서 연이와 네오의 이야기를 이어 읽어보세요. | /codedestiny-novel.html | 무료 연재 | 운명의 서재 열기 |
| compatibility | 사주 | 두 사람의 사주를 겹쳐 놓으면 관계의 결이 먼저 보입니다. | /compatibility/ | 라이트 궁합 3,000원 | 사주 궁합 보기 |
| cosmic-soul-meditation | 명상 | 나에게 맞는 시간을 고르고, 안내를 따라 잠시 마음에 집중해 보세요. | /cosmic-soul-meditation.html · cosmic-soul-meditation · openCosmicSoulMeditation | 현실화 세션 | 명상 세션 고르기 |
| daily-fortune | 사주 | 긴 해석은 나중에, 오늘 하루의 흐름부터 확인해보세요. | /daily-fortune/ | 무료 · 매일 | 오늘의 운세 보기 |
| destiny-compass-life-voyage | 프리미엄 리포트 | 갈림길 앞에서 방향이 흐릿할 때, 나에게 중요한 선택 기준부터 정리해 보세요. | /destiny-compass · /destiny-compass/ · destiny-compass-life-voyage | 방향 리딩 | 나침반 리딩 열기 |
| ziwei-destiny-island | 자미두수 | 연이와 함께 열두 궁을 여행하세요. | /destiny-island.html | 전체 무료 | 무료로 섬 탐험하기 |
| dream-prompt-generator | 오라클 | 간밤의 꿈에서 마음에 남은 장면을 적고, 상징과 감정을 차근차근 살펴보세요. | /dream · /dream/ | 이용 조건 확인 | 꿈 해몽하기 |
| 미확인 | 오라클 | 제비통에서 오늘의 한 장을 뽑고, 하루를 돌아볼 메시지를 읽어요. | /emoi_omikuji_v2.html · /saju-fpti/ · openSajuFptiTest | 오늘의 한 장 | 오늘의 한 장 뽑기 |
| fortune-chat-consultation | 상담 | 말로 풀어놓고 싶은 고민 하나를, 근거와 다음 행동으로 차근차근 정리해 보세요. | /fortune-chat/ · fortune-chat-consultation | 운명 상담 | 상담 시작하기 |
| fortune-tea-house-tarot-consultation | 상담 | 고민 하나를 들려주세요. 타로·사주·궁합 중 골라 답과 근거를 함께 살펴봐요. | /fortune-tea-house/ · fortune-tea-house-tarot-consultation | 질문 상담 | 찻집에서 상담 시작하기 |
| fusion-fortune-consultation | 초융합 | 서로 다른 운세 해석 사이에서, 지금의 선택에 필요한 공통점과 차이를 정리해 보세요. | /fusion-fortune · fusion-fortune-consultation | AI 해석 상담 | 초융합 리딩 열기 |
| heukwol-warning-consultation | 사주 × 자미두수 | 주의가 필요한 시기를 미리 살피고, 나에게 맞는 대비 방향을 확인하세요 | /heukwol/ · heukwol-warning-consultation | 대표 상담 | 내가 주의할 시기 보기 |
| human-design-chart | 휴먼 디자인 | 내 에너지가 어떤 방식으로 작동하도록 설계됐는지 확인해보세요. | /human-design/ · human-design-chart | 무료 계산 | 무료로 차트 계산하기 |
| ifa-oracle | 오라클 | 오두의 상징이 전하는 이야기에서, 지금의 고민을 돌아볼 질문을 찾아보세요. | /ifa-oracle.html · ifa-oracle · openIfaOracle | 요루바 신탁 | 이파 신탁 열기 |
| vedic-basic | 베다 점성술 | 익숙한 별자리 너머, 내 마음의 다른 지도가 있을까? | /index.html?action=navigateToVedic · cdHomeVedicEntry · navigateToVedic | Jyotish | 내 베다 차트 보기 |
| astro-basic | 서양 점성술 | 태양·달·상승궁이 말하는 진짜 나를 만나보세요. | /index.html?action=openAstroModal · cdHomeAstroEntry · openAstroModal | 출생차트 | 내 별의 지도 보기 |
| compat-sukuyo-compatibility | 숙요점 | 상대의 생년월일만 있으면 두 사람이 어떤 거리의 인연인지 바로 나옵니다. | /index.html?action=openSukuyoModal · /oracle/sukuyo · /oracle/sukuyo/ · cdHomeSukuyoEntry · openSukuyoModal | 27수 궁합 | 숙요점 열기 |
| tarot | 타로 | 지금 마음에 걸린 질문을 카드 한 장으로 꺼내 보세요. | /index.html?action=openTarotModal · /tarot/ · cdHomeTarotEntry | 무료 시작 | 무료로 타로 뽑기 |
| famous-saju | 사주 | 이름이 알려진 사람들의 사주로 원리를 눈으로 익혀보세요. | /insights/famous-saju · /insights/famous-saju/ | 무료 읽을거리 | 유명인 사주 읽어보기 |
| karma-destiny-ai-consultation | 프리미엄 리포트 | 비슷한 관계와 선택이 반복될 때, 사주를 통해 나의 패턴과 바꿔 볼 행동을 돌아보세요. | /karma-destiny-ai · karma-destiny-ai-consultation | AI 해석 상담 | 운명의 업 열람하기 |
| life-book-ai-consultation | 인생 명리 | 일과 사랑에서 되풀이되는 나의 패턴을, 사주를 근거로 한 권의 이야기로 읽어보세요. | /life-book-ai · life-book-ai-consultation | AI 해석 상담 | 내 인생의 책 펼치기 |
| love-secret-ai-consultation | 연애 명리 | 왜 비슷한 관계를 반복할까요? 나의 연애 성향과 관계의 거리감을 함께 살펴보세요. | /love-secret-ai · love-secret-ai-consultation | AI 해석 상담 | 연애 비책 받기 |
| manse | 사주 | 해석을 받기 전에 원국을 직접 세워 볼 수 있습니다. | /manse · /manse/ | 무료 도구 | 만세력 열기 |
| maya | 오라클 | 마야 달력의 하루하루에는 저마다 다른 기운이 붙어 있습니다. | /maya/ | 무료 시작 | 무료로 마야점 보기 |
| music | 음악 | 해석을 읽고 남은 마음을 음악으로 마저 가라앉혀 보세요. | /music/ | 무료 감상 | 달빛 플레이어 열기 |
| nakshatra-basic-reading | 베다점 | 태어난 날 달이 머문 별자리를 통해, 익숙한 성향을 새로운 관점으로 살펴보세요. | /nakshatra/ | 이용 조건 확인 | 나크샤트라 보기 |
| nakshatra-compat | 베다점 | 일본 숙요의 관계와 인도 아쉬타쿠타를 구분해 두 사람을 읽습니다. | /nakshatra/compat · /nakshatra/compat/ · nakshatra-compat | 동서 통합 궁합 | 통합 궁합 보기 |
| nakshatra-muhurta | 베다점 | 중요한 일을 앞두고 있다면, 목적에 맞는 날짜와 각 전통의 판단 근거를 비교해 보세요. | /nakshatra/muhurta · /nakshatra/muhurta/ · nakshatra-muhurta | 택일 | 좋은 날 찾기 |
| neo-email-consultation | 상담 | 결정을 앞둔 고민을 남겨주세요. 네오가 직접 읽고 AI 분석을 활용해 작성·검수한 답변을 이메일로 전합니다. | /neo-consultation/ · neo-email-consultation | 이메일 상담 | 질문 작성하기 |
| neo-operation-room-consultation | 프리미엄 리포트 | 지금 막힌 지점부터 정리하자. 반복되는 선택을 짚고, 다음 행동을 세워보세요. | /neo-operation-room | 전략 상담형 | 작전실 열기 |
| palm-reading-general | 사주 | 손바닥 사진에 보이는 선과 언덕을 바탕으로, 손금이 전하는 상징적 이야기를 읽어보세요. | /palm-reading · palm-reading | 손금 분석 | 손금 분석 시작하기 |
| physiognomy | 관상 | 얼굴에 남은 인상의 결로 지금의 나를 읽어보세요. | /physiognomy/ | 무료 시작 | 무료로 관상 보기 |
| points | 이용권 | 유료 기능을 자주 본다면 매번 결제하지 않아도 됩니다. | /points/ | 이용권 안내 | 이용권 확인하기 |
| life-fortune-ai-consultation | 인생 명리 | 삶의 방향이 막막할 때, 나의 강점과 시기별 흐름을 차분히 정리해 보세요. | /premium-unlock · life-fortune-ai-consultation | AI 해석 상담 | 인생 총운 펼치기 |
| 미확인 | 심리 | 가볍게 답하다 보면 나에 대해 몰랐던 문장이 남습니다. | /psychotest/ | 무료 | 무료 심리테스트 시작하기 |
| saju | 사주 | 생년월일시 하나로 삶의 큰 흐름부터 펼쳐 보세요. | /saju/ · /saju/basic/play/ · cdOneStepFreeSajuEntry | 무료 시작 | 무료 만세력 보기 |
| career-style | 사주 | 나의 일 스타일 | /saju/career-style/ | 개인 리포트 유료 | 리포트 해금 안내 보기 |
| compat-saju-compatibility | 사주 | 두 사람의 명식을 나란히 놓고, 관계의 흐름과 조율할 지점을 살펴봐요. | /saju/compatibility/ · compat-saju-compatibility | 사주 궁합 | 궁합 준비하기 |
| destiny-bias-analyze | 사주 | 최애와 나의 사주를 상징적으로 비교하고, 두 사람의 분위기를 포토카드로 만나보세요. | /saju/destiny-bias · destiny-bias-analyze · openDestinyBias | 로그인 후 무료 | 최애운명 보기 |
| destiny_meeting_place | 사주 | 인연이 열릴 만한 장소와 시기를 사주에서 뽑아 목록으로 줍니다. | /saju/destiny-meeting-place · destiny_meeting_place | 장소 리딩 | 인연의 장소 열람하기 |
| love-code | 사주 | 궁합을 표가 아니라 장면으로 겪어 보는 연애 시뮬레이션입니다. | /saju/love-simulation · love-code · openLoveSimulation | 연애 시뮬레이션 | LOVE CODE 열람하기 |
| premium-sibyl-dominator | 사주 | 다가올 흐름을 읽고 나의 선택을 준비하세요. | /saju/sibyl · /saju/sibyl/ · premium-sibyl-dominator | 연간 대비 리포트 | 시빌라 연간 대비 분석 시작하기 |
| sukuyo | 숙요점 | 달이 지나는 27수로 내 삶의 리듬을 확인해보세요. | /sukuyo/ | 무료 시작 | 무료로 숙요점 보기 |
| tarot-ijik | 타로 | 남을지 옮길지 고민될 때, 일에서 지키고 싶은 기준과 준비할 선택을 정리해 보세요. | /tarot-ijik.html · tarot-ijik | 커리어 전환 | 이직 카드 열기 |
| tarot-crystal-soul-reading | 타로 | 마음이 머무는 원석을 고르고, 다섯 장의 카드로 오늘의 감정과 선택을 돌아보세요. | /tarot/crystal-soul · /tarot/crystal-soul/ · tarot-crystal-soul-reading | 원석 리딩 | 원석 고르고 시작하기 |
| tarot-mindscan | 타로 | 상대의 속마음을 단정하기보다, 말과 행동 사이의 감정 흐름을 카드로 돌아보세요. | /tarot/mindscan · /tarot/mindscan/ · tarot-mindscan | 관계 간격 | 관계 간격 읽기 |
| tarot-numerology-reading | 타로 | 생년월일의 수와 다섯 장의 카드를 이어, 나의 성향과 선택 패턴을 돌아보세요. | /tarot/numerology/ · tarot-numerology-reading | 수비학 5카드 | 수비학 타로 5카드 열기 |
| tarot-prompt-maker | 타로 | 내 질문에 맞는 카드 배치를 고르고, 카드들이 이어 주는 이야기를 AI 상담으로 읽어보세요. | /tarot/prompt-maker · /tarot/prompt-maker/ · tarot-prompt-maker | AI 상담형 | AI 상담 시작하기 |
| daily-fortune-reading | 사주 | 사주·숙요점·베다점의 오늘 해석을 나란히 읽고, 하루를 돌아볼 단서를 찾아보세요. | /today/ | 이용 조건 확인 | 오늘의 운세 보기 |
| vedic | 베다점 | 인도 점성술의 시간 지도 위에 지금 자리를 찍어 보세요. | /vedic/ | 차트 무료 | 베다 차트 계산하기 |
| ziwei-ai-consultation | 자미두수 | 자미두수 열두 궁으로 성향과 시기를 읽고, 지금 고민의 선택 기준을 찾아보세요. | /ziwei-ai · gotoZiweiPremium · ziwei-ai-consultation | AI 해석 상담 | 자미두수 상담 열기 |
| ziwei | 자미두수 | 명반 열두 궁 가운데 재물과 직업의 자리를 먼저 열어보세요. | /ziwei/ | 무료 시작 | 무료로 명반 보기 |
| ziwei-basic | 자미두수 | 명궁과 신궁이 그리는 내 운명의 별자리 지도를 펼칩니다. | /ziwei/chart/ · cdHomeZiweiEntry · openZiweiModal | 명반 리딩 | 내 명반 펼치기 |
| animal-destiny-unlock | 사주 | 어려운 사주 대신, 나를 닮은 수호 동물 한 마리로 만나 보세요. | animal-destiny-unlock | 성향 분석 | 내 수호 동물 만나기 |
| dream-psycho-analysis | 꿈 상징 | 꿈에서 깬 뒤에도 남는 감정, 그 장면이 지금의 마음과 어떻게 닿아 있는지 돌아보세요. | dream-psycho-analysis · openPsychoDreamModal | 해몽 리포트형 | 해몽 리딩 열람하기 |
| flower-fc | 프리미엄 리포트 | 여든아홉 송이 가운데, 당신의 명식이 피워내는 단 한 송이. | flower-fc · openAstrologyFlowerStudio · openDestinyFlowerStudio · openJamidusuFlowerStudio · openSukuyoFlowerStudio | 꽃 아틀리에 | 운명의 꽃 보기 |
| sukuyo-compatibility-ai | 숙요점 | 가까워지고 싶은데 왜 자꾸 어긋날까요? 두 사람의 거리감과 조율할 지점을 살펴보세요. | gotoSukuyoPremium · sukuyo-compatibility-ai | AI 해석 상담 | 숙요 궁합 상담 열기 |
| luck-sync-diary | 사주 | 운세를 보고 끝내지 말고, 실제로 어땠는지 남겨 보세요. | luck-sync-diary · openLuckSyncDiary | 무료 기록 | 운기 다이어리 열기 |
| master-love-codex | 프리미엄 리포트 | 나의 끌림과 연애 패턴을 여러 장으로 나누어, 관계를 이해할 단서를 찾습니다. | master-love-codex | 연애 심층서 | 연애 해석서 열람하기 |
| master-love-codex-compat | 프리미엄 리포트 | 두 사람의 닮은 점과 다른 속도를 함께 읽고, 관계를 조율할 지점을 찾습니다. | master-love-codex-compat | 궁합 심층서 | 궁합 해석서 열람하기 |
| mbti-animal-compat | 심리 | 두 사람의 MBTI를 동물 토템으로 표현해, 닮은 점과 다른 반응을 가볍게 비교해 보세요. | mbti-animal-compat · openMbtiModal | 이용 조건 확인 | MBTI 동물 궁합 보기 |
| nakshatra-ai-consultation | 베다점 | 베다점의 달 별자리와 숙요의 관계 해석을 구분해, 나와 관계를 이해할 단서를 찾습니다. | nakshatra-ai-consultation | 27수 상담형 | 두 별 통합 상담 시작 |
| nakshatra-vvip-codex | 베다점 | 나크샤트라와 숙요의 해석을 구분해 읽고, 성향과 관계의 흐름을 깊게 살펴보세요. | nakshatra-vvip-codex | VVIP 코덱스 | 코덱스 열람하기 |
| ziwei-deep | 자미두수 심화 | 열두 궁을 하나씩 짚어 인생 전략을 결제 없이 펼칩니다. | navigateToZiweiChart | 12궁 전략 | 12궁 전략 열기 |
| neville-meditation | 명상 | 생각이 복잡한 날, 안내에 따라 감각과 상상에 집중하는 시간을 가져보세요. | neville-meditation · openNevilleMeditationPage | 실습형 | 명상 실습 열기 |
| new-year-ai-consultation | 신년운세 | 한 해의 기대와 걱정을 펼쳐 놓고, 준비할 일과 힘을 아낄 때를 살펴보세요. | new-year-ai-consultation | 세운 상담형 | 신년운세 받기 |
| animal-totem-basic | 토템 리딩 | 지금의 마음을 비추는 수호 동물을 만나, 오늘의 한 걸음을 정리합니다. | openAnimalTotemModal | 수호 동물 카드 | 수호 동물 만나기 |
| openGeomancyOracle | 오라클 | 점으로 만든 방패 차트를 펼치고, 질문을 둘러싼 조건과 흐름을 읽어보세요. | openGeomancyOracle | 흙점 도형 | 방패 차트 세우기 |
| openJuyukModal | 오라클 | 밀어붙일지 기다릴지 고민될 때, 주역의 괘가 보여주는 상황과 선택을 살펴보세요. | openJuyukModal | 주역 점법 | 거북점 보기 |
| openKemetModal | 오라클 | 열두 신의 카드 가운데 세 장, 당신 손으로 직접 고릅니다. | openKemetModal | 상징 리딩 | 세 신에게 묻기 |
| premium-naming-prompt | 작명 | 이름에 담고 싶은 뜻과 사주의 균형을 함께 살펴, 이름 후보를 비교해 보세요. | openNamingPromptModal · premium-naming-prompt | 전문가 작명 | 작명 시작하기 |
| olympus-fc | 오라클 | 당신의 별자리를 맡은 수호신이 건네는, 웃기지만 뼈 있는 신탁. | openOlympusOracleModal | 그리스 신탁 | 신전 입장하기 |
| royal-tea-oracle | 오라클 | 찻잎의 자리와 상징을 따라, 마음에 남은 질문을 다른 시선으로 바라보세요. | openRoyalTeaOracle | 찻잎 리딩 | 오늘의 잔 열기 |
| stonehenge-runes-triad | 오라클 | 지나온 길과 지금, 다가올 선택을 세 개의 룬으로 나누어 돌아보세요. | openRuneOracle | 룬 삼석 | 룬 세 개 열기 |
| saju-guardian-unlock | 사주 수호신 | 당신의 일주가 부르는 수호 가디언, 소환진 위에 나타납니다. | openSajuAnimalPage · openSajuGuardianPage | 수호 소환형 | 수호 가디언 소환하기 |
| sibyl-system | 시빌라 시스템 | 선택한 해의 흐름을 살펴보고, 나의 선택을 준비하세요. | openSibylModal | 연간 리포트 | 연간 흐름 살펴보기 |
| tarot-love-relationship | 타로 | 말과 행동 사이에서 헷갈리는 관계, 카드가 보여주는 흐름과 나의 선택을 살펴보세요. | openTarotLoveModal · tarot-love-relationship | 관계 리딩 | 관계 흐름 확인하기 |
| tarot-reunion-reading | 타로 | 멈춘 연락 앞에서 마음을 정리하고, 다가갈 때와 기다릴 때의 선택을 살펴보세요. | openTarotReunionModal · tarot-reunion-reading | 재회 흐름 | 재회 리딩 시작하기 |
| tarot-year-fortune | 타로 | 한 해를 열두 장의 카드로 나누어, 시기마다 돌아볼 질문을 찾아보세요. | openTarotYearFortuneModal · tarot-year-fortune | 연간 흐름 | 연간 리딩 시작하기 |
| yoga-guru-per-use | 요가 | 지금의 컨디션과 원하는 방향을 골라, 나에게 맞는 요가 순서를 살펴보세요. | openYogaGuru · yoga-guru-per-use | 가이드형 | 요가 가이드 열기 |
| rpt_aiPromptCard | 사주 | 내 사주 분위기를 담은 AI 이미지 프롬프트를 무료로 받아보세요. | rpt_aiPromptCard | 무료 프롬프트 | 무료로 프롬프트 받기 |
| rpt_dopamineCard | 사주 | 나는 새로운 자극을 쫓는 사람일까, 안정을 더 사랑하는 사람일까 확인해보세요. | rpt_dopamineCard | 무료 | 자극 지수 보기 |
| rpt_energyCoordCard | 사주 | 지금 쉬어 가고 싶은 곳은 어디인가요? 사주의 오행을 바탕으로 여행지의 분위기를 살펴보세요. | rpt_energyCoordCard | 여행 리딩 | 여행지 리딩 확인하기 |
| rpt_healthReportCard | 사주 | 사주에서 읽는 기질과 생활 리듬을 살펴보세요. 건강 상태를 진단하는 검사는 아닙니다. | rpt_healthReportCard | 건강 분석 | 헬스 리포트 확인하기 |
| rpt_hormone-vibe-section | 사주 | 내 매력이 강하게 끌어당기는 테토형인지, 부드럽게 스며드는 에겐형인지 확인해보세요. | rpt_hormone-vibe-section | 무료 | 확인하기 |
| rpt_lottoCard | 사주 | 사주 오행과 수리 상징으로 뽑은 오늘의 행운 번호를 받아보세요. | rpt_lottoCard | 무료 | 번호 뽑기 |
| rpt_quantumCard | 사주 | 복잡한 명식의 요소를 함께 살펴, 나의 강점과 선택 습관을 정리해 보세요. | rpt_quantumCard | 심화 분석 | 퀀텀 명리 열기 |
| rpt_sajuFourCutCard | 사주 | 내 사주 데이터를 인생네컷 감성으로 재해석한 네 컷을 만들어보세요. | rpt_sajuFourCutCard | 무료 | 네컷 만들기 |
| rpt_secretHouseEntryCard | 사주 | 내 일간으로 시작되는 선택형 사주 연애 리얼리티에 들어가 보세요. | rpt_secretHouseEntryCard | 연애 리얼리티 | 시크릿 하우스 입장하기 |
| rpt_skillTreeCard | 사주 | 내 사주를 RPG 캐릭터의 능력치로 시각화해 성장 경로를 찾아보세요. | rpt_skillTreeCard | RPG 분석 | 스킬 트리 펼쳐보기 |
| rpt_specialCharmCard | 사주 | 나의 매력이 드러나는 장면과 관계에서 보이는 패턴을 사주로 살펴보세요. | rpt_specialCharmCard | 매력 분석 | 매력 스탯 확인하기 |
| rpt_tTestCard | 사주 | 감정보다 이성이 먼저 반응하는 나의 논리 온도를 확인해보세요. | rpt_tTestCard | 무료 | 진단하기 |
| rpt_villainCard | 사주 | 유독 지치는 관계에서 내가 반복하는 반응과, 지켜야 할 경계를 돌아보세요. | rpt_villainCard | 관계 방어 | 빌런 유형 확인하기 |
| vedic-ai-consultation | 베다점 | 베다점의 출생 차트와 시기 흐름으로, 지금 집중할 삶의 주제를 살펴보세요. | vedic-ai-consultation | AI 해석 상담 | 베다점 상담 열기 |
| ziwei-deep-pdf | 자미두수 | 자미두수의 열두 궁을 차례로 읽으며, 나의 역할과 삶의 흐름을 정리해 보세요. | ziwei-deep-pdf | 심층 리포트 | 심층 리포트 열람하기 |

</details>

## 무료 운세와 한 화면에 모인 기능

정책 정본에 무료 기능 키 84개가 있다. 아래는 무료 홍보 목록에 실제로 노출되는 입구다. 사주 결과 하위 카드와 독립 페이지가 섞여 있어 각각을 별도 서비스로 더하지 않는다.

| 분류 | 이름 | 무료 정책 키 또는 시작 도구 | 실행 경로 |
| --- | --- | --- | --- |
| fun | 나의 뇌구조 | saju_brain_reading | /ggulggul/?action=cdOneStepFreeSajuEntry&section=destinyAnatomyCard |
| fun | 사주 네컷 | saju_fun_shared | /ggulggul/?action=cdOneStepFreeSajuEntry&section=sajuFourCutCard |
| fun | 도파민·집중력 | saju_fun_shared | /ggulggul/?action=cdOneStepFreeSajuEntry&section=dopamineCard |
| fun | 테토·에겐 바이브 | saju_fun_shared | /ggulggul/?action=cdOneStepFreeSajuEntry&section=hormone-vibe-section |
| fun | 극T 테스트 | saju_fun_shared | /ggulggul/?action=cdOneStepFreeSajuEntry&section=tTestCard |
| fun | 사주 로또 리추얼 | fun.quantumLotto.ritualReport | /ggulggul/?action=cdOneStepFreeSajuEntry&section=lottoCard |
| fun | AI 프롬프트 카드 | saju_fun_shared | /ggulggul/?action=cdOneStepFreeSajuEntry&section=aiPromptCard |
| fun | 인생 스킬 트리 | rpt_skillTreeCard | /ggulggul/?action=cdOneStepFreeSajuEntry&section=skillTreeCard |
| fun | 최애운명 | destiny-bias-analyze | /saju/destiny-bias/ |
| fun | 십이운성 동물점 | animal-destiny-unlock | /saju/animal-destiny/ |
| classic | 명식·12신살 | saju_natal_reading | /ggulggul/?action=cdOneStepFreeSajuEntry&section=sajuCard |
| classic | 절기 리듬 | saju_natal_reading | /ggulggul/?action=cdOneStepFreeSajuEntry&section=terms24Card |
| classic | 사주 궁합 | section_compat | /ggulggul/?action=cdOneStepFreeSajuEntry&section=compatCard |
| classic | 만세력 | manse | /manse/ |
| classic | 오늘의 운세 | daily-fortune-reading | /today/ |
| classic | 나의 일 스타일 | saju-career-style | /saju/career-style/ |
| more | 타로 | tarot | /ggulggul/?action=cdHomeTarotEntry |
| more | 자미두수 | ziwei | /ggulggul/?action=cdHomeZiweiEntry |
| more | 숙요점 | sukuyo | /ggulggul/?action=cdHomeSukuyoEntry |
| more | 베다점 | vedic | /ggulggul/?action=cdHomeVedicEntry |
| more | 점성술 | astrology | /ggulggul/?action=cdHomeAstroEntry |
| more | 휴먼 디자인 | human_design_reading | /human-design/ |
| more | 프롬프트 생성기 | fortune-prompt-hub-generate | /fortune/prompt-hub/ |

무료 프롬프트 허브에서는 당사주·구성학·육효를 포함해 16개 도구를 제공한다. 각 입력을 구조화한 상담용 프롬프트가 이 화면의 결과다. [프롬프트 허브](../../app/fortune/prompt-hub/page.tsx)

| 도구 ID | 도구 | 요청하는 답변 구성 |
| --- | --- | --- |
| comprehensive | 종합 프롬프트 | 질문의 핵심 정리 · 체계별 근거와 해석 (고른 체계마다 어떤 값에서 무엇을 읽었는지) · 체계 간 겹치는 신호와 어긋나는 신호 · 상담 기간에 따른 흐름과 주의할 구간 · 현실적인 선택지와 각각의 대가 · 오늘부터 할 수 있는 작은 실천 |
| basic | 기본 운세 | 기간의 전체 흐름 · 관심 영역별 신호 · 피하면 좋은 행동 · 가볍게 시도할 일 |
| saju | 사주/명리학 | 명식에서 먼저 볼 축 · 오행과 십성의 흐름 · 현재 질문과 맞닿은 지점 · 보완하면 좋은 태도 · 현실적인 선택 조언 |
| yukhyo | 육효 | 질문의 초점 · 본괘의 분위기 · 움직이는 효 · 변화 뒤의 흐름 · 결정 전 확인할 현실 조건 |
| dangsaju | 당사주 | 12성의 중심 흐름 · 시기별로 드러나는 결 · 현재 질문과 맞물린 자리 · 관계와 행동의 조언 |
| kusei | 구성기학 | 본명성과 기준 흐름 · 방위에서 살필 신호 · 시기 선택의 장단점 · 현실적인 조정 방법 |
| psych | 심리테스트 | 테스트 소개 · 문항 구성 · 채점 기준 · 결과 타입 · 타입별 조언 |
| tarot | 타로 | 질문에 어울리는 스프레드 · 카드별 상징 · 카드 사이의 이야기 · 지금 필요한 태도 · 현실적인 다음 행동 |
| astrology | 점성술 | 차트에서 먼저 볼 축 · 행성·하우스의 신호 · 질문과 연결되는 지점 · 시기별 가능성 · 현실적인 조언 |
| vedic | 베다점 | 베다 차트의 중심 · 나크샤트라와 다샤의 흐름 · 질문과 연결되는 가능성 · 조심할 판단 · 실천 조언 |
| ziwei | 자미두수 | 명반 12궁 전체의 짜임 · 별의 배치가 비추는 기질 · 중점적으로 볼 궁과 질문의 연결 · 강점과 보완점 · 현실적인 실행 방향 |
| sukuyo | 숙요점 | 나와 상대의 본명숙이 보여주는 기본 결 · 구요 관계에서 끌림과 피로가 생기는 지점 · 관계의 거리와 대화의 타이밍 · 이 관계를 지키기 위한 행동 |
| numerology | 수비학 | 핵심 숫자 · 반복되는 패턴 · 현재 질문과의 연결 · 강점과 과제 · 현실적인 조언 |
| dream | 꿈/상징 | 꿈의 핵심 장면 · 상징별 의미 · 감정의 흐름 · 최근 상황과의 연결 · 기록하거나 실천할 일 |
| horary | 호라리 | 질문의 성립 여부 · 시각과 장소 기준 · 주요 시그니피케이터 · 가능성과 장애물 · 결정 전 확인할 현실 조건 |
| meihua | 매화역수 | 질문의 씨앗 · 숫자와 징후의 의미 · 본괘와 변괘의 흐름 · 전환점 · 현실적인 실천 |

달빛 연화당의 명상·긍정 확언·108배는 하나의 공간 안에서 고른다. 운명의 꽃 아틀리에는 정적 홈의 꽃 스튜디오 액션으로 연다. 다이어리의 오늘 퀘스트와 운명의 나침반의 퀘스트는 서로 다른 화면이다. [연화당 메뉴](../../app/moonlit-lotus/_components/FeatureMenu.tsx) · [다이어리](../../app/diary/_components/DiaryDailyQuest.tsx) · [나침반](../../app/destiny-compass/_components/TodayQuest.tsx)

## 기록·재열람

꿀꿀운세의 기록 원장에서 현재 레코드 종류 28개를 읽었다. 영냥이 상담은 /yeongnyangi/library/에서 계정 소유 결과를 확인한다. 저장 모델이 같아도 두 브랜드의 보관함 소유 조건은 별개다.

| 기록 ID | 화면 이름 | 담당 캐릭터 | 대표 상품 키 | 진입 | 저장 결과 경로 접두사 | 컬렉션 또는 모델 | 형식 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| tea | 연이의 운명 찻집 | yeoni | fortune-tea-house-tarot-consultation | /fortune-tea-house/ | /fortune-tea-house/?resultId= | fortune_tea_house_results | 질문별 해석과 실천 조언 · 명식 또는 카드 |
| neo | 네오의 팩폭 전략실 | neo | neo-operation-room-consultation | /neo-operation-room/ | /neo-operation-room/result/?attemptId= | NeoOperationRoomConsultation | 상황 브리핑과 실행 작전 |
| fusion | 초융합 운세 | 미확인 | fusion-fortune-consultation | /fusion-fortune/ | /fusion-fortune/?cid= | FusionFortuneConsultation | 여섯 체계별 해석과 종합 리포트 |
| codex | 마스터 인연의 서 | 미확인 | master-love-codex | /master-love-codex/ | /master-love-codex/result/?sessionId= | MasterLoveCodexSession | 개인판 또는 궁합판 · 챕터별 인연 리포트 |
| new-year | 신년운세 상담 | 미확인 | new-year-ai-consultation | /new-year-ai-consultation/ | /new-year-ai-consultation/?sid= | NewYearAiConsultation | 신년 종합 해석과 시기별 조언 |
| karma | 운명의 업 리포트 | 미확인 | karma-destiny-ai-consultation | /karma-destiny-ai/ | /karma-destiny-ai/result/?sessionId= | KarmaDestinyAiConsultation | 근거별 해석과 챕터 리포트 |
| ziwei | 자미두수 상담 | 미확인 | ziwei-ai-consultation | /ziwei-ai/ | /ziwei-ai/?cid= | ZiweiAiConsultation | 미확인 |
| ziwei-deep | 자미두수 심층 리포트 | 미확인 | ziwei-deep-pdf | /ziwei-ai/ | 미확인 | ZiweiDeepReport | 미확인 |
| love-secret | 연애 비책 | 미확인 | love-secret-ai-consultation | /love-secret-ai/ | /love-secret-ai/result/?sessionId= | LoveSecretAiConsultation | 사주 근거와 질문별 연애 비책 |
| life-book | 인생의 책 | 미확인 | life-book-ai-consultation | /life-book-ai/ | /life-book-ai/result/?attemptId= | LifeBookAiConsultation | 사주 기반 인생 챕터 리포트 |
| sukuyo-compat | 숙요점 궁합 상담 | 미확인 | sukuyo-compatibility-ai-consultation | /sukuyo-compatibility-ai/ | /sukuyo-compatibility-ai/?cid= | SukuyoCompatibilityAiConsultation | 미확인 |
| saju-compat-premium | 사주 고급 궁합 | yeoni | saju-compat-premium | /saju/compatibility/premium/ | /saju/compatibility/premium/result/?sid= | SajuCompatPremiumConsultation | 합충·오행·이성 기질 카드와 네 장의 궁합 풀이 |
| vedic | 베다점 상담 | 미확인 | vedic-ai-consultation | /vedic-ai/ | /vedic-ai/result/?id= | VedicAiConsultation | 미확인 |
| astrology | 서양 점성술 상담 | 미확인 | astrology-ai-consultation | /astrology-ai/ | /astrology-ai/result/?id= | AstrologyAiConsultation | 미확인 |
| nakshatra | 나크샤트라 상담 | 미확인 | nakshatra-ai-consultation | /nakshatra/ai/ | 미확인 | NakshatraAiConsultation | 미확인 |
| compass | 운명의 나침반 | 미확인 | destiny-compass-deep-report | /destiny-compass/ | /destiny-compass/?reportId= | DestinyCompassReport | 미확인 |
| human-design | 휴먼디자인 리포트 | 미확인 | human-design-report | /human-design/ | /human-design/report/?reportId= | HumanDesignReport | 미확인 |
| human-design-chart | 휴먼디자인 차트 | 미확인 | 미확인 | /human-design/ | 미확인 | HumanDesignCalculation | 미확인 |
| human-design-reading | 휴먼디자인 해석 | 미확인 | 미확인 | /human-design/ | 미확인 | HumanDesignInterpretation | 미확인 |
| relationship | 그 사람의 바람기 테스트 | 미확인 | relationship-boundary-test | /relationship-boundary-test/ | 미확인 | RelationshipBoundaryTest | 미확인 |
| chat | 연이·네오 대화 상담 | 미확인 | fortune-chat-consultation | /fortune-chat/ | /fortune-chat/?session= | FortuneChatSession | 미확인 |
| chat-consultation | 연이·네오 상담실 | 미확인 | fortune-chat-consultation | /fortune-chat/ | /fortune-chat/?consultation= | yeongnyangi_requests | 미확인 |
| neo-education | 네오의 별빛 진로 지도 | neo | neo-education-career | /neo-education/ | /neo-education/?orderId= | neo_education_orders | 미확인 |
| yeoni-beauty | 연이의 아우라 사진관 | yeoni | yeoni-beauty-recipe | /yeoni-beauty/ | /yeoni-beauty/?orderId= | yeoni_beauty_deliveries | 미확인 |
| executions | 저장된 운세 | 미확인 | 미확인 | /ggulggul/ | 미확인 | ServiceExecutionTransaction | 미확인 |
| paid-results | 저장된 상담 결과 | 미확인 | 미확인 | /ggulggul/ | 미확인 | PaidExecutionRecord | 미확인 |
| saju-bundle | 라이트 사주 풀이 | 미확인 | saju_lifetime_bundle | /ggulggul/?action=cdOneStepFreeSajuEntry&section=summaryCard | 미확인 | content_entitlements | 미확인 |
| legacy-naming | 작명 상담 | 미확인 | premium-naming-prompt | /naming-ai/ | 미확인 | Payment | 미확인 |

## 서버 상품과 전달

금액은 현재 카탈로그의 원화 기준값이다. 실제 주문 금액은 요청 시 서버 판정을 따른다. 표의 허용 수단은 PASS 이용권, DIRECT_KRW 단건 결제, MOONLIGHT_STONE 월정석이다. 과거 원장의 입력 계약에는 당시의 설명을 그대로 표시한다. 전달 분류가 historical 또는 registry-only인 행은 기존 결과와 등록 정보를 추적하는 데 사용한다.

| 상품 키 | 상품명 | 기준 금액(원) | 수단 | 전달 분류 | 기존 입력 계약 | 생성·제공 코드 | 서버 복구 코드 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| neo-education-career | 네오의 별빛 진로 지도 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 미확인 | [worker/neo-education/generation.ts](../../worker/neo-education/generation.ts) | [worker/neo-education/work.js](../../worker/neo-education/work.js) |
| vedic-ai-consultation | 베다점 전문가 상담 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 생년월일·성별·달력 · 출생시간 또는미상 · 출생장소좌표·시간대 · 상담주제·자유질문(최대1500자) | [worker/routes/vedic-ai.js](../../worker/routes/vedic-ai.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| physiognomy-compatibility | 관상 궁합 분석 | 5,000 | PASS · DIRECT_KRW | deterministic | 내기본분석선행·상대사진이용동의 | [PhysiognomyUI.js](../../PhysiognomyUI.js) | 미확인 |
| physiognomy-pastlife-compatibility | 전생 관상 궁합 분석 | 5,000 | PASS · DIRECT_KRW | deterministic | 내전생결과선행·상대사진20MB이하·동의 | [PastLifeFaceUI.js](../../PastLifeFaceUI.js) | 미확인 |
| physiognomy-ogwan-mole-deep | 오관·점 정밀 분석 | 5,000 | PASS · DIRECT_KRW | deterministic | 새분석별도·점감지/사진품질조건 | [PhysiognomyUI.js](../../PhysiognomyUI.js) | 미확인 |
| tarot-year-fortune | 십이지신 천운 타로 | 5,000 | PASS · DIRECT_KRW | deterministic | 현재연도기준 · 생년월일/띠/사연입력없음 | [worker/routes/tarot.js](../../worker/routes/tarot.js) | 미확인 |
| tarot-love-relationship | 우리는 무슨 사이? 타로 리딩 | 5,000 | PASS · DIRECT_KRW | paid-narrative | 서버6카드순차공개 · 생년/사연입력없음 | [worker/lib/love-tarot-delivery.js](../../worker/lib/love-tarot-delivery.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| tarot-reunion-reading | 재회운 타로 리딩 | 5,000 | PASS · DIRECT_KRW | deterministic | 5카드순차공개 · 생년/사연입력없음 | [worker/routes/tarot.js](../../worker/routes/tarot.js) | 미확인 |
| tarot-myeongri-three-card | 명리학 타로 3장 스프레드 | 5,000 | PASS · DIRECT_KRW | historical | 8주제중선택 · 자동3장배치후순차공개;개인출생명식전체계산없음 | 미확인 | 미확인 |
| tarot-mindscan | 마인드 스캔 타로 리딩 | 5,000 | PASS · DIRECT_KRW | paid-narrative | 메인5장·보조5장 선택 · 상담 질문 필수 | [worker/lib/mindscan-delivery.js](../../worker/lib/mindscan-delivery.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| tarot-celestial-harmony | 셀레스티얼 하모니 타로 리딩 | 5,000 | PASS · DIRECT_KRW | route-delivery | 출생정보없음;11천체자리카드와통합카드 | [worker/lib/celestial-report-delivery.js](../../worker/lib/celestial-report-delivery.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| tarot-crystal-soul-reading | 크리스탈 소울 타로 리딩 | 5,000 | PASS · DIRECT_KRW | deterministic | 12원석중1선택·원석문지르기 · 생년월일·질문입력없음 | [worker/routes/tarot.js](../../worker/routes/tarot.js) | 미확인 |
| tarot-numerology-reading | 수비학 타로 리딩 | 5,000 | PASS · DIRECT_KRW | deterministic | 생년월일·주제·질문·분석 날짜; 이름 선택 | [worker/routes/tarot.js](../../worker/routes/tarot.js) | 미확인 |
| tarot-prompt-maker | 타로 오라클 상담 (1~4카드) | 5,000 | PASS · DIRECT_KRW | paid-narrative | 질문/분야/1~4장배열/카드/정역방향선택 · 생년입력없음 | [worker/lib/tarot-oracle-delivery.js](../../worker/lib/tarot-oracle-delivery.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| tarot-prompt-maker-standard | 타로 오라클 상담 (5~7카드) | 5,000 | PASS · DIRECT_KRW | paid-narrative | 질문/분야/5~7장배열/카드/정역선택 | [worker/lib/tarot-oracle-delivery.js](../../worker/lib/tarot-oracle-delivery.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| tarot-prompt-maker-deep | 타로 오라클 상담 (8~10카드) | 5,000 | PASS · DIRECT_KRW | paid-narrative | 질문/분야/8~10장배열/카드/정역선택 | [worker/lib/tarot-oracle-delivery.js](../../worker/lib/tarot-oracle-delivery.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| tarot-prompt-maker-master | 타로 오라클 상담 (11~14카드) | 5,000 | PASS · DIRECT_KRW | paid-narrative | 질문/분야/11~14장배열/카드/정역선택 | [worker/lib/tarot-oracle-delivery.js](../../worker/lib/tarot-oracle-delivery.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| maya-prompt-generator | 마야점 상담 프롬프트 생성 | 5,000 | PASS · DIRECT_KRW | deterministic | 달력날짜·9상담주제 · 이름/생년/질문선택입력;생년은선택날짜자동변경안함 | [src/lib/maya-prompt-generator.ts](../../src/lib/maya-prompt-generator.ts) | 미확인 |
| tarot-ijik | 이직 타로 리딩 | 5,000 | PASS · DIRECT_KRW | deterministic | 출생/이력서 입력 없음;7카드와 정역방향 | [worker/routes/tarot.js](../../worker/routes/tarot.js) | 미확인 |
| royal-tea-oracle | 영국 홍차점 리딩 | 3,000 | PASS · DIRECT_KRW | deterministic | 연애/일/돈/가족/선택 중 한 영역;질문문장/생년 입력 없음 | [royal-tea-oracle.html](../../royal-tea-oracle.html) | 미확인 |
| ifa-oracle | IFÀ 오라클 리딩 | 3,000 | PASS · DIRECT_KRW | deterministic | 총운/연애관계/재물사업/건강내면선택;본문입력없음 | [ifa_oracle_v2_full.html](../../ifa_oracle_v2_full.html) | 미확인 |
| neville-meditation | 네빌 명상 실습 | 5,000 | PASS · DIRECT_KRW | deterministic | 30분/60분선택 · 생년/사연입력없음 | [neville-meditation.html](../../neville-meditation.html) | 미확인 |
| cosmic-soul-meditation | 코스믹 소울 명상 | 5,000 | PASS · DIRECT_KRW | deterministic | 의도4가지 · 30분/60분선택 | [cosmic-soul-meditation.html](../../cosmic-soul-meditation.html) | 미확인 |
| dream-psycho-analysis | 정신분석 해몽 | 5,000 | PASS · DIRECT_KRW | paid-narrative | 꿈본문8~6000자 | [worker/routes/dream.js](../../worker/routes/dream.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| yoga-guru-per-use | 요가 구루 30분 코스 | 5,000 | PASS · DIRECT_KRW | paid-narrative | 현재몸마음상태글 · 30분/60분선택 | [worker/routes/yoga-guru.js](../../worker/routes/yoga-guru.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| fortune-tea-house-tarot-consultation | 운명 찻집 타로 상담 (3카드) | 5,000 | PASS · DIRECT_KRW | route-delivery | 상황과 질문; 출생정보 불필요 · 찻잔 주제 선택 또는 진입에서 기본찻잔 적용 · 배열 선택 후 로그인하여 카드 선택·확정 | [worker/routes/fortune-tea-house.js](../../worker/routes/fortune-tea-house.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| fortune-tea-house-tarot-five-consultation | 운명 찻집 타로 프리미엄 상담 (5카드) | 7,000 | PASS · DIRECT_KRW | route-delivery | 상황과 질문; 출생정보 불필요 · 찻잔 주제 선택 또는 진입에서 기본찻잔 적용 · 배열 선택 후 로그인하여 카드 선택·확정 | [worker/routes/fortune-tea-house.js](../../worker/routes/fortune-tea-house.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| fortune-tea-house-saju-consultation | 운명의 찻집 · 연이 사주 상담 | 10,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 본인 생년월일·양음력·윤달 · 출생시간 또는 미상 · 질문과 분야 · 선택 출생지·시간대·경도 | [worker/routes/fortune-tea-house.js](../../worker/routes/fortune-tea-house.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| fortune-tea-house-saju-joint-consultation | 연이·네오 공동 사주 상담 | 15,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 미확인 | [worker/routes/fortune-tea-house.js](../../worker/routes/fortune-tea-house.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| fortune-tea-house-saju-compatibility-consultation | 운명 찻집 사주 궁합 상담 | 10,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 두 사람 생년월일·양음력·윤달 · 각자 출생시간 또는 미상 · 관계·초점·현재상황 · 질문 미작성 시 관계 기반 자동 질문 | [worker/routes/fortune-tea-house.js](../../worker/routes/fortune-tea-house.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| fortune-tea-house-sukuyo-compatibility-consultation | 운명 찻집 숙요점 궁합 상담 | 10,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 두 사람 생년월일·양음력·윤달 · 출생시간 필드 없음 · 관계·초점·현재상황 · 질문 미작성 시 관계 기반 자동 질문 | [worker/routes/fortune-tea-house.js](../../worker/routes/fortune-tea-house.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| sukuyo-symbolic-comparison | 숙요 인연 레이더 | 5,000 | PASS · DIRECT_KRW | historical | 미확인 | 미확인 | 미확인 |
| sukuyo-extreme-t-relationship | 극T 관계 회로 확장 | 5,000 | PASS · DIRECT_KRW | deterministic | 기존 사주명식·오행·십성·조후 | [js/saju-engine-tarot-sukuyo-quantum.js](../../js/saju-engine-tarot-sukuyo-quantum.js) | 미확인 |
| sukuyo-relationship-encyclopedia | 숙요 인연 도감 | 5,000 | PASS · DIRECT_KRW | deterministic | 기본 숙요의 본명숙·해석 자료 | [js/saju-engine-tarot-sukuyo-quantum.js](../../js/saju-engine-tarot-sukuyo-quantum.js) | 미확인 |
| sukuyo-nature-deep-dive | 본성 심화 해석 | 5,000 | PASS · DIRECT_KRW | deterministic | 기본 숙요의 본명숙·해석 자료 | [js/saju-engine-tarot-sukuyo-quantum.js](../../js/saju-engine-tarot-sukuyo-quantum.js) | 미확인 |
| sukuyo-past-life-reading | 숙요 전생 인연 리딩 | 5,000 | PASS · DIRECT_KRW | deterministic | 기준 프로필 또는 직접 출생 정보 · 상대 이름·생년월일·달력·시간(미입력12:00) · 전체/연애/재회/결혼/짝사랑/친구/가족/동업/직장 9목적 | [js/saju-engine-tarot-sukuyo-quantum.js](../../js/saju-engine-tarot-sukuyo-quantum.js) | 미확인 |
| sukuyo-monthly-fortune | 월별 숙요 운세 확장 | 5,000 | PASS · DIRECT_KRW | registry-only | 미확인 | 미확인 | 미확인 |
| sukuyo-compatibility-ai | 숙요점 궁합 전문가 상담 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 두사람 생년월일 · 이름·성별·달력·시간 추가입력 · 시간미상선택 | [worker/routes/sukuyo-compatibility-ai.js](../../worker/routes/sukuyo-compatibility-ai.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| sukyo_yearly_fortune_unlock | 숙요점 1년운 전체 해석 잠금 해제 | 5,000 | PASS · DIRECT_KRW | deterministic | 저장 프로필 출생 정보 · 대상 연도1900~2100 | [worker/routes/sukuyo.js](../../worker/routes/sukuyo.js) | 미확인 |
| compat-astro-synastry | 점성술 셜럭 시나스트리 궁합 | 5,000 | PASS · DIRECT_KRW | deterministic | 본인기본출생차트 · 목록의인물선택 · 등록출생자료·시각불확실정오·좌표미상대표도시 | [js/saju-engine.js](../../js/saju-engine.js) | 미확인 |
| compat-astro-direct-synastry | 점성술 직접 입력 시나스트리 궁합 | 5,000 | PASS · DIRECT_KRW | deterministic | 본인기본출생차트 · 상대생년월일·시각·성별·도시;이름선택 · 시각미입력정오기본값 | [js/saju-engine.js](../../js/saju-engine.js) | 미확인 |
| compat-ziwei-compatibility | 자미두수 궁합 분석 | 5,000 | PASS · DIRECT_KRW | deterministic | 본인명반 · 상대양력생년월일·시각·성별·도시 | [js/saju-engine.js](../../js/saju-engine.js) | 미확인 |
| compat-saju-compatibility | 사주 궁합 분석 | 5,000 | PASS · DIRECT_KRW | paid-narrative | 본인사주 · 상대이름·생년월일·양력/음력/윤달·시각 · 연애결혼/사업동업/친구동료유형 | [worker/routes/saju-compat-basic.js](../../worker/routes/saju-compat-basic.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| compat-sukuyo-compatibility | 숙요점 궁합 분석 | 5,000 | PASS · DIRECT_KRW | deterministic | 본인 숙요 정보 · 상대 생년월일·양력/음력·시각·성별 | [js/saju-engine-tarot-sukuyo-quantum.js](../../js/saju-engine-tarot-sukuyo-quantum.js) | 미확인 |
| vedic-compatibility-per-use | 베다점 궁합 분석 | 5,000 | PASS · DIRECT_KRW | deterministic | 나의 베다 출생차트 · 상대 이름·성별·생년월일·시각·좌표·시간대 | [vedic-astrology.html](../../vedic-astrology.html) | 미확인 |
| nakshatra-compat | 나크샤트라 동서 통합 궁합 | 5,000 | PASS · DIRECT_KRW | deterministic | 두 사람 생년월일·시각 또는 미상·성별선택·출생도시 · 저장된 내 프로필 활용 | [worker/routes/nakshatra.js](../../worker/routes/nakshatra.js) | 미확인 |
| nakshatra-ai-consultation | 나크샤트라 결정판 전문가 심화 상담 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 저장된 출생프로필 · 질문 선택 | [worker/routes/nakshatra-ai.js](../../worker/routes/nakshatra-ai.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| nakshatra-muhurta | 나크샤트라 택일(무후르타) | 5,000 | PASS · DIRECT_KRW | deterministic | 저장된 출생프로필 · 목적·조회시작일 | [worker/routes/nakshatra-premium.js](../../worker/routes/nakshatra-premium.js) | 미확인 |
| nakshatra-vvip-codex | 나크샤트라 결정판 VVIP 통합서 | 5,000 | PASS · DIRECT_KRW | deterministic | 저장된 출생프로필 | [worker/routes/nakshatra-premium.js](../../worker/routes/nakshatra-premium.js) | 미확인 |
| human-design-chart | 휴먼 디자인 바디그래프 | 10,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | historical | 미확인 | 미확인 | 미확인 |
| human-design-report | 휴먼 디자인 프리미엄 리포트 | 5,000 | PASS · DIRECT_KRW | route-delivery | 무료 바디그래프 계산 · 출생일/시각/시간대/달력 입력 재사용 | [worker/routes/human-design-report.js](../../worker/routes/human-design-report.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| destiny-compass-crossroads | 운명의 갈림길 기운 비교 | 5,000 | PASS · DIRECT_KRW | deterministic | 생년 정보·고민으로 기본 지도 준비 · 두 선택지 각40자 | [app/destiny-compass/_components/Crossroads.tsx](../../app/destiny-compass/_components/Crossroads.tsx) | 미확인 |
| destiny-compass-life-voyage | 삶의 항로 안내 | 5,000 | PASS · DIRECT_KRW | deterministic | 생년 정보·고민으로 기본 지도 준비 · 추가 입력 없음 | [app/destiny-compass/_components/LifeVoyage.tsx](../../app/destiny-compass/_components/LifeVoyage.tsx) | 미확인 |
| destiny-compass-future-sim | 미래 시뮬레이션 안내 | 5,000 | PASS · DIRECT_KRW | deterministic | 생년 정보·고민으로 기본 지도 준비 · 추가 입력 없음 | [app/destiny-compass/_components/FutureSim.tsx](../../app/destiny-compass/_components/FutureSim.tsx) | 미확인 |
| destiny-compass-deep-report | 운명의 지도 심층 리포트 | 5,000 | PASS · DIRECT_KRW | route-delivery | 생년 정보·시간 선택·80자 고민 | [worker/routes/destiny-compass-ai.js](../../worker/routes/destiny-compass-ai.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| pet-saju-ai-consultation | 반려동물 사주 AI 심층 리포트 | 5,000 | PASS · DIRECT_KRW | paid-narrative | 종·품종·이름·생일·시간선택·성별·활동·환경·동거동물·성격 | [worker/routes/pet-saju-ai.js](../../worker/routes/pet-saju-ai.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| pet-compatibility-ai | 반려동물 궁합 분석 | 5,000 | PASS · DIRECT_KRW | paid-narrative | 등록된두동물선택 | [worker/routes/pet-saju-ai.js](../../worker/routes/pet-saju-ai.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| openJuyukModal | 주역 거북점 리딩 | 3,000 | PASS · DIRECT_KRW | deterministic | 미확인 | [js/iching-engine.js](../../js/iching-engine.js) | 미확인 |
| openKemetModal | 이집트 신탁 리딩 | 3,000 | PASS · DIRECT_KRW | deterministic | 질문 입력·열두 신 중 세 장 직접 선택 | [js/oracle-kcg.js](../../js/oracle-kcg.js) | 미확인 |
| openGeomancyOracle | 지오맨시 오라클 리딩 | 5,000 | PASS · DIRECT_KRW | paid-narrative | 로그인·질문2자이상;서버앞500자사용 | [worker/routes/oracle.js](../../worker/routes/oracle.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| love-code | 러브 코드 1회 이용 | 5,000 | PASS · DIRECT_KRW | deterministic | 내 출생프로필 필요 · 캐릭터직접선택 또는 상대 생년월일·달력·성별·시각 | [app/saju/love-simulation/_components/LoveSimulationEngine.tsx](../../app/saju/love-simulation/_components/LoveSimulationEngine.tsx) | 미확인 |
| turtleIChing | 주역 거북점 리딩 | 3,000 | PASS · DIRECT_KRW | registry-only | 미확인 | 미확인 | 미확인 |
| egyptOracle | 이집트 신탁 리딩 | 3,000 | PASS · DIRECT_KRW | registry-only | 미확인 | 미확인 | 미확인 |
| egyptian_oracle_ai_prompt | 이집트 신탁 AI 질문 프롬프트 생성 | 5,000 | PASS · DIRECT_KRW | registry-only | 미확인 | 미확인 | 미확인 |
| geomancy | 지오맨시 오라클 리딩 | 5,000 | PASS · DIRECT_KRW | paid-narrative | 미확인 | [worker/routes/oracle.js](../../worker/routes/oracle.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| stonehengeRunes | 스톤헨지 룬 리딩 | 3,000 | PASS · DIRECT_KRW | registry-only | 미확인 | 미확인 | 미확인 |
| stonehenge-runes-single | 스톤헨지 룬 1-룬 리딩 | 3,000 | PASS · DIRECT_KRW | deterministic | 1룬배열선택;질문·생년입력없음 | [StonehengeRune.jsx](../../StonehengeRune.jsx) | 미확인 |
| stonehenge-runes-triad | 스톤헨지 룬 3-룬 리딩 | 3,000 | PASS · DIRECT_KRW | deterministic | 3룬배열선택;질문·생년입력없음 | [StonehengeRune.jsx](../../StonehengeRune.jsx) | 미확인 |
| stonehenge-runes-deep | 스톤헨지 룬 5-룬 리딩 | 3,000 | PASS · DIRECT_KRW | deterministic | 5룬배열선택;질문·생년입력없음 | [StonehengeRune.jsx](../../StonehengeRune.jsx) | 미확인 |
| stonehenge-runes-yearly | 스톤헨지 룬 12-룬 리딩 | 3,000 | PASS · DIRECT_KRW | deterministic | 12룬배열선택;생년·특정연도입력없음 | [StonehengeRune.jsx](../../StonehengeRune.jsx) | 미확인 |
| stonehenge-runes-ai-prompt | 스톤헨지 룬 AI 질문문 생성 | 5,000 | PASS · DIRECT_KRW | registry-only | 미확인 | 미확인 | 미확인 |
| animal-totem-basic | 애니멀 토템 리딩 | 5,000 | PASS · DIRECT_KRW | paid-narrative | 질문300자또는건너뛰기 · 로그인·선택모드 | [worker/routes/animal-totem.js](../../worker/routes/animal-totem.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| animal-totem-deep | 애니멀 토템 심화 리딩 | 5,000 | PASS · DIRECT_KRW | paid-narrative | 질문300자또는건너뛰기 · 로그인·선택모드 | [worker/routes/animal-totem.js](../../worker/routes/animal-totem.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| animal-destiny-unlock | 십이운성 동물점 해금 | 7,000 | DIRECT_KRW | deterministic | 생년월일·양력/음력·윤달 · 출생시간선택;시간미상시시주제한 · 상대비교는상대정보별도입력 | [app/saju/animal-destiny/components/AnimalDestinyPage.tsx](../../app/saju/animal-destiny/components/AnimalDestinyPage.tsx) | 미확인 |
| saju-guardian-unlock | 사주 가디언 소환진 해금 | 3,000 | PASS · DIRECT_KRW | deterministic | 양력생년월일·시간선택 · 이미지는저장프로필과해당생일해금필요 | [app/saju-guardian/SajuGuardianClient.tsx](../../app/saju-guardian/SajuGuardianClient.tsx) | 미확인 |
| daily-fortune-reading | 오늘의 운세 티저 해석 | 3,000 | PASS · DIRECT_KRW | deterministic | 미확인 | [app/today/TodayHubClient.tsx](../../app/today/TodayHubClient.tsx) | 미확인 |
| fortune-prompt-hub-generate | 운세 프롬프트 1회 생성 | 3,000 | PASS · DIRECT_KRW | deterministic | 미확인 | [app/fortune/prompt-hub/PromptHubClient.tsx](../../app/fortune/prompt-hub/PromptHubClient.tsx) | 미확인 |
| dream-prompt-generator | 꿈해몽 티저 해석 | 3,000 | PASS · DIRECT_KRW | deterministic | 미확인 | [js/dream-ledger.js](../../js/dream-ledger.js) | 미확인 |
| psychotest-reading | 심리테스트 티저 해석 | 3,000 | PASS · DIRECT_KRW | historical | 미확인 | 미확인 | 미확인 |
| mbti-animal-compat | MBTI 동물 궁합 티저 해석 | 3,000 | PASS · DIRECT_KRW | deterministic | 미확인 | [js/astral-soul.js](../../js/astral-soul.js) | 미확인 |
| nakshatra-basic-reading | 나크샤트라 티저 해석 | 3,000 | PASS · DIRECT_KRW | deterministic | 미확인 | [app/nakshatra/NakshatraFormClient.tsx](../../app/nakshatra/NakshatraFormClient.tsx) | 미확인 |
| destiny-bias-analyze | 최애운명 케미 분석 | 5,000 | PASS · DIRECT_KRW | deterministic | 미확인 | [app/saju/destiny-bias/DestinyBiasClient.tsx](../../app/saju/destiny-bias/DestinyBiasClient.tsx) | 미확인 |
| destiny_meeting_place | 사주로 보는 인연의 장소 1회 분석 | 5,000 | PASS · DIRECT_KRW | deterministic | 생년월일/달력구분/윤달;시간선택 · 이름/성별선택 | [app/saju/destiny-meeting-place/components/DestinyMeetingPlacePage.tsx](../../app/saju/destiny-meeting-place/components/DestinyMeetingPlacePage.tsx) | 미확인 |
| premiumTarot | 프리미엄 타로 리딩 | 10,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | registry-only | 미확인 | 미확인 | 미확인 |
| palm-reading-general | 손금 정밀 판독 + 심층 해석 | 5,000 | PASS · DIRECT_KRW | route-delivery | 사진최소한손·주로쓰는손;양손선택 · 분석목적general고정 | [worker/routes/palm.js](../../worker/routes/palm.js) | 미확인 |
| palm-reading-ai-consult | 손금 전문가 상담 생성 | 10,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | historical | 미확인 | 미확인 | 미확인 |
| life-book-ai-consultation | 인생의 책 전문가 상담 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 생년월일, 양력/음력, 성별, 출생 시간 또는 모름 · 강조할 영역; 성별 비공개 선택 가능 | [worker/routes/life-book-ai.js](../../worker/routes/life-book-ai.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| life-fortune-ai-consultation | 인생 총운 전문가 상담 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 생년월일, 양력/음력, 성별, 출생 시간 또는 모름 · 대운 계산을 위한 성별 선택 | [worker/routes/life-book-ai.js](../../worker/routes/life-book-ai.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| astrology-ai-consultation | 점성술 전문가 상담 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 성별·생년월일·시간또는미상 · 출생도시·좌표·시간대 · 상담주제와질문2~1200자 | [worker/routes/astrology-ai.js](../../worker/routes/astrology-ai.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| neo-operation-room-consultation | 네오의 팩폭 작전실 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 질문·주제·4체계중1개·팩폭강도 · 생년월일·성별·출생시간또는미상 · 베다·서양점성술 시간대 · 연애재회주제: 선택상대정보 | [worker/routes/neo-operation-room.js](../../worker/routes/neo-operation-room.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| heukwol-warning-consultation | 흑월의 경고 | 50,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 미확인 | [worker/routes/heukwol.js](../../worker/routes/heukwol.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| yeoni-beauty-recipe | 연이의 아우라 사진관 | 10,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | deterministic | 미확인 | [worker/yeoni-beauty/aura.js](../../worker/yeoni-beauty/aura.js) | 미확인 |
| neo-email-consultation | 네오에게 물어봐 · 질문 1개 | 30,000 | DIRECT_KRW | human-reviewed-email | 미확인 | [worker/neo-consultation/service.js](../../worker/neo-consultation/service.js) | [worker/neo-consultation/tasks.js](../../worker/neo-consultation/tasks.js) |
| saju_ai_question_prompt | 사주 전문가 상담 결과 생성 | 5,000 | PASS · DIRECT_KRW | section-checkpoint | 이미 계산한명식 · 질문5~1000자·주제 · 원문정보제외·기억시기선택 | [worker/routes/fortune.js](../../worker/routes/fortune.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| ziwei_ai_prompt_generator | 자미두수 AI 질문 프롬프트 생성 | 5,000 | PASS · DIRECT_KRW | paid-narrative | 기존명반·14상담주제 · 5~1000자 질문 | [worker/lib/feature-question-delivery.js](../../worker/lib/feature-question-delivery.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| astrology_ai_prompt_generator | 점성술 AI 질문 프롬프트 생성 | 5,000 | PASS · DIRECT_KRW | paid-narrative | 기본점성술결과 · 질문5~1000자 · 로그인및기존결제확인 | [worker/lib/feature-question-delivery.js](../../worker/lib/feature-question-delivery.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| vedic_ai_prompt_generator | 베다 점성술 AI 질문 프롬프트 생성 | 5,000 | PASS · DIRECT_KRW | paid-narrative | 기본 베다 출생 차트 · 5~1000자 질문 · 궁합 질문에는 계산된 상대 궁합 결과 | [worker/lib/feature-question-delivery.js](../../worker/lib/feature-question-delivery.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| sukuyo_ai_prompt_generator | 숙요점 전문가 상담 | 5,000 | PASS · DIRECT_KRW | paid-narrative | 기본 숙요 결과 · 질문5~1000자 · 궁합 질문은 계산된 상대 궁합 결과 | [worker/lib/feature-question-delivery.js](../../worker/lib/feature-question-delivery.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| vedic_prashna_prompt | 프라슈나 프롬프트 | 5,000 | PASS · DIRECT_KRW | deterministic | 12~600자 하나의 질문 · 현재위치/직접좌표 · 생성버튼 서버시각자동기록 | [worker/routes/fortune.js](../../worker/routes/fortune.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| vedic_basic_reading | 베다 점성술 기본 해석 해금 | 5,000 | PASS · DIRECT_KRW | deterministic | 이름·성별·생년월일·출생시각 · 출생지 위경도·시간대 | [vedic-astrology.html](../../vedic-astrology.html) | 미확인 |
| astro_career_talent_deep | 점성술 커리어·재능 정밀 분석 | 5,000 | PASS · DIRECT_KRW | deterministic | 본인생년월일·출생시간·지역·시간대 · 시각미상하우스정밀해석제한 | [js/saju-engine.js](../../js/saju-engine.js) | 미확인 |
| astro_talent_attraction_deep | 점성술 재능과 끌림 심화 분석 | 5,000 | PASS · DIRECT_KRW | deterministic | 본인생년월일·출생시간·지역·시간대 | [js/saju-engine.js](../../js/saju-engine.js) | 미확인 |
| astro_relationship_deep | 점성술 관계·끌림 심화 분석 | 5,000 | PASS · DIRECT_KRW | deterministic | 본인생년월일·출생시간·지역·시간대 | [js/saju-engine.js](../../js/saju-engine.js) | 미확인 |
| astro_growth_shadow_deep | 점성술 과제와 변화 심화 리딩 | 5,000 | PASS · DIRECT_KRW | deterministic | 본인생년월일·출생시간·지역·시간대 · 시각미상하우스정밀해석제한 | [js/saju-engine.js](../../js/saju-engine.js) | 미확인 |
| astro_basic_deep_pack | 점성술 기본 차트 심층 패키지 | 5,000 | PASS · DIRECT_KRW | registry-only | 본인생년월일·출생시간·지역·시간대 · 시간미상정오차트·하우스축제외 | 미확인 | 미확인 |
| astro_stellar_career_room | 점성술 봉인된 별의 방 일과 역할 | 5,000 | PASS · DIRECT_KRW | deterministic | 본인생년월일·출생시간·지역·시간대 · 하우스와축은입력시각·지역에영향받음 | [js/saju-engine.js](../../js/saju-engine.js) | 미확인 |
| astro_stellar_talent_room | 점성술 봉인된 별의 방 재능과 끌림 | 5,000 | PASS · DIRECT_KRW | deterministic | 본인생년월일·출생시간·지역·시간대 | [js/saju-engine.js](../../js/saju-engine.js) | 미확인 |
| astro_stellar_relationship_room | 점성술 봉인된 별의 방 관계의 문 | 5,000 | PASS · DIRECT_KRW | deterministic | 본인생년월일·출생시간·지역·시간대 · 하우스와축은입력시각·지역에영향받음 | [js/saju-engine.js](../../js/saju-engine.js) | 미확인 |
| astro_stellar_growth_room | 점성술 봉인된 별의 방 과제와 변화 | 5,000 | PASS · DIRECT_KRW | deterministic | 본인생년월일·출생시간·지역·시간대 · 하우스와축은입력시각·지역에영향받음 | [js/saju-engine.js](../../js/saju-engine.js) | 미확인 |
| astro_monthly_transit | 점성술 월간 트랜짓 운세 | 5,000 | PASS · DIRECT_KRW | registry-only | 미확인 | 미확인 | 미확인 |
| astro_yearly_transit | 점성술 앞으로 12개월 흐름 | 5,000 | PASS · DIRECT_KRW | deterministic | 본인생년월일·출생시간·지역 · 조회시점의현재날짜와기기시간대 | [js/saju-engine.js](../../js/saju-engine.js) | 미확인 |
| new-year-ai-consultation | 신년운세 전문가 상담 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 닉네임·성별·생일·시간선택·양음력 · 대상연도·집중주제 · 질문최대1000;직접주제2자필수 | [worker/routes/new-year-ai.js](../../worker/routes/new-year-ai.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| love-secret-ai-consultation | 연애 비책 전문가 상담 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 관계 상태와 관심 주제 · 본인 출생 정보·성별·달력·시간 또는 모름 · 궁금한 질문 · 상대 정보는 선택 | [worker/routes/love-secret-ai.js](../../worker/routes/love-secret-ai.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| saju-compat-premium | 사주 고급 궁합 | 10,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 미확인 | [worker/routes/saju-compat-premium.js](../../worker/routes/saju-compat-premium.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| saju-compat-light | 사주 라이트 궁합 | 3,000 | PASS · DIRECT_KRW | deterministic | 미확인 | [js/saju-engine.js](../../js/saju-engine.js) | 미확인 |
| relationship-boundary-test | 그 사람의 바람끼 테스트 1회 | 5,000 | PASS · DIRECT_KRW | route-delivery | 대상 성별·생년월일·달력·시각;시각미상 가능 | [worker/routes/relationship-boundary-test.js](../../worker/routes/relationship-boundary-test.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| master-love-codex | 마스터 인연의 서 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 본인 출생 정보 · 생년월일·성별·달력 기준·시간 또는 시간 모름 | [worker/routes/master-love-codex.js](../../worker/routes/master-love-codex.js) | [worker/lib/master-love-codex-recovery-task.js](../../worker/lib/master-love-codex-recovery-task.js) |
| master-love-codex-compat | 마스터 인연의 서 · 궁합 | 50,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 본인과 상대 출생 정보 · 생년월일·성별·달력 기준·시간 또는 시간 모름 | [worker/routes/master-love-codex.js](../../worker/routes/master-love-codex.js) | [worker/lib/master-love-codex-recovery-task.js](../../worker/lib/master-love-codex-recovery-task.js) |
| ziwei-ai-consultation | 자미두수 전문가 상담 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 이름·성별·생년월일·양음력·윤달 · 출생시간 또는 미상·상담주제·최대1200자 질문 | [worker/routes/ziwei-ai.js](../../worker/routes/ziwei-ai.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| ziwei-island-palace-consult | 운명의 섬 12궁 심층 상담 | 10,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | historical | 12궁중한궁선택 · 생년월일·성별·양음력윤달·시간또는미상 · 선택질문400자 | 미확인 | 미확인 |
| ziwei-island-deep-report | 운명의 섬 12궁 심층 리포트 해금 | 5,000 | PASS · DIRECT_KRW | historical | 저장된내프로필 출생정보·성별·양음력윤달·시간또는미상 | 미확인 | 미확인 |
| ziwei-deep-pdf | 심화 자미두수 PDF 심층 리포트 생성 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | section-checkpoint | 이름·성별·생년월일·양음력·윤달 · 시각 또는 미상 · 8관심분야·선택질문;직접질문은필수 | [worker/routes/ziwei-deep-report.js](../../worker/routes/ziwei-deep-report.js) | [worker/lib/ziwei-deep-report-recovery-task.js](../../worker/lib/ziwei-deep-report-recovery-task.js) |
| karma-destiny-ai-consultation | 운명의 업 전문가 상담 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 생년/성별/양음력/출생시각또는모름 · 출생지/시간대/주제;직접질문시본문필수 | [worker/routes/karma-destiny-ai.js](../../worker/routes/karma-destiny-ai.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| fortune-chat-consultation | 연이 운명 상담 1회 | 5,000 | PASS · DIRECT_KRW | route-delivery | birthDate and solar/lunar required by shared legacy form including tarot · birth time and gender optional · one category among saju/ziwei/sukuyo/vedic/astrology/tarot · question or topic | [worker/routes/fortune-chat.js](../../worker/routes/fortune-chat.js) | [worker/lib/paid-narrative-recovery-task.js](../../worker/lib/paid-narrative-recovery-task.js) |
| fortune-chat-question-mackerel | 연이·네오 질문 상담 · 고등어 | 10,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 미확인 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| fortune-chat-question-salmon | 연이·네오 질문 상담 · 연어 | 15,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 미확인 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| fortune-chat-question-flounder | 연이·네오 질문 상담 · 광어 | 20,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 미확인 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| fortune-chat-question-tuna | 연이·네오 질문 상담 · 참치 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 미확인 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| fusion-fortune-consultation | 초융합 운세 상담 1회 | 50,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | section-checkpoint | 생년월일·정확한 생시·출생지·양음력 · 상담 주제 선택 · 고민·질문·성별·별칭 선택 입력 | [worker/routes/fusion-fortune.js](../../worker/routes/fusion-fortune.js) | [worker/lib/fusion-fortune-recovery-task.js](../../worker/lib/fusion-fortune-recovery-task.js) |
| premium-sibyl-dominator | 시빌라 연간 대비 리포트 | 20,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | deterministic | 저장한 내프로필 출생정보;서버출생해금확인 | [worker/routes/sibyl.js](../../worker/routes/sibyl.js) | 미확인 |
| ziwei_decade_luck | 자미두수 대한 흐름 해금 | 5,000 | PASS · DIRECT_KRW | deterministic | 기존 본인 자미두수 명반·출생정보 | [worker/lib/saju-section/paid-ziwei.src.js](../../worker/lib/saju-section/paid-ziwei.src.js) | 미확인 |
| ziwei_love_deep | 자미두수 부부궁 심화 상담 해금 | 5,000 | PASS · DIRECT_KRW | deterministic | 기존 본인 자미두수 명반·출생정보 | [worker/lib/saju-section/paid-ziwei.src.js](../../worker/lib/saju-section/paid-ziwei.src.js) | 미확인 |
| ziwei_twelve_palaces | 자미두수 12궁 정밀 해설 해금 | 5,000 | PASS · DIRECT_KRW | deterministic | 기존 자미두수 명반 | [worker/lib/saju-section/paid-ziwei.src.js](../../worker/lib/saju-section/paid-ziwei.src.js) | 미확인 |
| ziwei_symbolic_layer | 자미두수 상징 보조층 해금 | 5,000 | PASS · DIRECT_KRW | deterministic | 기존 본인명반 | [worker/lib/saju-section/paid-ziwei.src.js](../../worker/lib/saju-section/paid-ziwei.src.js) | 미확인 |
| ziwei_life_yearly_flow | 자미두수 생애 총론과 연간 흐름 해금 | 5,000 | PASS · DIRECT_KRW | deterministic | 기존 본인 자미두수 명반·출생정보 | [js/saju-engine.js](../../js/saju-engine.js) | 미확인 |
| premium-fpti-report | FPTI 프리미엄 리포트 생성 | 5,000 | PASS · DIRECT_KRW | deterministic | 출생정보로 기본분석;심층구매·보유조회는 저장프로필 필요 | [worker/routes/fpti.js](../../worker/routes/fpti.js) | 미확인 |
| tetogen_deep_report | 테토 에겐 상세 리포트 해금 | 5,000 | DIRECT_KRW | deterministic | 기존사주자료;새질문없음 | [js/entertain-engine.js](../../js/entertain-engine.js) | 미확인 |
| premium-naming-prompt | 사주 맞춤 작명 프롬프트 생성 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | route-delivery | 출생일·성별·달력·성씨 필수;시각미상 가능 · 이름길이·원하는/피할글자·후보·돌림자·가족조화 · 한자사용·성씨한자선택·이름1~2자일때 계산형 | [worker/routes/naming-prompt.js](../../worker/routes/naming-prompt.js) | [worker/lib/consultation-recovery-task.js](../../worker/lib/consultation-recovery-task.js) |
| premium-sukuyo-compat-extra | 숙요점 정밀 궁합 확장 분석 | 5,000 | PASS · DIRECT_KRW | deterministic | 본인 숙요 정보 · 상대 생년월일·양력/음력·시각·성별 · 기본 궁합 결과 | [js/saju-engine-tarot-sukuyo-quantum.js](../../js/saju-engine-tarot-sukuyo-quantum.js) | 미확인 |
| profile-card-manage | 프로필 카드 추가/수정/삭제 | 1,000 | PASS · DIRECT_KRW | historical | 미확인 | 미확인 | 미확인 |
| rpt_specialCharmCard | 나의 매력 클래스 영구 해금 | 1,000 | DIRECT_KRW | deterministic | 미확인 | [worker/lib/saju-section/paid-charm.src.js](../../worker/lib/saju-section/paid-charm.src.js) | 미확인 |
| rpt_quantumCard | 퀀텀 명리 엔진 영구 해금 | 10,000 | DIRECT_KRW | deterministic | 미확인 | [worker/lib/saju-section/paid-quantum.src.js](../../worker/lib/saju-section/paid-quantum.src.js) | 미확인 |
| rpt_healthReportCard | 명리 헬스 리포트 영구 해금 | 5,000 | DIRECT_KRW | deterministic | 기존 사주 입력과 계산 결과 | [worker/lib/saju-section/paid-health.src.js](../../worker/lib/saju-section/paid-health.src.js) | 미확인 |
| rpt_skillTreeCard | 인생 스킬 트리 영구 해금 | 1,000 | DIRECT_KRW | deterministic | 기존사주 생년월일시 계산결과 | [worker/lib/saju-section/paid-skill.src.js](../../worker/lib/saju-section/paid-skill.src.js) | 미확인 |
| rpt_energyCoordCard | 사주로 보는 여행지 영구 해금 | 7,000 | DIRECT_KRW | deterministic | 미확인 | [worker/lib/saju-section/paid-energy.src.js](../../worker/lib/saju-section/paid-energy.src.js) | 미확인 |
| rpt_villainCard | 빌런 블랙리스트 영구 해금 | 5,000 | DIRECT_KRW | deterministic | 미확인 | [worker/lib/saju-section/paid-villain.src.js](../../worker/lib/saju-section/paid-villain.src.js) | 미확인 |
| rpt_secretHouseEntryCard | 시크릿 하우스 영구 해금 | 5,000 | DIRECT_KRW | deterministic | 사주 일간 자동연동,없으면 직접선택 · 일지 추가정보조건부 | [js/core/saju/reportDashboard.js](../../js/core/saju/reportDashboard.js) | 미확인 |
| fun.quantumLotto.ritualReport | 달빛 럭키 리추얼 리포트 1회 | 1,000 | DIRECT_KRW | deterministic | 현재사주와 기본5게임;첫게임6번호해석 | [js/saju-engine-tarot-sukuyo-quantum.js](../../js/saju-engine-tarot-sukuyo-quantum.js) | 미확인 |
| yeongnyangi-saju-mackerel | 영냥이 사주 고등어 | 10,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 질문 상담: 질문, 주제, 대상, 기간 범위, 현재 상황 및 추천 범위별 조건 · 생년월일과 출생 시간 및 프로필 확인; 모르는 시간은 미상으로 처리 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-saju-salmon | 영냥이 사주 연어 | 15,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 질문 상담: 질문, 주제, 대상, 기간 범위, 현재 상황 및 추천 범위별 조건 · 생년월일과 출생 시간 및 프로필 확인; 모르는 시간은 미상으로 처리 · 선택지 또는 목표, 기간, 현실 제약 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-saju-flounder | 영냥이 사주 광어 | 20,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 질문 상담: 질문, 주제, 대상, 기간 범위, 현재 상황 및 추천 범위별 조건 · 생년월일과 출생 시간 및 프로필 확인; 모르는 시간은 미상으로 처리 · 두 사람 질문: 상대 프로필과 관계 유형; legacy 기본 성향은 한 사람 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-saju-tuna | 영냥이 사주 참치 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 자신의 질문과 현재 상황, 대상, 살펴볼 장기 기간, 출생 정보 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-ziwei-mackerel | 영냥이 자미두수 고등어 | 10,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 생년월일·달력·출생시간·성별 · 상황과질문 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-ziwei-salmon | 영냥이 자미두수 연어 | 15,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 생년월일·달력·출생시간·성별 · 상황과질문 · 선택지·목표시기·현실제약 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-ziwei-flounder | 영냥이 자미두수 광어 | 20,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 두사람 생년월일·달력·출생시간·성별·지역 · 관계유형과질문 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-ziwei-tuna | 영냥이 자미두수 참치 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 생년월일·달력·출생시간·성별 · 현재와다음대한에서살필상황·질문 · 기본참치구성은지역도필요 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-sukuyo-mackerel | 영냥이 숙요 고등어 | 10,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 본인 생년월일·출생시간·지역·시간대 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-sukuyo-salmon | 영냥이 숙요 연어 | 15,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 본인 생년월일·출생시간·지역·시간대 · 상황·선택지·목표기간·제약 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-sukuyo-flounder | 영냥이 숙요 광어 | 20,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 천문식27숙: 생년월일·출생시간·지역·시간대 · 개인 기본은 본인 정보, 두 사람 비교는 각각의 정보 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-sukuyo-tuna | 영냥이 숙요 참치 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 천문식27숙: 생년월일·출생시간·지역·시간대 · 개인 기본은 본인 정보, 두 사람 비교는 각각의 정보 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-vedic-mackerel | 영냥이 베다점 고등어 | 10,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 생년월일/양음력·윤달 · 출생시간·출생지역·시간대필수 · 상황과한질문 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-vedic-salmon | 영냥이 베다점 연어 | 15,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 생년월일/양음력·윤달 · 출생시간·출생지역·시간대필수 · 상황과한질문 · 선택지·목표시기·현실제약 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-vedic-flounder | 영냥이 베다점 광어 | 20,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 두 사람 생년월일·출생시간·지역·시간대 및 관계유형 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-vedic-tuna | 영냥이 베다점 참치 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 본인 생년월일·출생시간·지역·시간대,상황과목표기간 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-astrology-mackerel | 영냥이 서양 점성술 고등어 | 10,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 본인 생년월일·출생시간·지역·시간대 · 현재상황과한가지질문 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-astrology-salmon | 영냥이 서양 점성술 연어 | 15,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 본인 생년월일·출생시간·지역·시간대 · 목표시기·준비단계·선택지·제약 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-astrology-flounder | 영냥이 서양 점성술 광어 | 20,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 두 사람 생년월일·출생시간·지역·시간대,관계유형 · 현재상황과한가지질문 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-astrology-tuna | 영냥이 서양 점성술 참치 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 본인 생년월일·출생시간·지역·시간대 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-tarot-mackerel | 영냥이 타로 고등어 | 10,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 질문·상황·선택한 배열 · 배열별 선택지·기간·관계상태;출생정보 불필요 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-tarot-salmon | 영냥이 타로 연어 | 15,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 질문·상황·선택한 배열 · 배열별 선택지·기간·관계상태;출생정보 불필요 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-tarot-flounder | 영냥이 타로 광어 | 20,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 질문·상황·선택한 배열 · 배열별 선택지·기간·관계상태;출생정보 불필요 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-tarot-tuna | 영냥이 타로 참치 | 30,000 | PASS · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 질문·상황·배열별입력;출생정보불필요 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-fusion-saju-ziwei | 영냥이 사주 + 자미두수 생선 모둠 세트 | 50,000 | FAMILY · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 본인 생년월일·출생시간·출생지역·시간대 · 선택주제;질문상담선택시상황과질문 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-fusion-sukuyo-vedic | 영냥이 숙요 + 베다점 생선 모둠 세트 | 50,000 | FAMILY · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 본인 생년월일·출생시간·출생지역·시간대 · 선택주제;질문상담선택시상황과질문 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-fusion-astrology-tarot | 영냥이 서양 점성술 + 타로 생선 모둠 세트 | 50,000 | FAMILY · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 본인 생년월일·출생시간·출생지역·시간대 · 선택주제와질문 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |
| yeongnyangi-fusion-all | 영냥이 사주 + 자미두수 + 숙요 + 베다점 + 서양 점성술 + 타로 생선 오마카세 | 70,000 | FAMILY · DIRECT_KRW · MOONLIGHT_STONE | chapter-checkpoint | 본인 생년월일·출생시간·출생지역·시간대 · 선택주제와질문 | [worker/yeongnyangi/service.ts](../../worker/yeongnyangi/service.ts) | [worker/yeongnyangi/recovery.js](../../worker/yeongnyangi/recovery.js) |

<details><summary>음악 다운로드 123개 상품</summary>

음원 123개에서 실제 구매가 필요한 다운로드 키를 추출했다. 재생과 다운로드의 정책은 별도로 관리된다.

| 구매 키 | 곡명 | 아티스트 | 기준 금액(원) |
| --- | --- | --- | --- |
| music-track-0iid8cw | Code Destiny | Neo | 1000 |
| music-track-0ilazad | 정재의 사랑 | Neo | 1000 |
| music-track-0jq2ufp | 인성 과다 생각감옥 | Neo | 1000 |
| music-track-0vnz7dq | 합충형파해 Spicy Love | Neo | 1000 |
| music-track-1q23bjj | MBTI 물어보지마 | Neo | 1000 |
| music-track-0irqqzv | STAR CROSSED | Neo | 1000 |
| music-track-00109gq | 내 사랑의 총량 | Neo | 1000 |
| music-track-153j9ja | 너는 나의 용신 | Neo | 1000 |
| music-track-185p3cb | 대운 업데이트! | Neo | 1000 |
| music-track-1slcbt9 | 십성 로큰롤 | Neo | 1000 |
| music-track-021vir1 | 안괴 안돼 | Neo | 1000 |
| music-track-1racweq | 운명에게 지지 않아 | Neo | 1000 |
| music-track-1mevijc | 운명은 위대하다 | Neo | 1000 |
| music-track-0x4o1iz | Gisin Out Yongsin In | Yeoni | 1000 |
| music-track-0sgghaf | Moonlight Daydream | Yeoni | 1000 |
| music-track-1bg4vro | Mystery of Life new | Yeoni | 1000 |
| music-track-0apumk3 | Star ink Heartstorm | Yeoni | 1000 |
| music-track-14x7v7n | 탐랑 플러팅 주의보 | Yeoni | 1000 |
| music-track-1901wrv | 원진귀문 러브 알고리즘 | Yeoni | 1000 |
| music-track-0yq98or | 재회운아 도와줘 | Yeoni | 1000 |
| music-track-0rhpuvh | 달빛 운명여행 main title | Yeoni | 1000 |
| music-track-114pn8m | 달빛 운명여행 remix ver | Yeoni | 1000 |
| music-track-0rrmq2p | 러브 포츈 | Yeoni | 1000 |
| music-track-1nxf52j | 별자리 지도 위에서 | Yeoni | 1000 |
| music-track-0pvbr32 | 숙요점 레슨 | Yeoni | 1000 |
| music-track-0lmjbpb | 연이의 Moonlight Code | Yeoni | 1000 |
| music-track-1yq07md | 매력의 sign | Neo | 1000 |
| music-track-1x0675y | 비겁다자의 우정 지옥 | Neo | 1000 |
| music-track-0eapi07 | 새벽 끝 | Neo | 1000 |
| music-track-0ffuzr2 | 식상 폭발 말빨천재 | Neo | 1000 |
| music-track-0q6vp1p | 역마살 열차창 | Neo | 1000 |
| music-track-0avmjiw | 재성아 나 돈 좀 줘 | Neo | 1000 |
| music-track-07pbkbm | 탐랑성 Danger | Neo | 1000 |
| music-track-0zkt4rx | Flower pig 매력살 | Yeoni | 1000 |
| music-track-0isq92d | 기신은 bye bye | Yeoni | 1000 |
| music-track-094dmlf | 달빛처럼 닿을게 | Yeoni | 1000 |
| music-track-0czdzb8 | 도화 화개 love charm | Yeoni | 1000 |
| music-track-0r4aw8u | 별빛 재판 | Yeoni | 1000 |
| music-track-1y9v014 | 손끝 숨결 | Yeoni | 1000 |
| music-track-0obaten | Flip the Card | DEST1NOVA | 1000 |
| music-track-072swcf | I am your fate | DEST1NOVA | 1000 |
| music-track-0zhhu1v | Karma, karma | DEST1NOVA | 1000 |
| music-track-0asttbt | LUCKY THIEF | DEST1NOVA | 1000 |
| music-track-1iftcua | Synastry gravity | DEST1NOVA | 1000 |
| music-track-1499zaw | Zero hour, we don’t run | DEST1NOVA | 1000 |
| music-track-1at1qd3 | 별빛 궤도속 fatal sign | DEST1NOVA | 1000 |
| music-track-193jfzt | 별이 말해 | DEST1NOVA | 1000 |
| music-track-0e7fexz | 오행 FLEX | DEST1NOVA | 1000 |
| music-track-1sgb77n | 운세 soda pop | DEST1NOVA | 1000 |
| music-track-11nq37f | 자미제왕 컴백 | DEST1NOVA | 1000 |
| music-track-01k8ybi | 천동성 힐링남 | DEST1NOVA | 1000 |
| music-track-0b7fje7 | 편관의 궤도 | DEST1NOVA | 1000 |
| music-track-18pxb9f | 11PM | DEST1NOVA | 1000 |
| music-track-06huh5x | ANDROMEDA | DEST1NOVA | 1000 |
| music-track-1hku1xb | Burn My Fate | DEST1NOVA | 1000 |
| music-track-13jkchx | CONSTELLATION | DEST1NOVA | 1000 |
| music-track-1dg3bi4 | Draw My Fate | DEST1NOVA | 1000 |
| music-track-0pcs8k1 | Fatal Code feat. yeoni | DEST1NOVA | 1000 |
| music-track-0jsn0l8 | Fate Rider | DEST1NOVA | 1000 |
| music-track-0xq8suw | Golden Kindness | DEST1NOVA | 1000 |
| music-track-0dm3afl | HEAVEN LIGHT | DEST1NOVA | 1000 |
| music-track-0fnetgx | LUCKY RUSH Title | DEST1NOVA | 1000 |
| music-track-1bpy10w | Milky Way Angle | DEST1NOVA | 1000 |
| music-track-107m7ps | STARLINE | DEST1NOVA | 1000 |
| music-track-1f6fa2s | Scarlet Orbit | DEST1NOVA | 1000 |
| music-track-1shaemo | Starry Way | DEST1NOVA | 1000 |
| music-track-1bhiilx | saju Destiny | DEST1NOVA | 1000 |
| music-track-13qovd1 | 달의 인력 | DEST1NOVA | 1000 |
| music-track-1guyqua | 별이 될 거야 | DEST1NOVA | 1000 |
| music-track-187ofrg | 불꽃의 운명 | DEST1NOVA | 1000 |
| music-track-1fez1fi | 은하수 아래 | DEST1NOVA | 1000 |
| music-track-076eajz | 은하수를 건너 니 곁으로 feat.yeoni | DEST1NOVA | 1000 |
| music-track-1wf11hl | Dream | DEST1NOVA | 1000 |
| music-track-0x5wt6v | Moonlit Strategy Map | DEST1NOVA | 1000 |
| music-track-1dytok1 | Moonlit War Command Chamber | DEST1NOVA | 1000 |
| music-track-0twyx28 | The Moonlit War Room | DEST1NOVA | 1000 |
| music-track-02vxvur | The war | DEST1NOVA | 1000 |
| music-track-1gf44yj | White Lion | DEST1NOVA | 1000 |
| music-track-1x9pa6f | Devil’s draw | Luna bloom | 1000 |
| music-track-02sbf3e | Fate couture | Luna bloom | 1000 |
| music-track-1udg252 | Month by month | Luna bloom | 1000 |
| music-track-0trlfaf | Reverse Card | Luna bloom | 1000 |
| music-track-0dsxhk7 | Star line | Luna bloom | 1000 |
| music-track-0qohk4z | Starline Destiny | Luna bloom | 1000 |
| music-track-10yqebd | Velvet Tarot | Luna bloom | 1000 |
| music-track-10rvtvh | Welcome to Code Destiny | Luna bloom | 1000 |
| music-track-1sp8ngj | 귀인 NPC Key | Luna bloom | 1000 |
| music-track-1v6ysck | 꽃과 칼 사이 | Luna bloom | 1000 |
| music-track-17wj8xb | 달의 궤도선 | Luna bloom | 1000 |
| music-track-0ce2xya | 럭키 컬러 | Luna bloom | 1000 |
| music-track-1lnkm5a | 삼재 Escape | Luna bloom | 1000 |
| music-track-0vlb5mk | 원진 귀문 Gate | Luna bloom | 1000 |
| music-track-0cjzd2g | 포카 달빛코드 | Luna bloom | 1000 |
| music-track-15c5o8i | 형충파해 break | Luna bloom | 1000 |
| music-track-1036047 | Fortune Reveal | Yeoni | 1000 |
| music-track-1w3j742 | Gentle Oriental Girl | Yeoni | 1000 |
| music-track-1igmeeg | Kindness | Yeoni | 1000 |
| music-track-0346sla | Moonlit Destiny Room | Yeoni | 1000 |
| music-track-1lzeb5b | Moonlit Tea House | Yeoni | 1000 |
| music-track-1pn5biu | Moonlight Tea | Yeoni | 1000 |
| music-track-0vcbs5h | Crystal Garden | Meditation | 1000 |
| music-track-0oit3e1 | Dawn in the Temple | Meditation | 1000 |
| music-track-1edvdiq | Fire Festival | Meditation | 1000 |
| music-track-10xgcui | First Light on Water | Meditation | 1000 |
| music-track-1w2k9zi | Flowing Light | Meditation | 1000 |
| music-track-0p1cxg2 | Focus Flow | Meditation | 1000 |
| music-track-097hzfg | Inner Flame Awakening | Meditation | 1000 |
| music-track-08fncdv | Midnight Pulse | Meditation | 1000 |
| music-track-0umpx8a | Moonlit Dawn | Meditation | 1000 |
| music-track-1kfr57e | Moonlit Forest Temple | Meditation | 1000 |
| music-track-0ugq4dl | Moonlit Glass Box | Meditation | 1000 |
| music-track-1xuqmcg | Moonlit River Return | Meditation | 1000 |
| music-track-124n8z7 | Moonlit Strategy Map | Meditation | 1000 |
| music-track-00wpw50 | Moonlit Temple Gate | Meditation | 1000 |
| music-track-06frhvs | Rain Window Renewal | Meditation | 1000 |
| music-track-1xdkkwl | Sacred Flame | Meditation | 1000 |
| music-track-0li8zqh | Starlight Drift | Meditation | 1000 |
| music-track-0e4dnuf | Still Lake Dawn | Meditation | 1000 |
| music-track-0s9kk61 | Still Lake Mind | Meditation | 1000 |
| music-track-08l1ird | Sunrise Drum Circle | Meditation | 1000 |
| music-track-0gie7aq | The Memory of Water | Meditation | 1000 |
| music-track-1nbo2n5 | The Stars Remember Your Name | Meditation | 1000 |
| music-track-0y4fw2i | Zero Point | Meditation | 1000 |

</details>

## 코드 실행 표면

공개·개인·관리자 화면을 모두 포함한다. 아래의 파일 존재는 접근 권한이나 SEO 색인을 의미하지 않는다. 쿼리·액션 기반 셸 진입은 위의 서비스 표 및 [기능 지도](../FEATURE_MAP.md)를 함께 본다.

<details><summary>Next 화면 및 동적 경로</summary>

| 경로 패턴 | 정본 |
| --- | --- |
| /[locale]/about | [app/[locale]/about/page.js](../../app/%5Blocale%5D/about/page.js) |
| /[locale]/astrology | [app/[locale]/astrology/page.js](../../app/%5Blocale%5D/astrology/page.js) |
| /[locale]/compatibility | [app/[locale]/compatibility/page.js](../../app/%5Blocale%5D/compatibility/page.js) |
| /[locale]/contact | [app/[locale]/contact/page.js](../../app/%5Blocale%5D/contact/page.js) |
| /[locale]/destiny-compass | [app/[locale]/destiny-compass/page.js](../../app/%5Blocale%5D/destiny-compass/page.js) |
| /[locale]/disclaimer | [app/[locale]/disclaimer/page.js](../../app/%5Blocale%5D/disclaimer/page.js) |
| /[locale]/faq | [app/[locale]/faq/page.js](../../app/%5Blocale%5D/faq/page.js) |
| /[locale]/fortune-tea-house | [app/[locale]/fortune-tea-house/page.js](../../app/%5Blocale%5D/fortune-tea-house/page.js) |
| /[locale]/fortune/[period]/[sign] | [app/[locale]/fortune/[period]/[sign]/page.tsx](../../app/%5Blocale%5D/fortune/%5Bperiod%5D/%5Bsign%5D/page.tsx) |
| /[locale]/fortune/[period] | [app/[locale]/fortune/[period]/page.tsx](../../app/%5Blocale%5D/fortune/%5Bperiod%5D/page.tsx) |
| /[locale]/fortune | [app/[locale]/fortune/page.tsx](../../app/%5Blocale%5D/fortune/page.tsx) |
| /[locale]/insights/[slug] | [app/[locale]/insights/[slug]/page.js](../../app/%5Blocale%5D/insights/%5Bslug%5D/page.js) |
| /[locale]/insights | [app/[locale]/insights/page.js](../../app/%5Blocale%5D/insights/page.js) |
| /[locale] | [app/[locale]/page.js](../../app/%5Blocale%5D/page.js) |
| /[locale]/privacy-policy | [app/[locale]/privacy-policy/page.js](../../app/%5Blocale%5D/privacy-policy/page.js) |
| /[locale]/privacy | [app/[locale]/privacy/page.js](../../app/%5Blocale%5D/privacy/page.js) |
| /[locale]/psychotest | [app/[locale]/psychotest/page.js](../../app/%5Blocale%5D/psychotest/page.js) |
| /[locale]/refund-policy | [app/[locale]/refund-policy/page.js](../../app/%5Blocale%5D/refund-policy/page.js) |
| /[locale]/refund | [app/[locale]/refund/page.js](../../app/%5Blocale%5D/refund/page.js) |
| /[locale]/saju-compatibility | [app/[locale]/saju-compatibility/page.js](../../app/%5Blocale%5D/saju-compatibility/page.js) |
| /[locale]/saju | [app/[locale]/saju/page.js](../../app/%5Blocale%5D/saju/page.js) |
| /[locale]/sukuyo-compatibility-ai | [app/[locale]/sukuyo-compatibility-ai/page.js](../../app/%5Blocale%5D/sukuyo-compatibility-ai/page.js) |
| /[locale]/sukuyo-compatibility | [app/[locale]/sukuyo-compatibility/page.js](../../app/%5Blocale%5D/sukuyo-compatibility/page.js) |
| /[locale]/sukuyo | [app/[locale]/sukuyo/page.js](../../app/%5Blocale%5D/sukuyo/page.js) |
| /[locale]/tarot | [app/[locale]/tarot/page.js](../../app/%5Blocale%5D/tarot/page.js) |
| /[locale]/terms-of-service | [app/[locale]/terms-of-service/page.js](../../app/%5Blocale%5D/terms-of-service/page.js) |
| /[locale]/terms | [app/[locale]/terms/page.js](../../app/%5Blocale%5D/terms/page.js) |
| /[locale]/today | [app/[locale]/today/page.js](../../app/%5Blocale%5D/today/page.js) |
| /[locale]/vedic | [app/[locale]/vedic/page.js](../../app/%5Blocale%5D/vedic/page.js) |
| /[locale]/yeongnyangi | [app/[locale]/yeongnyangi/page.tsx](../../app/%5Blocale%5D/yeongnyangi/page.tsx) |
| /[locale]/ziwei | [app/[locale]/ziwei/page.js](../../app/%5Blocale%5D/ziwei/page.js) |
| /about | [app/about/page.js](../../app/about/page.js) |
| /account/apple | [app/account/apple/page.tsx](../../app/account/apple/page.tsx) |
| /account/delete | [app/account/delete/page.js](../../app/account/delete/page.js) |
| /account/notifications | [app/account/notifications/page.tsx](../../app/account/notifications/page.tsx) |
| /account/password | [app/account/password/page.tsx](../../app/account/password/page.tsx) |
| /account/phone | [app/account/phone/page.tsx](../../app/account/phone/page.tsx) |
| /admin/cache-status | [app/admin/cache-status/page.tsx](../../app/admin/cache-status/page.tsx) |
| /admin/cms | [app/admin/cms/page.tsx](../../app/admin/cms/page.tsx) |
| /admin/connections | [app/admin/connections/page.tsx](../../app/admin/connections/page.tsx) |
| /admin/content | [app/admin/content/page.tsx](../../app/admin/content/page.tsx) |
| /admin/editions | [app/admin/editions/page.jsx](../../app/admin/editions/page.jsx) |
| /admin/email-marketing | [app/admin/email-marketing/page.tsx](../../app/admin/email-marketing/page.tsx) |
| /admin/feedback | [app/admin/feedback/page.tsx](../../app/admin/feedback/page.tsx) |
| /admin/growth | [app/admin/growth/page.tsx](../../app/admin/growth/page.tsx) |
| /admin/insights/edit | [app/admin/insights/edit/page.tsx](../../app/admin/insights/edit/page.tsx) |
| /admin/insights/new | [app/admin/insights/new/page.tsx](../../app/admin/insights/new/page.tsx) |
| /admin/insights | [app/admin/insights/page.tsx](../../app/admin/insights/page.tsx) |
| /admin/kakao-crm | [app/admin/kakao-crm/page.tsx](../../app/admin/kakao-crm/page.tsx) |
| /admin/login | [app/admin/login/page.tsx](../../app/admin/login/page.tsx) |
| /admin/manage | [app/admin/manage/page.tsx](../../app/admin/manage/page.tsx) |
| /admin/monthly-credits | [app/admin/monthly-credits/page.tsx](../../app/admin/monthly-credits/page.tsx) |
| /admin/neo-consultations | [app/admin/neo-consultations/page.tsx](../../app/admin/neo-consultations/page.tsx) |
| /admin/orders | [app/admin/orders/page.tsx](../../app/admin/orders/page.tsx) |
| /admin | [app/admin/page.tsx](../../app/admin/page.tsx) |
| /admin/prompts | [app/admin/prompts/page.tsx](../../app/admin/prompts/page.tsx) |
| /admin/quests | [app/admin/quests/page.tsx](../../app/admin/quests/page.tsx) |
| /admin/recommendations | [app/admin/recommendations/page.jsx](../../app/admin/recommendations/page.jsx) |
| /admin/result-review | [app/admin/result-review/page.tsx](../../app/admin/result-review/page.tsx) |
| /admin/reviews | [app/admin/reviews/page.tsx](../../app/admin/reviews/page.tsx) |
| /admin/site-content | [app/admin/site-content/page.tsx](../../app/admin/site-content/page.tsx) |
| /admin/threads | [app/admin/threads/page.tsx](../../app/admin/threads/page.tsx) |
| /admin/wordpress | [app/admin/wordpress/page.tsx](../../app/admin/wordpress/page.tsx) |
| /advertising-policy | [app/advertising-policy/page.js](../../app/advertising-policy/page.js) |
| /animal/mbti | [app/animal/mbti/page.tsx](../../app/animal/mbti/page.tsx) |
| /animal/physio | [app/animal/physio/page.tsx](../../app/animal/physio/page.tsx) |
| /app/home-widget | [app/app/home-widget/page.tsx](../../app/app/home-widget/page.tsx) |
| /app | [app/app/page.tsx](../../app/app/page.tsx) |
| /app/store | [app/app/store/page.tsx](../../app/app/store/page.tsx) |
| /app/talismans | [app/app/talismans/page.tsx](../../app/app/talismans/page.tsx) |
| /astrology-ai | [app/astrology-ai/page.tsx](../../app/astrology-ai/page.tsx) |
| /astrology-ai/result | [app/astrology-ai/result/page.tsx](../../app/astrology-ai/result/page.tsx) |
| /astrology/guide | [app/astrology/guide/page.js](../../app/astrology/guide/page.js) |
| /astrology | [app/astrology/page.js](../../app/astrology/page.js) |
| /auth/apple/callback | [app/auth/apple/callback/page.tsx](../../app/auth/apple/callback/page.tsx) |
| /auth/google/callback | [app/auth/google/callback/page.tsx](../../app/auth/google/callback/page.tsx) |
| /auth/kakao/callback | [app/auth/kakao/callback/page.tsx](../../app/auth/kakao/callback/page.tsx) |
| /auth/naver/callback | [app/auth/naver/callback/page.tsx](../../app/auth/naver/callback/page.tsx) |
| /business/api/dashboard | [app/business/api/dashboard/page.jsx](../../app/business/api/dashboard/page.jsx) |
| /business/api/docs | [app/business/api/docs/page.jsx](../../app/business/api/docs/page.jsx) |
| /business/api | [app/business/api/page.jsx](../../app/business/api/page.jsx) |
| /calendar/guide | [app/calendar/guide/page.js](../../app/calendar/guide/page.js) |
| /channel | [app/channel/page.tsx](../../app/channel/page.tsx) |
| /checkout | [app/checkout/page.tsx](../../app/checkout/page.tsx) |
| /compare/fortune-apps | [app/compare/fortune-apps/page.tsx](../../app/compare/fortune-apps/page.tsx) |
| /compare/saju-vs-ziwei | [app/compare/saju-vs-ziwei/page.tsx](../../app/compare/saju-vs-ziwei/page.tsx) |
| /compare/sukuyo-vs-vedic | [app/compare/sukuyo-vs-vedic/page.tsx](../../app/compare/sukuyo-vs-vedic/page.tsx) |
| /compatibility | [app/compatibility/page.js](../../app/compatibility/page.js) |
| /compatibility/tti | [app/compatibility/tti/page.tsx](../../app/compatibility/tti/page.tsx) |
| /consultation-samples | [app/consultation-samples/page.tsx](../../app/consultation-samples/page.tsx) |
| /consultations/[slug] | [app/consultations/[slug]/page.tsx](../../app/consultations/%5Bslug%5D/page.tsx) |
| /consultations | [app/consultations/page.tsx](../../app/consultations/page.tsx) |
| /contact-us | [app/contact-us/page.js](../../app/contact-us/page.js) |
| /contact | [app/contact/page.js](../../app/contact/page.js) |
| /destiny-compass | [app/destiny-compass/page.tsx](../../app/destiny-compass/page.tsx) |
| /diary/calendar | [app/diary/calendar/page.tsx](../../app/diary/calendar/page.tsx) |
| /diary/more | [app/diary/more/page.tsx](../../app/diary/more/page.tsx) |
| /diary | [app/diary/page.tsx](../../app/diary/page.tsx) |
| /diary/records | [app/diary/records/page.tsx](../../app/diary/records/page.tsx) |
| /diary/stats | [app/diary/stats/page.tsx](../../app/diary/stats/page.tsx) |
| /disclaimer | [app/disclaimer/page.js](../../app/disclaimer/page.js) |
| /dream | [app/dream/page.js](../../app/dream/page.js) |
| /dream/psycho | [app/dream/psycho/page.tsx](../../app/dream/psycho/page.tsx) |
| /dream/tarot | [app/dream/tarot/page.tsx](../../app/dream/tarot/page.tsx) |
| /editions/spring | [app/editions/spring/page.jsx](../../app/editions/spring/page.jsx) |
| /editions/verify | [app/editions/verify/page.jsx](../../app/editions/verify/page.jsx) |
| /editorial-policy | [app/editorial-policy/page.js](../../app/editorial-policy/page.js) |
| /entry-webtoon | [app/entry-webtoon/page.tsx](../../app/entry-webtoon/page.tsx) |
| /faq | [app/faq/page.js](../../app/faq/page.js) |
| /features/[slug] | [app/features/[slug]/page.tsx](../../app/features/%5Bslug%5D/page.tsx) |
| /features | [app/features/page.tsx](../../app/features/page.tsx) |
| /feedback | [app/feedback/page.tsx](../../app/feedback/page.tsx) |
| /first-steps | [app/first-steps/page.tsx](../../app/first-steps/page.tsx) |
| /flower/astrology | [app/flower/astrology/page.tsx](../../app/flower/astrology/page.tsx) |
| /flower/destiny | [app/flower/destiny/page.tsx](../../app/flower/destiny/page.tsx) |
| /flower/jamidusu | [app/flower/jamidusu/page.tsx](../../app/flower/jamidusu/page.tsx) |
| /flower | [app/flower/page.tsx](../../app/flower/page.tsx) |
| /flower/sukuyo | [app/flower/sukuyo/page.tsx](../../app/flower/sukuyo/page.tsx) |
| /fortune-chat | [app/fortune-chat/page.tsx](../../app/fortune-chat/page.tsx) |
| /fortune-tea-house | [app/fortune-tea-house/page.tsx](../../app/fortune-tea-house/page.tsx) |
| /fortune/2027/[sign] | [app/fortune/2027/[sign]/page.tsx](../../app/fortune/2027/%5Bsign%5D/page.tsx) |
| /fortune/2027 | [app/fortune/2027/page.tsx](../../app/fortune/2027/page.tsx) |
| /fortune/[period]/[sign] | [app/fortune/[period]/[sign]/page.tsx](../../app/fortune/%5Bperiod%5D/%5Bsign%5D/page.tsx) |
| /fortune/[period] | [app/fortune/[period]/page.tsx](../../app/fortune/%5Bperiod%5D/page.tsx) |
| /fortune/date/[date]/[sign] | [app/fortune/date/[date]/[sign]/page.tsx](../../app/fortune/date/%5Bdate%5D/%5Bsign%5D/page.tsx) |
| /fortune/date | [app/fortune/date/page.tsx](../../app/fortune/date/page.tsx) |
| /fortune/prompt-hub | [app/fortune/prompt-hub/page.tsx](../../app/fortune/prompt-hub/page.tsx) |
| /fortune/samjae | [app/fortune/samjae/page.tsx](../../app/fortune/samjae/page.tsx) |
| /fortune/share | [app/fortune/share/page.tsx](../../app/fortune/share/page.tsx) |
| /fortune/son-eomneun-nal | [app/fortune/son-eomneun-nal/page.tsx](../../app/fortune/son-eomneun-nal/page.tsx) |
| /fortune/tti-age | [app/fortune/tti-age/page.tsx](../../app/fortune/tti-age/page.tsx) |
| /free | [app/free/page.tsx](../../app/free/page.tsx) |
| /fusion-fortune | [app/fusion-fortune/page.tsx](../../app/fusion-fortune/page.tsx) |
| /gift/box | [app/gift/box/page.tsx](../../app/gift/box/page.tsx) |
| /gift/claim | [app/gift/claim/page.tsx](../../app/gift/claim/page.tsx) |
| /gift/complete | [app/gift/complete/page.tsx](../../app/gift/complete/page.tsx) |
| /guides/[slug] | [app/guides/[slug]/page.js](../../app/guides/%5Bslug%5D/page.js) |
| /guides/category/[category] | [app/guides/category/[category]/page.js](../../app/guides/category/%5Bcategory%5D/page.js) |
| /guides | [app/guides/page.js](../../app/guides/page.js) |
| /health-report/guide | [app/health-report/guide/page.js](../../app/health-report/guide/page.js) |
| /heukwol | [app/heukwol/page.tsx](../../app/heukwol/page.tsx) |
| /human-design/guide | [app/human-design/guide/page.tsx](../../app/human-design/guide/page.tsx) |
| /human-design | [app/human-design/page.tsx](../../app/human-design/page.tsx) |
| /human-design/report | [app/human-design/report/page.tsx](../../app/human-design/report/page.tsx) |
| /insights/[slug] | [app/insights/[slug]/page.js](../../app/insights/%5Bslug%5D/page.js) |
| /insights/astrology | [app/insights/astrology/page.js](../../app/insights/astrology/page.js) |
| /insights/compatibility | [app/insights/compatibility/page.js](../../app/insights/compatibility/page.js) |
| /insights/dream | [app/insights/dream/page.js](../../app/insights/dream/page.js) |
| /insights/famous-saju/[slug] | [app/insights/famous-saju/[slug]/page.tsx](../../app/insights/famous-saju/%5Bslug%5D/page.tsx) |
| /insights/famous-saju/ilju/[slug] | [app/insights/famous-saju/ilju/[slug]/page.tsx](../../app/insights/famous-saju/ilju/%5Bslug%5D/page.tsx) |
| /insights/famous-saju | [app/insights/famous-saju/page.tsx](../../app/insights/famous-saju/page.tsx) |
| /insights/fusion | [app/insights/fusion/page.js](../../app/insights/fusion/page.js) |
| /insights | [app/insights/page.js](../../app/insights/page.js) |
| /insights/saju | [app/insights/saju/page.js](../../app/insights/saju/page.js) |
| /insights/sukuyo-basics | [app/insights/sukuyo-basics/page.js](../../app/insights/sukuyo-basics/page.js) |
| /insights/sukuyo | [app/insights/sukuyo/page.js](../../app/insights/sukuyo/page.js) |
| /insights/tarot | [app/insights/tarot/page.js](../../app/insights/tarot/page.js) |
| /insights/vedic | [app/insights/vedic/page.js](../../app/insights/vedic/page.js) |
| /insights/ziwei-basics | [app/insights/ziwei-basics/page.js](../../app/insights/ziwei-basics/page.js) |
| /insights/ziwei | [app/insights/ziwei/page.js](../../app/insights/ziwei/page.js) |
| /island-consult | [app/island-consult/page.tsx](../../app/island-consult/page.tsx) |
| /ja/tokushoho | [app/ja/tokushoho/page.js](../../app/ja/tokushoho/page.js) |
| /journey | [app/journey/page.tsx](../../app/journey/page.tsx) |
| /karma-destiny-ai | [app/karma-destiny-ai/page.tsx](../../app/karma-destiny-ai/page.tsx) |
| /karma-destiny-ai/result | [app/karma-destiny-ai/result/page.tsx](../../app/karma-destiny-ai/result/page.tsx) |
| /life-book-ai | [app/life-book-ai/page.tsx](../../app/life-book-ai/page.tsx) |
| /life-book-ai/result | [app/life-book-ai/result/page.tsx](../../app/life-book-ai/result/page.tsx) |
| /lock-screen-fortune | [app/lock-screen-fortune/page.tsx](../../app/lock-screen-fortune/page.tsx) |
| /login | [app/login/page.tsx](../../app/login/page.tsx) |
| /love-secret-ai | [app/love-secret-ai/page.tsx](../../app/love-secret-ai/page.tsx) |
| /love-secret-ai/result | [app/love-secret-ai/result/page.tsx](../../app/love-secret-ai/result/page.tsx) |
| /love | [app/love/page.js](../../app/love/page.js) |
| /manse | [app/manse/page.js](../../app/manse/page.js) |
| /master-love-codex | [app/master-love-codex/page.tsx](../../app/master-love-codex/page.tsx) |
| /master-love-codex/result | [app/master-love-codex/result/page.tsx](../../app/master-love-codex/result/page.tsx) |
| /maya | [app/maya/page.tsx](../../app/maya/page.tsx) |
| /mayan-calendar/guide | [app/mayan-calendar/guide/page.js](../../app/mayan-calendar/guide/page.js) |
| /methodology | [app/methodology/page.js](../../app/methodology/page.js) |
| /mini-games | [app/mini-games/page.tsx](../../app/mini-games/page.tsx) |
| /moonlit-lotus/model-review | [app/moonlit-lotus/model-review/page.tsx](../../app/moonlit-lotus/model-review/page.tsx) |
| /moonlit-lotus | [app/moonlit-lotus/page.tsx](../../app/moonlit-lotus/page.tsx) |
| /moonlit-lotus/story | [app/moonlit-lotus/story/page.tsx](../../app/moonlit-lotus/story/page.tsx) |
| /music/guide | [app/music/guide/page.js](../../app/music/guide/page.js) |
| /music | [app/music/page.tsx](../../app/music/page.tsx) |
| /nakshatra/ai | [app/nakshatra/ai/page.tsx](../../app/nakshatra/ai/page.tsx) |
| /nakshatra/calc | [app/nakshatra/calc/page.tsx](../../app/nakshatra/calc/page.tsx) |
| /nakshatra/codex/[index] | [app/nakshatra/codex/[index]/page.tsx](../../app/nakshatra/codex/%5Bindex%5D/page.tsx) |
| /nakshatra/compat | [app/nakshatra/compat/page.tsx](../../app/nakshatra/compat/page.tsx) |
| /nakshatra/dasha-map | [app/nakshatra/dasha-map/page.tsx](../../app/nakshatra/dasha-map/page.tsx) |
| /nakshatra/lord-report | [app/nakshatra/lord-report/page.tsx](../../app/nakshatra/lord-report/page.tsx) |
| /nakshatra/muhurta | [app/nakshatra/muhurta/page.tsx](../../app/nakshatra/muhurta/page.tsx) |
| /nakshatra | [app/nakshatra/page.js](../../app/nakshatra/page.js) |
| /nakshatra/result | [app/nakshatra/result/page.tsx](../../app/nakshatra/result/page.tsx) |
| /nakshatra/vvip | [app/nakshatra/vvip/page.tsx](../../app/nakshatra/vvip/page.tsx) |
| /naming-ai | [app/naming-ai/page.tsx](../../app/naming-ai/page.tsx) |
| /naming-ai/result | [app/naming-ai/result/page.tsx](../../app/naming-ai/result/page.tsx) |
| /neo-consultation | [app/neo-consultation/page.tsx](../../app/neo-consultation/page.tsx) |
| /neo-education | [app/neo-education/page.tsx](../../app/neo-education/page.tsx) |
| /neo-education/policy | [app/neo-education/policy/page.tsx](../../app/neo-education/policy/page.tsx) |
| /neo-operation-room | [app/neo-operation-room/page.tsx](../../app/neo-operation-room/page.tsx) |
| /neo-operation-room/result | [app/neo-operation-room/result/page.tsx](../../app/neo-operation-room/result/page.tsx) |
| /neo-operation-room/strategy-books | [app/neo-operation-room/strategy-books/page.tsx](../../app/neo-operation-room/strategy-books/page.tsx) |
| /new-year-ai-consultation | [app/new-year-ai-consultation/page.tsx](../../app/new-year-ai-consultation/page.tsx) |
| /olympus | [app/olympus/page.js](../../app/olympus/page.js) |
| /oracle/hwatu-life | [app/oracle/hwatu-life/page.tsx](../../app/oracle/hwatu-life/page.tsx) |
| /oracle/hwatu-life/play | [app/oracle/hwatu-life/play/page.tsx](../../app/oracle/hwatu-life/play/page.tsx) |
| /oracle/ifa | [app/oracle/ifa/page.tsx](../../app/oracle/ifa/page.tsx) |
| /oracle/royal-tea | [app/oracle/royal-tea/page.tsx](../../app/oracle/royal-tea/page.tsx) |
| /oracle/rune | [app/oracle/rune/page.tsx](../../app/oracle/rune/page.tsx) |
| /oracle/sikojen-povailu | [app/oracle/sikojen-povailu/page.tsx](../../app/oracle/sikojen-povailu/page.tsx) |
| /oracle/sikojen-povailu/play | [app/oracle/sikojen-povailu/play/page.tsx](../../app/oracle/sikojen-povailu/play/page.tsx) |
| / | [app/page.js](../../app/page.js) |
| /palm-reading | [app/palm-reading/page.tsx](../../app/palm-reading/page.tsx) |
| /pdf/love-report | [app/pdf/love-report/page.js](../../app/pdf/love-report/page.js) |
| /physiognomy | [app/physiognomy/page.js](../../app/physiognomy/page.js) |
| /points/history | [app/points/history/page.tsx](../../app/points/history/page.tsx) |
| /points | [app/points/page.tsx](../../app/points/page.tsx) |
| /premium-unlock | [app/premium-unlock/page.tsx](../../app/premium-unlock/page.tsx) |
| /privacy-policy | [app/privacy-policy/page.js](../../app/privacy-policy/page.js) |
| /privacy | [app/privacy/page.js](../../app/privacy/page.js) |
| /profile/life | [app/profile/life/page.tsx](../../app/profile/life/page.tsx) |
| /psychotest/[slug] | [app/psychotest/[slug]/page.tsx](../../app/psychotest/%5Bslug%5D/page.tsx) |
| /psychotest | [app/psychotest/page.tsx](../../app/psychotest/page.tsx) |
| /recipes/[slug] | [app/recipes/[slug]/page.jsx](../../app/recipes/%5Bslug%5D/page.jsx) |
| /recipes/brewing/[slug] | [app/recipes/brewing/[slug]/page.jsx](../../app/recipes/brewing/%5Bslug%5D/page.jsx) |
| /recipes | [app/recipes/page.jsx](../../app/recipes/page.jsx) |
| /records | [app/records/page.tsx](../../app/records/page.tsx) |
| /records/view | [app/records/view/page.tsx](../../app/records/view/page.tsx) |
| /refund-policy | [app/refund-policy/page.js](../../app/refund-policy/page.js) |
| /refund | [app/refund/page.js](../../app/refund/page.js) |
| /relationship-boundary-test/inline | [app/relationship-boundary-test/inline/page.tsx](../../app/relationship-boundary-test/inline/page.tsx) |
| /relationship-boundary-test | [app/relationship-boundary-test/page.tsx](../../app/relationship-boundary-test/page.tsx) |
| /reviews | [app/reviews/page.tsx](../../app/reviews/page.tsx) |
| /saju-fpti | [app/saju-fpti/page.tsx](../../app/saju-fpti/page.tsx) |
| /saju-guardian | [app/saju-guardian/page.tsx](../../app/saju-guardian/page.tsx) |
| /saju/ai-prompt-card | [app/saju/ai-prompt-card/page.tsx](../../app/saju/ai-prompt-card/page.tsx) |
| /saju/animal-destiny | [app/saju/animal-destiny/page.tsx](../../app/saju/animal-destiny/page.tsx) |
| /saju/animal-test | [app/saju/animal-test/page.tsx](../../app/saju/animal-test/page.tsx) |
| /saju/basic/play | [app/saju/basic/play/page.tsx](../../app/saju/basic/play/page.tsx) |
| /saju/career-style | [app/saju/career-style/page.tsx](../../app/saju/career-style/page.tsx) |
| /saju/compatibility | [app/saju/compatibility/page.js](../../app/saju/compatibility/page.js) |
| /saju/compatibility/premium | [app/saju/compatibility/premium/page.tsx](../../app/saju/compatibility/premium/page.tsx) |
| /saju/compatibility/premium/result | [app/saju/compatibility/premium/result/page.tsx](../../app/saju/compatibility/premium/result/page.tsx) |
| /saju/crystals | [app/saju/crystals/page.js](../../app/saju/crystals/page.js) |
| /saju/crystals/start | [app/saju/crystals/start/page.js](../../app/saju/crystals/start/page.js) |
| /saju/destiny-anatomy | [app/saju/destiny-anatomy/page.js](../../app/saju/destiny-anatomy/page.js) |
| /saju/destiny-bias | [app/saju/destiny-bias/page.tsx](../../app/saju/destiny-bias/page.tsx) |
| /saju/destiny-bias/share | [app/saju/destiny-bias/share/page.tsx](../../app/saju/destiny-bias/share/page.tsx) |
| /saju/destiny-bias/stage | [app/saju/destiny-bias/stage/page.tsx](../../app/saju/destiny-bias/stage/page.tsx) |
| /saju/destiny-meeting-place | [app/saju/destiny-meeting-place/page.tsx](../../app/saju/destiny-meeting-place/page.tsx) |
| /saju/dopamine | [app/saju/dopamine/page.tsx](../../app/saju/dopamine/page.tsx) |
| /saju/five-elements | [app/saju/five-elements/page.js](../../app/saju/five-elements/page.js) |
| /saju/four-cut | [app/saju/four-cut/page.tsx](../../app/saju/four-cut/page.tsx) |
| /saju/free | [app/saju/free/page.js](../../app/saju/free/page.js) |
| /saju/guide | [app/saju/guide/page.js](../../app/saju/guide/page.js) |
| /saju/lotto-ritual | [app/saju/lotto-ritual/page.tsx](../../app/saju/lotto-ritual/page.tsx) |
| /saju/love-simulation | [app/saju/love-simulation/page.tsx](../../app/saju/love-simulation/page.tsx) |
| /saju/monthly/[month]/[stem] | [app/saju/monthly/[month]/[stem]/page.tsx](../../app/saju/monthly/%5Bmonth%5D/%5Bstem%5D/page.tsx) |
| /saju/monthly/[month] | [app/saju/monthly/[month]/page.tsx](../../app/saju/monthly/%5Bmonth%5D/page.tsx) |
| /saju/natal-chart | [app/saju/natal-chart/page.tsx](../../app/saju/natal-chart/page.tsx) |
| /saju | [app/saju/page.js](../../app/saju/page.js) |
| /saju/season-rhythm | [app/saju/season-rhythm/page.tsx](../../app/saju/season-rhythm/page.tsx) |
| /saju/sibyl | [app/saju/sibyl/page.tsx](../../app/saju/sibyl/page.tsx) |
| /saju/sinsal | [app/saju/sinsal/page.js](../../app/saju/sinsal/page.js) |
| /saju/skill-tree | [app/saju/skill-tree/page.tsx](../../app/saju/skill-tree/page.tsx) |
| /saju/t-test | [app/saju/t-test/page.tsx](../../app/saju/t-test/page.tsx) |
| /saju/ten-gods | [app/saju/ten-gods/page.js](../../app/saju/ten-gods/page.js) |
| /saju/teto-egen | [app/saju/teto-egen/page.tsx](../../app/saju/teto-egen/page.tsx) |
| /share | [app/share/page.tsx](../../app/share/page.tsx) |
| /signup | [app/signup/page.tsx](../../app/signup/page.tsx) |
| /snu | [app/snu/page.tsx](../../app/snu/page.tsx) |
| /stories/[episode] | [app/stories/[episode]/page.tsx](../../app/stories/%5Bepisode%5D/page.tsx) |
| /stories | [app/stories/page.tsx](../../app/stories/page.tsx) |
| /sukuyo-compatibility-ai | [app/sukuyo-compatibility-ai/page.tsx](../../app/sukuyo-compatibility-ai/page.tsx) |
| /sukuyo/calendar | [app/sukuyo/calendar/page.tsx](../../app/sukuyo/calendar/page.tsx) |
| /sukuyo/compatibility | [app/sukuyo/compatibility/page.js](../../app/sukuyo/compatibility/page.js) |
| /sukuyo/guide | [app/sukuyo/guide/page.js](../../app/sukuyo/guide/page.js) |
| /sukuyo | [app/sukuyo/page.js](../../app/sukuyo/page.js) |
| /tarot/crystal-soul | [app/tarot/crystal-soul/page.js](../../app/tarot/crystal-soul/page.js) |
| /tarot/guide | [app/tarot/guide/page.js](../../app/tarot/guide/page.js) |
| /tarot/healing | [app/tarot/healing/page.tsx](../../app/tarot/healing/page.tsx) |
| /tarot/healing/start | [app/tarot/healing/start/page.tsx](../../app/tarot/healing/start/page.tsx) |
| /tarot/love | [app/tarot/love/page.tsx](../../app/tarot/love/page.tsx) |
| /tarot/mindscan | [app/tarot/mindscan/page.tsx](../../app/tarot/mindscan/page.tsx) |
| /tarot/mingri | [app/tarot/mingri/page.tsx](../../app/tarot/mingri/page.tsx) |
| /tarot/numerology | [app/tarot/numerology/page.tsx](../../app/tarot/numerology/page.tsx) |
| /tarot | [app/tarot/page.js](../../app/tarot/page.js) |
| /tarot/prompt-maker | [app/tarot/prompt-maker/page.tsx](../../app/tarot/prompt-maker/page.tsx) |
| /tarot/reunion | [app/tarot/reunion/page.tsx](../../app/tarot/reunion/page.tsx) |
| /tarot/self-esteem | [app/tarot/self-esteem/page.tsx](../../app/tarot/self-esteem/page.tsx) |
| /tarot/year | [app/tarot/year/page.tsx](../../app/tarot/year/page.tsx) |
| /terms-of-service | [app/terms-of-service/page.js](../../app/terms-of-service/page.js) |
| /terms | [app/terms/page.js](../../app/terms/page.js) |
| /today | [app/today/page.js](../../app/today/page.js) |
| /vedic-ai | [app/vedic-ai/page.tsx](../../app/vedic-ai/page.tsx) |
| /vedic-ai/result | [app/vedic-ai/result/page.tsx](../../app/vedic-ai/result/page.tsx) |
| /vedic/guide | [app/vedic/guide/page.js](../../app/vedic/guide/page.js) |
| /vedic | [app/vedic/page.js](../../app/vedic/page.js) |
| /world | [app/world/page.js](../../app/world/page.js) |
| /yeon-star-hug | [app/yeon-star-hug/page.tsx](../../app/yeon-star-hug/page.tsx) |
| /yeongnyangi/1000-won-fortune | [app/yeongnyangi/1000-won-fortune/page.tsx](../../app/yeongnyangi/1000-won-fortune/page.tsx) |
| /yeongnyangi/consult/[concern] | [app/yeongnyangi/consult/[concern]/page.tsx](../../app/yeongnyangi/consult/%5Bconcern%5D/page.tsx) |
| /yeongnyangi/faq | [app/yeongnyangi/faq/page.tsx](../../app/yeongnyangi/faq/page.tsx) |
| /yeongnyangi/fortune | [app/yeongnyangi/fortune/page.tsx](../../app/yeongnyangi/fortune/page.tsx) |
| /yeongnyangi/library | [app/yeongnyangi/library/page.tsx](../../app/yeongnyangi/library/page.tsx) |
| /yeongnyangi/neo-decision | [app/yeongnyangi/neo-decision/page.tsx](../../app/yeongnyangi/neo-decision/page.tsx) |
| /yeongnyangi | [app/yeongnyangi/page.tsx](../../app/yeongnyangi/page.tsx) |
| /yeongnyangi/readings/[domain] | [app/yeongnyangi/readings/[domain]/page.tsx](../../app/yeongnyangi/readings/%5Bdomain%5D/page.tsx) |
| /yeongnyangi/result | [app/yeongnyangi/result/page.tsx](../../app/yeongnyangi/result/page.tsx) |
| /yeongnyangi/room | [app/yeongnyangi/room/page.tsx](../../app/yeongnyangi/room/page.tsx) |
| /yeongnyangi/season-1/[episode] | [app/yeongnyangi/season-1/[episode]/page.tsx](../../app/yeongnyangi/season-1/%5Bepisode%5D/page.tsx) |
| /yeongnyangi/season-1 | [app/yeongnyangi/season-1/page.tsx](../../app/yeongnyangi/season-1/page.tsx) |
| /yeongnyangi/season-1/prologue | [app/yeongnyangi/season-1/prologue/page.tsx](../../app/yeongnyangi/season-1/prologue/page.tsx) |
| /yeoni-beauty | [app/yeoni-beauty/page.tsx](../../app/yeoni-beauty/page.tsx) |
| /ziwei-ai | [app/ziwei-ai/page.tsx](../../app/ziwei-ai/page.tsx) |
| /ziwei/animal-destiny | [app/ziwei/animal-destiny/page.tsx](../../app/ziwei/animal-destiny/page.tsx) |
| /ziwei/chart | [app/ziwei/chart/page.tsx](../../app/ziwei/chart/page.tsx) |
| /ziwei/guide | [app/ziwei/guide/page.js](../../app/ziwei/guide/page.js) |
| /ziwei | [app/ziwei/page.js](../../app/ziwei/page.js) |

</details>

<details><summary>Worker API 분기 및 핸들러, Next 리소스 라우트</summary>

아래 접두사는 Worker 진입점에서 비교하는 리터럴이다. 매개변수·서브경로와 HTTP 메서드는 해당 핸들러에 정의돼 있다.

- /api/
- /api/access
- /api/access/
- /api/activation-rewards/
- /api/admin
- /api/admin/
- /api/animal-totem
- /api/animal-totem/
- /api/app-store
- /api/app-store/
- /api/astro
- /api/astro/
- /api/astro/generate
- /api/astro/generate-chapter
- /api/astro/session
- /api/astrology
- /api/astrology-ai
- /api/astrology-ai/
- /api/astrology/
- /api/astrology/basic
- /api/auth
- /api/auth/
- /api/auth/me
- /api/billing
- /api/billing/
- /api/billing/checkout
- /api/billing/coin-gate
- /api/billing/confirm
- /api/business/
- /api/celestial-harmony
- /api/celestial-harmony/
- /api/cms
- /api/cms/
- /api/compat-archive/
- /api/content
- /api/content-feed
- /api/content-feed/
- /api/content/
- /api/debug
- /api/debug/
- /api/destiny-anatomy
- /api/destiny-anatomy/
- /api/destiny-bias
- /api/destiny-bias/
- /api/destiny-compass
- /api/destiny-compass-ai
- /api/destiny-compass-ai/
- /api/destiny-compass/
- /api/destiny-flower
- /api/destiny-flower/
- /api/dream
- /api/dream/
- /api/edition-workshop/issue-queue
- /api/edition-workshop/test/
- /api/email-marketing/
- /api/feedback
- /api/feedback/
- /api/fortune
- /api/fortune-chat
- /api/fortune-chat/
- /api/fortune-tea-house
- /api/fortune-tea-house/
- /api/fortune/
- /api/fortune/cards
- /api/fortune/cards/
- /api/fortune/prompt-hub/generate
- /api/fortune/today-hub
- /api/fpti
- /api/fpti/
- /api/fusion-fortune
- /api/fusion-fortune/
- /api/geo
- /api/geocode
- /api/guardian
- /api/guardian/
- /api/health
- /api/health/auth-env
- /api/health/route-metrics
- /api/heukwol/
- /api/honey/attendance
- /api/human-design
- /api/human-design-report
- /api/human-design-report/
- /api/human-design/
- /api/insights
- /api/insights/
- /api/kakao-crm/
- /api/karma-destiny-ai
- /api/karma-destiny-ai/
- /api/kasi
- /api/kasi/
- /api/life-book-ai
- /api/life-book-ai/
- /api/life-calibration
- /api/life-calibration/
- /api/lifebook
- /api/lifebook/
- /api/love-secret-ai
- /api/love-secret-ai/
- /api/master-love-codex
- /api/master-love-codex/
- /api/me/access-state
- /api/me/payment-phone
- /api/music
- /api/music/
- /api/nakshatra
- /api/nakshatra-ai
- /api/nakshatra-ai/
- /api/nakshatra-premium
- /api/nakshatra-premium/
- /api/nakshatra/
- /api/naming-prompt
- /api/naming-prompt/
- /api/neo-consultations
- /api/neo-consultations/
- /api/neo-education/
- /api/neo-education/intake/
- /api/neo-operation-room
- /api/neo-operation-room/
- /api/new-year-ai
- /api/new-year-ai/
- /api/og
- /api/og/
- /api/oracle
- /api/oracle/
- /api/paid-narrative
- /api/paid-narrative/
- /api/palm
- /api/palm/
- /api/payments
- /api/payments/
- /api/payments/analytics-withdrawal
- /api/payments/birth-profile-pending
- /api/payments/birth-profile-pending/
- /api/payments/config
- /api/payments/confirm
- /api/payments/gifts/
- /api/payments/pass-offers
- /api/payments/portone/webhook
- /api/payments/prepare
- /api/payments/service-packs/
- /api/payments/subscription/confirm
- /api/payments/subscription/prepare
- /api/pdf/sukyo
- /api/pdf/sukyo/
- /api/pet-saju
- /api/pet-saju-ai
- /api/pet-saju-ai/
- /api/pet-saju/
- /api/pexels-image
- /api/popular-services
- /api/premium
- /api/premium-report
- /api/premium-report/
- /api/premium/
- /api/premium/pdf-archive
- /api/premium/pdf-archive/
- /api/premium/saju-lifebook
- /api/premium/saju-lifebook/
- /api/premium/saju/life-book
- /api/premium/saju/life-book/
- /api/profile
- /api/profile/
- /api/profiles
- /api/profiles/
- /api/recommendations
- /api/recommendations/
- /api/records
- /api/records/
- /api/relationship-boundary-test
- /api/relationship-boundary-test/
- /api/result-archive/
- /api/reviews
- /api/reviews/
- /api/rpg
- /api/rpg/
- /api/saju-compat-basic
- /api/saju-compat-basic/
- /api/saju-compat-premium
- /api/saju-compat-premium/
- /api/saju-new-year
- /api/saju-new-year/
- /api/saju/career-style
- /api/saju/section
- /api/sibyl
- /api/sibyl/
- /api/status
- /api/subscription/me
- /api/subscription/status
- /api/subscriptions
- /api/subscriptions/
- /api/sukuyo
- /api/sukuyo-compatibility-ai
- /api/sukuyo-compatibility-ai/
- /api/sukuyo/
- /api/sukyo
- /api/sukyo/
- /api/tarot
- /api/tarot/
- /api/toss/
- /api/unlocks
- /api/unlocks/
- /api/user
- /api/user/
- /api/user/destiny-profile
- /api/vedic
- /api/vedic-ai
- /api/vedic-ai/
- /api/vedic/
- /api/vedic/create-job
- /api/vedic/generate
- /api/vedic/generate-chapter
- /api/vedic/pdf/
- /api/vedic/premium/
- /api/vedic/prepare
- /api/vedic/session
- /api/version
- /api/webhooks/portone
- /api/yeongnyangi
- /api/yeongnyangi-entitlement
- /api/yeongnyangi-entitlement/
- /api/yeongnyangi/
- /api/yeoni-beauty/
- /api/yoga-guru
- /api/yoga-guru/
- /api/ziwei
- /api/ziwei-ai
- /api/ziwei-ai/
- /api/ziwei-deep-report
- /api/ziwei-deep-report/
- /api/ziwei-island
- /api/ziwei-island-ai
- /api/ziwei-island-ai/
- /api/ziwei-island-report
- /api/ziwei-island-report/
- /api/ziwei-island/
- /api/ziwei/
- /api/ziwei/daehan
- /api/ziwei/daehan/

- [worker/business-api/routes.js](../../worker/business-api/routes.js)
- [worker/neo-education/intake-routes.js](../../worker/neo-education/intake-routes.js)
- [worker/neo-education/routes.js](../../worker/neo-education/routes.js)
- [worker/payments/gift-routes.js](../../worker/payments/gift-routes.js)
- [worker/payments/index.js](../../worker/payments/index.js)
- [worker/payments/service-pack-routes.js](../../worker/payments/service-pack-routes.js)
- [worker/routes/access-state.js](../../worker/routes/access-state.js)
- [worker/routes/access.js](../../worker/routes/access.js)
- [worker/routes/activation-rewards.js](../../worker/routes/activation-rewards.js)
- [worker/routes/admin-email-marketing.js](../../worker/routes/admin-email-marketing.js)
- [worker/routes/admin-feedback.js](../../worker/routes/admin-feedback.js)
- [worker/routes/admin-hq.js](../../worker/routes/admin-hq.js)
- [worker/routes/admin-kakao-crm.js](../../worker/routes/admin-kakao-crm.js)
- [worker/routes/admin-monthly-credits.js](../../worker/routes/admin-monthly-credits.js)
- [worker/routes/admin-orders.js](../../worker/routes/admin-orders.js)
- [worker/routes/admin-recommendations.js](../../worker/routes/admin-recommendations.js)
- [worker/routes/admin-sns.js](../../worker/routes/admin-sns.js)
- [worker/routes/admin.js](../../worker/routes/admin.js)
- [worker/routes/animal-totem.js](../../worker/routes/animal-totem.js)
- [worker/routes/app-store.js](../../worker/routes/app-store.js)
- [worker/routes/astro-basic-deep.js](../../worker/routes/astro-basic-deep.js)
- [worker/routes/astro-section.js](../../worker/routes/astro-section.js)
- [worker/routes/astro-synastry.js](../../worker/routes/astro-synastry.js)
- [worker/routes/astro.js](../../worker/routes/astro.js)
- [worker/routes/astrology-ai.js](../../worker/routes/astrology-ai.js)
- [worker/routes/auth-me.js](../../worker/routes/auth-me.js)
- [worker/routes/auth.js](../../worker/routes/auth.js)
- [worker/routes/billing.js](../../worker/routes/billing.js)
- [worker/routes/career-style.js](../../worker/routes/career-style.js)
- [worker/routes/celestial-harmony.js](../../worker/routes/celestial-harmony.js)
- [worker/routes/cms.js](../../worker/routes/cms.js)
- [worker/routes/compat-result-archive.js](../../worker/routes/compat-result-archive.js)
- [worker/routes/content.js](../../worker/routes/content.js)
- [worker/routes/debug.js](../../worker/routes/debug.js)
- [worker/routes/destiny-anatomy.js](../../worker/routes/destiny-anatomy.js)
- [worker/routes/destiny-bias.js](../../worker/routes/destiny-bias.js)
- [worker/routes/destiny-compass-ai.js](../../worker/routes/destiny-compass-ai.js)
- [worker/routes/destiny-compass.js](../../worker/routes/destiny-compass.js)
- [worker/routes/destiny-flower.js](../../worker/routes/destiny-flower.js)
- [worker/routes/dream.js](../../worker/routes/dream.js)
- [worker/routes/edition-studio.js](../../worker/routes/edition-studio.js)
- [worker/routes/edition-test-records.js](../../worker/routes/edition-test-records.js)
- [worker/routes/email-marketing.js](../../worker/routes/email-marketing.js)
- [worker/routes/feedback.js](../../worker/routes/feedback.js)
- [worker/routes/fortune-chat-consultations.js](../../worker/routes/fortune-chat-consultations.js)
- [worker/routes/fortune-chat.js](../../worker/routes/fortune-chat.js)
- [worker/routes/fortune-tea-house.js](../../worker/routes/fortune-tea-house.js)
- [worker/routes/fortune-today.js](../../worker/routes/fortune-today.js)
- [worker/routes/fortune.js](../../worker/routes/fortune.js)
- [worker/routes/fpti.js](../../worker/routes/fpti.js)
- [worker/routes/fusion-fortune.js](../../worker/routes/fusion-fortune.js)
- [worker/routes/guardian-image.js](../../worker/routes/guardian-image.js)
- [worker/routes/heukwol.js](../../worker/routes/heukwol.js)
- [worker/routes/honey-unlocks.js](../../worker/routes/honey-unlocks.js)
- [worker/routes/human-design-report.js](../../worker/routes/human-design-report.js)
- [worker/routes/human-design.js](../../worker/routes/human-design.js)
- [worker/routes/insight-cards.js](../../worker/routes/insight-cards.js)
- [worker/routes/insights.js](../../worker/routes/insights.js)
- [worker/routes/kakao-crm.js](../../worker/routes/kakao-crm.js)
- [worker/routes/karma-destiny-ai.js](../../worker/routes/karma-destiny-ai.js)
- [worker/routes/kasi.js](../../worker/routes/kasi.js)
- [worker/routes/life-book-ai.js](../../worker/routes/life-book-ai.js)
- [worker/routes/life-calibration.js](../../worker/routes/life-calibration.js)
- [worker/routes/love-secret-ai.js](../../worker/routes/love-secret-ai.js)
- [worker/routes/master-love-codex.js](../../worker/routes/master-love-codex.js)
- [worker/routes/music.js](../../worker/routes/music.js)
- [worker/routes/nakshatra-ai.js](../../worker/routes/nakshatra-ai.js)
- [worker/routes/nakshatra-premium.js](../../worker/routes/nakshatra-premium.js)
- [worker/routes/nakshatra.js](../../worker/routes/nakshatra.js)
- [worker/routes/naming-prompt.js](../../worker/routes/naming-prompt.js)
- [worker/routes/neo-consultations.js](../../worker/routes/neo-consultations.js)
- [worker/routes/neo-operation-room.js](../../worker/routes/neo-operation-room.js)
- [worker/routes/neo-strategy-books.js](../../worker/routes/neo-strategy-books.js)
- [worker/routes/new-year-ai.js](../../worker/routes/new-year-ai.js)
- [worker/routes/og.js](../../worker/routes/og.js)
- [worker/routes/oracle.js](../../worker/routes/oracle.js)
- [worker/routes/paid-narrative-intent.js](../../worker/routes/paid-narrative-intent.js)
- [worker/routes/paid-narrative-retry.js](../../worker/routes/paid-narrative-retry.js)
- [worker/routes/palm.js](../../worker/routes/palm.js)
- [worker/routes/payments.js](../../worker/routes/payments.js)
- [worker/routes/pet-saju-ai.js](../../worker/routes/pet-saju-ai.js)
- [worker/routes/pet-saju.js](../../worker/routes/pet-saju.js)
- [worker/routes/popular-services.js](../../worker/routes/popular-services.js)
- [worker/routes/profile-list.js](../../worker/routes/profile-list.js)
- [worker/routes/profile.js](../../worker/routes/profile.js)
- [worker/routes/prompt-hub.js](../../worker/routes/prompt-hub.js)
- [worker/routes/recommendations.js](../../worker/routes/recommendations.js)
- [worker/routes/records.js](../../worker/routes/records.js)
- [worker/routes/relationship-boundary-test.js](../../worker/routes/relationship-boundary-test.js)
- [worker/routes/result-review.js](../../worker/routes/result-review.js)
- [worker/routes/reviews.js](../../worker/routes/reviews.js)
- [worker/routes/rpg.js](../../worker/routes/rpg.js)
- [worker/routes/saju-compat-basic.js](../../worker/routes/saju-compat-basic.js)
- [worker/routes/saju-compat-premium.js](../../worker/routes/saju-compat-premium.js)
- [worker/routes/saju-new-year.js](../../worker/routes/saju-new-year.js)
- [worker/routes/saju-section.js](../../worker/routes/saju-section.js)
- [worker/routes/sibyl.js](../../worker/routes/sibyl.js)
- [worker/routes/subscriptions.js](../../worker/routes/subscriptions.js)
- [worker/routes/sukuyo-archive.js](../../worker/routes/sukuyo-archive.js)
- [worker/routes/sukuyo-compatibility-ai.js](../../worker/routes/sukuyo-compatibility-ai.js)
- [worker/routes/sukuyo.js](../../worker/routes/sukuyo.js)
- [worker/routes/tarot.js](../../worker/routes/tarot.js)
- [worker/routes/user.js](../../worker/routes/user.js)
- [worker/routes/vedic-ai.js](../../worker/routes/vedic-ai.js)
- [worker/routes/yeongnyangi-profiles.js](../../worker/routes/yeongnyangi-profiles.js)
- [worker/routes/yeongnyangi.js](../../worker/routes/yeongnyangi.js)
- [worker/routes/yeoni-beauty.js](../../worker/routes/yeoni-beauty.js)
- [worker/routes/yoga-guru.js](../../worker/routes/yoga-guru.js)
- [worker/routes/ziwei-ai.js](../../worker/routes/ziwei-ai.js)
- [worker/routes/ziwei-daehan.js](../../worker/routes/ziwei-daehan.js)
- [worker/routes/ziwei-deep-report.js](../../worker/routes/ziwei-deep-report.js)
- [worker/routes/ziwei-island-ai.js](../../worker/routes/ziwei-island-ai.js)
- [worker/routes/ziwei-island-report.js](../../worker/routes/ziwei-island-report.js)
- [worker/routes/ziwei-island.js](../../worker/routes/ziwei-island.js)
- [worker/toss/routes.js](../../worker/toss/routes.js)

</details>

<details><summary>MongoDB 모델과 명시적 복합·단일 인덱스 선언</summary>

모델명과 schema.index의 필드 선언을 추출했다. 필드 옵션, unique·TTL·partialFilterExpression 및 동적 이름은 원본에 있다. 운영 DB에는 접속하지 않았다.

| 선언 위치 | 모델명 | 스키마별 인덱스 필드 |
| --- | --- | --- |
| [worker/lib/activation-reward-models.js](../../worker/lib/activation-reward-models.js) | ActivationReward | 스키마 필드 및 정본 참조 |
| [worker/lib/app-store-models.js](../../worker/lib/app-store-models.js) | AppPurchaseIntent | appPurchaseIntentSchema: expiresAt: 1 / appPurchaseIntentSchema: userId: 1, productId: 1, status: 1, createdAt: -1 |
| [worker/lib/email-marketing-models.js](../../worker/lib/email-marketing-models.js) | EmailMarketingPreference, EmailMarketingState | preferenceSchema: 'consent.granted': 1, lastSentAt: 1 / preferenceSchema: noticePendingAt: 1 / preferenceSchema: 'consent.granted': 1, reconfirmDueAt: 1 |
| [worker/lib/feedback-models.js](../../worker/lib/feedback-models.js) | Feedback | feedbackSchema: userId: 1, createdAt: -1 / feedbackSchema: status: 1, createdAt: -1 / feedbackSchema: status: 1, priorityRank: 1, createdAt: -1 / feedbackSchema: category: 1, status: 1, createdAt: -1 / feedbackSchema: contentHash: 1, createdAt: -1 / feedbackSchema: isPublic: 1, publishedAt: -1 |
| [worker/lib/ggul-delivery-model.js](../../worker/lib/ggul-delivery-model.js) | GgulDeliveryJob | schema: status: 1, nextAttemptAt: 1 |
| [worker/lib/ggul-prepared-model.js](../../worker/lib/ggul-prepared-model.js) | GgulPreparedDelivery | schema: state: 1, nextAttemptAt: 1 |
| [worker/lib/gift-models.js](../../worker/lib/gift-models.js) | Gift, GiftGrant, GiftClaimContext | giftSchema: claimTokenHash: 1 / giftSchema: purchaserUserId: 1, _id: -1 / giftSchema: recipientUserId: 1, _id: -1 / giftSchema: status: 1, expiresAt: 1 / giftSchema: paymentId: 1 / contextSchema: expiresAt: 1 |
| [worker/lib/insight-card-store.js](../../worker/lib/insight-card-store.js) | InsightCard | schema: expiresAt: 1 |
| [worker/lib/kakao-crm-models.js](../../worker/lib/kakao-crm-models.js) | CrmPreference, CrmRelationship, CrmCampaign | 스키마 필드 및 정본 참조 |
| [worker/lib/life-calibration-models.js](../../worker/lib/life-calibration-models.js) | LifeEvent, LifeCalibration, LifeCalibrationConsent | lifeEventSchema: userId: 1, profileId: 1 / lifeEventSchema: profileId: 1, year: 1 / lifeCalibrationSchema: userId: 1 |
| [worker/lib/llm-usage-model.js](../../worker/lib/llm-usage-model.js) | LlmUsage | llmUsageSchema: kind: 1, month: 1 |
| [worker/lib/models.js](../../worker/lib/models.js) | User, ProfileCard, BusinessCredential, BusinessMeter, Payment, AnalyticsWithdrawal, PointHistory, MonthlyCreditLedger, ContentEntitlement, BirthScopeLegacyClaim, PaymentFailureLog, PaymentWebhookEvent, CheckoutFunnelEvent, SecurityEvent, AdminAuditLog, IdempotencyKey, AbuseScore, LlmResponseCache, RefreshTokenSession, ServiceExecutionTransaction, PaidExecutionRecord, NewYearAiConsultation, KarmaDestinyAiConsultation, ZiweiAiConsultation, ZiweiCalculationPreparation, LoveSecretAiConsultation, SajuCompatPremiumConsultation, RelationshipBoundaryTest, DestinyCompassReport, ZiweiDeepReport, MasterLoveCodexSession, LifeBookAiConsultation, SukuyoCompatibilityAiConsultation, VedicAiConsultation, AstrologyAiConsultation, NeoOperationRoomConsultation, NakshatraAiConsultation, HumanDesignCalculation, HumanDesignInterpretation, HumanDesignReport, GuardianFortuneGuestUsage, GuardianFortuneAccountUsage, GuardianFortuneAnonymousMerge, FortuneChatSession, GuardianFortuneGenerationAttempt, GuardianFortuneSharedSnapshot, DestinyBiasShare, ResultSharedSnapshot, FusionFortuneGenerationAttempt, FusionFortuneConsultation, UserRpgProgress, UserDailyQuestLog, UserRpgRewardLog, DailyFortuneSubscription, Insight, ContentOverride, CmsEntry, CmsRevision, DestinyBiasCard | userSchema: "restoreCredentials.credentialId": 1 / profileCardSchema: userId: 1, profileId: 1 / profileCardSchema: userId: 1, createdAt: 1 / paymentSchema: 'consultationDispatch.dueAt': 1 / paymentSchema: userId: 1, createdAt: -1 / paymentSchema: userId: 1, idempotencyKey: 1, paymentType: 1 / pointHistorySchema: userId: 1, createdAt: -1 / pointHistorySchema: dedupeKey: 1 / pointHistorySchema: userId: 1, kind: 1, featureKey: 1, createdAt: -1 / monthlyCreditLedgerSchema: userId: 1, type: 1, sourceId: 1 / monthlyCreditLedgerSchema: userId: 1, createdAt: -1 / contentEntitlementSchema: userId: 1, profileId: 1, serviceKey: 1, contentKey: 1, scope: 1 / contentEntitlementSchema: userId: 1, serviceKey: 1, status: 1, expiresAt: 1 / contentEntitlementSchema: userId: 1, profileId: 1, featureKey: 1, contentKey: 1, scope: 1 / contentEntitlementSchema: userId: 1, birthKey: 1, serviceKey: 1, contentKey: 1 / birthScopeLegacyClaimSchema: userId: 1, sourceKind: 1, sourceId: 1 / birthScopeLegacyClaimSchema: claimId: 1 / refreshTokenSessionSchema: expiresAt: 1 / refreshTokenSessionSchema: userId: 1, revokedAt: 1, expiresAt: -1 / paymentFailureLogSchema: createdAt: -1 / paymentFailureLogSchema: source: 1, createdAt: -1 / paymentWebhookEventSchema: provider: 1, eventId: 1 / paymentWebhookEventSchema: paymentId: 1, createdAt: -1 / checkoutFunnelEventSchema: createdAt: 1 / securityEventSchema: createdAt: 1 / adminAuditLogSchema: createdAt: -1 / idempotencyKeySchema: userId: 1, endpoint: 1, keyHash: 1 / idempotencyKeySchema: expiresAt: 1 / abuseScoreSchema: subjectHash: 1, endpoint: 1, kind: 1 / abuseScoreSchema: userId: 1, endpoint: 1, updatedAt: -1 / abuseScoreSchema: expiresAt: 1 / llmResponseCacheSchema: expiresAt: 1 / serviceExecutionTransactionSchema: userId: 1, executionKey: 1 / serviceExecutionTransactionSchema: status: 1, timeoutAt: 1, nextRetryAt: 1 / serviceExecutionTransactionSchema: paymentId: 1, serviceId: 1, jobId: 1 / serviceExecutionTransactionSchema: refundIdempotencyKey: 1 / serviceExecutionTransactionSchema: retentionUntil: 1 / paidExecutionRecordSchema: userId: 1, featureId: 1, profileId: 1, requestId: 1 / paidExecutionRecordSchema: paymentId: 1 / newYearAiConsultationSchema: userId: 1, idempotencyKey: 1 / newYearAiConsultationSchema: userId: 1, createdAt: -1 / sajuCompatPremiumConsultationSchema: userId: 1, idempotencyKey: 1 / sajuCompatPremiumConsultationSchema: userId: 1, createdAt: -1 / karmaDestinyAiConsultationSchema: userId: 1, idempotencyKey: 1 / karmaDestinyAiConsultationSchema: userId: 1, createdAt: -1 / ziweiAiConsultationSchema: userId: 1, idempotencyKey: 1 / ziweiAiConsultationSchema: userId: 1, createdAt: -1 / destinyCompassReportSchema: userId: 1, idempotencyKey: 1 / destinyCompassReportSchema: userId: 1, createdAt: -1 / ziweiDeepReportSchema: userId: 1, idempotencyKey: 1 / ziweiDeepReportSchema: userId: 1, createdAt: -1 / loveSecretAiConsultationSchema: userId: 1, idempotencyKey: 1 / loveSecretAiConsultationSchema: userId: 1, attemptId: 1 / loveSecretAiConsultationSchema: userId: 1, createdAt: -1 / masterLoveCodexSchema: userId: 1, idempotencyKey: 1 / masterLoveCodexSchema: userId: 1, createdAt: -1 / lifeBookAiConsultationSchema: userId: 1, idempotencyKey: 1 / lifeBookAiConsultationSchema: userId: 1, createdAt: -1 / sukuyoCompatibilityAiConsultationSchema: userId: 1, idempotencyKey: 1 / sukuyoCompatibilityAiConsultationSchema: userId: 1, createdAt: -1 / vedicAiConsultationSchema: userId: 1, idempotencyKey: 1 / vedicAiConsultationSchema: userId: 1, createdAt: -1 / astrologyAiConsultationSchema: id: 1 / astrologyAiConsultationSchema: userId: 1, idempotencyKey: 1 / astrologyAiConsultationSchema: userId: 1, createdAt: -1 / neoOperationRoomConsultationSchema: userId: 1, idempotencyKey: 1 / neoOperationRoomConsultationSchema: userId: 1, createdAt: -1 / nakshatraAiConsultationSchema: userId: 1, idempotencyKey: 1 / nakshatraAiConsultationSchema: userId: 1, createdAt: -1 / humanDesignCalculationSchema: userId: 1, idempotencyKey: 1 / humanDesignCalculationSchema: userId: 1, inputHash: 1, calculationVersion: 1 / humanDesignCalculationSchema: userId: 1, createdAt: -1 / humanDesignInterpretationSchema: userId: 1, calculationId: 1, promptVersion: 1, locale: 1 / humanDesignInterpretationSchema: userId: 1, createdAt: -1 / humanDesignReportSchema: userId: 1, reportKey: 1 / humanDesignReportSchema: userId: 1, idempotencyKey: 1 / humanDesignReportSchema: userId: 1, createdAt: -1 / guardianFortuneAnonymousMergeSchema: userId: 1, guestIdHash: 1 / fortuneChatSessionSchema: userId: 1, updatedAt: -1 / fortuneChatSessionSchema: anonymousSessionId: 1, updatedAt: -1 / guardianFortuneGenerationAttemptSchema: expiresAt: 1 / guardianFortuneSharedSnapshotSchema: expiresAt: 1 / guardianFortuneSharedSnapshotSchema: status: 1, createdAt: -1 / resultSharedSnapshotSchema: expiresAt: 1 / resultSharedSnapshotSchema: feature: 1, createdAt: -1 / destinyBiasShareSchema: expiresAt: 1 / destinyBiasShareSchema: chemiTypeId: 1, createdAt: -1 / fusionFortuneGenerationAttemptSchema: expiresAt: 1 / fusionFortuneConsultationSchema: userId: 1, idempotencyKey: 1 / fusionFortuneConsultationSchema: userId: 1, createdAt: -1 / fusionFortuneConsultationSchema: 'followupPending.dueAt': 1 / userSchema: [`socialAccounts.${provider / userSchema: "profileSubscription.membershipCreditLots.expiresAt": 1 / userSchema: referralCode: 1 / relationshipBoundaryTestSchema: userId: 1, idempotencyKey: 1 / relationshipBoundaryTestSchema: userId: 1, createdAt: -1 / userRpgProgressSchema: userId: 1, profileId: 1 / userRpgProgressSchema: userId: 1, updatedAt: -1 / userRpgProgressSchema: userId: 1, currentLevel: 1 / userDailyQuestLogSchema: userId: 1, profileId: 1, questDateKst: 1, questId: 1 / userDailyQuestLogSchema: userId: 1, questDateKst: 1 / userDailyQuestLogSchema: userId: 1, profileId: 1, questDateKst: 1 / userRpgRewardLogSchema: userId: 1, profileId: 1, rewardType: 1, rewardKey: 1 / userRpgRewardLogSchema: userId: 1, profileId: 1, level: 1 / userRpgRewardLogSchema: userId: 1, createdAt: -1 / dailyFortuneSubscriptionSchema: isActive: 1, subDaily: 1 / insightSchema: type: 1, status: 1, updatedAt: -1 / insightSchema: type: 1, status: 1, publishedAt: -1, updatedAt: -1, createdAt: -1 / insightSchema: type: 1, status: 1, isFeatured: 1, publishedAt: -1, updatedAt: -1, createdAt: -1 / insightSchema: status: 1, updatedAt: -1 / insightSchema: category: 1, updatedAt: -1 / insightSchema: isFeatured: 1, updatedAt: -1 / contentOverrideSchema: source: 1, key: 1 / cmsEntrySchema: namespace: 1, key: 1, locale: 1 / cmsRevisionSchema: namespace: 1, key: 1, locale: 1, version: -1 / destinyBiasCardSchema: userId: 1, createdAt: -1 |
| [worker/lib/provider-health-model.js](../../worker/lib/provider-health-model.js) | ProviderHealth | 스키마 필드 및 정본 참조 |
| [worker/lib/recommendation-models.js](../../worker/lib/recommendation-models.js) | RecommendationProduct, RecommendationSetting, RecommendationMetric, RecommendationReport | 스키마 필드 및 정본 참조 |
| [worker/lib/review-models.js](../../worker/lib/review-models.js) | Review | reviewSchema: status: 1, displayedAt: -1 / reviewSchema: productId: 1, status: 1, displayedAt: -1 / reviewSchema: productId: 1, status: 1, rating: -1 / reviewSchema: "rewardMail.dueAt": 1 / reviewSchema: status: 1, createdAt: -1 / reviewSchema: userId: 1, createdAt: -1 |
| [worker/lib/snu-campus.js](../../worker/lib/snu-campus.js) | SnuCampusMember | 스키마 필드 및 정본 참조 |
| [worker/lib/snulife-code.js](../../worker/lib/snulife-code.js) | SnulifeCodeCampaign | 스키마 필드 및 정본 참조 |
| [worker/lib/yeongnyangi-models.js](../../worker/lib/yeongnyangi-models.js) | YeongnyangiRequest, YeongnyangiAnchovyAccount, YeongnyangiAnchovyLedger, YeongnyangiFreeReading | schema: userId: 1, createdAt: -1, _id: -1 / schema: 'generationCheckpoint.conversation.pending.recoverAt': 1 / schema: state: 1, completionMailSentAt: 1, completedAt: 1 |
| [worker/lib/yeongnyangi-report-share-store.js](../../worker/lib/yeongnyangi-report-share-store.js) | YeongnyangiReportShare | schema: expiresAt:1 |
| [worker/neo-consultation/capacity.js](../../worker/neo-consultation/capacity.js) | NeoEmailCapacity | 스키마 필드 및 정본 참조 |
| [worker/neo-consultation/repository.js](../../worker/neo-consultation/repository.js) | NeoEmailConsultation | 스키마 필드 및 정본 참조 |
| [worker/neo-education/models.js](../../worker/neo-education/models.js) | NeoEducationOrder | schema: featureKey: 1, status: 1, updatedAt: 1 / schema: featureKey: 1, status: 1, 'delivery.availableAt': 1 / schema: userId: 1, featureKey: 1, createdAt: -1 / schema: userId: 1, 'consent.receiptId': 1, status: 1 |
| [worker/neo-education/privacy-models.js](../../worker/neo-education/privacy-models.js) | NeoEducationSubject, NeoEducationVerification, NeoEducationConsent | subjectSchema: userId: 1, subjectId: 1 / subjectSchema: userId: 1, profileId: 1 / verificationSchema: userId: 1, verificationId: 1 / verificationSchema: userId: 1, kind: 1 / receiptSchema: userId: 1, receiptId: 1 / receiptSchema: userId: 1, subjectId: 1, status: 1 / receiptSchema: status: 1, cleanupState: 1 |
| [worker/payments/purchase-entitlement-model.js](../../worker/payments/purchase-entitlement-model.js) | PurchaseEntitlement | 스키마 필드 및 정본 참조 |
| [worker/toss/models.js](../../worker/toss/models.js) | 동적 모델명 | schema: identityId:1,ownerId:1,environment:1,sku:1,approvedPriceKRW:1,createdAt:-1,_id:-1 / schema: nativeService:1,status:1,generationStartedAt:1,createdAt:1,recoveryNextAt:1 |
| [worker/yeoni-beauty/billing.js](../../worker/yeoni-beauty/billing.js) | YeoniBeautyOrder | 스키마 필드 및 정본 참조 |

</details>

## 근거를 더 확인할 수 있는 곳

- 모델 및 프롬프트는 상품별 생성 코드와 [LLM 검수](LLM_QUALITY_AUDIT.md)를 따른다. 운영 모델·프롬프트 재정의 값은 저장된 운영 호출 증빙이 있어야 확정할 수 있다.

- 시각 자료와 설명은 [웹툰 검수](WEBTOON_ASSET_AUDIT.md), 공개 라우트의 색인·검색 의도는 [마케팅 검수](MARKETING_AUDIT.md)와 [SEO 원장](../seo/)에서 확인한다.

- 번역 사전 파일 12개는 de, en, es, fr, hi, ja, ko, ms, nl, vi, zh-cn, zh-tw다. 언어 사전 존재와 기능별 번역 제공 여부는 개별적으로 확인한다.

- 백엔드 진입과 저장 책임은 [실행 지도](../../ARCHITECTURE.md), 보관함 분리·보존은 [구매 기록 규칙](../context/library-preservation.md), Worker 배포와 예약 작업은 [worker/wrangler.toml](../../worker/wrangler.toml)에서 확인한다.
