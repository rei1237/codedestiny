import { YEONI_BEAUTY_PRODUCT } from '../../lib/lifestyle/yeoni-beauty-contract.mjs';
import { FENG_SHUI_PRICE_KRW } from '../../lib/concept-consult/tiers.mjs';
import { NEO_EDUCATION_PRODUCT, NEO_EDUCATION_SETTINGS, canStartNeoEducationPurchase } from '../../lib/neo-education/product.mjs';
import { YEONI_BEAUTY_SALE_TERMS } from '../../lib/lifestyle/yeoni-beauty-sale.mjs';
import { CHAT_QUESTION_FISH, chatQuestionFeatureKey } from '../../lib/fortune/chat-products.js';
import { calculateMembershipCreditCost, normalizePaidFeaturePricingShape } from "./billing-policy.js";
import { isMusicTrackFeatureKey } from "../../lib/music-access-policy.js";
// saju-bundle-policy.js 도 이 파일에서 normalizePaidFeatureKey 를 가져온다(순환). 아래 두 값은 함수 안에서만 쓰므로
// 어느 쪽이 먼저 로드돼도 안전하다. 모듈 최상위에서 부르는 코드를 여기 두지 말 것.
import { SAJU_BUNDLE_FEATURE_KEY, isSajuBundleSaleClosed } from "./saju-bundle-policy.js";

// 러브 코드는 새 이용마다 결제한다. 과거 계정 해금은 저장된 기존 권한으로 계속 읽는다.
// 과거 결제/셸 키는 읽기 호환용 별칭으로만 유지한다.
export const LOVE_CODE_FEATURE_KEY = "love-code";
export const LOVE_CODE_PRODUCT_ID = "unlock.love-code";
export const LEGACY_LOVE_CODE_FEATURE_KEYS = Object.freeze(["loveSimulation", "openLoveSimulation"]);

export function isLegacyLoveCodeUnlockAlias(featureKey) {
  return LEGACY_LOVE_CODE_FEATURE_KEYS.includes(String(featureKey || "").trim());
}

function normalizeRegistryPricingEntry(entry = {}, fallbackAccessModel = "per_use") {
  const normalized = normalizePaidFeaturePricingShape(entry);
  const { forceDeduct: _legacyForceDeduct, ...policy } = normalized;
  return Object.freeze({
    ...policy,
    accessModel: String(policy.accessModel || fallbackAccessModel).trim() || fallbackAccessModel,
  });
}

function normalizeRegistryPricingTable(table = {}) {
  return Object.freeze(
    Object.fromEntries(
      Object.entries(table).map(([key, entry]) => [
        key,
        normalizeRegistryPricingEntry(entry, String(key).startsWith("unlock.") ? "unlock" : "per_use"),
      ]),
    ),
  );
}

function normalizeRegistryReasonCostTable(table = {}) {
  return Object.freeze(
    Object.fromEntries(
      Object.entries(table).map(([reason, value]) => {
        const entry = value && typeof value === "object"
          ? { ...value, reason: value.reason || reason }
          : { cost: value, reason };
        return [reason, normalizeRegistryPricingEntry(entry)];
      }),
    ),
  );
}

const INTERNAL_FRONTEND_FEATURE_KEYS = [
  "physiognomy-mayi-deep",
  "saju-career-style",
  "coin-gate-per-use",
  "openGeomancyOracle",
  "openJuyukModal",
  "openKemetModal",
  LOVE_CODE_FEATURE_KEY,
  "turtleIChing",
  "egyptOracle",
  "egyptian_oracle_ai_prompt",
  "geomancy",
  "stonehengeRunes",
  "premiumTarot",
  "tarot-year-fortune",
  "tarot-love-relationship",
  "tarot-reunion-reading",
  "tarot-myeongri-three-card",
  "tarot-mindscan",
  "tarot-celestial-harmony",
  "tarot-crystal-soul-reading",
  "tarot-numerology-reading",
  "tarot-prompt-maker",
  "tarot-prompt-maker-standard",
  "tarot-prompt-maker-deep",
  "tarot-prompt-maker-master",
  "maya-prompt-generator",
  "tarot-ijik",
  "royal-tea-oracle",
  "ifa-oracle",
  "neville-meditation",
  "cosmic-soul-meditation",
  "dream-psycho-analysis",
  "yoga-guru-per-use",
  "sukuyo-symbolic-comparison",
  "sukuyo-extreme-t-relationship",
  "sukuyo-relationship-encyclopedia",
  "sukuyo-nature-deep-dive",
  "sukuyo-past-life-reading",
  "sukuyo-monthly-fortune",
  "sukuyo-compatibility-ai",
  "astrology-ai-consultation",
  "neo-operation-room-consultation",
  "heukwol-warning-consultation",
  "sukyo_yearly_fortune_unlock",
  "compat-sukuyo-compatibility",
  "vedic-compatibility-per-use",
  "stonehenge-runes-single",
  "stonehenge-runes-triad",
  "stonehenge-runes-deep",
  "stonehenge-runes-yearly",
  "stonehenge-runes-ai-prompt",
  "animal-totem-basic",
  "animal-totem-deep",
  "animal-destiny-unlock",
  "saju-guardian-unlock",
  "daily-fortune-reading",
  "fortune-prompt-hub-generate",
  "dream-prompt-generator",
  "psychotest-reading",
  "mbti-animal-compat",
  "nakshatra-basic-reading",
  "destiny-bias-analyze",
  "destiny_meeting_place",
  "palm-reading-general",
  "palm-reading-ai-consult",
  "life-book-ai-consultation",
  "life-fortune-ai-consultation",
  "new-year-ai-consultation",
  "vedic-ai-consultation",
  "love-secret-ai-consultation",
  "saju-compat-premium",
  "saju-compat-light",
  "relationship-boundary-test",
  "master-love-codex",
  "master-love-codex-compat",
  "karma-destiny-ai-consultation",
  "premium-sibyl-dominator",
  "ziwei-ai-consultation",
  "ziwei-island-deep-report",
  "ziwei-island-palace-consult",
  "ziwei_decade_luck",
  "ziwei_love_deep",
  "ziwei_twelve_palaces",
  "ziwei_symbolic_layer",
  "ziwei_life_yearly_flow",
  "premium-fpti-report",
  "premium-naming-prompt",
  "premium-naming-report",
  "premium-sukuyo-compat-extra",
  "profile-card-manage",
  "rpt_specialCharmCard",
  "rpt_quantumCard",
  "rpt_healthReportCard",
  "rpt_skillTreeCard",
  "rpt_energyCoordCard",
  "rpt_villainCard",
  "rpt_secretHouseEntryCard",
  "fun.quantumLotto.ritualReport",
  "pet-saju-ai-consultation",
  "pet-compatibility-ai",
  // 영냥이 상품은 /checkout 호스트 페이지가 featureKey 로 결제창을 연다(아래 YEONGNYANGI_PAID_FEATURE_KEYS).
];

export const COIN_GATE_PER_USE_REASON_COSTS = Object.freeze({
  "애니멀 토템 리딩": 50,
  "십이운성 동물점 해금": 70,
  "사주 가디언 소환진 해금": 70,
  "사주 인생의 책 PDF 생성": 300,
  "인생의 책 생성 (12챕터)": 300,
  "인생의 책 생성 (13챕터)": 300,
  "시빌라 도미네이터 리포트": 70,
  "점성술 셜럭 시나스트리 궁합": 50,
  "점성술 직접 입력 시나스트리 궁합": 50,
  "자미두수 궁합 분석": 50,
  "사주 궁합 분석": 100,
  "숙요점 유명인 궁합": 100,
  "숙요점 궁합 분석": 50,
  "사주 신년운세 PDF 리포트 생성": 300,
  "사주 신년운세 AI 상담": 300,
  "운명의 업 생성": 300,
});

const RAW_FEATURE_KEY_REASON_COSTS = Object.freeze({
  "neville-meditation": Object.freeze({
    "openNevilleMeditationPage 30분 코스": 50,
    "openNevilleMeditationPage 60분 코스": 50,
  }),
  // 2026-05-30 09:11 `75b6820f3` 가 코스 가격을 2배로 올렸는데(30분 50→100, 60분 100→200)
  // 같은 날 06:49 `b79bfc405` 가 추가한 이 표는 함께 갱신되지 않았다. resolveByFeatureReason 이
  // resolveByFeatureKey 보다 먼저 타므로 이 표가 실제 차감액이고, 그동안 표시가(10,000·20,000원)의
  // 절반만 빠져나갔다. 2026-11-04 균일가로 두 코스 모두 50코인이다. 표시는 `home.tiles.price5000` 과 페이지 카드다.
  "cosmic-soul-meditation": Object.freeze({
    "openCosmicSoulMeditation 30분 코스": 50,
    "openCosmicSoulMeditation 60분 코스": 50,
  }),
  "yoga-guru-per-use": Object.freeze({
    "openYogaGuru 30분 코스": 50,
    "openYogaGuru 60분 코스": 50,
  }),
  "stonehenge-runes-ai-prompt": Object.freeze({
    "스톤헨지 룬 AI 질문문 생성": 50,
  }),
});

export const FEATURE_KEY_REASON_COSTS = Object.freeze(
  Object.fromEntries(
    Object.entries(RAW_FEATURE_KEY_REASON_COSTS).map(([featureKey, table]) => [
      featureKey,
      normalizeRegistryReasonCostTable(table),
    ]),
  ),
);

