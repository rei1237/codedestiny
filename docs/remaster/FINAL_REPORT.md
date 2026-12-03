# 꿀꿀운세·영냥이 리마스터 검수 보고

2026-12-03~04. **상용 공개 판정은 보류**다. 모의 구매와 기존 상담의 재열람을 검증하고 Worker 런타임의 Mongoose 보안 경고 3건에 해당하는 패치를 반영했다. 개발·빌드 의존성의 Critical 알림, 플랫폼 실거래와 콘솔 복원, 실제 고객의 만족도는 공개 전에 확인할 항목이다. [출시 판단 근거](ISSUE_REGISTER.md)

## A. 서비스 전체 상태 — 부분 완료

- 홈·React·정적 셸·이식 원장에서 탐색 기능 133개를 식별했다. 홈 64개 카드 중 명시적 무료 표기 24개, 무료 시작 11개다. 무료 입구에 유료 확장이 있는 서비스가 있어 두 수치로 사이트 전체의 무료 수를 산출하지 않았다.
- 서버 결제 카탈로그 176키를 전달 방식과 대조했다. 이 중 역사적 키 8개, 등록 전용 키 9개가 있다. 음악 123곡의 동적 판매 키와 플랫폼별 SKU는 별도다. 상품 키와 서비스 개수를 더하지 않았다.
- 고유 서비스 133개의 입구를 확인했다. 일반 웹·셸·독립 컴포넌트에서 56개, 토스 공개 AIT·모의 SDK·비공개 검수본과 Android 설치본까지 합쳐 133개 각각에서 사용자에게 돌아오는 결과나 도구 동작을 확인했다. 운세·해석 109개, 연재·게임·활동 15개, 고객지원·도구 9개다. 서비스별로 한 환경 이상의 증거가 있다. 운영 결제와 모든 채널 조합은 별도 검증 대상이다. [133행의 확인 환경](SERVICE_JOURNEYS.md)
- 현재 무료 정책·판매 가능 판정·홈 문구를 ID별로 교차 확인했다. 무료 이용 또는 무료 시작 근거는 **66개**, 신규 유료 상품 근거는 **41개**다. 두 집계가 겹친 7개를 포함한다. 133개를 한 번씩 세면 무료 근거만 59개, 신규 유료 근거만 34개, 양쪽 7개, 이 자료로 판정할 수 없는 기능·기록·계정별 상품 33개다.
- 실제 제품에서 진입·결과·표시를 고치고 다시 확인한 서비스는 최소 **21개**다. `juyuk-turtle`, `omikuji`, `neville-meditation`, `past-life-face`, `mbti-animal-compat`, `saju`, `saju-brain`, `tarot`, `tarot-year-fortune`, `tarot-crystal-soul`, `nakshatra`, `vedic-ai`, `ziwei-ai`, `yeongnyangi`, `consultation-webtoons`, `fusion-fortune`, `flower`, `neo-education`, `yeoni-beauty`, `island-consult`, `moonlit-lotus`다. 꽃 모듈의 404는 개발 서버에서, 연화당의 장면 누락은 토스 비공개 검수본에서 재현했다. 공통 큐·메일·검색의 다른 호출처는 수치에서 제외했다. [서비스 원장](SERVICE_INVENTORY.md) · [서비스별 관찰](SERVICE_JOURNEYS.md)

## B. 결제와 상담 결과 — 모의 경로 완료, 운영 확인 필요

오래된 발행 메시지는 새 상담 작업을 선점할 수 있었다. 처리 직전에 발행 토큰·예약 시각·실행 임대를 다시 대조하도록 고쳤다. 영수증 발송은 응답이 유실되더라도 같은 주문 키로 재시도한다. PayPal에는 승인된 달러 금액과 원화 기준을 구분하고, 자동 상담은 결과를 열 수 있는 시점을 안내한다.

메일 중지·공통 한도와 운영 경보를 추가했다. 실제 한도는 운영자가 설정해야 한다. 관리자 검수함 10개 상품은 개인정보를 가린 본문과 저장 근거가 있는 모델·재시도 수를 표시한다. 상담 기한, 이용권·월정석·단건 정책과 기존 결과 보관함은 현행 규칙을 따른다. [결제·메일·검수함](PAYMENT_AUDIT.md)

