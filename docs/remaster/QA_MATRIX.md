# 검증표

2026-12-03~04. 합성 계정, 가짜 결제사와 고정 생성 응답으로 검증했다. 스위트 사이에 같은 경로가 포함되므로 아래 행을 합산하지 않는다. 실제 영수증과 이용자 만족도는 플랫폼·운영 자료에서 확인할 항목이다.

| 범위 | 실행 또는 관측 | 결과 및 분모 |
|---|---|---|
| 최종 일반 웹에서 재접속 | `7ebf007ca8` 공식 배포 파일로 6개 화면의 익명·로그인·기기·언어 조합, 저장 원문 4종 재열람 | 일반 렌더러 30회·관측용 30회 모두 탐색 성공, React 불일치 0. 네오 11장·연이 9구역·관계 총론 4장·구형 섬 상담을 두 번 열어 이전 본문 SHA-256과 대조했다. 추가 구매·생성·변경 요청 0. [원문별 검증](../../.tmp/grand-remaster-evidence/browser/service-journeys/final-7eb-verified.json) |
| 비공개 토스 상담·활동 30경로 | 비공개 검수본 `01a23cd0-05ab-7fb9-b0a3-9e2b603f5daf`에서 중도 이탈·같은 원문·다른 계정 차단·무료 활동을 재현 | 일반 상담 14개, 심화 상담 4개, 네오 8개, 무료 기능·모의 메일 4개가 모두 통과했다. [개별 실행 결과](../../.tmp/grand-remaster-evidence/toss/private-fixture/official-extra/outcomes.json) |
| 일반 웹 최종 출력 | `npm run build:cf`, `node scripts/seo-audit.mjs --source=out --crawl-sitemap`, `node scripts/verify-sitemap-canonical.mjs --dist=dist` | 정적 HTML 1,996개, 사이트맵 1,118개, 내부 연결이 없는 URL·색인 누락·리디렉션 링크 0. 실제 출력의 웹툰 14편 130컷이 원화 설명과 일치했다. [검색 결과](../../.tmp/grand-remaster-evidence/seo/final-7eb/seo-audit-report-out.md) · [배포 HTML 130컷](../../.tmp/grand-remaster-evidence/browser/service-journeys/webtoon-deployment-130.json) |
| 중간 통합 회귀 | `npm run check:fast`와 `npm run check:pre-push` | `3b1ec618b6`와 `9ef19853d2` 각각에서 Node 6,425건, Jest 9,505건 통과. 조건부 각 1건 생략. 결제·인증 78항목 통과. [첫 검증](../../.tmp/grand-remaster-evidence/qa/3b-full.log) · [누적 검증](../../.tmp/grand-remaster-evidence/qa/9ef-full.log) |
| 원석 타로 12언어 | 실제 웹 원석 선택·로그인 복귀·무료 진입·다섯 장 공개와 Worker 응답을 대조. `node --test __tests__/ui/crystal-soul-locale.behavior.test.mjs` | 12언어 60장, 쿼리·저장값·쿠키 36경로, 원화 78장, 원문 34항목과 한국어 8,462자 해시가 일치했다. 비교 213/213. 네 화면 폭의 해설 겹침은 네 쌍에서 0으로 줄었다. 늦은 Android 언어 확정 회귀는 이전 코드에서 실패하고 새 코드에서 통과했다. [언어·카드 검증](../../.tmp/grand-remaster-evidence/browser/service-journeys/crystal-locales/comparison.json) · [배치](../../.tmp/grand-remaster-evidence/browser/service-journeys/crystal-locales/layout-preview/results.json) · [재현 테스트](../../__tests__/ui/crystal-soul-locale.behavior.test.mjs) |
| Windows 사설 AIT 한 파일의 전 경로 | 공식 검수 명령 130개와 원본별 해시 대조 | 130/130 통과. 28상품은 하나의 개별 명령에서 실행하며, 동일 번들의 모의 전문가 구매·소유자 재열람과 무료·도구 동선이 포함된다. [명령별 로그](../../.tmp/grand-remaster-evidence/toss/agent-fixes/private-archive-matrix/final-130/summary.json) |
| 앱인토스 모의 회귀 | `npm test --prefix apps/toss`, 로컬 루프백과 모의 네이티브 SDK | 초기 1,818건에 원화·패키징 검사를 더한 실행에서 **1,821/1,821** 통과, 생략 0. [실행 결과](../../.tmp/grand-remaster-evidence/qa/f205-toss-suite.log) |
| 로그인한 사용자와 첫 화면 | 세 개 서비스의 한국어 데스크톱·한국어/영어 휴대폰, 익명과 계정 교체, 저장 본문 재열람 | 수정 전 로그인 화면의 9/9에서 React 418이 발생했고 수정 후 0/9였다. 저장 원문 4/4의 해시가 같았고 실제 생성·과금은 0이었다. 서버 스냅샷·지연 응답·로그아웃 Node 회귀 13/13. [전후 비교](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-owned-hydration-comparison.json) |
| 발견·진입·가격 | `node docs/remaster/build-service-inventory.mjs --check` | 서비스 발견 133행, 서버 상품 176키. 등록 전용·과거 키를 포함한다. 상품 분류에서 누락·모호한 항목 0. [원장](SERVICE_INVENTORY.md) |
| 웹 서비스별 여정 | 일반 웹 Chromium에서 직접 URL, 홈 검색·셸, 생년 입력, 합성 소유 계정의 보관함을 조작 | 원장 ID 133/133을 확인했다. 직접 주소 100개를 105개 ID가 공유한다. 추가 10개 시나리오와 사주 결과 7개, 무료 여정 4개를 독립 재실행했다. [133행과 관찰 단계](SERVICE_JOURNEYS.md) |
| 직접 진입·결과 보존 | 모바일·데스크톱의 MBTI·전생, 동일/다른 계정·로그아웃·프로필 변경 시 뇌구조 | 실제 검색·직접 주소 8/8, 지연 로더 11/11, 뇌구조·보관함 회귀 묶음 46/46 |
| 결과·도구 사용·기존 구매 재열람 | 일반 웹/셸/독립 컴포넌트의 고유 ID 56개. 토스·Android 검수본을 포함해 각 서비스의 기능을 최소 한 환경에서 실행 | 총 133/133. 운세·해석 109, 연재·게임·활동 15, 지원·도구 9. 운영 결제·실제 LLM 호출은 별도. [서비스별 환경과 근거](SERVICE_JOURNEYS.md) |
| 정기 메일 재시도 | 공급자가 첫 접수 응답을 유실한 상황에서 다시 발송 | 2개 집중 스위트 21/21. 설정 장애·공통 예산·수신 거부를 함께 검사한 6개 스위트는 49/49. 포함 관계가 있다. |
| 결제 V2 | `npm run test:jest -- --runInBand --silent --testPathPatterns=payments-v2.` | 40스위트 999/999. 주문·지급·환불 경합·재시도 등 모의 검사 |
| 계정 단위 구매 | `npm run verify:test-account-payment-flow`, `npm run verify:test-account-all-paid-services` | 개별 175/175, 이 범위를 포함한 전수 검수 567/567. 합성 계정, 메모리 DB, 모의 제공자. 기존 계정 인자와 URI 차단 3/3 |
| 생성·결과 전달 | `npm run verify:paid-llm-delivery` | 판매 키 83개, 계약 38개. 계약 변이 38/38, 재시도 변이 100/100 탐지. 영수증·큐·예산 집중 재실행 3스위트 69/69 |
| 보관함·메일·운영 | [결제 감사 명령표](PAYMENT_AUDIT.md) | Worker 묶음 20스위트 517/517. 운영자 검수함 390·1280px 10/10. 비용·경보 묶음 37/37 |
| 계산·정적 결과 | 영냥이 차트, 만세력, 주역, 베다·서양점·숙요, 손금·타로 회귀 | 한국역법 기준 사례 101개, 주역 64괘, 27수 출생 경계에서 13,248개 기간. 210건·384건·125건 등 스위트별 근거는 [계산 감사](FORTUNE_LOGIC_AUDIT.md)에 기록 |
| 상담 품질 | 영냥이 합성 신규 주문 199행, 장 제목·본문·반복·형식 검증 | 초기 계산 수정 전후에 주문 ID·준비 데이터·검증된 모의 본문·상품 목차는 199행 동일. 베다 근거를 쓰는 15행의 요청 해시 변경. 운영 모델의 상담 원고 독서 평가는 별도 |
| 웹툰·디자인 | 6페이지 × 8너비, 390px 이어보기 전후, 두 CTA·키보드·메타 검수 | 너비 320~1920px의 48화면에서 가로 넘침 0. 안내와 작품 13종의 크롤러 응답 14/14. [디자인](DESIGN_SYSTEM.md) · [웹툰](WEBTOON_ASSET_AUDIT.md) |
| 앱인토스 | `apps/toss`의 모의 검사와 공식 Linux AIT 엄격 검사, 실제 번들 브라우저 재열람 | 최초 미니앱 1,818건, 보완 후 1,821/1,821. 최종 공개 AIT 20개 시나리오 통과, 비공개판은 모의 거래로 검증했다. 실제 토스 기기의 거래는 추가 확인 대상이다. [앱인토스](APPS_IN_TOSS_RELEASE.md) |
| Android | 웹 정적 내보내기, 결제 차단 가드, Gradle과 에뮬레이터 | 실제 실행한 빌드 변형·콘솔·기기 결과는 [Android](ANDROID_RELEASE.md)에 기록 |
| 신규 무료 결과와 기존 구매자 | 사주 오행 동률·생시 미상, 타로 고정 카드·방향·분야, 연간 타로 SSR·무료 API, 자미두수 기존 주문 재열람 | 사주·타로 45/45. 연간 타로 8/8와 Worker 17/17. 자미두수의 15장 68,425자 합성 출력이 시작 커밋 및 현재 코드에서 동일. 390/430/1280px, 재접속 상황 5종, 금융 상태 변경 0건 |
| 개인정보·고객지원 | 학생 상담 동의·임시 자료 정리·분석 이벤트 마스킹, 보관 규약, 유료 문의와 재시도 예산, 영냥이 문의 | Node 8파일 54/54. 운영 계정 데이터나 실제 메일 발송 없이 실행 |
| 의존성 보안 | GitHub Dependabot GET, 정본·설치본·패치 후보 모듈의 실제 스키마와 인덱스 비교 | 시작 시 100건. Worker 런타임 Mongoose의 Critical 1건·High 2건에 패치 적용, 새 잠금 파일 `npm ci` 1,413개 설치, 격리 Worker 591/591. 개발 의존성 Critical 2건은 추가 확인. [경고와 패치 근거](ISSUE_REGISTER.md) |
| 통합 개발 검증 | `npm run check:fast -- --base=64b0752dc8`로 d06 기능 소스, `--base=d06c2a7523`로 마지막 e0da 검사 코드 검증 | 두 실행 모두 종료 0. 각각 Node 6,431개·Jest 531스위트 9,505개, 결제·인증 78/78 통과. Node·Jest 각 1개 조건부 생략. 타입·Worker 빌드 및 가드 포함. [d06](../../.tmp/grand-remaster-evidence/qa/d06-full-summary.log) · [e0da](../../.tmp/grand-remaster-evidence/qa/e0da-full-summary.log) |
| 일반 웹 빌드 | `npm run build:cf` + 최종 `dist` SEO 검사 | Next 1,966페이지 생성. 최종 HTML 1,996개·감사 경로 1,128개·색인 1,118 URL. 고아·불필요 색인·canonical 리다이렉트 0건. [배포 폴더 확인](../../.tmp/grand-remaster-evidence/seo/final-combined/seo-audit-report-out.md) |
| 지역별 언어 범위 | 12개 언어의 키, 한국어 원문과 4단어 이상 영어 정본이 있는 5,858개 키의 값 일치 여부, 공개 문서의 HTML·제목·canonical 검사 | 번역 사전 12종 각각 15,608개 키. 7언어 홈 항목 31개씩을 번역한 뒤에도 영어와 문자열이 같은 값이 언어당 2,636~2,650개다. 고유명·공유 문구도 포함할 수 있어 수동 검수 대상 수로 본다. 4단어 기준이라 짧은 버튼의 변화를 모두 세지는 않는다. [언어별 실측](../../.tmp/grand-remaster-evidence/browser/service-journeys/locale-english-equality.json) |
| 검색·언어·성능 | 사이트맵·메타·대표 URL과 로컬 브라우저 측정 | [마케팅 검수](MARKETING_AUDIT.md) · [화면 측정](DESIGN_SYSTEM.md) |

