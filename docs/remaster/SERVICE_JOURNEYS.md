# 서비스별 진입·무료 결과·보관함 재열람

2026-12-03. 서비스 ID의 분모는 [서비스 원장](SERVICE_INVENTORY.md) 첫 표의 133개다. 테스트 사용자는 합성 프로필을 사용했다. 주역 질문과 마야 날짜 선택 등 별도 표시된 결과는 실제 브라우저 조작으로 확인했다.

## 진입과 결과

| 검사 | 결과 |
|---|---|
| 직접 주소 | 105개 서비스가 서로 다른 100개 주소에 대응했다. 일반 웹 Chromium에서 102개 서비스의 목적 화면, 2개 서비스의 로그인 화면을 읽었다. 네빌 명상의 잘못된 게스트 복귀를 수정하고 새 세션에서 로그인 화면과 코스 시작을 별도로 확인했다. |
| 셸 액션 | 원장 액션 17개를 게스트로 실행해 지정된 모달 10개와 전용 경로 전환 4개를 확인했다. MBTI·전생 관상은 홈 검색 결과의 실제 버튼에서, 올림포스는 공개 서비스 주소에서 결과까지 검증했다. |
| 원장 전체 | 1차 일반 웹 검수에서 133개 모두의 진입·공유 화면·로그인·보관함을 확인했다. 후속 검수는 각 기능의 결과나 사용 동작까지 추적했다. 최종 133행의 근거를 아래 표에 연결했다. |
| 보관함 | 자미두수 15장과 종합 운세 6개 체계에서 저장된 마지막 문단까지 확인했다. 기존 구매의 기본 사주 궁합은 소유 기록 목록에서 본문 12,686자를 열고 목록으로 돌아왔다. 영냥이는 계정 전환과 보관함 스크롤 복원을 확인했다. |
| 실제 운영 | 실제 구매, 실제 모델 응답, 실제 사용자 DB, 배송·메일 도달 및 스토어 영수증은 이 검사에서 미검증이다. |

직접 화면 판정에는 열린 문서의 HTTP 응답과 화면 안의 제목 또는 표시 본문이 필요하다. 같은 주소를 사용하는 나침반 세부 상품 등은 표에 공유 화면으로 표시했다. 페이지를 불러온 결과로 유료 결과 제공, 모바일 앱 배포, 사용자별 접근을 추정하지 않았다. 셸 경로 전환은 목적 URL이 달라진 시점까지의 관찰이다.

## 실제 조작

