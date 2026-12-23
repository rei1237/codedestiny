---
status: in-progress
updated: 2026-12-23
next: stage 3 나머지 — 모션(F)·후기 포스터 크게+보상 띠(G)·포스터 #4 재생성, 이어서 L 네오 웹툰 파일럿(390 캡처로 사용자 승인 대기)
---

# 탐색·이미지·상세 웹툰·모션·후기·혜택 개선 (2026-12)

## 첫 행동
이 파일의 frontmatter `next`, `git log --oneline -15`, `git status` 를 먼저 본다.

## 지금 상태
- 2026-12-23: 이 워크트리는 모든 커밋을 main 에 올린 뒤 배수했다. 이어 갈 때 `scripts/create-safe-worktree.ps1 -Slug discovery-ux -Base origin/main` 으로 새로 만든다.
- 운영 반영 완료: main d585e5d89e = 운영(Pages·Worker, run 51232477458). stage 2·K·G2·F 는 12605cdffa 운영, J+J2 는 d585e5d89e 운영.
- 단계마다 main 에 직접 머지 → `sync:public` 재실행 → `check:pre-push` → push. PR 없음.
- 루트 체크아웃(`d:\Development\code-destiny`)의 미커밋 5개는 네오 것이다. 건드리지 않는다.

## 승인 상태
- 지시서(2026-12-22)가 승인한 것: UI·이미지·문구·검색·상세·모션 변경, 커밋·push, 스테이징, 6장 게이트 통과 뒤 웹 운영 배포, Android·토스 빌드와 테스트 트랙(QR) 업로드.
- 사용자 답(2026-12-22):
  - 후기 이미지 = "Bigger product posters (Recommended)". 고객 사진 업로드 없음.
  - 혜택 강조 = 4종 전부: 기간 한정 무료 배지, 이용권 0원, 후기 보상 배너, 이용권 가치.
  - 배포 = "Per stage (Recommended)". 2·3·4단계 게이트 통과마다 운영 배포.
- 승인 밖(만나면 아래 보류 목록에 기록만): 결제 실행 파일, 가격, 이용권 차감 순서, 6개 운세 엔진, `calculateLocalResult()`, KASI prefetch, `normalizeSaju.ts`, 상품 삭제·판매 중지·통합, 캐릭터 설정, 운영 데이터 삭제, 콘솔 약관·심사 제출·출시 버튼.

## 지시서와 저장소 규칙의 충돌 해소
1. 작업 브랜치·PR → 워크트리 + main 직접 머지(CLAUDE.md 절대 규칙 3).
2. `__tests__/ui/explore-catalog.test.mjs:94`(보고서와 원 서비스 둘 다 노출, 이미지 달라야 함) → 이번 지시(같은 상품은 대표 카드 하나)로 대체. 기존 URL·결제·기록 유지.
3. 토스·Play 출시는 다른 세션이 진행 중(`app-release-toss-android-2026-12-13`, `yeoni-mayi-toss`, `toss-human-design`). 새 빌드는 만들되 검토 20261218-24 가 끝나기 전에는 제출 대기열에 넣지 않는다.
4. admin-cms(blocked)가 "화면 편집"(`content.edit` 관리자 전용)과 `home.explore.*` 키를 소유한다. 버튼은 그대로, 문구는 새 키만 추가.
5. 운영 배포 직전에 main 에 다른 세션 커밋이 올라왔는지 범위를 다시 확인한다.

