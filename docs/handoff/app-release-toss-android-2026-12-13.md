---
status: in-progress
updated: 2026-12-13
next: 1단계 — 앱인토스 .ait 빌드부터 (docs/prompts/2026-12-13-app-release-toss-android.md 의 0단계 확인 후)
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
- 범위 밖(사용자에게 1회 따로 묻는다): 운영 웹 배포, 토스 판매 플래그 전환·상품 노출 ON, 실결제, 이전 토스 검토 요청 취소.

## 작업 규칙과 함정
- 프롬프트 문서의 '작업 규칙' 절 전부. 비밀값 출력 금지, release-signing.properties·.env* 수정 금지.
- 콘솔 조작 전 화면을 보고하고, 로그인·2단계 인증·keystore 비밀번호는 사용자에게 요청한다. 사용자 응답이 필요하면 **이 문서를 갱신·커밋하고 돌아와** 메인 세션에 질문을 넘긴다.

## 단계
- [ ] 0. 기준점: main CI 확인, 기준 SHA 기록
- [ ] 1. 앱인토스 .ait 빌드·검증 → 콘솔 업로드 → QR 테스트 → 검토 요청
- [ ] 2. 안드로이드 versionCode 확인 → sync → bundleRelease → 실기기 → Play 내부 → 프로덕션 단계적
- [ ] 3. 기록 채우기, 워크트리 배수, 이 문서 status: done
