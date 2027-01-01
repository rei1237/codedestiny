# Code Destiny 실행 계약

한국어 운세·상담 서비스. 상세 설명은 주제별 문서에서 필요할 때만 읽는다.

## 위험도

디자인을 수정할 때는 가능하면 실제 서비스 화면을 열어 변경 전후를 직접 본다. 모바일 너비에서 글자·배치·대비와 주요 상호작용을 확인하고, 결과를 보여 달라는 요청에는 실제 화면 캡처를 첨부한다. 열 수 없으면 확인한 범위와 이유를 적는다.

GREEN: 문구·CSS·마크업·문서 등 동작 경계가 바뀌지 않는 국소 수정.
RED: 결제·이용권·인증·DB·배포·CI·라우팅·공유 동작·삭제·리네임 또는 영향 불명.
파일 수는 등급 기준이 아니다. 생성 미러 때문에 등급을 올리지 않는다.
main 체크아웃에서 직접 편집한다. 안전장치는 작은 커밋과 빠른 롤백이다. 예외: 쓰는 세션이 둘 이상이면 두 번째부터 워크트리를 만든다(`scripts/create-safe-worktree.ps1`) — 공유 체크아웃에서 `reset --hard`·`stash`·`checkout --` 는 옆 세션의 미커밋 작업을 복구 불가로 지운다. 워크트리에서도 PR 은 만들지 않고 main 에 직접 머지한 뒤 배수한다.
GREEN은 관련 파일부터 수정하고, RED는 위험·검증·롤백을 먼저 알린다. 이미 승인된 범위는 다시 묻지 않는다.

## 절대 규칙

1. 과금 LLM 검증 금지. mock 기본, 실호출은 정확한 1회 승인 필요. 승인된 테스트 실호출의 최종 생성 결과는 사용자 검수용으로 반드시 전달한다. 요약·평가만으로 대체하거나 본문을 생략하지 않으며, 채팅 한도를 넘으면 전체 원문을 로컬 검수 파일로 남겨 절대 경로와 함께 전달한다. 비밀값·다른 사용자의 개인정보를 가린 경우에는 그 사실과 범위를 밝힌다.
2. 실결제·운영 DB 쓰기·환불·정산 금지. 승인 예외의 정본은 결제 문서. 이번 개발환경 검증은 전부 mock.
3. main 직접 개발. 기능·작업·임시 브랜치와 PR을 만들지 않는다. 작은 단위로 검증→즉시 커밋, 회귀는 덧대지 말고 롤백. 로컬 배포는 여전히 금지이며 운영 승격은 명시적인 1회 요청 때만 대행.
4. 수정 금지: .env*, package-lock.json, .wrangler/, dist/, out/, 마이그레이션 결과물, worker/wrangler.toml 구조. vars 예외는 참조 문서.
5. 비밀정보 출력·저장·커밋 금지. 승인 연락처 예외는 참조 문서.
6. 요청 밖 기능·라우트·콘텐츠 삭제 금지. 삭제는 소스·테스트·검증기 참조 확인 후 별도 변경으로 다룬다.
7. 짧거나 보통 길이의 요청은 한 세션에서 끝까지 진행한다. 단계마다 검증→commit, 안정 시점에 push. 대화가 너무 길어지면(이미 한 번 압축됐는데 단계가 남았거나 곧 압축될 때) 자동 압축으로 끌고 가지 않는다. 끝낸 데까지 커밋하고 `docs/handoff/` 인수인계 문서를 push한 뒤 멈추고, 사용자에게 문서 경로와 새 세션 첫 문장을 준다. 넘긴 세션은 같은 작업을 재개하지 않는다(2026-12-16 사용자 지시). 사용자 요청이나 외부 차단으로 멈출 때도 같은 문서를 쓴다. 세션 시작 시 `git branch --show-current`와 `git status`로 main·clean을 확인하고 `git pull --ff-only` 한다. 작업이 끝나면 정리까지가 완료다: 자기 인수인계 문서는 `status: done` 으로 닫고, 자기 워크트리는 배수(다른 체크아웃에서 `npm run worktree:remove -- <경로>`: 정션 해제 → 제거 → 남은 폴더 삭제 → 머지된 `wt/*` 브랜치 삭제)하고, 자기가 만든 임시 파일(`.tmp/`·`*.log`·스크래치)은 지운다. 다른 세션의 워크트리·문서·파일은 지우지 않고 보고만 한다.

