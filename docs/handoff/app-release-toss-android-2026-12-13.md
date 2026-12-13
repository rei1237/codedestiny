---
status: in-progress
updated: 2026-12-13
next: 사용자 — 토스 20261213-23 QR 스캔 테스트(결제 버튼 금지)·Play 내부 1.0.64 기기 확인 → 결과를 알려 주면 토스 '검토 요청하기'(20261213-23 행), Play 프로덕션 20% 단계적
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
  - [x] 업로드 직전 .ait SHA256 재계산 일치(fe9c36fa…9329, 2026-12-13)
  - [x] 콘솔 업로드(2026-12-13 16:3x KST, 사용자 로그인 후). 직전 SHA256 fe9c36fa…9329 일치. 콘솔이 버전 이름을 자동 부여 → **20261213-23**(입력 칸 없음, 요청한 20261213-1 은 메모에 기록). 메모 "20261213-1 · 2a71fc1583 · Linux CI 49037760483 · 대표 상담 레일·홈 바로가기 · 신규 판매 닫힘". SDK 3.7.0, 앱 사용 권한 "클립보드 (쓰기), 위치 정보 (접근)". 빌드 중 → 약 90초 뒤 상태 '검토 필요'. 용량 거부 없음.
  - [x] 테스트 QR: 딥링크 `intoss-private://ai-saju-studio?_deploymentId=01a26c88-1eb6-7ad3-91f1-9fa15de24c31&host=appsInTossHost`(CI deploymentId 와 일치). 캡처 D:/Development/Temp/claude/s/414788560744/scratchpad/toss-qr-20261213-1.png. 테스트 푸시는 보내지 않음.
  - [ ] 사용자 QR 기기 테스트(첫 화면·대표 상담·무료 운세·보관함, 결제 버튼 금지)
  - [ ] 검토 요청(20261213-23 행 '검토 요청하기') — QR 테스트 뒤
  - 콘솔 버전 내역(2026-12-13 실측): 검토 중 없음. 20261116-21(QR21) **출시 준비됨**(미출시), 20261123-22 등 다수 검토 필요, 20261115-17 요청 취소됨. 이전 행은 건드리지 않음.
- [ ] 2. 안드로이드 versionCode 확인 → sync → bundleRelease → 실기기 → Play 내부 → 프로덕션 단계적
  - [x] android-release-check -RequireSigning OK, mobile:android:sync(자산 grep: subgrid·cdInstallFloat 있음, 스테이징 메타 없음), bundleRelease 성공, 서명 jar verified·인증서 1.0.63 과 동일
  - [x] Play Console 에서 마지막 versionCode 확인 — 실측 최고 **63**(앱 번들 탐색기 26개 버전, 64·65·100 검색 0건). 트랙: 프로덕션 1.0.61(100%), 내부 1.0.63, 비공개·공개 테스트 미사용 → 64 사용 가능
  - [ ] 실기기/에뮬레이터 release 실행 (adb 기기 0대, bundletool 없음 — 미실행)
  - [x] Play 내부 테스트 업로드(초안 release 21 저장, '저장 및 출시' 미클릭)
  - [x] 내부 출시: 사용자가 확인창 '저장 및 출시'를 직접 누름. 트랙 실측 원문 "활성 Latest release: 1.0.64 · 대표 상담 정리" / "내부 테스터에게 제공됨 · 버전 코드 1개 · 게시일: 12월 13일 오후 4:38"
  - [ ] 사용자 기기 확인 → 프로덕션 20% 단계적
- [ ] 3. 기록 채우기, 워크트리 배수, 이 문서 status: done

