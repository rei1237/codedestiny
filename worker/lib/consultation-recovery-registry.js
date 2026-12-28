export const CONSULTATION_RECOVERY_ADAPTERS = Object.freeze([
  ['astrology-ai', 'AstrologyAiConsultation', { 'llmMeta.resumeBody': { $exists: true } }],
  ['vedic-ai', 'VedicAiConsultation', { 'llmMeta.resumeBody': { $exists: true } }],
  ['ziwei-ai', 'ZiweiAiConsultation', { serviceType: 'ziwei-ai', 'llmMeta.resumeBody': { $exists: true } }],
  ['sukuyo-compatibility-ai', 'SukuyoCompatibilityAiConsultation', { 'llmMeta.resumeBody': { $exists: true } }],
  ['new-year-ai', 'NewYearAiConsultation', { 'llmMeta.resumeBody': { $exists: true } }],
  ['saju-compat-premium', 'SajuCompatPremiumConsultation', { 'llmMeta.resumeBody': { $exists: true } }],
  ['life-book-ai', 'LifeBookAiConsultation', { 'llmMeta.resumeBody': { $exists: true } }],
  ['love-secret-ai', 'LoveSecretAiConsultation', { 'llmMeta.delivery.resumeBody': { $exists: true } }],
  ['neo-operation-room', 'NeoOperationRoomConsultation', { 'llmMeta.resumeBody': { $exists: true } }],
  ['nakshatra-ai', 'NakshatraAiConsultation', {}],
  ['human-design-report', 'HumanDesignReport', {}],
  ['destiny-compass-ai', 'DestinyCompassReport', {}],
  ['relationship-boundary-test', 'RelationshipBoundaryTest', {}],
  ['naming-prompt', 'PaidExecutionRecord', { featureId: 'premium-naming-prompt', 'result.namingPrompt': { $exists: true } }],
  // R6: 다시 시도 보류(metadata.retryable)는 고객이 다시 시도할 때까지 이어 쓰지 않는다. null 은 필드 없음·null 둘 다 고른다.
  ['heukwol', 'ServiceExecutionTransaction', { featureKey: 'heukwol-warning-consultation', 'metadata.analysis': { $exists: true }, 'metadata.retryable': null }],
  ['celestial-harmony', 'ServiceExecutionTransaction', { featureKey: 'tarot-celestial-harmony', 'metadata.celestialDelivery': { $exists: true } }],
  ['fortune', 'PaidExecutionRecord', { featureId: 'saju_ai_question_prompt', 'result.resumeBody': { $exists: true } }],
  ['karma-destiny-ai', 'KarmaDestinyAiConsultation', {}],
  ['fortune-tea-house', null, {}],
]);

