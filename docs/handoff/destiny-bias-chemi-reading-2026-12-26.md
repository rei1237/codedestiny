---
status: done
updated: 2026-12-26
next: 없음 — 토스 반영은 새 AIT 콘솔 출시(별도 승인) 때 함께 나간다
---

# 최애 운명 궁합 풀이(5단계) — 화면 검수 인수인계

## 첫 행동

1. `git fetch origin main` 후 `git log origin/main --oneline -5` 로 `f0e5c8e740`(기능)·`48c5352911`(사이트맵 원장)이 들어 있는지 확인한다.
2. 루트 체크아웃(`d:\Development\code-destiny`)은 origin/main 보다 약 1,745 커밋 뒤처져 있고 다른 세션의 미커밋 변경이 있다. **루트에서 pull·reset·stash·checkout 을 하지 않는다.** 워크트리를 D 드라이브에 만든다.
   `powershell -File scripts/create-safe-worktree.ps1` (경로는 `D:\Development\codedestiny-worktrees\...` 아래)
3. 워크트리에서 `npm run dev` → `/saju/destiny-bias/` 에서 생일·최애를 골라 결과까지 간 뒤 아래 "단계"의 검수 항목을 본다.

## 지금 상태

- 브랜치: main. origin/main 최신 `70a725a96a`(2026-12-26 확인, PR CI success).
- 내 커밋: `f0e5c8e740` feat(기능) · `880eac26ff`(origin/main 병합) · `48c5352911` chore(sitemap). 모두 origin/main 에 push 됨.
- 워크트리: 없음(`wt/bias-chemi-empathy-20261225-224140` 배수 완료). 임시 파일 없음.
- 멈춘 작업: **실제 라우트 화면 검수.** 지난 세션은 워크트리(C:)와 node_modules 정션(D:)의 드라이브가 달라 dev 서버가 500 이었고, 두 섹션만 esbuild 로 묶은 임시 페이지에서 390/320/1280 을 확인했다. 그 뒤에 넣은 수정(keep-all 줄바꿈, "내 쪽이라서", 오행 동률 표기, details 터치 높이)은 화면으로 다시 보지 않았다.
- 루트 체크아웃의 미커밋 변경(다른 세션 소유, 건드리지 않음): `app/mini-games/page.tsx`, `index.html`, `lib/marketing/yehwa-home.mjs`, `public/ggulggul/index.html`, `public/i18n/ko.json` 과 미추적 파일들.
- CI: `48c5352911` 의 PR CI 는 failure 였다. 원인은 토스 테스트 `test/native-result-entry.test.mjs:24`("Toss result discovery exposes only a verified response…")이며 직전 커밋 `6dc9f7afe5` 부터 빨갰다. 이 작업과 무관하고 `7b6f7fc1d4`·`70a725a96a` 에서 고쳐져 최신 main 은 success.
- `48c5352911` SHA 에서 "Release Cloudflare Pages and Worker" 워크플로가 success 로 돌았다. 이 작업 세션이 실행한 것이 아니며 모드(스테이징/운영)는 확인하지 않았다.

## 승인 상태

- 2026-12-25 사용자 요청 원문: "최애 운명 기능의 정적으로 생성되는 궁합 결과가 공감이 잘안되는데 궁합보는 방식을 통해서 정확히 어떤 궁합인지 더 공감이 가고 재밌는 요소와 실제 궁합 포인트를 넣어서 봐주도록 개선해줘" → 구현·push 완료. 이 범위 안의 문구·CSS 손질은 다시 묻지 않는다.
- 2026-12-26 사용자 요청 원문: "다음 단계는 인수인계해서 진행할 수 있도록 명령어 만들어줘" → 이 문서.
- **운영 배포는 승인받지 않았다.** 사용자가 "운영 배포"를 명시적으로 요청할 때만 `gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production`.
- 토스 앱에 새 풀이를 넣는 일은 범위 밖이다. 사용자 결정이 필요하다.

## 작업 규칙과 함정

- 워크트리는 **D 드라이브**에 만든다. C 드라이브 워크트리 + D 드라이브 node_modules 정션이면 `npm run dev` 가 `Can't resolve './D:/Development/code-destiny/node_modules/next/dist/client/app-next-dev.js'` 로 500 이다(`NODE_PRESERVE_SYMLINKS=1` 도 실패). D 여유는 2026-12-26 기준 약 23G.
- `app/**` 를 고치면 `verify:sitemap-drift` 가 깨진다 → `npm run sitemap:generate` 후 `config/sitemap-lastmod.json` 을 같은 push 에 넣는다.
- 카피 문장은 성인·미성년 공용이다. 연애 어휘(연애·사랑·설렘·심쿵·데이트·커플·로맨스·썸·키스·스킨십·고백·애인·연인·달달·밀당)와 단언어("사생활은"·"실제로"·"확실히"·"반드시"·"분명히"·"틀림없")를 쓰지 않는다. `__tests__/worker/idol-chemi-copy.test.js` 가 막는다.
- `[최애]` 토큰의 조사 교정은 가/는/를/와/랑만 된다. "[최애]예요/라서" 대신 "[최애] 쪽이에요/쪽이라서"로 쓴다.
- 천간 짝 표는 `pairCopy`(양방향 조회)로 읽는다. 키를 `sort()` 로 만들면 한글 정렬이 표 키와 어긋나 undefined 가 난다.
- 결과·카피 어디에도 생년월일을 싣지 않는다.
- 스크린샷 판정은 visual-checker 에 맡긴다. dev 서버 등 직접 띄운 프로세스만 PID 로 종료한다(이름·포트 기반 종료 금지).
- 과금 LLM 호출은 없다(전부 결정론 카피).
- 검증: 카피만 바꾸면 `node scripts/run-mock-tests.mjs`(jest 러너)로 `idol-chemi-copy`·`idol-chemi-engine`, `node --test __tests__/ui/stored-bias-shape.test.mjs`, 마지막에 `npm run check:fast` 1회 → 커밋 → `npm run check:pre-push` → push.