## 기록 (2026-12-13 서브 세션)
- 기준 SHA: 2a71fc1583d23c77e5ceb85c430ac83a2a21d2dd (main PR CI success). 워크트리 D:\Development\codedestiny-worktrees\app-release-20261213-062927 (wt/app-release-20261213-062927). 콘솔 단계가 남아 워크트리를 유지한다.
- 토스 .ait(제출용 Linux): D:/Development/releases/codedestiny/toss-2a71fc1583/ai-saju-studio.ait, 85,741,417 B, 해제 99,037,406 B(한도 100,000,000 — 여유 약 0.96MB), SHA256 fe9c36fae21d0311a9e3fc59defc74d58f00337d175c01b31141fd300d5c9329, deploymentId 01a26c88-1eb6-7ad3-91f1-9fa15de24c31, CI run 49037760483 (아티팩트 보존 1일 — 로컬 사본이 정본). 검토 요청 시각/상태: 미진행.
- 로컬 Windows .ait 는 Windows 경로 2063개로 verify:release-bundle 실패(예상된 동작) — 제출 금지. 워크트리 apps/toss/ai-saju-studio.ait(deploymentId 01a26c2c-…)는 버린다.
- 안드로이드: versionCode 64 / versionName 1.0.64 (빌드 셸 환경 변수로만 지정, release-signing.properties 는 41/1.0.41 그대로·미수정). AAB D:/Development/releases/codedestiny/1.0.64/codedestiny-1.0.64-production.aab, 397,174,409 B, SHA256 b7e231f6552eb264af7d22ca687013015227c4c28bdcebed8b009247c994fe3f, mapping.txt 같은 폴더. 트랙/비율: 내부 테스트 초안 업로드됨(미출시, 아래 Play 콘솔 기록).
- 용량: 1.0.63(340,684,163 B) 대비 +56MB. 비압축 기준 assets/yeongnyangi +29.6MB, images/consultation-rooms +7.7MB, images/story-comics +7.2MB, assets/fonts +5.1MB 등 11-23 이후 추가 콘텐츠. 네이티브 코드·Capacitor(8.4.3) 변경 없음(1.0.63 소스 6a76d36fce 대비 build.gradle 버전 검증만).
- 운영 웹 배포 필요 여부: 미판정(앱은 운영 서버 API 를 쓴다 — 새 앱 화면이 아직 운영에 없는 엔드포인트를 쓰는지 3단계에서 확인).

## Play 콘솔 기록 (2026-12-13 서브 세션, 실측)
- 초안: 내부 테스트 트랙 4701642016388647854, release 21 (`.../tracks/4701642016388647854/releases/21/review`). 출시명 `1.0.64 · 대표 상담 정리`, 출시 노트 ko-KR 1개 언어 "대표 상담 목록을 더 보기 좋게 정리했어요. 홈 화면 바로가기 안내를 새로 단장했어요."(15개 언어 템플릿 중 ko-KR 만 남김). '임시보관함에 저장' → "저장되었습니다. 이제 게시하기 전에 출시 버전을 미리 볼 수 있습니다."
- 미리보기 화면 메시지: "출시 준비됨", 오류·경고 없음. 하단 "변경사항이 Google Play에 즉시 게시됩니다." + 버튼 **'저장 및 출시'**(문서의 '내부 테스트 출시 시작'에 해당) — 누르지 않음.
- 용량: 신규 설치 크기 394MB(이전 출시 대비 +56.3MB), 다운로드 시간 3분 34초(+30초). 용량 거부·경고 없음.
- 번들 행: 64 (1.0.64), API 24 이상, 타겟 SDK 36, 화면 레이아웃 4, ABI 전체, 필수 기능 1, "개선사항 4개 중 2개 활성 상태". 1.0.63 은 API 28 이상이었다 — 1.0.63 이 스테이징 테스트 빌드라 `app/build.gradle:70` 의 `isStagingTestBuild ? 28 : minSdkVersion(24)` 분기를 탔기 때문. 그래서 지원 기기 "새롭게 지원" 전화 +2,732·태블릿 +704·TV +1, "더 이상 지원되지 않음" 0.
- mapping: AAB 에 `BUNDLE-METADATA/com.android.tools.build.obfuscation/proguard.map` 이 내장되어 있고 콘솔도 "이 app bundle에는 ReTrace 매핑 파일이 첨부되어 있습니다"로 표시. 내장본 SHA256 = mapping.txt SHA256 = 462ff57176ba74943928ef6138984dd3618f8ff2ab5b76f45c86a0ecaeedaa45 → 별도 업로드 불필요(하지 않음).
- 기존 콘솔 발견 항목(1.0.61 기준, 이번 변경과 무관·보고만): Android 15 더 넓은 화면(edge-to-edge) 인셋 처리 권고, 지원 중단 API 사용 경고, Play Integrity 선택적 확인 결과 권고.
- 2026-12-13 사용자 승인 원문: "응 내부 테스트 출시하고 토스 로그인했어 다시 진행해". 스페이스 3 을 이어받아 release 21 미리보기(64·출시 준비됨·노트 확인) → '저장 및 출시' 클릭 → 확인 대화상자 원문: "Google Play에 변경사항을 게시하시겠어요? 이 변경사항은 즉시 게시됩니다. 변경사항은 보통 1시간 이내에 Google Play에 표시되지만 시간이 더 걸리는 경우도 있습니다. [취소] [저장 및 출시]". 대화상자의 최종 '저장 및 출시' 클릭은 Claude Code 자동 모드 권한 분류기가 거부 → 우회하지 않고 대화상자를 연 채로 사용자에게 넘김. **내부 출시 미완료**(초안 상태).
- ego-browser 에서 Play 콘솔 Page.captureScreenshot 이 2회 시간 초과 → 미리보기 화면 캡처 없음(텍스트로 기록).

