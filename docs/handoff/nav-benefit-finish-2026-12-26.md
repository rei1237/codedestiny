---
status: done
updated: 2026-12-28
next: "없음 — 내비·혜택 블록 모두 main 274b457d80 로 전달, 2026-12-28 운영 3a76be813e 에 반영·실측 완료"
---

# 하단 내비 통일 + 상세 화면 혜택 그림 블록 마무리 (인수인계)

이전 세션(3a81e397, Fable)에서 구현 에이전트 둘이 사용 한도로 멈췄고, 사용자가 남은 작업을 새 세션(Opus)에서 하기로 했다(2026-12-26). 상세 경과는 세션 상태 파일 `d:\Development\code-destiny\.claude\state\3a81e397.md` 끝부분과 `docs/handoff/master-completion-2026-12.md`.

## 첫 행동

1. 루트 CLAUDE.md, `docs/context/design-canon.md` 를 읽는다.
2. 루트 체크아웃(`d:\Development\code-destiny`)은 건드리지 않는다 — 로컬 main 이 origin/main 보다 1700커밋 넘게 뒤처졌고 미커밋 5파일·미추적 파일은 다른 세션 소유다. 작업은 아래 두 워크트리에서만 한다(Bash 는 명령마다 `cd`).
3. 두 워크트리에서 `git status`, `git log --oneline -4` 로 아래 "지금 상태"와 맞는지 확인한다.

## 지금 상태

| 워크트리 | 브랜치 | 커밋(전부 미push) |
|---|---|---|
| `D:\Development\codedestiny-worktrees\rest2-20261225-222144` | `wt/rest2-20261225-222144` (base 6251e2c41d = 현재 운영 SHA) | `f3a6526683` CLS 수정(검증 완료) · `9c541a50e1` 사이트맵 · 이 문서 커밋 · **WIP: 내비(미검증)** |
| `D:\Development\codedestiny-worktrees\benefit-20261225-232247` | `wt/benefit-20261225-232247` (base 2f9d7b38b3) | **WIP: 혜택 블록(미검증)** |

