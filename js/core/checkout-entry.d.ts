// js/core/checkout-entry.js 의 타입 선언. 런타임 정본은 .js 쪽 하나이고 이 파일은 타입만 제공한다.
// sync-legacy-static-to-public.mjs 는 .js/.mjs/.cjs/.json 만 미러링하므로 이 파일은 배포되지 않는다.

export type CheckoutStorePlan = "standard" | "premium" | "vvip" | "family";

/** 결제창 선택지 3종. data-mode 값('pass-store'|'direct'|'monthly')과는 별개인 내부 키다. */
export type CheckoutOptionKey = "pass" | "direct" | "monthly";

/**
 * 단건결제 2단계에서 고르는 결제수단 **카드 id**. 활성 여부·PortOne payMethod 매핑의 정본은
 * checkout-entry.js 의 DIRECT_PAY_METHODS 표 하나다.
 *
 * 🔴 이 값은 PortOne 의 payMethod 가 아니다 — 상품권 3종이 payMethod "GIFT_CERTIFICATE" 를
 * 공유하므로 PG 로 나갈 값은 resolveDirectPayFields() 를 거쳐야 한다.
 */
export type DirectPayMethodId =
  | "CARD"
  | "TRANSFER"
  | "KAKAOPAY"
  | "PAYPAL"
  | "MOBILE"
  | "GIFT_CULTURELAND"
  | "GIFT_BOOKNLIFE"
  | "GIFT_SMART_MUNSANG";

/** PortOne V2 요청에 실리는 payMethod 값. DirectPayMethodId 와 1:1 이 아니다. */
export type PortOnePayMethod = "CARD" | "TRANSFER" | "MOBILE" | "GIFT_CERTIFICATE" | "EASY_PAY";

export type PaypalCharge = { currency: "USD"; totalAmount: number; priceKRW: number; rate: number; rateDate: string; quotedAt: string; source: string };

/** PortOne V2 이니시스 경로가 받는 상품권 종류. 해피머니·CULTURE_GIFT 는 대응 값이 없다. */
export type GiftCertificateType = "CULTURELAND" | "BOOKNLIFE" | "SMART_MUNSANG";

/** 요청 조립부가 requestPayment 인자에 통째로 병합하는 결제수단 필드 묶음. */
export type DirectPayFields = {
  payMethod: PortOnePayMethod;
  /** 상품권 카드일 때만 존재한다. PortOne V2 가 상품권에 필수로 요구한다. */
  giftCertificate?: { giftCertificateType: GiftCertificateType };
  /**
   * 이니시스와 다른 채널을 쓰는 카드(현재 카카오페이)일 때만 존재한다.
   * 🔴 채널키 **값이 아니라 서버 config 의 필드 이름**이다. 조립부가 config[channelKeyName] 로
   * 꺼내며, 비어 있으면 config.channelKey 로 폴백하지 말고 던진다.
   */
  channelKeyName?: string;
  /**
   * 주문에 기록할 결제수단 코드(예: "kakaopay"·"transfer"·"gift_cultureland").
   * 표가 선언하지 않은 카드면 없으며, 그때 조립부는 지금대로 "card_general" 을 쓴다.
   * 🔴 서버가 이 값을 그대로 받는다 — worker/lib/entitlement-policy.js 의 PG 목록에 있어야
   * 이용권 결제가 통과한다(verify:checkout-pass-card 가 표 전수로 대조한다).
   */
  orderMethod?: string;
};

export type CheckoutReturnPoint = {
  /** 이용권 구매 후 돌아갈 화면. rememberCheckoutReturn 이 남긴 값 그대로다. */
  url: string;
  label: string;
  featureKey: string;
  paidResume?: PaidResumeContext | null;
};

export type PaidResumeContext = {
  version: number;
  originPath: string;
  resume: PaidResumeDescriptor;
  gate: Record<string, string | number>;
};

/**
 * 결제 전 화면 상태를 담은 재개 쪽지. 복귀한 문서는 새 문서라 콜백을 저장할 수 없어,
 * **직렬화 가능한 값만** 남기고 실제 동작은 registerPaidResumeHandler 로 등록된 핸들러가 한다.
 */