// 영냥이 책 상품은 Family 이용권 권리를 유지하고 월정석을 제휴 가치로 받는다.
// 일반 이용권은 제외하며 월정석은 1개당 10원으로 복원한다(2026-10-03 승인, 10-05 가격 전환).
// 2026-11-04 인상: 고등어 10,000원, 연어 15,000원, 광어 20,000원, 참치 30,000원, 모둠 50,000원, 오마카세 70,000원.
// Code Destiny 가격 정본. worker/yeongnyangi/payments/catalog.ts가 이 값을 읽는다.
const YEONGNYANGI_SYSTEMS = Object.freeze({
  saju: "사주", ziwei: "자미두수", sukuyo: "숙요", vedic: "베다점", astrology: "서양 점성술", tarot: "타로",
});
const YEONGNYANGI_FISH = Object.freeze({
  mackerel: ["고등어", 10000], salmon: ["연어", 15000], flounder: ["광어", 20000], tuna: ["참치", 30000],
});
const YEONGNYANGI_FUSIONS = Object.freeze([
  ["fusion-saju-ziwei", "사주 + 자미두수", "생선 모둠 세트", 50000],
  ["fusion-sukuyo-vedic", "숙요 + 베다점", "생선 모둠 세트", 50000],
  ["fusion-astrology-tarot", "서양 점성술 + 타로", "생선 모둠 세트", 50000],
  ["fusion-all", "사주 + 자미두수 + 숙요 + 베다점 + 서양 점성술 + 타로", "생선 오마카세", 70000],
]);
function buildYeongnyangiEntry(name, fishName, amountKRW, paymentScope) {
  return { cost: amountKRW / 100, amountKRW, reason: `영냥이 ${name} ${fishName}`, paymentScope, membershipCreditAllowed: true, membershipCreditMultiplier: 1 };
}
const YEONGNYANGI_RAW_PRICE_ENTRIES = Object.freeze(Object.fromEntries([
  ...Object.entries(YEONGNYANGI_SYSTEMS).flatMap(([system, name]) =>
    Object.entries(YEONGNYANGI_FISH).map(([fish, [fishName, amountKRW]]) =>
      [`yeongnyangi-${system}-${fish}`, buildYeongnyangiEntry(name, fishName, amountKRW, "direct_or_pass")])),
  ...YEONGNYANGI_FUSIONS.map(([slug, name, fishName, amountKRW]) =>
    [`yeongnyangi-${slug}`, buildYeongnyangiEntry(name, fishName, amountKRW, "direct_or_family")]),
]));
export const YEONGNYANGI_PAID_FEATURE_KEYS = Object.freeze(Object.keys(YEONGNYANGI_RAW_PRICE_ENTRIES));

