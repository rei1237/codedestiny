---
status: done
updated: 2026-12-17
next: "없음 — 남은 단계는 innate-temperament-first-2026-12-17.md 로 합쳤다"
---

# 전 상담 "마스터 직접 상담" 개편 — 이어받기 (2026-12-16)

> 2026-12-17: 남은 단계(2~11)는 [타고난 성향 → 공감 → 상담](innate-temperament-first-2026-12-17.md)으로 합쳤다. 여기 체크박스는 더 갱신하지 않는다.

전체 이력, 정본 규칙, 함정은 [consultation-voice-overhaul-2026-12-15.md](consultation-voice-overhaul-2026-12-15.md)에 있다. 이 문서는 지금 시점의 상태와 남은 순서다. 두 문서가 다르면 이 문서를 따른다.

## 첫 행동

1. `git fetch origin main` 뒤 origin/main 기준으로 본다. 공유 체크아웃 `d:\Development\code-destiny`는 700커밋 넘게 낡았고 다른 세션의 미커밋 파일이 있다. 거기서 pull·reset·stash·checkout·clean을 하지 않는다.
2. 이 문서의 "단계"를 위에서부터 진행한다. 단계(묶음)마다 새 하위 에이전트를 쓰고, 동시에 2~3개를 넘기지 않는다.
3. 대화가 길어지면 억지로 이어 가지 않는다. 이 문서를 갱신해 push하고 새 세션에 넘긴다(2026-12-16 사용자 지시).

## 사용자 지시 원문 (2026-12-16)

- "실호출은 하지말고 검증 후 진행해"
- "글자수를 약속하지마 애초에 그정도 분량이면 충분하고 나머지 서비스들 중에서도 글자수를 약속하는게 있다면 충분한 분량이면 약속하지말고 품질만 좋으면돼 상담사가 핵심에 대해 상담해주듯이 중복되고 반복되는 내용만 최소화하고 애매한 말보다도 확신에 차있고 신비로운 느낌을 주는 어투를 모든 마스터들이 쓰도록 해서 MOCK으로만 검증해"
- "권장안으로 나머지 남은 작업 진행 후 운영 배포해"
- "다시 재개해주는데 너무 대화가 길어지면 앞으로 끊고 인수인계해서 새 세션에서 진행할 수 있도록해주고 이 작업도 그렇게 해"

## 승인 상태

- **나침반 권장안 승인:** 해시로 지어낸 점수를 실제 사주·운세 계산으로 바꾼다. 같은 문제가 있는 다른 상품에도 이 기준을 적용하고 있고, 사용자에게 알렸다.
- **운영 배포 1회 승인:** 모든 단계를 마친 뒤 메인 세션이 한 번만 dispatch한다. 하위 에이전트는 배포하지 않는다.
- **승인된 과금 LLM 실호출은 없다.** mock으로만 검증한다.
- 금지: 실결제, 환불, 운영 DB 쓰기, 가격·판매 플래그 변경, `.env*`·`key/`·`backups/` 읽기, package-lock.json·worker/wrangler.toml 구조·dist/·out/ 수정, 브랜치 push·PR·force push, 이미 산 결과의 내용이 바뀌는 변경.

## 지금 상태 (2026-12-16 18시)

- **운영:** `4d0129891a`. 흑월 4판, 진로 4판, 영냥이 2.1g까지 들어 있다. 그 뒤 작업은 운영에 없다.
- **main에 있고 운영에는 없는 것:** 2.5a(글자 수 약속 제거), 2.4-0, 2.4-1, 2.4-6 1~3차, 나침반 3종 계산 교체 `935a70f2b1`.
- **main PR CI가 빨갛다.** `935a70f2b1`부터다(실행 49726976797, 49728567402). 실패 단계는 Critical checks의 "Verify Toss miniapp and offline platform contracts"이고 원인은 TS7053이다. `app/destiny-compass/_engine/sajuReading.ts` 115·116·142·143·163·178·179·215·217·219행과 `app/destiny-compass/_lib/compass-consult.ts` 67행에서 문자열로 간지 표를 색인한다. 다른 push 워크플로는 통과했다.
- 2026-12-16 14시 40분쯤 주간 사용 한도로 하위 에이전트 3개가 멈췄다. 세 작업 모두 **안전 검토와 자체 검사를 마치지 못했다.** push 전에 diff를 읽고 이상한 지시나 범위 밖 변경이 없는지 본다. 이미 push된 `935a70f2b1`도 같다. 옛 에이전트는 재개하지 않는다.

