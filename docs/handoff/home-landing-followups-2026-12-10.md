---
status: done
updated: 2026-12-10
next: 없음 — 묶음 A·B 완료. 운영 배포 여부는 코디네이터가 사용자에게 묻는다(미승인)
---

# 홈 랜딩 후속 과제 (2026-12-10)

## 첫 행동
1. `git -C d:\Development\code-destiny fetch origin`
2. 루트 체크아웃(d:\Development\code-destiny)은 **편집 금지**.
   - 다른 세션의 미커밋 파일이 있다: index.html, public/ggulggul/index.html, lib/marketing/yehwa-home.mjs, app/mini-games/page.tsx, public/i18n/ko.json, 미추적 폰트 등.
   - origin/main보다 수백 커밋 뒤처져 있다.
3. `scripts/create-safe-worktree.ps1`로 origin/main에서 워크트리를 만든다. 이름은 home-landing-followups.
4. 그 워크트리에 이 문서를 `docs/handoff/home-landing-followups-2026-12-10.md`로 커밋한다.

## 지금 상태
- 워크트리: D:\Development\codedestiny-worktrees\home-landing-followups-20261210-162713 (브랜치 wt/home-landing-followups-20261210-162713, base bf07847f4d). 묶음 B도 이 워크트리를 쓴다.
- 홈 랜딩 v2는 운영에 반영됐다.
  - main a79e6c3c89, production run 48492516207. 웹·API가 같은 SHA다.
  - 이전 문서: docs/handoff/home-landing-v5-2026-12-10.md (done, bf07847f4d)
- 랜딩 코드
  - app/page.js (웹 분기)
  - app/components/HomeLandingSections.tsx
  - app/components/home-landing.module.css
  - app/home-main.module.css (카드 띠)
  - scripts/optimize-next-home-styles.mjs (첫 CSS 허용 목록)

## 승인 상태
- 사용자 원문(2026-12-10): "남은 과제도 진행해주면 좋겠고 토큰을 아끼고 싶은데 인수인계해서 하는게 더 싸면 그렇게 진행해줘"
  - 아래 4개 과제의 **구현·커밋·main push**가 승인됐다.
- **운영(production) 배포는 승인되지 않았다.**
  - 다 끝나면 코디네이터가 사용자에게 다시 묻는다. dispatch하지 말 것.
- 금지
  - 과금 LLM 실호출, 실결제, 운영 DB 쓰기
  - 실제 가격 값 변경
  - 테스트를 고쳐 우회하기
  - 루트 체크아웃 편집
  - 브랜치·PR 생성. 워크트리 브랜치는 main에 ff push만 한다(`git push origin HEAD:main`).

## 작업 규칙과 함정
- CLAUDE.md를 따른다.
  - 단계마다 `npm run check:fast` → 커밋
  - push 전에 `npm run check:pre-push`
  - push 직전에 `git fetch` 후 ff 가능 여부를 확인한다. 안 되면 rebase한다.
