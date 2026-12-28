# 웹 기능과 앱인토스 이식 현황

11월 22일 웹 원본에서 다시 확인한 기능은 127개다. 미니 운세 게임 허브·포커·포춘 피쉬·혈액형·화투 인생 패와 달빛 연화당을 반영했다. 후속 원본 대조로 영냥이의 방·모자·오늘과 내일 타로, 사주 요리 웹툰, 연이의 마음 별자리를 추가했다. 같은 기능의 홈 별칭과 영냥이의 개별 상품은 별도로 집계했다. 기능별 입력·상품·계산·원문 재열람은 [전체 원장](./full-service-inventory.json), 콘솔 상태와 실제 검수 순서는 [출시 준비 점검](./release-preparation-20261122.md)에서 확인한다.

2026-11-22 QR21 콘솔 상태는 출시 준비됨이다. 종전 부분 출시 승인은 철회되었다. 전체 이식·실기기·운영 검증 및 최종 승인이 필요하다. [제출 이력](./launch-candidate-20261116.md).

2026-11-16 달빛 예화 하단 버튼 개선판 **QR `20261116-21` 등록 및 검토 제출 완료**(source `324b95f47`, 전체 Linux CI `43746082025` SUCCESS). **모의 archive 120행**(기본76+등급/복구/무료44), 실제 일반 Linux AIT의 홈/입력 복원·저장 원문/재시도·계정 B 차단·웹툰19편도 PASS다. [결제 후 제공 경로 검증](./paid-launch-validation-2026-11-16.md)과 [출시 후보 점검](./launch-candidate-20261116.md)을 참고한다. 120은 중복 흐름이 있는 테스트 행 수이며 전체110기능의 실결제·운영 생성 완료 수가 아니다. 콘솔 상품5개는 모두 미노출이고 신규판매는 닫혀 있다.

2026-11-16 **웹툰 포함 QR `20261116-20`** 등록 완료(검토 미제출). source `3102ddaeb`, 전체 Linux CI `43731375338` SUCCESS. 원본 안내5편+기존 상담14편의 그림·대사·상담 진입·뒤로가기, 실제 일반 AIT의 결과 소유권을 검증했다. [웹툰 이식·검증·산출물](./webtoon-guide-20261116.md)을 참고한다. QR19의 간편 입력 개선을 포함하며 실제 휴대폰 검수는 별도다.

2026-11-16 간편 진입 개선판 **QR `20261116-19`** 등록 완료(검토 미제출). source `d38c0997c`, 전체 Linux CI `43725888081` SUCCESS. 홈73경로·찻집6모드·프로필4단계/계정별 복원과 실제 Linux AIT의 저장 원문·계정B 거부 검증은 [간편 진입 근거](./guided-entry-preview.md)를 따른다. QR19 실기기 확인은 별도이며 아래 이전 기능별 증거를 대체하지 않는다.

최신 실기기 확인(2026-11-15): UI 개선판 **QR `20261115-18`**, source `61ca3cea1`에서 사용자가 로그인·보관함·재진입 정상 확인. 버전17 검토는 사용자 지시로 취소했고 버전18은 검토 미제출이다. 이 확인을 전체 상담·결제·파일 저장 검증으로 확대하지 않는다. [QR18 이후 출시 준비 점검](./launch-readiness-20261115.md)에서 코드 누락·운영·실기기 게이트를 분리한다. 아래 QR16의 Linux 모의 검증은 이전 기능별 증거로 보존한다.

2026-11-15 기준. 새 비공개 QR 20261115-16은 커밋 `14685e048b046f324f461a2fa855f9c9aaf6dd95`의 공식 Linux 실행 43607109624에서 생성했다. 모의 AIT `01a1da96-cd8d-734f-82d5-b3c44273984c`, 압축 해제 99,986,143바이트. CI required와 실제 AIT 모의 경로 검사가 통과했다. 번들·QR·휴대폰 안내는 `C:/Users/user/Downloads/CodeDestiny/43607109624`에 보관한다. 실제 기기·운영 출시는 별도 미검증이다.

2026-11-22 웹 원본에서 흑월 상담의 새 레지스트리 이름과 기존 상담을 연결했다. 도입 웹툰은 별도 행으로 유지했다. 사주 고급 궁합은 기본형과 입력·계산·원장·결과가 달라 독립 행으로 추가했고, 영냥이 FAQ는 공개 설명으로 구분했다. 무료 목록의 23개 카드에서 나의 뇌구조·운세 프롬프트 생성기·무료 기본 사주 궁합을 대조했다. 무료 기본 궁합, 기존 소유 주문의 재개·재열람, 고급 궁합은 별개다. 현재 범위는 116개이며 과거 AIT 증거는 해당 소스 및 검사 항목에만 적용한다.

전체 행은 [기능별 원장](./full-service-inventory.json)에 있다. `canonicalCandidates`는 홈 별칭을 합친 기능별 목록이다. 각 행에 웹 진입·원본·상품 키, 축소판 진입, 새 홈 연결, 토스 로그인·결과·저장 계약과 검증 한계를 기록한다. `consultationProducts`는 같은 상품 안에서도 질문·궁합·대운처럼 입력과 챕터가 달라지는 모드를 나눈다. `productContracts`의 179개 행에는 판매 종료·옛 별칭도 포함된다. 현재 웹에서 179개 상품을 판매한다는 뜻으로 사용할 수 없다.

[원본 하위 모드 대조표](./original-mode-audit-20261114.json)에 확인한 코드 누락과 운영·실기기 단계를 구분한다. 아래의 과거 수치는 당시 구현 및 증빙 범위이다.

### 11월 22일 보관된 모의 AIT 실행

Windows 모의 AIT `01a200c1-7dab-7038-88a9-3f2fac3bfb59`의 번들 파일을 로컬에서 열고 각 검사를 홈에서 시작했다. 브라우저 외부 요청을 차단하고 토스 내비게이션과 안전 영역만 재현했다. 아래 결과는 이 파일의 바이트와 해당 시나리오에 적용한다. 이후 변경된 무료 허브·궁합 정책·프롬프트 생성기는 새 Linux AIT 검사가 필요하다.

| 경로 | 실제 확인한 동작 |
|---|---|
| 영냥이 사주·자미두수·숙요·베다·서양·타로·융합 | 28개 상품 각각의 입력·모의 주문·정확한 상품 ID·생성 1회·재진입한 영냥이 보관함의 본문 일치. 별도 서양 점성술 주문으로 계정 B의 같은 URL 거부 |
| 연이 사주 편지·네오 타로 편지, 네오 전략실 베다·상대 서양 점성술 | 모의 로그인, 모드별 입력과 주문 1건, 구매한 원문 재열람, 다른 계정 거부 |
| 찻집 사주·공동 사주·사주 궁합·숙요 궁합·타로 3장·타로 5장 | 여섯 모드를 각각 선택해 모의 주문, 앱 재진입 후 소유 원문, 다른 계정 차단 확인 |
| 관계 타로·천상 타로, 인생 총운·연애비책 | 원본 카드 또는 상품별 양식, 모의 주문, 생성 후 이탈·구매 기록 원문과 계정 경계 검증. 인생 총운은 생성 도중 이탈 |
| 자미두수 심층 | 원본 명반에서 모의 주문 후 생성 도중 이탈, 구매 기록에서 15장 재개, 주문·생성 각 1회와 저장 원문 일치, 다른 계정 차단 |
| 반려동물·만세력·무료 타로 5종·베다 궁합과 프라슈나·꽃 4종 | 비회원 입력과 계산, 서비스별 로그인 및 유료 진입 조건, 무료 본문·카드 수·주문 0건 |
| 서양 점성술·베다·숙요 | 모의 출생 예시에 대한 원형 차트와 서양 10개 설명, 남·북인도 차트와 7주제·8상세, 숙요 4개 도구·27숙 필터. 360·390·430px에서 구매 없음 |
| 음악·소설·심리테스트 | 음악 모의 구매 1건·합성 파일의 네이티브 저장 요청·구매 기록·계정 B 차단. 소설 책갈피 재진입 및 심리테스트 원본 응답·결과 재열람, 무료 주문 0건 |

실행기는 `apps/toss/test/private-simulation-archive.mjs`이며 Windows 경로 옵션은 `--local-windows`다. 실행 인자·시작/종료·종료 코드와 기능별 로그는 `D:/tmp/toss-release/full-parity-20261122/service-flow-results.json`과 같은 폴더에 있다. 영냥이 28개는 고유 상품 수이며 22개 명령을 직렬 실행했고 자미두수 심층과 영냥이 계정 전환은 각각 별도 로그에 기록했다. 아카이브 SHA-256, 전체 24개 실행 인자, 기능별로 확인한 결과는 [모의 AIT 실행 기록](./mock-service-flow-20261122.json)에 보존했다. 명령 하나가 여러 서비스를 함께 검사하기도 한다. 실제 기기 SDK·실결제·실 LLM·운영 DB는 별도 확인 대상이다.