export type PaidResumeDescriptor = {
  /** Generation language saved before leaving for payment; absent on legacy tickets. */
  locale?: string;
  /** 핸들러 식별자(예: "sukuyo-compat"). */
  kind: string;
  /** 셸 딥링크 `?action=` 값. 지속 카드의 '지금 열기' 버튼이 쓴다. */
  action: string;
  /** 원시값만 통과한다(문자열·유한수·불리언·null). */
  args: Record<string, string | number | boolean | null>;
};

/**
 * 재개 핸들러에게 넘기는 결제 증빙. 인페이지 경로의 `onGranted(gateResult)` 자리를 대신한다 —
 * 서버에 결제 증빙을 다시 실어 보내는 기능(AI 상담 프롬프트·인연 레이더 아카이브)은 이것이 없으면 402 다.
 *
 * 🔴 조립은 checkout-entry 하나다. 기능 파일에서 영수증을 직접 읽어 만들지 말 것.
 */
export type PaidResumeGrant = {
  ok: true;
  source: "redirect-resume";
  featureKey: string;
  contentKey: string;
  profileId: string;
  /** 서버가 결제 문서를 찾는 열쇠. 비면 merchantUid 가 대신 들어온다. */
  requestId: string;
  merchantUid: string;
  /** 서버 확정 응답 그대로(accessGrant·consume 이 인페이지 gateResult 와 같은 자리에 있다). */
  payload: Record<string, unknown> | null;
};

/** runPaidResume 에 넘기는 증빙 재료. 빠진 식별자는 유료 개방 영수증에서 채워진다. */
export type PaidResumeProof = {
  featureKey?: string;
  contentKey?: string;
  profileId?: string;
  requestId?: string;
  merchantUid?: string;
  payload?: Record<string, unknown> | null;
};

/** PG 리다이렉트 복귀 티켓. 확정에 필요한 최소 입력은 merchantUid 하나다. */
export type DirectPaymentResumeTicket = {
  at: number;
  merchantUid: string;
  paymentMethod: string;
  confirmBody: Record<string, unknown> | null;
  /** 확정 후 무엇을 다시 열지. 없으면 완료 안내까지만 한다. */
  resume?: PaidResumeDescriptor | null;
};

/**
 * "이 기능은 방금 돈을 냈다"는 로컬 증거. 리다이렉트 복귀 후 재개에 실패해도 재과금을 막는다.
 * 🔴 이용권 판정이 아니다 — 게이트 진입에서 서버 왕복 없이 1회 통과시키는 용도로만 쓴다.
 */
export type PaidGrantReceipt = {
  featureKey: string;
  contentKey: string;
  profileId: string;
  requestId: string;
  merchantUid: string;
  at: number;
};

/** 영수증 매칭 키. 3개가 모두 같아야 히트다. */
export type PaidGrantReceiptQuery = {
  featureKey: string;
  contentKey?: string;
  profileId?: string;
};

export type CheckoutFunnelEventName =
  | "checkout_opened"
  | "checkout_option_click"
  | "pass_verified_free"
  | "pass_store_entered"
  | "checkout_dismissed";

/**
 * 결제창 단일 인스턴스 락 토큰. 세 렌더러(정적 셸 · React · 독립 정적)가 공유하며,
 * 실제 상태는 window.__cdPaymentChoiceLock 에 산다(모듈 인스턴스가 둘이라 클로저에 둘 수 없다).
 */
export type PaymentChoiceLockToken = {
  owner: string;
  startedAt: number;
  node: Element | null;
};

export type CheckoutFunnelPayload = {
  featureKey?: string;
  option?: string;
  renderer?: string;
  coinPrice?: number;
  hasPassHint?: string;
  dwellMs?: number;
};

/**
 * buildPaymentChoiceCardsHtml 이 받는 카드 한 장의 스펙. 호출부(각 렌더러)가 조건 계산·이스케이프를
 * 마친 조각만 넘긴다 — 함수는 뼈대(배지·추천 리본·go 스트립·variant 클래스)만 조립한다.
 */