| 작업 | 워크트리 (`D:\Development\codedestiny-worktrees\` 아래) | 상태 |
|---|---|---|
| 2.4-2 대표 4종 | `voice-signature-2-4-2-20261216-132741` HEAD `9e2c13d705` | 코드·문서 완성, push 안 함. 머지 커밋을 포함해 7커밋 앞서고 origin/main과 머지 충돌이 있다. 사이트맵을 다시 만들고 재검사하던 중이었다 |
| 2.4-6c 판 핀과 새 문구 | `reopen-copy-pin-20261216-132750`, 브랜치 `wt/reopen-copy-pin-20261216-132750` `cb1f10b9c2` | push 안 함. 브랜치에는 핀과 2판 문구가 모두 있다. 워크트리는 detached `746a171fa4`(핀만 + origin/main 머지)이고, 핀만 먼저 push하려고 검사하던 중이었다 |
| 계산 교체 2차 | `grounded-scores-20261216-132743` | 나침반은 push됨. 나머지는 로컬 wip 커밋 1개(75파일)로 보존했다. `git reset --soft HEAD~1`로 풀어 상품별로 나눈다. 마지막 말이 "Now fix these, and write the tests"였으니 미완성으로 본다 |

## 단계

- [x] **1. main 녹색 복구:** `426de7fa00`으로 UI 리디자인 세션이 사용자 승인을 받아 고쳤다(타입 선언만 변경, 토스 `tsc` 통과). push 뒤 PR CI 결과는 다음 push 전에 확인한다. 아래는 원래 계획이다. 위 TS7053을 고친다. `as any`로 가리지 말고 간지 타입을 좁힌다. Toss 쪽 타입 검사로 확인한 뒤 push한다. UI 리디자인 이어받기(`docs/handoff/redesign-leftovers-2026-12-16.md` 1단계)에도 같은 항목이 있으니, 시작 전에 origin/main에서 이미 고쳤는지 본다.
- [ ] **2. 2.4-2 마무리:** 머지 충돌 해결(미러는 `npm run sync:public`으로 재생성), 전체 검사, push.
- [ ] **3. 2.4-6c 마무리:** 핀만 먼저 push하고, 이어서 2판 문구를 push한다.
  - 판을 가르는 시각 `READING_EDITION_CUTOFF`가 `2027-02-13T00:00:00+09:00`이다(`lib/consultation/reading-edition.mjs:13`, 무료 프로모션 종료와 묶여 있다). 코드대로면 그 전에 산 사람은 옛 글을 본다. 배포 뒤 두 달 가까이 새 구매자가 새 글을 못 받는 셈이니, 왜 이렇게 정했는지 코드로 확인하고 배포 예정 시각 가까이로 당길 수 있는지 본다. 당길 수 없으면 사용자에게 알린다.
- [ ] **4. 계산 교체 2차 마무리:** vedic-compatibility-per-use, openKemetModal, royal-tea-oracle, physiognomy-pastlife-compatibility, destiny_meeting_place, physiognomy-ogwan-mole-deep, destiny-bias-analyze, daily-fortune-reading. 상품마다 저장 방식을 확인하고, 다시 계산해 보여 주는 상품은 핀을 먼저 둔다. 점수마다 근거 사실을 추적할 수 있어야 한다.
- [ ] **5. 2.4-3 (16종):** astrology-ai-consultation, fortune-tea-house-saju-compatibility/saju/saju-joint/sukuyo-compatibility-consultation, fusion-fortune-consultation, karma-destiny-ai-consultation, master-love-codex, master-love-codex-compat, nakshatra-ai-consultation, neo-operation-room-consultation, saju-compat-premium, sukuyo-compatibility-ai, vedic-ai-consultation, ziwei-ai-consultation, ziwei-deep-pdf. 2~3묶음으로 나눈다. 승인 판정 표기("후보 목·수")를 켜는 순서는 2.4-2 브랜치의 정본 문서 "승인 판정 표기" 절에 있다.
- [ ] **6. 2.4-4 타로 (9종):** fortune-tea-house-tarot(-five)-consultation, tarot-celestial-harmony, tarot-love-relationship, tarot-mindscan, tarot-prompt-maker(-standard/-deep/-master). `tarot-interpretation-engine.mjs` 신호 표와 premium-sibyl-dominator도 함께 한다. 카드마다 의미, 정역방향, 자리, 질문과의 연결, 카드 사이 흐름을 푼다.
- [ ] **7. 2.4-5 저가 LLM (17종):** 매니페스트 round 2.4-5. destiny-compass-deep-report를 포함한다.
- [ ] **8. 마스터별 그림 한 줄:** 작명, 천체, 관계, 궁합 프리미엄, 휴먼디자인, 해부도, 요가, 꿈.
- [ ] **9. 남은 고정 문구:** fun.quantumLotto.ritualReport, physiognomy-compatibility, neville-meditation, cosmic-soul-meditation, premium-fpti-report(유형 이름은 보관함 키라 바꾸지 않는다), vedic_prashna_prompt, love-code(12개 로케일 사전 포함), 그 밖에 매니페스트에 남은 pending.
- [ ] **10. 최종 배포:** 배포할 SHA의 push 워크플로가 모두 녹색인지 확인한다. `4d0129891a..HEAD`에서 이 작업과 무관한 커밋을 확인한다. UI 리디자인 잔여 묶음(`1edf6fbb6b`~`56ad88b784`)은 그 세션 문서에 "운영 배포는 승인되지 않았다"고 적혀 있으므로, 함께 내보내도 되는지 사용자에게 묻고 답을 받은 뒤 `gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production`을 1회 실행하고 결과를 확인한다.
- [ ] **11. 정리:** 두 인수인계 문서를 `status: done`으로 바꾸고, 내 워크트리를 배수하고, 스크래치를 지운다.

## 단계 에이전트 공통 절차

1. `scripts/create-safe-worktree.ps1`로 워크트리를 만든다. 위 표의 워크트리는 그대로 이어 쓴다.
2. 정본 `docs/context/consultation-voice.md`와 감사 문서에서 맡은 상품을 읽는다. 선례는 2.4-1(`2f61ca190f`)이다.
3. 새 기록만 새 판으로 시작하고, 진행 중인 기록은 시작한 판으로 끝낸다.
4. LLM 호출이나 프롬프트가 바뀌면 `node scripts/audit-ai-locale-calls.mjs --write`. 표본은 날짜를 고정하고 TZ=UTC에서도 통과시킨다.
5. mock 표본 본문을 직접 읽고 반복, 깨진 조사, 어색한 문장을 고친다. 끝낸 상품은 `config/consultation-voice-manifest.json`에서 enforced로 옮긴다.
6. 화면이 바뀌면 360·390px 캡처를 visual-checker로 본다.
7. origin/main을 머지한 트리에서 `npm run check:fast -- --base=origin/main`(`--base` 없이는 커밋 뒤 아무것도 검사하지 않는다)과 `npm run check:pre-push`를 돌린다. 나침반 사고처럼 Toss 타입 검사는 여기서 빠질 수 있으니 `app/`·`lib/` 타입을 바꿨으면 CI의 Toss 단계도 로컬에서 돌린다. 그다음 `git push origin HEAD:main`을 단독 명령으로 실행한다.
8. push한 SHA의 모든 push 워크플로를 확인한다. PR CI 하나만 보지 않는다.
9. 이 문서의 체크박스와 12-15 문서의 결과 기록을 갱신한다.

## 범위 밖 후속 (고치지 않고 보고만)

- 운영 CMS에 저장된 페르소나 덮어쓰기가 있으면 새 어투가 가려질 수 있다(미확인).
- Toss `native-heukwol.js`는 아직 1·2판이다. `fortune-question-focus.js`의 side_income 정규식에 오타가 있다.
- 크리스탈 응답이 `promptApplied`로 내부 프롬프트를 돌려준다(`crystal-soul-reading.mjs:545`).
- 나머지는 12-15 문서의 결과 기록에 있다.