## 코딩 원칙 (번호 유지)

1. 가정을 드러내고 중요한 불확실성만 확인한다.
2. 요청 범위만 단순하게 구현한다.
3. (결번)
4. 단계와 검증 기준을 먼저 정한다.
5. 한국어 보고, 선택지는 추천과 이유를 먼저 둔다.
6. 재시도·캐시·게이트·UI 계층을 추가하기 전에 기존 장치를 확인한다.
7. RED의 위험·검증·롤백을 선보고한다. 고위험 7항목은 상세 문서.
8. 실측과 추정을 구분한다. 부정 단언은 검색 범위와 근거를 적는다.
9. 삭제·리네임은 git grep으로 소스·테스트·verify 3면 확인. 미러도 포함한다.
10. 가드는 fail-closed. 새 소스·검사 미분류를 조용히 통과시키지 않는다.
11. 실행 명령과 출력 확인까지 완료한다.
12. 여러 단계 작업은 세션 상태 파일(경로는 시작 훅이 알려 준다)에 목표·요청 원문·체크리스트·실측·실패한 시도를 적고 단계마다 갱신한다. 압축 뒤 수치와 경로는 기억에 기대지 말고 파일과 코드로 다시 확인한다.
13. 판단은 주력 모델, 단순 위치 조회는 code-locator. effort는 위험도에 맞춘다.
14. 작업·검수 중 발견한 작은 결함(GREEN: 화면·문구·접근성·죽은 규칙)은 묻지 않고 추천안으로 고치고 무엇·왜·되돌리는 법을 보고한다(2026-12-25 사용자 지시). RED 결함과 정본 충돌은 보고만 한다. 외부 규칙 충돌은 명시적으로 해소한다.
15. 새 기능은 가장 가까운 기존 구현을 먼저 읽는다.
16. 큰 화면 개편은 방향과 성공 기준을 먼저 공유한 뒤 자율 구현한다. 구현 후 실제 화면 검증으로 확정하며, 사용자가 명시적으로 목업 승인을 요구한 경우에만 승인 대기한다.
17. LLM 생성은 결과가 안 나오는 것이 최악이다. 분량을 올리면 여유도 함께 늘린다 — 목표만 올리고 하한은 목표 하한의 약 80% 이하로 둔다, 출력 토큰은 목표 상한+머리말+thinking 이상, 모델이 어기기 쉬운 형식 상한(문단 길이 등)은 거부보다 결정적 교정(분할·정규화). 상세는 [ai-and-db](docs/context/ai-and-db.md#llm-안전-규칙-2026-08-28-agentsmd-에서-이관).

## 변경 시 SEO 함께 점검 (2026-10-18 사용자 요청)

기능·콘텐츠·UI·라우트 변경 시 영향받는 공개 URL의 검색 의도, title/description/H1, 본문·내부 링크, canonical/hreflang, robots/noindex, sitemap, 이미지와 광고 적합성을 함께 점검한다. 해당 없는 항목은 영향 없음으로 기록하고, 실제 결함만 같은 작업에서 최소 수정한다. 상세 기준은 [SEO 변경 동반 점검](docs/context/seo-and-adsense.md#변경-동반-seo-점검)을 따른다. 검색용 키워드·본문·날짜를 기계적으로 추가하지 않으며 비공개·결제 화면의 색인 정책을 보존한다.

## 탐색·검증

위치가 불명확하면 [ARCHITECTURE.md](ARCHITECTURE.md) → 심볼 → import → 호출부.
5~15파일은 목표이며 필요한 회귀 확인을 막지 않는다. 관련 없는 전체 탐색·로그 전문·반복 읽기를 피한다.
Do not scan or read the entire repository unless explicitly required. Use git grep/rg/git ls-files to locate relevant files first.
npm run check:fast로 변경 기반 검사를 한 번 실행한다. 계획은 --plan. 위험 변경은 자동 승격되며 typecheck는 전체 incremental 1회다.
check:fast의 node 테스트는 변경 파일을 언급하는 것만 돈다(0개면 "관련 node 테스트 없음 — 전체는 CI에서"). 전체 test:node(로컬 약 20분)는 critical 승격과 CI만 돌린다 — 로컬에서 따로 돌리지 않는다.
경량(문구·CSS·마크업): 관련 파일만 수정 → check:fast 1회, 전체 빌드·전체 테스트를 따로 돌리지 않는다.
일반(컴포넌트·라우트): check:fast(standard 자동). lib/·scripts/·config/ 등 공유 경로는 critical로 승격된다.
고위험(결제·인증·DB·배포): 자동 critical + 위 RED 절차.
로컬 Pages 빌드는 기존 --skip-build 계약을 유지한다. CI build 조건을 줄이려면 이 근거도 함께 갱신한다.
pr-ci 선택 실행의 shadow 10회 비교는 끝났다(2026-11-04). 새 차단 검사는 10회 push 비교 전까지 shadow로 둔다. 기존 검사를 삭제하지 않는다.
CI는 test:node를 3샤드, Jest를 2샤드로 나눠 돌리고 `CI required`가 전부 요구한다. 샤드 수를 바꾸면 __tests__/release/ci-test-shards.test.js를 함께 고친다.
결과: 수정 파일·의도·유지 정책·명령/출력·남은 위험. 실제 미실행은 미검증.
검증한 변경 파일만 커밋한다. `git add .` 전에 `git status`와 `git diff --stat`을 반드시 본다. 멈출 때도 인수인계 문서만 남기고 로컬 변경을 방치하지 않는다. [전달 완료 필수 규칙](docs/context/delivery-and-ci.md#전달-완료-필수-규칙)을 따른다.
push를 배포 승인으로 확대 해석하지 않는다. push는 스테이징까지이며, 프로덕션 승격은 명시적 1회 승인 때만 진행한다.

## 작업별 필독 (해당 축만)

- 결제: [payment-gating](docs/context/payment-gating.md)
- AI·DB: [ai-and-db](docs/context/ai-and-db.md)
- 영냥이 질문 근거·단계별 구현: [yeongnyangi-ask](docs/context/yeongnyangi-ask.md)
- 컨셉·디자인·UI: [design-canon](docs/context/design-canon.md) 먼저, 세부는 [design-and-ui](docs/context/design-and-ui.md)
- SEO: [seo-and-adsense](docs/context/seo-and-adsense.md)
- 자산: [content-assets](docs/context/content-assets.md)
- CI·격리·배포: [delivery-and-ci](docs/context/delivery-and-ci.md)
- 가드: [doc-precedence](docs/context/doc-precedence.md)
- 원칙·7항목: [coding-principles](docs/context/coding-principles.md)
- 검색·삭제: [search-discipline](docs/context/search-discipline.md)
- 명령·예외: [reference-basics](docs/context/reference-basics.md)
- 무료 운세·타로 단계형 플로우: [guided-step-flow-spec](docs/context/guided-step-flow-spec.md)
- 캐릭터 웹툰 결과·화자 레이어: [narrator-webtoon-result-spec](docs/context/narrator-webtoon-result-spec.md)
- 유료 상담 성향 장 근거(Trait-First)·플래그·롤백: [trait-first](docs/context/trait-first.md)
- 인생 보정(과거 경험 보정 v1 확장)·동의·연쇄 삭제: [life-calibration](docs/context/life-calibration.md)
- 운명 서사(명식 기반 인터랙티브 소설)·기획·매핑 표·진행 기록: [destiny-story](docs/context/destiny-story.md)
- 상담 결과 목소리(마스터 직접 상담·면책 금지·성향 먼저·실천표·타로 카드별 풀이)·공통 교정·채점기: [consultation-voice](docs/context/consultation-voice.md)

홈 `/` 정본은 app/page.js다(연이·영냥이 타로 카드로 선택하는 서비스 진입 화면, 200. 상담 탐색·이용권·길잡이·뮤직비디오는 `/ggulggul/` 메인에 둔다. 워커가 추적 키만 붙은 요청은 그대로 200, 기능 키는 `/ggulggul/`로 302, `/index.html`은 `/`로 301 한다. LegacyHomeEntry는 옛 해시 딥링크와 standalone PWA만 `/ggulggul/`로 보낸다). 브랜드 이름·운영자·공식 채널 원본은 lib/brand/brand-facts.mjs다(2026-10-15 사용자 결정: 공식 "꿀꿀 운세", 별칭 "꿀꿀운세"). 꽃돼지 `/ggulggul/` 및 기존 로케일 정적 셸 정본은 index.html이며 public 미러는 sync:public으로 생성한다. 영냥이는 `/yeongnyangi/`(app/yeongnyangi/)다. Pages 준비 단계에서 `/`를 정적 셸로 덮어쓰지 않는다.
결제 진입은 로컬 스냅샷, 서버 이용권 판정은 결제창에서. 단건은 사용자의 선택 후에만.
이용권·월정석·단건 결제 용어와 정책을 유지한다. 동결 파일 변경은 payment-freeze 절차를 따른다.

## 보관함 분리·구매 기록 보존 (2026-10-06 사용자 지정)

영냥이 서비스 기록은 `/yeongnyangi/library/`, 꿀꿀운세 서비스 기록은 `/records/`에서 조회한다. 이 분리를 계속 유지한다. 공유 DB 컬렉션을 쓰더라도 연이·네오 상담실과 영냥이 상담의 소유 서비스 조건을 구분하며 다른 계정 기록을 노출하지 않는다. 진단 근거·운영 수선안은 [library-preservation](docs/context/library-preservation.md)을 따른다.
서비스가 유지되는 동안 구매·이용권·월정석으로 받은 기존 결과는 기간 경과, 이용권 만료, 가격·카탈로그 변경 때문에 삭제하거나 숨기지 않는다. 완료 결과 재열람은 저장된 원본을 사용하며 추가 결제·차감·LLM 생성 없이 제공한다. 정상 회원 탈퇴 및 환불에 따른 접근 회수 규칙은 유지한다. 자동 삭제 TTL은 미결제 주문 의도와 임시 공유 링크·캐시에만 적용하며 구매 결과에는 적용하지 않는다. 운영 TTL 변경·원본 복원·운영 승격은 별도 승인 후 수행한다.
Claude 훅은 Codex 훅이 아니다. 도구별 규칙 적용을 구분한다.
충돌은 [CONTEXT_AUDIT](docs/CONTEXT_AUDIT.md)에 기록한다. 현재 상태는 [CURRENT_DEV_BASELINE](docs/CURRENT_DEV_BASELINE.md).

## 2026-09-12 전달 흐름: main 직접 커밋, 브랜치·PR 없음

기본 흐름은 `main`에서 코드 수정→targeted 검사(check:fast)→commit→`npm run check:pre-push`(커밋된 트리, 약 15s)→(안정 시점에) push→main CI 통과 확인에서 끝난다. 브랜치도 PR도 만들지 않는다. 유일한 공식 검증 게이트는 GitHub CI(`CI required` aggregate)이며, push 전에 전체 lint/typecheck/test/build를 로컬에서 반복하지 않는다. 이 절은 이전의 PR·연속 머지·입장 판정(delivery:admit / delivery:batch-plan) 조항을 **폐기**한다.

커밋은 복구 지점, push는 원격 백업 겸 배포 지점이다. 로컬 마이크로 커밋은 자주, push는 작업 단위가 안정됐을 때 묶어서 한다. 서로 무관한 변경을 한 커밋에 섞지 않는다 — 기준은 "이 커밋 하나를 되돌려도 다른 기능이 거의 흔들리지 않는가"다. 커밋 시점의 main은 항상 실행 가능해야 한다. 회귀가 나면 조건·try/catch·CSS 오버라이드를 덧대지 말고 되돌린다: 미커밋은 `git reset --hard HEAD`, 나쁜 커밋은 그 커밋만. 이미 커밋된 다른 정상 작업까지 날리지 않는다. 되돌린 뒤에는 같은 구조로 재시도하지 않고 실패 원인·회귀 영역·새 접근을 보고한 다음 다르게 구현한다.

룰셋 `main-protection`은 `deletion`·`non_fast_forward`를 유지한다. main이 유일한 복구 지점이므로 브랜치 삭제와 force-push 차단이 더 중요하다. 롤백은 `git revert`로 하며 force-push가 필요 없다.

스테이징은 자동 배포되지 않는다(2026-11-21) — 필요할 때만 `mode=staging` 으로 수동 dispatch 한다. 사용자가 "운영 배포"를 요청하면 스테이징을 거치지 않고 바로 `gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production` 을 dispatch 한다. 스테이징 검증(`npm run verify:staging -- --sha=<40자리 SHA>`)은 사용자 요청, 배포 인프라 변경, 운영 릴리스 전(`npm run verify:release`), 대형 결제·로그인 변경 후, 라우팅 변경 후, 스테이징 전용 버그 조사 때만 한다. 운영 승격은 별도 1회 승인 때만 수행한다.

다중 세션 배포 창구(2026-12-10 사용자 결정): 쓰는 세션이 둘 이상이면 운영 배포는 모아서 한다. 각 세션은 main push 까지만 하고 production 을 따로 dispatch 하지 않는다. 운영 배포는 사용자가 지정한 한 세션이 하루 1~2회 묶어서 한다(사용자가 특정 세션에 "운영 배포"를 요청하면 그 세션이 창구다). dispatch 직전 `/api/version` 의 운영 SHA 부터 `git log --format="%h %an %s" <운영SHA>..origin/main` 으로 실릴 커밋을 나열하고, 자기 승인 범위 밖 커밋(다른 세션 작업·미승인 변경)이 섞여 있으면 목록을 보여 주고 사용자 확인을 받은 뒤 dispatch 한다. 배포 뒤에는 실린 커밋 목록을 보고에 남긴다. 세션이 하나뿐이면 위 즉시 dispatch 규칙을 그대로 따른다.

Do not wait for or manually verify staging deployment after every push. Do not wait for CI either: after a push, continue to the next task and check the main CI result once, right before the next push or the final report. Never loop on `sleep` + `gh run list`. If main is already red from someone else's commit, report that commit instead of pushing on top of it. Verify staging only when explicitly requested, when deployment infrastructure changed, or during a final release verification.
Do not poll staging URLs, deployment status, commit SHA, or freshness markers after routine pushes.

## Compact Instructions

자동 압축 요약에 남길 것: 사용자 요청 원문, 결정과 그 이유, 현재 단계와 다음 단계, 실측 수치와 재현 명령, 🔴 실패·기각한 시도와 그 반증, 미커밋 파일과 소유(내 것인지 옆 세션 것인지), 마지막 커밋 SHA와 push 여부, 받은 승인의 범위. 버릴 것: 파일 본문과 도구 출력 원문 — 경로·줄 번호·명령으로 대신한다. 요약과 세션 상태 파일이 다르면 상태 파일을 따른다.
