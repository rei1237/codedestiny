---
status: in-progress
updated: 2026-12-13
next: 사람 작업 대기 — Play Console 에서 마지막 versionCode 확인(64 가 아니면 재빌드), 토스 콘솔 업로드·QR·검토 요청, Play 내부 업로드. 아래 "남은 사람 작업" 참고
---

# 앱인토스·안드로이드 일괄 출시 인수인계 (2026-12-13)

## 첫 행동
1. 루트 체크아웃 `D:\Development\code-destiny` 는 **origin/main 보다 500+ 커밋 뒤처져 있고 남의 미커밋 변경**(index.html, lib/marketing/yehwa-home.mjs, public/ggulggul/index.html 등)이 있다. 건드리지 말고 `scripts/create-safe-worktree.ps1 -Slug app-release -Base origin/main` 으로 새 워크트리를 만들어 작업한다(루트의 스크립트는 낡았지만 동작함 — 2026-12-13 실측).
2. 절차 정본: `docs/prompts/2026-12-13-app-release-toss-android.md`. 이 문서의 0→1→2→3단계를 따른다.

## 지금 상태
- main `b907061d7c` 에 선행 작업이 push 되어 있다: `6a57b9deb4` 대표 상담 레일 통일, `07739e2127` 홈 화면 바로가기 애니메이션·iPhone 안내, `b907061d7c` 출시 프롬프트.
- 선행 작업 검증: check:fast 2회 통과(9701 tests), check:pre-push 통과, visual-checker 1280/390 판정 통과. main CI 결과는 아직 미확인 → 0단계에서 확인.
- push 시점에 다른 세션의 운영 릴리스 run(`Release Cloudflare Pages and Worker`, SHA 3a990922f9)이 진행 중이었다. 운영 웹 배포는 그 세션 소관이다.

## 승인 상태
- 2026-12-13 사용자 원문: "현재 서비스의 변경사항들을 포함해서 앱인토스하고 안드로이드 앱 출시하도록해줄 프롬프트도 작성해줘 ... 먼저 대표 상담 카드 작업을 한 이후에 일괄적으로 앱인토스하고 안드로이드 앱 출시도 진행해주도록해줘야해"
- 승인 범위: 토스 새 .ait 빌드·업로드·QR 테스트·검토 요청, 안드로이드 새 AAB 빌드·서명·Play 업로드(내부 → 프로덕션 단계적).
- 2026-12-13 추가 승인 원문: "심사가 통과되면 공개 출시까지 진행해" → 토스 검토 통과 뒤 콘솔 '출시'(공개)까지 승인. 11-22 공개 출시 보류 제한은 이 앱인토스 출시에 한해 해제된 것으로 본다. 판매 플래그·상품 노출 ON 은 여전히 범위 밖.
- 범위 밖(사용자에게 1회 따로 묻는다): 운영 웹 배포, 토스 판매 플래그 전환·상품 노출 ON, 실결제, 이전 토스 검토 요청 취소.

## 작업 규칙과 함정
- 프롬프트 문서의 '작업 규칙' 절 전부. 비밀값 출력 금지, release-signing.properties·.env* 수정 금지.
- 콘솔 조작 전 화면을 보고하고, 로그인·2단계 인증·keystore 비밀번호는 사용자에게 요청한다. 사용자 응답이 필요하면 **이 문서를 갱신·커밋하고 돌아와** 메인 세션에 질문을 넘긴다.

## 단계
- [x] 0. 기준점: main CI 확인, 기준 SHA 기록 (2a71fc1583, PR CI success)
- [ ] 1. 앱인토스 .ait 빌드·검증 → 콘솔 업로드 → QR 테스트 → 검토 요청
  - [x] 로컬 typecheck·test(1826/1826)·build, launch:status(판매 false) 확인
  - [x] Linux 공식 .ait (PR CI dispatch full_ci+toss_artifact, run 49037760483 success, verify:release-bundle 통과)
  - [ ] 콘솔 업로드 → QR 테스트 → 검토 요청 (사용자 로그인 브라우저 필요)
- [ ] 2. 안드로이드 versionCode 확인 → sync → bundleRelease → 실기기 → Play 내부 → 프로덕션 단계적
  - [x] android-release-check -RequireSigning OK, mobile:android:sync(자산 grep: subgrid·cdInstallFloat 있음, 스테이징 메타 없음), bundleRelease 성공, 서명 jar verified·인증서 1.0.63 과 동일
  - [ ] Play Console 에서 마지막 versionCode 확인 (기록상 최고 63 → 64 로 빌드함)
  - [ ] 실기기/에뮬레이터 release 실행 (adb 기기 0대, bundletool 없음 — 미실행)
  - [ ] Play 내부 테스트 업로드 → 사용자 기기 확인 → 프로덕션 20%
