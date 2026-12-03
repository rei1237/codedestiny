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

| 서비스 ID | 1차 진입 | 직접 주소 또는 확인한 셸 대상 | 확인한 조작과 결과 | 결과나 도구 동작을 확인한 환경 |
|---|---|---|---|---|
| `animal-destiny` | 직접 화면 | `/saju/animal-destiny/` | 윤달·시간 미상 동물 명식에서 10개 탭과 6개 장을 열고 궁합과 입력 화면으로 돌아감 | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/animal-destiny.log) |
| `animal-totem` | 셸 모달 | `animalTotemOverlay` | 심화 토템 입력 복원, 모의 구매, 생성 중 이탈, 구매기록에서 같은 원문·1회 생성, 다른 계정 차단 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/totem.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/native-report-totem-basic.log) |
| `astrology` | 셸 모달 | `astroModalOverlay` | 게스트가 행성 차트와 공개 점성술 리포트를 읽음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/agent-fixes/guest-calculators-stable.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/astro-reading.log) |
| `astrology-ai` | 직접 화면 | `/astrology-ai` | 상담별 원래 폼을 작성해 모의 주문·생성을 각 1회 완료하고, 앱 재진입 후 같은 원문과 다른 계정 차단을 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-verified-experts/expert-purchase.log) |
| `bias-destiny` | 직접 화면 | `/saju/destiny-bias` | 최애 멤버 검색 후 합성 생일로 케미를 계산하고 멤버 이름·점수·본문을 확인했다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/remaining-commerce-and-readings.json) |
| `blood-type` | 직접 화면 | `/blood-type-app` | B형의 오늘 해석을 열고 궁합 탭에서 상대 AB형을 선택했다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `business-api` | 직접 화면 | `/business/api/` | 기업 API의 상품을 직접 바꾸며 가상 입력과 공개 응답 JSON 예시를 읽었다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/remaining-commerce-and-readings.json) |
| `career-style` | 직접 화면 | `/saju/career-style/` | 두 합성 프로필과 시간 미상으로 기존 허용 상태에서 개인 결과와 재로그인 UI를 검증했다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-verified-experts/studio-career.log) |
| `consultation-webtoons` | 직접 화면 | `/consultations/` | 서가 → 운명의 찻집 작품 → 첫 컷부터 마지막 10컷까지 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/agent-fixes/private-ritual-final-verification.json) |
| `cosmic-soul-meditation` | 로그인 화면 | `/cosmic-soul-meditation.html` | 두 수련 프로그램에서 의도·단계 안내·완료를 거쳐 기록을 다시 열고 두 이용자의 일지를 구분 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-cosmic.log) |
| `destiny-compass` | 직접 화면 | `/destiny-compass/` | 공개 지도와 무료 명식을 열고 로그인 후 확장 메뉴로 이동 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-compass.log) |
| `destiny-compass-crossroads` | 공유 화면 | `/destiny-compass/` | 로그인 프로필의 무료 갈림길 선택을 열어 비교 결과를 읽음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-compass.log) |
| `destiny-compass-deep-report` | 공유 화면 | `/destiny-compass/` | 모의 심화 구매 1건으로 저장한 10장을 재시작 후 다시 읽고 다른 계정의 접근을 차단 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-compass.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/extended-report-compass.log) |
| `destiny-compass-future-sim` | 공유 화면 | `/destiny-compass/` | 같은 로그인 프로필에서 미래 시뮬레이션을 실행해 결과를 읽음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-compass.log) |
| `destiny-compass-life-voyage` | 공유 화면 | `/destiny-compass/` | 같은 프로필의 인생 항로를 열어 무료 확장 결과를 읽음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-compass.log) |
| `destiny-meeting-place` | 직접 화면 | `/saju/destiny-meeting-place` | 출생 정보를 넣어 만남 장소와 개인 프롬프트를 읽고 입력 화면으로 복귀 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/meeting-place.log) |
| `destiny-poker` | 직접 화면 | `/destiny-poker` | 왕게임 → 두 번째 왕 카드 → 마스터 메시지와 두 장의 지침 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `dream` | 직접 화면 | `/dream/` | 게스트가 꿈을 적고 1~5장 카드·뜻·복사할 수 있는 프롬프트를 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `dream-psycho-analysis` | 셸 모달 | `psychoDreamModalOverlay` | 꿈 입력 복원, 모의 구매, 장 저장 후 이탈, 구매기록에서 같은 원문·1회 생성, 다른 계정 차단 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-final-qa/dream.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/native-report-dream.log) |
| `energy-travel` | 프로필 결과 카드 | `energyCoordCard` | 출생 프로필의 홈 사주 대시보드에서 카드를 직접 열어 로컬 공개 산출 본문 9,427자를 확인했다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/sections.log) |
| `face-reading` | 직접 화면 | `/animal/physio` | 합성 그림의 27개 유형 분류·얼굴 요소 다섯 가지와 점·궁합을 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/face.log) |
| `famous-saju` | 직접 화면 | `/insights/famous-saju/` | 유명인 색인 → 세종대왕 → 인물별 생애와 명식 해설 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `flower` | 직접 화면 | `/flower/` | 꽃 네 종류의 이름·관계 해석·학명·프롬프트를 읽고 개화 기록 및 계정별 분리를 확인 | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/flower-studio.log) |
| `fortune-chat` | 직접 화면 | `/fortune-chat/` | 연이의 편지 입력과 모의 주문에서 편지 원문을 저장하고 같은 상담자의 기록으로 복귀 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/letter.log) |
| `fortune-fish` | 직접 화면 | `/fortune-teller-fish` | 물고기 움직임을 읽고 해석·오늘 할 일 확인 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `fortune-prompt-hub` | 직접 화면 | `/fortune/prompt-hub/` | 질문 프롬프트를 만들고 보관한 문장을 다시 열어 두 계정의 저장 기록을 대조 | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/prompt-hub.log) |
| `fortune-tea-house` | 직접 화면 | `/fortune-tea-house/` | 찻집에서 원래 사주 입력을 넣고 모의 주문과 생성 각 1회 뒤 꿀꿀운세 구매 기록에서 같은 원문을 읽음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/room-tea.log) |
| `free-fortune-index` | 직접 화면 | `/free/` | 무료 카드 모음을 열어 각 목적지에 들어갔다가 돌아오고 궁합 입력·결과도 확인 | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/free-hub.log) |
| `fusion-fortune` | 저장본 다시 읽기 | `/fusion-fortune/` | 6개 체계와 타로 6장의 모의 저장본 36,672자, 마지막 문단 1,021자를 새 세션으로 열었다. 결제·차감·새 LLM 0. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-verified-experts/expert-purchase.log) |
| `geomancy-oracle` | 셸 경로 전환 | `/geomancy-oracle-v4.html` | 흙점 입력 복원, 모의 구매, 장 저장 후 이탈, 구매기록에서 같은 원문·1회 생성, 다른 계정 차단 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-after-navigation/geomancy.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/native-report-geomancy.log) |
| `health-rhythm` | 프로필 결과 카드 | `healthReportCard` | 출생 프로필의 홈 사주 대시보드에서 카드를 직접 열어 로컬 공개 산출 본문 3,767자를 확인했다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/sections.log) |
| `heukwol-consult` | 직접 화면 | `/heukwol/` | 흑월 홈 → 로그인·출생 시각 입력·질문 → 가상 결제 → 진행 중 닫기 → 구매 기록 → 원문 재열람 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/heukwol.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/native-report-heukwol.log) |
| `heukwol-story` | 직접 화면 | `/heukwol/#heukwol-story` | 이야기 읽기 → 흑월의 경고 서장 → 마지막 컷 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `home-widget` | 직접 화면 | `/app/home-widget/` | 두 캐릭터와 여섯 미리보기 설정을 조작해 위젯 그림을 확인 | [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/widget.log) |
| `human-design` | 직접 화면 | `/human-design/` | 프로필·무료 안내·모의 구매를 거쳐 18개 장과 구매 보관함 원문을 확인 | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/human-design.log) |
| `hwatu-life` | 직접 화면 | `/oracle/hwatu-life/` | 화투 실행 → 인생 패 → 7문항 → 해당 패·성향·상세 운세 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `ifa-oracle` | 직접 화면 | `/ifa-oracle.html` | 재물·사업 → 씨앗 던지기 → 오두 번호·해석 전체(브라우저 시간 경과) | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `island-consult` | 직접 화면 | `/island-consult/` | 합성 구매자 주문 주소 → 저장 본문 → 보관함 또는 무료 섬 복귀 → 같은 원문 재열람 · 저장 원문 10자 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-results-owned.json) |
| `juyuk-turtle` | 셸 모달 | `juyukModalOverlay` | 홈의 모든 운세→주역→질문→거북 등껍질 길게 누르기. 공개 점괘 1,511자가 표시됐다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-turtle.log) |
| `karma-destiny-ai` | 직접 화면 | `/karma-destiny-ai/` | 상담별 원래 폼을 작성해 모의 주문·생성을 각 1회 완료하고, 앱 재진입 후 같은 원문과 다른 계정 차단을 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-verified-experts/expert-purchase.log) |
| `kemet-oracle` | 셸 모달 | `kemetOracleOverlay` | 세 질문 주제에서 12장 중 세 장을 선택·재선택하고 과거·현재·미래 해석과 종합을 읽음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-kemet.log) |
| `lenormand-six` | 공유 화면 | `/tarot/prompt-maker/` | 질문 입력→36장에서 6장을 직접 뽑아 원 질문이 담긴 무료 프롬프트 1,854자를 표시했다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `life-book-ai` | 직접 화면 | `/life-book-ai/` | 인생의 서 전용 모의 결제를 거쳐 저장된 결과를 다시 열고 다른 계정 접근을 차단 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/life-reading.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/native-report-life-book.log) |
| `life-fortune-report` | 직접 화면 | `/premium-unlock/` | 인생 총운 전용 모의 결제를 거쳐 저장된 리포트를 다시 열고 다른 계정 접근을 차단 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/life-reading.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/native-report-life-fortune.log) |
| `life-skill-tree` | 프로필 결과 카드 | `skillTreeCard` | 출생 프로필의 홈 사주 대시보드에서 카드를 직접 열어 로컬 공개 산출 본문 2,127자를 확인했다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/sections.log) |
| `love-code` | 직접 화면 | `/saju/love-simulation/` | 공개 게임 목록의 노출 범위를 확인하고 직접 기능에서 16명, 20장면과 개인 결말을 읽었다. | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/agent-fixes/love-code-stable.log) |
| `love-secret-ai` | 직접 화면 | `/love-secret-ai/` | 상담별 원래 폼을 작성해 모의 주문·생성을 각 1회 완료하고, 앱 재진입 후 같은 원문과 다른 계정 차단을 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-verified-experts/expert-purchase.log) |
| `luck-sync-diary` | 직접 화면 | `/diary/` | 홈에서 일기·할 일을 저장하고 날짜·통계·목록을 통해 기록을 다시 열었다. | [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/agent-fixes/diary-secret-public.log) |
| `manse` | 직접 화면 | `/manse/` | 게스트가 실제 만세력 입력 폼에서 명식의 기둥을 계산 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/agent-fixes/guest-calculators-stable.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/free-calculations.log) |
| `master-love-codex` | 직접 화면 | `/master-love-codex/` | 개인판 입력·전용 모의 주문·생성 1회 후 앱 재시작을 거쳐 원문 복원 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/codex.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/native-report-codex.log) |
| `master-love-codex-compat` | 공유 화면 | `/master-love-codex/` | 궁합판 입력·별도 모의 상품·생성 1회 후 원문 복원과 계정 분리 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/codex.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/native-report-codex-compat.log) |
| `maya` | 직접 화면 | `/maya/` | 2012-12-21과 22일을 선택해 장기력 13.0.0.0.0 및 13.0.0.0.1을 확인했다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/maya-free.log) |
| `mbti-animal-compat` | 무료 결과 | 모든 운세 → MBTI → `openMbtiModal` | 모바일/데스크톱의 홈 검색과 직접 URL에서 INFP×ENTJ 결과 66%·633자를 확인했다. | [웹·원본 셸](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `mini-games` | 직접 화면 | `/mini-games/` | 9개 게임 목적지를 열고 물고기 결과·혈액형 4면·화투 7문항·포커 4딜러를 확인 | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/mini-games.log) |
| `moonlit-lotus` | 직접 화면 | `/moonlit-lotus/` | 참배 시작 → 호흡·향·절의 기본 건너뛰기 → 합성 소원 봉헌 → 회향 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/agent-fixes/private-ritual-final-verification.json) |
| `music` | 직접 화면 | `/music/` | 달빛 플레이리스트 → 첫 곡 가사 열기 → 해당 곡 가사 전문 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `nakshatra` | 직접 화면 | `/nakshatra/` | 태어난 날의 별자리 다섯 주제와 근거를 게스트로 읽음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-mansion-reading.log) |
| `nakshatra-ai` | 직접 화면 | `/nakshatra/ai` | 두 별의 질문과 출생 입력을 보존하고 모의 주문·중도 이탈 후 저장 결과로 복귀 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-mansion-ai.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/extended-report-nakshatra.log) |
| `nakshatra-compat` | 직접 화면 | `/nakshatra/compat/` | 두 출생 정보를 넣고 쿠타 궁합 8개 항목과 관계 해석을 읽음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-mansion-reading.log) |
| `nakshatra-dasha-map` | 직접 화면 | `/nakshatra/dasha-map/` | 대주기와 표시 기간에 겹치는 하위 주기 목록을 펼쳐 읽음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-final-qa/studio-mansion-reports.log) |
| `nakshatra-lord-report` | 직접 화면 | `/nakshatra/lord-report/` | 주인 행성의 11개 해설 구간을 열어 읽음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-final-qa/studio-mansion-reports.log) |
| `nakshatra-muhurta` | 직접 화면 | `/nakshatra/muhurta/` | 여섯 목적 중 택일 기준을 적용해 60일 결과를 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-final-qa/studio-mansion-reports.log) |
| `nakshatra-vvip-codex` | 직접 화면 | `/nakshatra/vvip` | VVIP 리포트 5개 장과 27개 별자리 자료를 열어 읽음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-final-qa/studio-mansion-reports.log) |
| `naming-ai` | 직접 화면 | `/naming-ai/` | 게스트 작명 초안, 출생·선호 입력, 가상구매, 생성 중 이탈·기록 재개, 동일 보관 원문, 다른 계정 차단 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/naming.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/native-report-naming.log) |
| `neo-consultation` | 직접 화면 | `/neo-consultation/` | 모의 이메일 견적→접수→저장된 질문 재열람, 같은 기기 다른 계정 차단, 실메일·웹 결제 없음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/neo-email.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/neo-email.log) |
| `neo-education` | 직접 화면 | `/neo-education/` | 합성 구매자 주문 주소 → 저장 본문 → 보관함 또는 무료 섬 복귀 → 같은 원문 재열람 · 저장 원문 5614자 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-results-owned.json) |
| `neo-letter` | 공유 화면 | `/fortune-chat/?character=neo` | 네오의 편지 입력과 모의 주문에서 편지 원문을 저장하고 같은 상담자의 기록으로 복귀 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/letter.log) |
| `neo-operation-room` | 직접 화면 | `/neo-operation-room/` | 네오 전략실에서 상담 입력과 모의 주문 뒤 앱을 다시 열고 구매 기록의 원문을 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/room-neo.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/character-rooms-neo---neo-method-saju.log) |
| `neville-meditation` | 로그인 복귀·무료 실습 | `/neville-meditation.html` | 합성 로그인 → 30분 코스·안내 → 일시정지·재개 → 가상 초당 타이머로 마지막 단계·마무리 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-neville.log) |
| `new-year-ai` | 직접 화면 | `/new-year-ai-consultation/` | 상담별 원래 폼을 작성해 모의 주문·생성을 각 1회 완료하고, 앱 재진입 후 같은 원문과 다른 계정 차단을 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-verified-experts/expert-purchase.log) |
| `novel` | 직접 화면 | `/codedestiny-novel.html` | 노벨 입장 → 이야기 시작 → 대사 상자를 직접 넘겨 서장 읽기 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/free-reading.log) |
| `olympus-oracle` | 무료 결과 | `/olympus/` | 일일 신탁 요청→합성 생일→신탁 본문과 다른 별자리 버튼. 해당 흐름의 API 요청 0. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-olympus.log) |
| `omikuji` | 직접 화면 | `/emoi_omikuji_v2.html` | 네 선택과 질문을 입력하고 제비를 뽑아 결과·조언 2,339자를 읽었다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `palm-reading` | 직접 화면 | `/palm-reading` | 합성 손금 입력·품질 확인, 가상 판독 후 구매, 원문 재열람·다른 계정 차단, 사진 미저장 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/palm.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/native-report-palm.log) |
| `past-life-face` | 합성 이미지 결과 | 모든 운세 → 전생 → `openPastLifeFaceApp` | 합성 단색 이미지와 고정 좌표의 전생 관상 결과 1,946자. 실제 얼굴인식 정밀도는 검증하지 않았다. | [웹·원본 셸](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/face.log) |
| `personal-charm` | 프로필 결과 카드 | `specialCharmCard` | 출생 프로필의 홈 사주 대시보드에서 카드를 직접 열어 로컬 공개 산출 본문 7,183자를 확인했다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/sections.log) |
| `pet-saju` | 직접 화면 | `/pet-saju.html` | 게스트가 반려동물 명식을 계산하고 저장한 반려동물을 다시 불러옴 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/agent-fixes/guest-calculators-stable.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/free-calculations.log) |
| `physiognomy` | 직접 화면 | `/physiognomy/` | 합성 그림의 27개 유형 분류·얼굴 요소 다섯 가지와 점·궁합을 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/face.log) |
| `points` | 직접 화면 | `/points/` | 이용권 상점에서 이용 내역으로 이동해 합성 고객의 과거 주문 상세·금액을 확인했다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/remaining-commerce-and-readings.json) |
| `psychotest` | 직접 화면 | `/psychotest/` | 무료 아우라의 12문항을 클릭해 Oceanic Azure 결과 177자를 읽었다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/free-reading.log) |
| `quantum-saju` | 프로필 결과 카드 | `quantumCard` | 출생 프로필의 홈 사주 대시보드에서 카드를 직접 열어 로컬 공개 산출 본문 5,809자를 확인했다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/sections.log) |
| `records` | 직접 화면 | `/records/` | 합성 고객의 구매 기록에서 저장 원문을 열고 새로고침 후 동일 본문을 확인했다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/remaining-commerce-and-readings.json) |
| `relationship-boundaries` | 프로필 결과 카드 | `villainCard` | 출생 프로필의 홈 사주 대시보드에서 카드를 직접 열어 로컬 공개 산출 본문 2,206자를 확인했다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `relationship-boundary-test` | 직접 화면 | `/relationship-boundary-test/` | 관계 입력으로 모의 구매한 뒤 생성 중 이탈, 보관함 재열람과 다른 계정 차단을 확인 | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/paid-family-relationship.log) |
| `royal-tea-oracle` | 셸 경로 전환 | `/royal-tea-oracle.html` | 일·커리어 → 찻잔 열기 → 찻잎 도형·조언 전체 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-royal-tea.log) |
| `saju` | 직접 화면 | `/saju/basic/play` | 인증된 합성 프로필에서 원클릭 사주가 실제 결과 대시보드를 계산하고 렌더링한 뒤 같은 원국의 결과 카드 7개의 본문을 열었다. 별도로 무료 사주 폼의 날짜·달력·시각 전달과 한 줄 결과는 DOM 테스트에서 확인했다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/sections.log) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/saju-dashboard.log) |
| `saju-brain` | 프로필 결과 카드 | 모든 운세 → 사주 → `destinyAnatomyCard` | 현 소유 배경 세션 확인 후 운명 구조도 제목과 명식 한 줄 해석이 유지됐다. 다른 계정·로그아웃 차단은 독립 회귀로 검증했다. | [웹·원본 셸](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/free-hub.log) |
| `saju-compat-basic-free` | 무료 미리보기 | 사주 결과 → `compatCard` | 두 사람의 생년·도시를 입력해 무료 궁합 결과를 읽음 | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/free-hub.log) |
| `saju-compat-premium` | 직접 화면 | `/saju/compatibility/` | 합성 구매자 주문 주소 → 저장 본문 → 보관함 또는 무료 섬 복귀 → 같은 원문 재열람 · 저장 원문 3767자 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-results-owned.json) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/native-report-saju-compat-premium.log) |
| `saju-compatibility` | 소유 보관함 재열람 | `/ggulggul/?action=openSajuCompatArchive` | 원 구매의 합성 소유 기록을 보관함에서 열어 12,686자를 확인하고 목록으로 돌아갔다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `saju-crystals` | 직접 화면 | `/saju/crystals/` | 게스트의 합성 저장 프로필로 두 질문에 응답하고 추천 원석·선정 근거를 읽고 저장했다. 재접속 후 이전 답변이 복원됐다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/remaining-commerce-and-readings.json) |
| `saju-fpti` | 직접 화면 | `/saju-fpti/` | 게스트 기본 분석과 로그인 프로필의 1~7장을 열고 다시 읽음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/fpti-deep.log) |
| `saju-guardian` | 직접 화면 | `/saju-guardian` | 수호신 상품의 모의 주문으로 원본 카드와 해당 인물의 프롬프트를 읽음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-after-navigation/birth-readings.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/native-report-guardian.log) |
| `saju-image-prompts` | 프로필 결과 카드 | `aiPromptCard` | 출생 프로필의 홈 사주 대시보드에서 카드를 직접 열어 로컬 공개 산출 본문 5,064자를 확인했다. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/saju-dashboard.log) |
| `saju-recipe-comics` | 직접 화면 | `/recipes/` | 요리 목록 → 레몬 허브 병아리콩 샐러드 → 2인분 재료·4단계 조리 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `saju-sibyl` | 직접 화면 | `/saju/sibyl/` | 두 연도를 바꾸어 연간 예고, 기질과 실천 조언의 변화를 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/agent-fixes/sibyl-public-stable.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/native-report-sibyl.log) |
| `secret-house` | 직접 화면 | `/secret-house_real.html` | 게스트가 인물 초상 다섯 장·대화 선택·반응·결말을 확인하고 다시 시작 | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/star-and-secret/secret-house.log) |
| `stonehenge-runes` | 셸 경로 전환 | `/oracle/rune/` | 1룬 오늘의 조언 → 주머니 흔들기 → 뽑은 룬 → 방향별 상세 해석 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `sukuyo` | 셸 모달 | `sukuyoModalOverlay` | 실제 Chromium 홈 셸의 숙요점에서 27개 본명숙 버튼의 설명과 25개 문서 본문, 네 화면 폭, 원래 본명숙 보존을 검증했다. | [웹·원본 셸](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `sukuyo-compatibility-ai` | 직접 화면 | `/sukuyo-compatibility-ai/` | 두 출생 정보를 넣어 숙요 궁합을 모의 구매하고 재시작 후 같은 원문과 계정 분리를 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-after-navigation/sukuyo-expert.log) |
| `tarot` | 셸 모달 | `tarotModalOverlay` | 원카드 여덟 주제를 선택하고 원본 카드와 결과를 열어봄 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/core-tarot.log) |
| `tarot-celestial-harmony` | 직접 화면 | `/celestial-harmony.html` | 십이지신 12장을 펼쳐 각 카드와 리딩을 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `tarot-crystal-soul` | 직접 화면 | `/tarot/crystal-soul/` | 390px 합성 로그인 → 자수정 문지름 → 현재 무료 라벨 → 5장 공개 → 카드별 해석 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `tarot-healing` | 직접 화면 | `/tarot/healing/` | 리딩 시작 → 네 장 공개 → 다음 → 선택한 카드별 회복 리딩 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/core-tarot.log) |
| `tarot-ijik` | 직접 화면 | `/tarot-ijik.html` | 이직 질문에 대응하는 카드 7장을 펼쳐 읽음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `tarot-love-relationship` | 셸 모달 | `tarotLoveOverlay` | 관계 카드 선택 후 모의 구매, 앱 재시작, 소유한 결과 장의 복원을 확인 | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/paid-tarot-relationship.log) |
| `tarot-mindscan` | 직접 화면 | `/tarot/mindscan/` | 속마음 카드를 선택해 모의 주문 1건으로 저장한 해석을 다시 읽음 | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/paid-tarot-mindscan.log) |
| `tarot-numerology` | 직접 화면 | `/tarot/numerology/` | 수비학 카드 5장을 골라 결과를 읽음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `tarot-prompt-maker` | 직접 화면 | `/tarot/prompt-maker` | 스프레드 77개를 확인하고 게스트 입력을 로그인 뒤 보존해 12장 모의 주문과 복원을 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-after-navigation/paid-tarot.log) |
| `tarot-reunion` | 셸 모달 | `tarotReunionOverlay` | 재회 질문의 카드 5장을 펼쳐 해석을 읽음 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `tarot-self-esteem` | 직접 화면 | `/tarot/self-esteem/` | 자존감 카드 다섯 자리의 해석과 프롬프트, 앱 재시작 뒤 동작을 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/core-tarot.log) |
| `tarot-year-fortune` | 셸 모달 | `tarotYearFortuneOverlay` | 앱 업데이트 후 동일한 12장과 정방향·역방향·구형 대표 카드 표시를 확인했다. | [Android 설치본](../../.tmp/grand-remaster-evidence/android/optimized-year-outcomes.json) |
| `tin-oracle` | 직접 화면 | `/oracle/sikojen-povailu/` | 부의 주머니→주석 형상→의미·조언·행운수 결과 939자. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/public-readings.log) |
| `today-hub` | 직접 화면 | `/today/` | 띠·별자리 24종, 주간 점수 7가지·월간 달력, 로그인 저장 결과를 열어봄 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-final-qa/studio-today.log) |
| `vedic` | 셸 경로 전환 | `/vedic-astrology.html` | 고정 출생 입력으로 Swiss 천문 계산 차트와 원본 베다 해설을 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/agent-fixes/guest-calculators-stable.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/vedic-reading.log) |
| `vedic-ai` | 직접 화면 | `/vedic-ai` | 상담별 원래 폼을 작성해 모의 주문·생성을 각 1회 완료하고, 앱 재진입 후 같은 원문과 다른 계정 차단을 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-verified-experts/expert-purchase.log) |
| `yeon-star-hug` | 직접 화면 | `/yeon-star-hug/` | 출생 장소까지 입력한 뒤 물고기자리의 결과 요약과 네 가지 이상 해석 범주를 확인 | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/star-and-secret/yeon-star-hug.log) |
| `yeongnyangi` | 직접 화면 | `/yeongnyangi/` | 공식 모의 구매 모의 주문의 사주 고등어 소유 기록 카드→결과. 다섯 장과 마지막 장 본문, 전체 1,364자. 추가 결제·생성 POST 0. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/yeongnyangi-spread.log) |
| `yeongnyangi-daily` | 공유 화면 | `/yeongnyangi/room/#daily` | 출석 후 일일 운세 15종을 열고 당일 저장 원문 15개를 추가 구매 없이 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/yeongnyangi-products.log) |
| `yeongnyangi-faq` | 직접 화면 | `/yeongnyangi/faq/` | FAQ → 환불을 다루는 문항 → 답변 전체 열람 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) |
| `yeongnyangi-horary` | 공유 화면 | `/yeongnyangi/fortune/?mode=horary` | 질문·서울·날짜/시각을 제출. 로컬 Swiss WASM과 실제 천문력 4파일로 계산하여 표시된 7,169자 프롬프트를 열었다. LLM과 외부 통신 0. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/question-sky.log) |
| `yeongnyangi-library` | 직접 화면 | `/yeongnyangi/library/` | 영냥이 리포트 28개 선택을 다시 열고 복합 리포트 원문을 보관함에서 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/yeongnyangi-products.log) |
| `yeongnyangi-prashna` | 공유 화면 | `/yeongnyangi/fortune/?mode=prashna` | 로컬 천문력으로 질문 차트를 계산해 모의 구매하고 상담을 중단한 뒤 소유 원문과 후속 질문을 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/question-sky.log) |
| `yeongnyangi-room` | 직접 화면 | `/yeongnyangi/room/` | 캐릭터 반응 네 가지, 대화 10개와 메모 3개, 갈림길 두 개와 원본 22컷을 읽음 | [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/primary/yeongnyangi-room.log) |
| `yeongnyangi-room-daily-tarot` | 직접 화면 | `/yeongnyangi/room/#daily-tarot` | 독립 Chromium에서 실제 React 타로 UI의 출석 권한, 카드 공개 및 날짜 상태를 검증했다. API 응답은 모의 응답 | [독립 컴포넌트](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) |
| `yeongnyangi-season` | 직접 화면 | `/yeongnyangi/season-1/` | 시즌1 서가 → 1화 → 첫 두 쪽과 마지막 쪽의 실제 그림을 디코딩해 열람 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-summary.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-season.log) |
| `yeongnyangi-sorting-hat` | 화면·앵커·결과 | `/yeongnyangi/room/#sorting-hat` | 독립 Chromium에서 6개 합성 기숙사 결과를 실제 React 화면에 표시했다. 일반 웹 내 기숙사 앵커의 진입은 별도로 검증했다. | [독립 컴포넌트](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/sorting-hat.log) |
| `yeoni-beauty` | 직접 화면 | `/yeoni-beauty/` | 합성 구매자 주문 주소 → 저장 본문 → 보관함 또는 무료 섬 복귀 → 같은 원문 재열람 · 저장 원문 2231자 | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-results-owned.json) |
| `yoga-guru` | 로그인 화면 | `/yoga-guru.html` | 기분과 30·60분 선택을 저장하고 모의 주문 후 보관한 수련 단계로 복귀 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-journeys/studio-yoga.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/extended-report-yoga.log) |
| `ziwei` | 직접 화면 | `/ziwei/chart` | 게스트 12궁과 집중 주제 여덟 가지를 열고 모의 구매 후 15장 저장 원문을 확인 | [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/sections.log) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-final-qa/studio-ziwei-deep.log) |
| `ziwei-ai` | 직접 화면 | `/ziwei-ai` | 상담별 원래 폼을 작성해 모의 주문·생성을 각 1회 완료하고, 앱 재진입 후 같은 원문과 다른 계정 차단을 확인 | [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-verified-experts/expert-purchase.log) |
| `ziwei-deep-report` | 별도 브라우저 검사 | — | 15장 모의 저장 심층 리포트 53,620자. 세 너비에서 원래 마지막 문단과 일치. | [일반 웹](../../.tmp/grand-remaster-evidence/browser/service-journeys/result-depth.json) · [토스 모의 SDK](../../.tmp/grand-remaster-evidence/toss/offline-final-qa/studio-ziwei-deep.log) · [토스 비공개 모의 AIT](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/extended-report-ziwei-deep.log) |
| `ziwei-island` | 직접 화면 | `/destiny-island.html` | 게스트 12궁 인물과 해설, 다음 연도·퀘스트 경험치, 출생시각 미상 재시작을 확인 | [토스 공개 AIT](../../.tmp/grand-remaster-evidence/toss/portable/public-qa/island.log) |