| 서비스 | 사용자가 한 일 | 관찰 |
|---|---|---|
| 마야 달력 | 연·월·일을 2012-12-21로 선택한 뒤 22일로 변경 | 장기력이 `13.0.0.0.0`에서 `13.0.0.0.1`로 바뀌었다. |
| 수비학 타로 | 직업 질문 선택, 가명과 합성 생일 입력, 무료 덱의 다섯 자리 선택 | 서로 다른 카드 이름 다섯 개와 선택 완료 상태를 확인했다. 별도의 Ego 브라우저에서도 황제·여사제·바보·힘·교황이 표시됐다. 카드 조합은 추첨마다 달라진다. |
| 혈액형 테스트 | B형 선택, 오늘의 해석 읽기, 궁합 탭에서 AB형 선택 | 결과의 대상이 B형이고 선택한 상대가 AB형임을 화면에서 확인했다. |
| 주역 거북점 | ‘모든 운세’에서 주역 검색 후 카드 클릭, 질문 입력, 거북 등껍질 길게 누르기 | 기존 카드가 내보내기에 없는 `/oracle/juyuk/`를 열어 404를 재현했다. 실제 셸 모달을 여는 주소로 수정하고 같은 동작에서 점괘 본문 1,511자, 결제 POST 0회를 확인했다. 기존 가격 키의 무료 예외를 유지했다. [무료 이용 정책](../../lib/payment/free-fortune-policy.mjs) |
| 네빌 명상 | 게스트 새 탭에서 코스 주소 열기, 별도의 합성 로그인 고객으로 30분 코스 선택 | 게스트는 로그인 후 돌아올 주소와 쿼리를 보존했다. 로그인 고객은 등록된 무료 정책에 따른 두 코스 안내를 보고 실제 명상 타이머와 첫 지시문을 열었다. 결제 POST 0회였다. |
| 올림포스 신탁 | 게스트로 ‘오늘의 신탁만 보기’, 합성 생일 입력, ‘신탁 듣기’ 클릭 | 신탁 원문과 ‘다른 별자리 보기’가 표시됐다. 이 경로의 API 요청은 0회였다. 프로필을 가져오는 메인 셸은 별도로 세션 검증을 요구한다. |
| MBTI 동물 궁합·전생 관상 | 390×844와 1080×900에서 ‘모든 운세’의 검색 버튼과 직접 액션 주소를 각각 열기 | 수정 전 직접 주소에서는 첫 터치 전 지연 스크립트가 로드되지 않았다. 두 기능의 원본과 공개 JS를 고친 뒤 실제 Chrome 8/8 통과. INFP×ENTJ는 66%·633자, 전생 관상은 단색 합성 그림과 고정 좌표로 1,946자 ‘소금길 장사꾼’ 결과를 보였다. POST와 JS 예외 0회. 실제 얼굴 탐지 정확도는 미검증이다. |
| 기본 사주 궁합 | 합성 본인 프로필로 명식 열기, 상대 생일·08:30 입력, ‘궁합 분석하기’ 클릭 | 명리 전용 궁합 점수 68/100과 B급 미리보기를 보았다. 기존 구매의 궁합 상담은 전용 보관함에서 모의 저장본 12,686자를 다시 열었다. |
| 나의 뇌구조 | 합성 로그인 프로필로 ‘모든 운세’에서 사주 선택 → 명식 계산 → 운명 구조도 펼치기 | 수정 전 동일 사용자 ID의 계정 캐시·확인 시각이 다른 프레임에서 갱신되면 리포트가 사라졌다. 수정 후 ‘스스로 방향을 정하고 책임감으로 버티는 사람’이라는 원국 해석을 읽었다. 계정 교체·로그아웃·프로필 변경에는 읽던 카드가 다시 닫혔다. |
| 사주 결과의 세부 카드 | 합성 프로필로 무료 명식을 계산하고 여행·건강·스킬·매력·퀀텀·인간관계·이미지 프롬프트 타일을 각각 열기 | 한 브라우저에서 7/7 통과. 여행 9,452자, 건강 3,767자, 스킬 2,127자, 매력 7,183자, 퀀텀 5,809자, 인간관계 2,206자, 이미지 프롬프트 5,064자를 읽었다. 앞의 여섯 가지는 브라우저가 실제 공개 섹션 핸들러의 HTTP 모의 응답을 받아 렌더했다. 마지막 카드는 브라우저의 결정론 계산 결과다. |
| 나의 일 스타일 | 합성 프로필 두 개를 선택하고 상담 말투를 변경. 시간이 없는 프로필로 다시 열고 로그인 상태도 전환 | 360·390·430·1280px에서 무료 권한, 원래 결과와 시간 미상 안내가 표시됐다. 호출은 프로필 조회와 해당 리포트 API로 제한됐다. |
| 영냥이 오늘의 타로·모자 | 출석 권한으로 카드를 공개하고 모자를 써서 결과를 확인 | 독립 Chromium fixture에서 미로그인·날짜 상태와 카드 공개, 여섯 기숙사의 결과·건너뛰기·계정 변경·실패 처리를 각각 확인했다. |
| 무료 사주·사주 FPTI·영냥이 무료 운세 | 출생시각 있음·미상, 프로필 전환, 무료 결과 열기, 실패 후 돌아가기 | DOM fixture에서 원래 폼과 계산기 간의 입력 전달, 과거 구매 재열람, 오류·빈 상태와 늦은 응답 처리를 검사했다. 전체 상품 완료율에 더하지 않았다. |
| 자미두수 심층 리포트 | 새 문서에서 명반을 계산하고 지난 리포트를 선택·확장, 중단 후 페이지 재표시 | 390·430·1280px에서 15장 중 마지막 본문이 원래 저장본과 일치했다. 페이지 복귀·포커스·온라인·가시성·브라우저 저장 차단의 5가지 복구 조건에서 주문 변경·추가 환불은 0회였다. 합성 호출은 15회, 본문 53,620자였다. |
| 종합 운세 | 원 주문의 결과를 새 브라우저에서 읽고 마지막 문단·복귀 경로 확인 | 일반 웹에서 6개 체계·타로 6장, 본문 36,672자와 마지막 1,021자를 확인했다. 360–1440px의 7개 폭·배율 조합에서 가로 넘침 0, 5종 복귀 검증 통과. 재열람 LLM·결제·차감은 모두 0회였다. |
| 영냥이 FAQ | ‘상담이 만들어지지 않으면 어떻게 되나요?’ 열기 | 접힌 질문이 열리고 환불 관련 기존 안내 본문이 표시됐다. |