후속 Windows 모의 AIT `01a200e2-0f0e-70b7-a158-00d25d2af59e`에서 음원·독립 고급 궁합·흑월·네 단계 프로필을 다시 검사했다. 프로필 생성·선택·수정·재실행과 계정별 초안, 구매 뒤 이탈과 원문 재열람이 각 검사 범위에서 통과했다. 무료 허브에서는 원본 카드 23개에서 대상 화면을 각각 열었다. 무료 궁합과 전생 본문, 뇌구조 정적 계산·로그인 후 HD/베다 추가 차트·스토리 PNG 모의 저장까지 확인했다. 같은 아카이브에서 프롬프트 생성기 16개 도구의 원본 생성·저장·재진입, 계정 B 1개와 A 16개 격리, 주문 0건도 확인했다. 후속 저장 키 보강은 새 AIT로 검증해야 한다. 반복 실행은 고유 상품 수에 더하지 않는다.

| 기능 | 웹 원본과 입력·생성 | 일반 토스 홈에서의 경로 | 로그인·상품·재열람 | 판정과 증거 |
|---|---|---|---|---|
| 캐릭터 홈 | `app/page.js`의 연이·영냥이 카드, 꽃돼지 홈은 `js/core/service-registry.js`와 `index.html` | 연이 → 꿀꿀운세, 영냥이 → 달빛 점술방. 꿀꿀운세에서 네오 선택 | 탐색은 공개. 구매 결과는 별도 권한 확인 | 축소판은 7개 링크. 새 일반 진입은 `main.tsx → AppEntry → App → UnifiedHome`. 360px 대표 경로 mock 실행 |
| 운명의 나침반·갈림길·미래 시뮬레이션·삶의 항로 | 원본 JourneyHub → computeDirectionField → CompassReport. A/B 선택과 시점별 판독을 원장에 분리 | 연이 → 운명의 나침반 → 출생정보 → 질문 → 결과 확인 | 기본·퀘스트 공개. 세 가지 추가 판독은 로그인 후 0원. 같은 기기·계정에서 차트 복원 | **일부만 이식**. 360px mock에서 다섯 체계, 여섯 점수, 모바일 섬 아트와 로그인 후 같은 질문 확인. 웹 RPG 경험치·월정석은 웹 원장 소유 |
| 사주 결과 카드 6개 | 기본 사주 명식 → 웹 대시보드의 극T·테토/에겐·운명 네컷·도파민/공부법·주간 로또 리추얼·그림 프롬프트 | 꿀꿀운세 → 기본 사주 → 출생정보 → 원하는 카드 | 게스트 무료. 주간 번호는 기기·계정별 재열람, 유료 이미지 생성과 별도 | **일부만 이식**. 360px에서 6개 입력·원본 결과, 관계 확장 5개와 그림 주제 13개 대조. 기기 파일 저장·공유 미검증 |
| 사주 FPTI 기본·심층 | 출생정보 → 원본 오행·십성 유형 분석. 심층은 저장 프로필의 출생정보를 서버가 재확인하고 7개 챕터 생성 | 꿀꿀운세 → 사주 FPTI → 저장 프로필 → 성향 분석 시작하기 → 심층 리포트 무료로 보기 | 기본은 공개. 심층은 토스 로그인과 본인 프로필 필요. 무료 결과는 다시 계산하며 기존 구매 원문은 웹 보관함에 보존 | **콘솔·운영 설정 필요**. 360px 일반 홈, 모의 로그인, 7장, 재실행 검증. 비소유 프로필·생년월일 불일치 거절 테스트. 운영 Worker와 토스 실기기 PDF 확인 필요 |
| 자미두수 심층 리포트 | 명반의 출생정보와 원본 8개 관심 분야·질문 → ziwei-deep-report Worker → 12궁·사화·대한 15장 | 연이 → 자미두수 명반 → 명반 펼치기 → 자미두수 심층 리포트 | 무료 기본 명반과 분리. 유료는 ziwei-deep-pdf 전용 주문·저장 원문. 웹의 기존 결제·보관 정책 유지 | **콘솔·운영 설정 필요**. 360px 모의 구매 1회, 작성 질문 로그인 복원, 생성 중 이탈·구매 기록 재개·15장 일치·타계정 거절 검증. PDF 파일 저장은 실기기 확인 필요 |
| 나침반 심층 리포트 | collectDeepEvidence와 worker/routes/destiny-compass-ai.js 원본 10장 및 저장 체크포인트 | 나침반 결과 → 심층 리포트 → 꿀꿀운세 구매 기록 | 로그인 후 전용 주문의 저장본만 조회 | **콘솔·운영 설정 필요**. 360px mock에서 주문 1건, 생성 중 이탈, 같은 계정 재실행 후 10장 원문 일치, 다른 계정 URL 차단 확인 |
| 영냥이 사주 질문 | `Consultation.tsx`에서 질문·기간·프로필·생선 등급을 선택. `prepareFortune`이 입력·계산을 고정하고 챕터 큐가 생성 | 영냥이 → 사주 상담 → 질문 입력 → 상담과 결제 확인하기 | 모의 토스 로그인·주문 → 저장 원문 → 영냥이 보관함. 신규 실구매 닫힘 | **일부만 이식**. `apps/toss/test/studio-browser.mjs`로 입력 복원·생성 중 이탈·같은 계정 재열람·다른 계정 차단 검증. 나머지 사주 모드·기기 미검증 |
| 영냥이 자미두수·숙요·베다·서양 점성술·타로 | `worker/yeongnyangi/fortune/consultation-kinds.ts`로 모드와 등급 조합 결정. 관계는 두 사람 입력, 타로는 배열별 카드·자리, 대운·다샤는 지원 등급 확인 | 영냥이 → 6체계 상담 방식에서 선택 | 24개 단일 상품 중 사주 4개만 토스 SKU 확인. 각 결과는 영냥이 보관함 | **일부만 이식**. 원본 입력·화면 구현 및 Worker 계약 확인. 자미두수·숙요·베다·서양 점성술 고등어 상품은 360px 브라우저에서 질문·모의 구매·fixture 결과·보관함까지 확인했다. 타로 및 그 밖의 등급·모드는 미검증 |
| 영냥이 융합·질문점성술 | 쌍별 융합 3종과 6체계 종합 1종. 주제별 모드와 복수 차트 사용. `QuestionSkyConsultation`은 질문·시각·장소를 받아 프라쉬나 또는 호라리 생성. `mode=spirit`은 프라쉬나 별칭 | 영냥이 → 융합 상담·영냥 신점·영냥 호라리. 꿀꿀운세의 초융합 리포트는 별도 상품 | 미등록. 호라리 무료 흐름은 `free/horary` | **일부만 이식**. 원본 입력과 호라리 무료 계산 경로를 연결. 융합 4종 모의 주문·원문 재열람 통과. 프라슈나 원본 계산과 두 장(첫 답·심화) 전용 모의 주문 한 건으로 복구. 비공개 모의판은 지정한 예시로 검증, 일반 판매는 상품별 승인 필요 |
| 연이·네오 상담 편지 | 웹 원본 ConsultationIntake → prepareFortune → readAndContinueFortune → ConsultationResult. 상담자별 6개 분야 | 꿀꿀운세 → 연이의 상담 편지 또는 네오의 상담 편지 | 상담자·계정별 주문과 원문을 꿀꿀운세 구매 기록에서 재열람. 웹 질문 등급 원장은 실제 웹 편지 진입 미확인 | 일부만 이식. 360px 양쪽 사주 mock 구매·재열람과 타인 거부, 12개 기본 계약. 연이 사주만 콘솔 SKU 확인 |
| 운명의 찻집·팩폭 전략실·네오 작전 결정서 | 찻집의 사주·사주 궁합·숙요 궁합·타로 배열별 계약, 전략실의 고민·작전 결과. 결정서는 이메일 해석용 별도 서비스 | 연이 → 운명의 찻집 또는 네오 팩폭 전략실 | 원본 입력·결과와 토스 주문 어댑터. 꿀꿀운세 구매 기록 | 찻집·전략실 **일부만 이식**, 신규 SKU **콘솔·운영 설정 필요**. 이메일 결정서는 원본 질문·모의 접수·계정별 기록과 발송 상태를 확인했다. 실제 메일 발송·상품 노출은 별도 운영 단계 |
| 연애 비책·관계 경계·인생의 책·인생 총운·초융합·신년·업·체계별 전문가 상담 | 각 원본 페이지와 `worker/routes/`의 전용 계산·생성. 인생 총운은 인생의 책 안의 별도 `lifeFortune` 모드. 숙요 궁합은 두 사람의 프로필 필요 | 연이 → 깊이 읽는 리포트 → 원하는 상담·모드 | `worker/toss/native-*`의 상품별 intent·주문·소유자 검증. 신규 승인 원장 비어 있음 | **일부만 이식**, 신규 판매 **콘솔·운영 설정 필요**. 각 기능의 `inputContract`, `storageContract`, `verification`에 로컬 검증 범위를 기록 |
| 사주 리포트 | 웹 리포트 대시보드와 `buildSajuSectionHtml`의 퀀텀 명리, 여행지, 빌런, 건강, 매력, 인생 스킬 클래스 시트. 원국은 일주·십성·조후·억부·절기 5장을 별도 반환 | 꿀꿀운세 → 사주 리포트 → 풀이 선택 → 출생정보 | 게스트 입력, 구매 없음. 결과는 현재 화면에서 열람. 여행지 추천·추첨 이력은 기기에서 출생정보와 계정별로 복원. RPG 일일 퀘스트·EXP는 게스트 기기에 저장하며 로그인 후 계정에 이관 | **일부만 이식**. `public-sections.test.mjs` 원본 HTTP 응답 비교. 360px 브라우저에서 건강 장 펼침, 여행 룰렛 4모드·재추첨, 빌런 4/5 진단, 원국 십성 상세와 절기 아트 확인. RPG 게스트 3개 완료 후 성장 메시지와 45 EXP 재열람. 별도 모의 테스트로 이관 응답 유실·두 계정 접근·중복 적립·일일 한도 확인. 운영 Worker 승격·실기기 미검증 |
| 시크릿 하우스 | 웹의 일간 10개·출연진 5인 원화와 장면 선택·반응·최종 상대별 엔딩. 서버는 선택 이력을 재생해 점수와 엔딩을 계산 | 꿀꿀운세 → 사주 리포트 → 시크릿 하우스 → 나의 운명 찾기 | 게스트로 플레이. 엔딩은 해당 플레이에서 열람하고 다시 도전 가능 | **일부만 이식**. `secret-house-browser.mjs`로 360px에서 원본 16회 장면 요청·엔딩·다시 도전 확인. 토스 실기기 공유·운영 Worker 미검증 |
| 자미두수 상세 | 명반 안의 대한 운세·열두 궁·부부궁 관계·보조 상징. 웹 Worker의 원본 HTML과 별도 대한 표 | 꿀꿀운세 → 자미두수 상세 풀이 → 장 선택 → 출생정보 | 공개 계산, IAP 없음. 현재 화면에 표시 | **일부만 이식**. 360px에서 4개 결과와 대한 표 펼침 확인. 명반 섬·궁합 상담은 독립 기능. 운영 Worker 승격·실기기 미검증 |
| 운명의 섬 | `public/destiny-island.html` → `/api/ziwei-island/blueprint` | 꿀꿀운세 → 자미두수 상세 풀이 → 운명의 섬 → 원본 생년월일 입력 | 게스트 무료 12궁·대한·유년. 방문 도장·퀘스트 EXP와 당일 명반을 기기에서 계정별 복원 | **일부만 이식**. 토스 Worker 승격·기기 지도 조작·배경음 확인 필요. 궁별 AI 신규 생성은 웹에서 410으로 종료. 종전 웹 계정의 소유 결과 재열람은 독립 경로 |
| 기본 운세·도감·콘텐츠 | 사주·만세력·동물점·자미두수·베다·숙요·서양 점성술·휴먼 디자인·운명의 꽃·심리검사·음악·소설 등을 각각 계산·표시 | 연이 → 나를 알아가는 운세 또는 연이의 서재 | 메모리 결과, 로그인 기반 무료 계산, 공개 열람을 기능별로 구분. 영구 보관을 일괄 제공하지 않음 | **일부만 이식**. 나의 일 스타일은 웹 개인별 8장 리포트와 계정별 프로필을 연결. 27수 별자리 도감은 낙샤트라 전체 중 한 하위 기능 |
| 재회·연애·이직·수비학 등 타로 | `lib/tarot/toss-library-flows.mjs`에 배열·자리·질문 분리. 현재 무료 정본은 `lib/payment/free-fortune-policy.mjs` | 연이 → 타로 리딩 → 리딩 선택 | 재회·이직·원석·수비학·십이지신 5종은 웹 무료 계산 대상. 옛 구매 원문은 소유 주문으로 별도 재열람 | **일부만 이식**. 무료/유료 원장을 구분. 결과 카드 수·웹 근거·과거 기록은 기능별 검증 필요 |
| 공개 오늘 운세와 영냥이 출석 | 웹 `app/today/page.js`는 별자리·주간 운세 허브. 영냥이 출석 운세는 별도 `worker/yeongnyangi/free-service.ts` | 연이 → 오늘의 운세 또는 영냥이 → 오늘의 운세와 출석 | 연이의 24개 별자리·띠는 공개. 세 장 타로는 로그인 후 계정별 기기 저장. 영냥이 출석은 계정·당일 열람권. IAP 없음 | 15종은 출석 어댑터, 호라리는 로그인·구매 없는 별도 질문 시각 차트로 연결. 공개 오늘·내일·주간·월간, 로그인 후 소유 프로필 사주·숙요·베다·수비학, 무료 세 장 선택·재열람을 360px mock으로 검증. 네 체계는 원본 `worker/routes/fortune-today.js` 계산·챕터를 호출. 다른 계정 프로필 차단 확인. 새 Worker 승격 후 실기기에서 운영 계산 확인 필요 |
| 코스믹 소울 명상 | 원본 `cosmic-soul-meditation.html`의 의도 4개, 30·60분 안내·음악·종료 행동·저널. 무료 원장 키 `cosmic-soul-meditation` | 연이 → 코스믹 소울 명상 → 로그인 → 의도·시간 선택 → 세션 → 명상 기록 | 같은 기기의 토스 계정에 통계와 최근 저널 50개 보관 | **일부만 이식**. 360px mock 시계로 두 코스와 원본 의도별 문장, 종료·저장·재실행·타 계정 격리 확인. 실기기 음원 미검증 |
| 네빌 명상 실습 | 원본 `neville-meditation.html`의 30·60분 코스·시간별 안내, 3개 음악 세트와 14곡. 로그인과 `neville-meditation` 무료 정책 적용 | 연이 → 네빌 명상 실습 → 로그인 → 30분 또는 60분 명상 시작 | 로그인 후 이용. 회차는 현재 화면에서 진행 | **일부만 이식**. 360px mock 시계에서 두 회차 단계 전환·멈춤과 재개·곡 선택·완주 확인. 음원은 실기기 재생 확인 필요 |
| 올림푸스 신탁 | 독립 웹 `/olympus/`의 생일 수동 입력과 `OlympusVIPLounge.jsx`의 별자리·오늘의 신탁. 꽃돼지 홈의 프로필 인계는 별도 인증 경로 | 연이 → 올림푸스 오늘의 신탁 → 생년월일 → 신탁 듣기 | 수동 신탁은 로그인·결제 없이 실행. 화면에 표시 | **일부만 이식**. 360px 게스트로 두 별자리 신탁. 내 신탁과 커플 궁합에서 모의 로그인, 소유 프로필 Swiss 7행성 및 상승점, 상대 생일로 원본 간이 배치·궁합 4종까지 확인. 실기기 미검증 |
| 디비야 요가 | `/yoga-guru.html` → 몸·마음 서술과 30분 가네샤/60분 시바 → 웹 공통 프롬프트와 `worker/routes/yoga-guru.js`의 코스 스키마·시간 검증 | 꿀꿀운세 → 디비야 요가 → 로그인 → 수련 입력 → 전용 mock 단건 → 구매 기록 | 웹 `yoga-guru-per-use`의 두 코스 5,000원. 토스 SKU 미등록. 주문·계정·환경·입력 해시 검증 후 원본 실행 원장에 저장 | **일부만 이식 · 콘솔·운영 설정 필요**. 360px 두 코스 모두 입력 복원·생성 중 이탈·같은 주문 재개·원본 수련 단계·음악 전환·마지막 단계 복원·다른 계정 URL 거부. Worker mock 32개·웹 UI 3개 통과. 운영 LLM·토스 SKU 및 실기기 오디오 동작 미검증 |
| 나크샤트라 개인 심화 상담 | `app/nakshatra/ai/NakshatraAiClient.tsx` → `worker/routes/nakshatra-ai.js`의 출생 근거·선택 질문·결정판 9장 원본, 구형 3덱 리더 | 꿀꿀운세 → 나크샤트라 개인 심화 상담 → 로그인 → 출생·질문 → (mock) 토스 단건 → 구매 기록 | 웹 30,000원 상품 원장과 과거 권리 유지. 토스 콘솔 SKU 미등록, 구매 버튼 미노출. 소유자·환경·입력 해시·주문 재확인 | **일부만 이식 · 콘솔·운영 설정 필요**. 360px 3/9 생성 중 이탈 → 보관함 → 9장 완료 → 원문 재열람, 다른 계정 URL 거부·주문 1건. 원본 Worker/웹 과거 구매 회귀 42개 통과. 저장 프로필 선택·원문 PDF 생성과 SDK 저장 요청 mock 확인. 실기기 파일 열기·운영 생성 미검증 |
| 나의 나크샤트라 | `worker/routes/nakshatra.js:resolveNatal`의 일본 구력과 베다 Lahiri 달·출생 근거, 원본 `LifeReading`의 다섯 주제 | 꿀꿀운세 → 나의 나크샤트라 → 양력 날짜·도시·시각 → 두 전통의 성향과 일·사랑 등 다섯 장 | 게스트 무료, 현재 화면 | **일부만 이식**. 360px 5개 주제·출생 시각 미상 근거·당일 달과 격각·타라발라. 도시 프리셋 11곳, 로그인하면 소유 프로필로 입력 가능. 운영 Swiss·기기 미검증 |
| 나크샤트라 동서 궁합 | `worker/routes/nakshatra.js:resolveCompat`와 원본 `CompatResultView` | 꿀꿀운세 → 동서 궁합 → 로그인 → 두 사람의 출생 정보 → 여덟 쿠타, 동양 숙요의 거리·역할 | 로그인 후 무료, 기존 웹 구매 기록은 웹 소유자 경계 유지 | **일부만 이식**. 360px 두 도시·8항목·재입력·주문 0. 두 입력에 저장 프로필 선택 가능. 초대 링크·실기기 미검증 |
| 나크샤트라 지배성 리포트 | `/nakshatra/lord-report/`와 `buildNakshatraLordReport`의 11절 | 꿀꿀운세 → 지배성 리포트 → 출생 프로필 → 리포트 펼치기 | 원본 무료 키와 본인의 프로필, 재계산 | **일부만 이식**. 360px에서 11절·0주문. 웹의 과거 해금과 토스 계정 분리. 실제 기기 미검증 |
| 나크샤트라 다샤 인생지도 | `/nakshatra/dasha-map/`와 `buildNakshatraDashaMap`의 시기별 지도 | 꿀꿀운세 → 다샤 인생지도 → 출생 프로필 → 시기별 대주기와 부주기 | 토스 로그인·무료 계산, 원본 대주기별 9개 부주기·대운·현재 구간 | **일부만 이식**. 360px에서 웹 타임라인 항목 수·무과금 검증, 실기기 미검증 |
| 나크샤트라 택일 | `app/nakshatra/muhurta/MuhurtaClient.tsx` · `worker/routes/nakshatra-premium.js`의 달 황경과 일별 숙요·타라발라 | 꿀꿀운세 → 나크샤트라 택일 → 출생 프로필·목적·시작일 → 추천·유의일, 기간의 모든 날짜 | 토스 로그인과 소유 프로필, 무료 정책 키 확인, 현재 화면 | **일부만 이식**. 360px, 6가지 목적·60일과 주문 0. 운영 Swiss·실기기 미검증 |
| 나크샤트라 VVIP 코덱스 | `app/nakshatra/vvip/VvipClient.tsx` · 원본 VVIP 빌더의 명식·대가·27수 지형·지배성·다샤 5장 | 꿀꿀운세 → 나크샤트라 VVIP 코덱스 → 출생 프로필 → 코덱스 펼치기 | 같은 계정의 출생 프로필, 무료 계산, 결과는 현재 화면 | **일부만 이식**. 360px 다섯 장·지형 27행·다샤 해설. 원본 표지·장 PDF 생성 및 토스 SDK 저장 요청 확인. 운영 Swiss·실기기 파일 열람 미검증 |
| 이집트 신탁 | `js/oracle-kcg.js`의 12신 중 세 장, 사랑·재물·성취 분류, 자리별 합독과 헤카·파피루스·전문가 프롬프트 | 연이 → 이집트 신탁 → 질문 → 카드 세 장 → 세 신의 신탁 열기 | 게스트 공개, 결제 없음, 결과는 현재 화면 | **일부만 이식**. 360px에서 세 질문 분야와 카드 재선택, 일곱 결과 단락, 원본 프롬프트 확인. 실기기 미검증 |
| 영국 홍차점 | `royal-tea-oracle.html`의 질문 분야 5가지, 날짜와 사용자 키 시드, 원본 찻잔 그림·8장 감정서 | 연이 → 영국 홍차점 → 분야 선택 → 찻잔 읽기 | 게스트도 무료. 로그인한 토스 사용자는 세션 소유자 키로 같은 날짜·질문을 재현 | **일부만 이식**. 360px에서 5개 질문별 찻잎 세 형상과 8장, 재실행 동일 인장 확인. 실제 기기 미검증 |
| 주역 거북점 | `js/iching-engine.js`의 64괘·상하괘·질문 분기·오행·일곱 장·전문가 프롬프트 | 연이 → 주역 거북점 → 질문 → 등껍질 길게 누르기 | 게스트 공개, 결제 없음, 결과는 현재 화면 | **일부만 이식**. 원본 64괘 회귀와 360px 실제 홈 입력·7장·질문 프롬프트 확인. 실기기 제스처와 복사 미검증 |
| 스톤헨지 룬 | 원본 `StonehengeRune.jsx`의 네 가지 펼침과 상세 | 연이 → 스톤헨지 룬 | 네 가지 무료 펼침과 상세, 원본에서 직접 만드는 질문 프롬프트, 토스 공유 | **일부만 이식**. `350768ae1`과 원본 컴포넌트 재사용 |
| 영냥이의 점술방 시즌 1 | 웹 연재 공개 게이트를 그대로 적용해 서장 18쪽, 공개 회차를 표시 | 영냥이 → 시즌 1 읽기 → 공개 회차 → 이전·다음 쪽 | 게스트 공개. 세 번째 쪽부터 같은 단말의 이어 보기 | **일부만 이식**. 1화 18쪽 그림·대사, 재실행과 그림 재시도, 2화(11/21) 공개 경계 확인. 실제 기기의 정적 이미지 네트워크와 다음 AIT 반영 확인 필요 |
| 공개 웹툰·서비스 이용 안내 | ServiceGuide 원본 안내5편, 상담 웹툰14편(흑월 포함)의 그림·대사·CTA | 홈 → 이용 안내 웹툰 → 안내/대표/전문/흑월 → 원본 상담 입력. 기존 서재 진입도 유지 | 게스트 공개 설명, 상담별 로그인·상품 정책은 기존대로 | **이미 동작**. QR20 실제 Linux AIT19편 전체 그림·원문·CTA·뒤로가기/분류 복원 PASS, 운영 그림428 URL 정상. [근거](./webtoon-guide-20261116.md). 실기기 네트워크 미검증 |
| 공개 계산 | 드림 타로 1~5장, 이파 256오두·네 주제, MBTI 동물 256쌍 | 꿀꿀운세 → 나를 알아가는 운세 | 게스트 계산 | 원본 함수·질문·해석 사용. 일부만 이식, 기기 복사·공유 미검증 |
| 연이·영냥이 홈 위젯 | 웹 HomeWidgetStudio의 그림·꽃말·오늘 운세 | 연이 → 연이의 서재 → 달빛 홈 화면 | 게스트, 6가지 원본 미리보기 | **일부만 이식**. 360px 렌더 통과. Android 전용 위젯 고정은 기존 앱에서 사용 |
| 정신분석 해몽 | 8~6,000자 꿈 기록과 원본 자동 말투·5장 10부분 | 연이 → 깊이 읽는 리포트 → 정신분석 해몽 | 토스 로그인, 같은 주문·계정에 원문 저장 | **일부만 이식**, **콘솔·운영 설정 필요**. mock 이탈·재개·타인 접근 거절. 영냥이 보관함과 구분 |
| 자미두수 궁별 AI 과거 기록 | 웹 구매 기록·원본 세션, 섬 상담 GET 결과 | 자미두수 상세 풀이 → 기존 운명의 섬 상담 → 웹 구매 기록 | 기존 웹 계정에서 완료·부분 원문 조회, 타인·환불 거절 | 일부만 이식. 웹 신규 생성 410, 실기기 브라우저 전환 미검증 |
| 운명의 섬 12궁 고정 심층 리포트 | 웹 /island-consult/?view=report → 구입 당시 프로필 | 기존 운명의 섬 상담 → 웹 12궁 심층 리포트 확인 | 웹 출생정보 구매 권리를 확인한 뒤 원래 명반으로 결정론 계산, PDF 재열람 | 일부만 이식. 새 구매 없음 |
| 이용권·월정석·단건 웹 내역 | 웹 /points/history/ → 내역·주문 상세 | 내 정보 → 웹 이용권·월정석 내역 → 웹 이용 내역 열기 | 기존 웹 계정에 귀속. 토스 영수증·사용자 식별자는 전달하지 않음 | 일부만 이식. 토스 내 별도 충전·판매 없음 |

