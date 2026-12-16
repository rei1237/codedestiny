---
status: in-progress
updated: 2026-12-16
next: "4 사용자 결정 2건, 5 휴대폰 확인 (2·3단계 완료, 1단계는 상담 개편 세션 소유)"
---

# 화면 리디자인 잔여 마무리 (2026-12-16)

## 첫 행동

1. 공유 체크아웃 `d:\Development\code-destiny`는 낡았고 다른 세션의 미커밋 파일이 있다. 수정·pull·reset·stash·checkout 하지 않는다. `git fetch origin`만 한다.
2. `git log 56ad88b784..origin/main`과 최신 main의 PR CI 결과를 본다. 아래 1단계가 이미 고쳐졌으면 체크하고 2단계로 간다.
3. `scripts/create-safe-worktree.ps1 -Slug redesign-leftovers-2`로 새 워크트리를 만들어 작업한다.

## 지금 상태

- 리디자인 2~6단계는 모두 구현했고 `f08fd01cd3`으로 운영에 배포했다. 이후 다른 세션이 `4d0129891a`까지 배포했다(2026-12-15T17:24Z, 성공).
- 잔여 결함 1차 묶음은 main에 push했고 **운영에는 아직 없다**: `1edf6fbb6b`(자정 flake) · `baa387ac25`(가격 문서) · `fd4b267502`(꿀꿀) · `2c980093b9`(영냥이) · `e2dd14d953`(상담 시작 화면) · `8632388a06`(아바타·후기·쿠키) · `56ad88b784`(sitemap).
- 🔴 main PR CI가 빨갛다: run 49726976797(`935a70f2b1`)과 49728567402(`56ad88b784`), 같은 오류. 직전 `8d33ff2403`은 녹색이다.
- 1차 묶음의 `check:fast -- --base=8d33ff2403`은 통과했다. `935a70f2b1` 위로 rebase한 뒤에는 `check:pre-push`만 다시 돌렸다.
- 워크트리는 남기지 않았다. 이력 상세는 로컬 `.claude/state/5963d09d.md`.

## 승인 상태

- 2026-12-16 사용자: "휴대폰 확인은 나중에 할테니 일단 남은 작업 마무리해" → 아래 1·2단계 수정과 main push까지.
- 2026-12-16 사용자: "다시 재개해주는데 너무 대화가 길어지면 앞으로 끊고 인수인계해서 새 세션에서 진행할 수 있도록해주고 이 작업도 그렇게 해"
- **운영 배포는 승인되지 않았다.** 2026-12-15의 배포 승인은 `f08fd01cd3` 배포로 쓰였다.
- 결제수단 선택창(동결 3벌) 디자인은 승인되지 않았다. 손대려면 별도 RED 승인이 필요하다.
- 히어로 그림 무작위(꽃돼지/연이)와 쿠키 카드 문구는 사용자가 유지로 정했다.

## 작업 규칙과 함정

- 상담 말투 개편(`docs/handoff/consultation-voice-overhaul-2026-12-15.md`)은 다른 세션 소유다. 2026-12-16 기준 다음이 "대표 3종"이라 연애 비책·신년운세·인생의 책 화면이 겹칠 수 있다. 상담 본문·프롬프트·worker 생성 코드는 건드리지 않고 스타일만 고친다. 시작 전에 그 문서의 `next`를 다시 본다.
- 과금 LLM 실호출·실결제·운영 DB 쓰기 금지.
- 커밋 뒤의 기본 `check:fast`는 "변경 없음"으로 끝난다. `npm run check:fast -- --base=<작업 시작 SHA>`로 돌린다.
- 루트 `typecheck`는 토스 앱의 더 엄격한 타입 검사를 대신하지 못한다. `apps/toss`가 가져다 쓰는 `app/**`를 고치면 토스 빌드까지 확인한다.
- 문서 전용 커밋의 PR CI 녹색(약 37초, 코드 잡 skipped)은 코드 검증이 아니다.
- `index.html`·템플릿·스타일을 고치면 `npm run sync:public`, app 편집 뒤 원장이 어긋나면 `npm run sitemap:generate`.
- 화면 캡처는 playwright `channel:'msedge'`. 판정은 visual-checker에 맡긴다.

## 설계

- 남은 항목은 모두 국소 스타일 수정이다. 디자인 정본은 `docs/context/design-canon.md`, 승인 시안은 `docs/design/redesign-2026-12/README.md`.
- 네오·윤달 화면 색은 기존 토큰 `--cd-neo-moon-*`·`--cd-yun-moon-*`를 쓴다. 새 색을 만들지 않는다.
- 글자는 12px 이상, 주아는 400만, 본문 대비는 4.5:1 이상이다.

## 단계