## 고객지원·운영 지표·개인정보

- 영냥이 고객센터는 자체 FAQ를 먼저 적용하고, 지급 지연 조회에는 기존 고객의 주문 목록을 읽는다. 상담 문의 링크에는 주문 참조와 상품 키를 사용한다. 모의 테스트는 FAQ 일치 시 LLM 0회, 입력 길이 제한, 호출 예산 초과·읽기 실패 시 고정 응답, 타 계정·생년월일·상담 원문 제외를 검사한다. 일반 문의는 `/contact-us/`에서 채널 대화 또는 메일 작성으로 이어진다. 실제 문의를 보내지 않았다. [고객지원 UI](../../app/yeongnyangi/_components/SupportDesk.tsx) · [고객문의 폼](../../app/contact-us/ContactForm.jsx)
- `/admin/orders/`의 제공·미제공, 환급, 주문별 실결제 사실과 보류 표시를 소스에서 확인했다. 모의 매출 검사는 미제공 매출 보류와 전액 환불, 환급 조회 실패를 확인한다. 모델별 추정 비용은 별도 사용량 집계이며 외부 인보이스, 실제 앱 전환율, 실제 주문별 이익률을 확인하지 않았다. [주문 사실 표시](../../app/admin/orders/HqOrderFacts.tsx) · [운영 매출 검사](../../__tests__/worker/ops-hq-revenue.test.js)
- 고객 보관함은 다른 소유자·불완전·실패 결과와 브랜드를 나누고, 영냥이 목록은 같은 계정의 일시 오류 때 이전 구매 결과를 보존한다. 탈퇴 계정의 결제·네오 상담 접근 거절과 결과 관리자 마스킹은 합성 계정에서 검사했다. 개인정보 삭제 처리의 실제 종결 시간·운영 보유기간·외부 공급자의 파기는 미검증이다. [보관함 검사](../../__tests__/worker/record-library.test.js) · [관리자 결과 검수](PAYMENT_AUDIT.md)

## 실행 근거