export type PaymentChoiceCardSpec = {
  /** false 면 이 카드는 렌더되지 않는다(빈 문자열). */
  allow?: boolean;
  dataMode: string;
  /** 예: ' data-monthly-option disabled aria-disabled="true"'. */
  extraDataAttrs?: string;
  /** 예: ' is-store', ' is-disabled'. */
  extraClass?: string;
  /** 있으면 escape 후 aria-label 로 부착(React 전용 접근성 강화). */
  ariaLabel?: string;
  /** 카드 상단 배지 이모지. */
  glyph: string;
  /** escape 대상 배지 텍스트. */
  badgeLabel: string;
  /** 호출부가 이미 조립·이스케이프한 <strong> 내용. */
  titleHtml: string;
  /** 호출부가 이미 조립·이스케이프한 설명 내용. */
  descHtml: string;
  /** 예: ' data-monthly-hint'. */
  descAttr?: string;
  /** 카드 본문 안에 붙는 보상 안내 조각 — 호출부가 이미 이스케이프한 HTML. */
  rewardHtml?: string;
  /** 카드 형제로 붙는 조각(월정석 잔량 확인 버튼 등) — <button> 중첩 금지라 카드 안이 아니다. */
  afterHtml?: string;
};

declare const checkoutEntry: {
  /** 서버가 검증한 승인 영수증만 계측하며 분석 초기화 전에는 메모리에 대기합니다. */
  trackConfirmedPurchase(payload: unknown): boolean;
  requestPaypalPayment(request: object, charge?: PaypalCharge | null): Promise<{ paymentId?: string; code?: string; message?: string }>;
  VERSION: number;
  RETURN_KEY: string;
  RETURN_TTL_MS: number;
  FUNNEL_PATH: string;
  PASS_STORE_PLAN_ORDER: CheckoutStorePlan[];
  /** 결제 선택창 카드의 공용 CSS 규칙 정본. 세 렌더러가 이 배열을 참조해 <style> 을 채운다. */
  PAYMENT_CHOICE_CSS_RULES: string[];
  /** 세 렌더러가 붙이는 결제창 노드를 모두 잡는 선택자. */
  CHOICE_MODAL_SELECTOR: string;
  CHOICE_LOCK_TTL_MS: number;
  /** 결제창을 열 권리. 이미 열려 있으면 null(호출부는 기존 모달에 포커스를 주고 'cancel'). */
  acquirePaymentChoiceLock(owner: string): PaymentChoiceLockToken | null;
  /** 결제창 노드가 실제로 붙은 뒤 락에 연결한다(스윕이 살려둘 노드로 인식). */
  applyPaymentChoiceTheme(node: Element | null): void;
  attachPaymentChoiceNode(token: PaymentChoiceLockToken | null, node: Element | null): boolean;
  releasePaymentChoiceLock(token: PaymentChoiceLockToken | null): boolean;
  getPaymentChoiceLockNode(): Element | null;
  /** 살아 있는 락이 붙든 노드와 keepNode 를 뺀 결제창 노드를 전부 제거하고 개수를 돌려준다. */
  sweepOrphanChoiceModals(keepNode?: Element | null): number;
  hasOpenPaymentChoiceModal(): boolean;
  stepBackOpenPaymentChoice(root?: Element | null): boolean;
  /**
   * 결제창 문구 조회. 세 렌더러가 같은 키·같은 사전(public/i18n)을 보게 하는 지점.
   * 한국어 fallback 이 ko 정본이므로 ko.json 과 항상 함께 맞춘다.
   */
  text(key: string, fallback: string, vars?: Record<string, string | number>): string;
  /**
   * 결제창 숫자 표기에 쓸 BCP-47 로케일. 금액·잔량을 `toLocaleString("ko-KR")` 로 굳히지 않기
   * 위한 정본이며, 조회기가 없는 환경에서는 ko-KR 로 떨어진다.
   */
  displayLocale(): string;
  /**
   * 결제창을 띄우는 기기가 확실한 데스크톱인지. ZH_CN 분기 전용 판정이며 미상은 전부 false 다
   * — 거짓 음성의 결과는 EN_US(오늘과 동일)이라 회귀가 없고, 위험한 것은 거짓 양성뿐이다.
   */
  isDesktopPgWindow(): boolean;
  /**
   * PG 결제창(이니시스) UI 언어. 모바일 결제창은 KO_KR·EN_US 만 지원하므로 ZH_CN 은
   * isDesktopPgWindow() 가 참일 때만 난다. zh-TW 는 데스크톱에서도 EN_US 다(간/번체 분리).
   */
  pgWindowLocale(): "KO_KR" | "EN_US" | "ZH_CN";
  /**
   * 이니시스 결제창 bypass. P_RESERVED 의 global_visa3d=Y 가 모바일 해외카드 노출 옵션이다.
   * 🔴 서버 판정(order.foreignCard)의 offered 가 true 일 때만 객체, 무인자·null·닫힘·위조는 undefined.
   * 🔴 이니시스 채널일 때만 부착한다 — 다른 채널에 실었을 때의 동작이 미문서다.
   */
  portoneBypass(decision?: { offered?: boolean } | null): { inicis_v2: { P_RESERVED: string[] } } | undefined;
  /** 금액을 현재 로케일 자릿수 + payment.currency.krw 문구로 그린다. */
  formatKrwAmount(value: number, fallbackText?: string): string;
  /**
   * 참고 환산율의 기준 시점(예: "2026-08"). 🔴 실시간 환율이 아니다 — 표시 전용 개산가의
   * 근거 날짜이며, 낡으면 손으로 갱신한다.
   */
  REFERENCE_FX_AS_OF: string;
  /**
   * 원화 금액의 현지통화 **참고** 표기(예: "$7.4", 유효숫자 2자리). 한국어 화면이거나 환산표에
   * 없는 로케일이면 빈 문자열이다.
   * 🔴 표시 전용 — 결제 요청의 totalAmount/currency 에 실으면 안 된다(승인 통화는 언제나 KRW).
   */
  formatReferenceAmount(krwAmount: number): string;
  /**
   * 결제창 하단 원화 청구 고지 `<p>` HTML. 한국어 화면에서는 빈 문자열.
   * 세 렌더러가 문구를 각자 적지 않고 이 하나를 부른다.
   */
  buildOverseasChargeNoticeHtml(input: {
    amountKrw?: number;
    escape?: (value: unknown) => string;
  }): string;
  /**
   * 결제창 하단 정책 링크 줄(`이용약관 · 환불 · 개인정보 · 결제 문의`) `<p>` HTML.
   * 해외 고지와 달리 한국어 화면에서도 그린다 — 전자상거래법 표시 의무는 로케일과 무관하다.
   * 🔴 링크 URL 은 화면 언어를 따르며 코어 안의 표가 정본이다(클래식 스크립트라
   *    `lib/i18n/routes.ts` 를 import 할 수 없다). 라우트가 바뀌면 둘 다 고친다.
   */
  buildPaymentPolicyLinksHtml(input: {
    escape?: (value: unknown) => string;
  }): string;
  /**
   * 단건 결제 환불·청약철회 동의 체크박스 `<label>` HTML(카드 그리드 **위**에 놓는다).
   * 🔴 `data-mode` 를 갖지 않는다 — 세 렌더러가 `[data-mode]` 를 "누르면 모달을 닫는" 노드로
   *    일괄 처리하므로, 붙이면 동의하려다 결제창이 닫힌다.
   */
  buildRefundConsentCheckboxHtml(input: {
    escape?: (value: unknown) => string;
  }): string;
  /**
   * 체크박스 ↔ 단건 카드 잠금 배선. 결제창을 DOM 에 붙인 직후 한 번 부른다.
   * 미체크면 `[data-mode="direct"]` 카드가 **진짜 disabled** 다(aria-disabled 가 아니다).
   * 체크박스가 없으면 아무것도 잠그지 않고 false 를 돌려준다(종전 동작).
   */
  bindRefundConsentGate(input: { root?: Element | null }): boolean;
  /**
   * 지금 단건 환불 동의 상태. checkout 요청 본문의 `refundConsent` 정본이며,
   * 서버는 동의 없는 주문을 거절하지 않고 '동의 기록 없음'으로 남긴다.
   */
  refundConsentAgreed(): boolean;
  /**
   * 단건 환불 동의를 기록한다(TTL 은 `refundConsentAgreed` 와 같다). 세 렌더러는 `bindRefundConsentGate` 가
   * 대신 부르므로 직접 쓰지 않는다 — 체크박스 배선 없이 자기 동의 줄을 그리는 FLOW_V2 결제 시트 전용이다.
   * 시트는 [결제하기] 직전에 `true` 로, 시트를 닫을 때 `false` 로 부른다. 반환값은 기록된 동의 상태다.
   */
  setRefundConsentAgreed(agreed: boolean): boolean;
  /**
   * 결제창의 추천 선택지와 카드 순서. 순수 함수이며 서버를 부르지 않는다 —
   * 표시 우선순위일 뿐 접근 권한 판정이 아니다(이용권 판정은 카드 클릭 시 서버가 한다).
   */
  resolveCheckoutRecommendation(input: {
    amountKRW?: number;
    allowPass?: boolean;
    allowDirect?: boolean;
    allowMonthly?: boolean;
    /** 로컬 구독 스냅샷이 알려준 활성 등급 보유 여부. 미상이면 false. */
    hasActivePassTier?: boolean;
    monthlyBalanceFresh?: boolean;
    monthlyBalance?: number;
    requiredMonthlyCredits?: number;
  }): {
    recommended: CheckoutOptionKey | "";
    order: CheckoutOptionKey[];
    /** 확인된 잔량이 필요량을 덮는가. '미확정'은 false 다. */
    monthlyCovers: boolean;
  };
  /**
   * 이용권/단건/월정석 카드를 order 순서대로 이어 붙인다. 세 렌더러가 각자 손으로 유지하던
   * 카드 뼈대(배지·추천 리본·go 스트립·variant 클래스)를 공유한다 — 조건 계산은 호출부 소유.
   */
  buildPaymentChoiceCardsHtml(input: {
    order: CheckoutOptionKey[];
    recommendedOption: CheckoutOptionKey | "";
    /** HTML 이스케이프 함수. 미지정 시 문자열 캐스팅만 한다(이스케이프 없음 — 반드시 넘길 것). */
    escape: (value: unknown) => string;
    recommendLabel: string;
    goLabel: string;
    cards: Partial<Record<CheckoutOptionKey, PaymentChoiceCardSpec>>;
  }): string;
  /** 2단계 결제수단의 표시 순서. 활성 여부와 무관하게 전부 그린다(준비 중 포함). */
  DIRECT_PAY_METHOD_ORDER: DirectPayMethodId[];
  DEFAULT_DIRECT_PAY_METHOD: DirectPayMethodId;
  /**
   * PG 계약이 끝나 실제로 결제할 수 있는 수단인가. 정적 정책(DIRECT_PAY_METHODS 표)과
   * 런타임 가용성(setDirectPayMethodAvailability)을 곱한 값이다.
   */
  isDirectPayMethodEnabled(id: unknown): boolean;
  /**
   * 서버 결제 config 를 받아, 전용 채널키를 요구하는 수단 중 **서버가 비었다고 말한** 것을
   * 런타임 비가용으로 기록한다. 결제창을 여는 렌더러가 config 를 얻는 지점에서 부른다.
   * 🔴 모르면 막지 않는다 — config 가 없거나 해당 필드를 안 실어 보냈으면 종전 동작 그대로다.
   * @returns 이번 호출로 닫힌 카드 id 목록.
   */
  setDirectPayMethodAvailability(config: Record<string, unknown> | null | undefined): DirectPayMethodId[];
  /** 조립부가 채널키 결손으로 실제로 막혔을 때의 안전망. 그 수단을 비가용으로 낙인한다. */
  markDirectPayMethodUnavailable(id: unknown): boolean;
  /**
   * 결제창을 여는 렌더러가 부르는 1회성 워밍업. config 왕복은 페이지당 한 번이고 세 렌더러가
   * 그 하나를 나눠 쓴다. 모달 오픈을 막지 않는다 — 결과가 오면 호출부가 타일만 내린다.
   * @param loadConfig 렌더러의 인증 fetch 로 결제 config 를 받아 오는 함수.
   * @returns 닫힌 카드 id 목록.
   */
  ensureDirectPayMethodAvailability(
    loadConfig: () => Promise<Record<string, unknown> | null | undefined>,
  ): Promise<DirectPayMethodId[]>;
  /**
   * 이미 그려진 2단계 패널의 타일을 기존 '준비 중' 규격으로 내린다(패널을 다시 그리지 않는다).
   * @returns 실제로 내린 타일 수.
   */
  markDirectPayMethodTilesUnavailable(root: unknown, ids: readonly string[] | null | undefined): number;
  /**
   * 표의 표시용 메타(복사본). 결제창 CSS 를 쓰지 않아 buildDirectPayMethodStepHtml 을 못 쓰는
   * 렌더러(/points 이용권 결제수단 그리드)가 표를 정본으로 삼게 한다. 모르는 id 면 null.
   * 🔴 payMethod·channelKeyName 은 일부러 빼 두었다 — PG 로 나가는 값은 resolveDirectPayFields 만 만든다.
   */
  directPayMethodMeta(id: unknown): { glyph: string; isGiftCertificate: boolean; enabled: boolean } | null;
  /** 결제창 2단계 타일에 찍히는 수단 표시 이름. 모르는 id 면 빈 문자열. */
  directPayMethodLabel(id: unknown): string;
  /** 카드 id("KAKAOPAY")와 주문 기록 코드("kakaopay"·"card_general") 둘 다 표의 키로 맞춘다. */
  normalizeDirectPayMethodId(id: unknown): string;
  /** 그 수단에서 **지금 무엇을 해야 하는지** 한 줄(대기 오버레이 본문). 모르는 id 면 빈 문자열. */
  directPayMethodWaitText(id: unknown): string;
  /** "{수단 이름} · {할 일}" 한 줄. 이어 붙이는 순서를 세 런타임이 각자 정하지 않게 한다. */
  directPayMethodWaitLine(id: unknown): string;
  /** 상품권 묶음 카드의 제목. 개별 상품권 이름은 directPayMethodLabel 이 담당한다. */
  directPayGiftGroupLabel(): string;
  /** 고른 수단의 표시 이름(미선택·TTL 만료면 ""). 결제 대기 오버레이 제목이 쓴다. */
  selectedDirectPayMethodLabel(): string;
  /** 고른 수단에서 지금 해야 할 일(미선택·TTL 만료면 ""). 결제 대기 오버레이 본문이 쓴다. */
  selectedDirectPayMethodWaitText(): string;
  /** 아직 열리지 않은 수단의 상태 문구. 렌더러가 결제창 상태줄에 그대로 쓴다. */
  directPayMethodComingSoonText(): string;
  /**
   * 2단계(결제수단) 패널 HTML. 세 렌더러가 각자 그리지 않고 이 하나를 부른다.
   * 방출 속성은 data-pay-method / data-pay-step 이며 data-mode 는 쓰지 않는다 —
   * 세 렌더러가 [data-mode] 를 "누르면 모달을 닫는" 노드로 일괄 처리하기 때문이다.
   */
  buildDirectPayMethodStepHtml(input: { escape: (value: unknown) => string }): string;
  /** 활성 수단만 받아 기록하고 정규화된 값을 돌려준다. 거부되면 빈 문자열. */
  setSelectedDirectPayMethod(id: unknown): DirectPayMethodId | "";
  clearSelectedDirectPayMethod(): void;
  /** TTL·활성 여부를 다시 확인해 돌려준다(소비하지 않음). */
  peekSelectedDirectPayMethod(): DirectPayMethodId | "";
  /** PortOne 요청에 실을 payMethod. 고른 값 → config 값 → 'CARD' 순. 읽어도 지우지 않는다. */
  resolveDirectPayMethod(configPayMethod?: unknown): PortOnePayMethod;
  /**
   * PortOne 요청에 병합할 결제수단 필드 묶음. 요청 조립부 2곳이 payMethod 하나 대신 이걸 쓴다.
   * 🔴 상품권은 giftCertificateType 이 없으면 결제창이 열리기 전에 거절당한다.
   */
  resolveDirectPayFields(configPayMethod?: unknown): DirectPayFields;
  /** 이 금액을 덮는 가장 낮은 이용권 등급(보유 등급 이하는 제외). 판정 불가 시 빈 문자열. */
  resolveStorePlan(costCoins: number, currentTier?: unknown): CheckoutStorePlan | "";
  buildPassStoreUrl(options: {
    costCoins?: number;
    currentTier?: unknown;
    plan?: string;
    source?: string;
  }): string;
  /** true 면 /points 대신 window.__cdOpenChargeModal()(앱 전용 상점)을 타야 한다. */
  shouldUseAppStoreEntry(): boolean;
  buildPaidResumeContext(options: Record<string, unknown>): PaidResumeContext | null;
  peekCheckoutReturn(): CheckoutReturnPoint | null;
  rememberCheckoutReturn(options: { url: string; label?: string; featureKey?: string; paidResume?: PaidResumeContext | null }): boolean;
  /** 복귀 지점을 읽고 즉시 지운다(복귀 루프 방지). 만료·부재면 null. */
  consumeCheckoutReturn(): CheckoutReturnPoint | null;
  trackCheckoutEvent(name: CheckoutFunnelEventName, payload?: CheckoutFunnelPayload): boolean;
  /**
   * PG 리다이렉트 복귀 티켓. 모바일은 requestPayment 프로미스가 페이지와 함께 죽으므로 복귀한
   * 문서가 이 티켓으로 스스로 확정을 재개한다. 저장은 localStorage(새 탭 복귀를 견딘다),
   * 읽기는 localStorage → sessionStorage 폴백, 회수는 두 저장소 모두.
   */
  isPaymentConfirmationPending(result: { status?: number; payload?: Record<string, unknown> }): boolean;
  DIRECT_RESUME_KEY: string;
  DIRECT_RESUME_TTL_MS: number;
  saveDirectPaymentResumeTicket(ticket: DirectPaymentResumeTicket): boolean;
  /** TTL 이 지난 티켓은 없는 것으로 본다(회수는 확정·실패가 결정한다). */
  readDirectPaymentResumeTicket(paymentId?: string): DirectPaymentResumeTicket | null;
  clearDirectPaymentResumeTicket(paymentId?: string): void;
  /**
   * 유료 개방 영수증. 리다이렉트로 돌아와 재개에 실패한 사용자가 기능을 다시 눌러도 **재과금되지
   * 않게** 한다 — 회당 결제 키는 서버 보유 목록에 남지 않아 서버에 물어봐도 "없음"이다.
   * 🔴 로컬 스냅샷이므로 서버 왕복 없이 쓰고, **소비는 1회**다(영구 무료가 되면 안 된다).
   */
  GRANT_RECEIPT_KEY: string;
  GRANT_RECEIPT_TTL_MS: number;
  savePaidGrantReceipt(receipt: Partial<PaidGrantReceipt> & { featureKey: string }): boolean;
  /** 있는지만 본다(소비하지 않음). 안내 문구용. */
  peekPaidGrantReceipt(query: PaidGrantReceiptQuery): PaidGrantReceipt | null;
  /** 있으면 돌려주고 지운다. 게이트 진입에서 한 번 무료 통과시키는 지점. */
  consumePaidGrantReceipt(query: PaidGrantReceiptQuery): PaidGrantReceipt | null;
  /**
   * 재개 핸들러 등록. 기능 파일이 자기 스크립트 로드 시점에 부른다.
   * 같은 kind 를 다시 등록하면 마지막 것이 이긴다.
   */
  registerPaidResumeHandler(
    kind: string,
    handler: (descriptor: PaidResumeDescriptor, grant: PaidResumeGrant | null) => unknown,
  ): boolean;
  unregisterPaidResumeHandler(
    kind: string,
    handler: (descriptor: PaidResumeDescriptor, grant: PaidResumeGrant | null) => unknown,
  ): boolean;
  /**
   * 서술자에 맞는 핸들러를 실행한다.
   *
   * 핸들러가 아직 등록돼 있지 않으면 **바로 포기하지 않는다** — 기능 스크립트가 지연 로드라
   * 복귀 직후에는 대개 없다. 서술자의 `action` 딥링크로 그 표면을 열어 스크립트를 불러오고
   * 등록될 때까지 최대 8초 기다린다(표면을 여는 책임은 여기 하나다 — 핸들러가 또 열면 이중 이동).
   *
   * 핸들러가 끝내 안 오거나 실패하면 **던지지 않고 false** 를 돌려주므로 호출부는 그때
   * '지금 열기' 카드를 그린다.
   *
   * `proof` 를 주면 결제 증빙(PaidResumeGrant)을 조립해 핸들러의 2번째 인자로 넘긴다 — 빠진
   * 식별자는 유료 개방 영수증에서 채우고, **소비하지는 않는다**(소비 시점은 재개 성공 뒤 호출부다).
   */
  runPaidResume(
    descriptor: PaidResumeDescriptor | null | undefined,
    proof?: PaidResumeProof | null,
  ): Promise<boolean>;
};

export default checkoutEntry;