// 유료 LLM 전달 계약 (S5, 2026-11-18). 결제·이용권·월정석·코인으로 시작하는 LLM 생성은
// 모두 여기 한 줄씩 있어야 한다: 생성 파일, 판매 키, 결과를 못 줄 때 돈을 되돌리는 공용 경로.
// 금지 상태 3가지 — 차감됐는데 결과 없음 / 결과가 있는데 못 봄 / partial 영구 정체.
// scripts/verify-paid-llm-delivery-contract.mjs 가 (1) 결제 원시함수+LLM 호출을 함께 쓰는 worker 파일이
// 이 목록 밖에 있으면, (2) refunds 의 공용 환불 경로가 files 에서 참조되지 않으면,
// (3) 카탈로그의 LLM 판매 키나 위 복구 어댑터가 빠지면 실패한다. 새 유료 LLM 서비스는 여기와
// __tests__/worker/paid-llm-delivery-contract.test.js 에 함께 등록한다.
// gap 은 자동 환불이 아직 없는 알려진 구멍이다(검증기 KNOWN_REFUND_GAPS 와 짝 — 새로 늘리면 실패).
// 기록(runPaidNarrativeDelivery 가 근거 저장) + 정산(paid-narrative-retry.js → settlePaidNarrativeExecution → settleExecutionById).
const narrative = ['runPaidNarrativeDelivery', 'settlePaidNarrativeExecution'];
// 2026-11-21 C2: 결제 시점 근거(sourceTransactionId·passRefund)를 실행 기록에 남겨 생성 + 7일 또는 고객 요청 때 그 근거로 환불한다(worker/routes/paid-narrative-retry.js).
// 2026-11-25: 월정석 V2 원장 차감도 근거로 인정한다(provePaidNarrativeRefundEvidence → runMonthlyCreditRefund).
// 2026-11-27: 10개 서술형 서비스의 근거 누락(꿈 해몽 이용권·토큰 갈래, 수호신 결제 확인기)을 메워 gap 을 닫았다.
// 남는 보류(PAID_NARRATIVE_REFUND_EVIDENCE_MISSING + 운영 검토)는 서비스 구멍이 아니라 기록 단위 예외다 — C2 이전 근거 없는 옛 기록,
// 이번 실행이 아닌 영구 단건 구매(paidFeatures 지름길). 꿀단지 단건 영수증은 이 기능키들에 닿지 않는다(honey-unlock-catalog.js per_use 는 숙요 궁합뿐).
export const PAID_LLM_DELIVERY_CONTRACT = Object.freeze([
  { service: 'astrology-ai', files: ['worker/routes/astrology-ai.js'], featureKeys: ['astrology-ai-consultation'], refunds: ['failServiceExecution', 'autoRefundSinglePaymentDeliveryFailure', 'refundPassUseEvidence'] },
  { service: 'vedic-ai', files: ['worker/routes/vedic-ai.js'], featureKeys: ['vedic-ai-consultation'], refunds: ['autoRefundSinglePaymentDeliveryFailure', 'refundPassUseEvidence'] },
  { service: 'ziwei-ai', files: ['worker/routes/ziwei-ai.js'], featureKeys: ['ziwei-ai-consultation'], refunds: ['autoRefundSinglePaymentDeliveryFailure', 'refundPassUseEvidence'] },
  { service: 'sukuyo-compatibility-ai', files: ['worker/routes/sukuyo-compatibility-ai.js'], featureKeys: ['sukuyo-compatibility-ai'], refunds: ['autoRefundSinglePaymentDeliveryFailure', 'refundPassUseEvidence'] },
  { service: 'new-year-ai', files: ['worker/routes/new-year-ai.js'], featureKeys: ['new-year-ai-consultation'], refunds: ['settleFailedConsultationRefund'] },
  { service: 'saju-compat-premium', files: ['worker/routes/saju-compat-premium.js'], featureKeys: ['saju-compat-premium'], refunds: ['settleFailedConsultationRefund'] },
  { service: 'life-book-ai', files: ['worker/routes/life-book-ai.js'], featureKeys: ['life-book-ai-consultation', 'life-fortune-ai-consultation'], refunds: ['settleFailedConsultationRefund'] },
  { service: 'love-secret-ai', files: ['worker/routes/love-secret-ai.js'], featureKeys: ['love-secret-ai-consultation'], refunds: ['autoRefundSinglePaymentDeliveryFailure', 'refundPassUseEvidence'] },
  { service: 'neo-operation-room', files: ['worker/routes/neo-operation-room.js'], featureKeys: ['neo-operation-room-consultation'], refunds: ['failServiceExecution', 'autoRefundSinglePaymentDeliveryFailure', 'refundPassUseEvidence'] },
  { service: 'nakshatra-ai', files: ['worker/routes/nakshatra-ai.js'], featureKeys: ['nakshatra-ai-consultation'], refunds: ['failServiceExecution', 'refundPassUseEvidence'] },
  { service: 'human-design-report', files: ['worker/routes/human-design-report.js'], featureKeys: ['human-design-report'], refunds: ['failServiceExecution'] },
  { service: 'destiny-compass-ai', files: ['worker/routes/destiny-compass-ai.js'], featureKeys: ['destiny-compass-deep-report'], refunds: ['failServiceExecution'] },
  { service: 'relationship-boundary-test', files: ['worker/routes/relationship-boundary-test.js'], featureKeys: ['relationship-boundary-test'], refunds: ['failServiceExecution'] },
  { service: 'naming-prompt', files: ['worker/routes/naming-prompt.js'], featureKeys: ['premium-naming-prompt'], refunds: ['refundPassUseEvidence', 'autoRefundSinglePaymentDeliveryFailure'] },
  { service: 'heukwol', files: ['worker/routes/heukwol.js'], featureKeys: ['heukwol-warning-consultation'], refunds: ['failServiceExecution'] },
  { service: 'celestial-harmony', files: ['worker/routes/celestial-harmony.js', 'worker/lib/celestial-delivery-store.js', 'worker/lib/celestial-report-delivery.js'], featureKeys: ['tarot-celestial-harmony'], refunds: ['failServiceExecution'] },
  { service: 'fortune', files: ['worker/routes/fortune.js'], featureKeys: ['saju_ai_question_prompt'], refunds: ['autoRefundSinglePaymentDeliveryFailure', 'refundPassUseEvidence', 'refundPassCoverage'] },
  { service: 'karma-destiny-ai', files: ['worker/routes/karma-destiny-ai.js'], featureKeys: ['karma-destiny-ai-consultation'], refunds: ['refundPassUseEvidence', 'settleFailedConsultationRefund'] },
  { service: 'fortune-tea-house', files: ['worker/routes/fortune-tea-house.js'], featureKeys: ['fortune-tea-house-*'], refunds: ['refundPassCoverage'] },
  { service: 'feature-question', files: ['worker/lib/feature-question-delivery.js', 'worker/routes/fortune.js'], featureKeys: ['ziwei_ai_prompt_generator', 'astrology_ai_prompt_generator', 'vedic_ai_prompt_generator', 'sukuyo_ai_prompt_generator'], refunds: ['autoRefundSinglePaymentDeliveryFailure', 'refundPassUseEvidence'] },
  { service: 'master-love-codex', files: ['worker/routes/master-love-codex.js'], featureKeys: ['master-love-codex', 'master-love-codex-compat'], refunds: ['runPaymentCancel', 'runCoinRefund', 'runMonthlyCreditRefund', 'refundPassUseEvidence', 'refundPassCoverage'] },
  { service: 'ziwei-deep-report', files: ['worker/routes/ziwei-deep-report.js'], featureKeys: ['ziwei-deep-pdf'], refunds: ['failServiceExecution'] },
  { service: 'fusion-fortune', files: ['worker/routes/fusion-fortune.js', 'worker/lib/fusion-fortune.js', 'worker/lib/fusion-fortune-recovery-task.js', 'worker/lib/fusion-followup.js'], featureKeys: ['fusion-fortune-consultation'], refunds: ['refundEligibleAt'] },
  { service: 'yeongnyangi', files: ['worker/yeongnyangi/service.ts', 'worker/yeongnyangi/repository.js', 'worker/yeongnyangi/terminal-refund.js'], featureKeys: ['yeongnyangi-*'], refunds: ['refundYeongnyangiServicePack', 'refundYeongnyangiMoonstone', 'refundPassCoverage', 'refundPaymentAsOperator'] },
  // Separate child-subject order/lease: bounded free retry and cancellation before delivery.
  // Its cron settles reserved refunds; it does not use the legacy seven-day retry window.
  { service: 'neo-education', files: ['worker/neo-education/routes.js', 'worker/neo-education/billing.js', 'worker/neo-education/work.js', 'worker/neo-education/generation.ts', 'worker/neo-education/refund.js'], featureKeys: ['neo-education-career'], refunds: ['cancelPortOnePayment', 'restoreMonthly', 'restorePass'] },
  { service: 'fortune-chat-question', files: ['worker/yeongnyangi/per-use-access.js', 'worker/yeongnyangi/repository.js', 'worker/routes/fortune-chat-consultations.js'], featureKeys: ['fortune-chat-question-*'], refunds: ['refundYeongnyangiMoonstone', 'refundPassCoverage'], gap: 'PER_USE 카드 환불은 지원 검토로 유지: 2026-11-18 승격 검증에서 보관 초안 보호 전 PG 취소 결함을 재현하여 신규 자동 환불을 제외했다. 원자적 환불 예약·재시도 정산을 구현하기 전에는 자동 취소하지 않는다' },
  { service: 'fortune-chat-one-question', files: ['worker/yeongnyangi/per-use-access.js', 'worker/yeongnyangi/repository.js', 'worker/yeongnyangi/terminal-refund.js', 'worker/routes/fortune-chat-consultations.js'], featureKeys: ['fortune-chat-one-question-*'], refunds: ['refundPaymentAsOperator'] },
  { service: 'tarot-oracle', files: ['worker/lib/tarot-oracle-delivery.js', 'worker/routes/tarot.js', 'worker/routes/paid-narrative-retry.js'], featureKeys: ['tarot-prompt-maker', 'tarot-prompt-maker-standard', 'tarot-prompt-maker-deep', 'tarot-prompt-maker-master'], refunds: narrative },
  { service: 'love-tarot', files: ['worker/lib/love-tarot-delivery.js', 'worker/routes/paid-narrative-retry.js'], featureKeys: ['tarot-love-relationship'], refunds: narrative },
  { service: 'mindscan', files: ['worker/lib/mindscan-delivery.js', 'worker/routes/paid-narrative-retry.js'], featureKeys: ['tarot-mindscan'], refunds: narrative },
  { service: 'dream', files: ['worker/routes/dream.js', 'worker/routes/paid-narrative-retry.js'], featureKeys: ['dream-psycho-analysis'], refunds: narrative },
  { service: 'yoga-guru', files: ['worker/routes/yoga-guru.js', 'worker/routes/paid-narrative-retry.js'], featureKeys: ['yoga-guru-per-use'], refunds: narrative },
  { service: 'saju-compat-basic', files: ['worker/routes/saju-compat-basic.js', 'worker/routes/paid-narrative-retry.js'], featureKeys: ['compat-saju-compatibility'], refunds: narrative },
  // 컨셉 상담 공통 틀. 상품 키는 모두 concept-<id> 꼴이라 접두 패턴 하나로 덮는다(lib/concept-consult/registry.mjs).
  { service: 'concept-consult', files: ['worker/routes/concept-consult.js', 'worker/routes/paid-narrative-retry.js'], featureKeys: ['concept-*'], refunds: narrative },
  { service: 'pet-saju-ai', files: ['worker/routes/pet-saju-ai.js', 'worker/routes/paid-narrative-retry.js'], featureKeys: ['pet-saju-ai-consultation', 'pet-compatibility-ai'], refunds: narrative },
  { service: 'geomancy-oracle', files: ['worker/routes/oracle.js', 'worker/routes/paid-narrative-retry.js'], featureKeys: ['openGeomancyOracle', 'geomancy'], refunds: narrative },
  { service: 'animal-totem', files: ['worker/routes/animal-totem.js', 'worker/routes/paid-narrative-retry.js'], featureKeys: ['animal-totem-basic', 'animal-totem-deep'], refunds: narrative },
  { service: 'guardian-fortune', files: ['worker/lib/guardian-paid-delivery.js', 'worker/lib/guardian-fortune-generate.js', 'worker/routes/fortune-chat.js', 'worker/routes/paid-narrative-retry.js'], featureKeys: ['fortune-chat-consultation'], refunds: narrative },
  // 토스 인앱결제(TOSS_IAP): 파트너 환불 API 가 없다(worker/toss/order-reconciliation.js — 읽기만).
  // 환불은 토스 쪽에서 일어나고 대사 cron 이 recordTossRefund 로 반영한다.
  { service: 'toss-native', files: ['worker/toss/routes.js', 'worker/toss/owned-narrative.js', 'worker/toss/native-pet-paid.js', 'worker/toss/native-saju-compat.js', 'worker/toss/native-yoga.js', 'worker/toss/tarot-library-generator.js', 'worker/toss/native-palm.js'],
    featureKeys: ['pet-saju-ai-consultation', 'compat-saju-compatibility', 'yoga-guru-per-use', 'tarot-celestial-harmony', 'palm-reading-general'], refunds: [],
    gap: '토스 인앱결제는 파트너 환불 API 가 없다 — 생성 실패 시 토스 환불 요청·대사(order-reconciliation)로만 정리된다' },
  // 저장 후 결제(2026-11-25, 웹 경로만 — 토스 네이티브 손금 native-palm.js 는 결제 뒤 해석이라 위 toss-native gap 에 든다): POST /api/palm/analyze 는 결제하지 않고 해석을 savePalmAnalysis 로 먼저 저장한다(불완전하면 503, 결제 전).
  // 결제는 저장 뒤 클라이언트 게이트가 하고 본문은 readPaidPalmAnalysis(verifyPerUsePayment requireExisting) 뒤에만 연다 —
  // 결제 뒤 생성 실패가 없어 환불 경로가 필요 없다. 검증기 SAVE_BEFORE_CHARGE 가 이 순서를 변이로 지킨다.
  { service: 'palm', files: ['worker/routes/palm.js', 'worker/lib/palm-result-delivery.js'], featureKeys: ['palm-reading-general'], refunds: [] },
].map(entry => Object.freeze({ ...entry, files: Object.freeze(entry.files), featureKeys: Object.freeze(entry.featureKeys), refunds: Object.freeze(entry.refunds) })));