- `node docs/remaster/check-service-journeys.mjs .tmp/service-journeys.json`은 빌드한 `out/`을 사용하며, 외부 요청과 WebSocket을 막고 API에 합성 비로그인 응답만 반환한다. 원장 행별 목적지·표시 제목·화면 컨트롤 수·활성 모달을 JSON으로 남긴다.
- `node docs/remaster/check-service-journeys.mjs --free-results`의 마야·수비학 타로·혈액형·영냥이 FAQ 네 가지 화면 시나리오 통과. Windows에서는 설치된 Chromium에 맞게 `PLAYWRIGHT_BROWSERS_PATH`를 지정한다.
- 추가 시나리오는 `node docs/remaster/check-service-journeys.mjs --remaining`으로 실행한다. `--dist=<경로>`로 검사할 정적 내보내기를 선택할 수 있다. 네빌만 새로 동기화한 경우 `--remaining neville-guest neville-meditation --updated-neville`로 해당 HTML과 일반 웹 내보내기의 로그인 페이지를 함께 검증한다. 공개 정책에 등재된 사주 섹션의 본문은 동일한 Worker 핸들러를 프로세스 안에서 실행해 받는다. 기존 구매 보관함은 합성 주문과 GET 응답을 사용한다.
- 최종 통합 명령은 `node docs/remaster/check-service-journeys.mjs --dist=.tmp/standard-web-out --remaining --updated-neville --updated-brain`이다. 열 가지 시나리오 10/10과 그 안의 사주 세부 카드 7/7을 통과했다. 같은 일반 웹 내보내기의 `--free-results`는 4/4였다. 이 작업의 로컬 원자료는 저장소 루트의 `.tmp/grand-remaster-evidence/browser/service-journeys/`에 보관한다. 전체 133행은 `service-web-entries.json`, 추가 시나리오는 `service-focused-final.json`, 전생·MBTI 8개 결과는 `mbti-past-life-face.json`, 종합 운세 재열람은 `fusion-web-reopen.json`에 있다.
- `npm run sync:public` 후 `node docs/remaster/check-service-journeys.mjs --turtle`로 실제 배포용 정적 셸과 생성 원장에서 거북점 경로와 무료 결과를 다시 확인했다.
- `node --require ./scripts/lib/mock-network-guard.cjs --test`로 실행한 무료 사주·FPTI·영냥이 무료·보관함·자미두수 저장·주문내역 DOM/계약 그룹은 115/115, 고객지원 3개 파일은 15/15였다. 영냥이 일일 타로·기숙사 브라우저 그룹은 2/2였다.
- 사주 섹션 복귀, 꽃·올림포스 및 무료 결정론 해석의 이용 권한을 검증하는 네 개 Node 스위트는 37/37을 통과했다. [사주 섹션 복귀](../../__tests__/ui/saju-section-unlock-resume.behavior.test.js) · [올림포스 권한](../../__tests__/ui/flower-olympus-free-access.behavior.test.mjs)
- 뇌구조 부트, 기본 사주 궁합 흐름·저장본 렌더의 세 Node 파일은 46/46을 통과했다. 같은 소유자의 계정 캐시를 새로 쓰는 경우, 다른 소유자·프로필로 전환하거나 로그아웃하는 경우, 인증이 늦게 도착하는 경우를 포함한다. 수정된 서비스 JS는 `--remaining saju-brain --updated-brain`으로 일반 웹 내보내기에 연결해 검증했다. [뇌구조 권한·다시 열기](../../__tests__/ui/destiny-anatomy-boot.test.mjs)
- `npm run test:jest -- --runInBand --runTestsByPath`로 운영본부 매출·보관함·회원 탈퇴·탈퇴 계정 결제/네오 접근 5개 Worker 스위트에서 103/103 통과했다. 각 그룹은 다른 감사서의 수치와 중복될 수 있다.
- `node docs/remaster/check-service-journeys.mjs --serve`가 출력한 루프백 주소를 `__tests__/ui/career-style.browser.mjs`와 `scripts/verify-ziwei-deep-paid-reopen-browser.mjs`에 전달했다. 자미두수 비교 기준은 리마스터 시작 커밋 `585c84063d167e9c86ec22bfced1f34f7f903f44`이다. 예전 검증기가 참조하던 시간 입력과 fixture 의존성을 현재 계약에 맞췄다. [일 스타일](../../__tests__/ui/career-style.browser.mjs) · [자미두수](../../scripts/verify-ziwei-deep-paid-reopen-browser.mjs)
- 같은 루프백 주소로 `node --require ./scripts/lib/mock-network-guard.cjs scripts/verify-fusion-paid-reopen-browser.mjs <주소> .tmp/fusion-remaster-journey` 실행 결과는 일반 웹에서 종료 코드 0이다. Android 앱용 내보내기를 데스크톱 브라우저로 연 별도 실행에서는 마지막 오류 검사에 React 수화 오류 418이 기록됐다. [종합 운세 재열람](../../scripts/verify-fusion-paid-reopen-browser.mjs)

## 133개 서비스별 증거

서비스별 최종 확인 범위는 **133/133개**다. 운세·해석 109개에서 본문·카드·명식·저장본을, 연재·게임·활동 15개에서 읽기·진행·재개 동작을, 지원·도구 9개에서 조회·설정·실행 결과를 확인했다. 일반 웹·원본 셸·독립 Chromium 컴포넌트에서 확인한 고유 서비스는 55개다. 같은 ID를 여러 환경에서 확인했을 때 전체 수에는 한 번만 반영했다. 공개 AIT는 배포용 토스 파일을 브라우저에서 연 결과다. 모의 SDK와 비공개 AIT는 합성 계정·주문으로 실행했다. 실제 고객의 거래와 모든 플랫폼 조합은 별도 검증이 필요하다. [서비스별 조작과 원자료 색인](../../.tmp/grand-remaster-evidence/browser/service-journeys/cross-platform-depth.json)

일반 웹에서는 숙요점 27수의 독서와 저장, 영냥이 사주 고등어의 기존 5장(1,364자), 호라리 서울 질문 차트와 프롬프트(7,169자), 네오 교육 상담의 11장(5,614자), 양력·음력 입력과 로그인 게이트를 구분해 검사했다. 앱에서는 상담 7종의 입력으로 모의 주문을 완료한 뒤 앱 재진입과 계정 전환을 검증했다. 서비스별 링크는 전달 폴더에서 실행 로그로 열린다. [일반 웹 재현 스크립트](check-service-journeys.mjs) · [토스 브라우저 검수 소스](../../apps/toss/test/)