- [ ] **1 main PR CI 복구 — 확인만 한다.** 상담 개편의 새 세션이 고친다(`docs/handoff/consultation-voice-resume-2026-12-16.md` 1단계, 2026-12-16 그 세션이 알려 옴). 여기서는 고치지 않는다. 기다리지 말고 2단계를 진행하되, push 전에 origin/main에 수정이 들어왔는지 본다.
  - 실패 위치: Critical checks → `Verify Toss miniapp and offline platform contracts` → `code-destiny-toss` 빌드의 `tsc --noEmit`.
  - 오류: TS7053(문자열로 간지 표를 인덱싱). `app/destiny-compass/_engine/sajuReading.ts` 115·116·142·143·163·178·179·215·217·219행, `app/destiny-compass/_lib/compass-consult.ts` 67행.
  - 원인 커밋은 다른 세션의 `935a70f2b1`이다. 소유 세션이 고친다.
  - 완료 기준: 토스 빌드의 타입 검사 통과, push 후 PR CI 녹색.
- [x] **2 화면 잔여 결함** (1차 묶음에서 발견. 항목마다 재현부터 한다)
  - [x] `/ggulggul/` 1440 푸터 사업자 정보 대비 2.2~3.3:1
  - [x] 떠 있는 카드 아이콘 버튼이 하단 바 가격 앞글자와 `/` 푸터 일부를 가림(어떤 요소인지 미확인)
  - [x] 신년운세: 결과 영역 10~11px 글자, 생년월일 칸 정렬, 360에서 "YYYY-MM-DD" 잘림
  - [x] 연애 비책·인생의 책: 가치 카드 번호 11px, 제목 굵기 600~700
  - [x] 인생의 책 390 첫 화면에 가격이 안 보임
  - [x] 상담 화면 공용 헤더가 마스터별 색이 아닌 자주색(공유 헤더라 영향 범위부터 확인)
  - [x] `docs/context/yeongnyangi-question-consultation.md:39` 오마카세 60,000원 → 코드 정본 70,000원
- [x] **3 미검증 보완:** 신년운세 결과 화면 새 색, 후기 데이터가 있는 후기 카드(mock), 스페인어 도크 폭
- [ ] **4 사용자 결정 후:** `/ggulggul/` 데스크톱 첫 방문 안내 자동 열림(`js/core/first-visit-guide.mjs:135`, 테스트가 고정), 영냥이 1440 고정 도크가 스크롤 중 본문 일부를 가리는 것(72→52px로만 낮춤)
- [ ] **5 사용자 몫:** 실제 휴대폰 확인, 이후 운영 배포 요청

## 2차 묶음 결과 (2026-12-16)

- 커밋: `f989f55ab3` 오마카세 가격 문서 · `5664dc74af` 푸터 대비(최저 5.6:1) · `6aa1de9aa4` 상담 시작 화면(390 가격 첫 화면, 네오·윤달 내비 색, 12px, 제목 400) · `fe89336ac7` 신년운세 CSS 복구 · `72c2b71a77` 사주 표·읽기 도크 12px · `25c36ebaa2` 스페인어 탭 "Cómics" · `7cce49b4d9` 분기 카드 줄바꿈, 그리고 sitemap 커밋.
- 🔴 **배포 전 회귀였던 것:** `e2dd14d953`의 `radial-gradient` 닫는 괄호 누락으로 신년운세의 뒤쪽 CSS가 모두 무시됐다. 휴대폰 한 열 규칙이 사라져 유료 결과 패널 폭이 34px이었다. 운영(`4d0129891a`)은 정상이다. **`fe89336ac7` 없이 main을 운영에 배포하지 않는다.** 날짜 칸 정렬과 잘림도 원인이 같았다. 회귀 테스트는 `__tests__/ui/new-year-saved-result-load.test.mjs`.
- 떠 있는 버튼은 개발 전용 `DevPaymentTester`다(운영 빌드에서 제외). 고치지 않았다.
- 후기 카드(mock 12건)는 정상이다. 영냥이 안내 화면에서는 후기 블록이 나오지 않아 확인하지 못했다.
- 검사: `check:fast -- --base=ae4b2deb0b` 통과(540 스위트). 마지막 `7cce49b4d9`는 화면으로 다시 확인하지 않았다.
- 1단계용 패치(두 소비 파일의 표 키 타입만 넓힘, 토스 전체 빌드 통과): 로컬 `D:\Development\Temp\claude\s\169474494029\scratchpad\compass-ts7053.patch`(지워질 수 있음).

## 1차 묶음 결과

- 재현되지 않아 고치지 않음: `/` 카드 클릭 뒤 검은 띠, `/` 푸터 11px, 상담 시작 화면 360 가격 줄.
- `/ggulggul/` 12px 미만 38→0, 무한 애니메이션 7→0(한국어). 외국어 하단 도크 라벨은 폭 때문에 9.5~11px로 남겼다.
- 영냥이 안내 모달은 버튼으로만 열린다. 360 쿠키 카드는 약 195→170px.
- 캡처(로컬, 지워질 수 있음): `D:\Development\Temp\claude\s\172005491547\scratchpad\redesign-leftovers-20261216\`
