/**
 * 변경 파일의 위험도 분류. 두 가지를 서로 독립적으로 판정한다.
 *
 *   level          — 평소 얼마나 깊게 검사할지 (low / medium / high)
 *   deepRequired   — preview 스모크가 못 잡는 영역이라 무조건 전체 회귀를 돌릴지
 *
 * 두 축을 섞으면 안 된다. worker/** 는 계속 level=high 라서 배포 파이프라인이
 * deploy:critical 을 계속 돌리지만, 사주·타로 라우트는 deepRequired=false 라
 * 위험도 기반 검사만 받는다. "깊게 검사한다"와 "무조건 전부 검사한다"는 다른 질문이다.
 *
 * 2026-08-08 이전에는 두 번째 축이 prRequired 였고 PR 을 강제했다. PR 정책을 폐기하면서
 * 경로 목록은 그대로 두고 의미만 "사람이 리뷰한다" → "기계가 전부 검사한다" 로 바꿨다.
 * 경로 자체는 여전히 사고가 나던 곳이라 지식으로서 가치가 있다.
 *
 * 이 파일이 생기기 전에는 분류기가 두 벌이었다 — check-changed.mjs 와 deploy-safe.mjs 의
 * 패턴이 서로 달라 같은 커밋을 다르게 판정할 수 있었다. level 패턴은 배포를 좌우하는
 * deploy-safe.mjs 쪽을 정본으로 그대로 가져왔다.
 */

/** 경로 **구조** 자체가 위험한 곳. 파일명과 무관하게 항상 high 다. */
const highStructurePatterns = [
  // 🔴 2026-08-27 — 테스트 파일 자체가 미분류라 medium 으로 떨어지고 있었다. medium 은
  //    resolve-ci-tier 에서 standard 가 되고 standard 는 npm test 를 건너뛴다. 결과:
  //    **테스트만 고친 PR 은 그 테스트가 CI 에서 한 번도 안 돈 채 머지된다.**
  //    PR #1174(회당결제 증빙 왕복 가드)가 정확히 그렇게 초록불이었다 —
  //    Critical checks 가 "tier=standard … 전체 테스트를 건너뜁니다" 를 찍고 통과했다.
  //    아래 두 사고(#940·#924)와 같은 계열이다: 목록에 없어서 조용히 안 돈다.
  /^__tests__\//i,
  // Toss tests are executed by the critical lane, not the root Node test suite.
  /^apps\/toss\/test\//i,
  /^worker\//i,
  /(^|\/)wrangler\.(toml|jsonc?)$/i, /(^|\/)\.env/i, /^\.github\/workflows\//i,
  /(^|\/)package-lock\.json$/i, /(^|\/)scripts\/deploy/i,
  // FLOW_V2 결제 시트와 카탈로그(2026-12-19) — 경로에 결제 키워드가 없어 medium 으로 떨어지던 자리.
  /^app\/consultations\/[^/]+\/_flow-v2\//i, /^lib\/catalog\//i,
  // FLOW_V2 결제 시트 소비처(STEP 5b, scripts/lib/flow-v2-sheet.mjs FLOW_V2_SHEET_CONSUMERS) — 시트를 열고 게이트 인자를 만든다.
  //    배치 B 대상(찻집·고급 궁합)도 미리 둔다. paid-flow-gates.yml 트리거와 짝이다(원칙 10).
  /^app\/checkout\/(?:YeongnyangiCheckout|CheckoutClient)\.tsx$/i, /^app\/fortune-chat\/(?:question\/|consultation-api\.ts$)/i, /^app\/heukwol\//i, /^src\/features\/fortune-tea-house\//i, /^app\/saju\/compatibility\/premium\//i,
  // 배치 B 소비처(시트 import 파일 하나씩 — 같은 폴더의 다른 화면은 기존 분류 그대로).
  /^app\/new-year-ai-consultation\/NewYearAiClient\.tsx$/i, /^app\/love-secret-ai\/LoveSecretAiClient\.tsx$/i,
  /^src\/features\/master-love-codex\/MasterLoveCodexPage\.tsx$/i, /^app\/life-book-ai\/LifeBookAiClient\.tsx$/i,
  /^app\/fusion-fortune\/FusionFortuneClient\.tsx$/i, /^app\/naming-ai\/NamingAiClient\.tsx$/i,
  /^src\/features\/neo-war-room\/NeoOperationRoomPage\.tsx$/i,
];