- 기본 사주 궁합은 보관함에서 12,686자, 초융합은 새 브라우저에서 36,672자, 자미두수는 기존 15장의 마지막 문단까지 합성 소유자의 저장본으로 다시 열렸다. 토스에서는 7개 상담의 실제 입력 화면에서 각 모의 주문 1건·생성 1회·같은 계정 복원·다른 계정 차단을 확인했다. 웹 구매 준비가 먼저 실행되던 토스 융합 운세는 플랫폼에 맞게 고쳤다. [제품별 여정](SERVICE_JOURNEYS.md) · [결제·메일](PAYMENT_AUDIT.md)

## C. 두 브랜드와 모바일 디자인 — 부분 완료

390px에서 서가의 ‘2쪽 이어보기’를 눌렀을 때 첫 장에 머무는 문제를 고쳤다. 같은 저장 기록으로 두 번째 장을 열고, 2/18과 스크롤 487px를 확인했다. 안내 웹툰은 같은 위치로 가는 버튼을 합치고, 실제 상담 시작 동작에 기존 이벤트를 연결했다. 6페이지 × 8너비의 실험에서는 가로 넘침이 없었다. 다른 화면의 시각 검사, 여러 지역의 실제 기기 성능과 전 사용자 키보드·보조기기 이용은 별도다. [화면별 검수와 성능](DESIGN_SYSTEM.md) · [웹툰 자산](WEBTOON_ASSET_AUDIT.md)

모바일 저속망 실험에서 찻집 본문이 글꼴 교체 때 움직이던 문제를 확인했다. 같은 412px 조건 3회 중앙값에서 CLS가 0.296에서 0.002로 내려갔다. 320·360px에서 각각 남았던 55.59·75.30px 이동도 제목·소개·버튼의 글꼴 폭을 조정해 해소했다. 같은 브라우저의 63개 화면 폭에서 첫 그림의 이동과 가로 넘침은 모두 0px였다. 꿀꿀운세 홈 설치 아이콘은 같은 DPR에서 87,956바이트에서 25,387바이트로 줄었다. 이 아이콘 변경만으로 홈 전체 로딩 시간은 개선되지 않았다.

저속망·412px Chrome에서 인증 수정과 800px 원화를 반영한 웹 빌드의 3회 중앙값은 꿀꿀운세 홈 LCP 5.69초·CLS 0.049·TBT 2,242ms, 찻집 9.74초·0.002·85ms였다. 홈의 초기 통합본은 7.85초·0.002·1,304ms로, 화면이 빨리 나타난 최신 측정에서도 긴 작업은 남았다. 찻집은 390px(DPR 2)와 412px(DPR 1.75)에서 원화 10컷의 합이 1,135,546바이트에서 801,206바이트로 줄었다. 네오 교육·연이 뷰티·자미 섬은 로그인 뒤 첫 화면을 다시 그리던 오류가 3개 서비스와 3개 언어·기기 조합에서 9건에서 0건으로 줄었다. [화면·측정 조건](DESIGN_SYSTEM.md) · [로그인 상태 전후 비교](../../.tmp/grand-remaster-evidence/browser/service-journeys/expanded-owned-hydration-comparison.json)

## D. 운세와 원고 — 계산 결함 수정, 전 상품 전문 감수 부분 완료

원석 타로는 320·390·430·1280px에서 카드 해설이 이웃 카드와 겹치던 네 쌍을 고쳤다. 최종 웹에서 다섯 카드를 키보드로 차례로 열 수 있었고, 네 너비 모두 겹침과 가로 잘림이 0이었다. 12언어로 총 60장을 실제로 연 뒤 한국어 결과 8,462자 전체, 대표 해설 34항목 및 원화 78장의 해시를 이전 버전과 대조했다. 모두 일치했다. 11개 비한국어 화면은 뽑기 전에 해설 원문이 한국어임을 알려 준다. [결과 비교](../../.tmp/grand-remaster-evidence/browser/service-journeys/crystal-locales/final-combined/comparison.json) · [390px 실제 화면](../../.tmp/grand-remaster-evidence/browser/service-journeys/crystal-locales/final-layout/390-after.png)