## 작업 규칙과 함정
- 🔴 꽃정원 펼침 목록 카드는 `<template data-cd-cat-more-cards>` 에 둔다. 문서에 바로 넣으면 `?action=` 딥링크 러너(`__cdFindRouteActionElement`)가 코인·잠금 없는 카드를 레거시 타일보다 먼저 잡는다(2026-12-23 실측 8개 액션). 정적 테스트 2개는 template 내용을 빼고 읽는다.
- app/** 를 바꾸면 `npm run sitemap:generate` 결과를 같은 커밋에 넣는다.
- 새 파일은 `git add -N` 뒤 `npm run check:fast`(미추적 파일은 검사에서 빠진다).
- 워크트리 파일은 CRLF. Edit 가 CRLF 를 떨굴 수 있으니 diff 로 확인.
- 머지 직후 `npm run sync:public` 재실행(미러가 다시 낡는다).
- 이미지 생성: `codex exec -m gpt-6-luna ... </dev/null`, `timeout 420`, 순차. 결과는 session id 로 `~/.codex/generated_images/<sid>/` 에서 회수.
- 이미지 생성이 막히면 임시 그림을 배포하지 않는다. 프롬프트만 `docs/handoff/poster-prompts.md` 에 남긴다.

## 설계
승인된 계획의 A~I 를 따른다(요약):
- A 카탈로그 정본 = `js/core/service-registry.js` 확장 + 생성 색인 `lib/catalog/service-index.generated.json`. FLOW_V2 상품이 같은 featureKey 레지스트리 항목을 대표한다.
- B 검색 = `lib/search/service-search.mjs`(웹·/ggulggul/ finder·토스 공용).
- C 포스터 카드(`FortuneCard.jsx`)와 홈 순서(`ExploreHome.jsx`), 혜택 4종.
- D 포스터 이미지 `public/images/posters/<id>-{360,720,1080}.{avif,webp}`.
- E 상세 `FlowV2ProductScreen.tsx` 첫 장면·웹툰·예시·받는 것·후기, `/moonlit-lotus/story/` HTML 말풍선.
- F 메인 모션(CSS + 스프라이트 레이어, 1.5MB 이하).
- G 후기 카드에 3:4 포스터.
- H action 전용 서비스의 고유 주소와 SEO.
- I Android AAB, 토스 빌드.

## 단계
- [x] 0 워크트리, fortune:build-data, 이 파일
- [x] 1 진단: 서비스 표, 플랫폼 차이, 기준선(perf:home 중간값 Perf 77·LCP 6686·CLS 0)
- [x] 2 카탈로그·검색 → 운영 배포(0cd2ec9b24)
- [x] K 후기 접수 운영자 메일(63555e6684) — 🔲 실메일 확인은 사용자: 스테이징 로그인 → 후기 1건 → 메일 도착 → /admin/reviews/ 에서 거절
- [x] G2 상담 하단 타로 카드 추천(f4b4b56517) · F 이용권 상점(12605cdffa)
- [x] J 진입 관문·꽃정원 ?q=(a480c3bc35·6cca0c0527·c09b34a0f7) · J2 카테고리 그 자리 펼침(627d090446·f62ac60c39)
- [ ] 3 나머지(모션 F·후기 포스터 G·포스터 #4) — 기준 화면(포스터 카드·홈·포스터 4장·연애운 상세·모션·후기·혜택) → 운영 배포
- [ ] 4 나머지 포스터·상세·웹툰·SEO 라우트 → 운영 배포
- [ ] 5 Android·토스 빌드
- [ ] 6 게이트 전체
- [ ] 7 최종 운영 확인·보고

## 중복 판정표
(2단계에서 채운다)

## 서비스별 진행표
| id | 이미지 | 키워드 | 상세 | 검증 |
|---|---|---|---|---|

## 변경 파일

## 검증 결과

## 배포 전 커밋(롤백 지점)
- J2 되돌리기: `git revert d585e5d89e f62ac60c39 2b6dae48a7 dc22582121 627d090446` 후 sitemap:generate·운영 재배포. 직전 운영 SHA 936f6dddce 이전은 12605cdffa.

## 보류 목록

## 다음에 할 일 한 줄
stage 3 나머지(모션·후기 포스터·포스터 #4) → L 네오 파일럿 승인 요청 → M(플래그 off, mock) → stage 4·5. 6-1 과금 검증은 미승인.