- WIP 커밋은 복구 지점일 뿐 검증되지 않았다. 내가 diff 를 읽지 못했다. 미push 이므로 `git reset --soft HEAD~1` 로 풀어 검증 뒤 뜻 있는 커밋으로 다시 나눠도 된다(사이트맵은 별도 커밋).
- 에이전트가 띄운 dev 서버(3497, 3498)는 종료됨. 두 워크트리의 `.next` 는 삭제함.
- origin/main 은 운영 SHA `6251e2c41d` 이후 다른 세션 커밋이 10건 이상 올라와 있다(홈 30초 소개 영상, destiny-bias 궁합, toss 테스트, 후기 문구 등). 내 것이 아니다.
- 스크래치: `D:\Development\Temp\claude\s\115908720109\scratchpad\` — `nav\`(진단 캡처), `nav2\`(내비 전후 캡처·로그), `benefit\`(혜택 전후 캡처 12종, `before-report.json`·`after-360-report.json`, `shot.mjs`), `ref\`(참고 사이트 캡처), `shots8~11\`, `cards\`, `vc\`. 재부팅 시 사라질 수 있다.

## 사용자 요청 원문과 승인 상태

- 2026-12-25: "추천안으로 끝까지 진행해 그리고 웹에서 네비바가 이런식으로 나오는데 https://www.saju-tok.com/playground 이 사이트가 차라리 UI/UX가 직관적으로 잘되어있으니까 참조해서 내 서비스 전반에 깔끔하고 이용하기 쉽게 기존 쓰레기 코드 참조하지말고 새롭게 최신 상태 기준으로 기획해서 사용자들이 이용하기 쉽게 개선해서 운영에 반영해줘 앱도 이렇게 나와야해" (스크린샷: 하단 내비 가운데 "질문하기" 위에 어두운 상자가 겹침)
- 2026-12-25: "특히 상세 페이지의 매력을 소개하는 뭘 제공하고 어떻게 제공하는가? 이런 부분에서 참조를 많이해서 누구나 이용하기 쉽고 알기 쉽게 전체 서비스를 만들어줘"
- 2026-12-25: "…혜택에 대한 설명이 매우 부족해 글보다도 직관적인 삽화나 이미지를 넣어서 쉽고 신비롭게 설명되어야하고 이미지 생성이 현재 안되므로 기존 이미지 중 가장 잘맞는것을 통해서 깔끔하게 좀 만들어서 서비스에 적용해줘"
- 2026-12-26: "추천안으로 끝까지 진행해주는데 남은 작업은 오퍼스로 하고 싶으니까 인수인계 명령어 작성해줘"
- 승인된 것: 추천안으로 묻지 않고 끝까지 구현, main 전달, **운영 반영**("운영에 반영해줘"). 다시 묻지 않는다.
- 단, 운영 dispatch 직전에는 운영 SHA(`6251e2c41d`)..origin/main 을 나열하고 **다른 세션 커밋이 함께 실리는 것을 사용자에게 확인받는다**(메모리 `promotion-scope-reask-after-approval`, `production-deploy-immediate`). 이전 세션이 사용자에게 그렇게 하겠다고 이미 알렸다.
- 승인 안 된 것: 과금 LLM 실호출, Higgsfield 등 유료 생성, 새 그림 생성(사용자가 코덱스에 맡김, 한도 2026-12-27 06:55 까지).

## 설계 (결정 완료 — 다시 정하지 않는다)

### 1. 하단 내비 (RED: 공유 동작. 되돌리기 = 해당 커밋 revert)
- 원인(운영 실측): 어두운 상자는 접기 손잡이(`#cdMobileBottomNavToggle` / `.cd-mnav__handle`). 769px 이상 + 한국어에서 (a) 밝은 토큰 덮어쓰기가 모바일 미디어쿼리 안에만 있어 `--cd-nav-bg:#2e1425` 로 칠해지고 (b) 정적 셸은 `min-height:44px` 가 이겨 아이콘과 22px 겹친다.
- 결정: 한국어 5탭은 **손잡이 없는 평평한 띠**로 통일, 저장된 접힘 상태(`cd.mnavCollapsed.v1`)는 한국어에서 무시, 현재 화면 탭 활성 표시(`aria-current`), 다국어 4탭과 접기는 그대로.
- 대상: `app/components/MobileBottomNav.tsx`, `app/components/ExploreNav.module.css`, `index.html`(+ `npm run -s sync:public` 미러 7개), `__tests__/ui/mobile-bottom-nav-dock.static.test.js`.
- 앱(Capacitor)은 dist 를 그대로 실으므로 웹과 같다. apps/toss 는 하단 탭바가 없다.
- 남은 검증: 한국어에서 하단 고정 요소(고정 CTA·떠 있는 버튼)와 겹침, 영어 접기·펼치기 동작, 360·768·1280 캡처 판정(visual-checker), 에이전트가 "실패 스크립트 2건"이라 한 것이 변경 전 HEAD 에서도 실패하는지 재현(어느 스크립트인지는 `nav2\*.log` 와 아래 검사 목록을 돌려 확인).
- 관련 검사: `node --test __tests__/ui/explore-nav.test.mjs`, jest `mobile-bottom-nav-dock.static.test.js`·`mobile-bottom-nav-geometry.static.test.js`(run-mock-tests 러너), `node scripts/verify-mobile-bottom-nav-sync.mjs`, `verify-mobile-bottom-nav-clearance.mjs`, `verify-locale-text-fit.mjs`, `verify-shell-overlay-nav-coverage.mjs`, `verify-world-search.mjs`, `npm run -s verify:payment-freeze`(index.html 의 동결 함수 3개 `_cdChooseServicePaymentMode`·`_cdRunDirectKrwCheckout`·`_cdOpenPaidServiceGate` 미접촉 확인).
- diff 에서 직접 볼 것: 새 hex 없음, 다국어 4탭 불변, 결제 함수 미접촉, 미러가 sync 결과와 일치.