첫 마하다샤가 출생 전에 시작하는 경우에 실제 주기의 경계로 안타르다샤를 계산한다. 누락된 황경을 별자리로 확정하지 않고, 경계 직전의 정밀도를 보존한다. 기준 골든 199개에서 기존 주문 ID·준비 데이터·모의 본문·상품 목차를 보존하고, 베다 근거가 바뀐 15개 요청 해시만 갱신했다. “제1장에서…”로 시작하는 문단도 본문 반복 검사에 포함했다.

달력 101개 기준 사례·사주·자미·숙요·서양점·호라리·프라슈나·타로·주역을 별도 경로에서 검증했다. 상담 이야기 14편 130컷을 원화와 직접 비교해 11편의 대체텍스트 21곳을 바로잡았다. 공식 웹 컴포넌트와 토스 실제 AIT에서 모든 컷의 그림과 대사를 대조했다. 실제 모델 출력의 전 상품·전 언어 독서 평가와 학파별 전문가 합의는 별도다. [계산과 고정 입력](FORTUNE_LOGIC_AUDIT.md) · [원고와 모델 계약](LLM_QUALITY_AUDIT.md) · [작품별 자산](WEBTOON_ASSET_AUDIT.md)

무료 사주는 동률 오행과 출생시각이 없는 경우를 구분한다. 명리 타로의 반복 조언을 줄이고 재회 카드의 심리와 다음 행동을 함께 읽도록 다듬었다. 원석 타로의 12개 언어 버튼에 남아 있던 3,000원 표기를 현재 무료 정책과 맞췄다. 연간 타로는 저장된 대표 카드와 정·역방향을 복원한다. 주역 거북점은 기존 404 주소에서 실제 점괘로 연결됐고 자미두수는 저장된 15장을 세 화면 너비에서 다시 열었다. [실제 서비스 여정](SERVICE_JOURNEYS.md)

힌디어판에서 사주 대운·자미두수 대한과 베다 다샤가 섞이던 설명을 고쳤다. 7개 언어 홈의 제목·상담 주제·보관함과 안내 31개씩도 번역했다. 전체 사전에서는 비교 대상 5,858개 중 언어별 2,636~2,650개 값이 영어와 일치해 원어민 감수가 남는다. [운세 용어와 사례](FORTUNE_LOGIC_AUDIT.md) · [언어별 남은 범위](../../.tmp/grand-remaster-evidence/browser/service-journeys/locale-english-equality.json)

## E. 마케팅·검색·전환 — 부분 완료

최종 웹에서 힌디어를 포함한 7언어 홈을 390·1280px로 열어 제목·안내·고민 버튼 70개가 각 언어로 표시되고 가로 넘침이 없는지 확인했다. 자미두수의 힌디어 음성 안내에서도 4개 구간이 자미두수의 10년 주기로 읽혔고, 재열람한 상담 원본의 해시는 동일했다. 독립 공개 문서가 있는 언어는 약관·개인정보·환불 각각 5개, FAQ·문의 각각 4개였다. [홈 실측](../../.tmp/grand-remaster-evidence/browser/service-journeys/home-languages-after.json) · [자미두수 재열람](../../.tmp/grand-remaster-evidence/browser/service-journeys/hindi-ziwei-after.json) · [12언어의 공개 문서](../../.tmp/grand-remaster-evidence/browser/service-journeys/public-language-documents.json)

이용 안내와 상담 이야기 13편에 작품별 URL과 공유 이미지를 연결했고 14개 응답의 canonical·OG·X 메타데이터를 확인했다. 1080×1350 카드 20장, Threads 칼럼, 워드프레스·티스토리용 주제별 연결 카드 24개를 제작했다. 워드프레스 공개 글 5편, 티스토리 글 10편과 기존 서비스 링크 8개, 새 카드의 구분된 UTM 24개를 확인했다. 외부 게시·검색엔진 인용·구매 전환은 운영 확인 대상이다. [게시용 소재와 SEO](MARKETING_AUDIT.md) · [편집용 블로그 카드](../../.tmp/grand-remaster-evidence/marketing/blog-cards.zip)

