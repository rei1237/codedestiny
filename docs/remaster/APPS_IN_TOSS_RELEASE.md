# 앱인토스 출시 검수

2026-12-03~04 기준. 앱 식별자는 `ai-saju-studio`다. 하나의 미니앱이 홈과 연결 서비스를 제공한다.

## 현행 상태

| 대상 | 검수 결과 |
|---|---|
| 진입과 지원 범위 | `apps/toss/src/main.tsx` → `AppEntry.tsx` → 실제 서비스 앱. 이전 이식 원장에 127개 후보가 있다. 신규 결제 허용과 기존에 구입한 결과 권한을 별도로 판정한다. |
| 환경 | 앱인토스 Web Framework 3.7.0, 개발 도구 3.9.0. 기존 번들러와 공식 SDK를 사용했다. |
| 상품 | 현재 코드의 승인 상품 6개. 연이 사주 편지, 영냥이 사주 4개 등급, 마의상법 심층 관상이다. 상품 표시 가격은 웹 레지스트리와 토스 승인값을 각각 추적한다. 2026-12-28 신규 판매 설정을 켰다. 실제 판매는 서버 배포, 토스 검토를 통과한 앱 출시, 콘솔 노출 뒤 시작된다. |
| 모의 검수 | 상담 요청, 결제 중단·중복 콜백, 상품 지급·대사, 소유 결과 재열람, 계정 변경·뒤로가기·재접속을 포함한 기존 미니앱 테스트 1,818/1,818 통과. 로컬 천문력 파일에만 루프백 접근을 허용했다. |
| Windows 빌드 | 공식 빌드 성공. 85,648,077바이트, 압축 해제 후 98,871,690바이트, 항목 2,049개. 검증기가 사용하는 100,000,000바이트 상한까지 1,128,310바이트 남았다. |
| 이식성 | Windows에서 생성된 엔트리 2,048개에 역슬래시가 있어 `verify:release-bundle`이 종료 코드 1로 거부했다. 이 파일은 제출 후보에서 제외한다. |
| Linux 공식 번들 | `c1b6c5b5e8`의 Ubuntu CI에서 공식 CLI 및 엄격 이식성·브라우저 검사를 통과한 `ai-saju-studio.ait`를 수령했다. 85,646,724바이트, 압축 해제 98,867,135바이트, 웹 파일 2,049개, Windows 전용 경로 0개다. 로컬에서도 공식 리더로 인덱스와 ZIP의 각 파일 길이·고유 경로·앱 이름을 다시 확인했다. [산출물 작업](https://github.com/rei1237/codedestiny/actions/runs/47129696804) |
| 콘솔과 실제 기기 | 토스 비즈니스 콘솔이 로그인을 요청했다. 11월 22일 기록에 있는 QR21 심사 상태와 등록 SKU는 당시 제출본의 근거다. 이번 소스로 토스 앱 안의 동작·결제·환불·공개 상태를 확인하려면 별도의 플랫폼 증거가 필요하다. |

기존 이식 원장에는 꽃·음악의 공개 범위와 달빛 연꽃의 완주 근거가 비어 있었다. 공개 AIT 꽃 계정 게이트, 비공개 AIT의 꽃 원문·음악 다운로드·달빛 연꽃을 각각 브라우저로 확인해 [서비스별 표](SERVICE_JOURNEYS.md)에 기록했다. 공식 토스 기기에 적용되는 공개 범위와 신규 판매는 콘솔 검수를 거친다. [11월 콘솔·실기기 자료](../toss/release-preparation-20261122.md) · [이식 원장](../toss/full-service-inventory.json)

## 구매와 복구

플랫폼의 구매 성공 콜백 후 서버가 주문과 상품·소유자를 확인해 권한과 지급 증거를 기록한다. 앱을 다시 열 때 미완료 주문을 대사하고 구매가 취소되거나 계정이 바뀌면 그 계정의 결과 노출을 차단하는 경로를 모의 실행했다. 결제 완료 알림과 고객 보관함에 읽을 결과가 남는지를 따로 검사했다. 실제 토스 주문번호와 샌드박스 영수증은 수집하지 않았다. [결제·지급 검사](PAYMENT_AUDIT.md)

공식 가이드는 구매 처리, 상품 지급과 미결 주문 복원을 구분한다. SDK 3 환경의 토스앱 QR 결제는 실제 비용이 발생할 수 있어 운영 거래를 시험 수단으로 쓰지 않았다. [인앱결제 공식 가이드](https://developers-apps-in-toss.toss.im/guide/monetization/in-app-payment.md) · [비게임 출시 체크리스트](https://developers-apps-in-toss.toss.im/checklist/app-nongame.md) · [공식 문서 목록](https://developers-apps-in-toss.toss.im/llms.txt)

## 모의 브라우저 결과

연화당은 비공개 AIT에서 실제 입장·회향 장면과 효과음 경로가 빠져 있었다. 세로·가로 원화와 향로·연등 등 11개를 원본에서 투영해 390px·1280px에서 디코딩했다. 소리 5개는 공개 번들의 기존 MP3와 비공개 검수본의 모의 WAV 응답을 구별해 확인했다. 6단계 의식·기록 재열람·두 계정 분리·연결 해제·이미지 저장을 통과했고 주문은 0이었다. 결합 Windows 파일은 86,516,265바이트, 확장 99,979,940바이트로 100MB 제한까지 20,060바이트가 남았다. 마지막 웹툰 설명을 포함한 14편 130컷의 미니앱 DOM·대사·그림도 정본과 일치했다. [공개 원화·음원](../../.tmp/grand-remaster-evidence/toss/agent-fixes/moonlit-public-ritual-originals.json) · [비공개 원화·음원](../../.tmp/grand-remaster-evidence/toss/agent-fixes/moonlit-private-ritual-originals.json)

12월 4일 인증 수정과 찻집 이미지 추가까지 포함한 비공개 Windows AIT의 압축 해제 크기는 101,414,272→99,784,679바이트였다. 최종 파일은 86,318,749바이트, SHA-256은 `c42ce824e688827cabd8241f5bd5fdbd307d4bdfd204b1fa37ede9ad4b57ff63`다. 참조하지 않는 구형 네오 카드 사본과 게임 문서 내 반복 바이트를 줄였다. 복원한 게임 HTML이 기존 해시와 같았고 9개 게임 목적지, 포커·물고기 결과, 네오 4종과 찻집 10컷이 360px·1280px에서 정상 동작했다. [실제 경로·이미지 해시](../../.tmp/grand-remaster-evidence/toss/agent-fixes/private-afa204dbda-art-verdict.json) · [게임 로그](../../.tmp/grand-remaster-evidence/toss/agent-fixes/private-afa204dbda-games.log)

공식 AIT 리더로 Windows 빌드 `01a23bfd-0ee6-7e17-9547-2a4355098003`을 열었다. 아카이브의 웹 파일 2,049개, 98,869,728바이트가 모두 같은 빌드의 `dist`와 바이트 단위로 일치했다. AIT 전체 파일의 SHA-256은 `9152d5f6aa5140608c4ff1b1c9d61ee81807c7f845ac496ba340ff1874b898c6`이다. 공식 이식성 검사는 역슬래시 경로 2,048개로 종료 코드 1을 반환했다. 브라우저에는 대조를 마친 `dist`를 루프백으로 제공했다. 네이티브 브리지와 계정·결제 API에는 개발용 모의 응답을 사용했다. [공식 이식성 검사](../../apps/toss/scripts/check-bundle-size.mjs) · [브라우저 검사의 CI 구성](../../.github/workflows/pr-ci.yml)

| 사용자가 한 동작 | Chrome에서 확인한 결과 |
|---|---|
| 달빛 점술방에서 ‘이직’을 검색하고 제안 질문을 골라 편집한 뒤 새로고침 | 선택한 문장이 입력란에 들어갔고 수정한 초안이 복원됐다. 360×420 화면에서 입력란에 포커스가 있는 동안 다음 버튼을 화면 안으로 스크롤할 수 있었다. 로그인 화면에서 ‘지금은 둘러보기’를 누르면 같은 상담방이 열렸다. FAQ의 판매 준비 안내와 보관함 진입도 확인했다. |
| 첫 번째 모의 계정의 보관함에서 기존 상담을 열고 페이지를 닫은 뒤 다시 진입 | 새 상담 구매 버튼은 비활성이었다. 저장 결과 읽기를 한 번 중단했을 때에는 본문이 표시되지 않았고 연결을 복구해 새로고침하자 같은 원문이 열렸다. 모의 API 요청 39회 중 이 여정에서 주문 지급·상담 재생성 요청은 0회였다. |
| 로그아웃하고 두 번째 모의 계정으로 첫 계정의 결과 주소를 열기 | 접근 안내가 표시됐고 첫 계정 본문은 보이지 않았다. 첫 계정의 기존 모의 주문 1건과 생성 횟수 1회가 유지됐다. |
| 꿀꿀운세의 전체 목록을 펼쳐 표시된 항목을 하나씩 검색해 열기 | 360×740 화면에서 80개 중 80개가 각 목적지의 제목·버튼·입력란 등 실제 화면으로 열렸다. 각 서비스에서 입력과 결과까지 완주한 건수는 별도다. |
| 웹툰 서가에서 안내·상담 웹툰을 읽고 마지막 링크와 뒤로가기를 사용 | 19편 145컷의 원본 이미지·대사를 확인했다. 각 웹툰의 연결 서비스가 열렸고 뒤로가기로 읽던 웹툰과 서가에 복귀했다. 서가는 360·390·430px에서 가로 넘침이 없었다. 상태 변경 POST는 0회였고 홈 조회 분석 요청 25회는 외부 전송 전에 차단했다. |

위 네 브라우저 검사는 종료 코드 0을 반환했다. 이후 Ubuntu의 실제 첫 `.ait`를 받아 로컬 Chrome에서 다시 열었다. 360×420 질문 입력·취소 복귀, 기존 구매자의 원문과 계정 전환, 모의 API 요청 39회·추가 주문과 생성 0회를 확인했다. 원자료는 기본 체크아웃 `.tmp/grand-remaster-evidence/toss/portable/`에 있다. [입력·취소 검사](../../apps/toss/test/private-bundle-browser.mjs) · [계정·보관함 검사](../../apps/toss/test/private-bundle-owner-browser.mjs) · [목록 검사](../../apps/toss/test/ait-directory-browser.mjs) · [웹툰 검사](../../apps/toss/test/story-library-browser.mjs)

## 비공개 번들의 전체 모의 시나리오

최종 Ubuntu 공식 실행은 비공개 AIT `01a23d94-3c80-79c7-abd3-0da219d806b9` 하나에서 모의 시나리오 130개를 통과했다. 빌드 단계의 통과 행 130개를 해당 파일의 배포 ID와 대조했다. 파일은 86,510,089바이트, SHA-256은 `3b8daa580098438b247e5e06a27cab6cdc70a62b821bb4eee59fd4a08ad54ef6`이다. 압축 해제 뒤 2,565개 파일 99,966,649바이트로 상한까지 33,351바이트가 남았다. 비공개 모의 표식과 파일 경로를 확인했다. [비공개 파일](../../.tmp/grand-remaster-evidence/toss/final-private/ai-saju-studio.ait) · [공식 작업·130개 결과](../../.tmp/grand-remaster-evidence/toss/final-private/download-provenance.json) · [공식 리더 검사](../../.tmp/grand-remaster-evidence/toss/final-private/verified.json)

연화당 원화·효과음 복구 뒤 Windows에서 공식 CLI로 만든 한 파일에서 130개 시나리오를 각각 실행했다. 모두 같은 deployment ID `01a23cec-421e-7bc2-a0d5-3ffc5309cf8a`와 SHA-256 `b8f470e0fae7c728e8babb9fdf2b794e9bf2fa72325abfae133f0e726b521323`였다. 모의 상품 28개를 구매한 검사는 130개 명령 중 하나이며, 전문가 상담 7종의 소유자 재열람·타 계정 차단도 포함된다. 파일은 86,516,265바이트, 확장하면 99,979,940바이트였다. [시나리오별 명령·결과](../../.tmp/grand-remaster-evidence/toss/agent-fixes/private-archive-matrix/final-130/summary.json) · [원본 로그 검산](../../.tmp/grand-remaster-evidence/toss/agent-fixes/private-archive-matrix/final-130/integrity.json)

## 재현과 제출

2026-12-04 최종 앱 소스 `d06c2a7523`의 공식 Ubuntu 공개 AIT는 85,647,225바이트, 압축 해제 후 98,868,089바이트였다. 공식 리더가 파일 2,049개를 모두 확인했고 잘못된 플랫폼 경로와 비공개 모의 표식은 0개였다. SHA-256은 `c4c2744edf77f6b78eaaaac1a2b4c4ea091e0888185421b58b8b938aff8b5709`다. 이전 Linux판과 비교해 실제 자미두수 청크에서 힌디어 마하다샤 안내가 자미두수 10년 주기 안내로 교체됐다. [공식 파일](../../.tmp/grand-remaster-evidence/toss/final/ai-saju-studio.ait) · [파일 검증서](../../.tmp/grand-remaster-evidence/toss/final/verified.json) · [공식 실행](https://github.com/rei1237/codedestiny/actions/runs/47188422693)

같은 공개 AIT를 Chrome에서 열어 20/20개 시나리오를 통과했다. 홈의 80개 목적지를 전부 열었고, 웹툰 19편 145컷·명식·게스트 타로·일기·목록 검색과 검색어 지우기를 확인했다. 첫 검사에서는 과거의 상담실 수 5개를 기대해 실제 등록된 7개에서 실패했다. `e0da6e1c8c`에서 검사가 현재 등록 원장의 제목과 순서를 대조하도록 고친 뒤 같은 AIT로 20개를 다시 실행했다. [최종 20개](../../.tmp/grand-remaster-evidence/toss/final/public-qa/outcomes.json) · [최초 실패](../../.tmp/grand-remaster-evidence/toss/final/public-qa/directory-before.log) · [검색 결과](../../.tmp/grand-remaster-evidence/toss/final/public-qa/directory.log)

첫 Ubuntu 공개 번들에도 최신 검수 동선을 다시 적용했다. 일기와 일정은 새 기록·다른 날짜·앱 재실행을 통과했다. 무료 시빌라는 기준 연도를 바꿔 원문과 행동 조언을 읽었고, 게스트 베다·서양점·반려동물·만세력은 실제 명식이 표시됐다. 비공개 시크릿 하우스는 공개 메뉴의 검색과 사주 목록에서 모두 제외됐다. 네 스크립트가 종료 0이었다. [공개 배포본 호환 검증](../../.tmp/grand-remaster-evidence/toss/portable/repaired-browser-compat/outcomes.json)

```powershell
node apps/toss/scripts/launch-status.mjs
npm.cmd run build --prefix apps/toss
npm.cmd run verify:release-bundle --prefix apps/toss
```

이 PC에는 WSL 배포판과 Docker·Podman이 설치되어 있지 않았다. 공식 CLI 3.7.0은 파일 이름을 실행 OS의 `path.relative()`로 산출한다. `webBundleDir`는 입력 디렉터리를 지정한다. 제출용 패키징은 저장소의 Ubuntu 워크플로에서 실행했다. [미니앱 설정](../../apps/toss/apps-in-toss.config.ts) · [공식 빌드 명령](../../apps/toss/package.json)

Linux에서 같은 소스를 공식 빌드한 뒤 이식성 검사를 통과한 파일을 제출 후보로 사용한다. 저장소의 `pr-ci.yml`은 `workflow_dispatch`에서 `full_ci=true`와 `toss_artifact=true`로 실행하면 검증 후 `toss-preview-<SHA>`에 보관한다. 이 CI 산출물과 앱 등록·승인·판매 전환은 독립 절차다. [빌드 워크플로](../../.github/workflows/pr-ci.yml)

첫 Ubuntu AIT의 SHA-256은 `1a276a82bce535630c3687ed3b3467e79235a4fcbe515378c669d19f47c41eaa`다. 설정에는 실제 빌드 커밋과 한국 날짜가 표시된다. 커밋·날짜·작업 경로를 고정해 첫 소스와 Mongoose·언어 변경 후 소스를 각각 Windows에서 공식 재빌드하면 웹 파일 2,049개의 경로와 바이트가 모두 같았다. 두 비교본의 웹 파일 트리 SHA-256은 `b978b17822be9c0a53b1a1d85a41fbc8d9bdd5d4fba88df967aaa5a20c576dc3`이다. [비교 원자료](../../.tmp/grand-remaster-evidence/toss/final-source-byte-verdict.json)