### 2. 상세 화면 혜택 그림 블록 (GREEN~일반)
- 대상: flow-v2 상품 12종 상세 `app/consultations/[slug]/_flow-v2/FlowV2ProductScreen.tsx`(CRLF 유지)의 "이 상담에서 받는 것 / 이렇게 진행돼요" 블록. 화면 순서는 바꾸지 않는다.
- 내용: (1) "받는 것" 그림 카드 3~5장(카드 = 결과물 하나: 소품 그림 + 제목 + 한 줄) (2) 입력 → 풀이 → 결과 3단계 그림 도식(기존 사실 줄·PassPaymentTutorial 유지) (3) 맞는 `public/assets/result-samples/` 그림이 있으면 "예시 화면" 고지와 함께.
- WIP 에 든 것: `benefit-guide.mjs`(새 데이터 모듈), `flow-v2.module.css`, `i18n/authored/catalog-03.json` + 12개 로케일 `public/i18n/*/catalog.json`.
- 검수 기준: 문구는 실제 결과물만(보장·수치 날조·"1위" 류·의료/투자/합격 단정 금지, 보관 기간 숫자 약속 금지), 그림은 상품 진행자와 맞거나 사물만 있는 것(흑월 주인공·아기 사자 금지, 한 상품 안 중복 금지), 색은 `--fv-*`·`--cd-*` 토큰만, 이모지 없음, 360 가로 스크롤 없음, CLS 악화 없음, 영냥이 기록은 `/yeongnyangi/library/`·꿀꿀운세는 `/records/` 구분.
- 아직 안 된 것으로 보이는 것(확인 필요): 테스트 추가, tsc·eslint·i18n:check·verify:i18n-no-hardcoded-korean·verify:paid-gate-ui·verify:payment-freeze·`node scripts/build-screen-inventory.mjs --check`·사이트맵, visual-checker 판정, 문구 근거표.
- `flow-v2.module.css` 는 rest2 의 `f3a6526683`(대체 글꼴 셀렉터 확대)과 같은 파일이다 — 머지 때 겹침 확인.

## 단계

- [ ] rest2: 내비 WIP diff 검수 → 남은 검증 → 확정 커밋(+사이트맵 별도 커밋)
- [ ] benefit: 혜택 WIP diff 검수 → 12종 360·1280 화면 확인 → 검증 명령 → 확정 커밋(+사이트맵)
- [ ] benefit 브랜치를 rest2 로 머지(충돌이 `config/sitemap-lastmod.json` 뿐이면 `git checkout --theirs` 후 재생성, 그 외면 멈춘다. `git add -u` 금지)
- [ ] `git fetch` → origin/main 머지 → `npm run -s sync:public` → `npm run -s sitemap:generate` → `npm run -s verify:sitemap-drift`
- [ ] `npm run check:fast -- --base=origin/main`(백그라운드, 8~10분) → `npm run -s check:pre-push`
- [ ] main CI 가 남의 커밋으로 빨갛지 않은지 1회 확인 → `git push origin HEAD:main`
- [ ] 운영 배포: 실리는 커밋 목록을 사용자에게 보여 주고 확인 → fetch·SHA 확인과 `gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production` 을 한 명령으로 → `gh run view <id> --json headSha` → release 결과와 운영 `/api/health` 1회
- [ ] 정리: 이 문서와 `master-completion-2026-12.md` 를 `status: done`, 루트에서 `npm run -s worktree:remove -- "<경로>"` 두 번, 스크래치 삭제, 최종 보고(무엇·왜·되돌리는 법, 실측, 캡처 절대 경로, 확인 못 한 것)

## 작업 규칙과 함정

- 스크린샷은 메인 세션에서 열지 않고 visual-checker 에 맡긴다. 위치 조회는 code-locator.
- push 뒤 CI 를 sleep 으로 폴링하지 않는다. 진단 명령에 dispatch 를 섞지 않는다. 승격 단계에 들어간 잡은 취소하지 않는다.
- `git log HEAD..origin/main` 출력은 앞뒤에 구분 줄을 echo 해서 읽는다(새 커밋을 놓친 적 있음).
- app/**·index.html 을 바꾸면 사이트맵 서명이 낡는다. origin/main 머지 뒤에는 sync:public·sitemap:generate 를 다시 돌린다.
- 프로세스는 PID 로만 종료한다(`taskkill /IM node.exe` 금지). dev 포트는 3497·3498 을 썼다.
- 범위 밖 발견(고치지 않음, 최종 보고에 적을 것): dev 에서 `/api/reviews/summary` 500, FortunePromoCopy 를 쓰는 다른 3화면(`app/yeongnyangi/1000-won-fortune/page.tsx`, `app/oracle/rune/page.tsx`, `app/components/free-feature/FreeFeatureDetail.tsx`)의 같은 밀림 구조(미측정), 360 에서 왼쪽 아래 떠 있는 버튼이 본문을 가림.
- 다음 단계 후보(이번 범위 아님): `/features/` 70종 팝업 혜택 그림, 홈 카드 혜택 한 줄, 정적 셸 5탭 정본 통합, 새 카드 그림 4장(`docs/prompts/2026-12-25-home-card-art.md`, 코덱스 담당).