## F. 앱인토스·Android — 공개 보류

Android 최종 디버그 AAB는 377,815,679바이트, APK는 397,269,204바이트다. 공식 bundletool과 16KiB 정렬 검사, APK 9,352개·AAB 9,358개 항목의 CRC를 통과했다. 같은 API 36 기기 사양의 다운로드 추정치는 525,184,192바이트에서 373,086,904바이트로 28.96% 줄었다. 이전 APK 위에 최종 APK를 설치한 뒤 게스트 타로 원문과 12장이 복원됐다. 태블릿과 접이식 화면 세 너비에서 가로 넘침은 0px였고, 화면을 펼친 뒤에도 뽑은 제비 결과의 해시가 같았다. [Android 빌드·용량](../../.tmp/grand-remaster-evidence/android/a54cf100ab-native-receipt.json) · [설치된 APK](../../.tmp/grand-remaster-evidence/android/a54cf100ab/final-installed-upgrade.json) · [세 화면 폭](../../.tmp/grand-remaster-evidence/android/a54cf100ab/final-display-profiles.json)

Play 등록 자료에는 이미지 26장을 포함해 파일 51개가 들어 있다. 설치한 앱에서 캡처한 태블릿·접이식 화면 6장은 검수 참고용이다. 캡처의 규격과 Play 제출 슬롯의 차이를 표시했고, ZIP의 51개 파일을 개별 해시로 다시 읽어 확인했다. 상용 제출에는 콘솔 전체 트랙·초안의 최대 버전 코드, 출시 서명과 라이선스 테스트 거래가 필요하다. [스토어 자료 ZIP](../../.tmp/grand-remaster-evidence/android/store-review.zip) · [무결성 확인서](../../.tmp/grand-remaster-evidence/android/store-review/verification/archive-receipt.json)