- 알려진 기존 실패: `__tests__/ui/home-service-separation.test.cjs`의 2번째 테스트(12 !== 4). base에서도 실패하므로 무관하다.
- 빌드하면 rss.xml 4개가 다시 쓰인다. 커밋 전에 되돌린다.
- app/** 를 고치면 check:fast 의 verify:sitemap-drift 가 막는다(라우트 서명). `npm run sitemap:generate` 후 config/sitemap-lastmod.json 을 같은 커밋에 넣는다(A2 실측).
- Playwright 캡처 때 Next 개발 배지(nextjs-portal)가 좌하단 글자를 가린다. `page.addStyleTag({content:'nextjs-portal{display:none!important}'})` 로 숨긴다.
- 홈 폰트 서브셋을 다시 만들면 yeongnyangi 서브셋이 바뀐다. 무관하면 되돌린다.
- 화면 검증
  - Playwright 사용. headed는 `channel:'msedge'`다(chromium-1228 미설치).
  - 스크린샷은 메인 컨텍스트에서 Read하지 말고 visual-checker 에이전트에 보낸다.
- 디자인 기준
  - 달빛 예화 톤을 쓴다. 새 hex 대신 styles/theme-tokens.css 토큰을 쓴다.
  - 대비: 본문 7:1, 작은 글자 4.5:1
  - 320/390/430/1440에서 넘침 0
- 결제 관련 파일을 바꿀 때는 docs/context/payment-gating.md와 payment-freeze 절차(동결 매니페스트 --update)를 따른다. 필요하면 paid-gate-auditor 에이전트를 쓴다.
- 사용자에게 보고할 때 '적중', 결과 보장 표현을 쓰지 않는다.

## 단계

### 묶음 A (홈·소규모)
- [x] **A0.** 워크트리를 만들고 이 문서를 커밋한다.
- [x] **A1. 쿠키 동의 배너**
  - 문제: 390 첫 화면 하단 약 23%를 가려 '카드 고르러 가기'와 영냥이 행을 덮는다.
  - 기존 consent 컴포넌트를 찾는다. `__tests__`의 analytics-consent 테스트가 slot과 쿠키 버튼을 단언한다.
  - 동작과 동의 로직은 그대로 두고 배치만 고친다. 방법은 둘 중 하나다.
    - 모바일에서 한 줄 컴팩트 바로 만든다(높이 ≤ 약 72px).
    - 홈에서 배너 높이만큼 하단 여백을 확보한다.
  - 테스트를 유지하고 390 캡처로 확인한다.
- [x] **A2. 카드 문구**
  - 문제: 390에서 두 카드 설명의 줄바꿈이 어색하다. 가격 줄은 영냥이 카드에만 있다.
  - 대상: app/page.js의 CARDS(webPrice 등)와 카드 CSS.
  - 연이 카드에도 같은 높이의 보조 줄을 정직한 사실로 넣는다(예: 무료로 시작 가능한 진입이 실제로 있으면 그 사실). 다른 방법은 두 카드 보조 줄 높이를 맞추는 것이다. 가격 값은 바꾸지 않는다.
  - keep-all/balance로 줄바꿈을 정리한다. 분석 data 속성은 유지한다.
- [x] **A3. 초융합 가격 불일치**
  - 상품 레지스트리는 50,000원이고, 어딘가의 주석·문구는 30,000원이다.
  - 실제 결제 정본(카탈로그·레지스트리·결제 서버 판정)을 git grep으로 확인한다.
  - 정본이 하나로 명확하면 낡은 주석·문구만 정본에 맞춘다. 가격 값 자체는 바꾸지 않는다.
  - 정본끼리 서로 다르거나(실제 청구액 불명) 사용자에게 보이는 가격이 엇갈리면 **수정하지 말고** 근거(파일:줄)를 정리해 보고한다. 사용자 결정 사항이다.
- [x] **A4.** check:fast → 커밋 → check:pre-push → main push. 이 문서 체크박스를 갱신하고 커밋한다.

### 묶음 B (RED — PDF 표·차트)
- [x] **B0.** 착수 전에 이 문서에 정리한다. (결과는 아래 "B0 정리" 절)
  - 상품별 PDF 생성 경로(클라이언트 렌더/서버, 파일:줄)
  - 결과 화면에는 있는데 PDF에는 없는 표·차트 목록
  - 위험·검증·롤백
  - 결과 화면에 이미 있는 컴포넌트: SajuPillarTable(life-book, new-year), 영냥이 NatalChartTable/ElementDistribution/ZiweiPalaceGrid/Wheel, FusionVisualization·FusionCouncil 합의표
- [x] **B1.** 초융합 PDF에 원국표와 합의표를 넣는다.
- [x] **B2.** 인생의 책·신년운세 PDF에 사주 원국표를 넣는다.
- [x] **B3.** 영냥이 PDF에 상품별 원국표·명반·출생 차트를 넣는다.
- [x] **B4.** 연애 비책(love-secret)·코덱스 PDF에 해당 표를 넣는다.
- 공통 조건
  - 결정적 엔진 데이터(이미 저장된 결과)로만 그린다. 새 LLM 호출 없음.
  - 기존 구매 결과를 다시 열거나 다시 PDF로 받을 때 추가 차감·생성 없이 동작해야 한다.
  - 저장된 결과에 차트 데이터가 없는 과거 기록은 차트를 생략하고 오류 없이 출력한다(fail-soft는 표시 한정).
  - 검증: mock 결과로 PDF를 실제 생성하고, 페이지 이미지로 깨짐·잘림을 visual-checker로 확인한다. 기존 PDF 테스트를 유지한다.
- [x] **B5.** check:fast(critical 자동) → 커밋 → pre-push → main push. 이 문서를 status: done으로 닫는다.
  - 워크트리 배수는 루트 체크아웃에서 `npm run worktree:remove -- <경로>`로 한다.
  - 임시 파일을 지운다.

## 결과 기록
(각 단계 끝에 커밋 SHA·명령 출력 요지·캡처 경로를 적는다)

### 묶음 A (2026-12-10)
- A0: 7219758246·145d74f321 — 문서 커밋·워크트리 경로 기록.
- A1 c895ecc9a3 `fix(consent)`: app/components/AnalyticsConsent.module.css 만 수정. 홈(/) ≤768px 의 고정 배너([data-entry])를 제목·'쿠키 이용 안내'·버튼 2개 한 줄 그리드로 접음. 안내 문장은 details 를 펼치면(:has(.details[open])) 다시 보임. 동의 로직·문구·데스크톱 인페이지 슬롯 무변경.
  - 실측(Playwright msedge, 쿠키 없음): 배너 높이 320 217→78px(33.9→12.2%), 390 195→62px(23.1→7.3%), 430 195→62px. '카드 고르러 가기'(390 y439–491)·320 CTA 가림 해소. 가로 넘침 0, 콘솔 오류 0. 1440 은 기존 인페이지 슬롯 그대로.
  - visual-checker: HIGH/MED 0(대비 제목 15.5:1, 링크·본문 10.23:1). 펼친 상태는 전체 폭 텍스트 + 버튼 아래 한 줄.
- A2 f1b7439839 `fix(home)`: app/page.js 연이 카드에 webPrice '무료 운세부터'(YEONI_STARTER_LABEL, 근거: js/core/service-registry.js 의 price: "무료" 항목 24개 — 오늘의 운세·꿈해몽·타로 등). app/home-main.module.css 에서 앞말(b) 단독 줄·keep-all. 연이 제목 '연이의 운세\u00a0· 꽃정원' 으로 320 에서 '·' 줄머리 제거('연이의 / 운세 · 꽃정원'). 가격 값·분석 data 속성(data-cd-cross-sell 등) 유지. 새 글자는 기존 홈 서브셋에 있음(무료로 먼저·1만 원부터) → 서브셋 재생성 불필요. config/sitemap-lastmod.json 의 / 서명만 갱신(lastmod 동일).
  - 실측: 두 카드 설명 줄 수 320 3:5→5:5, 390/430 2:3→4:4, 1440 2:3→3:3. 넘침 0. visual-checker: 대비 '무료 운세부터' 11.78:1. 남은 MED(기존): 320 에서 연이 제목이 2줄이라 설명 블록이 영냥이보다 약 20px 아래(버튼 높이는 정렬됨).
- A3 f4a9cfa485 `docs(fusion)`: 정본 단일 확인 → 주석만 수정. 정본: worker/lib/paid-feature-registry.js:407 (cost 500, 50,000원, 2026-09-23 bc2c873d00 에서 30,000→50,000), worker/lib/fusion-fortune.js:2017 402 문구 50,000원, app/fusion-fortune/FusionFortuneClient.tsx:113 PAID_AMOUNT_KRW 50000·heroPriceFallback 전부 50,000, js/core/service-registry.js 50,000원, FAQ·shellRuntime 50,000원. 사용자에게 보이는 30,000 초융합 가격 0.
  - 고친 곳: FusionFortuneClient.tsx 주석 5곳, fusion-fortune.module.css 주석 2곳, .github/workflows/paid-flow-gates.yml 주석 1곳, 테스트 주석 4곳(3만→5만).
  - 일부러 둔 곳(30,000원 시절 사고 기록): FusionRecentList.tsx:6, __tests__/ui/fusion-fortune.static.test.js:222, __tests__/worker/fusion-fortune.test.js:593, worker/lib/moonstone-spend-proof.js:13, worker/lib/nakshatra-paid-access.js:83, __tests__/worker/per-use-proof-roundtrip.test.js:12. 테스트 제목 'not a lost 30,000 KRW'(fusion-fortune-stream-termination.test.js:196)도 테스트 식별자라 그대로.
- A4: push 는 이 문서 커밋까지 `git push origin HEAD:main`(결과 SHA 는 코디네이터 보고에 있음). check:fast(critical) 1차는 sitemap 드리프트로 BLOCKED → npm run sitemap:generate 후 2차 EXIT=0(jest 538 suites / 9666 pass). payment-freeze 통과(region 4·file 3·상한 2). analytics-consent·next-home-critical-styles·home-moonlit-entry-card node 테스트 14/14.
  - SEO(/): title·description·H1·canonical·hreflang·robots 무변경, 카드 보조 줄만 추가. /fusion-fortune/ 는 주석만이라 영향 없음.
  - 캡처: D:\Development\Temp\claude\s\763852167544\scratchpad\a1\(before|after2)-(320|390|430)-fold.png, after-(390|320)-open.png / ...\scratchpad\a2\(before|after)-(320|390|430|1440)-cards.png, after2-320-cards.png

### 묶음 B — B0 정리 (2026-12-10)
PDF 는 전부 클라이언트 jsPDF 텍스트 조판이다(서버 생성 없음). 결과 화면과 보관함(/records) 버튼이 같은 빌더를 쓴다.

| 상품 | PDF 경로(호출부) | 화면에 있고 PDF 에 없는 표·차트 | 저장 데이터(결정적) |
|---|---|---|---|
| 초융합 | lib/pdf/export-fusion-report-pdf.ts + fusion-report-plan.js (FusionFortuneClient.tsx:2920, SavedFusionReading.tsx:29) | 영역별 합의표(FusionCouncil.tsx CouncilMatrix), 시기 근거 행(CouncilTimeline) | result.councilEvidence.matrix.domains / timingRows. 도표(FusionVisualization)는 이미 캡처 이미지로 실림 |
| 인생의 책 | lib/pdf/export-consultation-book-pdf.ts (LifeBookAiResultClient.tsx:1681, records/view/SavedLifeBookPdfButton.tsx) | 사주 원국표(SajuPillarTable)·오행 분포 | result.sajuResult(year/month/day/hourPillar, dayMaster, fiveElements) |
| 신년운세 | 같은 엔진 (NewYearAiClient.tsx:2302, SavedNewYearPdfButton.tsx) | 기본 사주 명식(SajuProfilePanel) | sajuProfile.pillars[{label,value}]·dayMaster·strength·yongshin (보관함은 sajuResult/saju/sajuFacts/basis.saju — 화면 SavedSaju 와 같은 사슬) |
| 연애 비책 | 같은 엔진 (LoveSecretAiResultClient.tsx:1119, SavedLovePdfButton.tsx) | 두 사람 사주 카드(SajuChartCard) | sajuSummary.myChart/partnerChart (보관함 sajuResult) |
| 코덱스 | 같은 엔진 (codex-pdf-chapters.ts) | 없음 — 화면 도표는 연애 DNA 막대뿐이고 이미 요약 쪽에 있음 | 변경 없음 |
| 영냥이 | lib/pdf/export-yeongnyangi-report-pdf.ts + yeongnyangi-report-plan.ts (FusionBookExtras.tsx) | 사주 만세력 격자(NatalChartTable), 자미두수 12궁 명반(ZiweiReadingChart), 점성 출생 차트 원(Wheel). 지금 PDF 는 같은 값을 라벨·값 표로만 싣는다 | row.charts(ReadingChart: groups·cusps·longitude·ziwei) |

- 초융합 원국표: 배달된 결과 JSON 에 사주 기둥이 저장돼 있지 않다(기둥은 서버 컨텍스트에만, worker/lib/fusion-fortune.js:174). 저장 데이터로 그릴 수 없으므로 **넣지 않는다**(새 계산·생성 금지 조건). 보고 사항.
- 연애 비책 체크리스트(actionSecrets)는 LLM 생성 문장이라 이번 "결정적 표" 범위 밖. 후속 보고만.
- 설계
  - 공용 격자 표 `lib/pdf/grid-table.ts`(N열, 머리행 반복, 줄바꿈). 사주 기둥 추출 `lib/pdf/saju-pillar-figure.ts`(SavedSaju 와 같은 관대한 입력, 한자→한글 읽기, 유효 기둥 3개 미만이면 null).
  - 상담서 엔진에 figure kind `grid`·`elements` 와 선택 옵션 `appendix`(본문 뒤 "계산 근거" 쪽, 차례 마지막 줄)를 더한다. 답 먼저(ANSWER_FIRST) 배치와 같게 표는 본문 뒤에 둔다.
  - 영냥이: 사주는 기둥 그룹들을 한 격자로, 자미두수는 12궁 4×4 명반, 점성은 원(커스프·행성 점) — 그릴 수 없으면 기존 라벨·값 표로 그대로 둔다.
  - 초융합: 결론 장 뒤에 "영역별 합의표" 격자(+ 시기 근거 행 표)를 plan 블록 `grid` 로 싣는다.
- 위험: 유료 결과 PDF 가 예외로 아예 안 받아지는 것(최악), 표 잘림·넘침, 글꼴에 없는 한자 빈칸, 과거 기록 모양 차이.
- 대응·검증: 표 빌더는 순수 함수이고 모양이 안 맞으면 null → 표만 생략(본문은 그대로). 결제·이용권·차감·생성 코드는 건드리지 않음(동결 매니페스트 대상 파일 없음 확인). mock 결과로 node 에서 실제 PDF 를 만들고(NotoSansKR 로컬 글꼴) 페이지 이미지를 visual-checker 로 본다. 기존 PDF 테스트 유지 + 표 유무·과거 기록 무오류 테스트 추가. check:fast(critical 자동) → pre-push.
- 롤백: 상품별 커밋을 나눠 `git revert <sha>` 하나로 되돌린다(데이터·서버 변경 없음 → 되돌림만으로 원상).

### 묶음 B 결과 (2026-12-10)
- 1c00625864 docs: B0 정리(위 표).
- bd01060d5c `feat(pdf)` B2·B4: 상담서 엔진(lib/pdf/export-consultation-book-pdf.ts)에 figure `grid`·`elements` 와 선택 옵션 `appendix`(본문 뒤 "부록 · 계산 근거" 쪽, 차례 마지막 줄). 공용 lib/pdf/grid-table.ts, lib/pdf/saju-pillar-figure.ts(저장 간지 → 한글 격자 4행: 간지·천간·지지·천간 십성, 캡션 일간·강약·용신, 오행 5개 모두 숫자일 때만 막대).
  - 인생의 책: LifeBookAiResultClient.tsx(result.sajuResult)·records SavedLifeBookPdfButton.tsx(storedSajuOf(row)).
  - 신년운세: NewYearAiClient.tsx(sajuProfile)·SavedNewYearPdfButton.tsx.
  - 연애 비책: love-report-overview.ts buildLoveSajuAppendix(두 사람, sajuSummary 또는 보관함 sajuResult 의 myChart/partnerChart, ko 만) → 결과 화면·SavedLovePdfButton.
  - 코덱스: 화면 도표(연애 DNA)가 이미 요약 쪽에 있어 변경 없음.
  - sitemap 서명·lastmod(관련 라우트 3개) 생성기로 갱신(드리프트 가드 요구).
- 65dd3b40b4 `feat(pdf)` B3 영냥이: yeongnyangi-report-plan.ts readingChartVisual → 사주 만세력 격자(네 기둥 표는 격자로 대체), 자미두수 12궁 명반 4×4(lib/pdf/chart-figures.ts, 궁별 상세 표는 유지), 점성 출생 차트 원(커스프·행성 점, 가까운 점은 안쪽으로 엇갈림). 모양이 안 맞으면 예전 라벨·값 표만.
- f6df16e4e7 `feat(pdf)` B1 초융합: fusion-report-plan.js councilEvidenceBlocks → 마스터 회의 장에 "영역별 합의표"(7열)·"체계별 시기 근거"(3열). 근거층 없는 결과는 예전 구성. 원국표는 저장 데이터가 없어 넣지 않음(B0).
- 과거 기록: 원국·근거층·차트가 없으면 빌더가 null/[] → 부록 쪽·표 없이 예전과 같은 PDF(테스트로 쪽 목적지 동일 확인).
- 검증: node --test pdf-saju-appendix·yeongnyangi-pdf-charts·fusion-pdf-council-tables(5/5) + 기존 PDF 테스트 9파일 40/40 + verify-fusion-fortune-pdf PASS. check:fast(critical) EXIT=0(jest 538 suites/9666, node 6547 pass). 1차 typecheck 실패(add() kind 유니온) 고친 뒤 통과. 600s 타임아웃 래퍼로 돌리면 critical 이 중간에 잘린다(EXIT=124) — 래퍼 없이 백그라운드로.
- 화면 검증: mock 결과를 NotoSansKR 로 실제 PDF 생성 → pdf.js 래스터 → visual-checker. 1차 MED 2건(연애 비책 둘째 표 캡션이 다음 쪽에 홀로, 출생 차트 태양·상승점 점 겹침) 수정 후 2차 PASS(HIGH/MED 0). 대비 본문 10.4:1 이상, 작은 글자 4.7:1 이상.
- 후속(범위 밖): 연애 비책 체크리스트(actionSecrets, LLM 문장)는 PDF 에 없음. 영냥이 꼬리말 색(122,112,136) 대비 약 4.47:1 경계(기존).

## 릴리스 검증 (2026-12-11, 재구현 없음)
- 운영 SHA: web `/version.json`·API `/api/version` 모두 16e1a49eb9(정식 릴리스 48536842691, 이후 48578392680 은 target_sha=16e1a49 pages-only 재배포). 묶음 A·B 커밋 8개는 전부 운영에 포함됐다. 16e1a49..main 에 랜딩·PDF 파일 변경 0 → 랜딩·PDF 용 재배포 불필요.
- 16e1a49..main(73d7887648) 은 결제·저장 결과(ziwei-deep·관계 경계 PG 참조 fd57f9666f·553d318bdf, 연이 뷰티 ea5a0e1393·e6f115aee2, PG 거절 카드 bfc2dec57b, resume requestId 95df4bc346, 환불 감사 971f9d6d93)와 초융합 v3·문서뿐이다. 이 문서의 승인으로 배포하지 않는다.
- A 모바일(운영 URL, 쿠키 없음, Playwright msedge): 390/320 배너 62/78px, '카드 고르러 가기'·두 카드(CTA 이동 후) 겹침 0, href /ggulggul/·/yeongnyangi/, 연이 '무료 운세부터' 표시, Tab 순서 배너 summary→버튼 2→…→두 카드, Enter 로 안내 열기·닫기, 가로 넘침 0, 콘솔 오류 0, 동의 버튼 미클릭(쿠키 0). visual-checker PASS(LOW: 320 첫 화면에서 배너가 영냥이 행 하단 절반을 가림, 스크롤로 해소).
- B PDF(mock): node PDF 테스트 9파일 pass, verify-fusion-fortune-pdf PASS, record-library jest 35/35(재열람 시 provider·계산·결제 쓰기 없음), 보관함 PDF 버튼 4종·FusionBookExtras 에 fetch·차감·생성 호출 0. 보관함 경로로 신(원국 있음 13쪽, 부록 2표)·구(원국 없음 12쪽, 부록 없음) 인생의 책 PDF 를 운영 글꼴로 생성 → 1~12쪽 픽셀 동일, 차례만 '계산 근거' 1줄 차이. 잘림·두부 글자 0. 한자 괄호는 stripPdfHanjaGloss 로 의도적으로 지워짐.
- 후속(범위 밖, 보고만): 상담서 조언 줄이 '- ' 문자로 찍히고 장마다 조언 2줄만 있는 거의 빈 쪽이 생김(기존 동작).
- 다음 행동: 없음. 운영 배포는 랜딩·PDF 기준으로 불필요. main 의 결제 변경 배포는 결제 담당 세션·사용자 결정.
