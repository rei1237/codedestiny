---
status: done
updated: 2026-12-21
next: 없음 — 운영 배포는 사용자 승인 때만
---

# 웹툰 썸네일 후속 3건 (2026-12-21)

이전 작업: docs/handoff/basic-fortune-webtoon-polish-2026-12-20.md (done). 그 세션이 남긴 범위 밖 3건.

## 첫 행동
1. `git fetch origin` 후 루트 체크아웃 상태 확인. 루트에 다른 세션 미커밋이 있으면 `scripts/create-safe-worktree.ps1` 로 워크트리를 만들고 `git push origin HEAD:main` 으로 올린다.
2. 아래 "단계" 1번부터.

## 승인 상태
- 2026-12-21 사용자: "남은 사항도 진행해주는데 토큰아껴야하니까 아껴서 진행할수있도록 새세션에 인수인계 후 진행하도록해줘" → 3건 모두 진행 승인. 다시 묻지 않는다.
- 운영 배포는 이 요청에 명시되지 않았다. 끝나면 운영 배포 여부만 한 번 묻는다(옆 세션 커밋 범위 확인 포함).

## 토큰 절약 규칙 (사용자 요청)
- 위치 조회는 code-locator, 스크린샷 판정은 visual-checker. 메인 세션에서 이미지·큰 파일 읽지 않는다.
- 새 그림 생성은 최후 수단. 기존 자산(shelf-art-320/640, service-introductions 원본) 재사용 우선.
- check:fast 1회, 실패 때만 관련 테스트 재실행.

## 지금 상태
- 홈(/ggulggul/) 서가는 대표 4종(new-year·love-secret·heukwol·life-book)만 `shelf-art-{320,640}.webp`(3:2, 640×427) 사용. 생성기: lib/marketing/home-story-library.mjs:13 (`featured.includes(id)` 분기). 나머지는 옛 `shelf.webp`(320×400, 셀채색 웹툰체).
- 캐시: 같은 경로 덮어쓰기는 CF 엣지가 7일+SWR 30일 옛 파일을 준다. 새 파일명이나 `?v=` 를 쓴다. 정적 셸은 sync:public 이 `?v=build-<해시>` 로 다시 찍는다.
- 운영 반영 확인된 마지막 상태: 숙요 9장 다시 그림(basicEpisodeArtRevision='20261221a'), 홈 카드 줄 CSS(styles/home-funnel.css 정본, public 은 미러).

## 함정
- styles/home-funnel.css 가 정본, public/styles·index.html 은 `npm run sync:public` 미러. 미러 직접 수정 금지.
- 재생성 순서: `node scripts/design/build-home-funnel.mjs` → `npm run sync:public` → `npm run sitemap:generate`.
- 서가 항목을 빼면 consultation-webtoon-entry.test 가 실패한다(13 상담 서가 입구 필수). 빼지 말고 그림·이름만 바꾼다.
- 이미지 생성은 codex-image(`D:/CodeDestiny-Build/webtoon-v2-gen/lib.sh`, WebP 변환 `towebp.cjs`). 메모리 codex-image-pitfalls 참고.

## 단계
- [x] 1. 상담 페이지 서가를 반실사 화풍으로
  - app/consultations/ConsultationHub.tsx:122 흑월 카드 img `heukwol/shelf.webp`(320×400) → shelf-art 사용 검토(상자 비율 확인 필요).
  - app/consultations/StoryDiscovery.tsx:16 `${directory}/shelf.webp` srcSet — 대표 4종은 shelf-art 로.
  - lib/cms/live-pages.mjs:1121 CMS 기본값도 같은 경로로 맞춘다.
  - apps/toss: 소스에 shelf.webp 직접 참조는 없음(grep 실측). 패키징 스크립트가 복사하는지 code-locator 로 확인 후 해당 시에만 수정.
  - 검증: 상담 페이지 360/1280 캡처 → visual-checker.
- [x] 2. 사주·자미두수 썸네일 식별성 (public/images/story-comics/basic-saju|basic-ziwei/cover-{320,640}.webp)
  - 상징 사물(사주=만세력 표·천간지지 기둥, 자미=별 배치 명반)이 한눈에 보이도록 기존 에피소드 컷(public/images/master-episodes/basic-*/) 중 크롭 후보부터 visual-checker 로 고른다. 없을 때만 재생성.
  - 교체 시 live-pages.mjs cover base `?v=` 갱신.
- [x] 3. 모바일 썸네일 제목 대비
  - styles/home-funnel.css `.gk-home-stories` 카드 제목. 그림 위 글자면 하단 그라데이션 또는 제목을 그림 밖으로. 360px 대비 4.5:1 이상(sharp 픽셀 측정, 메모리 perf-and-visual-measurement-pitfalls).
- [x] 4. check:fast → 커밋(항목별) → check:pre-push → push → CI 1회 확인 → 운영 배포 여부 질문
- [x] 5. 이 문서 status: done, 워크트리 배수, 임시 파일 삭제

## 결과 (2026-12-21)
- 1: 48bf24777f — 대표 6종은 service-introductions 반실사 그림, 흑월은 shelf-art-640. CMS 기본값도 같은 경로. StoryDiscovery.tsx 는 import 하는 곳이 없어 고치지 않았다. apps/toss 는 shelf.webp 참조가 없어 변경 없음.
- 2: 1eaa0d4ece — 사주는 여덟 글자 판(庚辰 庚午 丙寅 甲子)을 넣은 새 그림, 자미두수는 기존 3컷 크롭. 교체한 것은 story-comics 표지라 live-pages 의 master-episodes 표지 ?v= 는 그대로 두었다.
- 3: c66ffe7377 — 대비가 낮은 곳은 home-funnel.css 가 아니라 home-finder.css 책장이었다. PC 책장 제목 최소 대비 2.45 → 5.24, 모바일(620px 이하)은 제목을 그림 아래로 내렸다(변경 전 최소 1.27).
- 남은 관찰(범위 밖): 흑월 허브 카드만 옛 타로 구조라 빈 공간이 있음, 허브의 "30,000원궁합판" 붙어 보임, 책장의 점성술·운명의 업·초융합 그림은 얼굴 위쪽이 잘린 구도.