한국어 말투는 웹 `Consultation.tsx`가 존댓말로 초기화한다. 반말·존댓말 라벨은 `voice-style-copy.ts`에 남아 있지만 현행 원본에서 두 말투를 전환하는 입력은 확인되지 않았다. 상담 챕터 수는 상품·상담 종류별 `consultationManifest`로 산출한다. 실제 카드 배열을 고르는 타로의 최종 챕터는 선택한 배열을 적용한 저장 원본을 따른다.

러브 코드는 **일부만 이식**했다. 꿀꿀운세의 사주 리포트에서 상대 출생정보 매칭 또는 16인 캐릭터 선택으로 진입한다. 시뮬레이션은 원본처럼 로그인 후 무료로 시작하며 내 명식과 선택으로 결말을 표시한다. 마지막 화면은 기기에 저장하지 않는다.

사주 궁합은 꿀꿀운세 → 사주 리포트 → 두 사람의 사주 궁합에서 연애·사업·친구 유형과 두 사람의 출생정보를 입력한다. 원본 점수·합충·전생 근거로 웹의 같은 Worker가 챕터를 생성하며 소유 주문의 원문은 꿀꿀운세 구매 기록에 남는다. **일부만 이식**. mock 구매·중단 복구·같은 원문 재열람은 검증했고 토스 SKU 등록과 Worker 승격은 대기 중이다. 러브 코드 시뮬레이션은 별도 기능이다.