// 서비스별 전달·환불 테스트(S5). 계약의 모든 서비스가 한 줄씩 있어야 한다 — 계약 테스트와 검증기가 확인한다.
// 새 서비스는 결과 전달·생성 실패 시 환불을 단언하는 자기 테스트를 만들고 여기에 등록한다.
export const PAID_LLM_DELIVERY_TESTS = Object.freeze({
  'astrology-ai': '__tests__/worker/astrology-paid-delivery.test.js',
  'vedic-ai': '__tests__/worker/vedic-paid-delivery.test.js',
  'ziwei-ai': '__tests__/worker/ziwei-paid-delivery.test.js',
  'sukuyo-compatibility-ai': '__tests__/worker/sukuyo-refund-actual-spend.test.js',
  'new-year-ai': '__tests__/ui/new-year-paid-delivery.behavior.test.js',
  'saju-compat-premium': '__tests__/ui/saju-compat-premium-paid-delivery.behavior.test.js',
  'life-book-ai': '__tests__/ui/life-book-paid-delivery.behavior.test.js',
  'love-secret-ai': '__tests__/ui/love-secret-paid-delivery.behavior.test.js',
  'neo-operation-room': '__tests__/worker/neo-paid-delivery.test.js',
  'nakshatra-ai': '__tests__/worker/nakshatra-paid-delivery.test.js',
  'human-design-report': '__tests__/worker/human-design-paid-delivery.test.js',
  'destiny-compass-ai': '__tests__/worker/destiny-compass-paid-delivery.test.js',
  'relationship-boundary-test': '__tests__/worker/relationship-paid-delivery.test.js',
  'naming-prompt': '__tests__/worker/naming-paid-delivery.test.js',
  'heukwol': '__tests__/worker/heukwol.test.js',
  'celestial-harmony': '__tests__/worker/celestial-paid-delivery.test.js',
  'fortune': '__tests__/worker/saju-paid-delivery-recovery.test.js',
  'karma-destiny-ai': '__tests__/worker/karma-paid-delivery.test.js',
  'fortune-tea-house': '__tests__/worker/fortune-tea-house-delivery-billing.test.js',
  'feature-question': '__tests__/worker/feature-question-paid-delivery.test.js',
  'master-love-codex': '__tests__/worker/master-love-codex-paid-delivery.test.js',
  'ziwei-deep-report': '__tests__/ui/ziwei-deep-paid-delivery.behavior.test.js',
  'fusion-fortune': '__tests__/worker/fusion-paid-delivery-route.test.js',
  'yeongnyangi': '__tests__/worker/yeongnyangi-recovery.test.js',
  'neo-education': '__tests__/worker/neo-education-fulfillment.test.js',
  'fortune-chat-question': '__tests__/worker/yeongnyangi-repository.test.js',
  'fortune-chat-one-question': '__tests__/worker/yeongnyangi-terminal-refund.test.js',
  'tarot-oracle': '__tests__/worker/oracle-consultation.route.test.js',
  'love-tarot': '__tests__/worker/love-tarot-delivery.route.test.js',
  'mindscan': '__tests__/worker/mindscan-delivery.route.test.js',
  'dream': '__tests__/worker/dream-psycho-analysis.route.test.js',
  'yoga-guru': '__tests__/worker/yoga-paid-delivery.test.js',
  'saju-compat-basic': '__tests__/worker/saju-compat-basic-delivery.test.js',
  'concept-consult': '__tests__/worker/concept-paid-delivery.test.js',
  'pet-saju-ai': '__tests__/worker/pet-paid-delivery.test.js',
  'geomancy-oracle': '__tests__/worker/geomancy-paid-delivery.test.js',
  'animal-totem': '__tests__/worker/animal-totem-paid-delivery.test.js',
  'guardian-fortune': '__tests__/worker/guardian-paid-delivery.test.js',
  'toss-native': '__tests__/worker/pet-paid-delivery.test.js',
  'palm': '__tests__/worker/palm-paid-delivery.test.js',
});