- [ ] 3. 기록 채우기, 워크트리 배수, 이 문서 status: done

## 기록 (2026-12-13 서브 세션)
- 기준 SHA: 2a71fc1583d23c77e5ceb85c430ac83a2a21d2dd (main PR CI success). 워크트리 D:\Development\codedestiny-worktrees\app-release-20261213-062927 (wt/app-release-20261213-062927). 콘솔 단계가 남아 워크트리를 유지한다.
- 토스 .ait(제출용 Linux): D:/Development/releases/codedestiny/toss-2a71fc1583/ai-saju-studio.ait, 85,741,417 B, 해제 99,037,406 B(한도 100,000,000 — 여유 약 0.96MB), SHA256 fe9c36fae21d0311a9e3fc59defc74d58f00337d175c01b31141fd300d5c9329, deploymentId 01a26c88-1eb6-7ad3-91f1-9fa15de24c31, CI run 49037760483 (아티팩트 보존 1일 — 로컬 사본이 정본). 검토 요청 시각/상태: 미진행.
- 로컬 Windows .ait 는 Windows 경로 2063개로 verify:release-bundle 실패(예상된 동작) — 제출 금지. 워크트리 apps/toss/ai-saju-studio.ait(deploymentId 01a26c2c-…)는 버린다.
- 안드로이드: versionCode 64 / versionName 1.0.64 (빌드 셸 환경 변수로만 지정, release-signing.properties 는 41/1.0.41 그대로·미수정). AAB D:/Development/releases/codedestiny/1.0.64/codedestiny-1.0.64-production.aab, 397,174,409 B, SHA256 b7e231f6552eb264af7d22ca687013015227c4c28bdcebed8b009247c994fe3f, mapping.txt 같은 폴더. 트랙/비율: 미업로드.
- 용량: 1.0.63(340,684,163 B) 대비 +56MB. 비압축 기준 assets/yeongnyangi +29.6MB, images/consultation-rooms +7.7MB, images/story-comics +7.2MB, assets/fonts +5.1MB 등 11-23 이후 추가 콘텐츠. 네이티브 코드·Capacitor(8.4.3) 변경 없음(1.0.63 소스 6a76d36fce 대비 build.gradle 버전 검증만).
- 운영 웹 배포 필요 여부: 미판정(앱은 운영 서버 API 를 쓴다 — 새 앱 화면이 아직 운영에 없는 엔드포인트를 쓰는지 3단계에서 확인).

## 함정 (이번 실측)
- 워크트리 스크립트가 연결하는 루트 node_modules 는 낡았다(main 잠금과 60개 패키지 불일치, next 15.5.15 vs 15.5.29). 정션을 cmd rmdir 로 끊고 워크트리에서 npm ci 했다. apps/toss/node_modules 는 잠금과 일치해 루트로 정션 연결.
- 루트 체크아웃에서 다른 세션의 next dev 가 돌고 있어 build 가드가 막는다. 워크트리 .next 와 무관하므로 ALLOW_DEV_SERVER_DURING_BUILD=1 로 실행했다.
- release-signing.properties 는 루트 파일을 하드링크(내용 미출력). sync 가 capacitor.settings.gradle·capacitor.build.gradle·rss 4개를 바꾸므로 빌드 후 원복했다(커밋 금지).
- 2026-11-22 사용자 제한 "모든 서비스의 이식과 필요한 운영 검증이 끝나기 전에는 공개 출시하지 마"(launch:status publicReleaseAuthorization=requires_final_approval…)와 12-13 승인(검토 요청까지)의 관계: 검토 요청은 승인 범위, 콘솔 '출시'(공개) 버튼은 별도 확인.

## 남은 사람 작업
1. Play Console(앱 4971977067602742831) '앱 번들 탐색기'에서 마지막 versionCode 확인. 63 이하면 1.0.64 AAB 그대로 사용, 64 이상이 이미 있으면 그 값+1 을 알려 주면 같은 워크트리에서 환경 변수로 재빌드한다.
2. 토스 개발자 콘솔(워크스페이스 21957, 앱 ai-saju-studio) 로그인 → 위 Linux .ait 업로드 → QR 테스트(첫 화면·대표 상담·무료 운세·보관함, 결제 버튼 누르지 않기) → 검토 요청 직전 화면 보고 후 요청.
3. Play 내부 테스트에 1.0.64 AAB + mapping.txt 업로드 → 기기 확인 → 프로덕션 20% 단계적(출시 직전 화면 보고).