## 사용자 시나리오와 검증 방법

공식 Ubuntu 공개 AIT의 20개 브라우저 시나리오가 모두 통과했다. 전체 80개 목적지, 19편 웹툰 145컷, 공개 타로, 명식, 게스트 기록과 복귀를 확인했다. 서비스별 수치에서 일반 웹 50개·셸 4개·독립 컴포넌트 2개·Android 설치본 8개·토스 공개 AIT 36개·모의 SDK 79개·비공개 모의 AIT 43개는 서로 겹친다. 각 서비스의 결과나 기능을 한 번씩 센 합계는 133개다. [서비스 원자료](../../.tmp/grand-remaster-evidence/browser/service-journeys/cross-platform-depth.json) · [공개 AIT 검사](../../.tmp/grand-remaster-evidence/toss/final/public-qa/outcomes.json)

같은 최종 일반 웹에서 로그인·게스트 세션 60회, 기존 상담 원본 4종을 각각 두 번 다시 열었다. 원본 SHA-256이 일치했고 청구와 재생성 호출은 각각 0회였다. 배포용 `dist`는 HTML 1,996개·사이트맵 1,118 URL에서 SEO 검사 문제 0건이었다. 빌드 중간의 `out`은 언어 링크 네 쌍을 아직 조정하지 않은 상태이므로 보고서마다 검사한 디렉터리를 명시했다. 14편 웹툰을 두 화면 폭에서 열어 이미지 접근성 이름 260개와 키보드 이동 26회를 확인했다. [배포 경로 SEO](../../.tmp/grand-remaster-evidence/seo/final-combined/seo-audit-report-out.md) · [검수 결과 10종](../../.tmp/grand-remaster-evidence/qa/release-combined-web-probes.json) · [접근성 검사](../../.tmp/grand-remaster-evidence/browser/service-journeys/release-combined-webtoon-keyboard.json)

최종 일반 웹 배포본 `842a4a663d`에서 원석 타로의 12언어·60장, 언어 선호 경로 36개와 한국어 원문 보존을 포함한 213/213개 조건을 통과했다. 네 화면 폭에서 카드 간 겹침·수평 잘림·거래 호출·자바스크립트 오류는 각각 0건이었다. 7개 언어 홈은 14개 화면에서 70개 눈에 보이는 문구를 검사했다. 힌디어 자미두수의 네 주기를 검증한 합성 상담 원본의 SHA-256은 수정 전후 `2e9a142e888a767f4a3d09ba8ac3da0d614703029ae7be717b006fad1f87e608`이었다. [원석 결과](../../.tmp/grand-remaster-evidence/browser/service-journeys/crystal-locales/final-combined/comparison.json) · [레이아웃](../../.tmp/grand-remaster-evidence/browser/service-journeys/crystal-locales/final-layout/results.json) · [홈](../../.tmp/grand-remaster-evidence/browser/service-journeys/home-languages-after.json) · [자미두수](../../.tmp/grand-remaster-evidence/browser/service-journeys/hindi-ziwei-after.json)

Mongoose 9.11.4를 설치한 커밋 `5cf1fa4d5b`에서도 `npm run check:fast -- --base=c1b6c5b5e8`과 `npm run check:pre-push`가 종료 0이었다. 결제·인증 모음 78/78, Node 6,423 통과·1 생략, Jest 531개 스위트 9,505 통과·1 생략이었다. 이어진 토스 전문가 브라우저 검사는 일곱 원본 폼에서 모의 주문, 원문 재열람, 다른 사용자 차단까지 각각 확인했다.