무료 정책·홈 표기·판매 원장을 같은 ID별로 대조하면, 무료/무료 시작 근거만 있는 서비스 59개, 현재 유료 상품 근거만 있는 서비스 34개, 양쪽 7개, 추가 판정이 필요한 항목 33개다. 무료 또는 무료 시작 근거가 있는 서비스는 66개, 신규 유료 상품 근거가 있는 서비스는 41개다. 무료와 유료가 함께 있는 ID는 휴먼 디자인·음악·작명·손금·기본 사주 궁합 무료 입구·사주 수호신·영냥이다. 종료된 판매나 등록용 키를 신규 상품으로 세지 않았다. 각 행의 근거 파일은 `.tmp/grand-remaster-evidence/browser/service-journeys/service-policy-coverage.json`이다.

| 서비스 ID | 1차 진입 | 직접 주소 또는 확인한 셸 대상 | 상세 시나리오 | 결과나 도구 동작을 확인한 환경 |
|---|---|---|---|---|
| `animal-destiny` | 직접 화면 | `/saju/animal-destiny/` | — | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/animal-destiny.log) |
| `animal-totem` | 셸 모달 | `animalTotemOverlay` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/totem.log) |
| `astrology` | 셸 모달 | `astroModalOverlay` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/agent-fixes/guest-calculators-stable.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/astro-reading.log) |
| `astrology-ai` | 직접 화면 | `/astrology-ai` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-verified-experts/expert-purchase.log) |
| `bias-destiny` | 직접 화면 | `/saju/destiny-bias` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/remaining-commerce-and-readings.json) |
| `blood-type` | 직접 화면 | `/blood-type-app` | B형 리딩 열기와 AB형 궁합 선택 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `business-api` | 직접 화면 | `/business/api/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/remaining-commerce-and-readings.json) |
| `career-style` | 직접 화면 | `/saju/career-style/` | 두 합성 프로필·시간 미상, 결과와 재로그인 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-verified-experts/studio-career.log) |
| `consultation-webtoons` | 직접 화면 | `/consultations/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `cosmic-soul-meditation` | 로그인 화면 | `/cosmic-soul-meditation.html` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-cosmic.log) |
| `destiny-compass` | 직접 화면 | `/destiny-compass/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-compass.log) |
| `destiny-compass-crossroads` | 공유 화면 | `/destiny-compass/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-compass.log) |
| `destiny-compass-deep-report` | 공유 화면 | `/destiny-compass/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-compass.log) |
| `destiny-compass-future-sim` | 공유 화면 | `/destiny-compass/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-compass.log) |
| `destiny-compass-life-voyage` | 공유 화면 | `/destiny-compass/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-compass.log) |
| `destiny-meeting-place` | 직접 화면 | `/saju/destiny-meeting-place` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/meeting-place.log) |
| `destiny-poker` | 직접 화면 | `/destiny-poker` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `dream` | 직접 화면 | `/dream/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `dream-psycho-analysis` | 셸 모달 | `psychoDreamModalOverlay` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-final-qa/dream.log) |
| `energy-travel` | 프로필 결과 카드 | `energyCoordCard` | 실제 공개 계산의 에너지 원정 리포트 9,452자 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/sections.log) |
| `face-reading` | 직접 화면 | `/animal/physio` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/face.log) |
| `famous-saju` | 직접 화면 | `/insights/famous-saju/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `flower` | 직접 화면 | `/flower/` | — | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/flower-studio.log) |
| `fortune-chat` | 직접 화면 | `/fortune-chat/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/letter.log) |
| `fortune-fish` | 직접 화면 | `/fortune-teller-fish` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `fortune-prompt-hub` | 직접 화면 | `/fortune/prompt-hub/` | — | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/prompt-hub.log) |
| `fortune-tea-house` | 직접 화면 | `/fortune-tea-house/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/room-tea.log) |
| `free-fortune-index` | 직접 화면 | `/free/` | — | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/free-hub.log) |
| `fusion-fortune` | 저장본 다시 읽기 | `/fusion-fortune/` | 36,672자·마지막 문단 표시. 추가 모델 호출·결제·차감 0 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-verified-experts/expert-purchase.log) |
| `geomancy-oracle` | 셸 경로 전환 | `/geomancy-oracle-v4.html` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-after-navigation/geomancy.log) |
| `health-rhythm` | 프로필 결과 카드 | `healthReportCard` | 실제 공개 계산의 명리 헬스 리포트 3,767자 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/sections.log) |
| `heukwol-consult` | 직접 화면 | `/heukwol/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/heukwol.log) |
| `heukwol-story` | 직접 화면 | `/heukwol/#heukwol-story` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `home-widget` | 직접 화면 | `/app/home-widget/` | — | [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/widget.log) |
| `human-design` | 직접 화면 | `/human-design/` | — | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/human-design.log) |
| `hwatu-life` | 직접 화면 | `/oracle/hwatu-life/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `ifa-oracle` | 직접 화면 | `/ifa-oracle.html` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `island-consult` | 직접 화면 | `/island-consult/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-results-owned.json) |
| `juyuk-turtle` | 셸 모달 | `juyukModalOverlay` | 홈의 깨진 링크를 재현. 셸에서 질문·길게 누르기·점괘 본문 확인 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-turtle.log) |
| `karma-destiny-ai` | 직접 화면 | `/karma-destiny-ai/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-verified-experts/expert-purchase.log) |
| `kemet-oracle` | 셸 모달 | `kemetOracleOverlay` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-kemet.log) |
| `lenormand-six` | 공유 화면 | `/tarot/prompt-maker/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `life-book-ai` | 직접 화면 | `/life-book-ai/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/life-reading.log) |
| `life-fortune-report` | 직접 화면 | `/premium-unlock/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/life-reading.log) |
| `life-skill-tree` | 프로필 결과 카드 | `skillTreeCard` | 실제 공개 계산의 스킬 트리 2,127자 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/sections.log) |
| `love-code` | 직접 화면 | `/saju/love-simulation/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/agent-fixes/love-code-stable.log) |
| `love-secret-ai` | 직접 화면 | `/love-secret-ai/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-verified-experts/expert-purchase.log) |
| `luck-sync-diary` | 직접 화면 | `/diary/` | — | [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/agent-fixes/diary-secret-public.log) |
| `manse` | 직접 화면 | `/manse/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/agent-fixes/guest-calculators-stable.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/free-calculations.log) |
| `master-love-codex` | 직접 화면 | `/master-love-codex/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/codex.log) |
| `master-love-codex-compat` | 공유 화면 | `/master-love-codex/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/codex.log) |
| `maya` | 직접 화면 | `/maya/` | 선택일을 바꿔 장기력 13.0.0.0.0과 다음 날 확인 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `mbti-animal-compat` | 무료 결과 | 모든 운세 → MBTI → `openMbtiModal` | INFP × ENTJ, 66%, 633자 | [웹·원본 셸](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `mini-games` | 직접 화면 | `/mini-games/` | — | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/mini-games.log) |
| `moonlit-lotus` | 직접 화면 | `/moonlit-lotus/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `music` | 직접 화면 | `/music/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `nakshatra` | 직접 화면 | `/nakshatra/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-mansion-reading.log) |
| `nakshatra-ai` | 직접 화면 | `/nakshatra/ai` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-mansion-ai.log) |
| `nakshatra-compat` | 직접 화면 | `/nakshatra/compat/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-mansion-reading.log) |
| `nakshatra-dasha-map` | 직접 화면 | `/nakshatra/dasha-map/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-final-qa/studio-mansion-reports.log) |
| `nakshatra-lord-report` | 직접 화면 | `/nakshatra/lord-report/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-final-qa/studio-mansion-reports.log) |
| `nakshatra-muhurta` | 직접 화면 | `/nakshatra/muhurta/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-final-qa/studio-mansion-reports.log) |
| `nakshatra-vvip-codex` | 직접 화면 | `/nakshatra/vvip` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-final-qa/studio-mansion-reports.log) |
| `naming-ai` | 직접 화면 | `/naming-ai/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/naming.log) |
| `neo-consultation` | 직접 화면 | `/neo-consultation/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/neo-email.log) |
| `neo-education` | 직접 화면 | `/neo-education/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-results-owned.json) |
| `neo-letter` | 공유 화면 | `/fortune-chat/?character=neo` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/letter.log) |
| `neo-operation-room` | 직접 화면 | `/neo-operation-room/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/room-neo.log) |
| `neville-meditation` | 로그인 복귀·무료 실습 | `/neville-meditation.html` | 익명 복귀 주소, 계정 사용 시 30분 코스 시작 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-neville.log) |
| `new-year-ai` | 직접 화면 | `/new-year-ai-consultation/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-verified-experts/expert-purchase.log) |
| `novel` | 직접 화면 | `/codedestiny-novel.html` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `olympus-oracle` | 무료 결과 | `/olympus/` | 게스트 생일 입력 → 오늘의 신탁, API 0회 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-olympus.log) |
| `omikuji` | 직접 화면 | `/emoi_omikuji_v2.html` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `palm-reading` | 직접 화면 | `/palm-reading` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/palm.log) |
| `past-life-face` | 합성 이미지 결과 | 모든 운세 → 전생 → `openPastLifeFaceApp` | 전생 관상 전용 사진 선택창. 고정 좌표 결과 1,946자 | [웹·원본 셸](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/face.log) |
| `personal-charm` | 프로필 결과 카드 | `specialCharmCard` | 실제 공개 계산의 매력 풀이 7,183자 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/sections.log) |
| `pet-saju` | 직접 화면 | `/pet-saju.html` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/agent-fixes/guest-calculators-stable.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/free-calculations.log) |
| `physiognomy` | 직접 화면 | `/physiognomy/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/face.log) |
| `points` | 직접 화면 | `/points/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/remaining-commerce-and-readings.json) |
| `psychotest` | 직접 화면 | `/psychotest/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `quantum-saju` | 프로필 결과 카드 | `quantumCard` | 실제 공개 계산의 퀀텀 명리 5,809자 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/sections.log) |
| `records` | 직접 화면 | `/records/` | 브랜드·소유자·완료 상태별 저장 목록을 모의 데이터로 검증 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/remaining-commerce-and-readings.json) |
| `relationship-boundaries` | 프로필 결과 카드 | `villainCard` | 실제 공개 계산의 관계 패턴 2,206자 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `relationship-boundary-test` | 직접 화면 | `/relationship-boundary-test/` | — | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/paid-family-relationship.log) |
| `royal-tea-oracle` | 셸 경로 전환 | `/royal-tea-oracle.html` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-royal-tea.log) |
| `saju` | 직접 화면 | `/saju/basic/play` | DOM에서 출생 날짜·달력·시간 선택 후 원래 계산 입력/결과 연결 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/sections.log) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/saju-dashboard.log) |
| `saju-brain` | 프로필 결과 카드 | 모든 운세 → 사주 → `destinyAnatomyCard` | 같은 계정 캐시 갱신 뒤에도 운명 구조도 제목·원국별 한 줄 풀이 표시 | [웹·원본 셸](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/free-hub.log) |
| `saju-compat-basic-free` | 무료 미리보기 | 사주 결과 → `compatCard` | 상대 생일 입력 후 68/100·B급 | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/free-hub.log) |
| `saju-compat-premium` | 직접 화면 | `/saju/compatibility/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-results-owned.json) |
| `saju-compatibility` | 소유 보관함 재열람 | `/ggulggul/?action=openSajuCompatArchive` | 원 구매의 모의 기록 12,686자, 상세 → 목록 복귀 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `saju-crystals` | 직접 화면 | `/saju/crystals/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/remaining-commerce-and-readings.json) |
| `saju-fpti` | 직접 화면 | `/saju-fpti/` | 합성 프로필 무료 결과, 과거 구매 결과와 소유자 전환 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/fpti-deep.log) |
| `saju-guardian` | 직접 화면 | `/saju-guardian` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-after-navigation/birth-readings.log) |
| `saju-image-prompts` | 프로필 결과 카드 | `aiPromptCard` | 물상·아바타 등 사주 이미지 프롬프트 5,064자. 외부 이미지 생성 미실행 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/saju-dashboard.log) |
| `saju-recipe-comics` | 직접 화면 | `/recipes/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `saju-sibyl` | 직접 화면 | `/saju/sibyl/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/agent-fixes/sibyl-public-stable.log) |
| `secret-house` | 직접 화면 | `/secret-house_real.html` | — | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/star-and-secret/secret-house.log) |
| `stonehenge-runes` | 셸 경로 전환 | `/oracle/rune/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `sukuyo` | 셸 모달 | `sukuyoModalOverlay` | — | [웹·원본 셸](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `sukuyo-compatibility-ai` | 직접 화면 | `/sukuyo-compatibility-ai/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-after-navigation/sukuyo-expert.log) |
| `tarot` | 셸 모달 | `tarotModalOverlay` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/core-tarot.log) |
| `tarot-celestial-harmony` | 직접 화면 | `/celestial-harmony.html` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `tarot-crystal-soul` | 직접 화면 | `/tarot/crystal-soul/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `tarot-healing` | 직접 화면 | `/tarot/healing/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/core-tarot.log) |
| `tarot-ijik` | 직접 화면 | `/tarot-ijik.html` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `tarot-love-relationship` | 셸 모달 | `tarotLoveOverlay` | — | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/paid-tarot-relationship.log) |
| `tarot-mindscan` | 직접 화면 | `/tarot/mindscan/` | — | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/paid-tarot-mindscan.log) |
| `tarot-numerology` | 직접 화면 | `/tarot/numerology/` | 직업 질문·생일 입력, 5장 선택과 카드명 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `tarot-prompt-maker` | 직접 화면 | `/tarot/prompt-maker` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-after-navigation/paid-tarot.log) |
| `tarot-reunion` | 셸 모달 | `tarotReunionOverlay` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `tarot-self-esteem` | 직접 화면 | `/tarot/self-esteem/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/core-tarot.log) |
| `tarot-year-fortune` | 셸 모달 | `tarotYearFortuneOverlay` | — | [Android 설치본](../../.tmp/grand-remaster-evidence/android/optimized-year-outcomes.json) |
| `tin-oracle` | 직접 화면 | `/oracle/sikojen-povailu/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `today-hub` | 직접 화면 | `/today/` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-final-qa/studio-today.log) |
| `vedic` | 셸 경로 전환 | `/vedic-astrology.html` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/agent-fixes/guest-calculators-stable.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/vedic-reading.log) |
| `vedic-ai` | 직접 화면 | `/vedic-ai` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-verified-experts/expert-purchase.log) |
| `yeon-star-hug` | 직접 화면 | `/yeon-star-hug/` | — | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/star-and-secret/yeon-star-hug.log) |
| `yeongnyangi` | 직접 화면 | `/yeongnyangi/` | 16종 무료 운세의 선택 화면·질문 폼·모의 결과 경로 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/yeongnyangi-spread.log) |
| `yeongnyangi-daily` | 공유 화면 | `/yeongnyangi/room/#daily` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/yeongnyangi-products.log) |
| `yeongnyangi-faq` | 직접 화면 | `/yeongnyangi/faq/` | 환불·생성 실패 질문 펼치기 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `yeongnyangi-horary` | 공유 화면 | `/yeongnyangi/fortune/?mode=horary` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/question-sky.log) |
| `yeongnyangi-library` | 직접 화면 | `/yeongnyangi/library/` | 소유 계정의 저장 항목과 스크롤 복원, 타 계정 분리 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/yeongnyangi-products.log) |
| `yeongnyangi-prashna` | 공유 화면 | `/yeongnyangi/fortune/?mode=prashna` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/question-sky.log) |
| `yeongnyangi-room` | 직접 화면 | `/yeongnyangi/room/` | — | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/yeongnyangi-room.log) |
| `yeongnyangi-room-daily-tarot` | 직접 화면 | `/yeongnyangi/room/#daily-tarot` | 출석 권한 확인과 카드 공개, 날짜별 상태 | [독립 컴포넌트](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `yeongnyangi-season` | 직접 화면 | `/yeongnyangi/season-1/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-season.log) |
| `yeongnyangi-sorting-hat` | 화면·앵커·결과 | `/yeongnyangi/room/#sorting-hat` | 일반 웹에서 앵커, 여섯 기숙사 결과와 재선택 | [독립 컴포넌트](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `yeoni-beauty` | 직접 화면 | `/yeoni-beauty/` | — | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-results-owned.json) |
| `yoga-guru` | 로그인 화면 | `/yoga-guru.html` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-yoga.log) |
| `ziwei` | 직접 화면 | `/ziwei/chart` | 합성 출생 시각으로 명반 계산 | [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/sections.log) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-final-qa/studio-ziwei-deep.log) |
| `ziwei-ai` | 직접 화면 | `/ziwei-ai` | — | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-verified-experts/expert-purchase.log) |
| `ziwei-deep-report` | 별도 브라우저 검사 | — | 15장 합성 저장본 재열람과 중단 후 복구 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-final-qa/studio-ziwei-deep.log) |
| `ziwei-island` | 직접 화면 | `/destiny-island.html` | — | [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/island.log) |