## 설계

- `lib/idol-chemi/copy/reading.js` `buildReading(result, fillName)` → `copy.reading`:
  요약(찰떡/스파크/무난 집계 + 결론 6종) → 5단계(일간 물상 · 일지 · 띠 · 오행 보완 · 십신, 단계마다 판정·헤드라인·본문·"어떻게 봤나요?" 근거) → "둘이 만난다면 · 상상 역할표" 3줄.
- `lib/idol-chemi/copy/index.js`: `COPY_VERSION` `chemi-copy-2.1.0`, 반환에 `reading` 추가(`points` 유지).
- `lib/idol-chemi/types.d.ts`: `ChemiReading*` 타입, `ChemiCopy.reading?`(옛 저장 기록에는 없음).
- `app/saju/destiny-bias/components/chemi/ChemiSections.tsx`: `usableReading()` 가 통과하면 `#dbk-reading-title` 풀이 + `#dbk-roles-title` 역할표, 아니면 기존 `#dbk-points-title` 케미 포인트 3개.
- `app/saju/destiny-bias/destiny-bias.module.css`: `.readingSummary*`·`.readingStep*`·`.readingMark*`·`.readingHow`·`.role*`.
- 공유 스냅샷(`worker/lib/destiny-bias-share.js`)은 reading 을 저장하지 않는다 → 공유 동작 영향 없음.
- SEO: 결과는 클라이언트 계산이라 공개 HTML·title·description·canonical 영향 없음. 사이트맵 원장 서명 1건만 갱신.

## 단계

- [x] reading.js·연결·타입·UI·CSS·테스트
- [x] 스윕 1,026건(금지어·undefined 0), jest 29/29, node --test 59/59, check:fast·check:pre-push exit 0
- [x] origin/main push, 워크트리 배수
- [x] `48c5352911` PR CI 실패 원인 확정(토스 테스트, 이 작업과 무관, 최신 main success)
- [x] 실제 `/saju/destiny-bias/` 결과 화면 390px 검수
  - 웹폰트·실제 배경 위에서 요약 박스·판정 칩(찰떡 파랑/스파크 분홍/무난)의 대비
  - 한글이 단어 중간에서 끊기지 않는지(keep-all), 긴 이름·긴 근거 줄의 가로 넘침
  - "어떻게 봤나요?" 펼침/접힘과 터치 높이
  - 풀이 → 역할표 → 상상 장면 사이 간격, 하단 고정 버튼과의 겹침
  - 콘솔 오류·hydration 경고 없음
  - 320px, 1280px 한 번씩
  - 옛 저장 기록(reading 없음)을 열면 케미 포인트 3개로 폴백되는지
- [x] 검수에서 나온 작은 문구·CSS 결함은 바로 고쳐 커밋·push(위 검증 순서)
- [x] 토스 앱에도 5단계 풀이 표시(2026-12-26 사용자 요청) — `ae87a2477e`, `apps/toss/src/BiasChemiReading.tsx`. 토스 사용자에게는 새 AIT 업로드·검토·출시 뒤에 보인다
- [ ] (사용자 요청 시) 운영 배포
- [x] 끝나면 이 문서를 `status: done` 으로 닫고 워크트리를 배수한다

## 검수 결과 (2026-12-26)

- 390·320·1280px 와 옛 기록 폴백(케미 포인트 3개)을 mock 데이터로 확인했다. 가로 넘침 0, 본문 넘침 0, 펼침 5개 정상, 앱 콘솔 오류 없음(mock 이 막은 외부 요청 제외).
- `773945280e` 포토카드 실루엣 4장 복원. `5fbc4aca57` 이 `idolSoloSrc()` 가 조립하는 파일명을 미사용으로 보고 지워 운영에서도 404 였다. 운영에는 배포 전까지 404 가 남는다.
- `36bfd04a39` 단어 중간 줄바꿈 방지 범위 확대, "어떻게 봤나요?" 44px, 무난 칩 테두리, "글자가 나라서" 문구 교체.
- `345357a196` 스파크 칩 대비 3.2:1 → 6.2:1(렌더 픽셀), 편관 문장 조사 교체.
- 고치지 않고 남긴 관찰: 왼쪽 아래 공통 플로팅 버튼이 모바일 본문 첫 글자를 가린다(전역 요소, 범위 밖). 320px 에서 인용부호 뒤 조사가 다음 줄로 넘어가는 곳이 있다.