앱인토스 모의 스위트는 1,821/1,821 통과했다. 최종 Ubuntu 실행에서 공개 AIT 85,647,225바이트와 비공개 모의 구매 AIT 86,510,089바이트를 생성했다. 공개 2,049개·비공개 2,565개 파일의 경로 검증에서 오류는 0개였다. 비공개판의 압축 해제 용량은 99,966,649바이트로 상한까지 33,351바이트가 남았다. 공개판의 신규 판매는 닫혀 있으며 비공개판은 합성 주문 전용이다. [공식 빌드](https://github.com/rei1237/codedestiny/actions/runs/47188422693) · [공개 AIT](../../.tmp/grand-remaster-evidence/toss/final/ai-saju-studio.ait) · [비공개 AIT](../../.tmp/grand-remaster-evidence/toss/final-private/ai-saju-studio.ait)

최종 공개 파일을 Chrome에서 직접 열어 20개 시나리오, 80개 목적지, 웹툰 19편 145컷을 확인했다. 비공개판에서는 모의 구매·조회 중단·재접속과 계정 분리를 검증했다. 두 파일에서 힌디어 자미두수 10년 주기 문구를 확인했다. 공식 토스 단말의 실제 결제와 영수증 대사는 공개 전 확인 항목이다. [공개판 결과](../../.tmp/grand-remaster-evidence/toss/final/public-qa/outcomes.json) · [두 파일의 실제 언어 입력](../../.tmp/grand-remaster-evidence/toss/final-language-input.json) · [앱인토스 검수](APPS_IN_TOSS_RELEASE.md)

공식 비공개 Ubuntu 파일의 배포 ID와 모의 시나리오 통과 기록 130개가 일치했다. 내려받은 같은 파일에서 28개 상품을 다시 주문해 재접속 뒤 같은 본문을 열고, 연화당의 6개 의식·기도 복원·15컷도 확인했다. 28개 상품은 공식 모의 시나리오와 중복되는 독립 재실행이다. [GitHub 검증 작업](https://github.com/rei1237/codedestiny/actions/runs/47188422693/job/144562607038) · [공식 기록](../../.tmp/grand-remaster-evidence/toss/final-private/download-provenance.json) · [28개 상품](../../.tmp/grand-remaster-evidence/toss/final-private/all-products.log) · [연화당](../../.tmp/grand-remaster-evidence/toss/final-private/moonlit-lotus.log)

## G. 코드·운영·롤백 — 코드 검증 완료, 운영 적용 검증 불가

기능 통합 커밋 `d06c2a75230d76c7e5620e487a7d964a1a9b1550`을 원격 main에 전달했다. 정확한 잠금 파일의 설치본으로 `npm run check:fast -- --base=64b0752dc8`과 `npm run check:pre-push`가 종료 0이었다. 결제·인증 78개, Node 6,431개, Jest 531개 스위트의 9,505개 검사가 통과했다. Node와 Jest에서 조건부 검사 1개씩을 생략했다. 일반 웹의 소스는 `842a4a663d`, Android의 마지막 클라이언트 변경은 `a54cf100ab`이다. 두 커밋의 앱·웹 코드 및 설정 객체가 동일하고 서버의 생성 사본 9개 값만 달라진 것을 Git으로 대조했다. [전체 검사 요약](../../.tmp/grand-remaster-evidence/qa/d06-full-summary.log) · [pre-push](../../.tmp/grand-remaster-evidence/qa/d06-pre-push-summary.log) · [빌드 입력 비교](../../.tmp/grand-remaster-evidence/qa/artifact-source-differences.json)

| 수정한 주요 파일 | 변경 의도 |
|---|---|
| `worker/lib/ggul-delivery-queue.js`, `worker/payments/receipt-email.js`, `worker/lib/models.js` | 오래된 큐의 실행과 구매 메일의 유실·중복을 복구한다. |
| `worker/lib/resend-budget.js`, `worker/lib/resend.js`, `worker/lib/scheduled-email-key.js`, `worker/lib/{daily-fortune-task,email-marketing-task}.js` | 전체 발송의 한도·중지, 같은 회차의 재요청, 수신 동의의 기존 경계를 처리한다. |
| `app/admin/result-review/page.tsx`, `worker/lib/result-review-store.js`, `worker/lib/paid-report-quality.js` | 관리자가 저장된 모델과 재시도를 확인하고, 장 제목으로 오인한 본문의 실제 반복을 검출한다. |
| `worker/lib/{nakshatra-dasha-map,vedic-ai-chart,swiss-ephemeris}.js`, `lib/free-saju/copy.ts`, `lib/tarot/rich-card-meanings.mjs`, `app/tarot/year/page.tsx` | 계산 경계·무료 사주·타로의 해석과 저장 안내를 실제 결과와 일치시킨다. |
| `index.html`, `js/core/index-inline-runtime.js`, `js/astral-soul.js`, `js/core/saju/destiny-anatomy/boot.js`, `neville-meditation.html` 및 배포 미러 | 홈에서 주역·전생·MBTI·뇌구조·명상으로 들어가 결과를 확인할 수 있게 한다. |
| `app/_entry/EntryWebtoon.tsx`, `js/core/home-story-library.mjs`, `app/consultations/[slug]/{page.tsx,story.module.css}`, `app/[locale]/page.js`, `lib/seo/i18nKeywords.ts` | 읽던 쪽·공유·언어별 입구를 복원하고 글꼴이 바뀌는 동안 그림의 위치를 유지한다. |
| `apps/mobile/android/app/build.gradle`, `scripts/lib/payment-flow-fixture.mjs`, `docs/remaster/check-service-journeys.mjs` 및 관련 회귀 | Android 출시 버전을 검증하고 실제 과금 없이 결제와 브라우저 여정을 재현한다. |
| `package.json`, `package-lock.json`, 공용 인증 스토어, 토스 상품·연화당 자산 경로, 웹툰 원화 목록과 찻집 AVIF | 승인된 Mongoose 버전을 고정하고, 웹 로그인 복원과 토스 모의 주문·원화, 모바일 웹툰 읽기를 고쳤다. |
| `docs/remaster/build-blog-cards.mjs` 및 SNS 생성기 | 공식 캐릭터 원화로 두 블로그 편집기용 카드 24개와 게시용 이미지 20장을 재생성한다. |
| `app/tarot/crystal-soul/CrystalSoulTarotClient.jsx`, `app/ziwei-ai/ZiweiAiClient.tsx`, 언어 사전·홈 원고와 `worker/lib/saju-section/runtime.generated.mjs` | 카드 이름·방향·해설 원문 언어를 알리고, 사주와 자미두수 주기를 베다점의 다샤와 구별한다. |

테스트의 입력과 출력, 스위트 수는 검증표에 있다. 마지막 `e0da6e1c8c`는 공개 파일의 검사 코드만 바꿨다. 그 버전에서도 고위험 게이트가 종료 0이었다. Android·토스·스토어·마케팅 최종 파일 7개의 크기와 SHA-256, 변경 파일 전체 목록을 함께 보관했다. [검증표](QA_MATRIX.md) · [최종 회귀 요약](../../.tmp/grand-remaster-evidence/qa/e0da-full-summary.log) · [배포 파일 일람](../../.tmp/grand-remaster-evidence/release-manifest.json) · [변경 파일 목록](../../.tmp/grand-remaster-evidence/changed-files.txt)

주문 컬렉션에 선택적 영수증 선점 만료 시각을 추가했다. 신규 메일 예산은 기존 만료 가능한 카운터 컬렉션을 재사용한다. 운영 마이그레이션이나 과거 결과 재작성은 필요하지 않다. 결제 검수 CLI 두 개는 외부 DB·계정 인자를 거부하고 네트워크가 차단된 합성 픽스처를 사용한다. 사용자 정보 보호·보관·문의·운영 예산 관련 8개 파일 54건이 통과했다.

복구는 영향 기능의 커밋을 `git revert <SHA>`로 되돌리고 같은 경로를 다시 검사한다. 생성 큐 `a3baf95c14`, 영수증 `92eb346a07`, 메일 한도 `0d64182d0f`, 검수함 `b667856800`, 계산 `cdc85e2461`, 본문 검증 `399b6270b5`, 검수 CLI `0986ec198f`, 웹툰 `24df04d43e`를 분리했다. 이미 발송 중인 영수증은 임대가 남았는지 확인한다. [문제·심각도](ISSUE_REGISTER.md) · [명령과 결과](QA_MATRIX.md) · [후속 전달](HANDOFF.md)

첫 점검에서 GitHub는 열린 의존성 알림 100건(Critical 3·High 51)을 보고했다. 승인된 Worker 런타임 Mongoose 9.11.4·MongoDB 드라이버 7.7.0과 필수 잠금 항목 11곳을 커밋 `a86699f922`에 반영했다. 새 잠금 파일의 `npm ci`로 1,413개 패키지를 설치했다. 모델 91개의 스키마·인덱스 비교와 Worker 591건이 통과했다. GitHub에서 해당 경고 3건의 `fixed`를 확인했다. `64b0752dc8` 시점에는 전체 94건이 열려 있었고 Critical 2건·High 49건·Medium 35건·Low 8건이었다. 개발 도구의 Critical 2건은 별도 잠금 파일 승인이 필요하다. [공식 알림과 격리 검증](ISSUE_REGISTER.md) · [전달 시점의 심각도별 건수](../../.tmp/grand-remaster-evidence/security/current-open-at-delivery.json)

## 고객 관점에서 내린 판단

1. **돈을 지불할 이유가 있는가.** 계산 근거, 상품별 챕터, 재열람할 수 있는 상담을 제공한다. 희망 가격에서 실제로 가치를 느끼는지는 구매 전후 인터뷰와 전환·환불 사유가 있어야 답할 수 있다.
2. **구매한 고객이 결과를 안정적으로 받는가.** 모의 환경에서는 중복 요청·발행 지연·재접속·일시 장애에 권한과 원본을 복구하는 경로를 확인했다. 실제 미이행률은 주문→지급→저장→보관함의 운영 대사가 필요하다.
3. **다시 찾아오고 추천하는가.** 저장한 결과와 읽던 웹툰으로 돌아가는 동작은 검증했다. 재방문율·추천 의향과 타인에게 실제 공유했는지는 이용자 측정 없이는 판정할 수 없다.