const CHAT_QUESTION_PRICES = Object.fromEntries(CHAT_QUESTION_FISH.map(fish => {
  const [name, amountKRW] = YEONGNYANGI_FISH[fish];
  // Retain fortune-chat PASS/MONTHLY policy rather than copying Yeongnyangi rights.
  return [chatQuestionFeatureKey(fish), {cost:amountKRW/100, amountKRW, reason:'연이·네오 질문 상담 · '+name}];
}));
// 한 질문 상담(PAYMENT_POLICY.md). 웹 단건 결제로만 판다. 2026-12-28 부터 연이 세 키만 새 주문을 받는다.
// 장 수와 이어 묻기 횟수의 정본은 worker/yeongnyangi/fortune/ask/one-question.ts 이고, 여기 금액과 다르면 상품 조회가 실패한다.
const ONE_QUESTION_PRICES = Object.freeze({
  // 영냥이 세 키는 지우지 않는다. 이미 산 상담의 생성·이어 묻기·재열람·환불이 이 가격과 이름을 읽는다.
  "yeongnyangi-one-question-core": { saleEnabled: false, cost: 30, amountKRW: 3000, reason: "한 질문 상담 · 핵심 상담", paymentScope: "direct_only" },
  "yeongnyangi-one-question-flow": { saleEnabled: false, cost: 50, amountKRW: 5000, reason: "한 질문 상담 · 흐름 상담", paymentScope: "direct_only" },
  "yeongnyangi-one-question-deep": { saleEnabled: false, cost: 100, amountKRW: 10000, reason: "한 질문 상담 · 심층 상담", paymentScope: "direct_only" },
  // 연이의 한 질문 상담. 연이 상담 API(fc-<id>)로만 주문하고 이용권·월정석·꿀방울로 열리지 않는다.
  "fortune-chat-one-question-core": { saleEnabled: true, cost: 30, amountKRW: 3000, reason: "연이 한 질문 상담 · 핵심 상담", paymentScope: "direct_only" },
  "fortune-chat-one-question-flow": { saleEnabled: true, cost: 50, amountKRW: 5000, reason: "연이 한 질문 상담 · 흐름 상담", paymentScope: "direct_only" },
  "fortune-chat-one-question-deep": { saleEnabled: true, cost: 100, amountKRW: 10000, reason: "연이 한 질문 상담 · 심층 상담", paymentScope: "direct_only" },
});
// 2026-10-07 사용자 승인: 확인된 정적 저가 상품의 신규 결제는 1,000원. 과거 주문 스냅샷은 유지.
const RAW_FEATURE_KEY_PRICE_TABLE = Object.freeze({
  [NEO_EDUCATION_PRODUCT.key]: { cost: NEO_EDUCATION_SETTINGS.priceKRW / 100, amountKRW: NEO_EDUCATION_SETTINGS.priceKRW, reason: NEO_EDUCATION_PRODUCT.title, saleEnabled: canStartNeoEducationPurchase(), pricingStatus: 'configured' },
  "vedic-ai-consultation": { cost: 300, amountKRW: 30000, reason: "베다점 전문가 상담" },
  "physiognomy-compatibility": { cost: 50, reason: "관상 궁합 분석" },
  "physiognomy-pastlife-compatibility": { cost: 50, reason: "전생 관상 궁합 분석" },
  "physiognomy-ogwan-mole-deep": { cost: 50, reason: "오관·점 정밀 분석" },
  "physiognomy-mayi-deep": { cost: 100, amountKRW: 10000, reason: "연이의 마의상법 심층 관상" },
  "tarot-year-fortune": { cost: 50, amountKRW: 5000, reason: "십이지신 천운 타로" },
  "tarot-love-relationship": { cost: 50, reason: "우리는 무슨 사이? 타로 리딩" },
  "tarot-reunion-reading": { cost: 50, reason: "재회운 타로 리딩" },
  // 2026-11-05 승인: 세 장 풀이가 무료가 되어 신규 판매를 닫는다. 구매자 재개와 과거 주문 대조를 위해 키와 가격은 남긴다.
  "tarot-myeongri-three-card": { saleEnabled: false, cost: 50, reason: "명리학 타로 3장 스프레드" },
  "tarot-mindscan": { cost: 50, reason: "마인드 스캔 타로 리딩" },
  "tarot-celestial-harmony": { cost: 50, reason: "셀레스티얼 하모니 타로 리딩" },
  "tarot-crystal-soul-reading": { cost: 50, reason: "크리스탈 소울 타로 리딩" },
  "tarot-numerology-reading": { cost: 50, reason: "수비학 타로 리딩" },
  // 타로 오라클 상담은 카드 수 구간마다 별도 서비스키를 둔다(찻집 타로 3카드/5카드와 같은 패턴).
  // 구간 매핑 정본은 lib/tarot/oracle-consultation-pricing.mjs 이고, 서버는 제출된 카드 수에서
  // 그 키를 직접 역산한다 — 클라이언트가 보낸 티어를 믿지 않는다.
  // 🔴 1~4장은 기존 키를 재사용한다(결제 이력·감사 스크립트가 붙어 있다). ₩5,000 → ₩3,000 인하.
  "tarot-prompt-maker": { cost: 50, amountKRW: 5000, reason: "타로 오라클 상담 (1~4카드)" },
  "tarot-prompt-maker-standard": { cost: 50, amountKRW: 5000, reason: "타로 오라클 상담 (5~7카드)" },
  "tarot-prompt-maker-deep": { cost: 50, amountKRW: 5000, reason: "타로 오라클 상담 (8~10카드)" },
  "tarot-prompt-maker-master": { cost: 50, amountKRW: 5000, reason: "타로 오라클 상담 (11~14카드)" },
  "maya-prompt-generator": { cost: 50, reason: "마야점 상담 프롬프트 생성" },
  "tarot-ijik": { cost: 50, reason: "이직 타로 리딩" },
  "royal-tea-oracle": { cost: 30, reason: "영국 홍차점 리딩" },
  "ifa-oracle": { cost: 30, reason: "IFÀ 오라클 리딩" },
  "neville-meditation": { cost: 50, reason: "네빌 명상 실습" },
  "cosmic-soul-meditation": { cost: 50, reason: "코스믹 소울 명상" },
  "dream-psycho-analysis": { cost: 50, amountKRW: 5000, reason: "정신분석 해몽" },
  "yoga-guru-per-use": { cost: 50, reason: "요가 구루 30분 코스" },
  "fortune-tea-house-tarot-consultation": { cost: 50, amountKRW: 5000, reason: "운명 찻집 타로 상담 (3카드)" },
  "fortune-tea-house-tarot-five-consultation": { cost: 70, amountKRW: 7000, reason: "운명 찻집 타로 프리미엄 상담 (5카드)" },
  "fortune-tea-house-saju-consultation": { cost: 100, amountKRW: 10000, reason: "운명의 찻집 · 연이 사주 상담" },
  "fortune-tea-house-saju-joint-consultation": { cost: 150, amountKRW: 15000, reason: "연이·네오 공동 사주 상담" },
  "fortune-tea-house-saju-compatibility-consultation": { cost: 100, amountKRW: 10000, reason: "운명 찻집 사주 궁합 상담" },
  "fortune-tea-house-sukuyo-compatibility-consultation": { cost: 100, amountKRW: 10000, reason: "운명 찻집 숙요점 궁합 상담" },
  "sukuyo-symbolic-comparison": { cost: 50, reason: "숙요 인연 레이더" },
  "sukuyo-extreme-t-relationship": { cost: 50, reason: "극T 관계 회로 확장" },
  "sukuyo-relationship-encyclopedia": { cost: 50, reason: "숙요 인연 도감" },
  "sukuyo-nature-deep-dive": { cost: 50, reason: "본성 심화 해석" },
  "sukuyo-past-life-reading": { cost: 50, reason: "숙요 전생 인연 리딩" },
  "sukuyo-monthly-fortune": { cost: 50, reason: "월별 숙요 운세 확장" },
  "sukuyo-compatibility-ai": { cost: 300, amountKRW: 30000, reason: "숙요점 궁합 전문가 상담" },
  "sukyo_yearly_fortune_unlock": { cost: 50, reason: "숙요점 1년운 전체 해석 잠금 해제" },
  "compat-astro-synastry": { cost: 50, reason: "점성술 셜럭 시나스트리 궁합" },
  "compat-astro-direct-synastry": { cost: 50, reason: "점성술 직접 입력 시나스트리 궁합" },
  "compat-ziwei-compatibility": { cost: 50, reason: "자미두수 궁합 분석" },
  // 🔴 2026-11-20 기본 궁합 무료 전환으로 **신규 판매 종료**. 키·가격은 기존 구매자 재열람(/api/saju-compat-basic)·
  //    결제 대기 재개·환불 조회가 참조하므로 유지한다. 새 결제는 saju-compat-premium(10,000원)이 받는다.
  "compat-saju-compatibility": { saleEnabled: false, cost: 50, reason: "사주 궁합 분석" },
  "compat-sukuyo-compatibility": { cost: 50, reason: "숙요점 궁합 분석" },
  "vedic-compatibility-per-use": { cost: 50, reason: "베다점 궁합 분석" },
  "nakshatra-compat": { cost: 50, amountKRW: 5000, reason: "나크샤트라 동서 통합 궁합" },
  "nakshatra-ai-consultation": { cost: 300, amountKRW: 30000, reason: "나크샤트라 결정판 전문가 심화 상담" },
  "nakshatra-muhurta": { cost: 50, amountKRW: 5000, reason: "나크샤트라 택일(무후르타)" },
  "nakshatra-vvip-codex": { cost: 50, amountKRW: 5000, reason: "나크샤트라 결정판 VVIP 통합서" },
  // 🔴 2026-09 무료화로 **판매 중단**. 키와 가격은 과거 주문·환불·리뷰 자격 조회가 참조하므로
  //    그대로 남긴다(같은 계약의 선례: palm-reading-ai-consult). 새 결제는 아래 리포트 키가 받는다.
  "human-design-chart": { cost: 100, amountKRW: 10000, reason: "휴먼 디자인 바디그래프" },
  // 휴먼 디자인 프리미엄 리포트 — 무료 차트 위에서 여는 25,000자 개인 분석 + PDF.
  // 🔴 100코인을 넘기지 말 것. PASS_LIMITS.vvip = 100 이라 넘는 순간 VVIP 이용권 커버를 잃는다.
  "human-design-report": { cost: 50, amountKRW: 5000, reason: "휴먼 디자인 프리미엄 리포트" },
  "destiny-compass-crossroads": { cost: 50, amountKRW: 5000, reason: "운명의 갈림길 기운 비교" },
  "destiny-compass-life-voyage": { cost: 50, amountKRW: 5000, reason: "삶의 항로 안내" },
  "destiny-compass-future-sim": { cost: 50, amountKRW: 5000, reason: "미래 시뮬레이션 안내" },
  "destiny-compass-deep-report": { cost: 50, amountKRW: 5000, reason: "운명의 지도 심층 리포트" },
  "pet-saju-ai-consultation": { cost: 50, amountKRW: 5000, reason: "반려동물 사주 AI 심층 리포트" },
  "pet-compatibility-ai": { cost: 50, amountKRW: 5000, reason: "반려동물 궁합 분석" },
  // 컨셉 상담(lib/concept-consult/registry.mjs). saleFlag: 그 env 플래그가 켜진 요청에서만 팔린다 —
  // env 를 넘기지 않는 결제 입구는 닫힌 채다(billing-feature-registry.js assertFeatureEnabled).
  "concept-nine-charm": { cost: 50, amountKRW: 5000, reason: "홀림 사주", saleFlag: "CONCEPT_CONSULT_V1" },
  "concept-money-bowl": { cost: 50, amountKRW: 5000, reason: "돈그릇", saleFlag: "CONCEPT_CONSULT_V1" },
  "concept-marriage-secret": { cost: 50, amountKRW: 5000, reason: "결혼 비책", saleFlag: "CONCEPT_CONSULT_V1" },
  "concept-reunion-reading": { cost: 50, amountKRW: 5000, reason: "재회 판독", saleFlag: "CONCEPT_CONSULT_V1" },
  "concept-success-path": { cost: 50, amountKRW: 5000, reason: "뭘 하면 나는 성공할까?", saleFlag: "CONCEPT_CONSULT_V1" },
  "concept-saju-tier": { cost: 50, amountKRW: 5000, reason: "뭘 하면 나는 성공할까? (이전 풀이)", saleFlag: "CONCEPT_CONSULT_V1" },
  "concept-crush-reading": { cost: 50, amountKRW: 5000, reason: "썸 판독", saleFlag: "CONCEPT_CONSULT_V1" },
  "concept-slump-reading": { cost: 50, amountKRW: 5000, reason: "권태기 판독", saleFlag: "CONCEPT_CONSULT_V1" },
  "concept-noble-and-foe": { cost: 50, amountKRW: 5000, reason: "귀인과 악연", saleFlag: "CONCEPT_CONSULT_V1" },
  "concept-egypt-oracle": { cost: 99, amountKRW: 9900, reason: "열두 신의 신탁", saleFlag: "CONCEPT_CONSULT_V1" },
  "concept-feng-shui": { cost: FENG_SHUI_PRICE_KRW / 100, amountKRW: FENG_SHUI_PRICE_KRW, reason: "풍수 인테리어", saleFlag: "CONCEPT_CONSULT_V1" },
  openJuyukModal: { cost: 30, reason: "주역 거북점 리딩" },
  openKemetModal: { cost: 30, reason: "이집트 신탁 리딩" },
  openGeomancyOracle: { cost: 50, reason: "지오맨시 오라클 리딩" },
  [LOVE_CODE_FEATURE_KEY]: { cost: 50, amountKRW: 5000, reason: "러브 코드 1회 이용" },
  turtleIChing: { cost: 30, reason: "주역 거북점 리딩" },
  egyptOracle: { cost: 30, reason: "이집트 신탁 리딩" },
  "egyptian_oracle_ai_prompt": { cost: 50, reason: "이집트 신탁 AI 질문 프롬프트 생성" },
  geomancy: { cost: 50, reason: "지오맨시 오라클 리딩" },
  stonehengeRunes: { cost: 30, reason: "스톤헨지 룬 리딩" },
  "stonehenge-runes-single": { cost: 30, reason: "스톤헨지 룬 1-룬 리딩" },
  "stonehenge-runes-triad": { cost: 30, reason: "스톤헨지 룬 3-룬 리딩" },
  "stonehenge-runes-deep": { cost: 30, reason: "스톤헨지 룬 5-룬 리딩" },
  "stonehenge-runes-yearly": { cost: 30, reason: "스톤헨지 룬 12-룬 리딩" },
  "stonehenge-runes-ai-prompt": { cost: 50, reason: "스톤헨지 룬 AI 질문문 생성" },
  "animal-totem-basic": { cost: 50, reason: "애니멀 토템 리딩" },
  "animal-totem-deep": { cost: 50, reason: "애니멀 토템 심화 리딩" },
  "animal-destiny-unlock": { cost: 70, amountKRW: 7000, reason: "십이운성 동물점 해금" },
  "saju-guardian-unlock": { cost: 30, amountKRW: 3000, reason: "사주 가디언 소환진 해금" },
  "daily-fortune-reading": { cost: 30, amountKRW: 3000, reason: "오늘의 운세 티저 해석" },
  // 꿀방울(매일 출석 1개, 5일 연속 보너스 +4)이 없을 때의 대체 결제. 1회 생성 = 1건.
  "fortune-prompt-hub-generate": { cost: 30, amountKRW: 3000, reason: "운세 프롬프트 1회 생성" },
  "dream-prompt-generator": { cost: 30, amountKRW: 3000, reason: "꿈해몽 티저 해석" },
  "psychotest-reading": { cost: 30, amountKRW: 3000, reason: "심리테스트 티저 해석" },
  "mbti-animal-compat": { cost: 30, amountKRW: 3000, reason: "MBTI 동물 궁합 티저 해석" },
  "nakshatra-basic-reading": { cost: 30, amountKRW: 3000, reason: "나크샤트라 티저 해석" },
  "destiny-bias-analyze": { cost: 50, amountKRW: 5000, reason: "최애운명 케미 분석" },
  destiny_meeting_place: { cost: 50, amountKRW: 5000, reason: "사주로 보는 인연의 장소 1회 분석" },
  premiumTarot: { cost: 100, reason: "프리미엄 타로 리딩" },
  // 손금은 Gemini Vision 판독(손당 1회) + 심층 해석까지 한 번에 제공하는 단일 상품이다.
  // 구 palm-reading-ai-consult(별도 5,000원)는 기본 분석에 통합돼 더 이상 호출되지 않지만,
  // 과거 주문·환불 이력이 참조하므로 키와 가격은 그대로 남긴다.
  "palm-reading-general": { cost: 50, reason: "손금 정밀 판독 + 심층 해석" },
  "palm-reading-ai-consult": { cost: 100, reason: "손금 전문가 상담 생성" },
  "life-book-ai-consultation": { cost: 300, amountKRW: 30000, reason: "인생의 책" },
  // 인생 총운은 분량이 3배(30,000자 vs 10,000자)라 2026-08-01 부터 별도 SKU 로 분리했다.
  "life-fortune-ai-consultation": { cost: 300, amountKRW: 30000, reason: "인생 총운 전문가 상담" },
  "astrology-ai-consultation": { cost: 300, amountKRW: 30000, reason: "점성술 전문가 상담" },
  "neo-operation-room-consultation": { cost: 300, amountKRW: 30000, reason: "네오의 팩폭 작전실" },
  "heukwol-warning-consultation": { cost: 500, amountKRW: 50000, reason: "흑월의 경고" },
  [YEONI_BEAUTY_PRODUCT.key]: { cost: YEONI_BEAUTY_PRODUCT.priceKRW / 100, amountKRW: YEONI_BEAUTY_PRODUCT.priceKRW, reason: YEONI_BEAUTY_PRODUCT.title, paymentScope: 'direct_or_pass', membershipCreditAllowed: true, saleEnabled: Boolean(YEONI_BEAUTY_SALE_TERMS) },
  "neo-email-consultation": { cost: 300, amountKRW: 30000, sajuAddonKRW: 10000, ziweiAddonKRW: 20000, chartAddonKRW: 20000, reason: "네오에게 물어봐 · 질문 1개", paymentScope: "direct_only", saleEnabled: true },
  "saju_ai_question_prompt": { cost: 50, reason: "사주 전문가 상담 결과 생성" },
  "ziwei_ai_prompt_generator": { cost: 50, reason: "자미두수 AI 질문 프롬프트 생성" },
  "astrology_ai_prompt_generator": { cost: 50, reason: "점성술 AI 질문 프롬프트 생성" },
  "vedic_ai_prompt_generator": { cost: 50, reason: "베다 점성술 AI 질문 프롬프트 생성" },
  "sukuyo_ai_prompt_generator": { cost: 50, reason: "숙요점 전문가 상담" },
  "vedic_prashna_prompt": { cost: 50, reason: "프라슈나 프롬프트" },
  // 베다 기본 해석 — 차트·라그나·나크샤트라·현재 마하다샤까지는 무료 미리보기이고,
  // 성향·관계·재물·다샤·에너지·심화 6탭 본문과 상세 8종이 이 키로 잠긴다.
  // 결정론 산출(LLM 미사용)이라 재열람이 전제 → 회당이 아니라 영구 해금이다.
  "vedic_basic_reading": { cost: 50, reason: "베다 점성술 기본 해석 해금" },
  "astro_career_talent_deep": { cost: 50, reason: "점성술 커리어·재능 정밀 분석" },
  "astro_talent_attraction_deep": { cost: 50, reason: "점성술 재능과 끌림 심화 분석" },
  "astro_relationship_deep": { cost: 50, reason: "점성술 관계·끌림 심화 분석" },
  "astro_growth_shadow_deep": { cost: 50, reason: "점성술 과제와 변화 심화 리딩" },
  "astro_basic_deep_pack": { cost: 50, reason: "점성술 기본 차트 심층 패키지" },
  "astro_stellar_career_room": { cost: 50, reason: "점성술 봉인된 별의 방 일과 역할" },
  "astro_stellar_talent_room": { cost: 50, reason: "점성술 봉인된 별의 방 재능과 끌림" },
  "astro_stellar_relationship_room": { cost: 50, reason: "점성술 봉인된 별의 방 관계의 문" },
  "astro_stellar_growth_room": { cost: 50, reason: "점성술 봉인된 별의 방 과제와 변화" },
  "astro_monthly_transit": { cost: 50, reason: "점성술 월간 트랜짓 운세" },
  "astro_yearly_transit": { cost: 50, reason: "점성술 앞으로 12개월 흐름" },
  "new-year-ai-consultation": { cost: 300, amountKRW: 30000, reason: "신년운세" },
  "love-secret-ai-consultation": { cost: 300, amountKRW: 30000, reason: "연애 비책" },
  // 2026-11-20 사주 고급 궁합(사용자 승인): 두 사람 명식의 결정적 계산 + LLM 4장. 기존 compat-saju-compatibility 와 별개 SKU다.
  "saju-compat-premium": { cost: 100, amountKRW: 10000, reason: "사주 고급 궁합" },
  // 2026-11-26 사주 라이트 궁합(사용자 지시, 11-11 계산형 무료 결정의 예외): 사주 화면 기본 궁합의 정적 전체 풀이. LLM 없음.
  //    옛 compat-saju-compatibility(판매 종료) 와 별개 SKU다. 월정석은 MOONSTONE_MIN_PRODUCT_KRW 로 자동 제외.
  "saju-compat-light": { cost: 30, amountKRW: 3000, reason: "사주 라이트 궁합" },
  "love-code": { cost: 50, amountKRW: 5000, accessModel: "per_use", reason: "러브 코드 1회 이용" },
  // 대상자 1인의 관계 경계 성향을 매 회차 분석하는 상담이다. 영구 해금으로 등록하면
  // 다른 출생 정보까지 재열람되는 정책 오류가 생기므로 회당 결제 목록에만 둔다.
  "relationship-boundary-test": { cost: 50, amountKRW: 5000, reason: "그 사람의 바람끼 테스트 1회" },
  // 마스터 인연의 서 (MASTER_LOVE_CODEX) — 사주×자미두수 융합 20챕터 5만자 전자책. 연애 비책과 달리
  // 사주 단독이 아니라 명식+명반을 함께 근거로 삼는다. 개인/궁합 두 SKU 로 나뉘며 궁합은 상대 명식·명반까지
  // 4개 차트를 프롬프트에 담아 입력 비용이 대략 2배다.
  // 2026-10-12 개인 10,000 → 30,000원, 궁합 30,000 → 50,000원(사용자 승인, docs/context/payment-gating.md 같은 날짜 절).
  "master-love-codex": { cost: 300, amountKRW: 30000, reason: "마스터 인연의 서" },
  "master-love-codex-compat": { cost: 500, amountKRW: 50000, reason: "마스터 인연의 서 · 궁합" },
  "ziwei-ai-consultation": { cost: 300, amountKRW: 30000, reason: "자미두수 전문가 상담" },
  // 2026-10-02 10,000 → 5,000원(사용자 승인, docs/context/payment-gating.md 같은 날짜 절).
  "ziwei-island-palace-consult": { saleEnabled: false, cost: 100, amountKRW: 10000, reason: "운명의 섬 12궁 심층 상담" },
  // 운명의 섬 정적 심층 리포트 — LLM 미사용, 1회 결제 후 계정 단위 영구 해금(UNLOCK)
  "ziwei-island-deep-report": { saleEnabled: false, cost: 50, amountKRW: 5000, reason: "운명의 섬 12궁 심층 리포트 해금" },
  // 심화 자미두수 PDF (ZIWEI_DEEP_PDF) — 회당 결제 LLM 15챕터 심층 PDF 리포트
  "ziwei-deep-pdf": { cost: 300, amountKRW: 30000, reason: "심화 자미두수 PDF 심층 리포트 생성" },
  "karma-destiny-ai-consultation": { cost: 300, amountKRW: 30000, reason: "운명의 업 전문가 상담" },
  // 연이 운명 상담 — 무료 횟수(비회원 1회 + 계정 3회)를 모두 쓴 뒤부터 회당 결제.
  // 전용 "대화권" 재화를 폐지하고 표준 회당 결제로 옮긴 자리다(2026-08-07).
  "fortune-chat-consultation": { cost: 50, amountKRW: 5000, reason: "연이 운명 상담 1회" },
  ...CHAT_QUESTION_PRICES,
  ...ONE_QUESTION_PRICES,
  // 초융합 운세 — 여섯 체계 6장 + 영역별 8장을 다섯 마스터가 엮는 장편 리딩. 500코인이라 건당 상한
  // (PASS_LIMITS: standard 50 · premium 100 · vvip 200)을 넘어 **family 등급만** 커버한다.
  // family 는 건당 상한이 없고 월 누적 한도(MONTHLY_PASS_LIMITS.family = 5,000코인 = 500,000원)
  // 만 적용된다. 횟수 제한은 없다 — FAMILY_PREMIUM_MIN_COIN_COST 와 "이용권 기간당 10회"는
  // 2026-08-24 에 폐지된 제도이고 그 상수는 레포에 존재하지 않는다(2026-09-03 정정).
  // 전수 가드: scripts/verify-billing-pass-policy.mjs 의 "family must cover every paid service".
  "fusion-fortune-consultation": { cost: 500, amountKRW: 50000, reason: "초융합 심층 리딩" },
  "premium-sibyl-dominator": { cost: 200, reason: "시빌라 연간 대비 리포트" },
  "ziwei_decade_luck": { cost: 50, reason: "자미두수 대한 흐름 해금" },
  "ziwei_love_deep": { cost: 50, reason: "자미두수 부부궁 심화 상담 해금" },
  "ziwei_twelve_palaces": { cost: 50, reason: "자미두수 12궁 정밀 해설 해금" },
  "ziwei_symbolic_layer": { cost: 50, reason: "자미두수 상징 보조층 해금" },
  "ziwei_life_yearly_flow": { cost: 50, reason: "자미두수 생애 총론과 연간 흐름 해금" },
  "premium-fpti-report": { cost: 50, reason: "FPTI 프리미엄 리포트 생성" },
  tetogen_deep_report: { cost: 50, reason: "테토 에겐 상세 리포트 해금" },
  "premium-naming-prompt": { cost: 300, amountKRW: 30000, reason: "사주 맞춤 작명 프롬프트 생성" },
  "premium-sukuyo-compat-extra": { cost: 50, reason: "숙요점 정밀 궁합 확장 분석" },
  // 2026-10-10 5,000원 → 1,000원. 정본은 profile-card-mutation-policy.js(PROFILE_CARD_DELETE_COST_*)이며 값이 같아야 한다.
  // 무료 구간(≤10코인) 가격이지만 앱에서 무료 통과하지 않는다(app-store-pricing.js APP_PAID_LOW_PRICE_FEATURE_KEYS).
  "profile-card-manage": { cost: 10, amountKRW: 1000, reason: "프로필 카드 추가/수정/삭제" },
  // 2026-10-11 천원 운세: 결정론(LLM 없음) 재미 리포트 3종은 1,000원이다. "천원 운세" 이름의 근거이므로
  // 가격을 바꾸면 app/yeongnyangi/1000-won-fortune/ 빌드 가드가 멈춘다. 앱(Google Play)은 ₩1,000 SKU 가 없어 실패 폐쇄.
  rpt_specialCharmCard: { cost: 10, amountKRW: 1000, reason: "나의 매력 클래스 영구 해금" },
  rpt_quantumCard: { cost: 100, amountKRW: 10000, reason: "퀀텀 명리 엔진 영구 해금" },
  rpt_healthReportCard: { cost: 50, reason: "명리 헬스 리포트 영구 해금" },
  rpt_skillTreeCard: { cost: 10, amountKRW: 1000, reason: "인생 스킬 트리 영구 해금" },
  rpt_energyCoordCard: { cost: 70, amountKRW: 7000, reason: "사주로 보는 여행지 영구 해금" },
  rpt_villainCard: { cost: 50, amountKRW: 5000, reason: "빌런 블랙리스트 영구 해금" },
  rpt_secretHouseEntryCard: { cost: 50, amountKRW: 5000, reason: "시크릿 하우스 영구 해금" },
  "fun.quantumLotto.ritualReport": { cost: 10, amountKRW: 1000, accessModel: "per_use", reason: "달빛 럭키 리추얼 리포트 1회" },
  ...YEONGNYANGI_RAW_PRICE_ENTRIES,
});

export const FEATURE_KEY_PRICE_TABLE = normalizeRegistryPricingTable(RAW_FEATURE_KEY_PRICE_TABLE);

/** 결제 범위 `direct_only`: 이용권·월정석 모두 불가, 단건 결제(카드·카카오페이)만. 정본 판정은 이 함수 하나. */
export const PAYMENT_SCOPE_DIRECT_ONLY = "direct_only";
export const PAYMENT_SCOPE_DIRECT_OR_FAMILY = "direct_or_family";
/** 모든 이용권이 건당 상한·남은 한도 안에서 열 수 있는 상담(2026-11-05 꿀단지 통합). 판정은 evaluatePassCoverage 하나다. */
export const PAYMENT_SCOPE_DIRECT_OR_PASS = "direct_or_pass";
export const MOONSTONE_MIN_PRODUCT_KRW = 10000;

export function meetsMoonstoneMinimum(amountKRW) {
  return Number.isSafeInteger(amountKRW) && amountKRW >= MOONSTONE_MIN_PRODUCT_KRW;
}

/**
 * 사주 영구 묶음(2026-11-04): 묶음과 묶음 포함·판매 종료 키(isSajuBundleSaleClosed)는 이용권·월정석 대상이 아니다.
 * 묶음은 단건 결제로만 사고(29,000원), 포함 키는 신규 개별 판매가 닫혔다. 가격행은 그대로 두고 판정만 모은다 —
 * 과거 구매 증빙 비교·환불·확정이 같은 행을 쓰기 때문이다. 이 판정 하나가 getPaidFeaturePaymentPolicy, 카탈로그의
 * passExcluded·monthlyExcluded, 이용권 커버리지 목록(pass-cost-catalog)을 함께 끈다.
 */
export function isDirectOnlyPaidFeatureKey(featureKey) {
  const key = normalizePaidFeatureKey(featureKey);
  if (!key) return false;
  if (key === SAJU_BUNDLE_FEATURE_KEY || isSajuBundleSaleClosed(key)) return true;
  return FEATURE_KEY_PRICE_TABLE[key]?.paymentScope === PAYMENT_SCOPE_DIRECT_ONLY;
}

/** 이용권 중 Family만 허용한다. 월정석 예외는 getPaidFeaturePaymentPolicy가 판정한다. */
export function isDirectOrFamilyPaidFeatureKey(featureKey) {
  const key = normalizePaidFeatureKey(featureKey);
  return Boolean(key) && FEATURE_KEY_PRICE_TABLE[key]?.paymentScope === PAYMENT_SCOPE_DIRECT_OR_FAMILY;
}

/** 생선 상담: 일반 이용권도 건당 상한 안이면 허용한다. */
export function isDirectOrPassPaidFeatureKey(featureKey) {
  const key = normalizePaidFeatureKey(featureKey);
  return Boolean(key) && FEATURE_KEY_PRICE_TABLE[key]?.paymentScope === PAYMENT_SCOPE_DIRECT_OR_PASS;
}

/**
 * 상담 요청 하나가 자기 결제 증빙을 갖는 상품: 영구 해금·월 구독·코인 결제가 없다.
 * direct_or_family 와 direct_or_pass 는 이용권 등급 판정만 다르고 이 성질은 같다.
 */
export function isConsultationFundedPaidFeatureKey(featureKey) {
  return isDirectOrFamilyPaidFeatureKey(featureKey) || isDirectOrPassPaidFeatureKey(featureKey);
}

/** 표시·견적·실차감·증빙이 공유하는 기능별 월정석 정본. */
export function calculatePaidFeatureMembershipCreditCost(featureKey, coinCost) {
  const spec = FEATURE_KEY_PRICE_TABLE[normalizePaidFeatureKey(featureKey)];
  const multiplier = Number(spec?.membershipCreditMultiplier || 1);
  return calculateMembershipCreditCost(coinCost ?? spec?.cost) * multiplier;
}

/** Optional web-KRW discount. The price-release registry enables this by restoring multiplier=1.
 * Zero keeps the existing checkout unchanged; quantities and KRW are never accepted from a client quote.
 * Leave at least 1,000 KRW for the PG; a fully covered consultation uses the existing moonstone method.
 */
export function quoteYeongnyangiMoonstoneDiscount(featureKey, quantity = 0) {
  const spec = FEATURE_KEY_PRICE_TABLE[normalizePaidFeatureKey(featureKey)];
  if (!Number.isSafeInteger(quantity) || quantity < 0) throw new RangeError('INVALID_MOONSTONE_QUANTITY');
  if (!quantity) return null;
  if (getPaidFeaturePaymentPolicy(featureKey).monthlyExcluded
    || !YEONGNYANGI_PAID_FEATURE_KEYS.includes(featureKey) || !spec?.membershipCreditAllowed
    || spec.membershipCreditMultiplier !== 1) throw new RangeError('MOONSTONE_DISCOUNT_UNAVAILABLE');
  return calculateMoonstoneDiscount(spec.amountKRW,calculatePaidFeatureMembershipCreditCost(featureKey),quantity);
}

export function calculateMoonstoneDiscount(listPriceKRW, fullCost, quantity) {
  if (!Number.isSafeInteger(quantity) || quantity<1 || !Number.isSafeInteger(fullCost) || fullCost<1
    || !Number.isSafeInteger(listPriceKRW) || listPriceKRW<1000) throw new RangeError('INVALID_MOONSTONE_QUANTITY');
  const unitKRW = listPriceKRW / fullCost;
  const discountKRW = quantity * unitKRW;
  const payableKRW = listPriceKRW - discountKRW;
  if (!Number.isSafeInteger(discountKRW) || !Number.isSafeInteger(payableKRW) || payableKRW < 1000)
    throw new RangeError('MOONSTONE_DISCOUNT_LIMIT');
  return { quantity, unitKRW, discountKRW, listPriceKRW, payableKRW };
}

export function getPaidFeaturePaymentPolicy(featureKey) {
  const key = normalizePaidFeatureKey(featureKey);
  const spec = FEATURE_KEY_PRICE_TABLE[key] || Object.values(PIG_COIN_UNLOCK_PRODUCTS).find(item => item.featureKey === key);
  const directOnly = isDirectOnlyPaidFeatureKey(featureKey);
  const familyPassOnly = isDirectOrFamilyPaidFeatureKey(featureKey);
  const monthlyExcluded = !meetsMoonstoneMinimum(spec?.amountKRW)
    || directOnly || (isConsultationFundedPaidFeatureKey(featureKey) && spec?.membershipCreditAllowed !== true);
  return {
    paymentScope: String(spec?.paymentScope || ""),
    directOnly, familyPassOnly, monthlyExcluded,
    membershipCreditMultiplier: Number(spec?.membershipCreditMultiplier || 1),
    allowedPaymentMethods: familyPassOnly
      ? ["FAMILY", "DIRECT_KRW", ...(!monthlyExcluded ? ["MOONLIGHT_STONE"] : [])]
      : directOnly ? ["DIRECT_KRW"] : ["PASS", "DIRECT_KRW", ...(!monthlyExcluded ? ["MOONLIGHT_STONE"] : [])],
  };
}

const RAW_PIG_COIN_UNLOCK_PRODUCTS = Object.freeze({
  "unlock.saju-career-style": { featureKey: "saju-career-style", cost: 50, amountKRW: 5000, reason: "나의 일 스타일 리포트 해금" },
  // 2026-11-04 사주 영구 묶음. 포함 키 목록·판매 종료 정본은 saju-bundle-policy.js. 앱 SKU 는 cd_content_tier_19(Play Console 수동 등록 전까지 앱 결제 503).
  "unlock.saju_lifetime_bundle": { featureKey: "saju_lifetime_bundle", cost: 290, amountKRW: 29000, reason: "라이트 사주 풀이" },
  [LOVE_CODE_PRODUCT_ID]: {
    featureKey: LOVE_CODE_FEATURE_KEY,
    cost: 50,
    amountKRW: 5000,
    accessModel: "per_use",
    reason: "러브 코드 1회 이용",
  },
  "unlock.section_daewun": { featureKey: "section_daewun", cost: 200, amountKRW: 20000, reason: "Section daewun unlock" },
  "unlock.section_summary": { featureKey: "section_summary", cost: 100, amountKRW: 10000, reason: "Section summary unlock" },
  "unlock.section_compat": { featureKey: "section_compat", cost: 100, reason: "Section compat unlock" },
  "unlock.flower_fc": { featureKey: "flower-fc", cost: 50, reason: "Destiny flower atelier full unlock" },
  "unlock.olympus_fc": { featureKey: "olympus-fc", cost: 50, reason: "Olympus profile unlock" },
  "unlock.rpg_character": { featureKey: "rpgCharacter", cost: 50, reason: "RPG character unlock" },
  "unlock.travel_destiny": { featureKey: "travelDestiny", cost: 70, amountKRW: 7000, reason: "Travel destiny unlock" },
  "unlock.health_report": { featureKey: "healthReport", cost: 50, reason: "Health report unlock" },
  // Legacy compatibility only. The standalone Fortune Planner never reads or charges this entry.
  "unlock.saju_diary": { featureKey: "sajuDiary", cost: 100, reason: "Saju diary unlock" },
  "unlock.saju_guardian": { featureKey: "saju-guardian-unlock", cost: 30, amountKRW: 3000, reason: "사주 가디언 소환진 해금" },
  "unlock.tetogen_deep_report": { featureKey: "tetogen_deep_report", cost: 50, reason: "테토 에겐 상세 리포트 해금" },
  "unlock.secret_house_episodes": { featureKey: "secretHouseEpisodes", cost: 50, reason: "Secret house episodes unlock" },
  "unlock.premium_divination_pack": { featureKey: "premiumDivinationPack", cost: 300, reason: "Premium divination pack unlock" },
  "unlock.ziwei_decade_luck": { featureKey: "ziwei_decade_luck", cost: 50, reason: "자미두수 대한 흐름 해금" },
  "unlock.ziwei_love_deep": { featureKey: "ziwei_love_deep", cost: 50, reason: "자미두수 부부궁 심화 상담 해금" },
  "unlock.ziwei_twelve_palaces": { featureKey: "ziwei_twelve_palaces", cost: 50, reason: "자미두수 12궁 정밀 해설 해금" },
  "unlock.ziwei_symbolic_layer": { featureKey: "ziwei_symbolic_layer", cost: 50, reason: "자미두수 상징 보조층 해금" },
  "unlock.ziwei_life_yearly_flow": { featureKey: "ziwei_life_yearly_flow", cost: 50, reason: "자미두수 생애 총론과 연간 흐름 해금" },
  "unlock.nakshatra_lord_report": { featureKey: "nakshatra-lord-report", cost: 50, reason: "나크샤트라 지배성 심화 리포트 해금" },
  "unlock.nakshatra_dasha_map": { featureKey: "nakshatra-dasha-map", cost: 50, reason: "나크샤트라 다샤 인생지도 해금" },
  "unlock.vedic_basic_reading": { featureKey: "vedic_basic_reading", cost: 50, reason: "베다 점성술 기본 해석 해금" },
});

export const PIG_COIN_UNLOCK_PRODUCTS = normalizeRegistryPricingTable(RAW_PIG_COIN_UNLOCK_PRODUCTS);

// 드리프트 검출기이지 영구 기록이 아니다 — 의도한 개정이면 기준선도 함께 옮긴다.
// 개정 이력:
//  · 2026-09-01 번들 해금 5종(unlock.all_paid_saju · premium_astrology · premium_sukuyo ·
//    premium_veda · premium_naming) 삭제. 어느 화면도 이 키로 결제를 시작하지 않아
//    Play SKU 두 개(cd_content_tier_11 ₩39,000 · cd_content_tier_13 ₩70,000)만 남기고 있었다.
//    __tests__/worker/paid-feature-registry.legacy-65de451.test.js 의 사본과 항상 짝으로 고친다.
//  · 2026-09-12 premium_ziwei(200코인) 삭제. 자미두수 심화 화면이 "명반 무료 열람"으로 전환되면서
//    클라이언트가 이 코인게이트를 아예 거치지 않게 됐고(navigateToZiweiChart 는 무조건 직행),
//    안 쓰는 가격표만 남아 있었다. 과거 결제 조회용 PERSISTENT_UNLOCK_KEY_SET(fortune.js)
//    키는 human-design-chart 선례대로 남긴다.
//  · 2026-09-30 대운 신규 해금 3,000원 → 5,000원. 기존 구매권은 유지하고 월정석·이용권 소비는 정가 환산을 따른다.
const RAW_LEGACY_UNLOCK_PRODUCTS_65DE451 = Object.freeze({
  "unlock.section_daewun": { featureKey: "section_daewun", cost: 50, amountKRW: 5000, reason: "Section daewun unlock" },
  "unlock.section_summary": { featureKey: "section_summary", cost: 50, amountKRW: 5000, reason: "Section summary unlock" },
  "unlock.section_compat": { featureKey: "section_compat", cost: 30, reason: "Section compat unlock" },
  "unlock.flower_fc": { featureKey: "flower-fc", cost: 10, reason: "Destiny flower atelier full unlock" },
  "unlock.olympus_fc": { featureKey: "olympus-fc", cost: 10, reason: "Olympus profile unlock" },
  "unlock.rpg_character": { featureKey: "rpgCharacter", cost: 30, reason: "RPG character unlock" },
  "unlock.travel_destiny": { featureKey: "travelDestiny", cost: 50, amountKRW: 5000, reason: "Travel destiny unlock" },
  "unlock.health_report": { featureKey: "healthReport", cost: 30, reason: "Health report unlock" },
  "unlock.saju_diary": { featureKey: "sajuDiary", cost: 100, reason: "Saju diary unlock" },
  "unlock.secret_house_episodes": { featureKey: "secretHouseEpisodes", cost: 30, reason: "Secret house episodes unlock" },
  "unlock.premium_divination_pack": { featureKey: "premiumDivinationPack", cost: 300, reason: "Premium divination pack unlock" },
});
export const LEGACY_UNLOCK_PRODUCTS_65DE451 = normalizeRegistryPricingTable(RAW_LEGACY_UNLOCK_PRODUCTS_65DE451);

// 2026-10-12 프리미엄 가격 개편에서 신규 판매가만 변경한 상품들.
// LEGACY_UNLOCK_PRODUCTS_65DE451은 과거 구매 증빙 비교용으로 그대로 보존한다.
const APPROVED_UNLOCK_REPRICE_PRODUCT_IDS = new Set([
  "unlock.section_daewun", "unlock.section_summary", "unlock.section_compat",
  "unlock.flower_fc", "unlock.olympus_fc", "unlock.rpg_character",
  "unlock.travel_destiny", "unlock.health_report", "unlock.secret_house_episodes",
]);

export const UNLOCK_PRODUCT_BY_FEATURE_KEY = Object.freeze(
  Object.values(PIG_COIN_UNLOCK_PRODUCTS).reduce((acc, spec) => {
    const key = String(spec?.featureKey || "").trim();
    if (key && spec?.accessModel === "unlock" && !acc[key]) acc[key] = spec;
    return acc;
  }, Object.create(null)),
);

export const PAID_FEATURE_BILLING_TYPES = Object.freeze({
  PER_USE: "per_use",
  UNLOCK: "unlock",
  PDF: "pdf",
});

const PER_USE_PAID_FEATURE_KEY_LIST = Object.freeze([
  NEO_EDUCATION_PRODUCT.key,
  YEONI_BEAUTY_PRODUCT.key,
  "physiognomy-compatibility",
  "physiognomy-pastlife-compatibility",
  "physiognomy-ogwan-mole-deep",
  "physiognomy-mayi-deep",
  "tarot-year-fortune",
  "tarot-love-relationship",
  "tarot-reunion-reading",
  "tarot-myeongri-three-card",
  "tarot-mindscan",
  "tarot-celestial-harmony",
  "tarot-crystal-soul-reading",
  "tarot-numerology-reading",
  "tarot-prompt-maker",
  "tarot-prompt-maker-standard",
  "tarot-prompt-maker-deep",
  "tarot-prompt-maker-master",
  "maya-prompt-generator",
  "tarot-ijik",
  "royal-tea-oracle",
  "ifa-oracle",
  "neville-meditation",
  "cosmic-soul-meditation",
  "dream-psycho-analysis",
  "yoga-guru-per-use",
  "flower-studio-per-use",
  "fortune-tea-house-tarot-consultation",
  "fortune-tea-house-tarot-five-consultation",
  "fortune-tea-house-saju-consultation",
  "fortune-tea-house-saju-joint-consultation",
  "fortune-tea-house-saju-compatibility-consultation",
  "fortune-tea-house-sukuyo-compatibility-consultation",
  "sukuyo-symbolic-comparison",
  "sukuyo-past-life-reading",
  "sukuyo-monthly-fortune",
  "sukuyo-compatibility-ai",
  "astrology-ai-consultation",
  "neo-operation-room-consultation",
  "heukwol-warning-consultation",
  "neo-email-consultation",
  "compat-astro-synastry",
  "compat-astro-direct-synastry",
  "compat-ziwei-compatibility",
  "compat-saju-compatibility",
  "compat-sukuyo-compatibility",
  "vedic-compatibility-per-use",
  "nakshatra-compat",
  "nakshatra-ai-consultation",
  "nakshatra-muhurta",
  "nakshatra-vvip-codex",
  // 🔴 회당 결제다. `unlock.` 접두를 붙이거나 PERSISTENT_UNLOCK_KEY_SET 에 넣지 말 것 —
  //    그러면 1회 결제로 모든 출생 데이터가 열린다. 같은 출생 데이터의 재열람은
  //    humanDesignCalculations 아카이브가 영수증 역할을 해서 처리한다.
  //    (차트 자체는 2026-09 부터 무료다. 이 키는 과거 이력 조회용으로 남아 있다.)
  "human-design-chart",
  // 🔴 리포트도 회당 결제다. LLM 생성물이고 **출생 데이터마다 별개 상품**이라
  //    unlock 으로 넣으면 1회 결제로 모든 프로필의 리포트가 열린다
  //    (sukuyo-past-life-reading 이 같은 이유로 회당 결제다).
  "human-design-report",
  "openJuyukModal",
  "openKemetModal",
  "openGeomancyOracle",
  "turtleIChing",
  "egyptOracle",
  "egyptian_oracle_ai_prompt",
  "geomancy",
  "stonehengeRunes",
  "stonehenge-runes-single",
  "stonehenge-runes-triad",
  "stonehenge-runes-deep",
  "stonehenge-runes-yearly",
  "stonehenge-runes-ai-prompt",
  "animal-totem-basic",
  "animal-totem-deep",
  "daily-fortune-reading",
  "fortune-prompt-hub-generate",
  "dream-prompt-generator",
  "psychotest-reading",
  "mbti-animal-compat",
  "nakshatra-basic-reading",
  "destiny-bias-analyze",
  "destiny_meeting_place",
  "love-code",
  "relationship-boundary-test",
  "fun.quantumLotto.ritualReport",
  "premiumTarot",
  "palm-reading-general",
  "palm-reading-ai-consult",
  "saju_ai_question_prompt",
  "new-year-ai-consultation",
  "vedic-ai-consultation",
  "love-secret-ai-consultation",
  "saju-compat-premium",
  // 두 사람 입력마다 새로 계산하는 궁합 → 회당 결제(영구 해금 아님).
  "saju-compat-light",
  "master-love-codex",
  "master-love-codex-compat",
  "life-book-ai-consultation",
  "life-fortune-ai-consultation",
  "karma-destiny-ai-consultation",
  "fortune-chat-consultation",
  ...CHAT_QUESTION_FISH.map(chatQuestionFeatureKey),
  ...Object.keys(ONE_QUESTION_PRICES),
  "fusion-fortune-consultation",
  "ziwei-ai-consultation",
  "ziwei-island-palace-consult",
  "premium-naming-prompt",
  "ziwei-deep-pdf",
  "ziwei_ai_prompt_generator",
  "astrology_ai_prompt_generator",
  "vedic_ai_prompt_generator",
  "sukuyo_ai_prompt_generator",
  "vedic_prashna_prompt",
  "astro_monthly_transit",
  "premium-sukuyo-compat-extra",
  "destiny-compass-crossroads",
  "destiny-compass-life-voyage",
  "destiny-compass-future-sim",
  // 매번 새로 생성되는 개인화 리포트 → 회당 결제(영구 잠금해제 아님).
  "destiny-compass-deep-report",
  "pet-saju-ai-consultation",
  "pet-compatibility-ai",
  "concept-nine-charm",
  "concept-money-bowl",
  "concept-marriage-secret",
  "concept-reunion-reading",
  "concept-success-path",
  "concept-saju-tier",
  "concept-crush-reading",
  "concept-slump-reading",
  "concept-noble-and-foe",
  "concept-egypt-oracle",
  "concept-feng-shui",
  "profile-card-manage",
  // 영냥이 책은 매번 새로 생성되는 장문 리포트 → 회당 결제. 언락 테이블에 넣지 않는다.
  ...YEONGNYANGI_PAID_FEATURE_KEYS,
]);