/**
 * 경로 **세그먼트가 이 단어로 시작하면** high. 위 구조 패턴이 못 덮는 결제·인증 UI
 * (app/components/PaymentProcessingOverlay.tsx 같은 것)를 잡는 축이다.
 *
 * 🔴 오른쪽 경계 `(?![a-z])` 가 반드시 있어야 한다. 없던 동안 `authored`·`accessibility`·
 *    `kvstore` 가 auth·access·kv 로 걸려서, 문구만 고친 PR 이 critical 로 올라갔다
 *    (PR #1645 로그: `i18n/authored/shell-02.json — runtime/payment/auth/infra boundary`.
 *    i18n/authored/** 126개 전부가 그랬다).
 *
 * 🔴 그렇다고 `/i` 를 쓰면 안 된다. `/i` 는 lookahead 안의 `[a-z]` 에도 적용돼 대문자 뒤따름까지
 *    막으므로, `AuthWidget`·`PaymentProcessingOverlay`·`UnlockProvider` 처럼 camelCase 로
 *    이어지는 **결제·인증 파일 7개가 조용히 high 에서 빠진다**(2026-09-06 전 tracked 파일 실측).
 *    이들은 deepVerificationRules 에도 없어서 그대로 구멍이 된다. 그래서 대소문자 3형을
 *    직접 만들어 나열하고 `/i` 는 붙이지 않는다.
 */
const HIGH_KEYWORDS = [
  "payment", "billing", "auth", "login", "signup", "access", "unlock",
  "entitlement", "mongo", "database", "migration", "migrate", "kv", "d1", "r2", "durable",
];
const caseForms = (word) => [word, word[0].toUpperCase() + word.slice(1), word.toUpperCase()];
const highKeywordPattern = new RegExp(`(^|/)(${HIGH_KEYWORDS.flatMap(caseForms).join("|")})(?![a-z])`);

/**
 * 문서는 런타임이 아니다 — 키워드 축에서만 제외한다(구조 패턴은 그대로 적용된다).
 * `docs/handoff/mongo-m10-phase2-*.md` 나 `docs/context/payment-gating.md` 를 고쳤다는 이유로
 * 전체 회귀를 돌릴 근거가 없다(최근 머지 30건 중 5건이 이 오탐으로 critical 이었다).
 * 문서를 입력으로 읽는 가드는 티어와 무관하게 돈다 — verify:handoff-contract 는 pr-ci 의
 * guards 잡과 (guards 가 skip 될 때) classify, verify-nakshatra-premium 의 CLAUDE.md·docs/context 단언은 paid-flow-gates
 * 의 paths 트리거다.
 */
const inertDocPattern = /(^|\/)(docs?|reports?)\/|\.mdx?$/i;

const mediumPatterns = [
  /(^|\/)(app|components|src|lib|js)\//i, /(^|\/)(route|cache|profile|session)/i,
  /(^|\/)(package\.json|next\.config\.|tsconfig\.)/i,
];
const lowPatterns = [
  /(^|\/)(docs?|reports?)\//i, /(^|\/)(styles?|css)\//i,
  /\.(css|scss|sass|less|svg|png|jpg|jpeg|webp|gif|ico|avif)$/i,
  // 루트의 `.md`(PAYMENT_POLICY.md 등)도 문서다. 이 줄이 없으면 위 inertDocPattern 으로
  // high 를 면한 뒤 미분류 기본값 medium 으로 떨어져 build 잡을 돌린다.
  /\.mdx?$/i,
  /(^|\/)(index\.html|public\/i18n\/|sitemap|robots|ads\.txt)/i,
  // 번역 원문 JSON. 미분류로 두면 문구 한 줄에도 fail-closed critical 이 됐다(2026-11-02 실측).
  // 앱이 import 하므로 typecheck·test:node·lint 는 low 에서도 그대로 돈다.
  /^i18n\/authored\/.+\.json$/i,
];

/**
 * 전체 회귀(deploy:critical)를 무조건 돌려야 하는 경로.
 *
 * 기준은 "릴리스 파이프라인의 preview 스모크가 이 실수를 잡아낼 수 있는가"다. 잡아낼 수
 * 있으면 preview 에서 멈추고 프로덕션에 도달하지 못한다. 못 잡는 것만 여기 넣는다:
 *
 *   인증·결제  — 200 을 반환하면서도 틀릴 수 있다. 스모크는 게스트 경로만 두드린다.
 *   DB 스키마  — 되돌릴 수 없다. 롤백해도 데이터는 이미 바뀐 뒤다.
 *   배포 인프라 — 깨지면 복구 수단 자체가 사라진다.
 *
 * 여기 걸리면 deploy-safe 가 (1) risk level 과 무관하게 deploy:critical 전체를 돌리고
 * (2) 프로덕션 승격 직전에 어떤 경로가 왜 위험한지 나열한 뒤 확인을 받는다.
 */
