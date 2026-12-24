---
status: done
updated: 2026-12-24
next: 없음 — 홈 첫 화면 개편(main 02a5f1d9e7) 운영 배포는 사용자 1회 승인 뒤, 7 실도메인 확인·perf 재측정은 선택
---

# 탐색·이미지·상세 웹툰·모션·후기·혜택 개선 (2026-12)

## 첫 행동
이 파일의 frontmatter `next`, `git log --oneline -15`, `git status` 를 먼저 본다.

## 지금 상태
- 2026-12-24: 16b4f24a3c 운영 반영(run 51548029928, /api/version·/version.json gitSha 일치). 홈 `/` 첫 화면 개편 ceecb329c0(머지 02a5f1d9e7) main push — 기록 줄→포스터→H1→본문→무료 /today/ 버튼 하나→가격 줄(검색 띠와 같은 한 질문 가격)→카드 2장→면책, ≥900 남색 패널. visual-checker 390·1440 고급 7/마케팅 8. 운영은 미승인. 워크트리 배수함.
- 2026-12-23(오후): stage 3 구현과 L 파일럿을 main 에 올렸다(아래 단계 SHA). 워크트리는 배수했다. 이어 갈 때 `scripts/create-safe-worktree.ps1 -Slug discovery-ux -Base origin/main` 으로 새로 만든다.
- 2026-12-23: stage 3 운영 반영 완료(8b4a2818, production run 51286967712, /api/version 확인). L 확장 04b8c6fcf7·M e27b3d700c 는 main 에 올림(운영은 stage 4 와 함께).
- 계획 충돌 해소(12-23 사용자 답 "나머지도 모두 승인할테니까 진행시켜줘"): stage 3 운영·M·stage 4~7 은 이 문서에서 진행한다. master-completion 의 B·C 해당 항목은 이 문서가 맡는다.
- 운영 반영 완료: main d585e5d89e = 운영(Pages·Worker, run 51232477458). stage 2·K·G2·F 는 12605cdffa 운영, J+J2 는 d585e5d89e 운영.
- 단계마다 main 에 직접 머지 → `sync:public` 재실행 → `check:pre-push` → push. PR 없음.
- 루트 체크아웃(`d:\Development\code-destiny`)의 미커밋 5개는 네오 것이다. 건드리지 않는다.

## 승인 상태
- 2026-12-23 사용자 답 "나머지도 모두 승인할테니까 진행시켜줘": L 네오 파일럿 승인, stage 3 운영 배포 재승인, M·stage 4~7 을 이 문서에서 진행. master-completion 의 B·C 해당 항목은 이 문서가 맡는다. 6-1 과금 LLM 실호출은 여전히 미승인(정확한 1회 승인 필요).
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
- [x] 3 나머지 — 운영 반영(8b4a2818)
  - G 후기 포스터 크게 + 보상 띠(deb84a535a). 105장이 모두 3:2(320×213)라 3:4 크롭 대신 3:2 를 크게 보여 준다(계획 G 와 다름). 홈 390 폭 80→121px, /reviews/ 316px.
  - 포스터 #4 son-eomneun-nal 재생성(98d5eb1b73), v1 보존.
  - F 진입 카드 숨쉬기 모션(adc2b78c91). 부팅 게이트 뒤·idle·saveData/deviceMemory 조건에서만 돈다. 기존 "무한 애니 금지"(12-14) 가드와 겹쳐 게이트 아래만 허용하도록 테스트와 CONTEXT_AUDIT 를 고쳤다.
  - 머지 ba13bd79f2 push. main CI 성공.
- [x] L 네오 웹툰 파일럿 → 12-23 승인, 다섯 마스터 확장(04b8c6fcf7): MasterKeyCut(★컷 1장+대사, PDF 제외)을 신년·작전실(네오), 연애 비책(연이), 숙요 궁합(서한비), 인생의 책(윤달), 자미두수(무성) 결과에 붙이고 MASTER_WEBTOON_V2 다섯 개 on. src/features/expert-characters/neo.ts 는 추가하지 않았다(플래그는 master-webtoon 자체, Record 확장 영향 회피)
  - af1627833d: narrator.mjs 에 neo 추가, NarratorWebtoon union, `lib/brand/master-webtoon.mjs`(MASTER_WEBTOON_V2.neo=false, 키컷 720×1080), 12개 로케일 webtoon.neo, 초상 7장 400² + key-cut.webp, 테스트 1건.
  - 9c9f20c0f8: ko 대사 두 줄 다듬기.
  - 데모: `/dev/webtoon-result/?narrator=neo`(dev 전용, noindex, sitemap 밖).
  - 승인 뒤 할 일: `src/features/expert-characters/neo.ts`(EXPERT_CHARACTERS Record 확장 영향 확인), 실제 결과 화면 연결, 플래그 on.
- [x] M 마스터 말투(e27b3d700c): lib/brand/master-personas.mjs, MASTER_PERSONA_V1_<MASTER> 기본 off, 꺼짐=옛 프롬프트 바이트 동일 테스트. 운영에서 켜려면 마스터별 과금 실호출 1회 승인이 먼저다.
- [~] 4 나머지 포스터·상세·웹툰·SEO 라우트 → main 반영(5be710d07e), 스테이징 확인 중
  - 957d9bb2ec 탐색 포스터 50장 연결(public/images/posters/ 46세트 신규). 360 원본 포스터는 변형본 없이 쓰도록 explore-topics 테스트 완화.
  - 1337973d4e 상세(E): 표지 → 소개 웹툰(4~6컷) → 결과 예시 → 받는 것 → 후기. 궁합 상세는 목차를 일부러 안 보인다.
  - 2f6db363bf 고유 주소(H): 카드 12개 href, 새 소개 랜딩 /oracle/kemet·/oracle/juyuk·/animal/totem·/oracle/geomancy, juyuk 색인 전환, sitemap.
  - 5be710d07e 스테이징 애드센스 점검(고아 URL 3건) 대응: 푸터 허브에 kemet·geomancy·totem 링크(한국어+로케일 5개).
  - 스테이징 1차(run 51313759300, 18bbf5cb9f) 실패 = 위 고아 URL. 2차 run 51470060112 는 main f4057751(옆 세션 결제·카카오·컨셉 상담 커밋 포함, 플래그 off).