const PDF_PAID_FEATURE_KEY_LIST = Object.freeze([]);

const EXTRA_UNLOCK_PAID_FEATURE_KEY_LIST = Object.freeze([
  "premium-sibyl-dominator",
  "section_daewun",
  "section_summary",
  "section_compat",
  "animal-destiny-unlock",
  "saju-guardian-unlock",
  "nakshatra-lord-report",
  "nakshatra-dasha-map",
  "ziwei-island-deep-report",
  "rpt_specialCharmCard",
  "rpt_quantumCard",
  "rpt_healthReportCard",
  "rpt_skillTreeCard",
  "rpt_energyCoordCard",
  "rpt_villainCard",
  "rpt_secretHouseEntryCard",
  "astro_career_talent_deep",
  "astro_talent_attraction_deep",
  "astro_relationship_deep",
  "astro_growth_shadow_deep",
  "astro_basic_deep_pack",
  "astro_stellar_career_room",
  "astro_stellar_talent_room",
  "astro_stellar_relationship_room",
  "astro_stellar_growth_room",
  // 앞으로 12개월 흐름 — 출생 차트와 실제 천체력으로 결정론 산출(LLM 미사용). 롤링 12개월을 계정에 영구 해금(A유형).
  "astro_yearly_transit",
  "sukyo_yearly_fortune_unlock",
  "sukuyo-relationship-encyclopedia",
  "sukuyo-nature-deep-dive",
  // 극T 관계 회로 확장 — 사주에서 결정론으로 산출되는 고정 콘텐츠(LLM 미사용)라 재열람이 전제.
  // 회당 결제로 등록돼 있었으나 클라는 영구 해금으로 동작해 양쪽이 어긋나 있었고, 그 탓에
  // 서버가 unlockedFeatures 를 기록하지 않아 새로고침하면 결제한 잠금이 다시 닫혔다.
  // 인연 도감·운명의 섬 심층 리포트와 같은 A유형으로 맞춘다.
  "sukuyo-extreme-t-relationship",
  "premium-fpti-report",
]);

export const PER_USE_PAID_FEATURE_KEYS = Object.freeze([...PER_USE_PAID_FEATURE_KEY_LIST].sort());
export const PDF_PAID_FEATURE_KEYS = Object.freeze([...PDF_PAID_FEATURE_KEY_LIST].sort());
export const UNLOCK_PAID_FEATURE_KEYS = Object.freeze(
  Array.from(new Set([
    ...Object.keys(UNLOCK_PRODUCT_BY_FEATURE_KEY),
    ...EXTRA_UNLOCK_PAID_FEATURE_KEY_LIST,
  ])).sort(),
);

/* 🔴 영구 해금 키의 신원 단위. **모든 영구 해금 키는 둘 중 정확히 한 곳에 있어야 한다**
   (assertUnlockScopeClassification · scripts/verify-unlock-scope-classification.mjs 가 막는다).
   - 출생 기반: "계정 + 생년월일(birthKey) + 콘텐츠" 단위. 저장된 ProfileCard 의 출생 정보로만 열린다.
     같은 계정·같은 출생 정보 프로필끼리 공유하고, 출생 정보를 고치면 다시 잠긴다(worker/lib/birth-key.js).
   - 계정 기반: 출생 정보와 무관한 상품(음원·도감·캐릭터·일기 등). 종전대로 계정 전체에 열린다.
   새 영구 해금 키를 추가할 때 어느 쪽인지 정하지 않으면 검증이 실패한다(fail-closed). */
const BIRTH_SCOPED_UNLOCK_FEATURE_KEY_LIST = Object.freeze([
  "saju-career-style",
  "saju_lifetime_bundle",
  "section_summary",
  "section_daewun",
  "section_compat",
  "rpt_specialCharmCard",
  "rpt_quantumCard",
  "rpt_healthReportCard",
  "rpt_skillTreeCard",
  "rpt_energyCoordCard",
  "rpt_villainCard",
  "rpt_secretHouseEntryCard",
  "ziwei_decade_luck",
  "ziwei_love_deep",
  "ziwei_twelve_palaces",
  "ziwei_symbolic_layer",
  "ziwei_life_yearly_flow",
  "ziwei-island-deep-report",
  "sukyo_yearly_fortune_unlock",
  "sukuyo-relationship-encyclopedia",
  "sukuyo-nature-deep-dive",
  "sukuyo-extreme-t-relationship",
  "nakshatra-lord-report",
  "nakshatra-dasha-map",
  "vedic_basic_reading",
  "astro_career_talent_deep",
  "astro_talent_attraction_deep",
  "astro_relationship_deep",
  "astro_growth_shadow_deep",
  "astro_basic_deep_pack",
  "astro_stellar_career_room",
  "astro_stellar_talent_room",
  "astro_stellar_relationship_room",
  "astro_stellar_growth_room",
  "astro_yearly_transit",
  "animal-destiny-unlock",
  "saju-guardian-unlock",
  "premium-sibyl-dominator",
  "premium-fpti-report",
  "travelDestiny",
  "healthReport",
]);

const ACCOUNT_SCOPED_UNLOCK_FEATURE_KEY_LIST = Object.freeze([
  "flower-fc",
  "olympus-fc",
  "rpgCharacter",
  "sajuDiary",
  "secretHouseEpisodes",
  "premiumDivinationPack",
  "tetogen_deep_report",
]);

export const BIRTH_SCOPED_UNLOCK_FEATURE_KEYS = Object.freeze([...BIRTH_SCOPED_UNLOCK_FEATURE_KEY_LIST].sort());
export const ACCOUNT_SCOPED_UNLOCK_FEATURE_KEYS = Object.freeze([...ACCOUNT_SCOPED_UNLOCK_FEATURE_KEY_LIST].sort());
const BIRTH_SCOPED_UNLOCK_FEATURE_KEY_SET = new Set(BIRTH_SCOPED_UNLOCK_FEATURE_KEYS);
const ACCOUNT_SCOPED_UNLOCK_FEATURE_KEY_SET = new Set(ACCOUNT_SCOPED_UNLOCK_FEATURE_KEYS);

/** featureKey(별칭 포함)가 출생 정보 단위 영구 해금인가. 연도 접미사(sukyo_yearly_fortune_unlock:2027)도 본다. */
export function isBirthScopedUnlockFeatureKey(featureKey) {
  const raw = String(featureKey || "").trim();
  if (!raw) return false;
  const base = raw.includes(":") ? raw.slice(0, raw.indexOf(":")) : raw;
  const key = normalizePaidFeatureKey(base) || base;
  return BIRTH_SCOPED_UNLOCK_FEATURE_KEY_SET.has(key);
}

/** 계정 배열(unlockedFeatures/paidFeatures)에서 출생 기반 키를 뺀다 — 그 배열은 프로필을 모른다. */
export function withoutBirthScopedUnlockKeys(keys = []) {
  return (Array.isArray(keys) ? keys : []).filter((key) => !isBirthScopedUnlockFeatureKey(key));
}

/** 분류 누락·중복을 찾는다. 문제 목록을 돌려주며, 비어 있으면 통과다. */
export function findUnlockScopeClassificationProblems(unlockKeys = UNLOCK_PAID_FEATURE_KEYS) {
  const problems = [];
  for (const key of unlockKeys) {
    if (isMusicTrackFeatureKey(key)) continue; // 음원은 계정 기반(출생 정보와 무관)
    const birth = BIRTH_SCOPED_UNLOCK_FEATURE_KEY_SET.has(key);
    const account = ACCOUNT_SCOPED_UNLOCK_FEATURE_KEY_SET.has(key);
    if (birth && account) problems.push(`${key}: classified as both birth and account scoped`);
    if (!birth && !account) problems.push(`${key}: unlock key has no birth/account scope classification`);
  }
  const unlockSet = new Set(unlockKeys);
  for (const key of [...BIRTH_SCOPED_UNLOCK_FEATURE_KEYS, ...ACCOUNT_SCOPED_UNLOCK_FEATURE_KEYS]) {
    if (!unlockSet.has(key)) problems.push(`${key}: classified but not an unlock paid feature key`);
  }
  return problems;
}

export function assertUnlockScopeClassification() {
  const problems = findUnlockScopeClassificationProblems();
  if (problems.length) throw new Error(`Unlock scope classification drift:\n${problems.join("\n")}`);
  return true;
}

