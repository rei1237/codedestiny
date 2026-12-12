# 앱인토스·안드로이드 일괄 출시 프롬프트 (2026-12-13)

> 이 문서를 그대로 새 세션(Claude Code 또는 Codex)에 붙여 넣으면 이어서 진행한다.
> 선행 조건: 같은 날 대표 상담 카드 통일과 홈 화면 바로가기 개선이 main 에 push 되어 있어야 한다(아래 0단계에서 확인).

## 요청 원문과 승인 범위

- 2026-12-13 사용자: "현재 서비스의 변경사항들을 포함해서 앱인토스하고 안드로이드 앱 출시하도록해줄 프롬프트도 작성해줘. 먼저 대표 상담 카드 작업을 한 이후에 일괄적으로 앱인토스하고 안드로이드 앱 출시도 진행해주도록해줘야해"
- 승인된 것: 현재 main 웹 변경을 담은 **앱인토스 새 번들(.ait) 빌드·업로드·QR 테스트·검토 요청**, **안드로이드 새 버전 AAB 빌드·서명·Play 업로드(내부 테스트 → 프로덕션 트랙)**.
- 승인되지 않은 것(그 자리에서 사용자에게 1회 따로 묻는다):
  - 운영 웹·워커 배포(`cloudflare-pages-deploy.yml mode=production`). 새 앱이 운영 서버의 새 엔드포인트를 써야 할 때만 필요하다.
  - 토스 판매 플래그 `lib/toss-release.mjs` `NEW_PURCHASES_AVAILABLE` 전환, 콘솔 상품 노출 ON.
  - 실결제·환불, 운영 DB 쓰기.
  - 이미 '검토 중'인 이전 토스 요청의 취소.

## 작업 규칙

- main 직접 개발. 브랜치·PR 없음. 다른 세션이 쓰는 중이면 `scripts/create-safe-worktree.ps1` 로 워크트리를 만든다.
- 과금 LLM 호출 금지(mock). 비밀값(keystore 비밀번호, 콘솔 토큰)은 출력·커밋하지 않는다. `release-signing.properties`, `.env*` 는 수정 금지.
- 각 단계는 검증 → 커밋한다. 버전 번호 변경 커밋과 빌드 산출물 SHA256 을 이 문서 하단 '기록'에 남긴다.
- 콘솔(토스 개발자 콘솔, Google Play Console)은 사용자가 로그인한 브라우저(ego-browser / CDP)에서 조작한다. **제출·출시 버튼을 누르기 직전 화면을 사용자에게 보고**하고 누른다.
- 로그인·2단계 인증·keystore 비밀번호처럼 사람만 할 수 있는 단계에서 막히면 그 단계만 요청하고, 다른 쪽(예: 토스가 막히면 안드로이드)은 계속 진행한다.

## 0단계 — 기준점

1. `git pull --ff-only`, `git log -5`. 대표 상담 카드(`feat(home): unify featured consultation rail` 계열)와 홈 화면 바로가기 커밋이 들어 있는지 본다.
2. main CI(`CI required`)가 초록인지 `gh run list --branch main -L 3` 으로 한 번 확인한다. 빨갛다면 그 커밋을 보고하고 멈춘다.
3. 기준 SHA 를 '기록'에 적는다. 이후 모든 빌드는 이 SHA 에서 만든다.

## 1단계 — 앱인토스(.ait)

정본 문서: `docs/handoff/toss-full-parity-2026-11-22.md`, `docs/handoff/toss-bundle-repair-2026-11-30.md`, `docs/toss/release-preparation-20261122.md`, `apps/toss/canonical/README.md`.

1. `cd apps/toss` → `npm run typecheck` → `npm test` → `npm run build` → `npm run verify:release-bundle`.
2. 함정:
   - 압축 해제 기준 100MB 이하여야 한다. 여유가 1MB 안팎이라 용량으로 거부되면 파일을 지우지 말고 보고한다.
   - 토스 번들에는 웹 결제 코드가 들어가면 안 된다(`e13f99d23` 의 제외 규칙). 외부 결제·외부 웹 이동을 유도하는 문구도 금지다. 출시 노트에 웹사이트·웹 결제를 쓰지 않는다.
   - SDK 3.x 는 샌드박스가 없다. QR 기기 테스트에서 **결제 버튼을 누르지 않는다**.
   - 콘솔 '출시'는 즉시 공개된다. 롤백은 '앱 출시'에서 이전 버전을 선택한다. SDK 3.x 로 출시한 뒤에는 2.x 번들로 롤백할 수 없다.