### 시빌라 연간 대비 리포트

일반 홈 → 꿀꿀운세 → 사주 리포트 → 시빌라에서 게스트가 출생정보와 연도를 선택한다. 웹 `/api/sibyl/preview`의 요약·기질·주의점·실천 행동을 사용한다. 360px에서 연도를 바꾸고 원본 Worker 응답과 대조했다. 심층 리포트는 토스 계정에 저장한 프로필을 선택한다. 같은 출생정보를 한 번 해금하면 연도별 원본 10장과 월별 계획을 구매 기록에서 다시 읽는다. 360px mock 구매 한 건으로 2개 연도, 작성 중 종료·재개, 다른 계정의 URL 거절을 확인했다. 실판매는 시빌라 전용 SKU 확인이 필요하다.

### 사주 가디언

일반 홈 → 꿀꿀운세 → 사주 리포트 → 사주 가디언. 웹의 출생정보 해금을 기준으로 같은 계정·출생정보·상품의 주문을 확인한다. 원본 인장·가디언 성격·십성 패널과 영문 이미지 프롬프트를 사용한다. 360px에서 mock 주문·인장·프롬프트·다른 계정 접근 거절을 확인했다. 서버 저장 원문을 다시 열며 가디언 전용 SKU는 콘솔 확인이 필요하다.

## 연이·찻집·네오 후속 구현 (2026-11-14)

모의판에서 연이 편지, 찻집·네오의 독립 상품 목록과 주문·상담 저장을 연결했다. 최종 Linux AIT `80bd0336a` / run `43566721402`에서 **연이 기본6·등급형21 + 찻집6 + 네오 단독4·상대방4 = 41경로** 모두 일반 홈 → 원본 입력 → 모의 구매·생성 → 후속 답변 → 앱 재진입·구매 기록 → 다른 계정 거절을 통과했다. 기존11에 신규30개 하위 입력 경로를 더한 것으로, 41개의 완성 서비스를 뜻하지 않는다. [전체 실행 기록과 휴대폰 버튼 안내](./remaining-modes-20261114.md), [상품별 AIT 증거](./ait-verification-20261114.json)를 참조한다.

비공개 모의판 **20261114-15**의 배포 ID는 `01a1d8ea-a09b-7e48-b1bc-e70faae36c8c`다. 콘솔 QR의 PNG 디코딩으로 같은 ID를 확인했다. 찻집은 **사주·공동 사주·사주 궁합·숙요 궁합·타로 3장·타로 5장**의 여섯 featureKey별 검증 근거를 연결했고 연이 등급형21은 네오 편지의 검증으로 확장하지 않았다. **110개 후보·14개 동작·96개 일부만 이식** 판정을 유지한다. 신규 실판매·Worker 승격·실기기·검토 요청은 별도 단계다.

## 비공개 Linux 번들에서 실행한 범위

2026-11-14 Ubuntu 빌드 `1915f9705`에서 만든 비공개 일반판 `20261114-12`와 모의판 `20261114-13`을 360 × 740 화면에서 열었다. 일반판은 캐릭터 홈에서 검색 가능한 73개 버튼을 각각 눌러 화면이 열린 것을 확인했다. 110개 기능은 공유 화면의 하위 입력과 모드를 포함한다. 73개 경로의 버튼 이름·실제 주소·첫 화면과 상품별 결과 검사는 [AIT 실행 증거](./ait-verification-20261114.json)에 있다.

- 일반판에서 영냥이의 기존 주문을 연 뒤 결과 조회를 한 번 끊고 앱을 다시 열었다. 같은 계정은 저장 원문을 받았고, 다른 계정으로 같은 주소를 열면 본문이 거절됐다. 추가 결제·생성 요청은 0건이었다.
- 모의판에서는 영냥이 28개 상품 각각을 홈에서 선택해 입력하고 모의 주문·생성을 마쳤다. 앱을 닫았다 다시 열어 각 상품의 원문과 주문·생성 횟수 1회를 확인했다. 영냥 신점은 별도 모의 SKU의 첫 답·심화 답·재열람과 다른 계정 URL 거절까지 같은 AIT에서 검증했다.
- 무료 계산은 반려동물 사주·만세력·베다, 타로 8종, 주석·룬·이파·거북·찻잎·케메트, 자미 섬, 사주·자미 공개 12절, 위젯, 플래너, 시빌라, 관상과 웹툰 등을 검사했다. 관상은 합성 사진과 고정 랜드마크, 웹툰 아트는 웹의 로컬 원본으로 확인했다. 기본 사주 결과 카드 6개와 반려동물 목록 재진입도 검사했다. 네이티브 카메라·공유·키보드와 토스 서버 운영 연동은 실기기 항목이다.

## 판매와 과거 구매

`worker/toss/catalog.js`에 가격·콘솔 증거가 있는 SKU는 연이 사주 4,950원과 영냥이 사주 고등어 9,900원, 연어 14,850원, 광어 19,800원, 참치 29,700원이다. 상품 ID·SKU·증거 링크는 JSON의 `registeredProducts`에 있다. `apps/toss/src/release.ts`가 신규 실구매를 닫고 있다. 웹의 이용권·월정석·단건 결제와 기존 결과 소유권은 각 서비스 원장을 따른다. `worker/toss/unified-records.js`와 `canonical-yeongnyangi.js`가 꿀꿀운세·영냥이 기록을 구분한다.

## 검증 기준

- `node docs/toss/build-service-inventory.mjs`로 원장에서 JSON을 재생성하고 `node --test apps/toss/test/inventory-contract.test.mjs`로 별칭·누락·상태 회귀를 확인한다.
- `reducedBundle`은 기존 비공개판 홈, `currentEntry`는 새 배포 진입 소스, `bundleVerification`은 배포 AIT 브라우저 실행 범위다. 로컬 mock은 실제 토스 휴대폰 결과와 구분한다. ‘이미 동작’은 해당 기능의 웹 입력·결과를 실제 Linux AIT에서 확인한 경로에만 사용한다. 토스 앱에서 누른 결과는 별도로 기록한다.
- 별도 운영 게이트는 Worker 승격, 인증 정보 등록, 상품 노출, 심사 요청, 최종 출시다. 홈·보관함과 무료 콘텐츠는 각 기능의 접근 정책에 따라 검증한다.

## 일반 홈에서 확인한 경로

| 일반 홈에서 누를 순서 | 검증한 결과 | 운영 또는 실기기 확인 |
|---|---|---|
| 영냥이 → 사주 상담 → 질문 입력 → 프로필 → 결제 확인 | 작성 중 질문 복원, 모의 로그인·주문·생성 중 종료, 재진입 후 같은 원문, 다른 계정의 URL 거절. 별도로 360px에서 28개 상품 모두 고유 주문·생성 1회·보관함을 실행. 타로 4등급은 결제 전 78장 배열 선택 | 휴대폰 키보드·토스 상단 뒤로가기 및 기존 소유자의 실기기 재열람 |
| 꿀꿀운세 → 운세 찾기 → 네오·작명·손금 | 원본 예화가 있는 73개 목적지를 검색. 이메일 결정서는 최대 10개 질문, 계정별 접수 원문·발송 상태. 손금은 원본 판독 완료 후 별도 주문 권한을 얻어 열람 | 실제 Vision·실제 이메일·상품 노출은 검증 범위 밖 |
| 꿀꿀운세 → 시빌라·가디언·운명의 나침반 | 무료 시빌라 연도 선택, 별도 심층 상품은 모의 권리 1건으로 두 연도의 각 10장. 가디언은 인장과 원본 영문 프롬프트. 나침반은 공개 명반, 로그인 무료 세 갈래, 별도 유료 10장 | 콘솔 SKU·판매가·원격 Worker 설정 |
| 꿀꿀운세 → 운기 다이어리 → 오늘·기록·달력·통계 | 원본 월 단위 저장 내역에서 날짜를 고르고 일기와 할 일 재열람. 게스트는 로그인·결제 없이 사용 | 웹에서 작성한 기존 기기 저장자료는 별도 보관 |
| 내 정보 → 웹 이용권·월정석·주문 내역 | 웹 원래 구매 계정의 열람 주소. 다른 계정의 원문 거절, 토스 자격 증명의 전달 없음 | 토스에서 시스템 브라우저 전환 및 원래 웹 계정 로그인 |
| 꿀꿀운세 → 인생 총운 또는 인생의 책 → 생년월일·관심 분야 → 단건 결제 확인 | 두 상품의 독립 모의 가격·주문, 입력 직후 원문 조회와 기록 보관함 재열람, 다른 계정 같은 주소 차단. 360px 정상 홈에서 확인 | 토스 콘솔의 각 상품별 SKU·가격 및 실기기 |
| 꿀꿀운세 → 타로 리딩 → 레노먼드 또는 오라클 | 게스트 레노먼드 36장 중 6장 프롬프트. 유료 오라클은 원본 77개 배열·4등급 중 12장 배열의 모의 구매·재열람 확인 | 유료 4등급 콘솔 설정 및 실기기 |
| 꿀꿀운세 → 연이·네오의 상담 편지 | 기본 12개 편지 전체를 각 상담자의 구매 기록에서 확인. 질문 상품은 상담자별 21개, 모의 등급·추가질문·복구 분리 | 연이 사주 4,950원 외 편지 상품별 승인 필요 |
| 꿀꿀운세 → 전문가 상담·초융합·연애 비책 | 숙요 포함 8개 원본 폼에서 모의 주문 한 건, 생성 후 앱 재진입, 내 구매 기록으로 재열람·계정 B 차단. 자미와 신년은 이전 조회를 취소한 뒤 다시 열어도 원문을 받는다. | 상품별 콘솔 원장·운영 생성·실기기 |
| 꿀꿀운세 → 반려동물 사주·만세력·베다점 출생차트 | 세 기능 모두 게스트 출생 입력에서 결과까지 확인. 반려동물 심층 상담은 로그인에서 구분. 서양 원본 차트·무료 10종과 숙요 기본·네 도구도 게스트 입력을 지원하고, 저장 프로필을 쓰는 기능은 계정 경계를 유지 | 기기 날짜·시각 입력기 |
| 꿀꿀운세 → 핀란드 주석점 또는 사주 그림 → 재물운 보물지도 | 주석점 세 주제, 사주 그림 13종의 공개 응답 비교, 보물지도와 아바타 원문을 360px에서 확인 | 네이티브 공유 및 클립보드 |