const PER_USE_PAID_FEATURE_KEY_SET = new Set(PER_USE_PAID_FEATURE_KEYS);
const PDF_PAID_FEATURE_KEY_SET = new Set(PDF_PAID_FEATURE_KEYS);
const UNLOCK_PAID_FEATURE_KEY_SET = new Set(UNLOCK_PAID_FEATURE_KEYS);

export function getPaidFeatureBillingType(featureKey) {
  const key = normalizePaidFeatureKey(featureKey);
  if (!key) return "";
  if (isMusicTrackFeatureKey(key)) return PAID_FEATURE_BILLING_TYPES.UNLOCK;
  if (UNLOCK_PAID_FEATURE_KEY_SET.has(key)) return PAID_FEATURE_BILLING_TYPES.UNLOCK;
  if (PDF_PAID_FEATURE_KEY_SET.has(key)) return PAID_FEATURE_BILLING_TYPES.PDF;
  if (PER_USE_PAID_FEATURE_KEY_SET.has(key)) return PAID_FEATURE_BILLING_TYPES.PER_USE;
  const registryPrice = Number(FEATURE_KEY_PRICE_TABLE[key]?.cost);
  return Number.isFinite(registryPrice) && registryPrice > 0 ? PAID_FEATURE_BILLING_TYPES.PER_USE : "";
}

export function isPerUsePaidFeatureKey(featureKey) {
  return getPaidFeatureBillingType(featureKey) === PAID_FEATURE_BILLING_TYPES.PER_USE;
}

export function isUnlockPaidFeatureKey(featureKey) {
  return getPaidFeatureBillingType(featureKey) === PAID_FEATURE_BILLING_TYPES.UNLOCK;
}

export const PAID_FEATURE_KEY_ALIASES = Object.freeze({
  loveSimulation: LOVE_CODE_FEATURE_KEY,
  openLoveSimulation: LOVE_CODE_FEATURE_KEY,
  "saju_ai_prompt_generator": "saju_ai_question_prompt",
  "openjuyuk": "openJuyukModal",
  "openkemet": "openKemetModal",
  "opengeomancy": "openGeomancyOracle",
  "turtle-iching": "turtleIChing",
  "egypt-oracle": "egyptOracle",
  "egypt-oracle-ai-prompt": "egyptian_oracle_ai_prompt",
  "kemet-ai-prompt": "egyptian_oracle_ai_prompt",
  openRuneOracle: "stonehengeRunes",
  openAnimalTotemModal: "animal-totem-basic",
  openSajuGuardianPage: "saju-guardian-unlock",
  openSajuAnimalPage: "saju-guardian-unlock",
  openTarotLoveModal: "tarot-love-relationship",
  openTarotReunionModal: "tarot-reunion-reading",
  openTarotYearFortuneModal: "tarot-year-fortune",
  showTarotFinalInterpretation: "tarot-myeongri-three-card",
  startMindScanTarot: "tarot-mindscan",
  openMindScanTarot: "tarot-mindscan",
  openTarotMindScanModal: "tarot-mindscan",
  openCelestialHarmony: "tarot-celestial-harmony",
  // 🔴 아틀리에의 실제 상품은 영구 해금 `flower-fc` 하나다(1만원). 2026-08-23 에 홈 타일 4장을
  //    한 장으로 합치면서 회당 결제 `flower-studio-per-use` 는 청구처가 0곳이 됐고, 2026-08-24 에
  //    레지스트리에서도 지웠다. 셸에는 액션 이름 4개가 그대로 남아 있으므로 별칭은 유지하되
  //    가리키는 곳을 실제 상품으로 돌린다 — 지우면 액션 이름이 곧 키가 되어 가격을 잃는다.
  openDestinyFlowerStudio: "flower-fc",
  openAstrologyFlowerStudio: "flower-fc",
  openJamidusuFlowerStudio: "flower-fc",
  openSukuyoFlowerStudio: "flower-fc",
  openOlympusOracleModal: "olympus-fc",
  startCrystalSoulTarot: "tarot-crystal-soul-reading",
  openCrystalSoulTarot: "tarot-crystal-soul-reading",
  openTarotCrystalSoulModal: "tarot-crystal-soul-reading",
  startIjikTarot: "tarot-ijik",
  openIjikTarot: "tarot-ijik",
  openRoyalTeaOracle: "royal-tea-oracle",
  openIfaOracle: "ifa-oracle",
  openNevilleMeditationPage: "neville-meditation",
  openCosmicSoulMeditation: "cosmic-soul-meditation",
  openPsychoDreamModal: "dream-psycho-analysis",
  psychoDreamStartAnalysis: "dream-psycho-analysis",
  openYogaGuru: "yoga-guru-per-use",
  generateSibylDominatorReport: "premium-sibyl-dominator",
  openSibylDominator: "premium-sibyl-dominator",
  "sibyl-dominator": "premium-sibyl-dominator",
  "sibyl-dominator-report": "premium-sibyl-dominator",
  "premium-sibyl-dominator-report": "premium-sibyl-dominator",
  gotoZiweiPremium: "ziwei-ai-consultation",
  "ziwei-ai-prompt": "ziwei_ai_prompt_generator",
  "karma-destiny-ai": "karma-destiny-ai-consultation",
  "karma-destiny-ai-consultation": "karma-destiny-ai-consultation",
  openKarmaDestinyAi: "karma-destiny-ai-consultation",
  premium_fpti_report: "premium-fpti-report",
  generateFptiDeepReport: "premium-fpti-report",
  openFptiDeepReport: "premium-fpti-report",
  "tetogen-deep-report": "tetogen_deep_report",
  tetogenDeepReport: "tetogen_deep_report",
  openTetogenDeepReport: "tetogen_deep_report",
  gotoAstrologyPremium: "astrology-ai-consultation",
  gotoNeoOperationRoom: "neo-operation-room-consultation",
  "neo-operation-room": "neo-operation-room-consultation",
  "neo-operation-room-consultation": "neo-operation-room-consultation",
  gotoSukuyoPremium: "sukuyo-compatibility-ai",
  "extreme-t-relationship-circuit": "sukuyo-extreme-t-relationship",
  gotoVedicPremium: "vedic-ai-consultation",
  "vedic-ai-consultation": "vedic-ai-consultation",
  vedicAiConsultation: "vedic-ai-consultation",
  gotoNamingPremium: "premium-naming-prompt",
  openNamingPromptModal: "premium-naming-prompt",
  naming_prompt: "premium-naming-prompt",
  namingPrompt: "premium-naming-prompt",
  premiumNamingPrompt: "premium-naming-prompt",
  premium_naming_prompt: "premium-naming-prompt",
  premium_naming_report: "premium-naming-prompt",
  "premium-naming-report": "premium-naming-prompt",
});

const PAID_FEATURE_KEY_ALIAS_LOOKUP = Object.freeze(
  Object.entries(PAID_FEATURE_KEY_ALIASES).reduce((acc, [alias, canonical]) => {
    const direct = String(alias || "").trim();
    const target = String(canonical || "").trim();
    if (direct && target) {
      acc[direct] = target;
      acc[direct.toLowerCase()] = target;
    }
    return acc;
  }, Object.create(null)),
);

export function normalizePaidFeatureKey(rawKey) {
  const key = String(rawKey || "").trim();
  if (!key) return "";

  return PAID_FEATURE_KEY_ALIAS_LOOKUP[key] || PAID_FEATURE_KEY_ALIAS_LOOKUP[key.toLowerCase()] || key;
}

export function resolveFeatureReasonCost(featureKey, reason) {
  const key = normalizePaidFeatureKey(featureKey);
  const reasonText = String(reason || "").trim();
  if (!key || !reasonText) return null;

  const table = FEATURE_KEY_REASON_COSTS[key] || null;
  if (!table) return null;

  const matched = normalizePaidFeaturePricingShape(table[reasonText] || {});
  if (!Number.isFinite(matched.cost) || matched.cost <= 0) return null;
  return matched.cost;
}

export function listLegacyUnlockBaselineMismatches() {
  return Object.entries(LEGACY_UNLOCK_PRODUCTS_65DE451)
    .filter(([productId]) => !APPROVED_UNLOCK_REPRICE_PRODUCT_IDS.has(productId))
    .map(([productId, expected]) => {
      const actual = PIG_COIN_UNLOCK_PRODUCTS[productId] || null;
      if (!actual) {
        return {
          productId,
          issue: "missing",
          expected,
        };
      }

      const expectedCost = Number(expected.cost);
      const actualCost = Number(actual.cost);
      const expectedFeatureKey = String(expected.featureKey || "").trim();
      const actualFeatureKey = String(actual.featureKey || "").trim();
      const expectedReason = String(expected.reason || "").trim();
      const actualReason = String(actual.reason || "").trim();

      const isDifferent = (
        expectedCost !== actualCost
        || expectedFeatureKey !== actualFeatureKey
        || expectedReason !== actualReason
      );

      if (!isDifferent) return null;

      return {
        productId,
        issue: "changed",
        expected,
        actual: {
          featureKey: actualFeatureKey,
          cost: actualCost,
          reason: actualReason,
          accessModel: String(actual.accessModel || "per_use"),
        },
      };
    })
    .filter(Boolean);
}

export function listServerPricedFeatureKeys() {
  const pricedRegistryKeys = Object.entries(FEATURE_KEY_PRICE_TABLE)
    .filter(([, entry]) => Number(entry?.cost) > 0)
    .map(([key]) => key);
  const keys = new Set([
    "coin-gate-per-use",
    ...pricedRegistryKeys,
    ...Object.keys(UNLOCK_PRODUCT_BY_FEATURE_KEY),
    ...Object.keys(PAID_FEATURE_KEY_ALIASES),
  ]);
  return Array.from(keys).sort();
}

export const FRONTEND_PAID_FEATURE_KEYS = Object.freeze(
  Array.from(new Set([...INTERNAL_FRONTEND_FEATURE_KEYS, ...YEONGNYANGI_PAID_FEATURE_KEYS])).sort(),
);