const deepVerificationRules = [
  // ── 인증·세션
  [/^worker\/routes\/auth\.js$/i, "인증 라우트"],
  [/^worker\/lib\/(auth|jwt|session|token)[^/]*\.(js|mjs|ts)$/i, "인증 라이브러리"],
  [/(^|\/)(login|oauth|signup|withdraw)[^/]*\.(js|mjs|jsx|ts|tsx)$/i, "로그인·가입·탈퇴 경로"],
  [/^js\/core\/access-store\.js$/i, "접근 상태 저장소"],

  // ── 결제·권한
  // access-state 는 정확일치가 아니라 접두 일치가 필요하다 — `access.js` 만 적혀 있어서
  // `access-state.js`(유료 판정 스냅샷 배달 경로)가 deepRequired 에서 빠져 있었다(2026-08-31).
  [/^worker\/routes\/(payments|billing|access|access-state|app-store)\.js$/i, "결제·권한 라우트"],
  // billing-feature-registry 는 (categoryKey, subFeatureKey) → featureKey 매핑과 reason 해석 체인을
  // 소유한다 — 서버 coin-gate 와 React 결제창이 같은 함수(getBillingFeaturePricing)로 가격을 푸는 지점이라
  // 여기가 바뀌면 표시가와 청구액이 동시에 움직인다. 목록에 없어서 deepRequired 가 아니었다.
  // deferred-billing-proof 는 "이 사용자가 정말 냈는가"의 정본이다 — 여기가 null 을 돌려주면
  // 결제를 끝낸 사용자가 402 를 받는다(운명 찻집 단건결제 실사고). 새로 만든 파일이라 목록에
  // 자동으로 들어오지 않으므로 만든 커밋에서 함께 등재한다(원칙 10 — 가드가 보는 파일은 트리거에도).
  [/^worker\/lib\/(portone|billing-policy|paid-feature-registry|billing-feature-registry|content-unlocks|nakshatra-paid-access|profile-card-mutation-policy|deferred-billing-proof|moonstone-spend-proof)\.js$/i, "결제 정책 정본"],
  [/^lib\/payment\//i, "결제 클라이언트"],
  [/^app\/_lib\/billing-client\.ts$/i, "React 결제 게이트"],
  // 결제 실패 단계(취소·거절·결제됨·결과 모름) 분류와 문구. billing-client·결제 시트·결제 화면이 함께 읽는다.
  [/^app\/_lib\/payment-failure-stage\.ts$/i, "결제 실패 단계 문구"],
  [/^app\/hooks\/useCoinGate\.ts$/i, "단건 결제 훅"],
  // 🔴 worker/payments/** 는 paid-flow-gates.yml 트리거에는 처음부터 있었는데 여기에는 없었다
  //    (2026-08-31 실측). PortOne 확정·PG 웹훅·크론 정산의 캐시 무효화 청크포인트가 전부 이 아래인데
  //    그것만 고친 PR 은 deepRequired 가 아니었다 — paid-flow-gates 는 깨어나고 deploy:critical 은 안
  //    도는 어긋난 상태였다.
  [/^worker\/payments\//i, "결제 확정·정산 청크포인트"],
  // 결제 직후 잠금 판정은 이 세 저장소의 무효화에 걸린다: 이용권 스냅샷 빌더 · 그 TTL 저장소(leaf) ·
  //    월정석 잔량. 셋 다 목록에 없어서 access-state.js 조차 deepRequired 가 아니었다.
  [/^worker\/lib\/(access-state|access-state-cache|monthly-credit-store)\.js$/i, "이용권 스냅샷·월정석 잔량 저장소"],
  [/^js\/core\/(pass-verdict|checkout-entry)\.js$/i, "이용권 판정·결제 진입 정본"],
  // 🔴 결제 후 자동 재개 배관. 여기가 서술자를 안 실으면 결제는 정상으로 끝나는데 사용자는 홈으로
  //    떨어지고, 회당 결제는 재클릭이 곧 재과금이다(worker/lib/access-state.js 가 회당 키를 보유
  //    목록에서 거른다). paid-flow-gates.yml 트리거에는 처음부터 있었는데 이 목록에는 없어서
  //    이 훅만 고친 PR 은 deepRequired 가 아니었다 — access-state.js 와 같은 모양의 구멍이다.
  [/^app\/hooks\/usePaidResume\.ts$/i, "React 결제 후 재개 배선 훅"],
  // 🔴 FLOW_V2 결제 시트(2026-12-19 정책 개정). 네 번째 결제창 렌더러 변형이 여기 살고, lib/catalog/** 가
  //    표시가·혜택 자동 선택·결제 진입 대상을 정한다. 경로에 결제 키워드가 없어 level 도 medium 으로 떨어지므로
  //    highStructurePatterns 에도 함께 넣는다. paid-flow-gates.yml 트리거와 짝이다(원칙 10).
  [/^app\/consultations\/[^/]+\/_flow-v2\//i, "FLOW_V2 결제 시트·상담 상세 결제 진입"],
  [/^lib\/catalog\//i, "FLOW_V2 상품 카탈로그·가격·결제 어댑터"],
  // FLOW_V2 결제 시트 소비처(STEP 5b). 시트를 여는 화면이 게이트 인자(요청 id·가격·재개)와 결과 처리를 쥔다.
  [/^app\/checkout\/YeongnyangiCheckout\.tsx$/i, "FLOW_V2 결제 시트 소비처(영냥이 결제창)"],
  [/^app\/heukwol\//i, "FLOW_V2 결제 시트 소비처(흑월의 경고)"],
  [/^src\/features\/fortune-tea-house\//i, "FLOW_V2 결제 시트 소비처(찻집, 배치 B)"],
  [/^app\/saju\/compatibility\/premium\//i, "FLOW_V2 결제 시트 소비처(고급 궁합, 배치 B)"],
  [/^app\/new-year-ai-consultation\/NewYearAiClient\.tsx$/i, "FLOW_V2 결제 시트 소비처(신년운세)"],
  [/^app\/love-secret-ai\/LoveSecretAiClient\.tsx$/i, "FLOW_V2 결제 시트 소비처(연애 비책)"],
  [/^src\/features\/master-love-codex\/MasterLoveCodexPage\.tsx$/i, "FLOW_V2 결제 시트 소비처(연애 패턴)"],
  [/^app\/life-book-ai\/LifeBookAiClient\.tsx$/i, "FLOW_V2 결제 시트 소비처(인생의 책)"],
  [/^app\/naming-ai\/NamingAiClient\.tsx$/i, "FLOW_V2 결제 시트 소비처(작명)"],
  [/^src\/features\/neo-war-room\/NeoOperationRoomPage\.tsx$/i, "FLOW_V2 결제 시트 소비처(네오 전략실, 결제 전 ensure-access)"],
  // 융합운세(app/fusion-fortune/FusionFortuneClient.tsx)는 아래 ^app/fusion-fortune/ 규칙이 이미 deep 으로 잡는다.
  // 🔴 영냥이 결제 축이 이 목록에도 paid-flow-gates.yml 트리거에도 0건이었다(2026-10-03 실측).
  //    service-packs 는 이용권 팩 견적(quote)·구매 클라이언트, Consultation 은 생선 단계 결제창·합계,
  //    worker/yeongnyangi/payments 는 상품 가격 카탈로그다 — 여기만 고친 커밋은 결제 게이트가 안 돌았다.
  [/^app\/components\/service-packs\//i, "이용권 팩 견적·구매 UI"],
  [/^app\/yeongnyangi\/_components\/Consultation\.tsx$/i, "영냥이 생선 단계 결제창"],
  [/^worker\/yeongnyangi\/payments\//i, "영냥이 상품 가격 카탈로그"],
  [/^app\/yeongnyangi\/page\.tsx$/i, "영냥이 랜딩 고등어 Offer"],
  // 상담 하나에 결제 한 번을 지키는 축(2026-12-28): 재결제 전 결제사 확인, 결제 증빙 판정, 상담 상품 키 목록.
  [/^worker\/yeongnyangi\/(payment-intent|access-methods|per-use-access|terminal-refund)\.js$/i, "상담 결제 의도·증빙·종결 환불"],
  [/^lib\/fortune\/chat-products\.js$/i, "운세 채팅 상담 상품 키"],
  [/^app\/checkout\/CheckoutClient\.tsx$/i, "저장된 상담 결제 화면"],
  [/^app\/fortune-chat\/(?:question\/|consultation-api\.ts$)/i, "연이 한 질문 상담 결제 화면"],
  // 🔴 결제 후 전달 실패 환불 축(2026-11-26). 셋 다 level=high 였지만 deepRequired=false 라, 서술형 다시 시도·환불
  //    라우트 · 유료 LLM 전달 계약(서비스별 환불 경로·KNOWN_REFUND_GAPS 근거) · 실행 기록 정산만 고친 커밋은
  //    전체 회귀가 돌지 않았다. 환불이 틀려도 200 을 돌려주므로 preview 스모크가 못 잡는다.
  [/^worker\/routes\/paid-narrative-retry\.js$/i, "서술형 다시 시도·환불 라우트"],
  [/^worker\/lib\/(consultation-recovery-registry|service-execution-task)\.js$/i, "유료 LLM 전달 계약·실행 기록 정산"],
  //    그 계약을 지키는 검증기(level=medium). 판정을 느슨하게 바꾼 커밋에서 전체 회귀가 깨어나야 한다.
  [/^scripts\/verify-paid-llm-delivery-contract\.mjs$/i, "유료 LLM 전달·환불 계약 검증기"],
  //    결제→큐 디스패치 불변식 검증기(2026-12-03). 판매 키를 큐 밖으로 빼거나 디스패치 배선을 지운 커밋에서 깨어나야 한다.
  [/^scripts\/verify-paid-llm-queue-coverage\.mjs$/i, "유료 LLM 결제→큐 디스패치 불변식 검증기"],
  // 🔴 같은 축의 공용 환불·전달 lib(2026-11-26 실측). paid-flow-gates.yml 트리거(2026-11-24·11-25 블록)와
  //    SHARED_REFUND_PATHS 정의 파일인데 전부 level=high·deepRequired=false 였다 — 이 lib 만 고친 커밋은
  //    deploy:critical 전체 회귀가 돌지 않았다. 서비스별 전달 파일은 계약 테스트가 따로 지키므로 여기 넣지 않는다.
  [/^worker\/lib\/(payment-refund|consultation-delivery-refund|consultation-refund-state|checkpoint-refund-guard|coin-refund-eligibility|refund-delivery-protection)\.js$/i, "결제 후 전달 실패 환불·환불 가드"],
  [/^worker\/lib\/pass-consumption\.js$/i, "이용권·월정석 차감·환불"],
  // 환불 근거 기능 키 별칭 정본(2026-11-26, geomancy → openGeomancyOracle). 이 표만 고친 커밋도 환불기 4종의 판정을 바꾼다.
  [/^worker\/lib\/refund-feature-alias\.js$/i, "환불 근거 기능 키 별칭"],
  [/^worker\/lib\/(paid-delivery-stuck|consultation-recovery-task)\.js$/i, "정체 자동 확정·복구 크론"],
  [/^worker\/lib\/paid-narrative-delivery\.js$/i, "서술형 공용 전달 엔진(실행 기록·환불 근거)"],
  // 연이 뷰티 주문·환불 실행(2026-12-11). 실패 주문 자동 환불 크론이 PortOne 취소까지 가므로 전체 회귀를 돈다.
  [/^worker\/yeoni-beauty\/(billing|refund|work)\.js$/i, "연이 뷰티 주문·환불·실패 자동 환불"],

  // ── 유료 기능 UI (정적 계약 테스트가 지키는 곳, preview 스모크는 게스트 경로만 두드린다)
  // 🔴 2026-08-22 실측: app/fusion-fortune/** 가 이 목록에도 paid-flow-gates.yml 트리거에도
  //    없어 i18n PR(#940)이 npm test 를 건너뛴 채 머지됐고, __tests__/ui/fusion-fortune.static.test.js
  //    가 깨진 채로 배포 파이프라인(deploy-safe.mjs)까지 막았다. 하루 전 app/vedic-ai/**(PR #924)도
  //    같은 모양으로 한 번 났었는데 그때는 paid-flow-gates.yml 만 고치고 여기는 놓쳤다 — 그래서
  //    vedic-ai 단독 PR 은 지금도 critical 티어가 아니다. 같은 구멍이라 함께 막는다.
  [/^app\/fusion-fortune\//i, "융합운세 유료 기능 UI(30,000원, 정적 계약 테스트)"],
  [/^worker\/lib\/fusion-fortune[^/]*\.js$/i, "융합운세 서버 로직"],
  [/^worker\/routes\/fusion-fortune\.js$/i, "융합운세 라우트"],
  [/^app\/vedic-ai\//i, "베다 AI 유료 기능 UI(정적 계약 테스트, PR #924 재발 방지)"],

  // ── DB 스키마 (되돌릴 수 없다)
  [/^scripts\/migrations\//i, "DB 마이그레이션"],
  [/^worker\/lib\/models\.js$/i, "DB 스키마"],

  // ── 배포 파이프라인 자체 (깨지면 복구 수단이 사라진다)
  [/^\.github\/workflows\//i, "CI 워크플로"],
  [/(^|\/)wrangler\.(toml|jsonc?)$/i, "Cloudflare 배포 설정"],
  [/(^|\/)\.env/i, "환경 변수 파일"],
  [/^config\/env\.contract\.json$/i, "환경 키 계약"],
  [/^scripts\/(deploy|release|rollback)/i, "배포·릴리스 스크립트"],
  [/^scripts\/lib\/(worker-deploy-base-guard|change-risk|verification-plan|mock-test-config)\.mjs$/i, "배포·검증 가드"],
  [/^scripts\/check-changed\.mjs$/i, "변경 검사 판정기"],
  [/^scripts\/run-mock-tests\.mjs$/i, "mock 테스트 실행 계약"],
  [/^scripts\/(dev-with-(local|live)-auth|mock-dev-api)\.mjs$/i, "개발 서버 mock·실연동 경계"],
  [/^scripts\/lib\/mock-(network-guard\.cjs|dev-settings\.mjs)$/i, "개발·테스트 네트워크 격리"],
  [/^scripts\/fixtures\/mock-dev-responses\.mjs$/i, "mock 응답 계약"],
  [/(^|\/)package-lock\.json$/i, "의존성 잠금"],
];

export function classifyFile(file) {
  const value = String(file || "").replace(/\\/g, "/");
  if (highStructurePatterns.some((p) => p.test(value))) return { level: "high", reason: "runtime/test/infra boundary" };
  if (!inertDocPattern.test(value) && highKeywordPattern.test(value)) {
    return { level: "high", reason: "payment/auth/db keyword at a path segment start" };
  }
  if (mediumPatterns.some((p) => p.test(value))) return { level: "medium", reason: "shared UI/state/API/routing code" };
  if (lowPatterns.some((p) => p.test(value))) return { level: "low", reason: "static/content/presentation change" };
  return { level: "medium", reason: "unclassified source/config change" };
}

export function riskOf(files) {
  const rows = files.map((file) => ({ file, ...classifyFile(file) }));
  const rank = { low: 1, medium: 2, high: 3 };
  const level = rows.reduce((current, row) => (rank[row.level] > rank[current] ? row.level : current), "low");
  return { level, rows };
}

/** 한 파일이 전체 회귀를 요구하는 이유. 해당 없으면 빈 문자열. */
export function deepVerificationReason(file) {
  const value = String(file || "").replace(/\\/g, "/");
  for (const [pattern, reason] of deepVerificationRules) {
    if (pattern.test(value)) return reason;
  }
  return "";
}

export function requiresDeepVerification(files) {
  const matches = [];
  for (const file of files) {
    const reason = deepVerificationReason(file);
    if (reason) matches.push({ file, reason });
  }
  return { required: matches.length > 0, matches };
}

// 스테이징 도달 감시는 전체 CI 위험도보다 좁다. 배포 설정·테스트 도구 변경은 PR 의
// critical 검증 대상이지만, 매시간 스테이징 도달까지 추적할 이유는 없다. 반대로 Worker
// 라우트는 결제·인증이 아니어도 주요 데이터 흐름이므로 감시한다.
const stagingWatchExcludedPatterns = [
  /^\.github\/workflows\//i,
  /(^|\/)wrangler\.(toml|jsonc?)$/i,
  /(^|\/)\.env/i,
  /^config\/env\.contract\.json$/i,
  /^scripts\/(deploy|release|rollback)/i,
  /^scripts\/lib\/(worker-deploy-base-guard|change-risk|verification-plan|mock-test-config)\.mjs$/i,
  /^scripts\/(check-changed|run-mock-tests|dev-with-(local|live)-auth|mock-dev-api)\.mjs$/i,
  /^scripts\/lib\/mock-(network-guard\.cjs|dev-settings\.mjs)$/i,
  /^scripts\/fixtures\/mock-dev-responses\.mjs$/i,
  /(^|\/)package-lock\.json$/i,
  // 검증기는 배포 산출물에 들어가지 않는다 — critical 검증 대상이지만 스테이징 도달까지 추적할 이유는 없다.
  /^scripts\/verify-paid-llm-delivery-contract\.mjs$/i,
  /^scripts\/verify-paid-llm-queue-coverage\.mjs$/i,
];

export function stagingWatchReason(file) {
  const value = String(file || "").replace(/\\/g, "/");
  if (/^worker\/routes\//i.test(value)) return "주요 Worker 데이터 흐름";
  if (stagingWatchExcludedPatterns.some((pattern) => pattern.test(value))) return "";
  const deepReason = deepVerificationReason(value);
  if (deepReason) return deepReason;
  if (!inertDocPattern.test(value) && highKeywordPattern.test(value)) return "결제·인증·권한·데이터 경계";
  return "";
}

export function requiresStagingWatch(files) {
  const matches = [];
  for (const file of files) {
    const reason = stagingWatchReason(file);
    if (reason) matches.push({ file, reason });
  }
  return { required: matches.length > 0, matches };
}

export function selfTest() {
  const levelCases = [
    // deploy-safe.mjs 와 check-changed.mjs 가 각각 고정해 두었던 케이스를 모두 옮겼다.
    ["styles/site.css", "low"],
    ["docs/guide.md", "low"],
    ["components/Button.tsx", "medium"],
    ["app/page.tsx", "medium"],
    ["worker/routes/payments.js", "high"],
    ["wrangler.toml", "high"],
    [".github/workflows/release.yml", "high"],
    // 테스트를 고쳤으면 테스트가 돌아야 한다. 이 두 줄이 없으면 규칙이 조용히 사라진다.
    ["__tests__/worker/per-use-proof-roundtrip.test.js", "high"],
    ["apps/toss/test/native-result-entry.test.mjs", "high"],
    ["__tests__/ui/fusion-fortune.static.test.js", "high"],

    // ── 🔴 키워드 경계. 이 블록이 사라지면 2026-09-06 이전 상태로 조용히 되돌아간다.
    // 왼쪽: 단어가 이어지므로 결제·인증이 아니다(오탐이었다).
    ["i18n/authored/shell-02.json", "low"],              // authored ≠ auth (PR #1645), 번역 원문은 low
    ["styles/accessibility.css", "low"],                 // accessibility ≠ access
    ["components/AccessibleModal.tsx", "medium"],        // Accessible ≠ Access
    ["scripts/kvstore.mjs", "medium"],                   // kvstore ≠ kv
    // 오른쪽: camelCase 로 이어져도 단어는 끝났다 — 내려가면 결제·인증이 무방비가 된다.
    // 이 넷은 deepVerificationRules 에 없어서 level 이 유일한 방어선이다.
    ["app/components/PaymentProcessingOverlay.tsx", "high"],
    ["app/components/AuthWidget.tsx", "high"],
    ["app/providers/UnlockProvider.tsx", "high"],
    ["app/feedback/_components/LoginGate.tsx", "high"],
    // 구조 패턴은 키워드 경계와 무관하게 그대로다.
    ["worker/lib/monthly-credit-store.js", "high"],
    // FLOW_V2 결제 시트·카탈로그(2026-12-19). 키워드가 없어 이 두 줄이 없으면 medium 으로 조용히 내려간다.
    ["app/consultations/[slug]/_flow-v2/PaymentSheet.tsx", "high"],
    ["lib/catalog/product-catalog.mjs", "high"],
    // 시트 소비처(STEP 5b) — 키워드가 없어 medium 으로 떨어지던 자리.
    ["app/checkout/YeongnyangiCheckout.tsx", "high"],
    ["app/checkout/CheckoutClient.tsx", "high"],
    ["app/fortune-chat/question/QuestionConsultClient.tsx", "high"],
    ["app/fortune-chat/consultation-api.ts", "high"],
    ["app/heukwol/HeukwolClient.tsx", "high"],
    ["src/features/fortune-tea-house/FortuneTeaHousePage.tsx", "high"],
    ["app/saju/compatibility/premium/SajuCompatPremiumClient.tsx", "high"],
    ["app/new-year-ai-consultation/NewYearAiClient.tsx", "high"],
    ["app/love-secret-ai/LoveSecretAiClient.tsx", "high"],
    ["src/features/master-love-codex/MasterLoveCodexPage.tsx", "high"],
    ["app/life-book-ai/LifeBookAiClient.tsx", "high"],
    ["app/fusion-fortune/FusionFortuneClient.tsx", "high"],
    ["app/naming-ai/NamingAiClient.tsx", "high"],
    ["src/features/neo-war-room/NeoOperationRoomPage.tsx", "high"],
    // 🔴 `migrations` 는 `migration` 뒤에 s 가 붙어 키워드 축에서 빠진다. 그래도 CI·배포는
    //    critical 이다 — deepVerificationRules 의 ^scripts/migrations/ 가 잡는다(아래 deepCases).
    //    두 축이 독립이라 이렇게 나뉘고, check-changed.mjs 도 그 축을 함께 본다.
    ["scripts/migrations/20260805-add-fortune-chat-indexes.mjs", "medium"],

    // ── 문서는 파일명에 결제·DB 단어가 들어도 런타임이 아니다.
    ["docs/handoff/mongo-m10-phase2-2026-09-06.md", "low"],
    ["docs/context/payment-gating.md", "low"],
    ["PAYMENT_POLICY.md", "low"],
    // 다만 구조 패턴 안의 문서는 여전히 high 다 — 문서 예외는 키워드 축에만 걸린다.
    ["worker/README.md", "high"],
  ];
  for (const [file, expected] of levelCases) {
    const actual = classifyFile(file).level;
    if (actual !== expected) throw new Error(`level(${file}) = ${actual}, expected ${expected}`);
  }

  const deepCases = [
    ["worker/routes/payments.js", true],
    ["worker/routes/auth.js", true],
    ["lib/payment/portone.ts", true],
    ["app/hooks/useCoinGate.ts", true],
    ["js/core/pass-verdict.js", true],
    ["app/consultations/[slug]/_flow-v2/PaymentSheet.tsx", true],
    ["app/consultations/[slug]/_flow-v2/startCheckout.ts", true],
    ["lib/catalog/checkout-adapters.mjs", true],
    ["app/checkout/YeongnyangiCheckout.tsx", true],
    ["app/checkout/CheckoutClient.tsx", true],
    ["app/fortune-chat/question/QuestionConsultClient.tsx", true],
    ["app/fortune-chat/consultation-api.ts", true],
    ["app/heukwol/HeukwolClient.tsx", true],
    ["src/features/fortune-tea-house/FortuneTeaHousePage.tsx", true],
    ["app/saju/compatibility/premium/page.tsx", true],
    ["app/new-year-ai-consultation/NewYearAiClient.tsx", true],
    ["app/love-secret-ai/LoveSecretAiClient.tsx", true],
    ["src/features/master-love-codex/MasterLoveCodexPage.tsx", true],
    ["app/life-book-ai/LifeBookAiClient.tsx", true],
    ["app/fusion-fortune/FusionFortuneClient.tsx", true],
    ["app/naming-ai/NamingAiClient.tsx", true],
    ["src/features/neo-war-room/NeoOperationRoomPage.tsx", true],
    ["app/checkout/checkout-copy.ts", false],
    ["app/consultations/[slug]/page.tsx", false],
    ["worker/lib/models.js", true],
    ["scripts/migrations/20260805-add-fortune-chat-indexes.mjs", true],
    [".github/workflows/cloudflare-pages-deploy.yml", true],
    ["wrangler.toml", true],
    ["config/env.contract.json", true],
    ["scripts/deploy-safe.mjs", true],
    ["scripts/lib/verification-plan.mjs", true],
    ["scripts/lib/mock-test-config.mjs", true],
    ["scripts/run-mock-tests.mjs", true],
    ["scripts/dev-with-local-auth.mjs", true],
    ["scripts/dev-with-live-auth.mjs", true],
    ["scripts/mock-dev-api.mjs", true],
    ["scripts/lib/mock-network-guard.cjs", true],
    ["scripts/lib/mock-dev-settings.mjs", true],
    ["scripts/fixtures/mock-dev-responses.mjs", true],
    ["package-lock.json", true],
    ["app/fusion-fortune/FusionResultThread.tsx", true],
    ["worker/lib/fusion-fortune.js", true],
    ["worker/routes/fusion-fortune.js", true],
    ["app/vedic-ai/page.tsx", true],
    ["app/hooks/usePaidResume.ts", true],
    ["app/components/service-packs/service-pack-client.ts", true],
    ["app/yeongnyangi/_components/Consultation.tsx", true],
    ["worker/yeongnyangi/payments/catalog.ts", true],
    ["worker/routes/paid-narrative-retry.js", true],
    ["worker/lib/consultation-recovery-registry.js", true],
    ["worker/lib/service-execution-task.js", true],
    ["scripts/verify-paid-llm-delivery-contract.mjs", true],
    ["scripts/verify-paid-llm-queue-coverage.mjs", true],
    ["worker/lib/payment-refund.js", true],
    ["worker/lib/consultation-delivery-refund.js", true],
    ["worker/lib/consultation-refund-state.js", true],
    ["worker/lib/checkpoint-refund-guard.js", true],
    ["worker/lib/coin-refund-eligibility.js", true],
    ["worker/lib/refund-delivery-protection.js", true],
    ["worker/lib/pass-consumption.js", true],
    ["worker/lib/refund-feature-alias.js", true],
    ["worker/lib/paid-delivery-stuck.js", true],
    ["worker/lib/consultation-recovery-task.js", true],
    ["worker/lib/paid-narrative-delivery.js", true],
    ["worker/yeoni-beauty/refund.js", true],
    ["worker/yeoni-beauty/work.js", true],
    ["worker/yeoni-beauty/billing.js", true],
    ["worker/yeoni-beauty/letter-v3-copy.js", false],
    // 아래는 level=high 여도 전체 회귀까지는 필요 없다. 이 구분이 두 축의 요점이다.
    ["worker/routes/fortune-tea-house.js", false],
    ["worker/routes/ziwei-ai.js", false],
    ["worker/lib/gemini.js", false],
    ["app/page.tsx", false],
    ["app/yeongnyangi/_components/NightHero.tsx", false],
    ["components/Button.tsx", false],
    ["styles/site.css", false],
    ["docs/guide.md", false],
    ["package.json", false],
  ];
  for (const [file, expected] of deepCases) {
    const actual = Boolean(deepVerificationReason(file));
    if (actual !== expected) throw new Error(`deepRequired(${file}) = ${actual}, expected ${expected}`);
  }

  // level 과 deepRequired 가 실제로 독립인지 고정한다.
  if (classifyFile("worker/routes/ziwei-ai.js").level !== "high") throw new Error("non-deep worker route must still be level=high");

  const combined = requiresDeepVerification(["docs/a.md", "worker/routes/payments.js"]);
  if (!combined.required || combined.matches.length !== 1) throw new Error("requiresDeepVerification must report only the matching file");

  const stagingCases = [
    ["styles/site.css", false],
    ["app/messages/page.tsx", false],
    ["styles/accessibility.css", false],
    [".github/workflows/pr-ci.yml", false],
    ["package-lock.json", false],
    ["app/components/AuthWidget.tsx", true],
    ["worker/routes/fortune-tea-house.js", true],
    ["worker/routes/payments.js", true],
    ["worker/lib/models.js", true],
    ["scripts/migrations/20260908-example.mjs", true],
    ["app/hooks/usePaidResume.ts", true],
    ["worker/lib/consultation-recovery-registry.js", true],
    ["scripts/verify-paid-llm-delivery-contract.mjs", false],
    ["scripts/verify-paid-llm-queue-coverage.mjs", false],
    ["worker/lib/paid-delivery-stuck.js", true],
    ["worker/lib/pass-consumption.js", true],
  ];
  for (const [file, expected] of stagingCases) {
    const actual = Boolean(stagingWatchReason(file));
    if (actual !== expected) throw new Error(`stagingWatch(${file}) = ${actual}, expected ${expected}`);
  }

  console.log(`[change-risk] self-test passed (${levelCases.length + deepCases.length + stagingCases.length} cases)`);
}

if (process.argv[1] && process.argv[1].replace(/\\/g, "/").endsWith("scripts/lib/change-risk.mjs")) {
  if (process.argv.includes("--self-test")) {
    try {
      selfTest();
    } catch (error) {
      console.error(`[change-risk] FAIL: ${error.message}`);
      process.exitCode = 1;
    }
  } else {
    const files = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
    if (!files.length) {
      console.error("Usage: node scripts/lib/change-risk.mjs <file...>  |  --self-test");
      process.exitCode = 1;
    } else {
      const risk = riskOf(files);
      const deep = requiresDeepVerification(files);
      console.log(`level=${risk.level} deepRequired=${deep.required}`);
      for (const row of risk.rows) console.log(`  ${row.level.padEnd(6)} ${row.file}`);
      for (const match of deep.matches) console.log(`  DEEP   ${match.file} (${match.reason})`);
    }
  }
}