## 운영 적용과 실기기 확인

| 별도로 적용할 항목 | 설정 또는 대상 | 사용자에게 미치는 영향 |
|---|---|---|
| 운영 Worker 승격 | 검증한 Worker의 `/api/toss` 상담·가격 원장·복구 경로, 해당 상품의 기존 생성기 및 소유 조회 인덱스 | 새 미니앱이 추가된 API로 원문을 조회하고 지연 작업을 이어갈 수 있다. |
| 로그인과 자격 증명 | 토스 로그인 등록, Worker의 `TOSS_MTLS` 인증서 바인딩과 `TOSS_MTLS_EXPIRES_AT`, `TOSS_IDENTITY_KEY`, `TOSS_DATA_KEY`, 연결 해제용 `TOSS_CALLBACK_AUTHORIZATION`을 사용한다. 구현은 `worker/toss/partner.js`, `session.js`, `routes.js` | 파트너 계정·영수증 조회와 계정 연결 해제에 사용한다. 기존 암호화 자료에 연결된 키를 보존한다. |
| 실제 판매 버튼 | 상품별 콘솔 SKU·소비자 표시가와 서버 원장 대조, `TOSS_RELEASE_READY`, `NEW_PURCHASES_AVAILABLE`의 별도 승인 | 연이 사주 4,950원은 그 편지에만 연결된다. 영냥이 또는 다른 상담은 각자의 SKU가 필요하다. 이미 산 주문은 구매 이력에서 확인한다. |
| 검토와 출시 | 토스 콘솔에서 비공개 테스트, 검토 요청, 최종 출시가 각각 별도 단계 | 현재 외부 전달 완료 범위는 비공개 테스트 QR이며, 최신 코드의 새 QR·운영 적용·검토·출시는 각 단계의 검증과 구체 설정 확인 후 진행한다. |

일반판에서는 전체 → 운세보는 영냥이 → 사주 상담 → 질문 입력으로 들어간다. 키보드를 올린 채 ‘상담과 결제 확인하기’까지 스크롤한다. 토스 상단 뒤로가기로 돌아갔다가 같은 상담을 열어 질문 복원과 입력 위치를 확인한다.

모의판에서는 상단에 ‘비공개 모의 상담 · 실제 결제 없음’이 보인다. 모의 계정 A에서 영냥이 → 서양 점성술 상담 → 질문 → 상담과 결제 확인하기 → 토스로 로그인하기 → 프로필 → 모의 1원으로 진행한다. 결과가 열리면 앱을 닫고 같은 QR → 영냥이 → 영냥이 보관함에서 같은 글을 연다. 결과 화면에서 모의 계정 B로 바꾸면 A의 본문이 숨겨져야 한다. 모의 프로필과 결과 문단은 테스트 자료이며, 일반판에서의 기존 웹 구매 권리와 별도로 저장한다.

<!-- generated-service-index -->
<details>
<summary>웹·토스 전체 기능 127개 펼치기</summary>