| 사용자 | 이번 검증에서 확인한 접점 | 추가 증거 |
|---|---|---|
| 사주 입문자·명리학 경험자 | 무료 진입, 실제 계산과 절입·시각·경계 사례, 용어별 설명 | 두 집단이 각각 이해한 결과와 상담자의 독립 명반 |
| 무료 이용자 | 홈 무료·무료 시작 표기, 계산형 서비스 결과 경로 | 개별 결과·재접속은 [서비스 여정](SERVICE_JOURNEYS.md) 참고 |
| 첫 구매·재구매 사용자 | 모의 준비·서버 승인, 권한 부여, 중복 요청·다른 계정 접근, 저장 본문 재열람 | 실제 제공자별 테스트 거래와 콘솔 영수증 |
| 영냥이 팬·웹툰 유입 | 프롤로그·작품·서가의 기기 기록, 이어보기, 상담 안내 진입 | 작가의 전 컷 감수와 실제 재방문율 |
| 검색으로 방문 | 사이트맵, 서비스 설명, 공유 이미지·원본 URL | 실제 검색 노출·클릭 전환 집계 |
| 토스 첫 방문·Android 결제 | 플랫폼별 모의 상품·지급·복원, 로컬 번들 | 공식 앱과 Play 라이선스 테스터의 복원 |
| 생성 중 종료·오류 고객 | 재처리 큐, 소유 결과 판정, 지연·중복·실패·영수증 재시도 | 실제 미지급 주문 기간별 대사 |
| 외국어·저사양 사용자 | 다국어 대조, 대표 모바일 뷰포트 및 실험실 성능 | 원어민 교정과 실기기·현장 성능 |

운영 상태로부터 값을 가져오도록 되어 있는 검수 영역에는 실계정이나 운영 측정치를 채우지 않았다. 각 결제 제공자의 샌드박스, 실제 모델 원고, 현장 성능, 콘솔·운영 데이터 접근 여부는 별도로 보고한다.