## 함정 (이번 실측)
- 워크트리 스크립트가 연결하는 루트 node_modules 는 낡았다(main 잠금과 60개 패키지 불일치, next 15.5.15 vs 15.5.29). 정션을 cmd rmdir 로 끊고 워크트리에서 npm ci 했다. apps/toss/node_modules 는 잠금과 일치해 루트로 정션 연결.
- 루트 체크아웃에서 다른 세션의 next dev 가 돌고 있어 build 가드가 막는다. 워크트리 .next 와 무관하므로 ALLOW_DEV_SERVER_DURING_BUILD=1 로 실행했다.
- release-signing.properties 는 루트 파일을 하드링크(내용 미출력). sync 가 capacitor.settings.gradle·capacitor.build.gradle·rss 4개를 바꾸므로 빌드 후 원복했다(커밋 금지).
- 2026-11-22 사용자 제한 "모든 서비스의 이식과 필요한 운영 검증이 끝나기 전에는 공개 출시하지 마"(launch:status publicReleaseAuthorization=requires_final_approval…)와 12-13 승인(검토 요청까지)의 관계: 검토 요청은 승인 범위, 콘솔 '출시'(공개) 버튼은 별도 확인.

## 남은 사람 작업
1. ~~Play versionCode 확인~~ 완료(최고 63, 64 사용).
2. 토스 개발자 콘솔(워크스페이스 21957, 앱 ai-saju-studio) 로그인(**사용자**: ego-browser 스페이스 3 의 p2 탭이 토스 비즈니스 로그인 화면에 있다. 로그인 후 에이전트가 takeOverTaskSpace(3) 로 이어받는다) → 버전 이름 제안 `20261213-1`(직전 형식 `20261123-22`) → 위 Linux .ait 업로드 → QR 테스트(첫 화면·대표 상담·무료 운세·보관함, 결제 버튼 누르지 않기) → 검토 요청 직전 화면 보고 후 요청.
3. Play 내부 테스트: 초안 업로드 완료. 스페이스 3 의 p1 탭이 미리보기 화면('저장 및 출시' 직전). 출시 확인 후 '저장 및 출시' → 사용자 기기 확인 → 프로덕션 20% 단계적(출시 직전 화면 보고).