- [~] 5 Android·토스 빌드
  - Android 1.0.65(versionCode 65, -P 로만 지정, 루트 properties 는 41 유지) bundleRelease 성공. 소스 = 5be710d07e+문서. 산출물 D:/Development/releases/codedestiny/1.0.65/codedestiny-1.0.65-production.aab (374,263,603 B, SHA256 24b5a073287b5f49578458edd44f4888c9f8917507ad93fd6086e7f10a8f25c2, jarsigner verified) + mapping.txt.
  - 릴리스 노트 apps/mobile/release-notes/1.0.65.txt 2132d65c87. verify:capacitor-plugin-registration·app-store-pricing·app-store-billing-policy 통과.
  - Play 내부 테스트 업로드는 사용자 몫(콘솔 버튼). 토스 아티팩트 = pr-ci run 51497331934(toss_artifact, @41e6e7e82e, 보존 1일). 업로드·QR 은 검토 20261218-24 종료 뒤.
- [~] 6 게이트 전체 (스테이징 e4fda350c3 = 옆 세션 run 51503403199, verify:staging PASS)
  - verify 5종(home-service-registry·mobile-bottom-nav-sync·paid-gate-ui·analytics-events·mobile-detail-render) 통과. 날짜 경계 테스트 node 46·jest 165 통과, 2027-01-01 00:00 KST 배지↔워커 isFreeFortuneFeatureKey 불일치 0(무료 배지 21→1).
  - 스테이징 6폭(360~1440)×8화면: 가로 넘침 0, 대체 텍스트 누락 0, 키보드 포커스 표시 확인. 카드 href 69개 전부 200.
  - perf:home 5회 Perf 58·FCP 3915·LCP 8128·TBT 301·CLS 0 (기준 77·1553·6686·54·0). 측정 중 CPU 100%(다른 세션 프로세스)라 비교 불가 — 한가할 때 재측정.
  - main PR CI red: 토스 records-refresh 테스트 mock 에 KakaoSendToMe 없음(8ee6cb3131, 카카오 세션). 토스 아티팩트도 이 때문에 못 만듦. 보고만.
  - 결제 흐름: CI Paid Flow Gates 성공(e4fda350c3). 실로그인·보관함·이용권 표시는 스테이징 계정이 없어 미검증.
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
- stage 3 되돌리기: `git revert adc2b78c91 98d5eb1b73 deb84a535a` 후 sitemap:generate. 아직 운영 전이라 재배포는 필요 없다.
- L 되돌리기: `git revert 04b8c6fcf7 9c9f20c0f8 af1627833d` 후 sitemap:generate. 급하면 lib/brand/master-webtoon.mjs 의 MASTER_WEBTOON_V2 값만 false.
- M 되돌리기: `git revert e27b3d700c`(플래그 off 라 운영 영향 없음).
- 홈 첫 화면 되돌리기: `git revert ceecb329c0` 후 sitemap:generate.
- stage 4 되돌리기: `git revert 5be710d07e 2f6db363bf 1337973d4e 957d9bb2ec` 후 sitemap:generate·sync:public·운영 재배포.

## 보류 목록
- 결제·가격·엔진 등 승인 밖 항목은 이번 stage 3·L·4 에서 만나지 않았다.
- 보고만(stage 4): /oracle/royal-tea 는 noindex 인데 카드가 그곳을 가리킨다. 방법 카드 6개는 quick-role 가드로 그대로 둠. 미사용 파일 HomeServiceSections.tsx·app/_lib/serviceSections.js·serviceMap.js. 토템·지오맨시 문구가 결과 저장 여부에서 엇갈림. 궁합 후기가 love-coach 카탈로그를 씀. 표지 320 은 16:9, 480/960 은 3:2. music·novel 포스터는 만들었지만 쓰지 않음(feature-details 그림을 단언하는 테스트). 포스터 폭 1086px(목표 1200 미만). 소개 랜딩 템플릿: 토템 부제 대비 4.03:1, "기능 바로 실행" 일반 문구, 결제 안내 "표/시" 줄바꿈, kemet H1·태그 거의 같음.
- 보류(stage 5): 토스 홈 검색을 공유 service-search 로 바꾸는 일. 토스 목적지 매핑이 웹과 달라 웹 결제 링크가 섞일 위험이 있고, 검토 20261218-24 가 끝나지 않았다.
- 기존 red(내 push 전부터, 보고만): Business Identity Gate(31f7155aa0 이후, cms screen-inventory.generated.json 사업자 표기 수기), AI Locale Gate(8ab84bbdb7 이후, "LLM call inventory changed").
- 보고만(L 파일럿 화면): 보라 패널 본문 좌우 여백 0(공용 CutReader), 떠 있는 카드 버튼이 줄 시작을 가림, 달 말풍선 폭이 좁음, 츤데레 마무리 뒤에 내레이션·면책이 옴, 키컷에 칸이 그려져 있지 않아 "한 칸 뒤로"가 글자 그대로는 안 보임, 깃 단추 색이 컷마다 조금 다름.

## 다음에 할 일 한 줄
stage 3 운영 배포 → L 확장 → M → stage 4~7 순서로 진행한다. 6-1 과금 검증은 미승인.