| 기능 | 웹 진입 | 토스 진입 | 일반 홈 검증 | 이식 | 배포 AIT 세부 검사 |
|---|---|---|---|---|---|
| 십이운성 동물점 | /saju/animal-destiny/ | /saju/animal-destiny | 홈 버튼 · 십이운성 동물점 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 애니멀 토템 | openAnimalTotemModal | /animal-totem/ | 홈 버튼 · 애니멀 토템 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 점성술 | /?action=cdHomeAstroEntry | /astrology | 홈 버튼 · 서양 점성술 출생차트 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 점성술 전문가 상담 | /astrology-ai | /astrology-ai/ | 홈 버튼 · 점성술 전문가 상담 | 콘솔·운영 설정 필요 | experts |
| 최애운명 | /saju/destiny-bias | /bias | 홈 버튼 · 최애운명 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 혈액형 테스트 | /blood-type-app | /mini-games/?play=blood-type | 홈 → 꿀꿀운세 → 미니 운세 게임 → 혈액형 테스트 · 소스 연결 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 나의 일 스타일 | /saju/career-style/ | /saju/career-style/ | 홈 버튼 · 나의 일 스타일 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 상담 세계관 웹툰 | /ggulggul/#homeStoryTitle | /consultations/stories | 홈 버튼 · 달빛 상담 웹툰 서가 | 이미 동작 | stories |
| 코스믹 소울 명상 | /cosmic-soul-meditation.html | /meditation/cosmic | 홈 버튼 · 코스믹 소울 명상 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 운명의 나침반 | /destiny-compass/ | /destiny-compass | 홈 버튼 · 운명의 나침반 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 운명의 갈림길 | /destiny-compass/ | /destiny-compass | 홈 버튼 · 운명의 나침반 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 운명의 지도 심층 리포트 | /destiny-compass/ | /destiny-compass | 홈 버튼 · 운명의 나침반 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 미래 시뮬레이션 | /destiny-compass/ | /destiny-compass | 홈 버튼 · 운명의 나침반 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 삶의 항로 | /destiny-compass/ | /destiny-compass | 홈 버튼 · 운명의 나침반 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 사주로 보는 인연의 장소 | /saju/destiny-meeting-place | /saju/destiny-meeting-place/ | 홈 버튼 · 운명의 인연 장소 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 데스티니 포커 | /destiny-poker | /mini-games/?play=destiny-poker | 홈 → 꿀꿀운세 → 미니 운세 게임 → 데스티니 포커 · 소스 연결 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 꿈해몽 | /dream/ | /dream/tarot | 홈 버튼 · 드림 타로 | 콘솔·운영 설정 필요 | tarot |
| 정신분석 해몽 | openPsychoDreamModal | /dream/psycho/ | 홈 버튼 · 정신분석 해몽 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 사주로 보는 여행지 | js/core/saju/reportDashboard.js:trip -> energyCoordCard | /saju/sections | 홈 버튼 · 사주 리포트 | 콘솔·운영 설정 필요 | sections |
| 전문가 관상 분석 | /animal/physio | /animal/physio/ | 홈 버튼 · 전문가 동물 관상 | 콘솔·운영 설정 필요 | face |
| 유명인 사주 | /insights/famous-saju/ | /insights/famous-saju | 홈 버튼 · 유명인 사주 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 점성술 꽃 | /index.html?action=openAstrologyFlowerStudio | /flower | 홈 버튼 · 운명의 꽃 | 일부만 이식 | 상품별 로컬 근거는 JSON 참조 |
| 대화형 운명 상담 | /fortune-chat/ | /fortune-tea-house/?counsel=letter | 홈 버튼 · 연이의 상담 편지 | 콘솔·운영 설정 필요 | character-letter-saju, character-letter-ziwei, character-letter-sukuyo, character-letter-vedic, character-letter-astrology, character-letter-tarot, remaining-letter-saju, remaining-letter-ziwei, remaining-letter-sukuyo, remaining-letter-vedic, remaining-letter-astrology, remaining-letter-tarot, remaining-letter-saju-mackerel, remaining-letter-saju-salmon, remaining-letter-saju-flounder, remaining-letter-saju-tuna, remaining-letter-ziwei-mackerel, remaining-letter-ziwei-salmon, remaining-letter-ziwei-flounder, remaining-letter-ziwei-tuna, remaining-letter-sukuyo-mackerel, remaining-letter-sukuyo-salmon, remaining-letter-sukuyo-flounder, remaining-letter-vedic-mackerel, remaining-letter-vedic-salmon, remaining-letter-vedic-flounder, remaining-letter-vedic-tuna, remaining-letter-astrology-mackerel, remaining-letter-astrology-salmon, remaining-letter-astrology-flounder, remaining-letter-tarot-mackerel, remaining-letter-tarot-salmon, remaining-letter-tarot-flounder |
| 포춘 피쉬 | /fortune-teller-fish | /mini-games/?play=fortune-fish | 홈 → 꿀꿀운세 → 미니 운세 게임 → 포춘 피쉬 · 소스 연결 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 운세 프롬프트 생성기 | /fortune/prompt-hub/ | /fortune/prompt-hub/ | 일반 홈의 진입 코드 확인 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 운명의 찻집 | /fortune-tea-house/ | /fortune-tea-house/ | 홈 버튼 · 연이 · 운명의 찻집 | 콘솔·운영 설정 필요 | character-tea-saju, remaining-tea-saju, remaining-tea-sajuJoint, remaining-tea-tarot, remaining-tea-tarotFive, remaining-tea-sajuCompatibility, remaining-tea-sukuyo |
| 무료 운세 전체 목록 | /free/ | /free/ | 일반 홈의 진입 코드 확인 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 초융합 심층 리딩 | /fusion-fortune/ | /fusion-fortune/ | 홈 버튼 · 초융합 운세 | 콘솔·운영 설정 필요 | experts |
| 지오맨시 흙점 | openGeomancyOracle | /geomancy/ | 홈 버튼 · 지오맨시 흙점 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 명리 헬스 리포트 | js/core/saju/reportDashboard.js healthReportCard | /saju/sections | 홈 버튼 · 사주 리포트 | 콘솔·운영 설정 필요 | sections |
| 흑월의 주의 시기 상담 | /heukwol/ | /heukwol/?consult=1 | 홈 버튼 · 흑월의 경고 상담 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 흑월 이야기 | /heukwol/#heukwol-story | /consultations/stories?story=heukwol | 일반 홈의 진입 코드 확인 | 이미 동작 | stories |
| 홈 화면 꾸미기 | /app/home-widget/ | /app/home-widget | 홈 버튼 · 연이의 달빛 홈 화면 | 이미 동작 | widget |
| 휴먼 디자인 | /human-design/ | /human-design | 홈 버튼 · 휴먼 디자인 차트 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 화투 인생 패 | /oracle/hwatu-life/ | /mini-games/?play=hwatu-life | 홈 → 꿀꿀운세 → 미니 운세 게임 → 화투 인생 패 · 소스 연결 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| IFÀ 오라클 | /ifa-oracle.html | /oracle/ifa | 홈 버튼 · 이파 오라클 | 이미 동작 | tarot |
| 자미두수 섬 해설·궁별 상담 | /island-consult/ | /ziwei/sections#island-history | 일반 홈의 진입 코드 확인 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 주역 거북점 | /oracle/juyuk/ | /oracle/turtle | 홈 버튼 · 주역 거북점 | 이미 동작 | turtle |
| 네오와 서한비의 붉은 실 | /karma-destiny-ai/ | /karma-destiny-ai/ | 홈 버튼 · 운명의 업 전문가 상담 | 콘솔·운영 설정 필요 | experts |
| 이집트 신탁 | openKemetModal | /oracle/kemet | 홈 버튼 · 이집트 신탁 | 이미 동작 | kemet |
| 르노르망 6장 | /tarot/prompt-maker/ | /tarot-library | 홈 버튼 · 타로 리딩 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 인생의 책 | /life-book-ai/ | /life-book-ai/ | 홈 버튼 · 인생의 책 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 인생 총운 전문가 상담 | /premium-unlock/ | /life-book-ai/?mode=lifeFortune | 홈 버튼 · 인생 총운 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 인생 스킬 트리 | /ggulggul/ 사주결과 인생스킬트리 타일 | /saju/sections | 홈 버튼 · 사주 리포트 | 콘솔·운영 설정 필요 | sections |
| 러브 코드 | /index.html?action=openLoveSimulation | /saju/love-simulation/ | 일반 홈의 진입 코드 확인 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 연애 비책 | /love-secret-ai/ | /love-secret-ai/ | 홈 버튼 · 연애 비책 | 콘솔·운영 설정 필요 | experts |
| 운기 다이어리와 플래너 | /diary/ | /diary | 홈 버튼 · 운기 다이어리 | 콘솔·운영 설정 필요 | diary |
| 만세력 | /manse/ | /manse | 홈 버튼 · 만세력 | 콘솔·운영 설정 필요 | guests |
| 마스터 인연의 서 | /master-love-codex/ | /master-love-codex/ | 홈 버튼 · 마스터 인연의 서 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 마스터 인연의 서 · 궁합편 | /master-love-codex/ | /master-love-codex/ | 홈 버튼 · 마스터 인연의 서 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 마야점 | /maya/ | /maya/ | 홈 버튼 · 마야 달력 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| MBTI 동물 궁합 | openMbtiModal | /mbti/animals | 홈 버튼 · MBTI 동물 궁합 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 미니 운세 게임 | /mini-games/ | /mini-games/ | 홈 → 꿀꿀운세 → 미니 운세 게임 · 소스 연결 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 달빛 연화당 | /moonlit-lotus/ | /moonlit-lotus/ | 홈 → 꿀꿀운세 → 달빛 연화당 · 소스 연결 | 일부만 이식 | 상품별 로컬 근거는 JSON 참조 |
| 달빛 음악 플레이어 | /music/ | /music | 홈 버튼 · 꿀꿀운세 음악실 | 일부만 이식 | 상품별 로컬 근거는 JSON 참조 |
| 나크샤트라 결정판 | /nakshatra/ | /nakshatra/resolve | 홈 버튼 · 나의 나크샤트라 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 숙요·나크샤트라 통합 상담 | /nakshatra/ai/ | /nakshatra/ai | 홈 버튼 · 나크샤트라 개인 심화 상담 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 동서 통합 궁합 | /nakshatra/compat/ | /nakshatra/compat | 홈 버튼 · 나크샤트라 동서 궁합 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 나크샤트라 다샤 인생지도 | /nakshatra/dasha-map/ | /nakshatra/dasha-map | 홈 버튼 · 나크샤트라 다샤 인생지도 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 나크샤트라 지배성 심화 리포트 | /nakshatra/lord-report/ | /nakshatra/lord-report | 홈 버튼 · 나크샤트라 지배성 리포트 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 택일 무후르타 | /nakshatra/muhurta/ | /nakshatra/muhurta | 홈 버튼 · 나크샤트라 택일 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 나크샤트라 VVIP 코덱스 | /nakshatra/vvip/ | /nakshatra/vvip-codex | 홈 버튼 · 나크샤트라 VVIP 코덱스 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 전문가 작명소 | /naming-ai/ | /naming-ai/ | 홈 버튼 · 사주 작명첩 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 네오에게 물어봐 | /neo-consultation/ | /neo-consultation/ | 홈 버튼 · 네오 작전 결정서 · 이메일 상담 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 네오 상담 편지 | /fortune-chat/?character=neo | /fortune-tea-house/?counsel=letter&persona=neo | 홈 버튼 · 네오의 상담 편지 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 팩폭 전략소 | /neo-operation-room/ | /neo-operation-room/ | 홈 버튼 · 네오 · 팩폭 전략실 | 콘솔·운영 설정 필요 | character-neo-saju, character-neo-ziwei, character-neo-vedic, character-neo-astrology, remaining-neo-saju, remaining-neo-saju-partner, remaining-neo-ziwei, remaining-neo-ziwei-partner, remaining-neo-vedic, remaining-neo-vedic-partner, remaining-neo-astrology, remaining-neo-astrology-partner |
| 네빌 명상 실습 | /neville-meditation.html | /meditation/neville | 홈 버튼 · 네빌 명상 실습 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 신년운세 | /new-year-ai-consultation/ | /new-year-ai-consultation/ | 홈 버튼 · 신년운세 전문가 상담 | 콘솔·운영 설정 필요 | experts |
| 라이트 노벨 | /codedestiny-novel.html | /novel | 홈 버튼 · 연이의 운명 노벨 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 올림푸스 신탁 | /index.html?action=openOlympusOracleModal | /olympus | 홈 버튼 · 올림푸스 오늘의 신탁 | 콘솔·운영 설정 필요 | olympus |
| 이모이 오미쿠지 | /emoi_omikuji_v2.html | /omikuji/ | 홈 버튼 · 이모이 오미쿠지 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 손금 | /palm-reading/ | /palm-reading/ | 홈 버튼 · 내 손금 리포트 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 전생 관상·전생 궁합 | /?action=openPhysiognomyApp | /past-life-face/ | 홈 버튼 · 전생 관상 | 콘솔·운영 설정 필요 | face |
| 나의 매력 클래스 | js/core/saju/reportDashboard.js:meryok -> specialCharmCard | /saju/sections | 홈 버튼 · 사주 리포트 | 콘솔·운영 설정 필요 | sections |
| 반려동물 사주 | /pet-saju.html | /pet-saju/ | 홈 버튼 · 반려동물 사주 | 콘솔·운영 설정 필요 | guests |
| 관상 | /physiognomy/ | /animal/physio/ | 홈 버튼 · 전문가 동물 관상 | 콘솔·운영 설정 필요 | face |
| 꿀단지 이용권 | /points/ | /settings#web-history | 일반 홈의 진입 코드 확인 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 심리테스트 | /psychotest/ | /psychotest/ | 홈 버튼 · 심리테스트 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 퀀텀 명리 엔진 | js/core/saju/reportDashboard.js:quantum -> quantumCard | /saju/sections | 홈 버튼 · 사주 리포트 | 콘솔·운영 설정 필요 | sections |
| 빌런 블랙리스트 | js/core/saju/reportDashboard.js:vilun -> villainCard | /saju/sections | 홈 버튼 · 사주 리포트 | 콘솔·운영 설정 필요 | sections |
| 관계 경계 상담 | /relationship-boundary-test/ | /relationship-boundary-test/ | 홈 버튼 · 관계 경계 리포트 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 영국 홍차점 | openRoyalTeaOracle | /oracle/royal-tea | 홈 버튼 · 영국 홍차점 | 이미 동작 | tea |
| 사주 | /?action=cdOneStepFreeSajuEntry | /saju/basic/play | 홈 버튼 · 기본 사주 | 콘솔·운영 설정 필요 | sections, dashboard |
| 나의 뇌구조 | /ggulggul/?action=cdOneStepFreeSajuEntry&section=destinyAnatomyCard | /saju/basic/play/?reading=brain | 일반 홈의 진입 코드 확인 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 무료 기본 사주 궁합 | /ggulggul/?action=cdOneStepFreeSajuEntry&section=compatCard | /saju/compatibility/ | 일반 홈의 진입 코드 확인 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 사주 고급 궁합 | /saju/compatibility/premium/ | /saju/compatibility/premium/ | 일반 홈의 진입 코드 확인 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 기존 구매 · 기본 사주 궁합 상담 | js/saju-compat-archive.js:openSajuCompatArchive | /saju/compatibility/?orderId=<소유 주문 ID> | 꿀꿀운세 구매 기록의 소유 주문 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 사주 FPTI | /saju-fpti/ | /saju-fpti/ | 홈 버튼 · 사주 FPTI | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 사주 가디언 아트 | /saju-guardian | /saju-guardian/ | 일반 홈의 진입 코드 확인 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 사주 그림 프롬프트 | index.html:사주 리포트 | /saju/sections | 홈 버튼 · 사주 리포트 | 콘솔·운영 설정 필요 | sections, dashboard |
| 사주 요리 웹툰 | /recipes/ | /recipes/ | 홈 → 꿀꿀운세 → 이야기·음악 → 사주 요리 웹툰 · 소스 연결 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 시빌라 연간 대비 리포트 | /saju/sibyl/ | /saju/sibyl/ | 일반 홈의 진입 코드 확인 | 콘솔·운영 설정 필요 | sibyl |
| 시크릿 하우스 | js/core/saju/reportDashboard.js secretHouseEntryCard → openSecretHouseRoute | /saju/sections | 홈 버튼 · 사주 리포트 | 콘솔·운영 설정 필요 | secretHouse |
| 스톤헨지 룬점 | /index.html?action=openRuneOracle | /oracle/rune | 홈 버튼 · 스톤헨지 룬 | 이미 동작 | tarot |
| 숙요점 | /?action=cdHomeSukuyoEntry | /sukuyo | 홈 버튼 · 기본 숙요점 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 숙요점 궁합 전문가 상담 | /sukuyo-compatibility-ai/ | /sukuyo-compatibility-ai/ | 홈 버튼 · 숙요점 궁합 전문가 상담 | 콘솔·운영 설정 필요 | experts |
| 타로 | /?action=cdHomeTarotEntry | /tarot-library | 홈 버튼 · 타로 리딩 | 콘솔·운영 설정 필요 | coreTarot |
| 천체의 선율 | /celestial-harmony.html | /tarot-library | 홈 버튼 · 타로 리딩 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 원석 소울 타로 | /tarot/crystal-soul/ | /tarot-library | 홈 버튼 · 타로 리딩 | 콘솔·운영 설정 필요 | tarot |
| 태양 회복 타로 | /tarot/healing/ | /tarot-library | 홈 버튼 · 타로 리딩 | 콘솔·운영 설정 필요 | coreTarot |
| 이직 운명의 카드 | /tarot-ijik.html | /tarot-library | 홈 버튼 · 타로 리딩 | 콘솔·운영 설정 필요 | tarot |
| 우리는 무슨 사이? | openTarotLoveModal | /tarot-library | 홈 버튼 · 타로 리딩 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 말과 행동 사이 타로 | /tarot/mindscan/ | /tarot-library | 홈 버튼 · 타로 리딩 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 수비학 타로 | /tarot/numerology/ | /tarot-library | 홈 버튼 · 타로 리딩 | 콘솔·운영 설정 필요 | tarot |
| 타로 오라클 상담 | /tarot/prompt-maker | /tarot-library | 홈 버튼 · 타로 리딩 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 재회운 타로 | openTarotReunionModal | /tarot-library | 홈 버튼 · 타로 리딩 | 콘솔·운영 설정 필요 | tarot |
| 자기 기준 타로 | /tarot/self-esteem/ | /tarot-library | 홈 버튼 · 타로 리딩 | 콘솔·운영 설정 필요 | coreTarot |
| 십이지신 천운 타로 | openTarotYearFortuneModal | /tarot-library | 홈 버튼 · 타로 리딩 | 콘솔·운영 설정 필요 | tarot |
| 핀란드 주석점 | /oracle/sikojen-povailu/ | /oracle/sikojen-povailu | 홈 버튼 · 연이의 핀란드 주석점 | 이미 동작 | tarot |
| 오늘의 운세 | /today/ | /today | 홈 버튼 · 오늘의 운세 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 베다점 | /?action=cdHomeVedicEntry | /vedic | 홈 버튼 · 베다점 출생차트 | 콘솔·운영 설정 필요 | guests |
| 윤달의 베다점 상담 | /vedic-ai | /vedic-ai/ | 홈 버튼 · 베다 전문가 상담 | 콘솔·운영 설정 필요 | experts |
| 연이의 마음 별자리 | /yeon-star-hug/ | /yeon-star-hug/ | 홈 → 꿀꿀운세 → 연이의 마음 별자리 · 소스 연결 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 운세보는 영냥이 | /yeongnyangi/ | /yeongnyangi/fortune/ | 일반 홈의 진입 코드 확인 | 콘솔·운영 설정 필요 | mobile-owner, mock-catalog |
| 영냥이 출석과 오늘의 운세 | /yeongnyangi/room/#daily | /daily | 영냥이 → 오늘의 운세와 출석 또는 영냥이의 방 → 오늘의 무료 운세 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 영냥이 상담 전 자주 묻는 질문 | /yeongnyangi/faq/ | /yeongnyangi/faq/ | 일반 홈의 진입 코드 확인 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 호라리 질문 차트 | /yeongnyangi/fortune/?mode=horary | /yeongnyangi/fortune/?mode=horary | 일반 홈의 진입 코드 확인 | 콘솔·운영 설정 필요 | sky |
| 프라쉬나 질문 상담 | /yeongnyangi/fortune/?mode=prashna | /yeongnyangi/fortune/?mode=spirit | 일반 홈의 진입 코드 확인 | 콘솔·운영 설정 필요 | sky |
| 영냥이의 방 | /yeongnyangi/room/ | /yeongnyangi/room/ | 홈 → 영냥이 → 영냥이의 방 · 소스 연결 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 영냥이의 오늘·내일 타로 | /yeongnyangi/room/#daily-tarot | /yeongnyangi/room/#daily-tarot | 홈 → 영냥이 → 영냥이의 방 → 오늘·내일 타로 · 소스 연결 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 영냥이 시즌 연재 | /yeongnyangi/season-1/ | /moonlight/season-1 | 일반 홈의 진입 코드 확인 | 이미 동작 | 상품별 로컬 근거는 JSON 참조 |
| 영냥이의 모자 | /yeongnyangi/room/#sorting-hat | /yeongnyangi/hat/ | 홈 → 영냥이 → 영냥이의 방 → 모자 이야기 · 소스 연결 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| Divya Yoga | /yoga-guru.html | /yoga-guru | 홈 버튼 · 디비야 요가 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 자미두수 | /?action=cdHomeZiweiEntry | /ziwei/chart | 홈 버튼 · 자미두수 명반 | 콘솔·운영 설정 필요 | sections |
| 자미두수 전문가 상담 | /ziwei-ai | /ziwei-ai/ | 홈 버튼 · 자미두수 전문가 상담 | 콘솔·운영 설정 필요 | experts |
| 자미두수 심층 리포트 | /ziwei/chart/ → 명반계산 → #ziwei-result-pdf | /ziwei/chart | 홈 버튼 · 자미두수 명반 | 콘솔·운영 설정 필요 | 상품별 로컬 근거는 JSON 참조 |
| 자미두수 운명의 섬 | /destiny-island.html | /ziwei/sections?reading=island | 일반 홈의 진입 코드 확인 | 콘솔·운영 설정 필요 | island |

</details>
<!-- /generated-service-index -->