3. `npm run launch:status` 로 현재 콘솔·판매 상태를 확인한다(판매 플래그 false 유지 확인).
4. 콘솔(워크스페이스 21957, 앱 `ai-saju-studio`)에 새 .ait 를 업로드한다. QR 테스트를 최소 1회 하고 첫 화면·대표 상담·무료 운세·보관함 진입을 확인한다. 그다음 검토를 요청한다. 검토는 영업일 3~7일 걸린다.
5. 업로드 파일명·SHA256·deployment id·검토 요청 시각을 '기록'에 적는다.

## 2단계 — 안드로이드(Capacitor, `apps/mobile`)

정본 문서: `docs/android-release.md`, `docs/android-release-signing.md`, `docs/ANDROID_DEPLOY_READINESS.md`, `docs/app-audit/2026-11-22-android-post-release.md`.

1. 환경: `.\scripts\android-release-check.ps1 -RequireSigning`. JDK·SDK 경로는 문서의 PowerShell 블록을 따른다.
2. 버전: Play Console 에 올라간 마지막 versionCode 를 콘솔에서 확인하고 +1 한다. `release-signing.properties` 의 `CODE_DESTINY_ANDROID_VERSION_CODE`/`_NAME` 은 **사용자에게 값을 알려 주고 사용자가 고치게 한다**(비밀 파일). 또는 같은 이름의 환경 변수로 빌드 셸에만 넣는다.
3. 웹 동기화: 새 셸(스테이징 변수 `CODE_DESTINY_MOBILE_STAGING_TEST`·`NEXT_PUBLIC_API_URL` 없이) → `npm.cmd run mobile:android:sync`.
   - 함정: `cap copy` 가 매니페스트·정적 자산을 빠뜨린 사례가 있다. sync 뒤 `apps/mobile/android/app/src/main/assets/public` 에 `ggulggul/index.html`·`styles/home-funnel.css` 가 새 내용인지 grep 으로 확인한다(대표 상담 `grid-template-rows: subgrid`, 홈 바로가기 `cdInstallFloat`).
4. `cd apps/mobile/android` → `.\gradlew.bat bundleRelease`. 산출물은 `app/build/outputs/bundle/release/app-release.aab`.
   - 함정: 용량은 APK 가 아니라 AAB 안에서 잰다. 이전 버전 대비 크게 늘었으면 원인을 보고한다.
   - R8 크래시 이력(`docs/handoff/android-vc41-r8-crash-2026-09-01.md`): 실기기 또는 에뮬레이터에서 release 빌드를 한 번 켜 본다.
5. 실기기 확인(adb 연결이 있으면): 첫 화면, `/ggulggul/` 대표 상담 레일, 앱 안에서는 홈 화면 바로가기 블록이 **숨겨지는지**(네이티브 앱이면 `pwa-lifecycle.js` 가 숨긴다), 로그인, 보관함.
6. Play Console: 내부 테스트 트랙에 업로드 → 사용자가 기기에서 확인 → 프로덕션 트랙으로 승격(단계적 출시 20% 권장). 출시 노트(ko): "대표 상담 목록을 더 보기 좋게 정리했어요. 홈 화면 바로가기 안내를 새로 단장했어요."
7. versionCode·versionName·AAB SHA256·트랙·출시 비율을 '기록'에 적는다.

## 3단계 — 마무리

- 운영 웹 배포가 필요하다고 판단되면 그 이유(어떤 엔드포인트·어떤 커밋)를 적고 사용자에게 1회 묻는다. 필요 없으면 '불필요(근거)'라고 적는다.
- 이 문서의 '기록'을 채워 커밋·push 한다. 만든 임시 파일·워크트리를 정리한다.
- 최종 보고: 토스 검토 상태, Play 트랙 상태, 남은 사람 작업(콘솔 확인, 검토 결과 대기)과 다음 확인 시점.

## 롤백

- 토스: 콘솔 '앱 출시'에서 이전 버전 선택(검토 통과 전이면 요청 취소).
- 안드로이드: Play Console 단계적 출시 중지 → 이전 버전 유지. 코드 문제는 `git revert` 후 versionCode 를 올려 다시 빌드한다.

## 기록

- 기준 SHA:
- 토스 .ait: 파일 / SHA256 / deployment / 검토 요청 시각 / 상태:
- 안드로이드: versionCode / versionName / AAB SHA256 / 트랙 / 출시 비율:
- 운영 웹 배포 필요 여부:
